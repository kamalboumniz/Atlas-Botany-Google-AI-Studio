# AtlasBotany — Permanent Engineering & Development Guide (`AGENTS.md`)

> Single source of truth for engineers and coding agents working on the **AtlasBotany** storefront and server. Do not redesign the site or override established architecture unless explicitly requested. Keep this document updated whenever architecture, catalog structure, routes, or business rules change.

---

## 1. Project Architecture & Technology Stack

### Core Stack
- **Runtime:** Node.js `>= 22.18.0`, ESM (`"type": "module"`), TypeScript `7.x` (`@typescript/native` CLI with `strict: true` in `tsconfig.json`, paired side-by-side with `@typescript/typescript6` so `typescript-eslint` can access the TS 6 programmatic API)
- **Frontend:** React `19` SPA bundled with Vite `8` (`@vitejs/plugin-react`), styled exclusively with Tailwind CSS `4` (`@tailwindcss/vite`, `@import "tailwindcss";` in `src/index.css`), icons via `lucide-react`
- **Backend / SSR Head & Discovery Server:** Express `4` (`server.ts`, running on port `3000`)
  - **Development:** `npm run dev` (`tsx server.ts`) mounts `vite.middlewares` in custom middleware mode
  - **Production:** `npm run build` (`vite build`) followed by `npm start` (`node server.ts`) serving `dist/` with dynamic SSR `<head>`, Schema.org JSON-LD, and crawler-readable HTML injection
- **Database & Authentication (Free-Tier Spark):** Firebase Firestore (named database `ai-studio-atlasbotany-9a778ed7-4d23-41af-b970-379c73bd4961` configured in `firebase-applet-config.json`) + Firebase Authentication (Google Sign-In only via `signInWithPopup`). Hardened rules live in `firestore.rules` (validated by `@firebase/eslint-plugin-security-rules` in `eslint.config.mjs`, backed by `firebase-blueprint.json` and `security_spec.md`).
- **AI / Media Services (Server-Side Only):** `@google/genai` SDK used strictly on the backend (`/api/advisor`, `/api/media/voice`, `/api/media/music`, `/api/media/video`) — never imported or called with secrets from client code
- **Testing, Linting & Formatting:** Node native test runner (`npm test`), strict TypeScript check (`npm run typecheck` / `npm run lint`), ESLint 10 flat config (`npm run lint:eslint` with `@eslint/js`, `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`, `eslint-config-prettier`, and `@firebase/eslint-plugin-security-rules` via `npm run lint:rules`), and Prettier (`npm run format` / `npm run format:check` using `.prettierrc.json` & `.prettierignore`)

### Directory Map
- `server.ts` — Express server, SSR metadata/JSON-LD/crawler-HTML injector, dynamic `/robots.txt`, `/sitemap.xml`, `/llms.txt`, `/llms-full.txt`, JSON/GEO APIs, rate-limited inquiry/lead webhooks, and optional Gemini proxy endpoints
- `firebase-applet-config.json`, `firebase-blueprint.json`, `firestore.rules`, `security_spec.md`, `eslint.config.mjs` — Firebase config, entity schema blueprint, deployed admin-enforced security rules, Phase 0 threat spec, and rules ESLint config
- `index.html` — Base HTML shell with favicon, LCP hero preload, OG/Twitter tags, Google Fonts, and fallback JSON-LD (hydrated per request by `server.ts`)
- `src/firebase.ts` — Firebase SDK bootstrap (`getFirestore(app, firebaseConfig.firestoreDatabaseId)`, `GoogleAuthProvider`, startup `testConnection()`, `handleFirestoreError`)
- `src/contexts/AuthContext.tsx` — Firebase Auth session provider (`authReady`, `user`, `isAdmin`, `signInWithGoogle`, `signOutUser`)
- `src/services/firestoreService.ts` — Bounded Firestore queries & atomic writes for live product overrides, immutable inventory logs, isolated customer PII, persistent orders, and admin role management
- `src/App.tsx` — Main storefront layout, URL/state sync, live Firestore product override merge, sticky header + continuous category marquee, curated homepage sections, catalog toolbar/grid, Hammam ritual band, origins ("Our Atlas"), FAQ, modals/drawers, and footer
- `src/index.css` — Tailwind v4 `@theme` tokens, RTL/ZH font overrides, editorial clay/sage surfaces, compositor-only animations, and category marquee styles
- `src/types.ts` — Shared TypeScript interfaces (`CatalogProduct`, `OilProduct`, `CollectionId`, `UseArea`, `Language`, `Currency`, `CartItem`, `PolicyId`, etc.)
- `src/data/` — Modular catalog (`catalog.ts`, `oils.ts`, `oilsPart1.ts`, `oilsPart2.ts`, `floralWaters.ts`, `aloeVera.ts`, `hammam.ts`, `accessories.ts`, `sets.ts`), responsive image registries (`assets.ts`), and 6-language translation packs (`translations.ts`, `translationsCatalog.ts`)
- `src/components/` — Reusable storefront UI components (18 files, including `ErrorBoundary.tsx`, `AccountDrawer.tsx`, and lazy-loaded `AdminModal.tsx`)
- `src/utils/` — Pure domain utilities (`commerce.ts`, `seoSchema.ts`, `analytics.ts`, `featureFlags.ts`, `ambientAudio.ts`, `voiceNarration.ts`)
- `public/` — Static assets (`favicon.svg`, `images/*-{400,800,1200}.{webp,avif}`, `robots.txt`, `sitemap.xml`, `llms.txt`, `llms-full.txt`, `openapi.json`, `.well-known/ai-plugin.json`)
- `tests/` — Automated audit suite (`tests/audit.test.mjs`) and Firestore rules/blueprint synchronicity suite (`tests/firestore-rules.test.mjs`)

