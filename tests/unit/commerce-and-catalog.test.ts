import { describe, expect, it } from 'vitest';
import { CATALOG, getActiveCollections, getStartingPriceEur } from '../../src/data/catalog';
import { formatPrice, LANGUAGES, TRANSLATIONS } from '../../src/data/translations';
import { CATALOG_TRANSLATIONS } from '../../src/data/translationsCatalog';
import {
  calculateShippingEur,
  FLAT_SHIPPING_FEE_EUR,
  FREE_SHIPPING_THRESHOLD_EUR,
  priceOrderItems,
} from '../../src/utils/commerce';

describe('AtlasBotany catalog & commerce unit suite', () => {
  it('contains 39 sequential SKUs with valid EUR pricing and no removed fouta SKU', () => {
    expect(CATALOG).toHaveLength(39);
    const numbers = CATALOG.map((p) => Number(p.number));
    expect(numbers).toEqual(Array.from({ length: 39 }, (_, i) => i + 1));
    expect(CATALOG.find((p) => p.id === 'hammam-towel-fouta')).toBeUndefined();
    for (const product of CATALOG) {
      expect(getStartingPriceEur(product)).toBeGreaterThan(0);
    }
  });

  it('enforces exact €120 free-shipping threshold and flat €9.50 fee below threshold', () => {
    expect(calculateShippingEur(0)).toBe(0);
    expect(calculateShippingEur(FREE_SHIPPING_THRESHOLD_EUR - 0.01)).toBe(FLAT_SHIPPING_FEE_EUR);
    expect(calculateShippingEur(FREE_SHIPPING_THRESHOLD_EUR)).toBe(0);
  });

  it('prices valid in-stock orders accurately and rejects out-of-stock SKUs', () => {
    const discovery = CATALOG.find((p) => p.id === 'oil-discovery-set')!;
    const ok = priceOrderItems(
      [{ productId: discovery.id, size: discovery.variants[0].size, quantity: 2 }],
      CATALOG
    );
    expect(ok.valid).toBe(true);
    expect(ok.subtotalEur).toBe(discovery.variants[0].priceEur * 2);
    expect(ok.shippingEur).toBe(FLAT_SHIPPING_FEE_EUR);
    expect(ok.totalEur).toBe(ok.subtotalEur + ok.shippingEur);

    const outOfStock = CATALOG.find((p) => p.id === 'laurel-berry-leaf')!;
    const rejected = priceOrderItems(
      [{ productId: outOfStock.id, size: outOfStock.variants[0].size, quantity: 1 }],
      CATALOG
    );
    expect(rejected.valid).toBe(false);
  });

  it('supports all 6 languages including Arabic RTL and formats EUR/USD/MAD prices', () => {
    const codes = LANGUAGES.map((l) => l.code);
    expect(codes).toEqual(['en', 'fr', 'de', 'es', 'zh', 'ar']);
    for (const code of codes) {
      expect(TRANSLATIONS[code].nav.bag.length).toBeGreaterThan(0);
      expect(CATALOG_TRANSLATIONS[code].collections.oils.length).toBeGreaterThan(0);
    }
    expect(getActiveCollections().length).toBe(5);
    expect(formatPrice(39, 'EUR', 'en')).toContain('39');
    expect(formatPrice(39, 'USD', 'en')).toContain('~');
    expect(formatPrice(39, 'MAD', 'ar')).toContain('~');
  });
});
