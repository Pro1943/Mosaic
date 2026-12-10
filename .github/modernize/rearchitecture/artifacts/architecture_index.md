# Architecture Index

## Implementation Guide

This analysis covers two sibling repositories. Paths beginning `../mosaic-api/` resolve from the `mosaic` repository root. Read both repositories' source at those anchors as needed.

**This index is not the full contract. Do not implement from this file alone; follow the artifact paths below.**

### Global artifacts

- `unit_graph.yaml`
  - Who reads: all design and implementation workers.
  - Use for: externally triggerable units, source anchors, API signatures, UI-to-API dependencies, and shared references.
  - How to consume: select the assigned `units[].name`; `source_anchors` identify evidence, not an instruction to rewrite every listed file.
- `shared_modules.yaml`
  - Who reads: workers whose unit has `shared_refs`.
  - Use for: shared code surface, exact field/method names, and advisory god-class/split candidates.
  - How to consume: filter `modules` by `used_by_units`; check each unit's `shared_refs[].used_fields` against the module's `fields`.
- `wire_contracts.yaml`
  - Who reads: API, browser integration, data-access, and provider integration workers.
  - Use for: HTTP request/response/error/auth shapes and external provider/AI/database interfaces.
  - How to consume: filter `contracts` where `unit` equals the assigned unit or `global`.
- `cross_unit_state.yaml`
  - Who reads: workers touching feed refresh, cache consumption, or ingestion status.
  - Use for: database-backed state exchanged across endpoint units.
  - How to consume: filter flows where `writer.unit` or `reader.unit` matches the assigned unit.
- `project-structure.md`
  - Who reads: planning, design, and feature-inventory workers.
  - Use for: repository boundary, layers, entrypoints, functional areas, and measured source counts.
- `tech-stack.md`
  - Who reads: planning and implementation workers.
  - Use for: existing runtime, framework, declared package versions, configuration surfaces, and runtime constraints.
- `data-model.md`
  - Who reads: workers touching persisted data or API records.
  - Use for: SQL-defined tables, keys, relationships, JSON cache payloads, and transaction evidence.
- `units/<unit>/behavior.yaml`
  - Who reads: implementation worker assigned to that unit.
  - Use for: observable effects, branches, error outcomes, and concurrency semantics.
- `units/<unit>/bindings.yaml`
  - Who reads: implementation worker assigned to that unit.
  - Use for: framework route wiring and runtime configuration.
- `units/<unit>/unit_decomposition.yaml`
  - Who reads: design worker.
  - Use for: candidate splits only; every file has `commit: false`.

No `migration_boundary.yaml` is produced: the request asked for analysis, not a rewrite/migration, and supplied no target acceptance criteria or cleanup intent. No `seams.yaml` is produced: there is no declared partial-migration cut or frozen side. The current browser/API REST boundary is documented in `wire_contracts.yaml`.

## Implementation Guide by unit

### Web unit: `web-home`

- External trigger: `GET /`.
- Must read: `units/web-home/behavior.yaml` (observable landing/probe behavior), `units/web-home/bindings.yaml` (Next page/config wiring), and `units/web-home/unit_decomposition.yaml` (optional split candidates only).
- Relevant global rows: `wire_contracts.yaml` for `api-readiness`; `shared_modules.yaml` rows where `used_by_units` includes `web-home`; `cross_unit_state.yaml` rows touching `web-home` (none identified).
- Before DONE report: artifact paths read, preserved branches/effects, unresolved API dependency, and build/runtime verification evidence.

### Web unit: `web-news-feed`

- External trigger: `GET /news`.
- Must read: `units/web-news-feed/{behavior,bindings,unit_decomposition}.yaml`.
- Relevant global rows: `wire_contracts.yaml` for `api-home-status`, `api-home-feed`, and `api-home-more`; shared rows for `web-news-feed`; cross-unit flows touching its API dependencies.
- Before DONE report: polling/timeout/retry behavior, empty/loading/error states, pagination/cooldown behavior, artifacts read, and verification evidence.

### Web unit: `web-article-detail`

- External trigger: `GET /article/:topicId`.
- Must read: `units/web-article-detail/{behavior,bindings,unit_decomposition}.yaml`.
- Relevant global rows: wire rows for `api-topic-metadata`, `api-topic-comparison`, and `api-topic-narrative`; shared rows for `web-article-detail`; data contracts in `data-model.md`.
- Before DONE report: metadata navigation errors, independent comparison/narrative outcomes, insufficient-source behavior, preserved output fields, and verification evidence.

### Web unit: `web-error-page`

