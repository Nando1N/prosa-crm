/**
 * Separa as mensagens de uma conversa do WhatsApp colada ou exportada.
 *
 * Entende os três formatos que o consultor tem na mão:
 * - exportação do Android:  `25/12/2026 09:14 - Nome: texto`
 * - exportação do iPhone:   `[25/12/2026, 14:05:40] Nome: texto`
 * - cópia do WhatsApp Web:  `[16:40, 25/12/2026] Nome: texto`
 *
 * O horário vem no relógio de quem exportou. Tratamos como horário de
 * São Paulo (UTC-3, sem horário de verão desde 2019).
 */

export type TipoMensagem = "texto" | "midia" | "apagada";

export type MensagemSeparada = {
  /** ISO 8601 com o fuso de São Paulo, por exemplo `2026-12-25T09:14:00-03:00`. */
  enviadaEm: string;
  /** O nome como aparece na conversa. Quem é cliente e quem é consultor se decide depois. */
  autor: string;
  texto: string;
  tipo: TipoMensagem;
};

export type ConversaSeparada = {
  mensagens: MensagemSeparada[];
  /** Linhas que não pertencem a nenhuma mensagem (texto solto antes da primeira). */
  linhasSoltas: number;
};

// Caracteres invisíveis que o iPhone e o Android colocam na conversa exportada.
const INVISIVEIS = /[\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g;

const DATA = String.raw`(\d{1,2})/(\d{1,2})/(\d{2}|\d{4})`;
const HORA = String.raw`(\d{1,2}):(\d{2})(?::(\d{2}))?`;

const FORMATOS: { nome: string; padrao: RegExp; partes: (m: RegExpExecArray) => Partes }[] = [
  {
    nome: "iphone",
    padrao: new RegExp(String.raw`^\[${DATA},? ${HORA}\] (.*)$`),
    partes: (m) => ({ dia: m[1], mes: m[2], ano: m[3], hora: m[4], minuto: m[5], segundo: m[6], resto: m[7] }),
  },
  {
    nome: "web",
    padrao: new RegExp(String.raw`^\[${HORA}, ${DATA}\] (.*)$`),
    partes: (m) => ({ hora: m[1], minuto: m[2], segundo: m[3], dia: m[4], mes: m[5], ano: m[6], resto: m[7] }),
  },
  {
    nome: "android",
    padrao: new RegExp(String.raw`^${DATA},? ${HORA} - (.*)$`),
    partes: (m) => ({ dia: m[1], mes: m[2], ano: m[3], hora: m[4], minuto: m[5], segundo: m[6], resto: m[7] }),
  },
];

type Partes = {
  dia?: string;
  mes?: string;
  ano?: string;
  hora?: string;
  minuto?: string;
  segundo?: string;
  resto?: string;
};

const MIDIA = [
  /^<m[ií]dia oculta>$/i,
  /^<anexado: .+>$/i,
  /^(imagem|v[ií]deo|[áa]udio|figurinha|documento|gif|contato|sticker) ocultad[oa]$/i,
  /^<media omitted>$/i,
];

const APAGADA = [
  /^mensagem apagada$/i,
  /^esta mensagem foi apagada\.?$/i,
  /^voc[êe] apagou esta mensagem\.?$/i,
  /^this message was deleted\.?$/i,
];

function doisDigitos(n: string | undefined): string {
  return (n ?? "0").padStart(2, "0");
}

function montarData(p: Partes): string | null {
  const dia = Number(p.dia);
  const mes = Number(p.mes);
  let ano = Number(p.ano);
  if (ano < 100) ano += 2000;
  const hora = Number(p.hora);
  const minuto = Number(p.minuto);
  const segundo = Number(p.segundo ?? 0);
  if (mes < 1 || mes > 12 || dia < 1 || hora > 23 || minuto > 59 || segundo > 59) return null;
  const ultimoDia = new Date(Date.UTC(ano, mes, 0)).getUTCDate();
  if (dia > ultimoDia) return null;
  return `${ano}-${doisDigitos(p.mes)}-${doisDigitos(p.dia)}T${doisDigitos(p.hora)}:${doisDigitos(p.minuto)}:${doisDigitos(p.segundo)}-03:00`;
}

function classificar(texto: string): TipoMensagem {
  const limpo = texto.trim();
  if (MIDIA.some((r) => r.test(limpo))) return "midia";
  if (APAGADA.some((r) => r.test(limpo))) return "apagada";
  return "texto";
}

/** Lê o começo da linha. Devolve null se a linha continua a mensagem anterior. */
function lerCabecalho(linha: string): { enviadaEm: string; resto: string } | null {
  for (const formato of FORMATOS) {
    const m = formato.padrao.exec(linha);
    if (!m) continue;
    const partes = formato.partes(m);
    const enviadaEm = montarData(partes);
    if (!enviadaEm) return null;
    return { enviadaEm, resto: partes.resto ?? "" };
  }
  return null;
}

export function separarMensagens(conversa: string): ConversaSeparada {
  const linhas = conversa.replace(INVISIVEIS, "").replace(/\r\n?/g, "\n").split("\n");
  const mensagens: MensagemSeparada[] = [];
  let atual: MensagemSeparada | null = null;
  // Depois de um aviso do sistema, as linhas seguintes também são do aviso.
  let dentroDeAviso = false;
  let linhasSoltas = 0;

  const fechar = () => {
    if (!atual) return;
    atual.texto = atual.texto.trim();
    atual.tipo = classificar(atual.texto);
    if (atual.texto) mensagens.push(atual);
    atual = null;
  };

  for (const linha of linhas) {
    const cabecalho = lerCabecalho(linha.trimEnd());
    if (cabecalho) {
      fechar();
      const separador = cabecalho.resto.indexOf(": ");
      if (separador <= 0) {
        // Aviso do sistema ("Fulano entrou", criptografia): não é mensagem de ninguém.
        dentroDeAviso = true;
        continue;
      }
      const autor = cabecalho.resto.slice(0, separador).trim();
      const texto = cabecalho.resto.slice(separador + 2);
      dentroDeAviso = false;
      if (eAvisoDeCriptografia(texto)) {
        dentroDeAviso = true;
        continue;
      }
      atual = { enviadaEm: cabecalho.enviadaEm, autor, texto, tipo: "texto" };
      continue;
    }
    if (atual) {
      atual.texto += `\n${linha}`;
    } else if (!dentroDeAviso && linha.trim()) {
      linhasSoltas += 1;
    }
  }
  fechar();

  return { mensagens, linhasSoltas };
}

// O iPhone põe o aviso de criptografia com o nome do contato, como se fosse mensagem.
function eAvisoDeCriptografia(texto: string): boolean {
  return /protegidas com a criptografia de ponta a ponta/i.test(texto);
}

/** Os nomes de quem falou, na ordem em que aparecem. O consultor escolhe qual é ele. */
export function listarAutores(mensagens: MensagemSeparada[]): string[] {
  return [...new Set(mensagens.map((m) => m.autor))];
}

/**
 * Uma conversa exportada pode ter meses de mensagens. Fica só o final, até
 * `maximo` caracteres, começando numa linha que abre uma mensagem. O que ficou
 * de fora já foi lido antes ou é antigo demais para mudar a ficha (RN-17).
 */
export function recortarRecentes(conversa: string, maximo: number): { texto: string; cortou: boolean } {
  const limpo = conversa.replace(/\r\n?/g, "\n");
  if (limpo.length <= maximo) return { texto: limpo, cortou: false };
  const linhas = limpo.slice(limpo.length - maximo).split("\n");
  // A primeira linha quase sempre veio cortada no meio: começa na próxima mensagem.
  const inicio = linhas.findIndex((l, i) => i > 0 && lerCabecalho(l.replace(INVISIVEIS, "").trimEnd()) !== null);
  return { texto: inicio < 0 ? "" : linhas.slice(inicio).join("\n"), cortou: true };
}
