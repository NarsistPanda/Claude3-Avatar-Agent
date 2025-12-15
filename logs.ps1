# AI Avatar Agent - View Logs Script for Windows
# Quick script to view logs from all services

param(
    [string]$Service = "",
    [int]$Lines = 100,
    [switch]$Follow
)

Write-Host @"
╔═══════════════════════════════════════════════════════════╗
║      AI Avatar Agent - View Logs                          ║
╚═══════════════════════════════════════════════════════════╝
"@ -ForegroundColor Cyan

if ($Service) {
    Write-Host "`nShowing logs for: $Service" -ForegroundColor Yellow
    if ($Follow) {
        docker-compose logs -f $Service
    } else {
        docker-compose logs --tail=$Lines $Service
    }
} else {
    Write-Host "`nShowing logs for all services (last $Lines lines)" -ForegroundColor Yellow
    if ($Follow) {
        docker-compose logs -f
    } else {
        docker-compose logs --tail=$Lines
    }
}

Write-Host @"

Usage Examples:
  .\logs.ps1                           # View last 100 lines of all services
  .\logs.ps1 -Follow                   # Follow logs in real-time
  .\logs.ps1 -Service agent-app        # View logs for agent-app only
  .\logs.ps1 -Service chromadb -Follow # Follow chromadb logs
  .\logs.ps1 -Lines 500                # View last 500 lines

Available Services:
  agent-app, chromadb, n8n, outlook-mcp, sharepoint-mcp, onedrive-mcp

"@ -ForegroundColor Gray
