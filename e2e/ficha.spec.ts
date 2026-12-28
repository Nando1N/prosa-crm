import { expect, test } from "@playwright/test";

/** RN-41: a ficha se preenche no lugar, e o que foi salvo volta ao recarregar. */
const email = process.env.SEED_CONSULTOR_EMAIL;
const senha = process.env.SEED_CONSULTOR_SENHA;
test.skip(!email || !senha, "Sem os acessos de demonstração no .env.local");

test("preencher no lugar, marcar o cliente, combinar o retorno e achar pela placa", async ({ page }) => {
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill(email!);
  await page.getByLabel("Senha").fill(senha!);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/entrar"));

  const nome = `Teste Ficha ${Date.now()}`;
  const placa = `TST${Date.now() % 10}A${String(Date.now()).slice(-2)}`;
  await page.goto("/clientes/novo");
  await page.locator('input[name="nome"]').fill(nome);
  await page.getByRole("button", { name: "Cadastrar" }).click();
  await page.waitForURL(/\/clientes\/[0-9a-f-]{36}$/);

  // O que falta aparece como atalho: abre a parte certa já no campo.
  await page.getByRole("button", { name: "Placa", exact: true }).click();
  await expect(page.locator('input[name="veiculo_placa"]')).toBeFocused();
  await page.locator('input[name="veiculo_placa"]').fill(placa.toLowerCase());
  await page.locator('input[name="veiculo_modelo"]').fill("Onix");
  await page.locator(".parte-da-ficha[data-editando]").getByRole("button", { name: "Salvar" }).click();
  await expect(page.locator(".parte-da-ficha .placa")).toHaveText(placa);

  await page.locator(".proximo-contato").getByRole("button", { name: "Amanhã" }).click();
  await expect(page.locator(".retorno-dia")).toBeVisible();

  await page.locator(".mais-marcador").click();
  const primeiro = page.getByRole("group", { name: "Marcadores do cliente" }).getByRole("checkbox").first();
  await primeiro.click();
  await expect(primeiro).toHaveAttribute("aria-checked", "true");
  await page.waitForLoadState("networkidle");

  await page.reload();
  await expect(page.locator(".parte-da-ficha .placa")).toHaveText(placa);
  await expect(page.locator(".ficha-topo .marcador").first()).toBeVisible();

  await page.goto(`/clientes?q=${placa}`);
  await expect(page.locator(".tabela-clientes tbody").getByRole("link", { name: nome })).toBeVisible();
  await expect(page.locator(".marcadores-da-linha .marcador")).toHaveCount(1);
});