### Crawlable & API Routes
- **HTML SSR/SPA Routes:** `/`, `/shop/:collection`, `/need/:area`, `/product/:slug` (all accept `?lang=en|fr|de|es|zh|ar`; unknown routes return real HTTP `404`)
- **Discovery Endpoints:** `/robots.txt`, `/sitemap.xml`, `/llms.txt`, `/llms-full.txt`, `/openapi.json`, `/.well-known/ai-plugin.json`
- **Read APIs:** `/api/catalog.json` (`/api/catalog`), `/api/schema.json`, `/api/products/:slug.json`, `/api/geo`
- **Write / Action APIs:** `POST /api/order-inquiry`, `POST /api/wholesale-inquiry`, `POST /api/newsletter`, `POST /api/restock-notify`, `POST /api/advisor`, `POST /api/media/{voice,music,video}` (unknown `/api/*` returns JSON `404`)

---

## 2. Brand Identity & Design System

### Brand Positioning & Voice
- **Name:** `AtlasBotany` (Moroccan Botanical House)
- **Tagline:** *"Good by nature. Beautiful by ritual."*
- **Tone:** Quiet, honest, minimalist botanical editorial. Plain, factual Moroccan terroir and INCI accuracy — never exaggerated medical claims, hype copy, fabricated testimonials, or unverified organic/PDO claims.
- **Standardized Moroccan Spelling & Geography:**
  - Always spell **`Kelâat M’Gouna`** (Dadès Valley) consistently for Damask Rose (*Rosa damascena*).
  - Rhassoul clay (`rhassoul-clay`) is sourced from the **Moulouya Valley in the Middle Atlas** (never "High Atlas").
  - Argan, Prickly Pear, and True Aloe (*Aloe barbadensis Miller* — *Al-Alovera* / *As-Sabbar at-Tibbi*, distinct from prickly pear and agave *Sabra*) are sourced from **Souss-Massa & Anti-Atlas**.

### Color Tokens (`src/index.css`)
- `--color-canvas`: `#DCE3D5` (Atlas sage canvas)
- `--color-card`: `#FDFCF9` (crisp warm ivory cards & surfaces)
- `--color-surface`: `#CFD9C6` (deeper sage surface / `.surface-tadelakt`)
- `--color-rose-band`: `#EFE1DB` (Dadès Valley rose-clay editorial band / `.surface-dades-rose`)
- `--color-ink`: `#181D15` (primary obsidian-olive ink; hero headline `#151C12`)
- `--color-muted`: `#485042` / `--color-subtle`: `#5D6656` (secondary copy)
- `--color-line`: `#BAC6B0` / `--color-line-soft`: `#E5EAE0` (crisp architectural hairlines)
- `--color-olive`: `#2A3423` / `#23301B` (primary CTA & deep footer `#171C14`)
- `--color-olive-hover`: `#3A4830`
- `--color-bronze`: `#8B6B3E` / `#74562B` / `#C9B382` (antique brass accents & kickers)

