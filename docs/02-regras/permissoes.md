---
tags: [regras, permissoes, seguranca]
status: vivo
atualizado: 2026-12-25
---

# Permissões

Quem vê e quem muda o quê. Tudo aqui é garantido **no banco** (RLS), além do servidor. Veja [segurança](../03-tecnico/seguranca.md).

## RN-01 · Consultor vê e altera só os próprios clientes

- **Regra:** o consultor lê e altera apenas clientes com `consultor_id` igual ao seu, e as conversas, mensagens, leituras e mudanças desses clientes.
- **Por quê:** cliente é a comissão do consultor; ver o do colega gera conflito.
- **Exceções:** nenhuma. Nem pela URL direta.
- **Aceite:** o consultor A abrindo `/clientes/<id do cliente de B>` recebe "não encontrado". Uma consulta direta à API com a chave pública e o login de A não devolve nenhuma linha de B.
- **Testes:** teste de banco com dois consultores. **Arquivos:** migração de permissões.

## RN-02 · Gestor vê tudo e pode passar cliente para outro consultor

- **Regra:** o gestor lê todos os clientes e conversas, edita qualquer cliente e muda o `consultor_id` (transferência).
- **Por quê:** quando um consultor sai ou trava, a venda não pode morrer.
- **Comportamento:** a transferência gera um evento no histórico do cliente: de quem, para quem, quem fez e quando.
- **Exceções:** o consultor não transfere cliente, nem o próprio.
- **Onde:** caixa Consultor na ficha, só para o gestor. A ação confere que o destino é um consultor ativo; o gatilho barra o consultor e registra o evento.
- **Aceite:** depois da transferência, o consultor antigo deixa de ver o cliente, e o novo passa a ver tudo, inclusive as conversas antigas.

## RN-03 · Usuário desativado perde o acesso na hora

- **Regra:** perfil com `ativo = false` não lê nem grava nada, mesmo com sessão aberta.
- **Por quê:** consultor que sai da empresa não pode levar a carteira.
- **Comportamento:** a próxima ação leva para o login com o aviso "Seu acesso foi desativado pelo gestor".
- **Exceções:** o gestor não desativa a si mesmo. Na demonstração, os dois acessos da entrega também não ([decisão 0008](../05-decisoes/adr/0008-acessos-de-demonstracao.md)).
- **Onde:** criar e desativar passam pela ação do servidor (`pessoas/acoes.ts`), com a chave secreta, depois de conferir que quem pede é gestor. O banco não deixa ninguém mudar perfis pela chave pública.
- **Aceite:** desativar no meio da sessão, e a próxima página ou ação recusa.

## RN-04 · Um telefone pertence a um só cliente na operação

- **Regra:** o telefone, normalizado como `+55DDDNÚMERO`, é único entre todos os clientes.
- **Por quê:** evita dois consultores atendendo a mesma pessoa sem saber.
- **Comportamento:** ao cadastrar um telefone que já é de cliente de outro consultor, o consultor vê "Este número já é cliente de outro consultor. Fale com o gestor", sem ver nome nem dados do outro cliente.
- **Exceções:** cliente sem telefone é aceito (o WhatsApp exportado nem sempre traz o número).
- **Aceite:** segundo cadastro com o mesmo número é recusado pelo banco.

## RN-23 · O painel do gestor

- **Regra:** para cada consultor ativo: clientes ativos, atrasados, esfriando, fechados no mês e conversas trazidas nos últimos 7 dias.
- **Por quê:** "conversas trazidas" mostra quem está usando o CRM, sem o gestor precisar cobrar.
- **Comportamento:** a lista "Precisa de atenção" mostra os clientes quentes esfriando do time todo, com o consultor de cada um.
- **Detalhes:** "fechados no mês" conta as mudanças de etapa para fechado no mês de São Paulo, atribuídas ao dono atual do cliente; "conversas trazidas" conta conversas coladas, importadas ou de áudio. Código: `src/motor/time.ts`, tela `/time`.
- **Aceite:** os números batem com uma contagem direta no banco dos dados de exemplo.

## RN-35 · Perfil e equipe

- **Regra:** cada pessoa muda o próprio nome, WhatsApp, tema e senha. O gestor muda nome e WhatsApp de qualquer um, gera senha nova, passa a carteira ativa para outro consultor e desativa ou reativa o acesso.
- **Comportamento:** `perfis` não aceita escrita de quem usa o app. A ação do servidor confere quem pede e só então grava: no Perfil, sempre na linha da própria pessoa. Trocar a senha exige a atual, conferida sem mexer na sessão. A senha gerada aparece uma vez e não fica guardada. Quando o gestor troca a senha de alguém, o banco marca a hora (`perfis.senha_trocada_em`) e apaga as sessões da pessoa (`encerrar_sessoes`, só o gestor chama): o app recusa todo acesso aberto antes dessa hora, e a pessoa entra de novo com a senha nova. Pela API direta, um acesso já emitido ainda vale até vencer (uma hora); para cortar por inteiro na hora, o gestor desativa o acesso, que a RLS confere. O tema fica no aparelho.
- **Passar a carteira:** só clientes em andamento; o gatilho registra cada transferência no histórico (RN-02).
- **Exceções:** as contas de demonstração não trocam de senha nem são desativadas ([0008](../05-decisoes/decisoes.md)). Ninguém desativa o próprio acesso.
- **Fora:** recuperar a senha por e-mail. O Prosa não envia e-mail; quem esqueceu pede ao gestor.
- **Consultor em tela de gestor** cai em `/sem-acesso`, que explica. Cliente de outra carteira continua como não encontrado, sem dizer que existe (RN-01).
- **Testes:** `src/motor/pessoa.test.ts` e `e2e/pessoas.spec.ts`.

