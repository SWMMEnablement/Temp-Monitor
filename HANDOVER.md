# Climate Intelligence Tools — Handover Document

**Project Name:** Climate Intelligence Tools
**Last Updated:** March 16, 2026
**Live URL:** epanetquizzer.com
**Platform:** Replit (Node.js + React)

---

## 1. Project Overview

Climate Intelligence Tools is a suite of four interactive web applications for exploring and understanding climate data. It pulls historical temperature data from the Open-Meteo API and presents it through rich, interactive visualizations.

### The Four Tools

| Tool | Route | Purpose |
|------|-------|---------|
| **Climate Shift** | `/` | Visualize how a city's temperatures have changed across decades (1960s–2020s). Shows warming trends, seasonal analysis, and narrative explanations. |
| **Heat Island Explorer** | `/heat-island` | Compare urban vs. rural temperatures to measure heat island effects. Includes UHI intensity charts and contextual insights. |
| **Climate Match** | `/climate-match` | Set summer and winter temperature preferences, then scan 30 world cities to find the best climate matches with ranked scores. |
| **Explorer** | `/explorer` | Multi-city comparison tool for comparing up to 3 cities across different decades with radial, line, and table visualizations. |

### Design Philosophy
- **Never blank:** Every tool pre-loads with compelling default data so the user immediately sees value.
- **Narrative-driven:** Raw numbers are accompanied by plain-language explanations of what they mean.
- **CSV Export:** All specialized tools include CSV export with unit-aware formatting.

---

## 2. Tech Stack

### Frontend
| Technology | Version | Purpose |
|-----------|---------|---------|
| React | 18.3.x | UI framework |
| TypeScript | 5.6.3 | Type safety |
| Vite | 7.3.x | Build tool and dev server |
| Wouter | 3.3.x | Client-side routing (lightweight) |
| TanStack React Query | 5.60.x | Server state management and data fetching |
| Recharts | 2.15.x | Charts (LineChart, AreaChart, BarChart, RadarChart) |
| shadcn/ui | — | Component library (built on Radix UI primitives) |
| Tailwind CSS | 3.4.x | Utility-first styling |
| Lucide React | 0.453.x | Icon library |
| Framer Motion | 11.13.x | Animations (installed, lightly used) |

### Backend
| Technology | Version | Purpose |
|-----------|---------|---------|
| Node.js | — | Runtime |
| Express | 5.0.x | HTTP server |
| TypeScript | 5.6.3 | Type safety |
| Zod | 3.24.x | Schema validation |
| Drizzle ORM | 0.39.x | ORM (configured but not actively used — app uses in-memory storage) |

### External APIs
| API | Base URL | Purpose |
|-----|----------|---------|
| Open-Meteo Geocoding | `https://geocoding-api.open-meteo.com/v1/search` | City search / autocomplete |
| Open-Meteo Climate Archive | `https://archive-api.open-meteo.com/v1/archive` | Historical daily temperature data |

### Database
- **PostgreSQL** is configured via Drizzle ORM (`drizzle.config.ts` points to `DATABASE_URL`)
- **Current state:** The app does NOT actively use the database. All data comes from the Open-Meteo API with in-memory caching.
- The database infrastructure exists for future use (user accounts, saved comparisons, etc.)

---

## 3. Project Structure

