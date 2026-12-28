import { defineConfig } from "@playwright/test";

// Os acessos de demonstração vêm do .env.local, que nunca entra no Git.
try {
  process.loadEnvFile(".env.local");
} catch {
  // Sem .env.local: os testes que precisam de login avisam e param.
}

/**
 * Ponta a ponta no Chrome já instalado (sem baixar navegador), contra o app
 * rodando em http://localhost:4360 (`npm run dev`), ou outro endereço em E2E_URL.
 */
export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  // As telas falam com o banco de verdade, em São Paulo: a rede pode passar dos 5 s padrão.
  expect: { timeout: 15_000 },
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: process.env.E2E_URL ?? "http://localhost:4360",
    channel: "chrome",
    headless: true,
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
  },
  // O app segue o tema do sistema: confere os dois.
  projects: [
    { name: "claro", use: { colorScheme: "light" } },
    { name: "escuro", use: { colorScheme: "dark" } },
  ],
});
