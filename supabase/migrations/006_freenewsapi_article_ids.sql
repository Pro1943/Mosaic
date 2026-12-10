alter table public.news_articles
  add column if not exists provider_article_id text,
  add column if not exists provider_original_url text;

create unique index if not exists news_articles_freenewsapi_article_id_idx
  on public.news_articles(provider_article_id)
  where provider = 'freenewsapi' and provider_article_id is not null;
