/**
 * RN-26: o assistente que responde o lead no WhatsApp (decisão 0012).
 * Funções puras: a regra antes da IA, o que falta para cotar, o filtro do que
 * a IA escreve, os tetos e a apresentação. Número de dinheiro nunca sai da IA.
 */

/** Até 5 respostas automáticas por cliente em 24 horas. */
export const TETO_AUTOMATICAS_24H = 5;
/** Mensagem curta no WhatsApp. */
export const TAMANHO_MAXIMO_RESPOSTA = 600;

export type FichaDoAssistente = {
  nome: string;
  veiculoMarca: string | null;
  veiculoModelo: string | null;
  veiculoAno: number | null;
  cidade: string | null;
  uf: string | null;
};

export type DecisaoDaRegra =
  | { tipo: "responder"; texto: string }
  | { tipo: "passar"; motivo: string; texto: string }
  | null;

const sem = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

/** O primeiro nome de quem atende, para a conversa soar humana. */
export function primeiroNome(nome: string): string {
  return nome.trim().split(/\s+/)[0] ?? nome;
}

/** O que falta para o consultor conseguir cotar. */
export function oQueFalta(f: FichaDoAssistente): ("modelo" | "ano" | "cidade")[] {
  const falta: ("modelo" | "ano" | "cidade")[] = [];
  if (!f.veiculoModelo) falta.push("modelo");
  if (!f.veiculoAno) falta.push("ano");
  if (!f.cidade) falta.push("cidade");
  return falta;
}

const PERGUNTA_DO_QUE_FALTA: Record<"modelo" | "ano" | "cidade", string> = {
  modelo: "qual é o carro (marca e modelo)",
  ano: "o ano",
  cidade: "em que cidade você mora",
};

/** Pergunta só o que falta, numa frase. */
export function perguntarOQueFalta(falta: ("modelo" | "ano" | "cidade")[]): string | null {
  if (falta.length === 0) return null;
  const partes = falta.map((f) => PERGUNTA_DO_QUE_FALTA[f]);
  const lista = partes.length === 1 ? partes[0] : `${partes.slice(0, -1).join(", ")} e ${partes.at(-1)}`;
  return `Pra adiantar a sua cotação, me conta ${lista}?`;
}

const PEDE_PESSOA = /\b(atendente|humano|pessoa de verdade|falar com (alguem|uma pessoa|o consultor|voce mesmo)|robo)\b/;
const RECLAMACAO = /\b(reclama|absurdo|procon|golpe|enganad|palhacada|cancelar)\w*/;
const SINISTRO = /\b(bati|batida|acidente|sinistro|roubad|furtad|guincho|colisao)\w*/;
const SO_CUMPRIMENTO = /^((oi+|ola|opa|e ai|eai|bom dia|boa tarde|boa noite|tudo bem|td bem|tudo bom)[\s!.,?]*)+$/;

/**
 * Regra antes da IA: o que dá para responder de graça e o que precisa de uma
 * pessoa. Devolve null quando a regra não entende, e a IA entra.
 */
export function regraAntesDaIa(texto: string, f: FichaDoAssistente, consultor: string): DecisaoDaRegra {
  const t = sem(texto);
  const quem = primeiroNome(consultor);
  if (PEDE_PESSOA.test(t)) return { tipo: "passar", motivo: "Pediu para falar com uma pessoa.", texto: `Claro! Já avisei o ${quem}, ele continua com você por aqui.` };
  if (RECLAMACAO.test(t)) return { tipo: "passar", motivo: "Mensagem com reclamação.", texto: `Entendi. Já chamei o ${quem} para cuidar disso com você pessoalmente.` };
  if (SINISTRO.test(t)) return { tipo: "passar", motivo: "Falou de batida, roubo ou sinistro.", texto: `Sinto muito! Já avisei o ${quem}, ele vai te orientar sobre isso agora.` };
  if (SO_CUMPRIMENTO.test(t)) {
    const pergunta = perguntarOQueFalta(oQueFalta(f)) ?? "Em que posso te ajudar?";
    return { tipo: "responder", texto: `Oi! Tudo bem? ${pergunta}` };
  }
  return null;
}

