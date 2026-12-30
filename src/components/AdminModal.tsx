import React, { useEffect, useState } from 'react';
import {
  Check,
  Loader2,
  PackageCheck,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { AccessibleDialog } from './AccessibleDialog';
import { useAuth } from '../contexts/AuthContext';
import { CATALOG } from '../data/catalog';
import {
  fetchAdminsList,
  fetchAllOrdersAdmin,
  grantAdminRole,
  revokeAdminRole,
  saveProductOverrideAdmin,
  syncCatalogToFirestoreAdmin,
  updateOrderStatusAdmin,
  type AdminRoleRecord,
  type OrderRecord,
  type OrderStatus,
  type ProductOverrideRecord,
  type ProductVariantOverride,
} from '../services/firestoreService';
import { formatPrice } from '../data/translations';
import type { CatalogProduct, Currency } from '../types';

interface AdminModalProps {
  open: boolean;
  onClose: () => void;
  currency: Currency;
  productOverrides: Record<string, ProductOverrideRecord>;
  onOverridesUpdated: (next: Record<string, ProductOverrideRecord>) => void;
}

const ORDER_STATUSES: OrderStatus[] = [
  'pending_confirmation',
  'confirmed',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
];

function buildEditableVariants(
  product: CatalogProduct,
  override?: ProductOverrideRecord
): ProductVariantOverride[] {
  if (override?.variants?.length) {
    return override.variants.map((v) => ({ ...v }));
  }
  return product.variants.map((v) => ({
    size: v.size,
    sku: `AB-${product.number}-${v.size.replace(/[^a-zA-Z0-9]/g, '').toUpperCase() || 'STD'}`,
    priceEur: v.priceEur,
    stockQuantity: v.inStock ? 25 : 0,
    inStock: v.inStock,
  }));
}

export function AdminModal({
  open,
  onClose,
  currency,
  productOverrides,
  onOverridesUpdated,
}: AdminModalProps) {
  const { user, isAdmin } = useAuth();
  const [activeTab, setActiveTab] = useState<'inventory' | 'orders' | 'admins'>('inventory');
  const [search, setSearch] = useState('');
  const [selectedProductId, setSelectedProductId] = useState<string>(CATALOG[0]?.id ?? '');
  const [editVariants, setEditVariants] = useState<ProductVariantOverride[]>([]);
  const [editPublished, setEditPublished] = useState(true);
  const [auditReason, setAuditReason] = useState('');
  const [savingProduct, setSavingProduct] = useState(false);
  const [syncingCatalog, setSyncingCatalog] = useState(false);

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [orderDrafts, setOrderDrafts] = useState<
    Record<string, { status: OrderStatus; adminNote: string }>
  >({});
  const [savingOrderId, setSavingOrderId] = useState<string | null>(null);

  const [admins, setAdmins] = useState<AdminRoleRecord[]>([]);
  const [loadingAdmins, setLoadingAdmins] = useState(false);
  const [newAdminUid, setNewAdminUid] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [savingAdmin, setSavingAdmin] = useState(false);

  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const selectedProduct = CATALOG.find((p) => p.id === selectedProductId) ?? CATALOG[0];

  useEffect(() => {
    if (!open || !selectedProduct) return;
    const ov = productOverrides[selectedProduct.id];
    setEditVariants(buildEditableVariants(selectedProduct, ov));
    setEditPublished(ov ? ov.published !== false : true);
    setAuditReason('');
  }, [open, selectedProduct, productOverrides]);

  useEffect(() => {
    if (!open || !isAdmin) return;
    if (activeTab === 'orders') {
      setLoadingOrders(true);
      setErrorMessage(null);
      fetchAllOrdersAdmin()
        .then((list) => {
          setOrders(list);
          const nextDrafts: Record<string, { status: OrderStatus; adminNote: string }> = {};
          list.forEach((o) => {
            nextDrafts[o.orderId] = { status: o.status, adminNote: o.adminNote || '' };
          });
          setOrderDrafts(nextDrafts);
        })
        .catch((err) => setErrorMessage(err instanceof Error ? err.message : 'Failed to load orders.'))
        .finally(() => setLoadingOrders(false));
    } else if (activeTab === 'admins') {
      setLoadingAdmins(true);
      setErrorMessage(null);
      fetchAdminsList()
        .then(setAdmins)
        .catch((err) => setErrorMessage(err instanceof Error ? err.message : 'Failed to load admins.'))
        .finally(() => setLoadingAdmins(false));
    }
  }, [open, isAdmin, activeTab]);

  if (!isAdmin) return null;

  const filteredCatalog = CATALOG.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      p.number.includes(q) ||
      p.name.en.toLowerCase().includes(q) ||
      p.id.toLowerCase().includes(q)
    );
  });

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;
    setSavingProduct(true);
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      const updated = await saveProductOverrideAdmin({
        product: selectedProduct,
        existingOverride: productOverrides[selectedProduct.id],
        variants: editVariants,
        published: editPublished,
        reason: auditReason.trim() || 'Admin catalog price & stock update',
      });
      onOverridesUpdated({ ...productOverrides, [selectedProduct.id]: updated });
      setAuditReason('');
      setStatusMessage(
        `Saved No.${selectedProduct.number} ${selectedProduct.name.en} and recorded inventory audit entry.`
      );
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to save product update.');
    } finally {
      setSavingProduct(false);
    }
  };

  const handleSyncAll = async () => {
    setSyncingCatalog(true);
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      const count = await syncCatalogToFirestoreAdmin(productOverrides);
      if (count === 0) {
        setStatusMessage('All 39 AtlasBotany catalog SKUs are already synchronized in Firestore.');
      } else {
        setStatusMessage(`Initialized ${count} catalog products in Firestore.`);
        // Refresh overrides map locally
        const refreshed: Record<string, ProductOverrideRecord> = { ...productOverrides };
        for (const p of CATALOG) {
          if (!refreshed[p.id]) {
            const variants = buildEditableVariants(p);
            refreshed[p.id] = {
              productId: p.id,
              number: p.number,
              slug: p.slug,
              nameEn: p.name.en,
              collection: p.collection ?? 'oils',
              published: true,
              inStock: variants.some((v) => v.inStock && v.stockQuantity > 0),
              stockQuantity: variants.reduce((s, v) => s + v.stockQuantity, 0),
              variants,
              updatedBy: user?.uid || '',
            };
          }
        }
        onOverridesUpdated(refreshed);
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Catalog sync failed.');
    } finally {
      setSyncingCatalog(false);
    }
  };

  const handleUpdateOrder = async (orderId: string) => {
    const draft = orderDrafts[orderId];
    if (!draft) return;
    setSavingOrderId(orderId);
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      await updateOrderStatusAdmin(orderId, draft.status, draft.adminNote);
      setOrders((prev) =>
        prev.map((o) =>
          o.orderId === orderId
            ? { ...o, status: draft.status, adminNote: draft.adminNote }
            : o
        )
      );
      setStatusMessage(`Updated order ${orderId} to "${draft.status}".`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to update order status.');
    } finally {
      setSavingOrderId(null);
    }
  };

  const handleGrantAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAdmin(true);
    setStatusMessage(null);
    setErrorMessage(null);
    try {
      await grantAdminRole(newAdminUid, newAdminEmail);
      const updatedList = await fetchAdminsList();
      setAdmins(updatedList);
      setNewAdminUid('');
      setNewAdminEmail('');
      setStatusMessage('Authorized administrator added.');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to grant administrator role.');
    } finally {
      setSavingAdmin(false);
    }
  };

  const handleRevokeAdmin = async (uid: string) => {
    setErrorMessage(null);
    setStatusMessage(null);
    try {
      await revokeAdminRole(uid);
      setAdmins((prev) => prev.filter((a) => a.uid !== uid));
      setStatusMessage(`Revoked administrator access for ${uid}.`);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to revoke administrator role.');
    }
  };

  return (
    <AccessibleDialog
      open={open}
      onClose={onClose}
      variant="modal"
      maxWidthClass="max-w-4xl"
      ariaLabelledBy="admin-modal-title"
    >
      <div className="px-6 py-5 border-b border-[#C5D0BC] bg-[#DDE6D7] flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <ShieldCheck className="w-5 h-5 text-[#1D241B]" />
          <div>
            <p className="text-[10px] uppercase tracking-[0.22em] text-[#55614E]">
              Protected Administration · Firestore Rules Enforced
            </p>
            <h2 id="admin-modal-title" className="font-serif text-xl text-[#1D241B]">
              AtlasBotany Catalog, Inventory & Orders
            </h2>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close administration console"
          className="p-2 text-[#46523F] hover:text-[#1D241B] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-6 pt-4 border-b border-[#C5D0BC] flex flex-wrap items-center justify-between gap-3 bg-[#E5ECE0]">
        <div className="flex gap-5">
          {(
            [
              ['inventory', 'Products & Inventory'],
              ['orders', 'Customer Orders'],
              ['admins', 'Authorized Admins'],
            ] as const
          ).map(([tabId, label]) => (
            <button
              key={tabId}
              type="button"
              onClick={() => {
                setActiveTab(tabId);
                setStatusMessage(null);
                setErrorMessage(null);
              }}
              className={`pb-3 text-xs uppercase tracking-[0.16em] border-b-2 transition-colors cursor-pointer ${
                activeTab === tabId
                  ? 'border-[#1D241B] text-[#1D241B] font-medium'
                  : 'border-transparent text-[#55614E] hover:text-[#1D241B]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="pb-3 text-[11px] text-[#55614E]">
          Signed in as {user?.email}
        </span>
      </div>

      <div className="p-6 space-y-5">
        {statusMessage && (
          <div className="p-3 bg-[#DCE9D6] border border-[#88A07D] text-xs text-[#1D241B] flex items-center gap-2">
            <Check className="w-4 h-4 shrink-0" />
            <span>{statusMessage}</span>
          </div>
        )}
        {errorMessage && (
          <div className="p-3 bg-[#F3E2DF] border border-[#D4A9A2] text-xs text-[#6B2D24]">
            {errorMessage}
          </div>
        )}

        {activeTab === 'inventory' && selectedProduct && (
          <div className="grid grid-cols-1 md:grid-cols-[260px_1fr] gap-6">
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <input
                  type="search"
                  placeholder="Filter 39 SKUs..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F4F8F1] border border-[#BAC6B0] text-xs text-[#1D241B] focus:outline-none focus:border-[#46523F]"
                />
              </div>

              <button
                type="button"
                disabled={syncingCatalog}
                onClick={() => void handleSyncAll()}
                className="w-full py-2 px-3 border border-[#BAC6B0] bg-[#EDF3E9] text-[11px] uppercase tracking-[0.14em] text-[#1D241B] flex items-center justify-center gap-1.5 hover:bg-[#DDE6D7] disabled:opacity-60 cursor-pointer"
              >
                {syncingCatalog ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5" />
                )}
                <span>Sync Catalog to Firestore</span>
              </button>

              <div className="max-h-[420px] overflow-y-auto border border-[#C5D0BC] divide-y divide-[#D3DEC9] bg-[#EDF3E9]">
                {filteredCatalog.map((item) => {
                  const hasOverride = Boolean(productOverrides[item.id]);
                  const active = item.id === selectedProduct.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedProductId(item.id)}
                      className={`w-full text-start px-3 py-2.5 text-xs transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#1D241B] text-[#E5ECE0]'
                          : 'text-[#1D241B] hover:bg-[#DDE6D7]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[10px] opacity-75">No.{item.number}</span>
                        {hasOverride && (
                          <span
                            className={`text-[9px] uppercase tracking-[0.14em] ${
                              active ? 'text-[#BBD2AE]' : 'text-[#4D6443]'
                            }`}
                          >
                            Live
                          </span>
                        )}
                      </div>
                      <p className="truncate font-medium mt-0.5">{item.name.en}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-4">
              <div className="p-4 bg-[#EDF3E9] border border-[#C5D0BC] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-mono text-[#55614E]">
                    No.{selectedProduct.number} · {selectedProduct.id}
                  </p>
                  <h3 className="font-serif text-lg text-[#1D241B]">{selectedProduct.name.en}</h3>
                </div>
                <label className="flex items-center gap-2 text-xs text-[#1D241B] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editPublished}
                    onChange={(e) => setEditPublished(e.target.checked)}
                    className="accent-[#1D241B]"
                  />
                  <span>Published on storefront</span>
                </label>
              </div>

              <div className="space-y-3">
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#55614E]">
                  Variant Prices (EUR) & Stock Quantities
                </p>
                {editVariants.map((variant, idx) => (
                  <div
                    key={variant.size}
                    className="p-3 bg-[#EDF3E9] border border-[#C5D0BC] grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
                  >
                    <div>
                      <span className="block text-[10px] uppercase tracking-[0.14em] text-[#55614E]">
                        Size / SKU
                      </span>
                      <p className="text-sm font-medium text-[#1D241B] mt-1">{variant.size}</p>
                      <p className="text-[10px] font-mono text-[#55614E]">{variant.sku}</p>
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase tracking-[0.14em] text-[#55614E] mb-1">
                        Price (EUR)
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={10000}
                        step="0.5"
                        required
                        value={variant.priceEur}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setEditVariants((prev) =>
                            prev.map((v, i) => (i === idx ? { ...v, priceEur: val } : v))
                          );
                        }}
                        className="w-full px-2.5 py-1.5 bg-[#F4F8F1] border border-[#BAC6B0] text-sm text-[#1D241B]"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase tracking-[0.14em] text-[#55614E] mb-1">
                        Stock Units
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={100000}
                        step={1}
                        required
                        value={variant.stockQuantity}
                        onChange={(e) => {
                          const qty = Math.max(0, Math.floor(Number(e.target.value)));
                          setEditVariants((prev) =>
                            prev.map((v, i) =>
                              i === idx ? { ...v, stockQuantity: qty, inStock: qty > 0 } : v
                            )
                          );
                        }}
                        className="w-full px-2.5 py-1.5 bg-[#F4F8F1] border border-[#BAC6B0] text-sm text-[#1D241B]"
                      />
                    </div>
                    <label className="flex items-center gap-2 text-xs text-[#1D241B] pb-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={variant.inStock && variant.stockQuantity > 0}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setEditVariants((prev) =>
                            prev.map((v, i) =>
                              i === idx
                                ? {
                                    ...v,
                                    inStock: checked,
                                    stockQuantity: checked && v.stockQuantity === 0 ? 10 : v.stockQuantity,
                                  }
                                : v
                            )
                          );
                        }}
                        className="accent-[#1D241B]"
                      />
                      <span>In Stock</span>
                    </label>
                  </div>
                ))}
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.14em] text-[#46523F] mb-1">
                  Audit Log Reason (recorded immutably in inventoryLogs)
                </label>
                <input
                  type="text"
                  maxLength={200}
                  placeholder="e.g., Spring harvest batch restock — Essaouira cooperative"
                  value={auditReason}
                  onChange={(e) => setAuditReason(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F4F8F1] border border-[#BAC6B0] text-sm text-[#1D241B]"
                />
              </div>

              <button
                type="submit"
                disabled={savingProduct}
                className="px-6 py-3 bg-[#1D241B] text-[#E5ECE0] text-xs uppercase tracking-[0.18em] flex items-center gap-2 hover:bg-[#313B2E] disabled:opacity-60 cursor-pointer"
              >
                {savingProduct ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <PackageCheck className="w-4 h-4" />
                )}
                <span>Save Price & Inventory</span>
              </button>
            </form>
          </div>
        )}

        {activeTab === 'orders' && (
          <div className="space-y-4">
            {loadingOrders ? (
              <div className="py-10 flex items-center justify-center gap-2 text-xs text-[#55614E]">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Loading customer orders...</span>
              </div>
            ) : orders.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#55614E]">
                No persistent customer orders have been placed yet.
              </p>
            ) : (
              orders.map((order) => {
                const draft = orderDrafts[order.orderId] || {
                  status: order.status,
                  adminNote: order.adminNote || '',
                };
                return (
                  <div
                    key={order.orderId}
                    className="p-4 bg-[#EDF3E9] border border-[#C5D0BC] space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-mono text-xs font-medium text-[#1D241B]">
                          {order.orderId}
                        </p>
                        <p className="text-xs text-[#3F4A39]">
                          {order.customerName} ({order.customerEmail})
                        </p>
                        <p className="text-[11px] text-[#55614E]">
                          {order.shippingAddress}, {order.shippingCity}, {order.shippingCountry}
                        </p>
                      </div>
                      <div className="text-end">
                        <p className="text-sm font-medium text-[#1D241B]">
                          {formatPrice(order.totalEur, currency)}
                        </p>
                        <p className="text-[11px] text-[#55614E]">{order.itemCount} items</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-[200px_1fr_auto] gap-3 items-center pt-2 border-t border-[#D3DEC9]">
                      <select
                        value={draft.status}
                        onChange={(e) =>
                          setOrderDrafts((prev) => ({
                            ...prev,
                            [order.orderId]: {
                              ...draft,
                              status: e.target.value as OrderStatus,
                            },
                          }))
                        }
                        className="px-2.5 py-2 bg-[#F4F8F1] border border-[#BAC6B0] text-xs text-[#1D241B]"
                      >
                        {ORDER_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>

                      <input
                        type="text"
                        maxLength={400}
                        placeholder="Customer-visible confirmation or tracking note..."
                        value={draft.adminNote}
                        onChange={(e) =>
                          setOrderDrafts((prev) => ({
                            ...prev,
                            [order.orderId]: { ...draft, adminNote: e.target.value },
                          }))
                        }
                        className="px-3 py-2 bg-[#F4F8F1] border border-[#BAC6B0] text-xs text-[#1D241B]"
                      />

                      <button
                        type="button"
                        disabled={savingOrderId === order.orderId}
                        onClick={() => void handleUpdateOrder(order.orderId)}
                        className="px-4 py-2 bg-[#1D241B] text-[#E5ECE0] text-[11px] uppercase tracking-[0.16em] hover:bg-[#313B2E] disabled:opacity-60 cursor-pointer"
                      >
                        {savingOrderId === order.orderId ? 'Saving...' : 'Update'}
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {activeTab === 'admins' && (
          <div className="space-y-5">
            <div className="p-4 bg-[#EDF3E9] border border-[#C5D0BC] text-xs text-[#3F4A39] space-y-1">
              <p className="font-medium text-[#1D241B]">
                Only authorized administrators can modify products, prices, inventory, or grant admin roles.
              </p>
              <p>
                Your Firebase UID: <code className="font-mono">{user?.uid}</code>
              </p>
            </div>

            <form
              onSubmit={handleGrantAdmin}
              className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-3 items-end"
            >
              <div>
                <label className="block text-[10px] uppercase tracking-[0.14em] text-[#55614E] mb-1">
                  New Admin Firebase UID
                </label>
                <input
                  type="text"
                  required
                  maxLength={128}
                  placeholder="Paste user UID"
                  value={newAdminUid}
                  onChange={(e) => setNewAdminUid(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F4F8F1] border border-[#BAC6B0] text-xs text-[#1D241B]"
                />
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-[0.14em] text-[#55614E] mb-1">
                  Verified Google Email
                </label>
                <input
                  type="email"
                  required
                  maxLength={160}
                  placeholder="colleague@atlasbotany.com"
                  value={newAdminEmail}
                  onChange={(e) => setNewAdminEmail(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F4F8F1] border border-[#BAC6B0] text-xs text-[#1D241B]"
                />
              </div>
              <button
                type="submit"
                disabled={savingAdmin}
                className="px-4 py-2 bg-[#1D241B] text-[#E5ECE0] text-[11px] uppercase tracking-[0.16em] flex items-center gap-1.5 hover:bg-[#313B2E] disabled:opacity-60 cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Grant Admin</span>
              </button>
            </form>

            {loadingAdmins ? (
              <div className="py-6 flex items-center gap-2 text-xs text-[#55614E]">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Loading authorized admins...</span>
              </div>
            ) : (
              <div className="border border-[#C5D0BC] divide-y divide-[#D3DEC9] bg-[#EDF3E9]">
                {admins.length === 0 ? (
                  <p className="p-4 text-xs text-[#55614E]">
                    No delegated admins added yet. Primary owner email retains verified bootstrap
                    administrator access.
                  </p>
                ) : (
                  admins.map((admin) => (
                    <div
                      key={admin.uid}
                      className="p-3.5 flex items-center justify-between gap-3 text-xs"
                    >
                      <div>
                        <p className="font-medium text-[#1D241B]">{admin.email}</p>
                        <p className="font-mono text-[10px] text-[#55614E]">{admin.uid}</p>
                      </div>
                      {admin.uid !== user?.uid && (
                        <button
                          type="button"
                          onClick={() => void handleRevokeAdmin(admin.uid)}
                          className="px-2.5 py-1.5 border border-[#D4A9A2] text-[#7A3227] hover:bg-[#F3E2DF] flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Revoke</span>
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </AccessibleDialog>
  );
}
