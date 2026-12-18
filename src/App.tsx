import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Globe,
  Heart,
  Menu,
  MessageSquareText,
  Search,
  ShoppingBag,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { OILS, getStartingPriceEur } from './data/oils';
import { MEDIA_ASSETS, USER_ATTACHED_ASSETS } from './data/assets';
import { formatPrice, LANGUAGES, TRANSLATIONS } from './data/translations';
import { buildAtlasBotanyJsonLd } from './utils/seoSchema';
import { ambientEngine } from './utils/ambientAudio';
import { AtlasEmblem, OilImageFrame } from './components/BotanicalVisual';
import { ProductDetailModal } from './components/ProductDetailModal';
import { CartDrawer } from './components/CartDrawer';
import { SavedDrawer } from './components/SavedDrawer';
import { MobileMenuDrawer } from './components/MobileMenuDrawer';
import type { CartItem, Currency, Language, OilCategory, OilProduct, PolicyId } from './types';

// Lazy-load optional sections and dialogs to reduce initial JS payload
const AtelierSection = lazy(() =>
  import('./components/AtelierSection').then((m) => ({ default: m.AtelierSection }))
);
const AdvisorDrawer = lazy(() =>
  import('./components/AdvisorDrawer').then((m) => ({ default: m.AdvisorDrawer }))
);
const SchemaDirectoryModal = lazy(() =>
  import('./components/SchemaDirectoryModal').then((m) => ({ default: m.SchemaDirectoryModal }))
);
const WholesaleModal = lazy(() =>
  import('./components/WholesaleModal').then((m) => ({ default: m.WholesaleModal }))
);
const PolicyModal = lazy(() =>
  import('./components/PolicyModal').then((m) => ({ default: m.PolicyModal }))
);

function parseLangFromUrl(): Language {
  if (typeof window === 'undefined') return 'en';
  const raw = new URLSearchParams(window.location.search).get('lang');
  if (raw === 'fr' || raw === 'de' || raw === 'es' || raw === 'zh' || raw === 'ar') return raw;
  return 'en';
}

function parseOilFromUrl(): OilProduct | null {
  if (typeof window === 'undefined') return null;
  const slug = new URLSearchParams(window.location.search).get('oil');
  if (!slug) return null;
  return OILS.find((o) => o.slug === slug || o.id === slug) || null;
}

function parseQueryFromUrl(): string {
  if (typeof window === 'undefined') return '';
  return new URLSearchParams(window.location.search).get('q') || '';
}

