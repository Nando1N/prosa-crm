import { describe, expect, it } from "vitest";
import { contarDias, diaEmSaoPaulo, diasEntre, eDiaValido, hojeEmSaoPaulo, somarDias } from "./datas";

describe("datas em São Paulo", () => {
  it("às 22h30 de São Paulo ainda é hoje, embora em UTC já seja amanhã", () => {
    expect(hojeEmSaoPaulo(new Date("2026-12-27T01:30:00Z"))).toBe("2026-12-26");
  });

  it("à meia-noite e meia de São Paulo já é o dia seguinte", () => {
    expect(hojeEmSaoPaulo(new Date("2026-12-27T03:30:00Z"))).toBe("2026-12-27");
  });

  it("entende instante com fuso", () => {
    expect(diaEmSaoPaulo("2026-12-25T23:59:00-03:00")).toBe("2026-12-25");
  });

  it("recusa data inválida", () => {
    expect(() => diaEmSaoPaulo("ontem")).toThrow();
  });

  it("conta dias de calendário, atravessando mês e ano", () => {
    expect(diasEntre("2026-12-30", "2027-01-02")).toBe(3);
    expect(diasEntre("2026-12-26", "2026-12-24")).toBe(-2);
    expect(somarDias("2026-12-30", 3)).toBe("2027-01-02");
  });

  it("valida o formato do dia", () => {
    expect(eDiaValido("2026-12-26")).toBe(true);
    expect(eDiaValido("2026-02-30")).toBe(false);
    expect(eDiaValido("26/12/2026")).toBe(false);
  });

  it("escreve dias no singular e no plural", () => {
    expect(contarDias(1)).toBe("1 dia");
    expect(contarDias(3)).toBe("3 dias");
  });
});
