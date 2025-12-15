# AI Avatar Agent - Status Check Script for Windows
# Quick script to check status of all services

Write-Host @"
╔═══════════════════════════════════════════════════════════╗
║      AI Avatar Agent - Service Status                     ║
╚═══════════════════════════════════════════════════════════╝
"@ -ForegroundColor Cyan

# Container status
Write-Host "`nContainer Status:" -ForegroundColor Yellow
docker-compose ps

# Health checks
Write-Host "`nHealth Checks:" -ForegroundColor Yellow

$services = @(
    @{Name="Main Application"; Url="http://localhost:3000/health"},
    @{Name="ChromaDB"; Url="http://localhost:8000/api/v1/heartbeat"},
    @{Name="n8n"; Url="http://localhost:5678/healthz"},
    @{Name="Outlook MCP"; Url="http://localhost:8001/health"},
    @{Name="SharePoint MCP"; Url="http://localhost:8002/health"},
    @{Name="OneDrive MCP"; Url="http://localhost:8003/health"}
)

foreach ($service in $services) {
    Write-Host "  $($service.Name)..." -NoNewline
    try {
        $response = Invoke-WebRequest -Uri $service.Url -UseBasicParsing -TimeoutSec 5 -ErrorAction Stop
        if ($response.StatusCode -eq 200) {
            Write-Host " ✓ Healthy" -ForegroundColor Green
        } else {
            Write-Host " ⚠ Unhealthy (Status: $($response.StatusCode))" -ForegroundColor Yellow
        }
    } catch {
        Write-Host " ✗ Not responding" -ForegroundColor Red
    }
}

# Resource usage
Write-Host "`nResource Usage:" -ForegroundColor Yellow
docker stats --no-stream

Write-Host @"

Access URLs:
  Main Application: http://localhost:3000
  n8n Workflows:    http://localhost:5678

"@ -ForegroundColor Cyan
