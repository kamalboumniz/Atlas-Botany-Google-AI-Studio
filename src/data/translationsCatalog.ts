import type { Language } from '../types.ts';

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

export const CATALOG_TRANSLATIONS: Record<Language, CatalogTranslationPack> = {
  en: {
    nav: {
      shop: 'Shop',
      rituals: 'Rituals',
      ourAtlas: 'Our Atlas',
      journal: 'Journal',
      faq: 'FAQ',
      searchPlaceholder: 'Search oils, floral waters, hammam…',
      megaByNeed: 'Shop by need',
      megaByType: 'Shop by type',
      megaFeatured: 'Featured',
      megaFeaturedTitle: 'The Hammam Ritual Box',
      megaFeaturedSub: 'Black soap, rhassoul clay, kessa glove & argan oil.',
      megaBestSellers: 'Best sellers',
      megaNew: 'New arrivals',
      megaViewAll: 'View full collection',
      megaAllRituals: 'View all sets & rituals',
    },
    useAreas: {
      label: 'Need',
      all: 'All',
      face: 'Face',
      hair: 'Hair',
      body: 'Body & Hammam',
      faceDesc: 'Botanical oils, hydrosols & clay masks',
      hairDesc: 'Scalp oils, rhassoul & cedar comb',
      bodyDesc: 'Black soap, kessa, rhassoul & body oils',
    },
    collections: {
      all: 'All',
      oils: 'Oils',
      oilsDesc: 'Moroccan carrier, culinary & essential oils',
      floral_waters: 'Floral Waters',
      floral_watersDesc: 'Steam-distilled rose & orange blossom hydrosols',
      hammam: 'Hammam Ritual',
      hammamDesc: 'Middle Atlas rhassoul, beldi soap & kessa glove',
      sets: 'Sets & Gifts',
      setsDesc: 'Curated ritual boxes with built-in savings',
      accessories: 'Accessories',
      accessoriesDesc: 'Cedar comb, amber dropper & rosebuds',
    },
    productKinds: {
      oil: 'Botanical Oil',
      floral_water: 'Floral Water',
      clay: 'Mineral Clay',
      soap: 'Traditional Soap',
      accessory: 'Accessory',
      set: 'Ritual Set',
    },
    catalogUi: {
      heading: 'The Collection',
      subheading: 'Browse by need or product type. All prices shown in EUR as base currency; batch records and studio photography pending owner confirmation.',
      fromPrice: 'from',
      filterAndSort: 'Filter & sort',
      applyFilters: 'Show results',
      resultsCount: '{shown} of {total} items',
      badgeSave: 'Save {amount}',
      badgeNew: 'New',
      badgeBestSeller: 'Best seller',
      pdoPending: 'PDO documentation pending supplier verification',
      pdoBadge: 'PDO Kelaat M’Gouna-Dadès',
      careTitle: 'Care instructions',
      whatsInside: 'What’s inside',
      valueLabel: 'Value',
      saveLabel: 'You save',
      completeRitual: 'Complete your ritual',
      tabs: {
        description: 'Description',
        ritual: 'How to use',
        origin: 'Origin',
        safety: 'Safety & care',
      },
      quantity: 'Quantity',
      regionPending: 'Pending supplier confirmation',
      keyCompoundsLabel: 'Key compounds',
      materialLabel: 'Material',
      showMore: 'Show more ({remaining} remaining)',
      customerPhotoNote: 'Photo for illustration — final product photo coming soon.',
      heroProductsLabel: 'Catalog',
      heroProductsValue: '{count} products',
      heroCollectionsLabel: '{count} collections',
    },
    ritualTiles: {
      kicker: 'Good by nature. Beautiful by ritual.',
      heading: 'Shop by ritual',
      faceTitle: 'Face Ritual',
      faceSub: 'Oils, floral waters & mineral clay.',
      hairTitle: 'Hair Ritual',
      hairSub: 'Plant oils, rhassoul & cedar comb.',
      hammamTitle: 'The Hammam Ritual',
      hammamSub: 'Black soap, kessa, clay & argan.',
      giftsTitle: 'Sets & Gifts',
      giftsSub: 'Thoughtful boxes with saved value.',
    },
    hammamBand: {
      kicker: 'Step by step',
      heading: 'The Hammam Ritual',
      intro: 'Four simple, time-honoured gestures from warm steam to soft skin.',
      cta: 'Shop the Ritual Box',
      steps: [
        { number: '01', title: 'Soften', text: 'Warm the skin and smooth on olive-based beldi black soap.', productId: 'beldi-black-soap' },
        { number: '02', title: 'Exfoliate', text: 'Rinse thoroughly, then gently buff with the woven kessa glove.', productId: 'kessa-exfoliating-glove' },
        { number: '03', title: 'Cleanse', text: 'Mix Middle Atlas rhassoul clay with water into a soft paste.', productId: 'rhassoul-clay' },
        { number: '04', title: 'Condition', text: 'Pat dry and press a few drops of unroasted argan oil into skin.', productId: 'cosmetic-argan' },
      ],
    },
    ourAtlas: {
      kicker: 'Our Atlas',
      heading: 'Three landscapes, honest origins',
      subheading: 'Every raw ingredient belongs to a distinct region of Morocco — always stated honestly, never exaggerated.',
      origins: [
        { region: 'Dadès Valley · Southern High Atlas', title: 'Damask Rose Harvest', note: 'Kelaat M’Gouna rose petals distilled for floral water. PDO documentation pending supplier confirmation.', productId: 'damask-rose-water' },
        { region: 'Moulouya Valley · Middle Atlas', title: 'Jbel Rhassoul Clay', note: 'Mineral clay traditionally sourced near Missour (Boulemane) in the Middle Atlas — not the High Atlas.', productId: 'rhassoul-clay' },
        { region: 'Souss-Massa · Anti-Atlas', title: 'Argan Kernels', note: 'Unroasted kernels cold-pressed for everyday skin, hair and hammam conditioning rituals.', productId: 'cosmetic-argan' },
      ],
    },
    cartExtra: {
      addToRitual: 'Add to your ritual',
      giftMessageLabel: 'Gift message (optional)',
      giftMessagePlaceholder: 'Write a short note for the Gift Box…',
      giftMessageCounter: '{count}/200',
    },
    extraFaq: [
      {
        q: 'What is the difference between Damask rose water and orange blossom water?',
        a: 'Both are clear, steam-distilled floral waters (hydrosols) with no added dyes. Damask rose water carries a soft, fresh petal aroma suited to everyday facial misting and mixing with clay masks. Orange blossom water has a lighter, citrus-floral scent popular for calming evening mist rituals and body refreshment.',
      },
      {
        q: 'How do I mix and use rhassoul clay?',
        a: 'Place 1–2 spoons of rhassoul powder in a non-metallic bowl and add warm water or rose water until it forms a smooth, yoghurt-like paste. Apply to damp face, body or hair for 5–10 minutes without letting it crack completely dry, then rinse well with lukewarm water. For external use only; do not ingest and avoid contact with eyes.',
      },
      {
        q: 'How are beldi black soap and the kessa glove used together?',
        a: 'After 5–10 minutes in warm steam or a hot shower, spread a thin layer of beldi black soap over damp skin (avoiding eyes), wait 5 minutes, and rinse thoroughly until no residue remains. Only then gently massage in long strokes with a damp kessa glove. Rinse again and apply argan oil afterwards.',
      },
      {
        q: 'What is included inside each ritual set?',
        a: 'Every set lists its exact components and sizes on its product page, with the combined component value and built-in savings calculated automatically. No surprise substitutions — the flat-lay list matches what belongs in each box.',
      },
    ],
    footerShopHeading: 'Shop',
  },

  fr: {
    nav: {
      shop: 'Boutique',
      rituals: 'Rituels',
      ourAtlas: 'Notre Atlas',
      journal: 'Journal',
      faq: 'FAQ',
      searchPlaceholder: 'Rechercher huiles, eaux florales, hammam…',
      megaByNeed: 'Par besoin',
      megaByType: 'Par type',
      megaFeatured: 'À la une',
      megaFeaturedTitle: 'Coffret Rituel Hammam',
      megaFeaturedSub: 'Savon noir, rhassoul, gant kessa & huile d’argan.',
      megaBestSellers: 'Meilleures ventes',
      megaNew: 'Nouveautés',
      megaViewAll: 'Voir toute la collection',
      megaAllRituals: 'Voir tous les coffrets & rituels',
    },
    useAreas: {
      label: 'Besoin',
      all: 'Tout',
      face: 'Visage',
      hair: 'Cheveux',
      body: 'Corps & Hammam',
      faceDesc: 'Huiles, eaux florales & argile minérale',
      hairDesc: 'Huiles capillaires, rhassoul & peigne en cèdre',
      bodyDesc: 'Savon noir, kessa, rhassoul & huiles corps',
    },
    collections: {
      all: 'Tout',
      oils: 'Huiles',
      oilsDesc: 'Huiles végétales, culinaires et essentielles',
      floral_waters: 'Eaux Florales',
      floral_watersDesc: 'Hydrolats distillés de rose et fleur d’oranger',
      hammam: 'Rituel Hammam',
      hammamDesc: 'Rhassoul du Moyen Atlas, savon beldi & gant kessa',
      sets: 'Coffrets & Cadeaux',
      setsDesc: 'Rituels composés avec économie intégrée',
      accessories: 'Accessoires',
      accessoriesDesc: 'Peigne en cèdre, flacon pipette & boutons de rose',
    },
    productKinds: {
      oil: 'Huile végétale',
      floral_water: 'Eau florale',
      clay: 'Argile minérale',
      soap: 'Savon traditionnel',
      accessory: 'Accessoire',
      set: 'Coffret rituel',
    },
    catalogUi: {
      heading: 'La Collection',
      subheading: 'Parcourez par besoin ou par type de produit. Prix de référence en EUR ; documents de lot et photos réelles en attente de confirmation.',
      fromPrice: 'dès',
      filterAndSort: 'Filtrer & trier',
      applyFilters: 'Afficher les résultats',
      resultsCount: '{shown} sur {total} produits',
      badgeSave: '−{amount}',
      badgeNew: 'Nouveau',
      badgeBestSeller: 'Favori',
      pdoPending: 'Justificatif AOP en attente de confirmation fournisseur',
      pdoBadge: 'AOP Kelaat M’Gouna-Dadès',
      careTitle: 'Conseils d’entretien',
      whatsInside: 'Contenu du coffret',
      valueLabel: 'Valeur',
      saveLabel: 'Vous économisez',
      completeRitual: 'Complétez votre rituel',
      tabs: {
        description: 'Description',
        ritual: 'Utilisation',
        origin: 'Origine',
        safety: 'Précautions',
      },
      quantity: 'Quantité',
      regionPending: 'En attente de confirmation fournisseur',
      keyCompoundsLabel: 'Composés clés',
      materialLabel: 'Matière',
      showMore: 'Afficher plus ({remaining} restants)',
      customerPhotoNote: 'Photo illustrative — photo finale du produit à venir.',
      heroProductsLabel: 'Catalogue',
      heroProductsValue: '{count} produits',
      heroCollectionsLabel: '{count} collections',
    },
    ritualTiles: {
      kicker: 'Bon par nature. Beau par rituel.',
      heading: 'Explorer par rituel',
      faceTitle: 'Rituel Visage',
      faceSub: 'Huiles, eaux florales & argile douce.',
      hairTitle: 'Rituel Cheveux',
      hairSub: 'Huiles végétales, rhassoul & peigne en cèdre.',
      hammamTitle: 'Le Rituel Hammam',
      hammamSub: 'Savon noir, kessa, rhassoul & argan.',
      giftsTitle: 'Coffrets & Cadeaux',
      giftsSub: 'Ensembles pensés avec remise incluse.',
    },
    hammamBand: {
      kicker: 'Étape par étape',
      heading: 'Le Rituel Hammam',
      intro: 'Quatre gestes simples et intemporels, de la vapeur chaude à la peau douce.',
      cta: 'Découvrir le Coffret Hammam',
      steps: [
        { number: '01', title: 'Préparer', text: 'Réchauffez la peau et appliquez le savon noir beldi à l’olive.', productId: 'beldi-black-soap' },
        { number: '02', title: 'Exfolier', text: 'Rincez soigneusement puis massez doucement au gant kessa.', productId: 'kessa-exfoliating-glove' },
        { number: '03', title: 'Purifier', text: 'Délayez le rhassoul du Moyen Atlas avec un peu d’eau tiède.', productId: 'rhassoul-clay' },
        { number: '04', title: 'Nourrir', text: 'Séchez en tamponnant puis appliquez quelques gouttes d’argan.', productId: 'cosmetic-argan' },
      ],
    },
    ourAtlas: {
      kicker: 'Notre Atlas',
      heading: 'Trois terroirs, des origines sincères',
      subheading: 'Chaque matière première provient d’une région précise du Maroc — annoncée avec justesse.',
      origins: [
        { region: 'Vallée du Dadès · Haut Atlas sud', title: 'Rose de Damas', note: 'Pétales de Kelaat M’Gouna distillés en eau florale. Dossier AOP en attente de validation.', productId: 'damask-rose-water' },
        { region: 'Vallée de la Moulouya · Moyen Atlas', title: 'Argile Jbel Rhassoul', note: 'Argile minérale extraite près de Missour (Boulemane), dans le Moyen Atlas.', productId: 'rhassoul-clay' },
        { region: 'Souss-Massa · Anti-Atlas', title: 'Amandons d’Argan', note: 'Amandons non torréfiés pressés à froid pour la peau, les cheveux et le hammam.', productId: 'cosmetic-argan' },
      ],
    },
    cartExtra: {
      addToRitual: 'Ajouter à votre rituel',
      giftMessageLabel: 'Message cadeau (facultatif)',
      giftMessagePlaceholder: 'Écrivez un petit mot pour le Coffret Cadeau…',
      giftMessageCounter: '{count}/200',
    },
    extraFaq: [
      {
        q: 'Quelle est la différence entre l’eau de rose de Damas et l’eau de fleur d’oranger ?',
        a: 'Les deux sont des hydrolats transparents distillés à la vapeur, sans colorant. L’eau de rose offre un parfum floral doux idéal en brume visage ou avec le rhassoul. L’eau de fleur d’oranger présente une note hespéridée-florale légère appréciée le soir.',
      },
      {
        q: 'Comment préparer et utiliser le rhassoul ?',
        a: 'Mélangez 1 à 2 cuillères de poudre avec de l’eau tiède ou de l’eau de rose dans un bol non métallique. Appliquez 5 à 10 minutes sur peau humide ou cheveux puis rincez avant séchage complet. Usage externe uniquement ; ne pas ingérer, éviter les yeux.',
      },
      {
        q: 'Comment utiliser le savon noir beldi avec le gant kessa ?',
        a: 'Après 5 à 10 minutes sous la vapeur ou une douche chaude, étalez le savon noir sur peau humide (hors contour des yeux), laissez poser 5 minutes et rincez totalement. Passez ensuite le gant kessa humide par longs mouvements doux, rincez puis appliquez de l’huile d’argan.',
      },
      {
        q: 'Que contient exactement chaque coffret ?',
        a: 'Chaque coffret détaille précisément ses articles et formats sur sa fiche, avec calcul automatique de la valeur cumulée et de l’économie réalisée.',
      },
    ],
    footerShopHeading: 'Boutique',
  },

  de: {
    nav: {
      shop: 'Shop',
      rituals: 'Rituale',
      ourAtlas: 'Unser Atlas',
      journal: 'Journal',
      faq: 'FAQ',
      searchPlaceholder: 'Öle, Blütenwasser, Hammam suchen…',
      megaByNeed: 'Nach Bedürfnis',
      megaByType: 'Nach Kategorie',
      megaFeatured: 'Empfehlung',
      megaFeaturedTitle: 'Hammam-Ritualbox',
      megaFeaturedSub: 'Schwarze Seife, Rhassoul, Kessa-Handschuh & Arganöl.',
      megaBestSellers: 'Bestseller',
      megaNew: 'Neuheiten',
      megaViewAll: 'Gesamte Kollektion',
      megaAllRituals: 'Alle Sets & Rituale',
    },
    useAreas: {
      label: 'Bedürfnis',
      all: 'Alle',
      face: 'Gesicht',
      hair: 'Haar',
      body: 'Körper & Hammam',
      faceDesc: 'Öle, Blütenwasser & Mineralerde',
      hairDesc: 'Haaröle, Rhassoul & Zedernkamm',
      bodyDesc: 'Schwarze Seife, Kessa, Rhassoul & Körperöle',
    },
    collections: {
      all: 'Alle',
      oils: 'Öle',
      oilsDesc: 'Träger-, Speise- & ätherische Öle',
      floral_waters: 'Blütenwasser',
      floral_watersDesc: 'Dampfdestilliertes Rosen- & Orangenblütenwasser',
      hammam: 'Hammam-Ritual',
      hammamDesc: 'Rhassoul aus dem Mittleren Atlas, Beldi-Seife & Kessa',
      sets: 'Sets & Geschenke',
      setsDesc: 'Abgestimmte Ritualboxen mit Set-Vorteil',
      accessories: 'Accessoires',
      accessoriesDesc: 'Zedernkamm, Pipettenflasche & Rosenknospen',
    },
    productKinds: {
      oil: 'Pflanzenöl',
      floral_water: 'Blütenwasser',
      clay: 'Mineralerde',
      soap: 'Traditionelle Seife',
      accessory: 'Accessoire',
      set: 'Ritual-Set',
    },
    catalogUi: {
      heading: 'Die Kollektion',
      subheading: 'Nach Bedürfnis oder Produktart filtern. Basispreise in EUR; Chargenunterlagen und Originalfotos in Prüfung.',
      fromPrice: 'ab',
      filterAndSort: 'Filtern & sortieren',
      applyFilters: 'Ergebnisse zeigen',
      resultsCount: '{shown} von {total} Artikeln',
      badgeSave: 'Spare {amount}',
      badgeNew: 'Neu',
      badgeBestSeller: 'Beliebt',
      pdoPending: 'g.U.-Nachweis steht noch aus',
      pdoBadge: 'g.U. Kelaat M’Gouna-Dadès',
      careTitle: 'Pflegehinweise',
      whatsInside: 'Im Set enthalten',
      valueLabel: 'Einzelwert',
      saveLabel: 'Sie sparen',
      completeRitual: 'Ergänzen Sie Ihr Ritual',
      tabs: {
        description: 'Beschreibung',
        ritual: 'Anwendung',
        origin: 'Herkunft',
        safety: 'Sicherheit & Pflege',
      },
      quantity: 'Menge',
      regionPending: 'Lieferantenbestätigung ausstehend',
      keyCompoundsLabel: 'Schlüsselkomponenten',
      materialLabel: 'Material',
      showMore: 'Mehr anzeigen ({remaining} verbleibend)',
      customerPhotoNote: 'Symbolbild — finales Produktfoto folgt bald.',
      heroProductsLabel: 'Katalog',
      heroProductsValue: '{count} Produkte',
      heroCollectionsLabel: '{count} Kollektionen',
    },
    ritualTiles: {
      kicker: 'Gut von Natur aus. Schön im Ritual.',
      heading: 'Nach Ritual entdecken',
      faceTitle: 'Gesichtsritual',
      faceSub: 'Öle, Blütenwasser & Tonerde.',
      hairTitle: 'Haarritual',
      hairSub: 'Pflanzenöle, Rhassoul & Zedernkamm.',
      hammamTitle: 'Das Hammam-Ritual',
      hammamSub: 'Beldi-Seife, Kessa, Rhassoul & Argan.',
      giftsTitle: 'Sets & Geschenke',
      giftsSub: 'Stimmige Boxen mit Set-Vorteil.',
    },
    hammamBand: {
      kicker: 'Schritt für Schritt',
      heading: 'Das Hammam-Ritual',
      intro: 'Vier schlichte, bewährte Schritte von warmem Dampf bis zu weicher Haut.',
      cta: 'Hammam-Ritualbox entdecken',
      steps: [
        { number: '01', title: 'Vorbereiten', text: 'Haut anwärmen und Beldi-Olivenseife dünn auftragen.', productId: 'beldi-black-soap' },
        { number: '02', title: 'Peelen', text: 'Gründlich abspülen, dann sanft mit dem Kessa-Handschuh abreiben.', productId: 'kessa-exfoliating-glove' },
        { number: '03', title: 'Reinigen', text: 'Rhassoul aus dem Mittleren Atlas mit Wasser zur Paste anrühren.', productId: 'rhassoul-clay' },
        { number: '04', title: 'Pflegen', text: 'Trockentupfen und einige Tropfen ungeröstetes Arganöl einarbeiten.', productId: 'cosmetic-argan' },
      ],
    },
    ourAtlas: {
      kicker: 'Unser Atlas',
      heading: 'Drei Regionen, ehrliche Herkunft',
      subheading: 'Jeder Rohstoff stammt aus einer konkreten Landschaft Marokkos – klar und ehrlich benannt.',
      origins: [
        { region: 'Dadès-Tal · Südlicher Hoher Atlas', title: 'Damaszener-Rose', note: 'Rosenblätter aus Kelaat M’Gouna. g.U.-Unterlagen in Prüfung.', productId: 'damask-rose-water' },
        { region: 'Moulouya-Tal · Mittlerer Atlas', title: 'Jbel-Rhassoul-Tonerde', note: 'Mineralerde nahe Missour (Boulemane) im Mittleren Atlas.', productId: 'rhassoul-clay' },
        { region: 'Souss-Massa · Anti-Atlas', title: 'Argankerne', note: 'Ungeröstet kaltgepresst für Haut, Haar und Hammam-Pflege.', productId: 'cosmetic-argan' },
      ],
    },
    cartExtra: {
      addToRitual: 'Zum Ritual hinzufügen',
      giftMessageLabel: 'Geschenkbotschaft (optional)',
      giftMessagePlaceholder: 'Kurze Nachricht für die Geschenkbox…',
      giftMessageCounter: '{count}/200',
    },
    extraFaq: [
      {
        q: 'Worin unterscheiden sich Rosenwasser und Orangenblütenwasser?',
        a: 'Beide sind klare, dampfdestillierte Blütenwasser ohne Farbstoffe. Damaszener-Rosenwasser duftet zart-blumig und passt als Gesichtsspray oder zum Anrühren von Rhassoul. Orangenblütenwasser wirkt frischer und eignet sich wunderbar für Abendrituale.',
      },
      {
        q: 'Wie wende ich Rhassoul-Tonerde an?',
        a: '1–2 Löffel Pulver in einer nicht-metallischen Schale mit warmem Wasser oder Rosenwasser cremig anrühren. 5–10 Minuten auf feuchter Haut oder im Haar lassen und abspülen, bevor es vollständig antrocknet. Nur äußerlich anwenden; nicht einnehmen.',
      },
      {
        q: 'Wie kombiniert man Beldi-Seife und Kessa-Handschuh?',
        a: 'Nach 5–10 Minuten Dampf oder warmer Dusche die Seife dünn auftragen (Augen aussparen), 5 Minuten einwirken lassen und restlos abspülen. Danach sanft mit dem feuchten Kessa-Handschuh abreiben, abspülen und Arganöl auftragen.',
      },
      {
        q: 'Was ist in den Ritual-Sets enthalten?',
        a: 'Jedes Set listet alle enthaltenen Artikel samt Größe, Einzelwert und automatisch berechneter Ersparnis direkt auf der Produktseite.',
      },
    ],
    footerShopHeading: 'Shop',
  },

  es: {
    nav: {
      shop: 'Tienda',
      rituals: 'Rituales',
      ourAtlas: 'Nuestro Atlas',
      journal: 'Diario',
      faq: 'FAQ',
      searchPlaceholder: 'Buscar aceites, aguas florales, hammam…',
      megaByNeed: 'Por necesidad',
      megaByType: 'Por tipo',
      megaFeatured: 'Destacado',
      megaFeaturedTitle: 'Caja Ritual Hammam',
      megaFeaturedSub: 'Jabón negro, rhassoul, guante kessa y argán.',
      megaBestSellers: 'Más vendidos',
      megaNew: 'Novedades',
      megaViewAll: 'Ver toda la colección',
      megaAllRituals: 'Ver todos los sets y rituales',
    },
    useAreas: {
      label: 'Necesidad',
      all: 'Todo',
      face: 'Rostro',
      hair: 'Cabello',
      body: 'Cuerpo y Hammam',
      faceDesc: 'Aceites, aguas florales y arcilla mineral',
      hairDesc: 'Aceites capilares, rhassoul y peine de cedro',
      bodyDesc: 'Jabón negro, kessa, rhassoul y aceites corporales',
    },
    collections: {
      all: 'Todo',
      oils: 'Aceites',
      oilsDesc: 'Aceites portadores, culinarios y esenciales',
      floral_waters: 'Aguas Florales',
      floral_watersDesc: 'Hidrolatos de rosa y azahar destilados al vapor',
      hammam: 'Ritual Hammam',
      hammamDesc: 'Rhassoul del Atlas Medio, jabón beldi y guante kessa',
      sets: 'Sets y Regalos',
      setsDesc: 'Cajas ritual con ahorro calculado automáticamente',
      accessories: 'Accesorios',
      accessoriesDesc: 'Peine de cedro, gotero ámbar y capullos de rosa',
    },
    productKinds: {
      oil: 'Aceite botánico',
      floral_water: 'Agua floral',
      clay: 'Arcilla mineral',
      soap: 'Jabón tradicional',
      accessory: 'Accesorio',
      set: 'Set ritual',
    },
    catalogUi: {
      heading: 'La Colección',
      subheading: 'Explora por necesidad o tipo de producto. Precios base en EUR; documentos y fotografías de lote pendientes de confirmación.',
      fromPrice: 'desde',
      filterAndSort: 'Filtrar y ordenar',
      applyFilters: 'Ver resultados',
      resultsCount: '{shown} de {total} artículos',
      badgeSave: 'Ahorra {amount}',
      badgeNew: 'Nuevo',
      badgeBestSeller: 'Favorito',
      pdoPending: 'Documentación DOP pendiente de verificación',
      pdoBadge: 'DOP Kelaat M’Gouna-Dadès',
      careTitle: 'Instrucciones de cuidado',
      whatsInside: 'Qué incluye',
      valueLabel: 'Valor',
      saveLabel: 'Ahorras',
      completeRitual: 'Completa tu ritual',
      tabs: {
        description: 'Descripción',
        ritual: 'Cómo usar',
        origin: 'Origen',
        safety: 'Seguridad y cuidado',
      },
      quantity: 'Cantidad',
      regionPending: 'Pendiente de confirmación del proveedor',
      keyCompoundsLabel: 'Compuestos clave',
      materialLabel: 'Material',
      showMore: 'Mostrar más ({remaining} restantes)',
      customerPhotoNote: 'Foto ilustrativa — foto final del producto próximamente.',
      heroProductsLabel: 'Catálogo',
      heroProductsValue: '{count} productos',
      heroCollectionsLabel: '{count} colecciones',
    },
    ritualTiles: {
      kicker: 'Bueno por naturaleza. Bello en el ritual.',
      heading: 'Compra por ritual',
      faceTitle: 'Ritual Facial',
      faceSub: 'Aceites, aguas florales y arcilla.',
      hairTitle: 'Ritual Capilar',
      hairSub: 'Aceites, rhassoul y peine de cedro.',
      hammamTitle: 'El Ritual Hammam',
      hammamSub: 'Jabón beldi, kessa, rhassoul y argán.',
      giftsTitle: 'Sets y Regalos',
      giftsSub: 'Cajas pensadas con ahorro incluido.',
    },
    hammamBand: {
      kicker: 'Paso a paso',
      heading: 'El Ritual Hammam',
      intro: 'Cuatro gestos sencillos y tradicionales desde el vapor tibio hasta la piel suave.',
      cta: 'Ver la Caja Ritual Hammam',
      steps: [
        { number: '01', title: 'Suavizar', text: 'Templa la piel y aplica jabón negro beldi de oliva.', productId: 'beldi-black-soap' },
        { number: '02', title: 'Exfoliar', text: 'Aclara bien y masajea suavemente con el guante kessa.', productId: 'kessa-exfoliating-glove' },
        { number: '03', title: 'Limpiar', text: 'Mezcla arcilla rhassoul del Atlas Medio con agua tibia.', productId: 'rhassoul-clay' },
        { number: '04', title: 'Acondicionar', text: 'Seca a toques y presiona unas gotas de argán sin tostar.', productId: 'cosmetic-argan' },
      ],
    },
    ourAtlas: {
      kicker: 'Nuestro Atlas',
      heading: 'Tres paisajes, orígenes honestos',
      subheading: 'Cada ingrediente pertenece a una región concreta de Marruecos, indicada con total claridad.',
      origins: [
        { region: 'Valle del Dadès · Alto Atlas sur', title: 'Rosa de Damasco', note: 'Pétalos de Kelaat M’Gouna destilados en agua floral. DOP pendiente.', productId: 'damask-rose-water' },
        { region: 'Valle del Muluya · Atlas Medio', title: 'Arcilla Jbel Rhassoul', note: 'Arcilla mineral de Missour (Boulemane), en el Atlas Medio.', productId: 'rhassoul-clay' },
        { region: 'Souss-Massa · Anti-Atlas', title: 'Almendras de Argán', note: 'Prensado en frío sin tostar para piel, cabello y hammam.', productId: 'cosmetic-argan' },
      ],
    },
    cartExtra: {
      addToRitual: 'Añade a tu ritual',
      giftMessageLabel: 'Mensaje de regalo (opcional)',
      giftMessagePlaceholder: 'Escribe una nota breve para la Caja Regalo…',
      giftMessageCounter: '{count}/200',
    },
    extraFaq: [
      {
        q: '¿Qué diferencia hay entre el agua de rosa y el agua de azahar?',
        a: 'Ambas son aguas florales transparentes destiladas al vapor sin colorantes. La de rosa ofrece un aroma floral suave ideal para bruma facial o mezclar con arcilla; la de azahar aporta un matiz cítrico ligero para la noche.',
      },
      {
        q: '¿Cómo se prepara y usa la arcilla rhassoul?',
        a: 'Mezcla 1–2 cucharadas con agua tibia o agua de rosa en un cuenco no metálico. Aplica 5–10 minutos sobre piel húmeda o cabello y aclara antes de que se seque por completo. Solo uso externo; no ingerir.',
      },
      {
        q: '¿Cómo se usan juntos el jabón negro beldi y el guante kessa?',
        a: 'Tras 5–10 minutos de vapor o ducha caliente, extiende el jabón negro (evitando ojos), espera 5 minutos y aclara por completo. Después desliza el guante kessa húmedo con suavidad, vuelve a aclarar y aplica argán.',
      },
      {
        q: '¿Qué incluye cada set ritual?',
        a: 'Cada set detalla sus componentes y tamaños exactos en la ficha, junto con el valor total y el ahorro calculado automáticamente.',
      },
    ],
    footerShopHeading: 'Tienda',
  },

  zh: {
    nav: {
      shop: '商店',
      rituals: '仪式套装',
      ourAtlas: '我们的阿特拉斯',
      journal: '日志',
      faq: '常见问题',
      searchPlaceholder: '搜索植物油、纯露、土耳其浴护理…',
      megaByNeed: '按需求选购',
      megaByType: '按品类选购',
      megaFeatured: '精选推荐',
      megaFeaturedTitle: '摩洛哥浴仪式礼盒',
      megaFeaturedSub: '黑皂、摩洛哥火山泥、搓澡手套与阿甘油。',
      megaBestSellers: '热销单品',
      megaNew: '新品上架',
      megaViewAll: '浏览全部系列',
      megaAllRituals: '查看全部礼盒与套装',
    },
    useAreas: {
      label: '需求',
      all: '全部',
      face: '面部',
      hair: '秀发',
      body: '身体与浴',
      faceDesc: '植物油、花水纯露与矿物泥膜',
      hairDesc: '护发油、火山泥与雪松木梳',
      bodyDesc: '黑皂、搓澡手套、火山泥与身体油',
    },
    collections: {
      all: '全部',
      oils: '植物油',
      oilsDesc: '摩洛哥基础油、膳食油与单方精油',
      floral_waters: '花水纯露',
      floral_watersDesc: '蒸馏大马士革玫瑰与橙花纯露',
      hammam: '摩洛哥浴',
      hammamDesc: '中阿特拉斯火山泥、黑皂与搓澡手套',
      sets: '礼盒与套装',
      setsDesc: '精选搭配仪式盒，自动计算套装优惠',
      accessories: '护理器具',
      accessoriesDesc: '雪松木梳、琥珀滴管瓶与干玫瑰花蕾',
    },
    productKinds: {
      oil: '植物油',
      floral_water: '花水纯露',
      clay: '矿物泥',
      soap: '传统黑皂',
      accessory: '护理器具',
      set: '仪式套装',
    },
    catalogUi: {
      heading: '甄选系列',
      subheading: '按护理需求或产品类型筛选。基础价格以 EUR 结算；批次文件与实物实拍待确认。',
      fromPrice: '起',
      filterAndSort: '筛选与排序',
      applyFilters: '查看结果',
      resultsCount: '显示 {shown} / {total} 件商品',
      badgeSave: '省 {amount}',
      badgeNew: '新品',
      badgeBestSeller: '人气',
      pdoPending: '原产地保护（PDO）文件待供应商确认',
      pdoBadge: 'PDO 凯拉特姆古纳-达德斯',
      careTitle: '保养说明',
      whatsInside: '礼盒内含',
      valueLabel: '总价值',
      saveLabel: '立省',
      completeRitual: '完善您的护理仪式',
      tabs: {
        description: '产品介绍',
        ritual: '使用方法',
        origin: '产地溯源',
        safety: '安全与保养',
      },
      quantity: '数量',
      regionPending: '待供应商确认',
      keyCompoundsLabel: '主要成分',
      materialLabel: '材质',
      showMore: '显示更多（剩余 {remaining} 件）',
      customerPhotoNote: '示意参考图 — 最终实物照片即将上线。',
      heroProductsLabel: '目录',
      heroProductsValue: '{count} 件商品',
      heroCollectionsLabel: '{count} 个系列',
    },
    ritualTiles: {
      kicker: '顺应自然，成全日常仪式。',
      heading: '按仪式探索',
      faceTitle: '面部仪式',
      faceSub: '植物油、花水与矿物泥。',
      hairTitle: '护发仪式',
      hairSub: '滋养发油、火山泥与雪松梳。',
      hammamTitle: '摩洛哥浴仪式',
      hammamSub: '黑皂、手套、火山泥与阿甘油。',
      giftsTitle: '礼盒与赠礼',
      giftsSub: '心意套装，自动核算优惠。',
    },
    hammamBand: {
      kicker: '四步仪式',
      heading: '摩洛哥浴仪式',
      intro: '从温热蒸汽到润泽肌肤，四个简朴而恒久的护理步骤。',
      cta: '选购浴仪礼盒',
      steps: [
        { number: '01', title: '柔润', text: '温水暖肤后，薄涂橄榄基底传统黑皂。', productId: 'beldi-black-soap' },
        { number: '02', title: '去角质', text: '彻底冲净后，以微湿搓澡手套轻柔拂拭。', productId: 'kessa-exfoliating-glove' },
        { number: '03', title: '净澈', text: '以温水调和来自中阿特拉斯的摩洛哥火山泥。', productId: 'rhassoul-clay' },
        { number: '04', title: '滋养', text: '拭干后按压数滴未烘焙冷压阿甘油。', productId: 'cosmetic-argan' },
      ],
    },
    ourAtlas: {
      kicker: '我们的阿特拉斯',
      heading: '三大风土，诚实溯源',
      subheading: '每种原料均来自摩洛哥特定产区，如实标注，绝不夸大。',
      origins: [
        { region: '达德斯山谷 · 南高阿特拉斯', title: '大马士革玫瑰', note: '凯拉特姆古纳玫瑰花瓣蒸馏纯露。PDO 文件待确认。', productId: 'damask-rose-water' },
        { region: '穆卢耶山谷 · 中阿特拉斯', title: '吉贝尔火山泥', note: '源自中阿特拉斯米苏尔（布勒曼）地区，而非高阿特拉斯。', productId: 'rhassoul-clay' },
        { region: '苏斯-马萨 · 反阿特拉斯', title: '阿甘果仁', note: '未烘焙冷压，用于面部、发丝与摩洛哥浴护理。', productId: 'cosmetic-argan' },
      ],
    },
    cartExtra: {
      addToRitual: '搭配您的仪式',
      giftMessageLabel: '礼品留言（可选）',
      giftMessagePlaceholder: '为礼盒写下简短祝福…',
      giftMessageCounter: '{count}/200',
    },
    extraFaq: [
      {
        q: '玫瑰纯露和橙花纯露有什么区别？',
        a: '两者均为无色透明的蒸馏纯露，不含色素。玫瑰纯露带柔和花瓣香气，适合面部喷雾及调和火山泥；橙花纯露带清新柑橘花香，常用于晚间舒缓喷雾。',
      },
      {
        q: '如何调配和使用摩洛哥火山泥？',
        a: '取1–2勺火山泥粉于非金属碗中，加入温水或玫瑰纯露调至酸奶状。敷于湿润肌肤或头发5–10分钟，未全干前洗净。仅限外用，切勿吞食或入眼。',
      },
      {
        q: '黑皂与搓澡手套如何配合使用？',
        a: '温热蒸汽或淋浴5–10分钟后薄涂黑皂（避开眼周），静置5分钟后彻底冲净。再用微湿搓澡手套轻柔长距离推拭，冲净后涂抹阿甘油。',
      },
      {
        q: '每个仪式礼盒包含哪些单品？',
        a: '每款礼盒页面均列明所含单品及规格，并自动计算单品总价值与节省金额。',
      },
    ],
    footerShopHeading: '商店',
  },

  ar: {
    nav: {
      shop: 'المتجر',
      rituals: 'الطقوس',
      ourAtlas: 'أطلسنا',
      journal: 'المجلة',
      faq: 'الأسئلة الشائعة',
      searchPlaceholder: 'ابحث عن زيوت، مياه زهرية، حمام…',
      megaByNeed: 'حسب الحاجة',
      megaByType: 'حسب النوع',
      megaFeatured: 'مختار لك',
      megaFeaturedTitle: 'صندوق طقس الحمام',
      megaFeaturedSub: 'صابون بلدي، غاسول، كيسة وزيت أركان.',
      megaBestSellers: 'الأكثر طلباً',
      megaNew: 'وصل حديثاً',
      megaViewAll: 'عرض المجموعة الكاملة',
      megaAllRituals: 'عرض جميع الصناديق والطقوس',
    },
    useAreas: {
      label: 'الحاجة',
      all: 'الكل',
      face: 'الوجه',
      hair: 'الشعر',
      body: 'الجسم والحمام',
      faceDesc: 'زيوت، مياه زهرية وطين معدني',
      hairDesc: 'زيوت شعر، غاسول ومشط أرز',
      bodyDesc: 'صابون بلدي، كيسة، غاسول وزيوت جسم',
    },
    collections: {
      all: 'الكل',
      oils: 'الزيوت',
      oilsDesc: 'زيوت نباتية وغذائية وعطرية من المغرب',
      floral_waters: 'المياه الزهرية',
      floral_watersDesc: 'مقطرات الورد وزهر البرتقال بالبخار',
      hammam: 'طقس الحمام',
      hammamDesc: 'غاسول الأطلس المتوسط، صابون بلدي وكيسة',
      sets: 'المجموعات والهدايا',
      setsDesc: 'صناديق طقوس متكاملة بوفر محسوب تلقائياً',
      accessories: 'الإكسسوارات',
      accessoriesDesc: 'مشط أرز، قطارة عنبرية وبراعم ورد',
    },
    productKinds: {
      oil: 'زيت نباتي',
      floral_water: 'ماء زهري',
      clay: 'طين معدني',
      soap: 'صابون تقليدي',
      accessory: 'إكسسوار',
      set: 'مجموعة طقوس',
    },
    catalogUi: {
      heading: 'المجموعة',
      subheading: 'تصفح حسب الحاجة أو نوع المنتج. الأسعار الأساسية باليورو؛ الوثائق والصور الفعلية قيد التأكيد.',
      fromPrice: 'ابتداءً من',
      filterAndSort: 'تصفية وترتيب',
      applyFilters: 'عرض النتائج',
      resultsCount: '{shown} من {total} منتج',
      badgeSave: 'وفّر {amount}',
      badgeNew: 'جديد',
      badgeBestSeller: 'مميز',
      pdoPending: 'وثائق تسمية المنشأ قيد تأكيد المورد',
      pdoBadge: 'منشأ محمي قلعة مكونة-دادس',
      careTitle: 'تعليمات العناية',
      whatsInside: 'محتويات المجموعة',
      valueLabel: 'القيمة',
      saveLabel: 'توفّر',
      completeRitual: 'أكمل طقسك',
      tabs: {
        description: 'الوصف',
        ritual: 'طريقة الاستخدام',
        origin: 'المنشأ',
        safety: 'السلامة والعناية',
      },
      quantity: 'الكمية',
      regionPending: 'بانتظار تأكيد المورد',
      keyCompoundsLabel: 'المركبات الرئيسية',
      materialLabel: 'المادة',
      showMore: 'عرض المزيد ({remaining} متبقية)',
      customerPhotoNote: 'صورة توضيحية — صورة المنتج النهائية قريباً.',
      heroProductsLabel: 'المجموعة',
      heroProductsValue: '{count} منتجاً',
      heroCollectionsLabel: '{count} مجموعات',
    },
    ritualTiles: {
      kicker: 'خير من الطبيعة. جمال في الطقس.',
      heading: 'تسوّق حسب الطقس',
      faceTitle: 'طقس الوجه',
      faceSub: 'زيوت ومياه زهرية وطين ناعم.',
      hairTitle: 'طقس الشعر',
      hairSub: 'زيوت نباتية وغاسول ومشط أرز.',
      hammamTitle: 'طقس الحمام المغربي',
      hammamSub: 'صابون بلدي، كيسة، غاسول وأركان.',
      giftsTitle: 'المجموعات والهدايا',
      giftsSub: 'صناديق مدروسة بوفر مدمج.',
    },
    hammamBand: {
      kicker: 'خطوة بخطوة',
      heading: 'طقس الحمام المغربي',
      intro: 'أربع خطوات بسيطة وأصيلة من البخار الدافئ إلى البشرة الناعمة.',
      cta: 'تسوّق صندوق طقس الحمام',
      steps: [
        { number: '01', title: 'التنعيم', text: 'سخّن البشرة وامسحها بطبقة رقيقة من الصابون البلدي.', productId: 'beldi-black-soap' },
        { number: '02', title: 'التقشير', text: 'اشطف جيداً ثم دلّك بلطف بقفاز الكيسة الرطب.', productId: 'kessa-exfoliating-glove' },
        { number: '03', title: 'التنقية', text: 'امزج غاسول الأطلس المتوسط بالماء الدافئ حتى يصبح عجينة.', productId: 'rhassoul-clay' },
        { number: '04', title: 'الترطيب', text: 'جفف بلطف واضغط قطرات من زيت الأركان غير المحمص.', productId: 'cosmetic-argan' },
      ],
    },
    ourAtlas: {
      kicker: 'أطلسنا',
      heading: 'ثلاث مناطق، مناشئ صادقة',
      subheading: 'ينتمي كل مكوّن إلى منطقة محددة من المغرب تُذكر بأمانة ودقة.',
      origins: [
        { region: 'وادي دادس · جنوب الأطلس الكبير', title: 'الورد الدمشقي', note: 'بتلات قلعة مكونة المقطرة لماء الورد. التوثيق قيد المراجعة.', productId: 'damask-rose-water' },
        { region: 'وادي ملوية · الأطلس المتوسط', title: 'طين جبل الغاسول', note: 'طين معدني قرب ميسور (بولمان) في الأطلس المتوسط لا الكبير.', productId: 'rhassoul-clay' },
        { region: 'سوس ماسة · الأطلس الصغير', title: 'لوز الأركان', note: 'معصور على البارد دون تحميص للعناية بالبشرة والشعر والحمام.', productId: 'cosmetic-argan' },
      ],
    },
    cartExtra: {
      addToRitual: 'أضف إلى طقسك',
      giftMessageLabel: 'رسالة هدية (اختياري)',
      giftMessagePlaceholder: 'اكتب عبارة قصيرة لصندوق الهدية…',
      giftMessageCounter: '{count}/200',
    },
    extraFaq: [
      {
        q: 'ما الفرق بين ماء الورد الدمشقي وماء زهر البرتقال؟',
        a: 'كلاهما ماء زهري شفاف مقطر بالبخار دون أصباغ. يمتاز ماء الورد برائحة ناعمة مناسبة للوجه ومزجه بالغاسول، بينما يمنح ماء زهر البرتقال نفحة منعشة خفيفة لطيفة في المساء.',
      },
      {
        q: 'كيف يُحضّر ويُستخدم طين الغاسول؟',
        a: 'امزج ملعقة أو ملعقتين من الغاسول في وعاء غير معدني مع ماء دافئ أو ماء ورد. يوضع على بشرة أو شعر رطب لمدة 5–10 دقائق ويُشطف قبل الجفاف الكامل. للاستخدام الخارجي فقط؛ يُمنع البلع.',
      },
      {
        q: 'كيف يُستخدم الصابون البلدي مع قفاز الكيسة؟',
        a: 'بعد 5–10 دقائق في البخار أو الدش الساخن، وزّع الصابون البلدي (تجنب العينين)، انتظر 5 دقائق ثم اشطف جيداً. بعد ذلك استخدم قفاز الكيسة الرطب بحركات لطيفة، اشطف مجدداً ثم ضع زيت الأركان.',
      },
      {
        q: 'ماذا يحتوي كل صندوق طقوس؟',
        a: 'يعرض كل صندوق مكوناته وأحجامها الدقيقة في صفحة المنتج، مع حساب القيمة الإجمالية والوفر تلقائياً.',
      },
    ],
    footerShopHeading: 'المتجر',
  },
};
