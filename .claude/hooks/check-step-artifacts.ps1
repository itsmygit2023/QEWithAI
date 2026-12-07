# Stop hook: informational SDLC progress summary (never blocks).
$steps = [ordered]@{
    'jira-stories.md'        = 'Step 0 Jira stories'
    'requirements.md'        = 'Step 1 Requirements'
    'architecture.md'        = 'Step 2 Architecture'
    'design-review.md'       = 'Step 3 Design review'
    'impl-plan.md'           = 'Step 4 Implementation plan'
    'code-review.md'         = 'Step 6 Code review'
    'verification-report.md' = 'Step 7 Verify'
}
$lines = foreach ($f in $steps.Keys) {
    $mark = if (Test-Path "docs/$f") { '[x]' } else { '[ ]' }
    "$mark $($steps[$f])  (docs/$f)"
}
[Console]::Error.WriteLine("SDLC progress:`n" + ($lines -join "`n"))
exit 0
