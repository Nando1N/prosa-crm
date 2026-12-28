"use server";

import { redirect } from "next/navigation";
import { bancoDoUsuario } from "@/banco/servidor";
import { anotarErro, chavesDaTentativa, esquecerErros, tentativaBloqueada } from "@/banco/tentativas";
import type { Retorno } from "@/componentes/formulario";

export async function entrar(_: Retorno, dados: FormData): Promise<Retorno> {
  const email = String(dados.get("email") ?? "").trim();
  const senha = String(dados.get("senha") ?? "");
  if (!email || !senha) return { erro: "Preencha o e-mail e a senha.", campo: email ? "senha" : "email" };

  if (email.length > 254 || senha.length > 200) return { erro: "E-mail ou senha não conferem.", campo: "senha" };
  // Limite por pessoa: 5 senhas erradas do mesmo e-mail (ou 20 do mesmo IP) em 15 minutos.
  const chaves = await chavesDaTentativa(email);
  if (await tentativaBloqueada(chaves)) return { erro: "Muitas tentativas seguidas. Espere 15 minutos e tente de novo." };

  const banco = await bancoDoUsuario();
  const { data, error } = await banco.auth.signInWithPassword({ email, password: senha });
  if (error) {
    if (error.status === 429) return { erro: "Muitas tentativas seguidas. Espere alguns minutos." };
    if (error.code === "invalid_credentials") {
      await anotarErro(chaves);
      return { erro: "E-mail ou senha não conferem.", campo: "senha" };
    }
    // Rede ou servidor fora: a culpa não é da senha, e a tela não pode dizer que é.
    console.error("Erro ao entrar:", error.status, error.code, error.name);
    return { erro: "Não deu para entrar agora. Espere um instante e tente de novo." };
  }
  await esquecerErros(chaves);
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
