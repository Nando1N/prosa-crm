import { createHmac, randomBytes } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";
import type { Database } from "../src/banco/tipos";

/**
 * O WhatsApp oficial de ponta a ponta, sem celular: o teste manda ao webhook
 * local um aviso no formato da Meta, assinado com o segredo do app, e confere
 * no banco o lead novo, a ficha preenchida pelo Gemini de verdade, a FIPE e a
 * resposta do assistente. O número é inventado e inválido (DDD 00): a Meta
 * recusa o envio, e a resposta fica guardada como não entregue, como deve.
 * Gasta leituras da IA, por isso só roda com IA_REAL=1:
 *
 *   IA_REAL=1 npm run e2e -- whatsapp-real --project=claro
 */

const segredo = process.env.WHATSAPP_SEGREDO_APP ?? "";
const numeroId = process.env.WHATSAPP_NUMERO_ID ?? "";
test.skip(process.env.IA_REAL !== "1", "Só com IA_REAL=1: chama o Gemini e a Meta de verdade");
test.skip(!segredo || !numeroId, "Sem o WhatsApp no .env.local");

const banco = createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
const waId = `5500${String(parseInt(randomBytes(4).toString("hex"), 16)).padStart(9, "0").slice(0, 9)}`;

function aviso(texto: string) {
  return JSON.stringify({
    object: "whatsapp_business_account",
    entry: [
      {
        id: "0",
        changes: [
          {
            field: "messages",
            value: {
              messaging_product: "whatsapp",
              metadata: { display_phone_number: "15550000000", phone_number_id: numeroId },
              contacts: [{ profile: { name: "Paulo Teste" }, wa_id: waId }],
              messages: [{ from: waId, id: `wamid.e2e-${randomBytes(6).toString("hex")}`, timestamp: String(Math.floor(Date.now() / 1000)), type: "text", text: { body: texto } }],
            },
          },
        ],
      },
    ],
  });
}
const assinar = (corpo: string) => `sha256=${createHmac("sha256", segredo).update(corpo).digest("hex")}`;

async function esperar<T>(buscar: () => Promise<T | null>, segundos = 60): Promise<T> {
  for (let i = 0; i < segundos; i++) {
    const r = await buscar();
    if (r) return r;
    await new Promise((ok) => setTimeout(ok, 1000));
  }
  throw new Error("O webhook não terminou a tempo.");
}

test.afterAll(async () => {
  await banco.from("clientes").delete().eq("whatsapp_id", waId);
});

test("aviso sem assinatura ou com assinatura errada é recusado", async ({ request }) => {
  const corpo = aviso("oi");
  expect((await request.post("/api/whatsapp", { data: corpo, headers: { "content-type": "application/json" } })).status()).toBe(401);
  expect((await request.post("/api/whatsapp", { data: corpo, headers: { "content-type": "application/json", "x-hub-signature-256": "sha256=00" } })).status()).toBe(401);
});

test("mensagem de um número novo vira lead, a IA preenche a ficha e o assistente responde com a FIPE", async ({ request }) => {
  test.setTimeout(150_000);
  const corpo = aviso("Boa tarde! Quanto fica a proteção pra um Onix 2019? Moro em Campinas.");
  const r = await request.post("/api/whatsapp", { data: corpo, headers: { "content-type": "application/json", "x-hub-signature-256": assinar(corpo) } });
  expect(r.status()).toBe(200);

  const resposta = await esperar(async () => {
    const { data } = await banco.from("mensagens").select("texto, envio, envio_erro, automatica, cliente_id").eq("lado", "consultor").eq("automatica", true).in("cliente_id", (await banco.from("clientes").select("id").eq("whatsapp_id", waId)).data?.map((c) => c.id) ?? []).maybeSingle();
    return data;
  }, 90);
  const { data: cliente } = await banco.from("clientes").select("nome, veiculo_modelo, veiculo_ano, cidade, fipe_minimo, atendimento, consultor:perfis!clientes_consultor_id_fkey(nome)").eq("id", resposta.cliente_id).single();

  expect(cliente).toMatchObject({ nome: "Paulo Teste", veiculo_modelo: "Onix", veiculo_ano: 2019, cidade: "Campinas", atendimento: "consultor" });
  expect(cliente!.fipe_minimo).toBeGreaterThan(10000);
  const primeiro = cliente!.consultor!.nome.split(" ")[0]!;
  expect(resposta.texto).toContain(`Aqui é o assistente de ${primeiro}`);
  expect(resposta.texto).toMatch(/tabela FIPE de .+ Onix 2019 vale/);
  expect(resposta.texto).not.toMatch(new RegExp(`\\b[oa] ${primeiro}\\b`));
  // Número inventado: a Meta recusa e a ficha mostra por quê.
  expect(resposta.envio).toBe("falhou");
  expect(resposta.envio_erro).toBeTruthy();
});
