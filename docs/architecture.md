# Architecture: Travel Booking App

**Version:** 1.0.0  
**Traces to:** docs/requirements.md

---

## Overview

Three-tier web architecture: React SPA frontend, Express REST API backend, in-memory seed data (upgradeable to PostgreSQL + Prisma).

```
graph TD
    A[Browser – React 18 SPA] -->|REST /api/*| B[Express + TypeScript]
    B -->|reads| C[In-Memory Seed Data]
    B -->|signs/verifies| D[JWT + bcrypt auth]
    A -->|stores token| E[localStorage]
    B -->|future| F[(PostgreSQL via Prisma)]
```

---

## Technology Stack

| Layer | Choice | Rationale |
|-------|--------|-----------|
| Frontend framework | React 18 + Vite + TypeScript | Component model fits search/results UI; Vite gives sub-second hot reload |
| Styling | Tailwind CSS v3 | Utility-first; lean bundle; no extra component library for MVP |
| State & data fetching | TanStack Query v5 | Handles loading, caching, refetch of search results out of the box |
| Routing | React Router v6 | Declarative, nested routes; URL-driven search params |
| Backend | Node.js + Express + TypeScript | Straightforward REST endpoints; same language across the stack |
| Auth | Custom JWT (access tokens) + bcrypt | Stateless; satisfies NFR-2; email/password only for MVP (FR-1) |
| Data | In-memory seed arrays (MVP) | No DB setup required; realistic flight/hotel fixtures; upgradeable to PostgreSQL + Prisma |
| Testing | Vitest | Fast; works in both Node and browser environments |
| CI/CD | GitHub Actions (future) | Lint, type-check, test on push |

---

## Components

### Backend (`src/backend/`)

```
src/
  index.ts          Express app setup, middleware, port binding
  types.ts          Shared interfaces: User, Flight, Hotel, SearchQuery
  data/
    seed.ts         20+ flights, 15+ hotels — static fixture data
  routes/
    auth.ts         POST /api/auth/register, POST /api/auth/login
    flights.ts      GET /api/flights/search
    hotels.ts       GET /api/hotels/search
  middleware/
    auth.ts         JWT verification middleware (optional on search routes)
```

### Frontend (`src/frontend/`)

```
src/
  main.tsx          React root, QueryClientProvider, RouterProvider
  App.tsx           Route definitions
  types.ts          Shared TS interfaces (mirrors backend types)
  api/
    index.ts        Axios client, typed request functions
  pages/
    Home.tsx        Search form (flights / hotels tab)
    FlightResults.tsx  Results list with sort + filter (FR-4, FR-5)
    HotelResults.tsx   Results list with sort + filter (FR-4, FR-5)
    Auth.tsx        Login / Register tabs (FR-1)
  components/
    Header.tsx      Nav bar with auth state
    FlightCard.tsx  Single flight result card (FR-4)
    HotelCard.tsx   Single hotel result card (FR-4)
    SortFilter.tsx  Shared sort/filter controls (FR-5)
    LoadingSpinner.tsx
```

---

## Data Model

| Entity | Key Fields | Storage |
|--------|-----------|---------|
| User | id, name, email, password_hash, role, created_at | In-memory Map (keyed by email) |
| Flight | id, origin, destination, departure_at, arrival_at, price, seats_available, airline, stops, duration_minutes | Seed array |
| Hotel | id, name, city, star_rating, price_per_night, amenities[], free_cancellation, rating | Seed array |
| SearchQuery | id, user_id?, type, params_json, created_at | Not persisted in MVP |

---

## API Contract

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | /api/auth/register | None | Create account; returns JWT |
| POST | /api/auth/login | None | Authenticate; returns JWT |
| GET | /api/flights/search | Optional | Query: origin, destination, departure_date, passengers |
| GET | /api/hotels/search | Optional | Query: city, checkin, checkout, guests |
| GET | /api/health | None | Liveness check |

---

## Error Handling

- 400 Bad Request: missing required query params
- 401 Unauthorized: invalid/expired JWT
- 404 Not Found: no results (returns empty array + message, not 404)
- 500 Internal Server Error: unexpected failures, logged to stderr

---

## Technology Decisions

- **No live API dependency**: seed data makes the MVP immediately runnable and demos reliable.
- **JWT over sessions**: stateless; works across frontend (Vercel) and backend (Railway) deploys.
- **In-memory data for MVP**: eliminates PostgreSQL setup overhead; Prisma ORM added in next iteration.
- **Vite proxy in dev**: frontend `/api/*` proxied to `localhost:3001`; zero CORS config needed in development.
