import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

/**
 * Toda tela de 320 px a monitor largo, sem rolagem lateral, e sem falha grave
 * de acessibilidade (regras para quem programa). Roda com os dois perfis.
 */

const LARGURAS = [320, 390, 1280] as const;

const PERFIS = {
  consultor: { email: process.env.SEED_CONSULTOR_EMAIL, senha: process.env.SEED_CONSULTOR_SENHA, telas: ["/", "/conversa", "/clientes", "/funil", "/clientes/novo"] },
  gestor: { email: process.env.SEED_GESTOR_EMAIL, senha: process.env.SEED_GESTOR_SENHA, telas: ["/time", "/clientes", "/funil", "/pessoas"] },
} as const;

async function entrar(page: Page, email: string, senha: string) {
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(senha);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL((url) => !url.pathname.startsWith("/entrar"));
}

async function conferir(page: Page, largura: number) {
  await page.setViewportSize({ width: largura, height: 900 });
  await page.waitForLoadState("networkidle");
  const larguraDaPagina = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(larguraDaPagina, `rolagem lateral em ${largura}px`).toBeLessThanOrEqual(largura);

  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  const graves = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(graves.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(", ")}`)).toEqual([]);
}

test("a tela de entrar funciona em qualquer largura", async ({ page }) => {
  await page.goto("/entrar");
  for (const largura of LARGURAS) await conferir(page, largura);
});

for (const [papel, perfil] of Object.entries(PERFIS)) {
  test.describe(papel, () => {
    test.skip(!perfil.email || !perfil.senha, "Sem os acessos de demonstração no .env.local");

    test.beforeEach(async ({ page }) => {
      await entrar(page, perfil.email!, perfil.senha!);
    });

    for (const tela of perfil.telas) {
      test(`${tela} sem rolagem lateral e sem falha grave`, async ({ page }) => {
        await page.goto(tela);
        for (const largura of LARGURAS) await conferir(page, largura);
      });
    }

    test("a ficha de um cliente, aberta pela lista", async ({ page }) => {
      await page.goto("/clientes");
      await page.locator(".lista-clientes a").first().click();
      await page.waitForURL(/\/clientes\/[0-9a-f-]{36}$/);
      for (const largura of LARGURAS) await conferir(page, largura);
    });
  });
}
