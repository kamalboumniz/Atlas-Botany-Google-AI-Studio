import type { Currency, FormulationType, Language, OilCategory, PolicyId } from '../types.ts';

export const LANGUAGES: { code: Language; label: string; native: string; dir: 'ltr' | 'rtl'; bcp47: string }[] = [
  { code: 'en', label: 'EN', native: 'English', dir: 'ltr', bcp47: 'en-US' },
  { code: 'fr', label: 'FR', native: 'Français', dir: 'ltr', bcp47: 'fr-FR' },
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
    seoTitle: 'AtlasBotany – Good by nature. Beautiful by ritual.',
    seoDescription: 'Botanical oils, floral waters, hammam rituals, gift sets, and natural accessories from Morocco — simple, honest and close to nature.',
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
      kicker: 'AtlasBotany · Moroccan Botanical Catalog Preview',
      title: 'Good by nature. Beautiful by ritual.',
      subtitle: 'Botanical oils, floral waters and hammam rituals from Morocco — simple, honest and close to nature.',
      primaryCta: 'Explore the collection',
      secondaryCta: 'Origins & process',
      listenStory: 'Listen to overview',
      stopAudio: 'Stop audio',
      imageCaption: 'Reference campaign composition · Individual batch photography pending verification',
      imageAlt: 'Illustrative campaign composition of AtlasBotany glass dropper bottles against a Moroccan mountain backdrop',
    },
    stats: {
      oilsLabel: 'Catalog Size',
      oilsValue: '24 Botanical SKUs',
      formulationsLabel: 'Product Types',
      formulationsValue: 'Carriers · Macerates · Essentials',
      docsLabel: 'Documentation',
      docsValue: 'COAs & Claims Under Review',
      languagesLabel: 'Storefront Languages',
      languagesValue: '6 Languages · RTL Arabic',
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
      illustrativeLabel: 'Illustrative preview — batch photo pending',
      photoPending: 'Batch photo pending',
      refPackshotNote: 'Reference 100 mL packshot; confirm selected size before ordering.',
      inStock: 'Catalog status: Available (preview)',
      outOfStock: 'Currently unavailable',
    },
    extractionLabels: {
      cold_pressed: 'Cold-pressed (confirm batch spec)',
      unroasted_cold: 'Unroasted cold-pressed',
      toasted_cold: 'Toasted cold-pressed',
      steam: 'Steam-distilled',
      maceration: 'Botanical maceration in oil',
      early_cold: 'Early-harvest cold extraction',
      pending_review: 'Pending supplier confirmation',
    },
    product: {
      formulation: 'Product type',
      inci: 'INCI / Botanical name',
      plantPart: 'Plant part',
      origin: 'Listed region',
      extraction: 'Extraction method',
      harvest: 'Harvest window',
      shelfLife: 'Estimated shelf life',
      months: 'months',
      certifications: 'Verification status',
      certPending: 'Certificates & COAs pending owner upload',
      keyActives: 'Documented constituents (reference)',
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
      deliveryInfo: 'Shipping, taxes, and payment options are confirmed prior to launch.',
      wholesaleNote: 'Bulk inquiries are handled separately pending verified export terms.',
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
      kicker: 'Origins & documentation',
      heading: 'Sourced across distinct Moroccan regions and extraction methods.',
      body: 'This catalog brings together cold-pressed seed and nut oils, culinary pressings, petal-infused argan macerates, and steam-distilled essential oils. Exact cooperative records, organic certificates, and batch analyses should be attached here before commercial launch.',
      photoDisclosure: 'Note: Illustrative editorial image. Replace with verified cooperative photography and participant consent prior to publication.',
      pillars: [
        { number: '01.', title: 'Clear product identity', text: 'Carrier oils, culinary oils, petal macerates, blends, and essential oils are kept distinct so shoppers know exactly what is inside each bottle.' },
        { number: '02.', title: 'Batch-level verification', text: 'Organic claims, geographic indications, and producer counts are withheld from verified markup until supported by current supplier records.' },
        { number: '03.', title: 'Safety before dosing', text: 'Essential oil dilution and topical instructions await qualified cosmetic and aromatherapy sign-off for each SKU.' },
      ],
    },
    atelier: {
      kicker: 'Optional media tools',
      heading: 'Audio guides and creative previews.',
      subtitle: 'Optional sensory tools kept separate from the shopping flow. The catalog remains fully usable without AI credentials.',
      tabFilm: 'Visual slideshow',
      tabMusic: 'Soundscape & audio',
      tabVoice: 'Voice overview',
      ambientLabel: 'High Atlas dawn — live browser soundscape',
      ambientSubtitle: 'Generated locally using Web Audio with zero external downloads.',
      ambientTogglePlay: 'Play soundscape',
      ambientToggleStop: 'Stop soundscape',
      narrationPrompt: 'Select an item to request a synthesized spoken overview.',
      narrationButton: 'Generate narration',
      narrationGenerating: 'Synthesizing audio…',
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
        'Which products need batch verification before buying?',
      ],
      errorFallback: 'The guide service is currently unavailable. Please browse the catalog directly.',
      privacyNote: 'Questions are processed by our server AI endpoint without saving account profiles.',
    },
    faq: {
      kicker: 'Questions & transparency',
      heading: 'Frequently asked questions.',
      subtitle: 'Honest, current answers reflecting what is confirmed and what awaits owner documentation.',
      items: [
        { q: 'What does AtlasBotany sell?', a: 'AtlasBotany offers Moroccan botanical oils (carrier, culinary, macerates, and essential oils), steam-distilled floral waters, hammam essentials (rhassoul clay, beldi black soap, and kessa glove), curated ritual sets, and simple natural accessories such as an Atlas cedar comb, refillable amber dropper bottle, and bath rosebuds.' },
        { q: 'Are payments or live orders active on this preview?', a: 'No. This preview uses a server-backed order-inquiry endpoint and does not charge cards or confirm shipments. Confirmation appears only after a real backend receiver accepts the inquiry.' },
        { q: 'What is the difference between cosmetic and toasted culinary argan oil?', a: 'Cosmetic argan oil is pressed from raw, unroasted kernels with a mild scent and lighter hue. Culinary argan oil is lightly roasted before pressing for a deeper color and toasted flavor.' },
        { q: 'Are certifications like ECOCERT, USDA, or ONSSA verified here?', a: 'Not yet in this repository. Certificate numbers and laboratory COAs/GC-MS files must be provided and confirmed by the owner before claiming them publicly.' },
        { q: 'How should products be stored?', a: 'Keep bottles tightly sealed in a cool, dark place away from heat and direct sunlight. Shelf life varies by SKU and batch analysis.' },
      ],
    },
    bag: {
      title: 'Your bag',
      previewBanner: 'Preview mode — no payment is collected here. Submit an inquiry only when a backend receiver is connected.',
      emptyTitle: 'Your bag is empty.',
      emptyBody: 'Browse our oils, floral waters, hammam essentials, and ritual sets to build a selection.',
      browseOils: 'Explore collection',
      subtotal: 'Subtotal (EUR)',
      shipping: 'Estimated shipping',
      freeShipping: 'Free (€120+ threshold)',
      freeShippingProgress: 'Add {amount} more to reach the €120 free-shipping threshold.',
      freeShippingUnlocked: '€120 free-shipping threshold met (estimate pending destination check).',
      total: 'Estimated total',
      proceedInquiry: 'Review order inquiry',
      backToBag: 'Back to bag',
      checkoutTitle: 'Order inquiry details',
      checkoutNotice: 'No card, COD, or wire payment is processed in this preview. Your bag is preserved if submission fails.',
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
      serverUnavailableError: 'No live order receiver is configured yet, so your inquiry was not sent and your bag has been preserved.',
      inquiryConfirmed: 'Order inquiry received',
      inquiryConfirmedBody: 'Your inquiry has been accepted by the configured backend receiver. No payment has been charged.',
      inquiryRef: 'Inquiry reference',
      continueShopping: 'Continue browsing',
    },
    wholesale: {
      title: 'Wholesale inquiry',
      subtitle: 'Server-backed B2B request form. Confirmation is shown only once the backend receiver accepts your submission.',
      company: 'Company / spa / brand',
      email: 'Business email',
      volume: 'Estimated volume',
      oils: 'Items of interest',
      submit: 'Send wholesale inquiry',
      submitting: 'Sending…',
      validationError: 'Please enter your company name and a valid business email.',
      serverUnavailableError: 'No live wholesale inbox or CRM webhook is configured yet. Your request was not sent.',
      successTitle: 'Wholesale inquiry received',
      successBody: 'Your submission was accepted by the configured receiver.',
    },
    policies: {
      contact: {
        title: 'Contact details (Pending verification)',
        updated: 'Draft preview',
        body: [
          'Placeholder contact channel: contact@atlasbotany.com — owner verification required before publication.',
          'Physical cooperative street address, legal registration number, and customer-support hours must be supplied by the business owner.',
        ],
      },
      privacy: {
        title: 'Privacy policy (Draft)',
        updated: 'Draft preview',
        body: [
          'Bag selections, saved items, language, and currency preferences are stored locally in your browser.',
          'When you use the optional AI guide or voice overview, your text input is sent to the server endpoint for processing. Full GDPR / CNDP legal review is required before launch.',
        ],
      },
      shipping: {
        title: 'Shipping policy (Draft)',
        updated: 'Draft preview',
        body: [
          'Preview calculation applies a €9.50 flat estimate below €120 and €0 at or above €120. Supported destination countries, customs duties, and carrier transit times require owner confirmation.',
        ],
      },
      returns: {
        title: 'Returns & refunds (Draft)',
        updated: 'Draft preview',
        body: [
          'Return eligibility windows, hygiene seals for cosmetic/culinary bottles, and return shipping responsibility must be legally approved prior to taking live orders.',
        ],
      },
      terms: {
        title: 'Terms of sale (Draft)',
        updated: 'Draft preview',
        body: [
          'This preview storefront does not form a binding contract of sale. Final pricing, taxes, currencies charged, and warranty language must be published before accepting payments.',
        ],
      },
    },
    footer: {
      tagline: 'Preview catalog of Moroccan botanical oils, macerates, and essential oils pending full supplier verification.',
      colExplore: 'Collection',
      colPolicies: 'Policies (Drafts)',
      colAiGeo: 'Machine-Readable Index',
      colContact: 'Contact & B2B',
      wholesaleLink: 'Wholesale inquiry',
      aiDirectoryTitle: 'Structured data & AI discovery directory',
      aiDirectoryHint: 'Open or copy machine-readable endpoints derived from this catalog.',
      jsonLdHeading: 'Active Schema.org JSON-LD @graph',
      copyJsonLd: 'Copy JSON-LD',
      rights: '© 2026 AtlasBotany. Preview edition.',
      location: 'Morocco · Address verification pending',
    },
  },

  fr: {
    seoTitle: 'AtlasBotany – Bon par nature. Beau par rituel.',
    seoDescription: 'Huiles botaniques, eaux florales, soins hammam, coffrets et accessoires naturels du Maroc — simples, sincères et proches de la nature.',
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
      kicker: 'AtlasBotany · Aperçu du catalogue botanique marocain',
      title: 'Bon par nature. Beau par rituel.',
      subtitle: 'Huiles botaniques, eaux florales et rituels hammam du Maroc — simples, sincères et proches de la nature.',
      primaryCta: 'Découvrir la collection',
      secondaryCta: 'Origines et procédé',
      listenStory: 'Écouter la présentation',
      stopAudio: 'Arrêter l’audio',
      imageCaption: 'Visuel de campagne de référence · Photographies de lots en attente de validation',
      imageAlt: 'Composition illustrative de flacons compte-gouttes AtlasBotany sur fond de montagnes marocaines',
    },
    stats: {
      oilsLabel: 'Catalogue',
      oilsValue: '24 références botaniques',
      formulationsLabel: 'Types de produits',
      formulationsValue: 'Végétales · Macérats · Essentielles',
      docsLabel: 'Documentation',
      docsValue: 'COA et allégations en révision',
      languagesLabel: 'Langues',
      languagesValue: '6 langues · Arabe RTL',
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
      illustrativeLabel: 'Aperçu illustratif — photo du lot en attente',
      photoPending: 'Photo du lot en attente',
      refPackshotNote: 'Visuel de référence 100 mL ; vérifiez la contenance sélectionnée.',
      inStock: 'Statut : disponible (aperçu)',
      outOfStock: 'Actuellement indisponible',
    },
    extractionLabels: {
      cold_pressed: 'Pression à froid (à confirmer par lot)',
      unroasted_cold: 'Pression à froid non torréfiée',
      toasted_cold: 'Pression à froid torréfiée',
      steam: 'Distillation à la vapeur',
      maceration: 'Macération botanique dans l’huile',
      early_cold: 'Extraction à froid récolte précoce',
      pending_review: 'En attente de confirmation fournisseur',
    },
    product: {
      formulation: 'Type de produit',
      inci: 'Nom INCI / botanique',
      plantPart: 'Partie utilisée',
      origin: 'Région indiquée',
      extraction: 'Méthode d’extraction',
      harvest: 'Période de récolte',
      shelfLife: 'Conservation estimée',
      months: 'mois',
      certifications: 'Statut de vérification',
      certPending: 'Certificats et COA en attente de dépôt',
      keyActives: 'Constituants documentés (référence)',
      selectSize: 'Choisir la contenance',
      availability: 'Disponibilité',
      addToBag: 'Ajouter au panier',
      buyNow: 'Demander un devis',
      ritualTitle: 'Aperçu d’utilisation',
      safetyTitle: 'Avis de sécurité',
      benefitsTitle: 'Profil du produit',
      voiceTitle: 'Présentation audio',
      voicePlay: 'Lancer la narration',
      voiceLoading: 'Génération audio…',
      voiceStop: 'Arrêter',
      deliveryInfo: 'Livraison, taxes et paiement seront confirmés avant l’ouverture commerciale.',
      wholesaleNote: 'Les demandes de gros sont traitées séparément après validation export.',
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
      kicker: 'Origines et documentation',
      heading: 'Des références issues de plusieurs régions et procédés marocains.',
      body: 'Ce catalogue rassemble huiles pressées à froid, huiles alimentaires, macérats de pétales dans l’argan et huiles essentielles distillées à la vapeur. Les attestations et analyses de lots devront être jointes avant mise en vente.',
      photoDisclosure: 'Note : image éditoriale illustrative. À remplacer par des photos vérifiées de la coopérative avec autorisation.',
      pillars: [
        { number: '01.', title: 'Identité produit claire', text: 'Huiles végétales, alimentaires, macérats, mélanges et huiles essentielles sont clairement distingués.' },
        { number: '02.', title: 'Vérification par lot', text: 'Les labels bio et chiffres de production sont retirés des données vérifiées jusqu’à fourniture des justificatifs.' },
        { number: '03.', title: 'Sécurité avant dosage', text: 'Les dilutions d’huiles essentielles attendent une validation cosmétique et aromathérapeutique qualifiée.' },
      ],
    },
    atelier: {
      kicker: 'Outils multimédias optionnels',
      heading: 'Guides audio et aperçus créatifs.',
      subtitle: 'Outils sensoriels facultatifs séparés du parcours d’achat. Le catalogue reste utilisable sans clé IA.',
      tabFilm: 'Diaporama',
      tabMusic: 'Ambiance & audio',
      tabVoice: 'Guide vocal',
      ambientLabel: 'Aube de l’Atlas — ambiance locale',
      ambientSubtitle: 'Synthétisée dans votre navigateur via Web Audio.',
      ambientTogglePlay: 'Lire l’ambiance',
      ambientToggleStop: 'Arrêter l’ambiance',
      narrationPrompt: 'Sélectionnez un produit pour écouter une synthèse vocale.',
      narrationButton: 'Générer la narration',
      narrationGenerating: 'Synthèse en cours…',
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
        'Quelles photos de lots restent à vérifier ?',
      ],
      errorFallback: 'Service indisponible actuellement. Consultez le catalogue directement.',
      privacyNote: 'Les questions sont traitées par le serveur sans création de profil utilisateur.',
    },
    faq: {
      kicker: 'Questions et transparence',
      heading: 'Questions fréquentes.',
      subtitle: 'Réponses transparentes distinguant ce qui est confirmé et ce qui attend validation.',
      items: [
        { q: 'Que propose AtlasBotany ?', a: 'AtlasBotany réunit des huiles botaniques du Maroc (végétales, culinaires, macérats et essentielles), des eaux florales distillées, des soins hammam (rhassoul, savon noir beldi, gant kessa), des coffrets rituels et des accessoires naturels.' },
        { q: 'Les paiements sont-ils actifs sur cet aperçu ?', a: 'Non. Cet aperçu utilise une demande de commande côté serveur sans débit ni confirmation d’expédition simulée.' },
        { q: 'Quelle différence entre argan cosmétique et culinaire ?', a: 'L’argan cosmétique est pressé à partir d’amandons crus (teinte claire, odeur douce). L’argan alimentaire est légèrement torréfié pour un goût prononcé.' },
        { q: 'Les certificats ECOCERT, USDA ou ONSSA sont-ils vérifiés ici ?', a: 'Pas encore dans ce dépôt. Les certificats et analyses COA/GC-MS devront être validés avant affichage public.' },
        { q: 'Comment conserver ces huiles ?', a: 'Conservez-les fermées, au frais et à l’abri de la lumière. La durée exacte dépend du lot.' },
      ],
    },
    bag: {
      title: 'Votre panier',
      previewBanner: 'Mode aperçu — aucun paiement n’est encaissé ici.',
      emptyTitle: 'Votre panier est vide.',
      emptyBody: 'Explorez nos huiles, eaux florales, soins hammam et coffrets pour composer votre sélection.',
      browseOils: 'Explorer le catalogue',
      subtotal: 'Sous-total (EUR)',
      shipping: 'Livraison estimée',
      freeShipping: 'Offerte (dès 120 €)',
      freeShippingProgress: 'Ajoutez {amount} pour atteindre le seuil indicatif de 120 €.',
      freeShippingUnlocked: 'Seuil indicatif de 120 € atteint (à confirmer selon destination).',
      total: 'Total estimé',
      proceedInquiry: 'Vérifier la demande',
      backToBag: 'Retour au panier',
      checkoutTitle: 'Demande de commande',
      checkoutNotice: 'Aucun paiement carte, contre-remboursement ou virement n’est effectué. Votre panier est conservé en cas d’échec.',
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
      serverUnavailableError: 'Aucun serveur de réception de commandes n’est configuré : la demande n’a pas été envoyée et votre panier est intact.',
      inquiryConfirmed: 'Demande de commande reçue',
      inquiryConfirmedBody: 'Votre demande a été acceptée par le destinataire configuré. Aucun paiement n’a été prélevé.',
      inquiryRef: 'Référence',
      continueShopping: 'Continuer',
    },
    wholesale: {
      title: 'Demande grossiste',
      subtitle: 'Formulaire serveur. La confirmation n’apparaît qu’après acceptation réelle par le destinataire.',
      company: 'Entreprise / spa / marque',
      email: 'E-mail professionnel',
      volume: 'Volume estimé',
      oils: 'Produits souhaités',
      submit: 'Envoyer la demande',
      submitting: 'Envoi…',
      validationError: 'Veuillez saisir le nom de la société et un e-mail professionnel valide.',
      serverUnavailableError: 'Aucune boîte pro ni webhook CRM n’est configuré : votre demande n’a pas été envoyée.',
      successTitle: 'Demande reçue',
      successBody: 'Votre demande a bien été transmise au destinataire configuré.',
    },
    policies: {
      contact: { title: 'Contact (en attente)', updated: 'Brouillon', body: ['E-mail provisoire : contact@atlasbotany.com — à vérifier.', 'Adresse légale, immatriculation et horaires à fournir par le propriétaire.'] },
      privacy: { title: 'Confidentialité (brouillon)', updated: 'Brouillon', body: ['Le panier, les favoris et la langue sont stockés localement dans le navigateur.', 'Validation juridique RGPD/CNDP requise avant mise en ligne.'] },
      shipping: { title: 'Livraison (brouillon)', updated: 'Brouillon', body: ['Estimation indicative : 9,50 € sous 120 €, offert dès 120 €. Zones livrées et douanes à confirmer.'] },
      returns: { title: 'Retours (brouillon)', updated: 'Brouillon', body: ['Conditions de retour et scellés d’hygiène à valider juridiquement.'] },
      terms: { title: 'Conditions générales (brouillon)', updated: 'Brouillon', body: ['Cet aperçu ne constitue pas une offre ferme de vente.'] },
    },
    footer: {
      tagline: 'Catalogue d’aperçu d’huiles végétales, macérats et huiles essentielles du Maroc en attente de validation fournisseur.',
      colExplore: 'Collection',
      colPolicies: 'Mentions (brouillons)',
      colAiGeo: 'Données structurées',
      colContact: 'Contact & B2B',
      wholesaleLink: 'Demande grossiste',
      aiDirectoryTitle: 'Annuaire de données structurées & IA',
      aiDirectoryHint: 'Ouvrir ou copier les flux générés depuis ce catalogue.',
      jsonLdHeading: 'Schema.org JSON-LD @graph actif',
      copyJsonLd: 'Copier le JSON-LD',
      rights: '© 2026 AtlasBotany. Édition d’aperçu.',
      location: 'Maroc · Adresse à confirmer',
    },
  },

  de: {
    seoTitle: 'AtlasBotany – Gut von Natur aus. Schön im Ritual.',
    seoDescription: 'Botanische Öle, Blütenwasser, Hammam-Rituale, Sets und natürliche Accessoires aus Marokko – schlicht, ehrlich und naturnah.',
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
      kicker: 'AtlasBotany · Vorschau des marokkanischen Katalogs',
      title: 'Gut von Natur aus. Schön im Ritual.',
      subtitle: 'Botanische Öle, Blütenwasser und Hammam-Rituale aus Marokko – schlicht, ehrlich und naturnah.',
      primaryCta: 'Kollektion entdecken',
      secondaryCta: 'Herkunft & Verfahren',
      listenStory: 'Überblick anhören',
      stopAudio: 'Audio stoppen',
      imageCaption: 'Referenz-Kampagnenbild · Chargenfotos stehen noch zur Freigabe aus',
      imageAlt: 'Illustrative Darstellung von AtlasBotany-Glasflaschen vor marokkanischer Berglandschaft',
    },
    stats: {
      oilsLabel: 'Katalog',
      oilsValue: '24 botanische Produkte',
      formulationsLabel: 'Produktarten',
      formulationsValue: 'Träger · Mazerate · Ätherisch',
      docsLabel: 'Nachweise',
      docsValue: 'COA & Angaben in Prüfung',
      languagesLabel: 'Sprachen',
      languagesValue: '6 Sprachen · Arabisch RTL',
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
      illustrativeLabel: 'Illustrative Vorschau — Chargenfoto ausstehend',
      photoPending: 'Chargenfoto ausstehend',
      refPackshotNote: 'Referenzfoto 100 mL; gewählte Größe vor Bestellung prüfen.',
      inStock: 'Katalogstatus: Verfügbar (Vorschau)',
      outOfStock: 'Derzeit nicht verfügbar',
    },
    extractionLabels: {
      cold_pressed: 'Kaltgepresst (Charge prüfen)',
      unroasted_cold: 'Ungeröstet kaltgepresst',
      toasted_cold: 'Geröstet kaltgepresst',
      steam: 'Wasserdampfdestillation',
      maceration: 'Botanische Mazeration in Öl',
      early_cold: 'Kaltextraktion Frühernte',
      pending_review: 'Lieferantenbestätigung ausstehend',
    },
    product: {
      formulation: 'Produktart',
      inci: 'INCI / Botanischer Name',
      plantPart: 'Pflanzenteil',
      origin: 'Angegebene Region',
      extraction: 'Gewinnung',
      harvest: 'Erntezeitraum',
      shelfLife: 'Geschätzte Haltbarkeit',
      months: 'Monate',
      certifications: 'Prüfstatus',
      certPending: 'Zertifikate & COA noch nicht hinterlegt',
      keyActives: 'Dokumentierte Inhaltsstoffe (Referenz)',
      selectSize: 'Größe wählen',
      availability: 'Verfügbarkeit',
      addToBag: 'In den Warenkorb',
      buyNow: 'Bestellanfrage senden',
      ritualTitle: 'Anwendungshinweis',
      safetyTitle: 'Sicherheitshinweis',
      benefitsTitle: 'Produktprofil',
      voiceTitle: 'Audio-Überblick',
      voicePlay: 'Vorlesen',
      voiceLoading: 'Audio wird erstellt…',
      voiceStop: 'Stopp',
      deliveryInfo: 'Versand, Steuern und Zahlungsarten werden vor Livegang bestätigt.',
      wholesaleNote: 'Anfragen für Handel und Abfüllung erfolgen separat.',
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
      kicker: 'Herkunft & Nachweise',
      heading: 'Aus verschiedenen Regionen und Herstellungsverfahren Marokkos.',
      body: 'Dieser Katalog trennt kaltgepresste Samen- und Nussöle, Speiseöle, Blütenmazerate in Arganöl und wasserdampfdestillierte ätherische Öle. Zertifikate und Laboranalysen sind vor dem Start zu hinterlegen.',
      photoDisclosure: 'Hinweis: Illustratives Redaktionsbild. Vor Veröffentlichung durch geprüfte Fotos mit Einwilligung ersetzen.',
      pillars: [
        { number: '01.', title: 'Klare Produktidentität', text: 'Trägeröle, Speiseöle, Mazerate, Mischungen und ätherische Öle werden eindeutig getrennt.' },
        { number: '02.', title: 'Prüfung auf Chargenebene', text: 'Bio-Angaben und Erzeugerzahlen bleiben bis zum Vorliegen von Belegen ausgeklammert.' },
        { number: '03.', title: 'Sicherheit vor Dosierung', text: 'Verdünnungsangaben für ätherische Öle bedürfen qualifizierter Sicherheitsfreigabe.' },
      ],
    },
    atelier: {
      kicker: 'Optionale Medienfunktionen',
      heading: 'Audioguides und kreative Vorschauen.',
      subtitle: 'Getrennt vom Einkaufsbereich. Der Katalog funktioniert vollständig ohne KI-Schlüssel.',
      tabFilm: 'Diashow',
      tabMusic: 'Klang & Audio',
      tabVoice: 'Sprachüberblick',
      ambientLabel: 'Morgen im Atlas — Browser-Klanglandschaft',
      ambientSubtitle: 'Lokal per Web Audio ohne externe Dateien erzeugt.',
      ambientTogglePlay: 'Klang starten',
      ambientToggleStop: 'Klang stoppen',
      narrationPrompt: 'Wählen Sie ein Produkt für eine synthetisierte Sprachübersicht.',
      narrationButton: 'Audio erzeugen',
      narrationGenerating: 'Wird erzeugt…',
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
        'Welche Angaben stehen noch zur Prüfung aus?',
      ],
      errorFallback: 'Der Guide ist aktuell nicht erreichbar.',
      privacyNote: 'Anfragen werden ohne Kundenkonto serverseitig verarbeitet.',
    },
    faq: {
      kicker: 'Fragen & Transparenz',
      heading: 'Häufig gestellte Fragen.',
      subtitle: 'Transparente Hinweise zu bestätigten und noch offenen Angaben.',
      items: [
        { q: 'Was bietet AtlasBotany an?', a: 'AtlasBotany führt marokkanische Pflanzenöle (Träger-, Speise-, Mazerat- und ätherische Öle), dampfdestillierte Blütenwasser, Hammam-Pflege (Rhassoul, Beldi-Seife, Kessa-Handschuh), abgestimmte Ritual-Sets sowie schlichte Natur-Accessoires.' },
        { q: 'Sind Zahlungen in dieser Vorschau aktiv?', a: 'Nein. Es erfolgt keine Abbuchung; Bestellungen können erst mit aktivem Backend verarbeitet werden.' },
        { q: 'Unterschied kosmetisches und kulinarisches Arganöl?', a: 'Kosmetisches Öl wird aus ungerösteten Kernen gepresst; Speiseöl wird vorher leicht geröstet.' },
        { q: 'Sind ECOCERT-, USDA- oder ONSSA-Zertifikate hier bestätigt?', a: 'Noch nicht. Dokumente müssen vor öffentlicher Ausweisung hinterlegt werden.' },
        { q: 'Wie sollten Öle gelagert werden?', a: 'Kühl, dunkel und fest verschlossen lagern. Die Haltbarkeit hängt von der jeweiligen Charge ab.' },
      ],
    },
    bag: {
      title: 'Ihr Warenkorb',
      previewBanner: 'Vorschaumodus — es erfolgt keine Zahlung.',
      emptyTitle: 'Ihr Warenkorb ist leer.',
      emptyBody: 'Entdecken Sie unsere Öle, Blütenwasser, Hammam-Pflege und Ritual-Sets.',
      browseOils: 'Kollektion ansehen',
      subtotal: 'Zwischensumme (EUR)',
      shipping: 'Geschätzter Versand',
      freeShipping: 'Frei (ab 120 €)',
      freeShippingProgress: 'Noch {amount} bis zum Richtwert von 120 €.',
      freeShippingUnlocked: 'Richtwert von 120 € erreicht (Zielort wird geprüft).',
      total: 'Geschätzte Summe',
      proceedInquiry: 'Anfrage prüfen',
      backToBag: 'Zurück',
      checkoutTitle: 'Bestellanfrage',
      checkoutNotice: 'Es werden keine Kartenzahlungen oder Nachnahmen abgewickelt. Ihr Warenkorb bleibt bei Fehlern erhalten.',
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
      serverUnavailableError: 'Kein aktiver Empfangsserver konfiguriert — Anfrage wurde nicht gesendet, Warenkorb bleibt erhalten.',
      inquiryConfirmed: 'Bestellanfrage eingegangen',
      inquiryConfirmedBody: 'Ihre Anfrage wurde vom konfigurierten Backend angenommen. Es wurde keine Zahlung eingezogen.',
      inquiryRef: 'Referenz',
      continueShopping: 'Weiter stöbern',
    },
    wholesale: {
      title: 'Großhandelsanfrage',
      subtitle: 'Servergestütztes Formular. Bestätigung erfolgt erst nach echter Annahme.',
      company: 'Firma / Spa / Marke',
      email: 'Geschäftliche E-Mail',
      volume: 'Geschätzte Menge',
      oils: 'Gewünschte Artikel',
      submit: 'Anfrage senden',
      submitting: 'Wird gesendet…',
      validationError: 'Bitte Firma und gültige geschäftliche E-Mail angeben.',
      serverUnavailableError: 'Kein aktives Großhandels-Backend konfiguriert — Anfrage wurde nicht gesendet.',
      successTitle: 'Anfrage erhalten',
      successBody: 'Ihre Anfrage wurde erfolgreich angenommen.',
    },
    policies: {
      contact: { title: 'Kontakt (ausstehend)', updated: 'Entwurf', body: ['Platzhalter: contact@atlasbotany.com — vor Start bestätigen.', 'Anschrift und Registernummer müssen noch ergänzt werden.'] },
      privacy: { title: 'Datenschutz (Entwurf)', updated: 'Entwurf', body: ['Warenkorb, Favoriten und Sprache werden lokal im Browser gespeichert.', 'Rechtliche Prüfung (DSGVO) vor Livegang erforderlich.'] },
      shipping: { title: 'Versand (Entwurf)', updated: 'Entwurf', body: ['Vorschauschätzung: 9,50 € unter 120 €, frei ab 120 €. Lieferländer und Zölle in Prüfung.'] },
      returns: { title: 'Widerruf & Rückgabe (Entwurf)', updated: 'Entwurf', body: ['Rückgabefristen und Hygienesiegel vor Start rechtlich klären.'] },
      terms: { title: 'AGB (Entwurf)', updated: 'Entwurf', body: ['Diese Vorschau stellt kein verbindliches Kaufangebot dar.'] },
    },
    footer: {
      tagline: 'Vorschaukatalog für marokkanische Pflanzenöle, Mazerate und ätherische Öle.',
      colExplore: 'Kollektion',
      colPolicies: 'Rechtliches (Entwürfe)',
      colAiGeo: 'Strukturierte Daten',
      colContact: 'Kontakt & B2B',
      wholesaleLink: 'Großhandelsanfrage',
      aiDirectoryTitle: 'Verzeichnis für strukturierte Daten & KI',
      aiDirectoryHint: 'Maschinenlesbare Endpunkte öffnen oder kopieren.',
      jsonLdHeading: 'Aktives Schema.org JSON-LD @graph',
      copyJsonLd: 'JSON-LD kopieren',
      rights: '© 2026 AtlasBotany. Vorschauversion.',
      location: 'Marokko · Adresse ausstehend',
    },
  },

  es: {
    seoTitle: 'AtlasBotany – Bueno por naturaleza. Bello en el ritual.',
    seoDescription: 'Aceites botánicos, aguas florales, rituales de hammam, sets y accesorios naturales de Marruecos — simples, honestos y cercanos a la naturaleza.',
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
      kicker: 'AtlasBotany · Vista previa del catálogo botánico marroquí',
      title: 'Bueno por naturaleza. Bello en el ritual.',
      subtitle: 'Aceites botánicos, aguas florales y rituales de hammam de Marruecos — simples, honestos y cercanos a la naturaleza.',
      primaryCta: 'Explorar la colección',
      secondaryCta: 'Nuestra historia',
      listenStory: 'Escuchar resumen',
      stopAudio: 'Detener audio',
      imageCaption: 'Composición de referencia · Fotografías de lote pendientes de verificación',
      imageAlt: 'Composición ilustrativa de frascos AtlasBotany frente a montañas de Marruecos',
    },
    stats: {
      oilsLabel: 'Catálogo',
      oilsValue: '24 referencias botánicas',
      formulationsLabel: 'Tipos de producto',
      formulationsValue: 'Portadores · Macerados · Esenciales',
      docsLabel: 'Documentación',
      docsValue: 'COA y alegaciones en revisión',
      languagesLabel: 'Idiomas',
      languagesValue: '6 idiomas · Árabe RTL',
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
      illustrativeLabel: 'Vista previa ilustrativa — foto de lote pendiente',
      photoPending: 'Foto de lote pendiente',
      refPackshotNote: 'Imagen de referencia 100 mL; verifica el tamaño elegido.',
      inStock: 'Estado: disponible (vista previa)',
      outOfStock: 'No disponible',
    },
    extractionLabels: {
      cold_pressed: 'Prensado en frío (confirmar lote)',
      unroasted_cold: 'Prensado en frío sin tostar',
      toasted_cold: 'Prensado en frío tostado',
      steam: 'Destilación al vapor',
      maceration: 'Maceración botánica en aceite',
      early_cold: 'Extracción en frío temprana',
      pending_review: 'Pendiente de confirmación',
    },
    product: {
      formulation: 'Tipo de producto',
      inci: 'Nombre INCI / botánico',
      plantPart: 'Parte vegetal',
      origin: 'Región indicada',
      extraction: 'Extracción',
      harvest: 'Ventana de cosecha',
      shelfLife: 'Conservación estimada',
      months: 'meses',
      certifications: 'Estado de verificación',
      certPending: 'Certificados y COA pendientes de carga',
      keyActives: 'Compuestos documentados (referencia)',
      selectSize: 'Seleccionar tamaño',
      availability: 'Disponibilidad',
      addToBag: 'Añadir a la bolsa',
      buyNow: 'Solicitar pedido',
      ritualTitle: 'Resumen de uso',
      safetyTitle: 'Aviso de seguridad',
      benefitsTitle: 'Perfil del producto',
      voiceTitle: 'Resumen de audio',
      voicePlay: 'Reproducir',
      voiceLoading: 'Generando audio…',
      voiceStop: 'Detener',
      deliveryInfo: 'Envío, impuestos y pago se confirmarán antes del lanzamiento.',
      wholesaleNote: 'Consultas mayoristas gestionadas por separado.',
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
      kicker: 'Orígenes y documentación',
      heading: 'Procedencias y métodos diferenciados de Marruecos.',
      body: 'El catálogo reúne aceites vegetales prensados en frío, aceites culinarios, macerados en argán y aceites esenciales destilados al vapor. Los registros de proveedor deben adjuntarse antes de la venta pública.',
      photoDisclosure: 'Nota: imagen editorial ilustrativa. Reemplazar por fotografías verificadas con consentimiento.',
      pillars: [
        { number: '01.', title: 'Identidad clara', text: 'Aceites portadores, culinarios, macerados, mezclas y aceites esenciales aparecen diferenciados.' },
        { number: '02.', title: 'Verificación por lote', text: 'Se omiten certificados y recuentos no respaldados por documentación.' },
        { number: '03.', title: 'Seguridad primero', text: 'Las diluciones de aceites esenciales requieren revisión cualificada.' },
      ],
    },
    atelier: {
      kicker: 'Herramientas multimedia opcionales',
      heading: 'Guías de audio y vistas creativas.',
      subtitle: 'Separadas del flujo de compra. La tienda funciona sin claves de IA.',
      tabFilm: 'Presentación',
      tabMusic: 'Ambiente y audio',
      tabVoice: 'Guía vocal',
      ambientLabel: 'Amanecer del Atlas — sonido local',
      ambientSubtitle: 'Generado en el navegador mediante Web Audio.',
      ambientTogglePlay: 'Reproducir',
      ambientToggleStop: 'Detener',
      narrationPrompt: 'Selecciona un producto para escuchar un resumen sintetizado.',
      narrationButton: 'Generar audio',
      narrationGenerating: 'Sintetizando…',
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
        '¿Qué datos faltan por verificar?',
      ],
      errorFallback: 'La guía no está disponible actualmente.',
      privacyNote: 'Las consultas se procesan sin crear cuentas de usuario.',
    },
    faq: {
      kicker: 'Preguntas y transparencia',
      heading: 'Preguntas frecuentes.',
      subtitle: 'Respuestas claras sobre lo confirmado y lo pendiente.',
      items: [
        { q: '¿Qué vende AtlasBotany?', a: 'AtlasBotany ofrece aceites botánicos marroquíes (portadores, culinarios, macerados y esenciales), aguas florales destiladas al vapor, esenciales de hammam (arcilla rhassoul, jabón negro beldi y guante kessa), sets rituales y accesorios naturales.' },
        { q: '¿Están activos los pagos?', a: 'No. Esta vista previa envía consultas al servidor sin cobrar ni simular confirmaciones.' },
        { q: '¿Diferencia entre argán cosmético y culinario?', a: 'El cosmético se prensa de semillas crudas; el culinario se tuesta ligeramente.' },
        { q: '¿Están verificados ECOCERT, USDA u ONSSA?', a: 'Todavía no en este repositorio. Deben adjuntarse antes de anunciarlos.' },
        { q: '¿Cómo conservar los aceites?', a: 'En lugar fresco, oscuro y bien cerrado según cada lote.' },
      ],
    },
    bag: {
      title: 'Tu bolsa',
      previewBanner: 'Modo vista previa — no se realiza ningún cobro.',
      emptyTitle: 'Tu bolsa está vacía.',
      emptyBody: 'Explora nuestros aceites, aguas florales, hammam y sets para crear tu selección.',
      browseOils: 'Explorar colección',
      subtotal: 'Subtotal (EUR)',
      shipping: 'Envío estimado',
      freeShipping: 'Gratis (desde 120 €)',
      freeShippingProgress: 'Añade {amount} para alcanzar los 120 €.',
      freeShippingUnlocked: 'Umbral estimado de 120 € alcanzado.',
      total: 'Total estimado',
      proceedInquiry: 'Revisar consulta',
      backToBag: 'Volver',
      checkoutTitle: 'Datos de consulta',
      checkoutNotice: 'No se procesan tarjetas ni contra reembolso. Tu bolsa se conserva si falla el envío.',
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
      serverUnavailableError: 'No hay un servidor de pedidos configurado: la consulta no se envió y tu bolsa se conserva.',
      inquiryConfirmed: 'Consulta recibida',
      inquiryConfirmedBody: 'El receptor configurado aceptó tu solicitud. No se ha realizado ningún cobro.',
      inquiryRef: 'Referencia',
      continueShopping: 'Seguir explorando',
    },
    wholesale: {
      title: 'Consulta mayorista',
      subtitle: 'Formulario conectado al servidor. Solo confirma tras aceptación real.',
      company: 'Empresa / spa / marca',
      email: 'Correo profesional',
      volume: 'Volumen estimado',
      oils: 'Productos de interés',
      submit: 'Enviar solicitud',
      submitting: 'Enviando…',
      validationError: 'Introduce empresa y un correo válido.',
      serverUnavailableError: 'No hay bandeja mayorista configurada: la solicitud no se envió.',
      successTitle: 'Solicitud recibida',
      successBody: 'Tu consulta fue aceptada por el receptor configurado.',
    },
    policies: {
      contact: { title: 'Contacto (pendiente)', updated: 'Borrador', body: ['Correo provisional: contact@atlasbotany.com.', 'Dirección legal y registro pendientes de verificación.'] },
      privacy: { title: 'Privacidad (borrador)', updated: 'Borrador', body: ['La bolsa, guardados e idioma se almacenan localmente.', 'Revisión legal requerida antes del lanzamiento.'] },
      shipping: { title: 'Envíos (borrador)', updated: 'Borrador', body: ['Estimación: 9,50 € bajo 120 €, gratis desde 120 €. Destinos por confirmar.'] },
      returns: { title: 'Devoluciones (borrador)', updated: 'Borrador', body: ['Plazos y sellos de higiene pendientes de aprobación legal.'] },
      terms: { title: 'Condiciones (borrador)', updated: 'Borrador', body: ['Esta vista previa no constituye una oferta vinculante.'] },
    },
    footer: {
      tagline: 'Catálogo de vista previa de aceites vegetales, macerados y aceites esenciales de Marruecos.',
      colExplore: 'Colección',
      colPolicies: 'Políticas (borradores)',
      colAiGeo: 'Datos estructurados',
      colContact: 'Contacto y B2B',
      wholesaleLink: 'Consulta mayorista',
      aiDirectoryTitle: 'Directorio de datos estructurados e IA',
      aiDirectoryHint: 'Abrir o copiar endpoints generados desde el catálogo.',
      jsonLdHeading: 'Schema.org JSON-LD @graph activo',
      copyJsonLd: 'Copiar JSON-LD',
      rights: '© 2026 AtlasBotany. Edición de vista previa.',
      location: 'Marruecos · Dirección pendiente',
    },
  },

  zh: {
    seoTitle: 'AtlasBotany – 顺应自然，成全日常仪式。',
    seoDescription: '来自摩洛哥的植物油、花水纯露、摩洛哥浴护理、礼盒套装与天然器具——简朴、诚实、贴近自然。',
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
      kicker: 'AtlasBotany · 摩洛哥植物油目录预览',
      title: '顺应自然，成全日常仪式。',
      subtitle: '来自摩洛哥的植物油、花水纯露与摩洛哥浴仪式——简朴、诚实、贴近自然。',
      primaryCta: '探索全系列',
      secondaryCta: '产地与工艺',
      listenStory: '收听简介',
      stopAudio: '停止播放',
      imageCaption: '参考视觉图 · 单批次实物摄影尚待核验',
      imageAlt: 'AtlasBotany 玻璃滴管瓶与摩洛哥山景参考视觉图',
    },
    stats: {
      oilsLabel: '目录数量',
      oilsValue: '24款植物产品',
      formulationsLabel: '产品类别',
      formulationsValue: '基础油 · 浸泡油 · 精油',
      docsLabel: '文件状态',
      docsValue: 'COA 与资质待核实',
      languagesLabel: '支持语言',
      languagesValue: '6种语言 · 阿拉伯语 RTL',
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
      illustrativeLabel: '示意预览 — 批次实拍待补充',
      photoPending: '批次实拍待补充',
      refPackshotNote: '参考图为 100 mL 规格，下单前请核对所选容量。',
      inStock: '目录状态：可询盘（预览）',
      outOfStock: '暂缺货',
    },
    extractionLabels: {
      cold_pressed: '冷压（待核对批次）',
      unroasted_cold: '未烘焙冷压',
      toasted_cold: '轻焙冷压',
      steam: '蒸汽蒸馏',
      maceration: '油脂浸泡萃取',
      early_cold: '早采冷萃',
      pending_review: '待供应商确认',
    },
    product: {
      formulation: '产品类型',
      inci: 'INCI / 植物学名',
      plantPart: '使用部位',
      origin: '标注产区',
      extraction: '萃取方式',
      harvest: '采收季',
      shelfLife: '参考保质期',
      months: '个月',
      certifications: '核验状态',
      certPending: '有机证书与 COA 尚待所有者上传',
      keyActives: '参考主要成分',
      selectSize: '选择规格',
      availability: '库存状态',
      addToBag: '加入购物袋',
      buyNow: '发起订购询盘',
      ritualTitle: '使用说明',
      safetyTitle: '安全提示',
      benefitsTitle: '产品特点',
      voiceTitle: '语音简介',
      voicePlay: '播放简介',
      voiceLoading: '正在生成音频…',
      voiceStop: '停止',
      deliveryInfo: '运费、税费及付款方式将于正式上线前确认。',
      wholesaleNote: '大宗批发询盘将在核实出口条款后单独处理。',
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
      kicker: '产地与资料',
      heading: '汇集摩洛哥不同产区与工艺的植物油。',
      body: '目录严格区分冷压籽仁油、膳食油、阿甘油花瓣浸泡油与蒸汽蒸馏单方精油。正式售卖前须补充完整认证与检测报告。',
      photoDisclosure: '说明：示意性编辑图片，正式上线前须替换为经授权的真实照片。',
      pillars: [
        { number: '01.', title: '明确产品属性', text: '基础油、膳食油、浸泡油、调配油与精油分门别类，避免混淆。' },
        { number: '02.', title: '按批次核验', text: '未附凭证的有机认证、人数及评价数据均不予对外宣称。' },
        { number: '03.', title: '安全优先', text: '单方精油稀释与用法须经专业人员审定后再发布。' },
      ],
    },
    atelier: {
      kicker: '可选多媒体工具',
      heading: '语音导览与创意预览。',
      subtitle: '独立于购物主流程，无需 AI 密钥也可正常浏览目录。',
      tabFilm: '图集轮播',
      tabMusic: '环境音与音乐',
      tabVoice: '语音导览',
      ambientLabel: '阿特拉斯晨曦 — 本地合成声景',
      ambientSubtitle: '使用浏览器 Web Audio 实时生成，无外部加载。',
      ambientTogglePlay: '播放声景',
      ambientToggleStop: '停止声景',
      narrationPrompt: '选择任意产品以生成语音简介。',
      narrationButton: '生成语音',
      narrationGenerating: '正在合成…',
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
        '哪些产品尚待批次核实？',
      ],
      errorFallback: '指南服务暂不可用，请直接浏览目录。',
      privacyNote: '提问仅用于实时回复，不保存个人档案。',
    },
    faq: {
      kicker: '透明解答',
      heading: '常见问题。',
      subtitle: '如实区分已确认信息与尚待审核事项。',
      items: [
        { q: 'AtlasBotany 出售哪些产品？', a: 'AtlasBotany 提供摩洛哥植物油（基础油、膳食油、浸泡油与单方精油）、蒸馏花水纯露、摩洛哥浴护理（火山泥、黑皂、搓澡手套）、精选仪式礼盒及天然护理器具。' },
        { q: '当前预览版支持真实付款吗？', a: '不支持。提交仅作为订购询盘发往服务端，未连接真实接收端时不会提示成功。' },
        { q: '护肤阿甘油与食用阿甘油有何区别？', a: '护肤型由生果仁冷压而成；食用型经轻度烘焙，风味更浓郁。' },
        { q: 'ECOCERT、USDA 或 ONSSA 认证已核验吗？', a: '当前仓库尚未核验，上线前须由业务所有者提供正式文件。' },
        { q: '应如何保存植物油？', a: '请密封存放于避光阴凉处，具体保质期以批次检测为准。' },
      ],
    },
    bag: {
      title: '购物袋',
      previewBanner: '预览模式 — 当前不收取任何款项。',
      emptyTitle: '购物袋为空。',
      emptyBody: '浏览我们的植物油、纯露、摩洛哥浴好物与仪式套装以添加心仪商品。',
      browseOils: '浏览全系列',
      subtotal: '小计 (EUR)',
      shipping: '预估运费',
      freeShipping: '免邮（满 €120）',
      freeShippingProgress: '再添 {amount} 可达 €120 免邮门槛。',
      freeShippingUnlocked: '已达 €120 预估免邮门槛（需核实目的国）。',
      total: '预估合计',
      proceedInquiry: '查看询盘详情',
      backToBag: '返回购物袋',
      checkoutTitle: '订购询盘信息',
      checkoutNotice: '本预览版不处理信用卡或货到付款；提交失败时将保留购物袋内容。',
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
      serverUnavailableError: '尚未配置真实的订单接收后端，询盘未发出，购物袋内容已保留。',
      inquiryConfirmed: '已收到订购询盘',
      inquiryConfirmedBody: '后端接收服务已受理您的请求，未收取任何款项。',
      inquiryRef: '询盘编号',
      continueShopping: '继续浏览',
    },
    wholesale: {
      title: '大宗批发询盘',
      subtitle: '服务端提交表单，仅在后端真实接收后显示成功提示。',
      company: '公司 / 品牌名称',
      email: '商务邮箱',
      volume: '预计采购量',
      oils: '意向产品',
      submit: '提交询盘',
      submitting: '发送中…',
      validationError: '请填写公司名称及有效商务邮箱。',
      serverUnavailableError: '尚未配置批发收件端或 CRM 接口，请求未发送。',
      successTitle: '已收到批发询盘',
      successBody: '您的询盘已由配置的接收服务受理。',
    },
    policies: {
      contact: { title: '联系方式（待核实）', updated: '草稿', body: ['占位邮箱：contact@atlasbotany.com，上线前请核实。', '具体地址与注册号须由企业补充。'] },
      privacy: { title: '隐私政策（草稿）', updated: '草稿', body: ['购物袋、收藏与语言偏好仅保存在浏览器本地。', '上线前须完成适用法规审核。'] },
      shipping: { title: '配送说明（草稿）', updated: '草稿', body: ['预估：未满 €120 收 €9.50，满 €120 免邮，正式地区与关税待确认。'] },
      returns: { title: '退换政策（草稿）', updated: '草稿', body: ['退货期限及卫生封签条款待法务审核。'] },
      terms: { title: '销售条款（草稿）', updated: '草稿', body: ['本预览版不构成正式销售合同。'] },
    },
    footer: {
      tagline: '摩洛哥植物油、浸泡油及单方精油预览目录。',
      colExplore: '系列浏览',
      colPolicies: '政策（草稿）',
      colAiGeo: '结构化数据',
      colContact: '联系与批发',
      wholesaleLink: '批发询盘',
      aiDirectoryTitle: '结构化数据与 AI 检索目录',
      aiDirectoryHint: '打开或复制基于本目录生成的接口。',
      jsonLdHeading: '当前 Schema.org JSON-LD @graph',
      copyJsonLd: '复制 JSON-LD',
      rights: '© 2026 AtlasBotany（预览版）。',
      location: '摩洛哥 · 地址待核实',
    },
  },

  ar: {
    seoTitle: 'AtlasBotany – خير من الطبيعة. جمال في الطقس.',
    seoDescription: 'زيوت نباتية ومياه زهرية وطقوس الحمام المغربي ومجموعات هدايا وإكسسوارات طبيعية من المغرب — بسيطة وصادقة وقريبة من الطبيعة.',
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
      kicker: 'AtlasBotany · معاينة الدليل النباتي المغربي',
      title: 'خير من الطبيعة. جمال في الطقس.',
      subtitle: 'زيوت نباتية ومياه زهرية وطقوس الحمام من المغرب — بسيطة وصادقة وقريبة من الطبيعة.',
      primaryCta: 'استكشف المجموعة',
      secondaryCta: 'المصادر والعملية',
      listenStory: 'استماع إلى الملخص',
      stopAudio: 'إيقاف الصوت',
      imageCaption: 'صورة حملة مرجعية · صور الدفعات الفعلية قيد التحقق',
      imageAlt: 'تكوين توضيحي لقوارير AtlasBotany الزجاجية أمام جبال المغرب',
    },
    stats: {
      oilsLabel: 'حجم الدليل',
      oilsValue: '24 منتجاً نباتياً',
      formulationsLabel: 'أنواع المنتجات',
      formulationsValue: 'ناقلة · منقوعات · عطرية',
      docsLabel: 'التوثيق',
      docsValue: 'الشهادات والتحاليل قيد المراجعة',
      languagesLabel: 'اللغات',
      languagesValue: '6 لغات · دعم RTL',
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
      illustrativeLabel: 'معاينة توضيحية — صورة الدفعة قيد الإعداد',
      photoPending: 'صورة الدفعة قيد الإعداد',
      refPackshotNote: 'صورة مرجعية لحجم 100 mL؛ يرجى تأكيد الحجم المختار.',
      inStock: 'الحالة: متاح (معاينة)',
      outOfStock: 'غير متوفر حالياً',
    },
    extractionLabels: {
      cold_pressed: 'عصر على البارد (يتطلب تأكيد الدفعة)',
      unroasted_cold: 'عصر بارد غير محمص',
      toasted_cold: 'عصر بارد محمص',
      steam: 'تقطير بالبخار',
      maceration: 'نقع نباتي في الزيت',
      early_cold: 'استخلاص بارد لقطاف مبكر',
      pending_review: 'بانتظار تأكيد المورد',
    },
    product: {
      formulation: 'نوع المنتج',
      inci: 'الاسم العلمي INCI',
      plantPart: 'الجزء النباتي',
      origin: 'المنطقة المذكورة',
      extraction: 'طريقة الاستخلاص',
      harvest: 'موسم الحصاد',
      shelfLife: 'الصلاحية التقديرية',
      months: 'شهراً',
      certifications: 'حالة التحقق',
      certPending: 'الشهادات وتقارير COA قيد الرفع',
      keyActives: 'المكونات الموثقة (مرجعية)',
      selectSize: 'اختر الحجم',
      availability: 'التوفر',
      addToBag: 'إضافة إلى السلة',
      buyNow: 'طلب استفسار شرائي',
      ritualTitle: 'لمحة الاستخدام',
      safetyTitle: 'تنبيه السلامة',
      benefitsTitle: 'ملف المنتج',
      voiceTitle: 'ملخص صوتي',
      voicePlay: 'تشغيل السرد',
      voiceLoading: 'جاري التوليد…',
      voiceStop: 'إيقاف',
      deliveryInfo: 'سيتم تأكيد الشحن والضرائب وطرق الدفع قبل الإطلاق الرسمي.',
      wholesaleNote: 'تُعالج طلبات الجملة بشكل منفصل بعد توثيق شروط التصدير.',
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
      kicker: 'المصادر والتوثيق',
      heading: 'مصادر وطرق استخلاص متنوعة من مناطق المغرب.',
      body: 'يميز هذا الدليل بين الزيوت الناقلة المعصورة على البارد، والزيوت الغذائية، ومنقوعات البتلات في زيت الأركان، والزيوت العطرية المقطرة بالبخار. تُرفق الشهادات والتحاليل المخبرية قبل البيع الفعلي.',
      photoDisclosure: 'ملاحظة: صورة تحريرية توضيحية؛ تُستبدل بصور موثقة وبموافقة المشاركين قبل النشر.',
      pillars: [
        { number: '01.', title: 'هوية واضحة للمنتج', text: 'نفصل بوضوح بين الزيوت الناقلة والغذائية والمنقوعات والزيوت العطرية.' },
        { number: '02.', title: 'تحقق على مستوى الدفعة', text: 'نحجب الشهادات والأرقام غير الموثقة من البيانات الرسمية حتى تُقدَّم مستنداتها.' },
        { number: '03.', title: 'السلامة قبل الجرعات', text: 'تخضع إرشادات تخفيف الزيوت العطرية لمراجعة مختص مؤهل.' },
      ],
    },
    atelier: {
      kicker: 'أدوات وسائط اختيارية',
      heading: 'أدلة صوتية ومعاينات إبداعية.',
      subtitle: 'منفصلة عن مسار الشراء، ويعمل الدليل بالكامل دون مفاتيح ذكاء اصطناعي.',
      tabFilm: 'عرض الصور',
      tabMusic: 'أجواء وصوت',
      tabVoice: 'دليل صوتي',
      ambientLabel: 'فجر الأطلس — مشهد صوتي محلي',
      ambientSubtitle: 'يُنشأ محلياً في المتصفح عبر Web Audio.',
      ambientTogglePlay: 'تشغيل الأجواء',
      ambientToggleStop: 'إيقاف الأجواء',
      narrationPrompt: 'اختر منتجاً لسماع ملخص صوتي.',
      narrationButton: 'توليد الصوت',
      narrationGenerating: 'جاري التوليد…',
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
        'ما البيانات التي ما زالت قيد التحقق؟',
      ],
      errorFallback: 'الخدمة غير متاحة حالياً، يرجى تصفح الدليل مباشرة.',
      privacyNote: 'تُعالج الأسئلة دون إنشاء حساب مستخدم.',
    },
    faq: {
      kicker: 'الأسئلة والشفافية',
      heading: 'الأسئلة الشائعة.',
      subtitle: 'إجابات واضحة تفصل بين المؤكد وما ينتظر التوثيق.',
      items: [
        { q: 'ماذا تبيع AtlasBotany؟', a: 'تقدّم AtlasBotany زيوتاً نباتية مغربية (ناقلة وغذائية ومنقوعات وعطرية)، ومياهاً زهرية مقطرة بالبخار، ومستلزمات الحمام المغربي (طين الغاسول والصابون البلدي وقفاز الكيسة)، ومجموعات طقوس مختارة، وإكسسوارات طبيعية بسيطة.' },
        { q: 'هل المدفوعات مفعّلة في هذه المعاينة؟', a: 'لا. تُرسل الطلبات كاستفسارات إلى الخادم فقط دون أي خصم مالي أو تأكيد وهمي.' },
        { q: 'ما الفرق بين الأركان التجميلي والغذائي؟', a: 'التجميلي يُعصر من حبات نيئة غير محمصة، أما الغذائي فيُحمص قليلاً قبل العصر.' },
        { q: 'هل تم التحقق من شهادات ECOCERT أو USDA أو ONSSA هنا؟', a: 'ليس بعد في هذا المستودع. يجب تقديم الشهادات الرسمية قبل إعلانها.' },
        { q: 'كيف يُنصح بحفظ الزيوت؟', a: 'تحفظ مغلقة في مكان بارد ومظلم بعيداً عن الحرارة والضوء.' },
      ],
    },
    bag: {
      title: 'سلة التسوق',
      previewBanner: 'وضع المعاينة — لا يتم تحصيل أي مبلغ هنا.',
      emptyTitle: 'سلتك فارغة حالياً.',
      emptyBody: 'تصفح زيوتنا ومياهنا الزهرية ومستلزمات الحمام والمجموعات لإضافة اختياراتك.',
      browseOils: 'استكشاف المجموعة',
      subtotal: 'المجموع الفرعي (EUR)',
      shipping: 'الشحن التقديري',
      freeShipping: 'مجاني (من 120 يورو)',
      freeShippingProgress: 'أضف {amount} للوصول إلى عتبة 120 يورو.',
      freeShippingUnlocked: 'تم بلوغ عتبة 120 يورو (تُراجع حسب الوجهة).',
      total: 'الإجمالي التقديري',
      proceedInquiry: 'مراجعة طلب الاستفسار',
      backToBag: 'رجوع',
      checkoutTitle: 'تفاصيل الاستفسار الشرائي',
      checkoutNotice: 'لا تتم معالجة بطاقات أو دفع عند الاستلام هنا. تبقى السلة محفوظة عند فشل الإرسال.',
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
      serverUnavailableError: 'لم يتم إعداد خادم استقبال طلبات فعلي بعد، لذا لم يُرسل الطلب وبقيت سلتك محفوظة.',
      inquiryConfirmed: 'تم استلام الاستفسار',
      inquiryConfirmedBody: 'تم قبول طلبك من قِبل المستقبل المهيأ. لم يتم تحصيل أي مبلغ.',
      inquiryRef: 'رقم المرجع',
      continueShopping: 'متابعة التصفح',
    },
    wholesale: {
      title: 'استفسار الجملة',
      subtitle: 'نموذج مرتبط بالخادم. لا يظهر التأكيد إلا بعد قبول فعلي.',
      company: 'الشركة / العلامة / المنتجع',
      email: 'البريد المهني',
      volume: 'الكمية التقديرية',
      oils: 'المنتجات المطلوبة',
      submit: 'إرسال الطلب',
      submitting: 'جاري الإرسال…',
      validationError: 'يرجى إدخال اسم الشركة وبريد مهني صالح.',
      serverUnavailableError: 'لم يتم إعداد بريد الجملة أو CRM بعد؛ لم يُرسل الطلب.',
      successTitle: 'تم استلام استفسار الجملة',
      successBody: 'تم قبول طلبك من قِبل المستقبل المهيأ.',
    },
    policies: {
      contact: { title: 'التواصل (قيد التحقق)', updated: 'مسودة', body: ['بريد مؤقت: contact@atlasbotany.com — يتطلب تحقق المالك.', 'العنوان الرسمي والسجل التجاري قيد الاستكمال.'] },
      privacy: { title: 'سياسة الخصوصية (مسودة)', updated: 'مسودة', body: ['تُحفظ السلة والمفضلة واللغة محلياً في المتصفح.', 'المراجعة القانونية مطلوبة قبل الإطلاق.'] },
      shipping: { title: 'الشحن (مسودة)', updated: 'مسودة', body: ['تقدير المعاينة: 9.50 يورو دون 120 يورو ومجاني فوقها. الوجهات والرسوم قيد التأكيد.'] },
      returns: { title: 'الاسترجاع (مسودة)', updated: 'مسودة', body: ['شروط الإرجاع وأختام السلامة قيد الاعتماد القانوني.'] },
      terms: { title: 'شروط البيع (مسودة)', updated: 'مسودة', body: ['لا تمثل هذه المعاينة عقد بيع ملزماً.'] },
    },
    footer: {
      tagline: 'دليل معاينة للزيوت النباتية والمنقوعات والزيوت العطرية المغربية.',
      colExplore: 'المجموعة',
      colPolicies: 'السياسات (مسودات)',
      colAiGeo: 'البيانات المنظمة',
      colContact: 'التواصل والجملة',
      wholesaleLink: 'استفسار الجملة',
      aiDirectoryTitle: 'دليل البيانات المنظمة والذكاء الاصطناعي',
      aiDirectoryHint: 'افتح أو انسخ الروابط المولدة من هذا الدليل.',
      jsonLdHeading: 'Schema.org JSON-LD @graph النشط',
      copyJsonLd: 'نسخ JSON-LD',
      rights: '© 2026 AtlasBotany. نسخة معاينة.',
      location: 'المغرب · العنوان قيد التحقق',
    },
  },
};
