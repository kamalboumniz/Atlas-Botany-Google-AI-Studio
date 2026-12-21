import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import { pathToFileURL } from 'url';
import express, { type NextFunction, type Request, type Response } from 'express';
import compression from 'compression';
import helmet from 'helmet';
import pino from 'pino';
import { z } from 'zod';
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
import { CATALOG_TRANSLATIONS } from './src/data/translationsCatalog.ts';
import { TRANSLATIONS } from './src/data/translations.ts';
import { SKU_IMAGE_BASES, imageUrl } from './src/data/assets.ts';
import { priceOrderItems, FREE_SHIPPING_THRESHOLD_EUR, FLAT_SHIPPING_FEE_EUR } from './src/utils/commerce.ts';
import {
  ALL_LANGUAGES,
  DEFAULT_BASE_URL,
  buildAtlasBotanyJsonLd,
  buildCollectionPath,
  buildHomePath,
  buildProductAnswerSummary,
  buildProductPath,
  buildProductSchema,
  buildSitemapXml,
  buildUseAreaPath,
  serializeJsonLdSafe,
} from './src/utils/seoSchema.ts';
import {
  MemoryByteLruCache,
  MemoryIdempotencyStore,
  MemoryRateLimitStore,
  type ByteCacheStore,
  type IdempotencyStore,
  type RateLimitStore,
} from './src/utils/serverStores.ts';
import type { CatalogProduct, CollectionId, Language, UseArea } from './src/types.ts';

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

const logger = pino({
  level: process.env.LOG_LEVEL || (process.env.NODE_ENV === 'test' ? 'silent' : 'info'),
  redact: ['req.headers.authorization', 'req.headers.cookie', 'customer.email', 'customer.phone', 'email'],
});

const VALID_COLLECTION_SET = new Set<string>(['oils', 'floral_waters', 'hammam', 'sets', 'accessories']);
const VALID_USE_AREA_SET = new Set<string>(['face', 'hair', 'body']);

function parseLanguage(raw: unknown): Language {
  const s = String(raw || 'en').toLowerCase();
  if (s === 'fr' || s === 'de' || s === 'es' || s === 'zh' || s === 'ar') return s;
  return 'en';
}

function getModelConfig() {
  return {
    advisor: process.env.GEMINI_ADVISOR_MODEL || 'gemini-helium',
    voice: process.env.GEMINI_VOICE_MODEL || 'gemini-3.8-flash-tts',
    voiceFallback: process.env.GEMINI_VOICE_FALLBACK_MODEL || 'gemini-3.8-flash-lite-tts',
    music: process.env.GEMINI_MUSIC_MODEL || 'lyria-4',
    video: process.env.GEMINI_VIDEO_MODEL || 'gemini-omni-1.2-flash',
    userAgent: process.env.GEMINI_USER_AGENT || 'aistudio-build',
  };
}

function getGeminiClients() {
  const apiKey = process.env.GEMINI_API_KEY;
  const userAgent = getModelConfig().userAgent;
  return {
    ai: new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': userAgent } },
    }),
    audioAi: new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: { headers: { 'User-Agent': userAgent } },
    }),
    mediaBetaAi: new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: { timeout: 300_000, headers: { 'User-Agent': userAgent } },
    }),
  };
}

function getAllowedHosts(): Set<string> {
  const defaults = ['atlasbotany.com', 'www.atlasbotany.com', 'localhost', '127.0.0.1'];
  const envHosts = (process.env.ALLOWED_HOSTS || '')
    .split(',')
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);
  const hosts = new Set<string>([...defaults, ...envHosts]);
  if (process.env.APP_URL) {
    try {
      hosts.add(new URL(process.env.APP_URL).hostname.toLowerCase());
    } catch {
      // Ignore malformed APP_URL
    }
  }
  return hosts;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function getBaseUrl(req: Pick<Request, 'get' | 'protocol'>): string {
  if (process.env.APP_URL && /^https?:\/\//i.test(process.env.APP_URL)) {
    try {
      return new URL(process.env.APP_URL).origin;
    } catch {
      // Fall through to allowlist check
    }
  }
  const rawHost = (req.get('host') || '').trim();
  const hostname = rawHost.split(':')[0].toLowerCase();
  const allowed = getAllowedHosts();
  if (hostname && allowed.has(hostname)) {
    const proto = hostname === 'localhost' || hostname === '127.0.0.1' ? req.protocol || 'http' : 'https';
    return `${proto}://${rawHost}`;
  }
  return DEFAULT_BASE_URL;
}

function getClientKey(req: Request): string {
  return req.ip || req.socket.remoteAddress || 'unknown';
}

function isPreviewNoIndex(): boolean {
  return process.env.PREVIEW_NOINDEX !== 'false';
}

function isShowOwnerNotes(): boolean {
  return process.env.SHOW_OWNER_NOTES === 'true';
}

function isVerifiedClaims(): boolean {
  return process.env.VERIFIED_CLAIMS === 'true';
}

function getCatalogStatus(): string {
  return process.env.CATALOG_STATUS === 'live' ? 'live' : 'preview';
}

// ---------- Zod Validation Schemas ----------

const orderCustomerSchema = z.object({
  fullName: z.string().trim().min(2).max(160),
  email: z.string().trim().email().max(200),
  phone: z.string().trim().max(40).optional().default(''),
  address: z.string().trim().max(240).optional().default(''),
  city: z.string().trim().min(2).max(120),
  country: z.string().trim().min(2).max(120),
  postalCode: z.string().trim().max(32).optional().default(''),
  notes: z.string().trim().max(1000).optional().default(''),
  giftMessage: z.string().trim().max(200).optional().default(''),
});