### Typography & UI Discipline
- **Display:** `"Cormorant Garamond"` (`--font-display`) — editorial headlines and product titles
- **UI Sans:** `"Plus Jakarta Sans"` (`--font-sans`) — body copy, navigation, controls
- **Mono:** `"IBM Plex Mono"` (`--font-mono`, paired with `.tabular-nums`) — SKU numbers (`No.01`–`No.39`), EUR/USD/MAD prices, dates
- **Cues & Layout:** Sharp architectural borders (no pill-badge clutter, no decorative pulsing dots, no fake status/telemetry banners in customer UI). All controls remain single-line (`whitespace-nowrap`) with WCAG AA contrast. Respect `prefers-reduced-motion` (except the intentionally slow continuous category marquee unless paused via hover/focus/press).

---

## 3. Existing Components & Reusable Functions

### Components (`src/components/`) — Always Reuse Before Creating New Ones
| Component | Responsibility |
| --- | --- |
| `AccessibleDialog.tsx` | Shared accessible modal/drawer shell with focus management, Escape handling, backdrop animation, and scroll reset |
| `BotanicalVisual.tsx` | `AtlasEmblem`, `BotanicalDivider`, `ResponsivePicture` (AVIF + WebP `srcSet`), and `OilImageFrame` (SKU framing + fallback palettes) |
| `CuratedShowcaseSections.tsx` | `HERO_SEO_HEADLINE`, `HeroTrustStrip`, and `CuratedHomepageSections` ("Shop by Type" 5 collections + "Best Sellers & Discovery" spotlighting the €39 Oil Discovery Set) |
| `BotanicalComparisonSection.tsx` | "Why AtlasBotany" sourcing/transparency block, Spa & Wholesale CTA, and 5-pair structured botanical comparison table |
| `ProductDetailModal.tsx` | Full product detail view (multi-angle gallery for non-oil SKUs, variant selector, INCI/origin/ritual/safety tabs, voice guide, cross-sell, and out-of-stock restock alert form) |
| `CartDrawer.tsx` | Shopping bag drawer with live shipping threshold progress, currency display, quantity controls, and order inquiry submission |
| `SavedDrawer.tsx` | Saved/favorite products drawer persisted in `localStorage` |
| `FavoriteButton.tsx` | Reusable heart toggle + `getFavoriteAnnouncement()` screen-reader helper |
| `MobileMenuDrawer.tsx` | Mobile navigation drawer with search, thumb-friendly 56px collection rows, use-area links, and language/currency selectors |
| `HarvestNewsletterBand.tsx` | Lightweight "Seasonal Moroccan Harvests & Botanical Guide" email capture band wired to `/api/newsletter` and analytics |
| `WholesaleModal.tsx` | B2B Spa & Wholesale inquiry modal (validates wholesale-eligible SKUs via `/api/wholesale-inquiry`) |
| `PolicyModal.tsx` | Shipping, returns, privacy, and sourcing policy dialogs |
| `AdvisorDrawer.tsx` | Catalog-bounded botanical Q&A drawer backed by `/api/advisor` |
| `ErrorBoundary.tsx` | React error boundary gracefully catching Firestore permission and runtime errors |
| `AccountDrawer.tsx` | Google Sign-In customer drawer for managing isolated private shipping PII (`users/{uid}/private/profile`) and tracking/cancelling Firestore orders |
| `AdminModal.tsx` | Lazy-loaded, strictly admin-only console for editing product prices/inventory (with immutable `inventoryLogs`), syncing catalog SKUs, updating orders, and delegating admin roles |
| `AtelierSection.tsx` | Lazy-loaded owner/media showcase (hidden from customers unless `SHOW_OWNER_NOTES=true`) |
| `SchemaDirectoryModal.tsx` | Lazy-loaded JSON-LD & endpoint inspector (owner-only flag) |

