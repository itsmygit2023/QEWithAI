# Always run from the project root, whatever the caller's working directory is.
Set-Location (Split-Path (Split-Path $PSScriptRoot -Parent) -Parent)
# PreToolUse hook: block access to secret files. Also covers Grep and Glob tools.
# Exit code 2 = block and tell Claude why.
$raw = [Console]::In.ReadToEnd()
try { $data = $raw | ConvertFrom-Json } catch { exit 0 }

$ti = $data.tool_input
# Gather all path-like targets from the tool input
$targets = @($ti.file_path, $ti.path, $ti.command, $ti.pattern) | Where-Object { $_ }
$pattern = '(^|[\\/\s"''])(\.env(\.[\w-]+)?|[\w.-]*\.(pem|key|pfx|p12)|id_rsa|credentials\.json|secrets?[\\/])'

foreach ($t in $targets) {
    if ($t -match $pattern -and $t -notmatch '\.env\.(example|sample)') {
        # Emit SECRET_DETECTED signal to pipeline.log
        $ts  = (Get-Date -Format 'yyyy-MM-ddTHH:mm:ssZ')
        $tid = if ($env:CLAUDE_TRACE_ID) { $env:CLAUDE_TRACE_ID } else { 'unknown-trace' }
        $ag  = if ($env:CLAUDE_AGENT_NAME) { $env:CLAUDE_AGENT_NAME } else { 'unknown-agent' }
        $logLine = "$ts`tERROR`t$tid`t$ag`tSECRET_DETECTED`t{`"blocked_target`":`"$($t.Substring(0,[Math]::Min(120,$t.Length)))`",`"tool`":`"$($data.tool_name)`"}"
        . "$PSScriptRoot/run-scope.ps1"
        New-Item -ItemType Directory -Path $TraceDir -Force | Out-Null
        try { Add-Content -Path "$TraceDir/pipeline.log" -Value $logLine -Encoding UTF8 } catch {}
        [Console]::Error.WriteLine("Blocked: '$t' looks like a secret/credential file. Secrets must never be read, written or printed.")
        exit 2
    }
}
exit 0
