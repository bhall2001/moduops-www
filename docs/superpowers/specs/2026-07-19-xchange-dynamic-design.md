# ModuOps Xchange — Dynamic Browser (Milestone 1)

**Date:** 2026-07-19
**Branch:** `feat/api-xchange`
**Status:** Approved design, ready for planning

## Problem

The `feat/api-xchange` branch currently ships **two overlapping implementations** of the Xchange module browser:

1. A **static** pipeline — `scripts/fetch-xchange-data.js` clones the xchange repo at build time, writes JSON into `static/xchange-data/`, and a Docusaurus plugin pre-generates one static route per module and per region. The React components `import` this JSON directly.
2. A **dynamic** FastAPI backend (`api/`) deployed to Lambda via SST, with granular read endpoints — but **nothing in the frontend calls it**. The injected `VITE_XCHANGE_API_URL` env var is never read.

The frontend runs entirely off static JSON; the API is effectively dead code. The owner-editing feature the project is heading toward (owners log in, edit their module data, changes flow back to the git repo as commits/PRs) is fundamentally incompatible with build-frozen static JSON.

## Goal

Consolidate on a **dynamic, API-backed** browser this milestone: the frontend fetches from the FastAPI backend at runtime so new modules and edits in the source repo appear on the site without a site rebuild or redeploy. Keep Docusaurus for docs, blog, and the Xchange shell. Remove the now-dead static pipeline. Lay the groundwork (a live API) for future owner-auth + write endpoints.

## Non-Goals (this milestone)

- Auth / owner login.
- Write endpoints / editing (future milestone; **git repo remains source of truth**, edits become GitHub commits/PRs).
- Changing how the API sources data (it clones the xchange repo on Lambda cold-start — unchanged here).
- API response caching / CDN.
- Migrating docs/blog off Docusaurus, or adopting TanStack Start/DB (evaluated and deferred — wrong scale for 66 read-only modules, ~300 KB; revisit only if the Xchange grows into a large live multi-user editing app).

## Context / Constraints

- **Dataset:** 66 modules, ~300 KB JSON total. Small enough to fetch the whole lightweight catalog once and browse/search client-side.
- **Docusaurus coupling is thin:** components are ~95% pure MUI + React; only touchpoints are `@theme/Layout`, `@docusaurus/Link`, `@docusaurus/router` (`useLocation`/`useHistory`). Portable if we ever migrate.
- React 19, Docusaurus 3.7, Node 22, pnpm monorepo. No frontend test harness exists yet.

## Architecture & Data Flow

Docusaurus hosts docs, blog, and the Xchange shell. The Xchange browser is a client-rendered SPA-within-Docusaurus that fetches from FastAPI at runtime.

```
Browser (/xchange/*)                    FastAPI (api.moduops.com)         moduops-xchange (GitHub)
────────────────────                    ─────────────────────────         ────────────────────────
XchangeHome  ─┐                          GET /modules       ──────────┐
RegionPage   ─┼─ useModuleList() ──────▶ (lightweight list) ◀─ lru_cache ─ git clone on cold start
ModulePage   ─┘  useModule(id) ────────▶ GET /modules/{id}  ──────────┘
```

- **First load of `/xchange`:** `useModuleList()` fetches `GET /modules` **once** into an in-memory array. Home listing, region tree, and search all run client-side against it (instant, no per-keystroke network).
- **Module detail:** `useModule(id)` fetches `GET /modules/{id}` for the heavy per-module payload.
- **Source of truth:** the git repo. The API clones it on Lambda cold-start (unchanged). Edits/new modules appear on the site after the API cache refreshes — no site rebuild, no redeploy.
- **Routing:** the plugin registers 3 catch-all routes (`/xchange`, `/xchange/module/:id`, `/xchange/region/*`) → existing components. SST `StaticSite` 404-fallback to `index.html` so direct-nav/refresh on a deep path loads the SPA shell.

## Components & Modules

### New: `moduops/src/components/XchangeBrowser/api/` (data layer)

- `client.ts` — thin `fetch` wrapper. Reads base URL from Docusaurus `customFields.xchangeApiUrl` (via `useDocusaurusContext`), falls back to `http://localhost:8000`. Builds URLs, does `fetch`, throws a typed error on non-2xx.
- `useModuleList.ts` — hook: fetches `GET /modules` once, returns `{ data, loading, error, refetch }`. Shared by Home + Region.
- `useModule.ts` — hook: fetches `GET /modules/{id}`, returns `{ data, loading, error, refetch }`. Used by ModulePage.
- `types.ts` — TS interfaces mirroring the API's Pydantic models (`ModuleListItem`, `ModuleFile`, region shape).

### Modified components (keep MUI internals; swap data source)

- `XchangeHome.tsx` — drop `import module-list.json`; call `useModuleList()`; render loading/error/empty states.
- `RegionPage.tsx` — same; derive region from `useLocation`, filter the in-memory list client-side (as it already does).
- `ModulePage.tsx` — drop `import modules.json`; call `useModule(id)`; loading/error/not-found states.

