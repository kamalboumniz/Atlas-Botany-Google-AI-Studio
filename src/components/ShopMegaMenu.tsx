import React, { useEffect, useRef } from 'react';
import { ArrowRight } from 'lucide-react';
import { CATALOG_BY_ID, getActiveCollections, getActiveUseAreas, getStartingPriceEur } from '../data/catalog';
import { CATALOG_TRANSLATIONS } from '../data/translationsCatalog';
import { imageUrl, MEDIA_IMAGE_BASES, SKU_IMAGE_BASES } from '../data/assets';
import { formatPrice } from '../data/translations';
import type { CollectionId, Currency, Language, UseArea } from '../types';

interface ShopMegaMenuProps {
  open: boolean;
  focusFirstOnOpen?: boolean;
  lang: Language;
  currency: Currency;
  onClose: (returnFocus?: boolean) => void;
  onSelectCollection: (collection: CollectionId | 'all') => void;
  onSelectUseArea: (area: UseArea | 'all') => void;
  onSelectFilterMode: (mode: 'bestSeller' | 'new') => void;
  onOpenProduct: (productId: string) => void;
}

const COLLECTION_THUMB: Record<CollectionId, string> = {
  oils: imageUrl(SKU_IMAGE_BASES['cosmetic-argan'] || MEDIA_IMAGE_BASES.argan, 400, 'webp'),
  floral_waters: imageUrl(MEDIA_IMAGE_BASES.floralWater, 400, 'webp'),
  hammam: imageUrl(MEDIA_IMAGE_BASES.hammam, 400, 'webp'),
  sets: imageUrl(MEDIA_IMAGE_BASES.set, 400, 'webp'),
  accessories: imageUrl(MEDIA_IMAGE_BASES.accessory, 400, 'webp'),
};

