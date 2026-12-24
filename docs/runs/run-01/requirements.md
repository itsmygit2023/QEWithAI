<!-- agent: requirements-analyst | version: 2026-12-21 | step: 1 | trace: run-travel-booking-20261217 -->
# Requirements: Travel Booking App

**Source:** Travel Booking App – PRD (Dec 4, 2026 · Rohan Mukherjee); `docs/jira-stories.md`; `inputs/project-summary.md`
**Version:** 1.4.0

## Revision History

| Version | Date | Change |
|---------|------|--------|
| 1.4.0 | 2026-12-21 | Jira-traceability refresh only. Jira columns of all FR/NFR rows updated to the current keys QWAC-9..QWAC-19 (S-1..S-11, approved Step 0, commit d2f619b); earlier keys QWAC-1..8 were deleted in Jira and are replaced. Story Coverage rewritten to all 11 Created stories; "Draft stories not created" paragraph removed. OQ-7 marked resolved (S-2, S-9, S-10 created as QWAC-10, QWAC-17, QWAC-18). No FR/NFR wording, priority or acceptance criteria changed; NFR-4..6 remain `Not Found` (no stories, OQ-4). |
| 1.3.0 | 2026-12-11 | Re-run of Step 1. FR-3 acceptance criteria extended (invalid dates return HTTP 400). FR-1 acceptance clarified (generic 401, logged-out search). Story Coverage now lists S-2 under FR-1/NFR-2 explicitly and flags Draft stories as an open question. Added Revision History. Added OQ-6 and OQ-7. No IDs added or removed. |
| 1.2.0 | 2026-12-10 | Added Out of Scope section; resolved OQ-4; documented FR-2 fallback bug (OQ-5). |

---

## Overview

An MVP travel booking web app where a traveller searches for flights and hotels and compares results in a single flow.

**Problem:** Travellers juggle several sites to compare options. A single-flow app removes that friction.
**Vision:** Find and compare flights and hotels for a trip in one place.

**Goals:**
- G1: Search flights and hotels by destination and dates.
- G2: Compare results by sorting and filtering.
- G3: Register and log in.

---

## Functional Requirements

| ID | Requirement | User Story | Priority | Acceptance Criteria | Jira |
|----|------------|------------|----------|---------------------|------|
| FR-1 | Register and log in with email and password | As a traveller, I want an account so I can log in | P0 | Email + password registration succeeds; invalid registration input is rejected with a server-side validation error; login with correct credentials returns a JWT token; invalid credentials return 401 with a generic message that does not reveal which field was wrong; search remains available when logged out | QWAC-9, QWAC-10 |
| FR-2 | Search flights by origin, destination, dates and passenger count | As a traveller, I want to find flights for my dates | P0 | Given valid inputs, results appear within 2 s; empty result shows "no results" message with suggestion to change dates | QWAC-11 |
| FR-3 | Search hotels by city, check-in/out dates and guests | As a traveller, I want to find a place to stay | P0 | Search returns hotels matching the city; an empty city returns HTTP 200 with an empty list and a guidance message; invalid dates return HTTP 400 | QWAC-12 |
| FR-4 | Results list shows price, times/rating and key details | As a traveller, I want to compare options at a glance | P0 | Each flight shows: airline, origin→destination, departure/arrival time, price, stops, duration; each hotel shows: name, city, star rating, price/night, amenities | QWAC-13, QWAC-14 |
| FR-5 | Sort by price and duration/rating; filter by price range, stops and amenities | As a traveller, I want to narrow results | P1 | Flights: sortable by price ascending, price descending and duration; filterable by stops (direct, 1 stop, any) and by minimum and maximum price. Hotels: sortable by price and star rating; filterable by max price, free cancellation and amenities (a hotel is shown only if it has all selected amenities) | QWAC-15, QWAC-16 |

**Deferred from this release:** booking with traveller details, mock payment and confirmation, My Trips (view and cancel).

---

## Story Coverage

| Jira key | Story ID | Title | Covered by |
|----------|----------|-------|------------|
| QWAC-9 | S-1 | Register an account with email and password | FR-1, NFR-2 |
| QWAC-10 | S-2 | Log in and receive a JWT session token | FR-1, NFR-2 |
| QWAC-11 | S-3 | Search flights by origin, destination, dates and passengers | FR-2, NFR-1 |
| QWAC-12 | S-4 | Search hotels by city, dates and guests | FR-3 |
| QWAC-13 | S-5 | View key details in flight results | FR-4 |
| QWAC-14 | S-6 | View key details in hotel results | FR-4 |
| QWAC-15 | S-7 | Sort and filter flight results | FR-5 |
| QWAC-16 | S-8 | Sort and filter hotel results | FR-5 |
| QWAC-17 | S-9 | Meet search and page-load performance targets | NFR-1 |
| QWAC-18 | S-10 | Secure credentials, transport and inputs | NFR-2 |
| QWAC-19 | S-11 | Make search, results and login accessible (WCAG 2.1 AA) | NFR-3 |

