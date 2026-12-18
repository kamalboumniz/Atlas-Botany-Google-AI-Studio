import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Code2,
  Heart,
  Loader2,
  ShoppingBag,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { AccessibleDialog } from './AccessibleDialog';
import { OilImageFrame } from './BotanicalVisual';
import { formatPrice, LANGUAGES, TRANSLATIONS } from '../data/translations';
import type { Currency, Language, OilProduct } from '../types';

interface ProductDetailModalProps {
  oil: OilProduct | null;
  lang: Language;
  currency: Currency;
  isSaved: boolean;
  onToggleSave: (oilId: string) => void;
  onClose: () => void;
  onAddToCart: (oil: OilProduct, size: string, priceEur: number, openBag?: boolean) => void;
}

export function ProductDetailModal({
  oil,
  lang,
  currency,
  isSaved,
  onToggleSave,
  onClose,
  onAddToCart,
}: ProductDetailModalProps) {
  const t = TRANSLATIONS[lang];
  const [selectedSize, setSelectedSize] = useState('');
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [voiceState, setVoiceState] = useState<'idle' | 'loading' | 'playing'>('idle');
  const [voiceError, setVoiceError] = useState('');
  const [audioEl, setAudioEl] = useState<HTMLAudioElement | null>(null);

  useEffect(() => {
    if (oil) {
      const firstAvailable = oil.variants.find((v) => v.inStock) || oil.variants[0];
      setSelectedSize(firstAvailable.size);
      setAddedFeedback(false);
      setVoiceError('');
      setVoiceState('idle');
    }
    return () => {
      if (audioEl) {
        audioEl.pause();
        if (audioEl.src.startsWith('blob:')) URL.revokeObjectURL(audioEl.src);
      }
    };
  }, [oil?.id]);

  const stopVoice = () => {
    if (audioEl) {
      audioEl.pause();
      if (audioEl.src.startsWith('blob:')) URL.revokeObjectURL(audioEl.src);
      setAudioEl(null);
    }
    setVoiceState('idle');
  };

  if (!oil) return null;

  const activeVariant = oil.variants.find((v) => v.size === selectedSize) || oil.variants[0];
  const isAvailable = activeVariant.inStock;

  const handlePlayVoice = async () => {
    if (voiceState === 'playing') {
      stopVoice();
      return;
    }
    setVoiceState('loading');
    setVoiceError('');
    try {
      const bcp47 = LANGUAGES.find((l) => l.code === lang)?.bcp47 || 'en-US';
      const narration = `${oil.name[lang]}. ${oil.inci}. ${oil.description[lang]} ${oil.safetyNote[lang]}`;
      const res = await fetch('/api/media/voice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: narration, language: bcp47 }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Voice playback unavailable.' }));
        throw new Error(err.error || 'Voice playback unavailable.');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      setAudioEl(audio);
      audio.onended = () => {
        setVoiceState('idle');
        URL.revokeObjectURL(url);
      };
      audio.onerror = () => {
        setVoiceState('idle');
        setVoiceError('Audio playback could not start.');
        URL.revokeObjectURL(url);
      };
      await audio.play();
      setVoiceState('playing');
    } catch (e) {
      setVoiceError(e instanceof Error ? e.message : 'Voice playback unavailable.');
      setVoiceState('idle');
    }
  };

  const handleAdd = (openBag = false) => {
    if (!isAvailable) return;
    onAddToCart(oil, activeVariant.size, activeVariant.priceEur, openBag);
    if (!openBag) {
      setAddedFeedback(true);
      window.setTimeout(() => setAddedFeedback(false), 1600);
    }
  };

  return (
    <AccessibleDialog
      open={Boolean(oil)}
      onClose={() => {
        stopVoice();
        onClose();
      }}
      maxWidthClass="max-w-5xl"
      ariaLabelledBy="product-modal-title"
    >
      <button
        type="button"
        onClick={() => {
          stopVoice();
          onClose();
        }}
        aria-label={t.common.close}
        className="sticky top-3 float-end me-3 mt-3 z-20 p-2 bg-[#FAF9F7]/95 border border-[#E4E0D8] text-[#181816] hover:bg-white transition-colors cursor-pointer"
      >
        <X className="w-4 h-4" />
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 clear-both -mt-10 lg:mt-0">
        {/* Visual column */}
        <div className="lg:col-span-5 bg-[#EFECE6] flex flex-col justify-between">
          <div className="p-6 lg:p-8 flex-1 flex flex-col justify-center">
            <OilImageFrame
              oil={oil}
              alt={oil.name[lang]}
              lang={lang}
              aspectClass="aspect-[4/4]"
              className="border border-[#DFDBD2]"
            />
            {oil.photoNote && (
              <p className="mt-3 text-[11px] leading-relaxed text-[#5C584F] bg-[#FAF9F7] border border-[#E4E0D8] p-2.5">
                {oil.photoNote[lang]}
              </p>
            )}
            <div className="mt-4 flex items-center justify-between text-xs text-[#6B675E]">
              <span className="font-mono tabular-nums">
                <bdi dir="ltr">SKU AB-{oil.number}-{activeVariant.size.replace(/\s+/g, '').toUpperCase()}</bdi>
              </span>
              <a
                href={`/api/products/${encodeURIComponent(oil.slug)}.json?lang=${lang}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:text-[#181816] underline-offset-4 hover:underline"
              >
                <Code2 className="w-3.5 h-3.5" />
                {t.product.jsonLdLink}
              </a>
            </div>
          </div>

          <div className="px-6 py-4 border-t border-[#E4E0D8] bg-[#FAF9F7] flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] uppercase tracking-[0.12em] text-[#6B675E]">
                {t.product.voiceTitle}
              </div>
              {voiceError && <p className="text-[11px] text-[#9A3A3A] mt-0.5">{voiceError}</p>}
            </div>
            <button
              type="button"
              onClick={handlePlayVoice}
              className="shrink-0 inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium border border-[#181816] bg-white text-[#181816] hover:bg-[#181816] hover:text-[#FAF9F7] transition-colors cursor-pointer"
            >
              {voiceState === 'loading' ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  {t.product.voiceLoading}
                </>
              ) : voiceState === 'playing' ? (
                <>
                  <Square className="w-3 h-3 fill-current" />
                  {t.product.voiceStop}
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5" />
                  {t.product.voicePlay}
                </>
              )}
            </button>
          </div>
        </div>

        {/* Decision-first details column: identity, type, INCI, size, stock, price, safety, delivery BEFORE story */}
        <div className="lg:col-span-7 p-6 lg:p-10 space-y-5">
          <div>
            <div className="flex items-center justify-between gap-3">
              <span className="font-mono text-xs uppercase tracking-[0.14em] text-[#4F533A]">
                No. {oil.number} · {t.formulationLabels[oil.formulationType]}
              </span>
              <button
                type="button"
                onClick={() => onToggleSave(oil.id)}
                className="inline-flex items-center gap-1.5 text-xs text-[#5C584F] hover:text-[#181816] cursor-pointer"
              >
                <Heart className={`w-3.5 h-3.5 ${isSaved ? 'fill-[#4F533A] text-[#4F533A]' : ''}`} />
                {isSaved ? t.catalog.saved : t.catalog.save}
              </button>
            </div>
            <h2
              id="product-modal-title"
              className="font-display text-3xl sm:text-4xl font-medium text-[#181816] mt-1 leading-tight"
            >
              {oil.name[lang]}
            </h2>
            <p className="text-sm text-[#6B675E] mt-1">{oil.subtitle[lang]}</p>
          </div>

          {/* Core technical identity */}
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-white border border-[#E4E0D8] p-4">
            <div>
              <dt className="text-[10px] uppercase tracking-[0.12em] text-[#7D786E]">{t.product.formulation}</dt>
              <dd className="text-[#181816] font-medium mt-0.5">{t.formulationLabels[oil.formulationType]}</dd>
            </div>
            <div>
              <dt className="text-[10px] uppercase tracking-[0.12em] text-[#7D786E]">{t.product.inci}</dt>
              <dd className="font-mono text-[#181816] mt-0.5"><bdi dir="ltr">{oil.inci}</bdi></dd>
            </div>
            <div>
              <dt className="text-[10px] uppercase tracking-[0.12em] text-[#7D786E]">{t.product.plantPart}</dt>
              <dd className="text-[#181816] mt-0.5">{oil.plantPart}</dd>
            </div>
            <div>
              <dt className="text-[10px] uppercase tracking-[0.12em] text-[#7D786E]">{t.product.extraction}</dt>
              <dd className="text-[#181816] mt-0.5">{t.extractionLabels[oil.extractionKey]}</dd>
            </div>
            <div>
              <dt className="text-[10px] uppercase tracking-[0.12em] text-[#7D786E]">{t.product.availability}</dt>
              <dd className={`font-medium mt-0.5 ${isAvailable ? 'text-[#3F5132]' : 'text-[#9A3A3A]'}`}>
                {isAvailable ? t.catalog.inStock : t.catalog.outOfStock}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] uppercase tracking-[0.12em] text-[#7D786E]">{t.product.certifications}</dt>
              <dd className="text-[#5C584F] mt-0.5">
                {oil.certifications.length > 0 ? oil.certifications.join(' · ') : t.product.certPending}
              </dd>
            </div>
          </dl>

          {oil.verificationNote && (
            <div className="bg-[#FFF7EA] border border-[#E6CDA4] p-3.5 text-xs text-[#6B4A1E] flex gap-2.5 leading-relaxed">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{oil.verificationNote[lang]}</span>
            </div>
          )}

          {/* Size selector & price */}
          <div className="space-y-2.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[11px] uppercase tracking-[0.14em] text-[#6B675E]">
                {t.product.selectSize}
              </span>
              <div className="text-end">
                <span className="font-mono text-2xl font-medium text-[#181816] tabular-nums">
                  <bdi dir="ltr">{formatPrice(activeVariant.priceEur, currency, lang)}</bdi>
                </span>
                {currency !== 'EUR' && (
                  <p className="text-[10px] text-[#7D786E]">{t.common.estimatedCurrencyNote}</p>
                )}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {oil.variants.map((variant) => {
                const active = variant.size === activeVariant.size;
                return (
                  <button
                    key={variant.size}
                    type="button"
                    onClick={() => setSelectedSize(variant.size)}
                    className={`px-4 py-2 text-xs font-mono border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#181816] text-[#FAF9F7] border-[#181816]'
                        : 'bg-white text-[#181816] border-[#D7D2C7] hover:border-[#181816]'
                    } ${!variant.inStock ? 'opacity-60' : ''}`}
                  >
                    <bdi dir="ltr">{variant.size}</bdi> · <bdi dir="ltr">{formatPrice(variant.priceEur, currency, lang)}</bdi>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Primary Actions */}
          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <button
              type="button"
              disabled={!isAvailable}
              onClick={() => handleAdd(false)}
              className="flex-1 px-5 py-3.5 bg-[#181816] text-[#FAF9F7] hover:bg-[#2F2F2B] disabled:bg-[#B8B3A7] disabled:cursor-not-allowed text-xs uppercase tracking-[0.14em] font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {addedFeedback ? (
                <>
                  <Check className="w-4 h-4" />
                  {t.catalog.added}
                </>
              ) : (
                <>
                  <ShoppingBag className="w-4 h-4" />
                  {isAvailable ? t.product.addToBag : t.catalog.outOfStock}
                </>
              )}
            </button>
            <button
              type="button"
              disabled={!isAvailable}
              onClick={() => handleAdd(true)}
              className="px-5 py-3.5 border border-[#181816] bg-white text-[#181816] hover:bg-[#EFECE6] disabled:opacity-50 disabled:cursor-not-allowed text-xs uppercase tracking-[0.14em] font-medium transition-colors cursor-pointer"
            >
              {t.product.buyNow}
            </button>
          </div>

          {/* Safety & Delivery BEFORE marketing description */}
          <div className="space-y-2.5">
            <div className="bg-[#FDF4F2] border border-[#E7C6C0] p-3.5 text-xs text-[#6E2C24] leading-relaxed">
              <div className="font-semibold uppercase tracking-[0.1em] text-[10px] mb-1">
                {t.product.safetyTitle}
              </div>
              {oil.safetyNote[lang]}
            </div>
            <p className="text-xs text-[#5C584F] leading-relaxed bg-[#F3F0E9] border border-[#E4E0D8] p-3">
              {t.product.deliveryInfo}
            </p>
          </div>

          {/* Story / Description / Usage */}
          <div className="border-t border-[#E4E0D8] pt-5 space-y-4">
            <div>
              <h3 className="text-[11px] uppercase tracking-[0.14em] text-[#4F533A] font-medium mb-1.5">
                {t.product.storyTitle}
              </h3>
              <p className="text-sm leading-relaxed text-[#4A463E]">{oil.description[lang]}</p>
            </div>

            <div>
              <h3 className="text-[11px] uppercase tracking-[0.14em] text-[#4F533A] font-medium mb-1.5">
                {t.product.ritualTitle}
              </h3>
              <p className="text-sm leading-relaxed text-[#4A463E]">{oil.ritual[lang]}</p>
            </div>

            <div>
              <h3 className="text-[11px] uppercase tracking-[0.14em] text-[#4F533A] font-medium mb-2">
                {t.product.benefitsTitle}
              </h3>
              <ul className="space-y-1.5">
                {oil.benefits[lang].map((b, i) => (
                  <li key={i} className="text-sm text-[#4A463E] flex items-start gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#4F533A] mt-2 shrink-0" />
                    <span>{b}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs pt-3 border-t border-[#ECE8DF]">
              <div>
                <div className="text-[10px] uppercase tracking-[0.12em] text-[#7D786E]">{t.product.origin}</div>
                <div className="text-[#181816] mt-0.5">{oil.region}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-[0.12em] text-[#7D786E]">{t.product.harvest}</div>
                <div className="text-[#181816] mt-0.5">{oil.harvestSeason}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-[0.12em] text-[#7D786E]">{t.product.shelfLife}</div>
                <div className="text-[#181816] mt-0.5 tabular-nums">
                  {oil.shelfLifeMonths} {t.product.months}
                </div>
              </div>
            </div>

            <p className="text-[11px] text-[#7D786E]">{t.product.wholesaleNote}</p>
          </div>
        </div>
      </div>
    </AccessibleDialog>
  );
}
