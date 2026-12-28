"use server";

import { revalidatePath } from "next/cache";
import { carregarHistorico, type FalaGuardada, guardarNoHistorico, lerPrintNoChat, responderNoChat, type RespostaDoChat } from "@/banco/pergunta";
import { exigirPerfil } from "@/banco/sessao";
import { bancoDoUsuario } from "@/banco/servidor";
import { hojeEmSaoPaulo } from "@/motor/datas";
import type { Resposta } from "@/motor/pergunta";
import { MAXIMO_DE_PRINTS, TAMANHO_MAXIMO_PRINTS, TIPOS_DE_IMAGEM } from "@/motor/print";

type Retorno = Resposta & { usouIa: boolean };
const so = (texto: string): Retorno => ({ texto, links: [], usouIa: false });

function aposResponder(r: RespostaDoChat): Retorno {
  if (r.mudouDados) {
    revalidatePath("/clientes");
    revalidatePath("/");
  }
  return { texto: r.texto, links: r.links, usouIa: r.usouIa };
}

/** RN-38: uma pergunta ao Prosa. Confere quem pede; a RLS limita o que se vê. Tudo fica no histórico. */
export async function perguntarAoProsa(texto: string): Promise<Retorno> {
  const perfil = await exigirPerfil();
  const pergunta = String(texto ?? "").trim();
  try {
    const banco = await bancoDoUsuario();
    const r = await responderNoChat(banco, perfil, pergunta, hojeEmSaoPaulo());
    if (pergunta) await guardarNoHistorico(banco, { pergunta, resposta: r, tipo: "texto" });
    return aposResponder(r);
  } catch (e) {
    console.error("Erro no Pergunte ao Prosa:", e instanceof Error ? e.message : e);
    return so("Não consegui responder agora. Tente de novo em instantes.");
  }
}

/** RN-40: o print da conversa do WhatsApp. As imagens só passam pela memória do servidor. */
export async function mandarPrintAoProsa(dados: FormData): Promise<Retorno> {
  const perfil = await exigirPerfil();
  const arquivos = dados.getAll("print").filter((a): a is File => a instanceof File && a.size > 0);
  const comentario = String(dados.get("texto") ?? "").slice(0, 500);
  if (!arquivos.length) return so("Escolha o print da conversa.");
  if (arquivos.length > MAXIMO_DE_PRINTS) return so(`Mande até ${MAXIMO_DE_PRINTS} prints por vez.`);
  if (arquivos.some((a) => !(TIPOS_DE_IMAGEM as readonly string[]).includes(a.type))) return so("Mande o print como imagem (PNG, JPG ou WebP).");
  if (arquivos.reduce((t, a) => t + a.size, 0) > TAMANHO_MAXIMO_PRINTS) return so("Os prints passaram de 4 MB. Mande menos imagens por vez.");
  try {
    const banco = await bancoDoUsuario();
    const imagens = await Promise.all(arquivos.map(async (a) => ({ base64: Buffer.from(await a.arrayBuffer()).toString("base64"), tipo: a.type })));
    const r = await lerPrintNoChat(banco, perfil, imagens, comentario, hojeEmSaoPaulo());
    await guardarNoHistorico(banco, { pergunta: `📷 ${arquivos.length === 1 ? "1 print" : `${arquivos.length} prints`}${comentario ? `\n${comentario}` : ""}`, resposta: r, tipo: "print" });
    return aposResponder(r);
  } catch (e) {
    console.error("Erro ao ler o print:", e instanceof Error ? e.message : e);
    return so("Não consegui ler o print agora. Tente de novo em instantes.");
  }
}

/** O histórico de quem está logado, para o chat abrir de onde parou. */
export async function meuHistorico(): Promise<FalaGuardada[]> {
  const perfil = await exigirPerfil();
  return carregarHistorico(await bancoDoUsuario(), perfil.id);
}
