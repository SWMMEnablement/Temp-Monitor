# Climate Intelligence Tools

## Overview

Climate Intelligence Tools is a suite of interactive web applications for exploring and understanding climate data. It includes four purpose-built tools:

1. **Climate Shift** (`/`) - Visualize how a city's temperatures have changed across decades (1960s–2020s). Shows warming trends, seasonal analysis, and narrative explanations.
2. **Urban Heat Island Explorer** (`/heat-island`) - Compare urban vs. rural temperatures to measure heat island effects. Includes UHI intensity charts and contextual insights.
3. **Climate Match** (`/climate-match`) - Set summer and winter temperature preferences, then scan 30 world cities to find the best climate matches with ranked scores.
4. **Explorer** (`/explorer`) - The original multi-city comparison tool for comparing up to 3 cities across different decades with radial, line, and table visualizations.

All tools use data from the Open-Meteo API with server-side caching to reduce API rate limiting.

## User Preferences

Preferred communication style: Simple, everyday language.

## Recent Changes

- Transformed app from single-page data viewer into 4-route climate intelligence suite
- Added shadcn Sidebar navigation with tool descriptions
- Added in-memory temperature data caching (30-minute TTL) to handle Open-Meteo rate limits
- ThemeToggle moved to sidebar footer
- Installed shadcn Slider component for Climate Match preferences

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight client-side routing) with 4 routes
- **Navigation**: shadcn/ui Sidebar component with collapsible menu
- **State Management**: React Query (@tanstack/react-query) for server state, React useState for local state
- **UI Components**: shadcn/ui component library built on Radix UI primitives (Card, Button, Badge, Slider, Select, ScrollArea, Skeleton, etc.)
- **Styling**: Tailwind CSS with CSS variables for theming (dark/light mode support)
- **Charts**: Recharts library for data visualization (LineChart, AreaChart, BarChart, RadarChart)
- **Build Tool**: Vite with React plugin

### Page Structure
- `client/src/pages/climate-shift.tsx` - Climate Shift tool
- `client/src/pages/heat-island.tsx` - Urban Heat Island Explorer
- `client/src/pages/climate-match.tsx` - Climate Match calculator (30 sample cities, client-side scoring)
- `client/src/pages/explorer.tsx` - Original multi-city explorer
- `client/src/components/app-sidebar.tsx` - Navigation sidebar

### Backend Architecture
- **Runtime**: Node.js with Express 5
- **Language**: TypeScript (ES modules)
- **API Design**: RESTful endpoints under `/api` prefix
- **Caching**: In-memory Map cache for temperature data (30-minute TTL, keyed by lat/lng/decade)
- **Development**: Vite dev server middleware for HMR during development
- **Production**: Static file serving from built assets

### Data Flow
1. Frontend components make API requests using React Query
2. Express routes check in-memory cache, then proxy to Open-Meteo external API if cache miss
3. Response data is validated with Zod schemas defined in shared directory
4. Transformed data flows to visualization components
5. Climate Shift fetches all 7 decades in parallel for a single city
6. Heat Island fetches one decade for two cities in parallel
7. Climate Match fetches 2020s data for 30 cities in parallel

### Shared Code Structure
- `shared/schema.ts` contains Zod schemas, TypeScript types, monthNames, decades, and cityColors
- Path aliases configured: `@/` for client src, `@shared/` for shared directory

### Key Design Patterns
- **Component Composition**: Control panel, city slots, and visualization containers are modular
- **Debounced Search**: City search input uses debouncing to limit API calls
- **Theme Context**: React context provides theme state across the application
- **Type Safety**: Zod schemas ensure runtime validation matches TypeScript types
- **Server-side Caching**: Temperature data cached to reduce external API calls

## External Dependencies

### External APIs
- **Open-Meteo Geocoding API**: City search functionality
- **Open-Meteo Climate API**: Historical temperature data by decade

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
