/**
 * RN-26: o assistente que responde o lead no WhatsApp (decisão 0012).
 * Funções puras: a regra antes da IA, o que falta para cotar, o filtro do que
 * a IA escreve, os tetos e a apresentação. Número de dinheiro nunca sai da IA.
 */

/** Até 5 respostas automáticas por cliente em 24 horas. */
export const TETO_AUTOMATICAS_24H = 5;
/** Mensagem curta no WhatsApp. */
export const TAMANHO_MAXIMO_RESPOSTA = 700;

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

/** Como o consultor quer ser tratado: "a Bianca", "o Diego". Sem o dado, sem artigo. */
export type Genero = "feminino" | "masculino" | null;
export type Consultor = { nome: string; genero: Genero };

/** "a Bianca", "o Diego" ou só "Bianca". */
export function oConsultor(c: Consultor): string {
  const nome = primeiroNome(c.nome);
  return c.genero === "feminino" ? `a ${nome}` : c.genero === "masculino" ? `o ${nome}` : nome;
}
/** "da Bianca", "do Diego"; sem o dado, "de Bianca". */
export function doConsultor(c: Consultor): string {
  const nome = primeiroNome(c.nome);
  return c.genero === "feminino" ? `da ${nome}` : c.genero === "masculino" ? `do ${nome}` : `de ${nome}`;
}

/** Bom dia, boa tarde ou boa noite, pela hora de Brasília. */
export function saudacaoDaHora(agora: Date): string {
  const hora = Number(new Intl.DateTimeFormat("pt-BR", { hour: "numeric", hourCycle: "h23", timeZone: "America/Sao_Paulo" }).format(agora));
  if (hora >= 5 && hora < 12) return "Bom dia";
  if (hora >= 12 && hora < 18) return "Boa tarde";
  return "Boa noite";
}

/** Horário de atendimento da equipe (Brasília): segunda a sexta, das 9h às 18h. */
export const HORARIO = { dias: [1, 2, 3, 4, 5], abre: 9, fecha: 18 } as const;
export const TEXTO_DO_HORARIO = "🕘 Atendimento: segunda a sexta, das 9h às 18h (horário de Brasília).";
/** Quem cota, para o cliente: a equipe, e não um nome que ele não conhece. */
export const ESPECIALISTA = "um especialista da nossa equipe";

function agoraEmSaoPaulo(agora: Date): { dia: number; minutos: number } {
  const partes = new Intl.DateTimeFormat("en-US", { weekday: "short", hour: "numeric", minute: "numeric", hourCycle: "h23", timeZone: "America/Sao_Paulo" }).formatToParts(agora);
  const valor = (t: string) => partes.find((p) => p.type === t)?.value ?? "";
  const dia = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(valor("weekday"));
  return { dia, minutos: Number(valor("hour")) * 60 + Number(valor("minute")) };
}

export function dentroDoHorario(agora: Date): boolean {
  const { dia, minutos } = agoraEmSaoPaulo(agora);
  return (HORARIO.dias as readonly number[]).includes(dia) && minutos >= HORARIO.abre * 60 && minutos < HORARIO.fecha * 60;
}

const NOME_DO_DIA = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];

/** Quando a equipe volta: "hoje a partir das 9h", "amanhã a partir das 9h" ou "segunda-feira a partir das 9h". */
export function quandoVoltamos(agora: Date): string {
  const { dia, minutos } = agoraEmSaoPaulo(agora);
  const abre = `a partir das ${HORARIO.abre}h`;
  if ((HORARIO.dias as readonly number[]).includes(dia) && minutos < HORARIO.abre * 60) return `hoje ${abre}`;
  for (let i = 1; i <= 7; i++) {
    const proximo = (dia + i) % 7;
    if ((HORARIO.dias as readonly number[]).includes(proximo)) return i === 1 ? `amanhã ${abre}` : `${NOME_DO_DIA[proximo]} ${abre}`;
  }
  return abre;
}

/** O fim da passagem: dentro do horário, "o mais rápido possível"; fora, quando a equipe volta. */
export function avisoDeRetorno(agora: Date): string {
  if (dentroDoHorario(agora)) return "Um especialista nosso vai entrar em contato com você o mais rápido possível. 🙂";
  return `Agora estamos fora do horário de atendimento, então um especialista nosso vai entrar em contato com você ${quandoVoltamos(agora)}. 🙂`;
}

