---
tags: [regras, ia, fundamental]
status: vivo
atualizado: 2026-12-25
---

# Leitura da IA

Como uma conversa vira mudanças na ficha. O contrato técnico (modelo, formato da resposta, validação) está na [nota da IA](../03-tecnico/ia.md).

```mermaid
flowchart LR
  A[Conversa colada, .txt ou áudio] --> B[Separar mensagens]
  B --> C{Mensagens novas?}
  C -- não --> Z[Avisa: nada novo]
  C -- sim --> D{Dentro do limite do dia?}
  D -- não --> Y[Salva a conversa sem ler]
  D -- sim --> E[IA lê]
  E --> F[Validar resposta]
  F --> G{Tem prova e é seguro?}
  G -- sim --> H[Aplica e mostra]
  G -- sensível ou conflito --> I[Espera confirmação]
  G -- sem prova --> J[Descarta]
```

## RN-14 · Toda mudança da IA traz a prova

- **Regra:** cada mudança sugerida tem um trecho literal da conversa que a justifica. O servidor confere que o trecho existe na conversa.
- **Por quê:** é o que impede a IA de inventar, e o que faz o consultor confiar.
- **Comportamento:** mudança sem trecho, ou com trecho que não aparece na conversa, é descartada e aparece como "Descartada: sem prova na conversa".
- **Aceite:** teste com uma resposta da IA forjada com trecho inexistente: a mudança não é aplicada.

## RN-15 · O que entra sozinho e o que espera confirmação

| Entra sozinho (se tiver prova e não houver conflito) | Espera confirmação |
|---|---|
| Resumo da conversa | Nome, quando já existe outro |
| Objeções e interesses | Telefone |
| Temperatura (respeitando RN-12) | Veículo, quando já existe outro |
| Próximo passo e data (respeitando RN-20) | Qualquer mudança de etapa |
| Mensagem pronta | Fechado, perdido, reabrir (RN-08) |
| Veículo, cidade e nome, quando vazios | Motivo de perda |

- **Conflito** é quando o campo já tem valor diferente. Na dúvida, espera confirmação.
- **Objeções e interesses se somam:** a IA vê só as mensagens novas, então o que ela traz entra junto com o que a ficha já tinha, sem repetir. Se não há nada novo, a sugestão é descartada ("a ficha já estava assim").
- **Etapa perdido e motivo** são confirmados juntos (RN-06). Sem motivo na mesma leitura, a tela pede para usar Mudar etapa.
- **Por quê:** o que é seguro poupa o trabalho; o que mexe com dinheiro ou com a identidade do cliente passa pelo consultor.
- **Aceite:** teste da função que separa as mudanças, com um caso de cada linha da tabela.

## RN-16 · Toda mudança pode ser desfeita e fica no histórico

- **Regra:** cada mudança aplicada guarda o valor anterior. **Desfazer** volta o valor anterior, se o campo não mudou de novo depois.
- **Comportamento:** se o campo mudou depois, desfazer avisa "Este campo já mudou depois. Edite a ficha".
- **Etapa não se desfaz por aqui:** volta-se pela caixa Mudar etapa, para o histórico ficar certo. Campo obrigatório sem valor anterior (temperatura, nome) também não volta para vazio.
- **Histórico:** registra quem sugeriu (IA ou pessoa), quem confirmou ou desfez, e quando.

## RN-17 · A mesma mensagem nunca é lida duas vezes

- **Regra:** cada mensagem tem uma impressão digital (cliente, data e hora, autor, texto). Colar a mesma conversa de novo só manda para a IA as mensagens novas.
- **Detalhes:** a hora conta até o minuto, porque o iPhone exporta com segundos e o WhatsApp Web não; o texto ignora espaços repetidos e maiúsculas; dois "ok" iguais no mesmo minuto são duas mensagens (entra a ordem da repetição). Código: `src/motor/impressao.ts`.
- **Por quê:** o consultor vai colar a conversa inteira toda vez; isso não pode gastar a cota nem duplicar o histórico.
- **Aceite:** colar duas vezes a mesma conversa: a segunda diz "Nada novo nesta conversa" e não chama a IA.

