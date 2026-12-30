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
  showOwnerNotes?: boolean;
  onSearchChange: (q: string) => void;
  onSelectCollection: (collection: CollectionId | 'all') => void;
  onSelectUseArea: (area: UseArea | 'all') => void;
  onNavigateSection: (sectionId: string) => void;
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
  showOwnerNotes = false,
  onSearchChange,
  onSelectCollection,
  onSelectUseArea,
  onNavigateSection,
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
      <div className="px-5 py-4 bg-[#FDFCF9] border-b border-[#BAC6B0] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <AtlasEmblem className="w-6 h-5 text-[#2A3423]" />
          <span className="font-display text-xl font-semibold text-[#181D15]">AtlasBotany</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t.common.close}
          className="p-2 text-[#485042] hover:text-[#181D15] transition-colors cursor-pointer"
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
            onNavigateSection('collection');
          }}
          className="relative"
        >
          <Search className="w-4 h-4 text-[#5D6656] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={ct.nav.searchPlaceholder}
            aria-label={ct.nav.searchPlaceholder}
            className="w-full ps-9 pe-3 py-2.5 bg-[#FDFCF9] border border-[#BAC6B0] text-xs text-[#181D15] outline-none focus:border-[#2A3423] transition-colors"
          />
        </form>

        {/* Thumb-friendly collections (min 48px tap height) */}
        <div className="space-y-2">
          <p className="text-[11px] uppercase tracking-[0.16em] text-[#2A3423] font-medium">{ct.nav.megaByType}</p>
          <div className="divide-y divide-[#D6DFCE] border-y border-[#BAC6B0]">
            {collections.map((col) => (
              <button
                key={col.id}
                type="button"
                onClick={() => {
                  onSelectCollection(col.id);
                  onClose();
                }}
                className="w-full min-h-[56px] py-2 px-1 flex items-center justify-between gap-3 text-start hover:bg-[#FDFCF9] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <img
                    src={COLLECTION_THUMB[col.id]}
                    alt=""
                    width={40}
                    height={40}
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 object-cover bg-[#ECEFE8] shrink-0"
                    loading="lazy"
                  />
                  <span className="min-w-0">
                    <span className="block font-display text-lg text-[#181D15] leading-none truncate">
                      {ct.collections[col.id]}
                    </span>
                    <span className="block text-[11px] text-[#5D6656] truncate mt-1">
                      {ct.collections[`${col.id}Desc` as keyof typeof ct.collections]}
                    </span>
                  </span>
                </span>
                <ChevronRight className="w-4 h-4 text-[#8B6B3E] shrink-0 rtl:rotate-180" />
              </button>
            ))}
          </div>
        </div>

        {/* Shop by need */}
        <div className="space-y-2">
          <p className="text-[11px] uppercase tracking-[0.16em] text-[#2A3423] font-medium">{ct.nav.megaByNeed}</p>
          <div className="grid grid-cols-3 gap-2">
            {useAreas.map((area) => (
              <button
                key={area}
                type="button"
                onClick={() => {
                  onSelectUseArea(area);
                  onClose();
                }}
                className="min-h-[44px] px-2 py-2 text-xs bg-[#FDFCF9] border border-[#BAC6B0] text-[#181D15] hover:border-[#2A3423] transition-colors cursor-pointer"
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
            className="w-full text-start py-2.5 text-sm font-medium text-[#181D15] border-b border-[#D6DFCE] hover:text-[#2A3423] transition-colors cursor-pointer"
          >
            {ct.nav.rituals}
          </button>
          <a
            href="#cooperative"
            onClick={(e) => {
              e.preventDefault();
              onClose();
              onNavigateSection('cooperative');
            }}
            className="block py-2.5 text-sm font-medium text-[#181D15] border-b border-[#D6DFCE] hover:text-[#2A3423] transition-colors"
          >
            {ct.nav.ourAtlas}
          </a>
          {showOwnerNotes && (
            <a
              href="#atelier"
              onClick={(e) => {
                e.preventDefault();
                onClose();
                onNavigateSection('atelier');
              }}
              className="block py-2.5 text-sm font-medium text-[#181D15] border-b border-[#D6DFCE] hover:text-[#2A3423] transition-colors"
            >
              {ct.nav.journal}
            </a>
          )}
          <a
            href="#faq"
            onClick={(e) => {
              e.preventDefault();
              onClose();
              onNavigateSection('faq');
            }}
            className="block py-2.5 text-sm font-medium text-[#181D15] border-b border-[#D6DFCE] hover:text-[#2A3423] transition-colors"
          >
            {ct.nav.faq}
          </a>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenSaved();
            }}
            className="w-full py-2.5 text-sm font-medium text-[#181D15] border-b border-[#D6DFCE] hover:text-[#2A3423] flex items-center justify-between transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Heart className="w-4 h-4 text-[#2A3423]" />
              {t.nav.saved}
            </span>
            <span className="font-mono text-xs text-[#5D6656] tabular-nums">{savedCount}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenAdvisor();
            }}
            className="w-full py-2.5 text-sm font-medium text-[#181D15] border-b border-[#D6DFCE] hover:text-[#2A3423] flex items-center gap-2 transition-colors cursor-pointer"
          >
            <MessageSquareText className="w-4 h-4 text-[#2A3423]" />
            {t.nav.advisor}
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenWholesale();
            }}
            className="w-full text-start py-2.5 text-sm font-medium text-[#181D15] border-b border-[#D6DFCE] hover:text-[#2A3423] transition-colors cursor-pointer"
          >
            {t.footer.wholesaleLink}
          </button>
        </div>

        <div className="space-y-2">
          <p className="text-[11px] uppercase tracking-[0.16em] text-[#2A3423] font-medium">{t.common.language}</p>
          <div className="grid grid-cols-3 gap-1.5">
            {LANGUAGES.map((l) => (
              <button
                key={l.code}
                type="button"
                onClick={() => onChangeLang(l.code)}
                className={`py-2 text-xs border transition-colors cursor-pointer ${
                  lang === l.code
                    ? 'bg-[#2A3423] text-[#FDFCF9] border-[#2A3423]'
                    : 'bg-[#FDFCF9] text-[#485042] border-[#BAC6B0] hover:border-[#2A3423]'
                }`}
              >
                {l.native}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-[11px] uppercase tracking-[0.16em] text-[#2A3423] font-medium">{t.common.currency}</p>
          <div className="grid grid-cols-3 gap-1.5">
            {(['EUR', 'USD', 'MAD'] as Currency[]).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => onChangeCurrency(c)}
                className={`py-2 text-xs font-mono border transition-colors cursor-pointer ${
                  currency === c
                    ? 'bg-[#2A3423] text-[#FDFCF9] border-[#2A3423]'
                    : 'bg-[#FDFCF9] text-[#485042] border-[#BAC6B0] hover:border-[#2A3423]'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
          {currency !== 'EUR' && (
            <p className="text-[11px] text-[#5D6656] leading-snug">{t.common.estimatedCurrencyNote}</p>
          )}
        </div>

        <div className="space-y-1 pt-2 border-t border-[#BAC6B0]">
          <p className="text-[11px] uppercase tracking-[0.16em] text-[#2A3423] font-medium mb-2">{t.footer.colPolicies}</p>
          {POLICY_IDS.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                onClose();
                onOpenPolicy(id);
              }}
              className="block w-full text-start py-1.5 text-xs text-[#485042] hover:text-[#181D15] transition-colors cursor-pointer"
            >
              {t.policies[id].title}
            </button>
          ))}
        </div>
      </nav>
    </AccessibleDialog>
  );
}

