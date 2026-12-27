import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { separarMudancas, type FichaAtual } from "@/motor/mudancas";
import { type Chamar, ErroDoProvedor, lerComIa, transcreverComIa } from "./ler";
import { conferirResposta, type MensagemDoPedido, montarPedido, textoDaConversa } from "./pedido";

// Respostas escritas à mão seguindo o contrato de docs/03-tecnico/ia.md, mais
// uma gravada do Gemini de verdade (gravada-*.json).
// Nenhum teste chama a API de verdade.
const resposta = (nome: string) => readFileSync(join(__dirname, "__respostas__", `${nome}.json`), "utf8");

const novas: MensagemDoPedido[] = [
  { enviadaEm: "2026-12-26T14:02:00-03:00", autor: "Marcos", lado: "cliente", texto: "Boa tarde! Vi o anúncio, quanto fica a proteção pra um Onix 2019?" },
  { enviadaEm: "2026-12-26T14:05:00-03:00", autor: "Rafael", lado: "consultor", texto: "Fica R$ 189 por mês, com adesão de R$ 350." },
  { enviadaEm: "2026-12-26T14:20:00-03:00", autor: "Marcos", lado: "cliente", texto: "Achei meio salgado essa adesão. Moro em Campinas, tem rastreador incluso?" },
  { enviadaEm: "2026-12-26T14:30:00-03:00", autor: "Marcos", lado: "cliente", texto: "Me chama sexta que eu vejo com minha esposa." },
];

const ficha: FichaAtual = {
  nome: "Marcos",
  telefone: "+5511900000999",
  cidade: null,
  uf: null,
  veiculo_marca: null,
  veiculo_modelo: null,
  veiculo_ano: null,
  etapa: "conversando",
  motivo_perda: null,
  temperatura: null,
  objecoes: [],
  interesses: [],
  proximo_passo: null,
  proximo_contato_em: null,
};
const contexto = { hoje: "2026-12-26", temperaturaManualEm: null, conversaMaisNovaEm: "2026-12-26T14:30:00-03:00" };

/** Um provedor de mentira que devolve, em ordem, o que lhe for dado. */
function provedor(...saidas: (string | Error)[]): Chamar & { chamadas: string[] } {
  const chamadas: string[] = [];
  const fn = (async (modelo: string) => {
    chamadas.push(modelo);
    const s = saidas.shift();
    if (s === undefined) throw new Error("chamada a mais");
    if (s instanceof Error) throw s;
    return s;
  }) as unknown as Chamar & { chamadas: string[] };
  fn.chamadas = chamadas;
  return fn;
}

describe("conferirResposta", () => {
  it("aceita a resposta válida", () => {
    const r = conferirResposta(resposta("onix-valida"));
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.resposta.mudancas).toHaveLength(11);
      expect(r.resposta.duvidas).toEqual(["Não ficou claro se o carro é financiado."]);
    }
  });

  it("aceita JSON embrulhado em bloco de código", () => {
    expect(conferirResposta(resposta("embrulhada")).ok).toBe(true);
  });

  it("recusa JSON quebrado e resposta fora do esquema", () => {
    expect(conferirResposta(resposta("quebrada"))).toMatchObject({ ok: false, erro: "A resposta da IA não é um JSON." });
    expect(conferirResposta(resposta("fora-do-esquema")).ok).toBe(false);
  });

  it("confiança desconhecida vira baixa, e nunca alta", () => {
    const r = conferirResposta('{"resumo":"x","mudancas":[{"campo":"cidade","valor":"Santos","trecho":"Santos","confianca":"total"}],"mensagem_sugerida":"","duvidas":[]}');
    expect(r.ok && r.resposta.mudancas[0]?.confianca).toBe("baixa");
  });
});