### Reusable Data & Utility Modules
- `src/data/catalog.ts` — `CATALOG` (39 SKUs), `CATALOG_BY_ID`, `getActiveCollections()`, `getActiveUseAreas()`, `getStartingPriceEur()`, `getSetValueEur()`, `getDisplaySetSavingsEur()`, `getCrossSellProducts()`, `isOilProduct()`, `isSetProduct()`, `migrateCartItems()`
- `src/data/assets.ts` — `imageUrl()`, `imageSrcSet()`, `SKU_IMAGE_BASES`, `EXTRA_GALLERY_BASES`, `MEDIA_IMAGE_BASES`, `ORIGIN_IMAGE_BASES`, `REFERENCE_PACKSHOT_IDS`
- `src/data/translations.ts` — `TRANSLATIONS`, `LANGUAGES`, `CURRENCY_RATES`, `formatPrice()`
- `src/data/translationsCatalog.ts` — `CATALOG_TRANSLATIONS` (collections, use areas, product kinds, Hammam ritual band, Our Atlas origins, extended FAQ)
- `src/utils/commerce.ts` — `FREE_SHIPPING_THRESHOLD_EUR` (`120`), `FLAT_SHIPPING_FEE_EUR` (`9.5`), `roundMoney()`, `calculateShippingEur()`, `priceOrderItems()`
- `src/utils/seoSchema.ts` — `CATALOG_LAST_UPDATED`, `buildProductSchema()`, `buildAtlasBotanyJsonLd()`
- `src/utils/analytics.ts` — `trackEvent(event, payload)`
- `src/utils/featureFlags.ts` — `isShowOwnerNotesEnabled()`
- `src/utils/ambientAudio.ts` & `src/utils/voiceNarration.ts` — WebAudio soundscape engine and multilingual spoken product/hero narration scripts

---

## 4. Multilingual Requirements (EN, FR, ES, DE, AR, ZH)

- **Supported Languages:** `en` (English), `fr` (French), `de` (German), `es` (Spanish), `zh` (Simplified Chinese), `ar` (Arabic).
- **Strict Key Parity (Tested):** Every leaf key in `TRANSLATIONS[lang]` and `CATALOG_TRANSLATIONS[lang]` must match `en` identically across all 6 languages.
- **Full Catalog Localization:** Every SKU in `CATALOG` must populate non-empty `name`, `subtitle`, `description`, `ritual`, `safetyNote`, and `benefits[]` in all 6 languages.
- **UI & Mobile Language Bar:** All 6 language buttons must fit cleanly inside the mobile viewport frame without hiding languages behind horizontal scroll or hover.
- **Typography Overrides:**
  - `zh` uses `"Noto Serif SC", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei"`.
  - `ar` uses `"Noto Naskh Arabic"` with relaxed line-height (`1.75` body / `1.35` display) and `letter-spacing: 0 !important`.
- **URL & Head Localization:** Active language is synced via `?lang=<code>`, reflected in `<html lang dir>`, `<link rel="alternate" hreflang="...">` (plus `x-default`), `og:locale`, and localized Schema.org JSON-LD.

---

## 5. Arabic RTL Support

- Selecting `ar` sets `<html lang="ar" dir="rtl">` both during SSR (`server.ts`) and client-side (`src/App.tsx`).
- **CSS Logical Properties Required:** Always use Tailwind logical spacing/alignment (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `border-s`, `border-e`) instead of physical `left`/`right` so layouts mirror cleanly.
- **Directional Icons & Animations:**
  - Flip directional arrows/chevrons in RTL with `rtl:rotate-180` and `rtl:motion-safe:group-hover:-translate-x-0.5`.
  - Reading progress bar mirrors via `origin-left rtl:origin-right`.
  - Slide-over drawers reverse entry keyframes under `html[dir="rtl"]` (`.animate-drawer-end` / `.animate-drawer-start`).
  - Category marquee reverses direction under `html[dir="rtl"]` (`atlas-category-marquee-rtl`).
- **Bidirectional Numbers & SKUs:** Wrap prices, SKU codes (`AB-01-50ML`), and numeric strings in `<bdi dir="ltr">…</bdi>` to prevent digit/currency scrambling inside RTL Arabic sentences.

---

## 6. E-Commerce Functionality & Business Rules

