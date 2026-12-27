export type Language = 'en' | 'fr' | 'de' | 'es' | 'zh' | 'ar';

export type Currency = 'EUR' | 'USD' | 'MAD';

export type OilCategory =
  | 'facial'
  | 'hair'
  | 'culinary'
  | 'essential';

export type FormulationType =
  | 'carrier'
  | 'macerate'
  | 'culinary'
  | 'essential'
  | 'blend';

export type ProductKind =
  | 'oil'
  | 'floral_water'
  | 'aloe_gel'
  | 'clay'
  | 'soap'
  | 'accessory'
  | 'set';

export type CollectionId =
  | 'oils'
  | 'floral_waters'
  | 'hammam'
  | 'sets'
  | 'accessories';

export type UseArea = 'face' | 'hair' | 'body';

export type ImageArchetype =
  | 'argan'
  | 'prickly'
  | 'rose'
  | 'botanical'
  | 'blueTansy'
  | 'hero'
  | 'cooperative'
  | 'floralWater'
  | 'hammam'
  | 'accessory'
  | 'set';

export type PolicyId = 'contact' | 'privacy' | 'shipping' | 'returns' | 'terms';

export type LocalizedText = Record<Language, string>;

export interface ProductVariant {
  size: string;
  priceEur: number;
  inStock: boolean;
}

export type OilVariant = ProductVariant;

export interface BaseProduct {
  id: string;
  number: string;
  slug: string;
  kind?: ProductKind;
  collection?: CollectionId;
  useAreas?: UseArea[];
  weightGrams?: number;
  wholesaleAvailable?: boolean;
  region: string;
  variants: ProductVariant[];
  name: LocalizedText;
  subtitle: LocalizedText;
  description: LocalizedText;
  ritual: LocalizedText;
  safetyNote: LocalizedText;
  benefits: Record<Language, string[]>;
  keywords: string[];
  imageArchetype: ImageArchetype;
  imagePosition?: string;
  tintOverlay?: string;
  accentSwatch: string;
  featured?: boolean;
  isNew?: boolean;
  isBestSeller?: boolean;
  verificationNote?: LocalizedText;
  photoNote?: LocalizedText;
  verifiedPhoto?: boolean;
  pdoVerified?: boolean;
}

export interface OilProduct extends BaseProduct {
  category: OilCategory;
  formulationType: FormulationType;
  inci: string;
  plantPart: string;
  extractionKey: 'cold_pressed' | 'unroasted_cold' | 'toasted_cold' | 'steam' | 'maceration' | 'early_cold' | 'pending_review';
  certifications: string[];
  harvestSeason: string;
  shelfLifeMonths: number;
  keyCompounds: string[];
}

export interface GeneralProduct extends BaseProduct {
  kind: 'floral_water' | 'aloe_gel' | 'clay' | 'soap' | 'accessory';
  collection: Exclude<CollectionId, 'oils' | 'sets'>;
  useAreas: UseArea[];
  inci?: string;
  material?: LocalizedText;
  careInstructions?: LocalizedText;
  notForConsumption?: boolean;
  shelfLifeMonths?: number;
}

export interface SetComponent {
  productId: string;
  size: string;
  quantity: number;
  /** Optional fraction for discovery vials (e.g. 0.2 for 10 mL pro-rated from 50 mL). */
  shareRatio?: number;
  /** Optional display label when component ships in a smaller discovery size. */
  displaySize?: string;
}

export interface SetProduct extends BaseProduct {
  kind: 'set';
  collection: 'sets';
  useAreas: UseArea[];
  components: SetComponent[];
  giftMessageAllowed?: boolean;
}

export type CatalogProduct = OilProduct | GeneralProduct | SetProduct;

export interface CollectionMeta {
  id: CollectionId;
  order: number;
  accentColor: string;
  heroImage?: string;
}

export interface CartItem {
  productId: string;
  /** Kept optional for migrating legacy localStorage carts. */
  oilId?: string;
  size: string;
  quantity: number;
  priceEur: number;
  giftMessage?: string;
}

export interface OrderInquiryForm {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  country: string;
  postalCode: string;
  notes: string;
  giftMessage?: string;
}

export interface OrderInquiryReceipt {
  reference: string;
  dateIso: string;
  subtotalEur: number;
  shippingEur: number;
  totalEur: number;
  currency: Currency;
  estimatedTotalNote: string;
  customer: OrderInquiryForm;
}

