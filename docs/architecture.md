<!-- agent: architect | version: 2026-12-21 | step: 2 | trace: run-travel-booking-20261217 -->
# Architecture: Travel Booking App

**Version:** 1.5.0  
**Traces to:** docs/requirements.md (v1.4.0)

---

## Architecture Summary

Three-tier web app: React SPA, Express REST API, in-memory seed data (flights, hotels) plus an in-memory user store. The API is stateless (JWT). All validation, filtering and sorting of search results happen in the API; the SPA renders results and sends sort/filter parameters. Scope is FR-1 to FR-5 (register/login, flight search, hotel search, result details, sort/filter). Booking, payment and My Trips are out of scope (requirements, Out of Scope).

### Key decisions

| # | Decision | Rationale | Rejected alternative |
|---|----------|-----------|----------------------|
| D-1 | In-memory seed data behind a small data-access function | Requirements assume seeded sample data (Assumptions); no DB setup; small seed set (37 entries in `data/seed.ts` at review time) is expected to meet NFR-1; the "20-50 records" figure in v1.2.0 was not in requirements and is removed | PostgreSQL + Prisma now: setup cost not justified for MVP (kept as a later upgrade, API surface unchanged) |
| D-2 | Stateless JWT + bcrypt | Satisfies NFR-2 and FR-1; no session store | Server sessions: needs a store; contradicts NFR-2 "JWT for session management" |
| D-3 | Search, filter and sort done server-side in the route layer | One tested place for FR-2/3/5 rules (incl. FR-2 empty-result fix, OQ-5) | Client-side filtering only: duplicates rules, hides API validation errors (FR-3 HTTP 400) |
| D-4 | Shared validation helper used by all routes | One implementation of server-side validation (NFR-2, FR-1, FR-3) | Per-route ad-hoc checks: inconsistent, harder to test |
| D-5 | Shared response helper maps nullish fields to `Not Found` and builds empty-result responses | Closes baseline gap where NFR-6 was "by convention" only (Risk R-4) | Convention only: untestable |
| D-6 | Single global error handler returns a generic body, logs detail without secrets | NFR-4, NFR-5 | Per-route error formatting: risks leaking stack traces |
| D-7 | Login failure always returns one generic 401 message | FR-1 acceptance: must not reveal which field was wrong | Distinct "unknown email" / "wrong password" messages: enables account enumeration |
| D-8 | TanStack Query + React Router with URL-driven search params | Loading/error states, shareable URLs | Redux: more boilerplate than needed |
| D-9 | Vitest only for MVP | OQ-3 assumption (unit tests only) | Playwright E2E: not confirmed in scope |

---

## Component Diagram

```mermaid
graph TD
    subgraph Browser["Frontend (src/frontend)"]
        Pages["Pages: Home, FlightResults, HotelResults, Auth"]
        UI["Components: Header, FlightCard, HotelCard, SortFilter, LoadingSpinner"]
        Client["api/index.ts (HTTP client)"]
        Pages --> UI
        Pages --> Client
    end
    subgraph API["Backend (src/backend)"]
        Boot["app.ts (assembly) + index.ts (config check, listen); middleware/errorHandler.ts (global error handler)"]
        AuthMw["middleware/auth.ts (verifyToken + signToken; not applied to search routes)"]
        RAuth["routes/auth.ts"]
        RFl["routes/flights.ts"]
        RHo["routes/hotels.ts"]
        Val["utils/validation.ts + utils/params.ts (input validation)"]
        Resp["lib/respond.ts (PLANNED: Not Found + empty-result helper)"]
        Seed["data/seed.ts (flights, hotels)"]
        Users["In-memory user store"]
        Boot --> RAuth
        Boot --> RFl
        Boot --> RHo
        RAuth --> Val
        RFl --> Val
        RHo --> Val
        RAuth --> Users
        RFl --> Seed
        RHo --> Seed
        RAuth --> Resp
        RFl --> Resp
        RHo --> Resp
    end
    Client -->|"REST /api/*"| Boot
    Client -.->|"token in localStorage"| Pages
```

### Component table

"Existing" = file present under `src/` at design-review time (verified by file listing; behaviour of each file beyond what is stated here is Not Found / not verified).

