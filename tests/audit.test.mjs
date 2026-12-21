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
import {
  ALL_LANGUAGES,
  buildAtlasBotanyJsonLd,
  buildProductPath,
  buildProductSchema,
  serializeJsonLdSafe,
} from '../src/utils/seoSchema.ts';
import { calculateShippingEur, priceOrderItems } from '../src/utils/commerce.ts';
import { MemoryRateLimitStore } from '../src/utils/serverStores.ts';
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

test('full 37-item catalog passes localization, pricing, compliance, set value, and cross-sell checks', () => {
  assert.equal(CATALOG.length, 37);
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
    assert.equal(item.verifiedPhoto, false, `Expected verifiedPhoto: false until real shoot for ${item.id}`);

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
        assert.equal(price, 52, 'Hammam Ritual Box price updated to €52');
        assert.equal(displaySavings, 4, 'Hammam Ritual Box saves €4 vs €56 component value');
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

  // Empty collections are automatically hidden
  assert.deepEqual(getActiveCollections([]), []);
  assert.equal(getActiveCollections(CATALOG).length, 5);
});

test('flagged audit product corrections are enforced', () => {
  const rose = OILS.find((o) => o.id === 'damask-rose-elixir');
  assert.equal(rose.formulationType, 'macerate');
  assert.equal(rose.verifiedPhoto, false);
  assert.ok(!rose.description.fr.includes('Cueillis') && !rose.description.fr.includes('apaise immédiatement'));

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

test('Schema.org JSON-LD covers all 37 SKUs, per-collection ItemLists, and never leaks unverified images, fouta, or ratings', () => {
  const graph = buildAtlasBotanyJsonLd('en', 'https://atlasbotany.com');
  const serialized = JSON.stringify(graph);
  assert.equal(serialized.includes('hammam-towel-fouta'), false, 'fouta must not appear in JSON-LD');
  const catalogList = graph['@graph'].find((n) => n['@id']?.endsWith('#catalog-itemlist'));
  assert.equal(catalogList.itemListElement.length, 37);

  const collectionLists = graph['@graph'].filter(
    (n) => n['@type'] === 'ItemList' && n['@id']?.includes('#collection-')
  );
  assert.equal(collectionLists.length, 5);

  const faqNode = graph['@graph'].find((n) => n['@type'] === 'FAQPage');
  assert.equal(faqNode.mainEntity.length, TRANSLATIONS.en.faq.items.length + CATALOG_TRANSLATIONS.en.extraFaq.length);

  for (const item of CATALOG) {
    const product = buildProductSchema(item, 'en', 'https://atlasbotany.com');
    assert.equal(product.aggregateRating, undefined, `aggregateRating leaked on ${item.id}`);
    assert.ok(product.url.includes(`/en/product/${item.slug}`), `Product URL must be crawlable on ${item.id}`);
    assert.ok(product.offers, `Missing offers on ${item.id}`);
    const firstOffer =
      product.offers['@type'] === 'AggregateOffer' ? product.offers.offers[0] : product.offers;
    assert.ok(firstOffer.shippingDetails, `Missing shippingDetails on ${item.id}`);
    assert.ok(firstOffer.hasMerchantReturnPolicy, `Missing hasMerchantReturnPolicy on ${item.id}`);
    if (!item.verifiedPhoto) {
      assert.equal(product.image, undefined, `Unverified Product.image emitted for ${item.id}`);
    }
  }

  const org = graph['@graph'].find((n) => n['@type'] === 'Organization');
  assert.ok(org?.logo, 'Organization.logo must be defined');

  // serializeJsonLdSafe escapes "</script>" to prevent script breakout
  const escaped = serializeJsonLdSafe({ evil: '</script><script>alert(1)</script>' });
  assert.equal(escaped.includes('</script>'), false);
  assert.ok(escaped.includes('\\u003c/script>'));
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
  assert.equal(setPriced.subtotalEur, 52);

  // Unknown product ID & unknown size rejected
  assert.equal(priceOrderItems([{ productId: 'not-a-real-sku', size: '50 ml', quantity: 1 }], CATALOG).valid, false);
  assert.equal(priceOrderItems([{ productId: 'damask-rose-water', size: '999 ml', quantity: 1 }], CATALOG).valid, false);

  // Float quantities and merged duplicates exceeding 50 units are rejected
  assert.equal(priceOrderItems([{ productId: 'cosmetic-argan', size: '50 ml', quantity: 1.5 }], CATALOG).valid, false);
  assert.equal(
    priceOrderItems(
      [
        { productId: 'cosmetic-argan', size: '50 ml', quantity: 30 },
        { productId: 'cosmetic-argan', size: '50 ml', quantity: 25 },
      ],
      CATALOG
    ).valid,
    false
  );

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

test('localized SSR head injection renders Arabic RTL, crawlable hreflang, $-token safety, and PREVIEW_NOINDEX', () => {
  const prevNoIndex = process.env.PREVIEW_NOINDEX;
  const prevAppUrl = process.env.APP_URL;
  process.env.PREVIEW_NOINDEX = 'true';
  delete process.env.APP_URL;
  try {
    const html = fs.readFileSync('index.html', 'utf-8');
    const rendered = injectLocalizedHeadAndJsonLd(
      html,
      {
        query: {},
        headers: {},
        protocol: 'https',
        get: () => 'atlasbotany.com',
      },
      { lang: 'ar' }
    );
    assert.match(rendered, /<html lang="ar" dir="rtl">/);
    assert.match(rendered, /<meta name="robots" content="noindex, nofollow" \/>/);
    assert.match(rendered, /rel="canonical" href="https:\/\/atlasbotany\.com\/ar"/);
    assert.match(rendered, /hreflang="ar" href="https:\/\/atlasbotany\.com\/ar"/);
    assert.match(rendered, /hreflang="x-default" href="https:\/\/atlasbotany\.com\/en"/);
    assert.match(rendered, /<h1\b/);

    // Verify "$&" / "$1" tokens in product text are never expanded by String.replace
    const dollarProduct = {
      ...CATALOG[0],
      name: { ...CATALOG[0].name, en: 'Oil $& $1 Test' },
      description: { ...CATALOG[0].description, en: 'Pure $& botanical $1 description.' },
    };
    const dollarRendered = injectLocalizedHeadAndJsonLd(
      html,
      { query: {}, headers: {}, protocol: 'https', get: () => 'atlasbotany.com' },
      { lang: 'en', product: dollarProduct }
    );
    assert.ok(dollarRendered.includes('Oil $&amp; $1 Test'));
    assert.ok(dollarRendered.includes('Pure $&amp; botanical $1 description.'));
    assert.ok(dollarRendered.includes('€16.00') || dollarRendered.includes('€28.00') || dollarRendered.includes('€'));
  } finally {
    if (prevNoIndex === undefined) delete process.env.PREVIEW_NOINDEX;
    else process.env.PREVIEW_NOINDEX = prevNoIndex;
    if (prevAppUrl === undefined) delete process.env.APP_URL;
    else process.env.APP_URL = prevAppUrl;
  }
});

test('public/sitemap.xml covers all 37 products x 6 languages with reciprocal xhtml:link alternates', () => {
  const xml = fs.readFileSync('public/sitemap.xml', 'utf-8');
  assert.ok(xml.includes('xmlns:xhtml="http://www.w3.org/1999/xhtml"'));
  for (const item of CATALOG) {
    for (const lang of ALL_LANGUAGES) {
      const path = buildProductPath(lang, item.slug);
      assert.ok(xml.includes(`${path}</loc>`), `Missing sitemap <loc> for ${path}`);
      assert.ok(
        xml.includes(`hreflang="${lang}"`),
        `Missing hreflang="${lang}" in sitemap`
      );
    }
  }
  assert.ok(xml.includes('hreflang="x-default"'));
});

test('PREVIEW_NOINDEX=false consistency guard matches public/robots.txt', () => {
  const robots = fs.readFileSync('public/robots.txt', 'utf-8');
  if (process.env.PREVIEW_NOINDEX === 'false') {
    assert.equal(
      /^Disallow:\s*\/\s*$/m.test(robots),
      false,
      'public/robots.txt must not block all crawlers when PREVIEW_NOINDEX=false'
    );
  } else {
    assert.match(robots, /Disallow:\s*\//);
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
    assert.equal(cat.productsCount, 37);
    assert.equal(JSON.stringify(cat).includes('hammam-towel-fouta'), false, 'fouta must not appear in /api/catalog.json');
    assert.equal(cat.oils[0].rating, undefined);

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

    // Newsletter waitlist returns honest 503 when webhook unconfigured
    const newsRes = await fetch(`${base}/api/newsletter-waitlist`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'buyer@example.com', lang: 'en', source: 'post_order' }),
    });
    assert.equal(newsRes.status, 503);
    const newsBody = await newsRes.json();
    assert.equal(newsBody.code, 'NEWSLETTER_BACKEND_UNCONFIGURED');

    // Malformed JSON returns 400 JSON error (not 500 HTML)
    const malformedRes = await fetch(`${base}/api/order-inquiry`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{invalid json',
    });
    assert.equal(malformedRes.status, 400);
    assert.match(malformedRes.headers.get('content-type') || '', /application\/json/);

    // Security headers + X-Request-Id present
    assert.equal(catRes.headers.get('x-content-type-options'), 'nosniff');
    assert.ok(catRes.headers.get('content-security-policy'), 'CSP header must be set');
    assert.ok(catRes.headers.get('x-request-id'), 'X-Request-Id header must be set');

    // Legacy ?lang=fr&oil=cosmetic-argan redirects 301 to /fr/product/cosmetic-argan-oil
    const redirectRes = await fetch(`${base}/?lang=fr&oil=cosmetic-argan`, { redirect: 'manual' });
    assert.equal(redirectRes.status, 301);
    assert.equal(redirectRes.headers.get('location'), '/fr/product/cosmetic-argan-oil');

    // Dynamic robots.txt follows PREVIEW_NOINDEX
    const prevNoIndex = process.env.PREVIEW_NOINDEX;
    const prevOwnerNotes = process.env.SHOW_OWNER_NOTES;
    try {
      process.env.PREVIEW_NOINDEX = 'true';
      const robotsPreview = await (await fetch(`${base}/robots.txt`)).text();
      assert.match(robotsPreview, /Disallow: \//);

      process.env.PREVIEW_NOINDEX = 'false';
      const robotsLive = await (await fetch(`${base}/robots.txt`)).text();
      assert.match(robotsLive, /Allow: \//);
      assert.match(robotsLive, /Sitemap:/);

      // Media generation routes are gated behind SHOW_OWNER_NOTES=true
      process.env.SHOW_OWNER_NOTES = 'false';
      for (const endpoint of ['/api/media/voice', '/api/media/music', '/api/media/video']) {
        const mediaRes = await fetch(`${base}${endpoint}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: 'test', prompt: 'test' }),
        });
        assert.equal(mediaRes.status, 403, `${endpoint} must return 403 when SHOW_OWNER_NOTES=false`);
      }
    } finally {
      if (prevNoIndex === undefined) delete process.env.PREVIEW_NOINDEX;
      else process.env.PREVIEW_NOINDEX = prevNoIndex;
      if (prevOwnerNotes === undefined) delete process.env.SHOW_OWNER_NOTES;
      else process.env.SHOW_OWNER_NOTES = prevOwnerNotes;
    }

    // Rate limiter returns 429 when bucket is exhausted
    const tinyStore = new MemoryRateLimitStore();
    for (let i = 0; i < 10; i++) {
      tinyStore.check('newsletter', '127.0.0.1', 10, 60_000);
    }
    const limitedApp = createApp({ rateLimitStore: tinyStore });
    const limitedServer = http.createServer(limitedApp);
    await new Promise((resolve) => limitedServer.listen(0, '127.0.0.1', resolve));
    const limitedPort = limitedServer.address().port;
    try {
      const rlRes = await fetch(`http://127.0.0.1:${limitedPort}/api/newsletter-waitlist`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'buyer@example.com' }),
      });
      assert.equal(rlRes.status, 429);
      assert.ok(rlRes.headers.get('retry-after'));
    } finally {
      await new Promise((resolve) => limitedServer.close(resolve));
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
    if (prevOrderHook !== undefined) process.env.ORDER_INQUIRY_WEBHOOK_URL = prevOrderHook;
    if (prevWsHook !== undefined) process.env.WHOLESALE_INQUIRY_WEBHOOK_URL = prevWsHook;
  }
});
