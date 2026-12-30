import React from 'react';
import { ArrowRight, Check } from 'lucide-react';
import type { CatalogProduct, CollectionId, Currency, Language } from '../types.ts';
import {
  CATALOG,
  CATALOG_BY_ID,
  getActiveCollections,
  getDisplaySetSavingsEur,
  getStartingPriceEur,
  isSetProduct,
} from '../data/catalog.ts';
import { formatPrice } from '../data/locales/core.ts';
import { getCatalogTranslation, getTranslation } from '../data/locales/runtime.ts';
import { SKU_IMAGE_BASES } from '../data/assets.ts';
import { BotanicalDivider, OilImageFrame, ResponsivePicture } from './BotanicalVisual.tsx';
import { FavoriteButton } from './FavoriteButton.tsx';
import { trackEvent } from '../utils/analytics.ts';

export const HERO_SEO_HEADLINE: Record<Language, string> = {
  en: 'Single-Origin Moroccan Botanical Oils, Hydrosols & Hammam Rituals',
  fr: 'Huiles Botaniques du Maroc, Hydrolats & Rituels du Hammam d’Origine Unique',
  de: 'Sortenreine marokkanische Pflanzenöle, Hydrolate & Hammam-Rituale',
  es: 'Aceites Botánicos de Marruecos, Hidrolatos y Rituales de Hammam de Origen Único',
  zh: '摩洛哥单一产地植物油、纯露花水与传统摩洛哥浴护理',
  ar: 'زيوت نباتية مغربية أحادية المصدر، مياه أزهار وطقوس الحمام التقليدي',
};

const TRUST_CUES: Record<Language, string[]> = {
  en: [
    'Single-origin Moroccan traceability',
    'Batch & COA docs on request',
    'EU & international shipping · Free €120+',
    'Order inquiry reply within 24h',
  ],
  fr: [
    'Traçabilité marocaine d’origine unique',
    'Fiches de lot & COA sur demande',
    'Expédition UE & internationale · Offerte dès 120 €',
    'Réponse aux demandes sous 24 h',
  ],
  de: [
    'Sortenreine marokkanische Rückverfolgbarkeit',
    'Chargen- & COA-Dokumente auf Anfrage',
    'EU- & weltweiter Versand · Frei ab 120 €',
    'Antwort auf Bestellanfragen binnen 24 Std.',
  ],
  es: [
    'Trazabilidad marroquí de origen único',
    'Fichas de lote y COA bajo solicitud',
    'Envío UE e internacional · Gratis desde 120 €',
    'Respuesta a pedidos en menos de 24 h',
  ],
  zh: [
    '摩洛哥单一产地溯源',
    '可按需提供批次及 COA 质检文件',
    '欧盟及国际配送 · 满 €120 免邮',
    '订单咨询 24 小时内回复',
  ],
  ar: [
    'تتبّع كامل للمصدر في المغرب',
    'وثائق الدفعة وشهادات التحليل عند الطلب',
    'شحن لأوروبا والعالم · مجاني ابتداءً من 120€',
    'الرد على طلبات الشراء خلال 24 ساعة',
  ],
};

interface CuratedCopy {
  shopByTypeKicker: string;
  shopByTypeHeading: string;
  itemsWord: string;
  featuredKicker: string;
  featuredHeading: string;
  featuredSub: string;
  discoveryCallout: string;
  browseAllCta: string;
}

