# AtlasBotany — AI Studio Image Prompt Pack

**Companion to:** `atlasbotany-photo-realism-audit.html`
**Scope:** the 26 photos flagged 🔴 re-generate or 🟠 improve (plus one file to delete).
**Goal:** every regenerated photo reads as an ultrarealistic editorial photograph, carries the **AtlasBotany** wordmark prominently with the English + Arabic product name beneath it, lives inside the website's art direction, and **changes nothing about page weight, layout or PageSpeed 100**.

---

## 0 · Quick start (Google AI Studio)

1. Open **Google AI Studio** → **Create prompt** → use a Gemini image model (`Gemini 2.5 Flash Image`, aka "Nano Banana", for **EDIT** prompts — attach the current image; use **Imagen** or the same Gemini image model without an attachment for **NEW** prompts).
2. Paste the **Universal Style Block** (§3) first, then a blank line, then **one** prompt from §8 or §9.
3. Set the **aspect ratio** stated in that prompt's header. Ask for the largest size available (2K if offered). One image per prompt.
4. Run the **Acceptance Checklist** (§11). If a single letter is wrong, re-roll the same prompt — only use Photoshop for cleanup after that.
5. Export exactly per **§7 (Performance Contract)**: same basenames, same aspect ratio, 400 / 800 / 1200 in **webp + avif**, each file no larger than the file it replaces. Drop into `/images/`. No HTML/CSS/JS changes.

> **File → action map at a glance:** 6 × NEW set/product scenes (🔴) · 4 × EDIT label-only + 1 × EDIT cleanup (🟠) · 9 × NEW prop/botanical shots (🟠) · 3 × NEW gallery “ritual” frames (🟠) · 3 × NEW editorial scenes (🟠) · 1 × delete (`concept-mockup-1200.webp`).

---

## 0.1 · Example assembly (what one complete prompt looks like)

> **Universal Style Block (§3)** … “no watermark, no captions, no UI.”
>
> **Prompt (R1):** Open kraft-brown gift box on a sunlit travertine slab in a Moroccan riad courtyard, a linen runner and three dried rosebuds beside it; the lid stands behind the box. Inside, a linen insert holds five 10 ml clear-glass dropper vials in a row with matte black caps, each filled with its true oil colour, left to right: pale gold, pale yellow-green, golden amber, deep orange-amber, pale straw. The box lid carries a cream paper label reading exactly: “AtlasBotany” / “Oil Discovery Set” / “مجموعة اكتشاف الزيوت” / “5 × 10 ml”. Each vial has a tiny cream label with “AtlasBotany” above its English name, in this order: “Cosmetic Argan Oil”, “Prickly Pear Seed Oil”, “Damask Rose–Infused Argan Oil”, “Rosehip Oil”, “Sweet Almond Oil”. Warm side light, clean natural shadows, no rainbow or prism light patch on the stone, no extra words.
>
> **Avoid (§4):** blurry text, misspelled text, gibberish lettering, pseudo-Arabic, … JPEG artefacts.

---

## 1 · Non-negotiables (every result)

| # | Rule |
|---|------|
| 1 | **Ultrarealistic** — reads as a real DSLR photograph at 100% zoom: true material micro-texture (stone pores, glass thickness, paper fibre, oil meniscus), natural asymmetry, real light physics. No CG sheen, no plastic plants, no painted light. |
| 2 | **Brand visible** — `AtlasBotany` is the largest, first, perfectly legible text on the label. **One word** — the live site logotype is `AtlasBotany`. Never `ATLAS BOTANY` (two words), never `ATLASBOTANY` (all caps), never `Atlas Botany`. |
| 3 | **English name → Arabic name under it** — the exact product name, then its exact Arabic name below (right-to-left), then the net size. Nothing else on the label. |
| 4 | **On-DNA** — same quiet Moroccan riad / hammam world, same palette, same natural light, same honest tone. No clichés (no camels, no belly dancers, no fantasy palaces), no badges, no price, no extra claims. |
| 5 | **Performance-safe** — same filename, same aspect ratio, same or smaller file size, same 6 derivatives. Never touch `hero-showcase-*` (it is the LCP element). |

**The exact label lock-up (top → bottom, centred):**

```
AtlasBotany        ← wordmark: one word, capital A + B only, largest line, dark olive #2A3423
<English name>     ← exactly as in the prompt
<الاسم العربي>     ← exactly as in the prompt, right-to-left
<net size>         ← e.g. 30 ml · 200 g · 5 × 10 ml
```

