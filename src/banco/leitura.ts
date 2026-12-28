import "server-only";
import { chamarGemini, iaConfigurada, modelosDaIa } from "@/ia/gemini";
import { type Chamar, lerComIa, transcreverComIa } from "@/ia/ler";
import { type MensagemDoPedido, montarPedido, textoDaConversa } from "@/ia/pedido";
import { diaEmSaoPaulo, hojeEmSaoPaulo } from "@/motor/datas";
import type { Etapa } from "@/motor/funil";
import { filtrarNovas, imprimir } from "@/motor/impressao";
import { CAMPOS_DA_IA, type FichaAtual, type MudancaSeparada, separarMudancas, type ValorDeCampo } from "@/motor/mudancas";
import { separarMensagens } from "@/motor/whatsapp";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json, TablesUpdate } from "./tipos";

/**
 * O caminho de uma conversa até a ficha (RN-14 a RN-19). Toda escrita usa o
 * banco de quem pede, então a RLS e os gatilhos valem aqui também.
 */

/** Sempre o banco de quem pede (bancoDoUsuario), nunca o do servidor. */
type Banco = SupabaseClient<Database>;

/** Quem lê. Os testes trocam a IA por uma resposta escrita à mão. */
export type Leitor = { chamar: Chamar; modelos: string[]; ligada: boolean; limite: number; cota?: Cota };

/**
 * RN-18: de quem é a leitura que se gasta. Por padrão, de quem está logado; o
 * webhook do WhatsApp, que não tem sessão, passa a cota do consultor do cliente.
 */
export type Cota = { consumir: (limite: number) => Promise<number | null>; devolver: () => Promise<void> };

function cotaDe(banco: Banco, leitor: Leitor): Cota {
  return (
    leitor.cota ?? {
      consumir: async (limite) => {
        const { data, error } = await banco.rpc("consumir_cota", { p_limite: limite });
        return error ? null : data;
      },
      devolver: async () => {
        await banco.rpc("devolver_cota");
      },
    }
  );
}

export function leitorDeVerdade(): Leitor {
  return { chamar: chamarGemini, modelos: modelosDaIa(), ligada: iaConfigurada(), limite: limiteDiario() };
}

export type ResultadoDaConversa =
  | { tipo: "erro"; erro: string }
  | { tipo: "nada_novo" }
  | { tipo: "salva"; conversaId: string; leitura: ResultadoDaLeitura };

export type ResultadoDaLeitura =
  | { tipo: "lida"; leituraId: string; aplicadas: number; pendentes: number }
  | { tipo: "nao_lida"; motivo: string };

const SELECT_FICHA = `id, nome, telefone, cidade, uf, veiculo_marca, veiculo_modelo, veiculo_ano, etapa, motivo_perda,
  temperatura, temperatura_manual_em, objecoes, interesses, proximo_passo, proximo_contato_em, resumo` as const;

export function limiteDiario(): number {
  const n = Number(process.env.IA_LIMITE_DIARIO ?? 15);
  return Number.isFinite(n) ? Math.min(Math.max(Math.trunc(n), 0), 100) : 15;
}

