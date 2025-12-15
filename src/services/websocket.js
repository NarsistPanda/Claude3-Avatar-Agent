import { v4 as uuidv4 } from 'uuid';
import logger from './logger.js';
import n8nRelay from './n8n-relay.js';
import azureAvatarService from './azure-avatar-service.js';

// Store active connections
const clients = new Map();

/**
 * Setup WebSocket server for real-time avatar communication
 * Relays messages between Avatar UI and n8n
 */
export function setupWebSocket(wss) {
  wss.on('connection', (ws, req) => {
    const clientId = uuidv4();
    clients.set(clientId, { ws });

    logger.info(`WebSocket client connected: ${clientId}`);

    // Send welcome message
    ws.send(JSON.stringify({
      type: 'connected',
      clientId,
      message: 'Connected to Avatar Relay - n8n AI Agent',
      avatarConfig: azureAvatarService.getAvatarConfig(),
    }));

    // Handle messages
    ws.on('message', async (data) => {
      try {
        const message = JSON.parse(data.toString());
        await handleMessage(clientId, message, ws);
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
async function handleMessage(clientId, message, ws) {
  const { type, data } = message;

  switch (type) {
    case 'chat':
      await handleChat(clientId, data, ws);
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
 * Handle chat messages - relay to n8n
 */
async function handleChat(clientId, data, ws) {
  const { message, context = {} } = data;

  logger.info(`Chat message from ${clientId}: ${message}`);

  // Send thinking indicator
  ws.send(JSON.stringify({
    type: 'thinking',
    message: 'Processing your request with n8n AI agent...',
  }));

  try {
    // Relay to n8n agent
    const result = await n8nRelay.sendToAgent(message, context);

    // Send response back to Avatar UI
    ws.send(JSON.stringify({
      type: 'response',
      data: result,
    }));

    // Send TTS instruction for avatar
    if (result.answer || result.message) {
      ws.send(JSON.stringify({
        type: 'avatar_speak',
        data: {
          text: result.answer || result.message,
          emotion: result.emotion || determineEmotion(result.answer || result.message),
        },
      }));
    }
  } catch (error) {
    logger.error(`Chat processing error for ${clientId}:`, error);
    ws.send(JSON.stringify({
      type: 'error',
      error: 'Failed to process your message with n8n agent. Please try again.',
    }));
  }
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
  if (!text) return 'friendly';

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
