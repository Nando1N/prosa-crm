import { createHash } from "node:crypto";
import type { MensagemSeparada } from "./whatsapp";

/**
 * Impressão digital de cada mensagem (RN-17): a mesma mensagem nunca é lida duas vezes.
 *
 * O consultor cola a conversa inteira toda vez. A impressão deixa o sistema mandar
 * para a IA só o que é novo, sem gastar a cota nem duplicar o histórico.
 *
 * Entram: o cliente, o minuto em que a mensagem foi enviada, o autor e o texto.
 * - O minuto, e não o segundo, porque a exportação do iPhone tem segundos e a
 *   cópia do WhatsApp Web não: a mesma mensagem colada dos dois jeitos tem de bater.
 * - O texto com espaços normalizados, porque colar às vezes troca quebras de linha.
 * - A ordem da repetição: dois "ok" iguais no mesmo minuto são duas mensagens.
 */

export type MensagemComImpressao = MensagemSeparada & { impressao: string };

function normalizarTexto(texto: string): string {
  return texto.normalize("NFC").replace(/\s+/g, " ").trim().toLowerCase();
}

function normalizarAutor(autor: string): string {
  return autor.normalize("NFC").replace(/\s+/g, " ").trim().toLowerCase();
}

function minuto(enviadaEm: string): string {
  // "2026-12-25T09:14:37-03:00" vira "2026-12-25T09:14".
  return enviadaEm.slice(0, 16);
}

export function imprimir(clienteId: string, mensagens: MensagemSeparada[]): MensagemComImpressao[] {
  const vistas = new Map<string, number>();
  return mensagens.map((mensagem) => {
    const chave = [clienteId, minuto(mensagem.enviadaEm), normalizarAutor(mensagem.autor), normalizarTexto(mensagem.texto)].join("\u0000");
    const ordem = (vistas.get(chave) ?? 0) + 1;
    vistas.set(chave, ordem);
    const impressao = createHash("sha256").update(`${chave}\u0000${ordem}`).digest("hex");
    return { ...mensagem, impressao };
  });
}

/** Separa as mensagens que ainda não existem para este cliente. */
export function filtrarNovas<T extends { impressao: string }>(mensagens: T[], jaExistentes: Iterable<string>): T[] {
  const existentes = new Set(jaExistentes);
  return mensagens.filter((m) => !existentes.has(m.impressao));
}
