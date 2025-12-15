# n8n Workflow Examples

This directory contains example n8n workflows for the AI Avatar Agent system.

## Available Workflows

### 1. Agent Orchestration Workflow (`agent-orchestration-workflow.json`)

**Purpose**: Main workflow for handling user requests and routing them to appropriate services.

**Features**:
- Webhook trigger for incoming requests
- Intent-based routing
- Integration with AI agent and MCP services
- Response formatting for avatar TTS

**Usage**:
1. Import into n8n
2. Activate the workflow
3. Configure webhook URL in your application
4. Send POST requests to the webhook endpoint

**Example Request**:
```json
{
  "message": "Show me my recent emails",
  "context": {
    "userId": "user123"
  }
}
```

### 2. Research Automation Workflow (`research-automation-workflow.json`)

**Purpose**: Automated research on specified topics with results saved to knowledge base.

**Features**:
- Scheduled execution (daily by default)
- Multiple topic research
- Automatic knowledge base updates
- Email reporting

**Usage**:
1. Import into n8n
2. Customize research topics in "Define Topics" node
3. Configure email settings
4. Activate the workflow

**Customization**:
- Modify the `topics` array to research different subjects
- Adjust schedule interval in the trigger node
- Configure email recipients

## Importing Workflows

### Via n8n UI:
1. Open n8n interface (default: http://localhost:5678)
2. Click "Workflows" → "Import from File"
3. Select the JSON file
4. Click "Import"

### Via CLI:
```bash
# Copy workflow files to n8n workflows directory
cp n8n-workflows/*.json /path/to/n8n/.n8n/workflows/

# Restart n8n
docker-compose restart n8n
```

## Creating Custom Workflows

### Common Patterns

#### 1. Chat Integration
```
Webhook → Parse Request → AI Agent → Format Response → Respond
```

#### 2. Email Automation
```
Schedule → Get Emails → Process with AI → Send Response → Update Knowledge Base
```

#### 3. Document Processing
```
File Trigger → Extract Text → RAG Analysis → Generate Summary → SharePoint Upload
```

## Workflow Nodes Reference

### Custom API Endpoints

**Chat API**:
- URL: `http://agent-app:3000/api/chat`
- Method: POST
- Body: `{ "message": "string", "context": {} }`

**Research API**:
- URL: `http://agent-app:3000/api/research`
- Method: POST
- Body: `{ "topic": "string", "depth": "quick|medium|deep", "saveToKnowledge": true }`

**RAG API**:
- URL: `http://agent-app:3000/api/rag/query`
- Method: POST
- Body: `{ "query": "string", "options": { "nResults": 5 } }`

**MCP APIs**:
- Outlook: `http://agent-app:3000/api/mcp/outlook/*`
- SharePoint: `http://agent-app:3000/api/mcp/sharepoint/*`
- OneDrive: `http://agent-app:3000/api/mcp/onedrive/*`

## Best Practices

1. **Error Handling**: Always add error handling nodes to catch failures
2. **Logging**: Use "Set" nodes to log important data points
3. **Rate Limiting**: Be mindful of API rate limits, especially for Microsoft services
4. **Testing**: Test workflows with sample data before production use
5. **Monitoring**: Set up alerts for workflow failures

## Advanced Examples

### Multi-Step Agent Workflow

For complex tasks requiring multiple agent interactions:

1. Parse user intent
2. Execute research if needed
3. Query knowledge base
4. Formulate response with context
5. Execute actions (send email, create calendar event, etc.)
6. Send formatted response to user

### Continuous Learning Workflow

Automatically improve the knowledge base:

1. Monitor user conversations
2. Extract valuable information
3. Summarize and categorize
4. Add to RAG knowledge base
5. Validate and remove duplicates

## Troubleshooting

**Common Issues**:

1. **Workflow not triggering**: Check webhook URL and ensure it's activated
2. **API errors**: Verify service endpoints and credentials
3. **Timeout errors**: Increase timeout in HTTP Request node settings
4. **Data formatting**: Use "Code" nodes to transform data as needed

**Debug Mode**:
- Enable "Execute workflow" to see step-by-step execution
- Check node output data in the UI
- Review n8n logs: `docker logs n8n-agent-orchestrator`

## Support

For more workflow examples and community workflows:
- [n8n Workflow Templates](https://n8n.io/workflows)
- [n8n Documentation](https://docs.n8n.io)
