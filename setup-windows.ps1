# AI Avatar Agent - Windows Setup Script
# This script helps set up the AI Avatar Agent on Windows Server with Docker Desktop

param(
    [switch]$SkipDockerCheck,
    [switch]$SkipBuild
)

Write-Host @"
╔═══════════════════════════════════════════════════════════╗
║      AI Avatar Agent - Windows Setup Script               ║
║      n8n AI Agent with Azure Avatar TTS                   ║
╚═══════════════════════════════════════════════════════════╝
"@ -ForegroundColor Cyan

# Function to check if running as Administrator
function Test-Administrator {
    $currentUser = [Security.Principal.WindowsIdentity]::GetCurrent()
    $principal = New-Object Security.Principal.WindowsPrincipal($currentUser)
    return $principal.IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
}

# Function to check prerequisites
function Test-Prerequisites {
    Write-Host "`nChecking prerequisites..." -ForegroundColor Yellow

    $allGood = $true

    # Check Docker
    if (-not $SkipDockerCheck) {
        Write-Host "  Checking Docker Desktop..." -NoNewline
        $dockerVersion = docker --version 2>$null
        if ($LASTEXITCODE -eq 0) {
            Write-Host " ✓" -ForegroundColor Green
            Write-Host "    Version: $dockerVersion" -ForegroundColor Gray
        } else {
            Write-Host " ✗" -ForegroundColor Red
            Write-Host "    Docker Desktop is not installed or not running" -ForegroundColor Red
            Write-Host "    Download from: https://www.docker.com/products/docker-desktop" -ForegroundColor Yellow
            $allGood = $false
        }

        # Check docker-compose
        Write-Host "  Checking docker-compose..." -NoNewline
        $composeVersion = docker-compose --version 2>$null
        if ($LASTEXITCODE -eq 0) {
            Write-Host " ✓" -ForegroundColor Green
            Write-Host "    Version: $composeVersion" -ForegroundColor Gray
        } else {
            Write-Host " ✗" -ForegroundColor Red
            Write-Host "    docker-compose is not available" -ForegroundColor Red
            $allGood = $false
        }
    }

    # Check if .env file exists
    Write-Host "  Checking .env configuration..." -NoNewline
    if (Test-Path ".env") {
        Write-Host " ✓" -ForegroundColor Green
    } else {
        Write-Host " ✗" -ForegroundColor Yellow
        Write-Host "    .env file not found. Will create from .env.example" -ForegroundColor Yellow
    }

    return $allGood
}

# Function to create .env from example
function Initialize-Environment {
    Write-Host "`nSetting up environment configuration..." -ForegroundColor Yellow

    if (-not (Test-Path ".env")) {
        if (Test-Path ".env.example") {
            Copy-Item ".env.example" ".env"
            Write-Host "  ✓ Created .env from .env.example" -ForegroundColor Green
            Write-Host "  ⚠ IMPORTANT: Edit .env and add your API keys!" -ForegroundColor Yellow
            Write-Host "    Required:" -ForegroundColor Yellow
            Write-Host "      - AZURE_SPEECH_KEY" -ForegroundColor Yellow
            Write-Host "      - AZURE_SPEECH_REGION" -ForegroundColor Yellow
            Write-Host "      - OPENAI_API_KEY" -ForegroundColor Yellow
            Write-Host "      - MICROSOFT_CLIENT_ID" -ForegroundColor Yellow
            Write-Host "      - MICROSOFT_CLIENT_SECRET" -ForegroundColor Yellow
            Write-Host "      - MICROSOFT_TENANT_ID" -ForegroundColor Yellow

            $edit = Read-Host "`nWould you like to edit .env now? (y/N)"
            if ($edit -eq "y" -or $edit -eq "Y") {
                notepad.exe .env
                Write-Host "  Waiting for notepad to close..." -ForegroundColor Gray
            }
        } else {
            Write-Host "  ✗ .env.example not found!" -ForegroundColor Red
            return $false
        }
    } else {
        Write-Host "  ✓ .env file already exists" -ForegroundColor Green
    }

    return $true
}