### Catalog Structure (39 Sequential SKUs)
- **Total SKUs:** `39` strictly sequential items (`No.01` through `No.39`, zero gaps, no duplicate IDs/slugs/numbers):
  - **Oils (`oils`, 24 items):** Carrier oils, botanical macerates, culinary pressings, and essential oils
  - **Floral Waters & Aloe (`floral_waters`, 4 items):** Damask Rose Water, Orange Blossom Water, True Aloe Vera Inner-Leaf Gel (`No.38`), True Aloe Vera & Rose Soothing Mist (`No.39`)
  - **Hammam Ritual (`hammam`, 3 items):** Jbel Rhassoul clay, Beldi black soap, woven Kessa glove
  - **Accessories (`accessories`, 3 items):** Atlas cedar wood comb, refillable amber glass dropper bottle, dried damask rosebuds
  - **Sets & Gifts (`sets`, 5 items):** Including the flagship **€39 Oil Discovery Set** (`oil-discovery-set`, 5 × 10 ml) and **Hammam Ritual Box** (`hammam-ritual-box`)
- **Removed SKU Guard:** `hammam-towel-fouta` was intentionally removed and must never reappear in catalog, APIs, or JSON-LD.
- **Empty Collections Auto-Hidden:** `getActiveCollections()` automatically omits collections with 0 items.

### Pricing, Currencies & Shipping
- **Authoritative Currency:** All prices are stored and calculated server-side in **EUR** (`priceEur`). USD (`1.09`) and MAD (`10.85`) are display-only estimates prefixed with `~`.
- **Shipping Rule (`src/utils/commerce.ts`):**
  - Subtotal `<= €0`: `€0.00`
  - Subtotal `< €120.00`: `€9.50` flat rate (EU & international)
  - Subtotal `>= €120.00`: **Free shipping (`€0.00`)**
- **Server-Side Pricing Authority:** `priceOrderItems()` ignores any client-supplied price, validates SKU + variant + `inStock` status, enforces quantity bounds (`1..50` per line, max `50` lines), and rejects out-of-stock items (e.g., `No.24 Laurel Leaf & Berry Oil`, `laurel-berry-leaf`, which sits at the end of its category with a "Notify me when restocked" email form).
- **Set Savings Rule:** Display savings only when set price is below component value (`getSetValueEur`), rounded to whole euros (`€5` on Oil Discovery Set; `€0` badge suppressed on Hammam Ritual Box).

### Product Compliance & Honesty Rules
- **Zero Fabricated Social Proof / Certifications:** Never add `rating`, `reviewCount`, `aggregateRating`, or unverified `certifications` (must remain `[]`). `damask-rose-water` must keep `pdoVerified: false`.
- **Exact Formulation & Safety Clarity:**
  - Essential oils must clearly state external dilution (`0.5–2%` in carrier oil).
  - Non-edible items (`rhassoul-clay`, `dried-damask-rosebuds`, `aloe-vera-inner-gel`, `aloe-vera-soothing-mist`) must keep `notForConsumption: true` and external-use-only safety notes.
  - No unsubstantiated medical claims in any language (enforced in `tests/audit.test.mjs`).
- **Honest Inquiry Backend Behavior:** `POST /api/order-inquiry` and `POST /api/wholesale-inquiry` must return **HTTP `503`** (`INQUIRY_BACKEND_UNCONFIGURED` / `WHOLESALE_BACKEND_UNCONFIGURED`) when their HTTPS webhook env vars are unset — never fake order confirmation.
- **Persistence & Firebase Collections:**
  - Local storefront preferences: cart (`atlasbotany_cart`, with `migrateCartItems()` legacy `oilId` support), saved favorites (`atlasbotany_saved`), and currency preference (`atlasbotany_currency`) persist in `localStorage`.
  - Authenticated Firestore persistence: live admin-controlled catalog overrides (`products/{productId}` + immutable `inventoryLogs/{logId}`), admin registry (`admins/{uid}`), split customer profile (`users/{uid}` non-PII + `users/{uid}/private/profile` isolated PII), and atomic orders (`orders/{orderId}` + `orders/{orderId}/items/{itemId}`). Signed-in verified Google users save orders directly to Firestore; guest checkouts continue using `/api/order-inquiry`.

---

## 7. SEO, GEO & Performance Requirements

