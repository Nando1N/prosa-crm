import { expect, type Page, test } from "@playwright/test";

/** Painel do gestor e lista de clientes: os filtros valem para tudo e ficam no endereço (RN-32 a RN-34). */

const gestor = { email: process.env.SEED_GESTOR_EMAIL, senha: process.env.SEED_GESTOR_SENHA };
test.skip(!gestor.email || !gestor.senha, "Sem os acessos de demonstração no .env.local");

async function entrar(page: Page) {
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill(gestor.email!);
  await page.getByLabel("Senha").fill(gestor.senha!);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL("**/time");
}

test("o painel troca período e consultor, e o gráfico anda com o teclado", async ({ page }) => {
  await entrar(page);
  await page.getByRole("link", { name: "7 dias", exact: true }).click();
  await page.waitForURL(/periodo=7d/);
  await expect(page.getByRole("link", { name: "7 dias", exact: true })).toHaveAttribute("aria-current", "page");

  await page.getByLabel("Consultor").selectOption({ label: "Rafael Souza" });
  await page.waitForURL(/periodo=7d&consultor=/);
  await expect(page.getByText("Só Rafael Souza.")).toBeVisible();

  const grafico = page.getByRole("slider", { name: /Evolução/ });
  const antes = await grafico.getAttribute("aria-valuetext");
  await grafico.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(grafico).not.toHaveAttribute("aria-valuetext", antes!);

  await page.getByText("Escolher datas").click();
  await page.getByLabel("De", { exact: true }).fill("2026-12-20");
  await page.getByLabel("Até", { exact: true }).fill("2026-12-10");
  await page.getByRole("button", { name: "Aplicar" }).click();
  await page.waitForURL(/periodo=livre&de=2026-12-10&ate=2026-12-20&consultor=/);
  await expect(page.getByText("10/12 a 20/12, comparado com 29/11 a 09/12")).toBeVisible();
});

test("o Radar leva à lista já filtrada, e limpar volta para todos", async ({ page }) => {
  await entrar(page);
  await page.getByRole("link", { name: "Ver os quentes" }).click();
  await page.waitForURL(/temperatura=quente&situacao=esfriando/);
  await expect(page.getByRole("button", { name: "Tirar o filtro Quente" })).toBeVisible();
  await page.getByRole("link", { name: "Limpar tudo" }).click();
  await page.waitForURL(/\/clientes$/);

  await page.getByRole("searchbox").fill("nome que ninguém tem");
  await expect(page.getByText("Nenhum cliente com esses filtros.")).toBeVisible();
  await page.getByRole("link", { name: "Ver todos" }).click();
  await expect(page.getByRole("link", { name: /Próxima/ })).toBeVisible();
  await page.getByRole("link", { name: /Próxima/ }).click();
  await expect(page.getByText(/Página 2 de/)).toBeVisible();
});
