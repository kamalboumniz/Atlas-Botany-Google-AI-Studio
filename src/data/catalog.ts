import type {
  CatalogProduct,
  CollectionId,
  CollectionMeta,
  GeneralProduct,
  OilProduct,
  SetProduct,
  UseArea,
  CartItem,
} from '../types.ts';
import { OILS } from './oils.ts';
import { FLORAL_WATERS } from './floralWaters.ts';
import { HAMMAM_PRODUCTS } from './hammam.ts';
import { ACCESSORY_PRODUCTS } from './accessories.ts';
import { SET_PRODUCTS } from './sets.ts';
import { ALOE_PRODUCTS } from './aloeVera.ts';

function deriveOilUseAreas(oil: OilProduct): UseArea[] {
  if (oil.category === 'facial') return ['face'];
  if (oil.category === 'hair') return ['hair'];
  return [];
}

function enrichOil(oil: OilProduct): OilProduct {
  return {
    ...oil,
    kind: 'oil',
    collection: 'oils',
    useAreas: oil.useAreas ?? deriveOilUseAreas(oil),
    wholesaleAvailable: oil.wholesaleAvailable ?? true,
    weightGrams: oil.weightGrams ?? 160,
  };
}

export const ENRICHED_OILS: OilProduct[] = OILS.map(enrichOil);

export const CATALOG: CatalogProduct[] = [
  ...ENRICHED_OILS,
  ...FLORAL_WATERS,
  ...HAMMAM_PRODUCTS,
  ...ACCESSORY_PRODUCTS,
  ...SET_PRODUCTS,
  ...ALOE_PRODUCTS,
];

export const CATALOG_BY_ID: Record<string, CatalogProduct> = Object.fromEntries(
  CATALOG.map((item) => [item.id, item])
);

export const COLLECTIONS: CollectionMeta[] = [
  { id: 'oils', order: 1, accentColor: '#9C8038' },
  { id: 'floral_waters', order: 2, accentColor: '#B98791' },
  { id: 'hammam', order: 3, accentColor: '#7A6C5E' },
  { id: 'sets', order: 4, accentColor: '#6D7A58' },
  { id: 'accessories', order: 5, accentColor: '#9A6F47' },
];

export const USE_AREAS: { id: UseArea; order: number }[] = [
  { id: 'face', order: 1 },
  { id: 'hair', order: 2 },
  { id: 'body', order: 3 },
];

export function isOilProduct(product: CatalogProduct): product is OilProduct {
  return product.kind === 'oil' || 'inci' in product && 'category' in product;
}

export function isSetProduct(product: CatalogProduct): product is SetProduct {
  return product.kind === 'set' && 'components' in product;
}

export function isGeneralProduct(product: CatalogProduct): product is GeneralProduct {
  return !isOilProduct(product) && !isSetProduct(product);
}

/** Config-driven helper: automatically hides collections with zero products. */
export function getActiveCollections(products: CatalogProduct[] = CATALOG): CollectionMeta[] {
  const present = new Set<CollectionId>(
    products.map((p) => p.collection).filter((c): c is CollectionId => Boolean(c))
  );
  return COLLECTIONS.filter((c) => present.has(c.id)).sort((a, b) => a.order - b.order);
}

/** Config-driven helper: automatically hides use areas with zero products. */
export function getActiveUseAreas(products: CatalogProduct[] = CATALOG): UseArea[] {
  const present = new Set<UseArea>();
  for (const p of products) {
    for (const area of p.useAreas || []) present.add(area);
  }
  return USE_AREAS.filter((u) => present.has(u.id)).map((u) => u.id);
}

export function getStartingPriceEur(product: CatalogProduct): number {
  return Math.min(...product.variants.map((v) => v.priceEur));
}

