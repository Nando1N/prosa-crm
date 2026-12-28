import { createHmac, timingSafeEqual } from "node:crypto";
import { normalizarTelefone } from "./telefone";

/**
 * RN-25: o que chega pela API oficial do WhatsApp (Cloud API da Meta).
 * Funções puras: conferir a assinatura, tirar as mensagens do aviso, achar o
 * telefone brasileiro e escolher o consultor de um lead novo.
 */

/** A Meta assina o corpo cru com o segredo do app: `X-Hub-Signature-256: sha256=<hex>`. */
export function assinaturaValida(corpo: string, cabecalho: string | null, segredo: string): boolean {
  if (!cabecalho || !segredo || !cabecalho.startsWith("sha256=")) return false;
  const recebida = Buffer.from(cabecalho.slice(7), "hex");
  const esperada = createHmac("sha256", segredo).update(corpo, "utf8").digest();
  return recebida.length === esperada.length && timingSafeEqual(recebida, esperada);
}

/** O desafio do cadastro do webhook: devolve o `hub.challenge` se o token bater. */
export function responderDesafio(params: URLSearchParams, tokenEsperado: string): string | null {
  if (!tokenEsperado) return null;
  if (params.get("hub.mode") !== "subscribe") return null;
  if (params.get("hub.verify_token") !== tokenEsperado) return null;
  return params.get("hub.challenge");
}

export type MensagemRecebida = {
  wamid: string;
  /** O número como o WhatsApp o conhece, só dígitos (wa_id). */
  waId: string;
  /** O nome do perfil do WhatsApp, quando vem. */
  nomeDoPerfil: string | null;
  /** O número oficial que recebeu (phone_number_id). */
  numeroId: string;
  enviadaEm: string;
  tipo: "texto" | "audio" | "imagem" | "outro";
  texto: string | null;
  midia: { id: string; mime: string } | null;
};

type Objeto = Record<string, unknown>;
const objeto = (v: unknown): Objeto | null => (v && typeof v === "object" && !Array.isArray(v) ? (v as Objeto) : null);
const lista = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const texto = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v : null);

/** Tira do aviso do webhook as mensagens que chegaram. Status de entrega e o resto ficam de fora. */
export function extrairMensagens(aviso: unknown): MensagemRecebida[] {
  const raiz = objeto(aviso);
  if (raiz?.object !== "whatsapp_business_account") return [];
  const saida: MensagemRecebida[] = [];
  for (const entrada of lista(raiz.entry)) {
    for (const mudanca of lista(objeto(entrada)?.changes)) {
      const m = objeto(mudanca);
      if (m?.field !== "messages") continue;
      const valor = objeto(m.value);
      const numeroId = texto(objeto(valor?.metadata)?.phone_number_id);
      if (!valor || !numeroId) continue;
      const nomes = new Map<string, string>();
      for (const contato of lista(valor.contacts)) {
        const c = objeto(contato);
        const id = texto(c?.wa_id);
        const nome = texto(objeto(c?.profile)?.name);
        if (id && nome) nomes.set(id, nome.trim().slice(0, 80));
      }
      for (const bruta of lista(valor.messages)) {
        const msg = objeto(bruta);
        const wamid = texto(msg?.id);
        const waId = texto(msg?.from);
        const instante = Number(msg?.timestamp);
        if (!msg || !wamid || !waId || !/^\d{8,15}$/.test(waId) || !Number.isFinite(instante)) continue;
        const base = { wamid, waId, nomeDoPerfil: nomes.get(waId) ?? null, numeroId, enviadaEm: new Date(instante * 1000).toISOString() };
        if (msg.type === "text") {
          saida.push({ ...base, tipo: "texto", texto: texto(objeto(msg.text)?.body), midia: null });
        } else if (msg.type === "audio" || msg.type === "image") {
          const corpo = objeto(msg[msg.type]);
          const id = texto(corpo?.id);
          const mime = texto(corpo?.mime_type) ?? (msg.type === "audio" ? "audio/ogg" : "image/jpeg");
          saida.push({
            ...base,
            tipo: msg.type === "audio" ? "audio" : "imagem",
            texto: msg.type === "image" ? texto(corpo?.caption) : null,
            midia: id ? { id, mime: mime.split(";")[0]!.trim() } : null,
          });
        } else {
          saida.push({ ...base, tipo: "outro", texto: null, midia: null });
        }
      }
    }
  }
  return saida;
}

/**
 * O telefone do cliente a partir do wa_id. No Brasil, contas antigas vêm sem o
 * 9 do celular (55 11 8765-4321): o 9 volta para casar com a ficha. Fora do
 * Brasil, null: o cliente fica só com o wa_id.
 */