/** Fora do horário, uma linha a mais dizendo quando vem o retorno. */
function notaDoHorario(agora: Date): string {
  return dentroDoHorario(agora) ? "" : `\n\nComo agora estamos fora do horário de atendimento, o retorno vem ${quandoVoltamos(agora)}.`;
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
  modelo: "o veículo (marca e modelo)",
  ano: "o ano do veículo",
  cidade: "a cidade onde você mora",
};

/** Pergunta só o que falta: uma coisa numa frase; várias, em lista. */
export function perguntarOQueFalta(falta: ("modelo" | "ano" | "cidade")[]): string | null {
  if (falta.length === 0) return null;
  if (falta.length === 1) return `Pra eu adiantar a sua cotação, me conta ${PERGUNTA_DO_QUE_FALTA[falta[0]!]}?`;
  return `Pra eu adiantar a sua cotação, me conta:\n${falta.map((f) => `• ${PERGUNTA_DO_QUE_FALTA[f]}`).join("\n")}`;
}

/** Aviso de privacidade da primeira mensagem (LGPD) e o jeito de parar. */
export const RODAPE_DA_PRIMEIRA = "🔒 Seus dados são usados só para a sua cotação. Se não quiser mais mensagens automáticas, é só responder SAIR.";
export const TEXTO_SAIU = "Tudo bem, não vou mais te mandar mensagens automáticas. 👍\nSe precisar de algo, é só escrever por aqui.";

const PEDE_PESSOA = /\b(atendente|humano|pessoa de verdade|falar com (alguem|uma pessoa|o consultor|a consultora|voce mesmo|gente)|robo|bot)\b/;
const RECLAMACAO = /\b(reclama|absurdo|procon|golpe|enganad|palhacada|cancelar|processar|advogado)\w*/;
const SINISTRO = /\b(bati|batida|bateram|acidente|sinistro|roubad|roubaram|furtad|furtaram|guincho|colisao|capotei|atropel|alagad|incendi|pegou fogo)\w*/;
/** Pedido para parar as mensagens automáticas (LGPD), nas formas que as pessoas escrevem. */
const SAIR_SOZINHO = /^(sair|sai|parar|pare|stop|chega|descadastrar|unsubscribe|cancelar mensagens)[\s!.]*$/;
const SAIR_FRASE =
  /\b(nao quero (mais )?(receber|mensage?ns?|contato|nada)|para(r)? de me (mandar|chamar|enviar|mandar mensage?m)|parem de (me )?(mandar|chamar|enviar)|nao (me )?(chama|chame|mande|mandem|envie|enviem|manda)\w*( \w+){0,3} (mais|nunca)|nunca mais (me )?(chama|mande|manda)|me tira (da lista|daqui|desse? (numero|lista))|cancel\w* (minha inscricao|meu contato|as mensagens)|bloque\w* meu numero|stop messag\w*|please stop|no quiero recibir)/;
export function pedeParaSair(texto: string): boolean {
  const t = sem(texto).replace(/\s+/g, " ");
  return SAIR_SOZINHO.test(t) || SAIR_FRASE.test(t);
}
const SO_CUMPRIMENTO = /^((oi+|ola|opa|e ai|eai|bom dia|boa tarde|boa noite|tudo bem|td bem|tudo bom|tudo certo|salve)[\s!.,?]*)+$/;

/**
 * Regra antes da IA: o que dá para responder de graça e o que precisa de uma
 * pessoa. Devolve null quando a regra não entende, e a IA entra.
 */
