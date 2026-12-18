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

export type ImageArchetype =
  | 'argan'
  | 'prickly'
  | 'rose'
  | 'botanical'
  | 'blueTansy'
  | 'hero'
  | 'cooperative';

export type PolicyId = 'contact' | 'privacy' | 'shipping' | 'returns' | 'terms';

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
  formulationType: FormulationType;
  inci: string;
  plantPart: string;
  region: string;
  extractionKey: 'cold_pressed' | 'unroasted_cold' | 'toasted_cold' | 'steam' | 'maceration' | 'early_cold' | 'pending_review';
  verificationNote?: LocalizedText;
  certifications: string[];
  harvestSeason: string;
  shelfLifeMonths: number;
  imageArchetype: ImageArchetype;
  verifiedPhoto?: boolean;
  photoNote?: LocalizedText;
  imagePosition?: string;
  tintOverlay?: string;
  accentSwatch: string;
  featured?: boolean;
  variants: OilVariant[];
  keyCompounds: string[];
  keywords: string[];
  name: LocalizedText;
  subtitle: LocalizedText;
  description: LocalizedText;
  ritual: LocalizedText;
  safetyNote: LocalizedText;
  benefits: Record<Language, string[]>;
}

export interface CartItem {
  oilId: string;
  size: string;
  quantity: number;
  priceEur: number;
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
