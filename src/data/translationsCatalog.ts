import type { Language } from '../types.ts';
import type { CatalogTranslationPack } from './locales/core.ts';
import { EN_CATALOG_TRANSLATION } from './locales/en.ts';
import { FR_CATALOG_TRANSLATION } from './locales/fr.ts';
import { DE_CATALOG_TRANSLATION } from './locales/de.ts';
import { ES_CATALOG_TRANSLATION } from './locales/es.ts';
import { ZH_CATALOG_TRANSLATION } from './locales/zh.ts';
import { AR_CATALOG_TRANSLATION } from './locales/ar.ts';

export type { CatalogTranslationPack } from './locales/core.ts';

export const CATALOG_TRANSLATIONS: Record<Language, CatalogTranslationPack> = {
  en: EN_CATALOG_TRANSLATION,
  fr: FR_CATALOG_TRANSLATION,
  de: DE_CATALOG_TRANSLATION,
  es: ES_CATALOG_TRANSLATION,
  zh: ZH_CATALOG_TRANSLATION,
  ar: AR_CATALOG_TRANSLATION,
};
