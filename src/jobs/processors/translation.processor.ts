import { Job } from 'bull';
import { logger } from '@/lib/logger';
import { JobType } from '@/types';
import { AIService } from '@/api/ai/ai.service';

/**
 * Process translation jobs
 */
export const processTranslationJob = async (job: Job) => {
  const { text, targetLanguage, sourceLanguage } = job.data;

  logger.info('Processing translation job', {
    jobId: job.id,
    jobType: job.name,
    targetLanguage,
    sourceLanguage,
    textLength: text.length,
  });

  try {
    const translatedText = await AIService.translate(text, targetLanguage, sourceLanguage);

    if (!translatedText) {
      throw new Error('Translation failed - no result returned');
    }

    logger.info('Translation job completed successfully', {
      jobId: job.id,
      targetLanguage,
      translatedLength: translatedText.length,
    });

    return { translatedText };
  } catch (error) {
    logger.error('Translation job failed', {
      jobId: job.id,
      error: error.message,
      targetLanguage,
      sourceLanguage,
    });
    throw error;
  }
};

// Register processor
import { translationQueue } from '../queue';

translationQueue.process(JobType.TRANSLATE_TEXT, processTranslationJob);