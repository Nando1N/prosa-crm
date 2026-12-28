import { describe, expect, it } from "vitest";
import { avisoDaCota, JANELA_DA_COTA_DO_GOOGLE_MIN } from "./cota";

const agora = new Date("2026-12-28T18:00:00Z");
const minutosAtras = (m: number) => new Date(agora.getTime() - m * 60000);
const base = { usadas: 3, limite: 40, ultimaFalhaDeCota: null, ultimoSucesso: minutosAtras(5) };

describe("RN-31: aviso de cota da IA", () => {
  it("não avisa nada com cota sobrando e sem falha do Google", () => {
    expect(avisoDaCota(base, agora)).toBeNull();
  });

  it("avisa a cota pessoal quando as leituras do dia acabam, com o limite e quando volta", () => {
    const aviso = avisoDaCota({ ...base, usadas: 40 }, agora);
    expect(aviso?.tipo).toBe("pessoal");
    expect(aviso?.titulo).toContain("Não é falha do Prosa");
    expect(aviso?.texto).toContain("40 leituras");
    expect(aviso?.texto).toContain("meia-noite");
  });

  it("com limite zero (IA desligada por limite), não fala em cota pessoal", () => {
    expect(avisoDaCota({ ...base, usadas: 0, limite: 0 }, agora)).toBeNull();
  });

  it("avisa a cota do Google quando a última falha de cota é mais nova que a última leitura boa", () => {
    const aviso = avisoDaCota({ ...base, ultimaFalhaDeCota: minutosAtras(2), ultimoSucesso: minutosAtras(10) }, agora);
    expect(aviso?.tipo).toBe("google");
    expect(aviso?.titulo).toContain("Não é falha do Prosa");
    expect(aviso?.texto).toContain("Ler de novo");
  });

  it("some quando uma leitura boa acontece depois da falha", () => {
    expect(avisoDaCota({ ...base, ultimaFalhaDeCota: minutosAtras(10), ultimoSucesso: minutosAtras(2) }, agora)).toBeNull();
  });

  it("some depois da janela, mesmo sem leitura boa", () => {
    const velha = minutosAtras(JANELA_DA_COTA_DO_GOOGLE_MIN + 1);
    expect(avisoDaCota({ ...base, ultimaFalhaDeCota: velha, ultimoSucesso: null }, agora)).toBeNull();
    expect(avisoDaCota({ ...base, ultimaFalhaDeCota: minutosAtras(1), ultimoSucesso: null }, agora)?.tipo).toBe("google");
  });

  it("a cota pessoal tem prioridade: é a que a pessoa resolve esperando o dia virar", () => {
    const aviso = avisoDaCota({ ...base, usadas: 41, ultimaFalhaDeCota: minutosAtras(1), ultimoSucesso: null }, agora);
    expect(aviso?.tipo).toBe("pessoal");
  });
});
