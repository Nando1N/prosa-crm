---
tags: [regras, hoje, temperatura]
status: vivo
atualizado: 2026-12-25
---

# Hoje, temperatura e esfriando

"Hoje" é o dia em São Paulo (`America/Sao_Paulo`), nunca o do servidor. Tudo aqui é função pura em `src/motor`, testada com datas fixas.

## RN-09 · Todo cliente ativo deveria ter próximo passo com data

- **Regra:** cliente ativo tem `proximo_passo` (texto curto) e `proximo_contato_em` (data). Podem vir da IA ou do consultor.
- **Por quê:** cliente sem próximo passo é cliente esquecido.
- **Exceções:** pode ficar vazio, mas aí o cliente aparece no Hoje no grupo "Sem próximo passo".
- **Aceite:** ao marcar fechado ou perdido, os dois campos são limpos.

## RN-10 · A ordem da tela Hoje

Entram só clientes ativos do consultor. Grupos, nesta ordem:

| # | Grupo | Quem entra |
|---|---|---|
| 1 | Atrasados | `proximo_contato_em` antes de hoje |
| 2 | Para hoje | `proximo_contato_em` igual a hoje |
| 3 | Esfriando | RN-13, sem próximo contato no futuro |
| 4 | Novos | etapa `novo` sem nenhuma conversa |
| 5 | Sem próximo passo | o resto sem `proximo_contato_em` |

- **Dentro do grupo:** quente, depois morno, depois frio; empate, quem está há mais tempo sem conversa primeiro.
- **Um cliente aparece em um grupo só**, o primeiro em que se encaixa.
- **Cada cartão mostra o motivo** em português: "Prometeu responder na sexta", "3 dias sem conversa depois da cotação".
- **Aceite:** teste com um cliente de cada grupo e datas fixas devolve a ordem exata.

## RN-11 · Temperatura: quente, morno ou frio

- **Quente:** pediu cotação, perguntou como fecha, mandou documento ou marcou vistoria.
- **Morno:** respondeu e tem interesse, mas com objeção aberta ou "vou pensar".
- **Frio:** respostas curtas, sem interesse claro, ou disse que não é agora.
- **Quem define:** a IA, com o trecho da conversa (RN-14), ou o consultor.
- **Cliente novo sem conversa:** morno.

## RN-12 · A escolha manual vale mais que a da IA

- **Regra:** se o consultor mudou a temperatura à mão, a IA só pode sugerir outra a partir de uma conversa **mais nova** que a mudança manual, e a sugestão espera confirmação.
- **Por quê:** o consultor sabe coisas que não estão na conversa.

## RN-13 · Quando um cliente está esfriando

- **Regra:** cliente ativo, sem próximo contato no futuro, com dias desde a última conversa **maiores** que o limite da etapa:

| Etapa | Limite |
|---|---|
| Novo | 1 dia |
| Conversando | 3 dias |
| Cotação enviada | 2 dias |
| Negociando | 2 dias |

- **Por quê:** depois da cotação, cada dia sem resposta derruba a chance de fechar; por isso o limite é menor.
- **"Última conversa"** é a data da mensagem mais recente, de qualquer lado, ou o cadastro, se não houver mensagem.
- **Esfriando é calculado, não gravado.**
- **Os limites são uma escolha nossa**, para a demonstração. Ficam numa constante só, fácil de mudar.

## RN-21 · A mensagem pronta abre no WhatsApp e registra o contato

- **Regra:** o botão abre `https://wa.me/<telefone>?text=<mensagem>` numa aba nova e registra uma conversa do tipo `contato_whatsapp` no histórico do cliente.
- **Por quê:** o CRM não sabe se a mensagem foi enviada, mas sabe que o consultor foi chamar.
- **Comportamento:** registrar o contato não muda a etapa. Conta como "última conversa" para o esfriando.
- **Exceções:** cliente sem telefone mostra o botão desativado com o motivo "Sem telefone".
- **Aceite:** o link tem o número só com dígitos e o texto codificado.

## RN-24 · O Radar pessoal e os números do Hoje

No topo do Hoje, três números e o Radar, para o consultor ver em dois segundos onde mexer.

- **Números:** clientes para cuidar hoje (a fila da RN-10), quentes ativos na carteira e fechados no mês (mudanças de etapa para fechado desde o dia 1, no horário de Brasília).
- **Radar:** no máximo quatro avisos, cada um com o porquê e até três clientes com link. Cada cliente entra em um aviso só, o primeiro desta ordem:
  1. **Retornos atrasados:** o próximo contato combinado já passou.
  2. **Quentes esfriando:** temperatura quente e esfriando pela RN-13.
  3. **Cotações sem retorno:** etapa cotação enviada e esfriando.
  4. **Sem próximo passo:** já houve conversa e nada foi combinado.
- **Saudação:** bom dia das 5h às 11h59, boa tarde das 12h às 17h59, boa noite no resto, no horário de Brasília.

Código: `src/motor/radar.ts`. Testes: `src/motor/radar.test.ts`. Situação: pronto, conferido no app.
