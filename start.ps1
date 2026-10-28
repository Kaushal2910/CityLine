# CityLine — Bus Pass Renewal System · Windows start
#
#   .\start.ps1            H2 in-memory database (zero setup)
#   .\start.ps1 mysql      MySQL database (see README.md for the env vars)
#
# Backend  -> http://localhost:8080
# Frontend -> http://localhost:5173
param([string]$Profile = "h2")

$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

function Fail($message) {
    Write-Host "x $message" -ForegroundColor Red
    exit 1
}

# --- toolchain ---------------------------------------------------------------
$mvn = Get-Command mvn -ErrorAction SilentlyContinue
$mvnExe = if ($mvn) { $mvn.Source } else { $null }

if (-not $mvnExe) {
    $localMvn = Join-Path $PSScriptRoot "..\.tools\apache-maven-3.9.9\bin\mvn.cmd"
    if (Test-Path $localMvn) {
        $mvnExe = (Resolve-Path $localMvn).Path
        $localJdk = Join-Path $PSScriptRoot "..\.tools\jdk21"
        if (Test-Path $localJdk) { $env:JAVA_HOME = (Resolve-Path $localJdk).Path }
    }
}
if (-not $mvnExe) { Fail "Maven not found. Install Maven 3.9+ and JDK 21, then run this again." }

$java = Get-Command java -ErrorAction SilentlyContinue
if (-not $java -and -not $env:JAVA_HOME) { Fail "JDK 21 not found. Install it, or set JAVA_HOME." }

$npm = Get-Command npm -ErrorAction SilentlyContinue
if (-not $npm) { Fail "Node.js not found. Install Node 20+ (includes npm)." }

Write-Host "java : $((& java -version 2>&1 | Select-Object -First 1))"
Write-Host "maven: $mvnExe"
Write-Host "npm  : $((& npm --version))"

# --- dependencies ------------------------------------------------------------
if (-not (Test-Path (Join-Path $PSScriptRoot "frontend\node_modules"))) {
    Write-Host "-> installing frontend dependencies (first run)"
    Push-Location (Join-Path $PSScriptRoot "frontend")
    & npm install
    Pop-Location
}

# --- backend -----------------------------------------------------------------
$backendArgs = @("-q", "-B")
if ($Profile -eq "mysql") { $backendArgs += "-Dspring-boot.run.profiles=mysql" }
$backendArgs += "spring-boot:run"

Write-Host "-> starting backend (profile: $Profile)"
$backend = Start-Process -FilePath $mvnExe -ArgumentList $backendArgs `
    -WorkingDirectory (Join-Path $PSScriptRoot "backend") -PassThru -NoNewWindow

Write-Host "-> waiting for backend on http://localhost:8080"
$ready = $false
for ($i = 0; $i -lt 90; $i++) {
    try {
        $response = Invoke-WebRequest -Uri "http://localhost:8080/actuator/health" -UseBasicParsing -TimeoutSec 2
        if ($response.StatusCode -eq 200) { $ready = $true; break }
    } catch { Start-Sleep -Seconds 1 }
}
if (-not $ready) {
    Write-Host "! backend did not report healthy in 90s - check the log above" -ForegroundColor Yellow
} else {
    Write-Host "v backend ready"
}

# --- frontend ----------------------------------------------------------------
Write-Host "-> starting frontend on http://localhost:5173  (Ctrl+C to stop)"
try {
    Push-Location (Join-Path $PSScriptRoot "frontend")
    & npm run dev
} finally {
    Pop-Location
    if ($backend -and -not $backend.HasExited) {
        Write-Host "-> stopping backend"
        Stop-Process -Id $backend.Id -Force -ErrorAction SilentlyContinue
    }
}
