-- RN-38/RN-40: histórico e auditoria do Pergunte ao Prosa. Cada pergunta e cada
-- resposta ficam guardadas, com quem perguntou, se usou a IA e se mudou dados.
-- Só se acrescenta: ninguém edita nem apaga pelo app (é trilha de auditoria).
create table public.conversas_do_prosa (
  id bigint generated always as identity primary key,
  perfil_id uuid not null default auth.uid() references public.perfis (id) on delete cascade,
  pergunta text not null check (char_length(pergunta) between 1 and 2100),
  resposta text not null check (char_length(resposta) <= 4000),
  links jsonb not null default '[]'::jsonb check (jsonb_typeof(links) = 'array'),
  tipo text not null default 'texto' check (tipo in ('texto', 'print')),
  usou_ia boolean not null default false,
  mudou_dados boolean not null default false,
  em timestamptz not null default now()
);

create index conversas_do_prosa_perfil_em on public.conversas_do_prosa (perfil_id, em desc);

alter table public.conversas_do_prosa enable row level security;
grant select, insert on public.conversas_do_prosa to authenticated;
grant usage on sequence public.conversas_do_prosa_id_seq to authenticated;

create policy "cada um vê as suas e o gestor vê todas" on public.conversas_do_prosa for select to authenticated
  using ((select interno.eu_sou_gestor()) or ((select interno.tem_acesso()) and perfil_id = (select auth.uid())));
create policy "cada um guarda as suas" on public.conversas_do_prosa for insert to authenticated
  with check ((select interno.tem_acesso()) and perfil_id = (select auth.uid()));
