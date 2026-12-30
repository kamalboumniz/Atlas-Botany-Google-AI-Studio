import type { Language } from '../types.ts';
import type { TranslationPack } from './locales/core.ts';
import { EN_TRANSLATION } from './locales/en.ts';
import { FR_TRANSLATION } from './locales/fr.ts';
import { DE_TRANSLATION } from './locales/de.ts';
import { ES_TRANSLATION } from './locales/es.ts';
import { ZH_TRANSLATION } from './locales/zh.ts';
import { AR_TRANSLATION } from './locales/ar.ts';

export { CURRENCY_RATES, formatPrice, LANGUAGES } from './locales/core.ts';
export type { TranslationPack } from './locales/core.ts';

export const TRANSLATIONS: Record<Language, TranslationPack> = {
  en: EN_TRANSLATION,
  fr: FR_TRANSLATION,
  de: DE_TRANSLATION,
  es: ES_TRANSLATION,
  zh: ZH_TRANSLATION,
  ar: AR_TRANSLATION,
};
