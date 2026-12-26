-- Quem vê e quem muda o quê (RN-01 a RN-04), decidido no banco. O servidor e a tela só refletem.

create index mudancas_cliente_idx on mudancas (cliente_id);

create schema interno;
grant usage on schema interno to authenticated;

-- RN-03: perfil desativado não lê nem grava nada, mesmo com sessão aberta.
create function interno.tem_acesso() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.perfis where id = (select auth.uid()) and ativo)
$$;

create function interno.eu_sou_gestor() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.perfis where id = (select auth.uid()) and ativo and papel = 'gestor')
$$;

-- RN-01 e RN-02: o consultor vê os próprios clientes; o gestor vê todos.
create function interno.posso_ver_cliente(p_cliente uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.clientes c
    join public.perfis p on p.id = (select auth.uid()) and p.ativo
    where c.id = p_cliente and (c.consultor_id = p.id or p.papel = 'gestor')
  )
$$;

revoke execute on all functions in schema interno from public;
grant execute on all functions in schema interno to authenticated;

-- Começa tudo fechado, e cada tabela abre só o que precisa.
revoke all on all tables in schema public from anon, authenticated;
grant all on all tables in schema public to service_role;

-- Perfis: cada um vê o seu; o gestor vê o time. Criar, mudar papel e desativar passa pelo servidor.
alter table perfis enable row level security;
grant select on perfis to authenticated;
create policy "ve o proprio ou o time" on perfis for select to authenticated
  using (id = (select auth.uid()) or (select interno.eu_sou_gestor()));

-- Clientes.
alter table clientes enable row level security;
grant select on clientes to authenticated;
grant insert (consultor_id, nome, telefone, cidade, uf, veiculo_marca, veiculo_modelo, veiculo_ano, etapa,
  temperatura, temperatura_manual_em, resumo, objecoes, interesses, proximo_passo, proximo_contato_em) on clientes to authenticated;
grant update (consultor_id, nome, telefone, cidade, uf, veiculo_marca, veiculo_modelo, veiculo_ano, etapa,
  motivo_perda, motivo_perda_texto, temperatura, temperatura_manual_em, resumo, objecoes, interesses,
  proximo_passo, proximo_contato_em, mensagem_sugerida, ultima_conversa_em) on clientes to authenticated;
create policy "ve os seus" on clientes for select to authenticated
  using ((consultor_id = (select auth.uid()) and (select interno.tem_acesso())) or (select interno.eu_sou_gestor()));
create policy "cadastra em seu nome" on clientes for insert to authenticated
  with check ((consultor_id = (select auth.uid()) and (select interno.tem_acesso())) or (select interno.eu_sou_gestor()));
-- A troca de consultor (RN-02) é barrada para o consultor no gatilho, que sabe o valor anterior.
create policy "muda os seus" on clientes for update to authenticated
  using ((consultor_id = (select auth.uid()) and (select interno.tem_acesso())) or (select interno.eu_sou_gestor()))
  with check ((consultor_id = (select auth.uid()) and (select interno.tem_acesso())) or (select interno.eu_sou_gestor()));

-- Conversas, mensagens, leituras, mudanças e histórico seguem o cliente.
alter table conversas enable row level security;
grant select, insert (cliente_id, autor_id, origem, texto, situacao) on conversas to authenticated;
grant update (situacao) on conversas to authenticated;
create policy "ve as do cliente" on conversas for select to authenticated
  using ((select interno.posso_ver_cliente(cliente_id)));
create policy "traz em seu nome" on conversas for insert to authenticated
  with check (autor_id = (select auth.uid()) and (select interno.posso_ver_cliente(cliente_id)));
create policy "marca a situacao" on conversas for update to authenticated
  using ((select interno.posso_ver_cliente(cliente_id))) with check ((select interno.posso_ver_cliente(cliente_id)));

alter table mensagens enable row level security;
grant select, insert (conversa_id, cliente_id, enviada_em, autor_nome, lado, texto, tipo, impressao) on mensagens to authenticated;
create policy "ve as do cliente" on mensagens for select to authenticated
  using ((select interno.posso_ver_cliente(cliente_id)));
create policy "grava as do cliente" on mensagens for insert to authenticated
  with check ((select interno.posso_ver_cliente(cliente_id))
    and exists (select 1 from conversas c where c.id = conversa_id and c.cliente_id = mensagens.cliente_id));

alter table leituras enable row level security;
grant select, insert (conversa_id, cliente_id, modelo, resumo, mensagem_sugerida, duvidas, resposta, erro) on leituras to authenticated;
create policy "ve as do cliente" on leituras for select to authenticated
  using ((select interno.posso_ver_cliente(cliente_id)));
create policy "grava as do cliente" on leituras for insert to authenticated
  with check ((select interno.posso_ver_cliente(cliente_id))
    and exists (select 1 from conversas c where c.id = conversa_id and c.cliente_id = leituras.cliente_id));

alter table mudancas enable row level security;
grant select, insert (leitura_id, cliente_id, campo, valor_anterior, valor_novo, trecho, situacao, motivo) on mudancas to authenticated;
grant update (situacao, decidida_por, decidida_em) on mudancas to authenticated;
create policy "ve as do cliente" on mudancas for select to authenticated
  using ((select interno.posso_ver_cliente(cliente_id)));
create policy "grava as do cliente" on mudancas for insert to authenticated
  with check ((select interno.posso_ver_cliente(cliente_id))
    and exists (select 1 from leituras l where l.id = leitura_id and l.cliente_id = mudancas.cliente_id));
create policy "decide as do cliente" on mudancas for update to authenticated
  using ((select interno.posso_ver_cliente(cliente_id))) with check ((select interno.posso_ver_cliente(cliente_id)));

-- O histórico só é escrito pelos gatilhos e funções; ninguém apaga nem edita.
alter table eventos enable row level security;
grant select on eventos to authenticated;
create policy "ve o do cliente" on eventos for select to authenticated
  using ((select interno.posso_ver_cliente(cliente_id)));

-- A cota só muda pela função consumir_cota.
alter table uso_ia enable row level security;
grant select on uso_ia to authenticated;
create policy "ve o proprio uso" on uso_ia for select to authenticated
  using (perfil_id = (select auth.uid()) or (select interno.eu_sou_gestor()));
