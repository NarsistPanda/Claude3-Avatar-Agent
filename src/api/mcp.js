import express from 'express';
import MCPService from '../services/mcp-service.js';
import logger from '../services/logger.js';

const router = express.Router();
const mcpService = new MCPService();

// ========== OUTLOOK ROUTES ==========

/**
 * GET /api/mcp/outlook/emails
 * Get emails from Outlook
 */
router.get('/outlook/emails', async (req, res) => {
  try {
    const options = {
      folder: req.query.folder || 'inbox',
      limit: parseInt(req.query.limit) || 10,
      filter: req.query.filter,
      unreadOnly: req.query.unreadOnly === 'true',
    };

    const emails = await mcpService.getEmails(options);

    res.json({
      success: true,
      emails,
    });
  } catch (error) {
    logger.error('Outlook get emails error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/mcp/outlook/emails
 * Send email via Outlook
 */
router.post('/outlook/emails', async (req, res) => {
  try {
    const result = await mcpService.sendEmail(req.body);

    res.json({
      success: true,
      result,
    });
  } catch (error) {
    logger.error('Outlook send email error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/mcp/outlook/search
 * Search emails
 */
router.get('/outlook/search', async (req, res) => {
  try {
    const { q, limit = 10 } = req.query;

    if (!q) {
      return res.status(400).json({ error: 'Search query (q) is required' });
    }

    const results = await mcpService.searchEmails(q, parseInt(limit));

    res.json({
      success: true,
      results,
    });
  } catch (error) {
    logger.error('Outlook search error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/mcp/outlook/calendar
 * Get calendar events
 */
router.get('/outlook/calendar', async (req, res) => {
  try {
    const options = {
      startDate: req.query.startDate,
      endDate: req.query.endDate,
      limit: parseInt(req.query.limit) || 10,
    };

    const events = await mcpService.getCalendarEvents(options);

    res.json({
      success: true,
      events,
    });
  } catch (error) {
    logger.error('Outlook calendar error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/mcp/outlook/calendar
 * Create calendar event
 */
router.post('/outlook/calendar', async (req, res) => {
  try {
    const result = await mcpService.createCalendarEvent(req.body);

    res.json({
      success: true,
      result,
    });
  } catch (error) {
    logger.error('Outlook create event error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ========== SHAREPOINT ROUTES ==========

/**
 * GET /api/mcp/sharepoint/sites
 * List SharePoint sites
 */
router.get('/sharepoint/sites', async (req, res) => {
  try {
    const sites = await mcpService.listSites();

    res.json({
      success: true,
      sites,
    });
  } catch (error) {
    logger.error('SharePoint list sites error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/mcp/sharepoint/sites/:siteId
 * Get SharePoint site information
 */
router.get('/sharepoint/sites/:siteId', async (req, res) => {
  try {
    const site = await mcpService.getSiteInfo(req.params.siteId);

    res.json({
      success: true,
      site,
    });
  } catch (error) {
    logger.error('SharePoint get site error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/mcp/sharepoint/documents
 * Get SharePoint documents
 */
router.get('/sharepoint/documents', async (req, res) => {
  try {
    const { siteId, library } = req.query;

    if (!siteId || !library) {
      return res.status(400).json({ error: 'siteId and library are required' });
    }

    const options = {
      limit: parseInt(req.query.limit) || 20,
      filter: req.query.filter,
    };

    const documents = await mcpService.getDocuments(siteId, library, options);

    res.json({
      success: true,
      documents,
    });
  } catch (error) {
    logger.error('SharePoint get documents error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/mcp/sharepoint/search
 * Search SharePoint
 */
router.get('/sharepoint/search', async (req, res) => {
  try {
    const { q, siteId } = req.query;

    if (!q) {
      return res.status(400).json({ error: 'Search query (q) is required' });
    }

    const results = await mcpService.searchSharePoint(q, siteId);

    res.json({
      success: true,
      results,
    });
  } catch (error) {
    logger.error('SharePoint search error:', error);
    res.status(500).json({ error: error.message });
  }
});

// ========== ONEDRIVE ROUTES ==========

/**
 * GET /api/mcp/onedrive/files
 * List OneDrive files
 */
router.get('/onedrive/files', async (req, res) => {
  try {
    const path = req.query.path || '/';
    const options = {
      limit: parseInt(req.query.limit) || 20,
    };

    const files = await mcpService.listFiles(path, options);

    res.json({
      success: true,
      files,
    });
  } catch (error) {
    logger.error('OneDrive list files error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/mcp/onedrive/files/:fileId
 * Get OneDrive file content
 */
router.get('/onedrive/files/:fileId', async (req, res) => {
  try {
    const content = await mcpService.getFileContent(req.params.fileId);

    res.json({
      success: true,
      content,
    });
  } catch (error) {
    logger.error('OneDrive get file error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * POST /api/mcp/onedrive/files
 * Upload file to OneDrive
 */
router.post('/onedrive/files', async (req, res) => {
  try {
    const { path, fileName, content } = req.body;

    if (!fileName || !content) {
      return res.status(400).json({ error: 'fileName and content are required' });
    }

    const result = await mcpService.uploadFile(path || '/', fileName, content);

    res.json({
      success: true,
      result,
    });
  } catch (error) {
    logger.error('OneDrive upload error:', error);
    res.status(500).json({ error: error.message });
  }
});

/**
 * GET /api/mcp/onedrive/search
 * Search OneDrive
 */
router.get('/onedrive/search', async (req, res) => {
  try {
    const { q } = req.query;

    if (!q) {
      return res.status(400).json({ error: 'Search query (q) is required' });
    }

    const results = await mcpService.searchOneDrive(q);

    res.json({
      success: true,
      results,
    });
  } catch (error) {
    logger.error('OneDrive search error:', error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
