alter table public.study_source_chunks
  add column if not exists search_vector tsvector
  generated always as (to_tsvector('italian'::regconfig, coalesce(content, ''))) stored;

create index if not exists study_source_chunks_search_vector_idx
  on public.study_source_chunks using gin (search_vector);

create or replace function public.search_study_source_chunks(
  p_user_id uuid,
  p_workspace_id uuid,
  p_query text,
  p_source_ids uuid[] default null,
  p_match_count integer default 8
)
returns table (
  chunk_id uuid,
  source_id uuid,
  source_filename text,
  chunk_index integer,
  page_start integer,
  page_end integer,
  content text,
  rank_score real
)
language sql
stable
set search_path = public, pg_temp
as $$
  with query_data as (
    select websearch_to_tsquery(
      'italian'::regconfig,
      left(trim(coalesce(p_query, '')), 1000)
    ) as tsquery
  )
  select
    c.id as chunk_id,
    c.source_id,
    s.original_filename as source_filename,
    c.chunk_index,
    c.page_start,
    c.page_end,
    c.content,
    ts_rank_cd(c.search_vector, q.tsquery, 32) as rank_score
  from public.study_source_chunks c
  join public.study_sources s
    on s.id = c.source_id
   and s.workspace_id = c.workspace_id
   and s.user_id = c.user_id
  join public.study_workspaces w
    on w.id = c.workspace_id
   and w.user_id = c.user_id
  cross join query_data q
  where c.user_id = p_user_id
    and c.workspace_id = p_workspace_id
    and w.id = p_workspace_id
    and (coalesce(cardinality(p_source_ids), 0) = 0 or c.source_id = any(p_source_ids))
    and s.status in ('extracted', 'ready')
    and c.search_vector @@ q.tsquery
  order by rank_score desc, c.chunk_index asc
  limit least(greatest(coalesce(p_match_count, 8), 1), 12);
$$;

revoke all on function public.search_study_source_chunks(uuid, uuid, text, uuid[], integer)
  from public, anon, authenticated;
grant execute on function public.search_study_source_chunks(uuid, uuid, text, uuid[], integer)
  to service_role;
