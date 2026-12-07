# Code Review: Travel Booking App (Step 6)

**Scope:** all of `src/backend` and `src/frontend` with tests (commit c9c6a70, HEAD 17ecca7). `tests/` holds only `.gitkeep`; tests are co-located under `src/backend/tests` and `src/frontend/src/**/*.test.*`.
**Sources:** `docs/requirements.md` v1.1.0, `docs/jira-stories.md` (QWAC-1..QWAC-8).
**Method:** static read, plus `npm audit --omit=dev` in both packages. No source was modified, no tests were run, no `.env` or secrets were read.

## Summary

| Area | Rating | FAIL items |
|------|--------|-----------|
| Correctness | PASS | 0 |
| Security | FAIL | 3 (S-1, S-2, S-3) |
| Error Handling | FAIL | 2 (E-1, E-2) |
| Test Coverage | FAIL | 2 (T-1, T-2) |
| Code Clarity | PASS | 0 |
| DRY Principle | FAIL | 2 (D-1, D-2) |
| Dependency Safety | FAIL | 1 (P-1) |

Total FAIL items: 10 across 5 areas. Areas rated FAIL: 5 of 7.

---

## 1. Correctness: PASS

- QWAC-1 (register): validation and 201/400/409 are in `src/backend/src/routes/auth.ts:22-62`. Tests cover each branch (`api.test.ts:29-53`).
- QWAC-2 (flight search): the route and service filter by route, seats and date. The empty result returns 200 with the message "No flights found for this route. Try different dates or nearby airports." (`routes/flights.ts:66-72`). This meets "suggestion to change dates". The 2 s criterion is trivially met with in-memory seed data and is not measured by any test.
- QWAC-3 / FR-3 (empty city): `routes/hotels.ts:36-39` returns HTTP 200 with `hotels: []` and a guidance message. Filter params are validated before the empty-city check (`api.test.ts:332`). The frontend never calls the API when the city is empty and shows the prompt instead (`HotelResults.tsx:40,44`). PASS.
- QWAC-6 / FR-5 flights: sort (`price_asc`, `price_desc`, `duration`), stops (`any`, `direct`, `1`), and inclusive min/max price with a min greater than max rejected (`flightSearch.ts:22-47`, `routes/flights.ts:39-53`). PASS.
- QWAC-7 / FR-5 hotels: sort by price and stars, max price, free cancellation, and amenities with AND semantics (`hotelSearch.ts:16-35`). PASS.
- QWAC-4 / QWAC-5: the card components are not walked field by field here. `Results.test.tsx:45,72` assert the details shown.
- QWAC-8 (WCAG): labels use `htmlFor`, and fieldsets have legends (`SortFilter.tsx:28-30,90-91`, `Auth.tsx:53-63`). No automated a11y audit exists, so the "meets WCAG 2.1 AA" criterion is Not Found (unverified). See T-2.
- NFR-6: no data is invented. The only `Not Found` literal is the 404 body (`app.ts:21`).
- Observation, not a FAIL: flight search silently falls back to all dates when none match `departure_date` (`flightSearch.ts:49-53`). It is documented and tested (`api.test.ts:110`), but the user may see flights that are not on their date. Confirm with the product owner.
- Observation: login (S-2) is Draft but implemented. Behaviour matches the S-2 criteria.

## 2. Security: FAIL

Checked items:

| Check | Result | Evidence |
|-------|--------|----------|
| JWT secret handling | FAIL (S-1) | `middleware/auth.ts:5` |
| bcrypt use | PASS | `routes/auth.ts:55,73`: bcryptjs, 10 rounds, async hash and compare, generic 401 for unknown user and wrong password (`routes/auth.ts:72-77`). Rounds are acceptable. |
| Password hash never returned | PASS | `authResponse` whitelists `id, name, email, role` (`routes/auth.ts:29-34`). Test at `api.test.ts:29-47`. |
| Secrets in logs | PASS | The only logging is the startup line and the config error message (`index.ts:7,14`). No request logging and no token or password logging. |
| CORS | PASS, with note | `app.ts:9` uses an explicit allow-list of localhost origins, with no wildcard and no credentials. It is hard-coded, so production needs a configurable origin (see S-3). |
| Frontend token storage | FAIL (S-2) | `auth/session.ts:19` |
| Query-param validation | PARTIAL, see S-3 | `utils/params.ts` bounds, enums and numbers are good. |

