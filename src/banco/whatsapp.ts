import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { transcreverComIa } from "@/ia/ler";
import { ETAPAS_ATIVAS } from "@/motor/funil";
import { imprimir } from "@/motor/impressao";
import { formatarTelefone } from "@/motor/telefone";
import { type AvisoDeEnvio, escolherConsultor, fimDaJanela, type MensagemRecebida, telefoneDoWhatsapp, textoDaMensagem } from "@/motor/whatsapp-oficial";
import { type Cota, type Leitor, leitorDeVerdade, lerConversa, type ResultadoDaLeitura, TAMANHO_MAXIMO_AUDIO } from "./leitura";
import type { Database } from "./tipos";
import { soCumprimento } from "@/motor/assistente";
import { triarComIa } from "@/ia/triar";
import { type Assunto, decidirTriagem, HORAS_PARA_ZERAR_A_TRIAGEM, MENSAGENS_DA_TRIAGEM, pedeParaApagar, primeiroNomeDoContato, textoDaTriagem, textoDeApagado, TRIAGENS_COM_IA_POR_NUMERO, triarPorRegra } from "@/motor/triagem";
import { atualizarFipeDoCliente, type Buscar } from "./fipe";
import { assistenteResponde, type Digitando, type Enviar, type ResultadoDoAssistente } from "./envio";

/**
 * RN-25: a mensagem que chega pelo número oficial vira conversa, e a IA lê.
 * O webhook não tem sessão de usuário, então este é o único lugar que grava
 * com o banco do servidor. As regras que a RLS faria estão aqui, e testadas:
 * só o número oficial do Prosa, cada wamid uma vez, cliente achado pelo
 * telefone ou criado para o consultor com menos clientes abertos.
 */

type BancoDoServidor = SupabaseClient<Database>;

/** Baixa a mídia da Meta pelo id. Os testes trocam por um arquivo local. */
export type BaixarMidia = (id: string) => Promise<{ base64: string; tipo: string } | null>;

export type ResultadoDoWhatsapp =
  | { tipo: "ignorada"; wamid: string; motivo: string }
  | { tipo: "recebida"; wamid: string; clienteId: string; clienteNovo: boolean; conversaId: string; leitura: ResultadoDaLeitura | null; assistente: ResultadoDoAssistente | null };

/** RN-18: a leitura do webhook conta na cota do consultor dono do cliente. */
export function cotaDoConsultor(banco: BancoDoServidor, perfilId: string): Cota {
  return {
    consumir: async (limite) => {
      const { data, error } = await banco.rpc("consumir_cota_de", { p_perfil: perfilId, p_limite: limite });
      return error ? null : data;
    },
    devolver: async () => {
      await banco.rpc("devolver_cota_de", { p_perfil: perfilId });
    },
  };
}

type Cliente = { id: string; nome: string; consultor_id: string; whatsapp_id: string | null };

async function acharCliente(banco: BancoDoServidor, m: MensagemRecebida): Promise<Cliente | null> {
  const campos = "id, nome, consultor_id, whatsapp_id";
  const telefone = telefoneDoWhatsapp(m.waId);

  const { data: peloId } = await banco.from("clientes").select(campos).eq("whatsapp_id", m.waId).maybeSingle();
  if (peloId) return peloId;

  if (telefone) {
    const { data: peloTelefone } = await banco.from("clientes").select(campos).eq("telefone", telefone).maybeSingle();
    if (peloTelefone) {
      await banco.from("clientes").update({ whatsapp_id: m.waId }).eq("id", peloTelefone.id);
      return { ...peloTelefone, whatsapp_id: m.waId };
    }
  }
  return null;
}

