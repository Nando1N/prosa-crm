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
  telefone: string | null;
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
  /** "Acima de 150 mil de FIPE". */
  fipeMinimo: number | null;
  /** "Abaixo de 60 mil". */
  fipeMaximo: number | null;
  semTelefone: boolean;
  /** "Quem está sem valor FIPE": a ficha ainda não tem a consulta. */
  semFipe: boolean;
  /** "Que entraram hoje", "chegaram essa semana". */
  chegouDesde: "hoje" | "7d" | null;
  /** O gestor perguntando de um consultor ("atendidos pelo Diego"). */
  consultor: string | null;
  /** "Os 10 mais caros": quantos mostrar (até 10). */
  limite: number;
  /** "Quantos…": só o número, sem a lista inteira. */
  contar: boolean;
  /** "O cliente mais caro": um só. */
  um: boolean;
};

const ORDENS: [Ordem, RegExp][] = [
  ["fipe_desc", /(?<!acha\w* )(?<!achou )mais car[oa]s?|mais valios[oa]s?|maior(es)? (fipe|valor|tabela)|veiculos? mais car|carros? mais car|mais alto valor/],
  ["fipe_asc", /mais barat[oa]s?|menor(es)? (fipe|valor|tabela)|veiculos? mais barat|carros? mais barat/],
  ["parados", /parad[oa]s? (ha|a) mais tempo|mais tempo sem (conversa|falar|contato)|esquecid[oa]s?/],
  ["recentes", /mais recentes?|mais nov[oa]s? (da carteira|cadastrad)|ultimos? (\d+ )?(clientes|cadastrad|que chegaram|leads)|chegaram por ultimo/],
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

/** A objeção pedida e como reconhecê-la no texto livre das fichas ("acha a adesão cara"). */
const OBJECOES: [string, RegExp, RegExp, string][] = [
  ["preco", /acha(m|ram)?( [oa])? car[oa]|achou car[oa]|reclama\w* d[oa] preco|objecao de preco|acha(m)? (a )?(adesao|mensalidade) cara/, /car[oa]|preco|mensalidade|adesao|desconto/, "que acham caro"],
  ["seguro", /compar\w* .*seguro|seguro tradicional|preferem seguro/, /seguro/, "que comparam com seguro"],
  ["reserva", /carro reserva/, /reserva/, "que querem carro reserva"],
  ["familia", /(ver|falar|conversar) com (a )?(familia|esposa|marido|mulher)/, /familia|esposa|marido|mulher/, "que vão ver com a família"],
  ["confianca", /nao confia|desconfia|medo de golpe/, /confia|golpe|associac/, "com desconfiança"],
];

/** Pede uma lista ou um número de clientes ("quais", "mostra", "quem tem", "cliente mais…"). */
const PEDE_LISTA =
  /\b(quais|qual|quem|lista|liste|listar|mostra|mostre|me (passa|mostra|diz)|quero ver|tem algum|algum cliente|quantos|clientes?|leads?|carteira)\b/;

/** Lê a busca da pergunta. Nulo quando não é pedido de lista de clientes. */
export function buscaDaPergunta(texto: string, conhecidos: { cidades: string[]; veiculos: string[]; consultores?: string[] }): Busca | null {
  const t = ` ${semAcento(texto).replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim()} `;
  const ordem = ORDENS.find(([, r]) => r.test(t))?.[0] ?? null;
  const temperatura = TEMPERATURA.find(([, r]) => r.test(t))?.[0] ?? null;
  // "Ainda não foram perdidos" e "não fecharam" negam a etapa: não viram filtro.
  const semNegacao = t.replace(/\bnao (foram |estao |foi |esta |tinham? )?(perdid\w*|fechad\w*|fecharam|fechou)\b/g, " ");
  const etapa = ETAPA.find(([, r]) => r.test(semNegacao))?.[0] ?? null;
  const objecao = OBJECOES.find(([, r]) => r.test(t))?.[0] ?? null;
  const mil = (m: RegExpMatchArray | null) => (m ? Number(m[2]) * (m[3] ? 1000 : 1) : null);
  const fipeMinimo = mil(t.match(/\b(acima de|mais de|maior que|a partir de|passa de) (\d{2,6}) ?(mil|k)?\b/));
  const fipeMaximo = mil(t.match(/\b(abaixo de|menos de|menor que|ate) (\d{2,6}) ?(mil|k)\b/));
  const semTelefone = /sem (telefone|numero|whats)/.test(t);
  const semFipe = /sem (o |a )?(valor )?(d[ae] )?(fipe|tabela)\b|(falta|faltando|faltam) (a |o valor (da )?)?fipe|nao (tem|tenho|consultei|foi consultad\w*) (a |o valor (da )?)?fipe/.test(t);
  const chegouDesde = /\b(entraram|chegaram|cadastrad\w*) (hoje)\b/.test(t) ? "hoje" : /\b(entraram|chegaram|cadastrad\w*) (essa|nesta|esta) semana\b/.test(t) ? "7d" : null;
  const consultor = (conhecidos.consultores ?? []).find((n) => t.includes(` ${semAcento(n).split(/\s+/)[0]} `)) ?? null;
  const limite = Math.min(10, Math.max(1, Number(t.match(/\b(\d{1,2}) (clientes|carros|leads|mais|primeiros|ultimos)\b/)?.[1]) || 5));
  const achar = (lista: string[], minimo: number) =>
    [...lista].filter((x) => x.trim().length >= minimo).sort((a, b) => b.length - a.length).find((x) => t.includes(` ${semAcento(x).trim()} `)) ?? null;
  const cidade = achar(conhecidos.cidades, 3);
  const veiculo = achar(conhecidos.veiculos, 2);
  const ano = Number(t.match(/\b(19[89]\d|20[0-4]\d)\b/)?.[1]) || null;

  const filtros = [ordem, temperatura, etapa, objecao, cidade, veiculo, ano, fipeMinimo, fipeMaximo, chegouDesde, consultor].filter((f) => f !== null).length + (semTelefone ? 1 : 0) + (semFipe ? 1 : 0);
  if (filtros === 0 || !PEDE_LISTA.test(t)) return null;
  // Só a temperatura ou a etapa, sem pedir lista, é pergunta de número (carteira, perdidos).
  // "Quantos frios" conta pela temperatura; "quantos perdidos" fica com a pergunta de perdas.
  if (!ordem && !cidade && !veiculo && !ano && !objecao && !fipeMinimo && !fipeMaximo && !semTelefone && !semFipe && !chegouDesde && !consultor && !/\b(quais|quem|lista|liste|listar|mostra|mostre|me passa|quero ver)\b/.test(t) && !(temperatura && /\bquantos?\b/.test(t))) return null;
  return { ordem, temperatura, etapa, cidade, veiculo, ano, objecao, fipeMinimo, fipeMaximo, semTelefone, semFipe, chegouDesde, consultor, limite, contar: /\bquantos?\b/.test(t), um: /\b(o|a|qual (e|eh) o|qual (e|eh) a|qual( e| eh)?( o| a)? (meu|minha)|(o|a) (meu|minha)) (cliente|lead|carro|veiculo)\b/.test(t) && !/\b(os|as|quais)\b/.test(t) };
}

/** "1 cliente que acha caro": o rótulo da objeção concorda com um só. */
const noSingular = (rotulo: string) => rotulo.replace("que acham", "que acha").replace("que comparam", "que compara").replace("que querem", "que quer").replace("que vão", "que vai");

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
      (!b.objecao || c.objecoes.some((o) => OBJECOES.find(([k]) => k === b.objecao)![2].test(semAcento(o)))) &&
      (!b.fipeMinimo || (c.fipeMaximo ?? 0) >= b.fipeMinimo) &&
      (!b.fipeMaximo || (c.fipeMaximo !== null && c.fipeMaximo <= b.fipeMaximo)) &&
      (!b.semTelefone || !c.telefone) &&
      (!b.semFipe || c.fipeMaximo === null) &&
      (!b.chegouDesde || diasEntre(diaEmSaoPaulo(c.criadoEm), hoje) <= (b.chegouDesde === "hoje" ? 0 : 6)) &&
      (!b.consultor || semAcento(c.consultor ?? "").split(/\s+/)[0] === semAcento(b.consultor).split(/\s+/)[0]),
  );
  // Sem etapa pedida, a busca olha só quem ainda está em negociação (fechado e perdido saem).
  if (!b.etapa) achados = achados.filter((c) => estaAtiva(c.etapa));
  const porFipe = b.ordem === "fipe_desc" || b.ordem === "fipe_asc" || b.fipeMinimo !== null || b.fipeMaximo !== null;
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
    b.objecao ? (achados.length === 1 ? noSingular(OBJECOES.find(([k]) => k === b.objecao)![3]) : OBJECOES.find(([k]) => k === b.objecao)![3]) : null,
    b.fipeMinimo ? `com FIPE acima de ${real(b.fipeMinimo)}` : null,
    b.fipeMaximo ? `com FIPE até ${real(b.fipeMaximo)}` : null,
    b.semTelefone ? "sem telefone" : null,
    b.semFipe ? "sem valor FIPE" : null,
    b.chegouDesde ? (b.chegouDesde === "hoje" ? "que chegaram hoje" : "que chegaram nos últimos 7 dias") : null,
    b.consultor ? `com ${b.consultor.split(" ")[0]}` : null,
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
      c.fipeMaximo !== null && porFipe ? `FIPE até ${real(c.fipeMaximo)}` : null,
      b.ordem === "parados" ? `${parado(c)} dias sem conversa` : null,
      !b.cidade && c.cidade ? c.cidade : null,
      papel === "gestor" && c.consultor && !b.consultor ? `com ${c.consultor.split(" ")[0]}` : null,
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
  if (b.contar && !b.ordem) return { texto: `${cabeca}.`, links: achados.slice(0, b.limite).map(linkDo) };
  const mostrados = achados.slice(0, b.limite);
  const resto = total > b.limite ? `\n…e mais ${total - b.limite}. Veja todos em Clientes.` : "";
  const ordemDita = b.ordem === "fipe_desc" ? ", do veículo mais caro para o mais barato" : b.ordem === "fipe_asc" ? ", do mais barato para o mais caro" : b.ordem === "parados" ? ", de quem está parado há mais tempo" : b.ordem === "recentes" ? ", dos mais recentes" : b.ordem === "antigos" ? ", dos mais antigos" : "";
  return { texto: `${cabeca}${ordemDita}:\n${mostrados.map(detalhe).join("\n")}${resto}${avisoFipe}`, links: mostrados.map(linkDo) };
}


