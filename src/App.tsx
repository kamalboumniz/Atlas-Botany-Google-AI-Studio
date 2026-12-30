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
  ShieldCheck,
  ShoppingBag,
  SlidersHorizontal,
  Square,
  User as UserIcon,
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
import { formatPrice, LANGUAGES } from './data/locales/core';
import { ensureLocaleLoaded, getCatalogTranslation, getTranslation, isLocaleLoaded } from './data/locales/runtime';
import { MEDIA_IMAGE_BASES, ORIGIN_IMAGE_BASES, SKU_IMAGE_BASES, USER_ATTACHED_BASES } from './data/assets';
import { isShowOwnerNotesEnabled } from './utils/featureFlags';
import { trackEvent } from './utils/analytics';
import { AtlasEmblem, BotanicalDivider, OilImageFrame, ResponsivePicture } from './components/BotanicalVisual';
import { FavoriteButton, getFavoriteAnnouncement } from './components/FavoriteButton';
import {
  CuratedHomepageSections,
  HERO_SEO_HEADLINE,
  HeroTrustStrip,
} from './components/CuratedShowcaseSections';
import { useAuth } from './contexts/AuthContext';
import type { ProductOverrideRecord } from './services/firestoreService';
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

const CATALOG_LAST_UPDATED = '2026-12-27';

// Code-split below-the-fold sections, modals, drawers, and optional owner/admin views so initial mobile JS stays lean
const BotanicalComparisonSection = lazy(() =>
  import('./components/BotanicalComparisonSection').then((m) => ({ default: m.BotanicalComparisonSection }))
);
const HarvestNewsletterBand = lazy(() =>
  import('./components/HarvestNewsletterBand').then((m) => ({ default: m.HarvestNewsletterBand }))
);
const MobileFilterSheet = lazy(() =>
  import('./components/MobileFilterSheet').then((m) => ({ default: m.MobileFilterSheet }))
);
const ProductDetailModal = lazy(() =>
  import('./components/ProductDetailModal').then((m) => ({ default: m.ProductDetailModal }))
);
const CartDrawer = lazy(() =>
  import('./components/CartDrawer').then((m) => ({ default: m.CartDrawer }))
);
const AccountDrawer = lazy(() =>
  import('./components/AccountDrawer').then((m) => ({ default: m.AccountDrawer }))
);
const SavedDrawer = lazy(() =>
  import('./components/SavedDrawer').then((m) => ({ default: m.SavedDrawer }))
);
const MobileMenuDrawer = lazy(() =>
  import('./components/MobileMenuDrawer').then((m) => ({ default: m.MobileMenuDrawer }))
);
const AdvisorDrawer = lazy(() =>
  import('./components/AdvisorDrawer').then((m) => ({ default: m.AdvisorDrawer }))
);
const WholesaleModal = lazy(() =>
  import('./components/WholesaleModal').then((m) => ({ default: m.WholesaleModal }))
);
const PolicyModal = lazy(() =>
  import('./components/PolicyModal').then((m) => ({ default: m.PolicyModal }))
);
const AtelierSection = lazy(() =>
  import('./components/AtelierSection').then((m) => ({ default: m.AtelierSection }))
);
const SchemaDirectoryModal = lazy(() =>
  import('./components/SchemaDirectoryModal').then((m) => ({ default: m.SchemaDirectoryModal }))
);
const AdminModal = lazy(() =>
  import('./components/AdminModal').then((m) => ({ default: m.AdminModal }))
);

function DeferredBelowFold({
  minHeightClass,
  anchorId,
  children,
}: {
  minHeightClass: string;
  anchorId?: string;
  children: React.ReactNode;
}) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (visible) return;
    if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    if (anchorId && window.location.hash === `#${anchorId}`) {
      setVisible(true);
      return;
    }
    const el = hostRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: '420px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [visible, anchorId]);

  if (visible) {
    return <Suspense fallback={<div className={minHeightClass} aria-hidden="true" />}>{children}</Suspense>;
  }
  return <div ref={hostRef} id={anchorId} className={minHeightClass} aria-hidden="true" />;
}

