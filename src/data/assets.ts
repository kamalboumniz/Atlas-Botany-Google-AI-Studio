import type { ImageArchetype } from '../types';

export type ImageWidth = 400 | 800 | 1200;

export function imageUrl(base: string, width: ImageWidth = 800, ext: 'webp' | 'avif' = 'webp'): string {
  return `/images/${base}-${width}.${ext}`;
}

export function imageSrcSet(base: string, ext: 'webp' | 'avif'): string {
  return `${imageUrl(base, 400, ext)} 400w, ${imageUrl(base, 800, ext)} 800w, ${imageUrl(base, 1200, ext)} 1200w`;
}

export const MEDIA_IMAGE_BASES: Record<ImageArchetype, string> = {
  hero: 'hero-showcase',
  argan: 'cosmetic-argan',
  prickly: 'prickly-pear-seed',
  rose: 'damask-rose-elixir',
  botanical: 'nigella-black-seed',
  blueTansy: 'blue-tansy',
  cooperative: 'cooperative-press',
  floralWater: 'damask-rose-water',
  hammam: 'rhassoul-clay',
  accessory: 'atlas-cedar-wood-comb',
  set: 'hammam-ritual-box',
};

export const MEDIA_ASSETS: Record<ImageArchetype, string> = {
  hero: imageUrl('hero-showcase', 1200, 'webp'),
  argan: imageUrl('cosmetic-argan', 800, 'webp'),
  prickly: imageUrl('prickly-pear-seed', 800, 'webp'),
  rose: imageUrl('damask-rose-elixir', 800, 'webp'),
  botanical: imageUrl('nigella-black-seed', 800, 'webp'),
  blueTansy: imageUrl('blue-tansy', 800, 'webp'),
  cooperative: imageUrl('cooperative-press', 1200, 'webp'),
  floralWater: imageUrl('damask-rose-water', 800, 'webp'),
  hammam: imageUrl('rhassoul-clay', 800, 'webp'),
  accessory: imageUrl('atlas-cedar-wood-comb', 800, 'webp'),
  set: imageUrl('hammam-ritual-box', 800, 'webp'),
};

/**
 * Only SKUs whose existing photograph broadly matches the formulation are shown as a
 * labeled reference packshot in the UI.
 */
export const REFERENCE_PACKSHOT_IDS = new Set<string>(['cosmetic-argan']);

export const USER_ATTACHED_BASES = {
  courtyardShowcase: 'courtyard-showcase',
} as const;

export const USER_ATTACHED_ASSETS = {
  courtyardShowcase: imageUrl('courtyard-showcase', 1200, 'webp'),
  conceptMockup: imageUrl('concept-mockup', 1200, 'webp'),
} as const;

/**
 * Base names inside /public/images/ for all 39 catalog SKUs (each available in 400/800/1200w WebP + AVIF).
 * All generated renders keep verifiedPhoto: false until real studio batch photography is supplied.
 */
export const SKU_IMAGE_BASES: Record<string, string> = {
  'prickly-pear-seed': 'prickly-pear-seed',
  'cosmetic-argan': 'cosmetic-argan',
  'damask-rose-elixir': 'damask-rose-elixir',
  'pomegranate-seed': 'pomegranate-seed',
  'wild-rosehip': 'wild-rosehip',
  'saffron-argan': 'saffron-argan',
  'nigella-black-seed': 'nigella-black-seed',
  'rosemary-essential': 'rosemary-essential',
  'sweet-almond': 'sweet-almond',
  'castor-cold-pressed': 'castor-cold-pressed',
  'amla-argan-hair': 'amla-argan-hair',
  'culinary-argan': 'culinary-argan',
  'high-phenolic-olive': 'high-phenolic-olive',
  'organic-sesame': 'organic-sesame',
  'wild-walnut': 'wild-walnut',
  'moroccan-neroli': 'moroccan-neroli',
  'atlas-cedarwood': 'atlas-cedarwood',
  'organic-verbena': 'organic-verbena',
  'wild-thyme-zaatar': 'wild-thyme-zaatar',
  'blue-tansy': 'blue-tansy',
  'eucalyptus-globulus': 'eucalyptus-globulus',
  'wild-lavender': 'wild-lavender',
  'organic-chamomile': 'organic-chamomile',
  'laurel-berry-leaf': 'laurel-berry-leaf',
  // Floral waters & botanical aloe care
  'damask-rose-water': 'damask-rose-water',
  'orange-blossom-water': 'orange-blossom-water',
  'aloe-vera-inner-gel': 'aloe-vera-inner-gel',
  'aloe-vera-soothing-mist': 'aloe-vera-soothing-mist',
  // Hammam ritual
  'rhassoul-clay': 'rhassoul-clay',
  'beldi-black-soap': 'beldi-black-soap',
  'kessa-exfoliating-glove': 'kessa-exfoliating-glove',
  // Accessories
  'atlas-cedar-wood-comb': 'atlas-cedar-wood-comb',
  'amber-glass-dropper-bottle': 'amber-glass-dropper-bottle',
  'dried-damask-rosebuds': 'dried-damask-rosebuds',
  // Curated ritual sets
  'hammam-ritual-box': 'hammam-ritual-box',
  'oil-discovery-set': 'oil-discovery-set',
  'face-ritual-set': 'face-ritual-set',
  'hair-ritual-set': 'hair-ritual-set',
  'gift-box': 'gift-box',
};

export const SKU_BOTTLE_IMAGES: Record<string, string> = Object.fromEntries(
  Object.entries(SKU_IMAGE_BASES).map(([id, base]) => [id, imageUrl(base, 800, 'webp')])
);

/**
 * Extra macro texture and ritual/in-use gallery shots for the 8 new non-oil SKUs (product modal only).
 */
export const EXTRA_GALLERY_BASES: Record<string, { macro: string; ritual: string }> = {
  'damask-rose-water': { macro: 'damask-rose-water_macro', ritual: 'damask-rose-water_ritual' },
  'orange-blossom-water': { macro: 'orange-blossom-water_macro', ritual: 'orange-blossom-water_ritual' },
  'rhassoul-clay': { macro: 'rhassoul-clay_macro', ritual: 'rhassoul-clay_ritual' },
  'beldi-black-soap': { macro: 'beldi-black-soap_macro', ritual: 'beldi-black-soap_ritual' },
  'kessa-exfoliating-glove': { macro: 'kessa-exfoliating-glove_macro', ritual: 'kessa-exfoliating-glove_ritual' },
  'atlas-cedar-wood-comb': { macro: 'atlas-cedar-wood-comb_macro', ritual: 'atlas-cedar-wood-comb_ritual' },
  'amber-glass-dropper-bottle': { macro: 'amber-glass-dropper-bottle_macro', ritual: 'amber-glass-dropper-bottle_ritual' },
  'dried-damask-rosebuds': { macro: 'dried-damask-rosebuds_macro', ritual: 'dried-damask-rosebuds_ritual' },
};

/**
 * Documentary travel landscape photographs for the "Our Atlas" origin cards.
 */
export const ORIGIN_IMAGE_BASES = {
  dades: 'origin-dades',
  moulouya: 'origin-moulouya',
  argan: 'origin-argan',
} as const;

export const ORIGIN_IMAGES = {
  dades: imageUrl('origin-dades', 800, 'webp'),
  moulouya: imageUrl('origin-moulouya', 800, 'webp'),
  argan: imageUrl('origin-argan', 800, 'webp'),
} as const;
