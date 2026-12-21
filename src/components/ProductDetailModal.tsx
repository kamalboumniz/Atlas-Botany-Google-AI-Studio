import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BadgeCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Code2,
  Heart,
  Loader2,
  Minus,
  Plus,
  RefreshCw,
  ShoppingBag,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AccessibleDialog } from './AccessibleDialog';
import { OilImageFrame, ResponsivePicture } from './BotanicalVisual';
import { FavoriteButton } from './FavoriteButton';
import { EXTRA_GALLERY_BASES, imageUrl, SKU_IMAGE_BASES } from '../data/assets';
import { formatPrice, LANGUAGES, TRANSLATIONS } from '../data/translations';
import { CATALOG_TRANSLATIONS } from '../data/translationsCatalog';
import {
  CATALOG_BY_ID,
  getCollectionMeta,
  getCrossSellProducts,
  getDisplaySetSavingsEur,
  getSetValueEur,
  getStartingPriceEur,
  isOilProduct,
  isSetProduct,
} from '../data/catalog';
import { isShowOwnerNotesEnabled, isVerifiedClaimsEnabled } from '../utils/featureFlags';
import { buildProductNarration } from '../utils/voiceNarration';
import type { CatalogProduct, Currency, Language } from '../types';

type DetailTab = 'description' | 'ritual' | 'origin' | 'safety';

const GALLERY_LABELS: Record<Language, { packshot: string; macro: string; ritual: string; prev: string; next: string }> = {
  en: { packshot: 'Bottle view', macro: 'Texture close-up', ritual: 'In use', prev: 'Previous image', next: 'Next image' },
  fr: { packshot: 'Vue produit', macro: 'Gros plan texture', ritual: 'En usage', prev: 'Image précédente', next: 'Image suivante' },
  de: { packshot: 'Produktansicht', macro: 'Textur-Detail', ritual: 'Anwendung', prev: 'Vorheriges Bild', next: 'Nächstes Bild' },
  es: { packshot: 'Vista producto', macro: 'Detalle textura', ritual: 'En uso', prev: 'Imagen anterior', next: 'Siguiente imagen' },
  zh: { packshot: '产品主图', macro: '质地微距', ritual: '使用场景', prev: '上一张', next: '下一张' },
  ar: { packshot: 'صورة المنتج', macro: 'تفاصيل القوام', ritual: 'أثناء الاستخدام', prev: 'الصورة السابقة', next: 'الصورة التالية' },
};

interface ProductDetailModalProps {
  product: CatalogProduct | null;
  lang: Language;
  currency: Currency;
  isSaved: boolean;
  savedIds?: string[];
  onToggleSave: (productId: string) => void;
  onClose: () => void;
  onAddToCart: (
    product: CatalogProduct,
    size: string,
    priceEur: number,
    openBag?: boolean,
    quantity?: number
  ) => void;
  onOpenProduct?: (product: CatalogProduct) => void;
}

