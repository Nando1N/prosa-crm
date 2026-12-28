---
tags: [decisao, visual]
situacao: aceita
data: 2026-12-27
---

# 0010 · Visual novo, pensado primeiro para o celular

**Contexto.** O visual era neutro de propósito, esperando o dono. Ele pediu uma interface bonita, simples, inteligente e mobile-first. O consultor de proteção veicular trabalha no celular. Direção discutida com o ChatGPT em 27/12 e aprovada pelo dono.

**Alternativas.**
- Manter o visual neutro e só arrumar detalhes: rápido, mas parece um painel administrativo genérico.
- Biblioteca de componentes pronta (shadcn e afins): bonita, mas troca a base do CSS na véspera da entrega.
- **Identidade própria sobre o CSS atual**, com variáveis de cor e tipografia novas e componentes refeitos onde importa: mantém os testes de tela e acessibilidade que já passam.

**Decisão.** A terceira.

- **Cores:** grafite `#11131B` (fundo escuro), off-white `#F4F2F8` (fundo claro), violeta `#8B6BDA` para a ação principal, verde `#56D6A0` para sucesso, âmbar para atenção e um vermelho discreto para erro. Conferir contraste AA em cada combinação (o axe já roda nos testes); o violeta em texto sobre o claro provavelmente precisa de um tom mais escuro.
- **Tipografia:** Geist nos títulos (peso 600), Inter no texto (400 e 500), pelo `next/font`, sem custo.
- **Ícones:** Lucide.
- **Forma:** bordas de 10 a 14 px, pouca sombra, espaço generoso, poucas cores ao mesmo tempo, sem gradiente em tudo.
- **Celular:** barra de navegação embaixo, com um botão **+** no meio (print, voz, colar ou importar, cliente novo). No computador, menu lateral.
- **Sensação:** carregamento com esqueleto, retorno imediato a cada toque e animações discretas.

**Consequências.**
- Todas as telas mudam; as imagens do manual precisam ser geradas de novo.
- Os testes de tela (320, 390 e 1280 px, claro e escuro, axe) continuam sendo o critério: nenhuma tela entra com rolagem lateral ou falha grave de acessibilidade.
- A marca segue "Prosa", escrita em minúsculas com ponto final (`prosa.`), como na proposta.
