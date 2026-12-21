import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Minus,
  Plus,
  RefreshCw,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { AccessibleDialog } from './AccessibleDialog';
import { OilImageFrame } from './BotanicalVisual';
import { FavoriteButton } from './FavoriteButton';
import { CATALOG_BY_ID, getCrossSellProducts, isSetProduct } from '../data/catalog';
import { CATALOG_TRANSLATIONS } from '../data/translationsCatalog';
import { formatPrice, TRANSLATIONS } from '../data/translations';
import { calculateShippingEur, FREE_SHIPPING_THRESHOLD_EUR } from '../utils/commerce';
import type { CartItem, CatalogProduct, Currency, Language, OrderInquiryForm, OrderInquiryReceipt } from '../types';

interface CartDrawerProps {
  open: boolean;
  items: CartItem[];
  lang: Language;
  currency: Currency;
  savedIds?: string[];
  onToggleSave?: (productId: string) => void;
  onClose: () => void;
  onUpdateQty: (productId: string, size: string, delta: number) => void;
  onRemoveItem: (productId: string, size: string) => void;
  onClearCart: () => void;
  onAddToCart?: (product: CatalogProduct, size: string, priceEur: number, openBag?: boolean) => void;
  onOpenProduct?: (product: CatalogProduct) => void;
}

const INITIAL_FORM: OrderInquiryForm = {
  fullName: '',
  email: '',
  phone: '',
  address: '',
  city: '',
  country: 'France',
  postalCode: '',
  notes: '',
};

