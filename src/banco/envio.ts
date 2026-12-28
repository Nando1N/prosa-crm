import "server-only";
import { createHash, randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { responderComIa } from "@/ia/responder";
import { chaveDoCarro } from "@/motor/fipe";
import {
  CAMPOS_DO_ASSISTENTE,
  comApresentacao,
  type Consultor,
  type TipoDeVeiculo,
  type FichaDoAssistente,
  fichaComPendentes,
  HISTORICO_MAXIMO,
  historicoCompacto,
  mascararDados,
  oQueFalta,
  perguntaAlemDoPreco,
  perguntarOQueFalta,
  primeiroNome,
  podeResponderSozinho,
  prontoParaCotar,
  regraAntesDaIa,
  saidaSegura,
  textoDeBarrada,
  ESPECIALISTA,
  pedeParaSair,
  TEXTO_SAIU,
  textoDePassagemComFipe,
  TAMANHO_MAXIMO_RESPOSTA,
  recadoDoAtendimento,
  TEXTO_DO_RECADO,
  textoDoRecado,
} from "@/motor/assistente";
import { primeiroNomeDoContato } from "@/motor/triagem";
import { type Buscar, consultarFipe } from "./fipe";
import type { Cota, Leitor } from "./leitura";
import type { Database } from "./tipos";

/**
 * RN-26 e RN-27: tudo o que sai do Prosa para o WhatsApp passa por aqui.
 * O consultor responde pela ficha; o assistente responde o primeiro
 * atendimento. Os dois usam o mesmo `Enviar`, que os testes trocam.
 */

type BancoDoServidor = SupabaseClient<Database>;

export type ResultadoDoEnvio = { ok: true; wamid: string } | { ok: false; erro: string };
export type Enviar = (para: string, texto: string) => Promise<ResultadoDoEnvio>;
/** Marca a mensagem do cliente como lida e mostra "digitando…" enquanto o assistente pensa. */
export type Digitando = (wamid: string) => Promise<void>;

const GRAPH = "https://graph.facebook.com/v25.0";

/** O que a Meta diz quando recusa, em português de quem vende. */
export function explicarErroDaMeta(codigo: number | undefined, mensagem: string | undefined): string {
  if (codigo === 131030) return "Número de teste da Meta: este celular não está na lista de quem pode receber.";
  if (codigo === 131047) return "Passaram 24 horas desde a última mensagem do cliente.";
  if (codigo === 190) return "O token da Meta venceu.";
  if (codigo === 131026) return "Este número não recebe mensagens no WhatsApp.";
  return `A Meta recusou o envio${mensagem ? `: ${mensagem.slice(0, 160)}` : "."}`;
}

/** O único `fetch` que manda mensagem ao WhatsApp. */
export function enviarPelaMeta(token: string, numeroId: string): Enviar {
  return async (para, texto) => {
    if (!token || !numeroId) return { ok: false, erro: "O WhatsApp oficial não está configurado neste ambiente." };
    try {
      const r = await fetch(`${GRAPH}/${encodeURIComponent(numeroId)}/messages`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", to: para, type: "text", text: { preview_url: false, body: texto } }),
      });
      const corpo = (await r.json().catch(() => ({}))) as { messages?: { id?: string }[]; error?: { code?: number; message?: string } };
      const wamid = corpo.messages?.[0]?.id;
      if (r.ok && wamid) return { ok: true, wamid };
      return { ok: false, erro: explicarErroDaMeta(corpo.error?.code, corpo.error?.message) };
    } catch {
      return { ok: false, erro: "Não foi possível falar com a Meta agora." };
    }
  };
}

