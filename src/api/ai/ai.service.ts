import { config } from '@/config';
import { logger } from '@/lib/logger';
import { AIResponse, Language } from '@/types';
import { AIAdapter } from './ai.adapter';

/**
 * AI service class
 */
export class AIService {
  private adapter: AIAdapter;

  constructor() {
    this.adapter = new AIAdapter();
  }

  /**
   * Translate text to target language
   */
  static async translate(
    text: string,
    targetLanguage: Language,
    sourceLanguage?: Language
  ): Promise<string> {
    try {
      if (!text || !targetLanguage) {
        throw new Error('Text and target language are required');
      }

      // If source and target languages are the same, return original text
      if (sourceLanguage === targetLanguage) {
        return text;
      }

      const adapter = new AIAdapter();
      const result = await adapter.translate(text, targetLanguage, sourceLanguage);

      logger.info('Text translated successfully', {
        sourceLanguage: sourceLanguage || 'auto',
        targetLanguage,
        textLength: text.length,
      });

      return result;
    } catch (error) {
      logger.error('Translation failed', {
        error: error.message,
        sourceLanguage,
        targetLanguage,
        textLength: text.length,
      });
      throw error;
    }
  }

  /**
   * Summarize text
   */
  static async summarize(text: string, options?: { maxLength?: number; style?: string }): Promise<string> {
    try {
      if (!text) {
        throw new Error('Text is required for summarization');
      }

      const adapter = new AIAdapter();
      const result = await adapter.summarize(text, options);

      logger.info('Text summarized successfully', {
        originalLength: text.length,
        summaryLength: result.length,
        options,
      });

      return result;
    } catch (error) {
      logger.error('Summarization failed', {
        error: error.message,
        textLength: text.length,
        options,
      });
      throw error;
    }
  }

  /**
   * Generate content based on prompt
   */
  static async generateContent(prompt: string, options?: { maxLength?: number; tone?: string }): Promise<string> {
    try {
      if (!prompt) {
        throw new Error('Prompt is required for content generation');
      }

      const adapter = new AIAdapter();
      const result = await adapter.generateContent(prompt, options);

      logger.info('Content generated successfully', {
        promptLength: prompt.length,
        resultLength: result.length,
        options,
      });

      return result;
    } catch (error) {
      logger.error('Content generation failed', {
        error: error.message,
        promptLength: prompt.length,
        options,
      });
      throw error;
    }
  }

  /**
   * Generate brief from audio (placeholder for future implementation)
   */
  static async generateBriefFromAudio(audioUrl: string): Promise<string> {
    try {
      if (!audioUrl) {
        throw new Error('Audio URL is required');
      }

      // This is a placeholder for future audio processing implementation
      // In a real implementation, you would:
      // 1. Download the audio file
      // 2. Convert it to text using speech-to-text service
      // 3. Summarize the text
      
      logger.info('Audio brief generation requested', { audioUrl });
      
      // For now, return a placeholder response
      return 'Audio brief generation is not yet implemented. This feature will be available in a future update.';
    } catch (error) {
      logger.error('Audio brief generation failed', {
        error: error.message,
        audioUrl,
      });
      throw error;
    }
  }

  /**
   * Extract keywords from text
   */
  static async extractKeywords(text: string, count: number = 10): Promise<string[]> {
    try {
      if (!text) {
        throw new Error('Text is required for keyword extraction');
      }

      const adapter = new AIAdapter();
      const result = await adapter.extractKeywords(text, count);

      logger.info('Keywords extracted successfully', {
        textLength: text.length,
        keywordCount: result.length,
        requestedCount: count,
      });

      return result;
    } catch (error) {
      logger.error('Keyword extraction failed', {
        error: error.message,
        textLength: text.length,
        count,
      });
      throw error;
    }
  }

  /**
   * Classify text into categories
   */
  static async classifyText(text: string, categories: string[]): Promise<{ category: string; confidence: number }> {
    try {
      if (!text || !categories.length) {
        throw new Error('Text and categories are required for classification');
      }

      const adapter = new AIAdapter();
      const result = await adapter.classifyText(text, categories);

      logger.info('Text classified successfully', {
        textLength: text.length,
        category: result.category,
        confidence: result.confidence,
        availableCategories: categories.length,
      });

      return result;
    } catch (error) {
      logger.error('Text classification failed', {
        error: error.message,
        textLength: text.length,
        categoriesCount: categories.length,
      });
      throw error;
    }
  }

  /**
   * Check if AI service is available
   */
  static async isAvailable(): Promise<boolean> {
    try {
      const adapter = new AIAdapter();
      return await adapter.isAvailable();
    } catch (error) {
      logger.error('AI service availability check failed', { error: error.message });
      return false;
    }
  }
}