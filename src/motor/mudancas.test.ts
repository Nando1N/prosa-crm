import { describe, expect, it } from "vitest";
import { type ContextoDaLeitura, type FichaAtual, MOTIVO, separarMudancas, type SugestaoDaIa, trechoEstaNaConversa } from "./mudancas";

const CONVERSA = `25/12/2026 09:14 - Rafael: Bom dia! Qual o carro?
25/12/2026 09:20 - Marcos: É um Onix 2019, moro em Campinas
25/12/2026 09:21 - Marcos: Achei meio salgado essa adesão
25/12/2026 09:22 - Marcos: me chama sexta que eu vejo com minha esposa
25/12/2026 09:23 - Marcos: meu outro número é 11 98765-4321
25/12/2026 09:24 - Marcos: Fechado, pode mandar o boleto
25/12/2026 09:25 - Marcos: Na verdade desisti, vou ficar com o seguro`;

const FICHA_VAZIA: FichaAtual = {
  nome: "Marcos",
  telefone: "+5511912345678",
  cidade: null,
  uf: null,
  veiculo_marca: null,
  veiculo_modelo: null,
  veiculo_ano: null,
  etapa: "conversando",
  motivo_perda: null,
  temperatura: "morno",
  objecoes: [],
  interesses: [],
  proximo_passo: null,
  proximo_contato_em: null,
};

const CONTEXTO: ContextoDaLeitura = { hoje: "2026-12-26", temperaturaManualEm: null, conversaMaisNovaEm: "2026-12-25T09:25:00-03:00" };

function uma(sugestao: Partial<SugestaoDaIa> & Pick<SugestaoDaIa, "campo" | "valor">, ficha: Partial<FichaAtual> = {}, contexto: Partial<ContextoDaLeitura> = {}) {
  const [resultado] = separarMudancas(
    [{ trecho: "Achei meio salgado essa adesão", confianca: "alta", ...sugestao }],
    CONVERSA,
    { ...FICHA_VAZIA, ...ficha },
    { ...CONTEXTO, ...contexto },
  );
  if (!resultado) throw new Error("sem resultado");
  return resultado;
}

describe("RN-14: toda mudança da IA traz a prova", () => {
  it("trecho que não existe na conversa é descartado", () => {
    const r = uma({ campo: "temperatura", valor: "frio", trecho: "não tenho interesse nenhum" });
    expect(r).toMatchObject({ decisao: "descartar", motivo: MOTIVO.semProva });
  });

  it("trecho vazio é descartado", () => {
    expect(uma({ campo: "temperatura", valor: "frio", trecho: "" }).decisao).toBe("descartar");
  });

  it("aceita o trecho com diferença de maiúsculas, espaços e aspas", () => {
    expect(trechoEstaNaConversa('"achei  meio SALGADO essa adesão"', CONVERSA)).toBe(true);
  });
});

describe("RN-15: o que entra sozinho", () => {
  it("objeções entram sozinhas", () => {
    expect(uma({ campo: "objecoes", valor: ["Adesão cara"] })).toMatchObject({ decisao: "aplicar", valorNovo: ["Adesão cara"] });
  });

  it("objeções novas se somam às que a ficha já tem, sem repetir", () => {
    const r = uma({ campo: "objecoes", valor: ["adesão  cara", "Quer pensar"] }, { objecoes: ["Adesão cara"] });
    expect(r).toMatchObject({ decisao: "aplicar", valorAnterior: ["Adesão cara"], valorNovo: ["Adesão cara", "Quer pensar"] });
  });

  it("objeção que a ficha já tem é descartada", () => {
    expect(uma({ campo: "objecoes", valor: ["adesão cara"] }, { objecoes: ["Adesão cara"] }).motivo).toBe(MOTIVO.semMudanca);
  });

  it("interesses entram sozinhos", () => {
    expect(uma({ campo: "interesses", valor: ["Carro reserva"], trecho: "É um Onix 2019" }).decisao).toBe("aplicar");
  });

  it("temperatura entra sozinha quando o consultor nunca escolheu à mão", () => {
    expect(uma({ campo: "temperatura", valor: "frio" })).toMatchObject({ decisao: "aplicar", valorAnterior: "morno", valorNovo: "frio" });
  });

  it("próximo passo entra sozinho", () => {
    expect(uma({ campo: "proximo_passo", valor: "Ligar na sexta", trecho: "me chama sexta" }).decisao).toBe("aplicar");
  });

  it("RN-20: data de hoje até 60 dias entra sozinha", () => {
    expect(uma({ campo: "proximo_contato_em", valor: "2027-01-01", trecho: "me chama sexta" }).decisao).toBe("aplicar");
  });

  it("veículo, cidade e UF entram sozinhos quando vazios", () => {
    const trecho = "É um Onix 2019, moro em Campinas";
    expect(uma({ campo: "veiculo_modelo", valor: "Onix", trecho }).decisao).toBe("aplicar");
    expect(uma({ campo: "veiculo_ano", valor: "2019", trecho })).toMatchObject({ decisao: "aplicar", valorNovo: 2019 });
    expect(uma({ campo: "cidade", valor: "Campinas", trecho }).decisao).toBe("aplicar");
    expect(uma({ campo: "uf", valor: "sp", trecho })).toMatchObject({ decisao: "aplicar", valorNovo: "SP" });
  });

  it("nome entra sozinho quando vazio", () => {
    expect(uma({ campo: "nome", valor: "Marcos Lima", trecho: "Marcos" }, { nome: null }).decisao).toBe("aplicar");
  });
});

