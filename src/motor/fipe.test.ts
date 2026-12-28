import { describe, expect, it } from "vitest";
import { acharMarca, acharVersoes, chaveDoCarro, cotar, faixaDosPrecos, lerPreco, linhaDaTabela, textoDaCotacao, textoDaFaixa } from "./fipe";

const marcas = [
  { codigo: "23", nome: "GM - Chevrolet" },
  { codigo: "56", nome: "Toyota" },
  { codigo: "59", nome: "VW - VolksWagen" },
  { codigo: "21", nome: "Fiat" },
];

describe("RN-28 · achar a marca", () => {
  it("pelo nome, com apelidos", () => {
    expect(acharMarca(marcas, "Toyota", "Corolla")?.codigo).toBe("56");
    expect(acharMarca(marcas, "Chevrolet", "Onix")?.codigo).toBe("23");
    expect(acharMarca(marcas, "VW", "Gol")?.codigo).toBe("59");
  });

  it("pelo modelo, quando o cliente só disse o carro", () => {
    expect(acharMarca(marcas, null, "Onix LT")?.codigo).toBe("23");
    expect(acharMarca(marcas, null, "corolla")?.codigo).toBe("56");
    expect(acharMarca(marcas, null, "Carro estranho")).toBeNull();
  });
});

describe("RN-28 · achar as versões do ano", () => {
  const modelos2022 = [
    { codigo: "9300", nome: "Corolla ALTIS/A.Premiu. 2.0 Flex 16V Aut" },
    { codigo: "9325", nome: "Corolla Cross XR 2.0 16V Flex Aut." },
    { codigo: "8839", nome: "Corolla GLi 2.0 16V Flex Aut." },
    { codigo: "5194", nome: "Corolla XEi 2.0 Flex 16V Aut." },
    { codigo: "1", nome: "Etios HB X 1.3 Flex 16V 5p Mec." },
  ];

  it("Corolla não traz o Corolla Cross", () => {
    expect(acharVersoes(modelos2022, "Corolla").map((v) => v.codigo)).toEqual(["9300", "8839", "5194"]);
  });

  it("com a versão, afunila; com Cross, traz o Cross", () => {
    expect(acharVersoes(modelos2022, "Corolla XEi").map((v) => v.codigo)).toEqual(["5194"]);
    expect(acharVersoes(modelos2022, "corolla cross").map((v) => v.codigo)).toEqual(["9325"]);
  });

  it("ignora maiúsculas e acentos", () => {
    expect(acharVersoes([{ codigo: "2", nome: "ONIX HATCH LT 1.0 8V FlexPower 5p Mec." }], "onix")).toHaveLength(1);
  });
});

describe("RN-28 · preço, faixa e cotação", () => {
  it("lê o preço da FIPE", () => {
    expect(lerPreco("R$ 129.077,00")).toBe(129077);
    expect(lerPreco("sem preço")).toBeNull();
  });

  it("faixa de várias versões; descrição quando há uma só", () => {
    const f = faixaDosPrecos([
      { valor: 129077, modelo: "ALTIS", referencia: "dezembro de 2026" },
      { valor: 112000, modelo: "GLi", referencia: "dezembro de 2026" },
    ]);
    expect(f).toEqual({ minimo: 112000, maximo: 129077, versoes: 2, referencia: "dezembro de 2026", descricao: null });
    expect(textoDaFaixa(f!).replace(/\s/g, " ")).toBe("R$ 112.000 a R$ 129.077");
    expect(faixaDosPrecos([])).toBeNull();
  });

  const tabela = [
    { ate_valor: 50000, mensalidade: 129, adesao: 250 },
    { ate_valor: 120000, mensalidade: 219, adesao: 350 },
    { ate_valor: 200000, mensalidade: 329, adesao: 450 },
  ];

  it("a mensalidade é a da faixa da tabela em que o carro cai", () => {
    expect(linhaDaTabela(tabela, 129077)?.mensalidade).toBe(329);
    expect(linhaDaTabela(tabela, 300000)).toBeNull();
    const c = cotar(tabela, { minimo: 112000, maximo: 129077 });
    expect(c).toEqual({ mensalidadeMin: 219, mensalidadeMax: 329, adesao: 450 });
    expect(textoDaCotacao(c!).replace(/\s/g, " ")).toBe("R$ 219 a R$ 329 por mês + adesão de R$ 450");
  });

  it("a chave do carro muda quando o carro muda", () => {
    expect(chaveDoCarro("Toyota", "Corolla", 2022)).toBe("toyota|corolla|2022");
    expect(chaveDoCarro(null, "Corolla", null)).toBeNull();
  });
});

describe("RN-28 · proposta pronta", () => {
  it("monta a mensagem com a FIPE e a cotação", async () => {
    const { propostaPronta } = await import("./fipe");
    const texto = propostaPronta("Rafael Souza", "Corolla 2022", { minimo: 129077, maximo: 129077, referencia: "dezembro de 2026" }, { mensalidadeMin: 289, mensalidadeMax: 289, adesao: 400 });
    expect(texto.replace(/\s/g, " ")).toBe("Oi, Rafael! Pela tabela FIPE de dezembro de 2026, o seu Corolla 2022 vale R$ 129.077. A proteção fica em R$ 289 por mês + adesão de R$ 400. Posso te mandar o que está coberto?");
  });
});
