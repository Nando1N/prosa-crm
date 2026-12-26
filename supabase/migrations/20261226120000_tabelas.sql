-- As tabelas do Prosa. Regras de negócio citadas pelo código (RN-xx), descritas em docs/02-regras.

create table perfis (
  id uuid primary key references auth.users on delete cascade,
  nome text not null check (btrim(nome) <> ''),
  papel text not null check (papel in ('gestor', 'consultor')),
  whatsapp text check (whatsapp ~ '^\+55[1-9][0-9]{9,10}$'),
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);

create table clientes (
  id uuid primary key default gen_random_uuid(),
  consultor_id uuid not null references perfis,
  nome text not null check (btrim(nome) <> '' and length(nome) <= 80),
  -- RN-04: um telefone pertence a um só cliente na operação. Sem telefone é aceito.
  telefone text unique check (telefone ~ '^\+55[1-9][0-9]{9,10}$'),
  cidade text check (length(cidade) <= 80),
  uf text check (uf ~ '^[A-Z]{2}$'),
  veiculo_marca text check (length(veiculo_marca) <= 80),
  veiculo_modelo text check (length(veiculo_modelo) <= 80),
  veiculo_ano int check (veiculo_ano between 1950 and 2100),
  -- RN-05: as seis etapas.
  etapa text not null default 'novo'
    check (etapa in ('novo', 'conversando', 'cotacao_enviada', 'negociando', 'fechado', 'perdido')),
  -- RN-06: perdido exige motivo, e "outro" exige texto.
  motivo_perda text check (motivo_perda in ('preco', 'ja_tem_protecao', 'sem_resposta', 'desistiu', 'fora_do_perfil', 'outro')),
  motivo_perda_texto text check (length(motivo_perda_texto) <= 200),
  temperatura text not null default 'morno' check (temperatura in ('quente', 'morno', 'frio')),
  -- RN-12: quando o consultor escolheu a temperatura à mão.
  temperatura_manual_em timestamptz,
  resumo text check (length(resumo) <= 600),
  objecoes text[] not null default '{}',
  interesses text[] not null default '{}',
  proximo_passo text check (length(proximo_passo) <= 160),
  proximo_contato_em date,
  mensagem_sugerida text check (length(mensagem_sugerida) <= 1000),
  ultima_conversa_em timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  constraint perdido_tem_motivo check (etapa <> 'perdido' or motivo_perda is not null),
  constraint outro_tem_texto check (motivo_perda is distinct from 'outro' or btrim(coalesce(motivo_perda_texto, '')) <> ''),
  constraint motivo_so_em_perdido check (etapa = 'perdido' or motivo_perda is null)
);
create index clientes_consultor_idx on clientes (consultor_id);
create index clientes_ativos_idx on clientes (consultor_id, etapa) where etapa in ('novo', 'conversando', 'cotacao_enviada', 'negociando');

create table conversas (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references clientes on delete cascade,
  autor_id uuid not null references perfis,
  origem text not null check (origem in ('colada', 'arquivo', 'audio', 'anotacao', 'contato_whatsapp')),
  texto text not null check (length(texto) <= 30000),
  situacao text not null default 'nao_lida' check (situacao in ('lida', 'nao_lida', 'sem_novidade')),
  criada_em timestamptz not null default now()
);
create index conversas_cliente_idx on conversas (cliente_id, criada_em desc);
create index conversas_autor_idx on conversas (autor_id, criada_em desc);

create table mensagens (
  id uuid primary key default gen_random_uuid(),
  conversa_id uuid not null references conversas on delete cascade,
  cliente_id uuid not null references clientes on delete cascade,
  enviada_em timestamptz not null,
  autor_nome text not null check (length(autor_nome) <= 120),
  lado text check (lado in ('cliente', 'consultor')),
  texto text not null,
  tipo text not null default 'texto' check (tipo in ('texto', 'midia', 'apagada')),
  impressao text not null check (impressao ~ '^[0-9a-f]{64}$'),
  -- RN-17: a mesma mensagem nunca é lida duas vezes.
  unique (cliente_id, impressao)
);
create index mensagens_conversa_idx on mensagens (conversa_id);

create table leituras (
  id uuid primary key default gen_random_uuid(),
  conversa_id uuid not null references conversas on delete cascade,
  cliente_id uuid not null references clientes on delete cascade,
  modelo text not null,
  resumo text,
  mensagem_sugerida text,
  duvidas text[] not null default '{}',
  resposta jsonb,
  erro text,
  criada_em timestamptz not null default now()
);
create index leituras_conversa_idx on leituras (conversa_id);
create index leituras_cliente_idx on leituras (cliente_id, criada_em desc);

create table mudancas (
  id uuid primary key default gen_random_uuid(),
  leitura_id uuid not null references leituras on delete cascade,
  cliente_id uuid not null references clientes on delete cascade,
  campo text not null,
  valor_anterior jsonb,
  valor_novo jsonb,
  trecho text not null default '',
  situacao text not null check (situacao in ('aplicada', 'pendente', 'recusada', 'desfeita', 'descartada')),
  motivo text not null default '',
  decidida_por uuid references perfis,
  decidida_em timestamptz,
  criada_em timestamptz not null default now()
);
create index mudancas_leitura_idx on mudancas (leitura_id);
create index mudancas_pendentes_idx on mudancas (cliente_id) where situacao = 'pendente';
create index mudancas_decidida_por_idx on mudancas (decidida_por);

create table eventos (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references clientes on delete cascade,
  autor_id uuid references perfis,
  tipo text not null check (tipo in ('criado', 'etapa', 'transferencia', 'reaberto', 'edicao', 'temperatura')),
  detalhe jsonb not null default '{}',
  em timestamptz not null default now()
);
create index eventos_cliente_idx on eventos (cliente_id, em desc);
create index eventos_autor_idx on eventos (autor_id);

-- RN-18: leituras da IA por pessoa e por dia de São Paulo.
create table uso_ia (
  perfil_id uuid not null references perfis on delete cascade,
  dia date not null,
  leituras int not null default 0 check (leituras >= 0),
  primary key (perfil_id, dia)
);
