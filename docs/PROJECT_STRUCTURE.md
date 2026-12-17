# Project Structure (Gurukripa Entudyog)

This repo contains the production static storefront for https://www.gurukripaentudyog.com/ plus legacy/mobile wrapper folders.

## Active (production storefront)

- `src/pages/index.src.html` — homepage template source (authoritative). Contains `<!-- @include:partials/... -->` markers.
- `src/pages/partials/` — homepage/overlay partials included by the template.
  - **Layout/shell:** `head.html`, `topbar.html`, `navbar.html`, `mobile-drawer.html`, `footer.html`, `javascript-modules.html`, `overlays.html`
  - **Homepage sections:** `hero.html`, `products.html`, `why-us.html`, `capabilities.html`, `calculator-2-0.html`, `about.html`, `factory-gallery.html`, `reviews.html`, `faq.html`, `contact.html`
  - **Commerce/UI overlays:** `cart-drawer.html`, `wishlist-drawer.html`, `auth-modal.html`, `profile-modal.html`, `checkout-modal.html`, `bulk-quotation-modal.html`, `admin-dashboard-modal.html`, `product-detail-modal.html`, `pincode-modal.html`, `company-profile-modal.html`, `live-order-and-delivery-tracker-modal.html`, `invoice-print-modal.html`, `gst-tax-invoice-modal.html`, `notification-center.html`, `legal-modal.html`, `account-menu.html`
  - **Floating/mobile UI:** `mobile-bottom-nav.html`, `mobile-quick-actions.html`, `chatbot.html`, `fab.html`, `whatsapp-float.html`, `ios-overlays.html`
  - **Not currently included (kept intentionally / legacy):** `categories.html`, `ios-sections.html`, `cta-banner.html`, `cities.html` (do not delete), plus legacy section drafts (`blog.html`, `brick-detail-cards.html`, `brick-quality-specifications-and-sound-tester.html`, `mobile-floating-quick-action-bar.html`, `price-comparison.html`, `quality-process.html`, `trust-marquee.html`, `where-to-use-which-brick.html`, `why-brl-direct-from-bhatta.html`).
- `src/styles/` — CSS (loaded by `partials/head.html` in order).
  - `tokens.css` = design tokens/base variables (source of truth for theme values).
  - `base.css`, `sections.css`, `overlays.css`, `extras.css`, `app.css`, `ios-native.css`, `animations.css`, `components.css`, `responsive.css`, `redesign.css` = layered styles.
  - `app-v2.css` = final visual override layer (loaded last; homepage redesign polish). Prefer adding new visual overrides here; keep behavior hooks/IDs intact.
  - `mobile-fixes.css`, `refinements.css` = compatibility/refinement layers.
- `src/js/` — browser JS modules (loaded by `partials/javascript-modules.html`). Keep global function names/IDs stable because HTML uses inline handlers.
  - Core: `utils.js`, `data.js`, `state.js`, `main.js`, `ui.js`
  - Storefront: `products.js`, `cart.js`, `checkout.js`, `calculator.js`, `saved-sites.js`, `recently-viewed.js`, `search-engine.js`
  - Auth/profile: `auth-modal.js`, `profile-modal.js`, `admin-portal.js`, `otp-panel.js`, `google-auth.js`
  - ERP/local business logic: `erp-core.js`, `erp-inventory.js`, `erp-documents.js`, `erp-crm.js`, `erp-logistics.js`, `erp-reconciliation.js`, `erp-payments.js`, `gst-utils.js`, `invoice.js`
  - UX/support: `chatbot.js`, `i18n.js`, `platform.js`, `pwa.js`, `sw-register.js`, `offline-store.js`, `notifications.js`, `push-notifications.js`, `tracker.js`
- `src/assets/` — static assets.
  - `images/` product/brand/factory images (includes responsive `*-320` variants used by `products.js` `imageVariant()`).
  - `fonts/` local font files.
  - `icons/`, `hero/` reserved/asset folders.
- `src/services/` — optional service adapters (`index.js`, `maps-service.js`, `payment-service.js`). No fake backend.
- `src/js/api-client.js` — API wrapper; disabled unless `APP_CONFIG.apiBase` is configured.

## Build / deploy

- `scripts/build.js` — assembles `src/pages/index.src.html` + partials into root `index.html` (deterministic, BOM-free).
- `scripts/prepare-www.js` — stages deploy bundle to `www/` for Capacitor/static packaging.
- Root generated/served files: `index.html` (generated), `404.html`, `500.html`, `privacy.html`, `sw.js`, `manifest.json`, `robots.txt`, `sitemap.xml`.

## Tests

- `tests/*.test.js` — Node built-in test runner (`node --test`).
- Useful checks:
  - `node scripts/build.js`
  - `node --test --test-concurrency=1 tests/i18n.test.js tests/dialogs.test.js tests/responsive-nav.test.js`
  - `node --test --test-concurrency=1 tests/`

## Legacy / platform folders (do not remove casually)

- `android/`, `ios/`, `flutter_app/`, `apps/`, `packages/`, `backend/`, `capacitor.config.json`, `docker-compose.yml` — mobile/backend/monorepo experiments or wrappers. Validate before changing.
- `docs/` — architecture/deploy/audit notes (some may be historical).

## Naming conventions

- Files/folders: lowercase `kebab-case` (`product-detail-modal.html`, `mobile-quick-actions.html`).
- JS modules: kebab-case by domain (`erp-inventory.js`, `search-engine.js`).
- Partial IDs/classes used by JS must remain stable (many are referenced by inline handlers and tests).
- Prefer adding new homepage sections as a partial under `src/pages/partials/` and include via `index.src.html`.
- Do not create fake backend behavior; gate real integrations behind config/API contracts.
