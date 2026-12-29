import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { entenderComIa } from "@/ia/perguntar";
import { type Busca, buscaDaPergunta, type ClienteDaBusca, foraDoCrm, recusaDoProsa, responderBusca, semSentido, TEXTO_FORA_DO_CRM } from "@/motor/busca-na-carteira";
import type { Temperatura } from "@/motor/funil";
import { lerPrintComIa } from "@/ia/print";
import { type Dia, somarDias } from "@/motor/datas";
import { type Etapa, type MotivoPerda, ROTULO_MOTIVO_PERDA } from "@/motor/funil";
import {
  acharClienteNoTexto,
  acharClientePeloVeiculo,
  acharConsultorNoTexto,
  ajuda,
  type Consulta,
  semAcento,
  eRelato,
  entenderPorRegra,
  type Intencao,
  nomeParaCadastrar,
  type Resposta,
  responderPergunta,
  resumoDoCliente,
  TAMANHO_MAXIMO_PERGUNTA,
} from "@/motor/pergunta";
import { faltaNaFicha, fraseDoQueFalta } from "@/motor/falta-na-ficha";
import { periodoAnterior, periodoDe } from "@/motor/periodos";
import { conversaDoPrint, nomeDoContato } from "@/motor/print";
import { emPaginas } from "./em-paginas";
import { guardarConversa, guardarRelato, type Leitor, leitorDeVerdade } from "./leitura";
import { carregarConsultores, carregarPaineis } from "./paineis";
import type { Perfil } from "./sessao";
import type { Database } from "./tipos";

type Banco = SupabaseClient<Database>;

export type RespostaDoChat = Resposta & { usouIa: boolean; mudouDados: boolean };

const CONSULTAS_DE_NUMERO = new Set<Consulta>([
  "vendas",
  "ranking",
  "leads",
  "propostas",
  "perdidos",
  "perdidos_quentes",
  "perdidos_frios",
  "conversao",
  "meta",
  "previsao",
  "tempo_resposta",
  "objecoes",
  "atrasados",
  "esfriando",
  "carteira",
]);

type ClienteDoChat = { id: string; nome: string; veiculoModelo: string | null; etapa: Etapa; temperatura: string; proximoPasso: string | null; proximoContatoEm: Dia | null; resumo: string | null; motivoPerda: string | null };

async function carregarNomes(banco: Banco): Promise<ClienteDoChat[]> {
  const linhas = await emPaginas((de, fim) => banco.from("clientes").select("id, nome, veiculo_modelo, etapa, temperatura, proximo_passo, proximo_contato_em, resumo, motivo_perda, motivo_perda_texto").order("id").range(de, fim));
  return linhas.map((c) => ({
    id: c.id,
    nome: c.nome,
    veiculoModelo: c.veiculo_modelo,
    etapa: c.etapa as Etapa,
    temperatura: c.temperatura,
    proximoPasso: c.proximo_passo,
    proximoContatoEm: c.proximo_contato_em,
    resumo: c.resumo,
    motivoPerda: c.motivo_perda === "outro" ? (c.motivo_perda_texto ?? "Outro") : c.motivo_perda ? ROTULO_MOTIVO_PERDA[c.motivo_perda as MotivoPerda] : null,
  }));
}

/**
 * RN-38: responde no Pergunte ao Prosa. Regra primeiro (não gasta IA); a IA só
 * quando a regra não entende, e conta na cota de quem pergunta (RN-18).
 */
