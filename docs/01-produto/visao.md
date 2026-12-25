---
tags: [produto, visao, fundamental]
status: vivo
atualizado: 2026-12-25
---

# Visão do produto

## Para quem

**Rafael, consultor de proteção veicular.** Conversa com 30 a 60 pessoas por dia, quase tudo pelo WhatsApp, entre áudios, fotos de documento e "vou pensar". Ganha por venda fechada. O CRM da empresa existe, mas ele só abre quando o gestor cobra.

**Helena, gestora do time.** Cuida de seis consultores. Quer saber quem está parado, que cliente quente ninguém chamou e onde o time perde venda. Hoje descobre isso perguntando no grupo.

## O problema, em uma frase

O consultor não atualiza o CRM porque digitar depois de cada conversa dá trabalho, então o gestor não enxerga o funil e cliente quente esfria esquecido.

## A ideia

**O CRM que se preenche sozinho.** O consultor não digita ficha: ele traz a conversa.

1. **Cola a conversa** do WhatsApp, importa o `.txt` que o próprio WhatsApp exporta, ou **grava um áudio** de 30 segundos depois da ligação.
2. **A IA lê** e propõe as mudanças: dados do cliente, veículo, objeções, temperatura, etapa e próximo passo com data. Cada mudança mostra o trecho da conversa que a justifica.
3. **O que é seguro entra sozinho**, e o que é sensível (como fechar ou perder a venda) espera um toque de confirmação. Tudo pode ser desfeito.
4. **A tela Hoje** diz quem chamar agora, por quê, e traz a mensagem pronta, que abre no WhatsApp com um toque.

## O que tem de diferente

| CRM comum | Prosa |
|---|---|
| O consultor preenche formulário | O consultor cola a conversa ou fala |
| Integração com WhatsApp exige contrato com a Meta e aprovação | Funciona no primeiro dia, com o WhatsApp que o consultor já usa |
| A IA, quando existe, resume e some | Cada mudança mostra a prova e pode ser desfeita |
| Funil é uma lista de cartões | A tela principal é uma fila do que fazer hoje, com o motivo |
| O gestor vê números | O gestor vê quem precisa de ajuda e por quê |

## Os 30 primeiros segundos do avaliador

Entra como consultor, cai na tela **Hoje** já cheia de clientes fictícios, cada um com o motivo ("prometeu responder sexta", "achou caro, mandar opção básica"). Abre **Nova conversa**, toca em **Usar uma conversa de exemplo**, toca em **Ler conversa** e vê a ficha se preencher, com o trecho que prova cada campo.

## O que ficou de fora, de propósito

| Fora | Por quê |
|---|---|
| Integração oficial com o WhatsApp | Exige verificação na Meta, cobra por mensagem e o número de teste só fala com números cadastrados. Veja a [decisão 0002](../05-decisoes/adr/0002-whatsapp-sem-api-oficial.md) |
| Envio automático de mensagens | O consultor manda pelo próprio WhatsApp; o CRM prepara o texto |
| Cotação de preço | Já foi o tema do teste anterior. Aqui o foco é a conversa |
| Relatórios e exportação | O prazo é curto; o painel do gestor cobre o essencial |
| Vários times ou empresas no mesmo sistema | Uma operação só, com gestor e consultores |
