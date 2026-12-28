"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { bancoDoUsuario } from "@/banco/servidor";
import { exigirGestor, exigirPerfil } from "@/banco/sessao";
import type { Retorno } from "@/componentes/formulario";
import { eDiaValido, hojeEmSaoPaulo } from "@/motor/datas";
import { esquemaEtapa, primeiroErro } from "@/motor/ficha";
import { ETAPAS_ATIVAS, ROTULO_ETAPA } from "@/motor/funil";

/** As ações da lista valem para os clientes marcados numa página: no máximo 100. A RLS barra os que não são de quem pede. */
const lerIds = (dados: FormData) => z.array(z.uuid()).min(1).max(100).safeParse(dados.getAll("id"));
const NINGUEM: Retorno = { erro: "Marque de 1 a 100 clientes." };

function responder(mudaram: number, pedidos: number, feito: string, porque: string): Retorno {
  if (mudaram === 0) return { erro: `Nenhum cliente mudou: ${porque}.` };
  for (const caminho of ["/", "/clientes", "/funil", "/time"]) revalidatePath(caminho);
  const ficaram = pedidos - mudaram;
  return { ok: `${mudaram} ${mudaram === 1 ? "cliente" : "clientes"} ${feito}.${ficaram ? ` ${ficaram} ${ficaram === 1 ? "ficou" : "ficaram"} como ${ficaram === 1 ? "estava" : "estavam"}: ${porque}.` : ""}` };
}

function falhou(error: { code?: string; message: string }): Retorno {
  if (error.code === "42501") return { erro: "Você não tem permissão para isso." };
  console.error("Erro do banco numa ação da lista:", error.message);
  return { erro: "Não foi possível salvar agora. Tente de novo em instantes." };
}

/** RN-05 a RN-07 para vários. Quem já foi decidido só reabre pela ficha, um a um. */
export async function mudarEtapaDeVarios(_: Retorno, dados: FormData): Promise<Retorno> {
  await exigirPerfil();
  const ids = lerIds(dados);
  if (!ids.success) return NINGUEM;
  const lido = esquemaEtapa.safeParse({
    etapa: String(dados.get("etapa") ?? ""),
    motivo_perda: String(dados.get("motivo_perda") ?? "") || null,
    motivo_perda_texto: String(dados.get("motivo_perda_texto") ?? ""),
  });
  if (!lido.success) return primeiroErro(lido.error);
  const { etapa, motivo_perda, motivo_perda_texto } = lido.data;
  const banco = await bancoDoUsuario();
  const { data, error } = await banco
    .from("clientes")
    .update(etapa === "perdido" ? { etapa, motivo_perda, motivo_perda_texto: motivo_perda === "outro" ? motivo_perda_texto : null } : { etapa })
    .in("id", ids.data)
    .in("etapa", ETAPAS_ATIVAS)
    .neq("etapa", etapa)
    .select("id");
  if (error) return falhou(error);
  return responder(data.length, ids.data.length, `em ${ROTULO_ETAPA[etapa]}`, "já estava nessa etapa, fechado ou perdido");
}

/** Marca o mesmo dia de retorno para vários. Fechado ou perdido não tem próximo contato (RN-09). */
export async function marcarRetornoDeVarios(_: Retorno, dados: FormData): Promise<Retorno> {
  await exigirPerfil();
  const ids = lerIds(dados);
  if (!ids.success) return NINGUEM;
  const dia = String(dados.get("dia") ?? "");
  if (!eDiaValido(dia) || dia < hojeEmSaoPaulo()) return { erro: "Escolha hoje ou um dia que ainda vem.", campo: "dia" };
  const banco = await bancoDoUsuario();
  const { data, error } = await banco.from("clientes").update({ proximo_contato_em: dia }).in("id", ids.data).in("etapa", ETAPAS_ATIVAS).select("id");
  if (error) return falhou(error);
  return responder(data.length, ids.data.length, `com retorno em ${dia.split("-").reverse().join("/")}`, "está fechado ou perdido");
}

/** RN-02 para vários: o gestor passa os marcados para outro consultor ativo. O gatilho registra no histórico. */
export async function transferirVarios(_: Retorno, dados: FormData): Promise<Retorno> {
  await exigirGestor();
  const ids = lerIds(dados);
  if (!ids.success) return NINGUEM;
  const para = z.uuid().safeParse(dados.get("consultor_id"));
  const banco = await bancoDoUsuario();
  const { data: destino } = para.success ? await banco.from("perfis").select("id, nome, ativo, papel").eq("id", para.data).maybeSingle() : { data: null };
  if (!destino?.ativo || destino.papel !== "consultor") return { erro: "Escolha um consultor ativo.", campo: "consultor_id" };
  const { data, error } = await banco.from("clientes").update({ consultor_id: destino.id }).in("id", ids.data).neq("consultor_id", destino.id).select("id");
  if (error) return falhou(error);
  return responder(data.length, ids.data.length, `com ${destino.nome}`, "já era deste consultor");
}