export async function responderNoChat(banco: Banco, perfil: Perfil, entrada: string, hoje: Dia, leitor: Leitor = leitorDeVerdade()): Promise<RespostaDoChat> {
  const texto = entrada.trim();
  if (!texto) return { ...ajuda(perfil.papel), usouIa: false, mudouDados: false };
  if (texto.length > TAMANHO_MAXIMO_PERGUNTA) return { texto: "Use no máximo 2.000 caracteres.", links: [], usouIa: false, mudouDados: false };

  // Antes de tudo, sem IA: o que o Prosa nunca faz, e o que não é do CRM.
  const recusa = recusaDoProsa(texto, perfil.papel);
  if (recusa) return { texto: recusa, links: [], usouIa: false, mudouDados: false };
  if (foraDoCrm(texto) || semSentido(texto)) return { texto: TEXTO_FORA_DO_CRM, links: [], usouIa: false, mudouDados: false };

  let intencao: Intencao | null = entenderPorRegra(texto);
  let usouIa = false;
  let clientes: ClienteDoChat[] | null = null;
  const nomes = async () => (clientes ??= await carregarNomes(banco));

  // "Por que perdi a Larissa Monteiro?": com o nome do cliente, a pergunta é dele, não do período.
  if (intencao && PERGUNTAS_DE_PERDA.has(intencao.consulta)) {
    const achado = acharClienteNoTexto(texto, await nomes());
    if (achado?.tipo === "um") return responderSobreCliente(banco, perfil, texto, achado.cliente, "cliente", false, leitor);
  }

  // Lista de clientes com filtro ("o cliente mais caro", "quentes de Santos"): sem IA.
  // Vence a regra quando tem filtro forte (cidade, veículo, FIPE, objeção, ordem...);
  // perguntas de número do período (ranking, meta, perdas) ficam com a regra.
  if (!intencao || intencao.consulta !== "cadastrar") {
    const r = await responderComBusca(banco, perfil, texto, hoje, intencao?.consulta ?? null);
    if (r) return { ...r, usouIa: false, mudouDados: false };
  }

  // Sem regra: talvez fale de um cliente ("liguei pro Roberto...").
  if (!intencao) {
    const achado = acharClienteNoTexto(texto, await nomes());
    if (achado?.tipo === "varios") {
      return { texto: "Qual deles?", links: achado.clientes.map((c) => ({ rotulo: c.nome, href: `/clientes/${c.id}` })), usouIa: false, mudouDados: false };
    }
    if (achado?.tipo === "um") return responderSobreCliente(banco, perfil, texto, achado.cliente, eRelato(texto) ? "contar" : "cliente", false, leitor);
  }

  // Ainda sem saber: a IA escolhe a pergunta de uma lista fechada.
  if (!intencao && leitor.ligada) {
    const restantes = await consumirCota(banco, leitor);
    if (restantes !== null && restantes >= 0) {
      const r = await entenderComIa(leitor.chamar, leitor.modelos, texto);
      usouIa = true;
      if (r.ok) intencao = r.resposta;
      else await devolverCota(banco, leitor);
    }
  }
  if (!intencao) return { ...ajuda(perfil.papel), usouIa, mudouDados: false };

  if (intencao.consulta === "cadastrar") return cadastrar(banco, perfil, texto, intencao.nome ?? nomeParaCadastrar(texto), usouIa, leitor);

  if (intencao.consulta === "cliente" || intencao.consulta === "contar") {
    const achado = acharClienteNoTexto(intencao.nome ?? texto, await nomes());
    if (achado?.tipo === "um") return responderSobreCliente(banco, perfil, texto, achado.cliente, intencao.consulta, usouIa, leitor);
    if (achado?.tipo === "varios") return { texto: "Qual deles?", links: achado.clientes.map((c) => ({ rotulo: c.nome, href: `/clientes/${c.id}` })), usouIa, mudouDados: false };
    const pelos = acharClientePeloVeiculo(texto, await nomes());
    if (pelos.length === 1) return responderSobreCliente(banco, perfil, texto, pelos[0]!, intencao.consulta, usouIa, leitor);
    if (pelos.length > 1) return { texto: "Achei mais de um com esse veículo. Qual deles?", links: pelos.slice(0, 5).map((c) => ({ rotulo: c.nome, href: `/clientes/${c.id}` })), usouIa, mudouDados: false };
    return { texto: "Não achei esse cliente na sua carteira. Escreva o nome como está na ficha.", links: [{ rotulo: "Procurar em Clientes", href: "/clientes" }], usouIa, mudouDados: false };
  }

  if (!CONSULTAS_DE_NUMERO.has(intencao.consulta)) return { ...ajuda(perfil.papel), usouIa, mudouDados: false };
  return { ...(await responderNumero(banco, perfil, texto, intencao, hoje)), usouIa, mudouDados: false };
}

