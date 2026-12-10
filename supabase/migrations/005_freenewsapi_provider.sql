alter table public.news_articles
  drop constraint if exists news_articles_provider_check;

alter table public.news_articles
  add constraint news_articles_provider_check
  check (provider in ('gnews', 'newsdata', 'currents', 'freenewsapi', 'unknown'));
