import "server-only";
import type { ClienteDoDia } from "@/motor/esfriando";
import type { Etapa, Temperatura } from "@/motor/funil";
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
