import { describe, expect, it } from "vitest";
import { projetarMes, radarDoTime } from "./radar-do-time";
import type { ClienteDoTime } from "./time";

const HOJE = "2026-12-20";
const nomes = new Map([["a", "Bianca"], ["b", "Diego"]]);
let n = 0;
const cliente = (p: Partial<ClienteDoTime>): ClienteDoTime => ({
  id: String(++n),
  nome: `Cliente ${n}`,
  consultorId: "a",
  etapa: "conversando",
  temperatura: "morno",
  proximoPasso: null,
  proximoContatoEm: null,
  ultimaConversaEm: "2026-12-20T09:00:00-03:00",
  criadoEm: "2026-12-01T09:00:00-03:00",
  ...p,
});
const parado = { ultimaConversaEm: "2026-12-05T09:00:00-03:00" };
const tranquilo = { vendas: 10, meta: { alvo: 10, atingimento: 100 }, objecoes: [] };
const tipos = (clientes: ClienteDoTime[], painelDoMes: Parameters<typeof radarDoTime>[0]["painelDoMes"] = tranquilo) => radarDoTime({ clientes, nomes, painelDoMes }, HOJE).map((a) => a.tipo);

describe("RN-33 · Radar do time", () => {
  it("sem problema, sem aviso", () => expect(tipos([cliente({})])).toEqual([]));

  it("projeta o mês pelo ritmo até hoje", () => expect(projetarMes(10, HOJE)).toBe(16)); // 10 em 20 dias, 31 no mês

  it("meta em risco só quando o ritmo não chega nela", () => {
    expect(tipos([], { vendas: 10, meta: { alvo: 16, atingimento: 63 }, objecoes: [] })).toEqual([]);
    const [aviso] = radarDoTime({ clientes: [], nomes, painelDoMes: { vendas: 10, meta: { alvo: 20, atingimento: 50 }, objecoes: [] } }, HOJE);
    expect(aviso).toMatchObject({ tipo: "meta", grave: true });
    expect(aviso!.prova).toContain("10 vendas de 20");
    expect(aviso!.prova).toContain("Faltam 11 dias");
  });

  it("atrasado diz com quem está a maior parte; o de hoje não conta", () => {
    const lista = [cliente({ proximoContatoEm: "2026-12-19" }), cliente({ proximoContatoEm: "2026-12-18" }), cliente({ proximoContatoEm: "2026-12-18", consultorId: "b" }), cliente({ proximoContatoEm: HOJE })];
    const [aviso] = radarDoTime({ clientes: lista, nomes, painelDoMes: tranquilo }, HOJE);
    expect(aviso).toMatchObject({ tipo: "atrasados", titulo: "3 retornos atrasados", prova: "Bianca tem 2, a maior parte." });
  });

  it("cotação parada e quente parado aparecem", () => {
    expect(tipos([cliente({ etapa: "cotacao_enviada", ...parado })])).toEqual(["cotacoes"]);
    expect(tipos([cliente({ temperatura: "quente", ...parado })])).toEqual(["quentes"]);
  });

  it("gargalo precisa de 3 parados e de metade da etapa", () => {
    const parados = [cliente(parado), cliente(parado), cliente(parado)];
    expect(tipos(parados)).toEqual(["gargalo"]);
    expect(tipos(parados.slice(1))).toEqual([]);
    expect(tipos([...parados, cliente({}), cliente({}), cliente({}), cliente({})])).toEqual([]);
  });

  it("objeção repetida em 3 fichas vira aviso; cliente fechado não conta em nada", () => {
    expect(tipos([], { ...tranquilo, objecoes: [{ objecao: "adesão cara", total: 3 }] })).toEqual(["objecao"]);
    expect(tipos([], { ...tranquilo, objecoes: [{ objecao: "adesão cara", total: 2 }] })).toEqual([]);
    expect(tipos([cliente({ etapa: "fechado", temperatura: "quente", proximoContatoEm: "2026-12-01", ...parado })])).toEqual([]);
  });
});
