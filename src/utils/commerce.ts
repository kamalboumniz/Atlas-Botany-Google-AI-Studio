import type { CatalogProduct } from '../types.ts';

export const FREE_SHIPPING_THRESHOLD_EUR = 120;
export const FLAT_SHIPPING_FEE_EUR = 9.5;

export interface RequestedCartItem {
  productId?: string;
  /** Legacy field accepted for backward compatibility. */
  oilId?: string;
  size: string;
  quantity: number;
}

export interface PricedCartLine {
  productId: string;
  oilId: string;
  sku: string;
  name: string;
  size: string;
  unitPriceEur: number;
  quantity: number;
  lineTotalEur: number;
}

export interface OrderPricingResult {
  valid: boolean;
  error?: string;
  lines: PricedCartLine[];
  subtotalEur: number;
  shippingEur: number;
  totalEur: number;
}

export function roundMoney(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100;
}

export function calculateShippingEur(subtotalEur: number): number {
  if (subtotalEur <= 0) return 0;
  return roundMoney(subtotalEur) >= FREE_SHIPPING_THRESHOLD_EUR ? 0 : FLAT_SHIPPING_FEE_EUR;
}

export function priceOrderItems(
  requested: RequestedCartItem[],
  catalog: CatalogProduct[]
): OrderPricingResult {
  if (!Array.isArray(requested) || requested.length === 0) {
    return { valid: false, error: 'Cart is empty.', lines: [], subtotalEur: 0, shippingEur: 0, totalEur: 0 };
  }
  if (requested.length > 50) {
    return { valid: false, error: 'Too many line items.', lines: [], subtotalEur: 0, shippingEur: 0, totalEur: 0 };
  }

  const byId = new Map(catalog.map((p) => [p.id, p]));
  const merged = new Map<string, { productId: string; size: string; quantity: number }>();

  for (const raw of requested) {
    const productId = String(raw?.productId || raw?.oilId || '').trim();
    const size = String(raw?.size || '').trim();
    const rawQty = Number(raw?.quantity);

    if (!productId || !size || !Number.isFinite(rawQty) || !Number.isInteger(rawQty) || rawQty < 1 || rawQty > 50) {
      return {
        valid: false,
        error: `Invalid quantity or item entry: ${productId || 'unknown'}. Quantities must be whole numbers between 1 and 50.`,
        lines: [],
        subtotalEur: 0,
        shippingEur: 0,
        totalEur: 0,
      };
    }

    const lineKey = `${productId}::${size}`;
    const existing = merged.get(lineKey);
    const nextQty = (existing?.quantity ?? 0) + rawQty;
    if (nextQty > 50) {
      return {
        valid: false,
        error: `Maximum quantity of 50 exceeded for ${productId} (${size}).`,
        lines: [],
        subtotalEur: 0,
        shippingEur: 0,
        totalEur: 0,
      };
    }
    merged.set(lineKey, { productId, size, quantity: nextQty });
  }

  const lines: PricedCartLine[] = [];

  for (const { productId, size, quantity: qty } of merged.values()) {
    const product = byId.get(productId);
    if (!product) {
      return { valid: false, error: `Unknown product: ${productId}.`, lines: [], subtotalEur: 0, shippingEur: 0, totalEur: 0 };
    }

    const variant = product.variants.find((v) => v.size === size);
    if (!variant) {
      return { valid: false, error: `Unknown size "${size}" for ${product.name.en}.`, lines: [], subtotalEur: 0, shippingEur: 0, totalEur: 0 };
    }

    if (!variant.inStock) {
      return {
        valid: false,
        error: `${product.name.en} (${variant.size}) is currently paused or out of stock.`,
        lines: [],
        subtotalEur: 0,
        shippingEur: 0,
        totalEur: 0,
      };
    }

    const lineTotalEur = roundMoney(variant.priceEur * qty);
    lines.push({
      productId: product.id,
      oilId: product.id,
      sku: `AB-${product.number}-${variant.size.replace(/\s+/g, '').toUpperCase()}`,
      name: product.name.en,
      size: variant.size,
      unitPriceEur: variant.priceEur,
      quantity: qty,
      lineTotalEur,
    });
  }

  const subtotalEur = roundMoney(lines.reduce((sum, l) => sum + l.lineTotalEur, 0));
  const shippingEur = calculateShippingEur(subtotalEur);
  const totalEur = roundMoney(subtotalEur + shippingEur);

  return { valid: true, lines, subtotalEur, shippingEur, totalEur };
}

