import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";

/**
 * Trazer conversa sem gastar a cota da IA: confere o que acontece no
 * navegador antes de salvar (ler o .zip, achar os autores, sugerir o cliente).
 */

const email = process.env.SEED_CONSULTOR_EMAIL;
const senha = process.env.SEED_CONSULTOR_SENHA;
test.skip(!email || !senha, "Sem os acessos de demonstração no .env.local");

async function entrar(page: Page) {
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill(email!);
  await page.getByLabel("Senha").fill(senha!);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL((url) => !url.pathname.startsWith("/entrar"));
}

function conversaCom(cliente: string) {
  return [`26/12/2026 14:02 - ${cliente}: Boa tarde! Quanto fica pra um Onix 2019?`, "26/12/2026 14:05 - Rafael Souza: Boa tarde! Fica R$ 189 por mês."].join("\n");
}

test.beforeEach(async ({ page }) => {
  await entrar(page);
});

test("o .zip exportado pelo iPhone vira conversa, e o consultor é achado sozinho", async ({ page }) => {
  await page.goto("/clientes");
  await page.locator(".tabela-clientes tbody a").first().click();
  await page.waitForURL(/\/clientes\/[0-9a-f-]{36}$/);
  await page.getByRole("tab", { name: "Conversa" }).click();
  await page.getByRole("radio", { name: /Trazer conversa/ }).check({ force: true });
  await page.locator('input[type="file"][accept*=".zip"]').setInputFiles(join(__dirname, "..", "src", "motor", "__arquivos__", "conversa-iphone.zip"));
  await expect(page.getByText("Conversa tirada do .zip: _chat.txt")).toBeVisible();
  await expect(page.locator('textarea[name="conversa"]')).toHaveValue(/Marcos Lima: Boa tarde!/);
  await expect(page.getByText("3 mensagens. Quem é você nesta conversa?")).toBeVisible();
  await expect(page.getByRole("radio", { name: "Rafael Souza" })).toBeChecked();
});

test("Trazer conversa pelo menu sugere o cliente pelo nome que aparece na conversa", async ({ page }) => {
  const nome = `Paula Sugestão ${Date.now()}`;
  await page.goto("/clientes/novo");
  await page.locator('input[name="nome"]').fill(nome);
  await page.getByRole("button", { name: "Cadastrar" }).click();
  await page.waitForURL(/\/clientes\/[0-9a-f-]{36}$/);
  const id = page.url().split("/").pop()!;

  await page.getByRole("button", { name: "Novo: trazer conversa ou cliente" }).click();
  await page.getByRole("link", { name: "Trazer conversa" }).click();
  await page.waitForURL(/\/conversa$/);
  await page.locator('textarea[name="conversa"]').fill(conversaCom(nome));
  await expect(page.locator('input[name="cliente"]')).toHaveValue(id);
  await expect(page.getByText("Sugerido pelo nome que aparece na conversa. Confira.")).toBeVisible();
});

test("conversa de alguém que não é cliente sugere cadastrar, com o nome já preenchido", async ({ page }) => {
  await page.goto("/conversa");
  await page.locator('textarea[name="conversa"]').fill(conversaCom("Cliente Que Não Existe"));
  await expect(page.locator('input[name="cliente"]')).toHaveValue("novo");
  await expect(page.getByLabel("Nome do cliente novo")).toHaveValue("Cliente Que Não Existe");
});

test("o botão de Hoje leva para Trazer conversa", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Trazer conversa" }).click();
  await expect(page.getByRole("heading", { name: "Trazer conversa" })).toBeVisible();
});
