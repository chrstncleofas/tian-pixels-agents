param(
  [switch]$OpenBrowser,
  [switch]$Direct
)

$ErrorActionPreference = "Stop"
$ProjectDir = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)

function Test-WorldPort {
  try {
    $client = New-Object System.Net.Sockets.TcpClient
    $iar = $client.BeginConnect("127.0.0.1", 4173, $null, $null)
    $ok = $iar.AsyncWaitHandle.WaitOne(250, $false)
    if ($ok -and $client.Connected) {
      $client.EndConnect($iar)
      $client.Close()
      return $true
    }
    $client.Close()
  } catch {
  }
  return $false
}

if (-not (Test-WorldPort)) {
  $DistIndex = Join-Path $ProjectDir "dist\index.html"
  if (-not (Test-Path $DistIndex)) {
    Push-Location $ProjectDir
    try {
      & npm.cmd run build | Out-Null
    } finally {
      Pop-Location
    }
  }

  $task = if (-not $Direct) { Get-ScheduledTask -TaskName "TiansWorldAgent" -ErrorAction SilentlyContinue } else { $null }
  if ($task) {
    Start-ScheduledTask -TaskName "TiansWorldAgent"
  } else {
    $TsxCli = Join-Path $ProjectDir "node_modules\tsx\dist\cli.mjs"
    if (Test-Path $TsxCli) {
      Start-Process -FilePath "node" -ArgumentList "`"$TsxCli`"", "server/index.ts", "--prod" -WorkingDirectory $ProjectDir -WindowStyle Hidden
    } else {
      Start-Process -FilePath "npm.cmd" -ArgumentList "run", "start" -WorkingDirectory $ProjectDir -WindowStyle Hidden
    }
  }

  for ($i = 0; $i -lt 20; $i++) {
    Start-Sleep -Milliseconds 250
    if (Test-WorldPort) { break }
  }
}

if ($OpenBrowser) {
  Start-Process "http://localhost:4173"
}
