import React, { useEffect, useState } from 'react';
import { X, Volume2, Square, Heart, Check, ExternalLink, Loader2 } from 'lucide-react';
import type { Currency, Language, OilProduct } from '../types';
import { formatPrice, TRANSLATIONS } from '../data/translations';
import { OilImageFrame } from './BotanicalVisual';

interface ProductDetailModalProps {
  oil: OilProduct | null;
  lang: Language;
  currency: Currency;
  isSaved: boolean;
  onToggleSave: (oilId: string) => void;
  onClose: () => void;
  onAddToBag: (oil: OilProduct, size: string, priceEur: number, openDrawer?: boolean) => void;
  onPlayVoice: (text: string, id: string) => Promise<void>;
  activeVoiceId: string | null;
  loadingVoiceId: string | null;
  onStopVoice: () => void;
}

export function ProductDetailModal({
  oil,
  lang,
  currency,
  isSaved,
  onToggleSave,
  onClose,
  onAddToBag,
  onPlayVoice,
  activeVoiceId,
  loadingVoiceId,
  onStopVoice,
}: ProductDetailModalProps) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    setSelectedIdx(0);
    setJustAdded(false);
  }, [oil?.id]);

  useEffect(() => {
    if (!oil) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [oil, onClose]);

  if (!oil) return null;

  const t = TRANSLATIONS[lang];
  const variant = oil.variants[selectedIdx] || oil.variants[0];
  const voiceKey = `oil-${oil.id}-${lang}`;
  const isSpeaking = activeVoiceId === voiceKey;
  const isVoiceLoading = loadingVoiceId === voiceKey;

  const narrationScript = `${oil.name[lang]}. ${oil.inci}. ${oil.description[lang]} ${t.product.ritualTitle}: ${oil.ritual[lang]}`;

  const handleAdd = (express = false) => {
    onAddToBag(oil, variant.size, variant.priceEur, express);
    if (!express) {
      setJustAdded(true);
      window.setTimeout(() => setJustAdded(false), 1800);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#181816]/55 backdrop-blur-xs p-0 md:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-5xl h-full md:h-auto md:max-h-[92vh] bg-[#FAF9F7] text-[#181816] border border-[#E4E0D8] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          aria-label="Close product details"
          className="sticky md:absolute top-4 end-4 z-20 float-end md:float-none ms-auto me-4 mt-4 md:m-0 w-10 h-10 flex items-center justify-center bg-[#FAF9F7]/95 border border-[#E4E0D8] text-[#181816] hover:bg-[#181816] hover:text-[#FAF9F7] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          {/* Left Sticky Gallery */}
          <div className="lg:col-span-6 bg-[#F2F0EC] flex flex-col justify-between">
            <OilImageFrame
              oil={oil}
              lang={lang}
              alt={`${oil.name[lang]} (${oil.inci}) — ${oil.region}, Morocco`}
              aspectClass="aspect-[4/3] lg:aspect-auto lg:min-h-[460px]"
              showIndex={true}
            />
            <div className="p-6 border-t border-[#E4E0D8] grid grid-cols-2 gap-4 text-xs">
              <div>
                <div className="text-[#5C5952] mb-1">{t.product.inci}</div>
                <div className="font-mono text-[#181816] italic">{oil.inci}</div>
              </div>
              <div>
                <div className="text-[#5C5952] mb-1">{t.product.origin}</div>
                <div className="text-[#181816] font-medium">{oil.region}, Morocco</div>
              </div>
              <div>
                <div className="text-[#5C5952] mb-1">{t.product.extraction}</div>
                <div className="text-[#181816]">{t.extractionLabels[oil.extractionKey]}</div>
              </div>
              <div>
                <div className="text-[#5C5952] mb-1">{t.product.shelfLife}</div>
                <div className="font-mono tabular-nums text-[#181816]">
                  {oil.shelfLifeMonths} {t.product.months}
                </div>
              </div>
            </div>
          </div>

          {/* Right Contiguous Purchase Module */}
          <div className="lg:col-span-6 p-6 md:p-10 flex flex-col gap-6">
            <div>
              <div className="text-xs text-[#5C5952] flex flex-wrap items-center gap-2 mb-2">
                <span>{t.catalog.categories[oil.category]}</span>
                <span aria-hidden="true">·</span>
                <span>{oil.certifications.join(' · ')}</span>
              </div>
              <h2
                id="pdp-title"
                className="font-display text-3xl md:text-4xl font-semibold text-[#181816] leading-tight balance-text"
              >
                {oil.name[lang]}
              </h2>
              <p className="text-sm text-[#5C5952] mt-1">{oil.subtitle[lang]}</p>

              <div className="flex items-baseline justify-between mt-5 pb-5 border-b border-[#E4E0D8]">
                <span className="font-mono text-2xl tabular-nums font-medium text-[#181816]">
                  {formatPrice(variant.priceEur, currency)}
                </span>
                <span className="text-xs text-[#5C5952] font-mono tabular-nums">
                  {oil.rating.toFixed(2)} / 5 ({oil.reviewCount})
                </span>
              </div>
            </div>

            <p className="text-sm leading-relaxed text-[#2F2D29]">{oil.description[lang]}</p>

            {/* Voice Narration Control */}
            <div className="flex items-center justify-between gap-4 py-3 border-y border-[#E4E0D8]">
              <div className="text-xs">
                <div className="font-medium text-[#181816]">{t.product.voiceTitle}</div>
                <div className="text-[#5C5952] mt-0.5">{oil.harvestSeason}</div>
              </div>
              {isSpeaking ? (
                <button
                  type="button"
                  onClick={onStopVoice}
                  className="flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#181816] text-[#FAF9F7] hover:bg-[#33322E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Square className="w-3.5 h-3.5" />
                  <span>{t.product.voiceStop}</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isVoiceLoading}
                  onClick={() => onPlayVoice(narrationScript, voiceKey)}
                  className="flex items-center gap-2 px-4 py-2 text-xs font-medium border border-[#181816] text-[#181816] hover:bg-[#181816] hover:text-[#FAF9F7] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 cursor-pointer"
                >
                  {isVoiceLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5" />
                  )}
                  <span>{isVoiceLoading ? t.product.voiceLoading : t.product.voicePlay}</span>
                </button>
              )}
            </div>

            {/* Bottle Size Selector */}
            <div>
              <div className="text-xs text-[#5C5952] mb-2.5">{t.product.selectSize}</div>
              <div className="flex flex-wrap gap-2">
                {oil.variants.map((v, idx) => (
                  <button
                    key={v.size}
                    type="button"
                    onClick={() => setSelectedIdx(idx)}
                    className={`px-4 py-2.5 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                      idx === selectedIdx
                        ? 'bg-[#181816] text-[#FAF9F7] border-[#181816]'
                        : 'bg-[#FAF9F7] text-[#181816] border-[#D8D3C8] hover:border-[#181816]'
                    }`}
                  >
                    {v.size} · {formatPrice(v.priceEur, currency)}
                  </button>
                ))}
              </div>
            </div>

            {/* Purchase Actions */}
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => handleAdd(false)}
                className="flex-1 flex items-center justify-center gap-2 px-6 py-3.5 text-xs font-semibold tracking-wide bg-[#4F533A] text-[#FAF9F7] hover:bg-[#3E422D] transition-colors whitespace-nowrap cursor-pointer"
              >
                {justAdded ? <Check className="w-4 h-4" /> : null}
                <span>
                  {justAdded ? t.catalog.added : `${t.product.addToBag} — ${formatPrice(variant.priceEur, currency)}`}
                </span>
              </button>
              <button
                type="button"
                onClick={() => handleAdd(true)}
                className="px-6 py-3.5 text-xs font-semibold tracking-wide border border-[#181816] text-[#181816] hover:bg-[#181816] hover:text-[#FAF9F7] transition-colors whitespace-nowrap cursor-pointer"
              >
                {t.product.buyNow}
              </button>
              <button
                type="button"
                onClick={() => onToggleSave(oil.id)}
                aria-label={isSaved ? t.catalog.saved : t.catalog.save}
                className={`w-12 h-12 sm:h-auto flex items-center justify-center border transition-colors shrink-0 cursor-pointer ${
                  isSaved
                    ? 'border-[#82673C] bg-[#82673C]/10 text-[#82673C]'
                    : 'border-[#D8D3C8] text-[#181816] hover:border-[#181816]'
                }`}
              >
                <Heart className="w-4 h-4" fill={isSaved ? 'currentColor' : 'none'} />
              </button>
            </div>

            {/* Benefits & Ritual */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-4 border-t border-[#E4E0D8] text-xs">
              <div>
                <h3 className="font-semibold text-[#181816] mb-2">{t.product.benefitsTitle}</h3>
                <ul className="space-y-1.5 text-[#3F3D37] leading-relaxed">
                  {oil.benefits[lang].map((b, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="text-[#82673C]">·</span>
                      <span>{b}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="font-semibold text-[#181816] mb-2">{t.product.ritualTitle}</h3>
                <p className="text-[#3F3D37] leading-relaxed">{oil.ritual[lang]}</p>
              </div>
            </div>

            {/* Key Compounds & Machine-Readable Link */}
            <div className="pt-4 border-t border-[#E4E0D8] space-y-2 text-xs text-[#5C5952]">
              <div>
                <span className="font-medium text-[#181816]">{t.product.keyActives}: </span>
                <span>{oil.keyCompounds.join(' · ')}</span>
              </div>
              <div>{t.product.wholesaleNote}</div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <span>{t.product.freeShippingNote}</span>
                <a
                  href={`/api/products/${encodeURIComponent(oil.slug)}.json?lang=${lang}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-mono text-[11px] text-[#4F533A] hover:underline whitespace-nowrap"
                >
                  <span>JSON-LD</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
