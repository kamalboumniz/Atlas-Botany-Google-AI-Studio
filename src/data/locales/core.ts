import type { Currency, FormulationType, Language, OilCategory, PolicyId } from '../../types.ts';

export const LANGUAGES: { code: Language; label: string; native: string; dir: 'ltr' | 'rtl'; bcp47: string }[] = [
  { code: 'en', label: 'EN', native: 'English', dir: 'ltr', bcp47: 'en-US' },
  { code: 'fr', label: 'FR', native: 'Français', dir: 'ltr', bcp47: 'fr-MA' },
  { code: 'de', label: 'DE', native: 'Deutsch', dir: 'ltr', bcp47: 'de-DE' },
  { code: 'es', label: 'ES', native: 'Español', dir: 'ltr', bcp47: 'es-ES' },
  { code: 'zh', label: 'ZH', native: '中文', dir: 'ltr', bcp47: 'zh-CN' },
  { code: 'ar', label: 'AR', native: 'العربية', dir: 'rtl', bcp47: 'ar-MA' },
];

export const CURRENCY_RATES: Record<Currency, { rate: number; estimated: boolean }> = {
  EUR: { rate: 1, estimated: false },
  USD: { rate: 1.09, estimated: true },
  MAD: { rate: 10.85, estimated: true },
};

const LOCALE_MAP: Record<Language, string> = {
  en: 'en-US',
  fr: 'fr-FR',
  de: 'de-DE',
  es: 'es-ES',
  zh: 'zh-CN',
  ar: 'ar-MA',
};

export function formatPrice(priceEur: number, currency: Currency, lang: Language = 'en'): string {
  const { rate } = CURRENCY_RATES[currency];
  const converted = priceEur * rate;
  const locale = LOCALE_MAP[lang] || 'en-US';
  try {
    const formatted = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: currency === 'MAD' ? 0 : 2,
      maximumFractionDigits: currency === 'MAD' ? 0 : 2,
    }).format(converted);
    return CURRENCY_RATES[currency].estimated ? `~${formatted}` : formatted;
  } catch {
    return `${currency} ${converted.toFixed(2)}`;
  }
}

export interface TranslationPack {
  seoTitle: string;
  seoDescription: string;
  bannerPreview: string;
  common: {
    close: string;
    menu: string;
    language: string;
    currency: string;
    estimatedCurrencyNote: string;
    retry: string;
    cancel: string;
    copied: string;
    copy: string;
    open: string;
    loading: string;
    dismissBanner: string;
    decreaseQty: string;
    increaseQty: string;
    removeItem: string;
    skipToContent: string;
  };
  nav: {
    collection: string;
    cooperative: string;
    atelier: string;
    advisor: string;
    saved: string;
    faq: string;
    bag: string;
  };
  hero: {
    kicker: string;
    title: string;
    subtitle: string;
    primaryCta: string;
    secondaryCta: string;
    listenStory: string;
    stopAudio: string;
    imageCaption: string;
    imageAlt: string;
  };
  stats: {
    oilsLabel: string;
    oilsValue: string;
    formulationsLabel: string;
    formulationsValue: string;
    docsLabel: string;
    docsValue: string;
    languagesLabel: string;
    languagesValue: string;
  };
  formulationLabels: Record<FormulationType, string>;
  catalog: {
    kicker: string;
    heading: string;
    subheading: string;
    searchPlaceholder: string;
    sortLabel: string;
    sortFeatured: string;
    sortPriceAsc: string;
    sortPriceDesc: string;
    sortName: string;
    showingCount: string;
    noResults: string;
    clearFilters: string;
    categories: Record<OilCategory | 'all', string>;
    quickAdd: string;
    added: string;
    viewDetails: string;
    listen: string;
    save: string;
    saved: string;
    illustrativeLabel: string;
    photoPending: string;
    refPackshotNote: string;
    inStock: string;
    outOfStock: string;
  };
  extractionLabels: {
    cold_pressed: string;
    unroasted_cold: string;
    toasted_cold: string;
    steam: string;
    maceration: string;
    early_cold: string;
    pending_review: string;
  };
  product: {
    formulation: string;
    inci: string;
    plantPart: string;
    origin: string;
    extraction: string;
    harvest: string;
    shelfLife: string;
    months: string;
    certifications: string;
    certPending: string;
    keyActives: string;
    selectSize: string;
    availability: string;
    addToBag: string;
    buyNow: string;
    ritualTitle: string;
    safetyTitle: string;
    benefitsTitle: string;
    voiceTitle: string;
    voicePlay: string;
    voiceLoading: string;
    voiceStop: string;
    deliveryInfo: string;
    wholesaleNote: string;
    storyTitle: string;
    jsonLdLink: string;
  };
  saved: {
    title: string;
    emptyTitle: string;
    emptyBody: string;
    viewProduct: string;
    remove: string;
  };
  cooperative: {
    kicker: string;
    heading: string;
    body: string;
    photoDisclosure: string;
    courtyardImageAlt: string;
    cooperativeImageAlt: string;
    pillars: { number: string; title: string; text: string }[];
  };
  atelier: {
    kicker: string;
    heading: string;
    subtitle: string;
    tabFilm: string;
    tabMusic: string;
    tabVoice: string;
    ambientLabel: string;
    ambientSubtitle: string;
    ambientTogglePlay: string;
    ambientToggleStop: string;
    narrationPrompt: string;
    narrationButton: string;
    narrationGenerating: string;
    musicPromptLabel: string;
    musicPlaceholder: string;
    musicButton: string;
    musicGenerating: string;
    videoPromptLabel: string;
    videoPlaceholder: string;
    videoButton: string;
    videoGenerating: string;
    paidNotice: string;
    playFilm: string;
    pauseFilm: string;
    slideLabel: string;
    musicErrorFallback: string;
    videoErrorFallback: string;
    transcriptLabel: string;
  };
  advisor: {
    title: string;
    subtitle: string;
    placeholder: string;
    send: string;
    thinking: string;
    starterQuestions: string[];
    errorFallback: string;
    privacyNote: string;
  };
  faq: {
    kicker: string;
    heading: string;
    subtitle: string;
    items: { q: string; a: string }[];
  };
  bag: {
    title: string;
    previewBanner: string;
    emptyTitle: string;
    emptyBody: string;
    browseOils: string;
    subtotal: string;
    shipping: string;
    freeShipping: string;
    freeShippingProgress: string;
    freeShippingUnlocked: string;
    total: string;
    proceedInquiry: string;
    backToBag: string;
    checkoutTitle: string;
    checkoutNotice: string;
    fullName: string;
    email: string;
    phone: string;
    address: string;
    city: string;
    country: string;
    postalCode: string;
    notes: string;
    submitInquiry: string;
    submitting: string;
    validationError: string;
    serverUnavailableError: string;
    inquiryConfirmed: string;
    inquiryConfirmedBody: string;
    inquiryRef: string;
    continueShopping: string;
  };
  wholesale: {
    title: string;
    subtitle: string;
    company: string;
    email: string;
    volume: string;
    oils: string;
    submit: string;
    submitting: string;
    validationError: string;
    serverUnavailableError: string;
    successTitle: string;
    successBody: string;
  };
  policies: Record<PolicyId, { title: string; updated: string; body: string[] }>;
  footer: {
    tagline: string;
    colExplore: string;
    colPolicies: string;
    colAiGeo: string;
    colContact: string;
    wholesaleLink: string;
    aiDirectoryTitle: string;
    aiDirectoryHint: string;
    jsonLdHeading: string;
    copyJsonLd: string;
    rights: string;
    location: string;
  };
}