describe("montarPedido", () => {
  it("leva a data de referência com o dia da semana, a ficha sem campos vazios e a conversa delimitada", () => {
    const texto = montarPedido({ referencia: "2026-12-26", ficha: { ...ficha, resumo: null }, anteriores: [], novas });
    expect(texto).toContain("Data de referência: 2026-12-26 (sábado)");
    expect(texto).toContain('"nome":"Marcos"');
    expect(texto).not.toContain('"cidade"');
    expect(texto).toContain("<<<CONVERSA\n[26/12, 14:02] Marcos (cliente): Boa tarde!");
    expect(texto.trim().endsWith("CONVERSA>>>")).toBe(true);
  });

  it("separa as mensagens já lidas das novas", () => {
    const texto = montarPedido({ referencia: "2026-12-26", ficha: { ...ficha, resumo: null }, anteriores: [novas[0]!], novas: novas.slice(1) });
    expect(texto.indexOf("já lidas")).toBeLessThan(texto.indexOf("<<<CONVERSA"));
  });
});

describe("lerComIa", () => {
  it("devolve a leitura quando a primeira resposta é válida", async () => {
    const chamar = provedor(resposta("onix-valida"));
    const r = await lerComIa(chamar, ["principal", "reserva"], "texto");
    expect(r).toMatchObject({ ok: true, modelo: "principal" });
    expect(chamar.chamadas).toEqual(["principal"]);
  });

  it("tenta de novo uma vez quando a resposta vem quebrada", async () => {
    const chamar = provedor(resposta("quebrada"), resposta("onix-valida"));
    const r = await lerComIa(chamar, ["principal"], "texto");
    expect(r.ok).toBe(true);
    expect(chamar.chamadas).toEqual(["principal", "principal"]);
  });

  it("desiste depois de duas respostas quebradas, guardando a resposta crua (RN-19)", async () => {
    const r = await lerComIa(provedor(resposta("quebrada"), resposta("fora-do-esquema")), ["principal"], "texto");
    expect(r).toMatchObject({ ok: false, cru: resposta("fora-do-esquema") });
  });

  it("troca para o modelo reserva quando a cota acaba (429)", async () => {
    const chamar = provedor(new ErroDoProvedor("cota", 429), resposta("onix-valida"));
    const r = await lerComIa(chamar, ["principal", "reserva"], "texto");
    expect(r).toMatchObject({ ok: true, modelo: "reserva" });
  });

  it("explica a falha quando todos os modelos estão sem cota", async () => {
    const r = await lerComIa(provedor(new ErroDoProvedor("cota", 429), new ErroDoProvedor("cota", 429)), ["a", "b"], "texto");
    expect(r).toMatchObject({ ok: false, erro: "A cota gratuita da IA acabou por agora." });
  });

  it("não troca de modelo quando a chave é recusada", async () => {
    const chamar = provedor(new ErroDoProvedor("chave", 401));
    const r = await lerComIa(chamar, ["a", "b"], "texto");
    expect(r).toMatchObject({ ok: false, erro: "A chave da IA foi recusada." });
    expect(chamar.chamadas).toEqual(["a"]);
  });

  it("cancela depois do tempo máximo (RN-19)", async () => {
    const lenta: Chamar = (_m, _p, sinal) =>
      new Promise((_, rejeitar) => sinal.addEventListener("abort", () => rejeitar(new Error("abortado"))));
    const r = await lerComIa(lenta, ["a", "b"], "texto", { tempoMaximoMs: 30 });
    expect(r).toMatchObject({ ok: false, erro: expect.stringMatching(/^A IA demorou mais de \d+ segundos\.$/) });
  });
});

