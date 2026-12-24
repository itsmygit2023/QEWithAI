<!-- agent: code-reviewer | version: 2026-12-23 | step: 6 | trace: run-01-20261217 -->
# Code Review (run-01, Step 6)

Date: 2026-12-23. Replaces the stale review dated 2026-12-10. Change set reviewed: `git diff 30011a0^..HEAD -- src` (T-21..T-33) plus the current code.
Source of truth: `docs/runs/run-01/requirements.md` v1.4.0.

Verification I ran myself on 2026-12-23: `npm test` (backend 17 files / 257 tests passed; frontend 18 files / 116 tests passed), `npm run lint` (clean), `npm run build` (succeeded), `npm audit` in `src/backend` and `src/frontend` (see Dependency Safety).

## Summary

| Area | Rating |
|------|--------|
| Correctness | PASS (2 low findings) |
| Security | PASS |
| Error Handling | PASS (1 low finding) |
| Test Coverage | PASS (1 low finding) |
| Code Clarity | PASS |
| DRY Principle | PASS (1 low finding) |
| Dependency Safety | PASS for production deps; dev-only advisories noted |

## Correctness: PASS

- Flight search matches FR-2 and OQ-5. `src/backend/src/services/flightSearch.ts:39-51` filters by route, seats, stops, price and departure day. A date with no match returns an empty list (no fallback). The route returns `listEnvelope` with the guidance message (`routes/flights.ts:82`).
- Hotel search matches FR-3. Invalid dates return 400 (`routes/hotels.ts:18-28`). An empty city returns 200 with an empty list and guidance (`hotels.ts:55-59`).
- Auth matches FR-1. Registration and login validate input (`utils/validation.ts:21-38`) and failed login returns a generic 401 (`routes/auth.ts:65-68`). The password hash is excluded from responses (`auth.ts:19-24`).
- Not Found handling matches NFR-6. `lib/respond.ts:15-27` keeps 0, false and [] and replaces null, undefined, blank strings and NaN.
- Findings:
  - **C-1 (Low)** `routes/hotels.ts:57` (known item 1, CONFIRMED). The empty-city early return builds `{ hotels: [], nights, message }` by hand and bypasses `listEnvelope`. The shape is identical to the envelope's empty branch with `extra`, so there is no client impact. Only the message differs, and the message is covered by tests (`api.test.ts:150`, `routes-envelope.test.ts:69`). It is a consistency and DRY gap (FR-3, NFR-5). Recommendation: call `listEnvelope('hotels', [], { emptyMessage: 'Enter a city to search for hotels.', extra: { nights } })`.
  - **C-2 (Low)** `src/frontend/src/components/PopularRoutes.tsx:4-7,36` (known item 2, CONFIRMED). The "from $n" prices (159, 99, 89, 399) are hard-coded constants and do not come from seed data or the API. They are marketing placeholders, not search results, and FR-4 does not cover this component. If they are shown as real fares, they can disagree with search results, which would break the "never invent data" principle (R-01). Recommendation: either derive them from the API (cheapest flight per route, `Not Found` if none) or label them as "example" prices. Decide with the human; not blocking.

## Security: PASS

- Secrets are excluded from output. `authResponse` whitelists `id`, `name`, `email` and `role` (`routes/auth.ts:19-24`). `password_hash` is never serialised. The NFR-4 test `nfr4-no-credentials.test.ts` covers this.
- The JWT secret is mandatory outside `NODE_ENV=development` (`src/backend/src/config.ts:5-11`), and the error message does not print the value. The dev-only placeholder constant is a clearly labelled development default, not a real credential.
- User input is validated server-side:
  - Strings are length-bounded and non-string values such as arrays are rejected (`utils/validation.ts:44-47`).
  - Dates are real calendar dates (`validation.ts:50-62`).
  - Numeric, enum and list query parameters go through `utils/params`.
  - Password is capped at 72 characters to match bcrypt (`validation.ts:3`).
  - Auth endpoints are rate limited (`routes/auth.ts:17`).
- Known item 3: `src/backend/tests/validation.test.ts` matches secret-scanner patterns because it contains password-like literals. They are **fixtures**: short synthetic placeholders inside `it()` cases (the `ok` body at line 5, and padded strings such as `'p'.repeat(n)` at lines 11-12 and 32). None is a real credential. I did not print or quote any value. Lines 5, 11-12, 19, 32 and 39-40 are the relevant spots. Recommendation (optional): if the scanner hook produces noise, add an allowlist for `**/tests/**` rather than changing the tests.

## Error Handling: PASS

