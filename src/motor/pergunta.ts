import { type Dia, diaEmSaoPaulo } from "./datas";
import { diasSemConversa, estaEsfriando, type ClienteDoDia } from "./esfriando";
import { estaAtiva, type MotivoPerda, ROTULO_ETAPA, ROTULO_MOTIVO_PERDA, type Etapa } from "./funil";
import type { Painel } from "./paineis";
import { dentroDoPeriodo, type Periodo } from "./periodos";

/**
 * RN-38: o Pergunte ao Prosa. Quem decide a resposta é o código, com os números
 * do banco de quem pergunta (a RLS deixa o consultor só com os clientes dele).
 * A IA, quando entra, só diz QUAL pergunta foi feita, escolhendo de uma lista
 * fechada; nunca escreve número. As perguntas comuns nem chegam nela.
 */

export const CONSULTAS = [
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
  "cliente",
  "contar",
  "cadastrar",
  "ajuda",
] as const;
export type Consulta = (typeof CONSULTAS)[number];

export const PERIODOS_DA_PERGUNTA = ["hoje", "7d", "30d", "mes", "mes_passado", "90d"] as const;
export type PeriodoDaPergunta = (typeof PERIODOS_DA_PERGUNTA)[number];

export type Intencao = { consulta: Consulta; periodo: PeriodoDaPergunta; nome: string | null };

export const TAMANHO_MAXIMO_PERGUNTA = 2000;

