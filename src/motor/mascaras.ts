import { formatarPlaca } from "./placa";

/**
 * O que a pessoa vê enquanto digita. A máscara só arruma a escrita: quem decide se o
 * valor vale continua sendo o esquema de cada formulário, no servidor.
 */

export type Mascara = "placa" | "telefone" | "ano" | "inteiro" | "reais";

const digitos = (texto: string) => texto.replace(/\D/g, "");

/** `(11) 98765-4321` conforme se digita ou cola, com ou sem +55 e o zero da operadora. */
function telefone(texto: string): string {
  let d = digitos(texto);
  if (d.startsWith("00")) d = d.slice(2);
  if (d.length > 11 && d.startsWith("55")) d = d.slice(2);
  if (d.length > 10 && d.startsWith("0")) d = d.slice(1);
  d = d.slice(0, 11);
  if (d.length === 0) return "";
  if (d.length <= 2) return `(${d}`;
  const numero = d.slice(2);
  // Celular tem 5 dígitos antes do traço; fixo tem 4.
  const corte = numero[0] === "9" ? 5 : 4;
  return numero.length <= corte ? `(${d.slice(0, 2)}) ${numero}` : `(${d.slice(0, 2)}) ${numero.slice(0, corte)}-${numero.slice(corte, corte + 4)}`;
}

const inteiro = (texto: string, maximo: number) => digitos(texto).slice(0, maximo);

export function mascarar(tipo: Mascara, texto: string): string {
  if (tipo === "placa") return formatarPlaca(texto);
  if (tipo === "telefone") return telefone(texto);
  if (tipo === "ano") return inteiro(texto, 4);
  if (tipo === "inteiro") return inteiro(texto, 5);
  return inteiro(texto, 7)
    .replace(/^0+(?=\d)/, "")
    .replace(/\B(?=(\d{3})+$)/g, ".");
}

/** O que conta como escrito em cada máscara; o resto é enfeite dela. */
export const contaNaMascara = (tipo: Mascara) => (tipo === "placa" ? /[a-z0-9]/i : /\d/);

/** Onde o cursor fica depois da máscara: logo após o mesmo número de caracteres escritos de antes. */
export function cursorDepoisDe(mascarado: string, digitosAntes: number, conta = /\d/): number {
  if (digitosAntes <= 0) return 0;
  let vistos = 0;
  for (let i = 0; i < mascarado.length; i++) {
    if (conta.test(mascarado[i]!) && ++vistos === digitosAntes) return i + 1;
  }
  return mascarado.length;
}

/** "80.000" vira 80000; vazio ou texto vira null. */
export function lerReais(texto: string): number | null {
  const t = texto.trim().replace(/^R\$\s*/, "");
  if (!/^\d{1,3}(\.\d{3})*$|^\d+$/.test(t)) return null;
  return Number(t.replace(/\./g, ""));
}
