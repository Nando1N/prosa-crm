import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ClienteDoDia } from "@/motor/esfriando";
import type { Dia } from "@/motor/datas";
import { ETAPAS_ATIVAS, type Etapa, type Temperatura } from "@/motor/funil";
import type { ContagemDosAvisos } from "@/motor/avisos";
import { type ClienteDaLista, digitosDoTelefone, type FiltrosDaLista, lerFiltros, type Ordem, type RespostaDaLista } from "@/motor/lista-de-clientes";
import { emPaginas } from "./em-paginas";
import type { Database } from "./tipos";

export type LinhaCliente = Database["public"]["Tables"]["clientes"]["Row"];

/** O que o motor do Hoje precisa, a partir da linha do banco. */
export function paraClienteDoDia(c: LinhaCliente): ClienteDoDia & { telefone: string | null; mensagemSugerida: string | null } {
  return {
    id: c.id,
    nome: c.nome,
    etapa: c.etapa as Etapa,
    temperatura: c.temperatura as Temperatura,
    proximoPasso: c.proximo_passo,
    proximoContatoEm: c.proximo_contato_em,
    proximoContatoHora: c.proximo_contato_hora?.slice(0, 5) ?? null,
    ultimaConversaEm: c.ultima_conversa_em,
    criadoEm: c.criado_em,
    telefone: c.telefone,
    mensagemSugerida: c.mensagem_sugerida,
  };
}

/**
 * RN-34: uma página da lista, já filtrada, ordenada e contada pelo banco. A RLS decide quem aparece.
 * `busca` põe primeiro quem tem o nome começando pelo que foi escrito; é a ordem da busca rápida.
 */
export async function buscarLista(banco: SupabaseClient<Database>, filtros: Omit<FiltrosDaLista, "ordem"> & { ordem: Ordem | "busca" }): Promise<RespostaDaLista> {
  const { data, error } = await banco.rpc("lista_de_clientes", { p: { ...filtros, digitos: digitosDoTelefone(filtros.q) } });
  if (error) throw error;
  return data as unknown as RespostaDaLista;
}

/** RN-39: as contas dos avisos do menu. Sem resposta do banco, o menu segue sem número: ele nunca derruba a tela. */
export async function contarAvisos(banco: SupabaseClient<Database>): Promise<ContagemDosAvisos | null> {
  const contar = async () => (await buscarLista(banco, lerFiltros({}))).contagem.situacao as ContagemDosAvisos;
  try {
    // Uma segunda chance: o menu fica na tela por muito tempo, e um tropeço da rede o deixaria sem número.
    return await contar().catch(contar);
  } catch (erro) {
    console.error("Avisos do menu:", (erro as { code?: string }).code || "sem resposta");
    return null;
  }
}

/** RN-05: os clientes em andamento e os decididos desde `desde`, do mexido há menos tempo para o mais antigo. */
export async function carregarFunil(banco: SupabaseClient<Database>, desde: Dia): Promise<ClienteDaLista[]> {
  const linhas = await emPaginas((de, ate) =>
    banco
      .from("clientes")
      .select("*")
      .or(`etapa.in.(${ETAPAS_ATIVAS.join(",")}),atualizado_em.gte.${desde}T00:00:00-03:00`)
      .order("atualizado_em", { ascending: false })
      .order("id")
      .range(de, ate),
  );
  return linhas.map(paraLista);
}

function paraLista(c: LinhaCliente): ClienteDaLista {
  return {
    ...paraClienteDoDia(c),
    consultorId: c.consultor_id,
    cidade: c.cidade,
    veiculo: [c.veiculo_modelo, c.veiculo_ano].filter(Boolean).join(" "),
    objecoes: c.objecoes ?? [],
    atualizadoEm: c.atualizado_em,
  };
}
