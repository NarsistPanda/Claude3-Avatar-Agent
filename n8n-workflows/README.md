# n8n AI Agent Workflows

This directory contains comprehensive n8n workflows that implement ALL AI agent logic for the Avatar Relay System.

## Architecture Overview

**Important**: This system follows a clear separation of concerns:
- **Avatar UI** = Frontend interface with Azure TTS (speech-to-text, text-to-speech)
- **Backend Relay** = Simple relay service that forwards messages between Avatar UI and n8n
- **n8n (THE BRAIN)** = Contains ALL AI agent logic, ReAct pattern, RAG, Research, and MCP integrations
- **Microsoft 365 MCP Server** = Pre-built Docker container providing Microsoft Graph API access

**Flow**: User → Avatar UI → Backend Relay (`http://agent-app:3000`) → **n8n Workflows** → ChromaDB/MCPs/AI → Response back to Avatar

## Available Workflows

### 1. Main Agent Chat Workflow (`main-agent-chat-workflow.json`)

**Purpose**: Primary AI agent implementing the ReAct (Reasoning + Acting) pattern.

**Features**:
- ✅ **ReAct Pattern Implementation**: Iterative reasoning and action execution
- ✅ **RAG Integration**: Queries ChromaDB vector database for relevant context
- ✅ **Tool Execution**: Calls Microsoft 365 MCP tools (Outlook, Calendar, SharePoint, OneDrive)
- ✅ **Research Capability**: Can trigger deep research workflows
- ✅ **Conversation Context**: Maintains conversation history
- ✅ **Emotion Detection**: Determines appropriate avatar emotion for responses

**Webhook Endpoint**: `http://n8n:5678/webhook/agent-chat`

**Request Format**:
```json
{
  "message": "Show me my recent emails and schedule",
  "context": {
    "sessionId": "user-session-123",
    "conversationHistory": [
      {"role": "user", "content": "previous message"},
      {"role": "assistant", "content": "previous response"}
    ]
  },
  "timestamp": "2025-12-15T10:00:00Z"
}
```

**Response Format**:
```json
{
  "answer": "Here are your recent emails and schedule...",
  "emotion": "friendly",
  "thoughts": [
    "User wants to see emails and calendar",
    "I need to call Outlook MCP for both services"
  ],
  "actions": [
    {
      "tool": "outlook_emails",
      "input": {"filter": "receivedDateTime ge 2025-12-08T00:00:00Z"},
      "result": {...}
    }
  ],
  "timestamp": "2025-12-15T10:00:05Z",
  "success": true
}
```

**How It Works**:
1. **Webhook receives** message from Backend Relay
2. **Parse Request**: Extracts message, context, and session info
3. **RAG Query**: Searches ChromaDB for relevant knowledge
4. **Build Context**: Combines user message + RAG results + conversation history
5. **Initialize ReAct Loop**: Sets up reasoning iteration variables
6. **LLM Reasoning** (GPT-4): AI reasons about what to do next
7. **Parse Response**: Extracts thought, action, and/or final answer
8. **Action Needed?**: Checks if tool execution is required
   - **YES** → Route to appropriate tool (Outlook, SharePoint, OneDrive, Research)
   - **NO** → Format final response
9. **Record Observation**: Logs tool execution results
10. **Loop Back**: Returns to LLM Reasoning with new observations (max 5 iterations)
11. **Format Response**: Prepares answer with emotion for Avatar
12. **Respond**: Sends back to Backend Relay → Avatar UI

**Available Tools**:
- `outlook_emails`: Read/send Outlook emails
- `outlook_calendar`: Manage calendar events
- `sharepoint_files`: Access SharePoint documents
- `onedrive_files`: Access OneDrive files
- `research_topic`: Trigger deep research workflow

### 2. Deep Research Workflow (`deep-research-workflow.json`)

**Purpose**: Autonomous research agent for comprehensive topic investigation.

