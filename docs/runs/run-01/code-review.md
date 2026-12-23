<!-- agent: code-reviewer | version: 2026-12-07 | step: 6 | trace: run-travel-booking-20261207 -->
# Code Review: Travel Booking App (Step 6, fresh re-review)

**Scope:** `src/backend` and `src/frontend` with their tests at current HEAD. `tests/` holds only `.gitkeep`; tests are co-located (`src/backend/tests`, `src/frontend/src/**/*.test.*`).
**Sources:** `docs/requirements.md` v1.1.0 (FR-1..FR-5, NFR-1..NFR-6, QWAC-1..QWAC-8).
**Method:** static read of all backend source and the key frontend files, plus read-only runs of `npm audit` (full and `--omit=dev`) in both packages, both test suites and `tsc --noEmit`. No source was modified. No `.env` or secret was read.
**Results:** backend 161 tests pass (6 files), frontend 84 tests pass (13 files), backend and frontend type-checks clean. `npm audit --omit=dev`: 0 vulnerabilities in both. Full `npm audit`: 5 vulnerabilities in each package (2 moderate, 1 high, 2 critical), all in the dev toolchain.

## Summary

| Area | Rating | Open FAIL items |
|------|--------|-----------------|
| Correctness | PASS | 0 |
| Security | FAIL | 1 (S-2, Medium) |
| Error Handling | PASS | 0 |
| Test Coverage | PASS | 0 |
| Code Clarity | PASS | 0 |
| DRY Principle | FAIL | 1 (D-2, Low) |
| Dependency Safety | FAIL | 1 (P-2, Medium, dev-only) |

3 of 7 areas FAIL. **No High finding remains.** Medium: S-2, N-1, P-2. Low: D-2, N-4, TC-1.

## Changes since the previous pass

| ID | Previous | Now | Evidence |
|----|----------|-----|----------|
| N-2 dev JWT key allowed under `NODE_ENV=test` | Low, open | Fixed | `config.ts:10` allows the dev key only for `development`. `vitest.config.ts` injects a throwaway `JWT_SECRET`. Tests `config.test.ts:25-30`. |
| N-3 hotel dates not validated | Low, open | Fixed | `routes/hotels.ts:16-26` uses `optionalIsoDate` (400 on bad date) and requires `checkout > checkin`. Tests `api.test.ts:158-190`, `security.test.ts:117-118`. |
| P-1 react-router | Fixed | Still fixed | `npm audit --omit=dev` is 0 in both packages. |
| S-1, E-1, E-2, D-1, T-1, T-2 | Fixed | Still fixed | `config.ts`, `errorHandler.ts`, `asyncHandler.ts`, `useResultsQuery.ts`. |
| S-2 token in localStorage | Medium, open | Open | `auth/session.ts:18-21`. |
| N-1 hardening | Medium, open | Open | See Security. |
| D-2 route repetition | Low, open | Open | See DRY. |
| N-4 nits | Low, open | Open (partly) | See Security and Error Handling. |

---

## 1. Correctness: PASS

- FR-1 / QWAC-1: register validates, returns 201, 400 and 409 (`routes/auth.ts:31-83`). Login returns a JWT or a generic 401 (`routes/auth.ts:85-102`). The user object returned is a whitelist without the hash (`routes/auth.ts:50-55`).
- FR-2 / QWAC-2: origin, destination, date and passengers are validated (`routes/flights.ts:15-37`). An empty result returns 200 with the "Try different dates or nearby airports" message (`routes/flights.ts:78-84`). The 2 s criterion is trivially met with in-memory data but no test measures it.
- FR-3 / QWAC-3: an empty city returns 200, an empty list and a guidance message (`routes/hotels.ts:53-57`). Filters and dates are validated first.
- FR-4 / QWAC-4/5: all required card fields are rendered (`FlightCard.tsx:30-62`, `HotelCard.tsx:27-66`). Card tests assert them.
- FR-5 / QWAC-6/7: flights sort price asc/desc and duration, stops filter and inclusive min/max price (`flightSearch.ts:22-55`). Hotels sort price and stars, max price, free cancellation, AND amenities (`hotelSearch.ts:16-34`).
- NFR-3 / QWAC-8: labels and axe-core tests exist. The colour-contrast rule is disabled in jsdom (`a11y.test.tsx`), so contrast is unverified (`Not Found`).
- NFR-6: nothing is invented. The only `Not Found` literal is the 404 body (`app.ts:22`). Observation: a hotel `description`, `rating` and `reviews_count` are required by `types.ts:24-35`, so a seed record missing them would render `undefined`/crash (`HotelCard.tsx:54` calls `rating.toFixed`). Seed data is complete today, so this is not a FAIL.
- Observation (confirm with the product owner): flight search falls back to all dates when none match `departure_date` (`flightSearch.ts:49-53`). It is tested. `guests` is validated but does not filter hotels (`routes/hotels.ts:28`).