export function CartDrawer({
  open,
  items,
  lang,
  currency,
  savedIds = [],
  onToggleSave,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onAddToCart,
  onOpenProduct,
}: CartDrawerProps) {
  const t = TRANSLATIONS[lang];
  const ct = CATALOG_TRANSLATIONS[lang];
  const [step, setStep] = useState<'bag' | 'inquiry' | 'confirmed'>('bag');
  const [form, setForm] = useState<OrderInquiryForm>(INITIAL_FORM);
  const [giftMessage, setGiftMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [errorCanRetry, setErrorCanRetry] = useState(false);
  const [errorKind, setErrorKind] = useState<'validation' | 'unavailable' | 'network' | null>(null);
  const [receipt, setReceipt] = useState<OrderInquiryReceipt | null>(null);
  const [waitlistEmail, setWaitlistEmail] = useState('');
  const [waitlistState, setWaitlistState] = useState<'idle' | 'submitting' | 'saved' | 'error'>('idle');
  const [waitlistMessage, setWaitlistMessage] = useState('');
  const idempotencyKeyRef = useRef<string | null>(null);

  useEffect(() => {
    idempotencyKeyRef.current = null;
  }, [items, form, giftMessage]);

  useEffect(() => {
    if (step === 'inquiry' && items.length === 0) {
      setErrorMsg('');
      setStep('bag');
    }
  }, [step, items.length]);

  const subtotalEur = items.reduce((sum, item) => sum + item.priceEur * item.quantity, 0);
  const shippingEur = calculateShippingEur(subtotalEur);
  const totalEur = subtotalEur + shippingEur;
  const remainingForFree = Math.max(0, FREE_SHIPPING_THRESHOLD_EUR - subtotalEur);
  const progressPct = Math.min(100, (subtotalEur / FREE_SHIPPING_THRESHOLD_EUR) * 100);

  const hasGiftBoxInCart = items.some((item) => {
    const product = CATALOG_BY_ID[item.productId];
    return Boolean(product && isSetProduct(product) && product.giftMessageAllowed);
  });

  const cartIds = new Set(items.map((i) => i.productId));
  const ritualSuggestions: CatalogProduct[] = [];
  for (const item of items) {
    const base = CATALOG_BY_ID[item.productId];
    if (!base) continue;
    for (const rel of getCrossSellProducts(base, 3)) {
      if (cartIds.has(rel.id) || ritualSuggestions.some((s) => s.id === rel.id)) continue;
      if (!rel.variants.some((v) => v.inStock)) continue;
      ritualSuggestions.push(rel);
      if (ritualSuggestions.length >= 2) break;
    }
    if (ritualSuggestions.length >= 2) break;
  }

  const handleClose = () => {
    setErrorMsg('');
    setErrorCanRetry(false);
    setErrorKind(null);
    if (step === 'confirmed') {
      setStep('bag');
      setWaitlistEmail('');
      setWaitlistState('idle');
      setWaitlistMessage('');
    }
    onClose();
  };

  const submitInquiry = async () => {
    if (submitting) return;
    setErrorMsg('');
    setErrorCanRetry(false);
    setErrorKind(null);

    if (
      form.fullName.trim().length < 2 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim()) ||
      form.city.trim().length < 2 ||
      form.country.trim().length < 2
    ) {
      setErrorMsg(t.bag.validationError);
      setErrorKind('validation');
      return;
    }

    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current =
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/order-inquiry', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': idempotencyKeyRef.current,
        },
        body: JSON.stringify({
          customer: {
            ...form,
            ...(hasGiftBoxInCart && giftMessage.trim()
              ? { giftMessage: giftMessage.trim().slice(0, 200) }
              : {}),
          },
          items: items.map((item) => ({
            productId: item.productId,
            size: item.size,
            quantity: item.quantity,
          })),
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        // NEVER clear cart or show confirmation on failure
        if (res.status === 503) {
          setErrorKind('unavailable');
          setErrorCanRetry(true);
          setErrorMsg(data?.error || t.bag.serverUnavailableError);
        } else {
          setErrorKind(res.status >= 500 ? 'network' : 'validation');
          setErrorCanRetry(res.status >= 500 || res.status === 429);
          setErrorMsg(data?.error || t.bag.serverUnavailableError);
        }
        return;
      }

      setReceipt({
        reference: data.reference,
        dateIso: data.dateIso,
        subtotalEur: data.subtotalEur,
        shippingEur: data.shippingEur,
        totalEur: data.totalEur,
        currency,
        estimatedTotalNote: formatPrice(data.totalEur, currency, lang),
        customer: form,
      });
      idempotencyKeyRef.current = null;
      setGiftMessage('');
      setWaitlistEmail(form.email);
      onClearCart();
      setStep('confirmed');
    } catch {
      setErrorKind('network');
      setErrorCanRetry(true);
      setErrorMsg(t.bag.serverUnavailableError);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitInquiry = (e: React.FormEvent) => {
    e.preventDefault();
    void submitInquiry();
  };

  const handleWaitlistSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = waitlistEmail.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean) || waitlistState === 'submitting') {
      setWaitlistState('error');
      setWaitlistMessage(t.bag.validationError);
      return;
    }
    setWaitlistState('submitting');
    setWaitlistMessage('');
    try {
      const res = await fetch('/api/newsletter-waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: clean, lang, source: 'post_order' }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setWaitlistState('error');
        setWaitlistMessage(data?.error || t.bag.serverUnavailableError);
        return;
      }
      setWaitlistState('saved');
      setWaitlistMessage('Thank you — your email has been registered for launch updates.');
    } catch {
      setWaitlistState('error');
      setWaitlistMessage('Network error while saving your email. Please retry.');
    }
  };

  return (
    <AccessibleDialog
      open={open}
      onClose={handleClose}
      variant="drawer-end"
      maxWidthClass="max-w-md"
      ariaLabelledBy="cart-drawer-title"
    >
      {/* Header */}
      <div className="px-6 py-4 bg-white border-b border-[#E4E0D8] flex items-center justify-between">
        <div className="flex items-center gap-2">
          {step === 'inquiry' && (
            <button
              type="button"
              onClick={() => {
                setErrorMsg('');
                setStep('bag');
              }}
              aria-label={t.bag.backToBag}
              className="p-1 text-[#5C584F] hover:text-[#181816] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
            </button>
          )}
          <h2 id="cart-drawer-title" className="font-display text-2xl font-medium text-[#181816]">
            {step === 'bag'
              ? t.bag.title
              : step === 'inquiry'
              ? t.bag.checkoutTitle
              : t.bag.inquiryConfirmed}
          </h2>
          {step === 'bag' && (
            <span className="font-mono text-xs text-[#6B675E] tabular-nums">
              ({items.reduce((s, i) => s + i.quantity, 0)})
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={handleClose}
          aria-label={t.common.close}
          className="p-2 text-[#5C584F] hover:text-[#181816] border border-transparent hover:border-[#E4E0D8] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Honest preview notice */}
      {step !== 'confirmed' && (
        <div className="px-6 py-2.5 bg-[#FFF7EA] border-b border-[#E6CDA4] text-[11px] text-[#6B4A1E] leading-snug">
          {t.bag.previewBanner}
        </div>
      )}

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-6">
        {step === 'bag' && (
          <>
            {items.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-12">
                <ShoppingBag className="w-8 h-8 text-[#C5BFB2] mb-3" strokeWidth={1.4} />
                <h3 className="font-display text-2xl text-[#181816]">{t.bag.emptyTitle}</h3>
                <p className="text-sm text-[#6B675E] mt-2 max-w-xs">{t.bag.emptyBody}</p>
                <button
                  type="button"
                  onClick={handleClose}
                  className="mt-6 px-5 py-2.5 bg-[#181816] text-[#FAF9F7] text-xs uppercase tracking-[0.14em] cursor-pointer"
                >
                  {t.bag.browseOils}
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Free shipping threshold progress */}
                <div className="bg-white border border-[#E4E0D8] p-3">
                  <p className="text-xs text-[#4A463E]">
                    {remainingForFree > 0
                      ? t.bag.freeShippingProgress.replace(
                          '{amount}',
                          formatPrice(remainingForFree, currency, lang)
                        )
                      : t.bag.freeShippingUnlocked}
                  </p>
                  <div className="h-1 bg-[#ECE8DF] mt-2 overflow-hidden">
                    <div
                      className="h-full bg-[#4F533A] transition-all duration-300"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>

                {items.map((item) => {
                  const oil = CATALOG_BY_ID[item.productId];
                  if (!oil) return null;
                  return (
                    <div
                      key={`${item.productId}-${item.size}`}
                      className="bg-white border border-[#E4E0D8] p-3 flex gap-3"
                    >
                      <div className="w-20 shrink-0">
                        <OilImageFrame
                          oil={oil}
                          alt={oil.name[lang]}
                          lang={lang}
                          aspectClass="aspect-square"
                          showIndex={false}
                          showBadges={false}
                          thumbnail
                        />
                      </div>
                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-display text-lg text-[#181816] leading-tight truncate">
                              {oil.name[lang]}
                            </h3>
                            <button
                              type="button"
                              onClick={() => onRemoveItem(item.productId, item.size)}
                              aria-label={`${t.common.removeItem}: ${oil.name[lang]}`}
                              className="p-1 text-[#7D786E] hover:text-[#9A3A3A] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <p className="font-mono text-[11px] text-[#6B675E] mt-0.5">
                            <bdi dir="ltr">{item.size}</bdi>
                          </p>
                        </div>

                        <div className="flex items-center justify-between pt-2">
                          <div className="inline-flex items-center border border-[#D7D2C7]">
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.productId, item.size, -1)}
                              aria-label={t.common.decreaseQty}
                              className="p-1.5 hover:bg-[#EFECE6] cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="px-2.5 font-mono text-xs tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.productId, item.size, 1)}
                              aria-label={t.common.increaseQty}
                              className="p-1.5 hover:bg-[#EFECE6] cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                          <span className="font-mono text-xs font-medium text-[#181816] tabular-nums">
                            <bdi dir="ltr">
                              {formatPrice(item.priceEur * item.quantity, currency, lang)}
                            </bdi>
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {/* Conditional Gift Message field (only when Gift Box is in cart) */}
                {hasGiftBoxInCart && (
                  <div className="bg-white border border-[#E4E0D8] p-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="cart-gift-message"
                        className="text-[11px] uppercase tracking-[0.12em] text-[#4F533A] font-medium"
                      >
                        {ct.cartExtra.giftMessageLabel}
                      </label>
                      <span className="font-mono text-[10px] text-[#7D786E] tabular-nums">
                        {ct.cartExtra.giftMessageCounter.replace('{count}', String(giftMessage.length))}
                      </span>
                    </div>
                    <textarea
                      id="cart-gift-message"
                      rows={2}
                      maxLength={200}
                      value={giftMessage}
                      onChange={(e) => setGiftMessage(e.target.value.slice(0, 200))}
                      placeholder={ct.cartExtra.giftMessagePlaceholder}
                      className="w-full px-3 py-2 bg-[#FAF9F7] border border-[#D7D2C7] text-xs focus:border-[#181816] outline-none resize-none"
                    />
                  </div>
                )}

                {/* Add to your ritual cross-sell (max 2 items) */}
                {ritualSuggestions.length > 0 && (
                  <div className="pt-2 space-y-2.5">
                    <h3 className="text-[11px] uppercase tracking-[0.14em] text-[#6B675E] font-medium">
                      {ct.cartExtra.addToRitual}
                    </h3>
                    <div className="space-y-2">
                      {ritualSuggestions.map((sug) => {
                        const firstVar = sug.variants.find((v) => v.inStock) || sug.variants[0];
                        return (
                          <div
                            key={sug.id}
                            className="bg-[#FAF9F7] border border-[#E4E0D8] p-2.5 flex items-center gap-3"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                if (onOpenProduct) {
                                  onClose();
                                  onOpenProduct(sug);
                                }
                              }}
                              className="w-12 shrink-0 cursor-pointer"
                            >
                              <OilImageFrame
                                oil={sug}
                                alt={sug.name[lang]}
                                lang={lang}
                                aspectClass="aspect-[4/5]"
                                showIndex={false}
                                showBadges={false}
                                thumbnail
                              />
                            </button>
                            <div className="flex-1 min-w-0">
                              <div className="font-display text-base text-[#181816] truncate">
                                {sug.name[lang]}
                              </div>
                              <div className="font-mono text-[11px] text-[#6B675E] tabular-nums">
                                <bdi dir="ltr">{firstVar.size}</bdi> ·{' '}
                                <bdi dir="ltr">{formatPrice(firstVar.priceEur, currency, lang)}</bdi>
                              </div>
                            </div>
                            {onToggleSave && (
                              <FavoriteButton
                                productId={sug.id}
                                productName={sug.name[lang]}
                                isSaved={savedIds.includes(sug.id)}
                                lang={lang}
                                onToggle={onToggleSave}
                                size="compact"
                                className="shrink-0"
                              />
                            )}
                            {onAddToCart && (
                              <button
                                type="button"
                                onClick={() => onAddToCart(sug, firstVar.size, firstVar.priceEur, false)}
                                className="px-2.5 py-1.5 text-[10px] uppercase tracking-wider bg-[#181816] text-[#FAF9F7] hover:bg-[#2F2F2B] shrink-0 cursor-pointer"
                              >
                                {t.catalog.quickAdd}
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {step === 'inquiry' && (
          <form id="order-inquiry-form" onSubmit={handleSubmitInquiry} className="space-y-4">
            <p className="text-xs text-[#5C584F] leading-relaxed bg-white border border-[#E4E0D8] p-3">
              {t.bag.checkoutNotice}
            </p>

            {errorMsg && (
              <div
                role="alert"
                className={`border p-3 text-xs space-y-2 leading-relaxed ${
                  errorKind === 'unavailable'
                    ? 'bg-[#FFF7EA] border-[#E6CDA4] text-[#6B4A1E]'
                    : 'bg-[#FDF4F2] border-[#E7C6C0] text-[#7B281E]'
                }`}
              >
                <div className="flex gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
                {errorCanRetry && (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void submitInquiry()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-current bg-white/80 hover:bg-white text-[11px] font-medium cursor-pointer"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>{t.common.retry}</span>
                  </button>
                )}
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label htmlFor="inq-name" className="block text-[11px] uppercase tracking-[0.12em] text-[#5C584F] mb-1">
                  {t.bag.fullName} *
                </label>
                <input
                  id="inq-name"
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="w-full px-3 py-2.5 bg-white border border-[#D7D2C7] text-sm focus:border-[#181816] outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="inq-email" className="block text-[11px] uppercase tracking-[0.12em] text-[#5C584F] mb-1">
                    {t.bag.email} *
                  </label>
                  <input
                    id="inq-email"
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full px-3 py-2.5 bg-white border border-[#D7D2C7] text-sm focus:border-[#181816] outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="inq-phone" className="block text-[11px] uppercase tracking-[0.12em] text-[#5C584F] mb-1">
                    {t.bag.phone}
                  </label>
                  <input
                    id="inq-phone"
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full px-3 py-2.5 bg-white border border-[#D7D2C7] text-sm focus:border-[#181816] outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="inq-address" className="block text-[11px] uppercase tracking-[0.12em] text-[#5C584F] mb-1">
                  {t.bag.address}
                </label>
                <input
                  id="inq-address"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full px-3 py-2.5 bg-white border border-[#D7D2C7] text-sm focus:border-[#181816] outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="inq-city" className="block text-[11px] uppercase tracking-[0.12em] text-[#5C584F] mb-1">
                    {t.bag.city} *
                  </label>
                  <input
                    id="inq-city"
                    required
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="w-full px-3 py-2.5 bg-white border border-[#D7D2C7] text-sm focus:border-[#181816] outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="inq-postal" className="block text-[11px] uppercase tracking-[0.12em] text-[#5C584F] mb-1">
                    {t.bag.postalCode}
                  </label>
                  <input
                    id="inq-postal"
                    value={form.postalCode}
                    onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
                    className="w-full px-3 py-2.5 bg-white border border-[#D7D2C7] text-sm focus:border-[#181816] outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="inq-country" className="block text-[11px] uppercase tracking-[0.12em] text-[#5C584F] mb-1">
                  {t.bag.country} *
                </label>
                <input
                  id="inq-country"
                  required
                  value={form.country}
                  onChange={(e) => setForm({ ...form, country: e.target.value })}
                  className="w-full px-3 py-2.5 bg-white border border-[#D7D2C7] text-sm focus:border-[#181816] outline-none"
                />
              </div>

              <div>
                <label htmlFor="inq-notes" className="block text-[11px] uppercase tracking-[0.12em] text-[#5C584F] mb-1">
                  {t.bag.notes}
                </label>
                <textarea
                  id="inq-notes"
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full px-3 py-2.5 bg-white border border-[#D7D2C7] text-sm focus:border-[#181816] outline-none resize-none"
                />
              </div>
            </div>
          </form>
        )}

        {step === 'confirmed' && receipt && (
          <div className="py-6 space-y-5 text-center">
            <CheckCircle2 className="w-10 h-10 text-[#4F533A] mx-auto" strokeWidth={1.5} />
            <div>
              <h3 className="font-display text-3xl text-[#181816]">{t.bag.inquiryConfirmed}</h3>
              <p className="text-sm text-[#5C584F] mt-2 leading-relaxed">{t.bag.inquiryConfirmedBody}</p>
            </div>
            <div className="bg-white border border-[#E4E0D8] p-4 text-start space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-[#6B675E]">{t.bag.inquiryRef}</span>
                <span className="font-mono text-[#181816] font-medium">
                  <bdi dir="ltr">{receipt.reference}</bdi>
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B675E]">{t.bag.subtotal}</span>
                <span className="font-mono tabular-nums">
                  <bdi dir="ltr">{formatPrice(receipt.subtotalEur, currency, lang)}</bdi>
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B675E]">{t.bag.shipping}</span>
                <span className="font-mono tabular-nums">
                  {receipt.shippingEur === 0
                    ? t.bag.freeShipping
                    : <bdi dir="ltr">{formatPrice(receipt.shippingEur, currency, lang)}</bdi>}
                </span>
              </div>
              <div className="flex justify-between border-t border-[#ECE8DF] pt-2 font-medium text-[#181816]">
                <span>{t.bag.total}</span>
                <span className="font-mono tabular-nums">
                  <bdi dir="ltr">{formatPrice(receipt.totalEur, currency, lang)}</bdi>
                </span>
              </div>
            </div>
            {/* Optional post-order email capture (honest unconfigured feedback) */}
            <form onSubmit={handleWaitlistSubmit} className="bg-[#FAF9F7] border border-[#E4E0D8] p-4 text-start space-y-2.5">
              <label htmlFor="post-order-email" className="block text-[11px] uppercase tracking-[0.12em] text-[#4F533A] font-medium">
                {t.bag.email}
              </label>
              <div className="flex gap-2">
                <input
                  id="post-order-email"
                  type="email"
                  value={waitlistEmail}
                  onChange={(e) => setWaitlistEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="flex-1 min-w-0 px-3 py-2 bg-white border border-[#D7D2C7] text-xs outline-none focus:border-[#181816]"
                />
                <button
                  type="submit"
                  disabled={waitlistState === 'submitting' || waitlistState === 'saved'}
                  className="px-3.5 py-2 bg-[#4F533A] text-[#FAF9F7] hover:bg-[#3E422D] disabled:opacity-60 text-[11px] uppercase tracking-[0.1em] shrink-0 cursor-pointer"
                >
                  {waitlistState === 'submitting' ? t.common.loading : waitlistState === 'saved' ? t.common.copied : t.advisor.send}
                </button>
              </div>
              {waitlistMessage && (
                <p
                  role={waitlistState === 'error' ? 'alert' : 'status'}
                  className={`text-[11px] ${waitlistState === 'error' ? 'text-[#7B281E]' : 'text-[#3F5132]'}`}
                >
                  {waitlistMessage}
                </p>
              )}
            </form>

            <button
              type="button"
              onClick={handleClose}
              className="w-full py-3 bg-[#181816] text-[#FAF9F7] text-xs uppercase tracking-[0.14em] cursor-pointer"
            >
              {t.bag.continueShopping}
            </button>
          </div>
        )}
      </div>

      {/* Footer summary + action */}
      {step !== 'confirmed' && items.length > 0 && (
        <div className="p-6 bg-white border-t border-[#E4E0D8] space-y-3">
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between text-[#5C584F]">
              <span>{t.bag.subtotal}</span>
              <span className="font-mono tabular-nums">
                <bdi dir="ltr">{formatPrice(subtotalEur, currency, lang)}</bdi>
              </span>
            </div>
            <div className="flex justify-between text-[#5C584F]">
              <span>{t.bag.shipping}</span>
              <span className="font-mono tabular-nums">
                {shippingEur === 0
                  ? t.bag.freeShipping
                  : <bdi dir="ltr">{formatPrice(shippingEur, currency, lang)}</bdi>}
              </span>
            </div>
            <div className="flex justify-between text-sm font-medium text-[#181816] pt-2 border-t border-[#ECE8DF]">
              <span>{t.bag.total}</span>
              <span className="font-mono tabular-nums">
                <bdi dir="ltr">{formatPrice(totalEur, currency, lang)}</bdi>
              </span>
            </div>
            {currency !== 'EUR' && (
              <p className="text-[10px] text-[#7D786E]">{t.common.estimatedCurrencyNote}</p>
            )}
          </div>

          {step === 'bag' ? (
            <button
              type="button"
              onClick={() => {
                setErrorMsg('');
                setStep('inquiry');
              }}
              className="w-full py-3.5 bg-[#181816] text-[#FAF9F7] hover:bg-[#2E2E2A] text-xs uppercase tracking-[0.14em] font-medium transition-colors cursor-pointer"
            >
              {t.bag.proceedInquiry}
            </button>
          ) : (
            <button
              type="submit"
              form="order-inquiry-form"
              disabled={submitting}
              className="w-full py-3.5 bg-[#181816] text-[#FAF9F7] hover:bg-[#2E2E2A] disabled:opacity-60 text-xs uppercase tracking-[0.14em] font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {t.bag.submitting}
                </>
              ) : (
                t.bag.submitInquiry
              )}
            </button>
          )}
        </div>
      )}
    </AccessibleDialog>
  );
}
