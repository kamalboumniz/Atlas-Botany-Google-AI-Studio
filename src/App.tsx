import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  Globe,
  Heart,
  Menu,
  RefreshCw,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  CATALOG,
  CATALOG_BY_ID,
  getActiveCollections,
  getActiveUseAreas,
  getCollectionMeta,
  getDisplaySetSavingsEur,
  getStartingPriceEur,
  isOilProduct,
  isSetProduct,
  migrateCartItems,
} from './data/catalog';
import { CATALOG_TRANSLATIONS } from './data/translationsCatalog';
import { MEDIA_IMAGE_BASES, ORIGIN_IMAGE_BASES, SKU_IMAGE_BASES, USER_ATTACHED_BASES } from './data/assets';
import { formatPrice, LANGUAGES, TRANSLATIONS } from './data/translations';
import { buildAtlasBotanyJsonLd, buildHomePath, buildProductPath } from './utils/seoSchema';
import { isShowOwnerNotesEnabled } from './utils/featureFlags';
import { ambientEngine } from './utils/ambientAudio';
import { buildHeroNarration } from './utils/voiceNarration';
import { buildClientUrl, ensureLanguageFontLoaded, parseRouteFromLocation } from './hooks/useUrlSync';
import { useVoiceNarration } from './hooks/useVoiceNarration';
import { AtlasEmblem, OilImageFrame, ResponsivePicture } from './components/BotanicalVisual';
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

function normalizeForSearch(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function getOrAssignHeroCtaVariant(): 'A' | 'B' {
  if (typeof window === 'undefined') return 'A';
  try {
    const existing = localStorage.getItem('atlasbotany_hero_cta_variant');
    if (existing === 'A' || existing === 'B') return existing;
    const assigned: 'A' | 'B' = Math.random() < 0.5 ? 'A' : 'B';
    localStorage.setItem('atlasbotany_hero_cta_variant', assigned);
    return assigned;
  } catch {
    return 'A';
  }
}

function DialogLoadingSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-50 bg-[#181816]/35 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md bg-[#FAF9F7] border border-[#E4E0D8] p-6 space-y-4 motion-safe:animate-pulse">
        <div className="h-6 w-2/3 bg-[#E4E0D8]" />
        <div className="h-4 w-full bg-[#ECE8DF]" />
        <div className="h-4 w-5/6 bg-[#ECE8DF]" />
        <div className="h-10 w-full bg-[#E4E0D8]" />
        <span className="sr-only">Loading dialog</span>
      </div>
    </div>
  );
}

const POLICY_IDS: PolicyId[] = ['contact', 'privacy', 'shipping', 'returns', 'terms'];

