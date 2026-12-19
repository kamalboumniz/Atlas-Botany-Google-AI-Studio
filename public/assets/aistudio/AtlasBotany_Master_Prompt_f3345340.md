# AtlasBotany — Master Prompt for Google AI Studio (v3)

Copy everything below the line into Google AI Studio (Build mode) with the AtlasBotany project open.

---

## ROLE

You are a senior e-commerce product designer and senior React/TypeScript engineer. You are extending **AtlasBotany**, an existing, working, multilingual storefront for Moroccan botanical oils. Your job is to add new product lines **without making the site feel busier**. The site must stay calm, premium, editorial and very easy to browse on mobile and desktop.

Work carefully and incrementally. **Do not rewrite the app from scratch. Do not remove or break any existing feature, oil, translation, test, or server validation.**

## 1. CURRENT PROJECT (read before changing anything)

- Stack: React + TypeScript + Vite + Tailwind, served by an Express server (`server.ts`). Single-page app with sections: Hero → `#collection` → `#cooperative` → Atelier (`AtelierSection.tsx`) → `#faq` → footer.
- Data: `src/types.ts` defines `OilProduct`, `OilCategory` (`facial | hair | culinary | essential`), `OilVariant`, `CartItem { oilId, size, quantity, priceEur }`, `LocalizedText = Record<Language, string>`.
- Catalog: `src/data/oils.ts` merges `oilsPart1.ts` + `oilsPart2.ts` into `OILS` and `OILS_BY_ID` (24 oils).
- Commerce: `src/utils/commerce.ts` (`FREE_SHIPPING_THRESHOLD_EUR = 120`, `FLAT_SHIPPING_FEE_EUR = 9.5`, `priceOrderItems(requested, catalog)`), and server-side validation in `server.ts` (`POST /api/order-inquiry`, `POST /api/wholesale-inquiry`).
- UI components: `CartDrawer`, `ProductDetailModal`, `SavedDrawer`, `MobileMenuDrawer`, `AdvisorDrawer`, `WholesaleModal`, `PolicyModal`, `SchemaDirectoryModal`, `BotanicalVisual`.
- i18n: `src/data/translations.ts` — 6 languages: `en, fr, de, es, zh, ar` (Arabic is RTL).
- SEO: `src/utils/seoSchema.ts`; `PREVIEW_NOINDEX=true` must stay as is.
- Tests: `tests/audit.test.mjs`; CI in `.github/workflows/ci.yml`.
- Brand voice: "Good by nature. Beautiful by ritual." Simple, honest, close to nature, **no miracle claims**. Products carry `verificationNote` / `photoNote` when data or photos are not yet verified — keep using that pattern.

First, read these files and give me a short summary of the architecture and your implementation plan before coding.

### 1b. Before adding anything (Phase 0)
- The latest CI run on `main` is **failing**. Find out why (`npm run lint`, `npm test`, `npm run build`) and fix it first, without changing features. Never build new features on a red pipeline.
- The live site (atlasbotany.com) shows 4 oils priced in DH, while this repo has 24 oils with EUR base prices. Tell me which version this code represents and make sure prices in all 3 currencies (EUR, USD, MAD) are shown consistently using the existing currency switcher. Keep EUR as the single source-of-truth price; other currencies stay "estimated" as today.
- `translations.ts` is ~95 KB. To avoid accidental damage, put all **new** UI strings in a new file `src/data/translationsCatalog.ts` (same 6-language structure) and merge it into `TRANSLATIONS`. Do not reformat or rewrite the existing translations file.

## 2. GOAL

Turn AtlasBotany from an "oils only" shop into a focused **Moroccan botanical beauty & ritual** shop. Shoppers must be able to browse in the two ways real customers think:

- **By need:** Face · Hair · Body & Hammam (a product can belong to several — e.g. rhassoul is Face + Hair + Body).
- **By product type:** the 5 collections below.

Both views use the same products and the same filters, so there is no duplicated content.

The 5 product-type collections:

| Collection (nav label) | What it contains |
|---|---|
| **Oils** | All 24 existing oils, with the existing sub-filters (Facial, Hair, Culinary, Essential) |
| **Floral Waters** | Rose water, orange blossom water |
| **Hammam Ritual** | Rhassoul clay, beldi black soap, kessa glove |
| **Sets & Gifts** | Hammam Ritual Box, Oil Discovery Set, Gift Box |
| **Accessories** | Cedar wood comb, glass dropper, hammam towel (fouta), dried rosebuds |

