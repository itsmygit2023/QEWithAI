# Claude Capstone Project: Agentic SDLC – Automated Documentation Sync

Project goal: build an Agentic SDLC pipeline where every lifecycle stage is driven by Claude
agents, skills, prompts, instructions and hooks. The product under development is
**Automated Documentation Sync**: a tool that reads a repository and generates/updates its
documentation, marking anything it cannot determine as `Not Found`.

## SDLC pipeline (one skill + one subagent per step)

| # | Step | Skill (slash command) | Subagent | Output artifact |
|---|------|-----------------------|----------|-----------------|
| 1 | Requirements | `/requirements` | `requirements-analyst` | `docs/requirements.md` |
| 2 | Architecture | `/architecture` | `architect` | `docs/architecture.md` |
| 3 | Design review | `/design-review` | `design-reviewer` | `docs/design-review.md` (+ updates `architecture.md`) |
| 4 | Implementation plan | `/impl-plan` | `impl-planner` | `docs/impl-plan.md` |
| 5 | Implementation | `/implement` | `implementer` | code in `src/`, tests in `tests/` |
| 6 | Code review | `/code-review-checklist` | `code-reviewer` | `docs/code-review.md` |
| 7 | Verify | `/verify` | `verifier` | `docs/verification-report.md` |
| 8 | Pull request | `/create-pr` | `pr-author` | PR + `CHANGELOG.md` entry |

Each subagent must first read its own instructions file,
`instructions/<agent-name>-agent-instructions.md` (index: `instructions/README.md`).

Run the steps in order. Do not start a step until the previous step's artifact exists and the
human has approved it.

## Working rules

- Human in the loop: ask clarifying questions (Step 1) and wait for answers; present plans and
  diffs for approval before implementing (Step 5). Never merge a PR.
- Do not write production code before `design-review.md` and `impl-plan.md` exist.
- Requirements are the source of truth: every component and test must trace back to
  `docs/requirements.md`.
- Commit each step's artifact separately with a clear message (e.g. `docs: add requirements`).
- Missing data is never invented: emit the literal string `Not Found`.
- Secrets (`.env`, keys, tokens, credentials) must never be read into output, logged, or committed.
  A hook enforces part of this; you enforce the rest.
- Keep functions small and self-explanatory; extract duplicated logic into shared helpers.
- Prefer minimal, reviewable changes. Tests accompany every behavior change.

## Layout

```
CLAUDE.md                  this file (project memory)
.claude/
  settings.json            permissions + hooks (shared, committed)
  agents/                  subagents, one per SDLC step
  skills/                  slash-command workflows, one per SDLC step
  hooks/                   PowerShell hook scripts
docs/                      SDLC artifacts (requirements, architecture, ...)
instructions/              project-wide instruction docs for agents and skills
inputs/                    user story source (Word/JIRA/Confluence export)
src/                       implementation
tests/                     unit + integration tests
```

## Commands

Fill in once the tech stack is chosen in `docs/architecture.md`:

- Install: `Not Found`
- Test: `Not Found`
- Lint: `Not Found`
- Run: `Not Found`
