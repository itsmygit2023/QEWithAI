# Project Summary: Agentic SDLC Pipeline and Travel Booking App

Plain-language summary of the repository, with every flow as bullets.
Status as of 2026-12-07: Steps 0 to 7 are done and Step 8 (pull request) is waiting on approval.

---

## 1. What this project is

- **A Claude Capstone.** It builds an **Agentic SDLC pipeline**, where each stage of the software lifecycle is run by a Claude agent, skill, instruction file or hook.
- **A working example product.** The pipeline builds a **Travel Booking Platform** (MVP). A traveller searches flights and hotels, then compares them in one place.
- **A human stays in charge.** Every step needs human approval before the next one starts. Agents never merge a PR.
- **Source document:** `docs/Travel Booking App – PRD.pdf` (dated Dec 4, 2026).

---

## 2. The product: Travel Booking App

### Goals
- **G1:** Search flights and hotels by destination and dates.
- **G2:** Compare results by sorting and filtering.
- **G3:** Register and log in.

### Tech stack
- **Backend:** Node 18+, Express, TypeScript, JWT (HS256) and bcryptjs. Runs on port **3001**.
- **Frontend:** React 18, Vite, Tailwind, TanStack Query and React Router 7. Runs on port **5173**, with `/api` proxied to the backend.
- **Data:** In-memory seed data (20 flights, 17 hotels). It is sample data, not a live feed.
- **Tests:** Vitest. 245 tests (161 backend, 84 frontend) all pass.

### Functional requirements

| ID | What it does | Jira |
|----|--------------|------|
| FR-1 | Register and log in with email and password | QWAC-1 (login story S-2 is Draft) |
| FR-2 | Search flights by origin, destination, dates and passengers | QWAC-2 |
| FR-3 | Search hotels by city, check-in/out dates and guests | QWAC-3 |
| FR-4 | Results show key details (flight: airline, route, times, price, stops, duration; hotel: name, city, stars, price/night, amenities) | QWAC-4, QWAC-5 |
| FR-5 | Sort and filter results | QWAC-6, QWAC-7 |

### Non-functional requirements
- **NFR-1 Performance:** Search returns in under 2 s for 95% of requests, and pages load in under 3 s.
- **NFR-2 Security:** Hashed passwords, HTTPS in production, server-side input validation, and JWT sessions.
- **NFR-3 Accessibility:** WCAG 2.1 AA, keyboard navigation, and screen-reader labels (QWAC-8).
- **NFR-4 Secrets:** Secrets and password hashes never appear in responses, logs, UI or commits.
- **NFR-5 Reliability:** Failures and empty results are handled gracefully, with no stack traces exposed.
- **NFR-6 No invented data:** Missing data is the literal string `Not Found`.

### Out of scope
- Booking, payment, My Trips, admin features, live inventory, loyalty programmes, mobile apps, car rental, activities and packages.

---

## 3. Product flows (what a user and the system do)

### 3.1 Register and log in
- User opens `/auth`.
- **Register:**
  - The browser sends `POST /api/auth/register` with email and password.
  - The server validates the input and hashes the password with bcrypt.
  - The server stores the user and returns success.
- **Log in:**
  - The browser sends `POST /api/auth/login`.
  - On valid credentials the server returns a **JWT token**.
  - On invalid credentials it returns a generic **401**, with no hint about which field was wrong.
- The frontend keeps the session in `localStorage`. This is an accepted MVP risk (see section 7).
- Auth endpoints are **rate limited** to 20 requests per 15 minutes.

### 3.2 Search flights (`/flights`)
- User picks From and To from an **airport dropdown**, then dates and passenger count.
- The frontend calls `GET /api/flights/search`. `GET /api/flights/airports` supplies the dropdown list.
- The server validates the query and filters the seed flights.
- Results appear as flight cards.
- **No results:** The user sees a "no results" message that suggests changing the dates.
- **Known behaviour:** If no flight matches the dates, the search falls back to showing all dates. Whether this is intended is still open.

