import { CATALOG, getActiveCollections, isOilProduct } from '../data/catalog.ts';
import { CATALOG_TRANSLATIONS } from '../data/translationsCatalog.ts';
import { TRANSLATIONS } from '../data/translations.ts';
import type { CatalogProduct, Language } from '../types.ts';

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
  const productUrl = `${cleanBase}/?lang=${lang}#/product/${encodeURIComponent(product.slug)}`;
  const hasAnyStock = product.variants.some((v) => v.inStock);

  // CRITICAL: Only emit Product.image when the SKU has a verified matching photograph.
  // Never emit generated/unverified preview renders as verified Product.image URLs.
  const verifiedImageRel = product.verifiedPhoto
    ? VERIFIED_IMAGE_PATH_MAP[product.imageArchetype]
    : undefined;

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
      name: 'Sourcing Region (pending verification)',
      value: product.region,
    },
    {
      '@type': 'PropertyValue',
      name: 'Safety Notice',
      value: product.safetyNote[lang],
    },
    {
      '@type': 'PropertyValue',
      name: 'Photo Verification Status',
      value: product.verifiedPhoto ? 'Verified product photograph' : 'Pending verified batch photograph',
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
    additionalProperty,
  };

  return schema;
}

export function buildAtlasBotanyJsonLd(
  lang: Language = 'en',
  baseUrl: string = DEFAULT_BASE_URL,
  activeProduct?: CatalogProduct | null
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
      url: `${cleanBase}/?lang=${lang}#/shop/${col.id}`,
      itemListElement: colProducts.map((p, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        url: `${cleanBase}/?lang=${lang}#/product/${encodeURIComponent(p.slug)}`,
        name: p.name[lang],
      })),
    };
  });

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
        name: ct.catalogUi.heading,
        url: `${cleanBase}/api/catalog.json`,
        numberOfItems: CATALOG.length,
        itemListElement: activeCollections.map((col) => ({
          '@type': 'OfferCatalog',
          name: ct.collections[col.id],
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
          name: ct.catalogUi.heading,
          item: `${cleanBase}/?lang=${lang}#collection`,
        },
        ...(activeProduct
          ? [
              {
                '@type': 'ListItem',
                position: 3,
                name: activeProduct.name[lang],
                item: `${cleanBase}/?lang=${lang}#/product/${encodeURIComponent(activeProduct.slug)}`,
              },
            ]
          : []),
      ],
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
        url: `${cleanBase}/?lang=${lang}#/product/${encodeURIComponent(item.slug)}`,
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
