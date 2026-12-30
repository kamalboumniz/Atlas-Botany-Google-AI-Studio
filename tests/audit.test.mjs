import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import { OILS } from '../src/data/oils.ts';
import {
  CATALOG,
  getActiveCollections,
  getCrossSellProducts,
  getDisplaySetSavingsEur,
  getSetValueEur,
  getStartingPriceEur,
  isOilProduct,
  isSetProduct,
  migrateCartItems,
} from '../src/data/catalog.ts';
import { TRANSLATIONS } from '../src/data/translations.ts';
import { CATALOG_TRANSLATIONS } from '../src/data/translationsCatalog.ts';
import { buildAtlasBotanyJsonLd, buildProductSchema } from '../src/utils/seoSchema.ts';
import { calculateShippingEur, priceOrderItems } from '../src/utils/commerce.ts';
import { createApp, injectLocalizedHeadAndJsonLd } from '../server.ts';

const LANGS = ['en', 'fr', 'de', 'es', 'zh', 'ar'];

function collectLeafKeys(obj, prefix = '') {
  const keys = [];
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...collectLeafKeys(v, path));
    } else {
      keys.push(path);
    }
  }
  return keys.sort();
}

test('all 6 translation packs and catalog extension packs have identical key sets', () => {
  const baseKeys = collectLeafKeys(TRANSLATIONS.en);
  const catalogBaseKeys = collectLeafKeys(CATALOG_TRANSLATIONS.en);
  for (const lang of LANGS) {
    assert.deepEqual(
      collectLeafKeys(TRANSLATIONS[lang]),
      baseKeys,
      `Translation pack "${lang}" keys diverge from "en"`
    );
    assert.deepEqual(
      collectLeafKeys(CATALOG_TRANSLATIONS[lang]),
      catalogBaseKeys,
      `Catalog translation pack "${lang}" keys diverge from "en"`
    );
  }
});

test('all 24 SKUs are unique, honest, and fully localized without fake ratings or certs', () => {
  assert.equal(OILS.length, 24);
  const ids = new Set();
  const slugs = new Set();
  const numbers = new Set();

  for (const oil of OILS) {
    assert.ok(!ids.has(oil.id), `Duplicate id: ${oil.id}`);
    assert.ok(!slugs.has(oil.slug), `Duplicate slug: ${oil.slug}`);
    assert.ok(!numbers.has(oil.number), `Duplicate number: ${oil.number}`);
    ids.add(oil.id);
    slugs.add(oil.slug);
    numbers.add(oil.number);

    assert.equal('rating' in oil, false, `Fake rating present on ${oil.id}`);
    assert.equal('reviewCount' in oil, false, `Fake reviewCount present on ${oil.id}`);
    assert.deepEqual(oil.certifications, [], `Unverified certification present on ${oil.id}`);
    assert.ok(oil.formulationType, `Missing formulationType on ${oil.id}`);
    assert.ok(oil.plantPart, `Missing plantPart on ${oil.id}`);

    for (const lang of LANGS) {
      assert.ok(oil.name[lang]?.trim(), `Missing name.${lang} on ${oil.id}`);
      assert.ok(oil.subtitle[lang]?.trim(), `Missing subtitle.${lang} on ${oil.id}`);
      assert.ok(oil.description[lang]?.trim(), `Missing description.${lang} on ${oil.id}`);
      assert.ok(oil.ritual[lang]?.trim(), `Missing ritual.${lang} on ${oil.id}`);
      assert.ok(oil.safetyNote[lang]?.trim(), `Missing safetyNote.${lang} on ${oil.id}`);
      assert.ok(Array.isArray(oil.benefits[lang]) && oil.benefits[lang].length > 0, `Missing benefits.${lang} on ${oil.id}`);
    }
  }
});

