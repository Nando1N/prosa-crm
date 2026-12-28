import { expect, type Page, test } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

/** O caminho inteiro de um acesso: criar, entrar, mudar o perfil e a senha, desativar (RN-03, RN-35). */

const { SEED_GESTOR_EMAIL, SEED_GESTOR_SENHA, NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;
test.skip(!SEED_GESTOR_EMAIL || !SEED_GESTOR_SENHA || !SUPABASE_SECRET_KEY, "Sem os acessos de demonstração no .env.local");

const email = `e2e-${Date.now()}@prosa.test`;

// Tira só o acesso que este teste criou. Primeiro desativa, para nenhum lead do WhatsApp cair nele (RN-25).
// Se algum já caiu, o histórico impede de apagar: a conta fica desativada até o próximo `npm run semear`.
test.afterAll(async () => {
  const servidor = createClient(NEXT_PUBLIC_SUPABASE_URL!, SUPABASE_SECRET_KEY!, { auth: { persistSession: false } });
  const { data } = await servidor.auth.admin.listUsers({ perPage: 200 });
  const criado = data.users.find((u) => u.email === email);
  if (!criado) return;
  await servidor.storage.from("fotos").remove([criado.id]);
  const desativado = await servidor.from("perfis").update({ ativo: false }).eq("id", criado.id);
  expect(desativado.error).toBeNull();
  const { error } = await servidor.from("perfis").delete().eq("id", criado.id);
  if (!error) await servidor.auth.admin.deleteUser(criado.id);
});

async function entrar(page: Page, login: string, senha: string) {
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill(login);
  await page.getByLabel("Senha").fill(senha);
  await page.getByRole("button", { name: "Entrar" }).click();
}

test("o gestor cria um acesso, a pessoa cuida do perfil e o gestor desativa", async ({ browser, baseURL }) => {
  test.setTimeout(150_000); // cria, fotografa, entra com três pessoas e desativa
  const gestor = await (await browser.newContext({ baseURL })).newPage();
  await entrar(gestor, SEED_GESTOR_EMAIL!, SEED_GESTOR_SENHA!);
  await gestor.waitForURL("**/time");
  await gestor.goto("/pessoas");
  await gestor.getByRole("button", { name: "Novo usuário" }).click();
  const novo = gestor.getByRole("dialog", { name: "Novo usuário" });
  await novo.getByLabel("Nome", { exact: true }).fill("Teste Automático");
  await novo.getByLabel("E-mail").fill(email);
  await novo.getByRole("button", { name: "Criar acesso" }).click();
  const primeira = await novo.locator(".senha-provisoria code").innerText();
  await novo.getByRole("button", { name: "Fechar" }).click();

  // Do cartão: a foto, com a imagem reduzida no navegador e servida só para quem pode ver.
  const cartao = gestor.getByRole("listitem").filter({ hasText: email });
  await cartao.getByRole("button", { name: "Mudar a foto de Teste Automático" }).click();
  const foto = gestor.getByRole("dialog", { name: "Foto de Teste Automático" });
  await foto.locator('input[type="file"]').setInputFiles("e2e/arquivos/foto.png");
  await foto.getByLabel("Aproximar").fill("2");
  await foto.getByRole("button", { name: "Salvar foto" }).click();
  await expect(cartao.locator(".mudar-foto img")).toBeVisible();
  const endereco = await cartao.locator(".mudar-foto img").getAttribute("src");
  const servida = await gestor.request.get(endereco!);
  expect(servida.headers()["content-type"]).toBe("image/webp");

  // Sem login a foto não abre, e um colega consultor também não a vê: o banco não o deixa ler este perfil.
  const outro = await browser.newContext({ baseURL });
  expect((await outro.request.get(endereco!)).headers()["content-type"] ?? "").not.toContain("image/");
  const colega = await outro.newPage();
  await entrar(colega, process.env.SEED_CONSULTOR_EMAIL!, process.env.SEED_CONSULTOR_SENHA!);
  await colega.waitForURL((u) => u.pathname === "/");
  expect((await colega.request.get(endereco!)).status()).toBe(404);
  await outro.close();

  // A senha: em branco o Prosa cria; escrita, vale a do gestor.
  await cartao.getByRole("button", { name: "Ações de Teste Automático" }).click();
  await gestor.getByRole("menuitem", { name: "Senha e acesso" }).click();
  const acesso = gestor.getByRole("dialog", { name: "Acesso de Teste Automático" });
  await acesso.getByRole("button", { name: "Trocar senha" }).click();
  await expect(acesso.locator(".senha-provisoria code")).not.toHaveText(primeira);
  const provisoria = "senha-do-gestor-9";
  await acesso.getByLabel("Senha nova", { exact: true }).fill(provisoria);
  await acesso.getByRole("button", { name: "Trocar senha" }).click();
  await expect(acesso.locator(".senha-provisoria code")).toHaveText(provisoria);
  await acesso.getByRole("button", { name: "Fechar" }).click();

  const pessoa = await (await browser.newContext({ baseURL })).newPage();
  await entrar(pessoa, email, provisoria);
  await pessoa.waitForURL((u) => u.pathname === "/");
  // A própria pessoa vê a foto que o gestor pôs.
  expect((await pessoa.request.get(endereco!)).status()).toBe(200);
  await pessoa.goto("/time");
  await expect(pessoa.getByRole("heading", { name: "Esta parte é do gestor" })).toBeVisible();

  await pessoa.goto("/perfil");
  await pessoa.getByLabel("Nome", { exact: true }).fill("Teste Renomeado");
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

  await gestor.goto("/pessoas");
  await cartao.getByRole("link", { name: "Teste Renomeado" }).click();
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
  await page.getByRole("link", { name: "Rafael Souza" }).click();
  await expect(page.getByText("Acesso de demonstração: fica sempre ativo")).toBeVisible();
  await expect(page.getByRole("button", { name: "Desativar" })).toHaveCount(0);
});

test("a tabela de preços confere os campos e salva sem mudar nada", async ({ page }) => {
  await entrar(page, SEED_GESTOR_EMAIL!, SEED_GESTOR_SENHA!);
  await page.waitForURL("**/time");
  await page.goto("/ajustes?aba=precos");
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
