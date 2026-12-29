---
tags: [tecnico, whatsapp]
status: vivo
atualizado: 2026-12-27
---

# WhatsApp pela API oficial da Meta

Situação: **funcionando: mensagem real recebida e lida em 27/12, às 23h13** ([decisão 0009](../05-decisoes/adr/0009-whatsapp-api-oficial.md)). Pesquisa feita em 27/12/2026 na documentação da Meta e em guias de terceiros; as fontes estão no fim. Onde a documentação não diz, está escrito "não confirmado", e a configuração do dia 28 confirma.

## O que dá para fazer, e se precisa de aprovação

| Pergunta | Resposta |
|---|---|
| Precisa de verificação da empresa? | **Não, para o número de teste.** A verificação aparece só para ir ao ar com um número próprio (nome de exibição aprovado, sair dos limites). |
| Precisa de App Review? | **Não, para usar o próprio app.** A documentação pede App Review só para parceiros que atendem outras empresas. |
| O que a Meta dá de graça | Um **número de teste** do WhatsApp, um token temporário e um painel para cadastrar os números que conversam com ele. |
| Quantos números podem conversar | Guias de terceiros falam em **até 5 números cadastrados**, cada um confirmado por um código que chega no WhatsApp. A documentação oficial lida não diz o número: confirmar no painel. |
| Recebe mensagem? | **Sim, de qualquer número, conferido.** Com o app publicado, uma mensagem de um número **não cadastrado** chegou ao webhook, virou lead e a IA leu (27/12, 23h13). A lista de até 5 números vale para o Prosa **enviar**. |
| Modo de desenvolvimento basta? | A documentação avisa: "alguns webhooks não são enviados se o app estiver em modo Dev". Se faltar algum, pôr o app em **Live**, o que pede uma URL de política de privacidade (o Prosa ganha `/privacidade`). |
| Token | O temporário dura **poucas horas**. Para a entrega: **usuário do sistema** no Gerenciador de Negócios, com o app e a conta do WhatsApp como ativos e as permissões `whatsapp_business_messaging`, `whatsapp_business_management` e `business_management`. A documentação sugere validade de 60 dias para testes; o número de teste não limita a validade. Se isso pedir verificação da empresa: não confirmado. |
| Responder pelo Prosa | **Sim, texto livre** dentro de 24 horas depois da última mensagem do cliente (a "janela de atendimento"). Fora da janela, só modelos aprovados (o `hello_world` vem pronto). |
| Áudio e foto do cliente | **Sim.** O webhook traz o `id` da mídia; `GET /<MEDIA_ID>` devolve uma URL que vale 5 minutos; baixar com o mesmo token. Áudio chega em OGG (Opus), que o Gemini já transcreve no Prosa. O `id` vale 7 dias. |
| "Digitando…" e lido | **Sim:** `status: "read"` com `typing_indicator` marca como lida e mostra "digitando" por até 25 segundos. |
| Botões | Respostas rápidas (até 3 botões), listas, botão de link, pedido de localização. |
| Custo | A plataforma não cobra assinatura. Mensagem de atendimento (resposta dentro das 24 horas) é da categoria SERVICE: as fontes de 2026 divergem entre "grátis e ilimitada" e "1.000 grátis por mês por número, desde 01/10/2026". Para a demonstração (dezenas de mensagens), **custo zero**. **Nenhum cartão será cadastrado**; se a Meta pedir, a funcionalidade para. |
| Usar o mesmo número do WhatsApp Business do consultor ("coexistência") | Existe desde 2025: o app e a API no mesmo número, com eco das mensagens enviadas pelo app (`smb_message_echoes`) e até 180 dias de histórico. Mas entra por um cadastro incorporado (Embedded Signup) de provedor de tecnologia. **Fora do prazo**; vai nas observações como o caminho para produção. |

## O que surpreende na demonstração

