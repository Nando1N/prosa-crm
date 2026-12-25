---
tags: [padrao, testes]
status: vivo
atualizado: 2026-12-25
---

# Testes

Teste proporcional ao risco. O que mexe com permissão e com o que a IA aplica tem mais teste.

| Camada | Ferramenta | O que confere | Quando roda |
|---|---|---|---|
| Motor | Vitest | Cada regra com datas fixas: formatos do WhatsApp, ordem do Hoje, esfriando, separação das mudanças, impressão digital | todo PR, no CI |
| IA | Vitest, com respostas gravadas | Validação, trecho falso descartado, etapa fechado pendente, falha vira "Não lida" | todo PR, no CI |
| Banco | script com dois consultores e um gestor | RLS (RN-01 a RN-04), gatilhos, cota | antes de cada migração ir para o banco publicado |
| Telas | Playwright e axe | Entrar, colar conversa de exemplo, confirmar e desfazer mudança, abrir WhatsApp; acessibilidade em 390 px e 1280 px | antes de cada publicação importante |
| Manual | aba anônima e celular | A lista de [publicação](../03-tecnico/publicacao.md#antes-de-entregar) | antes de entregar |

## Regras

- **Nenhum teste chama o Gemini de verdade.**
- **Teste de regra cita o código**: `it("RN-13: cotação enviada esfria depois de 2 dias", ...)`.
- **Teste quebrado não é pulado**: ou se conserta o código, ou se muda a regra na nota primeiro.

## Conversas de exemplo para os testes do leitor

Guardar em `src/motor/__exemplos__/`: exportação do Android, do iPhone, cópia do WhatsApp Web, mensagem com várias linhas, mensagem de mídia omitida ("<Mídia oculta>"), mensagens apagadas e nomes com emoji.
