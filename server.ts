import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';
import zlib from 'zlib';
import express, { type NextFunction, type Request, type Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import { OILS } from './src/data/oils.ts';
import {
  CATALOG,
  CATALOG_BY_ID,
  getActiveCollections,
  getActiveUseAreas,
  getSetValueEur,
  getStartingPriceEur,
  isOilProduct,
  isSetProduct,
} from './src/data/catalog.ts';
import { SKU_IMAGE_BASES } from './src/data/assets.ts';
import { TRANSLATIONS } from './src/data/translations.ts';
import { CATALOG_TRANSLATIONS } from './src/data/translationsCatalog.ts';
import { priceOrderItems, FREE_SHIPPING_THRESHOLD_EUR, FLAT_SHIPPING_FEE_EUR } from './src/utils/commerce.ts';
import { buildAtlasBotanyJsonLd, buildProductSchema, CATALOG_LAST_UPDATED } from './src/utils/seoSchema.ts';
import type { CatalogProduct, CollectionId, Language, UseArea } from './src/types.ts';

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';
const DEFAULT_PUBLIC_SITE_URL = 'https://atlasbotany.ai.studio';
const ALL_LANGS: Language[] = ['en', 'fr', 'de', 'es', 'zh', 'ar'];
const VALID_COLLECTIONS = new Set<string>(['oils', 'floral_waters', 'hammam', 'sets', 'accessories']);
const VALID_USE_AREAS = new Set<string>(['face', 'hair', 'body']);

// Shared server-side Gemini clients (never exposed to browser)
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const mediaBetaAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: { timeout: 300_000, headers: { 'User-Agent': 'aistudio-build' } },
});

function parseLanguage(raw: unknown): Language {
  const s = String(raw || 'en').toLowerCase();
  if (s === 'fr' || s === 'de' || s === 'es' || s === 'zh' || s === 'ar') return s;
  return 'en';
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function getBaseUrl(req: Request): string {
  const explicitPublic = process.env.PUBLIC_SITE_URL?.trim();
  if (explicitPublic && explicitPublic.startsWith('http')) {
    return explicitPublic.replace(/\/$/, '');
  }
  const proto = (req.headers['x-forwarded-proto'] as string)?.split(',')[0]?.trim() || req.protocol || 'https';
  const forwardedHost = (req.headers['x-forwarded-host'] as string)?.split(',')[0]?.trim();
  const reqHost = forwardedHost || req.get('host') || '';
  const isInternalHost =
    !reqHost ||
    reqHost.includes('.run.app') ||
    reqHost.startsWith('localhost') ||
    reqHost.startsWith('127.0.0.1');

  if (!isInternalHost) {
    return `${proto}://${reqHost}`.replace(/\/$/, '');
  }
  if (isProduction) {
    return DEFAULT_PUBLIC_SITE_URL;
  }
  if (process.env.APP_URL && process.env.APP_URL.startsWith('http') && !process.env.APP_URL.includes('.run.app')) {
    return process.env.APP_URL.replace(/\/$/, '');
  }
  return reqHost ? `${proto}://${reqHost}`.replace(/\/$/, '') : DEFAULT_PUBLIC_SITE_URL;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) && email.length <= 200;
}

function getClientKey(req: Request): string {
  const fwd = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim();
  return fwd || req.socket.remoteAddress || 'unknown';
}

// Simple in-memory sliding-window rate limiter per IP + bucket
const rateBuckets = new Map<string, number[]>();
function checkRateLimit(bucket: string, key: string, maxRequests: number, windowMs: number): boolean {
  const id = `${bucket}:${key}`;
  const now = Date.now();
  const recent = (rateBuckets.get(id) || []).filter((ts) => now - ts < windowMs);
  if (recent.length >= maxRequests) {
    rateBuckets.set(id, recent);
    return false;
  }
  recent.push(now);
  rateBuckets.set(id, recent);
  if (rateBuckets.size > 5000) {
    for (const [k, list] of rateBuckets) {
      if (list.every((ts) => now - ts >= windowMs)) rateBuckets.delete(k);
    }
  }
  return true;
}

// Duplicate submission idempotency cache (only caches ACCEPTED webhook responses)
const idempotencyCache = new Map<string, { ts: number; body: Record<string, unknown> }>();
function getCachedIdempotency(key: string): Record<string, unknown> | null {
  const now = Date.now();
  const hit = idempotencyCache.get(key);
  if (!hit) return null;
  if (now - hit.ts > 15 * 60_000) {
    idempotencyCache.delete(key);
    return null;
  }
  return hit.body;
}
function setCachedIdempotency(key: string, body: Record<string, unknown>): void {
  if (idempotencyCache.size > 1000) {
    const oldest = idempotencyCache.keys().next().value;
    if (oldest) idempotencyCache.delete(oldest);
  }
  idempotencyCache.set(key, { ts: Date.now(), body });
}

function getUpstreamErrorMessage(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
    return { status: 403, message: 'AI service credentials are invalid or restricted.' };
  }
  if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429') || msg.includes('quota')) {
    return { status: 429, message: 'AI service quota exceeded. Please try again later.' };
  }
  return { status: 500, message: 'Upstream AI service error.' };
}

async function postJsonWithTimeout(url: string, payload: Record<string, unknown>, timeoutMs = 10_000): Promise<globalThis.Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

