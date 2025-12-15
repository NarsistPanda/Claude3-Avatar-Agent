import express from 'express';
import azureAvatarService from '../services/azure-avatar-service.js';
import logger from '../services/logger.js';

const router = express.Router();

/**
 * GET /api/avatar/token
 * Get Azure Speech token for client-side SDK
 */
router.get('/token', async (req, res) => {
  try {
    const tokenData = await azureAvatarService.getToken();

    res.json({
      success: true,
      ...tokenData,
    });
  } catch (error) {
    logger.error('Avatar token error:', error);
    res.status(500).json({
      error: 'Failed to get avatar token',
      details: error.message,
    });
  }
});

/**
 * GET /api/avatar/config
 * Get avatar configuration
 */
router.get('/config', (req, res) => {
  try {
    const config = azureAvatarService.getAvatarConfig();

    res.json({
      success: true,
      config,
    });
  } catch (error) {
    logger.error('Avatar config error:', error);
    res.status(500).json({ error: 'Failed to get avatar config' });
  }
});

/**
 * GET /api/avatar/characters
 * Get available avatar characters
 */
router.get('/characters', (req, res) => {
  try {
    const avatars = azureAvatarService.getAvailableAvatars();

    res.json({
      success: true,
      avatars,
    });
  } catch (error) {
    logger.error('Avatar characters error:', error);
    res.status(500).json({ error: 'Failed to get avatar characters' });
  }
});

/**
 * GET /api/avatar/voices
 * Get available voices
 */
router.get('/voices', (req, res) => {
  try {
    const voices = azureAvatarService.getAvailableVoices();

    res.json({
      success: true,
      voices,
    });
  } catch (error) {
    logger.error('Avatar voices error:', error);
    res.status(500).json({ error: 'Failed to get avatar voices' });
  }
});

/**
 * POST /api/avatar/synthesize
 * Synthesize speech with avatar (server-side)
 */
router.post('/synthesize', async (req, res) => {
  try {
    const { text, options = {} } = req.body;

    if (!text) {
      return res.status(400).json({ error: 'Text is required' });
    }

    // For server-side synthesis, you would stream the audio
    // For now, we'll acknowledge the request
    res.json({
      success: true,
      message: 'Speech synthesis initiated',
      text,
    });
  } catch (error) {
    logger.error('Avatar synthesis error:', error);
    res.status(500).json({
      error: 'Failed to synthesize speech',
      details: error.message,
    });
  }
});

export default router;
