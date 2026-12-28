import { z } from "zod";
import { normalizarTelefone } from "./telefone";

/** Campos que mais de um formulário usa, com as mensagens que a tela mostra. */

export const textoOpcional = (maximo: number) =>
  z
    .string()
    .trim()
    .max(maximo, `Use no máximo ${maximo} caracteres.`)
    .transform((t) => (t === "" ? null : t));

/** Vazio vira null; o resto precisa ser um telefone brasileiro, e sai como `+55…`. */
export const telefoneOpcional = z
  .string()
  .trim()
  .transform((t, ctx) => {
    if (t === "") return null;
    const normalizado = normalizarTelefone(t);
    if (!normalizado) {
      ctx.addIssue({ code: "custom", message: "Telefone inválido. Use DDD e número, como (11) 98765-4321." });
      return z.NEVER;
    }
    return normalizado;
  });
