# AI Avatar Agent - Start Script for Windows
# Quick script to start all services

Write-Host @"
╔═══════════════════════════════════════════════════════════╗
║      AI Avatar Agent - Starting Services                  ║
╚═══════════════════════════════════════════════════════════╝
"@ -ForegroundColor Cyan

Write-Host "`nStarting Docker containers..." -ForegroundColor Yellow

# Start services
docker-compose up -d

if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ Services started successfully`n" -ForegroundColor Green

    Write-Host "Container Status:" -ForegroundColor Yellow
    docker-compose ps

    Write-Host @"

Services are starting up...
This may take 1-2 minutes for all services to be ready.

Access URLs:
  Main Application: http://localhost:3000
  n8n Workflows:    http://localhost:5678

Check logs with: docker-compose logs -f

"@ -ForegroundColor Cyan
} else {
    Write-Host "✗ Failed to start services" -ForegroundColor Red
    Write-Host "Check logs with: docker-compose logs" -ForegroundColor Yellow
}
