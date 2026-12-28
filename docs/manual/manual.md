# Manual do Prosa

O Prosa é um CRM para consultores de proteção veicular que vendem pelo WhatsApp. O lead chega pelo WhatsApp do Prosa e a ficha se preenche sozinha. Este manual mostra o caminho em cinco minutos.

**Abrir:** https://prosa-crm-seven.vercel.app. Os acessos de teste (gestor e consultor) estão na página de entrega. Todos os dados são fictícios.

![Tela de entrar](imagens/01-entrar.png)

## 1. Comece pelo seu celular: o WhatsApp do Prosa

Mande uma mensagem para **+55 11 96335-9114**:

1. **"oi"**: o assistente se apresenta, explica como funciona, diz o horário de atendimento (segunda a sexta, das 9h às 18h) e pergunta o veículo e a cidade.
2. **"tenho um HB20"**: ele pede o que falta, em lista: o ano e a cidade.
3. **"2021, moro em Santos"**: ele confirma o veículo, a cidade e a faixa da tabela FIPE, e avisa que um especialista vai entrar em contato. Fora do horário, ele diz quando vem o retorno.
4. **"SAIR"**: as mensagens automáticas param na hora.

Em segundos o lead aparece no CRM, com marca, modelo, ano, cidade, faixa FIPE, temperatura e resumo.

O assistente também separa quem não é cliente: "quero encomendar um bolo" recebe uma resposta educada e **não vira lead**; "tenho um barco" recebe "não atendemos"; spam, golpe e ofensa ficam sem resposta. Quem pede uma pessoa, fala de batida ou reclama vai direto para o especialista.

Sem celular por perto? O cliente de exemplo **Marcos Vieira** mostra a mesma conversa dentro do CRM:

![A conversa do WhatsApp do Prosa na ficha, no celular](imagens/05-whatsapp-celular.png)

Na aba **Conversa**, as mensagens aparecem em balões, com o que foi do assistente, e a situação de cada envio (enviada, entregue, lida). O consultor pode **Assumir a conversa** (o assistente para) e **Responder pelo Prosa** dentro das 24 horas que a Meta permite.

## Consultor

### 2. Hoje: quem chamar e por quê

A primeira tela tem a saudação, três números do dia e o **Radar**, que aponta o que merece atenção e por quê. Embaixo, a fila do dia em grupos: **atrasados**, **para hoje**, **esfriando**, **novos** e **sem próximo passo**. Cada cartão diz o motivo e traz a mensagem pronta. O botão **WhatsApp** abre a conversa com a mensagem escrita e registra o contato no histórico.

![Hoje no computador](imagens/02-hoje.png)

No celular, a barra de baixo leva às telas principais, e o **+** traz uma conversa ou um cliente novo:

![Hoje no celular](imagens/03-hoje-celular.png)

### 3. A ficha do cliente

A ficha tem três abas: **Resumo**, **Conversa** e **Histórico**.

Quando a IA sugeriu algo sensível, aparece **Esperando sua confirmação** acima das abas, com o trecho da conversa que justifica a mudança. Na Fernanda Costa, a IA entendeu que ela fechou, mas **a IA nunca fecha uma venda sozinha**: o consultor confirma ou recusa.

![Ficha da cliente](imagens/04-ficha.png)

### 4. Valor FIPE e proposta pronta

No Resumo, o cartão **Valor FIPE e cotação** mostra a faixa da tabela FIPE para o veículo do cliente e a mensagem de proposta, calculada com a tabela de preços que o gestor define em Ajustes. **Consultar de novo** atualiza o valor.

![Valor FIPE e cotação](imagens/06-cotacao.png)

### 5. Trazer a conversa de um WhatsApp pessoal

Na aba Conversa, em **Trazer conversa do WhatsApp**: cole as mensagens, escolha o `.txt` ou o `.zip` que o WhatsApp exporta, ou use **Usar uma conversa de exemplo**. O Prosa separa as mensagens, pergunta **quem é você nesta conversa** e, em **Salvar e ler**, manda **só as mensagens novas** para a IA. Também dá para gravar ou mandar um **áudio**, e **Contar ao Prosa** como foi uma ligação.

![Trazer conversa](imagens/07-trazer-conversa.png)

Se a IA estiver fora do ar ou sem cota, a conversa fica salva como **Não lida**, com o motivo e o botão **Ler de novo**. Se a cota gratuita acabar, toda tela avisa que não é falha do Prosa. O CRM continua funcionando.

### 6. O que a conversa disse

Depois da leitura, a tela mostra o **resumo**, a **mensagem pronta**, o que **já entrou na ficha** (cada item com **Desfazer**), o que **espera sua confirmação** (etapa, telefone, motivo de perda, ou um campo que já tinha outro valor) e o que **vale perguntar ao cliente**. Toda mudança vem com o trecho da conversa que a prova; mudança sem prova é descartada.

![Leitura da conversa](imagens/08-leitura.png)

### 7. Funil e Meu desempenho

No Funil, arraste o cliente de uma etapa para outra (ou use **Mover**). Fechar ou perder pede confirmação, e **Desfazer** volta atrás. No celular, uma etapa por vez.

![Funil](imagens/09-funil.png)

Em **Meu desempenho**, o consultor vê os próprios números, o gráfico do período e a meta do mês.

![Meu desempenho](imagens/10-desempenho.png)

## Gestor

### 8. Painel

O gestor entra no **Painel**. Escolha o período e o consultor: tudo se ajusta. Seis números com a diferença para o período anterior, o **Radar do time** (aviso, prova em número e ação), o gráfico de leads e vendas, as metas e a previsão do mês, o desempenho de cada consultor, o funil, as perdas e as objeções mais comuns.

![Painel do gestor](imagens/11-painel.png)

### 9. Pessoas e Ajustes

Em **Pessoas**, crie um consultor (a senha provisória aparece uma vez), abra o painel de cada um, passe a carteira, gere senha nova ou desative. **Desativar corta o acesso na hora**, mesmo com a sessão aberta. Os dois acessos da entrega ficam sempre ativos.

![Pessoas](imagens/12-pessoas.png)

Em **Ajustes**, a tabela de preços da cotação e a situação real do WhatsApp e da IA.

![Ajustes](imagens/13-ajustes.png)

## Para saber mais

- [README](../../README.md): como rodar, testes e como é feito.
- [Regras de negócio](../02-regras/regras.md): as 37 regras, uma por uma.
