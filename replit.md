# City Temperature Explorer

## Overview

City Temperature Explorer is an interactive web application for comparing monthly temperature patterns across cities and decades. Users can search for cities, select time periods, and visualize climate data from the Open-Meteo API using multiple chart types (radial, line, and data table views). The application supports temperature unit conversion (Celsius/Fahrenheit), multiple temperature metrics (average, high, low, feels like), and dark/light theming.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight client-side routing)
- **State Management**: React Query (@tanstack/react-query) for server state, React useState for local state
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with CSS variables for theming (dark/light mode support)
- **Charts**: Recharts library for data visualization (LineChart, RadarChart)
- **Build Tool**: Vite with React plugin

### Backend Architecture
- **Runtime**: Node.js with Express 5
- **Language**: TypeScript (ES modules)
- **API Design**: RESTful endpoints under `/api` prefix
- **Development**: Vite dev server middleware for HMR during development
- **Production**: Static file serving from built assets

### Data Flow
1. Frontend components make API requests using React Query
2. Express routes proxy requests to Open-Meteo external API
3. Response data is validated with Zod schemas defined in shared directory
4. Transformed data flows to visualization components

### Shared Code Structure
- `shared/schema.ts` contains Zod schemas and TypeScript types used by both frontend and backend
- Path aliases configured: `@/` for client src, `@shared/` for shared directory

### Key Design Patterns
- **Component Composition**: Control panel, city slots, and visualization containers are modular
- **Debounced Search**: City search input uses debouncing to limit API calls
- **Theme Context**: React context provides theme state across the application
- **Type Safety**: Zod schemas ensure runtime validation matches TypeScript types

## External Dependencies

### External APIs
- **Open-Meteo Geocoding API**: City search functionality
- **Open-Meteo Climate API**: Historical temperature data by decade

### Database
- **PostgreSQL**: Configured via Drizzle ORM (drizzle.config.ts points to DATABASE_URL)
- **Drizzle Kit**: Database migrations and schema management
- **Note**: Current implementation uses in-memory storage (MemStorage class) but database infrastructure is configured for future use

### Key NPM Packages
- **@tanstack/react-query**: Server state management
- **drizzle-orm** + **drizzle-zod**: Database ORM with Zod integration
- **recharts**: Charting library
- **zod**: Schema validation
- **wouter**: Client-side routing
- **express**: HTTP server framework
- **connect-pg-simple**: PostgreSQL session store (available for auth)