## 3. NEW PRODUCTS (draft data — prices and specs are placeholders pending owner confirmation)

Create each with full content in all 6 languages: name, subtitle, short description, ritual (how to use), safety note, 3 benefits (sensory/practical only, never medical), keywords, region, variants, `verificationNote`, `photoNote`.

**Floral Waters**
1. **Damask Rose Water** — region: Kelaat M'Gouna, Dadès Valley (southern High Atlas). Variants: 100 mL €14, 250 mL €24. Note: Morocco has a protected designation of origin "Eau de rose de Kelaat M'Gouna-Dadès"; show the PDO badge **only if** a `pdoVerified: true` flag is set (default `false`, with a verificationNote "PDO documentation pending").
2. **Orange Blossom Water** — Variants: 100 mL €14, 250 mL €24. Region: "pending supplier confirmation".

**Hammam Ritual**
3. **Rhassoul Clay (Ghassoul)** — region: Jbel Rhassoul, Moulouya valley, Missour (Boulemane) — **Middle Atlas** (say so honestly; do not call it High Atlas). Fine powder. Variants: 200 g €16, 500 g €29. Safety: external use only, do not ingest, avoid eyes.
4. **Beldi Black Soap** — traditional olive-based paste. Variants: Natural 250 g €15, Natural 500 g €25, Eucalyptus 250 g €16. Safety: avoid eyes, rinse well, patch test.
5. **Kessa Exfoliating Glove** — one size €9. Accessory-style: care instructions instead of benefits claims.

**Sets & Gifts** (bundles of existing SKUs)
6. **Hammam Ritual Box** — black soap 250 g + rhassoul 200 g + kessa glove + argan oil 30 mL. Price €69. Show "Value €X · You save €Y", calculated automatically from component prices (never hard-coded).
7. **Oil Discovery Set** — 5 × 10 mL (argan, prickly pear, damask rose, jojoba, sweet almond — use the closest existing oil IDs). Price €39.
8. **Face Ritual Set** — rose water 100 mL + rhassoul 200 g + prickly pear oil 30 mL + argan oil 30 mL. Price €89.
9. **Hair Ritual Set** — rhassoul 200 g + rosemary or argan hair oil 30 mL (closest existing ID) + cedar wood comb. Price €49.
10. **Gift Box** — rose water 100 mL + argan 30 mL + dried rosebuds. Price €49. Option: add a gift message (max 200 characters) at checkout.

**Accessories**
11. **Atlas Cedar Wood Comb** — €19.
12. **Amber Glass Dropper Bottle** — 30 mL €6.
13. **Hammam Towel (Fouta)** — cotton, €29, 2 colours (sand, olive) as variants.
14. **Dried Damask Rosebuds** — 50 g €12. For bath and décor only — explicitly "not for consumption".

**Future-ready, but do NOT add yet:** body butters, handmade soaps, ready-made masks, hair masks, scrubs, lip balms, body mists, rosemary/lavender hydrosols, pure henna, sidr powder. These are formulated or regulated cosmetics that need a safety assessment and supplier documents first. Make the system ready for them (see section 4) but **do not create empty "coming soon" categories or pages** — a collection with zero products must be hidden automatically.

**Do not add:** stones/crystals, kohl, henna, food or tea products, or any certification (organic, ECOCERT, COSMOS, USDA, ONSSA) unless it is already verified in the data.

## 4. DATA MODEL (backward-compatible)

- In `src/types.ts`, introduce a generic product model:
  - `ProductKind = 'oil' | 'floral_water' | 'clay' | 'soap' | 'accessory' | 'set'`
  - `CollectionId = 'oils' | 'floral_waters' | 'hammam' | 'sets' | 'accessories'`
  - `UseArea = 'face' | 'hair' | 'body'` (Body includes hammam/bath).
  - `BaseProduct` (shared fields: id, number, slug, kind, collection, useAreas: UseArea[], weightGrams, wholesaleAvailable, region, variants, name, subtitle, description, ritual, safetyNote, benefits, keywords, imageArchetype, accentSwatch, featured, verificationNote, photoNote, verifiedPhoto).
  - `OilProduct extends BaseProduct` keeps **all current fields exactly as they are** (inci, extractionKey, category, keyCompounds, etc.).
  - `SetProduct extends BaseProduct` adds `components: { productId: string; size: string; quantity: number }[]`.
  - `CatalogProduct = OilProduct | GeneralProduct | SetProduct`.
