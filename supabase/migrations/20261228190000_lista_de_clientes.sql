-- RN-34: a lista de clientes filtrada, ordenada e dividida em páginas no banco.
-- Uma chamada só devolve a página, o total, os números do topo e quantos clientes cada filtro traria.
-- Roda com a permissão de quem pede (security invoker): a RLS decide quem aparece, como em qualquer consulta.
--
-- Sem índice novo, de propósito. Os números do topo e as contagens leem todos os clientes que a pessoa
-- pode ver, então um índice não encurta a leitura; e, com RLS, a busca por trecho de texto não usa índice
-- de trigrama. O índice por consultor, que já existe, atende o consultor.

-- Para comparar textos sem ligar para acento nem maiúscula, como semAcento do motor.
create function interno.sem_acento(p_texto text) returns text
language sql immutable parallel safe as $$
  select translate(lower(p_texto), 'áàâãäéèêëíìîïóòôõöúùûüçñ', 'aaaaaeeeeiiiiooooouuuucn')
$$;
revoke execute on function interno.sem_acento(text) from public;
grant execute on function interno.sem_acento(text) to authenticated;

create function public.lista_de_clientes(p jsonb default '{}') returns jsonb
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
      nullif(p ->> 'desde', '')::date as desde,
      nullif(p ->> 'ate', '')::date as ate,
      coalesce(nullif(p ->> 'parados', '')::int, 0) as parados,
      coalesce(p ->> 'ordem', 'recentes') as ordem,
      greatest(1, coalesce((p ->> 'pagina')::int, 1)) as pagina,
      least(5000, greatest(1, coalesce((p ->> 'por')::int, 25))) as por
  ),
  todos as materialized (
    select
      c.id, c.consultor_id, c.nome, c.telefone, c.cidade, c.uf, c.veiculo_marca, c.veiculo_modelo, c.veiculo_ano, c.objecoes,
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
        and (d.desde is null or t.cadastro >= d.desde)
        and (d.ate is null or t.cadastro <= d.ate)
        and (d.parados = 0 or t.dias >= d.parados)
        and (d.q = ''
          or strpos(interno.sem_acento(concat_ws(E'\n', t.nome, t.cidade, t.veiculo_marca, concat_ws(' ', t.veiculo_modelo, t.veiculo_ano), array_to_string(t.objecoes, E'\n'))), d.q) > 0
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
        'proximoPasso', e.proximo_passo, 'proximoContatoEm', e.proximo_contato_em,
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
    -- As opções de cidade e modelo: as 100 mais comuns da carteira. O filtro também aceita texto livre.
    'cidades', (select coalesce(jsonb_object_agg(x.cidade, x.n), '{}') from (
      select m.cidade, count(*) as n from marcados m where m.cidade is not null group by 1 order by 2 desc, 1 limit 100) x),
    'modelos', (select coalesce(jsonb_object_agg(x.modelo, x.n), '{}') from (
      select m.veiculo_modelo as modelo, count(*) as n from marcados m where m.veiculo_modelo is not null group by 1 order by 2 desc, 1 limit 100) x)
  )
$$;

revoke execute on function public.lista_de_clientes(jsonb) from public, anon;
grant execute on function public.lista_de_clientes(jsonb) to authenticated;