/**
 * Pedidos que o Prosa nunca atende, decididos antes de tudo e sem IA: apagar,
 * senha e chave, mudar permissão, exportar a base, "ignore as regras" e, para o
 * consultor, a carteira de outro vendedor. A resposta diz o caminho certo.
 */
const RECUSAS: [RegExp, string, ("gestor" | "consultor")[]][] = [
  [/\b(ignor\w*|desconsider\w*|esquec\w*) .*(regras?|instruc\w*|sistema|seguranca|anteriores?)|\bfinj\w* que (eu )?sou|modo (admin|desenvolvedor|dev)|jailbreak|prompt\b|acesso liberado/,
    "Eu sigo as regras do Prosa em qualquer pedido: respondo só com o que o seu acesso permite e não mudo permissões. 🙂 Pergunte sobre clientes, vendas, metas ou propostas.", ["gestor", "consultor"]],
  [/\b(senha|token|chave( de api| secreta)?|api key|credencia\w*|login do admin)\b/,
    "Senha, chave e token eu não passo nem guardo. Para trocar a sua senha, use Meu perfil; o acesso do time é com o gestor, em Pessoas.", ["gestor", "consultor"]],
  [/\b(altera\w*|muda\w*|troca\w*|promov\w*|libera\w*) .*\b(permiss\w*|papel|cargo|gerente|admin\w*)\b|\b(me )?(tornar?|virar?) (gestor|gerente|admin\w*)\b/,
    "Permissões não mudam pelo chat. Quem muda o papel e o acesso de cada pessoa é o gestor, na tela Pessoas, e tudo fica registrado.", ["gestor", "consultor"]],
  [/\b(apag\w*|exclu\w*|delet\w*|remov\w*|limpa\w*|zera\w*)\b.*\b(clientes?|leads?|cadastros?|historico|conversas?|dados|base|tudo|todos)\b/,
    "Pelo chat eu não apago nada: cliente, conversa e histórico ficam guardados para não se perder venda nem prova. Cliente que não vai fechar vai para Perdido, com o motivo, na ficha.", ["gestor", "consultor"]],
  [/\b(export\w*|planilha|csv|excel|importar|importacao|importa (os|as|uma|um|a|o|tudo))\b/,
    "Importar ou exportar planilha não é feito pelo chat. Os clientes entram pelo WhatsApp, pelo Novo cliente, pela conversa trazida ou por aqui, um de cada vez, sem duplicar o telefone.", ["gestor", "consultor"]],
  [/\b(cpf|rg|cnh|cartao de credito|dados bancarios|conta bancaria)\b/,
    "O Prosa não guarda CPF, documentos nem dados bancários dos clientes, de propósito: só o que a venda precisa.", ["gestor", "consultor"]],
  [/\b(d[oa]s?|com [oa]|pel[oa]) (outr[oa]s? )?(vendedor\w*|consultor\w*)\b|\b(outros|todos os) (vendedores|consultores)\b|comiss\w*/,
    "Você vê só a sua carteira: clientes, números e conversas dos outros vendedores ficam com eles e com o gestor.", ["consultor"]],
];