### 3.3 Search hotels (`/hotels`)
- User enters city, check-in, check-out and guests.
- The frontend calls `GET /api/hotels/search`.
- Dates are strictly validated. Bad dates return **400**.
- **Empty city:** The server returns **HTTP 200** with an empty list and a guidance message. This is the FR-3 rule.
- Results appear as hotel cards.

### 3.4 Sort and filter
- **Flights:**
  - Sort by price ascending, price descending or duration.
  - Filter by stops (direct, 1 stop, any) and by min and max price.
- **Hotels:**
  - Sort by price or star rating.
  - Filter by max price and free cancellation.
  - Filter by amenities. A hotel shows only if it has **all** selected amenities.
- Filter choices are stored in the **URL query string**, so a page can be shared or refreshed.
- The page shows a loading spinner while it waits.
- Errors show as an alert message.

### 3.5 Backend request flow
- Request arrives → CORS (localhost 5173 and 4173 only) → JSON parser → router (`/api/auth`, `/api/flights`, `/api/hotels`).
- Unknown route → JSON **404** body.
- Any thrown error → central **error handler**, which returns a safe message with no stack trace.
- `GET /api/health` is the health check.

---

## 4. The Agentic SDLC pipeline

### 4.1 The steps

| Step | Command | Agent | Output |
|------|---------|-------|--------|
| 0 | `/create-stories` | `jira-story-writer` | `docs/jira-stories.md` plus issues in Jira project `QWAC` |
| 1 | `/requirements` | `requirements-analyst` | `docs/requirements.md` |
| 2 | `/architecture` | `architect` | `docs/architecture.md` |
| 3 | `/design-review` | `design-reviewer` | `docs/design-review.md` |
| 4 | `/impl-plan` | `impl-planner` | `docs/impl-plan.md` |
| 5 | `/implement` | `implementer` | Code in `src/`, tests alongside |
| 6 | `/code-review-checklist` | `code-reviewer` | `docs/code-review.md` |
| 7 | `/verify` | `verifier` | `docs/verification-report.md` |
| 8 | `/create-pr` | `pr-author` | PR plus a `CHANGELOG.md` entry |

- **Full run:** `/orchestrate` runs everything in order.
- **Extra agents:**
  - `orchestrator` routes work, handles approval gates and retries.
  - `eval-agent` scores each step's artifact.

### 4.2 How each step runs
- Confirm the previous artifact exists and the human approved it.
- The orchestrator builds an `AgentMessage` with only the files that agent needs. Raw chat history is never passed (R-09).
- The subagent reads its own instructions file, `instructions/<agent>-agent-instructions.md`.
- The subagent produces the artifact.
- The `eval-agent` scores it.
  - **Pass:** Show the human a summary.
  - **Fail:** Retry once (R-15), then escalate to the human.
- The human approves, the artifact is **committed on its own**, and the next step starts.

### 4.3 Step 0: Jira stories (optional)
- **Draft mode:**
  - The agent reads the PRD or requirements.
  - It writes stories into `docs/jira-stories.md` (As a / I want / so that, Given-When-Then criteria, priority, traces).
  - It makes **no Jira calls**.
- The human reviews the draft and chooses which stories to create.
- **Create mode (only after approval):**
  - Check Jira for duplicates with JQL.
  - Create Stories in project `QWAC`.
  - Record the Jira keys in the file.
- **Result:** 8 stories created (QWAC-1 to QWAC-8). S-2, S-9 and S-10 stay Draft by choice.

### 4.4 Step 5: Implementation
- The planner tags independent tasks with `parallel-group` labels.
- The orchestrator can run one `implementer` per group at the same time.
- A failed group falls back to sequential execution (WF-13).
- No production code is written until `design-review.md` and `impl-plan.md` exist.
- Every behaviour change ships with tests.

### 4.5 Traceability chain
- `QWAC-n` (Jira) → `S-n` (story) → `FR-n` / `NFR-n` (requirement) → component → task `T-n` → test → PR.

