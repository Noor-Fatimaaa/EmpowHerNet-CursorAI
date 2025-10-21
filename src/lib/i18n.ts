import i18next from 'i18next';
import Backend from 'i18next-fs-backend';
import { config } from '@/config';
import { logger } from '@/lib/logger';
import path from 'path';

/**
 * Initialize i18next for multi-language support
 */
export const initializeI18n = async (): Promise<void> => {
  try {
    await i18next
      .use(Backend)
      .init({
        lng: 'en', // default language
        fallbackLng: 'en',
        debug: config.isDevelopment,
        
        // Backend options
        backend: {
          loadPath: path.join(__dirname, '../locales/{{lng}}/{{ns}}.json'),
        },
        
        // Namespace configuration
        ns: ['common', 'auth', 'schemes', 'groups', 'notifications'],
        defaultNS: 'common',
        
        // Interpolation options
        interpolation: {
          escapeValue: false, // React already escapes values
        },
        
        // Detection options
        detection: {
          order: ['header', 'querystring', 'cookie'],
          caches: ['cookie'],
          lookupHeader: 'accept-language',
          lookupQuerystring: 'lang',
          lookupCookie: 'i18next',
          cookieMinutes: 60 * 24 * 7, // 7 days
        },
      });

    logger.info('i18next initialized successfully', {
      languages: ['en', 'hi'],
      namespaces: ['common', 'auth', 'schemes', 'groups', 'notifications'],
    });
  } catch (error) {
    logger.error('i18next initialization failed', { error: error.message });
    throw error;
  }
};

/**
 * Get translation for a key
 */
export const t = (key: string, options?: any): string => {
  return i18next.t(key, options);
};

/**
 * Change language
 */
export const changeLanguage = async (lng: string): Promise<void> => {
  await i18next.changeLanguage(lng);
};

/**
 * Get current language
 */
export const getCurrentLanguage = (): string => {
  return i18next.language;
};

/**
 * Get available languages
 */
export const getAvailableLanguages = (): string[] => {
  return ['en', 'hi'];
};

export default i18next;