export function digitandoPelaMeta(token: string, numeroId: string): Digitando {
  return async (wamid) => {
    if (!token || !numeroId) return;
    await fetch(`${GRAPH}/${encodeURIComponent(numeroId)}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", status: "read", message_id: wamid, typing_indicator: { type: "text" } }),
    }).catch(() => undefined);
  };
}

export function envioDeVerdade(): { enviar: Enviar; digitando: Digitando } {
  const token = process.env.WHATSAPP_TOKEN ?? "";
  const numeroId = process.env.WHATSAPP_NUMERO_ID ?? "";
  return { enviar: enviarPelaMeta(token, numeroId), digitando: digitandoPelaMeta(token, numeroId) };
}

/** O gestor desliga o assistente da equipe inteira com `ASSISTENTE_WHATSAPP=desligado`. */
export function assistenteLigadoNaEquipe(): boolean {
  return (process.env.ASSISTENTE_WHATSAPP ?? "ligado") !== "desligado";
}

/** Guarda a mensagem que saiu (ou que a Meta recusou), como conversa de origem própria. */
async function guardarSaida(
  banco: BancoDoServidor,
  s: { clienteId: string; autorId: string; autorNome: string; texto: string; automatica: boolean; resultado: ResultadoDoEnvio },
): Promise<string | null> {
  const { data: conversa, error: erroConversa } = await banco
    .from("conversas")
    .insert({ cliente_id: s.clienteId, autor_id: s.autorId, origem: "resposta_whatsapp", texto: s.texto, situacao: "sem_novidade" })
    .select("id")
    .single();
  if (!conversa) {
    console.error("WhatsApp: não foi possível guardar a resposta:", erroConversa?.message);
    return null;
  }
  const agora = new Date().toISOString();
  const { data: mensagem, error } = await banco
    .from("mensagens")
    .insert({
      conversa_id: conversa.id,
      cliente_id: s.clienteId,
      enviada_em: agora,
      autor_nome: s.autorNome.slice(0, 120),
      lado: "consultor",
      texto: s.texto,
      tipo: "texto",
      impressao: createHash("sha256").update(`saida\u0000${s.clienteId}\u0000${randomUUID()}`).digest("hex"),
      wamid: s.resultado.ok ? s.resultado.wamid : null,
      envio: s.resultado.ok ? "enviada" : "falhou",
      envio_erro: s.resultado.ok ? null : s.resultado.erro.slice(0, 300),
      automatica: s.automatica,
    })
    .select("id")
    .single();
  if (error || !mensagem) {
    console.error("WhatsApp: não foi possível guardar a mensagem que saiu:", error?.message);
    await banco.from("conversas").delete().eq("id", conversa.id);
    return null;
  }
  return mensagem.id;
}

async function mudarAtendimento(banco: BancoDoServidor, clienteId: string, autorId: string | null, para: "assistente" | "consultor", motivo: string) {
  await banco.from("clientes").update({ atendimento: para, atendimento_motivo: motivo.slice(0, 200) }).eq("id", clienteId);
  await banco.from("eventos").insert({ cliente_id: clienteId, autor_id: autorId, tipo: "atendimento", detalhe: { para, motivo: motivo.slice(0, 200) } });
}

export type ResultadoDaResposta = { ok: true } | { ok: false; erro: string };

/**
 * RN-27: o consultor responde pela ficha. Quem chama já conferiu, com o banco
 * do usuário, que ele vê este cliente (RLS). Responder assume o atendimento.
 */
export async function responderComoConsultor(
  banco: BancoDoServidor,
  entrada: { clienteId: string; perfilId: string; perfilNome: string; texto: string },
  enviar: Enviar = envioDeVerdade().enviar,
): Promise<ResultadoDaResposta> {
  const texto = entrada.texto.trim();
  if (!texto) return { ok: false, erro: "Escreva a mensagem." };
  if (texto.length > 4000) return { ok: false, erro: "Mensagem longa demais." };
  const { data: cliente } = await banco.from("clientes").select("id, whatsapp_id, whatsapp_janela_ate, atendimento").eq("id", entrada.clienteId).maybeSingle();
  if (!cliente) return { ok: false, erro: "Cliente não encontrado." };
  if (!cliente.whatsapp_id) return { ok: false, erro: "Este cliente ainda não falou com o número do Prosa." };
  if (!cliente.whatsapp_janela_ate || new Date(cliente.whatsapp_janela_ate).getTime() <= Date.now()) {
    return { ok: false, erro: "Passaram 24 horas desde a última mensagem do cliente. Use o botão do WhatsApp para chamar pelo seu celular." };
  }
  const resultado = await enviar(cliente.whatsapp_id, texto);
  await guardarSaida(banco, { clienteId: cliente.id, autorId: entrada.perfilId, autorNome: entrada.perfilNome, texto, automatica: false, resultado });
  if (cliente.atendimento === "assistente") await mudarAtendimento(banco, cliente.id, entrada.perfilId, "consultor", "O consultor respondeu pela ficha.");
  return resultado.ok ? { ok: true } : { ok: false, erro: resultado.erro };
}

/** O consultor devolve o primeiro atendimento ao assistente, ou o assume. */
export async function trocarAtendimento(banco: BancoDoServidor, clienteId: string, perfilId: string, para: "assistente" | "consultor") {
  await mudarAtendimento(banco, clienteId, perfilId, para, para === "assistente" ? "O consultor ligou o assistente." : "O consultor assumiu a conversa.");
}

export type ResultadoDoAssistente =
  | { tipo: "calado"; motivo: string }
  | { tipo: "respondeu"; texto: string; enviada: boolean; passou: boolean; motivo?: string; deIa: boolean };

/**
 * RN-26: o assistente responde a mensagem do cliente que acabou de chegar.
 * Regra antes da IA, filtro da saída, tetos e passagem para o consultor.
 * Tudo o que ele lê é deste cliente (`cliente_id`): nada de outra conversa entra.
 */
export async function assistenteResponde(
  banco: BancoDoServidor,
  entrada: { clienteId: string; wamid: string; texto: string },
  opcoes: { leitor: Leitor; cota: Cota; enviar: Enviar; digitando: Digitando; ligadoNaEquipe?: boolean; agora?: Date; fipe?: Buscar },
): Promise<ResultadoDoAssistente> {
  const agora = opcoes.agora ?? new Date();
  const { data: c } = await banco
    .from("clientes")
    .select("id, nome, consultor_id, whatsapp_id, whatsapp_janela_ate, atendimento, atendimento_motivo, cidade, uf, veiculo_marca, veiculo_modelo, veiculo_ano, fipe_chave, fipe_minimo, fipe_maximo, fipe_referencia, consultor:perfis!clientes_consultor_id_fkey(nome, genero)")
    .eq("id", entrada.clienteId)
    .maybeSingle();
  if (!c?.whatsapp_id) return { tipo: "calado", motivo: "Cliente sem WhatsApp." };

  const desde = new Date(agora.getTime() - 24 * 3600 * 1000).toISOString();
  const [{ count: automaticas }, { data: ultimaAutomatica }, { data: maisNova }, { data: pendentes }] = await Promise.all([
    banco.from("mensagens").select("id", { count: "exact", head: true }).eq("cliente_id", c.id).eq("automatica", true).gte("enviada_em", desde),
    banco.from("mensagens").select("texto, envio").eq("cliente_id", c.id).eq("automatica", true).order("enviada_em", { ascending: false }).limit(1).maybeSingle(),
    banco.from("mensagens").select("wamid").eq("cliente_id", c.id).eq("lado", "cliente").not("wamid", "is", null).order("enviada_em", { ascending: false }).limit(1).maybeSingle(),
    banco.from("mudancas").select("campo, valor_novo").eq("cliente_id", c.id).eq("situacao", "pendente").in("campo", CAMPOS_DO_ASSISTENTE).order("criada_em", { ascending: false }),
  ]);
  // LGPD: quem pede para sair recebe a confirmação uma vez, mesmo com o consultor atendendo.
  if (pedeParaSair(entrada.texto)) {
    const janelaAberta = !!c.whatsapp_janela_ate && new Date(c.whatsapp_janela_ate).getTime() > agora.getTime();
    if (!janelaAberta) return { tipo: "calado", motivo: "Fora da janela de 24 horas." };
    if (ultimaAutomatica?.texto === TEXTO_SAIU) return { tipo: "calado", motivo: "Já confirmou que não manda mais mensagens." };
    const resultado = await opcoes.enviar(c.whatsapp_id, TEXTO_SAIU);
    await guardarSaida(banco, { clienteId: c.id, autorId: c.consultor_id, autorNome: "Assistente", texto: TEXTO_SAIU, automatica: true, resultado });
    await mudarAtendimento(banco, c.id, null, "consultor", "Pediu para não receber mensagens automáticas.");
    return { tipo: "respondeu", texto: TEXTO_SAIU, enviada: resultado.ok, passou: true, motivo: "Pediu para não receber mensagens automáticas.", deIa: false };
  }
  const pode = podeResponderSozinho({
    ligadoNaEquipe: opcoes.ligadoNaEquipe ?? assistenteLigadoNaEquipe(),
    atendimento: c.atendimento as "assistente" | "consultor",
    janelaAte: c.whatsapp_janela_ate,
    automaticasEm24h: automaticas ?? 0,
    agora,
  });
  if (!pode.ok && c.atendimento === "consultor" && (opcoes.ligadoNaEquipe ?? assistenteLigadoNaEquipe())) {
    // O cliente voltou e o especialista está com ele: o assistente confirma que recebeu, sem sumir.
    const [{ data: ultimaNossa }, { data: ultimoRecado }] = await Promise.all([
      // Só a fala de gente segura o recado: a passagem automática não conta como equipe na conversa.
      banco.from("mensagens").select("enviada_em").eq("cliente_id", c.id).neq("lado", "cliente").eq("automatica", false).order("enviada_em", { ascending: false }).limit(1).maybeSingle(),
      banco.from("mensagens").select("enviada_em").eq("cliente_id", c.id).eq("automatica", true).like("texto", `%${TEXTO_DO_RECADO}%`).order("enviada_em", { ascending: false }).limit(1).maybeSingle(),
    ]);
    const janelaAberta = !!c.whatsapp_janela_ate && new Date(c.whatsapp_janela_ate).getTime() > agora.getTime();
    const pediuParaSair = /para de|não receber|nao receber/i.test(c.atendimento_motivo ?? "") || ultimaAutomatica?.texto === TEXTO_SAIU;
    const mandar = recadoDoAtendimento({ janelaAberta, pediuParaSair, ultimaNossaEm: ultimaNossa?.enviada_em ?? null, ultimoRecadoEm: ultimoRecado?.enviada_em ?? null, agora });
    if (mandar && (!maisNova?.wamid || maisNova.wamid === entrada.wamid)) {
      const texto = textoDoRecado(primeiroNomeDoContato(c.nome), agora);
      await opcoes.digitando(entrada.wamid);
      const resultado = await opcoes.enviar(c.whatsapp_id, texto);
      await guardarSaida(banco, { clienteId: c.id, autorId: c.consultor_id, autorNome: "Assistente", texto, automatica: true, resultado });
      return { tipo: "respondeu", texto, enviada: resultado.ok, passou: false, motivo: "Recado: o especialista está atendendo.", deIa: false };
    }
  }
  if (!pode.ok) return { tipo: "calado", motivo: pode.motivo };
  // O cliente mandou várias mensagens seguidas: só a mais nova responde, já sabendo das outras.
  if (maisNova?.wamid && maisNova.wamid !== entrada.wamid) return { tipo: "calado", motivo: "Chegou uma mensagem mais nova; ela responde." };

  const consultor: Consultor = { nome: c.consultor?.nome ?? "consultor", genero: (c.consultor?.genero ?? null) as Consultor["genero"] };
  const nomeDoCliente = primeiroNomeDoContato(c.nome);
  const confirmada: FichaDoAssistente = { nome: c.nome, veiculoMarca: c.veiculo_marca, veiculoModelo: c.veiculo_modelo, veiculoAno: c.veiculo_ano, cidade: c.cidade, uf: c.uf };
  const ficha = fichaComPendentes(confirmada, (pendentes ?? []).map((p) => ({ campo: p.campo, valor: p.valor_novo })));
  const primeira = !ultimaAutomatica;
  await opcoes.digitando(entrada.wamid);

  let texto: string;
  let passar: string | null = null;
  let deIa = false;
  const pronto = prontoParaCotar(ficha);
  const regra = regraAntesDaIa(entrada.texto, ficha, agora);
  if (regra) {
    texto = regra.texto;
    if (regra.tipo === "passar") passar = regra.motivo;
  } else if (pronto && !perguntaAlemDoPreco(entrada.texto)) {
    texto = ""; // a passagem com a FIPE, logo abaixo; sem gastar a IA
  } else {
    const ia = await pensarComIa(banco, c.id, consultor, ficha, opcoes.leitor, opcoes.cota);
    if (ia) {
      texto = ia.texto;
      passar = ia.passar;
      deIa = true;
    } else {
      // RN-19: sem IA (fora do ar, sem cota), o lead não fica sem resposta. A regra
      // pergunta o que falta; com a ficha completa, sai a passagem com a FIPE.
      texto = perguntarOQueFalta(oQueFalta(ficha)) ?? "";
      if (!texto && !pronto) return { tipo: "calado", motivo: "A IA não respondeu; o consultor atende." };
    }
  }
  if (pronto && (!passar || passar.startsWith("Pronto"))) {
    passar = "Pronto para cotar.";
    // Com o veículo completo, o valor FIPE vem do código, do veículo que o cliente disse por último.
    const fipe = await fipeDoCarro(banco, ficha, chaveDoCarro(confirmada.veiculoMarca, confirmada.veiculoModelo, confirmada.veiculoAno), c, opcoes.fipe);
    // Na primeira mensagem o nome já vem na saudação: não repete.
    const passagem = textoDePassagemComFipe(ficha, fipe, primeira ? null : nomeDoCliente, agora);
    texto = deIa && texto ? `${texto.trim()}\n\n${passagem}` : passagem;
  }

  const final = comApresentacao(texto, primeira, nomeDoCliente, agora).slice(0, TAMANHO_MAXIMO_RESPOSTA + 600);
  // Nunca manda a mesma resposta duas vezes seguidas.
  if (ultimaAutomatica && ultimaAutomatica.envio !== "falhou" && ultimaAutomatica.texto === final) {
    if (passar) await mudarAtendimento(banco, c.id, null, "consultor", passar);
    return { tipo: "calado", motivo: "A resposta seria igual à anterior." };
  }
  const resultado = await opcoes.enviar(c.whatsapp_id, final);
  await guardarSaida(banco, { clienteId: c.id, autorId: c.consultor_id, autorNome: "Assistente", texto: final, automatica: true, resultado });
  if (passar) await mudarAtendimento(banco, c.id, null, "consultor", passar);
  return { tipo: "respondeu", texto: final, enviada: resultado.ok, passou: !!passar, motivo: passar ?? undefined, deIa };
}

/** A FIPE do carro da conversa: a guardada na ficha, se for o mesmo carro; se não, consulta (com cache). */
async function fipeDoCarro(
  banco: BancoDoServidor,
  ficha: FichaDoAssistente,
  chaveDaFicha: string | null,
  c: { fipe_chave: string | null; fipe_minimo: number | null; fipe_maximo: number | null; fipe_referencia: string | null },
  buscar: Buscar | undefined,
): Promise<{ minimo: number; maximo: number; referencia: string; tipo?: TipoDeVeiculo } | null> {
  const chave = chaveDoCarro(ficha.veiculoMarca, ficha.veiculoModelo, ficha.veiculoAno);
  if (chave && (chave === c.fipe_chave || chave === chaveDaFicha) && c.fipe_minimo && c.fipe_maximo && c.fipe_referencia) {
    return { minimo: c.fipe_minimo, maximo: c.fipe_maximo, referencia: c.fipe_referencia };
  }
  if (!buscar) return null;
  const r = await consultarFipe(banco, { marca: ficha.veiculoMarca, modelo: ficha.veiculoModelo, ano: ficha.veiculoAno }, buscar);
  return r.tipo === "achou" ? { minimo: r.faixa.minimo, maximo: r.faixa.maximo, referencia: r.faixa.referencia, tipo: r.veiculo } : null;
}

async function pensarComIa(banco: BancoDoServidor, clienteId: string, consultor: Consultor, ficha: FichaDoAssistente, leitor: Leitor, cota: Cota) {
  if (!leitor.ligada) return null;
  const restantes = await cota.consumir(leitor.limite);
  if (restantes === null || restantes < 0) return null;

  // Só as mensagens deste cliente; as do assistente e do consultor dão o contexto.
  const { data: ultimas } = await banco
    .from("mensagens")
    .select("lado, autor_nome, texto, enviada_em")
    .eq("cliente_id", clienteId)
    .eq("tipo", "texto")
    .order("enviada_em", { ascending: false })
    .limit(HISTORICO_MAXIMO);
  const conversa = historicoCompacto(
    (ultimas ?? []).reverse().map((m) => ({ lado: (m.lado === "consultor" ? "consultor" : "cliente") as "cliente" | "consultor", autor: m.autor_nome, texto: m.texto })),
  );
  const fichaEmTexto = [
    `nome ${primeiroNome(ficha.nome)}`,
    ficha.veiculoMarca || ficha.veiculoModelo ? `carro ${[ficha.veiculoMarca, ficha.veiculoModelo].filter(Boolean).join(" ")}` : null,
    ficha.veiculoAno ? `ano ${ficha.veiculoAno}` : null,
    ficha.cidade ? `cidade ${ficha.cidade}${ficha.uf ? `/${ficha.uf}` : ""}` : null,
  ]
    .filter(Boolean)
    .join("; ");

  const r = await responderComIa(leitor.chamar, leitor.modelos, { consultor: ESPECIALISTA, ficha: mascararDados(fichaEmTexto), falta: oQueFalta(ficha), conversa });
  if (!r.ok) {
    await cota.devolver();
    return null;
  }
  const segura = saidaSegura(r.resposta.resposta);
  if (!segura.ok) {
    // A IA escreveu valor, link ou promessa: nada sai, e o consultor assume.
    return { texto: textoDeBarrada(), passar: `A resposta da IA foi barrada (${segura.motivo.toLowerCase()})` };
  }
  return { texto: segura.texto, passar: r.resposta.passar_para_consultor ? r.resposta.motivo || "A IA pediu o consultor." : null };
}
