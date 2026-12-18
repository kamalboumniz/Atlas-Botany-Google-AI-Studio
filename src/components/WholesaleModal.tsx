import React, { useState } from 'react';
import { X, Check } from 'lucide-react';
import type { Language } from '../types';
import { TRANSLATIONS } from '../data/translations';

interface WholesaleModalProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
}

export function WholesaleModal({ open, onClose, lang }: WholesaleModalProps) {
  const t = TRANSLATIONS[lang];
  const [submitted, setSubmitted] = useState(false);
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [volume, setVolume] = useState('25L – 100L');
  const [oils, setOils] = useState('Argan Oil, Prickly Pear Seed Oil, Rosemary Essential Oil');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!company.trim() || !email.trim()) return;
    try {
      const existing = JSON.parse(localStorage.getItem('atlasbotany_wholesale_inquiries') || '[]');
      existing.push({ company, email, volume, oils, date: new Date().toISOString() });
      localStorage.setItem('atlasbotany_wholesale_inquiries', JSON.stringify(existing));
    } catch {
      // ignore storage errors
    }
    setSubmitted(true);
  };

  const closeAndReset = () => {
    setSubmitted(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#181816]/55 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label={t.wholesale.title}
      onClick={closeAndReset}
    >
      <div
        className="w-full max-w-lg bg-[#FAF9F7] text-[#181816] border border-[#E4E0D8] p-8 shadow-2xl relative"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={closeAndReset}
          aria-label="Close wholesale modal"
          className="absolute top-5 end-5 w-9 h-9 flex items-center justify-center border border-[#E4E0D8] hover:bg-[#181816] hover:text-[#FAF9F7] transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {submitted ? (
          <div className="py-6 space-y-5">
            <div className="w-11 h-11 flex items-center justify-center bg-[#4F533A] text-[#FAF9F7]">
              <Check className="w-5 h-5" />
            </div>
            <h2 className="font-display text-3xl font-semibold">{t.wholesale.successTitle}</h2>
            <p className="text-sm text-[#4B4842] leading-relaxed">{t.wholesale.successBody}</p>
            <button
              type="button"
              onClick={closeAndReset}
              className="px-6 py-3 text-xs font-semibold bg-[#181816] text-[#FAF9F7] hover:bg-[#33322E] cursor-pointer"
            >
              OK
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div className="pe-8 mb-4">
              <h2 className="font-display text-3xl font-semibold text-[#181816]">
                {t.wholesale.title}
              </h2>
              <p className="text-xs text-[#5C5952] mt-2 leading-relaxed">{t.wholesale.subtitle}</p>
            </div>
            <div>
              <label className="block text-[#5C5952] mb-1">{t.wholesale.company} *</label>
              <input
                required
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#FFFFFF] border border-[#D8D3C8] focus:outline-none focus:border-[#181816]"
              />
            </div>
            <div>
              <label className="block text-[#5C5952] mb-1">{t.wholesale.email} *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#FFFFFF] border border-[#D8D3C8] focus:outline-none focus:border-[#181816]"
              />
            </div>
            <div>
              <label className="block text-[#5C5952] mb-1">{t.wholesale.volume}</label>
              <select
                value={volume}
                onChange={(e) => setVolume(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#FFFFFF] border border-[#D8D3C8] focus:outline-none focus:border-[#181816]"
              >
                <option value="5L – 25L">5L – 25L</option>
                <option value="25L – 100L">25L – 100L</option>
                <option value="100L – 500L">100L – 500L</option>
                <option value="500L+ / Full Pallet">500L+ / Full Pallet</option>
              </select>
            </div>
            <div>
              <label className="block text-[#5C5952] mb-1">{t.wholesale.oils}</label>
              <textarea
                rows={2}
                value={oils}
                onChange={(e) => setOils(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#FFFFFF] border border-[#D8D3C8] focus:outline-none focus:border-[#181816]"
              />
            </div>
            <button
              type="submit"
              className="w-full py-3.5 text-xs font-semibold bg-[#4F533A] text-[#FAF9F7] hover:bg-[#3E422D] transition-colors cursor-pointer"
            >
              {t.wholesale.submit}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
