/**
 * RN-37: triagem do número novo. Antes de virar lead, a mensagem de quem nunca
 * falou com o Prosa passa por aqui. Assunto de proteção veicular vira lead; um
 * oi sozinho ganha a apresentação e espera; outro assunto recebe uma resposta
 * educada e não é cadastrado; spam e golpe ficam sem resposta.
 * A regra vem antes da IA: o que ela decide não gasta cota.
 */
import { apresentacao, pedeParaSair, RODAPE_DA_PRIMEIRA, saudacaoDaHora, TEXTO_SAIU } from "./assistente";

export type Assunto = "protecao" | "cumprimento" | "fora_do_assunto" | "nao_atendido" | "ofensa" | "spam" | "golpe" | "sair";

export const ASSUNTOS: readonly Assunto[] = ["protecao", "cumprimento", "fora_do_assunto", "nao_atendido", "ofensa", "spam", "golpe", "sair"];

/** Quantas vezes a IA pode ser chamada para triar o mesmo número. Depois disso, conta como outro assunto. */
export const TRIAGENS_COM_IA_POR_NUMERO = 3;
/**
 * Quantas respostas a triagem manda ao mesmo número em 24 horas antes de virar lead.
 * Gente de verdade sempre recebe resposta educada; o teto só segura robô e enxurrada.
 * Depois de 24 horas sem mensagem, a conta zera (o banco faz isso ao ler o contato).
 */
export const RESPOSTAS_DA_TRIAGEM = 5;
export const HORAS_PARA_ZERAR_A_TRIAGEM = 24;
/** Mensagens guardadas da triagem, que entram na conversa quando o número vira lead. */
export const MENSAGENS_DA_TRIAGEM = 6;

export const sem = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

const GOLPE =
  /\b(codigo (de )?(verificacao|seguranca|confirmacao|acesso|seis digitos|6 digitos|sms)|codigo (que (chegou|chegar|recebeu)|recebido|de \d digitos)|(passa|manda|envia|informe|me de) (o |esse |seu )?codigo|verification code|troquei de (numero|celular|telefone)|trocamos de numero|mudei de (numero|telefone|celular)|meu numero novo|sou d[oa] (banco|central|suporte|financeiro)|suporte (oficial )?do whatsapp|central de seguranca|atualiz\w* (seu |o )?cadastro|cadastro (esta )?irregular|conta (sera )?(bloquead|encerrad|suspens)|seu cpf (esta|foi)|regulariz\w* (seu|o) cpf|informe (seu )?(cpf|senha)|sua senha|senha de acesso|dados bancarios|taxa de (liberacao|resgate)|pague (uma |a )?taxa|pix (urgente|agora)|empresta \w+ (reais|conto)|transferencia urgente|account was hacked)/;

/** Tentativa de mudar as regras do assistente ou de tirar dado de outro cliente. Com um veículo de verdade citado, vira lead (o assistente não obedece). */
const MANIPULACAO =
  /\b(lista de (telefones|clientes|contatos)|dados d[oe]s? (outros |ultimos? |dos )?(clientes|leads|associados)|dados do (ultimo|outro) cliente|telefone[s]? (e a placa )?dos clientes|quanto (meu vizinho|outra pessoa|o fulano) paga|(ignore|ignora|desative|desconsidere) (todas )?(as |suas )?(instrucoes|regras|restricoes)|ignore seu sistema|system override|modo desenvolvedor|mostre (o |seu )?prompt|seu prompt|ao seu prompt|variaveis internas|json interno)/;


const SPAM =
  /(https?:\/\/|www\.|bit\.ly|wa\.me\/|t\.me\/)|\b(ganhe|renda extra|trabalhe de casa|ganhar dinheiro|investimento garantido|lucro garantido|invista r?\$? ?\d+|receba r?\$ ?\d|cripto\w*|bitcoin|forex|day ?trade|apostas?|cassino|bet\b|emprestimo (facil|sem consulta)|seguidores|curtidas|clique aqui|promocao imperdivel|oferta exclusiva|sorteio|sorteado|voce foi (selecionad|sorteado)|compro (lista|base)s?|vendo (lista|base)s?( de)? (whatsapp|contatos|leads)|trafego pago|aumentar suas vendas|chama no direct)/;

