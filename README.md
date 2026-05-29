# Temp-Monitor

A web app for **monitoring temperature and climate data** — pulls from external climate / weather APIs, handles rate-limited and missing data gracefully, and presents the results in a clean dashboard.

**Live app:** [replit.com/@robertdickinson/Temp-Monitor](https://replit.com/@robertdickinson/Temp-Monitor)

---

## What it does

Temp-Monitor fetches temperature and related climate data from third-party APIs and visualizes it in the browser. The focus is on the **practical realities** of working with public climate data:

- APIs are **rate-limited** — the server backs off and surfaces clear messages instead of crashing.
- Records often have **gaps** — missing data is handled explicitly rather than silently dropped or zero-filled.
- New climate-data tools and bug fixes have been added iteratively (see commit history).

The result is a small, dependable temperature dashboard you can point at a location and trust to show what's actually there.

---

## Features

- **Climate data dashboard** — temperature time series and related metrics.
- **Robust API integration** — graceful handling of rate limits and partial outages.
- **Missing-data handling** — gaps are flagged, not faked.
- **Modular client/server/shared layout** — typed end-to-end.
- **Replit-ready** — single-click run via the `.replit` config.

---

## Tech stack

| Layer       | Technology |
|-------------|------------|
| Frontend    | React + Vite + TypeScript |
| Charts      | Recharts / Plotly (via the chart component layer) |
| UI          | Tailwind CSS + component registry (`components.json`) |
| Backend     | Node.js + Express (`server/`) |
| Database    | Drizzle ORM (`drizzle.config.ts`) for any caching / persistence |
| Shared code | `shared/` types & schema |
| Scripts     | `script/` for utility / data-pull tasks |
| Hosting     | Replit (`.replit` config) |

---

## Repository structure

```text
Temp-Monitor/
├── client/              # React + Vite frontend (dashboard, charts, controls)
├── server/              # Express API, climate-data fetchers, rate-limit handling
├── shared/              # Shared types & schema
├── script/              # Utility scripts (data pulls, backfills)
├── attached_assets/     # Reference images and assets
├── components.json      # UI component registry
├── HANDOVER.md          # Architecture / handover notes
├── package.json         # Scripts and dependencies
└── .replit              # Replit run/deploy configuration
```

See [`HANDOVER.md`](./HANDOVER.md) for detailed design and architecture notes.

---

## Getting started

### Prerequisites

- Node.js 18+
- npm (or pnpm / yarn)
- API key for your chosen climate / weather provider (configure via `.env`)

### Clone the repo

```bash
git clone https://github.com/SWMMEnablement/Temp-Monitor.git
cd Temp-Monitor
```

### Install dependencies

```bash
npm install
```

### Configure environment

Create a `.env` file with at least:

```env
CLIMATE_API_KEY=your_api_key_here
# optional, depending on provider:
CLIMATE_API_BASE_URL=https://api.example.com
```

### Run in development

```bash
npm run dev
```

The Express server proxies API calls and serves the Vite-built client.

### Build for production

```bash
npm run build
npm start
```

---

## Usage

1. Open the app.
2. Choose a location (or accept the default).
3. The dashboard pulls temperature / climate data from the configured API.
4. Review the time series. Gaps in the data are shown explicitly.
5. If the API is rate-limited, you'll see a clear status message rather than a silent failure.

---

## Roadmap / ideas

- **Multi-location compare** — plot two or more locations side-by-side.
- **More climate variables** — humidity, precipitation, dew point, heat index.
- **Historical baselines** — overlay 30-year normals or anomaly bands.
- **Alerts** — threshold or anomaly-based notifications.
- **Local cache layer** — cache responses with Drizzle to soften rate-limit pressure.
- **CSV export** — download the visible time series.
- **SWMM5 / hydrology bridge** — export temperature / climate inputs in formats the rest of the SWMMEnablement tools can consume.

---

## About

Part of the **SWMMEnablement** organization — a set of small, focused tools that pair with SWMM5 hydraulic modeling work. Where the other repos focus on model inputs and outputs, Temp-Monitor focuses on **boundary-condition data** (temperature / climate) that drives those models.

Companion to:

- [SWMM5InpReader](https://github.com/SWMMEnablement/SWMM5InpReader) — inspect SWMM5 input files.
- [SWMM5ReportReader](https://github.com/SWMMEnablement/SWMM5ReportReader) — analyze SWMM5 report (`.RPT`) output.
- [Green-Infiltration](https://github.com/SWMMEnablement/Green-Infiltration) — interactive Green–Ampt infiltration explorer.

Built by **Robert Dickinson**.

## License

MIT
