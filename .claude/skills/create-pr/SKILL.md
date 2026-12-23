---
name: create-pr
description: SDLC Step 8 - create the pull request with summary, changes, test evidence, known limitations, reviewer checklist, and a changelog entry.
disable-model-invocation: true
---

# Step 8: Pull Request

Prerequisite: `docs/verification-report.md` shows all tests passing.

1. Delegate to the `pr-author` subagent.
2. Confirm with the user before pushing and opening the PR.
3. The PR description must include: Summary, Jira Stories (`QWAC-n` keys delivered, from
   `docs/jira-stories.md` / the verification report), Changes Made, Test Evidence,
   Known Limitations, Reviewer Checklist.
4. Update `CHANGELOG.md`. Return the PR URL. Never merge.

Story mode: if invoked with a Jira story key (e.g. `QWAC-2`), follow `instructions/story-scope.md`:
use the story-scoped paths (`pipeline-state.ps1 paths -Story <KEY>`), pass `-Story <KEY>` to every
state call, and name the story in the commit scope, e.g. `docs(QWAC-2): ...`.

Run mode: if a run is active (`--run run-NN` or `CLAUDE_RUN_ID`), follow `instructions/run-scope.md`:
take every artifact path from `pipeline-state.ps1 paths -Run <id>` (plus `-Story <KEY>` in story mode)
and pass `-Run <id>` to every state call.
