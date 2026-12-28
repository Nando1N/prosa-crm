"use server";

import { revalidatePath } from "next/cache";
import { responderNoChat } from "@/banco/pergunta";
import { exigirPerfil } from "@/banco/sessao";
import { bancoDoUsuario } from "@/banco/servidor";
import { hojeEmSaoPaulo } from "@/motor/datas";
import type { Resposta } from "@/motor/pergunta";

/** RN-38: uma pergunta ao Prosa. Confere quem pede; a RLS limita o que se vê. */
export async function perguntarAoProsa(texto: string): Promise<Resposta & { usouIa: boolean }> {
  const perfil = await exigirPerfil();
  try {
    const r = await responderNoChat(await bancoDoUsuario(), perfil, String(texto ?? ""), hojeEmSaoPaulo());
    if (r.mudouDados) {
      revalidatePath("/clientes");
      revalidatePath("/");
    }
    return { texto: r.texto, links: r.links, usouIa: r.usouIa };
  } catch (e) {
    console.error("Erro no Pergunte ao Prosa:", e instanceof Error ? e.message : e);
    return { texto: "Não consegui responder agora. Tente de novo em instantes.", links: [], usouIa: false };
  }
}
