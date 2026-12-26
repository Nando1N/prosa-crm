---
tags: [central, estado]
status: vivo
atualizado: 2026-12-26
---

# Estado atual

> O sistema como ele está hoje. Atualizado no fim de cada sessão. Só entra aqui o que foi conferido no código ou no app.

## Em uma frase

**Produto completo no ar, com a leitura real da IA esperando uma chave do Gemini que funcione.** Tudo o mais foi testado e visto no app.

## O prazo

Entrega pela página do teste até **segunda-feira, 28/12/2026, às 23h59** (Brasília). A meta é entregar na tarde do dia 28, com folga.

## Existe

| Parte | Situação | Onde |
|---|---|---|
| Repositório público | pronto | https://github.com/Nando1N/prosa-crm |
| App publicado | no ar; a tela de entrar responde | https://prosa-crm-seven.vercel.app |
| Banco (Supabase `prosa-crm`, São Paulo) | pronto, com RLS e gatilhos; testado | `supabase/migrations` |
| Login, menus por perfil, tema claro e escuro | conferido no app | `src/app/entrar`, `src/app/(sistema)/layout.tsx` |
| Hoje com motivo, mensagem pronta e WhatsApp | conferido no app | `src/app/(sistema)/page.tsx` |
| Clientes, ficha, etapa, anotação, histórico | conferido no app | `src/app/(sistema)/clientes` |
| Trazer conversa (colar, `.txt`, exemplo) e tela da leitura | conferido no app com leituras de exemplo | `src/banco/leitura.ts`, `src/ia` |
| Confirmar, Recusar, Desfazer, Ler de novo | conferido no app | `clientes/leitura-acoes.ts` |
| Time, transferência, Funil, Pessoas | conferido no app | `src/app/(sistema)/time`, `funil`, `pessoas` |
| Dados de exemplo: 4 pessoas, 40 clientes | prontos | `npm run semear` |
| Testes: 99 do motor, 19 de banco, 22 de tela | passando | `npm test`, `npm run test:banco`, `npm run e2e` |
| README, manual com imagens, rascunho das observações | prontos | `README.md`, `docs/manual` |

## Não existe ainda

- **Leitura real pelo Gemini:** o código está pronto e testado com respostas escritas à mão, mas a chave atual responde 402 (sem crédito). Ver [passagem](passagem.md).
- **Áudio** (T14): depende da IA.
- **Tela `/conversa`** que escolhe o cliente: hoje a conversa entra pela ficha.
- **Lista de antes de entregar** no app publicado, em aba anônima e no celular (T19).

## Bloqueios

1. **Chave do Gemini do nível gratuito.** Precisa do dono do projeto: criar a chave num projeto do AI Studio **sem faturamento** e trocar no `.env.local` e na Vercel.

## Riscos

- **Sem IA na demonstração:** o avaliador vê as leituras de exemplo e a conversa nova fica Não lida, com o motivo na tela. O app funciona sem IA (RN-19).
- **Dados de exemplo envelhecem:** as datas são relativas ao dia em que se semeia. Semear de novo na manhã da entrega.
- **Repositório público:** antes de cada push, conferir o que vai. Veja [segurança](../03-tecnico/seguranca.md).
