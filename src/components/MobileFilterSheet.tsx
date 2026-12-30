import React from 'react';
import { X } from 'lucide-react';
import { AccessibleDialog } from './AccessibleDialog';
import { getCatalogTranslation, getTranslation } from '../data/locales/runtime';
import type { CollectionId, Language, OilCategory } from '../types';

export interface MobileFilterSheetProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  sortBy: 'featured' | 'priceAsc' | 'priceDesc' | 'name';
  onChangeSortBy: (value: 'featured' | 'priceAsc' | 'priceDesc' | 'name') => void;
  activeCollection: CollectionId | 'all';
  activeCategory: OilCategory | 'all';
  categories: (OilCategory | 'all')[];
  onChangeCategory: (cat: OilCategory | 'all') => void;
  resultCount: number;
}

export function MobileFilterSheet({
  open,
  onClose,
  lang,
  sortBy,
  onChangeSortBy,
  activeCollection,
  activeCategory,
  categories,
  onChangeCategory,
  resultCount,
}: MobileFilterSheetProps) {
  const t = getTranslation(lang);
  const ct = getCatalogTranslation(lang);

  return (
    <AccessibleDialog
      open={open}
      onClose={onClose}
      variant="drawer-end"
      maxWidthClass="max-w-xs"
      ariaLabel={ct.catalogUi.filterAndSort}
    >
      <div className="px-5 py-4 bg-[#FDFCF9] border-b border-[#BAC6B0] flex items-center justify-between">
        <h2 className="font-display text-2xl text-[#181D15]">{ct.catalogUi.filterAndSort}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={t.common.close}
          className="p-2 text-[#485042] hover:text-[#181D15] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="flex-1 overflow-y-auto p-5 space-y-6">
        <div className="space-y-2">
          <label htmlFor="mobile-sort" className="text-[11px] uppercase tracking-[0.14em] text-[#5D6656] block">
            {t.catalog.sortLabel}
          </label>
          <select
            id="mobile-sort"
            value={sortBy}
            onChange={(e) => onChangeSortBy(e.target.value as 'featured' | 'priceAsc' | 'priceDesc' | 'name')}
            className="w-full px-3 py-2.5 bg-[#FDFCF9] border border-[#BAC6B0] text-xs text-[#181D15] outline-none focus:border-[#2A3423]"
          >
            <option value="featured">{t.catalog.sortFeatured}</option>
            <option value="priceAsc">{t.catalog.sortPriceAsc}</option>
            <option value="priceDesc">{t.catalog.sortPriceDesc}</option>
            <option value="name">{t.catalog.sortName}</option>
          </select>
        </div>
        {activeCollection === 'oils' && (
          <div className="space-y-2">
            <p className="text-[11px] uppercase tracking-[0.14em] text-[#5D6656]">{ct.collections.oils}</p>
            <div className="grid grid-cols-2 gap-2">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onChangeCategory(cat)}
                  className={`px-3 py-2 text-xs border transition-colors cursor-pointer ${
                    activeCategory === cat
                      ? 'bg-[#2A3423] text-[#FDFCF9] border-[#2A3423]'
                      : 'bg-[#FDFCF9] text-[#485042] border-[#BAC6B0]'
                  }`}
                >
                  {t.catalog.categories[cat]}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
      <div className="p-5 bg-[#FDFCF9] border-t border-[#BAC6B0]">
        <button
          type="button"
          onClick={onClose}
          className="w-full py-3 bg-[#2A3423] hover:bg-[#181D15] text-[#FDFCF9] text-xs uppercase tracking-[0.14em] transition-colors cursor-pointer"
        >
          {ct.catalogUi.applyFilters} ({resultCount})
        </button>
      </div>
    </AccessibleDialog>
  );
}