/** Salva a conversa colada ou importada e, se houver mensagens novas, manda ler. */
export async function guardarConversa(banco: Banco, entrada: {
  perfilId: string;
  clienteId: string;
  texto: string;
  origem: "colada" | "arquivo" | "audio" | "print";
  /** Nome do autor que é o consultor, para marcar o lado de cada mensagem. */
  consultor: string | null;
}, leitor: Leitor = leitorDeVerdade()): Promise<ResultadoDaConversa> {
  const { data: cliente } = await banco.from("clientes").select("id").eq("id", entrada.clienteId).maybeSingle();
  if (!cliente) return { tipo: "erro", erro: "Cliente não encontrado." };

  const { mensagens } = separarMensagens(entrada.texto);
  if (mensagens.length === 0) {
    return {
      tipo: "erro",
      erro: "Não encontrei mensagens do WhatsApp neste texto. Cole a conversa com data e hora, ou use Contar ao Prosa para escrever com suas palavras.",
    };
  }

  // RN-17: só as mensagens que o banco ainda não tem.
  const comImpressao = imprimir(entrada.clienteId, mensagens);
  const { data: existentes, error: erroBusca } = await banco
    .from("mensagens")
    .select("impressao")
    .eq("cliente_id", entrada.clienteId)
    .in(
      "impressao",
      comImpressao.map((m) => m.impressao),
    );
  if (erroBusca) return { tipo: "erro", erro: "Não foi possível conferir a conversa agora. Tente de novo." };
  const novas = filtrarNovas(
    comImpressao,
    (existentes ?? []).map((e) => e.impressao),
  );
  if (novas.length === 0) return { tipo: "nada_novo" };

  const { data: conversa, error: erroConversa } = await banco
    .from("conversas")
    .insert({ cliente_id: entrada.clienteId, autor_id: entrada.perfilId, origem: entrada.origem, texto: entrada.texto.slice(0, 30000), situacao: "nao_lida" })
    .select("id")
    .single();
  if (erroConversa || !conversa) return { tipo: "erro", erro: "Não foi possível salvar a conversa agora. Tente de novo." };

  const lado = (autor: string) => (entrada.consultor === null ? null : autor === entrada.consultor ? "consultor" : "cliente");
  const { error: erroMensagens } = await banco.from("mensagens").insert(
    novas.map((m) => ({
      conversa_id: conversa.id,
      cliente_id: entrada.clienteId,
      enviada_em: m.enviadaEm,
      autor_nome: m.autor.slice(0, 120),
      lado: lado(m.autor),
      texto: m.texto,
      tipo: m.tipo,
      impressao: m.impressao,
    })),
  );
  if (erroMensagens) {
    console.error("Erro ao gravar mensagens:", erroMensagens.message);
    return { tipo: "erro", erro: "A conversa foi salva, mas as mensagens não. Tente colar de novo." };
  }

  return { tipo: "salva", conversaId: conversa.id, leitura: await lerConversa(banco, conversa.id, leitor) };
}

/** Formatos de áudio que o Gemini ouve. O WhatsApp manda .opus (ogg); o navegador grava webm, ogg ou mp4. */
export const TIPOS_DE_AUDIO = ["audio/ogg", "audio/opus", "audio/webm", "audio/mp4", "audio/mpeg", "audio/aac", "audio/wav", "audio/x-wav", "audio/flac", "audio/x-m4a", "audio/m4a"] as const;
/** Cerca de 2 minutos em qualquer desses formatos (RN-22). */
export const TAMANHO_MAXIMO_AUDIO = 4 * 1024 * 1024;

/**
 * RN-22: o áudio vira texto e o arquivo não é guardado. A IA transcreve, a
 * transcrição vira uma mensagem e segue o caminho de qualquer conversa.
 * O arquivo só passa pela memória do servidor; nada vai para o banco.
 */
