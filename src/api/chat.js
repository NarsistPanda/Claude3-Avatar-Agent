import express from 'express';
import n8nRelay from '../services/n8n-relay.js';
import logger from '../services/logger.js';

const router = express.Router();

/**
 * POST /api/chat
 * Send a message to the n8n AI agent
 */
router.post('/', async (req, res) => {
  try {
    const { message, context = {} } = req.body;

    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    logger.info(`Chat request: ${message.substring(0, 100)}...`);

    // Relay to n8n agent
    const result = await n8nRelay.sendToAgent(message, context);

    res.json({
      success: true,
      ...result,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    logger.error('Chat error:', error);
    res.status(500).json({
      error: 'Failed to process chat message',
      details: error.message,
    });
  }
});

/**
 * GET /api/chat/status
 * Check n8n connection status
 */
router.get('/status', async (req, res) => {
  try {
    const isConnected = await n8nRelay.testConnection();

    res.json({
      success: true,
      n8nConnected: isConnected,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    logger.error('Status check error:', error);
    res.status(500).json({ error: 'Failed to check status' });
  }
});

export default router;
