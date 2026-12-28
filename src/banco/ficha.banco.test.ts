import { randomBytes } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { lerFiltros } from "@/motor/lista-de-clientes";
import { buscarLista } from "./clientes";
import type { Database } from "./tipos";

/**
 * RN-41 e RN-42 contra o Supabase do .env.local: npm run test:banco
 * Um gestor e dois consultores temporários, apagados no fim com tudo o que é deles.
 */
type Banco = SupabaseClient<Database>;
const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const publica = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const novo = (chave: string): Banco => createClient<Database>(url, chave, { auth: { persistSession: false, autoRefreshToken: false } });
const servidor = novo(process.env.SUPABASE_SECRET_KEY!);
const [gestor, a, b] = [novo(publica), novo(publica), novo(publica)];
const sufixo = randomBytes(4).toString("hex");
const senha = randomBytes(18).toString("base64url");
const pessoas: string[] = [];
const marcadores: string[] = [];
let clienteId = "";

async function criarPessoa(nome: string, papel: "gestor" | "consultor", cliente: Banco) {
  const email = `ficha-${nome}-${sufixo}@prosa.invalid`;
  const { data, error } = await servidor.auth.admin.createUser({ email, password: senha, email_confirm: true });
  if (error || !data.user) throw error ?? new Error("sem usuário");
  pessoas.push(data.user.id);
  const perfil = await servidor.from("perfis").insert({ id: data.user.id, nome: `Ficha ${nome}`, papel });
  if (perfil.error) throw perfil.error;
  const login = await cliente.auth.signInWithPassword({ email, password: senha });
  if (login.error) throw login.error;
  return data.user.id;
}

beforeAll(async () => {
  await criarPessoa("gestor", "gestor", gestor);
  const idA = await criarPessoa("a", "consultor", a);
  await criarPessoa("b", "consultor", b);
  const { data, error } = await a
    .from("clientes")
    .insert({ consultor_id: idA, nome: "Ficha Cheia", email: `cheia-${sufixo}@example.com`, veiculo_placa: "BRA2E19", proximo_contato_em: "2030-01-10", proximo_contato_hora: "14:30" })
    .select("id")
    .single();
  if (error) throw error;
  clienteId = data.id;
});

afterAll(async () => {
  if (marcadores.length) await servidor.from("marcadores").delete().in("id", marcadores);
  if (pessoas.length) await servidor.from("clientes").delete().in("consultor_id", pessoas);
  // Primeiro desativa: se apagar falhar, a conta que sobra não recebe lead do WhatsApp (RN-25).
  if (pessoas.length) await servidor.from("perfis").update({ ativo: false }).in("id", pessoas);
  for (const id of pessoas) await servidor.auth.admin.deleteUser(id);
});