| Component | Single responsibility | New / existing |
|-----------|----------------------|----------------|
| `app.ts` | Express app assembly (CORS allow-list, JSON body, routers, `/api/health`, 404, error handler) | Existing |
| `index.ts` / `dev.ts` | `index.ts` (15 lines): `assertConfig` fail-fast (exit 1 on bad config), read `PORT` (default 3001), `listen`. No error handler and no seed guard here. `dev.ts` defaults `NODE_ENV` to `development` then loads `index` | Existing |
| `config.ts` | Resolve JWT secret (required unless `NODE_ENV=development`); read env integers | Existing |
| `middleware/errorHandler.ts` | Global error handler: 400 malformed JSON, 413 oversize, generic 500; no stack trace | Existing |
| `middleware/asyncHandler.ts` | Forward async route errors to the error handler | Existing |
| `middleware/rateLimit.ts` | In-memory per-IP rate limit on `/api/auth/login` and `/register` | Existing |
| `types.ts` (backend and frontend) | Shared interfaces: User, Flight, Hotel, JwtPayload (no `SearchQuery`) | Existing |
| `data/seed.ts`, `data/airports.ts` | Static flight/hotel fixtures; airport list derived from flights | Existing |
| `utils/validation.ts`, `utils/params.ts` | Server-side validation and query-param parsing used by flight and hotel routes. `params.ts` verified: `parseBoundedInt`, `parseEnum`, `parseList`, `parsePositiveNumber` (null = invalid); `validation.ts` not read | Existing (replaces the `lib/validate.ts` planned in 1.2.0). Registration/login validation is inline in `routes/auth.ts` (deviation from D-4, see DRV-08) |
| `services/flightSearch.ts`, `services/hotelSearch.ts` | Match, filter and sort logic called by the routes. Verified: `searchFlights` still keeps all dates when none match `departureDate` (FR-2/OQ-5 fallback bug present; fix is a Step 5 delta, DRV-22); `searchHotels` filters by city, max price, free cancellation, all-amenities; `countNights` returns 1 for missing/invalid/non-positive ranges | Existing (flight fallback to be removed) |
| `lib/respond.ts` | Build result envelope; map nullish fields to `Not Found`; empty-result guidance message | New (planned; not present in `src/`) |
| `routes/auth.ts` | Register and login; bcrypt hashing; JWT issuance; generic 401 on login failure; never returns `password_hash` | Existing |
| `middleware/auth.ts` | `verifyToken` (rejects missing/invalid token with 401) and `signToken`. Not applied to search routes, which are unauthenticated in MVP | Existing |
| `routes/flights.ts` | `/airports` and `/search`; validates, calls `searchFlights`; returns `{flights: [], message}` when empty (no fallback; OQ-5 appears fixed in code, regression test status Not Found) | Existing |
| `routes/hotels.ts` | `/search`: city, dates, guests; empty city returns 200 + empty list + guidance; invalid dates return 400 | Existing |
| `api/index.ts` | HTTP client; typed requests; attaches Authorization header | Existing |
| `auth/session.ts` | Token and user persistence in localStorage (R-3) | Existing |
| `Home.tsx`, `FlightSearchForm.tsx`, `HotelSearchForm.tsx`, `AirportSelect.tsx`, `PopularRoutes.tsx`, `FormField.tsx` | Search forms and entry page; client-side date hint for check-out after check-in (OQ-6, proposed) | Existing |
| `ResultsLayout.tsx`, `hooks/useResultsQuery.ts`, `hooks/useParamSetter.ts` | Shared results scaffolding, TanStack Query hook, URL param setter | Existing |
| `FlightResults.tsx` / `HotelResults.tsx` | Results list, empty and error states, hosts sort/filter | Existing |
| `FlightCard.tsx` / `HotelCard.tsx` | Render one result with FR-4 fields | Existing |
| `SortFilter.tsx` | Shared sort/filter controls | Existing |
| `Auth.tsx` | Login/register forms; shows server validation and generic 401 messages; stores token | Existing |
| `Header.tsx` | Navigation; authenticated/unauthenticated state | Existing |
| `LoadingSpinner.tsx` | Loading indicator | Existing |

---

## Data Flow

Mapping of the generic scan -> extract -> render pipeline to this app: source = seed arrays and user store; scan = match by query; extract = validate, filter, sort; render = JSON envelope and UI.