test('full 39-item catalog passes localization, pricing, compliance, set value, and cross-sell checks', () => {
  assert.equal(CATALOG.length, 39);
  assert.equal(CATALOG.some((p) => p.id === 'hammam-towel-fouta'), false, 'hammam-towel-fouta must be removed');
  const ids = new Set();
  const slugs = new Set();
  const numbers = new Set();

  for (const item of CATALOG) {
    assert.ok(!ids.has(item.id), `Duplicate catalog id: ${item.id}`);
    assert.ok(!slugs.has(item.slug), `Duplicate catalog slug: ${item.slug}`);
    assert.ok(!numbers.has(item.number), `Duplicate catalog number: ${item.number}`);
    ids.add(item.id);
    slugs.add(item.slug);
    numbers.add(item.number);

    assert.ok(item.variants.length > 0, `No variants on ${item.id}`);
    for (const variant of item.variants) {
      assert.ok(Number.isFinite(variant.priceEur) && variant.priceEur > 0, `Invalid price on ${item.id} ${variant.size}`);
    }

    assert.equal('rating' in item, false, `Fake rating on ${item.id}`);
    assert.equal('reviewCount' in item, false, `Fake reviewCount on ${item.id}`);
    assert.equal(item.verifiedPhoto, true, `Expected verifiedPhoto: true for finalized SKU ${item.id}`);

    // Every product has at least one useArea OR is a culinary/essential oil, accessory, or set
    const isExemptOil = isOilProduct(item) && (item.category === 'culinary' || item.category === 'essential');
    assert.ok(
      (item.useAreas && item.useAreas.length > 0) ||
        isExemptOil ||
        item.collection === 'accessories' ||
        item.collection === 'sets',
      `Product ${item.id} missing useArea`
    );

    for (const lang of LANGS) {
      assert.ok(item.name[lang]?.trim(), `Missing name.${lang} on ${item.id}`);
      assert.ok(item.subtitle[lang]?.trim(), `Missing subtitle.${lang} on ${item.id}`);
      assert.ok(item.description[lang]?.trim(), `Missing description.${lang} on ${item.id}`);
      assert.ok(item.ritual[lang]?.trim(), `Missing ritual.${lang} on ${item.id}`);
      assert.ok(item.safetyNote[lang]?.trim(), `Missing safetyNote.${lang} on ${item.id}`);
      assert.ok(Array.isArray(item.benefits[lang]) && item.benefits[lang].length > 0, `Missing benefits.${lang} on ${item.id}`);
    }

    if (isSetProduct(item)) {
      const value = getSetValueEur(item);
      const price = getStartingPriceEur(item);
      const displaySavings = getDisplaySetSavingsEur(item);
      if (item.id === 'hammam-ritual-box') {
        assert.equal(value, 56, 'Hammam Ritual Box uses cosmetic-argan 30 ml (€16) => value €56');
        assert.equal(displaySavings, 0, 'No savings badge shown when box price exceeds component value');
      } else {
        assert.ok(price < value, `Set ${item.id} price €${price} must be below component value €${value}`);
        assert.equal(Number.isInteger(displaySavings), true, `Display savings must be whole euro on ${item.id}`);
      }
      if (item.id === 'oil-discovery-set') {
        assert.equal(displaySavings, 5, 'Oil Discovery Set €4.93 saving rounds to whole €5');
      }
    }

    const crossSell = getCrossSellProducts(item, 3);
    assert.ok(crossSell.length <= 3, `Cross-sell exceeded 3 on ${item.id}`);
    const csIds = new Set(crossSell.map((c) => c.id));
    assert.equal(csIds.size, crossSell.length, `Duplicate cross-sell item on ${item.id}`);
    assert.ok(!csIds.has(item.id), `Self-reference in cross-sell on ${item.id}`);
  }

  // Specific compliance assertions
  const rhassoul = CATALOG.find((p) => p.id === 'rhassoul-clay');
  assert.ok(rhassoul.region.includes('Middle Atlas') && !rhassoul.region.includes('High Atlas'));
  assert.equal(rhassoul.notForConsumption, true);

  const rosebuds = CATALOG.find((p) => p.id === 'dried-damask-rosebuds');
  assert.equal(rosebuds.notForConsumption, true);

  const roseWater = CATALOG.find((p) => p.id === 'damask-rose-water');
  assert.equal(roseWater.pdoVerified, false);
  assert.ok(roseWater.region.includes('Kelâat M’Gouna'), 'Standardized Kelâat M’Gouna spelling required');

  const aloeGel = CATALOG.find((p) => p.id === 'aloe-vera-inner-gel');
  const aloeMist = CATALOG.find((p) => p.id === 'aloe-vera-soothing-mist');
  assert.ok(aloeGel && aloeMist, 'Expected both True Aloe Vera products in catalog');
  assert.equal(aloeGel.notForConsumption, true);
  assert.equal(aloeMist.notForConsumption, true);
  assert.ok(aloeGel.inci?.includes('Aloe barbadensis'));
  assert.ok(aloeMist.inci?.includes('Aloe barbadensis'));

  // Strict sequential product numbering 01..39 with zero gaps
  const expectedNumbers = Array.from({ length: CATALOG.length }, (_, i) => String(i + 1).padStart(2, '0'));
  assert.deepEqual(
    CATALOG.map((p) => p.number),
    expectedNumbers,
    'Catalog product numbers must be strictly sequential 01..39 with no missing numbers'
  );

  // FAQ heading has no trailing period
  assert.equal(TRANSLATIONS.en.faq.heading.endsWith('.'), false, 'FAQ heading must not end with a trailing period');

  // Empty collections are automatically hidden
  assert.deepEqual(getActiveCollections([]), []);
  assert.equal(getActiveCollections(CATALOG).length, 5);
});

