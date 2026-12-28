import { estaAtiva, type Etapa } from "./funil";

/**
 * RN-38: o que ainda falta saber do cliente para cotar e acompanhar. A IA nunca
 * inventa: o que a conversa não disse fica aqui, para o consultor perguntar.
 */
export type FichaParaConferir = {
  etapa: Etapa;
  telefone: string | null;
  cidade: string | null;
  veiculoMarca: string | null;
  veiculoModelo: string | null;
  veiculoAno: number | null;
  fipeMaximo: number | null;
  proximoPasso: string | null;
  proximoContatoEm: string | null;
};

export type Falta = { campo: keyof FichaParaConferir | "fipe"; rotulo: string; como: string };

export function faltaNaFicha(f: FichaParaConferir): Falta[] {
  const falta: Falta[] = [];
  if (!f.telefone) falta.push({ campo: "telefone", rotulo: "telefone (WhatsApp)", como: "pergunte o WhatsApp para mandar a cotação" });
  if (!f.veiculoModelo) falta.push({ campo: "veiculoModelo", rotulo: "modelo do veículo", como: "qual carro, moto ou caminhão" });
  else if (!f.veiculoMarca) falta.push({ campo: "veiculoMarca", rotulo: "marca do veículo", como: "a marca, para a FIPE" });
  if (!f.veiculoAno) falta.push({ campo: "veiculoAno", rotulo: "ano do veículo", como: "o ano muda o valor da FIPE" });
  if (!f.cidade) falta.push({ campo: "cidade", rotulo: "cidade", como: "onde o veículo dorme muda a cotação" });
  if (f.veiculoModelo && f.veiculoAno && f.fipeMaximo === null) falta.push({ campo: "fipe", rotulo: "valor FIPE", como: "toque em Consultar a FIPE na ficha" });
  if (estaAtiva(f.etapa) && !f.proximoContatoEm) falta.push({ campo: "proximoContatoEm", rotulo: "data do próximo contato", como: "combine quando falar de novo" });
  return falta;
}

/** A frase curta que o chat acrescenta depois de ler ou cadastrar. Vazia quando nada falta. */
export function fraseDoQueFalta(falta: Falta[]): string {
  if (!falta.length) return "Ficha completa para cotar. ✅";
  const nomes = falta.map((f) => f.rotulo);
  const lista = nomes.length === 1 ? nomes[0] : `${nomes.slice(0, -1).join(", ")} e ${nomes.at(-1)}`;
  return `Ainda falta saber: ${lista}. Quando souber, me conte aqui que eu preencho.`;
}
