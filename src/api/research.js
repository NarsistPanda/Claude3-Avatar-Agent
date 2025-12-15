import express from 'express';
import ResearchAgent from '../agents/research-agent.js';
import logger from '../services/logger.js';

const router = express.Router();
const researchAgent = new ResearchAgent();

/**
 * POST /api/research
 * Conduct deep research on a topic
 */
router.post('/', async (req, res) => {
  try {
    const { topic, depth = 'medium', saveToKnowledge = true } = req.body;

    if (!topic) {
      return res.status(400).json({ error: 'Topic is required' });
    }

    logger.info(`Research request: ${topic} (depth: ${depth})`);

    const result = await researchAgent.execute({
      topic,
      depth,
      saveToKnowledge,
    });

    res.json({
      success: true,
      ...result,
    });
  } catch (error) {
    logger.error('Research error:', error);
    res.status(500).json({
      error: 'Failed to conduct research',
      details: error.message,
    });
  }
});

/**
 * POST /api/research/quick
 * Quick research summary
 */
router.post('/quick', async (req, res) => {
  try {
    const { topic } = req.body;

    if (!topic) {
      return res.status(400).json({ error: 'Topic is required' });
    }

    logger.info(`Quick research request: ${topic}`);

    const result = await researchAgent.quickResearch(topic);

    res.json({
      success: true,
      ...result,
    });
  } catch (error) {
    logger.error('Quick research error:', error);
    res.status(500).json({
      error: 'Failed to conduct quick research',
      details: error.message,
    });
  }
});

export default router;
