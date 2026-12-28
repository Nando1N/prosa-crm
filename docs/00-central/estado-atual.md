---
tags: [central, estado]
status: vivo
atualizado: 2026-12-28
---

# Estado atual

> O sistema como ele está hoje. Atualizado no fim de cada sessão. Só entra aqui o que foi conferido no código ou no app.

## Em uma frase

**Produto completo no ar, com o WhatsApp oficial ligado:** mensagem mandada ao número de teste vira lead com a ficha preenchida pela IA, em segundos (conferido com mensagem real em 27/12, 23h13). Também lê conversa colada, `.txt`, `.zip` e áudio. Visual novo mobile-first, Radar pessoal e ficha em abas.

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
| Visual novo: barra embaixo com **+**, menu lateral, esqueleto | conferido no app | `src/componentes/menu.tsx`, `globals.css` |
| Hoje com saudação, números do dia e Radar pessoal (RN-24) | conferido no app | `src/motor/radar.ts` |
| Ficha em abas: Resumo, Conversa, Histórico | conferido no app | `src/componentes/abas.tsx` |
| WhatsApp oficial: webhook assinado, lead novo, leitura pela IA (RN-25) | conferido com mensagem real, de número não cadastrado | `src/app/api/whatsapp`, `src/banco/whatsapp.ts` |
| Página pública de privacidade | no ar | `src/app/privacidade` |
| Testes: 140 do motor, 29 de banco, e2e de telas e conversa, 4 com o Gemini real | passando | `npm test`, `npm run test:banco`, `npm run e2e`, `IA_REAL=1 npm run e2e -- leitura-real` |
| README, manual com imagens, rascunho das observações | prontos | `README.md`, `docs/manual` |

## Não existe ainda

Planejado para o dia 28, na ordem do [backlog revisto](../06-execucao/backlog.md#dia-28-plano-revisto-à-meia-noite). Explicação completa na [jornada do lead](../01-produto/jornada-do-lead.md).

- **T43:** token de longa duração da Meta e o celular do dono como destinatário.
- **T32:** caixa de conversa na ficha e **Responder pelo Prosa**.
- **T44:** assistente que responde sozinho, com travas ([0012](../05-decisoes/adr/0012-ia-responde-no-whatsapp.md)).
- **T45:** valor FIPE e cotação ([0013](../05-decisoes/adr/0013-fipe-e-cotacao.md)).
- **Metas e painéis** (T34 a T36, T39; [0011](../05-decisoes/adr/0011-metas-paineis-e-radar.md)).
- **Manual novo, observações, lista de antes de entregar** (T41, T42, T19).
- Cortados do dia 28: print da conversa, Fale com o Prosa, app instalável e os demais itens listados no backlog.

## Bloqueios

Nenhum.

## Riscos

- **Cota do Gemini gratuito:** o modelo principal às vezes responde 503 (alta demanda); o de reserva entra sozinho. Se os dois falharem, a conversa fica Não lida com o motivo (RN-19). Cada pessoa tem 15 leituras por dia (`IA_LIMITE_DIARIO`); vários avaliadores com o mesmo acesso dividem essa cota.
- **Dados de exemplo envelhecem:** as datas são relativas ao dia em que se semeia. Semear de novo na manhã da entrega.
- **Token temporário da Meta:** vence em horas; receber texto continua funcionando, mas áudio e respostas param até o T43.
- **Número de teste da Meta:** recebe de qualquer número, mas só envia para até 5 cadastrados.
- **Lead real "Nando"** (do teste de ponta a ponta) está no banco: o `npm run semear` da manhã da entrega o apaga.
- **Repositório público:** antes de cada push, conferir o que vai. Veja [segurança](../03-tecnico/seguranca.md).
