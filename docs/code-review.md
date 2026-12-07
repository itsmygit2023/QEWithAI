# Code Review: Travel Booking App (Step 6, re-review)

**Scope:** `src/backend` and `src/frontend` with tests at current HEAD. `tests/` holds only `.gitkeep`; tests are co-located (`src/backend/tests`, `src/frontend/src/**/*.test.*`).
**Sources:** `docs/requirements.md` v1.1.0, `docs/jira-stories.md` (QWAC-1..QWAC-8).
**Method:** static read of every changed file, `npm audit --omit=dev` in both packages, and a run of both test suites plus `tsc --noEmit` (read-only checks). No source was modified. No `.env` or secrets were read.
**Results:** backend 154 tests pass (6 files), frontend 81 tests pass (12 files), both type-checks are clean, both audits report 0 vulnerabilities.

## Summary

| Area | Rating | FAIL items |
|------|--------|-----------|
| Correctness | PASS | 0 |
| Security | FAIL | 1 (S-2, Medium, localStorage token) |
| Error Handling | PASS | 0 |
| Test Coverage | PASS | 0 |
| Code Clarity | PASS | 0 |
| DRY Principle | FAIL | 1 (D-2, Low) |
| Dependency Safety | PASS | 0 |

Areas rated FAIL: 2 of 7 (down from 5). Open FAIL items: 2 (S-2 Medium, D-2 Low), down from 10. **No High finding remains.** There are 2 Medium items (S-2 and the new N-1 below, which is a hardening gap rather than a FAIL) and several Low items.

---

## Re-review: status of previous findings

| ID | Previous severity | Status | Evidence |
|----|------------------|--------|----------|
| S-1 JWT fallback secret | High | **Fixed** | `config.ts:11-15` has no hard-coded production fallback. `JWT_SECRET` is required unless `NODE_ENV` is exactly `development` or `test`. `middleware/auth.ts:20,28` use `resolveJwtSecret` and pin `algorithms: ['HS256']`. `index.ts:5` calls `assertConfig` and exits 1 on failure. `npm start` (`node dist/index.js`) does not default NODE_ENV, so an unset env fails fast. `dev.ts:3` sets only `development` when unset and never overrides an explicit value. Tests: `security.test.ts:23-65` cover round trip, forged, expired, HS512, `alg=none`, the old public secret, and refusal to sign in production. The old secret string is absent from `src/`. See N-2 for a small residual. |
| S-2 token in localStorage | Medium | **Open (accepted risk not yet recorded)** | `auth/session.ts:18-21` still stores the 7-day JWT (`middleware/auth.ts:28`) and the user object in localStorage. No `dangerouslySetInnerHTML` or similar was found in the frontend. |
| S-3 input validation gaps | High | **Partially fixed** (core fixed; hardening items remain) | Fixed: array and object query params give 400 (`utils/validation.ts:12-15`, `utils/params.ts:11-39`, `routes/flights.ts:15-37`, `routes/hotels.ts:13-29`). Body fields are type-checked, length-capped (name 100, email 254, password 72) and whitespace-only names are rejected (`routes/auth.ts:25-48`). `departure_date` is a strict calendar date (`utils/validation.ts:18-29`). Auth rate limiter added (`middleware/rateLimit.ts`, `routes/auth.ts:18`). Tests at `security.test.ts:105-200`. Still open (known, not fixed): hotel `checkin`/`checkout` accept any string up to 30 characters (`routes/hotels.ts:7-24`), no `helmet`, CORS list is hard-coded (`app.ts:10`), and the limiter trusts `req.ip` with no `trust proxy` setting. See N-1. |
| E-1 no error middleware | High | **Fixed** | `middleware/errorHandler.ts:11-22` returns 400 for malformed JSON, 413 for oversized bodies and a generic 500 otherwise. It logs only `err.message`. It is registered last (`app.ts:25`). Tests: `security.test.ts:67-103` assert no stack, no path and no message leak. |
| E-2 async rejections | Low | **Fixed** | `middleware/asyncHandler.ts:4-10` forwards rejections via `.catch(next)`. Both auth handlers use it (`routes/auth.ts:57,85`). Test: `security.test.ts:100`. |
| T-1 negative and security tests | Medium | **Fixed** | `security.test.ts` (23 `it` blocks, 53 cases with `it.each`) covers malformed JSON, type confusion, forged, expired and wrong-algorithm tokens, no-stack-trace assertions, length limits, dates and the rate limiter. |
| T-2 a11y and Auth tests | Medium | **Fixed** (see TC-1 for a note) | `a11y.test.tsx` runs axe-core with WCAG 2 A/AA, 2.1 A/AA and best-practice tags over the main screens (16 tests). `pages/Auth.test.tsx` has 7 tests for login, register, error and tab behaviour. `Header.test.tsx` and form tests were added. |
| P-1 react-router vulnerable | Medium | **Fixed** | `frontend/package.json` now declares `react-router-dom@^7.18.7`. `npm audit --omit=dev` reports 0 vulnerabilities. The frontend tests and `tsc` pass on v7. `App.tsx:1` uses `BrowserRouter, Routes, Route`, which is unchanged in v7. |
| D-1 results page duplication | Medium | **Fixed** | `components/useResultsQuery.ts` provides `useUrlParams`, `useCountParam`, `deriveResultsState` and `useResultsQuery`. The query key is built from the `params` object (`:45`), so a new filter cannot be forgotten. `FlightResults.tsx:29-61` and `HotelResults.tsx:85-123` now share the skeleton. Test: `useResultsQuery.test.ts` (5 cases for the state precedence). |
| D-2 route and service repetition | Low | **Partially fixed** | Validation moved to shared helpers (`utils/validation.ts`, `utils/params.ts`), but each route still repeats the "parse, check null, respond 400" block: 8 times in `routes/flights.ts:15-65` and 5 times in `routes/hotels.ts:13-47`. Both services still have their own `COMPARATORS` map and case-insensitive match (`flightSearch.ts:31`, `hotelSearch.ts:30`). |
| P3 unused `SearchQuery` type | Low | **Fixed** | No `SearchQuery` remains in `src/backend`. |
| P3 untrimmed city in message | Low | **Fixed** | `routes/hotels.ts:51,68` use the trimmed city. Test: `security.test.ts:146-149`. |
| Hotel checkin/checkout bad-format fallback | (known) | **Open (known)** | `routes/hotels.ts:7,49` and `hotelSearch.ts:37-41`. See N-3. |
| helmet, configurable CORS, rate limiter behind proxies | (known) | **Open (known)** | See N-1. |