export function roundEur(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

/**
 * Computes combined standalone value of a SetProduct strictly from catalog component prices.
 * Never hardcoded. Respects optional shareRatio for pro-rated discovery vials (e.g. 10 mL).
 */
export function getSetValueEur(setProduct: SetProduct, byId: Record<string, CatalogProduct> = CATALOG_BY_ID): number {
  let total = 0;
  for (const comp of setProduct.components) {
    const target = byId[comp.productId];
    if (!target) continue;
    const variant = target.variants.find((v) => v.size === comp.size);
    if (!variant) continue;
    const ratio = comp.shareRatio !== undefined ? comp.shareRatio : 1;
    total += variant.priceEur * comp.quantity * ratio;
  }
  return roundEur(total);
}

export function getSetSavingsEur(setProduct: SetProduct, byId: Record<string, CatalogProduct> = CATALOG_BY_ID): number {
  const value = getSetValueEur(setProduct, byId);
  const price = getStartingPriceEur(setProduct);
  return roundEur(Math.max(0, value - price));
}

/**
 * Whole-euro rounded savings for customer-facing badges and summaries.
 * Returns 0 when rounded saving is below €3 so negligible/negative badges are hidden.
 */
export function getDisplaySetSavingsEur(
  setProduct: SetProduct,
  byId: Record<string, CatalogProduct> = CATALOG_BY_ID
): number {
  const rounded = Math.round(getSetSavingsEur(setProduct, byId));
  return rounded >= 3 ? rounded : 0;
}

/**
 * Migrates legacy localStorage cart entries ({ oilId, size, quantity, priceEur })
 * to normalized CartItem entries ({ productId, size, quantity, priceEur }).
 */
export function migrateCartItems(raw: unknown): CartItem[] {
  if (!Array.isArray(raw)) return [];
  const normalized: CartItem[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const rec = entry as Record<string, unknown>;
    const productId = String(rec.productId || rec.oilId || '').trim();
    const size = String(rec.size || '').trim();
    const quantity = Math.floor(Number(rec.quantity));
    const priceEur = Number(rec.priceEur);
    if (!productId || !size || !Number.isFinite(quantity) || quantity < 1) continue;
    if (!CATALOG_BY_ID[productId]) continue;
    const giftMessage = typeof rec.giftMessage === 'string' ? rec.giftMessage.trim().slice(0, 200) : undefined;
    const existing = normalized.find((i) => i.productId === productId && i.size === size);
    if (existing) {
      existing.quantity = Math.min(50, existing.quantity + quantity);
    } else {
      normalized.push({
        productId,
        size,
        quantity: Math.min(50, quantity),
        priceEur: Number.isFinite(priceEur) && priceEur > 0 ? priceEur : getStartingPriceEur(CATALOG_BY_ID[productId]),
        ...(giftMessage ? { giftMessage } : {}),
      });
    }
  }
  return normalized;
}

export function getCollectionMeta(id: CollectionId | undefined): CollectionMeta {
  return COLLECTIONS.find((c) => c.id === id) || COLLECTIONS[0];
}

/**
 * Implements Section 7 cross-sell rules:
 * - rose water <-> rhassoul <-> argan
 * - black soap -> kessa -> Ritual Box
 * - any oil -> glass dropper + Discovery Set (+ category companion)
 * Never returns the same product twice or the active product itself.
 */
export function getCrossSellProducts(
  product: CatalogProduct,
  max = 3,
  byId: Record<string, CatalogProduct> = CATALOG_BY_ID
): CatalogProduct[] {
  let candidateIds: string[] = [];

  if (product.id === 'damask-rose-water') {
    candidateIds = ['rhassoul-clay', 'cosmetic-argan', 'aloe-vera-inner-gel'];
  } else if (product.id === 'orange-blossom-water') {
    candidateIds = ['rhassoul-clay', 'cosmetic-argan', 'face-ritual-set'];
  } else if (product.id === 'aloe-vera-inner-gel') {
    candidateIds = ['aloe-vera-soothing-mist', 'cosmetic-argan', 'prickly-pear-seed'];
  } else if (product.id === 'aloe-vera-soothing-mist') {
    candidateIds = ['aloe-vera-inner-gel', 'prickly-pear-seed', 'damask-rose-water'];
  } else if (product.id === 'rhassoul-clay') {
    candidateIds = ['damask-rose-water', 'cosmetic-argan', 'hammam-ritual-box'];
  } else if (product.id === 'beldi-black-soap') {
    candidateIds = ['kessa-exfoliating-glove', 'hammam-ritual-box', 'rhassoul-clay'];
  } else if (product.id === 'kessa-exfoliating-glove') {
    candidateIds = ['beldi-black-soap', 'hammam-ritual-box', 'rhassoul-clay'];
  } else if (isOilProduct(product)) {
    const third =
      product.category === 'hair'
        ? 'atlas-cedar-wood-comb'
        : product.category === 'facial'
          ? 'damask-rose-water'
          : 'hammam-ritual-box';
    candidateIds = ['amber-glass-dropper-bottle', 'oil-discovery-set', third];
  } else if (isSetProduct(product)) {
    const inside = new Set(product.components.map((c) => c.productId));
    candidateIds = [
      'amber-glass-dropper-bottle',
      'damask-rose-water',
      'atlas-cedar-wood-comb',
      'dried-damask-rosebuds',
    ].filter((id) => !inside.has(id));
  } else if (product.id === 'atlas-cedar-wood-comb') {
    candidateIds = ['amla-argan-hair', 'hair-ritual-set', 'rhassoul-clay'];
  } else if (product.id === 'amber-glass-dropper-bottle') {
    candidateIds = ['cosmetic-argan', 'prickly-pear-seed', 'oil-discovery-set'];
  } else if (product.id === 'dried-damask-rosebuds') {
    candidateIds = ['damask-rose-water', 'gift-box', 'cosmetic-argan'];
  } else {
    candidateIds = ['cosmetic-argan', 'damask-rose-water', 'hammam-ritual-box'];
  }

  const seen = new Set<string>([product.id]);
  const out: CatalogProduct[] = [];
  for (const id of candidateIds) {
    if (seen.has(id)) continue;
    const match = byId[id];
    if (!match) continue;
    seen.add(id);
    out.push(match);
    if (out.length >= max) break;
  }
  return out;
}

