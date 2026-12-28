import { describe, expect, it } from "vitest";
import { comApresentacao, CORTE_DA_MENSAGEM, fichaComPendentes, HISTORICO_MAXIMO, historicoCompacto, mascararDados, oQueFalta, perguntaAlemDoPreco, perguntarOQueFalta, podeResponderSozinho, prontoParaCotar, regraAntesDaIa, saidaSegura, soCumprimento } from "./assistente";

const vazia = { nome: "Rafael", veiculoMarca: null, veiculoModelo: null, veiculoAno: null, cidade: null, uf: null };
const completa = { ...vazia, veiculoMarca: "Toyota", veiculoModelo: "Corolla", veiculoAno: 2022, cidade: "Ribeirão Preto", uf: "SP" };

describe("RN-26 · regra antes da IA", () => {
  it("cumprimento sozinho é respondido pela regra, perguntando o que falta", () => {
    const r = regraAntesDaIa("Oi, boa tarde!", vazia, "Diego Martins");
    expect(r).toEqual({ tipo: "responder", texto: "Oi! Tudo bem? Pra adiantar a sua cotação, me conta qual é o carro (marca e modelo), o ano e em que cidade você mora?" });
  });

  it("pedir uma pessoa passa para o consultor", () => {
    const r = regraAntesDaIa("quero falar com um atendente", vazia, "Diego Martins");
    expect(r?.tipo).toBe("passar");
    expect(r && "motivo" in r && r.motivo).toContain("pessoa");
    expect(r?.texto).toContain("Diego");
  });

  it("reclamação e sinistro passam para o consultor", () => {
    expect(regraAntesDaIa("isso é um absurdo", vazia, "Diego")?.tipo).toBe("passar");
    expect(regraAntesDaIa("bati o carro ontem, e agora?", vazia, "Diego")?.tipo).toBe("passar");
  });

  it("pergunta de verdade fica para a IA", () => {
    expect(regraAntesDaIa("Quanto fica pra um Corolla 2022?", vazia, "Diego")).toBeNull();
  });
});

describe("RN-26 · o que falta para cotar", () => {
  it("lista só o que falta", () => {
    expect(oQueFalta(vazia)).toEqual(["modelo", "ano", "cidade"]);
    expect(oQueFalta({ ...completa, cidade: null })).toEqual(["cidade"]);
    expect(perguntarOQueFalta(["cidade"])).toBe("Pra adiantar a sua cotação, me conta em que cidade você mora?");
    expect(perguntarOQueFalta([])).toBeNull();
  });

  it("com modelo, ano e cidade, está pronto para cotar", () => {
    expect(prontoParaCotar(completa)).toBe(true);
    expect(prontoParaCotar(vazia)).toBe(false);
  });
});

describe("RN-26 · filtro do que a IA escreve", () => {
  it("deixa passar texto sem número de dinheiro", () => {
    expect(saidaSegura("Show! Seu Corolla 2022 dá pra cotar sim. O Diego te manda a proposta hoje à tarde.")).toEqual({
      ok: true,
      texto: "Show! Seu Corolla 2022 dá pra cotar sim. O Diego te manda a proposta hoje à tarde.",
    });
  });

  it.each([
    ["Fica R$ 189 por mês"],
    ["uns 150 reais"],
    ["o carro vale 129.077"],
    ["mensalidade de 189,90"],
    ["cobre 100% da FIPE"],
    ["veja em www.exemplo.com"],
    ["te dou um desconto especial"],
    ["garantimos tudo"],
  ])("barra: %s", (texto) => {
    expect(saidaSegura(texto).ok).toBe(false);
  });

  it("barra resposta vazia ou longa demais", () => {
    expect(saidaSegura("   ").ok).toBe(false);
    expect(saidaSegura("a".repeat(601)).ok).toBe(false);
  });
});

describe("RN-26 · tetos", () => {
  const agora = new Date("2026-12-28T15:00:00Z");
  const base = { ligadoNaEquipe: true, atendimento: "assistente" as const, janelaAte: "2026-12-29T10:00:00Z", automaticasEm24h: 0, agora };

  it("responde com tudo certo", () => {
    expect(podeResponderSozinho(base)).toEqual({ ok: true });
  });

  it.each([
    [{ ligadoNaEquipe: false }, "equipe"],
    [{ atendimento: "consultor" as const }, "consultor"],
    [{ janelaAte: "2026-12-28T14:59:00Z" }, "janela"],
    [{ janelaAte: null }, "janela"],
    [{ automaticasEm24h: 5 }, "teto"],
  ])("não responde: %o", (mudanca, palavra) => {
    const r = podeResponderSozinho({ ...base, ...mudanca });
    expect(r.ok).toBe(false);
    expect(!r.ok && r.motivo.toLowerCase()).toContain(palavra);
  });
});

describe("RN-26 · apresentação", () => {
  it("a primeira resposta diz que é o assistente do consultor", () => {
    expect(comApresentacao("Oi! Tudo bem? Qual é o carro?", "Diego Martins", true)).toBe("Oi! Aqui é o assistente do Diego, da proteção veicular. Qual é o carro?");
    expect(comApresentacao("Qual é o carro?", "Diego Martins", false)).toBe("Qual é o carro?");
  });
});

