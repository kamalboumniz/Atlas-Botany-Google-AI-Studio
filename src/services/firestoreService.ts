import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { OperationType, auth, db, handleFirestoreError } from '../firebase';
import type {
  CartItem,
  CatalogProduct,
  CollectionId,
  Currency,
  Language,
  OrderInquiryForm,
} from '../types';
import { CATALOG } from '../data/catalog';
import { priceOrderItems } from '../utils/commerce';

export type OrderStatus =
  | 'pending_confirmation'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export interface ProductVariantOverride {
  size: string;
  sku: string;
  priceEur: number;
  stockQuantity: number;
  inStock: boolean;
}

export interface ProductOverrideRecord {
  productId: string;
  number: string;
  slug: string;
  nameEn: string;
  collection: CollectionId;
  published: boolean;
  inStock: boolean;
  stockQuantity: number;
  variants: ProductVariantOverride[];
  updatedBy: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface CustomerPrivateProfile {
  uid: string;
  email: string;
  fullName: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
  country: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface OrderRecord {
  orderId: string;
  customerId: string;
  customerEmail: string;
  customerName: string;
  shippingAddress: string;
  shippingCity: string;
  shippingPostalCode: string;
  shippingCountry: string;
  shippingPhone: string;
  shippingNotes: string;
  currency: Currency;
  lang: Language;
  status: OrderStatus;
  subtotalEur: number;
  shippingEur: number;
  totalEur: number;
  itemCount: number;
  adminNote: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface OrderItemRecord {
  itemId: string;
  orderId: string;
  customerId: string;
  productId: string;
  sku: string;
  productName: string;
  size: string;
  quantity: number;
  unitPriceEur: number;
  lineTotalEur: number;
  createdAt?: Timestamp;
}

export interface AdminRoleRecord {
  uid: string;
  email: string;
  role: 'admin';
  grantedBy: string;
  createdAt?: Timestamp;
}

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const VALID_EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function sanitizeText(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

function makeSku(productNumber: string, size: string): string {
  const cleanSize = size.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 12) || 'STD';
  return `AB-${productNumber}-${cleanSize}`.slice(0, 48);
}

function getCollectionId(product: CatalogProduct): CollectionId {
  return product.collection ?? 'oils';
}

function buildDefaultOverrideFromProduct(
  product: CatalogProduct,
  adminUid: string
): Omit<ProductOverrideRecord, 'createdAt' | 'updatedAt'> {
  const variants: ProductVariantOverride[] = product.variants.slice(0, 8).map((v) => ({
    size: v.size.slice(0, 32),
    sku: makeSku(product.number, v.size),
    priceEur: Math.max(1, Math.min(10000, Number(v.priceEur))),
    stockQuantity: v.inStock ? 25 : 0,
    inStock: Boolean(v.inStock),
  }));
  const totalStock = variants.reduce((sum, v) => sum + v.stockQuantity, 0);
  return {
    productId: product.id,
    number: product.number,
    slug: product.slug,
    nameEn: product.name.en.slice(0, 120),
    collection: getCollectionId(product),
    published: true,
    inStock: variants.some((v) => v.inStock && v.stockQuantity > 0),
    stockQuantity: totalStock,
    variants,
    updatedBy: adminUid,
  };
}

/**
 * Fetches live admin-managed product price & inventory overrides (publicly readable).
 * Uses a single bounded getDocs query (limit 60) for quota efficiency.
 */
export async function fetchLiveProductOverrides(): Promise<Record<string, ProductOverrideRecord>> {
  const path = 'products';
  try {
    const q = query(collection(db, path), limit(60));
    const snap = await getDocs(q);
    const map: Record<string, ProductOverrideRecord> = {};
    snap.forEach((docSnap) => {
      const data = docSnap.data() as ProductOverrideRecord;
      if (data && typeof data.productId === 'string') {
        map[data.productId] = data;
      }
    });
    return map;
  } catch (error) {
    // Public read should succeed; log without crashing storefront if offline
    console.warn('Could not fetch live Firestore product overrides:', error);
    return {};
  }
}

/**
 * Merges live Firestore product overrides non-destructively over static CATALOG definitions.
 */
export function mergeCatalogWithOverrides(
  baseCatalog: CatalogProduct[],
  overrides: Record<string, ProductOverrideRecord>
): CatalogProduct[] {
  if (!overrides || Object.keys(overrides).length === 0) {
    return baseCatalog;
  }

  return baseCatalog
    .filter((product) => {
      const ov = overrides[product.id];
      return ov ? ov.published !== false : true;
    })
    .map((product) => {
      const ov = overrides[product.id];
      if (!ov || !Array.isArray(ov.variants) || ov.variants.length === 0) {
        return product;
      }

      const mergedVariants = product.variants.map((baseVariant) => {
        const match = ov.variants.find((v) => v.size === baseVariant.size);
        if (!match) return baseVariant;
        return {
          ...baseVariant,
          priceEur: match.priceEur,
          inStock: Boolean(ov.inStock && match.inStock && match.stockQuantity > 0),
        };
      });

      return {
        ...product,
        variants: mergedVariants,
      };
    });
}

/**
 * Admin-only: writes a product price/inventory override AND appends an immutable audit log entry atomically.
 */
export async function saveProductOverrideAdmin(params: {
  product: CatalogProduct;
  existingOverride?: ProductOverrideRecord;
  variants: ProductVariantOverride[];
  published: boolean;
  reason: string;
}): Promise<ProductOverrideRecord> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Administrator authentication is required.');
  }
  const { product, existingOverride, published } = params;
  const cleanReason = sanitizeText(params.reason || 'Admin price/inventory adjustment', 200);
  if (!cleanReason) {
    throw new Error('Audit reason is required.');
  }

  const normalizedVariants: ProductVariantOverride[] = params.variants.slice(0, 8).map((v) => {
    const priceEur = Math.round(Number(v.priceEur) * 100) / 100;
    const stockQuantity = Math.max(0, Math.min(100000, Math.floor(Number(v.stockQuantity))));
    if (!Number.isFinite(priceEur) || priceEur < 1 || priceEur > 10000) {
      throw new Error(`Invalid price (€${v.priceEur}) for size ${v.size}. Must be between €1 and €10,000.`);
    }
    return {
      size: sanitizeText(v.size, 32),
      sku: sanitizeText(v.sku || makeSku(product.number, v.size), 48),
      priceEur,
      stockQuantity,
      inStock: Boolean(v.inStock && stockQuantity > 0),
    };
  });

  if (normalizedVariants.length === 0) {
    throw new Error('At least one product variant is required.');
  }

  const totalStock = normalizedVariants.reduce((sum, v) => sum + v.stockQuantity, 0);
  const aggregateInStock = normalizedVariants.some((v) => v.inStock && v.stockQuantity > 0);
  const productPath = `products/${product.id}`;
  const productRef = doc(db, 'products', product.id);
  const logId = `log_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const logRef = doc(db, 'products', product.id, 'inventoryLogs', logId);

  try {
    const currentSnap = await getDoc(productRef);
    const prevPrimary = existingOverride?.variants?.[0] ?? {
      size: product.variants[0]?.size ?? 'Standard',
      priceEur: product.variants[0]?.priceEur ?? 0,
      stockQuantity: product.variants[0]?.inStock ? 25 : 0,
    };
    const nextPrimary = normalizedVariants[0];

    const batch = writeBatch(db);
    const payload: Record<string, unknown> = {
      productId: product.id,
      number: product.number,
      slug: product.slug,
      nameEn: product.name.en.slice(0, 120),
      collection: getCollectionId(product),
      published: Boolean(published),
      inStock: aggregateInStock,
      stockQuantity: totalStock,
      variants: normalizedVariants,
      updatedBy: user.uid,
      updatedAt: serverTimestamp(),
    };

    if (currentSnap.exists()) {
      batch.update(productRef, payload);
    } else {
      batch.set(productRef, {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }

    batch.set(logRef, {
      logId,
      productId: product.id,
      variantSize: nextPrimary.size,
      previousStock: Math.max(0, Math.floor(prevPrimary.stockQuantity)),
      newStock: nextPrimary.stockQuantity,
      previousPriceEur: Number(prevPrimary.priceEur) || 0,
      newPriceEur: nextPrimary.priceEur,
      reason: cleanReason,
      adminUid: user.uid,
      createdAt: serverTimestamp(),
    });

    await batch.commit();

    return {
      productId: product.id,
      number: product.number,
      slug: product.slug,
      nameEn: product.name.en.slice(0, 120),
      collection: getCollectionId(product),
      published: Boolean(published),
      inStock: aggregateInStock,
      stockQuantity: totalStock,
      variants: normalizedVariants,
      updatedBy: user.uid,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, productPath);
  }
}

/**
 * Admin-only explicit action: initializes missing catalog SKUs in Firestore without overwriting existing overrides.
 */
export async function syncCatalogToFirestoreAdmin(
  existingOverrides: Record<string, ProductOverrideRecord>
): Promise<number> {
  const user = auth.currentUser;
  if (!user) throw new Error('Administrator authentication is required.');

  const missing = CATALOG.filter((item) => !existingOverrides[item.id]);
  if (missing.length === 0) return 0;

  try {
    const batch = writeBatch(db);
    for (const product of missing) {
      const ref = doc(db, 'products', product.id);
      const base = buildDefaultOverrideFromProduct(product, user.uid);
      batch.set(ref, {
        ...base,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return missing.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, 'products');
  }
}

/**
 * Reads customer's isolated private PII document (`users/{uid}/private/profile`).
 */
export async function fetchCustomerPrivateProfile(
  uid: string
): Promise<CustomerPrivateProfile | null> {
  const path = `users/${uid}/private/profile`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'private', 'profile'));
    if (!snap.exists()) return null;
    return snap.data() as CustomerPrivateProfile;
  } catch (error) {
    // Missing parent or new account returns null safely
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('permission') || msg.includes('not-found')) {
      return null;
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
}

/**
 * Saves customer's isolated private shipping details and non-PII display preferences atomically.
 */
export async function saveCustomerPrivateProfile(params: {
  uid: string;
  email: string;
  fullName: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
  country: string;
  preferredLang: Language;
  preferredCurrency: Currency;
  savedProductIds: string[];
}): Promise<void> {
  const userPath = `users/${params.uid}`;
  const privatePath = `users/${params.uid}/private/profile`;
  if (!VALID_EMAIL_REGEX.test(params.email.trim())) {
    throw new Error('A valid verified email address is required.');
  }

  try {
    const userRef = doc(db, 'users', params.uid);
    const privateRef = doc(db, 'users', params.uid, 'private', 'profile');
    const [userSnap, privateSnap] = await Promise.all([getDoc(userRef), getDoc(privateRef)]);

    const batch = writeBatch(db);
    const cleanSaved = params.savedProductIds.filter(Boolean).slice(0, 50);

    if (userSnap.exists()) {
      batch.update(userRef, {
        displayName: sanitizeText(params.fullName, 80),
        preferredLang: params.preferredLang,
        preferredCurrency: params.preferredCurrency,
        savedProductIds: cleanSaved,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(userRef, {
        uid: params.uid,
        displayName: sanitizeText(params.fullName, 80),
        preferredLang: params.preferredLang,
        preferredCurrency: params.preferredCurrency,
        savedProductIds: cleanSaved,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const privatePayload = {
      email: params.email.trim().slice(0, 160),
      fullName: sanitizeText(params.fullName, 100),
      phone: sanitizeText(params.phone, 32),
      address: sanitizeText(params.address, 200),
      city: sanitizeText(params.city, 80),
      postalCode: sanitizeText(params.postalCode, 24),
      country: sanitizeText(params.country, 80),
      updatedAt: serverTimestamp(),
    };

    if (privateSnap.exists()) {
      batch.update(privateRef, privatePayload);
    } else {
      batch.set(privateRef, {
        uid: params.uid,
        ...privatePayload,
        createdAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${userPath} & ${privatePath}`);
  }
}