export function regraAntesDaIa(texto: string, f: FichaDoAssistente, agora: Date = new Date()): DecisaoDaRegra {
  const t = sem(texto).replace(/\s+/g, " ");
  if (pedeParaSair(texto)) return { tipo: "passar", motivo: "Pediu para não receber mensagens automáticas.", texto: TEXTO_SAIU };
  if (PEDE_PESSOA.test(t)) return { tipo: "passar", motivo: "Pediu para falar com uma pessoa.", texto: `Claro! 🙂 Já pedi para ${ESPECIALISTA} continuar o atendimento com você por aqui.${notaDoHorario(agora)}` };
  if (SINISTRO.test(t)) {
    return {
      tipo: "passar",
      motivo: "Falou de batida, roubo ou sinistro.",
      texto: `Sinto muito! 🙏 Já avisei ${ESPECIALISTA}, que vai te orientar o quanto antes.${notaDoHorario(agora)}\n\nSe alguém se machucou, ligue 192 (SAMU) ou 193 (Bombeiros).`,
    };
  }
  if (RECLAMACAO.test(t)) return { tipo: "passar", motivo: "Mensagem com reclamação.", texto: `Sinto muito por isso. 🙏\nJá chamei ${ESPECIALISTA} para resolver com você pessoalmente.${notaDoHorario(agora)}` };
  if (SO_CUMPRIMENTO.test(t)) {
    const pergunta = perguntarOQueFalta(oQueFalta(f)) ?? "Em que posso te ajudar?";
    return { tipo: "responder", texto: `${saudacaoDaHora(agora)}! 😊\n\n${pergunta}` };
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

/**
 * A apresentação da primeira mensagem. Quem escreve não conhece o Prosa: diz
 * quem fala, como funciona e o horário da equipe.
 */
export function apresentacao(nomeDoCliente: string | null, agora: Date): string {
  return (
    `${saudacaoDaHora(agora)}${nomeDoCliente ? `, ${nomeDoCliente}` : ""}! 😊\n` +
    "Aqui é o assistente virtual do Prosa, de proteção veicular para carros, motos e caminhões.\n\n" +
    `Funciona assim: eu anoto os dados do seu veículo, e ${ESPECIALISTA} prepara a sua cotação e fala com você por aqui mesmo.\n` +
    TEXTO_DO_HORARIO
  );
}

const CUMPRIMENTO_NO_COMECO = /^(oi+|olá|ola|opa|bom dia|boa tarde|boa noite)\b[^.!?\n]*[.!?]*\s*(tudo bem\??\s*)?(😊|🙂|👋)?\s*/i;

/** RN-26: a primeira resposta automática diz quem fala e como parar; as outras vão direto. */
export function comApresentacao(texto: string, primeira: boolean, nomeDoCliente: string | null = null, agora: Date = new Date()): string {
  if (!primeira) return texto;
  const corpo = texto.replace(CUMPRIMENTO_NO_COMECO, "").trim();
  return [apresentacao(nomeDoCliente, agora), corpo, RODAPE_DA_PRIMEIRA].filter(Boolean).join("\n\n");
}

/** Com modelo, ano e cidade, o consultor já consegue cotar: o assistente passa a vez. */
export function prontoParaCotar(f: FichaDoAssistente): boolean {
  return oQueFalta(f).length === 0;
}

export type TipoDeVeiculo = "carro" | "moto" | "caminhao";

const MOTO = /\b(moto|motocicleta|scooter|yamaha|kawasaki|dafra|shineray|harley|triumph|ducati|ktm|royal enfield|haojue|cg ?\d{3}|biz|pop ?1\d0|fazer|xre|fluo|nmax|xmax|neo|lander|crosser|factor|titan|fan ?1\d0|bros|cb ?\d{3}|pcx|elite|lead|burgman|ninja|z ?\d{3,4}|mt[- ]?0\d|r[13]|xj6|hornet|tenere|crf|xtz)\b/;
const CAMINHAO = /\b(caminhao|truck|scania|volvo fh|iveco|daily|accelo|atego|axor|actros|constellation|delivery|cargo|vm ?\d{3}|fh ?\d{3}|bitruck|carreta|cavalo mecanico)\b/;

/** Pelo nome, o tipo do veículo: decide a primeira tabela da FIPE e o emoji. */
export function tipoDoVeiculo(marca: string | null, modelo: string | null): TipoDeVeiculo {
  const t = sem(`${marca ?? ""} ${modelo ?? ""}`);
  if (CAMINHAO.test(t)) return "caminhao";
  if (MOTO.test(t)) return "moto";
  return "carro";
}
const EMOJI_DO_VEICULO: Record<TipoDeVeiculo, string> = { carro: "🚗", moto: "🏍️", caminhao: "🚚" };

/**
 * RN-28: quando passa para o consultor cotar, o assistente resume o que anotou,
 * em linhas, com o valor FIPE. O número vem da FIPE (código), nunca da IA.
 */
export function textoDePassagemComFipe(
  ficha: FichaDoAssistente,
  fipe: { minimo: number; maximo: number; referencia: string; tipo?: TipoDeVeiculo } | null,
  nomeDoCliente: string | null = null,
  agora: Date = new Date(),
): string {
  const tipo = fipe?.tipo ?? tipoDoVeiculo(ficha.veiculoMarca, ficha.veiculoModelo);
  const veiculo = [ficha.veiculoMarca && !sem(ficha.veiculoModelo ?? "").startsWith(sem(ficha.veiculoMarca)) ? ficha.veiculoMarca : null, ficha.veiculoModelo, ficha.veiculoAno]
    .filter(Boolean)
    .join(" ");
  const real = (n: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 }).format(n);
  const linhas = [`${EMOJI_DO_VEICULO[tipo]} ${veiculo}`];
  if (ficha.cidade) linhas.push(`📍 ${ficha.cidade}${ficha.uf ? `/${ficha.uf}` : ""}`);
  if (fipe) {
    const valor = fipe.minimo === fipe.maximo ? real(fipe.minimo) : `de ${real(fipe.minimo)} a ${real(fipe.maximo)}, conforme a versão`;
    linhas.push(`📊 Tabela FIPE (${fipe.referencia.trim()}): ${valor}`);
  }
  return `Perfeito${nomeDoCliente ? `, ${nomeDoCliente}` : ""}! Já anotei tudo ✅\n\n${linhas.join("\n")}\n\n${avisoDeRetorno(agora)}`;
}

/** Quando a resposta da IA é barrada, quem assume é o consultor. */
export function textoDeBarrada(agora: Date = new Date()): string {
  return `Vou passar para ${ESPECIALISTA}, que te responde com todos os detalhes. 🙂${notaDoHorario(agora)}`;
}

/** Cumprimento sozinho ("oi", "bom dia!"): não tem o que ler, então não gasta a IA. */
export function soCumprimento(texto: string): boolean {
  return SO_CUMPRIMENTO.test(sem(texto));
}

export type MudancaEsperando = { campo: string; valor: unknown };

const CAMPO_DA_FICHA = {
  veiculo_marca: "veiculoMarca",
  veiculo_modelo: "veiculoModelo",
  veiculo_ano: "veiculoAno",
  cidade: "cidade",
  uf: "uf",
} as const;
/** Os campos da ficha que o assistente usa e que a leitura pode deixar esperando confirmação. */
export const CAMPOS_DO_ASSISTENTE = Object.keys(CAMPO_DA_FICHA) as (keyof typeof CAMPO_DA_FICHA)[];

/**
 * RN-15 e RN-26: mudar um dado do carro espera o consultor confirmar, mas o
 * cliente acabou de dizer. O assistente conversa com o que o cliente disse por
 * último; a ficha só muda quando o consultor confirma. A lista vem da mais nova
 * para a mais velha: vale a primeira de cada campo.
 */
export function fichaComPendentes(f: FichaDoAssistente, pendentes: MudancaEsperando[]): FichaDoAssistente {
  const nova: FichaDoAssistente = { ...f };
  const vistos = new Set<string>();
  for (const p of pendentes) {
    const chave = CAMPO_DA_FICHA[p.campo as keyof typeof CAMPO_DA_FICHA];
    if (!chave || vistos.has(chave)) continue;
    if (chave === "veiculoAno") {
      if (typeof p.valor !== "number" || !Number.isInteger(p.valor) || p.valor < 1950 || p.valor > 2100) continue;
      nova.veiculoAno = p.valor;
    } else {
      if (typeof p.valor !== "string" || !p.valor.trim()) continue;
      nova[chave] = p.valor.trim();
    }
    vistos.add(chave);
  }
  // Carro novo sem marca dita: a marca do carro antigo não serve.
  if (vistos.has("veiculoModelo") && !vistos.has("veiculoMarca") && nova.veiculoModelo !== f.veiculoModelo) nova.veiculoMarca = null;
  return nova;
}

/**
 * Privacidade: antes de qualquer texto ir para a IA, CPF, CNPJ, cartão,
 * telefone, e-mail e placa viram marcadores. A IA não precisa deles.
 */
export function mascararDados(texto: string): string {
  return texto
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, "[e-mail]")
    .replace(/\b\d{2}\.?\d{3}\.?\d{3}\/\d{4}-?\d{2}\b/g, "[cnpj]")
    .replace(/\b(?:\d[ .-]?){13,19}\b/g, "[cartão]")
    .replace(/\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g, "[cpf]")
    .replace(/(\+?55[\s-]?)?\(?\b\d{2}\)?[\s-]?9?\d{4}[\s-]?\d{4}\b/g, "[telefone]")
    .replace(/\b[A-Za-z]{3}-?\d[A-Za-z0-9]\d{2}\b/g, "[placa]");
}

