-- Gatilhos que guardam as regras do cliente e a cota diária da IA.

-- Antes de mudar um cliente: quem pode transferir, e o que limpar ao fechar, perder ou reabrir.
create function interno.antes_de_mudar_cliente() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- RN-02: só o gestor passa um cliente para outro consultor.
  if new.consultor_id is distinct from old.consultor_id and not (select interno.eu_sou_gestor()) then
    raise exception 'Só o gestor transfere cliente' using errcode = '42501';
  end if;

  -- RN-09: ao fechar ou perder, o próximo passo deixa de existir.
  if new.etapa in ('fechado', 'perdido') and old.etapa not in ('fechado', 'perdido') then
    new.proximo_passo := null;
    new.proximo_contato_em := null;
  end if;

  -- RN-07: reabrir apaga o motivo de perda.
  if new.etapa not in ('fechado', 'perdido') and old.etapa in ('fechado', 'perdido') then
    new.motivo_perda := null;
    new.motivo_perda_texto := null;
  end if;
  if new.etapa = 'fechado' then
    new.motivo_perda := null;
    new.motivo_perda_texto := null;
  end if;

  new.atualizado_em := now();
  return new;
end $$;

create trigger antes_de_mudar_cliente before update on public.clientes
  for each row execute function interno.antes_de_mudar_cliente();

-- Depois de criar ou mudar um cliente: o histórico (RN-02, RN-07).
create function interno.registrar_historico_do_cliente() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  quem uuid := (select auth.uid());
begin
  if tg_op = 'INSERT' then
    insert into public.eventos (cliente_id, autor_id, tipo, detalhe)
    values (new.id, quem, 'criado', jsonb_build_object('etapa', new.etapa, 'consultor_id', new.consultor_id));
    return new;
  end if;

  if new.etapa is distinct from old.etapa then
    insert into public.eventos (cliente_id, autor_id, tipo, detalhe)
    values (
      new.id, quem,
      case when old.etapa in ('fechado', 'perdido') and new.etapa not in ('fechado', 'perdido') then 'reaberto' else 'etapa' end,
      jsonb_build_object('de', old.etapa, 'para', new.etapa, 'motivo_perda', new.motivo_perda, 'motivo_perda_texto', new.motivo_perda_texto)
    );
  end if;

  if new.consultor_id is distinct from old.consultor_id then
    insert into public.eventos (cliente_id, autor_id, tipo, detalhe)
    values (new.id, quem, 'transferencia', jsonb_build_object('de', old.consultor_id, 'para', new.consultor_id));
  end if;

  if new.temperatura_manual_em is distinct from old.temperatura_manual_em and new.temperatura_manual_em is not null then
    insert into public.eventos (cliente_id, autor_id, tipo, detalhe)
    values (new.id, quem, 'temperatura', jsonb_build_object('de', old.temperatura, 'para', new.temperatura));
  end if;

  return new;
end $$;

create trigger registrar_historico_do_cliente after insert or update on public.clientes
  for each row execute function interno.registrar_historico_do_cliente();

-- RN-13: a última conversa é a mensagem mais recente, de qualquer lado.
create function interno.atualizar_ultima_conversa_por_mensagem() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.clientes
  set ultima_conversa_em = new.enviada_em
  where id = new.cliente_id and (ultima_conversa_em is null or ultima_conversa_em < new.enviada_em);
  return new;
end $$;

create trigger atualizar_ultima_conversa after insert on public.mensagens
  for each row execute function interno.atualizar_ultima_conversa_por_mensagem();

-- RN-21: chamar pelo WhatsApp conta como conversa. Anotação e áudio, que não têm mensagens, também.
create function interno.atualizar_ultima_conversa_por_contato() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.origem in ('contato_whatsapp', 'anotacao', 'audio') then
    update public.clientes
    set ultima_conversa_em = new.criada_em
    where id = new.cliente_id and (ultima_conversa_em is null or ultima_conversa_em < new.criada_em);
  end if;
  return new;
end $$;

create trigger atualizar_ultima_conversa after insert on public.conversas
  for each row execute function interno.atualizar_ultima_conversa_por_contato();

-- RN-18: soma uma leitura do dia (em São Paulo) e devolve quantas restam, ou -1 se o limite acabou.
create function public.consumir_cota(p_limite int) returns int
language plpgsql security definer set search_path = '' as $$
declare
  limite int := least(greatest(coalesce(p_limite, 0), 0), 100);
  dia date := (now() at time zone 'America/Sao_Paulo')::date;
  usadas int;
begin
  if not (select interno.tem_acesso()) then
    raise exception 'Sem acesso' using errcode = '42501';
  end if;
  insert into public.uso_ia as u (perfil_id, dia, leituras)
  values ((select auth.uid()), dia, 1)
  on conflict (perfil_id, dia) do update set leituras = u.leituras + 1 where u.leituras < limite
  returning u.leituras into usadas;
  if usadas is null or usadas > limite then
    return -1;
  end if;
  return limite - usadas;
end $$;

-- Quando a IA falha, a leitura não conta (RN-19).
create function public.devolver_cota() returns void
language sql security definer set search_path = '' as $$
  update public.uso_ia set leituras = leituras - 1
  where perfil_id = (select auth.uid()) and dia = (now() at time zone 'America/Sao_Paulo')::date and leituras > 0
$$;

-- Quem executa cada função, dito uma por uma.
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.consumir_cota(int) to authenticated;
grant execute on function public.devolver_cota() to authenticated;
grant execute on all functions in schema public to service_role;

-- Os gatilhos não são chamados por ninguém de fora.
revoke execute on function interno.antes_de_mudar_cliente() from authenticated;
revoke execute on function interno.registrar_historico_do_cliente() from authenticated;
revoke execute on function interno.atualizar_ultima_conversa_por_mensagem() from authenticated;
revoke execute on function interno.atualizar_ultima_conversa_por_contato() from authenticated;

alter default privileges revoke execute on functions from public;