async function carregarBusca(banco: Banco): Promise<ClienteDaBusca[]> {
  const linhas = await emPaginas((de, fim) =>
    banco
      .from("clientes")
      .select("id, nome, etapa, temperatura, cidade, uf, veiculo_marca, veiculo_modelo, veiculo_ano, fipe_maximo, objecoes, telefone, criado_em, ultima_conversa_em, perfis(nome)")
      .order("id")
      .range(de, fim),
  );
  return linhas.map((c) => ({
    id: c.id,
    nome: c.nome,
    etapa: c.etapa as Etapa,
    temperatura: c.temperatura as Temperatura,
    cidade: c.cidade,
    uf: c.uf,
    veiculoMarca: c.veiculo_marca,
    veiculoModelo: c.veiculo_modelo,
    veiculoAno: c.veiculo_ano,
    fipeMaximo: c.fipe_maximo,
    objecoes: c.objecoes,
    telefone: c.telefone,
    criadoEm: c.criado_em,
    ultimaConversaEm: c.ultima_conversa_em,
    consultor: (c.perfis as { nome: string } | null)?.nome ?? null,
  }));
}

/** Perguntas de perda: com o nome de um cliente, respondem sobre ele. */
const PERGUNTAS_DE_PERDA = new Set<Consulta>(["perdidos", "perdidos_quentes", "perdidos_frios"]);

/** Perguntas de número do período: só perdem para a busca se ela tiver filtro forte. */
const FICAM_COM_A_REGRA = new Set<Consulta>(["ranking", "meta", "previsao", "conversao", "tempo_resposta", "perdidos", "perdidos_quentes", "perdidos_frios", "vendas", "objecoes"]);

/** A busca com as cidades, os veículos e os consultores que existem na carteira de quem pergunta. Nulo se não for busca. */
async function responderComBusca(banco: Banco, perfil: Perfil, texto: string, hoje: Dia, consultaDaRegra: Consulta | null): Promise<Resposta | null> {
  const previa = buscaDaPergunta(texto, { cidades: [], veiculos: [] });
  // Sem regra, a busca pode depender de uma cidade ou veículo da carteira: carrega para saber.
  if (!previa && consultaDaRegra) return null;
  const clientes = await carregarBusca(banco);
  const conhecidos = {
    cidades: [...new Set(clientes.map((c) => c.cidade).filter((c): c is string => !!c))],
    veiculos: [...new Set(clientes.flatMap((c) => [c.veiculoModelo, c.veiculoMarca]).filter((v): v is string => !!v))],
    consultores: perfil.papel === "gestor" ? [...new Set(clientes.map((c) => c.consultor).filter((c): c is string => !!c))] : [],
  };
  const busca: Busca | null = buscaDaPergunta(texto, conhecidos);
  if (!busca) return null;
  const forte = busca.ordem || busca.cidade || busca.veiculo || busca.ano || busca.objecao || busca.fipeMinimo || busca.fipeMaximo || busca.semTelefone || busca.semFipe || busca.chegouDesde || busca.consultor;
  if (consultaDaRegra && FICAM_COM_A_REGRA.has(consultaDaRegra) && !forte) return null;
  return responderBusca(busca, clientes, perfil.papel, hoje);
}

