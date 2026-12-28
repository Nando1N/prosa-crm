---
tags: [decisao, ia, chat, auditoria]
situacao: aceita
data: 2026-12-28
---

# 0018 · O chat do Prosa guarda histórico, aceita print e fica em toda tela

**Contexto.** A [0017](0017-pergunte-ao-prosa.md) deixava a conversa só na tela e o print para depois. O dono pediu histórico, rastreabilidade com auditoria, o print da conversa do WhatsApp no chat e um botão fixo "Vamos bater uma prosa?" em todo o app. Também apareceu um erro: "quem é o cliente mais caro" caía no ranking.

**Alternativas.**
- Guardar no navegador: some ao trocar de aparelho e o gestor não audita.
- Guardar tudo num log do servidor: o gestor não vê, e mistura com erro técnico.
- **Uma tabela só de acréscimo, `conversas_do_prosa`, com RLS: cada um vê as suas, o gestor vê todas.**

**Decisão.** A terceira, e mais quatro coisas (RN-38, RN-39):

1. Cada pergunta e resposta vira uma linha (quem, quando, se usou a IA, se mudou dados). Sem update nem delete pelo app. O gestor lê em `/pergunte/auditoria`.
2. Print: a IA transcreve os balões, o código monta a conversa e ela segue para a leitura de sempre. As imagens não ficam guardadas.
3. Listas com filtro ("o cliente mais caro", "quentes de Santos") e recusa de assunto fora do CRM, as duas sem IA. O ranking passa a exigir verbo de venda.
4. O botão fixo abre o mesmo chat num painel em toda tela.

**Consequências.** O chat abre de onde parou e a gestão tem trilha de auditoria. Uma linha a mais no banco por pergunta (texto curto). A 0017 continua valendo, menos o item 5 ("nada é guardado").
