import { v4 as uuidv4 } from 'uuid';
import logger from './logger.js';
import ReActAgent from '../agents/react-agent.js';
import { researchTool } from '../agents/research-agent.js';
import { outlookTool, sharepointTool, onedriveTool } from './mcp-service.js';
import azureAvatarService from './azure-avatar-service.js';
import ragService from './rag-service.js';

// Store active connections
const clients = new Map();

/**
 * Setup WebSocket server for real-time avatar communication
 */
export function setupWebSocket(wss) {
  // Initialize agent with all tools
  const agent = new ReActAgent([
    researchTool,
    outlookTool,
    sharepointTool,
    onedriveTool,
    // Add custom RAG tool
    {
      name: 'knowledge_base',
      description: 'Query the knowledge base for information. Input: { query: string, limit?: number }',
      execute: async (input) => {
        const { query, limit = 5 } = typeof input === 'string' ? { query: input } : input;
        const results = await ragService.query(query, { nResults: limit });
        return results.map(r => r.document).join('\n\n');
      },
    },
  ]);

  wss.on('connection', (ws, req) => {
    const clientId = uuidv4();
    clients.set(clientId, { ws, agent });

    logger.info(`WebSocket client connected: ${clientId}`);

    // Send welcome message
    ws.send(JSON.stringify({
      type: 'connected',
      clientId,
      message: 'Connected to n8n AI Agent with Avatar',
      avatarConfig: azureAvatarService.getAvatarConfig(),
    }));

    // Handle messages
    ws.on('message', async (data) => {
      try {
        const message = JSON.parse(data.toString());
        await handleMessage(clientId, message, ws, agent);
      } catch (error) {
        logger.error(`WebSocket message error for client ${clientId}:`, error);
        ws.send(JSON.stringify({
          type: 'error',
          error: error.message,
        }));
      }
    });

    // Handle disconnection
    ws.on('close', () => {
      clients.delete(clientId);
      logger.info(`WebSocket client disconnected: ${clientId}`);
    });

    // Handle errors
    ws.on('error', (error) => {
      logger.error(`WebSocket error for client ${clientId}:`, error);
    });
  });

  logger.info('WebSocket server setup complete');
}

/**
 * Handle incoming WebSocket messages
 */
async function handleMessage(clientId, message, ws, agent) {
  const { type, data } = message;

  switch (type) {
    case 'chat':
      await handleChat(clientId, data, ws, agent);
      break;

    case 'speech':
      await handleSpeech(clientId, data, ws);
      break;

    case 'avatar_token':
      await handleAvatarToken(clientId, ws);
      break;

    case 'ping':
      ws.send(JSON.stringify({ type: 'pong' }));
      break;

    default:
      logger.warn(`Unknown message type: ${type}`);
      ws.send(JSON.stringify({
        type: 'error',
        error: `Unknown message type: ${type}`,
      }));
  }
}

/**
 * Handle chat messages
 */
async function handleChat(clientId, data, ws, agent) {
  const { message, context = {} } = data;

  logger.info(`Chat message from ${clientId}: ${message}`);

  // Send thinking indicator
  ws.send(JSON.stringify({
    type: 'thinking',
    message: 'Processing your request...',
  }));

  try {
    // Execute agent
    const result = await agent.execute(message, context);

    // Send response
    ws.send(JSON.stringify({
      type: 'response',
      data: {
        answer: result.answer,
        steps: result.steps,
        sources: result.ragSources,
        iterations: result.iterations,
      },
    }));

    // Send TTS data for avatar
    ws.send(JSON.stringify({
      type: 'avatar_speak',
      data: {
        text: result.answer,
        emotion: determineEmotion(result.answer),
      },
    }));
  } catch (error) {
    logger.error(`Chat processing error for ${clientId}:`, error);
    ws.send(JSON.stringify({
      type: 'error',
      error: 'Failed to process your message. Please try again.',
    }));
  }
}

/**
 * Handle speech-to-text requests
 */
async function handleSpeech(clientId, data, ws) {
  // In a real implementation, you would process the audio data
  // For now, we'll just acknowledge
  logger.info(`Speech data received from ${clientId}`);

  ws.send(JSON.stringify({
    type: 'speech_processing',
    message: 'Processing speech...',
  }));

  // This would normally call Azure Speech-to-Text
  // For now, return a placeholder
  ws.send(JSON.stringify({
    type: 'speech_result',
    data: {
      text: 'Speech recognition would be processed here',
    },
  }));
}

/**
 * Handle avatar token requests
 */
async function handleAvatarToken(clientId, ws) {
  try {
    const tokenData = await azureAvatarService.getToken();

    ws.send(JSON.stringify({
      type: 'avatar_token',
      data: tokenData,
    }));
  } catch (error) {
    logger.error(`Failed to get avatar token for ${clientId}:`, error);
    ws.send(JSON.stringify({
      type: 'error',
      error: 'Failed to get avatar authentication token',
    }));
  }
}

/**
 * Determine emotion for avatar based on response content
 */
function determineEmotion(text) {
  const lowerText = text.toLowerCase();

  if (lowerText.includes('error') || lowerText.includes('unfortunately') || lowerText.includes('sorry')) {
    return 'apologetic';
  }

  if (lowerText.includes('great') || lowerText.includes('excellent') || lowerText.includes('success')) {
    return 'cheerful';
  }

  if (lowerText.includes('important') || lowerText.includes('note') || lowerText.includes('attention')) {
    return 'serious';
  }

  return 'friendly';
}

/**
 * Broadcast message to all connected clients
 */
export function broadcast(message) {
  const messageStr = JSON.stringify(message);
  clients.forEach((client) => {
    if (client.ws.readyState === 1) { // OPEN
      client.ws.send(messageStr);
    }
  });
}

/**
 * Send message to specific client
 */
export function sendToClient(clientId, message) {
  const client = clients.get(clientId);
  if (client && client.ws.readyState === 1) {
    client.ws.send(JSON.stringify(message));
  }
}
