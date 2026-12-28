"use server";

import { revalidatePath } from "next/cache";
import { exigirGestor } from "@/banco/sessao";
import { bancoDoUsuario } from "@/banco/servidor";
import type { Retorno } from "@/componentes/formulario";
import { hojeEmSaoPaulo } from "@/motor/datas";
import { lerAlvo } from "@/motor/paineis";

/** RN-30: o gestor define a meta de vendas do mês, do time e de cada consultor. A RLS confere de novo. */
export async function salvarMetas(_: Retorno, dados: FormData): Promise<Retorno> {
  await exigirGestor();
  const banco = await bancoDoUsuario();
  const mes = `${hojeEmSaoPaulo().slice(0, 7)}-01`;
  const { data: consultores } = await banco.from("perfis").select("id").eq("papel", "consultor").eq("ativo", true);
  const campos: { perfilId: string | null; nome: string }[] = [{ perfilId: null, nome: "meta_time" }, ...(consultores ?? []).map((c) => ({ perfilId: c.id, nome: `meta_${c.id}` }))];

  const lidas: { perfilId: string | null; alvo: number | null }[] = [];
  for (const c of campos) {
    const r = lerAlvo(String(dados.get(c.nome) ?? ""));
    if (!r.ok) return { erro: r.erro, campo: c.nome };
    lidas.push({ perfilId: c.perfilId, alvo: r.alvo });
  }
  for (const l of lidas) {
    const apagar = banco.from("metas").delete().eq("mes", mes).eq("tipo", "vendas");
    const { error: erroApagar } = await (l.perfilId ? apagar.eq("perfil_id", l.perfilId) : apagar.is("perfil_id", null));
    if (erroApagar) return { erro: "Não foi possível salvar as metas agora." };
    if (l.alvo === null) continue;
    const { error } = await banco.from("metas").insert({ perfil_id: l.perfilId, mes, tipo: "vendas", alvo: l.alvo });
    if (error) return { erro: "Não foi possível salvar as metas agora." };
  }
  revalidatePath("/time");
  revalidatePath("/desempenho");
  return { ok: "Metas salvas." };
}