# Function to create directories
function Initialize-Directories {
    Write-Host "`nCreating required directories..." -ForegroundColor Yellow

    $dirs = @("logs", "n8n-workflows")

    foreach ($dir in $dirs) {
        if (-not (Test-Path $dir)) {
            New-Item -Path $dir -ItemType Directory -Force | Out-Null
            Write-Host "  ✓ Created $dir/" -ForegroundColor Green
        } else {
            Write-Host "  ✓ $dir/ already exists" -ForegroundColor Gray
        }
    }
}

# Function to build Docker images
function Build-DockerImages {
    if ($SkipBuild) {
        Write-Host "`nSkipping Docker build (--SkipBuild flag set)" -ForegroundColor Yellow
        return $true
    }

    Write-Host "`nBuilding Docker images..." -ForegroundColor Yellow
    Write-Host "  This may take 5-10 minutes on first run..." -ForegroundColor Gray

    $result = docker-compose build

    if ($LASTEXITCODE -eq 0) {
        Write-Host "  ✓ Docker images built successfully" -ForegroundColor Green
        return $true
    } else {
        Write-Host "  ✗ Failed to build Docker images" -ForegroundColor Red
        return $false
    }
}

# Function to start services
function Start-Services {
    Write-Host "`nStarting Docker containers..." -ForegroundColor Yellow

    $result = docker-compose up -d

    if ($LASTEXITCODE -eq 0) {
        Write-Host "  ✓ Containers started successfully" -ForegroundColor Green

        Write-Host "`nWaiting for services to be ready..." -ForegroundColor Yellow
        Write-Host "  This may take 1-2 minutes..." -ForegroundColor Gray
        Start-Sleep -Seconds 60

        return $true
    } else {
        Write-Host "  ✗ Failed to start containers" -ForegroundColor Red
        return $false
    }
}

# Function to check service health
function Test-ServiceHealth {
    Write-Host "`nChecking service health..." -ForegroundColor Yellow

    $services = @(
        @{Name="Main Application"; Url="http://localhost:3000/health"},
        @{Name="ChromaDB"; Url="http://localhost:8000/api/v1/heartbeat"},
        @{Name="n8n"; Url="http://localhost:5678/healthz"},
        @{Name="Outlook MCP"; Url="http://localhost:8001/health"},
        @{Name="SharePoint MCP"; Url="http://localhost:8002/health"},
        @{Name="OneDrive MCP"; Url="http://localhost:8003/health"}
    )

    $allHealthy = $true

    foreach ($service in $services) {
        Write-Host "  Testing $($service.Name)..." -NoNewline
        try {
            $response = Invoke-WebRequest -Uri $service.Url -UseBasicParsing -TimeoutSec 10 -ErrorAction Stop
            if ($response.StatusCode -eq 200) {
                Write-Host " ✓" -ForegroundColor Green
            } else {
                Write-Host " ✗ (Status: $($response.StatusCode))" -ForegroundColor Yellow
                $allHealthy = $false
            }
        } catch {
            Write-Host " ✗ (Not responding)" -ForegroundColor Red
            $allHealthy = $false
        }
    }

    return $allHealthy
}

# Function to display container status
function Show-ContainerStatus {
    Write-Host "`nContainer Status:" -ForegroundColor Yellow
    docker-compose ps
}

