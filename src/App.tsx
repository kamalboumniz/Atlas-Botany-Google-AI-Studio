import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  Heart,
  Volume2,
  Square,
  ShoppingBag,
  ChevronDown,
  Globe,
  Loader2,
  ArrowRight,
  X,
  Check,
  Sparkles,
} from 'lucide-react';
import type {
  CartItem,
  Currency,
  CustomerCheckoutForm,
  Language,
  OilCategory,
  OilProduct,
  OrderRecord,
} from './types';
import { OILS, getStartingPriceEur } from './data/oils';
import { formatPrice, LANGUAGES, TRANSLATIONS } from './data/translations';
import { MEDIA_ASSETS } from './data/assets';
import { buildAtlasBotanyJsonLd } from './utils/seoSchema';
import { ambientEngine } from './utils/ambientAudio';
import { AtlasEmblem, OilImageFrame } from './components/BotanicalVisual';
import { ProductDetailModal } from './components/ProductDetailModal';
import { CartDrawer } from './components/CartDrawer';
import { AtelierSection } from './components/AtelierSection';
import { AdvisorDrawer } from './components/AdvisorDrawer';
import { SchemaDirectoryModal } from './components/SchemaDirectoryModal';
import { WholesaleModal } from './components/WholesaleModal';

const STORAGE_CART = 'atlasbotany_cart_v1';
const STORAGE_SAVED = 'atlasbotany_saved_v1';
const STORAGE_LANG = 'atlasbotany_lang_v1';
const STORAGE_CURRENCY = 'atlasbotany_currency_v1';

function detectInitialLanguage(): Language {
  if (typeof window === 'undefined') return 'en';
  const params = new URLSearchParams(window.location.search);
  const qLang = params.get('lang') as Language | null;
  if (qLang && qLang in TRANSLATIONS) return qLang;
  const saved = localStorage.getItem(STORAGE_LANG) as Language | null;
  if (saved && saved in TRANSLATIONS) return saved;
  return 'en';
}

