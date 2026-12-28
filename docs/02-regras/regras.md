---
tags: [regras, indice, fundamental]
status: vivo
atualizado: 2026-12-25
---

# Regras de negócio

Toda regra tem um código `RN-xx` que nunca muda nem é reaproveitado. Se uma regra cair, ela fica marcada como **fora**, com o motivo. Teste, código e commit citam o código da regra.

Situação de todas: **planejado**.

| Código | Regra | Nota |
|---|---|---|
| RN-01 | Consultor vê e altera só os próprios clientes | [permissões](permissoes.md) |
| RN-02 | Gestor vê tudo e pode passar cliente para outro consultor | [permissões](permissoes.md) |
| RN-03 | Usuário desativado perde o acesso na hora | [permissões](permissoes.md) |
| RN-04 | Um telefone pertence a um só cliente na operação | [permissões](permissoes.md) |
| RN-05 | O funil tem seis etapas fixas | [funil](funil.md) |
| RN-06 | Perdido exige motivo | [funil](funil.md) |
| RN-07 | Fechado e perdido são finais; reabrir é manual | [funil](funil.md) |
| RN-08 | A IA nunca fecha nem perde uma venda sozinha | [funil](funil.md) |
| RN-09 | Todo cliente ativo deveria ter próximo passo com data | [Hoje e esfriando](hoje-e-esfriando.md) |
| RN-10 | A ordem da tela Hoje | [Hoje e esfriando](hoje-e-esfriando.md) |
| RN-11 | Temperatura: quente, morno ou frio | [Hoje e esfriando](hoje-e-esfriando.md) |
| RN-12 | A escolha manual vale mais que a da IA | [Hoje e esfriando](hoje-e-esfriando.md) |
| RN-13 | Quando um cliente está esfriando | [Hoje e esfriando](hoje-e-esfriando.md) |
| RN-14 | Toda mudança da IA traz a prova | [leitura da IA](leitura-da-ia.md) |
| RN-15 | O que entra sozinho e o que espera confirmação | [leitura da IA](leitura-da-ia.md) |
| RN-16 | Toda mudança pode ser desfeita e fica no histórico | [leitura da IA](leitura-da-ia.md) |
| RN-17 | A mesma mensagem nunca é lida duas vezes | [leitura da IA](leitura-da-ia.md) |
| RN-18 | Limite diário de leituras por usuário | [leitura da IA](leitura-da-ia.md) |
| RN-19 | Sem IA, o CRM continua funcionando | [leitura da IA](leitura-da-ia.md) |
| RN-20 | Datas como "sexta" viram data de verdade, com conferência | [leitura da IA](leitura-da-ia.md) |
| RN-21 | A mensagem pronta abre no WhatsApp e registra o contato | [Hoje e esfriando](hoje-e-esfriando.md) |
| RN-22 | O áudio vira texto e o arquivo não é guardado | [leitura da IA](leitura-da-ia.md) |
| RN-25 | A mensagem que chega pelo WhatsApp oficial vira conversa lida | [leitura da IA](leitura-da-ia.md) |
| RN-23 | O painel do gestor | [permissões](permissoes.md) |
| RN-24 | O Radar pessoal e os números do Hoje | [Hoje e esfriando](hoje-e-esfriando.md) |
| RN-26 | O assistente responde o primeiro atendimento no WhatsApp, com travas | [leitura da IA](leitura-da-ia.md) |
| RN-27 | O consultor responde pelo Prosa, dentro da janela de 24 horas | [leitura da IA](leitura-da-ia.md) |
| RN-28 | Valor FIPE do carro e cotação pela tabela da associação | [leitura da IA](leitura-da-ia.md) |
| RN-30 | Metas e painéis calculados dos eventos: uma venda por cliente no período, conversão sobre os decididos, previsão como estimativa | [Prosa 2](../01-produto/prosa-2.md#metas-e-painéis) |
| RN-31 | Quando a cota gratuita da IA acaba (a da pessoa ou a do Google), toda tela avisa que não é falha do Prosa, o que segue funcionando e quando volta | [leitura da IA](leitura-da-ia.md#rn-31--aviso-de-cota-da-ia) |
| RN-32 | O período dos painéis e a comparação com o período anterior equivalente | [painéis e listas](paineis-e-listas.md#rn-32--período-e-comparação) |
| RN-33 | O Radar do time: aviso, prova em número e ação | [painéis e listas](paineis-e-listas.md#rn-33--radar-do-time) |
| RN-34 | A lista de clientes: busca, filtros, ordem e páginas | [painéis e listas](paineis-e-listas.md#rn-34--lista-de-clientes) |
| RN-39 | Os avisos do menu: o que espera por contato, com o mesmo número da lista | [painéis e listas](paineis-e-listas.md#rn-39--avisos-do-menu) |
| RN-35 | Cada um cuida do próprio perfil; o gestor cuida dos dados, da carteira e do acesso do time | [permissões](permissoes.md#rn-35--perfil-e-equipe) |
| RN-37 | Número novo passa pela triagem: só proteção veicular vira lead; outro assunto recebe uma resposta educada; spam, golpe e ofensa ficam sem resposta; SAIR para as mensagens | [leitura da IA](leitura-da-ia.md#rn-37--triagem-do-número-novo-antes-de-virar-lead) |
| RN-36 | O gestor edita a tabela de preços e vê a situação real das ligações | [permissões](permissoes.md#rn-36--ajustes) |
| RN-38 | Pergunte ao Prosa: a regra entende, a IA só classifica de uma lista fechada, o código calcula com o banco de quem pergunta; listas com filtro, recusa fora do CRM sem IA, relato vira leitura, "cadastrar" cria o cliente; histórico e auditoria | [leitura da IA](leitura-da-ia.md#rn-38--pergunte-ao-prosa) |
| RN-40 | Print da conversa no chat: a IA transcreve, o código monta a conversa e ela segue para a leitura; as imagens não ficam guardadas | [leitura da IA](leitura-da-ia.md#rn-40--print-da-conversa-no-chat) |
| RN-41 | A ficha completa: contato, veículo (placa, cor, uso), origem, marcadores, hora do retorno e o que ainda falta saber | [painéis e listas](paineis-e-listas.md#rn-41--ficha-completa) |
| RN-42 | Conversas do Prosa: cada assunto numa conversa, com histórico, nome e apagar; cada pessoa só vê as suas, e apagar não tira nada da auditoria | [permissões](permissoes.md#rn-42--cada-assunto-na-sua-conversa) |
| RN-43 | Foto de perfil: cada um muda a sua e o gestor muda a de qualquer pessoa; a imagem é reduzida no aparelho, fica num cofre privado e só abre para quem pode ver o perfil | [permissões](permissoes.md#rn-43--foto-de-perfil) |
| RN-29 | Contar ao Prosa: o relato do consultor atualiza a ficha pela leitura, com prova e confirmação | [leitura da IA](leitura-da-ia.md) |

## Onde a regra vive no código

- **Funções puras em `src/motor`** para tudo o que é cálculo ou decisão: ler o formato do WhatsApp, ordem do Hoje, esfriando, o que a IA pode aplicar sozinha. Testadas com Vitest.
- **No banco, com RLS e gatilhos**, para tudo o que é permissão ou integridade: RN-01 a RN-04, RN-06 e RN-16. Valem mesmo que uma tela tenha defeito.
- **Nunca só na tela.**