describe("RN-15: o que espera confirmação", () => {
  it("nome, quando já existe outro", () => {
    expect(uma({ campo: "nome", valor: "Marcos Lima", trecho: "Marcos" })).toMatchObject({ decisao: "pendente", motivo: MOTIVO.conflito });
  });

  it("telefone, sempre", () => {
    const r = uma({ campo: "telefone", valor: "11 98765-4321", trecho: "meu outro número é 11 98765-4321" });
    expect(r).toMatchObject({ decisao: "pendente", motivo: MOTIVO.telefone, valorNovo: "+5511987654321" });
  });

  it("veículo, quando já existe outro", () => {
    expect(uma({ campo: "veiculo_modelo", valor: "Onix", trecho: "Onix" }, { veiculo_modelo: "HB20" }).decisao).toBe("pendente");
  });

  it("qualquer mudança de etapa", () => {
    expect(uma({ campo: "etapa", valor: "negociando" })).toMatchObject({ decisao: "pendente", motivo: MOTIVO.etapa });
  });

  it("RN-08: fechado espera confirmação, mesmo com confiança alta", () => {
    expect(uma({ campo: "etapa", valor: "fechado", trecho: "Fechado, pode mandar o boleto" })).toMatchObject({ decisao: "pendente", motivo: MOTIVO.fechar });
  });

  it("RN-08: perdido espera confirmação", () => {
    expect(uma({ campo: "etapa", valor: "perdido", trecho: "desisti" })).toMatchObject({ decisao: "pendente", motivo: MOTIVO.perder });
  });

  it("RN-07 e RN-08: conversa nova em cliente perdido sugere reabrir, e espera", () => {
    const r = uma({ campo: "etapa", valor: "conversando", trecho: "Bom dia" }, { etapa: "perdido" });
    expect(r).toMatchObject({ decisao: "pendente", motivo: MOTIVO.reabrir });
  });

  it("motivo de perda", () => {
    expect(uma({ campo: "motivo_perda", valor: "ja_tem_protecao", trecho: "vou ficar com o seguro" }).decisao).toBe("pendente");
  });

  it("confiança baixa vira pendente, mesmo em campo seguro", () => {
    expect(uma({ campo: "temperatura", valor: "frio", confianca: "baixa" })).toMatchObject({ decisao: "pendente", motivo: MOTIVO.poucaCerteza });
  });

  it("RN-20: data no passado ou além de 60 dias espera", () => {
    expect(uma({ campo: "proximo_contato_em", valor: "2026-12-20", trecho: "sexta" }).motivo).toBe(MOTIVO.dataForaDoPrazo);
    expect(uma({ campo: "proximo_contato_em", valor: "2027-03-30", trecho: "sexta" }).decisao).toBe("pendente");
  });
});

describe("RN-12: a escolha manual vale mais que a da IA", () => {
  it("conversa mais velha que a escolha manual: a sugestão é descartada", () => {
    const r = uma({ campo: "temperatura", valor: "frio" }, {}, { temperaturaManualEm: "2026-12-25T18:00:00-03:00" });
    expect(r).toMatchObject({ decisao: "descartar", motivo: MOTIVO.manualMaisNova });
  });

  it("conversa mais nova que a escolha manual: a sugestão espera confirmação", () => {
    const r = uma({ campo: "temperatura", valor: "frio" }, {}, { temperaturaManualEm: "2026-12-24T18:00:00-03:00" });
    expect(r).toMatchObject({ decisao: "pendente", motivo: MOTIVO.temperaturaManual });
  });
});

describe("o que não faz sentido é descartado", () => {
  it("campo fora da lista", () => {
    expect(uma({ campo: "responsavel_id", valor: "outro-consultor" }).motivo).toBe(MOTIVO.campoProibido);
  });

  it("valor inválido para o campo", () => {
    expect(uma({ campo: "etapa", valor: "vendido" }).motivo).toBe(MOTIVO.valorInvalido);
    expect(uma({ campo: "temperatura", valor: "fervendo" }).motivo).toBe(MOTIVO.valorInvalido);
    expect(uma({ campo: "veiculo_ano", valor: "1890" }).motivo).toBe(MOTIVO.valorInvalido);
    expect(uma({ campo: "telefone", valor: "123" }).motivo).toBe(MOTIVO.valorInvalido);
    expect(uma({ campo: "proximo_contato_em", valor: "sexta" }).motivo).toBe(MOTIVO.valorInvalido);
  });

  it("valor igual ao atual não vira mudança", () => {
    expect(uma({ campo: "temperatura", valor: "morno" }).motivo).toBe(MOTIVO.semMudanca);
  });

  it("segunda sugestão para o mesmo campo é descartada", () => {
    const resultado = separarMudancas(
      [
        { campo: "temperatura", valor: "frio", trecho: "Achei meio salgado", confianca: "alta" },
        { campo: "temperatura", valor: "quente", trecho: "Fechado", confianca: "alta" },
      ],
      CONVERSA,
      FICHA_VAZIA,
      CONTEXTO,
    );
    expect(resultado.map((r) => r.decisao)).toEqual(["aplicar", "descartar"]);
  });
});
