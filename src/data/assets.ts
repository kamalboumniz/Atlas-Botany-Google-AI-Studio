import type { ImageArchetype } from '../types';

export const MEDIA_ASSETS: Record<ImageArchetype, string> = {
  hero: '/src/assets/images/hero_atlasbotany_showcase_1797622805488.jpg',
  argan: '/src/assets/images/bottle_argan_labeled_1797622806007.jpg',
  prickly: '/src/assets/images/bottle_prickly_pear_labeled_1797622806297.jpg',
  rose: '/src/assets/images/bottle_damask_rose_labeled_1797622807902.jpg',
  botanical: '/src/assets/images/bottle_black_seed_labeled_1797622808346.jpg',
  blueTansy: '/src/assets/images/bottle_blue_tansy_labeled_1797622809228.jpg',
  cooperative: '/src/assets/images/cooperative_women_press_1797621955418.jpg',
};

/**
 * Only SKUs whose existing photograph broadly matches the formulation are shown as a
 * labeled reference packshot in the UI.
 * Retired from automatic product rendering pending replacement photography:
 * - prickly-pear-seed (saturation too vivid; pending neutral-light sample shot)
 * - damask-rose-elixir (blush-pink liquid labeled "Damask Rose Oil" misrepresents macerate)
 * - nigella-black-seed (bottle prints "30 mL" vs catalog sizes 50/100/250 mL)
 * - blue-tansy (depicts blue daisy flowers instead of yellow Tanacetum annuum flowers)
 */
export const REFERENCE_PACKSHOT_IDS = new Set<string>(['cosmetic-argan']);
