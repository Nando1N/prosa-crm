---
tags: [decisao, ia, chat]
situacao: aceita
data: 2026-12-28
---

# 0017 · Pergunte ao Prosa: o código responde, a IA só entende a pergunta

**Contexto.** O dono pediu um chat dentro do CRM. O gestor quer perguntar "qual vendedor vendeu mais este mês?", "quantos quentes perdemos?"; o consultor quer contar o que aconteceu com um cliente ou cadastrar um cliente novo sem preencher formulário. Tudo sem gastar muito da cota gratuita do Gemini.

**Alternativas.**
- Mandar os dados do banco para a IA e deixá-la responder: gasta muito, pode inventar número e pode vazar cliente de outro consultor.
- A IA gerar SQL: risco de segurança e de número errado.
- **A regra entende a maioria das perguntas; a IA, quando entra, só escolhe a pergunta de uma lista fechada; os números são calculados pelo código com o banco de quem pergunta.**

**Decisão.** A terceira (RN-38).

1. `entenderPorRegra` reconhece as perguntas comuns e o período ("hoje", "semana", "mês passado"…). Essas não gastam IA.
2. Sem regra, o Prosa procura um cliente citado (pelo nome ou pelo veículo). Relato ("liguei pro Roberto, fecha sexta") vira a leitura do Contar ao Prosa (RN-29), com as travas de sempre (RN-15).
3. Só então a IA classifica a pergunta: pedido de 500 caracteres, resposta de três campos, nenhum dado do banco no pedido. Conta 1 leitura da cota da pessoa (RN-18).
4. A resposta é escrita pelo código, com os mesmos cálculos do painel (RN-30). A RLS deixa o consultor só com os clientes dele; o ranking é só do gestor.
5. A conversa fica só na tela; nada é guardado.

**Consequências.** Responde rápido e de graça na maior parte das vezes, e nunca inventa número. Pergunta muito fora da lista recebe a ajuda com exemplos. Ler print de conversa pelo chat fica para depois.
