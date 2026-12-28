import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ClienteDoDia } from "@/motor/esfriando";
import type { Dia } from "@/motor/datas";
import { ETAPAS_ATIVAS, type Etapa, type Temperatura } from "@/motor/funil";
import type { ClienteDaLista } from "@/motor/lista-de-clientes";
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
    ultimaConversaEm: c.ultima_conversa_em,
    criadoEm: c.criado_em,
    telefone: c.telefone,
    mensagemSugerida: c.mensagem_sugerida,
  };
}

/** Todos os clientes que quem pede pode ver (a RLS decide), do jeito que a lista usa. */
export async function carregarLista(banco: SupabaseClient<Database>): Promise<ClienteDaLista[]> {
  return (await emPaginas((de, ate) => banco.from("clientes").select("*").order("id").range(de, ate))).map(paraLista);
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
