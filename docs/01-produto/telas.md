---
tags: [produto, telas]
status: vivo
atualizado: 2026-12-26
---

# Telas

Todas funcionam de 320 px a monitor largo, com teclado, em tema claro e escuro. A situação de cada uma segue o [mapa](../000-inicio.md#situação-de-cada-coisa).

| Tela | Rota | Quem | O que faz | Histórias | Situação |
|---|---|---|---|---|---|
| Entrar | `/entrar` | todos | E-mail e senha | H01 | conferido no app |
| Hoje | `/` | consultor | A fila do dia, em grupos: atrasados, para hoje, esfriando, novos, sem próximo passo. Cada cartão: nome, temperatura, etapa, motivo, mensagem pronta e botão do WhatsApp | H02, H08 | conferido no app |
| Nova conversa | `/conversa` | consultor | Caixa para colar, botão de importar `.txt`, gravador de áudio, botão de conversa de exemplo. Escolhe o cliente ou deixa a IA sugerir um novo | H03, H09, H10, H11 | planejado; hoje a conversa é colada dentro da ficha do cliente |
| Leitura | `/clientes/[id]/leituras/[leituraId]` | consultor | O que a IA entendeu: resumo, mensagem pronta, dúvidas, mudanças aplicadas (com Desfazer), as que esperam confirmação (Confirmar e Recusar) e as descartadas, cada uma com o trecho da conversa | H04, H05 | conferido no app com leituras de exemplo; a leitura real depende da chave do Gemini |
| Clientes | `/clientes` | todos | Lista com busca e filtro por etapa e temperatura; gestor filtra por consultor | H21 | conferido no app |
| Cliente | `/clientes/[id]` | todos | Ficha, Esperando sua confirmação (Confirmar e Recusar), Trazer conversa do WhatsApp (colar, `.txt`, conversa de exemplo, quem é o consultor), histórico com Ler de novo, etapa, anotação e edição | H05, H06, H07 | conferido no app |
| Funil | `/funil` | todos | Colunas por etapa; no celular, uma embaixo da outra. Fechados e perdidos dos últimos 30 dias | H12 | conferido no app |
| Time | `/time` | gestor | Painel por consultor (ativos, atrasados, esfriando, fechados no mês, conversas em 7 dias) e Precisa de atenção. É a página inicial do gestor | H20, H22 | conferido no app |
| Pessoas | `/pessoas` | gestor | Criar consultor (senha provisória mostrada uma vez), desativar e reativar | H23 | conferido no app |

## Navegação

- **Consultor:** Hoje, Clientes, Funil. (Nova conversa fica dentro da ficha por enquanto.)
- **Gestor:** Time, Clientes (com filtro por consultor), Funil, Pessoas.
- **No celular**, barra inferior com os quatro itens, e **Nova conversa** em destaque no meio.