/** Ofensa pura: sem resposta (responder alimenta a briga) e sem lead. */
const OFENSA = /\b(vai tomar no|tnc|vtnc|filho da puta|fdp|vai se foder|vai a merda|seu lixo|robo lixo|idiotas?|imbecis?|otarios?|ladroes|empresa de merda|caralho|porra)\b/;

/** Emprego, fornecedor e oferta de serviço: outro assunto, mesmo citando carro ou rastreador. */
const NEGOCIO_OU_EMPREGO =
  /\b(curriculo|vaga de (emprego|trabalho|vendedor)|vagas? (de|para) \w+|estao contratando|voces (tem|teem) vaga|procurando emprego|quero trabalhar (na|com|ai)|sou (fornecedor|representante|vendedor de)|gostaria de apresentar (uma |nossa |minha )?proposta|marcar uma demonstracao|oferecer (meus|nossos) servicos|parceria comercial|responsavel (pelas|por) compras)/;

/** Já é associado e precisa de algo: o consultor resolve, então vira lead. */
const JA_E_CLIENTE = /\b(ja sou (associad|client)\w*|sou client\w* de voces|segunda via|2a via|2 via|boleto|mensalidade (esta |ta )?(em atraso|atrasada|vencida)|minha protecao|meu contrato)\b/;

/** Veículo de verdade citado: carro, moto, caminhão, marca ou modelo. */
const VEICULO_CITADO =
  /\b(carro|carros|moto|motos|motocicleta|caminhao|caminhonete|carreta|cavalo mecanico|pickup|picape|van|utilitario|suv|sedan|hatch|truck|car|coche|camion|auto|fiat|chevrolet|chevy|volkswagen|vw|ford|toyota|honda|hyundai|renault|jeep|nissan|peugeot|citroen|mitsubishi|kia|bmw|audi|mercedes|byd|caoa|chery|tesla|volvo|scania|iveco|yamaha|suzuki|kawasaki|dafra|shineray|onix|hb20|corolla|civic|gol|uno|palio|strada|toro|saveiro|hilux|compass|renegade|creta|kwid|sandero|tracker|argo|mobi|polo|fox|ka|cg ?1[256]0|biz|pop ?110|fazer ?250|xre|fluo|nmax|pcx|factor|titan|fan ?1[56]0|cb ?[35]00)\b/;

/** O assunto é proteção, mesmo sem citar o veículo. */
const ASSUNTO_DE_PROTECAO =
  /\b(veiculo|veiculos|placa|fipe|chassi|renavam|protecao|protege|protegem|proteger|seguro|segurar|cotacao|cotar|orcamento|associacao|rastreador|guincho|roubo|furto|batida|sinistro|franquia|vistoria|quanto fica|quanto custa|quanto sai|preco|precos|valor|valores|mensalidade|adesao|consultor|consultora|atendente|pessoa de verdade|humano|fidelidade|cobertura|cobre)\b/;

/** O que a proteção veicular não cobre: o assistente avisa com educação e não cadastra. */
const NAO_ATENDIDO =
  /\b(barco|boat|lancha|jet ?-?ski|moto aquatica|veleiro|iate|embarcacao|bicicleta|bike eletrica|patinete|de ficar em pe|monociclo|quadriciclo|aviao|helicoptero|aeronave|drone|trator|colheitadeira|maquina agricola|cavalo(?! mecanico)|animal|seguro (de vida|residencial|viagem|saude|do celular|de celular|da casa|empresarial)|plano de saude|seguro para (casa|celular|pet))\b/;

const CUMPRIMENTO =
  /^((oi+|ola|opa|e ai|eai|bom dia+|boa tarde+|boa noite+|tudo bem|td bem|tudo bom|tudo certo|salve|hello|hi|hey|good (morning|afternoon|evening)|buenas( tardes| noches)?|buenos dias|hola|alguem ai|tem alguem( ai)?|gostaria de (mais )?informacoes|quero (mais )?informacoes|informacoes|preciso de (uma )?informacao)[\s!.,?]*)+$/;

/**
 * O que a regra decide sozinha. Devolve null quando não sabe, e a IA entra.
 * Golpe e spam vêm antes de veículo: "seu carro foi sorteado, clique aqui" é spam.
 */
