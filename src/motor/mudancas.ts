import { type Dia, diasEntre, eDiaValido } from "./datas";
import { ETAPAS, type Etapa, estaAtiva, MOTIVOS_PERDA, TEMPERATURAS } from "./funil";
import { normalizarTelefone } from "./telefone";

/**
 * Separa as mudanças que a IA sugeriu (RN-14, RN-15, RN-08, RN-12, RN-20):
 * o que entra sozinho, o que espera o toque do consultor e o que é descartado.
 *
 * Esta função não confia na IA: confere a prova, o campo, o valor e o
 * estado atual da ficha. O banco aplica o resultado.
 */

export const CAMPOS_DA_IA = [
  "nome",
  "telefone",
  "cidade",
  "uf",
  "veiculo_marca",
  "veiculo_modelo",
  "veiculo_ano",
  "etapa",
  "motivo_perda",
  "temperatura",
  "objecoes",
  "interesses",
  "proximo_passo",
  "proximo_contato_em",
] as const;
export type CampoDaIa = (typeof CAMPOS_DA_IA)[number];

export type Confianca = "alta" | "media" | "baixa";

export type SugestaoDaIa = {
  campo: string;
  valor: unknown;
  trecho: string;
  confianca: Confianca;
};

export type ValorDeCampo = string | number | string[] | null;

/** A ficha como está agora, só os campos que a IA pode tocar. */
export type FichaAtual = { [C in CampoDaIa]: ValorDeCampo } & { etapa: Etapa };

export type ContextoDaLeitura = {
  hoje: Dia;
  /** Quando o consultor mudou a temperatura à mão pela última vez (RN-12). */
  temperaturaManualEm: string | null;
  /** Instante da mensagem mais nova desta conversa. */
  conversaMaisNovaEm: string | null;
};

export type Decisao = "aplicar" | "pendente" | "descartar";

export type MudancaSeparada = {
  campo: string;
  valorAnterior: ValorDeCampo;
  valorNovo: ValorDeCampo;
  trecho: string;
  decisao: Decisao;
  /** Por que não entrou sozinha, em português para a tela. Vazio quando aplica. */
  motivo: string;
};

export const MOTIVO = {
  semProva: "Descartada: sem prova na conversa",
  campoProibido: "Descartada: a IA não pode mudar este campo",
  valorInvalido: "Descartada: valor que não faz sentido para este campo",
  semMudanca: "Descartada: a ficha já estava assim",
  repetida: "Descartada: sugestão repetida para o mesmo campo",
  manualMaisNova: "Descartada: você escolheu a temperatura à mão depois desta conversa",
  poucaCerteza: "A IA não teve certeza",
  conflito: "A ficha já tinha outro valor",
  telefone: "Telefone só muda com a sua confirmação",
  etapa: "Mudança de etapa espera a sua confirmação",
  fechar: "A IA nunca fecha uma venda sozinha",
  perder: "A IA nunca marca uma venda como perdida sozinha",
  reabrir: "Reabrir o cliente espera a sua confirmação",
  motivoPerda: "Motivo de perda espera a sua confirmação",
  temperaturaManual: "Você tinha escolhido a temperatura à mão",
  dataForaDoPrazo: "Data fora do esperado (de hoje até 60 dias)",
} as const;

const PRAZO_MAXIMO_DIAS = 60;
const CAMPOS_PREENCHE_SE_VAZIO = new Set<CampoDaIa>(["nome", "cidade", "uf", "veiculo_marca", "veiculo_modelo", "veiculo_ano"]);

