import express from 'express';
import ReActAgent from '../agents/react-agent.js';
import { researchTool } from '../agents/research-agent.js';
import { outlookTool, sharepointTool, onedriveTool } from '../services/mcp-service.js';
import ragService from '../services/rag-service.js';
import logger from '../services/logger.js';

const router = express.Router();

// Initialize agent with all tools
const agent = new ReActAgent([
  researchTool,
  outlookTool,
  sharepointTool,
  onedriveTool,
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

/**
 * POST /api/chat
 * Send a message to the AI agent
 */
router.post('/', async (req, res) => {
  try {
    const { message, context = {} } = req.body;

    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    logger.info(`Chat request: ${message.substring(0, 100)}...`);

    // Execute agent
    const result = await agent.execute(message, context);

    res.json({
      success: true,
      answer: result.answer,
      steps: result.steps,
      sources: result.ragSources,
      iterations: result.iterations,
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
 * POST /api/chat/reset
 * Reset agent conversation history
 */
router.post('/reset', (req, res) => {
  try {
    agent.reset();
    res.json({ success: true, message: 'Conversation history reset' });
  } catch (error) {
    logger.error('Chat reset error:', error);
    res.status(500).json({ error: 'Failed to reset conversation' });
  }
});

export default router;
