---
tags: [decisao, whatsapp]
situacao: substituída em parte por 0009
data: 2026-12-25
---

# 0002 · WhatsApp sem API oficial: colar, importar e `wa.me`

> Substituída em parte pela [0009](0009-whatsapp-api-oficial.md) em 27/12: a API oficial vira o caminho principal, e colar e importar ficam como reserva.

**Contexto.** O consultor vive no WhatsApp. O ideal seria o CRM ler as mensagens sozinho.

**Alternativas.**
- **API oficial da Meta (Cloud API):** exige verificação da empresa e aprovação, cobra por mensagem de modelo, e o número de teste só conversa com números cadastrados. O avaliador não conseguiria usar no prazo.
- **Bibliotecas não oficiais** (que imitam o WhatsApp Web): violam os termos do WhatsApp, arriscam banir o número e precisam de um servidor sempre ligado, que a Vercel não oferece.
- **Colar a conversa, importar o `.txt` exportado e abrir o WhatsApp por `wa.me`:** gratuito, funciona no primeiro dia, com o WhatsApp que o consultor já usa.

**Decisão.** A terceira. Para dentro, o consultor cola ou importa; para fora, o botão abre o WhatsApp com a mensagem pronta.

**Consequências.**
- A IA lê tudo o que o consultor traz, mas não lê sozinha em tempo real. Isso vai nas observações da entrega como escolha consciente, com a API oficial como próximo passo.
- O leitor precisa entender os formatos do Android, do iPhone e do WhatsApp Web, com testes para cada um.
- Colar a mesma conversa de novo não pode duplicar nada ([RN-17](../../02-regras/leitura-da-ia.md)).
