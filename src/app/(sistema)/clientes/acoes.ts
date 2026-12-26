"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirGestor, exigirPerfil } from "@/banco/sessao";
import { bancoDoUsuario } from "@/banco/servidor";
import type { Retorno } from "@/componentes/formulario";
import { esquemaEtapa, esquemaFicha, lerFormulario, primeiroErro } from "@/motor/ficha";

const CAMPOS_FICHA = [
  "nome",
  "telefone",
  "cidade",
  "uf",
  "veiculo_marca",
  "veiculo_modelo",
  "veiculo_ano",
  "temperatura",
  "proximo_passo",
  "proximo_contato_em",
  "objecoes",
  "interesses",
] as const;

const TELEFONE_REPETIDO = "Este número já é cliente de outro consultor. Fale com o gestor.";

function erroDoBanco(error: { code?: string; message?: string }): Retorno {
  if (error.code === "23505") return { erro: TELEFONE_REPETIDO, campo: "telefone" };
  if (error.code === "42501") return { erro: "Você não tem permissão para isso." };
  console.error("Erro do banco ao salvar cliente:", error.message);
  return { erro: "Não foi possível salvar agora. Tente de novo em instantes." };
}

/** Cadastra um cliente em nome de quem pede. */
export async function cadastrarCliente(_: Retorno, dados: FormData): Promise<Retorno> {
  const perfil = await exigirPerfil();
  const lido = esquemaFicha.safeParse(lerFormulario(dados, CAMPOS_FICHA));
  if (!lido.success) return primeiroErro(lido.error);

  const banco = await bancoDoUsuario();
  const { data, error } = await banco
    .from("clientes")
    .insert({ ...lido.data, consultor_id: perfil.id, etapa: "novo" })
    .select("id")
    .single();
  if (error || !data) return erroDoBanco(error ?? {});
  revalidatePath("/clientes");
  redirect(`/clientes/${data.id}`);
}

/** Salva a ficha editada à mão. Mudar a temperatura à mão vale mais que a IA (RN-12). */
export async function salvarFicha(id: string, _: Retorno, dados: FormData): Promise<Retorno> {
  await exigirPerfil();
  const lido = esquemaFicha.safeParse(lerFormulario(dados, CAMPOS_FICHA));
  if (!lido.success) return primeiroErro(lido.error);

  const banco = await bancoDoUsuario();
  const { data: atual } = await banco.from("clientes").select("temperatura").eq("id", id).maybeSingle();
  if (!atual) return { erro: "Cliente não encontrado." };

  const mudouTemperatura = atual.temperatura !== lido.data.temperatura;
  const { data, error } = await banco
    .from("clientes")
    .update({ ...lido.data, ...(mudouTemperatura ? { temperatura_manual_em: new Date().toISOString() } : {}) })
    .eq("id", id)
    .select("id");
  if (error) return erroDoBanco(error);
  if (!data?.length) return { erro: "Cliente não encontrado." };
  revalidatePath(`/clientes/${id}`);
  revalidatePath("/");
  return { ok: "Ficha salva." };
}

/** Muda a etapa (RN-05 a RN-07). Fechar ou perder limpa o próximo passo no banco (RN-09). */
export async function mudarEtapa(id: string, _: Retorno, dados: FormData): Promise<Retorno> {
  await exigirPerfil();
  const motivo = String(dados.get("motivo_perda") ?? "");
  const lido = esquemaEtapa.safeParse({
    etapa: String(dados.get("etapa") ?? ""),
    motivo_perda: motivo === "" ? null : motivo,
    motivo_perda_texto: String(dados.get("motivo_perda_texto") ?? ""),
  });
  if (!lido.success) return primeiroErro(lido.error);
  const { etapa, motivo_perda, motivo_perda_texto } = lido.data;

  const banco = await bancoDoUsuario();
  const { data, error } = await banco
    .from("clientes")
    .update(etapa === "perdido" ? { etapa, motivo_perda, motivo_perda_texto: motivo_perda === "outro" ? motivo_perda_texto : null } : { etapa })
    .eq("id", id)
    .select("id");
  if (error) return erroDoBanco(error);
  if (!data?.length) return { erro: "Cliente não encontrado." };
  revalidatePath(`/clientes/${id}`);
  revalidatePath("/");
  return { ok: "Etapa atualizada." };
}

/** RN-21: abrir o WhatsApp registra o contato no histórico. Não muda a etapa. */
export async function registrarContato(id: string, mensagem: string): Promise<{ ok: boolean }> {
  const perfil = await exigirPerfil();
  const banco = await bancoDoUsuario();
  const texto = mensagem.trim().slice(0, 2000) || "Abriu a conversa no WhatsApp.";
  const { error } = await banco.from("conversas").insert({ cliente_id: id, autor_id: perfil.id, origem: "contato_whatsapp", texto, situacao: "lida" });
  if (error) {
    console.error("Erro ao registrar contato:", error.message);
    return { ok: false };
  }
  revalidatePath(`/clientes/${id}`);
  revalidatePath("/");
  return { ok: true };
}

/** Anotação à mão: uma ligação, uma visita. Conta como conversa para o esfriando. */
export async function anotar(id: string, _: Retorno, dados: FormData): Promise<Retorno> {
  const perfil = await exigirPerfil();
  const texto = String(dados.get("texto") ?? "").trim();
  if (!texto) return { erro: "Escreva a anotação.", campo: "texto" };
  if (texto.length > 2000) return { erro: "Use no máximo 2.000 caracteres.", campo: "texto" };
  const banco = await bancoDoUsuario();
  const { error } = await banco.from("conversas").insert({ cliente_id: id, autor_id: perfil.id, origem: "anotacao", texto, situacao: "lida" });
  if (error) return erroDoBanco(error);
  revalidatePath(`/clientes/${id}`);
  revalidatePath("/");
  return { ok: "Anotação guardada." };
}

/** RN-02: o gestor passa o cliente para outro consultor ativo. O gatilho registra no histórico. */
export async function transferirCliente(id: string, _: Retorno, dados: FormData): Promise<Retorno> {
  await exigirGestor();
  const para = String(dados.get("consultor_id") ?? "");
  const banco = await bancoDoUsuario();
  const { data: destino } = await banco.from("perfis").select("id, nome, ativo, papel").eq("id", para).maybeSingle();
  if (!destino || !destino.ativo || destino.papel !== "consultor") return { erro: "Escolha um consultor ativo.", campo: "consultor_id" };

  const { data: atual } = await banco.from("clientes").select("consultor_id").eq("id", id).maybeSingle();
  if (!atual) return { erro: "Cliente não encontrado." };
  if (atual.consultor_id === para) return { erro: "O cliente já é deste consultor.", campo: "consultor_id" };

  const { data, error } = await banco.from("clientes").update({ consultor_id: para }).eq("id", id).select("id");
  if (error) return erroDoBanco(error);
  if (!data?.length) return { erro: "Cliente não encontrado." };
  revalidatePath(`/clientes/${id}`);
  revalidatePath("/clientes");
  revalidatePath("/time");
  return { ok: `Agora é cliente de ${destino.nome}.` };
}
