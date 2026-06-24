# qSortBy — Smart Collection Sorting for Shopify

An embedded Shopify app that automatically re-orders collections using real storefront
signals (best sellers, CTR, revenue, inventory, trending velocity) and lets merchants
fine‑tune the order by hand. Built on the official Shopify Remix template with Polaris +
App Bridge, and designed against the **Built for Shopify** quality bar.

> **Status:** UI/UX prototype. Every screen is fully built and interactive, but data is
> **mocked** (see [`app/mock/data.ts`](app/mock/data.ts)) — there are no live Admin API
> calls yet. The shapes are designed so you can swap mocks for real Admin GraphQL queries
> without touching the UI.

---

## What it does

- **Smart sort** any collection by a chosen signal (best sellers, highest CTR, revenue,
  newest, most inventory, trending) over a configurable time window.
- **Manual order** with real drag‑and‑drop reordering (`@dnd-kit`), pinning, and pagination.
- **Per‑collection lifecycle** — `Live · Paused · Draft · Archived`, with a clean status
  pill + icon language shared across every table.
- **Preview & test** a sort as a dry run (current vs. proposed order with movement deltas)
  before it goes live.
- **Insights** — customer‑event debugging plus emotion / heatmap / journey analytics.
- **Onboarding, Plans & Billing, Settings** (localization, event tracking, product
  metadata coverage) — the full skeleton of a production app.

## Screens

| Area | What's there |
|---|---|
| **Dashboard** | KPI tiles, onboarding checklist, active rules |
| **Collections** | Source tabs + status filter, merged Sort column, thumbnails, sortable columns, per‑row actions; create flow opens a full detail page |
| **Collection detail** | Setup (plain‑language sort config + live "In plain words" overview), Manual order (drag/drop), Activity, Preview & test |
| **Segment Rules** | Rule list with `Running · Paused · Off` statuses |
| **Insights / Analytics** | Customer events, emotions, heatmap, journey |
| **Settings / Plans** | App config, Emotional AI toggle, Shopify managed pricing tiers |

## Tech stack

- [Remix](https://remix.run) (v2) + [Vite](https://vitejs.dev)
- [Shopify App Remix](https://shopify.dev/docs/api/shopify-app-remix) + [App Bridge](https://shopify.dev/docs/api/app-bridge)
- [Polaris](https://polaris.shopify.com) (v12) + [Polaris Icons](https://polaris.shopify.com/icons)
- [@dnd-kit](https://dndkit.com) for accessible drag‑and‑drop
- Prisma + SQLite for session storage
- TypeScript

---

## Running locally

### Option A — UI preview, no Shopify required ⚡

The fastest way to click through the whole app. No Partner account, no dev store, no CLI.

```bash
npm install
npm run preview      # → http://localhost:3000/preview
```

This renders the exact same Polaris screens in a plain browser (a sidebar replaces the
Shopify admin chrome). Great for design review and iteration. macOS users can also
double‑click [`start.command`](start.command).

### Option B — embedded in Shopify (real admin)

Requires the [Shopify CLI](https://shopify.dev/docs/api/shopify-cli) and a development store.

```bash
npm install -g @shopify/cli@latest
npm run dev          # = shopify app dev (opens a tunnel + installs on your dev store)
```

The embedded app lives under `/app/*`; the standalone preview mirrors it under `/preview/*`.

---

## Project structure

```
app/
  routes/
    app.*.tsx          # embedded (authenticated) routes  -> /app/*
    preview.*.tsx      # standalone preview routes         -> /preview/*
  components/          # shared Polaris views (one component, rendered in both contexts)
    statusBadge.tsx       # unified status pill + icon language
    StatusFilter.tsx      # dropdown checklist filter
    ProductSortTable.tsx  # drag-and-drop manual reorder + save bar + pagination
    AppSaveBar.tsx        # App Bridge SaveBar (embedded) / Polaris ContextualSaveBar (preview)
  mock/data.ts         # all mocked data — replace with Admin GraphQL when wiring real logic
```

Each page is a single shared component that takes a `basePath` prop, so the embedded
(`/app`) and preview (`/preview`) trees render identical UI with zero duplication.

## Wiring real data

The app authenticates with `authenticate.admin(request)` in every loader. To go live,
replace the functions in `app/mock/data.ts` with Admin GraphQL queries (e.g.
`collectionReorderProducts` for manual ordering on a manual‑sort collection) and keep the
same return shapes. The UI won't need to change.

## Built for Shopify notes

The foundation targets the BFS technical bar: embedded‑only, latest App Bridge,
session‑token auth, Polaris‑only UI, accessible drag‑and‑drop, and the contextual save‑bar
pattern. Remaining for launch: web‑vitals/performance budget, full i18n (the locale
switcher is mocked), and real Managed Pricing configuration in the Partner dashboard.

---

Built with [Claude Code](https://claude.com/claude-code).
