# Requirements: Travel Booking App

**Source:** Travel Booking App – PRD (Dec 4, 2026 · Rohan Mukherjee)
**Version:** 1.0.0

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

| ID | Requirement | User Story | Priority | Acceptance Criteria |
|----|------------|------------|----------|---------------------|
| FR-1 | Register and log in with email and password | As a traveller, I want an account so I can log in | P0 | Email + password registration succeeds; login returns JWT token; invalid credentials return 401 |
| FR-2 | Search flights by origin, destination, dates and passenger count | As a traveller, I want to find flights for my dates | P0 | Given valid inputs, results appear within 2 s; empty result shows "no results" message with suggestion to change dates |
| FR-3 | Search hotels by city, check-in/out dates and guests | As a traveller, I want to find a place to stay | P0 | Search returns hotels matching the city; empty city returns empty list with guidance |
| FR-4 | Results list shows price, times/rating and key details | As a traveller, I want to compare options at a glance | P0 | Each flight shows: airline, origin→destination, departure/arrival time, price, stops, duration; each hotel shows: name, city, star rating, price/night, amenities |
| FR-5 | Sort by price and duration/rating; filter by price range, stops and amenities | As a traveller, I want to narrow results | P1 | Flights sortable by price asc/desc, duration; filterable by stops (direct, 1 stop, any); hotels sortable by price, star rating; filterable by max price, free cancellation |

**Deferred from this release:** booking with traveller details, mock payment and confirmation, My Trips (view and cancel).

---

## Non-Functional Requirements

| ID | Area | Requirement |
|----|------|-------------|
| NFR-1 | Performance | Search results return in under 2 s for 95% of requests; pages load in under 3 s on broadband |
| NFR-2 | Security | Passwords hashed (bcrypt); HTTPS only in production; inputs validated server-side; JWT for session management |
| NFR-3 | Accessibility | WCAG 2.1 AA for search, results and login screens; keyboard navigation; screen-reader compatible labels |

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
