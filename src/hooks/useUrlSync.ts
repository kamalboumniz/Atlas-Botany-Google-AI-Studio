import { CATALOG } from '../data/catalog';
import {
  buildCollectionPath,
  buildHomePath,
  buildProductPath,
  buildUseAreaPath,
} from '../utils/seoSchema';
import type { CatalogProduct, CollectionId, Language, UseArea } from '../types';

const VALID_LANGS = new Set<string>(['en', 'fr', 'de', 'es', 'zh', 'ar']);
const VALID_COLLECTIONS = new Set<string>(['oils', 'floral_waters', 'hammam', 'sets', 'accessories']);
const VALID_USE_AREAS = new Set<string>(['face', 'hair', 'body']);

function safeDecode(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

export function getCanonicalOrigin(): string {
  if (typeof window === 'undefined') return 'https://atlasbotany.com';
  return window.location.origin;
}

export interface ParsedRoute {
  lang: Language;
  product: CatalogProduct | null;
  collection: CollectionId | 'all';
  useArea: UseArea | 'all';
  query: string;
  shouldReplaceLegacyHash: boolean;
}

export function parseRouteFromLocation(): ParsedRoute {
  if (typeof window === 'undefined') {
    return { lang: 'en', product: null, collection: 'all', useArea: 'all', query: '', shouldReplaceLegacyHash: false };
  }

  const pathname = window.location.pathname || '/';
  const params = new URLSearchParams(window.location.search);
  const hash = window.location.hash || '';
  const query = params.get('q') || '';

  // 1. Parse language from path prefix (/{lang}/...) first, then fallback to ?lang=
  let lang: Language = 'en';
  const langPrefixMatch = pathname.match(/^\/(en|fr|de|es|zh|ar)(?:\/|$)/);
  if (langPrefixMatch) {
    lang = langPrefixMatch[1] as Language;
  } else {
    const qLang = params.get('lang');
    if (qLang && VALID_LANGS.has(qLang)) lang = qLang as Language;
  }

  let product: CatalogProduct | null = null;
  let collection: CollectionId | 'all' = 'all';
  let useArea: UseArea | 'all' = 'all';
  let shouldReplaceLegacyHash = false;

  // 2. Parse crawlable path routes
  const prodPathMatch = pathname.match(/^\/(?:en|fr|de|es|zh|ar)\/product\/([^/]+)/);
  const colPathMatch = pathname.match(/^\/(?:en|fr|de|es|zh|ar)\/shop\/([^/]+)/);
  const areaPathMatch = pathname.match(/^\/(?:en|fr|de|es|zh|ar)\/need\/([^/]+)/);

  if (prodPathMatch) {
    const slug = safeDecode(prodPathMatch[1]);
    product = CATALOG.find((p) => p.slug === slug || p.id === slug) || null;
  } else if (colPathMatch && VALID_COLLECTIONS.has(colPathMatch[1])) {
    collection = colPathMatch[1] as CollectionId;
  } else if (areaPathMatch && VALID_USE_AREAS.has(areaPathMatch[1])) {
    useArea = areaPathMatch[1] as UseArea;
  }

  // 3. Migrate legacy hash deep links (#/product/slug, #/shop/col, #/need/area) and ?oil=slug
  if (!product && hash.startsWith('#/product/')) {
    const match = hash.match(/^#\/product\/([^/?#]+)/);
    if (match) {
      const slug = safeDecode(match[1]);
      product = CATALOG.find((p) => p.slug === slug || p.id === slug) || null;
      if (product) shouldReplaceLegacyHash = true;
    }
  } else if (collection === 'all' && hash.startsWith('#/shop/')) {
    const match = hash.match(/^#\/shop\/([^/?#]+)/);
    if (match && VALID_COLLECTIONS.has(match[1])) {
      collection = match[1] as CollectionId;
      shouldReplaceLegacyHash = true;
    }
  } else if (useArea === 'all' && hash.startsWith('#/need/')) {
    const match = hash.match(/^#\/need\/([^/?#]+)/);
    if (match && VALID_USE_AREAS.has(match[1])) {
      useArea = match[1] as UseArea;
      shouldReplaceLegacyHash = true;
    }
  }

  if (!product) {
    const qOil = params.get('oil');
    if (qOil) {
      product = CATALOG.find((p) => p.slug === qOil || p.id === qOil) || null;
      if (product) shouldReplaceLegacyHash = true;
    }
  }

  return { lang, product, collection, useArea, query, shouldReplaceLegacyHash };
}

export function buildClientUrl(state: {
  lang: Language;
  product?: CatalogProduct | null;
  collection?: CollectionId | 'all';
  useArea?: UseArea | 'all';
  query?: string;
  anchor?: string;
}): string {
  let pathname = buildHomePath(state.lang);
  if (state.product) {
    pathname = buildProductPath(state.lang, state.product.slug);
  } else if (state.collection && state.collection !== 'all') {
    pathname = buildCollectionPath(state.lang, state.collection);
  } else if (state.useArea && state.useArea !== 'all') {
    pathname = buildUseAreaPath(state.lang, state.useArea);
  }

  const params = new URLSearchParams();
  if (state.query && state.query.trim()) {
    params.set('q', state.query.trim());
  }
  const qs = params.toString();
  const anchor = state.anchor ? `#${state.anchor.replace(/^#/, '')}` : '';
  return `${pathname}${qs ? `?${qs}` : ''}${anchor}`;
}

/**
 * Dynamically loads Google Fonts for Arabic or Simplified Chinese only when those
 * languages are selected, keeping initial paint lean for Latin-script visitors.
 */
export function ensureLanguageFontLoaded(lang: Language): void {
  if (typeof document === 'undefined') return;
  if (lang === 'ar') {
    const id = 'font-ar-noto';
    if (!document.getElementById(id)) {
      const link = document.createElement('link');
      link.id = id;
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=Noto+Naskh+Arabic:wght@400;500;600;700&display=swap';
      document.head.appendChild(link);
    }
  } else if (lang === 'zh') {
    const id = 'font-zh-noto';
    if (!document.getElementById(id)) {
      const link = document.createElement('link');
      link.id = id;
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@400;500;600&display=swap';
      document.head.appendChild(link);
    }
  }
}
