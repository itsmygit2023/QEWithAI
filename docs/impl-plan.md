<!-- agent: impl-planner | version: 2026-12-21 | step: 4 | trace: run-travel-booking-20261217 -->
# Implementation Plan: Travel Booking App

**Version:** 2.2.0
**Traces to:** docs/design-review.md (v1.4.0), docs/architecture.md (v1.5.0), docs/requirements.md (v1.4.0)

## Revision History

| Version | Date | Change |
|---------|------|--------|
| 2.2.0 | 2026-12-21 | Jira traceability refresh only; deleted keys QWAC-1..8 replaced by QWAC-9..19; Draft-story notes removed; no task changed |
| 2.1.0 | 2026-12-11 | Added T-33 (Open, P1) per human decision: after T-26 removed the FR-2 date fallback, popular-route links (`PopularRoutes.tsx:20`, `departure_date = isoDateFromToday(7)`, about 2026-12-18) return no results because seed flights read in `seed.ts` are dated 2027-02-15 to 2027-02-22 (first 30 matches inspected; full date coverage Not Found). Traces to FR-2 (QWAC-2), OQ-5, DRV-22. No parallel group (see Parallel Group Summary). T-25, T-26, T-27, T-30 already Done; no status change. No other task changed. |
| 2.0.0 | 2026-12-11 | Re-plan as delta against existing `src/` (DRV-10, human decision 2026-12-11). T-01 to T-20 kept with IDs and marked Existing (baseline; not re-planned, content not re-verified). T-21 to T-24 kept and reconciled: T-21 narrowed to an audit and test gap-fill; T-22 and T-23 narrowed to missing-test gap-fill; T-24 re-scoped to depend on the new `lib/respond.ts` tasks. New: T-25 to T-32. Retired: none. Table now uses the full R-13 column set (Component, Requirements, Jira story, Size, Status). Parallel groups re-labelled (A to E closed as Existing; F re-scoped; G, H added). Added DRV, FR/NFR and Jira coverage tables. Triggered by Step 4 eval recall 0.64 vs 0.90. |
| 1.0.0 | 2026-12-07 | Initial greenfield plan (T-01 to T-24). |

## Scope and approach

