---
tags: [regras, paineis]
status: vivo
atualizado: 2026-12-28
---

# Painéis e listas

Código em `src/motor/paineis.ts`, `periodos.ts`, `radar-do-time.ts`, `lista-de-clientes.ts` e `avisos.ts`, com teste ao lado de cada um. As metas e as fórmulas de origem estão em [Prosa 2](../01-produto/prosa-2.md#metas-e-painéis) (RN-30).

## Como cada número é calculado

| Número | Conta | Período |
|---|---|---|
| Leads | clientes criados | escolhido |
| Propostas | clientes que chegaram a Cotação enviada, uma vez cada | escolhido |
| Vendas | clientes cuja última decisão no período foi Fechado | escolhido |
| Conversão | vendas ÷ (vendas + perdidos). Sem decisão, aparece "–" | escolhido |
| Até responder | mediana, em minutos, entre a primeira mensagem do cliente e a primeira do consultor depois dela, nos leads do período | escolhido |
| Retornos atrasados, ativos, esfriando | situação das fichas | agora |
| Metas e previsão | sempre do mês corrente, em qualquer filtro | mês |

As contas de cada consultor usam o dono **atual** do cliente: se a carteira muda de mão, o histórico vai junto.

## RN-32 · Período e comparação

- Hoje, 7, 30 e 90 dias (contando hoje), este mês, mês passado, ou datas livres de até 366 dias.
- A comparação é com o período de mesmo tamanho logo antes. **Este mês** compara com os mesmos dias do mês passado, e não com o mês cheio.
- Período e consultor ficam no endereço e valem para a tela toda. Endereço inválido volta para este mês.
- Sem dado de um dos lados, não se mostra diferença.
- O gráfico tem um ponto por dia até 14 dias, e um por semana acima disso. A tela avisa que a última semana ainda não terminou.

## RN-33 · Radar do time

Cada aviso diz o que é, a prova em número e leva à lista já filtrada. Sem problema, sem aviso.

| Aviso | Quando aparece |
|---|---|
| Meta do mês em risco | o ritmo do mês (vendas ÷ dias passados × dias do mês) não chega na meta |
| Quentes esfriando | existe cliente quente esfriando ([RN-13](hoje-e-esfriando.md)) |
| Retornos atrasados | existe próximo contato vencido; diz com quem está a maior parte |
| Cotações sem resposta | cliente em Cotação enviada esfriando |
| O funil trava em… | uma etapa tem 3 ou mais clientes esfriando, e eles são metade ou mais dela |
| Objeção que se repete | a mesma objeção em 3 fichas ou mais |

## RN-34 · Lista de clientes

- Busca por nome, cidade, veículo e objeção, sem ligar para acento; telefone, a partir de 4 dígitos, com ou sem máscara.
- Filtros somam: etapa, temperatura, situação (em andamento, retorno atrasado, hoje, esfriando, sem próximo contato) e, para o gestor, consultor. Situação olha só clientes ativos.
- Em **Mais filtros**: cidade, modelo do carro, período do cadastro e tempo sem conversa (3, 7, 15 ou 30 dias ou mais).
- Cada opção de filtro mostra quantos clientes traria com os outros filtros valendo.
- **Números do topo:** contam a carteira inteira de quem vê, sem os filtros. Na carteira, com todas as etapas (e quantos foram cadastrados no mês); para falar hoje (e quantos estão atrasados); sem próximo contato; quentes e frios, só em andamento; e negociando. Tocar num número filtra a lista por ele.
- A busca rápida (Ctrl+K) usa a mesma busca, mostra até 6 e põe primeiro quem tem o nome começando pelo que foi escrito.
- Ordens: mexidos há pouco, próximo contato (sem data no fim), último contato, mais tempo parados (decididos no fim), mais quentes, etapa, cadastro mais novo ou mais antigo e nome nos dois sentidos. O nome e o id desempatam. São 25, 50 ou 100 por página.
- **Quem filtra, ordena, conta e divide é o banco**, na função `lista_de_clientes`, com a RLS de quem pede. O motor cuida do endereço, dos rótulos e das frases.
- **Em vários de uma vez:** marcar vale só para os clientes da página (até 100), e a barra diz isso. Dá para mudar a etapa (perdido pede motivo; fechado ou perdido só reabre pela ficha), marcar o dia do retorno e, para o gestor, passar para outro consultor. O recado diz quantos mudaram e por que os outros não.
- **Exportar** leva a lista filtrada para uma planilha (CSV). Só o gestor. Texto que começa como fórmula sai com apóstrofo.
- **Marcadores, placa e hora do retorno** aparecem na linha, e a lista filtra por marcador e busca por placa e e-mail (RN-41).

## RN-39 · Avisos do menu

- O **sino** está em toda tela e conta quem tem contato combinado para hoje ou para antes. Abrir o painel busca os números de novo.
- O painel mostra, nesta ordem e só quando há alguém: retornos atrasados, retornos para hoje, esfriando e sem próximo contato. Tocar abre a lista com aquele filtro, e o número é o mesmo.
- Ao lado de **Hoje**, o consultor vê quantos clientes há para cuidar: atrasados, de hoje e sem data. É o mesmo número do topo da tela Hoje (RN-10).
- As contas saem da `lista_de_clientes` (RN-34), com a RLS de quem pede: o consultor vê a própria carteira, o gestor vê a do time. Um cliente esfriando também pode estar em outro aviso, por isso os avisos não se somam.
- Sem resposta do banco, o menu aparece sem número. Ele nunca derruba a tela.
- Não é notificação do aparelho: nada chega com o Prosa fechado.

## RN-41 · Ficha completa

A ficha se preenche no lugar, em quatro partes: **Contato**, **Veículo**, **O que se sabe** e **Próximo contato**. Cada parte salva sozinha, e o que falta é um atalho que abre o campo certo.

- **Dados novos:** e-mail, placa, cor e uso do veículo, de onde o cliente veio, observações e a hora do retorno. Nenhum é obrigatório: só o nome é.
- **Placa** no padrão antigo (`ABC1234`) ou Mercosul (`ABC1D23`). A tela põe a máscara; o banco recusa o resto.
- **Hora só com dia.** Sem dia combinado, o banco apaga a hora.
- **Outros veículos** do mesmo cliente ficam numa lista à parte. O principal é o que entra na FIPE e na cotação.
- **Marcadores** são do time: o gestor cria, renomeia e apaga (até 20); quem atende o cliente põe e tira. A lista de clientes filtra por eles.
- **O que falta saber** conta oito dados: WhatsApp, modelo, ano, cidade, placa, e-mail, de onde veio e próximo contato. Porcentagem = preenchidos ÷ os que valem para o cliente. Fechado ou perdido não precisa de próximo contato, e a conta passa a ser sobre sete.

Onde vive: `src/motor/ficha.ts`, `src/motor/placa.ts`, `src/motor/marcadores.ts` e a migração `20261228220000_ficha_completa.sql`.
