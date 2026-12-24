# Travel Booking App — Agentic SDLC Capstone

A flight and hotel search app (**TripFind**), built as the reference product for a Claude Code capstone: an *Agentic SDLC* pipeline in which every lifecycle stage — requirements, architecture, review, planning, implementation, verification and PR — is driven by Claude agents, skills, instructions and hooks.

This repository contains two things:

| Part | What it is | Where |
|------|-----------|-------|
| **The app** | React + Express/TypeScript travel search app | `src/backend`, `src/frontend` |
| **The pipeline** | Claude agents, skills, hooks and rules that produce the SDLC artifacts | `.claude/`, `instructions/`, `docs/` |

---

## Quick start

**Prerequisites:** Node.js 18+ and npm.

```bash
npm run install:all   # installs root, backend and frontend dependencies
npm run dev           # starts the API and the web app together
```

Then open **http://localhost:5173**.

| Service | URL | Notes |
|---------|-----|-------|
| Web app (Vite) | http://localhost:5173 | Proxies `/api/*` to the API |
| API (Express) | http://localhost:3001 | Health check: `/api/health` |

Press `Ctrl+C` to stop both. To run them separately, use `npm run dev` inside `src/backend` and `src/frontend`.

### Try it

- **Flights:** pick a *From* and *To* airport from the dropdowns, e.g. New York (JFK) → Los Angeles (LAX).
- **Hotels:** search a city such as Paris, London or New York.
- **Account:** use *Sign in → Register* (password of at least 8 characters).

The app serves seed data only; there is no database.

### Scripts (run from the repo root)

| Command | What it does |
|---------|--------------|
| `npm run install:all` | Install dependencies for root, backend and frontend |
| `npm run dev` | Run API (3001) and web app (5173) together |
| `npm run build` | Compile the backend (`tsc`) and build the frontend (`tsc && vite build`) |
| `npm test` | Run backend and frontend tests (Vitest) |
| `npm run lint` | Lint the repo (ESLint 9 flat config, `eslint.config.mjs`) |
| `npm run test:gate` | Pipeline pass-rate gate (`tests/check-pass-rate.mjs`) |

### Configuration

| Variable | Default | Purpose |
|----------|---------|---------|
| `PORT` | `3001` | API port. If you change it, update the proxy target in `src/frontend/vite.config.ts` |
| `JWT_SECRET` | development fallback | Signs login tokens. The dev key is used only when `NODE_ENV=development`; **set this for any other use** |
| `TRUST_PROXY` | unset (none) | Number of reverse-proxy hops in front of the API. Set it behind a proxy so the auth rate limit sees real client IPs; never set it when clients reach the API directly |
| `AUTH_RATE_LIMIT_MAX` | `20` | Max auth requests per window, per client IP (`429` beyond it) |
| `AUTH_RATE_LIMIT_WINDOW_MS` | `900000` | Auth rate-limit window (15 minutes) |

Never commit `.env` files or credentials; they are git-ignored.

---

## API

All endpoints accept and return JSON.

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/health` | Liveness check |
| `POST` | `/api/auth/register` | Rate limited. Body: `name`, `email`, `password`. Returns `201` with `token` and `user`; `400` invalid input; `409` email already registered |
| `POST` | `/api/auth/login` | Rate limited. Body: `email`, `password`. Returns `token` and `user`; `401` for invalid credentials |
| `GET` | `/api/flights/airports` | All airports available for search, sorted by name |
| `GET` | `/api/flights/search` | Query: `origin`, `destination` (required), `departure_date`, `passengers` (1–9, default 1). Optional `sort` (`price_asc` default, `price_desc`, `duration`), `stops` (`any` default, `direct`, `1`), `min_price`, `max_price`. Invalid values return `400`. An empty result includes a `message` |
| `GET` | `/api/hotels/search` | Query: `city` (required), `checkin`, `checkout`, `guests` (1–10, default 1). Optional `sort` (`price` default, `stars`), `max_price`, `free_cancellation`, `amenities` (a hotel must have all selected). Invalid values return `400`. Response includes `nights` |

---

## Project structure

```
src/
  backend/                 Express + TypeScript API
    src/
      app.ts               Express app (routes, CORS, 404)
      index.ts             Starts the server
      routes/              auth, flights, hotels (HTTP layer)
      services/            flight and hotel search logic
      data/                seed data and airport list
      middleware/          JWT helpers, async/error handlers, auth rate limiter
      lib/                 respond.ts: `Not Found` mapping and list envelope
      utils/               query-param parsing and input validation
      config.ts            environment-variable helpers
    tests/                 Vitest + Supertest
  frontend/                React 18 + Vite + Tailwind SPA
    src/
      pages/               Home, FlightResults, HotelResults, Auth
      components/          search forms, cards, sort/filter controls, shared form/results components
      hooks/               useResultsQuery, useParamSetter
      utils/               date helpers
      api/                 axios client
      auth/                session (token/user) storage helper
