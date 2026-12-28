import { randomBytes } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Database } from "./tipos";

/**
 * Roda contra o Supabase do .env.local: npm run test:banco
 * Cria um gestor e dois consultores temporários, confere RLS e gatilhos, e apaga tudo no fim.
 */
type Banco = SupabaseClient<Database>;
const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const publica = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const novo = (chave: string): Banco => createClient<Database>(url, chave, { auth: { persistSession: false, autoRefreshToken: false } });

const servidor = novo(process.env.SUPABASE_SECRET_KEY!);
const anonimo = novo(publica);
const gestor = novo(publica);
const consultorA = novo(publica);
const consultorB = novo(publica);

const sufixo = randomBytes(4).toString("hex");
const senha = randomBytes(18).toString("base64url");
const ids: Record<"gestor" | "a" | "b", string> = { gestor: "", a: "", b: "" };
const telefone = (final: string) => `+5511${String(9_0000_0000 + parseInt(sufixo.slice(0, 4), 16)).slice(0, 5)}${final}`;

async function criarPessoa(chave: keyof typeof ids, papel: "gestor" | "consultor", cliente: Banco) {
  const email = `teste-${chave}-${sufixo}@prosa.invalid`;
  const { data, error } = await servidor.auth.admin.createUser({ email, password: senha, email_confirm: true });
  if (error || !data.user) throw error ?? new Error("sem usuário");
  ids[chave] = data.user.id;
  const perfil = await servidor.from("perfis").insert({ id: data.user.id, nome: `Teste ${chave}`, papel });
  if (perfil.error) throw perfil.error;
  const login = await cliente.auth.signInWithPassword({ email, password: senha });
  if (login.error) throw login.error;
}

async function novoCliente(cliente: Banco, consultorId: string, extra: Partial<Database["public"]["Tables"]["clientes"]["Insert"]> = {}) {
  const { data, error } = await cliente
    .from("clientes")
    .insert({ consultor_id: consultorId, nome: "Cliente de teste", ...extra })
    .select()
    .single();
  if (error) throw error;
  return data;
}

beforeAll(async () => {
  await criarPessoa("gestor", "gestor", gestor);
  await criarPessoa("a", "consultor", consultorA);
  await criarPessoa("b", "consultor", consultorB);
});

afterAll(async () => {
  const todos = Object.values(ids).filter(Boolean);
  if (todos.length) await servidor.from("clientes").delete().in("consultor_id", todos);
  for (const id of todos) await servidor.auth.admin.deleteUser(id);
});

describe("RN-01: consultor vê e altera só os próprios clientes", () => {
  it("B não vê, não altera e não traz conversa para o cliente de A", async () => {
    const doA = await novoCliente(consultorA, ids.a);

    const ver = await consultorB.from("clientes").select("id").eq("id", doA.id);
    expect(ver.data).toEqual([]);

    const mudar = await consultorB.from("clientes").update({ nome: "Invadido" }).eq("id", doA.id).select();
    expect(mudar.data).toEqual([]);

    const conversa = await consultorB.from("conversas").insert({ cliente_id: doA.id, autor_id: ids.b, origem: "anotacao", texto: "oi" });
    expect(conversa.error).not.toBeNull();
  });

  it("consultor não cadastra cliente em nome de outro", async () => {
    const { error } = await consultorA.from("clientes").insert({ consultor_id: ids.b, nome: "Cliente do colega" });
    expect(error).not.toBeNull();
  });

  it("visitante sem login não vê nada", async () => {
    const { data } = await anonimo.from("clientes").select("id");
    expect(data ?? []).toEqual([]);
  });
});

describe("RN-02: gestor vê tudo e transfere", () => {
  it("consultor não transfere o próprio cliente", async () => {
    const doA = await novoCliente(consultorA, ids.a);
    const { error } = await consultorA.from("clientes").update({ consultor_id: ids.b }).eq("id", doA.id);
    expect(error?.message).toContain("Só o gestor transfere cliente");
  });

  it("gestor transfere, o histórico registra, e só o novo consultor passa a ver", async () => {
    const doA = await novoCliente(consultorA, ids.a);
    await consultorA.from("conversas").insert({ cliente_id: doA.id, autor_id: ids.a, origem: "anotacao", texto: "Ligou pedindo cotação" });

    const { error } = await gestor.from("clientes").update({ consultor_id: ids.b }).eq("id", doA.id);
    expect(error).toBeNull();

    expect((await consultorA.from("clientes").select("id").eq("id", doA.id)).data).toEqual([]);
    expect((await consultorB.from("clientes").select("id").eq("id", doA.id)).data).toHaveLength(1);
    expect((await consultorB.from("conversas").select("id").eq("cliente_id", doA.id)).data).toHaveLength(1);

    const eventos = await gestor.from("eventos").select("tipo, autor_id, detalhe").eq("cliente_id", doA.id).eq("tipo", "transferencia");
    expect(eventos.data?.[0]).toMatchObject({ autor_id: ids.gestor, detalhe: { de: ids.a, para: ids.b } });
  });
});