export async function guardarAudio(banco: Banco, entrada: {
  perfilId: string;
  clienteId: string;
  audio: { base64: string; tipo: string };
  /** Quem fala no áudio: o consultor contando como foi, ou o próprio cliente. */
  quemFala: "consultor" | "cliente";
  nomeDoConsultor: string;
}, leitor: Leitor = leitorDeVerdade()): Promise<ResultadoDaConversa> {
  const { data: cliente } = await banco
    .from("clientes")
    .select("id, nome, consultor:perfis!clientes_consultor_id_fkey(nome)")
    .eq("id", entrada.clienteId)
    .maybeSingle();
  if (!cliente) return { tipo: "erro", erro: "Cliente não encontrado." };
  // Sem IA não há transcrição, e o áudio não é guardado: melhor dizer agora.
  if (!leitor.ligada) return { tipo: "erro", erro: "A leitura automática está desligada neste ambiente, então o áudio não pode ser transcrito." };

  const cota = cotaDe(banco, leitor);
  const restantes = await cota.consumir(leitor.limite);
  if (restantes === null) return { tipo: "erro", erro: "Não foi possível conferir o limite de leituras." };
  if (restantes < 0) return { tipo: "erro", erro: `Você já usou as ${leitor.limite} leituras de hoje. Tente o áudio amanhã ou escreva em Contar ao Prosa.` };

  const transcricao = await transcreverComIa(leitor.chamar, leitor.modelos, entrada.audio);
  if (!transcricao.ok) {
    await cota.devolver();
    return { tipo: "erro", erro: `O áudio não foi transcrito. ${transcricao.erro}` };
  }
  if (transcricao.resposta.length === 0) {
    await cota.devolver();
    return { tipo: "erro", erro: "Não ouvi fala neste áudio. Tente gravar de novo, mais perto do microfone." };
  }

  // O consultor do cliente, e não quem enviou: o gestor também pode trazer um áudio.
  const nomeDoConsultor = cliente.consultor?.nome ?? entrada.nomeDoConsultor;
  const autor = entrada.quemFala === "consultor" ? nomeDoConsultor : cliente.nome;
  const salvo = await gravarUmaMensagem(banco, { perfilId: entrada.perfilId, clienteId: entrada.clienteId, origem: "audio", autor, lado: entrada.quemFala, texto: transcricao.resposta });
  if (!salvo.ok) return { tipo: "erro", erro: salvo.erro === "conversa" ? "A transcrição ficou pronta, mas não foi possível salvá-la. Tente de novo." : "A transcrição foi salva, mas não entrou no histórico. Tente de novo." };
  return { tipo: "salva", conversaId: salvo.conversaId, leitura: await lerConversa(banco, salvo.conversaId, leitor) };
}

/**
 * RN-29: Contar ao Prosa. O consultor escreve com as palavras dele como foi
 * uma ligação ou visita; o relato vira uma mensagem do consultor e passa pela
 * mesma leitura de qualquer conversa (prova, confirmação, desfazer). Sem IA,
 * o relato fica no histórico como Não lida (RN-19).
 */
export async function guardarRelato(banco: Banco, entrada: {
  perfilId: string;
  clienteId: string;
  texto: string;
  nomeDoConsultor: string;
}, leitor: Leitor = leitorDeVerdade()): Promise<ResultadoDaConversa> {
  const texto = entrada.texto.trim();
  if (!texto) return { tipo: "erro", erro: "Conte como foi." };
  if (texto.length > 2000) return { tipo: "erro", erro: "Use no máximo 2.000 caracteres." };
  const { data: cliente } = await banco
    .from("clientes")
    .select("id, consultor:perfis!clientes_consultor_id_fkey(nome)")
    .eq("id", entrada.clienteId)
    .maybeSingle();
  if (!cliente) return { tipo: "erro", erro: "Cliente não encontrado." };
  const autor = cliente.consultor?.nome ?? entrada.nomeDoConsultor;
  const salvo = await gravarUmaMensagem(banco, { perfilId: entrada.perfilId, clienteId: entrada.clienteId, origem: "anotacao", autor, lado: "consultor", texto });
  if (!salvo.ok) return { tipo: "erro", erro: "Não foi possível guardar agora. Tente de novo." };
  return { tipo: "salva", conversaId: salvo.conversaId, leitura: await lerConversa(banco, salvo.conversaId, leitor) };
}