export function semAcento(texto: string): string {
  return texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

/** O período dito na pergunta; sem nada, o mês corrente. */
export function periodoDaPergunta(texto: string): PeriodoDaPergunta {
  const t = semAcento(texto);
  if (/\bhoje\b/.test(t)) return "hoje";
  if (/mes passado|mes anterior|ultimo mes/.test(t)) return "mes_passado";
  if (/90 dias|trimestre|3 meses|tres meses/.test(t)) return "90d";
  if (/30 dias|ultimos? 30/.test(t)) return "30d";
  if (/semana|7 dias|sete dias/.test(t)) return "7d";
  return "mes";
}

const REGRAS: [Consulta, RegExp][] = [
  ["cadastrar", /\b(cadastr(a|ar|e|em|ei)|cliente novo|novo cliente|lead novo|novo lead|adiciona(r)? (o |a )?(cliente|lead))\b/],
  // Ranking só com verbo de venda ou "vendedor/consultor": "quem é o cliente mais caro" não é ranking.
  ["ranking", /\bquem\b(?:(?!\bclientes?\b).)*\b(vend\w*|fech\w*)\b|\b(qual|que) (vendedor|consultor)\b.*\b(vend\w*|fech\w*|melhor|mais)\b|ranking|melhor(es)? (vendedor|consultor)\w*|(vendedor|consultor) (que mais|campeao|do mes)|quem (esta|ta) (na frente|melhor)/],
  ["perdidos_quentes", /perd\w*.*quente|quente\w*.*perd/],
  ["perdidos_frios", /perd\w*.*fri[oa]|fri[oa]s?.*perd/],
  ["perdidos", /\bperd(a|as|ido|idos|emos|eu|i|endo)\b|motivo(s)? de perda|por que (a gente )?perde/],
  ["conversao", /conversao|taxa de (fechamento|venda)/],
  ["meta", /\bmetas?\b/],
  ["previsao", /previsao|vamos fechar|vou fechar|projecao|estimativa/],
  ["tempo_resposta", /tempo (de|medio de) resposta|demora\w* (mais )?(para|pra) responder|primeira resposta|primeiro contato|tempo medio entre/],
  ["objecoes", /objec|o que (os clientes|eles) (reclamam|acham)/],
  ["atrasados", /atrasad|retornos? (vencid|pendent)/],
  ["esfriando", /esfri|parad[oa]s?|sem conversa/],
  ["propostas", /\bpropostas?\b|cotac(ao|oes) enviad/],
  ["leads", /\bleads?\b|clientes novos|quantos (clientes )?(chegaram|entraram)/],
  ["vendas", /\bvend(a|as|emos|i|eu|eram)\b|\bfech(ad[oa]s?|amos|ei|ou|aram)\b|quanto (a gente )?vend/],
  ["carteira", /\bcarteira\b|\bfunil\b|quantos clientes|clientes ativos/],
  ["ajuda", /^(oi|ola|ajuda|help|o que (voce|vc) faz|como (funciona|usar))\b/],
];

/** Sem IA: a maioria das perguntas cabe numa regra. Nulo quando nenhuma serve. */
export function entenderPorRegra(texto: string): Intencao | null {
  const t = semAcento(texto).replace(/\s+/g, " ").trim();
  for (const [consulta, regra] of REGRAS) {
    if (regra.test(t)) return { consulta, periodo: periodoDaPergunta(texto), nome: consulta === "cadastrar" ? nomeParaCadastrar(texto) : null };
  }
  return null;
}

const PALAVRAS_DE_RELATO =
  /\b(ligou|liguei|falei|falou|conversei|mandei|mandou|enviei|quer|querem|vai|vou|achou|acha|pediu|desistiu|fechou|fecha|topou|aceitou|recusou|sumiu|respondeu|visitei|reuniao|amanha|sexta|segunda|semana que vem|caro|barato|esposa|marido|carro reserva)\b/;

/** "Anota na ficha do Eduardo: prefere contato à tarde": pedido de anotar é sempre relato. */
const PEDE_PARA_ANOTAR = /^\s*(anota|anote|anotar|registra|registre|registrar|atualiza|atualize|atualizar|acrescenta|acrescente|coloca|coloque|poe|ponha)\b/;

/** Um relato sobre o cliente (vira leitura) ou só a pergunta de como ele está. */
export function eRelato(texto: string): boolean {
  const t = semAcento(texto);
  return t.split(/\s+/).length >= 4 && (PALAVRAS_DE_RELATO.test(t) || PEDE_PARA_ANOTAR.test(t));
}

/** O nome depois de "cadastra", "cliente novo" e afins. */
export function nomeParaCadastrar(texto: string): string | null {
  const m = texto.match(
    /(?:[Cc]adastr\w*|[Cc]liente novo|[Nn]ovo cliente|[Ll]ead novo|[Nn]ovo lead|[Aa]diciona(?:r)? (?:o |a )?cliente)\s*[:,-]?\s*(?:(?:o|a|do|da|um|uma)\s+)?(?:cliente\s+)?([\p{Lu}][\p{L}']+(?:\s+(?:d[aeo]s?\s+)?[\p{Lu}][\p{L}']+){0,3})/u,
  );
  return m?.[1]?.trim() ?? null;
}

export type ClienteCitavel = { id: string; nome: string };

/**
 * O cliente citado na frase: o nome inteiro, ou o primeiro nome quando só um
 * cliente tem esse primeiro nome. Com dois "Carlos", devolve os dois para perguntar.
 */
export function acharClienteNoTexto<C extends ClienteCitavel>(texto: string, clientes: C[]): { tipo: "um"; cliente: C } | { tipo: "varios"; clientes: C[] } | null {
  const t = ` ${semAcento(texto).replace(/[^\p{L}\s]/gu, " ").replace(/\s+/g, " ")} `;
  const inteiro = clientes.filter((c) => {
    const n = semAcento(c.nome).replace(/\s+/g, " ").trim();
    return n.includes(" ") && t.includes(` ${n} `);
  });
  if (inteiro.length) return { tipo: "um", cliente: inteiro.sort((a, b) => b.nome.length - a.nome.length)[0]! };
  const pelo = clientes.filter((c) => {
    const primeiro = semAcento(c.nome).split(/\s+/)[0] ?? "";
    return primeiro.length >= 3 && t.includes(` ${primeiro} `);
  });
  if (pelo.length === 1) return { tipo: "um", cliente: pelo[0]! };
  if (pelo.length > 1) return { tipo: "varios", clientes: pelo.slice(0, 5) };
  return null;
}