1. **A mensagem chega e a ficha se preenche sozinha**, em segundos, com o trecho que prova cada dado. O avaliador vê a mensagem no celular do dono e, ao mesmo tempo, a tela do Prosa mudando.
2. **Cliente novo vira lead sozinho**: número desconhecido cria o cliente, com o nome do perfil do WhatsApp, e o distribui para um consultor.
3. **Áudio do cliente** chega, é transcrito e lido, sem ninguém fazer nada.
4. **Responder pelo Prosa** com a mensagem pronta da IA, um toque: a resposta chega no WhatsApp do cliente. O Prosa marca como lida e mostra "digitando" enquanto a IA prepara.
5. **Caixa de conversas** em tempo real no Prosa, por cliente, com o que a IA entendeu ao lado.

## Como vai funcionar no Prosa

```text
Cliente no WhatsApp
   │ mensagem (texto, áudio, foto)
   ▼
Meta Cloud API ──POST──▶ /api/whatsapp (Vercel)
                           1. confere a assinatura X-Hub-Signature-256 (segredo do app)
                           2. responde 200 logo (a Meta reenvia se demorar)
                           3. ignora wamid já visto (reenvio por até 7 dias)
                           4. acha o cliente pelo telefone, ou cria (lead novo)
                           5. grava a mensagem (origem "whatsapp")
                           6. áudio: baixa a mídia e transcreve; foto: lê com a IA
                           7. lerConversa: a mesma leitura de hoje, com a regra do trecho
   ▲
Consultor ◀── Prosa: ficha atualizada, Hoje, caixa de conversas, "Responder"
                           POST /<PHONE_NUMBER_ID>/messages (texto livre na janela de 24 h)
```

- **Rota:** `src/app/api/whatsapp/route.ts`. `GET` responde o desafio (`hub.mode=subscribe`, `hub.verify_token`, `hub.challenge`); `POST` recebe as mensagens.
- **Quem grava:** o webhook não tem sessão de usuário, então usa o banco do servidor (chave secreta), **só nesta rota**, com as regras repetidas no código e testadas. Nada da chave vai ao navegador.
- **Responder:** ação do servidor confere quem pede (o consultor do cliente ou o gestor) e chama a Graph API com o token. Cada resposta vira mensagem no histórico.
- **Banco (migração nova):** `conversas.origem` aceita `whatsapp`; `mensagens.wamid` único; `clientes.whatsapp_janela_ate` (até quando dá para responder com texto livre); tabela `whatsapp_eventos` para o webhook cru (depuração, 7 dias).
- **Distribuição de lead novo:** para quem já entrou no Prosa alguma vez (sem prazo) e, entre eles, o de menos clientes abertos (regra pura em `src/motor`, testada).
- **Testes:** assinatura válida e inválida, desafio, reenvio do mesmo `wamid`, cliente novo, áudio, janela de 24 horas, permissão de responder. Payloads de exemplo tirados da documentação, nunca inventados como se fossem da Meta.

## Passo a passo da configuração (dia 28, com o dono)

O dono entra com a conta dele e digita os códigos; a IA abre as páginas e preenche o resto. Nenhum cartão.

1. developers.facebook.com → **Criar app** → caso de uso "Conectar com clientes pelo WhatsApp" → ligar a um portfólio empresarial (cria um, se não tiver).
2. **WhatsApp → Configuração da API**: anotar o **ID do número de teste** e o **ID da conta do WhatsApp Business**. Cadastrar o celular do dono como destinatário (código pelo WhatsApp). Mandar o `hello_world` para abrir a conversa.
3. **Configurações do app → Básico**: anotar o **segredo do app**. Preencher a URL da política de privacidade (`https://prosa-crm-seven.vercel.app/privacidade`).
4. **Gerenciador de Negócios → Usuários do sistema**: criar um, dar o app e a conta do WhatsApp como ativos, gerar o token com as três permissões.
5. Pôr os valores no `.env.local` e na Vercel (`vercel env add`, valor pela entrada padrão, nunca no terminal visível).
6. **WhatsApp → Configuração → Webhook**: URL `https://prosa-crm-seven.vercel.app/api/whatsapp`, o token de verificação, **Verificar e salvar**, e assinar o campo `messages`.
7. Mandar mensagem do celular do dono para o número de teste e ver a ficha se preencher.
8. Se não chegar: conferir o modo do app (Dev ou Live), a assinatura do app na conta (`subscribed_apps`) e os registros da Vercel.

