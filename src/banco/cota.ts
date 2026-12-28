import type { SupabaseClient } from "@supabase/supabase-js";
import { avisoDaCota, type AvisoDaCota } from "@/motor/cota";
import type { Database } from "./tipos";

/**
 * RN-31: o aviso de cota de quem está logado. Sem IA configurada, não há cota a
 * avisar; se a consulta falhar, nada aparece (o aviso nunca derruba a tela).
 */
export async function carregarAvisoDaCota(
  banco: SupabaseClient<Database>,
  opcoes: { limite: number; ligada: boolean; agora?: Date },
): Promise<AvisoDaCota | null> {
  if (!opcoes.ligada) return null;
  const { data, error } = await banco.rpc("situacao_da_ia");
  const linha = data?.[0];
  if (error || !linha) return null;
  return avisoDaCota(
    {
      usadas: linha.usadas ?? 0,
      limite: opcoes.limite,
      ultimaFalhaDeCota: linha.ultima_falha_de_cota ? new Date(linha.ultima_falha_de_cota) : null,
      ultimoSucesso: linha.ultimo_sucesso ? new Date(linha.ultimo_sucesso) : null,
    },
    opcoes.agora ?? new Date(),
  );
}
