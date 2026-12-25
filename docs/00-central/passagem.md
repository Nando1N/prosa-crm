---
tags: [central, passagem]
status: vivo
atualizado: 2026-12-25
---

# Passagem de turno

> Escrita no fim de cada sessão, para a próxima continuar sem a conversa anterior. Substitua o conteúdo; o histórico fica no [diário](../06-execucao/diario/2026-12/2026-12-25.md).

## Última sessão: 25/12/2026, noite

**O que foi feito:** escolha do público e da ideia, crítica da ideia, regras de negócio, arquitetura, decisões e backlog. Nenhum código de app.

**Arquivos criados:** todo o `docs/`, mais `CLAUDE.md`, `AGENTS.md`, `README.md`, `.gitignore`, `.gitattributes` e `.env.example`.

**Testes:** nenhum ainda.

**Decisões tomadas:** registros [0001 a 0007](../05-decisoes/decisoes.md).

## Próxima tarefa

**T01 do [backlog](../06-execucao/backlog.md):** criar o app Next.js 16 com TypeScript estrito, Vitest e ESLint, e o CI do GitHub.

Antes, confira se os bloqueios abaixo foram resolvidos. Se não, comece pelo que não depende deles (T01 e T03, o leitor de conversas).

## Bloqueios que dependem do dono do projeto

| O quê | Como |
|---|---|
| Projeto no Supabase | Novo projeto, região `sa-east-1` (São Paulo), plano gratuito. Salvar URL, chave pública e chave de serviço no `Código/.env.local`, nunca no chat |
| Chave do Gemini | Google AI Studio, sem cadastrar cartão. Salvar como `GEMINI_API_KEY` no `.env.local`. Anotar na [nota da IA](../03-tecnico/ia.md) os limites que o AI Studio mostrar |
| Repositório no GitHub | Criar público e ligar como `origin`. O `gh` não está instalado nesta máquina |
| Nome do produto | "Prosa" é provisório |

## Comandos

Ainda não há `package.json`. Depois da T01, os comandos ficam em [regras para quem programa](../04-padroes/regras-para-ia.md#comandos).

## Cuidados

- O `.env.local` nunca entra em commit. O `.gitignore` já barra `.env*`.
- O Trevo (teste anterior) usa outro projeto Supabase, que **não pode** ser pausado nem alterado.
