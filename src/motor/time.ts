import { type Dia, diaEmSaoPaulo, somarDias } from "./datas";
import { type ClienteDoDia, diasSemConversa, estaEsfriando } from "./esfriando";
import { estaAtiva } from "./funil";

/**
 * RN-23: o painel do gestor. Para cada consultor ativo, os números que dizem
 * se a carteira está andando, e a lista dos quentes que estão esfriando.
 */

export type ClienteDoTime = ClienteDoDia & { consultorId: string };
export type Consultor = { id: string; nome: string };
/** Uma conversa trazida (colada, importada ou áudio), com quem trouxe. */
export type ConversaTrazida = { autorId: string; criadaEm: string };
/** Um fechamento: a mudança de etapa para fechado, com o dono atual do cliente. */
export type Fechamento = { consultorId: string; em: string };

export type LinhaDoTime = {
  consultor: Consultor;
  ativos: number;
  atrasados: number;
  esfriando: number;
  fechadosNoMes: number;
  conversas7Dias: number;
};

export function painelDoTime(
  consultores: Consultor[],
  clientes: ClienteDoTime[],
  conversas: ConversaTrazida[],
  fechamentos: Fechamento[],
  hoje: Dia,
): LinhaDoTime[] {
  const mes = hoje.slice(0, 7);
  const desde = somarDias(hoje, -6);
  return consultores.map((consultor) => {
    const deles = clientes.filter((c) => c.consultorId === consultor.id && estaAtiva(c.etapa));
    return {
      consultor,
      ativos: deles.length,
      atrasados: deles.filter((c) => c.proximoContatoEm !== null && c.proximoContatoEm < hoje).length,
      esfriando: deles.filter((c) => estaEsfriando(c, hoje)).length,
      fechadosNoMes: fechamentos.filter((f) => f.consultorId === consultor.id && diaEmSaoPaulo(f.em).startsWith(mes)).length,
      conversas7Dias: conversas.filter((c) => c.autorId === consultor.id && diaEmSaoPaulo(c.criadaEm) >= desde).length,
    };
  });
}

/** Quentes esfriando no time todo, do que está há mais tempo parado para o mais recente. */
export function precisaDeAtencao<C extends ClienteDoTime>(clientes: C[], hoje: Dia): (C & { diasParado: number })[] {
  return clientes
    .filter((c) => c.temperatura === "quente" && estaEsfriando(c, hoje))
    .map((c) => ({ ...c, diasParado: diasSemConversa(c, hoje) }))
    .sort((a, b) => b.diasParado - a.diasParado);
}