/** Quantas mensagens da conversa vão para a IA, e até quantas letras cada uma. */
export const HISTORICO_MAXIMO = 8;
export const CORTE_DA_MENSAGEM = 280;

export type MensagemDoHistorico = { lado: "cliente" | "consultor"; autor: string; texto: string };

/**
 * Só as últimas mensagens deste cliente, cortadas e mascaradas: o bastante
 * para entender "e o ano é 2019", sem gastar token à toa.
 */
export function historicoCompacto(mensagens: MensagemDoHistorico[]): MensagemDoHistorico[] {
  return mensagens.slice(-HISTORICO_MAXIMO).map((m) => {
    const texto = mascararDados(m.texto.replace(/\s+/g, " ").trim());
    return { ...m, texto: texto.length > CORTE_DA_MENSAGEM ? `${texto.slice(0, CORTE_DA_MENSAGEM)}…` : texto };
  });
}

const ALEM_DO_PRECO =
  /\b(cobre|cobert|cobrir|funciona|vistoria|rastreador|reserva|vidro|terceiro|franquia|carencia|assistencia|reboque|documento|boleto|pix|cartao|pagamento|pagar|cancelament|fidelidade|aplicativo|app|seguro|diferenca|contrato|quanto tempo|demora|prazo)\w*/;