describe("da resposta à ficha", () => {
  const conversa = textoDaConversa(novas);

  it("o que é seguro entra sozinho; etapa espera confirmação", () => {
    const r = conferirResposta(resposta("onix-valida"));
    if (!r.ok) throw new Error(r.erro);
    const separadas = separarMudancas(r.resposta.mudancas, conversa, ficha, contexto);
    const por = (campo: string) => separadas.find((m) => m.campo === campo);
    expect(por("cidade")?.decisao).toBe("aplicar");
    expect(por("veiculo_ano")).toMatchObject({ decisao: "aplicar", valorNovo: 2019 });
    expect(por("temperatura")?.decisao).toBe("aplicar");
    expect(por("proximo_contato_em")).toMatchObject({ decisao: "aplicar", valorNovo: "2027-01-01" });
    expect(por("etapa")?.decisao).toBe("pendente");
  });

  it("a resposta gravada do Gemini de verdade passa pelas mesmas regras", () => {
    // Gravada em 27/12 com scripts/gravar-resposta.ts (gemini-3.5-flash-lite).
    const r = conferirResposta(resposta("gravada-onix"));
    if (!r.ok) throw new Error(r.erro);
    const separadas = separarMudancas(r.resposta.mudancas, conversa, ficha, contexto);
    const por = (campo: string) => separadas.find((m) => m.campo === campo);
    expect(por("cidade")).toMatchObject({ decisao: "aplicar", valorNovo: "Campinas" });
    expect(por("veiculo_ano")).toMatchObject({ decisao: "aplicar", valorNovo: 2019 });
    expect(por("etapa")?.decisao).toBe("pendente");
    expect(separadas.filter((m) => m.decisao === "descartar").length).toBeLessThan(separadas.length);
  });

  it("trecho inventado é descartado, mesmo com confiança alta (RN-14)", () => {
    const r = conferirResposta(resposta("trecho-falso"));
    if (!r.ok) throw new Error(r.erro);
    const separadas = separarMudancas(r.resposta.mudancas, conversa, ficha, contexto);
    expect(separadas.every((m) => m.decisao === "descartar")).toBe(true);
  });

  it("a IA nunca fecha uma venda sozinha (RN-08)", () => {
    const r = conferirResposta(resposta("fecha-venda"));
    if (!r.ok) throw new Error(r.erro);
    const comFecho = textoDaConversa([...novas, { enviadaEm: "2026-12-26T15:00:00-03:00", autor: "Marcos", lado: "cliente", texto: "Fechado, pode mandar o contrato" }]);
    const etapa = separarMudancas(r.resposta.mudancas, comFecho, ficha, contexto).find((m) => m.campo === "etapa");
    expect(etapa).toMatchObject({ decisao: "pendente", motivo: "A IA nunca fecha uma venda sozinha" });
  });
});

describe("transcreverComIa (RN-22)", () => {
  const audio = { base64: "AAAA", tipo: "audio/ogg" };

  it("devolve a transcrição com os espaços arrumados", async () => {
    const r = await transcreverComIa(provedor('{"transcricao":"  Oi,  aqui é a Juliana.\\n Moro em Ribeirão Preto. "}'), ["a"], audio);
    expect(r).toMatchObject({ ok: true, resposta: "Oi, aqui é a Juliana. Moro em Ribeirão Preto." });
  });

  it("manda o áudio junto com as instruções de transcrição", async () => {
    let visto: { audio?: unknown; instrucoes: string } | null = null;
    const chamar: Chamar = async (_m, pedido) => {
      visto = pedido;
      return '{"transcricao":"ok"}';
    };
    await transcreverComIa(chamar, ["a"], audio);
    expect(visto).toMatchObject({ audio, instrucoes: expect.stringContaining("transcreve") });
  });

  it("troca de modelo quando a cota acaba e tenta de novo se a resposta vier quebrada", async () => {
    const chamar = provedor(new ErroDoProvedor("cota", 429), "isto não é json", '{"transcricao":"certo"}');
    const r = await transcreverComIa(chamar, ["a", "b"], audio);
    expect(r).toMatchObject({ ok: true, modelo: "b", resposta: "certo" });
    expect(chamar.chamadas).toEqual(["a", "b", "b"]);
  });

  it("formato recusado vira explicação", async () => {
    const r = await transcreverComIa(provedor(new ErroDoProvedor("formato", 400)), ["a"], audio);
    expect(r).toMatchObject({ ok: false, erro: "A IA não aceitou este pedido. Se for um áudio, tente outro formato." });
  });
});