const CURATED_COPY: Record<Language, CuratedCopy> = {
  en: {
    shopByTypeKicker: 'Five Moroccan Collections',
    shopByTypeHeading: 'Shop by Type',
    itemsWord: 'items',
    featuredKicker: 'Best Sellers & Discovery',
    featuredHeading: 'Start with our signature Moroccan essentials',
    featuredSub:
      'New to AtlasBotany? Begin with the €39 Oil Discovery Set (5 × 10 ml) to compare our core facial and hair oils side by side before choosing full sizes.',
    discoveryCallout: 'Discovery Spotlight',
    browseAllCta: 'Browse all 39 botanicals',
  },
  fr: {
    shopByTypeKicker: 'Cinq Collections Marocaines',
    shopByTypeHeading: 'Explorer par type',
    itemsWord: 'produits',
    featuredKicker: 'Favoris & Découverte',
    featuredHeading: 'Commencer par nos essentiels signatures',
    featuredSub:
      'Vous découvrez AtlasBotany ? Le Coffret Découverte des Huiles (39 €, 5 × 10 ml) permet de comparer nos huiles phares avant de choisir le grand format.',
    discoveryCallout: 'Coup de cœur découverte',
    browseAllCta: 'Parcourir les 39 produits',
  },
  de: {
    shopByTypeKicker: 'Fünf marokkanische Kollektionen',
    shopByTypeHeading: 'Nach Kategorie entdecken',
    itemsWord: 'Artikel',
    featuredKicker: 'Bestseller & Entdeckung',
    featuredHeading: 'Beginnen Sie mit unseren beliebtesten Klassikern',
    featuredSub:
      'Neu bei AtlasBotany? Mit dem Öl-Entdeckungsset (39 €, 5 × 10 ml) vergleichen Sie unsere wichtigsten Öle in Ruhe vor der Vollgröße.',
    discoveryCallout: 'Entdecker-Empfehlung',
    browseAllCta: 'Alle 39 Produkte ansehen',
  },
  es: {
    shopByTypeKicker: 'Cinco Colecciones Marroquíes',
    shopByTypeHeading: 'Explorar por tipo',
    itemsWord: 'productos',
    featuredKicker: 'Favoritos y Descubrimiento',
    featuredHeading: 'Empieza con nuestros esenciales emblemáticos',
    featuredSub:
      '¿Primera vez en AtlasBotany? El Set Descubrimiento de Aceites (39 €, 5 × 10 ml) permite probar cinco aceites antes de elegir el formato completo.',
    discoveryCallout: 'Destacado para descubrir',
    browseAllCta: 'Ver los 39 productos',
  },
  zh: {
    shopByTypeKicker: '五大摩洛哥植物系列',
    shopByTypeHeading: '按品类浏览',
    itemsWord: '款',
    featuredKicker: '人气精选与体验入门',
    featuredHeading: '从摩洛哥代表单品开启日常仪式',
    featuredSub:
      '初次接触 AtlasBotany？推荐从 €39 植物油探索体验套装（5 × 10 ml）入手，对比质地与肤感后再选购正装。',
    discoveryCallout: '入门精选',
    browseAllCta: '浏览全部 39 款产品',
  },
  ar: {
    shopByTypeKicker: 'خمس مجموعات مغربية',
    shopByTypeHeading: 'تسوّق حسب النوع',
    itemsWord: 'منتجات',
    featuredKicker: 'الأكثر طلباً والاكتشاف',
    featuredHeading: 'ابدأ بأبرز أساسيات أطلس بوتاني',
    featuredSub:
      'تزور أطلس بوتاني لأول مرة؟ ابدأ بمجموعة اكتشاف الزيوت (39 يورو، 5 × 10 مل) لمقارنة الزيوت الأساسية قبل اختيار الحجم الكامل.',
    discoveryCallout: 'خيار الاكتشاف الأبرز',
    browseAllCta: 'تصفّح جميع المنتجات الـ 39',
  },
};

const COLLECTION_PREVIEW_IMG: Record<CollectionId, string> = {
  oils: SKU_IMAGE_BASES['cosmetic-argan'],
  floral_waters: SKU_IMAGE_BASES['damask-rose-water'],
  hammam: SKU_IMAGE_BASES['rhassoul-clay'],
  sets: SKU_IMAGE_BASES['oil-discovery-set'],
  accessories: SKU_IMAGE_BASES['atlas-cedar-wood-comb'],
};

const FEATURED_DISCOVERY_IDS = [
  'oil-discovery-set',
  'cosmetic-argan',
  'prickly-pear-seed',
  'hammam-ritual-box',
] as const;

export const HeroTrustStrip: React.FC<{ lang: Language }> = ({ lang }) => {
  const cues = TRUST_CUES[lang];
  return (
    <div
      aria-label="Trust & shipping details"
      className="mt-7 lg:mt-9 px-4 sm:px-6 py-3 bg-[#FDFCF9] border border-[#BAC6B0] shadow-[0_4px_14px_-8px_rgba(24,29,21,0.1)] flex flex-wrap items-center justify-center gap-x-3.5 gap-y-1.5 text-xs sm:text-[13px] text-[#23301B]"
    >
      {cues.map((cue, idx) => (
        <React.Fragment key={cue}>
          {idx > 0 && (
            <span aria-hidden="true" className="text-[#8B6B3E] hidden sm:inline">
              ·
            </span>
          )}
          <span className="font-medium text-[#181D15]">{cue}</span>
        </React.Fragment>
      ))}
    </div>
  );
};

interface CuratedHomepageSectionsProps {
  lang: Language;
  currency: Currency;
  savedIds: string[];
  addedCardId: string | null;
  onSelectCollection: (col: CollectionId | 'all') => void;
  onBrowseAll: () => void;
  onOpenProduct: (product: CatalogProduct) => void;
  onAddToCart: (product: CatalogProduct, size: string, priceEur: number, openBag?: boolean) => void;
  onToggleSave: (productId: string) => void;
}