---

## 1. Correctness: PASS

- QWAC-1 (register): validation and 201/400/409 in `routes/auth.ts:31-83`. The response whitelists the user fields (`routes/auth.ts:50-55`).
- QWAC-2 (flight search): the route, seats and date filters work, and the empty result returns 200 with the "Try different dates or nearby airports" message (`routes/flights.ts:78-84`). The 2 s criterion is trivially met with in-memory data and is not measured by any test.
- QWAC-3 / FR-3 (empty city): `routes/hotels.ts:51-55` returns 200 with `hotels: []` and a prompt. Filter params are validated first. The frontend does not call the API without a city (`HotelResults.tsx:96`).
- QWAC-6 / FR-5 flights: sort, stops and inclusive min/max price, with min greater than max rejected (`flightSearch.ts:22-55`, `routes/flights.ts:62-65`).
- QWAC-7 / FR-5 hotels: sort by price and stars, max price, free cancellation and AND amenities (`hotelSearch.ts:16-35`).
- QWAC-4 / QWAC-5: card details are asserted in `Results.test.tsx`.
- QWAC-8: labels, fieldsets and legends are present, and axe-core now backs the claim, with the colour-contrast rule disabled (`a11y.test.tsx:36-43`). Contrast is therefore still Not Found (unverified).
- NFR-6: no data is invented. The only `Not Found` literal is the 404 body (`app.ts:22`).
- Observation, not a FAIL: flight search falls back to all dates when none match `departure_date` (`flightSearch.ts:49-53`). It is documented and tested. Confirm with the product owner.
- Observation: `guests` is validated on the hotel route (`routes/hotels.ts:26`) but is not used for filtering, which is consistent with the requirements.
- Observation: login (S-2) is Draft in Jira but implemented.

## 2. Security: FAIL

| Check | Result | Evidence |
|-------|--------|----------|
| JWT secret handling | PASS | `config.ts:11-15`, `middleware/auth.ts:20,28`. The error message never contains the secret. |
| bcrypt and login | PASS | `routes/auth.ts:76,95` (bcryptjs, 10 rounds, generic 401). Password capped at 72 characters. |
| Hash never returned | PASS | `routes/auth.ts:50-55`. |
| Secrets in logs | PASS | The only logging is the startup line, the config message (`index.ts:7,14`) and the error message in `errorHandler.ts:20`. No tokens or passwords are logged. |
| Input validation | PASS | `utils/validation.ts`, `utils/params.ts`, `routes/auth.ts:25-48`, with tests. |
| Rate limiting | PASS, with notes | `middleware/rateLimit.ts`, wired at `routes/auth.ts:18` for `/register` and `/login`. Default is 20 per 15 minutes per IP. See N-1. |
| CORS | PASS, with note | Explicit localhost allow-list, no wildcard, no credentials (`app.ts:10`). Not configurable (N-1). |
| Frontend token storage | FAIL (S-2) | `auth/session.ts:18-21`. |