const orderItemSchema = z.object({
  productId: z.string().trim().min(1).max(100).optional(),
  oilId: z.string().trim().min(1).max(100).optional(),
  size: z.string().trim().min(1).max(80),
  quantity: z.number().int().min(1).max(50),
});

const orderInquirySchema = z.object({
  customer: orderCustomerSchema,
  items: z.array(orderItemSchema).min(1).max(50),
});

const wholesaleInquirySchema = z.object({
  company: z.string().trim().min(2).max(180),
  email: z.string().trim().email().max(200),
  country: z.string().trim().min(2).max(120),
  productIds: z.array(z.string().trim().min(1).max(100)).max(50).optional().default([]),
  oil: z.string().trim().max(600).optional().default(''),
  volume: z.string().trim().min(1).max(80),
  notes: z.string().trim().max(1500).optional().default(''),
});

const newsletterSchema = z.object({
  email: z.string().trim().email().max(200),
  lang: z.string().trim().max(10).optional(),
  source: z.string().trim().max(60).optional(),
});

const advisorSchema = z.object({
  question: z.string().trim().min(1).max(800),
  lang: z.string().trim().max(10).optional(),
});

const voiceSchema = z.object({
  text: z.string().trim().min(1).max(1200),
  language: z.string().trim().max(20).optional().default('en-US'),
});

const mediaPromptSchema = z.object({
  prompt: z.string().trim().min(1).max(600),
});

