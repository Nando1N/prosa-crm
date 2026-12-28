---
tags: [decisao, whatsapp, ia]
situacao: aceita
data: 2026-12-28
---

# 0012 · A IA responde o lead no WhatsApp, com travas

**Contexto.** Desde 27/12, às 23h13, a mensagem que chega ao número oficial vira cliente e a ficha se preenche sozinha (RN-25). Isso foi conferido com uma mensagem real, de um número que **não** estava cadastrado no número de teste. O dono quer mais: a IA responder o cliente, para o lead não esperar. O dono tem outro produto, o Pockey, com um bot de WhatsApp que funciona; as regras dele (`docs/engineering/whatsapp-and-ai.md` do repositório dele) foram lidas e servem de modelo.

**Alternativas.**
- **Só sugerir:** a IA escreve, o consultor aprova com um toque. Seguro, mas o lead espera o consultor.
- **Responder tudo sozinha:** impressiona, mas a IA pode prometer preço, cobertura ou desconto que a associação não dá, e vira um robô falando por cima do consultor.
- **Primeiro atendimento automático com travas, e depois copiloto:** a IA responde sozinha só o começo (cumprimentar, perguntar o que falta para cotar, dar a faixa da FIPE) e passa para o consultor. Daí em diante, só sugere.

**Decisão.** A terceira, com as travas do Pockey adaptadas:

1. **Regra antes da IA:** cumprimento, "quem é você", horário e "falar com uma pessoa" são respondidos por regra, de graça. A IA só entra quando a regra não entende.
2. **Número nunca sai da IA:** preço, FIPE, mensalidade e desconto vêm do código (FIPE e a tabela do gestor, [0013](0013-fipe-e-cotacao.md)). O texto livre da IA não pode ter número de dinheiro, link nem promessa; um filtro confere e, se tiver, a resposta não sai.
3. **O que a IA pode fazer sozinha:** perguntar o que falta para a cotação (modelo, ano, cidade, uso), confirmar o que entendeu e avisar que o consultor vai mandar a proposta. Não fecha venda, não dá desconto, não fala de sinistro.
4. **Passagem para o consultor:** quando o lead tem o que precisa para cotar, pede uma pessoa, reclama ou a IA não sabe, o Prosa para de responder sozinho naquele cliente, avisa o consultor e mostra o motivo.
5. **Tetos:** até 5 respostas automáticas por cliente por dia e 1 por mensagem. O consultor desliga o automático por cliente, e o gestor para o time todo. A resposta só sai dentro da janela de 24 horas.
6. **Sempre transparente:** a primeira mensagem diz que é o assistente do consultor. Cada resposta automática fica no histórico marcada como "Assistente".
7. **Sem IA, nada quebra** (RN-19): sem Gemini, a regra responde o básico e o consultor é avisado.

**Consequências.**
- Novas tabelas e campos: mensagens de saída (lado `consultor`, autor "Assistente" ou o nome de quem mandou), `clientes.atendimento` (`assistente` ou `consultor`) e o motivo da passagem.
- O número de teste da Meta só **envia** para até 5 números cadastrados. Quem avaliar e não estiver cadastrado vê a ficha se preencher, mas não recebe a resposta no WhatsApp. O PDF de entrega explica isso e oferece cadastrar o número de quem avalia; o vídeo mostra a conversa completa.
- O token de acesso passa a ser obrigatório para responder: na entrega, usar o token do usuário do sistema, não o temporário.
- Testes: filtro de número e link na saída da IA, tetos, passagem para o consultor e a regra antes da IA, todos em `src/motor`.
