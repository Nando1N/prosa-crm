---
tags: [decisao, visual, marca]
situacao: aceita
data: 2026-12-28
---

# 0014 · Identidade da marca prosa.

**Contexto.** A [0010](0010-visual-mobile-first.md) criou um visual provisório, violeta, sem logo. Em 28/12 o dono definiu a marca: símbolo do balão com três pontos, laranja, carbono e marfim, Manrope e Inter. As referências traziam dois desenhos do símbolo e duas paletas.

**Alternativas.**
- Trocar só as cores: rápido, mas o app continuaria sem marca e com cara de modelo pronto.
- Usar a imagem do logo como veio: perde nitidez e não serve para ícone nem para animação.
- **Redesenhar o logo em vetor sobre a imagem escolhida e refazer a base visual**, mantendo estrutura, textos e testes.

**Decisão.** A terceira.

- **Símbolo:** o balão aberto, escolhido pelo dono. Vetor em `public/brand`, com poucos nós e arcos exatos.
- **Cores:** laranja `#FF6A00`, carbono `#0F0F12`, marfim `#F7F4EF`. Os tons de estado foram escurecidos para passar no contraste AA.
- **Laranja é ação, nunca estado.** Por isso "Quente" passou de laranja para vermelho. Em texto pequeno no fundo claro entra um laranja mais escuro (`--destaque`).
- **Moldura carbono** nos dois temas: menu lateral, barra de cima e a entrada.
- **Menos caixas:** os números viram uma faixa só e a lista de clientes, uma lista contínua.
- **Os três pontos** são o sinal de "trabalhando", no lugar do brilho do esqueleto.

**Consequências.**
- Substitui cores, tipografia e forma da 0010. A navegação e o celular primeiro continuam valendo.
- As regras de uso ficam em [identidade visual](../../04-padroes/identidade-visual.md).
- As imagens do manual precisam ser geradas de novo.
