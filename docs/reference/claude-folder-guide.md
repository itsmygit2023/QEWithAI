# `.claude/` Folder Guide (Detailed)

**Purpose:** explains what every item in `.claude/` is, why it exists, who triggers it, what it reads and writes, and how it connects to the rest of the Agentic SDLC pipeline.
**Audience:** anyone who needs to run, change or debug the pipeline.

---

## 1. The big picture

`.claude/` is the **control layer** of the project. It contains no product code (that lives in `src/`). Instead it answers four questions:

| Question | Answered by |
|---|---|
| **Who** does the work? | `agents/` |
| **How** does a human start a step? | `skills/` |
| **What is enforced automatically?** | `hooks/` + `settings.json` (permissions) |
| **Which technology do we build with?** | `tech-stack.md` |

```
.claude/
  settings.json          permissions + hook wiring (shared, committed)
  settings.local.json    per-machine overrides (enables the github + atlassian MCP servers)
  tech-stack.md          default technology decisions
  agents/                11 subagents (the workers)
  skills/                11 slash-command entry points
  hooks/                 6 PowerShell scripts run automatically by Claude Code
```

### End-to-end flow of one step

```
 human types /requirements            <- skills/
        |
        v
 skill delegates to requirements-analyst   <- agents/ (tools limited to its list)
        |  reads instructions/requirements-analyst-agent-instructions.md first
        v
 agent Writes docs/requirements.md
        |
        +--> PreToolUse  hook: block-secrets.ps1            <- hooks/
        +--> PostToolUse hook: scan-written-secrets.ps1
        +--> PostToolUse hook: validate-agent-output.ps1   (path + required sections + R-14)
        +--> PostToolUse hook: trace-tool-use.ps1          (log line in docs/traces/pipeline.log)
        +--> PostToolUse hook: enforce-budget.ps1         (BUDGET_80 / BUDGET_EXCEEDED)
        v
 eval-agent scores it -> human approves -> commit -> next step
        |
        v
 on failure: fix loop (max 2 rounds) -> else escalate to human
```

---

## 2. `agents/` — the subagents (the workers)

**What it is:** one Markdown file per subagent. Each file starts with YAML frontmatter and then a short prompt.

```yaml
---
name: architect
description: Step 2. Designs the high-level architecture ...
tools: Read, Glob, Grep, Write
model: opus
---
First read and follow `instructions/architect-agent-instructions.md`. ...
```

**Frontmatter fields**

| Field | Meaning |
|---|---|
| `name` | The identifier used to launch the agent. |
| `description` | When Claude should use it. This is how automatic delegation decides. |
| `tools` | **Allow-list of tools.** This is least-privilege security: an agent cannot use a tool that is not listed. |
| `model` | Which model runs it (`opus` for reasoning-heavy steps, `sonnet` for the rest). |

**The 11 agents**

| Agent | Step | Tools | Model | Notes |
|---|---|---|---|---|
| `jira-story-writer` | 0 | Read, Glob, Grep, Write, `mcp__atlassian__*` | sonnet | Only agent allowed to touch Jira. |
| `requirements-analyst` | 1 | Read, Glob, Grep, Write | sonnet | Cannot run commands. |
| `architect` | 2 | Read, Glob, Grep, Write | opus | Cannot run commands. |
| `design-reviewer` | 3 | Read, Glob, Grep, Write, Edit | opus | Edit lets it update `architecture.md`. |
| `impl-planner` | 4 | Read, Glob, Grep, Write | sonnet | Planning only, no code changes. |
| `implementer` | 5 | Read, Glob, Grep, Write, Edit, Bash | sonnet | Only agent that edits `src/` and runs builds. |
| `code-reviewer` | 6 | Read, Glob, Grep, Bash, Write | opus | Bash is for running audits and tests, not editing. |
| `verifier` | 7 | Read, Glob, Grep, Write, Edit, Bash | sonnet | Runs the test suite. |
| `pr-author` | 8 | Read, Glob, Grep, Edit, Write, Bash, GitHub create/list/read PR tools | sonnet | Has no merge tool, so it cannot merge. |
| `orchestrator` | all | Agent, Read, Glob, Grep, Bash, AskUserQuestion | opus | Dispatches the others and asks the human. It has no Write or Edit. |
| `eval-agent` | after each step | Read, Glob, Grep, Write | sonnet | Scores artifacts, never edits them. |

