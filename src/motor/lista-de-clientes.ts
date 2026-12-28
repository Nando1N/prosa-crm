import { contarDias, type Dia, diaEmSaoPaulo, diasEntre, eDiaValido } from "./datas";
import type { ClienteDoDia } from "./esfriando";
import { ETAPAS, type Etapa, ROTULO_ETAPA, ROTULO_TEMPERATURA, TEMPERATURAS, type Temperatura } from "./funil";
import type { Marcador } from "./marcadores";
import { formatarTelefone } from "./telefone";

/**
 * RN-34: a lista de clientes. Aqui moram o que se pode pedir, o endereço de cada pedido e como
 * a lista se lê. Quem filtra, ordena e conta é o banco, na função `lista_de_clientes`.
 */

export const SITUACOES = ["ativos", "atrasados", "hoje", "esfriando", "sem_data"] as const;
export type Situacao = (typeof SITUACOES)[number];
export const ROTULO_SITUACAO: Record<Situacao, string> = {
  ativos: "Em andamento",
  atrasados: "Retorno atrasado",
  hoje: "Retorno hoje",
  esfriando: "Esfriando",
  sem_data: "Sem próximo contato",
};

export const ORDENS = ["recentes", "contato", "conversa", "parados", "temperatura", "etapa", "novos", "antigos", "nome", "nome_za"] as const;
export type Ordem = (typeof ORDENS)[number];
export const ROTULO_ORDEM: Record<Ordem, string> = {
  recentes: "Mexidos há pouco",
  contato: "Próximo contato",
  conversa: "Último contato",
  parados: "Mais tempo parados",
  temperatura: "Mais quentes",
  etapa: "Etapa do funil",
  novos: "Cadastro mais novo",
  antigos: "Cadastro mais antigo",
  nome: "Nome, de A a Z",
  nome_za: "Nome, de Z a A",
};

export const TAMANHOS_DE_PAGINA = [25, 50, 100] as const;
export const POR_PAGINA = TAMANHOS_DE_PAGINA[0];
/** Dias sem conversa que o filtro oferece. */
export const DIAS_PARADOS = [3, 7, 15, 30] as const;

export type FiltrosDaLista = {
  q: string;
  etapa: Etapa | "";
  temperatura: Temperatura | "";
  situacao: Situacao | "";
  consultor: string;
  /** O id de um marcador (RN-41). */
  marcador: string;
  cidade: string;
  modelo: string;
  /** Cadastrados a partir deste dia, e até este outro. */
  desde: Dia | "";
  ate: Dia | "";
  /** Sem conversa há este número de dias ou mais. Zero é sem filtro. */
  parados: number;
  ordem: Ordem;
  pagina: number;
  por: number;
};

/** O cliente como o quadro do funil usa. */
export type ClienteDaLista = ClienteDoDia & {
  consultorId: string;
  telefone: string | null;
  cidade: string | null;
  veiculo: string;
  objecoes: string[];
  atualizadoEm: string;
};

/** Uma linha da lista, como o banco devolve. */
export type LinhaDaLista = {
  id: string;
  nome: string;
  telefone: string | null;
  cidade: string | null;
  uf: string | null;
  marca: string | null;
  modelo: string | null;
  ano: number | null;
  etapa: Etapa;
  temperatura: Temperatura;
  consultorId: string;
  proximoPasso: string | null;
  proximoContatoEm: Dia | null;
  /** "14:30", quando o retorno tem hora. */
  proximoContatoHora: string | null;
  placa: string | null;
  marcadores: Marcador[];
  ultimaConversaEm: string | null;
  criadoEm: string;
  esfriando: boolean;
};

export type Indicadores = Record<"total" | "novosNoMes" | "quentes" | "frios" | "semData" | "hoje" | "atrasados" | "negociando", number>;
export type ContagemDosFiltros = Record<"etapa" | "temperatura" | "situacao" | "consultor", Record<string, number>>;

export type RespostaDaLista = {
  total: number;
  pagina: number;
  clientes: LinhaDaLista[];
  /** Os números do topo: a carteira inteira de quem pede, sem os filtros. */
  indicadores: Indicadores;
  /** Quantos clientes cada opção traria se fosse escolhida agora, com os outros filtros valendo. */
  contagem: ContagemDosFiltros;
  cidades: Record<string, number>;
  modelos: Record<string, number>;
  /** Quantos clientes da carteira levam cada marcador, pelo id. */
  marcadores: Record<string, number>;
};

