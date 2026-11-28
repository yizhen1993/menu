# Kopitiam Menu Hub (`menu`)

Cloud-based F&B POS, **Master Merchant Panel**, **Merchant Menu Portal & KDS**, and **Customer QR Self-Ordering Digital Menu** for Kopitiam & smart hospitality merchants.

## Key Modules & Routes
- `/` — Platform Storefront Directory & live capabilities overview
- `/master` — **Master Panel**: add merchants, configure SaaS plans (`Starter`, `Pro`, `Enterprise`), table counts, toggle live status, and inspect cross-merchant GMV
- `/merchant` & `/merchant/:slug` — **Merchant Portal**:
  - **Live KDS**: 3-stage real-time kitchen ticket board (`Incoming` -> `Preparing` -> `Ready` -> `Completed`) powered by Socket.IO
  - **Menu Builder**: Create/edit/86-toggle dishes with stock tracking, promo strikethrough prices, dietary badges (`Halal`, `Spicy`, `Veg`, `Popular`), and AI dish copy generator
  - **Categories & Scheduler**: Organize categories mapped to time windows (`All-Day`, `Breakfast`, `Lunch`)
  - **Modifiers & Add-Ons**: Reusable single/multi-select option groups (cup size, ice/sugar level, toppings)
  - **Table QR Codes**: Per-table scannable SVG QR generator & printable table tent cards pointing to `/m/:slug?table=T01`
  - **Settings, Vouchers & CRM**: Customize branding, accent color, currency, service charge, SST %, delivery fee, channels, promo codes, and loyalty points
- `/m/:slug?table=T01` — **Merchant Public Display Menu**: Customer-facing storefront with Dine-In / Self Pickup / Delivery switching, voucher bar, dietary & search filters, item modifier customizer, floating cart checkout, live order status stepper, and star reviews.

## Run Locally or via Docker
```bash
npm install
npm test
npm start
# or
docker compose up -d --build
```
