import type { ImageArchetype } from '../types';

export const MEDIA_ASSETS: Record<ImageArchetype, string> = {
  hero: '/src/assets/images/hero_atlasbotany_showcase_1797622805488.jpg',
  argan: '/src/assets/images/bottle_argan_labeled_1797622806007.jpg',
  prickly: '/src/assets/images/bottle_prickly_pear_labeled_1797622806297.jpg',
  rose: '/src/assets/images/bottle_damask_rose_labeled_1797622807902.jpg',
  botanical: '/src/assets/images/bottle_black_seed_labeled_1797622808346.jpg',
  blueTansy: '/src/assets/images/bottle_blue_tansy_labeled_1797622809228.jpg',
  cooperative: '/src/assets/images/cooperative_women_press_1797621955418.jpg',
  floralWater: '/src/assets/images/damask_rose_water_1797641064357.jpg',
  hammam: '/src/assets/images/rhassoul_clay_1797641065749.jpg',
  accessory: '/src/assets/images/atlas_cedar_comb_1797641077306.jpg',
  set: '/src/assets/images/hammam_ritual_box_set_v2_1797641108491.jpg',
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

/**
 * Additional user-supplied hyperrealistic images kept alongside existing media.
 * - courtyardShowcase: clean Moroccan courtyard vessel collection photograph (no baked UI).
 * - conceptMockup: full homepage mockup screenshot (displayed exclusively as a labeled
 *   design concept slide in the Atelier slideshow so baked UI is never mistaken for live controls).
 */
export const USER_ATTACHED_ASSETS = {
  courtyardShowcase: '/assets/aistudio/file_00000000288081f5b362eff5248be17e_a1030ec6.png',
  conceptMockup: '/assets/aistudio/file_000000009ff081f58d1dd5a7199a7c05_f8e1bf9c.png',
} as const;

/**
 * Dedicated hyperrealistic transparent-glass bottle photographs for all 24 SKUs.
 * - cosmetic-argan preserves the existing 100 mL reference packshot unchanged.
 * - The remaining 23 SKUs use consistent draped-silk / travertine studio renders
 *   with bold "ATLAS BOTANY" branding and exact oil names (no volume numbers or seals).
 * - Catalog records keep verifiedPhoto: false until neutral-light batch photography exists.
 */
export const SKU_BOTTLE_IMAGES: Record<string, string> = {
  'prickly-pear-seed': '/src/assets/images/prickly_pear_bottle_1797632420696.jpg',
  'cosmetic-argan': '/src/assets/images/bottle_argan_labeled_1797622806007.jpg',
  'damask-rose-elixir': '/src/assets/images/damask_rose_bottle_1797632421843.jpg',
  'pomegranate-seed': '/src/assets/images/pomegranate_bottle_1797632422033.jpg',
  'wild-rosehip': '/src/assets/images/rosehip_bottle_1797632421043.jpg',
  'saffron-argan': '/src/assets/images/saffron_argan_bottle_1797632422653.jpg',
  'nigella-black-seed': '/src/assets/images/black_seed_bottle_1797632423086.jpg',
  'rosemary-essential': '/src/assets/images/rosemary_bottle_1797632464674.jpg',
  'sweet-almond': '/src/assets/images/sweet_almond_bottle_1797632465474.jpg',
  'castor-cold-pressed': '/src/assets/images/castor_bottle_1797632467352.jpg',
  'amla-argan-hair': '/src/assets/images/amla_argan_bottle_1797632466937.jpg',
  'culinary-argan': '/src/assets/images/culinary_argan_bottle_1797632467643.jpg',
  'high-phenolic-olive': '/src/assets/images/olive_bottle_1797632467953.jpg',
  'organic-sesame': '/src/assets/images/sesame_bottle_1797632487101.jpg',
  'wild-walnut': '/src/assets/images/walnut_bottle_1797632486052.jpg',
  'moroccan-neroli': '/src/assets/images/neroli_bottle_1797632486926.jpg',
  'atlas-cedarwood': '/src/assets/images/cedarwood_bottle_1797632486437.jpg',
  'organic-verbena': '/src/assets/images/verbena_bottle_1797632487956.jpg',
  'wild-thyme-zaatar': '/src/assets/images/thyme_bottle_1797632487617.jpg',
  'blue-tansy': '/src/assets/images/blue_tansy_bottle_1797632504500.jpg',
  'eucalyptus-globulus': '/src/assets/images/eucalyptus_bottle_1797632505263.jpg',
  'wild-lavender': '/src/assets/images/lavender_bottle_1797632506169.jpg',
  'organic-chamomile': '/src/assets/images/chamomile_bottle_1797632506489.jpg',
  'laurel-berry-leaf': '/src/assets/images/laurel_bottle_1797632505761.jpg',
  // Floral waters (blank glass, clear liquid)
  'damask-rose-water': '/src/assets/images/damask_rose_water_1797641064357.jpg',
  'orange-blossom-water': '/src/assets/images/orange_blossom_water_1797641063896.jpg',
  // Hammam ritual
  'rhassoul-clay': '/src/assets/images/rhassoul_clay_1797641065749.jpg',
  'beldi-black-soap': '/src/assets/images/beldi_black_soap_1797641065942.jpg',
  'kessa-exfoliating-glove': '/src/assets/images/kessa_exfoliating_glove_1797641066162.jpg',
  // Accessories
  'atlas-cedar-wood-comb': '/src/assets/images/atlas_cedar_comb_1797641077306.jpg',
  'amber-glass-dropper-bottle': '/src/assets/images/amber_dropper_bottle_1797641078727.jpg',
  'hammam-towel-fouta': '/src/assets/images/hammam_fouta_towels_1797641078814.jpg',
  'dried-damask-rosebuds': '/src/assets/images/dried_damask_rosebuds_1797641079487.jpg',
  // Curated ritual sets (exact included items only)
  'hammam-ritual-box': '/src/assets/images/hammam_ritual_box_set_v2_1797641108491.jpg',
  'oil-discovery-set': '/src/assets/images/oil_discovery_set_flatlay_1797641093168.jpg',
  'face-ritual-set': '/src/assets/images/face_ritual_set_flatlay_1797641093123.jpg',
  'hair-ritual-set': '/src/assets/images/hair_ritual_set_flatlay_1797641095445.jpg',
  'gift-box': '/src/assets/images/gift_box_flatlay_1797641094977.jpg',
};

/**
 * Documentary travel landscape photographs for the "Our Atlas" origin cards.
 * Kept with honest context captions until on-location brand photography is available.
 */
export const ORIGIN_IMAGES = {
  dades: '/src/assets/images/origin_dades_roses_1797671860922.jpg',
  moulouya: '/src/assets/images/origin_moulouya_clay_1797671861651.jpg',
  argan: '/src/assets/images/origin_atlas_argan_1797671862721.jpg',
} as const;



