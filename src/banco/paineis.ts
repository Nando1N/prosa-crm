import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { type Dia, somarDias } from "@/motor/datas";
import type { Etapa } from "@/motor/funil";
import { calcularPainel, type DadosDoPainel, type MetaDoPainel, type Painel, type TipoDeMeta } from "@/motor/paineis";
import { periodoDe, type PeriodoEscolhido } from "@/motor/periodos";
import { type ClienteDoTime, type ConversaTrazida } from "@/motor/time";
import { paraClienteDoDia } from "./clientes";
import { emPaginas } from "./em-paginas";
import type { Database } from "./tipos";

type Banco = SupabaseClient<Database>;
type Pessoa = { id: string; nome: string };

const inicioDoDia = (dia: Dia) => `${dia}T00:00:00-03:00`;
const mesDe = (dia: Dia) => `${dia.slice(0, 7)}-01`;

/** `comparado` é o período anterior; `doMes`, o mês corrente, que o Radar e as metas usam em qualquer filtro. */
export type PaineisCarregados = { painel: Painel; comparado: Painel; doMes: Painel; clientes: ClienteDoTime[] };

/**
 * RN-30 e RN-32: busca uma vez e calcula o período, o anterior e o mês corrente, com o
 * banco de quem pede. A RLS deixa o consultor só com os clientes dele; o gestor vê o time
 * todo, ou um consultor só quando filtra (`soDe`).
 */
export async function carregarPaineis(banco: Banco, escolhido: PeriodoEscolhido, hoje: Dia, consultores: Pessoa[], soDe?: string): Promise<PaineisCarregados> {
  const mes = periodoDe("mes", hoje);
  const desde = inicioDoDia(escolhido.anterior.inicio < mes.inicio ? escolhido.anterior.inicio : mes.inicio);
  const ate = inicioDoDia(somarDias(hoje, 1));
  // Só mês inteiro ou em curso tem meta; nos outros períodos ela não quer dizer nada.
  const mesDoPeriodo = escolhido.tipo === "mes" || escolhido.tipo === "mes_passado" ? mesDe(escolhido.periodo.inicio) : null;

  const [linhas, eventos, mensagens, metas] = await Promise.all([
    emPaginas((de, fim) => {
      const consulta = banco.from("clientes").select("*").order("id").range(de, fim);
      return soDe ? consulta.eq("consultor_id", soDe) : consulta;
    }),
    emPaginas((de, fim) => banco.from("eventos").select("cliente_id, em, detalhe").in("tipo", ["etapa", "reaberto"]).gte("em", desde).lt("em", ate).order("id").range(de, fim)),
    emPaginas((de, fim) => banco.from("mensagens").select("cliente_id, lado, enviada_em").gte("enviada_em", desde).lt("enviada_em", ate).not("lado", "is", null).order("id").range(de, fim)),
    emPaginas((de, fim) => banco.from("metas").select("perfil_id, mes, tipo, alvo").in("mes", [mesDe(hoje), ...(mesDoPeriodo ? [mesDoPeriodo] : [])]).order("id").range(de, fim)),
  ]);

  const quem = soDe ? consultores.filter((c) => c.id === soDe) : consultores;
  const metasDe = (doMes: Dia | null): MetaDoPainel[] =>
    metas.filter((m) => m.mes === doMes).map((m) => ({ perfilId: m.perfil_id, tipo: m.tipo as TipoDeMeta, alvo: m.alvo }));
  const dados: Omit<DadosDoPainel, "metas"> = {
    consultores: quem,
    clientes: linhas.map((c) => ({
      id: c.id,
      consultorId: c.consultor_id,
      criadoEm: c.criado_em,
      etapa: c.etapa as Etapa,
      proximoContatoEm: c.proximo_contato_em,
      objecoes: c.objecoes ?? [],
    })),
    eventos: eventos.map((e) => {
      const d = (e.detalhe ?? {}) as { para?: string; motivo_perda?: string | null };
      return { clienteId: e.cliente_id, em: e.em, para: (d.para ?? "") as Etapa, motivoPerda: d.motivo_perda ?? null };
    }),
    mensagens: mensagens.map((m) => ({ clienteId: m.cliente_id, lado: m.lado as "cliente" | "consultor" | null, enviadaEm: m.enviada_em })),
  };
  const calcular = (periodo: PeriodoEscolhido["periodo"], doMes: Dia | null) => {
    const painel = calcularPainel({ ...dados, metas: metasDe(doMes) }, periodo, hoje);
    return soDe ? { ...painel, meta: painel.porConsultor[0]?.meta ?? null } : painel;
  };

  return {
    painel: calcular(escolhido.periodo, mesDoPeriodo),
    comparado: calcular(escolhido.anterior, null),
    doMes: calcular(mes, mesDe(hoje)),
    clientes: linhas.map((c) => ({ ...paraClienteDoDia(c), consultorId: c.consultor_id })),
  };
}

/** Quem entra no painel do time: os consultores ativos. */
export async function carregarConsultores(banco: Banco): Promise<Pessoa[]> {
  const { data, error } = await banco.from("perfis").select("id, nome").eq("papel", "consultor").eq("ativo", true).order("nome");
  if (error) throw new Error("Não foi possível carregar o time.");
  return data;
}

/** RN-23: as conversas trazidas nos últimos 7 dias, que mostram quem está usando o Prosa. */
export async function carregarConversasTrazidas(banco: Banco, hoje: Dia): Promise<ConversaTrazida[]> {
  const linhas = await emPaginas((de, fim) =>
    banco.from("conversas").select("autor_id, criada_em").in("origem", ["colada", "arquivo", "audio", "print"]).gte("criada_em", inicioDoDia(somarDias(hoje, -6))).order("id").range(de, fim),
  );
  return linhas.map((c) => ({ autorId: c.autor_id, criadaEm: c.criada_em }));
}
