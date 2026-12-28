import { describe, expect, it } from "vitest";
import { calcularPainel } from "./paineis";
import {
  acharClienteNoTexto,
  acharClientePeloVeiculo,
  acharConsultorNoTexto,
  type ClienteDaPergunta,
  type DadosDaResposta,
  eRelato,
  entenderPorRegra,
  nomeParaCadastrar,
  periodoDaPergunta,
  responderPergunta,
  resumoDoCliente,
} from "./pergunta";

describe("RN-38: entender a pergunta sem IA", () => {
  it.each([
    ["Qual vendedor vendeu mais esse mês?", "ranking"],
    ["quem fechou mais?", "ranking"],
    ["Quantas vendas tivemos?", "vendas"],
    ["quanto a gente vendeu na semana", "vendas"],
    ["Qual a média de leads frios perdidos?", "perdidos_frios"],
    ["leads quentes que foram perdidos", "perdidos_quentes"],
    ["por que a gente perde cliente?", "perdidos"],
    ["quantos leads chegaram hoje?", "leads"],
    ["qual nossa conversão?", "conversao"],
    ["como está a meta?", "meta"],
    ["quantas vamos fechar no mês?", "previsao"],
    ["quem está esfriando?", "esfriando"],
    ["meus atrasados", "atrasados"],
    ["quais as objeções mais comuns", "objecoes"],
    ["quantas propostas enviamos", "propostas"],
    ["como está minha carteira", "carteira"],
    ["Cadastrar Ana Souza, Onix 2020, Santos", "cadastrar"],
    ["cliente novo: Pedro Lima, quer cotar uma Biz", "cadastrar"],
  ])("%s → %s", (texto, consulta) => {
    expect(entenderPorRegra(texto)?.consulta).toBe(consulta);
  });

  it("frase solta não cabe em regra: vai para a IA ou para a busca do cliente", () => {
    expect(entenderPorRegra("Fernanda Costa")).toBeNull();
    expect(entenderPorRegra("e aquele do corolla?")).toBeNull();
  });

  it("acha o período dito, e sem nada é o mês", () => {
    expect(periodoDaPergunta("vendas hoje")).toBe("hoje");
    expect(periodoDaPergunta("vendas da semana")).toBe("7d");
    expect(periodoDaPergunta("e no mês passado?")).toBe("mes_passado");
    expect(periodoDaPergunta("últimos 30 dias")).toBe("30d");
    expect(periodoDaPergunta("no trimestre")).toBe("90d");
    expect(periodoDaPergunta("quem vendeu mais")).toBe("mes");
  });

  it("tira o nome de quem cadastrar", () => {
    expect(nomeParaCadastrar("Cadastrar Ana Souza, Onix 2020, Santos")).toBe("Ana Souza");
    expect(nomeParaCadastrar("cliente novo: Pedro de Lima quer cotar")).toBe("Pedro de Lima");
    expect(nomeParaCadastrar("cadastra o João, onix")).toBe("João");
    expect(nomeParaCadastrar("cadastrar cliente")).toBeNull();
  });

  it("separa o relato da pergunta de como o cliente está", () => {
    expect(eRelato("Liguei pro Roberto, ele fecha sexta")).toBe(true);
    expect(eRelato("Roberto achou caro, vai ver com a esposa")).toBe(true);
    expect(eRelato("Roberto Alves")).toBe(false);
  });
});

describe("RN-38: o cliente e o consultor citados", () => {
  const clientes = [
    { id: "1", nome: "Roberto Alves" },
    { id: "2", nome: "Carlos Eduardo Ribeiro" },
    { id: "3", nome: "Carlos Mendes" },
    { id: "4", nome: "Fernanda Costa" },
  ];
  it("pelo nome inteiro ou pelo primeiro nome único", () => {
    expect(acharClienteNoTexto("liguei pro roberto hoje", clientes)).toMatchObject({ tipo: "um", cliente: { id: "1" } });
    expect(acharClienteNoTexto("Como está a Fernanda Costa?", clientes)).toMatchObject({ tipo: "um", cliente: { id: "4" } });
    expect(acharClienteNoTexto("carlos mendes fechou", clientes)).toMatchObject({ tipo: "um", cliente: { id: "3" } });
  });
  it("dois com o mesmo primeiro nome: pergunta qual", () => {
    expect(acharClienteNoTexto("o Carlos respondeu", clientes)).toMatchObject({ tipo: "varios" });
  });
  it("ninguém citado", () => {
    expect(acharClienteNoTexto("quantas vendas", clientes)).toBeNull();
  });
  it("sem nome, pelo veículo da ficha", () => {
    const comCarro = [{ id: "1", nome: "Roberto Alves", veiculoModelo: "Ka" }, { id: "2", nome: "Paula Reis", veiculoModelo: "Corolla" }, { id: "3", nome: "Ana Lima", veiculoModelo: null }];
    expect(acharClientePeloVeiculo("e aquele do corolla, como tá?", comCarro).map((c) => c.id)).toEqual(["2"]);
    expect(acharClientePeloVeiculo("nada a ver", comCarro)).toEqual([]);
  });
  it("o consultor pelo primeiro nome", () => {
    const time = [{ id: "a", nome: "Diego Martins" }, { id: "b", nome: "Bianca Lopes" }];
    expect(acharConsultorNoTexto("quantas vendas o Diego fez?", time)?.id).toBe("a");
    expect(acharConsultorNoTexto("quantas vendas?", time)).toBeNull();
  });
});

