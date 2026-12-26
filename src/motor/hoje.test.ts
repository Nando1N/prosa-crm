import { describe, expect, it } from "vitest";
import { type ClienteDoDia, estaEsfriando } from "./esfriando";
import { grupoDoCliente, mensagemDoDia, montarHoje } from "./hoje";

const HOJE = "2026-12-26";

function cliente(parcial: Partial<ClienteDoDia> & { id: string }): ClienteDoDia {
  return {
    nome: parcial.id,
    etapa: "conversando",
    temperatura: "morno",
    proximoPasso: null,
    proximoContatoEm: null,
    ultimaConversaEm: "2026-12-25T10:00:00-03:00",
    criadoEm: "2026-12-20T10:00:00-03:00",
    ...parcial,
  };
}

describe("RN-13: quando um cliente está esfriando", () => {
  it("RN-13: cotação enviada esfria depois de 2 dias, não antes", () => {
    const doisDias = cliente({ id: "a", etapa: "cotacao_enviada", ultimaConversaEm: "2026-12-24T10:00:00-03:00" });
    const tresDias = cliente({ id: "b", etapa: "cotacao_enviada", ultimaConversaEm: "2026-12-23T10:00:00-03:00" });
    expect(estaEsfriando(doisDias, HOJE)).toBe(false);
    expect(estaEsfriando(tresDias, HOJE)).toBe(true);
  });

  it("RN-13: conversando aguenta 3 dias", () => {
    expect(estaEsfriando(cliente({ id: "a", ultimaConversaEm: "2026-12-23T10:00:00-03:00" }), HOJE)).toBe(false);
    expect(estaEsfriando(cliente({ id: "b", ultimaConversaEm: "2026-12-22T10:00:00-03:00" }), HOJE)).toBe(true);
  });

  it("RN-13: novo sem conversa conta a partir do cadastro e esfria depois de 1 dia", () => {
    const ontem = cliente({ id: "a", etapa: "novo", ultimaConversaEm: null, criadoEm: "2026-12-25T09:00:00-03:00" });
    const anteontem = cliente({ id: "b", etapa: "novo", ultimaConversaEm: null, criadoEm: "2026-12-24T09:00:00-03:00" });
    expect(estaEsfriando(ontem, HOJE)).toBe(false);
    expect(estaEsfriando(anteontem, HOJE)).toBe(true);
  });

  it("RN-13: com próximo contato no futuro, não esfria", () => {
    const c = cliente({ id: "a", ultimaConversaEm: "2026-12-01T10:00:00-03:00", proximoContatoEm: "2026-12-28" });
    expect(estaEsfriando(c, HOJE)).toBe(false);
  });

  it("RN-07: fechado e perdido nunca esfriam", () => {
    const antigo = "2026-11-01T10:00:00-03:00";
    expect(estaEsfriando(cliente({ id: "a", etapa: "fechado", ultimaConversaEm: antigo }), HOJE)).toBe(false);
    expect(estaEsfriando(cliente({ id: "b", etapa: "perdido", ultimaConversaEm: antigo }), HOJE)).toBe(false);
  });

  it("conta o dia em São Paulo: conversa às 23h de São Paulo é daquele dia", () => {
    // 23h30 do dia 22 em São Paulo é 02h30 do dia 23 em UTC.
    const c = cliente({ id: "a", ultimaConversaEm: "2026-12-23T02:30:00Z" });
    expect(estaEsfriando(c, HOJE)).toBe(true);
  });
});

