import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Dia } from "@/motor/datas";
import type { Etapa } from "@/motor/funil";
import { calcularPainel, type MetaDoPainel, type Painel, type Periodo, type TipoDeMeta } from "@/motor/paineis";
import type { Database } from "./tipos";

/**
 * RN-30: busca o que o painel precisa com o banco de quem pede. A RLS deixa o
 * consultor só com os clientes dele; o gestor vê o time todo.
 */
export async function carregarPainel(
  banco: SupabaseClient<Database>,
  periodo: Periodo,
  hoje: Dia,
  quem: { consultores: { id: string; nome: string }[]; comMetas: boolean },
): Promise<Painel> {
  const desde = `${periodo.inicio}T00:00:00-03:00`;
  const mes = `${hoje.slice(0, 7)}-01`;
  const [clientes, eventos, mensagens, metas] = await Promise.all([
    banco.from("clientes").select("id, consultor_id, criado_em, etapa, proximo_contato_em, objecoes"),
    banco.from("eventos").select("cliente_id, em, detalhe").in("tipo", ["etapa", "reaberto"]).gte("em", desde).limit(5000),
    banco.from("mensagens").select("cliente_id, lado, enviada_em").gte("enviada_em", desde).not("lado", "is", null).order("enviada_em").limit(10000),
    quem.comMetas ? banco.from("metas").select("perfil_id, tipo, alvo").eq("mes", mes) : Promise.resolve({ data: [] as { perfil_id: string | null; tipo: string; alvo: number }[], error: null }),
  ]);
  if (clientes.error || eventos.error) throw new Error("Não foi possível carregar o painel.");
  return calcularPainel(
    {
      consultores: quem.consultores,
      clientes: (clientes.data ?? []).map((c) => ({
        id: c.id,
        consultorId: c.consultor_id,
        criadoEm: c.criado_em,
        etapa: c.etapa as Etapa,
        proximoContatoEm: c.proximo_contato_em,
        objecoes: c.objecoes ?? [],
      })),
      eventos: (eventos.data ?? []).map((e) => {
        const d = (e.detalhe ?? {}) as { para?: string; motivo_perda?: string | null };
        return { clienteId: e.cliente_id, em: e.em, para: (d.para ?? "") as Etapa, motivoPerda: d.motivo_perda ?? null };
      }),
      mensagens: (mensagens.data ?? []).map((m) => ({ clienteId: m.cliente_id, lado: m.lado as "cliente" | "consultor" | null, enviadaEm: m.enviada_em })),
      metas: (metas.data ?? []).map((m): MetaDoPainel => ({ perfilId: m.perfil_id, tipo: m.tipo as TipoDeMeta, alvo: m.alvo })),
    },
    periodo,
    hoje,
  );
}
