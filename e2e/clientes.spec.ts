import { expect, type Page, test } from "@playwright/test";

/** RN-34: a tela de Clientes em uso. Só muda clientes que o próprio teste cadastra. */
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
const linhas = (page: Page) => page.locator(".tabela-clientes tbody tr");

test("o número do topo filtra a lista, e a lista tem o tanto que ele diz", async ({ page }) => {
  await entrar(page, "gestor");
  await page.goto("/clientes");
  const numero = page.getByRole("link", { name: /Negociando/ });
  await numero.click();
  await page.waitForURL(/etapa=negociando/);
  await expect(numero).toHaveAttribute("aria-current", "true");
  // Lido depois de filtrar: o número e a lista vêm da mesma resposta do banco.
  const dito = Number(await numero.locator("strong").textContent());
  await expect(page.locator(".resultado-da-lista [role=status]")).toHaveText(new RegExp(`^${dito} cliente`));
  await expect(linhas(page)).toHaveCount(Math.min(dito, 25));
  await numero.click();
  await page.waitForURL(/\/clientes$/);
});

test("páginas, mais filtros e ordem moram no endereço", async ({ page }) => {
  await entrar(page, "gestor");
  await page.goto("/clientes?ordem=nome");
  const primeiro = await linhas(page).first().getByRole("link").textContent();
  await page.getByRole("link", { name: "Próxima página" }).click();
  await page.waitForURL(/pagina=2/);
  await expect(page.getByText(/^26–/)).toBeVisible();
  await expect(linhas(page).first().getByRole("link")).not.toHaveText(primeiro!);

  await page.getByRole("button", { name: "Mais filtros" }).click();
  await page.getByRole("button", { name: /Tempo sem conversa/ }).click();
  await page.getByRole("option", { name: "7 dias ou mais" }).click();
  await page.getByRole("button", { name: "Ver clientes" }).click();
  await page.waitForURL(/parados=7/);
  expect(page.url()).not.toContain("pagina=");
  await page.getByRole("button", { name: "Tirar o filtro Parado há 7 dias ou mais" }).click();
  await page.waitForURL((url) => !url.search.includes("parados"));
});

test("muda a etapa e o retorno de dois clientes de uma vez", async ({ page }) => {
  await entrar(page, "consultor");
  const marca = `Lote${Date.now()}`;
  for (const nome of ["Um", "Dois"]) {
    await page.goto("/clientes/novo");
    await page.locator('input[name="nome"]').fill(`Teste ${marca} ${nome}`);
    await page.getByRole("button", { name: "Cadastrar" }).click();
    await page.waitForURL(/\/clientes\/[0-9a-f-]{36}$/);
  }
  await page.goto(`/clientes?q=${marca}`);
  await expect(linhas(page)).toHaveCount(2);
  const barra = page.getByRole("region", { name: "Ações para os marcados" });

  await page.getByRole("checkbox", { name: "Marcar os 2 desta página" }).check();
  await expect(barra).toContainText("2 marcados");
  await expect(barra.getByRole("button", { name: "Consultor" })).toHaveCount(0);
  await barra.getByRole("button", { name: "Retorno" }).click();
  await page.getByRole("dialog", { name: "Marcar retorno" }).getByRole("button", { name: "Marcar retorno" }).click();
  await expect(page.locator(".aviso-curto")).toContainText("2 clientes com retorno em");
  await expect(linhas(page).getByText("Hoje", { exact: true })).toHaveCount(2);
  await expect(barra).toHaveCount(0);

  await page.getByRole("checkbox", { name: "Marcar os 2 desta página" }).check();
  await barra.getByRole("button", { name: "Etapa" }).click();
  const janela = page.getByRole("dialog", { name: "Mudar etapa" });
  await janela.getByRole("button", { name: /Nova etapa/ }).click();
  await page.getByRole("option", { name: "Perdido" }).click();
  await janela.getByRole("button", { name: /Motivo da perda/ }).click();
  await page.getByRole("option", { name: "Preço" }).click();
  await janela.getByRole("button", { name: "Mudar etapa" }).click();
  await expect(page.locator(".aviso-curto")).toContainText("2 clientes em Perdido");
  await expect(linhas(page).locator(".etapa-perdido")).toHaveCount(2);

  // Já decididos: a ação diz por que nada mudou.
  await page.getByRole("checkbox", { name: "Marcar os 2 desta página" }).check();
  await barra.getByRole("button", { name: "Retorno" }).click();
  await page.getByRole("dialog", { name: "Marcar retorno" }).getByRole("button", { name: "Marcar retorno" }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText("Nenhum cliente mudou");
});

test("só o gestor exporta, e a planilha segue os filtros", async ({ page }) => {
  await entrar(page, "gestor");
  await page.goto("/clientes?etapa=negociando");
  const total = Number(await page.locator(".resultado-da-lista [role=status] strong").textContent());
  const [planilha] = await Promise.all([page.waitForEvent("download"), page.getByRole("link", { name: "Exportar" }).click()]);
  expect(planilha.suggestedFilename()).toMatch(/^clientes-\d{4}-\d{2}-\d{2}\.csv$/);
  const corpo = await (await page.request.get("/clientes/exportar?etapa=negociando")).text();
  expect(corpo.trim().split("\r\n")).toHaveLength(total + 1);
});

test("o consultor não exporta, nem pelo endereço", async ({ page }) => {
  await entrar(page, "consultor");
  await page.goto("/clientes");
  await expect(page.getByRole("link", { name: "Exportar" })).toHaveCount(0);
  const resposta = await page.request.get("/clientes/exportar");
  expect(resposta.headers()["content-type"]).not.toContain("csv");
});

test("o menu da linha abre, anda pelas setas e devolve o foco", async ({ page }) => {
  await entrar(page, "consultor");
  await page.goto("/clientes?situacao=ativos");
  const botao = page.getByRole("button", { name: /^Ações de/ }).first();
  await botao.click();
  await expect(page.getByRole("menuitem", { name: "Abrir ficha" })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(page.getByRole("menuitem", { name: "Ver conversa" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(botao).toBeFocused();
  await expect(page.getByRole("menuitem", { name: "Passar para outro" })).toHaveCount(0);
});
