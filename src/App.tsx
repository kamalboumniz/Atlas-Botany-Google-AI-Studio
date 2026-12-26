import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUp,
  Check,
  ChevronDown,
  Globe,
  Heart,
  Loader2,
  Menu,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import {
  CATALOG,
  CATALOG_BY_ID,
  getActiveCollections,
  getActiveUseAreas,
  getDisplaySetSavingsEur,
  getStartingPriceEur,
  isOilProduct,
  isSetProduct,
  migrateCartItems,
} from './data/catalog';
import { CATALOG_TRANSLATIONS } from './data/translationsCatalog';
import { MEDIA_IMAGE_BASES, ORIGIN_IMAGE_BASES, SKU_IMAGE_BASES, USER_ATTACHED_BASES } from './data/assets';
import { formatPrice, LANGUAGES, TRANSLATIONS } from './data/translations';
import { buildAtlasBotanyJsonLd } from './utils/seoSchema';
import { isShowOwnerNotesEnabled } from './utils/featureFlags';
import { ambientEngine } from './utils/ambientAudio';
import { buildHeroNarration } from './utils/voiceNarration';
import { AtlasEmblem, BotanicalDivider, OilImageFrame, ResponsivePicture } from './components/BotanicalVisual';
import { FavoriteButton, getFavoriteAnnouncement } from './components/FavoriteButton';
import { AccessibleDialog } from './components/AccessibleDialog';
import { ShopMegaMenu } from './components/ShopMegaMenu';
import { ProductDetailModal } from './components/ProductDetailModal';
import { CartDrawer } from './components/CartDrawer';
import { SavedDrawer } from './components/SavedDrawer';
import { MobileMenuDrawer } from './components/MobileMenuDrawer';
import type {
  CartItem,
  CatalogProduct,
  CollectionId,
  Currency,
  Language,
  OilCategory,
  PolicyId,
  UseArea,
} from './types';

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

const VALID_COLLECTIONS = new Set<string>(['oils', 'floral_waters', 'hammam', 'sets', 'accessories']);
const VALID_USE_AREAS = new Set<string>(['face', 'hair', 'body']);

