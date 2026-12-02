# PostToolUse hook: after Write/Edit, scan the file for hardcoded secrets. Exit 2 feeds the message back to Claude.
$raw = [Console]::In.ReadToEnd()
try { $data = $raw | ConvertFrom-Json } catch { exit 0 }

$file = $data.tool_input.file_path
if (-not $file -or -not (Test-Path -LiteralPath $file -PathType Leaf)) { exit 0 }

$patterns = @(
    'AKIA[0-9A-Z]{16}',
    'gh[pousr]_[A-Za-z0-9]{36,}',
    'sk-[A-Za-z0-9_-]{20,}',
    '-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----',
    '(?i)(api[_-]?key|secret|token|password)\s*[:=]\s*["''][^"'']{8,}["'']'
)
$content = Get-Content -LiteralPath $file -Raw -ErrorAction SilentlyContinue
foreach ($p in $patterns) {
    if ($content -match $p) {
        [Console]::Error.WriteLine("Possible hardcoded secret in $file (pattern: $p). Remove it and read it from the environment instead.")
        exit 2
    }
}
exit 0