## RN-36 · Ajustes

- **Regra:** só o gestor abre Ajustes. Ele edita as faixas da tabela de preços que a cotação usa (RN-28): valor de carro único por faixa, mensalidade acima de zero, adesão a partir de zero, de 1 a 20 faixas. A **simulação** ao lado faz a mesma conta da ficha (`linhaDaTabela`, em `src/motor/fipe.ts`) com a tabela salva, sem gravar nada. Ele também cuida dos **marcadores do time** (RN-41): cria, muda nome e cor e apaga, até 20; nome repetido (sem olhar maiúsculas) é recusado; apagar tira o marcador dos clientes, e a tela diz quantos antes de confirmar. As ações conferem o gestor no servidor e a RLS de `marcadores` repete a regra.
- **Comportamento:** as faixas novas entram antes de as antigas saírem, para a cotação nunca ficar sem tabela. A RLS confere de novo.
- **Ligações:** a tela só afirma o que o sistema sabe: se o WhatsApp e a IA estão configurados, quando chegou o último aviso da Meta e quantas leituras cada um usou hoje.
- **Testes:** `src/motor/tabela-de-precos.test.ts`, `e2e/pessoas.spec.ts` e `e2e/ajustes.spec.ts`.

## RN-38 · Conversas com o Prosa

- Cada pessoa lê e grava só as próprias conversas com o Prosa (`conversas_do_prosa`); o gestor lê as de todos, em `/pergunte/auditoria`. Ninguém edita nem apaga.
- O que o Prosa responde passa pela RLS de quem pergunta: o consultor só recebe números e listas dos próprios clientes, e o ranking do time é só do gestor.
- Cadastrar cliente, pelo chat ou pelo print, é do consultor.

## RN-42 · Cada assunto na sua conversa

- **Regra:** as falas com o Prosa ficam em conversas (`chats_do_prosa`). Cada pessoa abre, lê, renomeia e apaga só as próprias; nem o gestor abre a conversa de outra pessoa como conversa (ele vê as falas na auditoria, RN-38).
- **Comportamento:** `/pergunte` abre numa conversa nova. A primeira pergunta cria a conversa, com o nome tirado da pergunta (até 60 letras, cortado numa palavra inteira; no print, o que veio escrito junto). A lista vem da usada por último para a mais antiga, em Hoje, Ontem, Nos últimos 7 dias e Antes, pelo dia de São Paulo. O botão flutuante continua a conversa usada por último.
- **Apagar** tira a conversa da lista de quem apaga. As falas continuam em `conversas_do_prosa`, sem conversa, para a auditoria do gestor; a tela avisa antes de confirmar.
- **Limites:** a tela mostra as 60 conversas mais recentes e as últimas 100 falas de cada uma.
- **Testes:** `src/motor/chat.test.ts`, `src/banco/ficha.banco.test.ts` (RLS) e `e2e/conversas-do-prosa.spec.ts`.

## RN-43 · Foto de perfil

- **Cada um muda a própria foto**, em Meu perfil. **O gestor muda a de qualquer pessoa**, em Pessoas.
- A foto é enquadrada e reduzida no aparelho (384 px, WebP ou JPG) antes de subir. O arquivo original, com os dados de local que a câmera grava, não sai do aparelho.
- O servidor confere quem pede, o tamanho (até 400 KB) e os primeiros bytes do arquivo: só JPG, PNG e WebP.
- As fotos ficam num cofre privado do Supabase (`fotos`), sem endereço público. Quem entrega é a rota `/foto/[id]`, que só responde a quem o banco deixa ler aquele perfil: a própria pessoa e o gestor.
- Sem foto, valem as iniciais.

**Senha pelo gestor (RN-35):** em Pessoas, o gestor escreve a senha nova de alguém ou deixa em branco para o Prosa criar uma. A senha aparece uma vez, para ele passar à pessoa. Não vale para a própria senha (que se troca em Meu perfil, conferindo a atual) nem para os acessos de demonstração. Usuário novo entra sempre como consultor (RN-03).

- **O servidor confere de novo:** além do tipo e do tamanho, lê as dimensões no cabeçalho do arquivo (até 1024 px de lado) e recusa foto com EXIF, que pode trazer o local. O recorte do app já manda sem esses dados.
