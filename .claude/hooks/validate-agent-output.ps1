# Always run from the project root, whatever the caller's working directory is.
Set-Location (Split-Path (Split-Path $PSScriptRoot -Parent) -Parent)
# PostToolUse hook: validate agent output after Write or Edit.
# Checks: correct artifact path, required sections present, R-14 gate, R-13 header, R-07 test accompaniment.
# Exit 2 feeds the message back to Claude so it can fix the issue.
# Exit 0 allows the write.

$raw = [Console]::In.ReadToEnd()
try { $data = $raw | ConvertFrom-Json } catch { exit 0 }

$tool = $data.tool_name
if ($tool -notin @('Write', 'Edit')) { exit 0 }

$filePath = $data.tool_input.file_path
if (-not $filePath) { exit 0 }

# Normalise path separators and strip leading absolute portion for comparison
$filePath = $filePath -replace '\\', '/'
$filePath = $filePath -replace '^.*/ClaudeCodeCapstoneProject/', ''
$filePath = $filePath -replace '^[A-Za-z]:/', ''

# Helper: append a HOOK_BLOCKED signal to pipeline.log
function Write-HookBlocked($reason) {
    $ts = (Get-Date -Format 'yyyy-MM-ddTHH:mm:ssZ')
    $tid = if ($env:CLAUDE_TRACE_ID) { $env:CLAUDE_TRACE_ID } else { 'unknown-trace' }
    $ag  = if ($env:CLAUDE_AGENT_NAME) { $env:CLAUDE_AGENT_NAME } else { 'unknown-agent' }
    $line = "$ts`tWARN`t$tid`t$ag`tHOOK_BLOCKED`t{`"file`":`"$filePath`",`"reason`":`"$reason`"}"
    New-Item -ItemType Directory -Path 'docs/traces' -Force | Out-Null
    try { Add-Content -Path 'docs/traces/pipeline.log' -Value $line -Encoding UTF8 } catch {}
}

# ── Story scope (R-16): CLAUDE_STORY_ID selects the one story folder this agent may write ─────
$storyId = $env:CLAUDE_STORY_ID
if ($storyId -and $storyId -cnotmatch '^[A-Z][A-Z0-9]*-[0-9]+$') {
    [Console]::Error.WriteLine("Blocked (R-16): CLAUDE_STORY_ID '$storyId' is not a Jira key such as QWAC-1.")
    exit 2
}
$storyDocs = if ($storyId) { "docs/stories/$storyId" } else { 'docs' }

if ($storyId) {
    $sharedStepDocs = '^docs/(requirements|architecture|design-review|impl-plan|code-review|verification-report)\.md$'
    # Only pr-author may fold the approved story delta into the shared baseline architecture.
    $isBaselineMerge = ($filePath -eq 'docs/architecture.md') -and ($env:CLAUDE_AGENT_NAME -eq 'pr-author')
    $isOtherStory = ($filePath -match '^docs/stories/([^/]+)/') -and ($matches[1] -cne $storyId)
    if (($filePath -match $sharedStepDocs -and -not $isBaselineMerge) -or $isOtherStory) {
        Write-HookBlocked 'R-16'
        [Console]::Error.WriteLine("Blocked (R-16): story $storyId may not write '$filePath'. Write inside docs/stories/$storyId/ instead (see instructions/story-scope.md).")
        exit 2
    }
}

# ── Rule R-14: No src/ writes before design-review.md and impl-plan.md exist ──────────────────
if ($filePath -match '^src/') {
    $designReviewExists = Test-Path "$storyDocs/design-review.md"
    $implPlanExists     = Test-Path "$storyDocs/impl-plan.md"
    if (-not $designReviewExists -or -not $implPlanExists) {
        $missing = @()
        if (-not $designReviewExists) { $missing += "$storyDocs/design-review.md" }
        if (-not $implPlanExists)     { $missing += "$storyDocs/impl-plan.md" }
        $msg = "Blocked (R-14): Cannot write to src/ before $($missing -join ' and ') exist. Complete the design review and implementation plan first."
        Write-HookBlocked 'R-14'
        [Console]::Error.WriteLine($msg)
        exit 2
    }
}

# ── Correct artifact path check (B6 fix: added README.md, package.json, inputs/, eslint.config.mjs) ──
$allowedPrefixes = @(
    'docs/', 'src/', 'tests/',
    'CHANGELOG.md', 'CLAUDE.md', 'README.md',
    '.claude/', 'instructions/',
    'inputs/', 'package.json', 'eslint.config.mjs',
    '.gitignore', '.gitkeep'
)
$pathAllowed = $false
foreach ($prefix in $allowedPrefixes) {
    if ($filePath.StartsWith($prefix) -or $filePath -eq $prefix.TrimEnd('/')) {
        $pathAllowed = $true; break
    }
}
if (-not $pathAllowed) {
    Write-HookBlocked 'path-not-allowed'
    [Console]::Error.WriteLine(
        "Blocked: '$filePath' is outside allowed paths. " +
        "Allowed: docs/, src/, tests/, CHANGELOG.md, CLAUDE.md, README.md, .claude/, instructions/, inputs/, package.json, eslint.config.mjs. " +
        "If this path is intentional, get explicit orchestrator approval first."
    )
    exit 2
}

# ── R-13: Agent metadata comment required on docs/*.md writes (A2 fix) ───────────────────────
if ($filePath -match '^docs/(stories/[^/]+/)?[^/]+\.md$') {
    $content13 = $data.tool_input.content
    if (-not $content13 -and (Test-Path $filePath)) {
        $content13 = Get-Content -LiteralPath $filePath -Raw -ErrorAction SilentlyContinue
    }
    if ($content13 -and $content13 -notmatch '<!--\s*agent:\s*\S+\s*\|.*version:.*\|.*step:.*\|.*trace:') {
        Write-HookBlocked 'R-13'
        [Console]::Error.WriteLine(
            "Blocked (R-13): '$filePath' is missing the required agent metadata comment. " +
            "Add as the first line: <!-- agent: <name> | version: <YYYY-MM-DD> | step: <n> | trace: <trace_id> -->"
        )
        exit 2
    }
}

# ── Required sections check for known docs/ artifacts (A5 fix: aligned with eval-agent required sections) ──
$content = $data.tool_input.content
if (-not $content) {
    if (Test-Path $filePath) {
        $content = Get-Content -LiteralPath $filePath -Raw -ErrorAction SilentlyContinue
    }
}

if ($content) {
    $sectionRequirements = @{
        'docs/jira-stories.md'         = @('As a', 'Acceptance criteria', 'Status', 'Jira key')
        'docs/requirements.md'         = @('## Overview', '## Functional', 'FR-', 'NFR-', '## Assumptions')
        'docs/architecture.md'         = @('## ', '```mermaid', 'FR-', '## Technology', '## Error', '## Traceability', '## Risks')
        'docs/design-review.md'        = @('## Findings', '| ID |', 'Severity', 'Recommendation', '## Decisions', '## Requirement Coverage', '## Revision History')
        'docs/impl-plan.md'            = @('| ID |', '## Blocked', '## Critical Path', '## Definition of Done')
        'docs/code-review.md'          = @('Correctness', 'Security', 'Error Handling', 'Test Coverage', 'DRY', '## ')
        'docs/verification-report.md'  = @('## Test results', 'FR-', '## Coverage', '## Failures', '## Traceability')
    }

    # Story-scoped artifacts must contain the same required sections as the shared ones.
    $key = $filePath -replace '^docs/stories/[^/]+/', 'docs/'
    if ($sectionRequirements.ContainsKey($key)) {
        $missingMarkers = @()
        foreach ($marker in $sectionRequirements[$key]) {
            if ($content -notmatch [regex]::Escape($marker) -and $content -notmatch $marker) {
                $missingMarkers += $marker
            }
        }
        if ($missingMarkers.Count -gt 0) {
            Write-HookBlocked 'missing-sections'
            [Console]::Error.WriteLine(
                "Blocked: '$filePath' is missing required sections. " +
                "Expected markers not found: $($missingMarkers -join ', '). " +
                "Ensure all required sections are present (use 'Not Found' if data is unavailable)."
            )
            exit 2
        }
    }
}

