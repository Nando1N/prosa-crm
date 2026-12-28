import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { entenderComIa } from "@/ia/perguntar";
import { type Dia, somarDias } from "@/motor/datas";
import type { Etapa } from "@/motor/funil";
import {
  acharClienteNoTexto,
  acharClientePeloVeiculo,
  acharConsultorNoTexto,
  ajuda,
  type Consulta,
  eRelato,
  entenderPorRegra,
  type Intencao,
  nomeParaCadastrar,
  type Resposta,
  responderPergunta,
  resumoDoCliente,
  TAMANHO_MAXIMO_PERGUNTA,
} from "@/motor/pergunta";
import { periodoAnterior, periodoDe } from "@/motor/periodos";
import { emPaginas } from "./em-paginas";
import { guardarRelato, type Leitor, leitorDeVerdade } from "./leitura";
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

type ClienteDoChat = { id: string; nome: string; veiculoModelo: string | null; etapa: Etapa; temperatura: string; proximoPasso: string | null; proximoContatoEm: Dia | null; resumo: string | null };

async function carregarNomes(banco: Banco): Promise<ClienteDoChat[]> {
  const linhas = await emPaginas((de, fim) => banco.from("clientes").select("id, nome, veiculo_modelo, etapa, temperatura, proximo_passo, proximo_contato_em, resumo").order("id").range(de, fim));
  return linhas.map((c) => ({
    id: c.id,
    nome: c.nome,
    veiculoModelo: c.veiculo_modelo,
    etapa: c.etapa as Etapa,
    temperatura: c.temperatura,
    proximoPasso: c.proximo_passo,
    proximoContatoEm: c.proximo_contato_em,
    resumo: c.resumo,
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

  let intencao: Intencao | null = entenderPorRegra(texto);
  let usouIa = false;
  let clientes: ClienteDoChat[] | null = null;
  const nomes = async () => (clientes ??= await carregarNomes(banco));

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

async function responderNumero(banco: Banco, perfil: Perfil, texto: string, intencao: Intencao, hoje: Dia): Promise<Resposta> {
  const tipo = intencao.periodo;
  const periodo = periodoDe(tipo, hoje);
  const escolhido = { tipo, periodo, anterior: periodoAnterior(tipo, periodo) };
  const time = perfil.papel === "gestor" ? await carregarConsultores(banco) : [{ id: perfil.id, nome: perfil.nome }];
  const consultor = perfil.papel === "gestor" ? acharConsultorNoTexto(texto, time) : null;
  const carregado = await carregarPaineis(banco, escolhido, hoje, time, consultor?.id);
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
  if (consulta === "cliente") return { ...resumoDoCliente(cliente), usouIa, mudouDados: false };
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
  return { texto: partes.join(" "), links: [{ rotulo: "Ver o que mudou", href: `/clientes/${cliente.id}/leituras/${leituraId}` }, ficha], usouIa: true, mudouDados: true };
}

async function cadastrar(banco: Banco, perfil: Perfil, texto: string, nome: string | null, usouIa: boolean, leitor: Leitor): Promise<RespostaDoChat> {
  if (!nome || nome.length < 2) {
    return { texto: "Qual o nome do cliente? Escreva assim: Cadastrar Ana Souza, Onix 2020, mora em Santos.", links: [], usouIa, mudouDados: false };
  }
  const { data, error } = await banco.from("clientes").insert({ nome: nome.slice(0, 120), consultor_id: perfil.id, etapa: "novo" }).select("id, nome").single();
  if (error || !data) return { texto: "Não consegui cadastrar agora. Tente de novo em instantes.", links: [], usouIa, mudouDados: false };
  const ficha = { rotulo: `Ficha de ${data.nome}`, href: `/clientes/${data.id}` };
  // Com mais que o nome (veículo, cidade...), a leitura preenche o resto da ficha.
  const resto = texto.replace(/^.*?\b(cadastr\w*|cliente novo|novo cliente|lead novo|novo lead)\b/i, "").replace(nome, "").replace(/[\s,.:;-]+/g, " ").trim();
  if (resto.split(" ").length < 2) return { texto: `Cadastrei ${data.nome}. Conte o veículo e a cidade que eu preencho a ficha.`, links: [ficha], usouIa, mudouDados: true };
  const r = await guardarRelato(banco, { perfilId: perfil.id, clienteId: data.id, texto, nomeDoConsultor: perfil.nome }, leitor);
  if (r.tipo === "salva" && r.leitura.tipo === "lida") {
    return {
      texto: `Cadastrei ${data.nome} e preenchi a ficha com o que você contou (${r.leitura.aplicadas} ${r.leitura.aplicadas === 1 ? "campo" : "campos"}).`,
      links: [{ rotulo: "Ver o que entrou", href: `/clientes/${data.id}/leituras/${r.leitura.leituraId}` }, ficha],
      usouIa: true,
      mudouDados: true,
    };
  }
  const motivo = r.tipo === "salva" && r.leitura.tipo === "nao_lida" ? ` ${r.leitura.motivo}` : "";
  return { texto: `Cadastrei ${data.nome}. O que você contou ficou no histórico para ler depois.${motivo}`, links: [ficha], usouIa, mudouDados: true };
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
