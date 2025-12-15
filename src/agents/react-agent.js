import { ChatOpenAI } from '@langchain/openai';
import logger from '../services/logger.js';
import ragService from '../services/rag-service.js';

/**
 * Advanced ReAct (Reasoning + Acting) Agent Implementation
 * Follows the ReAct pattern: Thought -> Action -> Observation loop
 */
class ReActAgent {
  constructor(tools = []) {
    this.llm = new ChatOpenAI({
      modelName: process.env.OPENAI_MODEL || 'gpt-4-turbo-preview',
      temperature: 0.7,
      openAIApiKey: process.env.OPENAI_API_KEY,
    });

    this.tools = new Map();
    this.maxIterations = 10;
    this.conversationHistory = [];

    // Register tools
    tools.forEach(tool => this.registerTool(tool));
  }

  /**
   * Register a tool for the agent to use
   */
  registerTool(tool) {
    if (!tool.name || !tool.description || !tool.execute) {
      throw new Error('Tool must have name, description, and execute function');
    }

    this.tools.set(tool.name, tool);
    logger.info(`Registered tool: ${tool.name}`);
  }

  /**
   * Get tool descriptions for the prompt
   */
  getToolDescriptions() {
    const descriptions = [];
    this.tools.forEach((tool, name) => {
      descriptions.push(`- ${name}: ${tool.description}`);
    });
    return descriptions.join('\n');
  }

  /**
   * Main execution method following ReAct pattern
   */
  async execute(userQuery, context = {}) {
    try {
      logger.info(`ReAct Agent executing query: ${userQuery}`);

      this.conversationHistory = [];
      let iteration = 0;
      let finalAnswer = null;

      // Retrieve relevant context from RAG
      const ragContext = await ragService.retrieveContext(userQuery);

      const systemPrompt = this.buildSystemPrompt(ragContext.context);

      while (iteration < this.maxIterations && !finalAnswer) {
        iteration++;
        logger.info(`ReAct iteration ${iteration}/${this.maxIterations}`);

        // Generate reasoning and action
        const step = await this.reasonAndAct(userQuery, systemPrompt, context);

        if (step.type === 'final_answer') {
          finalAnswer = step.content;
          break;
        }

        if (step.type === 'action') {
          // Execute action and get observation
          const observation = await this.executeAction(step.action, step.actionInput);

          // Add to history
          this.conversationHistory.push({
            thought: step.thought,
            action: step.action,
            actionInput: step.actionInput,
            observation,
          });
        }
      }

      if (!finalAnswer) {
        finalAnswer = 'I apologize, but I was unable to complete the task within the maximum number of iterations. Please try rephrasing your request.';
      }

      return {
        answer: finalAnswer,
        steps: this.conversationHistory,
        ragSources: ragContext.sources,
        iterations: iteration,
      };
    } catch (error) {
      logger.error('ReAct agent execution error:', error);
      throw error;
    }
  }

  /**
   * Build system prompt with ReAct instructions
   */
  buildSystemPrompt(ragContext) {
    return `You are an advanced AI agent following the ReAct (Reasoning + Acting) pattern.

Your task is to answer questions and complete tasks by reasoning step-by-step and taking actions.

TOOLS AVAILABLE:
${this.getToolDescriptions()}

RELEVANT CONTEXT FROM KNOWLEDGE BASE:
${ragContext || 'No relevant context found.'}

INSTRUCTIONS:
You must respond in one of two formats:

FORMAT 1 - Reasoning and Action:
Thought: [Your reasoning about what to do next]
Action: [Tool name to use]
Action Input: [Input for the tool]

FORMAT 2 - Final Answer:
Thought: [Your final reasoning]
Final Answer: [Your complete answer to the user]

RULES:
1. Always start with a Thought explaining your reasoning
2. Use tools to gather information or perform actions
3. After each action, you'll receive an Observation
4. Continue reasoning and acting until you have enough information
5. When you have a complete answer, use the Final Answer format
6. Be thorough but efficient - aim for the minimum steps needed
7. If a tool fails, reason about alternatives
8. Cite sources from the knowledge base when relevant

HISTORY:
${this.formatHistory()}

Now, proceed with your reasoning:`;
  }

  /**
   * Format conversation history
   */
  formatHistory() {
    if (this.conversationHistory.length === 0) {
      return 'No previous steps.';
    }

    return this.conversationHistory
      .map((step, i) => {
        return `Step ${i + 1}:
Thought: ${step.thought}
Action: ${step.action}
Action Input: ${JSON.stringify(step.actionInput)}
Observation: ${step.observation}`;
      })
      .join('\n\n');
  }

  /**
   * Reason about the next action to take
   */
  async reasonAndAct(userQuery, systemPrompt, context) {
    const messages = [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userQuery },
    ];

    const response = await this.llm.invoke(messages);
    const content = response.content;

    // Parse the response
    const parsed = this.parseResponse(content);

    logger.info('Agent reasoning:', {
      thought: parsed.thought,
      action: parsed.action,
      type: parsed.type,
    });

    return parsed;
  }

  /**
   * Parse agent response into structured format
   */
  parseResponse(content) {
    const thoughtMatch = content.match(/Thought:\s*(.+?)(?=\n(?:Action|Final Answer):|$)/s);
    const actionMatch = content.match(/Action:\s*(.+?)(?=\n|$)/);
    const actionInputMatch = content.match(/Action Input:\s*(.+?)(?=\n|$)/s);
    const finalAnswerMatch = content.match(/Final Answer:\s*(.+?)$/s);

    const thought = thoughtMatch ? thoughtMatch[1].trim() : '';

    if (finalAnswerMatch) {
      return {
        type: 'final_answer',
        thought,
        content: finalAnswerMatch[1].trim(),
      };
    }

    if (actionMatch) {
      let actionInput = actionInputMatch ? actionInputMatch[1].trim() : '';

      // Try to parse as JSON if it looks like JSON
      try {
        if (actionInput.startsWith('{') || actionInput.startsWith('[')) {
          actionInput = JSON.parse(actionInput);
        }
      } catch (e) {
        // Keep as string if not valid JSON
      }

      return {
        type: 'action',
        thought,
        action: actionMatch[1].trim(),
        actionInput,
      };
    }

    // If we can't parse properly, treat as final answer
    return {
      type: 'final_answer',
      thought,
      content: content,
    };
  }

  /**
   * Execute an action using the specified tool
   */
  async executeAction(actionName, actionInput) {
    try {
      const tool = this.tools.get(actionName);

      if (!tool) {
        return `Error: Tool "${actionName}" not found. Available tools: ${Array.from(this.tools.keys()).join(', ')}`;
      }

      logger.info(`Executing tool: ${actionName}`);
      const result = await tool.execute(actionInput);

      return typeof result === 'string' ? result : JSON.stringify(result);
    } catch (error) {
      logger.error(`Tool execution error (${actionName}):`, error);
      return `Error executing ${actionName}: ${error.message}`;
    }
  }

  /**
   * Clear conversation history
   */
  reset() {
    this.conversationHistory = [];
  }
}

export default ReActAgent;