- Existing `src/` is the baseline (DRV-10). Only the delta (code vs design) is planned. Tasks marked Existing are not to be re-implemented.
- Statuses: `Existing` = present in `src/` at design-review time (behaviour not re-verified beyond the design review's stated basis); `Open` = to be done in Step 5.
- Size is given only for Open tasks; sizes for Existing tasks are `-` (no estimate invented).
- Every task includes its own tests. No production code is written in this step.
- Deferred, not planned: DRV-06 (JWT storage fix), field-level error arrays (DRV-08 part), DRV-11 to DRV-14, optional seed guard (DRV-20).

---

## Task List

Jira: QWAC-9 register, QWAC-10 login, QWAC-11 flight search, QWAC-12 hotel search, QWAC-13/14 result details, QWAC-15/16 sort/filter, QWAC-17 performance, QWAC-18 security, QWAC-19 accessibility.

### Baseline (Existing, do not re-plan)

| ID | Task | Component | Requirements covered | Jira story | Depends on | Priority | Size | Status | Parallel group |
|----|------|-----------|----------------------|-----------|-----------|----------|------|--------|----------------|
| T-01 | Backend scaffold (package.json, tsconfig, `config.ts`) | `src/backend` | NFR-2 | Not Found | - | P0 | - | Existing | - |
| T-02 | Backend shared types (User, Flight, Hotel, JwtPayload) | `types.ts` | FR-1 to FR-5 | Not Found | T-01 | P0 | - | Existing | - |
| T-03 | Seed data and airports | `data/seed.ts`, `data/airports.ts` | FR-2, FR-3, FR-4 | QWAC-11, QWAC-12 | T-02 | P0 | - | Existing | - |
| T-04 | JWT middleware and `signToken` | `middleware/auth.ts` | NFR-2 | Not Found | T-02 | P0 | - | Existing | - |
| T-05 | Auth routes (register, login), rate limit | `routes/auth.ts`, `middleware/rateLimit.ts` | FR-1, NFR-2 | QWAC-9, QWAC-10 | T-04 | P0 | - | Existing | - |
| T-06 | Flight search route, service, filters | `routes/flights.ts`, `services/flightSearch.ts` | FR-2, FR-5 | QWAC-11, QWAC-15 | T-03 | P0 | - | Existing (FR-2 fallback defect, see T-26) | - |
| T-07 | Hotel search route, service, filters | `routes/hotels.ts`, `services/hotelSearch.ts` | FR-3, FR-5 | QWAC-12, QWAC-16 | T-03 | P0 | - | Existing | - |
| T-08 | App assembly, CORS, health, error handler, asyncHandler | `app.ts`, `index.ts`, `middleware/errorHandler.ts` | NFR-1, NFR-5 | Not Found | T-05, T-06, T-07 | P0 | - | Existing | - |
| T-09 | Frontend scaffold (Vite, Tailwind, tsconfig) | `src/frontend` | - | Not Found | - | P0 | - | Existing | - |
| T-10 | Frontend types and API client, session | `types.ts`, `api/index.ts`, `auth/session.ts` | FR-1 to FR-5 | Not Found | T-09 | P0 | - | Existing | - |
| T-11 | Header | `Header.tsx` | FR-1 | QWAC-9 | T-10 | P0 | - | Existing | - |
| T-12 | Home and search forms | `Home.tsx`, `FlightSearchForm.tsx`, `HotelSearchForm.tsx` | FR-2, FR-3 | QWAC-11, QWAC-12 | T-11 | P0 | - | Existing | - |
| T-13 | FlightCard, HotelCard | `FlightCard.tsx`, `HotelCard.tsx` | FR-4 | QWAC-13, QWAC-14 | T-10 | P0 | - | Existing | - |
| T-14 | SortFilter | `SortFilter.tsx` | FR-5 | QWAC-15, QWAC-16 | T-10 | P1 | - | Existing | - |
| T-15 | FlightResults page | `FlightResults.tsx`, `ResultsLayout.tsx` | FR-2, FR-4, FR-5 | QWAC-11, QWAC-13, QWAC-15 | T-13, T-14 | P0 | - | Existing | - |
| T-16 | HotelResults page | `HotelResults.tsx` | FR-3, FR-4, FR-5 | QWAC-12, QWAC-14, QWAC-16 | T-13, T-14 | P0 | - | Existing | - |
| T-17 | Auth page | `Auth.tsx` | FR-1 | QWAC-9 | T-11 | P0 | - | Existing | - |
| T-18 | App routing | `App` routing (React Router) | FR-2, FR-3 | Not Found | T-12, T-15, T-16, T-17 | P0 | - | Existing | - |
| T-19 | Backend auth route tests | `src/backend/tests` | FR-1 | QWAC-9 | T-05, T-08 | P0 | - | Existing (coverage extent Not Found) | - |
| T-20 | Backend search route tests | `src/backend/tests` | FR-2, FR-3 | QWAC-11, QWAC-12 | T-06, T-07 | P0 | - | Existing (coverage extent Not Found) | - |

### Delta (Open, Step 5)

| ID | Task | Component | Requirements covered | Jira story | Depends on | Priority | Size | Status | Parallel group |
|----|------|-----------|----------------------|-----------|-----------|----------|------|--------|----------------|
| T-25 | Create `lib/respond.ts`: map nullish fields to literal `Not Found`; build result envelope and empty-result guidance message. Unit tests (DRV-07, R-11) | `lib/respond.ts` | NFR-6, NFR-5, FR-2, FR-3 | Not Found | T-02 | P0 | M | Done | parallel-group-G |
| T-26 | Remove "keep all dates" fallback in `searchFlights`; zero-result date search returns empty list. Regression test with a non-matching `departure_date` (DRV-22, OQ-5, R-6) | `services/flightSearch.ts`, `routes/flights.ts` | FR-2 | QWAC-11 | T-06 | P0 | S | Done | parallel-group-G |
| T-27 | Extract registration/login validation from `routes/auth.ts` into `utils/validation.ts`; keep single `{error}` message shape. Valid/invalid case tests (DRV-08, D-4, R-12) | `utils/validation.ts`, `routes/auth.ts` | FR-1, NFR-2 | QWAC-9, QWAC-10, QWAC-18 | T-05 | P1 | M | Done | parallel-group-G |
| T-30 | Client-side hint preventing check-out on or before check-in in hotel form; server 400 stays authoritative. Component test (OQ-6, R-7) | `HotelSearchForm.tsx` / `Home.tsx` | FR-3, NFR-3 | QWAC-12 | T-12 | P2 | S | Done | parallel-group-G |
| T-28 | Wire `lib/respond.ts` into flights and hotels routes: envelope, empty-result messages (flights message suggests changing dates), `Not Found` mapping. Route tests (DRV-07, FR-2, FR-3) | `routes/flights.ts`, `routes/hotels.ts` | NFR-6, FR-2, FR-3, NFR-5 | QWAC-11, QWAC-12 | T-25, T-26 | P0 | M | Open | parallel-group-H |
| T-29 | Wire `lib/respond.ts` into `routes/auth.ts` using validation from T-27; assert no `password_hash` in any response (DRV-07, NFR-4 regression) | `routes/auth.ts` | NFR-6, NFR-4, FR-1 | QWAC-9, QWAC-10, QWAC-18 | T-25, T-27 | P1 | S | Open | parallel-group-H |
| T-31 | Handler timing test: flight and hotel search against seed under 2 s (95% over repeated calls); page-load stays manual (DRV-21, DRV-03, R-1) | `src/backend/tests` | NFR-1 | QWAC-11, QWAC-17 | T-26 | P1 | S | Open | parallel-group-H |
| T-21 | (Reconciled) Run axe-core audit over Home, Auth, results pages, cards, SortFilter, Header; confirm what existing `a11y.test.tsx` covers; add jest-axe/testing-library tests for gaps; fix violations found (DRV-04, R-2) | `src/frontend` pages and components, `a11y.test.tsx` | NFR-3 | QWAC-19 | T-13, T-14, T-17 | P1 | M | Done | parallel-group-F |
| T-22 | (Reconciled) Backend tests: no `password_hash`, JWT secret or credential field in any API response or error body; add only missing cases | `src/backend/tests` | NFR-4 | Not Found | T-05, T-06, T-07 | P1 | S | Done | parallel-group-F |
| T-23 | (Reconciled) Backend tests: malformed JSON 400, oversize 413, unexpected error generic 500 without stack; add only missing cases; confirm `asyncHandler` forwards async errors | `src/backend/tests`, `middleware/errorHandler.ts` | NFR-5 | Not Found | T-08 | P1 | S | Done | parallel-group-F |
| T-32 | Tests for operational endpoints `/api/health` and `/api/flights/airports`; recorded as untraced to any FR/NFR (DRV-09). No production change | `src/backend/tests` | Not Found (untraced, DRV-09) | Not Found | T-08 | P2 | S | Done | parallel-group-F |
| T-24 | (Reconciled, re-scoped) `Not Found` sentinel and empty-result tests across layers: backend empty flights/hotels (200, not 404), unknown route `{error:'Not Found'}`, frontend cards render `Not Found` values as-is and empty/error states show messages | `src/backend/tests`, `FlightCard.tsx`, `HotelCard.tsx`, `FlightResults.tsx`, `HotelResults.tsx` | NFR-6, NFR-5, FR-4 | Not Found | T-28, T-13 | P1 | M | Open | - |
| T-33 | Make popular-route links return results after T-26 removed the date fallback. Options evaluated: (a) omit `departure_date` from popular-route links in `PopularRoutes.tsx`; the backend already treats the date as optional (`optionalIsoDate` in `routes/flights.ts`), so no backend change; (b) re-date seed flights in `seed.ts` (currently 2027-02-15 to 2027-02-22) to a rolling window, which edits shared seed data used by existing tests (T-19, T-20, T-31) and needs a date helper in the backend. Chosen: (a), least risky (one frontend component, no shared data or backend contract change). Test: component test that clicking each popular route navigates to `/flights` with origin, destination and passengers and no `departure_date`; plus a backend route test that an origin/destination search without a date returns seed results (OQ-5, DRV-22) | `src/frontend/src/components/PopularRoutes.tsx` (+ its test), `src/backend/tests` (test only) | FR-2 | QWAC-11 | T-26 | P1 | S | Open | - |

Dependencies reference IDs only; all Existing tasks are treated as satisfied. No cycles: Open tasks depend only on Existing tasks, or on T-25/T-26/T-27/T-28 (acyclic, in the order G, H, T-24; T-33 depends only on Done T-26).

---

## Parallel Group Summary

Groups A to E from v1.0.0 cover Existing tasks only and are closed (no dispatch). Step 5 dispatches one implementer per open group.

| Group | Tasks | Can start when | Shared-file note |
|-------|-------|----------------|------------------|
| parallel-group-F | T-21, T-22, T-23, T-32 | Immediately (depend only on Existing tasks) | Touch different test files; T-22 and T-23 both in `src/backend/tests`, keep separate files |
| parallel-group-G | T-25, T-26, T-27, T-30 | Immediately (depend only on Existing tasks) | T-26 edits flight service; T-27 edits `routes/auth.ts` and `utils/validation.ts`; no overlap |
| parallel-group-H | T-28, T-29, T-31 | Each when its own dependencies finish: T-28 after T-25 and T-26; T-29 after T-25 and T-27; T-31 after T-26 | T-28 and T-31 both touch flight behaviour, different files |
| (sequential) | T-24 | After T-28 | - |
| (sequential, no group) | T-33 | Immediately (T-26 Done) | Not grouped: T-21 audits Home, which renders `PopularRoutes.tsx`, and `a11y.test.tsx` references it, so a fix in T-21 could touch the same file; T-33 adds a backend test file that may sit beside T-28 and T-22 tests. Run T-33 as its own change, or after T-21 if both are active |

---

## Blocked tasks

| Task | Cannot start until | Reason |
|------|--------------------|--------|
| T-28 | T-25 and T-26 | Needs the respond helper and the corrected flight service |
| T-29 | T-25 and T-27 | Needs the respond helper and extracted validation |
| T-31 | T-26 | Timing test should measure the corrected (no-fallback) flight search |
| T-24 | T-28 | Tests the wired `Not Found` mapping and empty-result envelopes |

All other Open tasks (T-21, T-22, T-23, T-32, T-33) are unblocked once this plan is approved (T-25, T-26, T-27, T-30 are Done).

---

## Critical Path

T-25 -> T-28 -> T-24 (also T-26 -> T-28 -> T-24). Secondary: T-27 -> T-29. T-33 is off the critical path. Existing baseline (T-01 to T-20) is already complete and off the critical path. Durations Not Found.

---

## Definition of Done

- [ ] Each Open task merged as one reviewable change with its tests; each test names its FR/NFR.
- [ ] `npm test`, `npm run build` and `npm run lint` pass from the repo root.
- [ ] FR-2: a date-matched flight search with no match returns `{flights: [], message}` suggesting a date change; regression test present (T-26, T-28).
- [ ] FR-2: popular-route links on Home return seed results (T-33).
- [ ] NFR-6: `lib/respond.ts` exists, is used by flights, hotels and auth routes, and unit tests show nullish fields emitted as `Not Found` (T-25, T-28, T-29, T-24).
- [ ] FR-1 / NFR-2: registration and login validation lives in `utils/validation.ts` (T-27).
- [ ] FR-3: hotel form hints on invalid check-out; server still returns 400 (T-30).
- [ ] NFR-1: timing test under 2 s on seed data passes (T-31).
- [ ] NFR-3: axe-core audit run, violations fixed or recorded (T-21).
- [ ] NFR-4: no credential fields in any response (T-22, T-29). NFR-5: 400/413/500 handling tested (T-23).
- [ ] No secrets in code, logs or commits; no invented data; undeterminable values emitted as `Not Found`.
- [ ] Human has approved this plan before Step 5 begins.

---

## Coverage

### FR/NFR coverage

| Req | Tasks (Open delta in bold) | Covered? |
|-----|----------------------------|----------|
| FR-1 | T-05, T-11, T-17, T-19, **T-27, T-29** | Yes |
| FR-2 | T-03, T-06, T-12, T-15, T-20, **T-25, T-26, T-28, T-33** | Yes |
| FR-3 | T-07, T-12, T-16, **T-25, T-28, T-30** | Yes |
| FR-4 | T-13, T-15, T-16, **T-24** | Yes |
| FR-5 | T-06, T-07, T-14, T-15, T-16 | Yes (Existing; no Open task) |
| NFR-1 | T-08, **T-31** | Partial: page-load (3 s) has no automated test (manual, DRV-21) |
| NFR-2 | T-01, T-04, T-05, **T-27** | Partial: HTTPS only in production is deployment-level; mechanism Not Found (R-10) |
| NFR-3 | **T-21**, **T-30** | Yes (audit outcome pending) |
| NFR-4 | **T-22, T-29** | Yes |
| NFR-5 | T-08, **T-23, T-24, T-25, T-28** | Yes |
| NFR-6 | **T-24, T-25, T-28, T-29** | Yes |

Requirements not covered by any task: none. Gaps inside a covered requirement: NFR-2 HTTPS mechanism and NFR-1 automated page-load test (both Not Found in requirements/architecture; no task invented).

### DRV finding coverage

| Finding | Disposition | Task |
|---------|-------------|------|
| DRV-01 | Accepted, no change (config already guards); deployment check of `NODE_ENV` | No task (deployment) |
| DRV-02, DRV-03 | Deferred / timing via DRV-21 | DRV-03: T-31 |
| DRV-04 | Deferred to audit before release | T-21 |
| DRV-05 | No action | No task |
| DRV-06 | Deferred by human | Not planned |
| DRV-07 | Accepted, implement | T-25, T-28, T-29, T-24 |
| DRV-08 | Accepted; extraction in plan, field-level errors deferred | T-27 |
| DRV-09 | Accepted; untraced endpoints | T-32 (tests only) |
| DRV-10 | Accepted; baseline plus delta | This plan (Existing T-01 to T-20) |
| DRV-11 to DRV-14 | Deferred | Not planned |
| DRV-15 to DRV-19 | Accepted; architecture/doc edits already made, no code needed | No code task (documentation resolved in architecture 1.3.0/1.4.0) |
| DRV-20 | Accepted (claim removed); optional guard only if human requests | Not planned |
| DRV-21 | Deferred to impl plan | T-31 (page load manual) |
| DRV-22 | Accepted | T-26, T-28, T-33 (popular-route follow-up) |

Every accepted finding that needs code maps to a task.

### Jira story coverage

| Key | Tasks |
|-----|-------|
| QWAC-9 | T-05, T-11, T-17, T-19, T-27, T-29 |
| QWAC-10 | T-05, T-27, T-29 |
| QWAC-11 | T-03, T-06, T-12, T-15, T-20, T-26, T-28, T-31, T-33 |
| QWAC-12 | T-03, T-07, T-12, T-16, T-20, T-28, T-30 |
| QWAC-13 | T-13, T-15 |
| QWAC-14 | T-13, T-16 |
| QWAC-15 | T-06, T-14, T-15 |
| QWAC-16 | T-07, T-14, T-16 |
| QWAC-17 | T-31 |
| QWAC-18 | T-27, T-29 |
| QWAC-19 | T-21 |

Created stories without a task: none. NFR-4, NFR-5 and NFR-6 have no Jira stories (requirements OQ-4).