function safeJsonLdString(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

const OG_LOCALE_BY_LANG: Record<Language, string> = {
  en: 'en_US',
  fr: 'fr_FR',
  de: 'de_DE',
  es: 'es_ES',
  zh: 'zh_CN',
  ar: 'ar_MA',
};

function fitMetaText(input: string, maxLen: number): string {
  const clean = input.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  const slice = clean.slice(0, maxLen - 1);
  const lastSpace = slice.lastIndexOf(' ');
  const trimmed = lastSpace > Math.floor(maxLen * 0.6) ? slice.slice(0, lastSpace) : slice;
  return `${trimmed.replace(/[,;:–—-]+$/, '').trim()}…`;
}

function fitMetaTitle(primary: string, brandSuffix = ' — AtlasBotany', maxLen = 60): string {
  const clean = primary.replace(/\s+/g, ' ').trim();
  if (clean.includes('AtlasBotany')) {
    return fitMetaText(clean, maxLen);
  }
  const combined = `${clean}${brandSuffix}`;
  if (combined.length <= maxLen) return combined;
  const shortSuffix = ' | AtlasBotany';
  const maxPrimary = Math.max(12, maxLen - shortSuffix.length);
  return `${fitMetaText(clean, maxPrimary)}${shortSuffix}`;
}

function renderCrawlerFallbackHtml(
  lang: Language,
  baseUrl: string,
  activeProduct: CatalogProduct | null,
  activeCollection: CollectionId | null,
  activeUseArea: UseArea | null
): string {
  const t = TRANSLATIONS[lang];
  const ct = CATALOG_TRANSLATIONS[lang];
  const collections = getActiveCollections(CATALOG);

  const navLinks = collections
    .map(
      (c) =>
        `<a href="${escapeHtml(`${baseUrl}/shop/${c.id}?lang=${lang}`)}">${escapeHtml(ct.collections[c.id])}</a>`
    )
    .join(' · ');

  const headerHtml = `<header>
    <div class="bg-[#1C2517] text-[#FDFCF9] border-b-2 border-[#B38E52]/65">
      <div class="max-w-7xl mx-auto px-2 sm:px-6 lg:px-8 py-2 sm:py-2.5 flex items-center justify-between gap-2 text-xs font-bold">
        <span class="hidden lg:inline text-[#E6DFCE]">${escapeHtml(t.footer.location)}</span>
        <nav aria-label="Language" class="flex items-center justify-between sm:justify-center gap-1 w-full sm:w-auto">
          <a href="${escapeHtml(`${baseUrl}/?lang=en`)}" class="px-1.5 py-1.5 text-[11px] sm:text-sm text-[#FDFCF9] no-underline">English</a>
          <a href="${escapeHtml(`${baseUrl}/?lang=fr`)}" class="px-1.5 py-1.5 text-[11px] sm:text-sm text-[#F5F3EC] no-underline">Français</a>
          <a href="${escapeHtml(`${baseUrl}/?lang=de`)}" class="px-1.5 py-1.5 text-[11px] sm:text-sm text-[#F5F3EC] no-underline">Deutsch</a>
          <a href="${escapeHtml(`${baseUrl}/?lang=es`)}" class="px-1.5 py-1.5 text-[11px] sm:text-sm text-[#F5F3EC] no-underline">Español</a>
          <a href="${escapeHtml(`${baseUrl}/?lang=zh`)}" class="px-1.5 py-1.5 text-[11px] sm:text-sm text-[#F5F3EC] no-underline">中文</a>
          <a href="${escapeHtml(`${baseUrl}/?lang=ar`)}" class="px-1.5 py-1.5 text-[11px] sm:text-sm text-[#F5F3EC] no-underline">العربية</a>
        </nav>
      </div>
    </div>
    <div class="bg-[#FDFCF9] border-b border-[#C6D0BE]">
      <div class="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-3">
        <a href="${escapeHtml(`${baseUrl}/?lang=${lang}`)}" class="font-display text-[22px] sm:text-[26px] font-bold tracking-tight text-[#182213] no-underline">AtlasBotany</a>
        <nav aria-label="Primary navigation" class="hidden lg:flex items-center gap-5 text-[13px] font-bold text-[#1D2818]">${navLinks}</nav>
      </div>
    </div>
    <div class="bg-[#EEF3E8] border-b border-[#BAC6B0] h-[44px]" aria-hidden="true"></div>
  </header>`;

  const footerHtml = `<footer>
    <p><strong>AtlasBotany</strong> — Single-origin Moroccan botanical oils, hydrosols, True Aloe soothing care, and traditional hammam rituals. Free EU &amp; international shipping from €${FREE_SHIPPING_THRESHOLD_EUR} (€${FLAT_SHIPPING_FEE_EUR.toFixed(2)} flat rate below). 14-day returns on unopened bottles. Contact: <a href="mailto:contact@atlasbotany.com">contact@atlasbotany.com</a>.</p>
    <p><a href="${escapeHtml(`${baseUrl}/llms.txt`)}">llms.txt</a> · <a href="${escapeHtml(`${baseUrl}/sitemap.xml`)}">sitemap.xml</a> · <a href="${escapeHtml(`${baseUrl}/api/catalog.json?lang=${lang}`)}">Catalog JSON</a></p>
  </footer>`;

  if (activeProduct) {
    const variantsHtml = activeProduct.variants
      .map(
        (v) =>
          `<li>${escapeHtml(v.size)} — €${v.priceEur.toFixed(2)} (${v.inStock ? 'Available' : 'Out of stock'})</li>`
      )
      .join('');
    const inciLine =
      'inci' in activeProduct && activeProduct.inci
        ? `<p><strong>INCI:</strong> ${escapeHtml(activeProduct.inci)}</p>`
        : '';
    return `${headerHtml}
    <main data-ssr-crawler-view="true">
      <article>
        <nav aria-label="Breadcrumb"><a href="${escapeHtml(`${baseUrl}/?lang=${lang}`)}">AtlasBotany</a> / <a href="${escapeHtml(`${baseUrl}/shop/${activeProduct.collection || 'oils'}?lang=${lang}`)}">${escapeHtml(ct.collections[activeProduct.collection || 'oils'])}</a></nav>
        <h1>${escapeHtml(activeProduct.name[lang])}</h1>
        <p>${escapeHtml(activeProduct.subtitle[lang])}</p>
        <p>${escapeHtml(activeProduct.description[lang])}</p>
        ${inciLine}
        <p><strong>Origin:</strong> ${escapeHtml(activeProduct.region)}</p>
        <h2>Sizes &amp; Prices (EUR)</h2>
        <ul>${variantsHtml}</ul>
        <h2>How to use this botanical</h2>
        <p>${escapeHtml(activeProduct.ritual[lang])}</p>
        <h2>Safety &amp; storage guidance</h2>
        <p>${escapeHtml(activeProduct.safetyNote[lang])}</p>
      </article>
    </main>
    ${footerHtml}`;
  }

  const visibleProducts = CATALOG.filter((p) => {
    if (activeCollection && p.collection !== activeCollection) return false;
    if (activeUseArea && !(p.useAreas || []).includes(activeUseArea)) return false;
    return true;
  });

  const pageH1 = activeCollection
    ? `${ct.collections[activeCollection]} — Single-Origin Moroccan Botanicals`
    : activeUseArea
      ? `${ct.useAreas[activeUseArea]} — Moroccan Botanical Care`
      : 'Single-Origin Moroccan Botanical Oils, Hydrosols & Hammam Rituals';

  const collectionLinks = collections
    .map(
      (c) =>
        `<li><a href="${escapeHtml(`${baseUrl}/shop/${c.id}?lang=${lang}`)}">${escapeHtml(ct.collections[c.id])}</a>: ${escapeHtml(String(ct.collections[`${c.id}Desc` as keyof typeof ct.collections] || ''))}</li>`
    )
    .join('');

  const productItems = visibleProducts
    .map((p) => {
      const low = getStartingPriceEur(p);
      const inci = 'inci' in p && p.inci ? ` (${escapeHtml(p.inci)})` : '';
      return `<li><article><h3><a href="${escapeHtml(`${baseUrl}/product/${encodeURIComponent(p.slug)}?lang=${lang}`)}">No.${escapeHtml(p.number)} ${escapeHtml(p.name[lang])}</a></h3><p>${escapeHtml(p.subtitle[lang])}${inci} — From €${low.toFixed(2)} · ${escapeHtml(p.region)}.</p></article></li>`;
    })
    .join('');

  const hammamSteps = ct.hammamBand.steps
    .map(
      (s) =>
        `<li><h3>${escapeHtml(s.number)} ${escapeHtml(s.title)}</h3><p>${escapeHtml(s.text)}</p></li>`
    )
    .join('');

  const faqHtml = [...t.faq.items, ...ct.extraFaq]
    .map((f) => `<article><h3>${escapeHtml(f.q)}</h3><p>${escapeHtml(f.a)}</p></article>`)
    .join('');

  const comparisonPairs = [
    {
      pair: 'Prickly Pear Seed Oil vs. Cosmetic Argan Oil',
      diff: 'Prickly Pear is cold-pressed from tiny cactus seeds (ultra-light, high linoleic acid & vitamin E). Cosmetic Argan is cold-pressed from unroasted Souss-Massa kernels (silky everyday face, hair & body nourisher).',
      ids: ['prickly-pear-seed', 'cosmetic-argan'],
    },
    {
      pair: 'Cosmetic Argan Oil vs. Culinary Argan Oil',
      diff: 'Cosmetic Argan uses unroasted kernels (pale gold, external use). Culinary Argan uses gently toasted kernels (deep amber, roasted-hazelnut aroma, food grade).',
      ids: ['cosmetic-argan', 'culinary-argan'],
    },
    {
      pair: 'Damask Rose Water vs. Orange Blossom Water',
      diff: 'Damask Rose Water is distilled from Kelâat M’Gouna Rosa damascena petals (soft floral, pairs with rhassoul clay). Orange Blossom Water is distilled from bitter-orange blossoms (calming citrus-floral evening mist).',
      ids: ['damask-rose-water', 'orange-blossom-water'],
    },
    {
      pair: 'Botanical Macerate vs. Steam-Distilled Essential Oil',
      diff: 'Botanical macerates infuse whole flowers into carrier oil (ready to apply neat). Essential oils are concentrated steam distillates that must be diluted to 0.5–2% in a carrier oil.',
      ids: ['damask-rose-elixir', 'rosemary-essential'],
    },
    {
      pair: 'True Aloe Inner-Leaf Gel vs. Damask Rose Water',
      diff: 'True Aloe Inner-Leaf Gel (Aloe barbadensis Miller, aloin-free, ~99% water rich in polysaccharides) cools sunburn, minor heat, and post-shave irritation. Damask Rose Water is a light steam-distilled floral toner for daily misting and rhassoul clay masks.',
      ids: ['aloe-vera-inner-gel', 'damask-rose-water'],
    },
  ];
  const comparisonRows = comparisonPairs
    .map((row) => {
      const prices = row.ids
        .map((id) => CATALOG_BY_ID[id])
        .filter((p): p is CatalogProduct => Boolean(p))
        .map((p) => `<a href="${escapeHtml(`${baseUrl}/product/${encodeURIComponent(p.slug)}?lang=${lang}`)}">No.${escapeHtml(p.number)} ${escapeHtml(p.name[lang])}</a> (€${getStartingPriceEur(p).toFixed(2)})`)
        .join(' vs. ');
      return `<tr><td>${escapeHtml(row.pair)}</td><td>${escapeHtml(row.diff)}</td><td>${prices}</td></tr>`;
    })
    .join('');

  return `${headerHtml}
  <main data-ssr-crawler-view="true">
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-7 pb-8 lg:pt-10 lg:pb-11">
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-11 items-center">
        <div class="lg:col-span-6 space-y-4">
          <div class="inline-flex items-center gap-2 text-[#74562B]">
            <span class="font-display text-sm sm:text-base font-bold uppercase tracking-[0.16em]">${escapeHtml(t.hero.kicker)}</span>
          </div>
          <div class="space-y-3">
            <p class="font-display italic text-lg sm:text-xl text-[#74562B] leading-snug">${escapeHtml(t.hero.title)}</p>
            <h1 class="font-display text-[2.2rem] sm:text-[2.95rem] lg:text-[3.45rem] font-bold text-[#151C12] leading-[1.06] tracking-[-0.015em]">${escapeHtml(pageH1)}</h1>
            <div aria-hidden="true" class="w-16 h-[2px] bg-[#8B6B3E]"></div>
          </div>
          <p class="text-sm sm:text-[15px] text-[#3F483A] leading-relaxed max-w-lg">${escapeHtml(t.hero.subtitle)}</p>
          <div class="flex flex-wrap items-center gap-3 pt-1.5">
            <a href="#collection" class="inline-flex items-center gap-2.5 px-6 py-3.5 bg-[#23301B] text-[#FDFCF9] text-xs uppercase tracking-[0.15em] font-semibold no-underline">${escapeHtml(t.hero.primaryCta)}</a>
            <a href="#botanical-guide" class="px-6 py-3.5 border border-[#23301B] bg-[#FDFCF9] text-[#181D15] text-xs uppercase tracking-[0.15em] font-semibold no-underline">${escapeHtml(t.hero.secondaryCta)}</a>
          </div>
        </div>
        <div class="lg:col-span-6">
          <div class="bg-[#FDFCF9] p-2 sm:p-2.5 border border-[#BAC6B0]">
            <div class="aspect-[4/3] w-full overflow-hidden bg-[#ECEFE8]">
              <picture class="block w-full h-full">
                <source type="image/avif" srcset="/images/hero-showcase-400.avif 400w, /images/hero-showcase-800.avif 800w, /images/hero-showcase-1200.avif 1200w" sizes="(max-width: 1024px) 100vw, 50vw" />
                <source type="image/webp" srcset="/images/hero-showcase-400.webp 400w, /images/hero-showcase-800.webp 800w, /images/hero-showcase-1200.webp 1200w" sizes="(max-width: 1024px) 100vw, 50vw" />
                <img src="/images/hero-showcase-800.webp" alt="${escapeHtml(t.hero.imageAlt)}" width="1200" height="896" loading="eager" fetchpriority="high" decoding="async" class="w-full h-full object-cover" />
              </picture>
            </div>
          </div>
        </div>
      </div>
    </section>
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12 space-y-6 text-sm text-[#3F483A]">
      <p>EU &amp; international shipping: free from €${FREE_SHIPPING_THRESHOLD_EUR} (€${FLAT_SHIPPING_FEE_EUR.toFixed(2)} flat rate below €${FREE_SHIPPING_THRESHOLD_EUR}); order inquiries answered within 24 hours; batch &amp; COA docs available on request. Catalog last updated: <time datetime="${CATALOG_LAST_UPDATED}">${CATALOG_LAST_UPDATED}</time>.</p>
      <section><h2>Shop by Type (${collections.length} Collections)</h2><ul>${collectionLinks}</ul></section>
      <section id="botanical-guide">
        <article>
          <h2>Why choose AtlasBotany for Moroccan botanicals?</h2>
          <p>AtlasBotany sources directly from Souss-Massa (argan, prickly pear &amp; True Aloe), Kelâat M’Gouna in the Dadès Valley (damask rose), and the Moulouya Valley in the Middle Atlas (Jbel rhassoul clay), with 100% single-ingredient INCI transparency, batch COA sheets on request, and spa &amp; wholesale support.</p>
          <h2>How do Morocco’s core botanicals compare?</h2>
          <table><thead><tr><th>Comparison</th><th>Key Difference</th><th>Products &amp; Starting Price</th></tr></thead><tbody>${comparisonRows}</tbody></table>
        </article>
      </section>
      <section id="collection"><h2>${escapeHtml(ct.catalogUi.heading)} (${visibleProducts.length})</h2><ul>${productItems}</ul></section>
      <section><h2>${escapeHtml(ct.hammamBand.heading)}</h2><p>${escapeHtml(ct.hammamBand.intro)}</p><ol>${hammamSteps}</ol></section>
      <section><h2>${escapeHtml(t.faq.heading)}</h2>${faqHtml}</section>
    </div>
  </main>
  ${footerHtml}`;
}

export function buildSitemapXml(baseUrl: string): string {
  const cleanBase = baseUrl.replace(/\/$/, '');
  const urls: string[] = [];

  for (const lang of ALL_LANGS) {
    const alternates = ALL_LANGS.map(
      (l) => `    <xhtml:link rel="alternate" hreflang="${l}" href="${escapeHtml(`${cleanBase}/?lang=${l}`)}" />`
    )
      .concat(`    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeHtml(`${cleanBase}/?lang=en`)}" />`)
      .join('\n');
    urls.push(`  <url>\n    <loc>${escapeHtml(`${cleanBase}/?lang=${lang}`)}</loc>\n    <lastmod>${CATALOG_LAST_UPDATED}</lastmod>\n${alternates}\n    <changefreq>weekly</changefreq>\n    <priority>${lang === 'en' ? '1.0' : '0.9'}</priority>\n  </url>`);
  }

  for (const col of getActiveCollections(CATALOG)) {
    urls.push(`  <url>\n    <loc>${escapeHtml(`${cleanBase}/shop/${col.id}?lang=en`)}</loc>\n    <lastmod>${CATALOG_LAST_UPDATED}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.85</priority>\n  </url>`);
  }

  for (const area of getActiveUseAreas(CATALOG)) {
    urls.push(`  <url>\n    <loc>${escapeHtml(`${cleanBase}/need/${area}?lang=en`)}</loc>\n    <lastmod>${CATALOG_LAST_UPDATED}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>`);
  }

  for (const product of CATALOG) {
    urls.push(`  <url>\n    <loc>${escapeHtml(`${cleanBase}/product/${encodeURIComponent(product.slug)}?lang=${langForSitemap}`)}</loc>\n    <lastmod>${CATALOG_LAST_UPDATED}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>`);
  }

  urls.push(`  <url>\n    <loc>${escapeHtml(`${cleanBase}/llms.txt`)}</loc>\n    <lastmod>${CATALOG_LAST_UPDATED}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.7</priority>\n  </url>`);
  urls.push(`  <url>\n    <loc>${escapeHtml(`${cleanBase}/llms-full.txt`)}</loc>\n    <lastmod>${CATALOG_LAST_UPDATED}</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>0.7</priority>\n  </url>`);

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`;
}

const langForSitemap = 'en';

export function injectLocalizedHeadAndJsonLd(
  html: string,
  req: Request,
  routeContext?: { product?: CatalogProduct | null; collection?: CollectionId | null; useArea?: UseArea | null }
): string {
  const lang = parseLanguage(req.query.lang);
  const t = TRANSLATIONS[lang];
  const ct = CATALOG_TRANSLATIONS[lang];
  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  const querySlug = req.query.oil ? String(req.query.oil) : null;
  const activeProduct =
    routeContext?.product !== undefined
      ? routeContext.product
      : querySlug
        ? CATALOG.find((p) => p.slug === querySlug || p.id === querySlug) || null
        : null;
  const activeCollection = routeContext?.collection ?? null;
  const activeUseArea = routeContext?.useArea ?? null;

  const baseUrl = getBaseUrl(req);
  const schema = buildAtlasBotanyJsonLd(lang, baseUrl, activeProduct);
  const jsonTag = `<script id="atlasbotany-jsonld" type="application/ld+json">${safeJsonLdString(schema)}</script>`;

  let title = fitMetaTitle(t.seoTitle, '', 60);
  let description = fitMetaText(t.seoDescription, 155);
  let canonicalPath = `/?lang=${lang}`;
  let ogImage = `${baseUrl}/images/hero-showcase-1200.webp`;
  let ogImageAlt = t.hero.imageAlt;
  const ogType = activeProduct ? 'product' : 'website';
  const ogLocale = OG_LOCALE_BY_LANG[lang] || 'en_US';

  if (activeProduct) {
    title = fitMetaTitle(activeProduct.name[lang], ' — AtlasBotany', 60);
    description = fitMetaText(activeProduct.description[lang], 155);
    canonicalPath = `/product/${encodeURIComponent(activeProduct.slug)}?lang=${lang}`;
    const imgBase = SKU_IMAGE_BASES[activeProduct.id];
    if (imgBase) ogImage = `${baseUrl}/images/${imgBase}-1200.webp`;
    ogImageAlt = `${activeProduct.name[lang]} — ${activeProduct.region}`;
  } else if (activeCollection) {
    title = fitMetaTitle(ct.collections[activeCollection], ' — AtlasBotany', 60);
    description = fitMetaText(
      String(ct.collections[`${activeCollection}Desc` as keyof typeof ct.collections] || t.seoDescription),
      155
    );
    canonicalPath = `/shop/${activeCollection}?lang=${lang}`;
  } else if (activeUseArea) {
    title = fitMetaTitle(ct.useAreas[activeUseArea], ' — AtlasBotany', 60);
    description = fitMetaText(
      String(ct.useAreas[`${activeUseArea}Desc` as keyof typeof ct.useAreas] || t.seoDescription),
      155
    );
    canonicalPath = `/need/${activeUseArea}?lang=${lang}`;
  }

  const canonicalUrl = `${baseUrl}${canonicalPath}`;
  // Default to indexable for search engines & AI crawlers; explicitly set PREVIEW_NOINDEX=true to pause indexing
  const shouldNoIndex = process.env.PREVIEW_NOINDEX === 'true';
  const robotsValue = shouldNoIndex
    ? 'noindex, nofollow'
    : 'index, follow, max-image-preview:large, max-snippet:-1';

  const makeLangUrl = (l: Language) => {
    if (activeProduct) return `${baseUrl}/product/${encodeURIComponent(activeProduct.slug)}?lang=${l}`;
    if (activeCollection) return `${baseUrl}/shop/${activeCollection}?lang=${l}`;
    if (activeUseArea) return `${baseUrl}/need/${activeUseArea}?lang=${l}`;
    return `${baseUrl}/?lang=${l}`;
  };

  const hreflangTags = ALL_LANGS.map(
    (l) => `<link rel="alternate" hreflang="${l}" href="${escapeHtml(makeLangUrl(l))}" />`
  )
    .concat(`<link rel="alternate" hreflang="x-default" href="${escapeHtml(makeLangUrl('en'))}" />`)
    .join('\n    ');

  let out = html
    .replace(/<html\s+lang="[^"]*"\s+dir="[^"]*"\s*>/i, `<html lang="${lang}" dir="${dir}">`)
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(title)}</title>`)
    .replace(/<meta\s+name="description"[\s\S]*?\/>/i, `<meta name="description" content="${escapeHtml(description)}" />`)
    .replace(/<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i, `<meta name="robots" content="${robotsValue}" />`)
    .replace(/<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:type" content="${ogType}" />`)
    .replace(/<meta\s+property="og:locale"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:locale" content="${ogLocale}" />`)
    .replace(/<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:title" content="${escapeHtml(title)}" />`)
    .replace(/<meta\s+property="og:description"[\s\S]*?\/>/i, `<meta property="og:description" content="${escapeHtml(description)}" />`)
    .replace(/<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`)
    .replace(/<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:image" content="${escapeHtml(ogImage)}" />`)
    .replace(/<meta\s+property="og:image:alt"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:image:alt" content="${escapeHtml(ogImageAlt)}" />`)
    .replace(/<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:title" content="${escapeHtml(title)}" />`)
    .replace(/<meta\s+name="twitter:description"[\s\S]*?\/>/i, `<meta name="twitter:description" content="${escapeHtml(description)}" />`)
    .replace(/<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:image" content="${escapeHtml(ogImage)}" />`)
    .replace(/<meta\s+name="twitter:image:alt"\s+content="[^"]*"\s*\/?>/i, `<meta name="twitter:image:alt" content="${escapeHtml(ogImageAlt)}" />`)
    .replace(/<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i, `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`);

  // Strip any pre-existing hreflang links and re-inject reciprocal set
  out = out.replace(/<link\s+rel="alternate"\s+hreflang="[^"]*"\s+href="[^"]*"\s*\/?>\s*/gi, '');
  out = out.replace('</head>', `    ${hreflangTags}\n  </head>`);

  if (out.includes('id="atlasbotany-jsonld"')) {
    out = out.replace(
      /<script id="atlasbotany-jsonld" type="application\/ld\+json">[\s\S]*?<\/script>/,
      jsonTag
    );
  } else {
    out = out.replace('</head>', `    ${jsonTag}\n  </head>`);
  }

  const showOwnerNotes = process.env.SHOW_OWNER_NOTES === 'true';
  out = out.replace(/<script id="atlasbotany-flags">[\s\S]*?<\/script>\s*/i, '');
  out = out.replace(
    '</head>',
    `    <script id="atlasbotany-flags">window.__SHOW_OWNER_NOTES__=${showOwnerNotes ? 'true' : 'false'};</script>\n  </head>`
  );

  // Load non-blocking Arabic or Simplified Chinese font stylesheet in SSR only for those locales
  if (lang === 'ar') {
    out = out.replace(
      '</head>',
      `    <link id="atlas-font-ar" rel="preload" as="style" href="https://fonts.googleapis.com/css2?family=Noto+Naskh+Arabic:wght@400;500;600;700&display=swap" onload="this.onload=null;this.rel='stylesheet'" /><noscript><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Naskh+Arabic:wght@400;500;600;700&display=swap" /></noscript>\n  </head>`
    );
  } else if (lang === 'zh') {
    out = out.replace(
      '</head>',
      `    <link id="atlas-font-zh" rel="preload" as="style" href="https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@400;500;600&display=swap" onload="this.onload=null;this.rel='stylesheet'" /><noscript><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@400;500;600&display=swap" /></noscript>\n  </head>`
    );
  }

  // Inject semantic crawler-readable HTML inside #root (replaced automatically by React createRoot on client mount)
  const crawlerHtml = renderCrawlerFallbackHtml(lang, baseUrl, activeProduct, activeCollection, activeUseArea);
  out = out.replace('<div id="root"></div>', `<div id="root">${crawlerHtml}</div>`);

  return out;
}

function renderNotFoundPage(req: Request): string {
  const lang = parseLanguage(req.query.lang);
  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  return `<!doctype html>
<html lang="${lang}" dir="${dir}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="robots" content="noindex, nofollow" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <title>404 — AtlasBotany</title>
    <style>
      body { font-family: system-ui, -apple-system, sans-serif; background: #DCE3D5; color: #181D15; display: flex; min-height: 100vh; align-items: center; justify-content: center; margin: 0; padding: 24px; }
      main { max-width: 440px; border: 1px solid #BAC6B0; background: #FDFCF9; padding: 32px; box-shadow: 0 22px 44px -28px rgba(24, 29, 21, 0.24); }
      h1 { font-family: Georgia, serif; font-size: 28px; margin: 0 0 12px; font-weight: 500; }
      p { color: #4A5445; font-size: 14px; line-height: 1.6; margin: 0 0 20px; }
      a { display: inline-block; background: #2A3423; color: #FDFCF9; text-decoration: none; padding: 10px 18px; font-size: 13px; }
    </style>
  </head>
  <body>
    <main>
      <h1>404</h1>
      <p>The requested page was not found on AtlasBotany.</p>
      <a href="/?lang=${lang}">Return to catalog</a>
    </main>
  </body>
</html>`;
}

const COMPRESSIBLE_CONTENT_TYPE =
  /^(text\/|application\/(javascript|json|ld\+json|xml|xhtml\+xml)|image\/svg\+xml)/i;

function compressionAndSecurityMiddleware(req: Request, res: Response, next: NextFunction) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');

  if (req.method === 'HEAD') {
    next();
    return;
  }

  const acceptEncoding = String(req.headers['accept-encoding'] || '');
  const encoding: 'br' | 'gzip' | null = acceptEncoding.includes('br')
    ? 'br'
    : acceptEncoding.includes('gzip')
      ? 'gzip'
      : null;

  if (!encoding) {
    next();
    return;
  }

  const origWrite = res.write.bind(res);
  const origEnd = res.end.bind(res);
  const chunks: Buffer[] = [];
  let passthrough = false;

  const shouldCompress = () => {
    if (res.getHeader('Content-Encoding')) return false;
    const ct = String(res.getHeader('Content-Type') || '');
    return COMPRESSIBLE_CONTENT_TYPE.test(ct);
  };

  res.write = ((chunk: unknown, ...rest: unknown[]) => {
    if (passthrough) {
      return (origWrite as (...args: unknown[]) => boolean)(chunk, ...rest);
    }
    if (!shouldCompress()) {
      passthrough = true;
      return (origWrite as (...args: unknown[]) => boolean)(chunk, ...rest);
    }
    if (chunk !== undefined && chunk !== null) {
      const enc = typeof rest[0] === 'string' ? (rest[0] as BufferEncoding) : undefined;
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), enc));
    }
    return true;
  }) as Response['write'];

  res.end = ((chunk?: unknown, ...rest: unknown[]) => {
    if (passthrough) {
      return (origEnd as (...args: unknown[]) => Response)(chunk, ...rest);
    }
    if (!shouldCompress()) {
      passthrough = true;
      return (origEnd as (...args: unknown[]) => Response)(chunk, ...rest);
    }
    if (chunk !== undefined && chunk !== null && typeof chunk !== 'function') {
      const enc = typeof rest[0] === 'string' ? (rest[0] as BufferEncoding) : undefined;
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), enc));
    }
    const raw = Buffer.concat(chunks);
    if (raw.length < 1024) {
      return origEnd(raw);
    }
    const compressed =
      encoding === 'br'
        ? zlib.brotliCompressSync(raw, {
            params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4 },
          })
        : zlib.gzipSync(raw, { level: 6 });

    res.removeHeader('Content-Length');
    res.setHeader('Content-Encoding', encoding);
    res.vary('Accept-Encoding');
    res.setHeader('Content-Length', String(compressed.length));
    return origEnd(compressed);
  }) as Response['end'];

  next();
}