```
/
├── client/                      # Frontend (React + Vite)
│   ├── index.html               # HTML entry point
│   └── src/
│       ├── main.tsx             # React entry point
│       ├── App.tsx              # Root component, routing, providers
│       ├── index.css            # Global styles, CSS variables, dark/light themes
│       ├── pages/
│       │   ├── climate-shift.tsx    # Climate Shift tool (default route /)
│       │   ├── heat-island.tsx      # Heat Island Explorer (/heat-island)
│       │   ├── climate-match.tsx    # Climate Match calculator (/climate-match)
│       │   ├── explorer.tsx         # Multi-city explorer (/explorer)
│       │   ├── home.tsx             # (unused legacy page)
│       │   └── not-found.tsx        # 404 page
│       ├── components/
│       │   ├── app-sidebar.tsx              # Navigation sidebar
│       │   ├── city-search.tsx              # City autocomplete search input
│       │   ├── city-slot.tsx                # City selection slot (Explorer)
│       │   ├── control-panel.tsx            # Explorer left panel
│       │   ├── decade-selector.tsx          # Decade dropdown
│       │   ├── temperature-type-selector.tsx # Avg/High/Low/FeelsLike toggle
│       │   ├── temperature-line-chart.tsx    # Line chart visualization
│       │   ├── temperature-polar-chart.tsx   # Radar/polar chart visualization
│       │   ├── temperature-data-table.tsx    # Data table visualization
│       │   ├── theme-toggle.tsx             # Dark/light mode toggle
│       │   ├── unit-toggle.tsx              # °F/°C toggle
│       │   ├── visualization-container.tsx  # Tabbed chart container (Explorer)
│       │   └── ui/                          # shadcn/ui component library
│       ├── hooks/
│       │   ├── use-mobile.tsx       # Mobile detection hook
│       │   └── use-toast.ts         # Toast notification hook
│       └── lib/
│           ├── queryClient.ts       # React Query client config
│           ├── theme-provider.tsx   # Dark/light theme context
│           └── utils.ts             # Utility functions (cn helper)
├── server/
│   ├── index.ts                 # Express server entry point
│   ├── routes.ts                # API route definitions
│   ├── storage.ts               # Storage interface (currently empty/unused)
│   ├── vite.ts                  # Vite dev server middleware
│   └── static.ts                # Production static file serving
├── shared/
│   └── schema.ts                # Shared types, Zod schemas, constants
├── package.json                 # Dependencies and scripts
├── tsconfig.json                # TypeScript configuration
├── tailwind.config.ts           # Tailwind CSS configuration
├── vite.config.ts               # Vite build configuration
├── drizzle.config.ts            # Drizzle ORM config (points to DATABASE_URL)
├── components.json              # shadcn/ui configuration
└── replit.md                    # Project documentation for AI agents
```

---

## 4. API Endpoints

### `GET /api/cities/search`
City autocomplete search.

**Query Parameters:**
| Param | Type | Required | Description |
|-------|------|----------|-------------|
| `q` | string | Yes | Search query (min 2 characters) |

**Response:** Array of city objects
```json
[
  {
    "id": 5128581,
    "name": "New York",
    "latitude": 40.7143,
    "longitude": -74.006,
    "country": "United States",
    "admin1": "New York"
  }
]
```

**Proxies to:** `https://geocoding-api.open-meteo.com/v1/search?name={q}&count=10&language=en&format=json`

---

### `GET /api/temperature`
Fetch monthly temperature averages for a location and decade.

**Query Parameters:**
| Param | Type | Required | Description |
|-------|------|----------|-------------|
| `latitude` | number | Yes | Latitude of the location |
| `longitude` | number | Yes | Longitude of the location |
| `decade` | string | Yes | One of: `1960s`, `1970s`, `1980s`, `1990s`, `2000s`, `2010s`, `2020s` |

**Response:** Array of 12 monthly temperature objects (one per month)
```json
[
  {
    "month": "Jan",
    "average": 1.2,
    "high": 4.5,
    "low": -2.1,
    "feelsLike": -0.8
  }
]
```

All temperatures are in **Celsius**. Frontend handles conversion to Fahrenheit.

**Caching:**
- Server-side in-memory `Map` cache
- Cache key: `{latitude.toFixed(4)}_{longitude.toFixed(4)}_{decade}`
- TTL: 30 minutes
- Purpose: Prevent Open-Meteo rate limiting

**Proxies to:** `https://archive-api.open-meteo.com/v1/archive` with daily fields:
- `temperature_2m_max`, `temperature_2m_min`, `temperature_2m_mean`
- `apparent_temperature_max`, `apparent_temperature_min`, `apparent_temperature_mean`

The server aggregates raw daily data into monthly averages across the full decade.

### Server-Side Validation
Routes use their own Zod schemas (defined in `server/routes.ts`, not imported from `shared/schema.ts`):
- `citySearchSchema`: validates `{ q: string (min 2 chars) }`
- `temperatureRequestSchema`: validates `{ latitude: string→float, longitude: string→float, decade: string }` (note: query params arrive as strings, so the server schema uses `.transform(parseFloat)` unlike the shared schema which expects numbers)

### Server Architecture Note
`server/index.ts` creates the HTTP server and passes it to `registerRoutes(httpServer, app)`. The function returns the same `httpServer` object. Vite dev middleware (or static file serving in production) is set up *after* routes, so the SPA catch-all doesn't intercept API requests.

---

## 5. Data Flow

```
User action (e.g., select city)
    ↓
React Query fires fetch to /api/temperature
    ↓
Express route checks in-memory cache
    ↓ (cache miss)
Fetch from Open-Meteo Archive API (full decade of daily data)
    ↓
calculateMonthlyAverages() aggregates daily → monthly
    ↓
Cache result in Map, return to client
    ↓
React Query caches client-side, component re-renders
    ↓
Recharts renders visualization
```

