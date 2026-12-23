<!-- agent: verifier | version: 2026-12-07 | step: 7 | trace: run-travel-booking-20261207 -->
# Verification Report: Travel Booking App

**Step:** 7 (verify) · **Trace:** run-travel-booking-20261207 · **Date:** 2026-12-07
**Inputs:** docs/requirements.md v1.1.0, docs/jira-stories.md (Created: QWAC-1..8), code and tests at HEAD plus one added test file (uncommitted).
**Scope note:** the product under test is the Travel Booking web app (Express API :3001, Vite web :5173). The frontend was checked by test evidence only; the API was also exercised live with curl.

## Test results (raw output)

Command: `npm test` from the repo root (vitest in `src/backend`, then `src/frontend`). Final run after adding `src/frontend/src/components/Cards.test.tsx` (filtered to the summary and result lines; ANSI colour stripped):

```
 RUN  v1.6.1 .../src/backend
 Test Files  6 passed (6)
      Tests  161 passed (161)
 RUN  v1.6.1 .../src/frontend
 Test Files  13 passed (13)
      Tests  84 passed (84)
```

Total: 19 test files, 245 tests, 245 passed, 0 failed, 0 skipped.

Per-file results from the first full run, before the new file was added (backend 161, frontend 81):

```
backend:  config.test.ts (19)  helpers.test.ts (11)  auth-middleware.test.ts (3)
          airports.test.ts (4)  security.test.ts (53)  api.test.ts (71)
frontend: Header (4)  SortFilter (5)  Results (24)  AirportSelect (3)  session (4)
          ResultsLayout (6)  App (5)  dates (1)  useResultsQuery (5)  LoadingSpinner (1)
          Auth (7)  a11y (16)
          [added] Cards.test.tsx (3)
```

Noise, not failures: the frontend run prints many React `act(...)` warnings on stderr from `Auth.test.tsx` and `a11y.test.tsx`. The backend run prints expected stderr from the error-middleware tests.

Build: `npm run build` (tsc for the backend, then `tsc && vite build` for the frontend) succeeded with no type errors:

```
> travel-booking-frontend@1.0.0 build
> tsc && vite build
vite v5.4.21 building for production...
✓ 164 modules transformed.
dist/index.html                   0.58 kB │ gzip:  0.36 kB
dist/assets/index-TGlutIUk.css   14.23 kB │ gzip:  3.59 kB
dist/assets/index-6zOEPd9B.js   301.26 kB │ gzip: 99.11 kB
✓ built in 4.46s
```

Test added by this step: `src/frontend/src/components/Cards.test.tsx` (3 tests, passing). Before it, no test asserted every FR-4 field. The existing Results tests checked only airline and price. No existing test was changed or deleted, and no production code was touched.

## Coverage

No coverage tool is configured. Neither `package.json` nor the vitest configs set up coverage, and there is no `@vitest/coverage-*` dependency. No coverage percentages were measured or are claimed. Coverage here means requirement-to-test mapping only (see the matrix).

## Requirement traceability matrix

Test file abbreviations: BE = `src/backend/tests/`, FE = `src/frontend/src/`.

### Created Jira stories

