$ErrorActionPreference = "Stop"
$ScriptsDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$VbsPath = Join-Path $ScriptsDir "launch-hidden.vbs"
$EnsurePath = Join-Path $ScriptsDir "ensure-running.ps1"
$TaskName = "TiansWorldAgent"

$registered = $false
try {
  $action = New-ScheduledTaskAction -Execute "wscript.exe" -Argument "`"$VbsPath`""
  $trigger = New-ScheduledTaskTrigger -AtLogOn -User $env:USERNAME
  $settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 1)
  Register-ScheduledTask -TaskName $TaskName -Action $action -Trigger $trigger -Settings $settings -Description "Keep Tian's World Agent running silently in the background on localhost:4173" -Force | Out-Null
  $registered = $true
  Write-Output "Registered Windows Scheduled Task '$TaskName' (AtLogOn)."
} catch {
  Write-Warning "Scheduled Task registration failed ($($_.Exception.Message)); falling back to Startup folder."
}

if (-not $registered) {
  $StartupDir = [Environment]::GetFolderPath("Startup")
  $StartupTarget = Join-Path $StartupDir "TiansWorldAgent.vbs"
  Copy-Item -Path $VbsPath -Destination $StartupTarget -Force
  Write-Output "Installed Windows Startup launcher at '$StartupTarget'."
}

& powershell.exe -NoProfile -ExecutionPolicy Bypass -File $EnsurePath
Write-Output "Tian's World Agent is running on http://localhost:4173"
