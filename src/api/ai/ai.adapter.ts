import axios from 'axios';
import { config } from '@/config';
import { logger } from '@/lib/logger';
import { Language } from '@/types';

/**
 * AI adapter class for different AI providers
 */
export class AIAdapter {
  private apiKey: string;
  private provider: string;
  private baseUrl: string;

  constructor() {
    this.apiKey = config.ai.apiKey || '';
    this.provider = config.ai.provider || 'openai';
    this.baseUrl = this.getBaseUrl();
  }

  /**
   * Get base URL based on provider
   */
  private getBaseUrl(): string {
    switch (this.provider) {
      case 'openai':
        return 'https://api.openai.com/v1';
      case 'azure':
        return process.env.AZURE_OPENAI_ENDPOINT || '';
      case 'vertex':
        return process.env.VERTEX_AI_ENDPOINT || '';
      default:
        return 'https://api.openai.com/v1';
    }
  }

  /**
   * Translate text
   */
  async translate(text: string, targetLanguage: Language, sourceLanguage?: Language): Promise<string> {
    if (!this.apiKey) {
      logger.warn('AI API key not configured, returning original text');
      return text;
    }

    try {
      const prompt = this.buildTranslationPrompt(text, targetLanguage, sourceLanguage);
      const response = await this.makeAIRequest(prompt);
      return response.trim();
    } catch (error) {
      logger.error('AI translation failed', { error: error.message });
      return text; // Return original text on failure
    }
  }

  /**
   * Summarize text
   */
  async summarize(text: string, options?: { maxLength?: number; style?: string }): Promise<string> {
    if (!this.apiKey) {
      logger.warn('AI API key not configured, returning truncated text');
      return text.substring(0, options?.maxLength || 200) + '...';
    }

    try {
      const prompt = this.buildSummarizationPrompt(text, options);
      const response = await this.makeAIRequest(prompt);
      return response.trim();
    } catch (error) {
      logger.error('AI summarization failed', { error: error.message });
      return text.substring(0, options?.maxLength || 200) + '...';
    }
  }

  /**
   * Generate content
   */
  async generateContent(prompt: string, options?: { maxLength?: number; tone?: string }): Promise<string> {
    if (!this.apiKey) {
      logger.warn('AI API key not configured, returning placeholder');
      return 'AI content generation is not available. Please configure your AI API key.';
    }

    try {
      const enhancedPrompt = this.buildContentGenerationPrompt(prompt, options);
      const response = await this.makeAIRequest(enhancedPrompt);
      return response.trim();
    } catch (error) {
      logger.error('AI content generation failed', { error: error.message });
      return 'Content generation failed. Please try again later.';
    }
  }

  /**
   * Extract keywords
   */
  async extractKeywords(text: string, count: number = 10): Promise<string[]> {
    if (!this.apiKey) {
      logger.warn('AI API key not configured, returning basic keywords');
      return this.extractBasicKeywords(text, count);
    }

    try {
      const prompt = this.buildKeywordExtractionPrompt(text, count);
      const response = await this.makeAIRequest(prompt);
      return this.parseKeywords(response);
    } catch (error) {
      logger.error('AI keyword extraction failed', { error: error.message });
      return this.extractBasicKeywords(text, count);
    }
  }

  /**
   * Classify text
   */
  async classifyText(text: string, categories: string[]): Promise<{ category: string; confidence: number }> {
    if (!this.apiKey) {
      logger.warn('AI API key not configured, returning default classification');
      return { category: categories[0] || 'other', confidence: 0.5 };
    }

    try {
      const prompt = this.buildClassificationPrompt(text, categories);
      const response = await this.makeAIRequest(prompt);
      return this.parseClassification(response, categories);
    } catch (error) {
      logger.error('AI text classification failed', { error: error.message });
      return { category: categories[0] || 'other', confidence: 0.5 };
    }
  }

  /**
   * Check if AI service is available
   */
  async isAvailable(): Promise<boolean> {
    if (!this.apiKey || !this.baseUrl) {
      return false;
    }

    try {
      // Make a simple test request
      await this.makeAIRequest('Test');
      return true;
    } catch (error) {
      logger.error('AI service availability check failed', { error: error.message });
      return false;
    }
  }