function isJsonParseError(err: unknown): err is SyntaxError & { status?: number; type?: string } {
  return (
    err instanceof SyntaxError &&
    typeof err === 'object' &&
    err !== null &&
    ('body' in err || (err as { type?: string }).type === 'entity.parse.failed')
  );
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

async function postJsonWithTimeout(
  url: string,
  payload: Record<string, unknown>,
  timeoutMs = 10_000
): Promise<globalThis.Response> {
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

// ---------- Robust HTML Head & SSR Preview Injector ----------

export interface RouteSeoContext {
  lang: Language;
  product?: CatalogProduct | null;
  collection?: CollectionId | null;
  useArea?: UseArea | null;
}

function upsertHeadTag(html: string, pattern: RegExp, replacement: string): string {
  if (pattern.test(html)) {
    // Use callback replacer so "$&", "$1", etc. in user/product strings are never expanded.
    return html.replace(pattern, () => replacement);
  }
  return html.replace(/<\/head>/i, () => `    ${replacement}\n  </head>`);
}

function buildRoutePath(ctx: RouteSeoContext): string {
  if (ctx.product) return buildProductPath(ctx.lang, ctx.product.slug);
  if (ctx.collection) return buildCollectionPath(ctx.lang, ctx.collection);
  if (ctx.useArea) return buildUseAreaPath(ctx.lang, ctx.useArea);
  return buildHomePath(ctx.lang);
}

function buildAlternatePath(ctx: RouteSeoContext, altLang: Language): string {
  if (ctx.product) return buildProductPath(altLang, ctx.product.slug);
  if (ctx.collection) return buildCollectionPath(altLang, ctx.collection);
  if (ctx.useArea) return buildUseAreaPath(altLang, ctx.useArea);
  return buildHomePath(altLang);
}

function buildSsrPreviewMarkup(ctx: RouteSeoContext, baseUrl: string): string {
  const { lang, product, collection, useArea } = ctx;
  const t = TRANSLATIONS[lang];
  const ct = CATALOG_TRANSLATIONS[lang];

  if (product) {
    const startPrice = getStartingPriceEur(product);
    const imgBase = SKU_IMAGE_BASES[product.id];
    const imgSrc = imgBase ? `${baseUrl}${imageUrl(imgBase, 800, 'webp')}` : '';
    return `<div id="root"><main style="max-width:960px;margin:0 auto;padding:32px 20px;font-family:system-ui,sans-serif;color:#181816;background:#FAF9F7">
      <p style="font-size:12px;color:#4F533A;text-transform:uppercase;letter-spacing:0.14em">AtlasBotany · ${escapeHtml(ct.collections[product.collection || 'oils'])}</p>
      <h1 style="font-size:36px;margin:8px 0">${escapeHtml(product.name[lang])}</h1>
      <p style="font-size:16px;color:#5C584F">${escapeHtml(product.subtitle[lang])}</p>
      <p style="font-size:20px;font-weight:600;margin:16px 0">€${startPrice.toFixed(2)}</p>
      ${imgSrc ? `<img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(product.name[lang])}" width="800" height="1000" style="max-width:400px;height:auto;display:block;margin:16px 0" />` : ''}
      <p style="line-height:1.6;max-width:65ch">${escapeHtml(product.description[lang])}</p>
      <p style="font-size:13px;color:#6E2C24">${escapeHtml(product.safetyNote[lang])}</p>
      <a href="${escapeHtml(buildHomePath(lang))}" style="display:inline-block;margin-top:16px;color:#181816">${escapeHtml(t.bag.browseOils)}</a>
    </main></div>`;
  }

  const heading = collection
    ? ct.collections[collection]
    : useArea
      ? ct.useAreas[useArea]
      : t.hero.title;
  const desc = collection
    ? ct.collections[`${collection}Desc` as keyof typeof ct.collections] || t.seoDescription
    : t.hero.subtitle;

  return `<div id="root"><main style="max-width:960px;margin:0 auto;padding:32px 20px;font-family:system-ui,sans-serif;color:#181816;background:#FAF9F7">
    <p style="font-size:12px;color:#4F533A;text-transform:uppercase;letter-spacing:0.14em">AtlasBotany</p>
    <h1 style="font-size:40px;margin:8px 0">${escapeHtml(heading)}</h1>
    <p style="font-size:16px;color:#5C584F;max-width:65ch;line-height:1.6">${escapeHtml(desc)}</p>
  </main></div>`;
}

export function injectLocalizedHeadAndJsonLd(
  html: string,
  req: Pick<Request, 'query' | 'headers' | 'protocol' | 'get'>,
  routeCtx?: Partial<RouteSeoContext>
): string {
  const lang = routeCtx?.lang || parseLanguage(req.query.lang);
  const t = TRANSLATIONS[lang];
  const ct = CATALOG_TRANSLATIONS[lang];
  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  const legacySlug = req.query.oil ? String(req.query.oil) : null;
  const product =
    routeCtx?.product !== undefined
      ? routeCtx.product
      : legacySlug
        ? CATALOG.find((p) => p.slug === legacySlug || p.id === legacySlug) || null
        : null;
  const collection = routeCtx?.collection ?? null;
  const useArea = routeCtx?.useArea ?? null;

  const ctx: RouteSeoContext = { lang, product, collection, useArea };
  const baseUrl = getBaseUrl(req);
  const schema = buildAtlasBotanyJsonLd(lang, baseUrl, product, collection, useArea);
  const jsonTag = `<script id="atlasbotany-jsonld" type="application/ld+json">${serializeJsonLdSafe(schema)}</script>`;

  const title = product
    ? `${product.name[lang]} — AtlasBotany`
    : collection
      ? `${ct.collections[collection]} — AtlasBotany`
      : useArea
        ? `${ct.useAreas[useArea]} — AtlasBotany`
        : t.seoTitle;

  const description = product
    ? product.description[lang].slice(0, 158)
    : collection
      ? String(ct.collections[`${collection}Desc` as keyof typeof ct.collections] || t.seoDescription).slice(0, 158)
      : t.seoDescription;

  const canonicalUrl = `${baseUrl}${buildRoutePath(ctx)}`;
  const robotsValue = isPreviewNoIndex() ? 'noindex, nofollow' : 'index, follow';

  const productImgBase = product ? SKU_IMAGE_BASES[product.id] : undefined;
  const ogImageUrl = productImgBase
    ? `${baseUrl}${imageUrl(productImgBase, 1200, 'webp')}`
    : `${baseUrl}/images/hero-showcase-1200.webp`;
  const ogImageAlt = product ? product.name[lang] : t.hero.imageAlt;

  const hreflangTags = ALL_LANGUAGES.map(
    (l) => `<link rel="alternate" hreflang="${l}" href="${escapeHtml(`${baseUrl}${buildAlternatePath(ctx, l)}`)}" />`
  )
    .concat(
      `<link rel="alternate" hreflang="x-default" href="${escapeHtml(`${baseUrl}${buildAlternatePath(ctx, 'en')}`)}" />`
    )
    .join('\n    ');

  let out = html.replace(/<html\b[^>]*>/i, () => `<html lang="${lang}" dir="${dir}">`);
  out = upsertHeadTag(out, /<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(title)}</title>`);
  out = upsertHeadTag(
    out,
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${escapeHtml(description)}" />`
  );
  out = upsertHeadTag(
    out,
    /<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="robots" content="${robotsValue}" />`
  );
  out = upsertHeadTag(
    out,
    /<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:type" content="${product ? 'product' : 'website'}" />`
  );
  out = upsertHeadTag(
    out,
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${escapeHtml(title)}" />`
  );
  out = upsertHeadTag(
    out,
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${escapeHtml(description)}" />`
  );
  out = upsertHeadTag(
    out,
    /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`
  );
  out = upsertHeadTag(
    out,
    /<meta\s+property="og:image"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:image" content="${escapeHtml(ogImageUrl)}" />`
  );
  out = upsertHeadTag(
    out,
    /<meta\s+property="og:image:alt"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:image:alt" content="${escapeHtml(ogImageAlt)}" />`
  );
  out = upsertHeadTag(
    out,
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:title" content="${escapeHtml(title)}" />`
  );
  out = upsertHeadTag(
    out,
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:description" content="${escapeHtml(description)}" />`
  );
  out = upsertHeadTag(
    out,
    /<meta\s+name="twitter:image"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:image" content="${escapeHtml(ogImageUrl)}" />`
  );
  out = upsertHeadTag(
    out,
    /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/i,
    `<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />`
  );

  // Strip any pre-existing hreflang links and re-inject reciprocal set
  out = out.replace(/<link\s+rel="alternate"\s+hreflang="[^"]*"\s+href="[^"]*"\s*\/?>\s*/gi, '');
  out = out.replace(/<\/head>/i, () => `    ${hreflangTags}\n  </head>`);

  out = upsertHeadTag(
    out,
    /<script id="atlasbotany-jsonld" type="application\/ld\+json">[\s\S]*?<\/script>/i,
    jsonTag
  );

  const flagsTag = `<script id="atlasbotany-flags">window.__SHOW_OWNER_NOTES__=${isShowOwnerNotes() ? 'true' : 'false'};window.__VERIFIED_CLAIMS__=${isVerifiedClaims() ? 'true' : 'false'};</script>`;
  out = upsertHeadTag(out, /<script id="atlasbotany-flags">[\s\S]*?<\/script>/i, flagsTag);

  // Inject minimal semantic SSR preview inside #root so non-JS crawlers see H1, price, image, description
  out = out.replace(/<div id="root"><\/div>/i, () => buildSsrPreviewMarkup(ctx, baseUrl));

  return out;
}

function renderNotFoundPage(lang: Language): string {
  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  return `<!doctype html>
<html lang="${lang}" dir="${dir}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="robots" content="noindex, nofollow" />
    <title>404 — AtlasBotany</title>
    <style>
      body { font-family: system-ui, -apple-system, sans-serif; background: #FAF9F7; color: #181816; display: flex; min-height: 100vh; align-items: center; justify-content: center; margin: 0; padding: 24px; }
      main { max-width: 440px; border: 1px solid #E4E0D8; background: #FFFFFF; padding: 32px; }
      h1 { font-family: Georgia, serif; font-size: 28px; margin: 0 0 12px; font-weight: 500; }
      p { color: #5C584F; font-size: 14px; line-height: 1.6; margin: 0 0 20px; }
      a { display: inline-block; background: #181816; color: #FAF9F7; text-decoration: none; padding: 10px 18px; font-size: 13px; }
    </style>
  </head>
  <body>
    <main>
      <h1>404</h1>
      <p>The requested page was not found on AtlasBotany.</p>
      <a href="${buildHomePath(lang)}">Return to catalog</a>
    </main>
  </body>
</html>`;
}

// ---------- Brotli Compression Middleware (pairs with compression for gzip/deflate) ----------

function brotliMiddleware(req: Request, res: Response, next: NextFunction): void {
  const acceptEncoding = String(req.headers['accept-encoding'] || '');
  if (!acceptEncoding.includes('br') || req.method === 'HEAD') {
    next();
    return;
  }

  const origEnd = res.end.bind(res);
  const origWrite = res.write.bind(res);
  const chunks: Buffer[] = [];
  let bypassed = false;

  const shouldCompress = () => {
    if (res.getHeader('Content-Encoding')) return false;
    const ct = String(res.getHeader('Content-Type') || '');
    return /text\/|application\/json|application\/ld\+json|application\/javascript|application\/xml|image\/svg\+xml/i.test(ct);
  };

  res.write = function (chunk: unknown, encodingOrCb?: unknown, cb?: unknown): boolean {
    if (bypassed || !shouldCompress()) {
      bypassed = true;
      return origWrite(chunk as string, encodingOrCb as BufferEncoding, cb as (err: Error | null | undefined) => void);
    }
    if (chunk !== undefined && chunk !== null) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), typeof encodingOrCb === 'string' ? (encodingOrCb as BufferEncoding) : 'utf-8'));
    }
    if (typeof encodingOrCb === 'function') encodingOrCb();
    else if (typeof cb === 'function') cb();
    return true;
  } as typeof res.write;

  res.end = function (chunk?: unknown, encodingOrCb?: unknown, cb?: unknown): Response {
    if (bypassed || !shouldCompress()) {
      return origEnd(chunk as string, encodingOrCb as BufferEncoding, cb as () => void);
    }
    if (chunk !== undefined && chunk !== null && typeof chunk !== 'function') {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk), typeof encodingOrCb === 'string' ? (encodingOrCb as BufferEncoding) : 'utf-8'));
    }
    const raw = Buffer.concat(chunks);
    if (raw.byteLength < 1024) {
      return origEnd(raw, cb as () => void);
    }
    zlib.brotliCompress(
      raw,
      { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4 } },
      (err, compressed) => {
        if (err) {
          origEnd(raw);
          return;
        }
        res.setHeader('Content-Encoding', 'br');
        res.setHeader('Vary', 'Accept-Encoding');
        res.removeHeader('Content-Length');
        res.setHeader('Content-Length', String(compressed.byteLength));
        origEnd(compressed);
      }
    );
    return res;
  } as typeof res.end;

  next();
}