describe("RN-03: usuário desativado perde o acesso na hora", () => {
  it("com a sessão aberta, deixa de ver os próprios clientes", async () => {
    await novoCliente(consultorB, ids.b);
    expect((await consultorB.from("clientes").select("id")).data?.length).toBeGreaterThan(0);

    await servidor.from("perfis").update({ ativo: false }).eq("id", ids.b);
    expect((await consultorB.from("clientes").select("id")).data).toEqual([]);
    await servidor.from("perfis").update({ ativo: true }).eq("id", ids.b);
  });
});

describe("RN-04: um telefone pertence a um só cliente", () => {
  it("o segundo cadastro com o mesmo número é recusado, sem mostrar o outro cliente", async () => {
    const numero = telefone("1234");
    await novoCliente(consultorA, ids.a, { telefone: numero });
    const { error } = await consultorB.from("clientes").insert({ consultor_id: ids.b, nome: "Outro", telefone: numero });
    expect(error?.code).toBe("23505");
  });
});

describe("RN-06, RN-07 e RN-09: etapas", () => {
  it("o banco recusa perdido sem motivo, e outro sem texto", async () => {
    const c = await novoCliente(consultorA, ids.a);
    expect((await consultorA.from("clientes").update({ etapa: "perdido" }).eq("id", c.id)).error).not.toBeNull();
    expect((await consultorA.from("clientes").update({ etapa: "perdido", motivo_perda: "outro" }).eq("id", c.id)).error).not.toBeNull();
  });

  it("fechar limpa o próximo passo; reabrir apaga o motivo e registra quem reabriu", async () => {
    const c = await novoCliente(consultorA, ids.a, { proximo_passo: "Ligar", proximo_contato_em: "2027-01-05" });
    const perdido = await consultorA.from("clientes").update({ etapa: "perdido", motivo_perda: "preco" }).eq("id", c.id).select().single();
    expect(perdido.data).toMatchObject({ proximo_passo: null, proximo_contato_em: null, motivo_perda: "preco" });

    const reaberto = await consultorA.from("clientes").update({ etapa: "conversando" }).eq("id", c.id).select().single();
    expect(reaberto.data).toMatchObject({ motivo_perda: null });

    const eventos = await consultorA.from("eventos").select("tipo, autor_id").eq("cliente_id", c.id).order("em");
    expect(eventos.data?.map((e) => e.tipo)).toEqual(["criado", "etapa", "reaberto"]);
    expect(eventos.data?.at(-1)?.autor_id).toBe(ids.a);
  });
});

describe("RN-13, RN-17 e RN-21: conversas e mensagens", () => {
  it("a mensagem mais nova vira a última conversa, e a mesma impressão não entra duas vezes", async () => {
    const c = await novoCliente(consultorA, ids.a);
    const conversa = await consultorA.from("conversas").insert({ cliente_id: c.id, autor_id: ids.a, origem: "colada", texto: "..." }).select().single();
    const mensagem = {
      conversa_id: conversa.data!.id,
      cliente_id: c.id,
      enviada_em: "2026-12-24T10:00:00-03:00",
      autor_nome: "Marcos",
      texto: "oi",
      impressao: "a".repeat(64),
    };
    expect((await consultorA.from("mensagens").insert(mensagem)).error).toBeNull();
    expect((await consultorA.from("mensagens").insert(mensagem)).error?.code).toBe("23505");

    const atualizado = await consultorA.from("clientes").select("ultima_conversa_em").eq("id", c.id).single();
    expect(new Date(atualizado.data!.ultima_conversa_em!).toISOString()).toBe("2026-12-24T13:00:00.000Z");
  });

  it("ninguém escreve o histórico à mão", async () => {
    const c = await novoCliente(consultorA, ids.a);
    const { error } = await consultorA.from("eventos").insert({ cliente_id: c.id, tipo: "edicao" });
    expect(error).not.toBeNull();
  });
});

describe("RN-18: limite diário de leituras", () => {
  it("conta até o limite e depois devolve -1; devolver_cota desfaz uma", async () => {
    expect((await consultorA.rpc("consumir_cota", { p_limite: 2 })).data).toBe(1);
    expect((await consultorA.rpc("consumir_cota", { p_limite: 2 })).data).toBe(0);
    expect((await consultorA.rpc("consumir_cota", { p_limite: 2 })).data).toBe(-1);
    await consultorA.rpc("devolver_cota");
    expect((await consultorA.rpc("consumir_cota", { p_limite: 2 })).data).toBe(0);
  });

  it("ninguém mexe na cota direto pela tabela", async () => {
    const { error } = await consultorA.from("uso_ia").update({ leituras: 0 }).eq("perfil_id", ids.a);
    expect(error).not.toBeNull();
  });
});

