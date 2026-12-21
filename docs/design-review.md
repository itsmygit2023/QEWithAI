<!-- agent: design-reviewer | version: 2026-12-21 | step: 3 | trace: run-travel-booking-20261217 -->
# Design Review: Travel Booking App

**Version:** 1.4.0
**Reviewer:** design-reviewer
**Traces to:** docs/architecture.md (v1.5.0), docs/requirements.md (v1.4.0)
**Verification basis:** file listing of `src/` plus reads of `app.ts`, `index.ts`, `dev.ts`, `config.ts`, `routes/{auth,flights,hotels}.ts`, `middleware/{auth,errorHandler,rateLimit}.ts`, `services/{flightSearch,hotelSearch}.ts`, `utils/params.ts`, `auth/session.ts`. Files not read are marked Not Found / not verified (e.g. `utils/validation.ts`, `asyncHandler.ts`, `data/seed.ts`, frontend components).

## Revision History

| Version | Date | Change |
|---------|------|--------|
| 1.4.0 | 2026-12-21 | Jira traceability refresh only; deleted keys QWAC-1..8 replaced by QWAC-9..19; no finding or decision changed |
| 1.3.0 | 2026-12-11 | Recorded human decisions (DRV-06, DRV-07, DRV-10, OQ-6, OQ-7, residual risks). Fixed eval gaps: removed non-existent seed-load guard (R-5, DRV-20); widened verification basis. Reading `services/flightSearch.ts` showed the FR-2 date fallback is still present, so DRV-22 corrected and raised to Med. |
| 1.2.0 | 2026-12-11 | Re-run against architecture 1.2.0 and requirements 1.3.0. Added DRV-07 to DRV-19 (including the six Step 2 eval items), full FR/NFR/OQ coverage check, updated dispositions for DRV-01/DRV-04 after checking `src/`. |
| 1.1.0 | 2026-12-10 | Added Requirement Coverage Check, DRV-06 (localStorage JWT), Residual Risks. |

---

## Findings

