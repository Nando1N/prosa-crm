import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Resposta } from "@/motor/pergunta";
import type { FalaGuardada } from "./pergunta";
import type { Database } from "./tipos";

type Banco = SupabaseClient<Database>;

export type Chat = { id: string; titulo: string; usadaEm: string };

const ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const eIdDeChat = (texto: unknown): texto is string => typeof texto === "string" && ID.test(texto);

/** RN-42: as conversas de quem está logado, a usada por último primeiro. A RLS só entrega as dela. */
export async function listarChats(banco: Banco, limite = 60): Promise<Chat[]> {
  const { data } = await banco.from("chats_do_prosa").select("id, titulo, atualizado_em").order("atualizado_em", { ascending: false }).limit(limite);
  return (data ?? []).map((c) => ({ id: c.id, titulo: c.titulo, usadaEm: c.atualizado_em }));
}

/** Abre uma conversa. O dono é quem está logado: o banco preenche, e não aceita outro. */
export async function abrirChat(banco: Banco, titulo: string): Promise<string | null> {
  const { data, error } = await banco.from("chats_do_prosa").insert({ titulo }).select("id").single();
  if (error) console.error("Conversa do Prosa:", error.message);
  return data?.id ?? null;
}

/** A conversa é de quem pede? A RLS responde: de outra pessoa, não volta nada. */
export async function chatExiste(banco: Banco, id: string): Promise<boolean> {
  if (!eIdDeChat(id)) return false;
  const { data } = await banco.from("chats_do_prosa").select("id").eq("id", id).maybeSingle();
  return !!data;
}

/** As falas de uma conversa, da mais antiga para a mais nova (as últimas `limite`). */
export async function falasDoChat(banco: Banco, chatId: string, limite = 100): Promise<FalaGuardada[]> {
  const { data } = await banco
    .from("conversas_do_prosa")
    .select("id, pergunta, resposta, links, usou_ia, em, tipo")
    .eq("chat_id", chatId)
    .order("em", { ascending: false })
    .limit(limite);
  return (data ?? []).reverse().map((c) => ({ id: c.id, pergunta: c.pergunta, resposta: c.resposta, links: c.links as Resposta["links"], usouIa: c.usou_ia, em: c.em, tipo: c.tipo }));
}