**Features**:
- ✅ **Research Planning**: AI generates structured research plan
- ✅ **Multi-Source Search**: Searches multiple queries for comprehensive coverage
- ✅ **Result Analysis**: AI analyzes each search result for key insights
- ✅ **Synthesis**: Combines all findings into comprehensive report
- ✅ **Knowledge Base Integration**: Optionally saves results to ChromaDB
- ✅ **Configurable Depth**: Quick (2 sources), Medium (5 sources), Deep (10 sources)

**Webhook Endpoint**: `http://n8n:5678/webhook/research`

**Request Format**:
```json
{
  "topic": "Artificial Intelligence in Healthcare",
  "depth": "medium",
  "saveToKnowledge": true
}
```

**Response Format**:
```json
{
  "success": true,
  "topic": "Artificial Intelligence in Healthcare",
  "depth": "medium",
  "report": {
    "executiveSummary": "AI is transforming healthcare...",
    "keyFindings": [
      {
        "theme": "Diagnostics",
        "findings": ["AI improves accuracy by 25%", "..."]
      }
    ],
    "detailedAnalysis": "Comprehensive analysis...",
    "sources": ["https://example.com/source1", "..."],
    "conclusions": "Main conclusions...",
    "recommendations": ["Further research needed in...", "..."]
  },
  "savedToKnowledge": true,
  "researchTime": 45000,
  "timestamp": "2025-12-15T10:00:45Z"
}
```

**How It Works**:
1. **Parse Request**: Determines research depth and configuration
2. **Generate Research Plan** (GPT-4): AI creates structured research plan with key questions and search queries
3. **Initialize Search Loop**: Sets up iteration tracking
4. **For Each Search Query**:
   - **Web Search**: Executes search (simulated - integrate real API like Brave Search)
   - **Analyze Results** (GPT-4): Extracts key facts, data, and assesses credibility
   - **Accumulate Findings**: Stores analysis for synthesis
5. **Synthesize Report** (GPT-4): Combines all findings into comprehensive report
6. **Save to ChromaDB** (optional): Adds research to knowledge base
7. **Format Response**: Returns structured report

**Integration Notes**:
- Replace simulated `Web Search` node with real API (Brave Search, Google Custom Search, Perplexity, etc.)
- Research can be triggered from Main Agent Chat workflow
- Results automatically added to knowledge base for future RAG queries

### 3. RAG Knowledge Base Management (`rag-knowledge-management-workflow.json`)

**Purpose**: Manage ChromaDB vector database operations.

**Features**:
- ✅ **Add Documents**: Insert new documents with metadata
- ✅ **Query**: Semantic search with filters
- ✅ **Update**: Modify existing documents
- ✅ **Delete**: Remove documents by ID or filter
- ✅ **Statistics**: Get collection info

**Webhook Endpoint**: `http://n8n:5678/webhook/rag/manage`

**Operations**:

**Add Documents**:
```json
{
  "operation": "add",
  "data": {
    "documents": [
      "Azure Avatar provides text-to-speech capabilities",
      "n8n is a workflow automation platform"
    ],
    "metadatas": [
      {"type": "feature", "component": "avatar"},
      {"type": "platform", "component": "n8n"}
    ],
    "ids": ["doc_1", "doc_2"]
  }
}
```

**Query Knowledge Base**:
```json
{
  "operation": "query",
  "data": {
    "query": "How does the avatar work?",
    "nResults": 5,
    "filter": {"type": "feature"}
  }
}
```

**Delete Documents**:
```json
{
  "operation": "delete",
  "data": {
    "ids": ["doc_1", "doc_2"]
  }
}
```

**Get Statistics**:
```json
{
  "operation": "stats"
}
```

## Importing Workflows

### Method 1: Via n8n UI
1. Open n8n interface: `http://localhost:5678`
2. Login with credentials (default: admin/admin)
3. Click **Workflows** → **Import from File**
4. Select JSON file from this directory
5. Click **Import**
6. **Activate** the workflow (toggle in top-right)

