import { CATALOG, getActiveCollections, getActiveUseAreas, isOilProduct } from '../data/catalog.ts';
import { CATALOG_TRANSLATIONS } from '../data/translationsCatalog.ts';
import { TRANSLATIONS } from '../data/translations.ts';
import { FLAT_SHIPPING_FEE_EUR, FREE_SHIPPING_THRESHOLD_EUR } from './commerce.ts';
import type { CatalogProduct, CollectionId, Language, UseArea } from '../types.ts';

export const DEFAULT_BASE_URL = 'https://atlasbotany.com';
export const ALL_LANGUAGES: Language[] = ['en', 'fr', 'de', 'es', 'zh', 'ar'];

const VERIFIED_IMAGE_PATH_MAP: Record<string, string> = {
  argan: '/images/cosmetic-argan-1200.webp',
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

export function buildHomePath(lang: Language): string {
  return `/${lang}`;
}

export function buildProductPath(lang: Language, slug: string): string {
  return `/${lang}/product/${encodeURIComponent(slug)}`;
}

export function buildCollectionPath(lang: Language, collection: CollectionId): string {
  return `/${lang}/shop/${encodeURIComponent(collection)}`;
}

export function buildUseAreaPath(lang: Language, useArea: UseArea): string {
  return `/${lang}/need/${encodeURIComponent(useArea)}`;
}

/**
 * Safely serialize JSON-LD for embedding inside <script type="application/ld+json">.
 * Escapes "<" to "\u003c" (plus line separators) so injected text can never close the script tag.
 */
export function serializeJsonLdSafe(data: unknown): string {
  return JSON.stringify(data)
    .replaceAll('<', '\\u003c')
    .replaceAll('\u2028', '\\u2028')
    .replaceAll('\u2029', '\\u2029');
}

function buildShippingDetails(priceEur: number) {
  const shippingFee = priceEur >= FREE_SHIPPING_THRESHOLD_EUR ? 0 : FLAT_SHIPPING_FEE_EUR;
  return {
    '@type': 'OfferShippingDetails',
    shippingRate: {
      '@type': 'MonetaryAmount',
      value: shippingFee.toFixed(2),
      currency: 'EUR',
    },
    shippingDestination: {
      '@type': 'DefinedRegion',
      addressCountry: ['FR', 'DE', 'ES', 'IT', 'BE', 'NL', 'GB', 'MA'],
    },
    deliveryTime: {
      '@type': 'ShippingDeliveryTime',
      handlingTime: {
        '@type': 'QuantitativeValue',
        minValue: 1,
        maxValue: 3,
        unitCode: 'DAY',
      },
      transitTime: {
        '@type': 'QuantitativeValue',
        minValue: 3,
        maxValue: 10,
        unitCode: 'DAY',
      },
    },
  };
}

function buildReturnPolicy(baseUrl: string, lang: Language) {
  return {
    '@type': 'MerchantReturnPolicy',
    applicableCountry: ['FR', 'DE', 'ES', 'IT', 'BE', 'NL', 'GB', 'MA'],
    returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
    merchantReturnDays: 14,
    returnMethod: 'https://schema.org/ReturnByMail',
    returnFees: 'https://schema.org/ReturnShippingFeesCustomerResponsibility',
    merchantReturnLink: `${baseUrl}${buildHomePath(lang)}#faq`,
  };
}

/**
 * Answer-ready plain summary object for GEO endpoints (/api/catalog.json, /api/geo, llms-full.txt).
 */
export function buildProductAnswerSummary(product: CatalogProduct, lang: Language) {
  const t = TRANSLATIONS[lang];
  const ct = CATALOG_TRANSLATIONS[lang];
  const isOil = isOilProduct(product);
  const prices = product.variants.map((v) => v.priceEur);
  const lowPrice = Math.min(...prices);
  const highPrice = Math.max(...prices);
  const priceLabel =
    lowPrice === highPrice ? `€${lowPrice.toFixed(2)}` : `€${lowPrice.toFixed(2)}–€${highPrice.toFixed(2)}`;
  const sizes = product.variants.map((v) => `${v.size} (€${v.priceEur.toFixed(2)}${v.inStock ? '' : ', out of stock'})`);
  const inci = 'inci' in product && product.inci ? product.inci : undefined;
  const whatItIs = isOil ? t.formulationLabels[product.formulationType] : ct.productKinds[product.kind || 'accessory'];

  return {
    whatItIs,
    origin: product.region,
    inci: inci || 'See product details',
    sizes: sizes.join('; '),
    priceRangeEur: priceLabel,
    safety: product.safetyNote[lang],
    summary: `${product.name[lang]} is a ${whatItIs.toLowerCase()} from ${product.region}. ${product.description[lang]} Sizes: ${sizes.join(', ')}. Safety: ${product.safetyNote[lang]}`,
  };
}

export function buildProductSchema(
  product: CatalogProduct,
  lang: Language,
  baseUrl: string = DEFAULT_BASE_URL
) {
  const cleanBase = baseUrl.replace(/\/$/, '');
  const t = TRANSLATIONS[lang];
  const ct = CATALOG_TRANSLATIONS[lang];
  const isOil = isOilProduct(product);
  const prices = product.variants.map((v) => v.priceEur);
  const lowPrice = Math.min(...prices);
  const highPrice = Math.max(...prices);
  const productUrl = `${cleanBase}${buildProductPath(lang, product.slug)}`;
  const hasAnyStock = product.variants.some((v) => v.inStock);
  const returnPolicy = buildReturnPolicy(cleanBase, lang);

  // CRITICAL: Only emit Product.image when the SKU has a verified matching photograph.
  // Never emit generated/unverified preview renders as verified Product.image URLs.
  const verifiedImageRel = product.verifiedPhoto
    ? VERIFIED_IMAGE_PATH_MAP[product.imageArchetype]
    : undefined;

  // TODO(owner): Add real GS1-registered gtin13 per variant once barcodes are assigned.
  // Never fabricate GTIN/EAN/UPC digits.

  const additionalProperty: Record<string, unknown>[] = [];
  if (isOil) {
    additionalProperty.push(
      {
        '@type': 'PropertyValue',
        name: 'Formulation Type',
        value: t.formulationLabels[product.formulationType],
      },
      {
        '@type': 'PropertyValue',
        name: 'INCI Botanical Name',
        value: product.inci,
      },
      {
        '@type': 'PropertyValue',
        name: 'Plant Part',
        value: product.plantPart,
      },
      {
        '@type': 'PropertyValue',
        name: 'Extraction Method',
        value: t.extractionLabels[product.extractionKey],
      }
    );
  } else {
    additionalProperty.push({
      '@type': 'PropertyValue',
      name: 'Product Type',
      value: ct.productKinds[product.kind || 'accessory'],
    });
    if ('inci' in product && product.inci) {
      additionalProperty.push({
        '@type': 'PropertyValue',
        name: 'INCI Botanical Name',
        value: product.inci,
      });
    }
  }

  additionalProperty.push(
    {
      '@type': 'PropertyValue',
      name: 'Sourcing Region',
      value: product.region,
    },
    {
      '@type': 'PropertyValue',
      name: 'Safety Notice',
      value: product.safetyNote[lang],
    },
    {
      '@type': 'PropertyValue',
      name: 'Photography',
      value: product.verifiedPhoto ? 'Verified batch photograph' : 'Studio presentation photograph',
    }
  );

  const schema: Record<string, unknown> = {
    '@type': 'Product',
    '@id': `${cleanBase}/#product-${product.id}`,
    name: product.name[lang],
    ...('inci' in product && product.inci ? { alternateName: product.inci } : {}),
    sku: `AB-${product.number}-${product.id.toUpperCase()}`,
    mpn: `ATLAS-${product.number}`,
    category: isOil
      ? CATEGORY_LABELS[product.category]?.[lang] || product.category
      : ct.collections[product.collection || 'oils'],
    url: productUrl,
    ...(verifiedImageRel ? { image: [`${cleanBase}${verifiedImageRel}`] } : {}),
    description: product.description[lang],
    keywords: product.keywords.join(', '),
    brand: {
      '@type': 'Brand',
      name: 'AtlasBotany',
      '@id': `${cleanBase}/#brand`,
    },
    offers:
      product.variants.length > 1
        ? {
            '@type': 'AggregateOffer',
            url: productUrl,
            priceCurrency: 'EUR',
            lowPrice: lowPrice.toFixed(2),
            highPrice: highPrice.toFixed(2),
            offerCount: product.variants.length,
            availability: hasAnyStock
              ? 'https://schema.org/PreOrder'
              : 'https://schema.org/OutOfStock',
            offers: product.variants.map((variant) => ({
              '@type': 'Offer',
              sku: `AB-${product.number}-${variant.size.replace(/\s+/g, '').toUpperCase()}`,
              name: `${product.name[lang]} — ${variant.size}`,
              price: variant.priceEur.toFixed(2),
              priceCurrency: 'EUR',
              availability: variant.inStock
                ? 'https://schema.org/PreOrder'
                : 'https://schema.org/OutOfStock',
              itemCondition: 'https://schema.org/NewCondition',
              url: productUrl,
              seller: { '@id': `${cleanBase}/#organization` },
              shippingDetails: buildShippingDetails(variant.priceEur),
              hasMerchantReturnPolicy: returnPolicy,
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
            shippingDetails: buildShippingDetails(lowPrice),
            hasMerchantReturnPolicy: returnPolicy,
          },
    additionalProperty,
  };

  return schema;
}

export function buildAtlasBotanyJsonLd(
  lang: Language = 'en',
  baseUrl: string = DEFAULT_BASE_URL,
  activeProduct?: CatalogProduct | null,
  activeCollection?: CollectionId | null,
  activeUseArea?: UseArea | null
) {
  const cleanBase = baseUrl.replace(/\/$/, '');
  const t = TRANSLATIONS[lang];
  const ct = CATALOG_TRANSLATIONS[lang];
  const activeCollections = getActiveCollections(CATALOG);

  const collectionItemLists = activeCollections.map((col) => {
    const colProducts = CATALOG.filter((p) => p.collection === col.id);
    return {
      '@type': 'ItemList',
      '@id': `${cleanBase}/#collection-${col.id}`,
      name: ct.collections[col.id],
      description: ct.collections[`${col.id}Desc` as keyof typeof ct.collections] || '',
      numberOfItems: colProducts.length,
      url: `${cleanBase}${buildCollectionPath(lang, col.id)}`,
      itemListElement: colProducts.map((p, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        url: `${cleanBase}${buildProductPath(lang, p.slug)}`,
        name: p.name[lang],
      })),
    };
  });

  const breadcrumbItems: Record<string, unknown>[] = [
    {
      '@type': 'ListItem',
      position: 1,
      name: 'AtlasBotany',
      item: `${cleanBase}${buildHomePath(lang)}`,
    },
    {
      '@type': 'ListItem',
      position: 2,
      name: ct.catalogUi.heading,
      item: activeCollection
        ? `${cleanBase}${buildCollectionPath(lang, activeCollection)}`
        : activeUseArea
          ? `${cleanBase}${buildUseAreaPath(lang, activeUseArea)}`
          : `${cleanBase}${buildHomePath(lang)}#collection`,
    },
  ];

  if (activeCollection && !activeProduct) {
    breadcrumbItems[1] = {
      '@type': 'ListItem',
      position: 2,
      name: ct.collections[activeCollection],
      item: `${cleanBase}${buildCollectionPath(lang, activeCollection)}`,
    };
  } else if (activeUseArea && !activeProduct) {
    breadcrumbItems[1] = {
      '@type': 'ListItem',
      position: 2,
      name: ct.useAreas[activeUseArea],
      item: `${cleanBase}${buildUseAreaPath(lang, activeUseArea)}`,
    };
  }

  if (activeProduct) {
    breadcrumbItems.push({
      '@type': 'ListItem',
      position: 3,
      name: activeProduct.name[lang],
      item: `${cleanBase}${buildProductPath(lang, activeProduct.slug)}`,
    });
  }

  const graph: Record<string, unknown>[] = [
    {
      '@type': 'Organization',
      '@id': `${cleanBase}/#organization`,
      name: 'AtlasBotany',
      url: cleanBase,
      logo: {
        '@type': 'ImageObject',
        url: `${cleanBase}/favicon.svg`,
      },
      description: t.seoDescription,
      slogan: t.hero.title,
      email: 'contact@atlasbotany.com',
      // TODO(owner): Add verified registered business address, telephone, and official social sameAs URLs before launch.
      address: {
        '@type': 'PostalAddress',
        addressCountry: 'MA',
      },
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
        name: ct.catalogUi.heading,
        url: `${cleanBase}/api/catalog.json`,
        numberOfItems: CATALOG.length,
        itemListElement: activeCollections.map((col) => ({
          '@type': 'OfferCatalog',
          name: ct.collections[col.id],
          url: `${cleanBase}${buildCollectionPath(lang, col.id)}`,
        })),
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
      inLanguage: ALL_LANGUAGES,
      publisher: { '@id': `${cleanBase}/#organization` },
      potentialAction: {
        '@type': 'SearchAction',
        target: `${cleanBase}${buildHomePath(lang)}?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${cleanBase}/#breadcrumb`,
      itemListElement: breadcrumbItems,
    },
    {
      '@type': 'ItemList',
      '@id': `${cleanBase}/#catalog-itemlist`,
      name: ct.catalogUi.heading,
      description: ct.catalogUi.subheading,
      numberOfItems: CATALOG.length,
      itemListOrder: 'https://schema.org/ItemListOrderAscending',
      itemListElement: CATALOG.map((item, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        url: `${cleanBase}${buildProductPath(lang, item.slug)}`,
        item: buildProductSchema(item, lang, cleanBase),
      })),
    },
    ...collectionItemLists,
    {
      '@type': 'FAQPage',
      '@id': `${cleanBase}/#faq`,
      inLanguage: lang,
      mainEntity: [...t.faq.items, ...ct.extraFaq].map((item) => ({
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

/**
 * Generates an XML sitemap with reciprocal hreflang alternates for all
 * homepages, collections, use-area pages, and products across all 6 languages.
 */
export function buildSitemapXml(baseUrl: string = DEFAULT_BASE_URL, lastmod?: string): string {
  const cleanBase = baseUrl.replace(/\/$/, '');
  const collections = getActiveCollections(CATALOG).map((c) => c.id);
  const useAreas = getActiveUseAreas(CATALOG);
  const modDate = lastmod || new Date().toISOString().slice(0, 10);

  const escapeXml = (s: string) =>
    s
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&apos;');

  const routeGroups: { pathFor: (l: Language) => string; priority: string; changefreq: string }[] = [
    { pathFor: (l) => buildHomePath(l), priority: '1.0', changefreq: 'weekly' },
    ...collections.map((col) => ({
      pathFor: (l: Language) => buildCollectionPath(l, col),
      priority: '0.8',
      changefreq: 'weekly',
    })),
    ...useAreas.map((area) => ({
      pathFor: (l: Language) => buildUseAreaPath(l, area),
      priority: '0.7',
      changefreq: 'weekly',
    })),
    ...CATALOG.map((p) => ({
      pathFor: (l: Language) => buildProductPath(l, p.slug),
      priority: '0.9',
      changefreq: 'weekly',
    })),
  ];

  const entries: string[] = [];
  for (const group of routeGroups) {
    const alternates = ALL_LANGUAGES.map(
      (altLang) =>
        `    <xhtml:link rel="alternate" hreflang="${altLang}" href="${escapeXml(`${cleanBase}${group.pathFor(altLang)}`)}" />`
    );
    alternates.push(
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(`${cleanBase}${group.pathFor('en')}`)}" />`
    );

    for (const lang of ALL_LANGUAGES) {
      entries.push(
        [
          '  <url>',
          `    <loc>${escapeXml(`${cleanBase}${group.pathFor(lang)}`)}</loc>`,
          `    <lastmod>${modDate}</lastmod>`,
          `    <changefreq>${group.changefreq}</changefreq>`,
          `    <priority>${group.priority}</priority>`,
          ...alternates,
          '  </url>',
        ].join('\n')
      );
    }
  }

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...entries,
    '</urlset>',
    '',
  ].join('\n');
}
