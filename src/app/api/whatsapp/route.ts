import { after } from "next/server";
import { baixarDaMeta, receberDoWhatsapp } from "@/banco/whatsapp";
import { bancoDoServidor } from "@/banco/servidor";
import { assinaturaValida, extrairMensagens, responderDesafio } from "@/motor/whatsapp-oficial";

/**
 * RN-25: o webhook da API oficial do WhatsApp.
 * GET: o desafio do cadastro. POST: confere a assinatura, responde 200 logo
 * (a Meta reenvia se demorar) e grava e lê depois, com `after`.
 */

/** A transcrição de um áudio e a leitura podem levar quase um minuto. */
export const maxDuration = 60;

export function GET(request: Request) {
  const desafio = responderDesafio(new URL(request.url).searchParams, process.env.WHATSAPP_VERIFICACAO ?? "");
  return desafio === null ? new Response("Token de verificação inválido", { status: 403 }) : new Response(desafio, { status: 200 });
}

export async function POST(request: Request) {
  const corpo = await request.text();
  if (!assinaturaValida(corpo, request.headers.get("x-hub-signature-256"), process.env.WHATSAPP_SEGREDO_APP ?? "")) {
    return new Response("Assinatura inválida", { status: 401 });
  }
  let aviso: unknown;
  try {
    aviso = JSON.parse(corpo);
  } catch {
    return new Response("JSON inválido", { status: 400 });
  }

  const numeroId = process.env.WHATSAPP_NUMERO_ID ?? "";
  const token = process.env.WHATSAPP_TOKEN ?? "";
  after(async () => {
    const banco = bancoDoServidor();
    await banco.from("whatsapp_eventos").insert({ corpo: aviso as never });
    const mensagens = extrairMensagens(aviso);
    if (mensagens.length === 0) return;
    const resultados = await receberDoWhatsapp(banco, mensagens, { numeroId, baixar: baixarDaMeta(token) });
    for (const r of resultados) console.log("WhatsApp:", r.tipo, r.wamid, r.tipo === "recebida" ? (r.leitura?.tipo ?? "sem leitura") : r.motivo);
  });
  return new Response("ok", { status: 200 });
}
