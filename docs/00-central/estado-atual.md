---
tags: [central, estado]
status: vivo
atualizado: 2026-12-25
---

# Estado atual

> O sistema como ele está hoje. Atualizado no fim de cada sessão. Só entra aqui o que foi conferido no código ou no app.

## Em uma frase

**Planejamento.** A ideia, as regras de negócio, a arquitetura e o backlog estão escritos. Ainda não existe código do app, banco nem publicação.

## O prazo

Entrega pela página do teste até **segunda-feira, 28/12/2026, às 23h59** (Brasília). A meta é entregar na tarde do dia 28, com folga.

## Existe

| Parte | Situação | Onde |
|---|---|---|
| Cofre de documentação | pronto | `docs/` |
| Repositório Git local | pronto, sem remoto | branch `main` |

## Não existe ainda

Tudo o que está no [backlog](../06-execucao/backlog.md): app Next.js, banco, login, telas, leitura por IA e publicação.

## Bloqueios

Precisam do dono do projeto (detalhes na [passagem](passagem.md)):

1. Criar o projeto no Supabase (região São Paulo) e salvar as chaves no `.env.local`.
2. Criar a chave do Gemini no Google AI Studio e salvar no `.env.local`.
3. Confirmar o nome do produto (hoje "Prosa", provisório).

## Riscos

- **Prazo curto:** três dias. O [backlog](../06-execucao/backlog.md) separa o que é obrigatório do que é bônus.
- **Limite da IA gratuita:** poucas leituras por dia. Os dados de exemplo já entram lidos, e o app funciona sem IA ([RN-19](../02-regras/leitura-da-ia.md)).
- **Sem Docker nesta máquina:** não há banco local. Veja a [decisão 0007](../05-decisoes/adr/0007-um-projeto-supabase.md).
- **Repositório público:** antes de cada push, conferir o que vai. Veja [segurança](../03-tecnico/seguranca.md).