### How Each Tool Fetches Data

| Tool | Fetch Pattern |
|------|--------------|
| Climate Shift | 7 parallel requests (one per decade) for a single city |
| Heat Island | 2 parallel requests (urban + rural) for a single decade |
| Climate Match | 30 parallel requests (one per sample city) for 2020s decade only |
| Explorer | 1-3 requests (one per selected city+decade combination) |

---

## 6. Shared Types (shared/schema.ts)

```typescript
// Constants
monthNames: ["Jan", "Feb", ..., "Dec"]
decades: ["1960s", "1970s", "1980s", "1990s", "2000s", "2010s", "2020s"]
temperatureTypes: ["average", "high", "low", "feelsLike"]
cityColors: ["#f97316" (orange), "#22c55e" (green), "#a855f7" (purple), "#3b82f6" (blue), "#ef4444" (red)]

// Zod Schemas
citySearchResultSchema → CitySearchResult type
monthlyTemperatureSchema → MonthlyTemperature type
cityTemperatureDataSchema → CityTemperatureData type
temperatureRequestSchema → TemperatureRequest type

// Types
CitySearchResult { id: number, name: string, latitude: number, longitude: number, country: string, admin1?: string }
MonthlyTemperature { month: string, average: number, high: number, low: number, feelsLike: number }
CityTemperatureData { city: CitySearchResult, decade: string, temperatures: MonthlyTemperature[], color: string }
TemperatureRequest { latitude: number, longitude: number, decade: string }
SelectedCity (interface) { city: CitySearchResult, decade: string, color: string }
```

**Note:** The `TemperatureTypeSelector` component also renders a "Mean" button, but `mean` is not a field in `MonthlyTemperature` or included in `temperatureTypes`. This is a minor inconsistency — the Mean button will render but show 0 values since the data field doesn't exist.

---

## 7. Theming System

### Dark/Light Mode
- Controlled by `ThemeProvider` context (`client/src/lib/theme-provider.tsx`)
- Persisted to `localStorage` under key `theme`
- Toggle component in sidebar footer
- CSS variables defined in `client/src/index.css` under `:root` (light) and `.dark` (dark)
- Tailwind configured with `darkMode: ["class"]`

### CSS Variable System
Colors use HSL format without the `hsl()` wrapper: `--background: 224 30% 8%`
Referenced in Tailwind config as: `hsl(var(--background) / <alpha-value>)`

### Key Design Tokens
- `--elevate-1` / `--elevate-2`: Hover/active overlay colors
- `--card`, `--popover`, `--sidebar`: Surface colors with matching foreground/border variants
- `--primary`: Blue accent (`217 91% 60%`)
- Fonts: Inter (sans), JetBrains Mono (mono), Georgia (serif)

### Custom Utility Classes
- `.hover-elevate`: Adds a transparent overlay on hover via `::after` pseudo-element
- `.toggle-elevate`: Toggleable elevation state

### App Layout (App.tsx)
The root layout wraps everything in providers (ThemeProvider → QueryClientProvider → TooltipProvider → SidebarProvider) and uses a flex layout:
- Left: Collapsible `AppSidebar` (16rem expanded, 3rem collapsed)
- Right: Sticky header with `SidebarTrigger` button, then `<main>` with page routes
- Sidebar footer shows: ThemeToggle, Open-Meteo attribution link, "Last updated: Feb 11, 2026"

---

## 8. Component Architecture

### Page Components (self-contained)
Each page manages its own state, data fetching, and layout:

- **Climate Shift** (`climate-shift.tsx`): Default city is New York (id 5128581). Suggested cities: Los Angeles, London, Tokyo, Paris, Cape Town. Fetches all 7 decades in parallel, computes warming trends and narrative stats with seasonal analysis.
- **Heat Island** (`heat-island.tsx`): Default urban is Singapore (id 1880252), default rural is Reykjavik (id 3413829). Suggested pairs: NYC/Beacon, Phoenix/Wickenburg, London/Canterbury, Tokyo/Hakone. Computes UHI intensity per month.
- **Climate Match** (`climate-match.tsx`): 30 hardcoded sample cities (12 US, 18 international). Temperature preference sliders default to 70–85°F summer, 32–50°F winter. Scoring: starts at 100, deducts 5 per degree outside preference range. Fetches 2020s data for all 30 cities in parallel. US cities: New York, Los Angeles, Chicago, Miami, Denver, Seattle, Phoenix, Portland, San Francisco, Austin, Boston, Nashville. International: London, Paris, Tokyo, Sydney, Berlin, Barcelona, Toronto, Vancouver, Singapore, Dubai, Bangkok, Mexico City, Buenos Aires, Cape Town, Lisbon, Athens, Stockholm, Mumbai.
- **Explorer** (`explorer.tsx`): Uses ControlPanel sidebar with 3 CitySlot components, VisualizationContainer with tab switching (polar/line/table). No default cities — starts blank.

