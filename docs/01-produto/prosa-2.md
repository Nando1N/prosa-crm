---
tags: [produto, plano]
status: vivo
atualizado: 2026-12-27
---

# Prosa 2: o plano do dia 28

Situação: **planejado**. Decidido em 27/12 à noite pelo dono, com sugestões do ChatGPT e do Claude Code. Decisões: [0009](../05-decisoes/adr/0009-whatsapp-api-oficial.md) (WhatsApp oficial), [0010](../05-decisoes/adr/0010-visual-mobile-first.md) (visual) e [0011](../05-decisoes/adr/0011-metas-paineis-e-radar.md) (painéis). Tarefas no [backlog](../06-execucao/backlog.md#dia-28-prosa-2).

## Por que mudar

O dono testou e disse: exportar ou colar a conversa é trabalho braçal, ficou complexo e não impressiona. O teste pede criatividade. O objetivo é passar de etapa, com folga.

**A frase do produto:** *Prosa, o CRM que entende suas conversas e organiza suas vendas.* O consultor não sente que preenche um sistema: sente que alguém o ajuda a vender. O gestor não precisa perguntar a ninguém o que está acontecendo.

**Os quatro pilares:**

| Pilar | O que é |
|---|---|
| Conversas | A conversa entra sozinha (WhatsApp oficial) ou em dois toques (print, voz, compartilhar) |
| Inteligência | A IA entende, prova com o trecho, diz o que falta perguntar e o próximo passo |
| Execução | Hoje, retornos, mensagem pronta, responder pelo Prosa |
| Desempenho | Metas, painéis e o Radar, com cálculo escrito e testado |

## Como o CRM é alimentado (do mais automático ao manual)

1. **WhatsApp oficial:** a mensagem do cliente chega por webhook e a ficha se atualiza sozinha. Áudio é transcrito. Cliente novo vira lead e vai para um consultor. Ver [WhatsApp oficial](../03-tecnico/whatsapp-oficial.md).
2. **Print da conversa:** o consultor tira print no WhatsApp (um ou vários), toca no **+** e escolhe as imagens. A IA lê os balões, entende quem é quem pelo lado do balão e **acha o cliente pelo nome ou número no topo do print**. Funciona no iPhone e no Android.
3. **Fale com o Prosa:** microfone em toda tela. "Acabei de falar com o Marcos, Onix 2019, achou caro, fecha sexta." A IA descobre de quem se trata (ou propõe um cliente novo) e atualiza a ficha.
4. **Compartilhar** (Android, app instalado): no WhatsApp, Compartilhar → Prosa, para print, áudio ou conversa exportada.
5. **Colar, `.txt`, `.zip` e áudio:** continuam, dentro do **+** como "Mais opções".

## Telas

### Consultor (celular primeiro)

Barra embaixo: **Hoje · Clientes · + · Funil · Eu**. No computador, menu lateral com os mesmos itens.

| Tela | O que mostra | Botões principais |
|---|---|---|
| **Hoje** | Saudação, três números do dia (para hoje, quentes, fechados no mês), **Radar pessoal** (o que precisa de atenção e por quê) e a fila por prioridade: atrasados, esfriando, novos do WhatsApp, propostas sem retorno | Por cartão: **WhatsApp** (mensagem pronta), **Responder pelo Prosa** (se vier do número oficial), **Ver cliente** |
| **+** (folha que sobe) | Quatro opções grandes | **Print**, **Falar**, **Colar ou importar**, **Cliente novo** |
| **Clientes** | Busca e filtros (temperatura, etapa, cidade, veículo, período); cartões com veículo, temperatura, etapa, último contato e próxima ação | Filtros em chips; toque abre a ficha |
| **Ficha** | Topo: nome, temperatura, etapa, chance de fechar, próxima ação sugerida. Abas: **Resumo** (o que a IA sabe, com prova), **Veículo**, **Negócio**, **Conversa** (caixa do WhatsApp com responder), **Histórico** | **Responder**, **Mudar etapa**, **Anotar**, **Mais** (editar, passar para outro consultor) |
| **O que a IA entendeu** | A leitura: resumo, o que entrou, o que espera confirmação, o que falta perguntar, mensagem pronta | **Confirmar tudo**, **Confirmar**, **Recusar**, **Desfazer**, **Enviar mensagem** |
| **Funil** | Colunas por etapa; no celular, deslizar entre etapas; valor por etapa | Mudar etapa pelo cartão |
| **Eu** (meu desempenho) | Meta do mês com barra, vendas, conversão, tempo da primeira resposta, retornos em dia e atrasados, evolução por semana | Período (semana, mês) |

### Gestor

Barra: **Painel · Time · + · Funil · Mais** (Metas, Pessoas, Radar).

| Tela | O que mostra |
|---|---|
| **Painel** | Valor em negociação, vendas no mês, leads recebidos, conversão; meta do time com barra; leads × vendas por dia; funil por etapa; motivos de perda; previsão do mês (estimativa) |
| **Radar** | Alertas com gravidade (crítico, atenção, oportunidade), a lista de clientes por trás e a ação sugerida |
| **Time** | Ranking e ficha de desempenho de cada consultor (os indicadores abaixo) |
| **Metas** | Definir metas do mês por consultor e do time: vendas, leads trabalhados, propostas, retornos |
| **Pessoas** | Criar, desativar, distribuição de leads novos |

### Demonstração: os primeiros 30 segundos

Não abrir num painel cheio de gráficos. Abrir no problema resolvido: uma mensagem real chega pelo WhatsApp, e o Prosa mostra **"O Prosa identificou: Corolla 2022, quente, quer cotação, objeção: atendimento. Próxima ação: …"**, com o botão **Ver ficha atualizada**. Depois, Hoje, a ficha, e por fim o painel do gestor e o Radar.

## Dados que a IA captura (sem o consultor digitar)

Cada dado guarda: valor, de onde veio (conversa, print, áudio, WhatsApp), o trecho que prova, a data, a confiança e se foi confirmado. **Informação que o cliente não deu fica "não informado"**, nunca vira "não" (sem garagem ≠ não informou).

| Grupo | Campos |
|---|---|
| Cliente | nome, telefone, cidade, UF, bairro, profissão, melhor horário, preferência de contato, origem (anúncio, indicação, WhatsApp oficial), quem indicou |
| Veículo | marca, modelo, ano, placa, uso (pessoal, aplicativo, trabalho), financiado, garagem, CEP onde dorme, cidade onde roda |
| Negócio | interesse, coberturas desejadas, valor que quer pagar, mensalidade e adesão cotadas, já tem proteção ou seguro, concorrente citado, objeções, dúvidas, urgência, data prevista de fechamento |
| Inteligência | temperatura, intenção, objeção principal, risco de perda e o motivo, chance de fechar, próxima ação e por quê, o que falta perguntar |

Campos sensíveis (telefone, etapa, perda, placa, financiado) e tudo que já tinha outro valor esperam confirmação ([RN-15](../02-regras/leitura-da-ia.md)). O Prosa **não inventa preço nem regra de aceitação**: valores vêm da conversa.

## Metas e painéis

Calculados a partir dos eventos ([decisão 0011](../05-decisoes/adr/0011-metas-paineis-e-radar.md)), em funções puras de `src/motor`, cada uma com teste.

| Indicador | Cálculo |
|---|---|
| Leads recebidos | clientes criados no período |
| Leads ativos | clientes em etapa aberta |
| Vendas | eventos de etapa para fechado no período (uma por cliente; reaberto e fechado de novo conta uma vez no mês) |
| Conversão | vendas ÷ clientes que chegaram a fechado ou perdido no período × 100 |
| Atingimento da meta | resultado ÷ meta × 100 |
| Tempo da primeira resposta | primeira mensagem do consultor − primeira do cliente, média dos leads respondidos |
| Retornos em dia e atrasados | próximos contatos cumpridos até a data; vencidos sem contato |
| Propostas enviadas | eventos de etapa para cotação enviada |
| Taxa de perda | perdidos ÷ (fechados + perdidos) |
| Tempo em cada etapa | média entre eventos de etapa |
| Motivos de perda | contagem por motivo |
| Objeções mais comuns | contagem nas fichas, e nas perdas |
| Previsão do mês | vendas + soma das oportunidades abertas × chance da etapa (configurável); mostrada como estimativa |
| Recuperação | clientes que esfriaram e voltaram a conversar ÷ clientes que esfriaram |

Não contar mensagens como produtividade. Mede ação comercial e resultado.

**Como ficou (RN-30, conferido):** `src/motor/paineis.ts` (18 testes com datas fixas), `src/banco/paineis.ts`, telas `/time` (Painel do gestor) e `/desempenho` (Meu desempenho). Venda é a **decisão final** de cada cliente no período (reaberto e fechado de novo conta uma vez; fechado e depois perdido não conta). Conversão = vendas ÷ clientes decididos no período. Primeira resposta = mediana, nos leads do período, entre a primeira mensagem do cliente e a primeira do consultor depois dela. Chance da etapa na previsão: novo 5%, conversando 15%, cotação enviada 30%, negociando 50%. O consultor vê o mesmo cálculo só com os clientes dele, porque a RLS filtra. Ficaram para depois: tempo em cada etapa, recuperação e o Radar do gestor.

### Radar Prosa

| Gravidade | Alerta | Ação sugerida |
|---|---|---|
| Crítico | N clientes quentes sem retorno há mais de 48 h | Chamar agora (consultor) ou redistribuir (gestor) |
| Crítico | Retornos vencidos | Lista do dia |
| Atenção | Objeção que mais aparece nas perdas (com a porcentagem) | Revisar a abordagem; mensagem pronta para essa objeção |
| Atenção | Lead novo do WhatsApp sem resposta | Responder pelo Prosa |
| Oportunidade | Consultor com conversão acima da média | Compartilhar a prática |
| Oportunidade | Clientes que esfriaram e responderam de novo | Retomar |

## Visual

Resumo da [decisão 0010](../05-decisoes/adr/0010-visual-mobile-first.md): grafite `#11131B`, off-white `#F4F2F8`, violeta `#8B6BDA` (ação), verde `#56D6A0` (sucesso), âmbar (atenção), vermelho discreto (erro); Geist nos títulos, Inter no texto; ícones Lucide; bordas de 10 a 14 px; pouca sombra; barra embaixo com **+** no meio; esqueleto ao carregar; retorno imediato a cada toque.

## Fora desta entrega

| Ideia | Por quê |
|---|---|
| Extensão do Chrome no WhatsApp Web | Segunda aplicação para o avaliador instalar; fica como próximo passo |
| Conexão não oficial por QR Code | Viola os termos e pode banir o número |
| Coexistência (mesmo número do WhatsApp Business do consultor) | Pede cadastro de provedor de tecnologia; é o caminho para produção |
| Previsão com aprendizado de máquina, gamificação, relatórios exportáveis, automações configuráveis | Não cabem no prazo |
| Tabela FIPE em tempo real | Depende de serviço externo; o valor vem da conversa |
| App nativo | O PWA cobre o celular |