async function responderNumero(banco: Banco, perfil: Perfil, texto: string, intencao: Intencao, hoje: Dia): Promise<Resposta> {
  const tipo = intencao.periodo;
  const periodo = periodoDe(tipo, hoje);
  const escolhido = { tipo, periodo, anterior: periodoAnterior(tipo, periodo) };
  const time = perfil.papel === "gestor" ? await carregarConsultores(banco) : [{ id: perfil.id, nome: perfil.nome }];
  const consultor = perfil.papel === "gestor" ? acharConsultorNoTexto(texto, time) : null;
  // O consultor vê a meta dele, como em Meu desempenho; o gestor, a do time ou a de quem ele citou.
  const carregado = await carregarPaineis(banco, escolhido, hoje, time, perfil.papel === "gestor" ? consultor?.id : perfil.id);
  const precisaDoMes = intencao.consulta === "meta" || intencao.consulta === "previsao";

  let perdas: { clienteId: string; em: string; motivoPerda: string | null }[] = [];
  if (intencao.consulta === "perdidos_quentes" || intencao.consulta === "perdidos_frios") {
    const linhas = await emPaginas((de, fim) =>
      banco
        .from("eventos")
        .select("cliente_id, em, detalhe")
        .eq("tipo", "etapa")
        .gte("em", `${periodo.inicio}T00:00:00-03:00`)
        .lt("em", `${somarDias(periodo.fim, 1)}T00:00:00-03:00`)
        .order("id")
        .range(de, fim),
    );
    perdas = linhas
      .map((e) => ({ e, d: (e.detalhe ?? {}) as { para?: string; motivo_perda?: string | null } }))
      .filter(({ d }) => d.para === "perdido")
      .map(({ e, d }) => ({ clienteId: e.cliente_id, em: e.em, motivoPerda: d.motivo_perda ?? null }));
  }

  return responderPergunta(intencao.consulta, {
    papel: perfil.papel,
    periodo: precisaDoMes ? periodoDe("mes", hoje) : periodo,
    tipoDoPeriodo: precisaDoMes ? "mes" : tipo,
    painel: precisaDoMes ? carregado.doMes : carregado.painel,
    clientes: carregado.clientes,
    perdas,
    consultor: consultor?.nome ?? null,
    hoje,
  });
}

async function responderSobreCliente(
  banco: Banco,
  perfil: Perfil,
  texto: string,
  cliente: ClienteDoChat,
  consulta: "cliente" | "contar",
  usouIa: boolean,
  leitor: Leitor,
): Promise<RespostaDoChat> {
  if (consulta === "cliente") {
    const r = resumoDoCliente(cliente);
    return { texto: r.texto + (await oQueFalta(banco, cliente.id)), links: r.links, usouIa, mudouDados: false };
  }
  // RN-29: o relato vira leitura na ficha; o sensível espera a confirmação (RN-15).
  const r = await guardarRelato(banco, { perfilId: perfil.id, clienteId: cliente.id, texto, nomeDoConsultor: perfil.nome }, leitor);
  const ficha = { rotulo: `Ficha de ${cliente.nome}`, href: `/clientes/${cliente.id}` };
  if (r.tipo === "erro") return { texto: r.erro, links: [ficha], usouIa, mudouDados: false };
  if (r.tipo === "nada_novo") return { texto: "Isso já estava no histórico.", links: [ficha], usouIa, mudouDados: false };
  if (r.leitura.tipo === "nao_lida") return { texto: `Guardei no histórico de ${cliente.nome}, como Não lida. ${r.leitura.motivo}`, links: [ficha], usouIa, mudouDados: true };
  const { aplicadas, pendentes, leituraId } = r.leitura;
  const partes = [`Anotei na ficha de ${cliente.nome}.`];
  partes.push(aplicadas ? `${aplicadas} ${aplicadas === 1 ? "mudança entrou" : "mudanças entraram"}.` : "Nada mudou na ficha.");
  if (pendentes) partes.push(`${pendentes} ${pendentes === 1 ? "espera" : "esperam"} a sua confirmação.`);
  return { texto: partes.join(" ") + (await oQueFalta(banco, cliente.id)), links: [{ rotulo: "Ver o que mudou", href: `/clientes/${cliente.id}/leituras/${leituraId}` }, ficha], usouIa: true, mudouDados: true };
}