- Create `src/data/catalog.ts` exporting `CATALOG`, `CATALOG_BY_ID`, `COLLECTIONS` (id, order, localized label, localized one-line description, hero image), `USE_AREAS`, and helpers `getStartingPriceEur`, `getSetValueEur`.
- Collections and use areas must be **config-driven**: adding a future collection (e.g. "Body Butters") should only require adding data, not changing components. Hide any collection or use area that has no products.
- Assign `useAreas` to the existing 24 oils from their current `category` (facial → face, hair → hair; essential and culinary oils get no use area unless clearly relevant) and to every new product.
- `weightGrams` is stored now for future weight-based shipping, but **keep the current flat €9.50 / free over €120 rule unchanged**.
- Put new products in `src/data/floralWaters.ts`, `src/data/hammam.ts`, `src/data/sets.ts`, `src/data/accessories.ts`. Keep `oils.ts` and the `OILS` export working so nothing else breaks.
- Cart: generalize to `productId` but keep reading old `oilId` items from localStorage (migration on load) so existing saved carts and saved items don't break.
- Server: `priceOrderItems` and `server.ts` must validate against the **full `CATALOG`**, including stock, sizes, set prices, the €120 free-shipping rule, and max quantities. Prices must always be computed server-side, never trusted from the client.

## 5. NAVIGATION & INFORMATION ARCHITECTURE (the most important part)

Goal: a visitor finds any product in **2 taps or fewer**.

- **Desktop header:** keep it minimal — `Shop ▾ · Rituals · Our Atlas · Journal · FAQ` + search, saved, bag. No more than 5 top-level nav items (a long menu with 9 items like "Face Care, Hair Care, Body Care, Hammam, Oils, Sets, Origins, Journal…" is exactly what we want to avoid).
- **"Shop ▾" mega-menu** with 3 calm columns: **Shop by need** (Face · Hair · Body & Hammam) · **Shop by type** (the 5 collections, each with a small image and one-line description) · **Featured** (one image card: "The Hammam Ritual Box", plus "Best sellers" and "New" links).
- **"Rituals"** opens the sets: Hammam Ritual, Face Ritual, Hair Ritual, Discovery Set, Gift Box.
- **Mobile menu (`MobileMenuDrawer`):** collections as large, thumb-friendly rows with a small image (min 48 px tap height), then secondary links. Search at the top.
- **Shop section (`#collection` → rename visible title to "The Collection"):**
  - Row 0: a small segmented control "Need: All · Face · Hair · Body" (combines with the chips below).
  - Row 1: collection chips (All · Oils · Floral Waters · Hammam Ritual · Sets & Gifts · Accessories), horizontally scrollable on mobile with snap, sticky under the header while scrolling the grid.
  - Row 2: sub-filters appear **only** for Oils (Facial · Hair · Culinary · Essential) — reuse the current `activeCategory` logic.
  - Keep search and sort; search must cover all products in the current language.
  - Show result count and a clear "Clear filters" action. Keep the current empty state.
- Filters combine (e.g. Need = Hair + Type = Oils). Keep it to **max 2 rows of filters visible at once** on mobile; put sort and the Oils sub-filters behind a single "Filter & sort" button on screens under 640 px.
- **Deep links:** each collection, use area and product gets a shareable URL hash (e.g. `#/shop/hammam`, `#/product/damask-rose-water`) that opens the right filter or the product modal, supports the browser back button, and closes the modal on back.
- **Footer:** add the 5 collections under "Shop".

## 6. HOMEPAGE FLOW (add at most 2 new sections — keep it airy)

