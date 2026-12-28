import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Chamar } from "@/ia/ler";
import { hojeEmSaoPaulo, somarDias } from "@/motor/datas";
import type { MensagemRecebida } from "@/motor/whatsapp-oficial";
import type { Leitor } from "./leitura";
import type { Database } from "./tipos";
import { type BaixarMidia, receberDoWhatsapp } from "./whatsapp";

/**
 * RN-25 contra o Supabase do .env.local (npm run test:banco), com o banco do
 * servidor, como o webhook usa. Só a IA e o download da Meta são trocados.
 * O consultor temporário entra no sistema e não tem clientes, então recebe os leads novos.
 */
type Banco = SupabaseClient<Database>;
const servidor: Banco = createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const sufixo = randomBytes(4).toString("hex");
const NUMERO = "100000000000001";
let perfilId = "";
const hoje = hojeEmSaoPaulo();
const RESPOSTA = readFileSync(join(__dirname, "..", "ia", "__respostas__", "onix-valida.json"), "utf8").replace("2027-01-01", somarDias(hoje, 5));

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

const semMidia: BaixarMidia = async () => null;

/** Um celular fictício (16) 99…: sem o 9 do começo, o quinto dígito ainda é de celular. */
function waIdFicticio(): string {
  return `551699${String(parseInt(randomBytes(4).toString("hex"), 16)).padStart(7, "0").slice(0, 7)}`;
}

function mensagem(parcial: Partial<MensagemRecebida>): MensagemRecebida {
  return {
    wamid: `wamid.teste-${sufixo}-${randomBytes(4).toString("hex")}`,
    waId: waIdFicticio(),
    nomeDoPerfil: "Marcos Teste",
    numeroId: NUMERO,
    enviadaEm: new Date().toISOString(),
    tipo: "texto",
    texto: "Bom dia! Quanto fica a proteção pra um Onix 2019? Achei meio salgado essa adesão. Moro em Campinas, tem rastreador incluso? Me chama sexta que eu vejo com minha esposa.",
    midia: null,
    ...parcial,
  };
}

async function usadasHoje() {
  const { data } = await servidor.from("uso_ia").select("leituras").eq("perfil_id", perfilId).eq("dia", hoje).maybeSingle();
  return data?.leituras ?? 0;
}

beforeAll(async () => {
  const email = `teste-whatsapp-${sufixo}@prosa.invalid`;
  const senha = randomBytes(18).toString("base64url");
  const { data, error } = await servidor.auth.admin.createUser({ email, password: senha, email_confirm: true });
  if (error || !data.user) throw error ?? new Error("sem usuário");
  perfilId = data.user.id;
  // "A" no começo do nome desempata a favor dele se outro consultor também estiver sem clientes.
  const perfil = await servidor.from("perfis").insert({ id: perfilId, nome: `A Teste WhatsApp ${sufixo}`, papel: "consultor" });
  if (perfil.error) throw perfil.error;
  // O lead novo vai para quem entrou no sistema há pouco (#120): o consultor da prova entra uma vez.
  const visitante = createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
  const login = await visitante.auth.signInWithPassword({ email, password: senha });
  if (login.error) throw login.error;
});

afterAll(async () => {
  if (!perfilId) return;
  await servidor.from("clientes").delete().eq("consultor_id", perfilId);
  await servidor.from("uso_ia").delete().eq("perfil_id", perfilId);
  await servidor.auth.admin.deleteUser(perfilId);
});

