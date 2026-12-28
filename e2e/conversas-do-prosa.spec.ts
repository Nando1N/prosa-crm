import { expect, test } from "@playwright/test";

/** RN-42: cada assunto na sua conversa, com histórico, nome e apagar. Só usa a conta de demonstração do gestor. */
const { SEED_GESTOR_EMAIL, SEED_GESTOR_SENHA } = process.env;
test.skip(!SEED_GESTOR_EMAIL || !SEED_GESTOR_SENHA, "Sem os acessos de demonstração no .env.local");

test("a pessoa abre conversas separadas, volta a uma antiga, muda o nome e apaga", async ({ page }) => {
  const nome = `Prova ${Date.now() % 1_000_000}`;
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill(SEED_GESTOR_EMAIL!);
  await page.getByLabel("Senha").fill(SEED_GESTOR_SENHA!);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL("**/time");
  await page.goto("/pergunte");

  const lista = page.getByRole("navigation", { name: "Suas conversas" });
  const falas = page.locator(".chat-fala");
  const abrirLista = async () => {
    const botao = page.getByRole("button", { name: /^Conversas/ });
    if ((await botao.isVisible()) && (await botao.getAttribute("aria-expanded")) === "false") await botao.click();
  };

  // A conversa nova começa com o convite e ganha o nome da primeira pergunta.
  await expect(page.getByRole("heading", { name: /No que posso ajudar\?/ })).toBeVisible();
  await page.getByLabel("Sua pergunta").fill("Como está a meta?");
  await page.keyboard.press("Enter");
  await page.waitForURL(/\/pergunte\?c=/);
  const primeira = page.url();
  await expect(page.getByRole("heading", { name: "Como está a meta?" })).toBeVisible();
  await expect(falas).toHaveCount(2);

  // Outra conversa não leva as falas da primeira.
  await page.getByRole("link", { name: "Nova conversa" }).click();
  await page.waitForURL(/\/pergunte$/);
  await expect(falas).toHaveCount(0);
  await page.getByLabel("Sua pergunta").fill("Quem vendeu mais este mês?");
  await page.keyboard.press("Enter");
  await page.waitForURL(/\/pergunte\?c=/);
  expect(page.url()).not.toBe(primeira);
  await expect(falas).toHaveCount(2);

  // A antiga volta inteira, pelo link da lista.
  await abrirLista();
  await lista.getByRole("link", { name: "Como está a meta?" }).first().click();
  await page.waitForURL(primeira);
  await expect(falas.first()).toHaveText("Como está a meta?");
  await expect(falas).toHaveCount(2);

  // O nome muda na hora, no título e na lista.
  await page.getByRole("button", { name: "Mudar o nome da conversa" }).click();
  await page.getByLabel("Nome da conversa").fill(nome);
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByRole("heading", { name: nome })).toBeVisible();
  await abrirLista();
  await expect(lista.getByRole("link", { name: nome })).toHaveAttribute("aria-current", "page");

  // Apagar pede confirmação, diz o que acontece e tira da lista. A prova apaga as duas que abriu.
  await page.getByRole("button", { name: "Apagar" }).click();
  await expect(page.getByText("continuam no registro que o gestor vê")).toBeVisible();
  await page.getByRole("button", { name: "Sim, apagar" }).click();
  await page.waitForURL(/\/pergunte$/);
  await abrirLista();
  await expect(lista.getByRole("link", { name: nome })).toHaveCount(0);
  await lista.getByRole("link", { name: "Quem vendeu mais este mês?" }).first().click();
  await page.waitForURL(/\/pergunte\?c=/);
  await page.getByRole("button", { name: "Apagar" }).click();
  await page.getByRole("button", { name: "Sim, apagar" }).click();
  await page.waitForURL(/\/pergunte$/);

  // Endereço de conversa que não existe mais volta para a conversa nova.
  await page.goto(primeira);
  await page.waitForURL(/\/pergunte$/);
});
