-- RN-30: metas do mês, do time (perfil nulo) ou de cada consultor. O gestor
-- define; o consultor vê a dele e a do time. Os resultados são calculados dos
-- eventos (decisão 0011), não guardados aqui.
create table public.metas (
  id uuid primary key default gen_random_uuid(),
  perfil_id uuid references public.perfis on delete cascade,
  mes date not null check (extract(day from mes) = 1),
  tipo text not null default 'vendas' check (tipo in ('vendas', 'leads', 'propostas')),
  alvo integer not null check (alvo between 1 and 10000),
  atualizada_em timestamptz not null default now(),
  unique nulls not distinct (perfil_id, mes, tipo)
);
create index metas_perfil_idx on public.metas (perfil_id);
alter table public.metas enable row level security;
grant select, insert, update, delete on public.metas to authenticated;
create policy "o gestor vê todas e o consultor a dele e a do time" on public.metas for select to authenticated
  using ((select interno.eu_sou_gestor()) or ((select interno.tem_acesso()) and (perfil_id is null or perfil_id = (select auth.uid()))));
create policy "o gestor muda" on public.metas for all to authenticated
  using ((select interno.eu_sou_gestor())) with check ((select interno.eu_sou_gestor()));