test('flagged audit product corrections are enforced', () => {
  const rose = OILS.find((o) => o.id === 'damask-rose-elixir');
  assert.equal(rose.formulationType, 'macerate');
  assert.equal(rose.verifiedPhoto, true);
  assert.ok(!rose.fr?.includes?.('Cueillis') && !rose.description.fr.includes('apaise immédiatement'));

  const rosemary = OILS.find((o) => o.id === 'rosemary-essential');
  assert.equal(rosemary.formulationType, 'essential');
  assert.ok(!rosemary.description.zh.includes('生发'));
  assert.ok(!rosemary.subtitle.ar.includes('سينول نقي'));

  const eucalyptus = OILS.find((o) => o.id === 'eucalyptus-globulus');
  assert.ok(!eucalyptus.benefits.de.some((b) => b.includes('Befreit spürbar die Atemwege')));

  const laurel = OILS.find((o) => o.id === 'laurel-berry-leaf');
  assert.equal(laurel.extractionKey, 'pending_review');
  assert.ok(laurel.variants.every((v) => v.inStock === false));
});

test('Schema.org JSON-LD covers all 39 SKUs, per-collection ItemLists, and never leaks unverified images, fouta, or ratings', () => {
  const graph = buildAtlasBotanyJsonLd('en', 'https://atlasbotany.com');
  const serialized = JSON.stringify(graph);
  assert.equal(serialized.includes('hammam-towel-fouta'), false, 'fouta must not appear in JSON-LD');
  const catalogList = graph['@graph'].find((n) => n['@id']?.endsWith('#catalog-itemlist'));
  assert.equal(catalogList.itemListElement.length, 39);

  const collectionLists = graph['@graph'].filter(
    (n) => n['@type'] === 'ItemList' && n['@id']?.includes('#collection-')
  );
  assert.equal(collectionLists.length, 5);

  const faqNode = graph['@graph'].find((n) => n['@type'] === 'FAQPage');
  assert.equal(faqNode.mainEntity.length, TRANSLATIONS.en.faq.items.length + CATALOG_TRANSLATIONS.en.extraFaq.length);

  const orgNode = graph['@graph'].find((n) => n['@type'] === 'Organization');
  assert.ok(orgNode?.logo?.url?.endsWith('/favicon.svg'), 'Expected Organization.logo pointing to /favicon.svg');

  const articleNode = graph['@graph'].find((n) => n['@type'] === 'Article');
  assert.ok(articleNode, 'Expected Article schema node for the Moroccan Botanical Comparison Guide');

  const howToNode = graph['@graph'].find((n) => n['@type'] === 'HowTo');
  assert.ok(howToNode, 'Expected HowTo schema node for the Moroccan Hammam Ritual');
  assert.equal(howToNode.step.length, 4);

  const webPageNode = graph['@graph'].find((n) => n['@type'] === 'WebPage');
  assert.ok(webPageNode?.dateModified, 'Expected WebPage.dateModified in Schema.org JSON-LD');

  for (const item of CATALOG) {
    const product = buildProductSchema(item, 'en', 'https://atlasbotany.com');
    assert.equal(product.aggregateRating, undefined, `aggregateRating leaked on ${item.id}`);
    if (item.verifiedPhoto) {
      assert.match(String(product.image), /\/images\/[a-z0-9-]+-1200\.webp$/, `Expected verified Product.image for ${item.id}`);
    } else {
      assert.equal(product.image, undefined, `Unverified Product.image emitted for ${item.id}`);
    }
  }
});

