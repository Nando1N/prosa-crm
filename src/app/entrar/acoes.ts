"use server";

import { redirect } from "next/navigation";
import { bancoDoUsuario } from "@/banco/servidor";
import type { Retorno } from "@/componentes/formulario";

export async function entrar(_: Retorno, dados: FormData): Promise<Retorno> {
  const email = String(dados.get("email") ?? "").trim();
  const senha = String(dados.get("senha") ?? "");
  if (!email || !senha) return { erro: "Preencha o e-mail e a senha.", campo: email ? "senha" : "email" };

  const banco = await bancoDoUsuario();
  const { data, error } = await banco.auth.signInWithPassword({ email, password: senha });
  if (error) {
    if (error.status === 429) return { erro: "Muitas tentativas seguidas. Espere alguns minutos." };
    return { erro: "E-mail ou senha não conferem.", campo: "senha" };
  }
  const { data: perfil } = await banco.from("perfis").select("ativo").eq("id", data.user.id).maybeSingle();
  if (!perfil?.ativo) {
    await banco.auth.signOut({ scope: "local" });
    return { erro: "Seu acesso foi desativado pelo gestor." };
  }
  redirect("/");
}

export async function sair() {
  const banco = await bancoDoUsuario();
  await banco.auth.signOut({ scope: "local" });
  redirect("/entrar");
}