/**
 * Com a ficha completa, preço e dado do carro o código responde (passagem com
 * a FIPE). Pergunta sobre cobertura, pagamento ou como funciona vai para a IA.
 */
export function perguntaAlemDoPreco(texto: string): boolean {
  return ALEM_DO_PRECO.test(sem(texto));
}

/**
 * O cliente volta a escrever depois da passagem, com o especialista cuidando dele.
 * O assistente não some: confirma que recebeu e que o especialista responde ali
 * mesmo. Só uma vez a cada 6 horas, e nunca se a equipe falou com ele há pouco.
 */
export const INTERVALO_DO_RECADO_H = 6;
export const TEXTO_DO_RECADO = "Recebi a sua mensagem e já avisei o especialista que está cuidando de você";

export function recadoDoAtendimento(s: {
  janelaAberta: boolean;
  pediuParaSair: boolean;
  /** Última mensagem escrita por alguém da equipe (as automáticas não contam), em ISO. */
  ultimaNossaEm: string | null;
  /** Último recado deste tipo, em ISO. */
  ultimoRecadoEm: string | null;
  agora: Date;
}): boolean {
  if (!s.janelaAberta || s.pediuParaSair) return false;
  const horas = (iso: string | null) => (iso ? (s.agora.getTime() - new Date(iso).getTime()) / 3600_000 : Infinity);
  if (horas(s.ultimoRecadoEm) < INTERVALO_DO_RECADO_H) return false;
  // A equipe respondeu há menos de 30 minutos: a conversa está viva com gente.
  return horas(s.ultimaNossaEm) >= 0.5;
}

export function textoDoRecado(nomeDoCliente: string | null, agora: Date): string {
  const oi = `${saudacaoDaHora(agora)}${nomeDoCliente ? `, ${nomeDoCliente}` : ""}! 😊`;
  const quando = dentroDoHorario(agora) ? "Ele responde por aqui mesmo, o mais rápido possível." : `Nossa equipe volta ${quandoVoltamos(agora)} e ele responde por aqui mesmo.`;
  return `${oi}\n${TEXTO_DO_RECADO}. ${quando}`;
}
