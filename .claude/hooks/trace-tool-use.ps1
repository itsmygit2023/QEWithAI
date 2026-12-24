# Always run from the project root, whatever the caller's working directory is.
Set-Location (Split-Path (Split-Path $PSScriptRoot -Parent) -Parent)
# PostToolUse hook: append a structured trace line to docs/traces/pipeline.log
# Covers TOOL_CALL and TOOL_COMPLETE events for all tools.
# Never blocks (always exits 0). Exit 2 would block the tool call, which is not this hook's job.

$raw = [Console]::In.ReadToEnd()
try { $data = $raw | ConvertFrom-Json } catch { exit 0 }

$tool        = $data.tool_name
$toolInput   = $data.tool_input
$toolResult  = $data.tool_response  # may be null for PreToolUse variants

$timestamp   = (Get-Date -Format 'yyyy-MM-ddTHH:mm:ssZ')
$traceId     = if ($env:CLAUDE_TRACE_ID) { $env:CLAUDE_TRACE_ID } else { 'unknown-trace' }
$agentName   = if ($env:CLAUDE_AGENT_NAME) { $env:CLAUDE_AGENT_NAME } else { 'unknown-agent' }
$stepNum     = if ($env:CLAUDE_STEP) { $env:CLAUDE_STEP } else { '0' }

# Build detail object depending on tool type
$detail = @{}

switch -Wildcard ($tool) {
    'Read'  { $detail.path = $toolInput.file_path }
    'Write' {
        $detail.path = $toolInput.file_path
        $content = $toolInput.content
        if ($content) { $detail.chars_written = $content.Length }
    }
    'Edit'  { $detail.path = $toolInput.file_path }
    'Glob'  { $detail.pattern = $toolInput.pattern }
    'Grep'  { $detail.pattern = $toolInput.pattern; $detail.path = $toolInput.path }
    'Bash'  {
        $cmd = $toolInput.command
        # Redact anything that looks like a secret before logging
        $cmd = $cmd -replace '(api[_-]?key|secret|token|password)\s*[:=]\s*[^\s;]{4,}', '$1=<redacted>'
        $detail.command = $cmd.Substring(0, [Math]::Min(200, $cmd.Length))
    }
    'Agent' { $detail.subagent = $toolInput.subagent_type; $detail.description = $toolInput.description }
    default { $detail.tool = $tool }
}

$detailJson = $detail | ConvertTo-Json -Compress

. "$PSScriptRoot/run-scope.ps1"
$logDir  = $TraceDir
$logFile = "$logDir/pipeline.log"

# Create directory if needed (silent)
if (-not (Test-Path $logDir)) {
    New-Item -ItemType Directory -Path $logDir -Force | Out-Null
}

# Rotate if > 1 MB
if ((Test-Path $logFile) -and (Get-Item $logFile).Length -gt 1MB) {
    $archiveName = "$logDir/pipeline-$traceId.log"
    Rename-Item -Path $logFile -NewName $archiveName -Force
}

# Event type: TOOL_COMPLETE when toolResult is present, TOOL_CALL otherwise
$eventType = if ($null -ne $toolResult) { 'TOOL_COMPLETE' } else { 'TOOL_CALL' }

$logLine = "$timestamp`tINFO`t$traceId`t$agentName`t$eventType`t$detailJson"

try {
    Add-Content -Path $logFile -Value $logLine -Encoding UTF8
} catch {
    # Logging failure must never block the pipeline
}

# Also append to metrics.jsonl for STEP_COMPLETE events embedded in Write calls
# (the agent writes STEP_COMPLETE as content — we detect it here and echo to metrics)
if ($tool -eq 'Write' -and $toolInput.content -match '"event_type"\s*:\s*"STEP_COMPLETE"') {
    $metricsFile = "$logDir/metrics.jsonl"
    try {
        # Extract the JSON payload embedded by the agent (between first { and last })
        if ($toolInput.content -match '(\{[^{}]*"event_type"\s*:\s*"STEP_COMPLETE"[^{}]*\})') {
            Add-Content -Path $metricsFile -Value $matches[1] -Encoding UTF8
        }
    } catch { }
}

exit 0
