"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { guardarConversa, lerConversa } from "@/banco/leitura";
import { exigirPerfil } from "@/banco/sessao";
import { bancoDoUsuario } from "@/banco/servidor";
import type { Json, TablesUpdate } from "@/banco/tipos";
import type { Retorno } from "@/componentes/formulario";
import { mesmoValor, type ValorDeCampo } from "@/motor/mudancas";

const TAMANHO_MAXIMO = 30_000;
/** Campos que a ficha nunca deixa vazios. */
const CAMPOS_OBRIGATORIOS = new Set(["nome", "temperatura", "etapa"]);

function atualizarTelas(clienteId: string) {
  revalidatePath(`/clientes/${clienteId}`);
  revalidatePath("/clientes");
  revalidatePath("/");
}

/** Colar ou importar uma conversa do WhatsApp (RN-17 a RN-19). */
export async function trazerConversa(clienteId: string, _: Retorno, dados: FormData): Promise<Retorno> {
  const perfil = await exigirPerfil();
  const texto = String(dados.get("conversa") ?? "");
  const origem = dados.get("origem") === "arquivo" ? "arquivo" : "colada";
  const consultor = String(dados.get("consultor") ?? "").trim() || null;
  if (!texto.trim()) return { erro: "Cole a conversa ou escolha o arquivo exportado.", campo: "conversa" };
  if (texto.length > TAMANHO_MAXIMO) {
    return { erro: "A conversa passou de 30 mil caracteres. Cole só a parte mais recente.", campo: "conversa" };
  }

  const r = await guardarConversa(await bancoDoUsuario(), { perfilId: perfil.id, clienteId, texto, origem, consultor });
  if (r.tipo === "erro") return { erro: r.erro, campo: "conversa" };
  if (r.tipo === "nada_novo") return { aviso: "Nada novo nesta conversa. Todas as mensagens já estavam no histórico." };

  atualizarTelas(clienteId);
  if (r.leitura.tipo === "lida") redirect(`/clientes/${clienteId}/leituras/${r.leitura.leituraId}`);
  return { aviso: `Conversa salva no histórico como Não lida. ${r.leitura.motivo}` };
}

/** "Ler de novo" uma conversa que ficou Não lida (RN-19). */
export async function lerDeNovo(clienteId: string, conversaId: string): Promise<Retorno> {
  await exigirPerfil();
  const banco = await bancoDoUsuario();
  const r = await lerConversa(banco, conversaId);
  atualizarTelas(clienteId);
  if (r.tipo === "lida") redirect(`/clientes/${clienteId}/leituras/${r.leituraId}`);
  return { erro: r.motivo };
}

type MudancaDoBanco = {
  id: string;
  leitura_id: string;
  cliente_id: string;
  campo: string;
  valor_anterior: Json;
  valor_novo: Json;
  situacao: string;
};

async function buscarMudanca(id: string) {
  const banco = await bancoDoUsuario();
  const { data } = await banco
    .from("mudancas")
    .select("id, leitura_id, cliente_id, campo, valor_anterior, valor_novo, situacao")
    .eq("id", id)
    .maybeSingle();
  return { banco, mudanca: data as MudancaDoBanco | null };
}

function erroAoAplicar(error: { code?: string; message?: string }): Retorno {
  if (error.code === "23505") return { erro: "Este número já é cliente de outro consultor. Fale com o gestor." };
  if (error.code === "23514") return { erro: "Essa mudança não combina com a etapa atual do cliente. Use Mudar etapa." };
  console.error("Erro ao aplicar mudança:", error.message);
  return { erro: "Não foi possível aplicar agora. Tente de novo." };
}