describe("RN-10: a ordem da tela Hoje", () => {
  const atrasado = cliente({ id: "atrasado", proximoContatoEm: "2026-12-24", proximoPasso: "Ligar às 15h" });
  const paraHoje = cliente({ id: "para-hoje", proximoContatoEm: HOJE, proximoPasso: "Mandar a cotação do HB20" });
  const esfriando = cliente({ id: "esfriando", etapa: "cotacao_enviada", ultimaConversaEm: "2026-12-23T10:00:00-03:00" });
  const novo = cliente({ id: "novo", etapa: "novo", ultimaConversaEm: null, criadoEm: "2026-12-26T08:00:00-03:00" });
  const semPasso = cliente({ id: "sem-passo" });
  const futuro = cliente({ id: "futuro", proximoContatoEm: "2026-12-29" });
  const fechado = cliente({ id: "fechado", etapa: "fechado", proximoContatoEm: "2026-12-20" });

  it("devolve os grupos na ordem exata, um cliente em um grupo só", () => {
    const hoje = montarHoje([semPasso, futuro, novo, fechado, esfriando, paraHoje, atrasado], HOJE);
    expect(hoje.map((s) => [s.grupo, s.itens.map((i) => i.cliente.id)])).toEqual([
      ["atrasados", ["atrasado"]],
      ["para_hoje", ["para-hoje"]],
      ["esfriando", ["esfriando"]],
      ["novos", ["novo"]],
      ["sem_proximo_passo", ["sem-passo"]],
    ]);
  });

  it("deixa de fora quem tem contato combinado para depois e quem já fechou ou perdeu", () => {
    expect(grupoDoCliente(futuro, HOJE)).toBeNull();
    expect(grupoDoCliente(fechado, HOJE)).toBeNull();
  });

  it("atrasado que também está esfriando fica só em atrasados", () => {
    const c = cliente({ id: "x", proximoContatoEm: "2026-12-20", ultimaConversaEm: "2026-12-10T10:00:00-03:00" });
    expect(grupoDoCliente(c, HOJE)).toBe("atrasados");
  });

  it("explica o motivo de cada cartão em português", () => {
    const hoje = montarHoje([atrasado, paraHoje, esfriando, novo, semPasso], HOJE);
    expect(hoje.flatMap((s) => s.itens.map((i) => i.motivo))).toEqual([
      "Ligar às 15h · atrasado há 2 dias",
      "Mandar a cotação do HB20 · combinado para hoje",
      "3 dias sem conversa depois da cotação",
      "Cliente novo, ainda sem conversa",
      "Nenhum próximo passo combinado",
    ]);
  });

  it("dentro do grupo: quente, depois morno, depois frio; no empate, quem está há mais tempo sem conversa", () => {
    const frio = cliente({ id: "frio", temperatura: "frio", proximoContatoEm: HOJE });
    const mornoRecente = cliente({ id: "morno-recente", proximoContatoEm: HOJE, ultimaConversaEm: "2026-12-25T18:00:00-03:00" });
    const mornoAntigo = cliente({ id: "morno-antigo", proximoContatoEm: HOJE, ultimaConversaEm: "2026-12-24T18:00:00-03:00" });
    const quente = cliente({ id: "quente", temperatura: "quente", proximoContatoEm: HOJE });
    const [secao] = montarHoje([frio, mornoRecente, quente, mornoAntigo], HOJE);
    expect(secao?.itens.map((i) => i.cliente.id)).toEqual(["quente", "morno-antigo", "morno-recente", "frio"]);
  });

  it("sem clientes, não há grupos", () => {
    expect(montarHoje([], HOJE)).toEqual([]);
  });
});

describe("RN-21: a mensagem pronta do WhatsApp", () => {
  const marcos = { ...cliente({ id: "m", nome: "Marcos Lima", etapa: "cotacao_enviada" }), mensagemSugerida: null };

  it("usa a mensagem da IA quando existe", () => {
    expect(mensagemDoDia({ ...marcos, mensagemSugerida: " Oi, Marcos! Consegui o desconto. " }, "esfriando", "Rafael")).toBe("Oi, Marcos! Consegui o desconto.");
  });

  it("sem a da IA, combina com o motivo e usa só o primeiro nome", () => {
    expect(mensagemDoDia(marcos, "esfriando", "Rafael Souza")).toBe("Oi, Marcos! Conseguiu olhar a cotação que te mandei? Se quiser, ajusto alguma coisa.");
    expect(mensagemDoDia(marcos, "novos", "Rafael Souza")).toContain("Aqui é Rafael");
    expect(mensagemDoDia(marcos, "atrasados", "Rafael")).toBe("Oi, Marcos! Combinamos de falar. Tem um minutinho agora?");
  });
});
