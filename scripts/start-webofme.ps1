[CmdletBinding()]
param(
  [string]$DockerRuntimeDir,
  [switch]$SkipSite
)

$ErrorActionPreference = "Stop"
$DockerRuntimeDir = if ($DockerRuntimeDir) {
  $DockerRuntimeDir
} elseif (Test-Path -LiteralPath "D:\") {
  "D:\DockerRuntimeLocal"
} else {
  Join-Path ([Environment]::GetFolderPath("LocalApplicationData")) "WebOfMeDockerRuntime"
}
$projectDir = Split-Path -Parent $PSScriptRoot
$logDir = Join-Path $DockerRuntimeDir "WebOfMeLogs"

New-Item -ItemType Directory -Path $DockerRuntimeDir -Force | Out-Null
New-Item -ItemType Directory -Path $logDir -Force | Out-Null

$dockerCommand = Get-Command docker.exe -ErrorAction Stop
$dockerReady = $false

try {
  & $dockerCommand.Source info *> $null
  $dockerReady = $LASTEXITCODE -eq 0
} catch {
  $dockerReady = $false
}

if (-not $dockerReady) {
  $localAppData = [Environment]::GetFolderPath("LocalApplicationData")
  $dockerCandidates = @(
    (Join-Path $localAppData "Programs\DockerDesktop\Docker Desktop.exe"),
    (Join-Path $env:ProgramFiles "Docker\Docker\Docker Desktop.exe")
  )
  $dockerDesktop = $dockerCandidates | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1

  if (-not $dockerDesktop) {
    throw "Docker Desktop.exe was not found."
  }

  $originalLocalAppData = $env:LOCALAPPDATA
  try {
    $env:LOCALAPPDATA = $DockerRuntimeDir
    Start-Process -FilePath $dockerDesktop -WindowStyle Hidden
  } finally {
    $env:LOCALAPPDATA = $originalLocalAppData
  }

  $deadline = (Get-Date).AddMinutes(4)
  do {
    Start-Sleep -Seconds 3
    try {
      & $dockerCommand.Source info *> $null
      $dockerReady = $LASTEXITCODE -eq 0
    } catch {
      $dockerReady = $false
    }
  } while (-not $dockerReady -and (Get-Date) -lt $deadline)

  if (-not $dockerReady) {
    throw "Docker did not become ready within four minutes. Check $DockerRuntimeDir\Docker\log."
  }
}

& $dockerCommand.Source compose --project-directory $projectDir up -d postgres
if ($LASTEXITCODE -ne 0) {
  throw "The PostgreSQL container failed to start."
}

$containerId = (& $dockerCommand.Source compose --project-directory $projectDir ps -q postgres).Trim()
$deadline = (Get-Date).AddSeconds(60)
$databaseHealthy = $false
do {
  if ($containerId) {
    $health = (& $dockerCommand.Source inspect --format "{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}" $containerId 2>$null).Trim()
    $databaseHealthy = $health -eq "healthy"
  }
  if (-not $databaseHealthy) { Start-Sleep -Seconds 2 }
} while (-not $databaseHealthy -and (Get-Date) -lt $deadline)

if (-not $databaseHealthy) {
  throw "PostgreSQL did not become healthy within one minute."
}

if (-not $SkipSite) {
  $siteIsRunning = [bool](Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue)
  if (-not $siteIsRunning) {
    $npmCommand = Get-Command npm.cmd -ErrorAction Stop
    $startSite = @{
      FilePath = $npmCommand.Source
      ArgumentList = @("run", "dev", "--", "-H", "0.0.0.0")
      WorkingDirectory = $projectDir
      RedirectStandardOutput = (Join-Path $logDir "next.out.log")
      RedirectStandardError = (Join-Path $logDir "next.err.log")
      WindowStyle = "Hidden"
    }
    Start-Process @startSite

    $deadline = (Get-Date).AddSeconds(60)
    do {
      Start-Sleep -Seconds 2
      $siteIsRunning = [bool](Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue)
    } while (-not $siteIsRunning -and (Get-Date) -lt $deadline)
  }

  if (-not $siteIsRunning) {
    throw "The website did not start. Check $logDir."
  }
}

$wifiAddress = Get-NetIPAddress -AddressFamily IPv4 -InterfaceAlias "WLAN" -ErrorAction SilentlyContinue |
  Where-Object { $_.IPAddress -notlike "169.254*" } |
  Select-Object -First 1 -ExpandProperty IPAddress

Write-Host "Web of Me is ready." -ForegroundColor Green
Write-Host "Local: http://localhost:3000"
if ($wifiAddress) {
  Write-Host "Wi-Fi: http://${wifiAddress}:3000"
}
