---
tags: [tecnico, banco]
status: vivo
atualizado: 2026-12-26
---

# Banco

Situação: **pronto**. As migrações estão em `supabase/migrations` e foram aplicadas no projeto `prosa-crm` (São Paulo). Os tipos ficam em `src/banco/tipos.ts`. Esta nota resume; a verdade é a migração.

```mermaid
erDiagram
  perfis ||--o{ clientes : "atende"
  clientes ||--o{ conversas : "tem"
  conversas ||--o{ mensagens : "contém"
  conversas ||--o| leituras : "gera"
  leituras ||--o{ mudancas : "propõe"
  clientes ||--o{ eventos : "histórico"
  perfis ||--o{ uso_ia : "consome"
  clientes ||--o{ veiculos : "tem outros"
  clientes ||--o{ clientes_marcadores : "leva"
  marcadores ||--o{ clientes_marcadores : "marca"
  perfis ||--o{ chats_do_prosa : "conversa"
  chats_do_prosa |o--o{ conversas_do_prosa : "guarda"
```

## Tabelas

| Tabela | Campos principais | Observações |
|---|---|---|
| `perfis` | `id` (= `auth.users.id`), `nome`, `papel` (`gestor`, `consultor`), `whatsapp`, `ativo`, `foto_em` (quando a foto mudou; nulo é sem foto, RN-43), `genero` (`feminino`, `masculino` ou nulo: o artigo do nome no WhatsApp, RN-26) | |
| `tentativas_de_entrada` | `chave` (`email:` ou `ip:` + SHA-256), `em` | Limite de senha errada. Sem policy: só a chave do servidor. Apaga o que passou de 1 dia |
| `conversas_do_prosa` | `perfil_id`, `pergunta`, `resposta`, `links` (jsonb), `tipo` (`texto`, `print`), `usou_ia`, `mudou_dados`, `em` | Histórico e auditoria do Pergunte ao Prosa (RN-38). Cada um lê e grava só as suas; o gestor lê todas. Sem update nem delete |
| `contatos_whatsapp` | `wa_id`, `nome`, `situacao` (`triagem`, `fora_do_assunto`, `spam`, `golpe`, `saiu`), `motivo`, `mensagens` (jsonb, as últimas 6), `recebidas`, `respostas`, `triagens_com_ia` | Triagem do número novo (RN-37). Só o servidor grava; o gestor lê. Some quando o número vira lead |
| `clientes` | `id`, `consultor_id`, `nome`, `telefone` (único, RN-04), `whatsapp_id` (único, o wa_id), `whatsapp_janela_ate`, `atendimento` (`assistente`, `consultor`, RN-26), `atendimento_motivo`, `fipe_chave`, `fipe_minimo`, `fipe_maximo`, `fipe_versoes`, `fipe_descricao`, `fipe_referencia`, `fipe_consultado_em` (RN-28, só o servidor escreve), `cidade`, `uf`, `veiculo_marca`, `veiculo_modelo`, `veiculo_ano`, `etapa`, `motivo_perda`, `motivo_perda_texto`, `temperatura`, `temperatura_manual_em`, `resumo`, `objecoes` (text[]), `interesses` (text[]), `proximo_passo`, `proximo_contato_em` (date), `proximo_contato_hora`, `email`, `veiculo_placa`, `veiculo_cor`, `veiculo_uso`, `origem`, `observacoes`, `mensagem_sugerida`, `ultima_conversa_em`, `criado_em`, `atualizado_em` | `check` da etapa e do motivo (RN-05, RN-06) |
| `conversas` | `id`, `cliente_id`, `autor_id`, `origem` (`colada`, `arquivo`, `audio`, `anotacao`, `contato_whatsapp`, `whatsapp`, `resposta_whatsapp`), `texto`, `situacao` (`lida`, `nao_lida`, `sem_novidade`), `criada_em` | O texto colado ou a transcrição |
| `mensagens` | `id`, `conversa_id`, `cliente_id`, `enviada_em`, `autor_nome`, `lado` (`cliente`, `consultor`), `texto`, `tipo` (`texto`, `midia`, `apagada`), `impressao`, `wamid`, `envio` (`enviada`, `entregue`, `lida`, `falhou`), `envio_erro`, `automatica` | `unique (cliente_id, impressao)` (RN-17); `wamid` único (RN-25); `envio` e `automatica` só nas que saíram (RN-26, RN-27) |
| `leituras` | `id`, `conversa_id`, `cliente_id`, `modelo`, `resumo`, `mensagem_sugerida`, `duvidas` (text[]), `resposta` (jsonb), `erro`, `criada_em` | A resposta crua, para depurar |
| `mudancas` | `id`, `leitura_id`, `cliente_id`, `campo`, `valor_anterior` (jsonb), `valor_novo` (jsonb), `trecho`, `situacao` (`aplicada`, `pendente`, `recusada`, `desfeita`, `descartada`), `motivo`, `decidida_por`, `decidida_em` | RN-14 a RN-16 |
| `eventos` | `id`, `cliente_id`, `autor_id`, `tipo`, `detalhe` (jsonb), `em` | Etapa, transferência, reabertura, edição à mão, `atendimento` (assistente ou consultor, RN-26) |
| `uso_ia` | `perfil_id`, `dia` (date), `leituras` | `primary key (perfil_id, dia)` (RN-18) |
| `whatsapp_eventos` | `id`, `recebido_em`, `corpo` (jsonb) | O aviso cru da Meta, para depurar. RLS ligada e sem política: só a chave do servidor |
| `fipe_consultas` | `url`, `resposta` (jsonb), `consultado_em` | Cache da FIPE por 7 dias (RN-28). RLS ligada e sem política: só a chave do servidor |
| `metas` | `perfil_id` (nulo = time), `mes` (dia 1), `tipo` (vendas, leads, propostas), `alvo` (1 a 10.000) | Metas do mês (RN-30). Um por pessoa, mês e tipo (`unique nulls not distinct`). O gestor vê e muda todas; o consultor só vê a dele e a do time |
| `veiculos` | `cliente_id`, `marca`, `modelo`, `ano`, `placa` | Os outros veículos do cliente (RN-41). O principal continua em `clientes`, porque é dele que saem a FIPE e a cotação. Segue a permissão do cliente |
| `marcadores` e `clientes_marcadores` | `nome` (único), `cor`; e o par `cliente_id`, `marcador_id` | Muitos para muitos, sem repetir o nome em cada cliente. O gestor cuida da lista; quem atende marca (RN-41) |
| `chats_do_prosa` | `perfil_id`, `titulo`, `criado_em`, `atualizado_em` | As conversas do Pergunte. Cada um vê só as suas. Apagar uma não apaga a auditoria: `conversas_do_prosa.chat_id` fica nulo |
| cofre `fotos` (Storage) | um arquivo por pessoa, com o id dela como nome | Privado, até 400 KB, só JPG, PNG e WebP. Sem política: só o servidor lê e grava, depois de conferir quem pede (RN-43) |
| `tabela_precos` | `id`, `ate_valor`, `mensalidade`, `adesao` | A tabela da associação (RN-28). Todos leem; só o gestor muda. A do banco é de exemplo, fictícia |