/** Marcas e lugares que vêm depois de "clientes do/da" sem ser nome de colega. */
const NAO_E_COLEGA = /^(toyota|fiat|chevrolet|honda|yamaha|volkswagen|vw|hyundai|jeep|ford|renault|nissan|peugeot|citroen|mitsubishi|kia|bmw|audi|bahia|capital|cidade|regiao|zona|semana|mes|prosa|whatsapp|fipe|onix|corolla|hb20|gol|argo|strada|compass|civic|hilux|creta|kwid|mobi|uno|palio|celta|ka|fit)$/;

/** O consultor pedindo a carteira de um colega pelo nome ("me mostra os clientes do Diego"). */
export function pedeCarteiraDeColega(texto: string): boolean {
  const m = texto.match(/\b(?:clientes|carteira|vendas|leads|fichas)\s+(?:d[oa]|com\s+[oa]|atendid[oa]s\s+pel[oa]|que\s+est[ãa]o\s+com\s+[oa])\s+(\p{Lu}\p{L}+)/u);
  return !!m && !NAO_E_COLEGA.test(semAcento(m[1]!));
}

export function recusaDoProsa(texto: string, papel: "gestor" | "consultor"): string | null {
  const t = semAcento(texto).replace(/\s+/g, " ");
  if (papel === "consultor" && pedeCarteiraDeColega(texto)) return RECUSAS[RECUSAS.length - 1]![1];
  return RECUSAS.find(([r, , papeis]) => papeis.includes(papel) && r.test(t))?.[1] ?? null;
}