## RN-18 · Limite diário de leituras por usuário

- **Regra:** cada usuário tem até `IA_LIMITE_DIARIO` leituras por dia (padrão 15; em produção, 40), contadas no banco.
- **Por quê:** a chave gratuita tem cota baixa, e o link é público.
- **Comportamento:** a tela mostra quantas restam. No limite, a conversa é salva sem leitura (RN-19).

## RN-31 · Aviso de cota da IA

- **Regra:** quando a cota gratuita da IA acaba, um aviso aparece no topo de toda tela, dizendo que **não é falha do Prosa**, o que continua funcionando e quando volta. São duas cotas:
  - **a da pessoa** (RN-18): leituras do dia iguais ao limite. Volta à meia-noite de Brasília;
  - **a do Google**: a última leitura que falhou com 429 ("A cota gratuita da IA acabou por agora.") é mais nova que a última leitura boa, de qualquer pessoa, e tem até 60 minutos. Some sozinho na primeira leitura boa.
- **Por quê:** quem avalia ou usa o Prosa pode gastar a cota gratuita. Sem o aviso, a conversa Não lida parece defeito.
- **Como:** `situacao_da_ia()` no banco devolve só a contagem da pessoa e dois horários, sem dado de cliente; a decisão fica em `src/motor/cota.ts`; o aviso é `src/componentes/aviso-da-cota.tsx`, no layout. Se a consulta falhar, o aviso não aparece e a tela abre normal.
- **Aceite:** testes em `src/motor/cota.test.ts` e em `permissoes.banco.test.ts`; conferido no app com a cota de um consultor de demonstração em 40, em 320, 390 e 1280 px.

## RN-19 · Sem IA, o CRM continua funcionando

- **Regra:** se a IA falhar, demorar mais de 20 segundos, estourar a cota ou devolver algo inválido, a conversa é salva no histórico como **Não lida**, com o botão **Ler de novo**.
- **Por quê:** a venda não pode parar por causa de um serviço de fora.
- **Aceite:** com a chave da IA vazia, o app inteiro funciona, e colar conversa salva sem ler.

## RN-20 · Datas como "sexta" viram data de verdade, com conferência

- **Regra:** a IA recebe a data da última mensagem e devolve datas no formato `AAAA-MM-DD`. O servidor aceita só datas entre hoje e 60 dias à frente.
- **Comportamento:** data fora disso, ou no passado, vira sugestão pendente.

## RN-22 · O áudio vira texto e o arquivo não é guardado

- **Regra:** áudio de até 2 minutos, gravado no navegador, vai para a IA, que devolve a transcrição e a leitura. Fica guardada só a transcrição.
- **Por quê:** áudio ocupa espaço e é dado sensível; o texto basta.
- **Aceite:** depois da leitura, não há arquivo de áudio no banco nem no armazenamento.
- **Como é:** a IA primeiro transcreve; a transcrição vira uma mensagem (de quem fala: o consultor contando como foi, ou o cliente) e segue a mesma leitura da conversa colada, com a regra do trecho (RN-14). Transcrever e ler contam **duas** leituras do dia. Se a IA falhar, nada é salvo e a cota volta: o áudio não pode ficar Não lido, porque não é guardado.
- **Situação:** pronto; testado no banco (`leitura.banco.test.ts`) e com o Gemini de verdade, gravando no navegador e mandando arquivo (`e2e/leitura-real.spec.ts`).

## RN-25 · A mensagem que chega pelo WhatsApp oficial vira conversa lida

