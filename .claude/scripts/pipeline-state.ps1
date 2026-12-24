<#
.SYNOPSIS
  Pipeline state manager: the single writer of the pipeline state files.

.DESCRIPTION
  Records per-step status, retry count, approval time and commit, so a new session can resume
  without guessing from which files exist. Enforces valid status transitions and step order
  (R-05). It records approvals; it never grants them.

  Two scopes:
    (no -Story)        project pipeline, Steps 0-8, file docs/pipeline-state.json
    -Story <KEY>       one user story (e.g. QWAC-1), Steps 1-8,
                       file docs/stories/<KEY>/pipeline-state.json
  Stories are independent: step order (R-05) and reopen cascades apply within one story only,
  so a story waiting on a reviewer/BA does not hold up another story.

  Commands:
    init  [-Story K] [-TraceId <id>]          create the state file if missing; upgrade a v1 file to v2
    show  [-Story K]                          print the status table
    current [-Story K]                        print the first step that is not approved/skipped
    set   [-Story K] -Step <n> -Status <s> [-Note ..] [-Commit <sha>] [-BlockedOn <who>]
    stories                                   one line per story pipeline (current step and status)
    paths [-Story K]                          print the artifact path of every step (see instructions/story-scope.md)
    new-run                                   create the next docs/runs/run-NN/ folder, init its state, point CURRENT at it
    runs                                      list run folders (marks the CURRENT one)
    manifest -Run run-NN                      (re)write docs/runs/run-NN/manifest.json (run id, status, agents and skills used); also refreshed on every state save

  Runs (optional): -Run run-NN (or env CLAUDE_RUN_ID) moves every path under docs/runs/run-NN/:
  state, documents, stories/<KEY>/ and traces/. With no run, paths are exactly the legacy ones.
  docs/runs/CURRENT is informational only; it is never used to resolve paths implicitly.

  Statuses: pending, in_progress, awaiting_approval, approved, failed, skipped, unverified, blocked
  'unverified' = artifact existed at init but no approval was ever recorded; the human must
  confirm it (set approved) or re-run the step.
  'blocked'    = work is paused on an external answer (reviewer, BA, ...). Needs -BlockedOn; put the
  question in -Note. Resume with in_progress (or awaiting_approval if it was waiting for approval).
  A blocked step still gates later steps of the same story (R-05).
  Once any story pipeline exists, 'set' without -Story is refused for Steps 1-8 (the project file
  then only tracks Step 0), so a story's progress can never be recorded in the wrong file.
#>
param(
    [Parameter(Position = 0)]
    [ValidateSet('init', 'show', 'current', 'set', 'stories', 'paths', 'new-run', 'runs', 'manifest')]
    [string]$Command = 'show',
    [int]$Step = -1,
    [ValidateSet('pending', 'in_progress', 'awaiting_approval', 'approved', 'failed', 'skipped', 'unverified', 'blocked')]
    [string]$Status,
    [string]$Story,
    [string]$Run,
    [string]$TraceId,
    [string]$Note,
    [string]$Commit,
    [string]$BlockedOn
)

# Always run from the project root, whatever the caller's working directory is.
Set-Location (Split-Path (Split-Path $PSScriptRoot -Parent) -Parent)

# $PSBoundParameters inside a function describes that function, so capture this here.
$NoteGiven = $PSBoundParameters.ContainsKey('Note')

$SchemaVersion = 2
$RunsDir       = 'docs/runs'
$Done          = @('approved', 'skipped')

function Fail([string]$Message) {
    [Console]::Error.WriteLine("pipeline-state: $Message")
    exit 1
}

# The key becomes a directory name, so only accept Jira-style keys (blocks path traversal).
if ($Story -and $Story -cnotmatch '^[A-Z][A-Z0-9]*-[0-9]+$') {
    Fail "invalid -Story '$Story' (expected a Jira key such as QWAC-1)."
}

