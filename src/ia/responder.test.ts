import { describe, expect, it } from "vitest";
import { conferirRespostaDoAssistente, montarPedidoDoAssistente } from "./responder";

describe("RN-26 · resposta do assistente", () => {
  it("aceita o JSON do esquema, até dentro de bloco de código", () => {
    const r = conferirRespostaDoAssistente('```json\n{"resposta":" Show! Qual o ano? ","passar_para_consultor":false,"motivo":""}\n```');
    expect(r).toEqual({ ok: true, resposta: { resposta: "Show! Qual o ano?", passar_para_consultor: false, motivo: "" } });
  });

  it("recusa o que não é JSON ou está fora do esquema", () => {
    expect(conferirRespostaDoAssistente("oi").ok).toBe(false);
    expect(conferirRespostaDoAssistente('{"resposta":"oi"}').ok).toBe(false);
  });

  it("o pedido leva a ficha, o que falta e a conversa, com a última mensagem no fim", () => {
    const texto = montarPedidoDoAssistente({
      consultor: "Diego Martins",
      ficha: "nome Rafael; carro Corolla",
      falta: ["ano", "cidade"],
      conversa: [
        { lado: "consultor", autor: "Assistente", texto: "Oi!" },
        { lado: "cliente", autor: "Rafael", texto: "quanto fica?" },
      ],
    });
    expect(texto).toContain("Falta para cotar: ano, cidade");
    expect(texto.trim().endsWith("Cliente: quanto fica?")).toBe(true);
  });
});
