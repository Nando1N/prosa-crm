-- A ficha completa, a foto de cada pessoa e as conversas do Prosa separadas por assunto.
-- Só acrescenta: nenhuma coluna ou linha existente é apagada.
--
-- Formas normais: cada coluna guarda um valor só (1FN); marcador e outros veículos, que são vários por
-- cliente, têm tabela própria; na tabela de ligação só há as duas chaves (2FN); o nome e a cor do marcador
-- moram no marcador, e não em cada cliente (3FN).

-- 1. O cliente. -----------------------------------------------------------------------------------
alter table public.clientes
  add column email text check (email ~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$' and length(email) <= 120),
  -- Placa antiga (ABC1234) ou Mercosul (ABC1D23), sem traço. Não é única: o carro pode trocar de dono.
  add column veiculo_placa text check (veiculo_placa ~ '^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$'),
  add column veiculo_cor text check (length(veiculo_cor) <= 30),
  add column veiculo_uso text check (veiculo_uso in ('particular', 'aplicativo', 'trabalho')),
  -- De onde o cliente veio.
  add column origem text check (origem in ('whatsapp', 'indicacao', 'instagram', 'facebook', 'google', 'site', 'evento', 'outro')),
  add column observacoes text check (length(observacoes) <= 1000),
  add column proximo_contato_hora time;

grant insert (email, veiculo_placa, veiculo_cor, veiculo_uso, origem, observacoes, proximo_contato_hora) on public.clientes to authenticated;
grant update (email, veiculo_placa, veiculo_cor, veiculo_uso, origem, observacoes, proximo_contato_hora) on public.clientes to authenticated;

-- RN-09: hora sem dia não existe. Fechar, perder ou tirar a data leva a hora junto, venha de onde vier.
create function interno.hora_acompanha_o_dia() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.proximo_contato_em is null then
    new.proximo_contato_hora := null;
  end if;
  return new;
end $$;
-- Os gatilhos rodam em ordem alfabética: este vem depois de antes_de_mudar_cliente, que limpa a data.
create trigger hora_acompanha_o_dia before insert or update on public.clientes
  for each row execute function interno.hora_acompanha_o_dia();

-- 2. Outros veículos do cliente (1:N). O principal, que a IA e a FIPE usam, continua na ficha. --------
create table public.veiculos (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references public.clientes (id) on delete cascade,
  marca text check (length(marca) <= 80),
  modelo text not null check (btrim(modelo) <> '' and length(modelo) <= 80),
  ano int check (ano between 1950 and 2100),
  placa text check (placa ~ '^[A-Z]{3}[0-9][A-Z0-9][0-9]{2}$'),
  criado_em timestamptz not null default now()
);
create index veiculos_cliente_idx on public.veiculos (cliente_id);
alter table public.veiculos enable row level security;
revoke all on public.veiculos from anon, authenticated;
grant select, delete, insert (cliente_id, marca, modelo, ano, placa) on public.veiculos to authenticated;
create policy "ve os do cliente" on public.veiculos for select to authenticated using ((select interno.posso_ver_cliente(cliente_id)));
create policy "acrescenta no cliente" on public.veiculos for insert to authenticated with check ((select interno.posso_ver_cliente(cliente_id)));
create policy "tira do cliente" on public.veiculos for delete to authenticated using ((select interno.posso_ver_cliente(cliente_id)));

-- 3. Marcadores (N:N). O gestor cuida da lista; quem atende marca os seus clientes. ------------------
create table public.marcadores (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (btrim(nome) = nome and length(nome) between 1 and 30),
  cor text not null default 'cinza' check (cor in ('cinza', 'verde', 'azul', 'amarelo', 'vermelho', 'roxo')),
  criado_em timestamptz not null default now()
);
create unique index marcadores_nome_unico on public.marcadores (lower(nome));
create table public.clientes_marcadores (
  cliente_id uuid not null references public.clientes (id) on delete cascade,
  marcador_id uuid not null references public.marcadores (id) on delete cascade,
  primary key (cliente_id, marcador_id)
);
-- A chave primária atende a busca pelo cliente; esta, o filtro da lista e o apagar de um marcador.
create index clientes_marcadores_marcador_idx on public.clientes_marcadores (marcador_id);

alter table public.marcadores enable row level security;
alter table public.clientes_marcadores enable row level security;
revoke all on public.marcadores, public.clientes_marcadores from anon, authenticated;
grant select, delete, insert (nome, cor), update (nome, cor) on public.marcadores to authenticated;
grant select, insert, delete on public.clientes_marcadores to authenticated;
create policy "todo mundo ve" on public.marcadores for select to authenticated using ((select interno.tem_acesso()));
create policy "gestor cria" on public.marcadores for insert to authenticated with check ((select interno.eu_sou_gestor()));
create policy "gestor muda" on public.marcadores for update to authenticated using ((select interno.eu_sou_gestor())) with check ((select interno.eu_sou_gestor()));
create policy "gestor apaga" on public.marcadores for delete to authenticated using ((select interno.eu_sou_gestor()));
create policy "ve os do cliente" on public.clientes_marcadores for select to authenticated using ((select interno.posso_ver_cliente(cliente_id)));
create policy "marca o cliente" on public.clientes_marcadores for insert to authenticated with check ((select interno.posso_ver_cliente(cliente_id)));
create policy "desmarca o cliente" on public.clientes_marcadores for delete to authenticated using ((select interno.posso_ver_cliente(cliente_id)));

-- 4. A foto de cada pessoa. O arquivo fica num depósito fechado, que só o servidor do Prosa lê; --------
--    a coluna diz se há foto e quando mudou, para o navegador buscar a nova.
alter table public.perfis add column foto_em timestamptz;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', false, 400000, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

-- 5. RN-38: as conversas com o Prosa, cada assunto na sua. ------------------------------------------
create table public.chats_do_prosa (
  id uuid primary key default gen_random_uuid(),
  perfil_id uuid not null default auth.uid() references public.perfis (id) on delete cascade,
  titulo text not null check (btrim(titulo) <> '' and length(titulo) <= 80),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index chats_do_prosa_perfil_idx on public.chats_do_prosa (perfil_id, atualizado_em desc);
alter table public.chats_do_prosa enable row level security;
revoke all on public.chats_do_prosa from anon, authenticated;
grant select, delete, insert (titulo), update (titulo) on public.chats_do_prosa to authenticated;
create policy "cada um ve os seus" on public.chats_do_prosa for select to authenticated using ((select interno.tem_acesso()) and perfil_id = (select auth.uid()));
create policy "cada um abre os seus" on public.chats_do_prosa for insert to authenticated with check ((select interno.tem_acesso()) and perfil_id = (select auth.uid()));
create policy "cada um renomeia os seus" on public.chats_do_prosa for update to authenticated
  using ((select interno.tem_acesso()) and perfil_id = (select auth.uid())) with check (perfil_id = (select auth.uid()));
create policy "cada um apaga os seus" on public.chats_do_prosa for delete to authenticated using ((select interno.tem_acesso()) and perfil_id = (select auth.uid()));

-- Apagar um chat não apaga a trilha de auditoria: as falas ficam, sem o chat.
alter table public.conversas_do_prosa add column chat_id uuid references public.chats_do_prosa (id) on delete set null;
create index conversas_do_prosa_chat_idx on public.conversas_do_prosa (chat_id, em) where chat_id is not null;
alter policy "cada um guarda as suas" on public.conversas_do_prosa
  with check ((select interno.tem_acesso()) and perfil_id = (select auth.uid())
    and (chat_id is null or exists (select 1 from public.chats_do_prosa c where c.id = chat_id and c.perfil_id = (select auth.uid()))));

create function interno.chat_foi_usado() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.chats_do_prosa set atualizado_em = new.em where id = new.chat_id;
  return new;
end $$;
create trigger chat_foi_usado after insert on public.conversas_do_prosa
  for each row when (new.chat_id is not null) execute function interno.chat_foi_usado();

-- O que já foi perguntado vira a primeira conversa de cada um.
with novos as (
  insert into public.chats_do_prosa (perfil_id, titulo, criado_em, atualizado_em)
  select perfil_id, 'Conversas de antes', min(em), max(em) from public.conversas_do_prosa group by perfil_id
  returning id, perfil_id
)
update public.conversas_do_prosa f set chat_id = n.id from novos n where n.perfil_id = f.perfil_id;

-- 6. RN-34: a lista também acha por placa e e-mail, filtra por marcador e traz a hora e os marcadores. ---
create or replace function public.lista_de_clientes(p jsonb default '{}') returns jsonb
language sql stable security invoker set search_path = '' as $$
  with pedido as (
    select
      (now() at time zone 'America/Sao_Paulo')::date as hoje,
      interno.sem_acento(coalesce(p ->> 'q', '')) as q,
      coalesce(p ->> 'digitos', '') as digitos,
      coalesce(p ->> 'etapa', '') as etapa,
      coalesce(p ->> 'temperatura', '') as temperatura,
      coalesce(p ->> 'situacao', '') as situacao,
      coalesce(p ->> 'consultor', '') as consultor,
      interno.sem_acento(coalesce(p ->> 'cidade', '')) as cidade,
      interno.sem_acento(coalesce(p ->> 'modelo', '')) as modelo,
      coalesce(p ->> 'marcador', '') as marcador,
      nullif(p ->> 'desde', '')::date as desde,
      nullif(p ->> 'ate', '')::date as ate,
      coalesce(nullif(p ->> 'parados', '')::int, 0) as parados,
      coalesce(p ->> 'ordem', 'recentes') as ordem,
      greatest(1, coalesce((p ->> 'pagina')::int, 1)) as pagina,
      least(5000, greatest(1, coalesce((p ->> 'por')::int, 25))) as por
  ),
  todos as materialized (
    select
      c.id, c.consultor_id, c.nome, c.telefone, c.email, c.veiculo_placa, c.proximo_contato_hora, c.cidade, c.uf, c.veiculo_marca, c.veiculo_modelo, c.veiculo_ano, c.objecoes,
      c.etapa, c.temperatura, c.proximo_passo, c.proximo_contato_em, c.ultima_conversa_em, c.criado_em, c.atualizado_em,
      (c.criado_em at time zone 'America/Sao_Paulo')::date as cadastro,
      c.etapa not in ('fechado', 'perdido') as ativo,
      -- RN-13: dias desde a última conversa, ou desde o cadastro se nunca houve conversa.
      d.hoje - (coalesce(c.ultima_conversa_em, c.criado_em) at time zone 'America/Sao_Paulo')::date as dias
    from public.clientes c cross join pedido d
  ),
  marcados as materialized (
    select t.*,
      -- RN-13: os mesmos limites de LIMITE_ESFRIANDO (src/motor/esfriando.ts); o teste de banco confere.
      t.ativo and (t.proximo_contato_em is null or t.proximo_contato_em <= d.hoje)
        and t.dias > case t.etapa when 'novo' then 1 when 'conversando' then 3 else 2 end as esfriando,
      -- Os filtros sem contagem por opção valem para tudo; os outros quatro ficam separados para contar cada um.
      (d.cidade = '' or interno.sem_acento(coalesce(t.cidade, '')) = d.cidade)
        and (d.modelo = '' or interno.sem_acento(coalesce(t.veiculo_modelo, '')) = d.modelo)
        and (d.marcador = '' or exists (select 1 from public.clientes_marcadores cm where cm.cliente_id = t.id and cm.marcador_id::text = d.marcador))
        and (d.desde is null or t.cadastro >= d.desde)
        and (d.ate is null or t.cadastro <= d.ate)
        and (d.parados = 0 or t.dias >= d.parados)
        and (d.q = ''
          or strpos(interno.sem_acento(concat_ws(E'\n', t.nome, t.email, t.cidade, t.veiculo_marca, concat_ws(' ', t.veiculo_modelo, t.veiculo_ano), array_to_string(t.objecoes, E'\n'))), d.q) > 0
          or strpos(lower(t.veiculo_placa), replace(d.q, '-', '')) > 0
          or (d.digitos <> '' and strpos(t.telefone, d.digitos) > 0)) as geral,
      d.etapa in ('', t.etapa) as na_etapa,
      d.temperatura in ('', t.temperatura) as na_temperatura,
      d.consultor in ('', t.consultor_id::text) as no_consultor
    from todos t cross join pedido d
  ),
  filtrados as materialized (
    select m.*,
      case d.situacao
        when '' then true
        when 'ativos' then m.ativo
        when 'atrasados' then m.ativo and m.proximo_contato_em < d.hoje
        when 'hoje' then m.ativo and m.proximo_contato_em = d.hoje
        when 'esfriando' then m.esfriando
        when 'sem_data' then m.ativo and m.proximo_contato_em is null
        else false
      end is true as na_situacao
    from marcados m cross join pedido d
    where m.geral
  ),
  achados as (select * from filtrados where na_etapa and na_temperatura and na_situacao and no_consultor),
  tamanho as (select count(*)::int as total from achados),
  pagina as (
    select least(d.pagina, greatest(1, ceil(t.total::numeric / d.por)::int)) as numero, d.por from pedido d cross join tamanho t
  ),
  escolhidos as (
    select a.*, row_number() over (
      order by
        case when d.ordem = 'busca' then strpos(' ' || interno.sem_acento(a.nome), ' ' || d.q) = 0 end,
        case when d.ordem = 'parados' then not a.ativo end,
        case when d.ordem = 'parados' then a.dias end desc nulls last,
        case when d.ordem = 'contato' then a.proximo_contato_em end nulls last,
        case when d.ordem = 'contato' then a.proximo_contato_hora end nulls last,
        case when d.ordem = 'conversa' then a.ultima_conversa_em end desc nulls last,
        case when d.ordem = 'recentes' then a.atualizado_em end desc,
        case when d.ordem = 'novos' then a.criado_em end desc,
        case when d.ordem = 'antigos' then a.criado_em end,
        case when d.ordem = 'temperatura' then array_position(array['quente', 'morno', 'frio'], a.temperatura) end,
        case when d.ordem = 'etapa' then array_position(array['novo', 'conversando', 'cotacao_enviada', 'negociando', 'fechado', 'perdido'], a.etapa) end,
        case when d.ordem = 'nome_za' then interno.sem_acento(a.nome) end desc,
        interno.sem_acento(a.nome),
        a.id
    ) as posicao
    from achados a cross join pedido d
  )
  select jsonb_build_object(
    'total', (select total from tamanho),
    'pagina', (select numero from pagina),
    'clientes', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', e.id, 'nome', e.nome, 'telefone', e.telefone, 'cidade', e.cidade, 'uf', e.uf,
        'marca', e.veiculo_marca, 'modelo', e.veiculo_modelo, 'ano', e.veiculo_ano,
        'etapa', e.etapa, 'temperatura', e.temperatura, 'consultorId', e.consultor_id,
        'proximoPasso', e.proximo_passo, 'proximoContatoEm', e.proximo_contato_em, 'proximoContatoHora', to_char(e.proximo_contato_hora, 'HH24:MI'), 'placa', e.veiculo_placa,
        'marcadores', coalesce((select jsonb_agg(jsonb_build_object('id', k.id, 'nome', k.nome, 'cor', k.cor) order by lower(k.nome))
          from public.clientes_marcadores cm join public.marcadores k on k.id = cm.marcador_id where cm.cliente_id = e.id), '[]'),
        'ultimaConversaEm', e.ultima_conversa_em, 'criadoEm', e.criado_em, 'esfriando', e.esfriando
      ) order by e.posicao)
      from escolhidos e cross join pagina g
      where e.posicao > (g.numero - 1) * g.por and e.posicao <= g.numero * g.por
    ), '[]'),
    -- Os números do topo: sempre a carteira inteira de quem pede, sem os filtros.
    'indicadores', (
      select jsonb_build_object(
        'total', count(*),
        'novosNoMes', count(*) filter (where m.cadastro >= date_trunc('month', d.hoje)::date),
        'quentes', count(*) filter (where m.ativo and m.temperatura = 'quente'),
        'frios', count(*) filter (where m.ativo and m.temperatura = 'frio'),
        'semData', count(*) filter (where m.ativo and m.proximo_contato_em is null),
        'hoje', count(*) filter (where m.ativo and m.proximo_contato_em = d.hoje),
        'atrasados', count(*) filter (where m.ativo and m.proximo_contato_em < d.hoje),
        'negociando', count(*) filter (where m.etapa = 'negociando')
      ) from marcados m cross join pedido d
    ),
    -- Quantos clientes cada opção traria, com os outros filtros valendo e sem contar o próprio.
    'contagem', jsonb_build_object(
      'etapa', (select coalesce(jsonb_object_agg(x.etapa, x.n), '{}') from (
        select f.etapa, count(*) as n from filtrados f where f.na_temperatura and f.na_situacao and f.no_consultor group by 1) x),
      'temperatura', (select coalesce(jsonb_object_agg(x.temperatura, x.n), '{}') from (
        select f.temperatura, count(*) as n from filtrados f where f.na_etapa and f.na_situacao and f.no_consultor group by 1) x),
      'consultor', (select coalesce(jsonb_object_agg(x.consultor_id, x.n), '{}') from (
        select f.consultor_id, count(*) as n from filtrados f where f.na_etapa and f.na_temperatura and f.na_situacao group by 1) x),
      'situacao', (select jsonb_build_object(
          'ativos', count(*) filter (where f.ativo),
          'atrasados', count(*) filter (where f.ativo and f.proximo_contato_em < d.hoje),
          'hoje', count(*) filter (where f.ativo and f.proximo_contato_em = d.hoje),
          'esfriando', count(*) filter (where f.esfriando),
          'sem_data', count(*) filter (where f.ativo and f.proximo_contato_em is null))
        from filtrados f cross join pedido d where f.na_etapa and f.na_temperatura and f.no_consultor)
    ),
    -- Quantos clientes da carteira levam cada marcador.
    'marcadores', (select coalesce(jsonb_object_agg(x.marcador_id, x.n), '{}') from (
      select cm.marcador_id, count(*) as n from public.clientes_marcadores cm join todos t on t.id = cm.cliente_id group by 1) x),
    -- As opções de cidade e modelo: as 100 mais comuns da carteira. O filtro também aceita texto livre.
    'cidades', (select coalesce(jsonb_object_agg(x.cidade, x.n), '{}') from (
      select m.cidade, count(*) as n from marcados m where m.cidade is not null group by 1 order by 2 desc, 1 limit 100) x),
    'modelos', (select coalesce(jsonb_object_agg(x.modelo, x.n), '{}') from (
      select m.veiculo_modelo as modelo, count(*) as n from marcados m where m.veiculo_modelo is not null group by 1 order by 2 desc, 1 limit 100) x)
  )
$$;