async function criarCliente(banco: BancoDoServidor, m: MensagemRecebida): Promise<Cliente | null> {
  const campos = "id, nome, consultor_id, whatsapp_id";
  const telefone = telefoneDoWhatsapp(m.waId);
  // Lead novo: o consultor ativo com menos clientes abertos.
  const [{ data: consultores }, { data: abertos }] = await Promise.all([
    banco.from("perfis").select("id, nome").eq("papel", "consultor").eq("ativo", true),
    banco.from("clientes").select("consultor_id").in("etapa", [...ETAPAS_ATIVAS]),
  ]);
  const contagem = new Map<string, number>();
  for (const c of abertos ?? []) contagem.set(c.consultor_id, (contagem.get(c.consultor_id) ?? 0) + 1);
  // Quem entrou no sistema há pouco recebe primeiro; se a consulta falhar, vale a regra entre todos.
  const { data: contas } = await banco.auth.admin.listUsers({ perPage: 200 });
  const entrou = new Map((contas?.users ?? []).map((u) => [u.id, u.last_sign_in_at ?? null]));
  let dono = escolherConsultor((consultores ?? []).map((c) => ({ ...c, abertos: contagem.get(c.id) ?? 0, entrouEm: entrou.get(c.id) ?? null })))?.id;
  if (!dono) {
    // Sem consultor ativo, o gestor recebe: o lead não se perde.
    const { data: gestor } = await banco.from("perfis").select("id").eq("papel", "gestor").eq("ativo", true).order("criado_em").limit(1).maybeSingle();
    dono = gestor?.id;
  }
  if (!dono) return null;

  const nome = (m.nomeDoPerfil ?? (telefone ? formatarTelefone(telefone) : `WhatsApp +${m.waId}`)).slice(0, 80);
  const { data: criado, error } = await banco
    .from("clientes")
    .insert({ consultor_id: dono, nome, telefone, whatsapp_id: m.waId })
    .select(campos)
    .single();
  if (error || !criado) {
    console.error("WhatsApp: não foi possível criar o cliente:", error?.message);
    return null;
  }
  return criado;
}

/** O que a triagem guardou do número: as mensagens dele e as respostas do assistente. */
type MensagemDaTriagem = { lado: "cliente" | "assistente"; texto: string; enviada_em: string; wamid: string | null };

type ResultadoDaTriagem = { seguir: true; anteriores: MensagemDaTriagem[] } | { seguir: false; motivo: string };

/**
 * RN-37: número que nunca falou com o Prosa. A regra decide de graça; se não
 * souber, a IA classifica (até 3 vezes por número). Só proteção veicular vira lead.
 */
async function triar(
  banco: BancoDoServidor,
  m: MensagemRecebida,
  texto: string,
  leitor: Leitor,
  assistente: { enviar: Enviar; digitando: Digitando } | undefined,
): Promise<ResultadoDaTriagem> {
  const { data: contato } = await banco.from("contatos_whatsapp").select("*").eq("wa_id", m.waId).maybeSingle();
  const historico = (Array.isArray(contato?.mensagens) ? contato.mensagens : []) as MensagemDaTriagem[];
  if (historico.some((h) => h.wamid === m.wamid)) return { seguir: false, motivo: "repetida" };

  const doCliente = [...historico.filter((h) => h.lado === "cliente").map((h) => h.texto), texto].slice(-4);
  let assunto: Assunto | null = triarPorRegra(texto);
  let usouIa = false;
  // 24 horas sem falar: a triagem recomeça (quem conversou ontem não fica sem resposta hoje).
  // Spam, golpe e quem pediu para sair continuam marcados.
  const zerada =
    !!contato && (contato.situacao === "triagem" || contato.situacao === "fora_do_assunto") && Date.now() - new Date(contato.ultima_em).getTime() > HORAS_PARA_ZERAR_A_TRIAGEM * 3600_000;
  const iaDisponivel = leitor.ligada && (zerada ? 0 : (contato?.triagens_com_ia ?? 0)) < TRIAGENS_COM_IA_POR_NUMERO;
  if (!assunto && iaDisponivel) {
    const r = await triarComIa(leitor.chamar, leitor.modelos, doCliente);
    usouIa = true;
    if (r.ok) assunto = r.resposta;
  }
  if (!assunto) {
    // Sem IA para decidir: primeiro se apresenta e pergunta; se a pessoa insistir, vira lead (cliente não se perde).
    if (contato?.situacao === "fora_do_assunto" && !zerada) assunto = "fora_do_assunto";
    else assunto = zerada || (contato?.respostas ?? 0) === 0 ? "cumprimento" : "protecao";
  }

  const situacao = contato
    ? zerada
      ? { situacao: "triagem" as const, respostas: 0, triagensComIa: 0, motivo: null }
      : { situacao: contato.situacao as "triagem" | "fora_do_assunto" | "spam" | "golpe" | "saiu", respostas: contato.respostas, triagensComIa: contato.triagens_com_ia, motivo: contato.motivo }
    : null;
  const decisao = decidirTriagem(assunto, situacao);
  if (decisao.tipo === "virar_lead") return { seguir: true, anteriores: historico };

  const agora = new Date();
  const novas: MensagemDaTriagem[] = [{ lado: "cliente", texto: texto.slice(0, 1000), enviada_em: m.enviadaEm, wamid: m.wamid }];
  if (decisao.tipo === "responder" && assistente) {
    await assistente.digitando(m.wamid);
    const resposta = textoDaTriagem(decisao.texto, primeiroNomeDoContato(m.nomeDoPerfil), agora, (situacao?.respostas ?? 0) > 0);
    const enviado = await assistente.enviar(m.waId, resposta);
    if (enviado.ok) novas.push({ lado: "assistente", texto: resposta, enviada_em: agora.toISOString(), wamid: enviado.wamid });
  }
  const respondeu = novas.length > 1;
  await banco.from("contatos_whatsapp").upsert({
    wa_id: m.waId,
    nome: m.nomeDoPerfil?.slice(0, 120) ?? null,
    situacao: decisao.marcar,
    motivo: (decisao.tipo === "calar" ? decisao.motivo : `Assunto: ${assunto}.`).slice(0, 200),
    mensagens: [...historico, ...novas].slice(-MENSAGENS_DA_TRIAGEM) as never,
    recebidas: (contato?.recebidas ?? 0) + 1,
    respostas: (situacao?.respostas ?? 0) + (respondeu ? 1 : 0),
    triagens_com_ia: (zerada ? 0 : (contato?.triagens_com_ia ?? 0)) + (usouIa ? 1 : 0),
    primeira_em: contato?.primeira_em ?? agora.toISOString(),
    ultima_em: agora.toISOString(),
  });
  return { seguir: false, motivo: `triagem: ${assunto}${respondeu ? ", respondeu" : ", calado"}` };
}

