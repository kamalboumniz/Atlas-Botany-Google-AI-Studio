import { OILS } from '../data/oils.ts';
import { TRANSLATIONS } from '../data/translations.ts';
import type { Language, OilProduct } from '../types.ts';

const DEFAULT_BASE_URL = 'https://atlasbotany.com';

const IMAGE_PATH_MAP: Record<string, string> = {
  hero: '/src/assets/images/hero_atlasbotany_showcase_1797622805488.jpg',
  argan: '/src/assets/images/bottle_argan_labeled_1797622806007.jpg',
  prickly: '/src/assets/images/bottle_prickly_pear_labeled_1797622806297.jpg',
  rose: '/src/assets/images/bottle_damask_rose_labeled_1797622807902.jpg',
  botanical: '/src/assets/images/bottle_black_seed_labeled_1797622808346.jpg',
  blueTansy: '/src/assets/images/bottle_blue_tansy_labeled_1797622809228.jpg',
  cooperative: '/src/assets/images/cooperative_women_press_1797621955418.jpg',
};

const CATEGORY_LABELS: Record<string, Record<Language, string>> = {
  facial: {
    en: 'Organic Facial Oils & Anti-Aging Elixirs',
    fr: 'Huiles Visage Bio & Élixirs Anti-Âge',
    de: 'Bio-Gesichtsöle & Anti-Aging-Elixiere',
    es: 'Aceites Faciales Bio y Elixires Antiedad',
    zh: '有机面部精华油',
    ar: 'زيوت الوجه العضوية',
  },
  hair: {
    en: 'Hair & Scalp Treatment Oils',
    fr: 'Huiles Capillaires & Cuir Chevelu',
    de: 'Haar- & Kopfhautöle',
    es: 'Aceites para Cabello y Cuero Cabelludo',
    zh: '护发与头皮护理油',
    ar: 'زيوت الشعر وفروة الرأس',
  },
  culinary: {
    en: 'Gourmet Culinary & Wellness Oils',
    fr: 'Huiles Culinaires & Bien-Être',
    de: 'Speiseöle & Wohlbefinden',
    es: 'Aceites Culinarios y Bienestar',
    zh: '有机膳食与养生油',
    ar: 'زيوت الطبخ والعافية',
  },
  essential: {
    en: 'Pure Steam-Distilled Essential Oils',
    fr: 'Huiles Essentielles Pures Distillées',
    de: 'Reine Ätherische Öle',
    es: 'Aceites Esenciales Puros',
    zh: '纯正单方精油',
    ar: 'الزيوت الأساسية النقية',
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
  const imageUrl = `${cleanBase}${IMAGE_PATH_MAP[oil.imageArchetype] || IMAGE_PATH_MAP.argan}`;
  const productUrl = `${cleanBase}/?lang=${lang}&oil=${encodeURIComponent(oil.slug)}`;

  return {
    '@type': 'Product',
    '@id': `${cleanBase}/#product-${oil.id}`,
    name: oil.name[lang],
    alternateName: oil.inci,
    sku: `AB-${oil.number}-${oil.id.toUpperCase()}`,
    mpn: `ATLAS-${oil.number}`,
    category: CATEGORY_LABELS[oil.category]?.[lang] || oil.category,
    url: productUrl,
    image: [imageUrl],
    description: oil.description[lang],
    keywords: oil.keywords.join(', '),
    countryOfOrigin: {
      '@type': 'Country',
      name: 'Morocco',
      identifier: 'MA',
    },
    brand: {
      '@type': 'Brand',
      name: 'AtlasBotany',
      '@id': `${cleanBase}/#brand`,
    },
    manufacturer: {
      '@id': `${cleanBase}/#organization`,
    },
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: oil.rating.toFixed(2),
      reviewCount: oil.reviewCount,
      bestRating: '5',
      worstRating: '1',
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
            availability: 'https://schema.org/InStock',
            offers: oil.variants.map((variant) => ({
              '@type': 'Offer',
              sku: `AB-${oil.number}-${variant.size.replace(/\s+/g, '').toUpperCase()}`,
              name: `${oil.name[lang]} — ${variant.size}`,
              price: variant.priceEur.toFixed(2),
              priceCurrency: 'EUR',
              availability: variant.inStock
                ? 'https://schema.org/InStock'
                : 'https://schema.org/OutOfStock',
              itemCondition: 'https://schema.org/NewCondition',
              url: productUrl,
              seller: { '@id': `${cleanBase}/#organization` },
              shippingDetails: {
                '@type': 'OfferShippingDetails',
                shippingRate: {
                  '@type': 'MonetaryAmount',
                  value: variant.priceEur >= 120 ? '0.00' : '9.50',
                  currency: 'EUR',
                },
                shippingDestination: [
                  { '@type': 'DefinedRegion', addressCountry: 'FR' },
                  { '@type': 'DefinedRegion', addressCountry: 'DE' },
                  { '@type': 'DefinedRegion', addressCountry: 'ES' },
                  { '@type': 'DefinedRegion', addressCountry: 'US' },
                  { '@type': 'DefinedRegion', addressCountry: 'GB' },
                  { '@type': 'DefinedRegion', addressCountry: 'MA' },
                  { '@type': 'DefinedRegion', addressCountry: 'AE' },
                  { '@type': 'DefinedRegion', addressCountry: 'CN' },
                ],
                deliveryTime: {
                  '@type': 'ShippingDeliveryTime',
                  handlingTime: {
                    '@type': 'QuantitativeValue',
                    minValue: 1,
                    maxValue: 2,
                    unitCode: 'DAY',
                  },
                  transitTime: {
                    '@type': 'QuantitativeValue',
                    minValue: 3,
                    maxValue: 8,
                    unitCode: 'DAY',
                  },
                },
              },
              hasMerchantReturnPolicy: {
                '@type': 'MerchantReturnPolicy',
                applicableCountry: ['MA', 'FR', 'DE', 'ES', 'US', 'GB'],
                returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
                merchantReturnDays: 30,
                returnMethod: 'https://schema.org/ReturnByMail',
                returnFees: 'https://schema.org/ReturnShippingFees',
              },
            })),
          }
        : {
            '@type': 'Offer',
            url: productUrl,
            price: lowPrice.toFixed(2),
            priceCurrency: 'EUR',
            availability: 'https://schema.org/InStock',
            itemCondition: 'https://schema.org/NewCondition',
            seller: { '@id': `${cleanBase}/#organization` },
          },
    additionalProperty: [
      {
        '@type': 'PropertyValue',
        name: 'INCI Botanical Name',
        value: oil.inci,
      },
      {
        '@type': 'PropertyValue',
        name: 'Region of Origin',
        value: `${oil.region}, Morocco`,
      },
      {
        '@type': 'PropertyValue',
        name: 'Extraction Method',
        value: t.extractionLabels[oil.extractionKey],
      },
      {
        '@type': 'PropertyValue',
        name: 'Harvest Season',
        value: oil.harvestSeason,
      },
      {
        '@type': 'PropertyValue',
        name: 'Shelf Life',
        value: `${oil.shelfLifeMonths} months`,
      },
      {
        '@type': 'PropertyValue',
        name: 'Certifications',
        value: oil.certifications.join(', '),
      },
      {
        '@type': 'PropertyValue',
        name: 'Key Active Compounds',
        value: oil.keyCompounds.join(', '),
      },
      {
        '@type': 'PropertyValue',
        name: 'Wholesale Availability',
        value: '1L, 5L, 25L, 200L drums with COA / GC-MS / Phytosanitary Certificate',
      },
    ],
  };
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
      '@type': ['Organization', 'LocalBusiness', 'Store'],
      '@id': `${cleanBase}/#organization`,
      name: 'AtlasBotany',
      legalName: 'Cooperative AtlasBotany',
      alternateName: ['Atlas Botany', 'Coopérative AtlasBotany', 'تعاونية أطلس بوتاني'],
      url: cleanBase,
      logo: `${cleanBase}${IMAGE_PATH_MAP.hero}`,
      image: [
        `${cleanBase}${IMAGE_PATH_MAP.hero}`,
        `${cleanBase}${IMAGE_PATH_MAP.cooperative}`,
        `${cleanBase}${IMAGE_PATH_MAP.argan}`,
        `${cleanBase}${IMAGE_PATH_MAP.prickly}`,
      ],
      description: t.seoDescription,
      slogan: t.hero.title,
      foundingDate: '2014',
      priceRange: '€€',
      currenciesAccepted: 'EUR, USD, MAD',
      paymentAccepted: 'Credit Card, Bank Transfer, Cash on Delivery (Morocco & Select EU)',
      email: 'contact@atlasbotany.com',
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Route de Tiout, Km 4, Arganeraie Biosphere Reserve',
        addressLocality: 'Taroudant',
        addressRegion: 'Souss-Massa',
        postalCode: '83000',
        addressCountry: 'MA',
      },
      geo: {
        '@type': 'GeoCoordinates',
        latitude: 30.4703,
        longitude: -8.877,
      },
      openingHoursSpecification: [
        {
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
          opens: '08:30',
          closes: '18:30',
        },
      ],
      areaServed: [
        { '@type': 'Country', name: 'Morocco' },
        { '@type': 'Country', name: 'France' },
        { '@type': 'Country', name: 'Germany' },
        { '@type': 'Country', name: 'Spain' },
        { '@type': 'Country', name: 'United Kingdom' },
        { '@type': 'Country', name: 'United States' },
        { '@type': 'Country', name: 'Canada' },
        { '@type': 'Country', name: 'United Arab Emirates' },
        { '@type': 'Country', name: 'China' },
        { '@type': 'AdministrativeArea', name: 'Worldwide Export' },
      ],
      hasCredential: [
        {
          '@type': 'EducationalOccupationalCredential',
          credentialCategory: 'Organic Certification',
          name: 'ECOCERT COSMOS Organic',
        },
        {
          '@type': 'EducationalOccupationalCredential',
          credentialCategory: 'Organic Certification',
          name: 'USDA Organic',
        },
        {
          '@type': 'EducationalOccupationalCredential',
          credentialCategory: 'Food & Cosmetic Safety',
          name: 'ONSSA Morocco Sanitary Authorization',
        },
        {
          '@type': 'EducationalOccupationalCredential',
          credentialCategory: 'Origin & Sustainability',
          name: 'UNESCO Souss-Massa Arganeraie Biosphere Reserve Partner',
        },
      ],
      contactPoint: [
        {
          '@type': 'ContactPoint',
          contactType: 'customer service',
          email: 'contact@atlasbotany.com',
          availableLanguage: ['English', 'French', 'German', 'Spanish', 'Chinese', 'Arabic'],
        },
        {
          '@type': 'ContactPoint',
          contactType: 'wholesale sales',
          email: 'export@atlasbotany.com',
          availableLanguage: ['English', 'French', 'Arabic', 'Spanish', 'German', 'Chinese'],
        },
      ],
      knowsAbout: [
        'Organic Moroccan Argan Oil (Argania spinosa)',
        'Prickly Pear Seed Oil (Opuntia ficus-indica)',
        'Damask Rose Oil (Rosa damascena)',
        'Moroccan Blue Tansy Oil (Tanacetum annuum)',
        'Black Seed Nigella Oil (Nigella sativa)',
        'Atlas Cedarwood Essential Oil (Cedrus atlantica)',
        'Moroccan Neroli Oil (Citrus aurantium amara)',
        'Cold-pressed botanical carrier oils',
        'Copper-alembic steam distillation',
        'Fair-trade Amazigh women cooperatives',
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
      sameAs: [
        'https://atlasbotany.com',
        'https://atlasbotany-ecommerce-build.vercel.app',
      ],
    },
    {
      '@type': 'Brand',
      '@id': `${cleanBase}/#brand`,
      name: 'AtlasBotany',
      url: cleanBase,
      logo: `${cleanBase}${IMAGE_PATH_MAP.hero}`,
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

  if (activeOil) {
    graph.push({
      '@type': 'HowTo',
      '@id': `${cleanBase}/#howto-${activeOil.id}`,
      name: `${activeOil.name[lang]} — ${t.product.ritualTitle}`,
      description: activeOil.description[lang],
      step: [
        {
          '@type': 'HowToStep',
          position: 1,
          name: t.product.ritualTitle,
          text: activeOil.ritual[lang],
        },
      ],
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}
