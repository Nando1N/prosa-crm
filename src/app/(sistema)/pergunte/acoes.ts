"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { abrirChat, chatExiste, eIdDeChat, falasDoChat, listarChats } from "@/banco/chats";
import type { Retorno as RetornoDoFormulario } from "@/componentes/formulario";
import { tituloDoChat, tituloEscrito } from "@/motor/chat";
import { type FalaGuardada, guardarNoHistorico, lerPrintNoChat, responderNoChat, type RespostaDoChat } from "@/banco/pergunta";
import { exigirPerfil } from "@/banco/sessao";
import { bancoDoUsuario } from "@/banco/servidor";
import { hojeEmSaoPaulo } from "@/motor/datas";
import type { Resposta } from "@/motor/pergunta";
import { MAXIMO_DE_PRINTS, TAMANHO_MAXIMO_PRINTS, TIPOS_DE_IMAGEM } from "@/motor/print";

type Retorno = Resposta & { usouIa: boolean; chatId: string | null };
type Banco = Awaited<ReturnType<typeof bancoDoUsuario>>;
const so = (texto: string, chatId: string | null = null): Retorno => ({ texto, links: [], usouIa: false, chatId });

function aposResponder(r: RespostaDoChat, chatId: string | null): Retorno {
  if (r.mudouDados) {
    revalidatePath("/clientes");
    revalidatePath("/");
  }
  return { texto: r.texto, links: r.links, usouIa: r.usouIa, chatId };
}

/** RN-42: a conversa onde a fala entra. Sem conversa (ou com uma que não é de quem pede), abre uma com o nome da pergunta. */
async function conversaDaFala(banco: Banco, chatId: unknown, pergunta: string): Promise<string | null> {
  if (eIdDeChat(chatId) && (await chatExiste(banco, chatId))) return chatId;
  return abrirChat(banco, tituloDoChat(pergunta));
}

/** RN-38: uma pergunta ao Prosa. Confere quem pede; a RLS limita o que se vê. Tudo fica no histórico. */
export async function perguntarAoProsa(texto: string, chatId?: string | null): Promise<Retorno> {
  const perfil = await exigirPerfil();
  const pergunta = String(texto ?? "").trim();
  try {
    const banco = await bancoDoUsuario();
    const r = await responderNoChat(banco, perfil, pergunta, hojeEmSaoPaulo());
    if (!pergunta) return aposResponder(r, eIdDeChat(chatId) ? chatId : null);
    const chat = await conversaDaFala(banco, chatId, pergunta);
    await guardarNoHistorico(banco, { pergunta, resposta: r, tipo: "texto", chatId: chat });
    return aposResponder(r, chat);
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
    const pergunta = `📷 ${arquivos.length === 1 ? "1 print" : `${arquivos.length} prints`}${comentario ? `\n${comentario}` : ""}`;
    const chat = await conversaDaFala(banco, dados.get("chat"), pergunta);
    await guardarNoHistorico(banco, { pergunta, resposta: r, tipo: "print", chatId: chat });
    return aposResponder(r, chat);
  } catch (e) {
    console.error("Erro ao ler o print:", e instanceof Error ? e.message : e);
    return so("Não consegui ler o print agora. Tente de novo em instantes.");
  }
}

/** O botão flutuante abre na conversa usada por último, para continuar de onde parou. */
export async function meuHistorico(): Promise<{ chatId: string | null; falas: FalaGuardada[] }> {
  await exigirPerfil();
  const banco = await bancoDoUsuario();
  const [ultima] = await listarChats(banco, 1);
  return ultima ? { chatId: ultima.id, falas: await falasDoChat(banco, ultima.id, 20) } : { chatId: null, falas: [] };
}

/** RN-42: a pessoa dá o nome que quiser à conversa dela. A RLS não deixa mexer na de outra. */
export async function renomearChat(id: string, _anterior: RetornoDoFormulario, dados: FormData): Promise<RetornoDoFormulario> {
  await exigirPerfil();
  const titulo = tituloEscrito(String(dados.get("titulo") ?? ""));
  if (!titulo) return { erro: "Escreva um nome para a conversa.", campo: "titulo" };
  if (!eIdDeChat(id)) return { erro: "Não achei esta conversa." };
  const banco = await bancoDoUsuario();
  const { data, error } = await banco.from("chats_do_prosa").update({ titulo }).eq("id", id).select("id");
  if (error || !data?.length) return { erro: "Não consegui mudar o nome agora. Tente de novo." };
  revalidatePath("/pergunte");
  return { ok: "Nome mudado." };
}

/** RN-42: apagar tira a conversa da lista de quem apaga. As falas seguem na auditoria do gestor (RN-38). */
export async function apagarChat(id: string): Promise<RetornoDoFormulario> {
  await exigirPerfil();
  if (!eIdDeChat(id)) return { erro: "Não achei esta conversa." };
  const banco = await bancoDoUsuario();
  const { data, error } = await banco.from("chats_do_prosa").delete().eq("id", id).select("id");
  if (error || !data?.length) return { erro: "Não consegui apagar agora. Tente de novo." };
  revalidatePath("/pergunte");
  redirect("/pergunte");
}