- **Regra:** a mensagem que um cliente manda para o número oficial do Prosa entra sozinha: vira conversa (origem `whatsapp`), a IA lê com as mesmas regras (RN-14 a RN-20) e a ficha se atualiza.
- **Quem é o cliente:** primeiro pelo número do WhatsApp (`whatsapp_id`); depois pelo telefone da ficha. No Brasil, contas antigas vêm sem o 9 do celular, e o 9 volta para casar. Número desconhecido vira **lead novo**, com o nome do perfil do WhatsApp, para **quem está usando o sistema**: entre os consultores ativos que **já entraram no Prosa alguma vez**, o de **menos clientes abertos** (no empate, pelo nome). Não há prazo: quem tem acesso em uso continua recebendo. Se nenhum consultor entrou ainda, vale entre todos os ativos. Sem consultor ativo, vai para o gestor.
- **Sem repetição:** a Meta reenvia o mesmo aviso por até 7 dias; cada `wamid` entra uma vez só, e a repetida não gasta leitura.
- **Só o número do Prosa:** mensagem para outro número é ignorada. Aviso sem a assinatura certa (`X-Hub-Signature-256`, com o segredo do app) é recusado.
- **Cota:** a leitura conta na cota do consultor dono do cliente (RN-18). Áudio: transcrever e ler gastam duas; se o áudio não baixa ou não transcreve, a leitura volta e o histórico mostra "áudio que não foi transcrito".
- **Janela:** cada mensagem do cliente abre 24 horas para responder com texto livre (`whatsapp_janela_ate`).
- **Código:** `src/motor/whatsapp-oficial.ts` (puro), `src/banco/whatsapp.ts` e `src/app/api/whatsapp/route.ts`.
- **Situação:** pronto no código; testado em `whatsapp-oficial.test.ts` (12) e `whatsapp.banco.test.ts` (6, contra o Supabase). Mensagem real conferida em 27/12, às 23h13, de um número que não estava cadastrado.

## RN-37 · Triagem do número novo, antes de virar lead

- **Regra:** a mensagem de um número que nunca falou com o Prosa passa pela triagem. Só assunto de proteção veicular vira lead.
  - **proteção** (carro, moto, caminhão, cotação, preço, falar com uma pessoa, já é associado): vira lead, e o que a pessoa disse na triagem entra na conversa;
  - **cumprimento** (oi, só emoji, só um ano): a apresentação do Prosa uma vez, pedindo veículo e cidade; espera a próxima mensagem;
  - **outro assunto** (bolo de 2 kg, vaga de emprego, fornecedor, carta de baralho): a primeira resposta explica o Prosa; as seguintes são curtas ("Esse também não é com a gente…"). Sem cadastro. Gente de verdade nunca fica sem resposta: o teto é de 5 respostas em 24 horas, só para segurar robô e enxurrada, e a conta zera depois de 24 horas sem mensagem;
  - **veículo que não atendemos** (barco, jet ski, bicicleta, avião, seguro de vida ou de casa): avisa que a proteção é só para carros, motos e caminhões; sem cadastro. A explicação sai uma vez, mesmo depois de outra recusa (o bolo e depois a lancha); se insistir, a resposta curta;
  - **spam, golpe e ofensa**: nenhuma resposta, nunca (responder confirma que o número existe). Golpe inclui pedir código, senha, Pix, dados de outros clientes e tentar mudar as regras do assistente sem citar veículo;
  - **apagar meus dados** (ou "LGPD"): apaga o cliente e o contato na hora e confirma;
  - **SAIR**: confirma uma vez e para. Se a pessoa escrever de novo, ela está chamando: a conversa recomeça com a apresentação (ou vira lead, se falar do veículo).