/** Confirma uma mudança que esperava o toque do consultor (RN-15, RN-08). */
export async function confirmarMudanca(id: string): Promise<Retorno> {
  const perfil = await exigirPerfil();
  const { banco, mudanca } = await buscarMudanca(id);
  if (!mudanca) return { erro: "Mudança não encontrada." };
  if (mudanca.situacao !== "pendente") return { erro: "Esta mudança já foi decidida." };

  const atualizacao: TablesUpdate<"clientes"> = { [mudanca.campo]: mudanca.valor_novo };
  const confirmadas = [mudanca.id];

  // Perdido sempre tem motivo (RN-06): etapa e motivo da mesma leitura são confirmados juntos.
  if ((mudanca.campo === "etapa" && mudanca.valor_novo === "perdido") || mudanca.campo === "motivo_perda") {
    const par = mudanca.campo === "etapa" ? "motivo_perda" : "etapa";
    const { data: outra } = await banco
      .from("mudancas")
      .select("id, valor_novo")
      .eq("leitura_id", mudanca.leitura_id)
      .eq("campo", par)
      .eq("situacao", "pendente")
      .maybeSingle();
    const { data: cliente } = await banco.from("clientes").select("etapa").eq("id", mudanca.cliente_id).maybeSingle();
    const jaPerdido = cliente?.etapa === "perdido";
    if (outra && (par === "motivo_perda" || outra.valor_novo === "perdido")) {
      Object.assign(atualizacao, { [par]: outra.valor_novo });
      confirmadas.push(outra.id);
    } else if (!(mudanca.campo === "motivo_perda" && jaPerdido)) {
      return { erro: "Para marcar como perdido, use Mudar etapa e escolha o motivo." };
    }
    if (atualizacao.motivo_perda === "outro") {
      return { erro: "O motivo é Outro: use Mudar etapa para escrever qual foi." };
    }
  }

  const { data, error } = await banco.from("clientes").update(atualizacao).eq("id", mudanca.cliente_id).select("id");
  if (error) return erroAoAplicar(error);
  if (!data?.length) return { erro: "Cliente não encontrado." };

  await banco
    .from("mudancas")
    .update({ situacao: "aplicada", decidida_por: perfil.id, decidida_em: new Date().toISOString() })
    .in("id", confirmadas);
  atualizarTelas(mudanca.cliente_id);
  return { ok: "Confirmada." };
}

/** Recusa uma mudança pendente. A ficha não muda; fica registrado no histórico. */
export async function recusarMudanca(id: string): Promise<Retorno> {
  const perfil = await exigirPerfil();
  const { banco, mudanca } = await buscarMudanca(id);
  if (!mudanca) return { erro: "Mudança não encontrada." };
  if (mudanca.situacao !== "pendente") return { erro: "Esta mudança já foi decidida." };
  const { error } = await banco
    .from("mudancas")
    .update({ situacao: "recusada", decidida_por: perfil.id, decidida_em: new Date().toISOString() })
    .eq("id", id);
  if (error) return { erro: "Não foi possível recusar agora. Tente de novo." };
  atualizarTelas(mudanca.cliente_id);
  return { ok: "Recusada." };
}

/** RN-16: desfaz uma mudança aplicada, se o campo não mudou de novo depois. */
export async function desfazerMudanca(id: string): Promise<Retorno> {
  const perfil = await exigirPerfil();
  const { banco, mudanca } = await buscarMudanca(id);
  if (!mudanca) return { erro: "Mudança não encontrada." };
  if (mudanca.situacao !== "aplicada") return { erro: "Só uma mudança aplicada pode ser desfeita." };
  if (mudanca.campo === "etapa" || mudanca.campo === "motivo_perda") {
    return { erro: "Para voltar a etapa, use Mudar etapa. Assim o histórico fica certo." };
  }

  const { data: cliente } = await banco.from("clientes").select("*").eq("id", mudanca.cliente_id).maybeSingle();
  if (!cliente) return { erro: "Cliente não encontrado." };
  const atual = (cliente as Record<string, unknown>)[mudanca.campo] as ValorDeCampo;
  if (!mesmoValor(atual ?? null, mudanca.valor_novo as ValorDeCampo)) {
    return { erro: "Este campo já mudou depois. Edite a ficha." };
  }

  if (mudanca.valor_anterior === null && CAMPOS_OBRIGATORIOS.has(mudanca.campo)) {
    return { erro: "Não há um valor anterior para voltar. Edite a ficha." };
  }

  const { error } = await banco
    .from("clientes")
    .update({ [mudanca.campo]: mudanca.valor_anterior } as TablesUpdate<"clientes">)
    .eq("id", mudanca.cliente_id);
  if (error) return erroAoAplicar(error);
  await banco
    .from("mudancas")
    .update({ situacao: "desfeita", decidida_por: perfil.id, decidida_em: new Date().toISOString() })
    .eq("id", id);
  atualizarTelas(mudanca.cliente_id);
  return { ok: "Desfeita." };
}