**S-1 (FAIL, High): public hard-coded JWT fallback secret.** `middleware/auth.ts:5` falls back to `'travel-booking-dev-secret-change-in-prod'`, which is committed to git. `assertProductionConfig` (`config.ts:3`) only throws when `NODE_ENV === 'production'` exactly. A deployment with `NODE_ENV` unset, or set to `staging`, silently signs tokens with a publicly known key, so anyone can forge them. Today `verifyToken` guards no route, but the secret is in the signing path for every issued token. Also, `config.test.ts` tests only the assert function. No test checks that `index.ts` wires it, or that the middleware refuses the fallback.
Fix: remove the fallback. Read `JWT_SECRET` once in a config module, and in non-production generate a random per-process secret (`crypto.randomBytes`) when it is unset. Fail fast whenever `NODE_ENV !== 'development'` and the secret is missing or shorter than 32 characters. Pin `algorithms: ['HS256']` in `jwt.verify`.

**S-2 (FAIL, Medium): token and user stored in `localStorage`.** `auth/session.ts:19-20` stores the 7-day JWT (`middleware/auth.ts:28`) where any XSS can read it. React escaping lowers the risk, and no `dangerouslySetInnerHTML` was seen, but the exposure is persistent.
Fix: prefer an HttpOnly, Secure, SameSite cookie set by the API. If localStorage is kept for the MVP, record that as an accepted risk, shorten the token lifetime, and store only the token (the user can be re-fetched).

**S-3 (FAIL, Medium): input validation gaps allow type confusion and unbounded input.**
- Query params that arrive as arrays or objects (`?origin[]=a`, `?departure_date[]=x`, `?city[]=x`) are cast with `as Record<string,string>` (`routes/flights.ts:14`, `routes/hotels.ts:9`) and not validated. `includesIgnoreCase` (`flightSearch.ts:31`), `departureDate.substring` (`flightSearch.ts:50`) and `city.trim()` (`routes/hotels.ts:36`) then throw, giving a 500 (see E-1).
- Registration and login bodies are not type-checked. A non-string `email`, `name` or `password` passes `!email` and reaches `email.toLowerCase()` (`routes/auth.ts:45,72`), which throws. `name` is not trimmed or length-limited for validation, so whitespace-only names pass, and there is no maximum length on name, email or password. bcrypt only uses the first 72 bytes of the password.
- `departure_date`, `checkin` and `checkout` are not validated as dates (`countNights` tolerates this and returns 1).
- There is no rate limit or lockout on `/api/auth/login` and no `helmet` headers. Brute force is unrestricted.
- The user store is an in-memory Map, so accounts are lost on restart. That is acceptable for an MVP but should be noted.
Fix: add a small validators module (`isString`, `isIsoDate`, max lengths), reject non-strings with 400, trim `name` before the required check, cap password at 72 and email at 254, and add `express-rate-limit` on `/api/auth`.

## 3. Error Handling: FAIL

**E-1 (FAIL, High, NFR-5): no error-handling middleware, so internals can leak.** `app.ts` ends with the 404 handler (`app.ts:20-22`) and registers no `(err, req, res, next)` handler. Express's default handler returns the stack trace as HTML whenever `NODE_ENV !== 'production'`. It is also reached by:
- malformed JSON bodies (`express.json()` throws a SyntaxError, giving 400 with a stack in dev);
- the type-confusion cases in S-3 (500 with a stack);
- an oversized body (413).
This violates NFR-5 ("no crash or stack trace is exposed").
Fix: add a final JSON error handler that maps `err.status` below 500 to `{ error: 'Invalid request' }` and everything else to `{ error: 'Internal server error' }`, and logs only a sanitised message. Add tests for malformed JSON and `?origin[]=x`.

**E-2 (FAIL, Low): unhandled async and process-level failures.** The async route handlers (`routes/auth.ts:36,64`) have no try/catch. Express 4 does not forward rejected promises, so a `bcrypt` failure leaves the request hanging. There is no `unhandledRejection` handler.
Fix: wrap async handlers in a shared `asyncHandler` (or upgrade to Express 5) so rejections reach the error middleware from E-1.