# Same reason for the run id: it becomes a directory name. -Run wins over CLAUDE_RUN_ID.
if (-not $Run -and $env:CLAUDE_RUN_ID) { $Run = $env:CLAUDE_RUN_ID }
if ($Run -and $Run -cnotmatch '^run-[0-9]{2,}$') {
    Fail "invalid -Run '$Run' (expected run-01, run-02, ...)."
}

# Single source of truth for where a run's files live; no run means the legacy 'docs' layout.
function Set-RunScope {
    $script:DocsBase   = if ($Run) { "$RunsDir/$Run" } else { 'docs' }
    $script:StoriesDir = "$DocsBase/stories"
    $script:LogFile    = "$DocsBase/traces/pipeline.log"
    $script:StateFile  = if ($Story) { "$StoriesDir/$Story/pipeline-state.json" } else { "$DocsBase/pipeline-state.json" }
}
Set-RunScope

$Catalog = @(
    @{ n = 0; name = 'Jira stories';        agent = 'jira-story-writer';    artifact = 'docs/jira-stories.md' }
    @{ n = 1; name = 'Requirements';        agent = 'requirements-analyst'; artifact = 'docs/requirements.md' }
    @{ n = 2; name = 'Architecture';        agent = 'architect';            artifact = 'docs/architecture.md' }
    @{ n = 3; name = 'Design review';       agent = 'design-reviewer';      artifact = 'docs/design-review.md' }
    @{ n = 4; name = 'Implementation plan'; agent = 'impl-planner';         artifact = 'docs/impl-plan.md' }
    @{ n = 5; name = 'Implementation';      agent = 'implementer';          artifact = 'src/backend/src/app.ts' }
    @{ n = 6; name = 'Code review';         agent = 'code-reviewer';        artifact = 'docs/code-review.md' }
    @{ n = 7; name = 'Verify';              agent = 'verifier';             artifact = 'docs/verification-report.md' }
    @{ n = 8; name = 'Pull request';        agent = 'pr-author';            artifact = 'CHANGELOG.md' }
)

$Allowed = @{
    pending           = @('in_progress', 'skipped')
    in_progress       = @('awaiting_approval', 'failed', 'blocked')
    awaiting_approval = @('approved', 'in_progress', 'failed', 'blocked')
    blocked           = @('in_progress', 'awaiting_approval')
    failed            = @('in_progress')
    unverified        = @('approved', 'in_progress', 'skipped')
    approved          = @('in_progress')
    skipped           = @('in_progress')
}

function Get-Stamp { (Get-Date).ToUniversalTime().ToString('yyyy-MM-ddTHH:mm:ssZ') }

# Story pipelines cover Steps 1-8 (Step 0 is project-wide); their docs live under docs/stories/<KEY>/.
function Get-Catalog {
    $entries = if ($Story) { $Catalog | Where-Object { $_.n -ge 1 } } else { $Catalog }
    foreach ($entry in $entries) {
        $copy = $entry.Clone()
        if ($copy.artifact -like 'docs/*') {
            $leaf = Split-Path $copy.artifact -Leaf
            $copy.artifact = if ($Story) { "$StoriesDir/$Story/$leaf" } else { "$DocsBase/$leaf" }
        }
        $copy
    }
}

function Save-State($State) {
    $State.schema_version = $SchemaVersion
    $State.updated_at = Get-Stamp
    $open = $State.steps | Where-Object { $Done -notcontains $_.status } | Select-Object -First 1
    $State.current_step = if ($open) { $open.step } else { $null }
    $json = $State | ConvertTo-Json -Depth 5
    $path = Join-Path (Get-Location) $StateFile
    New-Item -ItemType Directory -Force -Path (Split-Path $path) | Out-Null
    [IO.File]::WriteAllText($path, $json + "`n", (New-Object Text.UTF8Encoding $false))
    Save-Manifest $State
}

# Slash command that drives each step; recorded in the run manifest next to the agent.
$StepSkills = @{ 0 = 'create-stories'; 1 = 'requirements'; 2 = 'architecture'; 3 = 'design-review'
                 4 = 'impl-plan'; 5 = 'implement'; 6 = 'code-review-checklist'; 7 = 'verify'; 8 = 'create-pr' }