/** Lê os filtros do endereço. O que não existe vira "sem filtro". */
export function lerFiltros(parametros: Record<string, string | string[] | undefined>): FiltrosDaLista {
  const texto = (nome: string) => (typeof parametros[nome] === "string" ? parametros[nome].trim() : "");
  const um = <T extends string>(nome: string, opcoes: readonly T[]) => opcoes.find((o) => o === texto(nome)) ?? "";
  const numero = (nome: string, opcoes: readonly number[]) => opcoes.find((o) => String(o) === texto(nome));
  const dia = (nome: string) => (eDiaValido(texto(nome)) ? texto(nome) : "");
  const pagina = Number(texto("pagina"));
  return {
    q: texto("q").slice(0, 60),
    etapa: um("etapa", ETAPAS),
    temperatura: um("temperatura", TEMPERATURAS),
    situacao: um("situacao", SITUACOES),
    consultor: texto("consultor").slice(0, 36),
    marcador: texto("marcador").slice(0, 36),
    cidade: texto("cidade").slice(0, 80),
    modelo: texto("modelo").slice(0, 80),
    desde: dia("desde"),
    ate: dia("ate"),
    parados: numero("parados", DIAS_PARADOS) ?? 0,
    ordem: um("ordem", ORDENS) || "recentes",
    pagina: Number.isInteger(pagina) && pagina > 0 ? Math.min(pagina, 100_000) : 1,
    por: numero("por", TAMANHOS_DE_PAGINA) ?? POR_PAGINA,
  };
}

/** Para comparar textos sem ligar para acento nem maiúscula. */
export const semAcento = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Os dígitos de uma busca por telefone: 4 ou mais, e sem letra nenhuma. Senão, vazio. */
export function digitosDoTelefone(q: string): string {
  const digitos = q.replace(/\D/g, "");
  return digitos.length >= 4 && !/\p{L}/u.test(q) ? digitos : "";
}

/** O endereço destes filtros. O que está no padrão não aparece. */
export function enderecoDaLista(f: Partial<FiltrosDaLista>, caminho = "/clientes"): string {
  const p = new URLSearchParams();
  for (const nome of ["q", "etapa", "temperatura", "situacao", "consultor", "marcador", "cidade", "modelo", "desde", "ate"] as const) if (f[nome]) p.set(nome, f[nome]);
  if (f.parados) p.set("parados", String(f.parados));
  if (f.ordem && f.ordem !== "recentes") p.set("ordem", f.ordem);
  if (f.por && f.por !== POR_PAGINA) p.set("por", String(f.por));
  if (f.pagina && f.pagina > 1) p.set("pagina", String(f.pagina));
  return p.size ? `${caminho}?${p}` : caminho;
}

/** Os filtros da gaveta "Mais filtros" que estão valendo, com o que dizer e o que tirar. */
export function filtrosAvancados(f: FiltrosDaLista): { rotulo: string; tirar: Partial<FiltrosDaLista> }[] {
  const dia = (d: Dia) => d.split("-").reverse().join("/");
  const lista: { rotulo: string; tirar: Partial<FiltrosDaLista> }[] = [];
  if (f.cidade) lista.push({ rotulo: f.cidade, tirar: { cidade: "" } });
  if (f.modelo) lista.push({ rotulo: f.modelo, tirar: { modelo: "" } });
  if (f.desde || f.ate) {
    const periodo = f.desde && f.ate ? `de ${dia(f.desde)} a ${dia(f.ate)}` : f.desde ? `desde ${dia(f.desde)}` : `até ${dia(f.ate)}`;
    lista.push({ rotulo: `Cadastro ${periodo}`, tirar: { desde: "", ate: "" } });
  }
  if (f.parados) lista.push({ rotulo: `Parado há ${contarDias(f.parados)} ou mais`, tirar: { parados: 0 } });
  return lista;
}

type CartaoDeIndicador = { id: keyof Indicadores; rotulo: string; filtro: Pick<FiltrosDaLista, "etapa" | "temperatura" | "situacao"> };
const semFiltro = { etapa: "", temperatura: "", situacao: "" } as const;

