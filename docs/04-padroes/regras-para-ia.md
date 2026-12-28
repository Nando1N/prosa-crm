---
tags: [padrao, ia, fundamental]
status: vivo
atualizado: 2026-12-25
---

# Regras para quem programa aqui, gente ou IA

> O `CLAUDE.md` da raiz carrega esta nota em toda sessão. Se algo aqui ficou velho, corrija aqui, e não lá.

**A regra de ouro:** uma sessão nova precisa abrir o cofre, entender onde o trabalho parou e continuar sem a conversa anterior. O que não está escrito aqui, para ela, não existe.

## Ao começar

1. Ler o [estado atual](../00-central/estado-atual.md) e a [passagem de turno](../00-central/passagem.md).
2. Conferir o código: `git status`, `git log --oneline -5`, a branch atual e as issues abertas.
3. Pegar a próxima tarefa do [backlog](../06-execucao/backlog.md), e ler as notas dela:

| Vai mexer em | Leia antes |
|---|---|
| `src/motor`, qualquer regra | [regras](../02-regras/regras.md) e a nota do tema |
| `supabase/migrations`, `src/banco` | [banco](../03-tecnico/banco.md) e [segurança](../03-tecnico/seguranca.md) |
| `src/ia` | [contrato da IA](../03-tecnico/ia.md) e [leitura da IA](../02-regras/leitura-da-ia.md) |
| login e permissões | [permissões](../02-regras/permissoes.md) e [segurança](../03-tecnico/seguranca.md) |
| telas | [telas](../01-produto/telas.md), [visão](../01-produto/visao.md), [identidade visual](identidade-visual.md) e [padrões de código](padroes-de-codigo.md) |
| publicação | [publicação](../03-tecnico/publicacao.md) |

4. Dizer em poucas linhas o que vai fazer, antes de fazer.

## Durante

Mudou isto, atualize aquilo **no mesmo PR**:

| Mudou | Atualize |
|---|---|
| uma regra | a nota da regra e o teste |
| o banco | [banco](../03-tecnico/banco.md), a migração e os tipos |
| uma tela | [telas](../01-produto/telas.md) |
| uma permissão | [permissões](../02-regras/permissoes.md) e o teste de banco |
| um caminho escolhido | uma [decisão](../05-decisoes/decisoes.md) nova; nunca reescreva uma antiga |

## Ao terminar

1. Reescrever a [passagem de turno](../00-central/passagem.md): o que foi feito, arquivos, testes e resultado, problemas, decisões, pendências, próxima tarefa, comandos e cuidados.
2. Atualizar o [estado atual](../00-central/estado-atual.md) e marcar o [backlog](../06-execucao/backlog.md).
3. Acrescentar a nota do dia no [diário](../06-execucao/diario/2026-12/2026-12-25.md), com o [modelo](../_templates/diario.md).
4. Commit e push. A pasta `docs/privado` nunca sobe.

## O que não se negocia

- **Nada é "pronto" sem teste passando, e nada é "conferido" sem ter sido visto no app.** Use as [situações](../000-inicio.md#situação-de-cada-coisa) do mapa.
- **Regra de negócio só em `src/motor` e no banco.** Nenhuma tela decide.
- **A IA nunca muda dado sensível sem confirmação** ([RN-15](../02-regras/leitura-da-ia.md)).
- **O app funciona sem IA** ([RN-19](../02-regras/leitura-da-ia.md)).
- **Toda ação do servidor confere quem pede**, e a mesma regra existe no banco.
- **Todo botão faz alguma coisa.** Nada de tela de mentira, dado fixo no código ou simulação apresentada como real.
- **Toda tela existe no tema claro e no escuro**, e é vista nos dois antes de ficar pronta. Claro é creme, sem branco puro nem bloco escuro ([identidade visual](identidade-visual.md#tema-claro-e-escuro)).
- **Toda tela funciona de 320 px a monitor largo**, com teclado e sem rolagem lateral.
- **Nenhum erro de TypeScript ou teste quebrado fica para depois.**
- **Não inventar:** o que não se sabe vira pendência na passagem, não suposição.

## Git

1. **Issue** com o problema de quem usa.
2. **Branch** com o número: `7-ler-conversa`.
3. **Commits pequenos** no formato `tipo: o que passou a acontecer`, em português e com letra minúscula ([decisão 0005](../05-decisoes/adr/0005-commits.md)). Tipos: `feat`, `fix`, `docs`, `test`, `refactor`, `chore`, `style`. O corpo diz o porquê e cita a regra (`RN-14`). **Todo commit termina com o Claude como coautor:**

   ```text
   Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
   ```

4. **PR** com: o que muda para quem usa, por que assim, como foi conferido e `Closes #N`.
5. **CI verde**, depois merge.

Nunca afirme num commit ou PR algo que não foi conferido. Nunca altere a autoria de um commit.

## O repositório é público

Nunca entram em commit: `.env*` com valores, chaves, senhas dos acessos de teste, dados pessoais de quem fez o teste, o PDF do teste e `docs/privado`. Antes de cada push, `git status` e `git diff --cached`.

## Como escrever

- **Português do Brasil**, frases curtas, com as palavras de quem vende. Use o [glossário](../00-central/glossario.md).
- **Na tela, nada de jargão**: "Esperando sua confirmação", não "pending".
- **Links relativos em markdown** (`[nome](caminho.md)`), não `[[nome]]`, porque o GitHub não entende o segundo ([decisão 0004](../05-decisoes/adr/0004-cofre-enxuto-em-portugues.md)).

## Comandos

| Comando | O que faz |
|---|---|
| `npm ci` | instala exatamente o que está no `package-lock.json` |
| `npm run dev` | abre o app em http://localhost:4360 |
| `npm run lint` | ESLint |
| `npm run tipos` | gera os tipos das rotas e roda o TypeScript sem emitir |
| `npm test` | testes do motor (Vitest) |
| `npm run build` | build de produção |
| `npm run test:banco` | testes de permissão e da leitura contra o Supabase do `.env.local`, com usuários temporários |
| `npm run e2e` | Playwright no Chrome instalado: toda tela, dos dois perfis, em 320, 390 e 1280 px, tema claro e escuro, sem rolagem lateral e sem falha grave de acessibilidade (axe). Precisa do `npm run dev` rodando e dos acessos de demonstração no `.env.local` |
| `npm run semear` | apaga e recria os dados de demonstração (só as contas `@prosa.test`) |

O CI ([testes.yml](../../.github/workflows/testes.yml)) roda `lint`, `tipos`, `test` e `build` em todo PR e em todo push no `main`. PR só entra com ele verde.