async function cadastrar(banco: Banco, perfil: Perfil, texto: string, nome: string | null, usouIa: boolean, leitor: Leitor): Promise<RespostaDoChat> {
  if (perfil.papel !== "consultor") return { texto: "Quem cadastra cliente é o consultor. Pelo painel, você pode passar um cliente de um consultor para outro.", links: [], usouIa, mudouDados: false };
  if (!nome || nome.length < 2) {
    return { texto: "Qual o nome do cliente? Escreva assim: Cadastrar Ana Souza, Onix 2020, mora em Santos.", links: [], usouIa, mudouDados: false };
  }
  const { data, error } = await banco.from("clientes").insert({ nome: nome.slice(0, 120), consultor_id: perfil.id, etapa: "novo" }).select("id, nome").single();
  if (error || !data) return { texto: "Não consegui cadastrar agora. Tente de novo em instantes.", links: [], usouIa, mudouDados: false };
  const ficha = { rotulo: `Ficha de ${data.nome}`, href: `/clientes/${data.id}` };
  // Com mais que o nome (veículo, cidade...), a leitura preenche o resto da ficha.
  const resto = texto.replace(/^.*?\b(cadastr\w*|cliente novo|novo cliente|lead novo|novo lead)\b/i, "").replace(nome, "").replace(/[\s,.:;-]+/g, " ").trim();
  if (resto.split(" ").length < 2) return { texto: `Cadastrei ${data.nome}.${await oQueFalta(banco, data.id)}`, links: [ficha], usouIa, mudouDados: true };
  const r = await guardarRelato(banco, { perfilId: perfil.id, clienteId: data.id, texto, nomeDoConsultor: perfil.nome }, leitor);
  if (r.tipo === "salva" && r.leitura.tipo === "lida") {
    return {
      texto: `Cadastrei ${data.nome} e preenchi a ficha com o que você contou (${r.leitura.aplicadas} ${r.leitura.aplicadas === 1 ? "campo" : "campos"}).${await oQueFalta(banco, data.id)}`,
      links: [{ rotulo: "Ver o que entrou", href: `/clientes/${data.id}/leituras/${r.leitura.leituraId}` }, ficha],
      usouIa: true,
      mudouDados: true,
    };
  }
  const motivo = r.tipo === "salva" && r.leitura.tipo === "nao_lida" ? ` ${r.leitura.motivo}` : "";
  return { texto: `Cadastrei ${data.nome}. O que você contou ficou no histórico para ler depois.${motivo}`, links: [ficha], usouIa, mudouDados: true };
}

/** Depois de ler ou cadastrar: o que ainda falta saber, lido de novo do banco. */
async function oQueFalta(banco: Banco, clienteId: string): Promise<string> {
  const { data: c } = await banco
    .from("clientes")
    .select("etapa, telefone, cidade, veiculo_marca, veiculo_modelo, veiculo_ano, fipe_maximo, proximo_passo, proximo_contato_em")
    .eq("id", clienteId)
    .maybeSingle();
  if (!c) return "";
  return `\n${fraseDoQueFalta(
    faltaNaFicha({
      etapa: c.etapa as Etapa,
      telefone: c.telefone,
      cidade: c.cidade,
      veiculoMarca: c.veiculo_marca,
      veiculoModelo: c.veiculo_modelo,
      veiculoAno: c.veiculo_ano,
      fipeMaximo: c.fipe_maximo,
      proximoPasso: c.proximo_passo,
      proximoContatoEm: c.proximo_contato_em,
    }),
  )}`;
}

async function consumirCota(banco: Banco, leitor: Leitor): Promise<number | null> {
  if (leitor.cota) return leitor.cota.consumir(leitor.limite);
  const { data, error } = await banco.rpc("consumir_cota", { p_limite: leitor.limite });
  return error ? null : data;
}

async function devolverCota(banco: Banco, leitor: Leitor): Promise<void> {
  if (leitor.cota) return leitor.cota.devolver();
  await banco.rpc("devolver_cota");
}

/**
 * RN-40: um ou mais prints da conversa do WhatsApp. A IA transcreve os balões
 * (1 leitura), o Prosa acha o cliente pelo nome do topo ou pelo que a pessoa
 * escreveu junto, ou cadastra, e a conversa segue para a leitura (mais 1).
 * As imagens só passam pela memória do servidor.
 */
