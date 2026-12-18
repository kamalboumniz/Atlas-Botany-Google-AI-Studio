import { OILS } from '../data/oils.ts';
import { TRANSLATIONS } from '../data/translations.ts';
import type { Language, OilProduct } from '../types.ts';

const DEFAULT_BASE_URL = 'https://atlasbotany.com';

const VERIFIED_IMAGE_PATH_MAP: Record<string, string> = {
  argan: '/src/assets/images/bottle_argan_labeled_1797622806007.jpg',
};

const CATEGORY_LABELS: Record<string, Record<Language, string>> = {
  facial: {
    en: 'Facial Oils & Botanical Macerates',
    fr: 'Huiles Visage & Macérats Végétaux',
    de: 'Gesichtsöle & Pflanzenmazerate',
    es: 'Aceites Faciales y Macerados Botánicos',
    zh: '面部植物油与浸萃油',
    ar: 'زيوت الوجه والمنقوعات النباتية',
  },
  hair: {
    en: 'Hair & Scalp Care Oils',
    fr: 'Huiles Capillaires & Cuir Chevelu',
    de: 'Haar- & Kopfhautöle',
    es: 'Aceites para Cabello y Cuero Cabelludo',
    zh: '护发与头皮护理油',
    ar: 'زيوت الشعر وفروة الرأس',
  },
  culinary: {
    en: 'Culinary & Finishing Oils',
    fr: 'Huiles Culinaires & Assaisonnement',
    de: 'Speiseöle & Feinkost',
    es: 'Aceites Culinarios y de Acabado',
    zh: '佐餐食用油',
    ar: 'الزيوت الغذائية',
  },
  essential: {
    en: 'Essential Oils (Dilution Required)',
    fr: 'Huiles Essentielles (À Diluer)',
    de: 'Ätherische Öle (Verdünnungspflichtig)',
    es: 'Aceites Esenciales (Requieren Dilución)',
    zh: '单方精油（须稀释使用）',
    ar: 'الزيوت العطرية (تتطلب التخفيف)',
  },
};

export function buildProductSchema(
  oil: OilProduct,
  lang: Language,
  baseUrl: string = DEFAULT_BASE_URL
) {
  const cleanBase = baseUrl.replace(/\/$/, '');
  const t = TRANSLATIONS[lang];
  const prices = oil.variants.map((v) => v.priceEur);
  const lowPrice = Math.min(...prices);
  const highPrice = Math.max(...prices);
  const productUrl = `${cleanBase}/?lang=${lang}&oil=${encodeURIComponent(oil.slug)}`;
  const hasAnyStock = oil.variants.some((v) => v.inStock);

  // CRITICAL: Only emit Product.image when the SKU has a verified matching photograph.
  // Never assign another oil's labeled bottle image.
  const verifiedImageRel = oil.verifiedPhoto ? VERIFIED_IMAGE_PATH_MAP[oil.imageArchetype] : undefined;

  const schema: Record<string, unknown> = {
    '@type': 'Product',
    '@id': `${cleanBase}/#product-${oil.id}`,
    name: oil.name[lang],
    alternateName: oil.inci,
    sku: `AB-${oil.number}-${oil.id.toUpperCase()}`,
    mpn: `ATLAS-${oil.number}`,
    category: CATEGORY_LABELS[oil.category]?.[lang] || oil.category,
    url: productUrl,
    ...(verifiedImageRel ? { image: [`${cleanBase}${verifiedImageRel}`] } : {}),
    description: oil.description[lang],
    keywords: oil.keywords.join(', '),
    brand: {
      '@type': 'Brand',
      name: 'AtlasBotany',
      '@id': `${cleanBase}/#brand`,
    },
    offers:
      oil.variants.length > 1
        ? {
            '@type': 'AggregateOffer',
            url: productUrl,
            priceCurrency: 'EUR',
            lowPrice: lowPrice.toFixed(2),
            highPrice: highPrice.toFixed(2),
            offerCount: oil.variants.length,
            availability: hasAnyStock
              ? 'https://schema.org/PreOrder'
              : 'https://schema.org/OutOfStock',
            offers: oil.variants.map((variant) => ({
              '@type': 'Offer',
              sku: `AB-${oil.number}-${variant.size.replace(/\s+/g, '').toUpperCase()}`,
              name: `${oil.name[lang]} — ${variant.size}`,
              price: variant.priceEur.toFixed(2),
              priceCurrency: 'EUR',
              availability: variant.inStock
                ? 'https://schema.org/PreOrder'
                : 'https://schema.org/OutOfStock',
              itemCondition: 'https://schema.org/NewCondition',
              url: productUrl,
              seller: { '@id': `${cleanBase}/#organization` },
            })),
          }
        : {
            '@type': 'Offer',
            url: productUrl,
            price: lowPrice.toFixed(2),
            priceCurrency: 'EUR',
            availability: hasAnyStock
              ? 'https://schema.org/PreOrder'
              : 'https://schema.org/OutOfStock',
            itemCondition: 'https://schema.org/NewCondition',
            seller: { '@id': `${cleanBase}/#organization` },
          },
    additionalProperty: [
      {
        '@type': 'PropertyValue',
        name: 'Formulation Type',
        value: t.formulationLabels[oil.formulationType],
      },
      {
        '@type': 'PropertyValue',
        name: 'INCI Botanical Name',
        value: oil.inci,
      },
      {
        '@type': 'PropertyValue',
        name: 'Plant Part',
        value: oil.plantPart,
      },
      {
        '@type': 'PropertyValue',
        name: 'Sourcing Region (pending verification)',
        value: `${oil.region}, Morocco`,
      },
      {
        '@type': 'PropertyValue',
        name: 'Extraction Method',
        value: t.extractionLabels[oil.extractionKey],
      },
      {
        '@type': 'PropertyValue',
        name: 'Safety Notice',
        value: oil.safetyNote[lang],
      },
      {
        '@type': 'PropertyValue',
        name: 'Photo Verification Status',
        value: oil.verifiedPhoto ? 'Verified product photograph' : 'Pending verified batch photograph',
      },
    ],
  };

  return schema;
}