/** Sem nome, pelo veículo da ficha ("aquele do Corolla"). */
export function acharClientePeloVeiculo<C extends ClienteCitavel & { veiculoModelo: string | null }>(texto: string, clientes: C[]): C[] {
  const t = ` ${semAcento(texto).replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ")} `;
  return clientes.filter((c) => {
    const modelo = semAcento(c.veiculoModelo ?? "").trim();
    return modelo.length >= 2 && t.includes(` ${modelo} `);
  });
}

/** O consultor citado pelo primeiro nome ("e o Diego?"). */
export function acharConsultorNoTexto<C extends ClienteCitavel>(texto: string, consultores: C[]): C | null {
  const t = ` ${semAcento(texto).replace(/[^\p{L}\s]/gu, " ")} `;
  const achados = consultores.filter((c) => t.includes(` ${semAcento(c.nome).split(/\s+/)[0]} `));
  return achados.length === 1 ? achados[0]! : null;
}

export type Link = { rotulo: string; href: string };
export type Resposta = { texto: string; links: Link[] };

export type ClienteDaPergunta = ClienteDoDia & { consultorId: string };
export type PerdaDoPeriodo = { clienteId: string; em: string; motivoPerda: string | null };

export type DadosDaResposta = {
  papel: "gestor" | "consultor";
  periodo: Periodo;
  tipoDoPeriodo: PeriodoDaPergunta;
  painel: Painel;
  clientes: ClienteDaPergunta[];
  perdas: PerdaDoPeriodo[];
  /** Quando o gestor perguntou de um consultor só. */
  consultor: string | null;
  hoje: Dia;
};

/** Como o período entra numa frase. */
export const QUANDO: Record<PeriodoDaPergunta, string> = {
  hoje: "hoje",
  "7d": "nos últimos 7 dias",
  "30d": "nos últimos 30 dias",
  mes: "este mês",
  mes_passado: "no mês passado",
  "90d": "nos últimos 90 dias",
};

const motivoDaPerda = (m: string) => (ROTULO_MOTIVO_PERDA[m as MotivoPerda] ?? "outro motivo").toLowerCase();
const maiuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
const lista = (nomes: string[]) => (nomes.length <= 1 ? (nomes[0] ?? "") : `${nomes.slice(0, -1).join(", ")} e ${nomes.at(-1)}`);
const linkDo = (c: { id: string; nome: string }): Link => ({ rotulo: c.nome, href: `/clientes/${c.id}` });

