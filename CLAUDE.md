# Claude Capstone Project: Agentic SDLC – Automated Documentation Sync

Project goal: build an Agentic SDLC pipeline where every lifecycle stage is driven by Claude
agents, skills, prompts, instructions and hooks. The product under development is
**Automated Documentation Sync**: a tool that reads a repository and generates/updates its
documentation, marking anything it cannot determine as `Not Found`.

Reference domain: **Travel Booking Platform** — see `docs/travel-booking-prd.pdf`.

---

## SDLC pipeline (one skill + one subagent per step)

| # | Step | Skill (slash command) | Subagent | Output artifact |
|---|------|-----------------------|----------|-----------------|
| 0 | Jira stories | `/create-stories` | `jira-story-writer` | `docs/jira-stories.md` + issues in Jira project `QWAC` |
| 1 | Requirements | `/requirements` | `requirements-analyst` | `docs/requirements.md` |
| 2 | Architecture | `/architecture` | `architect` | `docs/architecture.md` |
| 3 | Design review | `/design-review` | `design-reviewer` | `docs/design-review.md` (+ updates `architecture.md`) |
| 4 | Implementation plan | `/impl-plan` | `impl-planner` | `docs/impl-plan.md` |
| 5 | Implementation | `/implement` | `implementer` | code in `src/`, tests in `tests/` |
| 6 | Code review | `/code-review-checklist` | `code-reviewer` | `docs/code-review.md` |
| 7 | Verify | `/verify` | `verifier` | `docs/verification-report.md` |
| 8 | Pull request | `/create-pr` | `pr-author` | PR + `CHANGELOG.md` entry |

**Full pipeline:** `/orchestrate` — runs Step 0 and Steps 1-8 with routing, eval gates, and retries.

**Jira (Step 0):** the Atlassian MCP server (`/mcp` -> `atlassian`) is used only by
`jira-story-writer`, against project `QWAC` on `rohan-mukherjee.atlassian.net`. Stories are drafted
first and created in Jira only after explicit human approval. The human may skip Step 0.
Traceability chain: `QWAC-n` -> `S-n` -> `FR-n`/`NFR-n` -> component -> task `T-n` -> test -> PR.

Each subagent must first read its own instructions file,
`instructions/<agent-name>-agent-instructions.md` (index: `instructions/README.md`).

Run the steps in order (0 to 8). Do not start a step until the previous step's artifact exists and the
human has approved it.

---

## Working rules

- Human in the loop: ask clarifying questions (Step 1) and wait for answers; present plans and
  diffs for approval before implementing (Step 5). Never merge a PR.
- Do not write production code before `design-review.md` and `impl-plan.md` exist.
- Requirements are the source of truth: every component and test must trace back to
  `docs/requirements.md`, and each requirement to its Jira story key where one exists.
- Jira writes happen only in Step 0, only by `jira-story-writer`, only after human approval of
  `docs/jira-stories.md`. Existing Jira issues are never edited or deleted by agents.
- Commit each step's artifact separately with a clear message (e.g. `docs: add requirements`).
- Missing data is never invented: emit the literal string `Not Found`.
- Secrets (`.env`, keys, tokens, credentials) must never be read into output, logged, or committed.
  A hook enforces part of this; you enforce the rest.
- Keep functions small and self-explanatory; extract duplicated logic into shared helpers.
- Prefer minimal, reviewable changes. Tests accompany every behavior change.

---

## Extended Architecture

### Agent separation

| Layer | Agents | Responsibility |
|-------|--------|---------------|
| Routing | `orchestrator` | Sequential/parallel dispatch, approval gates, signal handling, retries |
| Domain | `jira-story-writer`, `requirements-analyst`, `architect`, `design-reviewer`, `impl-planner`, `implementer`, `code-reviewer`, `verifier`, `pr-author` | One step each; single responsibility |
| Quality | `eval-agent` | Post-step evaluation: accuracy, precision, recall, relevance, completeness |

### Communication protocol
All agent-to-agent calls use the `AgentMessage` envelope defined in
`instructions/schemas/agent-message.schema.json`. Required fields: `message_id`, `trace_id`,
`from_agent`, `to_agent`, `step`, `task_type`, `input`.

### Context budgets
Each agent has a max input token budget (see `instructions/agent-config.md §1`).
The orchestrator trims context to fit before dispatching — raw conversation history is
never passed to subagents (Rule R-09).

### Parallel execution (Step 5 only)
The impl-planner tags independent tasks with `parallel-group` labels. The orchestrator
dispatches one `implementer` per group concurrently. All other steps are sequential.
See `instructions/workflows.md WF-12` and `instructions/agent-config.md §7`.

### Signals & workflows
Named events (STEP_COMPLETE, STEP_FAILED, EVAL_BELOW_THRESHOLD, etc.) are emitted to
`docs/traces/pipeline.log`. The orchestrator reacts via workflows WF-01 through WF-13.
See `instructions/signals.md` and `instructions/workflows.md`.

### Pipeline state
`docs/pipeline-state.json` records per-step status (`pending`, `in_progress`, `awaiting_approval`,
`approved`, `failed`, `skipped`, `unverified`, `blocked`), retries, approval time and commit, so
sessions can resume without guessing from file presence. `blocked` = paused on an outside answer
(needs `-BlockedOn`). Independent user stories get their own pipeline with `-Story <KEY>`
(Steps 1-8, `docs/stories/<KEY>/pipeline-state.json`); `pipeline-state.ps1 stories` lists them.
State files are written only by `.claude/scripts/pipeline-state.ps1`, which enforces valid transitions
and step order (R-05). View them with `/pipeline-status`. Commit each with the step it describes.

