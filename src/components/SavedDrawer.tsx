import React from 'react';
import { Heart, Trash2, X } from 'lucide-react';
import { AccessibleDialog } from './AccessibleDialog';
import { OilImageFrame } from './BotanicalVisual';
import { formatPrice, TRANSLATIONS } from '../data/translations';
import { CATALOG_TRANSLATIONS } from '../data/translationsCatalog';
import { getStartingPriceEur } from '../data/catalog';
import type { CatalogProduct, Currency, Language } from '../types';

interface SavedDrawerProps {
  open: boolean;
  onClose: () => void;
  savedItems: CatalogProduct[];
  lang: Language;
  currency: Currency;
  onRemove: (productId: string) => void;
  onOpenProduct: (product: CatalogProduct) => void;
}

export function SavedDrawer({
  open,
  onClose,
  savedItems,
  lang,
  currency,
  onRemove,
  onOpenProduct,
}: SavedDrawerProps) {
  const t = TRANSLATIONS[lang];
  const ct = CATALOG_TRANSLATIONS[lang];

  return (
    <AccessibleDialog
      open={open}
      onClose={onClose}
      variant="drawer-end"
      maxWidthClass="max-w-md"
      ariaLabelledBy="saved-drawer-title"
    >
      <div className="px-6 py-4 bg-[#FDFCF9] border-b border-[#BAC6B0] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Heart className="w-4 h-4 text-[#2A3423]" strokeWidth={1.6} />
          <h2 id="saved-drawer-title" className="font-display text-2xl font-medium text-[#181D15]">
            {t.saved.title}
          </h2>
          <span className="font-mono text-xs text-[#5D6656] tabular-nums">({savedItems.length})</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t.common.close}
          className="p-2 text-[#485042] hover:text-[#181D15] border border-transparent hover:border-[#BAC6B0] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {savedItems.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-12">
            <Heart className="w-8 h-8 text-[#9BA892] mb-3" strokeWidth={1.4} />
            <h3 className="font-display text-2xl text-[#181D15]">{t.saved.emptyTitle}</h3>
            <p className="text-sm text-[#5D6656] mt-2 max-w-xs">{t.saved.emptyBody}</p>
          </div>
        ) : (
          savedItems.map((item) => {
            const href = `?lang=${lang}#/product/${encodeURIComponent(item.slug)}`;
            const secondaryLine =
              'inci' in item && item.inci
                ? item.inci
                : ct.collections[item.collection || 'oils'];
            return (
              <div
                key={item.id}
                className="bg-[#FDFCF9] border border-[#BAC6B0] hover:border-[#6E7F5E] shadow-[0_3px_12px_rgba(24,29,21,0.06)] transition-colors p-3 flex gap-3"
              >
                <a
                  href={href}
                  onClick={(e) => {
                    e.preventDefault();
                    onClose();
                    onOpenProduct(item);
                  }}
                  className="w-20 shrink-0 block"
                >
                  <OilImageFrame
                    oil={item}
                    alt={item.name[lang]}
                    lang={lang}
                    aspectClass="aspect-[4/5]"
                    showIndex={false}
                    showBadges={false}
                    thumbnail
                  />
                </a>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <a
                      href={href}
                      onClick={(e) => {
                        e.preventDefault();
                        onClose();
                        onOpenProduct(item);
                      }}
                      className="font-display text-lg text-[#181D15] hover:text-[#2A3423] leading-tight block truncate transition-colors"
                    >
                      {item.name[lang]}
                    </a>
                    <p className="text-[11px] font-mono text-[#5D6656] truncate mt-0.5">
                      <bdi dir={'inci' in item && item.inci ? 'ltr' : undefined}>{secondaryLine}</bdi>
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-2">
                    <span className="font-mono text-xs text-[#181D15] tabular-nums">
                      <bdi dir="ltr">{formatPrice(getStartingPriceEur(item), currency, lang)}</bdi>
                    </span>
                    <div className="flex items-center gap-2">
                      <a
                        href={href}
                        onClick={(e) => {
                          e.preventDefault();
                          onClose();
                          onOpenProduct(item);
                        }}
                        className="text-xs text-[#2A3423] hover:underline font-medium"
                      >
                        {t.saved.viewProduct}
                      </a>
                      <button
                        type="button"
                        onClick={() => onRemove(item.id)}
                        aria-label={`${t.saved.remove}: ${item.name[lang]}`}
                        className="p-1 text-[#5D6656] hover:text-[#9A3A3A] transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </AccessibleDialog>
  );
}
