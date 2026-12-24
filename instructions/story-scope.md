# Story scope: running independent user stories in parallel

Cross-cutting spec (rule R-16). Applies to every agent when the brief names a story key.
If it conflicts with `../CLAUDE.md`, `CLAUDE.md` wins.

## When story mode is on
Story mode is on when the orchestrator's brief / `AgentMessage.story` carries a Jira key such as
`QWAC-2` (the process env var `CLAUDE_STORY_ID` is set to the same value). If no story key is
given, nothing here applies and the project-level paths in your own instructions are used.

Why: a story waiting on a reviewer/BA (`blocked`) must not stop an independent story, and two
stories must never overwrite each other's documents.

**Inside a run:** when run mode is on (`run-scope.md`, R-17), every `docs/...` path below moves under
`docs/runs/<run>/` (e.g. `docs/runs/run-02/stories/<KEY>/requirements.md`). Use
`pipeline-state.ps1 paths -Run <run> -Story <KEY>` for the exact path.

## Path mapping (single source of truth)
`<KEY>` is the story key. Everything not listed keeps its normal path.

| Step | Normal path | Story-mode path |
|------|-------------|-----------------|
| 0 | `docs/jira-stories.md` | unchanged (project-wide); a story reads **only its own** `<KEY>` entry |
| 1 | `docs/requirements.md` | `docs/stories/<KEY>/requirements.md` |
| 2 | `docs/architecture.md` | `docs/stories/<KEY>/architecture.md` (the **delta** for this story) |
| 3 | `docs/design-review.md` | `docs/stories/<KEY>/design-review.md` |
| 4 | `docs/impl-plan.md` | `docs/stories/<KEY>/impl-plan.md` |
| 5 | `src/`, `tests/` | unchanged paths, gated by this story's design review and plan (R-14) |
| 6 | `docs/code-review.md` | `docs/stories/<KEY>/code-review.md` |
| 7 | `docs/verification-report.md` | `docs/stories/<KEY>/verification-report.md` |
| eval | `docs/evals/` | `docs/stories/<KEY>/evals/` |
| state | `docs/pipeline-state.json` | `docs/stories/<KEY>/pipeline-state.json` (`pipeline-state.ps1 ... -Story <KEY>`) |

`pipeline-state.ps1 paths -Story <KEY>` prints the exact artifact path for every step.

## Rules for agents in story mode
1. **Read the baseline, write the story.** `docs/architecture.md` is the shared system
   architecture. Read it as a baseline; never edit it. Write only your story's delta
   (`docs/stories/<KEY>/architecture.md`): new/changed components, and "no change from baseline"
   where true. It must still contain every section the Step 2 instructions require.
2. **Stay in your folder.** Never write to another story's folder or to the shared step
   artifacts listed above. The `validate-agent-output.ps1` hook blocks both.
3. **Requirement IDs are story-local.** `FR-n`/`NFR-n` are unique inside one story. Outside the
   story's own folder (PR text, CHANGELOG, baseline architecture) qualify them: `QWAC-2:FR-3`.
4. **Jira scope.** Cover only this story's key; do not pull in other stories' requirements.
5. **Step 5 shares `src/`.** List the files each task touches in the impl plan. Do not edit a file
   another in-flight story declared it touches; report it to the orchestrator instead.
6. **Step 8 integrates.** `pr-author` is the only agent that may edit the baseline
   `docs/architecture.md`: it folds in this story's approved delta (with qualified IDs), adds the
   CHANGELOG entry, and uses branch `story/<KEY>`. One story is integrated at a time; rebase on
   the default branch first.
7. **Commits** name the story: `docs(QWAC-2): add requirements`, `feat(QWAC-2): ...` (R-11).

## Orchestrator duties
- Pass `story` in every `AgentMessage` and set `CLAUDE_STORY_ID` before dispatching a subagent.
- Call `pipeline-state.ps1` with `-Story <KEY>` for every state change of that story.
- Start a second story only after the human confirms it does not depend on the blocked one,
  and the two stories' declared `touches` do not overlap.
- When a step is waiting on an outside answer, record `blocked` (`-BlockedOn`, question in
  `-Note`), tell the human, and offer to continue another story. Resume only on the answer.