export async function lerPrintNoChat(
  banco: Banco,
  perfil: Perfil,
  imagens: { base64: string; tipo: string }[],
  comentario: string,
  hoje: Dia,
  leitor: Leitor = leitorDeVerdade(),
): Promise<RespostaDoChat> {
  const sem = (texto: string, mudouDados = false, usouIa = false): RespostaDoChat => ({ texto, links: [], usouIa, mudouDados });
  if (!leitor.ligada) return sem("A leitura de print precisa da IA, que está desligada neste ambiente. Cole a conversa em Trazer conversa.");
  const restantes = await consumirCota(banco, leitor);
  if (restantes === null) return sem("Não foi possível conferir o limite de leituras.");
  if (restantes < 0) return sem(`Você já usou as ${leitor.limite} leituras de hoje. Cole a conversa em Trazer conversa, que fica salva para ler amanhã.`);

  const lido = await lerPrintComIa(leitor.chamar, leitor.modelos, imagens);
  if (!lido.ok) {
    await devolverCota(banco, leitor);
    return sem("Não consegui ler o print agora. Tente de novo, ou cole a conversa em Trazer conversa.");
  }
  const { contato, data, mensagens } = lido.resposta;
  if (!mensagens.length) return sem("Não achei uma conversa do WhatsApp nessa imagem. Mande o print da conversa com o cliente.", false, true);

  // De quem é: o que a pessoa escreveu junto vale mais que o topo do print.
  const clientes = await carregarNomes(banco);
  const pedeNovo = /\b(cliente novo|novo cliente|lead novo|novo lead|cadastr\w*)\b/i.test(comentario);
  const procurar = (t: string | null) => (t ? acharClienteNoTexto(t, clientes) : null);
  // O topo do print só vale com o nome inteiro: "Gustavo Teixeira" não é o "Gustavo Pereira".
  const peloContato = () => {
    const a = procurar(contato);
    if (a?.tipo !== "um" || !contato) return a?.tipo === "varios" ? a : null;
    const doTopo = semAcento(contato).trim().split(/\s+/);
    return doTopo.length === 1 || semAcento(a.cliente.nome).trim().split(/\s+/).join(" ") === doTopo.join(" ") ? a : null;
  };
  const achado = pedeNovo ? null : (procurar(comentario) ?? peloContato());
  if (achado?.tipo === "varios") {
    return { texto: "Achei mais de um cliente com esse nome. Mande o print de novo escrevendo o nome inteiro junto.", links: achado.clientes.map((c) => ({ rotulo: c.nome, href: `/clientes/${c.id}` })), usouIa: true, mudouDados: false };
  }

  let cliente = achado?.tipo === "um" ? { id: achado.cliente.id, nome: achado.cliente.nome } : null;
  let criado = false;
  if (!cliente) {
    if (perfil.papel !== "consultor") return sem("Li o print, mas não achei esse cliente. Quem cadastra cliente é o consultor; escreva junto o nome de um cliente que já existe.", false, true);
    const nome = nomeParaCadastrar(comentario) ?? nomeDoContato(contato);
    if (!nome) return sem("Li o print, mas não sei de qual cliente é. Mande de novo escrevendo o nome junto (ex.: \"é do Roberto Alves\").", false, true);
    const { data: novo, error } = await banco.from("clientes").insert({ nome, consultor_id: perfil.id, etapa: "novo" }).select("id, nome").single();
    if (error || !novo) return sem("Li o print, mas não consegui cadastrar o cliente agora. Tente de novo.", false, true);
    cliente = novo;
    criado = true;
  }

  const texto = conversaDoPrint(mensagens, { cliente: cliente.nome, consultor: perfil.nome, data, hoje });
  const r = await guardarConversa(banco, { perfilId: perfil.id, clienteId: cliente.id, texto, origem: "print", consultor: perfil.nome }, leitor);
  const ficha = { rotulo: `Ficha de ${cliente.nome}`, href: `/clientes/${cliente.id}` };
  const comeco = `${criado ? `Cadastrei ${cliente.nome} e li` : `Li`} ${plural(mensagens.length, "mensagem", "mensagens")} do print${criado ? "" : ` na conversa de ${cliente.nome}`}.`;
  if (r.tipo === "erro") return { texto: `${comeco} ${r.erro}`, links: [ficha], usouIa: true, mudouDados: criado };
  if (r.tipo === "nada_novo") return { texto: `${comeco} Essas mensagens já estavam no histórico.`, links: [ficha], usouIa: true, mudouDados: criado };
  if (r.leitura.tipo === "nao_lida") return { texto: `${comeco} Ficou no histórico como Não lida. ${r.leitura.motivo}`, links: [ficha], usouIa: true, mudouDados: true };
  const { aplicadas, pendentes, leituraId } = r.leitura;
  const partes = [comeco, aplicadas ? `${plural(aplicadas, "mudança entrou", "mudanças entraram")} na ficha.` : "Nada mudou na ficha."];
  if (pendentes) partes.push(`${plural(pendentes, "espera", "esperam")} a sua confirmação.`);
  return { texto: partes.join(" ") + (await oQueFalta(banco, cliente.id)), links: [{ rotulo: "Ver o que mudou", href: `/clientes/${cliente.id}/leituras/${leituraId}` }, ficha], usouIa: true, mudouDados: true };
}

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

