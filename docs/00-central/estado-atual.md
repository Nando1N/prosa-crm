---
tags: [central, estado]
status: vivo
atualizado: 2026-12-27
---

# Estado atual

> O sistema como ele está hoje. Atualizado no fim de cada sessão. Só entra aqui o que foi conferido no código ou no app.

## Em uma frase

**Produto completo no ar, com a IA lendo de verdade:** conversa colada, `.txt` ou `.zip` exportado, e áudio gravado ou do WhatsApp. Tudo testado; a IA conferida pelo navegador com o Gemini real.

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
| Trazer conversa (colar, `.txt`, `.zip`, exemplo) e tela da leitura | conferido com o Gemini de verdade | `src/banco/leitura.ts`, `src/ia` |
| Trazer conversa pelo menu, com o cliente sugerido | conferido com o Gemini de verdade | `src/app/(sistema)/conversa` |
| Áudio: gravar ou mandar o do WhatsApp, transcrever e ler | conferido com o Gemini de verdade | `src/componentes/novo-audio.tsx`, `guardarAudio` |
| Confirmar, Recusar, Desfazer, Ler de novo | conferido no app | `clientes/leitura-acoes.ts` |
| Time, transferência, Funil, Pessoas | conferido no app | `src/app/(sistema)/time`, `funil`, `pessoas` |
| Dados de exemplo: 4 pessoas, 40 clientes | prontos | `npm run semear` |
| Testes: 121 do motor, 23 de banco, 32 de tela, 4 com o Gemini real | passando | `npm test`, `npm run test:banco`, `npm run e2e`, `IA_REAL=1 npm run e2e -- leitura-real` |
| README, manual com imagens, rascunho das observações | prontos | `README.md`, `docs/manual` |

## Não existe ainda

O dono testou e pediu mais: integração de verdade com o WhatsApp, visual bonito e mobile-first, e metas e painéis. O plano completo está em [Prosa 2](../01-produto/prosa-2.md), com as tarefas T22 a T42 no [backlog](../06-execucao/backlog.md#dia-28-prosa-2). Tudo abaixo é **planejado**:

- **WhatsApp pela API oficial da Meta** ([0009](../05-decisoes/adr/0009-whatsapp-api-oficial.md), [pesquisa](../03-tecnico/whatsapp-oficial.md)): sem verificação nem App Review para o número de teste.
- **Print da conversa e Fale com o Prosa** (voz global).
- **Campos novos** que a IA captura (veículo, negócio, inteligência).
- **Metas, painéis e Radar** ([0011](../05-decisoes/adr/0011-metas-paineis-e-radar.md)).
- **Visual novo, mobile-first** ([0010](../05-decisoes/adr/0010-visual-mobile-first.md)), com barra embaixo e o botão **+**.
- **App instalável** com compartilhar do Android.
- **Lista de antes de entregar** no app publicado, em aba anônima e no celular (T19).

## Bloqueios

Nenhum.

## Riscos

- **Cota do Gemini gratuito:** o modelo principal às vezes responde 503 (alta demanda); o de reserva entra sozinho. Se os dois falharem, a conversa fica Não lida com o motivo (RN-19). Cada pessoa tem 15 leituras por dia (`IA_LIMITE_DIARIO`); vários avaliadores com o mesmo acesso dividem essa cota.
- **Dados de exemplo envelhecem:** as datas são relativas ao dia em que se semeia. Semear de novo na manhã da entrega.
- **Repositório público:** antes de cada push, conferir o que vai. Veja [segurança](../03-tecnico/seguranca.md).
