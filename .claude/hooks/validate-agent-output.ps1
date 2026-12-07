# PostToolUse hook: validate agent output after Write or Edit.
# Checks: correct artifact path, required sections present, no production code before design review.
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
# Strip leading drive letter and project root so we compare relative paths
$filePath = $filePath -replace '^.*/ClaudeCodeCapstoneProject/', ''
$filePath = $filePath -replace '^[A-Za-z]:/', ''

# ── Rule R-14: No src/ writes before design-review.md and impl-plan.md exist ──────────────────
if ($filePath -match '^src/') {
    $designReviewExists = Test-Path 'docs/design-review.md'
    $implPlanExists     = Test-Path 'docs/impl-plan.md'
    if (-not $designReviewExists -or -not $implPlanExists) {
        $missing = @()
        if (-not $designReviewExists) { $missing += 'docs/design-review.md' }
        if (-not $implPlanExists)     { $missing += 'docs/impl-plan.md' }
        [Console]::Error.WriteLine(
            "Blocked (R-14): Cannot write to src/ before $($missing -join ' and ') exist. " +
            "Complete the design review and implementation plan first."
        )
        exit 2
    }
}

# ── Correct artifact path check ───────────────────────────────────────────────────────────────
# Agents must write to the paths defined in CLAUDE.md.
$allowedPrefixes = @(
    'docs/', 'src/', 'tests/',
    'CHANGELOG.md', 'CLAUDE.md',
    '.claude/', 'instructions/',
    '.gitignore', '.gitkeep'
)
$pathAllowed = $false
foreach ($prefix in $allowedPrefixes) {
    if ($filePath.StartsWith($prefix) -or $filePath -eq $prefix.TrimEnd('/')) {
        $pathAllowed = $true
        break
    }
}
if (-not $pathAllowed) {
    [Console]::Error.WriteLine(
        "Blocked: '$filePath' is outside allowed paths (docs/, src/, tests/, CHANGELOG.md, CLAUDE.md, .claude/, instructions/). " +
        "If this path is intentional, get explicit orchestrator approval first."
    )
    exit 2
}

# ── Required sections check for known docs/ artifacts ─────────────────────────────────────────
$content = $data.tool_input.content
if (-not $content) {
    # Edit tool: read the file to check content
    if (Test-Path $filePath) {
        $content = Get-Content -LiteralPath $filePath -Raw -ErrorAction SilentlyContinue
    }
}

if ($content) {
    # Map artifact → required section markers
    $sectionRequirements = @{
        'docs/jira-stories.md'         = @('As a', 'Acceptance criteria', 'Status', 'Jira key')
        'docs/requirements.md'         = @('## Overview', '## Functional', 'FR-', 'NFR-', '## Assumptions')
        'docs/architecture.md'         = @('## ', 'graph ', 'FR-', '## Technology', '## Error')
        'docs/design-review.md'        = @('## Findings', '| ID |', 'Severity', 'Recommendation', '## Decisions')
        'docs/impl-plan.md'            = @('| ID |', '## Blocked', '## Critical path', '## Definition of done')
        'docs/code-review.md'          = @('Correctness', 'Security', 'Error Handling', 'Test Coverage', 'DRY', '## ')
        'docs/verification-report.md'  = @('## Test results', 'FR-', '## Coverage', '## Failures')
    }

    $key = $filePath
    if ($sectionRequirements.ContainsKey($key)) {
        $missing = @()
        foreach ($marker in $sectionRequirements[$key]) {
            if ($content -notmatch [regex]::Escape($marker) -and $content -notmatch $marker) {
                $missing += $marker
            }
        }
        if ($missing.Count -gt 0) {
            [Console]::Error.WriteLine(
                "Warning: '$filePath' may be missing required sections. " +
                "Expected markers not found: $($missing -join ', '). " +
                "Ensure all required sections are present (use 'Not Found' if data is unavailable)."
            )
            # Exit 2 for docs/ artifacts to enforce completeness
            exit 2
        }
    }
}

# ── Test file accompaniment check (src/ writes) ──────────────────────────────────────────────
if ($filePath -match '^src/(.+)\.(py|ts|js|java|go|cs|rb)$') {
    $fileName    = [System.IO.Path]::GetFileNameWithoutExtension($filePath)
    $ext         = $matches[2]
    # Check for a corresponding test file (common naming patterns)
    $testPatterns = @(
        "tests/*$fileName*.$ext",
        "tests/${fileName}_test.$ext",
        "tests/test_${fileName}.$ext",
        "tests/${fileName}.test.$ext",
        "tests/${fileName}.spec.$ext"
    )
    $testFound = $false
    foreach ($pattern in $testPatterns) {
        if ((Get-ChildItem -Path . -Filter ($pattern -split '/' | Select-Object -Last 1) -Recurse -ErrorAction SilentlyContinue | Where-Object { $_.FullName -replace '\\','/' -like "*tests/*" })) {
            $testFound = $true
            break
        }
    }
    if (-not $testFound) {
        [Console]::Error.WriteLine(
            "Warning (R-07): '$filePath' was written but no corresponding test file was found in tests/. " +
            "Create a test covering the happy path and at least one error case before this step is complete."
        )
        # Warning only (exit 0) — the verifier will catch it too; don't block mid-implementation
    }
}

exit 0
