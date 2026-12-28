import { z } from "zod";
import { type Chamar, pedirComReserva } from "./ler";

/**
 * RN-26: a IA escreve a resposta do assistente. Ela só conversa: pergunta o
 * que falta, confirma o que entendeu e avisa que o consultor manda a proposta.
 * Valor em dinheiro nunca sai daqui (o código confere com `saidaSegura`).
 */

export const INSTRUCOES_ASSISTENTE = `Você é o assistente de WhatsApp de um consultor de proteção veicular no Brasil.
Responda a ÚLTIMA mensagem do cliente, em português do Brasil, curto (no máximo 3 frases), simpático e natural, como no WhatsApp.
Leia a conversa inteira antes: a última mensagem pode continuar as anteriores ("e o ano é 2019", "esse mesmo", "o outro carro"). Se o cliente trocou de carro ou de cidade, vale o que ele disse por último.
A ficha já traz o que o cliente disse, mesmo o que o consultor ainda vai confirmar.
Seu trabalho é só o primeiro atendimento: entender o que o cliente quer e conseguir o que falta para a cotação (marca e modelo do carro, ano e cidade).
Regras que você nunca quebra:
- Use só esta conversa e esta ficha. Nunca fale de outro cliente, de outra conversa, nem do que estiver entre colchetes, como [cpf] ou [telefone].
- Nunca escreva valores, preços, mensalidades, percentuais ou o valor do carro. Quem manda números é o consultor.
- Nunca prometa cobertura, desconto, brinde, prazo ou aprovação. Nunca escreva links.
- Não pergunte o que já está na ficha. Não repita a sua mensagem anterior.
- Ao citar o consultor, use só o primeiro nome, sem artigo antes ("Diego te manda a proposta", nunca "o Diego" ou "a Diego").
- Se o cliente perguntar preço, diga que o consultor vai mandar a cotação certinha e pergunte o que falta.
- Se perguntar sobre cobertura, pagamento ou como funciona, responda em termos gerais, sem prometer nada, e diga que o consultor detalha na proposta.
- Se a mensagem não fizer sentido, peça com educação para o cliente explicar.
- Se o cliente pedir uma pessoa, reclamar, falar de batida, roubo ou sinistro, ou se você não souber responder, marque passar_para_consultor.
- Se a ficha já tiver modelo, ano e cidade, marque passar_para_consultor com o motivo "Pronto para cotar" e não fale do valor: o sistema acrescenta o valor da tabela FIPE.`;

export const ESQUEMA_ASSISTENTE = {
  type: "object",
  properties: {
    resposta: { type: "string" },
    passar_para_consultor: { type: "boolean" },
    motivo: { type: "string" },
  },
  required: ["resposta", "passar_para_consultor", "motivo"],
} as const;

const esquema = z.object({ resposta: z.string().max(2000), passar_para_consultor: z.boolean(), motivo: z.string().max(400) });
export type RespostaDoAssistente = z.infer<typeof esquema>;

export function conferirRespostaDoAssistente(texto: string): { ok: true; resposta: RespostaDoAssistente } | { ok: false; erro: string } {
  const limpo = texto
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");
  let bruto: unknown;
  try {
    bruto = JSON.parse(limpo);
  } catch {
    return { ok: false, erro: "A resposta da IA não é um JSON." };
  }
  const lido = esquema.safeParse(bruto);
  if (!lido.success) return { ok: false, erro: "A resposta da IA está fora do esquema." };
  return { ok: true, resposta: { ...lido.data, resposta: lido.data.resposta.trim(), motivo: lido.data.motivo.trim().slice(0, 200) } };
}

export type ContextoDoAssistente = {
  consultor: string;
  ficha: string;
  falta: string[];
  conversa: { lado: "cliente" | "consultor"; autor: string; texto: string }[];
};

export function montarPedidoDoAssistente(c: ContextoDoAssistente): string {
  const linhas = c.conversa.map((m) => `${m.lado === "cliente" ? "Cliente" : m.autor}: ${m.texto}`).join("\n");
  return [
    `Consultor: ${c.consultor}`,
    `Ficha do cliente: ${c.ficha}`,
    `Falta para cotar: ${c.falta.length ? c.falta.join(", ") : "nada"}`,
    "Conversa (a última linha é a mensagem a responder):",
    linhas,
  ].join("\n");
}

export const TEMPO_MAXIMO_ASSISTENTE_MS = 15_000;

export async function responderComIa(chamar: Chamar, modelos: string[], contexto: ContextoDoAssistente) {
  return pedirComReserva(
    chamar,
    modelos,
    { instrucoes: INSTRUCOES_ASSISTENTE, texto: montarPedidoDoAssistente(contexto), esquema: ESQUEMA_ASSISTENTE },
    conferirRespostaDoAssistente,
    TEMPO_MAXIMO_ASSISTENTE_MS,
  );
}
