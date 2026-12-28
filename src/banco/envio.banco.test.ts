import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { Chamar } from "@/ia/ler";
import { hojeEmSaoPaulo, somarDias } from "@/motor/datas";
import { assistenteResponde, type Enviar, responderComoConsultor } from "./envio";
import type { Cota, Leitor } from "./leitura";
import type { Database } from "./tipos";
import { cotaDoConsultor, receberDoWhatsapp } from "./whatsapp";

/**
 * RN-26 e RN-27 contra o Supabase do .env.local (npm run test:banco).
 * Só a IA e a Meta são trocadas: `enviar` guarda o que sairia, sem mandar nada.
 */
type Banco = SupabaseClient<Database>;
const servidor: Banco = createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

// Cada resposta faz vários pedidos ao banco: com a rede lenta, 30 segundos não bastam.
vi.setConfig({ testTimeout: 180_000, hookTimeout: 60_000 });

const sufixo = randomBytes(4).toString("hex");
let perfilId = "";
let cota: Cota;
const hoje = hojeEmSaoPaulo();

function leitor(saidas: string[]): Leitor & { chamadas: number } {
  const l = {
    chamadas: 0,
    modelos: ["modelo-de-teste"],
    ligada: true,
    limite: 15,
    chamar: (async () => {
      l.chamadas++;
      const s = saidas.shift();
      if (s === undefined) throw new Error("chamada a mais");
      return s;
    }) as Chamar,
  };
  return l;
}

function meta(falhar?: string): Enviar & { enviadas: { para: string; texto: string }[] } {
  const enviadas: { para: string; texto: string }[] = [];
  const f = (async (para: string, texto: string) => {
    enviadas.push({ para, texto });
    return falhar ? { ok: false as const, erro: falhar } : { ok: true as const, wamid: `wamid.saida-${sufixo}-${randomBytes(4).toString("hex")}` };
  }) as Enviar & { enviadas: { para: string; texto: string }[] };
  f.enviadas = enviadas;
  return f;
}
const semDigitar = async () => undefined;

// Os leads que chegam pelo webhook vão para quem tem menos leads, que pode ser outra pessoa: apaga pelo número.
const numerosCriados: string[] = [];
function waId() {
  const n = `551698${String(parseInt(randomBytes(4).toString("hex"), 16)).padStart(7, "0").slice(0, 7)}`;
  numerosCriados.push(n);
  return n;
}

async function novoCliente(extra: Partial<Database["public"]["Tables"]["clientes"]["Insert"]> = {}) {
  const { data, error } = await servidor
    .from("clientes")
    .insert({ consultor_id: perfilId, nome: `Cliente ${randomBytes(2).toString("hex")}`, whatsapp_id: waId(), whatsapp_janela_ate: new Date(Date.now() + 20 * 3600e3).toISOString(), ...extra })
    .select("id, whatsapp_id")
    .single();
  if (error || !data) throw error;
  return data;
}

async function saidas(clienteId: string) {
  const { data } = await servidor.from("mensagens").select("texto, autor_nome, automatica, envio, envio_erro, wamid").eq("cliente_id", clienteId).eq("lado", "consultor").order("enviada_em");
  return data ?? [];
}

async function atendimento(clienteId: string) {
  const { data } = await servidor.from("clientes").select("atendimento, atendimento_motivo").eq("id", clienteId).single();
  return data!;
}

const respostaDaIa = (resposta: string, passar = false, motivo = "") => JSON.stringify({ resposta, passar_para_consultor: passar, motivo });

beforeAll(async () => {
  const { data, error } = await servidor.auth.admin.createUser({ email: `teste-envio-${sufixo}@prosa.invalid`, password: randomBytes(18).toString("base64url"), email_confirm: true });
  if (error || !data.user) throw error ?? new Error("sem usuário");
  perfilId = data.user.id;
  const perfil = await servidor.from("perfis").insert({ id: perfilId, nome: `A Teste Envio ${sufixo}`, papel: "consultor" });
  if (perfil.error) throw perfil.error;
  cota = cotaDoConsultor(servidor, perfilId);
});

