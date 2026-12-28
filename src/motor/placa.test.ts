import { describe, expect, it } from "vitest";
import { mascarar } from "./mascaras";
import { formatarPlaca, normalizarPlaca } from "./placa";

describe("placa", () => {
  it("aceita a antiga e a Mercosul, com ou sem traço, e guarda sem", () => {
    expect(normalizarPlaca("abc-1234")).toBe("ABC1234");
    expect(normalizarPlaca(" abc1d23 ")).toBe("ABC1D23");
  });
  it("recusa o que não é placa", () => {
    for (const ruim of ["", "ABC123", "AB12345", "ABCD123", "ABC12345"]) expect(normalizarPlaca(ruim)).toBeNull();
  });
  it("mostra a antiga com traço e a Mercosul sem", () => {
    expect(formatarPlaca("ABC1234")).toBe("ABC-1234");
    expect(formatarPlaca("ABC1D23")).toBe("ABC1D23");
  });
  it("a máscara arruma enquanto se digita", () => {
    expect(["a", "abc", "abc1", "abc12", "abc1d", "abc1d23x"].map((t) => mascarar("placa", t))).toEqual(["A", "ABC", "ABC1", "ABC-12", "ABC1D", "ABC1D23"]);
  });
});
