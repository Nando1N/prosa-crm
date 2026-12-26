---
tags: [decisao, permissoes]
situacao: aceita
data: 2026-12-26
---

# 0008 · Acessos de demonstração protegidos e teto de pessoas

**Contexto.** A entrega dá um login de gestor e um de consultor para quem avalia, e o link é público. Com o acesso de gestor, qualquer avaliador pode desativar pessoas e criar contas. Se alguém desativar o consultor de demonstração, os próximos avaliadores não entram.

**Alternativas.**
- **Deixar como está:** fiel à regra, mas um clique de um avaliador estraga a demonstração para os outros.
- **Tirar a tela Pessoas da demonstração:** esconde uma parte pedida do produto.
- **Proteger só os dois acessos da entrega e limitar o total de pessoas.**

**Decisão.** Os acessos `helena.gestora@prosa.test` e `rafael.consultor@prosa.test` não podem ser desativados (a ação do servidor recusa e explica). O time tem no máximo 30 pessoas. A regra fica em `src/app/(sistema)/pessoas/acoes.ts`.

**Consequências.**
- A RN-03 vale para todos os outros, inclusive Bianca e Diego, que servem para testar a desativação.
- Num uso real, a lista de acessos protegidos sai e o teto vira um ajuste do plano contratado.