## Funções e gatilhos

| Nome | Faz |
|---|---|
| `interno.tem_acesso()` | Perfil ativo (RN-03). Usada em todas as políticas |
| `interno.eu_sou_gestor()` | Gestor ativo (RN-02) |
| `interno.posso_ver_cliente(id)` | Dono do cliente ou gestor. Usada por conversas, mensagens, leituras, mudanças e eventos (RN-01) |
| gatilho `antes_de_mudar_cliente` | Só o gestor transfere (RN-02); fechar ou perder limpa o próximo passo (RN-09); reabrir apaga o motivo de perda (RN-07) |
| gatilho `registrar_historico_do_cliente` | Grava em `eventos`: criado, etapa, reaberto, transferência e temperatura escolhida à mão |
| gatilhos `atualizar_ultima_conversa` | Mensagem nova, contato pelo WhatsApp, anotação ou áudio atualizam `ultima_conversa_em` (RN-13, RN-21) |
| `consumir_cota(limite)` | Soma uma leitura do dia de São Paulo e devolve quantas restam, ou `-1` (RN-18) |
| `situacao_da_ia()` | Leituras usadas hoje por quem pede, a última falha de cota do Google e a última leitura boa (de qualquer pessoa, só os horários). Alimenta o aviso de cota (RN-31) |
| gatilho `hora_acompanha_o_dia` | Sem dia de retorno, a hora também some (RN-41) |
| `lista_de_clientes(p jsonb)` | Uma página da lista de clientes, com o total, os números do topo e quantos clientes cada filtro traria (RN-34). `security invoker`: vale a RLS de quem pede. Usa `interno.sem_acento` na busca. Sem índice novo: as contagens leem toda a carteira visível, e a RLS impede o índice de trigrama. Medido com 5 mil fichas: cerca de 0,1 s |
| `devolver_cota()` | Desfaz uma leitura quando a IA falha (RN-19) |
| `consumir_cota_de(perfil, limite)` e `devolver_cota_de(perfil)` | O mesmo, para a cota de um consultor dado. Só a chave do servidor executa: é o webhook do WhatsApp, que não tem sessão (RN-25) |

**Mudança em relação ao desenho:** `aplicar_leitura` e `decidir_mudanca` não viraram funções do banco. O servidor aplica a leitura com o login de quem pede, então a RLS continua valendo, e a regra fica em `src/motor/mudancas.ts`, que é testável sem banco ([decisão 0006](../05-decisoes/adr/0006-regras-em-funcoes-puras.md)).

## Permissões

Tudo começa fechado (`revoke all`). Cada tabela abre só as colunas que a tela usa. `eventos` e `uso_ia` não aceitam escrita direta: só os gatilhos e as funções escrevem nelas. Detalhes em [permissões](../02-regras/permissoes.md).

## Teste de banco

`npm run test:banco` cria um gestor e dois consultores temporários no projeto do `.env.local`, confere RN-01 a RN-04, RN-06, RN-07, RN-09, RN-13, RN-17, RN-18 e RN-21, e apaga tudo no fim. Não há banco local (sem Docker, [decisão 0007](../05-decisoes/adr/0007-um-projeto-supabase.md)).

## Convenções

- Nomes em português, `snake_case`, sem acento.
- Datas com hora em `timestamptz`; datas puras em `date`, sempre do dia de São Paulo.
- Toda tabela com RLS ligada, sem exceção.
- Migração nova nunca edita uma antiga.
- Depois de cada migração, gerar os tipos em `src/banco/tipos.ts`.

## Sessões encerradas (RN-35)

Migração `20261228233000_sessoes_encerradas.sql`, só de acréscimo: a coluna `perfis.senha_trocada_em` e a função `encerrar_sessoes(p_pessoa)`, que só o gestor chama. Ela marca a hora e apaga as linhas de `auth.sessions` da pessoa. O app compara a hora do acesso com essa marca em `src/banco/sessao.ts` (`acessoAindaVale`, em `src/motor/pessoa.ts`).