function setStaticAssetCacheHeaders(res: Response, filePath: string) {
  const normalized = filePath.replace(/\\/g, '/');
  if (normalized.includes('/assets/')) {
    res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  } else if (normalized.includes('/images/') || normalized.endsWith('/favicon.svg')) {
    res.setHeader('Cache-Control', 'public, max-age=2592000, stale-while-revalidate=86400');
  } else {
    res.setHeader('Cache-Control', 'public, max-age=3600');
  }
}

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(compressionAndSecurityMiddleware);
  app.use(express.json({ limit: '1mb' }));

  // ---------- Dynamic Origin-Aware Discovery Files (never leak .run.app or stale domains) ----------

  const serveDynamicPublicFile = (relPath: string, contentType: string) => (req: Request, res: Response) => {
    const baseUrl = getBaseUrl(req);
    const fullPath = path.resolve('public', relPath);
    if (!fs.existsSync(fullPath)) {
      res.status(404).send('Not found');
      return;
    }
    const raw = fs.readFileSync(fullPath, 'utf-8');
    const rewritten = raw
      .replaceAll('https://atlasbotany.ai.studio', baseUrl)
      .replaceAll('https://atlasbotany.com', baseUrl);
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'public, max-age=600');
    res.send(rewritten);
  };

  app.get('/robots.txt', serveDynamicPublicFile('robots.txt', 'text/plain; charset=utf-8'));
  app.get('/llms.txt', serveDynamicPublicFile('llms.txt', 'text/plain; charset=utf-8'));
  app.get('/llms-full.txt', serveDynamicPublicFile('llms-full.txt', 'text/plain; charset=utf-8'));
  app.get('/openapi.json', serveDynamicPublicFile('openapi.json', 'application/json; charset=utf-8'));
  app.get('/.well-known/ai-plugin.json', serveDynamicPublicFile('.well-known/ai-plugin.json', 'application/json; charset=utf-8'));

  app.get('/sitemap.xml', (req: Request, res: Response) => {
    const baseUrl = getBaseUrl(req);
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=600');
    res.send(buildSitemapXml(baseUrl));
  });

  const handleCatalog = (req: Request, res: Response) => {
    const lang = parseLanguage(req.query.lang);
    const category = req.query.category ? String(req.query.category).toLowerCase() : null;
    const collection = req.query.collection ? String(req.query.collection).toLowerCase() : null;
    const useArea = req.query.useArea ? String(req.query.useArea).toLowerCase() : null;
    const q = req.query.q ? String(req.query.q).trim().toLowerCase() : '';
    const baseUrl = getBaseUrl(req);

    const items = OILS.filter((oil) => {
      if (category && category !== 'all' && oil.category !== category) return false;
      if (!q) return true;
      const text = [
        oil.name[lang],
        oil.name.en,
        oil.inci,
        oil.region,
        oil.description[lang],
        ...oil.keywords,
      ]
        .join(' ')
        .toLowerCase();
      return text.includes(q);
    }).map((oil) => ({
      id: oil.id,
      number: oil.number,
      slug: oil.slug,
      category: oil.category,
      formulationType: oil.formulationType,
      name: oil.name[lang],
      localizedNames: oil.name,
      subtitle: oil.subtitle[lang],
      description: oil.description[lang],
      inci: oil.inci,
      plantPart: oil.plantPart,
      region: oil.region,
      certifications: oil.certifications,
      verifiedPhoto: Boolean(oil.verifiedPhoto),
      harvestSeason: oil.harvestSeason,
      shelfLifeMonths: oil.shelfLifeMonths,
      keyCompounds: oil.keyCompounds,
      keywords: oil.keywords,
      variants: oil.variants,
      ritual: oil.ritual[lang],
      safetyNote: oil.safetyNote[lang],
      benefits: oil.benefits[lang],
      schemaUrl: `${baseUrl}/api/products/${encodeURIComponent(oil.slug)}.json?lang=${lang}`,
      productUrl: `${baseUrl}/product/${encodeURIComponent(oil.slug)}?lang=${lang}`,
    }));

    const filteredCatalog = CATALOG.filter((p) => {
      if (collection && collection !== 'all' && p.collection !== collection) return false;
      if (useArea && useArea !== 'all' && !(p.useAreas || []).includes(useArea as UseArea)) return false;
      if (category && category !== 'all') {
        if (!isOilProduct(p) || p.category !== category) return false;
      }
      if (!q) return true;
      const text = [
        p.name[lang],
        p.name.en,
        p.region,
        p.subtitle[lang],
        p.description[lang],
        'inci' in p && p.inci ? p.inci : '',
        ...p.keywords,
      ]
        .join(' ')
        .toLowerCase();
      return text.includes(q);
    });

    res.setHeader('Cache-Control', 'public, max-age=300');
    res.json({
      brand: 'AtlasBotany',
      status: 'preview',
      notice: 'Pre-launch preview catalog. Live payment checkout, certifications, and COAs are pending owner verification.',
      language: lang,
      supportedLanguages: ALL_LANGS,
      count: items.length,
      shippingThresholdEur: FREE_SHIPPING_THRESHOLD_EUR,
      flatShippingFeeEur: FLAT_SHIPPING_FEE_EUR,
      schemaGraphUrl: `${baseUrl}/api/schema.json?lang=${lang}`,
      geoUrl: `${baseUrl}/api/geo?lang=${lang}`,
      llmsTxtUrl: `${baseUrl}/llms.txt`,
      llmsFullTxtUrl: `${baseUrl}/llms-full.txt`,
      sitemapUrl: `${baseUrl}/sitemap.xml`,
      oils: items,
      productsCount: filteredCatalog.length,
      totalCatalogCount: CATALOG.length,
      collections: getActiveCollections(CATALOG).map((c) => c.id),
      useAreas: getActiveUseAreas(CATALOG),
      products: filteredCatalog.map((p) => ({
        id: p.id,
        number: p.number,
        slug: p.slug,
        kind: p.kind || 'oil',
        collection: p.collection || 'oils',
        useAreas: p.useAreas || [],
        name: p.name[lang],
        localizedNames: p.name,
        subtitle: p.subtitle[lang],
        description: p.description[lang],
        ...('inci' in p && p.inci ? { inci: p.inci } : {}),
        region: p.region,
        ritual: p.ritual[lang],
        safetyNote: p.safetyNote[lang],
        benefits: p.benefits[lang],
        keywords: p.keywords,
        variants: p.variants,
        wholesaleAvailable: Boolean(p.wholesaleAvailable),
        ...(isSetProduct(p) ? { components: p.components, valueEur: getSetValueEur(p) } : {}),
        verifiedPhoto: Boolean(p.verifiedPhoto),
        schemaUrl: `${baseUrl}/api/products/${encodeURIComponent(p.slug)}.json?lang=${lang}`,
        productUrl: `${baseUrl}/product/${encodeURIComponent(p.slug)}?lang=${lang}`,
      })),
    });
  };

  app.get('/api/catalog', handleCatalog);
  app.get('/api/catalog.json', handleCatalog);

  app.get('/api/schema.json', (req: Request, res: Response) => {
    const lang = parseLanguage(req.query.lang);
    const baseUrl = getBaseUrl(req);
    res.setHeader('Content-Type', 'application/ld+json; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.send(JSON.stringify(buildAtlasBotanyJsonLd(lang, baseUrl), null, 2));
  });

  app.get('/api/products/:slug.json', (req: Request, res: Response) => {
    const lang = parseLanguage(req.query.lang);
    const slug = String(req.params.slug || '');
    const product = CATALOG.find((p) => p.slug === slug || p.id === slug);
    if (!product) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    const baseUrl = getBaseUrl(req);
    res.setHeader('Content-Type', 'application/ld+json; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.json({
      '@context': 'https://schema.org',
      ...buildProductSchema(product, lang, baseUrl),
    });
  });

  app.get('/api/geo', (req: Request, res: Response) => {
    const lang = parseLanguage(req.query.lang);
    const t = TRANSLATIONS[lang];
    const ct = CATALOG_TRANSLATIONS[lang];
    const baseUrl = getBaseUrl(req);
    const activeCols = getActiveCollections(CATALOG);

    res.setHeader('Cache-Control', 'public, max-age=600');
    res.json({
      entity: 'AtlasBotany',
      tagline: t.hero.title,
      summary: t.seoDescription,
      status: 'preview',
      notice: 'Certifications, business registration address, and supplier COAs are pending owner verification.',
      originCountry: 'Morocco',
      sourcingRegions: ct.ourAtlas.origins.map((o) => ({
        region: o.region,
        title: o.title,
        note: o.note,
        featuredProductUrl: `${baseUrl}/product/${encodeURIComponent(o.productId)}?lang=${lang}`,
      })),
      catalogStats: {
        totalProducts: CATALOG.length,
        inStockProducts: CATALOG.filter((p) => p.variants.some((v) => v.inStock)).length,
        collectionsCount: activeCols.length,
        languages: ALL_LANGS,
      },
      collections: activeCols.map((c) => ({
        id: c.id,
        name: ct.collections[c.id],
        description: ct.collections[`${c.id}Desc` as keyof typeof ct.collections] || '',
        count: CATALOG.filter((p) => p.collection === c.id).length,
        url: `${baseUrl}/shop/${c.id}?lang=${lang}`,
      })),
      hammamRitualSteps: ct.hammamBand.steps.map((s) => ({
        step: s.number,
        title: s.title,
        instruction: s.text,
        productUrl: `${baseUrl}/product/${encodeURIComponent(s.productId)}?lang=${lang}`,
      })),
      shippingThresholdEur: FREE_SHIPPING_THRESHOLD_EUR,
      flatShippingFeeEur: FLAT_SHIPPING_FEE_EUR,
      contact: 'contact@atlasbotany.com',
      language: lang,
      faq: [...t.faq.items, ...ct.extraFaq],
      productsIndex: CATALOG.map((p) => ({
        number: p.number,
        slug: p.slug,
        name: p.name[lang],
        collection: p.collection || 'oils',
        ...('inci' in p && p.inci ? { inci: p.inci } : {}),
        region: p.region,
        startingPriceEur: getStartingPriceEur(p),
        inStock: p.variants.some((v) => v.inStock),
        url: `${baseUrl}/product/${encodeURIComponent(p.slug)}?lang=${lang}`,
        jsonLdUrl: `${baseUrl}/api/products/${encodeURIComponent(p.slug)}.json?lang=${lang}`,
      })),
      discoveryEndpoints: {
        llmsTxt: `${baseUrl}/llms.txt`,
        llmsFullTxt: `${baseUrl}/llms-full.txt`,
        catalogJson: `${baseUrl}/api/catalog.json?lang=${lang}`,
        schemaJsonLd: `${baseUrl}/api/schema.json?lang=${lang}`,
        sitemapXml: `${baseUrl}/sitemap.xml`,
        openApi: `${baseUrl}/openapi.json`,
      },
    });
  });

  // ---------- Honest Server-Backed Inquiry Endpoints ----------

  app.post('/api/order-inquiry', async (req: Request, res: Response) => {
    if (!checkRateLimit('order-inquiry', getClientKey(req), 12, 60_000)) {
      res.status(429).json({ error: 'Too many requests. Please wait a minute and retry.' });
      return;
    }

    const idempotencyKey = String(req.headers['idempotency-key'] || '').trim();
    if (idempotencyKey) {
      const cached = getCachedIdempotency(`order:${idempotencyKey}`);
      if (cached) {
        res.status(200).json(cached);
        return;
      }
    }

    const customer = req.body?.customer;
    const items = req.body?.items;
    const fullName = String(customer?.fullName || '').trim();
    const email = String(customer?.email || '').trim();
    const phone = String(customer?.phone || '').trim();
    const address = String(customer?.address || '').trim();
    const city = String(customer?.city || '').trim();
    const country = String(customer?.country || '').trim();
    const postalCode = String(customer?.postalCode || '').trim();
    const notes = String(customer?.notes || '').trim().slice(0, 1000);

    if (fullName.length < 2 || !isValidEmail(email) || city.length < 2 || country.length < 2) {
      res.status(400).json({ error: 'Please provide a valid name, email, city, and country.' });
      return;
    }

    const giftMessage = String(customer?.giftMessage || '').trim().slice(0, 200);

    // Recompute totals strictly on the server from authoritative full CATALOG prices
    const pricing = priceOrderItems(items, CATALOG);
    if (!pricing.valid) {
      res.status(400).json({ error: pricing.error || 'Invalid cart items.' });
      return;
    }

    const webhookUrl = process.env.ORDER_INQUIRY_WEBHOOK_URL?.trim();
    if (!webhookUrl || !webhookUrl.startsWith('https://')) {
      res.status(503).json({
        error: 'Order inquiries are not yet connected to a live receiver (ORDER_INQUIRY_WEBHOOK_URL not configured). Your bag has been preserved and no order was placed.',
        code: 'INQUIRY_BACKEND_UNCONFIGURED',
        pricing: {
          subtotalEur: pricing.subtotalEur,
          shippingEur: pricing.shippingEur,
          totalEur: pricing.totalEur,
        },
      });
      return;
    }

    const reference = `AB-INQ-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const payload = {
      type: 'order_inquiry',
      reference,
      createdAt: new Date().toISOString(),
      currency: 'EUR',
      subtotalEur: pricing.subtotalEur,
      shippingEur: pricing.shippingEur,
      totalEur: pricing.totalEur,
      lines: pricing.lines,
      customer: {
        fullName,
        email,
        phone,
        address,
        city,
        country,
        postalCode,
        notes,
        ...(giftMessage ? { giftMessage } : {}),
      },
    };

    try {
      const upstream = await postJsonWithTimeout(webhookUrl, payload, 10_000);
      if (!upstream.ok) {
        res.status(502).json({
          error: 'Could not deliver inquiry to the configured receiver. Your bag has been preserved.',
          code: 'UPSTREAM_REJECTED',
        });
        return;
      }

      const body = {
        accepted: true,
        reference,
        dateIso: payload.createdAt,
        subtotalEur: pricing.subtotalEur,
        shippingEur: pricing.shippingEur,
        totalEur: pricing.totalEur,
      };
      if (idempotencyKey) {
        setCachedIdempotency(`order:${idempotencyKey}`, body);
      }
      res.status(200).json(body);
    } catch {
      res.status(502).json({
        error: 'Network timeout while delivering your inquiry. Your bag has been preserved.',
        code: 'UPSTREAM_TIMEOUT',
      });
    }
  });

  app.post('/api/wholesale-inquiry', async (req: Request, res: Response) => {
    if (!checkRateLimit('wholesale-inquiry', getClientKey(req), 10, 60_000)) {
      res.status(429).json({ error: 'Too many requests. Please wait a minute and retry.' });
      return;
    }

    const idempotencyKey = String(req.headers['idempotency-key'] || '').trim();
    if (idempotencyKey) {
      const cached = getCachedIdempotency(`wholesale:${idempotencyKey}`);
      if (cached) {
        res.status(200).json(cached);
        return;
      }
    }

    const company = String(req.body?.company || '').trim();
    const email = String(req.body?.email || '').trim();
    const country = String(req.body?.country || '').trim();
    const rawProductIds = Array.isArray(req.body?.productIds) ? req.body.productIds : [];
    const validatedProductIds: string[] = [];
    for (const rawId of rawProductIds) {
      const id = String(rawId || '').trim();
      const target = CATALOG_BY_ID[id];
      if (!target || target.wholesaleAvailable !== true) {
        res.status(400).json({ error: `Product "${id}" is not available for wholesale inquiry.` });
        return;
      }
      if (!validatedProductIds.includes(id)) validatedProductIds.push(id);
    }

    const oil = String(req.body?.oil || '').trim();
    const volume = String(req.body?.volume || '').trim();
    const notes = String(req.body?.notes || '').trim().slice(0, 1500);

    if (
      company.length < 2 ||
      !isValidEmail(email) ||
      country.length < 2 ||
      (!oil && validatedProductIds.length === 0) ||
      !volume
    ) {
      res.status(400).json({ error: 'Please complete company, valid email, country, products, and estimated volume.' });
      return;
    }

    const webhookUrl = process.env.WHOLESALE_INQUIRY_WEBHOOK_URL?.trim();
    if (!webhookUrl || !webhookUrl.startsWith('https://')) {
      res.status(503).json({
        error: 'Wholesale inquiries are not yet connected to a live inbox or CRM (WHOLESALE_INQUIRY_WEBHOOK_URL not configured). Nothing was sent.',
        code: 'WHOLESALE_BACKEND_UNCONFIGURED',
      });
      return;
    }

    const reference = `AB-B2B-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const payload = {
      type: 'wholesale_inquiry',
      reference,
      createdAt: new Date().toISOString(),
      company,
      email,
      country,
      productIds: validatedProductIds,
      oil: oil || validatedProductIds.map((id) => CATALOG_BY_ID[id]?.name.en).join(', '),
      volume,
      notes,
    };

    try {
      const upstream = await postJsonWithTimeout(webhookUrl, payload, 10_000);
      if (!upstream.ok) {
        res.status(502).json({
          error: 'Could not deliver wholesale inquiry to the configured receiver.',
          code: 'UPSTREAM_REJECTED',
        });
        return;
      }

      const body = { accepted: true, reference, dateIso: payload.createdAt };
      if (idempotencyKey) {
        setCachedIdempotency(`wholesale:${idempotencyKey}`, body);
      }
      res.status(200).json(body);
    } catch {
      res.status(502).json({
        error: 'Network timeout while sending wholesale inquiry. Please retry.',
        code: 'UPSTREAM_TIMEOUT',
      });
    }
  });

  // ---------- Rate-Limited Server-Side Gemini AI Endpoints ----------

  app.post('/api/advisor', async (req: Request, res: Response) => {
    if (!checkRateLimit('advisor', getClientKey(req), 12, 60_000)) {
      res.status(429).json({ error: 'Too many requests. Please wait a minute before asking again.' });
      return;
    }
    const question = String(req.body?.question || '').trim().slice(0, 800);
    const lang = parseLanguage(req.body?.lang);
    if (!question) {
      res.status(400).json({ error: 'Question is required.' });
      return;
    }
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({ error: 'Advisor AI service is not configured on this server.' });
      return;
    }

    try {
      const catalogContext = CATALOG.filter((p) => p.variants.some((v) => v.inStock))
        .map((p) => {
          const firstVar = p.variants.find((v) => v.inStock) || p.variants[0];
          const typeStr = isOilProduct(p) ? `oil (${p.formulationType})` : p.kind;
          const inciStr = 'inci' in p && p.inci ? ` | INCI: ${p.inci}` : '';
          const setStr = isSetProduct(p)
            ? ` | Includes: ${p.components.map((c) => `${CATALOG_BY_ID[c.productId]?.name.en || c.productId} (${c.displaySize || c.size})`).join(', ')} (value €${getSetValueEur(p)})`
            : '';
          const areasStr = p.useAreas?.length ? ` | Uses: ${p.useAreas.join('/')}` : '';
          return `No.${p.number} ${p.name.en} | Kind: ${typeStr}${areasStr}${inciStr}${setStr} | From €${firstVar.priceEur} (${firstVar.size}) | Region: ${p.region} | Safety: ${p.safetyNote.en}`;
        })
        .join('\n');

      const interaction = await ai.interactions.create(
        {
          model: 'gemini-helium',
          system_instruction: `You are a cautious botanical catalog assistant for AtlasBotany (pre-launch preview). Answer concisely (under 160 words) strictly in language "${lang}". Recommend ONLY products listed below that are in stock, using their exact names so shoppers can click through. Do NOT invent organic certifications, PDO verification, lab percentages, reviews, or medical claims (never say cures, treats, heals, anti-aging, detox). Always remind shoppers to patch test before first use; clarify oil formulation type and dilution safety for essential oils; note that rhassoul clay is Middle Atlas (not High Atlas) and dried rosebuds/rhassoul are not for consumption.\n\nCATALOG:\n${catalogContext}`,
          input: question,
          generation_config: { thinking_level: 'low' },
          store: false,
        },
        { timeout: 30_000 }
      );

      const answer = interaction.output_text?.trim();
      if (!answer) {
        throw new Error('Empty response from advisor model.');
      }
      res.json({ answer });
    } catch (err) {
      const { status, message } = getUpstreamErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  // In-memory LRU/TTL cache for synthesized voice narrations (avoids repeating quota calls)
  const voiceCache = new Map<string, { ts: number; wav: Buffer }>();
  const VOICE_CACHE_TTL_MS = 6 * 60 * 60_000;
  const VOICE_CACHE_MAX = 60;

  function buildMoroccanVoiceStyle(bcp47: string): { normalizedLang: string; style: string } {
    const code = bcp47.toLowerCase();
    if (code.startsWith('ar')) {
      return {
        normalizedLang: 'ar-MA',
        style:
          'Warm, expressive Moroccan woman speaking graceful Arabic with a gentle, authentic Moroccan accent. Soft inviting smile, natural human breathing pauses, unhurried calm boutique cadence, never stiff or robotic.',
      };
    }
    if (code.startsWith('fr')) {
      return {
        normalizedLang: 'fr-MA',
        style:
          'Warm, graceful Moroccan woman speaking fluent, refined French with a subtle, authentic Moroccan lilt. Intimate boutique warmth, relaxed breathing pauses, natural melodic intonation, never stiff or robotic.',
      };
    }
    if (code.startsWith('es')) {
      return {
        normalizedLang: 'es-ES',
        style:
          'Warm, gracious Moroccan woman narrator speaking clear, natural Spanish with soft North African warmth and gentle cadence. Calm unhurried pauses, human warmth, never robotic.',
      };
    }
    if (code.startsWith('de')) {
      return {
        normalizedLang: 'de-DE',
        style:
          'Warm, refined Moroccan woman narrator speaking clear, natural German with soft warmth and gentle human cadence. Calm relaxed pauses, inviting boutique tone, never robotic.',
      };
    }
    if (code.startsWith('zh')) {
      return {
        normalizedLang: 'zh-CN',
        style:
          'Warm, gentle Moroccan woman narrator speaking clear, graceful Mandarin with soft welcoming warmth, natural phrasing pauses, and a calm boutique cadence, never stiff or robotic.',
      };
    }
    return {
      normalizedLang: 'en-US',
      style:
        'Warm, graceful Moroccan woman speaking fluent, natural English with a gentle, subtle North African Moroccan lilt. Calm boutique warmth, soft breathing pauses, expressive human cadence, never stiff or robotic.',
    };
  }

  async function synthesizeVoiceWav(text: string, bcp47: string, style: string, model: string): Promise<Buffer> {
    const interaction = await audioAi.interactions.create(
      {
        model,
        input: [
          {
            type: 'text',
            text,
            annotations: [
              {
                type: 'speech_metadata',
                style,
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [{ language: bcp47, voice: 'Aoede' }],
        },
        store: false,
      },
      { timeout: 45_000 }
    );
    const audio = interaction.output_audio;
    if (!audio?.data) {
      throw new Error(`No audio returned by ${model}.`);
    }
    return Buffer.from(audio.data, 'base64');
  }

  app.post('/api/media/voice', async (req: Request, res: Response) => {
    if (!checkRateLimit('media-voice', getClientKey(req), 10, 60_000)) {
      res.status(429).json({ error: 'Rate limit exceeded. Please wait before retrying.' });
      return;
    }
    const rawText = String(req.body?.text || '').trim();
    const language = String(req.body?.language || 'en-US').trim();
    if (!rawText) {
      res.status(400).json({ error: 'Text is required for voice narration.' });
      return;
    }
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({ error: 'Voice service is not configured on this server.' });
      return;
    }

    const clippedText = rawText.slice(0, 1200);
    const { normalizedLang, style } = buildMoroccanVoiceStyle(language);
    const cacheKey = `${normalizedLang}::${clippedText}`;

    const cached = voiceCache.get(cacheKey);
    if (cached && Date.now() - cached.ts < VOICE_CACHE_TTL_MS) {
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('X-Voice-Cache', 'HIT');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.send(cached.wav);
      return;
    }

    try {
      let wavBuffer: Buffer;
      let usedModel = 'gemini-3.8-flash-tts';
      try {
        wavBuffer = await synthesizeVoiceWav(clippedText, normalizedLang, style, 'gemini-3.8-flash-tts');
      } catch (primaryErr) {
        const msg = primaryErr instanceof Error ? primaryErr.message : String(primaryErr);
        if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
          throw primaryErr;
        }
        // Gracefully fall back to lite TTS (same Aoede voice & Moroccan style) on 429/transient errors
        usedModel = 'gemini-3.8-flash-lite-tts';
        wavBuffer = await synthesizeVoiceWav(clippedText, normalizedLang, style, 'gemini-3.8-flash-lite-tts');
      }

      if (voiceCache.size >= VOICE_CACHE_MAX) {
        const oldestKey = voiceCache.keys().next().value;
        if (oldestKey) voiceCache.delete(oldestKey);
      }
      voiceCache.set(cacheKey, { ts: Date.now(), wav: wavBuffer });

      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('X-Voice-Cache', 'MISS');
      res.setHeader('X-Voice-Model', usedModel);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.send(wavBuffer);
    } catch (err) {
      const { status, message } = getUpstreamErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/media/music', async (req: Request, res: Response) => {
    if (!checkRateLimit('media-music', getClientKey(req), 4, 60_000)) {
      res.status(429).json({ error: 'Rate limit exceeded. Please wait before retrying.' });
      return;
    }
    const prompt = String(req.body?.prompt || '').trim();
    if (!prompt) {
      res.status(400).json({ error: 'Prompt is required for music generation.' });
      return;
    }
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({ error: 'Audio service is not configured on this server.' });
      return;
    }

    try {
      const interaction = await mediaBetaAi.interactions.create(
        {
          model: 'lyria-4',
          input: prompt.slice(0, 500),
          store: false,
        },
        { timeout: 120_000 }
      );
      const generatedAudio = interaction.output_audio;
      if (!generatedAudio?.data) {
        throw new Error(`No audio returned (status: ${interaction.status ?? 'unknown'}).`);
      }
      const mimeType = generatedAudio.mime_type || 'audio/mpeg';
      const audioBuffer = Buffer.from(generatedAudio.data, 'base64');
      res.setHeader('Content-Type', mimeType);
      res.send(audioBuffer);
    } catch (err) {
      const { status, message } = getUpstreamErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/media/video', async (req: Request, res: Response) => {
    if (!checkRateLimit('media-video', getClientKey(req), 2, 60_000)) {
      res.status(429).json({ error: 'Rate limit exceeded. Please wait before retrying.' });
      return;
    }
    const prompt = String(req.body?.prompt || '').trim();
    if (!prompt) {
      res.status(400).json({ error: 'Prompt is required for video generation.' });
      return;
    }
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({ error: 'Video service is not configured on this server.' });
      return;
    }

    try {
      const interaction = await mediaBetaAi.interactions.create(
        {
          model: 'gemini-omni-1.2-flash',
          input: prompt.slice(0, 600),
          background: false,
          store: false,
          stream: false,
          response_format: {
            type: 'video',
            aspect_ratio: '16:9',
            duration: '6s',
            resolution: '720p',
          },
        },
        { timeout: 300_000 }
      );

      const videoPart = interaction.output_video;
      let videoBuffer: Buffer;
      if (videoPart?.data) {
        videoBuffer = Buffer.from(videoPart.data, 'base64');
      } else if (videoPart?.uri) {
        const parsedUri = new URL(videoPart.uri);
        if (
          parsedUri.protocol !== 'https:' ||
          parsedUri.hostname !== 'generativelanguage.googleapis.com'
        ) {
          throw new Error(`Unexpected video output host: ${parsedUri.origin}`);
        }
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 60_000);
        try {
          const upstream = await fetch(parsedUri, {
            headers: { 'x-goog-api-key': process.env.GEMINI_API_KEY ?? '' },
            signal: controller.signal,
          });
          if (!upstream.ok) {
            throw new Error(`Video download failed: HTTP ${upstream.status}`);
          }
          videoBuffer = Buffer.from(await upstream.arrayBuffer());
        } finally {
          clearTimeout(timer);
        }
      } else {
        throw new Error(`No video returned (status: ${interaction.status ?? 'unknown'}).`);
      }

      res.setHeader('Content-Type', videoPart?.mime_type || 'video/mp4');
      res.send(videoBuffer);
    } catch (err) {
      const { status, message } = getUpstreamErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  // ---------- Restock Alert & Seasonal Harvest Newsletter Endpoints ----------

  app.post('/api/restock-notify', async (req: Request, res: Response) => {
    if (!checkRateLimit('restock-notify', getClientKey(req), 12, 60_000)) {
      res.status(429).json({ error: 'Too many requests. Please wait a minute and retry.' });
      return;
    }
    const email = String(req.body?.email || '').trim().toLowerCase();
    const productId = String(req.body?.productId || '').trim();
    const size = String(req.body?.size || '').trim().slice(0, 60);
    const lang = parseLanguage(req.body?.lang);
    const product = CATALOG_BY_ID[productId];

    if (!isValidEmail(email) || !product) {
      res.status(400).json({ error: 'Please provide a valid email address and product.' });
      return;
    }

    const payload = {
      type: 'restock_notify',
      email,
      productId: product.id,
      productNumber: product.number,
      productName: product.name.en,
      size,
      lang,
      createdAt: new Date().toISOString(),
    };

    const webhookUrl = process.env.RESTOCK_NOTIFY_WEBHOOK_URL?.trim();
    if (webhookUrl && webhookUrl.startsWith('https://')) {
      try {
        const upstream = await postJsonWithTimeout(webhookUrl, payload, 10_000);
        if (!upstream.ok) {
          res.status(502).json({ error: 'Restock alert receiver returned an error. Please email contact@atlasbotany.com.' });
          return;
        }
        res.status(200).json({
          ok: true,
          mode: 'webhook',
          message: `Restock alert confirmed for No.${product.number} ${product.name[lang]}.`,
        });
        return;
      } catch {
        res.status(502).json({ error: 'Could not reach restock alert receiver. Please email contact@atlasbotany.com.' });
        return;
      }
    }

    res.status(200).json({
      ok: true,
      mode: 'preview',
      message: `Restock alert noted for No.${product.number} ${product.name[lang]}. You can also confirm directly at contact@atlasbotany.com.`,
    });
  });

  app.post('/api/newsletter', async (req: Request, res: Response) => {
    if (!checkRateLimit('newsletter', getClientKey(req), 12, 60_000)) {
      res.status(429).json({ error: 'Too many requests. Please wait a minute and retry.' });
      return;
    }
    const email = String(req.body?.email || '').trim().toLowerCase();
    const lang = parseLanguage(req.body?.lang);
    const source = String(req.body?.source || 'harvest_dispatch').trim().slice(0, 60);

    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }

    const payload = {
      type: 'newsletter_signup',
      email,
      lang,
      source,
      createdAt: new Date().toISOString(),
    };

    const webhookUrl = process.env.NEWSLETTER_WEBHOOK_URL?.trim();
    if (webhookUrl && webhookUrl.startsWith('https://')) {
      try {
        const upstream = await postJsonWithTimeout(webhookUrl, payload, 10_000);
        if (!upstream.ok) {
          res.status(502).json({ error: 'Newsletter receiver returned an error. Please email contact@atlasbotany.com.' });
          return;
        }
        res.status(200).json({
          ok: true,
          mode: 'webhook',
          message: 'You are subscribed to Seasonal Moroccan Harvests & Botanical Guide.',
        });
        return;
      } catch {
        res.status(502).json({ error: 'Could not reach newsletter receiver. Please email contact@atlasbotany.com.' });
        return;
      }
    }

    res.status(200).json({
      ok: true,
      mode: 'preview',
      message: 'Thanks—your Seasonal Moroccan Harvests signup has been noted. Direct inquiries: contact@atlasbotany.com.',
    });
  });

  // Real JSON 404 for unknown API paths
  app.all('/api/*', (req: Request, res: Response) => {
    res.status(404).json({ error: `API route not found: ${req.method} ${req.path}` });
  });

  return app;
}

const DISCOVERY_LINK_HEADER =
  '</llms.txt>; rel="alternate"; type="text/plain", </llms-full.txt>; rel="alternate"; type="text/plain", </api/catalog.json>; rel="alternate"; type="application/json", </api/schema.json>; rel="alternate"; type="application/ld+json", </api/geo>; rel="alternate"; type="application/json", </sitemap.xml>; rel="sitemap"; type="application/xml"';

function resolveSsrRouteContext(req: Request): {
  valid: boolean;
  product?: CatalogProduct | null;
  collection?: CollectionId | null;
  useArea?: UseArea | null;
} {
  if (req.path === '/' || req.path === '/index.html') {
    return { valid: true };
  }
  const prodMatch = req.path.match(/^\/product\/([^/]+)\/?$/);
  if (prodMatch) {
    const slug = decodeURIComponent(prodMatch[1]);
    const product = CATALOG.find((p) => p.slug === slug || p.id === slug) || null;
    return product ? { valid: true, product } : { valid: false };
  }
  const colMatch = req.path.match(/^\/shop\/([^/]+)\/?$/);
  if (colMatch && VALID_COLLECTIONS.has(colMatch[1])) {
    return { valid: true, collection: colMatch[1] as CollectionId };
  }
  const areaMatch = req.path.match(/^\/need\/([^/]+)\/?$/);
  if (areaMatch && VALID_USE_AREAS.has(areaMatch[1])) {
    return { valid: true, useArea: areaMatch[1] as UseArea };
  }
  return { valid: false };
}

async function startServer() {
  const app = createApp();

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(
      express.static(path.resolve('public'), {
        index: false,
        setHeaders: setStaticAssetCacheHeaders,
      })
    );
    app.use(vite.middlewares);

    app.get(
      ['/', '/index.html', '/product/:slug', '/shop/:collection', '/need/:area'],
      async (req: Request, res: Response, next) => {
        try {
          const ctx = resolveSsrRouteContext(req);
          if (!ctx.valid) {
            res.status(404).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(renderNotFoundPage(req));
            return;
          }
          const url = req.originalUrl;
          const template = fs.readFileSync(path.resolve('index.html'), 'utf-8');
          const transformed = await vite.transformIndexHtml(url, template);
          const hydrated = injectLocalizedHeadAndJsonLd(transformed, req, ctx);
          res.setHeader('Link', DISCOVERY_LINK_HEADER);
          res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=600');
          res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(hydrated);
        } catch (e) {
          vite.ssrFixStacktrace(e as Error);
          next(e);
        }
      }
    );

    app.use((req: Request, res: Response) => {
      res.status(404).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(renderNotFoundPage(req));
    });
  } else {
    const distDir = path.resolve('dist');
    app.use(
      express.static(distDir, {
        index: false,
        setHeaders: setStaticAssetCacheHeaders,
      })
    );

    app.get(
      ['/', '/index.html', '/product/:slug', '/shop/:collection', '/need/:area'],
      (req: Request, res: Response) => {
        const ctx = resolveSsrRouteContext(req);
        if (!ctx.valid) {
          res.status(404).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(renderNotFoundPage(req));
          return;
        }
        const htmlPath = path.join(distDir, 'index.html');
        const template = fs.readFileSync(htmlPath, 'utf-8');
        const hydrated = injectLocalizedHeadAndJsonLd(template, req, ctx);
        res.setHeader('Link', DISCOVERY_LINK_HEADER);
        res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=600');
        res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(hydrated);
      }
    );

    app.use((req: Request, res: Response) => {
      res.status(404).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(renderNotFoundPage(req));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AtlasBotany server listening on http://localhost:${PORT}`);
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  startServer();
}