describe("RN-25: mensagem pelo número oficial", () => {
  it("número desconhecido vira lead do consultor com menos clientes, e a IA lê na cota dele", async () => {
    const m = mensagem({});
    const l = leitor([RESPOSTA]);
    const [r] = await receberDoWhatsapp(servidor, [m], { numeroId: NUMERO, baixar: semMidia, leitor: l });

    expect(r?.tipo).toBe("recebida");
    if (r?.tipo !== "recebida") return;
    expect(r.clienteNovo).toBe(true);
    expect(r.leitura?.tipo).toBe("lida");
    expect(l.chamadas).toBe(1);
    expect(await usadasHoje()).toBe(1);

    const { data: cliente } = await servidor.from("clientes").select("nome, consultor_id, telefone, whatsapp_id, whatsapp_janela_ate, veiculo_modelo, etapa").eq("id", r.clienteId).single();
    expect(cliente).toMatchObject({ nome: "Marcos Teste", consultor_id: perfilId, telefone: `+${m.waId}`, whatsapp_id: m.waId, veiculo_modelo: "Onix" });
    expect(new Date(cliente!.whatsapp_janela_ate!).getTime() - new Date(m.enviadaEm).getTime()).toBe(24 * 60 * 60 * 1000);

    const { data: conversa } = await servidor.from("conversas").select("origem, autor_id, situacao").eq("id", r.conversaId).single();
    expect(conversa).toEqual({ origem: "whatsapp", autor_id: perfilId, situacao: "lida" });
  });

  it("o mesmo wamid reenviado pela Meta não entra de novo nem gasta leitura", async () => {
    const m = mensagem({});
    const l = leitor([RESPOSTA]);
    await receberDoWhatsapp(servidor, [m], { numeroId: NUMERO, baixar: semMidia, leitor: l });
    const antes = await usadasHoje();
    const [r] = await receberDoWhatsapp(servidor, [m], { numeroId: NUMERO, baixar: semMidia, leitor: l });
    expect(r).toMatchObject({ tipo: "ignorada", motivo: "repetida" });
    expect(l.chamadas).toBe(1);
    expect(await usadasHoje()).toBe(antes);
  });

  it("cliente já cadastrado pelo telefone, mesmo com o wa_id sem o 9, recebe a conversa", async () => {
    const waIdCom9 = waIdFicticio();
    const semO9 = `${waIdCom9.slice(0, 4)}${waIdCom9.slice(5)}`;
    const { data: existente } = await servidor
      .from("clientes")
      .insert({ consultor_id: perfilId, nome: "Dona Cida Teste", telefone: `+${waIdCom9}`, etapa: "conversando" })
      .select("id")
      .single();
    // Só acha pelo 9 que volta se o quinto dígito for de celular (6 a 9): o waIdFicticio garante o 9.
    const [r] = await receberDoWhatsapp(servidor, [mensagem({ waId: semO9, nomeDoPerfil: "Cida", tipo: "outro", texto: null })], { numeroId: NUMERO, baixar: semMidia, leitor: leitor([]) });
    expect(r).toMatchObject({ tipo: "recebida", clienteId: existente!.id, clienteNovo: false, leitura: null });
    const { data: cliente } = await servidor.from("clientes").select("nome, whatsapp_id").eq("id", existente!.id).single();
    expect(cliente).toEqual({ nome: "Dona Cida Teste", whatsapp_id: semO9 });
  });

  it("mensagem para outro número é ignorada", async () => {
    const [r] = await receberDoWhatsapp(servidor, [mensagem({ numeroId: "999" })], { numeroId: NUMERO, baixar: semMidia, leitor: leitor([]) });
    expect(r).toMatchObject({ tipo: "ignorada", motivo: "outro número" });
  });

  it("áudio que não baixa fica no histórico como não transcrito e devolve a leitura", async () => {
    const antes = await usadasHoje();
    const [r] = await receberDoWhatsapp(servidor, [mensagem({ tipo: "audio", texto: null, midia: { id: "MID", mime: "audio/ogg" } })], {
      numeroId: NUMERO,
      baixar: semMidia,
      leitor: leitor([]),
    });
    expect(r).toMatchObject({ tipo: "recebida", leitura: null });
    if (r?.tipo !== "recebida") return;
    const { data: msg } = await servidor.from("mensagens").select("texto, tipo, lado").eq("conversa_id", r.conversaId).single();
    expect(msg).toEqual({ texto: "[áudio que não foi transcrito]", tipo: "midia", lado: "cliente" });
    expect(await usadasHoje()).toBe(antes);
  });

  it("áudio do cliente é transcrito e lido, gastando duas leituras", async () => {
    const antes = await usadasHoje();
    const baixar: BaixarMidia = async () => ({ base64: Buffer.from("audio-falso").toString("base64"), tipo: "audio/ogg" });
    const transcricao = JSON.stringify({ transcricao: "Oi, aqui é o Marcos. Quanto fica a proteção pra um Onix 2019? Achei meio salgado essa adesão. Moro em Campinas, tem rastreador incluso? Me chama sexta que eu vejo com minha esposa." });
    const [r] = await receberDoWhatsapp(servidor, [mensagem({ tipo: "audio", texto: null, midia: { id: "MID", mime: "audio/ogg" } })], {
      numeroId: NUMERO,
      baixar,
      leitor: leitor([transcricao, RESPOSTA]),
    });
    expect(r).toMatchObject({ tipo: "recebida" });
    if (r?.tipo !== "recebida") return;
    expect(r.leitura?.tipo).toBe("lida");
    expect(await usadasHoje()).toBe(antes + 2);
  });
});
