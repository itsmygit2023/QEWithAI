---
name: create-stories
description: Optional Step 0 - draft user stories, get human approval, then create them in the Jira project QWAC.
disable-model-invocation: true
argument-hint: "[source path, default docs/requirements.md or newest file in inputs/]"
---

# Step 0: Create Jira user stories

Prerequisite: the Atlassian MCP server is authenticated (`/mcp` -> `atlassian`). If Jira tools
are unavailable, tell the user to authenticate and stop.

1. Locate the source: `$ARGUMENTS`, else `docs/requirements.md`, else the newest file in `inputs/`.
2. Delegate to the `jira-story-writer` subagent in **DRAFT mode**; it writes `docs/jira-stories.md`.
3. Show the draft to the user. Apply their edits. WAIT for explicit approval, and let them
   drop stories. Do not touch Jira before this.
4. Delegate again in **CREATE mode** (state in the prompt that the human approved) for project `QWAC`.
5. Show the created keys and links (`https://rohan-mukherjee.atlassian.net/browse/<KEY>`).
6. Commit: `git add docs/jira-stories.md && git commit -m "docs: add jira stories"`.

Done when approved stories exist in Jira, their keys are recorded in `docs/jira-stories.md`,
and the file is committed.

Run mode: if a run is active (`--run run-NN` or `CLAUDE_RUN_ID`), follow `instructions/run-scope.md`:
take every artifact path from `pipeline-state.ps1 paths -Run <id>` (plus `-Story <KEY>` in story mode)
and pass `-Run <id>` to every state call.