describe("RN-30: metas", () => {
  // Um mês distante, para não esbarrar nas metas da demonstração.
  const mes = `2030-${String(1 + (parseInt(sufixo.slice(0, 2), 16) % 12)).padStart(2, "0")}-01`;
  afterAll(async () => {
    await servidor.from("metas").delete().eq("mes", mes);
  });

  it("o gestor define a meta do time e a de cada consultor", async () => {
    const { error } = await gestor.from("metas").insert([
      { perfil_id: null, mes, tipo: "vendas", alvo: 10 },
      { perfil_id: ids.a, mes, tipo: "vendas", alvo: 4 },
      { perfil_id: ids.b, mes, tipo: "vendas", alvo: 3 },
    ]);
    expect(error).toBeNull();
  });

  it("o consultor vê a dele e a do time, e não a do colega", async () => {
    const { data } = await consultorA.from("metas").select("perfil_id, alvo").eq("mes", mes);
    expect((data ?? []).map((m) => m.perfil_id).sort()).toEqual([ids.a, null].sort());
  });

  it("o consultor não cria nem muda meta, nem a própria", async () => {
    const criar = await consultorA.from("metas").insert({ perfil_id: ids.a, mes: "2031-01-01", tipo: "vendas", alvo: 99 });
    expect(criar.error).not.toBeNull();
    const mudar = await consultorA.from("metas").update({ alvo: 99 }).eq("mes", mes).select();
    expect(mudar.data ?? []).toEqual([]);
  });

  it("meta inválida é recusada pelo banco", async () => {
    const dia = await gestor.from("metas").insert({ perfil_id: ids.a, mes: "2030-02-15", tipo: "vendas", alvo: 1 });
    expect(dia.error).not.toBeNull();
    const repetida = await gestor.from("metas").insert({ perfil_id: null, mes, tipo: "vendas", alvo: 2 });
    expect(repetida.error).not.toBeNull();
  });
});

describe("RN-31: situação da IA para o aviso de cota", () => {
  it("visitante sem login não consulta", async () => {
    const { error } = await anonimo.rpc("situacao_da_ia");
    expect(error).not.toBeNull();
  });

  it("conta as leituras de quem pede e vê a falha de cota do Google de qualquer pessoa, sem dado de cliente", async () => {
    // Outros testes deste arquivo já podem ter gastado leituras: parte do que existe.
    const antes = (await consultorA.rpc("situacao_da_ia")).data?.[0]?.usadas ?? 0;
    const limite = antes + 2;
    expect((await consultorA.rpc("consumir_cota", { p_limite: limite })).data).toBe(1);
    expect((await consultorA.rpc("consumir_cota", { p_limite: limite })).data).toBe(0);
    expect((await consultorA.rpc("consumir_cota", { p_limite: limite })).data).toBe(-1);
    expect((await consultorA.rpc("situacao_da_ia")).data?.[0]?.usadas).toBe(limite);
    const deBAntes = (await consultorB.rpc("situacao_da_ia")).data?.[0]?.usadas ?? 0;
    expect(deBAntes).toBeLessThan(limite);

    // Uma leitura que falhou por cota, gravada como a leitura grava (ERRO_DE_COTA_DO_GOOGLE).
    const { ERRO_DE_COTA_DO_GOOGLE } = await import("@/motor/cota");
    const doA = await novoCliente(consultorA, ids.a);
    const conversa = await consultorA.from("conversas").insert({ cliente_id: doA.id, autor_id: ids.a, origem: "anotacao", texto: "oi" }).select().single();
    const falha = await consultorA.from("leituras").insert({ conversa_id: conversa.data!.id, cliente_id: doA.id, modelo: "teste", erro: ERRO_DE_COTA_DO_GOOGLE }).select("criada_em").single();
    expect(falha.error).toBeNull();
    try {
      const deB = (await consultorB.rpc("situacao_da_ia")).data?.[0];
      expect(deB?.ultima_falha_de_cota && new Date(deB.ultima_falha_de_cota).getTime()).toBe(new Date(falha.data!.criada_em).getTime());
      expect(Object.keys(deB ?? {}).sort()).toEqual(["ultima_falha_de_cota", "ultimo_sucesso", "usadas"]);
    } finally {
      // Não deixa o aviso aceso para quem estiver usando o app agora.
      await servidor.from("clientes").delete().eq("id", doA.id);
    }
  });
});
