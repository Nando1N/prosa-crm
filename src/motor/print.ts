import type { Dia } from "./datas";

/**
 * RN-39: os balões lidos do print viram uma conversa no formato que o WhatsApp
 * exporta, para seguir o caminho de qualquer conversa colada (RN-17: só as
 * mensagens novas são lidas). Balão sem hora herda a do anterior, um minuto depois.
 */

export type BalaoDoPrint = { lado: "cliente" | "consultor"; hora: string | null; texto: string };

export const TIPOS_DE_IMAGEM = ["image/png", "image/jpeg", "image/webp", "image/heic", "image/heif"] as const;
export const MAXIMO_DE_PRINTS = 4;
/** O pedido inteiro cabe nos 4,5 MB que a Vercel aceita. */
export const TAMANHO_MAXIMO_PRINTS = 4 * 1024 * 1024;

const doisDigitos = (n: number) => String(n).padStart(2, "0");

function somarMinuto(hora: string): string {
  const [h, m] = hora.split(":").map(Number) as [number, number];
  const total = Math.min(h * 60 + m + 1, 23 * 60 + 59);
  return `${doisDigitos(Math.floor(total / 60))}:${doisDigitos(total % 60)}`;
}

export function conversaDoPrint(baloes: BalaoDoPrint[], quem: { cliente: string; consultor: string; data: string | null; hoje: Dia }): string {
  const data = quem.data ?? quem.hoje.split("-").reverse().join("/");
  let hora = baloes.find((b) => b.hora)?.hora ?? "12:00";
  return baloes
    .map((b, i) => {
      hora = b.hora ?? (i === 0 ? hora : somarMinuto(hora));
      const autor = b.lado === "consultor" ? quem.consultor : quem.cliente;
      return `${data} ${hora} - ${autor}: ${b.texto.replace(/\r?\n/g, " ")}`;
    })
    .join("\n");
}

/** Um nome que serve para cadastrar: letras, até 4 palavras; número de telefone vira "Cliente". */
export function nomeDoContato(contato: string | null): string | null {
  const limpo = (contato ?? "").replace(/[^\p{L}\s'-]/gu, " ").replace(/\s+/g, " ").trim();
  if (limpo.length < 2 || limpo.split(" ").length > 4) return null;
  return limpo;
}
