/** Placa de veículo: antiga (ABC-1234) ou Mercosul (ABC1D23). No banco vai sem traço e em maiúsculas. */
const PLACA = /^[A-Z]{3}\d[A-Z0-9]\d{2}$/;

const limpar = (texto: string) => texto.toUpperCase().replace(/[^A-Z0-9]/g, "");

export function normalizarPlaca(texto: string): string | null {
  const placa = limpar(texto);
  return PLACA.test(placa) ? placa : null;
}

/** O jeito de ler: a antiga leva traço; a Mercosul, não. Serve também para a placa pela metade. */
export function formatarPlaca(texto: string): string {
  const placa = limpar(texto).slice(0, 7);
  return /^[A-Z]{3}\d{2}/.test(placa) ? `${placa.slice(0, 3)}-${placa.slice(3)}` : placa;
}