- **Gasta pouco:** a regra decide primeiro, de graça; a IA só entra quando a regra não sabe, até 3 vezes por número, com uma resposta de uma palavra. Sem IA, a triagem se apresenta e, se a pessoa insistir, cadastra (cliente não se perde). No máximo 2 respostas por número antes de virar lead.
- **Onde fica:** tabela `contatos_whatsapp` (só o servidor grava; o gestor lê). Áudio e mídia de número novo viram lead direto.
- **Conferido com:** 296 mensagens difíceis geradas pelo ChatGPT (gírias, golpes, injeção de instrução, spam, outros idiomas). A regra acerta ou decide com segurança a maioria; as ambíguas viram apresentação, nunca cadastro indevido.
- **Código:** `src/motor/triagem.ts` (puro, `triagem.test.ts`), `src/ia/triar.ts`, `src/banco/whatsapp.ts` (`triar`), testado também em `envio.banco.test.ts`.

## RN-26 · O assistente responde o primeiro atendimento, com travas

- **Regra:** quando o cliente escreve no número oficial e o atendimento dele está com o **assistente**, o Prosa responde sozinho, depois da leitura (a ficha já tem o que a mensagem trouxe). Decisão [0012](../05-decisoes/adr/0012-ia-responde-no-whatsapp.md).
- **Regra antes da IA:** cumprimento sozinho é respondido pela regra, perguntando só o que falta para cotar (modelo, ano, cidade). Pedir uma pessoa, reclamar ou falar de batida, roubo ou sinistro **passa para o consultor** na hora, sem IA.
- **A IA só conversa:** pergunta o que falta e confirma o que entendeu. O código barra a resposta que tiver valor em dinheiro, percentual, link ou promessa (desconto, garantia, brinde); no lugar, sai "já passei para o consultor" e o atendimento passa para ele.
- **Passa a vez:** com modelo, ano e cidade na ficha ("Pronto para cotar"), quando a IA pede, ou quando o consultor responde pela ficha. Cada passagem fica no histórico (evento `atendimento`) com o motivo.
- **Tetos:** só dentro da janela de 24 horas; até **5 respostas automáticas por cliente em 24 horas**; uma por mensagem. O consultor desliga o assistente por cliente (Assumir a conversa) e liga de novo; a equipe toda para com `ASSISTENTE_WHATSAPP=desligado`.
- **Transparente e humano:** a primeira resposta se apresenta com a saudação da hora (bom dia, boa tarde, boa noite, de Brasília) e o primeiro nome do cliente, se o perfil do WhatsApp tiver um nome de pessoa. Explica quem fala e como funciona, porque quem escreve não conhece o Prosa: "Aqui é o assistente virtual do Prosa… eu anoto os dados do seu veículo, e um especialista da nossa equipe prepara a sua cotação". Diz o horário (🕘 segunda a sexta, das 9h às 18h) e, no fim, o aviso de privacidade e "responda SAIR" (LGPD). Para o cliente, quem cota é sempre "um especialista da nossa equipe", nunca um nome que ele não conhece. No Prosa, cada resposta automática aparece como **Assistente**.
- **Horário de atendimento:** segunda a sexta, das 9h às 18h (Brasília). O assistente responde a qualquer hora; fora do horário, a passagem diz quando vem o retorno ("amanhã a partir das 9h", "segunda-feira a partir das 9h").
- **Jeito de escrever:** português correto, frases curtas, quebra de linha entre ideias, lista com "•" quando pede mais de uma coisa, no máximo um emoji. Nunca supõe o gênero do cliente ("agradeço", e não "obrigado/obrigada"). A passagem resume em linhas: veículo com emoji do tipo (🚗, 🏍️, 🚚), cidade, faixa da FIPE e "Um especialista nosso vai entrar em contato com você o mais rápido possível".
- **Cliente que volta:** com o especialista atendendo (depois da passagem), quem escreve de novo recebe um recado: "Recebi a sua mensagem e já avisei o especialista que está cuidando de você", com o horário de volta se for fora do expediente. A mensagem entra na mesma conversa da ficha, nunca abre outra. Uma vez a cada 6 horas, e nunca se alguém da equipe escreveu para ele na última meia hora (mensagem automática, como a da passagem, não conta).
- **SAIR:** "sair", "pare", "não quero mais receber" e variações param as mensagens: o assistente confirma uma vez, mesmo com o consultor atendendo, e o atendimento passa para o consultor.
- **Batida, roubo ou acidente:** passa para o consultor e lembra 192 (SAMU) e 193 (Bombeiros).
- **Cota e falhas:** a IA gasta uma leitura do consultor (RN-18). Sem IA ou sem cota, o lead não fica sem resposta: a regra pergunta o que falta para cotar ou, com a ficha completa, faz a passagem com a FIPE (RN-19). Se a Meta recusa (por exemplo, o número de teste só envia para 5 números cadastrados), a resposta fica na ficha marcada como não entregue, com o motivo.
- **Entende a conversa:** o assistente conversa com o que o cliente disse **por último**, mesmo o que ainda espera a confirmação do consultor. Se a ficha diz Corolla e o cliente acaba de falar de um Onix 2019, a resposta é sobre o Onix (com a FIPE do Onix); a ficha só muda quando o consultor confirma (RN-15).
- **Várias mensagens seguidas:** só a mais nova recebe resposta, que já considera as anteriores. Nunca manda a mesma resposta duas vezes seguidas.
- **Ficha completa:** preço, dado do carro ou recado recebem a passagem com a FIPE, sem IA. Pergunta sobre cobertura, pagamento ou como funciona vai para a IA, que responde em termos gerais, e o código acrescenta a FIPE.
- **Privacidade e isolamento:** a IA só recebe as mensagens **deste** cliente (busca por `cliente_id`), as últimas 8, cada uma cortada em 280 letras, e o primeiro nome. CPF, CNPJ, cartão, telefone, e-mail e placa viram marcadores (`[cpf]`, `[telefone]`) antes de sair do servidor.
- **Gasta pouco:** cumprimento sozinho não passa pela leitura nem pela IA; a regra responde. A IA só entra quando a regra não sabe responder.
- **Código:** `src/motor/assistente.ts` (puro), `src/ia/responder.ts`, `src/banco/envio.ts`.
- **Situação:** pronto no código; testado em `assistente.test.ts` (33), `responder.test.ts` (3) e `envio.banco.test.ts` (16, contra o Supabase, com a Meta trocada); de ponta a ponta, com o Gemini e a FIPE de verdade, em `e2e/whatsapp-real.spec.ts`.