/**
 * Persists a verified customer order + atomic order line items to Firestore (`orders/{orderId}` & `orders/{orderId}/items/{itemId}`).
 * Uses authoritative catalog/override EUR prices and shipping calculation.
 */
export async function placePersistentOrder(params: {
  items: CartItem[];
  catalogProducts: CatalogProduct[];
  form: OrderInquiryForm;
  currency: Currency;
  lang: Language;
}): Promise<{
  orderId: string;
  subtotalEur: number;
  shippingEur: number;
  totalEur: number;
}> {
  const user = auth.currentUser;
  if (!user || !user.email || !user.emailVerified) {
    throw new Error('Please sign in with a verified Google account to save your order.');
  }

  const pricing = priceOrderItems(
    params.items.map((item) => ({
      productId: item.productId,
      size: item.size,
      quantity: item.quantity,
    })),
    params.catalogProducts
  );

  if (!pricing.valid || pricing.lines.length === 0 || pricing.subtotalEur < 1) {
    throw new Error(pricing.error || 'Your basket could not be validated.');
  }

  const normalizedLines = pricing.lines.map((line, idx) => ({
    itemId: `item_${idx + 1}_${line.sku.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24)}`,
    productId: line.productId,
    sku: line.sku.slice(0, 48),
    productName: line.name.slice(0, 120),
    size: line.size.slice(0, 32),
    quantity: line.quantity,
    unitPriceEur: line.unitPriceEur,
    lineTotalEur: line.lineTotalEur,
  }));

  const { subtotalEur, shippingEur, totalEur } = pricing;
  const totalItemCount = normalizedLines.reduce((sum, l) => sum + l.quantity, 0);
  const orderId = `AB_${Date.now().toString(36).toUpperCase()}_${Math.random()
    .toString(36)
    .slice(2, 6)
    .toUpperCase()}`;

  const orderPath = `orders/${orderId}`;
  const notesCombined = [
    params.form.notes.trim(),
    params.form.giftMessage?.trim() ? `Gift note: ${params.form.giftMessage.trim()}` : '',
  ]
    .filter(Boolean)
    .join(' | ')
    .slice(0, 400);

  try {
    const batch = writeBatch(db);
    const orderRef = doc(db, 'orders', orderId);

    batch.set(orderRef, {
      orderId,
      customerId: user.uid,
      customerEmail: user.email,
      customerName: sanitizeText(params.form.fullName, 100),
      shippingAddress: sanitizeText(params.form.address, 200),
      shippingCity: sanitizeText(params.form.city, 80),
      shippingPostalCode: sanitizeText(params.form.postalCode, 24),
      shippingCountry: sanitizeText(params.form.country, 80),
      shippingPhone: sanitizeText(params.form.phone, 32),
      shippingNotes: notesCombined,
      currency: params.currency,
      lang: params.lang,
      status: 'pending_confirmation',
      subtotalEur,
      shippingEur,
      totalEur,
      itemCount: Math.min(100, totalItemCount),
      adminNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    for (const line of normalizedLines) {
      const itemRef = doc(db, 'orders', orderId, 'items', line.itemId);
      batch.set(itemRef, {
        itemId: line.itemId,
        orderId,
        customerId: user.uid,
        productId: line.productId,
        sku: line.sku,
        productName: line.productName,
        size: line.size,
        quantity: line.quantity,
        unitPriceEur: line.unitPriceEur,
        lineTotalEur: line.lineTotalEur,
        createdAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return { orderId, subtotalEur, shippingEur, totalEur };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, orderPath);
  }
}

/**
 * Fetches signed-in customer's own orders (strictly owner-filtered to match Firestore list rules).
 */
export async function fetchCustomerOrders(uid: string): Promise<OrderRecord[]> {
  const path = 'orders';
  try {
    const q = query(
      collection(db, path),
      where('customerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as OrderRecord);
  } catch (error) {
    // Fallback without orderBy if composite index is still building
    const msg = error instanceof Error ? error.message : String(error);
    if (msg.includes('index')) {
      try {
        const fallbackQ = query(
          collection(db, path),
          where('customerId', '==', uid),
          limit(25)
        );
        const snap = await getDocs(fallbackQ);
        const list = snap.docs.map((d) => d.data() as OrderRecord);
        return list.sort(
          (a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0)
        );
      } catch (fallbackErr) {
        handleFirestoreError(fallbackErr, OperationType.LIST, path);
      }
    }
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchOrderItems(orderId: string): Promise<OrderItemRecord[]> {
  const path = `orders/${orderId}/items`;
  try {
    const snap = await getDocs(query(collection(db, 'orders', orderId, 'items'), limit(50)));
    return snap.docs.map((d) => d.data() as OrderItemRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

/**
 * Customer self-service cancellation (only allowed while status === 'pending_confirmation').
 */
export async function cancelCustomerOrder(orderId: string): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Admin-only: fetches latest customer orders across the store (bounded limit 50).
 */
export async function fetchAllOrdersAdmin(): Promise<OrderRecord[]> {
  const path = 'orders';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as OrderRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

/**
 * Admin-only: updates order fulfillment status and internal admin note.
 */
export async function updateOrderStatusAdmin(
  orderId: string,
  status: OrderStatus,
  adminNote: string
): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status,
      adminNote: sanitizeText(adminNote, 400),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Admin-only: lists authorized administrators in `admins` collection.
 */
export async function fetchAdminsList(): Promise<AdminRoleRecord[]> {
  const path = 'admins';
  try {
    const snap = await getDocs(query(collection(db, path), limit(25)));
    return snap.docs.map((d) => d.data() as AdminRoleRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

/**
 * Admin-only: grants administrator role to a Firebase Auth UID.
 */
export async function grantAdminRole(uid: string, email: string): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser) throw new Error('Administrator authentication is required.');

  const cleanUid = uid.trim();
  const cleanEmail = email.trim().toLowerCase();
  if (!VALID_ID_REGEX.test(cleanUid) || cleanUid.length > 128) {
    throw new Error('Invalid Firebase UID format.');
  }
  if (!VALID_EMAIL_REGEX.test(cleanEmail)) {
    throw new Error('Invalid administrator email format.');
  }

  const path = `admins/${cleanUid}`;
  try {
    await setDoc(doc(db, 'admins', cleanUid), {
      uid: cleanUid,
      email: cleanEmail,
      role: 'admin',
      grantedBy: currentUser.uid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

/**
 * Admin-only: revokes administrator role from another UID.
 */
export async function revokeAdminRole(uid: string): Promise<void> {
  const path = `admins/${uid}`;
  try {
    await deleteDoc(doc(db, 'admins', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
