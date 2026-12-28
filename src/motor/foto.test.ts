import { describe, expect, it } from "vitest";
import { areaDoRecorte, enderecoDaFoto, tipoDaFoto } from "./foto";

describe("RN-43 · Foto da pessoa", () => {
  it("reconhece a imagem pelos bytes, e recusa o que só tem nome de imagem", () => {
    expect(tipoDaFoto(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe("image/jpeg");
    expect(tipoDaFoto(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe("image/png");
    expect(tipoDaFoto(new TextEncoder().encode("RIFF0000WEBPVP8 "))).toBe("image/webp");
    expect(tipoDaFoto(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
    expect(tipoDaFoto(new Uint8Array())).toBeNull();
  });

  it("o endereço muda quando a foto muda", () => {
    expect(enderecoDaFoto("a", null)).toBeNull();
    expect(enderecoDaFoto("a", "2026-12-28T12:00:00Z")).not.toBe(enderecoDaFoto("a", "2026-12-28T12:00:01Z"));
  });

  it("o recorte começa no meio e nunca sai da imagem", () => {
    expect(areaDoRecorte(400, 200, { zoom: 1, x: 0, y: 0 })).toEqual({ lado: 200, x: 100, y: 0 });
    expect(areaDoRecorte(400, 200, { zoom: 2, x: 5, y: -5 })).toEqual({ lado: 100, x: 300, y: 0 });
  });
});
