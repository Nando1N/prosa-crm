import { describe, expect, it } from "vitest";
import { faltaNaFicha, fraseDoQueFalta } from "./falta-na-ficha";

const vazia = { etapa: "novo" as const, telefone: null, cidade: null, veiculoMarca: null, veiculoModelo: null, veiculoAno: null, fipeMaximo: null, proximoPasso: null, proximoContatoEm: null };

describe("o que falta na ficha (RN-38)", () => {
  it("ficha vazia pede o básico para cotar", () => {
    expect(faltaNaFicha(vazia).map((f) => f.campo)).toEqual(["telefone", "veiculoModelo", "veiculoAno", "cidade", "proximoContatoEm"]);
  });
  it("com modelo e ano, pede a FIPE; nada falta quando está completa", () => {
    const quase = { ...vazia, telefone: "11999990000", cidade: "Santos", veiculoMarca: "Toyota", veiculoModelo: "Corolla", veiculoAno: 2021, proximoContatoEm: "2026-12-30" };
    expect(faltaNaFicha(quase).map((f) => f.campo)).toEqual(["fipe"]);
    expect(fraseDoQueFalta(faltaNaFicha({ ...quase, fipeMaximo: 120000 }))).toBe("Ficha completa para cotar. ✅");
  });
  it("fechado e perdido não cobram próximo contato", () => {
    expect(faltaNaFicha({ ...vazia, etapa: "fechado" }).map((f) => f.campo)).not.toContain("proximoContatoEm");
  });
  it("a frase lista o que falta", () => {
    expect(fraseDoQueFalta(faltaNaFicha({ ...vazia, telefone: "1", cidade: "Santos", veiculoModelo: "Onix", veiculoMarca: "Chevrolet", proximoContatoEm: "2026-12-30" }))).toBe(
      "Ainda falta saber: ano do veículo. Quando souber, me conte aqui que eu preencho.",
    );
  });
});
