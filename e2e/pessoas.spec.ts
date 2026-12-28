import { expect, type Page, test } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

/** O caminho inteiro de um acesso: criar, entrar, mudar o perfil e a senha, desativar (RN-03, RN-35). */

const { SEED_GESTOR_EMAIL, SEED_GESTOR_SENHA, NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, SUPABASE_SECRET_KEY } = process.env;
test.skip(!SEED_GESTOR_EMAIL || !SEED_GESTOR_SENHA || !SUPABASE_SECRET_KEY, "Sem os acessos de demonstração no .env.local");

const email = `e2e-${Date.now()}@prosa.test`;

// Apaga só o acesso que este teste criou. Enquanto esteve ativo, um lead do WhatsApp pode ter caído
// nele (RN-25): esses clientes passam para o consultor de demonstração antes.
test.afterAll(async () => {
  const servidor = createClient(NEXT_PUBLIC_SUPABASE_URL!, SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
  const { data } = await servidor.auth.admin.listUsers({ perPage: 200 });
  const criado = data.users.find((u) => u.email === email);
  if (!criado) return;
  const herdeiro = data.users.find((u) => u.email === process.env.SEED_CONSULTOR_EMAIL);
  // Só o gestor transfere (RN-02), e o banco confere: entra como ele.
  const gestor = createClient(NEXT_PUBLIC_SUPABASE_URL!, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } });
  await gestor.auth.signInWithPassword({ email: SEED_GESTOR_EMAIL!, password: SEED_GESTOR_SENHA! });
  if (herdeiro) await gestor.from("clientes").update({ consultor_id: herdeiro.id }).eq("consultor_id", criado.id);
  await gestor.auth.signOut({ scope: "local" });
  const perfil = await servidor.from("perfis").delete().eq("id", criado.id);
  expect(perfil.error, "a conta do teste não pode ficar no time").toBeNull();
  await servidor.auth.admin.deleteUser(criado.id);
});

async function entrar(page: Page, login: string, senha: string) {
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill(login);
  await page.getByLabel("Senha").fill(senha);
  await page.getByRole("button", { name: "Entrar" }).click();
}

test("o gestor cria um acesso, a pessoa cuida do perfil e o gestor desativa", async ({ browser, baseURL }) => {
  test.setTimeout(90_000);
  const gestor = await (await browser.newContext({ baseURL })).newPage();
  await entrar(gestor, SEED_GESTOR_EMAIL!, SEED_GESTOR_SENHA!);
  await gestor.waitForURL("**/time");
  await gestor.goto("/pessoas");
  await gestor.getByLabel("Nome").fill("Teste Automático");
  await gestor.getByLabel("E-mail").fill(email);
  await gestor.getByRole("button", { name: "Criar acesso" }).click();
  const primeira = await gestor.locator(".senha-provisoria code").innerText();

  await gestor.getByRole("link", { name: /Teste Automático/ }).click();
  await gestor.getByRole("button", { name: "Gerar senha nova" }).click();
  await gestor.getByRole("button", { name: "Sim, gerar senha nova" }).click();
  const provisoria = await gestor.locator(".senha-provisoria code").innerText();
  expect(provisoria).not.toBe(primeira);

  const pessoa = await (await browser.newContext({ baseURL })).newPage();
  await entrar(pessoa, email, provisoria);
  await pessoa.waitForURL((u) => u.pathname === "/");
  await pessoa.goto("/time");
  await expect(pessoa.getByRole("heading", { name: "Esta parte é do gestor" })).toBeVisible();

  await pessoa.goto("/perfil");
  await pessoa.getByLabel("Nome").fill("Teste Renomeado");
  await pessoa.getByRole("button", { name: "Salvar" }).click();
  await expect(pessoa.getByRole("heading", { level: 1, name: "Teste Renomeado" })).toBeVisible();

  const trocar = async (atual: string) => {
    await pessoa.getByLabel("Senha atual").fill(atual);
    await pessoa.getByLabel("Senha nova", { exact: true }).fill("outra-senha-123");
    await pessoa.getByLabel("Repita a senha nova").fill("outra-senha-123");
    await pessoa.getByRole("button", { name: "Trocar senha" }).click();
  };
  await trocar("nao-e-esta");
  await expect(pessoa.getByText("A senha atual não confere.")).toBeVisible();
  await trocar(provisoria);
  await expect(pessoa.getByText("Senha trocada.")).toBeVisible();

  await pessoa.getByText("Escuro", { exact: true }).click();
  await pessoa.reload();
  await expect(pessoa.locator("html")).toHaveAttribute("data-tema", "escuro");

  await gestor.getByRole("button", { name: "Desativar" }).click();
  await gestor.getByRole("button", { name: "Sim, desativar" }).click();
  await expect(gestor.getByRole("button", { name: "Reativar" })).toBeVisible();
  await pessoa.goto("/clientes");
  await expect(pessoa.getByText("Sua sessão terminou ou seu acesso foi desativado.", { exact: false })).toBeVisible();
});

test("as contas de demonstração não mudam de senha nem são desativadas", async ({ page }) => {
  await entrar(page, SEED_GESTOR_EMAIL!, SEED_GESTOR_SENHA!);
  await page.waitForURL("**/time");
  await page.goto("/perfil");
  await expect(page.getByText("A senha dele não muda.")).toBeVisible();
  await expect(page.getByLabel("Senha atual")).toHaveCount(0);
  await page.goto("/pessoas");
  await page.getByRole("link", { name: /Rafael Souza/ }).click();
  await expect(page.getByText("Acesso de demonstração: fica sempre ativo")).toBeVisible();
  await expect(page.getByRole("button", { name: "Desativar" })).toHaveCount(0);
});

test("a tabela de preços confere os campos e salva sem mudar nada", async ({ page }) => {
  await entrar(page, SEED_GESTOR_EMAIL!, SEED_GESTOR_SENHA!);
  await page.waitForURL("**/time");
  await page.goto("/ajustes");
  const primeira = page.getByLabel("Mensalidade (R$), faixa 1");
  const valor = await primeira.inputValue();
  await primeira.fill("0");
  await page.getByRole("button", { name: "Salvar tabela" }).click();
  await expect(page.getByText("A mensalidade precisa ser maior que zero.")).toBeVisible();
  await expect(primeira).toBeFocused();
  await primeira.fill(valor);
  await page.getByRole("button", { name: "Salvar tabela" }).click();
  await expect(page.getByText("Tabela salva.", { exact: false })).toBeVisible();
});
