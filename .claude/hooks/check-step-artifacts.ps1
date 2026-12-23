# Always run from the project root, whatever the caller's working directory is.
Set-Location (Split-Path (Split-Path $PSScriptRoot -Parent) -Parent)
# Stop hook: informational SDLC progress summary (never blocks).
# Prefer the recorded pipeline state (approvals, retries); fall back to artifact presence.
# pipeline-state.ps1 reads CLAUDE_RUN_ID itself, so this only has to find the right state file.
$docsRoot = if ($env:CLAUDE_RUN_ID) { "docs/runs/$($env:CLAUDE_RUN_ID)" } else { 'docs' }
if (Test-Path "$docsRoot/pipeline-state.json") {
    $report = & "$PSScriptRoot/../scripts/pipeline-state.ps1" show
    $stories = & "$PSScriptRoot/../scripts/pipeline-state.ps1" stories
    [Console]::Error.WriteLine("SDLC progress:`n" + ($report -join "`n") + "`nStories:`n" + ($stories -join "`n"))
    exit 0
}
$steps = [ordered]@{
    'jira-stories.md'        = 'Step 0  Jira stories       (docs/jira-stories.md)'
    'requirements.md'        = 'Step 1  Requirements        (docs/requirements.md)'
    'architecture.md'        = 'Step 2  Architecture        (docs/architecture.md)'
    'design-review.md'       = 'Step 3  Design review       (docs/design-review.md)'
    'impl-plan.md'           = 'Step 4  Impl plan           (docs/impl-plan.md)'
}
$lines = foreach ($f in $steps.Keys) {
    $mark = if (Test-Path "$docsRoot/$f") { '[x]' } else { '[ ]' }
    "$mark $($steps[$f])"
}
# Step 5: check for src/ code
$step5 = if (Test-Path 'src/backend/src/app.ts') { '[x]' } else { '[ ]' }
$lines += "$step5 Step 5  Implementation     (src/backend/src/app.ts)"
# Steps 6 and 7
$late = [ordered]@{
    'code-review.md'         = 'Step 6  Code review        (docs/code-review.md)'
    'verification-report.md' = 'Step 7  Verify             (docs/verification-report.md)'
}
foreach ($f in $late.Keys) {
    $mark = if (Test-Path "$docsRoot/$f") { '[x]' } else { '[ ]' }
    $lines += "$mark $($late[$f])"
}
# Step 8: check for CHANGELOG.md
$step8 = if (Test-Path 'CHANGELOG.md') { '[x]' } else { '[ ]' }
$lines += "$step8 Step 8  Pull request       (CHANGELOG.md)"
[Console]::Error.WriteLine("SDLC progress:`n" + ($lines -join "`n"))
exit 0
