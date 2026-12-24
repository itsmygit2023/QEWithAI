# Always run from the project root, whatever the caller's working directory is.
Set-Location (Split-Path (Split-Path $PSScriptRoot -Parent) -Parent)
# PostToolUse hook: after Write/Edit, scan the file for hardcoded secrets. Exit 2 feeds the message back to Claude.
$raw = [Console]::In.ReadToEnd()
try { $data = $raw | ConvertFrom-Json } catch { exit 0 }

$file = $data.tool_input.file_path
if (-not $file -or -not (Test-Path -LiteralPath $file -PathType Leaf)) { exit 0 }

# Skip binary files (check first 8KB for null bytes)
try {
    $bytes = [System.IO.File]::ReadAllBytes($file)
    if ($bytes.Length -gt 8192) { $bytes = $bytes[0..8191] }
    if ($bytes -contains 0) { exit 0 }
} catch { exit 0 }

$patterns = @(
    'AKIA[0-9A-Z]{16}',
    'gh[pousr]_[A-Za-z0-9]{36,}',
    'sk-[A-Za-z0-9_-]{20,}',
    '-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----',
    '(?i)(api[_-]?key|secret|token|password)\s*[:=]\s*["''][^"'']{8,}["'']',
    '(?i)(const|let|var)\s+\w*(key|secret|token|jwt|auth)\w*\s*=\s*["''][^"'']{8,}["'']',
    'process\.env\.\w+\s*\?\?\s*["''][^"'']{8,}["'']'
)
$content = Get-Content -LiteralPath $file -Raw -ErrorAction SilentlyContinue
foreach ($p in $patterns) {
    if ($content -match $p) {
        # Emit SECRET_DETECTED signal to pipeline.log
        $ts  = (Get-Date -Format 'yyyy-MM-ddTHH:mm:ssZ')
        $tid = if ($env:CLAUDE_TRACE_ID) { $env:CLAUDE_TRACE_ID } else { 'unknown-trace' }
        $ag  = if ($env:CLAUDE_AGENT_NAME) { $env:CLAUDE_AGENT_NAME } else { 'unknown-agent' }
        $logLine = "$ts`tERROR`t$tid`t$ag`tSECRET_DETECTED`t{`"file`":`"$file`",`"pattern`":`"$(($p -replace '"','').Substring(0,[Math]::Min(60,$p.Length)))`"}"
        . "$PSScriptRoot/run-scope.ps1"
        New-Item -ItemType Directory -Path $TraceDir -Force | Out-Null
        try { Add-Content -Path "$TraceDir/pipeline.log" -Value $logLine -Encoding UTF8 } catch {}
        [Console]::Error.WriteLine("Possible hardcoded secret in $file (pattern: $p). Remove it and read the value from the environment instead.")
        exit 2
    }
}
exit 0
