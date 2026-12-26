import { describe, expect, it } from "vitest";
import { type ClienteDoTime, painelDoTime, precisaDeAtencao } from "./time";

const HOJE = "2026-12-26";
function cliente(p: Partial<ClienteDoTime> & { id: string; consultorId: string }): ClienteDoTime {
  return {
    nome: p.id,
    etapa: "conversando",
    temperatura: "morno",
    proximoPasso: null,
    proximoContatoEm: null,
    ultimaConversaEm: `${HOJE}T10:00:00-03:00`,
    criadoEm: "2026-12-01T10:00:00-03:00",
    ...p,
  };
}

const consultores = [
  { id: "a", nome: "Bianca" },
  { id: "b", nome: "Diego" },
];
const clientes = [
  cliente({ id: "1", consultorId: "a", proximoContatoEm: "2026-12-24" }), // atrasado
  cliente({ id: "2", consultorId: "a", temperatura: "quente", ultimaConversaEm: "2026-12-20T10:00:00-03:00" }), // esfriando há 6 dias
  cliente({ id: "3", consultorId: "a", etapa: "fechado" }), // não é ativo
  cliente({ id: "4", consultorId: "b", temperatura: "quente", etapa: "cotacao_enviada", ultimaConversaEm: "2026-12-22T10:00:00-03:00" }),
  cliente({ id: "5", consultorId: "b", temperatura: "frio", ultimaConversaEm: "2026-12-01T10:00:00-03:00" }),
];

describe("RN-23: o painel do gestor", () => {
  it("conta ativos, atrasados, esfriando, fechados no mês e conversas dos últimos 7 dias", () => {
    const painel = painelDoTime(
      consultores,
      clientes,
      [
        { autorId: "a", criadaEm: "2026-12-26T09:00:00-03:00" },
        { autorId: "a", criadaEm: "2026-12-20T09:00:00-03:00" }, // 6 dias atrás: conta
        { autorId: "a", criadaEm: "2026-12-19T09:00:00-03:00" }, // 7 dias atrás: não conta
        { autorId: "b", criadaEm: "2026-12-25T09:00:00-03:00" },
      ],
      [
        { consultorId: "a", em: "2026-12-02T09:00:00-03:00" },
        { consultorId: "a", em: "2026-11-30T09:00:00-03:00" }, // mês passado
        { consultorId: "a", em: "2026-12-01T01:00:00Z" }, // 30/11 em São Paulo
      ],
      HOJE,
    );
    expect(painel[0]).toMatchObject({ ativos: 2, atrasados: 1, esfriando: 1, fechadosNoMes: 1, conversas7Dias: 2 });
    expect(painel[1]).toMatchObject({ ativos: 2, atrasados: 0, esfriando: 2, fechadosNoMes: 0, conversas7Dias: 1 });
  });

  it("precisa de atenção: só os quentes esfriando, do mais parado para o menos", () => {
    expect(precisaDeAtencao(clientes, HOJE).map((c) => [c.id, c.diasParado])).toEqual([
      ["2", 6],
      ["4", 4],
    ]);
  });
});