function applyProductOverrides(
  baseCatalog: CatalogProduct[],
  overrides: Record<string, ProductOverrideRecord>
): CatalogProduct[] {
  if (!overrides || Object.keys(overrides).length === 0) return baseCatalog;
  return baseCatalog
    .filter((product) => {
      const ov = overrides[product.id];
      return ov ? ov.published !== false : true;
    })
    .map((product) => {
      const ov = overrides[product.id];
      if (!ov || !Array.isArray(ov.variants) || ov.variants.length === 0) return product;
      return {
        ...product,
        variants: product.variants.map((baseVariant) => {
          const match = ov.variants.find((v) => v.size === baseVariant.size);
          if (!match) return baseVariant;
          return {
            ...baseVariant,
            priceEur: match.priceEur,
            inStock: Boolean(ov.inStock && match.inStock && match.stockQuantity > 0),
          };
        }),
      };
    });
}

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
  const pathname = window.location.pathname || '';
  const pathMatch = pathname.match(/^\/product\/([^/?#]+)/);
  if (pathMatch) {
    const slug = decodeURIComponent(pathMatch[1]);
    return CATALOG.find((p) => p.slug === slug || p.id === slug) || null;
  }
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

function parseCollectionFromLocation(): CollectionId | 'all' {
  if (typeof window === 'undefined') return 'all';
  const pathname = window.location.pathname || '';
  const pathMatch = pathname.match(/^\/shop\/([^/?#]+)/);
  if (pathMatch && VALID_COLLECTIONS.has(pathMatch[1])) {
    return pathMatch[1] as CollectionId;
  }
  const hash = window.location.hash || '';
  const match = hash.match(/^#\/shop\/([^/?#]+)/);
  if (match && VALID_COLLECTIONS.has(match[1])) {
    return match[1] as CollectionId;
  }
  return 'all';
}

function parseUseAreaFromLocation(): UseArea | 'all' {
  if (typeof window === 'undefined') return 'all';
  const pathname = window.location.pathname || '';
  const pathMatch = pathname.match(/^\/need\/([^/?#]+)/);
  if (pathMatch && VALID_USE_AREAS.has(pathMatch[1])) {
    return pathMatch[1] as UseArea;
  }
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
  const [activeCollection, setActiveCollection] = useState<CollectionId | 'all'>(parseCollectionFromLocation);
  const [activeUseArea, setActiveUseArea] = useState<UseArea | 'all'>(parseUseAreaFromLocation);
  const [activeCategory, setActiveCategory] = useState<OilCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState(parseQueryFromUrl);
  const [sortBy, setSortBy] = useState<'featured' | 'priceAsc' | 'priceDesc' | 'name'>('featured');
  const [visibleCount, setVisibleCount] = useState(8);
  const [selectedOil, setSelectedOil] = useState<CatalogProduct | null>(parseProductFromLocation);

  const { user, isAdmin, ensureAuthInitialized } = useAuth();
  const [productOverrides, setProductOverrides] = useState<Record<string, ProductOverrideRecord>>({});
  const [accountOpen, setAccountOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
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
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [showAllFaq, setShowAllFaq] = useState(false);

  // Dynamically load Arabic or Simplified Chinese font stylesheet only when that locale is active
  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (lang === 'ar' && !document.getElementById('atlas-font-ar')) {
      const link = document.createElement('link');
      link.id = 'atlas-font-ar';
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=Noto+Naskh+Arabic:wght@400;500;600;700&display=swap';
      document.head.appendChild(link);
    } else if (lang === 'zh' && !document.getElementById('atlas-font-zh')) {
      const link = document.createElement('link');
      link.id = 'atlas-font-zh';
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@400;500;600&display=swap';
      document.head.appendChild(link);
    }
  }, [lang]);

  // Defer live Firestore product overrides until first user interaction or post-load delay
  // so initial mobile paint, LCP, and TBT stay free of Firebase SDK download & WebChannel traffic
  useEffect(() => {
    let active = true;
    let started = false;
    let timerId: ReturnType<typeof setTimeout> | null = null;

    const loadOverrides = () => {
      if (!active || started) return;
      started = true;
      cleanupListeners();
      import('./services/firestoreService')
        .then((mod) => mod.fetchLiveProductOverrides())
        .then((overrides) => {
          if (active && Object.keys(overrides).length > 0) {
            setProductOverrides(overrides);
          }
        })
        .catch(() => {
          // Fallback to static catalog silently
        });
    };

    const interactionEvents: Array<keyof WindowEventMap> = ['pointerdown', 'keydown', 'scroll'];
    const cleanupListeners = () => {
      for (const evt of interactionEvents) {
        window.removeEventListener(evt, loadOverrides);
      }
      if (timerId !== null) {
        globalThis.clearTimeout(timerId);
        timerId = null;
      }
    };

    for (const evt of interactionEvents) {
      window.addEventListener(evt, loadOverrides, { passive: true, once: true });
    }
    timerId = globalThis.setTimeout(loadOverrides, 6500);

    return () => {
      active = false;
      cleanupListeners();
    };
  }, []);

  const liveCatalog = useMemo(
    () => applyProductOverrides(CATALOG, productOverrides),
    [productOverrides]
  );

  const activeSelectedOil = useMemo(() => {
    if (!selectedOil) return null;
    return liveCatalog.find((p) => p.id === selectedOil.id) ?? selectedOil;
  }, [selectedOil, liveCatalog]);

  // Audio & imperative DOM refs (avoid scroll-triggered React re-renders)
  const [ambientPlaying, setAmbientPlaying] = useState(false);
  const [activeVoiceId, setActiveVoiceId] = useState<string | null>(null);
  const [loadingVoiceId, setLoadingVoiceId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const voiceReqRef = useRef(0);
  const addedCardTimerRef = useRef<number | null>(null);
  const bagToastTimerRef = useRef<number | null>(null);
  const headerRef = useRef<HTMLElement | null>(null);
  const headerHeightRef = useRef(152);
  const maxScrollRef = useRef(1);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const showScrollTopRef = useRef(false);
  const marqueeViewportRef = useRef<HTMLDivElement | null>(null);
  const hasMountedSchemaRef = useRef(false);
  const [, setLocaleRevision] = useState(0);

  // Dynamically load non-English translation pack whenever lang changes
  useEffect(() => {
    if (isLocaleLoaded(lang)) return;
    let active = true;
    void ensureLocaleLoaded(lang).then(() => {
      if (active) setLocaleRevision((v) => v + 1);
    });
    return () => {
      active = false;
    };
  }, [lang]);

  // Cache document scroll range & sticky header height via ResizeObserver (eliminates forced reflows on mount & scroll)
  useEffect(() => {
    if (typeof ResizeObserver === 'undefined') return;
    const docEl = document.documentElement;
    const docRo = new ResizeObserver((entries) => {
      const h = entries[0]?.contentRect.height ?? 0;
      maxScrollRef.current = Math.max(1, h - window.innerHeight);
    });
    docRo.observe(docEl);

    let headerRo: ResizeObserver | null = null;
    if (headerRef.current) {
      headerRo = new ResizeObserver((entries) => {
        const h = entries[0]?.contentRect.height;
        if (h && h > 0) headerHeightRef.current = h;
      });
      headerRo.observe(headerRef.current);
    }

    return () => {
      docRo.disconnect();
      headerRo?.disconnect();
    };
  }, []);

  useEffect(() => {
    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const y = window.scrollY;
        const progress = Math.min(1, Math.max(0, y / maxScrollRef.current));
        if (progressBarRef.current) {
          progressBarRef.current.style.transform = `scaleX(${progress})`;
        }
        const nextShow = y > 680;
        if (nextShow !== showScrollTopRef.current) {
          showScrollTopRef.current = nextShow;
          setShowScrollTop(nextShow);
        }
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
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
    };
  }, []);

  const t = getTranslation(lang);
  const ct = getCatalogTranslation(lang);
  const isRtl = lang === 'ar';
  const showOwnerNotes = isShowOwnerNotesEnabled();
  const activeCollections = useMemo(() => getActiveCollections(), []);
  const activeUseAreas = useMemo(() => getActiveUseAreas(), []);

  // Helper to sync clean, crawlable URLs without reloading
  const syncUrl = useCallback(
    (
      next: { lang?: Language; oil?: CatalogProduct | null; q?: string; pathname?: string; hash?: string },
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

      const nextPathname = next.pathname !== undefined ? next.pathname : window.location.pathname;
      const nextHash = next.hash !== undefined ? next.hash : window.location.hash;
      const nextUrl = `${nextPathname}?${params.toString()}${nextHash}`;
      if (replace) window.history.replaceState({}, '', nextUrl);
      else window.history.pushState({}, '', nextUrl);
    },
    [lang]
  );

  // Unified accurate scroll helper that uses ResizeObserver-cached sticky header height (avoids forced reflow)
  const scrollToSection = useCallback((sectionId: string, focusElementId?: string) => {
    if (typeof window === 'undefined') return;
    window.requestAnimationFrame(() => {
      const target = document.getElementById(sectionId);
      if (!target) return;
      const headerHeight = headerHeightRef.current;
      const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - headerHeight - 12);
      const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top, behavior: reduceMotion ? 'instant' : 'smooth' });
      if (focusElementId) {
        document.getElementById(focusElementId)?.focus({ preventScroll: true });
      }
    });
  }, []);

  const scrollToCollection = useCallback(
    (focusSearch = false) => {
      scrollToSection('collection', focusSearch ? 'catalog-search-input' : undefined);
    },
    [scrollToSection]
  );

  // Scroll to #collection on initial load if deep-linked to /shop/... or /need/... (path or hash)
  useEffect(() => {
    const pathname = window.location.pathname || '';
    const hash = window.location.hash || '';
    if (/^\/(shop|need)\//.test(pathname) || /^#\/(shop|need)\//.test(hash)) {
      scrollToCollection();
    }
  }, [scrollToCollection]);

  // Reset pagination whenever filters, search, or sort change
  useEffect(() => {
    setVisibleCount(12);
  }, [activeCollection, activeUseArea, activeCategory, searchQuery, sortBy]);

  // Popstate & hashchange listener so Browser Back/Forward stays in sync without wiping filters on editorial anchors
  useEffect(() => {
    const syncFromLocation = () => {
      setLang(parseLangFromUrl());
      const nextProd = parseProductFromLocation();
      setSelectedOil(nextProd);

      const pathname = window.location.pathname || '/';
      const hash = window.location.hash || '';
      const isEditorialAnchor = /^#(cooperative|faq|atelier|main-content)$/.test(hash);

      if (!isEditorialAnchor) {
        setActiveCollection(parseCollectionFromLocation());
        setActiveUseArea(parseUseAreaFromLocation());
        setSearchQuery(parseQueryFromUrl());
        if (/^\/(shop|need)\//.test(pathname) || /^#\/(shop|need)\//.test(hash)) {
          scrollToCollection();
        }
      }
    };
    window.addEventListener('popstate', syncFromLocation);
    window.addEventListener('hashchange', syncFromLocation);
    return () => {
      window.removeEventListener('popstate', syncFromLocation);
      window.removeEventListener('hashchange', syncFromLocation);
    };
  }, [scrollToCollection]);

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

  // Keep <html lang/dir>, <title> (<=60 chars), <meta name="description"> (<=155 chars), and canonical in sync
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr';

    const fitText = (text: string, maxLen: number) => {
      const clean = text.replace(/\s+/g, ' ').trim();
      if (clean.length <= maxLen) return clean;
      const slice = clean.slice(0, maxLen - 1);
      const lastSpace = slice.lastIndexOf(' ');
      const trimmed = lastSpace > Math.floor(maxLen * 0.6) ? slice.slice(0, lastSpace) : slice;
      return `${trimmed.replace(/[,;:–—-]+$/, '').trim()}…`;
    };

    const nextTitle = selectedOil
      ? selectedOil.name[lang].length + 14 <= 60
        ? `${selectedOil.name[lang]} — AtlasBotany`
        : `${fitText(selectedOil.name[lang], 46)} | AtlasBotany`
      : activeCollection !== 'all'
        ? fitText(`${ct.collections[activeCollection]} — AtlasBotany`, 60)
        : activeUseArea !== 'all'
          ? fitText(`${ct.useAreas[activeUseArea]} — AtlasBotany`, 60)
          : fitText(t.seoTitle, 60);

    const nextDesc = selectedOil
      ? fitText(selectedOil.description[lang], 155)
      : activeCollection !== 'all'
        ? fitText(String(ct.collections[`${activeCollection}Desc` as keyof typeof ct.collections] || t.seoDescription), 155)
        : activeUseArea !== 'all'
          ? fitText(String(ct.useAreas[`${activeUseArea}Desc` as keyof typeof ct.useAreas] || t.seoDescription), 155)
          : fitText(t.seoDescription, 155);

    document.title = nextTitle;
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', nextDesc);

    const canonicalEl = document.querySelector('link[rel="canonical"]');
    if (canonicalEl && typeof window !== 'undefined') {
      const baseOrigin = (() => {
        try {
          return new URL(canonicalEl.getAttribute('href') || window.location.origin).origin;
        } catch {
          return window.location.origin;
        }
      })();
      const canonicalPath = selectedOil
        ? `/product/${encodeURIComponent(selectedOil.slug)}?lang=${lang}`
        : activeCollection !== 'all'
          ? `/shop/${activeCollection}?lang=${lang}`
          : activeUseArea !== 'all'
            ? `/need/${activeUseArea}?lang=${lang}`
            : `/?lang=${lang}`;
      canonicalEl.setAttribute('href', `${baseOrigin}${canonicalPath}`);
    }

    // SSR already emits complete valid JSON-LD on first paint; only load seoSchema dynamically after client navigation
    if (!hasMountedSchemaRef.current) {
      hasMountedSchemaRef.current = true;
      return;
    }

    let cancelled = false;
    const updateSchema = () => {
      if (cancelled) return;
      void import('./utils/seoSchema').then(({ buildAtlasBotanyJsonLd }) => {
        if (cancelled) return;
        const jsonScript = document.getElementById('atlasbotany-jsonld');
        if (jsonScript) {
          jsonScript.textContent = JSON.stringify(
            buildAtlasBotanyJsonLd(lang, window.location.origin, selectedOil)
          );
        }
      });
    };

    const timer = globalThis.setTimeout(updateSchema, 150);
    return () => {
      cancelled = true;
      globalThis.clearTimeout(timer);
    };
  }, [lang, isRtl, selectedOil, activeCollection, activeUseArea, t.seoTitle, t.seoDescription, ct.collections, ct.useAreas]);

  const handleChangeLang = (nextLang: Language) => {
    void ensureLocaleLoaded(nextLang).then(() => {
      setLang(nextLang);
      setLocaleRevision((v) => v + 1);
      syncUrl({ lang: nextLang }, false);
    });
  };

  const handleOpenProduct = (product: CatalogProduct) => {
    setBagOpen(false);
    setSavedOpen(false);
    setMobileMenuOpen(false);
    setAdvisorOpen(false);
    setSelectedOil(product);
    trackEvent('view_item', {
      product_id: product.id,
      product_number: product.number,
      collection: product.collection || 'oils',
      price_eur: getStartingPriceEur(product),
      lang,
    });
    syncUrl(
      {
        oil: product,
        pathname: `/product/${encodeURIComponent(product.slug)}`,
        hash: '',
      },
      false
    );
  };

  const handleCloseOil = () => {
    setSelectedOil(null);
    const nextPathname =
      activeCollection !== 'all'
        ? `/shop/${activeCollection}`
        : activeUseArea !== 'all'
          ? `/need/${activeUseArea}`
          : '/';
    syncUrl({ oil: null, pathname: nextPathname, hash: '' }, false);
  };

  const handleSelectCollection = (collection: CollectionId | 'all', scroll = true) => {
    setSelectedOil(null);
    setMobileMenuOpen(false);
    setBagOpen(false);
    setSavedOpen(false);
    setActiveCollection(collection);
    setActiveUseArea('all');
    if (collection !== 'oils') setActiveCategory('all');
    setSearchQuery('');
    setVisibleCount(collection === 'all' ? 8 : CATALOG.length);
    trackEvent('select_collection', { collection, lang });
    syncUrl(
      {
        oil: null,
        q: '',
        pathname: collection === 'all' ? '/' : `/shop/${collection}`,
        hash: '',
      },
      false
    );
    if (scroll) {
      scrollToCollection();
    }
  };

  const handleBrowseAllCatalog = () => {
    setSelectedOil(null);
    setMobileMenuOpen(false);
    setActiveCollection('all');
    setActiveUseArea('all');
    setActiveCategory('all');
    setSearchQuery('');
    setVisibleCount(CATALOG.length);
    syncUrl({ oil: null, q: '', pathname: '/', hash: '' }, false);
    scrollToCollection();
  };

  const handleSelectUseArea = (area: UseArea | 'all', scroll = true) => {
    setSelectedOil(null);
    setMobileMenuOpen(false);
    setBagOpen(false);
    setSavedOpen(false);
    setActiveUseArea(area);
    setSearchQuery('');
    if (area !== 'all') {
      setActiveCollection('all');
      setActiveCategory('all');
      syncUrl({ oil: null, q: '', pathname: `/need/${area}`, hash: '' }, false);
      if (scroll) {
        scrollToCollection();
      }
    } else {
      syncUrl({ oil: null, q: '', pathname: '/', hash: '' }, false);
    }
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
    trackEvent('add_to_cart', {
      product_id: product.id,
      size,
      price_eur: priceEur,
      quantity: qty,
      lang,
    });
    if (openBag) {
      setSelectedOil(null);
      syncUrl({ oil: null, pathname: '/', hash: '' }, true);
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
    void import('./utils/ambientAudio').then(({ ambientEngine }) => {
      if (ambientEngine.isPlaying()) {
        ambientEngine.stop();
        setAmbientPlaying(false);
      } else {
        ambientEngine.start();
        setAmbientPlaying(true);
      }
    });
  };

  const filteredProducts = useMemo(() => {
    const needle = normalizeForSearch(searchQuery.trim());
    const list = liveCatalog.filter((product) => {
      if (activeCollection !== 'all' && product.collection !== activeCollection) return false;
      if (activeUseArea !== 'all' && !(product.useAreas || []).includes(activeUseArea)) return false;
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
    const hasStock = (p: CatalogProduct) => p.variants.some((v) => v.inStock);
    if (sortBy === 'priceAsc') {
      sorted.sort((a, b) => Number(hasStock(b)) - Number(hasStock(a)) || getStartingPriceEur(a) - getStartingPriceEur(b));
    } else if (sortBy === 'priceDesc') {
      sorted.sort((a, b) => Number(hasStock(b)) - Number(hasStock(a)) || getStartingPriceEur(b) - getStartingPriceEur(a));
    } else if (sortBy === 'name') {
      sorted.sort((a, b) => Number(hasStock(b)) - Number(hasStock(a)) || a.name[lang].localeCompare(b.name[lang], lang));
    } else {
      // Keep out-of-stock SKUs (e.g. No.24 Laurel Leaf & Berry Oil) at the end of their category, with sequential No.01–No.39 order
      sorted.sort((a, b) => Number(hasStock(b)) - Number(hasStock(a)) || Number(a.number) - Number(b.number));
    }
    return sorted;
  }, [liveCatalog, activeCollection, activeUseArea, activeCategory, searchQuery, sortBy, lang, t.formulationLabels, ct.collections]);

  const savedOils = useMemo(() => liveCatalog.filter((p) => savedIds.includes(p.id)), [liveCatalog, savedIds]);
  const bagCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  const categories: (OilCategory | 'all')[] = ['all', 'facial', 'hair', 'culinary', 'essential'];

  const hasAnyModalOpen =
    Boolean(selectedOil) ||
    bagOpen ||
    savedOpen ||
    accountOpen ||
    adminOpen ||
    mobileMenuOpen ||
    filterSheetOpen ||
    advisorOpen ||
    wholesaleOpen ||
    schemaOpen ||
    Boolean(activePolicy);

  return (
    <>
      <div id="app-main-shell" className="min-h-screen text-[#181D15]">
        {/* Skip to content link */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:start-2 focus:z-[100] focus:px-4 focus:py-2 focus:bg-[#2A3423] focus:text-[#FDFCF9] focus:text-xs"
        >
          {t.common.skipToContent}
        </a>

        {/* Polite screen-reader live region for bag updates */}
        <div aria-live="polite" aria-atomic="true" className="sr-only">
          {liveAnnouncement}
        </div>

        {/* Dismissible Owner Preview Notice (only visible in owner mode) */}
        {showOwnerNotes && bannerVisible && (
          <div className="bg-[#171C14] text-[#E6ECE0] px-4 py-2 text-[11px] flex items-center justify-center gap-3 border-b border-[#8B6B3E]/30">
            <p className="text-center leading-snug">{t.bannerPreview}</p>
            <button
              type="button"
              onClick={() => setBannerVisible(false)}
              aria-label={t.common.dismissBanner}
              className="p-1 text-[#C8D1C0] hover:text-white cursor-pointer shrink-0 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Sticky 3-Tier Navigation: Top Language & Currency Band + Main Brand Bar + 1-Click Category Bar */}
        <header
          ref={headerRef}
          className="sticky top-0 z-30 shadow-[0_6px_22px_-12px_rgba(24,29,21,0.22)]"
        >
          {/* Tier 1: Prominent, Bold Always-Visible Top Language & Currency Band */}
          <div className="bg-[#1C2517] text-[#FDFCF9] border-b-2 border-[#B38E52]/65">
            <div className="max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 py-2 sm:py-2.5 flex items-center justify-between gap-2 sm:gap-3">
              <div className="hidden lg:flex items-center gap-2 text-xs font-bold tracking-[0.04em] text-[#E6DFCE] shrink-0">
                <Globe className="w-4 h-4 text-[#D4B475]" aria-hidden="true" />
                <span>{t.footer.location}</span>
              </div>

              <div
                role="group"
                aria-label={t.common.language}
                className="flex items-center justify-between sm:justify-center gap-1 sm:gap-1.5 w-full sm:w-auto sm:flex-1 lg:flex-initial"
              >
                {LANGUAGES.map((l) => {
                  const active = lang === l.code;
                  return (
                    <button
                      key={l.code}
                      type="button"
                      onClick={() => handleChangeLang(l.code)}
                      aria-pressed={active}
                      className={`flex-auto sm:flex-initial text-center px-1 min-[390px]:px-1.5 sm:px-3.5 py-1.5 min-h-[32px] text-[11px] min-[390px]:text-xs sm:text-sm leading-snug whitespace-nowrap border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#FDFCF9] text-[#151C12] border-[#D4B475] font-extrabold shadow-[0_2px_8px_rgba(0,0,0,0.28)]'
                          : 'bg-[#2A3623] text-[#F5F3EC] border-[#4A5B3E]/80 font-bold hover:bg-[#3A4A30] hover:border-[#D4B475] hover:text-white'
                      }`}
                    >
                      {l.native}
                    </button>
                  );
                })}
              </div>

              <div
                role="group"
                aria-label={t.common.currency}
                className="hidden sm:flex items-center gap-1 shrink-0"
              >
                {(['EUR', 'USD', 'MAD'] as Currency[]).map((c) => {
                  const active = currency === c;
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setCurrency(c)}
                      aria-pressed={active}
                      className={`px-2.5 py-1 font-mono text-xs tracking-wider border transition-colors cursor-pointer font-bold ${
                        active
                          ? 'bg-[#B38E52] text-[#151C12] border-[#D4B475]'
                          : 'bg-[#2A3623] text-[#E6ECE0] border-[#4A5B3E]/70 hover:text-white hover:border-[#D4B475]'
                      }`}
                    >
                      {c}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Tier 2: Main Brand & Actions Bar */}
          <div className="bg-[#FDFCF9]/96 backdrop-blur-md border-b border-[#C6D0BE]">
            <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-2 sm:gap-4">
              {/* Zone 1: Mobile Menu + Brand Wordmark */}
              <div className="flex items-center gap-2 sm:gap-3 min-w-0 shrink-0">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label={t.common.menu}
                  className="lg:hidden min-w-[40px] min-h-[40px] inline-flex items-center justify-center -ms-1.5 text-[#181D15] hover:bg-[#E7EDE2] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2A3423]"
                >
                  <Menu className="w-5 h-5" />
                </button>
                <a
                  href={`/?lang=${lang}`}
                  onClick={(e) => {
                    e.preventDefault();
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="group flex items-center gap-2 sm:gap-2.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2A3423] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FDFCF9]"
                >
                  <AtlasEmblem className="w-5 h-4 sm:w-6 sm:h-5 text-[#7C5B2E] transition-colors group-hover:text-[#23301B]" />
                  <span className="font-display text-[22px] sm:text-[26px] font-bold tracking-tight text-[#182213]">
                    AtlasBotany
                  </span>
                </a>
              </div>

              {/* Zone 2: Editorial Story & Concierge Links (Bold Brand-DNA Typography) */}
              <nav aria-label="Primary" className="hidden lg:flex items-center gap-7">
                <a
                  href="#cooperative"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection('cooperative');
                  }}
                  className="text-[13px] font-bold tracking-[0.04em] text-[#1D2818] hover:text-[#7C5B2E] border-b-2 border-transparent hover:border-[#8B6B3E] py-1.5 whitespace-nowrap shrink-0 transition-colors"
                >
                  {ct.nav.ourAtlas}
                </a>
                {showOwnerNotes && (
                  <a
                    href="#atelier"
                    onClick={(e) => {
                      e.preventDefault();
                      scrollToSection('atelier');
                    }}
                    className="text-[13px] font-bold tracking-[0.04em] text-[#1D2818] hover:text-[#7C5B2E] border-b-2 border-transparent hover:border-[#8B6B3E] py-1.5 whitespace-nowrap shrink-0 transition-colors"
                  >
                    {ct.nav.journal}
                  </a>
                )}
                <a
                  href="#faq"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection('faq');
                  }}
                  className="text-[13px] font-bold tracking-[0.04em] text-[#1D2818] hover:text-[#7C5B2E] border-b-2 border-transparent hover:border-[#8B6B3E] py-1.5 whitespace-nowrap shrink-0 transition-colors"
                >
                  {ct.nav.faq}
                </a>
                <button
                  type="button"
                  onClick={() => setWholesaleOpen(true)}
                  className="text-[13px] font-bold tracking-[0.04em] text-[#1D2818] hover:text-[#7C5B2E] border-b-2 border-transparent hover:border-[#8B6B3E] py-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                >
                  {t.footer.wholesaleLink}
                </button>
                <button
                  type="button"
                  onClick={() => setAdvisorOpen(true)}
                  className="text-[13px] font-bold tracking-[0.04em] text-[#74562B] hover:text-[#182213] border-b-2 border-[#8B6B3E]/70 hover:border-[#23301B] py-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                >
                  {t.nav.advisor}
                </button>
              </nav>

              {/* Zone 3: Search, Account, Admin (if authorized), Saved, Shopping Bag */}
              <div className="flex items-center gap-1 sm:gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => scrollToCollection(true)}
                  aria-label={ct.nav.searchPlaceholder}
                  className="p-2 text-[#1D2818] hover:text-[#7C5B2E] hover:bg-[#E7EDE2] transition-colors cursor-pointer hidden sm:inline-flex"
                >
                  <Search className="w-4 h-4" />
                </button>

                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setAdminOpen(true)}
                    aria-label="Open Administrator Console"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[#8B6B3E] text-[#74562B] hover:bg-[#23301B] hover:text-[#FDFCF9] hover:border-[#23301B] text-[11px] uppercase tracking-[0.12em] font-semibold transition-colors cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span className="hidden md:inline">Admin</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    void ensureAuthInitialized();
                    setAccountOpen(true);
                  }}
                  aria-label={user ? `Account (${user.email})` : 'Customer Account Sign In'}
                  className="relative min-w-[40px] min-h-[40px] inline-flex items-center justify-center text-[#1D2818] hover:text-[#7C5B2E] hover:bg-[#E7EDE2] transition-colors cursor-pointer"
                >
                  <UserIcon className="w-4 h-4" />
                  {user && (
                    <span
                      aria-hidden="true"
                      className="absolute top-2 end-2 w-1.5 h-1.5 bg-[#4D6443] rounded-full"
                    />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setSavedOpen(true)}
                  aria-label={`${t.nav.saved} (${savedIds.length})`}
                  className="relative min-w-[40px] min-h-[40px] inline-flex items-center justify-center text-[#1D2818] hover:text-[#7C5B2E] hover:bg-[#E7EDE2] transition-colors cursor-pointer"
                >
                  <Heart className="w-4 h-4" />
                  {savedIds.length > 0 && (
                    <span className="absolute top-0.5 end-0.5 min-w-[16px] h-4 px-1 bg-[#2A3423] text-[#FDFCF9] text-[10px] font-mono tabular-nums flex items-center justify-center rounded-full">
                      {savedIds.length}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setBagOpen(true)}
                  aria-label={`${t.nav.bag} (${bagCount})`}
                  className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 min-h-[38px] bg-[#23301B] text-[#FDFCF9] hover:bg-[#151C12] text-xs font-semibold whitespace-nowrap transition-colors duration-200 cursor-pointer"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{t.nav.bag}</span>
                  <span className="font-mono tabular-nums">({bagCount})</span>
                </button>
              </div>
            </div>
          </div>

          {/* Tier 3: Persistent 1-Click Category Bar — Pinned "All" + Slow Continuous Sliding Track */}
          <div className="bg-[#EEF2EA]/96 backdrop-blur-md border-b border-[#BAC6B0]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <nav
                aria-label={ct.nav.megaByType}
                className="flex items-center gap-2.5 py-2"
              >
                {/* Pinned "All" button (never scrolls) */}
                <button
                  type="button"
                  aria-current={activeCollection === 'all' && activeUseArea === 'all' ? 'true' : undefined}
                  onClick={() => handleSelectCollection('all')}
                  className={`shrink-0 px-3.5 py-1.5 text-[13px] font-bold border transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                    activeCollection === 'all' && activeUseArea === 'all'
                      ? 'bg-[#23301B] text-[#FDFCF9] border-[#23301B] shadow-[0_2px_6px_rgba(24,29,21,0.18)]'
                      : 'bg-[#FDFCF9] text-[#1D2818] border-[#AEBC9F] hover:border-[#23301B] hover:text-[#7C5B2E]'
                  }`}
                >
                  {ct.collections.all}
                </button>

                <span aria-hidden="true" className="h-5 w-px bg-[#8B6B3E]/45 shrink-0" />

                {/* Slow continuous auto-sliding marquee for Collections & Care Needs — pauses instantly on touch/pointer down for accurate taps */}
                <div
                  ref={marqueeViewportRef}
                  onPointerDown={() => marqueeViewportRef.current?.classList.add('atlas-marquee-paused')}
                  onPointerUp={() => marqueeViewportRef.current?.classList.remove('atlas-marquee-paused')}
                  onPointerCancel={() => marqueeViewportRef.current?.classList.remove('atlas-marquee-paused')}
                  onPointerLeave={() => marqueeViewportRef.current?.classList.remove('atlas-marquee-paused')}
                  className="atlas-marquee-viewport flex-1 min-w-0"
                >
                  <div className="atlas-marquee-track">
                    {[0, 1].map((halfIdx) => (
                      <div
                        key={halfIdx}
                        aria-hidden={halfIdx === 1 ? true : undefined}
                        className="flex items-center shrink-0"
                      >
                        {[0, 1].map((repeatIdx) => {
                          const isPrimary = halfIdx === 0 && repeatIdx === 0;
                          return (
                            <div
                              key={`${halfIdx}-${repeatIdx}`}
                              aria-hidden={!isPrimary ? true : undefined}
                              className="flex items-center gap-2 pe-6 shrink-0"
                            >
                              {activeCollections.map((col) => {
                                const active = activeCollection === col.id && activeUseArea === 'all';
                                return (
                                  <button
                                    key={`${halfIdx}-${repeatIdx}-${col.id}`}
                                    type="button"
                                    tabIndex={isPrimary ? undefined : -1}
                                    aria-current={isPrimary && active ? 'true' : undefined}
                                    onClick={() => handleSelectCollection(col.id)}
                                    className={`shrink-0 px-3 py-1.5 text-[13px] font-bold border transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                                      active
                                        ? 'bg-[#23301B] text-[#FDFCF9] border-[#23301B] shadow-[0_2px_6px_rgba(24,29,21,0.18)]'
                                        : 'bg-transparent text-[#1D2818] border-transparent hover:bg-[#FDFCF9] hover:text-[#7C5B2E] hover:border-[#C5B18C]'
                                    }`}
                                  >
                                    {ct.collections[col.id]}
                                  </button>
                                );
                              })}

                              <span aria-hidden="true" className="text-[#8B6B3E] text-[9px] px-1 select-none">
                                ◆
                              </span>

                              {activeUseAreas.map((area) => {
                                const active = activeUseArea === area;
                                return (
                                  <button
                                    key={`${halfIdx}-${repeatIdx}-${area}`}
                                    type="button"
                                    tabIndex={isPrimary ? undefined : -1}
                                    aria-current={isPrimary && active ? 'true' : undefined}
                                    onClick={() => handleSelectUseArea(area)}
                                    className={`shrink-0 px-3 py-1.5 text-[13px] font-bold border transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                                      active
                                        ? 'bg-[#23301B] text-[#FDFCF9] border-[#23301B] shadow-[0_2px_6px_rgba(24,29,21,0.18)]'
                                        : 'bg-transparent text-[#664A23] border-transparent hover:bg-[#FDFCF9] hover:text-[#1D2818] hover:border-[#C5B18C]'
                                    }`}
                                  >
                                    {ct.useAreas[area]}
                                  </button>
                                );
                              })}

                              <span aria-hidden="true" className="text-[#8B6B3E]/70 text-[9px] ps-2 select-none">
                                ◆
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                </div>
              </nav>
            </div>
          </div>

          {/* Whisper-thin reading progress rule (updated imperatively via ref, zero React re-renders) */}
          <div aria-hidden="true" className="h-[2px] w-full bg-transparent overflow-hidden pointer-events-none">
            <div
              ref={progressBarRef}
              className="h-full w-full bg-[#8B6B3E]/75 origin-left rtl:origin-right will-change-transform"
              style={{ transform: 'scaleX(0)' }}
            />
          </div>
        </header>

        <main id="main-content">
          {/* Editorial Hero Section */}
          <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-7 pb-8 lg:pt-10 lg:pb-11">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-11 items-center">
              <div className="lg:col-span-6 space-y-4">
                <div className="inline-flex items-center gap-2 text-[#74562B]">
                  <AtlasEmblem className="w-5 h-4 text-[#8B6B3E] shrink-0" />
                  <span className="font-display text-sm sm:text-base font-bold uppercase tracking-[0.16em]">
                    {t.hero.kicker}
                  </span>
                </div>
                <div className="space-y-3">
                  <p className="font-display italic text-lg sm:text-xl text-[#74562B] leading-snug">
                    {t.hero.title}
                  </p>
                  <h1 className="font-display text-[2.2rem] sm:text-[2.95rem] lg:text-[3.45rem] font-bold text-[#151C12] leading-[1.06] tracking-[-0.015em] balance-text">
                    {HERO_SEO_HEADLINE[lang]}
                  </h1>
                  <div
                    aria-hidden="true"
                    className="w-16 h-[2px] bg-gradient-to-r from-[#8B6B3E] via-[#C4A267] to-transparent rtl:bg-gradient-to-l"
                  />
                </div>
                <p className="text-sm sm:text-[15px] text-[#3F483A] leading-relaxed max-w-lg">
                  {t.hero.subtitle}
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1.5">
                  <a
                    href="#collection"
                    data-analytics-event="cta_click"
                    onClick={(e) => {
                      e.preventDefault();
                      trackEvent('cta_click', { cta_name: 'hero_explore_collection', location: 'hero', lang });
                      scrollToCollection();
                    }}
                    className="group inline-flex items-center gap-2.5 px-6 py-3.5 bg-[#23301B] text-[#FDFCF9] hover:bg-[#151C12] text-xs uppercase tracking-[0.15em] font-semibold transition-colors duration-200 whitespace-nowrap shadow-[0_6px_18px_-8px_rgba(24,29,21,0.35)]"
                  >
                    <span>{t.hero.primaryCta}</span>
                    <ArrowRight className="w-3.5 h-3.5 rtl:rotate-180 transition-transform duration-200 motion-safe:group-hover:translate-x-0.5 rtl:motion-safe:group-hover:-translate-x-0.5" />
                  </a>
                  <button
                    type="button"
                    data-analytics-event="cta_click"
                    onClick={() => {
                      trackEvent('open_wholesale_modal', { location: 'hero', lang });
                      setWholesaleOpen(true);
                    }}
                    className="px-6 py-3.5 border border-[#23301B] bg-[#FDFCF9] text-[#181D15] hover:bg-[#23301B] hover:text-[#FDFCF9] text-xs uppercase tracking-[0.15em] font-semibold transition-colors duration-200 cursor-pointer whitespace-nowrap shadow-[0_3px_10px_rgba(24,29,21,0.06)]"
                  >
                    {t.hero.secondaryCta}
                  </button>
                  <button
                    type="button"
                    disabled={loadingVoiceId === 'hero-story'}
                    onClick={() => {
                      void import('./utils/voiceNarration').then(({ buildHeroNarration }) => {
                        void playVoice(buildHeroNarration(lang), 'hero-story');
                      });
                    }}
                    className={`inline-flex items-center gap-2 px-4 py-3 text-xs font-medium border transition-colors duration-200 cursor-pointer whitespace-nowrap ${
                      activeVoiceId === 'hero-story'
                        ? 'border-[#23301B] bg-[#23301B] text-[#FDFCF9]'
                        : 'border-[#BAC6B0] bg-[#FDFCF9]/85 text-[#23301B] hover:bg-[#FDFCF9] hover:border-[#23301B] hover:text-[#181D15]'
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
                <div className="bg-[#FDFCF9] p-2 sm:p-2.5 border border-[#BAC6B0] shadow-[0_22px_48px_-22px_rgba(24,29,21,0.24)]">
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#ECEFE8]">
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
                </div>
              </div>
            </div>

            {/* Unboxed Trust Cues Strip: Origin traceability · Batch docs · Shipping · 24h reply */}
            <HeroTrustStrip lang={lang} />
          </section>

          {/* Curated Homepage Layout: Shop by Type (5 Categories) + Best Sellers & Discovery Spotlight */}
          <CuratedHomepageSections
            lang={lang}
            currency={currency}
            savedIds={savedIds}
            addedCardId={addedCardId}
            onSelectCollection={(col) => handleSelectCollection(col)}
            onBrowseAll={handleBrowseAllCatalog}
            onOpenProduct={handleOpenProduct}
            onAddToCart={addToCart}
            onToggleSave={toggleSave}
          />

          {/* The Collection (all 5 active collections, navigated via sticky top bar) */}
          <section
            id="collection"
            className="scroll-mt-44 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16 border-t border-[#BAC6B0]"
          >
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6">
              <div>
                <p className="text-[11px] uppercase tracking-[0.22em] text-[#2A3423] font-medium">
                  {t.catalog.kicker}
                </p>
                <h2 className="font-display text-3xl sm:text-5xl font-medium text-[#181D15] mt-1.5">
                  {ct.catalogUi.heading}
                </h2>
                <p className="text-sm text-[#485042] mt-2.5 max-w-2xl leading-relaxed">{ct.catalogUi.subheading}</p>
              </div>
              {currency !== 'EUR' && (
                <p className="text-[11px] text-[#5D6656]">{t.common.estimatedCurrencyNote}</p>
              )}
            </div>

            {/* Streamlined Ivory Toolbar: Active Category Status + Search + Sort */}
            <div className="bg-[#FDFCF9] border border-[#BAC6B0] shadow-[0_4px_14px_rgba(24,29,21,0.06)] p-3 sm:px-4 mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-display text-xl text-[#181D15] font-medium leading-none">
                  {activeCollection !== 'all'
                    ? ct.collections[activeCollection]
                    : activeUseArea !== 'all'
                      ? `${ct.useAreas.label} · ${ct.useAreas[activeUseArea]}`
                      : ct.collections.all}
                </span>
                <span className="font-mono text-xs text-[#5D6656] tabular-nums">
                  {ct.catalogUi.resultsCount
                    .replace('{shown}', String(Math.min(visibleCount, filteredProducts.length)))
                    .replace('{total}', String(filteredProducts.length))}
                </span>
                {(activeCollection !== 'all' ||
                  activeUseArea !== 'all' ||
                  activeCategory !== 'all' ||
                  searchQuery.trim() !== '') && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveCollection('all');
                      setActiveUseArea('all');
                      setActiveCategory('all');
                      setSearchQuery('');
                      syncUrl({ pathname: '/', hash: '', q: '' }, false);
                    }}
                    className="text-xs text-[#2A3423] hover:text-[#181D15] underline underline-offset-4 cursor-pointer"
                  >
                    {t.catalog.clearFilters}
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <div className="relative flex-1 sm:flex-initial">
                  <Search className="w-4 h-4 text-[#5D6656] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="catalog-search-input"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => handleSearchChange(e.target.value)}
                    placeholder={ct.nav.searchPlaceholder}
                    aria-label={ct.nav.searchPlaceholder}
                    className="w-full sm:w-64 ps-9 pe-8 py-2 bg-[#EEF2EA]/75 border border-[#BAC6B0] text-xs text-[#181D15] placeholder:text-[#6B7465] outline-none focus:bg-[#FDFCF9] focus:border-[#2A3423] transition-colors"
                  />
                  {searchQuery.trim() !== '' && (
                    <button
                      type="button"
                      onClick={() => handleSearchChange('')}
                      aria-label={t.catalog.clearFilters}
                      className="absolute end-2 top-1/2 -translate-y-1/2 p-1 text-[#5D6656] hover:text-[#181D15] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                {/* Mobile-only Filter & sort button */}
                <button
                  type="button"
                  onClick={() => setFilterSheetOpen(true)}
                  className="sm:hidden inline-flex items-center gap-1.5 px-3 py-2 border border-[#BAC6B0] bg-[#EEF2EA] text-xs text-[#181D15] whitespace-nowrap cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>{ct.catalogUi.filterAndSort}</span>
                </button>
                {/* Desktop sort */}
                <label className="hidden sm:flex items-center gap-2 border border-[#BAC6B0] bg-[#EEF2EA]/75 hover:border-[#6E7F5E] px-3 py-2 text-xs transition-colors">
                  <span className="text-[#5D6656] whitespace-nowrap">{t.catalog.sortLabel}</span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                    className="bg-transparent outline-none cursor-pointer text-[#181D15]"
                  >
                    <option value="featured">{t.catalog.sortFeatured}</option>
                    <option value="priceAsc">{t.catalog.sortPriceAsc}</option>
                    <option value="priceDesc">{t.catalog.sortPriceDesc}</option>
                    <option value="name">{t.catalog.sortName}</option>
                  </select>
                </label>
              </div>
            </div>

            {/* Optional Oils Sub-category Row (only shown when Botanical Oils is selected) */}
            {activeCollection === 'oils' && (
              <div className="hidden sm:flex flex-wrap items-center gap-2 pb-5">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    aria-pressed={activeCategory === cat}
                    onClick={() => setActiveCategory(cat)}
                    className={`px-3.5 py-1.5 text-xs border transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                      activeCategory === cat
                        ? 'bg-[#2A3423] text-[#FDFCF9] border-[#2A3423]'
                        : 'bg-[#FDFCF9] text-[#485042] border-[#BAC6B0] hover:border-[#2A3423] hover:text-[#181D15]'
                    }`}
                  >
                    {t.catalog.categories[cat]}
                  </button>
                ))}
              </div>
            )}

            {filteredProducts.length === 0 ? (
              <div className="py-16 text-center bg-[#FDFCF9] border border-[#BAC6B0] shadow-[0_4px_16px_rgba(24,29,21,0.06)]">
                <p className="text-sm text-[#485042]">{t.catalog.noResults}</p>
                <button
                  type="button"
                  onClick={() => {
                    setActiveCollection('all');
                    setActiveUseArea('all');
                    setActiveCategory('all');
                    setSearchQuery('');
                    syncUrl({ pathname: '/', hash: '', q: '' }, false);
                  }}
                  className="mt-4 px-5 py-2.5 border border-[#2A3423] bg-[#FDFCF9] text-[#181D15] hover:bg-[#2A3423] hover:text-[#FDFCF9] text-xs uppercase tracking-[0.12em] transition-colors cursor-pointer"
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
                  const href = `/product/${encodeURIComponent(product.slug)}?lang=${lang}`;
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
                      className="group bg-[#FDFCF9] border border-[#BAC6B0] flex flex-col justify-between shadow-[0_4px_16px_rgba(24,29,21,0.07)] hover:border-[#6E7F5E] hover:shadow-[0_18px_38px_-16px_rgba(24,29,21,0.2)] motion-safe:hover:-translate-y-0.5 transition-[transform,box-shadow,border-color] duration-200"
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
                                  ? 'bg-[#2A3423] text-[#FDFCF9] border-[#2A3423]'
                                  : 'bg-[#FDFCF9]/94 backdrop-blur-xs text-[#181D15] border-[#BAC6B0]'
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
                          <p className="text-[10px] uppercase tracking-[0.14em] text-[#5D6656] truncate">
                            <span className="font-mono text-[#74562B] tabular-nums me-1.5">No.{product.number}</span>
                            {isOilProduct(product)
                              ? t.formulationLabels[product.formulationType]
                              : ct.collections[product.collection || 'oils']}
                          </p>

                          <h3 className="font-display text-lg sm:text-[21px] font-medium text-[#181D15] leading-snug">
                            <a
                              href={href}
                              onClick={(e) => {
                                e.preventDefault();
                                handleOpenProduct(product);
                              }}
                              className="hover:text-[#2A3423] transition-colors after:absolute after:inset-0 after:z-10 focus-visible:outline-none focus-visible:underline"
                            >
                              {product.name[lang]}
                            </a>
                          </h3>

                          <p className="text-xs text-[#485042] line-clamp-1 leading-relaxed">
                            {product.subtitle[lang]}
                          </p>
                        </div>
                      </div>

                      <div className="relative z-20 px-3.5 pb-3.5 sm:px-4 sm:pb-4 pt-3 border-t border-[#E5EAE0] flex items-center justify-between gap-2">
                        <div>
                          <div className="font-mono text-xs sm:text-sm font-medium text-[#181D15] tabular-nums">
                            <span className="text-[10px] font-sans text-[#5D6656] me-1">{ct.catalogUi.fromPrice}</span>
                            <bdi dir="ltr">{formatPrice(minPrice, currency, lang)}</bdi>
                          </div>
                          <div className={`text-[10px] mt-0.5 ${firstAvailable ? 'text-[#2A3423]' : 'text-[#8F342A]'}`}>
                            {firstAvailable ? firstAvailable.size : t.catalog.outOfStock}
                          </div>
                        </div>

                        {firstAvailable ? (
                          <button
                            type="button"
                            onClick={() =>
                              addToCart(product, firstAvailable.size, firstAvailable.priceEur, false)
                            }
                            className={`px-3 sm:px-3.5 py-2 text-[11px] font-medium transition-colors duration-150 flex items-center gap-1 cursor-pointer shrink-0 ${
                              isAdded
                                ? 'bg-[#3A4830] text-[#FDFCF9]'
                                : 'bg-[#2A3423] text-[#FDFCF9] hover:bg-[#181D15]'
                            }`}
                          >
                            {isAdded ? <Check className="w-3 h-3" /> : null}
                            <span>{isAdded ? t.catalog.added : t.catalog.quickAdd}</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleOpenProduct(product)}
                            className="px-3 py-2 text-[11px] font-medium border border-[#8B6B3E] bg-[#FDFCF9] text-[#664A23] hover:bg-[#23301B] hover:text-[#FDFCF9] hover:border-[#23301B] transition-colors duration-150 cursor-pointer shrink-0 whitespace-nowrap"
                          >
                            {lang === 'fr'
                              ? 'Me prévenir'
                              : lang === 'de'
                                ? 'Benachrichtigen'
                                : lang === 'es'
                                  ? 'Avisarme'
                                  : lang === 'zh'
                                    ? '到货提醒'
                                    : lang === 'ar'
                                      ? 'نبّهني'
                                      : 'Notify me'}
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
              {filteredProducts.length > visibleCount && (
                <div className="mt-10 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount(filteredProducts.length)}
                    className="px-8 py-3.5 border border-[#2A3423] bg-[#FDFCF9] text-[#181D15] hover:bg-[#2A3423] hover:text-[#FDFCF9] text-xs uppercase tracking-[0.15em] font-medium shadow-[0_4px_14px_rgba(24,29,21,0.07)] transition-colors duration-200 cursor-pointer"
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

          {/* Section 4: The Hammam Ritual (4-step editorial band on soft Dadès Rose clay) */}
          <section id="hammam" className="scroll-mt-44 w-full surface-dades-rose border-y border-[#D9C0B5]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-22">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
                <div className="max-w-2xl">
                  <p className="font-display text-sm font-bold uppercase tracking-[0.18em] text-[#7A4A40]">
                    {ct.hammamBand.kicker}
                  </p>
                  <h2 className="font-display text-3xl sm:text-5xl font-bold text-[#151C12] mt-2">
                    {ct.hammamBand.heading}
                  </h2>
                  <p className="text-sm text-[#4F433E] mt-3 leading-relaxed">
                    {ct.hammamBand.intro}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const box = CATALOG_BY_ID['hammam-ritual-box'];
                    if (box) handleOpenProduct(box);
                  }}
                  className="group self-start md:self-auto shrink-0 inline-flex items-center gap-2 px-6 py-3.5 bg-[#2A3423] text-[#FDFCF9] hover:bg-[#181D15] text-xs uppercase tracking-[0.15em] font-medium transition-colors duration-200 cursor-pointer shadow-[0_6px_18px_-8px_rgba(24,29,21,0.3)]"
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
                      className="relative group bg-[#FDFCF9] border border-[#D7BFB4] hover:border-[#A88475] shadow-[0_4px_16px_rgba(38,22,18,0.08)] hover:shadow-[0_18px_38px_-16px_rgba(38,22,18,0.2)] motion-safe:hover:-translate-y-0.5 transition-[transform,box-shadow,border-color] duration-200 flex flex-col"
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
                        <div className="aspect-[4/5] w-full overflow-hidden bg-[#ECEFE8] relative">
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
                          <span className="absolute top-2.5 start-2.5 px-2.5 py-0.5 bg-[#FDFCF9]/94 border border-[#D7BFB4] font-mono text-[11px] tabular-nums text-[#8B6B3E] font-medium">
                            {step.number}
                          </span>
                        </div>
                        <div className="p-4 sm:p-5 space-y-1.5 flex-1">
                          <h3 className="font-display text-lg sm:text-xl font-medium text-[#181D15] group-hover:text-[#2A3423] transition-colors">
                            {step.title}
                          </h3>
                          <p className="text-xs text-[#485042] leading-relaxed">{step.text}</p>
                        </div>
                      </button>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Origins & Standards (Honest Framing) — extended with Our Atlas 3 landscapes */}
          <section id="cooperative" className="scroll-mt-44 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              <div className="lg:col-span-5 space-y-5">
                <div className="bg-[#FDFCF9] p-2.5 border border-[#BAC6B0] shadow-[0_14px_34px_-20px_rgba(24,29,21,0.2)] overflow-hidden">
                  <div className="aspect-[4/3] w-full overflow-hidden bg-[#ECEFE8]">
                    <ResponsivePicture
                      base={USER_ATTACHED_BASES.courtyardShowcase}
                      alt={t.cooperative.courtyardImageAlt}
                      width={1200}
                      height={670}
                      sizes="(max-width: 1024px) 100vw, 42vw"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
                <div className="bg-[#FDFCF9] p-2.5 border border-[#BAC6B0] shadow-[0_14px_34px_-20px_rgba(24,29,21,0.18)] overflow-hidden">
                  <div className="aspect-[16/10] w-full overflow-hidden bg-[#ECEFE8]">
                    <ResponsivePicture
                      base={MEDIA_IMAGE_BASES.cooperative}
                      alt={t.cooperative.cooperativeImageAlt}
                      width={1200}
                      height={750}
                      sizes="(max-width: 1024px) 100vw, 42vw"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              </div>
              <div className="lg:col-span-7 space-y-6">
                <div>
                  <p className="font-display text-sm font-bold uppercase tracking-[0.18em] text-[#74562B]">
                    {t.cooperative.kicker}
                  </p>
                  <h2 className="font-display text-3xl sm:text-5xl font-bold text-[#151C12] mt-2">
                    {t.cooperative.heading}
                  </h2>
                  <p className="text-[15px] text-[#485042] mt-3.5 leading-relaxed max-w-2xl">
                    {t.cooperative.body}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                  {t.cooperative.pillars.map((p) => (
                    <div
                      key={p.number}
                      className="bg-[#FDFCF9] border border-[#BAC6B0] p-5 space-y-2.5 shadow-[0_4px_16px_rgba(24,29,21,0.07)]"
                    >
                      <div className="flex items-center justify-between border-b border-[#E5EAE0] pb-2">
                        <span className="font-mono text-xs text-[#8B6B3E] tabular-nums">{p.number}</span>
                        <span aria-hidden="true" className="w-4 h-px bg-[#8B6B3E]/55" />
                      </div>
                      <h3 className="font-display text-xl text-[#181D15] leading-snug">{p.title}</h3>
                      <p className="text-xs text-[#485042] leading-relaxed">{p.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Our Atlas: 3 Documentary Origin Cards */}
            <div className="mt-16 pt-12">
              <BotanicalDivider className="mb-12" />
              <div className="mb-9 max-w-2xl">
                <p className="text-[11px] uppercase tracking-[0.22em] text-[#2A3423] font-medium">
                  {ct.ourAtlas.kicker}
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-medium text-[#181D15] mt-1.5">
                  {ct.ourAtlas.heading}
                </h2>
                <p className="text-sm text-[#485042] mt-2 leading-relaxed">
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
                      className="relative group bg-[#FDFCF9] border border-[#BAC6B0] hover:border-[#6E7F5E] shadow-[0_4px_16px_rgba(24,29,21,0.07)] hover:shadow-[0_18px_38px_-16px_rgba(24,29,21,0.2)] motion-safe:hover:-translate-y-0.5 transition-[transform,box-shadow,border-color] duration-200 overflow-hidden flex flex-col"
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
                        <div className="aspect-[3/2] w-full overflow-hidden bg-[#ECEFE8]">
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
                            <h3 className="font-display text-xl sm:text-2xl text-[#181D15] group-hover:text-[#2A3423] transition-colors flex items-center justify-between gap-2">
                              <span>{origin.title}</span>
                              <ArrowRight className="w-4 h-4 text-[#8B6B3E] rtl:rotate-180 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 shrink-0" />
                            </h3>
                            <p className="text-xs text-[#485042] leading-relaxed">{origin.note}</p>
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
                <div className="py-16 text-center text-xs text-[#5D6656] border-y border-[#BAC6B0]">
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

          {/* Why AtlasBotany Transparency Block + 4-Pair Botanical Comparison Table (code-split & deferred until near viewport) */}
          <DeferredBelowFold minHeightClass="min-h-[320px]" anchorId="botanical-guide">
            <BotanicalComparisonSection
              lang={lang}
              currency={currency}
              onOpenProduct={handleOpenProduct}
              onOpenWholesale={() => setWholesaleOpen(true)}
            />
          </DeferredBelowFold>

          {/* Honest FAQ */}
          <section id="faq" className="scroll-mt-44 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
            <BotanicalDivider className="mb-12" />
            <div className="text-center mb-10">
              <p className="text-[11px] uppercase tracking-[0.22em] text-[#2A3423] font-medium">
                {t.faq.kicker}
              </p>
              <h2 className="font-display text-3xl sm:text-5xl font-medium text-[#181D15] mt-2">
                {t.faq.heading}
              </h2>
              <p className="text-sm text-[#485042] mt-2.5 max-w-xl mx-auto">{t.faq.subtitle}</p>
              <button
                type="button"
                onClick={() => setAdvisorOpen(true)}
                className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 text-xs uppercase tracking-[0.14em] border border-[#2A3423] bg-[#FDFCF9] text-[#181D15] hover:bg-[#2A3423] hover:text-[#FDFCF9] shadow-[0_3px_12px_rgba(24,29,21,0.06)] transition-colors duration-200 cursor-pointer"
              >
                {t.nav.advisor}
              </button>
            </div>

            <div className="bg-[#FDFCF9] divide-y divide-[#E5EAE0] border border-[#BAC6B0] shadow-[0_8px_28px_-18px_rgba(24,29,21,0.16)]">
              {(showAllFaq ? [...t.faq.items, ...ct.extraFaq] : t.faq.items).map((item, idx) => {
                const open = openFaqIdx === idx;
                return (
                  <article key={idx}>
                    <h3>
                      <button
                        type="button"
                        onClick={() => {
                          const nextOpen = open ? null : idx;
                          setOpenFaqIdx(nextOpen);
                          trackEvent('faq_toggle', { question_index: idx + 1, expanded: nextOpen !== null, lang });
                        }}
                        aria-expanded={open}
                        className="w-full px-6 py-4.5 text-start flex items-center justify-between gap-4 hover:bg-[#EEF2EA]/75 transition-colors cursor-pointer"
                      >
                        <span className="font-display text-xl text-[#181D15] leading-snug">{item.q}</span>
                        <ChevronDown
                          className={`w-4 h-4 text-[#8B6B3E] shrink-0 transition-transform duration-200 ${
                            open ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                    </h3>
                    {open && (
                      <div className="px-6 pb-5 pt-0.5 text-sm text-[#485042] leading-relaxed">
                        {item.a}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
            {ct.extraFaq.length > 0 && (
              <div className="mt-5 text-center">
                <button
                  type="button"
                  onClick={() => setShowAllFaq((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.14em] text-[#2A3423] hover:text-[#181D15] border-b border-[#8B6B3E]/55 hover:border-[#181D15] pb-0.5 transition-colors cursor-pointer"
                >
                  {showAllFaq
                    ? lang === 'fr'
                      ? 'Afficher les 5 questions essentielles'
                      : lang === 'de'
                        ? 'Nur 5 Kernfragen anzeigen'
                        : lang === 'es'
                          ? 'Mostrar solo las 5 preguntas clave'
                          : lang === 'zh'
                            ? '仅显示 5 个核心问题'
                            : lang === 'ar'
                              ? 'عرض الأسئلة الخمسة الأساسية فقط'
                              : 'Show 5 core questions'
                    : lang === 'fr'
                      ? `Afficher ${ct.extraFaq.length} autres questions botaniques`
                      : lang === 'de'
                        ? `${ct.extraFaq.length} weitere Botanik-Fragen anzeigen`
                        : lang === 'es'
                          ? `Ver ${ct.extraFaq.length} preguntas botánicas más`
                          : lang === 'zh'
                            ? `展开更多 ${ct.extraFaq.length} 个植物护理问题`
                            : lang === 'ar'
                              ? `عرض ${ct.extraFaq.length} أسئلة نباتية إضافية`
                              : `Show ${ct.extraFaq.length} more botanical questions`}
                </button>
              </div>
            )}
          </section>

          {/* Subtle Seasonal Moroccan Harvests & Botanical Guide Newsletter Capture (code-split & deferred until near viewport) */}
          <DeferredBelowFold minHeightClass="min-h-[220px]">
            <HarvestNewsletterBand lang={lang} />
          </DeferredBelowFold>
        </main>

        {/* Footer on deep Atlas obsidian-olive with antique brass trim */}
        <footer className="bg-[#171C14] text-[#E6ECE0] border-t border-[#8B6B3E]/40">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
            <div className={`grid grid-cols-1 sm:grid-cols-2 ${showOwnerNotes ? 'lg:grid-cols-4' : 'lg:grid-cols-4'} gap-10 pb-12 border-b border-[#2A3324]`}>
              <div className="space-y-3.5">
                <div className="flex items-center gap-2.5">
                  <AtlasEmblem className="w-6 h-5 text-[#C9B382]" />
                  <span className="font-display text-2xl font-medium tracking-tight text-[#FDFCF9]">
                    AtlasBotany
                  </span>
                </div>
                <p className="text-xs text-[#BDC6B5] leading-relaxed max-w-xs">{t.footer.tagline}</p>
                <div className="pt-1 space-y-1 text-xs text-[#D5DDD0]">
                  <p>
                    <a
                      href="mailto:contact@atlasbotany.com"
                      className="text-[#C9B382] hover:text-[#FDFCF9] underline underline-offset-4 transition-colors"
                    >
                      contact@atlasbotany.com
                    </a>
                  </p>
                  <p className="text-[11px] text-[#9DA895]">
                    {lang === 'fr'
                      ? 'Réponse aux demandes sous 24 h'
                      : lang === 'de'
                        ? 'Antwort auf Anfragen binnen 24 Std.'
                        : lang === 'es'
                          ? 'Respuesta a consultas en menos de 24 h'
                          : lang === 'zh'
                            ? '订单与批次咨询 24 小时内回复'
                            : lang === 'ar'
                              ? 'الرد على الاستفسارات خلال 24 ساعة'
                              : 'Order & batch inquiries answered within 24h'}
                  </p>
                </div>
              </div>

              <div>
                <h3 className="text-[11px] uppercase tracking-[0.18em] text-[#C9B382] mb-3.5">
                  {ct.footerShopHeading}
                </h3>
                <ul className="space-y-2.5 text-xs text-[#D5DDD0]">
                  {activeCollections.map((col) => (
                    <li key={col.id}>
                      <button
                        type="button"
                        onClick={() => handleSelectCollection(col.id)}
                        className="hover:text-[#FDFCF9] transition-colors cursor-pointer"
                      >
                        {ct.collections[col.id]}
                      </button>
                    </li>
                  ))}
                  <li>
                    <button type="button" onClick={() => setAdvisorOpen(true)} className="hover:text-[#FDFCF9] transition-colors cursor-pointer">
                      {t.nav.advisor}
                    </button>
                  </li>
                  <li>
                    <button type="button" onClick={() => setWholesaleOpen(true)} className="hover:text-[#FDFCF9] transition-colors cursor-pointer">
                      {t.footer.wholesaleLink}
                    </button>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="text-[11px] uppercase tracking-[0.18em] text-[#C9B382] mb-3.5">
                  {t.footer.colPolicies}
                </h3>
                <ul className="space-y-2.5 text-xs text-[#D5DDD0]">
                  {POLICY_IDS.map((id) => (
                    <li key={id}>
                      <button
                        type="button"
                        onClick={() => setActivePolicy(id)}
                        className="hover:text-[#FDFCF9] transition-colors cursor-pointer"
                      >
                        {t.policies[id].title}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h3 className="text-[11px] uppercase tracking-[0.18em] text-[#C9B382] mb-3.5">
                  {showOwnerNotes
                    ? t.footer.colAiGeo
                    : lang === 'fr'
                      ? 'Livraison & Retours'
                      : lang === 'de'
                        ? 'Versand & Rückgabe'
                        : lang === 'es'
                          ? 'Envíos y Devoluciones'
                          : lang === 'zh'
                            ? '配送与退换说明'
                            : lang === 'ar'
                              ? 'الشحن والإرجاع'
                              : 'Shipping & Returns'}
                </h3>
                {showOwnerNotes ? (
                  <ul className="space-y-2.5 text-xs text-[#D5DDD0]">
                    <li>
                      <button type="button" onClick={() => setSchemaOpen(true)} className="hover:text-[#FDFCF9] transition-colors cursor-pointer">
                        {t.footer.aiDirectoryTitle}
                      </button>
                    </li>
                    <li><a href="/llms.txt" target="_blank" rel="noopener noreferrer" className="hover:text-[#FDFCF9] transition-colors">/llms.txt</a></li>
                    <li><a href="/api/catalog.json" target="_blank" rel="noopener noreferrer" className="hover:text-[#FDFCF9] transition-colors">/api/catalog.json</a></li>
                    <li><a href="/api/schema.json" target="_blank" rel="noopener noreferrer" className="hover:text-[#FDFCF9] transition-colors">/api/schema.json</a></li>
                  </ul>
                ) : (
                  <ul className="space-y-2 text-xs text-[#BDC6B5] leading-relaxed">
                    <li>
                      {lang === 'fr'
                        ? 'UE & international · 9,50 € forfait (gratuit dès 120 €)'
                        : lang === 'de'
                          ? 'EU & weltweit · 9,50 € pauschal (frei ab 120 €)'
                          : lang === 'es'
                            ? 'UE e internacional · 9,50 € tarifa plana (gratis desde 120 €)'
                            : lang === 'zh'
                              ? '欧盟及国际配送 · €9.50 固定运费（满 €120 免邮）'
                              : lang === 'ar'
                                ? 'شحن لأوروبا والعالم · 9.50€ ثابت (مجاني من 120€)'
                                : 'EU & international · €9.50 flat rate (free from €120)'}
                    </li>
                    <li>
                      {lang === 'fr'
                        ? 'Retours acceptés sous 14 jours sur flacons non ouverts'
                        : lang === 'de'
                          ? '14 Tage Rückgabe für ungeöffnete Flaschen'
                          : lang === 'es'
                            ? 'Devoluciones en 14 días en envases sin abrir'
                            : lang === 'zh'
                              ? '未开封产品支持 14 天退换 · 可按需索取批次 COA'
                              : lang === 'ar'
                                ? 'إرجاع خلال 14 يوماً للعبوات غير المفتوحة'
                                : '14-day returns on unopened bottles · Batch COA on request'}
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => setActivePolicy('shipping')}
                        className="text-[#C9B382] hover:text-[#FDFCF9] underline underline-offset-4 transition-colors cursor-pointer"
                      >
                        {t.policies.shipping.title}
                      </button>
                    </li>
                  </ul>
                )}
              </div>
            </div>

            <div className="pt-7 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-[#9DA895]">
              <span>{t.footer.rights}</span>
              <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
                <span>{t.footer.location}</span>
                <span aria-hidden="true" className="text-[#8B6B3E]/70">·</span>
                <time dateTime={CATALOG_LAST_UPDATED} className="font-mono text-[#BDC6B5]">
                  {CATALOG_LAST_UPDATED}
                </time>
              </div>
            </div>
          </div>
        </footer>

        {/* Subtle non-blocking Bag Confirmation Toast */}
        {bagToast && !bagOpen && (
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-5 end-5 z-40 max-w-xs sm:max-w-sm bg-[#181D15] text-[#FDFCF9] border border-[#8B6B3E]/45 shadow-[0_18px_40px_rgba(24,29,21,0.3)] px-4 py-3 flex items-center gap-3 animate-modal-in"
          >
            <span className="w-6 h-6 rounded-full bg-[#2A3423] text-[#FDFCF9] flex items-center justify-center shrink-0">
              <Check className="w-3.5 h-3.5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium truncate">{bagToast.name}</p>
              <p className="text-[11px] text-[#C5CEBC] truncate">
                <bdi dir="ltr">{bagToast.size}</bdi> · {t.catalog.added}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setBagToast(null);
                setBagOpen(true);
              }}
              className="shrink-0 px-2.5 py-1.5 text-[11px] uppercase tracking-[0.12em] bg-[#FDFCF9] text-[#181D15] hover:bg-[#E7EDE2] font-medium transition-colors cursor-pointer"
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
            className="fixed bottom-5 start-5 z-30 w-10 h-10 bg-[#FDFCF9]/95 backdrop-blur-xs border border-[#BAC6B0] text-[#181D15] hover:bg-[#2A3423] hover:text-[#FDFCF9] hover:border-[#2A3423] shadow-[0_8px_22px_rgba(24,29,21,0.14)] flex items-center justify-center transition-colors duration-200 cursor-pointer"
          >
            <ArrowUp className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Accessible Dialogs & Drawers rendered outside inert #app-main-shell (code-split on demand) */}
      <Suspense fallback={null}>
        {activeSelectedOil && (
          <ProductDetailModal
            product={activeSelectedOil}
            lang={lang}
            currency={currency}
            isSaved={savedIds.includes(activeSelectedOil.id)}
            savedIds={savedIds}
            onToggleSave={toggleSave}
            onClose={handleCloseOil}
            onAddToCart={addToCart}
            onOpenProduct={handleOpenProduct}
          />
        )}

        {bagOpen && (
          <CartDrawer
            open={bagOpen}
            items={cart}
            liveCatalog={liveCatalog}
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
            onBrowseCollection={() => scrollToCollection()}
          />
        )}

        {accountOpen && (
          <AccountDrawer
            open={accountOpen}
            onClose={() => setAccountOpen(false)}
            lang={lang}
            currency={currency}
            savedIds={savedIds}
            onOpenAdmin={() => setAdminOpen(true)}
          />
        )}

        {savedOpen && (
          <SavedDrawer
            open={savedOpen}
            onClose={() => setSavedOpen(false)}
            savedItems={savedOils}
            lang={lang}
            currency={currency}
            onRemove={toggleSave}
            onOpenProduct={(p) => handleOpenProduct(p)}
          />
        )}

        {mobileMenuOpen && (
          <MobileMenuDrawer
            open={mobileMenuOpen}
            onClose={() => setMobileMenuOpen(false)}
            lang={lang}
            currency={currency}
            savedCount={savedIds.length}
            searchQuery={searchQuery}
            showOwnerNotes={showOwnerNotes}
            onSearchChange={handleSearchChange}
            onSelectCollection={(col) => handleSelectCollection(col)}
            onSelectUseArea={(area) => handleSelectUseArea(area)}
            onNavigateSection={(sectionId) => scrollToSection(sectionId)}
            onChangeLang={handleChangeLang}
            onChangeCurrency={setCurrency}
            onOpenSaved={() => setSavedOpen(true)}
            onOpenAdvisor={() => setAdvisorOpen(true)}
            onOpenWholesale={() => setWholesaleOpen(true)}
            onOpenPolicy={(id) => setActivePolicy(id)}
          />
        )}
        {/* Mobile Filter & Sort Sheet (code-split; loads AccessibleDialog only on open) */}
        {filterSheetOpen && (
          <MobileFilterSheet
            open={filterSheetOpen}
            onClose={() => setFilterSheetOpen(false)}
            lang={lang}
            sortBy={sortBy}
            onChangeSortBy={setSortBy}
            activeCollection={activeCollection}
            activeCategory={activeCategory}
            categories={categories}
            onChangeCategory={setActiveCategory}
            resultCount={filteredProducts.length}
          />
        )}
      </Suspense>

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
        {activePolicy && (
          <PolicyModal
            policyId={activePolicy}
            lang={lang}
            onClose={() => setActivePolicy(null)}
            onSelectPolicy={(id) => setActivePolicy(id)}
          />
        )}
        {schemaOpen && (
          <SchemaDirectoryModal open={schemaOpen} onClose={() => setSchemaOpen(false)} lang={lang} />
        )}
        {adminOpen && isAdmin && (
          <AdminModal
            open={adminOpen}
            onClose={() => setAdminOpen(false)}
            currency={currency}
            productOverrides={productOverrides}
            onOverridesUpdated={setProductOverrides}
          />
        )}
      </Suspense>
    </>
  );
}
