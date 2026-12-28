-- Segurança: limite de tentativas de senha por e-mail e por IP. O limite do Supabase
-- Auth enxerga o IP da Vercel, não o de quem tenta; este conta por pessoa.
-- Guarda só o hash (SHA-256) do e-mail e do IP, nunca o valor. Só a chave do servidor lê e grava.
create table public.tentativas_de_entrada (
  id bigint generated always as identity primary key,
  chave text not null check (chave ~ '^(email|ip):[0-9a-f]{64}$'),
  em timestamptz not null default now()
);
create index tentativas_de_entrada_chave_em on public.tentativas_de_entrada (chave, em desc);
alter table public.tentativas_de_entrada enable row level security;
