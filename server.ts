import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import express, { type Request, type Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import { OILS } from './src/data/oils.ts';
import { TRANSLATIONS } from './src/data/translations.ts';
import { buildAtlasBotanyJsonLd, buildProductSchema } from './src/utils/seoSchema.ts';
import type { Language } from './src/types.ts';

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

app.use(express.json({ limit: '2mb' }));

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

function getBaseUrl(req: Request): string {
  if (process.env.APP_URL && process.env.APP_URL.startsWith('http')) {
    return process.env.APP_URL.replace(/\/$/, '');
  }
  const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'https';
  const host = req.get('host') || 'atlasbotany.com';
  return `${proto}://${host}`;
}

function getUpstreamErrorMessage(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
    return {
      status: 403,
      message: 'Please verify your GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429') || msg.includes('quota')) {
    return {
      status: 429,
      message: 'Quota exceeded or billing-enabled API key required in Settings > Secrets for this AI media model.',
    };
  }
  return { status: 500, message: msg || 'Upstream AI service error.' };
}

// ---------- SEO / GEO / AI-Agent Discovery Endpoints ----------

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
    name: oil.name[lang],
    localizedNames: oil.name,
    subtitle: oil.subtitle[lang],
    description: oil.description[lang],
    inci: oil.inci,
    region: oil.region,
    country: 'MA',
    certifications: oil.certifications,
    harvestSeason: oil.harvestSeason,
    shelfLifeMonths: oil.shelfLifeMonths,
    keyCompounds: oil.keyCompounds,
    keywords: oil.keywords,
    variants: oil.variants,
    ritual: oil.ritual[lang],
    benefits: oil.benefits[lang],
    rating: oil.rating,
    reviewCount: oil.reviewCount,
    schemaUrl: `${baseUrl}/api/products/${encodeURIComponent(oil.slug)}.json?lang=${lang}`,
    productUrl: `${baseUrl}/?lang=${lang}&oil=${encodeURIComponent(oil.slug)}`,
  }));

  res.setHeader('Cache-Control', 'public, max-age=300');
  res.json({
    brand: 'AtlasBotany',
    cooperative: 'Cooperative AtlasBotany',
    origin: 'Taroudant, Souss-Massa UNESCO Biosphere Reserve, Morocco',
    coordinates: { latitude: 30.4703, longitude: -8.877 },
    language: lang,
    supportedLanguages: ['en', 'fr', 'de', 'es', 'zh', 'ar'],
    count: items.length,
    certifications: ['ECOCERT COSMOS Organic', 'USDA Organic', 'ONSSA Morocco'],
    wholesaleAvailable: true,
    wholesaleSizes: ['1L', '5L', '25L', '200L'],
    schemaGraphUrl: `${baseUrl}/api/schema.json?lang=${lang}`,
    llmsTxtUrl: `${baseUrl}/llms.txt`,
    oils: items,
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
    entity: 'Cooperative AtlasBotany',
    region: 'Souss-Massa, Morocco',
    locality: 'Taroudant',
    postalCode: '83000',
    country: 'MA',
    coordinates: { latitude: 30.4703, longitude: -8.877 },
    artisans: '140+ Amazigh women artisans',
    certifications: ['ECOCERT COSMOS Organic', 'USDA Organic', 'ONSSA', 'UNESCO Arganeraie Partner'],
    shipping: 'Worldwide express shipping; complimentary over €120; Cash on Delivery in Morocco & select EU.',
    wholesale: 'Direct export in 1L, 5L, 25L, and 200L drums with COA, GC-MS, MSDS, and phytosanitary certificates.',
    contact: 'contact@atlasbotany.com',
    language: lang,
    faq: t.faq.items,
  });
});

// ---------- Gemini AI Endpoints ----------

app.post('/api/advisor', async (req: Request, res: Response) => {
  const question = String(req.body?.question || '').trim();
  const lang = parseLanguage(req.body?.lang);
  if (!question) {
    res.status(400).json({ error: 'Question is required.' });
    return;
  }
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({ error: 'GEMINI_API_KEY is not configured in Settings > Secrets.' });
    return;
  }

  try {
    const catalogContext = OILS.map(
      (o) =>
        `No.${o.number} ${o.name.en} (${o.inci}) — ${o.region} | Category: ${o.category} | Price from €${o.variants[0].priceEur} (${o.variants[0].size}) | Actives: ${o.keyCompounds.join(', ')} | Benefits: ${o.benefits.en.join('; ')}`
    ).join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction: `You are the senior botanist and advisor for Cooperative AtlasBotany in Taroudant, Morocco. Answer concisely (under 180 words) strictly in the user's language code "${lang}". Recommend exact oils from the 24-oil AtlasBotany catalog below, citing INCI names, dilution safety for essential oils, regions of origin, and starting EUR prices.\n\nCATALOG:\n${catalogContext}`,
      input: question,
      generation_config: { thinking_level: 'low' },
      store: false,
    });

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

