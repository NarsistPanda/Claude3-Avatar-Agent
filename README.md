# n8n AI Agent with Azure Avatar TTS

An advanced AI agent system built with n8n orchestration, featuring Azure Avatar TTS interface, ReAct design pattern, RAG capabilities, and Microsoft 365 integrations.

## Features

- **Azure Avatar TTS Interface**: Interactive avatar with text-to-speech and speech-to-text capabilities
- **Advanced ReAct Pattern**: Reasoning and Acting agent design for complex task execution
- **RAG Capabilities**: Retrieval-Augmented Generation with local ChromaDB vector database
- **Deep Research Agent**: Agent-as-a-tool for comprehensive research tasks
- **Microsoft MCP Integrations**: Access to Outlook, SharePoint, and OneDrive via MCP protocol
- **Dual UI Options**:
  - Standalone branded web application
  - Embeddable iframe widget for existing pages

## Prerequisites

### For Linux/macOS:
- Node.js 18+ and npm
- Docker and Docker Compose
- Azure Cognitive Services account (for Avatar TTS)
- OpenAI API key
- Microsoft 365 account with appropriate permissions

### For Windows Server:
- Windows Server 2019+ or Windows 10/11 Pro
- Docker Desktop for Windows
- Azure Cognitive Services account (for Avatar TTS)
- OpenAI API key
- Microsoft 365 account with appropriate permissions

## Quick Start

### Linux/macOS

#### 1. Clone and Install

```bash
git clone <repository-url>
cd Claude3-Avatar-Agent
npm install
```

#### 2. Configure Environment

```bash
cp .env.example .env
# Edit .env with your credentials
```

#### 3. Start Services with Docker

```bash
docker-compose up -d
```

The application will be available at:
- Main UI: http://localhost:3000
- Avatar Interface: http://localhost:3000/standalone
- Iframe Widget: http://localhost:3000/embed
- n8n: http://localhost:5678 (username: admin, password: admin)

### Windows Server

#### 1. Install Docker Desktop

Download and install Docker Desktop from: https://www.docker.com/products/docker-desktop

Configure Docker Desktop:
- Memory: 8 GB minimum (16 GB recommended)
- CPUs: 4 minimum (8 recommended)
- Enable WSL 2 backend (recommended)

#### 2. Clone Repository

```powershell
# Open PowerShell as Administrator
New-Item -Path "C:\AIAvatarAgent" -ItemType Directory -Force
Set-Location C:\AIAvatarAgent
git clone <repository-url> .
```

#### 3. Run Setup Script

```powershell
# Automated setup (recommended)
.\setup-windows.ps1

# Or manual setup:
# Copy environment file
Copy-Item .env.example .env
notepad .env  # Edit with your credentials

# Build and start services
docker-compose build
docker-compose up -d
```

#### 4. Quick Management Scripts

```powershell
# Start services
.\start.ps1

# Stop services
.\stop.ps1

# Check status
.\status.ps1

# View logs
.\logs.ps1
```

The application will be available at:
- Main UI: http://localhost:3000
- Avatar Interface: http://localhost:3000/standalone
- Iframe Widget: http://localhost:3000/embed
- n8n: http://localhost:5678 (username: admin, password: admin)

### Container Communication

All services (main app, ChromaDB, n8n, MCP servers) run in Docker containers on a shared network called `agent-network`. Containers communicate using their service names:

- `chromadb:8000` - ChromaDB vector database
- `n8n:5678` - n8n workflow automation
- `outlook-mcp:8001` - Outlook MCP server
- `sharepoint-mcp:8002` - SharePoint MCP server
- `onedrive-mcp:8003` - OneDrive MCP server

This configuration works seamlessly on both Linux and Windows with Docker Desktop.

## Architecture

See [ARCHITECTURE.md](./docs/ARCHITECTURE.md) for detailed architecture documentation.

## Deployment

- **Windows Server**: See [DEPLOYMENT_WINDOWS.md](./docs/DEPLOYMENT_WINDOWS.md) - Comprehensive guide for Docker Desktop on Windows
- **Linux On-Premises**: See [DEPLOYMENT_ONPREM.md](./docs/DEPLOYMENT_ONPREM.md)
- **Azure Cloud**: See [DEPLOYMENT_AZURE.md](./docs/DEPLOYMENT_AZURE.md)

## Project Structure

```
.
├── src/
│   ├── agents/           # AI agent implementations
│   ├── services/         # Core services (Azure TTS, RAG, MCP)
│   ├── tools/            # Agent tools and utilities
│   ├── api/              # REST API endpoints
│   └── index.js          # Application entry point
├── frontend/
│   ├── standalone/       # Standalone web UI
│   └── iframe/           # Embeddable iframe widget
├── docker/               # Docker configurations
├── docs/                 # Documentation
└── n8n-workflows/        # n8n workflow definitions
```

## API Documentation

### REST Endpoints

- `POST /api/chat` - Send message to AI agent
- `GET /api/avatar/token` - Get Azure Avatar TTS token
- `POST /api/research` - Trigger research agent
- `POST /api/rag/query` - Query RAG system
- `GET /api/mcp/:service` - Access Microsoft MCP services

### WebSocket

- `ws://localhost:3000/ws` - Real-time avatar communication

## License

MIT
