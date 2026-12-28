import { describe, expect, it } from "vitest";
import { CAMPOS_DA_FICHA, erroAntesDoPasso, passoDoCampo, PASSOS_DO_CADASTRO } from "./ficha";

const vazia: Record<string, string> = { ...Object.fromEntries(CAMPOS_DA_FICHA.map((c) => [c, ""])), temperatura: "morno" };

describe("cadastro em passos", () => {
  it("cada campo da ficha está em um passo, e em um só", () => {
    expect(PASSOS_DO_CADASTRO.flatMap((p) => [...p.campos]).sort()).toEqual([...CAMPOS_DA_FICHA].sort());
  });

  it("sem nome não passa do primeiro passo", () => {
    expect(erroAntesDoPasso(vazia, 1)).toEqual({ erro: "Diga o nome do cliente.", campo: "nome" });
  });

  it("só o nome basta para ir até o fim", () => {
    expect(erroAntesDoPasso({ ...vazia, nome: "Ana" }, 3)).toBeNull();
  });

  it("erro de um passo que ainda não veio não trava os anteriores", () => {
    const ficha = { ...vazia, nome: "Ana", veiculo_ano: "19" };
    expect(erroAntesDoPasso(ficha, 1)).toBeNull();
    expect(erroAntesDoPasso(ficha, 2)?.campo).toBe("veiculo_ano");
  });

  it("acha o passo de cada campo, e campo desconhecido cai no primeiro", () => {
    expect(passoDoCampo("telefone")).toBe(0);
    expect(passoDoCampo("veiculo_ano")).toBe(1);
    expect(passoDoCampo("objecoes")).toBe(2);
    expect(passoDoCampo("consultor_id")).toBe(0);
  });
});
