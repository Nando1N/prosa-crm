---
tags: [produto, jornada, whatsapp, ia]
status: vivo
atualizado: 2026-12-28
---

# A jornada do lead no Prosa

> Da primeira mensagem no WhatsApp até virar cliente, e o que cada pessoa vê no caminho. Cada passo diz se já **existe** (conferido), se está **planejado** para o dia 28 ou se fica **para depois**.

## Em uma frase

O cliente manda mensagem; o Prosa cria o lead, entende o que ele quer, calcula a FIPE, responde o começo, passa para o consultor com a ficha pronta, lembra do retorno e mostra ao gestor onde o time está ganhando ou perdendo.

## 1. Entrada

| Como o lead chega | Situação |
|---|---|
| Mensagem no **número oficial do WhatsApp** (anúncio, link, indicação) | **existe**: conferido em 27/12, às 23h13, com mensagem real de número não cadastrado |
| Áudio no número oficial (transcrito) | **existe** no código; falta conferir com áudio real |
| Foto no número oficial (documento, print) | planejado (T31): hoje entra como "[foto]" |
| Consultor cola, importa `.txt`/`.zip`, grava áudio ou cadastra à mão | **existe** |
| Print da conversa | planejado (T26) |

**O que acontece em segundos:** o webhook confere a assinatura da Meta, ignora reenvio, procura o cliente pelo número (devolvendo o 9 de contas antigas) e, se não existir, cria o lead com o nome do perfil do WhatsApp e entrega a **quem está usando o sistema**: o consultor ativo que já entrou no Prosa e tem menos clientes abertos, sem prazo (RN-25).

## 2. Entendimento (a IA lê)

Toda mensagem nova passa pela mesma leitura (RN-14 a RN-20):

- **Preenche sozinho** o que é seguro e tem prova na conversa: veículo, ano, cidade, interesses, objeções, próximo passo e data ("amanhã à tarde" vira data de verdade), resumo e mensagem pronta.
- **Espera confirmação** do que é sensível: etapa, perda, troca de telefone.
- **Nunca inventa:** cada dado mostra o trecho da conversa que o prova. Sem trecho, não entra.

Exemplo real de 27/12: "Oi! Quanto fica a proteção pra um Corolla 2022? Moro em Ribeirão Preto. Me chama amanhã à tarde." virou Corolla, 2022, Ribeirão Preto/SP, próximo passo "Enviar cotação à tarde" em 28/12, etapa esperando confirmação.

## 3. Enriquecimento (FIPE e cotação)

Planejado (decisão [0013](../05-decisoes/adr/0013-fipe-e-cotacao.md)):

- Com marca, modelo e ano, o código consulta a **FIPE** e mostra o valor (ou a faixa, se houver mais de uma versão, com a pergunta que falta).
- Com a **tabela de preços** do gestor, calcula mensalidade e adesão. Sem tabela, mostra só a FIPE.
- A IA nunca dá número: quem calcula é o código.

## 4. Classificação

| O quê | Como | Situação |
|---|---|---|
| **Temperatura** (quente, morno, frio) | A IA propõe pela conversa; o consultor pode fixar à mão (RN-12) | existe |
| **Etapa** (novo → conversando → cotação enviada → negociando → fechado ou perdido) | A IA sugere; o consultor confirma (RN-15) | existe |
| **Esfriando** | Dias sem conversa por etapa (RN-13) | existe |
| **Prioridade no Hoje** | Atrasados, para hoje, esfriando, novos, sem próximo passo; quente primeiro (RN-10) | existe |
| **Radar** | Avisos com o porquê: retornos atrasados, quentes esfriando, cotações sem retorno, sem próximo passo (RN-24) | existe |
| **Origem do lead** | WhatsApp oficial, colado, manual (e, depois, anúncio pela mensagem de boas-vindas) | parcial: a conversa guarda a origem; o painel ainda não mostra |

## 5. Atendimento

Planejado (decisão [0012](../05-decisoes/adr/0012-ia-responde-no-whatsapp.md)):

1. **Primeira resposta automática:** o assistente se apresenta, confirma o que entendeu e pergunta o que falta para cotar.
2. **Passagem para o consultor:** com os dados prontos, ou se o lead pedir uma pessoa, o Prosa avisa o consultor e para de responder sozinho naquele cliente.
3. **Copiloto:** daí em diante, a IA sugere a resposta (com a FIPE e a cotação calculadas pelo código) e o consultor manda com um toque, pelo próprio Prosa, dentro da janela de 24 horas.
4. Fora da janela, o botão abre o WhatsApp do consultor com a mensagem pronta (já existe).

## 6. Acompanhamento

- **Hoje** do consultor: a fila do dia, com motivo e mensagem pronta (existe).
- **Ficha** em abas: Resumo, Conversa, Histórico (existe); Veículo e Negócio, com FIPE e proposta (planejado).
- Cada conversa nova atualiza a ficha sozinha e registra no histórico o que mudou e por quê (existe).

## 7. Conversão

- **Fechado:** o consultor confirma a etapa (ou confirma a sugestão da IA, quando o cliente diz "pode fazer"). O fechamento é um evento com data e dono, contado nos painéis (existe o evento; a tela de metas é planejada).
- **Perdido:** com motivo obrigatório (preço, já tem proteção, sem resposta, desistiu, fora do perfil, outro), que alimenta "por que perdemos" (existe o motivo; o gráfico é planejado).
- **Reaberto:** volta ao funil e o motivo de perda é apagado (existe).

## 8. Painéis e dados (gestor)

| Painel | Situação |
|---|---|
| Time: ativos, atrasados, esfriando, fechados no mês, conversas em 7 dias, quentes esfriando | existe |
| Metas por consultor e do time | planejado (T35) |
| Leads × vendas por dia, funil, motivos de perda, tempo da primeira resposta, previsão | planejado (T36), calculado dos eventos ([0011](../05-decisoes/adr/0011-metas-paineis-e-radar.md)) |
| Eu (desempenho do consultor) | planejado (T37) |

## O que fica para depois

- Usar o WhatsApp Business do próprio consultor (coexistência): exige cadastro como provedor de tecnologia na Meta.
- Número próprio verificado, sem o limite de 5 destinatários.
- Campanhas e mensagens em massa: fora, de propósito.
