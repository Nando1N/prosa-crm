import { type Page, test } from "@playwright/test";

/**
 * Tira as imagens do manual (docs/manual/imagens). Não é um teste: roda só com
 * FOTOS=1 npm run e2e -- manual --project=claro
 * Rode com os clientes de demonstração no banco (os criados pelos fluxos da tela), para as fotos mostrarem só dados fictícios.
 */
test.skip(process.env.FOTOS !== "1", "Só gera as imagens com FOTOS=1");
test.setTimeout(180_000);

const PASTA = "docs/manual/imagens";
const COMPUTADOR = { width: 1280, height: 800 };
const CELULAR = { width: 390, height: 844 };

async function entrar(page: Page, email: string, senha: string) {
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha").fill(senha);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL((url) => !url.pathname.startsWith("/entrar"));
}

async function foto(page: Page, nome: string, inteira = false) {
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(1800); // a entrada dos cartões é animada
  // Na foto da página inteira, o botão flutuante cobriria um pedaço do meio da tela.
  if (inteira) await page.addStyleTag({ content: ".botao-do-prosa { visibility: hidden !important; }" });
  await page.screenshot({ path: `${PASTA}/${nome}.png`, fullPage: inteira });
}

async function abrirCliente(page: Page, nome: string) {
  await page.goto(`/clientes?q=${encodeURIComponent(nome)}`);
  await page.locator(".tabela-clientes tbody a").first().click();
  await page.waitForURL(/\/clientes\/[0-9a-f-]{36}/);
}

test("imagens do consultor", async ({ page }) => {
  await page.setViewportSize(COMPUTADOR);
  await page.goto("/entrar");
  await foto(page, "01-entrar");

  await entrar(page, process.env.SEED_CONSULTOR_EMAIL!, process.env.SEED_CONSULTOR_SENHA!);
  await foto(page, "02-hoje");

  await page.setViewportSize(CELULAR);
  await foto(page, "03-hoje-celular");
  await page.setViewportSize(COMPUTADOR);

  // Camila veio de uma conversa colada e lida pela IA.
  await abrirCliente(page, "Camila Duarte");
  await page.getByRole("tab", { name: /Resumo/ }).click();
  await foto(page, "04-ficha");

  await page.getByRole("tab", { name: /Conversa/ }).click();
  await page.getByRole("radio", { name: /Trazer conversa/ }).check({ force: true });
  await page.getByRole("button", { name: "Usar uma conversa de exemplo" }).click();
  await page.getByRole("heading", { name: "O que aconteceu?" }).scrollIntoViewIfNeeded();
  await page.locator("section.cartao", { has: page.getByRole("heading", { name: "O que aconteceu?" }) }).screenshot({ path: `${PASTA}/07-trazer-conversa.png` });

  await page.getByRole("tab", { name: /Histórico/ }).click();
  await page.getByRole("link", { name: /Ver a leitura|Leitura da IA/ }).first().click();
  await page.waitForURL(/\/leituras\//);
  await page.getByRole("heading", { name: "O que a conversa disse" }).waitFor();
  await page.waitForTimeout(1500); // a entrada dos cartões é animada
  await foto(page, "08-leitura", true);

  await page.goto("/funil");
  await foto(page, "09-funil");

  // Pergunte ao Prosa: duas perguntas que o banco responde, sem gastar a IA.
  await page.goto("/pergunte");
  for (const pergunta of ["quem está negociando?", "quanto falta pra eu bater a meta?"]) {
    const antes = await page.locator("main .chat-fala.do-prosa:not([aria-busy])").count();
    await page.waitForTimeout(3000);
    await page.locator("main textarea").fill(pergunta);
    await page.locator("main textarea").press("Enter");
    await page.locator("main .chat-fala.do-prosa:not([aria-busy])").nth(antes).waitFor({ timeout: 90_000 });
  }
  await foto(page, "14-pergunte");

  await page.goto("/desempenho");
  await foto(page, "10-desempenho");
});

test("imagens do WhatsApp do Prosa", async ({ page }) => {
  // O lead que chegou pelo WhatsApp de verdade (nome e telefone trocados por fictícios); o gestor vê todos.
  await page.setViewportSize(CELULAR);
  await entrar(page, process.env.SEED_GESTOR_EMAIL!, process.env.SEED_GESTOR_SENHA!);
  await abrirCliente(page, "Renato Faria");
  await page.getByRole("tab", { name: /Conversa/ }).click();
  await page.waitForLoadState("networkidle");
  // Só para a foto: a lista de mensagens aparece inteira, sem a rolagem interna.
  await page.addStyleTag({ content: ".whatsapp-mensagens { max-height: none !important; overflow: visible !important; }" });
  // E as barras fixas do celular saem da frente.
  await page.evaluate(() => {
    for (const el of document.querySelectorAll<HTMLElement>("body *")) {
      const { position } = getComputedStyle(el);
      if (position === "fixed" || position === "sticky") el.style.visibility = "hidden";
    }
  });
  await page.locator("section.cartao", { has: page.getByRole("heading", { name: "WhatsApp do Prosa" }) }).screenshot({ path: `${PASTA}/05-whatsapp-celular.png` });

  await page.setViewportSize(COMPUTADOR);
  await page.reload(); // devolve as barras fixas escondidas para a foto anterior
  await page.getByRole("tab", { name: /Resumo/ }).click();
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(1800);
  await page.locator("section.cartao", { has: page.getByRole("heading", { name: "Valor FIPE e cotação" }) }).screenshot({ path: `${PASTA}/06-cotacao.png` });
});

test("imagens do gestor", async ({ page }) => {
  await page.setViewportSize(COMPUTADOR);
  await entrar(page, process.env.SEED_GESTOR_EMAIL!, process.env.SEED_GESTOR_SENHA!);
  await page.goto("/time");
  await foto(page, "11-painel", true);
  await page.goto("/pessoas");
  await foto(page, "12-pessoas");
  await page.goto("/ajustes");
  await foto(page, "13-ajustes", true);
});
