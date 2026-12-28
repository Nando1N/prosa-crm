import { describe, expect, it } from "vitest";
import { cursorDepoisDe, lerReais, mascarar } from "./mascaras";
import { normalizarTelefone } from "./telefone";

describe("máscara de telefone", () => {
  it.each([
    ["", ""],
    ["1", "(1"],
    ["119", "(11) 9"],
    ["11987654321", "(11) 98765-4321"],
    ["1134567890", "(11) 3456-7890"],
    ["+55 11 98765-4321", "(11) 98765-4321"],
    ["5511987654321", "(11) 98765-4321"],
    ["011987654321", "(11) 98765-4321"],
    ["119876543219999", "(11) 98765-4321"],
    ["abc", ""],
  ])("%s vira %s", (de, para) => expect(mascarar("telefone", de)).toBe(para));

  it("DDD 55 (Santa Maria, RS) não é confundido com o código do país", () => {
    expect(mascarar("telefone", "55987654321")).toBe("(55) 98765-4321");
  });

  it("digitar tecla por tecla chega num número que o cadastro aceita", () => {
    let campo = "";
    for (const tecla of "11987654321") campo = mascarar("telefone", campo + tecla);
    expect(campo).toBe("(11) 98765-4321");
    expect(normalizarTelefone(campo)).toBe("+5511987654321");
  });

  it("mascarar de novo não muda nada", () => {
    const uma = mascarar("telefone", "11987654321");
    expect(mascarar("telefone", uma)).toBe(uma);
  });
});

describe("números", () => {
  it("ano fica com quatro dígitos", () => expect(mascarar("ano", "20199a")).toBe("2019"));
  it("reais ganham o ponto do milhar", () => {
    expect(mascarar("reais", "80000")).toBe("80.000");
    expect(mascarar("reais", "0150")).toBe("150");
    expect(mascarar("reais", "1500000")).toBe("1.500.000");
  });
  it("lê de volta o que a máscara escreveu", () => {
    expect(lerReais("80.000")).toBe(80000);
    expect(lerReais("189")).toBe(189);
    expect(lerReais("")).toBeNull();
    expect(lerReais("1.50")).toBeNull();
  });
});

it("o cursor fica depois do mesmo dígito, e não pula para o fim", () => {
  expect(cursorDepoisDe("(11) 98765-4321", 3)).toBe(6);
  expect(cursorDepoisDe("(11) 98765-4321", 0)).toBe(0);
  expect(cursorDepoisDe("(11) 9", 9)).toBe(6);
});
