$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path

$packages = @(
  "services\eu-feed-service",
  "plugins\mehmet-eupulse-datasource",
  "plugins\mehmet-eupulse-map-panel",
  "plugins\mehmet-eupulse-timeline-panel",
  "plugins\mehmet-eupulse-convergence-panel"
)

foreach ($pkg in $packages) {
  Write-Host "`n=== Building & Testing $pkg ===" -ForegroundColor Cyan
  Set-Location (Join-Path $root $pkg)
  if (-not (Test-Path "node_modules")) {
    npm install
  }
  npm run build
  npm test
}

Set-Location $root
Write-Host "`nAll EU Pulse services and Grafana plugins built & tested successfully!" -ForegroundColor Green
Write-Host "Next: run 'docker compose up --build' and open http://localhost:3000" -ForegroundColor Yellow
