import { describe, expect, it } from "vitest";
import { fatiasDoPeriodo, lerPeriodo, periodoAnterior, periodoDe, ultimoDoMes } from "./periodos";

const HOJE = "2026-12-28";

describe("RN-32 · período", () => {
  it.each([
    ["hoje", HOJE, HOJE],
    ["7d", "2026-12-22", HOJE],
    ["30d", "2026-11-29", HOJE],
    ["90d", "2026-09-30", HOJE],
    ["mes", "2026-12-01", HOJE],
    ["mes_passado", "2026-11-01", "2026-11-30"],
  ] as const)("%s vai de %s a %s", (tipo, inicio, fim) => expect(periodoDe(tipo, HOJE)).toEqual({ inicio, fim }));

  it("janeiro olha para dezembro do ano anterior", () => {
    expect(periodoDe("mes_passado", "2027-01-10")).toEqual({ inicio: "2026-12-01", fim: "2026-12-31" });
  });
});

describe("RN-32 · com quem se compara", () => {
  it("este mês compara com os mesmos dias do mês passado", () => {
    expect(periodoAnterior("mes", periodoDe("mes", HOJE))).toEqual({ inicio: "2026-11-01", fim: "2026-11-28" });
  });
  it("31 de março compara com fevereiro inteiro, sem inventar dia", () => {
    expect(periodoAnterior("mes", periodoDe("mes", "2026-03-31"))).toEqual({ inicio: "2026-02-01", fim: "2026-02-28" });
  });
  it("mês passado compara com o mês cheio de antes", () => {
    expect(periodoAnterior("mes_passado", periodoDe("mes_passado", HOJE))).toEqual({ inicio: "2026-10-01", fim: "2026-10-31" });
  });
  it("7 dias compara com os 7 de antes, sem repetir dia", () => {
    expect(periodoAnterior("7d", periodoDe("7d", HOJE))).toEqual({ inicio: "2026-12-15", fim: "2026-12-21" });
  });
});

describe("RN-32 · o que vem do endereço", () => {
  it("datas escolhidas valem, e o futuro é cortado em hoje", () => {
    expect(lerPeriodo({ periodo: "livre", de: "2026-12-20", ate: "2027-01-15" }, HOJE)).toMatchObject({ tipo: "livre", periodo: { inicio: "2026-12-20", fim: HOJE } });
  });
  it.each([
    {},
    { periodo: "xyz" },
    { periodo: "livre" },
    { periodo: "livre", de: "2026-12-20", ate: "2026-12-10" },
    { periodo: "livre", de: "2026-02-31", ate: HOJE },
    { periodo: "livre", de: "2020-01-01", ate: HOJE },
    { periodo: ["7d", "30d"] },
  ])("%j volta para este mês", (parametros) => expect(lerPeriodo(parametros, HOJE).tipo).toBe("mes"));
});

describe("fatias do gráfico", () => {
  it("até duas semanas, um ponto por dia", () => {
    const dias = fatiasDoPeriodo(periodoDe("7d", HOJE));
    expect(dias).toHaveLength(7);
    expect(dias[0]).toEqual({ inicio: "2026-12-22", fim: "2026-12-22" });
  });
  it("depois, por semana, sem passar das pontas do período", () => {
    const semanas = fatiasDoPeriodo(periodoDe("mes", HOJE));
    expect(semanas).toHaveLength(5);
    expect(semanas[0]).toEqual({ inicio: "2026-12-01", fim: "2026-12-06" });
    expect(semanas.at(-1)).toEqual({ inicio: HOJE, fim: HOJE });
  });
});

it("último dia do mês, com ano bissexto", () => {
  expect(ultimoDoMes("2028-02-10")).toBe("2028-02-29");
  expect(ultimoDoMes("2026-12-28")).toBe("2026-12-31");
});
