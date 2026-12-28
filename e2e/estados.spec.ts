import { expect, type Page, test } from "@playwright/test";

/** Máscaras, erros e estados: o que acontece quando a pessoa erra, cola ou se perde. */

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

test("a senha pode ser conferida antes de enviar", async ({ page }) => {
  await page.goto("/entrar");
  await page.getByLabel("Senha").fill("segredo");
  await expect(page.getByLabel("Senha")).toHaveAttribute("type", "password");
  await page.getByRole("button", { name: "Mostrar o que digitei" }).click();
  await expect(page.getByLabel("Senha")).toHaveAttribute("type", "text");
});

test("senha errada explica o erro e não apaga o e-mail", async ({ page }) => {
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill("ninguem@prosa.test");
  await page.getByLabel("Senha").fill("errada");
  await page.getByRole("button", { name: "Entrar" }).click();
  await expect(page.locator(".recado.erro")).toBeVisible();
  await expect(page.getByLabel("E-mail")).toHaveValue("ninguem@prosa.test");
});

test("o telefone se arruma ao digitar e ao colar, e o erro mantém o que foi escrito", async ({ page }) => {
  await entrar(page);
  await page.goto("/clientes/novo");
  const telefone = page.locator('input[name="telefone"]');
  await telefone.pressSequentially("11987654321");
  await expect(telefone).toHaveValue("(11) 98765-4321");
  await telefone.fill("+55 (16) 3456-7890");
  await expect(telefone).toHaveValue("(16) 3456-7890");
  await page.locator('input[name="veiculo_ano"]').pressSequentially("20ab199");
  await expect(page.locator('input[name="veiculo_ano"]')).toHaveValue("2019");

  await page.locator('input[name="nome"]').fill("Só um teste");
  await telefone.fill("119");
  await page.getByRole("button", { name: "Cadastrar" }).click();
  await expect(page.locator(".recado.erro")).toContainText("Telefone inválido");
  await expect(telefone).toBeFocused();
  await expect(page.locator('input[name="nome"]')).toHaveValue("Só um teste");
});

test("endereço errado e cliente que não existe têm saída", async ({ page }) => {
  await entrar(page);
  await page.goto("/nao-existe");
  await expect(page.getByRole("heading", { name: "Esta página não existe" })).toBeVisible();
  await page.goto("/clientes/00000000-0000-4000-8000-000000000000");
  await expect(page.getByRole("heading", { name: "Não encontramos isso aqui" })).toBeVisible();
  await page.getByRole("link", { name: "Ver clientes" }).click();
  await expect(page.getByRole("heading", { name: "Clientes", level: 1 })).toBeVisible();
});

test("avisa quando a internet cai", async ({ page, context }) => {
  await page.goto("/entrar");
  await page.waitForLoadState("networkidle");
  await context.setOffline(true);
  await expect(page.getByText("Sem internet.")).toBeVisible();
  await context.setOffline(false);
  await expect(page.getByText("Sem internet.")).toBeHidden();
});
