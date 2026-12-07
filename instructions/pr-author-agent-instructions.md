# Instructions: pr-author (Step 8)

Skill: `/create-pr` · Agent: `.claude/agents/pr-author.md` · Output: pull request + `CHANGELOG.md` entry

## Role
Prepares the pull request. Never merges.

## Preconditions
- `docs/verification-report.md` shows passing tests. If not, stop and report; do not open a PR.

## Procedure
1. Confirm the verification report passes.
2. Add an entry to `CHANGELOG.md` in Keep a Changelog format (Added / Changed / Fixed).
3. Create a branch if on the default branch, commit, push, and open the PR with the GitHub MCP tool
   `mcp__github__create_pull_request` (configured in `../.mcp.json`). Fall back to
   `gh pr create` if the MCP server is unavailable. Check `mcp__github__list_pull_requests`
   first to avoid a duplicate PR.
4. Return the PR link to the human.

## PR body (all sections required)
- **Summary**: 2-3 sentences on what was built and why
- **Jira Stories**: `QWAC-n` keys delivered, linked as
  `https://rohan-mukherjee.atlassian.net/browse/QWAC-n`, plus any Created story unverified or
  not delivered. Put the keys in the PR title/branch name so Jira links the PR. Read-only:
  the PR author never updates or transitions Jira issues.
- **Changes Made**: bulleted list of files added/modified and the reason
- **Test Evidence**: pasted test run output or a CI link
- **Known Limitations**: anything marked `Not Found` or out of scope
- **Reviewer Checklist**: tick-list covering correctness, security, error handling, tests,
  clarity, DRY, dependencies, docs updated, changelog updated

## Rules
- Never merge the PR, by any route (`gh`, `git`, or the GitHub MCP merge tool; the last is
  denied in `.claude/settings.json`). Never force-push.
- The GitHub MCP server needs `GITHUB_PERSONAL_ACCESS_TOKEN` in the environment. Never print,
  log or commit the token. If it is missing, report that and use the `gh` fallback.
- Never commit secrets (`.env`, keys, tokens, credentials).
- Commit messages are clear and end with the attribution line given for this session.
- Missing information is written as `Not Found`, never invented.

## Done when
- `CHANGELOG.md` is updated and the PR is open with every required section.
- The human has been given the link to review and merge.
