"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { exigirGestor, exigirPerfil } from "@/banco/sessao";
import { bancoDoUsuario } from "@/banco/servidor";
import type { Retorno } from "@/componentes/formulario";
import { type CampoDaFicha, CAMPOS_DA_FICHA, conferirFicha, esquemaEtapa, esquemaFicha, type GrupoDaFicha, GRUPOS_DA_FICHA, lerFormulario, primeiroErro } from "@/motor/ficha";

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
  const lido = conferirFicha(CAMPOS_DA_FICHA, lerFormulario(dados, CAMPOS_DA_FICHA));
  if (!lido.dados) return lido;

  const banco = await bancoDoUsuario();
  const { data, error } = await banco
    .from("clientes")
    .insert({ ...lido.dados, consultor_id: perfil.id, etapa: "novo" })
    .select("id")
    .single();
  if (error || !data) return erroDoBanco(error ?? {});
  revalidatePath("/clientes");
  redirect(`/clientes/${data.id}`);
}

/** RN-41: salva uma parte da ficha. Mudar a temperatura à mão vale mais que a IA (RN-12). */
export async function salvarGrupo(id: string, grupo: GrupoDaFicha, _: Retorno, dados: FormData): Promise<Retorno> {
  await exigirPerfil();
  const campos = GRUPOS_DA_FICHA[grupo];
  if (!campos) return { erro: "Parte da ficha desconhecida." };
  const lido = conferirFicha<CampoDaFicha>(campos, lerFormulario(dados, campos));
  if (!lido.dados) return lido;

  const banco = await bancoDoUsuario();
  const { data: atual } = await banco.from("clientes").select("temperatura").eq("id", id).maybeSingle();
  if (!atual) return { erro: "Cliente não encontrado." };
  const mudouTemperatura = grupo === "negocio" && atual.temperatura !== lido.dados.temperatura;
  const { data, error } = await banco
    .from("clientes")
    .update({ ...lido.dados, ...(mudouTemperatura ? { temperatura_manual_em: new Date().toISOString() } : {}) })
    .eq("id", id)
    .select("id");
  if (error) return erroDoBanco(error);
  if (!data?.length) return { erro: "Cliente não encontrado." };
  revalidatePath(`/clientes/${id}`);
  revalidatePath("/clientes");
  revalidatePath("/");
  return { ok: "Salvo." };
}

/** RN-41: põe ou tira um marcador do cliente. A RLS confere se o cliente é de quem pede. */
export async function marcarCliente(id: string, marcadorId: string, marcar: boolean): Promise<Retorno> {
  await exigirPerfil();
  const banco = await bancoDoUsuario();
  const ligacao = { cliente_id: id, marcador_id: marcadorId };
  const { error } = marcar
    ? await banco.from("clientes_marcadores").upsert(ligacao, { ignoreDuplicates: true })
    : await banco.from("clientes_marcadores").delete().match(ligacao);
  if (error) return erroDoBanco(error);
  revalidatePath(`/clientes/${id}`);
  revalidatePath("/clientes");
  return { ok: "Marcadores atualizados." };
}

const esquemaVeiculo = esquemaFicha.pick({ veiculo_marca: true, veiculo_modelo: true, veiculo_ano: true, veiculo_placa: true });
const MAXIMO_DE_VEICULOS = 10;

/** RN-41: outro veículo do mesmo cliente. O principal continua sendo o da ficha. */
export async function acrescentarVeiculo(id: string, _: Retorno, dados: FormData): Promise<Retorno> {
  await exigirPerfil();
  const lido = esquemaVeiculo.safeParse(lerFormulario(dados, Object.keys(esquemaVeiculo.shape)));
  if (!lido.success) return primeiroErro(lido.error);
  const { veiculo_marca: marca, veiculo_modelo: modelo, veiculo_ano: ano, veiculo_placa: placa } = lido.data;
  if (!modelo) return { erro: "Diga o modelo do veículo.", campo: "veiculo_modelo" };
  const banco = await bancoDoUsuario();
  const { count } = await banco.from("veiculos").select("id", { count: "exact", head: true }).eq("cliente_id", id);
  if ((count ?? 0) >= MAXIMO_DE_VEICULOS) return { erro: `São no máximo ${MAXIMO_DE_VEICULOS} veículos por cliente.` };
  const { error } = await banco.from("veiculos").insert({ cliente_id: id, marca, modelo, ano, placa });
  if (error) return erroDoBanco(error);
  revalidatePath(`/clientes/${id}`);
  return { ok: "Veículo acrescentado." };
}

export async function tirarVeiculo(id: string, veiculoId: string): Promise<Retorno> {
  await exigirPerfil();
  const { data, error } = await (await bancoDoUsuario()).from("veiculos").delete().match({ id: veiculoId, cliente_id: id }).select("id");
  if (error) return erroDoBanco(error);
  if (!data.length) return { erro: "Veículo não encontrado." };
  revalidatePath(`/clientes/${id}`);
  return { ok: "Veículo tirado." };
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
  revalidatePath("/funil");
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
