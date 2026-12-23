<!-- agent: jira-story-writer | version: 2026-12-21 | step: 0 | trace: run-travel-booking-20261207 -->
# Jira Stories: Travel Booking App

**Source:** docs/requirements.md (v1.3.0)
**Target:** Jira project `QWAC`, issue type Story
**Mode:** Created (all stories S-1 to S-11 approved by the human and created 2026-12-16 as QWAC-9..QWAC-19; earlier keys QWAC-1..8 were deleted in Jira and are no longer valid). Estimates: Not Found. NFR priorities: Not Found (source states none).

---

## S-1: Register an account with email and password
- **Story:** As a traveller, I want to register with my email and password, so that I have an account I can log in to.
- **Acceptance criteria:**
  - Given a valid, unused email and a password, When I submit registration, Then the account is created successfully.
  - Given the registration inputs are invalid, When I submit, Then the server rejects them with a validation error (server-side validation, NFR-2).
- **Priority:** P0
- **Traces to:** FR-1, NFR-2
- **Status:** Created
- **Jira key:** QWAC-9

## S-2: Log in and receive a JWT session token
- **Story:** As a traveller, I want to log in with my email and password, so that I have an authenticated session.
- **Acceptance criteria:**
  - Given a registered account, When I log in with correct credentials, Then a JWT token is returned.
  - Given invalid credentials, When I log in, Then the response is 401.
  - Given I am logged out, When I search flights or hotels, Then search still works (auth optional for search).
- **Priority:** P0
- **Traces to:** FR-1, NFR-2
- **Status:** Created
- **Jira key:** QWAC-10

## S-3: Search flights by origin, destination, dates and passengers
- **Story:** As a traveller, I want to search flights by origin, destination, dates and passenger count, so that I can find flights for my dates.
- **Acceptance criteria:**
  - Given valid inputs, When I search, Then results appear within 2 s.
  - Given no flights match, When I search, Then a "no results" message is shown with a suggestion to change dates.
- **Priority:** P0
- **Traces to:** FR-2, NFR-1
- **Status:** Created
- **Jira key:** QWAC-11

## S-4: Search hotels by city, dates and guests
- **Story:** As a traveller, I want to search hotels by city, check-in/out dates and guests, so that I can find a place to stay.
- **Acceptance criteria:**
  - Given a city, When I search, Then the returned hotels match that city.
  - Given an empty city, When I search, Then an empty list is returned with guidance.
- **Priority:** P0
- **Traces to:** FR-3
- **Status:** Created
- **Jira key:** QWAC-12

## S-5: View key details in flight results
- **Story:** As a traveller, I want each flight result to show its key details, so that I can compare options at a glance.
- **Acceptance criteria:**
  - Given flight results are displayed, When I view the list, Then each flight shows airline, origin to destination, departure/arrival time, price, stops and duration.
- **Priority:** P0
- **Traces to:** FR-4
- **Status:** Created
- **Jira key:** QWAC-13

## S-6: View key details in hotel results
- **Story:** As a traveller, I want each hotel result to show its key details, so that I can compare options at a glance.
- **Acceptance criteria:**
  - Given hotel results are displayed, When I view the list, Then each hotel shows name, city, star rating, price per night and amenities.
- **Priority:** P0
- **Traces to:** FR-4
- **Status:** Created
- **Jira key:** QWAC-14

## S-7: Sort and filter flight results
- **Story:** As a traveller, I want to sort and filter flight results, so that I can narrow them to what suits me.
- **Acceptance criteria:**
  - Given flight results, When I sort, Then I can order by price ascending/descending and by duration.
  - Given flight results, When I filter by stops, Then I can choose direct, 1 stop or any.
  - Given flight results, When I filter by price range, Then only flights within the range are shown.
- **Priority:** P1
- **Traces to:** FR-5
- **Status:** Created
- **Jira key:** QWAC-15

## S-8: Sort and filter hotel results
- **Story:** As a traveller, I want to sort and filter hotel results, so that I can narrow them to what suits me.
- **Acceptance criteria:**
  - Given hotel results, When I sort, Then I can order by price and by star rating.
  - Given hotel results, When I filter by max price, Then only hotels at or under that price are shown.
  - Given hotel results, When I filter by free cancellation, Then only hotels with free cancellation are shown.
  - Given hotel results, When I filter by amenities, Then only hotels with the selected amenities are shown.
- **Priority:** P1
- **Traces to:** FR-5
- **Status:** Created
- **Jira key:** QWAC-16

## S-9: Meet search and page-load performance targets
- **Story:** As a traveller, I want searches and pages to respond quickly, so that comparing options is not slowed down.
- **Acceptance criteria:**
  - Given normal load, When I search, Then results return in under 2 s for 95% of requests.
  - Given a broadband connection, When I load a page, Then it loads in under 3 s.
- **Priority:** Not Found
- **Traces to:** NFR-1
- **Status:** Created
- **Jira key:** QWAC-17

## S-10: Secure credentials, transport and inputs
- **Story:** As a traveller, I want my credentials and session protected, so that my account is secure.
- **Acceptance criteria:**
  - Given a stored account, When passwords are persisted, Then they are hashed with bcrypt.
  - Given a production deployment, When accessed, Then only HTTPS is served.
  - Given any API input, When received, Then it is validated server-side.
  - Given an authenticated user, When a session is managed, Then JWT is used.
- **Priority:** Not Found
- **Traces to:** NFR-2
- **Status:** Created
- **Jira key:** QWAC-18

## S-11: Make search, results and login accessible (WCAG 2.1 AA)
- **Story:** As a traveller using assistive technology or a keyboard, I want the search, results and login screens to be accessible, so that I can use the app independently.
- **Acceptance criteria:**
  - Given the search, results and login screens, When audited, Then they meet WCAG 2.1 AA.
  - Given I use only a keyboard, When I navigate these screens, Then all controls are reachable and operable.
  - Given I use a screen reader, When I interact with form fields, Then labels are announced correctly.
- **Priority:** Not Found
- **Traces to:** NFR-3
- **Status:** Created
- **Jira key:** QWAC-19

---

## Traceability

| Requirement | Stories |
|-------------|---------|
| FR-1 | S-1, S-2 |
| FR-2 | S-3 |
| FR-3 | S-4 |
| FR-4 | S-5, S-6 |
| FR-5 | S-7, S-8 |
| NFR-1 | S-3, S-9 |
| NFR-2 | S-1, S-2, S-10 |
| NFR-3 | S-11 |
| NFR-4 | None (no stories drafted or created; Jira key: Not Found) |
| NFR-5 | None (no stories drafted or created; Jira key: Not Found) |
| NFR-6 | None (no stories drafted or created; Jira key: Not Found) |

NFR-4, NFR-5, NFR-6: no stories drafted or created. The human resolved OQ-4 on 2026-12-10, confirming these as product requirements with "no new Jira stories requested" (see docs/requirements.md open question 4; the Jira column for these rows is Not Found).

Deferred/out of scope (no stories): booking, mock payment, My Trips.
