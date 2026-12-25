---
tags: [decisao, arquitetura]
situacao: aceita
data: 2026-12-25
---

# 0006 · Regras de negócio em funções puras e no banco

**Contexto.** As regras que mais importam (o que a IA pode aplicar, a ordem do Hoje, o esfriando) precisam estar certas e ser fáceis de testar. No Trevo, o motor de preço em funções puras acertou os 10 casos oficiais.

**Decisão.**
- Decisão e cálculo: funções puras em `src/motor`, sem banco, rede nem relógio (a data entra como parâmetro).
- Permissão e integridade: RLS, `check` e gatilhos no Postgres.
- As telas só mostram.

**Consequências.** Testes rápidos e sem rede. A mesma função serve à tela, ao script de semear e aos testes. O banco protege os dados mesmo se uma tela tiver defeito.
