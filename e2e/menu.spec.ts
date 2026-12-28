import { expect, type Page, test } from "@playwright/test";

/** RN-39: o menu em uso. Só lê: nenhum cliente muda. */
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
const sino = (page: Page) => page.getByRole("button", { name: /^Avisos/ });
const conta = (page: Page) => page.getByRole("button", { name: /^Sua conta/ });

test("o número ao lado de Hoje é o da tela", async ({ page }) => {
  await entrar(page, "consultor");
  const naTela = await page.locator(".numeros-do-dia li").first().locator("strong").textContent();
  await expect(page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: /^Hoje/ })).toHaveAccessibleName(new RegExp(`: ${naTela} para cuidar`));
});

for (const largura of [390, 1280]) {
  test(`em ${largura}px, cada aviso abre a lista com o mesmo número`, async ({ page }) => {
    await page.setViewportSize({ width: largura, height: 850 });
    await entrar(page, "gestor");
    const janela = page.getByRole("dialog", { name: "Avisos" });
    const aviso = janela.getByRole("link", { name: /sem próximo contato/ });
    // Outra prova pode cadastrar um cliente entre uma leitura e a outra: aí se abre o painel de novo.
    await expect(async () => {
      await page.goto("/time");
      await sino(page).click();
      const dito = parseInt((await aviso.locator("strong").textContent())!, 10);
      await aviso.click();
      await page.waitForURL(/situacao=sem_data/);
      await expect(janela).toBeHidden();
      await expect(page.locator(".resultado-da-lista [role=status]")).toHaveText(new RegExp(`^${dito} cliente`), { timeout: 5000 });
    }).toPass({ timeout: 45_000 });
  });

  test(`em ${largura}px, a conta troca o tema, abre a ajuda e sai`, async ({ page }) => {
    await page.setViewportSize({ width: largura, height: 850 });
    await entrar(page, "gestor");
    const html = page.locator("html");
    await conta(page).click();
    await expect(page.getByRole("menuitem", { name: "Meu perfil" })).toBeFocused();
    const troca = page.getByRole("menuitem", { name: /Usar o tema/ });
    const para = (await troca.textContent())!.includes("escuro") ? "escuro" : "claro";
    await troca.click();
    await expect(html).toHaveAttribute("data-tema", para);

    await conta(page).click();
    await page.getByRole("menuitem", { name: "Ajuda" }).click();
    const ajuda = page.getByRole("dialog", { name: "Ajuda" });
    await expect(ajuda.getByRole("link", { name: /Manual do Prosa/ })).toBeVisible();
    await expect(ajuda.getByRole("heading", { name: "Atalhos do teclado" })).toBeVisible({ visible: largura >= 960 });
    await page.keyboard.press("Escape");
    await expect(ajuda).toBeHidden();

    await conta(page).click();
    await page.getByRole("menuitem", { name: "Sair" }).click();
    await page.waitForURL(/\/entrar/);
  });
}

test("os atalhos fazem o que a ajuda diz, e não atravessam uma janela aberta", async ({ page }) => {
  await entrar(page, "gestor");
  await expect(conta(page)).toBeVisible();
  await page.keyboard.press("Alt+Digit2");
  await page.waitForURL(/\/clientes$/);
  await page.keyboard.press("Control+/");
  await expect(page.getByRole("dialog", { name: "Ajuda" })).toBeVisible();
  await page.keyboard.press("Alt+Digit3");
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/\/clientes$/);
  await page.keyboard.press("Alt+KeyN");
  await page.waitForURL(/\/clientes\/novo$/);
});

test("o menu recolhe, solta e muda de largura, e o aparelho lembra", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 850 });
  await entrar(page, "gestor");
  const menu = page.getByRole("navigation", { name: "Principal" });
  const largura = async () => Math.round((await menu.boundingBox())!.width);
  await page.getByRole("button", { name: "Recolher o menu" }).click();
  await expect.poll(largura).toBe(72);
  await page.reload();
  await expect.poll(largura).toBe(72);
  await page.getByRole("button", { name: "Abrir o menu" }).click();
  await page.getByRole("button", { name: /^Soltar o menu/ }).click();
  await page.mouse.move(800, 500);
  await expect.poll(largura).toBe(72);
  await menu.hover();
  await expect.poll(largura).toBe(248);
  await page.getByRole("button", { name: "Fixar o menu aberto" }).click();
  const borda = page.getByRole("separator", { name: "Largura do menu" });
  await borda.press("Home");
  await expect.poll(largura).toBe(224);
  await borda.press("End");
  await expect.poll(largura).toBe(360);
  await borda.dblclick();
  await expect.poll(largura).toBe(248);
});

test("no celular, o que não cabe na barra está na conta", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await entrar(page, "gestor");
  await expect(page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: "Ajustes" })).toBeHidden();
  await conta(page).click();
  await page.getByRole("menuitem", { name: "Ajustes" }).click();
  await page.waitForURL(/\/ajustes$/);
});

test("o Pergunte responde, e uma queda da rede não leva a conversa", async ({ page, context }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await entrar(page, "consultor");
  await page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: "Pergunte" }).click();
  await page.waitForURL(/\/pergunte$/);
  const falas = page.locator(".chat-fala.do-prosa");
  // RN-42: o Pergunte abre numa conversa nova, com o convite.
  await expect(page.getByRole("heading", { name: /No que posso ajudar\?/ })).toBeVisible();
  const antes = 0;
  await page.getByRole("button", { name: "Quem está esfriando?" }).click();
  await expect(falas).toHaveCount(antes + 1);
  await expect(page.getByText("Pensando")).toBeHidden();
  // A conversa nova ganha endereço; a tela volta com ela.
  await page.waitForURL(/\/pergunte\?c=/);
  await expect(falas).toHaveCount(antes + 1);
  // O campo segue acima da barra de baixo, sem precisar rolar.
  const campo = (await page.locator(".chat-envio").boundingBox())!;
  expect(campo.y + campo.height).toBeLessThan((await page.locator(".navegacao").boundingBox())!.y);
  await context.setOffline(true);
  await page.getByLabel("Sua pergunta").fill("Meus atrasados");
  await page.keyboard.press("Enter");
  await expect(falas.last()).toContainText("Não deu para responder agora");
  await expect(falas).toHaveCount(antes + 2);
  await expect(page.getByLabel("Sua pergunta")).toHaveValue("Meus atrasados");
  // A conversa da prova não fica na lista de quem demonstra.
  await context.setOffline(false);
  await page.getByRole("button", { name: "Apagar" }).click();
  await page.getByRole("button", { name: "Sim, apagar" }).click();
  await page.waitForURL(/\/pergunte$/);
});
