import React from 'react';
import { Heart, MessageSquareText, X } from 'lucide-react';
import { AccessibleDialog } from './AccessibleDialog';
import { AtlasEmblem } from './BotanicalVisual';
import { LANGUAGES, TRANSLATIONS } from '../data/translations';
import type { Currency, Language, PolicyId } from '../types';

interface MobileMenuDrawerProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  currency: Currency;
  savedCount: number;
  onChangeLang: (lang: Language) => void;
  onChangeCurrency: (currency: Currency) => void;
  onOpenSaved: () => void;
  onOpenAdvisor: () => void;
  onOpenWholesale: () => void;
  onOpenPolicy: (policy: PolicyId) => void;
}

const POLICY_IDS: PolicyId[] = ['contact', 'privacy', 'shipping', 'returns', 'terms'];

export function MobileMenuDrawer({
  open,
  onClose,
  lang,
  currency,
  savedCount,
  onChangeLang,
  onChangeCurrency,
  onOpenSaved,
  onOpenAdvisor,
  onOpenWholesale,
  onOpenPolicy,
}: MobileMenuDrawerProps) {
  const t = TRANSLATIONS[lang];

  return (
    <AccessibleDialog
      open={open}
      onClose={onClose}
      variant="drawer-start"
      maxWidthClass="max-w-xs"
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
        <div className="space-y-1">
          <a
            href="#collection"
            onClick={onClose}
            className="block py-2.5 text-sm font-medium text-[#181816] border-b border-[#ECE8DF] hover:text-[#4F533A]"
          >
            {t.nav.collection}
          </a>
          <a
            href="#cooperative"
            onClick={onClose}
            className="block py-2.5 text-sm font-medium text-[#181816] border-b border-[#ECE8DF] hover:text-[#4F533A]"
          >
            {t.nav.cooperative}
          </a>
          <a
            href="#atelier"
            onClick={onClose}
            className="block py-2.5 text-sm font-medium text-[#181816] border-b border-[#ECE8DF] hover:text-[#4F533A]"
          >
            {t.nav.atelier}
          </a>
          <a
            href="#faq"
            onClick={onClose}
            className="block py-2.5 text-sm font-medium text-[#181816] border-b border-[#ECE8DF] hover:text-[#4F533A]"
          >
            {t.nav.faq}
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
