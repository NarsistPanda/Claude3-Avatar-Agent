# AI Avatar Agent - Stop Script for Windows
# Quick script to stop all services

Write-Host @"
╔═══════════════════════════════════════════════════════════╗
║      AI Avatar Agent - Stopping Services                  ║
╚═══════════════════════════════════════════════════════════╝
"@ -ForegroundColor Cyan

Write-Host "`nStopping Docker containers..." -ForegroundColor Yellow

# Stop services
docker-compose down

if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ Services stopped successfully" -ForegroundColor Green
} else {
    Write-Host "✗ Failed to stop services" -ForegroundColor Red
    Write-Host "Try forcing: docker-compose down -v" -ForegroundColor Yellow
}
