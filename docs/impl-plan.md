# Implementation Plan: Travel Booking App

**Version:** 1.0.0  
**Traces to:** docs/design-review.md, docs/architecture.md, docs/requirements.md

---

## Task List

| ID | Task | Traces to | Dependencies | Priority |
|----|------|-----------|--------------|----------|
| T-01 | Backend: scaffold `src/backend/` with package.json, tsconfig.json | — | — | P0 |
| T-02 | Backend: shared types (User, Flight, Hotel, SearchQuery) | FR-1 to FR-5 | T-01 | P0 |
| T-03 | Backend: seed data — 20+ flights, 15+ hotels | FR-2, FR-3, FR-4 | T-02 | P0 |
| T-04 | Backend: JWT auth middleware | NFR-2 | T-02 | P0 |
| T-05 | Backend: auth routes (register, login) | FR-1 | T-04 | P0 |
| T-06 | Backend: flight search route with filter support | FR-2, FR-5 | T-03 | P0 |
| T-07 | Backend: hotel search route with filter support | FR-3, FR-5 | T-03 | P0 |
| T-08 | Backend: Express app entry point, CORS, health endpoint | NFR-1 | T-05, T-06, T-07 | P0 |
| T-09 | Frontend: scaffold `src/frontend/` with package.json, tsconfig, Vite + Tailwind config | — | — | P0 |
| T-10 | Frontend: shared types + Axios API client | FR-1 to FR-5 | T-09 | P0 |
| T-11 | Frontend: Header component (nav + auth state) | FR-1 | T-10 | P0 |
| T-12 | Frontend: Home page with search form (flights/hotels tabs) | FR-2, FR-3 | T-11 | P0 |
| T-13 | Frontend: FlightCard and HotelCard components | FR-4 | T-10 | P0 |
| T-14 | Frontend: SortFilter component | FR-5 | T-10 | P1 |
| T-15 | Frontend: FlightResults page | FR-2, FR-4, FR-5 | T-13, T-14 | P0 |
| T-16 | Frontend: HotelResults page | FR-3, FR-4, FR-5 | T-13, T-14 | P0 |
| T-17 | Frontend: Auth page (login/register tabs) | FR-1 | T-11 | P0 |
| T-18 | Frontend: App routing (React Router) | — | T-12, T-15, T-16, T-17 | P0 |
| T-19 | Tests: backend auth routes (register, login) | FR-1 | T-05, T-08 | P0 |
| T-20 | Tests: backend search routes (flights, hotels) | FR-2, FR-3 | T-06, T-07 | P0 |

---

## Blocked

None. All tasks can proceed after docs are approved.

---

## Critical Path

T-01 → T-02 → T-03 → T-06/T-07 → T-08 (backend ready)
T-09 → T-10 → T-12 → T-15/T-16 → T-18 (frontend ready)

---

## Definition of Done

- [ ] Backend starts with `npm run dev` in `src/backend/`; `GET /api/health` returns `{"status":"ok"}`
- [ ] `POST /api/auth/register` creates a user; `POST /api/auth/login` returns JWT
- [ ] `GET /api/flights/search?origin=JFK&destination=LAX` returns ≥1 flight
- [ ] `GET /api/hotels/search?city=New York` returns ≥1 hotel
- [ ] Frontend starts with `npm run dev` in `src/frontend/`; home page loads at `localhost:5173`
- [ ] Searching flights navigates to `/flights` and shows result cards
- [ ] Searching hotels navigates to `/hotels` and shows result cards
- [ ] Login/register flow works; JWT stored in localStorage; header updates
- [ ] All Vitest tests pass: `npm test` green in both `src/backend/` and `src/frontend/`
- [ ] No TypeScript errors: `npm run build` clean in both packages