```mermaid
flowchart LR
    A[Seed data / user store] -->|scan: match by query| B[routes: flights, hotels]
    B -->|extract: validate, filter, sort| C[lib/validate + lib/respond]
    C -->|render: JSON envelope, Not Found mapping| D[HTTP response]
    D --> E[Frontend: Results pages + Cards]
    E --> F[Output: result list, empty-state or error message]
    B -.->|invalid input| G[400 with field errors]
    B -.->|unexpected error| H[Global error handler: generic 500]
    G --> E
    H --> E
```

Request sequence:

```mermaid
sequenceDiagram
    participant Browser
    participant API as Express API
    participant V as utils/validation.ts
    participant S as Seed data
    Browser->>API: GET /api/flights/search or /api/hotels/search
    API->>V: Validate query (400 on invalid dates or missing params)
    V-->>API: OK or field errors
    API->>S: Match, filter, sort
    S-->>API: Records (possibly empty)
    API-->>Browser: 200 {results, message?} or 400 or generic 500
```

---

## Technology Choices

| Layer | Choice | Justification |
|-------|--------|---------------|
| Frontend | React 18 + Vite + TypeScript | Component model fits search/results UI |
| Styling | Tailwind CSS v3 | Utility-first; no extra component library (OQ-2 assumption) |
| Data fetching | TanStack Query v5 | Loading/error/cache handling |
| Routing | React Router v6 | URL-driven search params |
| Backend | Node.js + Express + TypeScript | Simple REST; one language across the stack |
| Auth | JWT + bcrypt | NFR-2, FR-1 |
| Data | In-memory arrays | D-1 |
| Testing | Vitest (backend and frontend) | Matches CLAUDE.md `npm test` |
| Lint | ESLint 9 flat config | Matches CLAUDE.md |
| CI/CD | Not Found in requirements | Not specified; GitHub Actions was only a baseline suggestion |

### Commands (for CLAUDE.md)

| Action | Command |
|--------|---------|
| Install | `npm run install:all` |
| Test | `npm test` |
| Build | `npm run build` |
| Lint | `npm run lint` |
| Run | `npm run dev` (API :3001, web :5173, `/api` proxied) |

---

## API Contract

| Method | Path | Auth | Behaviour |
|--------|------|------|-----------|
| POST | /api/auth/register | None | Validates input (400 + field errors on invalid); creates user; returns JWT |
| POST | /api/auth/login | None | 200 + JWT on success; 401 generic message on any failure |
| GET | /api/flights/search | None (no token needed) | Query: origin, destination, departure_date, passengers, sort, stops, min_price, max_price; empty match returns 200 `{flights: [], message}`; invalid input 400 `{error}` |
| GET | /api/flights/airports | None | Airport list for the search form (supports FR-2 UI; not a separate requirement) |
| GET | /api/hotels/search | None (no token needed) | Query: city, checkin, checkout, guests, sort, max_price, free_cancellation, amenities; empty city returns 200 `{hotels: [], message}`; invalid dates return 400 `{error}` |
| GET | /api/health | None | Liveness. Operational endpoint, not traced to any FR/NFR (DRV-09); kept |

Error bodies are `{error: string}` (single message), not per-field arrays. Duplicate registration returns 409.

## Data Model

| Entity | Key fields | Storage |
|--------|-----------|---------|
| User | id, name, email, password_hash, role, created_at | In-memory Map keyed by email |
| Flight | id, origin, destination, departure_at, arrival_at, price, seats_available, airline, stops, duration_minutes | Seed array |
| Hotel | id, name, city, star_rating, price_per_night, amenities[], free_cancellation, rating | Seed array |

`SearchQuery` was removed in 1.3.0: no FR requires saved or logged searches (search history is not in requirements) and it is not in `types.ts`.

---

## Error Handling

