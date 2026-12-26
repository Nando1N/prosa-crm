-- consumir_cota tinha uma variável "dia" com o mesmo nome da coluna, e o Postgres recusava a referência ambígua.

create or replace function public.consumir_cota(p_limite int) returns int
language plpgsql security definer set search_path = '' as $$
declare
  v_limite int := least(greatest(coalesce(p_limite, 0), 0), 100);
  v_dia date := (now() at time zone 'America/Sao_Paulo')::date;
  v_usadas int;
begin
  if not (select interno.tem_acesso()) then
    raise exception 'Sem acesso' using errcode = '42501';
  end if;
  insert into public.uso_ia as u (perfil_id, dia, leituras)
  values ((select auth.uid()), v_dia, 1)
  on conflict (perfil_id, dia) do update set leituras = u.leituras + 1 where u.leituras < v_limite
  returning u.leituras into v_usadas;
  if v_usadas is null or v_usadas > v_limite then
    return -1;
  end if;
  return v_limite - v_usadas;
end $$;

revoke execute on function public.consumir_cota(int) from public, anon;
grant execute on function public.consumir_cota(int) to authenticated;