test('exact €120 free-shipping threshold, server-side catalog pricing, and legacy cart migration', () => {
  assert.equal(calculateShippingEur(0), 0);
  assert.equal(calculateShippingEur(119.99), 9.5);
  assert.equal(calculateShippingEur(120), 0);
  assert.equal(calculateShippingEur(120.01), 0);

  // Tampered client price is completely ignored (legacy oilId format supported)
  const priced = priceOrderItems(
    [{ oilId: 'cosmetic-argan', size: '50 ml', quantity: 2, priceEur: 0.01 }],
    CATALOG
  );
  assert.equal(priced.valid, true);
  assert.equal(priced.subtotalEur, 56);
  assert.equal(priced.shippingEur, 9.5);
  assert.equal(priced.totalEur, 65.5);

  // Set pricing works server-side
  const setPriced = priceOrderItems(
    [{ productId: 'hammam-ritual-box', size: 'Complete Box', quantity: 1, priceEur: 1 }],
    CATALOG
  );
  assert.equal(setPriced.valid, true);
  assert.equal(setPriced.subtotalEur, 69);

  // Unknown product ID & unknown size rejected
  assert.equal(priceOrderItems([{ productId: 'not-a-real-sku', size: '50 ml', quantity: 1 }], CATALOG).valid, false);
  assert.equal(priceOrderItems([{ productId: 'damask-rose-water', size: '999 ml', quantity: 1 }], CATALOG).valid, false);

  // Out-of-stock Laurel SKU is rejected server-side
  assert.equal(priceOrderItems([{ oilId: 'laurel-berry-leaf', size: '50 ml', quantity: 1 }], CATALOG).valid, false);

  // Legacy oilId localStorage carts migrate cleanly
  const migrated = migrateCartItems([
    { oilId: 'cosmetic-argan', size: '50 ml', quantity: 2, priceEur: 28 },
    { productId: 'nonexistent', size: '10 ml', quantity: 1, priceEur: 5 },
  ]);
  assert.equal(migrated.length, 1);
  assert.equal(migrated[0].productId, 'cosmetic-argan');
  assert.equal(migrated[0].quantity, 2);
});

test('localized SSR head injection renders Arabic RTL, hreflang, GEO crawler HTML, and PREVIEW_NOINDEX override', () => {
  const html = fs.readFileSync('index.html', 'utf-8');
  const prevNoindex = process.env.PREVIEW_NOINDEX;
  try {
    delete process.env.PREVIEW_NOINDEX;
    const rendered = injectLocalizedHeadAndJsonLd(html, {
      query: { lang: 'ar' },
      headers: {},
      protocol: 'https',
      get: () => 'atlasbotany.com',
    });
    assert.match(rendered, /<html lang="ar" dir="rtl">/);
    assert.match(rendered, /<link rel="icon" type="image\/svg\+xml" href="\/favicon\.svg" \/>/);
    assert.match(rendered, /<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" \/>/);
    assert.match(rendered, /hreflang="ar"/);
    assert.match(rendered, /hreflang="x-default"/);
    assert.match(rendered, /<header>/);
    assert.match(rendered, /data-ssr-crawler-view="true"/);
    assert.match(rendered, /<article>/);
    assert.match(rendered, /<footer>/);
    assert.equal((rendered.match(/<h1[\s>]/gi) || []).length, 1, 'SSR crawler HTML must have exactly one <h1>');
    assert.equal(/<h4[\s>]/i.test(rendered), false, 'SSR crawler HTML must enforce strict H1-H3 hierarchy');
    assert.match(rendered, /id="botanical-guide"/);
    assert.match(rendered, /<table/);
    assert.match(rendered, /datetime="\d{4}-\d{2}-\d{2}"/);

    // Verify metadata length caps across all 6 languages & dynamic product routes
    assert.equal(fs.existsSync('public/favicon.svg'), true, 'Expected custom /public/favicon.svg');
    for (const lang of LANGS) {
      assert.ok(TRANSLATIONS[lang].seoTitle.length <= 60, `seoTitle too long for ${lang}`);
      assert.ok(TRANSLATIONS[lang].seoDescription.length <= 155, `seoDescription too long for ${lang}`);
    }
    const longProduct = CATALOG.find((p) => p.id === 'aloe-vera-soothing-mist');
    const prodRendered = injectLocalizedHeadAndJsonLd(
      html,
      { query: { lang: 'en' }, headers: {}, protocol: 'https', get: () => 'atlasbotany.com' },
      { product: longProduct }
    );
    const titleMatch = prodRendered.match(/<title>([^<]+)<\/title>/i);
    const descMatch = prodRendered.match(/<meta name="description" content="([^"]+)"/i);
    assert.ok(titleMatch && titleMatch[1].replace(/&amp;/g, '&').length <= 60, `Product SSR <title> exceeded 60 chars: ${titleMatch?.[1]}`);
    assert.ok(descMatch && descMatch[1].replace(/&amp;/g, '&').length <= 155, `Product SSR description exceeded 155 chars: ${descMatch?.[1]}`);
    assert.match(prodRendered, /<meta property="og:type" content="product" \/>/);

    // Verify src/App.tsx has zero <h4> tags (strict H1-H3 hierarchy)
    const appSource = fs.readFileSync('src/App.tsx', 'utf-8');
    assert.equal(/<h4[\s>]/i.test(appSource), false, 'src/App.tsx must strictly use H1-H3 headings');

    process.env.PREVIEW_NOINDEX = 'true';
    const noindexRendered = injectLocalizedHeadAndJsonLd(html, {
      query: { lang: 'en' },
      headers: {},
      protocol: 'https',
      get: () => 'atlasbotany.com',
    });
    assert.match(noindexRendered, /<meta name="robots" content="noindex, nofollow" \/>/);
  } finally {
    if (prevNoindex === undefined) delete process.env.PREVIEW_NOINDEX;
    else process.env.PREVIEW_NOINDEX = prevNoindex;
  }
});

