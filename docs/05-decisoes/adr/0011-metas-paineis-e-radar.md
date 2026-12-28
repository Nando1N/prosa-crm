---
tags: [decisao, paineis]
situacao: aceita
data: 2026-12-27
---

# 0011 · Metas, painéis e Radar calculados a partir dos eventos

**Contexto.** O dono quer metas e painéis de produtividade, de leads e de clientes, por consultor e do time, para mostrar um CRM rico e não "só mais um CRM". Os números precisam ser confiáveis: o avaliador vai conferir.

**Alternativas.**
- Calcular tudo do estado atual da ficha: simples, mas perde a história (uma venda reaberta some, a etapa de ontem não existe mais).
- Tabela de números prontos, atualizada por gatilho: rápida de ler, mas cada regra nova vira migração.
- **Calcular a partir do histórico de eventos** (a tabela `eventos`, que já registra etapa, transferência e contato) com funções puras em `src/motor`, testadas com datas fixas.

**Decisão.** A terceira. Cada indicador tem o cálculo escrito na [nota dos painéis](../../01-produto/prosa-2.md#metas-e-painéis) e um teste.

- **Metas** numa tabela nova (`metas`: pessoa ou time, mês, tipo, alvo), editadas pelo gestor.
- **Indicadores:** leads recebidos, ativos, vendas, conversão (ganhos ÷ leads que chegaram a uma decisão), tempo da primeira resposta, retornos feitos e atrasados, motivos de perda, tempo em cada etapa e previsão (vendas + oportunidades ponderadas por etapa, mostrada como estimativa, nunca como certeza).
- **Radar Prosa:** alertas calculados (quentes sem retorno há mais de 48 horas, objeção que mais aparece nas perdas, consultor acima da média, cliente sem responsável), cada um com a ação sugerida e a lista de clientes por trás.

**Consequências.**
- Os eventos passam a registrar também proposta enviada, retorno feito e primeira resposta, para os indicadores terem de onde vir.
- Nada de contar mensagem como produtividade: mede ação comercial e resultado.
- Um denominador por taxa, escrito na nota; nenhuma venda contada duas vezes.
- Os dados de exemplo precisam de história de 60 a 90 dias para os gráficos fazerem sentido.
