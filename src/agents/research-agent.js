import { ChatOpenAI } from '@langchain/openai';
import axios from 'axios';
import logger from '../services/logger.js';
import ragService from '../services/rag-service.js';

/**
 * Deep Research Agent - Agent-as-a-Tool pattern
 * Conducts comprehensive research on topics
 */
class ResearchAgent {
  constructor() {
    this.llm = new ChatOpenAI({
      modelName: process.env.OPENAI_MODEL || 'gpt-4-turbo-preview',
      temperature: 0.7,
      openAIApiKey: process.env.OPENAI_API_KEY,
    });
  }

  /**
   * Execute research task
   */
  async execute(input) {
    try {
      const { topic, depth = 'medium', saveToKnowledge = true } =
        typeof input === 'string' ? { topic: input } : input;

      logger.info(`Research Agent starting research on: ${topic}`);

      // Phase 1: Planning
      const plan = await this.createResearchPlan(topic, depth);
      logger.info('Research plan created:', plan);

      // Phase 2: Information Gathering
      const findings = await this.gatherInformation(plan);

      // Phase 3: Synthesis
      const synthesis = await this.synthesizeFindings(topic, findings);

      // Phase 4: Save to knowledge base
      if (saveToKnowledge) {
        await this.saveToKnowledgeBase(topic, synthesis, findings);
      }

      return {
        topic,
        plan,
        findings,
        synthesis,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      logger.error('Research agent error:', error);
      throw error;
    }
  }

  /**
   * Create a research plan
   */
  async createResearchPlan(topic, depth) {
    const prompt = `Create a research plan for the topic: "${topic}"

Depth level: ${depth}

Create a structured research plan with:
1. Key questions to answer (3-5 questions)
2. Information sources to consult
3. Aspects to investigate

Respond in JSON format:
{
  "questions": ["question1", "question2", ...],
  "sources": ["source1", "source2", ...],
  "aspects": ["aspect1", "aspect2", ...]
}`;

    const response = await this.llm.invoke([{ role: 'user', content: prompt }]);

    try {
      // Extract JSON from response
      const jsonMatch = response.content.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
    } catch (e) {
      logger.warn('Failed to parse research plan as JSON, using default structure');
    }

    // Default plan if parsing fails
    return {
      questions: [
        `What is ${topic}?`,
        `What are the key components of ${topic}?`,
        `What are the applications of ${topic}?`,
      ],
      sources: ['knowledge_base', 'reasoning'],
      aspects: ['definition', 'components', 'applications', 'benefits', 'challenges'],
    };
  }

  /**
   * Gather information based on research plan
   */
  async gatherInformation(plan) {
    const findings = [];

    // Search knowledge base for each question
    for (const question of plan.questions) {
      try {
        const ragResults = await ragService.query(question, { nResults: 3 });

        if (ragResults.length > 0) {
          findings.push({
            question,
            source: 'knowledge_base',
            information: ragResults.map(r => r.document).join('\n\n'),
            relevance: ragResults[0].distance ? 1 - ragResults[0].distance : 0.5,
          });
        }
      } catch (error) {
        logger.warn(`Failed to query knowledge base for: ${question}`, error);
      }

      // Use LLM reasoning as fallback
      if (findings.filter(f => f.question === question).length === 0) {
        const reasoning = await this.reasonAbout(question);
        findings.push({
          question,
          source: 'reasoning',
          information: reasoning,
          relevance: 0.7,
        });
      }
    }

    // Investigate each aspect
    for (const aspect of plan.aspects) {
      const reasoning = await this.reasonAbout(`Explain the ${aspect} of the topic`);
      findings.push({
        aspect,
        source: 'reasoning',
        information: reasoning,
        relevance: 0.6,
      });
    }

    return findings;
  }

  /**
   * Use LLM to reason about a question
   */
  async reasonAbout(question) {
    const prompt = `Provide a comprehensive answer to the following question:

${question}

Be detailed, accurate, and cite general knowledge where applicable.`;

    const response = await this.llm.invoke([{ role: 'user', content: prompt }]);
    return response.content;
  }

  /**
   * Synthesize findings into a comprehensive report
   */
  async synthesizeFindings(topic, findings) {
    const findingsText = findings
      .map(f => {
        const label = f.question || f.aspect;
        return `### ${label}\nSource: ${f.source}\n${f.information}`;
      })
      .join('\n\n---\n\n');

    const prompt = `Synthesize the following research findings into a comprehensive, well-structured report about "${topic}":

${findingsText}

Create a report with:
1. Executive Summary
2. Key Findings
3. Detailed Analysis
4. Conclusions
5. Recommendations (if applicable)

Format in markdown.`;

    const response = await this.llm.invoke([{ role: 'user', content: prompt }]);
    return response.content;
  }

  /**
   * Save research results to knowledge base
   */
  async saveToKnowledgeBase(topic, synthesis, findings) {
    try {
      const documents = [
        {
          id: `research_${topic.replace(/\s+/g, '_')}_${Date.now()}`,
          text: synthesis,
          metadata: {
            type: 'research_report',
            topic,
            timestamp: new Date().toISOString(),
            findingsCount: findings.length,
          },
        },
      ];

      // Also save individual findings
      findings.forEach((finding, i) => {
        documents.push({
          id: `finding_${topic.replace(/\s+/g, '_')}_${Date.now()}_${i}`,
          text: finding.information,
          metadata: {
            type: 'research_finding',
            topic,
            question: finding.question,
            aspect: finding.aspect,
            source: finding.source,
            relevance: finding.relevance,
            timestamp: new Date().toISOString(),
          },
        });
      });

      await ragService.addDocuments(documents);
      logger.info(`Saved ${documents.length} research documents to knowledge base`);
    } catch (error) {
      logger.error('Failed to save research to knowledge base:', error);
      // Don't throw - research is still valid even if save fails
    }
  }

  /**
   * Quick research summary (lighter version)
   */
  async quickResearch(topic) {
    try {
      // Check knowledge base first
      const ragResults = await ragService.query(topic, { nResults: 5 });

      if (ragResults.length > 0) {
        const context = ragResults.map(r => r.document).join('\n\n');

        const prompt = `Based on this information, provide a concise summary about "${topic}":

${context}

Provide a 2-3 paragraph summary highlighting the most important points.`;

        const response = await this.llm.invoke([{ role: 'user', content: prompt }]);

        return {
          topic,
          summary: response.content,
          sources: ragResults.length,
          timestamp: new Date().toISOString(),
        };
      }

      // Fallback to LLM knowledge
      const response = await this.llm.invoke([
        { role: 'user', content: `Provide a concise 2-3 paragraph summary about: ${topic}` }
      ]);

      return {
        topic,
        summary: response.content,
        sources: 0,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      logger.error('Quick research error:', error);
      throw error;
    }
  }
}

// Export as tool interface
export const researchTool = {
  name: 'research',
  description: 'Conduct deep research on a topic. Input: { topic: string, depth?: "quick" | "medium" | "deep" }',
  execute: async (input) => {
    const agent = new ResearchAgent();
    const { depth = 'medium' } = typeof input === 'string' ? { topic: input } : input;

    if (depth === 'quick') {
      return agent.quickResearch(typeof input === 'string' ? input : input.topic);
    }

    return agent.execute(input);
  },
};

export default ResearchAgent;
