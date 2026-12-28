import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ClienteDoDia } from "@/motor/esfriando";
import type { Etapa, Temperatura } from "@/motor/funil";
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
  const linhas = await emPaginas((de, ate) => banco.from("clientes").select("*").order("id").range(de, ate));
  return linhas.map((c) => ({
    ...paraClienteDoDia(c),
    consultorId: c.consultor_id,
    cidade: c.cidade,
    veiculo: [c.veiculo_modelo, c.veiculo_ano].filter(Boolean).join(" "),
    objecoes: c.objecoes ?? [],
    atualizadoEm: c.atualizado_em,
  }));
}