/** Os números do topo. Cada um é um atalho: tocar filtra a lista por ele. */
export const INDICADORES: CartaoDeIndicador[] = [
  { id: "total", rotulo: "Na carteira", filtro: semFiltro },
  { id: "hoje", rotulo: "Para falar hoje", filtro: { ...semFiltro, situacao: "hoje" } },
  { id: "semData", rotulo: "Sem próximo contato", filtro: { ...semFiltro, situacao: "sem_data" } },
  { id: "quentes", rotulo: "Quentes em andamento", filtro: { ...semFiltro, temperatura: "quente", situacao: "ativos" } },
  { id: "negociando", rotulo: "Negociando", filtro: { ...semFiltro, etapa: "negociando" } },
  { id: "frios", rotulo: "Frios em andamento", filtro: { ...semFiltro, temperatura: "frio", situacao: "ativos" } },
];

const nenhumOutro = (f: FiltrosDaLista) => !f.q && !f.consultor && !f.marcador && filtrosAvancados(f).length === 0;

/** O número do topo que a lista está mostrando agora. */
export const indicadorAceso = (f: FiltrosDaLista) =>
  nenhumOutro(f) ? INDICADORES.find(({ filtro }) => filtro.etapa === f.etapa && filtro.temperatura === f.temperatura && filtro.situacao === f.situacao)?.id : undefined;

export const temFiltro = (f: FiltrosDaLista) => !nenhumOutro(f) || f.etapa !== "" || f.temperatura !== "" || f.situacao !== "";

/** "1–25 de 102". */
export function faixaDaPagina(pagina: number, por: number, total: number): string {
  if (total === 0) return "0 de 0";
  return `${(pagina - 1) * por + 1}–${Math.min(pagina * por, total)} de ${total}`;
}

/** "Onix 2019". */
export const veiculoDaLinha = (c: Pick<LinhaDaLista, "marca" | "modelo" | "ano">) => [c.marca, c.modelo, c.ano].filter(Boolean).join(" ");

/** "Hoje", "Ontem", "Há 5 dias". */
export function dizerPassado(instante: string, hoje: Dia): string {
  const dias = diasEntre(diaEmSaoPaulo(instante), hoje);
  return dias <= 0 ? "Hoje" : dias === 1 ? "Ontem" : `Há ${contarDias(dias)}`;
}

/** O retorno combinado, em palavras: a cor nunca diz sozinha. */
export function dizerRetorno(dia: Dia, hoje: Dia): { texto: string; tom: "atrasado" | "hoje" | "futuro" } {
  const dias = diasEntre(hoje, dia);
  if (dias < 0) return { texto: `Atrasado há ${contarDias(-dias)}`, tom: "atrasado" };
  if (dias === 0) return { texto: "Hoje", tom: "hoje" };
  if (dias === 1) return { texto: "Amanhã", tom: "futuro" };
  return { texto: dias < 7 ? `Em ${contarDias(dias)}` : dia.split("-").reverse().join("/"), tom: "futuro" };
}

/** Uma célula de planilha. Texto que começa como fórmula ganha um apóstrofo: a planilha não o executa. */
function celula(valor: string | number | null): string {
  const texto = String(valor ?? "");
  const seguro = /^[=+\-@\t\r]/.test(texto) ? `'${texto}` : texto;
  return /[";\n\r]/.test(seguro) ? `"${seguro.replace(/"/g, '""')}"` : seguro;
}

/** A lista em CSV para o Excel em português: ponto e vírgula, e a marca que preserva os acentos. */
export function csvDeClientes(clientes: LinhaDaLista[], consultores: Map<string, string>): string {
  const dia = (d: string | null) => (d ? d.split("-").reverse().join("/") : "");
  const instante = (i: string | null) => (i ? dia(diaEmSaoPaulo(i)) : "");
  const linhas = clientes.map((c) => [
    c.nome,
    c.telefone && formatarTelefone(c.telefone),
    c.cidade,
    c.uf,
    c.marca,
    c.modelo,
    c.ano,
    c.placa,
    c.marcadores.map((m) => m.nome).join(", "),
    ROTULO_ETAPA[c.etapa],
    ROTULO_TEMPERATURA[c.temperatura],
    consultores.get(c.consultorId) ?? "",
    c.proximoPasso,
    dia(c.proximoContatoEm),
    c.proximoContatoHora,
    instante(c.ultimaConversaEm),
    instante(c.criadoEm),
  ]);
  const titulo = ["Nome", "WhatsApp", "Cidade", "UF", "Marca", "Modelo", "Ano", "Placa", "Marcadores", "Etapa", "Temperatura", "Consultor", "Próximo passo", "Próximo contato", "Hora", "Último contato", "Cadastro"];
  return `\uFEFF${[titulo, ...linhas].map((l) => l.map(celula).join(";")).join("\r\n")}\r\n`;
}