export function buildAtlasBotanyJsonLd(
  lang: Language = 'en',
  baseUrl: string = DEFAULT_BASE_URL,
  activeOil?: OilProduct | null
) {
  const cleanBase = baseUrl.replace(/\/$/, '');
  const t = TRANSLATIONS[lang];

  const graph: Record<string, unknown>[] = [
    {
      '@type': 'Organization',
      '@id': `${cleanBase}/#organization`,
      name: 'AtlasBotany',
      url: cleanBase,
      description: t.seoDescription,
      slogan: t.hero.title,
      email: 'contact@atlasbotany.com',
      contactPoint: [
        {
          '@type': 'ContactPoint',
          contactType: 'customer inquiry',
          email: 'contact@atlasbotany.com',
          availableLanguage: ['English', 'French', 'German', 'Spanish', 'Chinese', 'Arabic'],
        },
      ],
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: t.catalog.heading,
        url: `${cleanBase}/api/catalog.json`,
        numberOfItems: OILS.length,
        itemListElement: [
          { '@type': 'OfferCatalog', name: t.catalog.categories.facial },
          { '@type': 'OfferCatalog', name: t.catalog.categories.hair },
          { '@type': 'OfferCatalog', name: t.catalog.categories.culinary },
          { '@type': 'OfferCatalog', name: t.catalog.categories.essential },
        ],
      },
      sameAs: ['https://atlasbotany.com'],
    },
    {
      '@type': 'Brand',
      '@id': `${cleanBase}/#brand`,
      name: 'AtlasBotany',
      url: cleanBase,
      description: t.footer.tagline,
    },
    {
      '@type': 'WebSite',
      '@id': `${cleanBase}/#website`,
      url: cleanBase,
      name: 'AtlasBotany',
      description: t.seoDescription,
      inLanguage: ['en', 'fr', 'de', 'es', 'zh', 'ar'],
      publisher: { '@id': `${cleanBase}/#organization` },
      potentialAction: {
        '@type': 'SearchAction',
        target: `${cleanBase}/?lang=${lang}&q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${cleanBase}/#breadcrumb`,
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'AtlasBotany',
          item: `${cleanBase}/?lang=${lang}`,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: t.catalog.heading,
          item: `${cleanBase}/?lang=${lang}#collection`,
        },
        ...(activeOil
          ? [
              {
                '@type': 'ListItem',
                position: 3,
                name: activeOil.name[lang],
                item: `${cleanBase}/?lang=${lang}&oil=${encodeURIComponent(activeOil.slug)}`,
              },
            ]
          : []),
      ],
    },
    {
      '@type': 'ItemList',
      '@id': `${cleanBase}/#catalog-itemlist`,
      name: t.catalog.heading,
      description: t.catalog.subheading,
      numberOfItems: OILS.length,
      itemListOrder: 'https://schema.org/ItemListOrderAscending',
      itemListElement: OILS.map((oil, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        url: `${cleanBase}/?lang=${lang}&oil=${encodeURIComponent(oil.slug)}`,
        item: buildProductSchema(oil, lang, cleanBase),
      })),
    },
    {
      '@type': 'FAQPage',
      '@id': `${cleanBase}/#faq`,
      inLanguage: lang,
      mainEntity: t.faq.items.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.a,
        },
      })),
    },
  ];

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}
