import type { Dia } from "./datas";
import { type ClienteDoDia, diasSemConversa, estaEsfriando } from "./esfriando";
import { ETAPAS, type Etapa, estaAtiva, TEMPERATURAS, type Temperatura } from "./funil";

/** RN-34: a lista de clientes: buscar, filtrar, ordenar e dividir em páginas. */

export const SITUACOES = ["atrasados", "hoje", "esfriando", "sem_data"] as const;
export type Situacao = (typeof SITUACOES)[number];
export const ROTULO_SITUACAO: Record<Situacao, string> = {
  atrasados: "Retorno atrasado",
  hoje: "Retorno hoje",
  esfriando: "Esfriando",
  sem_data: "Sem próximo contato",
};

export const ORDENS = ["recentes", "contato", "parados", "nome"] as const;
export type Ordem = (typeof ORDENS)[number];
export const ROTULO_ORDEM: Record<Ordem, string> = {
  recentes: "Mexidos há pouco",
  contato: "Próximo contato",
  parados: "Mais tempo parados",
  nome: "Nome",
};

export const POR_PAGINA = 25;

export type FiltrosDaLista = {
  q: string;
  etapa: Etapa | "";
  temperatura: Temperatura | "";
  situacao: Situacao | "";
  consultor: string;
  ordem: Ordem;
  pagina: number;
};

export type ClienteDaLista = ClienteDoDia & {
  consultorId: string;
  telefone: string | null;
  cidade: string | null;
  veiculo: string;
  objecoes: string[];
  atualizadoEm: string;
};

/** Lê os filtros do endereço. O que não existe vira "sem filtro". */
export function lerFiltros(parametros: Record<string, string | string[] | undefined>): FiltrosDaLista {
  const texto = (nome: string) => (typeof parametros[nome] === "string" ? parametros[nome].trim() : "");
  const um = <T extends string>(nome: string, opcoes: readonly T[]) => opcoes.find((o) => o === texto(nome)) ?? "";
  const pagina = Number(texto("pagina"));
  return {
    q: texto("q").slice(0, 60),
    etapa: um("etapa", ETAPAS),
    temperatura: um("temperatura", TEMPERATURAS),
    situacao: um("situacao", SITUACOES),
    consultor: texto("consultor").slice(0, 36),
    ordem: um("ordem", ORDENS) || "recentes",
    pagina: Number.isInteger(pagina) && pagina > 0 ? pagina : 1,
  };
}

/** Para comparar textos sem ligar para acento nem maiúscula. */
export const semAcento = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

/** Nome, cidade, veículo ou objeção, sem ligar para acento; ou 4 dígitos ou mais do telefone. */
function combina(c: ClienteDaLista, q: string): boolean {
  const termo = semAcento(q);
  if ([c.nome, c.cidade ?? "", c.veiculo, ...c.objecoes].some((t) => semAcento(t).includes(termo))) return true;
  const digitos = q.replace(/\D/g, "");
  return digitos.length >= 4 && !/\p{L}/u.test(q) && (c.telefone ?? "").replace(/\D/g, "").includes(digitos);
}

function naSituacao(c: ClienteDaLista, situacao: Situacao, hoje: Dia): boolean {
  if (!estaAtiva(c.etapa)) return false;
  switch (situacao) {
    case "atrasados":
      return c.proximoContatoEm !== null && c.proximoContatoEm < hoje;
    case "hoje":
      return c.proximoContatoEm === hoje;
    case "esfriando":
      return estaEsfriando(c, hoje);
    case "sem_data":
      return c.proximoContatoEm === null;
  }
}

function comparador(ordem: Ordem, hoje: Dia): (a: ClienteDaLista, b: ClienteDaLista) => number {
  const porNome = (a: ClienteDaLista, b: ClienteDaLista) => a.nome.localeCompare(b.nome, "pt-BR");
  switch (ordem) {
    case "nome":
      return porNome;
    case "contato": // sem data fica no fim
      return (a, b) => (a.proximoContatoEm ?? "9").localeCompare(b.proximoContatoEm ?? "9") || porNome(a, b);
    case "parados": // só os ativos esfriam; os decididos ficam no fim
      return (a, b) => Number(estaAtiva(b.etapa)) - Number(estaAtiva(a.etapa)) || diasSemConversa(b, hoje) - diasSemConversa(a, hoje) || porNome(a, b);
    case "recentes":
      return (a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm);
  }
}

function passa(c: ClienteDaLista, f: FiltrosDaLista, hoje: Dia): boolean {
  return (
    (!f.etapa || c.etapa === f.etapa) &&
    (!f.temperatura || c.temperatura === f.temperatura) &&
    (!f.consultor || c.consultorId === f.consultor) &&
    (!f.situacao || naSituacao(c, f.situacao, hoje)) &&
    (!f.q || combina(c, f.q))
  );
}

export type ContagemDosFiltros = Record<"etapa" | "temperatura" | "situacao" | "consultor", Record<string, number>>;

/** Quantos clientes cada opção traria se fosse escolhida agora, com os outros filtros valendo. */
export function contarFiltros(todos: ClienteDaLista[], f: FiltrosDaLista, hoje: Dia): ContagemDosFiltros {
  const contar = (nome: keyof ContagemDosFiltros, valores: (c: ClienteDaLista) => string[]) => {
    const total: Record<string, number> = {};
    for (const c of todos) if (passa(c, { ...f, [nome]: "" }, hoje)) for (const v of valores(c)) total[v] = (total[v] ?? 0) + 1;
    return total;
  };
  return {
    etapa: contar("etapa", (c) => [c.etapa]),
    temperatura: contar("temperatura", (c) => [c.temperatura]),
    situacao: contar("situacao", (c) => SITUACOES.filter((s) => naSituacao(c, s, hoje))),
    consultor: contar("consultor", (c) => [c.consultorId]),
  };
}

export type PaginaDeClientes<C> = { clientes: C[]; total: number; pagina: number; paginas: number };

export function listarClientes<C extends ClienteDaLista>(todos: C[], f: FiltrosDaLista, hoje: Dia): PaginaDeClientes<C> {
  const achados = todos.filter((c) => passa(c, f, hoje)).sort(comparador(f.ordem, hoje));
  const paginas = Math.max(1, Math.ceil(achados.length / POR_PAGINA));
  const pagina = Math.min(f.pagina, paginas);
  return { clientes: achados.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA), total: achados.length, pagina, paginas };
}

/** O endereço da lista com estes filtros. O que está no padrão não aparece. */
export function enderecoDaLista(f: Partial<FiltrosDaLista>): string {
  const p = new URLSearchParams();
  for (const nome of ["q", "etapa", "temperatura", "situacao", "consultor"] as const) if (f[nome]) p.set(nome, f[nome]);
  if (f.ordem && f.ordem !== "recentes") p.set("ordem", f.ordem);
  if (f.pagina && f.pagina > 1) p.set("pagina", String(f.pagina));
  return p.size ? `/clientes?${p}` : "/clientes";
}