afterAll(async () => {
  if (numerosCriados.length) await servidor.from("clientes").delete().in("whatsapp_id", numerosCriados);
  if (!perfilId) return;
  await servidor.from("clientes").delete().eq("consultor_id", perfilId);
  await servidor.from("uso_ia").delete().eq("perfil_id", perfilId);
  await servidor.auth.admin.deleteUser(perfilId);
});

describe("RN-26: o assistente responde", () => {
  it("cumprimento: responde pela regra, sem IA, se apresentando e perguntando o que falta", async () => {
    const c = await novoCliente();
    const l = leitor([]);
    const enviar = meta();
    const r = await assistenteResponde(servidor, { clienteId: c.id, wamid: "wamid.x", texto: "Oi, boa tarde" }, { leitor: l, cota, enviar, digitando: semDigitar, ligadoNaEquipe: true });
    expect(r.tipo).toBe("respondeu");
    expect(l.chamadas).toBe(0);
    expect(enviar.enviadas).toHaveLength(1);
    expect(enviar.enviadas[0]!.para).toBe(c.whatsapp_id);
    expect(enviar.enviadas[0]!.texto).toMatch(/^Oi! Aqui é o assistente de A, da proteção veicular\. .*cotação/);
    const [s] = await saidas(c.id);
    expect(s).toMatchObject({ autor_nome: "Assistente", automatica: true, envio: "enviada" });
    expect(s!.wamid).toMatch(/^wamid\.saida-/);
    expect((await atendimento(c.id)).atendimento).toBe("assistente");
  });

  it("pergunta: a IA responde, gasta uma leitura, e a segunda resposta não se apresenta de novo", async () => {
    const c = await novoCliente();
    const enviar = meta();
    await assistenteResponde(servidor, { clienteId: c.id, wamid: "wamid.a", texto: "oi" }, { leitor: leitor([]), cota, enviar, digitando: semDigitar, ligadoNaEquipe: true });
    const l = leitor([respostaDaIa("Dá sim! Qual é o ano do carro e em que cidade você mora?")]);
    const r = await assistenteResponde(servidor, { clienteId: c.id, wamid: "wamid.b", texto: "vocês fazem proteção pra Onix?" }, { leitor: l, cota, enviar, digitando: semDigitar, ligadoNaEquipe: true });
    expect(r).toMatchObject({ tipo: "respondeu", deIa: true, passou: false });
    expect(l.chamadas).toBe(1);
    expect(enviar.enviadas[1]!.texto).toBe("Dá sim! Qual é o ano do carro e em que cidade você mora?");
  });

  it("a IA escreve um valor: a resposta dela não sai e o consultor assume", async () => {
    const c = await novoCliente();
    const enviar = meta();
    const r = await assistenteResponde(
      servidor,
      { clienteId: c.id, wamid: "wamid.c", texto: "quanto fica por mês?" },
      { leitor: leitor([respostaDaIa("Fica uns R$ 189 por mês!")]), cota, enviar, digitando: semDigitar, ligadoNaEquipe: true },
    );
    expect(r).toMatchObject({ tipo: "respondeu", passou: true });
    expect(enviar.enviadas[0]!.texto).not.toMatch(/189|R\$/);
    const a = await atendimento(c.id);
    expect(a.atendimento).toBe("consultor");
    expect(a.atendimento_motivo).toContain("barrada");
    const { data: eventos } = await servidor.from("eventos").select("tipo, detalhe").eq("cliente_id", c.id).eq("tipo", "atendimento");
    expect(eventos).toHaveLength(1);
  });

  it("com modelo, ano e cidade na ficha: sem IA, diz o valor FIPE e passa para o consultor cotar", async () => {
    const c = await novoCliente({
      veiculo_modelo: "Corolla",
      veiculo_ano: 2022,
      cidade: "Ribeirão Preto",
      fipe_minimo: 112000,
      fipe_maximo: 129077,
      fipe_referencia: "dezembro de 2026",
    });
    const l = leitor([]);
    const enviar = meta();
    const r = await assistenteResponde(servidor, { clienteId: c.id, wamid: "wamid.d", texto: "e aí, consegue fazer?" }, { leitor: l, cota, enviar, digitando: semDigitar, ligadoNaEquipe: true });
    expect(r).toMatchObject({ tipo: "respondeu", passou: true, motivo: "Pronto para cotar.", deIa: false });
    expect(l.chamadas).toBe(0);
    expect(enviar.enviadas[0]!.texto.replace(/\s/g, " ")).toContain("Pela tabela FIPE de dezembro de 2026, o seu Corolla 2022 vale de R$ 112.000 a R$ 129.077");
    expect((await atendimento(c.id)).atendimento).toBe("consultor");
  });

  it("fica calado quando o consultor atende, fora da janela, no teto ou desligado na equipe", async () => {
    const opcoes = { leitor: leitor([]), cota, enviar: meta(), digitando: semDigitar, ligadoNaEquipe: true };
    const comConsultor = await novoCliente({ atendimento: "consultor" });
    expect((await assistenteResponde(servidor, { clienteId: comConsultor.id, wamid: "w", texto: "oi" }, opcoes)).tipo).toBe("calado");
    const foraDaJanela = await novoCliente({ whatsapp_janela_ate: new Date(Date.now() - 60e3).toISOString() });
    expect((await assistenteResponde(servidor, { clienteId: foraDaJanela.id, wamid: "w", texto: "oi" }, opcoes)).tipo).toBe("calado");
    const desligado = await novoCliente();
    expect((await assistenteResponde(servidor, { clienteId: desligado.id, wamid: "w", texto: "oi" }, { ...opcoes, ligadoNaEquipe: false })).tipo).toBe("calado");

    const noTeto = await novoCliente();
    const variadas = { ...opcoes, leitor: leitor(Array.from({ length: 5 }, (_, i) => respostaDaIa(`Resposta ${i}: qual é o carro?`))) };
    for (let i = 0; i < 5; i++) await assistenteResponde(servidor, { clienteId: noTeto.id, wamid: `w${i}`, texto: `pergunta ${i}` }, variadas);
    const sexta = await assistenteResponde(servidor, { clienteId: noTeto.id, wamid: "w6", texto: "pergunta 6" }, variadas);
    expect(sexta).toMatchObject({ tipo: "calado", motivo: expect.stringContaining("teto") });
    expect(opcoes.enviar.enviadas).toHaveLength(5);
  });

  it("a Meta recusa (número fora da lista de teste): a resposta fica no histórico como não entregue", async () => {
    const c = await novoCliente();
    const r = await assistenteResponde(
      servidor,
      { clienteId: c.id, wamid: "wamid.e", texto: "bom dia" },
      { leitor: leitor([]), cota, enviar: meta("Número de teste da Meta: este celular não está na lista de quem pode receber."), digitando: semDigitar, ligadoNaEquipe: true },
    );
    expect(r).toMatchObject({ tipo: "respondeu", enviada: false });
    const [s] = await saidas(c.id);
    expect(s).toMatchObject({ envio: "falhou", wamid: null });
    expect(s!.envio_erro).toContain("lista");
  });

  it("mensagem nova pelo webhook: lê, preenche a ficha e o assistente responde depois", async () => {
    const RESPOSTA = readFileSync(join(__dirname, "..", "ia", "__respostas__", "onix-valida.json"), "utf8").replace("2027-01-01", somarDias(hoje, 5));
    const enviar = meta();
    const l = leitor([RESPOSTA]);
    const [r] = await receberDoWhatsapp(
      servidor,
      [
        {
          wamid: `wamid.entrada-${sufixo}`,
          waId: waId(),
          nomeDoPerfil: "Marcos Teste",
          numeroId: "100000000000001",
          enviadaEm: new Date().toISOString(),
          tipo: "texto",
          texto: "Bom dia! Quanto fica a proteção pra um Onix 2019? Moro em Campinas.",
          midia: null,
        },
      ],
      { numeroId: "100000000000001", baixar: async () => null, leitor: l, assistente: { enviar, digitando: semDigitar, ligadoNaEquipe: true } },
    );
    expect(r?.tipo).toBe("recebida");
    if (r?.tipo !== "recebida") return;
    expect(r.leitura?.tipo).toBe("lida");
    expect(r.assistente).toMatchObject({ tipo: "respondeu", passou: true });
    // A leitura preencheu Onix 2019 e Campinas: a ficha está pronta para cotar e a IA não é chamada de novo.
    expect(l.chamadas).toBe(1);
    expect(enviar.enviadas[0]!.texto).toMatch(/^Oi! Aqui é o assistente/);
  });
});

