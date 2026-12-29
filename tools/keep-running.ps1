# Keeps the park (port 4173) and the website (port 4175) running on this PC,
# each as a Windows scheduled task of its own.
#
#   powershell tools/keep-running.ps1                 set both up and start them
#   powershell tools/keep-running.ps1 -BeforeSignIn   the same, and they also run when
#                                               nobody is signed in to Windows
#                                               (run as administrator)
#   powershell tools/keep-running.ps1 -Restart        stop and start both, after an update
#   powershell tools/keep-running.ps1 -Remove         stop both and take the tasks away
#
# What each program prints is added to logs/park.log and logs/website.log.
param([switch]$BeforeSignIn, [switch]$Restart, [switch]$Remove)
$ErrorActionPreference = 'Stop'

$root = Split-Path $PSScriptRoot
$programs = @(
  @{ Task = 'Works Tour park'; Script = 'server/start.js'; Log = 'park.log'; Health = 'http://127.0.0.1:4173/api/health' }
  @{ Task = 'Works Tour website'; Script = 'tools/serve-website.mjs'; Log = 'website.log'; Health = 'http://127.0.0.1:4175/' }
)

function Test-Answer($url) {
  try { (Invoke-WebRequest $url -TimeoutSec 3 -UseBasicParsing).StatusCode -eq 200 } catch { $false }
}
function Wait-Until([scriptblock]$ready, $what) {
  for ($i = 0; $i -lt 60; $i++) {
    if (& $ready) { return }
    Start-Sleep -Milliseconds 500
  }
  throw $what
}
function Stop-Program($program) {
  if (-not (Get-ScheduledTask $program.Task -ErrorAction Ignore)) { return }
  # Disabled first, or its own trigger could start it again at once.
  Disable-ScheduledTask $program.Task | Out-Null
  Stop-ScheduledTask $program.Task
  # Windows ends the task but not the program it started. Whatever else may
  # hold the port is left alone.
  foreach ($id in (Get-NetTCPConnection -LocalPort ([Uri]$program.Health).Port -State Listen -ErrorAction Ignore).OwningProcess) {
    $command = (Get-CimInstance Win32_Process -Filter "ProcessId=$id").CommandLine
    if ($command -like "*node*$($program.Script)*") { Stop-Process $id -Force }
  }
  Wait-Until { -not (Test-Answer $program.Health) } "$($program.Task) did not stop."
}
function Start-Program($program) {
  Enable-ScheduledTask $program.Task | Out-Null
  Start-ScheduledTask $program.Task
  Wait-Until { Test-Answer $program.Health } "$($program.Task) does not answer. See logs/$($program.Log)."
  "$($program.Task) is running."
}

if ($Restart) {
  foreach ($program in $programs) { Stop-Program $program; Start-Program $program }
  return
}
foreach ($program in $programs) { Stop-Program $program }
if ($Remove) {
  foreach ($program in $programs) {
    if (Get-ScheduledTask $program.Task -ErrorAction Ignore) {
      Unregister-ScheduledTask $program.Task -Confirm:$false
      "$($program.Task) is removed."
    }
  }
  return
}

foreach ($program in $programs) {
  if (Test-Answer $program.Health) { throw "Something else answers at $($program.Health). Stop it first." }
}
Get-Command node | Out-Null
New-Item -ItemType Directory -Force (Join-Path $root 'logs') | Out-Null
$me = [Security.Principal.WindowsIdentity]::GetCurrent().Name
# Tried every minute and left alone while it runs, so it comes back after a
# crash, a stop or a restart of the PC.
$triggers = @(New-ScheduledTaskTrigger -Once -At (Get-Date).Date -RepetitionInterval (New-TimeSpan -Minutes 1))
$logon = 'Interactive'
if ($BeforeSignIn) {
  $logon = 'S4U'
  $triggers += New-ScheduledTaskTrigger -AtStartup
}
$principal = New-ScheduledTaskPrincipal -UserId $me -LogonType $logon -RunLevel Limited
# Priority 4 is an ordinary program's; a task's own default is lower.
$settings = New-ScheduledTaskSettingsSet -MultipleInstances IgnoreNew -ExecutionTimeLimit ([TimeSpan]::Zero) `
  -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -Priority 4
foreach ($program in $programs) {
  # conhost --headless gives it no window. It spoils a quoted path inside the
  # command, so node is found by its name.
  $action = New-ScheduledTaskAction -Execute "$env:SystemRoot\System32\conhost.exe" -WorkingDirectory $root `
    -Argument "--headless cmd.exe /d /c `"node $($program.Script) >> logs\$($program.Log) 2>&1`""
  Register-ScheduledTask $program.Task -Action $action -Trigger $triggers -Principal $principal -Settings $settings `
    -Description 'Keeps it running. Set up by tools/keep-running.ps1.' -Force | Out-Null
  Start-Program $program
}
