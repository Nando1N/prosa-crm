---
tags: [decisao, fipe, cotacao]
situacao: aceita
data: 2026-12-28
---

# 0013 · Valor FIPE pela API pública, e a cotação pela tabela do gestor

**Contexto.** Na proteção veicular, a mensalidade depende do valor FIPE do veículo. O consultor perde tempo consultando a FIPE e fazendo a conta. A IA já lê "Corolla 2022" da conversa; falta transformar isso em valor e em proposta.

**O que foi conferido em 28/12, à 0h.** A API pública da FIPE (`parallelum.com.br/fipe/api/v1`, sem chave) respondeu marcas, modelos, anos e valor. Exemplo: Toyota Corolla ALTIS 2.0 Flex 2022 = R$ 129.077,00, referência de dezembro de 2026, código FIPE 002112-1. A v2 (`fipe.parallelum.com.br/api/v2`) informa limite de 1.000 consultas por dia sem chave.

**Alternativas.**
- A IA "chutar" o valor: proibido. Número nunca sai da IA ([0012](0012-ia-responde-no-whatsapp.md)).
- Tabela FIPE baixada no banco: completa, mas pesada e precisa atualizar todo mês.
- **Consultar a API na hora, com cache no banco por código FIPE e mês de referência.**

**Decisão.** A terceira.

1. A IA extrai marca, modelo, versão (se houver) e ano. O código procura na FIPE e escolhe as versões candidatas.
2. **Uma versão:** a ficha mostra o valor FIPE e o código. **Várias versões** (Corolla 2022 tem mais de uma): a ficha mostra a faixa (menor e maior) e a pergunta que falta ("É o Altis, o XEi ou o GLi?"), que o assistente pode fazer ao lead.
3. **Cotação:** o gestor cadastra a tabela da associação: faixas de valor FIPE → mensalidade e adesão. O código calcula a proposta. Sem tabela cadastrada, o Prosa mostra só a FIPE, sem inventar preço.
4. Cache em `fipe_consultas` (código FIPE + mês → valor), para não gastar o limite e responder rápido.
5. FIPE fora do ar: a ficha diz "FIPE indisponível agora" e nada mais muda.

**Consequências.**
- Campos novos no cliente: `fipe_codigo`, `fipe_valor`, `fipe_referencia` e a versão escolhida; tabela `tabela_precos` (gestor edita, consultor lê) e `fipe_consultas`.
- A proposta vira um evento (`proposta_enviada`, com valor), que alimenta os painéis ([0011](0011-metas-paineis-e-radar.md)).
- O valor FIPE e a mensalidade nunca entram sozinhos como dado sensível sem a fonte: a ficha mostra "FIPE dezembro/2026, código 002112-1".
- Testes com respostas gravadas da API (sem chamar a FIPE nos testes), como já é feito com o Gemini.