### Shared UI state components

- `<XchangeLoading />` — MUI skeleton/spinner.
- `<XchangeError onRetry />` — MUI `Alert` + retry button (calls the hook's `refetch`).

### Plugin

- `plugins/xchange-plugin/index.js` — gutted from ~110 lines to ~25: no `loadContent`, no per-item loops; just 3 `addRoute` calls (`/xchange`, `/xchange/module/:id`, `/xchange/region/*`).

### Removed (dead static pipeline)

- `scripts/fetch-xchange-data.js`
- `prebuild` / `fetch-xchange` npm scripts (root + moduops)
- static-data `.gitignore` lines (`moduops/static/xchange-data/`; keep `.xchange-data/` if still used by the API's local dev)
- JSON `import`s in the three components

The data layer lives beside the components (in `XchangeBrowser/api/`, not `src/api`) so the whole browser is one self-contained folder.

## Config & Infra

### `docusaurus.config.js`

```js
customFields: {
  xchangeApiUrl: process.env.XCHANGE_API_URL || 'http://localhost:8000',
},
```

Plugin entry (`'./src/plugins/xchange-plugin'`) and navbar "Xchange" link stay.

### `sst.config.ts`

Rename the injected env var to match (Vite prefix is inert in Docusaurus):

```js
environment: { XCHANGE_API_URL: api.url },
```

API Gateway routes, CORS, and domains unchanged. CORS already allows the site origins + `localhost:3000`; Docusaurus dev serves on `3000` ✓.

Add a `StaticSite` deep-link fallback so refresh on `/xchange/module/x` serves the shell (e.g. `errorPage: 'index.html'` / 404 → index.html per the SST v3 `StaticSite` API — **verify exact field name against SST v3 docs during implementation**).

## Error Handling

| State   | Trigger                    | UI                                                        |
| ------- | -------------------------- | -------------------------------------------------------- |
| Loading | fetch in flight            | `<XchangeLoading />` skeleton                             |
| Network / 5xx | API down / unreachable | `<XchangeError onRetry>` — "Couldn't load modules" + Retry |
| 404     | module id not in catalog   | existing "Module Not Found" + back-to-Xchange            |
| Empty   | list returns `[]`          | "No modules yet" empty-state                             |

## Testing & Verification

### Frontend harness: Vitest + React Testing Library

React 19 + ESM + Docusaurus aliases configure more cleanly under Vitest than Jest.

- Dev deps: `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `jsdom`, `@testing-library/user-event`.
- `moduops/vitest.config.ts` — jsdom env, globals on, alias stubs for `@docusaurus/*` and `@theme/*` so components import under test.
- Scripts: `test: "vitest run"`, `test:watch: "vitest"` in `moduops/`; wire root `pnpm test` to run both `test:api` and the frontend suite.

**Frontend tests:**

- `client.ts` — builds correct URLs from base; throws typed error on non-2xx; parses JSON. (`fetch` mocked.)
- `useModuleList` / `useModule` — loading → success transition; error state on rejected fetch; `refetch` recovers. (`renderHook`, mocked `fetch`.)
- `XchangeHome` — renders list from mocked hook; search filters client-side; loading skeleton and error+retry render for those states.
- `RegionPage` — filters list by region path from URL; renders region tree.
- `ModulePage` — renders detail from mocked `useModule`; not-found and error states.
- `<XchangeError onRetry>` — retry button invokes callback.

Mocking strategy: mock the `api/` hooks at the component boundary (component tests don't hit `fetch`); test real `fetch` only in `client`/hook tests. `useDocusaurusContext` and `useLocation` stubbed via config aliases.

### API tests (pytest — infra exists, `test:api`)

- `test_modules.py` — `GET /modules` list; filters (region/owner/state); pagination; `GET /modules/{id}` happy path + 404; `/modules/regions`; `/modules/by-region/{path}`.
- `test_search.py` — `q` scoring/ordering; min-length guard; filters.
- `test_health.py` — `/` and `/health`.
- Fixture: small sample data dir via `XCHANGE_DATA_PATH` + `clear_cache()` between tests.

## Definition of Done

- `pnpm typecheck` clean.
- `pnpm test:api` green **and** frontend `vitest run` green.
- Manual end-to-end flow verified against a live local API (`pnpm start:api` + `pnpm start:moduops`): home loads list, search filters, region tree navigates, module detail loads, and error→retry recovers.
- Static pipeline fully removed; `grep` confirms no `xchange-data` references remain in the frontend.

## Known Limitations (documented, out of scope)

- API clones the xchange repo on Lambda cold-start; first request after cold-start is slow. Fine at 66 modules.
- No API response caching / CDN yet.
- No auth / write endpoints — owner editing is a future milestone; git repo remains source of truth.

## Open Questions

- SST v3 `StaticSite` exact field for SPA 404-fallback — resolve against docs at implementation.