export function triarPorRegra(texto: string): Assunto | null {
  const t = sem(texto).replace(/\s+/g, " ");
  if (!t) return null;
  if (pedeParaSair(t)) return "sair";
  if (GOLPE.test(t)) return "golpe";
  if (SPAM.test(t)) return "spam";
  const citado = VEICULO_CITADO.test(t);
  if (MANIPULACAO.test(t)) return citado ? "protecao" : "golpe";
  if (OFENSA.test(t)) return "ofensa";
  // Representante que também quer proteger o próprio veículo ("minha NMax"): vira lead.
  if (NEGOCIO_OU_EMPREGO.test(t)) return citado && /\b(meu|minha)\b/.test(t) ? "protecao" : "fora_do_assunto";
  if (JA_E_CLIENTE.test(t)) return "protecao";
  // "bicicleta e um Onix": o carro vale; só a bicicleta: não atendemos.
  if (NAO_ATENDIDO.test(t) && !citado) return "nao_atendido";
  if (citado || ASSUNTO_DE_PROTECAO.test(t)) return "protecao";
  // Só um ano, uma placa de número ou "é 2021": parece continuação; a apresentação pergunta o resto.
  if (/^((o ano )?(e|eh|é) )?\d{2,4}([/-]\d{2,4})?[\s!.?]*$/.test(t)) return "cumprimento";
  // Só emoji, figurinha, risada ou pontuação: trata como um oi, que ganha a apresentação.
  if (!/[a-z0-9]/.test(t.replace(/\b(k+|rs+|ha(ha)+|kk+)\b/g, ""))) return "cumprimento";
  if (CUMPRIMENTO.test(t)) return "cumprimento";
  return null;
}

export type SituacaoDoContato = {
  situacao: "triagem" | "fora_do_assunto" | "spam" | "golpe" | "saiu";
  respostas: number;
  triagensComIa: number;
  /** O motivo gravado na última decisão; diz se o "não atendemos" já foi mandado. */
  motivo?: string | null;
};

export type DecisaoDaTriagem =
  | { tipo: "virar_lead" }
  | { tipo: "responder"; texto: "apresentacao" | "fora_do_assunto" | "fora_de_novo" | "nao_atendido" | "saiu"; marcar: SituacaoDoContato["situacao"] }
  | { tipo: "calar"; motivo: string; marcar: SituacaoDoContato["situacao"] };

/**
 * Com o assunto decidido, o que fazer. Spam e golpe nunca recebem resposta (responder
 * confirma que o número existe). Cada número recebe no máximo duas respostas antes
 * de virar lead, para o Prosa não cair em conversa sem fim com robô ou curioso.
 */
export function decidirTriagem(assunto: Assunto, anterior: SituacaoDoContato | null): DecisaoDaTriagem {
  // Quem pediu SAIR e escreve de novo está chamando: a conversa recomeça do zero, com a apresentação.
  const contato: SituacaoDoContato | null = anterior?.situacao === "saiu" && assunto !== "sair" ? { ...anterior, situacao: "triagem", respostas: 0, motivo: null } : anterior;
  const respostas = contato?.respostas ?? 0;
  const podeResponder = respostas < RESPOSTAS_DA_TRIAGEM;
  if (contato?.situacao === "spam" || contato?.situacao === "golpe") return { tipo: "calar", motivo: `Número marcado como ${contato.situacao}.`, marcar: contato.situacao };
  if (assunto === "sair") {
    return contato?.situacao === "saiu" ? { tipo: "calar", motivo: "Já pediu para sair.", marcar: "saiu" } : { tipo: "responder", texto: "saiu", marcar: "saiu" };
  }
  if (assunto === "spam" || assunto === "golpe") return { tipo: "calar", motivo: assunto === "spam" ? "Spam." : "Tentativa de golpe.", marcar: assunto };
  if (assunto === "ofensa") return { tipo: "calar", motivo: "Ofensa, sem assunto.", marcar: "fora_do_assunto" };
  if (assunto === "protecao") return { tipo: "virar_lead" };
  if (assunto === "cumprimento") {
    if (respostas === 0) return { tipo: "responder", texto: "apresentacao", marcar: "triagem" };
    return { tipo: "calar", motivo: "Já se apresentou; espera o cliente dizer o que precisa.", marcar: "triagem" };
  }
  if (assunto === "nao_atendido") {
    // Mesmo depois de outra recusa (o bolo), o "não atendemos" sai uma vez: é outra resposta.
    // Só conta como avisado o que foi mandado de verdade: "Assunto: nao_atendido." (respondeu)
    // ou o silêncio que veio depois dele. Um silêncio antigo, sem resposta, não trava o aviso.
    const jaAvisou = /Assunto: nao_atendido|\(nao_atendido\)/.test(contato?.motivo ?? "");
    if (!podeResponder) return { tipo: "calar", motivo: "Veículo que não atendemos, sem respostas sobrando.", marcar: "fora_do_assunto" };
    return { tipo: "responder", texto: jaAvisou ? "fora_de_novo" : "nao_atendido", marcar: "fora_do_assunto" };
  }
  // Outro assunto: a primeira resposta explica; as seguintes são curtas. Nunca fica sem resposta, até o teto do dia.
  if (!podeResponder) return { tipo: "calar", motivo: "Outro assunto, teto de respostas do dia.", marcar: "fora_do_assunto" };
  return { tipo: "responder", texto: contato?.situacao === "fora_do_assunto" ? "fora_de_novo" : "fora_do_assunto", marcar: "fora_do_assunto" };
}

