---
tags: [decisao, git]
situacao: aceita
data: 2026-12-25
---

# 0005 · Commits com tipo, em português, com o Claude como coautor

**Contexto.** O teste exige commits com a IA como autora ou coautora, num repositório público. No Trevo, os commits eram em português, com letra minúscula, sem prefixo de tipo.

**Alternativas.**
- **Igual ao Trevo:** claro, mas sem o tipo, o histórico fica difícil de filtrar.
- **Padrão convencional em inglês** (`feat: add ...`): comum no mercado, mas quebra a língua do resto do projeto.

**Decisão.** Prefixo convencional, texto em português: `feat: ler conversa colada e sugerir mudanças na ficha`. Corpo com o porquê e o código da regra. Linha final `Co-Authored-By` do Claude em todo commit.

**Consequências.** O histórico se filtra por tipo e continua legível para quem avalia. A autoria nunca é alterada.
