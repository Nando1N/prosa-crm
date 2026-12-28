import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ErroDoProvedor, type Chamar } from "@/ia/ler";
import { diaEmSaoPaulo, hojeEmSaoPaulo, somarDias } from "@/motor/datas";
import { guardarAudio, guardarConversa, guardarRelato, type Leitor, lerConversa } from "./leitura";
import type { Database } from "./tipos";

/**
 * O caminho inteiro de uma conversa, contra o Supabase do .env.local (npm run test:banco),
 * com o banco de um consultor temporário: RLS, gatilhos e cota valem de verdade.
 * Só a IA é trocada por uma resposta escrita à mão; nenhum teste chama o Gemini.
 */
type Banco = SupabaseClient<Database>;
const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const novo = (chave: string): Banco => createClient<Database>(url, chave, { auth: { persistSession: false, autoRefreshToken: false } });
const servidor = novo(process.env.SUPABASE_SECRET_KEY!);
const consultor = novo(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);

const sufixo = randomBytes(4).toString("hex");
let perfilId = "";

const hoje = hojeEmSaoPaulo();
const [ano, mes, dia] = hoje.split("-");
const CONVERSA = [
  `${dia}/${mes}/${ano} 08:02 - Marcos: Bom dia! Quanto fica a proteção pra um Onix 2019?`,
  `${dia}/${mes}/${ano} 08:05 - Teste: Fica R$ 189 por mês, com adesão de R$ 350.`,
  `${dia}/${mes}/${ano} 08:20 - Marcos: Achei meio salgado essa adesão. Moro em Campinas, tem rastreador incluso?`,
  `${dia}/${mes}/${ano} 08:30 - Marcos: Me chama sexta que eu vejo com minha esposa.`,
].join("\n");

// A resposta escrita à mão, com a data do próximo contato a 5 dias de hoje.
const RESPOSTA = readFileSync(join(__dirname, "..", "ia", "__respostas__", "onix-valida.json"), "utf8").replace("2027-01-01", somarDias(hoje, 5));

function leitor(saidas: (string | Error)[], extra: Partial<Leitor> = {}): Leitor & { chamadas: number } {
  const l = {
    chamadas: 0,
    modelos: ["modelo-de-teste"],
    ligada: true,
    limite: 15,
    chamar: (async () => {
      l.chamadas++;
      const s = saidas.shift();
      if (s === undefined) throw new Error("chamada a mais");
      if (s instanceof Error) throw s;
      return s;
    }) as Chamar,
    ...extra,
  };
  return l;
}

async function novoCliente(nome: string) {
  const { data, error } = await consultor.from("clientes").insert({ consultor_id: perfilId, nome, etapa: "conversando" }).select("id").single();
  if (error) throw error;
  return data.id;
}

async function usadasHoje() {
  const { data } = await consultor.from("uso_ia").select("leituras").eq("perfil_id", perfilId).eq("dia", hoje).maybeSingle();
  return data?.leituras ?? 0;
}

beforeAll(async () => {
  const email = `teste-leitura-${sufixo}@prosa.invalid`;
  const senha = randomBytes(18).toString("base64url");
  const { data, error } = await servidor.auth.admin.createUser({ email, password: senha, email_confirm: true });
  if (error || !data.user) throw error ?? new Error("sem usuário");
  perfilId = data.user.id;
  const perfil = await servidor.from("perfis").insert({ id: perfilId, nome: "Teste", papel: "consultor" });
  if (perfil.error) throw perfil.error;
  const login = await consultor.auth.signInWithPassword({ email, password: senha });
  if (login.error) throw login.error;
});

afterAll(async () => {
  if (!perfilId) return;
  await servidor.from("clientes").delete().eq("consultor_id", perfilId);
  await servidor.auth.admin.deleteUser(perfilId);
});