/** Quando o número vira lead, o que ele disse na triagem entra na conversa, antes da mensagem nova. */
async function trazerDaTriagem(banco: BancoDoServidor, cliente: Cliente, conversaId: string, anteriores: MensagemDaTriagem[]) {
  if (anteriores.length === 0) return;
  const linhas = imprimir(
    cliente.id,
    anteriores.map((a) => ({ enviadaEm: a.enviada_em, autor: a.lado === "cliente" ? cliente.nome.slice(0, 120) : "Assistente", texto: a.texto, tipo: "texto" as const })),
  );
  await banco.from("mensagens").insert(
    anteriores.map((a, i) => ({
      conversa_id: conversaId,
      cliente_id: cliente.id,
      enviada_em: a.enviada_em,
      autor_nome: linhas[i]!.autor,
      lado: a.lado === "cliente" ? "cliente" : "consultor",
      texto: a.texto,
      tipo: "texto",
      impressao: linhas[i]!.impressao,
      wamid: a.wamid,
      automatica: a.lado === "assistente",
      envio: a.lado === "assistente" ? "enviada" : null,
    })),
  );
}

/** Áudio do cliente: baixa, transcreve e devolve o texto, gastando uma leitura do consultor. */
async function transcrever(m: MensagemRecebida, baixar: BaixarMidia, leitor: Leitor, cota: Cota): Promise<string | null> {
  if (!m.midia || !leitor.ligada) return null;
  const restantes = await cota.consumir(leitor.limite);
  if (restantes === null || restantes < 0) return null;
  const arquivo = await baixar(m.midia.id).catch(() => null);
  if (!arquivo || (arquivo.base64.length * 3) / 4 > TAMANHO_MAXIMO_AUDIO) {
    await cota.devolver();
    return null;
  }
  const transcricao = await transcreverComIa(leitor.chamar, leitor.modelos, arquivo);
  if (!transcricao.ok || !transcricao.resposta) {
    await cota.devolver();
    return null;
  }
  return transcricao.resposta;
}