### Method 2: Via Docker Volume
```bash
# Workflows are automatically mounted to n8n container
# Location: /workflows (read-only in container)
# Any changes to .json files will be available after n8n restart
docker-compose restart n8n
```

## Backend Relay Configuration

The Backend Relay Service must be configured to forward requests to n8n:

```javascript
// src/services/n8n-relay.js
const n8nWebhookUrl = process.env.N8N_WEBHOOK_URL || 'http://n8n:5678/webhook';

// Send chat message to n8n
await axios.post(`${n8nWebhookUrl}/agent-chat`, {
  message: userMessage,
  context: context,
  timestamp: new Date().toISOString()
});
```

**Environment Variable**:
```env
N8N_WEBHOOK_URL=http://n8n:5678/webhook
```

## Microsoft 365 MCP Integration

The workflows interact with Microsoft 365 services via the MCP server:

**MCP Server**: `http://ms365-mcp:3000`

**Required Environment Variables** (set in docker-compose.yml):
```env
MS365_MCP_CLIENT_ID=your_azure_ad_client_id
MS365_MCP_CLIENT_SECRET=your_azure_ad_client_secret
MS365_MCP_TENANT_ID=your_tenant_id
MS365_MCP_ORG_MODE=true
```

**MCP Tool Endpoints** (called from workflows):
- `http://ms365-mcp:3000/tools/outlook/emails/list` - List emails
- `http://ms365-mcp:3000/tools/outlook/emails/send` - Send email
- `http://ms365-mcp:3000/tools/outlook/calendar/events` - Get calendar events
- `http://ms365-mcp:3000/tools/sharepoint/files/list` - List SharePoint files
- `http://ms365-mcp:3000/tools/onedrive/files/list` - List OneDrive files

**Azure AD App Registration**:
1. Go to https://portal.azure.com
2. Navigate to **Azure Active Directory** → **App registrations**
3. Create new registration or use existing
4. Required API Permissions:
   - `Mail.ReadWrite` - Read and send emails
   - `Calendars.ReadWrite` - Manage calendar
   - `Files.ReadWrite.All` - Access OneDrive/SharePoint
   - `Sites.ReadWrite.All` - Access SharePoint sites
   - `User.Read` - Read user profile

## ChromaDB Integration

All workflows can interact with the ChromaDB vector database:

**ChromaDB URL**: `http://chromadb:8000`

**Common Operations**:
```javascript
// Query (semantic search)
POST http://chromadb:8000/api/v1/collections/knowledge_base/query
{
  "query_texts": ["your search query"],
  "n_results": 5
}

// Add documents
POST http://chromadb:8000/api/v1/collections/knowledge_base/add
{
  "documents": ["text1", "text2"],
  "metadatas": [{"key": "value"}, {"key": "value"}],
  "ids": ["id1", "id2"]
}
```

## OpenAI Configuration

Workflows use OpenAI GPT-4 for reasoning and analysis.

**Required in n8n**:
1. Go to **Credentials** → **Create New**
2. Select **OpenAI API**
3. Enter your API key
4. Name it `openai-credentials` (or update workflows to match your credential name)

**Environment Variable**:
```env
OPENAI_API_KEY=your_openai_api_key
OPENAI_MODEL=gpt-4-turbo-preview
```

## Testing Workflows

### Test Main Agent Chat
```bash
curl -X POST http://localhost:5678/webhook/agent-chat \
  -H "Content-Type: application/json" \
  -d '{
    "message": "What are my upcoming meetings?",
    "context": {"sessionId": "test-123"}
  }'
```

### Test Research Agent
```bash
curl -X POST http://localhost:5678/webhook/research \
  -H "Content-Type: application/json" \
  -d '{
    "topic": "Docker containerization",
    "depth": "quick",
    "saveToKnowledge": true
  }'
```

### Test RAG Management
```bash
curl -X POST http://localhost:5678/webhook/rag/manage \
  -H "Content-Type: application/json" \
  -d '{
    "operation": "query",
    "data": {"query": "Docker", "nResults": 3}
  }'
```