Handled well:
- Empty search results return 200 with a message on both flights and hotels, and empty city on hotels.
- Missing seed data cannot occur at runtime, because the data is a compiled TS module (`data/seed.ts`). That is N/A for missing files.
- The frontend shows an error state when the API fails (`FlightResults.tsx:52`, `Results.test.tsx:58,85`), and `Auth.tsx:10-15` surfaces only the server's `error` string.
- Corrupt `localStorage` user data is handled (`session.ts:10-16`, tested).
- The 401 messages are generic (`middleware/auth.ts:14,23`).

Minor: the hotel empty-result message echoes the raw `city` (`routes/hotels.ts:52`), not the trimmed value. This is JSON output, so there is no injection, but use the trimmed value for consistency.

## 4. Test Coverage: FAIL

Strengths:
- The backend covers the happy path and the edge cases for every FR-5 filter, including 400 validation, empty results with a message, inclusive bounds, AND amenities, and the min greater than max case (`api.test.ts:180-360`). `helpers.test.ts` covers each parser.
- Auth tests cover the hash not being returned, 409, the generic 401, and the missing fields.
- Frontend tests cover loading, results, the API-failure state, the empty message, URL-driven filters, and the re-query on change.

**T-1 (FAIL, Medium): missing negative and security tests.**
- No test for malformed JSON, non-string registration fields, array query params, or error-response shape (E-1, S-3).
- No test that a successful login returns a JWT that verifies with the middleware's secret, or that an expired or forged token is rejected (only 3 middleware tests, `auth-middleware.test.ts`).
- No test that the 500 body contains no stack or path.
- The hotel `not found city` frontend path and the FR-3 empty-city HTTP 200 contract are tested (`api.test.ts:171,332`, `Results.test.tsx:148`). OK.
Fix: add the tests alongside the fixes for E-1 and S-3.

**T-2 (FAIL, Medium): QWAC-8 (accessibility) and the Auth page have no tests.** There are no tests for `Auth.tsx`, `FlightSearchForm`, `HotelSearchForm`, `Home` or `Header`. No axe or other accessibility check exists, so the criteria "meets WCAG 2.1 AA" and "keyboard operable" have no evidence. NFR-1 (under 2 s) also has no timing test.
Fix: add `vitest-axe` (or `jest-axe`) checks on the search, results and login screens, a keyboard test for the form, and tests for the Auth error and success paths.

Note: `tests/` at the repo root is empty by design of the layout (CLAUDE.md). Co-located tests are acceptable, but document the choice.

## 5. Code Clarity: PASS

- Names are self-explanatory (`parseBoundedInt`, `matchesStops`, `hasAllAmenities`, `assertProductionConfig`, `toggleListValue`). Functions are small. Comparator maps (`flightSearch.ts:22`, `hotelSearch.ts:21`) replace branching. Doc comments explain intent.
- Minor, non-blocking: `routes/flights.ts:13-75` is a 60-line handler with six near-identical validate-and-400 blocks (also a DRY item). The JSDoc in `flightSearch.ts:35` wraps oddly and `hotelSearch.ts:35-36` lacks a blank line between the functions. `types.ts` defines an unused `SearchQuery`. `verifyToken` is exported but applied to no route. A nested ternary builds `state` (`FlightResults.tsx:50-54`), which is readable but could be a helper.

## 6. DRY Principle: FAIL

**D-1 (FAIL, Medium): FlightResults and HotelResults duplicate the page skeleton.** Both pages follow the same steps (`FlightResults.tsx:30-73` and `HotelResults.tsx:25-73`):
- read each param from `useSearchParams` with `?? ''`;
- run the same `useQuery` with a hand-maintained `queryKey` that mirrors the params;
- derive the same `ResultsState` ternary chain;
- render `ResultsLayout` and `SortFilter`.
Adding a filter means editing the param read, the `queryKey`, the `queryFn` and `CONTROLS` in step. A missed `queryKey` entry would cause stale results.
Fix: extract `useResultsQuery(key, params, fn, enabled)` that builds the `queryKey` from `params` and returns `{ items, state, message }`, and a `deriveResultsState` helper. `ResultsLayout` and `SortFilter` are already shared, which is good.

**D-2 (FAIL, Low): flights and hotels route and service duplication.**
- `routes/flights.ts:27-53` and `routes/hotels.ts:16-32` repeat the same parse, check null, respond 400 pattern about eight times, including the identical `max_price` blocks (`flights.ts:39-43`, `hotels.ts:22-26`).
- Both services define a `COMPARATORS` record and a `sort(COMPARATORS[x ?? default])` step. Both do case-insensitive substring matching (`flightSearch.ts:31` versus `hotelSearch.ts:28-30`).
- The "empty result returns 200 plus message" shape is duplicated.
Fix: add `requireParam(res, parsed, message)` or a `validateQuery(schema)` helper that returns either the parsed values or sends the 400. Move `includesIgnoreCase` into `utils/`. Share a `priceInRange` predicate.