## 2. Security: FAIL

| Check | Result | Evidence |
|-------|--------|----------|
| JWT secret handling | PASS | `config.ts:8-12`: required unless `NODE_ENV=development`. HS256 pinned (`middleware/auth.ts:20,28`). `index.ts:4-9` fails fast with a secret-free message. |
| Password hashing | PASS | bcryptjs, 10 rounds, password capped at 72 characters (`routes/auth.ts:14,76`, `utils/validation.ts:3`). |
| Secrets excluded from output | PASS | Hash never returned (`routes/auth.ts:50-55`). Only the error message is logged (`errorHandler.ts:20`). The startup log prints the port only (`index.ts:14`). |
| Input validation | PASS | Strings, arrays, objects, lengths, dates, enums and numbers are validated server-side (`utils/validation.ts`, `utils/params.ts`, `routes/auth.ts:25-48`). Tested in `security.test.ts`. |
| Rate limiting | PASS, with notes | `routes/auth.ts:18`, `middleware/rateLimit.ts`. See N-1. |
| Frontend token storage | FAIL | S-2. |

**S-2 (FAIL, Medium): 7-day JWT and user object stored in `localStorage`** (`auth/session.ts:18-21`, expiry at `middleware/auth.ts:28`). Any XSS can steal it. No `dangerouslySetInnerHTML` was found and no route currently requires the token, which limits the impact today.
Fix: set the token in an HttpOnly, Secure, SameSite=Strict cookie from the API, or record an explicit risk acceptance, shorten the expiry and store only the token.

**N-1 (Medium, hardening, not a FAIL on its own):**
- No `helmet` security headers (`app.ts`).
- CORS origins hard-coded to localhost (`app.ts:10`), so production needs a code change.
- The limiter keys on `req.ip` (`rateLimit.ts:22`) with no `trust proxy` setting. Behind a proxy all clients share one bucket. It is in-memory and single-process, and it counts successful requests too.
Fix: add `helmet()`, read CORS origins from an env var, configure `trust proxy` from config, and document the single-process limiter.

**N-4 (Low):**
- `parseBoundedInt` uses `parseInt`, so `passengers=2abc` is accepted as 2 (`utils/params.ts:12`). Fix: `Number(raw)` plus `Number.isInteger`.
- Email is not trimmed before the pattern check (`routes/auth.ts:39,66`), so `" a@b.co"` gets 400. Acceptable but unfriendly.
- Login skips bcrypt for unknown users (`routes/auth.ts:95`), so timing reveals which emails exist. Registration 409 already reveals this.
- `useCountParam` uses `parseInt` too (`useResultsQuery.ts:16`), which is harmless because the server re-validates.

## 3. Error Handling: PASS

- Malformed JSON gives 400, oversize body 413, anything else a generic 500 with no stack or path (`errorHandler.ts:11-22`). Tested in `security.test.ts`.
- Async rejections reach the error middleware (`asyncHandler.ts:7-9`). Tested.
- Empty results and an empty city return 200 with guidance on both searches. Unknown routes return the `Not Found` JSON (`app.ts:21-23`).
- Missing files: N/A. Seed data is a compiled TypeScript module (`data/seed.ts`), so there is no file read to fail.
- Frontend: error state on API failure (`useResultsQuery.ts:26-31`). `Auth.tsx:10-15` shows the server message or a generic one. Corrupt localStorage is caught (`session.ts:10-16`).
- Residual (Low): `errorHandler` maps only two body-parser error types, so other 4xx parser errors become 500 (`errorHandler.ts:12-19`). Fix: honour `err.status` below 500. There is no `unhandledRejection`/`uncaughtException` logger (`index.ts`).

## 4. Test Coverage: PASS

- Backend (161 tests): happy paths and 400/401/404/409 for every route, all FR-5 filters, empty city and empty result, hotel date validation, JWT forgery/expiry/algorithm, error middleware, rate limiter, config (`api.test.ts`, `security.test.ts`, `config.test.ts`, `helpers.test.ts`, `auth-middleware.test.ts`, `airports.test.ts`).
- Frontend (84 tests): axe-core audits, Auth, results pages, header, sort/filter, session, dates, `deriveResultsState`.
- TC-1 (Low): no keyboard-only flow test, no timing test for NFR-1, and `useResultsQuery` query-key construction is tested only indirectly (`Results.test.tsx`). No test for a card rendered with missing optional data. Co-located test layout differs from the `tests/` folder in CLAUDE.md and should be documented.
- Stderr noise: `Auth.test.tsx` emits React `act(...)` warnings (not failures). Fix: wrap the state updates in `await waitFor`/`findBy`.