| Jira | Story | FR/NFR | Acceptance criterion | Test (file > name) | Result |
|------|-------|--------|----------------------|--------------------|--------|
| QWAC-1 | S-1 | FR-1 | Valid unused email and password creates the account | BE api.test.ts > "registers a user and never returns the password hash"; "rejects a duplicate email with 409"; FE pages/Auth.test.tsx > "registers a new account and submits with Enter" | PASS |
| QWAC-1 | S-1 | NFR-2 | Invalid input is rejected server-side with a validation error | BE api.test.ts > "rejects invalid registration" (3 cases: missing name, bad email, short password); BE security.test.ts > "register rejects a whitespace-only name", "returns 400 for array guests", type-confusion tests; live curl 400 | PASS |
| QWAC-2 | S-3 | FR-2 | Valid inputs return results | BE api.test.ts > "matches origin/destination case-insensitively and sorts by price", "narrows to the requested date...", "excludes flights without enough seats", "requires origin and destination"; live curl JFK->LHR 200 | PASS |
| QWAC-2 | S-3 | FR-2 | No match shows a "no results" message suggesting changed dates | BE api.test.ts > "returns an empty list with a message when nothing matches"; FE Results.test.tsx > "FlightResults shows the API no-results message"; live curl returned "Try different dates or nearby airports." | PASS |
| QWAC-2 | S-3 | NFR-1 | Results within 2 s | No timing test exists (NFR-1 has no timing test; accepted gap). Live curl responses were fast but not timed or measured. | UNVERIFIED |
| QWAC-3 | S-4 | FR-3 | Returned hotels match the city | BE api.test.ts > "returns matching hotels sorted by nightly price, defaulting to 1 night"; "computes nights from check-in/check-out"; live curl Paris 200 | PASS |
| QWAC-3 | S-4 | FR-3 | Empty city returns an empty list with guidance (HTTP 200) | BE api.test.ts > "returns 200, empty list and guidance for an empty city" (3 cases); "empty city with valid dates still returns 200 with guidance"; "returns an empty list with a message for unknown cities"; FE Results.test.tsx > "shows the guidance message ... when the city is empty"; live curl 200 | PASS |
| QWAC-3 | S-4 | FR-3 | Bad dates (not an AC; N-3 behaviour) | BE api.test.ts > N-3 "returns 400 for a non-YYYY-MM-DD or impossible date" (3), "returns 400 when checkout is not after checkin" (2); live curl 400 for month 13 and reversed dates | PASS |
| QWAC-4 | S-5 | FR-4 | Each flight shows airline, route, departure/arrival, price, stops, duration | FE components/Cards.test.tsx > "FlightCard key details" and "labels a direct flight Nonstop" (added by verifier); Results.test.tsx > "shows flight details when results exist"; live curl payload contains all fields | PASS |
| QWAC-5 | S-6 | FR-4 | Each hotel shows name, city, stars, price per night, amenities | FE components/Cards.test.tsx > "HotelCard key details" (added by verifier); Results.test.tsx > "HotelResults shows hotel details when results exist" | PASS |
| QWAC-6 | S-7 | FR-5 | Sort by price asc/desc and duration | BE api.test.ts > "sorts by price descending", "sorts by duration ascending", "defaults to price ascending", "rejects invalid sort=bogus ... with 400"; FE Results.test.tsx > "FlightResults sort and filter" | PASS |
| QWAC-6 | S-7 | FR-5 | Stops filter: direct, 1 stop, any | BE api.test.ts > "filters stops=direct", "filters stops=1", "stops=any keeps all flights", "rejects stops=2/bogus with 400"; live curl stops=direct and stops=1 | PASS |
| QWAC-6 | S-7 | FR-5 | Price range filter | BE api.test.ts > max_price, min_price, min+max range, "min_price greater than max_price -> 400"; FE Results.test.tsx > "FlightResults price filter" (6 tests); live curl | PASS |
| QWAC-7 | S-8 | FR-5 | Hotel sort by price and star rating | BE api.test.ts > "sorts by star rating, highest first" (price sort is the default, covered in the FR-3 test); FE Results.test.tsx > "HotelResults sort and filter" | PASS |
| QWAC-7 | S-8 | FR-5 | Max price filter | BE api.test.ts > "filters by max_price (inclusive)", "returns an empty list with a message when max_price excludes everything"; live curl | PASS |
| QWAC-7 | S-8 | FR-5 | Free cancellation filter | BE api.test.ts > "filters by free cancellation"; FE Results.test.tsx > "re-queries when the user toggles free cancellation" | PASS |
| QWAC-7 | S-8 | FR-5 | Amenities filter (all selected required) | BE api.test.ts > "amenities filter requires ALL amenities, case-insensitively", "unknown amenity yields an empty result with a message", "ignores an empty amenities param"; FE Results.test.tsx > "HotelResults amenities filter" (3) | PASS |
| QWAC-8 | S-11 | NFR-3 | Search, results and login screens meet WCAG 2.1 AA | FE a11y.test.tsx > "Automated axe-core audit" (Home, Home hotels tab, flight results, hotel results, Auth) with the `color-contrast` rule disabled | PARTIAL: axe passes except the contrast rule, which is not run (jsdom) |
| QWAC-8 | S-11 | NFR-3 | Keyboard only: all controls reachable and operable | FE a11y.test.tsx > "Keyboard operability" (4 tests: flight form, Enter submit, hotel tab, Auth) | PASS |
| QWAC-8 | S-11 | NFR-3 | Screen reader: labels announced | FE a11y.test.tsx > "Every form control has an accessible name" (flight, hotel); SortFilter.test.tsx; Header.test.tsx landmarks; LoadingSpinner.test.tsx | PASS |

