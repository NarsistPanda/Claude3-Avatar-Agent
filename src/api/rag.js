import express from 'express';
import ragService from '../services/rag-service.js';
import logger from '../services/logger.js';

const router = express.Router();

/**
 * POST /api/rag/query
 * Query the RAG knowledge base
 */
router.post('/query', async (req, res) => {
  try {
    const { query, options = {} } = req.body;

    if (!query) {
      return res.status(400).json({ error: 'Query is required' });
    }

    const results = await ragService.query(query, options);

    res.json({
      success: true,
      results,
      count: results.length,
    });
  } catch (error) {
    logger.error('RAG query error:', error);
    res.status(500).json({
      error: 'Failed to query knowledge base',
      details: error.message,
    });
  }
});

/**
 * POST /api/rag/documents
 * Add documents to knowledge base
 */
router.post('/documents', async (req, res) => {
  try {
    const { documents } = req.body;

    if (!documents || !Array.isArray(documents)) {
      return res.status(400).json({ error: 'Documents array is required' });
    }

    const result = await ragService.addDocuments(documents);

    res.json({
      success: true,
      ...result,
    });
  } catch (error) {
    logger.error('RAG add documents error:', error);
    res.status(500).json({
      error: 'Failed to add documents',
      details: error.message,
    });
  }
});

/**
 * DELETE /api/rag/documents
 * Delete documents from knowledge base
 */
router.delete('/documents', async (req, res) => {
  try {
    const { ids } = req.body;

    if (!ids || !Array.isArray(ids)) {
      return res.status(400).json({ error: 'Document IDs array is required' });
    }

    const result = await ragService.deleteDocuments(ids);

    res.json({
      success: true,
      ...result,
    });
  } catch (error) {
    logger.error('RAG delete documents error:', error);
    res.status(500).json({
      error: 'Failed to delete documents',
      details: error.message,
    });
  }
});

/**
 * GET /api/rag/stats
 * Get knowledge base statistics
 */
router.get('/stats', async (req, res) => {
  try {
    const stats = await ragService.getStats();

    res.json({
      success: true,
      ...stats,
    });
  } catch (error) {
    logger.error('RAG stats error:', error);
    res.status(500).json({
      error: 'Failed to get statistics',
      details: error.message,
    });
  }
});

/**
 * POST /api/rag/clear
 * Clear all documents from knowledge base
 */
router.post('/clear', async (req, res) => {
  try {
    const result = await ragService.clearCollection();

    res.json({
      success: true,
      message: 'Knowledge base cleared',
    });
  } catch (error) {
    logger.error('RAG clear error:', error);
    res.status(500).json({
      error: 'Failed to clear knowledge base',
      details: error.message,
    });
  }
});

export default router;
