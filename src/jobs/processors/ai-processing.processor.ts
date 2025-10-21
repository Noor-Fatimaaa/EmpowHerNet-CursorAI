import { Job } from 'bull';
import { logger } from '@/lib/logger';
import { JobType } from '@/types';
import { AIService } from '@/api/ai/ai.service';

/**
 * Process AI processing jobs
 */
export const processAIProcessingJob = async (job: Job) => {
  const { type, input, options } = job.data;

  logger.info('Processing AI job', {
    jobId: job.id,
    jobType: job.name,
    aiType: type,
    inputLength: input.length,
  });

  try {
    let result: any;

    switch (type) {
      case 'summarize':
        result = await AIService.summarize(input, options);
        break;
      case 'translate':
        result = await AIService.translate(input, options.targetLanguage, options.sourceLanguage);
        break;
      case 'generate':
        result = await AIService.generateContent(input, options);
        break;
      default:
        throw new Error(`Unsupported AI processing type: ${type}`);
    }

    if (!result) {
      throw new Error('AI processing failed - no result returned');
    }

    logger.info('AI processing job completed successfully', {
      jobId: job.id,
      aiType: type,
      resultLength: typeof result === 'string' ? result.length : JSON.stringify(result).length,
    });

    return { result, type };
  } catch (error) {
    logger.error('AI processing job failed', {
      jobId: job.id,
      error: error.message,
      aiType: type,
    });
    throw error;
  }
};

// Register processor
import { aiProcessingQueue } from '../queue';

aiProcessingQueue.process(JobType.AI_PROCESSING, processAIProcessingJob);