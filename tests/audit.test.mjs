import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import { OILS } from '../src/data/oils.ts';
import { TRANSLATIONS } from '../src/data/translations.ts';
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

test('all 6 translation packs have identical key sets', () => {
  const baseKeys = collectLeafKeys(TRANSLATIONS.en);
  for (const lang of LANGS) {
    assert.deepEqual(
      collectLeafKeys(TRANSLATIONS[lang]),
      baseKeys,
      `Translation pack "${lang}" keys diverge from "en"`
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

test('flagged audit product corrections are enforced', () => {
  const rose = OILS.find((o) => o.id === 'damask-rose-elixir');
  assert.equal(rose.formulationType, 'macerate');
  assert.equal(rose.verifiedPhoto, false);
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

test('Schema.org JSON-LD never emits mismatched Product.image URLs or fake aggregateRating', () => {
  const graph = buildAtlasBotanyJsonLd('en', 'https://atlasbotany.com');
  const itemList = graph['@graph'].find((n) => n['@type'] === 'ItemList');
  assert.equal(itemList.itemListElement.length, 24);

  for (const oil of OILS) {
    const product = buildProductSchema(oil, 'en', 'https://atlasbotany.com');
    assert.equal(product.aggregateRating, undefined, `aggregateRating leaked on ${oil.id}`);
    if (!oil.verifiedPhoto) {
      assert.equal(product.image, undefined, `Unverified Product.image emitted for ${oil.id}`);
    }
  }
});

test('exact €120 free-shipping threshold and server-side pricing validation', () => {
  assert.equal(calculateShippingEur(0), 0);
  assert.equal(calculateShippingEur(119.99), 9.5);
  assert.equal(calculateShippingEur(120), 0);
  assert.equal(calculateShippingEur(120.01), 0);

  // Tampered client price is completely ignored
  const priced = priceOrderItems(
    [{ oilId: 'cosmetic-argan', size: '50 ml', quantity: 2, priceEur: 0.01 }],
    OILS
  );
  assert.equal(priced.valid, true);
  assert.equal(priced.subtotalEur, 56);
  assert.equal(priced.shippingEur, 9.5);
  assert.equal(priced.totalEur, 65.5);

  // Out-of-stock Laurel SKU is rejected server-side
  const laurelCheck = priceOrderItems([{ oilId: 'laurel-berry-leaf', size: '50 ml', quantity: 1 }], OILS);
  assert.equal(laurelCheck.valid, false);
});

test('localized SSR head injection renders Arabic RTL, hreflang, and PREVIEW_NOINDEX', () => {
  const html = fs.readFileSync('index.html', 'utf-8');
  const rendered = injectLocalizedHeadAndJsonLd(html, {
    query: { lang: 'ar' },
    headers: {},
    protocol: 'https',
    get: () => 'atlasbotany.com',
  });
  assert.match(rendered, /<html lang="ar" dir="rtl">/);
  assert.match(rendered, /<meta name="robots" content="noindex, nofollow" \/>/);
  assert.match(rendered, /hreflang="ar"/);
  assert.match(rendered, /hreflang="x-default"/);
});

test('HTTP routes enforce honest 503 inquiry responses and real JSON 404s', async () => {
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

    const wsRes = await fetch(`${base}/api/wholesale-inquiry`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        company: 'Test Co',
        email: 'trade@example.com',
        country: 'Germany',
        oil: 'Cosmetic Argan Oil',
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
