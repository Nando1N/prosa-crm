---
tags: [produto, historias]
status: vivo
atualizado: 2026-12-25
---

# Histórias

Cada história tem prioridade: **P0** sem ela não há entrega, **P1** é o que surpreende, **P2** só se sobrar tempo. As regras citadas estão em [regras](../02-regras/regras.md).

## Consultor

| # | Como consultor, quero... | Para | Prioridade | Aceite | Regras |
|---|---|---|---|---|---|
| H01 | entrar com e-mail e senha | ver só o que é meu | P0 | Sem login, toda tela leva ao login. Senha errada mostra o motivo | RN-01, RN-03 |
| H02 | abrir o app e ver quem chamar hoje | não esquecer ninguém | P0 | Lista na ordem da RN-10, cada cliente com o motivo | RN-10 a RN-13 |
| H03 | colar uma conversa do WhatsApp | não digitar ficha | P0 | Aceita os formatos do Android, iPhone e WhatsApp Web; mostra quantas mensagens novas achou | RN-17 |
| H04 | ver o que a IA entendeu antes de valer | confiar no que entrou | P0 | Cada mudança com o trecho da conversa; seguras já aplicadas, sensíveis esperando confirmação | RN-14, RN-15 |
| H05 | desfazer uma mudança da IA | corrigir quando ela erra | P0 | Um toque desfaz; o histórico registra | RN-16 |
| H06 | cadastrar e editar cliente à mão | trabalhar mesmo sem IA | P0 | Funciona com a IA fora do ar | RN-04, RN-19 |
| H07 | mudar a etapa, e marcar fechado ou perdido | manter o funil certo | P0 | Perdido pede motivo | RN-05 a RN-08 |
| H08 | abrir o WhatsApp com a mensagem pronta | chamar o cliente em um toque | P0 | Abre `wa.me` com o número e o texto; registra o contato | RN-21 |
| H09 | importar o `.txt` exportado do WhatsApp | trazer a conversa inteira | P1 | Mesmo resultado de colar | RN-17 |
| H10 | gravar um áudio depois da ligação | registrar sem digitar | P1 | Até 2 minutos; vira texto e passa pela mesma leitura | RN-22 |
| H11 | testar com uma conversa de exemplo | entender o app sem ter conversa | P1 | Botão preenche a caixa com uma conversa fictícia | |
| H12 | ver o funil em colunas | enxergar o todo | P1 | Uma coluna por etapa, com contagem | RN-05 |

## Gestor

| # | Como gestor, quero... | Para | Prioridade | Aceite | Regras |
|---|---|---|---|---|---|
| H20 | ver o time num painel | saber quem precisa de ajuda | P0 | Por consultor: ativos, atrasados, esfriando, fechados no mês | RN-02, RN-23 |
| H21 | ver todos os clientes e conversas | acompanhar qualquer negociação | P0 | Filtro por consultor | RN-02 |
| H22 | passar um cliente para outro consultor | não perder venda quando alguém sai | P1 | Fica no histórico | RN-02 |
| H23 | criar e desativar consultores | cuidar do time | P1 | Desativado perde o acesso na hora | RN-03 |
