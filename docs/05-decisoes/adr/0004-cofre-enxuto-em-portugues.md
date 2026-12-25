---
tags: [decisao, documentacao]
situacao: aceita
data: 2026-12-25
---

# 0004 · Cofre enxuto, em português, com links markdown

**Contexto.** A documentação precisa deixar qualquer sessão nova continuar sem a conversa anterior. Uma proposta inicial sugeria cerca de 60 arquivos em inglês, em 11 pastas, com links `[[nome]]`.

**Alternativas.**
- **A estrutura grande:** muitos arquivos com o mesmo assunto repetido (por exemplo, esquema, tabelas e relacionamentos em três notas), difícil de manter atualizada em três dias. Nota desatualizada engana mais que nota ausente.
- **A estrutura do Trevo, adaptada:** testada no teste anterior, em português, que é a língua do produto e de quem avalia.

**Decisão.** Sete pastas (`00-central` a `06-execucao`), uma nota por assunto, em português. Da proposta grande ficam o que tinha valor: códigos de regra, registros de decisão, situações padronizadas e a passagem de turno.

Links em markdown relativo (`[nome](caminho.md)`), que o Obsidian entende e o GitHub mostra. O `.obsidian/app.json` já cria links nesse formato.

**Consequências.** Menos notas, todas vivas. Assunto novo entra numa nota que já existe, a não ser que mereça uma própria.
