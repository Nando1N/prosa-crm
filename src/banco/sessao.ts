import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { bancoDoUsuario } from "./servidor";

export type Perfil = { id: string; nome: string; papel: "gestor" | "consultor"; whatsapp: string | null; email: string };

/** Quem está usando, ou null se não entrou ou foi desativado (RN-03). */
export const perfilAtual = cache(async (): Promise<Perfil | null> => {
  const banco = await bancoDoUsuario();
  const { data: sessao } = await banco.auth.getClaims();
  if (!sessao) return null;
  const { data } = await banco.from("perfis").select("id, nome, papel, whatsapp, ativo").eq("id", sessao.claims.sub).maybeSingle();
  if (!data?.ativo) return null;
  return { id: data.id, nome: data.nome, papel: data.papel as Perfil["papel"], whatsapp: data.whatsapp, email: sessao.claims.email ?? "" };
});

export async function exigirPerfil() {
  return (await perfilAtual()) ?? redirect("/entrar?desativado=1");
}

export async function exigirGestor() {
  const perfil = await exigirPerfil();
  if (perfil.papel !== "gestor") redirect("/sem-acesso");
  return perfil;
}
