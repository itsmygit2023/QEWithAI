---
name: requirements
description: SDLC Step 1 - read a user story, ask clarifying questions, and capture final requirements in docs/requirements.md.
disable-model-invocation: true
argument-hint: "[path to user story, default inputs/]"
---

# Step 1: Requirements

1. Locate the sources: `docs/jira-stories.md` (Step 0 output; use only `Created` stories and their
   `QWAC-n` keys) plus the user story in `$ARGUMENTS` or the newest file in `inputs/` (Word,
   JIRA or Confluence export). If `docs/jira-stories.md` is missing, tell the user to run
   `/create-stories` first, or continue from `inputs/` only if they confirm.
2. Delegate to the `requirements-analyst` subagent to extract goals and produce clarifying questions.
3. Show the questions to the user and WAIT for answers (use AskUserQuestion for choices).
4. Re-run the analyst with the answers to write `docs/requirements.md`.
5. Show the user the result, apply their edits, then commit:
   `git add docs/requirements.md && git commit -m "docs: add requirements"`.

Done when the user has approved `docs/requirements.md` and it is committed.

Story mode: if invoked with a Jira story key (e.g. `QWAC-2`), follow `instructions/story-scope.md`:
use the story-scoped paths (`pipeline-state.ps1 paths -Story <KEY>`), pass `-Story <KEY>` to every
state call, and name the story in the commit scope, e.g. `docs(QWAC-2): ...`.

Run mode: if a run is active (`--run run-NN` or `CLAUDE_RUN_ID`), follow `instructions/run-scope.md`:
take every artifact path from `pipeline-state.ps1 paths -Run <id>` (plus `-Story <KEY>` in story mode)
and pass `-Run <id>` to every state call.