export interface CreateAppOptions {
  rateLimitStore?: RateLimitStore;
  idempotencyStore?: IdempotencyStore;
  voiceCacheStore?: ByteCacheStore;
}

export function createApp(options: CreateAppOptions = {}) {
  const app = express();
  const rateLimitStore = options.rateLimitStore ?? new MemoryRateLimitStore();
  const idempotencyStore = options.idempotencyStore ?? new MemoryIdempotencyStore();
  const voiceCache = options.voiceCacheStore ?? new MemoryByteLruCache({ maxEntries: 60, maxBytes: 32 * 1024 * 1024 });

  app.disable('x-powered-by');

  const trustProxyRaw = process.env.TRUST_PROXY?.trim();
  if (trustProxyRaw === 'true') app.set('trust proxy', 1);
  else if (trustProxyRaw && /^\d+$/.test(trustProxyRaw)) app.set('trust proxy', Number(trustProxyRaw));
  else if (trustProxyRaw && trustProxyRaw !== 'false') app.set('trust proxy', trustProxyRaw);

  // Request ID + structured access logging
  app.use((req: Request, res: Response, next: NextFunction) => {
    const reqId = (typeof req.headers['x-request-id'] === 'string' && req.headers['x-request-id'].slice(0, 64)) || crypto.randomUUID();
    res.setHeader('X-Request-Id', reqId);
    const start = Date.now();
    res.on('finish', () => {
      if (req.path.startsWith('/api/') || res.statusCode >= 400) {
        logger.info({
          reqId,
          method: req.method,
          path: req.path,
          status: res.statusCode,
          durationMs: Date.now() - start,
        });
      }
    });
    next();
  });

  // Security headers (strict CSP allowing Google Fonts + Gemini endpoints; iframe-safe in preview)
  const connectSources = ["'self'", 'https://generativelanguage.googleapis.com'];
  if (!isProduction) {
    connectSources.push('ws:', 'wss:');
  }
  app.use(
    helmet({
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      hsts: isProduction ? { maxAge: 31_536_000, includeSubDomains: true, preload: true } : false,
      frameguard: isProduction ? { action: 'sameorigin' } : false,
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'"],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
          imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
          mediaSrc: ["'self'", 'blob:', 'data:'],
          connectSrc: connectSources,
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"],
          frameAncestors: isProduction
            ? ["'self'"]
            : ["'self'", 'https://*.google.com', 'https://*.usercontent.goog', 'https://*.run.app'],
        },
      },
    })
  );

  // Brotli when accepted, otherwise gzip/deflate via compression
  const gzipMiddleware = compression();
  app.use((req: Request, res: Response, next: NextFunction) => {
    const ae = String(req.headers['accept-encoding'] || '');
    if (ae.includes('br')) {
      brotliMiddleware(req, res, next);
      return;
    }
    gzipMiddleware(req, res, next);
  });

  app.use(express.json({ limit: '1mb' }));

  const enforceRateLimit = (req: Request, res: Response, bucket: string, maxRequests: number, windowMs: number): boolean => {
    const result = rateLimitStore.check(bucket, getClientKey(req), maxRequests, windowMs);
    res.setHeader('X-RateLimit-Remaining', String(result.remaining));
    if (!result.allowed) {
      const retryAfterSec = Math.max(1, Math.ceil((result.resetAtMs - Date.now()) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      res.status(429).json({ error: 'Too many requests. Please wait a minute and retry.', retryAfterSec });
      return false;
    }
    return true;
  };

  // ---------- Dynamic SEO Control Files ----------

  app.get('/robots.txt', (req: Request, res: Response) => {
    const baseUrl = getBaseUrl(req);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=300');
    if (isPreviewNoIndex()) {
      res.send('User-agent: *\nDisallow: /\n');
      return;
    }
    res.send(`User-agent: *\nAllow: /\nDisallow: /api/order-inquiry\nDisallow: /api/wholesale-inquiry\nDisallow: /api/newsletter-waitlist\nSitemap: ${baseUrl}/sitemap.xml\n`);
  });

  app.get('/sitemap.xml', (req: Request, res: Response) => {
    const baseUrl = getBaseUrl(req);
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(buildSitemapXml(baseUrl));
  });

  // ---------- Honest Catalog / SEO / GEO Endpoints ----------

  const handleCatalog = (req: Request, res: Response) => {
    const lang = parseLanguage(req.query.lang);
    const category = req.query.category ? String(req.query.category).toLowerCase() : null;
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
      answerSummary: buildProductAnswerSummary(oil, lang),
      schemaUrl: `${baseUrl}/api/products/${encodeURIComponent(oil.slug)}.json?lang=${lang}`,
      productUrl: `${baseUrl}${buildProductPath(lang, oil.slug)}`,
    }));

    res.setHeader('Cache-Control', 'public, max-age=300');
    res.json({
      brand: 'AtlasBotany',
      status: getCatalogStatus(),
      notice: 'Pre-launch preview catalog. Live payment checkout, certifications, and COAs are pending owner verification.',
      language: lang,
      supportedLanguages: ALL_LANGUAGES,
      count: items.length,
      shippingThresholdEur: FREE_SHIPPING_THRESHOLD_EUR,
      flatShippingFeeEur: FLAT_SHIPPING_FEE_EUR,
      schemaGraphUrl: `${baseUrl}/api/schema.json?lang=${lang}`,
      llmsTxtUrl: `${baseUrl}/llms.txt`,
      llmsFullTxtUrl: `${baseUrl}/llms-full.txt`,
      oils: items,
      productsCount: CATALOG.length,
      collections: getActiveCollections(CATALOG).map((c) => c.id),
      useAreas: getActiveUseAreas(CATALOG),
      products: CATALOG.map((p) => ({
        id: p.id,
        number: p.number,
        slug: p.slug,
        kind: p.kind || 'oil',
        collection: p.collection || 'oils',
        useAreas: p.useAreas || [],
        name: p.name[lang],
        subtitle: p.subtitle[lang],
        productUrl: `${baseUrl}${buildProductPath(lang, p.slug)}`,
        answerSummary: buildProductAnswerSummary(p, lang),
        variants: p.variants,
        wholesaleAvailable: Boolean(p.wholesaleAvailable),
        ...(isSetProduct(p) ? { components: p.components, valueEur: getSetValueEur(p) } : {}),
        verifiedPhoto: Boolean(p.verifiedPhoto),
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
    const baseUrl = getBaseUrl(req);
    res.setHeader('Cache-Control', 'public, max-age=600');
    res.json({
      entity: 'AtlasBotany',
      status: getCatalogStatus(),
      notice: 'Certifications, business registration address, and supplier COAs are pending owner verification.',
      shippingThresholdEur: FREE_SHIPPING_THRESHOLD_EUR,
      flatShippingFeeEur: FLAT_SHIPPING_FEE_EUR,
      returnWindowDays: 14,
      contact: 'contact@atlasbotany.com',
      language: lang,
      supportedLanguages: ALL_LANGUAGES,
      catalogCount: CATALOG.length,
      productSummaries: CATALOG.map((p) => ({
        id: p.id,
        number: p.number,
        name: p.name[lang],
        url: `${baseUrl}${buildProductPath(lang, p.slug)}`,
        ...buildProductAnswerSummary(p, lang),
      })),
      faq: t.faq.items,
    });
  });

  // ---------- Honest Server-Backed Inquiry Endpoints ----------

  app.post('/api/order-inquiry', async (req: Request, res: Response) => {
    if (!enforceRateLimit(req, res, 'order-inquiry', 12, 60_000)) return;

    const idempotencyKey = String(req.headers['idempotency-key'] || '').trim().slice(0, 128);
    if (idempotencyKey) {
      const cached = idempotencyStore.get(`order:${idempotencyKey}`);
      if (cached) {
        res.status(200).json(cached);
        return;
      }
    }

    const parsed = orderInquirySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Please provide a valid name, email, city, country, and cart items.',
        issues: parsed.error.issues.map((i) => i.message).slice(0, 5),
      });
      return;
    }

    const { customer, items } = parsed.data;
    const pricing = priceOrderItems(items, CATALOG);
    if (!pricing.valid) {
      res.status(400).json({ error: pricing.error || 'Invalid cart items.' });
      return;
    }

    const webhookUrl = process.env.ORDER_INQUIRY_WEBHOOK_URL?.trim();
    if (!webhookUrl || !webhookUrl.startsWith('https://')) {
      res.status(503).json({
        error: 'Order inquiries are not yet connected to a live receiver. Your bag has been preserved and no order was placed.',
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
        fullName: customer.fullName,
        email: customer.email,
        phone: customer.phone,
        address: customer.address,
        city: customer.city,
        country: customer.country,
        postalCode: customer.postalCode,
        notes: customer.notes,
        ...(customer.giftMessage ? { giftMessage: customer.giftMessage } : {}),
      },
    };

    try {
      const upstream = await postJsonWithTimeout(webhookUrl, payload, 10_000);
      if (!upstream.ok) {
        logger.warn({ reference, upstreamStatus: upstream.status }, 'order-inquiry webhook rejected');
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
        idempotencyStore.set(`order:${idempotencyKey}`, body);
      }
      res.status(200).json(body);
    } catch (err) {
      logger.error({ reference, err }, 'order-inquiry webhook timeout');
      res.status(502).json({
        error: 'Network timeout while delivering your inquiry. Your bag has been preserved.',
        code: 'UPSTREAM_TIMEOUT',
      });
    }
  });

  app.post('/api/wholesale-inquiry', async (req: Request, res: Response) => {
    if (!enforceRateLimit(req, res, 'wholesale-inquiry', 10, 60_000)) return;

    const idempotencyKey = String(req.headers['idempotency-key'] || '').trim().slice(0, 128);
    if (idempotencyKey) {
      const cached = idempotencyStore.get(`wholesale:${idempotencyKey}`);
      if (cached) {
        res.status(200).json(cached);
        return;
      }
    }

    const parsed = wholesaleInquirySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Please complete company, valid email, country, products, and estimated volume.',
      });
      return;
    }

    const { company, email, country, productIds, oil, volume, notes } = parsed.data;
    const validatedProductIds: string[] = [];
    for (const id of productIds) {
      const target = CATALOG_BY_ID[id];
      if (!target || target.wholesaleAvailable !== true) {
        res.status(400).json({ error: `Product "${id}" is not available for wholesale inquiry.` });
        return;
      }
      if (!validatedProductIds.includes(id)) validatedProductIds.push(id);
    }

    if (!oil && validatedProductIds.length === 0) {
      res.status(400).json({ error: 'Please select at least one product or describe items of interest.' });
      return;
    }

    const webhookUrl = process.env.WHOLESALE_INQUIRY_WEBHOOK_URL?.trim();
    if (!webhookUrl || !webhookUrl.startsWith('https://')) {
      res.status(503).json({
        error: 'Wholesale inquiries are not yet connected to a live inbox or CRM. Nothing was sent.',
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
        logger.warn({ reference, upstreamStatus: upstream.status }, 'wholesale webhook rejected');
        res.status(502).json({
          error: 'Could not deliver wholesale inquiry to the configured receiver.',
          code: 'UPSTREAM_REJECTED',
        });
        return;
      }

      const body = { accepted: true, reference, dateIso: payload.createdAt };
      if (idempotencyKey) {
        idempotencyStore.set(`wholesale:${idempotencyKey}`, body);
      }
      res.status(200).json(body);
    } catch (err) {
      logger.error({ reference, err }, 'wholesale webhook timeout');
      res.status(502).json({
        error: 'Network timeout while sending wholesale inquiry. Please retry.',
        code: 'UPSTREAM_TIMEOUT',
      });
    }
  });

  app.post('/api/newsletter-waitlist', async (req: Request, res: Response) => {
    if (!enforceRateLimit(req, res, 'newsletter', 10, 60_000)) return;
    const parsed = newsletterSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    const webhookUrl = process.env.NEWSLETTER_WEBHOOK_URL?.trim();
    if (!webhookUrl || !webhookUrl.startsWith('https://')) {
      res.status(503).json({
        error: 'Email updates are not connected yet. Please check back soon.',
        code: 'NEWSLETTER_BACKEND_UNCONFIGURED',
      });
      return;
    }
    try {
      const upstream = await postJsonWithTimeout(
        webhookUrl,
        {
          type: 'newsletter_waitlist',
          email: parsed.data.email,
          lang: parseLanguage(parsed.data.lang),
          source: parsed.data.source || 'post_order',
          createdAt: new Date().toISOString(),
        },
        8_000
      );
      if (!upstream.ok) {
        res.status(502).json({ error: 'Could not save your email right now. Please try again.' });
        return;
      }
      res.status(200).json({ subscribed: true });
    } catch (err) {
      logger.error({ err }, 'newsletter webhook error');
      res.status(502).json({ error: 'Network error while saving your email. Please retry.' });
    }
  });

  // ---------- Rate-Limited Server-Side Gemini AI Endpoints ----------

  app.post('/api/advisor', async (req: Request, res: Response) => {
    if (!enforceRateLimit(req, res, 'advisor', 12, 60_000)) return;
    const parsed = advisorSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please enter a short question (max 800 characters).' });
      return;
    }
    const question = parsed.data.question;
    const lang = parseLanguage(parsed.data.lang);
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({ error: 'Advisor AI service is not configured on this server.' });
      return;
    }

    try {
      const { ai } = getGeminiClients();
      const models = getModelConfig();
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
          model: models.advisor,
          system_instruction: `You are a cautious botanical catalog assistant for AtlasBotany. Answer concisely (under 160 words) strictly in language "${lang}". Recommend ONLY products listed below that are in stock, using their exact names so shoppers can click through. Do NOT invent organic certifications, PDO verification, lab percentages, reviews, or medical claims (never say cures, treats, heals, anti-aging, detox). Always remind shoppers to patch test before first use; clarify oil formulation type and dilution safety for essential oils; note that rhassoul clay is Middle Atlas (not High Atlas) and dried rosebuds/rhassoul are not for consumption.\n\nCATALOG:\n${catalogContext}`,
          input: question,
          generation_config: { thinking_level: 'low' },
          store: false,
        },
        { timeout: 30_000 }
      );

      const answer = interaction.output_text?.trim();
      if (!answer) throw new Error('Empty response from advisor model.');
      res.json({ answer });
    } catch (err) {
      logger.error({ err }, 'advisor error');
      const { status, message } = getUpstreamErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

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

  // Gate optional AI media generation routes behind SHOW_OWNER_NOTES=true
  const requireOwnerMediaAccess = (_req: Request, res: Response, next: NextFunction): void => {
    if (!isShowOwnerNotes()) {
      res.status(403).json({
        error: 'Audio narration and AI media tools are disabled in this storefront preview.',
        code: 'MEDIA_DISABLED',
      });
      return;
    }
    next();
  };

  async function synthesizeVoiceWav(text: string, bcp47: string, style: string, model: string): Promise<Buffer> {
    const { audioAi } = getGeminiClients();
    const interaction = await audioAi.interactions.create(
      {
        model,
        input: [
          {
            type: 'text',
            text,
            annotations: [{ type: 'speech_metadata', style }],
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

  app.post('/api/media/voice', requireOwnerMediaAccess, async (req: Request, res: Response) => {
    if (!enforceRateLimit(req, res, 'media-voice', 10, 60_000)) return;
    const parsed = voiceSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Text is required for voice narration (max 1200 chars).' });
      return;
    }
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({ error: 'Voice service is not configured on this server.' });
      return;
    }

    const { normalizedLang, style } = buildMoroccanVoiceStyle(parsed.data.language);
    const cacheKey = `${normalizedLang}::${parsed.data.text}`;

    const cached = voiceCache.get(cacheKey);
    if (cached) {
      res.setHeader('Content-Type', cached.contentType);
      res.setHeader('X-Voice-Cache', 'HIT');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.send(cached.data);
      return;
    }

    const models = getModelConfig();
    try {
      let wavBuffer: Buffer;
      let usedModel = models.voice;
      try {
        wavBuffer = await synthesizeVoiceWav(parsed.data.text, normalizedLang, style, models.voice);
      } catch (primaryErr) {
        const msg = primaryErr instanceof Error ? primaryErr.message : String(primaryErr);
        if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
          throw primaryErr;
        }
        usedModel = models.voiceFallback;
        wavBuffer = await synthesizeVoiceWav(parsed.data.text, normalizedLang, style, models.voiceFallback);
      }

      voiceCache.set(cacheKey, { data: wavBuffer, contentType: 'audio/wav' });
      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('X-Voice-Cache', 'MISS');
      res.setHeader('X-Voice-Model', usedModel);
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.send(wavBuffer);
    } catch (err) {
      logger.error({ err }, 'voice synthesis error');
      const { status, message } = getUpstreamErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/media/music', requireOwnerMediaAccess, async (req: Request, res: Response) => {
    if (!enforceRateLimit(req, res, 'media-music', 4, 60_000)) return;
    const parsed = mediaPromptSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Prompt is required for music generation.' });
      return;
    }
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({ error: 'Audio service is not configured on this server.' });
      return;
    }

    try {
      const { mediaBetaAi } = getGeminiClients();
      const models = getModelConfig();
      const interaction = await mediaBetaAi.interactions.create(
        {
          model: models.music,
          input: parsed.data.prompt.slice(0, 500),
          store: false,
        },
        { timeout: 120_000 }
      );
      const generatedAudio = interaction.output_audio;
      if (!generatedAudio?.data) {
        throw new Error(`No audio returned (status: ${interaction.status ?? 'unknown'}).`);
      }
      const mimeType = generatedAudio.mime_type || 'audio/mpeg';
      res.setHeader('Content-Type', mimeType);
      res.send(Buffer.from(generatedAudio.data, 'base64'));
    } catch (err) {
      logger.error({ err }, 'music generation error');
      const { status, message } = getUpstreamErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/media/video', requireOwnerMediaAccess, async (req: Request, res: Response) => {
    if (!enforceRateLimit(req, res, 'media-video', 2, 60_000)) return;
    const parsed = mediaPromptSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Prompt is required for video generation.' });
      return;
    }
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({ error: 'Video service is not configured on this server.' });
      return;
    }

    try {
      const { mediaBetaAi } = getGeminiClients();
      const models = getModelConfig();
      const interaction = await mediaBetaAi.interactions.create(
        {
          model: models.video,
          input: parsed.data.prompt.slice(0, 600),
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
        if (parsedUri.protocol !== 'https:' || parsedUri.hostname !== 'generativelanguage.googleapis.com') {
          throw new Error(`Unexpected video output host: ${parsedUri.origin}`);
        }
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 60_000);
        try {
          const upstream = await fetch(parsedUri, {
            headers: { 'x-goog-api-key': process.env.GEMINI_API_KEY ?? '' },
            signal: controller.signal,
          });
          if (!upstream.ok) throw new Error(`Video download failed: HTTP ${upstream.status}`);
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
      logger.error({ err }, 'video generation error');
      const { status, message } = getUpstreamErrorMessage(err);
      res.status(status).json({ error: message });
    }
  });

  // Real JSON 404 for unknown API paths
  app.all('/api/*', (req: Request, res: Response) => {
    res.status(404).json({ error: `API route not found: ${req.method} ${req.path}` });
  });

  // Legacy query-param 301 redirect (?lang=X&oil=Y → /{lang}/product/{slug})
  app.get(['/', '/index.html'], (req: Request, res: Response, next: NextFunction) => {
    const rawOil = req.query.oil ? String(req.query.oil).trim() : '';
    if (!rawOil) {
      next();
      return;
    }
    const lang = parseLanguage(req.query.lang);
    const product = CATALOG.find((p) => p.slug === rawOil || p.id === rawOil);
    if (!product) {
      res.status(404).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(renderNotFoundPage(lang));
      return;
    }
    const target = buildProductPath(lang, product.slug);
    const q = typeof req.query.q === 'string' && req.query.q.trim() ? `?q=${encodeURIComponent(req.query.q.trim())}` : '';
    res.redirect(301, `${target}${q}`);
  });

  // Terminal JSON error handler (handles malformed JSON bodies cleanly)
  app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
    if (isJsonParseError(err)) {
      res.status(400).json({ error: 'Malformed JSON request body.' });
      return;
    }
    logger.error({ err, path: req.path }, 'unhandled request error');
    if (req.path.startsWith('/api/')) {
      res.status(500).json({ error: 'Internal server error.' });
      return;
    }
    res.status(500).set({ 'Content-Type': 'text/plain; charset=utf-8' }).end('Internal server error.');
  });

  return app;
}