1. Hero (keep the current design and message).
2. **NEW — "Shop by ritual"**: 4 large image tiles — Face Ritual · Hair Ritual · The Hammam Ritual · Gifts. One line of text each, the whole tile is clickable, subtle hover zoom (respect `prefers-reduced-motion`).
3. The Collection (existing grid, now with collection chips).
4. **NEW — "The Hammam Ritual" editorial band**: a calm, full-width section showing the 4 steps (Black soap → Kessa → Rhassoul → Argan oil) as numbered steps with small images, ending with one button "Shop the Ritual Box".
5. Cooperative section (existing) — extend it to "Our Atlas": a simple visual of origins (Dadès roses, Moulouya clay, Atlas argan) as 3 cards. No map library needed.
6. Atelier, Journal, FAQ (existing). Add 4 FAQ items: rose water vs. orange blossom water; how to use rhassoul; how to use black soap and kessa; what's inside each set.

## 7. PRODUCT CARDS & PRODUCT PAGE (ProductDetailModal)

- **Cards:** identical layout across all collections — 4:5 image, collection label (small caps), name, one-line subtitle, "from €X", save heart, quick "Add" button. **Maximum one badge per card** (priority: Set savings → New → Best seller). No clutter.
- **Product modal / page:** gallery → name → price → variant selector (pill buttons) → quantity → "Add to bag" (sticky at the bottom on mobile) → tabs or accordions: *Description · How to use (ritual) · Origin · Safety & care*. Oils keep their existing technical blocks (INCI, extraction, key compounds); other kinds show only fields that make sense for them — never show empty fields.
- **Sets:** show a "What's inside" list with small thumbnails linking to each component, and the automatically calculated "You save €Y".
- **Cross-sell:** a "Complete your ritual" row with **max 3** related products (rules: rose water ↔ rhassoul ↔ argan; black soap → kessa → Ritual Box; any oil → glass dropper + Discovery Set). Never show the same product twice.

## 7b. ADVISOR, WHOLESALE & SAVED ITEMS

- **AdvisorDrawer / `POST /api/advisor`:** update the advisor's product knowledge to the full `CATALOG` (not only oils), so it can recommend rose water, rhassoul, sets, etc. It must follow the same rules: no medical claims, mention patch testing, and only recommend products that exist and are in stock. Product names in answers should link to the product modal.
- **WholesaleModal / `POST /api/wholesale-inquiry`:** allow selecting any product with `wholesaleAvailable: true` (oils, floral waters, rhassoul, black soap). Validate server-side.
- **SavedDrawer:** saving and un-saving must work for every product type.

## 8. CART (CartDrawer)

- Free-shipping progress bar: "You're €X away from free shipping" → "Free shipping unlocked" at €120.
- One small "Add to your ritual" suggestion (max 2 items) below the cart lines.
- Gift message field only when the Gift Box is in the cart.
- Keep the honest behaviour: no fake order success when the webhook is not configured.

## 9. VISUAL DESIGN RULES (keep it attractive)

- Keep the current palette (`#181816` ink, `#E4E0D8` lines, warm neutrals), fonts (`font-display` for headings) and spacing scale. Give each collection a subtle accent colour from the same earthy family (rose, clay, olive, sand, cedar) used only for small details (chip dot, label), never full backgrounds.
- Generous white space, max 3–4 product cards per row on desktop, 2 on mobile.
- Imagery: **every image must follow section 9b (Hyperrealistic Photography Standard) — no exceptions.**
- Motion: subtle fades and 150–250 ms transitions only. Respect `prefers-reduced-motion`.

## 9b. HYPERREALISTIC PHOTOGRAPHY STANDARD (MANDATORY — APPLIES TO EVERY IMAGE FROM NOW ON)

**This is a strict, non-negotiable rule.** Every image you add or generate from now on — product shots, collection tiles, mega-menu thumbnails, homepage sections, ritual steps, "Our Atlas" origin cards, set "What's inside" thumbnails, journal covers, banners and placeholders — **must look like a real photograph taken by a professional commercial photographer with a real camera.** Realism is the top priority, above creativity or decoration.

If an image does not clearly look like a real photograph, it is **rejected** and must be regenerated. Do not use a lower-quality image "for now".

