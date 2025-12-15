import axios from 'axios';
import logger from './logger.js';

/**
 * Microsoft MCP (Model Context Protocol) Integration Service
 * Provides access to Outlook, SharePoint, and OneDrive
 */
class MCPService {
  constructor() {
    this.endpoints = {
      outlook: process.env.OUTLOOK_MCP_ENDPOINT || 'http://localhost:8001',
      sharepoint: process.env.SHAREPOINT_MCP_ENDPOINT || 'http://localhost:8002',
      onedrive: process.env.ONEDRIVE_MCP_ENDPOINT || 'http://localhost:8003',
    };

    this.credentials = {
      clientId: process.env.MICROSOFT_CLIENT_ID,
      clientSecret: process.env.MICROSOFT_CLIENT_SECRET,
      tenantId: process.env.MICROSOFT_TENANT_ID,
    };
  }

  /**
   * Generic MCP request handler
   */
  async request(service, method, endpoint, data = null) {
    try {
      const baseUrl = this.endpoints[service];
      if (!baseUrl) {
        throw new Error(`Unknown MCP service: ${service}`);
      }

      const config = {
        method,
        url: `${baseUrl}${endpoint}`,
        headers: {
          'Content-Type': 'application/json',
          'X-MS-Client-Id': this.credentials.clientId,
        },
      };

      if (data) {
        config.data = data;
      }

      logger.info(`MCP ${service} request: ${method} ${endpoint}`);
      const response = await axios(config);

      return response.data;
    } catch (error) {
      logger.error(`MCP ${service} request failed:`, error.message);
      throw new Error(`MCP ${service} error: ${error.message}`);
    }
  }

  // ========== OUTLOOK MCP ==========

  /**
   * Get emails from Outlook
   */
  async getEmails(options = {}) {
    const {
      folder = 'inbox',
      limit = 10,
      filter = null,
      unreadOnly = false,
    } = options;

    const params = new URLSearchParams({
      folder,
      limit: limit.toString(),
      ...(filter && { filter }),
      ...(unreadOnly && { unreadOnly: 'true' }),
    });

    return this.request('outlook', 'GET', `/messages?${params}`);
  }

  /**
   * Send email via Outlook
   */
  async sendEmail(emailData) {
    const { to, subject, body, cc = null, bcc = null, attachments = [] } = emailData;

    if (!to || !subject || !body) {
      throw new Error('Email must have to, subject, and body');
    }

    return this.request('outlook', 'POST', '/messages/send', {
      to,
      subject,
      body,
      cc,
      bcc,
      attachments,
    });
  }

  /**
   * Search emails
   */
  async searchEmails(query, limit = 10) {
    return this.request('outlook', 'GET', `/messages/search?q=${encodeURIComponent(query)}&limit=${limit}`);
  }

  /**
   * Get calendar events
   */
  async getCalendarEvents(options = {}) {
    const {
      startDate = new Date().toISOString(),
      endDate = null,
      limit = 10,
    } = options;

    const params = new URLSearchParams({
      startDate,
      limit: limit.toString(),
      ...(endDate && { endDate }),
    });

    return this.request('outlook', 'GET', `/calendar/events?${params}`);
  }

  /**
   * Create calendar event
   */
  async createCalendarEvent(eventData) {
    return this.request('outlook', 'POST', '/calendar/events', eventData);
  }

  // ========== SHAREPOINT MCP ==========

  /**
   * Get SharePoint site information
   */
  async getSiteInfo(siteId) {
    return this.request('sharepoint', 'GET', `/sites/${siteId}`);
  }

  /**
   * List SharePoint sites
   */
  async listSites() {
    return this.request('sharepoint', 'GET', '/sites');
  }

  /**
   * Get documents from SharePoint library
   */
  async getDocuments(siteId, libraryName, options = {}) {
    const { limit = 20, filter = null } = options;

    const params = new URLSearchParams({
      limit: limit.toString(),
      ...(filter && { filter }),
    });

    return this.request('sharepoint', 'GET', `/sites/${siteId}/libraries/${libraryName}/documents?${params}`);
  }

  /**
   * Search SharePoint
   */
  async searchSharePoint(query, siteId = null) {
    const params = new URLSearchParams({ q: query });
    if (siteId) {
      params.append('siteId', siteId);
    }

    return this.request('sharepoint', 'GET', `/search?${params}`);
  }

  /**
   * Get SharePoint list items
   */
  async getListItems(siteId, listName, options = {}) {
    const { limit = 20, filter = null } = options;

    const params = new URLSearchParams({
      limit: limit.toString(),
      ...(filter && { filter }),
    });

    return this.request('sharepoint', 'GET', `/sites/${siteId}/lists/${listName}/items?${params}`);
  }

