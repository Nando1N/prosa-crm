/**
 * Datas do CRM. "Hoje" é sempre o dia em São Paulo, nunca o do servidor
 * (a Vercel roda em UTC: às 22h de São Paulo, lá já é amanhã).
 *
 * Um "dia" aqui é um texto `AAAA-MM-DD`. Comparar dois dias é comparar textos.
 */

export const FUSO = "America/Sao_Paulo";

export type Dia = string;

const FORMATO_DIA = new Intl.DateTimeFormat("en-CA", {
  timeZone: FUSO,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** O dia em São Paulo de um instante. */
export function diaEmSaoPaulo(instante: Date | string): Dia {
  const data = typeof instante === "string" ? new Date(instante) : instante;
  if (Number.isNaN(data.getTime())) throw new Error(`Data inválida: ${String(instante)}`);
  return FORMATO_DIA.format(data);
}

export function hojeEmSaoPaulo(agora: Date = new Date()): Dia {
  return diaEmSaoPaulo(agora);
}

function paraUtc(dia: Dia): number {
  const [ano, mes, d] = dia.split("-").map(Number);
  return Date.UTC(ano ?? 0, (mes ?? 1) - 1, d ?? 1);
}

/** Quantos dias de calendário vão de `de` até `ate` (negativo se `ate` vem antes). */
export function diasEntre(de: Dia, ate: Dia): number {
  return Math.round((paraUtc(ate) - paraUtc(de)) / 86_400_000);
}

export function somarDias(dia: Dia, dias: number): Dia {
  return new Date(paraUtc(dia) + dias * 86_400_000).toISOString().slice(0, 10);
}

export function eDiaValido(texto: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false;
  return new Date(paraUtc(texto)).toISOString().slice(0, 10) === texto;
}

/** "1 dia", "3 dias". */
export function contarDias(n: number): string {
  return `${n} ${n === 1 ? "dia" : "dias"}`;
}

const NOME_DO_MES = new Intl.DateTimeFormat("pt-BR", { month: "long", timeZone: "UTC" });

/** "dezembro". */
export const nomeDoMes = (dia: Dia) => NOME_DO_MES.format(new Date(paraUtc(dia)));