app.post('/api/media/voice', async (req: Request, res: Response) => {
  const text = String(req.body?.text || '').trim();
  const language = String(req.body?.language || 'en-US').trim();
  if (!text) {
    res.status(400).json({ error: 'Text is required for voice narration.' });
    return;
  }
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({ error: 'GEMINI_API_KEY is not configured in Settings > Secrets.' });
    return;
  }

  try {
    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [
        {
          type: 'text',
          text: text.slice(0, 950),
          annotations: [
            {
              type: 'speech_metadata',
              style: 'Warm, calm, refined luxury botanical narrator with clear articulation',
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language,
            voice: 'Kore',
          },
        ],
      },
      store: false,
    });

    const audio = interaction.output_audio;
    if (!audio?.data) {
      throw new Error('No audio returned by TTS model.');
    }
    const wavBuffer = Buffer.from(audio.data, 'base64');
    res.setHeader('Content-Type', 'audio/wav');
    res.setHeader('Cache-Control', 'no-store');
    res.send(wavBuffer);
  } catch (err) {
    const { status, message } = getUpstreamErrorMessage(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/media/music', async (req: Request, res: Response) => {
  const prompt = String(req.body?.prompt || '').trim();
  if (!prompt) {
    res.status(400).json({ error: 'Prompt is required for music generation.' });
    return;
  }
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({ error: 'GEMINI_API_KEY is not configured in Settings > Secrets.' });
    return;
  }

  try {
    const interaction = await mediaBetaAi.interactions.create({
      model: 'lyria-4',
      input: prompt.slice(0, 500),
      store: false,
    });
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
  const prompt = String(req.body?.prompt || '').trim();
  if (!prompt) {
    res.status(400).json({ error: 'Prompt is required for video generation.' });
    return;
  }
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({ error: 'GEMINI_API_KEY is not configured in Settings > Secrets.' });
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
      const upstream = await fetch(parsedUri, {
        headers: { 'x-goog-api-key': process.env.GEMINI_API_KEY ?? '' },
      });
      if (!upstream.ok) {
        throw new Error(`Video download failed: HTTP ${upstream.status}`);
      }
      videoBuffer = Buffer.from(await upstream.arrayBuffer());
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

// ---------- Static / Vite + Pre-hydrated JSON-LD SSR-lite ----------

function injectDynamicJsonLd(html: string, req: Request): string {
  const lang = parseLanguage(req.query.lang);
  const slug = req.query.oil ? String(req.query.oil) : null;
  const activeOil = slug ? OILS.find((o) => o.slug === slug) || null : null;
  const baseUrl = getBaseUrl(req);
  const schema = buildAtlasBotanyJsonLd(lang, baseUrl, activeOil);
  const jsonTag = `<script id="atlasbotany-jsonld" type="application/ld+json">${JSON.stringify(schema)}</script>`;

  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  const withLang = html.replace(
    /<html lang="en" dir="ltr">/,
    `<html lang="${lang}" dir="${dir}">`
  );
  if (withLang.includes('id="atlasbotany-jsonld"')) {
    return withLang.replace(
      /<script id="atlasbotany-jsonld" type="application\/ld\+json">[\s\S]*?<\/script>/,
      jsonTag
    );
  }
  return withLang.replace(
    /<script type="application\/ld\+json">[\s\S]*?<\/script>/,
    jsonTag
  );
}

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(express.static(path.resolve('public')));
    app.use(vite.middlewares);

    app.get('*', async (req: Request, res: Response, next) => {
      try {
        const url = req.originalUrl;
        const template = fs.readFileSync(path.resolve('index.html'), 'utf-8');
        const transformed = await vite.transformIndexHtml(url, template);
        const hydrated = injectDynamicJsonLd(transformed, req);
        res.setHeader(
          'Link',
          '</llms.txt>; rel="alternate"; type="text/plain", </api/catalog.json>; rel="alternate"; type="application/json", </api/schema.json>; rel="alternate"; type="application/ld+json"'
        );
        res.status(200).set({ 'Content-Type': 'text/html' }).end(hydrated);
      } catch (e) {
        vite.ssrFixStacktrace(e as Error);
        next(e);
      }
    });
  } else {
    const distDir = path.resolve('dist');
    app.use(express.static(distDir));
    app.get('*', (req: Request, res: Response) => {
      const htmlPath = path.join(distDir, 'index.html');
      const template = fs.readFileSync(htmlPath, 'utf-8');
      const hydrated = injectDynamicJsonLd(template, req);
      res.setHeader(
        'Link',
        '</llms.txt>; rel="alternate"; type="text/plain", </api/catalog.json>; rel="alternate"; type="application/json", </api/schema.json>; rel="alternate"; type="application/ld+json"'
      );
      res.status(200).set({ 'Content-Type': 'text/html' }).end(hydrated);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AtlasBotany server listening on http://localhost:${PORT}`);
  });
}

startServer();
