import { describe, expect, it } from "vitest";
import { esquemaEtapa, esquemaFicha } from "./ficha";

const base = {
  nome: " Marcos Lima ",
  telefone: "(11) 98765-4321",
  cidade: "Campinas",
  uf: "sp",
  veiculo_marca: "Chevrolet",
  veiculo_modelo: "Onix",
  veiculo_ano: "2019",
  temperatura: "morno",
  proximo_passo: "",
  proximo_contato_em: "",
  objecoes: "Achou caro\nJá tem seguro",
  interesses: "",
};

describe("ficha digitada", () => {
  it("normaliza nome, telefone, UF, ano, vazios e listas", () => {
    const r = esquemaFicha.parse(base);
    expect(r).toMatchObject({
      nome: "Marcos Lima",
      telefone: "+5511987654321",
      uf: "SP",
      veiculo_ano: 2019,
      proximo_passo: null,
      proximo_contato_em: null,
      objecoes: ["Achou caro", "Já tem seguro"],
      interesses: [],
    });
  });

  it("aceita cliente sem telefone (RN-04)", () => {
    expect(esquemaFicha.parse({ ...base, telefone: "" }).telefone).toBeNull();
  });

  it("recusa telefone, UF, ano e data inválidos com mensagem para a tela", () => {
    const erros = (parcial: Partial<typeof base>) => esquemaFicha.safeParse({ ...base, ...parcial }).error?.issues[0]?.message;
    expect(erros({ telefone: "123" })).toContain("Telefone inválido");
    expect(erros({ uf: "São Paulo" })).toContain("sigla");
    expect(erros({ veiculo_ano: "19" })).toContain("Ano");
    expect(erros({ proximo_contato_em: "2026-02-30" })).toBe("Data inválida.");
    expect(erros({ nome: "  " })).toBe("Diga o nome do cliente.");
  });
});

describe("RN-06: mudar de etapa", () => {
  it("perdido sem motivo é recusado", () => {
    expect(esquemaEtapa.safeParse({ etapa: "perdido", motivo_perda: null, motivo_perda_texto: "" }).success).toBe(false);
  });

  it("perdido por outro motivo exige o texto", () => {
    expect(esquemaEtapa.safeParse({ etapa: "perdido", motivo_perda: "outro", motivo_perda_texto: "" }).success).toBe(false);
    expect(esquemaEtapa.safeParse({ etapa: "perdido", motivo_perda: "outro", motivo_perda_texto: "Mudou de cidade" }).success).toBe(true);
  });

  it("etapa ativa não precisa de motivo", () => {
    expect(esquemaEtapa.safeParse({ etapa: "negociando", motivo_perda: null, motivo_perda_texto: "" }).success).toBe(true);
  });
});