### Requirements without a Created story (checked directly)

| Requirement | Evidence | Result |
|-------------|----------|--------|
| FR-1 login (JWT, 401): S-2 is Draft, not in Jira | BE api.test.ts > "logs in with correct credentials", "uses one generic 401 for unknown user and wrong password", "requires email and password to log in"; BE security.test.ts JWT tests (forged, expired, wrong alg, alg=none); FE Auth.test.tsx; live curl 200 and 401 | PASS (no Jira key) |
| NFR-1 under 2 s / 3 s | No timing test | UNVERIFIED |
| NFR-2 bcrypt, HTTPS only, JWT, validation (S-10 is Draft) | JWT and validation: tests above. bcrypt: the code uses `bcryptjs`, but no test asserts the stored hash (the user store is not exported). Login success and failure is indirect evidence only. HTTPS-only: no test, nothing enforces it (see N-1). | PARTIAL; bcrypt and HTTPS UNVERIFIED |
| NFR-4 no secrets or password hashes in responses (applicability is open question 4) | BE api.test.ts "never returns the password hash"; security.test.ts "error message never contains a secret value", no stack or message leak; live grep of responses found no password, hash, stack or secret strings | PASS |
| NFR-5 graceful failures (applicability is open question 4) | BE security.test.ts "returns 400 for a malformed JSON body without a stack trace", "maps /boom to a generic 500 with no stack or message leak", "does not hang when an async handler rejects"; FE a11y.test.tsx "API failure shows a clear message, never the raw error" (flights, hotels), Auth.test.tsx (2), Results.test.tsx error and empty tests | PASS |
| NFR-6 `Not Found` literal (applicability is open question 4) | BE api.test.ts "returns a JSON 404 for unknown routes" (`{error:'Not Found'}`); live curl matches. No test covers missing seed data. | PASS for 404; seed-data case UNVERIFIED |

### Summary by Created story

- Verified: QWAC-1, QWAC-3, QWAC-4, QWAC-5, QWAC-6, QWAC-7.
- QWAC-2: the FR-2 criteria pass, but the NFR-1 "within 2 s" criterion is unverified.
- QWAC-8: the keyboard and label criteria pass. The WCAG AA criterion is only partly verified (no contrast check).

## Output quality findings

The API was running on :3001 and was exercised with curl. No `.env` or secret file was read. Parameter names are `checkin`/`checkout` (not `check_in`). My first curl attempt used the wrong names and got 200, which was my error, not a defect. The corrected requests behave as below.

