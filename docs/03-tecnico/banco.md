---
tags: [tecnico, banco]
status: vivo
atualizado: 2026-12-25
---

# Banco

Situação: **planejado**. Este é o desenho; a verdade passa a ser `supabase/migrations` assim que existir.

```mermaid
erDiagram
  perfis ||--o{ clientes : "atende"
  clientes ||--o{ conversas : "tem"
  conversas ||--o{ mensagens : "contém"
  conversas ||--o| leituras : "gera"
  leituras ||--o{ mudancas : "propõe"
  clientes ||--o{ eventos : "histórico"
  perfis ||--o{ uso_ia : "consome"
```

## Tabelas

| Tabela | Campos principais | Observações |
|---|---|---|
| `perfis` | `id` (= `auth.users.id`), `nome`, `papel` (`gestor`, `consultor`), `whatsapp`, `ativo` | |
| `clientes` | `id`, `consultor_id`, `nome`, `telefone` (único, RN-04), `cidade`, `uf`, `veiculo_marca`, `veiculo_modelo`, `veiculo_ano`, `etapa`, `motivo_perda`, `motivo_perda_texto`, `temperatura`, `temperatura_manual_em`, `resumo`, `objecoes` (text[]), `interesses` (text[]), `proximo_passo`, `proximo_contato_em` (date), `mensagem_sugerida`, `ultima_conversa_em`, `criado_em`, `atualizado_em` | `check` da etapa e do motivo (RN-05, RN-06) |
| `conversas` | `id`, `cliente_id`, `autor_id`, `origem` (`colada`, `arquivo`, `audio`, `anotacao`, `contato_whatsapp`), `texto`, `situacao` (`lida`, `nao_lida`, `sem_novidade`), `criada_em` | O texto colado ou a transcrição |
| `mensagens` | `id`, `conversa_id`, `cliente_id`, `enviada_em`, `autor` (`cliente`, `consultor`), `texto`, `impressao` | `unique (cliente_id, impressao)` (RN-17) |
| `leituras` | `id`, `conversa_id`, `modelo`, `resposta` (jsonb), `erro`, `criada_em` | A resposta crua, para depurar |
| `mudancas` | `id`, `leitura_id`, `cliente_id`, `campo`, `valor_anterior` (jsonb), `valor_novo` (jsonb), `trecho`, `situacao` (`aplicada`, `pendente`, `recusada`, `desfeita`, `descartada`), `motivo`, `decidida_por`, `decidida_em` | RN-14 a RN-16 |
| `eventos` | `id`, `cliente_id`, `autor_id`, `tipo`, `detalhe` (jsonb), `em` | Etapa, transferência, reabertura, edição à mão |
| `uso_ia` | `perfil_id`, `dia` (date), `leituras` | `primary key (perfil_id, dia)` (RN-18) |

## Funções e gatilhos

| Nome | Faz |
|---|---|
| `eu_sou_gestor()` | Usada nas políticas de RLS |
| `aplicar_leitura(...)` | Grava leitura, mudanças e o novo estado do cliente numa transação |
| `decidir_mudanca(id, decisao)` | Confirma, recusa ou desfaz, com a checagem da RN-16 |
| `consumir_cota(perfil)` | Soma uma leitura e recusa acima do limite |
| gatilho em `clientes` | Registra evento de etapa e transferência; limpa próximo passo ao fechar ou perder (RN-09) |

## Convenções

- Nomes em português, `snake_case`, sem acento.
- Datas com hora em `timestamptz`; datas puras em `date`, sempre do dia de São Paulo.
- Toda tabela com RLS ligada, sem exceção.
- Migração nova nunca edita uma antiga.
- Depois de cada migração, gerar os tipos em `src/banco/tipos.ts`.
