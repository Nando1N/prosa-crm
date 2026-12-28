import { type Dia, diaEmSaoPaulo, diasEntre } from "./datas";
import { ETAPAS_ATIVAS, type Etapa, type EtapaAtiva, estaAtiva } from "./funil";
import { dentroDoPeriodo as dentro, fatiasDoPeriodo, type Periodo } from "./periodos";

/**
 * RN-30: metas e painéis calculados do histórico de eventos (decisão 0011).
 * Funções puras: quem chama busca os dados com o banco de quem pede, e a RLS
 * já deixa o consultor só com os clientes dele. O mesmo cálculo serve ao
 * gestor (o time) e ao consultor (Meu desempenho).
 */

export type ClienteDoPainel = {
  id: string;
  consultorId: string;
  criadoEm: string;
  etapa: Etapa;
  proximoContatoEm: Dia | null;
  objecoes: string[];
};
/** Uma mudança de etapa (eventos `etapa` e `reaberto`). */
export type EventoDeEtapa = { clienteId: string; para: Etapa; em: string; motivoPerda: string | null };
export type MensagemDoPainel = { clienteId: string; lado: "cliente" | "consultor" | null; enviadaEm: string };
export type TipoDeMeta = "vendas" | "leads" | "propostas";
/** `perfilId` nulo é a meta do time. */
export type MetaDoPainel = { perfilId: string | null; tipo: TipoDeMeta; alvo: number };

/** A chance de virar venda em cada etapa, para a previsão. É estimativa, e a tela diz isso. */
export const CHANCE_DA_ETAPA: Record<EtapaAtiva, number> = { novo: 0.05, conversando: 0.15, cotacao_enviada: 0.3, negociando: 0.5 };

const percentual = (parte: number, todo: number) => (todo > 0 ? Math.round((parte / todo) * 100) : null);

function mediana(valores: number[]): number | null {
  if (valores.length === 0) return null;
  const v = [...valores].sort((a, b) => a - b);
  const meio = Math.floor(v.length / 2);
  return Math.round(v.length % 2 ? v[meio]! : (v[meio - 1]! + v[meio]!) / 2);
}

type Decisao = { para: "fechado" | "perdido"; dia: Dia; motivoPerda: string | null };

/** A decisão final de cada cliente no período: reaberto e fechado de novo conta uma venda só. */
function decisoesNoPeriodo(eventos: EventoDeEtapa[], p: Periodo): Map<string, Decisao> {
  const decisoes = new Map<string, Decisao>();
  for (const e of [...eventos].sort((a, b) => a.em.localeCompare(b.em))) {
    const dia = diaEmSaoPaulo(e.em);
    if (!dentro(dia, p)) continue;
    if (e.para === "fechado" || e.para === "perdido") decisoes.set(e.clienteId, { para: e.para, dia, motivoPerda: e.motivoPerda });
  }
  return decisoes;
}

export type Atingimento = { alvo: number; atingimento: number } | null;
const atingir = (resultado: number, meta: MetaDoPainel | undefined): Atingimento =>
  meta && meta.alvo > 0 ? { alvo: meta.alvo, atingimento: Math.round((resultado / meta.alvo) * 100) } : null;

type Numeros = { leads: number; vendas: number; perdidos: number; conversao: number | null; propostas: number };

function numeros(clientes: ClienteDoPainel[], eventos: EventoDeEtapa[], p: Periodo): Numeros & { decisoes: Map<string, Decisao> } {
  const ids = new Set(clientes.map((c) => c.id));
  const meus = eventos.filter((e) => ids.has(e.clienteId));
  const decisoes = decisoesNoPeriodo(meus, p);
  const vendas = [...decisoes.values()].filter((d) => d.para === "fechado").length;
  const perdidos = decisoes.size - vendas;
  const propostas = new Set(meus.filter((e) => e.para === "cotacao_enviada" && dentro(diaEmSaoPaulo(e.em), p)).map((e) => e.clienteId)).size;
  return {
    leads: clientes.filter((c) => dentro(diaEmSaoPaulo(c.criadoEm), p)).length,
    vendas,
    perdidos,
    conversao: percentual(vendas, decisoes.size),
    propostas,
    decisoes,
  };
}

export type LinhaDoConsultor = Numeros & { id: string; nome: string; ativos: number; meta: Atingimento };

export type PontoDaEvolucao = Periodo & { leads: number; vendas: number };

export type Painel = Numeros & {
  ativos: number;
  atrasados: number;
  primeiraRespostaMinutos: number | null;
  respondidos: number;
  previsao: number;
  meta: Atingimento;
  funil: { etapa: EtapaAtiva; total: number }[];
  motivosDePerda: { motivo: string; total: number }[];
  objecoes: { objecao: string; total: number }[];
  evolucao: PontoDaEvolucao[];
  porConsultor: LinhaDoConsultor[];
};

export type DadosDoPainel = {
  consultores: { id: string; nome: string }[];
  clientes: ClienteDoPainel[];
  eventos: EventoDeEtapa[];
  mensagens: MensagemDoPainel[];
  metas: MetaDoPainel[];
};