| Check | Observed | Verdict |
|-------|----------|---------|
| Flight search happy path (JFK to LHR) | 200, `{flights:[...], total:1}`; each flight has airline, origin, destination, departure_at, arrival_at, price, stops, duration_minutes | OK |
| Flight filters and sort | `sort=price_desc&stops=direct&min_price=100&max_price=900` returned 200 with 1 flight. `stops=1` returned 200, an empty list and a message. `sort=bogus` returned 400 `sort must be one of: price_asc, price_desc, duration`. `stops=0` returned 400 (valid values are any, direct, 1). `min_price>max_price` returned 400. `passengers=500` returned 400. `origin[]=a` returned 400. Missing destination returned 400. | OK |
| Hotel search | Paris with sort, free_cancellation and amenities returned 200 with the correct hotel and `nights:2`. Unknown city returned 200 with an empty list and a message. | OK |
| Hotel empty city | `city=` returned 200 `{hotels:[],nights:1,message:"Enter a city to search for hotels."}` | OK |
| Hotel bad dates | `checkin=2026-13-45` returned 400 "real dates in YYYY-MM-DD format". Checkout before checkin returned 400 "checkout must be after checkin". | OK |
| Register, duplicate, login | Register returned 201 with token and user (id, name, email, role). Duplicate returned 409. Login returned 200 with a token. | OK |
| Login failure | Unknown user with wrong password returned 401 `Invalid email or password`. The message is the same for unknown user and wrong password. | OK |
| Validation 400s | Register with a bad email and short password returned 400 `name, email and password are required` | OK (see note 1) |
| 404 | `/api/nope` returned 404 `{"error":"Not Found"}` | OK |
| Malformed JSON | 400 `{"error":"Malformed JSON body"}`, no stack trace | OK |
| Stack trace or secret in responses | Flight, hotel and login responses were grepped for password, hash, stack, `.ts` paths, secret and JWT_ strings: 0 matches. The register and login responses contain only id, name, email and role (no password hash). | OK |
| Frontend | Not run in a browser. Evidence is the a11y, keyboard, label and error-message tests above. | Test evidence only |

Notes:
1. The registration validation message is generic when several fields are bad. The tests cover the specific messages for each case.
2. The response carries the `X-Powered-By: Express` header. This is part of the accepted N-1 risk (no helmet).
3. The flight "no results" message is the same whether the route is unknown or a filter excluded everything. The suggestion to change dates is shown in both cases.
4. The tool-repo output-document checks in the verifier instructions (sample, empty and missing-file repos) do not apply to this product. The product under test is the Travel Booking app.

## Failures

- Test failures: none (245 of 245 passed).
- Build failures: none.
- Defects found by the live API checks: none.
- Documentation inconsistency: `docs/code-review.md` rows N-2 and N-3 are stale. Both were fixed in commit 124bed2, and the tests above (config N-2, hotel date N-3) pass.

## Known gaps

Accepted risks and human decisions (recorded as stated):
- S-2: the token is stored in localStorage (accepted MVP risk).
- N-1: no helmet, hard-coded CORS origins, no trust proxy, and an in-memory single-process rate limiter (accepted MVP risk).
- NFR-1: there is no timing test. QWAC-2's 2 s criterion and the 3 s page-load target are unverified.
- QWAC-8: colour contrast was not verified in a real browser, because the axe contrast rule is disabled in jsdom.
- D-2: route validation repetition, and N-4 nits, are deferred.
- Login (S-2), S-9 and S-10 are Draft and not in Jira, so they have no Jira key to trace against.
- NFR-4..NFR-6 applicability is open question 4. They are tested as above but not tied to a Created story.
- The hotel form allows checkout on or before checkin. The API returns 400 and the form does not prevent it.
- `docs/code-review.md` rows N-2 and N-3 are stale (fixed in 124bed2).

Gaps found by this verification:
- No coverage tooling (see Coverage).
- bcrypt hashing of stored passwords has no direct test (the user store is not exported). HTTPS-only is not tested or enforced in code.
- NFR-6: no test covers missing seed data.
- The frontend act(...) warnings in Auth and a11y tests are noisy but harmless. They were not fixed (outside scope).
- All frontend checks are jsdom-based. Nothing was exercised in a real browser.
