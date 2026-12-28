"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { guardarAudio, guardarConversa, guardarRelato, lerConversa, TAMANHO_MAXIMO_AUDIO, TIPOS_DE_AUDIO } from "@/banco/leitura";
import { exigirPerfil } from "@/banco/sessao";
import { bancoDoUsuario } from "@/banco/servidor";
import type { Json, TablesUpdate } from "@/banco/tipos";
import type { Retorno } from "@/componentes/formulario";
import { mesmoValor, type ValorDeCampo } from "@/motor/mudancas";
import { normalizarTelefone } from "@/motor/telefone";
import { separarMensagens } from "@/motor/whatsapp";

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

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Trazer conversa pelo menu, sem abrir a ficha antes: a conversa vai para o
 * cliente escolhido, ou cria o cliente com o nome e o número de quem falou.
 */
export async function trazerConversaDoMenu(_: Retorno, dados: FormData): Promise<Retorno> {
  const perfil = await exigirPerfil();
  const texto = String(dados.get("conversa") ?? "");
  const origem = dados.get("origem") === "arquivo" ? "arquivo" : "colada";
  const consultor = String(dados.get("consultor") ?? "").trim() || null;
  const escolha = String(dados.get("cliente") ?? "");
  if (!texto.trim()) return { erro: "Cole a conversa ou escolha o arquivo exportado.", campo: "conversa" };
  if (texto.length > TAMANHO_MAXIMO) return { erro: "A conversa passou de 30 mil caracteres. Cole só a parte mais recente.", campo: "conversa" };
  // Antes de criar um cliente, confere se há mesmo uma conversa.
  if (separarMensagens(texto).mensagens.length === 0) {
    return { erro: "Não encontrei mensagens do WhatsApp neste texto. Cole a conversa com data e hora.", campo: "conversa" };
  }

  const banco = await bancoDoUsuario();
  let clienteId = escolha;
  let criado = false;
  if (escolha === "novo") {
    if (perfil.papel !== "consultor") return { erro: "Escolha um cliente da lista. Quem cadastra cliente é o consultor.", campo: "cliente" };
    const nome = String(dados.get("nome_novo") ?? "").trim().slice(0, 80);
    if (!nome) return { erro: "Diga o nome do cliente novo.", campo: "nome_novo" };
    const telefoneDigitado = String(dados.get("telefone_novo") ?? "").trim();
    const telefone = telefoneDigitado ? normalizarTelefone(telefoneDigitado) : null;
    if (telefoneDigitado && !telefone) return { erro: "Este WhatsApp não parece um número do Brasil com DDD.", campo: "telefone_novo" };
    const { data, error } = await banco.from("clientes").insert({ nome, telefone, consultor_id: perfil.id, etapa: "novo" }).select("id").single();
    if (error?.code === "23505") return { erro: "Este número já é cliente. Escolha o cliente na lista ou fale com o gestor.", campo: "telefone_novo" };
    if (error || !data) return { erro: "Não foi possível cadastrar o cliente agora. Tente de novo." };
    clienteId = data.id;
    criado = true;
  } else if (!UUID.test(escolha)) {
    return { erro: "Escolha de qual cliente é a conversa.", campo: "cliente" };
  }

  const r = await guardarConversa(banco, { perfilId: perfil.id, clienteId, texto, origem, consultor });
  if (r.tipo === "erro") {
    if (criado) redirect(`/clientes/${clienteId}`);
    return { erro: r.erro, campo: "conversa" };
  }
  if (r.tipo === "nada_novo") return { aviso: "Nada novo nesta conversa. Todas as mensagens já estavam no histórico desse cliente." };

  atualizarTelas(clienteId);
  if (r.leitura.tipo === "lida") redirect(`/clientes/${clienteId}/leituras/${r.leitura.leituraId}`);
  // Não lida: a ficha mostra a conversa no histórico, com o botão Ler de novo.
  redirect(`/clientes/${clienteId}`);
}

/** O tipo do áudio pelo arquivo; o .opus do WhatsApp às vezes chega sem tipo. */
function tipoDoAudio(arquivo: File): string | null {
  const tipo = arquivo.type.split(";")[0]!.trim().toLowerCase();
  if ((TIPOS_DE_AUDIO as readonly string[]).includes(tipo)) return tipo === "audio/opus" ? "audio/ogg" : tipo;
  const extensao = arquivo.name.toLowerCase().split(".").pop();
  const porExtensao: Record<string, string> = { opus: "audio/ogg", ogg: "audio/ogg", oga: "audio/ogg", webm: "audio/webm", m4a: "audio/mp4", mp4: "audio/mp4", mp3: "audio/mpeg", aac: "audio/aac", wav: "audio/wav", flac: "audio/flac" };
  return (extensao && porExtensao[extensao]) || null;
}

/** Áudio gravado no navegador ou enviado do WhatsApp (RN-22). */
export async function trazerAudio(clienteId: string, _: Retorno, dados: FormData): Promise<Retorno> {
  const perfil = await exigirPerfil();
  const arquivo = dados.get("audio");
  if (!(arquivo instanceof File) || arquivo.size === 0) return { erro: "Grave um áudio ou escolha o arquivo.", campo: "audio" };
  if (arquivo.size > TAMANHO_MAXIMO_AUDIO) return { erro: "O áudio passou de 4 MB. Mande um de até 2 minutos.", campo: "audio" };
  const tipo = tipoDoAudio(arquivo);
  if (!tipo) return { erro: "Este arquivo não parece um áudio. Use o áudio do WhatsApp (.opus) ou grave aqui.", campo: "audio" };
  const quemFala = dados.get("quem_fala") === "cliente" ? "cliente" : "consultor";

  const base64 = Buffer.from(await arquivo.arrayBuffer()).toString("base64");
  const r = await guardarAudio(await bancoDoUsuario(), { perfilId: perfil.id, clienteId, audio: { base64, tipo }, quemFala, nomeDoConsultor: perfil.nome });
  if (r.tipo === "erro") return { erro: r.erro, campo: "audio" };
  if (r.tipo === "nada_novo") return { aviso: "Este áudio já estava no histórico." };

  atualizarTelas(clienteId);
  if (r.leitura.tipo === "lida") redirect(`/clientes/${clienteId}/leituras/${r.leitura.leituraId}`);
  return { aviso: `O áudio foi transcrito e está no histórico como Não lida. ${r.leitura.motivo}` };
}

/** RN-29: o consultor conta como foi, e a leitura propõe a etapa, a objeção e o próximo passo. */
export async function contarAoProsa(clienteId: string, _: Retorno, dados: FormData): Promise<Retorno> {
  const perfil = await exigirPerfil();
  const texto = String(dados.get("texto") ?? "").trim();
  if (!texto) return { erro: "Conte como foi.", campo: "texto" };
  if (texto.length > 2000) return { erro: "Use no máximo 2.000 caracteres.", campo: "texto" };
  const r = await guardarRelato(await bancoDoUsuario(), { perfilId: perfil.id, clienteId, texto, nomeDoConsultor: perfil.nome });
  if (r.tipo === "erro") return { erro: r.erro, campo: "texto" };
  if (r.tipo === "nada_novo") return { aviso: "Isso já estava no histórico." };
  atualizarTelas(clienteId);
  if (r.leitura.tipo === "lida") redirect(`/clientes/${clienteId}/leituras/${r.leitura.leituraId}`);
  return { aviso: `Guardado no histórico como Não lida. ${r.leitura.motivo}` };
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
