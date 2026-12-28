---
tags: [decisao]
situacao: aceita
data: 2026-12-28
---

# 0015 · Telas feitas de peças, CSS por assunto e nenhuma biblioteca de interface

**Contexto.** O CSS era um arquivo só, com mais de 2.000 linhas, e as páginas repetiam cabeçalho, cartão e etiqueta. Entraram muitas telas novas no mesmo dia: painel, perfil, equipe e ajustes.

**Alternativas.**
- Biblioteca de componentes e Tailwind: rápido para começar, mas troca toda a identidade já aprovada, soma dependências e mistura dois jeitos de escrever estilo.
- Biblioteca de gráficos: pronta, mas pesa no celular por causa de um gráfico só.
- Peças próprias em React com CSS puro: mais código nosso, sem peso extra.

**Decisão.** Peças próprias.
- `src/componentes/base.tsx` tem o que toda tela usa: Cabeçalho, Cartão, etiquetas, avatar e botão de enviar. Assunto com várias peças ganha pasta, como `componentes/painel/`.
- `src/app/globals.css` só importa; cada arquivo de `src/estilos/` cuida de um assunto. Cor nova só entra em `variaveis.css`, com os dois temas na mesma linha (`light-dark()`).
- A página busca, chama o motor e compõe. Consulta mora em `src/banco`; conta e filtro, em `src/motor`.
- O gráfico de evolução é SVG próprio, com teclado e tabela.
- Peça só nasce quando duas telas usam a mesma coisa, ou quando a tela fica difícil de ler sem ela.

**Consequências.** Mudar um botão ou uma cor é num lugar só, e tela nova começa pronta nos dois temas. Em troca, componentes complexos (calendário, tabela com colunas móveis) teriam de ser feitos por nós ou justificar uma dependência.

## Pedidos de interface que ficaram de fora, e por quê

| Pedido | Motivo |
|---|---|
| Recuperar senha por e-mail, criar conta sozinho | o Prosa não envia e-mail; o gestor cria o acesso e gera senha nova |
| Laranja `#FF702F` | o logo aprovado usa `#FF6A00` ([0014](0014-identidade-da-marca.md)) |
| Tela de manutenção | não existe modo de manutenção no sistema; seria uma tela que nunca aparece |
| Foto de perfil | exigiria guardar arquivo de pessoa real; as iniciais bastam |
