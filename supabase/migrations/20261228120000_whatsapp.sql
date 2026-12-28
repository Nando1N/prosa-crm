-- WhatsApp pela API oficial da Meta (decisão 0009, RN-25).
-- O webhook não tem sessão de usuário: grava com a chave do servidor, só na rota /api/whatsapp.

-- A mensagem que chega pelo número oficial vira conversa de origem "whatsapp".
alter table public.conversas drop constraint conversas_origem_check;
alter table public.conversas add constraint conversas_origem_check
  check (origem in ('colada', 'arquivo', 'audio', 'anotacao', 'contato_whatsapp', 'whatsapp'));

-- A Meta reenvia o mesmo aviso por até 7 dias: o id da mensagem (wamid) entra uma vez só.
alter table public.mensagens add column wamid text check (length(wamid) <= 200);
create unique index mensagens_wamid_idx on public.mensagens (wamid) where wamid is not null;

-- Até quando dá para responder com texto livre (24 horas depois da última mensagem do cliente).
alter table public.clientes add column whatsapp_janela_ate timestamptz;
-- O número como o WhatsApp o conhece (wa_id). No Brasil pode vir sem o 9; é para ele que a resposta vai.
alter table public.clientes add column whatsapp_id text check (whatsapp_id ~ '^[0-9]{8,15}$');
create unique index clientes_whatsapp_id_idx on public.clientes (whatsapp_id) where whatsapp_id is not null;

-- O aviso cru da Meta, para depurar. Sem política: só a chave do servidor lê e grava.
create table public.whatsapp_eventos (
  id uuid primary key default gen_random_uuid(),
  recebido_em timestamptz not null default now(),
  corpo jsonb not null
);
alter table public.whatsapp_eventos enable row level security;
create index whatsapp_eventos_recebido_idx on public.whatsapp_eventos (recebido_em desc);

-- RN-18 no webhook: a leitura conta na cota do consultor dono do cliente.
create function public.consumir_cota_de(p_perfil uuid, p_limite int) returns int
language plpgsql security definer set search_path = '' as $$
declare
  v_limite int := least(greatest(coalesce(p_limite, 0), 0), 100);
  v_dia date := (now() at time zone 'America/Sao_Paulo')::date;
  v_usadas int;
begin
  if not exists (select 1 from public.perfis where id = p_perfil and ativo) then
    return -1;
  end if;
  insert into public.uso_ia as u (perfil_id, dia, leituras)
  values (p_perfil, v_dia, 1)
  on conflict (perfil_id, dia) do update set leituras = u.leituras + 1 where u.leituras < v_limite
  returning u.leituras into v_usadas;
  if v_usadas is null or v_usadas > v_limite then
    return -1;
  end if;
  return v_limite - v_usadas;
end $$;

create function public.devolver_cota_de(p_perfil uuid) returns void
language sql security definer set search_path = '' as $$
  update public.uso_ia set leituras = leituras - 1
  where perfil_id = p_perfil and dia = (now() at time zone 'America/Sao_Paulo')::date and leituras > 0
$$;

-- Só o servidor chama estas duas; quem entra pelo navegador não.
revoke execute on function public.consumir_cota_de(uuid, int) from public, anon, authenticated;
revoke execute on function public.devolver_cota_de(uuid) from public, anon, authenticated;
grant execute on function public.consumir_cota_de(uuid, int) to service_role;
grant execute on function public.devolver_cota_de(uuid) to service_role;