# <run>/manifest.json: run id, status, agents and skills used. Derived from the project state on
# every save (story state files do not write it); created_at survives rewrites.
function Save-Manifest($State) {
    if (-not $Run -or $Story) { return }
    $path = Join-Path (Get-Location) "$DocsBase/manifest.json"
    $created = $State.updated_at
    if (Test-Path $path) { $created = (Get-Content $path -Raw | ConvertFrom-Json).created_at }
    $started = @($State.steps | Where-Object { $_.status -ne 'pending' })
    $status = if ($null -eq $State.current_step) { 'complete' } elseif ($started.Count) { 'in_progress' } else { 'pending' }
    $manifest = [ordered]@{
        run_id       = $Run
        trace_id     = $State.trace_id
        status       = $status
        created_at   = $created
        updated_at   = $State.updated_at
        current_step = $State.current_step
        state_file   = $StateFile
        agents_used  = @($started | ForEach-Object { $_.agent })
        skills_used  = @($started | ForEach-Object { $StepSkills[[int]$_.step] })
        steps        = @($State.steps | ForEach-Object { [ordered]@{ step = $_.step; agent = $_.agent; skill = $StepSkills[[int]$_.step]; status = $_.status } })
    }
    [IO.File]::WriteAllText($path, ($manifest | ConvertTo-Json -Depth 4) + "`n", (New-Object Text.UTF8Encoding $false))
}

# Reads any schema version; v1 files gain the blocked_* fields in memory (written back on next save).
function Read-State {
    if (-not (Test-Path $StateFile)) { Fail "no $StateFile; run 'init' first." }
    $state = Get-Content $StateFile -Raw | ConvertFrom-Json
    foreach ($s in $state.steps) {
        foreach ($field in 'blocked_on', 'blocked_since') {
            if (-not $s.PSObject.Properties[$field]) { Add-Member -InputObject $s -NotePropertyName $field -NotePropertyValue $null }
        }
    }
    $state
}

function New-State([string]$Trace) {
    $stamp = Get-Stamp
    $steps = foreach ($s in (Get-Catalog)) {
        $present = Test-Path $s.artifact
        [ordered]@{
            step          = $s.n
            name          = $s.name
            agent         = $s.agent
            artifact      = $s.artifact
            status        = if ($present) { 'unverified' } else { 'pending' }
            retry_count   = 0
            approved_at   = $null
            commit        = $null
            blocked_on    = $null
            blocked_since = $null
            note          = if ($present) { 'Artifact found at init; approval was not recorded.' } else { $null }
            updated_at    = $stamp
        }
    }
    $header = [ordered]@{ schema_version = $SchemaVersion }
    if ($Story) { $header.story = $Story }
    $header.trace_id     = $Trace
    $header.updated_at   = $stamp
    $header.current_step = $null
    $header.steps        = @($steps)
    [pscustomobject]$header
}

function Write-TraceLine($State, [int]$StepNo, [string]$From, [string]$To) {
    if (-not (Test-Path (Split-Path $LogFile))) { return }
    $fields = [ordered]@{ step = $StepNo; from = $From; to = $To }
    if ($Story) { $fields.story = $Story }
    $line = "{0}`tINFO`t{1}`torchestrator`tSTEP_STATE`t{2}" -f (Get-Stamp), $State.trace_id, ($fields | ConvertTo-Json -Compress)
    Add-Content -Path $LogFile -Value $line
}

function Get-StepMark($Step) {
    if ($Done -contains $Step.status) { return '[x]' }
    if ($Step.status -eq 'pending') { return '[ ]' }
    if ($Step.status -eq 'blocked') { return '[!]' }
    '[~]'
}

function Format-Blocker($Step) {
    if ($Step.status -ne 'blocked') { return '' }
    "blocked on $($Step.blocked_on) since $($Step.blocked_since)"
}

