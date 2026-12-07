# Requirements: Travel Booking App

**Source:** Travel Booking App – PRD (Dec 4, 2026 · Rohan Mukherjee)
**Version:** 1.1.0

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
| FR-1 | Register and log in with email and password | As a traveller, I want an account so I can log in | P0 | Email + password registration succeeds; login returns JWT token; invalid credentials return 401 | QWAC-1 (registration); Not Found (login: S-2 is Draft) |
| FR-2 | Search flights by origin, destination, dates and passenger count | As a traveller, I want to find flights for my dates | P0 | Given valid inputs, results appear within 2 s; empty result shows "no results" message with suggestion to change dates | QWAC-2 |
| FR-3 | Search hotels by city, check-in/out dates and guests | As a traveller, I want to find a place to stay | P0 | Search returns hotels matching the city; an empty city returns HTTP 200 with an empty list and a guidance message | QWAC-3 |
| FR-4 | Results list shows price, times/rating and key details | As a traveller, I want to compare options at a glance | P0 | Each flight shows: airline, origin→destination, departure/arrival time, price, stops, duration; each hotel shows: name, city, star rating, price/night, amenities | QWAC-4, QWAC-5 |
| FR-5 | Sort by price and duration/rating; filter by price range, stops and amenities | As a traveller, I want to narrow results | P1 | Flights: sortable by price ascending, price descending and duration; filterable by stops (direct, 1 stop, any) and by minimum and maximum price. Hotels: sortable by price and star rating; filterable by max price, free cancellation and amenities (a hotel is shown only if it has all selected amenities) | QWAC-6, QWAC-7 |

**Deferred from this release:** booking with traveller details, mock payment and confirmation, My Trips (view and cancel).

---

## Story coverage

| Jira key | Story ID | Title | Covered by |
|----------|----------|-------|------------|
| QWAC-1 | S-1 | Register an account with email and password | FR-1, NFR-2 |
| QWAC-2 | S-3 | Search flights by origin, destination, dates and passengers | FR-2, NFR-1 |
| QWAC-3 | S-4 | Search hotels by city, dates and guests | FR-3 |
| QWAC-4 | S-5 | View key details in flight results | FR-4 |
| QWAC-5 | S-6 | View key details in hotel results | FR-4 |
| QWAC-6 | S-7 | Sort and filter flight results | FR-5 |
| QWAC-7 | S-8 | Sort and filter hotel results | FR-5 |
| QWAC-8 | S-11 | Make search, results and login accessible (WCAG 2.1 AA) | NFR-3 |

Every Created story is covered by at least one requirement; none are unmapped.

**Draft stories not created in Jira (no Jira key, not mapped above):** S-2 (Log in and receive a JWT session token; FR-1, NFR-2), S-9 (Meet search and page-load performance targets; NFR-1), S-10 (Secure credentials, transport and inputs; NFR-2).

---

## Non-Functional Requirements

| ID | Area | Requirement | Source | Jira |
|----|------|-------------|--------|------|
| NFR-1 | Performance | Search results return in under 2 s for 95% of requests; pages load in under 3 s on broadband | PRD | QWAC-2 (S-9 is Draft) |
| NFR-2 | Security | Passwords hashed (bcrypt); HTTPS only in production; inputs validated server-side; JWT for session management | PRD | QWAC-1 (server-side validation of registration; S-2, S-10 are Draft) |
| NFR-3 | Accessibility | WCAG 2.1 AA for search, results and login screens; keyboard navigation; screen-reader compatible labels | PRD | QWAC-8 |
| NFR-4 | Security | Secrets (`.env` files, keys, tokens, credentials, password hashes) are excluded from all API responses, UI output, logs and commits | project instructions (CLAUDE.md) | Not Found |
| NFR-5 | Reliability | API failures, missing files (e.g. seed data) and empty results are handled gracefully: no crash or stack trace is exposed, and the user receives a clear error or guidance message | project instructions (CLAUDE.md) | Not Found |
| NFR-6 | Reliability | Any data that is missing or cannot be determined is emitted as the literal string `Not Found`, never invented | project instructions (CLAUDE.md) | Not Found |

---

## Assumptions

- Flight and hotel data is seeded sample data, not a live feed.
- Web only, English only, one currency (USD).
- A single developer or small team; no dedicated DevOps role.
- Logged-out search is supported (auth is optional for search, required for future bookings).

---

## Out of Scope

Payment processing, real-time inventory and pricing, real payment gateway, trip management, admin features, live airline/hotel inventory, loyalty programmes, native mobile apps, car rental, activities, packages.

---

## Open Questions

1. Should flight search support round-trip and multi-city, or one-way only for MVP? *(Assumption: one-way only)*
2. Which design system or component library beyond Tailwind? *(Assumption: Tailwind only)*
3. Is Playwright E2E testing in scope for the MVP sprint? *(Assumption: Vitest unit tests only for MVP)*
4. NFR-4, NFR-5 and NFR-6 originate from the Documentation Sync tool's rules (project instructions, CLAUDE.md), not from the travel booking PRD. Please confirm they apply to the travel app. *(Assumption: they apply, adapted to the travel app)*
