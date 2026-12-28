import { type Dia, diaEmSaoPaulo, diasEntre } from "./datas";
import { estaAtiva, type Etapa, ROTULO_ETAPA, type Temperatura } from "./funil";
import type { Link, Resposta } from "./pergunta";
import { semAcento } from "./pergunta";

/**
 * RN-38: perguntas que pedem uma LISTA de clientes, com filtros ("o cliente mais
 * caro", "quentes de Santos", "quem tem Onix", "negociando há mais tempo").
 * Tudo decidido pelo código, sem IA, sobre os clientes que a RLS deixa ver.
 */

export type ClienteDaBusca = {
  id: string;
  nome: string;
  etapa: Etapa;
  temperatura: Temperatura;
  cidade: string | null;
  uf: string | null;
  veiculoMarca: string | null;
  veiculoModelo: string | null;
  veiculoAno: number | null;
  fipeMaximo: number | null;
  objecoes: string[];
  criadoEm: string;
  ultimaConversaEm: string | null;
  consultor: string | null;
};

export type Ordem = "fipe_desc" | "fipe_asc" | "recentes" | "antigos" | "parados";

export type Busca = {
  ordem: Ordem | null;
  temperatura: Temperatura | null;
  etapa: Etapa | null;
  cidade: string | null;
  veiculo: string | null;
  ano: number | null;
  objecao: string | null;
  /** "Quantos…": só o número, sem a lista inteira. */
  contar: boolean;
  /** "O cliente mais caro": um só. */
  um: boolean;
};

const ORDENS: [Ordem, RegExp][] = [
  ["fipe_desc", /mais car[oa]s?|mais valios[oa]s?|maior(es)? (fipe|valor|tabela)|veiculos? mais car|carros? mais car|mais alto valor/],
  ["fipe_asc", /mais barat[oa]s?|menor(es)? (fipe|valor|tabela)|veiculos? mais barat|carros? mais barat/],
  ["parados", /parad[oa]s? (ha|a) mais tempo|mais tempo sem (conversa|falar|contato)|esquecid[oa]s?/],
  ["recentes", /mais recentes?|mais nov[oa]s? (da carteira|cadastrad)|ultimos? (clientes|cadastrad|que chegaram|leads)|chegaram por ultimo/],
  ["antigos", /mais antig[oa]s?|primeiros? clientes|ha mais tempo na carteira/],
];

const TEMPERATURA: [Temperatura, RegExp][] = [
  ["quente", /\bquentes?\b/],
  ["morno", /\bmorn[oa]s?\b/],
  ["frio", /\bfri[oa]s?\b/],
];

const ETAPA: [Etapa, RegExp][] = [
  ["negociando", /\bnegocia(ndo|cao)\b/],
  ["cotacao_enviada", /cotac(ao|oes) enviad|com cotacao|mandei (a )?cotacao|esperando resposta da cotacao/],
  ["conversando", /\bconversando\b/],
  ["fechado", /\bfechad[oa]s\b|\bja fecharam\b|\bclientes que fecharam\b/],
  ["perdido", /\bperdid[oa]s\b/],
  ["novo", /\bnov[oa]s\b(?! cliente)|\bque acabaram de chegar\b/],
];

const OBJECOES: [string, RegExp][] = [
  ["preco", /acha(m|ram)? car[oa]|reclama(m|ram)? d[oa] preco|objecao de preco/],
  ["confianca", /nao confia|desconfia|medo de golpe/],
  ["concorrente", /concorrente|outra (empresa|protecao|associacao)|seguradora/],
];

/** Pede uma lista ou um número de clientes ("quais", "mostra", "quem tem", "cliente mais…"). */
const PEDE_LISTA =
  /\b(quais|qual|quem|lista|liste|listar|mostra|mostre|me (passa|mostra|diz)|quero ver|tem algum|algum cliente|quantos|clientes?|leads?|carteira)\b/;

