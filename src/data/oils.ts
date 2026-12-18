import type { OilProduct } from '../types.ts';
import { OILS_PART_1 } from './oilsPart1.ts';
import { OILS_PART_2 } from './oilsPart2.ts';

export const OILS: OilProduct[] = [...OILS_PART_1, ...OILS_PART_2];

export const OILS_BY_ID: Record<string, OilProduct> = Object.fromEntries(
  OILS.map((oil) => [oil.id, oil])
);

export function getStartingPriceEur(oil: OilProduct): number {
  return Math.min(...oil.variants.map((v) => v.priceEur));
}
