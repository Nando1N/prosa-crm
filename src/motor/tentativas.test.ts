import { describe, expect, it } from "vitest";
import { entradaBloqueada, ERROS_POR_EMAIL, ERROS_POR_IP, ipDoPedido } from "./tentativas";

describe("limite de tentativas de senha", () => {
  it("bloqueia no 5º erro do mesmo e-mail ou no 20º do mesmo IP", () => {
    expect(entradaBloqueada(ERROS_POR_EMAIL - 1, 0)).toBe(false);
    expect(entradaBloqueada(ERROS_POR_EMAIL, 0)).toBe(true);
    expect(entradaBloqueada(0, ERROS_POR_IP)).toBe(true);
  });
  it("o IP é o primeiro do x-forwarded-for", () => {
    expect(ipDoPedido("203.0.113.7, 10.0.0.1", null)).toBe("203.0.113.7");
    expect(ipDoPedido(null, "198.51.100.2")).toBe("198.51.100.2");
    expect(ipDoPedido(null, null)).toBe("desconhecido");
  });
});