/** Lê a busca da pergunta. Nulo quando não é pedido de lista de clientes. */
export function buscaDaPergunta(texto: string, conhecidos: { cidades: string[]; veiculos: string[] }): Busca | null {
  const t = ` ${semAcento(texto).replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim()} `;
  const ordem = ORDENS.find(([, r]) => r.test(t))?.[0] ?? null;
  const temperatura = TEMPERATURA.find(([, r]) => r.test(t))?.[0] ?? null;
  const etapa = ETAPA.find(([, r]) => r.test(t))?.[0] ?? null;
  const objecao = OBJECOES.find(([, r]) => r.test(t))?.[0] ?? null;
  const achar = (lista: string[], minimo: number) =>
    [...lista].filter((x) => x.trim().length >= minimo).sort((a, b) => b.length - a.length).find((x) => t.includes(` ${semAcento(x).trim()} `)) ?? null;
  const cidade = achar(conhecidos.cidades, 3);
  const veiculo = achar(conhecidos.veiculos, 2);
  const ano = Number(t.match(/\b(19[89]\d|20[0-4]\d)\b/)?.[1]) || null;

  const filtros = [ordem, temperatura, etapa, objecao, cidade, veiculo, ano].filter((f) => f !== null).length;
  if (filtros === 0 || !PEDE_LISTA.test(t)) return null;
  // Só a temperatura ou a etapa, sem pedir lista, é pergunta de número (carteira, perdidos).
  // "Quantos frios" conta pela temperatura; "quantos perdidos" fica com a pergunta de perdas.
  if (!ordem && !cidade && !veiculo && !ano && !objecao && !/\b(quais|quem|lista|liste|listar|mostra|mostre|me passa|quero ver)\b/.test(t) && !(temperatura && /\bquantos?\b/.test(t))) return null;
  return { ordem, temperatura, etapa, cidade, veiculo, ano, objecao, contar: /\bquantos?\b/.test(t), um: /\b(o|a|qual (e|eh) o|qual (e|eh) a) (cliente|lead|carro|veiculo)\b/.test(t) && !/\b(os|as|quais)\b/.test(t) };
}

const real = (n: number) => `R$ ${Math.round(n).toLocaleString("pt-BR")}`;
const linkDo = (c: { id: string; nome: string }): Link => ({ rotulo: c.nome, href: `/clientes/${c.id}` });

/** Aplica a busca e escreve a resposta. */
export function responderBusca(b: Busca, clientes: ClienteDaBusca[], papel: "gestor" | "consultor", hoje: Dia): Resposta {
  const parado = (c: ClienteDaBusca) => diasEntre(diaEmSaoPaulo(c.ultimaConversaEm ?? c.criadoEm), hoje);
  let achados = clientes.filter(
    (c) =>
      (!b.temperatura || c.temperatura === b.temperatura) &&
      (!b.etapa || c.etapa === b.etapa) &&
      (!b.cidade || semAcento(c.cidade ?? "") === semAcento(b.cidade)) &&
      (!b.veiculo || [c.veiculoModelo, c.veiculoMarca].some((v) => semAcento(v ?? "").trim() === semAcento(b.veiculo!).trim())) &&
      (!b.ano || c.veiculoAno === b.ano) &&
      (!b.objecao || c.objecoes.includes(b.objecao)),
  );
  // Sem etapa pedida, a busca olha só quem ainda está em negociação (fechado e perdido saem).
  if (!b.etapa) achados = achados.filter((c) => estaAtiva(c.etapa));
  const porFipe = b.ordem === "fipe_desc" || b.ordem === "fipe_asc";
  const semFipe = porFipe ? achados.filter((c) => c.fipeMaximo === null).length : 0;
  if (porFipe) achados = achados.filter((c) => c.fipeMaximo !== null);
  const avisoFipe = semFipe ? `\n(${semFipe} ${semFipe === 1 ? "cliente ainda não tem" : "clientes ainda não têm"} a FIPE consultada e ${semFipe === 1 ? "ficou" : "ficaram"} de fora: abra a ficha e toque em Consultar FIPE.)` : "";

  const ordenar: Record<Ordem, (a: ClienteDaBusca, z: ClienteDaBusca) => number> = {
    fipe_desc: (a, z) => (z.fipeMaximo ?? 0) - (a.fipeMaximo ?? 0),
    fipe_asc: (a, z) => (a.fipeMaximo ?? 0) - (z.fipeMaximo ?? 0),
    recentes: (a, z) => z.criadoEm.localeCompare(a.criadoEm),
    antigos: (a, z) => a.criadoEm.localeCompare(z.criadoEm),
    parados: (a, z) => parado(z) - parado(a),
  };
  achados.sort(b.ordem ? ordenar[b.ordem] : (a, z) => a.nome.localeCompare(z.nome, "pt-BR"));

  const descricao = [
    b.temperatura ? `${b.temperatura}s` : null,
    b.etapa ? `em "${ROTULO_ETAPA[b.etapa].toLowerCase()}"` : null,
    b.veiculo ? `com ${b.veiculo}` : null,
    b.ano ? `ano ${b.ano}` : null,
    b.cidade ? `de ${b.cidade}` : null,
    b.objecao === "preco" ? "que acham caro" : b.objecao === "confianca" ? "com desconfiança" : b.objecao === "concorrente" ? "comparando com outra empresa" : null,
  ]
    .filter(Boolean)
    .join(" ");
  const onde = papel === "consultor" ? "na sua carteira" : "no time";
  const ativos = b.etapa ? "" : " em negociação";

  if (!achados.length) {
    return { texto: `Não achei clientes${descricao ? ` ${descricao}` : ""}${ativos} ${onde}.${porFipe ? " Só entra quem já tem a FIPE consultada: abra a ficha e toque em Consultar FIPE." : ""}`, links: [{ rotulo: "Abrir Clientes", href: "/clientes" }] };
  }

  const detalhe = (c: ClienteDaBusca) => {
    const partes = [
      [c.veiculoModelo, c.veiculoAno].filter(Boolean).join(" ") || null,
      c.fipeMaximo !== null && b.ordem?.startsWith("fipe") ? `FIPE até ${real(c.fipeMaximo)}` : null,
      b.ordem === "parados" ? `${parado(c)} dias sem conversa` : null,
      !b.cidade && c.cidade ? c.cidade : null,
      papel === "gestor" && c.consultor ? `com ${c.consultor.split(" ")[0]}` : null,
    ].filter(Boolean);
    return `• ${c.nome}${partes.length ? `: ${partes.join(", ")}` : ""}`;
  };

  if (b.um) {
    const c = achados[0]!;
    const titulo = b.ordem === "fipe_desc" ? "O veículo mais caro" : b.ordem === "fipe_asc" ? "O veículo mais barato" : b.ordem === "parados" ? "Quem está parado há mais tempo" : b.ordem === "recentes" ? "O cliente mais recente" : b.ordem === "antigos" ? "O cliente mais antigo" : "Achei";
    return { texto: `${titulo} ${onde}${descricao ? ` (${descricao})` : ""}:\n${detalhe(c)}${avisoFipe}`, links: [linkDo(c)] };
  }

  const total = achados.length;
  const cabeca = `${total} ${total === 1 ? "cliente" : "clientes"}${descricao ? ` ${descricao}` : ""}${ativos} ${onde}`;
  if (b.contar && !b.ordem) return { texto: `${cabeca}.`, links: achados.slice(0, 5).map(linkDo) };
  const mostrados = achados.slice(0, 5);
  const resto = total > 5 ? `\n…e mais ${total - 5}.` : "";
  const ordemDita = b.ordem === "fipe_desc" ? ", do veículo mais caro para o mais barato" : b.ordem === "fipe_asc" ? ", do mais barato para o mais caro" : b.ordem === "parados" ? ", de quem está parado há mais tempo" : b.ordem === "recentes" ? ", dos mais recentes" : b.ordem === "antigos" ? ", dos mais antigos" : "";
  return { texto: `${cabeca}${ordemDita}:\n${mostrados.map(detalhe).join("\n")}${resto}${avisoFipe}`, links: mostrados.map(linkDo) };
}


