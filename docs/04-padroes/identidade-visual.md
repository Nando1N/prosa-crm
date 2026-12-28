---
tags: [padrao, visual, marca]
status: vivo
atualizado: 2026-12-28
---

# Identidade visual

> Leia antes de mexer em tela ou CSS. O porquê está nas decisões [0014](../05-decisoes/adr/0014-identidade-da-marca.md) e [0016](../05-decisoes/adr/0016-dois-temas.md).

## Logo

| Preciso de | Uso |
|---|---|
| Logo numa tela | `<Logo altura={38} />`, de `src/componentes/marca.tsx` |
| Só o símbolo | `<Simbolo />`, com o texto escrito ao lado |
| Arquivo | `public/brand/logo` (claro, escuro e uma cor) |
| Ícone do app e da aba | `public/brand/icons` |

- As letras usam a cor do texto em volta; o balão e o ponto final são sempre laranja.
- **Respiro:** o diâmetro de um ponto do símbolo, no mínimo, em todos os lados.
- **Tamanho mínimo:** logo com 24 px de altura, símbolo com 16 px. Abaixo de 32 px, use o `favicon.svg`, sem fundo: os pontos ficam brancos ou carbono conforme o tema do navegador.
- **Nunca:** redesenhar, inclinar, esticar, trocar cores, pôr sombra, brilho ou degradê, nem escrever o nome com outra fonte.

## Tema claro e escuro

**Regra: toda tela existe nos dois temas.** Tela, componente ou estado novo só está pronto depois de visto no claro e no escuro, no celular e no computador.

- **Claro é creme.** Fundo, menu, topo, faixa, entrada, janelas e avisos são claros. Nada de branco puro nem de bloco escuro.
- **Escuro é carbono.** Nada de preto puro nem de bloco claro.
- Cor nova entra em `src/estilos/variaveis.css` com os dois valores na mesma linha: `light-dark(claro, escuro)`. Ficam iguais nos dois só o laranja da marca, o texto sobre ele e a série de vendas dos gráficos.
- Desenho em canvas lê a cor já aplicada ao elemento e repinta quando o tema muda (`observarTema`, em `src/componentes/tema.ts`).
- A pessoa escolhe em **Meu perfil**: do aparelho, claro ou escuro.

## Cores

Toda cor é variável em `src/estilos/variaveis.css`. Nenhum componente escreve hexadecimal.

| Variável | Uso |
|---|---|
| `--acao` | Fundo da ação principal e barras de gráfico. Texto em cima: `--acao-texto` |
| `--destaque` | Laranja para texto, link e ícone. Passa no contraste |
| `--moldura` | Menu, topo e entrada: creme no claro, carbono no escuro. Com `--moldura-texto`, `--moldura-suave` e `--moldura-borda` |
| `--fundo`, `--superficie`, `--superficie-2` | Página, cartão e área rebaixada |
| `--texto`, `--suave` | Texto principal e secundário |
| `--ok`, `--alerta`, `--perigo`, `--frio` | Estado, sempre com o texto escrito junto |

- **Laranja da marca nunca é texto no fundo claro** (contraste 2,6) nem recebe texto branco pequeno (2,9).
- **Laranja nunca é estado.** Quente é vermelho; morno, âmbar; frio, azul.

## Fundos

O fundo da marca é uma **grade de pontos**, os mesmos do símbolo. Nada de foto, degradê ou brilho.

| Onde | Como |
|---|---|
| Entrar | `<CampoDePontos conversa />`: balões se formam na grade, um pergunta e outro responde, e os pontos sobem perto do mouse |
| Topo das telas do menu | `<Cabecalho>` em faixa (`--faixa`): um balão se desenha uma vez, no primeiro vão livre, e para |
| Fundo da página | trama de pontos parada, quase da cor do fundo (`--trama`) |

- Ponto nunca passa por trás de texto: marque o bloco com `data-calma`.
- Tela aberta de dentro de outra (a ficha, por exemplo) não tem a faixa: ali o assunto é o cliente.

## Ícones

Lucide, sempre com o texto ao lado ou `aria-label`. Etapa e temperatura têm um desenho só no app inteiro, em `icones-do-funil.tsx`.

## Busca, filtros e escolhas

- Nada de `<select>` do navegador: use `<Escolha>`. Lista de pessoas ou clientes leva `buscar`, para digitar o nome.
- Filtro é `estilo="filtro"`: apagado mostra o assunto; aceso mostra a escolha, com um **X** para tirar.
- Todo campo de busca é `<CampoDeBusca>`. Enquanto procura, os três pontos ficam no lugar da lupa, e nada muda de lugar.
- Escolha com muitos resultados mostra quantos itens cada opção traz.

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
- Movimento contínuo só na tela de entrar, com botão para parar.
- Quem pede menos movimento no aparelho não recebe animação.

## Antes de dar uma tela por pronta

- [ ] 320, 390, 768, 1280 e 1920 px, sem rolagem lateral e sem texto cortado.
- [ ] Vista no tema claro **e** no escuro, sem pedaço do outro tema; axe sem falha grave nos dois.
- [ ] Ao rolar no computador, o menu lateral fica parado.
- [ ] Foco visível pelo teclado e toque de pelo menos 44 px nas ações principais.
- [ ] Vazio, carregando e erro dizem o que fazer.
- [ ] Uma ação principal em laranja por bloco.