## O que já foi configurado (28/12)

- App **Prosa CRM** criado no Meta for Developers, caso de uso "Conectar-se com clientes pelo WhatsApp", em modo de desenvolvimento. O dono escolheu ligar ao portfólio empresarial que ele já tem verificado.
- **Número de teste novo: +1 555 651 8696.** O portfólio já tinha um número de produção de outro projeto do dono; ele **não** é usado pelo Prosa, para não misturar as conversas de lá.
- Os IDs (app, número, conta) estão só no `.env.local`. O token de verificação do webhook foi gerado ao acaso e também só está lá.
- Feito depois: segredo do app e token temporário no `.env.local` e na Vercel; webhook verificado e assinado no campo `messages`; app **publicado** (modo Live), com a política de privacidade e a categoria. Teste: mensagem do celular do dono, sem estar cadastrado, virou o lead "Nando" (Corolla 2022, Ribeirão Preto, retorno em 28/12), distribuído para o Diego Martins.
- Falta: token do usuário do sistema (o temporário vence em horas e é preciso para áudio e para responder) e cadastrar o celular do dono como destinatário, para testar as respostas.

## Riscos

- **Configuração da Meta demorar ou travar** (verificação de conta, portfólio): o resto do Prosa não depende disso; a demonstração usa print, voz e colar.
- **Token vencer** durante a avaliação: usar o do usuário do sistema, com validade longa, e anotar a data no PDF.
- **Mudança de preço da Meta:** volume de demonstração é mínimo e não há cartão.
- **Avaliador não consegue mandar mensagem** para o número de teste: o PDF explica, mostra o vídeo e oferece cadastrar o número dele se ele quiser.

## Fontes

- [Get Started da Cloud API (Meta)](https://developers.facebook.com/documentation/business-messaging/whatsapp/get-started)
- [Tokens de acesso (Meta)](https://developers.facebook.com/documentation/business-messaging/whatsapp/access-tokens)
- [Configurar webhooks (Meta)](https://developers.facebook.com/docs/whatsapp/cloud-api/guides/set-up-webhooks)
- [Enviar mensagens (Meta)](https://developers.facebook.com/documentation/business-messaging/whatsapp/messages/send-messages)
- [Mídia (Meta)](https://developers.facebook.com/documentation/business-messaging/whatsapp/business-phone-numbers/media)
- [Indicador de digitando (Meta)](https://developers.facebook.com/documentation/business-messaging/whatsapp/typing-indicators)
- Número de teste e limites: [360dialog](https://360dialog.com/blog/whatsapp-api-sandbox/), [richautomate](https://richautomate.in/blog/whatsapp-cloud-api-test-number-sandbox-india-2026), [oncloudapi](https://oncloudapi.com/blogs/whatsapp-cloud-api-test-number-vs-production-number-how-to-go-live)
- Preço em 2026 (fontes divergem): [authgear](https://www.authgear.com/post/whatsapp-api-pricing/), [unipile](https://www.unipile.com/is-the-whatsapp-api-free/), [monochat](https://monochat.ai/blog/whatsapp-business-api-pricing)
- Coexistência: [cosend](https://cosend.app/guides/whatsapp-coexistence-guide), [DEV Community](https://dev.to/wapgrowai_org/whatsapp-coexistence-for-developers-when-the-business-app-and-the-cloud-api-share-a-number-1c4a)
