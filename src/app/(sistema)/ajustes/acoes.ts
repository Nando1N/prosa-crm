"use server";

import { revalidatePath } from "next/cache";
import { gravarTabelaDePrecos } from "@/banco/ajustes";
import { bancoDoUsuario } from "@/banco/servidor";
import { exigirGestor } from "@/banco/sessao";
import type { Retorno } from "@/componentes/formulario";
import { esquemaMarcador, MAXIMO_DE_MARCADORES } from "@/motor/marcadores";
import { lerFormulario } from "@/motor/pessoa";
import { lerTabela, MAXIMO_DE_FAIXAS } from "@/motor/tabela-de-precos";

/** RN-36: o gestor troca a tabela que a cotação usa. A RLS confere de novo. */
export async function salvarTabela(_: Retorno, dados: FormData): Promise<Retorno> {
  await exigirGestor();
  const texto = (coluna: string, i: number) => String(dados.get(`${coluna}-${i}`) ?? "");
  const faixas = Array.from({ length: MAXIMO_DE_FAIXAS + 1 }, (_, i) => i)
    .filter((i) => dados.has(`ate_valor-${i}`))
    .map((i) => ({ ate_valor: texto("ate_valor", i), mensalidade: texto("mensalidade", i), adesao: texto("adesao", i) }));
  const lida = lerTabela(faixas);
  if (!lida.tabela) return lida;
  if (!(await gravarTabelaDePrecos(await bancoDoUsuario(), lida.tabela))) return { erro: "Não foi possível salvar a tabela agora. Tente de novo." };
  revalidatePath("/ajustes");
  revalidatePath("/clientes", "layout");
  return { ok: "Tabela salva. As próximas cotações já usam estes preços." };
}

const erroDoMarcador = (codigo: string): Retorno =>
  codigo === "23505" ? { erro: "Já existe um marcador com este nome.", campo: "nome" } : { erro: "Não foi possível salvar o marcador agora. Tente de novo." };

/** A ficha e a lista de clientes mostram os marcadores: as duas se atualizam junto. */
function marcadoresMudaram() {
  revalidatePath("/ajustes");
  revalidatePath("/clientes", "layout");
}

/** RN-41: os marcadores são do time, e só o gestor mexe na lista. A RLS confere de novo. */
export async function criarMarcador(_: Retorno, dados: FormData): Promise<Retorno> {
  await exigirGestor();
  const lido = lerFormulario(esquemaMarcador, dados);
  if (!lido.dados) return lido;
  const banco = await bancoDoUsuario();
  const { count } = await banco.from("marcadores").select("id", { count: "exact", head: true });
  if ((count ?? 0) >= MAXIMO_DE_MARCADORES) return { erro: `O time já tem ${MAXIMO_DE_MARCADORES} marcadores, o limite. Apague um para criar outro.` };
  const { error } = await banco.from("marcadores").insert(lido.dados);
  if (error) return erroDoMarcador(error.code);
  marcadoresMudaram();
  return { ok: `Marcador ${lido.dados.nome} criado.` };
}

export async function salvarMarcador(id: string, _: Retorno, dados: FormData): Promise<Retorno> {
  await exigirGestor();
  const lido = lerFormulario(esquemaMarcador, dados);
  if (!lido.dados) return lido;
  const { data, error } = await (await bancoDoUsuario()).from("marcadores").update(lido.dados).eq("id", id).select("id");
  if (error) return erroDoMarcador(error.code);
  if (!data.length) return { erro: "Este marcador não existe mais." };
  marcadoresMudaram();
  return { ok: "Marcador salvo." };
}

/** Apagar tira o marcador de todos os clientes que o levam; os clientes continuam como estão. */
export async function apagarMarcador(id: string): Promise<Retorno> {
  await exigirGestor();
  const { error } = await (await bancoDoUsuario()).from("marcadores").delete().eq("id", id);
  if (error) return { erro: "Não foi possível apagar o marcador agora. Tente de novo." };
  marcadoresMudaram();
  return { ok: "Marcador apagado." };
}