export function ProductDetailModal({
  product,
  lang,
  currency,
  isSaved,
  savedIds = [],
  onToggleSave,
  onClose,
  onAddToCart,
  onOpenProduct,
}: ProductDetailModalProps) {
  const t = TRANSLATIONS[lang];
  const ct = CATALOG_TRANSLATIONS[lang];
  const [selectedSize, setSelectedSize] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<DetailTab>('description');
  const [addedFeedback, setAddedFeedback] = useState(false);
  const [voiceState, setVoiceState] = useState<'idle' | 'loading' | 'playing'>('idle');
  const [voiceError, setVoiceError] = useState('');
  const [audioMuted, setAudioMuted] = useState<boolean>(() => {
    try {
      return localStorage.getItem('atlasbotany_audio_muted') === 'true';
    } catch {
      return false;
    }
  });
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const voiceReqRef = useRef(0);
  const addedTimerRef = useRef<number | null>(null);
  const [galleryIdx, setGalleryIdx] = useState(0);
  const carouselRef = useRef<HTMLDivElement | null>(null);

  const stopVoice = () => {
    voiceReqRef.current += 1;
    if (audioRef.current) {
      audioRef.current.pause();
      if (audioRef.current.src.startsWith('blob:')) URL.revokeObjectURL(audioRef.current.src);
      audioRef.current = null;
    }
    setVoiceState('idle');
  };

  useEffect(() => {
    if (product) {
      const firstAvailable = product.variants.find((v) => v.inStock) || product.variants[0];
      setSelectedSize(firstAvailable.size);
      setQuantity(1);
      setActiveTab('description');
      setAddedFeedback(false);
      setVoiceError('');
      setVoiceState('idle');
      setGalleryIdx(0);
      if (carouselRef.current) carouselRef.current.scrollTo({ left: 0 });
    }
    return () => {
      voiceReqRef.current += 1;
      if (audioRef.current) {
        audioRef.current.pause();
        if (audioRef.current.src.startsWith('blob:')) URL.revokeObjectURL(audioRef.current.src);
        audioRef.current = null;
      }
      if (addedTimerRef.current !== null) {
        window.clearTimeout(addedTimerRef.current);
        addedTimerRef.current = null;
      }
    };
  }, [product?.id]);

  if (!product) return null;

  const isOil = isOilProduct(product);
  const isSet = isSetProduct(product);
  const collectionMeta = getCollectionMeta(product.collection);
  const activeVariant = product.variants.find((v) => v.size === selectedSize) || product.variants[0];
  const isAvailable = activeVariant.inStock;
  const setValueEur = isSet ? getSetValueEur(product) : 0;
  const setSavingsEur = isSet ? getDisplaySetSavingsEur(product) : 0;
  const showOwnerNotes = isShowOwnerNotesEnabled();
  const verifiedClaims = isVerifiedClaimsEnabled();
  const crossSell = getCrossSellProducts(product, 3);
  const hasInci = 'inci' in product && Boolean(product.inci);
  const hasMaterial = 'material' in product && Boolean(product.material?.[lang]);
  const hasCare = 'careInstructions' in product && Boolean(product.careInstructions?.[lang]);
  const isNotForConsumption = 'notForConsumption' in product && product.notForConsumption === true;
  const shelfLifeMonths = 'shelfLifeMonths' in product ? product.shelfLifeMonths : undefined;
  const kindLabel = product.kind ? ct.productKinds[product.kind] : ct.collections[product.collection || 'oils'];
  const gl = GALLERY_LABELS[lang];
  const extraGallery = EXTRA_GALLERY_BASES[product.id];
  const mainBase = SKU_IMAGE_BASES[product.id];
  const gallerySlides =
    extraGallery && mainBase
      ? [
          { base: mainBase, label: gl.packshot, alt: product.name[lang] },
          { base: extraGallery.macro, label: gl.macro, alt: `${product.name[lang]} — ${gl.macro}` },
          { base: extraGallery.ritual, label: gl.ritual, alt: `${product.name[lang]} — ${gl.ritual}` },
        ]
      : null;

  const goToGallerySlide = (idx: number) => {
    if (!gallerySlides) return;
    const clamped = Math.max(0, Math.min(gallerySlides.length - 1, idx));
    setGalleryIdx(clamped);
    if (carouselRef.current) {
      const width = carouselRef.current.clientWidth;
      carouselRef.current.scrollTo({
        left: clamped * width * (lang === 'ar' ? -1 : 1),
        behavior: 'smooth',
      });
    }
  };

  const toggleMute = () => {
    setAudioMuted((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('atlasbotany_audio_muted', next ? 'true' : 'false');
      } catch {
        // ignore storage errors
      }
      if (next) stopVoice();
      return next;
    });
  };

  const handlePlayVoice = async () => {
    if (voiceState === 'playing') {
      stopVoice();
      return;
    }
    if (audioMuted) {
      setAudioMuted(false);
      try {
        localStorage.setItem('atlasbotany_audio_muted', 'false');
      } catch {
        // ignore storage errors
      }
    }
    const reqId = ++voiceReqRef.current;
    setVoiceState('loading');
    setVoiceError('');
    try {
      const bcp47 = LANGUAGES.find((l) => l.code === lang)?.bcp47 || 'en-US';
      const narration = buildProductNarration(product, lang);
      const res = await fetch('/api/media/voice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: narration, language: bcp47 }),
      });
      if (reqId !== voiceReqRef.current) return;
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Voice playback unavailable.' }));
        throw new Error(err.error || 'Voice playback unavailable.');
      }
      const blob = await res.blob();
      if (reqId !== voiceReqRef.current) return;
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = () => {
        if (audioRef.current === audio) audioRef.current = null;
        setVoiceState('idle');
        URL.revokeObjectURL(url);
      };
      audio.onerror = () => {
        if (audioRef.current === audio) audioRef.current = null;
        setVoiceState('idle');
        setVoiceError('Audio playback could not start.');
        URL.revokeObjectURL(url);
      };
      await audio.play();
      if (reqId !== voiceReqRef.current) {
        audio.pause();
        URL.revokeObjectURL(url);
        if (audioRef.current === audio) audioRef.current = null;
        return;
      }
      setVoiceState('playing');
    } catch (e) {
      if (reqId !== voiceReqRef.current) return;
      setVoiceError(e instanceof Error ? e.message : 'Voice playback unavailable.');
      setVoiceState('idle');
    }
  };

  const handleAdd = (openBag = false) => {
    if (!isAvailable) return;
    onAddToCart(product, activeVariant.size, activeVariant.priceEur, openBag, quantity);
    if (!openBag) {
      setAddedFeedback(true);
      if (addedTimerRef.current !== null) window.clearTimeout(addedTimerRef.current);
      addedTimerRef.current = window.setTimeout(() => {
        setAddedFeedback(false);
        addedTimerRef.current = null;
      }, 1600);
    }
  };

  const handleSelectRelated = (item: CatalogProduct) => {
    stopVoice();
    if (onOpenProduct) {
      onOpenProduct(item);
    }
  };

  const tabs: { id: DetailTab; label: string }[] = [
    { id: 'description', label: ct.catalogUi.tabs.description },
    { id: 'ritual', label: ct.catalogUi.tabs.ritual },
    { id: 'origin', label: ct.catalogUi.tabs.origin },
    { id: 'safety', label: ct.catalogUi.tabs.safety },
  ];

  return (
    <AccessibleDialog
      open={Boolean(product)}
      onClose={() => {
        stopVoice();
        onClose();
      }}
      maxWidthClass="max-w-5xl"
      ariaLabelledBy="product-modal-title"
    >
      <div className="relative bg-[#FAF9F7]">
        <button
          type="button"
          onClick={() => {
            stopVoice();
            onClose();
          }}
          aria-label={t.common.close}
          className="sticky top-3 float-end me-3 mt-3 z-30 p-2 bg-[#FAF9F7]/95 border border-[#E4E0D8] text-[#181816] hover:bg-white transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="grid grid-cols-1 lg:grid-cols-12 clear-both -mt-10 lg:mt-0">
          {/* Visual column */}
          <div className="lg:col-span-5 bg-[#EFECE6] flex flex-col justify-between">
            <div className="p-5 sm:p-6 lg:p-8 flex-1 flex flex-col justify-center">
              {gallerySlides ? (
                <div className="space-y-3">
                  {/* Desktop active slide */}
                  <div className="hidden sm:block relative aspect-[4/5] w-full overflow-hidden bg-[#EFECE6] border border-[#DFDBD2]">
                    <ResponsivePicture
                      base={gallerySlides[galleryIdx].base}
                      alt={gallerySlides[galleryIdx].alt}
                      width={800}
                      height={1000}
                      sizes="(max-width: 1024px) 90vw, 420px"
                      priority={galleryIdx === 0}
                    />
                    <div className="absolute top-3 start-3 px-2.5 py-1 bg-[#FAF9F7]/92 backdrop-blur-xs text-[#181816] border border-[#E4E0D8]/80 font-mono text-[11px] tabular-nums tracking-wide">
                      No. {product.number}
                    </div>
                    <FavoriteButton
                      productId={product.id}
                      productName={product.name[lang]}
                      isSaved={isSaved}
                      lang={lang}
                      onToggle={onToggleSave}
                      className="absolute top-3 end-3 z-20"
                    />
                  </div>
                  {/* Mobile touch swipe scroll-snap gallery */}
                  <div className="sm:hidden relative border border-[#DFDBD2] bg-[#EFECE6]">
                    <FavoriteButton
                      productId={product.id}
                      productName={product.name[lang]}
                      isSaved={isSaved}
                      lang={lang}
                      onToggle={onToggleSave}
                      className="absolute top-2.5 end-2.5 z-20"
                    />
                    <div
                      ref={carouselRef}
                      onScroll={(e) => {
                        const el = e.currentTarget;
                        if (el.clientWidth > 0) {
                          const nextIdx = Math.round(Math.abs(el.scrollLeft) / el.clientWidth);
                          if (nextIdx !== galleryIdx && nextIdx >= 0 && nextIdx < gallerySlides.length) {
                            setGalleryIdx(nextIdx);
                          }
                        }
                      }}
                      className="flex overflow-x-auto snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                    >
                      {gallerySlides.map((slide, idx) => (
                        <div key={slide.base} className="w-full shrink-0 snap-center aspect-[4/5] relative overflow-hidden">
                          <ResponsivePicture
                            base={slide.base}
                            alt={slide.alt}
                            width={800}
                            height={1000}
                            sizes="100vw"
                            priority={idx === 0}
                          />
                        </div>
                      ))}
                    </div>
                    <button
                      type="button"
                      aria-label={gl.prev}
                      onClick={() => goToGallerySlide(galleryIdx - 1)}
                      disabled={galleryIdx === 0}
                      className="absolute start-2 top-1/2 -translate-y-1/2 p-1.5 bg-[#FAF9F7]/90 border border-[#D7D2C7] text-[#181816] disabled:opacity-35 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4 rtl:rotate-180" />
                    </button>
                    <button
                      type="button"
                      aria-label={gl.next}
                      onClick={() => goToGallerySlide(galleryIdx + 1)}
                      disabled={galleryIdx === gallerySlides.length - 1}
                      className="absolute end-2 top-1/2 -translate-y-1/2 p-1.5 bg-[#FAF9F7]/90 border border-[#D7D2C7] text-[#181816] disabled:opacity-35 cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4 rtl:rotate-180" />
                    </button>
                    <div className="absolute bottom-2.5 inset-x-0 flex justify-center gap-1.5 pointer-events-none">
                      {gallerySlides.map((slide, idx) => (
                        <span
                          key={slide.base}
                          className={`w-1.5 h-1.5 rounded-full transition-colors ${
                            idx === galleryIdx ? 'bg-[#181816]' : 'bg-[#FAF9F7]/80 border border-[#181816]/30'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  {/* Thumbnail strip (desktop + tablet) */}
                  <div className="hidden sm:grid grid-cols-3 gap-2.5">
                    {gallerySlides.map((slide, idx) => (
                      <button
                        key={slide.base}
                        type="button"
                        onClick={() => goToGallerySlide(idx)}
                        aria-label={slide.label}
                        aria-pressed={idx === galleryIdx}
                        className={`relative aspect-[4/5] overflow-hidden border transition-colors cursor-pointer bg-[#EFECE6] ${
                          idx === galleryIdx
                            ? 'border-[#181816] ring-1 ring-[#181816]'
                            : 'border-[#DFDBD2] opacity-80 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={imageUrl(slide.base, 400, 'webp')}
                          alt={slide.label}
                          width={400}
                          height={500}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="relative">
                  <OilImageFrame
                    oil={product}
                    alt={product.name[lang]}
                    lang={lang}
                    aspectClass="aspect-[4/5]"
                    sizes="(max-width: 1024px) 90vw, 420px"
                    className="border border-[#DFDBD2]"
                  />
                  <FavoriteButton
                    productId={product.id}
                    productName={product.name[lang]}
                    isSaved={isSaved}
                    lang={lang}
                    onToggle={onToggleSave}
                    className="absolute top-3 end-3 z-20"
                  />
                </div>
              )}
              {(showOwnerNotes ? product.photoNote?.[lang] : ct.catalogUi.customerPhotoNote) && (
                <p className="mt-3 text-[11px] leading-relaxed text-[#5C584F] bg-[#FAF9F7] border border-[#E4E0D8] p-2.5">
                  {showOwnerNotes && product.photoNote
                    ? product.photoNote[lang]
                    : ct.catalogUi.customerPhotoNote}
                </p>
              )}
              <div className="mt-4 flex items-center justify-between text-xs text-[#6B675E]">
                <span className="font-mono tabular-nums">
                  <bdi dir="ltr">SKU AB-{product.number}-{activeVariant.size.replace(/\s+/g, '').toUpperCase()}</bdi>
                </span>
                {showOwnerNotes && (
                  <a
                    href={`/api/products/${encodeURIComponent(product.slug)}.json?lang=${lang}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 hover:text-[#181816] underline-offset-4 hover:underline"
                  >
                    <Code2 className="w-3.5 h-3.5" />
                    {t.product.jsonLdLink}
                  </a>
                )}
              </div>
            </div>

            <div className="px-5 sm:px-6 py-4 border-t border-[#E4E0D8] bg-[#FAF9F7] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[11px] uppercase tracking-[0.12em] text-[#6B675E]">
                  {t.product.voiceTitle}
                </div>
                {voiceError && (
                  <div role="alert" className="text-[11px] text-[#9A3A3A] mt-1 flex flex-wrap items-center gap-2">
                    <span>{voiceError}</span>
                    <button
                      type="button"
                      onClick={() => void handlePlayVoice()}
                      className="inline-flex items-center gap-1 underline underline-offset-2 font-medium cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      {t.common.retry}
                    </button>
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={audioMuted ? 'Unmute audio' : 'Mute audio'}
                  aria-pressed={audioMuted}
                  className="p-2 border border-[#D7D2C7] bg-white text-[#5C584F] hover:text-[#181816] cursor-pointer"
                >
                  {audioMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 opacity-70" />}
                </button>
                <button
                  type="button"
                  onClick={() => void handlePlayVoice()}
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium border border-[#181816] bg-white text-[#181816] hover:bg-[#181816] hover:text-[#FAF9F7] transition-colors cursor-pointer"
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
          </div>

          {/* Decision-first details column */}
          <div className="lg:col-span-7 p-5 sm:p-6 lg:p-10 space-y-5 pb-24 lg:pb-10">
            <div>
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.14em] text-[#4F533A]">
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{ backgroundColor: collectionMeta.accentColor }}
                    aria-hidden="true"
                  />
                  <span>
                    No. {product.number} · {isOil ? t.formulationLabels[product.formulationType] : kindLabel}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => onToggleSave(product.id)}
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
                {product.name[lang]}
              </h2>
              <p className="text-sm text-[#6B675E] mt-1">{product.subtitle[lang]}</p>

              {/* Trust/PDO badge shown strictly ONLY when VERIFIED_CLAIMS flag is true AND pdoVerified === true */}
              {verifiedClaims && product.pdoVerified === true && (
                <div className="mt-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#F2F5ED] border border-[#C6D2B5] text-[11px] text-[#3B4C2B]">
                  <BadgeCheck className="w-3.5 h-3.5" />
                  <span>{ct.catalogUi.pdoBadge}</span>
                </div>
              )}
              {showOwnerNotes && product.id === 'damask-rose-water' && product.pdoVerified !== true && (
                <p className="mt-2 text-[11px] text-[#6B4A1E]">{ct.catalogUi.pdoPending}</p>
              )}
            </div>

            {/* Price & Set Savings Summary */}
            <div className="flex flex-wrap items-baseline justify-between gap-3 border-y border-[#E4E0D8] py-3">
              <div>
                <div className="font-mono text-2xl font-medium text-[#181816] tabular-nums">
                  <bdi dir="ltr">{formatPrice(activeVariant.priceEur, currency, lang)}</bdi>
                </div>
                {currency !== 'EUR' && (
                  <p className="text-[10px] text-[#7D786E]">{t.common.estimatedCurrencyNote}</p>
                )}
              </div>
              <div className="text-end">
                <span className={`text-xs font-medium ${isAvailable ? 'text-[#3F5132]' : 'text-[#9A3A3A]'}`}>
                  {isAvailable ? t.catalog.inStock : t.catalog.outOfStock}
                </span>
                {isSet && setSavingsEur >= 3 && (
                  <div className="font-mono text-[11px] text-[#4F533A] mt-0.5 tabular-nums">
                    {ct.catalogUi.valueLabel}{' '}
                    <span className="line-through text-[#7D786E]">
                      <bdi dir="ltr">{formatPrice(Math.round(setValueEur), currency, lang)}</bdi>
                    </span>{' '}
                    · {ct.catalogUi.saveLabel}{' '}
                    <bdi dir="ltr">{formatPrice(setSavingsEur, currency, lang).replace(/\.00\b/, '')}</bdi>
                  </div>
                )}
              </div>
            </div>

            {/* Variant pill selector */}
            <div className="space-y-2">
              <span className="text-[11px] uppercase tracking-[0.14em] text-[#6B675E] block">
                {t.product.selectSize}
              </span>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((variant) => {
                  const active = variant.size === activeVariant.size;
                  return (
                    <button
                      key={variant.size}
                      type="button"
                      onClick={() => setSelectedSize(variant.size)}
                      aria-pressed={active}
                      className={`px-4 py-2 text-xs font-mono border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#181816] text-[#FAF9F7] border-[#181816]'
                          : 'bg-white text-[#181816] border-[#D7D2C7] hover:border-[#181816]'
                      } ${!variant.inStock ? 'opacity-60' : ''}`}
                    >
                      <bdi dir="ltr">{variant.size}</bdi> ·{' '}
                      <bdi dir="ltr">{formatPrice(variant.priceEur, currency, lang)}</bdi>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity + Desktop Primary Actions */}
            <div className="hidden lg:flex items-center gap-2.5 pt-1">
              <div className="inline-flex items-center border border-[#D7D2C7] bg-white">
                <button
                  type="button"
                  aria-label={`${ct.catalogUi.quantity} -`}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="p-3 text-[#4A463E] hover:text-[#181816] cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-8 text-center font-mono text-xs tabular-nums" aria-live="polite">
                  {quantity}
                </span>
                <button
                  type="button"
                  aria-label={`${ct.catalogUi.quantity} +`}
                  onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                  className="p-3 text-[#4A463E] hover:text-[#181816] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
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

            {showOwnerNotes && product.verificationNote && (
              <div className="bg-[#FFF7EA] border border-[#E6CDA4] p-3 text-xs text-[#6B4A1E] flex gap-2.5 leading-relaxed">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{product.verificationNote[lang]}</span>
              </div>
            )}

            {/* Sets: What's inside */}
            {isSet && (
              <div className="border border-[#E4E0D8] bg-white p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[11px] uppercase tracking-[0.14em] text-[#4F533A] font-medium">
                    {ct.catalogUi.whatsInside}
                  </h3>
                  {setSavingsEur >= 3 && (
                    <span className="font-mono text-[11px] text-[#4F533A] tabular-nums">
                      {ct.catalogUi.badgeSave.replace(
                        '{amount}',
                        formatPrice(setSavingsEur, currency, lang).replace(/\.00\b/, '')
                      )}
                    </span>
                  )}
                </div>
                <ul className="space-y-2.5">
                  {product.components.map((comp) => {
                    const compProduct = CATALOG_BY_ID[comp.productId];
                    if (!compProduct) return null;
                    const displayLabel = comp.displaySize || comp.size;
                    const compVariant = compProduct.variants.find((v) => v.size === comp.size);
                    const compStandalonePrice = compVariant
                      ? compVariant.priceEur * comp.quantity * (comp.shareRatio ?? 1)
                      : 0;
                    return (
                      <li key={`${comp.productId}-${comp.size}`}>
                        <button
                          type="button"
                          onClick={() => handleSelectRelated(compProduct)}
                          className="w-full flex items-center gap-3 text-start hover:bg-[#FAF9F7] p-1.5 -m-1.5 transition-colors cursor-pointer"
                        >
                          <div className="w-11 shrink-0 border border-[#E4E0D8]">
                            <OilImageFrame
                              oil={compProduct}
                              alt={compProduct.name[lang]}
                              lang={lang}
                              aspectClass="aspect-[4/5]"
                              showIndex={false}
                              showBadges={false}
                              thumbnail
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="font-display text-base text-[#181816] truncate">
                              {compProduct.name[lang]}
                            </div>
                            <div className="font-mono text-[11px] text-[#6B675E] tabular-nums">
                              {comp.quantity > 1 ? `${comp.quantity} × ` : ''}
                              <bdi dir="ltr">{displayLabel}</bdi>
                            </div>
                          </div>
                          {compStandalonePrice > 0 && (
                            <span className="font-mono text-[11px] text-[#5C584F] tabular-nums shrink-0">
                              <bdi dir="ltr">
                                {formatPrice(compStandalonePrice, currency, lang).replace(/\.00\b/, '')}
                              </bdi>
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {/* Accessible Tabs: Description · How to use · Origin · Safety & care */}
            <div className="pt-2">
              <div
                role="tablist"
                aria-label={product.name[lang]}
                className="flex border-b border-[#E4E0D8] overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {tabs.map((tab) => {
                  const selected = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      id={`tab-${tab.id}`}
                      role="tab"
                      type="button"
                      aria-selected={selected}
                      aria-controls={`tabpanel-${tab.id}`}
                      onClick={() => setActiveTab(tab.id)}
                      className={`shrink-0 px-3.5 py-2.5 text-xs uppercase tracking-[0.11em] border-b-2 transition-colors cursor-pointer whitespace-nowrap ${
                        selected
                          ? 'border-[#181816] text-[#181816] font-medium'
                          : 'border-transparent text-[#6B675E] hover:text-[#181816]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div className="pt-4">
                {activeTab === 'description' && (
                  <div
                    id="tabpanel-description"
                    role="tabpanel"
                    aria-labelledby="tab-description"
                    className="space-y-4"
                  >
                    <p className="text-sm leading-relaxed text-[#4A463E]">{product.description[lang]}</p>

                    {product.benefits[lang].length > 0 && (
                      <div>
                        <h3 className="text-[11px] uppercase tracking-[0.14em] text-[#4F533A] font-medium mb-2">
                          {t.product.benefitsTitle}
                        </h3>
                        <ul className="space-y-1.5">
                          {product.benefits[lang].map((b, i) => (
                            <li key={i} className="text-sm text-[#4A463E] flex items-start gap-2">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#4F533A] mt-2 shrink-0" />
                              <span>{b}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Oil technical fields (or minimal non-empty INCI / Material for non-oils) */}
                    {(isOil || hasInci || hasMaterial) && (
                      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-white border border-[#E4E0D8] p-4">
                        {isOil && (
                          <div>
                            <dt className="text-[10px] uppercase tracking-[0.12em] text-[#7D786E]">
                              {t.product.formulation}
                            </dt>
                            <dd className="text-[#181816] font-medium mt-0.5">
                              {t.formulationLabels[product.formulationType]}
                            </dd>
                          </div>
                        )}
                        {hasInci && (
                          <div>
                            <dt className="text-[10px] uppercase tracking-[0.12em] text-[#7D786E]">
                              {t.product.inci}
                            </dt>
                            <dd className="font-mono text-[#181816] mt-0.5">
                              <bdi dir="ltr">{'inci' in product ? product.inci : ''}</bdi>
                            </dd>
                          </div>
                        )}
                        {isOil && (
                          <>
                            <div>
                              <dt className="text-[10px] uppercase tracking-[0.12em] text-[#7D786E]">
                                {t.product.plantPart}
                              </dt>
                              <dd className="text-[#181816] mt-0.5">{product.plantPart}</dd>
                            </div>
                            <div>
                              <dt className="text-[10px] uppercase tracking-[0.12em] text-[#7D786E]">
                                {t.product.extraction}
                              </dt>
                              <dd className="text-[#181816] mt-0.5">
                                {t.extractionLabels[product.extractionKey]}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-[10px] uppercase tracking-[0.12em] text-[#7D786E]">
                                {t.product.certifications}
                              </dt>
                              <dd className="text-[#5C584F] mt-0.5">
                                {product.certifications.length > 0
                                  ? product.certifications.join(' · ')
                                  : t.product.certPending}
                              </dd>
                            </div>
                            {product.keyCompounds.length > 0 && (
                              <div>
                                <dt className="text-[10px] uppercase tracking-[0.12em] text-[#7D786E]">
                                  {ct.catalogUi.keyCompoundsLabel}
                                </dt>
                                <dd className="text-[#5C584F] mt-0.5">
                                  {product.keyCompounds.join(', ')}
                                </dd>
                              </div>
                            )}
                          </>
                        )}
                        {!isOil && hasMaterial && 'material' in product && product.material && (
                          <div className="sm:col-span-2">
                            <dt className="text-[10px] uppercase tracking-[0.12em] text-[#7D786E]">
                              {ct.catalogUi.materialLabel}
                            </dt>
                            <dd className="text-[#181816] mt-0.5">{product.material[lang]}</dd>
                          </div>
                        )}
                      </dl>
                    )}
                  </div>
                )}

                {activeTab === 'ritual' && (
                  <div
                    id="tabpanel-ritual"
                    role="tabpanel"
                    aria-labelledby="tab-ritual"
                    className="space-y-3"
                  >
                    <p className="text-sm leading-relaxed text-[#4A463E]">{product.ritual[lang]}</p>
                    <p className="text-xs text-[#5C584F] leading-relaxed bg-[#F3F0E9] border border-[#E4E0D8] p-3">
                      {t.product.deliveryInfo}
                    </p>
                  </div>
                )}

                {activeTab === 'origin' && (
                  <div
                    id="tabpanel-origin"
                    role="tabpanel"
                    aria-labelledby="tab-origin"
                    className="space-y-3"
                  >
                    <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-white border border-[#E4E0D8] p-4">
                      <div>
                        <dt className="text-[10px] uppercase tracking-[0.12em] text-[#7D786E]">
                          {t.product.origin}
                        </dt>
                        <dd className="text-[#181816] mt-0.5">
                          {/pending supplier/i.test(product.region)
                            ? ct.catalogUi.regionPending
                            : product.region}
                        </dd>
                      </div>
                      {isOil && product.harvestSeason && (
                        <div>
                          <dt className="text-[10px] uppercase tracking-[0.12em] text-[#7D786E]">
                            {t.product.harvest}
                          </dt>
                          <dd className="text-[#181816] mt-0.5">{product.harvestSeason}</dd>
                        </div>
                      )}
                      {typeof shelfLifeMonths === 'number' && shelfLifeMonths > 0 && (
                        <div>
                          <dt className="text-[10px] uppercase tracking-[0.12em] text-[#7D786E]">
                            {t.product.shelfLife}
                          </dt>
                          <dd className="text-[#181816] mt-0.5 tabular-nums">
                            {shelfLifeMonths} {t.product.months}
                          </dd>
                        </div>
                      )}
                    </dl>
                    {product.wholesaleAvailable && (
                      <p className="text-[11px] text-[#7D786E]">{t.product.wholesaleNote}</p>
                    )}
                  </div>
                )}

                {activeTab === 'safety' && (
                  <div
                    id="tabpanel-safety"
                    role="tabpanel"
                    aria-labelledby="tab-safety"
                    className="space-y-3"
                  >
                    <div
                      className={`p-3.5 text-xs leading-relaxed border ${
                        isNotForConsumption
                          ? 'bg-[#FDF4F2] border-[#DFB5AD] text-[#6E2C24]'
                          : 'bg-[#FDF4F2] border-[#E7C6C0] text-[#6E2C24]'
                      }`}
                    >
                      <div className="font-semibold uppercase tracking-[0.1em] text-[10px] mb-1">
                        {t.product.safetyTitle}
                      </div>
                      {product.safetyNote[lang]}
                    </div>
                    {hasCare && 'careInstructions' in product && product.careInstructions && (
                      <div className="bg-white border border-[#E4E0D8] p-3.5 text-xs text-[#4A463E] leading-relaxed">
                        <div className="font-semibold uppercase tracking-[0.1em] text-[10px] text-[#4F533A] mb-1">
                          {ct.catalogUi.careTitle}
                        </div>
                        {product.careInstructions[lang]}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Cross-sell: Complete your ritual (max 3 related items, zero duplicates) */}
        {crossSell.length > 0 && (
          <div className="border-t border-[#E4E0D8] bg-[#F5F2EB] p-5 sm:p-6 lg:p-8 pb-24 lg:pb-8">
            <h3 className="font-display text-2xl font-medium text-[#181816] mb-4">
              {ct.catalogUi.completeRitual}
            </h3>
            <div className="flex overflow-x-auto snap-x snap-mandatory gap-3 pb-1 -mx-5 px-5 sm:mx-0 sm:px-0 sm:pb-0 sm:grid sm:grid-cols-3 sm:gap-5 sm:overflow-visible [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {crossSell.map((item) => {
                const meta = getCollectionMeta(item.collection);
                return (
                  <article
                    key={item.id}
                    className="w-[68%] shrink-0 snap-start sm:w-auto relative group bg-white border border-[#E4E0D8] hover:border-[#B9B2A3] transition-colors flex flex-col"
                  >
                    <FavoriteButton
                      productId={item.id}
                      productName={item.name[lang]}
                      isSaved={savedIds.includes(item.id)}
                      lang={lang}
                      onToggle={onToggleSave}
                      size="compact"
                      className="absolute top-2 end-2 z-20"
                    />
                    <button
                      type="button"
                      onClick={() => handleSelectRelated(item)}
                      className="w-full h-full text-start cursor-pointer flex flex-col"
                    >
                      <OilImageFrame
                        oil={item}
                        alt={item.name[lang]}
                        lang={lang}
                        aspectClass="aspect-[4/5]"
                        showIndex={false}
                        showPreviewTag={false}
                      />
                      <div className="p-2.5 sm:p-3 space-y-1 flex-1 flex flex-col justify-between">
                        <div>
                          <div className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.1em] text-[#6B675E]">
                            <span
                              className="w-1.5 h-1.5 rounded-full shrink-0"
                              style={{ backgroundColor: meta.accentColor }}
                              aria-hidden="true"
                            />
                            <span className="truncate">
                              {ct.collections[item.collection || 'oils']}
                            </span>
                          </div>
                          <div className="font-display text-sm sm:text-base text-[#181816] leading-snug line-clamp-2 mt-0.5">
                            {item.name[lang]}
                          </div>
                        </div>
                        <div className="font-mono text-[11px] text-[#4F533A] tabular-nums pt-1">
                          <span className="font-sans text-[10px] text-[#6B675E] me-1">
                            {ct.catalogUi.fromPrice}
                          </span>
                          <bdi dir="ltr">
                            {formatPrice(getStartingPriceEur(item), currency, lang)}
                          </bdi>
                        </div>
                      </div>
                    </button>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {/* Mobile sticky Add to bag bar */}
        <div className="lg:hidden sticky bottom-0 inset-x-0 z-30 bg-[#FAF9F7]/96 backdrop-blur-xs border-t border-[#E4E0D8] px-4 py-3 flex items-center gap-2.5">
          <div className="inline-flex items-center border border-[#D7D2C7] bg-white shrink-0">
            <button
              type="button"
              aria-label={`${ct.catalogUi.quantity} -`}
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              className="p-2.5 text-[#4A463E]"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="w-7 text-center font-mono text-xs tabular-nums">{quantity}</span>
            <button
              type="button"
              aria-label={`${ct.catalogUi.quantity} +`}
              onClick={() => setQuantity((q) => Math.min(20, q + 1))}
              className="p-2.5 text-[#4A463E]"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
          <button
            type="button"
            disabled={!isAvailable}
            onClick={() => handleAdd(false)}
            className="flex-1 px-4 py-3 bg-[#181816] text-[#FAF9F7] disabled:bg-[#B8B3A7] text-xs uppercase tracking-[0.12em] font-medium flex items-center justify-center gap-2"
          >
            {addedFeedback ? (
              <>
                <Check className="w-4 h-4" />
                {t.catalog.added}
              </>
            ) : (
              <>
                <ShoppingBag className="w-4 h-4" />
                <span>
                  {isAvailable ? t.product.addToBag : t.catalog.outOfStock} ·{' '}
                  <bdi dir="ltr">{formatPrice(activeVariant.priceEur * quantity, currency, lang)}</bdi>
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </AccessibleDialog>
  );
}