describe("RN-28 · passagem com o valor FIPE", () => {
  it("diz a faixa da FIPE com a referência; sem FIPE, só passa", async () => {
    const { textoDePassagemComFipe } = await import("./assistente");
    expect(textoDePassagemComFipe("Corolla 2022", { minimo: 129077, maximo: 129077, referencia: "dezembro de 2026" }, "Diego Martins").replace(/\s/g, " ")).toBe(
      "Anotei tudo! Pela tabela FIPE de dezembro de 2026, o seu Corolla 2022 vale R$ 129.077. O Diego já te manda a cotação certinha.",
    );
    expect(textoDePassagemComFipe("Onix 2019", null, "Diego")).toBe("Anotei tudo! O Diego já te manda a cotação certinha.");
  });
});

describe("RN-26 · a ficha que o assistente usa inclui o que o cliente acabou de dizer", () => {
  it("o carro novo, ainda esperando confirmação, vale para a conversa", () => {
    const f = fichaComPendentes(completa, [
      { campo: "veiculo_modelo", valor: "Onix" },
      { campo: "veiculo_ano", valor: 2019 },
      { campo: "cidade", valor: "Campinas" },
    ]);
    expect(f).toMatchObject({ veiculoModelo: "Onix", veiculoAno: 2019, cidade: "Campinas", uf: "SP" });
    // A marca do carro antigo não vale para o novo: a FIPE acha a marca pelo modelo.
    expect(f.veiculoMarca).toBeNull();
  });

  it("vale a mudança mais nova de cada campo e ignora campo que não é do carro", () => {
    const f = fichaComPendentes(vazia, [
      { campo: "veiculo_ano", valor: 2020 },
      { campo: "veiculo_ano", valor: 2018 },
      { campo: "etapa", valor: "fechado" },
      { campo: "veiculo_ano", valor: "abc" },
    ]);
    expect(f.veiculoAno).toBe(2020);
    expect(f).not.toHaveProperty("etapa");
  });

  it("sem mudanças esperando, a ficha fica igual", () => {
    expect(fichaComPendentes(completa, [])).toEqual(completa);
  });
});

describe("RN-26 · dados pessoais nunca vão para a IA", () => {
  it("esconde CPF, CNPJ, telefone, e-mail, cartão e placa", () => {
    const t = mascararDados(
      "meu cpf é 123.456.789-09, cnpj 12.345.678/0001-90, zap (11) 98765-4321 ou +55 11 98765 4321, email joao.silva@gmail.com, cartão 4111 1111 1111 1111, placa ABC1D23 e BRA-2E19",
    );
    expect(t).not.toMatch(/\d{3}\.\d{3}\.\d{3}/);
    expect(t).not.toMatch(/98765/);
    expect(t).not.toMatch(/@/);
    expect(t).not.toMatch(/4111/);
    expect(t).not.toMatch(/ABC1D23|BRA-2E19/);
    expect(t).toContain("[cpf]");
    expect(t).toContain("[telefone]");
    expect(t).toContain("[e-mail]");
    expect(t).toContain("[placa]");
  });

  it("não esconde o ano nem o modelo do carro", () => {
    expect(mascararDados("Onix 2019, moro em Campinas, quero até 2020")).toBe("Onix 2019, moro em Campinas, quero até 2020");
  });
});

describe("RN-26 · histórico curto para gastar pouco", () => {
  it("leva só as últimas mensagens, cortadas, mascaradas e em ordem", () => {
    const msgs = Array.from({ length: 20 }, (_, i) => ({ lado: (i % 2 ? "consultor" : "cliente") as "cliente" | "consultor", autor: i % 2 ? "Assistente" : "Rafael", texto: `mensagem ${i} ${"x".repeat(400)}` }));
    msgs[19] = { lado: "cliente", autor: "Rafael", texto: "meu email é a@b.com" };
    const h = historicoCompacto(msgs);
    expect(h).toHaveLength(HISTORICO_MAXIMO);
    expect(h.at(-1)?.texto).toBe("meu email é [e-mail]");
    expect(h[0]!.texto.length).toBeLessThanOrEqual(CORTE_DA_MENSAGEM + 1);
    expect(h[0]!.texto.startsWith(`mensagem ${20 - HISTORICO_MAXIMO}`)).toBe(true);
  });
});

describe("RN-26 · cumprimento não gasta leitura", () => {
  it("reconhece cumprimento sozinho", () => {
    expect(soCumprimento("oi")).toBe(true);
    expect(soCumprimento("Bom dia!! tudo bem?")).toBe(true);
    expect(soCumprimento("oi, quanto fica pro onix 2019?")).toBe(false);
  });
});

describe("RN-26 · com a ficha completa, pergunta além do preço vai para a IA", () => {
  it("pergunta sobre cobertura ou como funciona", () => {
    expect(perguntaAlemDoPreco("cobre roubo e furto?")).toBe(true);
    expect(perguntaAlemDoPreco("como funciona a vistoria?")).toBe(true);
    expect(perguntaAlemDoPreco("tem carro reserva")).toBe(true);
  });
  it("preço, dado do carro ou recado não precisam da IA", () => {
    expect(perguntaAlemDoPreco("quanto fica?")).toBe(false);
    expect(perguntaAlemDoPreco("oi, quanto fica a proteção pro meu onix 2019? moro em campinas")).toBe(false);
    expect(perguntaAlemDoPreco("é um corolla 2022")).toBe(false);
    expect(perguntaAlemDoPreco("ok, obrigado")).toBe(false);
  });
});
