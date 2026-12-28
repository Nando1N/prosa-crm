import { expect, type Page, test } from "@playwright/test";

/** RN-05 e RN-06: mover no funil, desfazer, e confirmar antes de perder. Deixa tudo como estava. */

const email = process.env.SEED_CONSULTOR_EMAIL;
const senha = process.env.SEED_CONSULTOR_SENHA;
test.skip(!email || !senha, "Sem os acessos de demonstração no .env.local");

async function abrirFunil(page: Page) {
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill(email!);
  await page.getByLabel("Senha").fill(senha!);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/entrar"));
  await page.goto("/funil");
}

test("arrastar muda a etapa, e Desfazer devolve", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await abrirFunil(page);
  const origem = page.getByRole("region", { name: /^Conversando/ });
  const destino = page.getByRole("region", { name: /^Negociando/ });
  const cartao = origem.locator(".cartao-funil").first();
  const nome = await cartao.getByRole("link").innerText();
  await cartao.dragTo(destino, { targetPosition: { x: 60, y: 60 } });
  await expect(page.getByText(`${nome} foi para Negociando.`)).toBeVisible();
  await expect(destino.getByRole("link", { name: nome, exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Desfazer" }).click();
  await expect(origem.getByRole("link", { name: nome, exact: true })).toBeVisible();
  await expect(page.getByText(`${nome} foi para Conversando.`)).toBeVisible();
});

test("soltar em Perdido pede o motivo, e fechar a folha não muda nada", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await abrirFunil(page);
  const origem = page.getByRole("region", { name: /^Conversando/ });
  const cartao = origem.locator(".cartao-funil").first();
  const nome = await cartao.getByRole("link").innerText();
  await cartao.dragTo(page.getByRole("region", { name: /^Perdido/ }), { targetPosition: { x: 60, y: 60 } });
  await expect(page.getByRole("dialog").getByRole("button", { name: /^Motivo da perda/ })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(origem.getByRole("link", { name: nome, exact: true })).toBeVisible();
});

test("no celular, uma etapa por vez e o botão Mover", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await abrirFunil(page);
  await page.getByRole("button", { name: /^Negociando/ }).click();
  await expect(page.getByRole("region")).toHaveCount(1);
  await page.locator(".coluna.visivel .mover").first().click();
  await expect(page.getByRole("dialog").locator('input[name="etapa"]')).toHaveValue("negociando");
});