## Workflow Customization

### Modifying ReAct Iterations
Edit `main-agent-chat-workflow.json`, find the "Initialize ReAct" node:
```json
{
  "name": "maxIterations",
  "value": "5"  // Change this number
}
```

### Adding New Tools
1. Create new HTTP Request node in workflow
2. Add tool to LLM prompt's "Available Tools" section
3. Add case in "Route to Tool" switch node
4. Connect tool node to "Record Observation"

### Changing Research Depth
Edit `deep-research-workflow.json`, modify the "Parse Request" node:
```javascript
if (depth === 'deep') {
  numSources = 20; // Increase for more comprehensive research
  analysisDepth = 'comprehensive';
}
```

## Troubleshooting

### Workflow Not Triggering
- Check workflow is **activated** (toggle in top-right)
- Verify webhook URL in backend: `http://n8n:5678/webhook/agent-chat`
- Check n8n logs: `docker logs n8n-agent-orchestrator`

### ChromaDB Connection Errors
- Verify ChromaDB is running: `docker ps | grep chromadb`
- Check health: `curl http://localhost:8000/api/v1/heartbeat`
- Ensure hostname is `chromadb:8000` (not localhost)

### Microsoft 365 MCP Errors
- Verify MCP container is running: `docker ps | grep ms365-mcp`
- Check MCP logs: `docker logs n8n-agent-ms365-mcp`
- Verify Azure AD credentials are correct
- Ensure API permissions are granted and admin consented

### OpenAI API Errors
- Verify API key is valid
- Check OpenAI credentials in n8n settings
- Ensure sufficient API credits
- Check rate limits

### ReAct Loop Not Completing
- Check max iterations setting (default: 5)
- Review "thoughts" array in response to see reasoning
- Verify LLM is returning valid JSON
- Check for timeout errors in HTTP Request nodes

## Advanced Patterns

### Multi-Turn Conversations
Include conversation history in context:
```json
{
  "message": "What about next week?",
  "context": {
    "conversationHistory": [
      {"role": "user", "content": "Show me this week's meetings"},
      {"role": "assistant", "content": "Here are this week's meetings..."}
    ]
  }
}
```

### Conditional Research
Main agent can trigger research when needed:
```javascript
// In LLM prompt
"If user asks for detailed information you don't have, use research_topic tool"
```

### Knowledge Base Learning
Automatically save valuable interactions:
```javascript
// After main agent response
if (response.actions.length > 0 && response.success) {
  // Trigger RAG add operation
  await addToKnowledgeBase(response);
}
```

## Best Practices

1. **Error Handling**: All workflows include try-catch in code nodes
2. **Timeouts**: HTTP nodes have 120s timeout for long operations
3. **Logging**: Use "Set" nodes to log important data during execution
4. **Testing**: Test individual nodes with sample data before full workflow
5. **Monitoring**: Check n8n execution logs regularly for failures
6. **Rate Limiting**: Be mindful of OpenAI and Microsoft API rate limits
7. **Credentials**: Never commit API keys - use n8n credentials system
8. **Versioning**: Export workflows after changes for backup

## Performance Optimization

- **Caching**: Add caching layer for frequently accessed data
- **Parallel Execution**: Use "Split in Batches" for concurrent operations
- **Streaming**: For long responses, consider streaming to Avatar UI
- **Resource Limits**: Monitor Docker container memory/CPU usage
- **Database Indexing**: Ensure ChromaDB has proper indexes

## Support & Resources

- [n8n Documentation](https://docs.n8n.io)
- [n8n Community](https://community.n8n.io)
- [n8n Workflow Templates](https://n8n.io/workflows)
- [Microsoft Graph API Docs](https://learn.microsoft.com/en-us/graph/)
- [OpenAI API Reference](https://platform.openai.com/docs)
- [ChromaDB Documentation](https://docs.trychroma.com/)
