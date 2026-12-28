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

function waId() {
  return `551698${String(parseInt(randomBytes(4).toString("hex"), 16)).padStart(7, "0").slice(0, 7)}`;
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
    expect(enviar.enviadas[0]!.texto).toMatch(/^Oi! Aqui é o assistente do A, da proteção veicular\. .*cotação/);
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
    for (let i = 0; i < 5; i++) await assistenteResponde(servidor, { clienteId: noTeto.id, wamid: `w${i}`, texto: "oi" }, opcoes);
    const sexta = await assistenteResponde(servidor, { clienteId: noTeto.id, wamid: "w6", texto: "oi" }, opcoes);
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
