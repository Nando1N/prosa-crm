-- RN-35: quando o gestor troca a senha de alguém, quem estava dentro com a antiga sai.
-- Só acréscimo: uma coluna e uma função. Nada do que existe muda.

-- Quando a senha foi trocada pelo gestor. O app recusa todo acesso aberto antes dessa hora.
alter table public.perfis add column senha_trocada_em timestamptz;

-- Marca a hora e apaga as sessões da pessoa no login: sem elas, o acesso antigo não se renova.
-- Só o gestor chama; a função roda como dona porque ninguém do app mexe em auth nem escreve em perfis.
create function public.encerrar_sessoes(p_pessoa uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not (select interno.eu_sou_gestor()) then
    raise exception 'so o gestor encerra sessoes' using errcode = '42501';
  end if;
  update public.perfis set senha_trocada_em = now() where id = p_pessoa;
  delete from auth.sessions where user_id = p_pessoa;
end $$;
revoke all on function public.encerrar_sessoes(uuid) from public, anon;
grant execute on function public.encerrar_sessoes(uuid) to authenticated;
