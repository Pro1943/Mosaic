<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./public/mosaic-mark-dark.svg">
    <img src="./public/mosaic-mark.svg" width="64" alt="Mosaic">
  </picture>

  <h1>Mosaic</h1>
  <p><strong>Because one perspective never tells the whole story.</strong></p>
  <p>Compare how independent outlets report the same event. See shared claims, differences in framing, and the original coverage behind each story.</p>

  <p>
    <a href="https://mosaicnews-web.vercel.app"><strong>Open the app</strong></a>
    &nbsp;·&nbsp;
    <a href="https://github.com/pro1943/mosaic-api"><strong>Explore the API</strong></a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/Next.js-16.3-111111?style=flat-square" alt="Next.js 16.3">
    <img src="https://img.shields.io/badge/React-19-149eca?style=flat-square" alt="React 19">
    <img src="https://img.shields.io/badge/TypeScript-5.7-3178c6?style=flat-square" alt="TypeScript 5.7">
    <img src="https://img.shields.io/badge/Hosting-Vercel-111111?style=flat-square" alt="Hosted on Vercel">
  </p>
</div>

<p align="center">
  <img src="./images/lander-dark.png" width="100%" alt="Mosaic home page in dark mode">
</p>

## What Mosaic does

News coverage is shaped by choices: which facts lead, which voices are quoted, and what context receives attention. Mosaic brings reports about the same developing story together so readers can compare those choices without losing sight of the original sources.

The goal is not to decide which outlet is right. Mosaic organizes the available reporting to make common ground, distinct claims, and differences in emphasis easier to examine.

## Explore the experience

### Browse a multi-source feed

Story cards group recent coverage of the same event and show how many reporting outlets are represented. Load more stories as the feed updates.

<p align="center">
  <img src="./images/news-page.png" width="100%" alt="Mosaic news feed with grouped multi-source story cards">
</p>

### Compare the reporting

Open a story to review its sources, compare material claims, and read a synthesis of where coverage aligns or differs. Source-overlap metrics are calculated from the structured comparison data, and links lead back to the publisher coverage.

<p align="center">
  <img src="./images/article-page.png" width="100%" alt="Mosaic story comparison showing source overlap and publisher coverage">
</p>

### By the numbers

The landing page highlights a snapshot of Mosaic's stories compared, outlets covered, articles stored, and claims compared.

<p align="center">
  <img src="./images/live-states.png" width="100%" alt="Mosaic live statistics showing stories, outlets, articles, and claims">
</p>

### Choose a theme

The interface supports light and dark themes, with the mark and browser icon adapting to the selected appearance.

<p align="center">
  <img src="./images/lander-white.png" width="49%" alt="Mosaic home page in light mode">
  <img src="./images/lander-dark.png" width="49%" alt="Mosaic home page in dark mode">
</p>

## How it works

```text
Browser
  └─ Mosaic web app (this repository)
       └─ Mosaic API
            ├─ gathers and clusters recent coverage
            ├─ generates claim comparisons and narratives
            └─ returns story data to the web app
```

The web app is the reader-facing Next.js application. The separately deployed [Mosaic API](https://github.com/pro1943/mosaic-api) handles news ingestion, topic clustering, on-demand analysis, and data access. The API uses Supabase for persistence and configured AI and news providers behind its service boundary.

Full-text enrichment is requested when a story is opened, not while the feed is being assembled. When full text is unavailable for enough distinct outlets, the API can fall back to the provider summaries.

## Run locally

### Prerequisites

- Node.js 20 or newer
- pnpm 10 or newer
- A reachable Mosaic API instance

### Start the web app

```bash
git clone https://github.com/pro1943/mosaic.git
cd mosaic
pnpm install
```

Create a local environment file:

```powershell
Copy-Item .env.example .env.local
```

On macOS or Linux, use `cp .env.example .env.local`.

Set `NEXT_PUBLIC_MOSAIC_API_URL` in `.env.local` to the base URL of the API. For a local API running on port `3001`:

```env
NEXT_PUBLIC_MOSAIC_API_URL=http://localhost:3001
```

Start the frontend:

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000). The API URL is required by the browser-side client; use the deployed API URL or run the API locally. See the [Mosaic API repository](https://github.com/pro1943/mosaic-api) for its setup and configuration.

> [!IMPORTANT]
> `NEXT_PUBLIC_MOSAIC_API_URL` is included in the client bundle. It should contain only the API base URL—never API keys or other secrets.

## Project structure

| Path | Purpose |
| --- | --- |
| `app/` | Next.js routes, layouts, and global styles |
| `components/` | Landing page, news feed, article comparison, and shared UI |
| `components/ui/` | Reusable interface components |
| `lib/mosaic/` | API URL helpers and frontend data types |
| `public/` | Mosaic marks and browser assets |
| `images/` | Screenshots used in this README |

## Technology

| Area | Tools |
| --- | --- |
| Web application | Next.js App Router, React, TypeScript |
| Styling and components | Tailwind CSS, Base UI, shadcn |
| Icons and motion | Lucide React, Motion |
| Analytics | Vercel Analytics |
| Backend integration | Mosaic API |

## Commands

| Command | Description |
| --- | --- |
| `pnpm dev` | Start the development server |
| `pnpm typecheck` | Run the TypeScript compiler without emitting files |
| `pnpm build` | Create an optimized production build |
| `pnpm start` | Serve the production build |

## What's Next

These are proposed directions, not release commitments. Priorities may change as Mosaic evolves.

- **Strengthen the core experience:** Add automated browser coverage for feed loading, pagination, story comparison, and enrichment-fallback states.
- **Improve accessibility and mobile use:** Review keyboard navigation, screen-reader support, and dense comparison layouts on smaller screens.
- **Make discovery more flexible:** Explore filters for topics, time range, language, and source, alongside ways to save or share stories.

## License

Original project code is licensed under the [MIT License](./LICENSE). Third-party libraries, media, and trademarks remain subject to their respective licenses and terms.

<div align="center">
  <sub><a href="https://mosaicnews-web.vercel.app">Explore Mosaic</a></sub>
</div>
