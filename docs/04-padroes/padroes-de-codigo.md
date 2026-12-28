---
tags: [padrao, codigo]
status: vivo
atualizado: 2026-12-28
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
| Regra de negócio, conta, filtro e esquema de formulário | `src/motor`, com o teste ao lado | só outras funções do motor e o Zod |
| Conversa com o Gemini | `src/ia` | motor, Zod, SDK do Gemini |
| Consulta e gravação | `src/banco` | motor e Supabase |
| Ação do servidor | `src/app/**/acoes.ts` | tudo acima; confere quem pede antes de tudo |
| Peça de tela | `src/componentes` | motor (rótulos e contas), nunca o banco |
| Página | `src/app/**/page.tsx` | busca em `src/banco`, chama o motor e compõe as peças |
| Estilo | `src/estilos`, um arquivo por assunto | só variáveis de `variaveis.css` |

Antes de escrever marcação, procure em `src/componentes/base.tsx`, `formulario.tsx` e `entradas.tsx` ([0015](../05-decisoes/adr/0015-telas-em-pecas.md)).

## Erros

- Ação de formulário devolve um `Retorno`: `ok` ou `erro` com a frase para a tela, e `campo` com o nome do campo errado, que recebe o cursor.
- Erro inesperado é registrado no servidor e a tela mostra uma mensagem genérica, sem detalhe técnico.
- Nunca engolir erro em silêncio.

## Datas e telefone

- "Hoje" sempre de `motor/datas.ts`, no fuso de São Paulo.
- Telefone gravado como `+55DDDNÚMERO`; a tela mostra `(11) 98765-4321`.

## Telas

- Componente acima de ~150 linhas se divide.
- Todo botão tem estado de carregando e de erro.
- Telefone, ano, número e reais usam `EntradaComMascara`. A máscara só arruma a escrita; quem valida é o servidor.
- Tela que espera dados tem `loading.tsx` com o esqueleto da forma dela.
- Lista vazia diz por quê e oferece o próximo passo.
- Formulário avisa antes de sair com alteração não salva.
- Acessível: rótulo em todo campo, foco visível, contraste conferido pelo axe.