export function ShopMegaMenu({
  open,
  focusFirstOnOpen = false,
  lang,
  currency,
  onClose,
  onSelectCollection,
  onSelectUseArea,
  onSelectFilterMode,
  onOpenProduct,
}: ShopMegaMenuProps) {
  const ct = CATALOG_TRANSLATIONS[lang];
  const panelRef = useRef<HTMLDivElement | null>(null);
  const collections = getActiveCollections();
  const useAreas = getActiveUseAreas();
  const featuredBox = CATALOG_BY_ID['hammam-ritual-box'];

  useEffect(() => {
    if (!open) return;
    if (focusFirstOnOpen && panelRef.current) {
      const firstFocusable = panelRef.current.querySelector<HTMLElement>('button, a');
      firstFocusable?.focus();
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, focusFirstOnOpen, onClose]);

  if (!open) return null;

  return (
    <div
      ref={panelRef}
      role="region"
      aria-label={ct.nav.shop}
      className="hidden lg:block absolute inset-x-0 top-full bg-[#FBF9F4] border-b border-[#DDD4C4] shadow-[0_24px_48px_rgba(27,25,22,0.12)] z-40"
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-8 py-8 grid grid-cols-12 gap-8">
        {/* Column 1: Shop by need */}
        <div className="col-span-3 space-y-4">
          <h3 className="text-[11px] uppercase tracking-[0.18em] text-[#8B6B3E] font-medium">
            {ct.nav.megaByNeed}
          </h3>
          <ul className="space-y-1">
            {useAreas.map((area) => (
              <li key={area}>
                <button
                  type="button"
                  onClick={() => {
                    onSelectUseArea(area);
                    onClose();
                  }}
                  className="w-full text-start px-3 py-2.5 hover:bg-[#F3EEE4]/80 border border-transparent hover:border-[#DDD4C4] transition-colors cursor-pointer group"
                >
                  <div className="font-display text-lg text-[#1B1916] group-hover:text-[#3D4632] flex items-center justify-between transition-colors">
                    <span>{ct.useAreas[area]}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-[#8B6B3E] opacity-0 group-hover:opacity-100 rtl:rotate-180 transition-opacity" />
                  </div>
                  <p className="text-xs text-[#6E6659] mt-0.5 leading-snug">
                    {ct.useAreas[`${area}Desc` as 'faceDesc' | 'hairDesc' | 'bodyDesc']}
                  </p>
                </button>
              </li>
            ))}
          </ul>
          <button
            type="button"
            onClick={() => {
              onSelectCollection('all');
              onSelectUseArea('all');
              onClose();
            }}
            className="text-xs text-[#3D4632] hover:text-[#1B1916] underline underline-offset-4 px-3 cursor-pointer transition-colors"
          >
            {ct.nav.megaViewAll}
          </button>
        </div>

        {/* Column 2: Shop by type */}
        <div className="col-span-6 space-y-4 border-x border-[#E8E1D3] px-8">
          <h3 className="text-[11px] uppercase tracking-[0.18em] text-[#8B6B3E] font-medium">
            {ct.nav.megaByType}
          </h3>
          <div className="grid grid-cols-2 gap-2.5">
            {collections.map((col) => (
              <button
                key={col.id}
                type="button"
                onClick={() => {
                  onSelectCollection(col.id);
                  onClose();
                }}
                className="flex items-center gap-3 p-2.5 text-start bg-[#F3EEE4]/55 hover:bg-[#F3EEE4] border border-transparent hover:border-[#DDD4C4] transition-colors cursor-pointer group"
              >
                <img
                  src={COLLECTION_THUMB[col.id]}
                  alt={ct.collections[col.id]}
                  width={48}
                  height={48}
                  decoding="async"
                  className="w-12 h-12 object-cover bg-[#E9E2D4] shrink-0"
                  loading="lazy"
                />
                <div className="min-w-0">
                  <div className="font-display text-lg text-[#1B1916] group-hover:text-[#3D4632] leading-tight truncate transition-colors">
                    {ct.collections[col.id]}
                  </div>
                  <p className="text-[11px] text-[#6E6659] line-clamp-2 leading-snug mt-0.5">
                    {ct.collections[`${col.id}Desc` as keyof typeof ct.collections]}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Column 3: Featured */}
        <div className="col-span-3 space-y-4">
          <h3 className="text-[11px] uppercase tracking-[0.18em] text-[#8B6B3E] font-medium">
            {ct.nav.megaFeatured}
          </h3>
          {featuredBox && (
            <button
              type="button"
              onClick={() => {
                onOpenProduct(featuredBox.id);
                onClose();
              }}
              className="w-full text-start bg-[#F3EEE4]/55 border border-[#DDD4C4] hover:border-[#3D4632] transition-colors overflow-hidden cursor-pointer group"
            >
              <div className="aspect-[16/10] bg-[#E9E2D4] overflow-hidden">
                <img
                  src={imageUrl(MEDIA_IMAGE_BASES.set, 800, 'webp')}
                  alt={featuredBox.name[lang]}
                  width={800}
                  height={500}
                  decoding="async"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.035]"
                  loading="lazy"
                />
              </div>
              <div className="p-3.5">
                <p className="font-display text-lg text-[#1B1916] group-hover:text-[#3D4632] leading-tight transition-colors">
                  {ct.nav.megaFeaturedTitle}
                </p>
                <p className="text-xs text-[#575148] mt-1 leading-snug">
                  {ct.nav.megaFeaturedSub}
                </p>
                <p className="font-mono text-xs text-[#3D4632] mt-2 tabular-nums">
                  <bdi dir="ltr">{formatPrice(getStartingPriceEur(featuredBox), currency, lang)}</bdi>
                </p>
              </div>
            </button>
          )}
          <div className="flex flex-col items-start gap-1.5 pt-1 text-xs">
            <button
              type="button"
              onClick={() => {
                onSelectFilterMode('bestSeller');
                onClose();
              }}
              className="text-[#575148] hover:text-[#1B1916] cursor-pointer transition-colors"
            >
              {ct.nav.megaBestSellers} →
            </button>
            <button
              type="button"
              onClick={() => {
                onSelectFilterMode('new');
                onClose();
              }}
              className="text-[#575148] hover:text-[#1B1916] cursor-pointer transition-colors"
            >
              {ct.nav.megaNew} →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
