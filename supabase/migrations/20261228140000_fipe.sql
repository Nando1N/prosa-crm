-- Valor FIPE e cotação (decisão 0013, RN-28).

-- O que a FIPE disse do carro do cliente. Só o servidor escreve (consulta pela API pública da FIPE).
alter table public.clientes add column fipe_chave text check (length(fipe_chave) <= 200);
alter table public.clientes add column fipe_minimo integer check (fipe_minimo > 0);
alter table public.clientes add column fipe_maximo integer check (fipe_maximo >= fipe_minimo);
alter table public.clientes add column fipe_versoes integer check (fipe_versoes > 0);
alter table public.clientes add column fipe_descricao text check (length(fipe_descricao) <= 200);
alter table public.clientes add column fipe_referencia text check (length(fipe_referencia) <= 40);
alter table public.clientes add column fipe_consultado_em timestamptz;

-- Cache das respostas da FIPE: o limite gratuito é de 1.000 consultas por dia.
create table public.fipe_consultas (
  url text primary key check (length(url) <= 300),
  resposta jsonb not null,
  consultado_em timestamptz not null default now()
);
alter table public.fipe_consultas enable row level security;

-- A tabela de preços da associação: a mensalidade e a adesão por faixa do valor FIPE.
create table public.tabela_precos (
  id uuid primary key default gen_random_uuid(),
  ate_valor integer not null unique check (ate_valor > 0),
  mensalidade integer not null check (mensalidade > 0),
  adesao integer not null check (adesao >= 0)
);
alter table public.tabela_precos enable row level security;
grant select on public.tabela_precos to authenticated;
grant insert, update, delete on public.tabela_precos to authenticated;
create policy "todos leem" on public.tabela_precos for select to authenticated using ((select interno.tem_acesso()));
create policy "o gestor muda" on public.tabela_precos for all to authenticated
  using ((select interno.eu_sou_gestor())) with check ((select interno.eu_sou_gestor()));

-- Tabela de exemplo, fictícia, para a demonstração. O gestor troca pela da associação.
insert into public.tabela_precos (ate_valor, mensalidade, adesao) values
  (30000, 99, 200),
  (50000, 129, 250),
  (80000, 169, 300),
  (120000, 219, 350),
  (170000, 289, 400),
  (250000, 369, 500),
  (400000, 489, 600);