  /**
   * Make AI API request
   */
  private async makeAIRequest(prompt: string): Promise<string> {
    const headers: any = {
      'Content-Type': 'application/json',
    };

    if (this.provider === 'openai') {
      headers['Authorization'] = `Bearer ${this.apiKey}`;
    } else if (this.provider === 'azure') {
      headers['api-key'] = this.apiKey;
    }

    const requestData = this.buildRequestData(prompt);

    const response = await axios.post(`${this.baseUrl}/chat/completions`, requestData, {
      headers,
      timeout: 30000, // 30 seconds timeout
    });

    return response.data.choices[0].message.content;
  }

  /**
   * Build request data based on provider
   */
  private buildRequestData(prompt: string): any {
    const baseData = {
      model: this.getModel(),
      messages: [
        {
          role: 'user',
          content: prompt,
        },
      ],
      max_tokens: 1000,
      temperature: 0.7,
    };

    if (this.provider === 'azure') {
      return {
        ...baseData,
        deployment_id: process.env.AZURE_OPENAI_DEPLOYMENT_ID,
      };
    }

    return baseData;
  }

  /**
   * Get model name based on provider
   */
  private getModel(): string {
    switch (this.provider) {
      case 'openai':
        return 'gpt-3.5-turbo';
      case 'azure':
        return process.env.AZURE_OPENAI_MODEL || 'gpt-35-turbo';
      case 'vertex':
        return 'gemini-pro';
      default:
        return 'gpt-3.5-turbo';
    }
  }

  /**
   * Build translation prompt
   */
  private buildTranslationPrompt(text: string, targetLanguage: Language, sourceLanguage?: Language): string {
    const source = sourceLanguage ? ` from ${sourceLanguage}` : '';
    return `Translate the following text${source} to ${targetLanguage}:\n\n${text}`;
  }

  /**
   * Build summarization prompt
   */
  private buildSummarizationPrompt(text: string, options?: { maxLength?: number; style?: string }): string {
    const maxLength = options?.maxLength || 200;
    const style = options?.style || 'concise';
    
    return `Summarize the following text in a ${style} style, keeping it under ${maxLength} characters:\n\n${text}`;
  }

  /**
   * Build content generation prompt
   */
  private buildContentGenerationPrompt(prompt: string, options?: { maxLength?: number; tone?: string }): string {
    const maxLength = options?.maxLength || 500;
    const tone = options?.tone || 'professional';
    
    return `Generate content based on the following prompt. Use a ${tone} tone and keep it under ${maxLength} characters:\n\n${prompt}`;
  }

  /**
   * Build keyword extraction prompt
   */
  private buildKeywordExtractionPrompt(text: string, count: number): string {
    return `Extract ${count} key keywords from the following text. Return only the keywords separated by commas:\n\n${text}`;
  }

  /**
   * Build classification prompt
   */
  private buildClassificationPrompt(text: string, categories: string[]): string {
    return `Classify the following text into one of these categories: ${categories.join(', ')}. Return the category name and confidence score (0-1):\n\n${text}`;
  }

  /**
   * Parse keywords from AI response
   */
  private parseKeywords(response: string): string[] {
    return response
      .split(',')
      .map(keyword => keyword.trim())
      .filter(keyword => keyword.length > 0)
      .slice(0, 10);
  }

  /**
   * Parse classification from AI response
   */
  private parseClassification(response: string, categories: string[]): { category: string; confidence: number } {
    const lines = response.split('\n');
    let category = categories[0] || 'other';
    let confidence = 0.5;

    for (const line of lines) {
      const categoryMatch = line.match(new RegExp(`(${categories.join('|')})`, 'i'));
      if (categoryMatch) {
        category = categoryMatch[1];
      }

      const confidenceMatch = line.match(/(\d+\.?\d*)/);
      if (confidenceMatch) {
        confidence = Math.min(1, Math.max(0, parseFloat(confidenceMatch[1])));
      }
    }

    return { category, confidence };
  }

  /**
   * Extract basic keywords as fallback
   */
  private extractBasicKeywords(text: string, count: number): string[] {
    const words = text
      .toLowerCase()
      .replace(/[^\w\s]/g, '')
      .split(/\s+/)
      .filter(word => word.length > 3);

    const wordCount: { [key: string]: number } = {};
    words.forEach(word => {
      wordCount[word] = (wordCount[word] || 0) + 1;
    });

    return Object.entries(wordCount)
      .sort(([, a], [, b]) => b - a)
      .slice(0, count)
      .map(([word]) => word);
  }
}