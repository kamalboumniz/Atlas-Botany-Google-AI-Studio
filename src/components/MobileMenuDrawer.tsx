import React from 'react';
import { ChevronRight, Heart, MessageSquareText, Search, X } from 'lucide-react';
import { AccessibleDialog } from './AccessibleDialog';
import { AtlasEmblem } from './BotanicalVisual';
import { getActiveCollections, getActiveUseAreas } from '../data/catalog';
import { CATALOG_TRANSLATIONS } from '../data/translationsCatalog';
import { imageUrl, MEDIA_IMAGE_BASES, SKU_IMAGE_BASES } from '../data/assets';
import { LANGUAGES, TRANSLATIONS } from '../data/translations';
import type { CollectionId, Currency, Language, PolicyId, UseArea } from '../types';

interface MobileMenuDrawerProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  currency: Currency;
  savedCount: number;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSelectCollection: (collection: CollectionId | 'all') => void;
  onSelectUseArea: (area: UseArea | 'all') => void;
  onChangeLang: (lang: Language) => void;
  onChangeCurrency: (currency: Currency) => void;
  onOpenSaved: () => void;
  onOpenAdvisor: () => void;
  onOpenWholesale: () => void;
  onOpenPolicy: (policy: PolicyId) => void;
}

const POLICY_IDS: PolicyId[] = ['contact', 'privacy', 'shipping', 'returns', 'terms'];

const COLLECTION_THUMB: Record<CollectionId, string> = {
  oils: imageUrl(SKU_IMAGE_BASES['cosmetic-argan'] || MEDIA_IMAGE_BASES.argan, 400, 'webp'),
  floral_waters: imageUrl(MEDIA_IMAGE_BASES.floralWater, 400, 'webp'),
  hammam: imageUrl(MEDIA_IMAGE_BASES.hammam, 400, 'webp'),
  sets: imageUrl(MEDIA_IMAGE_BASES.set, 400, 'webp'),
  accessories: imageUrl(MEDIA_IMAGE_BASES.accessory, 400, 'webp'),
};

