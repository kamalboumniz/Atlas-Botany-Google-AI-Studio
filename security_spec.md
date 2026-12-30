# AtlasBotany Firestore Security Specification (Phase 0)

## 1. Data Invariants

1. **Public Read / Strict Admin-Only Catalog & Pricing Integrity (`products/{productId}`):**
   - Anyone (including unauthenticated visitors) may read (`get`, `list`) `products/{productId}` so live pricing and stock availability render in the storefront.
   - ONLY verified administrators (`isAdmin()`) may `create`, `update`, or `delete` product documents, prices (`variants[].priceEur`), `inStock`, `stockQuantity`, or `published` flags.
   - Non-admin users — even signed-in verified customers — must be denied all writes to `products` and `products/{productId}/inventoryLogs`.
2. **Immutable Inventory Audit Trail (`products/{productId}/inventoryLogs/{logId}`):**
   - Strictly admin-only `get`, `list`, and `create`.
   - Never updatable or deletable (`allow update, delete: if false`).
   - Master Gate enforces parent `products/{productId}` exists (via `existsAfter` on create for atomic batch writes, `exists` on read).
3. **Zero Self-Escalation Administrator Registry (`admins/{userId}`):**
   - Bootstrapped owner email (`kamalboumniz@gmail.com`) MUST ALSO satisfy `request.auth.token.email_verified == true`.
   - Additional admins exist as `admins/{uid}` documents with `role == 'admin'`.
   - Only existing admins may `list`, `create`, or `delete` admin entries. Documents are immutable (`allow update: if false`).
   - Regular users may only `get` their own `admins/{uid}` path to verify admin status without listing other admins.
4. **Split-Collection Customer PII Isolation (`users/{userId}` vs. `users/{userId}/private/{docId}`):**
   - `users/{userId}` stores non-PII preferences (`displayName`, `preferredLang`, `preferredCurrency`, `savedProductIds` bounded to `<= 50`) and strictly forbids `role`, `isAdmin`, `email`, `phone`, or `address`.
   - `users/{userId}/private/profile` stores isolated PII (`email`, `fullName`, `phone`, `address`, `city`, `postalCode`, `country`), readable/writable ONLY by `isOwner(userId)` (with verified email on writes) or `isAdmin()`.
   - `users` collection listing is strictly `isAdmin()`.
5. **Order Ownership, Atomic Items, Pricing Bounds & Terminal State Locking (`orders/{orderId}` & `orders/{orderId}/items/{itemId}`):**
   - Customers may only `get` and `list` orders where `resource.data.customerId == request.auth.uid`. Admins may read/list all orders.
   - Customer order creation MUST set `customerId == request.auth.uid`, `customerEmail == request.auth.token.email`, `status == 'pending_confirmation'`, `adminNote == ''`, `createdAt == request.time`, `updatedAt == request.time`, and valid positive EUR arithmetic (`totalEur ~= subtotalEur + shippingEur`).
   - Order line items (`orders/{orderId}/items/{itemId}`) are immutable once created and MUST be created atomically alongside a `pending_confirmation` parent order belonging to `request.auth.uid` (verified via `getAfter()`).
   - Customers may ONLY transition their own order from `pending_confirmation` to `cancelled`, mutating ONLY `['status', 'updatedAt']`. Once an order is `delivered` or `cancelled`, non-admins can never modify it.
   - Orders cannot be deleted (`allow delete: if false`) to preserve commerce audit integrity.
6. **Temporal & Structural Integrity:**
   - Every create enforces `incoming().createdAt == request.time` (and `updatedAt == request.time` where applicable).
   - Every update enforces `incoming().createdAt == existing().createdAt` and `incoming().updatedAt == request.time`.
   - Every document enforces strict `hasAll` + `hasOnly` schema allowlists, path-ID binding, bounded strings/numbers/arrays, and `isValidId(id)` on `get`/`create`/`update`/`delete` (never on `list`).

---

## 2. Adversarial "Dirty Dozen" Attack Suite

| # | Attack Vector | Target Path | Malicious Payload / Operation | Expected Result |
|---|---|---|---|---|
| 1 | **Unauthorized Price Tampering** | `products/argan-oil-cosmetic` (update) | Authenticated non-admin customer sends `{ "variants": [{ "size": "50ml", "sku": "AB-01-50", "priceEur": 1, "stockQuantity": 99, "inStock": true }] }` | **DENY** (`isAdmin()` required for all `products` writes) |
| 2 | **Unverified Email Admin Spoofing** | `products/argan-oil-cosmetic` (update) | Token with `email: "kamalboumniz@gmail.com"`, `email_verified: false` tries to update stock | **DENY** (`email_verified == true` enforced inside `isAdmin()`) |
| 3 | **Self-Escalation via User Profile** | `users/{uid}` (create/update) | Customer writes `{ ..., "role": "admin", "isAdmin": true }` | **DENY** (`hasOnly` rejects unknown keys `role`, `isAdmin`) |
| 4 | **Self-Escalation via Admins Collection** | `admins/{uid}` (create) | Non-admin user tries to insert `{ "uid": "{uid}", "email": "attacker@example.com", "role": "admin", "grantedBy": "{uid}" }` | **DENY** (`isAdmin()` required on `admins` create) |
| 5 | **Cross-Customer PII Harvesting** | `users/{victimUid}/private/profile` (get) | Signed-in attacker (`uid != victimUid`) tries to read victim's shipping address & phone | **DENY** (`isOwner(userId) || isAdmin()`) |
| 6 | **Blanket Orders Enumeration** | `orders` (list without `where('customerId', '==', uid)`) | Signed-in customer queries `collection(db, 'orders')` without owner filter | **DENY** (`allow list` requires `isAdmin() || resource.data.customerId == request.auth.uid`) |
| 7 | **Order State Shortcutting** | `orders/{orderId}` (create) | Customer submits order with `{ "status": "shipped", "adminNote": "Free comp" }` | **DENY** (`status == 'pending_confirmation' && adminNote == ''` enforced on create) |
| 8 | **Order Price/Total Manipulation on Update** | `orders/{orderId}` (update) | Customer updates own `pending_confirmation` order changing `totalEur: 1` alongside `status: 'cancelled'` | **DENY** (`affectedKeys().hasOnly(['status', 'updatedAt'])`) |
| 9 | **Terminal State Resurrection** | `orders/{orderId}` (update) | Customer tries to change own `delivered` order back to `cancelled` | **DENY** (`existing().status == 'pending_confirmation'` required for customer cancel) |
| 10 | **Orphaned Order Item Injection** | `orders/nonexistent-order/items/item-1` (create) | Customer writes an `OrderItem` without an atomic parent `Order` | **DENY** (`getAfter(/databases/$(database)/documents/orders/$(orderId))` fails) |
| 11 | **Backdated Timestamp Poisoning** | `orders/{orderId}` (create) | Customer submits `createdAt: Timestamp.fromDate(new Date('2020-01-01'))` | **DENY** (`incoming().createdAt == request.time`) |
| 12 | **Unbounded Array / Payload Stuffing** | `users/{uid}` (update) | Customer pushes 51+ IDs into `savedProductIds` or injects a non-string object `[ { "evil": 1 } ]` | **DENY** (`savedProductIds.size() <= 50` and element type guard `savedProductIds[0] is string`) |