describe("RN-38: a resposta sai dos números, nunca da IA", () => {
  const hoje = "2026-12-28";
  const periodo = { inicio: "2026-12-01", fim: "2026-12-28" };
  const cliente = (id: string, consultorId: string, temperatura: "quente" | "morno" | "frio", etapa: ClienteDaPergunta["etapa"], extra: Partial<ClienteDaPergunta> = {}): ClienteDaPergunta => ({
    id,
    nome: `Cliente ${id}`,
    consultorId,
    etapa,
    temperatura,
    proximoPasso: null,
    proximoContatoEm: null,
    ultimaConversaEm: "2026-12-27T12:00:00Z",
    criadoEm: "2026-12-05T12:00:00Z",
    ...extra,
  });
  const clientes = [
    cliente("a", "bia", "quente", "fechado"),
    cliente("b", "bia", "quente", "fechado"),
    cliente("c", "die", "quente", "fechado"),
    cliente("d", "die", "quente", "perdido"),
    cliente("e", "die", "frio", "perdido"),
    cliente("f", "bia", "frio", "perdido"),
    cliente("g", "die", "morno", "conversando", { proximoContatoEm: "2026-12-20" }),
  ];
  const evento = (clienteId: string, para: "fechado" | "perdido", motivoPerda: string | null = null) => ({ clienteId, para, em: "2026-12-15T12:00:00Z", motivoPerda });
  const eventos = [evento("a", "fechado"), evento("b", "fechado"), evento("c", "fechado"), evento("d", "perdido", "preco"), evento("e", "perdido", "preco"), evento("f", "perdido", "sem_resposta")];
  const painel = calcularPainel(
    {
      consultores: [{ id: "bia", nome: "Bianca Lopes" }, { id: "die", nome: "Diego Martins" }],
      clientes: clientes.map((c) => ({ id: c.id, consultorId: c.consultorId, criadoEm: c.criadoEm, etapa: c.etapa, proximoContatoEm: c.proximoContatoEm, objecoes: [] })),
      eventos,
      mensagens: [],
      metas: [{ perfilId: null, tipo: "vendas", alvo: 6 }],
    },
    periodo,
    hoje,
  );
  const dados: DadosDaResposta = {
    papel: "gestor",
    periodo,
    tipoDoPeriodo: "mes",
    painel,
    clientes,
    perdas: eventos.filter((e) => e.para === "perdido").map((e) => ({ clienteId: e.clienteId, em: e.em, motivoPerda: e.motivoPerda })),
    consultor: null,
    hoje,
  };

  it("quem vendeu mais, em ordem", () => {
    const r = responderPergunta("ranking", dados);
    expect(r.texto).toContain("1º Bianca Lopes: 2 vendas");
    expect(r.texto).toContain("2º Diego Martins: 1 venda");
  });
  it("quantas vendas", () => {
    expect(responderPergunta("vendas", dados).texto).toBe("Este mês: 3 vendas, de 6 clientes decididos.");
  });
  it("quentes e frios perdidos, com a parte das perdas", () => {
    expect(responderPergunta("perdidos_quentes", dados).texto).toContain("1 cliente quente perdido este mês: 33% das 3 perdas");
    expect(responderPergunta("perdidos_frios", dados).texto).toContain("2 clientes frios perdidos este mês: 67% das 3 perdas");
  });
  it("perdidos com os motivos", () => {
    expect(responderPergunta("perdidos", dados).texto).toBe("3 clientes perdidos este mês. Mais comuns: preço (2) e parou de responder (1).");
  });
  it("meta do time", () => {
    expect(responderPergunta("meta", dados).texto).toBe("Meta do mês: 3 de 6 vendas, 50%.");
  });
  it("atrasados com link para a ficha", () => {
    const r = responderPergunta("atrasados", dados);
    expect(r.texto).toBe("1 retorno atrasado:");
    expect(r.links).toEqual([{ rotulo: "Cliente g", href: "/clientes/g" }]);
  });
  it("o consultor não vê ranking: vê os números dele", () => {
    expect(responderPergunta("ranking", { ...dados, papel: "consultor" }).texto).toMatch(/^O ranking é do painel do gestor\. Os seus números/);
  });
});

describe("anotar e motivo de perda pelo chat (#125)", () => {
  it("\"anota na ficha do Fulano: …\" é relato, não pedido de resumo", () => {
    expect(eRelato("anota na ficha do Eduardo Lima: ele prefere contato à tarde")).toBe(true);
    expect(eRelato("registra que o Eduardo Lima prefere e-mail")).toBe(true);
    expect(eRelato("como está o Eduardo Lima agora?")).toBe(false);
  });
  it("o resumo do cliente perdido diz o motivo", () => {
    const base = { id: "1", nome: "Larissa Monteiro", temperatura: "frio", proximoPasso: null, proximoContatoEm: null, resumo: null };
    expect(resumoDoCliente({ ...base, etapa: "perdido", motivoPerda: "Preço" }).texto).toContain("Motivo da perda: Preço.");
    expect(resumoDoCliente({ ...base, etapa: "negociando", motivoPerda: null }).texto).not.toContain("Motivo da perda");
  });
});