- Optional: one small hand-drawn line-art sprig above the wordmark (same emblem on every label). If unsure, omit it — **never** a different per-product icon.
- Label stock: warm cream matte uncoated paper (#F1E7D0), soft straight edges, subtly curved with the bottle; tiny contact shadow. No gold foil, no box borders.
- Type: wordmark in a Cormorant-Garamond–like humanist serif (the site's display face); English name in the same serif at ~60 % size (or Plus Jakarta Sans); Arabic in a Noto-Naskh–style face; size line in small letter-spaced sans caps.
- **Sets:** bilingual lock-up goes on the **box lid** (`AtlasBotany` / `Set name EN` / `Set name AR` / `piece count`). Component jars/vials carry `AtlasBotany` + English name + size; add Arabic only where the label height allows — never squash it into nonsense.
- **Size shown on the photo must match the catalogue's first variant** (given in each prompt), not "from" price.

---

## 2 · Brand DNA (what "on-DNA" means)

- **Positioning:** an independent Moroccan botanical house — single-origin, transparent, honest, never exaggerated. Brand line: **“Good by nature. Beautiful by ritual.”**
- **Origins (use the right terroir language):** argan — Taroudant, Souss-Massa · prickly pear — Aït Baâmrane, Anti-Atlas · Damask rose — Kelâat M'Gouna, Dadès Valley · rhassoul — Jbel Rhassoul, Moulouya Valley, Middle Atlas · olive — Ourika Valley · saffron — Taliouine · rosehip — Ifrane · eucalyptus — Maâmora Forest · wild lavender — Oulmès Plateau · neroli — Fez & Meknès · atlas cedar — Azrou · verbena — Marrakech Valley · thyme — High Atlas · chamomile — Rif Mountains · sesame — Tadla-Azilal · walnut — Azilal.
- **Palette (site hex):** warm off-white `#FDFCF9` · dark olive ink `#2A3423` · deep green `#23301B` · old gold / brass `#8B6B3E` · sand gold `#D4B475` · sage `#BAC6B0` · pale sage `#EEF2EA` · near-black `#181D15`.
- **Materials & motifs:** travertine stone, lime plaster, zellige tile, mashrabiya lattice, carved Atlas cedar, hammered copper, brass, terracotta, natural linen.
- **Light & mood:** warm natural side light (window or soft morning sun), gentle directional shadows, calm, unhurried, editorial; shallow depth of field only; generous negative space; no glossy advertising gloss.
- **Typography (site):** Cormorant Garamond (display serif) · Plus Jakarta Sans (body) · IBM Plex Mono (small labels).
- **Photo rules:** one hero product per frame; props are the *actual* plant — accurate species, accurate parts; the product is clean and unbranded-elsewhere; no people in product photos.

---

## 3 · Universal Style Block — paste this first, in every prompt

> Ultrarealistic editorial product photograph for AtlasBotany, an independent Moroccan botanical house — “Good by nature. Beautiful by ritual.” Full-frame camera, 50–85 mm lens, natural window light or soft morning sun from the left, gentle directional shadows, true-to-life colour, subtle film grain, natural shallow depth of field. Quiet Moroccan riad or hammam setting: warm travertine cream, lime plaster, zellige tile, carved cedar, mashrabiya lattice, brass, copper, terracotta, linen; honest and uncluttered. One hero product centred on a stone slab with a few botanically accurate props of the plant actually named. Clear or amber apothecary glass with a black dropper cap; cream matte uncoated-paper label with crisp, correctly spelled typography in this order: wordmark “AtlasBotany” (one word, largest line, always clearly visible), then the English product name, then the Arabic product name below it (right-to-left), then the net size. Nothing else printed on the label. Perfect micro-realism: paper fibre, glass thickness, oil meniscus, stone pores. No AI artefacts: no misspelled or melted letters, no extra fingers, no plastic-looking fruit or leaves, no impossible reflections, no prism or rainbow flares, no glowing halos, no floating objects, no oversaturation, no watermark, no captions, no UI.

---

## 4 · Negative block — append to every prompt

> Avoid: blurry text, misspelled text, gibberish lettering, pseudo-Arabic, mirrored Arabic, extra words on the label, badges, price tags, watermarks, other brand logos, melted glass, asymmetric bottle defects, duplicate labels, duplicated props, plastic fruit, waxy petals, wrong botanical species, extra fingers, fused hands, malformed hands, uncanny faces, airbrushed skin, HDR glow, rainbow prism flare, lens-flare streaks, floating objects, fake bokeh, oversaturated colours, cartoon, illustration, 3D render, CGI, low resolution, JPEG artefacts.

---

## 5 · Wordmark note (read once)

The live site spells the brand **`AtlasBotany`** (one word, capital A + capital B). This pack standardises every label to that spelling because four different wordmarks across the catalogue is the biggest "AI" tell. If you deliberately prefer two words, change it in **one** place only (the lock-up above) — do not mix spellings between photos.

---

## 6 · Prompt index

| # | Asset (basename) | SKU | Mode | Aspect → master | Peak KB ceiling 400 / 800 / 1200 |
|---|------------------|-----|------|-----------------|----------------------------------|
| R1 | `oil-discovery-set` | No.34 | NEW | 3:4 → 1200×1607 | 42 / 125 / 154 |
| R2 | `face-ritual-set` | No.35 | NEW | 3:4 | 56 / 151 / 185 |
| R3 | `hair-ritual-set` | No.36 | NEW | 3:4 | 53 / 140 / 171 |
| R4 | `gift-box` | No.37 | NEW | 3:4 | 47 / 123 / 150 |
| R5 | `organic-verbena` | No.18 | NEW | 3:4 | 36 / 97 / 116 |
| R6 | `atlas-cedarwood` | No.17 | NEW | 3:4 | 42 / 111 / 133 |
| A1 | `cosmetic-argan` | No.02 | **EDIT** | 3:4 | 25 / 72 / 91 |
| A2 | `nigella-black-seed` | No.07 | **EDIT** | 3:4 | 36 / 96 / 114 |
| A3 | `wild-walnut` | No.15 | **EDIT** | 3:4 | 41 / 109 / 131 |
| A4 | `wild-thyme-zaatar` | No.19 | **EDIT** | 3:4 | 43 / 113 / 133 |
| A5 | `organic-sesame` | No.14 | NEW | 3:4 | 44 / 116 / 138 |
| A6 | `pomegranate-seed` | No.04 | NEW | 3:4 | 38 / 105 / 123 |
| A7 | `moroccan-neroli` | No.16 | NEW | 3:4 | 43 / 109 / 129 |
| A8 | `organic-chamomile` | No.23 | NEW | 3:4 | 41 / 116 / 138 |
| A9 | `wild-lavender` | No.22 | NEW | 3:4 | 34 / 93 / 110 |
| A10 | `eucalyptus-globulus` | No.21 | NEW | 3:4 | 40 / 103 / 122 |
| A11 | `amber-glass-dropper-bottle` | No.31 | NEW | 4:5 | 11 / 37 / 45 |
| A12 | `hammam-ritual-box` | No.33 | NEW | 3:4 | 25 / 77 / 114 |
| A13 | `aloe-vera-inner-gel` | No.38 | NEW | 3:4 | 29 / 83 / 101 |
| A14 | `wild-rosehip` | No.05 | EDIT (optional) | 3:4 | 47 / 123 / 147 |
| A15 | `orange-blossom-water_ritual` | No.26 gallery | NEW | 4:5 | 18 / 55 / 65 |
| A16 | `damask-rose-water_ritual` | No.25 gallery | NEW | 4:5 | 17 / 56 / 70 |
| A17 | `kessa-exfoliating-glove_ritual` | No.29 gallery | NEW | 3:4 | 22 / 65 / 99 |
| A18 | `origin-dades` | Origin | NEW | 3:2 → 1200×806 | 40 / 145 / 294 |
| A19 | `origin-argan` | Origin | NEW | 3:2 → 1200×806 | 38 / 141 / 288 |
| A20 | `cooperative-press` | Craft | NEW | 16:9 → 1200×671 | 27 / 93 / 176 |
| X1 | `concept-mockup-1200.webp` | — | **delete** | — | — |

---

## 7 · Performance Contract — keeps the site fast and PageSpeed 100

> Read this before exporting. The audit's number-one risk to PageSpeed is **re-encoding bigger files**. These rules make a regression impossible.

**The site's existing mechanics (no code change needed):** every artwork is requested as `/images/{basename}-{400|800|1200}.{webp|avif}` from a `<picture>` with `srcset` + `sizes` and fixed `width`/`height`. Overwriting the same basenames updates the page automatically.

1. **Never rename files.** Reuse the exact basename (e.g. `cosmetic-argan-800.webp`).
2. **For each edited basename, produce all 6 files**: `-400.webp`, `-800.webp`, `-1200.webp`, `-400.avif`, `-800.avif`, `-1200.avif`.
3. **Keep the exact aspect ratio of the file you replace** (listed in each prompt header). Do not change to a new ratio — the `width`/`height` attributes are hard-coded, so a new ratio would cause layout shift (CLS).
4. **Byte ceiling = the current file size** at each width (table §6). If your export is larger, lower quality, don't grow the dimensions, and re-encode.
   - Suggested WebP: quality 78–82, `-m 6`, metadata stripped (`cwebp -q 80 -m 6 -metadata none in.png -o out.webp`).
   - Suggested AVIF: quality 50–55, `avifenc --min 20 --max 32 -q 55 in.png out.avif`.
   - Target ceilings in practice: **400 ≤ ~45 KB · 800 ≤ ~120 KB · 1200 ≤ ~190 KB** (some assets have tighter budgets — use §6).
5. **Master size:** generate once at ≥1200 px on the long edge (1200×1607 for 3:4, 1200×1500 for 4:5, 1200×806 for 3:2, 1200×671 for 16:9). Downscale with Lanczos; no sharpening halos. If AI Studio returns 1024 px, upscale to target with a clean resampler (or set 2K output).
6. **Never touch the hero**: `hero-showcase-1200.*` is the LCP element on the homepage — leave it, and don't add preloads. `courtyard-showcase`, `origin-moulouya` and the 35 passing assets also stay untouched.
7. **No new requests, no new fonts, no new above-the-fold images.** Nothing is added to the HTML. Total page weight after the swap should be **equal or lower**.
8. **Delete** `/images/concept-mockup-1200.webp` (only a 1200 webp exists; 400/800/AVIF are 404 and it's not referenced in the current bundle).
9. After upload: re-run `https://pagespeed.web.dev/analysis/` on the homepage + one product page. Expected: Performance 100, LCP unchanged (hero untouched), CLS 0 (same ratios), Total Byte Weight ≤ before.
10. **Data side:** in the catalogue data, flip `verifiedPhoto` to `true` for the finished SKUs (all 39 are currently `false`). Also fix the alt texts (§12).

---

## 8 · 🔴 Re-generate prompts (6)

> Copy §3 (Style Block) → blank line → the prompt below → optional §4 (Negative block). Set the aspect ratio from the heading.

### R1 · `oil-discovery-set` — Oil Discovery Set · No.34
**Mode:** NEW · **Aspect:** 3:4 (→ 1200×1607) · **Ceiling:** 42 / 125 / 154 KB

> Open kraft-brown gift box on a sunlit travertine slab in a Moroccan riad courtyard, a linen runner and three dried rosebuds beside it; the lid stands behind the box. Inside, a linen insert holds five 10 ml clear-glass dropper vials in a row with matte black caps, each filled with its true oil colour, left to right: pale gold, pale yellow-green, golden amber, deep orange-amber, pale straw. The box lid carries a cream paper label reading exactly: “AtlasBotany” / “Oil Discovery Set” / “مجموعة اكتشاف الزيوت” / “5 × 10 ml”. Each vial has a tiny cream label with “AtlasBotany” above its English name, in this order: “Cosmetic Argan Oil”, “Prickly Pear Seed Oil”, “Damask Rose–Infused Argan Oil”, “Rosehip Oil”, “Sweet Almond Oil”. Warm side light, clean natural shadows, no rainbow or prism light patch on the stone, no extra words.

### R2 · `face-ritual-set` — Face Ritual Set · No.35
**Mode:** NEW · **Aspect:** 3:4 · **Ceiling:** 56 / 151 / 185 KB

> Open kraft gift box on a travertine table in a riad courtyard, a potted palm softly behind; natural kraft crinkle paper inside. Four pieces, all labels exactly four lines: a clear 100 ml spray bottle — “AtlasBotany” / “Damask Rose Water” / “ماء الورد الدمشقي” / “100 ml”; a clear glass jar of grey-brown rhassoul clay chunks — “AtlasBotany” / “Rhassoul Clay” / “طين الغاسول” / “200 g”; an amber dropper bottle of pale yellow-green prickly pear seed oil — “AtlasBotany” / “Prickly Pear Seed Oil” / “زيت بذور التين الشوكي” / “30 ml”; an amber dropper bottle of golden argan oil — “AtlasBotany” / “Cosmetic Argan Oil” / “زيت الأركان التجميلي” / “50 ml”. Box lid reads exactly: “AtlasBotany” / “Face Ritual Set” / “مجموعة طقس الوجه” / “4-Piece Set”. A wooden spoon and three pink rosebuds rest on the stone. No other text, no “POIDS NET”, no invented sizes.

### R3 · `hair-ritual-set` — Hair Ritual Set · No.36
**Mode:** NEW · **Aspect:** 3:4 · **Ceiling:** 53 / 140 / 171 KB

> Open kraft gift box on a travertine bench in a riad courtyard, olive tree softly behind. Three pieces: a clear glass jar of rhassoul clay chunks — “AtlasBotany” / “Rhassoul Clay” / “طين الغاسول” / “200 g”; an amber dropper bottle of golden-green oil — “AtlasBotany” / “Amla-Infused Argan Hair Oil” / “زيت الأركان المنقوع بالأملج للشعر” / “50 ml”; a wide-tooth Atlas cedar wood comb with a small neat engraving “AtlasBotany” on its spine. Box lid reads exactly: “AtlasBotany” / “Hair Ritual Set” / “مجموعة طقس الشعر” / “3-Piece Set”. One rosemary sprig on the stone. All Arabic correctly spelled and right-to-left; no “Atlas Botany” two-word split.

### R4 · `gift-box` — Gift Box · No.37
**Mode:** NEW · **Aspect:** 3:4 · **Ceiling:** 47 / 123 / 150 KB

> Open kraft gift box on a travertine ledge in a sunlit riad courtyard, a stone fountain and orange tree softly blurred behind. Inside: a clear 100 ml spray bottle — “AtlasBotany” / “Damask Rose Water” / “ماء الورد الدمشقي” / “100 ml”; an amber 50 ml dropper bottle of argan oil — “AtlasBotany” / “Cosmetic Argan Oil” / “زيت الأركان التجميلي” / “50 ml”; a kraft stand-up pouch with a clear window of pink dried rosebuds — “AtlasBotany” / “Dried Damask Rosebuds” / “براعم الورد الدمشقي المجفف” / “Kelâat M'Gouna · 50 g”. Box lid reads exactly: “AtlasBotany” / “Gift Box” / “صندوق الهدية”. A coil of twine and a few rosebuds beside the box. Spell “Kelâat M'Gouna” exactly; no 50 ml rose water.

### R5 · `organic-verbena` — Lemon Verbena Essential Oil · No.18
**Mode:** NEW · **Aspect:** 3:4 · **Ceiling:** 36 / 97 / 116 KB

> A 15 ml clear-glass dropper bottle of pale lemon-yellow essential oil on a travertine slab in a sunlit riad arcade, terracotta pots softly blurred. Props: two fresh sprigs of lemon verbena (Aloysia citrodora) — whorls of three to four narrow, pointed, lance-shaped bright-green leaves on thin stems, optional tiny pale-lilac flower spike; no broad palmate leaves. Label reads exactly: “AtlasBotany” / “Lemon Verbena Essential Oil” / “زيت اللويزة العطري” / “15 ml”. Clean background, no white smudge or ghost shapes, warm window light, natural shadows.

### R6 · `atlas-cedarwood` — Atlas Cedarwood Essential Oil · No.17
**Mode:** NEW · **Aspect:** 3:4 · **Ceiling:** 42 / 111 / 133 KB

> A 30 ml amber dropper bottle of golden oil on a travertine ledge in a riad arcade, carved cedar door softly behind. Props: a small rectangular block of pale reddish Atlas cedar wood with fine straight grain, a curl of cedar shaving, and two cedar sprigs bearing short stiff blue-green needles in tight tufts around an upright barrel-shaped cone — Cedrus atlantica, not pine, no long paired needles, no woody pine cone. Label reads exactly: “AtlasBotany” / “Atlas Cedarwood Essential Oil” / “زيت أرز الأطلس العطري” / “30 ml”.

---

## 9 · 🟠 Improve prompts (20)

### A1 · `cosmetic-argan` — Cosmetic Argan Oil · No.02 — **EDIT**
**Attach** the current `/images/cosmetic-argan-800.webp`. **Aspect:** 3:4 · **Ceiling:** 25 / 72 / 91 KB

> Edit this photograph. Keep the bottle, brass collar, black bulb dropper, argan kernels, leafy sprig, stone ledge, plaster wall, light and shadows exactly as they are. Replace the whole label text with exactly four lines, top to bottom: “AtlasBotany” (one word — remove the space) / “Cosmetic Argan Oil” / “زيت الأركان التجميلي” / “30 ml”. Remove “ATLAS BOTANY”, “PURE ARGAN OIL”, “Cold-Pressed. Handcrafted in Morocco” and “100ml e 3.4fl oz”. Cream matte paper, crisp correct spelling, no other words.
>
> **Fresh variant (if not attaching):** a glass dropper bottle with brass collar and black bulb, pale golden argan oil, on a travertine ledge against a tan lime-plaster wall; two argan kernels and a leafy argan twig; warm window light; same label text; 3:4.

### A2 · `nigella-black-seed` — Black Seed (Nigella) Oil · No.07 — **EDIT**
**Attach** the current `nigella-black-seed-800.webp`. **Aspect:** 3:4 · **Ceiling:** 36 / 96 / 114 KB

> Edit this photograph. Keep the bottle, amber oil, bowl of black seeds, scattered seeds, stone sill, courtyard arch and light unchanged. Replace the label text with exactly four lines: “AtlasBotany” (one word) / “Black Seed (Nigella) Oil” / “زيت حبة البركة (النيجيلا)” / “100 ml”. Remove the two-word “ATLAS BOTANY” wordmark; no other text changes.

### A3 · `wild-walnut` — Walnut Kernel Oil · No.15 — **EDIT**
**Attach** the current `wild-walnut-800.webp`. **Aspect:** 3:4 · **Ceiling:** 41 / 109 / 131 KB

> Edit this photograph. Keep the bottle, amber oil, walnut halves, shells, stone sill, white courtyard and light unchanged. Replace the label text with exactly four lines: “AtlasBotany” (one word) / “Walnut Kernel Oil” / “زيت الجوز” / “100 ml”. Remove the two-word “ATLAS BOTANY” wordmark; no other text changes.

### A4 · `wild-thyme-zaatar` — Wild Thyme Essential Oil · No.19 — **EDIT**
**Attach** the current `wild-thyme-zaatar-800.webp`. **Aspect:** 3:4 · **Ceiling:** 43 / 113 / 133 KB

> Edit this photograph. Keep the bottle, amber oil, flowering thyme sprigs, stone slab, wooden window frame and courtyard light unchanged. Replace the label text with exactly four lines: “AtlasBotany” (one word, serif) / “Wild Thyme Essential Oil” / “زيت الزعتر البري العطري” / “15 ml”. Remove “ATLASBOTANY” caps and remove “15 ml / 0.5 fl oz” and “Essential Oil | Product of Morocco” — nothing else on the label.

### A5 · `organic-sesame` — Sesame Seed Oil · No.14
**Mode:** NEW · **Aspect:** 3:4 · **Ceiling:** 44 / 116 / 138 KB

> A 100 ml clear-glass dropper bottle of honey-gold sesame oil on a travertine ledge in a sun-drenched riad courtyard, potted plants and a yellow arcade softly blurred. Props: a terracotta bowl filled with small, flat teardrop sesame seeds 2–3 mm long, uniform pale cream; a few seeds scattered on the stone; one sesame stem with small seed capsules. Label reads exactly: “AtlasBotany” / “Sesame Seed Oil” / “زيت السمسم” / “100 ml”. Seed scale must be true; no oversized oat-like or pine-nut-like seeds; no all-caps wordmark.

### A6 · `pomegranate-seed` — Pomegranate Seed Oil · No.04
**Mode:** NEW · **Aspect:** 3:4 · **Ceiling:** 38 / 105 / 123 KB

> A 30 ml clear-glass dropper bottle of golden-amber pomegranate seed oil on a pale travertine block in a riad courtyard, an arched corridor blurred behind. Beside it, a ripe pomegranate broken open naturally: leathery deep-red rind with irregular torn edge, pale cream pith membranes, translucent ruby arils clustered in their real compartments, a few loose arils on the stone. Label reads exactly: “AtlasBotany” / “Pomegranate Seed Oil” / “زيت بذور الرمان” / “30 ml”. Natural wet highlights, no plastic-glossy uniformity.

### A7 · `moroccan-neroli` — Neroli Essential Oil · No.16
**Mode:** NEW · **Aspect:** 3:4 · **Ceiling:** 43 / 109 / 129 KB

> A 15 ml clear-glass dropper bottle of pale neroli oil on a travertine block in a riad loggia, a real bitter-orange tree softly blurred behind. Props: one ripe bitter orange with dimpled, porous peel and one glossy dark-green leaf; two white five-petalled orange-blossom flowers with thin, slightly translucent petals and yellow anthers, plus a bud. Label reads exactly: “AtlasBotany” / “Neroli Essential Oil” / “زيت النيرولي العطري” / “15 ml”. No plastic-smooth orange, no thick waxy petals, no cartoon fruit dots in the tree.

### A8 · `organic-chamomile` — Moroccan Chamomile Essential Oil · No.23
**Mode:** NEW · **Aspect:** 3:4 · **Ceiling:** 41 / 116 / 138 KB

> A 15 ml clear-glass dropper bottle of pale golden chamomile oil on a weathered travertine block in a quiet riad. Props: a loose bunch of Moroccan chamomile (Ormenis mixta) — daisy-like flower heads with white ray florets, gently domed golden-yellow discs and finely divided, feathery green leaves on slender stems; no rosemary-like needles. Label reads exactly: “AtlasBotany” / “Moroccan Chamomile Essential Oil” / “زيت البابونج المغربي العطري” / “15 ml”. Soft window light, calm pale-plaster background with one terracotta pot; flowers varied in size and angle.

### A9 · `wild-lavender` — Wild Lavender Essential Oil · No.22
**Mode:** NEW · **Aspect:** 3:4 · **Ceiling:** 34 / 93 / 110 KB

> A 15 ml clear-glass dropper bottle of pale straw oil on a travertine slab on a sunlit wooden sill, a carved door and cream wall softly blurred behind. Props: two fresh sprigs of wild lavender (Lavandula stoechas): narrow grey-green leaves, an oval flower spike of small violet flowers topped by a tuft of dark-violet bracts; natural irregular structure, no fused purple clumps, no needle-like rosemary foliage. Label reads exactly: “AtlasBotany” / “Wild Lavender Essential Oil” / “زيت الخزامى البرية العطري” / “15 ml”.

### A10 · `eucalyptus-globulus` — Eucalyptus Globulus Essential Oil · No.21
**Mode:** NEW · **Aspect:** 3:4 · **Ceiling:** 40 / 103 / 122 KB

> A 30 ml clear-glass dropper bottle of colourless-to-pale-yellow oil on a travertine slab beside a window in a riad, courtyard greenery softly blurred behind. Props: a sprig of Eucalyptus globulus with long, drooping, sickle-shaped glaucous blue-green leaves (not round silver-dollar leaves), plus two large woody gum nuts. Label reads exactly: “AtlasBotany” / “Eucalyptus Globulus Essential Oil” / “زيت الكاليبتوس (الأوكالبتوس) العطري” / “30 ml”.

### A11 · `amber-glass-dropper-bottle` — Amber Glass Dropper Bottle · No.31
**Mode:** NEW · **Aspect:** 4:5 (→ 1200×1500) · **Ceiling:** 11 / 37 / 45 KB

> An empty amber-glass 30 ml dropper bottle with a matte black dropper cap, standing on a cream travertine ledge in a warm hammam wall with a zellige-tile panel softly blurred at left. Beside it, a small brushed-brass funnel that clearly reads as a funnel, and one fresh olive leaf. Label reads exactly: “AtlasBotany” / “Amber Glass Dropper Bottle” / “زجاجة قطارة عنبرية” / “30 ml”. Clean, quiet, soft window light; no ambiguous brass objects.

### A12 · `hammam-ritual-box` — Hammam Ritual Box · No.33
**Mode:** NEW · **Aspect:** 3:4 · **Ceiling:** 25 / 77 / 114 KB

> An open kraft hammam box leaning against a lime-plaster wall in a riad courtyard, lid standing behind. Four pieces: a glass jar of dark olive-black beldi soap — “AtlasBotany” / “Beldi Black Soap” / “الصابون البلدي المغربي” / “250 g”; a glass jar of grey-brown rhassoul clay chunks — “AtlasBotany” / “Rhassoul Clay” / “طين الغاسول” / “200 g”; a folded black woven kessa mitten with a small woven tag reading “kessa”; a 30 ml amber dropper bottle of golden argan oil — “AtlasBotany” / “Cosmetic Argan Oil” / “زيت الأركان التجميلي” / “30 ml”. Box lid reads exactly: “AtlasBotany” / “Hammam Ritual Box” / “صندوق طقس الحمام” / “4-Piece Set”. All four labels crisp and legible at 800 px; no “Moroccan Experience”, no blobby microtext.

### A13 · `aloe-vera-inner-gel` — True Aloe Vera Inner-Leaf Gel · No.38
**Mode:** NEW · **Aspect:** 3:4 · **Ceiling:** 29 / 83 / 101 KB

> A clear 100 ml pump bottle of aloe gel with a black pump, standing on a travertine ledge in a bright hammam archway, mashrabiya light patterned on the wall. Props: two freshly cut Aloe barbadensis inner-leaf sections — transparent crystalline gel with natural irregular thickness, clear cut faces, thin green rind; a small terracotta dish of gel with a wooden spatula. Label reads exactly: “AtlasBotany” / “True Aloe Vera Inner-Leaf Gel” / “جل الألوفيرا النقي (الصبار الطبي)” / “100 ml”. Natural gel translucency; no geometric plastic wedges.

### A14 · `wild-rosehip` — Rosehip Oil · No.05 — **EDIT (optional)**
**Attach** the current `wild-rosehip-800.webp`. **Aspect:** 3:4 · **Ceiling:** 47 / 123 / 147 KB

> Edit this photograph. Keep the bottle of orange-amber rosehip oil, the cream label, the rosehip branch, stone slab, courtyard and light unchanged. Fix only: remove the flat orange glow patch on the stone (keep a soft natural caustic), and separate the two berries that merge with the leaf so each rosehip reads as its own fruit with a clean calyx. Label must read exactly: “AtlasBotany” / “Rosehip Oil” / “زيت ثمر الورد” / “30 ml”.

### A15 · `orange-blossom-water_ritual` — Orange Blossom Water, ritual frame · No.26
**Mode:** NEW · **Aspect:** 4:5 (→ 1200×1500) · **Ceiling:** 18 / 55 / 65 KB

> Close, quiet action shot in a pale-plaster Moroccan washroom: two adult hands — one holding an open clear glass bottle, the other holding a folded white cotton pad — and a thin, vivid, natural stream of clear orange-blossom water falling from the bottle mouth onto the pad, with a tiny splash and a few droplets. The bottle’s cream label reads exactly: “AtlasBotany” / “Orange Blossom Water” / “ماء زهر البرتقال” / “100 ml”. Realistic hand anatomy, visible skin texture, natural water physics; a stone basin and an olive-oil soap dish softly out of focus; window light from the left. No glass-rod pour, no distorted bottle lip.

### A16 · `damask-rose-water_ritual` — Damask Rose Water, ritual frame · No.25
**Mode:** NEW · **Aspect:** 4:5 · **Ceiling:** 17 / 56 / 70 KB

> Close action shot in a warm lime-plaster Moroccan washroom: an adult hand spritzes Damask rose water from a clear glass bottle with a black atomiser onto the inner forearm of the other hand; a fine, soft mist of droplets in the air catching the window light. The bottle’s cream label reads exactly: “AtlasBotany” / “Damask Rose Water” / “ماء الورد الدمشقي” / “100 ml”. Same bottle and black atomiser as the main product photo. Natural hands, real spray physics, a stone basin and folded linen softly behind.

### A17 · `kessa-exfoliating-glove_ritual` — Kessa Exfoliating Glove, ritual frame · No.29
**Mode:** NEW · **Aspect:** 3:4 · **Ceiling:** 22 / 65 / 99 KB

> A hammam still life: an adult arm entering from the upper right, hand wearing a black woven kessa mitten (traditional shape: a soft cloth mitt with a separate thumb pocket), lowering into a hammered copper basin of warm water on a wet stone ledge; gentle ripples and a few droplets, soft steam in the air, a small arched window glowing behind. Realistic arm proportions, realistic woven fabric texture, natural water surface. No text, no label, no product.

### A18 · `origin-dades` — Damask Rose Harvest, Dadès Valley
**Mode:** NEW · **Aspect:** 3:2 (→ 1200×806) · **Ceiling:** 40 / 145 / 294 KB

> Editorial landscape photograph of the Dadès Valley at Kelâat M'Gouna: earthen kasbah village and palm grove on the left, terraced fields and a narrow stone irrigation channel, rose hedges in the foreground carrying many small pink Damask roses among green leaves. Two local rose pickers at mid-distance, seen from behind and in profile — one woman in a blue-striped robe with a woven basket, one man — walking the path between the rose hedges; natural proportions, no close-up faces. Golden morning light, deep High Atlas mountains behind, natural haze. True-to-life colour, no oversaturation; leaves and petals individually resolved, not pom-poms.

### A19 · `origin-argan` — Argan Kernels, Souss-Massa
**Mode:** NEW · **Aspect:** 3:2 · **Ceiling:** 38 / 141 / 288 KB

> Editorial landscape photograph of a Souss-Massa argan grove: gnarled, twisted argan trees with spreading thorny branches and small oval olive-green leaves scattered over a pale rocky hillside in warm light; a dusty track winds up the slope; two herders and a small goat herd at mid-distance, walking away, naturally scaled and readable; distant High Atlas ridge under a pale blue sky with thin clouds. Natural colour and honest dry-land tones, crisp leaf detail, no swirly trunks, no dark blobs.

### A20 · `cooperative-press` — Origins & craft: cooperative scene
**Mode:** NEW · **Aspect:** 16:9 (→ 1200×671) · **Ceiling:** 27 / 93 / 176 KB

> Documentary-style interior of a Moroccan argan cooperative in the Atlas: a sunlit stone-and-plaster room with an open door to a bright courtyard. Two or three Moroccan women in their 40s–50s, wearing patterned headscarves and simple work clothes, sit on woven mats cracking argan kernels with small stones; woven palm baskets of kernels, a clay bowl, a stone grinder nearby. Three-quarter view; natural skin texture with pores, laugh lines and age; natural, anatomically correct hands with five visible fingers each; relaxed candid expressions. Window light from the door, dust in the air, honest reportage colour. No airbrushing, no plastic hands, no indistinct figure in the doorway.

---

## 10 · Do not touch (35 passing assets + hero)

Leave these byte-identical — they already read as real photos and several are load-bearing for the 100 score.

- **Hero & scenes:** `hero-showcase` (LCP — never touch), `courtyard-showcase`, `origin-moulouya`
- **SKU photos (19):** `prickly-pear-seed`, `damask-rose-elixir`, `saffron-argan`, `rosemary-essential`, `sweet-almond`, `castor-cold-pressed`, `amla-argan-hair`, `culinary-argan`, `high-phenolic-olive`, `blue-tansy`, `laurel-berry-leaf`, `damask-rose-water`, `orange-blossom-water`, `rhassoul-clay`, `beldi-black-soap`, `kessa-exfoliating-glove`, `atlas-cedar-wood-comb`, `dried-damask-rosebuds`, `aloe-vera-soothing-mist`
- **Gallery frames (13):** `damask-rose-water_macro`, `orange-blossom-water_macro`, `rhassoul-clay_macro`, `rhassoul-clay_ritual`, `beldi-black-soap_macro`, `beldi-black-soap_ritual`, `kessa-exfoliating-glove_macro`, `atlas-cedar-wood-comb_macro`, `atlas-cedar-wood-comb_ritual`, `amber-glass-dropper-bottle_macro`, `amber-glass-dropper-bottle_ritual`, `dried-damask-rosebuds_macro`, `dried-damask-rosebuds_ritual`

---

## 11 · Acceptance checklist (before a generation is accepted)

- [ ] Wordmark is exactly `AtlasBotany` — one word, first line, largest, fully legible.
- [ ] English name is spelled exactly as in the prompt; Arabic name correct and right-to-left; size matches the prompt; no extra words.
- [ ] Nothing else on the label (no “100% pure”, no “Product of Morocco”, no “PURE ARGAN OIL”, no badges).
- [ ] Bottle geometry symmetrical and plausible; label follows the cylinder and has no duplicated text.
- [ ] Botanical props look like the species named (leaf shape, seed scale, cones, petals).
- [ ] Hands: five fingers, natural nails, no fused wrists; faces: pores, natural folds, no uncanny smile.
- [ ] No prism/rainbow flare, no painted glow patch, no floating object, no white ghost smudge.
- [ ] Water behaves like water (stream, droplets, ripples) — not glass rods.
- [ ] Same aspect ratio as the original; sharp at 100 %.
- [ ] Exported at 400/800/1200 webp + avif, each ≤ old file size.
- [ ] PageSpeed re-run: 100 on homepage + product page; LCP unchanged; CLS 0.

---

## 12 · After the images: two small data edits (no perf impact)

**Alt text — make it describe the new reality** (hero & wide editorial currently claim a "mountain backdrop" that is not in the photo):

- `hero-showcase` → "AtlasBotany Damask Rose Water, Rhassoul Clay and Cosmetic Argan Oil on a carved travertine ledge against a zellige-tiled wall, with a mashrabiya screen at left"
- `courtyard-showcase` → "AtlasBotany Black Seed Oil, Cosmetic Argan Oil, Damask Rose Water and Rhassoul Clay on a linen-covered table in a sunlit Moroccan riad courtyard"
- `cooperative-press` → "Two women in headscarves cracking argan kernels in a sunlit stone cooperative room, with woven baskets and a stone grinder"

**Catalogue:** set `verifiedPhoto: true` on the SKUs whose images are now fixed.

---

*End of pack. Filenames match `/images/<basename>-<width>.{webp,avif}` on atlasbotany.ai.studio — the same names the `<picture>` component already requests, so no HTML, CSS or JS change is needed.*
