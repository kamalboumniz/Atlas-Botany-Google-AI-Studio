import React, { useState } from 'react';
import { ArrowRight, Check, Loader2 } from 'lucide-react';
import type { Language } from '../types.ts';
import { trackEvent } from '../utils/analytics.ts';

interface HarvestNewsletterBandProps {
  lang: Language;
}

interface NewsletterCopy {
  kicker: string;
  heading: string;
  body: string;
  placeholder: string;
  cta: string;
  privacy: string;
  invalidEmail: string;
  successNote: string;
  errorFallback: string;
}

const COPY: Record<Language, NewsletterCopy> = {
  en: {
    kicker: 'Harvest Dispatch',
    heading: 'Seasonal Moroccan Harvests & Botanical Guide',
    body: 'Receive occasional notes when new Kelâat M’Gouna rose distillations, fresh Souss-Massa oil pressings, and seasonal restocks arrive—plus our concise Moroccan ritual guide.',
    placeholder: 'your@email.com',
    cta: 'Join Harvest List',
    privacy: 'No spam, no automated popups. Unsubscribe anytime.',
    invalidEmail: 'Please enter a valid email address.',
    successNote: 'You are on the Seasonal Moroccan Harvests list.',
    errorFallback: 'Could not save right now. Please email contact@atlasbotany.com.',
  },
  fr: {
    kicker: 'Carnet des Récoltes',
    heading: 'Récoltes Saisonnières du Maroc & Guide Botanique',
    body: 'Recevez nos notes occasionnelles lors des distillations de rose à Kelâat M’Gouna, pressions fraîches du Souss-Massa et réassorts—avec notre guide des rituels marocains.',
    placeholder: 'votre@email.com',
    cta: 'S’inscrire',
    privacy: 'Sans spam ni fenêtre intrusive. Désinscription en un clic.',
    invalidEmail: 'Veuillez saisir une adresse e-mail valide.',
    successNote: 'Votre inscription aux récoltes saisonnières est enregistrée.',
    errorFallback: 'Enregistrement indisponible pour le moment. Écrivez à contact@atlasbotany.com.',
  },
  de: {
    kicker: 'Ernte-Notizen',
    heading: 'Saisonale Marokko-Ernten & Botanik-Leitfaden',
    body: 'Erhalten Sie gelegentliche Hinweise zu neuen Rosen-Destillationen aus Kelâat M’Gouna, frischen Pressungen aus Souss-Massa und Nachlieferungen.',
    placeholder: 'ihre@email.de',
    cta: 'Anmelden',
    privacy: 'Kein Spam. Abmeldung jederzeit möglich.',
    invalidEmail: 'Bitte geben Sie eine gültige E-Mail-Adresse ein.',
    successNote: 'Sie sind auf unserer saisonalen Ernteliste eingetragen.',
    errorFallback: 'Derzeit nicht möglich. Bitte schreiben Sie an contact@atlasbotany.com.',
  },
  es: {
    kicker: 'Cosechas de Temporada',
    heading: 'Cosechas Marroquíes y Guía Botánica',
    body: 'Recibe avisos puntuales con nuevas destilaciones de rosa de Kelâat M’Gouna, prensados frescos de Souss-Massa y reposiciones de lote.',
    placeholder: 'tu@email.com',
    cta: 'Suscribirme',
    privacy: 'Sin spam. Puedes darte de baja en cualquier momento.',
    invalidEmail: 'Introduce una dirección de correo válida.',
    successNote: 'Tu correo quedó registrado para las cosechas de temporada.',
    errorFallback: 'No se pudo enviar ahora. Escribe a contact@atlasbotany.com.',
  },
  zh: {
    kicker: '摩洛哥采收通讯',
    heading: '摩洛哥季节采收与植物护理指南',
    body: '当卡拉特姆古纳大马士革玫瑰新季蒸馏、苏斯-马萨鲜榨植物油及补货批次到货时第一时间通知您，并附摩洛哥护肤仪式指南。',
    placeholder: 'your@email.com',
    cta: '订阅采收通知',
    privacy: '无垃圾邮件，随时可退订。',
    invalidEmail: '请输入有效的电子邮箱地址。',
    successNote: '已为您登记季节采收与植物指南通讯。',
    errorFallback: '当前无法提交，请直接发送邮件至 contact@atlasbotany.com。',
  },
  ar: {
    kicker: 'نشرة المواسم المغربية',
    heading: 'مواسم الحصاد المغربي والدليل النباتي',
    body: 'تلقَّ إشعارات هادئة عند وصول تقطير ورد قلعة مكونة الجديد، وعصرات سوس ماسة الطازجة، وإعادة توفر الدفعات—مع دليل الطقوس المغربية.',
    placeholder: 'your@email.com',
    cta: 'اشترك الآن',
    privacy: 'دون رسائل مزعجة، ويمكن إلغاء الاشتراك في أي وقت.',
    invalidEmail: 'يرجى إدخال بريد إلكتروني صحيح.',
    successNote: 'تم تسجيلك في نشرة مواسم الحصاد المغربي.',
    errorFallback: 'تعذر الحفظ حالياً. يمكنك مراسلتنا على contact@atlasbotany.com.',
  },
};

