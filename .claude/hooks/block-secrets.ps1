# PreToolUse hook: block access to secret files. Exit code 2 = block and tell Claude why.
$raw = [Console]::In.ReadToEnd()
try { $data = $raw | ConvertFrom-Json } catch { exit 0 }

$ti = $data.tool_input
$targets = @($ti.file_path, $ti.path, $ti.command) | Where-Object { $_ }
$pattern = '(^|[\\/\s"''])(\.env(\.[\w-]+)?|[\w.-]*\.(pem|key|pfx|p12)|id_rsa|credentials\.json|secrets?[\\/])'

foreach ($t in $targets) {
    if ($t -match $pattern -and $t -notmatch '\.env\.(example|sample)') {
        [Console]::Error.WriteLine("Blocked: '$t' looks like a secret/credential file. Secrets must never be read, written or printed.")
        exit 2
    }
}
exit 0
