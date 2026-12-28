import "server-only";
import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { cache } from "react";
import { enderecoDaFoto } from "@/motor/foto";
import { acessoAindaVale } from "@/motor/pessoa";
import { bancoDoUsuario } from "./servidor";

export type Perfil = { id: string; nome: string; papel: "gestor" | "consultor"; whatsapp: string | null; foto: string | null; email: string };

/** Quem está usando, ou null se não entrou ou foi desativado (RN-03). */
export const perfilAtual = cache(async (): Promise<Perfil | null> => {
  const banco = await bancoDoUsuario();
  const { data: sessao, error: falha } = await banco.auth.getClaims();
  // Rede fora não é acesso desativado: a tela de erro oferece tentar de novo.
  if (falha && isAuthRetryableFetchError(falha)) throw new Error("Sem resposta do servidor de login.");
  if (!sessao) return null;
  const { data, error } = await banco.from("perfis").select("id, nome, papel, whatsapp, ativo, foto_em, senha_trocada_em").eq("id", sessao.claims.sub).maybeSingle();
  if (error) throw new Error(`Não deu para ler o perfil: ${error.code || "sem resposta"}`);
  if (!data?.ativo) return null;
  // RN-35: o gestor trocou a senha desta pessoa depois de ela entrar: precisa entrar de novo.
  if (!acessoAindaVale(sessao.claims.iat, data.senha_trocada_em)) return null;
  return { id: data.id, nome: data.nome, papel: data.papel as Perfil["papel"], whatsapp: data.whatsapp, foto: enderecoDaFoto(data.id, data.foto_em), email: sessao.claims.email ?? "" };
});

export async function exigirPerfil() {
  return (await perfilAtual()) ?? redirect("/entrar?desativado=1");
}

export async function exigirGestor() {
  const perfil = await exigirPerfil();
  if (perfil.papel !== "gestor") redirect("/sem-acesso");
  return perfil;
}
