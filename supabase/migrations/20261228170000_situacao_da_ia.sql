-- RN-31: o aviso de cota da IA. Diz a quem está logado quantas leituras usou hoje
-- e quando foi a última falha de cota do Google e a última leitura boa, de qualquer
-- pessoa (a cota do Google é uma só para o app). Só devolve contagem e horários:
-- nenhum dado de cliente sai daqui.

create index if not exists leituras_criada_idx on public.leituras (criada_em desc);

create or replace function public.situacao_da_ia()
returns table (usadas int, ultima_falha_de_cota timestamptz, ultimo_sucesso timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not (select interno.tem_acesso()) then
    raise exception 'Sem acesso' using errcode = '42501';
  end if;
  return query select
    coalesce((select u.leituras from public.uso_ia u
              where u.perfil_id = (select auth.uid())
                and u.dia = (now() at time zone 'America/Sao_Paulo')::date), 0),
    -- O mesmo texto de ERRO_DE_COTA_DO_GOOGLE (src/motor/cota.ts); o teste de banco confere.
    (select max(l.criada_em) from public.leituras l where l.erro = 'A cota gratuita da IA acabou por agora.'),
    (select max(l.criada_em) from public.leituras l where l.erro is null);
end $$;

revoke execute on function public.situacao_da_ia() from public, anon;
grant execute on function public.situacao_da_ia() to authenticated;
