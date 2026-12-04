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

### Configuration

| Variable | Default | Purpose |
|----------|---------|---------|
| `PORT` | `3001` | API port. If you change it, update the proxy target in `src/frontend/vite.config.ts` |
| `JWT_SECRET` | development fallback | Signs login tokens. **Set this for any non-local use** |

Never commit `.env` files or credentials; they are git-ignored.

---

## API

All endpoints accept and return JSON.

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/health` | Liveness check |
| `POST` | `/api/auth/register` | Body: `name`, `email`, `password`. Returns `201` with `token` and `user`; `400` invalid input; `409` email already registered |
| `POST` | `/api/auth/login` | Body: `email`, `password`. Returns `token` and `user`; `401` for invalid credentials |
| `GET` | `/api/flights/airports` | All airports available for search, sorted by name |
| `GET` | `/api/flights/search` | Query: `origin`, `destination` (required), `departure_date`, `passengers` (1–9, default 1). Cheapest first; an empty result includes a `message` |
| `GET` | `/api/hotels/search` | Query: `city` (required), `checkin`, `checkout`, `guests` (1–10, default 1). Cheapest per night first; response includes `nights` |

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
      middleware/          JWT helpers
      utils/               shared helpers
    tests/                 Vitest + Supertest
  frontend/                React 18 + Vite + Tailwind SPA
    src/
      pages/               Home, FlightResults, HotelResults, Auth
      components/          search forms, cards, shared form/results components
      api/                 axios client
      auth/                session (token/user) storage helper
tests/                     reserved for cross-package tests
docs/                      SDLC artifacts and traces
instructions/              agent instructions, rules, guardrails, workflows
.claude/                   agents, skills, hooks and settings
inputs/                    user-story sources
```

**Tech:** TypeScript, Node.js, Express, React 18, Vite, Tailwind CSS, TanStack Query, Vitest, Supertest, Testing Library.

---

## The agentic SDLC pipeline

Each step has one skill (slash command) and one subagent, and writes one artifact. A step starts only after the previous artifact exists and a human has approved it.

| # | Step | Command | Subagent | Output |
|---|------|---------|----------|--------|
| 1 | Requirements | `/requirements` | `requirements-analyst` | `docs/requirements.md` |
| 2 | Architecture | `/architecture` | `architect` | `docs/architecture.md` |
| 3 | Design review | `/design-review` | `design-reviewer` | `docs/design-review.md` |
| 4 | Implementation plan | `/impl-plan` | `impl-planner` | `docs/impl-plan.md` |
| 5 | Implementation | `/implement` | `implementer` | `src/`, `tests/` |
| 6 | Code review | `/code-review-checklist` | `code-reviewer` | `docs/code-review.md` |
| 7 | Verify | `/verify` | `verifier` | `docs/verification-report.md` |
| 8 | Pull request | `/create-pr` | `pr-author` | PR + `CHANGELOG.md` entry |

- `/orchestrate` runs all eight steps with routing, evaluation gates and retries.
- `/eval [step]` scores any artifact (accuracy, precision, recall, relevance, completeness).
- The `orchestrator` and `eval-agent` agents route and evaluate; they don't own a step.

**Working rules** (full list in [`instructions/rules.md`](instructions/rules.md)):

- A human approves each step; PRs are never merged by an agent.
- Missing data is never invented — it is reported as `Not Found`.
- Secrets are never read, logged or committed. Hooks in `.claude/hooks/` enforce part of this.
- Every component and test traces back to `docs/requirements.md`.

Where to read more:

- [`CLAUDE.md`](CLAUDE.md) — project memory and architecture of the agent system
- [`instructions/README.md`](instructions/README.md) — index of agent instructions, guardrails, signals, workflows and evaluation
- [`docs/requirements.md`](docs/requirements.md) — product requirements

> The hooks are PowerShell scripts, so the full pipeline tooling targets Windows.

---

## Status and known gaps

Implemented: account registration and login, flight search, hotel search, airport dropdowns, results with cards.

Not yet implemented or worth knowing:

- **Sorting and filtering controls (FR-5):** the API returns results cheapest first, but the UI has no sort or filter controls.
- **Booking, payment and My Trips** are deferred in the requirements.
- **In-memory data:** registered users are lost when the API restarts; flights and hotels are seed data.
- **Auth is not enforced:** login issues a token, but no endpoint requires one yet.
- **Stack mismatch:** `.claude/tech-stack.md` calls for a vanilla HTML/CSS/JS UI and ES modules, while the app uses React and CommonJS. This needs a decision in design review.
- **No linter** is configured, and there are no end-to-end tests yet.

See [`CHANGELOG.md`](CHANGELOG.md) for release notes.
