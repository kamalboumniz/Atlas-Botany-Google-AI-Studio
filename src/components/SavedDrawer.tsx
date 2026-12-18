import React from 'react';
import { Heart, Trash2, X } from 'lucide-react';
import { AccessibleDialog } from './AccessibleDialog';
import { OilImageFrame } from './BotanicalVisual';
import { formatPrice, TRANSLATIONS } from '../data/translations';
import { getStartingPriceEur } from '../data/oils';
import type { Currency, Language, OilProduct } from '../types';

interface SavedDrawerProps {
  open: boolean;
  onClose: () => void;
  savedOils: OilProduct[];
  lang: Language;
  currency: Currency;
  onRemove: (oilId: string) => void;
  onOpenOil: (oil: OilProduct) => void;
}

export function SavedDrawer({
  open,
  onClose,
  savedOils,
  lang,
  currency,
  onRemove,
  onOpenOil,
}: SavedDrawerProps) {
  const t = TRANSLATIONS[lang];

  return (
    <AccessibleDialog
      open={open}
      onClose={onClose}
      variant="drawer-end"
      maxWidthClass="max-w-md"
      ariaLabelledBy="saved-drawer-title"
    >
      <div className="px-6 py-4 bg-white border-b border-[#E4E0D8] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Heart className="w-4 h-4 text-[#4F533A]" strokeWidth={1.6} />
          <h2 id="saved-drawer-title" className="font-display text-2xl font-medium text-[#181816]">
            {t.saved.title}
          </h2>
          <span className="font-mono text-xs text-[#6B675E] tabular-nums">({savedOils.length})</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={t.common.close}
          className="p-2 text-[#5C584F] hover:text-[#181816] border border-transparent hover:border-[#E4E0D8] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {savedOils.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-12">
            <Heart className="w-8 h-8 text-[#C5BFB2] mb-3" strokeWidth={1.4} />
            <h3 className="font-display text-2xl text-[#181816]">{t.saved.emptyTitle}</h3>
            <p className="text-sm text-[#6B675E] mt-2 max-w-xs">{t.saved.emptyBody}</p>
          </div>
        ) : (
          savedOils.map((oil) => {
            const href = `/?lang=${lang}&oil=${encodeURIComponent(oil.slug)}`;
            return (
              <div key={oil.id} className="bg-white border border-[#E4E0D8] p-3 flex gap-3">
                <a
                  href={href}
                  onClick={(e) => {
                    e.preventDefault();
                    onClose();
                    onOpenOil(oil);
                  }}
                  className="w-20 shrink-0 block"
                >
                  <OilImageFrame oil={oil} alt={oil.name[lang]} lang={lang} aspectClass="aspect-square" showIndex={false} />
                </a>
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <a
                      href={href}
                      onClick={(e) => {
                        e.preventDefault();
                        onClose();
                        onOpenOil(oil);
                      }}
                      className="font-display text-lg text-[#181816] hover:text-[#4F533A] leading-tight block truncate"
                    >
                      {oil.name[lang]}
                    </a>
                    <p className="text-[11px] font-mono text-[#6B675E] truncate mt-0.5">
                      <bdi dir="ltr">{oil.inci}</bdi>
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-2">
                    <span className="font-mono text-xs text-[#181816] tabular-nums">
                      <bdi dir="ltr">{formatPrice(getStartingPriceEur(oil), currency, lang)}</bdi>
                    </span>
                    <div className="flex items-center gap-2">
                      <a
                        href={href}
                        onClick={(e) => {
                          e.preventDefault();
                          onClose();
                          onOpenOil(oil);
                        }}
                        className="text-xs text-[#4F533A] hover:underline font-medium"
                      >
                        {t.saved.viewProduct}
                      </a>
                      <button
                        type="button"
                        onClick={() => onRemove(oil.id)}
                        aria-label={`${t.saved.remove}: ${oil.name[lang]}`}
                        className="p-1 text-[#7D786E] hover:text-[#9A3A3A] cursor-pointer"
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
