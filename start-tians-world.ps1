$ErrorActionPreference = "Stop"
$ProjectDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$EnsureScript = Join-Path $ProjectDir "scripts\ensure-running.ps1"
& powershell.exe -NoProfile -ExecutionPolicy Bypass -File $EnsureScript -OpenBrowser