tests/                     pipeline-level tests and the pass-rate gate (check-pass-rate.mjs)
docs/                      SDLC artifacts, eval reports (evals/), traces, pipeline-state.json
instructions/              agent instructions, rules, guardrails, workflows
.claude/                   agents, skills, hooks and settings
inputs/                    user-story sources
CHANGELOG.md               release notes
```

**Tech:** TypeScript, Node.js, Express, React 18, Vite, Tailwind CSS, TanStack Query, Vitest, Supertest, Testing Library.

---

## The agentic SDLC pipeline

Each step has one skill (slash command) and one subagent, and writes one artifact. A step starts only after the previous artifact exists and a human has approved it.

| # | Step | Command | Subagent | Output |
|---|------|---------|----------|--------|
| 0 | Jira stories (optional) | `/create-stories` | `jira-story-writer` | `docs/jira-stories.md` + issues in Jira project `QWAC` |
| 1 | Requirements | `/requirements` | `requirements-analyst` | `docs/requirements.md` |
| 2 | Architecture | `/architecture` | `architect` | `docs/architecture.md` |
| 3 | Design review | `/design-review` | `design-reviewer` | `docs/design-review.md` |
| 4 | Implementation plan | `/impl-plan` | `impl-planner` | `docs/impl-plan.md` |
| 5 | Implementation | `/implement` | `implementer` | `src/`, `tests/` |
| 6 | Code review | `/code-review-checklist` | `code-reviewer` | `docs/code-review.md` |
| 7 | Verify | `/verify` | `verifier` | `docs/verification-report.md` |
| 8 | Pull request | `/create-pr` | `pr-author` | PR + `CHANGELOG.md` entry |

- `/orchestrate` runs Step 0 and Steps 1-8 with routing, evaluation gates and retries.
- `/pipeline-status` shows per-step status, retries, approvals, blockers and the next step, read from `docs/pipeline-state.json` and `docs/stories/<KEY>/pipeline-state.json` (written only by `.claude/scripts/pipeline-state.ps1`). Use `-Story QWAC-n` to track a user story separately, and `-Status blocked -BlockedOn "<who>"` when a story waits on a reviewer/BA.
- `/reset-pipeline` is the human-only recovery command after the circuit breaker opens (3 consecutive step failures).
- `/eval [step]` scores any artifact (accuracy, precision, recall, relevance, completeness); reports go to `docs/evals/`.
- The `orchestrator` and `eval-agent` agents route and evaluate; they don't own a step.

**Working rules** (full list in [`instructions/rules.md`](instructions/rules.md)):

- A human approves each step; PRs are never merged by an agent.
- Missing data is never invented — it is reported as `Not Found`.
- Secrets are never read, logged or committed. Hooks in `.claude/hooks/` enforce part of this (secret blocking and scanning, token-budget checks, output validation, commit-message validation, tracing to `docs/traces/pipeline.log`).
- Every component and test traces back to `docs/requirements.md`: `QWAC-n` -> `S-n` -> `FR-n`/`NFR-n` -> component -> task `T-n` -> test -> PR.
- Jira writes happen only in Step 0, by `jira-story-writer`, after the human approves `docs/jira-stories.md`.

Where to read more:

- [`CLAUDE.md`](CLAUDE.md) — project memory and architecture of the agent system
- [`instructions/README.md`](instructions/README.md) — index of agent instructions, guardrails, signals, workflows and evaluation
- [`docs/requirements.md`](docs/requirements.md) — product requirements
- [`docs/reference/claude-folder-guide.md`](docs/reference/claude-folder-guide.md) — guide to the `.claude/` folder

> The hooks are PowerShell scripts, so the full pipeline tooling targets Windows.

---

## Status and known gaps

Implemented: account registration and login (rate limited), flight search, hotel search, airport dropdowns, result cards, and sort and filter controls for flights and hotels (FR-5).

Not yet implemented or worth knowing:

- **Booking, payment and My Trips** are deferred in the requirements.
- **In-memory data:** registered users are lost when the API restarts; flights and hotels are seed data.
- **Auth is not enforced:** login issues a token, but no endpoint requires one yet.
- **Stack exceptions:** the app uses React and CommonJS output, which differ from the `.claude/tech-stack.md` defaults. They are recorded there as approved exceptions (§2a).
- There are no end-to-end tests yet.

See [`CHANGELOG.md`](CHANGELOG.md) for release notes.