export const HarvestNewsletterBand: React.FC<HarvestNewsletterBandProps> = ({ lang }) => {
  const copy = COPY[lang];
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleaned)) {
      setStatus('error');
      setMessage(copy.invalidEmail);
      trackEvent('lead_newsletter_error', { lang, reason: 'invalid_email', source: 'harvest_dispatch' });
      return;
    }
    setStatus('submitting');
    setMessage('');
    trackEvent('lead_newsletter_submit', { lang, source: 'harvest_dispatch' });
    try {
      const res = await fetch('/api/newsletter', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleaned, lang, source: 'harvest_dispatch' }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setStatus('success');
        setMessage(data.message || copy.successNote);
        setEmail('');
        trackEvent('lead_newsletter_success', { lang, source: 'harvest_dispatch', mode: String(data.mode || 'ok') });
      } else {
        setStatus('error');
        setMessage(data.error || copy.errorFallback);
        trackEvent('lead_newsletter_error', { lang, reason: `http_${res.status}`, source: 'harvest_dispatch' });
      }
    } catch {
      setStatus('error');
      setMessage(copy.errorFallback);
      trackEvent('lead_newsletter_error', { lang, reason: 'network_error', source: 'harvest_dispatch' });
    }
  };

  return (
    <section
      id="harvest-dispatch"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20"
    >
      <div className="bg-[#FDFCF9] border border-[#BAC6B0] shadow-[0_12px_32px_-20px_rgba(24,29,21,0.14)] p-6 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 space-y-2.5">
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#74562B] font-semibold">
            {copy.kicker}
          </p>
          <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#181D15] leading-tight">
            {copy.heading}
          </h2>
          <p className="text-sm text-[#485042] leading-relaxed max-w-2xl">
            {copy.body}
          </p>
        </div>

        <div className="lg:col-span-5">
          {status === 'success' ? (
            <div
              role="status"
              className="p-4 bg-[#EEF2EA] border border-[#BAC6B0] text-sm text-[#181D15] flex items-start gap-2.5"
            >
              <Check className="w-4 h-4 text-[#23301B] shrink-0 mt-0.5" />
              <span>{message}</span>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              noValidate
              data-analytics-form="harvest_newsletter"
              className="space-y-2.5"
            >
              <div className="flex flex-col sm:flex-row gap-2.5">
                <label htmlFor="harvest-email-input" className="sr-only">
                  {copy.heading}
                </label>
                <input
                  id="harvest-email-input"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (status === 'error') setStatus('idle');
                  }}
                  placeholder={copy.placeholder}
                  className="flex-1 min-w-0 px-3.5 py-3 bg-[#EEF2EA]/70 border border-[#BAC6B0] text-sm text-[#181D15] placeholder:text-[#6B7465] outline-none focus:bg-[#FDFCF9] focus:border-[#23301B] transition-colors"
                />
                <button
                  type="submit"
                  disabled={status === 'submitting'}
                  data-analytics-event="lead_newsletter_submit"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#23301B] hover:bg-[#151C12] disabled:opacity-60 text-[#FDFCF9] text-xs uppercase tracking-[0.14em] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  {status === 'submitting' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <>
                      <span>{copy.cta}</span>
                      <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                    </>
                  )}
                </button>
              </div>
              {status === 'error' && message && (
                <p role="alert" className="text-xs text-[#8F342A]">
                  {message}
                </p>
              )}
              <p className="text-[11px] text-[#5D6656]">{copy.privacy}</p>
            </form>
          )}
        </div>
      </div>
    </section>
  );
};
