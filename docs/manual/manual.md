# Manual do Prosa

O Prosa é um CRM para consultores de proteção veicular que vendem pelo WhatsApp. O consultor cola a conversa e a ficha do cliente se atualiza sozinha. Este manual mostra o caminho em cinco minutos.

**Abrir:** https://prosa-crm-seven.vercel.app. Os acessos de teste (gestor e consultor) estão na página de entrega. Todos os dados são fictícios.

![Tela de entrar](imagens/01-entrar.png)

## Consultor

### 1. Hoje: quem chamar e por quê

A primeira tela é a fila do dia, em grupos: **atrasados**, **para hoje**, **esfriando**, **novos** e **sem próximo passo**. Cada cartão diz o motivo ("atrasado há 2 dias", "3 dias sem conversa depois da cotação") e traz a mensagem pronta.

O botão **WhatsApp** abre a conversa com a mensagem já escrita e registra o contato no histórico.

![Hoje no computador](imagens/02-hoje.png)

No celular, a mesma tela, um cartão embaixo do outro:

![Hoje no celular](imagens/03-hoje-celular.png)

### 2. A ficha do cliente

Clique no nome do cliente. A ficha mostra o que fazer agora, a mensagem pronta, o que se sabe dele (objeções e interesses) e o histórico completo. Na lateral: **mudar etapa** (perdido pede o motivo), **anotar** uma ligação e **editar a ficha**.

Quando a IA sugeriu algo sensível, aparece **Esperando sua confirmação**, com o trecho da conversa que justifica a mudança. Na Fernanda Costa, a IA entendeu que ela fechou, mas **a IA nunca fecha uma venda sozinha**: o consultor confirma ou recusa.

![Ficha da cliente](imagens/04-ficha.png)

### 3. Trazer a conversa do WhatsApp

Na ficha, em **Trazer conversa do WhatsApp**:

1. Cole as mensagens, ou escolha o arquivo `.txt` que o WhatsApp exporta (na conversa: ⋮ ou o nome do contato, **Exportar conversa**, sem mídia). Para testar sem uma conversa real, use **Usar uma conversa de exemplo**.
2. O Prosa separa as mensagens e pergunta **quem é você nesta conversa**. Ele já marca o nome que bate com o seu.
3. Clique em **Salvar e ler**.

![Trazer conversa](imagens/05-trazer-conversa.png)

Colar a mesma conversa de novo responde **"Nada novo nesta conversa"**: só as mensagens novas vão para a IA.

Se a IA estiver fora do ar ou sem cota, a conversa fica salva no histórico como **Não lida**, com o motivo e o botão **Ler de novo**. O CRM continua funcionando.

### 4. O que a conversa disse

Depois da leitura, a tela mostra:

- **Resumo** e **mensagem pronta**.
- **Esperando sua confirmação:** etapa, telefone, motivo de perda, ou um campo que já tinha outro valor. Botões **Confirmar** e **Recusar**.
- **Já entrou na ficha:** o que é seguro (objeções, interesses, temperatura, próximo passo, veículo e cidade quando estavam vazios). Cada item tem **Desfazer**.
- **Vale perguntar ao cliente:** o que ficou em aberto.

Toda mudança vem com o trecho da conversa que a prova. Mudança sem prova é descartada.

![Leitura da conversa](imagens/06-leitura.png)

### 5. Funil

As seis etapas em colunas. Fechados e perdidos mostram os últimos 30 dias.

![Funil](imagens/07-funil.png)

## Gestor

### 6. Time

O gestor entra direto no **Time**: para cada consultor, clientes ativos, atrasados, esfriando, fechados no mês e **conversas trazidas nos últimos 7 dias** (quem está usando o CRM). Embaixo, **Precisa de atenção**: os clientes quentes que estão esfriando, no time todo.

O nome do consultor abre a lista de clientes dele. Na ficha de qualquer cliente, o gestor pode **passar o cliente** para outro consultor; o histórico registra de quem para quem.

![Time](imagens/08-time.png)

### 7. Pessoas

Criar um consultor (a senha provisória aparece uma vez, nenhum e-mail é enviado), desativar e reativar. **Desativar corta o acesso na hora**, mesmo com a sessão aberta. Os dois acessos da entrega ficam sempre ativos, para todo avaliador conseguir entrar.

![Pessoas](imagens/09-pessoas.png)

## Para saber mais

- [README](../../README.md): como rodar, testes e como é feito.
- [Regras de negócio](../02-regras/regras.md): as 23 regras, uma por uma.
