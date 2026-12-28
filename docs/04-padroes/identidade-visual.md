---
tags: [padrao, visual, marca]
status: vivo
atualizado: 2026-12-28
---

# Identidade visual

> Leia antes de mexer em tela ou CSS. O porquê está na [decisão 0014](../05-decisoes/adr/0014-identidade-da-marca.md).

## Logo

| Preciso de | Uso |
|---|---|
| Logo numa tela | `<Logo altura={38} />`, de `src/componentes/marca.tsx` |
| Só o símbolo | `<Simbolo />`, com o texto escrito ao lado |
| Arquivo | `public/brand/logo` (claro, escuro e uma cor) |
| Ícone do app e da aba | `public/brand/icons` |

- As letras usam a cor do texto em volta; o balão e o ponto final são sempre laranja.
- **Respiro:** o diâmetro de um ponto do símbolo, no mínimo, em todos os lados.
- **Tamanho mínimo:** logo com 24 px de altura, símbolo com 16 px. Abaixo de 32 px, use o `favicon.svg`, que tem os pontos maiores.
- **Nunca:** redesenhar, inclinar, esticar, trocar cores, pôr sombra, brilho ou degradê, nem escrever o nome com outra fonte.

## Cores

Toda cor é variável em `globals.css`. Nenhum componente escreve hexadecimal.

| Variável | Uso |
|---|---|
| `--acao` | Fundo da ação principal e barras de gráfico. Texto em cima: `--acao-texto` |
| `--destaque` | Laranja para texto, link e ícone. Passa no contraste |
| `--moldura` | Carbono do menu, do topo e da entrada, igual nos dois temas |
| `--fundo`, `--superficie`, `--superficie-2` | Página, cartão e área rebaixada |
| `--texto`, `--suave` | Texto principal e secundário |
| `--ok`, `--alerta`, `--perigo`, `--frio` | Estado, sempre com o texto escrito junto |

- **Laranja da marca nunca é texto no fundo claro** (contraste 2,6) nem recebe texto branco pequeno (2,9).
- **Laranja nunca é estado.** Quente é vermelho; morno, âmbar; frio, azul.

## Tipografia

Manrope 700 e 800 nos títulos e números grandes; Inter 400 a 700 no resto. Nada abaixo de 0,72 rem, e só nos rótulos da barra de baixo.

## Forma e espaço

- Cantos de 12 px nos cartões e 8 px em botões e campos.
- Sem sombra em cartão: a borda separa. Sombra só no que flutua.
- Espaços em múltiplos de 4 px. `.pagina` já separa os blocos: não some margem.
- Itens da mesma lista ficam numa lista contínua, com linhas, e não um cartão para cada um.

## Movimento

- De 100 a 250 ms, com a curva `--curva`.
- `<Pontos />` acompanha "Um instante" quando algo está sendo processado. Nunca como enfeite.
- Quem pede menos movimento no aparelho não recebe animação.

## Antes de dar uma tela por pronta

- [ ] 320, 390, 768, 1280 e 1920 px, sem rolagem lateral e sem texto cortado.
- [ ] Tema claro e escuro, axe sem falha grave.
- [ ] Foco visível pelo teclado e toque de pelo menos 44 px nas ações principais.
- [ ] Vazio, carregando e erro dizem o que fazer.
- [ ] Uma ação principal em laranja por bloco.
