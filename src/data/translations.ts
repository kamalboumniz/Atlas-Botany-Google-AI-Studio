import type { Currency, Language, OilCategory } from '../types.ts';

export const LANGUAGES: { code: Language; label: string; native: string; dir: 'ltr' | 'rtl'; bcp47: string }[] = [
  { code: 'en', label: 'EN', native: 'English', dir: 'ltr', bcp47: 'en-US' },
  { code: 'fr', label: 'FR', native: 'Français', dir: 'ltr', bcp47: 'fr-FR' },
  { code: 'de', label: 'DE', native: 'Deutsch', dir: 'ltr', bcp47: 'de-DE' },
  { code: 'es', label: 'ES', native: 'Español', dir: 'ltr', bcp47: 'es-ES' },
  { code: 'zh', label: 'ZH', native: '中文', dir: 'ltr', bcp47: 'zh-CN' },
  { code: 'ar', label: 'AR', native: 'العربية', dir: 'rtl', bcp47: 'ar-MA' },
];

export const CURRENCY_RATES: Record<Currency, { symbol: string; rate: number }> = {
  EUR: { symbol: '€', rate: 1 },
  USD: { symbol: '$', rate: 1.09 },
  MAD: { symbol: 'DH ', rate: 10.85 },
};

export function formatPrice(priceEur: number, currency: Currency): string {
  const { symbol, rate } = CURRENCY_RATES[currency];
  const converted = priceEur * rate;
  if (currency === 'MAD') {
    return `${symbol}${Math.round(converted).toLocaleString('en-US')}`;
  }
  return `${symbol}${converted.toFixed(2).replace(/\.00$/, '')}`;
}

export interface TranslationPack {
  seoTitle: string;
  seoDescription: string;
  bannerShipping: string;
  nav: {
    collection: string;
    cooperative: string;
    atelier: string;
    advisor: string;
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
  };
  stats: {
    oilsLabel: string;
    oilsValue: string;
    artisansLabel: string;
    artisansValue: string;
    certLabel: string;
    certValue: string;
    exportLabel: string;
    exportValue: string;
  };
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
    from: string;
    listen: string;
    save: string;
    saved: string;
  };
  extractionLabels: {
    cold_pressed: string;
    unroasted_cold: string;
    toasted_cold: string;
    steam: string;
    maceration: string;
    early_cold: string;
  };
  product: {
    inci: string;
    origin: string;
    extraction: string;
    harvest: string;
    shelfLife: string;
    months: string;
    certifications: string;
    keyActives: string;
    selectSize: string;
    addToBag: string;
    buyNow: string;
    ritualTitle: string;
    benefitsTitle: string;
    voiceTitle: string;
    voicePlay: string;
    voiceLoading: string;
    voiceStop: string;
    wholesaleNote: string;
    freeShippingNote: string;
  };
  cooperative: {
    kicker: string;
    heading: string;
    body: string;
    quote: string;
    quoteAuthor: string;
    pillars: { number: string; title: string; text: string }[];
  };
  atelier: {
    kicker: string;
    heading: string;
    subtitle: string;
    tabFilm: string;
    tabMusic: string;
    tabVoice: string;
    ambientTogglePlay: string;
    ambientToggleStop: string;
    ambientLabel: string;
    ambientSubtitle: string;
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
  };
  advisor: {
    title: string;
    subtitle: string;
    placeholder: string;
    send: string;
    thinking: string;
    starterQuestions: string[];
    errorFallback: string;
  };
  faq: {
    kicker: string;
    heading: string;
    subtitle: string;
    items: { q: string; a: string }[];
  };
  bag: {
    title: string;
    emptyTitle: string;
    emptyBody: string;
    browseOils: string;
    subtotal: string;
    shipping: string;
    freeShipping: string;
    freeShippingProgress: string;
    freeShippingUnlocked: string;
    total: string;
    proceedCheckout: string;
    backToBag: string;
    checkoutTitle: string;
    fullName: string;
    email: string;
    phone: string;
    address: string;
    city: string;
    country: string;
    postalCode: string;
    paymentMethod: string;
    payCard: string;
    payCod: string;
    payWire: string;
    notes: string;
    placeOrder: string;
    orderConfirmed: string;
    orderConfirmedBody: string;
    orderRef: string;
    continueShopping: string;
  };
  footer: {
    tagline: string;
    colExplore: string;
    colStandards: string;
    colAiGeo: string;
    colContact: string;
    wholesaleLink: string;
    aiDirectoryTitle: string;
    aiDirectoryHint: string;
    rights: string;
    location: string;
  };
  wholesale: {
    title: string;
    subtitle: string;
    company: string;
    email: string;
    volume: string;
    oils: string;
    submit: string;
    successTitle: string;
    successBody: string;
  };
}

