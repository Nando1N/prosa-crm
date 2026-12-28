import { type Page, test } from "@playwright/test";

/**
 * Tira as imagens do manual (docs/manual/imagens). Não é um teste: roda só com
 * FOTOS=1 npm run e2e -- manual --project=claro
 */
test.skip(process.env.FOTOS !== "1", "Só gera as imagens com FOTOS=1");

const PASTA = "docs/manual/imagens";

async function entrar(page: Page, email: string, senha: string) {
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(senha);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL((url) => !url.pathname.startsWith("/entrar"));
}

async function foto(page: Page, nome: string, inteira = false) {
  await page.waitForLoadState("networkidle");
  await page.screenshot({ path: `${PASTA}/${nome}.png`, fullPage: inteira });
}

test("imagens do consultor", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/entrar");
  await foto(page, "01-entrar");

  await entrar(page, process.env.SEED_CONSULTOR_EMAIL!, process.env.SEED_CONSULTOR_SENHA!);
  await foto(page, "02-hoje");

  await page.setViewportSize({ width: 390, height: 844 });
  await foto(page, "03-hoje-celular");
  await page.setViewportSize({ width: 1280, height: 800 });

  // Fernanda tem uma mudança esperando confirmação nos dados de exemplo.
  await page.goto("/clientes?q=Fernanda");
  await page.locator(".lista-clientes a").first().click();
  await page.waitForURL(/\/clientes\/[0-9a-f-]{36}$/);
  await foto(page, "04-ficha");

  await page.getByRole("button", { name: "Usar uma conversa de exemplo" }).click();
  await page.getByRole("heading", { name: "Trazer conversa do WhatsApp" }).scrollIntoViewIfNeeded();
  await page.locator('section[aria-labelledby="titulo-conversa"]').screenshot({ path: `${PASTA}/05-trazer-conversa.png` });

  await page.getByRole("link", { name: "Ver a leitura" }).first().click();
  await page.waitForURL(/\/leituras\//);
  await foto(page, "06-leitura", true);

  await page.goto("/funil");
  await foto(page, "07-funil");
});

test("imagens do gestor", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await entrar(page, process.env.SEED_GESTOR_EMAIL!, process.env.SEED_GESTOR_SENHA!);
  await foto(page, "08-time", true);
  await page.goto("/pessoas");
  await foto(page, "09-pessoas");
});