/** Uma conversa de uma mensagem só (áudio ou relato), pronta para ler. */
async function gravarUmaMensagem(
  banco: Banco,
  m: { perfilId: string; clienteId: string; origem: "audio" | "anotacao"; autor: string; lado: "consultor" | "cliente"; texto: string },
): Promise<{ ok: true; conversaId: string } | { ok: false; erro: "conversa" | "mensagem" }> {
  const mensagem = { enviadaEm: new Date().toISOString(), autor: m.autor.slice(0, 120), texto: m.texto, tipo: "texto" as const };
  const [comImpressao] = imprimir(m.clienteId, [mensagem]);
  const { data: conversa, error: erroConversa } = await banco
    .from("conversas")
    .insert({ cliente_id: m.clienteId, autor_id: m.perfilId, origem: m.origem, texto: m.texto, situacao: "nao_lida" })
    .select("id")
    .single();
  if (erroConversa || !conversa) return { ok: false, erro: "conversa" };
  const { error: erroMensagem } = await banco.from("mensagens").insert({
    conversa_id: conversa.id,
    cliente_id: m.clienteId,
    enviada_em: mensagem.enviadaEm,
    autor_nome: mensagem.autor,
    lado: m.lado,
    texto: m.texto,
    tipo: "texto",
    impressao: comImpressao!.impressao,
  });
  if (erroMensagem) {
    console.error("Erro ao gravar a mensagem:", erroMensagem.message);
    await banco.from("conversas").delete().eq("id", conversa.id);
    return { ok: false, erro: "mensagem" };
  }
  return { ok: true, conversaId: conversa.id };
}