test('HTTP routes enforce honest 503 inquiry responses, wholesale SKU checks, and real JSON 404s', async () => {
  const prevOrderHook = process.env.ORDER_INQUIRY_WEBHOOK_URL;
  const prevWsHook = process.env.WHOLESALE_INQUIRY_WEBHOOK_URL;
  delete process.env.ORDER_INQUIRY_WEBHOOK_URL;
  delete process.env.WHOLESALE_INQUIRY_WEBHOOK_URL;

  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;

  try {
    const catRes = await fetch(`${base}/api/catalog.json?lang=en`);
    assert.equal(catRes.status, 200);
    const cat = await catRes.json();
    assert.equal(cat.status, 'preview');
    assert.equal(cat.count, 24);
    assert.equal(cat.productsCount, 39);
    assert.equal(JSON.stringify(cat).includes('hammam-towel-fouta'), false, 'fouta must not appear in /api/catalog.json');
    assert.equal(cat.oils[0].rating, undefined);

    // Non-oil SKU product JSON-LD route resolves cleanly across all 39 SKUs (including True Aloe)
    const roseWaterRes = await fetch(`${base}/api/products/damask-rose-water.json?lang=en`);
    assert.equal(roseWaterRes.status, 200);
    const roseWaterJson = await roseWaterRes.json();
    assert.equal(roseWaterJson['@type'], 'Product');
    assert.match(roseWaterJson.url, /\/product\/damask-rose-water/);

    const aloeRes = await fetch(`${base}/api/products/aloe-vera-inner-gel.json?lang=en`);
    assert.equal(aloeRes.status, 200);
    const aloeJson = await aloeRes.json();
    assert.equal(aloeJson['@type'], 'Product');
    assert.match(aloeJson.url, /\/product\/aloe-vera-inner-gel/);

    // GEO summary endpoint returns all 39 SKUs and 4 Hammam ritual steps
    const geoRes = await fetch(`${base}/api/geo?lang=en`);
    assert.equal(geoRes.status, 200);
    const geoJson = await geoRes.json();
    assert.equal(geoJson.catalogStats.totalProducts, 39);
    assert.equal(geoJson.productsIndex.length, 39);
    assert.equal(geoJson.hammamRitualSteps.length, 4);

    // Dynamic XML sitemap lists clean crawlable product & discovery URLs
    const sitemapRes = await fetch(`${base}/sitemap.xml`);
    assert.equal(sitemapRes.status, 200);
    assert.match(sitemapRes.headers.get('cache-control') || '', /public/);
    const sitemapXml = await sitemapRes.text();
    assert.match(sitemapXml, /<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/);
    assert.match(sitemapXml, /\/product\/damask-rose-water/);
    assert.match(sitemapXml, /\/product\/aloe-vera-inner-gel/);
    assert.match(sitemapXml, /\/shop\/hammam/);
    assert.match(sitemapXml, /\/llms\.txt/);

    // Dynamic robots.txt and llms.txt rewrite domain to active host with public cache header
    const robotsRes = await fetch(`${base}/robots.txt`);
    assert.equal(robotsRes.status, 200);
    assert.match(robotsRes.headers.get('cache-control') || '', /public/);
    const robotsTxt = await robotsRes.text();
    assert.match(robotsTxt, new RegExp(`Sitemap: ${base.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}/sitemap\\.xml`));

    const llmsRes = await fetch(`${base}/llms.txt`);
    assert.equal(llmsRes.status, 200);
    assert.match(llmsRes.headers.get('cache-control') || '', /public/);
    const llmsTxt = await llmsRes.text();
    assert.equal(llmsTxt.includes('atlasbotany.com/'), false, 'llms.txt should dynamically reflect active origin');
    assert.ok(llmsTxt.includes('Kelâat M’Gouna'), 'llms.txt should use standardized Kelâat M’Gouna spelling');

    // Newsletter & restock alert endpoints validate email & product cleanly
    const badNewsRes = await fetch(`${base}/api/newsletter`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'not-an-email' }),
    });
    assert.equal(badNewsRes.status, 400);

    const okNewsRes = await fetch(`${base}/api/newsletter`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'reader@example.com', lang: 'en' }),
    });
    assert.equal(okNewsRes.status, 200);

    const restockRes = await fetch(`${base}/api/restock-notify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'buyer@example.com', productId: 'laurel-berry-leaf', size: '50 ml', lang: 'en' }),
    });
    assert.equal(restockRes.status, 200);

    const notFoundRes = await fetch(`${base}/api/does-not-exist`);
    assert.equal(notFoundRes.status, 404);
    assert.match(notFoundRes.headers.get('content-type') || '', /application\/json/);

    const orderRes = await fetch(`${base}/api/order-inquiry`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer: { fullName: 'Test Buyer', email: 'buyer@example.com', city: 'Paris', country: 'France' },
        items: [{ oilId: 'cosmetic-argan', size: '50 ml', quantity: 1 }],
      }),
    });
    assert.equal(orderRes.status, 503);
    const orderBody = await orderRes.json();
    assert.equal(orderBody.code, 'INQUIRY_BACKEND_UNCONFIGURED');

    // Non-wholesale accessory rejected by wholesale endpoint
    const badWsRes = await fetch(`${base}/api/wholesale-inquiry`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        company: 'Test Co',
        email: 'trade@example.com',
        country: 'Germany',
        productIds: ['atlas-cedar-wood-comb'],
        volume: '5L – 25L',
      }),
    });
    assert.equal(badWsRes.status, 400);

    // Valid wholesale-eligible SKU returns honest 503 when webhook unconfigured
    const wsRes = await fetch(`${base}/api/wholesale-inquiry`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        company: 'Test Co',
        email: 'trade@example.com',
        country: 'Germany',
        productIds: ['damask-rose-water', 'rhassoul-clay'],
        volume: '5L – 25L',
      }),
    });
    assert.equal(wsRes.status, 503);
    const wsBody = await wsRes.json();
    assert.equal(wsBody.code, 'WHOLESALE_BACKEND_UNCONFIGURED');

    const laurelOrderRes = await fetch(`${base}/api/order-inquiry`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        customer: { fullName: 'Test Buyer', email: 'buyer@example.com', city: 'Paris', country: 'France' },
        items: [{ oilId: 'laurel-berry-leaf', size: '50 ml', quantity: 1 }],
      }),
    });
    assert.equal(laurelOrderRes.status, 400);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    if (prevOrderHook !== undefined) process.env.ORDER_INQUIRY_WEBHOOK_URL = prevOrderHook;
    if (prevWsHook !== undefined) process.env.WHOLESALE_INQUIRY_WEBHOOK_URL = prevWsHook;
  }
});