- External trigger: `GET /error?code=&message=`.
- Must read: `units/web-error-page/{behavior,bindings,unit_decomposition}.yaml`.
- Relevant global rows: shared shell/theme/error-boundary/button modules for `web-error-page`.
- Before DONE report: query defaults, navigation/retry behavior, artifacts read, and verification evidence.

### API unit: `api-health`

- External trigger: `GET /health`.
- Must read: `units/api-health/{behavior,bindings,unit_decomposition}.yaml`.
- Relevant global rows: wire contract `api-health`; shared rows for `api-health` (none).
- Before DONE report: response and runtime wiring preserved, artifacts read, and endpoint/build verification evidence.

### API unit: `api-readiness`

- External trigger: `GET /api/ready`.
- Must read: `units/api-readiness/{behavior,bindings,unit_decomposition}.yaml`.
- Relevant global rows: wire contract `api-readiness`; shared Supabase client row for `api-readiness`.
- Before DONE report: status codes, body, DB probe cadence, artifacts read, and verification evidence.

### API unit: `api-home-feed`

- External trigger: `GET /api/home?segment=...`.
- Must read: `units/api-home-feed/{behavior,bindings,unit_decomposition}.yaml`.
- Relevant global rows: wire contract `api-home-feed`; shared pipeline/database/error-config rows; state flows written by `api-home-feed`.
- Before DONE report: chunk, freshness, sync/background refresh, response, cache headers, artifacts read, and verification evidence.

### API unit: `api-home-status`

- External trigger: `GET /api/home/status`.
- Must read: `units/api-home-status/{behavior,bindings,unit_decomposition}.yaml`.
- Relevant global rows: wire contract `api-home-status`; pipeline/database/Supabase rows; ingestion-lease flow in `cross_unit_state.yaml`.
- Before DONE report: lock interpretation, debounce, status/error body, artifacts read, and verification evidence.

### API unit: `api-home-more`

- External trigger: `GET /api/home/more?offset=n`.
- Must read: `units/api-home-more/{behavior,bindings,unit_decomposition}.yaml`.
- Relevant global rows: wire contract `api-home-more`; pipeline/error-config rows; shared cache flow in `cross_unit_state.yaml`.
- Before DONE report: offset semantics, processing response/background generation, artifacts read, and verification evidence.

### API unit: `api-topic-metadata`

- External trigger: `GET /api/topics/:topicId`.
- Must read: `units/api-topic-metadata/{behavior,bindings,unit_decomposition}.yaml`.
- Relevant global rows: wire contract `api-topic-metadata`; database/error-config rows; topic/article relations in `data-model.md`.
- Before DONE report: response shape, missing-topic/error behavior, cache headers, artifacts read, and verification evidence.

### API unit: `api-topic-comparison`

- External trigger: `GET /api/topics/:topicId/comparison`.
- Must read: `units/api-topic-comparison/{behavior,bindings,unit_decomposition}.yaml`.
- Relevant global rows: wire contract `api-topic-comparison`; pipeline/rate-limiter/error-config rows; comparison cache/schema.
- Before DONE report: rate-limit/error contracts, cached/single-flight generation, artifacts read, and verification evidence.

### API unit: `api-topic-narrative`

- External trigger: `GET /api/topics/:topicId/narrative`.
- Must read: `units/api-topic-narrative/{behavior,bindings,unit_decomposition}.yaml`.
- Relevant global rows: wire contract `api-topic-narrative`; pipeline/rate-limiter/error-config rows. Narrative generation obtains comparison data internally through the shared pipeline; it does not call the comparison HTTP route.
- Before DONE report: rate-limit/error contracts, comparison-before-narrative ordering, metric calculation, artifacts read, and verification evidence.

### API unit: `api-flush-cache`

- External trigger: `POST /api/maintenance/flush-cache`.
- Must read: `units/api-flush-cache/{behavior,bindings,unit_decomposition}.yaml`.
- Relevant global rows: wire contract `api-flush-cache`; shared Supabase client row; cache table definitions in `data-model.md`.
- Before DONE report: auth modes, 24-hour decision, selected cache tables, artifacts read, and verification evidence.

### API unit: `api-flush-articles`

- External trigger: `POST /api/maintenance/flush-articles`.
- Must read: `units/api-flush-articles/{behavior,bindings,unit_decomposition}.yaml`.
- Relevant global rows: wire contract `api-flush-articles`; database/Supabase shared rows; article/topic cascade relationships in `data-model.md`.
- Before DONE report: auth modes, 31-day cutoff/500-row limit, pruning effects, artifacts read, and verification evidence.