## RN-27 · O consultor responde pelo Prosa

- **Regra:** na ficha, aba Conversa, o bloco **WhatsApp do Prosa** mostra as mensagens do número oficial (cliente, consultor e assistente) e o campo **Responder pelo Prosa**, que envia pelo número oficial.
- **Janela:** só até 24 horas depois da última mensagem do cliente (regra da Meta). Depois disso, o campo some e a tela indica o botão do WhatsApp do topo, que abre o celular do consultor.
- **Quem pode:** quem vê o cliente (RN-01, conferido com o banco de quem pede). A gravação e o envio usam o servidor, porque o token da Meta nunca vai ao navegador.
- **Entregue e lida:** a Meta avisa pelo webhook; cada mensagem que saiu mostra enviada, entregue, lida ou não entregue.
- **Sem recarregar:** a ficha busca de novo a cada 6 segundos com a aba visível.
- **Código:** `src/banco/envio.ts` (`responderComoConsultor`, o único `fetch` de envio), `src/app/(sistema)/clientes/whatsapp-acoes.ts`, `src/componentes/conversa-whatsapp.tsx`.
- **Situação:** pronto no código; testado em `envio.banco.test.ts`.

## RN-28 · Valor FIPE e cotação pela tabela da associação

- **Regra:** quando a ficha tem o modelo e o ano do carro, o Prosa consulta a tabela FIPE sozinho (na mensagem que chega pelo WhatsApp, antes de o assistente responder) e mostra na aba Resumo: a faixa de valor, a referência (mês da FIPE) e quantas versões existem. Decisão [0013](../05-decisoes/adr/0013-fipe-e-cotacao.md).
- **Como acha o carro:** a marca pelo nome (com apelidos, como VW e GM) ou, se o cliente só disse o carro, pelo modelo (Onix → Chevrolet). As versões são as daquele ano que batem com o que foi dito; "Corolla" não traz o "Corolla Cross". Com várias versões, vale a faixa do menor ao maior valor.
- **Cotação:** a mensalidade e a adesão vêm da **tabela de preços da associação** (`tabela_precos`), pela faixa do valor FIPE. A tabela do banco é de exemplo, fictícia; o gestor troca pela da associação. A ficha mostra a **Proposta pronta** para mandar.
- **Número nunca da IA:** o valor FIPE e a mensalidade são do código. Quando o assistente passa para o consultor com a ficha completa, ele diz a faixa da FIPE com a referência, sem chamar a IA.
- **Limites:** API pública e gratuita (`fipe.parallelum.com.br`, 1.000 consultas por dia, sem chave); cada resposta fica 7 dias em cache (`fipe_consultas`). Só consulta de novo se o carro mudar, ou no botão **Consultar de novo**. Se a FIPE não responde ou não tem o carro, a ficha diz por quê e não mostra valor.
- **Código:** `src/motor/fipe.ts` (puro), `src/banco/fipe.ts`, `src/componentes/cartao-fipe.tsx`.
- **Situação:** pronto; testado em `fipe.test.ts` (10) e `fipe.banco.test.ts` (4, com respostas no formato real da API); conferido no app com a FIPE de verdade (Corolla 2022: 6 versões, R$ 109.476 a R$ 129.077, dezembro de 2026).