export async function receberDoWhatsapp(
  banco: BancoDoServidor,
  mensagens: MensagemRecebida[],
  opcoes: {
    numeroId: string;
    baixar: BaixarMidia;
    leitor?: Leitor;
    /** RN-26: sem isto (testes antigos), o assistente fica calado. */
    assistente?: { enviar: Enviar; digitando: Digitando; ligadoNaEquipe?: boolean };
    /** RN-28: com o carro na ficha, consulta a FIPE. Sem isto (testes antigos), não consulta. */
    fipe?: Buscar;
  },
): Promise<ResultadoDoWhatsapp[]> {
  const leitor = opcoes.leitor ?? leitorDeVerdade();
  const resultados: ResultadoDoWhatsapp[] = [];

  for (const m of mensagens) {
    if (m.numeroId !== opcoes.numeroId) {
      resultados.push({ tipo: "ignorada", wamid: m.wamid, motivo: "outro número" });
      continue;
    }
    // A Meta reenvia o mesmo aviso: cada wamid entra uma vez só.
    const { data: jaTem } = await banco.from("mensagens").select("id").eq("wamid", m.wamid).maybeSingle();
    if (jaTem) {
      resultados.push({ tipo: "ignorada", wamid: m.wamid, motivo: "repetida" });
      continue;
    }

    let cliente = await acharCliente(banco, m);
    // LGPD: "apagar meus dados" apaga o cliente (conversas, leituras e histórico vão junto) e o contato da triagem.
    if (m.tipo === "texto" && m.texto && pedeParaApagar(m.texto)) {
      if (cliente) await banco.from("clientes").delete().eq("id", cliente.id);
      await banco.from("contatos_whatsapp").delete().eq("wa_id", m.waId);
      if (opcoes.assistente) await opcoes.assistente.enviar(m.waId, textoDeApagado(primeiroNomeDoContato(m.nomeDoPerfil)));
      resultados.push({ tipo: "ignorada", wamid: m.wamid, motivo: "pediu para apagar os dados" });
      continue;
    }
    let novo = false;
    let anteriores: MensagemDaTriagem[] = [];
    if (!cliente) {
      // RN-37: número novo passa pela triagem antes de virar lead. Áudio e mídia viram lead direto.
      if (m.tipo === "texto" && m.texto) {
        const triagem = await triar(banco, m, m.texto, leitor, opcoes.assistente);
        if (!triagem.seguir) {
          resultados.push({ tipo: "ignorada", wamid: m.wamid, motivo: triagem.motivo });
          continue;
        }
        anteriores = triagem.anteriores;
      }
      cliente = await criarCliente(banco, m);
      if (!cliente) {
        resultados.push({ tipo: "ignorada", wamid: m.wamid, motivo: "sem cliente" });
        continue;
      }
      novo = true;
      await banco.from("contatos_whatsapp").delete().eq("wa_id", m.waId);
    }
    const cota = cotaDoConsultor(banco, cliente.consultor_id);

    const transcrito = m.tipo === "audio" ? await transcrever(m, opcoes.baixar, leitor, cota) : null;
    const ehTexto = (m.tipo === "texto" && !!m.texto) || transcrito !== null;
    const texto = transcrito ?? (m.tipo === "audio" && m.midia ? "[áudio que não foi transcrito]" : textoDaMensagem(m));
    const autor = cliente.nome.slice(0, 120);
    const [comImpressao] = imprimir(cliente.id, [{ enviadaEm: m.enviadaEm, autor, texto, tipo: ehTexto ? "texto" : "midia" }]);

    const { data: conversa, error: erroConversa } = await banco
      .from("conversas")
      .insert({ cliente_id: cliente.id, autor_id: cliente.consultor_id, origem: "whatsapp", texto: texto.slice(0, 30000), situacao: "nao_lida" })
      .select("id")
      .single();
    if (erroConversa || !conversa) {
      console.error("WhatsApp: não foi possível salvar a conversa:", erroConversa?.message);
      resultados.push({ tipo: "ignorada", wamid: m.wamid, motivo: "erro ao salvar" });
      continue;
    }

    await trazerDaTriagem(banco, cliente, conversa.id, anteriores);
    const { error: erroMensagem } = await banco.from("mensagens").insert({
      conversa_id: conversa.id,
      cliente_id: cliente.id,
      enviada_em: m.enviadaEm,
      autor_nome: autor,
      lado: "cliente",
      texto,
      tipo: ehTexto ? "texto" : "midia",
      impressao: comImpressao!.impressao,
      wamid: m.wamid,
    });
    if (erroMensagem) {
      // Duas entregas ao mesmo tempo: a outra já gravou. Desfaz esta conversa.
      await banco.from("conversas").delete().eq("id", conversa.id);
      resultados.push({ tipo: "ignorada", wamid: m.wamid, motivo: erroMensagem.code === "23505" ? "repetida" : "erro ao salvar" });
      continue;
    }

    await banco.from("clientes").update({ whatsapp_janela_ate: fimDaJanela(m.enviadaEm) }).eq("id", cliente.id);

    // Cumprimento sozinho não tem o que ler: não gasta a IA (RN-26).
    // "SAIR" também não tem o que ler: o assistente para e avisa o consultor.
    const cumprimento = ehTexto && (soCumprimento(texto) || triarPorRegra(texto) === "sair");
    if (cumprimento) await banco.from("conversas").update({ situacao: "sem_novidade" }).eq("id", conversa.id);
    const leitura = ehTexto && !cumprimento ? await lerConversa(banco, conversa.id, { ...leitor, cota }) : null;
    // RN-28: com modelo e ano, a FIPE entra antes da resposta, para o assistente poder dizer o valor.
    if (ehTexto && opcoes.fipe) await atualizarFipeDoCliente(banco, cliente.id, { buscar: opcoes.fipe });
    // Depois da leitura, a ficha já tem o que a mensagem trouxe: o assistente não pergunta de novo.
    const assistente = ehTexto && opcoes.assistente ? await assistenteResponde(banco, { clienteId: cliente.id, wamid: m.wamid, texto }, { leitor, cota, fipe: opcoes.fipe, ...opcoes.assistente }) : null;
    resultados.push({ tipo: "recebida", wamid: m.wamid, clienteId: cliente.id, clienteNovo: novo, conversaId: conversa.id, leitura, assistente });
  }
  return resultados;
}