/**
 * O filtro do que a IA escreve: sem valor em dinheiro, sem link, sem promessa
 * de desconto ou garantia. Se tiver, a resposta não sai.
 */
export function saidaSegura(texto: string): { ok: true; texto: string } | { ok: false; motivo: string } {
  const limpo = texto.replace(/\s+\n/g, "\n").trim();
  if (!limpo) return { ok: false, motivo: "Resposta vazia." };
  if (limpo.length > TAMANHO_MAXIMO_RESPOSTA) return { ok: false, motivo: "Resposta longa demais." };
  const t = sem(limpo);
  if (/r\$|\breais\b|\d+\s*mil\b|\d{1,3}(\.\d{3})+(,\d{2})?|\d+,\d{2}\b|%/.test(t)) return { ok: false, motivo: "A IA escreveu um valor." };
  if (/https?:|www\.|\.com\b|\.br\b/.test(t)) return { ok: false, motivo: "A IA escreveu um link." };
  if (/\b(desconto|garant|gratis|promoca|brinde|cobre tudo|100\s*%)\w*/.test(t)) return { ok: false, motivo: "A IA prometeu algo." };
  return { ok: true, texto: limpo };
}

export type SituacaoDoAtendimento = {
  ligadoNaEquipe: boolean;
  atendimento: "assistente" | "consultor";
  janelaAte: string | null;
  automaticasEm24h: number;
  agora: Date;
};

/** Os tetos: só responde sozinho com o assistente ligado, dentro da janela e abaixo do teto. */
export function podeResponderSozinho(s: SituacaoDoAtendimento): { ok: true } | { ok: false; motivo: string } {
  if (!s.ligadoNaEquipe) return { ok: false, motivo: "Assistente desligado para a equipe." };
  if (s.atendimento !== "assistente") return { ok: false, motivo: "O consultor está atendendo." };
  if (!s.janelaAte || new Date(s.janelaAte).getTime() <= s.agora.getTime()) return { ok: false, motivo: "Fora da janela de 24 horas." };
  if (s.automaticasEm24h >= TETO_AUTOMATICAS_24H) return { ok: false, motivo: "Chegou ao teto de respostas automáticas do dia." };
  return { ok: true };
}

/** RN-26: a primeira resposta automática diz quem fala. */
export function comApresentacao(texto: string, consultor: string, primeira: boolean): string {
  if (!primeira) return texto;
  const quem = primeiroNome(consultor);
  const semOi = texto.replace(/^(oi|olá|ola)[!,.]?\s*(tudo bem\??)?\s*/i, "");
  return `Oi! Aqui é o assistente do ${quem}, da proteção veicular. ${semOi}`.trim();
}

/** Com modelo, ano e cidade, o consultor já consegue cotar: o assistente passa a vez. */
export function prontoParaCotar(f: FichaDoAssistente): boolean {
  return oQueFalta(f).length === 0;
}

/**
 * RN-28: quando passa para o consultor cotar, o assistente diz o valor FIPE.
 * O número vem da FIPE (código), nunca da IA.
 */
export function textoDePassagemComFipe(
  carro: string,
  fipe: { minimo: number; maximo: number; referencia: string } | null,
  consultor: string,
): string {
  const quem = primeiroNome(consultor);
  if (!fipe) return `Anotei tudo! O ${quem} já te manda a cotação certinha.`;
  const real = (n: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(n);
  const valor = fipe.minimo === fipe.maximo ? `vale ${real(fipe.minimo)}` : `vale de ${real(fipe.minimo)} a ${real(fipe.maximo)}, conforme a versão`;
  return `Anotei tudo! Pela tabela FIPE de ${fipe.referencia}, o seu ${carro} ${valor}. O ${quem} já te manda a cotação certinha.`;
}
