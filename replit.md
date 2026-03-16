# Climate Intelligence Tools

## Overview

Climate Intelligence Tools is a suite of interactive web applications for exploring and understanding climate data. It includes four purpose-built tools:

1. **Climate Shift** (`/`) - Visualize how a city's temperatures have changed across decades (1960s–2020s). Shows warming trends, seasonal analysis, Köppen classification, and narrative explanations.
2. **Urban Heat Island Explorer** (`/heat-island`) - Compare urban vs. rural temperatures to measure heat island effects. Includes UHI intensity charts, Köppen badges, and contextual insights.
3. **Climate Match** (`/climate-match`) - Set summer and winter temperature preferences, then scan 30 world cities with Gaussian comfort scoring to find the best climate matches. Features rate-limited concurrent fetching with progress bar.
4. **Explorer** (`/explorer`) - Multi-city comparison tool with preset comparisons, default NYC 1960s vs 2020s data, and line/radial/table visualizations.

All tools use data from the Open-Meteo API with server-side caching and client-side rate limiting.

## User Preferences

Preferred communication style: Simple, everyday language.

## Recent Changes

- Extracted shared utilities: `convertTemp`, `formatTemp`, `convertFromDisplay`, `downloadCsv` in `client/src/lib/temperature.ts`
- Added shareable URLs with Copy Link buttons on all tools (state encoded in URL query params)
- Added preset comparison dropdown to Explorer with default NYC 1960s vs 2020s data
- Added client-side rate limiter (`fetchWithConcurrency`) for Climate Match's 30-city scan with progress bar
- Replaced linear scoring with Gaussian comfort scoring + seasonal consistency bonus in Climate Match
- Extended Open-Meteo API to fetch precipitation, sunshine duration, and wind speed data
- Added Köppen climate classification badges (`client/src/lib/koppen.ts`) to Climate Shift, Heat Island, and Climate Match
- Added `DataError` component with rate-limit-aware retry UI using React Query's `refetch`
- Removed duplicate `convertTemp` functions from 5 files (now single source of truth)
- Removed non-functional "Mean" button from TemperatureTypeSelector
- Defaulted Explorer visualization to Line chart (was Radial)
- Fixed CSS duplication in `index.css` (removed duplicate `@layer base` blocks)
- Deleted unused `home.tsx`

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight client-side routing) with 4 routes + URL state persistence
- **Navigation**: shadcn/ui Sidebar component with collapsible menu
- **State Management**: React Query (@tanstack/react-query) for server state, React useState for local state, URL params for shareable state
- **UI Components**: shadcn/ui component library built on Radix UI primitives (Card, Button, Badge, Slider, Select, ScrollArea, Skeleton, etc.)
- **Styling**: Tailwind CSS with CSS variables for theming (dark/light mode support)
- **Charts**: Recharts library for data visualization (LineChart, AreaChart, BarChart, RadarChart)
- **Build Tool**: Vite with React plugin

### Shared Client Utilities
- `client/src/lib/temperature.ts` - Temperature conversion, formatting, CSV download
- `client/src/lib/rate-limiter.ts` - Chunked concurrent fetch with progress callbacks
- `client/src/lib/koppen.ts` - Köppen climate classification from monthly temperature data
- `client/src/components/data-error.tsx` - Error display with rate-limit detection and retry

### Page Structure
- `client/src/pages/climate-shift.tsx` - Climate Shift tool (default: NYC, shareable URLs, Köppen badge)
- `client/src/pages/heat-island.tsx` - Urban Heat Island Explorer (default: Singapore vs Reykjavik, Köppen badges)
- `client/src/pages/climate-match.tsx` - Climate Match calculator (30 cities, Gaussian scoring, rate-limited, progress bar, Köppen badges)
- `client/src/pages/explorer.tsx` - Multi-city explorer (default: NYC 1960s vs 2020s, preset comparisons)
- `client/src/components/app-sidebar.tsx` - Navigation sidebar

### Backend Architecture
- **Runtime**: Node.js with Express 5
- **Language**: TypeScript (ES modules)
- **API Design**: RESTful endpoints under `/api` prefix
- **Caching**: In-memory Map cache for temperature data (30-minute TTL, keyed by lat/lng/decade)
- **Data Variables**: temperature (avg/high/low/feelsLike), precipitation, sunshine hours, wind speed
- **Development**: Vite dev server middleware for HMR during development
- **Production**: Static file serving from built assets

### Data Flow
1. Frontend components make API requests using React Query
2. Express routes check in-memory cache, then proxy to Open-Meteo external API if cache miss
3. Response data is validated with Zod schemas defined in shared directory
4. Transformed data flows to visualization components
5. Climate Shift fetches all 7 decades in parallel for a single city
6. Heat Island fetches one decade for two cities in parallel
7. Climate Match fetches 2020s data for 30 cities with rate-limited concurrency (5 concurrent, 100ms delay)

### Shared Code Structure
- `shared/schema.ts` contains Zod schemas (MonthlyTemperature now includes optional precipitation/sunshine/windSpeed), TypeScript types, monthNames, decades, and cityColors
- Path aliases configured: `@/` for client src, `@shared/` for shared directory

### Key Design Patterns
- **Component Composition**: Control panel, city slots, and visualization containers are modular
- **Debounced Search**: City search input uses debouncing to limit API calls
- **Theme Context**: React context provides theme state across the application
- **Type Safety**: Zod schemas ensure runtime validation matches TypeScript types
- **Server-side Caching**: Temperature data cached to reduce external API calls
- **Client-side Rate Limiting**: fetchWithConcurrency prevents API overload during batch scans
- **Shareable URLs**: Tool state encoded in URL query params with Copy Link buttons
- **Error Boundaries**: DataError component with rate-limit-aware messaging and retry via refetch

## External Dependencies

### External APIs
- **Open-Meteo Geocoding API**: City search functionality
- **Open-Meteo Climate API**: Historical temperature, precipitation, sunshine, and wind data by decade

### Database
- **PostgreSQL**: Configured via Drizzle ORM (drizzle.config.ts points to DATABASE_URL)
- **Note**: Current implementation uses in-memory storage but database infrastructure is configured for future use

### Key NPM Packages
- **@tanstack/react-query**: Server state management
- **recharts**: Charting library
- **zod**: Schema validation
- **wouter**: Client-side routing
- **express**: HTTP server framework
- **@radix-ui/react-slider**: Slider primitive (used via shadcn)
