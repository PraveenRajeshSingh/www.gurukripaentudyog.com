# Gurukripa Bricks Industry — Product Roadmap (v1 MVP & Beyond)

## v1.0.0 — Minimum Viable Product (MVP)

### MUST (Shipped in v1)
- **Product Catalog, Filters & Search**: Browse all Gurukripa brick grades (Shiv Eent Grade-A, Awwal, Laal Peti, Machine Wirecut, Standard, Hollow) with category pills, price range slider, sort, active filter chips, and client-side Hindi/Hinglish/English search with synonym expansion and typo tolerance.
- **Product Detail View**: Scroll-snap image gallery, specifications table (dimensions, compressive strength, water absorption, grade), trolley rate breakdown, and delivery pincode estimator.
- **Brick Calculator & Saved Estimates**: Stepper-style 3-in-1 estimator (wall/house/boundary), +5% wastage, trolley count, and device-local saved estimates (capped at 20).
- **Enquiry / Get a Quote on WhatsApp**: Pre-filled WhatsApp quote requests (`+91 91989 23230`) logged locally on the device.
- **Click-to-Call, Locations & Contact**: Direct `tel:+919198923230`, Jaunpur–Varanasi Highway kiln address, lazy-loaded map, and opening hours.
- **Local Account Hub**: Profile view/edit, local order history cards, enquiries list, saved construction sites, and GST info stored on-device.
- **Bilingual EN / HI**: Instant English and Hindi switching across the storefront.
- **Offline-Capable PWA Shell**: Relative-path `manifest.json` + `sw.js` with offline fallback and fast initial load.

### SHOULD (Enhanced in v1)
- **Wishlist**: Save bricks to watch rates and add to cart/enquiry.
- **GST Invoice Download**: Printable / PDF-ready GST tax invoice from local order data.
- **Re-Order Trolley**: One-tap re-order from past order cards.
- **Order Tracking Status**: Local delivery stage tracker with 5s timeout fallback (`Status unavailable` + Retry).

### LATER (Post-MVP — v1.x / v2.0)
- **Online Payment Gateway**: Live Razorpay / UPI checkout integration with server-verified webhooks.
- **Real Auth / OTP Backend**: Phone OTP login and cloud-synced buyer accounts across devices.
- **Live Order Tracking**: Real-time GPS / driver dispatch telemetry from the Jalalpur kiln yard.
- **Push Notifications**: Server-sent Web Push / FCM alerts for chamber firing schedules and trolley dispatch.
- **Admin & Yard Operations Dashboard**: Full cloud-synced ERP for kiln inventory, billing, and fleet dispatch.

---

## MVP Success Metrics
- **LCP (Largest Contentful Paint)**: `< 2.5s` on 4G mobile connections.
- **Responsiveness & Stability**: Zero UI freezes, `0` overlapping floating controls, `0` broken product images.
- **Lighthouse Targets**: `90+` Performance, `90+` Accessibility, `90+` Best Practices, `90+` PWA.
- **Quote Conversion Tracking (Local-Only)**: Privacy-friendly local event counter (`localStorage` key `gb_mvp_metrics`) tracking `page_view` and `quote_request_submit` without any third-party analytics scripts.