export function telefoneDoWhatsapp(waId: string): string | null {
  const digitos = waId.replace(/\D/g, "");
  if (digitos.startsWith("55") && digitos.length === 12 && "6789".includes(digitos[4] ?? "")) {
    return normalizarTelefone(`${digitos.slice(0, 4)}9${digitos.slice(4)}`);
  }
  return digitos.startsWith("55") ? normalizarTelefone(digitos) : null;
}

/** Quem entrou no Prosa neste prazo é tratado como quem está trabalhando. */
export const DIAS_DE_PRESENCA = 7;

/**
 * Lead novo vai para quem está usando o sistema: entre os consultores ativos que
 * entraram nos últimos 7 dias, o de menos clientes abertos (no empate, pelo nome).
 * Se ninguém entrou nesse prazo, vale entre todos os ativos: o lead não se perde.
 */
export function escolherConsultor<C extends { id: string; nome: string; abertos: number; entrouEm?: string | null }>(consultores: C[], agora: Date = new Date()): C | null {
  const limite = agora.getTime() - DIAS_DE_PRESENCA * 24 * 3600_000;
  const presentes = consultores.filter((c) => c.entrouEm && new Date(c.entrouEm).getTime() >= limite);
  const entre = presentes.length ? presentes : consultores;
  return [...entre].sort((a, b) => a.abertos - b.abertos || a.nome.localeCompare(b.nome, "pt-BR"))[0] ?? null;
}

/** Até quando dá para responder com texto livre: 24 horas depois da mensagem do cliente. */
export function fimDaJanela(enviadaEm: string): string {
  return new Date(new Date(enviadaEm).getTime() + 24 * 60 * 60 * 1000).toISOString();
}

/** O texto que fica no histórico para o que não é texto. */
export function textoDaMensagem(m: MensagemRecebida): string {
  if (m.tipo === "texto") return m.texto ?? "";
  if (m.tipo === "imagem") return m.texto ? `[foto] ${m.texto}` : "[foto]";
  if (m.tipo === "audio") return "[áudio]";
  return "[mensagem que o Prosa ainda não lê]";
}

export type AvisoDeEnvio = { wamid: string; situacao: "enviada" | "entregue" | "lida" | "falhou"; erro: string | null };

const SITUACAO_DA_META: Record<string, AvisoDeEnvio["situacao"]> = { sent: "enviada", delivered: "entregue", read: "lida", failed: "falhou" };

/** RN-27: os avisos de entrega (sent, delivered, read, failed) das mensagens que o Prosa mandou. */
export function extrairAvisosDeEnvio(aviso: unknown): AvisoDeEnvio[] {
  const raiz = objeto(aviso);
  if (raiz?.object !== "whatsapp_business_account") return [];
  const saida: AvisoDeEnvio[] = [];
  for (const entrada of lista(raiz.entry)) {
    for (const mudanca of lista(objeto(entrada)?.changes)) {
      const m = objeto(mudanca);
      if (m?.field !== "messages") continue;
      for (const st of lista(objeto(m.value)?.statuses)) {
        const s = objeto(st);
        const wamid = texto(s?.id);
        const situacao = SITUACAO_DA_META[String(s?.status ?? "")];
        if (!wamid || !situacao) continue;
        const erro = situacao === "falhou" ? (texto(objeto(lista(s?.errors)[0])?.title) ?? "A Meta não entregou.").slice(0, 300) : null;
        saida.push({ wamid, situacao, erro });
      }
    }
  }
  return saida;
}

/**
 * O que fica do aviso da Meta para depurar: ids, tipos e horários. Telefone, nome e
 * texto ficam de fora (LGPD): a mensagem em si já está na conversa do cliente.
 */
export function resumoDoAviso(aviso: unknown): { mensagens: { id: string; tipo: string; em: string }[]; envios: { id: string; situacao: string; em: string }[] } {
  const mensagens: { id: string; tipo: string; em: string }[] = [];
  const envios: { id: string; situacao: string; em: string }[] = [];
  const entradas = (aviso as { entry?: { changes?: { value?: { messages?: unknown[]; statuses?: unknown[] } }[] }[] })?.entry ?? [];
  for (const e of Array.isArray(entradas) ? entradas : []) {
    for (const c of e?.changes ?? []) {
      for (const m of (c?.value?.messages ?? []) as { id?: unknown; type?: unknown; timestamp?: unknown }[]) {
        mensagens.push({ id: String(m?.id ?? "").slice(0, 120), tipo: String(m?.type ?? "").slice(0, 20), em: String(m?.timestamp ?? "").slice(0, 20) });
      }
      for (const st of (c?.value?.statuses ?? []) as { id?: unknown; status?: unknown; timestamp?: unknown }[]) {
        envios.push({ id: String(st?.id ?? "").slice(0, 120), situacao: String(st?.status ?? "").slice(0, 20), em: String(st?.timestamp ?? "").slice(0, 20) });
      }
    }
  }
  return { mensagens: mensagens.slice(0, 50), envios: envios.slice(0, 50) };
}