/**
 * Extension translations for the expanded AtlasBotany catalog
 * (collections, use areas, mega-menu, rituals, sets, hammam editorial band,
 * Our Atlas origins, gift messages, and extra FAQs).
 * Kept separate from src/data/translations.ts (~95 KB) to prevent accidental edits.
 */
export interface CatalogTranslationPack {
  nav: {
    shop: string;
    rituals: string;
    ourAtlas: string;
    journal: string;
    faq: string;
    searchPlaceholder: string;
    megaByNeed: string;
    megaByType: string;
    megaFeatured: string;
    megaFeaturedTitle: string;
    megaFeaturedSub: string;
    megaBestSellers: string;
    megaNew: string;
    megaViewAll: string;
    megaAllRituals: string;
  };
  useAreas: {
    label: string;
    all: string;
    face: string;
    hair: string;
    body: string;
    faceDesc: string;
    hairDesc: string;
    bodyDesc: string;
  };
  collections: {
    all: string;
    oils: string;
    oilsDesc: string;
    floral_waters: string;
    floral_watersDesc: string;
    hammam: string;
    hammamDesc: string;
    sets: string;
    setsDesc: string;
    accessories: string;
    accessoriesDesc: string;
  };
  productKinds: {
    oil: string;
    floral_water: string;
    aloe_gel: string;
    clay: string;
    soap: string;
    accessory: string;
    set: string;
  };
  catalogUi: {
    heading: string;
    subheading: string;
    fromPrice: string;
    filterAndSort: string;
    applyFilters: string;
    resultsCount: string;
    badgeSave: string;
    badgeNew: string;
    badgeBestSeller: string;
    pdoPending: string;
    pdoBadge: string;
    careTitle: string;
    whatsInside: string;
    valueLabel: string;
    saveLabel: string;
    completeRitual: string;
    tabs: {
      description: string;
      ritual: string;
      origin: string;
      safety: string;
    };
    quantity: string;
    regionPending: string;
    keyCompoundsLabel: string;
    materialLabel: string;
    showMore: string;
    customerPhotoNote: string;
    heroProductsLabel: string;
    heroProductsValue: string;
    heroCollectionsLabel: string;
  };
  ritualTiles: {
    kicker: string;
    heading: string;
    faceTitle: string;
    faceSub: string;
    hairTitle: string;
    hairSub: string;
    hammamTitle: string;
    hammamSub: string;
    giftsTitle: string;
    giftsSub: string;
  };
  hammamBand: {
    kicker: string;
    heading: string;
    intro: string;
    cta: string;
    steps: { number: string; title: string; text: string; productId: string }[];
  };
  ourAtlas: {
    kicker: string;
    heading: string;
    subheading: string;
    origins: { region: string; title: string; note: string; productId: string }[];
  };
  cartExtra: {
    addToRitual: string;
    giftMessageLabel: string;
    giftMessagePlaceholder: string;
    giftMessageCounter: string;
  };
  extraFaq: { q: string; a: string }[];
  footerShopHeading: string;
}