const API_FIPE = "https://fipe.parallelum.com.br/api/v2/cars";
// Formato real da API v2 da FIPE; o cache usa as mesmas URLs e é apagado antes e depois.
const FIPE_ONIX: Record<string, unknown> = {
  [`${API_FIPE}/brands`]: [
    { code: "23", name: "GM - Chevrolet" },
    { code: "56", name: "Toyota" },
  ],
  [`${API_FIPE}/brands/23/years`]: [{ code: "2019-1", name: "2019 Gasolina" }],
  [`${API_FIPE}/brands/23/years/2019-1/models`]: [
    { code: "7826", name: "ONIX HATCH LT 1.0 8V FlexPower 5p Mec." },
    { code: "7827", name: "ONIX HATCH LTZ 1.4 8V FlexPower 5p Aut." },
  ],
  [`${API_FIPE}/brands/23/models/7826/years/2019-1`]: { price: "R$ 52.300,00", model: "ONIX HATCH LT 1.0", referenceMonth: "dezembro de 2026" },
  [`${API_FIPE}/brands/23/models/7827/years/2019-1`]: { price: "R$ 61.900,00", model: "ONIX HATCH LTZ 1.4", referenceMonth: "dezembro de 2026" },
};
const fipeOnix = async (url: string) => {
  if (!(url in FIPE_ONIX)) throw new Error(`sem resposta para ${url}`);
  return FIPE_ONIX[url];
};
const limparCacheDaFipe = () => servidor.from("fipe_consultas").delete().in("url", Object.keys(FIPE_ONIX));