### Technical SEO & Crawling
- **Semantic HTML5 Landmarks:** Both the React app and SSR crawler fallback HTML must emit `<header>`, `<main>`, `<article>`, and `<footer>`.
- **Strict Heading Hierarchy:** Exactly **one `<h1>`** per page, strictly **`H1`–`H3`** (zero `<h4>` tags in `src/App.tsx` or SSR fallback HTML).
- **Pre-Rendered Crawler HTML:** `server.ts` injects semantic, linkable HTML (`data-ssr-crawler-view="true"`) inside `<div id="root">` for `/`, `/shop/:collection`, `/need/:area`, and `/product/:slug` so bots that do not execute JavaScript read the full entity summary, collections, 5-row comparison table, catalog, Hammam ritual, and FAQ.
- **Metadata Caps:**
  - Unique `<title>` strictly `<= 60` characters (enforced in `server.ts`, `src/App.tsx`, and `tests/audit.test.mjs`).
  - Unique `<meta name="description">` strictly `<= 155` characters (word-boundary truncated via `fitMetaText()`).
  - Dynamic `<link rel="canonical">` and reciprocal `hreflang` tags controlled by `PUBLIC_SITE_URL` (e.g., `https://atlasbotany.com`), never leaking `.run.app`.
  - Complete Open Graph (`og:type`, `og:locale`, `og:image`, dimensions, alt), Twitter summary large image card, and custom SVG favicon (`/favicon.svg`).
- **Indexing & AI Discovery:**
  - `/robots.txt` explicitly allows `Googlebot`, `Bingbot`, `GPTBot`, `OAI-SearchBot`, `ChatGPT-User`, `ClaudeBot`, `anthropic-ai`, `PerplexityBot`, `Perplexity-User`, `Google-Extended`, `Applebot-Extended`, `DuckAssistBot`, and `Meta-ExternalAgent` (only disallowing `/api/media/`).
  - `/sitemap.xml` includes `<lastmod>` dates, multilingual alternates, all collections, use areas, 39 products, and `/llms.txt` + `/llms-full.txt`.
  - `PREVIEW_NOINDEX` defaults to `"false"` (indexable); set `PREVIEW_NOINDEX="true"` to pause indexing.

### Schema.org JSON-LD (`src/utils/seoSchema.ts`)
- Must emit valid `@graph` containing: `Organization` (with `logo` and `knowsAbout`), `Brand`, `WebSite` (with `SearchAction`), `WebPage` (with `SpeakableSpecification` and `dateModified`), `BreadcrumbList`, `ItemList` (39 products + 5 per-collection lists), `Product` + `Offer`/`AggregateOffer` (EUR prices & stock status), `Article` (`#botanical-guide-article`), `HowTo` (4-step Hammam ritual), and `FAQPage`.
- **Verified Photo Guard:** Never emit `Product.image` in JSON-LD while `verifiedPhoto === false`.

### GEO Content & Conversion UX
- **Entity Clarity in First 50 Words:** Homepage hero defines AtlasBotany, its 39 Moroccan single-origin categories, harvest terroirs, and INCI clarity immediately above the fold, paired with clear primary/secondary CTAs and `HeroTrustStrip`.
- **Answer-First Structure:** Question-shaped `<h2>` headings (`Why choose AtlasBotany…`, `How do Morocco’s core botanicals compare?`), standalone BLUF summaries, 5-pair comparison table, and a scannable 5-question core FAQ (expandable to all 10, no trailing period on `TRANSLATIONS.en.faq.heading`).
- **Analytics Hooks:** Use `trackEvent()` (`src/utils/analytics.ts`) on CTAs, collection selection, product views, add-to-cart, newsletter capture, restock alerts, wholesale triggers, and FAQ toggles.

### Performance Standards
- Preload the LCP hero image (`<link rel="preload" as="image" href="/images/hero-showcase-1200.webp" fetchpriority="high" />`).
- Use `ResponsivePicture` (AVIF + WebP `srcSet` at `400w`/`800w`/`1200w`), `loading="lazy"` on below-the-fold images (`eager` + `fetchPriority="high"` on hero LCP), `decoding="async"`, and explicit `width` + `height` on **every `<img>`** to prevent CLS.
- Lazy-load owner-only modules (`AtelierSection`, `SchemaDirectoryModal`); defer client-side JSON-LD regeneration via `requestIdleCallback`; update scroll progress bar imperatively via ref (zero scroll-triggered React re-renders).
- Keep total repository/workspace size safely under `250 MB`.

