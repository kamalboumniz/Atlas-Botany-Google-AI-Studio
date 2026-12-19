# AtlasBotany — Fix & Photography Prompt for Google AI Studio (v2)

Copy everything below the line into Google AI Studio (Build mode) with the AtlasBotany project open.

---

## ROLE AND RULES

You are a senior React/TypeScript engineer and a senior e-commerce art director working on the existing AtlasBotany project.

**Global rules (apply to every task below):**
- Change **only** what is listed in this prompt. Do not redesign, rename or remove anything else.
- Keep all 6 languages working (`en`, `fr`, `de`, `es`, `zh`, `ar`, with Arabic RTL). Every new or changed text must be added in all 6 languages.
- Keep `npm run lint`, `npm test`, `npm run build` and GitHub CI green. Update tests when a task changes the expected result.
- Keep the honesty rules: no medical claims, no unverified certifications, `verifiedPhoto: false` + `photoNote` on generated images.
- Every image must follow the **Hyperrealistic Photography Standard** (section 9b of the Master Prompt). Short version: it must look like a real photograph taken by a professional commercial photographer with a real camera — real glass, real light, real textures, true colours. No illustration, 3D render, CGI or plastic look.
- Work in the order below. After each task, report: files changed, and what I should check.

---

## TASK 1 — Remove the Hammam Towel (Fouta) product completely

I do not want to sell towels.

1. Delete the product `hammam-towel-fouta` (No. 32) from `src/data/accessories.ts`.
2. Remove every reference to it:
   - `src/data/catalog.ts` (lines that list `'hammam-towel-fouta'`, including the cross-sell rules near the `product.id === 'hammam-towel-fouta'` branch).
   - `src/data/assets.ts` (the `hammam-towel-fouta` image entry). Delete the image file `hammam_fouta_towels_1797641078814.jpg`.
   - `src/data/sets.ts`: the Hammam Ritual Box benefit "Pairs easily with the Sand or Olive fouta towel" in all 6 languages. Replace it with: "Pairs easily with Damask Rose Water after the bath" (translate into all 6 languages).
   - `src/data/translationsCatalog.ts`: menu descriptions in all 6 languages. `bodyDesc` becomes "Black soap, kessa, rhassoul & body oils". `accessoriesDesc` becomes "Cedar comb, amber dropper & rosebuds".
   - SEO schema, sitemap, `llms.txt` / `llms-full.txt`, `/api/catalog.json`, the advisor's product list, the wholesale product list and any FAQ text that mentions the fouta or the towel.
3. **Cart and saved items:** if a visitor's localStorage cart or saved list contains `hammam-towel-fouta`, remove it silently on load without crashing.
4. Keep product numbering stable. Do not renumber other products.
5. Update the tests: the catalog now has **37 products** (not 38). Add a test that `hammam-towel-fouta` does not exist anywhere in `CATALOG`, schema output or the API.

**Done when:** searching the whole `src`, `public`, `server.ts` and `tests` folders for "fouta" or "towel" returns no product references.

---

## TASK 2 — Homepage texts still describe an "oils only" shop

1. Hero button "Explore the 24 oils" → **"Explore the collection"**.
2. Hero stats: replace "24 Botanical SKUs" and "Carriers · Macerates · Essentials" with values **computed from `CATALOG` and `COLLECTIONS`** (never hard-coded): e.g. "37 products" and "5 collections: Oils · Floral Waters · Hammam Ritual · Sets & Gifts · Accessories".
3. Headline: replace "Liquid Gold of the Atlas. Crafted to Awaken Your Glow." with **"Good by nature. Beautiful by ritual."** Sub-headline: "Botanical oils, floral waters and hammam rituals from Morocco — simple, honest and close to nature."
4. Update `seoTitle` and the meta description to match the full catalog.
5. FAQ: replace "Are all 24 AtlasBotany products pure cold-pressed oils?" with "What does AtlasBotany sell?" and answer it for the full catalog.
6. Do all of the above in all 6 languages.

**Done when:** no visible text on the site says "24 oils", "24 products" or "Liquid Gold".

---

## TASK 3 — Make the collection grid shorter

Right now, "All" renders every product at once (about 12,000 px of page on desktop and 17,000 px on mobile).