**S-2 (FAIL, Medium): token and user stored in `localStorage`.** Any XSS can read the 7-day token. React escaping and the absence of raw HTML injection lower the likelihood, but the exposure is persistent. No requirement currently depends on it, since `verifyToken` guards no route.
Fix: either move to an HttpOnly, Secure, SameSite cookie set by the API, or record an explicit risk acceptance, shorten the token lifetime and store only the token (re-fetch the user).

**N-1 (Medium, hardening, not a FAIL on its own): remaining deployment hardening.**
- No security headers (`app.ts` has no `helmet`).
- CORS origins are hard-coded to localhost (`app.ts:10`), so production needs a code change.
- The limiter keys on `req.ip` (`rateLimit.ts:22`). Behind a reverse proxy without `app.set('trust proxy', ...)` every client shares the proxy IP, so one user can lock out everyone; with a naive `trust proxy: true`, the header can be spoofed to bypass it. The limiter is also in-memory per process, and it counts successful requests as well as failures.
- `dev.ts` and the `test` env: `resolveJwtSecret` also allows the public dev key when `NODE_ENV=test` (N-2).
Fix: add `helmet()`, read CORS origins from an env var (comma-separated, default localhost for dev), set `trust proxy` from config, and document that the limiter is single-process.

**N-2 (Low): public dev key allowed under `NODE_ENV=test`.** `config.ts:2,13` accepts `test` as well as `development`. A deployment that is mistakenly started with `NODE_ENV=test` and no `JWT_SECRET` would sign tokens with a key that is public in git. The auth limiter is also effectively disabled under `test` (`rateLimit.ts:39-43`). Fix: allow the dev key only for `development`, and have the test setup set `JWT_SECRET` instead.

**N-3 (Low): hotel dates not validated.** `checkin` and `checkout` are accepted as any string up to 30 characters (`routes/hotels.ts:7-24`). `countNights` falls back to 1 night for bad input (`hotelSearch.ts:37-41`), so no crash occurs, but invalid dates are silently accepted, unlike `departure_date`. A checkout before checkin also silently gives 1 night. Fix: reuse `optionalIsoDate` and return 400, plus a `checkout > checkin` check.

**N-4 (Low): minor input and error-path nits.**
- `parseBoundedInt` uses `parseInt`, so `passengers=2abc` is accepted as 2 (`utils/params.ts:12`). Use `Number` plus `Number.isInteger`.
- Email is lower-cased but not trimmed, so `" a@b.co"` fails the pattern and is rejected with 400, which is acceptable but unfriendly (`routes/auth.ts:39,66`).
- Login returns early for an unknown user without running bcrypt, so response timing reveals which emails exist (`routes/auth.ts:95`). Registration 409 reveals this anyway, so it is low value.
- `errorHandler` maps only two body-parser error types. Other client errors (for example an unsupported charset or content encoding) become a 500 (`errorHandler.ts:11-21`). Use `err.status` below 500 for a generic 400.
- The user store is an in-memory Map, so accounts are lost on restart (MVP-acceptable).

## 3. Error Handling: PASS

- Malformed JSON, oversized bodies and unexpected errors give generic JSON with no stack or path (`errorHandler.ts:11-22`, tested).
- Async rejections reach the error middleware (`asyncHandler.ts:4-10`, tested).
- Startup fails fast with a clear, secret-free message when `JWT_SECRET` is missing (`index.ts:4-9`).
- Empty results and empty city return 200 with a message on both searches.
- Missing files: N/A. Seed data is a compiled TS module (`data/seed.ts`).
- The frontend shows an error state when the API fails, and `Auth.tsx` shows only server error strings, with a generic message for unexpected failures (`Auth.test.tsx:97`). Corrupt localStorage is handled (`session.ts:10-16`).
- Residual (Low): no `unhandledRejection` or `uncaughtException` logger, and other 4xx body-parser errors map to 500 (N-4). Neither blocks PASS.

## 4. Test Coverage: PASS