function Show-State($State) {
    $scope = if ($Story) { "  story: $Story" } else { '' }
    "Pipeline state$scope  trace: $($State.trace_id)  updated: $($State.updated_at)"
    foreach ($s in $State.steps) {
        $retry = if ($s.retry_count -gt 0) { "  retries=$($s.retry_count)" } else { '' }
        $block = if ($s.status -eq 'blocked') { "  ($(Format-Blocker $s))" } else { '' }
        '{0} Step {1}  {2,-20} {3,-18}{4}{5}' -f (Get-StepMark $s), $s.step, $s.name, $s.status, $retry, $block
    }
    $next = if ($null -ne $State.current_step) { "Step $($State.current_step)" } else { 'none (pipeline complete)' }
    "Next: $next"
}

# One line per story pipeline, so a session can see every story in flight.
function Show-Stories {
    $files = Get-ChildItem $StoriesDir -Directory -ErrorAction SilentlyContinue |
        ForEach-Object { Join-Path $_.FullName 'pipeline-state.json' } | Where-Object { Test-Path $_ }
    if (-not $files) { 'No story pipelines yet.'; return }
    foreach ($file in $files) {
        $key = Split-Path (Split-Path $file -Parent) -Leaf
        $steps = (Get-Content $file -Raw | ConvertFrom-Json).steps
        $open = $steps | Where-Object { $Done -notcontains $_.status } | Select-Object -First 1
        if (-not $open) { '{0,-10} complete' -f $key; continue }
        $block = if ($open.status -eq 'blocked') { "  ($(Format-Blocker $open))" } else { '' }
        '{0,-10} Step {1} {2,-20} {3}{4}' -f $key, $open.step, $open.name, $open.status, $block
    }
}

function Test-StoriesExist {
    $null -ne (Get-ChildItem $StoriesDir -Directory -ErrorAction SilentlyContinue |
        Where-Object { Test-Path (Join-Path $_.FullName 'pipeline-state.json') } | Select-Object -First 1)
}

function Show-Paths {
    foreach ($entry in (Get-Catalog)) { 'Step {0}  {1}' -f $entry.n, $entry.artifact }
}

function Set-StepStatus($State, [int]$StepNo, [string]$NewStatus) {
    $target = $State.steps | Where-Object { $_.step -eq $StepNo }
    if (-not $target) {
        $valid = (Get-Catalog | ForEach-Object { $_.n }) -join ', '
        Fail "unknown step '$StepNo' (valid: $valid)."
    }
    $old = $target.status
    if ($Allowed[$old] -notcontains $NewStatus) {
        Fail "step $StepNo cannot go $old -> $NewStatus (allowed: $($Allowed[$old] -join ', '))."
    }
    if ($NewStatus -eq 'blocked' -and -not $BlockedOn) {
        Fail "blocking step $StepNo needs -BlockedOn <who or what> (put the question in -Note)."
    }
    if ($NewStatus -eq 'in_progress') {
        $blocker = $State.steps | Where-Object { $_.step -lt $StepNo -and $Done -notcontains $_.status } | Select-Object -First 1
        if ($blocker) { Fail "step $StepNo cannot start: step $($blocker.step) is '$($blocker.status)', not approved or skipped (R-05)." }
        if ($old -eq 'failed') { $target.retry_count++ }
    }
    $target.status = $NewStatus
    $target.updated_at = Get-Stamp
    if ($NoteGiven) { $target.note = $Note }
    if ($Commit) { $target.commit = $Commit }
    $target.approved_at = if ($NewStatus -eq 'approved') { Get-Stamp } else { $null }
    $isBlocked = $NewStatus -eq 'blocked'
    $target.blocked_on    = if ($isBlocked) { $BlockedOn } else { $null }
    $target.blocked_since = if ($isBlocked) { Get-Stamp } else { $null }
    if ($old -eq 'approved') { Reopen-Downstream $State $StepNo }
    Write-TraceLine $State $StepNo $old $NewStatus
}

