import React, { useState } from 'react';
import { X, Plus, Minus, Trash2, Check, ArrowLeft } from 'lucide-react';
import type { CartItem, Currency, CustomerCheckoutForm, Language, OrderRecord } from '../types';
import { OILS_BY_ID } from '../data/oils';
import { formatPrice, TRANSLATIONS } from '../data/translations';
import { MEDIA_ASSETS } from '../data/assets';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  lang: Language;
  currency: Currency;
  onUpdateQty: (oilId: string, size: string, delta: number) => void;
  onRemoveItem: (oilId: string, size: string) => void;
  onPlaceOrder: (customer: CustomerCheckoutForm) => OrderRecord;
  lastOrder: OrderRecord | null;
  onClearLastOrder: () => void;
}

const FREE_SHIPPING_THRESHOLD_EUR = 120;
const STANDARD_SHIPPING_EUR = 9.5;

export function CartDrawer({
  open,
  onClose,
  items,
  lang,
  currency,
  onUpdateQty,
  onRemoveItem,
  onPlaceOrder,
  lastOrder,
  onClearLastOrder,
}: CartDrawerProps) {
  const [step, setStep] = useState<'bag' | 'checkout' | 'confirmed'>('bag');
  const [form, setForm] = useState<CustomerCheckoutForm>({
    fullName: '',
    email: '',
    phone: '',
    address: '',
    city: '',
    country: 'Morocco',
    postalCode: '',
    paymentMethod: 'card',
    notes: '',
  });
  const [formError, setFormError] = useState('');

  if (!open) return null;

  const t = TRANSLATIONS[lang];
  const subtotalEur = items.reduce((sum, item) => sum + item.priceEur * item.quantity, 0);
  const remainingEur = Math.max(0, FREE_SHIPPING_THRESHOLD_EUR - subtotalEur);
  const shippingEur = subtotalEur >= FREE_SHIPPING_THRESHOLD_EUR || subtotalEur === 0 ? 0 : STANDARD_SHIPPING_EUR;
  const totalEur = subtotalEur + shippingEur;
  const progressPct = Math.min(100, (subtotalEur / FREE_SHIPPING_THRESHOLD_EUR) * 100);

  const handleClose = () => {
    setStep('bag');
    onClearLastOrder();
    onClose();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.fullName.trim() || !form.phone.trim() || !form.address.trim() || !form.city.trim()) {
      setFormError('Please fill in your name, phone number, city, and delivery address.');
      return;
    }
    setFormError('');
    onPlaceOrder(form);
    setStep('confirmed');
  };

  const currentView = lastOrder && step === 'confirmed' ? 'confirmed' : step;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#181816]/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={t.bag.title}
      onClick={handleClose}
    >
      <aside
        className="w-full max-w-md h-full bg-[#FAF9F7] text-[#181816] border-s border-[#E4E0D8] flex flex-col shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-[#E4E0D8]">
          <div className="flex items-center gap-3">
            {currentView === 'checkout' && (
              <button
                type="button"
                onClick={() => setStep('bag')}
                aria-label={t.bag.backToBag}
                className="p-1 text-[#5C5952] hover:text-[#181816] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <h2 className="font-display text-2xl font-semibold text-[#181816]">
              {currentView === 'checkout'
                ? t.bag.checkoutTitle
                : currentView === 'confirmed'
                ? t.bag.orderConfirmed
                : t.bag.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close bag"
            className="w-9 h-9 flex items-center justify-center border border-[#E4E0D8] text-[#181816] hover:bg-[#181816] hover:text-[#FAF9F7] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {currentView === 'confirmed' && lastOrder ? (
            <div className="py-8 space-y-6">
              <div className="w-12 h-12 flex items-center justify-center bg-[#4F533A] text-[#FAF9F7]">
                <Check className="w-6 h-6" />
              </div>
              <div>
                <h3 className="font-display text-2xl font-semibold text-[#181816]">
                  {t.bag.orderConfirmed}
                </h3>
                <p className="text-sm text-[#5C5952] mt-2 leading-relaxed">
                  {t.bag.orderConfirmedBody}
                </p>
              </div>
              <div className="p-4 bg-[#F2F0EC] border border-[#E4E0D8] text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-[#5C5952]">{t.bag.orderRef}</span>
                  <span className="font-mono font-medium text-[#181816] tabular-nums">
                    {lastOrder.orderNumber}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5C5952]">{t.bag.fullName}</span>
                  <span className="text-[#181816]">{lastOrder.customer.fullName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#5C5952]">{t.bag.city}</span>
                  <span className="text-[#181816]">
                    {lastOrder.customer.city}, {lastOrder.customer.country}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-[#E4E0D8] font-medium text-[#181816]">
                  <span>{t.bag.total}</span>
                  <span className="font-mono tabular-nums">
                    {formatPrice(lastOrder.totalEur, lastOrder.currency)}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClose}
                className="w-full py-3.5 text-xs font-semibold tracking-wide bg-[#181816] text-[#FAF9F7] hover:bg-[#33322E] transition-colors cursor-pointer"
              >
                {t.bag.continueShopping}
              </button>
            </div>
          ) : currentView === 'checkout' ? (
            <form id="atlas-checkout-form" onSubmit={handleSubmit} className="space-y-4 text-xs">
              {formError && (
                <div className="p-3 border border-[#8C313E]/40 bg-[#8C313E]/10 text-[#8C313E]">
                  {formError}
                </div>
              )}
              <div>
                <label className="block text-[#5C5952] mb-1">{t.bag.fullName} *</label>
                <input
                  required
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-[#FFFFFF] border border-[#D8D3C8] text-[#181816] focus:outline-none focus:border-[#181816]"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#5C5952] mb-1">{t.bag.email}</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#FFFFFF] border border-[#D8D3C8] text-[#181816] focus:outline-none focus:border-[#181816]"
                  />
                </div>
                <div>
                  <label className="block text-[#5C5952] mb-1">{t.bag.phone} *</label>
                  <input
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#FFFFFF] border border-[#D8D3C8] text-[#181816] focus:outline-none focus:border-[#181816]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[#5C5952] mb-1">{t.bag.address} *</label>
                <input
                  required
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-[#FFFFFF] border border-[#D8D3C8] text-[#181816] focus:outline-none focus:border-[#181816]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[#5C5952] mb-1">{t.bag.city} *</label>
                  <input
                    required
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#FFFFFF] border border-[#D8D3C8] text-[#181816] focus:outline-none focus:border-[#181816]"
                  />
                </div>
                <div>
                  <label className="block text-[#5C5952] mb-1">{t.bag.postalCode}</label>
                  <input
                    value={form.postalCode}
                    onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
                    className="w-full px-3.5 py-2.5 bg-[#FFFFFF] border border-[#D8D3C8] text-[#181816] focus:outline-none focus:border-[#181816]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[#5C5952] mb-1">{t.bag.country} *</label>
                <input
                  required
                  value={form.country}
                  onChange={(e) => setForm({ ...form, country: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-[#FFFFFF] border border-[#D8D3C8] text-[#181816] focus:outline-none focus:border-[#181816]"
                />
              </div>
              <div>
                <div className="text-[#5C5952] mb-2">{t.bag.paymentMethod}</div>
                <div className="space-y-2">
                  {[
                    { id: 'card' as const, label: t.bag.payCard },
                    { id: 'cod' as const, label: t.bag.payCod },
                    { id: 'wire' as const, label: t.bag.payWire },
                  ].map((option) => (
                    <label
                      key={option.id}
                      className={`flex items-center gap-3 p-3 border cursor-pointer transition-colors ${
                        form.paymentMethod === option.id
                          ? 'border-[#181816] bg-[#F2F0EC]'
                          : 'border-[#E4E0D8] hover:border-[#A9A294]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={form.paymentMethod === option.id}
                        onChange={() => setForm({ ...form, paymentMethod: option.id })}
                        className="accent-[#4F533A]"
                      />
                      <span className="text-[#181816]">{option.label}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-[#5C5952] mb-1">{t.bag.notes}</label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full px-3.5 py-2.5 bg-[#FFFFFF] border border-[#D8D3C8] text-[#181816] focus:outline-none focus:border-[#181816]"
                />
              </div>
            </form>
          ) : items.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12 space-y-4">
              <p className="font-display text-2xl text-[#181816]">{t.bag.emptyTitle}</p>
              <p className="text-sm text-[#5C5952] max-w-xs leading-relaxed">{t.bag.emptyBody}</p>
              <button
                type="button"
                onClick={() => {
                  handleClose();
                  document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="px-6 py-3 text-xs font-semibold tracking-wide bg-[#181816] text-[#FAF9F7] hover:bg-[#33322E] transition-colors cursor-pointer"
              >
                {t.bag.browseOils}
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Free shipping bar */}
              <div className="pb-4 border-b border-[#E4E0D8]">
                <p className="text-xs text-[#3F3D37] mb-2">
                  {remainingEur > 0
                    ? t.bag.freeShippingProgress.replace('{amount}', formatPrice(remainingEur, currency))
                    : t.bag.freeShippingUnlocked}
                </p>
                <div className="h-1 bg-[#E4E0D8] overflow-hidden">
                  <div
                    className="h-full bg-[#4F533A] transition-all duration-300"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>

              {/* Items */}
              <div className="divide-y divide-[#E4E0D8]">
                {items.map((item) => {
                  const oil = OILS_BY_ID[item.oilId];
                  if (!oil) return null;
                  return (
                    <div key={`${item.oilId}-${item.size}`} className="py-4 flex gap-4">
                      <img
                        src={MEDIA_ASSETS[oil.imageArchetype]}
                        alt={oil.name[lang]}
                        referrerPolicy="no-referrer"
                        className="w-20 h-20 object-cover bg-[#EFECE6] shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="text-sm font-medium text-[#181816] truncate">
                              {oil.name[lang]}
                            </h3>
                            <div className="text-xs text-[#5C5952] font-mono mt-0.5">
                              {item.size}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemoveItem(item.oilId, item.size)}
                            aria-label="Remove item"
                            className="p-1 text-[#8C887E] hover:text-[#8C313E] transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="flex items-center justify-between mt-3">
                          <div className="flex items-center border border-[#D8D3C8]">
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.oilId, item.size, -1)}
                              aria-label="Decrease quantity"
                              className="w-7 h-7 flex items-center justify-center text-[#181816] hover:bg-[#F2F0EC] cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="w-8 text-center font-mono text-xs tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.oilId, item.size, 1)}
                              aria-label="Increase quantity"
                              className="w-7 h-7 flex items-center justify-center text-[#181816] hover:bg-[#F2F0EC] cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                          <span className="font-mono text-sm tabular-nums text-[#181816]">
                            {formatPrice(item.priceEur * item.quantity, currency)}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer Totals */}
        {items.length > 0 && currentView !== 'confirmed' && (
          <div className="px-6 py-5 border-t border-[#E4E0D8] bg-[#F2F0EC] space-y-3">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-[#5C5952]">
                <span>{t.bag.subtotal}</span>
                <span className="font-mono tabular-nums text-[#181816]">
                  {formatPrice(subtotalEur, currency)}
                </span>
              </div>
              <div className="flex justify-between text-[#5C5952]">
                <span>{t.bag.shipping}</span>
                <span className="font-mono tabular-nums text-[#181816]">
                  {shippingEur === 0 ? t.bag.freeShipping : formatPrice(shippingEur, currency)}
                </span>
              </div>
              <div className="flex justify-between text-sm font-semibold text-[#181816] pt-2 border-t border-[#DEDAD0]">
                <span>{t.bag.total}</span>
                <span className="font-mono tabular-nums">{formatPrice(totalEur, currency)}</span>
              </div>
            </div>
            {currentView === 'bag' ? (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full py-3.5 text-xs font-semibold tracking-wide bg-[#4F533A] text-[#FAF9F7] hover:bg-[#3E422D] transition-colors cursor-pointer"
              >
                {t.bag.proceedCheckout}
              </button>
            ) : (
              <button
                type="submit"
                form="atlas-checkout-form"
                className="w-full py-3.5 text-xs font-semibold tracking-wide bg-[#4F533A] text-[#FAF9F7] hover:bg-[#3E422D] transition-colors cursor-pointer"
              >
                {t.bag.placeOrder} — {formatPrice(totalEur, currency)}
              </button>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