export const TRANSLATIONS: Record<Language, TranslationPack> = {
  en: {
    seoTitle: 'AtlasBotany – 24 Pure Organic Moroccan Oils Cooperative',
    seoDescription: 'Discover 24 organic cold-pressed Moroccan oils from Cooperative AtlasBotany: Argan, Prickly Pear, Damask Rose, Nigella & Atlas Cedarwood. ECOCERT bio, worldwide shipping.',
    bannerShipping: 'Complimentary worldwide shipping on orders over €120 · Direct from Taroudant, Morocco',
    nav: {
      collection: 'Collection',
      cooperative: 'Cooperative',
      atelier: 'Atelier',
      advisor: 'Oil Advisor',
      faq: 'FAQ',
      bag: 'Bag',
    },
    hero: {
      kicker: 'Souss-Massa Biosphere Reserve · Cooperative AtlasBotany',
      title: 'Twenty-four pure botanical oils, cold-pressed in the High Atlas.',
      subtitle: 'Single-origin organic argan, rare prickly pear seed, damask rose, and wild mountain aromatics harvested and hand-pressed by 140+ Amazigh women artisans.',
      primaryCta: 'Explore 24 Oils',
      secondaryCta: 'Cooperative Story',
      listenStory: 'Listen to Story',
      stopAudio: 'Stop Narration',
    },
    stats: {
      oilsLabel: 'Organic Oils',
      oilsValue: '24 Pure Single-Origin',
      artisansLabel: 'Women Cooperative',
      artisansValue: '140+ Amazigh Artisans',
      certLabel: 'Standards',
      certValue: 'ECOCERT · USDA · ONSSA',
      exportLabel: 'Global Reach',
      exportValue: '6 Languages · Retail & Bulk',
    },
    catalog: {
      kicker: 'Botanical Index',
      heading: 'The Complete Collection',
      subheading: 'Unrefined, hexanes-free carrier oils, gourmet culinary pressings, and copper-alembic essential oils bottled in UV-protective apothecary glass.',
      searchPlaceholder: 'Search by oil, Latin name, region, or benefit…',
      sortLabel: 'Sort',
      sortFeatured: 'Featured',
      sortPriceAsc: 'Price: Low to High',
      sortPriceDesc: 'Price: High to Low',
      sortName: 'Name A–Z',
      showingCount: '{n} organic oils',
      noResults: 'No Moroccan oils matched your filter criteria.',
      clearFilters: 'Reset filters',
      categories: {
        all: 'All 24 Oils',
        facial: 'Facial Elixirs',
        hair: 'Hair & Scalp',
        culinary: 'Culinary & Wellness',
        essential: 'Essential Oils',
      },
      quickAdd: 'Add to Bag',
      added: 'Added',
      viewDetails: 'Details',
      from: 'From',
      listen: 'Listen',
      save: 'Save',
      saved: 'Saved',
    },
    extractionLabels: {
      cold_pressed: 'First Cold-Pressed',
      unroasted_cold: 'Unroasted Cold-Pressed',
      toasted_cold: 'Toasted Cold-Pressed',
      steam: 'Copper Steam-Distilled',
      maceration: 'Artisanal Solar Maceration',
      early_cold: 'Early-Harvest Cold-Extracted',
    },
    product: {
      inci: 'INCI Botanical Name',
      origin: 'Region of Origin',
      extraction: 'Extraction Method',
      harvest: 'Harvest Window',
      shelfLife: 'Shelf Life',
      months: 'months',
      certifications: 'Certifications',
      keyActives: 'Key Natural Compounds',
      selectSize: 'Select Vessel Size',
      addToBag: 'Add to Bag',
      buyNow: 'Express Checkout',
      ritualTitle: 'Application Ritual',
      benefitsTitle: 'Documented Botanical Properties',
      voiceTitle: 'Spoken Botanical Guide',
      voicePlay: 'Play AI Narration',
      voiceLoading: 'Generating voice…',
      voiceStop: 'Stop Voice',
      wholesaleNote: 'Also available in 1L, 5L, 25L & 200L export drums with COA / GC-MS.',
      freeShippingNote: 'Ships directly from Taroudant in UV-shielded amber glass.',
    },
    cooperative: {
      kicker: 'Provenance & Traceability',
      heading: 'Harvested by hand across four Moroccan ecosystems.',
      body: 'From the UNESCO-protected Arganeraie of Taroudant and the volcanic coastal cliffs of Aït Baâmrane to the rose valleys of Kelâat M’Gouna and cedar forests of Azrou, AtlasBotany partners directly with women-owned Amazigh cooperatives to ensure dignified wages, forest regeneration, and pharmaceutical-grade purity.',
      quote: 'Every drop carries the exact harvest month, elevation, and patience of the women who cracked each kernel by stone.',
      quoteAuthor: 'Lalla Fatima & The Taroudant Pressing Circle · Est. Cooperative Partner',
      pillars: [
        {
          number: '01.',
          title: 'Wild-Harvested at Dawn',
          text: 'Damask roses, bitter orange blossoms, and high-altitude thyme are picked before sunrise to preserve peak volatile aromatics.',
        },
        {
          number: '02.',
          title: 'Cold-Pressed Below 32°C',
          text: 'Every seed oil undergoes a single mechanical cold pressing with zero chemical solvents, retaining vitamin E, sterols, and omega fatty acids.',
        },
        {
          number: '03.',
          title: 'Lab-Verified & Traceable',
          text: 'Each harvest lot is accompanied by GC-MS chromatograms or peroxide/acidity certificates under ECOCERT, USDA, and ONSSA protocols.',
        },
      ],
    },
    atelier: {
      kicker: 'Sensory & AI Media Atelier',
      heading: 'Sight, voice, and sound from the Atlas foothills.',
      subtitle: 'Immerse yourself in the sensory world of our pressing house—listen to an authentic botanical soundscape, spoken narrations in six languages, or create bespoke audio and film vignettes.',
      tabFilm: 'Cooperative Film',
      tabMusic: 'Atlas Soundscape & Music',
      tabVoice: 'Multilingual Voice Guide',
      ambientTogglePlay: 'Play Ambient Soundscape',
      ambientToggleStop: 'Stop Ambient Soundscape',
      ambientLabel: 'High Atlas Dawn — Ambient Soundscape',
      ambientSubtitle: 'Warm acoustic oud-inspired intervals & gentle wind harmonics generated live in your browser.',
      narrationPrompt: 'Choose any oil or hear our full cooperative welcome narrated with Gemini speech synthesis.',
      narrationButton: 'Generate Voice Narration',
      narrationGenerating: 'Synthesizing spoken audio…',
      musicPromptLabel: 'Compose a custom Moroccan botanical track (Lyria 4)',
      musicPlaceholder: 'Serene oud and frame drum melody at dusk in an argan grove, calm acoustic warmth…',
      musicButton: 'Generate Track',
      musicGenerating: 'Composing audio…',
      videoPromptLabel: 'Generate a hyperrealistic botanical film clip (Omni Flash)',
      videoPlaceholder: 'Golden organic argan oil falling slowly onto carved limestone in warm Moroccan morning light…',
      videoButton: 'Generate Video',
      videoGenerating: 'Rendering cinematic clip…',
      paidNotice: 'Voice narration runs immediately via Gemini TTS. Custom Lyria 4 music and Omni Flash video generation require a billing-enabled API key in Settings > Secrets.',
      playFilm: 'Play Film Showcase',
      pauseFilm: 'Pause Showcase',
    },
    advisor: {
      title: 'Botanical Oil Advisor',
      subtitle: 'Ask about skin types, hair density rituals, essential oil blending, culinary pairings, or wholesale specs.',
      placeholder: 'e.g. Which Moroccan oil is best for fine lines and dry winter skin?',
      send: 'Ask',
      thinking: 'Consulting the cooperative index…',
      starterQuestions: [
        'Best anti-aging oil for under-eye lines?',
        'How to blend rosemary oil for hair growth?',
        'Cosmetic vs culinary argan oil difference?',
      ],
      errorFallback: 'Unable to reach the advisor service right now. Please browse our 24 oils or FAQ below.',
    },
    faq: {
      kicker: 'Questions & Science',
      heading: 'Frequently asked questions.',
      subtitle: 'Clear, verifiable answers on extraction purity, certifications, global delivery, and wholesale partnerships.',
      items: [
        {
          q: 'Are AtlasBotany Moroccan oils 100% pure, organic, and cold-pressed?',
          a: 'Yes. All carrier and culinary oils are single-origin, unrefined, and first cold-pressed below 32°C without hexane, silicones, or synthetic perfumes. Our essential oils are slowly steam-distilled in copper alembics using spring water and certified under ECOCERT, USDA Organic, and Moroccan ONSSA standards.',
        },
        {
          q: 'What makes Moroccan prickly pear seed oil (Opuntia ficus-indica) so rare?',
          a: 'Roughly 1,000 kilograms of hand-harvested cactus fruit—yielding about 30 kg of tiny sun-dried seeds—are cold-pressed to produce just one liter of pure oil. It naturally delivers over 1,000 mg/kg of Vitamin E (gamma-tocopherol) and high omega-6 linoleic acid for cellular renewal.',
        },
        {
          q: 'What is the difference between cosmetic and toasted culinary argan oil?',
          a: 'Cosmetic argan oil is pressed from raw, unroasted kernels, resulting in a pale golden tone, featherlight texture, and subtle nutty scent that absorbs cleanly into skin and hair. Culinary argan oil is lightly roasted over clay ovens prior to pressing for a rich amber color and deep toasted hazelnut flavor.',
        },
        {
          q: 'How should I store organic botanical oils to maximize shelf life?',
          a: 'Keep bottles tightly capped in a cool, dark cabinet below 22°C away from direct sunlight. Our UV-protective amber, olive, and smoky apothecary glass extends freshness from 18 to 36 months depending on natural tocopherol content.',
        },
        {
          q: 'Does AtlasBotany ship globally and offer B2B wholesale export?',
          a: 'Yes. We ship retail orders worldwide with complimentary delivery above €120, plus Cash on Delivery verification in Morocco and select EU zones. Spas, formulators, and boutiques can order bulk drums (1L–200L) with COA, GC-MS, MSDS, and phytosanitary export paperwork.',
        },
      ],
    },
    bag: {
      title: 'Your Selection',
      emptyTitle: 'Your bag is currently empty.',
      emptyBody: 'Explore our 24 cold-pressed Moroccan carrier oils, floral elixirs, and pure mountain essential oils.',
      browseOils: 'Explore Collection',
      subtotal: 'Subtotal',
      shipping: 'Shipping',
      freeShipping: 'Complimentary',
      freeShippingProgress: 'Add {amount} more for complimentary worldwide shipping.',
      freeShippingUnlocked: 'Complimentary worldwide shipping unlocked.',
      total: 'Total',
      proceedCheckout: 'Proceed to Checkout',
      backToBag: 'Back to Bag',
      checkoutTitle: 'Order & Delivery Details',
      fullName: 'Full Name',
      email: 'Email Address',
      phone: 'Phone Number',
      address: 'Street Address',
      city: 'City',
      country: 'Country',
      postalCode: 'Postal Code',
      paymentMethod: 'Payment Method',
      payCard: 'Card / Express',
      payCod: 'Cash on Delivery (Morocco & Select EU)',
      payWire: 'Wholesale / Bank Transfer',
      notes: 'Delivery Notes (Optional)',
      placeOrder: 'Confirm Order',
      orderConfirmed: 'Order Confirmed — Preparing Shipment',
      orderConfirmedBody: 'Thank you for supporting Cooperative AtlasBotany. Our Taroudant pressing house is preparing your glass-bottled selection.',
      orderRef: 'Order Reference',
      continueShopping: 'Continue Exploring',
    },
    footer: {
      tagline: 'Pure organic Moroccan botanical oils produced by women-led Amazigh cooperatives in the Souss-Massa UNESCO Biosphere Reserve.',
      colExplore: 'Collection',
      colStandards: 'Cooperative',
      colAiGeo: 'Open Data & AI Index',
      colContact: 'Direct Export',
      wholesaleLink: 'Wholesale & Private Label Inquiry',
      aiDirectoryTitle: 'Structured files for search engines & AI agents',
      aiDirectoryHint: 'Copy or open machine-readable endpoints.',
      rights: '© 2026 Cooperative AtlasBotany. All rights reserved.',
      location: 'Taroudant · Souss-Massa · Morocco',
    },
    wholesale: {
      title: 'Wholesale & Private Label',
      subtitle: 'Direct cooperative export in 1L, 5L, 25L, and 200L drums with full ECOCERT, COA, GC-MS, and phytosanitary documentation.',
      company: 'Company / Spa / Brand Name',
      email: 'Business Email',
      volume: 'Estimated Volume',
      oils: 'Oils of Interest',
      submit: 'Submit Export Inquiry',
      successTitle: 'Inquiry Recorded',
      successBody: 'Our export desk in Taroudant has logged your request and will reply with harvest availability and tiered bulk pricing.',
    },
  },

  fr: {
    seoTitle: 'AtlasBotany – 24 Huiles Marocaines Bio Pures de Coopérative',
    seoDescription: 'Découvrez 24 huiles marocaines bio pressées à froid de la coopérative AtlasBotany : Argan, Figue de Barbarie, Rose de Damas, Nigelle & Cèdre de l’Atlas. Certifié ECOCERT.',
    bannerShipping: 'Livraison internationale offerte dès 120 € · Directement depuis Taroudant, Maroc',
    nav: {
      collection: 'Collection',
      cooperative: 'Coopérative',
      atelier: 'Atelier',
      advisor: 'Conseiller',
      faq: 'FAQ',
      bag: 'Panier',
    },
    hero: {
      kicker: 'Réserve de Biosphère Souss-Massa · Coopérative AtlasBotany',
      title: 'Vingt-quatre huiles botaniques pures, pressées à froid dans le Haut Atlas.',
      subtitle: 'Huile d’argan bio d’origine unique, pépins de figue de barbarie rares, rose de Damas et essences sauvages récoltées et pressées par plus de 140 femmes amazighes.',
      primaryCta: 'Découvrir les 24 Huiles',
      secondaryCta: 'Notre Coopérative',
      listenStory: 'Écouter l’histoire',
      stopAudio: 'Arrêter la voix',
    },
    stats: {
      oilsLabel: 'Huiles Bio',
      oilsValue: '24 Origine Unique',
      artisansLabel: 'Coopérative Féminine',
      artisansValue: '140+ Artisanes Amazighes',
      certLabel: 'Certifications',
      certValue: 'ECOCERT · USDA · ONSSA',
      exportLabel: 'Export Mondial',
      exportValue: '6 Langues · Détail & Vrac',
    },
    catalog: {
      kicker: 'Index Botanique',
      heading: 'La Collection Complète',
      subheading: 'Huiles vierges non raffinées sans hexane, huiles culinaires d’exception et huiles essentielles distillées en alambic de cuivre en flacons anti-UV.',
      searchPlaceholder: 'Rechercher une huile, nom latin, région ou bienfait…',
      sortLabel: 'Trier',
      sortFeatured: 'Sélection',
      sortPriceAsc: 'Prix croissant',
      sortPriceDesc: 'Prix décroissant',
      sortName: 'Nom A–Z',
      showingCount: '{n} huiles biologiques',
      noResults: 'Aucune huile marocaine ne correspond à votre recherche.',
      clearFilters: 'Réinitialiser',
      categories: {
        all: 'Toutes (24)',
        facial: 'Élixirs Visage',
        hair: 'Cheveux & Cuir Chevelu',
        culinary: 'Culinaire & Bien-être',
        essential: 'Huiles Essentielles',
      },
      quickAdd: 'Ajouter',
      added: 'Ajouté',
      viewDetails: 'Détails',
      from: 'Dès',
      listen: 'Écouter',
      save: 'Sauver',
      saved: 'Enregistré',
    },
    extractionLabels: {
      cold_pressed: 'Première Pression à Froid',
      unroasted_cold: 'Pressée à Froid Non Torréfiée',
      toasted_cold: 'Pressée à Froid Torréfiée',
      steam: 'Distillation Alambic Cuivre',
      maceration: 'Macération Solaire Artisanale',
      early_cold: 'Récolte Précoce à Froid',
    },
    product: {
      inci: 'Nom Botanique INCI',
      origin: 'Région d’Origine',
      extraction: 'Méthode d’Extraction',
      harvest: 'Saison de Récolte',
      shelfLife: 'Conservation',
      months: 'mois',
      certifications: 'Certifications',
      keyActives: 'Actifs Naturels Clés',
      selectSize: 'Choisir la Contenance',
      addToBag: 'Ajouter au Panier',
      buyNow: 'Achat Rapide',
      ritualTitle: 'Rituel d’Application',
      benefitsTitle: 'Propriétés Botaniques',
      voiceTitle: 'Guide Audio Botanique',
      voicePlay: 'Écouter la narration IA',
      voiceLoading: 'Synthèse vocale…',
      voiceStop: 'Arrêter',
      wholesaleNote: 'Disponible en fûts export 1L, 5L, 25L et 200L avec COA / GC-MS.',
      freeShippingNote: 'Expédié depuis Taroudant en verre ambré anti-UV.',
    },
    cooperative: {
      kicker: 'Provenance & Traçabilité',
      heading: 'Récoltées à la main à travers quatre écosystèmes marocains.',
      body: 'De l’Arganeraie UNESCO de Taroudant aux falaises d’Aït Baâmrane, de la vallée des roses de Kelâat M’Gouna aux forêts de cèdres d’Azrou, AtlasBotany travaille directement avec des coopératives féminines amazighes garantissant rémunération équitable et pureté certifiée.',
      quote: 'Chaque goutte porte le mois de récolte, l’altitude et la patience des femmes qui ont concassé chaque noyau à la pierre.',
      quoteAuthor: 'Lalla Fatima & Le Cercle de Pressage de Taroudant',
      pillars: [
        { number: '01.', title: 'Récolte Sauvage à l’Aube', text: 'Roses de Damas, fleurs d’oranger amer et thym sauvage sont cueillis avant le lever du soleil.' },
        { number: '02.', title: 'Pressage à Froid < 32°C', text: 'Une seule pression mécanique à froid sans solvants pour préserver vitamine E, stérols et omégas.' },
        { number: '03.', title: 'Traçabilité & Analyses', text: 'Chaque lot dispose d’un certificat d’analyse ou chromatogramme GC-MS conforme ECOCERT, USDA et ONSSA.' },
      ],
    },
    atelier: {
      kicker: 'Atelier Sensoriel & IA',
      heading: 'Image, voix et son des contreforts de l’Atlas.',
      subtitle: 'Découvrez l’univers sensoriel de notre presse : paysage sonore ambiant, narrations vocales en six langues et création audio/vidéo sur mesure.',
      tabFilm: 'Film Coopérative',
      tabMusic: 'Ambiance & Musique',
      tabVoice: 'Guide Vocal Multilingue',
      ambientTogglePlay: 'Lancer l’ambiance sonore',
      ambientToggleStop: 'Couper l’ambiance',
      ambientLabel: 'Aube du Haut Atlas — Paysage Sonore',
      ambientSubtitle: 'Intervalles acoustiques inspirés du oud et brise montagneuse générés en direct.',
      narrationPrompt: 'Écoutez la présentation de chaque huile ou de notre coopérative via synthèse vocale Gemini.',
      narrationButton: 'Générer la Narration',
      narrationGenerating: 'Synthèse audio en cours…',
      musicPromptLabel: 'Composer une musique botanique marocaine (Lyria 4)',
      musicPlaceholder: 'Mélodie sereine de oud au crépuscule dans une arganeraie…',
      musicButton: 'Générer la Musique',
      musicGenerating: 'Composition…',
      videoPromptLabel: 'Générer un extrait vidéo hyperréaliste (Omni Flash)',
      videoPlaceholder: 'Huile d’argan dorée tombant lentement sur une pierre calcaire marocaine…',
      videoButton: 'Générer la Vidéo',
      videoGenerating: 'Rendu vidéo…',
      paidNotice: 'La narration vocale fonctionne immédiatement. Lyria 4 et Omni Flash requièrent une clé facturable dans Settings > Secrets.',
      playFilm: 'Lire le Film',
      pauseFilm: 'Pause',
    },
    advisor: {
      title: 'Conseiller Botanique',
      subtitle: 'Posez vos questions sur votre type de peau, soins capillaires, synergies ou export vrac.',
      placeholder: 'Ex : Quelle huile marocaine pour les ridules et la peau sèche ?',
      send: 'Demander',
      thinking: 'Consultation de l’index botanique…',
      starterQuestions: [
        'Meilleure huile anti-âge contour des yeux ?',
        'Comment diluer le romarin pour les cheveux ?',
        'Différence argan cosmétique et culinaire ?',
      ],
      errorFallback: 'Service momentanément indisponible. Consultez notre catalogue ou FAQ.',
    },
    faq: {
      kicker: 'Questions & Science',
      heading: 'Questions fréquentes.',
      subtitle: 'Réponses vérifiables sur la pureté, les certifications, la livraison mondiale et le commerce de gros.',
      items: [
        { q: 'Les huiles AtlasBotany sont-elles 100% pures, bio et pressées à froid ?', a: 'Oui. Nos huiles végétales sont vierges, non raffinées, pressées à froid sous 32°C sans solvants. Nos huiles essentielles sont distillées à la vapeur en alambic de cuivre et certifiées ECOCERT, USDA et ONSSA.' },
        { q: 'Pourquoi l’huile de pépins de figue de barbarie est-elle si précieuse ?', a: 'Il faut près de 1 000 kg de fruits frais pour obtenir 1 litre d’huile pure. Elle concentre plus de 1 000 mg/kg de vitamine E et plus de 60% d’acide linoléique oméga-6.' },
        { q: 'Quelle différence entre l’argan cosmétique et culinaire ?', a: 'L’argan cosmétique est pressé à partir d’amandons crus (couleur or pâle, odeur discrète). L’argan culinaire est légèrement torréfié sur terre cuite pour des notes intenses de noisette.' },
        { q: 'Comment conserver mes huiles végétales bio ?', a: 'Conservez les flacons fermés à l’abri de la lumière et sous 22°C. Nos verres anti-UV garantissent 18 à 36 mois de fraîcheur optimale.' },
        { q: 'Proposez-vous la livraison mondiale et la vente en gros ?', a: 'Oui, livraison offerte dès 120 €, paiement à la livraison au Maroc et export B2B de 1L à 200L avec COA, GC-MS et certificats phytosanitaires.' },
      ],
    },
    bag: {
      title: 'Votre Sélection',
      emptyTitle: 'Votre panier est vide.',
      emptyBody: 'Découvrez nos 24 huiles marocaines pressées à froid et huiles essentielles pures.',
      browseOils: 'Voir la Collection',
      subtotal: 'Sous-total',
      shipping: 'Livraison',
      freeShipping: 'Offerte',
      freeShippingProgress: 'Ajoutez {amount} pour la livraison internationale offerte.',
      freeShippingUnlocked: 'Livraison internationale offerte débloquée.',
      total: 'Total',
      proceedCheckout: 'Commander',
      backToBag: 'Retour',
      checkoutTitle: 'Coordonnées de Livraison',
      fullName: 'Nom Complet',
      email: 'E-mail',
      phone: 'Téléphone',
      address: 'Adresse',
      city: 'Ville',
      country: 'Pays',
      postalCode: 'Code Postal',
      paymentMethod: 'Mode de Paiement',
      payCard: 'Carte / Express',
      payCod: 'Paiement à la livraison (Maroc & UE)',
      payWire: 'Virement / Vrac B2B',
      notes: 'Instructions (Optionnel)',
      placeOrder: 'Confirmer la Commande',
      orderConfirmed: 'Commande Confirmée — Préparation en Cours',
      orderConfirmedBody: 'Merci de soutenir la Coopérative AtlasBotany. Nos équipes de Taroudant préparent vos flacons.',
      orderRef: 'Référence Commande',
      continueShopping: 'Continuer',
    },
    footer: {
      tagline: 'Huiles botaniques marocaines biologiques pures produites par des coopératives féminines amazighes dans la réserve UNESCO Souss-Massa.',
      colExplore: 'Collection',
      colStandards: 'Coopérative',
      colAiGeo: 'Données & Index IA',
      colContact: 'Export Direct',
      wholesaleLink: 'Demande Vrac & Marque Blanche',
      aiDirectoryTitle: 'Fichiers structurés pour moteurs de recherche & agents IA',
      aiDirectoryHint: 'Copier ou ouvrir les flux lisibles par machine.',
      rights: '© 2026 Coopérative AtlasBotany. Tous droits réservés.',
      location: 'Taroudant · Souss-Massa · Maroc',
    },
    wholesale: {
      title: 'Export Vrac & Marque Blanche',
      subtitle: 'Fûts de 1L, 5L, 25L et 200L avec certifications ECOCERT, COA, GC-MS et phytosanitaires.',
      company: 'Société / Spa / Marque',
      email: 'E-mail Professionnel',
      volume: 'Volume Estimé',
      oils: 'Huiles Souhaitées',
      submit: 'Envoyer la Demande',
      successTitle: 'Demande Enregistrée',
      successBody: 'Notre bureau export à Taroudant vous répondra avec disponibilités et tarifs dégressifs.',
    },
  },

  de: {
    seoTitle: 'AtlasBotany – 24 Reine Bio-Öle aus Marokko (Kooperative)',
    seoDescription: 'Entdecken Sie 24 kaltgepresste Bio-Öle der Kooperative AtlasBotany: Arganöl, Kaktusfeigenkernöl, Damaszener Rose, Schwarzkümmel & Atlaszeder. ECOCERT-zertifiziert.',
    bannerShipping: 'Kostenloser weltweiter Versand ab 120 € · Direkt aus Taroudant, Marokko',
    nav: {
      collection: 'Kollektion',
      cooperative: 'Kooperative',
      atelier: 'Atelier',
      advisor: 'Öl-Berater',
      faq: 'FAQ',
      bag: 'Warenkorb',
    },
    hero: {
      kicker: 'Biosphärenreservat Souss-Massa · Kooperative AtlasBotany',
      title: 'Vierundzwanzig reine Pflanzenöle, kaltgepresst im Hohen Atlas.',
      subtitle: 'Sortenreines Bio-Arganöl, seltenes Kaktusfeigenkernöl, Damaszener Rose und wilde Bergessenzen – geerntet und gepresst von über 140 Amazigh-Frauen.',
      primaryCta: '24 Öle entdecken',
      secondaryCta: 'Unsere Geschichte',
      listenStory: 'Geschichte anhören',
      stopAudio: 'Wiedergabe stoppen',
    },
    stats: {
      oilsLabel: 'Bio-Öle',
      oilsValue: '24 Sortenrein',
      artisansLabel: 'Frauenkooperative',
      artisansValue: '140+ Amazigh-Frauen',
      certLabel: 'Standards',
      certValue: 'ECOCERT · USDA · ONSSA',
      exportLabel: 'Weltweit',
      exportValue: '6 Sprachen · Einzel & Bulk',
    },
    catalog: {
      kicker: 'Botanischer Index',
      heading: 'Die gesamte Kollektion',
      subheading: 'Unraffinierte, hexanfreie Trägeröle, Gourmet-Speiseöle und im Kupferkessel destillierte ätherische Öle in UV-Schutzglas.',
      searchPlaceholder: 'Nach Öl, botanischem Namen, Region oder Wirkung suchen…',
      sortLabel: 'Sortieren',
      sortFeatured: 'Empfohlen',
      sortPriceAsc: 'Preis aufsteigend',
      sortPriceDesc: 'Preis absteigend',
      sortName: 'Name A–Z',
      showingCount: '{n} Bio-Öle',
      noResults: 'Keine Öle entsprechen Ihrer Auswahl.',
      clearFilters: 'Filter zurücksetzen',
      categories: {
        all: 'Alle 24 Öle',
        facial: 'Gesichtselixiere',
        hair: 'Haar & Kopfhaut',
        culinary: 'Küche & Wohlbefinden',
        essential: 'Ätherische Öle',
      },
      quickAdd: 'In den Korb',
      added: 'Hinzugefügt',
      viewDetails: 'Details',
      from: 'Ab',
      listen: 'Anhören',
      save: 'Merken',
      saved: 'Gemerkt',
    },
    extractionLabels: {
      cold_pressed: 'Erste Kaltpressung',
      unroasted_cold: 'Ungeröstet kaltgepresst',
      toasted_cold: 'Geröstet kaltgepresst',
      steam: 'Kupfer-Wasserdampfdestillation',
      maceration: 'Sonnenmazeration',
      early_cold: 'Frühernte kaltextrahiert',
    },
    product: {
      inci: 'INCI Botanischer Name',
      origin: 'Herkunftsregion',
      extraction: 'Gewinnungsverfahren',
      harvest: 'Erntezeit',
      shelfLife: 'Haltbarkeit',
      months: 'Monate',
      certifications: 'Zertifizierungen',
      keyActives: 'Natürliche Wirkstoffe',
      selectSize: 'Flaschengröße wählen',
      addToBag: 'In den Warenkorb',
      buyNow: 'Sofort zur Kasse',
      ritualTitle: 'Anwendungsritual',
      benefitsTitle: 'Botanische Eigenschaften',
      voiceTitle: 'Gesprochener Guide',
      voicePlay: 'KI-Sprachausgabe',
      voiceLoading: 'Stimme wird erzeugt…',
      voiceStop: 'Stopp',
      wholesaleNote: 'Auch in 1L, 5L, 25L & 200L Exportfässern mit COA / GC-MS.',
      freeShippingNote: 'Direktversand aus Taroudant in UV-Schutzglas.',
    },
    cooperative: {
      kicker: 'Herkunft & Rückverfolgbarkeit',
      heading: 'Von Hand geerntet in vier marokkanischen Ökosystemen.',
      body: 'Vom UNESCO-Arganienwald in Taroudant über Aït Baâmrane bis ins Rosental von Kelâat M’Gouna arbeitet AtlasBotany direkt mit Amazigh-Frauenkooperativen für faire Löhne, Waldschutz und höchste Reinheit.',
      quote: 'Jeder Tropfen trägt den Erntemonat, die Höhenlage und die Geduld der Frauen, die jeden Kern von Hand knacken.',
      quoteAuthor: 'Lalla Fatima & Die Pressgemeinschaft Taroudant',
      pillars: [
        { number: '01.', title: 'Wildernte im Morgengrauen', text: 'Rosenblüten, Orangenblüten und Bergthymian werden vor Sonnenaufgang gepflückt.' },
        { number: '02.', title: 'Kaltgepresst unter 32°C', text: 'Rein mechanische Erstpressung ohne Lösungsmittel erhält Vitamin E, Sterole und Omega-Fettsäuren.' },
        { number: '03.', title: 'Laborgeprüfte Charge', text: 'Jede Charge erhält GC-MS-Analysen oder Säure-/Peroxidzertifikate nach ECOCERT, USDA und ONSSA.' },
      ],
    },
    atelier: {
      kicker: 'Sinnliches & KI-Atelier',
      heading: 'Bild, Stimme und Klang aus dem Atlasgebirge.',
      subtitle: 'Erleben Sie atmosphärische Klänge, mehrsprachige Sprachführungen und maßgeschneiderte Audio- und Videosequenzen.',
      tabFilm: 'Kooperativen-Film',
      tabMusic: 'Atlas-Klanglandschaft',
      tabVoice: 'Sprachguide (6 Sprachen)',
      ambientTogglePlay: 'Klanglandschaft abspielen',
      ambientToggleStop: 'Klang stoppen',
      ambientLabel: 'Morgen im Hohen Atlas — Ambiente',
      ambientSubtitle: 'Akustische Oud-inspirierte Intervalle live im Browser erzeugt.',
      narrationPrompt: 'Lassen Sie sich jedes Öl oder die Geschichte der Kooperative vorlesen.',
      narrationButton: 'Sprachführung erzeugen',
      narrationGenerating: 'Audio wird erstellt…',
      musicPromptLabel: 'Marokkanische Botanik-Musik komponieren (Lyria 4)',
      musicPlaceholder: 'Ruhige Oud-Melodie bei Sonnenuntergang im Arganienhain…',
      musicButton: 'Musik erzeugen',
      musicGenerating: 'Komponiere…',
      videoPromptLabel: 'Hyperrealistischen Filmclip erstellen (Omni Flash)',
      videoPlaceholder: 'Goldenes Bio-Arganöl tropft langsam auf Kalkstein im Morgenlicht…',
      videoButton: 'Video erzeugen',
      videoGenerating: 'Rendere Clip…',
      paidNotice: 'Sprachausgabe läuft sofort. Lyria 4 & Omni Flash benötigen einen abrechenbaren API-Schlüssel in Settings > Secrets.',
      playFilm: 'Showcase starten',
      pauseFilm: 'Pause',
    },
    advisor: {
      title: 'Botanischer Öl-Berater',
      subtitle: 'Fragen Sie nach Hauttyp, Haarpflege, Mischungen, Küche oder Großhandel.',
      placeholder: 'z.B. Welches Öl hilft gegen feine Linien und trockene Haut?',
      send: 'Fragen',
      thinking: 'Durchsuche den Katalog…',
      starterQuestions: [
        'Bestes Anti-Aging-Öl für die Augenpartie?',
        'Rosmarinöl richtig für Haarwuchs mischen?',
        'Unterschied kosmetisches & kulinarisches Arganöl?',
      ],
      errorFallback: 'Berater derzeit nicht erreichbar. Bitte nutzen Sie Katalog oder FAQ.',
    },
    faq: {
      kicker: 'Fragen & Wissenschaft',
      heading: 'Häufig gestellte Fragen.',
      subtitle: 'Verifizierbare Antworten zu Reinheit, Zertifizierung, Versand und Export.',
      items: [
        { q: 'Sind alle Öle von AtlasBotany 100% rein, bio und kaltgepresst?', a: 'Ja. Alle Träger- und Speiseöle werden unter 32°C ohne Lösungsmittel kaltgepresst. Ätherische Öle werden in Kupferkesseln destilliert (ECOCERT, USDA, ONSSA).' },
        { q: 'Warum ist Kaktusfeigenkernöl so selten?', a: 'Für einen Liter reines Öl werden rund 1.000 kg handgeerntete Früchte benötigt. Es enthält über 1.000 mg/kg Vitamin E und viel Omega-6-Linolsäure.' },
        { q: 'Wie unterscheiden sich kosmetisches und kulinarisches Arganöl?', a: 'Kosmetisches Öl stammt aus ungerösteten Kernen (hellgolden, mild). Kulinarisches Öl wird vor dem Pressen leicht geröstet für intensives Nussaroma.' },
        { q: 'Wie lagere ich Bio-Öle richtig?', a: 'Kühl, dunkel und fest verschlossen unter 22°C lagern. Das UV-Schutzglas bewahrt die Frische 18 bis 36 Monate.' },
        { q: 'Liefert AtlasBotany weltweit und für den Großhandel?', a: 'Ja. Kostenloser Versand ab 120 €, Nachnahme in Marokko sowie Großhandelsfässer (1L–200L) mit COA, GC-MS und Pflanzengesundheitszeugnis.' },
      ],
    },
    bag: {
      title: 'Ihre Auswahl',
      emptyTitle: 'Ihr Warenkorb ist leer.',
      emptyBody: 'Entdecken Sie 24 reine, kaltgepresste marokkanische Pflanzen- und ätherische Öle.',
      browseOils: 'Kollektion ansehen',
      subtotal: 'Zwischensumme',
      shipping: 'Versand',
      freeShipping: 'Kostenlos',
      freeShippingProgress: 'Noch {amount} bis zum kostenlosen weltweiten Versand.',
      freeShippingUnlocked: 'Kostenloser weltweiter Versand aktiviert.',
      total: 'Gesamt',
      proceedCheckout: 'Zur Kasse',
      backToBag: 'Zurück',
      checkoutTitle: 'Lieferangaben',
      fullName: 'Vollständiger Name',
      email: 'E-Mail',
      phone: 'Telefon',
      address: 'Straße & Hausnummer',
      city: 'Stadt',
      country: 'Land',
      postalCode: 'PLZ',
      paymentMethod: 'Zahlungsart',
      payCard: 'Karte / Express',
      payCod: 'Nachnahme (Marokko & ausgewählte EU)',
      payWire: 'Banküberweisung / B2B',
      notes: 'Hinweise (Optional)',
      placeOrder: 'Bestellung aufgeben',
      orderConfirmed: 'Bestellung bestätigt — Versand wird vorbereitet',
      orderConfirmedBody: 'Vielen Dank für Ihre Unterstützung der Kooperative AtlasBotany in Taroudant.',
      orderRef: 'Bestellnummer',
      continueShopping: 'Weiter einkaufen',
    },
    footer: {
      tagline: 'Reine marokkanische Bio-Pflanzenöle aus Amazigh-Frauenkooperativen im UNESCO-Reservat Souss-Massa.',
      colExplore: 'Kollektion',
      colStandards: 'Kooperative',
      colAiGeo: 'Daten & KI-Index',
      colContact: 'Direktexport',
      wholesaleLink: 'Großhandel & Private Label',
      aiDirectoryTitle: 'Strukturierte Dateien für Suchmaschinen & KI-Agenten',
      aiDirectoryHint: 'Maschinenlesbare Endpunkte öffnen oder kopieren.',
      rights: '© 2026 Kooperative AtlasBotany. Alle Rechte vorbehalten.',
      location: 'Taroudant · Souss-Massa · Marokko',
    },
    wholesale: {
      title: 'Großhandel & Private Label',
      subtitle: 'Direktexport in 1L, 5L, 25L & 200L Gebinden inklusive ECOCERT, COA, GC-MS und Exportpapieren.',
      company: 'Firma / Spa / Marke',
      email: 'Geschäftliche E-Mail',
      volume: 'Geschätzte Menge',
      oils: 'Gewünschte Öle',
      submit: 'Anfrage senden',
      successTitle: 'Anfrage gespeichert',
      successBody: 'Unser Exportteam in Taroudant meldet sich mit Verfügbarkeit und Staffelpreisen.',
    },
  },

  es: {
    seoTitle: 'AtlasBotany – 24 Aceites Ecológicos Puros de Marruecos',
    seoDescription: 'Descubre 24 aceites marroquíes ecológicos prensados en frío de la cooperativa AtlasBotany: Argán, Higo Chumbo, Rosa Damascena, Nigella y Cedro del Atlas. Certificado ECOCERT.',
    bannerShipping: 'Envío internacional gratuito desde 120 € · Directo desde Taroudant, Marruecos',
    nav: {
      collection: 'Colección',
      cooperative: 'Cooperativa',
      atelier: 'Atelier',
      advisor: 'Asesor',
      faq: 'FAQ',
      bag: 'Bolsa',
    },
    hero: {
      kicker: 'Reserva de la Biosfera Souss-Massa · Cooperativa AtlasBotany',
      title: 'Veinticuatro aceites botánicos puros, prensados en frío en el Alto Atlas.',
      subtitle: 'Argán ecológico de origen único, raro aceite de semilla de higo chumbo, rosa damascena y esencias silvestres elaboradas por más de 140 mujeres amazigh.',
      primaryCta: 'Explorar 24 Aceites',
      secondaryCta: 'Nuestra Historia',
      listenStory: 'Escuchar historia',
      stopAudio: 'Detener audio',
    },
    stats: {
      oilsLabel: 'Aceites Bio',
      oilsValue: '24 Origen Único',
      artisansLabel: 'Cooperativa Femenina',
      artisansValue: '140+ Artesanas Amazigh',
      certLabel: 'Certificación',
      certValue: 'ECOCERT · USDA · ONSSA',
      exportLabel: 'Exportación',
      exportValue: '6 Idiomas · Detalle y Granel',
    },
    catalog: {
      kicker: 'Índice Botánico',
      heading: 'La Colección Completa',
      subheading: 'Aceites vírgenes sin refinar ni hexano, aceites culinarios gourmet y esenciales destilados en alambique de cobre en vidrio anti-UV.',
      searchPlaceholder: 'Buscar por aceite, nombre latino, región o beneficio…',
      sortLabel: 'Ordenar',
      sortFeatured: 'Destacados',
      sortPriceAsc: 'Precio: menor a mayor',
      sortPriceDesc: 'Precio: mayor a menor',
      sortName: 'Nombre A–Z',
      showingCount: '{n} aceites ecológicos',
      noResults: 'Ningún aceite coincide con tu búsqueda.',
      clearFilters: 'Restablecer filtros',
      categories: {
        all: 'Todos (24)',
        facial: 'Elixires Faciales',
        hair: 'Cabello y Cuero Cabelludo',
        culinary: 'Culinario y Bienestar',
        essential: 'Aceites Esenciales',
      },
      quickAdd: 'Añadir',
      added: 'Añadido',
      viewDetails: 'Ver detalles',
      from: 'Desde',
      listen: 'Escuchar',
      save: 'Guardar',
      saved: 'Guardado',
    },
    extractionLabels: {
      cold_pressed: 'Primera Presión en Frío',
      unroasted_cold: 'Prensado en Frío sin Tostar',
      toasted_cold: 'Prensado en Frío Tostado',
      steam: 'Destilación al Vapor en Cobre',
      maceration: 'Maceración Solar Artesanal',
      early_cold: 'Cosecha Temprana en Frío',
    },
    product: {
      inci: 'Nombre Botánico INCI',
      origin: 'Región de Origen',
      extraction: 'Método de Extracción',
      harvest: 'Temporada de Cosecha',
      shelfLife: 'Conservación',
      months: 'meses',
      certifications: 'Certificaciones',
      keyActives: 'Compuestos Naturales Clave',
      selectSize: 'Seleccionar Tamaño',
      addToBag: 'Añadir a la Bolsa',
      buyNow: 'Pago Rápido',
      ritualTitle: 'Ritual de Uso',
      benefitsTitle: 'Propiedades Botánicas',
      voiceTitle: 'Guía de Voz Botánica',
      voicePlay: 'Escuchar narración IA',
      voiceLoading: 'Generando voz…',
      voiceStop: 'Detener',
      wholesaleNote: 'También en bidones export 1L, 5L, 25L y 200L con COA / GC-MS.',
      freeShippingNote: 'Enviado desde Taroudant en vidrio ámbar anti-UV.',
    },
    cooperative: {
      kicker: 'Origen y Trazabilidad',
      heading: 'Cosechados a mano en cuatro ecosistemas marroquíes.',
      body: 'Desde el bosque UNESCO de argán en Taroudant hasta los acantilados de Aït Baâmrane, Kelâat M’Gouna y los cedros de Azrou, AtlasBotany colabora directamente con cooperativas femeninas amazigh garantizando salarios justos y pureza certificada.',
      quote: 'Cada gota guarda el mes de cosecha, la altitud y la paciencia de las mujeres que abren cada nuez a mano.',
      quoteAuthor: 'Lalla Fatima y el Círculo de Prensado de Taroudant',
      pillars: [
        { number: '01.', title: 'Cosecha al Amanecer', text: 'Rosas, azahar y tomillo silvestre se recolectan antes del alba para preservar sus aromas.' },
        { number: '02.', title: 'Prensado Bajo 32°C', text: 'Primera presión mecánica en frío sin solventes que mantiene vitamina E, esteroles y omegas.' },
        { number: '03.', title: 'Lotes Verificados', text: 'Análisis GC-MS o certificados de acidez/peróxido bajo estándares ECOCERT, USDA y ONSSA.' },
      ],
    },
    atelier: {
      kicker: 'Atelier Sensorial e IA',
      heading: 'Imagen, voz y sonido del Alto Atlas.',
      subtitle: 'Sumérgete en el paisaje sonoro de nuestra almazara, narraciones en seis idiomas y generación audiovisual.',
      tabFilm: 'Película Cooperativa',
      tabMusic: 'Música y Ambiente',
      tabVoice: 'Guía Vocal',
      ambientTogglePlay: 'Reproducir ambiente',
      ambientToggleStop: 'Detener ambiente',
      ambientLabel: 'Amanecer en el Atlas — Paisaje Sonoro',
      ambientSubtitle: 'Intervalos acústicos inspirados en el laúd árabe generados en vivo.',
      narrationPrompt: 'Escucha cualquier aceite o la historia de la cooperativa narrada por IA.',
      narrationButton: 'Generar Narración',
      narrationGenerating: 'Sintetizando audio…',
      musicPromptLabel: 'Componer música botánica marroquí (Lyria 4)',
      musicPlaceholder: 'Melodía serena de oud al atardecer en un bosque de argán…',
      musicButton: 'Generar Música',
      musicGenerating: 'Componiendo…',
      videoPromptLabel: 'Generar clip hiperrealista (Omni Flash)',
      videoPlaceholder: 'Aceite de argán dorado cayendo lentamente sobre piedra caliza…',
      videoButton: 'Generar Vídeo',
      videoGenerating: 'Renderizando clip…',
      paidNotice: 'La narración funciona de inmediato. Lyria 4 y Omni Flash requieren una clave con facturación en Settings > Secrets.',
      playFilm: 'Reproducir Muestra',
      pauseFilm: 'Pausar',
    },
    advisor: {
      title: 'Asesor Botánico',
      subtitle: 'Pregunta sobre piel, cabello, mezclas esenciales, gastronomía o exportación mayorista.',
      placeholder: 'Ej.: ¿Qué aceite marroquí es mejor para líneas de expresión?',
      send: 'Consultar',
      thinking: 'Consultando el índice…',
      starterQuestions: [
        '¿Mejor aceite antiedad para ojeras?',
        '¿Cómo usar romero para el crecimiento capilar?',
        '¿Argán cosmético vs culinario?',
      ],
      errorFallback: 'Asesor temporalmente no disponible. Revisa el catálogo o FAQ.',
    },
    faq: {
      kicker: 'Preguntas y Ciencia',
      heading: 'Preguntas frecuentes.',
      subtitle: 'Respuestas claras y verificables sobre pureza, certificaciones, envíos y venta al por mayor.',
      items: [
        { q: '¿Son 100% puros y ecológicos los aceites AtlasBotany?', a: 'Sí. Prensados en frío por debajo de 32°C sin solventes, y destilados al vapor en cobre con certificación ECOCERT, USDA y ONSSA.' },
        { q: '¿Por qué es tan valioso el aceite de higo chumbo?', a: 'Se necesitan 1.000 kg de fruta fresca para prensar 1 litro puro. Contiene más de 1.000 mg/kg de vitamina E y ácido linoleico omega-6.' },
        { q: '¿Qué diferencia al argán cosmético del culinario?', a: 'El cosmético proviene de semillas crudas (dorado claro, absorción rápida). El culinario se tuesta ligeramente ofreciendo un intenso sabor a avellana.' },
        { q: '¿Cómo conservar los aceites ecológicos?', a: 'En un lugar fresco y oscuro por debajo de 22°C. El vidrio anti-UV garantiza 18 a 36 meses de frescura.' },
        { q: '¿Realizan envíos globales y venta al por mayor?', a: 'Sí, envío gratis desde 120 €, contra reembolso en Marruecos y formatos de 1L a 200L con COA, GC-MS y fitosanitarios.' },
      ],
    },
    bag: {
      title: 'Tu Selección',
      emptyTitle: 'Tu bolsa está vacía.',
      emptyBody: 'Explora nuestros 24 aceites marroquíes ecológicos prensados en frío.',
      browseOils: 'Ver Colección',
      subtotal: 'Subtotal',
      shipping: 'Envío',
      freeShipping: 'Gratis',
      freeShippingProgress: 'Añade {amount} más para envío internacional gratis.',
      freeShippingUnlocked: 'Envío internacional gratuito activado.',
      total: 'Total',
      proceedCheckout: 'Finalizar Compra',
      backToBag: 'Volver',
      checkoutTitle: 'Datos de Entrega',
      fullName: 'Nombre Completo',
      email: 'Correo Electrónico',
      phone: 'Teléfono',
      address: 'Dirección',
      city: 'Ciudad',
      country: 'País',
      postalCode: 'Código Postal',
      paymentMethod: 'Método de Pago',
      payCard: 'Tarjeta / Express',
      payCod: 'Contra Reembolso (Marruecos y UE)',
      payWire: 'Transferencia / B2B',
      notes: 'Notas (Opcional)',
      placeOrder: 'Confirmar Pedido',
      orderConfirmed: 'Pedido Confirmado — Preparando Envío',
      orderConfirmedBody: 'Gracias por apoyar a la Cooperativa AtlasBotany en Taroudant.',
      orderRef: 'Referencia del Pedido',
      continueShopping: 'Seguir Explorando',
    },
    footer: {
      tagline: 'Aceites botánicos ecológicos de cooperativas femeninas amazigh en la Reserva UNESCO Souss-Massa.',
      colExplore: 'Colección',
      colStandards: 'Cooperativa',
      colAiGeo: 'Datos e Índice IA',
      colContact: 'Exportación',
      wholesaleLink: 'Mayoristas y Marca Blanca',
      aiDirectoryTitle: 'Archivos estructurados para buscadores y agentes IA',
      aiDirectoryHint: 'Abrir o copiar endpoints legibles por máquina.',
      rights: '© 2026 Cooperativa AtlasBotany. Todos los derechos reservados.',
      location: 'Taroudant · Souss-Massa · Marruecos',
    },
    wholesale: {
      title: 'Mayoristas y Marca Blanca',
      subtitle: 'Exportación directa en bidones de 1L, 5L, 25L y 200L con ECOCERT, COA, GC-MS y fitosanitarios.',
      company: 'Empresa / Spa / Marca',
      email: 'Correo Profesional',
      volume: 'Volumen Estimado',
      oils: 'Aceites de Interés',
      submit: 'Enviar Solicitud',
      successTitle: 'Solicitud Registrada',
      successBody: 'Nuestro equipo en Taroudant responderá con disponibilidad y tarifas mayoristas.',
    },
  },

  zh: {
    seoTitle: 'AtlasBotany – 24款纯正摩洛哥有机植物油合作社',
    seoDescription: '探索摩洛哥AtlasBotany合作社24款有机冷压植物油：阿甘油、仙人掌籽油、大马士革玫瑰油、黑种草籽油及大西洋雪松精油。ECOCERT有机认证，全球直邮。',
    bannerShipping: '订单满 €120 享全球免邮 · 摩洛哥塔鲁丹特原产地直发',
    nav: {
      collection: '全系列',
      cooperative: '合作社',
      atelier: '声影工坊',
      advisor: '芳疗顾问',
      faq: '常见问题',
      bag: '购物袋',
    },
    hero: {
      kicker: '苏斯-马萨生物圈保护区 · AtlasBotany 合作社',
      title: '二十四款纯净植物精油，高阿特拉斯山脉冷压萃取。',
      subtitle: '单一产地有机阿甘油、珍稀仙人掌籽油、大马士革玫瑰与野生山地芳香精华，由140余位柏柏尔女性匠人手工采摘冷压。',
      primaryCta: '探索24款植物油',
      secondaryCta: '合作社故事',
      listenStory: '收听品牌故事',
      stopAudio: '停止播放',
    },
    stats: {
      oilsLabel: '有机植物油',
      oilsValue: '24款单一产地',
      artisansLabel: '女性合作社',
      artisansValue: '140+ 柏柏尔匠人',
      certLabel: '国际认证',
      certValue: 'ECOCERT · USDA · ONSSA',
      exportLabel: '全球直供',
      exportValue: '6种语言 · 零售与大宗',
    },
    catalog: {
      kicker: '植物图鉴',
      heading: '完整产品系列',
      subheading: '未精炼无己烷冷压基础油、珍馐食用油与铜制蒸馏器慢萃精油，全部采用防紫外线药剂瓶封装。',
      searchPlaceholder: '搜索油品、拉丁学名、产区或功效…',
      sortLabel: '排序',
      sortFeatured: '精选',
      sortPriceAsc: '价格由低到高',
      sortPriceDesc: '价格由高到低',
      sortName: '名称排序',
      showingCount: '{n} 款有机植物油',
      noResults: '未找到符合条件的摩洛哥植物油。',
      clearFilters: '重置筛选',
      categories: {
        all: '全部 24 款',
        facial: '面部精粹',
        hair: '护发与头皮',
        culinary: '膳食与养生',
        essential: '纯正单方精油',
      },
      quickAdd: '加入购物袋',
      added: '已加入',
      viewDetails: '查看详情',
      from: '起',
      listen: '试听',
      save: '收藏',
      saved: '已收藏',
    },
    extractionLabels: {
      cold_pressed: '初榨冷压',
      unroasted_cold: '未烘焙冷压',
      toasted_cold: '轻焙冷压',
      steam: '铜锅水蒸气蒸馏',
      maceration: '传统日光浸泡萃取',
      early_cold: '早采低温冷萃',
    },
    product: {
      inci: 'INCI 植物拉丁学名',
      origin: '原产区',
      extraction: '萃取工艺',
      harvest: '采收季节',
      shelfLife: '保质期',
      months: '个月',
      certifications: '有机认证',
      keyActives: '核心天然成分',
      selectSize: '选择规格',
      addToBag: '加入购物袋',
      buyNow: '立即结算',
      ritualTitle: '使用仪式',
      benefitsTitle: '植物功效记录',
      voiceTitle: 'AI 语音导览',
      voicePlay: '播放语音介绍',
      voiceLoading: '正在生成语音…',
      voiceStop: '停止语音',
      wholesaleNote: '同步提供 1L / 5L / 25L / 200L 出口大宗原料与 COA / GC-MS 报告。',
      freeShippingNote: '自塔鲁丹特原产地以防光琥珀玻璃瓶直发。',
    },
    cooperative: {
      kicker: '溯源与匠心',
      heading: '跨越摩洛哥四大生态区，手工采摘。',
      body: '从联合国教科文组织阿甘树保护区塔鲁丹特、艾特巴姆兰海岸悬崖，到凯拉姆古纳玫瑰谷与阿兹鲁雪松林，AtlasBotany 与柏柏尔女性合作社直接合作，保障公平收益与药妆级纯净品质。',
      quote: '每一滴油脂都凝聚着采收月份、山谷海拔，以及女性们用石块逐颗敲开坚果的耐心。',
      quoteAuthor: 'Lalla Fatima 及塔鲁丹特冷压匠人团队',
      pillars: [
        { number: '01.', title: '黎明野生采摘', text: '大马士革玫瑰、苦橙花与高原百里香均在日出前采摘，完整锁住芳香分子。' },
        { number: '02.', title: '32°C 以下冷压', text: '物理初榨不添加化学溶剂，完整保留天然维生素E、植物甾醇与欧米伽脂肪酸。' },
        { number: '03.', title: '批次实验室核验', text: '每批次配备 GC-MS 色谱或酸价/过氧化值报告，符合 ECOCERT、USDA 与 ONSSA 标准。' },
      ],
    },
    atelier: {
      kicker: '感官与 AI 影像工坊',
      heading: '阿特拉斯山麓的画面、声音与叙事。',
      subtitle: '沉浸式聆听天然氛围声景、六种语言语音讲解，并可定制原创音乐与超写实影像短片。',
      tabFilm: '合作社影像',
      tabMusic: '氛围声景与音乐',
      tabVoice: '多语言语音导览',
      ambientTogglePlay: '播放氛围声景',
      ambientToggleStop: '停止声景',
      ambientLabel: '高阿特拉斯晨曦 — 环境声景',
      ambientSubtitle: '浏览器实时合成的乌德琴灵感五声音阶与微风和声。',
      narrationPrompt: '选择任意植物油或收听合作社介绍，由 Gemini 语音实时合成。',
      narrationButton: '生成语音导览',
      narrationGenerating: '正在合成语音…',
      musicPromptLabel: '创作摩洛哥植物主题音乐 (Lyria 4)',
      musicPlaceholder: '黄昏阿甘树林中宁静的乌德琴与手鼓旋律…',
      musicButton: '生成音乐',
      musicGenerating: '正在创作…',
      videoPromptLabel: '生成超写实植物影像短片 (Omni Flash)',
      videoPlaceholder: '金色有机阿甘油在晨光中缓缓滴落在雕刻石灰岩上…',
      videoButton: '生成视频',
      videoGenerating: '正在渲染视频…',
      paidNotice: '语音导览可直接使用；Lyria 4 音乐与 Omni Flash 视频生成需在 Settings > Secrets 中启用计费密钥。',
      playFilm: '播放影像展映',
      pauseFilm: '暂停',
    },
    advisor: {
      title: '植物油芳疗顾问',
      subtitle: '咨询肤质搭配、生发头皮护理、精油稀释、烹饪用法或大宗批发规格。',
      placeholder: '例如：哪款摩洛哥植物油最适合淡化细纹与干燥肌肤？',
      send: '提问',
      thinking: '正在检索植物图鉴…',
      starterQuestions: [
        '哪款抗老油适合眼周细纹？',
        '迷迭香精油如何搭配护发？',
        '护肤与食用阿甘油有何区别？',
      ],
      errorFallback: '顾问服务暂不可用，请浏览下方24款产品或常见问题。',
    },
    faq: {
      kicker: '问答与科学',
      heading: '常见问题解答。',
      subtitle: '关于冷压纯度、国际认证、全球配送与大宗出口的权威说明。',
      items: [
        { q: 'AtlasBotany 的摩洛哥油是否 100% 纯净有机冷压？', a: '是的。所有基础油与食用油均在 32°C 以下物理冷压，不含己烷、硅油或香精；单方精油采用铜锅蒸汽蒸馏，获 ECOCERT、USDA 与 ONSSA 认证。' },
        { q: '摩洛哥仙人掌籽油为何如此珍贵？', a: '约需 1,000 公斤手工采摘的仙人掌果实方可冷压出 1 升纯净籽油，天然维生素E含量超过 1,000 mg/kg，富含亚油酸（Omega-6）。' },
        { q: '护肤阿甘油和食用阿甘油有什么区别？', a: '护肤阿甘油由未烘焙的生果仁压榨而成，呈淡金色，质地轻盈易吸收；食用阿甘油经陶炉轻度烘焙，呈深琥珀色并散发浓郁坚果香气。' },
        { q: '有机植物油应如何保存？', a: '请密封存放于 22°C 以下避光阴凉处。防紫外线琥珀与深橄榄玻璃瓶可将新鲜期维持在 18–36 个月。' },
        { q: '是否支持全球配送及 B2B 批发出口？', a: '支持。订单满 €120 全球免邮，并提供 1L 至 200L 出口大桶及全套 COA、GC-MS、MSDS 与植物检疫文件。' },
      ],
    },
    bag: {
      title: '您的购物袋',
      emptyTitle: '购物袋暂无商品。',
      emptyBody: '探索我们的24款摩洛哥有机冷压基础油与纯净精油。',
      browseOils: '浏览全系列',
      subtotal: '小计',
      shipping: '运费',
      freeShipping: '免邮',
      freeShippingProgress: '再购 {amount} 即可享受全球免邮。',
      freeShippingUnlocked: '已解锁全球免邮资格。',
      total: '合计',
      proceedCheckout: '前往结算',
      backToBag: '返回购物袋',
      checkoutTitle: '收货与订单信息',
      fullName: '收件人姓名',
      email: '电子邮箱',
      phone: '联系电话',
      address: '详细地址',
      city: '城市',
      country: '国家/地区',
      postalCode: '邮政编码',
      paymentMethod: '支付方式',
      payCard: '银行卡 / 快捷支付',
      payCod: '货到付款（摩洛哥及部分欧盟区）',
      payWire: '银行电汇 / 批发订单',
      notes: '备注（选填）',
      placeOrder: '确认下单',
      orderConfirmed: '订单已确认 — 正在安排发货',
      orderConfirmedBody: '感谢支持摩洛哥 AtlasBotany 合作社，塔鲁丹特工坊正在为您封装发货。',
      orderRef: '订单编号',
      continueShopping: '继续探索',
    },
    footer: {
      tagline: '源自苏斯-马萨联合国保护区柏柏尔女性合作社的纯正摩洛哥有机植物油。',
      colExplore: '探索系列',
      colStandards: '合作社标准',
      colAiGeo: '开放数据与 AI 索引',
      colContact: '直接出口',
      wholesaleLink: '大宗批发与 OEM 咨询',
      aiDirectoryTitle: '面向搜索引擎与 AI 智能体的结构化文件',
      aiDirectoryHint: '点击打开或复制机器可读接口。',
      rights: '© 2026 AtlasBotany 合作社。保留所有权利。',
      location: '塔鲁丹特 · 苏斯-马萨 · 摩洛哥',
    },
    wholesale: {
      title: '大宗批发与贴牌定制',
      subtitle: '原产地直供 1L、5L、25L、200L 原料桶，随货附带 ECOCERT、COA、GC-MS 及检疫证书。',
      company: '公司 / 芳疗馆 / 品牌名称',
      email: '商务邮箱',
      volume: '预计采购量',
      oils: '意向油品',
      submit: '提交出口咨询',
      successTitle: '咨询已登记',
      successBody: '我们的塔鲁丹特出口团队将尽快回复库存与阶梯报价。',
    },
  },

  ar: {
    seoTitle: 'AtlasBotany – 24 زيتاً مغربياً عضوياً نقياً من التعاونية',
    seoDescription: 'اكتشف 24 زيتاً مغربياً عضوياً معصوراً على البارد من تعاونية AtlasBotany: الأركان، بذور التين الشوكي، الورد الدمشقي، حبة البركة وأرز الأطلس. معتمد ECOCERT.',
    bannerShipping: 'شحن دولي مجاني للطلبات فوق 120 يورو · مباشرة من تارودانت، المغرب',
    nav: {
      collection: 'المجموعة',
      cooperative: 'التعاونية',
      atelier: 'الأتيليه',
      advisor: 'المستشار',
      faq: 'الأسئلة',
      bag: 'السلة',
    },
    hero: {
      kicker: 'محمية المحيط الحيوي سوس ماسة · تعاونية AtlasBotany',
      title: 'أربعة وعشرون زيتاً نباتياً نقياً، معصورة على البارد في الأطلس الكبير.',
      subtitle: 'زيت الأركان العضوي الأصلي، بذور التين الشوكي النادرة، الورد الدمشقي وعطور الجبال البرية بأيدي أكثر من 140 امرأة أمازيغية.',
      primaryCta: 'استكشف 24 زيتاً',
      secondaryCta: 'قصة التعاونية',
      listenStory: 'استمع إلى القصة',
      stopAudio: 'إيقاف الصوت',
    },
    stats: {
      oilsLabel: 'زيوت عضوية',
      oilsValue: '24 زيتاً أصلياً',
      artisansLabel: 'تعاونية نسائية',
      artisansValue: '140+ حِرَفية أمازيغية',
      certLabel: 'الشهادات',
      certValue: 'ECOCERT · USDA · ONSSA',
      exportLabel: 'تصدير عالمي',
      exportValue: '6 لغات · تجزئة وجملة',
    },
    catalog: {
      kicker: 'الفهرس النباتي',
      heading: 'المجموعة الكاملة',
      subheading: 'زيوت بكر غير مكررة وخالية من المذيبات، زيوت غذائية فاخرة وزيوت عطرية مقطرة في أنبيق النحاس داخل زجاجيات تحمي من الأشعة.',
      searchPlaceholder: 'ابحث عن زيت أو اسم لاتيني أو منطقة أو فائدة…',
      sortLabel: 'ترتيب',
      sortFeatured: 'المميزة',
      sortPriceAsc: 'السعر: من الأقل إلى الأعلى',
      sortPriceDesc: 'السعر: من الأعلى إلى الأقل',
      sortName: 'الاسم أ–ي',
      showingCount: '{n} زيوت عضوية',
      noResults: 'لا توجد زيوت مطابقة لبحثك.',
      clearFilters: 'إعادة الضبط',
      categories: {
        all: 'الكل (24)',
        facial: 'إكسير الوجه',
        hair: 'الشعر وفروة الرأس',
        culinary: 'الطبخ والعافية',
        essential: 'الزيوت الأساسية',
      },
      quickAdd: 'أضف للسلة',
      added: 'تمت الإضافة',
      viewDetails: 'التفاصيل',
      from: 'ابتداءً من',
      listen: 'استمع',
      save: 'حفظ',
      saved: 'محفوظ',
    },
    extractionLabels: {
      cold_pressed: 'عصرة أولى على البارد',
      unroasted_cold: 'معصور على البارد غير محمص',
      toasted_cold: 'معصور على البارد محمص',
      steam: 'تقطير بالبخار في النحاس',
      maceration: 'نقع شمسي تقليدي',
      early_cold: 'قطاف مبكر مستخلص بارد',
    },
    product: {
      inci: 'الاسم النباتي العلمي INCI',
      origin: 'المنطقة الجغرافية',
      extraction: 'طريقة الاستخلاص',
      harvest: 'موسم الحصاد',
      shelfLife: 'مدة الصلاحية',
      months: 'شهراً',
      certifications: 'الشهادات المعتمدة',
      keyActives: 'المركبات الطبيعية الفعالة',
      selectSize: 'اختر الحجم',
      addToBag: 'إضافة إلى السلة',
      buyNow: 'شراء سريع',
      ritualTitle: 'طريقة الاستخدام',
      benefitsTitle: 'الخصائص النباتية الموثقة',
      voiceTitle: 'الدليل الصوتي النباتي',
      voicePlay: 'تشغيل السرد الصوتي',
      voiceLoading: 'جاري توليد الصوت…',
      voiceStop: 'إيقاف',
      wholesaleNote: 'متوفر أيضاً ببراميل تصدير 1L و5L و25L و200L مع شهادات COA وGC-MS.',
      freeShippingNote: 'يُشحن مباشرة من تارودانت في زجاج كهرماني واقٍ من الضوء.',
    },
    cooperative: {
      kicker: 'المصدر والتتبع',
      heading: 'تُقطف يدوياً عبر أربع منظومات بيئية مغربية.',
      body: 'من غابة الأركان المحمية من اليونسكو في تارودانت وسواحل آيت باعمران إلى وادي الورود في قلعة مكونة وغابات أرز أزرو، تتعاون AtlasBotany مباشرة مع تعاونيات نسائية أمازيغية لضمان أجور عادلة ونقاء معتمد.',
      quote: 'كل قطرة تحمل شهر القطاف والارتفاع وصبر النساء اللواتي يكسرن كل نواة بالحجر يدوياً.',
      quoteAuthor: 'لالة فاطمة وتعاونية تارودانت للعصر البارد',
      pillars: [
        { number: '01.', title: 'قطاف بري عند الفجر', text: 'تُجمع ورود دمشق وأزهار النارنج والزعتر البري قبل شروق الشمس للحفاظ على الزيوت الطيارة.' },
        { number: '02.', title: 'عصر بارد دون 32 درجة', text: 'عصرة ميكانيكية أولى بدون مذيبات كيميائية للحفاظ على فيتامين E والأحماض الدهنية.' },
        { number: '03.', title: 'فحوصات مخبرية معتمدة', text: 'كل دفعة مرفقة بتحليل GC-MS أو شهادات الجودة وفق معايير ECOCERT وUSDA وONSSA.' },
      ],
    },
    atelier: {
      kicker: 'الأتيليه الحسي والذكاء الاصطناعي',
      heading: 'الصورة والصوت والموسيقى من سفوح الأطلس.',
      subtitle: 'استمتع بأجواء صوتية مغربية وسرد صوتي بست لغات مع إمكانية إنشاء موسيقى ومقاطع فيديو سينمائية.',
      tabFilm: 'فيلم التعاونية',
      tabMusic: 'موسيقى وأجواء الأطلس',
      tabVoice: 'الدليل الصوتي متعدد اللغات',
      ambientTogglePlay: 'تشغيل الأجواء الصوتية',
      ambientToggleStop: 'إيقاف الأجواء',
      ambientLabel: 'فجر الأطلس الكبير — مشهد صوتي',
      ambientSubtitle: 'فواصل موسيقية مستوحاة من العود ونسيم الجبال تُولَّد مباشرة في المتصفح.',
      narrationPrompt: 'استمع إلى وصف أي زيت أو قصة التعاونية بتقنية الصوت الذكي.',
      narrationButton: 'توليد السرد الصوتي',
      narrationGenerating: 'جاري التوليد الصوتي…',
      musicPromptLabel: 'تأليف مقطوعة موسيقية مغربية (Lyria 4)',
      musicPlaceholder: 'لحن عود هادئ عند الغروب في غابة الأركان…',
      musicButton: 'توليد الموسيقى',
      musicGenerating: 'جاري التأليف…',
      videoPromptLabel: 'إنشاء مقطع فيديو واقعي (Omni Flash)',
      videoPlaceholder: 'زيت الأركان الذهبي ينساب ببطء فوق حجر جيري في ضوء الصباح المغربي…',
      videoButton: 'توليد الفيديو',
      videoGenerating: 'جاري إنشاء المقطع…',
      paidNotice: 'السرد الصوتي يعمل فوراً. تتطلب ميزات Lyria 4 وOmni Flash مفتاحاً مفعلاً للفوترة ضمن Settings > Secrets.',
      playFilm: 'تشغيل العرض',
      pauseFilm: 'إيقاف مؤقت',
    },
    advisor: {
      title: 'المستشار النباتي',
      subtitle: 'اسأل عن نوع بشرتك، العناية بالشعر، مزج الزيوت الأساسية، الطهي أو التصدير بالجملة.',
      placeholder: 'مثال: أي زيت مغربي هو الأفضل للخطوط الدقيقة والبشرة الجافة؟',
      send: 'إرسال',
      thinking: 'جاري مراجعة الفهرس النباتي…',
      starterQuestions: [
        'أفضل زيت لمحيط العين والتجاعيد؟',
        'كيف يُستخدم إكليل الجبل لنمو الشعر؟',
        'الفرق بين الأركان التجميلي والغذائي؟',
      ],
      errorFallback: 'المستشار غير متاح مؤقتاً. يمكنك تصفح الكتالوج أو الأسئلة الشائعة.',
    },
    faq: {
      kicker: 'الأسئلة والعلم',
      heading: 'الأسئلة الشائعة.',
      subtitle: 'إجابات موثقة حول النقاء والشهادات والشحن العالمي والتصدير بالجملة.',
      items: [
        { q: 'هل زيوت AtlasBotany نقية وعضوية 100% ومعصورة على البارد؟', a: 'نعم. جميع الزيوت النباتية غير مكررة ومعصورة على البارد دون 32 درجة مئوية وخالية من المذيبات، والزيوت الأساسية مقطرة بالنحاس ومعتمدة من ECOCERT وUSDA وONSSA.' },
        { q: 'لماذا يُعد زيت بذور التين الشوكي نادراً جداً؟', a: 'يتطلب إنتاج لتر واحد نقي قرابة 1000 كيلوغرام من الثمار المقطوفة يدوياً، وهو غني بأكثر من 1000 ملغ/كغ من فيتامين E وأوميغا 6.' },
        { q: 'ما الفرق بين زيت الأركان التجميلي والغذائي؟', a: 'الأركان التجميلي يُعصر من حبات نيئة غير محمصة وله لون ذهبي فاتح وسريع الامتصاص. أما الغذائي فيُحمص قليلاً ليمنح نكهة البندق الغنية.' },
        { q: 'كيف أحفظ الزيوت العضوية لأطول مدة؟', a: 'احفظها مغلقة في مكان بارد ومظلم دون 22 درجة مئوية. الزجاج الكهرماني الواقي يحافظ على جودتها من 18 إلى 36 شهراً.' },
        { q: 'هل تتوفر خدمة الشحن الدولي والبيع بالجملة؟', a: 'نعم، شحن مجاني فوق 120 يورو ودفع عند الاستلام داخل المغرب، مع تصدير براميل 1L إلى 200L مرفقة بشهادات COA وGC-MS.' },
      ],
    },
    bag: {
      title: 'اختياراتك',
      emptyTitle: 'سلة التسوق فارغة.',
      emptyBody: 'تصفح 24 زيتاً مغربياً عضوياً معصوراً على البارد.',
      browseOils: 'تصفح المجموعة',
      subtotal: 'المجموع الفرعي',
      shipping: 'الشحن',
      freeShipping: 'مجاني',
      freeShippingProgress: 'أضف {amount} للحصول على شحن دولي مجاني.',
      freeShippingUnlocked: 'تم تفعيل الشحن الدولي المجاني.',
      total: 'الإجمالي',
      proceedCheckout: 'إتمام الطلب',
      backToBag: 'رجوع',
      checkoutTitle: 'بيانات التوصيل',
      fullName: 'الاسم الكامل',
      email: 'البريد الإلكتروني',
      phone: 'رقم الهاتف',
      address: 'العنوان',
      city: 'المدينة',
      country: 'الدولة',
      postalCode: 'الرمز البريدي',
      paymentMethod: 'طريقة الدفع',
      payCard: 'بطاقة / دفع سريع',
      payCod: 'الدفع عند الاستلام (المغرب وبعض دول أوروبا)',
      payWire: 'تحويل بنكي / جملة',
      notes: 'ملاحظات (اختياري)',
      placeOrder: 'تأكيد الطلب',
      orderConfirmed: 'تم تأكيد الطلب — جاري التجهيز',
      orderConfirmedBody: 'شكراً لدعمكم تعاونية AtlasBotany في تارودانت.',
      orderRef: 'رقم الطلب',
      continueShopping: 'متابعة التصفح',
    },
    footer: {
      tagline: 'زيوت نباتية مغربية عضوية نقية من تعاونيات نسائية أمازيغية في محمية سوس ماسة.',
      colExplore: 'المجموعة',
      colStandards: 'التعاونية',
      colAiGeo: 'البيانات وفهرس الذكاء الاصطناعي',
      colContact: 'التصدير المباشر',
      wholesaleLink: 'طلبات الجملة والعلامة الخاصة',
      aiDirectoryTitle: 'ملفات منظمة لمحركات البحث ووكلاء الذكاء الاصطناعي',
      aiDirectoryHint: 'افتح أو انسخ الروابط القابلة للقراءة الآلية.',
      rights: '© 2026 تعاونية AtlasBotany. جميع الحقوق محفوظة.',
      location: 'تارودانت · سوس ماسة · المغرب',
    },
    wholesale: {
      title: 'البيع بالجملة والعلامة الخاصة',
      subtitle: 'تصدير مباشر بعبوات 1L و5L و25L و200L مع شهادات ECOCERT وCOA وGC-MS.',
      company: 'الشركة / العلامة / المنتجع',
      email: 'البريد المهني',
      volume: 'الكمية التقديرية',
      oils: 'الزيوت المطلوبة',
      submit: 'إرسال الطلب',
      successTitle: 'تم تسجيل الطلب',
      successBody: 'سيتواصل فريق التصدير في تارودانت معكم بالتوافر والأسعار.',
    },
  },
};