### Reusable Components
- `CitySearch`: Debounced autocomplete (300ms delay), dropdown results
- `UnitToggle`: °F/°C switch
- `DecadeSelector`: Dropdown for selecting decades
- `TemperatureTypeSelector`: Buttons for Average/FeelsLike/High/Low (note: component UI also defines a "Mean" option, but `shared/schema.ts` only lists 4 types)

### Visualization Components (Explorer-specific)
- `TemperaturePolarChart`: Radar/spider chart using Recharts RadarChart
- `TemperatureLineChart`: Line chart with freezing reference line
- `TemperatureDataTable`: HTML table with sticky month column

---

## 9. Build & Deploy

### Development
```bash
npm run dev
# Runs: NODE_ENV=development tsx server/index.ts
# Vite dev server runs as Express middleware with HMR
# Available at http://localhost:5000
```

### Production Build
```bash
npm run build
# 1. Vite builds frontend → dist/public/
# 2. esbuild bundles server → dist/index.cjs (CJS format, minified)

npm run start
# Runs: NODE_ENV=production node dist/index.cjs
# Serves static files from dist/public/
# SPA fallback: all non-API routes serve index.html
```

### Environment Variables
| Variable | Required | Description |
|----------|----------|-------------|
| `PORT` | No | Server port (defaults to 5000) |
| `DATABASE_URL` | No* | PostgreSQL connection string (*required only if using Drizzle/database features) |
| `SESSION_SECRET` | No | Express session secret (configured but sessions not actively used) |

### Deployment Notes
- Server binds to `0.0.0.0:5000` (required by Replit)
- Only port 5000 is exposed; all other ports are firewalled
- The same Express server handles both API routes and static file serving
- SPA routing: all non-`/api` paths fall through to `index.html`

---

## 10. Key Patterns & Conventions

### Temperature Conversion
All temperatures are stored and transmitted in **Celsius**. Conversion happens on the frontend:
```typescript
function convertTemp(celsius: number, toFahrenheit: boolean): number {
  if (toFahrenheit) return Math.round((celsius * 9) / 5 + 32);
  return Math.round(celsius * 10) / 10;
}
```

### Data Fetching
- React Query v5 (object form only: `useQuery({ queryKey, queryFn })`)
- Custom `queryFn` per component (not using global default fetcher for temperature data)
- `staleTime` ranges from 5-10 minutes depending on the tool
- Global defaults: `refetchOnWindowFocus: false`, `retry: false`, `staleTime: Infinity`

### CSV Export Pattern
Each tool that exports CSV uses the same approach:
1. Build CSV string from current data
2. Create `Blob` with `text/csv` MIME type
3. Create object URL, trigger download via temporary `<a>` element
4. Revoke object URL

### Test IDs
All interactive and meaningful UI elements have `data-testid` attributes:
- Pattern: `{type}-{description}` (e.g., `button-export-csv`, `text-page-title`)
- Dynamic: `{type}-{description}-{id}` (e.g., `button-city-result-5128581`)

---

## 11. Known Issues & Technical Debt

