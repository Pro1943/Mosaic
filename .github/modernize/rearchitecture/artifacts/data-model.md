# Data Model

Persistence is Supabase Postgres accessed directly by `mosaic-api` through `@supabase/supabase-js`. The schema is defined by SQL in `mosaic/supabase/migrations/`. No ORM/entity framework is present. `topic_id` and `article_id` are text keys; article IDs are generated from URLs, and topic IDs combine a slug with a stable hash.

## Persisted entities/tables

### `news_articles`

Declared in `001_mosaic_schema.sql`, extended by `002_article_provider.sql`.

| Column | Type / rule |
|---|---|
| `id` | `text` primary key |
| `source` | `text not null` |
| `headline` | `text not null` |
| `author` | nullable `text` |
| `published_at` | nullable `timestamptz` |
| `body` | `text not null` |
| `url` | `text not null unique` |
| `category` | `text not null`, default `world`, constrained to `world`, `economy`, `sports`, `others` |
| `created_at`, `updated_at` | `timestamptz not null`, default `now()` |
| `provider` | later-added `text not null`, default `unknown`, constrained to `gnews`, `newsdata`, `currents`, `unknown` |

Indexes cover `(category, published_at desc)` and `(provider, published_at desc)`.

### `topics`

| Column | Type / rule |
|---|---|
| `id` | `text` primary key |
| `category` | `text not null`, default `world`, constrained to the four category values above |
| `title_hint` | `text not null` |
| `created_at`, `updated_at` | `timestamptz not null`, default `now()` |

An index covers `(category, updated_at desc)`.

### `topic_articles`

Join table with `topic_id text not null` referencing `topics(id) on delete cascade`, `article_id text not null` referencing `news_articles(id) on delete cascade`, and `created_at timestamptz not null default now()`. `(topic_id, article_id)` is the composite primary key. This implements the many-to-many relation between topics and source articles.

### `homepage_story_cache`

`topic_id text` is the primary key and references `topics(id) on delete cascade`. Other fields: `category text not null default 'world'` (same category check), `neutral_headline text not null`, `snippet text not null`, `source_count integer not null`, `sources_preview jsonb not null`, `updated_at timestamptz not null default now()`. Migration `003_homepage_story_dates.sql` adds nullable `latest_published_at timestamptz`, backfills it from the maximum linked article publication time, deletes rows where no date can be computed, and adds a descending index. API reads sort by `latest_published_at desc`, then `source_count desc`.

### `article_extractions`

`topic_id text` primary key/reference to `topics(id) on delete cascade`; `extractions jsonb not null`; `updated_at timestamptz not null default now()`. The JSON value is stored as `{prompt_version, items}`; each item contains source, URL, headline, and typed claims.

### `comparison_cache`

`topic_id text` primary key/reference to `topics(id) on delete cascade`; `analysis jsonb not null`; `updated_at timestamptz not null default now()`. `analysis` contains a comparison result plus the API's prompt/cache version.

### `narrative_cache`

`topic_id text` primary key/reference to `topics(id) on delete cascade`; `analysis jsonb not null`; `updated_at timestamptz not null default now()`. `analysis` contains a narrative result plus the API's prompt/cache version.

### `ingestion_runs`

`id bigint generated always as identity primary key`; `category text not null default 'world'` with the category check; `status text not null` constrained to `success` or `failed`; nullable `details jsonb`; `finished_at timestamptz not null default now()`. An index covers `(category, finished_at desc)`. The API also represents a temporary ingestion lease as a recent failed-status row whose JSON `details.lock` is `true`.

## Relationships and ownership

- `topics` ↔ `news_articles`: many-to-many via `topic_articles`; deleting either parent cascades through the join rows.
- `topics` → `homepage_story_cache`, `article_extractions`, `comparison_cache`, `narrative_cache`: one topic to zero/one cache row per table; deleting a topic cascades those rows.
- News-provider ingestion, topic clustering, and all writes/reads are owned by `mosaic-api`; web screens consume API DTOs and do not query Postgres directly.
- The API's AI result and homepage-card structures are stored in JSONB rather than normalized child tables.

## Key entities

1. **News article** — normalized provider article and source attribution.
2. **Topic** — clustered event/story containing articles from distinct publishers.
3. **Topic/article link** — membership relation used to retrieve the source set.
4. **Homepage story cache** — compact headline/snippet/source preview presented in the feed.
5. **Article extraction** — cached source-by-source claim extraction.
6. **Comparison cache** — structured shared/conflicting claim analysis.
7. **Narrative cache** — reader-facing summary, sections, and computed overlap value.
8. **Ingestion run** — last successful fetch and transient refresh-lock records.

## Transaction boundaries

The inspected SQL migrations define tables, constraints, indexes, and data backfill; they do not declare explicit transaction boundaries. The application performs multi-step Supabase operations as separate client queries (article upsert, topic upsert, link upsert, cache invalidation). No application-level transaction API is visible in the inspected source, so atomicity across those steps is not established by this analysis.