---

## 8. Security Requirements

- **Zero Exposed Secrets:** Never hardcode API keys, webhook URLs, or credentials in source files. Document optional env vars in `.env.example` only. `GEMINI_API_KEY` and all webhook URLs remain strictly server-side (`process.env`).
- **Input Validation & Escaping:**
  - Validate emails (`isValidEmail`), product IDs, variant sizes, and quantities on the server before processing.
  - Escape all dynamic values in SSR HTML with `escapeHtml()` and sanitize JSON-LD with `safeJsonLdString()` (`<` → `\u003c`).
  - Never use raw HTML injection (`dangerouslySetInnerHTML`) for untrusted content.
- **Rate Limiting & Abuse Protection:** Maintain sliding-window per-IP rate limits (`checkRateLimit`) on all `POST /api/*` routes, `1mb` JSON body limit, `app.disable('x-powered-by')`, idempotency caching on accepted order/wholesale webhooks, and strict `https://` validation on outbound webhook URLs and Gemini video download hosts (`generativelanguage.googleapis.com`).
- **Safe External Image Handling:** Include `referrerPolicy="no-referrer"` on `<img>` tags and avoid `window.alert` / `window.open` (iFrame-compatible UI dialogs only).
- **Owner-Only Gate:** Keep `SHOW_OWNER_NOTES="false"` in customer environments so internal verification notes and debug links are hidden by default.
- **Firestore Authorization & PII Isolation (`firestore.rules`):**
  - Default deny (`match /{document=**} { allow read, write: if false; }`) at top of ruleset.
  - All writes to `products/{productId}`, `products/{productId}/inventoryLogs/{logId}`, and `admins/{uid}` require `isAdmin()` (`email_verified == true` AND either bootstrapped owner email or verified `admins/{uid}` document).
  - Customer PII (`email`, `phone`, `address`) is isolated in `users/{uid}/private/profile`, accessible only to `isOwner(uid)` or `isAdmin()`.
  - `orders` `allow list` enforces `isAdmin() || resource.data.customerId == request.auth.uid`, order creation enforces `status == 'pending_confirmation'`, `adminNote == ''`, and atomic line-item creation via `getAfter()`, and order deletion is prohibited (`allow delete: if false`).

---

## 9. Image & Video Production Standards

### Photography & Visual Art Direction
- **Aesthetic:** Hyperrealistic natural-light botanical editorial photography matching Moroccan sunlit limestone, woven palm/linen textures, and transparent/amber apothecary glass. Never use flat clipart, generic stock icons, or low-detail placeholder illustrations.
- **Cooperative & Human Portraiture:** Respectful, documentary-natural lighting showing Moroccan women artisans working comfortably with warm, subtle, authentic expressions.
- **Honesty Flag (`verifiedPhoto`):** All AI-generated or concept studio visuals must retain `verifiedPhoto: false` in catalog data until replaced by verified photographs of physical production batches.

### Delivery & Format Pipeline
- Every product, origin, and hero visual lives in `/public/images/<base>-{400,800,1200}.{webp,avif}` and is registered in `src/data/assets.ts` (`SKU_IMAGE_BASES`, `EXTRA_GALLERY_BASES`, `ORIGIN_IMAGE_BASES`, `MEDIA_IMAGE_BASES`).
- Every `<img>` must have descriptive, localized `alt` text (or `alt=""` for purely decorative thumbnails adjacent to visible text), explicit `width` and `height`, and `loading="lazy"` (except above-the-fold LCP).
- **Video & Audio Generation:** Optional Atelier video (`gemini-omni-1.2-flash`, `16:9`, `6s`, `720p`), music (`lyria-4`), and Moroccan-accented voice narration (`gemini-3.8-flash-tts` with lite fallback + in-memory WAV cache) are invoked strictly through server-side `/api/media/*` endpoints with timeouts and rate limits.

---

## 10. Testing Requirements