1. **No database usage**: PostgreSQL is configured but the app runs entirely on API calls + in-memory caching. No user data persistence.
2. **Rate limiting exposure**: Open-Meteo API has rate limits. The 30-minute server-side cache helps, but Climate Match's 30 parallel requests on each search can still hit limits.
3. **No shareable URLs**: App state (selected cities, decades, view mode) is not reflected in the URL. No deep linking.
4. **Explorer defaults to radial chart**: The polar/radar view is the default but less readable than the line chart for data comparison.
5. **No error boundaries**: API failures show generic error states; no retry UI.
6. **Duplicate `convertTemp` functions**: The temperature conversion function is copy-pasted in `climate-shift.tsx`, `heat-island.tsx`, `climate-match.tsx`, `temperature-line-chart.tsx`, and `temperature-polar-chart.tsx` instead of being shared from a utility module.
7. **`home.tsx` is unused**: Legacy page file still exists in `client/src/pages/` but is not routed in `App.tsx`.
8. **Sidebar CSS variable duplication**: Sidebar variables are defined twice in `index.css` — once in the main `:root`/`.dark` blocks (lines 27–36, 121–129) and again in `@layer base` (lines 178–197). The `@layer base` values override the earlier ones.
9. **"Mean" temperature type mismatch**: `TemperatureTypeSelector` UI renders 5 options (Average, Feels Like, High, Mean, Low) but only 4 exist in the data model. The "Mean" button is non-functional.
10. **Duplicate `@layer base` rules**: `body` styles are defined twice in `index.css` (lines 175–177 and 311–317) with slightly different rules.
11. **Server vs shared schema duplication**: `temperatureRequestSchema` exists in both `shared/schema.ts` and `server/routes.ts` with different field types (number vs string→transform). The shared version is not used by the server.

---

## 12. Feature Backlog (Planned but Not Built)

These features were discussed and planned but not yet implemented:

### Tier 1: Core Improvements
- Make Line chart the default view in Explorer (radial as toggle)
- Shareable URLs with query parameters (`?cities=phoenix,anchorage&view=line`)

### Tier 2: Make It Useful
- Multi-variable dashboard (precipitation, humidity, sunny days)
- "Feels Like" temperature as primary display mode
- Köppen climate classification labels per city
- Monthly record extremes (all-time high/low overlay)
- Side-by-side "climate cards" (downloadable as images)
- Relocation calculator ("If you move from City A to City B, expect...")

### Tier 3: Delight
- Climate Twin finder (find cities with similar climate to yours)
- Decade-over-decade animated warming visualization
- Narrative auto-generation for all tools
- Embeddable widgets

### Tier 5: Technical & Accessibility
- Keyboard-navigable city selection (type-ahead, arrow keys)
- ARIA live regions for data changes
- High-contrast mode with dash patterns for lines
- Improved API rate limiting strategy

---

## 13. How to Continue Development

### Adding a New Tool/Page
1. Create page component in `client/src/pages/new-tool.tsx`
2. Add route in `client/src/App.tsx` inside the `<Switch>`:
   ```tsx
   <Route path="/new-tool" component={NewTool} />
   ```
3. Add navigation entry in `client/src/components/app-sidebar.tsx` in the `tools` array:
   ```tsx
   { title: "New Tool", description: "Short description", url: "/new-tool", icon: SomeIcon }
   ```

### Adding a New API Endpoint
1. Add route in `server/routes.ts` inside `registerRoutes()`
2. Define Zod validation schema for request parameters
3. Use the existing cache pattern if proxying to Open-Meteo

### Adding New Open-Meteo Variables
The Open-Meteo Archive API supports many more daily variables beyond temperature:
- `precipitation_sum`, `rain_sum`, `snowfall_sum`
- `windspeed_10m_max`, `windgusts_10m_max`
- `relative_humidity_2m_mean` (via hourly aggregation)
- `sunshine_duration`

Add these to the fetch URL in `server/routes.ts` and extend the `MonthlyTemperature` type in `shared/schema.ts`.

### Installing New Packages
Use Replit's package installer (not `npm install` directly). The platform manages dependencies through its own tooling.

### Files You Should NOT Modify
- `vite.config.ts` — Vite setup is pre-configured by Replit
- `server/vite.ts` — Dev server middleware
- `drizzle.config.ts` — Database config
- `package.json` scripts — Ask before modifying

---

## 14. Quick Reference

### Running the App
The "Start application" workflow runs `npm run dev`. It auto-restarts on file changes.

### Key External Links
- [Open-Meteo API Docs](https://open-meteo.com/en/docs)
- [Open-Meteo Historical Weather API](https://open-meteo.com/en/docs/historical-weather-api)
- [Recharts Documentation](https://recharts.org/en-US)
- [shadcn/ui Components](https://ui.shadcn.com)
- [Tailwind CSS Docs](https://tailwindcss.com/docs)
- [Wouter Routing](https://github.com/molefrog/wouter)
- [TanStack React Query v5](https://tanstack.com/query/latest)

### Credentials & Secrets
| Secret | Purpose | Notes |
|--------|---------|-------|
| `SESSION_SECRET` | Express session signing | Configured but sessions not actively used |
| `DATABASE_URL` | PostgreSQL connection | Managed by Replit; database exists but is unused |

---

*End of handover document. Good luck building on this foundation!*
