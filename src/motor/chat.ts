import { type Dia, diaEmSaoPaulo, diasEntre } from "./datas";

/** RN-42: o nome de uma conversa com o Prosa cabe numa linha da lista. */
export const TAMANHO_DO_TITULO = 60;
export const TITULO_PADRAO = "Nova conversa";

/**
 * O nome que a conversa ganha sozinha: a primeira pergunta, numa linha só,
 * cortada numa palavra inteira. Print não tem pergunta: vale o que veio escrito junto.
 */
export function tituloDoChat(pergunta: string): string {
  const print = pergunta.trimStart().startsWith("📷");
  const linhas = pergunta.split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);
  const texto = (print ? linhas.slice(1).join(" ") : linhas.join(" ")).trim();
  if (!texto) return print ? "Print da conversa" : TITULO_PADRAO;
  if (texto.length <= TAMANHO_DO_TITULO) return texto;
  const corte = texto.slice(0, TAMANHO_DO_TITULO - 1);
  const espaco = corte.lastIndexOf(" ");
  return `${(espaco > 20 ? corte.slice(0, espaco) : corte).replace(/[\s,.;:!?-]+$/, "")}…`;
}

/** O nome que a pessoa escreve: uma linha, sem sobras, no tamanho da lista. Vazio não vale. */
export function tituloEscrito(texto: string): string | null {
  const limpo = texto.replace(/\s+/g, " ").trim();
  return limpo ? limpo.slice(0, TAMANHO_DO_TITULO) : null;
}

export const GRUPOS_DE_CHATS = ["Hoje", "Ontem", "Nos últimos 7 dias", "Antes"] as const;
export type GrupoDeChats = (typeof GRUPOS_DE_CHATS)[number];

/** Em que parte da lista a conversa fica, pelo dia (em São Paulo) em que foi usada por último. */
export function grupoDoChat(usadaEm: string, hoje: Dia): GrupoDeChats {
  const dias = diasEntre(diaEmSaoPaulo(usadaEm), hoje);
  if (dias <= 0) return "Hoje";
  if (dias === 1) return "Ontem";
  return dias <= 7 ? "Nos últimos 7 dias" : "Antes";
}

/** A lista em partes, na ordem em que chegou (a mais recente primeiro); parte vazia não aparece. */
export function agruparChats<T extends { usadaEm: string }>(chats: T[], hoje: Dia): { grupo: GrupoDeChats; chats: T[] }[] {
  return GRUPOS_DE_CHATS.map((grupo) => ({ grupo, chats: chats.filter((c) => grupoDoChat(c.usadaEm, hoje) === grupo) })).filter((g) => g.chats.length > 0);
}