| Condition | Response |
|-----------|----------|
| Missing or invalid input (incl. invalid hotel dates, invalid registration) | 400 `{error: message}` (no internals; field-level arrays deferred, DRV-08) |
| Invalid credentials | 401, one generic message for all causes |
| Invalid or expired JWT | 401 from `verifyToken`. No route in the MVP API contract uses it (no protected route exists); search routes need no token |
| Too many auth attempts | 429 with `Retry-After` (rate limiter) |
| Malformed or oversize JSON body | 400 / 413 generic |
| No results (FR-2, FR-3) | 200 `{results: [], message: "No results found - try adjusting your search criteria"}`; flights message suggests changing dates |
| Unexpected failure | 500 generic body; detail logged to stderr with secrets omitted; no stack trace to client |
| Invalid configuration (e.g. missing JWT secret outside development) | `index.ts` logs the message and exits 1 (fail fast) |
| Seed load failure | No guard exists (seed is a static import); a failure would crash at load. Accepted as low risk for a static fixture (DRV-20, R-5) |
| Undeterminable field | Literal `Not Found` via `lib/respond.ts` (NFR-6; to be implemented in Step 5, human decision 2026-12-11) |

The frontend shows the server message for 400/401/empty results and a generic error banner for 500 or network failure.

## Security

- **Secret redaction (NFR-4):** `password_hash` is never serialised (explicit allow-list of user fields in `routes/auth.ts`); JWT secret read from environment only, never logged or returned; error logs exclude request bodies for auth routes; repo hooks `block-secrets.ps1` and `scan-written-secrets.ps1` guard `.env` and committed secrets.
- **Input validation (NFR-2):** all inputs validated server-side in `utils/validation.ts` (types, lengths, email format, date format and ordering, numeric bounds). Client validation is a usability aid only.
- **Passwords:** bcrypt hash; generic 401.
- **Transport:** HTTPS only in production (enforced at deployment/TLS termination; mechanism Not Found in requirements).
- **Token storage:** localStorage in MVP; XSS risk tracked as R-3.

## Testing Strategy

- Vitest unit tests, backend in `src/backend/tests`, frontend beside sources; pipeline-level checks in `tests/`.
- Backend: validators (valid/invalid cases); auth (register, login, generic 401, no hash in response); flights (match, empty result with no fallback, sort, stops and price filters); hotels (empty city 200, invalid dates 400, amenity-all-match filter, sorts); respond helper (`Not Found` mapping); global error handler (no stack trace); seed-load failure.
- Frontend: cards show all FR-4 fields; empty and error states; SortFilter behaviour; Auth error display; labels and keyboard operability via testing-library queries (NFR-3).
- NFR-1: timing assertion on search handler against seed data (95% under 2 s); page-load target has no automated test (manual check).
- NFR-3: axe-core audit before release (manual or scripted).
- Each test names the FR/NFR it covers. E2E is out unless OQ-3 is confirmed.

---

## Traceability

Every FR and NFR maps to at least one component. Jira keys are taken from the Jira column of docs/requirements.md v1.4.0.

| Requirement | Description | Jira | Component(s) |
|-------------|-------------|------|--------------|
| FR-1 | Register and log in; server-side validation of registration; JWT on login; generic 401; logged-out search | QWAC-9, QWAC-10 | `routes/auth.ts` (inline validation), `utils/validation.ts`, `middleware/rateLimit.ts`, `Auth.tsx`, `api/index.ts`, `Header.tsx` |
| FR-2 | Flight search; results within 2 s; empty result shows no-results message and date suggestion (OQ-5 fix) | QWAC-11 | `routes/flights.ts`, `utils/validation.ts`, `lib/respond.ts`, `data/seed.ts`, `Home.tsx`, `FlightResults.tsx` |
| FR-3 | Hotel search by city; empty city returns 200 + empty list + guidance; invalid dates return 400 | QWAC-12 | `routes/hotels.ts`, `utils/validation.ts`, `lib/respond.ts`, `data/seed.ts`, `Home.tsx`, `HotelResults.tsx` |
| FR-4 | Result cards show required flight and hotel fields | QWAC-13, QWAC-14 | `FlightCard.tsx`, `HotelCard.tsx`, `FlightResults.tsx`, `HotelResults.tsx`, `types.ts` |
| FR-5 | Sort and filter (flights: price asc/desc, duration, stops, price range; hotels: price, stars, max price, free cancellation, all-selected amenities) | QWAC-15, QWAC-16 | `SortFilter.tsx`, `FlightResults.tsx`, `HotelResults.tsx`, `routes/flights.ts`, `routes/hotels.ts` |
| NFR-1 | Search under 2 s (95%); pages under 3 s | QWAC-11, QWAC-17 | `routes/flights.ts`, `routes/hotels.ts`, `data/seed.ts` (small in-memory scan), `api/index.ts` (TanStack Query cache), Vite build |
| NFR-2 | bcrypt; HTTPS only; server-side validation; JWT | QWAC-9, QWAC-10, QWAC-18 | `routes/auth.ts`, `middleware/auth.ts`, `utils/validation.ts`; HTTPS is deployment-level (no component; mechanism Not Found) |
| NFR-3 | WCAG 2.1 AA; keyboard; screen-reader labels | QWAC-19 | `Home.tsx`, `Auth.tsx`, `FlightResults.tsx`, `HotelResults.tsx`, `FlightCard.tsx`, `HotelCard.tsx`, `SortFilter.tsx`, `Header.tsx` (semantic HTML, labels, focus styles); axe-core audit |
| NFR-4 | Secrets excluded from responses, UI, logs, commits | Not Found | `routes/auth.ts` (field allow-list), `middleware/errorHandler.ts` (logs message only), `lib/respond.ts`; hooks `block-secrets.ps1`, `scan-written-secrets.ps1` |
| NFR-5 | Graceful failures; no stack traces; clear messages | Not Found | `middleware/errorHandler.ts` (global error handler), `lib/respond.ts`, all routes, `FlightResults.tsx`, `HotelResults.tsx`, `Auth.tsx` (error states) |
| NFR-6 | Missing data emitted as `Not Found` | Not Found | `lib/respond.ts`, `routes/flights.ts`, `routes/hotels.ts`, `routes/auth.ts`, `FlightCard.tsx`, `HotelCard.tsx` (render value as-is) |

