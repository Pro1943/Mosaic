# Project Structure

## Classification and repository boundary

Mosaic is a **full-stack product implemented as two independently deployed Next.js applications**, not a single monorepo. The current repository (`mosaic`) is the browser-facing web application; its sibling `mosaic-api` is the server/API application. Both use pnpm workspaces only for package-manager settings; neither workspace declares a multi-package layout.

The web app is deployed separately from the API and calls the API through a JSON/HTTP boundary. The web app's Next.js rewrite maps `/api/:path*` to `NEXT_PUBLIC_MOSAIC_API_URL` (or the configured deployed API fallback); the web UI also makes direct client fetches to that API base URL.

## Top-level modules and measured source-file counts

Counts are recursive source files under the named application directories; dependency, build-output, image, and generated directories are excluded.

| Repository | Area | Files | Responsibility |
|---|---:|---:|---|
| `mosaic` | `app/` | 7 | Next.js App Router routes, root layout, global styles, and global error boundary |
| `mosaic` | `components/` | 11 | Page client experiences, shared shell/theme, and local UI primitives |
| `mosaic` | `lib/` | 3 | API URL construction, browser-facing data types, and class-name helper |
| `mosaic` | `supabase/` | 3 | SQL schema migrations |
| `mosaic-api` | `app/` | 10 | HTTP route handlers and health route |
| `mosaic-api` | `lib/` | 9 | Provider ingestion, persistence, AI analysis, pipeline orchestration, and shared utilities |

The frontend's key files are `app/page.tsx`, `app/news/page.tsx`, `app/article/[topicId]/page.tsx`, `app/error/page.tsx`, `app/layout.tsx`, and `next.config.mjs`. The API's key files are its `app/api/**/route.ts` handlers, `app/health/route.ts`, and `lib/mosaic/{pipeline,db,news,ai}.ts`.

## Layers

### Web application

1. **Route/layout layer** — Next.js App Router page files compose the shared shell and page client components. The root layout provides metadata, global CSS, theme context, and production analytics.
2. **Presentation/state layer** — `components/*-client.tsx` owns client-side fetch, polling, error/loading state, and rendered page content. `components/mosaic-shell.tsx` and `components/theme-provider.tsx` provide cross-page UI.
3. **API access/type layer** — `lib/mosaic/api.ts` builds the configured API URL; `lib/mosaic/types.ts` describes response payloads. There is no frontend repository/service abstraction beyond these utilities.
4. **Database deployment assets** — `supabase/migrations/*.sql` define the shared persisted schema; the web application does not itself initialize a database client.

### API application

1. **HTTP adapter layer** — Next.js route handlers validate/interpret query and path inputs, apply endpoint-specific rate limits or maintenance authorization, call services, then shape JSON/status responses.
2. **Orchestration/domain layer** — `lib/mosaic/pipeline.ts` coordinates ingestion, topic/card refresh, cached comparison, and narrative generation.
3. **Provider/integration layer** — `lib/mosaic/news.ts` fetches and normalizes three news providers; `lib/mosaic/ai.ts` coordinates Gemini/Groq generation and validates generated JSON.
4. **Persistence layer** — `lib/mosaic/db.ts` issues Supabase queries for ingestion, topics, source articles, and caches; `lib/mosaic/supabase.ts` owns a lazily created service-role client.
5. **Shared utilities/configuration** — `env.ts`, `hash.ts`, `rateLimit.ts`, and `types.ts` provide environment/error helpers, IDs, process-local throttling, and data contracts.

No separate controller/service/repository package hierarchy exists; route handlers are adapters and the `lib/mosaic` modules combine the service and persistence responsibilities.

## Entry points and endpoints

### Web routes

| Route | Entry file | Role |
|---|---|---|
| `/` | `app/page.tsx` | Marketing/landing page; client probes API readiness |
| `/news` | `app/news/page.tsx` | News-feed client; polls API status, fetches stories, and requests more |
| `/article/[topicId]` | `app/article/[topicId]/page.tsx` | Story detail; loads topic metadata, comparison, and narrative |
| `/error` | `app/error/page.tsx` | Query-driven recoverable error screen |
| Global rendering failure | `app/error.tsx` | Next.js global error boundary |

### API routes

| HTTP route | Entry file | Role |
|---|---|---|
| `GET /health` | `app/health/route.ts` | Process liveness |
| `GET /api/ready` | `app/api/ready/route.ts` | Supabase readiness probe |
| `GET /api/home` | `app/api/home/route.ts` | Initial cached feed and refresh coordination |
| `GET /api/home/status` | `app/api/home/status/route.ts` | Feed freshness/refresh state |
| `GET /api/home/more` | `app/api/home/more/route.ts` | Offset-based additional cards |
| `GET /api/topics/:topicId` | `app/api/topics/[topicId]/route.ts` | Story metadata and source list |
| `GET /api/topics/:topicId/comparison` | `app/api/topics/[topicId]/comparison/route.ts` | Structured source comparison |
| `GET /api/topics/:topicId/narrative` | `app/api/topics/[topicId]/narrative/route.ts` | Reader-facing synthesis |
| `POST /api/maintenance/flush-cache` | `app/api/maintenance/flush-cache/route.ts` | Age-bounded stale cache cleanup |
| `POST /api/maintenance/flush-articles` | `app/api/maintenance/flush-articles/route.ts` | Delete older articles and prune topics |

There are no statically declared scheduled jobs or message consumers in either source tree. Maintenance routes are HTTP-triggered and are intended for authenticated server/cron callers.

## Functional areas

- **Landing and navigation** — product introduction, shared header/footer, and route navigation.
- **News discovery** — freshness state, cached story cards, pagination-by-offset, and on-demand card generation.
- **Topic reading and comparison** — metadata/source listing, source-claim extraction, cross-source comparison, and narrative presentation.
- **Ingestion and clustering** — parallel news-provider fetch, normalization/deduplication, recency filtering, headline-based topic clustering, and cleanup.
- **AI synthesis** — structured output generation, provider/model/key fallback, schema validation, and calculated source-overlap percentage.
- **Caching and persistence** — Supabase topic/article data and homepage/extraction/comparison/narrative caches.
- **Operations** — health/readiness endpoints and guarded maintenance cleanup.
- **Presentation preferences** — light/dark theme state persisted in browser local storage.

## Configuration and cross-project connections

- `package.json` in each repository defines independent Next.js development/build/start/typecheck commands and dependencies.
- Each `next.config.mjs` configures the app. The web config also owns API rewrites; the API config enables React strict mode.
- `.env.example` in `mosaic` documents `NEXT_PUBLIC_MOSAIC_API_URL`. `mosaic-api/.env.example` documents Supabase, news-provider, AI-provider, model, and cron-secret settings. Actual `.env` files were intentionally not read.
- `mosaic/supabase/migrations/*.sql` define the Supabase tables consumed by the API; no migration runner or ORM is declared in the inspected source.
- The API's `middleware.ts` handles API/health CORS behavior. `vercel.json` in the web repo is empty; deployment configuration is otherwise hosted outside these source trees.
