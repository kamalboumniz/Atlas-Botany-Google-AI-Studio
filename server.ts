import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';
import express, { type Request, type Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import { OILS } from './src/data/oils.ts';
import {
  CATALOG,
  CATALOG_BY_ID,
  getActiveCollections,
  getActiveUseAreas,
  getSetValueEur,
  isOilProduct,
  isSetProduct,
} from './src/data/catalog.ts';
import { TRANSLATIONS } from './src/data/translations.ts';
import { priceOrderItems, FREE_SHIPPING_THRESHOLD_EUR, FLAT_SHIPPING_FEE_EUR } from './src/utils/commerce.ts';
import { buildAtlasBotanyJsonLd, buildProductSchema } from './src/utils/seoSchema.ts';
import type { Language } from './src/types.ts';

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';
const ALL_LANGS: Language[] = ['en', 'fr', 'de', 'es', 'zh', 'ar'];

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

function getBaseUrl(req: Request): string {
  if (process.env.APP_URL && process.env.APP_URL.startsWith('http')) {
    return process.env.APP_URL.replace(/\/$/, '');
  }
  const proto = (req.headers['x-forwarded-proto'] as string)?.split(',')[0]?.trim() || req.protocol || 'https';
  const host = req.get('host') || 'atlasbotany.com';
  return `${proto}://${host}`;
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

export function injectLocalizedHeadAndJsonLd(html: string, req: Request): string {
  const lang = parseLanguage(req.query.lang);
  const t = TRANSLATIONS[lang];
  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  const slug = req.query.oil ? String(req.query.oil) : null;
  const activeOil = slug ? OILS.find((o) => o.slug === slug) || null : null;
  const baseUrl = getBaseUrl(req);
  const schema = buildAtlasBotanyJsonLd(lang, baseUrl, activeOil);
  const jsonTag = `<script id="atlasbotany-jsonld" type="application/ld+json">${JSON.stringify(schema)}</script>`;

  const title = activeOil ? `${activeOil.name[lang]} — AtlasBotany` : t.seoTitle;
  const description = activeOil ? activeOil.description[lang].slice(0, 158) : t.seoDescription;
  const canonicalPath = activeOil
    ? `/?lang=${lang}&oil=${encodeURIComponent(activeOil.slug)}`
    : `/?lang=${lang}`;
  const canonicalUrl = `${baseUrl}${canonicalPath}`;
  const shouldNoIndex = process.env.PREVIEW_NOINDEX !== 'false';
  const robotsValue = shouldNoIndex ? 'noindex, nofollow' : 'index, follow';

  const hreflangTags = ALL_LANGS.map((l) => {
    const href = activeOil
      ? `${baseUrl}/?lang=${l}&oil=${encodeURIComponent(activeOil.slug)}`
      : `${baseUrl}/?lang=${l}`;
    return `<link rel="alternate" hreflang="${l}" href="${escapeHtml(href)}" />`;
  }).concat(
    `<link rel="alternate" hreflang="x-default" href="${escapeHtml(
      activeOil ? `${baseUrl}/?lang=en&oil=${encodeURIComponent(activeOil.slug)}` : `${baseUrl}/?lang=en`
    )}" />`
  ).join('\n    ');

  let out = html
    .replace(/<html\s+lang="[^"]*"\s+dir="[^"]*"\s*>/i, `<html lang="${lang}" dir="${dir}">`)
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(title)}</title>`)
    .replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i, `<meta name="description" content="${escapeHtml(description)}" />`)
    .replace(/<meta\s+name="robots"\s+content="[^"]*"\s*\/?>/i, `<meta name="robots" content="${robotsValue}" />`)
    .replace(/<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:title" content="${escapeHtml(title)}" />`)
    .replace(/<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:description" content="${escapeHtml(description)}" />`)
    .replace(/<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/i, `<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />`)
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
  out = out.replace(
    /<script id="atlasbotany-flags">[\s\S]*?<\/script>\s*/i,
    ''
  );
  out = out.replace(
    '</head>',
    `    <script id="atlasbotany-flags">window.__SHOW_OWNER_NOTES__=${showOwnerNotes ? 'true' : 'false'};</script>\n  </head>`
  );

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

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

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
      schemaUrl: `${baseUrl}/api/products/${encodeURIComponent(oil.slug)}.json?lang=${lang}`,
      productUrl: `${baseUrl}/?lang=${lang}&oil=${encodeURIComponent(oil.slug)}`,
    }));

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
      llmsTxtUrl: `${baseUrl}/llms.txt`,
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
    const oil = OILS.find((o) => o.slug === slug || o.id === slug);
    if (!oil) {
      res.status(404).json({ error: 'Oil product not found' });
      return;
    }
    const baseUrl = getBaseUrl(req);
    res.setHeader('Content-Type', 'application/ld+json; charset=utf-8');
    res.json({
      '@context': 'https://schema.org',
      ...buildProductSchema(oil, lang, baseUrl),
    });
  });

  app.get('/api/geo', (req: Request, res: Response) => {
    const lang = parseLanguage(req.query.lang);
    const t = TRANSLATIONS[lang];
    res.setHeader('Cache-Control', 'public, max-age=600');
    res.json({
      entity: 'AtlasBotany',
      status: 'preview',
      notice: 'Certifications, business registration address, and supplier COAs are pending owner verification.',
      shippingThresholdEur: FREE_SHIPPING_THRESHOLD_EUR,
      flatShippingFeeEur: FLAT_SHIPPING_FEE_EUR,
      contact: 'contact@atlasbotany.com',
      language: lang,
      faq: t.faq.items,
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

  // Real JSON 404 for unknown API paths
  app.all('/api/*', (req: Request, res: Response) => {
    res.status(404).json({ error: `API route not found: ${req.method} ${req.path}` });
  });

  return app;
}

async function startServer() {
  const app = createApp();

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(express.static(path.resolve('public'), { index: false }));
    app.use(vite.middlewares);

    app.get(['/', '/index.html'], async (req: Request, res: Response, next) => {
      try {
        const url = req.originalUrl;
        const template = fs.readFileSync(path.resolve('index.html'), 'utf-8');
        const transformed = await vite.transformIndexHtml(url, template);
        const hydrated = injectLocalizedHeadAndJsonLd(transformed, req);
        res.setHeader(
          'Link',
          '</llms.txt>; rel="alternate"; type="text/plain", </api/catalog.json>; rel="alternate"; type="application/json", </api/schema.json>; rel="alternate"; type="application/ld+json"'
        );
        res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(hydrated);
      } catch (e) {
        vite.ssrFixStacktrace(e as Error);
        next(e);
      }
    });

    app.use((req: Request, res: Response) => {
      res.status(404).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(renderNotFoundPage(req));
    });
  } else {
    const distDir = path.resolve('dist');
    app.use(express.static(distDir, { index: false }));

    app.get(['/', '/index.html'], (req: Request, res: Response) => {
      const htmlPath = path.join(distDir, 'index.html');
      const template = fs.readFileSync(htmlPath, 'utf-8');
      const hydrated = injectLocalizedHeadAndJsonLd(template, req);
      res.setHeader(
        'Link',
        '</llms.txt>; rel="alternate"; type="text/plain", </api/catalog.json>; rel="alternate"; type="application/json", </api/schema.json>; rel="alternate"; type="application/ld+json"'
      );
      res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(hydrated);
    });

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
