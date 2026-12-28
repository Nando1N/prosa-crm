import { describe, expect, it } from "vitest";
import { type ClienteDoPainel, calcularPainel, CHANCE_DA_ETAPA, classificar, type EventoDeEtapa, comparar } from "./paineis";
import { periodoDe } from "./periodos";

const HOJE = "2026-12-28";
const periodo = periodoDe("mes", HOJE); // 01/12 a 28/12

function cliente(p: Partial<ClienteDoPainel> & { id: string }): ClienteDoPainel {
  return { consultorId: "a", criadoEm: "2026-12-10T10:00:00-03:00", etapa: "conversando", proximoContatoEm: null, objecoes: [], ...p };
}
const ev = (clienteId: string, para: EventoDeEtapa["para"], em: string, motivoPerda: string | null = null): EventoDeEtapa => ({ clienteId, para, em, motivoPerda });

const consultores = [
  { id: "a", nome: "Bianca" },
  { id: "b", nome: "Diego" },
];

const clientes: ClienteDoPainel[] = [
  cliente({ id: "1", etapa: "fechado" }),
  cliente({ id: "2", etapa: "perdido", objecoes: ["acha a adesão cara"] }),
  cliente({ id: "3", etapa: "negociando", proximoContatoEm: "2026-12-27", objecoes: ["acha a adesão cara", "quer carro reserva"] }), // atrasado
  cliente({ id: "4", etapa: "cotacao_enviada", consultorId: "b", proximoContatoEm: HOJE }), // hoje não é atrasado
  cliente({ id: "5", etapa: "novo", consultorId: "b", criadoEm: "2026-11-20T10:00:00-03:00" }), // lead de novembro
  cliente({ id: "6", etapa: "fechado", consultorId: "b", criadoEm: "2026-11-25T10:00:00-03:00" }),
];
const eventos: EventoDeEtapa[] = [
  ev("1", "cotacao_enviada", "2026-12-12T10:00:00-03:00"),
  ev("1", "fechado", "2026-12-15T10:00:00-03:00"),
  // Reaberto e fechado de novo no mês: uma venda só.
  ev("1", "negociando", "2026-12-16T10:00:00-03:00"),
  ev("1", "fechado", "2026-12-18T10:00:00-03:00"),
  ev("2", "perdido", "2026-12-20T10:00:00-03:00", "preco"),
  ev("3", "cotacao_enviada", "2026-12-14T10:00:00-03:00"),
  ev("4", "cotacao_enviada", "2026-12-22T10:00:00-03:00"),
  ev("6", "fechado", "2026-11-30T10:00:00-03:00"), // venda de novembro: fora do mês
];
const mensagens = [
  { clienteId: "1", lado: "cliente" as const, enviadaEm: "2026-12-10T10:00:00-03:00" },
  { clienteId: "1", lado: "consultor" as const, enviadaEm: "2026-12-10T10:30:00-03:00" }, // 30 min
  { clienteId: "3", lado: "cliente" as const, enviadaEm: "2026-12-10T09:00:00-03:00" },
  { clienteId: "3", lado: "consultor" as const, enviadaEm: "2026-12-10T11:00:00-03:00" }, // 120 min
  { clienteId: "3", lado: "consultor" as const, enviadaEm: "2026-12-10T08:00:00-03:00" }, // antes do cliente: não é resposta
  { clienteId: "2", lado: "cliente" as const, enviadaEm: "2026-12-10T09:00:00-03:00" }, // sem resposta
];
const metas = [
  { perfilId: null, tipo: "vendas" as const, alvo: 4 },
  { perfilId: "a", tipo: "vendas" as const, alvo: 2 },
];

const p = calcularPainel({ consultores, clientes, eventos, mensagens, metas }, periodo, HOJE);

