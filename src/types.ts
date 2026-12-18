export type Language = 'en' | 'fr' | 'de' | 'es' | 'zh' | 'ar';

export type Currency = 'EUR' | 'USD' | 'MAD';

export type OilCategory =
  | 'facial'
  | 'hair'
  | 'culinary'
  | 'essential';

export type ImageArchetype =
  | 'argan'
  | 'prickly'
  | 'rose'
  | 'botanical'
  | 'blueTansy'
  | 'hero'
  | 'cooperative';

export type LocalizedText = Record<Language, string>;

export interface OilVariant {
  size: string;
  priceEur: number;
  inStock: boolean;
}

export interface OilProduct {
  id: string;
  number: string;
  slug: string;
  category: OilCategory;
  inci: string;
  region: string;
  extractionKey: 'cold_pressed' | 'unroasted_cold' | 'toasted_cold' | 'steam' | 'maceration' | 'early_cold';
  certifications: string[];
  harvestSeason: string;
  shelfLifeMonths: number;
  imageArchetype: ImageArchetype;
  imagePosition?: string;
  tintOverlay?: string;
  accentSwatch: string;
  featured?: boolean;
  rating: number;
  reviewCount: number;
  variants: OilVariant[];
  keyCompounds: string[];
  keywords: string[];
  name: LocalizedText;
  subtitle: LocalizedText;
  description: LocalizedText;
  ritual: LocalizedText;
  benefits: Record<Language, string[]>;
}

export interface CartItem {
  oilId: string;
  size: string;
  quantity: number;
  priceEur: number;
}

export interface CustomerCheckoutForm {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  country: string;
  postalCode: string;
  paymentMethod: 'card' | 'cod' | 'wire';
  notes: string;
}

export interface OrderRecord {
  orderNumber: string;
  dateIso: string;
  items: CartItem[];
  subtotalEur: number;
  shippingEur: number;
  totalEur: number;
  currency: Currency;
  customer: CustomerCheckoutForm;
}
