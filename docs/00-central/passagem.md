---
tags: [central, passagem]
status: vivo
atualizado: 2026-12-26
---

# Passagem de turno

> Escrita no fim de cada sessão, para a próxima continuar sem a conversa anterior. Substitua o conteúdo; o histórico fica no [diário](../06-execucao/diario/2026-12/2026-12-25.md).

## Última sessão: 26/12/2026, madrugada

**O que foi feito:**

- Repositório público criado: https://github.com/Nando1N/prosa-crm, com o `gh` logado pelo navegador.
- **T01** (base do app e CI) e **T03** (leitor do WhatsApp e impressão digital) já estão no `main`, pelos PRs #3 e #4.
- **T04** (datas, funil, esfriando e Hoje) está no PR #6, branch `5-hoje-e-esfriando`. Falta o CI ficar verde e o merge.
- **Vercel:** projeto `prosa-crm` criado e ligado ao GitHub. Cada merge no `main` publica.
- **Nome:** o produto se chama **Prosa** (confirmado). A identidade visual fica genérica até o dono decidir junto, no dia 26.
- **Chrome:** a opção `claudeInChromeDefaultEnabled` estava desligada no `~/.claude.json` e foi ligada. As sessões novas devem receber as ferramentas do Claude in Chrome.

**Testes:** 38 passando (`npm test`).

## O `.env.local` (fora do Git)

| Chave | Situação |
|---|---|
| `VERCEL_OIDC_TOKEN` | criado pela Vercel |
| `GEMINI_API_KEY` | ok, testada (o Google respondeu 200) |
| `IA_LIMITE_DIARIO` | 15 |
| `SUPABASE_ACCESS_TOKEN` | **conferir**: foi aberta uma caixa para o dono colar o token `sbp_` |

## Próxima tarefa

1. Merge do PR #6 com o CI verde.
2. **Supabase:** criar o projeto pela Supabase CLI, usando o `SUPABASE_ACCESS_TOKEN` do `.env.local`, na conta do Trevo, região `sa-east-1`. Gerar a senha do banco e as chaves no `.env.local`. **Não** usar o MCP do Supabase do claude.ai, porque ele aponta para outra conta (a org "Financeiro Pessoal").
3. Seguir o [backlog](../06-execucao/backlog.md): T02 (migrações e RLS), depois T05, T06 e T07, e publicar.
4. Sem Supabase, adiantar T09 (`motor/mudancas.ts`) e T08 (prompt e validação da IA com respostas gravadas).

## Comandos

Estão em [regras para quem programa](../04-padroes/regras-para-ia.md#comandos). O `gh` está em `C:\Program Files\GitHub CLI\gh.exe` e não entra no PATH do Bash. As CLIs da Supabase e da Vercel rodam por `npx -y supabase@latest` e `npx -y vercel@latest`.

## Cuidados

- O `.env.local` nunca entra em commit.
- O projeto Supabase do Trevo **não pode** ser pausado nem alterado.
- O login da Supabase CLI não funciona numa janela aberta pela sessão (ela herda o modo não interativo). Use o token.
- A chave do Gemini apareceu numa saída desta sessão. Gerar outra depois da entrega.
