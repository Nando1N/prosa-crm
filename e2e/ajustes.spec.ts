import { expect, test } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

/** RN-36 e RN-41: o gestor cuida dos marcadores e testa a tabela de preços antes de confiar nela. */
const { SEED_GESTOR_EMAIL, SEED_GESTOR_SENHA, NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;
test.skip(!SEED_GESTOR_EMAIL || !SEED_GESTOR_SENHA || !SUPABASE_SECRET_KEY, "Sem os acessos de demonstração no .env.local");

const nome = `Teste ${Date.now() % 1_000_000}`;

// Se a prova parar no meio, o marcador dela não fica na lista do time.
test.afterAll(async () => {
  const servidor = createClient(NEXT_PUBLIC_SUPABASE_URL!, SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
  await servidor.from("marcadores").delete().like("nome", `${nome}%`);
});

test("o gestor cria, muda e apaga um marcador, e simula uma cotação", async ({ page }) => {
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill(SEED_GESTOR_EMAIL!);
  await page.getByLabel("Senha").fill(SEED_GESTOR_SENHA!);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL("**/time");
  await page.goto("/ajustes?aba=marcadores");

  const novo = page.locator(".novo-marcador");
  await novo.getByLabel("Nome").fill(nome);
  await novo.getByText("Roxo", { exact: true }).click();
  await novo.getByRole("button", { name: "Criar marcador" }).click();
  const linha = page.getByRole("list", { name: "Marcadores do time" }).getByRole("listitem").filter({ hasText: nome });
  await expect(linha.locator(".marcador.cor-roxo")).toHaveText(nome);
  await expect(linha).toContainText("Nenhum cliente");
  await expect(novo.getByLabel("Nome")).toHaveValue("");

  // O mesmo nome, com outra caixa, é o mesmo marcador.
  await novo.getByLabel("Nome").fill(nome.toUpperCase());
  await novo.getByRole("button", { name: "Criar marcador" }).click();
  await expect(novo.getByText("Já existe um marcador com este nome.")).toBeVisible();
  await expect(novo.getByLabel("Nome")).toBeFocused();

  await linha.getByRole("button", { name: `Mudar o marcador ${nome}` }).click();
  await linha.getByLabel("Nome").fill(`${nome} B`);
  await linha.getByText("Verde", { exact: true }).click();
  await linha.getByRole("button", { name: "Salvar" }).click();
  // A etiqueta da linha, e não a da prévia do formulário que ainda está fechando.
  const etiqueta = linha.locator(".marcador-e-uso > .marcador");
  await expect(etiqueta).toHaveText(`${nome} B`);
  await expect(etiqueta).toHaveClass(/cor-verde/);

  await linha.getByRole("button", { name: "Apagar" }).click();
  await linha.getByRole("button", { name: "Sim, apagar" }).click();
  await expect(linha).toHaveCount(0);

  // A simulação faz a conta da ficha, com a tabela salva.
  await page.goto("/ajustes?aba=precos");
  const mensalidade = await page.getByLabel("Mensalidade (R$), faixa 1").inputValue();
  await page.getByLabel("Valor do carro (R$)").fill("1000");
  await expect(page.locator(".resultado-da-simulacao")).toContainText(`R$ ${mensalidade} por mês`);
  await page.getByLabel("Valor do carro (R$)").fill("99999999");
  await expect(page.locator(".resultado-da-simulacao")).toContainText("Sem preço para este valor");
});