export const CuratedHomepageSections: React.FC<CuratedHomepageSectionsProps> = ({
  lang,
  currency,
  savedIds,
  addedCardId,
  onSelectCollection,
  onBrowseAll,
  onOpenProduct,
  onAddToCart,
  onToggleSave,
}) => {
  const t = getTranslation(lang);
  const ct = getCatalogTranslation(lang);
  const copy = CURATED_COPY[lang];
  const collections = getActiveCollections(CATALOG);
  const featuredProducts = FEATURED_DISCOVERY_IDS.map((id) => CATALOG_BY_ID[id]).filter(
    (p): p is CatalogProduct => Boolean(p)
  );

  return (
    <>
      {/* Curated Section 1: Shop by Type (5 Collections) */}
      <section
        id="shop-by-type"
        className="scroll-mt-44 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-14"
      >
        <BotanicalDivider className="mb-10" />
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#74562B] font-semibold">
              {copy.shopByTypeKicker}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#181D15] mt-1.5">
              {copy.shopByTypeHeading}
            </h2>
          </div>
          <button
            type="button"
            data-analytics-event="cta_click"
            onClick={() => {
              trackEvent('cta_click', { cta_name: 'browse_all_catalog', location: 'shop_by_type', lang });
              onBrowseAll();
            }}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-[#2A3423] hover:text-[#181D15] border-b border-[#8B6B3E]/55 hover:border-[#181D15] pb-0.5 transition-colors cursor-pointer"
          >
            <span>{copy.browseAllCta}</span>
            <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {collections.map((col, idx) => {
            const count = CATALOG.filter((p) => p.collection === col.id).length;
            const desc = String(ct.collections[`${col.id}Desc` as keyof typeof ct.collections] || '');
            const imgBase = COLLECTION_PREVIEW_IMG[col.id];
            return (
              <button
                key={col.id}
                type="button"
                onClick={() => {
                  trackEvent('cta_click', { cta_name: `shop_by_type_${col.id}`, location: 'shop_by_type', lang });
                  onSelectCollection(col.id);
                }}
                className="group text-start bg-[#FDFCF9] border border-[#BAC6B0] hover:border-[#6E7F5E] shadow-[0_4px_16px_rgba(24,29,21,0.06)] hover:shadow-[0_16px_34px_-16px_rgba(24,29,21,0.18)] motion-safe:hover:-translate-y-0.5 transition-[transform,box-shadow,border-color] duration-200 overflow-hidden cursor-pointer flex flex-col"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#ECEFE8]">
                  <ResponsivePicture
                    base={imgBase}
                    alt={ct.collections[col.id]}
                    width={800}
                    height={600}
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 20vw"
                    className="w-full h-full object-cover motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover:scale-[1.04]"
                  />
                </div>
                <div className="p-4 space-y-1.5 flex-1 w-full flex flex-col justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#74562B] tabular-nums">
                      <span>0{idx + 1}</span>
                      <span>
                        {count} {copy.itemsWord}
                      </span>
                    </div>
                    <h3 className="font-display text-lg sm:text-xl font-medium text-[#181D15] group-hover:text-[#2A3423] transition-colors leading-snug">
                      {ct.collections[col.id]}
                    </h3>
                    <p className="text-xs text-[#485042] line-clamp-2 leading-relaxed">{desc}</p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Curated Section 2: Best Sellers & Discovery Row (Spotlighting €39 Oil Discovery Set) */}
      <section
        id="featured-discovery"
        className="scroll-mt-44 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div className="max-w-2xl">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#74562B] font-semibold">
              {copy.featuredKicker}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#181D15] mt-1.5">
              {copy.featuredHeading}
            </h2>
            <p className="text-sm text-[#485042] mt-2 leading-relaxed">{copy.featuredSub}</p>
          </div>
          <button
            type="button"
            data-analytics-event="cta_click"
            onClick={() => {
              trackEvent('cta_click', { cta_name: 'browse_all_catalog', location: 'featured_discovery', lang });
              onBrowseAll();
            }}
            className="self-start md:self-auto shrink-0 inline-flex items-center gap-2 px-5 py-3 border border-[#23301B] bg-[#FDFCF9] text-[#181D15] hover:bg-[#23301B] hover:text-[#FDFCF9] text-xs uppercase tracking-[0.14em] font-semibold transition-colors duration-200 cursor-pointer"
          >
            <span>{copy.browseAllCta}</span>
            <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {featuredProducts.map((product) => {
            const firstAvailable = product.variants.find((v) => v.inStock);
            const minPrice = getStartingPriceEur(product);
            const saved = savedIds.includes(product.id);
            const isAdded = addedCardId === product.id;
            const isDiscoverySpotlight = product.id === 'oil-discovery-set';
            const setSavings = isSetProduct(product) ? getDisplaySetSavingsEur(product) : 0;
            const href = `/product/${encodeURIComponent(product.slug)}?lang=${lang}`;

            return (
              <article
                key={product.id}
                className={`group bg-[#FDFCF9] border flex flex-col justify-between transition-[transform,box-shadow,border-color] duration-200 motion-safe:hover:-translate-y-0.5 ${
                  isDiscoverySpotlight
                    ? 'border-[#8B6B3E] shadow-[0_12px_28px_-14px_rgba(116,86,43,0.28)]'
                    : 'border-[#BAC6B0] shadow-[0_4px_16px_rgba(24,29,21,0.07)] hover:border-[#6E7F5E]'
                }`}
              >
                <div className="relative">
                  <div className="relative">
                    <OilImageFrame
                      oil={product}
                      alt={product.name[lang]}
                      lang={lang}
                      aspectClass="aspect-[4/5]"
                      showIndex={false}
                      showPreviewTag={false}
                    />
                    <span
                      className={`absolute top-2.5 start-2.5 z-10 pointer-events-none px-2.5 py-0.5 text-[10px] font-medium tracking-wide border ${
                        isDiscoverySpotlight
                          ? 'bg-[#23301B] text-[#FDFCF9] border-[#23301B]'
                          : 'bg-[#FDFCF9]/94 backdrop-blur-xs text-[#181D15] border-[#BAC6B0]'
                      }`}
                    >
                      {isDiscoverySpotlight
                        ? copy.discoveryCallout
                        : setSavings >= 3
                          ? ct.catalogUi.badgeSave.replace(
                              '{amount}',
                              formatPrice(setSavings, currency, lang).replace(/\.00\b/, '')
                            )
                          : ct.catalogUi.badgeBestSeller}
                    </span>
                    <FavoriteButton
                      productId={product.id}
                      productName={product.name[lang]}
                      isSaved={saved}
                      lang={lang}
                      onToggle={onToggleSave}
                      className="absolute top-2.5 end-2.5 z-20"
                    />
                  </div>

                  <div className="p-3.5 sm:p-4 space-y-1.5">
                    <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#74562B] tabular-nums">
                      No. {product.number} · {ct.collections[product.collection || 'oils']}
                    </p>
                    <h3 className="font-display text-lg sm:text-[21px] font-medium text-[#181D15] leading-snug">
                      <a
                        href={href}
                        onClick={(e) => {
                          e.preventDefault();
                          onOpenProduct(product);
                        }}
                        className="hover:text-[#2A3423] transition-colors after:absolute after:inset-0 after:z-10 focus-visible:outline-none focus-visible:underline"
                      >
                        {product.name[lang]}
                      </a>
                    </h3>
                    <p className="text-xs text-[#485042] line-clamp-2 leading-relaxed">
                      {product.subtitle[lang]}
                    </p>
                  </div>
                </div>

                <div className="relative z-20 px-3.5 pb-3.5 sm:px-4 sm:pb-4 pt-3 border-t border-[#E5EAE0] flex items-center justify-between gap-2">
                  <div>
                    <div className="font-mono text-xs sm:text-sm font-medium text-[#181D15] tabular-nums">
                      <span className="text-[10px] font-sans text-[#5D6656] me-1">{ct.catalogUi.fromPrice}</span>
                      <bdi dir="ltr">{formatPrice(minPrice, currency, lang)}</bdi>
                    </div>
                    <div className="text-[10px] text-[#2A3423] mt-0.5">
                      {firstAvailable?.size}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!firstAvailable}
                    onClick={() =>
                      firstAvailable && onAddToCart(product, firstAvailable.size, firstAvailable.priceEur, false)
                    }
                    className={`px-3 sm:px-3.5 py-2 text-[11px] font-medium transition-colors duration-150 flex items-center gap-1 cursor-pointer shrink-0 ${
                      isAdded
                        ? 'bg-[#3A4830] text-[#FDFCF9]'
                        : 'bg-[#2A3423] text-[#FDFCF9] hover:bg-[#181D15]'
                    }`}
                  >
                    {isAdded ? <Check className="w-3 h-3" /> : null}
                    <span>{isAdded ? t.catalog.added : t.catalog.quickAdd}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </>
  );
};