/** A resposta pronta, escrita pelo código a partir dos números. */
export function responderPergunta(consulta: Consulta, d: DadosDaResposta): Resposta {
  const p = d.painel;
  const quando = QUANDO[d.tipoDoPeriodo];
  const de = d.consultor ? ` de ${d.consultor}` : "";
  const noTime = d.papel === "gestor" && !d.consultor;

  switch (consulta) {
    case "vendas":
      return { texto: `${maiuscula(quando)}${d.consultor ? `, ${d.consultor}` : ""}: ${plural(p.vendas, "venda", "vendas")}, de ${plural(p.vendas + p.perdidos, "cliente decidido", "clientes decididos")}.`, links: [] };
    case "ranking": {
      if (!noTime) return { texto: `O ranking é do painel do gestor. ${d.papel === "consultor" ? "Os seus números" : `Os números${de}`} ${quando}: ${plural(p.vendas, "venda", "vendas")}, conversão de ${p.conversao ?? 0}%.`, links: [] };
      const linhas = [...p.porConsultor].sort((a, b) => b.vendas - a.vendas || (b.conversao ?? 0) - (a.conversao ?? 0));
      if (!linhas.length || linhas[0]!.vendas === 0) return { texto: `Ninguém fechou venda ${quando} ainda.`, links: [{ rotulo: "Abrir o painel", href: "/time" }] };
      const texto = [`Quem mais vendeu ${quando}:`, ...linhas.map((l, i) => `${i + 1}º ${l.nome}: ${plural(l.vendas, "venda", "vendas")}${l.conversao !== null ? `, ${l.conversao}% de conversão` : ""}`)].join("\n");
      return { texto, links: [{ rotulo: "Abrir o painel", href: "/time" }] };
    }
    case "leads":
      return { texto: `${maiuscula(quando)} chegaram ${plural(p.leads, "lead novo", "leads novos")}${d.consultor ? ` para ${d.consultor}` : ""}.`, links: [] };
    case "propostas":
      return { texto: `${plural(p.propostas, "proposta enviada", "propostas enviadas")} ${quando}${de}.`, links: [] };
    case "perdidos": {
      if (p.perdidos === 0) return { texto: `Nenhum cliente perdido ${quando}${de}. 🙌`, links: [] };
      const motivos = p.motivosDePerda.slice(0, 3).map((m) => `${motivoDaPerda(m.motivo)} (${m.total})`);
      return { texto: `${plural(p.perdidos, "cliente perdido", "clientes perdidos")} ${quando}${de}. Mais comuns: ${lista(motivos)}.`, links: [{ rotulo: "Ver no painel", href: "/time" }] };
    }
    case "perdidos_quentes":
    case "perdidos_frios": {
      const temperatura = consulta === "perdidos_quentes" ? "quente" : "frio";
      const porId = new Map(d.clientes.map((c) => [c.id, c]));
      const perdas = d.perdas.filter((x) => dentroDoPeriodo(diaEmSaoPaulo(x.em), d.periodo) && porId.has(x.clienteId));
      const desses = perdas.filter((x) => porId.get(x.clienteId)!.temperatura === temperatura);
      if (!perdas.length) return { texto: `Nenhum cliente perdido ${quando}${de}.`, links: [] };
      const parte = Math.round((desses.length / perdas.length) * 100);
      const nomes = desses.slice(0, 5).map((x) => porId.get(x.clienteId)!);
      const texto =
        desses.length === 0
          ? `Nenhum cliente ${temperatura} foi perdido ${quando}${de}. Das ${plural(perdas.length, "perda", "perdas")}, nenhuma era ${temperatura}.`
          : `${plural(desses.length, `cliente ${temperatura} perdido`, `clientes ${temperatura}s perdidos`)} ${quando}${de}: ${parte}% das ${plural(perdas.length, "perda", "perdas")}.${temperatura === "quente" ? " Quente perdido costuma ser retorno que atrasou: vale olhar o que aconteceu." : ""}`;
      return { texto, links: nomes.map(linkDo) };
    }
    case "conversao":
      return { texto: p.conversao === null ? `Ainda não há cliente decidido ${quando}${de}.` : `Conversão ${quando}${de}: ${p.conversao}% (${p.vendas} de ${p.vendas + p.perdidos} decididos).`, links: [] };
    case "meta":
      return {
        texto: p.meta ? `Meta${de} do mês: ${p.vendas} de ${p.meta.alvo} vendas, ${p.meta.atingimento}%.${p.meta.atingimento >= 100 ? " Meta batida! 🎉" : ""}` : `Não há meta de vendas definida${de} para este mês.`,
        links: d.papel === "gestor" ? [{ rotulo: "Definir metas no painel", href: "/time" }] : [{ rotulo: "Meu desempenho", href: "/desempenho" }],
      };
    case "previsao":
      return { texto: `Previsão do mês${de}: cerca de ${plural(p.previsao, "venda", "vendas")}. É estimativa: as vendas feitas mais cada cliente ativo pela chance da etapa.`, links: [] };
    case "tempo_resposta":
      return {
        texto: p.primeiraRespostaMinutos === null ? `Ainda não há leads respondidos ${quando}${de}.` : `Até a primeira resposta${de}, ${quando}: mediana de ${p.primeiraRespostaMinutos} min, em ${plural(p.respondidos, "lead", "leads")}.`,
        links: [],
      };
    case "objecoes":
      return {
        texto: p.objecoes.length ? `O que mais aparece nas fichas${de}: ${lista(p.objecoes.slice(0, 3).map((o) => `"${o.objecao}" (${o.total})`))}.` : `Nenhuma objeção anotada nas fichas${de}.`,
        links: [],
      };
    case "atrasados": {
      const atrasados = d.clientes.filter((c) => estaAtiva(c.etapa) && c.proximoContatoEm !== null && c.proximoContatoEm < d.hoje);
      if (!atrasados.length) return { texto: `Nenhum retorno atrasado${de}. 👏`, links: [] };
      return { texto: `${plural(atrasados.length, "retorno atrasado", "retornos atrasados")}${de}:`, links: atrasados.slice(0, 6).map(linkDo) };
    }
    case "esfriando": {
      const frios = d.clientes.filter((c) => estaEsfriando(c, d.hoje)).sort((a, b) => diasSemConversa(b, d.hoje) - diasSemConversa(a, d.hoje));
      if (!frios.length) return { texto: `Ninguém esfriando${de}. 👏`, links: [] };
      const quentes = frios.filter((c) => c.temperatura === "quente").length;
      return { texto: `${plural(frios.length, "cliente esfriando", "clientes esfriando")}${de}${quentes ? `, ${quentes} quente${quentes > 1 ? "s" : ""}` : ""}. Os mais parados:`, links: frios.slice(0, 6).map(linkDo) };
    }
    case "carteira": {
      const ativos = d.clientes.filter((c) => estaAtiva(c.etapa));
      const porEtapa = p.funil.filter((f) => f.total > 0).map((f) => `${ROTULO_ETAPA[f.etapa as Etapa].toLowerCase()} ${f.total}`);
      return { texto: `${plural(ativos.length, "cliente ativo", "clientes ativos")}${de}: ${lista(porEtapa)}.`, links: [{ rotulo: "Abrir o funil", href: "/funil" }] };
    }
    default:
      return ajuda(d.papel);
  }
}