## 5. Code Clarity: PASS

- Names are self-explanatory (`resolveJwtSecret`, `createAuthRateLimiter`, `optionalIsoDate`, `deriveResultsState`, `useResultsQuery`). Functions are small. Comparator maps replace branching.
- Non-blocking: `routes/flights.ts:14-87` is a 70-line handler. `hotelSearch.ts:35-36` lacks a blank line between functions. `verifyToken` is exported but applied to no route. `useResultsQuery`'s key relies on `Object.values` order (`useResultsQuery.ts:45`). `FlightCard.tsx:39,50` parses airport codes with `split('(')`, which is fragile.

## 6. DRY Principle: FAIL

**D-2 (FAIL, Low):**
- `routes/flights.ts:15-65` repeats "parse, null check, respond 400" 8 times and `routes/hotels.ts:10-49` 6 times, including identical `max_price` blocks (`flights.ts:51-55`, `hotels.ts:39-43`).
- Both services define a `COMPARATORS` map and a case-insensitive match (`flightSearch.ts:22,31`, `hotelSearch.ts:21,30`). The "empty result gives 200 plus message" shape is duplicated (`flights.ts:78-84`, `hotels.ts:66-73`).
- The `Select` button and card shell are duplicated in both cards (`FlightCard.tsx:27,62`, `HotelCard.tsx:21,77`).
Fix: add a `validateQuery(rules)` helper that returns parsed values or the first error, move `includesIgnoreCase` to `utils/`, share a `parseMaxPrice` rule, and extract a `ResultCard` shell.

## 7. Dependency Safety: FAIL

- `npm audit --omit=dev`: 0 vulnerabilities in `src/backend` and `src/frontend`. Production dependencies are clean (`react-router-dom@^7.18.7`).
- Full `npm audit`: 5 vulnerabilities in each package (2 moderate, 1 high, 2 critical), all through `vitest@^1.2.2` (`backend/package.json:28`, `frontend/package.json:32`) and `vite@^5.0.11` (`frontend/package.json:31`). Named advisories: `tinypool <=2.1.1` (critical, prototype-pollution to RCE, GHSA-5gmw-xhrv-c9v3 and GHSA-85c8-ppgw-ccpr) and `esbuild <=0.24.2` (moderate, reachable via `vite`, `vite-node`, `vitest`). I did not confirm which package is the "high" item.

**P-2 (FAIL, Medium, dev-only):** the vulnerable code runs only in the developer machine and CI, not in production. The esbuild issue affects the Vite dev server that `npm run dev` starts. Fix: upgrade `vitest` (audit suggests 5.1.2, a breaking change) and `vite` to patched majors, then rerun both suites. Do not run `npm audit fix --force` blindly. Until then, avoid running tests on untrusted code and do not expose the dev server.

---

## Prioritised Fix List

| # | Priority | ID | Fix | Area |
|---|----------|----|-----|------|
| 1 | P1 (Medium) | P-2 | Upgrade `vitest` and `vite` in both packages to patched versions; rerun tests and audit. | Dependency Safety |
| 2 | P1 (Medium) | S-2 | Move the token to an HttpOnly cookie, or record a risk acceptance, shorten the expiry and store only the token. | Security |
| 3 | P1 (Medium) | N-1 | Add `helmet`, env-configurable CORS origins and `trust proxy`; document the single-process in-memory limiter. | Security |
| 4 | P2 (Low) | D-2 | Add a shared query-validation helper, `includesIgnoreCase`, a shared `max_price` rule and a `ResultCard` shell. | DRY |
| 5 | P3 (Low) | N-4 | Use `Number.isInteger` in `parseBoundedInt`, map other 4xx parser errors to 400, trim the email, add an `unhandledRejection` logger. | Security / Error Handling |
| 6 | P3 (Low) | TC-1 | Add a keyboard-flow test, a query-key test, a missing-field card test; fix `act` warnings; document the co-located test layout. | Test Coverage |

**FAIL counts:** areas rated FAIL: 3 of 7 (Security, DRY Principle, Dependency Safety). Open FAIL items: 3 (S-2 Medium, P-2 Medium, D-2 Low). **High findings remaining: none.**

**Human review required before Step 7.**