# ── R-07: Test file accompaniment check (A1 fix: correct paths, exit 2) ──────────────────────
if ($filePath -match '^src/(.+)\.(ts|js|py|java|go|cs|rb)$' -and $filePath -notmatch '\.test\.' -and $filePath -notmatch '\.spec\.') {
    $fileName = [System.IO.Path]::GetFileNameWithoutExtension($filePath)
    $ext      = $matches[2]
    # Search both co-located (src/**) and top-level tests/ directories
    $testFound = $false
    $searchBase = @('.', 'src')
    foreach ($base in $searchBase) {
        $found = Get-ChildItem -Path $base -Recurse -ErrorAction SilentlyContinue |
                 Where-Object { $_.Name -match "^(${fileName}\.test\.|test_${fileName}\.|${fileName}\.spec\.)" -and $_.Name -match "\.$ext`$" }
        if ($found) { $testFound = $true; break }
    }
    if (-not $testFound) {
        Write-HookBlocked 'R-07'
        [Console]::Error.WriteLine(
            "Blocked (R-07): '$filePath' was written but no corresponding test file was found. " +
            "Create a test file (e.g. '$fileName.test.$ext') covering the happy path and at least one error case. " +
            "Tests may live in src/backend/tests/, src/frontend/src/, or tests/."
        )
        exit 2
    }
}

exit 0
