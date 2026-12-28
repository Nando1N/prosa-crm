---
tags: [central, passagem]
status: vivo
atualizado: 2026-12-28
---

# Passagem de turno

> Escrita no fim de cada sessão, para a próxima continuar sem a conversa anterior. Substitua o conteúdo; o histórico fica no [diário](../06-execucao/diario/2026-12/2026-12-28.md).

## Última sessão: 27/12, noite, até 28/12, 0h30

**O que foi feito** (tudo no `main`):

- **Visual novo, T22 e T23** (#39): grafite, off-white e violeta, Geist e Inter, Lucide; barra embaixo com **+** no celular e menu lateral no computador; esqueleto de carregamento.
- **Hoje refeito, T24** (#41): saudação, três números e **Radar pessoal** (RN-24, `src/motor/radar.ts`).
- **Ficha em abas, T25 parcial** (#43): Resumo, Conversa e Histórico; Esperando sua confirmação sempre acima das abas.
- **WhatsApp oficial, T30 e T33** (#45): webhook `/api/whatsapp` (RN-25), migração `20261228120000_whatsapp.sql` (aplicada), `/privacidade`.
- **Meta, T29:** app **Prosa CRM** publicado, no portfólio verificado do dono (escolha dele). **Número de teste novo: +1 555 651 8696.** O número de produção de outro projeto do dono, que está no mesmo portfólio, **não** é usado. Webhook verificado e assinado em `messages`. Segredo, token temporário, IDs e token de verificação no `.env.local` e na Vercel (produção).
- **Conferido de ponta a ponta:** o dono mandou do celular dele, **sem estar cadastrado**, "Quanto fica a proteção pra um Corolla 2022? Moro em Ribeirão Preto. Me chama amanhã à tarde." Em segundos virou o lead "Nando", do Diego Martins, com Corolla 2022, Ribeirão Preto/SP, próximo passo em 28/12 e etapa esperando confirmação.
- **Plano para o dia 28:** decisões [0012](../05-decisoes/adr/0012-ia-responde-no-whatsapp.md) (assistente responde, com as travas do bot do Pockey) e [0013](../05-decisoes/adr/0013-fipe-e-cotacao.md) (FIPE e cotação), [jornada do lead](../01-produto/jornada-do-lead.md) e o [backlog revisto](../06-execucao/backlog.md#dia-28-plano-revisto-à-meia-noite).

**Testes:** `npm test` 140; `npm run test:banco` 29; e2e de telas e conversa passando (incluindo abas da ficha e `/privacidade`). CI verde em #39, #41, #43 e #45.

## Problemas em aberto

1. **Token temporário da Meta vence em horas.** Receber texto não depende dele; baixar áudio e responder dependem. T43: token do usuário do sistema.
2. **O número de teste só envia para até 5 números cadastrados.** Receber funciona de qualquer número (conferido). As respostas automáticas só chegam a números cadastrados: explicar nas observações e no manual.
3. **O lead "Nando" tem o nome e o telefone reais do dono.** Ele foi para o Diego Martins, que é conta `@prosa.test`, então o `npm run semear` antes da entrega o apaga. Conferir depois de semear.
4. **Clientes "Paula Sugestão…" e "Teste…"** criados pelos testes e2e: o mesmo semear apaga.
5. **Login em produção** com os dois acessos ainda não foi feito pela sessão (a IA não digita senha em site publicado).

## Conferência com o PDF do teste

| Pedido | Situação |
|---|---|
| Funciona de verdade, sem tela de mentira | sim; WhatsApp real conferido |
| Surpreende, é diferente | WhatsApp oficial que preenche a ficha sozinho; IA com prova (trecho); Radar. Dia 28: assistente que responde e FIPE |
| Resolve problema real, claro de usar | sim; o manual precisa das telas novas (T42) |
| Link publicado, abre sem instalar | sim, https://prosa-crm-seven.vercel.app |
| Repositório público, commits com IA | sim, todos com o Claude como coautor |
| Manual curto com imagens | existe, com as telas antigas: refazer (T42) |
| Acessos por perfil | gestor e consultor de demonstração; conferir login em produção (T19) |
| Observações | rascunho existe; reescrever com o WhatsApp, o limite do número de teste e o que ficou fora (T42) |
| Só dados fictícios | atenção ao lead "Nando" (item 3) |
| Nenhuma chave no código | conferido antes de cada push (varredura dos valores do `.env.local`) |
| README com como rodar | existe; acrescentar as variáveis do WhatsApp |
| Aba anônima e celular | T19, no fim |

## Próxima tarefa

Seguir o [backlog revisto](../06-execucao/backlog.md#dia-28-plano-revisto-à-meia-noite):

1. **T43** com o dono: token do usuário do sistema e o celular dele como destinatário (ele já informou o número; o código chega no WhatsApp dele).
2. **T32**, depois **T44**, depois **T45**. Um PR cada, com testes.
3. Tarde: painéis (T34 a T36, T39). Fim da tarde: T41, T42, T19 e entregar.

## Comandos

Estão em [regras para quem programa](../04-padroes/regras-para-ia.md#comandos). O `gh` está em `C:\Program Files\GitHub CLI\gh.exe`. Vercel: `npx -y vercel@latest`; valor novo lendo do `.env.local` com `printf "%s" "$v" | npx -y vercel@latest env add NOME production`, e `vercel redeploy <url atual> --target production` para valer. SQL no `prosa-crm` pela API de gestão do Supabase com o `SUPABASE_ACCESS_TOKEN` (o script de apoio fica fora do repositório); tipos com `npx -y supabase@latest gen types typescript --project-id <ref do .env.local> --schema public`. No Git Bash, variável com `/` precisa de `MSYS_NO_PATHCONV=1`.

## Cuidados

- O `.env.local` nunca entra em commit. Antes de cada push, varrer o `git diff --cached` pelos valores do `.env.local` (os IDs da Meta também: os testes usam IDs fictícios).
- O projeto Supabase do Trevo e o app de outro projeto do dono na Meta **não podem** ser alterados.
- Nenhuma mensagem automática para número real sem o dono pedir.
- A chave antiga do Gemini e um token antigo do GitHub apareceram em saídas de sessões. Gerar outros depois da entrega.
