import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// "npm test" não depende de nada. "npm run test:banco" usa o Supabase do .env.local (decisão 0007).
const comBanco = process.env.COM_BANCO === "1";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      // "server-only" quebra fora do Next de propósito; nos testes ele não tem o que proteger.
      "server-only": fileURLToPath(new URL("./src/vazio.ts", import.meta.url)),
    },
  },
  test: comBanco
    ? { include: ["src/**/*.banco.test.ts"], testTimeout: 30_000, hookTimeout: 60_000, fileParallelism: false }
    : { include: ["src/**/*.test.ts"], exclude: ["src/**/*.banco.test.ts"] },
});
