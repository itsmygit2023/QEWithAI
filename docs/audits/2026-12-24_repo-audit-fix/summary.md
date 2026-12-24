# Repo audit: Round 2/3 before/after

Run: `2026-12-24_repo-audit-fix` (now in `docs/audits/`) (follows `2026-12-24_102319_repo-audit`). Layout decision: **Option A** (keep `docs/runs/run-NN/`, add a manifest).
Nothing is committed yet; all changes are in the working tree.

## Findings: before → after

| ID | Sev | Status | What changed |
|----|-----|--------|--------------|
| F-01 | Critical | **Fixed** (file) / **you:** confirm revocation | `config` deleted (not archived); `/config` rule removed from `.gitignore`. Working-tree scan for GitHub-token patterns: 0 hits. |
| F-02 | High | **Open, you run it** | Backup ref still in `.git`; commands below. |
| F-03 | High | **Fixed differently** | The legacy `docs/<name>` paths are intentional (run mode remaps them via `instructions/run-scope.md`; tests assert the legacy mode), so a mass rewrite would break that design. Added an explicit path convention to `CLAUDE.md` and `docs/README.md`. Offer: full rewrite on request. |
| F-04 | High | **Fixed** | Removed `Write/Edit(.claude/**)` and `Bash(git push:*)` from allow; added deny for `.claude/settings.json` and `.claude/hooks/**` edits. Agents can still edit agents/skills only after a prompt. |
| F-05 | High | **Partly fixed** | Added `Read(config)` and `Read(.claude/settings.local.json)` to deny. A content-based token scan across the tree is not added. |
| F-06 | Medium | **Fixed** | Docs confirm `matcher` is a tool-name filter; `Bash(git commit:*)` was read as a regex. Matcher is now `Bash`; the script already filters on `git commit`. Tested the script: bad message → exit 2. |
| F-07 | Medium | **Fixed** | `enforce-budget.ps1` now uses the hook input's `agent_type` (documented for subagent tool calls), falling back to `CLAUDE_AGENT_NAME`. Not exercised live inside a subagent: UNVERIFIED. |
| F-08 | Medium | **Fixed** | `pipeline-state.ps1` writes `docs/runs/<run>/manifest.json` (run id, trace id, status, agents/skills used, steps) on every save; new `manifest -Run` command; test added. `run-01/manifest.json` generated (its `created_at` equals the last state update, since it was created retroactively). |
| F-09 | Medium | **Fixed** | `npm run test:pipeline` added; `test:gate` now also requires the root tests to pass. 5 files, 50 tests, all passing. |
| F-10 | Medium | **Fixed** | PR text now says 373 tests (257 + 116); gate comment updated. |
| F-11 | Medium | **Fixed** | `requirements.docx` → `inputs/`; `pr-description.md` → `docs/runs/run-01/pull-request.md`; `claude-folder-guide.md` → `docs/reference/`; `gap-analysis.html` deleted (you said not needed; still in git history). |
| F-12 | Medium | **Fixed** | Layouts in `CLAUDE.md`, `README.md`, `docs/README.md` updated. |
| F-13 | Low | **Fixed** | Empty `.codemie/` removed. |
| F-14 | Low | Partly | `/config` rule removed; `.env.example` and `LICENSE` not added. |
| F-15 | Low | **Fixed** | `new-run` gets `disable-model-invocation: true`; both skill descriptions now say when to use them. |
| F-16, F-17, F-18 | Low | Unchanged | Accepted; see Round 1. |

Other: audits moved from root `runs/` to `docs/audits/`. `validate-agent-output.ps1` still lists `runs/` as allowed; remove it by hand (hook edits are denied to the agent).

## Checks after the changes
- `npm run lint`: clean.
- `npm test`: backend 257/257, frontend 116/116.
- `npm run test:pipeline`: 5 files, 50/50 (was 49; +1 manifest test).
- All `.ps1` edited files parse; `settings.json` is valid JSON; no references left to the moved files.

## Remaining
- **You:** revoke the token if not done; run the commands for F-02.
- Not applied: mass path rewrite (F-03), content-based token scan (F-05), `.env.example`/`LICENSE` (F-14).
- No Critical findings remain after F-02; no High finding is open except F-02.

## F-02 commands (run in your own terminal, repo root)
```
git update-ref -d refs/original/refs/heads/rewrite
git reflog expire --expire=now --all
git gc --prune=now --aggressive
git log --all -S"ghp_" --oneline     # should list no commit that added a real token
```