Every Created story is covered by at least one requirement; none are unmapped.

NFR-4, NFR-5 and NFR-6 have no Jira stories (no new stories requested; see OQ-4); their Jira column is `Not Found`.

---

## Non-Functional Requirements

| ID | Area | Requirement | Source | Jira |
|----|------|-------------|--------|------|
| NFR-1 | Performance | Search results return in under 2 s for 95% of requests; pages load in under 3 s on broadband | PRD | QWAC-11, QWAC-17 |
| NFR-2 | Security | Passwords hashed (bcrypt); HTTPS only in production; inputs validated server-side; JWT for session management | PRD | QWAC-9, QWAC-10, QWAC-18 |
| NFR-3 | Accessibility | WCAG 2.1 AA for search, results and login screens; keyboard navigation; screen-reader compatible labels | PRD | QWAC-19 |
| NFR-4 | Security | Secrets (`.env` files, keys, tokens, credentials, password hashes) are excluded from all API responses, UI output, logs and commits | PRD + project instructions (confirmed product requirement 2026-12-10) | Not Found |
| NFR-5 | Reliability | API failures, missing files (e.g. seed data) and empty results are handled gracefully: no crash or stack trace is exposed, and the user receives a clear error or guidance message | PRD + project instructions (confirmed product requirement 2026-12-10) | Not Found |
| NFR-6 | Reliability | Any data that is missing or cannot be determined is emitted as the literal string `Not Found`, never invented | PRD + project instructions (confirmed product requirement 2026-12-10) | Not Found |

---

## Assumptions

- Flight and hotel data is seeded sample data, not a live feed.
- Web only, English only, one currency (USD).
- A single developer or small team; no dedicated DevOps role.
- Logged-out search is supported (auth is optional for search, required for future bookings).

---

## Out of Scope

- **Payment processing:** real-time inventory and pricing, real payment gateway — not in this release.
- **Trip management:** My Trips (view and cancel bookings) — deferred post-MVP.
- **Admin features:** user management, content moderation, reporting — no Admin role in this release.
- **Notifications (email/SMS):** booking confirmations, price alerts, trip reminders — post-MVP; no booking flow exists in this release.
- **Reviews and Ratings:** user-submitted hotel or flight reviews and star ratings — post-MVP.
- **Live inventory:** real airline/hotel inventory feeds and loyalty programmes.
- **Other platforms and verticals:** native mobile apps, car rental, activities and packages.

---

## Open Questions

1. Should flight search support round-trip and multi-city, or one-way only for MVP? *(Assumption: one-way only)*
2. Which design system or component library beyond Tailwind? *(Assumption: Tailwind only)*
3. Is Playwright E2E testing in scope for the MVP sprint? *(Assumption: Vitest unit tests only for MVP)*
4. ~~NFR-4, NFR-5 and NFR-6 originate from the Documentation Sync tool's rules, not from the travel booking PRD. Please confirm they apply to the travel app.~~ **Resolved (2026-12-10):** confirmed as product requirements. Jira column remains Not Found — no new Jira stories requested.
5. **Bug (open):** The flight search currently shows all flights when no date match is found (fallback behavior). This contradicts FR-2, which requires an empty result with the "no results" message and a suggestion to change dates. This is unintended behavior and should be corrected so that a date-matched search with zero results returns the empty-result state described in FR-2.
6. The hotel search form currently allows a check-out date on or before check-in, and the API then returns 400 (FR-3). Should the form prevent this client-side? *(Proposed default: yes, as a P2 usability improvement; no FR added until confirmed.)*
7. ~~Draft stories S-2 (login), S-9 (performance) and S-10 (security) have no Jira key, so FR-1 login and NFR-1/NFR-2 have partial Jira traceability. Should they be created in Jira?~~ **Resolved (2026-12-21):** the stories were created in Jira on 2026-12-16 as QWAC-10 (S-2), QWAC-17 (S-9) and QWAC-18 (S-10).
8. `docs/travel-booking-prd.pdf` could not be rendered in this run (PDF tooling unavailable); PRD content was taken from the existing requirements and `inputs/project-summary.md`. Re-verify against the PDF when possible.