**Why the split matters:** the agent file is a *short, stable job description*; the long rules live in `instructions/<agent>-agent-instructions.md`, which the agent reads first. Changing an agent's behaviour usually means editing the instructions file, while changing its *powers* means editing the `tools:` line here.

---

## 3. `skills/` — slash commands (how a human starts a step)

**What it is:** one file per command. Frontmatter has `name`, `description`, optional `argument-hint`, and `disable-model-invocation: true` (the command runs only when the **human** types it; Claude will not trigger it on its own).

| Command | Step | What it does |
|---|---|---|
| `/create-stories` | 0 | Delegates to `jira-story-writer`. Drafts stories, waits for approval, then creates them in Jira project `QWAC`. |
| `/requirements` | 1 | Delegates to `requirements-analyst`. Asks clarifying questions, then writes `docs/requirements.md`. |
| `/architecture` | 2 | Delegates to `architect` to write `docs/architecture.md`. |
| `/design-review` | 3 | Delegates to `design-reviewer` for `docs/design-review.md` and updates architecture. |
| `/impl-plan` | 4 | Delegates to `impl-planner` for the task list `docs/impl-plan.md`. |
| `/implement [T3]` | 5 | Picks a task (or the next unblocked one). The implementer **proposes** a change and waits for human approval. Commits per task. |
| `/code-review-checklist` | 6 | Delegates to `code-reviewer` for `docs/code-review.md`. |
| `/verify` | 7 | Delegates to `verifier`, then runs the 80% pass-rate gate (`npm run test:gate`). |
| `/create-pr` | 8 | Delegates to `pr-author`: PR plus `CHANGELOG.md` entry. Never merges. |
| `/orchestrate [--from n]` | 0-8 | Runs the whole pipeline: pre-flight checks, a routing table, eval gates, approval gates, retries and a circuit breaker. |
| `/eval [step\|all]` | any | Runs `eval-agent` and prints a score table (accuracy, precision, recall, relevance, completeness). Thresholds: accuracy and precision 0.85, recall 0.80, relevance 3, completeness 0.85. |

**Skill vs agent:** a skill is the *procedure* ("do these numbered steps"); the agent is the *worker* that executes the heavy part. One skill normally maps to one agent.


---

## 4. `hooks/` — automatic enforcement

Hooks are scripts that Claude Code runs **by itself** when a tool event happens. Claude cannot skip them. They are wired in `settings.json`; each one receives the tool call as JSON on stdin.

**Exit-code protocol:** `0` = allow. `2` = block, and the stderr message is fed back to Claude so it can correct itself.

| Hook | Event and matcher | What it checks | Blocks? |
|---|---|---|---|
| `block-secrets.ps1` | **PreToolUse**: Read, Edit, Write, Bash | Looks at the file path or command for `.env`, `*.pem`, `*.key`, `*.pfx`, `*.p12`, `id_rsa`, `credentials.json`, `secrets/`. `.env.example` and `.env.sample` are allowed. | Yes (exit 2) before the tool runs. |
| `scan-written-secrets.ps1` | **PostToolUse**: Write, Edit | Scans the written file for AWS keys (`AKIA...`), GitHub tokens (`ghp_...`), `sk-...` API keys, private-key headers, and `api_key = "..."` style assignments. | Yes (exit 2). Tells Claude to read the value from the environment instead. |
| `validate-agent-output.ps1` | **PostToolUse**: Write, Edit | (1) **R-14:** blocks any write to `src/` unless `docs/design-review.md` and `docs/impl-plan.md` exist. (2) Path must be under `docs/`, `src/`, `tests/`, `instructions/`, `.claude/` or be `CHANGELOG.md`, `CLAUDE.md`, `.gitignore`. (3) Each known `docs/` artifact must contain its required section markers (for example, requirements need `## Overview`, `## Functional`, `FR-`, `NFR-`). (4) Warns if a new `src/` file has no matching test. | Yes for 1-3. Item 4 is a warning only. |
| `trace-tool-use.ps1` | **PostToolUse**: Read, Write, Edit, Glob, Grep, Bash, Agent | Appends one structured line per tool call to `docs/traces/pipeline.log` with timestamp, trace ID, agent, step and tool detail. Bash commands are redacted for secrets and truncated to 200 characters. The log rotates above 1 MB. | Never. |
| `enforce-budget.ps1` | **PostToolUse**: Read, Write, Edit, Glob, Grep, Bash, Agent | Estimates tokens used per agent (characters ÷ 4) against the budgets in `instructions/agent-config.md §1`. Warns at 80% (`BUDGET_80`) and halts at 100% (`BUDGET_EXCEEDED`). Does nothing unless `CLAUDE_AGENT_NAME` is set. | Yes (exit 2) when the budget is exceeded. |
| `check-step-artifacts.ps1` | **Stop** (when Claude finishes a turn) | Prints a checklist of which step artifacts exist in `docs/` (`[x]` / `[ ]`). | Never. |

