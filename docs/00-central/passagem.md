---
tags: [central, passagem]
status: vivo
atualizado: 2026-12-26
---

# Passagem de turno

> Escrita no fim de cada sessão, para a próxima continuar sem a conversa anterior. Substitua o conteúdo; o histórico fica no [diário](../06-execucao/diario/2026-12/2026-12-26.md).

## Última sessão: 26/12/2026, madrugada (modo autônomo)

**O que foi feito** (tudo no `main`, PRs #14 a #26):

- **Clientes** (T06): lista, ficha, cadastro, edição, etapa, anotação e histórico.
- **Leitura da IA** (T08, T10, T13): `src/ia` (pedido, validação, chamada), `src/banco/leitura.ts` (o caminho da conversa), tela da leitura em `/clientes/[id]/leituras/[leituraId]`, confirmar, recusar, desfazer, ler de novo, `.txt` e conversa de exemplo.
- **Hoje com WhatsApp** (T11): mensagem pronta e botão em cada cartão (`mensagemDoDia` no motor).
- **Gestor** (T12, T15, T16): `/time`, transferência na ficha, `/funil`, `/pessoas`, filtro por consultor em Clientes. O gestor entra direto no Time.
- **Testes de tela** (T17): `npm run e2e`.
- **README** novo, **manual com imagens** em [docs/manual/manual.md](../manual/manual.md) e rascunho das [observações](../manual/observacoes.md). Decisão [0008](../05-decisoes/adr/0008-acessos-de-demonstracao.md).

**Testes e resultado:** `npm test` 99 passando; `npm run test:banco` 19 passando; `npm run e2e` 22 passando; lint e tipos limpos; CI verde em todos os PRs.

## Problemas em aberto

1. **Gemini responde 402 em toda geração**: "prepayment credits are depleted". A chave lista os modelos, mas o projeto do Google dela está no faturamento pré-pago, sem crédito. **Nada foi gasto.** O dono precisa criar uma chave num projeto do AI Studio **sem faturamento** (nível gratuito) e trocar `GEMINI_API_KEY` no `.env.local` e na Vercel (produção e preview). Depois, rodar `npx tsx --env-file=.env.local scripts/gravar-resposta.ts onix` para conferir uma leitura real e guardar a resposta.
2. **`prosa-crm.vercel.app` é de outra pessoa.** O nosso é `prosa-crm-seven.vercel.app`. Dá para criar um apelido melhor de graça (`npx vercel alias`), se o dono quiser.
3. **Login em produção não foi testado pela sessão** (as regras de segurança não deixam a IA digitar senha num site publicado). A tela de entrar responde 200 e o banco é o mesmo do local, onde tudo foi conferido.

## Decisões da sessão

- Modelo `gemini-flash-latest` com reserva `gemini-flash-lite-latest`, trocáveis pelo `.env`.
- Objeções e interesses da IA se somam aos da ficha ([leitura da IA](../02-regras/leitura-da-ia.md)).
- Etapa perdido e motivo são confirmados juntos; etapa não se desfaz pela leitura, só pela caixa Mudar etapa.
- Confirmação de ação perigosa na própria tela, sem `window.confirm`.
- Os dois acessos da entrega não podem ser desativados; teto de 30 pessoas (decisão 0008).

## Próxima tarefa

1. **Dono:** chave do Gemini do nível gratuito (problema 1). Depois, conferir uma leitura real no app.
2. **Revisar as [observações](../manual/observacoes.md)** depois de resolver a chave. Se o visual mudar, gerar as imagens de novo com `FOTOS=1 npm run e2e -- manual --project=claro`.
3. **T14** (áudio), só se a IA funcionar: sem ela, todo áudio falharia e não é guardado (RN-22), então o botão ficaria quebrado na demonstração.
4. **Identidade visual** com o dono (combinado para o dia 26): hoje é neutra de propósito.
5. **Manhã do dia 28:** `npm run semear` (as datas são relativas ao dia) e **T19**, a lista de [antes de entregar](../03-tecnico/publicacao.md#antes-de-entregar), em aba anônima e no celular.

## Comandos

Estão em [regras para quem programa](../04-padroes/regras-para-ia.md#comandos). O `gh` está em `C:\Program Files\GitHub CLI\gh.exe` e não entra no PATH do Bash. Supabase CLI: `npx -y supabase@latest`, com `SUPABASE_ACCESS_TOKEN` do `.env.local`; `db push` precisa de `--password "$SUPABASE_DB_PASSWORD"`. Vercel CLI: `npx -y vercel@latest`.

## Cuidados

- O `.env.local` nunca entra em commit. As senhas dos acessos de demonstração ficam só nele e na página de entrega.
- `npm run semear` apaga e recria só as contas `@prosa.test` e os clientes delas. Ele derruba a sessão de quem estiver logado com essas contas.
- O projeto Supabase do Trevo **não pode** ser pausado nem alterado.
- Não usar o MCP do Supabase do claude.ai: ele aponta para outra conta.
- A chave do Gemini e um token antigo do GitHub apareceram em saídas de sessões. Gerar outros depois da entrega.
