---
tags: [central, passagem]
status: vivo
atualizado: 2026-12-27
---

# Passagem de turno

> Escrita no fim de cada sessão, para a próxima continuar sem a conversa anterior. Substitua o conteúdo; o histórico fica no [diário](../06-execucao/diario/2026-12/2026-12-27.md).

## Última sessão: 27/12/2026, noite

**O que foi feito** (tudo no `main`, PRs #29 e #33):

- **IA de verdade** (#29): o dono criou uma chave num projeto **sem faturamento**. A chave nova não tem os apelidos `-latest` (404), então os modelos passaram a ser `gemini-3.5-flash-lite` com `gemini-3.1-flash-lite` de reserva. A chave foi trocada na Vercel (produção e preview) com `vercel env update`. Uma resposta real ficou gravada em `src/ia/__respostas__/gravada-onix.json` e virou teste.
- **Áudio, T14** (#33): gravar no navegador ou mandar o áudio do WhatsApp; a IA transcreve (`transcreverComIa`) e a transcrição segue `lerConversa`. Só o texto fica (RN-22). Duas leituras por áudio.
- **`.zip` do WhatsApp, T21** (#33): `src/motor/zip.ts`, com o `DecompressionStream` do navegador. Conversa longa fica com o final (`recortarRecentes`).
- **Trazer conversa pelo menu, T20** (#33): `/conversa`, item Conversa no menu do consultor e botão em Hoje. `src/motor/sugerir-cliente.ts` sugere o cliente pelo número ou nome; sem cliente, cadastra.
- Título das recolhidas na tela da leitura não quebra mais a linha.

**Testes e resultado:** `npm test` 121; `npm run test:banco` 23; `npm run e2e` 32 (12 pulados: os que chamam a IA); `IA_REAL=1 npm run e2e -- leitura-real --project=claro` 4 passando com o Gemini real (conversa colada, áudio enviado, áudio gravado com microfone falso, conversa pelo menu). Lint, tipos e CI verdes. Deploy de produção conferido (Ready, Current).

## Problemas em aberto

1. **O modelo principal às vezes responde 503** (alta demanda do Google). A reserva entra sozinha; isso foi visto acontecer. Se os dois caírem, Não lida com o motivo.
2. **Login em produção não foi testado pela sessão** (a IA não digita senha em site publicado). O dono precisa entrar uma vez com os dois acessos.
3. **Cota de 15 leituras por pessoa por dia.** Na avaliação, quem usar o mesmo acesso divide essa cota. Subir `IA_LIMITE_DIARIO` na Vercel é decisão do dono (o limite do Google gratuito não foi medido).

## Decisões da sessão

- Áudio em duas chamadas (transcrever, depois ler), para valer a regra do trecho (RN-14). Falha no áudio não salva nada e devolve a cota.
- `.zip` lido no navegador, sem biblioteca; fotos e áudios do `.zip` não saem do aparelho.
- Sugestão do cliente não adivinha com sobrenome diferente nem com dois clientes de mesmo primeiro nome.

## Próxima tarefa

1. **Dono testa tudo** em http://localhost:4360 ou no app publicado (dados recém-semeados em 27/12).
2. **Identidade visual** com o dono, depois do teste. Se o visual mudar, gerar as imagens do manual de novo (`FOTOS=1 npm run e2e -- manual --project=claro`) e acrescentar ao manual as telas novas (Conversa e Áudio).
3. **Revisar as [observações](../manual/observacoes.md)**: a IA agora funciona, e há áudio e `.zip`.
4. **Manhã do dia 28:** `npm run semear` e **T19**, a lista de [antes de entregar](../03-tecnico/publicacao.md#antes-de-entregar), em aba anônima e no celular.

## Comandos

Estão em [regras para quem programa](../04-padroes/regras-para-ia.md#comandos). O `gh` está em `C:\Program Files\GitHub CLI\gh.exe`. Supabase CLI: `npx -y supabase@latest`, com `SUPABASE_ACCESS_TOKEN` do `.env.local`. Vercel CLI: `npx -y vercel@latest`; para trocar um valor, `vercel env update NOME -e production --yes` com o valor pela entrada padrão (o `env rm` pede `--confirm-name`).

## Cuidados

- O `.env.local` nunca entra em commit. As senhas dos acessos de demonstração ficam só nele e na página de entrega.
- `npm run semear` apaga e recria só as contas `@prosa.test` e os clientes delas, derruba a sessão delas e zera a cota do dia delas.
- Os testes `leitura-real` gastam 6 leituras da cota do consultor de demonstração e criam clientes "Teste…": semear depois.
- O projeto Supabase do Trevo **não pode** ser pausado nem alterado. Não usar o MCP do Supabase do claude.ai: ele aponta para outra conta.
- A chave antiga do Gemini e um token antigo do GitHub apareceram em saídas de sessões. Gerar outros depois da entrega.