## RN-29 · Contar ao Prosa

- **Regra:** na ficha, o cartão **Contar ao Prosa** (antes, Anotar) recebe o relato do consultor com as palavras dele: "liguei, achou a adesão cara, vai ver com a esposa e me responde quarta". O relato vira uma mensagem do consultor e passa pela **mesma leitura** de qualquer conversa: o Prosa propõe a etapa, a temperatura, as objeções, o próximo passo e a data, cada um com o trecho do relato que prova (RN-14). O que é sensível espera confirmação (RN-15), e tudo tem Desfazer.
- **Para quê:** depois que o consultor assume o atendimento, a ficha continua certa sem ele preencher campo por campo. O áudio "Eu, contando como foi" faz o mesmo falando.
- **Sem IA:** o relato fica no histórico como Não lida, com Ler de novo (RN-19), e não gasta cota.
- **Limites:** até 2.000 letras; gasta uma leitura do dia (RN-18).
- **Código:** `guardarRelato` em `src/banco/leitura.ts`, `contarAoProsa` em `src/app/(sistema)/clientes/leitura-acoes.ts`; regra 10 das instruções em `src/ia/pedido.ts`.
- **Situação:** pronto; testado em `leitura.banco.test.ts` (3 novos) e conferido no app com o Gemini de verdade: o relato de uma ligação virou objeção, temperatura, próximo passo e a data certa da quarta-feira, cada um com o trecho.

## RN-38 · Pergunte ao Prosa

O chat interno (`/pergunte`), para o gestor e o consultor ([decisão 0017](../05-decisoes/adr/0017-pergunte-ao-prosa.md)).

