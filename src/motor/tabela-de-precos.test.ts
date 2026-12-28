import { describe, expect, it } from "vitest";
import { lerTabela, MAXIMO_DE_FAIXAS } from "./tabela-de-precos";

const faixa = (ate_valor: string, mensalidade = "99", adesao = "200") => ({ ate_valor, mensalidade, adesao });

describe("RN-36 · Tabela de preços", () => {
  it("lê com ponto de milhar e põe em ordem", () => {
    expect(lerTabela([faixa("50.000", "129", "0"), faixa("30.000")])).toEqual({
      tabela: [
        { ate_valor: 30000, mensalidade: 99, adesao: 200 },
        { ate_valor: 50000, mensalidade: 129, adesao: 0 },
      ],
    });
  });
  it("aponta o campo errado", () => {
    expect(lerTabela([faixa("")])).toMatchObject({ campo: "ate_valor-0" });
    expect(lerTabela([faixa("30.000"), faixa("50.000", "0")])).toMatchObject({ campo: "mensalidade-1" });
    expect(lerTabela([faixa("30.000", "99", "")])).toMatchObject({ campo: "adesao-0" });
    expect(lerTabela([faixa("30.000"), faixa("30000")])).toMatchObject({ campo: "ate_valor-1" });
  });
  it("não aceita tabela vazia nem grande demais", () => {
    expect(lerTabela([])).toMatchObject({ erro: expect.any(String) });
    expect(lerTabela(Array.from({ length: MAXIMO_DE_FAIXAS + 1 }, (_, i) => faixa(String(i + 1))))).toMatchObject({ erro: expect.any(String) });
  });
});