## 7. Dependency Safety: FAIL

Audit tool: `npm audit --omit=dev`.

- `src/backend`: found 0 vulnerabilities. PASS.
- `src/frontend`: **2 vulnerabilities (1 moderate, 1 high)**. The advisories are in `react-router` (6.0.0 to 7.18.2), reported through `react-router-dom` (declared `^6.21.3`). The listed advisories are open redirect via backslash in `<Link>` and `useNavigate` (GHSA-wrjc-x8rr-h8h6), arbitrary constructor injection in `deserializeErrors()` for SSR hydration (GHSA-337j-9hxr-rhxg), open redirect via tab character in `redirect()` (GHSA-7m2v-44vx-v55w), and ReDoS in `matchPath`/`matchRoutes` trailing-slash handling (GHSA-x8j4-g9rr-8j87).
- Exposure: the app is a client-side SPA, so the SSR hydration advisory is likely not reachable. The open-redirect and ReDoS advisories depend on user-controlled paths, which the app passes only in limited form. Treat the high rating as applicable until each advisory is confirmed not reachable.
- The only suggested fix is `npm audit fix --force`, which installs `react-router-dom@7.18.7` (a breaking change). Not run, per instructions.

**P-1 (FAIL, Medium):** `react-router-dom` has a known-vulnerable version range.
Fix: upgrade to `react-router-dom@^7.18.7` in a separate, tested change (v7 migration from v6 is mostly import-path and API-flag changes), then re-run the audit and `npm test`. If the upgrade is deferred, record the risk acceptance with the reachability analysis. Dev-only dependencies were not audited (`--omit=dev`).

---

## Prioritised Fix List

| # | Priority | ID | Fix | Area |
|---|----------|----|-----|------|
| 1 | P0 (High) | S-1 | Remove the public JWT fallback secret. Fail fast unless `NODE_ENV` is explicitly `development`, or use a random per-process secret. Pin `algorithms`. Test the wiring. | Security |
| 2 | P0 (High) | E-1 | Add a JSON error-handling middleware so malformed JSON and unexpected errors return a generic body with no stack trace (NFR-5). Add tests. | Error Handling |
| 3 | P0 (High) | S-3 | Validate types of query params and body fields (reject arrays, objects and non-strings with 400). Add length limits and date validation. This also removes the 500 paths. | Security |
| 4 | P1 | P-1 | Upgrade `react-router-dom` to a patched version (7.18.7 or later). Re-audit and re-test. | Dependency Safety |
| 5 | P1 | T-1 | Add negative and security tests (malformed JSON, type confusion, JWT round trip, forged or expired token, no-stack-trace assertion). | Test Coverage |
| 6 | P1 | T-2 | Add accessibility (axe) and keyboard tests for QWAC-8, plus Auth page tests. | Test Coverage |
| 7 | P2 | S-2 | Move the token to an HttpOnly cookie, or document the localStorage risk acceptance and shorten the expiry. | Security |
| 8 | P2 | S-3 (rate limit) | Add rate limiting on `/api/auth` and security headers (`helmet`). Make the CORS origins configurable for production. | Security |
| 9 | P2 | E-2 | Add an `asyncHandler` wrapper so rejected promises reach the error middleware. | Error Handling |
| 10 | P2 | D-1 | Extract a shared results-query hook and state helper for FlightResults and HotelResults. | DRY |
| 11 | P3 | D-2 | Extract a shared query-validation helper and shared string-match and price predicates for the routes and services. | DRY |
| 12 | P3 | Clarity | Remove the unused `SearchQuery` type, and use the trimmed city in the hotel message. | Code Clarity |

**FAIL counts:** areas rated FAIL: 5 of 7 (Security, Error Handling, Test Coverage, DRY Principle, Dependency Safety). Individual FAIL items: 10 (S-1, S-2, S-3, E-1, E-2, T-1, T-2, D-1, D-2, P-1). Of these, 3 are High (S-1, E-1, S-3), 5 are Medium (S-2, T-1, T-2, D-1, P-1) and 2 are Low (E-2, D-2).

**Human review required before Step 7.**