| ID | Severity | Area | Finding | Recommendation |
|----|----------|------|---------|----------------|
| DRV-01 | Low | Security | JWT secret hardcoded fallback. Verified in `config.ts`: dev default is used only when `NODE_ENV=development`; otherwise startup/sign throws. Concern is largely mitigated in code. | Keep; confirm `NODE_ENV` is set explicitly in deployment |
| DRV-02 | Low | Data | In-memory user Map resets on restart | Acceptable for MVP; document |
| DRV-03 | Low | Performance | Linear scan of a small seed set (37 entries at review time) | Acceptable; add NFR-1 timing test |
| DRV-04 | Low | Accessibility | Tailwind defaults may fail WCAG contrast. `a11y.test.tsx` exists in frontend (content not verified) | Run axe-core before release; confirm what `a11y.test.tsx` covers |
| DRV-05 | Info | Routing | URL-driven search params | None |
| DRV-06 | Med | Security | JWT and user stored in localStorage (`auth/session.ts` verified) | HttpOnly cookie plus CSP in hardening pass |
| DRV-07 | Med | Requirements coverage | NFR-6 relies on `lib/respond.ts`, which does not exist in `src/`; no code maps missing fields to `Not Found` (the only `Not Found` found is the 404 body) | Implement helper and tests in the impl plan, or the human accepts NFR-6 as convention-only |
| DRV-08 | Med | Coupling / consistency | D-4 says one shared validator, but registration/login validation is inline in `routes/auth.ts`, and errors are a single `{error}` string, not the "field-level errors" architecture 1.2.0 promised | Document actual behaviour (done); extract auth validation into `utils/validation.ts` in impl plan; field-level errors deferred |
| DRV-09 | Low | Scope | `/api/health` (and `/api/flights/airports`) are not in requirements | Keep as operational endpoints; record as untraced |
| DRV-10 | Med | Process | `src/` already contains implementation, backend and frontend tests, predating this review, contrary to CLAUDE.md ("no production code before design-review and impl-plan"). Architecture was describing planned work for already-existing code | Human decision: treat Step 5 as gap-closing against existing code; impl-plan must start from a diff of code vs design |
| DRV-11 | Low | Security | Register returns 409 for existing email (account enumeration). FR-1 requires generic wording only for login | Accept for MVP; note as risk |
| DRV-12 | Low | Security | JWT lifetime 7 days, no revocation or refresh | Accept for MVP; revisit with DRV-06 |
| DRV-13 | Low | Deployment | CORS allow-list is hardcoded to localhost origins (`app.ts`); production origin Not Found | Make origins configurable at deployment design |
| DRV-14 | Low | Scalability | Rate limiter is in-memory, keyed on `req.ip`; no trust-proxy setting seen, so behind a proxy all clients may share one key | Set trust proxy at deployment; single-instance only |
| DRV-15 | Low | Requirements traceability | D-1 states "20-50 records", not in requirements (Step 2 eval item 1) | Remove figure (done) |
| DRV-16 | Low | Scope | `SearchQuery` entity required by no FR; absent from `types.ts` (item 3) | Remove (done) |
| DRV-17 | Med | Design accuracy | Error table cited a "protected route" not in the API contract; architecture also claimed optional JWT middleware on search, but `verifyToken` rejects missing tokens and search routes do not use it (item 4) | Reword; state search is unauthenticated (done) |
| DRV-18 | Med | Design accuracy | "Existing" labels were unverified; `lib/validate.ts` does not exist; real structure has `services/`, `utils/`, `config.ts`, `rateLimit.ts`, forms components (item 5) | Re-verify against `src/` (done) |
| DRV-19 | Low | Traceability | Resolved OQ-4 had no row in the OQ mapping (item 6) | Add row (done) |
| DRV-20 | Low | Failure mode | R-5 / "seed-load guard in `index.ts`": `index.ts` read (15 lines: `assertConfig`, port, `listen`); there is no seed-load guard, and `app.ts` has no seed handling. The claimed guard and "empty dataset fallback" do not exist | Mitigation claim removed from R-5 and Error Handling. A static-import failure would crash at module load; accepted as low risk for a static fixture. Optional impl-plan task if the human wants a guard |
| DRV-21 | Low | Testability | NFR-1 page-load (3 s) has no automated test; NFR-1 2 s timing test not verified present | Add handler timing test; page load stays manual |
| DRV-22 | Med | Requirements / design accuracy | FR-2 fallback bug (OQ-5) is NOT fixed: `services/flightSearch.ts` keeps all dates when no flight matches `departureDate` ("otherwise all dates are kept"), so the route's empty-result branch is unreachable for date misses. Earlier "appears fixed" was wrong (route read only). Regression test existence Not Found | Impl plan: remove fallback in `searchFlights`, add zero-result date test. Requirements owner may update OQ-5 (not edited here) |

---

## Decisions

Human confirmation is required where marked "Human".

| Finding | Decision | Reason |
|---------|----------|--------|
| DRV-01 | Accepted - no change | Code already guards; residual operational check only |
| DRV-02 | Deferred | Intentional MVP trade-off (D-1) |
| DRV-03 | Deferred | Small dataset; timing test tracked via DRV-21 |
| DRV-04 | Deferred | Audit before release; tracked R-2 |
| DRV-05 | Accepted - no action | Good decision |
| DRV-06 | Deferred (Human, 2026-12-11) | Human deferred the JWT storage fix; accepted as residual risk R-3 |
| DRV-07 | Accepted (Human, 2026-12-11) | Human decided to implement the NFR-6 `Not Found` mapping (`lib/respond.ts`) in Step 5; risk R-11 tracks until done |
| DRV-08 | Accepted | Architecture corrected; extraction deferred to impl plan; risk R-12 |
| DRV-09 | Accepted | Documented in architecture as untraced operational endpoints |
| DRV-10 | Accepted (Human, 2026-12-11) | Existing `src/` is the baseline; Step 5 and impl-plan cover only the delta (code vs design); risk R-13 |
| DRV-11 | Deferred | Standard registration trade-off; R-14 |
| DRV-12 | Deferred | MVP; R-15 |
| DRV-13 | Deferred | Needs deployment target (Not Found); R-16 |
| DRV-14 | Deferred | Needs deployment topology; R-16 |
| DRV-15 | Accepted | Removed from D-1 |
| DRV-16 | Accepted | Entity removed |
| DRV-17 | Accepted | Wording and diagram corrected |
| DRV-18 | Accepted | Component table rebuilt from `src/` |
| DRV-19 | Accepted | Row added |
| DRV-20 | Accepted | `index.ts` read; guard does not exist; architecture claim removed (R-5, Error Handling) |
| DRV-21 | Deferred | Impl plan task |
| DRV-22 | Accepted | Architecture corrected to state the fallback persists in the service; fix is an impl-plan delta task. Requirements owner action on OQ-5 text remains; reviewer does not edit requirements.md |