  /**
   * Create SharePoint list item
   */
  async createListItem(siteId, listName, itemData) {
    return this.request('sharepoint', 'POST', `/sites/${siteId}/lists/${listName}/items`, itemData);
  }

  // ========== ONEDRIVE MCP ==========

  /**
   * List OneDrive files
   */
  async listFiles(path = '/', options = {}) {
    const { limit = 20 } = options;

    const params = new URLSearchParams({
      path: encodeURIComponent(path),
      limit: limit.toString(),
    });

    return this.request('onedrive', 'GET', `/files?${params}`);
  }

  /**
   * Get file content from OneDrive
   */
  async getFileContent(fileId) {
    return this.request('onedrive', 'GET', `/files/${fileId}/content`);
  }

  /**
   * Upload file to OneDrive
   */
  async uploadFile(path, fileName, content) {
    return this.request('onedrive', 'POST', '/files/upload', {
      path,
      fileName,
      content,
    });
  }

  /**
   * Search OneDrive
   */
  async searchOneDrive(query) {
    return this.request('onedrive', 'GET', `/search?q=${encodeURIComponent(query)}`);
  }

  /**
   * Get file metadata
   */
  async getFileMetadata(fileId) {
    return this.request('onedrive', 'GET', `/files/${fileId}/metadata`);
  }

  /**
   * Share file/folder
   */
  async shareFile(fileId, options = {}) {
    const { type = 'view', scope = 'anonymous' } = options;

    return this.request('onedrive', 'POST', `/files/${fileId}/share`, {
      type,
      scope,
    });
  }
}

// Export as tools for ReAct agent
export const outlookTool = {
  name: 'outlook',
  description: 'Access Outlook emails and calendar. Operations: getEmails, sendEmail, searchEmails, getCalendarEvents, createCalendarEvent',
  execute: async (input) => {
    const mcp = new MCPService();
    const { operation, ...params } = typeof input === 'string'
      ? { operation: 'getEmails' }
      : input;

    switch (operation) {
      case 'getEmails':
        return mcp.getEmails(params);
      case 'sendEmail':
        return mcp.sendEmail(params);
      case 'searchEmails':
        return mcp.searchEmails(params.query, params.limit);
      case 'getCalendarEvents':
        return mcp.getCalendarEvents(params);
      case 'createCalendarEvent':
        return mcp.createCalendarEvent(params);
      default:
        throw new Error(`Unknown Outlook operation: ${operation}`);
    }
  },
};

export const sharepointTool = {
  name: 'sharepoint',
  description: 'Access SharePoint sites, documents, and lists. Operations: listSites, getDocuments, searchSharePoint, getListItems, createListItem',
  execute: async (input) => {
    const mcp = new MCPService();
    const { operation, ...params } = typeof input === 'string'
      ? { operation: 'listSites' }
      : input;

    switch (operation) {
      case 'listSites':
        return mcp.listSites();
      case 'getSiteInfo':
        return mcp.getSiteInfo(params.siteId);
      case 'getDocuments':
        return mcp.getDocuments(params.siteId, params.libraryName, params);
      case 'searchSharePoint':
        return mcp.searchSharePoint(params.query, params.siteId);
      case 'getListItems':
        return mcp.getListItems(params.siteId, params.listName, params);
      case 'createListItem':
        return mcp.createListItem(params.siteId, params.listName, params.itemData);
      default:
        throw new Error(`Unknown SharePoint operation: ${operation}`);
    }
  },
};

export const onedriveTool = {
  name: 'onedrive',
  description: 'Access OneDrive files and folders. Operations: listFiles, getFileContent, uploadFile, searchOneDrive, getFileMetadata, shareFile',
  execute: async (input) => {
    const mcp = new MCPService();
    const { operation, ...params } = typeof input === 'string'
      ? { operation: 'listFiles' }
      : input;

    switch (operation) {
      case 'listFiles':
        return mcp.listFiles(params.path, params);
      case 'getFileContent':
        return mcp.getFileContent(params.fileId);
      case 'uploadFile':
        return mcp.uploadFile(params.path, params.fileName, params.content);
      case 'searchOneDrive':
        return mcp.searchOneDrive(params.query);
      case 'getFileMetadata':
        return mcp.getFileMetadata(params.fileId);
      case 'shareFile':
        return mcp.shareFile(params.fileId, params);
      default:
        throw new Error(`Unknown OneDrive operation: ${operation}`);
    }
  },
};

export default MCPService;
