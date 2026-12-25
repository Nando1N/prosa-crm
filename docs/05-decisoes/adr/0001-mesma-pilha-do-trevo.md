---
tags: [decisao]
situacao: aceita
data: 2026-12-25
---

# 0001 · Usar a mesma pilha do teste anterior

**Contexto.** Três dias de prazo. No teste anterior, Next.js, Supabase e Vercel foram usados até a publicação, com testes e CI, e o resultado foi aprovado.

**Alternativas.**
- Pilha nova (por exemplo, Remix ou um backend separado): perderia tempo com o que já sabemos fazer.
- Firebase: login e banco prontos, mas sem SQL nem RLS, que são a base das permissões.

**Decisão.** Next.js 16 com App Router e TypeScript, Supabase (Postgres, Auth, RLS), Vercel, Vitest, Playwright e Zod.

**Consequências.** O tempo vai para o diferencial do produto. Os aprendizados do Trevo valem aqui, como o `proxy.ts` no lugar do `middleware` e as regras no banco.