/**
 * Assunto que não é do CRM: recusa educada, sem gastar a IA (clima, piada,
 * receita, futebol, política, programação, conta de matemática, tradução…).
 */
const FORA_DO_CRM =
  /\b(previsao do tempo|vai chover|clima|temperatura (de|em|hoje)|piada|conta uma historia|poema|receita|bolo|futebol|jogo do|campeonato|time do coracao|politic\w*|eleic\w*|presidente|bitcoin|cripto\w*|acoes da bolsa|horoscopo|signo|traduz\w*|traducao|em ingles|codigo|programa(r|cao) em|python|javascript|sql|html|redacao|trabalho da escola|letra da musica|filme|serie|netflix|namorad\w*|quem (e|foi) (o|a) (presidente|dono)|capital d[aoe]|quanto e \d|raiz quadrada|\d+\s*[x*+/-]\s*\d+)\b/;

export function foraDoCrm(texto: string): boolean {
  const t = semAcento(texto);
  return FORA_DO_CRM.test(t);
}

/** Sem letra nenhuma, ou uma palavra solta que nada entendeu: não vale gastar a IA. */
export function semSentido(texto: string): boolean {
  const t = semAcento(texto).replace(/[^\p{L}\s]/gu, " ").trim();
  if (!t) return true;
  const palavras = t.split(/\s+/);
  return palavras.length === 1 && palavras[0]!.length < 3;
}

export const TEXTO_FORA_DO_CRM =
  "Eu só ajudo com o seu trabalho no Prosa: clientes, vendas, metas, propostas e conversas. 🙂 Experimente: \"quem está esfriando?\", \"o cliente mais caro\" ou \"cadastra o João Silva, Onix 2020 de Santos\".";