Architectural decisions D-1 to D-9 in architecture.md are retained. D-4 and D-5 are only partly realised in code (DRV-07, DRV-08).

---

## Requirement Coverage Check

### Functional and non-functional requirements

| Req | Component(s) | Covered? | Note |
|-----|--------------|----------|------|
| FR-1 | `routes/auth.ts`, `middleware/auth.ts`, `rateLimit.ts`, `Auth.tsx`, `auth/session.ts` | Yes | Generic 401 verified in code; validation inline (DRV-08) |
| FR-2 | `routes/flights.ts`, `services/flightSearch.ts`, `FlightSearchForm.tsx`, `FlightResults.tsx` | Partial | Route returns empty message, but `searchFlights` still falls back to all dates (DRV-22); 2 s untested (DRV-21) |
| FR-3 | `routes/hotels.ts`, `services/hotelSearch.ts`, `HotelSearchForm.tsx`, `HotelResults.tsx` | Yes | Empty city 200, invalid dates 400 verified |
| FR-4 | `FlightCard.tsx`, `HotelCard.tsx` | Yes | Field rendering not read; Not Found (verified) |
| FR-5 | `SortFilter.tsx`, services, routes | Yes | Server params verified for flights and hotels; amenity all-match logic not read |
| NFR-1 | routes, seed, TanStack Query | Partial | No timing test confirmed (DRV-21) |
| NFR-2 | `routes/auth.ts` (bcrypt), `middleware/auth.ts`, validation; HTTPS deployment-level | Partial | HTTPS mechanism Not Found (R-10) |
| NFR-3 | page and component files; axe-core audit | Partial | Audit pending (DRV-04) |
| NFR-4 | auth response allow-list (verified), `middleware/errorHandler.ts` (logs message only), hooks | Yes | |
| NFR-5 | `middleware/errorHandler.ts` (verified: 400/413/generic 500, no stack), `asyncHandler.ts`, results pages | Yes | No seed guard exists (DRV-20); `index.ts` fails fast on bad config only |
| NFR-6 | `lib/respond.ts` (planned; human decided to implement in Step 5) | Partial | Not yet implemented (DRV-07) |

### Jira stories

| Key | Story | Requirement | Component(s) | Covered? |
|-----|-------|-------------|--------------|----------|
| QWAC-9 | Register (S-1) | FR-1, NFR-2 | `routes/auth.ts`, `Auth.tsx` | Yes |
| QWAC-10 | Log in (S-2) | FR-1, NFR-2 | `routes/auth.ts`, `Auth.tsx`, `middleware/auth.ts` | Yes |
| QWAC-11 | Search flights (S-3) | FR-2, NFR-1 | `routes/flights.ts`, `FlightSearchForm.tsx`, `FlightResults.tsx` | Yes |
| QWAC-12 | Search hotels (S-4) | FR-3 | `routes/hotels.ts`, `HotelSearchForm.tsx`, `HotelResults.tsx` | Yes |
| QWAC-13 | Flight result details (S-5) | FR-4 | `FlightCard.tsx` | Yes |
| QWAC-14 | Hotel result details (S-6) | FR-4 | `HotelCard.tsx` | Yes |
| QWAC-15 | Sort/filter flights (S-7) | FR-5 | `SortFilter.tsx`, `routes/flights.ts` | Yes |
| QWAC-16 | Sort/filter hotels (S-8) | FR-5 | `SortFilter.tsx`, `routes/hotels.ts` | Yes |
| QWAC-17 | Performance (S-9) | NFR-1 | `routes/flights.ts`, `routes/hotels.ts`, `data/seed.ts`, `api/index.ts`, Vite build | Yes |
| QWAC-18 | Security (S-10) | NFR-2 | `routes/auth.ts`, `middleware/auth.ts`, `utils/validation.ts`; HTTPS deployment-level | Yes |
| QWAC-19 | Accessibility (S-11) | NFR-3 | Semantic HTML in all UI files; axe-core | Partial (audit pending) |