### Open questions and bug mapping

| Item | Topic | Component(s) affected | Status |
|------|-------|----------------------|--------|
| OQ-1 | Round-trip/multi-city | `routes/flights.ts`, `Home.tsx` | Assumed one-way only |
| OQ-2 | Design system | Tailwind only | Assumed |
| OQ-3 | Playwright E2E | Testing Strategy | Assumed out |
| OQ-4 | NFR-4/5/6 apply to travel app | `lib/respond.ts`, `routes/auth.ts`, `middleware/errorHandler.ts` (see NFR-4 to NFR-6 rows) | Resolved 2026-12-10: confirmed product requirements |
| OQ-5 | FR-2 fallback bug | `services/flightSearch.ts` (fallback present), `routes/flights.ts` | Fix designed (no fallback; empty result); not yet implemented (Step 5 delta) |
| OQ-6 | Client-side check-out > check-in | `Home.tsx` (hint), `utils/validation.ts` (authoritative 400) | Human confirmed default 2026-12-11: client hint, server 400 authoritative |
| OQ-7 | Draft stories S-2, S-9, S-10 without Jira keys | Traceability Jira column | Resolved 2026-12-21: stories created in Jira 2026-12-16 as QWAC-10 (S-2), QWAC-17 (S-9), QWAC-18 (S-10); no architecture impact |
| OQ-8 | PRD PDF not verified | All | Re-verify architecture against PDF when available |

---

## Risks

| # | Risk | Requirement | Severity | Mitigation |
|---|------|-------------|----------|------------|
| R-1 | Linear scan could exceed 2 s if dataset grows | NFR-1 | Low | Move to indexed DB (Prisma) later; add timing test |
| R-2 | Tailwind defaults may fail WCAG contrast/focus | NFR-3 | Medium | axe-core audit; focus-visible rings |
| R-3 | JWT in localStorage exposed to XSS | NFR-4, NFR-2 | Medium | httpOnly cookie in hardening pass; CSP; sanitise inputs |
| R-4 | Nullish values or invented defaults bypass `Not Found` convention | NFR-6 | Low | `lib/respond.ts` used by all routes; unit tests |
| R-5 | Seed load failure would crash the server at module load (no guard exists; verified `index.ts`, `app.ts`) | NFR-5 | Low | None in place; accepted (static fixture). Optional guard only if the human requests it |
| R-6 | Flight fallback bug (OQ-5): `searchFlights` still returns all dates when none match, violating FR-2 (verified in `services/flightSearch.ts`) | FR-2 | Medium | Step 5 delta: remove fallback; regression test for zero-result date search |
| R-7 | Hotel invalid-date requests reach API from the form (OQ-6) | FR-3 | Low | Server 400 is authoritative; optional client hint |
| R-8 | Closed 2026-12-21: login/NFR-1/NFR-2 stories now exist as QWAC-10, QWAC-17, QWAC-18 (was OQ-7) | FR-1, NFR-1, NFR-2 | Low | Human decision on creating stories |
| R-9 | Requirements not verified against PRD PDF (OQ-8) | All | Low | Re-verify when PDF can be rendered |
| R-10 | HTTPS enforcement mechanism and page-load measurement method are not specified | NFR-1, NFR-2 | Low | Not Found; decide at deployment design |