/** Lê com a IA uma conversa já salva. Também é o "Ler de novo" (RN-19). */
export async function lerConversa(banco: Banco, conversaId: string, leitor: Leitor = leitorDeVerdade()): Promise<ResultadoDaLeitura> {
  const { data: conversa } = await banco.from("conversas").select("id, cliente_id, situacao").eq("id", conversaId).maybeSingle();
  if (!conversa) return { tipo: "nao_lida", motivo: "Conversa não encontrada." };
  if (conversa.situacao === "lida") return { tipo: "nao_lida", motivo: "Esta conversa já foi lida." };

  const [{ data: cliente }, { data: novas }] = await Promise.all([
    banco.from("clientes").select(SELECT_FICHA).eq("id", conversa.cliente_id).maybeSingle(),
    banco.from("mensagens").select("enviada_em, autor_nome, lado, texto, tipo").eq("conversa_id", conversaId).order("enviada_em"),
  ]);
  if (!cliente) return { tipo: "nao_lida", motivo: "Cliente não encontrado." };
  const doTexto = (novas ?? []).filter((m) => m.tipo === "texto");
  if (doTexto.length === 0) return { tipo: "nao_lida", motivo: "A conversa só tem fotos, áudios ou mensagens apagadas." };

  if (!leitor.ligada) return { tipo: "nao_lida", motivo: "A leitura automática está desligada neste ambiente." };

  // RN-18: o limite do dia é contado no banco, por pessoa.
  const cota = cotaDe(banco, leitor);
  const restantes = await cota.consumir(leitor.limite);
  if (restantes === null) return { tipo: "nao_lida", motivo: "Não foi possível conferir o limite de leituras." };
  if (restantes < 0) return { tipo: "nao_lida", motivo: `Você já usou as ${leitor.limite} leituras de hoje. A conversa ficou salva para ler amanhã.` };

  const primeira = doTexto[0]!;
  const { data: anteriores } = await banco
    .from("mensagens")
    .select("enviada_em, autor_nome, lado, texto")
    .eq("cliente_id", conversa.cliente_id)
    .eq("tipo", "texto")
    .lt("enviada_em", primeira.enviada_em)
    .order("enviada_em", { ascending: false })
    .limit(10);

  const paraPedido = (m: { enviada_em: string; autor_nome: string; lado: string | null; texto: string }): MensagemDoPedido => ({
    enviadaEm: m.enviada_em,
    autor: m.autor_nome,
    lado: m.lado === "cliente" || m.lado === "consultor" ? m.lado : null,
    texto: m.texto,
  });
  const mensagensNovas = doTexto.map(paraPedido);
  const maisNova = doTexto[doTexto.length - 1]!.enviada_em;
  const ficha = fichaAtual(cliente);

  const leitura = await lerComIa(
    leitor.chamar,
    leitor.modelos,
    montarPedido({ referencia: diaEmSaoPaulo(maisNova), ficha: { ...ficha, resumo: cliente.resumo }, anteriores: (anteriores ?? []).reverse().map(paraPedido), novas: mensagensNovas }),
  );

  if (!leitura.ok) {
    await cota.devolver();
    await banco.from("leituras").insert({
      conversa_id: conversaId,
      cliente_id: conversa.cliente_id,
      modelo: leitura.modelo,
      erro: leitura.erro,
      resposta: leitura.cru === null ? null : { cru: leitura.cru.slice(0, 5000) },
    });
    return { tipo: "nao_lida", motivo: leitura.erro };
  }

  const separadas = separarMudancas(leitura.resposta.mudancas, textoDaConversa(mensagensNovas), ficha, {
    hoje: hojeEmSaoPaulo(),
    temperaturaManualEm: cliente.temperatura_manual_em,
    conversaMaisNovaEm: maisNova,
  });

  const { resumo, mensagem_sugerida, duvidas } = leitura.resposta;
  const atualizacao: TablesUpdate<"clientes"> = { ...camposAplicados(separadas) };
  if (resumo) atualizacao.resumo = resumo;
  if (mensagem_sugerida) atualizacao.mensagem_sugerida = mensagem_sugerida;
  const { error: erroFicha } = await banco.from("clientes").update(atualizacao).eq("id", conversa.cliente_id);
  if (erroFicha) {
    console.error("Erro ao aplicar a leitura:", erroFicha.message);
    return { tipo: "nao_lida", motivo: "A IA leu, mas não foi possível atualizar a ficha. Tente Ler de novo." };
  }

  const { data: salva, error: erroLeitura } = await banco
    .from("leituras")
    .insert({
      conversa_id: conversaId,
      cliente_id: conversa.cliente_id,
      modelo: leitura.modelo,
      resumo,
      mensagem_sugerida: mensagem_sugerida || null,
      duvidas,
      resposta: JSON.parse(leitura.cru) as Json,
    })
    .select("id")
    .single();
  if (erroLeitura || !salva) return { tipo: "nao_lida", motivo: "A ficha foi atualizada, mas a leitura não foi registrada." };

  if (separadas.length > 0) {
    const situacao = { aplicar: "aplicada", pendente: "pendente", descartar: "descartada" } as const;
    await banco.from("mudancas").insert(
      separadas.map((m) => ({
        leitura_id: salva.id,
        cliente_id: conversa.cliente_id,
        campo: m.campo.slice(0, 40),
        valor_anterior: m.valorAnterior as Json,
        valor_novo: m.valorNovo as Json,
        trecho: m.trecho.slice(0, 300),
        situacao: situacao[m.decisao],
        motivo: m.motivo,
      })),
    );
  }
  await banco.from("conversas").update({ situacao: "lida" }).eq("id", conversaId);

  return {
    tipo: "lida",
    leituraId: salva.id,
    aplicadas: separadas.filter((m) => m.decisao === "aplicar").length,
    pendentes: separadas.filter((m) => m.decisao === "pendente").length,
  };
}

type LinhaDaFicha = { [C in (typeof CAMPOS_DA_IA)[number]]: unknown };

export function fichaAtual(cliente: LinhaDaFicha): FichaAtual {
  const ficha = Object.fromEntries(CAMPOS_DA_IA.map((c) => [c, (cliente[c] ?? null) as ValorDeCampo])) as FichaAtual;
  ficha.etapa = cliente.etapa as Etapa;
  return ficha;
}

function camposAplicados(separadas: MudancaSeparada[]): TablesUpdate<"clientes"> {
  return Object.fromEntries(separadas.filter((m) => m.decisao === "aplicar").map((m) => [m.campo, m.valorNovo]));
}
