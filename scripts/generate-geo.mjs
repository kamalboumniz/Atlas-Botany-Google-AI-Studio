import fs from 'fs';
import path from 'path';
import { CATALOG, getActiveCollections, getActiveUseAreas, isOilProduct } from '../src/data/catalog.ts';
import { FREE_SHIPPING_THRESHOLD_EUR, FLAT_SHIPPING_FEE_EUR } from '../src/utils/commerce.ts';
import {
  buildProductAnswerSummary,
  buildProductPath,
  buildCollectionPath,
  buildSitemapXml,
  DEFAULT_BASE_URL,
} from '../src/utils/seoSchema.ts';

const baseUrl = (process.env.APP_URL || DEFAULT_BASE_URL).replace(/\/$/, '');
const publicDir = path.resolve('public');

// 1. Regenerate public/sitemap.xml (all 6 langs × home + collections + useAreas + 37 SKUs)
const sitemapXml = buildSitemapXml(baseUrl, '2026-12-21');
fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), sitemapXml, 'utf-8');

// 2. Regenerate public/llms.txt
const collections = getActiveCollections(CATALOG);
const useAreas = getActiveUseAreas(CATALOG);

const llmsLines = [
  '# AtlasBotany',
  '',
  '> Moroccan botanical oils, steam-distilled floral waters, hammam essentials, curated ritual sets, and natural accessories in clear glass. Multilingual storefront (en, fr, de, es, zh, ar RTL).',
  '',
  'Status: **Pre-launch preview**. Certifications, organic claims, COAs, GC-MS reports, and verified batch photographs are pending owner verification. Orders run through an inquiry workflow (no card is charged online).',
  '',
  '## Key Facts',
  `- Catalog size: ${CATALOG.length} products across ${collections.length} collections (${collections.map((c) => c.id).join(', ')})`,
  `- Use areas: ${useAreas.join(', ')}`,
  `- Reference currency: EUR (indicative display conversion available in USD, GBP, MAD)`,
  `- Shipping estimate: €${FLAT_SHIPPING_FEE_EUR.toFixed(2)} flat rate below €${FREE_SHIPPING_THRESHOLD_EUR}; free at €${FREE_SHIPPING_THRESHOLD_EUR}+`,
  `- Returns: Unopened, sealed items eligible for return inquiry within 14 days of delivery`,
  '- Contact: contact@atlasbotany.com',
  '',
  '## Collections',
  ...collections.map((col) => {
    const count = CATALOG.filter((p) => p.collection === col.id).length;
    return `- [${col.id}](${baseUrl}${buildCollectionPath('en', col.id)}): ${count} items`;
  }),
  '',
  '## Product Quick Index',
  ...CATALOG.map((p) => {
    const summary = buildProductAnswerSummary(p, 'en');
    return `- [#${p.number} ${p.name.en}](${baseUrl}${buildProductPath('en', p.slug)}): ${summary.whatItIs} · ${summary.priceRangeEur} · ${summary.origin}`;
  }),
  '',
  '## Machine-Readable Endpoints',
  `- Full answer-ready catalog index: ${baseUrl}/llms-full.txt`,
  `- Live catalog JSON: ${baseUrl}/api/catalog.json`,
  `- Schema.org JSON-LD @graph: ${baseUrl}/api/schema.json`,
  `- GEO summary JSON: ${baseUrl}/api/geo`,
  `- XML sitemap: ${baseUrl}/sitemap.xml`,
  '',
];
fs.writeFileSync(path.join(publicDir, 'llms.txt'), llmsLines.join('\n'), 'utf-8');

// 3. Regenerate public/llms-full.txt with answer-ready per-product summaries
const llmsFullLines = [
  '# AtlasBotany — Full Answer-Ready Botanical Catalog',
  '',
  'Status: **Pre-launch preview**. Certifications, organic claims, COAs, GC-MS reports, and verified batch photographs are pending owner verification. No fabricated ratings, reviews, or GTINs are published.',
  '',
  '## Store Policies & Ordering',
  `- Ordering: Inquiry-based checkout via POST /api/order-inquiry (server-side EUR repricing).`,
  `- Shipping: €${FLAT_SHIPPING_FEE_EUR.toFixed(2)} below €${FREE_SHIPPING_THRESHOLD_EUR}; free at €${FREE_SHIPPING_THRESHOLD_EUR}+.`,
  '- Returns: Unopened, sealed bottles eligible for return inquiry within 14 days.',
  '- Contact: contact@atlasbotany.com',
  '- Languages: English (en), French (fr), German (de), Spanish (es), Chinese (zh), Arabic (ar RTL).',
  '',
  '## Per-Product Summaries (All 37 SKUs)',
  '',
];

for (const p of CATALOG) {
  const s = buildProductAnswerSummary(p, 'en');
  llmsFullLines.push(`### #${p.number} ${p.name.en}`);
  llmsFullLines.push(`- **URL:** ${baseUrl}${buildProductPath('en', p.slug)}`);
  llmsFullLines.push(`- **What it is:** ${s.whatItIs}${isOilProduct(p) ? ` (${p.category})` : ''}`);
  llmsFullLines.push(`- **Origin:** ${s.origin}`);
  llmsFullLines.push(`- **INCI / Botanical Name:** ${s.inci}`);
  llmsFullLines.push(`- **Sizes & Prices (EUR):** ${s.sizes}`);
  llmsFullLines.push(`- **Overview:** ${p.description.en}`);
  llmsFullLines.push(`- **Usage:** ${p.ritual.en}`);
  llmsFullLines.push(`- **Safety:** ${s.safety}`);
  llmsFullLines.push('');
}

fs.writeFileSync(path.join(publicDir, 'llms-full.txt'), llmsFullLines.join('\n'), 'utf-8');

console.log(
  `Generated sitemap.xml (${CATALOG.length} products × 6 langs + collections/useAreas/home), llms.txt, and llms-full.txt.`
);
