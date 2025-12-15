# n8n AI Agent with Azure Avatar TTS

An advanced AI agent system where **n8n is the brain** containing all AI logic (ReAct, RAG, Research, MCP integrations), with Azure Avatar TTS providing an interactive UI interface.

## Architecture

**Critical Understanding**:
- 🎭 **Avatar UI** = Frontend interface with Azure TTS (speech-to-text, text-to-speech)
- 🔄 **Backend Relay** = Simple Express.js service that forwards messages between Avatar and n8n
- 🧠 **n8n (THE BRAIN)** = Contains ALL AI agent logic (ReAct pattern, RAG, Research, MCP tools)
- 📦 **Microsoft 365 MCP** = Pre-built Docker container for Microsoft Graph API access

**Data Flow**: User → Avatar UI → Backend Relay → **n8n Workflows** → ChromaDB/MCPs/OpenAI → Response → Avatar

## Features

- **Azure Avatar TTS Interface**: Interactive avatar UI with text-to-speech and speech-to-text
- **n8n Brain with Advanced ReAct Pattern**: All reasoning and acting logic in n8n workflows
- **RAG Capabilities**: n8n workflows query ChromaDB vector database for context
- **Deep Research Agent**: Comprehensive research workflow in n8n
- **Microsoft 365 MCP Integration**: n8n workflows call pre-built MCP server for Outlook, SharePoint, OneDrive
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
│   ├── services/         # Backend relay services
│   │   ├── n8n-relay.js      # Relay messages to n8n brain
│   │   ├── azure-avatar-service.js  # Azure TTS integration
│   │   ├── websocket.js      # WebSocket for Avatar UI
│   │   └── logger.js         # Logging service
│   ├── api/              # REST API endpoints (relay only)
│   │   ├── chat.js           # Relays chat to n8n
│   │   └── avatar.js         # Azure Avatar TTS tokens
│   └── index.js          # Express.js relay server entry point
├── frontend/
│   ├── standalone/       # Standalone Avatar web UI
│   └── iframe/           # Embeddable Avatar iframe widget
├── n8n-workflows/        # 🧠 n8n BRAIN - ALL AI LOGIC HERE
│   ├── main-agent-chat-workflow.json  # ReAct pattern + RAG + Tools
│   ├── deep-research-workflow.json    # Research agent
│   └── rag-knowledge-management-workflow.json  # Vector DB management
├── docker/               # Docker configurations
└── docs/                 # Documentation
```

**Key Points**:
- 🚫 **No `src/agents/`** - All agent logic is in n8n workflows
- 🚫 **No `src/tools/`** - Tools are called by n8n workflows
- ✅ **`src/services/n8n-relay.js`** - Simple relay to n8n
- ✅ **`n8n-workflows/`** - Contains ALL AI logic

## API Documentation

### Backend Relay Endpoints

**Important**: Backend is a simple relay - all AI logic is in n8n workflows.

- `POST /api/chat` - Relay chat message to n8n brain
  - Forwards to: `http://n8n:5678/webhook/agent-chat`
- `GET /api/avatar/token` - Get Azure Avatar TTS authentication token
- `GET /api/chat/status` - Check n8n connection status
- `GET /health` - Backend health check

### WebSocket

- `ws://localhost:3000/ws` - Real-time Avatar UI communication
  - Relays messages to n8n brain
  - Receives responses and forwards to Avatar UI

### n8n Brain Webhooks (called by backend)

- `POST http://n8n:5678/webhook/agent-chat` - Main AI agent (ReAct + RAG + Tools)
- `POST http://n8n:5678/webhook/research` - Deep research agent
- `POST http://n8n:5678/webhook/rag/manage` - Knowledge base management

## License

MIT
