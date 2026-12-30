import { CATALOG, getActiveCollections, isOilProduct } from '../data/catalog.ts';
import { CATALOG_TRANSLATIONS } from '../data/translationsCatalog.ts';
import { TRANSLATIONS } from '../data/translations.ts';
import type { CatalogProduct, Language } from '../types.ts';

const DEFAULT_BASE_URL = 'https://atlasbotany.ai.studio';
export const CATALOG_LAST_UPDATED = '2026-12-27';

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
  const productUrl = `${cleanBase}/product/${encodeURIComponent(product.slug)}?lang=${lang}`;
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
      name: 'Sourcing Region',
      value: product.region,
    },
    {
      '@type': 'PropertyValue',
      name: 'Usage Ritual',
      value: product.ritual[lang],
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
    countryOfOrigin: {
      '@type': 'Country',
      name: 'Morocco',
    },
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
      url: `${cleanBase}/shop/${col.id}?lang=${lang}`,
      itemListElement: colProducts.map((p, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        url: `${cleanBase}/product/${encodeURIComponent(p.slug)}?lang=${lang}`,
        name: p.name[lang],
      })),
    };
  });

  const graph: Record<string, unknown>[] = [
    {
      '@type': 'Organization',
      '@id': `${cleanBase}/#organization`,
      name: 'AtlasBotany',
      alternateName: 'AtlasBotany Moroccan Botanical House',
      url: cleanBase,
      logo: {
        '@type': 'ImageObject',
        url: `${cleanBase}/favicon.svg`,
        width: 64,
        height: 64,
      },
      description: t.seoDescription,
      slogan: t.hero.title,
      email: 'contact@atlasbotany.com',
      foundingLocation: {
        '@type': 'Place',
        name: 'Morocco (Souss-Massa, Dadès Valley & Middle Atlas)',
      },
      knowsAbout: [
        'Moroccan Argan Oil (Argania spinosa)',
        'Prickly Pear Seed Oil (Opuntia ficus-indica)',
        'Damask Rose Floral Water (Rosa damascena, Kelâat M’Gouna, Dadès Valley)',
        'True Aloe Vera Inner-Leaf Gel (Aloe barbadensis Miller)',
        'Middle Atlas Rhassoul Mineral Clay (Moroccan Lava Clay)',
        'Traditional Moroccan Hammam Ritual (Beldi Black Soap & Kessa Exfoliation)',
        'Cold-Pressed Botanical Carrier Oils & Essential Oils',
      ],
      contactPoint: [
        {
          '@type': 'ContactPoint',
          contactType: 'customer inquiry',
          email: 'contact@atlasbotany.com',
          availableLanguage: ['English', 'French', 'German', 'Spanish', 'Chinese', 'Arabic'],
        },
        {
          '@type': 'ContactPoint',
          contactType: 'wholesale inquiry',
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
          url: `${cleanBase}/shop/${col.id}?lang=${lang}`,
        })),
      },
      sameAs: cleanBase === 'https://atlasbotany.ai.studio' ? [cleanBase] : [cleanBase, 'https://atlasbotany.ai.studio'],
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
      '@type': 'WebPage',
      '@id': activeProduct
        ? `${cleanBase}/product/${encodeURIComponent(activeProduct.slug)}?lang=${lang}#webpage`
        : `${cleanBase}/?lang=${lang}#webpage`,
      url: activeProduct
        ? `${cleanBase}/product/${encodeURIComponent(activeProduct.slug)}?lang=${lang}`
        : `${cleanBase}/?lang=${lang}`,
      name: activeProduct ? `${activeProduct.name[lang]} — AtlasBotany` : t.seoTitle,
      description: activeProduct ? activeProduct.description[lang] : t.seoDescription,
      inLanguage: lang,
      dateModified: CATALOG_LAST_UPDATED,
      isPartOf: { '@id': `${cleanBase}/#website` },
      about: activeProduct
        ? { '@id': `${cleanBase}/#product-${activeProduct.id}` }
        : { '@id': `${cleanBase}/#organization` },
      speakable: {
        '@type': 'SpeakableSpecification',
        cssSelector: ['h1', '#collection h2', '#botanical-guide h2', '#botanical-guide p', '#cooperative h2', '#faq h2'],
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
                item: `${cleanBase}/product/${encodeURIComponent(activeProduct.slug)}?lang=${lang}`,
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
        url: `${cleanBase}/product/${encodeURIComponent(item.slug)}?lang=${lang}`,
        item: buildProductSchema(item, lang, cleanBase),
      })),
    },
    ...collectionItemLists,
    {
      '@type': 'Article',
      '@id': `${cleanBase}/#botanical-guide-article`,
      headline:
        lang === 'fr'
          ? 'Guide Comparatif des Huiles, Hydrolats & Aloès Vrai du Maroc'
          : lang === 'de'
            ? 'Botanischer Vergleichsleitfaden: Marokkanische Öle, Hydrolate & Echte Aloe'
            : lang === 'es'
              ? 'Guía Comparativa de Aceites, Hidrolatos y Aloe Verdadero de Marruecos'
              : lang === 'zh'
                ? '摩洛哥植物油、花水纯露与真芦荟对比选购指南'
                : lang === 'ar'
                  ? 'الدليل المقارن للزيوت المغربية ومياه الأزهار والألوفيرا الطبية'
                  : 'Moroccan Botanical Oils, Hydrosols & True Aloe Comparison Guide',
      description: t.seoDescription,
      inLanguage: lang,
      datePublished: '2026-10-01',
      dateModified: CATALOG_LAST_UPDATED,
      author: { '@id': `${cleanBase}/#organization` },
      publisher: { '@id': `${cleanBase}/#organization` },
      mainEntityOfPage: {
        '@id': activeProduct
          ? `${cleanBase}/product/${encodeURIComponent(activeProduct.slug)}?lang=${lang}#webpage`
          : `${cleanBase}/?lang=${lang}#webpage`,
      },
      url: `${cleanBase}/?lang=${lang}#botanical-guide`,
      about: [
        'Argania spinosa',
        'Opuntia ficus-indica',
        'Rosa damascena',
        'Aloe barbadensis Miller',
        'Moroccan Lava Clay',
      ],
    },
    {
      '@type': 'HowTo',
      '@id': `${cleanBase}/#hammam-ritual-howto`,
      name: ct.hammamBand.heading,
      description: ct.hammamBand.intro,
      inLanguage: lang,
      step: ct.hammamBand.steps.map((s, idx) => ({
        '@type': 'HowToStep',
        position: idx + 1,
        name: s.title,
        text: s.text,
        url: `${cleanBase}/product/${encodeURIComponent(s.productId)}?lang=${lang}`,
      })),
    },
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
