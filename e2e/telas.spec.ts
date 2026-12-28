import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

/**
 * Toda tela de 320 px a monitor largo, sem rolagem lateral, e sem falha grave
 * de acessibilidade (regras para quem programa). Roda com os dois perfis.
 */

const LARGURAS = [320, 390, 768, 1280] as const;

const PERFIS = {
  consultor: { email: process.env.SEED_CONSULTOR_EMAIL, senha: process.env.SEED_CONSULTOR_SENHA, telas: ["/", "/conversa", "/clientes", "/funil", "/desempenho", "/clientes/novo", "/perfil", "/pergunte"] },
  gestor: { email: process.env.SEED_GESTOR_EMAIL, senha: process.env.SEED_GESTOR_SENHA, telas: ["/time", "/time?periodo=90d", "/clientes", "/funil", "/pessoas", "/ajustes", "/perfil", "/pergunte", "/pergunte/auditoria"] },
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

  // O contraste vale para a tela parada: espera as entradas animadas acabarem.
  await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => null))));
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa"]).analyze();
  const graves = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(graves.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).slice(0, 3).join(", ")}`)).toEqual([]);
}

test("a tela de entrar funciona em qualquer largura", async ({ page }) => {
  await page.goto("/entrar");
  for (const largura of LARGURAS) await conferir(page, largura);
});

test("a política de privacidade abre sem login", async ({ page }) => {
  await page.goto("/privacidade");
  await expect(page.getByRole("heading", { name: "Política de privacidade" })).toBeVisible();
  for (const largura of LARGURAS) await conferir(page, largura);
});

/** Do 0 (preto) ao 1 (branco): quanto o fundo de um elemento é claro. */
const claridade = (page: Page, seletor: string) =>
  page.locator(seletor).evaluate((e) => {
    const [r, g, b] = getComputedStyle(e).backgroundColor.match(/[\d.]+/g)!.map(Number);
    return (r! + g! + b!) / 765;
  });

test("o tema escolhido vale na tela toda, e o menu fica parado ao rolar", async ({ page }) => {
  const { email, senha } = PERFIS.gestor;
  test.skip(!email || !senha, "Sem os acessos de demonstração no .env.local");
  await page.setViewportSize({ width: 1280, height: 720 });
  await entrar(page, email!, senha!);
  await page.goto("/perfil");
  const partes = ["body", ".navegacao", ".cabecalho.destaque", ".cartao >> nth=0"];
  await page.getByRole("radio", { name: "Claro", exact: true }).check({ force: true });
  for (const parte of partes) expect(await claridade(page, parte), parte).toBeGreaterThan(0.85);
  await page.getByRole("radio", { name: "Escuro", exact: true }).check({ force: true });
  for (const parte of partes) expect(await claridade(page, parte), parte).toBeLessThan(0.15);

  await page.goto("/time");
  await page.mouse.move(800, 400);
  await page.mouse.wheel(0, 900);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(300);
  expect((await page.locator(".navegacao").boundingBox())!.y).toBe(0);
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
      await page.locator(".tabela-clientes tbody a").first().click();
      await page.waitForURL(/\/clientes\/[0-9a-f-]{36}$/);
      for (const largura of LARGURAS) await conferir(page, largura);
      // As abas: setas trocam, o endereço guarda a aba, e cada aba passa no axe.
      const abas = page.getByRole("tablist", { name: "Partes da ficha" });
      await abas.getByRole("tab").first().click();
      await page.keyboard.press("ArrowRight");
      await expect(abas.getByRole("tab", { name: "Conversa" })).toHaveAttribute("aria-selected", "true");
      await expect(abas.getByRole("tab", { name: "Conversa" })).toBeFocused();
      await expect(page).toHaveURL(/#conversa$/);
      await expect(page.getByRole("heading", { name: "Trazer conversa do WhatsApp" })).toBeVisible();
      await conferir(page, 390);
      await page.keyboard.press("End");
      await expect(page.getByRole("heading", { name: "Histórico", exact: true })).toBeVisible();
      await conferir(page, 390);
      await page.reload();
      await expect(abas.getByRole("tab", { name: /Histórico/ })).toHaveAttribute("aria-selected", "true");
    });
  });
}
