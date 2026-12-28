import {
  conferirResposta,
  conferirTranscricao,
  ESQUEMA_JSON,
  ESQUEMA_TRANSCRICAO,
  INSTRUCOES,
  INSTRUCOES_TRANSCRICAO,
  type RespostaDaIa,
} from "./pedido";
import { ERRO_DE_COTA_DO_GOOGLE } from "@/motor/cota";

/**
 * Lê uma conversa com a IA, com tempo máximo, troca de modelo quando a cota
 * acaba e uma nova tentativa se a resposta vier quebrada (docs/03-tecnico/ia.md).
 *
 * Não sabe nada do Gemini: recebe quem chama (`Chamar`). Assim os testes
 * usam respostas gravadas e nunca a API de verdade.
 */

export const TEMPO_MAXIMO_MS = 20_000;

export type Chamar = (modelo: string, pedido: Pedido, sinal: AbortSignal) => Promise<string>;

export type Pedido = { instrucoes: string; texto: string; esquema: object; audio?: { base64: string; tipo: string }; imagens?: { base64: string; tipo: string }[] };

/** Erro com o código HTTP que o provedor devolveu. */
export class ErroDoProvedor extends Error {
  constructor(
    message: string,
    readonly status: number | null,
  ) {
    super(message);
  }
}

export type Leitura =
  | { ok: true; modelo: string; resposta: RespostaDaIa; cru: string }
  | { ok: false; modelo: string; erro: string; cru: string | null };

export type Transcricao = { ok: true; modelo: string; resposta: string; cru: string } | { ok: false; modelo: string; erro: string; cru: string | null };

/** Áudio de até 2 minutos demora mais para a IA ouvir do que um texto para ler. */
export const TEMPO_MAXIMO_AUDIO_MS = 45_000;

function statusDe(e: unknown): number | null {
  if (e instanceof ErroDoProvedor) return e.status;
  const s = (e as { status?: unknown })?.status;
  return typeof s === "number" ? s : null;
}

function explicar(e: unknown, estourou: boolean, limite: number): string {
  if (estourou) return `A IA demorou mais de ${Math.max(1, Math.round(limite / 1000))} segundos.`;
  const status = statusDe(e);
  if (status === 429) return ERRO_DE_COTA_DO_GOOGLE;
  if (status !== null && status >= 500) return "A IA está fora do ar agora.";
  if (status === 402) return "A chave da IA está sem crédito no Google. É preciso uma chave do nível gratuito.";
  if (status === 401 || status === 403) return "A chave da IA foi recusada.";
  if (status === 400) return "A IA não aceitou este pedido. Se for um áudio, tente outro formato.";
  return "Não foi possível falar com a IA.";
}

type Conferir<T> = (cru: string) => { ok: true; resposta: T } | { ok: false; erro: string };

/** Chama a IA com tempo máximo, troca de modelo e uma nova tentativa se a resposta vier quebrada. */
export async function pedirComReserva<T>(
  chamar: Chamar,
  modelos: string[],
  pedido: Pedido,
  conferir: Conferir<T>,
  limite: number,
): Promise<{ ok: true; modelo: string; resposta: T; cru: string } | { ok: false; modelo: string; erro: string; cru: string | null }> {
  const controle = new AbortController();
  let estourou = false;
  const relogio = setTimeout(() => {
    estourou = true;
    controle.abort();
  }, limite);

  let modelo = modelos[0] ?? "";
  let ultimoCru: string | null = null;
  let ultimoErro = "Nenhum modelo configurado.";

  try {
    for (const [i, m] of modelos.entries()) {
      modelo = m;
      // Duas tentativas por modelo: a segunda só se a resposta veio fora do esquema.
      for (let tentativa = 0; tentativa < 2; tentativa++) {
        let cru: string;
        try {
          cru = await chamar(m, pedido, controle.signal);
        } catch (e) {
          ultimoErro = explicar(e, estourou, limite);
          const status = statusDe(e);
          // Cota acabou ou modelo indisponível: tenta o próximo modelo, se houver.
          const trocar = !estourou && (status === 429 || status === 404 || (status !== null && status >= 500));
          if (trocar && i < modelos.length - 1) break;
          return { ok: false, modelo, erro: ultimoErro, cru: ultimoCru };
        }
        ultimoCru = cru;
        const conferida = conferir(cru);
        if (conferida.ok) return { ok: true, modelo, resposta: conferida.resposta, cru };
        ultimoErro = conferida.erro;
        if (estourou) return { ok: false, modelo, erro: explicar(null, true, limite), cru };
        if (tentativa === 1) return { ok: false, modelo, erro: ultimoErro, cru };
      }
    }
    return { ok: false, modelo, erro: ultimoErro, cru: ultimoCru };
  } finally {
    clearTimeout(relogio);
  }
}

export async function lerComIa(
  chamar: Chamar,
  modelos: string[],
  texto: string,
  opcoes: { tempoMaximoMs?: number } = {},
): Promise<Leitura> {
  const pedido: Pedido = { instrucoes: INSTRUCOES, texto, esquema: ESQUEMA_JSON };
  return pedirComReserva(chamar, modelos, pedido, conferirResposta, opcoes.tempoMaximoMs ?? TEMPO_MAXIMO_MS);
}

/** RN-22: transcreve um áudio. O arquivo só passa pela memória do servidor. */
export async function transcreverComIa(
  chamar: Chamar,
  modelos: string[],
  audio: NonNullable<Pedido["audio"]>,
  opcoes: { tempoMaximoMs?: number } = {},
): Promise<Transcricao> {
  const pedido: Pedido = { instrucoes: INSTRUCOES_TRANSCRICAO, texto: "Transcreva este áudio.", esquema: ESQUEMA_TRANSCRICAO, audio };
  return pedirComReserva(chamar, modelos, pedido, conferirTranscricao, opcoes.tempoMaximoMs ?? TEMPO_MAXIMO_AUDIO_MS);
}