export function MobileMenuDrawer({
  open,
  onClose,
  lang,
  currency,
  savedCount,
  searchQuery,
  onSearchChange,
  onSelectCollection,
  onSelectUseArea,
  onChangeLang,
  onChangeCurrency,
  onOpenSaved,
  onOpenAdvisor,
  onOpenWholesale,
  onOpenPolicy,
}: MobileMenuDrawerProps) {
  const t = TRANSLATIONS[lang];
  const ct = CATALOG_TRANSLATIONS[lang];
  const collections = getActiveCollections();
  const useAreas = getActiveUseAreas();

  return (
    <AccessibleDialog
      open={open}
      onClose={onClose}
      variant="drawer-start"
      maxWidthClass="max-w-sm"
      ariaLabel={t.common.menu}
    >
      <div className="px-5 py-4 bg-white border-b border-[#E4E0D8] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <AtlasEmblem className="w-6 h-5 text-[#4F533A]" />
          <span className="font-display text-xl font-semibold text-[#181816]">AtlasBotany</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t.common.close}
          className="p-2 text-[#5C584F] hover:text-[#181816] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto p-5 space-y-6">
        {/* Search at the top */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onClose();
            document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth' });
          }}
          className="relative"
        >
          <Search className="w-4 h-4 text-[#7D786E] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={ct.nav.searchPlaceholder}
            aria-label={ct.nav.searchPlaceholder}
            className="w-full ps-9 pe-3 py-2.5 bg-white border border-[#D7D2C7] text-xs outline-none focus:border-[#181816]"
          />
        </form>

        {/* Thumb-friendly collections (min 48px tap height) */}
        <div className="space-y-2">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#6B675E]">{ct.nav.megaByType}</p>
          <div className="divide-y divide-[#ECE8DF] border-y border-[#E4E0D8]">
            {collections.map((col) => (
              <button
                key={col.id}
                type="button"
                onClick={() => {
                  onSelectCollection(col.id);
                  onClose();
                }}
                className="w-full min-h-[56px] py-2 flex items-center justify-between gap-3 text-start hover:bg-white cursor-pointer"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <img
                    src={COLLECTION_THUMB[col.id]}
                    alt=""
                    width={40}
                    height={40}
                    decoding="async"
                    className="w-10 h-10 object-cover bg-[#EFECE6] shrink-0"
                    loading="lazy"
                  />
                  <span className="min-w-0">
                    <span className="flex items-center gap-1.5">
                      <span
                        className="w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: col.accentColor }}
                        aria-hidden="true"
                      />
                      <span className="font-display text-lg text-[#181816] leading-none truncate">
                        {ct.collections[col.id]}
                      </span>
                    </span>
                    <span className="block text-[11px] text-[#6B675E] truncate mt-1">
                      {ct.collections[`${col.id}Desc` as keyof typeof ct.collections]}
                    </span>
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 text-[#7D786E] shrink-0 rtl:rotate-180" />
              </button>
            ))}
          </div>
        </div>

        {/* Shop by need */}
        <div className="space-y-2">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#6B675E]">{ct.nav.megaByNeed}</p>
          <div className="grid grid-cols-3 gap-2">
            {useAreas.map((area) => (
              <button
                key={area}
                type="button"
                onClick={() => {
                  onSelectUseArea(area);
                  onClose();
                }}
                className="min-h-[44px] px-2 py-2 text-xs bg-white border border-[#D7D2C7] text-[#181816] hover:border-[#181816] cursor-pointer"
              >
                {ct.useAreas[area]}
              </button>
            ))}
          </div>
        </div>

        {/* Secondary links */}
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => {
              onSelectCollection('sets');
              onClose();
            }}
            className="w-full text-start py-2.5 text-sm font-medium text-[#181816] border-b border-[#ECE8DF] hover:text-[#4F533A] cursor-pointer"
          >
            {ct.nav.rituals}
          </button>
          <a
            href="#cooperative"
            onClick={onClose}
            className="block py-2.5 text-sm font-medium text-[#181816] border-b border-[#ECE8DF] hover:text-[#4F533A]"
          >
            {ct.nav.ourAtlas}
          </a>
          <a
            href="#atelier"
            onClick={onClose}
            className="block py-2.5 text-sm font-medium text-[#181816] border-b border-[#ECE8DF] hover:text-[#4F533A]"
          >
            {ct.nav.journal}
          </a>
          <a
            href="#faq"
            onClick={onClose}
            className="block py-2.5 text-sm font-medium text-[#181816] border-b border-[#ECE8DF] hover:text-[#4F533A]"
          >
            {ct.nav.faq}
          </a>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenSaved();
            }}
            className="w-full py-2.5 text-sm font-medium text-[#181816] border-b border-[#ECE8DF] hover:text-[#4F533A] flex items-center justify-between cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Heart className="w-4 h-4 text-[#4F533A]" />
              {t.nav.saved}
            </span>
            <span className="font-mono text-xs text-[#6B675E] tabular-nums">{savedCount}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenAdvisor();
            }}
            className="w-full py-2.5 text-sm font-medium text-[#181816] border-b border-[#ECE8DF] hover:text-[#4F533A] flex items-center gap-2 cursor-pointer"
          >
            <MessageSquareText className="w-4 h-4 text-[#4F533A]" />
            {t.nav.advisor}
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenWholesale();
            }}
            className="w-full text-start py-2.5 text-sm font-medium text-[#181816] border-b border-[#ECE8DF] hover:text-[#4F533A] cursor-pointer"
          >
            {t.footer.wholesaleLink}
          </button>
        </div>

        <div className="space-y-2">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#6B675E]">{t.common.language}</p>
          <div className="grid grid-cols-3 gap-1.5">
            {LANGUAGES.map((l) => (
              <button
                key={l.code}
                type="button"
                onClick={() => onChangeLang(l.code)}
                className={`py-2 text-xs border transition-colors cursor-pointer ${
                  lang === l.code
                    ? 'bg-[#181816] text-[#FAF9F7] border-[#181816]'
                    : 'bg-white text-[#5C584F] border-[#E4E0D8]'
                }`}
              >
                {l.native}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#6B675E]">{t.common.currency}</p>
          <div className="grid grid-cols-3 gap-1.5">
            {(['EUR', 'USD', 'MAD'] as Currency[]).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => onChangeCurrency(c)}
                className={`py-2 text-xs font-mono border transition-colors cursor-pointer ${
                  currency === c
                    ? 'bg-[#181816] text-[#FAF9F7] border-[#181816]'
                    : 'bg-white text-[#5C584F] border-[#E4E0D8]'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
          {currency !== 'EUR' && (
            <p className="text-[11px] text-[#6B675E] leading-snug">{t.common.estimatedCurrencyNote}</p>
          )}
        </div>

        <div className="space-y-1 pt-2 border-t border-[#E4E0D8]">
          <p className="text-[11px] uppercase tracking-[0.14em] text-[#6B675E] mb-2">{t.footer.colPolicies}</p>
          {POLICY_IDS.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                onClose();
                onOpenPolicy(id);
              }}
              className="block w-full text-start py-1.5 text-xs text-[#5C584F] hover:text-[#181816] cursor-pointer"
            >
              {t.policies[id].title}
            </button>
          ))}
        </div>
      </nav>
    </AccessibleDialog>
  );
}

