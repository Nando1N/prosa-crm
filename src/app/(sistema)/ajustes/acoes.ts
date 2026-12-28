"use server";

import { revalidatePath } from "next/cache";
import { gravarTabelaDePrecos } from "@/banco/ajustes";
import { bancoDoUsuario } from "@/banco/servidor";
import { exigirGestor } from "@/banco/sessao";
import type { Retorno } from "@/componentes/formulario";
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
