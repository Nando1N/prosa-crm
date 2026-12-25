---
tags: [padrao, codigo]
status: vivo
atualizado: 2026-12-25
---

# Padrões de código

## TypeScript

- `strict: true` e `noUncheckedIndexedAccess: true`.
- Nada de `any`. Dado de fora (formulário, IA, banco) entra por um esquema Zod.
- Tipos do banco gerados pelo Supabase, nunca escritos à mão.

## Nomes

- Em português, como o domínio: `cliente`, `proximoContatoEm`, `lerConversa`.
- Funções dizem o que fazem: `separarMensagens`, `ordenarHoje`, `estaEsfriando`.
- Componentes em `PascalCase`, arquivos em `kebab-case`.

## Onde cada coisa mora

| Coisa | Lugar | Pode importar |
|---|---|---|
| Regra de negócio | `src/motor` | só outras funções do motor |
| Conversa com o Gemini | `src/ia` | motor, Zod, SDK do Gemini |
| Acesso ao banco | `src/banco` e ações do servidor | Supabase |
| Ação do servidor | `src/app/**/actions.ts` | tudo acima |
| Tela | `src/app/**/page.tsx` e `src/componentes` | ações, nunca o motor para decidir |

## Erros

- Ação do servidor devolve `{ ok: true, ... }` ou `{ ok: false, motivo }`, com o motivo em português para a tela.
- Erro inesperado é registrado no servidor e a tela mostra uma mensagem genérica, sem detalhe técnico.
- Nunca engolir erro em silêncio.

## Datas e telefone

- "Hoje" sempre de `motor/datas.ts`, no fuso de São Paulo.
- Telefone gravado como `+55DDDNÚMERO`; a tela mostra `(11) 98765-4321`.

## Telas

- Componente acima de ~150 linhas se divide.
- Todo botão tem estado de carregando e de erro.
- Formulário avisa antes de sair com alteração não salva.
- Acessível: rótulo em todo campo, foco visível, contraste conferido pelo axe.