const DISCOVERY_LINK_HEADER =
  '</llms.txt>; rel="alternate"; type="text/plain", </api/catalog.json>; rel="alternate"; type="application/json", </api/schema.json>; rel="alternate"; type="application/ld+json"';

function registerStorefrontRoutes(
  app: express.Express,
  renderHtml: (req: Request, ctx: Partial<RouteSeoContext>) => Promise<string>
) {
  const sendHtml = async (req: Request, res: Response, next: NextFunction, ctx: Partial<RouteSeoContext>) => {
    try {
      const hydrated = await renderHtml(req, ctx);
      res.setHeader('Link', DISCOVERY_LINK_HEADER);
      res.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
      res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(hydrated);
    } catch (e) {
      next(e);
    }
  };

  // Root & language homepages
  app.get(['/', '/index.html'], (req, res, next) => {
    const lang = parseLanguage(req.query.lang);
    void sendHtml(req, res, next, { lang });
  });

  app.get('/:lang(en|fr|de|es|zh|ar)', (req, res, next) => {
    const lang = parseLanguage(req.params.lang);
    void sendHtml(req, res, next, { lang });
  });

  // Crawlable product pages
  app.get('/:lang(en|fr|de|es|zh|ar)/product/:slug', (req, res, next) => {
    const lang = parseLanguage(req.params.lang);
    const slug = String(req.params.slug || '');
    const product = CATALOG.find((p) => p.slug === slug || p.id === slug);
    if (!product) {
      res.status(404).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(renderNotFoundPage(lang));
      return;
    }
    void sendHtml(req, res, next, { lang, product });
  });

  // Crawlable collection pages
  app.get('/:lang(en|fr|de|es|zh|ar)/shop/:collection', (req, res, next) => {
    const lang = parseLanguage(req.params.lang);
    const col = String(req.params.collection || '');
    if (!VALID_COLLECTION_SET.has(col)) {
      res.status(404).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(renderNotFoundPage(lang));
      return;
    }
    void sendHtml(req, res, next, { lang, collection: col as CollectionId });
  });

  // Crawlable use-area pages
  app.get('/:lang(en|fr|de|es|zh|ar)/need/:useArea', (req, res, next) => {
    const lang = parseLanguage(req.params.lang);
    const area = String(req.params.useArea || '');
    if (!VALID_USE_AREA_SET.has(area)) {
      res.status(404).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(renderNotFoundPage(lang));
      return;
    }
    void sendHtml(req, res, next, { lang, useArea: area as UseArea });
  });

  app.use((req, res) => {
    const lang = parseLanguage(req.query.lang);
    res.status(404).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(renderNotFoundPage(lang));
  });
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
      '/images',
      express.static(path.resolve('public/images'), { maxAge: '7d', immutable: false })
    );
    app.use(express.static(path.resolve('public'), { index: false }));
    app.use(vite.middlewares);

    registerStorefrontRoutes(app, async (req, ctx) => {
      try {
        const template = fs.readFileSync(path.resolve('index.html'), 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, template);
        return injectLocalizedHeadAndJsonLd(transformed, req, ctx);
      } catch (e) {
        vite.ssrFixStacktrace(e as Error);
        throw e;
      }
    });
  } else {
    const distDir = path.resolve('dist');
    // Read dist/index.html ONCE at startup instead of every request
    const cachedTemplate = fs.readFileSync(path.join(distDir, 'index.html'), 'utf-8');

    app.use(
      '/assets',
      express.static(path.join(distDir, 'assets'), {
        maxAge: '365d',
        immutable: true,
      })
    );
    app.use(
      '/images',
      express.static(path.join(distDir, 'images'), {
        maxAge: '7d',
      })
    );
    app.use(express.static(distDir, { index: false }));

    registerStorefrontRoutes(app, async (req, ctx) => injectLocalizedHeadAndJsonLd(cachedTemplate, req, ctx));
  }

  app.listen(PORT, '0.0.0.0', () => {
    logger.info({ port: PORT, env: isProduction ? 'production' : 'development' }, 'AtlasBotany server listening');
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  startServer();
}
