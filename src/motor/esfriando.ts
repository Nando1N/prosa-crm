import { type Dia, diaEmSaoPaulo, diasEntre } from "./datas";
import { type Etapa, type EtapaAtiva, estaAtiva, type Temperatura } from "./funil";

/**
 * RN-13: quantos dias sem conversa cada etapa aguenta antes de esfriar.
 * Escolha nossa para a demonstração; mude aqui e na nota da regra.
 */
export const LIMITE_ESFRIANDO: Record<EtapaAtiva, number> = {
  novo: 1,
  conversando: 3,
  cotacao_enviada: 2,
  negociando: 2,
};

/** O que o motor precisa saber de um cliente para o Hoje e o esfriando. */
export type ClienteDoDia = {
  id: string;
  nome: string;
  etapa: Etapa;
  temperatura: Temperatura;
  proximoPasso: string | null;
  /** Dia `AAAA-MM-DD` combinado para o próximo contato. */
  proximoContatoEm: Dia | null;
  /** Hora combinada, "14:30". */
  proximoContatoHora?: string | null;
  /** Instante da mensagem mais recente (de qualquer lado) ou do contato pelo WhatsApp (RN-21). */
  ultimaConversaEm: string | null;
  criadoEm: string;
};

/** Dias desde a última conversa, ou desde o cadastro se nunca houve conversa. */
export function diasSemConversa(cliente: ClienteDoDia, hoje: Dia): number {
  return diasEntre(diaEmSaoPaulo(cliente.ultimaConversaEm ?? cliente.criadoEm), hoje);
}

export function estaEsfriando(cliente: ClienteDoDia, hoje: Dia): boolean {
  if (!estaAtiva(cliente.etapa)) return false;
  if (cliente.proximoContatoEm && cliente.proximoContatoEm > hoje) return false;
  return diasSemConversa(cliente, hoje) > LIMITE_ESFRIANDO[cliente.etapa];
}