### What every image must look like
- **Hyperrealistic, photographic, true to life.** It must be impossible to tell it apart from a real studio or location photo shoot for a premium natural-beauty brand (editorial quality, like high-end cosmetics or Kinfolk/Aesop-style photography).
- **Real camera look:** shot on a full-frame camera (e.g. Canon EOS R5 / Sony A7R V), 50 mm, 85 mm or 100 mm macro lens, f/2.8–f/8, natural depth of field with soft, realistic background blur, sharp focus on the product.
- **Real light:** soft natural daylight from a window or diffused softbox, gentle realistic shadows, natural reflections on glass. No flat, glowing, over-saturated or "magic" light.
- **Real materials and textures:** visible grain on linen, pores and veins in stone, wood grain on the cedar comb, fine powder texture of rhassoul, the glossy paste of black soap, condensation or clarity of rose water in glass, real fibers of the kessa glove and fouta.
- **True colours:** colours must match the real product — rhassoul is soft grey-brown/taupe, beldi black soap is dark olive-brown, rose water is clear (not pink), orange blossom water is clear, dried damask rosebuds are muted pink with natural imperfections. **Never exaggerate or invent colours.**
- **Natural imperfections:** small irregularities, natural petals, slight fabric creases — real life is not perfect.
- **Props (minimal, authentic, Moroccan):** Atlas stone, tadelakt or zellige surfaces, linen, cedar wood, terracotta, copper hammam bowl (tassa), fresh or dried damask roses, orange blossoms, argan leaves. Max 2–3 props per image; the product is always the hero.
- **Lifestyle / ritual images:** if people appear (hands applying clay, a hammam scene), they must look like real people with realistic skin texture, natural hands with correct anatomy (5 fingers), modest and respectful styling, no faces needed — hands and details are preferred.
- **Locations (for "Our Atlas" and ritual sections):** real-looking landscapes — the Dadès valley rose hedges, High Atlas villages and terraces, the Moulouya valley — photographed like documentary/travel photography, never fantasy or painted.

### Strictly forbidden
- Illustrations, drawings, watercolour, vector, flat design, cartoon, anime, 3D render, CGI, clay render, "digital art", painterly or dreamy fantasy styles.
- Plastic-looking, waxy or overly smooth surfaces; HDR glow; neon or over-saturated colours; fake bokeh balls; lens flares used as decoration.
- AI artifacts: warped or melted shapes, impossible reflections, duplicated objects, bottles with wrong proportions, extra/missing fingers, distorted hands.
- **Invented text, logos or labels on products.** Packaging must have either **no label (blank, clean glass/kraft packaging)** or the **real AtlasBotany label** if a real label file is provided. Never generate gibberish text.
- Any image suggesting a medical effect (before/after skin, "glowing transformation").
- Stock-photo clichés (spa candles everywhere, stones stacked with orchids).

### Consistency across the whole site
- One coherent "AtlasBotany photo shoot" look: same warm, neutral, natural-light mood; same background family (warm stone, linen, sand tones); same camera height for product shots (slight 15–30° angle or straight-on), **4:5 crop for product cards**, 16:9 or 3:2 for banners, 1:1 for thumbnails.
- The product is centred with generous negative space so cards look calm and aligned in the grid.
- Colour-grade all images the same way (natural, slightly warm, soft contrast). New images must sit naturally next to the existing oil photos; if an existing image looks clearly less realistic than the new standard, **list it for me** (do not delete it).

### Required shots per new product
1. **Hero packshot** (4:5) — product alone on warm stone/linen, natural light.
2. **Texture/detail macro** — e.g. rhassoul powder and paste, black soap texture, rose water drops on skin or glass.
3. **Ritual/in-use shot** — hands using the product in a realistic hammam or bathroom setting.
4. For sets: a **flat-lay of the full set** showing every component exactly as listed in "What's inside" (no extra items that are not included).

### Prompt template to use for every generated image
> "Hyperrealistic professional product photograph of [exact product, real colour, real packaging: blank amber glass bottle / kraft pouch / clear glass bottle], placed on [warm beige Atlas stone / natural linen / tadelakt surface], with [1–2 authentic props], soft natural window daylight from the left, gentle realistic shadows, shot on a full-frame camera with a [85 mm / 100 mm macro] lens at f/4, shallow depth of field, true-to-life colours, fine natural textures, editorial premium natural-beauty brand photography, 4:5 vertical, no text, no logo, no illustration, no 3D render."

