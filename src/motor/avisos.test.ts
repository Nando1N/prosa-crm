import { describe, expect, it } from "vitest";
import { montarAvisos, noSelo, paraCuidarHoje, paraFalarHoje } from "./avisos";
import type { ClienteDoDia } from "./esfriando";
import { estaEsfriando } from "./esfriando";
import { lerFiltros } from "./lista-de-clientes";
import { numerosDoDia } from "./radar";

const HOJE = "2026-12-28";
const contagem = { atrasados: 1, hoje: 3, esfriando: 0, sem_data: 12 };

describe("RN-39: avisos do menu", () => {
  it("só mostra o que tem alguém, do mais urgente para o menos, no singular e no plural", () => {
    expect(montarAvisos(contagem).map((a) => a.titulo)).toEqual(["1 retorno atrasado", "3 retornos para hoje", "12 clientes sem próximo contato"]);
    expect(montarAvisos({ atrasados: 0, hoje: 0, esfriando: 0, sem_data: 0 })).toEqual([]);
  });

  it("cada aviso leva à lista com o filtro dele", () => {
    for (const aviso of montarAvisos({ ...contagem, esfriando: 2 })) {
      const parametros = Object.fromEntries(new URL(aviso.href, "http://prosa").searchParams);
      expect(lerFiltros(parametros)).toEqual({ ...lerFiltros({}), situacao: aviso.situacao });
    }
  });

  it("o sino conta atrasados e de hoje, e passa de 99 sem estourar o selo", () => {
    expect(paraFalarHoje(contagem)).toBe(4);
    expect([noSelo(99), noSelo(100)]).toEqual(["99", "99+"]);
  });

  it("o número ao lado de Hoje é o mesmo da tela Hoje, em qualquer combinação", () => {
    const clientes: ClienteDoDia[] = (["novo", "conversando", "cotacao_enviada", "negociando", "fechado", "perdido"] as const).flatMap((etapa) =>
      [null, "2026-12-20", HOJE, "2026-12-30"].flatMap((proximoContatoEm) =>
        [null, "2026-12-01T12:00:00Z", "2026-12-28T12:00:00Z"].map((ultimaConversaEm, i) => ({
          id: `${etapa}-${proximoContatoEm}-${i}`,
          nome: "Cliente",
          etapa,
          temperatura: "morno" as const,
          proximoPasso: null,
          proximoContatoEm,
          ultimaConversaEm,
          criadoEm: "2026-12-10T12:00:00Z",
        })),
      ),
    );
    const ativos = clientes.filter((c) => c.etapa !== "fechado" && c.etapa !== "perdido");
    const daCarteira = {
      atrasados: ativos.filter((c) => c.proximoContatoEm && c.proximoContatoEm < HOJE).length,
      hoje: ativos.filter((c) => c.proximoContatoEm === HOJE).length,
      esfriando: ativos.filter((c) => estaEsfriando(c, HOJE)).length,
      sem_data: ativos.filter((c) => !c.proximoContatoEm).length,
    };
    expect(paraCuidarHoje(daCarteira)).toBe(numerosDoDia(clientes, 0, HOJE).paraCuidar);
  });
});