# Function to configure Windows Firewall
function Set-FirewallRules {
    if (-not (Test-Administrator)) {
        Write-Host "`n⚠ Skipping firewall configuration (requires Administrator)" -ForegroundColor Yellow
        return
    }

    Write-Host "`nConfiguring Windows Firewall..." -ForegroundColor Yellow

    $rules = @(
        @{Name="AI Avatar Agent - Main App"; Port=3000},
        @{Name="AI Avatar Agent - n8n"; Port=5678}
    )

    foreach ($rule in $rules) {
        $existingRule = Get-NetFirewallRule -DisplayName $rule.Name -ErrorAction SilentlyContinue

        if ($existingRule) {
            Write-Host "  ✓ Firewall rule '$($rule.Name)' already exists" -ForegroundColor Gray
        } else {
            try {
                New-NetFirewallRule -DisplayName $rule.Name `
                    -Direction Inbound `
                    -LocalPort $rule.Port `
                    -Protocol TCP `
                    -Action Allow `
                    -ErrorAction Stop | Out-Null
                Write-Host "  ✓ Created firewall rule for port $($rule.Port)" -ForegroundColor Green
            } catch {
                Write-Host "  ✗ Failed to create firewall rule: $_" -ForegroundColor Red
            }
        }
    }
}

# Function to display completion message
function Show-CompletionMessage {
    Write-Host @"

╔═══════════════════════════════════════════════════════════╗
║                  Setup Complete! 🎉                        ║
╚═══════════════════════════════════════════════════════════╝

Your AI Avatar Agent is now running!

Access URLs:
  📱 Main Application:    http://localhost:3000
  🎭 Avatar Interface:    http://localhost:3000/standalone
  📦 Iframe Widget:       http://localhost:3000/embed
  🔄 n8n Workflows:       http://localhost:5678
     (Username: admin, Password: admin - CHANGE THIS!)

Next Steps:
  1. Access http://localhost:5678 and change the default password
  2. Import workflows from n8n-workflows/ folder
  3. Test the avatar interface at http://localhost:3000/standalone

Useful Commands:
  View logs:      docker-compose logs -f
  Stop services:  docker-compose down
  Restart:        docker-compose restart
  Status:         docker-compose ps

For detailed documentation, see:
  - docs/DEPLOYMENT_WINDOWS.md
  - docs/ARCHITECTURE.md

Container Communication:
  All containers communicate via the 'agent-network' bridge network.
  Services can reach each other using container names:
    - chromadb:8000
    - n8n:5678
    - outlook-mcp:8001
    - sharepoint-mcp:8002
    - onedrive-mcp:8003

"@ -ForegroundColor Cyan
}

# Main execution
function Main {
    Write-Host "Starting setup process...`n" -ForegroundColor Cyan

    # Check if running in correct directory
    if (-not (Test-Path "docker-compose.yml")) {
        Write-Host "✗ Error: docker-compose.yml not found" -ForegroundColor Red
        Write-Host "  Please run this script from the project root directory" -ForegroundColor Yellow
        exit 1
    }

    # Check prerequisites
    $prereqsOk = Test-Prerequisites
    if (-not $prereqsOk -and -not $SkipDockerCheck) {
        Write-Host "`n✗ Prerequisites check failed. Please install missing software." -ForegroundColor Red
        exit 1
    }

    # Initialize environment
    $envOk = Initialize-Environment
    if (-not $envOk) {
        Write-Host "`n✗ Failed to initialize environment" -ForegroundColor Red
        exit 1
    }

    # Create directories
    Initialize-Directories

    # Configure firewall (if admin)
    Set-FirewallRules

    # Build Docker images
    $buildOk = Build-DockerImages
    if (-not $buildOk) {
        Write-Host "`n✗ Setup failed during Docker build" -ForegroundColor Red
        exit 1
    }

    # Start services
    $startOk = Start-Services
    if (-not $startOk) {
        Write-Host "`n✗ Setup failed during service startup" -ForegroundColor Red
        Write-Host "  Check logs with: docker-compose logs" -ForegroundColor Yellow
        exit 1
    }

    # Show container status
    Show-ContainerStatus

    # Check health
    $healthy = Test-ServiceHealth

    # Show completion message
    Show-CompletionMessage

    if (-not $healthy) {
        Write-Host "`n⚠ Warning: Some services are not responding yet." -ForegroundColor Yellow
        Write-Host "  This is normal for the first startup. Services may need more time." -ForegroundColor Yellow
        Write-Host "  Wait 2-3 minutes and check again with: docker-compose ps" -ForegroundColor Yellow
    }
}

# Run main function
Main