Negative prompt / avoid list for every image: "illustration, drawing, painting, cartoon, 3D render, CGI, plastic, waxy, oversaturated, HDR, neon, text, letters, logo, watermark, distorted hands, extra fingers, warped bottle, duplicate objects, fantasy".

### Quality check before an image is accepted
For every image, check and confirm: (1) looks like a real photo at full size and on mobile; (2) correct real colours; (3) no text/logo artifacts; (4) correct product shape and proportions; (5) correct anatomy if hands appear; (6) matches the site's light and colour grade; (7) file optimised (WebP/AVIF, < 150 KB for cards). Regenerate anything that fails.

### Honesty rule (still applies)
Generated photorealistic images are **illustrative**, not real batch photos. Keep `verifiedPhoto: false` and a `photoNote` (in all 6 languages) on every product that uses a generated image, until I replace it with a real photograph of the actual product. Every image needs meaningful `alt` text in all 6 languages describing what is shown.

## 10. PERFORMANCE, ACCESSIBILITY, SEO

- Images: convert to WebP/AVIF with responsive `srcset`, `loading="lazy"` below the fold, explicit width/height to avoid layout shift. Current JPGs are ~650 KB each — target < 150 KB per card image.
- Targets: LCP < 2.5 s on mobile, CLS < 0.1, no new heavy libraries.
- Accessibility: WCAG 2.1 AA contrast, keyboard navigation for mega-menu, chips, modal and drawers, visible focus states, correct `aria` labels, focus trap in dialogs (reuse `AccessibleDialog`).
- RTL: check every new component in Arabic (mirrored layouts, chip scroll direction, icons).
- SEO: extend `seoSchema.ts` with `Product` / `Offer` schema for new products using only verified data; `ItemList` per collection; keep `PREVIEW_NOINDEX` behaviour unchanged.

## 11. CONTENT & COMPLIANCE RULES

- Tone: short, calm, honest sentences. Describe texture, scent and ritual — never "cures", "treats", "heals", "anti-aging", "detox" or any medical claim.
- Every cosmetic product gets: "For external use only. Patch test before first use. Avoid contact with eyes."
- Rhassoul and rosebuds: "Do not ingest" / "Not for consumption".
- No organic or PDO claims unless verified in data. Use `verificationNote` for anything pending.
- All new text must exist in **all 6 languages** in `translations.ts` or the product data — no hard-coded English strings in components.

## 12. QUALITY GATE (must pass before you finish)

1. CI is green on GitHub. `npm run lint`, `npm test` and `npm run build` pass. Extend `tests/audit.test.mjs` to check: every product has all 6 languages, every variant has a price, set prices are below component value, server pricing rejects unknown IDs/sizes, old `oilId` carts migrate correctly, every product has at least one `useArea` or is an accessory/set, collections with zero products are hidden, and the advisor endpoint only receives products that exist.
2. All 24 existing oils still display, filter, add to cart and price exactly as before.
3. Manual check on a 375 px mobile width and a 1440 px desktop in `en` and `ar`: nav, mega-menu, chips, product modal, cart, deep links and back button all work.
4. No console errors and no layout shift when images load.
5. Every new image passes the 9b quality check (hyperrealistic, true colours, no text artifacts, consistent look). Give me a table listing each image, where it is used, and confirmation that it passed.

## 13. HOW TO DELIVER

Work in these phases and **stop after each phase** to show me a summary of changed files and what to check:

0. **Phase 0:** Fix the failing CI, confirm the currency/price setup, create `translationsCatalog.ts`.
1. **Phase 1:** Data model + catalog + server validation + cart migration (no visual change yet).
2. **Phase 2:** Navigation (header, mega-menu with "by need" + "by type", mobile menu, need filter, collection chips, deep links).
3. **Phase 3:** New products, product cards, product modal, sets and cross-sell.
4. **Phase 4:** Homepage sections ("Shop by ritual", "The Hammam Ritual", "Our Atlas"), FAQ, cart upgrades, advisor and wholesale updates.
5. **Phase 5:** Translations review, performance, accessibility, SEO schema, tests.

At the end, give me: a list of all images that still need a real photograph of the actual product, a list of all placeholder data I must confirm (prices, suppliers, PDO documents, photos), and any decision you made that I should review.