export function ajuda(papel: "gestor" | "consultor"): Resposta {
  const exemplos =
    papel === "gestor"
      ? ["Quem vendeu mais este mês?", "Quantas vendas tivemos na semana?", "Quentes perdidos este mês", "Quem está esfriando?"]
      : ["Meus atrasados", "Como está a Fernanda Costa?", "Liguei pro Roberto, ele fecha sexta", "Cadastrar Ana Souza, Onix 2020, Santos"];
  return {
    texto: `Posso responder sobre vendas, leads, perdas, metas e clientes, e anotar o que você me contar sobre um cliente. Por exemplo:\n${exemplos.map((e) => `• ${e}`).join("\n")}`,
    links: [],
  };
}

/** Como está um cliente: etapa, temperatura, próximo passo e resumo. */
export function resumoDoCliente(c: { id: string; nome: string; etapa: Etapa; temperatura: string; proximoPasso: string | null; proximoContatoEm: Dia | null; resumo: string | null; motivoPerda?: string | null }): Resposta {
  const partes = [`${c.nome}: ${ROTULO_ETAPA[c.etapa].toLowerCase()}, ${c.temperatura}.`];
  if (c.etapa === "perdido" && c.motivoPerda) partes.push(`Motivo da perda: ${c.motivoPerda}.`);
  if (c.resumo) partes.push(c.resumo);
  if (c.proximoPasso) partes.push(`Próximo passo: ${c.proximoPasso}${c.proximoContatoEm ? ` (${c.proximoContatoEm.split("-").reverse().slice(0, 2).join("/")})` : ""}.`);
  return { texto: partes.join("\n"), links: [linkDo(c)] };
}
