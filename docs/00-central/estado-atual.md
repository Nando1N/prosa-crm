---
tags: [central, estado]
status: vivo
atualizado: 2026-12-28
---

# Estado atual

> O sistema como ele está hoje. Atualizado no fim de cada sessão. Só entra aqui o que foi conferido no código ou no app.

## Em uma frase

**Produto completo no ar, com o WhatsApp oficial num número real:** quem manda "oi" para +55 11 96335-9114 é atendido por um assistente que se apresenta, diz o horário, pergunta o que falta, consulta a FIPE e passa para um especialista, e o lead aparece no CRM com a ficha preenchida (conferido ao vivo em 28/12, em dez testes, das 18h57 às 19h40). Quem não é cliente não vira lead, mas recebe resposta. Dentro do CRM, o **Pergunte ao Prosa** responde com números do banco, lê print e cadastra cliente numa frase.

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
| Ficha que se preenche no lugar (RN-41): contato, veículo com placa, marcadores, hora do retorno, "O que falta saber", FIPE, proposta pronta e conversa do WhatsApp | conferido no app, com clientes criados pela tela; e2e | `src/app/(sistema)/clientes/[id]`, `src/motor/ficha.ts` |
| Trazer conversa (colar, `.txt`, `.zip`, áudio) e Contar ao Prosa | conferido com o Gemini de verdade | `src/banco/leitura.ts`, `src/ia` |
| **WhatsApp oficial, número real** +55 11 96335-9114 | conferido ao vivo pelo WhatsApp do dono | `src/app/api/whatsapp`, `src/banco/whatsapp.ts`, `src/banco/envio.ts` |
| Triagem do número novo (RN-37): outro assunto recebe resposta (completa, depois curta), barco recebe "não atendemos", spam e golpe ficam sem resposta, SAIR é confirmado | testes de banco; conferido ao vivo em 28/12 | `src/motor/triagem.ts`, `src/ia/triar.ts` |
| Cliente que volta depois da passagem recebe um recado na mesma conversa | conferido ao vivo (#113) | `src/motor/assistente.ts`, `src/banco/envio.ts` |
| "Apagar meus dados" pelo WhatsApp e prazos de guarda (7 e 30 dias) | conferido ao vivo e no banco | `src/banco/whatsapp.ts`, [segurança](../03-tecnico/seguranca.md) |
| Assistente: apresentação, horário comercial, especialista, passagem com FIPE | conferido ao vivo | `src/motor/assistente.ts` |
| FIPE de carros, motos e caminhões | conferido com a API real; alguns modelos de moto e de caminhão não são achados e a ficha fica sem valor | `src/banco/fipe.ts` |
| **Pergunte ao Prosa** (RN-38): números do banco, listas com filtro, resumo de cliente, relato, cadastro numa frase, recusas sem IA, histórico e auditoria do gestor | conferido no app com o Gemini real | `src/app/(sistema)/pergunte`, `src/motor/busca-na-carteira.ts`, `src/banco/pergunta.ts` |
| Print da conversa pelo chat (RN-40), só para o consultor | conferido no app com o Gemini real | `src/ia/print.ts`, `src/motor/print.ts` |
| Botão "Vamos bater uma prosa?" em toda tela | conferido no app, de 360 px a 1280 px | `src/componentes/botao-do-prosa.tsx` |
| Limite de tentativas de login e de troca de senha; CSP completa e HSTS | teste do motor; conferido no app e no build de produção | `src/motor/tentativas.ts`, `next.config.ts` |
| Aviso de cota da IA em toda tela (RN-31) | conferido no app em 320, 390 e 1280 px | `src/componentes/aviso-da-cota.tsx` |
| Painel do gestor com comparação, Radar do time, metas e previsão | conferido no app; e2e | `src/app/(sistema)/time` |
| Meu desempenho, Funil que arrasta, Pessoas (com foto, RN-43), Ajustes (preços, marcadores e simulador) | sessão de design; e2e | `src/app/(sistema)` |
| Dados de demonstração: 4 pessoas, metas, tabela de preços e clientes fictícios **criados pelos fluxos da tela** (conversa lida pelo Gemini, FIPE real, etapas mudadas pelo consultor) | banco zerado e refeito em 28/12 à noite; **não rodar o semear antes da entrega** | [passagem](passagem.md#dados-de-demonstração) |
| Testes: 452 do motor, e2e de telas, Gemini real; provas de banco | motor passando em 28/12 à noite (#134); as provas de banco não foram rodadas de novo depois do #124 (número do WhatsApp em uso e rede oscilando) | `npm test`, `npm run test:banco`, `npm run e2e` |
| README, manual com 14 fotos, observações | prontos; fotos refeitas em 28/12 à noite | `README.md`, `docs/manual` |
| Vídeo de demonstração (4 min): consultor e gestora, gravado no app local com os dados de demonstração | pronto; servido pelo próprio app | `public/exemplos/prosa-demo.webm` |

## Não existe ainda

- **T19:** aba anônima e celular no app publicado (o dono confere).
- Limite por minuto no chat e no webhook (hoje só o limite diário de leituras).
- Cortados: Fale com o Prosa (microfone global), foto pelo WhatsApp, app instalável, templates da Meta para escrever depois de 24 horas.

## Bloqueios

Nenhum.

## Riscos

- **Cota do Gemini gratuito:** 40 leituras por pessoa por dia; vários avaliadores com o mesmo acesso dividem. Quando acaba, o aviso aparece e o CRM segue funcionando.
- **Lead real de quem testar pelo WhatsApp:** fica no banco com o nome e o número que a pessoa mandou; a página de privacidade explica, e "apagar meus dados" apaga na hora.
- **Prova de banco com o número em uso:** o consultor temporário da prova pode receber um lead real. Não rodar `npm run test:banco` nem o e2e de Pessoas enquanto alguém testa pelo WhatsApp.
- **O semear apaga os clientes de demonstração** e recria os 100 antigos. Não rodar antes da entrega.
- **Dados de demonstração envelhecem:** os retornos combinados são datas de 28 e 29/12.
- **Repositório público:** antes de cada push, varrer o diff pelos valores do `.env.local`.
