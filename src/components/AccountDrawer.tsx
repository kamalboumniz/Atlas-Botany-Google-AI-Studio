import React, { useEffect, useState } from 'react';
import {
  Check,
  Loader2,
  LogIn,
  LogOut,
  Package,
  ShieldCheck,
  User as UserIcon,
  X,
} from 'lucide-react';
import { AccessibleDialog } from './AccessibleDialog';
import { useAuth } from '../contexts/AuthContext';
import {
  cancelCustomerOrder,
  fetchCustomerOrders,
  fetchCustomerPrivateProfile,
  fetchOrderItems,
  saveCustomerPrivateProfile,
  type OrderItemRecord,
  type OrderRecord,
} from '../services/firestoreService';
import { formatPrice } from '../data/translations';
import type { Currency, Language } from '../types';

interface AccountDrawerProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  currency: Currency;
  savedIds: string[];
  onOpenAdmin?: () => void;
}

const STATUS_LABELS: Record<OrderRecord['status'], string> = {
  pending_confirmation: 'Pending Confirmation',
  confirmed: 'Confirmed',
  processing: 'Preparing Batch',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export function AccountDrawer({
  open,
  onClose,
  lang,
  currency,
  savedIds,
  onOpenAdmin,
}: AccountDrawerProps) {
  const { user, authReady, isAdmin, signingIn, authError, signInWithGoogle, signOutUser } = useAuth();
  const [activeTab, setActiveTab] = useState<'orders' | 'profile'>('orders');
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);
  const [orderItemsById, setOrderItemsById] = useState<Record<string, OrderItemRecord[]>>({});
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('');
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !authReady || !user) return;
    let cancelled = false;

    const loadData = async () => {
      setFeedbackError(null);
      setLoadingOrders(true);
      setLoadingProfile(true);
      try {
        const [fetchedOrders, privateProfile] = await Promise.all([
          fetchCustomerOrders(user.uid),
          fetchCustomerPrivateProfile(user.uid),
        ]);
        if (cancelled) return;
        setOrders(fetchedOrders);
        if (privateProfile) {
          setFullName(privateProfile.fullName || user.displayName || '');
          setPhone(privateProfile.phone || '');
          setAddress(privateProfile.address || '');
          setCity(privateProfile.city || '');
          setPostalCode(privateProfile.postalCode || '');
          setCountry(privateProfile.country || '');
        } else {
          setFullName(user.displayName || '');
        }
      } catch (err) {
        if (!cancelled) {
          setFeedbackError(
            err instanceof Error ? err.message : 'Unable to load your account data.'
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingOrders(false);
          setLoadingProfile(false);
        }
      }
    };

    void loadData();
    return () => {
      cancelled = true;
    };
  }, [open, authReady, user]);

  const handleToggleOrderItems = async (orderId: string) => {
    if (expandedOrderId === orderId) {
      setExpandedOrderId(null);
      return;
    }
    setExpandedOrderId(orderId);
    if (!orderItemsById[orderId]) {
      try {
        const items = await fetchOrderItems(orderId);
        setOrderItemsById((prev) => ({ ...prev, [orderId]: items }));
      } catch (err) {
        setFeedbackError(
          err instanceof Error ? err.message : 'Unable to load order line items.'
        );
      }
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    setCancellingId(orderId);
    setFeedbackError(null);
    try {
      await cancelCustomerOrder(orderId);
      setOrders((prev) =>
        prev.map((o) => (o.orderId === orderId ? { ...o, status: 'cancelled' } : o))
      );
    } catch (err) {
      setFeedbackError(err instanceof Error ? err.message : 'Unable to cancel this order.');
    } finally {
      setCancellingId(null);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !user.email) return;
    setSavingProfile(true);
    setProfileSaved(false);
    setFeedbackError(null);
    try {
      await saveCustomerPrivateProfile({
        uid: user.uid,
        email: user.email,
        fullName,
        phone,
        address,
        city,
        postalCode,
        country,
        preferredLang: lang,
        preferredCurrency: currency,
        savedProductIds: savedIds,
      });
      setProfileSaved(true);
    } catch (err) {
      setFeedbackError(err instanceof Error ? err.message : 'Unable to save shipping details.');
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <AccessibleDialog
      open={open}
      onClose={onClose}
      variant="drawer-end"
      maxWidthClass="max-w-md"
      ariaLabelledBy="account-drawer-title"
    >
      <div className="px-6 py-5 border-b border-[#C5D0BC] flex items-center justify-between bg-[#DDE6D7]">
        <div>
          <p className="text-[10px] uppercase tracking-[0.22em] text-[#55614E]">
            AtlasBotany Account
          </p>
          <h2 id="account-drawer-title" className="font-serif text-xl text-[#1D241B] mt-0.5">
            {user ? user.displayName || user.email : 'Customer Sign In'}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close account drawer"
          className="p-2 text-[#46523F] hover:text-[#1D241B] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {!authReady ? (
          <div className="py-12 flex items-center justify-center gap-2 text-sm text-[#55614E]">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Checking account session...</span>
          </div>
        ) : !user ? (
          <div className="space-y-5">
            <div className="p-5 bg-[#EDF3E9] border border-[#C5D0BC] space-y-3">
              <div className="flex items-center gap-2 text-[#1D241B]">
                <UserIcon className="w-4 h-4 text-[#55614E]" />
                <h3 className="font-serif text-lg">Track Orders & Save Shipping Details</h3>
              </div>
              <p className="text-sm text-[#3F4A39] leading-relaxed">
                Sign in with your Google account to persist orders in Firestore, track confirmation
                and dispatch status, and store your shipping address in an isolated private profile.
              </p>
            </div>

            {authError && (
              <div className="p-3 bg-[#F3E2DF] border border-[#D4A9A2] text-xs text-[#6B2D24]">
                {authError}
              </div>
            )}

            <button
              type="button"
              disabled={signingIn}
              onClick={() => void signInWithGoogle(lang, currency)}
              className="w-full py-3.5 px-5 bg-[#1D241B] text-[#E5ECE0] text-xs uppercase tracking-[0.18em] flex items-center justify-center gap-2.5 hover:bg-[#313B2E] transition-colors disabled:opacity-60 cursor-pointer"
            >
              {signingIn ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <LogIn className="w-4 h-4" />
              )}
              <span>Continue with Google</span>
            </button>
          </div>
        ) : (
          <>
            <div className="p-4 bg-[#EDF3E9] border border-[#C5D0BC] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#1D241B] truncate">{user.email}</p>
                <p className="text-[11px] text-[#55614E] mt-0.5">
                  {isAdmin ? 'Authorized Administrator' : 'Verified Customer Account'}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {isAdmin && onOpenAdmin && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAdmin();
                    }}
                    className="px-3 py-1.5 bg-[#1D241B] text-[#E5ECE0] text-[10px] uppercase tracking-[0.16em] flex items-center gap-1.5 hover:bg-[#313B2E] cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Admin</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  className="px-3 py-1.5 border border-[#BAC6B0] text-[#3F4A39] text-[10px] uppercase tracking-[0.16em] flex items-center gap-1 hover:bg-[#DDE6D7] cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>

            {feedbackError && (
              <div className="p-3 bg-[#F3E2DF] border border-[#D4A9A2] text-xs text-[#6B2D24]">
                {feedbackError}
              </div>
            )}

            <div className="grid grid-cols-2 border-b border-[#C5D0BC]">
              <button
                type="button"
                onClick={() => setActiveTab('orders')}
                className={`py-2.5 text-xs uppercase tracking-[0.16em] border-b-2 transition-colors cursor-pointer ${
                  activeTab === 'orders'
                    ? 'border-[#1D241B] text-[#1D241B] font-medium'
                    : 'border-transparent text-[#55614E] hover:text-[#1D241B]'
                }`}
              >
                My Orders ({orders.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('profile')}
                className={`py-2.5 text-xs uppercase tracking-[0.16em] border-b-2 transition-colors cursor-pointer ${
                  activeTab === 'profile'
                    ? 'border-[#1D241B] text-[#1D241B] font-medium'
                    : 'border-transparent text-[#55614E] hover:text-[#1D241B]'
                }`}
              >
                Shipping Profile
              </button>
            </div>

            {activeTab === 'orders' ? (
              <div className="space-y-4">
                {loadingOrders ? (
                  <div className="py-8 flex items-center justify-center gap-2 text-xs text-[#55614E]">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Loading orders...</span>
                  </div>
                ) : orders.length === 0 ? (
                  <div className="p-6 bg-[#EDF3E9] border border-[#C5D0BC] text-center space-y-2">
                    <Package className="w-6 h-6 mx-auto text-[#66745D]" />
                    <p className="text-sm text-[#1D241B] font-serif">No saved orders yet</p>
                    <p className="text-xs text-[#55614E]">
                      Orders placed while signed in appear here with live status updates.
                    </p>
                  </div>
                ) : (
                  orders.map((order) => {
                    const isExpanded = expandedOrderId === order.orderId;
                    const lines = orderItemsById[order.orderId] || [];
                    const dateLabel = order.createdAt
                      ? order.createdAt.toDate().toLocaleDateString()
                      : 'Just now';

                    return (
                      <div
                        key={order.orderId}
                        className="p-4 bg-[#EDF3E9] border border-[#C5D0BC] space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-mono text-[#1D241B] font-medium">
                              {order.orderId}
                            </p>
                            <p className="text-[11px] text-[#55614E]">
                              {dateLabel} · {order.itemCount} item{order.itemCount === 1 ? '' : 's'}
                            </p>
                          </div>
                          <span className="px-2 py-0.5 text-[10px] uppercase tracking-[0.14em] border border-[#BAC6B0] bg-[#DDE6D7] text-[#1D241B]">
                            {STATUS_LABELS[order.status]}
                          </span>
                        </div>

                        <div className="flex items-center justify-between text-xs text-[#3F4A39]">
                          <span>
                            {order.shippingCity}, {order.shippingCountry}
                          </span>
                          <span className="font-medium text-[#1D241B]">
                            {formatPrice(order.totalEur, currency)}
                          </span>
                        </div>

                        {order.adminNote && (
                          <p className="text-xs text-[#3F4A39] bg-[#E5ECE0] p-2.5 border-s-2 border-[#6B8060]">
                            Atelier note: {order.adminNote}
                          </p>
                        )}

                        <div className="flex items-center justify-between pt-2 border-t border-[#D3DEC9]">
                          <button
                            type="button"
                            onClick={() => void handleToggleOrderItems(order.orderId)}
                            className="text-[11px] uppercase tracking-[0.14em] text-[#3F4A39] underline hover:text-[#1D241B] cursor-pointer"
                          >
                            {isExpanded ? 'Hide Items' : 'View Items'}
                          </button>

                          {order.status === 'pending_confirmation' && (
                            <button
                              type="button"
                              disabled={cancellingId === order.orderId}
                              onClick={() => void handleCancelOrder(order.orderId)}
                              className="text-[11px] uppercase tracking-[0.14em] text-[#7A3227] hover:underline disabled:opacity-50 cursor-pointer"
                            >
                              {cancellingId === order.orderId ? 'Cancelling...' : 'Cancel Order'}
                            </button>
                          )}
                        </div>

                        {isExpanded && (
                          <div className="pt-2 space-y-1.5 border-t border-[#D3DEC9] text-xs text-[#3F4A39]">
                            {lines.length === 0 ? (
                              <p className="text-[11px] text-[#55614E]">Loading line items...</p>
                            ) : (
                              lines.map((line) => (
                                <div key={line.itemId} className="flex justify-between gap-2">
                                  <span>
                                    {line.productName} ({line.size}) × {line.quantity}
                                  </span>
                                  <span className="shrink-0">
                                    {formatPrice(line.lineTotalEur, currency)}
                                  </span>
                                </div>
                              ))
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            ) : (
              <form onSubmit={handleSaveProfile} className="space-y-4">
                <p className="text-xs text-[#55614E] leading-relaxed">
                  Stored in your private Firestore document (<code>users/{'{uid}'}/private/profile</code>),
                  accessible only to your account and authorized AtlasBotany administrators.
                </p>

                {loadingProfile ? (
                  <div className="py-6 flex items-center gap-2 text-xs text-[#55614E]">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Loading saved shipping profile...</span>
                  </div>
                ) : (
                  <>
                    <div>
                      <label className="block text-[11px] uppercase tracking-[0.14em] text-[#46523F] mb-1">
                        Full Name
                      </label>
                      <input
                        type="text"
                        maxLength={100}
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full px-3 py-2 bg-[#F4F8F1] border border-[#BAC6B0] text-sm text-[#1D241B] focus:outline-none focus:border-[#46523F]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] uppercase tracking-[0.14em] text-[#46523F] mb-1">
                        Phone
                      </label>
                      <input
                        type="tel"
                        maxLength={32}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full px-3 py-2 bg-[#F4F8F1] border border-[#BAC6B0] text-sm text-[#1D241B] focus:outline-none focus:border-[#46523F]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] uppercase tracking-[0.14em] text-[#46523F] mb-1">
                        Street Address
                      </label>
                      <input
                        type="text"
                        maxLength={200}
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        className="w-full px-3 py-2 bg-[#F4F8F1] border border-[#BAC6B0] text-sm text-[#1D241B] focus:outline-none focus:border-[#46523F]"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] uppercase tracking-[0.14em] text-[#46523F] mb-1">
                          City
                        </label>
                        <input
                          type="text"
                          maxLength={80}
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          className="w-full px-3 py-2 bg-[#F4F8F1] border border-[#BAC6B0] text-sm text-[#1D241B] focus:outline-none focus:border-[#46523F]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] uppercase tracking-[0.14em] text-[#46523F] mb-1">
                          Postal Code
                        </label>
                        <input
                          type="text"
                          maxLength={24}
                          value={postalCode}
                          onChange={(e) => setPostalCode(e.target.value)}
                          className="w-full px-3 py-2 bg-[#F4F8F1] border border-[#BAC6B0] text-sm text-[#1D241B] focus:outline-none focus:border-[#46523F]"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-[11px] uppercase tracking-[0.14em] text-[#46523F] mb-1">
                        Country
                      </label>
                      <input
                        type="text"
                        maxLength={80}
                        value={country}
                        onChange={(e) => setCountry(e.target.value)}
                        className="w-full px-3 py-2 bg-[#F4F8F1] border border-[#BAC6B0] text-sm text-[#1D241B] focus:outline-none focus:border-[#46523F]"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={savingProfile}
                      className="w-full py-3 bg-[#1D241B] text-[#E5ECE0] text-xs uppercase tracking-[0.18em] flex items-center justify-center gap-2 hover:bg-[#313B2E] transition-colors disabled:opacity-60 cursor-pointer"
                    >
                      {savingProfile ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : profileSaved ? (
                        <Check className="w-4 h-4" />
                      ) : null}
                      <span>{profileSaved ? 'Shipping Profile Saved' : 'Save Shipping Profile'}</span>
                    </button>
                  </>
                )}
              </form>
            )}
          </>
        )}
      </div>
    </AccessibleDialog>
  );
}
