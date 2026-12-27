---
tags: [execucao, backlog]
status: vivo
atualizado: 2026-12-27
---

# Backlog

Tarefas pequenas, cada uma vira uma issue e um PR. **P0** sem ela não há entrega; **P1** é o que surpreende; **P2** só se sobrar tempo. Marque `[x]` só quando a tarefa estiver **pronta** (no `main`, com teste passando).

A ordem segue uma regra: **publicar cedo**. O app vai para a Vercel no fim do dia 26, mesmo pequeno, e cada PR seguinte já sai publicado.

## Dia 26 · a base, publicada

- [x] **T01** (P0) App Next.js 16, TypeScript estrito, ESLint, Vitest e CI do GitHub (lint, tipos, testes, build). Registrar os comandos nas [regras](../04-padroes/regras-para-ia.md#comandos).
- [x] **T02** (P0) Migrações do [banco](../03-tecnico/banco.md) com RLS e gatilhos, e o teste de banco das RN-01 a RN-04.
- [x] **T03** (P0) `motor/whatsapp.ts` e `motor/impressao.ts`: separar mensagens dos três formatos, com as conversas de exemplo dos [testes](../04-padroes/testes.md). Não depende de nada.
- [x] **T04** (P0) `motor/datas.ts`, `motor/esfriando.ts` e `motor/hoje.ts` (RN-09 a RN-13), com testes de datas fixas.
- [x] **T05** (P0) Login, `proxy.ts`, menus por perfil, tema claro e escuro e a base visual.
- [x] **T06** (P0) Clientes: lista, ficha, cadastro e edição à mão, etapa, perdido com motivo, reabrir, linha do tempo (RN-04 a RN-07).
- [x] **T07** (P0) Script de semear: gestor, três consultores (dois sem acesso de teste) e uns 40 clientes fictícios, com conversas **já lidas**. Publicar na Vercel.

## Dia 27 · o diferencial

- [x] **T08** (P0) `src/ia`: prompt, esquema, validação com Zod, checagem de prova, cota e falhas (RN-14, RN-18 a RN-20). _Conferido com o Gemini de verdade em 27/12, com a chave do nível gratuito._
- [x] **T09** (P0) `motor/mudancas.ts`: o que entra sozinho e o que espera (RN-08, RN-12, RN-15), com um teste por linha da tabela.
- [x] **T10** (P0) Nova conversa e tela da leitura: colar, ler, confirmar, recusar e desfazer (RN-16, RN-17). _Também pelo menu, em `/conversa` (T20)._
- [x] **T11** (P0) Tela Hoje com motivo, mensagem pronta e botão do WhatsApp (RN-10, RN-21).
- [x] **T12** (P0) Painel do time do gestor (RN-23) e transferência de cliente (RN-02).
- [x] **T13** (P1) Botão de conversa de exemplo e importação do `.txt`.
- [x] **T14** (P1) Áudio: gravar até 2 minutos, ou mandar o áudio do WhatsApp, transcrever e ler (RN-22).
- [x] **T20** (P1) Trazer conversa pelo menu (`/conversa`): sugere o cliente pelo nome ou número, ou cadastra um novo.
- [x] **T21** (P1) Importar o `.zip` do WhatsApp (iPhone, ou Android com mídia), lido no navegador; conversa longa fica com as mensagens mais recentes.
- [x] **T15** (P1) Funil em colunas.
- [x] **T16** (P1) Pessoas: criar e desativar consultores (RN-03).

## Dia 28 · conferir e entregar

- [x] **T17** (P0) Testes de tela com Playwright e axe, em 390 px e 1280 px, nos dois temas.
- [x] **T18** (P0) README com como rodar, manual curto com imagens das telas e o texto das observações da entrega. _Manual em `docs/manual/manual.md`; observações em rascunho, revisar no dia 28._
- [ ] **T19** (P0) A lista de [antes de entregar](../03-tecnico/publicacao.md#antes-de-entregar) no app publicado, numa aba anônima e no celular. Entregar pela página do teste, à tarde.

## Ideias para depois (P2)

- Alerta para o gestor quando um cliente quente esfria.
- "Raio-x da conversa": em que momento o cliente esfriou.
- Sugestão de resposta para cada objeção comum (preço, já tem seguro, desconfiança de associação).
