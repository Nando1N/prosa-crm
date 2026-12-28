---
tags: [tecnico, arquitetura, fundamental]
status: vivo
atualizado: 2026-12-28
---

# Arquitetura

Situação: **no ar**. A pilha é a mesma do teste anterior ([decisão 0001](../05-decisoes/adr/0001-mesma-pilha-do-trevo.md)).

```mermaid
flowchart LR
  N[Navegador] -->|telas e ações do servidor| V[Next.js 16 na Vercel]
  V -->|login do usuário, RLS| S[(Supabase: Postgres e Auth)]
  V -->|chave só no servidor| G[Gemini API]
  N -->|link wa.me| W[WhatsApp do consultor]
```

## Quem faz o quê

| Peça | Responsabilidade |
|---|---|
| Next.js 16 (App Router) | Telas renderizadas no servidor e ações do servidor. Não há API pública separada |
| `src/proxy.ts` | Renova a sessão e manda para o login quem não entrou |
| Supabase Auth | E-mail e senha |
| Postgres com RLS | Guarda tudo e garante as [permissões](../02-regras/permissoes.md) |
| Gemini | Lê conversas e áudios. Nunca é chamado do navegador |
| Vercel | Publicação, região São Paulo (`gru1`), perto do banco |

## Pastas

```text
src/
  app/            rotas e telas (cada rota com page.tsx e, se precisar, acoes.ts e loading.tsx)
  componentes/    peças de tela reutilizáveis, sem regra de negócio
    base.tsx        cabeçalho, cartão, etiquetas, avatar, botão de enviar
    formulario.tsx  formulário ligado a uma ação, com erro no campo certo
    entradas.tsx    campos com máscara e senha
    painel/         números, evolução, filtros, Radar, metas, classificação
  estilos/        CSS por assunto; as cores só em variaveis.css
  motor/          funções puras: regras de negócio, sem banco nem rede
    whatsapp.ts     separa a conversa em mensagens (Android, iPhone, Web)
    hoje.ts         grupos e ordem da tela Hoje (RN-10)
    esfriando.ts    RN-13
    mudancas.ts     o que entra sozinho e o que espera (RN-14, RN-15, RN-20)
    impressao.ts    impressão digital da mensagem (RN-17)
    datas.ts        "hoje" em São Paulo
    paineis.ts      metas e painéis (RN-30); periodos.ts (RN-32); radar-do-time.ts (RN-33)
    lista-de-clientes.ts  busca, filtros e páginas (RN-34)
    pessoa.ts       perfil, senha e contas de demonstração (RN-35)
  ia/             conversa com o Gemini: prompt, esquema da resposta, validação
  banco/          clientes do Supabase (navegador, servidor, serviço) e tipos gerados
supabase/
  migrations/     esquema, RLS, gatilhos e funções, em ordem
scripts/
  semear.ts       cria os acessos e os dados de exemplo, já lidos
docs/             este cofre
```

## O caminho de uma conversa colada

1. A tela manda o texto (ou o arquivo de áudio) para uma ação do servidor.
2. A ação confere quem pede e se pode mexer naquele cliente.
3. `motor/whatsapp.ts` separa as mensagens; `motor/impressao.ts` descarta as que já existem (RN-17).
4. Grava a conversa e as mensagens novas.
5. Confere a cota do dia (RN-18) e chama `ia/ler.ts`, com tempo máximo de 20 s.
6. Valida a resposta com Zod; confere que cada trecho existe na conversa (RN-14).
7. `motor/mudancas.ts` separa o que aplica sozinho e o que espera (RN-15).
8. Grava a leitura e as mudanças numa função do banco, numa transação só.
9. A tela mostra a [leitura](../01-produto/telas.md).

Se qualquer coisa falhar do passo 5 em diante, a conversa já está salva como **Não lida** (RN-19).

## Princípios

- **Regra de negócio só em `src/motor` e no banco.** Tela não decide nada.
- **O navegador nunca manda o que o servidor pode calcular.**
- **Toda ação do servidor confere quem pede**, e a mesma regra existe no banco.
- **A chave de serviço** só cuida de acessos e perfis (RN-35), recebe o WhatsApp, lê o uso da IA do time e semeia dados. O resto usa o login de quem pede, para a RLS valer.