function normalizeForSearch(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

const POLICY_IDS: PolicyId[] = ['contact', 'privacy', 'shipping', 'returns', 'terms'];

export default function App() {
  const [lang, setLang] = useState<Language>(parseLangFromUrl);
  const [currency, setCurrency] = useState<Currency>(() => {
    try {
      const saved = localStorage.getItem('atlasbotany_currency');
      if (saved === 'EUR' || saved === 'USD' || saved === 'MAD') return saved;
    } catch {
      // ignore storage errors
    }
    return 'EUR';
  });

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem('atlasbotany_cart');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('atlasbotany_saved');
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [bannerVisible, setBannerVisible] = useState(true);
  const [activeCategory, setActiveCategory] = useState<OilCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState(parseQueryFromUrl);
  const [sortBy, setSortBy] = useState<'featured' | 'priceAsc' | 'priceDesc' | 'name'>('featured');
  const [selectedOil, setSelectedOil] = useState<OilProduct | null>(parseOilFromUrl);

  const [bagOpen, setBagOpen] = useState(false);
  const [savedOpen, setSavedOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [advisorOpen, setAdvisorOpen] = useState(false);
  const [wholesaleOpen, setWholesaleOpen] = useState(false);
  const [schemaOpen, setSchemaOpen] = useState(false);
  const [activePolicy, setActivePolicy] = useState<PolicyId | null>(null);
  const [addedCardId, setAddedCardId] = useState<string | null>(null);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  // Audio state
  const [ambientPlaying, setAmbientPlaying] = useState(false);
  const [activeVoiceId, setActiveVoiceId] = useState<string | null>(null);
  const [loadingVoiceId, setLoadingVoiceId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const t = TRANSLATIONS[lang];
  const isRtl = lang === 'ar';

  // Helper to sync URL cleanly without reloading
  const syncUrl = useCallback(
    (next: { lang?: Language; oil?: OilProduct | null; q?: string }, replace = false) => {
      if (typeof window === 'undefined') return;
      const params = new URLSearchParams(window.location.search);
      const nextLang = next.lang !== undefined ? next.lang : lang;
      params.set('lang', nextLang);

      if (next.oil !== undefined) {
        if (next.oil) params.set('oil', next.oil.slug);
        else params.delete('oil');
      }

      if (next.q !== undefined) {
        if (next.q.trim()) params.set('q', next.q.trim());
        else params.delete('q');
      }

      const nextUrl = `${window.location.pathname}?${params.toString()}${window.location.hash}`;
      if (replace) window.history.replaceState({}, '', nextUrl);
      else window.history.pushState({}, '', nextUrl);
    },
    [lang]
  );

  // Popstate listener so Browser Back/Forward stays in sync with URL
  useEffect(() => {
    const onPopState = () => {
      setLang(parseLangFromUrl());
      setSelectedOil(parseOilFromUrl());
      setSearchQuery(parseQueryFromUrl());
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Persist cart, saved items, currency
  useEffect(() => {
    try {
      localStorage.setItem('atlasbotany_cart', JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem('atlasbotany_saved', JSON.stringify(savedIds));
    } catch {
      // ignore storage errors
    }
  }, [savedIds]);

  useEffect(() => {
    try {
      localStorage.setItem('atlasbotany_currency', currency);
    } catch {
      // ignore storage errors
    }
  }, [currency]);

  // Keep <html lang/dir>, <title>, and client JSON-LD synchronized
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
    document.title = selectedOil ? `${selectedOil.name[lang]} — AtlasBotany (Preview)` : t.seoTitle;
    const jsonScript = document.getElementById('atlasbotany-jsonld');
    if (jsonScript) {
      jsonScript.textContent = JSON.stringify(
        buildAtlasBotanyJsonLd(lang, window.location.origin, selectedOil)
      );
    }
  }, [lang, isRtl, selectedOil, t.seoTitle]);

  const handleChangeLang = (nextLang: Language) => {
    setLang(nextLang);
    syncUrl({ lang: nextLang }, false);
  };

  const handleOpenOil = (oil: OilProduct) => {
    setSelectedOil(oil);
    syncUrl({ oil }, false);
  };

  const handleCloseOil = () => {
    setSelectedOil(null);
    syncUrl({ oil: null }, false);
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    syncUrl({ q: value }, true);
  };

  const toggleSave = (oilId: string) => {
    setSavedIds((prev) =>
      prev.includes(oilId) ? prev.filter((id) => id !== oilId) : [...prev, oilId]
    );
  };

  const addToCart = (oil: OilProduct, size: string, priceEur: number, openBag = false) => {
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.oilId === oil.id && i.size === size);
      if (idx >= 0) {
        return prev.map((item, i) =>
          i === idx ? { ...item, quantity: Math.min(50, item.quantity + 1) } : item
        );
      }
      return [...prev, { oilId: oil.id, size, priceEur, quantity: 1 }];
    });
    setLiveAnnouncement(`${oil.name[lang]} (${size}) — ${t.catalog.added}`);
    if (openBag) {
      setSelectedOil(null);
      syncUrl({ oil: null }, true);
      setBagOpen(true);
    } else {
      setAddedCardId(oil.id);
      window.setTimeout(() => setAddedCardId(null), 1400);
    }
  };

  const updateCartQty = (oilId: string, size: string, delta: number) => {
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

  const removeCartItem = (oilId: string, size: string) => {
    setCart((prev) => prev.filter((item) => !(item.oilId === oilId && item.size === size)));
  };

  const stopVoice = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      if (audioRef.current.src.startsWith('blob:')) URL.revokeObjectURL(audioRef.current.src);
      audioRef.current = null;
    }
    setActiveVoiceId(null);
    setLoadingVoiceId(null);
  }, []);

  const playVoice = useCallback(
    async (text: string, id: string) => {
      if (activeVoiceId === id) {
        stopVoice();
        return;
      }
      stopVoice();
      setLoadingVoiceId(id);
      try {
        const bcp47 = LANGUAGES.find((l) => l.code === lang)?.bcp47 || 'en-US';
        const res = await fetch('/api/media/voice', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, language: bcp47 }),
        });
        if (!res.ok) throw new Error('Voice unavailable');
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        audioRef.current = audio;
        audio.onended = () => {
          setActiveVoiceId(null);
          URL.revokeObjectURL(url);
        };
        await audio.play();
        setActiveVoiceId(id);
      } catch {
        setActiveVoiceId(null);
      } finally {
        setLoadingVoiceId(null);
      }
    },
    [activeVoiceId, lang, stopVoice]
  );

  const handleToggleAmbient = () => {
    if (ambientEngine.isPlaying()) {
      ambientEngine.stop();
      setAmbientPlaying(false);
    } else {
      ambientEngine.start();
      setAmbientPlaying(true);
    }
  };

  const filteredOils = useMemo(() => {
    const needle = normalizeForSearch(searchQuery.trim());
    const list = OILS.filter((oil) => {
      if (activeCategory !== 'all' && oil.category !== activeCategory) return false;
      if (!needle) return true;
      const haystack = normalizeForSearch(
        [
          oil.name[lang],
          oil.name.en,
          oil.inci,
          oil.plantPart,
          oil.region,
          oil.subtitle[lang],
          oil.description[lang],
          t.formulationLabels[oil.formulationType],
          ...oil.keywords,
        ].join(' ')
      );
      return haystack.includes(needle);
    });

    const sorted = [...list];
    if (sortBy === 'priceAsc') sorted.sort((a, b) => getStartingPriceEur(a) - getStartingPriceEur(b));
    else if (sortBy === 'priceDesc') sorted.sort((a, b) => getStartingPriceEur(b) - getStartingPriceEur(a));
    else if (sortBy === 'name') sorted.sort((a, b) => a.name[lang].localeCompare(b.name[lang], lang));
    else sorted.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
    return sorted;
  }, [activeCategory, searchQuery, sortBy, lang, t.formulationLabels]);

  const savedOils = useMemo(() => OILS.filter((o) => savedIds.includes(o.id)), [savedIds]);
  const bagCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const categories: (OilCategory | 'all')[] = ['all', 'facial', 'hair', 'culinary', 'essential'];

  return (
    <>
      <div id="app-main-shell" className="min-h-screen bg-[#FAF9F7] text-[#181816]">
        {/* Skip to content link */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:start-2 focus:z-[100] focus:px-4 focus:py-2 focus:bg-[#181816] focus:text-[#FAF9F7] focus:text-xs"
        >
          {t.common.skipToContent}
        </a>

        {/* Polite screen-reader live region for bag updates */}
        <div aria-live="polite" aria-atomic="true" className="sr-only">
          {liveAnnouncement}
        </div>

        {/* Dismissible Honest Preview Notice */}
        {bannerVisible && (
          <div className="bg-[#181816] text-[#FAF9F7] px-4 py-2 text-[11px] flex items-center justify-center gap-3">
            <p className="text-center leading-snug">{t.bannerPreview}</p>
            <button
              type="button"
              onClick={() => setBannerVisible(false)}
              aria-label={t.common.dismissBanner}
              className="p-1 text-[#C8C3B8] hover:text-white cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Strict 3-zone editorial Header with independent mobile Menu button */}
        <header className="sticky top-0 z-30 bg-[#FAF9F7]/95 backdrop-blur-sm border-b border-[#E4E0D8]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
            {/* Zone 1: Mobile Menu + Brand Wordmark */}
            <div className="flex items-center gap-3 min-w-0 shrink-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label={t.common.menu}
                className="lg:hidden p-2 -ms-2 text-[#181816] hover:bg-[#EFECE6] cursor-pointer"
              >
                <Menu className="w-5 h-5" />
              </button>
              <a
                href={`/?lang=${lang}`}
                onClick={(e) => {
                  e.preventDefault();
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="flex items-center gap-2 whitespace-nowrap"
              >
                <AtlasEmblem className="w-6 h-5 text-[#4F533A]" />
                <span className="font-display text-2xl font-semibold tracking-tight text-[#181816]">
                  AtlasBotany
                </span>
              </a>
            </div>

            {/* Zone 2: Primary Desktop Nav */}
            <nav aria-label="Primary" className="hidden lg:flex items-center gap-6">
              <a href="#collection" className="text-xs uppercase tracking-[0.14em] text-[#4A463E] hover:text-[#181816] whitespace-nowrap shrink-0">
                {t.nav.collection}
              </a>
              <a href="#cooperative" className="text-xs uppercase tracking-[0.14em] text-[#4A463E] hover:text-[#181816] whitespace-nowrap shrink-0">
                {t.nav.cooperative}
              </a>
              <a href="#atelier" className="text-xs uppercase tracking-[0.14em] text-[#4A463E] hover:text-[#181816] whitespace-nowrap shrink-0">
                {t.nav.atelier}
              </a>
              <a href="#faq" className="text-xs uppercase tracking-[0.14em] text-[#4A463E] hover:text-[#181816] whitespace-nowrap shrink-0">
                {t.nav.faq}
              </a>
            </nav>

            {/* Zone 3: Utility Controls */}
            <div className="flex items-center gap-2 sm:gap-3 shrink-0">
              <label className="hidden sm:flex items-center gap-1 border border-[#D7D2C7] bg-white px-2 py-1 text-xs">
                <Globe className="w-3.5 h-3.5 text-[#6B675E]" aria-hidden="true" />
                <span className="sr-only">{t.common.language}</span>
                <select
                  value={lang}
                  onChange={(e) => handleChangeLang(e.target.value as Language)}
                  className="bg-transparent text-xs outline-none cursor-pointer"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="hidden md:flex items-center border border-[#D7D2C7] bg-white px-2 py-1 text-xs">
                <span className="sr-only">{t.common.currency}</span>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as Currency)}
                  className="bg-transparent font-mono text-xs outline-none cursor-pointer"
                >
                  <option value="EUR">EUR</option>
                  <option value="USD">USD</option>
                  <option value="MAD">MAD</option>
                </select>
              </label>

              <button
                type="button"
                onClick={() => setAdvisorOpen(true)}
                aria-label={t.nav.advisor}
                className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs border border-[#D7D2C7] bg-white hover:border-[#181816] whitespace-nowrap cursor-pointer"
              >
                <MessageSquareText className="w-3.5 h-3.5 text-[#4F533A]" />
                <span className="hidden xl:inline">{t.nav.advisor}</span>
              </button>

              <button
                type="button"
                onClick={() => setSavedOpen(true)}
                aria-label={`${t.nav.saved} (${savedIds.length})`}
                className="relative p-2 text-[#181816] hover:bg-[#EFECE6] cursor-pointer"
              >
                <Heart className="w-4 h-4" />
                {savedIds.length > 0 && (
                  <span className="absolute -top-0.5 -end-0.5 min-w-[16px] h-4 px-1 bg-[#4F533A] text-[#FAF9F7] text-[10px] font-mono tabular-nums flex items-center justify-center rounded-full">
                    {savedIds.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setBagOpen(true)}
                aria-label={`${t.nav.bag} (${bagCount})`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#181816] text-[#FAF9F7] hover:bg-[#2F2F2B] text-xs whitespace-nowrap cursor-pointer"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t.nav.bag}</span>
                <span className="font-mono tabular-nums">({bagCount})</span>
              </button>
            </div>
          </div>
        </header>

        <main id="main-content">
          {/* Editorial Hero Section */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-14 lg:pt-14 lg:pb-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-6 space-y-6">
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#4F533A] font-medium">
                  {t.hero.kicker}
                </p>
                <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-medium text-[#181816] leading-[1.08] tracking-tight">
                  {t.hero.title}
                </h1>
                <p className="text-sm sm:text-base text-[#5C584F] leading-relaxed max-w-xl">
                  {t.hero.subtitle}
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <a
                    href="#collection"
                    className="px-6 py-3.5 bg-[#181816] text-[#FAF9F7] hover:bg-[#2F2F2B] text-xs uppercase tracking-[0.14em] font-medium transition-colors"
                  >
                    {t.hero.primaryCta}
                  </a>
                  <button
                    type="button"
                    onClick={() => setWholesaleOpen(true)}
                    className="px-6 py-3.5 border border-[#181816] bg-white text-[#181816] hover:bg-[#EFECE6] text-xs uppercase tracking-[0.14em] font-medium transition-colors cursor-pointer"
                  >
                    {t.hero.secondaryCta}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      playVoice(`${t.hero.title} ${t.hero.subtitle}`, 'hero-story')
                    }
                    className="inline-flex items-center gap-2 px-4 py-3.5 text-xs text-[#4F533A] hover:text-[#181816] cursor-pointer"
                  >
                    {activeVoiceId === 'hero-story' ? (
                      <>
                        <Square className="w-3.5 h-3.5 fill-current" />
                        <span>{t.hero.stopAudio}</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>{t.hero.listenStory}</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Honest Fact Bar */}
                <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 border-t border-[#E4E0D8]">
                  <div>
                    <dt className="text-[10px] uppercase tracking-[0.14em] text-[#7D786E]">{t.stats.oilsLabel}</dt>
                    <dd className="font-display text-2xl text-[#181816] mt-0.5 tabular-nums">{t.stats.oilsValue}</dd>
                  </div>
                  <div>
                    <dt className="text-[10px] uppercase tracking-[0.14em] text-[#7D786E]">{t.stats.formulationsLabel}</dt>
                    <dd className="font-display text-2xl text-[#181816] mt-0.5">{t.stats.formulationsValue}</dd>
                  </div>
                  <div>
                    <dt className="text-[10px] uppercase tracking-[0.14em] text-[#7D786E]">{t.stats.docsLabel}</dt>
                    <dd className="font-display text-2xl text-[#181816] mt-0.5">{t.stats.docsValue}</dd>
                  </div>
                  <div>
                    <dt className="text-[10px] uppercase tracking-[0.14em] text-[#7D786E]">{t.stats.languagesLabel}</dt>
                    <dd className="font-display text-2xl text-[#181816] mt-0.5 tabular-nums">{t.stats.languagesValue}</dd>
                  </div>
                </dl>
              </div>

              <div className="lg:col-span-6">
                <figure className="bg-[#EFECE6] border border-[#E4E0D8] overflow-hidden">
                  <img
                    src={MEDIA_ASSETS.hero}
                    alt={t.hero.imageAlt}
                    className="w-full aspect-[4/3] object-cover"
                  />
                  <figcaption className="px-4 py-2.5 bg-white border-t border-[#E4E0D8] text-[11px] text-[#5C584F]">
                    {t.hero.imageCaption}
                  </figcaption>
                </figure>
              </div>
            </div>
          </section>

          {/* 24-Oil Collection */}
          <section id="collection" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-[#E4E0D8]">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6">
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#4F533A] font-medium">
                  {t.catalog.kicker}
                </p>
                <h2 className="font-display text-3xl sm:text-5xl font-medium text-[#181816] mt-1">
                  {t.catalog.heading}
                </h2>
                <p className="text-sm text-[#5C584F] mt-2 max-w-2xl">{t.catalog.subheading}</p>
              </div>
              {currency !== 'EUR' && (
                <p className="text-[11px] text-[#6B675E]">{t.common.estimatedCurrencyNote}</p>
              )}
            </div>

            {/* Category Tabs + Search + Sort */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-[#E4E0D8]">
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={`px-3.5 py-2 text-xs font-medium border transition-colors cursor-pointer ${
                      activeCategory === cat
                        ? 'bg-[#181816] text-[#FAF9F7] border-[#181816]'
                        : 'bg-white text-[#4A463E] border-[#D7D2C7] hover:border-[#181816]'
                    }`}
                  >
                    {t.catalog.categories[cat]}
                  </button>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative">
                  <Search className="w-4 h-4 text-[#7D786E] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => handleSearchChange(e.target.value)}
                    placeholder={t.catalog.searchPlaceholder}
                    aria-label={t.catalog.searchPlaceholder}
                    className="w-full sm:w-64 ps-9 pe-3 py-2 bg-white border border-[#D7D2C7] text-xs outline-none focus:border-[#181816]"
                  />
                </div>
                <label className="flex items-center gap-2 border border-[#D7D2C7] bg-white px-3 py-2 text-xs">
                  <span className="text-[#6B675E] whitespace-nowrap">{t.catalog.sortLabel}</span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                    className="bg-transparent outline-none cursor-pointer"
                  >
                    <option value="featured">{t.catalog.sortFeatured}</option>
                    <option value="priceAsc">{t.catalog.sortPriceAsc}</option>
                    <option value="priceDesc">{t.catalog.sortPriceDesc}</option>
                    <option value="name">{t.catalog.sortName}</option>
                  </select>
                </label>
              </div>
            </div>

            <div className="py-4 text-xs text-[#6B675E] font-mono tabular-nums">
              {t.catalog.showingCount
                .replace('{shown}', String(filteredOils.length))
                .replace('{total}', String(OILS.length))}
            </div>

            {filteredOils.length === 0 ? (
              <div className="py-16 text-center bg-white border border-[#E4E0D8]">
                <p className="text-sm text-[#5C584F]">{t.catalog.noResults}</p>
                <button
                  type="button"
                  onClick={() => {
                    setActiveCategory('all');
                    handleSearchChange('');
                  }}
                  className="mt-4 px-5 py-2 border border-[#181816] text-xs cursor-pointer"
                >
                  {t.catalog.clearFilters}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {filteredOils.map((oil) => {
                  const firstAvailable = oil.variants.find((v) => v.inStock);
                  const minPrice = getStartingPriceEur(oil);
                  const saved = savedIds.includes(oil.id);
                  const href = `/?lang=${lang}&oil=${encodeURIComponent(oil.slug)}`;
                  const isAdded = addedCardId === oil.id;

                  return (
                    <article
                      key={oil.id}
                      className="group bg-white border border-[#E4E0D8] flex flex-col justify-between transition-colors hover:border-[#B9B2A3]"
                    >
                      <div>
                        <a
                          href={href}
                          onClick={(e) => {
                            e.preventDefault();
                            handleOpenOil(oil);
                          }}
                          className="block"
                        >
                          <OilImageFrame oil={oil} alt={oil.name[lang]} lang={lang} aspectClass="aspect-[4/3]" />
                        </a>

                        <div className="p-4 space-y-2">
                          <div className="flex items-center justify-between gap-2 text-[10px] uppercase tracking-[0.12em] text-[#6B675E]">
                            <span>{t.formulationLabels[oil.formulationType]}</span>
                            <button
                              type="button"
                              onClick={() => toggleSave(oil.id)}
                              aria-label={`${saved ? t.catalog.saved : t.catalog.save}: ${oil.name[lang]}`}
                              className="p-1 -m-1 text-[#7D786E] hover:text-[#4F533A] cursor-pointer"
                            >
                              <Heart className={`w-3.5 h-3.5 ${saved ? 'fill-[#4F533A] text-[#4F533A]' : ''}`} />
                            </button>
                          </div>

                          <h3 className="font-display text-xl font-medium text-[#181816] leading-snug">
                            <a
                              href={href}
                              onClick={(e) => {
                                e.preventDefault();
                                handleOpenOil(oil);
                              }}
                              className="hover:text-[#4F533A] transition-colors"
                            >
                              {oil.name[lang]}
                            </a>
                          </h3>

                          <p className="font-mono text-[11px] text-[#7D786E] truncate">
                            <bdi dir="ltr">{oil.inci}</bdi>
                          </p>
                          <p className="text-xs text-[#5C584F] line-clamp-2 leading-relaxed">
                            {oil.subtitle[lang]}
                          </p>
                        </div>
                      </div>

                      <div className="px-4 pb-4 pt-3 border-t border-[#F0ECE4] flex items-center justify-between gap-2">
                        <div>
                          <div className="font-mono text-sm font-medium text-[#181816] tabular-nums">
                            <bdi dir="ltr">{formatPrice(minPrice, currency, lang)}</bdi>
                          </div>
                          <div className={`text-[10px] ${firstAvailable ? 'text-[#4F533A]' : 'text-[#9A3A3A]'}`}>
                            {firstAvailable ? firstAvailable.size : t.catalog.outOfStock}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <a
                            href={href}
                            onClick={(e) => {
                              e.preventDefault();
                              handleOpenOil(oil);
                            }}
                            className="px-2.5 py-2 text-[11px] border border-[#D7D2C7] text-[#181816] hover:border-[#181816]"
                          >
                            {t.catalog.viewDetails}
                          </a>
                          <button
                            type="button"
                            disabled={!firstAvailable}
                            onClick={() =>
                              firstAvailable &&
                              addToCart(oil, firstAvailable.size, firstAvailable.priceEur, false)
                            }
                            className="px-3 py-2 text-[11px] bg-[#181816] text-[#FAF9F7] hover:bg-[#2F2F2B] disabled:bg-[#B8B3A7] disabled:cursor-not-allowed flex items-center gap-1 cursor-pointer"
                          >
                            {isAdded ? <Check className="w-3 h-3" /> : null}
                            <span>{isAdded ? t.catalog.added : t.catalog.quickAdd}</span>
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Origins & Standards (Honest Framing) */}
          <section id="cooperative" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 border-t border-[#E4E0D8]">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-5 space-y-4">
                <figure className="bg-[#EFECE6] border border-[#E4E0D8] overflow-hidden">
                  <img
                    src={USER_ATTACHED_ASSETS.courtyardShowcase}
                    alt={t.hero.imageAlt}
                    loading="lazy"
                    className="w-full aspect-[4/3] object-cover"
                  />
                  <figcaption className="px-4 py-2 bg-white border-t border-[#E4E0D8] text-[11px] text-[#5C584F]">
                    {{
                      en: 'AtlasBotany collection — Moroccan courtyard showcase',
                      fr: 'Collection AtlasBotany — mise en scène cour marocaine',
                      de: 'AtlasBotany-Kollektion — marokkanische Innenhofszene',
                      es: 'Colección AtlasBotany — patio marroquí',
                      zh: 'AtlasBotany 系列 — 摩洛哥庭院陈列',
                      ar: 'مجموعة أطلس بوتاني — عرض في فناء مغربي',
                    }[lang]}
                  </figcaption>
                </figure>
                <figure className="bg-[#EFECE6] border border-[#E4E0D8] overflow-hidden">
                  <img
                    src={MEDIA_ASSETS.cooperative}
                    alt={t.cooperative.heading}
                    loading="lazy"
                    className="w-full aspect-[16/10] object-cover"
                  />
                  <figcaption className="px-4 py-2.5 bg-white border-t border-[#E4E0D8] text-[11px] text-[#5C584F]">
                    {t.cooperative.photoDisclosure}
                  </figcaption>
                </figure>
              </div>
              <div className="lg:col-span-7 space-y-6">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.2em] text-[#4F533A] font-medium">
                    {t.cooperative.kicker}
                  </p>
                  <h2 className="font-display text-3xl sm:text-5xl font-medium text-[#181816] mt-2">
                    {t.cooperative.heading}
                  </h2>
                  <p className="text-sm text-[#5C584F] mt-3 leading-relaxed max-w-2xl">
                    {t.cooperative.body}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                  {t.cooperative.pillars.map((p) => (
                    <div key={p.number} className="bg-white border border-[#E4E0D8] p-4 space-y-2">
                      <span className="font-mono text-xs text-[#82673C]">{p.number}</span>
                      <h3 className="font-display text-xl text-[#181816]">{p.title}</h3>
                      <p className="text-xs text-[#5C584F] leading-relaxed">{p.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Optional Lazy-Loaded Atelier */}
          <Suspense
            fallback={
              <div className="py-16 text-center text-xs text-[#6B675E] border-y border-[#E4E0D8]">
                {t.common.loading}
              </div>
            }
          >
            <AtelierSection
              lang={lang}
              ambientPlaying={ambientPlaying}
              onToggleAmbient={handleToggleAmbient}
              onPlayVoice={playVoice}
              activeVoiceId={activeVoiceId}
              loadingVoiceId={loadingVoiceId}
              onStopVoice={stopVoice}
            />
          </Suspense>

          {/* Honest FAQ */}
          <section id="faq" className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
            <div className="text-center mb-10">
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#4F533A] font-medium">
                {t.faq.kicker}
              </p>
              <h2 className="font-display text-3xl sm:text-5xl font-medium text-[#181816] mt-2">
                {t.faq.heading}
              </h2>
              <p className="text-sm text-[#5C584F] mt-2">{t.faq.subtitle}</p>
            </div>

            <div className="divide-y divide-[#E4E0D8] border-y border-[#E4E0D8]">
              {t.faq.items.map((item, idx) => {
                const open = openFaqIdx === idx;
                return (
                  <div key={idx} className="bg-white">
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(open ? null : idx)}
                      aria-expanded={open}
                      className="w-full px-5 py-4 text-start flex items-center justify-between gap-4 hover:bg-[#FAF9F7] cursor-pointer"
                    >
                      <span className="font-display text-xl text-[#181816]">{item.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-[#6B675E] shrink-0 transition-transform ${
                          open ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {open && (
                      <div className="px-5 pb-5 text-sm text-[#5C584F] leading-relaxed">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </main>

        {/* Footer with all 5 draft policy modals */}
        <footer className="bg-[#181816] text-[#FAF9F7] border-t border-[#2E2D28]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pb-10 border-b border-[#2E2D28]">
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <AtlasEmblem className="w-6 h-5 text-[#C9B382]" />
                  <span className="font-display text-2xl font-medium">AtlasBotany</span>
                </div>
                <p className="text-xs text-[#BEB9AD] leading-relaxed">{t.footer.tagline}</p>
              </div>

              <div>
                <h3 className="text-[11px] uppercase tracking-[0.16em] text-[#C9B382] mb-3">
                  {t.footer.colExplore}
                </h3>
                <ul className="space-y-2 text-xs text-[#D6D2C8]">
                  <li><a href="#collection" className="hover:text-white">{t.nav.collection}</a></li>
                  <li><a href="#cooperative" className="hover:text-white">{t.nav.cooperative}</a></li>
                  <li><a href="#atelier" className="hover:text-white">{t.nav.atelier}</a></li>
                  <li>
                    <button type="button" onClick={() => setWholesaleOpen(true)} className="hover:text-white cursor-pointer">
                      {t.footer.wholesaleLink}
                    </button>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="text-[11px] uppercase tracking-[0.16em] text-[#C9B382] mb-3">
                  {t.footer.colPolicies}
                </h3>
                <ul className="space-y-2 text-xs text-[#D6D2C8]">
                  {POLICY_IDS.map((id) => (
                    <li key={id}>
                      <button
                        type="button"
                        onClick={() => setActivePolicy(id)}
                        className="hover:text-white cursor-pointer"
                      >
                        {t.policies[id].title}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="text-[11px] uppercase tracking-[0.16em] text-[#C9B382] mb-3">
                  {t.footer.colAiGeo}
                </h3>
                <ul className="space-y-2 text-xs text-[#D6D2C8]">
                  <li>
                    <button type="button" onClick={() => setSchemaOpen(true)} className="hover:text-white cursor-pointer">
                      {t.footer.aiDirectoryTitle}
                    </button>
                  </li>
                  <li><a href="/llms.txt" target="_blank" rel="noopener noreferrer" className="hover:text-white">/llms.txt</a></li>
                  <li><a href="/api/catalog.json" target="_blank" rel="noopener noreferrer" className="hover:text-white">/api/catalog.json</a></li>
                  <li><a href="/api/schema.json" target="_blank" rel="noopener noreferrer" className="hover:text-white">/api/schema.json</a></li>
                </ul>
              </div>
            </div>

            <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-[#9E998E]">
              <span>{t.footer.rights}</span>
              <span>{t.footer.location}</span>
            </div>
          </div>
        </footer>
      </div>

      {/* Accessible Dialogs & Drawers rendered outside inert #app-main-shell */}
      <ProductDetailModal
        oil={selectedOil}
        lang={lang}
        currency={currency}
        isSaved={selectedOil ? savedIds.includes(selectedOil.id) : false}
        onToggleSave={toggleSave}
        onClose={handleCloseOil}
        onAddToCart={addToCart}
      />

      <CartDrawer
        open={bagOpen}
        items={cart}
        lang={lang}
        currency={currency}
        onClose={() => setBagOpen(false)}
        onUpdateQty={updateCartQty}
        onRemoveItem={removeCartItem}
        onClearCart={() => setCart([])}
      />

      <SavedDrawer
        open={savedOpen}
        onClose={() => setSavedOpen(false)}
        savedOils={savedOils}
        lang={lang}
        currency={currency}
        onRemove={toggleSave}
        onOpenOil={handleOpenOil}
      />

      <MobileMenuDrawer
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        lang={lang}
        currency={currency}
        savedCount={savedIds.length}
        onChangeLang={handleChangeLang}
        onChangeCurrency={setCurrency}
        onOpenSaved={() => setSavedOpen(true)}
        onOpenAdvisor={() => setAdvisorOpen(true)}
        onOpenWholesale={() => setWholesaleOpen(true)}
        onOpenPolicy={(id) => setActivePolicy(id)}
      />

      <Suspense fallback={null}>
        {advisorOpen && (
          <AdvisorDrawer open={advisorOpen} onClose={() => setAdvisorOpen(false)} lang={lang} />
        )}
        {wholesaleOpen && (
          <WholesaleModal
            open={wholesaleOpen}
            onClose={() => setWholesaleOpen(false)}
            lang={lang}
          />
        )}
        {schemaOpen && (
          <SchemaDirectoryModal open={schemaOpen} onClose={() => setSchemaOpen(false)} lang={lang} />
        )}
        {activePolicy && (
          <PolicyModal
            policyId={activePolicy}
            lang={lang}
            onClose={() => setActivePolicy(null)}
            onSelectPolicy={(id) => setActivePolicy(id)}
          />
        )}
      </Suspense>
    </>
  );
}