export default function App() {
  const [lang, setLang] = useState<Language>(detectInitialLanguage);
  const [currency, setCurrency] = useState<Currency>(() => {
    if (typeof window === 'undefined') return 'EUR';
    const saved = localStorage.getItem(STORAGE_CURRENCY) as Currency | null;
    return saved && (saved === 'EUR' || saved === 'USD' || saved === 'MAD') ? saved : 'EUR';
  });
  const [bannerVisible, setBannerVisible] = useState(true);

  const [category, setCategory] = useState<OilCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState(() => {
    if (typeof window === 'undefined') return '';
    return new URLSearchParams(window.location.search).get('q') || '';
  });
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc' | 'name'>('featured');

  const [selectedOil, setSelectedOil] = useState<OilProduct | null>(() => {
    if (typeof window === 'undefined') return null;
    const slug = new URLSearchParams(window.location.search).get('oil');
    return slug ? OILS.find((o) => o.slug === slug) || null : null;
  });

  const [cart, setCart] = useState<CartItem[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      return JSON.parse(localStorage.getItem(STORAGE_CART) || '[]');
    } catch {
      return [];
    }
  });
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      return JSON.parse(localStorage.getItem(STORAGE_SAVED) || '[]');
    } catch {
      return [];
    }
  });

  const [bagOpen, setBagOpen] = useState(false);
  const [advisorOpen, setAdvisorOpen] = useState(false);
  const [schemaModalOpen, setSchemaModalOpen] = useState(false);
  const [wholesaleOpen, setWholesaleOpen] = useState(false);
  const [lastOrder, setLastOrder] = useState<OrderRecord | null>(null);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [addedToast, setAddedToast] = useState<string | null>(null);

  // Audio / Voice state
  const [ambientPlaying, setAmbientPlaying] = useState(false);
  const [activeVoiceId, setActiveVoiceId] = useState<string | null>(null);
  const [loadingVoiceId, setLoadingVoiceId] = useState<string | null>(null);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const t = TRANSLATIONS[lang];
  const langMeta = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];
  const bagCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  // Persist user selections
  useEffect(() => {
    localStorage.setItem(STORAGE_CART, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem(STORAGE_SAVED, JSON.stringify(savedIds));
  }, [savedIds]);

  useEffect(() => {
    localStorage.setItem(STORAGE_LANG, lang);
  }, [lang]);

  useEffect(() => {
    localStorage.setItem(STORAGE_CURRENCY, currency);
  }, [currency]);

  // Dynamic SEO, GEO, lang/dir, and Schema.org JSON-LD @graph synchronization
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = langMeta.dir;

    const title = selectedOil
      ? `${selectedOil.name[lang]} (${selectedOil.inci}) – AtlasBotany`
      : t.seoTitle;
    const description = selectedOil ? selectedOil.description[lang] : t.seoDescription;
    document.title = title;

    const setMeta = (selector: string, attr: string, value: string) => {
      const el = document.querySelector(selector);
      if (el) el.setAttribute(attr, value);
    };
    setMeta('meta[name="description"]', 'content', description);
    setMeta('meta[property="og:title"]', 'content', title);
    setMeta('meta[property="og:description"]', 'content', description);
    setMeta('meta[name="twitter:title"]', 'content', title);
    setMeta('meta[name="twitter:description"]', 'content', description);

    const origin = window.location.origin;
    const jsonLd = buildAtlasBotanyJsonLd(lang, origin, selectedOil);
    let scriptEl = document.getElementById('atlasbotany-jsonld') as HTMLScriptElement | null;
    if (!scriptEl) {
      scriptEl = document.createElement('script');
      scriptEl.id = 'atlasbotany-jsonld';
      scriptEl.type = 'application/ld+json';
      document.head.appendChild(scriptEl);
    }
    scriptEl.textContent = JSON.stringify(jsonLd);
  }, [lang, langMeta.dir, selectedOil, t.seoTitle, t.seoDescription]);

  // Stop audio on unmount
  useEffect(() => {
    return () => {
      ambientEngine.stop();
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const stopVoice = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
      audioRef.current = null;
    }
    setActiveVoiceId(null);
    setLoadingVoiceId(null);
  };

  const playVoice = async (text: string, id: string) => {
    stopVoice();
    setVoiceError(null);
    setLoadingVoiceId(id);

    try {
      const res = await fetch('/api/media/voice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: text.slice(0, 900),
          language: langMeta.bcp47,
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || `Voice synthesis failed (HTTP ${res.status})`);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = () => {
        URL.revokeObjectURL(url);
        setActiveVoiceId(null);
      };
      audio.onerror = () => {
        URL.revokeObjectURL(url);
        setActiveVoiceId(null);
      };
      setLoadingVoiceId(null);
      setActiveVoiceId(id);
      await audio.play();
    } catch (err) {
      setLoadingVoiceId(null);
      setActiveVoiceId(null);
      setVoiceError(err instanceof Error ? err.message : 'Unable to generate spoken audio.');
      window.setTimeout(() => setVoiceError(null), 5000);
    }
  };

  const toggleAmbient = () => {
    if (ambientPlaying) {
      ambientEngine.stop();
      setAmbientPlaying(false);
    } else {
      ambientEngine.start();
      setAmbientPlaying(true);
    }
  };

  const handleAddToBag = (
    oil: OilProduct,
    size: string,
    priceEur: number,
    openDrawer = false
  ) => {
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.oilId === oil.id && i.size === size);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], quantity: next[idx].quantity + 1 };
        return next;
      }
      return [...prev, { oilId: oil.id, size, quantity: 1, priceEur }];
    });
    if (openDrawer) {
      setSelectedOil(null);
      setBagOpen(true);
    } else {
      setAddedToast(oil.name[lang]);
      window.setTimeout(() => setAddedToast(null), 2200);
    }
  };

  const handleUpdateQty = (oilId: string, size: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.oilId === oilId && item.size === size
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (oilId: string, size: string) => {
    setCart((prev) => prev.filter((item) => !(item.oilId === oilId && item.size === size)));
  };

  const handlePlaceOrder = (customer: CustomerCheckoutForm): OrderRecord => {
    const subtotalEur = cart.reduce((sum, item) => sum + item.priceEur * item.quantity, 0);
    const shippingEur = subtotalEur >= 120 ? 0 : 9.5;
    const record: OrderRecord = {
      orderNumber: `AB-${Math.floor(1000 + Math.random() * 9000)}`,
      dateIso: new Date().toISOString(),
      items: [...cart],
      subtotalEur,
      shippingEur,
      totalEur: subtotalEur + shippingEur,
      currency,
      customer,
    };
    setLastOrder(record);
    setCart([]);
    return record;
  };

  const toggleSave = (oilId: string) => {
    setSavedIds((prev) =>
      prev.includes(oilId) ? prev.filter((id) => id !== oilId) : [...prev, oilId]
    );
  };

  const filteredOils = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = OILS.filter((oil) => {
      if (category !== 'all' && oil.category !== category) return false;
      if (!q) return true;
      const haystack = [
        oil.name[lang],
        oil.name.en,
        oil.inci,
        oil.region,
        oil.subtitle[lang],
        oil.description[lang],
        ...oil.keywords,
        ...oil.keyCompounds,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });

    if (sortBy === 'price-asc') {
      list = [...list].sort((a, b) => getStartingPriceEur(a) - getStartingPriceEur(b));
    } else if (sortBy === 'price-desc') {
      list = [...list].sort((a, b) => getStartingPriceEur(b) - getStartingPriceEur(a));
    } else if (sortBy === 'name') {
      list = [...list].sort((a, b) => a.name[lang].localeCompare(b.name[lang], lang));
    } else {
      list = [...list].sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
    }
    return list;
  }, [category, searchQuery, sortBy, lang]);

  const heroVoiceId = `hero-story-${lang}`;
  const isHeroSpeaking = activeVoiceId === heroVoiceId;
  const isHeroLoading = loadingVoiceId === heroVoiceId;

  return (
    <div className="min-h-screen bg-[#FAF9F7] text-[#181816] flex flex-col">
      {/* Slim Dismissible Announcement & Language Strip (<= 38px) */}
      {bannerVisible && (
        <div className="bg-[#181816] text-[#EDE9DF] text-[11px] h-9 px-4 lg:px-10 flex items-center justify-between gap-4 border-b border-[#2C2B27]">
          <p className="truncate hidden sm:block tracking-wide">{t.bannerShipping}</p>
          <div className="flex items-center gap-3 ms-auto shrink-0">
            <div className="flex items-center gap-2" role="group" aria-label="Language selector">
              {LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => setLang(l.code)}
                  className={`px-1 py-0.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    lang === l.code
                      ? 'text-[#E3C987] font-semibold underline underline-offset-4'
                      : 'text-[#CFCAC0] hover:text-[#FAF9F7]'
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
            <span className="text-[#5C5952]" aria-hidden="true">|</span>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as Currency)}
              aria-label="Currency selector"
              className="bg-transparent text-[#EDE9DF] text-[11px] focus:outline-none cursor-pointer"
            >
              <option value="EUR" className="text-[#181816]">EUR</option>
              <option value="USD" className="text-[#181816]">USD</option>
              <option value="MAD" className="text-[#181816]">MAD</option>
            </select>
            <button
              type="button"
              onClick={() => setBannerVisible(false)}
              aria-label="Dismiss banner"
              className="text-[#A8A39A] hover:text-[#FAF9F7] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-[#FAF9F7]/95 backdrop-blur-sm border-b border-[#E4E0D8]">
        <div className="max-w-7xl mx-auto h-16 px-6 lg:px-10 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <a
            href="#top"
            className="font-display text-2xl font-semibold tracking-tight text-[#181816] whitespace-nowrap shrink-0"
          >
            AtlasBotany
          </a>

          {/* Zone 2: 5 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-[13px] font-medium text-[#4B4842]">
            <a
              href="#collection"
              className="hover:text-[#181816] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.nav.collection}
            </a>
            <a
              href="#cooperative"
              className="hover:text-[#181816] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.nav.cooperative}
            </a>
            <a
              href="#atelier"
              className="hover:text-[#181816] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.nav.atelier}
            </a>
            <button
              type="button"
              onClick={() => setAdvisorOpen(true)}
              className="hover:text-[#181816] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.nav.advisor}
            </button>
            <a
              href="#faq"
              className="hover:text-[#181816] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              {t.nav.faq}
            </a>
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setBagOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-[#181816] text-[#FAF9F7] hover:bg-[#4F533A] transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>
                {t.nav.bag} ({bagCount})
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main id="top" className="flex-1">
        {/* 1. Asymmetric Editorial Storefront Hero */}
        <section className="max-w-7xl mx-auto px-6 lg:px-10 pt-8 pb-12 lg:pt-12 lg:pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-5 flex flex-col justify-between py-2 lg:py-6">
              <div className="space-y-6">
                <div className="flex items-center gap-3 text-[#6E5933]">
                  <AtlasEmblem className="w-7 h-5 shrink-0" />
                  <span className="text-xs tracking-wide text-[#5C5952]">{t.hero.kicker}</span>
                </div>

                <h1 className="font-display text-[clamp(2.4rem,4.4vw,3.9rem)] font-semibold text-[#181816] leading-[1.06] tracking-tight balance-text">
                  {t.hero.title}
                </h1>

                <p className="text-base text-[#4B4842] leading-relaxed max-w-lg">
                  {t.hero.subtitle}
                </p>

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <a
                    href="#collection"
                    className="inline-flex items-center gap-2 px-7 py-3.5 text-xs font-semibold tracking-wide bg-[#4F533A] text-[#FAF9F7] hover:bg-[#3E422D] transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>{t.hero.primaryCta}</span>
                    <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
                  </a>
                  <button
                    type="button"
                    onClick={() =>
                      isHeroSpeaking
                        ? stopVoice()
                        : playVoice(`${t.hero.title} ${t.hero.subtitle}`, heroVoiceId)
                    }
                    disabled={isHeroLoading}
                    className="inline-flex items-center gap-2 px-5 py-3.5 text-xs font-medium border border-[#D8D3C8] text-[#181816] hover:border-[#181816] transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 cursor-pointer"
                  >
                    {isHeroLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : isHeroSpeaking ? (
                      <Square className="w-3.5 h-3.5" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5" />
                    )}
                    <span>{isHeroSpeaking ? t.hero.stopAudio : t.hero.listenStory}</span>
                  </button>
                </div>
              </div>

              {/* Quiet Language & Advisor Shortcut when top banner is dismissed */}
              {!bannerVisible && (
                <div className="flex flex-wrap items-center gap-3 pt-8 text-xs text-[#5C5952]">
                  <Globe className="w-3.5 h-3.5" />
                  {LANGUAGES.map((l) => (
                    <button
                      key={l.code}
                      type="button"
                      onClick={() => setLang(l.code)}
                      className={`cursor-pointer ${
                        lang === l.code ? 'font-semibold text-[#181816] underline' : 'hover:text-[#181816]'
                      }`}
                    >
                      {l.native}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-7 relative min-h-[340px] lg:min-h-[520px] bg-[#EAE6DD] overflow-hidden">
              <img
                src={MEDIA_ASSETS.hero}
                alt="AtlasBotany transparent glass bottles labeled Prickly Pear Seed Oil, Argan Oil, and Rose Oil overlooking the snow-capped High Atlas mountains and kasbah"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover lg:h-full"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent"
              />
              <div className="absolute bottom-5 start-5 end-5 flex items-center justify-between text-[#FAF9F7] text-xs">
                <span className="font-mono tracking-wide">30.4703° N · 8.8770° W</span>
                <span>Taroudant · Arganeraie Biosphere</span>
              </div>
            </div>
          </div>

          {/* 4-Column Provenance Strip below Hero */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 pt-10 mt-10 border-t border-[#E4E0D8]">
            {[
              { label: t.stats.oilsLabel, value: t.stats.oilsValue },
              { label: t.stats.artisansLabel, value: t.stats.artisansValue },
              { label: t.stats.certLabel, value: t.stats.certValue },
              { label: t.stats.exportLabel, value: t.stats.exportValue },
            ].map((stat) => (
              <div key={stat.label}>
                <div className="text-xs text-[#5C5952] mb-1">{stat.label}</div>
                <div className="font-display text-xl md:text-2xl font-semibold text-[#181816] tabular-nums">
                  {stat.value}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 2. Complete 24-Oil Organic Collection */}
        <section id="collection" className="py-16 md:py-24 border-t border-[#E4E0D8]">
          <div className="max-w-7xl mx-auto px-6 lg:px-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8">
              <div className="max-w-2xl">
                <p className="text-xs text-[#5C5952] mb-2">{t.catalog.kicker}</p>
                <h2 className="font-display text-3xl md:text-5xl font-semibold text-[#181816] leading-tight balance-text">
                  {t.catalog.heading}
                </h2>
                <p className="text-sm md:text-base text-[#4B4842] mt-3 leading-relaxed">
                  {t.catalog.subheading}
                </p>
              </div>
              <div className="flex items-center gap-4 shrink-0">
                <span className="font-mono text-xs tabular-nums text-[#5C5952]">
                  {t.catalog.showingCount.replace('{n}', String(filteredOils.length))}
                </span>
                <button
                  type="button"
                  onClick={() => setAdvisorOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium border border-[#82673C] text-[#6E5933] hover:bg-[#82673C] hover:text-[#FAF9F7] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>{t.nav.advisor}</span>
                </button>
              </div>
            </div>

            {/* Interactive Filter Toolbar */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 py-5 border-y border-[#E4E0D8] mb-10">
              <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F2F0EC]">
                {(['all', 'facial', 'hair', 'culinary', 'essential'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      category === cat
                        ? 'bg-[#FAF9F7] text-[#181816] shadow-xs'
                        : 'text-[#5C5952] hover:text-[#181816]'
                    }`}
                  >
                    {t.catalog.categories[cat]}
                  </button>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#5C5952] absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t.catalog.searchPlaceholder}
                    className="w-full sm:w-64 ps-9 pe-4 py-2 text-xs bg-[#FFFFFF] border border-[#D8D3C8] text-[#181816] focus:outline-none focus:border-[#181816]"
                  />
                </div>
                <select
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(e.target.value as 'featured' | 'price-asc' | 'price-desc' | 'name')
                  }
                  aria-label={t.catalog.sortLabel}
                  className="px-3.5 py-2 text-xs bg-[#FFFFFF] border border-[#D8D3C8] text-[#181816] focus:outline-none focus:border-[#181816] cursor-pointer"
                >
                  <option value="featured">{t.catalog.sortFeatured}</option>
                  <option value="price-asc">{t.catalog.sortPriceAsc}</option>
                  <option value="price-desc">{t.catalog.sortPriceDesc}</option>
                  <option value="name">{t.catalog.sortName}</option>
                </select>
              </div>
            </div>

            {/* 3-Column Uniform Product Grid */}
            {filteredOils.length === 0 ? (
              <div className="py-20 text-center space-y-4">
                <p className="font-display text-2xl text-[#181816]">{t.catalog.noResults}</p>
                <button
                  type="button"
                  onClick={() => {
                    setCategory('all');
                    setSearchQuery('');
                  }}
                  className="px-5 py-2.5 text-xs font-semibold border border-[#181816] text-[#181816] hover:bg-[#181816] hover:text-[#FAF9F7] transition-colors cursor-pointer"
                >
                  {t.catalog.clearFilters}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-12">
                {filteredOils.map((oil) => {
                  const firstVariant = oil.variants[0];
                  const isSaved = savedIds.includes(oil.id);
                  const cardVoiceId = `card-${oil.id}-${lang}`;
                  const isSpeaking = activeVoiceId === cardVoiceId;
                  const isVoiceLoading = loadingVoiceId === cardVoiceId;

                  return (
                    <article
                      key={oil.id}
                      itemScope
                      itemType="https://schema.org/Product"
                      className="group flex flex-col bg-[#FAF9F7] transition-transform duration-200 hover:-translate-y-0.5"
                    >
                      <meta itemProp="sku" content={`AB-${oil.number}-${oil.id.toUpperCase()}`} />
                      <meta itemProp="brand" content="AtlasBotany" />

                      <button
                        type="button"
                        onClick={() => setSelectedOil(oil)}
                        className="block text-start focus-visible:outline-2 focus-visible:outline-[#4F533A] cursor-pointer"
                      >
                        <OilImageFrame
                          oil={oil}
                          lang={lang}
                          alt={`${oil.name[lang]} (${oil.inci})`}
                          aspectClass="aspect-[4/3]"
                        />
                      </button>

                      <div className="pt-4 flex-1 flex flex-col justify-between gap-4 border-b border-[#E4E0D8] pb-5">
                        <div>
                          <div className="flex items-center justify-between gap-2 text-[11px] text-[#5C5952] mb-1.5">
                            <span className="truncate">
                              {t.catalog.categories[oil.category]} · {oil.certifications[0]}
                            </span>
                            <button
                              type="button"
                              onClick={() => toggleSave(oil.id)}
                              aria-label={isSaved ? t.catalog.saved : t.catalog.save}
                              className={`p-1 transition-colors shrink-0 cursor-pointer ${
                                isSaved ? 'text-[#82673C]' : 'text-[#8C887E] hover:text-[#181816]'
                              }`}
                            >
                              <Heart className="w-3.5 h-3.5" fill={isSaved ? 'currentColor' : 'none'} />
                            </button>
                          </div>

                          <h3
                            itemProp="name"
                            onClick={() => setSelectedOil(oil)}
                            className="font-display text-2xl font-semibold text-[#181816] leading-snug group-hover:text-[#4F533A] transition-colors cursor-pointer"
                          >
                            {oil.name[lang]}
                          </h3>
                          <p className="font-mono text-[11px] italic text-[#5C5952] mt-0.5 truncate">
                            {oil.inci}
                          </p>
                          <p
                            itemProp="description"
                            className="text-xs text-[#4B4842] leading-relaxed mt-2.5 line-clamp-2"
                          >
                            {oil.description[lang]}
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-3 pt-2">
                          <div
                            itemProp="offers"
                            itemScope
                            itemType="https://schema.org/Offer"
                            className="tabular-nums"
                          >
                            <meta itemProp="priceCurrency" content="EUR" />
                            <meta itemProp="price" content={String(firstVariant.priceEur)} />
                            <span className="text-[11px] text-[#5C5952] me-1">{firstVariant.size} ·</span>
                            <span className="font-mono text-sm font-medium text-[#181816]">
                              {formatPrice(firstVariant.priceEur, currency)}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              disabled={isVoiceLoading}
                              aria-label={t.catalog.listen}
                              onClick={() =>
                                isSpeaking
                                  ? stopVoice()
                                  : playVoice(`${oil.name[lang]}. ${oil.description[lang]}`, cardVoiceId)
                              }
                              className="w-8 h-8 flex items-center justify-center border border-[#D8D3C8] text-[#181816] hover:border-[#181816] transition-colors disabled:opacity-50 cursor-pointer"
                            >
                              {isVoiceLoading ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : isSpeaking ? (
                                <Square className="w-3 h-3" />
                              ) : (
                                <Volume2 className="w-3.5 h-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleAddToBag(oil, firstVariant.size, firstVariant.priceEur, false)
                              }
                              className="px-3.5 py-2 text-[11px] font-semibold bg-[#181816] text-[#FAF9F7] hover:bg-[#4F533A] transition-colors whitespace-nowrap cursor-pointer"
                            >
                              {t.catalog.quickAdd}
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* 3. Cooperative Provenance & Story */}
        <section id="cooperative" className="py-20 md:py-28 border-t border-[#E4E0D8]">
          <div className="max-w-7xl mx-auto px-6 lg:px-10 space-y-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
              <div className="lg:col-span-7 overflow-hidden bg-[#EAE6DD] min-h-[320px]">
                <img
                  src={MEDIA_ASSETS.cooperative}
                  alt="Moroccan Amazigh women artisans of Cooperative AtlasBotany sorting golden argan kernels inside a sunlit Taroudant courtyard"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="lg:col-span-5 flex flex-col justify-between py-2 space-y-8">
                <div>
                  <p className="text-xs text-[#5C5952] mb-2">{t.cooperative.kicker}</p>
                  <h2 className="font-display text-3xl md:text-4xl font-semibold text-[#181816] leading-tight balance-text">
                    {t.cooperative.heading}
                  </h2>
                  <p className="text-sm text-[#4B4842] leading-relaxed mt-5">
                    {t.cooperative.body}
                  </p>
                </div>

                <blockquote className="pt-6 border-t border-[#E4E0D8]">
                  <p className="font-display text-xl md:text-2xl italic text-[#181816] leading-snug">
                    “{t.cooperative.quote}”
                  </p>
                  <footer className="text-xs text-[#5C5952] mt-3">
                    {t.cooperative.quoteAuthor}
                  </footer>
                </blockquote>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-10 pt-10 border-t border-[#E4E0D8]">
              {t.cooperative.pillars.map((pillar) => (
                <div key={pillar.number} className="space-y-2.5">
                  <span className="font-mono text-xs text-[#82673C]">{pillar.number}</span>
                  <h3 className="font-display text-2xl font-semibold text-[#181816]">
                    {pillar.title}
                  </h3>
                  <p className="text-sm text-[#4B4842] leading-relaxed">{pillar.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4. Sensory & AI Media Atelier */}
        <AtelierSection
          lang={lang}
          ambientPlaying={ambientPlaying}
          onToggleAmbient={toggleAmbient}
          onPlayVoice={playVoice}
          activeVoiceId={activeVoiceId}
          loadingVoiceId={loadingVoiceId}
          onStopVoice={stopVoice}
        />

        {/* 5. GEO & Answer-Engine Optimized FAQ */}
        <section id="faq" className="py-20 md:py-28">
          <div className="max-w-4xl mx-auto px-6 lg:px-10">
            <div className="mb-12">
              <p className="text-xs text-[#5C5952] mb-2">{t.faq.kicker}</p>
              <h2 className="font-display text-3xl md:text-5xl font-semibold text-[#181816] leading-tight">
                {t.faq.heading}
              </h2>
              <p className="text-sm md:text-base text-[#4B4842] mt-3 leading-relaxed">
                {t.faq.subtitle}
              </p>
            </div>

            <div className="divide-y divide-[#E4E0D8] border-y border-[#E4E0D8]">
              {t.faq.items.map((item, idx) => {
                const isOpen = openFaqIdx === idx;
                return (
                  <div key={idx}>
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="w-full py-5 flex items-center justify-between gap-6 text-start cursor-pointer"
                    >
                      <span className="font-display text-xl md:text-2xl font-medium text-[#181816]">
                        {item.q}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-[#5C5952] shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="pb-6 pe-8 text-sm text-[#4B4842] leading-relaxed">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Luxury Footer with Full Language Switcher & AI/GEO Discovery Links */}
      <footer className="bg-[#181816] text-[#EDE9DF] pt-16 pb-10">
        <div className="max-w-7xl mx-auto px-6 lg:px-10">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-[#2E2D29]">
            <div className="lg:col-span-4 space-y-4">
              <div className="flex items-center gap-3 text-[#E3C987]">
                <AtlasEmblem className="w-7 h-5" />
                <span className="font-display text-2xl font-semibold text-[#FAF9F7]">
                  AtlasBotany
                </span>
              </div>
              <p className="text-xs text-[#CFCAC0] leading-relaxed max-w-sm">
                {t.footer.tagline}
              </p>
              <div className="flex flex-wrap gap-3 pt-2 text-[11px]">
                {LANGUAGES.map((l) => (
                  <button
                    key={l.code}
                    type="button"
                    onClick={() => setLang(l.code)}
                    className={`cursor-pointer ${
                      lang === l.code
                        ? 'text-[#E3C987] font-semibold underline underline-offset-4'
                        : 'text-[#A8A39A] hover:text-[#FAF9F7]'
                    }`}
                  >
                    {l.native}
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-2 space-y-3 text-xs">
              <div className="text-[#FAF9F7] font-semibold">{t.footer.colExplore}</div>
              <ul className="space-y-2 text-[#CFCAC0]">
                {(['facial', 'hair', 'culinary', 'essential'] as OilCategory[]).map((cat) => (
                  <li key={cat}>
                    <button
                      type="button"
                      onClick={() => {
                        setCategory(cat);
                        document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth' });
                      }}
                      className="hover:text-[#FAF9F7] cursor-pointer text-start"
                    >
                      {t.catalog.categories[cat]}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-3 space-y-3 text-xs">
              <div className="text-[#FAF9F7] font-semibold">{t.footer.colAiGeo}</div>
              <ul className="space-y-2 text-[#CFCAC0] font-mono text-[11px]">
                <li>
                  <a href="/llms.txt" target="_blank" rel="noreferrer" className="hover:text-[#E3C987]">
                    /llms.txt
                  </a>
                </li>
                <li>
                  <a href="/llms-full.txt" target="_blank" rel="noreferrer" className="hover:text-[#E3C987]">
                    /llms-full.txt
                  </a>
                </li>
                <li>
                  <a href="/api/catalog.json" target="_blank" rel="noreferrer" className="hover:text-[#E3C987]">
                    /api/catalog.json
                  </a>
                </li>
                <li>
                  <a href="/api/schema.json" target="_blank" rel="noreferrer" className="hover:text-[#E3C987]">
                    /api/schema.json
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setSchemaModalOpen(true)}
                    className="hover:text-[#E3C987] underline underline-offset-4 cursor-pointer"
                  >
                    Schema.org & AI Index
                  </button>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-3 space-y-3 text-xs">
              <div className="text-[#FAF9F7] font-semibold">{t.footer.colContact}</div>
              <p className="text-[#CFCAC0] leading-relaxed">
                Route de Tiout, Km 4<br />
                Taroudant 83000, Souss-Massa, Morocco
              </p>
              <p className="font-mono text-[11px] text-[#E3C987]">contact@atlasbotany.com</p>
              <button
                type="button"
                onClick={() => setWholesaleOpen(true)}
                className="inline-block mt-2 px-4 py-2 text-[11px] font-medium border border-[#5C5952] text-[#FAF9F7] hover:border-[#E3C987] hover:text-[#E3C987] transition-colors cursor-pointer"
              >
                {t.footer.wholesaleLink}
              </button>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[11px] text-[#A8A39A]">
            <p>{t.footer.rights}</p>
            <p>{t.footer.location}</p>
          </div>
        </div>
      </footer>

      {/* Subtle Feedback Toasts */}
      {addedToast && (
        <div className="fixed bottom-6 start-6 z-50 flex items-center gap-2.5 px-5 py-3 bg-[#181816] text-[#FAF9F7] text-xs shadow-xl">
          <Check className="w-3.5 h-3.5 text-[#E3C987]" />
          <span>
            {t.catalog.added}: {addedToast}
          </span>
        </div>
      )}
      {voiceError && (
        <div className="fixed bottom-6 end-6 z-50 max-w-sm px-4 py-3 bg-[#8C313E] text-[#FAF9F7] text-xs shadow-xl">
          {voiceError}
        </div>
      )}

      {/* Interactive Modals & Drawers */}
      <ProductDetailModal
        oil={selectedOil}
        lang={lang}
        currency={currency}
        isSaved={selectedOil ? savedIds.includes(selectedOil.id) : false}
        onToggleSave={toggleSave}
        onClose={() => setSelectedOil(null)}
        onAddToBag={handleAddToBag}
        onPlayVoice={playVoice}
        activeVoiceId={activeVoiceId}
        loadingVoiceId={loadingVoiceId}
        onStopVoice={stopVoice}
      />

      <CartDrawer
        open={bagOpen}
        onClose={() => setBagOpen(false)}
        items={cart}
        lang={lang}
        currency={currency}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onPlaceOrder={handlePlaceOrder}
        lastOrder={lastOrder}
        onClearLastOrder={() => setLastOrder(null)}
      />

      <AdvisorDrawer
        open={advisorOpen}
        onClose={() => setAdvisorOpen(false)}
        lang={lang}
      />

      <SchemaDirectoryModal
        open={schemaModalOpen}
        onClose={() => setSchemaModalOpen(false)}
        lang={lang}
      />

      <WholesaleModal
        open={wholesaleOpen}
        onClose={() => setWholesaleOpen(false)}
        lang={lang}
      />
    </div>
  );
}