/** Uma mensagem do cliente que chegou pelo WhatsApp, como o webhook grava. */
async function mensagemDoCliente(clienteId: string, wamid: string, texto: string, segundosAtras: number) {
  const { data: conversa } = await servidor.from("conversas").insert({ cliente_id: clienteId, autor_id: perfilId, origem: "whatsapp", texto, situacao: "lida" }).select("id").single();
  const { error } = await servidor.from("mensagens").insert({
    conversa_id: conversa!.id,
    cliente_id: clienteId,
    enviada_em: new Date(Date.now() - segundosAtras * 1000).toISOString(),
    autor_nome: "Cliente",
    lado: "cliente",
    texto,
    tipo: "texto",
    impressao: randomBytes(32).toString("hex"),
    wamid,
  });
  if (error) throw error;
  return conversa!.id;
}

describe("RN-26: o assistente entende a conversa", () => {
  it("o cliente troca de carro: responde com o carro novo (esperando confirmação), não com o da ficha", async () => {
    await limparCacheDaFipe();
    const c = await novoCliente({
      veiculo_marca: "Toyota",
      veiculo_modelo: "Corolla",
      veiculo_ano: 2022,
      cidade: "Ribeirão Preto",
      uf: "SP",
      fipe_chave: "toyota|corolla|2022",
      fipe_minimo: 109476,
      fipe_maximo: 129077,
      fipe_referencia: "dezembro de 2026",
    });
    const conversaId = await mensagemDoCliente(c.id, "wamid.onix", "oi, quanto fica a proteção pro meu onix 2019? moro em campinas", 1);
    const { data: leitura } = await servidor.from("leituras").insert({ conversa_id: conversaId, cliente_id: c.id, modelo: "modelo-de-teste" }).select("id").single();
    await servidor.from("mudancas").insert(
      [
        ["veiculo_modelo", "Onix"],
        ["veiculo_ano", 2019],
        ["cidade", "Campinas"],
      ].map(([campo, valor]) => ({ leitura_id: leitura!.id, cliente_id: c.id, campo: campo as string, valor_anterior: null, valor_novo: valor, situacao: "pendente" })),
    );
    const l = leitor([]);
    const enviar = meta();
    const r = await assistenteResponde(
      servidor,
      { clienteId: c.id, wamid: "wamid.onix", texto: "oi, quanto fica a proteção pro meu onix 2019? moro em campinas" },
      { leitor: l, cota, enviar, digitando: semDigitar, ligadoNaEquipe: true, fipe: fipeOnix },
    );
    await limparCacheDaFipe();
    expect(r).toMatchObject({ tipo: "respondeu", passou: true, deIa: false });
    expect(l.chamadas).toBe(0);
    const texto = enviar.enviadas[0]!.texto.replace(/\s/g, " ");
    expect(texto).toContain("o seu Onix 2019 vale de R$ 52.300 a R$ 61.900");
    expect(texto).not.toContain("Corolla");
    // A ficha não muda sozinha (RN-15): o Corolla continua até o consultor confirmar.
    const { data: ficha } = await servidor.from("clientes").select("veiculo_modelo").eq("id", c.id).single();
    expect(ficha?.veiculo_modelo).toBe("Corolla");
  });

  it("várias mensagens seguidas: só a mais nova responde", async () => {
    const c = await novoCliente();
    await mensagemDoCliente(c.id, "wamid.primeira", "oi", 5);
    await mensagemDoCliente(c.id, "wamid.segunda", "tenho um gol", 1);
    const enviar = meta();
    const opcoes = { leitor: leitor([respostaDaIa("Legal! Qual é o ano do Gol e a sua cidade?")]), cota, enviar, digitando: semDigitar, ligadoNaEquipe: true };
    const antiga = await assistenteResponde(servidor, { clienteId: c.id, wamid: "wamid.primeira", texto: "oi" }, opcoes);
    expect(antiga).toMatchObject({ tipo: "calado", motivo: expect.stringContaining("mais nova") });
    const nova = await assistenteResponde(servidor, { clienteId: c.id, wamid: "wamid.segunda", texto: "tenho um gol" }, opcoes);
    expect(nova.tipo).toBe("respondeu");
    expect(enviar.enviadas).toHaveLength(1);
  });

  it("a IA só vê a conversa deste cliente, curta e sem CPF, telefone ou e-mail", async () => {
    const outro = await novoCliente({ nome: "Fulano Segredo" });
    await mensagemDoCliente(outro.id, "wamid.outro", "meu carro é um Civic 2015, placa XYZ9K88", 3);
    const c = await novoCliente({ nome: "Bruna Teste" });
    await mensagemDoCliente(c.id, "wamid.b1", "oi, quero cotar meu HB20", 4);
    await mensagemDoCliente(c.id, "wamid.b2", "meu cpf é 123.456.789-09 e o email bruna@exemplo.com, ano 2020", 1);
    const pedidos: string[] = [];
    const l: Leitor = {
      modelos: ["modelo-de-teste"],
      ligada: true,
      limite: 15,
      chamar: (async (_m, pedido) => {
        pedidos.push(pedido.texto);
        return respostaDaIa("Anotado! E em que cidade você mora?");
      }) as Chamar,
    };
    const enviar = meta();
    const r = await assistenteResponde(servidor, { clienteId: c.id, wamid: "wamid.b2", texto: "meu cpf é 123.456.789-09 e o email bruna@exemplo.com, ano 2020" }, { leitor: l, cota, enviar, digitando: semDigitar, ligadoNaEquipe: true });
    expect(r).toMatchObject({ tipo: "respondeu", deIa: true });
    expect(pedidos).toHaveLength(1);
    const p = pedidos[0]!;
    expect(p).toContain("HB20");
    expect(p).toContain("[cpf]");
    expect(p).toContain("[e-mail]");
    expect(p).not.toMatch(/123\.456|bruna@|Civic|Fulano|XYZ9K88/);
  });

  it("a IA fora do ar: a regra responde perguntando o que falta, e a leitura não é gasta", async () => {
    const c = await novoCliente({ veiculo_modelo: "Gol" });
    const enviar = meta();
    const foraDoAr: Leitor = {
      modelos: ["modelo-de-teste"],
      ligada: true,
      limite: 15,
      chamar: (async () => {
        throw new Error("503: alta demanda");
      }) as Chamar,
    };
    const r = await assistenteResponde(servidor, { clienteId: c.id, wamid: "wamid.fora", texto: "vocês fazem pra Gol?" }, { leitor: foraDoAr, cota, enviar, digitando: semDigitar, ligadoNaEquipe: true });
    expect(r).toMatchObject({ tipo: "respondeu", deIa: false, passou: false });
    expect(enviar.enviadas[0]!.texto).toContain("me conta o ano e em que cidade você mora?");
  });

  it("a IA fora do ar com a ficha completa: sai a passagem com a FIPE", async () => {
    const c = await novoCliente({ veiculo_modelo: "Corolla", veiculo_ano: 2022, cidade: "Ribeirão Preto", fipe_minimo: 109476, fipe_maximo: 129077, fipe_referencia: "dezembro de 2026" });
    const enviar = meta();
    const sem: Leitor = { modelos: ["m"], ligada: false, limite: 15, chamar: (async () => "") as Chamar };
    const r = await assistenteResponde(servidor, { clienteId: c.id, wamid: "wamid.fora2", texto: "cobre roubo?" }, { leitor: sem, cota, enviar, digitando: semDigitar, ligadoNaEquipe: true });
    expect(r).toMatchObject({ tipo: "respondeu", passou: true, deIa: false });
    expect(enviar.enviadas[0]!.texto.replace(/\s/g, " ")).toContain("Corolla 2022 vale de R$ 109.476");
  });

  it("não manda a mesma resposta duas vezes seguidas", async () => {
    const c = await novoCliente();
    const enviar = meta();
    const opcoes = { leitor: leitor([]), cota, enviar, digitando: semDigitar, ligadoNaEquipe: true };
    await assistenteResponde(servidor, { clienteId: c.id, wamid: "w1", texto: "oi" }, opcoes);
    await assistenteResponde(servidor, { clienteId: c.id, wamid: "w2", texto: "oi" }, opcoes);
    const terceira = await assistenteResponde(servidor, { clienteId: c.id, wamid: "w3", texto: "oi" }, opcoes);
    expect(terceira).toMatchObject({ tipo: "calado", motivo: expect.stringContaining("igual") });
    expect(enviar.enviadas).toHaveLength(2);
  });

  it("cumprimento pelo webhook não gasta leitura da IA", async () => {
    const enviar = meta();
    const l = leitor([]);
    const [r] = await receberDoWhatsapp(
      servidor,
      [{ wamid: `wamid.oi-${sufixo}`, waId: waId(), nomeDoPerfil: "Carla Teste", numeroId: "100000000000001", enviadaEm: new Date().toISOString(), tipo: "texto", texto: "Oi, bom dia!", midia: null }],
      { numeroId: "100000000000001", baixar: async () => null, leitor: l, assistente: { enviar, digitando: semDigitar, ligadoNaEquipe: true } },
    );
    expect(r?.tipo).toBe("recebida");
    if (r?.tipo !== "recebida") return;
    expect(l.chamadas).toBe(0);
    expect(r.leitura).toBeNull();
    expect(r.assistente).toMatchObject({ tipo: "respondeu" });
    const { data: conversa } = await servidor.from("conversas").select("situacao").eq("id", r.conversaId).single();
    expect(conversa?.situacao).toBe("sem_novidade");
  });
});

