import type { Currency, FormulationType, Language, OilCategory, PolicyId } from '../types.ts';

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

export const TRANSLATIONS: Record<Language, TranslationPack> = {
  en: {
    seoTitle: 'AtlasBotany — Moroccan Botanical Oils & Hammam Rituals',
    seoDescription: 'AtlasBotany offers 39 single-origin Moroccan botanical oils, hydrosols, True Aloe gel & hammam rituals with full INCI clarity and 24h support.',
    bannerPreview: 'Preview storefront — orders and wholesale inquiries require backend setup before launch. Reference prices in EUR.',
    common: {
      close: 'Close dialog',
      menu: 'Menu',
      language: 'Language',
      currency: 'Currency',
      estimatedCurrencyNote: 'Displayed USD and MAD values are estimates converted from EUR.',
      retry: 'Try again',
      cancel: 'Cancel',
      copied: 'Copied',
      copy: 'Copy',
      open: 'Open',
      loading: 'Loading…',
      dismissBanner: 'Dismiss notice',
      decreaseQty: 'Decrease quantity',
      increaseQty: 'Increase quantity',
      removeItem: 'Remove item',
      skipToContent: 'Skip to main content',
    },
    nav: {
      collection: 'Collection',
      cooperative: 'Origins',
      atelier: 'Atelier',
      advisor: 'Oil Guide',
      saved: 'Saved',
      faq: 'FAQ',
      bag: 'Bag',
    },
    hero: {
      kicker: 'AtlasBotany · Moroccan Botanical House',
      title: 'Good by nature. Beautiful by ritual.',
      subtitle: 'AtlasBotany is an independent Moroccan botanical house offering 39 single-origin cold-pressed oils, steam-distilled hydrosols, aloin-free True Aloe inner-leaf gel, and hammam rituals from Souss-Massa, Kelâat M’Gouna, and the Middle Atlas—every bottle listed with exact INCI clarity.',
      primaryCta: 'Explore the collection',
      secondaryCta: 'Wholesale inquiry',
      listenStory: 'Listen to overview',
      stopAudio: 'Stop audio',
      imageCaption: 'AtlasBotany collection · Clear glass botanical oils, floral waters & hammam essentials',
      imageAlt: 'AtlasBotany clear glass dropper bottles and Moroccan botanical collection against a sunlit mountain backdrop',
    },
    stats: {
      oilsLabel: 'Catalog Size',
      oilsValue: '24 Botanical SKUs',
      formulationsLabel: 'Product Types',
      formulationsValue: 'Carriers · Macerates · Essentials',
      docsLabel: 'Documentation',
      docsValue: 'Batch Records on Request',
      languagesLabel: 'Languages',
      languagesValue: '6 Languages',
    },
    formulationLabels: {
      carrier: 'Carrier oil',
      macerate: 'Botanical macerate',
      culinary: 'Culinary oil',
      essential: 'Essential oil',
      blend: 'Botanical blend',
    },
    catalog: {
      kicker: 'Botanical Index',
      heading: 'The complete catalog',
      subheading: 'Browse unrefined carrier oils, culinary pressings, petal macerates, and essential oils. Verify batch specifications and safety instructions on each product page.',
      searchPlaceholder: 'Search oil, INCI name, region, or type…',
      sortLabel: 'Sort products',
      sortFeatured: 'Featured',
      sortPriceAsc: 'Price: Low to High',
      sortPriceDesc: 'Price: High to Low',
      sortName: 'Name A–Z',
      showingCount: '{n} products',
      noResults: 'No catalog items match your search.',
      clearFilters: 'Reset filters',
      categories: {
        all: 'All oils',
        facial: 'Facial oils & macerates',
        hair: 'Hair & scalp',
        culinary: 'Culinary',
        essential: 'Essential oils',
      },
      quickAdd: 'Add to bag',
      added: 'Added',
      viewDetails: 'Details',
      listen: 'Listen',
      save: 'Save item',
      saved: 'Saved',
      illustrativeLabel: 'Natural-light studio photography',
      photoPending: 'Studio photography',
      refPackshotNote: '100 mL glass bottle shown; check your selected size before ordering.',
      inStock: 'In stock',
      outOfStock: 'Currently unavailable',
    },
    extractionLabels: {
      cold_pressed: 'Cold-pressed',
      unroasted_cold: 'Unroasted cold-pressed',
      toasted_cold: 'Toasted cold-pressed',
      steam: 'Steam-distilled',
      maceration: 'Botanical maceration in oil',
      early_cold: 'Early-harvest cold extraction',
      pending_review: 'Specification available on request',
    },
    product: {
      formulation: 'Product type',
      inci: 'INCI / Botanical name',
      plantPart: 'Plant part',
      origin: 'Origin',
      extraction: 'Extraction method',
      harvest: 'Harvest window',
      shelfLife: 'Typical shelf life',
      months: 'months',
      certifications: 'Documentation',
      certPending: 'Available upon request',
      keyActives: 'Naturally occurring constituents',
      selectSize: 'Select size',
      availability: 'Availability',
      addToBag: 'Add to bag',
      buyNow: 'Request order inquiry',
      ritualTitle: 'Usage overview',
      safetyTitle: 'Safety notice',
      benefitsTitle: 'Product profile',
      voiceTitle: 'Spoken overview',
      voicePlay: 'Play narration',
      voiceLoading: 'Generating audio…',
      voiceStop: 'Stop audio',
      deliveryInfo: 'Shipping rates, taxes, and delivery windows are confirmed with each order inquiry.',
      wholesaleNote: 'Bulk and trade inquiries are handled directly by our team.',
      storyTitle: 'Detailed description',
      jsonLdLink: 'Product JSON-LD',
    },
    saved: {
      title: 'Saved items',
      emptyTitle: 'No saved oils yet.',
      emptyBody: 'Use the heart button on any product card or detail view to keep items here for comparison.',
      viewProduct: 'View',
      remove: 'Remove',
    },
    cooperative: {
      kicker: 'Origins & craft',
      heading: 'Sourced across distinct Moroccan regions and extraction methods.',
      body: 'Our collection brings together cold-pressed seed and nut oils, culinary pressings, petal-infused argan macerates, and steam-distilled essential oils. Every formula keeps its origin, plant part, and extraction method clear and transparent.',
      photoDisclosure: 'Moroccan harvest & botanical workshop — Souss-Massa & Atlas regions.',
      pillars: [
        { number: '01.', title: 'Clear product identity', text: 'Carrier oils, culinary oils, petal macerates, blends, and essential oils are kept distinct so you know exactly what is inside each bottle.' },
        { number: '02.', title: 'Transparent records', text: 'Batch records and origin documentation are kept concise and shared directly upon request without exaggerated claims.' },
        { number: '03.', title: 'Safety before dosing', text: 'Every essential oil includes clear dilution guidance, external-use notes, and a reminder to patch test first.' },
      ],
    },
    atelier: {
      kicker: 'Sensory atelier',
      heading: 'Audio guides and botanical atmosphere.',
      subtitle: 'Listen to warm spoken product guides, Moroccan-inspired soundscapes, and visual highlights.',
      tabFilm: 'Visual slideshow',
      tabMusic: 'Soundscape & audio',
      tabVoice: 'Voice overview',
      ambientLabel: 'High Atlas dawn — ambient soundscape',
      ambientSubtitle: 'Generated gently in your browser with calm acoustic texture.',
      ambientTogglePlay: 'Play soundscape',
      ambientToggleStop: 'Stop soundscape',
      narrationPrompt: 'Select an item to listen to a natural spoken overview.',
      narrationButton: 'Play narration',
      narrationGenerating: 'Preparing audio…',
      musicPromptLabel: 'Custom track prompt (requires billing-enabled key)',
      musicPlaceholder: 'Calm acoustic melody inspired by Moroccan landscapes…',
      musicButton: 'Generate track',
      musicGenerating: 'Composing…',
      videoPromptLabel: 'Custom clip prompt (requires billing-enabled key)',
      videoPlaceholder: 'Golden oil drop on pale limestone in soft natural light…',
      videoButton: 'Generate clip',
      videoGenerating: 'Rendering…',
      paidNotice: 'AI voice, music, and video endpoints use server-side API credentials with rate limits and timeouts.',
      playFilm: 'Play slides',
      pauseFilm: 'Pause slides',
      slideLabel: 'Slide {n} of {total}',
      musicErrorFallback: 'Unable to generate music right now. Please try again later.',
      videoErrorFallback: 'Unable to generate video right now. Please try again later.',
      transcriptLabel: 'Transcript',
    },
    advisor: {
      title: 'Botanical oil guide',
      subtitle: 'Ask about product types, ingredients, and catalog items. Responses are informational only and restricted to this catalog.',
      placeholder: 'e.g. Which item is a macerate rather than an essential oil?',
      send: 'Ask',
      thinking: 'Checking catalog…',
      starterQuestions: [
        'Which items are essential oils vs carrier oils?',
        'What is the difference between cosmetic and culinary argan?',
        'How should I pair floral waters with facial oils?',
      ],
      errorFallback: 'The guide service is currently unavailable. Please browse the catalog directly.',
      privacyNote: 'Questions are processed on our server without saving account profiles.',
    },
    faq: {
      kicker: 'Questions & transparency',
      heading: 'Frequently asked questions',
      subtitle: 'Clear, direct answers about our oils, rituals, ordering process, and storage.',
      items: [
        { q: 'What does AtlasBotany sell?', a: 'AtlasBotany offers Moroccan botanical oils (carrier, culinary, macerates, and essential oils), steam-distilled floral waters, hammam essentials (rhassoul clay, beldi black soap, and kessa glove), curated ritual sets, and simple natural accessories such as an Atlas cedar comb, refillable amber dropper bottle, and bath rosebuds.' },
        { q: 'How are orders confirmed and paid?', a: 'AtlasBotany uses an order-inquiry workflow: submit your selection and our team confirms availability, shipping, and payment details directly. No card is charged on this site.' },
        { q: 'What is the difference between cosmetic and toasted culinary argan oil?', a: 'Cosmetic argan oil is pressed from raw, unroasted kernels with a mild scent and lighter hue. Culinary argan oil is lightly roasted before pressing for a deeper color and toasted flavor.' },
        { q: 'How do you handle batch documentation and certificates?', a: 'We never advertise unverified badges. Available batch specifications and origin records are shared directly upon inquiry via contact@atlasbotany.com.' },
        { q: 'How should products be stored?', a: 'Keep bottles tightly sealed in a cool, dark place away from heat and direct sunlight. Shelf life varies by product type and oil.' },
      ],
    },
    bag: {
      title: 'Your bag',
      previewBanner: 'Order-inquiry checkout — no card is charged here. Submit your selection and we confirm availability and shipping.',
      emptyTitle: 'Your bag is empty.',
      emptyBody: 'Browse our oils, floral waters, hammam essentials, and ritual sets to build a selection.',
      browseOils: 'Explore collection',
      subtotal: 'Subtotal (EUR)',
      shipping: 'Estimated shipping',
      freeShipping: 'Free (€120+ threshold)',
      freeShippingProgress: 'Add {amount} more to reach the €120 free-shipping threshold.',
      freeShippingUnlocked: 'Free-shipping threshold reached (€120+ estimate).',
      total: 'Estimated total',
      proceedInquiry: 'Review order inquiry',
      backToBag: 'Back to bag',
      checkoutTitle: 'Order inquiry details',
      checkoutNotice: 'No payment is collected online. Your bag stays saved if your inquiry cannot be sent.',
      fullName: 'Full name',
      email: 'Email address',
      phone: 'Phone number',
      address: 'Street address',
      city: 'City',
      country: 'Country',
      postalCode: 'Postal code',
      notes: 'Notes (optional)',
      submitInquiry: 'Send order inquiry',
      submitting: 'Sending inquiry…',
      validationError: 'Please complete your full name, valid email, phone number, address, city, and country.',
      serverUnavailableError: 'The order receiver is currently offline, so your inquiry was not sent and your bag has been preserved.',
      inquiryConfirmed: 'Order inquiry received',
      inquiryConfirmedBody: 'Your inquiry has been received. Our team will follow up with shipping and payment details. No payment has been charged.',
      inquiryRef: 'Inquiry reference',
      continueShopping: 'Continue browsing',
    },
    wholesale: {
      title: 'Wholesale inquiry',
      subtitle: 'Direct trade inquiry for spas, boutiques, and botanical brands.',
      company: 'Company / spa / brand',
      email: 'Business email',
      volume: 'Estimated volume',
      oils: 'Items of interest',
      submit: 'Send wholesale inquiry',
      submitting: 'Sending…',
      validationError: 'Please enter your company name and a valid business email.',
      serverUnavailableError: 'The wholesale inbox is currently offline. Your request was not sent.',
      successTitle: 'Wholesale inquiry received',
      successBody: 'Your request has been received by our wholesale desk.',
    },
    policies: {
      contact: {
        title: 'Contact details',
        updated: 'AtlasBotany',
        body: [
          'General and trade inquiries: contact@atlasbotany.com.',
          'Reach out for batch specifications, product questions, or wholesale quotes.',
        ],
      },
      privacy: {
        title: 'Privacy policy',
        updated: 'AtlasBotany',
        body: [
          'Bag selections, saved items, language, and currency preferences are stored locally in your browser.',
          'When you use the botanical guide or audio overview, only your current prompt text is processed by our server to return a response.',
        ],
      },
      shipping: {
        title: 'Shipping policy',
        updated: 'AtlasBotany',
        body: [
          'Standard flat-rate estimate is €9.50 below €120 and free at €120 or above. Final destination rates, duties, and transit times are confirmed with each order inquiry.',
        ],
      },
      returns: {
        title: 'Returns & refunds',
        updated: 'AtlasBotany',
        body: [
          'For hygiene and product integrity, unopened bottles and sealed items are eligible for return inquiries within 14 days of delivery. Contact contact@atlasbotany.com for assistance.',
        ],
      },
      terms: {
        title: 'Terms of sale',
        updated: 'AtlasBotany',
        body: [
          'Orders placed on AtlasBotany begin as an order inquiry. Final availability, taxes, shipping, and payment terms are confirmed in writing before any payment is taken.',
        ],
      },
    },
    footer: {
      tagline: 'Moroccan botanical oils, floral waters, hammam essentials, and thoughtful ritual sets in clear glass.',
      colExplore: 'Collection',
      colPolicies: 'Policies',
      colAiGeo: 'Machine-Readable Index',
      colContact: 'Contact & B2B',
      wholesaleLink: 'Wholesale inquiry',
      aiDirectoryTitle: 'Structured data & AI discovery directory',
      aiDirectoryHint: 'Open or copy machine-readable endpoints derived from this catalog.',
      jsonLdHeading: 'Active Schema.org JSON-LD @graph',
      copyJsonLd: 'Copy JSON-LD',
      rights: '© 2026 AtlasBotany. All rights reserved.',
      location: 'Morocco',
    },
  },

  fr: {
    seoTitle: 'AtlasBotany — Huiles Marocaines & Rituels Hammam',
    seoDescription: 'AtlasBotany propose 39 huiles botaniques du Maroc, hydrolats, gel d’aloès vrai et soins hammam avec INCI transparent et réponse sous 24 h.',
    bannerPreview: 'Boutique en aperçu — commandes et demandes pro nécessitent une configuration serveur avant lancement. Prix de référence en EUR.',
    common: {
      close: 'Fermer la fenêtre',
      menu: 'Menu',
      language: 'Langue',
      currency: 'Devise',
      estimatedCurrencyNote: 'Les montants USD et MAD affichés sont des estimations converties depuis l’EUR.',
      retry: 'Réessayer',
      cancel: 'Annuler',
      copied: 'Copié',
      copy: 'Copier',
      open: 'Ouvrir',
      loading: 'Chargement…',
      dismissBanner: 'Masquer le bandeau',
      decreaseQty: 'Diminuer la quantité',
      increaseQty: 'Augmenter la quantité',
      removeItem: 'Retirer l’article',
      skipToContent: 'Aller au contenu principal',
    },
    nav: {
      collection: 'Collection',
      cooperative: 'Origines',
      atelier: 'Atelier',
      advisor: 'Guide',
      saved: 'Favoris',
      faq: 'FAQ',
      bag: 'Panier',
    },
    hero: {
      kicker: 'AtlasBotany · Maison Botanique du Maroc',
      title: 'Bon par nature. Beau par rituel.',
      subtitle: 'AtlasBotany est une maison botanique marocaine indépendante proposant 39 huiles pressées à froid, hydrolats distillés à la vapeur, gel d’aloès vrai sans aloïne et rituels hammam du Souss-Massa, de Kelâat M’Gouna et du Moyen Atlas—avec noms INCI exacts.',
      primaryCta: 'Découvrir la collection',
      secondaryCta: 'Demande grossiste',
      listenStory: 'Écouter la présentation',
      stopAudio: 'Arrêter l’audio',
      imageCaption: 'Collection AtlasBotany · Huiles, eaux florales et soins hammam en verre transparent',
      imageAlt: 'Flacons en verre transparent AtlasBotany et collection botanique marocaine face aux montagnes baignées de soleil',
    },
    stats: {
      oilsLabel: 'Catalogue',
      oilsValue: '24 références botaniques',
      formulationsLabel: 'Types de produits',
      formulationsValue: 'Végétales · Macérats · Essentielles',
      docsLabel: 'Documentation',
      docsValue: 'Fiches de lot sur demande',
      languagesLabel: 'Langues',
      languagesValue: '6 langues',
    },
    formulationLabels: {
      carrier: 'Huile végétale',
      macerate: 'Macérat botanique',
      culinary: 'Huile alimentaire',
      essential: 'Huile essentielle',
      blend: 'Mélange botanique',
    },
    catalog: {
      kicker: 'Index botanique',
      heading: 'Le catalogue complet',
      subheading: 'Parcourez nos huiles végétales non raffinées, huiles alimentaires, macérats floraux et huiles essentielles. Consultez chaque fiche pour la formulation exacte.',
      searchPlaceholder: 'Rechercher une huile, nom INCI, région…',
      sortLabel: 'Trier les produits',
      sortFeatured: 'Sélection',
      sortPriceAsc: 'Prix croissant',
      sortPriceDesc: 'Prix décroissant',
      sortName: 'Nom A–Z',
      showingCount: '{n} produits',
      noResults: 'Aucun produit ne correspond à votre recherche.',
      clearFilters: 'Réinitialiser les filtres',
      categories: {
        all: 'Toutes',
        facial: 'Huiles visage & macérats',
        hair: 'Cheveux & cuir chevelu',
        culinary: 'Culinaire',
        essential: 'Huiles essentielles',
      },
      quickAdd: 'Ajouter',
      added: 'Ajouté',
      viewDetails: 'Détails',
      listen: 'Écouter',
      save: 'Enregistrer',
      saved: 'Enregistré',
      illustrativeLabel: 'Photographie studio en lumière naturelle',
      photoPending: 'Photo studio',
      refPackshotNote: 'Flacon verre 100 mL présenté ; vérifiez la contenance sélectionnée.',
      inStock: 'En stock',
      outOfStock: 'Actuellement indisponible',
    },
    extractionLabels: {
      cold_pressed: 'Pression à froid',
      unroasted_cold: 'Pression à froid non torréfiée',
      toasted_cold: 'Pression à froid torréfiée',
      steam: 'Distillation à la vapeur',
      maceration: 'Macération botanique dans l’huile',
      early_cold: 'Extraction à froid récolte précoce',
      pending_review: 'Spécifications sur demande',
    },
    product: {
      formulation: 'Type de produit',
      inci: 'Nom INCI / botanique',
      plantPart: 'Partie utilisée',
      origin: 'Origine',
      extraction: 'Méthode d’extraction',
      harvest: 'Période de récolte',
      shelfLife: 'Conservation estimée',
      months: 'mois',
      certifications: 'Documentation',
      certPending: 'Disponible sur demande',
      keyActives: 'Constituants naturellement présents',
      selectSize: 'Choisir la contenance',
      availability: 'Disponibilité',
      addToBag: 'Ajouter au panier',
      buyNow: 'Demander un devis',
      ritualTitle: 'Aperçu d’utilisation',
      safetyTitle: 'Avis de sécurité',
      benefitsTitle: 'Profil du produit',
      voiceTitle: 'Présentation audio',
      voicePlay: 'Lancer la narration',
      voiceLoading: 'Préparation audio…',
      voiceStop: 'Arrêter',
      deliveryInfo: 'Livraison, taxes et délais sont confirmés avec chaque demande de commande.',
      wholesaleNote: 'Les demandes professionnelles sont traitées directement par notre équipe.',
      storyTitle: 'Description détaillée',
      jsonLdLink: 'JSON-LD produit',
    },
    saved: {
      title: 'Articles enregistrés',
      emptyTitle: 'Aucun favori pour le moment.',
      emptyBody: 'Cliquez sur le cœur d’une fiche pour conserver des produits à comparer.',
      viewProduct: 'Voir',
      remove: 'Retirer',
    },
    cooperative: {
      kicker: 'Origines & savoir-faire',
      heading: 'Des références issues de plusieurs régions et procédés marocains.',
      body: 'Notre collection rassemble huiles pressées à froid, huiles alimentaires, macérats de pétales dans l’argan et huiles essentielles distillées à la vapeur. Chaque fiche précise clairement l’origine, la partie de la plante et le procédé.',
      photoDisclosure: 'Récolte et savoir-faire botanique marocain — Souss-Massa et montagnes de l’Atlas.',
      pillars: [
        { number: '01.', title: 'Identité produit claire', text: 'Huiles végétales, alimentaires, macérats, mélanges et huiles essentielles sont clairement distingués.' },
        { number: '02.', title: 'Transparence documentaire', text: 'Les fiches de lot et informations d’origine sont partagées directement sur demande, sans promesse excessive.' },
        { number: '03.', title: 'Sécurité avant dosage', text: 'Chaque huile essentielle rappelle les règles de dilution et le test cutané préalable.' },
      ],
    },
    atelier: {
      kicker: 'Atelier sensoriel',
      heading: 'Guides audio et atmosphère botanique.',
      subtitle: 'Écoutez nos présentations vocales chaleureuses et ambiances inspirées du Maroc.',
      tabFilm: 'Diaporama',
      tabMusic: 'Ambiance & audio',
      tabVoice: 'Guide vocal',
      ambientLabel: 'Aube de l’Atlas — ambiance sonore',
      ambientSubtitle: 'Ambiance douce jouée directement dans votre navigateur.',
      ambientTogglePlay: 'Lire l’ambiance',
      ambientToggleStop: 'Arrêter l’ambiance',
      narrationPrompt: 'Sélectionnez un produit pour écouter sa présentation vocale.',
      narrationButton: 'Écouter la narration',
      narrationGenerating: 'Préparation…',
      musicPromptLabel: 'Instruction musicale (clé facturable requise)',
      musicPlaceholder: 'Mélodie acoustique calme inspirée du Maroc…',
      musicButton: 'Générer',
      musicGenerating: 'Composition…',
      videoPromptLabel: 'Instruction vidéo (clé facturable requise)',
      videoPlaceholder: 'Goutte d’huile dorée sur pierre claire en lumière naturelle…',
      videoButton: 'Générer',
      videoGenerating: 'Rendu…',
      paidNotice: 'Les routes audio, musique et vidéo utilisent des identifiants serveur limités en débit.',
      playFilm: 'Lire',
      pauseFilm: 'Pause',
      slideLabel: 'Diapositive {n} sur {total}',
      musicErrorFallback: 'Impossible de générer la musique actuellement.',
      videoErrorFallback: 'Impossible de générer la vidéo actuellement.',
      transcriptLabel: 'Transcription',
    },
    advisor: {
      title: 'Guide botanique',
      subtitle: 'Posez des questions sur les formulations et références du catalogue uniquement.',
      placeholder: 'Ex : Quel produit est un macérat plutôt qu’une huile essentielle ?',
      send: 'Envoyer',
      thinking: 'Consultation du catalogue…',
      starterQuestions: [
        'Différence entre huile essentielle et huile végétale ?',
        'Différence entre argan cosmétique et alimentaire ?',
        'Comment associer eau florale et huile visage ?',
      ],
      errorFallback: 'Service indisponible actuellement. Consultez le catalogue directement.',
      privacyNote: 'Les questions sont traitées par le serveur sans création de profil utilisateur.',
    },
    faq: {
      kicker: 'Questions et transparence',
      heading: 'Questions fréquentes.',
      subtitle: 'Des réponses simples et directes sur nos produits, nos rituels et les commandes.',
      items: [
        { q: 'Que propose AtlasBotany ?', a: 'AtlasBotany réunit des huiles botaniques du Maroc (végétales, culinaires, macérats et essentielles), des eaux florales distillées, des soins hammam (rhassoul, savon noir beldi, gant kessa), des coffrets rituels et des accessoires naturels.' },
        { q: 'Comment se déroulent les commandes et paiements ?', a: 'Les commandes s’effectuent par demande : envoyez votre sélection et notre équipe confirme la disponibilité, la livraison et le règlement. Aucun débit n’est effectué sur ce site.' },
        { q: 'Quelle différence entre argan cosmétique et culinaire ?', a: 'L’argan cosmétique est pressé à partir d’amandons crus (teinte claire, odeur douce). L’argan alimentaire est légèrement torréfié pour un goût prononcé.' },
        { q: 'Comment obtenir les fiches de lot ou documents ?', a: 'Nous n’affichons aucun label non vérifié. Les documents d’origine et fiches de lot disponibles sont transmis sur demande à contact@atlasbotany.com.' },
        { q: 'Comment conserver ces huiles ?', a: 'Conservez-les fermées, au frais et à l’abri de la lumière. La durée exacte dépend du produit.' },
      ],
    },
    bag: {
      title: 'Votre panier',
      previewBanner: 'Commande sur demande — aucun paiement n’est débité ici.',
      emptyTitle: 'Votre panier est vide.',
      emptyBody: 'Explorez nos huiles, eaux florales, soins hammam et coffrets pour composer votre sélection.',
      browseOils: 'Explorer le catalogue',
      subtotal: 'Sous-total (EUR)',
      shipping: 'Livraison estimée',
      freeShipping: 'Offerte (dès 120 €)',
      freeShippingProgress: 'Ajoutez {amount} pour atteindre le seuil de 120 €.',
      freeShippingUnlocked: 'Seuil de livraison offerte atteint (120 €).',
      total: 'Total estimé',
      proceedInquiry: 'Vérifier la demande',
      backToBag: 'Retour au panier',
      checkoutTitle: 'Demande de commande',
      checkoutNotice: 'Aucun paiement n’est effectué en ligne. Votre panier est conservé en cas d’échec.',
      fullName: 'Nom complet',
      email: 'Adresse e-mail',
      phone: 'Téléphone',
      address: 'Adresse postale',
      city: 'Ville',
      country: 'Pays',
      postalCode: 'Code postal',
      notes: 'Remarques (optionnel)',
      submitInquiry: 'Envoyer la demande',
      submitting: 'Envoi en cours…',
      validationError: 'Veuillez renseigner nom complet, e-mail valide, téléphone, adresse, ville et pays.',
      serverUnavailableError: 'Le serveur de réception est momentanément indisponible : votre demande n’a pas été envoyée et votre panier est intact.',
      inquiryConfirmed: 'Demande de commande reçue',
      inquiryConfirmedBody: 'Votre demande a été enregistrée. Notre équipe reviendra vers vous pour confirmer la livraison et le paiement.',
      inquiryRef: 'Référence',
      continueShopping: 'Continuer',
    },
    wholesale: {
      title: 'Demande grossiste',
      subtitle: 'Demandes professionnelles pour spas, boutiques et marques botaniques.',
      company: 'Entreprise / spa / marque',
      email: 'E-mail professionnel',
      volume: 'Volume estimé',
      oils: 'Produits souhaités',
      submit: 'Envoyer la demande',
      submitting: 'Envoi…',
      validationError: 'Veuillez saisir le nom de la société et un e-mail professionnel valide.',
      serverUnavailableError: 'La boîte pro est momentanément indisponible : votre demande n’a pas été envoyée.',
      successTitle: 'Demande reçue',
      successBody: 'Votre demande a bien été transmise à notre équipe pro.',
    },
    policies: {
      contact: { title: 'Contact', updated: 'AtlasBotany', body: ['Demandes générales et professionnelles : contact@atlasbotany.com.', 'Écrivez-nous pour les fiches de lot, conseils d’usage ou devis grossiste.'] },
      privacy: { title: 'Confidentialité', updated: 'AtlasBotany', body: ['Le panier, les favoris et la langue sont stockés localement dans votre navigateur.', 'Les requêtes envoyées au guide ou à la narration audio servent uniquement à générer votre réponse.'] },
      shipping: { title: 'Livraison', updated: 'AtlasBotany', body: ['Estimation standard : 9,50 € sous 120 €, offert dès 120 €. Les tarifs exacts et délais sont confirmés avec chaque demande.'] },
      returns: { title: 'Retours', updated: 'AtlasBotany', body: ['Par souci d’hygiène, les flacons non ouverts et scellés peuvent faire l’objet d’une demande de retour sous 14 jours.'] },
      terms: { title: 'Conditions générales', updated: 'AtlasBotany', body: ['Toute sélection envoyée constitue une demande de commande confirmée par écrit avant tout règlement.'] },
    },
    footer: {
      tagline: 'Huiles botaniques, eaux florales, soins du hammam et coffrets rituels du Maroc en verre transparent.',
      colExplore: 'Collection',
      colPolicies: 'Informations',
      colAiGeo: 'Données structurées',
      colContact: 'Contact & B2B',
      wholesaleLink: 'Demande grossiste',
      aiDirectoryTitle: 'Annuaire de données structurées & IA',
      aiDirectoryHint: 'Ouvrir ou copier les flux générés depuis ce catalogue.',
      jsonLdHeading: 'Schema.org JSON-LD @graph actif',
      copyJsonLd: 'Copier le JSON-LD',
      rights: '© 2026 AtlasBotany. Tous droits réservés.',
      location: 'Maroc',
    },
  },

  de: {
    seoTitle: 'AtlasBotany — Marokkanische Öle & Hammam-Rituale',
    seoDescription: 'AtlasBotany bietet 39 sortenreine marokkanische Pflanzenöle, Hydrolate, Aloe-Vera-Gel und Hammam-Rituale mit klarer INCI-Angabe.',
    bannerPreview: 'Vorschau-Shop — Bestellungen und Großhandelsanfragen erfordern vor dem Start ein aktives Backend. Referenzpreise in EUR.',
    common: {
      close: 'Dialog schließen',
      menu: 'Menü',
      language: 'Sprache',
      currency: 'Währung',
      estimatedCurrencyNote: 'Angezeigte USD- und MAD-Werte sind unverbindliche Umrechnungen aus EUR.',
      retry: 'Erneut versuchen',
      cancel: 'Abbrechen',
      copied: 'Kopiert',
      copy: 'Kopieren',
      open: 'Öffnen',
      loading: 'Lädt…',
      dismissBanner: 'Hinweis ausblenden',
      decreaseQty: 'Menge verringern',
      increaseQty: 'Menge erhöhen',
      removeItem: 'Artikel entfernen',
      skipToContent: 'Zum Hauptinhalt springen',
    },
    nav: {
      collection: 'Kollektion',
      cooperative: 'Herkunft',
      atelier: 'Atelier',
      advisor: 'Öl-Guide',
      saved: 'Gespeichert',
      faq: 'FAQ',
      bag: 'Warenkorb',
    },
    hero: {
      kicker: 'AtlasBotany · Marokkanisches Botanik-Haus',
      title: 'Gut von Natur aus. Schön im Ritual.',
      subtitle: 'AtlasBotany ist ein unabhängiges marokkanisches Botanik-Haus mit 39 sortenreinen kaltgepressten Ölen, Hydrolaten, aloinfreiem Aloe-Vera-Gel und Hammam-Ritualen aus Souss-Massa, Kelâat M’Gouna und dem Mittleren Atlas – jede Flasche mit klarer INCI-Deklaration.',
      primaryCta: 'Kollektion entdecken',
      secondaryCta: 'Großhandelsanfrage',
      listenStory: 'Überblick anhören',
      stopAudio: 'Audio stoppen',
      imageCaption: 'AtlasBotany-Kollektion · Pflanzenöle, Blütenwasser & Hammam-Pflege in Klarglas',
      imageAlt: 'Klarglasflaschen von AtlasBotany und marokkanische Pflanzenkollektion vor sonnigen Bergen',
    },
    stats: {
      oilsLabel: 'Katalog',
      oilsValue: '24 botanische Produkte',
      formulationsLabel: 'Produktarten',
      formulationsValue: 'Träger · Mazerate · Ätherisch',
      docsLabel: 'Nachweise',
      docsValue: 'Chargeninfos auf Anfrage',
      languagesLabel: 'Sprachen',
      languagesValue: '6 Sprachen',
    },
    formulationLabels: {
      carrier: 'Trägeröl',
      macerate: 'Ölmazerat',
      culinary: 'Speiseöl',
      essential: 'Ätherisches Öl',
      blend: 'Botanische Mischung',
    },
    catalog: {
      kicker: 'Botanischer Index',
      heading: 'Der vollständige Katalog',
      subheading: 'Entdecken Sie unraffinierte Trägeröle, Speiseöle, Mazerate und ätherische Öle. Prüfen Sie Formulierung und Sicherheitshinweise je Artikel.',
      searchPlaceholder: 'Nach Öl, INCI-Name, Region suchen…',
      sortLabel: 'Sortierung',
      sortFeatured: 'Auswahl',
      sortPriceAsc: 'Preis aufsteigend',
      sortPriceDesc: 'Preis absteigend',
      sortName: 'Name A–Z',
      showingCount: '{n} Produkte',
      noResults: 'Keine Produkte entsprechen Ihrer Suche.',
      clearFilters: 'Filter zurücksetzen',
      categories: {
        all: 'Alle Öle',
        facial: 'Gesichtsöle & Mazerate',
        hair: 'Haar & Kopfhaut',
        culinary: 'Küche',
        essential: 'Ätherische Öle',
      },
      quickAdd: 'Hinzufügen',
      added: 'Hinzugefügt',
      viewDetails: 'Details',
      listen: 'Anhören',
      save: 'Merken',
      saved: 'Gemerkt',
      illustrativeLabel: 'Studioaufnahme bei Tageslicht',
      photoPending: 'Studioaufnahme',
      refPackshotNote: 'Abgebildet: 100 ml Glasflasche; bitte gewählte Größe prüfen.',
      inStock: 'Auf Lager',
      outOfStock: 'Derzeit nicht verfügbar',
    },
    extractionLabels: {
      cold_pressed: 'Kaltgepresst',
      unroasted_cold: 'Ungeröstet kaltgepresst',
      toasted_cold: 'Geröstet kaltgepresst',
      steam: 'Wasserdampfdestillation',
      maceration: 'Botanische Mazeration in Öl',
      early_cold: 'Kaltextraktion Frühernte',
      pending_review: 'Spezifikation auf Anfrage',
    },
    product: {
      formulation: 'Produktart',
      inci: 'INCI / Botanischer Name',
      plantPart: 'Pflanzenteil',
      origin: 'Herkunft',
      extraction: 'Gewinnung',
      harvest: 'Erntezeitraum',
      shelfLife: 'Typische Haltbarkeit',
      months: 'Monate',
      certifications: 'Dokumentation',
      certPending: 'Auf Anfrage erhältlich',
      keyActives: 'Natürlich enthaltene Bestandteile',
      selectSize: 'Größe wählen',
      availability: 'Verfügbarkeit',
      addToBag: 'In den Warenkorb',
      buyNow: 'Bestellanfrage senden',
      ritualTitle: 'Anwendungshinweis',
      safetyTitle: 'Sicherheitshinweis',
      benefitsTitle: 'Produktprofil',
      voiceTitle: 'Audio-Überblick',
      voicePlay: 'Vorlesen',
      voiceLoading: 'Audio wird vorbereitet…',
      voiceStop: 'Stopp',
      deliveryInfo: 'Versand, Steuern und Lieferzeit werden bei jeder Anfrage bestätigt.',
      wholesaleNote: 'Anfragen für Handel und Abfüllung bearbeiten wir direkt.',
      storyTitle: 'Beschreibung',
      jsonLdLink: 'Produkt JSON-LD',
    },
    saved: {
      title: 'Gespeicherte Artikel',
      emptyTitle: 'Noch keine Artikel gespeichert.',
      emptyBody: 'Nutzen Sie das Herz-Symbol zum Vergleichen von Ölen.',
      viewProduct: 'Ansehen',
      remove: 'Entfernen',
    },
    cooperative: {
      kicker: 'Herkunft & Handwerk',
      heading: 'Aus verschiedenen Regionen und Herstellungsverfahren Marokkos.',
      body: 'Unsere Kollektion trennt klar zwischen kaltgepressten Samen- und Nussölen, Speiseölen, Blütenmazeraten in Arganöl und wasserdampfdestillierten ätherischen Ölen.',
      photoDisclosure: 'Marokkanische Ernte & traditionelles Handwerk — Souss-Massa & Atlasgebirge.',
      pillars: [
        { number: '01.', title: 'Klare Produktidentität', text: 'Trägeröle, Speiseöle, Mazerate, Mischungen und ätherische Öle werden eindeutig getrennt.' },
        { number: '02.', title: 'Transparente Nachweise', text: 'Herkunfts- und Chargenangaben teilen wir ehrlich und direkt auf Anfrage.' },
        { number: '03.', title: 'Sicherheit vor Dosierung', text: 'Jedes ätherische Öl enthält klare Verdünnungshinweise und den Rat zum Hauttest.' },
      ],
    },
    atelier: {
      kicker: 'Klangatelier',
      heading: 'Audioguides und botanische Atmosphäre.',
      subtitle: 'Hören Sie warme Produktführungen und von Marokko inspirierte Klangwelten.',
      tabFilm: 'Diashow',
      tabMusic: 'Klang & Audio',
      tabVoice: 'Sprachüberblick',
      ambientLabel: 'Morgen im Atlas — Klanglandschaft',
      ambientSubtitle: 'Sanfte Klangkulisse direkt in Ihrem Browser.',
      ambientTogglePlay: 'Klang starten',
      ambientToggleStop: 'Klang stoppen',
      narrationPrompt: 'Wählen Sie ein Produkt für eine natürliche Sprachübersicht.',
      narrationButton: 'Audio abspielen',
      narrationGenerating: 'Wird vorbereitet…',
      musicPromptLabel: 'Musik-Eingabe (kostenpflichtiger Schlüssel nötig)',
      musicPlaceholder: 'Ruhige akustische Melodie…',
      musicButton: 'Erstellen',
      musicGenerating: 'Komponiere…',
      videoPromptLabel: 'Video-Eingabe (kostenpflichtiger Schlüssel nötig)',
      videoPlaceholder: 'Goldener Öltropfen auf hellem Kalkstein…',
      videoButton: 'Erstellen',
      videoGenerating: 'Rendere…',
      paidNotice: 'KI-Medienrouten nutzen serverseitige Zugänge mit Ratenbegrenzung und Timeouts.',
      playFilm: 'Abspielen',
      pauseFilm: 'Pause',
      slideLabel: 'Folie {n} von {total}',
      musicErrorFallback: 'Musik konnte derzeit nicht erzeugt werden.',
      videoErrorFallback: 'Video konnte derzeit nicht erzeugt werden.',
      transcriptLabel: 'Transkript',
    },
    advisor: {
      title: 'Botanischer Guide',
      subtitle: 'Fragen zu Produktarten und Inhaltsstoffen dieses Katalogs.',
      placeholder: 'z.B. Welches Produkt ist ein Mazerat?',
      send: 'Fragen',
      thinking: 'Prüfe Katalog…',
      starterQuestions: [
        'Unterschied zwischen ätherischem Öl und Trägeröl?',
        'Kosmetisches vs. kulinarisches Arganöl?',
        'Wie kombiniere ich Blütenwasser und Gesichtsöl?',
      ],
      errorFallback: 'Der Guide ist aktuell nicht erreichbar.',
      privacyNote: 'Anfragen werden ohne Kundenkonto serverseitig verarbeitet.',
    },
    faq: {
      kicker: 'Fragen & Transparenz',
      heading: 'Häufig gestellte Fragen.',
      subtitle: 'Klare Antworten zu Ölen, Ritualen, Lagerung und Bestellanfragen.',
      items: [
        { q: 'Was bietet AtlasBotany an?', a: 'AtlasBotany führt marokkanische Pflanzenöle (Träger-, Speise-, Mazerat- und ätherische Öle), dampfdestillierte Blütenwasser, Hammam-Pflege (Rhassoul, Beldi-Seife, Kessa-Handschuh), abgestimmte Ritual-Sets sowie schlichte Natur-Accessoires.' },
        { q: 'Wie werden Bestellungen bearbeitet?', a: 'Sie senden eine unverbindliche Bestellanfrage; unser Team bestätigt Verfügbarkeit, Versand und Zahlungsweg direkt. Auf dieser Seite erfolgt keine Kartenabbuchung.' },
        { q: 'Unterschied kosmetisches und kulinarisches Arganöl?', a: 'Kosmetisches Öl wird aus ungerösteten Kernen gepresst; Speiseöl wird vorher leicht geröstet.' },
        { q: 'Wie erhalte ich Chargenunterlagen?', a: 'Wir zeigen keine ungeprüften Siegel. Verfügbare Herkunfts- und Chargeninfos senden wir auf Anfrage über contact@atlasbotany.com.' },
        { q: 'Wie sollten Öle gelagert werden?', a: 'Kühl, dunkel und fest verschlossen lagern. Die Haltbarkeit hängt vom jeweiligen Produkt ab.' },
      ],
    },
    bag: {
      title: 'Ihr Warenkorb',
      previewBanner: 'Bestellanfrage — es erfolgt keine Abbuchung auf dieser Seite.',
      emptyTitle: 'Ihr Warenkorb ist leer.',
      emptyBody: 'Entdecken Sie unsere Öle, Blütenwasser, Hammam-Pflege und Ritual-Sets.',
      browseOils: 'Kollektion ansehen',
      subtotal: 'Zwischensumme (EUR)',
      shipping: 'Geschätzter Versand',
      freeShipping: 'Frei (ab 120 €)',
      freeShippingProgress: 'Noch {amount} bis zum Richtwert von 120 €.',
      freeShippingUnlocked: 'Versandfrei ab 120 € erreicht.',
      total: 'Geschätzte Summe',
      proceedInquiry: 'Anfrage prüfen',
      backToBag: 'Zurück',
      checkoutTitle: 'Bestellanfrage',
      checkoutNotice: 'Es erfolgt keine Online-Zahlung. Ihr Warenkorb bleibt bei einem Fehler erhalten.',
      fullName: 'Vollständiger Name',
      email: 'E-Mail-Adresse',
      phone: 'Telefonnummer',
      address: 'Straße & Hausnummer',
      city: 'Stadt',
      country: 'Land',
      postalCode: 'Postleitzahl',
      notes: 'Hinweise (optional)',
      submitInquiry: 'Anfrage senden',
      submitting: 'Wird gesendet…',
      validationError: 'Bitte Name, gültige E-Mail, Telefon, Adresse, Stadt und Land ausfüllen.',
      serverUnavailableError: 'Der Empfangsserver ist derzeit nicht erreichbar — Anfrage wurde nicht gesendet, Warenkorb bleibt erhalten.',
      inquiryConfirmed: 'Bestellanfrage eingegangen',
      inquiryConfirmedBody: 'Ihre Anfrage wurde entgegengenommen. Unser Team meldet sich mit Versand- und Zahlungsdetails.',
      inquiryRef: 'Referenz',
      continueShopping: 'Weiter stöbern',
    },
    wholesale: {
      title: 'Großhandelsanfrage',
      subtitle: 'Direktanfrage für Spas, Boutiquen und Naturkosmetik-Marken.',
      company: 'Firma / Spa / Marke',
      email: 'Geschäftliche E-Mail',
      volume: 'Geschätzte Menge',
      oils: 'Gewünschte Artikel',
      submit: 'Anfrage senden',
      submitting: 'Wird gesendet…',
      validationError: 'Bitte Firma und gültige geschäftliche E-Mail angeben.',
      serverUnavailableError: 'Der Großhandels-Empfang ist derzeit offline — Anfrage wurde nicht gesendet.',
      successTitle: 'Anfrage erhalten',
      successBody: 'Ihre Anfrage wurde erfolgreich angenommen.',
    },
    policies: {
      contact: { title: 'Kontakt', updated: 'AtlasBotany', body: ['Allgemeine und geschäftliche Anfragen: contact@atlasbotany.com.', 'Kontaktieren Sie uns für Chargeninfos, Anwendungstipps oder Großhandel.'] },
      privacy: { title: 'Datenschutz', updated: 'AtlasBotany', body: ['Warenkorb, Favoriten und Sprache werden lokal im Browser gespeichert.', 'Anfragen an den Guide oder die Sprachfunktion dienen nur zur Erstellung Ihrer Antwort.'] },
      shipping: { title: 'Versand', updated: 'AtlasBotany', body: ['Standard-Richtwert: 9,50 € unter 120 €, frei ab 120 €. Finale Kosten und Lieferzeiten werden je Anfrage bestätigt.'] },
      returns: { title: 'Widerruf & Rückgabe', updated: 'AtlasBotany', body: ['Ungeöffnete, versiegelte Flaschen können innerhalb von 14 Tagen nach Erhalt zur Rückgabe angefragt werden.'] },
      terms: { title: 'AGB', updated: 'AtlasBotany', body: ['Bestellungen beginnen als unverbindliche Anfrage und werden vor jeder Zahlung schriftlich bestätigt.'] },
    },
    footer: {
      tagline: 'Marokkanische Pflanzenöle, Blütenwasser, Hammam-Pflege und Ritual-Sets in Klarglas.',
      colExplore: 'Kollektion',
      colPolicies: 'Rechtliches',
      colAiGeo: 'Strukturierte Daten',
      colContact: 'Kontakt & B2B',
      wholesaleLink: 'Großhandelsanfrage',
      aiDirectoryTitle: 'Verzeichnis für strukturierte Daten & KI',
      aiDirectoryHint: 'Maschinenlesbare Endpunkte öffnen oder kopieren.',
      jsonLdHeading: 'Aktives Schema.org JSON-LD @graph',
      copyJsonLd: 'JSON-LD kopieren',
      rights: '© 2026 AtlasBotany. Alle Rechte vorbehalten.',
      location: 'Marokko',
    },
  },

  es: {
    seoTitle: 'AtlasBotany — Aceites Marroquíes y Rituales Hammam',
    seoDescription: 'AtlasBotany ofrece 39 aceites botánicos marroquíes, hidrolatos, gel de aloe verdadero y rituales hammam con INCI claro y soporte en 24 h.',
    bannerPreview: 'Tienda en vista previa — los pedidos y consultas mayoristas requieren un backend activo. Precios de referencia en EUR.',
    common: {
      close: 'Cerrar ventana',
      menu: 'Menú',
      language: 'Idioma',
      currency: 'Moneda',
      estimatedCurrencyNote: 'Los importes en USD y MAD son estimaciones convertidas desde EUR.',
      retry: 'Reintentar',
      cancel: 'Cancelar',
      copied: 'Copiado',
      copy: 'Copiar',
      open: 'Abrir',
      loading: 'Cargando…',
      dismissBanner: 'Ocultar aviso',
      decreaseQty: 'Reducir cantidad',
      increaseQty: 'Aumentar cantidad',
      removeItem: 'Eliminar artículo',
      skipToContent: 'Ir al contenido principal',
    },
    nav: {
      collection: 'Colección',
      cooperative: 'Orígenes',
      atelier: 'Atelier',
      advisor: 'Guía',
      saved: 'Guardados',
      faq: 'FAQ',
      bag: 'Bolsa',
    },
    hero: {
      kicker: 'AtlasBotany · Casa Botánica Marroquí',
      title: 'Bueno por naturaleza. Bello en el ritual.',
      subtitle: 'AtlasBotany es una casa botánica marroquí independiente con 39 aceites prensados en frío, hidrolatos al vapor, gel de aloe verdadero sin aloína y rituales hammam de Souss-Massa, Kelâat M’Gouna y el Atlas Medio, todos con INCI exacto.',
      primaryCta: 'Explorar la colección',
      secondaryCta: 'Consulta mayorista',
      listenStory: 'Escuchar resumen',
      stopAudio: 'Detener audio',
      imageCaption: 'Colección AtlasBotany · Aceites, aguas florales y cuidado hammam en vidrio transparente',
      imageAlt: 'Frascos de vidrio transparente AtlasBotany y colección botánica marroquí frente a las montañas al sol',
    },
    stats: {
      oilsLabel: 'Catálogo',
      oilsValue: '24 referencias botánicas',
      formulationsLabel: 'Tipos de producto',
      formulationsValue: 'Portadores · Macerados · Esenciales',
      docsLabel: 'Documentación',
      docsValue: 'Fichas de lote bajo solicitud',
      languagesLabel: 'Idiomas',
      languagesValue: '6 idiomas',
    },
    formulationLabels: {
      carrier: 'Aceite portador',
      macerate: 'Macerado botánico',
      culinary: 'Aceite culinario',
      essential: 'Aceite esencial',
      blend: 'Mezcla botánica',
    },
    catalog: {
      kicker: 'Índice botánico',
      heading: 'El catálogo completo',
      subheading: 'Consulta aceites portadores sin refinar, aceites culinarios, macerados de pétalos y aceites esenciales. Revisa cada ficha para verificar detalles y advertencias.',
      searchPlaceholder: 'Buscar aceite, nombre INCI, región…',
      sortLabel: 'Ordenar productos',
      sortFeatured: 'Destacados',
      sortPriceAsc: 'Precio: menor a mayor',
      sortPriceDesc: 'Precio: mayor a menor',
      sortName: 'Nombre A–Z',
      showingCount: '{n} productos',
      noResults: 'Ningún producto coincide con tu búsqueda.',
      clearFilters: 'Restablecer filtros',
      categories: {
        all: 'Todos',
        facial: 'Aceites faciales y macerados',
        hair: 'Cabello y cuero cabelludo',
        culinary: 'Culinario',
        essential: 'Aceites esenciales',
      },
      quickAdd: 'Añadir',
      added: 'Añadido',
      viewDetails: 'Detalles',
      listen: 'Escuchar',
      save: 'Guardar',
      saved: 'Guardado',
      illustrativeLabel: 'Fotografía de estudio con luz natural',
      photoPending: 'Foto de estudio',
      refPackshotNote: 'Frasco de vidrio de 100 mL; confirma el tamaño seleccionado.',
      inStock: 'En stock',
      outOfStock: 'No disponible',
    },
    extractionLabels: {
      cold_pressed: 'Prensado en frío',
      unroasted_cold: 'Prensado en frío sin tostar',
      toasted_cold: 'Prensado en frío tostado',
      steam: 'Destilación al vapor',
      maceration: 'Maceración botánica en aceite',
      early_cold: 'Extracción en frío temprana',
      pending_review: 'Especificación bajo solicitud',
    },
    product: {
      formulation: 'Tipo de producto',
      inci: 'Nombre INCI / botánico',
      plantPart: 'Parte vegetal',
      origin: 'Origen',
      extraction: 'Extracción',
      harvest: 'Ventana de cosecha',
      shelfLife: 'Conservación estimada',
      months: 'meses',
      certifications: 'Documentación',
      certPending: 'Disponible bajo solicitud',
      keyActives: 'Compuestos presentes de forma natural',
      selectSize: 'Seleccionar tamaño',
      availability: 'Disponibilidad',
      addToBag: 'Añadir a la bolsa',
      buyNow: 'Solicitar pedido',
      ritualTitle: 'Resumen de uso',
      safetyTitle: 'Aviso de seguridad',
      benefitsTitle: 'Perfil del producto',
      voiceTitle: 'Resumen de audio',
      voicePlay: 'Reproducir',
      voiceLoading: 'Preparando audio…',
      voiceStop: 'Detener',
      deliveryInfo: 'Envío, impuestos y plazos se confirman con cada solicitud de pedido.',
      wholesaleNote: 'Consultas mayoristas gestionadas directamente por nuestro equipo.',
      storyTitle: 'Descripción detallada',
      jsonLdLink: 'JSON-LD producto',
    },
    saved: {
      title: 'Artículos guardados',
      emptyTitle: 'Aún no hay productos guardados.',
      emptyBody: 'Pulsa el corazón para comparar referencias aquí.',
      viewProduct: 'Ver',
      remove: 'Quitar',
    },
    cooperative: {
      kicker: 'Orígenes y oficio',
      heading: 'Procedencias y métodos diferenciados de Marruecos.',
      body: 'Nuestra colección reúne aceites vegetales prensados en frío, aceites culinarios, macerados en argán y aceites esenciales destilados al vapor, detallando siempre su origen y proceso.',
      photoDisclosure: 'Cosecha y artesanía botánica marroquí — Souss-Massa y montañas del Atlas.',
      pillars: [
        { number: '01.', title: 'Identidad clara', text: 'Aceites portadores, culinarios, macerados, mezclas y aceites esenciales aparecen diferenciados.' },
        { number: '02.', title: 'Transparencia documental', text: 'Compartimos fichas de lote e información de origen directamente bajo solicitud.' },
        { number: '03.', title: 'Seguridad primero', text: 'Cada aceite esencial incluye indicaciones de dilución y prueba cutánea previa.' },
      ],
    },
    atelier: {
      kicker: 'Atelier sensorial',
      heading: 'Guías de audio y atmósfera botánica.',
      subtitle: 'Escucha nuestras presentaciones vocales y paisajes sonoros inspirados en Marruecos.',
      tabFilm: 'Presentación',
      tabMusic: 'Ambiente y audio',
      tabVoice: 'Guía vocal',
      ambientLabel: 'Amanecer del Atlas — paisaje sonoro',
      ambientSubtitle: 'Ambiente suave reproducido directamente en tu navegador.',
      ambientTogglePlay: 'Reproducir',
      ambientToggleStop: 'Detener',
      narrationPrompt: 'Selecciona un producto para escuchar su presentación natural.',
      narrationButton: 'Escuchar narración',
      narrationGenerating: 'Preparando…',
      musicPromptLabel: 'Instrucción musical (clave de pago requerida)',
      musicPlaceholder: 'Melodía acústica serena…',
      musicButton: 'Generar',
      musicGenerating: 'Componiendo…',
      videoPromptLabel: 'Instrucción de vídeo (clave de pago requerida)',
      videoPlaceholder: 'Gota de aceite dorado sobre piedra caliza…',
      videoButton: 'Generar',
      videoGenerating: 'Renderizando…',
      paidNotice: 'Los servicios de IA usan rutas servidor con límites de uso.',
      playFilm: 'Reproducir',
      pauseFilm: 'Pausar',
      slideLabel: 'Diapositiva {n} de {total}',
      musicErrorFallback: 'No se pudo generar la música ahora.',
      videoErrorFallback: 'No se pudo generar el vídeo ahora.',
      transcriptLabel: 'Transcripción',
    },
    advisor: {
      title: 'Guía botánica',
      subtitle: 'Consulta formulaciones y referencias de este catálogo.',
      placeholder: 'Ej.: ¿Qué producto es un macerado en lugar de un aceite esencial?',
      send: 'Consultar',
      thinking: 'Revisando catálogo…',
      starterQuestions: [
        '¿Qué productos son aceites esenciales vs portadores?',
        '¿Diferencia entre argán cosmético y culinario?',
        '¿Cómo combinar agua floral y aceite facial?',
      ],
      errorFallback: 'La guía no está disponible actualmente.',
      privacyNote: 'Las consultas se procesan sin crear cuentas de usuario.',
    },
    faq: {
      kicker: 'Preguntas y transparencia',
      heading: 'Preguntas frecuentes.',
      subtitle: 'Respuestas claras sobre nuestros aceites, rituales, envíos y conservación.',
      items: [
        { q: '¿Qué vende AtlasBotany?', a: 'AtlasBotany ofrece aceites botánicos marroquíes (portadores, culinarios, macerados y esenciales), aguas florales destiladas al vapor, esenciales de hammam (arcilla rhassoul, jabón negro beldi y guante kessa), sets rituales y accesorios naturales.' },
        { q: '¿Cómo se confirman los pedidos?', a: 'Envías tu solicitud y nuestro equipo confirma disponibilidad, envío y pago directamente. No se realiza ningún cobro en esta web.' },
        { q: '¿Diferencia entre argán cosmético y culinario?', a: 'El cosmético se prensa de semillas crudas; el culinario se tuesta ligeramente.' },
        { q: '¿Cómo obtener fichas de lote o documentación?', a: 'No mostramos sellos no verificados. Los documentos de origen disponibles se comparten bajo solicitud en contact@atlasbotany.com.' },
        { q: '¿Cómo conservar los aceites?', a: 'En lugar fresco, oscuro y bien cerrado.' },
      ],
    },
    bag: {
      title: 'Tu bolsa',
      previewBanner: 'Pedido por consulta — no se realiza ningún cobro online.',
      emptyTitle: 'Tu bolsa está vacía.',
      emptyBody: 'Explora nuestros aceites, aguas florales, hammam y sets para crear tu selección.',
      browseOils: 'Explorar colección',
      subtotal: 'Subtotal (EUR)',
      shipping: 'Envío estimado',
      freeShipping: 'Gratis (desde 120 €)',
      freeShippingProgress: 'Añade {amount} para alcanzar los 120 €.',
      freeShippingUnlocked: 'Umbral de envío gratis alcanzado (120 €).',
      total: 'Total estimado',
      proceedInquiry: 'Revisar consulta',
      backToBag: 'Volver',
      checkoutTitle: 'Datos de consulta',
      checkoutNotice: 'No se procesan pagos en línea. Tu bolsa se conserva si falla el envío.',
      fullName: 'Nombre completo',
      email: 'Correo electrónico',
      phone: 'Teléfono',
      address: 'Dirección',
      city: 'Ciudad',
      country: 'País',
      postalCode: 'Código postal',
      notes: 'Notas (opcional)',
      submitInquiry: 'Enviar consulta',
      submitting: 'Enviando…',
      validationError: 'Completa nombre, correo válido, teléfono, dirección, ciudad y país.',
      serverUnavailableError: 'El servidor de recepción no está disponible ahora: la consulta no se envió y tu bolsa se conserva.',
      inquiryConfirmed: 'Consulta recibida',
      inquiryConfirmedBody: 'Tu solicitud fue recibida. Nuestro equipo confirmará envío y pago.',
      inquiryRef: 'Referencia',
      continueShopping: 'Seguir explorando',
    },
    wholesale: {
      title: 'Consulta mayorista',
      subtitle: 'Atención directa para spas, tiendas y marcas botánicas.',
      company: 'Empresa / spa / marca',
      email: 'Correo profesional',
      volume: 'Volumen estimado',
      oils: 'Productos de interés',
      submit: 'Enviar solicitud',
      submitting: 'Enviando…',
      validationError: 'Introduce empresa y un correo válido.',
      serverUnavailableError: 'La bandeja mayorista no está disponible ahora: la solicitud no se envió.',
      successTitle: 'Solicitud recibida',
      successBody: 'Tu consulta fue recibida por nuestro equipo mayorista.',
    },
    policies: {
      contact: { title: 'Contacto', updated: 'AtlasBotany', body: ['Consultas generales y profesionales: contact@atlasbotany.com.', 'Escríbenos para fichas de lote, uso o presupuestos mayoristas.'] },
      privacy: { title: 'Privacidad', updated: 'AtlasBotany', body: ['La bolsa, guardados e idioma se almacenan localmente en tu navegador.', 'Las consultas al guía o audio solo se usan para responderte.'] },
      shipping: { title: 'Envíos', updated: 'AtlasBotany', body: ['Estimación estándar: 9,50 € bajo 120 €, gratis desde 120 €. Tarifas y plazos se confirman en cada pedido.'] },
      returns: { title: 'Devoluciones', updated: 'AtlasBotany', body: ['Los frascos sin abrir y precintados pueden devolverse consultándonos dentro de los 14 días posteriores a la entrega.'] },
      terms: { title: 'Condiciones', updated: 'AtlasBotany', body: ['Las selecciones enviadas constituyen una solicitud confirmada por escrito antes de cualquier pago.'] },
    },
    footer: {
      tagline: 'Aceites botánicos, aguas florales, esenciales de hammam y cofres rituales de Marruecos en vidrio transparente.',
      colExplore: 'Colección',
      colPolicies: 'Políticas',
      colAiGeo: 'Datos estructurados',
      colContact: 'Contacto y B2B',
      wholesaleLink: 'Consulta mayorista',
      aiDirectoryTitle: 'Directorio de datos estructurados e IA',
      aiDirectoryHint: 'Abrir o copiar endpoints generados desde el catálogo.',
      jsonLdHeading: 'Schema.org JSON-LD @graph activo',
      copyJsonLd: 'Copiar JSON-LD',
      rights: '© 2026 AtlasBotany. Todos los derechos reservados.',
      location: 'Marruecos',
    },
  },

  zh: {
    seoTitle: 'AtlasBotany — 摩洛哥单一产地植物油与摩洛哥浴护理',
    seoDescription: 'AtlasBotany 精选 39 款摩洛哥单一产地冷榨植物油、纯露、无芦荟素真芦荟胶与传统摩洛哥浴护理，透明标注 INCI 与产区。',
    bannerPreview: '预览商店 — 正式下单与批发询盘需在上线前接入后端服务。基准价格单位为 EUR。',
    common: {
      close: '关闭对话框',
      menu: '菜单',
      language: '语言',
      currency: '货币',
      estimatedCurrencyNote: '所显示的 USD 与 MAD 金额均为按 EUR 换算的预估值。',
      retry: '重试',
      cancel: '取消',
      copied: '已复制',
      copy: '复制',
      open: '打开',
      loading: '加载中…',
      dismissBanner: '关闭提示',
      decreaseQty: '减少数量',
      increaseQty: '增加数量',
      removeItem: '移除商品',
      skipToContent: '跳至主要内容',
    },
    nav: {
      collection: '全系列',
      cooperative: '产地',
      atelier: '声影工坊',
      advisor: '选油指南',
      saved: '收藏',
      faq: '常见问题',
      bag: '购物袋',
    },
    hero: {
      kicker: 'AtlasBotany · 摩洛哥植萃品牌',
      title: '顺应自然，成全日常仪式。',
      subtitle: 'AtlasBotany 是一家独立的摩洛哥植物护理品牌，甄选来自苏斯-马萨、卡拉特姆古纳与中阿特拉斯的 39 款单一产地冷榨植物油、蒸汽蒸馏纯露、无芦荟素真芦荟内叶凝胶与传统摩洛哥浴护理，每瓶均清晰标注 INCI 成分。',
      primaryCta: '探索全系列',
      secondaryCta: '批发合作询盘',
      listenStory: '收听简介',
      stopAudio: '停止播放',
      imageCaption: 'AtlasBotany 全系列 · 透明玻璃瓶装植萃油、花水纯露与浴仪护理',
      imageAlt: 'AtlasBotany 透明玻璃滴管瓶与摩洛哥山景自然光展示图',
    },
    stats: {
      oilsLabel: '目录数量',
      oilsValue: '24款植物产品',
      formulationsLabel: '产品类别',
      formulationsValue: '基础油 · 浸泡油 · 精油',
      docsLabel: '文件状态',
      docsValue: '批次资料可应要求提供',
      languagesLabel: '语言',
      languagesValue: '6 种语言',
    },
    formulationLabels: {
      carrier: '基础植物油',
      macerate: '植物浸泡油',
      culinary: '膳食植物油',
      essential: '单方精油',
      blend: '调配油',
    },
    catalog: {
      kicker: '植物索引',
      heading: '完整目录',
      subheading: '涵盖未精炼基础油、膳食油、花瓣浸泡油与单方精油，请于详情页核对成分与安全提示。',
      searchPlaceholder: '搜索名称、INCI 学名或产区…',
      sortLabel: '排序方式',
      sortFeatured: '精选',
      sortPriceAsc: '价格由低到高',
      sortPriceDesc: '价格由高到低',
      sortName: '名称排序',
      showingCount: '{n} 款产品',
      noResults: '未找到匹配的产品。',
      clearFilters: '重置筛选',
      categories: {
        all: '全部油类',
        facial: '面部油与浸泡油',
        hair: '护发与头皮',
        culinary: '膳食',
        essential: '单方精油',
      },
      quickAdd: '加入购物袋',
      added: '已加入',
      viewDetails: '详情',
      listen: '试听',
      save: '收藏',
      saved: '已收藏',
      illustrativeLabel: '自然光棚拍展示',
      photoPending: '棚拍展示',
      refPackshotNote: '展示规格为 100 mL 玻璃瓶，下单前请确认所选容量。',
      inStock: '现货供应',
      outOfStock: '暂缺货',
    },
    extractionLabels: {
      cold_pressed: '冷压',
      unroasted_cold: '未烘焙冷压',
      toasted_cold: '轻焙冷压',
      steam: '蒸汽蒸馏',
      maceration: '油脂浸泡萃取',
      early_cold: '早采冷萃',
      pending_review: '规格可应要求提供',
    },
    product: {
      formulation: '产品类型',
      inci: 'INCI / 植物学名',
      plantPart: '使用部位',
      origin: '产地',
      extraction: '萃取方式',
      harvest: '采收季',
      shelfLife: '参考保质期',
      months: '个月',
      certifications: '资料说明',
      certPending: '可应要求提供',
      keyActives: '天然含有的主要成分',
      selectSize: '选择规格',
      availability: '库存状态',
      addToBag: '加入购物袋',
      buyNow: '发起订购询盘',
      ritualTitle: '使用说明',
      safetyTitle: '安全提示',
      benefitsTitle: '产品特点',
      voiceTitle: '语音简介',
      voicePlay: '播放简介',
      voiceLoading: '正在准备音频…',
      voiceStop: '停止',
      deliveryInfo: '运费、税费及送达时间将在每笔询盘中直接确认。',
      wholesaleNote: '大宗批发询盘由我们的团队直接对接处理。',
      storyTitle: '详细说明',
      jsonLdLink: '产品 JSON-LD',
    },
    saved: {
      title: '收藏列表',
      emptyTitle: '暂无收藏产品。',
      emptyBody: '点击商品卡片上的心形图标即可在此对比。',
      viewProduct: '查看',
      remove: '移除',
    },
    cooperative: {
      kicker: '产地与工艺',
      heading: '汇集摩洛哥不同产区与工艺的植物油。',
      body: '我们的系列严格区分冷压籽仁油、膳食油、阿甘油花瓣浸泡油与蒸汽蒸馏单方精油，清晰标注每一款产品的产地与工艺。',
      photoDisclosure: '摩洛哥传统采收与植萃手作 — 苏斯-马萨与阿特拉斯产区。',
      pillars: [
        { number: '01.', title: '明确产品属性', text: '基础油、膳食油、浸泡油、调配油与精油分门别类，避免混淆。' },
        { number: '02.', title: '透明记录', text: '产地说明与批次资料可应要求直接提供，绝不夸大。' },
        { number: '03.', title: '安全优先', text: '单方精油均附带清晰的稀释提醒与皮试建议。' },
      ],
    },
    atelier: {
      kicker: '声影工坊',
      heading: '语音导览与摩洛哥氛围。',
      subtitle: '聆听温暖自然的语音介绍与摩洛哥风格背景音乐。',
      tabFilm: '图集轮播',
      tabMusic: '环境音与音乐',
      tabVoice: '语音导览',
      ambientLabel: '阿特拉斯晨曦 — 环境声景',
      ambientSubtitle: '直接在浏览器中呈现柔和轻音乐。',
      ambientTogglePlay: '播放声景',
      ambientToggleStop: '停止声景',
      narrationPrompt: '选择任意产品以收听自然语音简介。',
      narrationButton: '播放简介',
      narrationGenerating: '正在准备…',
      musicPromptLabel: '音乐生成（需启用计费密钥）',
      musicPlaceholder: '舒缓的摩洛哥原声旋律…',
      musicButton: '生成音乐',
      musicGenerating: '正在创作…',
      videoPromptLabel: '视频生成（需启用计费密钥）',
      videoPlaceholder: '金色油滴落于浅色石灰岩表面…',
      videoButton: '生成视频',
      videoGenerating: '正在渲染…',
      paidNotice: '服务端 AI 接口已配置限流与超时保护。',
      playFilm: '播放',
      pauseFilm: '暂停',
      slideLabel: '第 {n} / {total} 张',
      musicErrorFallback: '当前无法生成音乐，请稍后再试。',
      videoErrorFallback: '当前无法生成视频，请稍后再试。',
      transcriptLabel: '文本稿',
    },
    advisor: {
      title: '植物油指南',
      subtitle: '仅基于当前目录信息解答产品类型、成分与差异。',
      placeholder: '例如：哪些属于浸泡油而不是精油？',
      send: '提问',
      thinking: '正在查阅目录…',
      starterQuestions: [
        '精油与基础植物油有何区别？',
        '护肤与食用阿甘油有何不同？',
        '花水纯露与面部精油该如何搭配？',
      ],
      errorFallback: '指南服务暂不可用，请直接浏览目录。',
      privacyNote: '提问仅用于实时回复，不保存个人档案。',
    },
    faq: {
      kicker: '透明解答',
      heading: '常见问题。',
      subtitle: '关于产品、仪式搭配、保存与订购流程的清晰解答。',
      items: [
        { q: 'AtlasBotany 出售哪些产品？', a: 'AtlasBotany 提供摩洛哥植物油（基础油、膳食油、浸泡油与单方精油）、蒸馏花水纯露、摩洛哥浴护理（火山泥、黑皂、搓澡手套）、精选仪式礼盒及天然护理器具。' },
        { q: '如何确认订单与付款？', a: '提交订购询盘后，我们的团队会直接确认库存、运费与付款方式，本站不收取在线款项。' },
        { q: '护肤阿甘油与食用阿甘油有何区别？', a: '护肤型由生果仁冷压而成；食用型经轻度烘焙，风味更浓郁。' },
        { q: '如何获取批次说明或产地资料？', a: '我们不展示未经核实的徽章；如需批次资料，欢迎发邮件至 contact@atlasbotany.com 咨询。' },
        { q: '应如何保存植物油？', a: '请密封存放于避光阴凉处。' },
      ],
    },
    bag: {
      title: '购物袋',
      previewBanner: '订购询盘模式 — 本站不收取任何款项。',
      emptyTitle: '购物袋为空。',
      emptyBody: '浏览我们的植物油、纯露、摩洛哥浴好物与仪式套装以添加心仪商品。',
      browseOils: '浏览全系列',
      subtotal: '小计 (EUR)',
      shipping: '预估运费',
      freeShipping: '免邮（满 €120）',
      freeShippingProgress: '再添 {amount} 可达 €120 免邮门槛。',
      freeShippingUnlocked: '已达 €120 免邮门槛。',
      total: '预估合计',
      proceedInquiry: '查看询盘详情',
      backToBag: '返回购物袋',
      checkoutTitle: '订购询盘信息',
      checkoutNotice: '不处理在线支付；提交失败时将保留购物袋内容。',
      fullName: '姓名',
      email: '电子邮箱',
      phone: '电话',
      address: '地址',
      city: '城市',
      country: '国家/地区',
      postalCode: '邮编',
      notes: '备注（选填）',
      submitInquiry: '发送订购询盘',
      submitting: '正在发送…',
      validationError: '请完整填写姓名、有效邮箱、电话、地址、城市与国家/地区。',
      serverUnavailableError: '订单接收服务暂不可用，询盘未发出，购物袋内容已保留。',
      inquiryConfirmed: '已收到订购询盘',
      inquiryConfirmedBody: '我们已收到您的询盘，团队将尽快确认发货与付款方式。',
      inquiryRef: '询盘编号',
      continueShopping: '继续浏览',
    },
    wholesale: {
      title: '大宗批发询盘',
      subtitle: '面向水疗中心、买手店与植萃品牌的直连询盘。',
      company: '公司 / 品牌名称',
      email: '商务邮箱',
      volume: '预计采购量',
      oils: '意向产品',
      submit: '提交询盘',
      submitting: '发送中…',
      validationError: '请填写公司名称及有效商务邮箱。',
      serverUnavailableError: '批发收件服务暂不可用，请求未发送。',
      successTitle: '已收到批发询盘',
      successBody: '您的询盘已转交批发团队跟进。',
    },
    policies: {
      contact: { title: '联系方式', updated: 'AtlasBotany', body: ['常规与批发咨询：contact@atlasbotany.com。', '如需批次资料、使用建议或报价，欢迎随时联系。'] },
      privacy: { title: '隐私政策', updated: 'AtlasBotany', body: ['购物袋、收藏与语言偏好仅保存在浏览器本地。', '语音导览与选油指南仅处理当前输入以生成回复。'] },
      shipping: { title: '配送说明', updated: 'AtlasBotany', body: ['参考标准：未满 €120 收 €9.50，满 €120 免邮。具体运费与时效将在询盘中确认。'] },
      returns: { title: '退换政策', updated: 'AtlasBotany', body: ['出于卫生考虑，未开封且封签完好的产品可在签收后 14 天内申请退换。'] },
      terms: { title: '销售条款', updated: 'AtlasBotany', body: ['提交的选择构成订购询盘，将在付款前以书面形式确认最终价格与库存。'] },
    },
    footer: {
      tagline: '摩洛哥透明玻璃瓶装植物油、花水纯露、浴仪护理与仪式礼盒。',
      colExplore: '系列浏览',
      colPolicies: '政策与说明',
      colAiGeo: '结构化数据',
      colContact: '联系与批发',
      wholesaleLink: '批发询盘',
      aiDirectoryTitle: '结构化数据与 AI 检索目录',
      aiDirectoryHint: '打开或复制基于本目录生成的接口。',
      jsonLdHeading: '当前 Schema.org JSON-LD @graph',
      copyJsonLd: '复制 JSON-LD',
      rights: '© 2026 AtlasBotany. 保留所有权利。',
      location: '摩洛哥',
    },
  },

  ar: {
    seoTitle: 'AtlasBotany — زيوت مغربية نقية وطقوس الحمام',
    seoDescription: 'تقدم أطلس بوتاني 39 منتجاً مغربياً أحادي المصدر من الزيوت ومياه الأزهار وجل الألوفيرا النقي وطقوس الحمام بشفافية INCI كاملة.',
    bannerPreview: 'متجر معاينة — تتطلب الطلبات وطلبات الجملة ربط خادم خلفي قبل الإطلاق. الأسعار المرجعية باليورو (EUR).',
    common: {
      close: 'إغلاق النافذة',
      menu: 'القائمة',
      language: 'اللغة',
      currency: 'العملة',
      estimatedCurrencyNote: 'القيم المعروضة بالدولار والدرهم هي تقديرات محولة من اليورو (EUR).',
      retry: 'إعادة المحاولة',
      cancel: 'إلغاء',
      copied: 'تم النسخ',
      copy: 'نسخ',
      open: 'فتح',
      loading: 'جاري التحميل…',
      dismissBanner: 'إخفاء الشريط',
      decreaseQty: 'تقليل الكمية',
      increaseQty: 'زيادة الكمية',
      removeItem: 'إزالة المنتج',
      skipToContent: 'الانتقال إلى المحتوى الرئيسي',
    },
    nav: {
      collection: 'المجموعة',
      cooperative: 'المصادر',
      atelier: 'الأتيليه',
      advisor: 'الدليل',
      saved: 'المحفوظات',
      faq: 'الأسئلة',
      bag: 'السلة',
    },
    hero: {
      kicker: 'أطلس بوتاني · دار النباتات المغربية',
      title: 'خير من الطبيعة. جمال في الطقس.',
      subtitle: 'أطلس بوتاني دار نباتية مغربية مستقلة تقدم 39 منتجاً أحادي المصدر من الزيوت المعصورة على البارد، ومياه الأزهار المقطرة بالبخار، وجل الألوفيرا الطبية الخالي من الألوين، وطقوس الحمام من سوس ماسة وقلعة مكونة والأطلس المتوسط بأسماء INCI دقيقة.',
      primaryCta: 'استكشف المجموعة',
      secondaryCta: 'استفسار الجملة',
      listenStory: 'استماع إلى الملخص',
      stopAudio: 'إيقاف الصوت',
      imageCaption: 'مجموعة أطلس بوتاني · زيوت نباتية ومياه زهرية ومستلزمات حمام في زجاج شفاف',
      imageAlt: 'قوارير زجاجية شفافة من أطلس بوتاني ومجموعة نباتية مغربية أمام الجبال تحت أشعة الشمس',
    },
    stats: {
      oilsLabel: 'حجم الدليل',
      oilsValue: '24 منتجاً نباتياً',
      formulationsLabel: 'أنواع المنتجات',
      formulationsValue: 'ناقلة · منقوعات · عطرية',
      docsLabel: 'التوثيق',
      docsValue: 'بيانات الدفعات عند الطلب',
      languagesLabel: 'اللغات',
      languagesValue: '6 لغات',
    },
    formulationLabels: {
      carrier: 'زيت ناقل',
      macerate: 'منقوع نباتي بالزيت',
      culinary: 'زيت غذائي',
      essential: 'زيت عطري',
      blend: 'مزيج نباتي',
    },
    catalog: {
      kicker: 'الفهرس النباتي',
      heading: 'الدليل الكامل',
      subheading: 'تصفح الزيوت الناقلة غير المكررة، والزيوت الغذائية، ومنقوعات البتلات، والزيوت العطرية. راجع كل صفحة للتركيبة الدقيقة وتنبيهات السلامة.',
      searchPlaceholder: 'ابحث باسم الزيت أو INCI أو المنطقة…',
      sortLabel: 'ترتيب المنتجات',
      sortFeatured: 'المميزة',
      sortPriceAsc: 'السعر: من الأقل إلى الأعلى',
      sortPriceDesc: 'السعر: من الأعلى إلى الأقل',
      sortName: 'الاسم أ–ي',
      showingCount: '{n} منتجات',
      noResults: 'لا توجد منتجات مطابقة لبحثك.',
      clearFilters: 'إعادة ضبط البحث',
      categories: {
        all: 'كل الزيوت',
        facial: 'زيوت الوجه والمنقوعات',
        hair: 'الشعر وفروة الرأس',
        culinary: 'الطبخ',
        essential: 'الزيوت العطرية',
      },
      quickAdd: 'أضف للسلة',
      added: 'تمت الإضافة',
      viewDetails: 'التفاصيل',
      listen: 'استمع',
      save: 'حفظ',
      saved: 'محفوظ',
      illustrativeLabel: 'تصوير استوديو بضوء طبيعي',
      photoPending: 'تصوير استوديو',
      refPackshotNote: 'زجاجة سعة 100 مل معروضة؛ يرجى التحقق من الحجم المختار.',
      inStock: 'متوفر',
      outOfStock: 'غير متوفر حالياً',
    },
    extractionLabels: {
      cold_pressed: 'عصر على البارد',
      unroasted_cold: 'عصر بارد غير محمص',
      toasted_cold: 'عصر بارد محمص',
      steam: 'تقطير بالبخار',
      maceration: 'نقع نباتي في الزيت',
      early_cold: 'استخلاص بارد لقطاف مبكر',
      pending_review: 'المواصفات متاحة عند الطلب',
    },
    product: {
      formulation: 'نوع المنتج',
      inci: 'الاسم العلمي INCI',
      plantPart: 'الجزء النباتي',
      origin: 'المنشأ',
      extraction: 'طريقة الاستخلاص',
      harvest: 'موسم الحصاد',
      shelfLife: 'الصلاحية التقديرية',
      months: 'شهراً',
      certifications: 'التوثيق',
      certPending: 'متاح عند الطلب',
      keyActives: 'المركبات الطبيعية الموجودة',
      selectSize: 'اختر الحجم',
      availability: 'التوفر',
      addToBag: 'إضافة إلى السلة',
      buyNow: 'طلب استفسار شرائي',
      ritualTitle: 'لمحة الاستخدام',
      safetyTitle: 'تنبيه السلامة',
      benefitsTitle: 'ملف المنتج',
      voiceTitle: 'ملخص صوتي',
      voicePlay: 'تشغيل السرد',
      voiceLoading: 'جاري التحضير…',
      voiceStop: 'إيقاف',
      deliveryInfo: 'يُؤكد الشحن والضرائب وموعد التوصيل مع كل طلب استفسار.',
      wholesaleNote: 'تُعالج طلبات الجملة مباشرة من قِبل فريقنا.',
      storyTitle: 'الوصف التفصيلي',
      jsonLdLink: 'بيانات JSON-LD',
    },
    saved: {
      title: 'المنتجات المحفوظة',
      emptyTitle: 'لا توجد عناصر محفوظة بعد.',
      emptyBody: 'استخدم أيقونة القلب لحفظ المنتجات ومقارنتها هنا.',
      viewProduct: 'عرض',
      remove: 'إزالة',
    },
    cooperative: {
      kicker: 'المصادر والحرفية',
      heading: 'مصادر وطرق استخلاص متنوعة من مناطق المغرب.',
      body: 'تفصل مجموعتنا بوضوح بين الزيوت الناقلة المعصورة على البارد، والزيوت الغذائية، ومنقوعات البتلات في زيت الأركان، والزيوت العطرية المقطرة بالبخار، مع بيان المنشأ وطريقة الاستخلاص بكل أمانة.',
      photoDisclosure: 'الحصاد والحرفة النباتية المغربية — سوس ماسة وجبال الأطلس.',
      pillars: [
        { number: '01.', title: 'هوية واضحة للمنتج', text: 'نفصل بوضوح بين الزيوت الناقلة والغذائية والمنقوعات والزيوت العطرية.' },
        { number: '02.', title: 'شفافية في البيانات', text: 'نشارك معلومات المنشأ وبيانات الدفعات مباشرة عند الطلب دون مبالغات.' },
        { number: '03.', title: 'السلامة قبل الجرعات', text: 'يتضمن كل زيت عطري إرشادات واضحة للتخفيف والتجربة على جزء صغير من الجلد.' },
      ],
    },
    atelier: {
      kicker: 'الأتيليه الصوتي',
      heading: 'أدلة صوتية وأجواء مغربية.',
      subtitle: 'استمع إلى تقديمات صوتية دافئة وأجواء مستوحاة من طبيعة المغرب.',
      tabFilm: 'عرض الصور',
      tabMusic: 'أجواء وصوت',
      tabVoice: 'دليل صوتي',
      ambientLabel: 'فجر الأطلس — مشهد صوتي',
      ambientSubtitle: 'أجواء هادئة تعمل مباشرة في المتصفح.',
      ambientTogglePlay: 'تشغيل الأجواء',
      ambientToggleStop: 'إيقاف الأجواء',
      narrationPrompt: 'اختر منتجاً لسماع تقديم صوتي طبيعي.',
      narrationButton: 'تشغيل الصوت',
      narrationGenerating: 'جاري التحضير…',
      musicPromptLabel: 'موسيقى مخصصة (تتطلب مفتاحاً مفعلاً)',
      musicPlaceholder: 'لحن هادئ مستوحى من المغرب…',
      musicButton: 'توليد',
      musicGenerating: 'جاري التأليف…',
      videoPromptLabel: 'فيديو مخصص (يتطلب مفتاحاً مفعلاً)',
      videoPlaceholder: 'قطرة زيت ذهبي فوق حجر جيري…',
      videoButton: 'توليد',
      videoGenerating: 'جاري المعالجة…',
      paidNotice: 'مسارات الذكاء الاصطناعي محمية بحدود استخدام ومهل زمنية على الخادم.',
      playFilm: 'تشغيل',
      pauseFilm: 'إيقاف مؤقت',
      slideLabel: 'الشريحة {n} من {total}',
      musicErrorFallback: 'تعذر توليد الموسيقى حالياً.',
      videoErrorFallback: 'تعذر توليد الفيديو حالياً.',
      transcriptLabel: 'النص',
    },
    advisor: {
      title: 'الدليل النباتي',
      subtitle: 'أسئلة حول التركيبات ومحتويات هذا الدليل فقط.',
      placeholder: 'مثال: أي منتج يُعد منقوعاً وليس زيتاً عطرياً؟',
      send: 'إرسال',
      thinking: 'جاري مراجعة الدليل…',
      starterQuestions: [
        'ما الفرق بين الزيت العطري والزيت الناقل؟',
        'ما الفرق بين الأركان التجميلي والغذائي؟',
        'كيف أجمع بين ماء الورد وزيت الوجه؟',
      ],
      errorFallback: 'الخدمة غير متاحة حالياً، يرجى تصفح الدليل مباشرة.',
      privacyNote: 'تُعالج الأسئلة دون إنشاء حساب مستخدم.',
    },
    faq: {
      kicker: 'الأسئلة والشفافية',
      heading: 'الأسئلة الشائعة.',
      subtitle: 'إجابات واضحة حول زيوتنا وطقوسنا وطريقة الطلب والحفظ.',
      items: [
        { q: 'ماذا تبيع AtlasBotany؟', a: 'تقدّم AtlasBotany زيوتاً نباتية مغربية (ناقلة وغذائية ومنقوعات وعطرية)، ومياهاً زهرية مقطرة بالبخار، ومستلزمات الحمام المغربي (طين الغاسول والصابون البلدي وقفاز الكيسة)، ومجموعات طقوس مختارة، وإكسسوارات طبيعية بسيطة.' },
        { q: 'كيف يتم تأكيد الطلبات؟', a: 'أرسل اختياراتك عبر نموذج الطلب وسيتواصل معك فريقنا لتأكيد التوفر والشحن وطريقة الدفع. لا يتم خصم أي مبلغ من الموقع.' },
        { q: 'ما الفرق بين الأركان التجميلي والغذائي؟', a: 'التجميلي يُعصر من حبات نيئة غير محمصة، أما الغذائي فيُحمص قليلاً قبل العصر.' },
        { q: 'كيف يمكن الحصول على وثائق الدفعات؟', a: 'لا نعرض شارات غير موثقة، ونشارك وثائق المنشأ والدفعات المتاحة عند الطلب عبر contact@atlasbotany.com.' },
        { q: 'كيف يُنصح بحفظ الزيوت؟', a: 'تحفظ مغلقة في مكان بارد ومظلم بعيداً عن الحرارة والضوء.' },
      ],
    },
    bag: {
      title: 'سلة التسوق',
      previewBanner: 'طلب عبر استفسار — لا يتم خصم أي مبلغ على هذا الموقع.',
      emptyTitle: 'سلتك فارغة حالياً.',
      emptyBody: 'تصفح زيوتنا ومياهنا الزهرية ومستلزمات الحمام والمجموعات لإضافة اختياراتك.',
      browseOils: 'استكشاف المجموعة',
      subtotal: 'المجموع الفرعي (EUR)',
      shipping: 'الشحن التقديري',
      freeShipping: 'مجاني (من 120 يورو)',
      freeShippingProgress: 'أضف {amount} للوصول إلى عتبة 120 يورو.',
      freeShippingUnlocked: 'تم بلوغ عتبة الشحن المجاني (120 يورو).',
      total: 'الإجمالي التقديري',
      proceedInquiry: 'مراجعة طلب الاستفسار',
      backToBag: 'رجوع',
      checkoutTitle: 'تفاصيل الاستفسار الشرائي',
      checkoutNotice: 'لا يتم تحصيل الدفع إلكترونياً هنا، وتبقى السلة محفوظة إذا تعذر الإرسال.',
      fullName: 'الاسم الكامل',
      email: 'البريد الإلكتروني',
      phone: 'رقم الهاتف',
      address: 'العنوان',
      city: 'المدينة',
      country: 'الدولة',
      postalCode: 'الرمز البريدي',
      notes: 'ملاحظات (اختياري)',
      submitInquiry: 'إرسال الاستفسار',
      submitting: 'جاري الإرسال…',
      validationError: 'يرجى تعبئة الاسم والبريد الصحيح والهاتف والعنوان والمدينة والدولة.',
      serverUnavailableError: 'خدمة الاستقبال غير متاحة حالياً، لم يُرسل الطلب وبقيت سلتك محفوظة.',
      inquiryConfirmed: 'تم استلام الاستفسار',
      inquiryConfirmedBody: 'تم استلام طلبك بنجاح، وسيتواصل معك فريقنا لتأكيد الشحن والدفع.',
      inquiryRef: 'رقم المرجع',
      continueShopping: 'متابعة التصفح',
    },
    wholesale: {
      title: 'استفسار الجملة',
      subtitle: 'طلبات مباشرة للمنتجعات والمتاجر والعلامات النباتية.',
      company: 'الشركة / العلامة / المنتجع',
      email: 'البريد المهني',
      volume: 'الكمية التقديرية',
      oils: 'المنتجات المطلوبة',
      submit: 'إرسال الطلب',
      submitting: 'جاري الإرسال…',
      validationError: 'يرجى إدخال اسم الشركة وبريد مهني صالح.',
      serverUnavailableError: 'خدمة طلبات الجملة غير متاحة حالياً؛ لم يُرسل الطلب.',
      successTitle: 'تم استلام استفسار الجملة',
      successBody: 'تم تحويل طلبك إلى فريق الجملة بنجاح.',
    },
    policies: {
      contact: { title: 'التواصل', updated: 'AtlasBotany', body: ['للاستفسارات العامة وطلبات الجملة: contact@atlasbotany.com.', 'تواصل معنا لبيانات الدفعات أو نصائح الاستخدام أو عروض الأسعار.'] },
      privacy: { title: 'سياسة الخصوصية', updated: 'AtlasBotany', body: ['تُحفظ السلة والمفضلة واللغة محلياً في المتصفح.', 'تُستخدم الأسئلة المرسلة للدليل أو الصوت فقط لتقديم الإجابة المطلوبة.'] },
      shipping: { title: 'الشحن', updated: 'AtlasBotany', body: ['التقدير الأساسي: 9.50 يورو دون 120 يورو ومجاني من 120 يورو فأكثر. تُؤكد التكلفة والمدة مع كل طلب.'] },
      returns: { title: 'الاسترجاع', updated: 'AtlasBotany', body: ['حفاظاً على السلامة، يمكن طلب إرجاع العبوات غير المفتوحة والمختومة خلال 14 يوماً من الاستلام.'] },
      terms: { title: 'شروط البيع', updated: 'AtlasBotany', body: ['يُعد إرسال الاختيارات طلباً مبدئياً يُؤكد كتابياً قبل تحصيل أي مبلغ.'] },
    },
    footer: {
      tagline: 'زيوت نباتية ومياه زهرية ومستلزمات حمام ومجموعات طقوس مغربية في زجاج شفاف.',
      colExplore: 'المجموعة',
      colPolicies: 'السياسات',
      colAiGeo: 'البيانات المنظمة',
      colContact: 'التواصل والجملة',
      wholesaleLink: 'استفسار الجملة',
      aiDirectoryTitle: 'دليل البيانات المنظمة والذكاء الاصطناعي',
      aiDirectoryHint: 'افتح أو انسخ الروابط المولدة من هذا الدليل.',
      jsonLdHeading: 'Schema.org JSON-LD @graph النشط',
      copyJsonLd: 'نسخ JSON-LD',
      rights: '© 2026 AtlasBotany. جميع الحقوق محفوظة.',
      location: 'المغرب',
    },
  },
};
