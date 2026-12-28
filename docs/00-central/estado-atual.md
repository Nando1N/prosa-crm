---
tags: [central, estado]
status: vivo
atualizado: 2026-12-28
---

# Estado atual

> O sistema como ele está hoje. Atualizado no fim de cada sessão. Só entra aqui o que foi conferido no código ou no app.

## Em uma frase

**Produto completo no ar, com o WhatsApp oficial num número real:** quem manda "oi" para +55 11 96335-9114 é atendido por um assistente que se apresenta, diz o horário, pergunta o que falta, consulta a FIPE e passa para um especialista, e o lead aparece no CRM com a ficha preenchida (conferido ao vivo em 28/12, 15h50). Quem não é cliente não vira lead.

## O prazo

Entrega pela página do teste até **segunda-feira, 28/12/2026, às 23h59** (Brasília).

## Existe

| Parte | Situação | Onde |
|---|---|---|
| Repositório público | pronto | https://github.com/Nando1N/prosa-crm |
| App publicado | no ar | https://prosa-crm-seven.vercel.app |
| Banco (Supabase `prosa-crm`, São Paulo) | pronto, com RLS e gatilhos; testado | `supabase/migrations` |
| Identidade prosa. (laranja, carbono, marfim) em todas as telas | conferido no app | decisão [0014](../05-decisoes/adr/0014-identidade-da-marca.md) |
| Login, menus por perfil, tema, perfil | conferido no app | `src/app/entrar`, `src/app/(sistema)/perfil` |
| Hoje com Radar pessoal e fila do dia | conferido no app | `src/app/(sistema)/page.tsx`, `src/motor/radar.ts` |
| Ficha em abas, com FIPE, proposta pronta e conversa do WhatsApp | conferido no app | `src/app/(sistema)/clientes/[id]` |
| Trazer conversa (colar, `.txt`, `.zip`, áudio) e Contar ao Prosa | conferido com o Gemini de verdade | `src/banco/leitura.ts`, `src/ia` |
| **WhatsApp oficial, número real** +55 11 96335-9114 | conferido ao vivo pelo WhatsApp do dono | `src/app/api/whatsapp`, `src/banco/whatsapp.ts`, `src/banco/envio.ts` |
| Triagem do número novo (RN-37): bolo, barco, spam, golpe, SAIR | testes de banco; fluxo principal conferido ao vivo | `src/motor/triagem.ts`, `src/ia/triar.ts` |
| Assistente: apresentação, horário comercial, especialista, passagem com FIPE | conferido ao vivo | `src/motor/assistente.ts` |
| FIPE de carros, motos e caminhões | conferido com a API real | `src/banco/fipe.ts` |
| Aviso de cota da IA em toda tela (RN-31) | conferido no app em 320, 390 e 1280 px | `src/componentes/aviso-da-cota.tsx` |
| Painel do gestor com comparação, Radar do time, metas e previsão | conferido no app; e2e | `src/app/(sistema)/time` |
| Meu desempenho, Funil que arrasta, Pessoas, Ajustes | conferido no app; e2e | `src/app/(sistema)` |
| Dados de exemplo: 4 pessoas, 40 clientes de hoje, 60 com 90 dias, metas, 1 lead do WhatsApp | prontos; semeados em 28/12, 16h15 | `npm run semear` |
| Testes: 351 do motor, 61 de banco, e2e de telas, Gemini real | passando | `npm test`, `npm run test:banco`, `npm run e2e` |
| README, manual com 13 fotos, observações | prontos (#84); fotos a refazer depois dos últimos PRs de tela | `README.md`, `docs/manual` |

## Não existe ainda

- **Fotos finais do manual**, depois dos PRs de tela em andamento (#83 temas, Novo cliente em passos, #82 Clientes no banco, menu lateral).
- **Vídeo** do fluxo pelo WhatsApp.
- **T19:** aba anônima e celular no app publicado (o dono confere) e semear final.
- Cortados: print da conversa, Fale com o Prosa, campos novos da T28, foto pelo WhatsApp, app instalável, templates da Meta para escrever depois de 24 horas.

## Bloqueios

Nenhum.

## Riscos

- **Cota do Gemini gratuito:** 40 leituras por pessoa por dia; vários avaliadores com o mesmo acesso dividem. Quando acaba, o aviso aparece e o CRM segue funcionando.
- **Lead real de quem testar pelo WhatsApp:** fica no banco com o nome e o número que a pessoa mandou; a página de privacidade explica. O semear antes da entrega apaga os testes do dono.
- **Dados de exemplo envelhecem:** datas relativas ao dia do semear.
- **Repositório público:** antes de cada push, varrer o diff pelos valores do `.env.local`.