Risks added by design review 1.3.0 (see docs/design-review.md): R-11 `lib/respond.ts` / NFR-6 not implemented (DRV-07); R-12 auth validation inline, single-message errors (DRV-08); R-13 implementation predates design review (DRV-10); R-14 account enumeration via 409 on register (DRV-11); R-15 JWT 7-day expiry, no revocation (DRV-12); R-16 CORS allow-list is localhost-only (DRV-13) and rate limiter keyed on `req.ip` without a trust-proxy setting (DRV-14).

Human decisions 2026-12-11: NFR-6 `lib/respond.ts` is implemented in Step 5 (R-11); existing `src/` is the baseline and Step 5 covers only the delta (R-13); JWT storage fix deferred, R-3 accepted. Still open: the HTTPS/deployment target (Not Found in requirements).

---

## Revision History

| Date | Version | Change | Triggered by |
|------|---------|--------|--------------|
| 2026-12-07 | 1.0.0 | Initial architecture document | Step 2 architect agent |
| 2026-12-10 | 1.1.0 | Added Data Flow, Traceability, Risks R-1 to R-5 | Step 3 design-reviewer: DRV-03, DRV-04, DRV-06, NFR-6 gap, NFR-5 failure mode |
| 2026-12-11 | 1.2.0 | Aligned to requirements v1.3.0: added key decisions with rejected alternatives, component diagram, scan/extract/render flow, security and testing sections, Install/Test/Lint/Run commands; added `utils/validation.ts` and `lib/respond.ts`; traceability now covers FR-1 to FR-5 and NFR-1 to NFR-6 with no `Not Found` component gaps (NFR-3, NFR-4, NFR-6 now mapped), plus OQ-1 to OQ-8 mapping; risks R-6 to R-10 added | Step 2 re-run; eval recall 0.59 vs 0.85 threshold |
| 2026-12-11 | 1.3.0 | Design review: removed unsourced "20-50 records" from D-1 (DRV-15); documented `/api/health` and `/api/flights/airports` as untraced operational endpoints (DRV-09); removed `SearchQuery` entity (DRV-16); removed "protected route" wording and corrected optional-auth claim, since search routes use no auth middleware (DRV-17); verified component table against `src/` and replaced planned `lib/validate.ts` with existing `utils/validation.ts`/`params.ts`, added services, config, rateLimit, errorHandler, asyncHandler, session and form components; `lib/respond.ts` marked planned (DRV-18, DRV-07); corrected response envelopes to `{flights}`/`{hotels}` and `{error}` (DRV-08); added OQ-4 row (DRV-19); added risks R-11 to R-16 | Step 3 design-reviewer re-run; eval recall 0.63 vs 0.80 |
| 2026-12-11 | 1.4.0 | Applied human decisions and eval gaps: removed non-existent seed-load guard from R-5 and Error Handling, added config fail-fast row (DRV-20); NFR-4/NFR-5 traceability now cite `middleware/errorHandler.ts` instead of `index.ts`, and NFR-2 no longer cites `index.ts`; split `app.ts` / `index.ts` / `dev.ts` rows and verified `services/*` and `utils/params.ts`; recorded that the FR-2 date fallback persists in `services/flightSearch.ts` (R-6, OQ-5, DRV-22); recorded NFR-6 implement-in-Step-5 (DRV-07), baseline-delta approach (DRV-10), JWT deferral (DRV-06), OQ-6/OQ-7 decisions | Step 3 design-reviewer: human decisions + step-3 eval |
| 2026-12-21 | 1.5.0 | Jira traceability refresh only: replaced deleted keys QWAC-1..QWAC-8 with live QWAC-9..QWAC-19 per requirements v1.4.0; removed S-2/S-9/S-10 "Draft / no key" notes (OQ-7, R-8, Traceability); no design change | Step 1 requirements v1.4.0 |
