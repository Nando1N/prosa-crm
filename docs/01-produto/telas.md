---
tags: [produto, telas]
status: vivo
atualizado: 2026-12-27
---

# Telas

> As próximas telas do dia 28 ( ficha em abas, Eu, Painel, Radar, Metas) estão planejadas em [Prosa 2](prosa-2.md#telas). Esta tabela descreve o que existe hoje.

Todas funcionam de 320 px a monitor largo, com teclado, em tema claro e escuro. A situação de cada uma segue o [mapa](../000-inicio.md#situação-de-cada-coisa).

| Tela | Rota | Quem | O que faz | Histórias | Situação |
|---|---|---|---|---|---|
| Entrar | `/entrar` | todos | E-mail e senha, sobre o fundo de pontos em conversa. No computador, um exemplo fictício mostra a conversa virando ficha. Botão para parar a animação | H01 | conferido no app |
| Hoje | `/` | consultor | Saudação, três números (para cuidar hoje, quentes, fechados no mês) e o Radar com o porquê e os clientes (RN-24). Depois, a fila do dia, em grupos: atrasados, para hoje, esfriando, novos, sem próximo passo. Cada cartão: nome, temperatura, etapa, motivo, mensagem pronta e botão do WhatsApp. Botão Trazer conversa no topo | H02, H08 | conferido no app |
| Trazer conversa | `/conversa` | consultor | Colar, importar `.txt` ou `.zip` (com ou sem mídia), conversa de exemplo. Sugere o cliente pelo nome ou número de quem falou, ou cadastra um novo com esses dados | H03, H09, H11 | conferido com o Gemini de verdade (teste `leitura-real`) |
| Leitura | `/clientes/[id]/leituras/[leituraId]` | consultor | O que a IA entendeu: resumo, mensagem pronta, dúvidas, mudanças aplicadas (com Desfazer), as que esperam confirmação (Confirmar e Recusar) e as descartadas, cada uma com o trecho da conversa | H04, H05 | conferido com o Gemini de verdade |
| Clientes | `/clientes` | todos | Seis números da carteira que filtram ao toque. Busca enquanto digita, filtros por etapa, temperatura, situação e (gestor) consultor, com quantos clientes cada opção traz, e **Mais filtros** numa gaveta (cidade, modelo, cadastro, tempo sem conversa). Tabela ou cartões no computador; cartões no celular. Títulos da tabela ordenam. Cada linha abre a ficha e tem um menu de ações; marcar vários muda etapa, retorno ou (gestor) consultor de uma vez. Gestor exporta para planilha. 25, 50 ou 100 por página (RN-34) | H21 | conferido no app; e2e |
| Novo cliente | `/clientes/novo` | consultor | Quatro passos: Dados do cliente, Veículo, Relacionamento e Revisão. Só o nome é obrigatório, e **Cadastrar já** conclui de qualquer passo. O erro aparece no passo onde está o campo; voltar (também pelo navegador) não perde nada; a revisão deixa mudar cada item. Ao lado, o progresso, a ficha até agora e uma dica | H06 | conferido no app |
| Cliente | `/clientes/[id]` | todos | No topo, o cliente, os **marcadores** e a **trilha de etapas** (um toque muda). A ficha se **preenche no lugar**: Contato, Veículo e O que se sabe, cada parte com o seu Salvar. Ao lado, Próximo contato (dia e hora, com atalhos), **O que falta saber** e, para o gestor, o consultor (RN-41). Esperando sua confirmação (Confirmar e Recusar) sempre no topo; depois, abas **Resumo** (Agora, mensagem pronta, **Valor FIPE e cotação** com a Proposta pronta e Consultar de novo, O que se sabe), **Conversa** e **Histórico**. A aba fica no endereço (`#conversa`) e troca com as setas; cliente sem conversa ou com WhatsApp abre em Conversa. Na Conversa, **O que aconteceu?** reúne contar, trazer conversa e áudio, um por vez. Ali também: **WhatsApp do Prosa** (quando o cliente escreveu no número oficial: as mensagens em balões, com Assistente, enviada, entregue e lida; quem atende, com Assumir a conversa ou Ligar o assistente; Responder pelo Prosa dentro das 24 horas; atualiza sozinho), Trazer conversa do WhatsApp (colar, `.txt`, `.zip`, conversa de exemplo, quem é o consultor), Áudio (gravar até 2 minutos ou mandar o áudio do WhatsApp, e dizer quem fala), histórico com Ler de novo, etapa, **Contar ao Prosa** (o consultor conta como foi e a leitura propõe etapa, objeções e próximo passo, RN-29) e edição | H05, H06, H07, H10 | conferido no app; áudio conferido com o Gemini de verdade |
| Funil | `/funil` | todos | Busca por nome ou veículo e (gestor) filtro de consultor. Colunas por etapa, com arrastar (o cartão segue o mouse ou o dedo, a vaga se abre onde ele vai cair e ele se encaixa) ou o botão Mover, Desfazer e confirmação para fechar ou perder. No celular, uma etapa por vez. Fechados e perdidos dos últimos 30 dias; coluna comprida mostra 20 e leva à lista | H12 | conferido no app; e2e |
| Painel | `/time` | gestor | Filtros de período (com datas livres) e de consultor, valendo para tudo; seis números com a diferença para o período anterior (RN-32); **Radar Prosa** com motivo, prova e ação (RN-33); gráfico de leads e vendas, com mouse, toque, teclado e tabela; metas do mês e previsão; desempenho do time em ordem de resultado; funil, perdas e objeções; quentes esfriando. É a página inicial do gestor | H20, H22 | conferido no app; e2e |
| Meu desempenho | `/desempenho` | consultor | Os mesmos filtros, números, gráfico e resumo, só com os clientes dele (RLS), e a meta dele do mês | — | conferido no app; e2e |
| Política de privacidade | `/privacidade` | todos, sem login | O que o Prosa guarda, para quê, com quem divide (Supabase, Vercel, Gemini, Meta) e como pedir para apagar. A Meta pede esta página | — | conferido no app |
| Pessoas | `/pessoas` | gestor | Quem tem acesso, com clientes ativos; criar consultor (senha provisória mostrada uma vez, com Copiar acesso) | H23 | conferido no app; e2e |
| Pessoa | `/pessoas/[id]` | gestor | O painel daquela pessoa (mesmos filtros), dados, passar a carteira, gerar senha nova, desativar e reativar (RN-35) | H22, H23 | conferido no app; e2e |
| Meu perfil | `/perfil` | todos | Nome, WhatsApp, tema (do aparelho, claro, escuro), senha e Sair (RN-35). Abre pelas iniciais | — | conferido no app; e2e |
| Ajustes | `/ajustes` | gestor | Tabela de preços da cotação e situação do WhatsApp e da IA (RN-36) | — | conferido no app; e2e |
| Pergunte ao Prosa | `/pergunte` | todos | Chat interno: perguntas de número (o gestor sobre o time, o consultor sobre a carteira), como está um cliente, contar o que aconteceu (vira leitura) e cadastrar cliente novo, listas com filtro ("o cliente mais caro", "quentes de Santos") e print da conversa (consultor, RN-40). Abre com o histórico; ideias de pergunta; respostas com links para as fichas (RN-38) | — | conferido no app (gestor e consultor, com o Gemini real) |
| Auditoria do Prosa | `/pergunte/auditoria` | gestor | As últimas 100 conversas do time com o Prosa: quem, quando, pergunta, resposta, se usou a IA e se mudou dados (RN-38) | — | conferido no app |
| Botão "Vamos bater uma prosa?" | toda tela do sistema | todos | Fixo no canto de baixo, acima da barra do celular (só o ícone abaixo de 480 px); abre o chat do Prosa num painel, com o histórico (RN-38) | — | conferido no app em 360 e 1280 px |
| Só para o gestor | `/sem-acesso` | consultor | Explica por que a tela não abriu | — | conferido no app; e2e |

**Aviso de cota (RN-31):** em toda tela logada, quando a cota gratuita da IA acaba, um recado âmbar no topo diz que não é falha do Prosa, o que segue funcionando e quando volta. Conferido no app em 320, 390 e 1280 px.

## Navegação

- **Avisos:** o sino, em todas as telas, conta quem tem contato para hoje ou atrasado, e cada aviso abre a lista filtrada (RN-39). Ao lado de Hoje, quantos clientes há para cuidar.
- **Conta:** o nome (no celular, as iniciais) abre Meu perfil, a troca de tema, a Ajuda e Sair.
- **Ajuda:** o manual, as palavras do Prosa e, no computador, os atalhos: Ctrl+K busca, Alt+N cadastra, Alt+1 em diante abre as telas do menu e Ctrl+/ abre a própria ajuda.
- **Busca rápida:** em todas as telas, pelo menu, pela lupa no celular ou com **Ctrl+K**. Escreve o nome, o telefone ou o veículo e abre a ficha; também leva às outras telas. Usa a mesma regra da lista (RN-34) e só mostra o que a pessoa pode ver.
- **Consultor:** Hoje, Clientes, **+**, Funil, Pergunte e Desempenho. O **+** abre uma folha com Trazer conversa e Cliente novo. A conversa também entra pela ficha do cliente.
- **Gestor:** Painel, Clientes (com filtro por consultor), Funil, Pergunte, Pessoas e Ajustes.
- **No celular**, a barra fica embaixo, com até cinco lugares e o **+** redondo no meio (Desempenho, do consultor, e Ajustes, do gestor, ficam no menu da conta); no topo, a marca, a lupa, o sino e as iniciais de quem entrou (abrem a conta). Sem rolagem lateral em 320 px.
- **No computador** (a partir de 960 px), menu lateral com a marca, o botão **+ Novo**, os itens e, no pé, os Avisos, a Ajuda e a conta. Dois botões no alto mudam o jeito dele: **recolher** (ficam só os ícones, com o nome ao passar o mouse; Ctrl+B) e **soltar** (abre com o mouse em cima, por cima da página, e fecha quando ele sai). A borda se arrasta para mudar a largura, de 224 a 360 px, com 248 de padrão; dois toques voltam ao padrão. O aparelho lembra a escolha.
- **Largura:** toda tela ocupa a mesma largura (até 88rem) com as mesmas margens. Tela com um assunto só usa a coluna de apoio ao lado (`.com-lado`), nunca uma página mais estreita.
- **Visual** ([0014](../05-decisoes/adr/0014-identidade-da-marca.md)): laranja, carbono e marfim; Manrope nos títulos e Inter no texto; ícones Lucide. Regras em [identidade visual](../04-padroes/identidade-visual.md).
