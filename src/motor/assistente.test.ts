import { describe, expect, it } from "vitest";
import { comApresentacao, CORTE_DA_MENSAGEM, fichaComPendentes, HISTORICO_MAXIMO, historicoCompacto, mascararDados, oQueFalta, perguntaAlemDoPreco, perguntarOQueFalta, podeResponderSozinho, prontoParaCotar, regraAntesDaIa, saidaSegura, soCumprimento } from "./assistente";

const vazia = { nome: "Rafael", veiculoMarca: null, veiculoModelo: null, veiculoAno: null, cidade: null, uf: null };
const completa = { ...vazia, veiculoMarca: "Toyota", veiculoModelo: "Corolla", veiculoAno: 2022, cidade: "Ribeirão Preto", uf: "SP" };
const diego = { nome: "Diego Martins", genero: "masculino" as const };
const bianca = { nome: "Bianca Lopes", genero: "feminino" as const };
const semGenero = { nome: "Sam Rocha", genero: null };
// 15h em Brasília (18h UTC): boa tarde.
const tarde = new Date("2026-12-28T18:00:00Z");

describe("RN-26 · regra antes da IA", () => {
  it("cumprimento sozinho é respondido pela regra, com a saudação da hora e o que falta em lista", () => {
    const r = regraAntesDaIa("Oi, boa tarde!", vazia, diego, tarde);
    expect(r).toEqual({
      tipo: "responder",
      texto: "Boa tarde! 😊\n\nPra eu adiantar a sua cotação, me conta:\n• o veículo (marca e modelo)\n• o ano do veículo\n• a cidade onde você mora",
    });
  });

  it("pedir uma pessoa passa para o consultor, com o artigo certo", () => {
    const r = regraAntesDaIa("quero falar com um atendente", vazia, bianca);
    expect(r?.tipo).toBe("passar");
    expect(r && "motivo" in r && r.motivo).toContain("pessoa");
    expect(r?.texto).toContain("Já avisei a Bianca");
    expect(regraAntesDaIa("é robô?", vazia, diego)?.texto).toContain("o Diego");
    expect(regraAntesDaIa("quero falar com uma pessoa", vazia, semGenero)?.texto).toContain("avisei Sam,");
  });

  it("reclamação e sinistro passam para o consultor; sinistro lembra 192 e 193", () => {
    expect(regraAntesDaIa("isso é um absurdo", vazia, diego)?.tipo).toBe("passar");
    const batida = regraAntesDaIa("bati o carro ontem, e agora?", vazia, diego);
    expect(batida?.tipo).toBe("passar");
    expect(batida?.texto).toContain("192");
    expect(batida?.texto).toContain("193");
  });

  it("SAIR para as mensagens automáticas e avisa o consultor", () => {
    const r = regraAntesDaIa("SAIR", vazia, diego);
    expect(r?.tipo).toBe("passar");
    expect(r?.texto).toContain("não vou mais te mandar mensagens automáticas");
    expect(regraAntesDaIa("não quero mais receber", vazia, diego)?.tipo).toBe("passar");
  });

  it("pergunta de verdade fica para a IA", () => {
    expect(regraAntesDaIa("Quanto fica pra um Corolla 2022?", vazia, diego)).toBeNull();
  });
});

describe("RN-26 · o que falta para cotar", () => {
  it("lista só o que falta", () => {
    expect(oQueFalta(vazia)).toEqual(["modelo", "ano", "cidade"]);
    expect(oQueFalta({ ...completa, cidade: null })).toEqual(["cidade"]);
    expect(perguntarOQueFalta(["cidade"])).toBe("Pra eu adiantar a sua cotação, me conta a cidade onde você mora?");
    expect(perguntarOQueFalta(["ano", "cidade"])).toBe("Pra eu adiantar a sua cotação, me conta:\n• o ano do veículo\n• a cidade onde você mora");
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
    expect(saidaSegura("a".repeat(701)).ok).toBe(false);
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
  it("a primeira resposta se apresenta como assistente virtual do consultor, com a hora, o nome e o aviso de privacidade", () => {
    const texto = comApresentacao("Oi! Tudo bem? Qual é o ano da moto?", bianca, true, "Nando", tarde);
    expect(texto).toBe(
      "Boa tarde, Nando! 😊\nAqui é o assistente virtual da Bianca, consultora de proteção veicular.\n\nQual é o ano da moto?\n\n🔒 Seus dados são usados só para a sua cotação. Se não quiser mais mensagens automáticas, é só responder SAIR.",
    );
    expect(comApresentacao("Qual é o carro?", diego, true, null, new Date("2026-12-28T11:00:00Z"))).toContain("Bom dia! 😊\nAqui é o assistente virtual do Diego, consultor de proteção veicular.");
    expect(comApresentacao("Qual é o carro?", semGenero, true, null, new Date("2026-12-29T01:00:00Z"))).toContain("Boa noite! 😊\nAqui é o assistente virtual de Sam, da proteção veicular.");
    expect(comApresentacao("Qual é o carro?", diego, false)).toBe("Qual é o carro?");
  });
});

describe("RN-28 · passagem com o valor FIPE", () => {
  it("resume em linhas, com emoji do tipo de veículo, a cidade e a faixa da FIPE", async () => {
    const { textoDePassagemComFipe } = await import("./assistente");
    const moto = { ...vazia, veiculoMarca: "Yamaha", veiculoModelo: "Fluo 125 ABS", veiculoAno: 2024, cidade: "Osasco", uf: "SP" };
    expect(textoDePassagemComFipe(moto, { minimo: 15400, maximo: 15400, referencia: "dezembro de 2026 " }, bianca, "Nando").replace(/\u00a0/g, " ")).toBe(
      "Perfeito, Nando! Já anotei tudo ✅\n\n🏍️ Yamaha Fluo 125 ABS 2024\n📍 Osasco/SP\n📊 Tabela FIPE (dezembro de 2026): R$ 15.400\n\nA Bianca vai montar a sua cotação e te responde por aqui em breve.",
    );
    const carro = textoDePassagemComFipe({ ...completa, veiculoModelo: "Toyota Corolla" }, { minimo: 120000, maximo: 130000, referencia: "dezembro de 2026" }, diego);
    expect(carro).toContain("🚗 Toyota Corolla 2022");
    expect(carro.replace(/\u00a0/g, " ")).toContain("de R$ 120.000 a R$ 130.000, conforme a versão");
    expect(carro).toContain("O Diego vai montar");
    const semFipe = textoDePassagemComFipe({ ...completa, veiculoMarca: "Scania", veiculoModelo: "R 450" }, null, diego);
    expect(semFipe).not.toContain("FIPE");
  });

  it("reconhece moto e caminhão pelo nome", async () => {
    const { tipoDoVeiculo } = await import("./assistente");
    expect(tipoDoVeiculo("Honda", "CG 160 Fan")).toBe("moto");
    expect(tipoDoVeiculo(null, "Biz 125")).toBe("moto");
    expect(tipoDoVeiculo("Volkswagen", "Constellation 24.280")).toBe("caminhao");
    expect(tipoDoVeiculo("Honda", "Civic")).toBe("carro");
    expect(tipoDoVeiculo("Fiat", "Strada")).toBe("carro");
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
