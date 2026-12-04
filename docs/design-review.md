# Design Review: Travel Booking App

**Version:** 1.0.0  
**Reviewer:** design-reviewer  
**Traces to:** docs/architecture.md, docs/requirements.md

---

## Findings

| ID | Severity | Area | Finding | Recommendation |
|----|----------|------|---------|----------------|
| DRV-01 | Low | Security | JWT secret falls back to a hardcoded dev string if `JWT_SECRET` env var is absent | Acceptable for MVP; add startup guard that exits if `JWT_SECRET` unset in production |
| DRV-02 | Low | Data | In-memory user store (Map) resets on server restart | Acceptable for MVP; document clearly; Prisma/PostgreSQL upgrade path noted in architecture.md |
| DRV-03 | Low | Performance | Flight search is an O(n) scan of the seed array | Acceptable for 20-50 seed records; index by origin+destination if data grows |
| DRV-04 | Info | Accessibility | Tailwind defaults may not meet WCAG 2.1 AA colour contrast on some components | Verify with an a11y linter (axe-core) before demo; use `text-gray-900` on light backgrounds |
| DRV-05 | Info | Routing | Search params held in URL enables shareable result links — good UX decision | No action needed; already implemented via React Router `useSearchParams` |

---

## Decisions

| ID | Decision | Rationale |
|----|----------|-----------|
| AD-01 | Use in-memory data, not PostgreSQL, for MVP | Eliminates DB setup friction; seed data is realistic enough for demo |
| AD-02 | Vite dev-proxy for API calls | No CORS headers needed in dev; frontend and backend run on separate ports |
| AD-03 | Optional auth on search routes | Logged-out search is explicitly supported per PRD §3; auth required only for future booking |
| AD-04 | One-way flights only for MVP | Open question in PRD §10 resolved: round-trip deferred to avoid additional UI complexity |
| AD-05 | TanStack Query for data fetching | Handles loading/error states, deduplication, and background refresh without boilerplate |

---

## Architecture Approval

Architecture is approved for implementation. No blocking issues. DRV-01 and DRV-02 to be addressed in the next iteration before production deployment.
