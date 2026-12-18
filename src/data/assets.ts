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
 * Oils that have an exact dedicated DSLR photograph with matching printed bottle label.
 * Other oils render a true-color transparent glass bottle with matching ATLAS BOTANY label.
 */
export const DEDICATED_LABELED_PHOTO_IDS = new Set<string>([
  'prickly-pear-seed',
  'cosmetic-argan',
  'damask-rose-elixir',
  'nigella-black-seed',
  'blue-tansy',
]);