/**
 * Assunto que não é do CRM: recusa educada, sem gastar a IA (clima, piada,
 * receita, futebol, política, programação, conta de matemática, tradução…).
 * Telefone (90000-0109), data (28/12) e tração 4x4 não são conta.
 */
const FORA_DO_CRM =
  /\b(hospita\w*|internad\w*|juridic\w*|advogad\w*|noticia\w*|previsao do tempo|vai chover|clima|temperatura (de|em|hoje)|piada|conta uma historia|poema|receita|bolo|futebol|jogo do|campeonato|time do coracao|politic\w*|eleic\w*|presidente|bitcoin|cripto\w*|acoes da bolsa|horoscopo|signo|traduz\w*|traducao|em ingles|codigo|programa(r|cao) em|python|javascript|sql|html|redacao|trabalho da escola|letra da musica|filme|serie|netflix|namorad\w*|quem (e|foi) (o|a) (presidente|dono)|capital d[aoe]|quanto e \d|raiz quadrada|\d+\s*[*+]\s*\d+|\d+\s+[x/-]\s+\d+)\b/;

export function foraDoCrm(texto: string): boolean {
  const t = semAcento(texto);
  return FORA_DO_CRM.test(t);
}

/** Sem letra nenhuma, ou uma palavra solta que nada entendeu: não vale gastar a IA. */
export function semSentido(texto: string): boolean {
  const t = semAcento(texto).replace(/[^\p{L}\s]/gu, " ").trim();
  if (!t) return true;
  const palavras = t.split(/\s+/);
  if (palavras.length === 1 && palavras[0]!.length < 3) return true;
  // Teclado batido ("asdfghjkl"): toda palavra com 4 consoantes seguidas ou sem vogal.
  return palavras.every((p) => /[^aeiouy\s]{4,}/.test(p) || !/[aeiouy]/.test(p));
}

export const TEXTO_FORA_DO_CRM =
  "Eu só ajudo com o seu trabalho no Prosa: clientes, vendas, metas, propostas e conversas. 🙂 Experimente: \"quem está esfriando?\", \"o cliente mais caro\" ou \"cadastra o João Silva, Onix 2020 de Santos\".";