describe("colar uma conversa", () => {
  it("salva, lê, aplica o que é seguro e deixa a etapa esperando (RN-14, RN-15)", async () => {
    const clienteId = await novoCliente("Marcos");
    const l = leitor([RESPOSTA]);
    const r = await guardarConversa(consultor, { perfilId, clienteId, texto: CONVERSA, origem: "colada", consultor: "Teste" }, l);

    expect(r.tipo).toBe("salva");
    if (r.tipo !== "salva" || r.leitura.tipo !== "lida") throw new Error(JSON.stringify(r));
    expect(r.leitura.pendentes).toBe(1);

    const { data: cliente } = await consultor.from("clientes").select("*").eq("id", clienteId).single();
    expect(cliente).toMatchObject({
      cidade: "Campinas",
      uf: "SP",
      veiculo_modelo: "Onix",
      veiculo_ano: 2019,
      temperatura: "morno",
      etapa: "conversando",
      proximo_contato_em: somarDias(hoje, 5),
      objecoes: ["acha a adesão cara"],
    });
    expect(cliente?.resumo).toContain("Onix");
    expect(cliente?.mensagem_sugerida).toContain("Marcos");
    // O gatilho marca a última conversa com a mensagem mais nova.
    expect(diaEmSaoPaulo(cliente!.ultima_conversa_em!)).toBe(hoje);

    const { data: mensagens } = await consultor.from("mensagens").select("lado, autor_nome").eq("cliente_id", clienteId);
    expect(mensagens).toHaveLength(4);
    expect(mensagens?.filter((m) => m.lado === "consultor")).toHaveLength(1);

    const { data: mudancas } = await consultor.from("mudancas").select("campo, situacao").eq("leitura_id", r.leitura.leituraId);
    expect(mudancas?.find((m) => m.campo === "etapa")?.situacao).toBe("pendente");
    expect(mudancas?.find((m) => m.campo === "cidade")?.situacao).toBe("aplicada");

    const { data: conversa } = await consultor.from("conversas").select("situacao").eq("id", r.conversaId).single();
    expect(conversa?.situacao).toBe("lida");
  });

  it("colar de novo a mesma conversa não chama a IA (RN-17)", async () => {
    const clienteId = await novoCliente("Marcos repetido");
    await guardarConversa(consultor, { perfilId, clienteId, texto: CONVERSA, origem: "colada", consultor: "Teste" }, leitor([RESPOSTA]));
    const l = leitor([]);
    const r = await guardarConversa(consultor, { perfilId, clienteId, texto: CONVERSA, origem: "colada", consultor: "Teste" }, l);
    expect(r.tipo).toBe("nada_novo");
    expect(l.chamadas).toBe(0);
  });

  it("texto sem mensagens do WhatsApp é recusado sem salvar nada", async () => {
    const clienteId = await novoCliente("Sem formato");
    const r = await guardarConversa(consultor, { perfilId, clienteId, texto: "liguei e ele pediu pra voltar amanhã", origem: "colada", consultor: null }, leitor([]));
    expect(r.tipo).toBe("erro");
    const { count } = await consultor.from("conversas").select("id", { count: "exact", head: true }).eq("cliente_id", clienteId);
    expect(count).toBe(0);
  });
});

