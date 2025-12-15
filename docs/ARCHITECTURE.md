# System Architecture Documentation

## Table of Contents

1. [Overview](#overview)
2. [Architecture Principles](#architecture-principles)
3. [System Components](#system-components)
4. [Data Flow](#data-flow)
5. [AI Agent Architecture](#ai-agent-architecture)
6. [Integration Architecture](#integration-architecture)
7. [Security Architecture](#security-architecture)
8. [Scalability & Performance](#scalability--performance)

---

## Overview

The n8n AI Agent with Azure Avatar TTS is a comprehensive intelligent assistant platform that combines:

- **Advanced AI Agent**: ReAct (Reasoning + Acting) pattern for complex task execution
- **Avatar Interface**: Azure Cognitive Services for realistic text-to-speech with visual avatar
- **RAG System**: Retrieval-Augmented Generation with ChromaDB vector database
- **Microsoft 365 Integration**: MCP (Model Context Protocol) for Outlook, SharePoint, and OneDrive
- **Workflow Orchestration**: n8n for automating tasks and complex workflows
- **Multi-Interface Support**: Standalone web app and embeddable iframe widget

### High-Level Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                         User Interfaces                          │
│  ┌────────────────────┐              ┌────────────────────┐     │
│  │  Standalone Web UI │              │   Iframe Widget    │     │
│  │   (Port 3000)      │              │   (Embeddable)     │     │
│  └──────────┬─────────┘              └─────────┬──────────┘     │
└─────────────┼────────────────────────────────────┼───────────────┘
              │                                    │
              └────────────────┬───────────────────┘
                               │ WebSocket / REST API
              ┌────────────────┴───────────────────┐
              │     Main Agent Application          │
              │         (Express.js)                │
              │  ┌──────────────────────────────┐  │
              │  │   REST API & WebSocket        │  │
              │  │   - /api/chat                 │  │
              │  │   - /api/avatar               │  │
              │  │   - /api/rag                  │  │
              │  │   - /api/mcp/*                │  │
              │  │   - /api/research             │  │
              │  └──────────────────────────────┘  │
              └────────────────┬───────────────────┘
                               │
        ┌──────────────────────┼──────────────────────┐
        │                      │                      │
        ▼                      ▼                      ▼
┌───────────────┐    ┌─────────────────┐    ┌─────────────────┐
│  ReAct Agent  │    │  Azure Avatar   │    │   n8n Workflow  │
│               │    │      TTS        │    │  Orchestration  │
│  - Reasoning  │    │                 │    │                 │
│  - Action     │    │  Speech Synth   │    │   Automation    │
│  - Tools      │    │  Speech Recog   │    │   Integration   │
└───────┬───────┘    └─────────────────┘    └─────────────────┘
        │
        ├─────────┬─────────────┬──────────────┐
        │         │             │              │
        ▼         ▼             ▼              ▼
   ┌────────┐ ┌─────────┐ ┌──────────┐ ┌────────────┐
   │  RAG   │ │Research │ │   MCP    │ │  Custom    │
   │Service │ │  Agent  │ │ Services │ │   Tools    │
   └────┬───┘ └─────────┘ └────┬─────┘ └────────────┘
        │                      │
        ▼                      ▼
   ┌─────────────┐    ┌──────────────────┐
   │  ChromaDB   │    │  Microsoft Graph │
   │  VectorDB   │    │      API         │
   │             │    │                  │
   │  Knowledge  │    │  - Outlook       │
   │    Base     │    │  - SharePoint    │
   └─────────────┘    │  - OneDrive      │
                      └──────────────────┘
```

---

## Architecture Principles

### 1. **Modularity**
- Each component is independently deployable
- Clear separation of concerns
- Microservices architecture for MCP services

### 2. **Scalability**
- Stateless API design
- Horizontal scaling capability
- Load balancing support
- Caching strategies

### 3. **Reliability**
- Graceful error handling
- Retry mechanisms
- Health checks for all services
- Circuit breaker patterns

### 4. **Security**
- API authentication and authorization
- Encrypted communications (HTTPS/WSS)
- Credential management via environment variables
- Rate limiting and DDoS protection

### 5. **Extensibility**
- Plugin architecture for new tools
- Custom agent tools support
- Webhook integration points
- n8n workflow customization

---

## System Components

### 1. Main Agent Application

**Technology**: Node.js, Express.js
**Port**: 3000
**Responsibilities**:
- HTTP REST API endpoints
- WebSocket real-time communication
- Agent orchestration
- Request routing

**Key Services**:
```javascript
src/
├── index.js                 # Application entry point
├── api/                     # REST API routes
│   ├── chat.js             # Chat endpoint
│   ├── avatar.js           # Avatar TTS endpoints
│   ├── rag.js              # RAG endpoints
│   ├── mcp.js              # MCP integration endpoints
│   └── research.js         # Research agent endpoints
├── agents/                  # AI Agent implementations
│   ├── react-agent.js      # ReAct pattern agent
│   └── research-agent.js   # Research agent
├── services/               # Core services
│   ├── azure-avatar-service.js
│   ├── rag-service.js
│   ├── mcp-service.js
│   ├── websocket.js
│   └── logger.js
└── tools/                  # Agent tools
```

### 2. ReAct Agent

**Pattern**: Reasoning + Acting
**Model**: GPT-4 Turbo (configurable)

**Execution Loop**:
```
1. Receive user query
2. Retrieve context from RAG
3. Loop (max 10 iterations):
   a. Thought: Reason about next action
   b. Action: Execute tool or provide answer
   c. Observation: Analyze tool output
   d. Decision: Continue or provide final answer
4. Return final answer with sources
```

**Available Tools**:
- `knowledge_base`: Query RAG system
- `research`: Conduct deep research
- `outlook`: Access emails and calendar
- `sharepoint`: Search documents and lists
- `onedrive`: Manage files

### 3. RAG (Retrieval-Augmented Generation) System

**Vector Database**: ChromaDB
**Embedding Model**: OpenAI text-embedding-3-small
**Storage**: Persistent Docker volume

**Architecture**:
```
User Query
    ↓
Embedding Generation (OpenAI)
    ↓
Vector Search (ChromaDB)
    ↓
Top-K Retrieval (default: 5)
    ↓
Context Assembly
    ↓
Agent Reasoning with Context
```

**Features**:
- Document ingestion with metadata
- Semantic search
- Relevance scoring
- Incremental updates
- Collection management

### 4. Research Agent

**Type**: Agent-as-a-Tool
**Capabilities**:
- Multi-step research planning
- Information gathering from multiple sources
- Synthesis and summarization
- Automatic knowledge base updates

**Research Workflow**:
```
1. Planning Phase
   - Generate research questions
   - Identify information sources
   - Define investigation aspects

2. Gathering Phase
   - Query knowledge base
   - Execute searches
   - Collect relevant information

3. Synthesis Phase
   - Analyze findings
   - Generate comprehensive report
   - Create executive summary

4. Storage Phase
   - Save to knowledge base
   - Index for future retrieval
   - Tag with metadata
```

### 5. Microsoft MCP Services

**Architecture**: Separate microservices for each M365 service
**Protocol**: HTTP REST API
**Authentication**: Microsoft Graph API with OAuth 2.0

**Services**:

#### Outlook MCP (Port 8001)
- Email operations (read, send, search)
- Calendar management
- Contact access

#### SharePoint MCP (Port 8002)
- Site browsing
- Document library access
- List operations
- Search functionality

#### OneDrive MCP (Port 8003)
- File listing and browsing
- File upload/download
- Search
- Sharing capabilities

### 6. Azure Avatar TTS

**Service**: Azure Cognitive Services Speech SDK
**Features**:
- Neural TTS voices
- Visual avatar rendering
- Speech-to-text (STT)
- SSML support for emotion and prosody

**Integration Points**:
- Client-side SDK (WebRTC)
- Server-side synthesis
- Token-based authentication

### 7. n8n Workflow Orchestration

**Purpose**: Automate complex multi-step tasks
**Integration**: HTTP webhooks and API calls

**Use Cases**:
- Scheduled research automation
- Email processing pipelines
- Document workflow automation
- Custom business logic

---

## Data Flow

### Chat Interaction Flow

```
1. User sends message via UI
   ↓
2. WebSocket/REST receives message
   ↓
3. ReAct Agent invoked
   ↓
4. Agent queries RAG for context
   ↓
5. Agent reasons about response
   ↓
6. Agent may call tools:
   - Research agent
   - MCP services (Outlook/SharePoint/OneDrive)
   - Knowledge base queries
   ↓
7. Agent synthesizes final answer
   ↓
8. Response sent to UI
   ↓
9. Avatar TTS speaks response
   ↓
10. User hears/sees response
```

### Research Flow

```
1. Research request received
   ↓
2. Research Agent creates plan
   ↓
3. For each research question:
   a. Query knowledge base
   b. Use LLM reasoning
   c. Collect findings
   ↓
4. Synthesize findings into report
   ↓
5. Save to knowledge base (if enabled)
   ↓
6. Return comprehensive report
```

### RAG Ingestion Flow

```
1. Document received
   ↓
2. Text extraction/preprocessing
   ↓
3. Generate embeddings (OpenAI)
   ↓
4. Store in ChromaDB with metadata
   ↓
5. Document indexed and searchable
```

---

## Integration Architecture

### External Integrations

#### Microsoft Graph API
- **Authentication**: OAuth 2.0 Client Credentials Flow
- **Scopes**: Mail.Read, Mail.Send, Calendars.ReadWrite, Files.ReadWrite.All, Sites.Read.All
- **Rate Limits**: Handled via retry logic and exponential backoff

#### OpenAI API
- **Models**:
  - Chat: gpt-4-turbo-preview
  - Embeddings: text-embedding-3-small
- **Rate Limiting**: Token bucket algorithm
- **Fallback**: Configurable alternative models

#### Azure Cognitive Services
- **Services**: Speech-to-Text, Text-to-Speech, Avatar
- **Authentication**: API key
- **Regions**: Configurable per deployment

### Internal Communication

#### WebSocket Protocol
```json
{
  "type": "chat|thinking|response|avatar_speak|error",
  "data": {
    "message": "string",
    "context": {},
    "answer": "string",
    "sources": []
  }
}
```

#### REST API Patterns
- **Authentication**: API key header (optional)
- **Response Format**: JSON
- **Error Handling**: Standard HTTP status codes
- **Pagination**: Limit/offset parameters

---

## Security Architecture

### Authentication & Authorization

1. **API Keys**: Environment-based configuration
2. **Token Management**: Short-lived tokens for Azure services
3. **OAuth 2.0**: Microsoft Graph API integration
4. **CORS**: Configurable allowed origins

### Data Security

1. **Encryption in Transit**: HTTPS/WSS only in production
2. **Encryption at Rest**: Database-level encryption
3. **Secrets Management**: Environment variables, never hardcoded
4. **PII Handling**: Configurable data retention policies

### Network Security

1. **Firewall Rules**: Configurable per deployment
2. **Rate Limiting**: Per-IP and per-user limits
3. **DDoS Protection**: Reverse proxy with rate limiting
4. **VPN Support**: For on-premises deployments

---

## Scalability & Performance

### Horizontal Scaling

**Stateless Design**:
- No session storage in application
- External state in databases
- Load balancer compatible

**Scaling Strategy**:
```
         Load Balancer
              |
    ┌─────────┼─────────┐
    │         │         │
  App-1    App-2    App-3
    │         │         │
    └─────────┼─────────┘
              |
    ┌─────────┴─────────┐
    │                   │
ChromaDB           Azure Services
```

### Performance Optimizations

1. **Caching**:
   - Response caching for common queries
   - Embedding cache for repeated documents
   - Redis integration (optional)

2. **Database**:
   - Vector index optimization
   - Connection pooling
   - Query optimization

3. **API**:
   - Compression (gzip)
   - Keep-alive connections
   - Batch operations

### Monitoring & Observability

1. **Logging**: Winston with structured logging
2. **Metrics**: Health check endpoints
3. **Tracing**: Request ID tracking
4. **Alerts**: Configurable threshold alerts

---

## Technology Stack

### Backend
- **Runtime**: Node.js 18+
- **Framework**: Express.js
- **AI/ML**: LangChain, OpenAI SDK
- **Vector DB**: ChromaDB
- **WebSocket**: ws library

### Frontend
- **Standalone**: Vanilla JavaScript, HTML5, CSS3
- **Iframe Widget**: Vanilla JavaScript
- **Avatar**: Azure Speech SDK
- **Icons**: SVG inline

### Infrastructure
- **Containerization**: Docker, Docker Compose
- **Orchestration**: n8n
- **Reverse Proxy**: Nginx (recommended)
- **SSL/TLS**: Let's Encrypt (recommended)

### Cloud Services
- **Azure**: Cognitive Services (Speech, Avatar)
- **OpenAI**: GPT-4, Embeddings
- **Microsoft**: Graph API (M365)

---

## Design Patterns

### 1. Agent-as-a-Tool
Research agent can be invoked by main ReAct agent as a tool.

### 2. ReAct Pattern
Interleaving reasoning and action for complex task solving.

### 3. RAG Pattern
Enhancing LLM responses with retrieved context.

### 4. Microservices
MCP services as independent, deployable units.

### 5. Event-Driven
WebSocket-based real-time communication.

---

## Future Enhancements

1. **Multi-tenancy**: Support for multiple organizations
2. **Advanced RAG**: Hybrid search, reranking
3. **Agent Memory**: Persistent conversation history
4. **Custom Avatars**: Configurable avatar characters
5. **Mobile Apps**: Native iOS/Android applications
6. **Voice Activation**: Wake word detection
7. **Multilingual**: Support for multiple languages

---

## Appendix

### API Documentation
See individual service documentation in `/docs/api/`

### Configuration Reference
See `.env.example` for all configuration options

### Troubleshooting Guide
See `/docs/TROUBLESHOOTING.md`

### Contributing
See `/docs/CONTRIBUTING.md`
