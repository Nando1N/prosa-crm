---
tags: [central, passagem]
status: vivo
atualizado: 2026-12-28
---

# Passagem de turno

> Escrita no fim de cada sessão, para a próxima continuar sem a conversa anterior. Substitua o conteúdo; o histórico fica no [diário](../06-execucao/diario/2026-12/2026-12-28.md).

## Última sessão: 28/12, tarde (sessão técnica)

Duas sessões trabalharam juntas: a **técnica** (WhatsApp, IA, banco, testes, documentos de entrega) e a **de design** (telas, CSS, peças). Esta passagem é da técnica; os PRs da de design estão listados abaixo.

**O que foi feito** (tudo no `main`):

- **Número real do WhatsApp:** +55 11 96335-9114, registrado na Cloud API com o usuário do sistema do Prosa. `WHATSAPP_NUMERO_ID` e `WHATSAPP_CONTA_ID` novos no `.env.local` e na Vercel. O PIN do registro está só no `.env.local` (`WHATSAPP_PIN`).
- **#63 (RN-31):** aviso de cota da IA em toda tela. `IA_LIMITE_DIARIO=40`.
- **#74 (RN-37):** triagem do número novo (`src/motor/triagem.ts`, `src/ia/triar.ts`, tabela `contatos_whatsapp`), assistente mais humano, FIPE de todos os tipos.
- **#77:** "um especialista nosso", horário comercial (`HORARIO` em `src/motor/assistente.ts`), SAIR sempre confirmado, semear que reaproveita as contas (a sessão de quem está logado não cai mais).
- **#80:** resumo da ficha do cliente inteiro e marca deduzida pelo modelo (`src/ia/pedido.ts`).
- **#84:** manual com 13 fotos, README e observações reescritos; conversa de exemplo do Marcos Vieira gerada pelas funções do assistente.
- **Sessão de design:** #61 identidade (0014), #65 peças (0015), #68 painel e Radar do time (RN-32, RN-33), #70 perfil, time e tabela de preços (RN-35, RN-36), #72 funil que arrasta, #79 entrada viva e busca (RN-34).

**Testes:** `npm test` 351; `npm run test:banco` 61; lint e tipos limpos; CI verde em todos os PRs.

**Conferido ao vivo** (WhatsApp do dono, 15h42 a 15h50): "boa tarde" → apresentação com horário; "tenho um hb20" → pede ano e cidade; "2021, moro em santos" → passagem com FIPE de R$ 56.799 a R$ 75.954 e "Um especialista nosso vai entrar em contato…"; "SAIR" → confirmação.

## Conferência com o PDF do teste

| Pedido | Situação |
|---|---|
| Link publicado, abre sem instalar | sim |
| Repositório público, commits com IA | sim, todos com o Claude como coautor |
| Manual curto com imagens | sim (#84); refazer as fotos depois dos últimos PRs de tela |
| Acessos por perfil | gestor e consultor; senhas só na página de entrega |
| Observações | prontas em `docs/manual/observacoes.md` |
| Só dados fictícios | sim, depois do semear |
| Nenhuma chave no código | varredura antes de cada push |
| README com como rodar | sim |
| Aba anônima e celular | **T19, com o dono** |

## Pendências, em ordem

1. **Esperar o aviso da sessão de design** (#83 temas, Novo cliente em passos, #82 Clientes no banco com migração só de acréscimo, menu lateral). Ela avisa o nome da migração antes de aplicar.
2. **`npm run semear`** e depois **`FOTOS=1 npm run e2e -- manual --project=claro`** (com o `npm run dev` rodando). Abrir cada foto antes do commit: sem esqueleto, sem barra cobrindo, sem dado real.
3. **Vídeo** do fluxo pelo WhatsApp (pedido do dono, por último).
4. **T19 com o dono:** aba anônima e celular; ele preenche a página de entrega (link, repositório, manual, acessos, observações).
5. **Depois da entrega:** gerar chaves novas do Gemini, do GitHub e da Meta.

## Comandos

Estão em [regras para quem programa](../04-padroes/regras-para-ia.md#comandos). O `gh` está em `C:\Program Files\GitHub CLI\gh.exe`. Vercel: `npx -y vercel@latest`; valor novo com `printf "%s" "$v" | npx -y vercel@latest env add NOME production --force` e `vercel redeploy <url> --target production`. SQL pela API de gestão do Supabase com o `SUPABASE_ACCESS_TOKEN` (script de apoio fora do repositório). No Git Bash, variável com `/` precisa de `MSYS_NO_PATHCONV=1`. Se o semear der `fetch failed`, é a rede: esperar e repetir.

## Cuidados

- O `.env.local` nunca entra em commit. Antes de cada push, varrer o diff pelos valores dele (os IDs da Meta também).
- O Trevo (outro teste) e o número, o app e o usuário do sistema do outro projeto do dono na Meta **não podem** ser alterados.
- Nenhuma mensagem automática para número real sem o dono pedir. Testar pelo WhatsApp Web do dono só mandando para o número do Prosa.
- Os textos do assistente nunca dizem o nome do consultor: "um especialista nosso".
- Arquivos do assistente (`assistente.ts`, `triagem.ts`, `whatsapp.ts`, `envio.ts`) são da sessão técnica; a de design avisa antes de mexer.
