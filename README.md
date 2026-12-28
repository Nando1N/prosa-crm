# Prosa

**O CRM que se preenche sozinho.** Feito para consultores de proteção veicular, que vendem pelo WhatsApp e não têm tempo de preencher planilha. O consultor cola a conversa, importa o arquivo exportado do WhatsApp (`.txt` ou `.zip`) ou manda um áudio, e a IA atualiza a ficha do cliente: veículo, cidade, objeções, temperatura, próximo passo e mensagem pronta. A tela **Hoje** diz quem chamar, por quê, e abre o WhatsApp com a mensagem escrita.

**Link:** https://prosa-crm-seven.vercel.app · **Manual com imagens:** [docs/manual/manual.md](docs/manual/manual.md)

> Prosa é uma marca fictícia, criada para um teste técnico. Pessoas, telefones, conversas e veículos dos dados de exemplo são inventados.

## O que dá para fazer

**Consultor**

- **Hoje:** a fila do dia em grupos (atrasados, para hoje, esfriando, novos, sem próximo passo), com o motivo de cada cliente, a mensagem pronta e o botão do WhatsApp. Abrir o WhatsApp registra o contato no histórico.
- **Ficha do cliente:** o que se sabe, o próximo passo, o histórico completo, mudar etapa (perdido exige motivo), anotar uma ligação, editar a ficha.
- **Trazer conversa do WhatsApp:** pelo menu **Conversa** ou pela ficha. Colar, importar o `.txt` ou o `.zip` exportado (com ou sem mídia; fotos e áudios do `.zip` não saem do aparelho), ou usar a conversa de exemplo. O app separa as mensagens (formatos de Android, iPhone e WhatsApp Web), acha quem é o consultor, **sugere de qual cliente é a conversa** pelo nome ou número de quem falou (ou cadastra o cliente novo) e manda **só as mensagens novas** para a IA.
- **Áudio:** gravar no navegador (até 2 minutos) ou mandar o áudio que o cliente enviou no WhatsApp. A IA transcreve e lê. Fica guardado só o texto, nunca o arquivo.
- **Leitura da IA:** cada mudança vem com o trecho da conversa que a prova. O que é seguro entra sozinho e pode ser desfeito. O que é sensível espera um toque: etapa, telefone, motivo de perda, ou um campo que já tinha outro valor. A IA nunca fecha nem perde uma venda sozinha.
- **Clientes e Funil:** busca, filtro por etapa e colunas do funil.

**Gestor**

- **Time:** por consultor, ativos, atrasados, esfriando, fechados no mês e conversas trazidas nos últimos 7 dias, mais a lista dos clientes quentes que estão esfriando.
- **Passar cliente** de um consultor para outro, com o registro no histórico.
- **Pessoas:** criar consultor (com senha provisória) e desativar. O acesso cai na hora, mesmo com a sessão aberta.

Os acessos de teste (um gestor e um consultor) estão na página de entrega. Eles não ficam no repositório.

## Sobre a IA

- Gemini (`gemini-3.5-flash-lite`, com outro modelo de reserva quando o primeiro está ocupado), no nível gratuito, chamado **só no servidor**. A chave nunca chega ao navegador.
- **Quem decide o que entra na ficha é o código, não a IA** (`src/motor/mudancas.ts`). Ele confere se o trecho de prova existe na conversa, se o campo é permitido, se o valor faz sentido e se a ficha já tinha outro valor.
- **Sem a IA, o CRM continua funcionando.** Se ela falhar, demorar mais de 20 segundos ou a cota acabar, a conversa fica salva como **Não lida**, com o botão **Ler de novo**, e a tela diz o motivo.
- Limite de leituras por pessoa por dia, contado no banco (`IA_LIMITE_DIARIO`).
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

O número de teste da Meta recebe de qualquer celular, mas **só envia para até 5 números cadastrados**. Por isso, os dados de exemplo trazem o lead **Marcos Vieira**, que mostra a conversa com o assistente sem precisar de celular.

## Testes

| Comando | O que confere |
|---|---|
| `npm test` | 205 testes do motor: leitor do WhatsApp, `.zip`, impressão digital, Hoje, esfriando, Radar, ficha, o que a IA pode aplicar, o assistente do WhatsApp (regra antes da IA, filtro de valor e link, máscara de CPF, telefone e e-mail, histórico curto), FIPE e cotação, e os indicadores do painel com datas fixas |
| `npm run test:banco` | 56 testes contra o Supabase, com usuários temporários apagados no fim: permissões (RLS) de clientes, metas e transferência; o caminho de uma conversa, de um áudio e do Contar ao Prosa; o webhook do WhatsApp; o assistente (mensagens seguidas, isolamento entre clientes, troca de carro, IA fora do ar) e a FIPE |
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

Tudo o que foi decidido, as regras de negócio (RN-01 a RN-23), o banco, as decisões e o diário estão em [docs/](docs/000-inicio.md). O que existe de fato está no [estado atual](docs/00-central/estado-atual.md).

Feito com o [Claude Code](https://claude.com/claude-code) como coautor de todos os commits.