/** RN-27: a Meta avisa quando a mensagem que saiu foi entregue e lida. */
export async function atualizarEnvios(banco: BancoDoServidor, avisos: AvisoDeEnvio[]): Promise<void> {
  for (const a of avisos) {
    await banco.from("mensagens").update({ envio: a.situacao, envio_erro: a.erro }).eq("wamid", a.wamid).eq("lado", "consultor");
  }
}

const GRAPH = "https://graph.facebook.com/v25.0";

/** A mídia na Meta: GET /<id> dá uma URL que vale 5 minutos; baixa com o mesmo token. */
export function baixarDaMeta(token: string): BaixarMidia {
  return async (id) => {
    const info = await fetch(`${GRAPH}/${encodeURIComponent(id)}`, { headers: { Authorization: `Bearer ${token}` } });
    if (!info.ok) return null;
    const { url, mime_type } = (await info.json()) as { url?: string; mime_type?: string };
    if (!url) return null;
    const arquivo = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (!arquivo.ok) return null;
    const bytes = Buffer.from(await arquivo.arrayBuffer());
    if (bytes.length > TAMANHO_MAXIMO_AUDIO) return null;
    return { base64: bytes.toString("base64"), tipo: (mime_type ?? "audio/ogg").split(";")[0]!.trim() };
  };
}

/**
 * LGPD: prazo de guarda. O resumo dos avisos da Meta some em 7 dias; o contato de quem
 * nunca virou cliente (triagem, outro assunto, spam, golpe, SAIR) some depois de 30 dias
 * sem mensagem. Roda a cada aviso do webhook; com o índice por data, custa pouco.
 */
export async function limparGuardados(banco: BancoDoServidor, agora = new Date()): Promise<void> {
  const dias = (n: number) => new Date(agora.getTime() - n * 86_400_000).toISOString();
  const [eventos, contatos] = await Promise.all([
    banco.from("whatsapp_eventos").delete().lt("recebido_em", dias(7)),
    banco.from("contatos_whatsapp").delete().lt("ultima_em", dias(30)),
  ]);
  if (eventos.error || contatos.error) console.error("Limpeza do WhatsApp:", eventos.error?.code ?? contatos.error?.code);
}
