# Changelog

All notable changes are documented here ([Keep a Changelog](https://keepachangelog.com)).

## [Unreleased]

### Added
- Initial `.claude` project structure for the Agentic SDLC capstone.
- Travel Booking web app (Express API on :3001, React/Vite web on :5173): account registration and login (QWAC-1), flight search (QWAC-2), hotel search (QWAC-3), flight and hotel result cards (QWAC-4, QWAC-5), flight sort and filters (QWAC-6), hotel sort and filters (QWAC-7), and accessibility support (QWAC-8).
- Backend security and error-handling tests (`src/backend/tests/security.test.ts`) and frontend Auth, a11y and results tests.
- `src/frontend/src/components/Cards.test.tsx`: asserts every FR-4 field on flight and hotel cards.
- SDLC artifacts: requirements, Jira stories, architecture, design review, implementation plan, code review and verification report in `docs/`.

### Changed
- Frontend routing upgraded to `react-router-dom@^7.18.7` (fixes a vulnerable dependency).
- Results pages now share `useResultsQuery` to remove duplicated query logic.
- Flight and hotel search routes validate and reject malformed query parameters with HTTP 400.

### Fixed
- JWT secret no longer has a hard-coded production fallback; the dev key is used only when `NODE_ENV=development` (N-2).
- Hotel `checkin`/`checkout` dates are strictly validated as real YYYY-MM-DD dates (N-3).
- Added error middleware so malformed JSON, oversized bodies and unexpected errors return safe responses with no stack traces.
