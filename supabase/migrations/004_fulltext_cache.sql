create table if not exists public.fulltext_cache (
  url text primary key,
  body text not null,
  fetched_at timestamptz not null default now()
);

create index if not exists fulltext_cache_fetched_at_idx
  on public.fulltext_cache(fetched_at);

alter table public.fulltext_cache enable row level security;

create table if not exists public.fulltext_request_limiter (
  id text primary key check (id = 'freenewsapi'),
  next_request_at timestamptz not null
);

insert into public.fulltext_request_limiter (id, next_request_at)
values ('freenewsapi', clock_timestamp())
on conflict (id) do nothing;

alter table public.fulltext_request_limiter enable row level security;

create or replace function public.reserve_fulltext_request_slot()
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  reserved_at timestamptz;
begin
  update public.fulltext_request_limiter
  set next_request_at = greatest(next_request_at, clock_timestamp()) + interval '500 milliseconds'
  where id = 'freenewsapi'
  returning next_request_at - interval '500 milliseconds' into reserved_at;

  if reserved_at is null then
    raise exception 'FreeNewsAPI request limiter is not initialized';
  end if;

  return reserved_at;
end;
$$;

revoke all on function public.reserve_fulltext_request_slot() from public, anon, authenticated;
grant execute on function public.reserve_fulltext_request_slot() to service_role;