export function calcularPainel(d: DadosDoPainel, p: Periodo, hoje: Dia): Painel {
  const n = numeros(d.clientes, d.eventos, p);
  const ativos = d.clientes.filter((c) => estaAtiva(c.etapa));

  // Primeira resposta: primeira mensagem do consultor depois da primeira do cliente, nos leads do período.
  const leadsDoPeriodo = new Set(d.clientes.filter((c) => dentro(diaEmSaoPaulo(c.criadoEm), p)).map((c) => c.id));
  const porCliente = new Map<string, MensagemDoPainel[]>();
  for (const m of d.mensagens) if (leadsDoPeriodo.has(m.clienteId)) porCliente.set(m.clienteId, [...(porCliente.get(m.clienteId) ?? []), m]);
  const tempos: number[] = [];
  for (const lista of porCliente.values()) {
    const ordenada = [...lista].sort((a, b) => a.enviadaEm.localeCompare(b.enviadaEm));
    const doCliente = ordenada.find((m) => m.lado === "cliente");
    const resposta = doCliente && ordenada.find((m) => m.lado === "consultor" && m.enviadaEm > doCliente.enviadaEm);
    if (doCliente && resposta) tempos.push((new Date(resposta.enviadaEm).getTime() - new Date(doCliente.enviadaEm).getTime()) / 60000);
  }

  const contar = <T extends string>(itens: T[]) => {
    const m = new Map<T, number>();
    for (const i of itens) m.set(i, (m.get(i) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  };

  const evolucao = fatiasDoPeriodo(p).map((fatia) => ({
    ...fatia,
    leads: d.clientes.filter((c) => dentro(diaEmSaoPaulo(c.criadoEm), fatia)).length,
    vendas: [...n.decisoes.values()].filter((x) => x.para === "fechado" && dentro(x.dia, fatia)).length,
  }));

  const metaDe = (perfilId: string | null) => d.metas.find((m) => m.perfilId === perfilId && m.tipo === "vendas");

  const porConsultor = d.consultores.map((c) => {
    const deles = d.clientes.filter((x) => x.consultorId === c.id);
    const nc = numeros(deles, d.eventos, p);
    return {
      id: c.id,
      nome: c.nome,
      ativos: deles.filter((x) => estaAtiva(x.etapa)).length,
      leads: nc.leads,
      vendas: nc.vendas,
      perdidos: nc.perdidos,
      conversao: nc.conversao,
      propostas: nc.propostas,
      meta: atingir(nc.vendas, metaDe(c.id)),
    };
  });

  const { decisoes, ...resto } = n;
  return {
    ...resto,
    ativos: ativos.length,
    atrasados: ativos.filter((c) => c.proximoContatoEm !== null && diasEntre(c.proximoContatoEm, hoje) > 0).length,
    primeiraRespostaMinutos: mediana(tempos),
    respondidos: tempos.length,
    previsao: Math.round(n.vendas + ativos.reduce((t, c) => t + CHANCE_DA_ETAPA[c.etapa as EtapaAtiva], 0)),
    meta: atingir(n.vendas, metaDe(null)),
    funil: ETAPAS_ATIVAS.map((etapa) => ({ etapa, total: ativos.filter((c) => c.etapa === etapa).length })),
    motivosDePerda: contar([...decisoes.values()].filter((x) => x.para === "perdido").map((x) => x.motivoPerda ?? "outro")).map(([motivo, total]) => ({ motivo, total })),
    objecoes: contar(d.clientes.flatMap((c) => c.objecoes.map((o) => o.trim().toLowerCase()).filter(Boolean)))
      .slice(0, 5)
      .map(([objecao, total]) => ({ objecao, total })),
    evolucao,
    porConsultor,
  };
}

/** Do maior resultado para o menor: vendas, depois conversão, depois propostas. */
export function classificar(linhas: LinhaDoConsultor[]): LinhaDoConsultor[] {
  return [...linhas].sort((a, b) => b.vendas - a.vendas || (b.conversao ?? -1) - (a.conversao ?? -1) || b.propostas - a.propostas || a.nome.localeCompare(b.nome));
}

export type Comparacao = { direcao: "sobe" | "desce" | "igual"; boa: boolean | null; diferenca: number };

/** RN-32: a diferença para o período anterior. Sem dado de um dos lados, não há o que comparar. */
export function comparar(atual: number | null, antes: number | null, melhor: "maior" | "menor" = "maior"): Comparacao | null {
  if (atual === null || antes === null) return null;
  const diferenca = Math.round(atual - antes);
  if (diferenca === 0) return { direcao: "igual", boa: null, diferenca };
  return { direcao: diferenca > 0 ? "sobe" : "desce", boa: diferenca > 0 === (melhor === "maior"), diferenca: Math.abs(diferenca) };
}

/** "75 min", "2 h 10 min", "1 dia e 3 h". */
export function textoDoTempo(minutos: number | null): string {
  if (minutos === null) return "sem dados";
  if (minutos < 60) return `${Math.max(1, Math.round(minutos))} min`;
  if (minutos < 24 * 60) {
    const h = Math.floor(minutos / 60);
    const m = Math.round(minutos % 60);
    return m ? `${h} h ${m} min` : `${h} h`;
  }
  const dias = Math.floor(minutos / (24 * 60));
  const h = Math.round((minutos % (24 * 60)) / 60);
  return `${dias} ${dias === 1 ? "dia" : "dias"}${h ? ` e ${h} h` : ""}`;
}

/** O alvo que o gestor digita: vazio tira a meta; senão, um inteiro de 1 a 10.000. */
export function lerAlvo(texto: string): { ok: true; alvo: number | null } | { ok: false; erro: string } {
  const t = texto.trim();
  if (!t) return { ok: true, alvo: null };
  if (!/^\d+$/.test(t)) return { ok: false, erro: "Use um número inteiro, sem pontos." };
  const n = Number(t);
  if (n < 1 || n > 10000) return { ok: false, erro: "A meta vai de 1 a 10.000." };
  return { ok: true, alvo: n };
}