function parseProductFromLocation(): CatalogProduct | null {
  if (typeof window === 'undefined') return null;
  const hash = window.location.hash || '';
  const prodMatch = hash.match(/^#\/product\/([^/?#]+)/);
  if (prodMatch) {
    const slug = decodeURIComponent(prodMatch[1]);
    return CATALOG.find((p) => p.slug === slug || p.id === slug) || null;
  }
  const slug = new URLSearchParams(window.location.search).get('oil');
  if (!slug) return null;
  return CATALOG.find((p) => p.slug === slug || p.id === slug) || null;
}

function parseCollectionFromHash(): CollectionId | 'all' {
  if (typeof window === 'undefined') return 'all';
  const hash = window.location.hash || '';
  const match = hash.match(/^#\/shop\/([^/?#]+)/);
  if (match && VALID_COLLECTIONS.has(match[1])) {
    return match[1] as CollectionId;
  }
  return 'all';
}

function parseUseAreaFromHash(): UseArea | 'all' {
  if (typeof window === 'undefined') return 'all';
  const hash = window.location.hash || '';
  const match = hash.match(/^#\/need\/([^/?#]+)/);
  if (match && VALID_USE_AREAS.has(match[1])) {
    return match[1] as UseArea;
  }
  return 'all';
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
      return raw ? migrateCartItems(JSON.parse(raw)) : [];
    } catch {
      return [];
    }
  });

  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('atlasbotany_saved');
      const parsed = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) return [];
      return parsed.filter((id): id is string => typeof id === 'string' && Boolean(CATALOG_BY_ID[id]));
    } catch {
      return [];
    }
  });

  const [bannerVisible, setBannerVisible] = useState(true);
  const [activeCollection, setActiveCollection] = useState<CollectionId | 'all'>(parseCollectionFromHash);
  const [activeUseArea, setActiveUseArea] = useState<UseArea | 'all'>(parseUseAreaFromHash);
  const [activeCategory, setActiveCategory] = useState<OilCategory | 'all'>('all');
  const [filterMode, setFilterMode] = useState<'all' | 'bestSeller' | 'new'>('all');
  const [searchQuery, setSearchQuery] = useState(parseQueryFromUrl);
  const [sortBy, setSortBy] = useState<'featured' | 'priceAsc' | 'priceDesc' | 'name'>('featured');
  const [visibleCount, setVisibleCount] = useState(12);
  const [selectedOil, setSelectedOil] = useState<CatalogProduct | null>(parseProductFromLocation);

  const [megaOpen, setMegaOpen] = useState(false);
  const [megaFocusFirst, setMegaFocusFirst] = useState(false);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [bagOpen, setBagOpen] = useState(false);
  const [savedOpen, setSavedOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [advisorOpen, setAdvisorOpen] = useState(false);
  const [wholesaleOpen, setWholesaleOpen] = useState(false);
  const [schemaOpen, setSchemaOpen] = useState(false);
  const [activePolicy, setActivePolicy] = useState<PolicyId | null>(null);
  const [addedCardId, setAddedCardId] = useState<string | null>(null);
  const [bagToast, setBagToast] = useState<{ name: string; size: string } | null>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  // Audio state
  const [ambientPlaying, setAmbientPlaying] = useState(false);
  const [activeVoiceId, setActiveVoiceId] = useState<string | null>(null);
  const [loadingVoiceId, setLoadingVoiceId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const voiceReqRef = useRef(0);
  const addedCardTimerRef = useRef<number | null>(null);
  const bagToastTimerRef = useRef<number | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);
  const shopBtnRef = useRef<HTMLButtonElement | null>(null);
  const hoverOpenedAtRef = useRef<number>(0);
  const megaLeaveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const doc = document.documentElement;
        const max = Math.max(1, doc.scrollHeight - window.innerHeight);
        const y = window.scrollY;
        setScrollProgress(Math.min(1, Math.max(0, y / max)));
        setShowScrollTop(y > 680);
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    return () => {
      voiceReqRef.current += 1;
      if (audioRef.current) {
        audioRef.current.pause();
        if (audioRef.current.src.startsWith('blob:')) URL.revokeObjectURL(audioRef.current.src);
        audioRef.current = null;
      }
      if (addedCardTimerRef.current !== null) {
        window.clearTimeout(addedCardTimerRef.current);
        addedCardTimerRef.current = null;
      }
      if (bagToastTimerRef.current !== null) {
        window.clearTimeout(bagToastTimerRef.current);
        bagToastTimerRef.current = null;
      }
      if (megaLeaveTimerRef.current !== null) {
        window.clearTimeout(megaLeaveTimerRef.current);
        megaLeaveTimerRef.current = null;
      }
    };
  }, []);

  const t = TRANSLATIONS[lang];
  const ct = CATALOG_TRANSLATIONS[lang];
  const isRtl = lang === 'ar';
  const showOwnerNotes = isShowOwnerNotesEnabled();
  const activeCollections = useMemo(() => getActiveCollections(), []);
  const activeUseAreas = useMemo(() => getActiveUseAreas(), []);

  // Helper to sync URL cleanly without reloading (supports hash deep links)
  const syncUrl = useCallback(
    (
      next: { lang?: Language; oil?: CatalogProduct | null; q?: string; hash?: string },
      replace = false
    ) => {
      if (typeof window === 'undefined') return;
      const params = new URLSearchParams(window.location.search);
      const nextLang = next.lang !== undefined ? next.lang : lang;
      params.set('lang', nextLang);

      if (next.oil !== undefined) {
        params.delete('oil');
      }

      if (next.q !== undefined) {
        if (next.q.trim()) params.set('q', next.q.trim());
        else params.delete('q');
      }

      const nextHash = next.hash !== undefined ? next.hash : window.location.hash;
      const nextUrl = `${window.location.pathname}?${params.toString()}${nextHash}`;
      if (replace) window.history.replaceState({}, '', nextUrl);
      else window.history.pushState({}, '', nextUrl);
    },
    [lang]
  );

  const scrollToCollection = useCallback(() => {
    if (typeof window === 'undefined') return;
    window.setTimeout(() => {
      const target = document.getElementById('collection');
      if (!target) return;
      const offset = headerRef.current ? headerRef.current.getBoundingClientRect().height + 8 : 72;
      const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - offset);
      const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top, behavior: reduceMotion ? 'instant' : 'smooth' });
    }, 50);
  }, []);

  const closeMega = useCallback((returnFocus = false) => {
    if (megaLeaveTimerRef.current) {
      window.clearTimeout(megaLeaveTimerRef.current);
      megaLeaveTimerRef.current = null;
    }
    setMegaOpen(false);
    setMegaFocusFirst(false);
    if (returnFocus) {
      shopBtnRef.current?.focus();
    }
  }, []);

  // Scroll to #collection on initial load if deep-linked to #/shop/... or #/need/...
  useEffect(() => {
    const hash = window.location.hash || '';
    if (/^#\/(shop|need)\//.test(hash)) {
      scrollToCollection();
    }
  }, [scrollToCollection]);

  // Reset pagination whenever filters, search, or sort change
  useEffect(() => {
    setVisibleCount(12);
  }, [activeCollection, activeUseArea, activeCategory, filterMode, searchQuery, sortBy]);

  // Popstate & hashchange listener so Browser Back/Forward stays in sync with modal & filters
  useEffect(() => {
    const syncFromLocation = () => {
      setLang(parseLangFromUrl());
      setSelectedOil(parseProductFromLocation());
      const nextCol = parseCollectionFromHash();
      const nextArea = parseUseAreaFromHash();
      setActiveCollection(nextCol);
      setActiveUseArea(nextArea);
      setSearchQuery(parseQueryFromUrl());
      if (/^#\/(shop|need)\//.test(window.location.hash || '')) {
        scrollToCollection();
      }
    };
    window.addEventListener('popstate', syncFromLocation);
    window.addEventListener('hashchange', syncFromLocation);
    return () => {
      window.removeEventListener('popstate', syncFromLocation);
      window.removeEventListener('hashchange', syncFromLocation);
    };
  }, [scrollToCollection]);

  // Close desktop mega-menu when clicking outside the header
  useEffect(() => {
    if (!megaOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        closeMega(false);
      }
    };
    window.addEventListener('mousedown', onPointerDown);
    return () => window.removeEventListener('mousedown', onPointerDown);
  }, [megaOpen, closeMega]);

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
    document.title = selectedOil ? `${selectedOil.name[lang]} — AtlasBotany` : t.seoTitle;
    const jsonScript = document.getElementById('atlasbotany-jsonld');
    if (jsonScript) {
      jsonScript.textContent = JSON.stringify(
        buildAtlasBotanyJsonLd(
          lang,
          window.location.origin,
          selectedOil
        )
      );
    }
  }, [lang, isRtl, selectedOil, t.seoTitle]);

  const handleChangeLang = (nextLang: Language) => {
    setLang(nextLang);
    syncUrl({ lang: nextLang }, false);
  };

  const handleOpenProduct = (product: CatalogProduct) => {
    setSelectedOil(product);
    syncUrl({ oil: product, hash: `#/product/${encodeURIComponent(product.slug)}` }, false);
  };

  const handleCloseOil = () => {
    setSelectedOil(null);
    const fallbackHash = activeCollection !== 'all' ? `#/shop/${activeCollection}` : '#collection';
    syncUrl({ oil: null, hash: fallbackHash }, false);
  };

  const handleSelectCollection = (collection: CollectionId | 'all', scroll = true) => {
    setActiveCollection(collection);
    setFilterMode('all');
    if (collection !== 'oils') setActiveCategory('all');
    syncUrl({ hash: collection === 'all' ? '#collection' : `#/shop/${collection}` }, false);
    if (scroll) {
      scrollToCollection();
    }
  };

  const handleSelectUseArea = (area: UseArea | 'all', scroll = true) => {
    setActiveUseArea(area);
    setFilterMode('all');
    if (area !== 'all') {
      syncUrl({ hash: `#/need/${area}` }, false);
      if (scroll) {
        scrollToCollection();
      }
    }
  };

  const handleSelectFilterMode = (mode: 'bestSeller' | 'new') => {
    setActiveCollection('all');
    setActiveUseArea('all');
    setActiveCategory('all');
    setFilterMode(mode);
    syncUrl({ hash: '#collection' }, false);
    scrollToCollection();
  };

  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    syncUrl({ q: value }, true);
  };

  const toggleSave = (productId: string) => {
    const prod = CATALOG_BY_ID[productId];
    setSavedIds((prev) => {
      const exists = prev.includes(productId);
      if (prod) {
        setLiveAnnouncement(getFavoriteAnnouncement(prod.name[lang], !exists, lang));
      }
      return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
    });
  };

  const addToCart = (
    product: CatalogProduct,
    size: string,
    priceEur: number,
    openBag = false,
    quantity = 1
  ) => {
    const qty = Math.max(1, Math.min(50, Math.floor(quantity)));
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.productId === product.id && i.size === size);
      if (idx >= 0) {
        return prev.map((item, i) =>
          i === idx ? { ...item, quantity: Math.min(50, item.quantity + qty) } : item
        );
      }
      return [...prev, { productId: product.id, size, priceEur, quantity: qty }];
    });
    setLiveAnnouncement(`${product.name[lang]} (${size}) — ${t.catalog.added}`);
    if (openBag) {
      setSelectedOil(null);
      syncUrl({ oil: null, hash: '#collection' }, true);
      setBagToast(null);
      setBagOpen(true);
    } else {
      setAddedCardId(product.id);
      setBagToast({ name: product.name[lang], size });
      if (addedCardTimerRef.current !== null) window.clearTimeout(addedCardTimerRef.current);
      addedCardTimerRef.current = window.setTimeout(() => {
        setAddedCardId(null);
        addedCardTimerRef.current = null;
      }, 1400);
      if (bagToastTimerRef.current !== null) window.clearTimeout(bagToastTimerRef.current);
      bagToastTimerRef.current = window.setTimeout(() => {
        setBagToast(null);
        bagToastTimerRef.current = null;
      }, 3600);
    }
  };

  const updateCartQty = (productId: string, size: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.productId === productId && item.size === size
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeCartItem = (productId: string, size: string) => {
    setCart((prev) => prev.filter((item) => !(item.productId === productId && item.size === size)));
  };

  const stopVoice = useCallback(() => {
    voiceReqRef.current += 1;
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
      const reqId = ++voiceReqRef.current;
      setLoadingVoiceId(id);
      try {
        const bcp47 = LANGUAGES.find((l) => l.code === lang)?.bcp47 || 'en-US';
        const res = await fetch('/api/media/voice', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, language: bcp47 }),
        });
        if (reqId !== voiceReqRef.current) return;
        if (!res.ok) throw new Error('Voice unavailable');
        const blob = await res.blob();
        if (reqId !== voiceReqRef.current) return;
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        audioRef.current = audio;
        audio.onended = () => {
          if (audioRef.current === audio) audioRef.current = null;
          setActiveVoiceId(null);
          URL.revokeObjectURL(url);
        };
        await audio.play();
        if (reqId !== voiceReqRef.current) {
          audio.pause();
          URL.revokeObjectURL(url);
          if (audioRef.current === audio) audioRef.current = null;
          return;
        }
        setActiveVoiceId(id);
      } catch {
        if (reqId !== voiceReqRef.current) return;
        setActiveVoiceId(null);
      } finally {
        if (reqId === voiceReqRef.current) setLoadingVoiceId(null);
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

  const filteredProducts = useMemo(() => {
    const needle = normalizeForSearch(searchQuery.trim());
    const list = CATALOG.filter((product) => {
      if (activeCollection !== 'all' && product.collection !== activeCollection) return false;
      if (activeUseArea !== 'all' && !(product.useAreas || []).includes(activeUseArea)) return false;
      if (filterMode === 'bestSeller' && !product.isBestSeller) return false;
      if (filterMode === 'new' && !product.isNew) return false;
      if (activeCollection === 'oils' && activeCategory !== 'all') {
        if (!isOilProduct(product) || product.category !== activeCategory) return false;
      }
      if (!needle) return true;
      const fields = [
        product.name[lang],
        product.name.en,
        product.region,
        product.subtitle[lang],
        product.description[lang],
        ct.collections[product.collection || 'oils'],
        ...product.keywords,
      ];
      if (isOilProduct(product)) {
        fields.push(product.inci, product.plantPart, t.formulationLabels[product.formulationType]);
      }
      return normalizeForSearch(fields.join(' ')).includes(needle);
    });

    const sorted = [...list];
    if (sortBy === 'priceAsc') sorted.sort((a, b) => getStartingPriceEur(a) - getStartingPriceEur(b));
    else if (sortBy === 'priceDesc') sorted.sort((a, b) => getStartingPriceEur(b) - getStartingPriceEur(a));
    else if (sortBy === 'name') sorted.sort((a, b) => a.name[lang].localeCompare(b.name[lang], lang));
    else sorted.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
    return sorted;
  }, [activeCollection, activeUseArea, activeCategory, filterMode, searchQuery, sortBy, lang, t.formulationLabels, ct.collections]);

  const savedOils = useMemo(() => CATALOG.filter((p) => savedIds.includes(p.id)), [savedIds]);
  const bagCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const categories: (OilCategory | 'all')[] = ['all', 'facial', 'hair', 'culinary', 'essential'];

  const hasAnyModalOpen =
    Boolean(selectedOil) ||
    bagOpen ||
    savedOpen ||
    mobileMenuOpen ||
    filterSheetOpen ||
    advisorOpen ||
    wholesaleOpen ||
    schemaOpen ||
    Boolean(activePolicy);

  return (
    <>
      <div id="app-main-shell" className="min-h-screen text-[#1B1916]">
        {/* Skip to content link */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:start-2 focus:z-[100] focus:px-4 focus:py-2 focus:bg-[#1B1916] focus:text-[#FBF9F4] focus:text-xs"
        >
          {t.common.skipToContent}
        </a>

        {/* Polite screen-reader live region for bag updates */}
        <div aria-live="polite" aria-atomic="true" className="sr-only">
          {liveAnnouncement}
        </div>

        {/* Dismissible Owner Preview Notice (only visible in owner mode) */}
        {showOwnerNotes && bannerVisible && (
          <div className="bg-[#1B1916] text-[#F3EEE4] px-4 py-2 text-[11px] flex items-center justify-center gap-3 border-b border-[#8B6B3E]/30">
            <p className="text-center leading-snug">{t.bannerPreview}</p>
            <button
              type="button"
              onClick={() => setBannerVisible(false)}
              aria-label={t.common.dismissBanner}
              className="p-1 text-[#C8BEAC] hover:text-white cursor-pointer shrink-0 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Strict 3-zone editorial Header on sunlit frosted travertine */}
        <header
          ref={headerRef}
          onMouseEnter={() => {
            if (megaLeaveTimerRef.current) {
              window.clearTimeout(megaLeaveTimerRef.current);
              megaLeaveTimerRef.current = null;
            }
          }}
          onMouseLeave={() => {
            if (megaLeaveTimerRef.current) window.clearTimeout(megaLeaveTimerRef.current);
            megaLeaveTimerRef.current = window.setTimeout(() => {
              setMegaOpen(false);
              setMegaFocusFirst(false);
            }, 150);
          }}
          className="sticky top-0 z-30 bg-[#F3EEE4]/92 backdrop-blur-md border-b border-[#DDD4C4]"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
            {/* Zone 1: Mobile Menu + Brand Wordmark */}
            <div className="flex items-center gap-3 min-w-0 shrink-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label={t.common.menu}
                className="lg:hidden p-2 -ms-2 text-[#1B1916] hover:bg-[#E9E2D4] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3D4632]"
              >
                <Menu className="w-5 h-5" />
              </button>
              <a
                href={`/?lang=${lang}`}
                onClick={(e) => {
                  e.preventDefault();
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className="group flex items-center gap-2.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3D4632] focus-visible:ring-offset-2 focus-visible:ring-offset-[#F3EEE4]"
              >
                <AtlasEmblem className="w-6 h-5 text-[#3D4632] transition-colors group-hover:text-[#8B6B3E]" />
                <span className="font-display text-2xl font-semibold tracking-tight text-[#1B1916]">
                  AtlasBotany
                </span>
              </a>
            </div>

            {/* Zone 2: Minimal Primary Desktop Nav */}
            <nav aria-label="Primary" className="hidden lg:flex items-center gap-7">
              <button
                ref={shopBtnRef}
                type="button"
                aria-expanded={megaOpen}
                onMouseEnter={() => {
                  if (megaLeaveTimerRef.current) {
                    window.clearTimeout(megaLeaveTimerRef.current);
                    megaLeaveTimerRef.current = null;
                  }
                  if (!megaOpen) {
                    hoverOpenedAtRef.current = Date.now();
                    setMegaFocusFirst(false);
                    setMegaOpen(true);
                  }
                }}
                onClick={() => {
                  if (megaOpen && Date.now() - hoverOpenedAtRef.current < 300) {
                    return;
                  }
                  if (megaOpen) {
                    closeMega(false);
                  } else {
                    setMegaFocusFirst(false);
                    setMegaOpen(true);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setMegaFocusFirst(true);
                    setMegaOpen(true);
                  } else if (e.key === 'Escape' && megaOpen) {
                    e.preventDefault();
                    closeMega(true);
                  }
                }}
                className={`inline-flex items-center gap-1 text-xs uppercase tracking-[0.15em] whitespace-nowrap shrink-0 cursor-pointer py-2 border-b transition-colors ${
                  megaOpen
                    ? 'text-[#1B1916] border-[#8B6B3E]'
                    : 'text-[#4F493F] border-transparent hover:text-[#1B1916] hover:border-[#8B6B3E]/55'
                }`}
              >
                <span>{ct.nav.shop}</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${megaOpen ? 'rotate-180' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => handleSelectCollection('sets')}
                className="text-xs uppercase tracking-[0.15em] text-[#4F493F] hover:text-[#1B1916] border-b border-transparent hover:border-[#8B6B3E]/55 py-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
              >
                {ct.nav.rituals}
              </button>
              <a
                href="#cooperative"
                className="text-xs uppercase tracking-[0.15em] text-[#4F493F] hover:text-[#1B1916] border-b border-transparent hover:border-[#8B6B3E]/55 py-2 whitespace-nowrap shrink-0 transition-colors"
              >
                {ct.nav.ourAtlas}
              </a>
              {showOwnerNotes && (
                <a
                  href="#atelier"
                  className="text-xs uppercase tracking-[0.15em] text-[#4F493F] hover:text-[#1B1916] border-b border-transparent hover:border-[#8B6B3E]/55 py-2 whitespace-nowrap shrink-0 transition-colors"
                >
                  {ct.nav.journal}
                </a>
              )}
              <a
                href="#faq"
                className="text-xs uppercase tracking-[0.15em] text-[#4F493F] hover:text-[#1B1916] border-b border-transparent hover:border-[#8B6B3E]/55 py-2 whitespace-nowrap shrink-0 transition-colors"
              >
                {ct.nav.faq}
              </a>
            </nav>

            {/* Zone 3: Utility Controls */}
            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth' });
                  window.setTimeout(() => {
                    document.getElementById('catalog-search-input')?.focus();
                  }, 320);
                }}
                aria-label={ct.nav.searchPlaceholder}
                className="p-2 text-[#1B1916] hover:bg-[#E9E2D4] transition-colors cursor-pointer hidden sm:inline-flex"
              >
                <Search className="w-4 h-4" />
              </button>

              <label className="hidden sm:flex items-center gap-1.5 border border-[#D4CBB9] bg-[#FBF9F4] hover:border-[#B9AD96] px-2.5 py-1.5 text-xs transition-colors">
                <Globe className="w-3.5 h-3.5 text-[#6E6659]" aria-hidden="true" />
                <span className="sr-only">{t.common.language}</span>
                <select
                  value={lang}
                  onChange={(e) => handleChangeLang(e.target.value as Language)}
                  className="bg-transparent text-xs outline-none cursor-pointer text-[#1B1916]"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="hidden md:flex items-center border border-[#D4CBB9] bg-[#FBF9F4] hover:border-[#B9AD96] px-2.5 py-1.5 text-xs transition-colors">
                <span className="sr-only">{t.common.currency}</span>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as Currency)}
                  className="bg-transparent font-mono text-xs outline-none cursor-pointer text-[#1B1916]"
                >
                  <option value="EUR">EUR</option>
                  <option value="USD">USD</option>
                  <option value="MAD">MAD</option>
                </select>
              </label>

              <button
                type="button"
                onClick={() => setSavedOpen(true)}
                aria-label={`${t.nav.saved} (${savedIds.length})`}
                className="relative p-2 text-[#1B1916] hover:bg-[#E9E2D4] transition-colors cursor-pointer"
              >
                <Heart className="w-4 h-4" />
                {savedIds.length > 0 && (
                  <span className="absolute -top-0.5 -end-0.5 min-w-[16px] h-4 px-1 bg-[#3D4632] text-[#FBF9F4] text-[10px] font-mono tabular-nums flex items-center justify-center rounded-full">
                    {savedIds.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setBagOpen(true)}
                aria-label={`${t.nav.bag} (${bagCount})`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#1B1916] text-[#FBF9F4] hover:bg-[#3D4632] text-xs whitespace-nowrap transition-colors duration-200 cursor-pointer"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{t.nav.bag}</span>
                <span className="font-mono tabular-nums">({bagCount})</span>
              </button>
            </div>
          </div>

          {/* Whisper-thin reading progress rule */}
          <div aria-hidden="true" className="h-[2px] w-full bg-transparent overflow-hidden pointer-events-none">
            <div
              className="h-full w-full bg-[#8B6B3E]/70 origin-left rtl:origin-right will-change-transform"
              style={{ transform: `scaleX(${scrollProgress})` }}
            />
          </div>

          <ShopMegaMenu
            open={megaOpen}
            focusFirstOnOpen={megaFocusFirst}
            lang={lang}
            currency={currency}
            onClose={closeMega}
            onSelectCollection={(col) => handleSelectCollection(col)}
            onSelectUseArea={(area) => handleSelectUseArea(area)}
            onSelectFilterMode={handleSelectFilterMode}
            onOpenProduct={(id) => {
              const found = CATALOG_BY_ID[id];
              if (found) handleOpenProduct(found);
            }}
          />
        </header>

        <main id="main-content">
          {/* Editorial Hero Section */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-12 lg:pt-16 lg:pb-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-6 space-y-6">
                <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.22em] text-[#3D4632] font-medium">
                  <span aria-hidden="true" className="w-6 h-px bg-[#8B6B3E]" />
                  <span>{t.hero.kicker}</span>
                </div>
                <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.75rem] font-medium text-[#1B1916] leading-[1.06] tracking-tight balance-text">
                  {t.hero.title}
                </h1>
                <p className="text-[15px] sm:text-base text-[#575148] leading-relaxed max-w-xl">
                  {t.hero.subtitle}
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <a
                    href="#collection"
                    className="group inline-flex items-center gap-2.5 px-6 py-3.5 bg-[#1B1916] text-[#FBF9F4] hover:bg-[#3D4632] text-xs uppercase tracking-[0.15em] font-medium transition-colors duration-200 whitespace-nowrap"
                  >
                    <span>{t.hero.primaryCta}</span>
                    <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180 transition-transform duration-200 motion-safe:group-hover:translate-x-0.5 rtl:motion-safe:group-hover:-translate-x-0.5" />
                  </a>
                  <button
                    type="button"
                    onClick={() => setWholesaleOpen(true)}
                    className="px-6 py-3.5 border border-[#1B1916]/80 bg-[#FBF9F4]/80 text-[#1B1916] hover:bg-[#FBF9F4] hover:border-[#1B1916] text-xs uppercase tracking-[0.15em] font-medium transition-colors duration-200 cursor-pointer whitespace-nowrap"
                  >
                    {t.hero.secondaryCta}
                  </button>
                  <button
                    type="button"
                    disabled={loadingVoiceId === 'hero-story'}
                    onClick={() =>
                      playVoice(buildHeroNarration(lang), 'hero-story')
                    }
                    className={`inline-flex items-center gap-2 px-4 py-3 text-xs border transition-colors duration-200 cursor-pointer whitespace-nowrap ${
                      activeVoiceId === 'hero-story'
                        ? 'border-[#3D4632] bg-[#3D4632] text-[#FBF9F4]'
                        : 'border-transparent text-[#3D4632] hover:bg-[#E9E2D4]/75 hover:text-[#1B1916]'
                    }`}
                  >
                    {loadingVoiceId === 'hero-story' ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>{t.product.voiceLoading}</span>
                      </>
                    ) : activeVoiceId === 'hero-story' ? (
                      <>
                        <span aria-hidden="true" className="inline-flex items-end gap-[2px] h-3">
                          <span className="w-[2px] h-full bg-current origin-bottom animate-sound-bar-1" />
                          <span className="w-[2px] h-full bg-current origin-bottom animate-sound-bar-2" />
                          <span className="w-[2px] h-full bg-current origin-bottom animate-sound-bar-3" />
                        </span>
                        <Square className="w-3 h-3 fill-current" />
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
              </div>

              <div className="lg:col-span-6">
                <figure className="bg-[#FBF9F4] p-2.5 sm:p-3 border border-[#DDD4C4] shadow-[0_24px_56px_-26px_rgba(27,25,22,0.22)]">
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#E9E2D4]">
                    <ResponsivePicture
                      base={MEDIA_IMAGE_BASES.hero}
                      alt={t.hero.imageAlt}
                      width={1200}
                      height={896}
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      priority
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <figcaption className="pt-3 pb-1 px-1.5 flex items-center justify-between gap-3 text-[11px] text-[#6E6659]">
                    <span>{showOwnerNotes ? t.hero.imageCaption : ct.catalogUi.customerPhotoNote}</span>
                    <span aria-hidden="true" className="hidden sm:inline font-mono text-[10px] text-[#8B6B3E] shrink-0">
                      MA · ATLAS
                    </span>
                  </figcaption>
                </figure>
              </div>
            </div>

            {/* Full-Width Architectural Fact Strip below the 2-column hero split */}
            <dl className="mt-10 lg:mt-14 grid grid-cols-2 lg:grid-cols-4 bg-[#FBF9F4]/85 border border-[#DDD4C4] divide-y sm:divide-y-0 sm:divide-x divide-[#E8E1D3]">
              <div className="px-5 py-4 sm:px-6">
                <dt className="text-[10px] uppercase tracking-[0.16em] text-[#6E6659]">
                  {ct.catalogUi.heroProductsLabel}
                </dt>
                <dd className="font-display text-2xl sm:text-[26px] text-[#1B1916] mt-1 tabular-nums leading-none">
                  {ct.catalogUi.heroProductsValue.replace('{count}', String(CATALOG.length))}
                </dd>
              </div>
              <div className="px-5 py-4 sm:px-6 lg:col-span-2">
                <dt className="text-[10px] uppercase tracking-[0.16em] text-[#6E6659]">
                  {ct.catalogUi.heroCollectionsLabel.replace('{count}', String(activeCollections.length))}
                </dt>
                <dd className="font-display text-lg sm:text-xl text-[#1B1916] mt-1 leading-snug">
                  {activeCollections.map((c) => ct.collections[c.id]).join(' · ')}
                </dd>
              </div>
              <div className="px-5 py-4 sm:px-6">
                <dt className="text-[10px] uppercase tracking-[0.16em] text-[#6E6659]">
                  {t.stats.languagesLabel}
                </dt>
                <dd className="font-display text-2xl sm:text-[26px] text-[#1B1916] mt-1 tabular-nums leading-none">
                  {t.stats.languagesValue}
                </dd>
              </div>
            </dl>
          </section>

          {/* Section 2: Shop by ritual (4 editorial lookbook portraits) */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16">
            <BotanicalDivider className="mb-12" />
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-9">
              <div>
                <p className="text-[11px] uppercase tracking-[0.22em] text-[#3D4632] font-medium">
                  {ct.ritualTiles.kicker}
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#1B1916] mt-1.5">
                  {ct.ritualTiles.heading}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => handleSelectCollection('all')}
                className="self-start sm:self-auto inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-[#3D4632] hover:text-[#1B1916] border-b border-[#8B6B3E]/45 hover:border-[#1B1916] pb-0.5 transition-colors cursor-pointer"
              >
                <span>{ct.nav.megaViewAll}</span>
                <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180" />
              </button>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {[
                {
                  key: 'face',
                  index: '01',
                  title: ct.ritualTiles.faceTitle,
                  sub: ct.ritualTiles.faceSub,
                  imgBase: SKU_IMAGE_BASES['face-ritual-set'],
                  onClick: () => handleSelectUseArea('face'),
                },
                {
                  key: 'hair',
                  index: '02',
                  title: ct.ritualTiles.hairTitle,
                  sub: ct.ritualTiles.hairSub,
                  imgBase: SKU_IMAGE_BASES['hair-ritual-set'],
                  onClick: () => handleSelectUseArea('hair'),
                },
                {
                  key: 'hammam',
                  index: '03',
                  title: ct.ritualTiles.hammamTitle,
                  sub: ct.ritualTiles.hammamSub,
                  imgBase: SKU_IMAGE_BASES['hammam-ritual-box'],
                  onClick: () => handleSelectCollection('hammam'),
                },
                {
                  key: 'gifts',
                  index: '04',
                  title: ct.ritualTiles.giftsTitle,
                  sub: ct.ritualTiles.giftsSub,
                  imgBase: SKU_IMAGE_BASES['gift-box'],
                  onClick: () => handleSelectCollection('sets'),
                },
              ].map((tile) => (
                <button
                  key={tile.key}
                  type="button"
                  onClick={tile.onClick}
                  className="group text-start bg-[#FBF9F4] border border-[#DDD4C4] hover:border-[#B9AD96] shadow-[0_2px_10px_rgba(27,25,22,0.03)] hover:shadow-[0_16px_36px_-18px_rgba(27,25,22,0.18)] motion-safe:hover:-translate-y-0.5 transition-[transform,box-shadow,border-color] duration-200 overflow-hidden cursor-pointer flex flex-col"
                >
                  <div className="aspect-[4/5] w-full overflow-hidden bg-[#E9E2D4] relative">
                    <ResponsivePicture
                      base={tile.imgBase}
                      alt={tile.title}
                      width={800}
                      height={1000}
                      sizes="(max-width: 1024px) 50vw, 25vw"
                      className="w-full h-full object-cover motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover:scale-[1.04]"
                    />
                  </div>
                  <div className="p-4 sm:p-5 space-y-1.5 flex-1 w-full">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] tracking-[0.14em] text-[#8B6B3E] tabular-nums">
                        {tile.index}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#8B6B3E] rtl:rotate-180 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200" />
                    </div>
                    <h3 className="font-display text-lg sm:text-xl font-medium text-[#1B1916] group-hover:text-[#3D4632] transition-colors">
                      {tile.title}
                    </h3>
                    <p className="text-xs text-[#575148] line-clamp-1">{tile.sub}</p>
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* The Collection (all 5 active collections, config-driven) */}
          <section id="collection" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16 border-t border-[#DDD4C4]">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6">
              <div>
                <p className="text-[11px] uppercase tracking-[0.22em] text-[#3D4632] font-medium">
                  {t.catalog.kicker}
                </p>
                <h2 className="font-display text-3xl sm:text-5xl font-medium text-[#1B1916] mt-1.5">
                  {ct.catalogUi.heading}
                </h2>
                <p className="text-sm text-[#575148] mt-2.5 max-w-2xl leading-relaxed">{ct.catalogUi.subheading}</p>
              </div>
              {currency !== 'EUR' && (
                <p className="text-[11px] text-[#6E6659]">{t.common.estimatedCurrencyNote}</p>
              )}
            </div>

            {/* Row 0: Need Segmented Control + Search/Filter bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3.5">
              <div
                role="group"
                aria-label={ct.useAreas.label}
                className="inline-flex items-center border border-[#D4CBB9] bg-[#FBF9F4] p-0.5 self-start overflow-x-auto max-w-full"
              >
                <span className="hidden sm:inline px-2.5 text-[10px] uppercase tracking-[0.14em] text-[#6E6659] whitespace-nowrap">
                  {ct.useAreas.label}
                </span>
                {(['all', ...activeUseAreas] as (UseArea | 'all')[]).map((area) => (
                  <button
                    key={area}
                    type="button"
                    aria-pressed={activeUseArea === area}
                    onClick={() => handleSelectUseArea(area, false)}
                    className={`px-3 py-1.5 text-xs whitespace-nowrap transition-colors duration-150 cursor-pointer ${
                      activeUseArea === area
                        ? 'bg-[#1B1916] text-[#FBF9F4]'
                        : 'text-[#4F493F] hover:text-[#1B1916] hover:bg-[#F3EEE4]/70'
                    }`}
                  >
                    {ct.useAreas[area]}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <div className="relative flex-1 sm:flex-initial">
                  <Search className="w-4 h-4 text-[#6E6659] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="catalog-search-input"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => handleSearchChange(e.target.value)}
                    placeholder={ct.nav.searchPlaceholder}
                    aria-label={ct.nav.searchPlaceholder}
                    className="w-full sm:w-64 ps-9 pe-8 py-2 bg-[#FBF9F4] border border-[#D4CBB9] text-xs text-[#1B1916] placeholder:text-[#867E70] outline-none focus:border-[#1B1916] transition-colors"
                  />
                  {searchQuery.trim() !== '' && (
                    <button
                      type="button"
                      onClick={() => handleSearchChange('')}
                      aria-label={t.catalog.clearFilters}
                      className="absolute end-2 top-1/2 -translate-y-1/2 p-1 text-[#6E6659] hover:text-[#1B1916] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                {/* Mobile-only Filter & sort button */}
                <button
                  type="button"
                  onClick={() => setFilterSheetOpen(true)}
                  className="sm:hidden inline-flex items-center gap-1.5 px-3 py-2 border border-[#D4CBB9] bg-[#FBF9F4] text-xs text-[#1B1916] whitespace-nowrap cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>{ct.catalogUi.filterAndSort}</span>
                </button>
                {/* Desktop sort */}
                <label className="hidden sm:flex items-center gap-2 border border-[#D4CBB9] bg-[#FBF9F4] hover:border-[#B9AD96] px-3 py-2 text-xs transition-colors">
                  <span className="text-[#6E6659] whitespace-nowrap">{t.catalog.sortLabel}</span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                    className="bg-transparent outline-none cursor-pointer text-[#1B1916]"
                  >
                    <option value="featured">{t.catalog.sortFeatured}</option>
                    <option value="priceAsc">{t.catalog.sortPriceAsc}</option>
                    <option value="priceDesc">{t.catalog.sortPriceDesc}</option>
                    <option value="name">{t.catalog.sortName}</option>
                  </select>
                </label>
              </div>
            </div>

            {/* Row 1: Sticky horizontally scrollable collection tabs (clean typography, zero decorative dots) */}
            <div className="sticky top-16 z-20 -mx-4 px-4 sm:mx-0 sm:px-0 py-2.5 sm:py-3 bg-[#F3EEE4]/94 backdrop-blur-md border-y border-[#DDD4C4]">
              <div
                role="tablist"
                aria-label={ct.nav.megaByType}
                className="flex items-center gap-2 overflow-x-auto snap-x snap-mandatory pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeCollection === 'all' && filterMode === 'all'}
                  onClick={() => handleSelectCollection('all', false)}
                  className={`snap-start shrink-0 px-3.5 py-1.5 sm:px-4 sm:py-2 text-xs font-medium border transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                    activeCollection === 'all' && filterMode === 'all'
                      ? 'bg-[#1B1916] text-[#FBF9F4] border-[#1B1916]'
                      : 'bg-[#FBF9F4] text-[#4F493F] border-[#D4CBB9] hover:border-[#1B1916] hover:text-[#1B1916]'
                  }`}
                >
                  {ct.collections.all}
                </button>
                {activeCollections.map((col) => (
                  <button
                    key={col.id}
                    type="button"
                    role="tab"
                    aria-selected={activeCollection === col.id}
                    onClick={() => handleSelectCollection(col.id, false)}
                    className={`snap-start shrink-0 px-3.5 py-1.5 sm:px-4 sm:py-2 text-xs font-medium border transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                      activeCollection === col.id
                        ? 'bg-[#1B1916] text-[#FBF9F4] border-[#1B1916]'
                        : 'bg-[#FBF9F4] text-[#4F493F] border-[#D4CBB9] hover:border-[#1B1916] hover:text-[#1B1916]'
                    }`}
                  >
                    {ct.collections[col.id]}
                  </button>
                ))}
              </div>
            </div>

            {/* Row 2: Oils sub-filters (desktop only — on mobile inside Filter & sort sheet) */}
            {activeCollection === 'oils' && (
              <div className="hidden sm:flex flex-wrap items-center gap-2 pt-3.5">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    aria-pressed={activeCategory === cat}
                    onClick={() => setActiveCategory(cat)}
                    className={`px-3.5 py-1.5 text-xs border transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                      activeCategory === cat
                        ? 'bg-[#3D4632] text-[#FBF9F4] border-[#3D4632]'
                        : 'bg-[#FBF9F4] text-[#4F493F] border-[#D4CBB9] hover:border-[#1B1916] hover:text-[#1B1916]'
                    }`}
                  >
                    {t.catalog.categories[cat]}
                  </button>
                ))}
              </div>
            )}

            <div className="py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#6E6659]">
              <span className="font-mono tabular-nums">
                {ct.catalogUi.resultsCount
                  .replace('{shown}', String(Math.min(visibleCount, filteredProducts.length)))
                  .replace('{total}', String(filteredProducts.length))}
              </span>
              {(activeCollection !== 'all' ||
                activeUseArea !== 'all' ||
                activeCategory !== 'all' ||
                filterMode !== 'all' ||
                searchQuery.trim() !== '') && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveCollection('all');
                    setActiveUseArea('all');
                    setActiveCategory('all');
                    setFilterMode('all');
                    handleSearchChange('');
                    syncUrl({ hash: '#collection', q: '' }, false);
                  }}
                  className="text-[#3D4632] hover:text-[#1B1916] underline underline-offset-4 cursor-pointer"
                >
                  {t.catalog.clearFilters}
                </button>
              )}
            </div>

            {filteredProducts.length === 0 ? (
              <div className="py-16 text-center bg-[#FBF9F4] border border-[#DDD4C4]">
                <p className="text-sm text-[#575148]">{t.catalog.noResults}</p>
                <button
                  type="button"
                  onClick={() => {
                    setActiveCollection('all');
                    setActiveUseArea('all');
                    setActiveCategory('all');
                    setFilterMode('all');
                    handleSearchChange('');
                    syncUrl({ hash: '#collection', q: '' }, false);
                  }}
                  className="mt-4 px-5 py-2.5 border border-[#1B1916] bg-[#FBF9F4] hover:bg-[#1B1916] hover:text-[#FBF9F4] text-xs uppercase tracking-[0.12em] transition-colors cursor-pointer"
                >
                  {t.catalog.clearFilters}
                </button>
              </div>
            ) : (
              <>
              <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
                {filteredProducts.slice(0, visibleCount).map((product) => {
                  const firstAvailable = product.variants.find((v) => v.inStock);
                  const minPrice = getStartingPriceEur(product);
                  const saved = savedIds.includes(product.id);
                  const href = `?lang=${lang}#/product/${encodeURIComponent(product.slug)}`;
                  const isAdded = addedCardId === product.id;
                  const setSavings = isSetProduct(product) ? getDisplaySetSavingsEur(product) : 0;
                  // Maximum 1 quiet tag per card: Set savings (>= €3) -> New -> Best seller
                  const badgeLabel =
                    setSavings >= 3
                      ? ct.catalogUi.badgeSave.replace(
                          '{amount}',
                          formatPrice(setSavings, currency, lang).replace(/\.00\b/, '')
                        )
                      : product.isNew
                        ? ct.catalogUi.badgeNew
                        : product.isBestSeller
                          ? ct.catalogUi.badgeBestSeller
                          : null;

                  return (
                    <article
                      key={product.id}
                      className="group bg-[#FBF9F4] border border-[#DDD4C4] flex flex-col justify-between shadow-[0_2px_10px_rgba(27,25,22,0.03)] hover:border-[#B9AD96] hover:shadow-[0_16px_36px_-18px_rgba(27,25,22,0.18)] motion-safe:hover:-translate-y-0.5 transition-[transform,box-shadow,border-color] duration-200"
                    >
                      <div className="relative">
                        <div className="relative">
                          <OilImageFrame
                            oil={product}
                            alt={product.name[lang]}
                            lang={lang}
                            aspectClass="aspect-[4/5]"
                            showIndex={false}
                            showPreviewTag={false}
                          />
                          {badgeLabel && (
                            <span
                              className={`absolute top-2.5 start-2.5 z-10 pointer-events-none px-2.5 py-0.5 text-[10px] font-medium tracking-wide border ${
                                setSavings >= 3
                                  ? 'bg-[#3D4632] text-[#FBF9F4] border-[#3D4632]'
                                  : 'bg-[#FBF9F4]/92 backdrop-blur-xs text-[#1B1916] border-[#DDD4C4]'
                              }`}
                            >
                              {badgeLabel}
                            </span>
                          )}
                          <FavoriteButton
                            productId={product.id}
                            productName={product.name[lang]}
                            isSaved={saved}
                            lang={lang}
                            onToggle={toggleSave}
                            className="absolute top-2.5 end-2.5 z-20"
                          />
                        </div>

                        <div className="p-3.5 sm:p-4 space-y-1.5">
                          <p className="text-[10px] uppercase tracking-[0.14em] text-[#6E6659] truncate">
                            {isOilProduct(product)
                              ? t.formulationLabels[product.formulationType]
                              : ct.collections[product.collection || 'oils']}
                          </p>

                          <h3 className="font-display text-lg sm:text-[21px] font-medium text-[#1B1916] leading-snug">
                            <a
                              href={href}
                              onClick={(e) => {
                                e.preventDefault();
                                handleOpenProduct(product);
                              }}
                              className="hover:text-[#3D4632] transition-colors after:absolute after:inset-0 after:z-10 focus-visible:outline-none focus-visible:underline"
                            >
                              {product.name[lang]}
                            </a>
                          </h3>

                          <p className="text-xs text-[#575148] line-clamp-1 leading-relaxed">
                            {product.subtitle[lang]}
                          </p>
                        </div>
                      </div>

                      <div className="relative z-20 px-3.5 pb-3.5 sm:px-4 sm:pb-4 pt-3 border-t border-[#ECE5D8] flex items-center justify-between gap-2">
                        <div>
                          <div className="font-mono text-xs sm:text-sm font-medium text-[#1B1916] tabular-nums">
                            <span className="text-[10px] font-sans text-[#6E6659] me-1">{ct.catalogUi.fromPrice}</span>
                            <bdi dir="ltr">{formatPrice(minPrice, currency, lang)}</bdi>
                          </div>
                          <div className={`text-[10px] mt-0.5 ${firstAvailable ? 'text-[#3D4632]' : 'text-[#8F342A]'}`}>
                            {firstAvailable ? firstAvailable.size : t.catalog.outOfStock}
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={!firstAvailable}
                          onClick={() =>
                            firstAvailable &&
                            addToCart(product, firstAvailable.size, firstAvailable.priceEur, false)
                          }
                          className={`px-3 sm:px-3.5 py-2 text-[11px] font-medium transition-colors duration-150 flex items-center gap-1 cursor-pointer shrink-0 disabled:bg-[#C3B9A6] disabled:text-[#FBF9F4] disabled:cursor-not-allowed ${
                            isAdded
                              ? 'bg-[#3D4632] text-[#FBF9F4]'
                              : 'bg-[#1B1916] text-[#FBF9F4] hover:bg-[#3D4632]'
                          }`}
                        >
                          {isAdded ? <Check className="w-3 h-3" /> : null}
                          <span>{isAdded ? t.catalog.added : t.catalog.quickAdd}</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
              {filteredProducts.length > visibleCount && (
                <div className="mt-10 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + 12)}
                    className="px-8 py-3.5 border border-[#1B1916] bg-[#FBF9F4] text-[#1B1916] hover:bg-[#1B1916] hover:text-[#FBF9F4] text-xs uppercase tracking-[0.15em] font-medium transition-colors duration-200 cursor-pointer"
                  >
                    {ct.catalogUi.showMore.replace(
                      '{remaining}',
                      String(filteredProducts.length - visibleCount)
                    )}
                  </button>
                </div>
              )}
              </>
            )}
          </section>

          {/* Section 4: The Hammam Ritual (4-step editorial band on carved tadelakt sandstone) */}
          <section className="w-full surface-tadelakt border-y border-[#D6CCB9]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-22">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
                <div className="max-w-2xl">
                  <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.22em] text-[#3D4632] font-medium">
                    <span aria-hidden="true" className="w-6 h-px bg-[#8B6B3E]" />
                    <span>{ct.hammamBand.kicker}</span>
                  </div>
                  <h2 className="font-display text-3xl sm:text-5xl font-medium text-[#1B1916] mt-2">
                    {ct.hammamBand.heading}
                  </h2>
                  <p className="text-sm text-[#575148] mt-3 leading-relaxed">
                    {ct.hammamBand.intro}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const box = CATALOG_BY_ID['hammam-ritual-box'];
                    if (box) handleOpenProduct(box);
                  }}
                  className="group self-start md:self-auto shrink-0 inline-flex items-center gap-2 px-6 py-3.5 bg-[#1B1916] text-[#FBF9F4] hover:bg-[#3D4632] text-xs uppercase tracking-[0.15em] font-medium transition-colors duration-200 cursor-pointer"
                >
                  <span>{ct.hammamBand.cta}</span>
                  <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180 transition-transform duration-200 motion-safe:group-hover:translate-x-0.5" />
                </button>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                {ct.hammamBand.steps.map((step) => {
                  const target = CATALOG_BY_ID[step.productId];
                  const thumbBase = SKU_IMAGE_BASES[step.productId];
                  return (
                    <article
                      key={step.number}
                      className="relative group bg-[#FBF9F4] border border-[#D8CEBC] hover:border-[#B9AD96] shadow-[0_4px_14px_rgba(27,25,22,0.04)] hover:shadow-[0_16px_36px_-18px_rgba(27,25,22,0.18)] motion-safe:hover:-translate-y-0.5 transition-[transform,box-shadow,border-color] duration-200 flex flex-col"
                    >
                      {target && (
                        <FavoriteButton
                          productId={target.id}
                          productName={target.name[lang]}
                          isSaved={savedIds.includes(target.id)}
                          lang={lang}
                          onToggle={toggleSave}
                          className="absolute top-2.5 end-2.5 z-20"
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => target && handleOpenProduct(target)}
                        className="w-full h-full text-start flex flex-col cursor-pointer"
                      >
                        <div className="aspect-[4/5] w-full overflow-hidden bg-[#E9E2D4] relative">
                          {thumbBase && (
                            <ResponsivePicture
                              base={thumbBase}
                              alt={step.title}
                              width={800}
                              height={1000}
                              sizes="(max-width: 1024px) 50vw, 25vw"
                              className="w-full h-full object-cover motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover:scale-[1.04]"
                            />
                          )}
                          <span className="absolute top-2.5 start-2.5 px-2.5 py-0.5 bg-[#FBF9F4]/94 border border-[#D8CEBC] font-mono text-[11px] tabular-nums text-[#8B6B3E] font-medium">
                            {step.number}
                          </span>
                        </div>
                        <div className="p-4 sm:p-5 space-y-1.5 flex-1">
                          <h3 className="font-display text-lg sm:text-xl font-medium text-[#1B1916] group-hover:text-[#3D4632] transition-colors">
                            {step.title}
                          </h3>
                          <p className="text-xs text-[#575148] leading-relaxed">{step.text}</p>
                        </div>
                      </button>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Origins & Standards (Honest Framing) — extended with Our Atlas 3 landscapes */}
          <section id="cooperative" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <div className="lg:col-span-5 space-y-5">
                <figure className="bg-[#FBF9F4] p-2.5 border border-[#DDD4C4] shadow-[0_14px_34px_-22px_rgba(27,25,22,0.18)] overflow-hidden">
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#E9E2D4]">
                    <ResponsivePicture
                      base={USER_ATTACHED_BASES.courtyardShowcase}
                      alt={t.hero.imageAlt}
                      width={1200}
                      height={670}
                      sizes="(max-width: 1024px) 100vw, 42vw"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <figcaption className="pt-2.5 pb-1 px-1 text-[11px] text-[#6E6659]">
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
                <figure className="bg-[#FBF9F4] p-2.5 border border-[#DDD4C4] shadow-[0_14px_34px_-22px_rgba(27,25,22,0.16)] overflow-hidden">
                  <div className="aspect-[16/10] w-full overflow-hidden bg-[#E9E2D4]">
                    <ResponsivePicture
                      base={MEDIA_IMAGE_BASES.cooperative}
                      alt={t.cooperative.heading}
                      width={1200}
                      height={750}
                      sizes="(max-width: 1024px) 100vw, 42vw"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <figcaption className="pt-2.5 pb-1 px-1 text-[11px] text-[#6E6659]">
                    {t.cooperative.photoDisclosure}
                  </figcaption>
                </figure>
              </div>
              <div className="lg:col-span-7 space-y-6">
                <div>
                  <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.22em] text-[#3D4632] font-medium">
                    <span aria-hidden="true" className="w-6 h-px bg-[#8B6B3E]" />
                    <span>{t.cooperative.kicker}</span>
                  </div>
                  <h2 className="font-display text-3xl sm:text-5xl font-medium text-[#1B1916] mt-2">
                    {t.cooperative.heading}
                  </h2>
                  <p className="text-[15px] text-[#575148] mt-3.5 leading-relaxed max-w-2xl">
                    {t.cooperative.body}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                  {t.cooperative.pillars.map((p) => (
                    <div
                      key={p.number}
                      className="bg-[#FBF9F4] border border-[#DDD4C4] p-5 space-y-2.5 shadow-[0_2px_10px_rgba(27,25,22,0.03)]"
                    >
                      <div className="flex items-center justify-between border-b border-[#ECE5D8] pb-2">
                        <span className="font-mono text-xs text-[#8B6B3E] tabular-nums">{p.number}</span>
                        <span aria-hidden="true" className="w-4 h-px bg-[#8B6B3E]/50" />
                      </div>
                      <h3 className="font-display text-xl text-[#1B1916] leading-snug">{p.title}</h3>
                      <p className="text-xs text-[#575148] leading-relaxed">{p.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Our Atlas: 3 Documentary Origin Cards */}
            <div className="mt-16 pt-12">
              <BotanicalDivider className="mb-12" />
              <div className="mb-9 max-w-2xl">
                <p className="text-[11px] uppercase tracking-[0.22em] text-[#3D4632] font-medium">
                  {ct.ourAtlas.kicker}
                </p>
                <h3 className="font-display text-3xl sm:text-4xl font-medium text-[#1B1916] mt-1.5">
                  {ct.ourAtlas.heading}
                </h3>
                <p className="text-sm text-[#575148] mt-2 leading-relaxed">
                  {ct.ourAtlas.subheading}
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {ct.ourAtlas.origins.map((origin, idx) => {
                  const imgBase =
                    idx === 0
                      ? ORIGIN_IMAGE_BASES.dades
                      : idx === 1
                        ? ORIGIN_IMAGE_BASES.moulouya
                        : ORIGIN_IMAGE_BASES.argan;
                  const target = CATALOG_BY_ID[origin.productId];
                  return (
                    <article
                      key={origin.productId}
                      className="relative group bg-[#FBF9F4] border border-[#DDD4C4] hover:border-[#B9AD96] shadow-[0_2px_10px_rgba(27,25,22,0.03)] hover:shadow-[0_16px_36px_-18px_rgba(27,25,22,0.18)] motion-safe:hover:-translate-y-0.5 transition-[transform,box-shadow,border-color] duration-200 overflow-hidden flex flex-col"
                    >
                      {target && (
                        <FavoriteButton
                          productId={target.id}
                          productName={target.name[lang]}
                          isSaved={savedIds.includes(target.id)}
                          lang={lang}
                          onToggle={toggleSave}
                          className="absolute top-2.5 end-2.5 z-20"
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => target && handleOpenProduct(target)}
                        className="w-full h-full text-start flex flex-col cursor-pointer"
                      >
                        <div className="aspect-[3/2] w-full overflow-hidden bg-[#E9E2D4]">
                          <ResponsivePicture
                            base={imgBase}
                            alt={origin.title}
                            width={800}
                            height={533}
                            sizes="(max-width: 768px) 100vw, 33vw"
                            className="w-full h-full object-cover motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover:scale-[1.04]"
                          />
                        </div>
                        <div className="p-5 space-y-2 flex-1 flex flex-col justify-between">
                          <div className="space-y-1.5">
                            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#8B6B3E]">
                              {origin.region}
                            </p>
                            <h4 className="font-display text-xl sm:text-2xl text-[#1B1916] group-hover:text-[#3D4632] transition-colors flex items-center justify-between gap-2">
                              <span>{origin.title}</span>
                              <ArrowRight className="w-4 h-4 text-[#8B6B3E] rtl:rotate-180 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 shrink-0" />
                            </h4>
                            <p className="text-xs text-[#575148] leading-relaxed">{origin.note}</p>
                          </div>
                        </div>
                      </button>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Optional Lazy-Loaded Atelier (hidden from customers when SHOW_OWNER_NOTES is false) */}
          {showOwnerNotes && (
            <Suspense
              fallback={
                <div className="py-16 text-center text-xs text-[#6E6659] border-y border-[#DDD4C4]">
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
          )}

          {/* Honest FAQ */}
          <section id="faq" className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
            <BotanicalDivider className="mb-12" />
            <div className="text-center mb-10">
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#3D4632] font-medium">
                {t.faq.kicker}
              </p>
              <h2 className="font-display text-3xl sm:text-5xl font-medium text-[#1B1916] mt-2">
                {t.faq.heading}
              </h2>
              <p className="text-sm text-[#575148] mt-2.5 max-w-xl mx-auto">{t.faq.subtitle}</p>
              <button
                type="button"
                onClick={() => setAdvisorOpen(true)}
                className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 text-xs uppercase tracking-[0.14em] border border-[#1B1916] bg-[#FBF9F4] text-[#1B1916] hover:bg-[#1B1916] hover:text-[#FBF9F4] transition-colors duration-200 cursor-pointer"
              >
                {t.nav.advisor}
              </button>
            </div>

            <div className="bg-[#FBF9F4] divide-y divide-[#E8E1D3] border border-[#DDD4C4] shadow-[0_8px_28px_-20px_rgba(27,25,22,0.14)]">
              {[...t.faq.items, ...ct.extraFaq].map((item, idx) => {
                const open = openFaqIdx === idx;
                return (
                  <div key={idx}>
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(open ? null : idx)}
                      aria-expanded={open}
                      className="w-full px-6 py-4.5 text-start flex items-center justify-between gap-4 hover:bg-[#F3EEE4]/65 transition-colors cursor-pointer"
                    >
                      <span className="font-display text-xl text-[#1B1916] leading-snug">{item.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-[#8B6B3E] shrink-0 transition-transform duration-200 ${
                          open ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {open && (
                      <div className="px-6 pb-5 pt-0.5 text-sm text-[#575148] leading-relaxed">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </main>

        {/* Footer on deep warm obsidian-cedar with delicate antique brass trim */}
        <footer className="bg-[#1A1916] text-[#F3EEE4] border-t border-[#8B6B3E]/35">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <div className={`grid grid-cols-1 sm:grid-cols-2 ${showOwnerNotes ? 'lg:grid-cols-4' : 'lg:grid-cols-3'} gap-10 pb-12 border-b border-[#2F2D27]`}>
              <div className="space-y-3.5">
                <div className="flex items-center gap-2.5">
                  <AtlasEmblem className="w-6 h-5 text-[#C9B382]" />
                  <span className="font-display text-2xl font-medium tracking-tight text-[#FBF9F4]">
                    AtlasBotany
                  </span>
                </div>
                <p className="text-xs text-[#C1B9AA] leading-relaxed max-w-xs">{t.footer.tagline}</p>
              </div>

              <div>
                <h3 className="text-[11px] uppercase tracking-[0.18em] text-[#C9B382] mb-3.5">
                  {ct.footerShopHeading}
                </h3>
                <ul className="space-y-2.5 text-xs text-[#DCD5C8]">
                  {activeCollections.map((col) => (
                    <li key={col.id}>
                      <button
                        type="button"
                        onClick={() => handleSelectCollection(col.id)}
                        className="hover:text-[#FBF9F4] transition-colors cursor-pointer"
                      >
                        {ct.collections[col.id]}
                      </button>
                    </li>
                  ))}
                  <li>
                    <button type="button" onClick={() => setAdvisorOpen(true)} className="hover:text-[#FBF9F4] transition-colors cursor-pointer">
                      {t.nav.advisor}
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => setWholesaleOpen(true)} className="hover:text-[#FBF9F4] transition-colors cursor-pointer">
                      {t.footer.wholesaleLink}
                    </button>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="text-[11px] uppercase tracking-[0.18em] text-[#C9B382] mb-3.5">
                  {t.footer.colPolicies}
                </h3>
                <ul className="space-y-2.5 text-xs text-[#DCD5C8]">
                  {POLICY_IDS.map((id) => (
                    <li key={id}>
                      <button
                        type="button"
                        onClick={() => setActivePolicy(id)}
                        className="hover:text-[#FBF9F4] transition-colors cursor-pointer"
                      >
                        {t.policies[id].title}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              {showOwnerNotes && (
                <div>
                  <h3 className="text-[11px] uppercase tracking-[0.18em] text-[#C9B382] mb-3.5">
                    {t.footer.colAiGeo}
                  </h3>
                  <ul className="space-y-2.5 text-xs text-[#DCD5C8]">
                    <li>
                      <button type="button" onClick={() => setSchemaOpen(true)} className="hover:text-[#FBF9F4] transition-colors cursor-pointer">
                        {t.footer.aiDirectoryTitle}
                      </button>
                    </li>
                    <li><a href="/llms.txt" target="_blank" rel="noopener noreferrer" className="hover:text-[#FBF9F4] transition-colors">/llms.txt</a></li>
                    <li><a href="/api/catalog.json" target="_blank" rel="noopener noreferrer" className="hover:text-[#FBF9F4] transition-colors">/api/catalog.json</a></li>
                    <li><a href="/api/schema.json" target="_blank" rel="noopener noreferrer" className="hover:text-[#FBF9F4] transition-colors">/api/schema.json</a></li>
                  </ul>
                </div>
              )}
            </div>

            <div className="pt-7 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-[#A29A8C]">
              <span>{t.footer.rights}</span>
              <span>{t.footer.location}</span>
            </div>
          </div>
        </footer>

        {/* Subtle non-blocking Bag Confirmation Toast */}
        {bagToast && !bagOpen && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-5 end-5 z-40 max-w-xs sm:max-w-sm bg-[#1B1916] text-[#FBF9F4] border border-[#8B6B3E]/40 shadow-[0_18px_40px_rgba(27,25,22,0.28)] px-4 py-3 flex items-center gap-3 animate-modal-in"
          >
            <span className="w-6 h-6 rounded-full bg-[#3D4632] text-[#FBF9F4] flex items-center justify-center shrink-0">
              <Check className="w-3.5 h-3.5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium truncate">{bagToast.name}</p>
              <p className="text-[11px] text-[#C8BEAC] truncate">
                <bdi dir="ltr">{bagToast.size}</bdi> · {t.catalog.added}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setBagToast(null);
                setBagOpen(true);
              }}
              className="shrink-0 px-2.5 py-1.5 text-[11px] uppercase tracking-[0.12em] bg-[#FBF9F4] text-[#1B1916] hover:bg-[#E9E2D4] font-medium transition-colors cursor-pointer"
            >
              {t.nav.bag}
            </button>
          </div>
        )}

        {/* Quiet Floating Back-to-Top Affordance */}
        {showScrollTop && !hasAnyModalOpen && (
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="Scroll to top"
            className="fixed bottom-5 start-5 z-30 w-10 h-10 bg-[#FBF9F4]/94 backdrop-blur-xs border border-[#D4CBB9] text-[#1B1916] hover:bg-[#1B1916] hover:text-[#FBF9F4] hover:border-[#1B1916] shadow-[0_8px_22px_rgba(27,25,22,0.12)] flex items-center justify-center transition-colors duration-200 cursor-pointer"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Accessible Dialogs & Drawers rendered outside inert #app-main-shell */}
      <ProductDetailModal
        product={selectedOil}
        lang={lang}
        currency={currency}
        isSaved={selectedOil ? savedIds.includes(selectedOil.id) : false}
        savedIds={savedIds}
        onToggleSave={toggleSave}
        onClose={handleCloseOil}
        onAddToCart={addToCart}
        onOpenProduct={handleOpenProduct}
      />

      <CartDrawer
        open={bagOpen}
        items={cart}
        lang={lang}
        currency={currency}
        savedIds={savedIds}
        onToggleSave={toggleSave}
        onClose={() => setBagOpen(false)}
        onUpdateQty={updateCartQty}
        onRemoveItem={removeCartItem}
        onClearCart={() => setCart([])}
        onAddToCart={addToCart}
        onOpenProduct={handleOpenProduct}
      />

      <SavedDrawer
        open={savedOpen}
        onClose={() => setSavedOpen(false)}
        savedItems={savedOils}
        lang={lang}
        currency={currency}
        onRemove={toggleSave}
        onOpenProduct={(p) => handleOpenProduct(p)}
      />

      <MobileMenuDrawer
        open={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        lang={lang}
        currency={currency}
        savedCount={savedIds.length}
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        onSelectCollection={(col) => handleSelectCollection(col)}
        onSelectUseArea={(area) => handleSelectUseArea(area)}
        onChangeLang={handleChangeLang}
        onChangeCurrency={setCurrency}
        onOpenSaved={() => setSavedOpen(true)}
        onOpenAdvisor={() => setAdvisorOpen(true)}
        onOpenWholesale={() => setWholesaleOpen(true)}
        onOpenPolicy={(id) => setActivePolicy(id)}
      />

      {/* Mobile Filter & Sort Sheet */}
      <AccessibleDialog
        open={filterSheetOpen}
        onClose={() => setFilterSheetOpen(false)}
        variant="drawer-end"
        maxWidthClass="max-w-xs"
        ariaLabel={ct.catalogUi.filterAndSort}
      >
        <div className="px-5 py-4 bg-[#FBF9F4] border-b border-[#DDD4C4] flex items-center justify-between">
          <h2 className="font-display text-2xl text-[#1B1916]">{ct.catalogUi.filterAndSort}</h2>
          <button
            type="button"
            onClick={() => setFilterSheetOpen(false)}
            aria-label={t.common.close}
            className="p-2 text-[#575148] hover:text-[#1B1916] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          <div className="space-y-2">
            <label htmlFor="mobile-sort" className="text-[11px] uppercase tracking-[0.14em] text-[#6E6659] block">
              {t.catalog.sortLabel}
            </label>
            <select
              id="mobile-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="w-full px-3 py-2.5 bg-[#FBF9F4] border border-[#D4CBB9] text-xs outline-none focus:border-[#1B1916]"
            >
              <option value="featured">{t.catalog.sortFeatured}</option>
              <option value="priceAsc">{t.catalog.sortPriceAsc}</option>
              <option value="priceDesc">{t.catalog.sortPriceDesc}</option>
              <option value="name">{t.catalog.sortName}</option>
            </select>
          </div>
          {activeCollection === 'oils' && (
            <div className="space-y-2">
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#6E6659]">
                {ct.collections.oils}
              </p>
              <div className="grid grid-cols-2 gap-2">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={`px-3 py-2 text-xs border transition-colors cursor-pointer ${
                      activeCategory === cat
                        ? 'bg-[#3D4632] text-[#FBF9F4] border-[#3D4632]'
                        : 'bg-[#FBF9F4] text-[#4F493F] border-[#D4CBB9]'
                    }`}
                  >
                    {t.catalog.categories[cat]}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="p-5 bg-[#FBF9F4] border-t border-[#DDD4C4]">
          <button
            type="button"
            onClick={() => setFilterSheetOpen(false)}
            className="w-full py-3 bg-[#1B1916] hover:bg-[#3D4632] text-[#FBF9F4] text-xs uppercase tracking-[0.14em] transition-colors cursor-pointer"
          >
            {ct.catalogUi.applyFilters} ({filteredProducts.length})
          </button>
        </div>
      </AccessibleDialog>

      <Suspense fallback={null}>
        {advisorOpen && (
          <AdvisorDrawer
            open={advisorOpen}
            onClose={() => setAdvisorOpen(false)}
            lang={lang}
            onOpenProduct={handleOpenProduct}
          />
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
