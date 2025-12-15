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

- Node.js 18+ and npm
- Docker and Docker Compose
- Azure Cognitive Services account (for Avatar TTS)
- OpenAI API key
- Microsoft 365 account with appropriate permissions
- n8n instance (local or cloud)

## Quick Start

### 1. Clone and Install

```bash
git clone <repository-url>
cd Claude3-Avatar-Agent
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env
# Edit .env with your credentials
```

### 3. Start Services with Docker

```bash
docker-compose up -d
```

### 4. Start the Application

```bash
npm start
```

The application will be available at:
- Main UI: http://localhost:3000
- Avatar Interface: http://localhost:3000/avatar
- Iframe Embed: http://localhost:3000/embed

## Architecture

See [ARCHITECTURE.md](./docs/ARCHITECTURE.md) for detailed architecture documentation.

## Deployment

- **On-Premises**: See [DEPLOYMENT_ONPREM.md](./docs/DEPLOYMENT_ONPREM.md)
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
