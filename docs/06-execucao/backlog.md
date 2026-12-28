---
tags: [execucao, backlog]
status: vivo
atualizado: 2026-12-28
---

# Backlog

Tarefas pequenas, cada uma vira uma issue e um PR. **P0** sem ela não há entrega; **P1** é o que surpreende; **P2** só se sobrar tempo. Marque `[x]` só quando a tarefa estiver **pronta** (no `main`, com teste passando).

A ordem segue uma regra: **publicar cedo**. O app vai para a Vercel no fim do dia 26, mesmo pequeno, e cada PR seguinte já sai publicado.

## Dia 26 · a base, publicada

- [x] **T01** (P0) App Next.js 16, TypeScript estrito, ESLint, Vitest e CI do GitHub (lint, tipos, testes, build). Registrar os comandos nas [regras](../04-padroes/regras-para-ia.md#comandos).
- [x] **T02** (P0) Migrações do [banco](../03-tecnico/banco.md) com RLS e gatilhos, e o teste de banco das RN-01 a RN-04.
- [x] **T03** (P0) `motor/whatsapp.ts` e `motor/impressao.ts`: separar mensagens dos três formatos, com as conversas de exemplo dos [testes](../04-padroes/testes.md). Não depende de nada.
- [x] **T04** (P0) `motor/datas.ts`, `motor/esfriando.ts` e `motor/hoje.ts` (RN-09 a RN-13), com testes de datas fixas.
- [x] **T05** (P0) Login, `proxy.ts`, menus por perfil, tema claro e escuro e a base visual.
- [x] **T06** (P0) Clientes: lista, ficha, cadastro e edição à mão, etapa, perdido com motivo, reabrir, linha do tempo (RN-04 a RN-07).
- [x] **T07** (P0) Script de semear: gestor, três consultores (dois sem acesso de teste) e uns 40 clientes fictícios, com conversas **já lidas**. Publicar na Vercel.

## Dia 27 · o diferencial

- [x] **T08** (P0) `src/ia`: prompt, esquema, validação com Zod, checagem de prova, cota e falhas (RN-14, RN-18 a RN-20). _Conferido com o Gemini de verdade em 27/12, com a chave do nível gratuito._
- [x] **T09** (P0) `motor/mudancas.ts`: o que entra sozinho e o que espera (RN-08, RN-12, RN-15), com um teste por linha da tabela.
- [x] **T10** (P0) Nova conversa e tela da leitura: colar, ler, confirmar, recusar e desfazer (RN-16, RN-17). _Também pelo menu, em `/conversa` (T20)._
- [x] **T11** (P0) Tela Hoje com motivo, mensagem pronta e botão do WhatsApp (RN-10, RN-21).
- [x] **T12** (P0) Painel do time do gestor (RN-23) e transferência de cliente (RN-02).
- [x] **T13** (P1) Botão de conversa de exemplo e importação do `.txt`.
- [x] **T14** (P1) Áudio: gravar até 2 minutos, ou mandar o áudio do WhatsApp, transcrever e ler (RN-22).
- [x] **T20** (P1) Trazer conversa pelo menu (`/conversa`): sugere o cliente pelo nome ou número, ou cadastra um novo.
- [x] **T21** (P1) Importar o `.zip` do WhatsApp (iPhone, ou Android com mídia), lido no navegador; conversa longa fica com as mensagens mais recentes.
- [x] **T15** (P1) Funil em colunas.
- [x] **T16** (P1) Pessoas: criar e desativar consultores (RN-03).

## Dia 28 · plano revisto à meia-noite

O PDF pede: **"Faça pouco, completo e funcionando, em vez de muito pela metade."** O WhatsApp oficial já funciona de verdade (mensagem real em 27/12, às 23h13). Então o dia 28 fecha o que impressiona em volta dele e corta o resto. Ordem:

1. **Manhã · WhatsApp completo**
   - [x] **T43** (P0) Token do usuário do sistema (longa duração), na Vercel. *Feito, e melhor que o plano: em vez de cadastrar destinatários no número de teste, o dono comprou um chip e o número real **+55 11 96335-9114** foi registrado na Cloud API. Responde a qualquer celular.*
   - [x] **T32** (P0) Caixa de conversa na ficha (entrada e saída) e **Responder pelo Prosa** na janela de 24 horas, com "lido" e "digitando".
   - [x] **T44** (P0) **Assistente responde o lead** ([0012](../05-decisoes/adr/0012-ia-responde-no-whatsapp.md)): regra antes da IA, filtro de número e link, tetos, passagem para o consultor, liga e desliga por cliente.
   - [x] **T45** (P0) **FIPE e cotação** ([0013](../05-decisoes/adr/0013-fipe-e-cotacao.md)): consulta com cache, faixa quando há várias versões, tabela de preços do gestor, proposta na ficha e na resposta do copiloto.
2. **Tarde · Painéis**
   - [x] **T34**, **T35**, **T36**, **T37**, **T39** (P0) Indicadores, metas, Painel do gestor, Meu desempenho e semente com 90 dias de história.
3. **Fim da tarde · Entregar** (até umas 20h)
   - [ ] **T41**, **T42**, **T19** (P0) Testes, manual e observações, vídeo da mensagem chegando, semear, conferência no celular e em aba anônima. Entregar. *Manual, README e observações reescritos (#84); fotos a refazer depois dos últimos PRs de tela; vídeo, semear final e T19 pendentes.*

**Cortados do dia 28** (ficam nas observações como próximos passos): T27 Fale com o Prosa, T31 foto pelo WhatsApp, T40 app instalável. *O print (T26), os campos novos (T28) e o Radar do gestor (T38) acabaram entrando.*

## Dia 28 · tarde, o que entrou além do plano

Trabalho técnico (esta sessão):

- [x] **#63** Aviso em toda tela quando a cota gratuita da IA acaba, dizendo que não é falha do Prosa (RN-31). Limite subiu para 40 leituras por pessoa.
- [x] **#74** Assistente mais humano, triagem do número novo (proteção vira lead; bolo recebe resposta educada; spam, golpe e ofensa ficam sem resposta), FIPE de carros, motos e caminhões e "não atendemos" para barco e afins (RN-37).
- [x] **#77** "Um especialista nosso vai entrar em contato", horário comercial na primeira mensagem, SAIR sempre confirmado e semear que não derruba a sessão.
- [x] **#80** Resumo da ficha do cliente inteiro e marca deduzida pelo modelo.
- [x] **#84** Manual, README e observações com o produto de hoje; conversa de exemplo com as falas atuais.

Telas (sessão de design, em paralelo):

- [x] **#61** Identidade da marca prosa. ([0014](../05-decisoes/adr/0014-identidade-da-marca.md)); **#65** máscaras, telas de erro e peças de base ([0015](../05-decisoes/adr/0015-telas-em-pecas.md)).
- [x] **#68** Painel que compara períodos, filtra por consultor e tem o Radar do time (RN-32, RN-33).
- [x] **#70** Perfil, gestão do time e tabela de preços (RN-35, RN-36); **#72** funil que arrasta, com Desfazer; **#79** entrada viva, busca rápida e filtros (RN-34).
- [x] **#86** tema claro em creme; **#89** cadastro em quatro passos; **#93** lista de clientes que filtra e pagina no banco; **#98** menu com avisos, ajuda e Pergunte (RN-39); **#102** menu que recolhe.
- [x] **#107** Ficha que se preenche no lugar, com placa, e-mail, marcadores e hora do retorno (RN-41); **#111** foto de cada pessoa e gestão de senha e acesso (RN-43); **#114** marcadores e simulador de cotação nos Ajustes.

## Dia 28 · noite, o que entrou

Trabalho técnico:

- [x] **#95** Pergunte ao Prosa, o chat interno do gestor e do consultor ([0017](../05-decisoes/adr/0017-pergunte-ao-prosa.md)).
- [x] **#97** O aviso de veículo que não atendemos não trava por um silêncio antigo.
- [x] **#101** Print pelo chat (RN-40, a T26 que tinha sido cortada), listas com filtro sem IA (RN-38), histórico, auditoria do gestor e o botão "Vamos bater uma prosa?" ([0018](../05-decisoes/adr/0018-historico-e-print-no-prosa.md)).
- [x] **#105** Prosa responde sempre, recusa o perigoso sem IA e diz o que falta na ficha; triagem que não cala; recado ao cliente que volta.
- [x] **#108** Segurança: limite de tentativas de login, CSP e HSTS, prazos de guarda e "apagar meus dados" pelo WhatsApp.
- [x] **#113** Quem escreve logo depois da passagem recebe o recado.
- [x] Dez testes ao vivo no WhatsApp ([passagem](../00-central/passagem.md#dez-testes-ao-vivo-no-whatsapp-2812-18h57-a-19h40)).
- [ ] Clientes de demonstração criados pelos fluxos da tela: 8 no banco às 20h; faltam 2 pelo chat, 3 etapas e a passagem para outros consultores.
- [ ] Fotos do manual, vídeo e T19.

## Dia 28 · Prosa 2 (plano original)

O plano está em [Prosa 2](../01-produto/prosa-2.md). Ordem por impacto; cada bloco termina com testes passando e PR no `main`, para que, se o tempo acabar, o que entrou já esteja publicado. **Regra de contingência:** se a Meta travar, seguir para o próximo bloco; nada do resto depende dela.

### Bloco 1 · Visual e navegação (manhã cedo)

- [x] **T22** (P0) Identidade nova ([0010](../05-decisoes/adr/0010-visual-mobile-first.md)): variáveis de cor, Geist e Inter pelo `next/font`, Lucide, cartões, botões, chips, esqueleto de carregamento. Contraste AA conferido pelo axe.
- [x] **T23** (P0) Barra de navegação embaixo no celular, com o **+** no meio e a folha de opções (Print, Falar, Colar ou importar, Cliente novo); menu lateral no computador. Menus do consultor e do gestor como no plano. *Feito com Trazer conversa e Cliente novo na folha; Print e Falar entram com T26 e T27.*
- [x] **T24** (P0) Hoje refeito: saudação, três números, Radar pessoal e fila por prioridade.
- [ ] **T25** (P1) Ficha refeita em abas (Resumo, Veículo, Negócio, Conversa, Histórico), com a próxima ação no topo. *Feitas Resumo, Conversa e Histórico, com Esperando sua confirmação sempre acima das abas; Veículo e Negócio entram com os campos novos da T28.*

### Bloco 2 · Alimentar sem digitar

- [x] **T26** (P0) **Print da conversa:** *feito no #101, pelo chat do Prosa (RN-40): uma imagem, o Gemini lê os balões, o cliente é achado pelo nome completo do topo do print, e "cliente novo" no comentário força o cadastro.*
- [ ] **T27** (P0) **Fale com o Prosa:** microfone global; transcrever, achar o cliente pela fala (ou propor um novo), ler. Reaproveita `transcreverComIa` e `guardarAudio`.
- [x] **T28** (P1) *Feito em parte no #107 (placa, cor, uso, e-mail, origem, observações, marcadores, hora do retorno); a IA ainda não lê placa nem e-mail da conversa.* **Campos novos** que a IA captura (grupos Cliente, Veículo, Negócio, Inteligência do plano): migração, tipos, esquema da IA, `separarMudancas` (sensíveis esperam), ficha e semente. "Não informado" ≠ "não".

### Bloco 3 · WhatsApp oficial (com o dono, assim que ele acordar)

- [x] **T29** (P0) Configurar o app na Meta, número de teste, usuário do sistema e webhook, seguindo o [passo a passo](../03-tecnico/whatsapp-oficial.md#passo-a-passo-da-configuração-dia-28-com-o-dono). Precisa do dono (conta e códigos). Nenhum cartão. *Feito em 27/12 à noite: app publicado, número de teste, webhook verificado e assinado em `messages`, segredo e token temporário na Vercel. Falta o token de longa duração (T43).*
- [x] **T30** (P0) Rota `/api/whatsapp`: desafio, assinatura, sem repetição pelo `wamid`, cliente pelo telefone ou lead novo distribuído, mensagem gravada, leitura pela IA. Migração (`origem` whatsapp, `wamid`, janela de 24 h). Testes com payloads da documentação. *Feito (RN-25) e conferido com mensagem real.*
- [ ] **T31** (P0) Áudio e foto que chegam pelo WhatsApp: baixar a mídia e transcrever ou ler. *Áudio feito junto com a T30; foto ainda entra só como "[foto]".*
- [x] **T32** (P1) Caixa de conversa na ficha e **Responder pelo Prosa** (texto livre na janela de 24 horas; "digitando" e lido). Fora da janela, avisar e oferecer o `wa.me`.
- [x] **T33** (P1) Página `/privacidade` (pedida pela Meta para o modo Live) e aviso de LGPD.

### Bloco 4 · Metas, painéis e Radar

- [x] **T34** (P0) Eventos que faltam (proposta enviada, retorno feito, primeira resposta) e funções puras dos indicadores, com testes de datas fixas ([0011](../05-decisoes/adr/0011-metas-paineis-e-radar.md)).
- [x] **T35** (P0) Tabela `metas` com RLS (gestor edita, consultor vê as dele) e a tela Metas.
- [x] **T36** (P0) Painel do gestor: números, meta do time, leads × vendas por dia, funil, motivos de perda, previsão. Gráficos simples em SVG próprio, sem biblioteca pesada.
- [x] **T37** (P0) Tela **Eu** (meu desempenho) do consultor.
- [x] **T38** (P1) **Radar Prosa** (alertas do plano), no painel do gestor e o pessoal no Hoje. *Feito pela sessão de design no #68 (RN-33).*
- [x] **T39** (P1) Semente com 60 a 90 dias de história (eventos, vendas, perdas, metas) para os gráficos fazerem sentido.

### Bloco 5 · App instalável

- [ ] **T40** (P1) PWA: manifest, ícones, instalar; **alvo de compartilhamento** no Android (imagens, áudio, texto, `.txt` e `.zip`), caindo na tela certa.

### Bloco 6 · Entregar (até umas 20h)

- [ ] **T41** (P0) Testes de tela atualizados (todas as telas novas, 320, 390 e 1280 px, claro e escuro, axe); `leitura-real` com print e voz; teste do webhook.
- [ ] **T42** (P0) *Textos prontos (#84); falta refazer as fotos no fim e o vídeo.* Manual novo com imagens (`FOTOS=1`), README, observações (WhatsApp oficial e o limite do número de teste, o que ficou fora e por quê), vídeo curto da mensagem chegando.
- [ ] **T19** (P0) Semear de novo e a lista de antes de entregar no app publicado, em aba anônima e no celular. Entregar.

## Dia 28 · conferir e entregar

- [x] **T17** (P0) Testes de tela com Playwright e axe, em 390 px e 1280 px, nos dois temas.
- [x] **T18** (P0) README com como rodar, manual curto com imagens das telas e o texto das observações da entrega. _Manual em `docs/manual/manual.md`; observações em rascunho, revisar no dia 28._
- [ ] **T19** (P0) A lista de [antes de entregar](../03-tecnico/publicacao.md#antes-de-entregar) no app publicado, numa aba anônima e no celular. Entregar pela página do teste. _Agora no fim do Bloco 6 do Prosa 2._

## Ideias para depois (P2)

- Alerta para o gestor quando um cliente quente esfria.
- "Raio-x da conversa": em que momento o cliente esfriou.
- Sugestão de resposta para cada objeção comum (preço, já tem seguro, desconfiança de associação).