describe("RN-30 · indicadores do time", () => {
  it("leads são os clientes criados no período", () => expect(p.leads).toBe(4));
  it("ativos são os clientes em etapa aberta hoje", () => expect(p.ativos).toBe(3));
  it("venda conta uma vez por cliente no período", () => expect(p.vendas).toBe(1));
  it("conversão = vendas ÷ clientes que chegaram a uma decisão", () => {
    expect(p.perdidos).toBe(1);
    expect(p.conversao).toBe(50);
  });
  it("propostas são clientes que foram para cotação enviada", () => expect(p.propostas).toBe(3));
  it("motivos de perda vêm do evento", () => expect(p.motivosDePerda).toEqual([{ motivo: "preco", total: 1 }]));
  it("retornos atrasados são os ativos com o próximo contato antes de hoje", () => expect(p.atrasados).toBe(1));
  it("tempo da primeira resposta é a mediana, em minutos, dos leads respondidos", () => {
    expect(p.primeiraRespostaMinutos).toBe(75);
    expect(p.respondidos).toBe(2);
  });
  it("funil conta os ativos por etapa", () => {
    expect(p.funil).toEqual([
      { etapa: "novo", total: 1 },
      { etapa: "conversando", total: 0 },
      { etapa: "cotacao_enviada", total: 1 },
      { etapa: "negociando", total: 1 },
    ]);
  });
  it("previsão = vendas + ativos ponderados pela chance da etapa, arredondada", () => {
    const esperado = 1 + CHANCE_DA_ETAPA.novo + CHANCE_DA_ETAPA.cotacao_enviada + CHANCE_DA_ETAPA.negociando;
    expect(p.previsao).toBe(Math.round(esperado));
  });
  it("objeções mais comuns, da mais frequente", () => {
    expect(p.objecoes[0]).toEqual({ objecao: "acha a adesão cara", total: 2 });
  });
  it("evolução com leads e vendas por semana, e a soma bate com o total", () => {
    expect(p.evolucao.find((s) => s.inicio === "2026-12-14")).toEqual({ inicio: "2026-12-14", fim: "2026-12-20", leads: 0, vendas: 1 });
    expect(p.evolucao.reduce((t, s) => t + s.leads, 0)).toBe(p.leads);
    expect(p.evolucao.reduce((t, s) => t + s.vendas, 0)).toBe(p.vendas);
  });
  it("meta do time e atingimento", () => {
    expect(p.meta).toEqual({ alvo: 4, atingimento: 25 });
  });
});

describe("RN-30 · por consultor", () => {
  it("cada consultor com leads, vendas, conversão e meta", () => {
    const bianca = p.porConsultor.find((c) => c.id === "a")!;
    expect(bianca).toMatchObject({ leads: 3, vendas: 1, perdidos: 1, conversao: 50, propostas: 2, meta: { alvo: 2, atingimento: 50 } });
    const diego = p.porConsultor.find((c) => c.id === "b")!;
    expect(diego).toMatchObject({ leads: 1, vendas: 0, conversao: null, meta: null });
  });
  it("a classificação põe mais vendas primeiro", () => {
    expect(classificar([...p.porConsultor].reverse()).map((c) => c.nome)).toEqual(["Bianca", "Diego"]);
  });
  it("sem dados, nada quebra: conversão e tempo ficam vazios", () => {
    const vazio = calcularPainel({ consultores, clientes: [], eventos: [], mensagens: [], metas: [] }, periodo, HOJE);
    expect(vazio).toMatchObject({ leads: 0, vendas: 0, conversao: null, primeiraRespostaMinutos: null, meta: null, previsao: 0 });
  });
});

describe("RN-30 · meta digitada pelo gestor", () => {
  it("vazio tira a meta; inteiro de 1 a 10.000 vale; o resto é recusado", async () => {
    const { lerAlvo } = await import("./paineis");
    expect(lerAlvo("  ")).toEqual({ ok: true, alvo: null });
    expect(lerAlvo("12")).toEqual({ ok: true, alvo: 12 });
    expect(lerAlvo("0").ok).toBe(false);
    expect(lerAlvo("2,5").ok).toBe(false);
    expect(lerAlvo("10001").ok).toBe(false);
  });
});

describe("RN-32: comparar com o período anterior", () => {
  it("diz para onde foi e se isso é bom", () => {
    expect(comparar(8, 5)).toEqual({ direcao: "sobe", boa: true, diferenca: 3 });
    expect(comparar(5, 8)).toEqual({ direcao: "desce", boa: false, diferenca: 3 });
    expect(comparar(12, 40, "menor")).toEqual({ direcao: "desce", boa: true, diferenca: 28 });
    expect(comparar(4, 4)).toEqual({ direcao: "igual", boa: null, diferenca: 0 });
  });
  it("sem dado de um dos lados, não compara", () => {
    expect(comparar(null, 5)).toBeNull();
    expect(comparar(5, null)).toBeNull();
  });
});
