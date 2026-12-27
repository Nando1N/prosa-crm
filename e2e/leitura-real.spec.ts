import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";

/**
 * O caminho inteiro com o Gemini de verdade: cadastrar um cliente, trazer a
 * conversa (colada ou em áudio) e ver a IA preencher a ficha. Gasta a cota do
 * dia, por isso só roda com IA_REAL=1:
 *
 *   IA_REAL=1 npm run e2e -- leitura-real --project=claro
 *
 * O áudio é um arquivo de voz sintética com dados fictícios (e2e/arquivos). Na
 * gravação, o Chrome usa o mesmo arquivo como se fosse o microfone.
 */

const AUDIO = join(__dirname, "arquivos", "audio-cliente.wav");
const email = process.env.SEED_CONSULTOR_EMAIL;
const senha = process.env.SEED_CONSULTOR_SENHA;

test.skip(process.env.IA_REAL !== "1", "Só com IA_REAL=1: chama o Gemini de verdade");
test.skip(!email || !senha, "Sem os acessos de demonstração no .env.local");

test.use({
  permissions: ["microphone"],
  launchOptions: { args: ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", `--use-file-for-fake-audio-capture=${AUDIO}`] },
});

async function clienteNovo(page: Page, nome: string) {
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill(email!);
  await page.getByLabel("Senha").fill(senha!);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL((url) => !url.pathname.startsWith("/entrar"));

  await page.goto("/clientes/novo");
  await page.locator('input[name="nome"]').fill(`${nome} ${Date.now()}`);
  await page.getByRole("button", { name: "Cadastrar" }).click();
  await page.waitForURL(/\/clientes\/[0-9a-f-]{36}$/);
}

async function conferirLeitura(page: Page, foto: string) {
  await page.waitForURL(/\/leituras\/[0-9a-f-]{36}$/, { timeout: 80_000 });
  await expect(page.getByRole("heading", { name: "A IA não conseguiu ler" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Resumo" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Já entrou na ficha" })).toBeVisible();
  await page.screenshot({ path: `test-results/${foto}.png`, fullPage: true });
}

test("a IA lê a conversa colada e preenche a ficha", async ({ page }) => {
  test.setTimeout(120_000);
  await clienteNovo(page, "Teste da IA");
  await page.getByRole("button", { name: "Usar uma conversa de exemplo" }).click();
  await page.getByRole("button", { name: "Salvar e ler" }).click();
  await conferirLeitura(page, "leitura-real");
});

test("o áudio do WhatsApp vira texto e preenche a ficha (RN-22)", async ({ page }) => {
  test.setTimeout(150_000);
  await clienteNovo(page, "Teste do áudio");
  await page.getByLabel("O cliente, num áudio que ele mandou").check();
  await page.locator('input[name="audio"]').setInputFiles(AUDIO);
  await expect(page.getByText("audio-cliente.wav. Ouça antes de mandar")).toBeVisible();
  await page.getByRole("button", { name: "Transcrever e ler" }).click();
  await conferirLeitura(page, "audio-arquivo");
  await expect(page.getByText("Ribeirão Preto").first()).toBeVisible();
});

test("o áudio gravado no navegador vira texto e preenche a ficha (RN-22)", async ({ page }) => {
  test.setTimeout(150_000);
  await clienteNovo(page, "Teste da gravação");
  await page.getByRole("button", { name: "Gravar áudio" }).click();
  await expect(page.getByText("Gravando…")).toBeVisible();
  await page.waitForTimeout(16_000);
  await page.getByRole("button", { name: /^Parar/ }).click();
  await expect(page.getByText("Gravação pronta")).toBeVisible();
  await page.getByRole("button", { name: "Transcrever e ler" }).click();
  await conferirLeitura(page, "audio-gravado");
});

test("Trazer conversa pelo menu cria o cliente novo e a IA lê", async ({ page }) => {
  test.setTimeout(120_000);
  await clienteNovo(page, "Só para entrar");
  await page.goto("/conversa");
  await page.getByRole("button", { name: "Usar uma conversa de exemplo" }).click();
  await expect(page.getByLabel("De qual cliente é a conversa?")).toHaveValue("novo");
  await expect(page.getByLabel("Nome do cliente novo")).toHaveValue("Sofia");
  await page.getByLabel("Nome do cliente novo").fill(`Sofia Andrade ${Date.now()}`);
  await page.getByRole("button", { name: "Salvar e ler" }).click();
  await conferirLeitura(page, "conversa-menu");
});
