---
tags: [decisao, whatsapp]
situacao: aceita
data: 2026-12-27
---

# 0009 · WhatsApp pela API oficial da Meta, com o colar e o print como reserva

Substitui em parte a [0002](0002-whatsapp-sem-api-oficial.md): colar, importar e `wa.me` continuam, mas deixam de ser o caminho principal.

**Contexto.** O dono testou o Prosa e achou, com razão, que exportar ou colar a conversa é trabalho braçal: o comercial não vai fazer isso todo dia, e não impressiona. O teste pede criatividade. Pesquisa feita em 27/12 ([WhatsApp oficial](../../03-tecnico/whatsapp-oficial.md)).

**Alternativas.**
- **API oficial da Meta (Cloud API), com o número de teste gratuito:** mensagem do cliente chega por webhook, em tempo real, e a IA atualiza a ficha sozinha; o consultor responde pelo Prosa. Sem verificação da empresa e sem App Review para o próprio número de teste. Contra: o número de teste só conversa com poucos números cadastrados (o avaliador vê pela demonstração do dono, por vídeo ou cadastrando o número dele); o token temporário dura poucas horas (resolvido com um usuário do sistema).
- **Conexão não oficial por QR Code** (Baileys, whatsapp-web.js): lê tudo, mas viola os termos do WhatsApp, pode banir o número e precisa de um servidor ligado 24 horas, que não é gratuito.
- **Extensão do Chrome no WhatsApp Web:** funciona sem servidor, mas só no computador, e o avaliador teria que instalar uma segunda aplicação.
- **Só colar e importar (a 0002):** funciona, mas é o que o dono rejeitou.

**Decisão.** API oficial como integração principal. No celular, para quem não usa o número oficial: **print da conversa** lido pela IA, **"Fale com o Prosa"** por voz e **app instalável** (PWA) que aparece no Compartilhar do Android. Colar, `.txt`, `.zip` e áudio ficam como opções de canto. Extensão e QR Code ficam **fora** (registrado nas observações como próximo passo e como risco evitado).

**Consequências.**
- Rota nova de webhook na Vercel, com verificação do `hub.verify_token`, assinatura `X-Hub-Signature-256` e mensagens sem repetição pelo `wamid` (a Meta reenvia por até 7 dias).
- Variáveis novas, só na Vercel e no `.env.local`: `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET`.
- O app da Meta talvez precise ir para o modo Live para alguns webhooks (a documentação avisa), o que pede uma página de política de privacidade: o Prosa ganha `/privacidade`.
- Custo zero: nenhum cartão cadastrado na Meta. Se o Google ou a Meta pedirem cartão, a funcionalidade para e a reserva (print, voz, colar) segue.
- A demonstração do dia 28 mostra uma mensagem real chegando e a ficha se preenchendo; o PDF explica o limite do número de teste.