export type FalaGuardada = { id: number; pergunta: string; resposta: string; links: Resposta["links"]; usouIa: boolean; em: string; tipo: string; quem?: string };

/** Histórico e auditoria (RN-38): cada pergunta e resposta ficam guardadas. Falha aqui não derruba a resposta. */
export async function guardarNoHistorico(
  banco: Banco,
  fala: { pergunta: string; resposta: RespostaDoChat; tipo: "texto" | "print"; chatId?: string | null },
): Promise<void> {
  const { error } = await banco.from("conversas_do_prosa").insert({
    chat_id: fala.chatId ?? null,
    pergunta: fala.pergunta.slice(0, 2100) || "(print)",
    resposta: fala.resposta.texto.slice(0, 4000),
    links: fala.resposta.links.slice(0, 10),
    tipo: fala.tipo,
    usou_ia: fala.resposta.usouIa,
    mudou_dados: fala.resposta.mudouDados,
  });
  if (error) console.error("Histórico do Prosa:", error.message);
}

/** As últimas conversas de quem está logado, da mais antiga para a mais nova. */
export async function carregarHistorico(banco: Banco, perfilId: string, limite = 20): Promise<FalaGuardada[]> {
  const { data } = await banco
    .from("conversas_do_prosa")
    .select("id, pergunta, resposta, links, usou_ia, em, tipo")
    .eq("perfil_id", perfilId)
    .order("em", { ascending: false })
    .limit(limite);
  return (data ?? []).reverse().map((c) => ({ id: c.id, pergunta: c.pergunta, resposta: c.resposta, links: c.links as Resposta["links"], usouIa: c.usou_ia, em: c.em, tipo: c.tipo }));
}

/** Auditoria do gestor: as últimas perguntas de todo o time (a RLS só deixa o gestor ver as dos outros). */
export async function carregarAuditoria(banco: Banco, limite = 100): Promise<(FalaGuardada & { mudouDados: boolean })[]> {
  const { data } = await banco
    .from("conversas_do_prosa")
    .select("id, pergunta, resposta, links, usou_ia, mudou_dados, em, tipo, perfis(nome)")
    .order("em", { ascending: false })
    .limit(limite);
  return (data ?? []).map((c) => ({
    id: c.id,
    pergunta: c.pergunta,
    resposta: c.resposta,
    links: c.links as Resposta["links"],
    usouIa: c.usou_ia,
    mudouDados: c.mudou_dados,
    em: c.em,
    tipo: c.tipo,
    quem: (c.perfis as { nome: string } | null)?.nome ?? "",
  }));
}
