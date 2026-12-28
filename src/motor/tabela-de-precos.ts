import type { LinhaDaTabela } from "./fipe";
import { lerReais } from "./mascaras";

/** RN-36: a tabela de preços que o gestor edita e a cotação usa (RN-28). */

export const MAXIMO_DE_FAIXAS = 20;
export type FaixaDigitada = { ate_valor: string; mensalidade: string; adesao: string };
type Leitura = { tabela: LinhaDaTabela[]; erro?: undefined } | { tabela?: undefined; erro: string; campo: string };

/** Confere as faixas digitadas e devolve em ordem. `campo` é `coluna-linha`, o nome do campo na tela. */
export function lerTabela(faixas: FaixaDigitada[]): Leitura {
  if (faixas.length === 0) return { erro: "A tabela precisa de pelo menos uma faixa.", campo: "" };
  if (faixas.length > MAXIMO_DE_FAIXAS) return { erro: `Use no máximo ${MAXIMO_DE_FAIXAS} faixas.`, campo: "" };
  const tabela: LinhaDaTabela[] = [];
  for (const [i, f] of faixas.entries()) {
    const erro = (coluna: keyof FaixaDigitada, texto: string): Leitura => ({ erro: texto, campo: `${coluna}-${i}` });
    const [ate_valor, mensalidade, adesao] = [lerReais(f.ate_valor), lerReais(f.mensalidade), lerReais(f.adesao)];
    if (!ate_valor) return erro("ate_valor", "Diga até que valor de carro a faixa vai.");
    if (!mensalidade) return erro("mensalidade", "A mensalidade precisa ser maior que zero.");
    if (adesao === null) return erro("adesao", "Diga a adesão. Pode ser zero.");
    if (tabela.some((t) => t.ate_valor === ate_valor)) return erro("ate_valor", "Já existe uma faixa com este valor.");
    tabela.push({ ate_valor, mensalidade, adesao });
  }
  return { tabela: tabela.sort((a, b) => a.ate_valor - b.ate_valor) };
}