---

## 5. Project structure

- `CLAUDE.md`: project memory and working rules.
- `.claude/agents/`: one subagent per step, plus orchestrator and eval-agent.
- `.claude/skills/`: one slash command per step, plus `/orchestrate` and `/eval`.
- `.claude/hooks/`: PowerShell hooks:
  - `block-secrets`: stops access to secret files.
  - `scan-written-secrets`: scans files that were written.
  - `trace-tool-use`: logs every tool call.
  - `validate-agent-output`: checks required sections.
  - `check-step-artifacts`: prints progress at stop.
- `.claude/settings.json`: permissions and hooks. It denies agent edits to Jira issues.
- `instructions/`: per-agent instructions, rules (R-01 to R-15), guardrails, signals, workflows (WF-01 to WF-13), evaluation framework, observability, and the message schemas.
- `docs/`: the artifact for every step, `evals/` reports, and `traces/` logs.
- `inputs/`: source material for Steps 0 and 1 (this file lives here).
- `src/backend/`: Express API. It holds routes, services, middleware, utils, config and seed data.
- `src/frontend/`: React app. It holds pages, components, an API client, session handling and tests.

---

## 6. Guardrails

- **Human in the loop:** Approval gates at every step. Never merge a PR. Never force-push.
- **No invented data:** Missing information is the literal `Not Found`.
- **Secrets:** Never read, log or commit `.env` files, keys, tokens or credentials. A hook enforces part of this.
- **Jira:** Only `jira-story-writer` may call Atlassian tools, and only after approval. Existing issues are never edited or deleted.
- **Commits:** One artifact per commit, ending with the `Co-Authored-By` line.
- **Step order:** No step starts before the previous artifact is approved.
- **Observability:** Every event is logged to `docs/traces/pipeline.log`, and metrics go to `metrics.jsonl`.

---

## 7. Where the work stands

### Completed
- **Step 0:** 8 Jira stories created.
- **Step 1:** Requirements v1.1.0 approved.
- **Steps 2 to 4:** Architecture, design review and implementation plan done.
- **Step 5:** Implemented. The first eval failed (recall 0.82). The retry passed (recall 0.89).
- **Step 6:** Code review done. All High findings are fixed and the dependency audit is clean (0 vulnerabilities).
- **Step 7:** Verification report written. All 245 tests and the build pass. Live API checks found no leaks.

### Waiting on you
- Approve `docs/verification-report.md`.
  - After approval, commit `Cards.test.tsx` and the report as separate commits.
- Step 8: update `CHANGELOG.md` and open the PR.
  - This needs your confirmation before any push.
  - The PR will list the Jira stories and the known limitations.

### Known limitations
- **S-2:** The login token is in `localStorage` (accepted MVP risk).
- **N-1:** No helmet, hard-coded CORS origins, no `trust proxy`, and the rate limiter is in-memory and single-process (accepted MVP risk).
- **NFR-1:** No timing test, so the 2 s target is unverified.
- **QWAC-8:** Colour contrast is not verified in a real browser.
- **Deferred:** D-2 (route repetition) and N-4 (minor nits).
- **Draft stories:** S-2, S-9 and S-10 are not in Jira.
- **Hotel form:** It allows a check-out on or before check-in, and the API then returns 400.
- **Smaller gaps:**
  - bcrypt is only verified indirectly.
  - HTTPS-only is not enforced.
  - NFR-6 is covered for the 404 body only.
  - `X-Powered-By: Express` is still sent.

### Open questions
- Do NFR-4 to NFR-6 apply to the travel app? They come from this project's rules, not the PRD.
- Is the flight-search date fallback intended?
- Round-trip and multi-city flights: the MVP assumes one-way only.

---

## 8. How to run it

- Install: `npm run install:all`
- Test: `npm test`
- Build: `npm run build`
- Run: `npm run dev`, then open http://localhost:5173
- Lint: `Not Found` (no linter is configured)
