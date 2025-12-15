import { ChromaClient } from 'chromadb';
import { OpenAIEmbeddings } from '@langchain/openai';
import logger from './logger.js';

class RAGService {
  constructor() {
    this.client = null;
    this.collection = null;
    this.embeddings = null;
    this.collectionName = 'agent_knowledge_base';
  }

  async initialize() {
    try {
      const chromaHost = process.env.CHROMA_HOST || 'localhost';
      const chromaPort = process.env.CHROMA_PORT || '8000';

      // Initialize ChromaDB client
      this.client = new ChromaClient({
        path: `http://${chromaHost}:${chromaPort}`,
      });

      // Initialize OpenAI embeddings
      this.embeddings = new OpenAIEmbeddings({
        openAIApiKey: process.env.OPENAI_API_KEY,
        modelName: 'text-embedding-3-small', // Cost-effective embedding model
      });

      // Get or create collection
      try {
        this.collection = await this.client.getOrCreateCollection({
          name: this.collectionName,
          metadata: { description: 'Agent knowledge base for RAG' },
        });
      } catch (error) {
        logger.warn('Collection may already exist, attempting to get it:', error);
        this.collection = await this.client.getCollection({
          name: this.collectionName,
        });
      }

      logger.info('RAG service initialized with ChromaDB');
    } catch (error) {
      logger.error('Failed to initialize RAG service:', error);
      throw error;
    }
  }

  /**
   * Add documents to the knowledge base
   */
  async addDocuments(documents) {
    try {
      if (!Array.isArray(documents) || documents.length === 0) {
        throw new Error('Documents must be a non-empty array');
      }

      const ids = [];
      const embeddings = [];
      const metadatas = [];
      const documents_data = [];

      for (const doc of documents) {
        const { id, text, metadata = {} } = doc;

        if (!id || !text) {
          throw new Error('Each document must have an id and text');
        }

        // Generate embedding
        const embedding = await this.embeddings.embedQuery(text);

        ids.push(id);
        embeddings.push(embedding);
        metadatas.push({
          ...metadata,
          timestamp: new Date().toISOString(),
        });
        documents_data.push(text);
      }

      // Add to ChromaDB
      await this.collection.add({
        ids,
        embeddings,
        metadatas,
        documents: documents_data,
      });

      logger.info(`Added ${documents.length} documents to RAG knowledge base`);
      return { success: true, count: documents.length };
    } catch (error) {
      logger.error('Failed to add documents to RAG:', error);
      throw error;
    }
  }

  /**
   * Query the knowledge base
   */
  async query(queryText, options = {}) {
    try {
      const {
        nResults = 5,
        filter = null,
        includeMetadata = true,
      } = options;

      // Generate query embedding
      const queryEmbedding = await this.embeddings.embedQuery(queryText);

      // Query ChromaDB
      const results = await this.collection.query({
        queryEmbeddings: [queryEmbedding],
        nResults,
        where: filter,
      });

      // Format results
      const formattedResults = [];
      if (results.ids && results.ids[0]) {
        for (let i = 0; i < results.ids[0].length; i++) {
          formattedResults.push({
            id: results.ids[0][i],
            document: results.documents[0][i],
            distance: results.distances ? results.distances[0][i] : null,
            metadata: includeMetadata && results.metadatas ? results.metadatas[0][i] : {},
          });
        }
      }

      logger.info(`RAG query returned ${formattedResults.length} results`);
      return formattedResults;
    } catch (error) {
      logger.error('Failed to query RAG:', error);
      throw error;
    }
  }

  /**
   * Retrieve context for agent reasoning
   */
  async retrieveContext(query, maxTokens = 2000) {
    try {
      const results = await this.query(query, { nResults: 10 });

      // Build context from results
      let context = '';
      let tokenCount = 0;
      const approximateTokensPerChar = 0.25;

      for (const result of results) {
        const docText = result.document;
        const docTokens = Math.ceil(docText.length * approximateTokensPerChar);

        if (tokenCount + docTokens > maxTokens) {
          break;
        }

        context += `\n---\n${docText}`;
        tokenCount += docTokens;
      }

      return {
        context: context.trim(),
        sources: results.map(r => ({
          id: r.id,
          relevance: 1 - (r.distance || 0),
          metadata: r.metadata,
        })),
      };
    } catch (error) {
      logger.error('Failed to retrieve context:', error);
      throw error;
    }
  }

  /**
   * Delete documents from knowledge base
   */
  async deleteDocuments(ids) {
    try {
      await this.collection.delete({
        ids,
      });

      logger.info(`Deleted ${ids.length} documents from RAG knowledge base`);
      return { success: true, count: ids.length };
    } catch (error) {
      logger.error('Failed to delete documents:', error);
      throw error;
    }
  }

  /**
   * Get collection statistics
   */
  async getStats() {
    try {
      const count = await this.collection.count();

      return {
        collectionName: this.collectionName,
        documentCount: count,
        embeddingModel: 'text-embedding-3-small',
      };
    } catch (error) {
      logger.error('Failed to get RAG stats:', error);
      throw error;
    }
  }

  /**
   * Clear all documents from collection
   */
  async clearCollection() {
    try {
      await this.client.deleteCollection({ name: this.collectionName });
      this.collection = await this.client.createCollection({
        name: this.collectionName,
        metadata: { description: 'Agent knowledge base for RAG' },
      });

      logger.info('Cleared RAG knowledge base');
      return { success: true };
    } catch (error) {
      logger.error('Failed to clear collection:', error);
      throw error;
    }
  }
}

// Export singleton instance
const ragService = new RAGService();

export const initializeRAG = () => ragService.initialize();
export default ragService;
