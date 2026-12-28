---
tags: [regras, funil]
status: vivo
atualizado: 2026-12-25
---

# Funil

```mermaid
stateDiagram-v2
  [*] --> novo
  novo --> conversando
  conversando --> cotacao_enviada
  cotacao_enviada --> negociando
  negociando --> cotacao_enviada
  conversando --> fechado
  cotacao_enviada --> fechado
  negociando --> fechado
  novo --> perdido
  conversando --> perdido
  cotacao_enviada --> perdido
  negociando --> perdido
  fechado --> conversando: reabrir
  perdido --> conversando: reabrir
```

## RN-05 · O funil tem seis etapas fixas

- **Regra:** `novo`, `conversando`, `cotacao_enviada`, `negociando`, `fechado`, `perdido`. Na tela: Novo, Conversando, Cotação enviada, Negociando, Fechado, Perdido.
- **Por quê:** é o caminho da venda de proteção veicular: primeiro contato, entender o veículo, mandar a cotação, negociar adesão e mensalidade, fechar.
- **Comportamento:** qualquer etapa ativa pode ir para qualquer outra ativa (o consultor corrige o que quiser). Ativas são as quatro primeiras.
- **Na tela:** arrastar o cartão com o mouse, ou segurando o dedo e soltando numa etapa; em qualquer tela, o botão Mover do cartão (também por teclado). Entre etapas ativas muda na hora, com Desfazer. Soltar em Fechado ou Perdido abre a confirmação, com o motivo quando for perda. O lugar em que o cartão foi solto vale até recarregar: a ordem da coluna continua sendo a do sistema. Cliente decidido não se arrasta: reabre pela ficha (RN-07). No celular aparece uma etapa por vez.
- **Aceite:** o banco recusa qualquer valor fora da lista.

## RN-06 · Perdido exige motivo

- **Regra:** ao marcar perdido, escolher um motivo: `preco`, `ja_tem_protecao`, `sem_resposta`, `desistiu`, `fora_do_perfil` ou `outro` (com texto).
- **Por quê:** o gestor só aprende onde o time perde venda se o motivo existir.
- **Aceite:** o banco recusa `perdido` sem motivo, e `outro` sem texto.

## RN-07 · Fechado e perdido são finais; reabrir é manual

- **Regra:** cliente fechado ou perdido sai do Hoje e do esfriando. Para voltar, o consultor toca em **Reabrir**, e o cliente volta para `conversando`.
- **Por quê:** cliente perdido por preço às vezes volta meses depois.
- **Comportamento:** reabrir apaga o motivo de perda e registra no histórico quem reabriu.
- **Aceite:** conversa nova colada num cliente perdido **não** o reabre sozinha; a leitura sugere reabrir, e espera confirmação.

## RN-08 · A IA nunca fecha nem perde uma venda sozinha

- **Regra:** mudança de etapa para `fechado` ou `perdido`, ou reabertura, sugerida pela IA, sempre espera confirmação.
- **Por quê:** é a informação que mexe com comissão e meta; um erro da IA aqui custa caro e destrói a confiança.
- **Aceite:** conversa com "fechado, pode mandar o boleto" gera a sugestão "Fechado" pendente, e a etapa só muda depois do toque.