describe("RN-19: sem IA, a conversa fica salva como Não lida", () => {
  it("quando a IA falha, salva Não lida, registra o erro e devolve a leitura à cota", async () => {
    const clienteId = await novoCliente("Falha");
    const antes = await usadasHoje();
    const r = await guardarConversa(
      consultor,
      { perfilId, clienteId, texto: CONVERSA, origem: "colada", consultor: "Teste" },
      leitor([new ErroDoProvedor("cota", 429)]),
    );
    if (r.tipo !== "salva") throw new Error(JSON.stringify(r));
    expect(r.leitura).toEqual({ tipo: "nao_lida", motivo: "A cota gratuita da IA acabou por agora." });
    expect(await usadasHoje()).toBe(antes);

    const { data: conversa } = await consultor.from("conversas").select("situacao").eq("id", r.conversaId).single();
    expect(conversa?.situacao).toBe("nao_lida");
    const { data: leituras } = await consultor.from("leituras").select("erro").eq("conversa_id", r.conversaId);
    expect(leituras?.[0]?.erro).toBe("A cota gratuita da IA acabou por agora.");

    // "Ler de novo" funciona quando a IA volta.
    const segunda = await lerConversa(consultor, r.conversaId, leitor([RESPOSTA]));
    expect(segunda.tipo).toBe("lida");
  });

  it("com a IA desligada, salva sem ler e sem gastar cota", async () => {
    const clienteId = await novoCliente("Sem IA");
    const antes = await usadasHoje();
    const l = leitor([], { ligada: false });
    const r = await guardarConversa(consultor, { perfilId, clienteId, texto: CONVERSA, origem: "colada", consultor: "Teste" }, l);
    expect(r.tipo === "salva" && r.leitura.tipo).toBe("nao_lida");
    expect(l.chamadas).toBe(0);
    expect(await usadasHoje()).toBe(antes);
  });

  it("no limite do dia, salva sem ler (RN-18)", async () => {
    const clienteId = await novoCliente("Limite");
    const l = leitor([], { limite: 0 });
    const r = await guardarConversa(consultor, { perfilId, clienteId, texto: CONVERSA, origem: "colada", consultor: "Teste" }, l);
    expect(r.tipo === "salva" && r.leitura.tipo).toBe("nao_lida");
    expect(l.chamadas).toBe(0);
  });
});

describe("RN-22: o áudio vira texto e o arquivo não é guardado", () => {
  const FALA = "Bom dia! Quanto fica a proteção pra um Onix 2019? Achei meio salgado essa adesão. Moro em Campinas, tem rastreador incluso? Me chama sexta que eu vejo com minha esposa.";
  const audio = { base64: Buffer.from("áudio de mentira").toString("base64"), tipo: "audio/ogg" };

  it("transcreve, guarda só o texto e lê como uma conversa", async () => {
    const clienteId = await novoCliente("Marcos do áudio");
    const antes = await usadasHoje();
    const l = leitor([JSON.stringify({ transcricao: FALA }), RESPOSTA]);
    const r = await guardarAudio(consultor, { perfilId, clienteId, audio, quemFala: "cliente", nomeDoConsultor: "Teste" }, l);
    if (r.tipo !== "salva" || r.leitura.tipo !== "lida") throw new Error(JSON.stringify(r));
    expect(l.chamadas).toBe(2);
    // Transcrever e ler contam duas leituras do dia.
    expect(await usadasHoje()).toBe(antes + 2);

    const { data: conversa } = await consultor.from("conversas").select("origem, texto, situacao").eq("id", r.conversaId).single();
    expect(conversa).toEqual({ origem: "audio", texto: FALA, situacao: "lida" });
    const { data: mensagens } = await consultor.from("mensagens").select("autor_nome, lado, texto").eq("conversa_id", r.conversaId);
    expect(mensagens).toEqual([{ autor_nome: "Marcos do áudio", lado: "cliente", texto: FALA }]);
    // Nada do arquivo no banco: nem na conversa, nem nas mensagens.
    expect(JSON.stringify({ conversa, mensagens })).not.toContain(audio.base64);

    const { data: cliente } = await consultor.from("clientes").select("cidade, veiculo_ano").eq("id", clienteId).single();
    expect(cliente).toEqual({ cidade: "Campinas", veiculo_ano: 2019 });
  });

  it("quando a transcrição falha, não salva nada e devolve a cota", async () => {
    const clienteId = await novoCliente("Áudio que falhou");
    const antes = await usadasHoje();
    const r = await guardarAudio(
      consultor,
      { perfilId, clienteId, audio, quemFala: "consultor", nomeDoConsultor: "Teste" },
      leitor([new ErroDoProvedor("formato", 400)]),
    );
    expect(r).toEqual({ tipo: "erro", erro: "O áudio não foi transcrito. A IA não aceitou este pedido. Se for um áudio, tente outro formato." });
    expect(await usadasHoje()).toBe(antes);
    const { count } = await consultor.from("conversas").select("id", { count: "exact", head: true }).eq("cliente_id", clienteId);
    expect(count).toBe(0);
  });

  it("áudio sem fala é recusado sem salvar nada", async () => {
    const clienteId = await novoCliente("Áudio mudo");
    const r = await guardarAudio(consultor, { perfilId, clienteId, audio, quemFala: "consultor", nomeDoConsultor: "Teste" }, leitor(['{"transcricao":"  "}']));
    expect(r.tipo).toBe("erro");
    const { count } = await consultor.from("conversas").select("id", { count: "exact", head: true }).eq("cliente_id", clienteId);
    expect(count).toBe(0);
  });

  it("sem IA ligada, o áudio é recusado na hora, porque não pode ser guardado", async () => {
    const clienteId = await novoCliente("Áudio sem IA");
    const l = leitor([], { ligada: false });
    const r = await guardarAudio(consultor, { perfilId, clienteId, audio, quemFala: "consultor", nomeDoConsultor: "Teste" }, l);
    expect(r.tipo).toBe("erro");
    expect(l.chamadas).toBe(0);
  });
});