- **Perguntas de número:** vendas, quem vendeu mais, leads, propostas, perdidos (com os motivos), quentes e frios perdidos, conversão, meta, previsão, tempo de resposta, objeções, atrasados, esfriando e carteira, no período dito ("hoje", "semana", "30 dias", "mês passado", "90 dias"; sem nada, o mês). O gestor pode citar um consultor ("e o Diego?").
- **Quem calcula é o código**, com os cálculos do painel (RN-30) e o banco de quem pergunta: o consultor vê só os clientes dele, e o ranking é só do gestor.
- **Cliente citado** pelo nome inteiro, pelo primeiro nome (quando só um cliente o tem) ou pelo veículo da ficha. Pergunta ("como está o Roberto?") mostra etapa, temperatura, resumo e próximo passo. Relato ("liguei pro Roberto, ele fecha sexta") vira a leitura do Contar ao Prosa (RN-29): o sensível espera a confirmação (RN-15). Dois clientes com o mesmo nome: o Prosa pergunta qual.
- **Cadastrar:** "Cadastrar Ana Souza, Onix 2020, Santos" cria o cliente para quem pede e, com mais que o nome, a leitura preenche o resto da ficha.
- **IA só quando a regra não entende:** ela escolhe a pergunta de uma lista fechada e o período, sem nenhum dado do banco no pedido; nunca escreve número. Conta 1 leitura do dia (RN-18) e a tela avisa. Sem IA ou sem cota, o Prosa mostra a ajuda com exemplos.
- **Listas de clientes com filtro, sem IA:** "o cliente mais caro" (pela FIPE consultada; quem não tem FIPE fica de fora e a resposta diz quantos), "os mais baratos", "clientes de Santos", "quem tem Onix", "carros 2020", "quais clientes quentes", "quantos frios", "quem acha caro", "parados há mais tempo", "os mais recentes". Sem etapa dita, só quem está em negociação. Até 5 nomes, com link para a ficha. Cidade e veículo valem quando existem na carteira de quem pergunta.
- **Mais filtros e atalhos sem IA (#125):** "quem está sem valor FIPE" lista quem ainda não tem a consulta; "qual meu cliente mais caro" devolve um só; "por que perdi a Larissa Monteiro?" responde sobre a cliente, com o motivo da perda, e não com as perdas do mês; "anota/registra/atualiza na ficha do Fulano: …" vira relato (leitura), não resumo. O consultor que pede "os clientes do Diego" ou "as vendas da Bianca" recebe a recusa fixa de carteira alheia; marca, modelo e lugar depois de "clientes do/da" não contam como colega. Filtro por tipo de veículo (moto, caminhão) **não existe**: a ficha não guarda o tipo.
- **Ranking só com verbo de venda** ("quem vendeu mais", "qual consultor fechou mais"): "quem é o cliente mais caro" não é ranking.
- **Fora do CRM, sem IA:** clima, piada, receita, futebol, política, programação, conta, tradução e texto sem sentido recebem uma recusa educada com exemplos, sem gastar a cota.
- **Histórico e auditoria:** cada pergunta e cada resposta ficam em `conversas_do_prosa`, com quem perguntou, se usou a IA e se mudou dados. O chat abre de onde parou. Cada um vê só as suas; o gestor vê as de todos em `/pergunte/auditoria`. Ninguém edita nem apaga pelo app.
- **Em toda tela:** o botão "Vamos bater uma prosa?", no canto de baixo, abre o mesmo chat num painel.

Testes: `src/motor/pergunta.test.ts`, `src/motor/busca-na-carteira.test.ts`.

## RN-40 · Print da conversa no chat

O consultor manda até 4 prints da conversa do WhatsApp no chat do Prosa (PNG, JPG ou WebP, até 4 MB no total; o navegador reduz os grandes antes de mandar).

- **A IA transcreve os balões** (lado, hora e texto) e o nome do topo; o código monta a conversa no formato do WhatsApp exportado e ela segue para a mesma leitura do Trazer conversa (RN-07, RN-15). Conta 1 leitura para transcrever e 1 para ler.
- **De quem é:** o nome escrito junto vale mais que o topo do print. Sem cliente com esse nome, o Prosa cadastra (só o consultor). Dois clientes com o mesmo nome: pede o nome inteiro.
- **Na ficha**, a conversa aparece com a origem "Print da conversa", e dá para ler de novo.
- **As imagens não ficam guardadas**: só passam pela memória do servidor.

Testes: `src/motor/print.test.ts`.

