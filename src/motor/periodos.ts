import { type Dia, diasEntre, eDiaValido, somarDias } from "./datas";

/**
 * RN-32: o período dos painéis e o período anterior equivalente, com quem ele se
 * compara. "Este mês" compara com os mesmos dias do mês passado, e não com o mês cheio.
 */

export type Periodo = { inicio: Dia; fim: Dia };
export const TIPOS_DE_PERIODO = ["hoje", "7d", "30d", "mes", "mes_passado", "90d", "livre"] as const;
export type TipoDePeriodo = (typeof TIPOS_DE_PERIODO)[number];

export const ROTULO_PERIODO: Record<TipoDePeriodo, string> = {
  hoje: "Hoje",
  "7d": "7 dias",
  "30d": "30 dias",
  mes: "Este mês",
  mes_passado: "Mês passado",
  "90d": "90 dias",
  livre: "Escolher datas",
};

/** O maior intervalo que o painel busca. */
export const MAXIMO_DE_DIAS = 366;

const primeiroDoMes = (dia: Dia): Dia => `${dia.slice(0, 7)}-01`;
const ultimoDoMesAnterior = (dia: Dia): Dia => somarDias(primeiroDoMes(dia), -1);
export const ultimoDoMes = (dia: Dia): Dia => ultimoDoMesAnterior(somarDias(primeiroDoMes(dia), 32));
const menor = (a: Dia, b: Dia): Dia => (a < b ? a : b);
export const diasDoPeriodo = (p: Periodo) => diasEntre(p.inicio, p.fim) + 1;

export function periodoDe(tipo: Exclude<TipoDePeriodo, "livre">, hoje: Dia): Periodo {
  switch (tipo) {
    case "hoje":
      return { inicio: hoje, fim: hoje };
    case "7d":
      return { inicio: somarDias(hoje, -6), fim: hoje };
    case "30d":
      return { inicio: somarDias(hoje, -29), fim: hoje };
    case "90d":
      return { inicio: somarDias(hoje, -89), fim: hoje };
    case "mes_passado": {
      const fim = ultimoDoMesAnterior(hoje);
      return { inicio: primeiroDoMes(fim), fim };
    }
    case "mes":
      return { inicio: primeiroDoMes(hoje), fim: hoje };
  }
}

/** O período de mesmo tamanho, logo antes. Nos meses, os dias equivalentes do mês anterior. */
export function periodoAnterior(tipo: TipoDePeriodo, p: Periodo): Periodo {
  if (tipo === "mes" || tipo === "mes_passado") {
    const ultimo = ultimoDoMesAnterior(p.inicio);
    const inicio = primeiroDoMes(ultimo);
    return { inicio, fim: tipo === "mes" ? menor(somarDias(inicio, diasEntre(p.inicio, p.fim)), ultimo) : ultimo };
  }
  const fim = somarDias(p.inicio, -1);
  return { inicio: somarDias(fim, 1 - diasDoPeriodo(p)), fim };
}

export type PeriodoEscolhido = { tipo: TipoDePeriodo; periodo: Periodo; anterior: Periodo };

/** Lê o período do endereço. Qualquer coisa estranha volta para "Este mês". */
export function lerPeriodo(parametros: Record<string, string | string[] | undefined>, hoje: Dia): PeriodoEscolhido {
  const texto = (nome: string) => (typeof parametros[nome] === "string" ? parametros[nome] : "");
  const montar = (tipo: TipoDePeriodo, periodo: Periodo) => ({ tipo, periodo, anterior: periodoAnterior(tipo, periodo) });

  const pedido = texto("periodo");
  if (pedido === "livre") {
    const [de, ate] = [texto("de"), texto("ate")];
    if (eDiaValido(de) && eDiaValido(ate) && de <= ate && de <= hoje) {
      const periodo = { inicio: de, fim: menor(ate, hoje) };
      if (diasDoPeriodo(periodo) <= MAXIMO_DE_DIAS) return montar("livre", periodo);
    }
  } else {
    const tipo = TIPOS_DE_PERIODO.find((t): t is Exclude<TipoDePeriodo, "livre"> => t === pedido && t !== "livre");
    if (tipo) return montar(tipo, periodoDe(tipo, hoje));
  }
  return montar("mes", periodoDe("mes", hoje));
}

export const dentroDoPeriodo = (dia: Dia, p: Periodo) => dia >= p.inicio && dia <= p.fim;

/** A segunda-feira da semana do dia. */
export function segundaDaSemana(dia: Dia): Dia {
  const semana = new Date(`${dia}T12:00:00Z`).getUTCDay(); // 0 = domingo
  return somarDias(dia, semana === 0 ? -6 : 1 - semana);
}

/** Os pontos do gráfico: um por dia até duas semanas; depois, um por semana, cortado nas pontas do período. */
export function fatiasDoPeriodo(p: Periodo): Periodo[] {
  const passo = diasDoPeriodo(p) <= 14 ? 1 : 7;
  const fatias: Periodo[] = [];
  for (let dia = passo === 1 ? p.inicio : segundaDaSemana(p.inicio); dia <= p.fim; dia = somarDias(dia, passo)) {
    fatias.push({ inicio: dia < p.inicio ? p.inicio : dia, fim: menor(somarDias(dia, passo - 1), p.fim) });
  }
  return fatias;
}