- Backend: 154 passing tests across 6 files, covering every FR-5 filter, 400 validation, empty results, Not Found paths, auth, JWT, error handling and the rate limiter (`api.test.ts`, `security.test.ts`, `helpers.test.ts`, `config.test.ts`, `auth-middleware.test.ts`, `airports.test.ts`).
- Frontend: 81 passing tests across 12 files, including axe-core audits (`a11y.test.tsx`), Auth (`Auth.test.tsx`), results pages, `Header`, `SortFilter`, and `deriveResultsState`.
- TC-1 (Low, observation): `useResultsQuery.test.ts` tests only the pure `deriveResultsState`, not the query-key construction that D-1 introduced. A test that changing a filter triggers a new request exists at the page level (`Results.test.tsx`), so this is covered indirectly. A keyboard-only interaction test and a 2 s response timing test (NFR-1) are still absent. The colour-contrast axe rule is disabled in jsdom, so contrast is not verified.
- `tests/` at the repo root remains empty by the CLAUDE.md layout. Co-located tests are acceptable, but the choice should be documented.

## 5. Code Clarity: PASS

- Names are self-explanatory (`resolveJwtSecret`, `createAuthRateLimiter`, `optionalIsoDate`, `deriveResultsState`, `useResultsQuery`). Functions are small. Comparator maps replace branching.
- Minor, non-blocking: `routes/flights.ts:14-87` is still a 70-line handler. `hotelSearch.ts:35-36` lacks a blank line between functions. `verifyToken` is exported but applied to no route (only tested). `useResultsQuery`'s queryKey relies on `Object.values` order being stable, which holds as long as params objects are built in a fixed order.

## 6. DRY Principle: FAIL

D-1 is fixed (see the status table).

**D-2 (FAIL, Low): route and service duplication, partially reduced.**
- `routes/flights.ts:15-65` repeats the "parse, null check, 400" block 8 times and `routes/hotels.ts:13-47` 5 times, including the identical `max_price` blocks (`flights.ts:51-55`, `hotels.ts:37-41`).
- `COMPARATORS` plus `.sort(COMPARATORS[x ?? default])` exists in both services. Case-insensitive match logic is duplicated (`flightSearch.ts:31`, `hotelSearch.ts:30`). The "empty result gives 200 plus message" shape is duplicated.
Fix: add a `validateQuery` helper that takes a list of `{ parse, error }` rules and returns either the parsed values or sends the 400. Move `includesIgnoreCase` to `utils/`. Share a `priceInRange` predicate.

## 7. Dependency Safety: PASS

- `src/backend`: `npm audit --omit=dev` found 0 vulnerabilities.
- `src/frontend`: `npm audit --omit=dev` found 0 vulnerabilities (`react-router-dom@^7.18.7`).
- Dev-only dependencies were not audited (`--omit=dev`). The rate limiter and validators are hand-written, which removes a dependency but means they are maintained in-house (see N-1).

---

## Prioritised Fix List

| # | Priority | ID | Fix | Area |
|---|----------|----|-----|------|
| 1 | P1 (Medium) | S-2 | Move the token to an HttpOnly cookie, or record a risk acceptance, shorten the expiry and store only the token. | Security |
| 2 | P1 (Medium) | N-1 | Add `helmet`, env-configurable CORS origins, a `trust proxy` setting that matches the deployment, and document the in-memory single-process limiter. | Security |
| 3 | P2 (Low) | N-3 | Validate hotel `checkin`/`checkout` with `optionalIsoDate` and require checkout after checkin. | Security / Correctness |
| 4 | P2 (Low) | N-2 | Allow the public dev JWT key only for `NODE_ENV=development`. Set a test secret in the test setup. | Security |
| 5 | P3 (Low) | D-2 | Add a shared query-validation helper, `includesIgnoreCase` and `priceInRange` predicates. | DRY |
| 6 | P3 (Low) | N-4 | Use `Number.isInteger` in `parseBoundedInt`, map other body-parser 4xx errors to 400, trim the email, and add an `unhandledRejection` logger. | Error Handling |
| 7 | P3 (Low) | TC-1 | Add a keyboard-flow test, a query-key test for `useResultsQuery`, and document the co-located test layout. | Test Coverage |

**FAIL counts:** areas rated FAIL: 2 of 7 (Security, DRY Principle). Open FAIL items: 2 (S-2 Medium, D-2 Low). Previous total was 10 FAIL items in 5 areas. Fixed: S-1, E-1, E-2, T-1, T-2, P-1, D-1 and both P3 items. Partially fixed: S-3, D-2.

**High findings remaining: none.** The previous three High items (S-1, E-1, S-3) are resolved or reduced to Medium and Low hardening items. Remaining Medium: S-2 and N-1. Remaining Low: N-2, N-3, N-4, D-2, TC-1.

**Human review required before Step 7.**