describe("RN-29: Contar ao Prosa", () => {
  // O relato do consultor traz, com as palavras dele, os trechos que a leitura prova.
  const RELATO =
    "Liguei agora. Ele quer pra um Onix 2019, disse: Moro em Campinas. Achei meio salgado essa adesão, e perguntou se tem rastreador incluso? No fim: Me chama sexta que eu vejo com minha esposa.";

  it("o relato vira mensagem do consultor e passa pela leitura, com prova", async () => {
    const clienteId = await novoCliente("Marcos do relato");
    const l = leitor([RESPOSTA]);
    const r = await guardarRelato(consultor, { perfilId, clienteId, texto: RELATO, nomeDoConsultor: "Teste" }, l);
    if (r.tipo !== "salva" || r.leitura.tipo !== "lida") throw new Error(JSON.stringify(r));
    expect(l.chamadas).toBe(1);
    const { data: conversa } = await consultor.from("conversas").select("origem, situacao").eq("id", r.conversaId).single();
    expect(conversa).toEqual({ origem: "anotacao", situacao: "lida" });
    const { data: mensagens } = await consultor.from("mensagens").select("autor_nome, lado, texto").eq("conversa_id", r.conversaId);
    expect(mensagens).toEqual([{ autor_nome: "Teste", lado: "consultor", texto: RELATO }]);
    const { data: cliente } = await consultor.from("clientes").select("cidade, veiculo_ano").eq("id", clienteId).single();
    expect(cliente).toEqual({ cidade: "Campinas", veiculo_ano: 2019 });
  });

  it("sem IA, o relato fica no histórico como Não lida e não gasta cota", async () => {
    const clienteId = await novoCliente("Relato sem IA");
    const antes = await usadasHoje();
    const l = leitor([], { ligada: false });
    const r = await guardarRelato(consultor, { perfilId, clienteId, texto: "Liguei, não atendeu.", nomeDoConsultor: "Teste" }, l);
    expect(r).toMatchObject({ tipo: "salva", leitura: { tipo: "nao_lida" } });
    expect(l.chamadas).toBe(0);
    expect(await usadasHoje()).toBe(antes);
  });

  it("relato vazio ou longo demais é recusado sem salvar", async () => {
    const clienteId = await novoCliente("Relato vazio");
    expect((await guardarRelato(consultor, { perfilId, clienteId, texto: "   ", nomeDoConsultor: "Teste" }, leitor([]))).tipo).toBe("erro");
    expect((await guardarRelato(consultor, { perfilId, clienteId, texto: "x".repeat(2001), nomeDoConsultor: "Teste" }, leitor([]))).tipo).toBe("erro");
    const { count } = await consultor.from("conversas").select("id", { count: "exact", head: true }).eq("cliente_id", clienteId);
    expect(count).toBe(0);
  });
});
