---
tags: [produto, telas]
status: vivo
atualizado: 2026-12-25
---

# Telas

Todas funcionam de 320 px a monitor largo, com teclado, em tema claro e escuro. Situação de todas: **planejado**.

| Tela | Rota | Quem | O que faz | Histórias |
|---|---|---|---|---|
| Entrar | `/entrar` | todos | E-mail e senha | H01 |
| Hoje | `/` | consultor | A fila do dia, em grupos: atrasados, para hoje, esfriando, novos, sem próximo passo. Cada cartão: nome, veículo, temperatura, motivo, mensagem pronta e botão do WhatsApp | H02, H08 |
| Nova conversa | `/conversa` | consultor | Caixa para colar, botão de importar `.txt`, gravador de áudio, botão de conversa de exemplo. Escolhe o cliente ou deixa a IA sugerir um novo | H03, H09, H10, H11 |
| Leitura | `/conversa/[id]` | consultor | O que a IA entendeu: mudanças aplicadas, as que esperam confirmação e as descartadas, cada uma com o trecho da conversa | H04, H05 |
| Clientes | `/clientes` | todos | Lista com busca e filtro por etapa e temperatura; gestor filtra por consultor | H21 |
| Cliente | `/clientes/[id]` | todos | Ficha, linha do tempo das conversas e mudanças, próximo passo, colar conversa aqui | H05, H06, H07 |
| Funil | `/funil` | todos | Colunas por etapa | H12 |
| Time | `/time` | gestor | Painel por consultor e lista de quem precisa de atenção | H20, H22 |
| Pessoas | `/pessoas` | gestor | Criar e desativar consultores | H23 |

## Navegação

- **Consultor:** Hoje, Nova conversa, Clientes, Funil.
- **Gestor:** Time, Clientes, Funil, Pessoas.
- **No celular**, barra inferior com os quatro itens, e **Nova conversa** em destaque no meio.