**Environment variables the trace and budget hooks read:** `CLAUDE_TRACE_ID`, `CLAUDE_AGENT_NAME`, `CLAUDE_STEP`. If they are unset it logs `unknown-trace`, `unknown-agent` and step `0`.

**Why two secret hooks:** one stops secrets being *read* (before the call), the other stops secrets being *written* into files (after the call). Together they enforce rule R-04.

---

## 5. `settings.json` and `settings.local.json`

### `settings.json` (shared, committed)

**Permissions**
- **Allowed without prompting:** Read, Glob, Grep; Edit/Write under `docs/`, `src/`, `tests/`, `instructions/`; `git status`, `diff`, `log`, `add`, `commit`, `checkout -b`.
- **Denied always:** reading `.env`, `.env.*`, `*.pem`, `*.key`, `secrets/`; `git push --force`; `git merge`; `gh pr merge`; the GitHub merge tool; the Jira edit, transition and destructive tools; `rm -rf`.

This is the technical backing for the project rules "never merge a PR" and "existing Jira issues are never edited or deleted". Agents cannot do it even if told to.

**Hooks:** the `hooks` block maps the events above to the scripts, run as `powershell -NoProfile -ExecutionPolicy Bypass -File .claude/hooks/<name>.ps1`.

### `settings.local.json` (personal)

Per-machine overrides, loaded on top of `settings.json`. In this repo it only enables two MCP servers: `github` and `atlassian`. It carries no secrets, but is still intended for one machine rather than for sharing.

---

## 6. `tech-stack.md` — implementation defaults

Marked as the single source of truth for technology choices. Key points: strict TypeScript on Node.js (no `any`, ES modules), REST with JSON contracts and correct status codes, a plain HTML/CSS/vanilla-JS UI with no heavy frameworks unless instructed (§2a records the approved React/Vite exception), Excel persistence only when in scope (append-only with timestamps), and mandatory unit, integration and E2E tests.

---

## 7. How `.claude/` relates to the other folders

| Folder | Relationship |
|---|---|
| `instructions/` | Long-form instructions per agent, plus shared cross-cutting files. `.claude/agents/*` point to these. |
| `docs/` | Output of each step (requirements, architecture, reviews, reports). Agents write here; the next step reads it. |
| `docs/traces/` | `pipeline.log`, written by `trace-tool-use.ps1` and `enforce-budget.ps1`. Git-ignored. |
| `src/`, `tests/` | The product and its tests. Protected by R-05 and the validate hook. |
| `CLAUDE.md` | Top-level project memory. It wins any conflict with files in `.claude/`. |

---

## 8. Open issues found while documenting

1. ~~**Missing hook.**~~ `enforce-budget.ps1` added and registered. It is inactive until the orchestrator sets `CLAUDE_AGENT_NAME`.
2. ~~**Skills layout.**~~ Fixed: skills are back at `skills/<name>/SKILL.md`.
3. ~~**Duplicated definitions.**~~ Resolved: the duplicate `.claude/` definitions were removed.
4. ~~**Stack mismatch.**~~ Resolved: React/Vite/Tailwind and CommonJS backend output are recorded in `tech-stack.md` §2a as approved exceptions.
5. ~~**Rule numbering.**~~ Resolved: the hook's R-07 warning matches the shared rules.
