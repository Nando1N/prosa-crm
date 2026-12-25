---
tags: [tecnico, publicacao]
status: vivo
atualizado: 2026-12-25
---

# Publicação

Situação: **planejado**.

## Onde

| Peça | Serviço | Plano |
|---|---|---|
| App | Vercel, região `gru1` (São Paulo) | gratuito |
| Banco e login | Supabase, região `sa-east-1` (São Paulo) | gratuito, projeto separado do Trevo |
| IA | Gemini, Google AI Studio | gratuito |

## Passos (primeira vez)

1. Criar o projeto no Supabase e aplicar as migrações.
2. Rodar o script de semear apontando para ele (cria os dois acessos de teste e os dados de exemplo).
3. Ligar o repositório na Vercel e cadastrar as variáveis do `.env.example`.
4. Conferir de fora: aba anônima, no computador e no celular, com os acessos que vão na entrega.

## Variáveis na Vercel

Todas as do `.env.example`, menos as `SEED_*`, que só o script usa.

## Antes de entregar

A lista do próprio teste, conferida no app publicado:

- [ ] Abre numa aba anônima
- [ ] Os acessos que vão na entrega entram
- [ ] Todo botão faz alguma coisa
- [ ] Já abre com dados de exemplo
- [ ] Só dados fictícios
- [ ] Funciona no celular
- [ ] Nenhuma chave secreta no código
- [ ] Repositório público, commits com IA
- [ ] README com como rodar o projeto
- [ ] O link do manual abre sem pedir permissão

## Riscos

- **Supabase gratuito pausa depois de uma semana parado.** Abrir o app antes da análise.
- **Cota do Gemini zerada no dia da análise.** O app segue sem IA, e os dados de exemplo já estão lidos.
