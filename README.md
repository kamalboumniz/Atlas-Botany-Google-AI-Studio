# AtlasBotany — Preview Storefront & Botanical Catalog

This repository contains the multilingual AtlasBotany storefront preview (`en`, `fr`, `de`, `es`, `zh`, `ar` with RTL support).

> **Pre-launch notice:** This storefront is intentionally configured as a **preview** (`PREVIEW_NOINDEX=true`) until owner records verify botanical origins, organic certifications, batch photography, safety dosing, and legal policies. Retail checkout and wholesale inquiries do **not** simulate success when no backend webhook is configured.

## Requirements
- **Node.js `>= 22.18.0`** (uses native ESM TypeScript stripping for `node server.ts` and `npm test`)
- **npm `>= 10`**

## Local Development
```bash
npm install
cp .env.example .env
npm run dev
```
Runs Express + Vite middleware on `http://localhost:3000`.

## Production Build & Startup
```bash
npm run lint
npm test
npm run build
NODE_ENV=production npm start
```

## Connecting Real Order & Wholesale Delivery
- Set `ORDER_INQUIRY_WEBHOOK_URL` to a durable HTTPS endpoint (CRM, email gateway, or serverless receiver). `POST /api/order-inquiry` validates SKU IDs, stock, quantities, and the €120 free-shipping threshold **server-side** and returns HTTP `503` until a real destination accepts the submission.
- Set `WHOLESALE_INQUIRY_WEBHOOK_URL` similarly for `POST /api/wholesale-inquiry`.
- Set `PREVIEW_NOINDEX=false` only after all claims, imagery, legal pages, and payment processing are approved.
- Set `SHOW_OWNER_NOTES=true` only during internal review to display owner/developer verification notes, product JSON-LD links, the machine-readable footer column, and optional AI media tools (defaults to `false`).

## Verification Checklist Still Awaiting Owner Approval
1. Physical supplier Specifications / COAs for organic, ECOCERT/COSMOS, USDA, ONSSA, and AOP claims (currently omitted from verified markup).
2. Real batch photography (neutral gray card) and final packaging shots matching retail sizes (`30 mL`, `50 mL`, `100 mL`, `250 mL`, `500 mL`) for all 24 SKUs — especially **Damask Rose–Infused Argan**, **Black Seed (`50/100/250 mL`)**, **Blue Tansy (yellow *Tanacetum annuum* flowers)**, **Prickly Pear**, **Pomegranate**, **Rosemary**, and **Eucalyptus**.
3. Confirmation of **#24 Laurel** formulation (pressed berry oil vs. leaf essential oil vs. blend).
4. Qualified cosmetic/aromatherapy safety review of all essential oil dilution and usage instructions across all 6 languages.
5. Legal review of Privacy Policy, Shipping Policy, Returns Policy, Terms of Sale, exact street address, and contact details.
6. Payment provider integration (e.g., Stripe Checkout / hosted gateway) and tax rules by destination country.
