import type { Language } from '../../types.ts';
import type { CatalogTranslationPack, TranslationPack } from './core.ts';
import { EN_CATALOG_TRANSLATION, EN_TRANSLATION } from './en.ts';

const translationCache: Partial<Record<Language, TranslationPack>> = {
  en: EN_TRANSLATION,
};

const catalogTranslationCache: Partial<Record<Language, CatalogTranslationPack>> = {
  en: EN_CATALOG_TRANSLATION,
};

const inFlight: Partial<Record<Language, Promise<void>>> = {};

export function getTranslation(lang: Language): TranslationPack {
  return translationCache[lang] ?? EN_TRANSLATION;
}

export function getCatalogTranslation(lang: Language): CatalogTranslationPack {
  return catalogTranslationCache[lang] ?? EN_CATALOG_TRANSLATION;
}

export function isLocaleLoaded(lang: Language): boolean {
  return Boolean(translationCache[lang] && catalogTranslationCache[lang]);
}

export async function ensureLocaleLoaded(lang: Language): Promise<void> {
  if (isLocaleLoaded(lang)) return;
  if (inFlight[lang]) {
    await inFlight[lang];
    return;
  }

  const loader = (async () => {
    switch (lang) {
      case 'fr': {
        const mod = await import('./fr.ts');
        translationCache.fr = mod.FR_TRANSLATION;
        catalogTranslationCache.fr = mod.FR_CATALOG_TRANSLATION;
        break;
      }
      case 'de': {
        const mod = await import('./de.ts');
        translationCache.de = mod.DE_TRANSLATION;
        catalogTranslationCache.de = mod.DE_CATALOG_TRANSLATION;
        break;
      }
      case 'es': {
        const mod = await import('./es.ts');
        translationCache.es = mod.ES_TRANSLATION;
        catalogTranslationCache.es = mod.ES_CATALOG_TRANSLATION;
        break;
      }
      case 'zh': {
        const mod = await import('./zh.ts');
        translationCache.zh = mod.ZH_TRANSLATION;
        catalogTranslationCache.zh = mod.ZH_CATALOG_TRANSLATION;
        break;
      }
      case 'ar': {
        const mod = await import('./ar.ts');
        translationCache.ar = mod.AR_TRANSLATION;
        catalogTranslationCache.ar = mod.AR_CATALOG_TRANSLATION;
        break;
      }
      default:
        break;
    }
  })();

  inFlight[lang] = loader;
  try {
    await loader;
  } finally {
    delete inFlight[lang];
  }
}