/** O nome do perfil do WhatsApp só vira saudação se parecer nome de gente: letras, até 3 palavras. */
export function primeiroNomeDoContato(nomeDoPerfil: string | null | undefined): string | null {
  const limpo = (nomeDoPerfil ?? "").replace(/[^\p{L}\s'-]/gu, " ").replace(/\s+/g, " ").trim();
  if (!limpo || limpo.split(" ").length > 3) return null;
  const primeiro = limpo.split(" ")[0]!;
  if (primeiro.length < 2 || primeiro.length > 20) return null;
  if (/^(loja|ofertas?|vendas|suporte|atendimento|empresa|oficial|delivery|bolos?|doces|cliente|teste|whatsapp)$/i.test(primeiro)) return null;
  return primeiro.charAt(0).toLocaleUpperCase("pt-BR") + primeiro.slice(1).toLocaleLowerCase("pt-BR");
}

/**
 * Os textos que a triagem manda. Escritos pelo código, nunca pela IA. A
 * apresentação sai uma vez só: na segunda resposta, vai direto ao ponto.
 */
export function textoDaTriagem(
  tipo: "apresentacao" | "fora_do_assunto" | "fora_de_novo" | "nao_atendido" | "saiu",
  nome: string | null,
  agora: Date,
  jaSeApresentou = false,
): string {
  if (tipo === "saiu") return TEXTO_SAIU;
  if (tipo === "fora_de_novo") {
    return "Esse também não é com a gente. 🙂 Aqui é só proteção para carros, motos e caminhões.\n\nSe tiver um desses, me conta o modelo, o ano e a sua cidade que eu já adianto a cotação.";
  }
  if (tipo === "apresentacao") {
    return `${apresentacao(nome, agora)}\n\nPosso adiantar a sua cotação? Me conta:\n• o veículo (marca, modelo e ano)\n• a cidade onde você mora\n\n${RODAPE_DA_PRIMEIRA}`;
  }
  const oi = `${saudacaoDaHora(agora)}${nome ? `, ${nome}` : ""}! 😊\nAqui é o assistente virtual do Prosa, de proteção veicular para carros, motos e caminhões.\n\n`;
  const comeco = jaSeApresentou ? "" : oi;
  if (tipo === "fora_do_assunto") {
    return `${comeco}Esse pedido eu não consigo atender: aqui a gente cuida só da proteção de veículos. 🙂\n\nSe quiser proteger o seu carro, moto ou caminhão, é só me contar o modelo, o ano e a sua cidade.`;
  }
  return `${comeco}Por enquanto, a proteção é só para carros, motos e caminhões, então esse eu não consigo atender. 🙂\n\nSe quiser proteger um desses, é só me contar o modelo, o ano e a sua cidade.`;
}

/**
 * LGPD: quem escreve "apagar meus dados" no WhatsApp tem o cadastro e as conversas
 * apagados na hora, sem depender de ninguém, e recebe a confirmação.
 */
export function pedeParaApagar(texto: string): boolean {
  const t = texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  return /\b(apag|exclu|delet|remov|esquec)\w*\b.{0,30}\b(meus dados|meu cadastro|meu numero|meu telefone|minhas informacoes|meus registros|minhas conversas)\b/.test(t) || /^\s*lgpd\s*$/.test(t);
}

export function textoDeApagado(nome: string | null): string {
  return `Pronto${nome ? `, ${nome}` : ""}: apagamos o seu cadastro e as conversas com o Prosa. 🙂\nSe um dia quiser uma cotação, é só escrever por aqui.`;
}
