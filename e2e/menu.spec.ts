import { expect, type Page, test } from "@playwright/test";

/** RN-38: o menu em uso. Só lê: nenhum cliente muda. */
const CONTAS = {
  consultor: { email: process.env.SEED_CONSULTOR_EMAIL, senha: process.env.SEED_CONSULTOR_SENHA },
  gestor: { email: process.env.SEED_GESTOR_EMAIL, senha: process.env.SEED_GESTOR_SENHA },
};
test.skip(!CONTAS.consultor.senha || !CONTAS.gestor.senha, "Sem os acessos de demonstração no .env.local");

async function entrar(page: Page, papel: keyof typeof CONTAS) {
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill(CONTAS[papel].email!);
  await page.getByLabel("Senha").fill(CONTAS[papel].senha!);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL((url) => !url.pathname.startsWith("/entrar"));
}
const sino = (page: Page) => page.getByRole("button", { name: /^Avisos/ });
const conta = (page: Page) => page.getByRole("button", { name: /^Sua conta/ });

test("o número ao lado de Hoje é o da tela", async ({ page }) => {
  await entrar(page, "consultor");
  const naTela = await page.locator(".numeros-do-dia li").first().locator("strong").textContent();
  await expect(page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: /^Hoje/ })).toHaveAccessibleName(new RegExp(`: ${naTela} para cuidar`));
});

for (const largura of [390, 1280]) {
  test(`em ${largura}px, cada aviso abre a lista com o mesmo número`, async ({ page }) => {
    await page.setViewportSize({ width: largura, height: 850 });
    await entrar(page, "gestor");
    await sino(page).click();
    const janela = page.getByRole("dialog", { name: "Avisos" });
    const aviso = janela.getByRole("link", { name: /sem próximo contato/ });
    const dito = parseInt((await aviso.locator("strong").textContent())!, 10);
    await aviso.click();
    await page.waitForURL(/situacao=sem_data/);
    await expect(janela).toBeHidden();
    await expect(page.locator(".resultado-da-lista [role=status]")).toHaveText(new RegExp(`^${dito} cliente`));
  });

  test(`em ${largura}px, a conta troca o tema, abre a ajuda e sai`, async ({ page }) => {
    await page.setViewportSize({ width: largura, height: 850 });
    await entrar(page, "gestor");
    const html = page.locator("html");
    await conta(page).click();
    await expect(page.getByRole("menuitem", { name: "Meu perfil" })).toBeFocused();
    const troca = page.getByRole("menuitem", { name: /Usar o tema/ });
    const para = (await troca.textContent())!.includes("escuro") ? "escuro" : "claro";
    await troca.click();
    await expect(html).toHaveAttribute("data-tema", para);

    await conta(page).click();
    await page.getByRole("menuitem", { name: "Ajuda" }).click();
    const ajuda = page.getByRole("dialog", { name: "Ajuda" });
    await expect(ajuda.getByRole("link", { name: /Manual do Prosa/ })).toBeVisible();
    await expect(ajuda.getByRole("heading", { name: "Atalhos do teclado" })).toBeVisible({ visible: largura >= 960 });
    await page.keyboard.press("Escape");
    await expect(ajuda).toBeHidden();

    await conta(page).click();
    await page.getByRole("menuitem", { name: "Sair" }).click();
    await page.waitForURL(/\/entrar/);
  });
}

test("os atalhos fazem o que a ajuda diz, e não atravessam uma janela aberta", async ({ page }) => {
  await entrar(page, "gestor");
  await page.waitForLoadState("networkidle");
  await page.keyboard.press("Alt+Digit2");
  await page.waitForURL(/\/clientes$/);
  await page.keyboard.press("Control+/");
  await expect(page.getByRole("dialog", { name: "Ajuda" })).toBeVisible();
  await page.keyboard.press("Alt+Digit3");
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/\/clientes$/);
  await page.keyboard.press("Alt+KeyN");
  await page.waitForURL(/\/clientes\/novo$/);
});
