# Technology Stack

Scope: existing source in `mosaic` and its sibling `mosaic-api`. Dependency versions below are the declared `package.json` ranges/values, not a separately resolved inventory of transitive packages.

## Languages and runtime

- **Language:** TypeScript for application source; JavaScript ESM for Next.js configuration; SQL for Supabase migrations; CSS with Tailwind directives in the frontend.
- **Runtime:** Node.js. Both READMEs state Node.js 20+ and pnpm 10+; neither `package.json` declares an `engines` range.
- **Compiler:** TypeScript 5.7.3 in both repositories. Strict checking and `noEmit` are enabled; frontend target is ES6, API target ES2017, and both use `moduleResolution: bundler`.
- **Framework/runtime:** Next.js 16.3.3, React 19 (frontend `^19`; API `^19.0.0`), React DOM 19.
- No JVM, Python, Go, Rust, native compilation, or separate command-line runtime is present.

## Frontend dependencies (`mosaic/package.json`)

| Package | Declared version | Use evidenced in source |
|---|---:|---|
| `next` | `16.3.3` | App Router, route/layout conventions, rewrites, client navigation |
| `react`, `react-dom` | `^19`, `^19` | UI and client state |
| `@base-ui/react` | `^1.5.0` | Accessible button primitive |
| `class-variance-authority` | `^0.7.1` | Button variants |
| `clsx` | `^2.1.1` | Conditional classes |
| `tailwind-merge` | `^3.3.1` | Utility-class conflict resolution |
| `shadcn` | `^4.11.0` | Component tooling/design system dependency |
| `tailwindcss` | `^4.3.3` | Utility CSS |
| `@tailwindcss/postcss` | `^4.3.3` | Tailwind PostCSS integration |
| `postcss` | `^8.5` | CSS processing |
| `tw-animate-css` | `^1.4.0` | Animation CSS |
| `motion` | `^13.4.0` | UI animation |
| `lucide-react` | `^1.16.0` | Icons |
| `next-themes` | `^0.4.6` | Declared, but the inspected application implements its own theme context/local-storage behavior |
| `@vercel/analytics` | `1.6.1` | Production-only analytics component |
| `typescript` | `5.7.3` | Compiler/type checker |
| `@types/node`, `@types/react`, `@types/react-dom` | `^24`, `^19`, `^19` | Type declarations |

## API dependencies (`mosaic-api/package.json`)

| Package | Declared version | Use evidenced in source |
|---|---:|---|
| `next` | `16.3.3` | App Router route handlers, middleware, deferred `after()` work |
| `react`, `react-dom` | `^19.0.0` | Required by the Next.js application |
| `@supabase/supabase-js` | `^2.116.0` | Supabase Postgres access through the JavaScript client |
| `@google/genai` | `^2.22.0` | Gemini structured generation |
| `zod` | `^4.6.2` | AI JSON response validation and JSON-schema conversion |
| `typescript` | `5.7.3` | Compiler/type checker |
| `@types/node`, `@types/react`, `@types/react-dom` | `^24.0.0`, `^19.0.0`, `^19.0.0` | Type declarations |

The API also calls Groq's OpenAI-compatible chat-completions HTTP endpoint with `fetch`; no separate Groq SDK is declared. News integrations call GNews, NewsData.io, and Currents HTTP APIs directly.

## Framework configuration and runtime behavior

- Both apps use Next.js App Router file conventions. API handlers select the Node.js runtime and force dynamic execution.
- Both repositories have independent pnpm lockfiles. `mosaic/pnpm-workspace.yaml` excludes Next.js packages from pnpm's minimum-release-age policy; the API worktree's `pnpm-workspace.yaml` has `allowBuilds` entries disabling build scripts for `@google/genai` and `protobufjs`. The API workspace file was already untracked when analysis began and was not changed.
- The web app uses Tailwind CSS 4 through `postcss.config.mjs`, with design tokens and light/dark CSS variables in `app/globals.css`.
- API middleware applies CORS rules to `/api/:path*` and `/health`. The web app maps API paths to the API host using a Next.js rewrite; its client components also construct API URLs from the public environment variable.
- Supabase is used directly; no ORM, migration framework dependency, or API schema generator is declared. Schema evolution is represented by SQL under the web repository's `supabase/migrations/`.
- The API uses an in-memory sliding-window rate limiter and an in-memory single-flight map for comparison/narrative generation. Those states are process-local.
- Background processing uses Next.js `after()` for feed refresh/card generation, and `Promise.allSettled`/bounded worker concurrency for provider and card work.

## Environment/configuration surfaces

- Web: `NEXT_PUBLIC_MOSAIC_API_URL`; if absent, the rewrite code has a deployed API fallback, while the browser URL helper throws if called without the variable. `.env.example` contains only a placeholder.
- API: Supabase URL/service-role key; GNews, NewsData.io, Currents keys; Gemini key(s); optional Groq key(s); AI provider/model lists; `CRON_SECRET`; `ALLOWED_ORIGINS`.
- API `lib/mosaic/env.ts` treats Supabase credentials, Gemini primary key, and all three news-provider keys as required through `getEnv`; Groq credentials and model/provider options are optional reads.
- The checked-in `.env.example` files contain placeholders only. Actual local `.env` files were not inspected.

## Observed configuration interaction

The web README says the deployed API is used when `NEXT_PUBLIC_MOSAIC_API_URL` is omitted, and `next.config.mjs` does supply that fallback for rewrites. However, the page clients call `lib/mosaic/api.ts`, whose `getApiBaseUrl()` throws when the variable is missing; those browser requests use the direct base URL rather than the relative rewrite path. Thus the rewrite fallback does not, by itself, satisfy the client helper's requirement. This is an observed configuration mismatch, not a runtime test result.

## Deprecated/end-of-life status

No dependency advisory or end-of-life determination was performed. Static source inspection did not establish a deprecated API or a runtime-version incompatibility. The manifests and READMEs identify the declared versions/requirements above; current support status needs a separate time-sensitive dependency audit.
