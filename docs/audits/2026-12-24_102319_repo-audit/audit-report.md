# Repository Audit — Claude Capstone (Agentic SDLC)

- **Run ID:** `2026-12-24_102319_repo-audit` (Round 1: audit only)
- **Repo:** `ClaudeCodeCapstoneProject`, branch `master` @ `06eb121`
- **Method:** file inventory, SHA-256 duplicate scan, frontmatter/syntax/link scans, secret and local-path greps, `npm run lint`, `npm test`. No repo file was changed apart from this report.
- **Official Claude Code docs: not consulted in this session.** Findings that depend on current hook/skill/agent semantics are marked UNVERIFIED.
- **Secrets:** no secret values appear in this report (file and line only).

---

## 1. Scorecard

| Check | Verdict | One-line reason |
|-------|---------|-----------------|
| A. Structure / stage mapping | **PARTIAL** | 9 stages + orchestrator + eval map cleanly to agent/skill/artifact/gate. The 12 artifact paths the agents are told to use (`docs/requirements.md`, ...) no longer exist; real outputs are in `docs/runs/run-01/`. Several orphan files in `docs/`. |
| B. Naming and management | **PARTIAL** | Names, frontmatter and settings wiring are consistent and all hooks parse. Hook matcher for the commit check is probably dead (UNVERIFIED). `enforce-budget` is inert. Docs are stale. |
| C. Duplicates | **PASS** | 0 identical files across 223 hashed files, 0 empty files. Only minor content overlap (README / CLAUDE.md / folder guide repeat the layout). |
| D. Run isolation | **FAIL** (vs. your spec) / PARTIAL (vs. repo's own design) | Runs are `docs/runs/run-NN/`, not `runs/<timestamp>_<slug>/`. No manifest file. Default mode with no `CLAUDE_RUN_ID` writes to legacy shared `docs/`, and nothing sets the id. |
| E. Health | **FAIL** | A plaintext GitHub token sits in `./config` on disk and in a local backup ref. Tests (373) and lint pass; syntax is clean; no tracked secrets or hardcoded local paths. |

**Overall readiness: NOT READY.** Blocked by 1 Critical and 4 High findings. The app code is healthy (lint clean, 257 backend + 116 frontend tests pass). The blockers are the token and the pipeline's path and run-scope configuration.

---

## 2. Findings

Severity counts: Critical 1, High 4, Medium 6, Low 6.

| ID | Severity | Path | Problem | Evidence | Fix |
|----|----------|------|---------|----------|-----|
| F-01 | **Critical** | `config` (repo root) | Plaintext GitHub personal access token (`ghp_` format) in an untracked file named `config`. It is hidden only by `.gitignore` line 12 (`/config`), not removed. | File is 40 bytes, one line, starts with `ghp_`. `git check-ignore -v config` → `.gitignore:12:/config`. The value was also printed into this audit session's tool output before I could redact it, so treat it as exposed. | **Revoke the token on GitHub now.** Then delete the file (do not archive secrets in `_archive/`). Use the env var `GITHUB_PERSONAL_ACCESS_TOKEN` that `.mcp.json` already expects. |
| F-02 | **High** | `.git` (`refs/original/refs/heads/rewrite`) | A leftover `filter-branch` backup ref still holds commit `57b5ecc` ("files added") that added `config` with a token-shaped value. | `git for-each-ref --contains 57b5ecc` → `refs/original/refs/heads/rewrite`. Not an ancestor of `HEAD`. Not reachable from `origin/master` or `origin/docs/QWAC-1-8-travel-booking-changelog`. `git ls-remote --heads origin` shows only those two branches. | After revoking (F-01), remove the backup ref and run `git reflog expire` + `git gc --prune=now`. Those commands are on your deny list (`git clean`, `rm -rf`, ...), so you run them. Whether any other remote or fork received the commit: UNVERIFIED. |
| F-03 | **High** | `.claude/agents/*.md` (11), `.claude/skills/*/SKILL.md`, `instructions/*.md`, `CLAUDE.md`, `README.md`, hooks | Every agent/skill/instruction tells the agent to read or write `docs/requirements.md`, `docs/architecture.md`, `docs/design-review.md`, `docs/impl-plan.md`, `docs/jira-stories.md`, `docs/code-review.md`, `docs/verification-report.md`, `docs/pipeline-state.json`, `docs/evals/pipeline-eval-summary.md`. None of these exist. The actual artifacts live in `docs/runs/run-01/`. | Link scan: 12 distinct dead paths, 100+ occurrences (top files: `instructions/orchestrator-agent-instructions.md` 22, `orchestrate/SKILL.md` 18, `CLAUDE.md` 12, `README.md` 11, `workflows.md` 11). Memory note `run-folder-migration-plan` says migration is deferred until Step 5 approval. | Decide the run layout (Q1/Q2), then make paths run-relative (`<run>/requirements.md`) in one pass. See §4. |
| F-04 | **High** | `.claude/settings.json` (`permissions.allow`) | `Write(.claude/**)` and `Edit(.claude/**)` are allowed. Agents can rewrite hooks, settings, deny rules and other agents. `Bash(node:*)`, `Bash(npx:*)` allow arbitrary code, and `Bash(git push:*)` is allowed (only `--force` is denied). The guardrails can disable themselves. | `settings.json` allow list contains `"Write(.claude/**)"`, `"Edit(.claude/**)"`, `"Bash(git push:*)"`, `"Bash(node:*)"`. | Remove `Write/Edit(.claude/**)` from allow (make them ask). Keep `.claude/settings.json` and `.claude/hooks/**` edits human-approved. Consider moving `git push` to ask. |
| F-05 | **High** | `.claude/settings.json`, `.claude/hooks/block-secrets.ps1`, deny list | Secret protection is pattern-based on names (`.env*`, `*.pem`, `*.key`, `secrets/`). A token in a file called `config` is not caught, which is how F-01 survived. `Read(.claude/settings.local.json)` is not denied either. | `block-secrets.ps1` `$pattern = '(^|[\\/\s"''])(\.env(\.[\w-]+)?\|[\w.-]*\.(pem\|key\|pfx\|p12)\|id_rsa\|credentials\.json\|secrets?[\\/])'`. No `config` or token-content rule. `scan-written-secrets.ps1` only scans files written by tools. | Add a content scan for `gh[pousr]_`/`AKIA`/private-key headers across the working tree (pre-commit or Stop hook). Add `Read(config)` and `Read(.claude/settings.local.json)` to deny. |
| F-06 | Medium | `.claude/settings.json` (PreToolUse #1) | Commit-message hook uses `"matcher": "Bash(git commit:*)"`. That is permission-rule syntax; hook matchers are normally tool-name patterns, so this hook probably never fires. UNVERIFIED (docs not consulted; behaviour not tested). | `validate-commit-message.ps1` already filters on `git\s+commit` itself, so matcher `Bash` would suffice. | Change the matcher to `Bash`, then test with a bad message. |
| F-07 | Medium | `.claude/hooks/enforce-budget.ps1` | Hook is registered but inert: it needs `CLAUDE_AGENT_NAME`, which nothing sets. | `git grep` for assignments of `CLAUDE_AGENT_NAME` / `CLAUDE_RUN_ID` in `.claude`, `.mcp.json`, `package.json` finds none. `CLAUDE.md` Layout admits "(needs CLAUDE_AGENT_NAME)". | Set them via the `env` block of `settings.json` or have the orchestrator export them per dispatch. Otherwise remove the hook and the claim of budget enforcement. |
| F-08 | Medium | `.claude/scripts/pipeline-state.ps1`, `docs/runs/**` | Run isolation does not match your spec: id format `run-NN` (not `<timestamp>_<slug>`); no `manifest.json` (`git grep -i manifest` → 0 hits outside this report); run location is `docs/runs/`, not `runs/`. Isolation depends on an opt-in env var or `-Run` flag; no run → shared legacy `docs/` (overwrites). `new-run` does pick the next free number, so it never overwrites an existing run. | `pipeline-state.ps1` lines 75–88: `$DocsBase = if ($Run) {...} else { 'docs' }`. `docs/runs/CURRENT` is informational only. Only 1 run exists (`run-01`). | Add a manifest (run id, status, agents/skills used, start/end) written by `new-run` and updated by `set`. Make `-Run` mandatory once runs exist, or default to `CURRENT`. See Q1. |
| F-09 | Medium | `tests/*.test.ts` (5 files), `tests/vitest.config.mjs` | Root pipeline tests are not wired into any script: `npm test` runs only backend and frontend; `test:gate` runs only those two. They enforce the R-16/R-17 rules. I did not run them (they may write state), so their status is UNVERIFIED. | `package.json` `test` = backend + frontend; `tests/check-pass-rate.mjs` runs `src/backend` and `src/frontend` only. No reference to `tests/vitest.config.mjs` in `package.json`, README or `.claude`. | Add `"test:pipeline": "vitest run --config tests/vitest.config.mjs"` and call it from `test:gate`. |
| F-10 | Medium | `docs/pr-description.md`, `tests/check-pass-rate.mjs`, `docs/README.md` | Stale content. PR text says "245 tests"; real current count is 373 (257 + 116). Gate comment says "245+". `docs/README.md` describes only the legacy flat layout. | `docs/pr-description.md:43` "Total: 19 files, 245 tests"; `npm test` output: 17 files / 257 tests and 18 files / 116 tests. | Regenerate the PR description from the latest verification report; update the comment and `docs/README.md`. |
| F-11 | Medium | `docs/requirements.docx`, `docs/pr-description.md`, `docs/gap-analysis.html`, `docs/claude-folder-guide.md` | Misplaced / orphan items in `docs/`. The `.docx` is a Step-1 *input* (belongs with `inputs/`). `pr-description.md` is a Step-8 output (belongs in the run). `gap-analysis.html` (46 KB) has zero references anywhere. `claude-folder-guide.md` is referenced only from `README.md`. | `git grep -l` for `gap-analysis`, `requirements.docx`, `pr-description` → no referencing file. | Move per §4 (none of them is referenced by path, so only `README.md` needs a link fix). |
| F-12 | Medium | `README.md`, `CLAUDE.md` | Layout docs omit existing items: `.claude/hooks/validate-commit-message.ps1`, `.claude/skills/reset-pipeline`, `docs/claude-folder-guide.md`, `docs/gap-analysis.html`. CLAUDE.md says the metrics file is "planned" while hooks reference it. | `CLAUDE.md` Layout block lists 7 hooks, not 8. | Update both layouts after the restructure. |
| F-13 | Low | `.codemie/` | Empty untracked directory (created 2026-12-04). It's a stray from a CodeMie tool. | `ls -laR .codemie` → no entries. Git cannot track empty dirs. | Delete it, or add it to `.gitignore` if the tool recreates it. |
| F-14 | Low | `.gitignore` | `.gitignore` lists `!.env.example` but no `.env.example` exists. No `LICENSE`, `.editorconfig` or `.gitattributes`. `/config` rule masks a secret instead of preventing one. | `ls -A` at root. | Add `.env.example` (even if empty of values) or drop the rule. Remove `/config` rule once F-01 is closed. |
| F-15 | Low | `.claude/skills/new-run/SKILL.md`, `pipeline-status/SKILL.md` | Skill descriptions state what the skill does but not when to use it. `new-run` creates folders but lacks `disable-model-invocation: true` (all other state-changing skills have it). | Frontmatter scan: 12 of 14 skills set `disable-model-invocation: true`; `new-run` and `pipeline-status` do not. | Add the flag to `new-run`; add a "Use when ..." sentence to descriptions. |
| F-16 | Low | `.claude/agents/orchestrator.md`, `pr-author.md`, `verifier.md`, `implementer.md`, `code-reviewer.md` | Unscoped `Bash` is in the agents' tool lists. Least privilege then rests entirely on `settings.json` allow/deny (see F-04). | Frontmatter `tools:` lines. | Acceptable if F-04 is fixed; otherwise narrow with `Bash(...)` patterns in agent tool lists. |
| F-17 | Low | `instructions/` vs `.claude/agents/` | Each agent has two near-parallel files (`.claude/agents/<x>.md` and `instructions/<x>-agent-instructions.md`). By design (agents are told to read their instructions file). Drift risk only. | File pairs exist for all 11 agents. | None required. Optionally add a test that both exist for each agent. |
| F-18 | Low | `.claude/settings.local.json` | Ignored local file, 67 bytes, enables MCP servers `github` and `atlassian`. No secret. Fine, noted for completeness. | Content inspected (values not printed). | None. |

Verified negatives (checked, nothing found): tracked files with a real-token pattern: 0; hardcoded local paths in tracked files: 0; `node_modules`/`dist`/`build` tracked: 0 (22 `dist` files exist on disk, ignored); TODO/FIXME/placeholder strings (outside run docs): 0; PowerShell parse errors: 0 of 9 scripts; broken links outside the F-03 set: 0 (only a regex fragment in `validate-commit-message.ps1:17` flagged by my scanner, a false positive).

---

## 3. Current tree vs proposed tree

Current (tracked + notable untracked; `src/` collapsed):

```
.
├── .claude/
│   ├── agents/            11 agents
│   ├── hooks/             8 .ps1
│   ├── scripts/pipeline-state.ps1
│   ├── skills/            14 skills (SKILL.md each)
│   ├── settings.json
│   ├── settings.local.json   (ignored)
│   └── tech-stack.md
├── .codemie/              EMPTY, untracked
├── .gitignore
├── .mcp.json
├── CHANGELOG.md  CLAUDE.md  README.md
├── config                 SECRET, untracked   <-- F-01
├── docs/
│   ├── README.md  pr-description.md  claude-folder-guide.md
│   ├── gap-analysis.html  requirements.docx  travel-booking-prd.pdf
│   ├── runs/CURRENT
│   ├── runs/run-01/       artifacts, evals/, pipeline-state.json, traces/ (log ignored)
│   └── traces/            ignored legacy logs
├── eslint.config.mjs  package.json  package-lock.json
├── inputs/                README.md, project-summary.md
├── instructions/          22 files (agent instrs, rules, schemas/)
├── src/backend  src/frontend    (92 tracked + 22 ignored dist files)
└── tests/                 5 test files + gate + config
```

Proposed (changes only; `.claude/`, `instructions/`, `CLAUDE.md`, `.mcp.json` stay where Claude discovers them):

```
.
├── .claude/                      unchanged location; settings.json tightened (F-04..F-06)
├── (config)                      DELETED, token revoked
├── (.codemie/)                   removed
├── docs/
│   ├── README.md                 rewritten for the run layout
│   ├── reference/                NEW: shared / maintenance docs
│   │   ├── claude-folder-guide.md
│   │   └── gap-analysis.html
│   ├── travel-booking-prd.pdf    STAYS (15 files reference this exact path)
│   └── runs/run-01/
│       ├── pull-request.md       <- docs/pr-description.md
│       └── manifest.json         NEW
├── inputs/
│   └── requirements.docx         <- docs/requirements.docx
├── runs/                         audit and other non-pipeline runs, if you choose Option B in Q1
│   └── 2026-12-24_102319_repo-audit/audit-report.md
└── tests/                        + test:pipeline script wired in package.json
```

---

## 4. Rename / move / merge / remove plan

Nothing here is applied. Each row lists every reference that must change.

| # | Action | From → To | References to update |
|---|--------|-----------|----------------------|
| P-1 | Remove | `config` → delete (no archive) | `.gitignore` line 12 (`/config`). Revoke token first. |
| P-2 | Remove | `.git/refs/original/refs/heads/rewrite` (you run it) | None. |
| P-3 | Remove | `.codemie/` → `_archive/` is pointless for an empty dir; delete | None (0 references). |
| P-4 | Move | `docs/requirements.docx` → `inputs/requirements.docx` | None found by path. Update `inputs/README.md` to list it. |
| P-5 | Move | `docs/pr-description.md` → `docs/runs/run-01/pull-request.md` | None found by path. Regenerate content (F-10). Check `pr-author` instructions for the expected output name before moving (not verified). |
| P-6 | Move | `docs/gap-analysis.html`, `docs/claude-folder-guide.md` → `docs/reference/` | `README.md` (link to `claude-folder-guide`). `docs/gap-analysis.html` has 5 internal legacy-path mentions (content, not links). |
| P-7 | Keep | `docs/travel-booking-prd.pdf` stays | Referenced by 15 files (CLAUDE.md, 3 skills/agents, 9 instructions, schema, `inputs/project-summary.md`, `run-01/requirements.md`). Moving it would break all of them. |
| P-8 | Edit | Run-relative artifact paths (F-03) | Replace `docs/<artifact>` with `<run>/<artifact>` in: 11 `.claude/agents/*.md`, 9 `.claude/skills/*/SKILL.md`, 17 `instructions/*.md`, `CLAUDE.md`, `README.md`, `inputs/project-summary.md`, `.claude/tech-stack.md`, hooks `validate-agent-output.ps1` and `check-step-artifacts.ps1`, `pipeline-state.ps1`, tests `pipeline-state.test.ts`, `story-isolation.test.ts`, `run-scope-*.test.ts`. Run the 5 root tests after. |
| P-9 | Edit | `.claude/settings.json` | Remove `Write/Edit(.claude/**)` from allow; fix commit-hook matcher; add `env` for `CLAUDE_RUN_ID`/`CLAUDE_AGENT_NAME` if you keep those hooks; add `Read(config)` deny. |
| P-10 | Edit | `package.json` | Add `test:pipeline`; call it from `test:gate`. Update `tests/check-pass-rate.mjs` header comment. |
| P-11 | Edit | `README.md`, `CLAUDE.md`, `docs/README.md` | Fix layout lists (F-12), test counts, new `docs/reference/` and `inputs/requirements.docx` locations. |
| P-12 | Conditional | `docs/runs/` → `runs/<timestamp>_<slug>/` (Q1) | `pipeline-state.ps1` (`$RunsDir`, id regex `^run-[0-9]{2,}$`, `Get-NextRunId`), `.claude/hooks/run-scope.ps1`, `check-step-artifacts.ps1`, `validate-agent-output.ps1`, `.gitignore` (`docs/runs/*/traces/...` lines), `instructions/run-scope.md`, `new-run` + `orchestrate` + `pipeline-status` skills, `CLAUDE.md`, and tests `run-scope-docs`, `run-scope-hooks`, `pipeline-state`, `story-isolation`. This is the largest change; do it only if you want the exact spec format. |

Round 2 safety: back up first, move anything removed (except the secret) to `_archive/`, update the references above, re-run `npm run lint`, `npm test` and the root tests.

---

## 5. Coverage

**223 files on disk** (excluding `.git/` and `node_modules/`), plus this report = 224 after save.

| Group | Files | Tracked | Inspection |
|-------|------:|--------:|------------|
| `.claude/` agents 11, skills 14, hooks 8, script 1, `settings.json`, `tech-stack.md` | 36 | 36 | Frontmatter of all 25 agents/skills; all 9 PowerShell files syntax-parsed; `settings.json`, `block-secrets`, `run-scope`, `validate-commit-message`, `check-step-artifacts` (first 40 lines) read in full. Other hooks and `pipeline-state.ps1` read by targeted grep only. |
| `instructions/` | 22 | 22 | Hashed, link-scanned, grepped. Not read line by line. |
| `docs/` top level (PRD pdf, docx, html, 3 md) | 6 | 6 | Hashed. `claude-folder-guide.md`, `pr-description.md`, `docs/README.md` partly read. PDF, DOCX and HTML bodies not parsed (binary / 46 KB html: grep only). |
| `docs/runs/` (`CURRENT`, `run-01/` 22 files) | 23 | 23 | Hashed, link-scanned. `pipeline-state.json` head and the run log read. The run's eval/review documents not read in full. |
| `src/` source, tests, configs | 92 | 92 | Hashed, grepped for secrets/local paths. Quality judged via `npm run lint` (clean) and `npm test` (373/373). Not read line by line. |
| `tests/` | 7 | 7 | `vitest.config.mjs` and `check-pass-rate.mjs` (head) read. The 5 test files not executed or read (F-09). |
| `inputs/` | 2 | 2 | `README.md` read; `project-summary.md` link-scanned. |
| Root: `README.md`, `CLAUDE.md`, `CHANGELOG.md`, `package.json`, `package-lock.json`, `eslint.config.mjs`, `.gitignore`, `.mcp.json` | 8 | 8 | `package.json`, `eslint.config.mjs`, `.gitignore`, `.mcp.json` full. README first 120 lines. `CLAUDE.md` provided in context. `package-lock.json` hashed and secret-grepped only. |
| Untracked, ignored | 27 | 0 | `config` (F-01, value not reproduced), `.claude/settings.local.json` (read, no secret), `docs/traces/` 2 files (not read; `pipeline.log` is 414 KB), `docs/runs/run-01/traces/pipeline.log` (head read), `dist/` 22 files (hash only, correctly ignored). |
| **Total** | **223** | **196** | |

Skipped on purpose: `.git/` internals (queried through git commands only), `node_modules/` in 3 locations (not tracked, correctly ignored), contents of `dist/`.
Empty directory noted: `.codemie/` (0 files, not counted).

---

## 6. Questions for you

1. **Run folder format.** Your spec says `runs/<timestamp>_<slug>/` at the repo root with a manifest. The repo uses `docs/runs/run-NN/` and a large amount of code and docs depends on that. Which do you want?
   - A: keep `docs/runs/run-NN/` and add a `manifest.json` (small change);
   - B: migrate everything to `runs/<timestamp>_<slug>/` (P-12, large change);
   - C: keep `docs/runs/` for the pipeline and use root `runs/` only for audits like this one.
2. **When to migrate paths (F-03).** Your memory note says the legacy `docs/` → `docs/runs/run-01` migration waits until Step 5 is approved. Step 7 is approved now. Should I fix all the artifact paths in Round 2?
3. **Token (F-01/F-02).** Have you revoked it? I can't do that. Do you want me to prepare the git commands for removing the backup ref for you to run?
4. **`.claude/**` write access (F-04).** Should agents be able to edit `.claude/` at all, or only a human?
5. **Budget/trace hooks (F-07).** Keep and wire `CLAUDE_AGENT_NAME`/`CLAUDE_RUN_ID`, or remove `enforce-budget.ps1`?
6. **Orphans (F-11).** Is `gap-analysis.html` still needed? OK to move it and `claude-folder-guide.md` to `docs/reference/`?
7. **Docs check.** Should I check the current Claude Code docs for the hook matcher question (F-06) before changing it?

**Which fixes should I apply in Round 2?** Reply with finding IDs (for example `F-03, F-04, F-06, F-09, F-10, F-11, F-13`) and your answers to Q1–Q2.