In story mode the Step 1-4, 6, 7 documents also live in `docs/stories/<KEY>/`, and the shared
`docs/architecture.md` is a read-only baseline: see `instructions/story-scope.md` (R-16).

Each end-to-end execution can live in its own folder `docs/runs/run-NN/` (state, documents,
`stories/<KEY>/`, evals, traces). Create one with `/new-run` (`pipeline-state.ps1 new-run`) and select
it explicitly with `-Run run-NN` / `CLAUDE_RUN_ID`; with no run the legacy `docs/` layout is used
unchanged. `docs/runs/CURRENT` only names the newest run and never selects one.
See `instructions/run-scope.md` (R-17).

### Guardrails
Input/output validation, approval gates, least-privilege tool access, and secret redaction
rules are defined in `instructions/guardrails.md`. Hooks enforce the security rules.

### Deterministic rules
17 numbered rules (R-01 through R-17) in `instructions/rules.md` cover all invariants:
no invented data, no secrets, human approval, traceability chain, step order, etc.

### Evaluation
The `eval-agent` scores every artifact on 7 metrics before the pipeline advances.
Thresholds and rubrics: `instructions/evaluation-framework.md`.
Run at any time with `/eval [step]`.

### Observability
Structured log lines in `docs/traces/pipeline.log` and metrics in `docs/traces/metrics.jsonl`.
Log format, event types, and trace ID convention: `instructions/observability.md`.
Hooks: `trace-tool-use.ps1` (all tools), `validate-agent-output.ps1` (Write/Edit).

---

## Layout

> **Path convention:** artifact paths written as `docs/<name>` throughout the agent, skill and instruction files are
> the *legacy* form. In run mode (`CLAUDE_RUN_ID` / `-Run`) every one of them means `docs/runs/<run>/<name>`;
> take the real path from `pipeline-state.ps1 paths -Run <run>` (see `instructions/run-scope.md`, R-17).
> Current work lives in `docs/runs/run-01/`. Repo audits go in `docs/audits/<timestamp>_<slug>/`.

```
CLAUDE.md                        this file (project memory)
docs/travel-booking-prd.pdf      reference PRD for the travel booking domain
.claude/
  settings.json                  permissions + hooks (shared, committed)
  agents/                        subagents — one per SDLC step (0-8) + orchestrator + eval-agent
  skills/<name>/SKILL.md         slash-command workflows — one per step + orchestrate + eval
  hooks/
    block-secrets.ps1            PreToolUse: block secret file access
    scan-written-secrets.ps1     PostToolUse: scan written files for secrets
    check-step-artifacts.ps1     Stop: print SDLC progress summary
    trace-tool-use.ps1           PostToolUse: append trace line to pipeline.log  [NEW]
    validate-agent-output.ps1    PostToolUse: check required sections + R-14 gate [NEW]
    enforce-budget.ps1           PostToolUse: BUDGET_80 / BUDGET_EXCEEDED per agent (agent from hook input `agent_type`)
    validate-commit-message.ps1  PreToolUse (Bash): R-11 commit-message format
    run-scope.ps1                dot-sourced helper: trace folder of the active run (CLAUDE_RUN_ID)
  scripts/pipeline-state.ps1     pipeline state manager (sole writer of pipeline-state.json and each run's manifest.json)
  tech-stack.md                  technology constraints
docs/                            SDLC artifacts; per-run copies live in docs/runs/run-NN/ (state, manifest.json, documents, evals, traces)
  reference/                     shared guides (claude-folder-guide.md)
  audits/                        repo audit reports, one folder per audit
  traces/                        pipeline.log (+ test-results.json, git-ignored); metrics.jsonl planned
  evals/                         per-step eval reports (e.g. implementation-eval-report.md)
instructions/
  README.md                      agent instructions index
  <agent>-agent-instructions.md  per-agent instructions (one per subagent)
  agent-config.md                token budgets, retries, timeouts, circuit breaker [NEW]
  schemas/
    agent-message.schema.json    agent-to-agent communication protocol          [NEW]
  guardrails.md                  input/output validation, approval gates        [NEW]
  story-scope.md                 per-story paths + isolation (R-16)             [NEW]
  run-scope.md                   per-run folders docs/runs/run-NN/ (R-17)       [NEW]
  rules.md                       deterministic reusable rules (R-01–R-17)       [NEW]
  signals.md                     events/conditions/triggers                     [NEW]
  workflows.md                   WF-01–WF-13 routing + parallel execution       [NEW]
  evaluation-framework.md        eval metrics, rubrics, thresholds              [NEW]
  observability.md               tracing, logging, metrics spec                 [NEW]
inputs/                          user story source (Word/JIRA/Confluence export)
src/backend, src/frontend        implementation; their unit tests live in src/backend/tests and beside frontend sources
tests/                           pipeline-level tests + pass-rate gate (check-pass-rate.mjs)
```

---

## Commands

Run from the repo root (Node 18+; API on :3001, web on :5173 with `/api` proxied to the API):

- Install: `npm run install:all`
- Test: `npm test` (vitest in `src/backend` and `src/frontend`)
- Build: `npm run build`
- Lint: `npm run lint` (ESLint 9 flat config in `eslint.config.mjs`)
- Run: `npm run dev` (starts API + web together; open http://localhost:5173)
