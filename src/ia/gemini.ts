import "server-only";
import { ApiError, GoogleGenAI } from "@google/genai";
import { type Chamar, ErroDoProvedor } from "./ler";

/** Modelos em ordem de preferência. O segundo entra quando a cota do primeiro acaba. */
export function modelosDaIa(): string[] {
  const principal = process.env.GEMINI_MODELO || "gemini-flash-latest";
  const reserva = process.env.GEMINI_MODELO_RESERVA || "gemini-flash-lite-latest";
  return principal === reserva ? [principal] : [principal, reserva];
}

export function iaConfigurada(): boolean {
  return Boolean(process.env.GEMINI_API_KEY);
}

let cliente: GoogleGenAI | null = null;

/** A chamada de verdade ao Gemini. Só roda no servidor; a chave nunca vai ao navegador. */
export const chamarGemini: Chamar = async (modelo, pedido, sinal) => {
  const chave = process.env.GEMINI_API_KEY;
  if (!chave) throw new ErroDoProvedor("Sem chave da IA.", 401);
  cliente ??= new GoogleGenAI({ apiKey: chave });

  const partes: { text?: string; inlineData?: { data: string; mimeType: string } }[] = [{ text: pedido.texto }];
  if (pedido.audio) partes.push({ inlineData: { data: pedido.audio.base64, mimeType: pedido.audio.tipo } });

  try {
    const resposta = await cliente.models.generateContent({
      model: modelo,
      contents: [{ role: "user", parts: partes }],
      config: {
        systemInstruction: pedido.instrucoes,
        responseMimeType: "application/json",
        responseJsonSchema: pedido.esquema,
        temperature: 0.2,
        abortSignal: sinal,
      },
    });
    return resposta.text ?? "";
  } catch (e) {
    if (e instanceof ApiError) throw new ErroDoProvedor(e.message, e.status);
    throw e;
  }
};
