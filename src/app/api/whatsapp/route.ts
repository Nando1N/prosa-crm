import { after } from "next/server";
import { envioDeVerdade } from "@/banco/envio";
import { buscarNaFipe } from "@/banco/fipe";
import { atualizarEnvios, baixarDaMeta, limparGuardados, receberDoWhatsapp } from "@/banco/whatsapp";
import { bancoDoServidor } from "@/banco/servidor";
import { assinaturaValida, extrairAvisosDeEnvio, extrairMensagens, responderDesafio, resumoDoAviso } from "@/motor/whatsapp-oficial";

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
    // Só o que serve para depurar, sem telefone, nome nem texto; e nada fica mais de 7 dias.
    await banco.from("whatsapp_eventos").insert({ corpo: resumoDoAviso(aviso) as never });
    await limparGuardados(banco);
    await atualizarEnvios(banco, extrairAvisosDeEnvio(aviso));
    const mensagens = extrairMensagens(aviso);
    if (mensagens.length === 0) return;
    const resultados = await receberDoWhatsapp(banco, mensagens, { numeroId, baixar: baixarDaMeta(token), assistente: envioDeVerdade(), fipe: buscarNaFipe });
    for (const r of resultados) {
      if (r.tipo !== "recebida") {
        console.log("WhatsApp:", r.tipo, r.wamid, r.motivo);
        continue;
      }
      const leitura = r.leitura ? (r.leitura.tipo === "nao_lida" ? `não lida (${r.leitura.motivo})` : r.leitura.tipo) : "sem leitura";
      const assistente = r.assistente ? (r.assistente.tipo === "calado" ? `calado (${r.assistente.motivo})` : `respondeu${r.assistente.enviada ? "" : " sem entregar"}`) : "-";
      console.log("WhatsApp:", r.wamid, "·", leitura, "· assistente", assistente);
    }
  });
  return new Response("ok", { status: 200 });
}