/** Texto comparável: sem acentos de diferença de cópia, sem espaços repetidos, sem aspas. */
export function normalizarParaProva(texto: string): string {
  return texto
    .normalize("NFC")
    .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, "")
    .replace(/[“”"'‘’`]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

/** RN-14: o trecho precisa existir, literalmente, na conversa. */
export function trechoEstaNaConversa(trecho: string, conversa: string): boolean {
  const t = normalizarParaProva(trecho);
  if (t.length < 2) return false;
  return normalizarParaProva(conversa).includes(t);
}

function eCampoDaIa(campo: string): campo is CampoDaIa {
  return (CAMPOS_DA_IA as readonly string[]).includes(campo);
}

function textoCurto(valor: unknown, maximo: number): string | null {
  if (typeof valor !== "string") return null;
  const t = valor.replace(/\s+/g, " ").trim();
  return t && t.length <= maximo ? t : null;
}

/** Confere e normaliza o valor sugerido. Devolve undefined se for inválido. */
export function validarValor(campo: CampoDaIa, valor: unknown, hoje: Dia): ValorDeCampo | undefined {
  switch (campo) {
    case "nome":
    case "cidade":
    case "veiculo_marca":
    case "veiculo_modelo":
      return textoCurto(valor, 80) ?? undefined;
    case "proximo_passo":
      return textoCurto(valor, 160) ?? undefined;
    case "uf": {
      const uf = textoCurto(valor, 2)?.toUpperCase();
      return uf && /^[A-Z]{2}$/.test(uf) ? uf : undefined;
    }
    case "veiculo_ano": {
      const ano = typeof valor === "string" ? Number(valor.trim()) : valor;
      const maximo = Number(hoje.slice(0, 4)) + 1;
      return typeof ano === "number" && Number.isInteger(ano) && ano >= 1950 && ano <= maximo ? ano : undefined;
    }
    case "telefone":
      return typeof valor === "string" ? (normalizarTelefone(valor) ?? undefined) : undefined;
    case "etapa":
      return typeof valor === "string" && (ETAPAS as readonly string[]).includes(valor) ? valor : undefined;
    case "motivo_perda":
      return typeof valor === "string" && (MOTIVOS_PERDA as readonly string[]).includes(valor) ? valor : undefined;
    case "temperatura":
      return typeof valor === "string" && (TEMPERATURAS as readonly string[]).includes(valor) ? valor : undefined;
    case "objecoes":
    case "interesses": {
      if (!Array.isArray(valor)) return undefined;
      const itens = valor.map((v) => textoCurto(v, 120));
      if (itens.some((i) => i === null) || itens.length === 0 || itens.length > 8) return undefined;
      return [...new Set(itens as string[])];
    }
    case "proximo_contato_em":
      return typeof valor === "string" && eDiaValido(valor) ? valor : undefined;
  }
}

/** Junta duas listas sem repetir itens que só mudam em maiúsculas, acentos de cópia ou espaços. */
export function somarListas(anterior: ValorDeCampo, novos: string[]): string[] {
  const lista = Array.isArray(anterior) ? [...anterior] : [];
  const vistos = new Set(lista.map(normalizarParaProva));
  for (const item of novos) {
    if (!vistos.has(normalizarParaProva(item))) {
      vistos.add(normalizarParaProva(item));
      lista.push(item);
    }
  }
  return lista.slice(0, 12);
}

function vazio(valor: ValorDeCampo): boolean {
  return valor === null || valor === "" || (Array.isArray(valor) && valor.length === 0);
}

/** Dois valores da ficha são o mesmo, ignorando maiúsculas, espaços e a ordem das listas. */
export function mesmoValor(a: ValorDeCampo, b: ValorDeCampo): boolean {
  if (Array.isArray(a) && Array.isArray(b)) {
    const na = new Set(a.map(normalizarParaProva));
    return na.size === new Set(b.map(normalizarParaProva)).size && b.every((x) => na.has(normalizarParaProva(x)));
  }
  if (typeof a === "string" && typeof b === "string") return normalizarParaProva(a) === normalizarParaProva(b);
  return a === b;
}

/** A tabela da RN-15, com as exceções da RN-08, RN-12 e RN-20. */
function decidir(campo: CampoDaIa, novo: ValorDeCampo, ficha: FichaAtual, contexto: ContextoDaLeitura): { decisao: Decisao; motivo: string } {
  const anterior = ficha[campo];
  const aplicar = { decisao: "aplicar" as const, motivo: "" };
  const pendente = (motivo: string) => ({ decisao: "pendente" as const, motivo });

  if (CAMPOS_PREENCHE_SE_VAZIO.has(campo)) return vazio(anterior) ? aplicar : pendente(MOTIVO.conflito);

  switch (campo) {
    case "telefone":
      return pendente(MOTIVO.telefone);
    case "motivo_perda":
      return pendente(MOTIVO.motivoPerda);
    case "etapa": {
      if (novo === "fechado") return pendente(MOTIVO.fechar);
      if (novo === "perdido") return pendente(MOTIVO.perder);
      if (!estaAtiva(ficha.etapa)) return pendente(MOTIVO.reabrir);
      return pendente(MOTIVO.etapa);
    }
    case "temperatura": {
      const manual = contexto.temperaturaManualEm;
      if (!manual) return aplicar;
      const conversa = contexto.conversaMaisNovaEm;
      if (!conversa || new Date(conversa).getTime() <= new Date(manual).getTime()) {
        return { decisao: "descartar", motivo: MOTIVO.manualMaisNova };
      }
      return pendente(MOTIVO.temperaturaManual);
    }
    case "proximo_contato_em": {
      const dias = diasEntre(contexto.hoje, novo as string);
      return dias >= 0 && dias <= PRAZO_MAXIMO_DIAS ? aplicar : pendente(MOTIVO.dataForaDoPrazo);
    }
    default:
      // objecoes, interesses, proximo_passo
      return aplicar;
  }
}

export function separarMudancas(
  sugestoes: SugestaoDaIa[],
  conversa: string,
  ficha: FichaAtual,
  contexto: ContextoDaLeitura,
): MudancaSeparada[] {
  const vistos = new Set<string>();
  return sugestoes.map((s): MudancaSeparada => {
    const base = { campo: s.campo, trecho: s.trecho, valorAnterior: null, valorNovo: null };
    const descartar = (motivo: string, extra: Partial<MudancaSeparada> = {}): MudancaSeparada => ({ ...base, ...extra, decisao: "descartar", motivo });

    if (!eCampoDaIa(s.campo)) return descartar(MOTIVO.campoProibido);
    const valorAnterior = ficha[s.campo];
    if (vistos.has(s.campo)) return descartar(MOTIVO.repetida, { valorAnterior });
    vistos.add(s.campo);

    if (!trechoEstaNaConversa(s.trecho ?? "", conversa)) return descartar(MOTIVO.semProva, { valorAnterior });

    const validado = validarValor(s.campo, s.valor, contexto.hoje);
    if (validado === undefined) return descartar(MOTIVO.valorInvalido, { valorAnterior });
    // Objeções e interesses se somam ao que a ficha já tem: a IA só vê as mensagens novas.
    const valorNovo = Array.isArray(validado) ? somarListas(valorAnterior, validado) : validado;
    if (!vazio(valorAnterior) && mesmoValor(valorAnterior, valorNovo)) return descartar(MOTIVO.semMudanca, { valorAnterior, valorNovo });

    const { decisao, motivo } = decidir(s.campo, valorNovo, ficha, contexto);
    if (decisao === "aplicar" && s.confianca === "baixa") {
      return { ...base, valorAnterior, valorNovo, decisao: "pendente", motivo: MOTIVO.poucaCerteza };
    }
    return { ...base, valorAnterior, valorNovo, decisao, motivo };
  });
}