export default function App() {
  const initialRoute = useMemo(() => parseRouteFromLocation(), []);
  const [lang, setLang] = useState<Language>(initialRoute.lang);
  const [heroCtaVariant] = useState<'A' | 'B'>(getOrAssignHeroCtaVariant);
  const [currency, setCurrency] = useState<Currency>(() => {
    try {
      const saved = localStorage.getItem('atlasbotany_currency');
      if (saved === 'EUR' || saved === 'USD' || saved === 'GBP' || saved === 'MAD') return saved;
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
  const [activeCollection, setActiveCollection] = useState<CollectionId | 'all'>(initialRoute.collection);
  const [activeUseArea, setActiveUseArea] = useState<UseArea | 'all'>(initialRoute.useArea);
  const [activeCategory, setActiveCategory] = useState<OilCategory | 'all'>('all');
  const [filterMode, setFilterMode] = useState<'all' | 'bestSeller' | 'new'>('all');
  const [searchQuery, setSearchQuery] = useState(initialRoute.query);
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState(initialRoute.query);
  const [sortBy, setSortBy] = useState<'featured' | 'priceAsc' | 'priceDesc' | 'name'>('featured');
  const [visibleCount, setVisibleCount] = useState(12);
  const [selectedOil, setSelectedOil] = useState<CatalogProduct | null>(initialRoute.product);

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
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);

  // Audio state
  const [ambientPlaying, setAmbientPlaying] = useState(false);
  const {
    activeVoiceId,
    loadingVoiceId,
    voiceError,
    audioMuted,
    toggleAudioMuted,
    playVoice,
    stopVoice,
    retryVoice,
  } = useVoiceNarration(lang);

  const addedCardTimerRef = useRef<number | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);
  const shopBtnRef = useRef<HTMLButtonElement | null>(null);
  const hoverOpenedAtRef = useRef<number>(0);
  const megaLeaveTimerRef = useRef<number | null>(null);

  // Debounce catalog search query (280ms) for smoother typing and INP
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    return () => {
      if (addedCardTimerRef.current !== null) {
        window.clearTimeout(addedCardTimerRef.current);
        addedCardTimerRef.current = null;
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

  // Helper to sync real crawlable path URLs without reloading
  const syncUrl = useCallback(
    (
      next: {
        lang?: Language;
        oil?: CatalogProduct | null;
        collection?: CollectionId | 'all';
        useArea?: UseArea | 'all';
        q?: string;
        anchor?: string;
      },
      replace = false
    ) => {
      if (typeof window === 'undefined') return;
      const nextUrl = buildClientUrl({
        lang: next.lang !== undefined ? next.lang : lang,
        product: next.oil !== undefined ? next.oil : selectedOil,
        collection: next.collection !== undefined ? next.collection : activeCollection,
        useArea: next.useArea !== undefined ? next.useArea : activeUseArea,
        query: next.q !== undefined ? next.q : searchQuery,
        anchor: next.anchor,
      });
      if (replace) window.history.replaceState({}, '', nextUrl);
      else window.history.pushState({}, '', nextUrl);
    },
    [lang, selectedOil, activeCollection, activeUseArea, searchQuery]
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

  // Migrate legacy #/product/, #/shop/, #/need/, or ?oil= URLs on first load & scroll when collection deep-linked
  useEffect(() => {
    if (initialRoute.shouldReplaceLegacyHash) {
      const nextUrl = buildClientUrl({
        lang: initialRoute.lang,
        product: initialRoute.product,
        collection: initialRoute.collection,
        useArea: initialRoute.useArea,
        query: initialRoute.query,
      });
      window.history.replaceState({}, '', nextUrl);
    }
    if (initialRoute.collection !== 'all' || initialRoute.useArea !== 'all') {
      scrollToCollection();
    }
  }, [initialRoute, scrollToCollection]);

  // Reset pagination whenever filters, search, or sort change
  useEffect(() => {
    setVisibleCount(12);
  }, [activeCollection, activeUseArea, activeCategory, filterMode, debouncedSearchQuery, sortBy]);

  // Popstate & hashchange listener so Browser Back/Forward stays in sync with modal & filters
  useEffect(() => {
    const syncFromLocation = () => {
      const next = parseRouteFromLocation();
      setLang(next.lang);
      setSelectedOil(next.product);
      setActiveCollection(next.collection);
      setActiveUseArea(next.useArea);
      setSearchQuery(next.query);
      setDebouncedSearchQuery(next.query);
      if (next.collection !== 'all' || next.useArea !== 'all') {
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

  // Keep <html lang/dir>, <title>, on-demand fonts, and client JSON-LD synchronized
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
    ensureLanguageFontLoaded(lang);
    document.title = selectedOil ? `${selectedOil.name[lang]} — AtlasBotany` : t.seoTitle;
    const jsonScript = document.getElementById('atlasbotany-jsonld');
    if (jsonScript) {
      jsonScript.textContent = JSON.stringify(
        buildAtlasBotanyJsonLd(
          lang,
          window.location.origin,
          selectedOil,
          activeCollection === 'all' ? null : activeCollection,
          activeUseArea === 'all' ? null : activeUseArea
        )
      );
    }
  }, [lang, isRtl, selectedOil, activeCollection, activeUseArea, t.seoTitle]);

  const handleChangeLang = (nextLang: Language) => {
    setLang(nextLang);
    syncUrl({ lang: nextLang }, false);
  };

  const handleOpenProduct = (product: CatalogProduct) => {
    setSelectedOil(product);
    syncUrl({ oil: product }, false);
  };

  const handleCloseOil = () => {
    setSelectedOil(null);
    syncUrl({ oil: null, anchor: activeCollection === 'all' && activeUseArea === 'all' ? 'collection' : undefined }, false);
  };

  const handleSelectCollection = (collection: CollectionId | 'all', scroll = true) => {
    setActiveCollection(collection);
    setActiveUseArea('all');
    setFilterMode('all');
    if (collection !== 'oils') setActiveCategory('all');
    syncUrl({ oil: null, collection, useArea: 'all', anchor: collection === 'all' ? 'collection' : undefined }, false);
    if (scroll) {
      scrollToCollection();
    }
  };

  const handleSelectUseArea = (area: UseArea | 'all', scroll = true) => {
    setActiveUseArea(area);
    setActiveCollection('all');
    setFilterMode('all');
    syncUrl({ oil: null, collection: 'all', useArea: area, anchor: area === 'all' ? 'collection' : undefined }, false);
    if (scroll && area !== 'all') {
      scrollToCollection();
    }
  };

  const handleSelectFilterMode = (mode: 'bestSeller' | 'new') => {
    setActiveCollection('all');
    setActiveUseArea('all');
    setActiveCategory('all');
    setFilterMode(mode);
    syncUrl({ oil: null, collection: 'all', useArea: 'all', anchor: 'collection' }, false);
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
      syncUrl({ oil: null, anchor: 'collection' }, true);
      setBagOpen(true);
    } else {
      setAddedCardId(product.id);
      if (addedCardTimerRef.current !== null) window.clearTimeout(addedCardTimerRef.current);
      addedCardTimerRef.current = window.setTimeout(() => {
        setAddedCardId(null);
        addedCardTimerRef.current = null;
      }, 1400);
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
    const needle = normalizeForSearch(debouncedSearchQuery.trim());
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
  }, [activeCollection, activeUseArea, activeCategory, filterMode, debouncedSearchQuery, sortBy, lang, t.formulationLabels, ct.collections]);

  const savedOils = useMemo(() => CATALOG.filter((p) => savedIds.includes(p.id)), [savedIds]);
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

        {/* Dismissible Owner Preview Notice (only visible in owner mode) */}
        {showOwnerNotes && bannerVisible && (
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

        {/* Strict 3-zone editorial Header with 5 top-level nav items + Shop mega-menu */}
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
          className="sticky top-0 z-30 bg-[#FAF9F7]/95 backdrop-blur-sm border-b border-[#E4E0D8]"
        >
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
                href={buildHomePath(lang)}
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

            {/* Zone 2: Minimal Primary Desktop Nav */}
            <nav aria-label="Primary" className="hidden lg:flex items-center gap-6">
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
                className="inline-flex items-center gap-1 text-xs uppercase tracking-[0.14em] text-[#4A463E] hover:text-[#181816] whitespace-nowrap shrink-0 cursor-pointer py-2"
              >
                <span>{ct.nav.shop}</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${megaOpen ? 'rotate-180' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => handleSelectCollection('sets')}
                className="text-xs uppercase tracking-[0.14em] text-[#4A463E] hover:text-[#181816] whitespace-nowrap shrink-0 cursor-pointer"
              >
                {ct.nav.rituals}
              </button>
              <a href="#cooperative" className="text-xs uppercase tracking-[0.14em] text-[#4A463E] hover:text-[#181816] whitespace-nowrap shrink-0">
                {ct.nav.ourAtlas}
              </a>
              {showOwnerNotes && (
                <a href="#atelier" className="text-xs uppercase tracking-[0.14em] text-[#4A463E] hover:text-[#181816] whitespace-nowrap shrink-0">
                  {ct.nav.journal}
                </a>
              )}
              <a href="#faq" className="text-xs uppercase tracking-[0.14em] text-[#4A463E] hover:text-[#181816] whitespace-nowrap shrink-0">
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
                className="p-2 text-[#181816] hover:bg-[#EFECE6] cursor-pointer hidden sm:inline-flex"
              >
                <Search className="w-4 h-4" />
              </button>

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
                  <option value="GBP">GBP</option>
                  <option value="MAD">MAD</option>
                </select>
              </label>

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
                    data-cta-variant={heroCtaVariant}
                    className="px-6 py-3.5 bg-[#181816] text-[#FAF9F7] hover:bg-[#2F2F2B] text-xs uppercase tracking-[0.14em] font-medium transition-colors"
                  >
                    {heroCtaVariant === 'A' ? t.hero.primaryCta : `${ct.nav.rituals} · ${t.hero.primaryCta}`}
                  </a>
                  <button
                    type="button"
                    onClick={() => setWholesaleOpen(true)}
                    className="px-6 py-3.5 border border-[#181816] bg-white text-[#181816] hover:bg-[#EFECE6] text-xs uppercase tracking-[0.14em] font-medium transition-colors cursor-pointer"
                  >
                    {t.hero.secondaryCta}
                  </button>
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => void playVoice(buildHeroNarration(lang), 'hero-story')}
                      className="inline-flex items-center gap-2 px-3 py-3.5 text-xs text-[#4F533A] hover:text-[#181816] cursor-pointer"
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
                    <button
                      type="button"
                      onClick={toggleAudioMuted}
                      aria-label={audioMuted ? 'Unmute audio' : 'Mute audio'}
                      aria-pressed={audioMuted}
                      className="p-2 text-[#5C584F] hover:text-[#181816] cursor-pointer"
                    >
                      {audioMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 opacity-60" />}
                    </button>
                  </div>
                </div>
                {voiceError && voiceError.id === 'hero-story' && (
                  <div role="alert" className="text-xs text-[#9A3A3A] flex flex-wrap items-center gap-2">
                    <span>{voiceError.message}</span>
                    <button
                      type="button"
                      onClick={retryVoice}
                      className="inline-flex items-center gap-1 underline underline-offset-2 font-medium cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>{t.common.retry}</span>
                    </button>
                  </div>
                )}

                {/* Honest Fact Bar (computed from CATALOG and COLLECTIONS) */}
                <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 border-t border-[#E4E0D8]">
                  <div>
                    <dt className="text-[10px] uppercase tracking-[0.14em] text-[#7D786E]">{ct.catalogUi.heroProductsLabel}</dt>
                    <dd className="font-display text-2xl text-[#181816] mt-0.5 tabular-nums">
                      {ct.catalogUi.heroProductsValue.replace('{count}', String(CATALOG.length))}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-[10px] uppercase tracking-[0.14em] text-[#7D786E]">
                      {ct.catalogUi.heroCollectionsLabel.replace('{count}', String(activeCollections.length))}
                    </dt>
                    <dd className="font-display text-lg text-[#181816] mt-0.5 leading-snug">
                      {activeCollections.map((c) => ct.collections[c.id]).join(' · ')}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10px] uppercase tracking-[0.14em] text-[#7D786E]">{t.stats.languagesLabel}</dt>
                    <dd className="font-display text-2xl text-[#181816] mt-0.5 tabular-nums">{t.stats.languagesValue}</dd>
                  </div>
                </dl>
              </div>

              <div className="lg:col-span-6">
                <figure className="bg-[#EFECE6] border border-[#E4E0D8] overflow-hidden">
                  <div className="aspect-[4/3] w-full overflow-hidden">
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
                  <figcaption className="px-4 py-2.5 bg-white border-t border-[#E4E0D8] text-[11px] text-[#5C584F]">
                    {showOwnerNotes ? t.hero.imageCaption : ct.catalogUi.customerPhotoNote}
                  </figcaption>
                </figure>
              </div>
            </div>
          </section>

          {/* NEW Section 2: Shop by ritual (4 clickable image tiles) */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-[#E4E0D8]">
            <div className="mb-8">
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#4F533A] font-medium">
                {ct.ritualTiles.kicker}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#181816] mt-1">
                {ct.ritualTiles.heading}
              </h2>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              {[
                {
                  key: 'face',
                  title: ct.ritualTiles.faceTitle,
                  sub: ct.ritualTiles.faceSub,
                  imgBase: SKU_IMAGE_BASES['face-ritual-set'],
                  onClick: () => handleSelectUseArea('face'),
                },
                {
                  key: 'hair',
                  title: ct.ritualTiles.hairTitle,
                  sub: ct.ritualTiles.hairSub,
                  imgBase: SKU_IMAGE_BASES['hair-ritual-set'],
                  onClick: () => handleSelectUseArea('hair'),
                },
                {
                  key: 'hammam',
                  title: ct.ritualTiles.hammamTitle,
                  sub: ct.ritualTiles.hammamSub,
                  imgBase: SKU_IMAGE_BASES['hammam-ritual-box'],
                  onClick: () => handleSelectCollection('hammam'),
                },
                {
                  key: 'gifts',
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
                  className="group text-start bg-white border border-[#E4E0D8] hover:border-[#B9B2A3] transition-colors overflow-hidden cursor-pointer flex flex-col"
                >
                  <div className="aspect-[4/5] w-full overflow-hidden bg-[#EFECE6]">
                    <ResponsivePicture
                      base={tile.imgBase}
                      alt={tile.title}
                      width={800}
                      height={1000}
                      sizes="(max-width: 1024px) 50vw, 25vw"
                      className="w-full h-full object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="p-3.5 sm:p-4 space-y-1">
                    <h3 className="font-display text-lg sm:text-xl font-medium text-[#181816] group-hover:text-[#4F533A] transition-colors">
                      {tile.title}
                    </h3>
                    <p className="text-xs text-[#5C584F] line-clamp-1">{tile.sub}</p>
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* The Collection (all 5 active collections, config-driven) */}
          <section id="collection" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-t border-[#E4E0D8]">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6">
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#4F533A] font-medium">
                  {t.catalog.kicker}
                </p>
                <h2 className="font-display text-3xl sm:text-5xl font-medium text-[#181816] mt-1">
                  {ct.catalogUi.heading}
                </h2>
                <p className="text-sm text-[#5C584F] mt-2 max-w-2xl">{ct.catalogUi.subheading}</p>
              </div>
              {currency !== 'EUR' && (
                <p className="text-[11px] text-[#6B675E]">{t.common.estimatedCurrencyNote}</p>
              )}
            </div>

            {/* Row 0: Need Segmented Control + Search/Filter bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3">
              <div
                role="tablist"
                aria-label={ct.useAreas.label}
                className="inline-flex items-center border border-[#D7D2C7] bg-white p-0.5 self-start overflow-x-auto max-w-full"
              >
                <span className="hidden sm:inline px-2.5 text-[10px] uppercase tracking-[0.14em] text-[#7D786E] whitespace-nowrap">
                  {ct.useAreas.label}:
                </span>
                {(['all', ...activeUseAreas] as (UseArea | 'all')[]).map((area) => (
                  <button
                    key={area}
                    type="button"
                    aria-pressed={activeUseArea === area}
                    onClick={() => handleSelectUseArea(area, false)}
                    className={`px-3 py-1.5 text-xs whitespace-nowrap transition-colors cursor-pointer ${
                      activeUseArea === area
                        ? 'bg-[#181816] text-[#FAF9F7]'
                        : 'text-[#4A463E] hover:text-[#181816]'
                    }`}
                  >
                    {ct.useAreas[area]}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <div className="relative flex-1 sm:flex-initial">
                  <Search className="w-4 h-4 text-[#7D786E] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="catalog-search-input"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => handleSearchChange(e.target.value)}
                    placeholder={ct.nav.searchPlaceholder}
                    aria-label={ct.nav.searchPlaceholder}
                    className="w-full sm:w-64 ps-9 pe-3 py-2 bg-white border border-[#D7D2C7] text-xs outline-none focus:border-[#181816]"
                  />
                </div>
                {/* Mobile-only Filter & sort button */}
                <button
                  type="button"
                  onClick={() => setFilterSheetOpen(true)}
                  className="sm:hidden inline-flex items-center gap-1.5 px-3 py-2 border border-[#D7D2C7] bg-white text-xs text-[#181816] whitespace-nowrap cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>{ct.catalogUi.filterAndSort}</span>
                </button>
                {/* Desktop sort */}
                <label className="hidden sm:flex items-center gap-2 border border-[#D7D2C7] bg-white px-3 py-2 text-xs">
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

            {/* Row 1: Sticky horizontally scrollable collection chips */}
            <div className="sticky top-16 z-20 -mx-4 px-4 sm:mx-0 sm:px-0 py-2 sm:py-3 bg-[#FAF9F7]/95 backdrop-blur-xs border-b border-[#E4E0D8]">
              <div
                role="tablist"
                aria-label={ct.catalogUi.heading}
                className="flex items-center gap-2 overflow-x-auto snap-x snap-mandatory pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                <button
                  type="button"
                  aria-pressed={activeCollection === 'all' && filterMode === 'all'}
                  onClick={() => handleSelectCollection('all', false)}
                  className={`snap-start shrink-0 px-3 py-1.5 sm:px-3.5 sm:py-2 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                    activeCollection === 'all' && filterMode === 'all'
                      ? 'bg-[#181816] text-[#FAF9F7] border-[#181816]'
                      : 'bg-white text-[#4A463E] border-[#D7D2C7] hover:border-[#181816]'
                  }`}
                >
                  {ct.collections.all}
                </button>
                {activeCollections.map((col) => (
                  <button
                    key={col.id}
                    type="button"
                    aria-pressed={activeCollection === col.id}
                    onClick={() => handleSelectCollection(col.id, false)}
                    className={`snap-start shrink-0 inline-flex items-center gap-2 px-3 py-1.5 sm:px-3.5 sm:py-2 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                      activeCollection === col.id
                        ? 'bg-[#181816] text-[#FAF9F7] border-[#181816]'
                        : 'bg-white text-[#4A463E] border-[#D7D2C7] hover:border-[#181816]'
                    }`}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: activeCollection === col.id ? '#FAF9F7' : col.accentColor }}
                      aria-hidden="true"
                    />
                    <span>{ct.collections[col.id]}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Row 2: Oils sub-filters (desktop only — on mobile inside Filter & sort sheet) */}
            {activeCollection === 'oils' && (
              <div role="tablist" aria-label={ct.collections.oils} className="hidden sm:flex flex-wrap items-center gap-2 pt-3">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    aria-pressed={activeCategory === cat}
                    onClick={() => setActiveCategory(cat)}
                    className={`px-3 py-1.5 text-xs border transition-colors cursor-pointer ${
                      activeCategory === cat
                        ? 'bg-[#4F533A] text-[#FAF9F7] border-[#4F533A]'
                        : 'bg-white text-[#4A463E] border-[#D7D2C7] hover:border-[#181816]'
                    }`}
                  >
                    {t.catalog.categories[cat]}
                  </button>
                ))}
              </div>
            )}

            <div className="py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B675E]">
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
                    syncUrl({ oil: null, collection: 'all', useArea: 'all', q: '', anchor: 'collection' }, false);
                  }}
                  className="text-[#4F533A] hover:text-[#181816] underline underline-offset-4 cursor-pointer"
                >
                  {t.catalog.clearFilters}
                </button>
              )}
            </div>

            {filteredProducts.length === 0 ? (
              <div className="py-16 text-center bg-white border border-[#E4E0D8]">
                <p className="text-sm text-[#5C584F]">{t.catalog.noResults}</p>
                <button
                  type="button"
                  onClick={() => {
                    setActiveCollection('all');
                    setActiveUseArea('all');
                    setActiveCategory('all');
                    setFilterMode('all');
                    handleSearchChange('');
                    syncUrl({ oil: null, collection: 'all', useArea: 'all', q: '', anchor: 'collection' }, false);
                  }}
                  className="mt-4 px-5 py-2 border border-[#181816] text-xs cursor-pointer"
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
                  const href = buildProductPath(lang, product.slug);
                  const isAdded = addedCardId === product.id;
                  const meta = getCollectionMeta(product.collection);
                  const setSavings = isSetProduct(product) ? getDisplaySetSavingsEur(product) : 0;
                  // Maximum 1 badge per card: priority Set savings (>= €3) -> New -> Best seller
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
                      className="relative group bg-white border border-[#E4E0D8] flex flex-col justify-between transition-colors hover:border-[#B9B2A3]"
                    >
                      <div>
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
                              className={`absolute top-2.5 start-2.5 z-10 px-2 py-0.5 text-[10px] font-medium tracking-wide border pointer-events-none ${
                                setSavings > 0
                                  ? 'bg-[#4F533A] text-[#FAF9F7] border-[#4F533A]'
                                  : 'bg-[#FAF9F7]/94 text-[#181816] border-[#DFDBD2]'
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

                        <div className="p-3 sm:p-4 space-y-1.5">
                          <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.12em] text-[#6B675E] truncate">
                            <span
                              className="w-1.5 h-1.5 rounded-full shrink-0"
                              style={{ backgroundColor: meta.accentColor }}
                              aria-hidden="true"
                            />
                            <span className="truncate">
                              {isOilProduct(product)
                                ? t.formulationLabels[product.formulationType]
                                : ct.collections[product.collection || 'oils']}
                            </span>
                          </div>

                          {/* Single stretched-link per product card to prevent duplicate links for screen readers */}
                          <h3 className="font-display text-lg sm:text-xl font-medium text-[#181816] leading-snug">
                            <a
                              href={href}
                              onClick={(e) => {
                                e.preventDefault();
                                handleOpenProduct(product);
                              }}
                              className="hover:text-[#4F533A] transition-colors after:content-[''] after:absolute after:inset-0 after:z-10"
                            >
                              {product.name[lang]}
                            </a>
                          </h3>

                          <p className="text-xs text-[#5C584F] line-clamp-1 leading-relaxed">
                            {product.subtitle[lang]}
                          </p>
                        </div>
                      </div>

                      <div className="px-3 pb-3 sm:px-4 sm:pb-4 pt-3 border-t border-[#F0ECE4] flex items-center justify-between gap-2">
                        <div>
                          <div className="font-mono text-xs sm:text-sm font-medium text-[#181816] tabular-nums">
                            <span className="text-[10px] font-sans text-[#6B675E] me-1">{ct.catalogUi.fromPrice}</span>
                            <bdi dir="ltr">{formatPrice(minPrice, currency, lang)}</bdi>
                          </div>
                          <div className={`text-[10px] ${firstAvailable ? 'text-[#4F533A]' : 'text-[#9A3A3A]'}`}>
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
                          className="relative z-20 px-2.5 sm:px-3 py-2 text-[11px] bg-[#181816] text-[#FAF9F7] hover:bg-[#2F2F2B] disabled:bg-[#B8B3A7] disabled:cursor-not-allowed flex items-center gap-1 cursor-pointer shrink-0"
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
                <div className="mt-8 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + 12)}
                    className="px-7 py-3 border border-[#181816] bg-white text-[#181816] hover:bg-[#181816] hover:text-[#FAF9F7] text-xs uppercase tracking-[0.14em] font-medium transition-colors cursor-pointer"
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

          {/* NEW Section 4: The Hammam Ritual (4-step editorial band) */}
          <section className="w-full bg-[#F2EFE8] border-t border-[#E4E0D8]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
                <div className="max-w-2xl">
                  <p className="text-[11px] uppercase tracking-[0.2em] text-[#4F533A] font-medium">
                    {ct.hammamBand.kicker}
                  </p>
                  <h2 className="font-display text-3xl sm:text-5xl font-medium text-[#181816] mt-2">
                    {ct.hammamBand.heading}
                  </h2>
                  <p className="text-sm text-[#5C584F] mt-2.5 leading-relaxed">
                    {ct.hammamBand.intro}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const box = CATALOG_BY_ID['hammam-ritual-box'];
                    if (box) handleOpenProduct(box);
                  }}
                  className="self-start md:self-auto shrink-0 px-6 py-3 bg-[#181816] text-[#FAF9F7] hover:bg-[#2F2F2B] text-xs uppercase tracking-[0.14em] font-medium transition-colors cursor-pointer"
                >
                  {ct.hammamBand.cta}
                </button>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
                {ct.hammamBand.steps.map((step) => {
                  const target = CATALOG_BY_ID[step.productId];
                  const thumbBase = SKU_IMAGE_BASES[step.productId];
                  return (
                    <article
                      key={step.number}
                      className="relative group bg-white border border-[#E4E0D8] hover:border-[#B9B2A3] transition-colors flex flex-col"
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
                        <div className="aspect-[4/5] w-full overflow-hidden bg-[#EFECE6] relative">
                          {thumbBase && (
                            <ResponsivePicture
                              base={thumbBase}
                              alt={step.title}
                              width={800}
                              height={1000}
                              sizes="(max-width: 1024px) 50vw, 25vw"
                              className="w-full h-full object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.03]"
                            />
                          )}
                          <span className="absolute top-2.5 start-2.5 px-2 py-0.5 bg-[#FAF9F7]/94 border border-[#DFDBD2] font-mono text-[11px] tabular-nums text-[#181816]">
                            {step.number}
                          </span>
                        </div>
                        <div className="p-3.5 sm:p-4 space-y-1 flex-1">
                          <h3 className="font-display text-lg sm:text-xl font-medium text-[#181816] group-hover:text-[#4F533A] transition-colors">
                            {step.title}
                          </h3>
                          <p className="text-xs text-[#5C584F] leading-relaxed">{step.text}</p>
                        </div>
                      </button>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Origins & Standards (Honest Framing) — extended with Our Atlas 3 landscapes */}
          <section id="cooperative" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 border-t border-[#E4E0D8]">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-5 space-y-4">
                <figure className="bg-[#EFECE6] border border-[#E4E0D8] overflow-hidden">
                  <div className="aspect-[4/3] w-full overflow-hidden">
                    <ResponsivePicture
                      base={USER_ATTACHED_BASES.courtyardShowcase}
                      alt={t.hero.imageAlt}
                      width={1200}
                      height={670}
                      sizes="(max-width: 1024px) 100vw, 42vw"
                      className="w-full h-full object-cover"
                    />
                  </div>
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
                  <div className="aspect-[16/10] w-full overflow-hidden">
                    <ResponsivePicture
                      base={MEDIA_IMAGE_BASES.cooperative}
                      alt={t.cooperative.heading}
                      width={1200}
                      height={750}
                      sizes="(max-width: 1024px) 100vw, 42vw"
                      className="w-full h-full object-cover"
                    />
                  </div>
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

            {/* Our Atlas: 3 Documentary Origin Cards */}
            <div className="mt-16 pt-12 border-t border-[#E4E0D8]">
              <div className="mb-8 max-w-2xl">
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#4F533A] font-medium">
                  {ct.ourAtlas.kicker}
                </p>
                <h3 className="font-display text-3xl sm:text-4xl font-medium text-[#181816] mt-1">
                  {ct.ourAtlas.heading}
                </h3>
                <p className="text-sm text-[#5C584F] mt-2 leading-relaxed">
                  {ct.ourAtlas.subheading}
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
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
                      className="relative group bg-white border border-[#E4E0D8] hover:border-[#B9B2A3] transition-colors overflow-hidden flex flex-col"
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
                        <div className="aspect-[3/2] w-full overflow-hidden bg-[#EFECE6]">
                          <ResponsivePicture
                            base={imgBase}
                            alt={origin.title}
                            width={800}
                            height={533}
                            sizes="(max-width: 768px) 100vw, 33vw"
                            className="w-full h-full object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-[1.03]"
                          />
                        </div>
                        <div className="p-4 sm:p-5 space-y-1.5 flex-1">
                          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#82673C]">
                            {origin.region}
                          </p>
                          <h4 className="font-display text-xl text-[#181816] group-hover:text-[#4F533A] transition-colors">
                            {origin.title}
                          </h4>
                          <p className="text-xs text-[#5C584F] leading-relaxed">{origin.note}</p>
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
          )}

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
              <button
                type="button"
                onClick={() => setAdvisorOpen(true)}
                className="mt-4 inline-flex items-center px-4 py-2 text-xs border border-[#181816] bg-white text-[#181816] hover:bg-[#181816] hover:text-[#FAF9F7] transition-colors cursor-pointer"
              >
                {t.nav.advisor}
              </button>
            </div>

            <div className="divide-y divide-[#E4E0D8] border-y border-[#E4E0D8]">
              {[...t.faq.items, ...ct.extraFaq].map((item, idx) => {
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
            <div className={`grid grid-cols-1 sm:grid-cols-2 ${showOwnerNotes ? 'lg:grid-cols-4' : 'lg:grid-cols-3'} gap-8 pb-10 border-b border-[#2E2D28]`}>
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <AtlasEmblem className="w-6 h-5 text-[#C9B382]" />
                  <span className="font-display text-2xl font-medium">AtlasBotany</span>
                </div>
                <p className="text-xs text-[#BEB9AD] leading-relaxed">{t.footer.tagline}</p>
              </div>

              <div>
                <h3 className="text-[11px] uppercase tracking-[0.16em] text-[#C9B382] mb-3">
                  {ct.footerShopHeading}
                </h3>
                <ul className="space-y-2 text-xs text-[#D6D2C8]">
                  {activeCollections.map((col) => (
                    <li key={col.id}>
                      <button
                        type="button"
                        onClick={() => handleSelectCollection(col.id)}
                        className="hover:text-white cursor-pointer"
                      >
                        {ct.collections[col.id]}
                      </button>
                    </li>
                  ))}
                  <li>
                    <button type="button" onClick={() => setAdvisorOpen(true)} className="hover:text-white cursor-pointer">
                      {t.nav.advisor}
                    </button>
                  </li>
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

              {showOwnerNotes && (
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
              )}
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
        <div className="px-5 py-4 bg-white border-b border-[#E4E0D8] flex items-center justify-between">
          <h2 className="font-display text-2xl text-[#181816]">{ct.catalogUi.filterAndSort}</h2>
          <button
            type="button"
            onClick={() => setFilterSheetOpen(false)}
            aria-label={t.common.close}
            className="p-2 text-[#5C584F] hover:text-[#181816] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          <div className="space-y-2">
            <label htmlFor="mobile-sort" className="text-[11px] uppercase tracking-[0.14em] text-[#6B675E] block">
              {t.catalog.sortLabel}
            </label>
            <select
              id="mobile-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="w-full px-3 py-2.5 bg-white border border-[#D7D2C7] text-xs outline-none"
            >
              <option value="featured">{t.catalog.sortFeatured}</option>
              <option value="priceAsc">{t.catalog.sortPriceAsc}</option>
              <option value="priceDesc">{t.catalog.sortPriceDesc}</option>
              <option value="name">{t.catalog.sortName}</option>
            </select>
          </div>
          {activeCollection === 'oils' && (
            <div className="space-y-2">
              <p className="text-[11px] uppercase tracking-[0.14em] text-[#6B675E]">
                {ct.collections.oils}
              </p>
              <div className="grid grid-cols-2 gap-2">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setActiveCategory(cat)}
                    className={`px-3 py-2 text-xs border cursor-pointer ${
                      activeCategory === cat
                        ? 'bg-[#4F533A] text-[#FAF9F7] border-[#4F533A]'
                        : 'bg-white text-[#4A463E] border-[#D7D2C7]'
                    }`}
                  >
                    {t.catalog.categories[cat]}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="p-5 bg-white border-t border-[#E4E0D8]">
          <button
            type="button"
            onClick={() => setFilterSheetOpen(false)}
            className="w-full py-3 bg-[#181816] text-[#FAF9F7] text-xs uppercase tracking-[0.14em] cursor-pointer"
          >
            {ct.catalogUi.applyFilters} ({filteredProducts.length})
          </button>
        </div>
      </AccessibleDialog>

      <Suspense fallback={<DialogLoadingSkeleton />}>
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
