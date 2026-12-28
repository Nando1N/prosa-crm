import { type Dia, FUSO } from "./datas";
import { type ClienteDoDia, diasSemConversa, estaEsfriando } from "./esfriando";
import { estaAtiva } from "./funil";
import { montarHoje } from "./hoje";

/**
 * RN-24: o Radar pessoal da tela Hoje. Poucos avisos, cada um com o porquê e os
 * clientes. Cada cliente entra em um aviso só, o primeiro desta ordem.
 */
export const TIPOS_ALERTA = ["atrasados", "quente_esfriando", "cotacao_sem_retorno", "sem_proximo_passo"] as const;
export type TipoAlerta = (typeof TIPOS_ALERTA)[number];

export type AlertaRadar = {
  tipo: TipoAlerta;
  titulo: string;
  porque: string;
  clientes: { id: string; nome: string }[];
};

function plural(n: number, um: string, varios: string): string {
  return n === 1 ? `1 ${um}` : `${n} ${varios}`;
}

const TRATAMENTOS = new Set(["dona", "seu", "sr", "sr.", "sra", "sra.", "dr", "dr.", "dra", "dra."]);

/** O nome pelo qual se chama a pessoa: "Juliana", ou "Dona Cida" quando há tratamento. */
export function nomeDeChamar(nome: string): string {
  const partes = nome.trim().split(/\s+/);
  const [primeiro = "", segundo] = partes;
  return TRATAMENTOS.has(primeiro.toLowerCase()) && segundo ? `${primeiro} ${segundo}` : primeiro;
}

/** "Juliana", "Juliana e Marcos", "Juliana, Marcos e mais 2". */
export function listarNomes(nomes: string[]): string {
  const primeiros = nomes.map(nomeDeChamar);
  if (primeiros.length <= 1) return primeiros.join("");
  if (primeiros.length === 2) return `${primeiros[0]} e ${primeiros[1]}`;
  return `${primeiros[0]}, ${primeiros[1]} e mais ${primeiros.length - 2}`;
}

function tipoDoCliente(c: ClienteDoDia, hoje: Dia): TipoAlerta | null {
  if (!estaAtiva(c.etapa)) return null;
  if (c.proximoContatoEm && c.proximoContatoEm < hoje) return "atrasados";
  if (c.temperatura === "quente" && estaEsfriando(c, hoje)) return "quente_esfriando";
  if (c.etapa === "cotacao_enviada" && estaEsfriando(c, hoje)) return "cotacao_sem_retorno";
  if (!c.proximoContatoEm && c.ultimaConversaEm) return "sem_proximo_passo";
  return null;
}

export function radarPessoal(clientes: ClienteDoDia[], hoje: Dia): AlertaRadar[] {
  const porTipo = new Map<TipoAlerta, ClienteDoDia[]>();
  for (const c of clientes) {
    const tipo = tipoDoCliente(c, hoje);
    if (tipo) porTipo.set(tipo, [...(porTipo.get(tipo) ?? []), c]);
  }
  return TIPOS_ALERTA.flatMap((tipo): AlertaRadar[] => {
    const deles = (porTipo.get(tipo) ?? []).sort((a, b) => diasSemConversa(b, hoje) - diasSemConversa(a, hoje));
    if (deles.length === 0) return [];
    const n = deles.length;
    const nomes = listarNomes(deles.map((c) => c.nome));
    const clientesDoAlerta = deles.map(({ id, nome }) => ({ id, nome }));
    switch (tipo) {
      case "atrasados":
        return [{ tipo, titulo: plural(n, "retorno atrasado", "retornos atrasados"), porque: `${nomes} ${n === 1 ? "esperava" : "esperavam"} seu contato numa data que já passou.`, clientes: clientesDoAlerta }];
      case "quente_esfriando":
        return [{ tipo, titulo: plural(n, "quente esfriando", "quentes esfriando"), porque: `${nomes} ${n === 1 ? "estava pronto" : "estavam prontos"} para fechar e ${n === 1 ? "está" : "estão"} sem conversa. Quente parado esfria rápido.`, clientes: clientesDoAlerta }];
      case "cotacao_sem_retorno":
        return [{ tipo, titulo: plural(n, "cotação sem retorno", "cotações sem retorno"), porque: `${nomes} ${n === 1 ? "recebeu" : "receberam"} a cotação e não ${n === 1 ? "respondeu" : "responderam"}. Pergunte se ficou alguma dúvida.`, clientes: clientesDoAlerta }];
      case "sem_proximo_passo":
        return [{ tipo, titulo: plural(n, "cliente sem próximo passo", "clientes sem próximo passo"), porque: `Com ${nomes}, nada foi combinado. Marque uma data para não perder o fio.`, clientes: clientesDoAlerta }];
    }
  });
}

/** Os três números do topo do Hoje. */
export function numerosDoDia(clientes: ClienteDoDia[], fechadosNoMes: number, hoje: Dia) {
  const paraCuidar = montarHoje(clientes, hoje).reduce((n, s) => n + s.itens.length, 0);
  const quentes = clientes.filter((c) => estaAtiva(c.etapa) && c.temperatura === "quente").length;
  return { paraCuidar, quentes, fechadosNoMes };
}

/** Bom dia até 11h59, boa tarde até 17h59, boa noite depois, no horário de Brasília. */
export function saudacao(agora: Date = new Date()): string {
  const hora = Number(new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, hour: "2-digit", hourCycle: "h23" }).format(agora));
  if (hora >= 5 && hora < 12) return "Bom dia";
  if (hora >= 12 && hora < 18) return "Boa tarde";
  return "Boa noite";
}