- Invalid input gets a specific 400 message (`routes/flights.ts:21-69`, `routes/hotels.ts:12-51`).
- Empty results return 200 with guidance (NFR-5).
- `middleware/errorHandler.ts` tolerates null errors (commit 9de307d, T-23) and is tested in `errorHandling.test.ts`.
- Async handlers are wrapped (`routes/auth.ts:26,54`).
- **E-1 (Low)** `src/frontend/src/components/HotelCard.tsx:42,46` and `FlightCard.tsx:28-29`. `Hotel.amenities` is typed `string[]` (`frontend/src/types.ts`), but `mapNotFound` replaces a missing field with the string `Not Found`. If the API ever omits `amenities`, `hotel.amenities.slice(0,5).map` throws, because the string `slice` result has no `map`. Missing `price`, `price_per_night`, `reviews_count` and `seats_available` render as `$Not Found` or `NaN` totals rather than crashing (`FlightCard.tsx:20`, `HotelCard.tsx:20`). The T-24 tests cover rating, stars, duration and price only, not amenities. The seed data always has amenities, so this is latent (NFR-5, NFR-6). Recommendation: widen the types to `string[] | NotFound` and guard with `Array.isArray`, and guard numeric totals with `typeof === 'number'`. Add a test.

## Test Coverage: PASS

- The happy path and the edge cases are covered, with named IDs in the test titles:
  - Not Found sentinel and empty results: `not-found-sentinel.test.ts`, `respond.test.ts`, `routes-envelope.test.ts`, `NotFoundSentinel.test.tsx`.
  - Validation boundaries: `validation.test.ts`.
  - Error handling: `errorHandling.test.ts`.
  - Credential leaks: `nfr4-no-credentials.test.ts`.
  - Performance: `performance.test.ts` (NFR-1).
  - Operational endpoints: `operational-endpoints.test.ts`.
  - Accessibility: `a11y.test.tsx` and `a11y.components.test.tsx` (NFR-3).
- **T-1 (Low)** The frontend suite writes stderr output in `a11y.test.tsx`, `a11y.components.test.tsx` and `Auth.test.tsx`. I did not inspect the content, so I cannot say whether it is a React `act()` or router warning (`Not Found`). The tests pass. Recommendation: identify and silence or fix the source so real warnings stay visible.
- No test for missing `amenities` (see E-1).

## Code Clarity: PASS

Names are self-explanatory (`orNotFound`, `mapNotFound`, `listEnvelope`, `optionalIsoDate`, `matchesStops`). Functions are small and the JSDoc on the helpers states intent. The route handlers are long validation ladders, but they read linearly.

## DRY Principle: PASS

- `listEnvelope` and `mapNotFound` are shared by flights, hotels and auth.
- `utils/validation.ts` and `utils/params.ts` are shared.
- **D-1 (Low)** `isMissing` is defined twice with different semantics: `lib/respond.ts:5` (trims strings, treats NaN as missing) and `utils/validation.ts:12` (only `''`, `null`, `undefined`). The difference is deliberate but easy to confuse. Also see C-1 for the hand-built hotel envelope. Recommendation: rename the validation one (for example `isBlankInput`) or add a one-line note.

## Dependency Safety: PASS (production), with note

- `npm audit --omit=dev` ran in both `src/backend` and `src/frontend`: 0 vulnerabilities.
- The full `npm audit` reports 5 backend (2 moderate, 3 critical) and 7 frontend (2 moderate, 2 high, 3 critical) advisories. Which packages they affect: `Not Found`, because I did not list them. They are excluded by `--omit=dev`, so they are in dev or test tooling only. Recommendation: have the human review `npm audit` output; fixing may need `npm audit fix --force` (breaking), so do not run it blindly.

## Prioritised fix list

No blocking findings.

| # | Sev | Finding | File:line | Trace |
|---|-----|---------|-----------|-------|
| 1 | Low | E-1: guard `amenities` and numeric totals against `Not Found`; add test | `HotelCard.tsx:42,46`, `FlightCard.tsx:20` | NFR-5, NFR-6, FR-4 |
| 2 | Low | C-2: popular-route prices are static; derive from data or label as examples | `PopularRoutes.tsx:4-7,36` | R-01 (no invented data) |
| 3 | Low | C-1: route empty-city branch through `listEnvelope` | `routes/hotels.ts:55-59` | FR-3, DRY |
| 4 | Low | Review dev-dependency advisories listed by full `npm audit` | `src/backend`, `src/frontend` | Dependency Safety |
| 5 | Low | T-1: find the source of frontend test stderr noise | `a11y*.test.tsx`, `Auth.test.tsx` | Test hygiene |
| 6 | Low | D-1: disambiguate the two `isMissing` helpers | `respond.ts:5`, `validation.ts:12` | DRY, Clarity |

## Verdict

**Approve with changes.** 0 Critical, 0 High, 0 Medium, 6 Low. Known items 1 and 2 confirmed (Low); item 3 is a test fixture.
