# Prosa

**O CRM que se preenche sozinho.** Feito para consultores de proteção veicular, que vendem pelo WhatsApp e não têm tempo de preencher planilha.

O cliente manda mensagem no **WhatsApp oficial do Prosa**. Um assistente responde na hora: se apresenta, diz o horário de atendimento, pergunta o que falta (veículo, ano, cidade), consulta a **tabela FIPE** e passa o lead para um especialista, já com a ficha preenchida. Quem não é cliente (bolo, emprego, spam, golpe) não vira lead. Dentro do CRM, a tela **Hoje** diz quem chamar, por quê, e abre o WhatsApp com a mensagem escrita.

**Link:** https://prosa-crm-seven.vercel.app · **Manual com imagens:** [docs/manual/manual.md](docs/manual/manual.md) · **WhatsApp do Prosa:** +55 11 96335-9114

> Prosa é uma marca fictícia, criada para um teste técnico. Pessoas, telefones, conversas e veículos dos dados de exemplo são inventados.

## O que dá para fazer

**Quem escreve para o WhatsApp do Prosa**

- Mande "oi" e depois o seu veículo e a sua cidade. Em segundos o lead aparece no CRM, com marca, modelo, ano, cidade, faixa FIPE, temperatura e resumo.
- **Triagem antes de virar lead** (RN-37): pedido fora do assunto recebe uma resposta educada e não ocupa o consultor; spam, golpe e ofensa ficam sem resposta; quem pede uma pessoa, fala de batida ou reclama vai direto para o especialista.
- **FIPE de carros, motos e caminhões**; barco, avião e outros tipos recebem um "não atendemos".
- **Horário comercial** (segunda a sexta, 9h às 18h): fora dele, o assistente diz quando vem o retorno.
- **SAIR** para as mensagens automáticas na hora, e a página de [privacidade](https://prosa-crm-seven.vercel.app/privacidade) explica o que é guardado.

**Consultor**

- **Hoje:** saudação, três números do dia, o **Radar** pessoal e a fila em grupos (atrasados, para hoje, esfriando, novos, sem próximo passo), com o motivo de cada cliente, a mensagem pronta e o botão do WhatsApp.
- **Ficha do cliente** em abas: **Resumo** (o que fazer agora, mensagem pronta, **valor FIPE e proposta pronta**, o que se sabe), **Conversa** (a conversa do WhatsApp do Prosa em balões, com **Assumir a conversa** e **Responder pelo Prosa**) e **Histórico**.
- **Trazer conversa** de um WhatsApp pessoal: colar, importar o `.txt` ou o `.zip` exportado, ou mandar um **áudio**. O app sugere de qual cliente é a conversa e manda **só as mensagens novas** para a IA.
- **Contar ao Prosa:** o consultor conta como foi a ligação e a IA propõe etapa, objeções e próximo passo.
- **Leitura da IA com prova:** cada mudança traz o trecho da conversa que a justifica. Etapa, telefone e motivo de perda esperam um toque; tudo pode ser desfeito. A IA nunca fecha nem perde uma venda sozinha.
- **Clientes, Funil** (arrastar entre etapas, com Desfazer) e **Meu desempenho** com a meta do mês.
- **Pergunte ao Prosa:** um chat interno. "Meus atrasados", "como está o Roberto?", "liguei pro Roberto, ele fecha sexta" (vira leitura na ficha) ou "Cadastrar Ana Souza, Onix 2020, Santos", "o cliente mais caro", "quem tem Onix" ou o print da conversa do WhatsApp, que vira leitura na ficha. Fica no canto de toda tela: "Vamos bater uma prosa?".

**Gestor**

- **Painel:** período e consultor à escolha, seis números com a comparação com o período anterior, **Radar do time** (aviso, prova e ação), gráfico de leads e vendas, metas e previsão, desempenho do time, funil, perdas e objeções.
- **Pessoas:** criar consultor, ver o painel de cada um, passar a carteira, gerar senha nova, desativar (o acesso cai na hora).
- **Ajustes:** tabela de preços da cotação e a situação real do WhatsApp e da IA.
- **Pergunte ao Prosa:** "qual vendedor vendeu mais este mês?", "quantos quentes perdemos?", "e o Diego no mês passado?". Os números vêm do banco, calculados pelo código; a IA só ajuda a entender a pergunta quando a regra não basta, e nunca escreve número. Pergunta fora do CRM ("vai chover?") recebe recusa educada sem gastar IA, e tudo fica no histórico, com auditoria para o gestor.

Os acessos de teste (um gestor e um consultor) estão na página de entrega. Eles não ficam no repositório.

## Sobre a IA

- Gemini (`gemini-3.5-flash-lite`, com outro modelo de reserva quando o primeiro está ocupado), no nível gratuito, chamado **só no servidor**. A chave nunca chega ao navegador.
- **Quem decide o que entra na ficha é o código, não a IA** (`src/motor/mudancas.ts`). Ele confere se o trecho de prova existe na conversa, se o campo é permitido, se o valor faz sentido e se a ficha já tinha outro valor.
- **Sem a IA, o CRM continua funcionando.** Se ela falhar, demorar mais de 20 segundos ou a cota acabar, a conversa fica salva como **Não lida**, com o botão **Ler de novo**, e a tela diz o motivo.
- Limite de leituras por pessoa por dia, contado no banco (`IA_LIMITE_DIARIO`, 40 na demonstração). Quando a cota da pessoa ou a do Google acaba, toda tela avisa que **não é falha do Prosa** e o que continua funcionando (RN-31).
- Os dados de exemplo já vêm com leituras prontas, marcadas como "Leitura de exemplo".

## Como rodar

Precisa de Node 24 e de um projeto no [Supabase](https://supabase.com).

```bash
npm ci
cp .env.example .env.local      # preencha as chaves (veja os comentários no arquivo)
npx supabase link --project-ref <ref-do-projeto>
npx supabase db push            # cria tabelas, permissões e gatilhos (pede a senha do banco)
npm run semear                  # cria os acessos, 40 clientes de hoje, 60 com 90 dias de história, metas e 1 lead de exemplo do WhatsApp
npm run dev                     # http://localhost:4360
```

Sem `GEMINI_API_KEY`, tudo funciona e as conversas ficam como Não lida.

### WhatsApp oficial (opcional)

O número da empresa recebe os leads pela API oficial da Meta (Cloud API). As variáveis `WHATSAPP_*` estão comentadas no `.env.example`; o passo a passo da Meta está em [whatsapp-oficial](docs/03-tecnico/whatsapp-oficial.md). O webhook é `/api/whatsapp`: ele confere a assinatura `X-Hub-Signature-256` e responde na hora, e depois grava a mensagem, a IA lê, a FIPE é consultada e o assistente responde. Sem as variáveis, o webhook recusa tudo e o resto do CRM funciona igual.

O número de demonstração (+55 11 96335-9114) é um número real, registrado na Cloud API, e responde a qualquer celular. Os dados de exemplo também trazem o lead **Marcos Vieira**, que mostra a conversa com o assistente sem precisar de celular.

## Testes

| Comando | O que confere |
|---|---|
| `npm test` | 351 testes do motor: leitor do WhatsApp, `.zip`, impressão digital, Hoje, esfriando, Radar, ficha, o que a IA pode aplicar, o assistente do WhatsApp (triagem de assunto, spam e golpe, horário, regra antes da IA, filtro de valor e link, máscara de CPF, telefone e e-mail, histórico curto), FIPE e cotação, e os indicadores do painel com datas fixas |
| `npm run test:banco` | 61 testes contra o Supabase, com usuários temporários apagados no fim: permissões (RLS) de clientes, metas e transferência; o caminho de uma conversa, de um áudio e do Contar ao Prosa; o webhook do WhatsApp; a triagem do número novo, o SAIR, o aviso de cota, o assistente (mensagens seguidas, isolamento entre clientes, troca de carro, IA fora do ar) e a FIPE |
| `npm run e2e` | Playwright: toda tela dos dois perfis em 320, 390 e 1280 px, nos temas claro e escuro, sem rolagem lateral e sem falha grave de acessibilidade (axe), mais o `.zip` e a sugestão do cliente |
| `IA_REAL=1 npm run e2e -- leitura-real --project=claro` | O caminho inteiro com o **Gemini de verdade**: conversa colada, áudio enviado, áudio gravado no navegador e conversa trazida pelo menu |
| `IA_REAL=1 npm run e2e -- whatsapp-real --project=claro` | O WhatsApp de ponta a ponta sem celular: aviso assinado como a Meta assina, lead novo, ficha preenchida pelo Gemini de verdade, FIPE de verdade e resposta do assistente (o número é inventado, então a Meta recusa o envio e a ficha mostra por quê) |
| `npm run lint` e `npm run tipos` | ESLint e TypeScript estrito |

O CI do GitHub roda lint, tipos, testes do motor e build em todo PR.

## Como é feito

- **Next.js 16** (App Router, ações do servidor), **React 19**, **TypeScript** estrito.
- **Supabase**: Postgres com **RLS** em todas as tabelas. As permissões (RN-01 a RN-04) valem no banco, mesmo que uma tela tenha defeito. Migrações em `supabase/migrations`.
- **Regras de negócio em funções puras** (`src/motor`), testadas com Vitest. Nenhuma tela decide regra.
- **Vercel**, região São Paulo.

```text
src/motor     regras puras (WhatsApp, Hoje, esfriando, mudanças da IA, assistente, FIPE, painéis)
src/ia        pedido, validação e chamada do Gemini
src/banco     clientes do Supabase, sessão e o caminho da conversa
src/app       telas e ações do servidor
supabase      migrações (tabelas, RLS, gatilhos, cota)
docs          a documentação completa (cofre do Obsidian)
```

## Segurança

- Nenhuma chave no código. O `.env.local` fica fora do Git, e o `.env.example` só tem os nomes.
- A chave secreta do Supabase e a do Gemini só existem no servidor.
- Cabeçalhos de segurança (CSP de quadros, `nosniff`, `Referrer-Policy`), sessão renovada no `proxy.ts`, e toda ação do servidor confere quem pede.

## Documentação

Tudo o que foi decidido, as regras de negócio (RN-01 a RN-37), o banco, as decisões e o diário estão em [docs/](docs/000-inicio.md). O que existe de fato está no [estado atual](docs/00-central/estado-atual.md).

Feito com o [Claude Code](https://claude.com/claude-code) como coautor de todos os commits.