1. Show **12 products** first.
2. Below the grid, add a button: "Show more (X remaining)". Each click shows 12 more.
3. Keep the count line, e.g. "Showing 12 of 37".
4. Changing a filter, search or sort resets to the first 12 products.
5. Deep links to a product must still open it even if the product isn't in the first 12.
6. Keep the browser's Back button working.

---

## TASK 4 — Fix the desktop "Shop" mega-menu closing on click

**Bug:** `onMouseEnter={() => setMegaOpen(true)}` opens the menu, then `onClick={() => setMegaOpen(prev => !prev)}` closes it straight away. A normal mouse click therefore closes the menu.

**Fix:**
- On click, **open** the menu (`setMegaOpen(true)`). Only toggle it closed if it was already open **before** the hover. A simple way: ignore the click toggle for 300 ms after a hover-open.
- Close the menu on: Escape, a click outside, a second click on "Shop", choosing a link, or the mouse leaving the header + panel area (with a 150 ms delay so it doesn't flicker).
- Keyboard: Enter or Space opens the menu and moves focus to the first link. Tab moves through the links. Escape closes the menu and returns focus to "Shop".
- Keep `aria-expanded` correct at all times.

---

## TASK 5 — Collection links must scroll to the products

`#/shop/sets` (and every `#/shop/...` link) filters the grid but leaves the page at the top.

- After a collection or use-area filter is applied from a deep link, the mega-menu, the mobile menu, the footer or "Shop by ritual", **smooth-scroll to `#collection`**, offset by the sticky header height.
- Use an instant scroll if the visitor has `prefers-reduced-motion`.

---

## TASK 6 — Hide owner/developer notes from customers

Add an environment flag `SHOW_OWNER_NOTES` (default `false`, documented in `.env.example` and the README).

When `false`, do **not** show any of these on the public site:
1. Owner/developer notes inside product modals, e.g. "Owner to confirm whether box ships with 30 mL, 50 mL, or 100 mL…" and "Sourced region stated accurately as Middle Atlas (not High Atlas)…".
2. The "Product JSON-LD" link in product modals.
3. The footer column "Machine readable index" (/llms.txt, /api/catalog.json, /api/schema.json). Keep the files and endpoints working, but remove the visible links.
4. The homepage section "Optional media tools — Audio guides and creative previews / Generate clip (requires billing-enabled key)".

Instead, customers see only short, friendly notes. Example: "Photo for illustration — final product photo coming soon." Keep the warm, honest tone, in all 6 languages.

When `true`, show everything as it is today, so I can still review it.

---

## TASK 7 — Fix set contents and savings

1. **Hammam Ritual Box:** it must contain **Cosmetic Argan Oil 30 mL**, not the 100 mL variant.
   - Add a `30 ml` variant to `cosmetic-argan` with price **€16**, and mark it with a `verificationNote` ("price pending owner confirmation").
   - Use that variant in the box and recalculate "Value" and "You save" automatically.
2. **Savings display:** always round "You save €X" and the "Save €X" badges to **whole euros** (e.g. "Save €5", never "Save €4.93"). Never show a saving below €3; hide the badge in that case.
3. For every set, check that the "What's inside" list, the component prices and the set photo show **exactly the same items**. Fix any difference.

---

## TASK 8 — New photography for all product images

This is the most important task. Read all of it before generating any image.

### 8.1 Rules for every product photo (no exceptions)
- **Hyperrealistic, professional product photography:** full-frame camera look (85 mm or 100 mm macro, f/4–f/5.6), soft natural window daylight, gentle real shadows and true colours. Warm beige Atlas stone or natural linen surface. The same mood and colour grade as the rest of the site. 4:5 vertical crop.
- **Real materials:**
  - Bottles must be **real clear or amber glass**, showing real thickness, real reflections and refraction, a visible liquid level and a correct glass dropper with a natural rubber bulb or metal cap.
  - They must **never** look like plastic, resin or a 3D render.
- **Composition (important — the price badge sits on the right of the card):**
  - **Left 40% of the frame:** the matching natural ingredient(s), placed on the stone next to the bottle.
  - **Centre:** the bottle or product, slightly left of centre, fully visible and sharp.
  - **Right 35% of the frame, and especially the bottom-right corner:** keep it **empty** — only soft background and surface, with no ingredient, no prop, no part of the label.
  - Keep a 6% safe margin on every edge, and keep the top-left corner calm (that's where the "New/Save" badge sits).
- **Ingredients must be real and botanically correct** (see the table in 8.4): fresh or dried, with natural imperfections, at a realistic scale next to the bottle. Use 1–3 ingredient elements, never a pile of props. Do not use the word "organic" anywhere on labels or in captions unless the certification is verified.

### 8.2 The AtlasBotany label (every bottle, jar, pouch and box)
Every product must clearly show the **AtlasBotany** brand and **what is inside**. The label layout, from top to bottom:
1. The AtlasBotany leaf logo + the word **"AtlasBotany"** (serif font, like the site's display font).
2. The **English name** of the product (as in the table).
3. **Directly below it: the Arabic name** of the ingredient(s) (exact text from the table, right-to-left, correct Arabic letter joining).
4. The size (e.g. "30 ml", "200 g").

Label style: cream/off-white textured paper label, thin dark-ink typography, minimal and premium, centred on the front of the bottle and following its curve.

### 8.3 How to make the label text perfect (required method)
Image models often produce wrong or broken letters, especially in Arabic. Therefore:
1. **Generate the photo with a blank cream label** on the bottle (no text at all).
2. **Add the label text afterwards with real fonts**, using a build script (e.g. `scripts/apply-labels.mjs` with `sharp` + SVG text):
   - Use a serif font for English (e.g. Cormorant Garamond) and a high-quality Arabic font (e.g. **Amiri** or **Noto Naskh Arabic**). Fonts must be bundled locally with the correct licence (OFL).
   - Apply a slight perspective and cylindrical curve so the text follows the bottle.
   - Use a "multiply" blend with a tiny blur (0.3 px) and a faint shadow so the ink looks printed on paper, not floating.
3. Keep the label positions per image in a JSON config (`scripts/label-positions.json`) so labels can be regenerated when names change.
4. If you use the Gemini image model to place text directly instead, you must **compare every letter** with the table. Any wrong, missing or invented letter = reject and redo with method 2.
5. **Zoom check at 200%:** Arabic must read exactly as the table, right-to-left, with no broken or disconnected letters. English must have no spelling mistakes.

### 8.4 The 24 oils — ingredients and label text

| No. | Product id | English label name | Arabic label text (below English) | Natural ingredient(s) on the LEFT of the bottle |
|---|---|---|---|---|
| 01 | prickly-pear-seed | Prickly Pear Seed Oil | التين الشوكي | 2 ripe prickly pear fruits (one halved, showing seeds) and a small cactus pad |
| 02 | cosmetic-argan | Argan Oil | زيت الأركان | Whole argan fruits and cracked argan nuts showing pale kernels |
| 03 | damask-rose-elixir | Damask Rose–Infused Argan Oil | أركان · الورد الدمشقي | Argan kernels and fresh pink damask rose petals + one rosebud |
| 04 | pomegranate-seed | Pomegranate Seed Oil | الرمان | A split pomegranate showing red seeds, plus a few loose seeds |
| 05 | wild-rosehip | Rosehip Oil | ثمر الورد | A small cluster of red-orange rosehips on a twig |
| 06 | saffron-argan | Saffron-Infused Argan Oil | أركان · الزعفران | A small pinch of deep-red saffron threads on a little dish + argan kernels |
| 07 | nigella-black-seed | Black Seed Oil | حبة البركة | A small heap of black nigella seeds and a dried nigella seed pod |
| 08 | rosemary-essential | Rosemary Essential Oil | إكليل الجبل | 2–3 fresh rosemary sprigs |
| 09 | sweet-almond | Sweet Almond Oil | اللوز الحلو | Whole almonds in shell and a few shelled almonds |
| 10 | castor-cold-pressed | Castor Seed Oil | الخروع | A few speckled castor seeds and one green castor leaf |
| 11 | amla-argan-hair | Amla-Infused Argan Hair Oil | أركان · الأملج | 3 green amla (Indian gooseberry) fruits + argan kernels |
| 12 | culinary-argan | Roasted Argan Oil | زيت الأركان المحمص | Darker roasted argan kernels in a small clay dish |
| 13 | high-phenolic-olive | Early-Harvest Olive Oil | زيت الزيتون | A small branch with green olives and silver olive leaves |
| 14 | organic-sesame | Sesame Seed Oil | السمسم | A small heap of pale sesame seeds and a dried sesame pod |
| 15 | wild-walnut | Walnut Oil | الجوز | Whole walnuts and one cracked walnut showing the kernel |
| 16 | moroccan-neroli | Neroli Essential Oil | زهر النارنج | Fresh white bitter-orange blossoms on a twig with glossy leaves |
| 17 | atlas-cedarwood | Atlas Cedarwood Essential Oil | أرز الأطلس | A piece of Atlas cedar wood, a cedar cone and a small needle sprig |
| 18 | organic-verbena | Lemon Verbena Essential Oil | اللويزة | Fresh lemon verbena sprigs with long, narrow leaves |
| 19 | wild-thyme-zaatar | Wild Thyme Essential Oil | الزعتر البري | Small bundle of wild thyme sprigs with tiny flowers |
| 20 | blue-tansy | Blue Tansy Essential Oil | التانسي الأزرق | Yellow button flowers of *Tanacetum annuum* (yellow, not blue) |
| 21 | eucalyptus-globulus | Eucalyptus Essential Oil | الكاليبتوس | Blue-green eucalyptus leaves and one eucalyptus seed capsule |
| 22 | wild-lavender | Wild Lavender Essential Oil | الخزامى البرية | Fresh *Lavandula stoechas* flower heads with purple "bunny-ear" bracts |
| 23 | organic-chamomile | Moroccan Chamomile Essential Oil | البابونج المغربي | Small daisy-like Moroccan chamomile (*Ormenis mixta*) flowers |
| 24 | laurel-berry-leaf | Laurel Oil | الغار | A bay laurel sprig with glossy leaves and dark laurel berries |

Notes:
- Keep the liquid colours true to each oil: argan is golden, roasted argan is deeper amber, rosehip is orange-red, blue tansy is deep blue, black seed is dark amber-brown and the essential oils are mostly pale yellow. Essential oils sit in **amber glass** bottles (15–30 ml) with a dropper or orifice reducer. Carrier oils can sit in clear or amber glass.
- The size on the label is the **smallest variant** of each product (as in the catalog data).

### 8.5 New products — re-shoot them (they currently look basic and plastic, with no brand)

| No. | Product | Packaging to show (real materials) | English label name | Arabic label text | Ingredients/props on the LEFT |
|---|---|---|---|---|---|
| 25 | Damask Rose Water | Clear **glass** spray bottle with a metal mist pump, liquid perfectly clear | Damask Rose Water | ماء الورد الدمشقي | Fresh pink damask roses and a few petals |
| 26 | Orange Blossom Water | Clear **glass** bottle with a cork or metal cap, liquid perfectly clear | Orange Blossom Water | ماء زهر البرتقال | Fresh white orange blossoms on a twig |
| 27 | Rhassoul Clay | **Amber glass jar** with a wooden lid (or a kraft paper pouch with a printed label), plus a small ceramic bowl of dry grey-brown clay powder | Rhassoul Clay | الغاسول | Raw rhassoul clay flakes/pieces next to the jar |
| 28 | Beldi Black Soap | **Amber glass jar** with a wooden lid, open, showing the glossy dark olive-brown paste, plus a small wooden spatula | Beldi Black Soap | الصابون البلدي | Black olives and a small olive branch |
| 29 | Kessa Exfoliating Glove | Real woven kessa glove (dark grey texture visible) with a sewn **woven fabric tag** reading "AtlasBotany" | Kessa Glove | الكيسة | A small copper hammam bowl (tassa) — no ingredients |
| 30 | Atlas Cedar Wood Comb | Real cedar wood comb with **"AtlasBotany" laser-engraved** on the handle | Atlas Cedar Comb | مشط أرز الأطلس | A small piece of cedar wood and a cedar cone |
| 31 | Amber Glass Dropper Bottle | Empty amber glass bottle with a glass dropper and a small cream label: "AtlasBotany · Refillable 30 ml" (it is sold **empty**, so no ingredient name) | Refillable Bottle | قارورة قابلة لإعادة التعبئة | None — show it empty, with clean light through the glass |
| 33 | Dried Damask Rosebuds | Kraft paper pouch with a printed cream label + a small ceramic bowl of rosebuds | Dried Damask Rosebuds | براعم الورد الدمشقي | Loose dried rosebuds with natural imperfections |

**Sets (34–38):** show a premium rigid **kraft or cream gift box with "AtlasBotany" embossed or printed on the lid** plus the set name in English and Arabic. Show only the items that are really inside, each with its own AtlasBotany label from the tables above. Keep the right 35% of the frame clear. Arabic set names:
- Hammam Ritual Box — صندوق طقس الحمام
- Oil Discovery Set — مجموعة اكتشاف الزيوت (5 small 10 ml amber vials, each with a mini label showing the English + Arabic names from table 8.4)
- Face Ritual Set — مجموعة طقس الوجه
- Hair Ritual Set — مجموعة طقس الشعر
- Gift Box — صندوق الهدية

### 8.6 Extra shots per new product
For each product in 8.5, also create:
1. A **texture/detail macro**, e.g. rhassoul powder turning into a paste, black soap texture, rose water mist droplets on glass.
2. A **ritual/in-use** photo with realistic hands (correct anatomy, natural skin texture, no faces) in a hammam or bathroom setting.

Show them as a small gallery in the product modal: thumbnails on desktop and swipe on mobile. Card images always use the main packshot.

### 8.7 Images to review and replace
The hero image and the "Moroccan courtyard showcase" image look more stylised and saturated than the new realistic photos, and their labels contain generated text.
- Regenerate both following 8.1–8.3, using the real AtlasBotany label method.
- Keep the old files in a `legacy/` folder (not shipped), so I can compare them.

### 8.8 Photo quality checklist (reject and redo if any point fails)
1. It looks like a real photo at 100% and 200% zoom.
2. The bottles are real glass, not plastic.
3. The ingredients are on the LEFT and botanically correct.
4. The right 35% and the bottom-right corner are empty.
5. The English and Arabic label text matches the tables exactly, and the Arabic reads right-to-left with correct joining.
6. "AtlasBotany" is visible on every product.
7. The colours are true to the product.
8. Hands, if present, are anatomically correct.
9. The light and colour grade are the same as the rest of the site.

At the end, give me a table listing every image: product, file, where it is used, and pass/fail for each of the 9 checks.

---

## TASK 9 — Optimise all images

- The current images are about 37 MB in total, with JPGs of 650 KB–1.2 MB and no WebP.
- Convert all images to **WebP** (and AVIF if easy) at 400, 800 and 1200 px widths.
- Serve them with `<picture>`/`srcset` and `sizes`, explicit `width`/`height` and `loading="lazy"` below the fold. Keep `fetchpriority="high"` on the hero image only.
- Target size: **under 150 KB** per card image and under 300 KB for the hero.
- Keep the original high-resolution files outside the shipped bundle (e.g. `assets-src/`).

---

## TASK 10 — Cart thumbnails

In the cart drawer and the "Add to your ritual" rows, the "Preview" badge covers the small thumbnails, and texts like "100 mL reference shot" are cut off.
- Hide all image badges on thumbnails smaller than 80 px.
- Thumbnails use the 400 px WebP version.

---

## TASK 11 — Node version

The tests fail on Node 22.14 with `Unknown file extension ".ts"`, because TypeScript type stripping is only on by default from Node 22.18.
- Set `"engines": { "node": ">=22.18.0" }` in `package.json`.
- Update the README requirement to Node 22.18+.
- Pin `node-version: '22.18'` (or later 22.x) in `.github/workflows/ci.yml`.

---

## FINAL DELIVERY

When all tasks are done, give me:
1. The list of changed and added files.
2. Screenshots at **375 px (mobile)** and **1440 px (desktop)**, in **English and Arabic**, of:
   - the homepage hero,
   - the first row of the product grid,
   - the open "Shop" mega-menu,
   - one oil product modal (e.g. Argan Oil),
   - one new product modal (e.g. Rhassoul Clay),
   - the cart.
3. The image quality table from Task 8.8.
4. A list of everything I still need to confirm: prices, suppliers, real photos and certifications.
