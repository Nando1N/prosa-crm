import { describe, expect, it } from "vitest";
import { conferirFicha, esquemaEtapa, esquemaFicha, GRUPOS_DA_FICHA, preenchimento } from "./ficha";

const base = {
  nome: " Marcos Lima ",
  telefone: "(11) 98765-4321",
  email: "Marcos@Exemplo.com",
  cidade: "Campinas",
  uf: "sp",
  veiculo_marca: "Chevrolet",
  veiculo_modelo: "Onix",
  veiculo_ano: "2019",
  veiculo_placa: "abc-1d23",
  veiculo_cor: "",
  veiculo_uso: "aplicativo",
  origem: "indicacao",
  temperatura: "morno",
  proximo_passo: "",
  proximo_contato_em: "",
  proximo_contato_hora: "",
  observacoes: "",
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
      email: "marcos@exemplo.com",
      veiculo_placa: "ABC1D23",
      veiculo_cor: null,
      veiculo_uso: "aplicativo",
      origem: "indicacao",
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
    expect(erros({ email: "marcos@" })).toContain("E-mail inválido");
    expect(erros({ veiculo_placa: "AB1" })).toContain("Placa inválida");
    expect(erros({ origem: "lua" })).toContain("de onde");
    expect(erros({ nome: "  " })).toBe("Diga o nome do cliente.");
  });
});

describe("RN-41: a ficha por partes", () => {
  it("cada grupo confere só o que é dele", () => {
    expect(conferirFicha(GRUPOS_DA_FICHA.veiculo, { ...base, nome: "" }).dados).toEqual({
      veiculo_marca: "Chevrolet",
      veiculo_modelo: "Onix",
      veiculo_ano: 2019,
      veiculo_placa: "ABC1D23",
      veiculo_cor: null,
      veiculo_uso: "aplicativo",
    });
    expect(conferirFicha(GRUPOS_DA_FICHA.contato, { ...base, nome: "" })).toEqual({ erro: "Diga o nome do cliente.", campo: "nome" });
  });

  it("hora pede o dia (RN-09)", () => {
    expect(conferirFicha(GRUPOS_DA_FICHA.retorno, { ...base, proximo_contato_hora: "14:30" })).toMatchObject({ campo: "proximo_contato_em" });
    expect(conferirFicha(GRUPOS_DA_FICHA.retorno, { ...base, proximo_contato_em: "2026-12-30", proximo_contato_hora: "14:30" }).dados?.proximo_contato_hora).toBe("14:30");
  });

  it("diz o que falta, e cliente decidido não precisa de retorno", () => {
    const ficha = { telefone: "+5511987654321", veiculo_modelo: "Onix", veiculo_ano: 2019, cidade: "Campinas", veiculo_placa: null, email: "a@b.co", origem: "indicacao", proximo_contato_em: null };
    expect(preenchimento(ficha, true)).toEqual({ feitos: 6, total: 8, faltam: ["veiculo_placa", "proximo_contato_em"] });
    expect(preenchimento(ficha, false)).toEqual({ feitos: 6, total: 7, faltam: ["veiculo_placa"] });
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
