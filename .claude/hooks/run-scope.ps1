# Dot-sourced by the logging hooks: `. "$PSScriptRoot/run-scope.ps1"`.
# Sets $TraceDir to the active run's trace folder (CLAUDE_RUN_ID, e.g. run-02), or the legacy
# 'docs/traces'. A malformed id falls back to legacy so a logging hook can never fail on it;
# validate-agent-output.ps1 is the hook that rejects a bad id.
$TraceDir = if ($env:CLAUDE_RUN_ID -cmatch '^run-[0-9]{2,}$') { "docs/runs/$($env:CLAUDE_RUN_ID)/traces" } else { 'docs/traces' }
