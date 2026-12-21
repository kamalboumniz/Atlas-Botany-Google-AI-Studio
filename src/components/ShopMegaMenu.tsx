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
      className="hidden lg:block absolute inset-x-0 top-full bg-[#FAF9F7] border-b border-[#E4E0D8] shadow-[0_18px_40px_rgba(24,24,22,0.08)] z-40"
    >
      <div className="max-w-7xl mx-auto px-6 lg:px-8 py-8 grid grid-cols-12 gap-8">
        {/* Column 1: Shop by need */}
        <div className="col-span-3 space-y-4">
          <h3 className="text-[11px] uppercase tracking-[0.16em] text-[#6B675E]">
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
                  className="w-full text-start px-3 py-2.5 hover:bg-white border border-transparent hover:border-[#E4E0D8] transition-colors cursor-pointer group"
                >
                  <div className="font-display text-lg text-[#181816] group-hover:text-[#4F533A] flex items-center justify-between">
                    <span>{ct.useAreas[area]}</span>
                    <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 rtl:rotate-180 transition-opacity" />
                  </div>
                  <p className="text-xs text-[#6B675E] mt-0.5 leading-snug">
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
            className="text-xs text-[#4F533A] hover:text-[#181816] underline underline-offset-4 px-3 cursor-pointer"
          >
            {ct.nav.megaViewAll}
          </button>
        </div>

        {/* Column 2: Shop by type */}
        <div className="col-span-6 space-y-4 border-x border-[#E4E0D8] px-8">
          <h3 className="text-[11px] uppercase tracking-[0.16em] text-[#6B675E]">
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
                className="flex items-center gap-3 p-2.5 text-start bg-white/60 hover:bg-white border border-transparent hover:border-[#E4E0D8] transition-colors cursor-pointer group"
              >
                <img
                  src={COLLECTION_THUMB[col.id]}
                  alt={ct.collections[col.id]}
                  width={48}
                  height={48}
                  decoding="async"
                  className="w-12 h-12 object-cover bg-[#EFECE6] shrink-0"
                  loading="lazy"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: col.accentColor }}
                      aria-hidden="true"
                    />
                    <span className="font-display text-lg text-[#181816] group-hover:text-[#4F533A] leading-tight truncate">
                      {ct.collections[col.id]}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#6B675E] line-clamp-2 leading-snug mt-0.5">
                    {ct.collections[`${col.id}Desc` as keyof typeof ct.collections]}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Column 3: Featured */}
        <div className="col-span-3 space-y-4">
          <h3 className="text-[11px] uppercase tracking-[0.16em] text-[#6B675E]">
            {ct.nav.megaFeatured}
          </h3>
          {featuredBox && (
            <button
              type="button"
              onClick={() => {
                onOpenProduct(featuredBox.id);
                onClose();
              }}
              className="w-full text-start bg-white border border-[#E4E0D8] hover:border-[#181816] transition-colors overflow-hidden cursor-pointer group"
            >
              <div className="aspect-[16/10] bg-[#EFECE6] overflow-hidden">
                <img
                  src={imageUrl(MEDIA_IMAGE_BASES.set, 800, 'webp')}
                  alt={featuredBox.name[lang]}
                  width={800}
                  height={500}
                  decoding="async"
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  loading="lazy"
                />
              </div>
              <div className="p-3.5">
                <p className="font-display text-lg text-[#181816] leading-tight">
                  {ct.nav.megaFeaturedTitle}
                </p>
                <p className="text-xs text-[#5C584F] mt-1 leading-snug">
                  {ct.nav.megaFeaturedSub}
                </p>
                <p className="font-mono text-xs text-[#4F533A] mt-2 tabular-nums">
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
              className="text-[#4A463E] hover:text-[#181816] cursor-pointer"
            >
              {ct.nav.megaBestSellers} →
            </button>
            <button
              type="button"
              onClick={() => {
                onSelectFilterMode('new');
                onClose();
              }}
              className="text-[#4A463E] hover:text-[#181816] cursor-pointer"
            >
              {ct.nav.megaNew} →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
