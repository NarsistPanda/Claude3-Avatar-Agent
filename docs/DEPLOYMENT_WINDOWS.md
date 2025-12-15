# Windows Server Deployment Guide

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [System Requirements](#system-requirements)
3. [Installation Steps](#installation-steps)
4. [Configuration](#configuration)
5. [Container Communication](#container-communication)
6. [Windows Firewall Setup](#windows-firewall-setup)
7. [Backup & Recovery](#backup--recovery)
8. [Monitoring & Maintenance](#monitoring--maintenance)
9. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### Required Software

#### 1. **Windows Server**
- Windows Server 2019 or later (recommended: Windows Server 2022)
- Windows 10/11 Pro (for development/testing)

#### 2. **Docker Desktop for Windows**

Download and install Docker Desktop:
```powershell
# Download Docker Desktop from:
# https://www.docker.com/products/docker-desktop

# Or using winget (Windows Package Manager)
winget install Docker.DockerDesktop

# After installation, restart your computer
```

**Docker Desktop Settings**:
- Enable WSL 2 backend (recommended)
- Allocate resources:
  - Memory: At least 8 GB (16 GB recommended)
  - CPUs: At least 4 cores
  - Disk: At least 50 GB

**Enable Docker Desktop on startup**:
1. Open Docker Desktop
2. Go to Settings → General
3. Check "Start Docker Desktop when you log in"

#### 3. **Git for Windows**

```powershell
# Download from: https://git-scm.com/download/win

# Or using winget
winget install Git.Git

# Verify installation
git --version
```

#### 4. **Node.js (Optional - for development)**

```powershell
# Download from: https://nodejs.org

# Or using winget
winget install OpenJS.NodeJS.LTS

# Verify installation
node --version
npm --version
```

### Required Accounts & API Keys

1. **Azure Cognitive Services**
   - Sign up at: https://portal.azure.com
   - Create Speech Service resource
   - Copy: Speech Key and Region

2. **OpenAI API**
   - Sign up at: https://platform.openai.com
   - Generate API key
   - Ensure sufficient credits

3. **Microsoft 365 / Azure AD**
   - App Registration in Azure Portal
   - Required permissions:
     - Mail.Read, Mail.Send
     - Calendars.ReadWrite
     - Files.ReadWrite.All
     - Sites.Read.All
   - Copy: Client ID, Client Secret, Tenant ID

---

## System Requirements

### Minimum Requirements

- **OS**: Windows Server 2019 or Windows 10/11 Pro
- **CPU**: 4 cores
- **RAM**: 8 GB
- **Storage**: 50 GB SSD
- **Network**: 100 Mbps
- **Docker Desktop**: Latest stable version

### Recommended for Production

- **OS**: Windows Server 2022
- **CPU**: 8 cores
- **RAM**: 16 GB
- **Storage**: 200 GB SSD (RAID 1)
- **Network**: 1 Gbps
- **Docker Desktop**: Latest stable version
- **Backup**: Daily automated backups

### Network Ports

| Port | Service | Protocol | Purpose |
|------|---------|----------|---------|
| 3000 | Main App | HTTP/WS | API & WebSocket |
| 5678 | n8n | HTTP | Workflow automation |
| 8000 | ChromaDB | HTTP | Vector database |
| 8001 | Outlook MCP | HTTP | Outlook integration |
| 8002 | SharePoint MCP | HTTP | SharePoint integration |
| 8003 | OneDrive MCP | HTTP | OneDrive integration |

**Note**: All these ports are for local container communication. Only port 3000 needs to be exposed externally (optionally via reverse proxy).

---

## Installation Steps

### Step 1: Install Docker Desktop

1. **Download Docker Desktop**:
   - Visit: https://www.docker.com/products/docker-desktop
   - Download Docker Desktop for Windows
   - Run the installer

2. **Configure Docker Desktop**:
   - Launch Docker Desktop
   - Go to Settings (gear icon)
   - **General**:
     - ✅ Use WSL 2 based engine
     - ✅ Start Docker Desktop when you log in
   - **Resources**:
     - Memory: 8 GB minimum (16 GB recommended)
     - CPUs: 4 minimum (8 recommended)
     - Disk image size: 60 GB minimum
   - Click "Apply & Restart"

3. **Verify Docker Installation**:
   ```powershell
   # Open PowerShell as Administrator
   docker --version
   docker-compose --version

   # Test Docker
   docker run hello-world
   ```

### Step 2: Create Installation Directory

```powershell
# Open PowerShell as Administrator

# Create installation directory
New-Item -Path "C:\AIAvatarAgent" -ItemType Directory -Force
Set-Location C:\AIAvatarAgent

# Verify
Get-Location
```

### Step 3: Clone Repository

```powershell
# Clone the repository
git clone <repository-url> .

# Verify files
Get-ChildItem

# Expected output: docker-compose.yml, src/, frontend/, etc.
```

### Step 4: Configure Environment Variables

```powershell
# Copy example environment file
Copy-Item .env.example .env

# Edit .env file using Notepad
notepad .env
```

**Required Environment Variables**:

```env
# Server Configuration
PORT=3000
NODE_ENV=production

# Azure Cognitive Services
AZURE_SPEECH_KEY=your_azure_speech_key_here
AZURE_SPEECH_REGION=eastus
AZURE_AVATAR_CHARACTER=lisa
AZURE_AVATAR_STYLE=casual

# OpenAI Configuration
OPENAI_API_KEY=sk-your_openai_key_here
OPENAI_MODEL=gpt-4-turbo-preview

# Vector Database (use container names)
CHROMA_HOST=chromadb
CHROMA_PORT=8000

# n8n Configuration (use container names)
N8N_WEBHOOK_URL=http://n8n:5678/webhook
N8N_API_KEY=your_n8n_api_key_here

# Microsoft MCP Configuration
MICROSOFT_CLIENT_ID=your_client_id_here
MICROSOFT_CLIENT_SECRET=your_client_secret_here
MICROSOFT_TENANT_ID=your_tenant_id_here

# MCP Endpoints (use container names for inter-container communication)
OUTLOOK_MCP_ENDPOINT=http://outlook-mcp:8001
SHAREPOINT_MCP_ENDPOINT=http://sharepoint-mcp:8002
ONEDRIVE_MCP_ENDPOINT=http://onedrive-mcp:8003

# CORS Configuration (adjust for your domain)
ALLOWED_ORIGINS=http://localhost:3000,http://your-server-ip:3000

# Logging
LOG_LEVEL=info
```

**Important Notes**:
- Replace all `your_*_here` values with actual credentials
- For `CHROMA_HOST`, `OUTLOOK_MCP_ENDPOINT`, etc., use container service names (e.g., `chromadb`, `outlook-mcp`)
- Container names are automatically resolved by Docker's internal DNS

### Step 5: Build Docker Images

```powershell
# Build all services
docker-compose build

# This will take 5-10 minutes on first run

# Verify images were created
docker images | Select-String "n8n-agent"
```

Expected output:
```
n8n-agent-app            latest
n8n-agent-outlook-mcp    latest
n8n-agent-sharepoint-mcp latest
n8n-agent-onedrive-mcp   latest
```

### Step 6: Start All Services

```powershell
# Start all containers in detached mode
docker-compose up -d

# Wait for services to start (about 1-2 minutes)
Start-Sleep -Seconds 60

# Check container status
docker-compose ps

# View logs
docker-compose logs -f
```

**Expected Container Status**:
```
NAME                        STATUS              PORTS
n8n-agent-app              Up (healthy)        0.0.0.0:3000->3000/tcp
n8n-agent-chromadb         Up (healthy)        0.0.0.0:8000->8000/tcp
n8n-agent-orchestrator     Up (healthy)        0.0.0.0:5678->5678/tcp
n8n-agent-outlook-mcp      Up (healthy)        0.0.0.0:8001->8001/tcp
n8n-agent-sharepoint-mcp   Up (healthy)        0.0.0.0:8002->8002/tcp
n8n-agent-onedrive-mcp     Up (healthy)        0.0.0.0:8003->8003/tcp
```

### Step 7: Verify Installation

```powershell
# Test main application
Invoke-WebRequest -Uri "http://localhost:3000/health" -UseBasicParsing

# Test ChromaDB
Invoke-WebRequest -Uri "http://localhost:8000/api/v1/heartbeat" -UseBasicParsing

# Test n8n
Invoke-WebRequest -Uri "http://localhost:5678/healthz" -UseBasicParsing

# Test MCP services
Invoke-WebRequest -Uri "http://localhost:8001/health" -UseBasicParsing
Invoke-WebRequest -Uri "http://localhost:8002/health" -UseBasicParsing
Invoke-WebRequest -Uri "http://localhost:8003/health" -UseBasicParsing
```

All requests should return status 200 (OK).

### Step 8: Access the Application

Open your web browser and navigate to:

- **Main Application**: http://localhost:3000
- **n8n Interface**: http://localhost:5678 (username: admin, password: admin)
- **Avatar UI**: http://localhost:3000/standalone
- **Iframe Widget Demo**: http://localhost:3000/embed

---

## Configuration

### Container Communication

The docker-compose.yml is configured with a custom bridge network (`agent-network`) that allows all containers to communicate with each other using their service names.

**How it works**:

1. **Docker Bridge Network**: All containers are connected to `agent-network`
2. **DNS Resolution**: Docker provides automatic DNS resolution
3. **Service Names as Hostnames**: Containers can reach each other using service names
   - `chromadb` → resolves to ChromaDB container
   - `n8n` → resolves to n8n container
   - `outlook-mcp` → resolves to Outlook MCP container
   - `sharepoint-mcp` → resolves to SharePoint MCP container
   - `onedrive-mcp` → resolves to OneDrive MCP container
   - `agent-app` → resolves to Main Agent container

**Example**: When the agent-app needs to connect to ChromaDB, it uses:
```javascript
// Instead of localhost:8000, use:
const chromaUrl = "http://chromadb:8000"
```

**Verify Container Network**:
```powershell
# List networks
docker network ls

# Inspect agent-network
docker network inspect agent-network

# Test connectivity from agent-app to chromadb
docker exec n8n-agent-app ping -c 4 chromadb
docker exec n8n-agent-app wget --spider http://chromadb:8000/api/v1/heartbeat
```

### n8n Setup

1. **Access n8n**:
   ```
   http://localhost:5678
   ```

2. **Login**:
   - Username: `admin`
   - Password: `admin`
   - **⚠️ Change password immediately!**

3. **Change Password**:
   - Settings → Users → Change Password

4. **Import Workflows**:
   - Workflows → Import from File
   - Navigate to: `C:\AIAvatarAgent\n8n-workflows\`
   - Import:
     - `agent-orchestration-workflow.json`
     - `research-automation-workflow.json`

5. **Configure Credentials**:
   - Settings → Credentials → Add Credential
   - Add:
     - OpenAI API credentials
     - Microsoft Graph credentials (if using M365 nodes)

6. **Activate Workflows**:
   - Go to each imported workflow
   - Click "Active" toggle

### Docker Desktop Configuration

**Increase Resources (if needed)**:

1. Open Docker Desktop
2. Settings → Resources → Advanced
3. Adjust:
   - Memory: 16 GB (for production)
   - CPUs: 8 cores
   - Swap: 2 GB
   - Disk image size: 100 GB
4. Click "Apply & Restart"

**File Sharing**:

Docker Desktop automatically shares drives. To verify:
1. Settings → Resources → File Sharing
2. Ensure `C:\` is shared

---

## Windows Firewall Setup

### Allow Inbound Connections

```powershell
# Run PowerShell as Administrator

# Allow port 3000 (Main Application)
New-NetFirewallRule -DisplayName "AI Avatar Agent - Main App" -Direction Inbound -LocalPort 3000 -Protocol TCP -Action Allow

# Allow port 5678 (n8n) - Optional, for remote access
New-NetFirewallRule -DisplayName "AI Avatar Agent - n8n" -Direction Inbound -LocalPort 5678 -Protocol TCP -Action Allow

# Verify rules
Get-NetFirewallRule -DisplayName "AI Avatar Agent*" | Select-Object DisplayName, Enabled, Direction
```

### Allow Docker Desktop

Docker Desktop should automatically configure firewall rules. Verify:

```powershell
Get-NetFirewallRule -DisplayName "*Docker*" | Select-Object DisplayName, Enabled
```

### Remote Access Configuration

If accessing from other machines on the network:

1. **Allow in Windows Firewall** (see above)
2. **Update ALLOWED_ORIGINS** in `.env`:
   ```env
   ALLOWED_ORIGINS=http://localhost:3000,http://your-server-ip:3000,http://your-domain.com
   ```
3. **Restart containers**:
   ```powershell
   docker-compose restart agent-app
   ```

---

## Backup & Recovery

### Automated Backup Script (PowerShell)

Create `C:\AIAvatarAgent\backup.ps1`:

```powershell
# AI Avatar Agent Backup Script for Windows

$BackupDir = "C:\AIAvatarAgent\Backups"
$Date = Get-Date -Format "yyyyMMdd_HHmmss"
$ProjectDir = "C:\AIAvatarAgent"

# Create backup directory
New-Item -Path $BackupDir -ItemType Directory -Force | Out-Null

Write-Host "Starting backup at $Date..."

# Stop containers
Write-Host "Stopping containers..."
Set-Location $ProjectDir
docker-compose down

# Backup Docker volumes
Write-Host "Backing up Docker volumes..."

# Export ChromaDB data
docker run --rm -v n8n-agent-chromadb-data:/source -v ${BackupDir}:/backup alpine tar czf /backup/chroma_${Date}.tar.gz -C /source .

# Export n8n data
docker run --rm -v n8n-agent-n8n-data:/source -v ${BackupDir}:/backup alpine tar czf /backup/n8n_${Date}.tar.gz -C /source .

# Backup logs
if (Test-Path "$ProjectDir\logs") {
    Compress-Archive -Path "$ProjectDir\logs\*" -DestinationPath "$BackupDir\logs_${Date}.zip" -Force
}

# Backup environment configuration
Copy-Item "$ProjectDir\.env" "$BackupDir\env_${Date}.backup"

# Backup n8n workflows
if (Test-Path "$ProjectDir\n8n-workflows") {
    Compress-Archive -Path "$ProjectDir\n8n-workflows\*" -DestinationPath "$BackupDir\workflows_${Date}.zip" -Force
}

# Start containers
Write-Host "Starting containers..."
docker-compose up -d

# Cleanup old backups (keep last 30 days)
Get-ChildItem -Path $BackupDir -Recurse | Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-30) } | Remove-Item -Force

Write-Host "Backup completed: $Date"
Write-Host "Backup location: $BackupDir"
```

**Schedule Backup**:

```powershell
# Create scheduled task (runs daily at 2 AM)
$Action = New-ScheduledTaskAction -Execute "PowerShell.exe" -Argument "-ExecutionPolicy Bypass -File C:\AIAvatarAgent\backup.ps1"
$Trigger = New-ScheduledTaskTrigger -Daily -At 2am
$Principal = New-ScheduledTaskPrincipal -UserId "SYSTEM" -LogonType ServiceAccount -RunLevel Highest
$Settings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries

Register-ScheduledTask -TaskName "AI Avatar Agent Backup" -Action $Action -Trigger $Trigger -Principal $Principal -Settings $Settings

# Verify scheduled task
Get-ScheduledTask -TaskName "AI Avatar Agent Backup"
```

### Manual Backup

```powershell
# Navigate to project directory
Set-Location C:\AIAvatarAgent

# Run backup script
.\backup.ps1
```

### Recovery Procedure

```powershell
$BackupDate = "20240115_140000"  # Replace with your backup date
$BackupDir = "C:\AIAvatarAgent\Backups"
$ProjectDir = "C:\AIAvatarAgent"

# Stop all containers
Set-Location $ProjectDir
docker-compose down

# Remove existing volumes
docker volume rm n8n-agent-chromadb-data
docker volume rm n8n-agent-n8n-data

# Recreate volumes
docker volume create n8n-agent-chromadb-data
docker volume create n8n-agent-n8n-data

# Restore ChromaDB data
docker run --rm -v n8n-agent-chromadb-data:/target -v ${BackupDir}:/backup alpine sh -c "cd /target && tar xzf /backup/chroma_${BackupDate}.tar.gz"

# Restore n8n data
docker run --rm -v n8n-agent-n8n-data:/target -v ${BackupDir}:/backup alpine sh -c "cd /target && tar xzf /backup/n8n_${BackupDate}.tar.gz"

# Restore environment configuration
Copy-Item "$BackupDir\env_${BackupDate}.backup" "$ProjectDir\.env"

# Restore workflows
if (Test-Path "$BackupDir\workflows_${BackupDate}.zip") {
    Expand-Archive -Path "$BackupDir\workflows_${BackupDate}.zip" -DestinationPath "$ProjectDir\n8n-workflows" -Force
}

# Start containers
docker-compose up -d

Write-Host "Recovery completed. Please verify all services are running."
docker-compose ps
```

---

## Monitoring & Maintenance

### Health Monitoring Script

Create `C:\AIAvatarAgent\health-check.ps1`:

```powershell
# Health Check Script for AI Avatar Agent

Write-Host "AI Avatar Agent Health Check" -ForegroundColor Cyan
Write-Host "=============================" -ForegroundColor Cyan

# Check Docker Desktop
Write-Host "`nChecking Docker Desktop..." -ForegroundColor Yellow
$dockerStatus = docker info 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host "✓ Docker Desktop is running" -ForegroundColor Green
} else {
    Write-Host "✗ Docker Desktop is not running" -ForegroundColor Red
    exit 1
}

# Check containers
Write-Host "`nChecking containers..." -ForegroundColor Yellow
$containers = @(
    @{Name="n8n-agent-app"; Port=3000; Endpoint="/health"},
    @{Name="n8n-agent-chromadb"; Port=8000; Endpoint="/api/v1/heartbeat"},
    @{Name="n8n-agent-orchestrator"; Port=5678; Endpoint="/healthz"},
    @{Name="n8n-agent-outlook-mcp"; Port=8001; Endpoint="/health"},
    @{Name="n8n-agent-sharepoint-mcp"; Port=8002; Endpoint="/health"},
    @{Name="n8n-agent-onedrive-mcp"; Port=8003; Endpoint="/health"}
)

foreach ($container in $containers) {
    $status = docker inspect -f '{{.State.Status}}' $container.Name 2>$null

    if ($status -eq "running") {
        # Test HTTP endpoint
        try {
            $response = Invoke-WebRequest -Uri "http://localhost:$($container.Port)$($container.Endpoint)" -UseBasicParsing -TimeoutSec 5
            if ($response.StatusCode -eq 200) {
                Write-Host "✓ $($container.Name) is healthy" -ForegroundColor Green
            } else {
                Write-Host "⚠ $($container.Name) is running but unhealthy" -ForegroundColor Yellow
            }
        } catch {
            Write-Host "⚠ $($container.Name) is running but not responding" -ForegroundColor Yellow
        }
    } else {
        Write-Host "✗ $($container.Name) is not running" -ForegroundColor Red
    }
}

# Check disk space
Write-Host "`nChecking disk space..." -ForegroundColor Yellow
$drive = Get-PSDrive C
$freeSpaceGB = [math]::Round($drive.Free / 1GB, 2)
$usedSpaceGB = [math]::Round($drive.Used / 1GB, 2)
$totalSpaceGB = [math]::Round(($drive.Free + $drive.Used) / 1GB, 2)
$percentUsed = [math]::Round(($usedSpaceGB / $totalSpaceGB) * 100, 2)

Write-Host "C: Drive - Used: $usedSpaceGB GB / $totalSpaceGB GB ($percentUsed%)" -ForegroundColor Cyan

if ($percentUsed -gt 90) {
    Write-Host "⚠ Warning: Disk space is critically low!" -ForegroundColor Red
} elseif ($percentUsed -gt 80) {
    Write-Host "⚠ Warning: Disk space is running low" -ForegroundColor Yellow
} else {
    Write-Host "✓ Disk space is adequate" -ForegroundColor Green
}

# Check memory
Write-Host "`nChecking memory usage..." -ForegroundColor Yellow
$mem = Get-WmiObject -Class Win32_OperatingSystem
$totalMem = [math]::Round($mem.TotalVisibleMemorySize / 1MB, 2)
$freeMem = [math]::Round($mem.FreePhysicalMemory / 1MB, 2)
$usedMem = $totalMem - $freeMem
$percentMemUsed = [math]::Round(($usedMem / $totalMem) * 100, 2)

Write-Host "Memory - Used: $usedMem GB / $totalMem GB ($percentMemUsed%)" -ForegroundColor Cyan

if ($percentMemUsed -gt 90) {
    Write-Host "⚠ Warning: Memory usage is high!" -ForegroundColor Yellow
}

Write-Host "`nHealth check completed" -ForegroundColor Cyan
```

**Schedule Health Check**:

```powershell
# Run every hour
$Action = New-ScheduledTaskAction -Execute "PowerShell.exe" -Argument "-ExecutionPolicy Bypass -File C:\AIAvatarAgent\health-check.ps1"
$Trigger = New-ScheduledTaskTrigger -Once -At (Get-Date) -RepetitionInterval (New-TimeSpan -Hours 1) -RepetitionDuration ([TimeSpan]::MaxValue)
$Principal = New-ScheduledTaskPrincipal -UserId "SYSTEM" -LogonType ServiceAccount -RunLevel Highest

Register-ScheduledTask -TaskName "AI Avatar Agent Health Check" -Action $Action -Trigger $Trigger -Principal $Principal
```

### View Logs

```powershell
# View all logs
docker-compose logs -f

# View specific service logs
docker-compose logs -f agent-app
docker-compose logs -f chromadb
docker-compose logs -f n8n
docker-compose logs -f outlook-mcp

# View last 100 lines
docker-compose logs --tail=100 agent-app

# Save logs to file
docker-compose logs > "C:\AIAvatarAgent\logs\docker-logs-$(Get-Date -Format 'yyyyMMdd-HHmmss').txt"
```

### Container Management

```powershell
# Restart all services
docker-compose restart

# Restart specific service
docker-compose restart agent-app

# Stop all services
docker-compose down

# Start all services
docker-compose up -d

# Rebuild and restart
docker-compose up -d --build

# View container resource usage
docker stats

# Clean up unused resources
docker system prune -a --volumes
```

---

## Troubleshooting

### Docker Desktop Not Starting

**Issue**: Docker Desktop fails to start

**Solutions**:

1. **Enable Virtualization in BIOS**:
   - Restart computer
   - Enter BIOS (usually F2, F10, or Del key)
   - Enable Intel VT-x or AMD-V
   - Save and exit

2. **Enable WSL 2**:
   ```powershell
   # Run as Administrator
   wsl --install
   wsl --set-default-version 2

   # Restart computer
   ```

3. **Check Hyper-V** (for non-WSL mode):
   ```powershell
   # Enable Hyper-V
   Enable-WindowsOptionalFeature -Online -FeatureName Microsoft-Hyper-V -All

   # Restart computer
   ```

4. **Reset Docker Desktop**:
   - Right-click Docker Desktop icon in system tray
   - Troubleshoot → Reset to factory defaults

### Containers Not Communicating

**Issue**: Agent app cannot connect to ChromaDB, n8n, or MCP services

**Check**:

```powershell
# Verify all containers are on the same network
docker network inspect agent-network

# Test DNS resolution
docker exec n8n-agent-app ping -c 4 chromadb
docker exec n8n-agent-app nslookup chromadb

# Test HTTP connectivity
docker exec n8n-agent-app wget --spider http://chromadb:8000/api/v1/heartbeat
docker exec n8n-agent-app wget --spider http://n8n:5678/healthz
```

**Solutions**:

1. **Restart Docker Network**:
   ```powershell
   docker-compose down
   docker network rm agent-network
   docker-compose up -d
   ```

2. **Check Environment Variables**:
   ```powershell
   # Verify agent-app is using correct hostnames
   docker exec n8n-agent-app env | Select-String "CHROMA_HOST|MCP_ENDPOINT"

   # Should show:
   # CHROMA_HOST=chromadb
   # OUTLOOK_MCP_ENDPOINT=http://outlook-mcp:8001
   # etc.
   ```

### Port Already in Use

**Issue**: Error starting containers - port already allocated

**Check which process is using the port**:

```powershell
# Check port 3000
Get-NetTCPConnection -LocalPort 3000 -State Listen

# Check all required ports
@(3000, 5678, 8000, 8001, 8002, 8003) | ForEach-Object {
    $conn = Get-NetTCPConnection -LocalPort $_ -State Listen -ErrorAction SilentlyContinue
    if ($conn) {
        Write-Host "Port $_ is in use by process ID: $($conn.OwningProcess)"
    }
}

# Get process name
Get-Process -Id <ProcessID>
```

**Solutions**:

1. **Stop conflicting process**:
   ```powershell
   Stop-Process -Id <ProcessID> -Force
   ```

2. **Change port in docker-compose.yml**:
   ```yaml
   ports:
     - "3001:3000"  # Use 3001 instead of 3000
   ```

### High Memory Usage

**Issue**: Docker Desktop using too much memory

**Solutions**:

1. **Limit Docker Memory**:
   - Docker Desktop → Settings → Resources
   - Set Memory limit (e.g., 8 GB)
   - Apply & Restart

2. **Restart Docker Desktop**:
   ```powershell
   # Close Docker Desktop
   Stop-Process -Name "Docker Desktop" -Force

   # Start Docker Desktop
   Start-Process "C:\Program Files\Docker\Docker\Docker Desktop.exe"
   ```

3. **Clean up unused resources**:
   ```powershell
   docker system prune -a --volumes
   ```

### ChromaDB Connection Failed

**Issue**: Agent app shows "Failed to initialize RAG service"

**Check**:

```powershell
# Test ChromaDB directly
Invoke-WebRequest -Uri "http://localhost:8000/api/v1/heartbeat" -UseBasicParsing

# Check ChromaDB logs
docker-compose logs chromadb

# Check if ChromaDB container is healthy
docker inspect n8n-agent-chromadb --format='{{.State.Health.Status}}'
```

**Solutions**:

1. **Restart ChromaDB**:
   ```powershell
   docker-compose restart chromadb
   ```

2. **Clear ChromaDB data** (⚠️ This deletes all stored data):
   ```powershell
   docker-compose down
   docker volume rm n8n-agent-chromadb-data
   docker-compose up -d
   ```

### Azure/OpenAI API Errors

**Issue**: "Failed to get Azure Speech token" or "OpenAI API error"

**Check**:

1. **Verify credentials in .env**:
   ```powershell
   notepad C:\AIAvatarAgent\.env
   ```

2. **Test API keys**:
   ```powershell
   # Test OpenAI API
   $headers = @{
       "Authorization" = "Bearer YOUR_OPENAI_KEY"
   }
   Invoke-WebRequest -Uri "https://api.openai.com/v1/models" -Headers $headers -UseBasicParsing

   # Test Azure Speech Service
   $headers = @{
       "Ocp-Apim-Subscription-Key" = "YOUR_AZURE_KEY"
   }
   Invoke-WebRequest -Uri "https://YOUR_REGION.api.cognitive.microsoft.com/sts/v1.0/issuetoken" -Method POST -Headers $headers
   ```

3. **Restart agent-app**:
   ```powershell
   docker-compose restart agent-app
   ```

### View Container Logs

```powershell
# Real-time logs (all services)
docker-compose logs -f

# Logs for specific service
docker-compose logs -f agent-app

# Last 50 lines
docker-compose logs --tail=50 agent-app

# Since specific time
docker-compose logs --since="2024-01-15T10:00:00" agent-app

# Save logs to file
docker-compose logs > "C:\AIAvatarAgent\logs\debug-$(Get-Date -Format 'yyyyMMdd-HHmmss').log"
```

---

## Performance Tuning

### Docker Desktop Optimization

1. **File Sharing Performance**:
   - Use named volumes instead of bind mounts for better performance
   - Already configured in docker-compose.yml

2. **WSL 2 Backend**:
   - Ensure WSL 2 is enabled (Settings → General)
   - Better performance than Hyper-V

3. **Resource Allocation**:
   ```
   Memory: 16 GB (production)
   CPUs: 8 cores (production)
   Swap: 2 GB
   ```

### Windows Server Optimization

```powershell
# Disable unnecessary services
Set-Service -Name "Themes" -StartupType Disabled
Set-Service -Name "TabletInputService" -StartupType Disabled

# Set high-performance power plan
powercfg /setactive 8c5e7fda-e8bf-4a96-9a85-a6e23a8c635c

# Disable Windows Defender real-time scanning for Docker directories (if safe to do so)
Add-MpPreference -ExclusionPath "C:\AIAvatarAgent"
Add-MpPreference -ExclusionPath "C:\ProgramData\Docker"
```

---

## Security Best Practices

1. **Change Default Passwords**:
   ```powershell
   # Change n8n admin password immediately after first login
   ```

2. **Restrict Firewall Access**:
   ```powershell
   # Allow only specific IP ranges
   New-NetFirewallRule -DisplayName "AI Avatar Agent - Restricted" `
       -Direction Inbound -LocalPort 3000 -Protocol TCP -Action Allow `
       -RemoteAddress "192.168.1.0/24"
   ```

3. **Use Strong API Keys**:
   - Rotate API keys regularly
   - Never commit .env file to version control

4. **Enable HTTPS**:
   - Use IIS or nginx as reverse proxy
   - Install SSL certificate

5. **Regular Updates**:
   ```powershell
   # Update Docker images
   docker-compose pull
   docker-compose up -d

   # Update Windows
   Install-WindowsUpdate -AcceptAll -AutoReboot
   ```

---

## Support & Maintenance

### Maintenance Schedule

- **Daily**: Automated backups, health checks
- **Weekly**: Review logs, disk space cleanup
- **Monthly**: Update Docker images, security patches
- **Quarterly**: Full system review, performance optimization

### Quick Reference Commands

```powershell
# Start services
docker-compose up -d

# Stop services
docker-compose down

# Restart services
docker-compose restart

# View logs
docker-compose logs -f

# Check status
docker-compose ps

# Rebuild
docker-compose up -d --build

# Health check
.\health-check.ps1

# Backup
.\backup.ps1

# Clean up
docker system prune -a --volumes
```

### Get Help

- Check logs: `docker-compose logs -f`
- Run health check: `.\health-check.ps1`
- Docker Desktop logs: `C:\Users\<YourUsername>\AppData\Local\Docker\log.txt`
- Application logs: Managed by Docker volumes

---

## Appendix

### Useful PowerShell Commands

```powershell
# Check Windows version
[System.Environment]::OSVersion

# Check available memory
Get-WmiObject -Class Win32_ComputerSystem | Select-Object TotalPhysicalMemory

# Check CPU
Get-WmiObject -Class Win32_Processor | Select-Object Name, NumberOfCores

# Check disk space
Get-PSDrive C

# Test network connectivity
Test-NetConnection -ComputerName google.com -Port 443

# View Windows Firewall rules
Get-NetFirewallRule | Where-Object {$_.Enabled -eq $true}

# Docker Desktop status
Get-Process "*Docker Desktop*"
```

### Container Network Testing

```powershell
# From host to container
Invoke-WebRequest -Uri "http://localhost:3000/health" -UseBasicParsing

# From one container to another
docker exec n8n-agent-app wget --spider http://chromadb:8000/api/v1/heartbeat
docker exec n8n-agent-app curl http://n8n:5678/healthz
docker exec n8n-agent-app ping -c 4 outlook-mcp
```

### Environment Variables Reference

See `.env.example` for complete list of configuration options. Key variables:

- `CHROMA_HOST=chromadb` - Use container name, not localhost
- `OUTLOOK_MCP_ENDPOINT=http://outlook-mcp:8001` - Use container name
- `N8N_WEBHOOK_URL=http://n8n:5678/webhook` - Use container name

**Important**: Always use container service names for inter-container communication, not `localhost` or IP addresses.
