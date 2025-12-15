import axios from 'axios';
import logger from './logger.js';

/**
 * n8n Relay Service
 * Relays requests from Avatar UI to n8n workflows
 */
class N8nRelayService {
  constructor() {
    this.n8nWebhookUrl = process.env.N8N_WEBHOOK_URL || 'http://n8n:5678/webhook';
    this.n8nApiKey = process.env.N8N_API_KEY;
  }

  /**
   * Send message to n8n AI agent workflow
   */
  async sendToAgent(message, context = {}) {
    try {
      logger.info('Relaying message to n8n agent:', { message: message.substring(0, 100) });

      const payload = {
        message,
        context,
        timestamp: new Date().toISOString(),
      };

      const headers = {
        'Content-Type': 'application/json',
      };

      if (this.n8nApiKey) {
        headers['X-N8N-API-KEY'] = this.n8nApiKey;
      }

      // Send to n8n webhook
      const response = await axios.post(
        `${this.n8nWebhookUrl}/agent-chat`,
        payload,
        {
          headers,
          timeout: 120000, // 2 minutes timeout for complex agent tasks
        }
      );

      logger.info('Received response from n8n agent');

      return response.data;
    } catch (error) {
      logger.error('n8n relay error:', error.message);
      throw new Error(`Failed to communicate with n8n: ${error.message}`);
    }
  }

  /**
   * Test n8n connection
   */
  async testConnection() {
    try {
      // Try to ping n8n health endpoint
      const response = await axios.get('http://n8n:5678/healthz', {
        timeout: 5000,
      });

      return response.status === 200;
    } catch (error) {
      logger.error('n8n connection test failed:', error.message);
      return false;
    }
  }
}

// Export singleton instance
export default new N8nRelayService();
