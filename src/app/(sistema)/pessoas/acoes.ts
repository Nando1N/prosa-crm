"use server";

import { randomInt } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { exigirGestor } from "@/banco/sessao";
import { bancoDoServidor } from "@/banco/servidor";
import type { Retorno } from "@/componentes/formulario";
import { normalizarTelefone } from "@/motor/telefone";

/** Os acessos que vão na entrega do teste: ninguém desativa, para todo avaliador conseguir entrar. */
const CONTAS_DE_DEMONSTRACAO = new Set(["helena.gestora@prosa.test", "rafael.consultor@prosa.test"]);
/** O link é público: um teto evita que alguém encha o banco de contas. */
const MAXIMO_DE_PESSOAS = 30;

const esquemaPessoa = z.object({
  nome: z.string().trim().min(2, "Escreva o nome.").max(80, "Use no máximo 80 caracteres."),
  email: z.string().trim().toLowerCase().email("E-mail inválido.").max(120),
  whatsapp: z.string().trim().max(30),
});

/** Senha provisória legível: quatro blocos, sem letras que se confundem. */
function senhaProvisoria(): string {
  const letras = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const bloco = () => Array.from({ length: 4 }, () => letras[randomInt(letras.length)]).join("");
  return `${bloco()}-${bloco()}-${bloco()}`;
}

export type RetornoPessoa = (NonNullable<Retorno> & { senha?: string; email?: string }) | null;

/** RN-03: só o gestor cria acesso, e pelo servidor, porque o banco não deixa ninguém criar perfil. */
export async function criarConsultor(_: RetornoPessoa, dados: FormData): Promise<RetornoPessoa> {
  await exigirGestor();
  const lido = esquemaPessoa.safeParse({
    nome: dados.get("nome") ?? "",
    email: dados.get("email") ?? "",
    whatsapp: dados.get("whatsapp") ?? "",
  });
  if (!lido.success) {
    const erro = lido.error.issues[0];
    return { erro: erro?.message ?? "Confira os campos.", campo: String(erro?.path[0] ?? "") };
  }
  const { nome, email } = lido.data;
  const whatsapp = lido.data.whatsapp ? normalizarTelefone(lido.data.whatsapp) : null;
  if (lido.data.whatsapp && !whatsapp) return { erro: "WhatsApp inválido. Use DDD e número.", campo: "whatsapp" };

  const servidor = bancoDoServidor();
  const { count } = await servidor.from("perfis").select("id", { count: "exact", head: true });
  if ((count ?? 0) >= MAXIMO_DE_PESSOAS) return { erro: `O time já tem ${MAXIMO_DE_PESSOAS} pessoas, o limite desta demonstração.` };

  const senha = senhaProvisoria();
  const { data, error } = await servidor.auth.admin.createUser({ email, password: senha, email_confirm: true });
  if (error || !data.user) {
    if (error?.code === "email_exists" || error?.status === 422) return { erro: "Já existe um acesso com este e-mail.", campo: "email" };
    console.error("Erro ao criar acesso:", error?.message);
    return { erro: "Não foi possível criar o acesso agora. Tente de novo." };
  }
  const perfil = await servidor.from("perfis").insert({ id: data.user.id, nome, papel: "consultor", whatsapp });
  if (perfil.error) {
    await servidor.auth.admin.deleteUser(data.user.id);
    console.error("Erro ao criar perfil:", perfil.error.message);
    return { erro: "Não foi possível criar o acesso agora. Tente de novo." };
  }
  revalidatePath("/pessoas");
  revalidatePath("/time");
  return { ok: `${nome} já pode entrar.`, senha, email };
}

/** RN-03: desativar corta o acesso na hora (o banco confere em toda leitura). Reativar devolve. */
export async function mudarAcesso(id: string, ativo: boolean): Promise<Retorno> {
  const gestor = await exigirGestor();
  if (id === gestor.id) return { erro: "Você não pode desativar o próprio acesso." };

  const servidor = bancoDoServidor();
  const { data: alvo } = await servidor.auth.admin.getUserById(id);
  if (!alvo.user) return { erro: "Pessoa não encontrada." };
  if (!ativo && CONTAS_DE_DEMONSTRACAO.has(alvo.user.email ?? "")) {
    return { erro: "Este é um acesso de demonstração da entrega e fica sempre ativo." };
  }
  const { data, error } = await servidor.from("perfis").update({ ativo }).eq("id", id).select("id");
  if (error || !data?.length) return { erro: "Não foi possível mudar o acesso agora." };
  revalidatePath("/pessoas");
  revalidatePath("/time");
  return { ok: ativo ? "Acesso devolvido." : "Acesso desativado. Os clientes continuam com ele até você passar para outro consultor." };
}
