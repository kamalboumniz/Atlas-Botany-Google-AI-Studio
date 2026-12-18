import type { OilProduct } from '../types.ts';

export const FREE_SHIPPING_THRESHOLD_EUR = 120;
export const FLAT_SHIPPING_FEE_EUR = 9.5;

export interface RequestedCartItem {
  oilId: string;
  size: string;
  quantity: number;
}

export interface PricedCartLine {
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
  catalog: OilProduct[]
): OrderPricingResult {
  if (!Array.isArray(requested) || requested.length === 0) {
    return { valid: false, error: 'Cart is empty.', lines: [], subtotalEur: 0, shippingEur: 0, totalEur: 0 };
  }
  if (requested.length > 50) {
    return { valid: false, error: 'Too many line items.', lines: [], subtotalEur: 0, shippingEur: 0, totalEur: 0 };
  }

  const byId = new Map(catalog.map((o) => [o.id, o]));
  const lines: PricedCartLine[] = [];

  for (const raw of requested) {
    const oilId = String(raw?.oilId || '').trim();
    const size = String(raw?.size || '').trim();
    const qty = Math.floor(Number(raw?.quantity));

    if (!oilId || !size || !Number.isFinite(qty) || qty < 1 || qty > 50) {
      return { valid: false, error: `Invalid item entry: ${oilId || 'unknown'}.`, lines: [], subtotalEur: 0, shippingEur: 0, totalEur: 0 };
    }

    const oil = byId.get(oilId);
    if (!oil) {
      return { valid: false, error: `Unknown product: ${oilId}.`, lines: [], subtotalEur: 0, shippingEur: 0, totalEur: 0 };
    }

    const variant = oil.variants.find((v) => v.size === size);
    if (!variant) {
      return { valid: false, error: `Unknown size "${size}" for ${oil.name.en}.`, lines: [], subtotalEur: 0, shippingEur: 0, totalEur: 0 };
    }

    if (!variant.inStock) {
      return {
        valid: false,
        error: `${oil.name.en} (${variant.size}) is currently paused or out of stock.`,
        lines: [],
        subtotalEur: 0,
        shippingEur: 0,
        totalEur: 0,
      };
    }

    const lineTotalEur = roundMoney(variant.priceEur * qty);
    lines.push({
      oilId: oil.id,
      sku: `AB-${oil.number}-${variant.size.replace(/\s+/g, '').toUpperCase()}`,
      name: oil.name.en,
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
