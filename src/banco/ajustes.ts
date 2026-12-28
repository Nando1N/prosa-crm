import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { iaConfigurada } from "@/ia/gemini";
import { type Dia, hojeEmSaoPaulo } from "@/motor/datas";
import type { LinhaDaTabela } from "@/motor/fipe";
import type { CorDoMarcador, Marcador } from "@/motor/marcadores";
import { emPaginas } from "./em-paginas";
import { assistenteLigadoNaEquipe } from "./envio";
import { limiteDiario } from "./leitura";
import { bancoDoServidor } from "./servidor";
import type { Database } from "./tipos";

export async function carregarTabelaDePrecos(banco: SupabaseClient<Database>): Promise<LinhaDaTabela[]> {
  const { data, error } = await banco.from("tabela_precos").select("ate_valor, mensalidade, adesao").order("ate_valor");
  if (error) throw new Error("Não foi possível carregar a tabela de preços.");
  return data;
}

/**
 * RN-28 e RN-36: grava as faixas novas antes de tirar as que saíram. Se algo falhar no
 * meio, a cotação continua tendo tabela.
 */
export async function gravarTabelaDePrecos(banco: SupabaseClient<Database>, tabela: LinhaDaTabela[]): Promise<boolean> {
  const { data, error } = await banco.from("tabela_precos").upsert(tabela, { onConflict: "ate_valor" }).select("ate_valor");
  if (error || data.length !== tabela.length) return false;
  const sairam = await banco.from("tabela_precos").delete().not("ate_valor", "in", `(${tabela.map((f) => f.ate_valor).join(",")})`);
  return !sairam.error;
}

/** RN-41: os marcadores do time, com quantos clientes levam cada um. A RLS conta só os clientes que quem pede vê. */
export async function carregarMarcadores(banco: SupabaseClient<Database>): Promise<(Marcador & { clientes: number })[]> {
  const [marcadores, usos] = await Promise.all([
    banco.from("marcadores").select("id, nome, cor").order("nome"),
    emPaginas((de, ate) => banco.from("clientes_marcadores").select("marcador_id").order("cliente_id").order("marcador_id").range(de, ate)),
  ]);
  if (marcadores.error) throw new Error("Não foi possível carregar os marcadores.");
  const usados = new Map<string, number>();
  for (const u of usos) usados.set(u.marcador_id, (usados.get(u.marcador_id) ?? 0) + 1);
  return marcadores.data.map((m) => ({ id: m.id, nome: m.nome, cor: m.cor as CorDoMarcador, clientes: usados.get(m.id) ?? 0 }));
}

export type SituacaoDasLigacoes = {
  whatsapp: { ligado: boolean; assistente: boolean; ultimaMensagemEm: string | null };
  ia: { ligada: boolean; limite: number; usoDeHoje: { nome: string; leituras: number }[] };
};

/**
 * O que dá para afirmar sobre o WhatsApp e a IA: se estão configurados e o que passou por eles.
 * O uso da IA de cada um só o servidor lê. Só chamar depois de `exigirGestor`.
 */
export async function carregarLigacoes(hoje: Dia = hojeEmSaoPaulo()): Promise<SituacaoDasLigacoes> {
  const servidor = bancoDoServidor();
  const [uso, pessoas, ultima] = await Promise.all([
    servidor.from("uso_ia").select("perfil_id, leituras").eq("dia", hoje).order("leituras", { ascending: false }),
    servidor.from("perfis").select("id, nome").eq("ativo", true),
    servidor.from("whatsapp_eventos").select("recebido_em").order("recebido_em", { ascending: false }).limit(1).maybeSingle(),
  ]);
  const nomes = new Map((pessoas.data ?? []).map((p) => [p.id, p.nome]));
  return {
    whatsapp: {
      ligado: Boolean(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_NUMERO_ID && process.env.WHATSAPP_SEGREDO_APP),
      assistente: assistenteLigadoNaEquipe(),
      ultimaMensagemEm: ultima.data?.recebido_em ?? null,
    },
    ia: {
      ligada: iaConfigurada(),
      limite: limiteDiario(),
      // Só de quem tem acesso hoje: conta desativada não entra na lista.
      usoDeHoje: (uso.data ?? []).filter((u) => nomes.has(u.perfil_id)).map((u) => ({ nome: nomes.get(u.perfil_id)!, leituras: u.leituras })),
    },
  };
}