# A reopened step invalidates later approvals: they must be re-confirmed by the human.
function Reopen-Downstream($State, [int]$StepNo) {
    foreach ($s in ($State.steps | Where-Object { $_.step -gt $StepNo -and $_.status -eq 'approved' })) {
        $s.status = 'unverified'
        $s.approved_at = $null
        $s.note = "Upstream step $StepNo was reopened; re-confirm approval."
        $s.updated_at = Get-Stamp
    }
}

function Get-DefaultTraceId {
    $date = Get-Date -Format 'yyyyMMdd'
    $prefix = if ($Run) { $Run } else { 'run' }
    if ($Story) { return "$prefix-$Story-$date" }
    if ($Run) { return "$Run-$date" }
    if ($env:CLAUDE_TRACE_ID) { return $env:CLAUDE_TRACE_ID }
    "run-travel-booking-$date"
}

function Get-RunIds {
    Get-ChildItem $RunsDir -Directory -ErrorAction SilentlyContinue |
        Where-Object { $_.Name -cmatch '^run-[0-9]{2,}$' } | Sort-Object Name | ForEach-Object { $_.Name }
}

# Next free run-NN; scans existing folders so numbers are never reused.
function Get-NextRunId {
    $last = Get-RunIds | ForEach-Object { [int]($_ -replace '^run-', '') } | Measure-Object -Maximum
    'run-{0:00}' -f ([int]$last.Maximum + 1)
}

function New-Run {
    $script:Run = Get-NextRunId
    Set-RunScope
    New-Item -ItemType Directory -Force -Path (Split-Path $LogFile) | Out-Null
    $state = New-State (Get-DefaultTraceId)
    Save-State $state
    [IO.File]::WriteAllText((Join-Path (Get-Location) "$RunsDir/CURRENT"), "$Run`n", (New-Object Text.UTF8Encoding $false))
    "Created $Run ($DocsBase)"
    Show-State $state
}

function Show-Runs {
    $ids = @(Get-RunIds)
    if (-not $ids) { 'No runs yet. Create one with: pipeline-state.ps1 new-run'; return }
    $currentFile = "$RunsDir/CURRENT"
    $current = if (Test-Path $currentFile) { (Get-Content $currentFile -Raw).Trim() } else { '' }
    foreach ($id in $ids) { '{0} {1}' -f $(if ($id -eq $current) { '*' } else { ' ' }), $id }
}

switch ($Command) {
    'init' {
        if (Test-Path $StateFile) {
            $existing = Read-State
            if ($existing.schema_version -lt $SchemaVersion) { Save-State $existing }
            Show-State $existing
            break
        }
        $trace = if ($TraceId) { $TraceId } else { Get-DefaultTraceId }
        $state = New-State $trace
        Save-State $state
        Show-State $state
    }
    'show' {
        if (-not (Test-Path $StateFile)) { "No $StateFile yet. Run: powershell -File .claude/scripts/pipeline-state.ps1 init"; break }
        Show-State (Read-State)
    }
    'current' {
        $state = Read-State
        if ($null -eq $state.current_step) { 'none' } else { $state.current_step }
    }
    'set' {
        if ($Step -lt 0 -or -not $Status) { Fail "'set' needs -Step <n> and -Status <status>." }
        if (-not $Story -and $Step -ne 0 -and (Test-StoriesExist)) {
            Fail "story pipelines exist; pass -Story <KEY> to record Step $Step (the project file only tracks Step 0)."
        }
        $state = Read-State
        Set-StepStatus $state $Step $Status
        Save-State $state
        Show-State $state
    }
    'stories' { Show-Stories }
    'paths'   { Show-Paths }
    'new-run' {
        if ($Run -or $Story) { Fail "'new-run' takes no -Run/-Story (and CLAUDE_RUN_ID must be unset); it picks the next number itself." }
        New-Run
    }
    'runs'    { Show-Runs }
    'manifest' {
        if (-not $Run -or $Story) { Fail "'manifest' needs -Run <id> (or CLAUDE_RUN_ID) and no -Story." }
        Save-Manifest (Read-State)
        "Wrote $DocsBase/manifest.json"
    }
}
