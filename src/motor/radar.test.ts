import { describe, expect, it } from "vitest";
import type { ClienteDoDia } from "./esfriando";
import { listarNomes, numerosDoDia, radarPessoal, saudacao } from "./radar";

const HOJE = "2026-12-26";

function cliente(parcial: Partial<ClienteDoDia> & { id: string }): ClienteDoDia {
  return {
    nome: parcial.id,
    etapa: "conversando",
    temperatura: "morno",
    proximoPasso: null,
    proximoContatoEm: "2026-12-28",
    ultimaConversaEm: "2026-12-25T10:00:00-03:00",
    criadoEm: "2026-12-20T10:00:00-03:00",
    ...parcial,
  };
}

describe("RN-24: o Radar pessoal", () => {
  it("RN-24: junta os atrasados num aviso só, com o porquê", () => {
    const radar = radarPessoal([cliente({ id: "a", nome: "Juliana Prado", proximoContatoEm: "2026-12-24" }), cliente({ id: "b", nome: "Marcos Lima", proximoContatoEm: "2026-12-25" })], HOJE);
    expect(radar).toHaveLength(1);
    expect(radar[0]).toMatchObject({ tipo: "atrasados", titulo: "2 retornos atrasados" });
    expect(radar[0]?.porque).toContain("Juliana e Marcos esperavam");
  });

  it("RN-24: quente esfriando vem antes da cotação sem retorno, e cada cliente aparece uma vez", () => {
    const parado = "2026-12-20T10:00:00-03:00";
    const radar = radarPessoal(
      [
        cliente({ id: "q", nome: "Dona Cida", temperatura: "quente", etapa: "cotacao_enviada", proximoContatoEm: null, ultimaConversaEm: parado }),
        cliente({ id: "c", nome: "Paulo", etapa: "cotacao_enviada", proximoContatoEm: null, ultimaConversaEm: parado }),
      ],
      HOJE,
    );
    expect(radar.map((a) => a.tipo)).toEqual(["quente_esfriando", "cotacao_sem_retorno"]);
    expect(radar[0]?.clientes.map((c) => c.id)).toEqual(["q"]);
    expect(radar[0]?.titulo).toBe("1 quente esfriando");
  });

  it("RN-24: quem conversou e não combinou nada entra em sem próximo passo; cliente novo sem conversa não", () => {
    const radar = radarPessoal(
      [cliente({ id: "a", proximoContatoEm: null }), cliente({ id: "b", etapa: "novo", proximoContatoEm: null, ultimaConversaEm: null, criadoEm: "2026-12-26T08:00:00-03:00" })],
      HOJE,
    );
    expect(radar).toHaveLength(1);
    expect(radar[0]).toMatchObject({ tipo: "sem_proximo_passo", titulo: "1 cliente sem próximo passo" });
  });

  it("RN-24: fechados, perdidos e quem está em dia não aparecem", () => {
    expect(radarPessoal([cliente({ id: "a" }), cliente({ id: "b", etapa: "fechado", proximoContatoEm: "2026-12-01" })], HOJE)).toEqual([]);
  });

  it("RN-24: lista até dois nomes e resume o resto", () => {
    expect(listarNomes(["Ana Souza"])).toBe("Ana");
    expect(listarNomes(["Ana Souza", "Bia"])).toBe("Ana e Bia");
    expect(listarNomes(["Ana", "Bia", "Caio", "Davi"])).toBe("Ana, Bia e mais 2");
    expect(listarNomes(["Dona Cida Ferreira", "Seu Jorge"])).toBe("Dona Cida e Seu Jorge");
  });
});

describe("Os números do Hoje", () => {
  it("conta a fila, os quentes ativos e os fechados do mês", () => {
    const clientes = [
      cliente({ id: "a", temperatura: "quente", proximoContatoEm: HOJE }),
      cliente({ id: "b", temperatura: "quente", etapa: "fechado" }),
      cliente({ id: "c" }),
    ];
    expect(numerosDoDia(clientes, 4, HOJE)).toEqual({ paraCuidar: 1, quentes: 1, fechadosNoMes: 4 });
  });

  it("cumprimenta pela hora de Brasília", () => {
    expect(saudacao(new Date("2026-12-26T09:00:00-03:00"))).toBe("Bom dia");
    expect(saudacao(new Date("2026-12-26T14:00:00-03:00"))).toBe("Boa tarde");
    expect(saudacao(new Date("2026-12-26T21:00:00-03:00"))).toBe("Boa noite");
    expect(saudacao(new Date("2026-12-26T02:00:00-03:00"))).toBe("Boa noite");
  });
});