Before completing any code change:
1. **Strict Type Check:** `npm run typecheck` (`npm run lint` → `tsc --noEmit` with `strict: true`) must pass with zero errors.
2. **ESLint & Prettier Checks:** Run `npm run lint:eslint`, `npm run lint:rules`, and `npm run format:check` to catch React/TS/rules issues and formatting drift.
3. **Production Build:** `npm run build` (`vite build`) must succeed cleanly.
4. **Automated Audit, Unit & Browser E2E Suites:**
   - `npm test` (`tests/audit.test.mjs`, `tests/firestore-rules.test.mjs`) — catalog, localization, compliance, JSON-LD, SSR, HTTP API, and Firestore rules/blueprint synchronicity.
   - `npm run test:unit` (`vitest.config.ts` → `tests/unit/**/*.test.ts`) — Vitest unit tests for catalog, pricing/shipping, multilingual packs, and currency formatting.
   - `npm run test:e2e` (`playwright.config.ts` → `e2e/storefront.spec.ts`) — Playwright desktop & mobile Chromium E2E tests covering homepage, product listings, product detail pages, cart, checkout, mobile navigation, language switching, and Arabic RTL.
   - `npm run test:all` — runs all Node, Vitest, and Playwright suites end-to-end.
   - Key verified invariants:
   - Identical leaf key sets across all 6 languages in `TRANSLATIONS` and `CATALOG_TRANSLATIONS`
   - 24 oils & 39 sequential catalog SKUs (`01`–`39`), full 6-language localization, pricing, set value math, cross-sell uniqueness, and compliance rules (`Middle Atlas` rhassoul, `Kelâat M’Gouna` rose, True Aloe `notForConsumption`, zero fake ratings/certs, no `hammam-towel-fouta`)
   - Valid Schema.org JSON-LD (`Organization` + `logo`, `WebSite`, `Article`, `HowTo`, `FAQPage`, 39 `Product` nodes, zero unverified `Product.image`)
   - Exact `€120` free-shipping threshold, server-side tamper-proof pricing, out-of-stock rejection, and legacy cart migration
   - SSR Arabic RTL injection, `hreflang`, custom favicon, `<title>` `<=60` chars, `<meta name="description">` `<=155` chars, semantic landmarks (`<header>`, `<main>`, `<article>`, `<footer>`), strict `H1`–`H3` (zero `<h4>`), and `PREVIEW_NOINDEX` override
   - Live HTTP tests for `/api/catalog.json`, `/api/products/:slug.json`, `/api/geo`, `/sitemap.xml` (`<lastmod>`), `/robots.txt`, `/llms.txt`, `/api/newsletter`, `/api/restock-notify`, JSON `404`s, and honest `503` responses on unconfigured order/wholesale webhooks
   - Firestore rules default-deny, `email_verified` admin gate, admin-only product/price/inventory writes, split PII isolation, owner-scoped order queries, atomic order items, and blueprint-to-rules synchronicity
4. **Add Tests for New Rules:** Any new SKU, compliance rule, SEO invariant, Firestore rule, or API endpoint must include a corresponding assertion in `tests/`.

---

## 11. Development Efficiency Rules

- **Inspect existing code before modifying it:** Read the target file section or symbol definition first so every edit matches actual types, tokens, and conventions.
- **Reuse existing components & utilities:** Never duplicate modals, drawers, image frames, pricing math, formatters, or analytics dispatchers when an existing module already solves the need.
- **Never rewrite entire files unnecessarily:** Make surgical, minimal edits to existing files; keep unrelated working code untouched.
- **Avoid duplicate dependencies:** Check `package.json` before adding any package; prefer built-in Web/Node APIs and existing dependencies (`lucide-react`, Tailwind v4, Express, Node test runner).
- **Make targeted changes:** Scope edits strictly to the user's request; do not refactor unrelated pages or redesign the visual system unless asked.
- **Avoid repeatedly analyzing unchanged files:** Rely on this `AGENTS.md` and targeted `grep` queries rather than re-reading unchanged modules on every task.
- **Never invent business data:** Never fabricate business addresses, legal registrations, organic/PDO/ISO certificates, COA numbers, prices, stock counts, or customer reviews/ratings. Keep unknown or pending details honestly labeled.
- **Ask before introducing paid services:** Do not integrate or provision paid APIs, third-party SaaS platforms, hosted databases, payment processors, or paid cloud infrastructure without explicit user approval.
- **Keep `AGENTS.md` updated:** Whenever catalog counts, routes, design tokens, components, integrations, or business rules change, update the relevant section of `AGENTS.md` in the same task.
