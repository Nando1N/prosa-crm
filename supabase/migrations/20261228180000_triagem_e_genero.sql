-- RN-26: como o consultor quer ser tratado no WhatsApp ("a Bianca", "o Diego").
-- Sem o dado, o assistente escreve o nome sem artigo.
alter table public.perfis add column if not exists genero text check (genero in ('feminino', 'masculino'));

-- RN-37: triagem do número novo. Quem nunca falou com o Prosa fica aqui até a
-- mensagem ser de proteção veicular; só então vira cliente. Outro assunto, spam,
-- golpe e quem pediu para sair nunca viram lead. Só o webhook grava (chave do
-- servidor); o gestor lê, para ver o que foi barrado.
create table if not exists public.contatos_whatsapp (
  wa_id text primary key check (wa_id ~ '^[0-9]{8,15}$'),
  nome text check (char_length(nome) <= 120),
  situacao text not null default 'triagem' check (situacao in ('triagem', 'fora_do_assunto', 'spam', 'golpe', 'saiu')),
  motivo text check (char_length(motivo) <= 200),
  mensagens jsonb not null default '[]'::jsonb check (jsonb_typeof(mensagens) = 'array'),
  recebidas int not null default 0,
  respostas int not null default 0,
  triagens_com_ia int not null default 0,
  primeira_em timestamptz not null default now(),
  ultima_em timestamptz not null default now()
);
create index if not exists contatos_whatsapp_situacao_idx on public.contatos_whatsapp (situacao, ultima_em desc);

alter table public.contatos_whatsapp enable row level security;
grant select on public.contatos_whatsapp to authenticated;
create policy "gestor ve a triagem" on public.contatos_whatsapp for select to authenticated
  using ((select interno.eu_sou_gestor()));
