"use server";

import { revalidatePath } from "next/cache";
import { responderComoConsultor, trocarAtendimento } from "@/banco/envio";
import { exigirPerfil } from "@/banco/sessao";
import { bancoDoServidor, bancoDoUsuario } from "@/banco/servidor";
import type { Retorno } from "@/componentes/formulario";

/**
 * RN-27: responder pelo Prosa. A Meta só aceita o token do servidor, então a
 * gravação usa o banco do servidor, mas só depois de a RLS (banco de quem
 * pede) mostrar que esta pessoa vê o cliente (RN-01).
 */
async function clienteVisivel(id: string): Promise<boolean> {
  const banco = await bancoDoUsuario();
  const { data } = await banco.from("clientes").select("id").eq("id", id).maybeSingle();
  return !!data;
}

export async function responderPeloWhatsapp(clienteId: string, _: Retorno, dados: FormData): Promise<Retorno> {
  const perfil = await exigirPerfil();
  if (!(await clienteVisivel(clienteId))) return { erro: "Cliente não encontrado." };
  const texto = String(dados.get("texto") ?? "");
  const r = await responderComoConsultor(bancoDoServidor(), { clienteId, perfilId: perfil.id, perfilNome: perfil.nome, texto });
  revalidatePath(`/clientes/${clienteId}`);
  return r.ok ? { ok: "Enviada pelo WhatsApp." } : { erro: r.erro, campo: "texto" };
}

export async function mudarAtendimento(clienteId: string, para: "assistente" | "consultor"): Promise<Retorno> {
  const perfil = await exigirPerfil();
  if (!(await clienteVisivel(clienteId))) return { erro: "Cliente não encontrado." };
  await trocarAtendimento(bancoDoServidor(), clienteId, perfil.id, para);
  revalidatePath(`/clientes/${clienteId}`);
  return { ok: para === "assistente" ? "Assistente ligado." : "Agora é você quem responde." };
}
