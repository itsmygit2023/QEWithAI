# Always run from the project root, whatever the caller's working directory is.
Set-Location (Split-Path (Split-Path $PSScriptRoot -Parent) -Parent)
# PostToolUse hook: estimate tokens used per agent and enforce the budgets in
# instructions/agent-config.md §1. Emits BUDGET_80 (warn) and BUDGET_EXCEEDED (halt, exit 2).
# The agent is taken from the hook input's `agent_type` (set by Claude Code inside a subagent), falling back to
# CLAUDE_AGENT_NAME. Calls from the main session (no agent) are not budgeted.

$budgets = @{
    'orchestrator' = 5000; 'jira-story-writer' = 12000; 'requirements-analyst' = 12000
    'architect' = 16000; 'design-reviewer' = 15000; 'impl-planner' = 15000
    'implementer' = 20000; 'code-reviewer' = 15000; 'verifier' = 15000
    'pr-author' = 9000; 'eval-agent' = 9000
}  # max input + max output tokens per agent

try { $data = [Console]::In.ReadToEnd() | ConvertFrom-Json } catch { exit 0 }

$agent = if ($data.agent_type) { [string]$data.agent_type } else { $env:CLAUDE_AGENT_NAME }
if (-not $agent -or -not $budgets.ContainsKey($agent)) { exit 0 }

$traceId   = if ($env:CLAUDE_TRACE_ID) { $env:CLAUDE_TRACE_ID } else { 'unknown-trace' }
. "$PSScriptRoot/run-scope.ps1"
$stateFile = "$TraceDir/budget-$traceId-$agent.txt"
$chars     = ($data.tool_input | ConvertTo-Json -Compress -Depth 5).Length +
             ($data.tool_response | ConvertTo-Json -Compress -Depth 5).Length
$used      = [int]$chars / 4  # rough estimate: 4 chars per token
if (Test-Path $stateFile) { $used += [double](Get-Content $stateFile -Raw) }
New-Item -ItemType Directory -Path $TraceDir -Force | Out-Null
Set-Content -Path $stateFile -Value $used

function Write-Signal($name) {
    $line = "$(Get-Date -Format 'yyyy-MM-ddTHH:mm:ssZ')`tWARN`t$traceId`t$agent`t$name`t{`"used`":$([int]$used),`"budget`":$($budgets[$agent])}"
    Add-Content -Path "$TraceDir/pipeline.log" -Value $line -Encoding UTF8
}

if ($used -ge $budgets[$agent]) {
    Write-Signal 'BUDGET_EXCEEDED'
    [Console]::Error.WriteLine("BUDGET_EXCEEDED: $agent used ~$([int]$used) of $($budgets[$agent]) tokens. Stop and return status=needs_human with partial output.")
    exit 2
}
if ($used -ge 0.8 * $budgets[$agent]) {
    Write-Signal 'BUDGET_80'
    [Console]::Error.WriteLine("BUDGET_80: $agent used ~$([int]$used) of $($budgets[$agent]) tokens. Shrink context and skip non-essential tool calls.")
}
exit 0