describe("RN-27: o consultor responde pelo Prosa", () => {
  it("dentro da janela: envia, guarda com o nome dele e assume o atendimento", async () => {
    const c = await novoCliente();
    const enviar = meta();
    const r = await responderComoConsultor(servidor, { clienteId: c.id, perfilId, perfilNome: "Diego Teste", texto: "Oi! Te mando a cotação já já." }, enviar);
    expect(r).toEqual({ ok: true });
    expect(enviar.enviadas).toEqual([{ para: c.whatsapp_id, texto: "Oi! Te mando a cotação já já." }]);
    const [s] = await saidas(c.id);
    expect(s).toMatchObject({ autor_nome: "Diego Teste", automatica: false, envio: "enviada" });
    expect((await atendimento(c.id)).atendimento).toBe("consultor");
  });

  it("fora da janela ou sem WhatsApp: não envia e explica", async () => {
    const fora = await novoCliente({ whatsapp_janela_ate: new Date(Date.now() - 1000).toISOString() });
    const enviar = meta();
    const r = await responderComoConsultor(servidor, { clienteId: fora.id, perfilId, perfilNome: "Diego", texto: "oi" }, enviar);
    expect(r.ok).toBe(false);
    expect(!r.ok && r.erro).toContain("24 horas");
    const semZap = await novoCliente({ whatsapp_id: null });
    expect((await responderComoConsultor(servidor, { clienteId: semZap.id, perfilId, perfilNome: "Diego", texto: "oi" }, enviar)).ok).toBe(false);
    expect(enviar.enviadas).toHaveLength(0);
  });
});