describe("RN-41: a ficha completa", () => {
  it("a lista acha pelo e-mail e pela placa, e traz a hora do retorno", async () => {
    for (const q of [`cheia-${sufixo}`, "bra2e19"]) {
      const { clientes } = await buscarLista(a, lerFiltros({ q }));
      expect(clientes.map((c) => c.id)).toContain(clienteId);
      expect(clientes.find((c) => c.id === clienteId)).toMatchObject({ placa: "BRA2E19", proximoContatoHora: "14:30" });
    }
    expect((await buscarLista(b, lerFiltros({ q: `cheia-${sufixo}` }))).total).toBe(0);
  });

  it("placa fora do formato é recusada pelo banco", async () => {
    const { error } = await a.from("clientes").update({ veiculo_placa: "12-ABC" }).eq("id", clienteId);
    expect(error).not.toBeNull();
  });

  it("só o gestor cria marcador; quem atende marca, e a lista filtra por ele", async () => {
    const negado = await a.from("marcadores").insert({ nome: `Negado ${sufixo}`, cor: "azul" });
    expect(negado.error).not.toBeNull();
    const { data, error } = await gestor.from("marcadores").insert({ nome: `Teste ${sufixo}`, cor: "azul" }).select("id").single();
    expect(error).toBeNull();
    marcadores.push(data!.id);

    const deOutro = await b.from("clientes_marcadores").insert({ cliente_id: clienteId, marcador_id: data!.id });
    expect(deOutro.error).not.toBeNull();
    expect((await a.from("clientes_marcadores").insert({ cliente_id: clienteId, marcador_id: data!.id })).error).toBeNull();

    const lista = await buscarLista(a, lerFiltros({ marcador: data!.id }));
    expect(lista.clientes.map((c) => c.id)).toEqual([clienteId]);
    expect(lista.marcadores[data!.id]).toBe(1);
    expect(lista.clientes[0]!.marcadores[0]).toMatchObject({ nome: `Teste ${sufixo}`, cor: "azul" });
  });

  it("os outros veículos seguem o cliente: o colega não vê nem acrescenta", async () => {
    expect((await a.from("veiculos").insert({ cliente_id: clienteId, modelo: "Fiorino", ano: 2020 })).error).toBeNull();
    expect((await b.from("veiculos").insert({ cliente_id: clienteId, modelo: "Gol" })).error).not.toBeNull();
    expect((await b.from("veiculos").select("id").eq("cliente_id", clienteId)).data).toEqual([]);
  });

  it("sem dia combinado não sobra hora solta", async () => {
    const { data } = await a.from("clientes").update({ proximo_contato_em: null }).eq("id", clienteId).select("proximo_contato_hora").single();
    expect(data!.proximo_contato_hora).toBeNull();
  });
});

describe("RN-42: as conversas do Pergunte são de cada um", () => {
  it("o dono cria, renomeia e apaga; a auditoria do gestor continua", async () => {
    const chat = await a.from("chats_do_prosa").insert({ titulo: "Minha conversa" }).select("id").single();
    expect(chat.error).toBeNull();
    const id = chat.data!.id;
    expect((await b.from("chats_do_prosa").select("id").eq("id", id)).data).toEqual([]);
    // Ninguém escolhe o dono: a coluna nem aceita escrita.
    expect((await b.from("chats_do_prosa").insert({ perfil_id: pessoas[1]!, titulo: "De outro" })).error).not.toBeNull();

    const fala = await a.from("conversas_do_prosa").insert({ perfil_id: pessoas[1]!, chat_id: id, pergunta: "oi", resposta: "oi" });
    expect(fala.error).toBeNull();
    expect((await a.from("chats_do_prosa").update({ titulo: "Outro nome" }).eq("id", id).select("titulo").single()).data!.titulo).toBe("Outro nome");
    expect((await a.from("chats_do_prosa").delete().eq("id", id)).error).toBeNull();

    const { data } = await gestor.from("conversas_do_prosa").select("chat_id").eq("perfil_id", pessoas[1]!);
    expect(data).toEqual([{ chat_id: null }]);
  });
});

describe("RN-43: o cofre de fotos só abre pelo servidor", () => {
  it("nem visitante nem quem tem login lê, lista ou grava direto no cofre", async () => {
    const nome = `teste-${sufixo}`;
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    expect((await servidor.storage.from("fotos").upload(nome, png, { contentType: "image/png" })).error).toBeNull();
    try {
      for (const cliente of [novo(publica), a, gestor]) {
        expect((await cliente.storage.from("fotos").download(nome)).error).not.toBeNull();
        expect((await cliente.storage.from("fotos").createSignedUrl(nome, 60)).error).not.toBeNull();
        expect((await cliente.storage.from("fotos").list()).data ?? []).toEqual([]);
        expect((await cliente.storage.from("fotos").upload(`${nome}-de-fora`, png, { contentType: "image/png" })).error).not.toBeNull();
      }
    } finally {
      await servidor.storage.from("fotos").remove([nome]);
    }
  });
});
