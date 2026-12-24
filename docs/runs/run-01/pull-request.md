## Summary

Adds the Travel Booking web app (Express API and React/Vite frontend) with account registration and login, flight and hotel search, result cards, sort and filter controls, and accessibility support. The work was produced through the Agentic SDLC pipeline (requirements through verification), so each piece traces back to a Jira story and requirement. The verification run passed 373 of 373 tests and the build succeeded.

## Jira Stories

Delivered and verified:
- [QWAC-1](https://rohan-mukherjee.atlassian.net/browse/QWAC-1): register an account (FR-1, NFR-2)
- [QWAC-3](https://rohan-mukherjee.atlassian.net/browse/QWAC-3): hotel search by city (FR-3)
- [QWAC-4](https://rohan-mukherjee.atlassian.net/browse/QWAC-4): flight result details (FR-4)
- [QWAC-5](https://rohan-mukherjee.atlassian.net/browse/QWAC-5): hotel result details (FR-4)
- [QWAC-6](https://rohan-mukherjee.atlassian.net/browse/QWAC-6): flight sort and filters (FR-5)
- [QWAC-7](https://rohan-mukherjee.atlassian.net/browse/QWAC-7): hotel sort and filters (FR-5)

Delivered with an unverified criterion:
- [QWAC-2](https://rohan-mukherjee.atlassian.net/browse/QWAC-2): flight search. The FR-2 criteria pass. The NFR-1 "results within 2 s" criterion is UNVERIFIED (no timing test).
- [QWAC-8](https://rohan-mukherjee.atlassian.net/browse/QWAC-8): accessibility. Keyboard and label criteria pass. The WCAG AA colour-contrast part is only partly verified (axe contrast rule disabled in jsdom).

Not in Jira (Draft, no key: `Not Found`): S-2 (login), S-9, S-10.

## Changes Made

- `src/backend/` (modified/added): API for auth, flight search and hotel search, with validation helpers, error middleware, async handler, auth rate limiter and JWT config hardening (N-2).
- `src/backend/tests/` (added/modified): API, config, helpers, auth middleware, airports and security tests (257 tests).
- `src/frontend/` (modified/added): search forms, flight and hotel results, sort and filter, auth pages and shared `useResultsQuery`; `react-router-dom` upgraded to v7.
- `src/frontend/src/**/*.test.*` (added/modified): results, auth, a11y, keyboard and card tests (116 tests), including `components/Cards.test.tsx` for all FR-4 fields.
- `docs/` (added): requirements, jira-stories, architecture, design-review, impl-plan, code-review and verification-report, as the SDLC artifacts.
- `CHANGELOG.md` (modified): entry for this work.

## Test Evidence

From `docs/runs/run-01/verification-report.md` (`npm test` from the repo root):

```
 RUN  v1.6.1 .../src/backend
 Test Files  17 passed (17)
      Tests  257 passed (257)
 RUN  v1.6.1 .../src/frontend
 Test Files  18 passed (18)
      Tests  116 passed (116)
```

Total: 35 files, 373 tests, 0 failed. `npm run build` succeeded with no type errors. The API was also exercised live with curl (no defects found). No CI link: Not Found.

## Known Limitations

- NFR-1 (2 s results, 3 s page load): no timing test, UNVERIFIED.
- Colour contrast (QWAC-8) not verified in a real browser; all frontend checks are jsdom-based.
- No coverage tooling is configured, so no coverage percentage is claimed.
- bcrypt hashing of stored passwords has no direct test. HTTPS-only is neither tested nor enforced.
- Accepted MVP risks: JWT stored in localStorage (S-2); no helmet, hard-coded CORS origins, no trust proxy, in-memory rate limiter (N-1).
- Deferred: route validation repetition (D-2) and nits (N-4). Dev-toolchain `npm audit` findings (P-2); production audit shows 0.
- The hotel form allows checkout on or before checkin; the API returns 400.
- Lint: `Not Found` (not configured).
- NFR-4 to NFR-6 applicability is an open question; missing-seed-data behaviour is untested.
- `docs/code-review.md` rows N-2 and N-3 were stale at verification time (fixed in 124bed2).

## Reviewer Checklist

- [ ] Correctness: behaviour matches `docs/requirements.md` and the Jira acceptance criteria
- [ ] Security: no secrets committed; JWT, validation and error handling reviewed; accepted risks acknowledged
- [ ] Error handling: malformed input returns 4xx and failures return generic 5xx with no stack trace
- [ ] Tests: 373 tests pass and cover each requirement in the traceability matrix
- [ ] Clarity: functions are small and readable
- [ ] DRY: shared helpers used; D-2 repetition acknowledged as deferred
- [ ] Dependencies: `npm audit --omit=dev` shows 0 vulnerabilities; dev-only findings noted
- [ ] Docs updated: SDLC artifacts in `docs/` are current
- [ ] Changelog updated: `CHANGELOG.md` has an entry

🤖 Generated with [Claude Code](https://claude.com/claude-code)
