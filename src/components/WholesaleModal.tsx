import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, RefreshCw, X } from 'lucide-react';
import { AccessibleDialog } from './AccessibleDialog';
import { CATALOG } from '../data/catalog';
import { CATALOG_TRANSLATIONS } from '../data/translationsCatalog';
import { TRANSLATIONS } from '../data/translations';
import type { Language } from '../types';

interface WholesaleModalProps {
  open: boolean;
  lang: Language;
  onClose: () => void;
}

export function WholesaleModal({ open, lang, onClose }: WholesaleModalProps) {
  const t = TRANSLATIONS[lang];
  const ct = CATALOG_TRANSLATIONS[lang];
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [country, setCountry] = useState('');
  const [volume, setVolume] = useState('5L – 25L');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [oils, setOils] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [errorCanRetry, setErrorCanRetry] = useState(false);
  const [errorKind, setErrorKind] = useState<'validation' | 'unavailable' | 'network' | null>(null);
  const [reference, setReference] = useState<string | null>(null);
  const idempotencyKeyRef = useRef<string | null>(null);

  useEffect(() => {
    idempotencyKeyRef.current = null;
  }, [company, email, country, volume, selectedIds, oils, notes]);

  const wholesaleProducts = useMemo(
    () => CATALOG.filter((p) => p.wholesaleAvailable === true),
    []
  );

  const toggleProduct = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const resetAndClose = () => {
    setErrorMsg('');
    if (reference) {
      setCompany('');
      setEmail('');
      setCountry('');
      setVolume('5L – 25L');
      setSelectedIds([]);
      setOils('');
      setNotes('');
      setReference(null);
      idempotencyKeyRef.current = null;
    }
    onClose();
  };

  const submitInquiry = async () => {
    if (submitting) return;
    setErrorMsg('');
    setErrorCanRetry(false);
    setErrorKind(null);

    const selectedSummary = selectedIds
      .map((id) => wholesaleProducts.find((p) => p.id === id)?.name.en)
      .filter(Boolean)
      .join(', ');
    const combinedProducts = [selectedSummary, oils.trim()].filter(Boolean).join(' | ');

    if (
      company.trim().length < 2 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim()) ||
      country.trim().length < 2 ||
      !combinedProducts
    ) {
      setErrorMsg(t.wholesale.validationError);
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
      const res = await fetch('/api/wholesale-inquiry', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': idempotencyKeyRef.current,
        },
        body: JSON.stringify({
          company: company.trim(),
          email: email.trim(),
          country: country.trim(),
          volume,
          productIds: selectedIds,
          oil: combinedProducts,
          notes: notes.trim(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrorKind(res.status === 503 ? 'unavailable' : res.status >= 500 ? 'network' : 'validation');
        setErrorCanRetry(res.status === 503 || res.status >= 500 || res.status === 429);
        setErrorMsg(data?.error || t.wholesale.serverUnavailableError);
        return;
      }
      idempotencyKeyRef.current = null;
      setReference(data.reference || 'RECEIVED');
    } catch {
      setErrorKind('network');
      setErrorCanRetry(true);
      setErrorMsg(t.wholesale.serverUnavailableError);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitInquiry();
  };

  return (
    <AccessibleDialog
      open={open}
      onClose={resetAndClose}
      maxWidthClass="max-w-lg"
      ariaLabelledBy="wholesale-modal-title"
    >
      <div className="p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E4E0D8]">
          <div>
            <h2 id="wholesale-modal-title" className="font-display text-3xl font-medium text-[#181816]">
              {t.wholesale.title}
            </h2>
            <p className="text-xs text-[#6B675E] mt-1 leading-relaxed">{t.wholesale.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label={t.common.close}
            className="p-2 text-[#5C584F] hover:text-[#181816] border border-[#E4E0D8] bg-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {reference ? (
          <div className="py-10 text-center space-y-4">
            <CheckCircle2 className="w-10 h-10 text-[#4F533A] mx-auto" strokeWidth={1.5} />
            <h3 className="font-display text-3xl text-[#181816]">{t.wholesale.successTitle}</h3>
            <p className="text-sm text-[#5C584F] leading-relaxed">{t.wholesale.successBody}</p>
            <p className="font-mono text-xs text-[#181816] bg-white border border-[#E4E0D8] inline-block px-3 py-1.5">
              <bdi dir="ltr">{reference}</bdi>
            </p>
            <div>
              <button
                type="button"
                onClick={resetAndClose}
                className="mt-2 px-6 py-2.5 bg-[#181816] text-[#FAF9F7] text-xs uppercase tracking-[0.14em] cursor-pointer"
              >
                {t.common.close}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="pt-5 space-y-4">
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

            <div>
              <label htmlFor="ws-company" className="block text-[11px] uppercase tracking-[0.12em] text-[#5C584F] mb-1">
                {t.wholesale.company} *
              </label>
              <input
                id="ws-company"
                required
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                className="w-full px-3 py-2.5 bg-white border border-[#D7D2C7] text-sm outline-none focus:border-[#181816]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="ws-email" className="block text-[11px] uppercase tracking-[0.12em] text-[#5C584F] mb-1">
                  {t.wholesale.email} *
                </label>
                <input
                  id="ws-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white border border-[#D7D2C7] text-sm outline-none focus:border-[#181816]"
                />
              </div>
              <div>
                <label htmlFor="ws-country" className="block text-[11px] uppercase tracking-[0.12em] text-[#5C584F] mb-1">
                  {t.bag.country} *
                </label>
                <input
                  id="ws-country"
                  required
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white border border-[#D7D2C7] text-sm outline-none focus:border-[#181816]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="ws-volume" className="block text-[11px] uppercase tracking-[0.12em] text-[#5C584F] mb-1">
                {t.wholesale.volume} *
              </label>
              <select
                id="ws-volume"
                value={volume}
                onChange={(e) => setVolume(e.target.value)}
                className="w-full px-3 py-2.5 bg-white border border-[#D7D2C7] text-sm outline-none focus:border-[#181816]"
              >
                <option value="1L – 5L">1L – 5L</option>
                <option value="5L – 25L">5L – 25L</option>
                <option value="25L – 200L">25L – 200L</option>
                <option value="200L+">200L+</option>
              </select>
            </div>

            {/* Selectable catalog items where wholesaleAvailable === true */}
            <div>
              <span className="block text-[11px] uppercase tracking-[0.12em] text-[#5C584F] mb-1.5">
                {t.wholesale.oils} *
              </span>
              <div className="max-h-36 overflow-y-auto bg-white border border-[#D7D2C7] p-2.5 space-y-1.5">
                {wholesaleProducts.map((p) => {
                  const checked = selectedIds.includes(p.id);
                  return (
                    <label
                      key={p.id}
                      className="flex items-center gap-2 text-xs text-[#181816] cursor-pointer py-0.5"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleProduct(p.id)}
                        className="accent-[#4F533A]"
                      />
                      <span className="truncate">{p.name[lang]}</span>
                      <span className="text-[10px] text-[#7D786E] ms-auto shrink-0">
                        {ct.collections[p.collection || 'oils']}
                      </span>
                    </label>
                  );
                })}
              </div>
              <textarea
                id="ws-oils"
                rows={2}
                value={oils}
                onChange={(e) => setOils(e.target.value)}
                placeholder={t.bag.notes}
                className="mt-2 w-full px-3 py-2 bg-white border border-[#D7D2C7] text-xs outline-none focus:border-[#181816] resize-none"
              />
            </div>

            <div>
              <label htmlFor="ws-notes" className="block text-[11px] uppercase tracking-[0.12em] text-[#5C584F] mb-1">
                {t.bag.notes}
              </label>
              <textarea
                id="ws-notes"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2.5 bg-white border border-[#D7D2C7] text-sm outline-none focus:border-[#181816] resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 bg-[#181816] text-[#FAF9F7] hover:bg-[#2E2E2A] disabled:opacity-60 text-xs uppercase tracking-[0.14em] font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {t.wholesale.submitting}
                </>
              ) : (
                t.wholesale.submit
              )}
            </button>
          </form>
        )}
      </div>
    </AccessibleDialog>
  );
}