No Created story lacks an architecture component. NFR-4, NFR-5 and NFR-6 have no Jira stories (requirements OQ-4).

### Open questions

| Item | Architecture handling | Assessment |
|------|----------------------|------------|
| OQ-1 | Assumed one-way; `routes/flights.ts` takes a single `departure_date` | Consistent |
| OQ-2 | Tailwind only | Consistent |
| OQ-3 | Vitest only, no E2E | Consistent |
| OQ-4 | Resolved; mapped (added 1.3.0) | Consistent |
| OQ-5 | Fix designed; NOT implemented in `services/flightSearch.ts` (DRV-22) | Gap; impl-plan task |
| OQ-6 | Server 400 authoritative; client check-out hint | Human confirmed default 2026-12-11 |
| OQ-7 | Drafts S-2, S-9, S-10 stay uncreated in Jira; `Not Found` | Human confirmed 2026-12-11. Superseded 2026-12-21: stories created in Jira 2026-12-16 as QWAC-10, QWAC-17, QWAC-18. |
| OQ-8 | PRD PDF unverified | Open; R-9 |

---

## Residual Risks

1. Implementation predates review (DRV-10); design and code may diverge in unread files (`utils/validation.ts`, `asyncHandler.ts`, seed, frontend not read).
2. NFR-6 has no enforcing component until Step 5 delivers `lib/respond.ts` (DRV-07).
2a. FR-2 date fallback still present in `searchFlights` (DRV-22) until fixed in Step 5.
3. JWT in localStorage, 7-day lifetime, no revocation (DRV-06, DRV-12).
4. Accessibility and NFR-1 timing unverified (DRV-04, DRV-21); page-load measurement method Not Found.
5. Deployment unknowns: HTTPS mechanism, CORS origins, proxy and rate limiting (DRV-13, DRV-14, R-10).
6. In-memory users and rate-limit state are lost on restart and not shared across instances.
7. Requirements not verified against PRD PDF (OQ-8).
8. No seed-load guard exists (DRV-20); a seed import failure would crash at load. Low risk (static fixture).

## Approval

Human decisions, given by the human on 2026-12-11 (recorded by design-reviewer on the orchestrator's relay of the human's decisions):

- DRV-07: implement the NFR-6 `Not Found` mapping (`lib/respond.ts`) in Step 5 - Accepted.
- DRV-10: keep existing `src/` as baseline; Step 5 and impl-plan cover only the delta - Accepted.
- DRV-06: defer the JWT storage fix; accepted as residual risk.
- OQ-6: take the default (client-side check-out hint; server 400 authoritative).
- OQ-7: leave Draft stories S-2, S-9, S-10 uncreated in Jira. Superseded 2026-12-21: stories created in Jira 2026-12-16 as QWAC-10, QWAC-17, QWAC-18.
- Residual risks listed above are accepted by the human.

No High findings. Note for Step 4: DRV-22 (Med) was newly corrected in this version and is not yet a human-decided item; it is carried into the impl-plan delta as a defect against FR-2. Human approval of version 1.3.0 as a whole (including DRV-22 and the DRV-20 correction) is not recorded here.
