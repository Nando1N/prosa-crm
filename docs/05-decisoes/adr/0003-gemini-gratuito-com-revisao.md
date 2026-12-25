---
tags: [decisao, ia]
situacao: aceita
data: 2026-12-25
---

# 0003 · Gemini gratuito, só no servidor, com prova e revisão humana

**Contexto.** O projeto não pode ter custo. A IA é o diferencial, mas não pode ser o ponto em que o app quebra, nem mudar a venda de alguém por engano.

**Alternativas.**
- **API paga (Claude, OpenAI ou Gemini pago):** melhor qualidade e cota, mas tem custo.
- **Modelo local:** não roda na Vercel.
- **Gemini no nível gratuito:** sem cartão, cota baixa, e o Google pode usar o conteúdo para melhorar os produtos.

**Decisão.** Gemini gratuito, chamado só no servidor, com:
- saída em JSON com esquema, validada com Zod;
- trecho da conversa como prova de cada mudança ([RN-14](../../02-regras/leitura-da-ia.md));
- confirmação humana para o que é sensível ([RN-15](../../02-regras/leitura-da-ia.md));
- cota diária por usuário e funcionamento sem IA ([RN-18, RN-19](../../02-regras/leitura-da-ia.md)).

**Consequências.**
- Os dados de exemplo entram já lidos, para a demonstração não depender da cota.
- O uso de dados pelo Google só é aceitável porque tudo é fictício. Uso real pede o nível pago, o que vai nas observações.
- O código da IA fica isolado em `src/ia`, para trocar de provedor mexendo num lugar só.
