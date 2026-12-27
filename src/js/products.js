// ══════════════════════════════════════════
// PRODUCTS & RENDER
// ══════════════════════════════════════════

const BRICK_PLACEHOLDER_SVG = 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240" width="320" height="240">' +
    '<rect width="320" height="240" fill="#f6f1ea"/>' +
    '<rect x="36" y="54" width="112" height="44" rx="6" fill="#9a2a1a"/>' +
    '<rect x="160" y="54" width="124" height="44" rx="6" fill="#c2410c"/>' +
    '<rect x="64" y="106" width="124" height="44" rx="6" fill="#b4341e"/>' +
    '<rect x="200" y="106" width="84" height="44" rx="6" fill="#9a2a1a"/>' +
    '<rect x="36" y="158" width="112" height="44" rx="6" fill="#c2410c"/>' +
    '<rect x="160" y="158" width="124" height="44" rx="6" fill="#9a2a1a"/>' +
    '<text x="160" y="226" text-anchor="middle" font-family="system-ui,sans-serif" font-size="12" font-weight="600" fill="#5e524b">Gurukripa Clay Bricks</text>' +
    '</svg>'
);
if (typeof window !== 'undefined') window.BRICK_PLACEHOLDER_SVG = BRICK_PLACEHOLDER_SVG;

// Ratings/review counts were unverified and are intentionally not rendered.

const _heartSVG = (filled) => filled
    ? `<svg width="16" height="16" fill="#e53e3e" stroke="#e53e3e" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`
    : `<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`;

const _cartSVG = `<svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 01-8 0"/></svg>`;
const _checkSVG = `<svg width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg>`;

const _eyeSVG = `<svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;

const _waSVG = `<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 2.10.55 4.05 1.6 5.78L2 22l4.42-1.66a9.9 9.9 0 0 0 5.62 1.72h.01c5.46 0 9.9-4.45 9.9-9.91C21.95 6.45 17.5 2 12.04 2zm5.8 14.02c-.24.68-1.42 1.31-1.96 1.36-.54.05-1.04.24-3.5-.72-2.95-1.16-4.82-4.2-4.97-4.39-.15-.19-1.2-1.6-1.2-3.05 0-1.45.76-2.16 1.03-2.46.27-.3.58-.37.78-.37.2 0 .4 0 .57.006.18.006.43-.07.67.51.24.58.82 2 .89 2.14.07.14.12.31.02.5-.1.19-.15.31-.29.48-.15.17-.31.38-.44.51-.15.15-.3.31-.13.6.17.29.76 1.25 1.63 2.02 1.12 1 2.06 1.31 2.35 1.46.29.15.46.13.63-.08.17-.2.73-.85.92-1.14.19-.29.39-.24.65-.14.26.1 1.66.78 1.94.92.29.15.48.22.55.34.07.12.07.68-.17 1.36z"/></svg>`;

const _phoneSVG = `<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72c.13.96.36 1.9.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0122 16.92z"/></svg>`;

const _truckSVG = `<svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path d="M1 3h15v13H1z"/><path d="M16 8h4l3 3v5h-7z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>`;

const _chevRightSVG = `<svg width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg>`;

const WA_NUMBER = '919198923230';
function waOrderURL(name, qty) {
    const msg = `Namaste! I'd like to order ${name}` + (qty ? ` — ${qty} pieces` : '') + `. Please share the best price and delivery time. (Gurukripa Bricks)`;
    return `https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}`;
}

// Catalog state is shared by chips, sidebar, search, sort and pagination.
const CATALOG_PRICE_MIN = 5;
const CATALOG_PRICE_MAX = 15;
const CATALOG_PAGE_SIZE = 12;
const CATEGORY_DEFS = [
    { id: 'shiv-eent', key: 'catalog.category.shivEent' },
    { id: 'awwal', key: 'catalog.category.awwal' },
    { id: 'laal-peti', key: 'catalog.category.laalPeti' },
    { id: 'premium', key: 'catalog.category.premium' },
    { id: 'standard', key: 'catalog.category.standard' },
    { id: 'machine-made', key: 'catalog.category.machineMade' }
];
const CAT_LABELS = {
    'shiv-eent': 'Shiv Eent', 'awwal': 'Awwal', 'laal-peti': 'Laal Peti',
    'premium': 'First Class', 'standard': 'Standard', 'machine-made': 'Machine Made'
};
const GRADE_GROUPS = ['a', 'heavy', 'first', 'standard', 'machine'];
const DISPATCH_GROUPS = ['same-day', 'scheduled'];
const catalogState = {
    categories: [], minPrice: CATALOG_PRICE_MIN, maxPrice: CATALOG_PRICE_MAX,
    dispatch: [], grades: [], sort: 'default', density: 'compact', page: 1, initialized: false
};
const catalogDraftState = {
    categories: [], minPrice: CATALOG_PRICE_MIN, maxPrice: CATALOG_PRICE_MAX,
    dispatch: [], grades: []
};
const renderedProductCards = new Map();
let currentSearchQuery = '';
let currentSearchResults = null;
let catalogFilterTimer = 0;

function isHindi() {
    return typeof currentLang !== 'undefined' && currentLang === 'hi';
}

function interpolateCatalogText(value, vars) {
    let text = String(value || '');
    if (vars) {
        Object.keys(vars).forEach(name => {
            text = text.split('{' + name + '}').join(vars[name] == null ? '' : String(vars[name]));
        });
    }
    return text;
}

function catalogText(key, fallback, vars) {
    if (typeof t !== 'function') return interpolateCatalogText(fallback, vars);
    const value = t(key, vars);
    return value && value !== key ? value : interpolateCatalogText(fallback, vars);
}

function categoryLabel(id) {
    const def = CATEGORY_DEFS.find(item => item.id === id);
    return def ? catalogText(def.key, CAT_LABELS[id] || id) : (CAT_LABELS[id] || id);
}

function productName(p) {
    return isHindi() && p.name_hi ? p.name_hi : p.name;
}

function productDescription(p) {
    return isHindi() && p.desc_hi ? p.desc_hi : p.desc;
}

function productGrade(p) {
    return isHindi() && p.grade_hi ? p.grade_hi : (p.grade || p.name);
}

function productFeatures(p) {
    return isHindi() && Array.isArray(p.features_hi) ? p.features_hi : (p.features || []);
}

function finiteNonNegative(value) {
    const number = Number(value);
    return Number.isFinite(number) && number >= 0 ? number : 0;
}

function discountPercent(price, mrp) {
    const rate = finiteNonNegative(price);
    const listPrice = finiteNonNegative(mrp);
    if (!listPrice || rate >= listPrice) return 0;
    return Math.max(0, Math.round((1 - rate / listPrice) * 100));
}

function formatRupee(value) {
    const number = finiteNonNegative(value);
    const fractionDigits = Number.isInteger(number) ? 0 : 2;
    return new Intl.NumberFormat('en-IN', {
        minimumFractionDigits: fractionDigits,
        maximumFractionDigits: 2
    }).format(number);
}

function perThousand(price) {
    return finiteNonNegative(price) * 1000;
}

function trolleyPrice(product) {
    const listed = finiteNonNegative(product && product.trolleyPrice);
    return listed > 0 ? listed : finiteNonNegative(product && product.price) * 4000;
}

function clampQuantity(value, min = 100, step = 100) {
    const number = Number(value);
    if (!Number.isFinite(number) || number <= 0) return min;
    return Math.max(min, Math.round(number / step) * step);
}

function productGradeGroup(product) {
    if (product.category === 'shiv-eent') return 'a';
    if (product.category === 'awwal') return 'heavy';
    if (product.category === 'machine-made') return 'machine';
    if (product.category === 'premium') return 'first';
    return 'standard';
}

function filterProductList(list, state) {
    const categories = Array.isArray(state.categories) ? state.categories : [];
    const dispatch = Array.isArray(state.dispatch) ? state.dispatch : [];
    const grades = Array.isArray(state.grades) ? state.grades : [];
    const min = finiteNonNegative(state.minPrice);
    const max = finiteNonNegative(state.maxPrice);
    return list.filter(product => {
        const price = finiteNonNegative(product.price);
        if (price < min || price > max) return false;
        if (categories.length && !categories.includes(product.category)) return false;
        if (dispatch.length && !dispatch.includes(product.dispatch)) return false;
        if (grades.length && !grades.includes(productGradeGroup(product))) return false;
        return true;
    });
}

function sortProductList(list, sortBy) {
    const sorted = [...list];
    switch (sortBy) {
        case 'price-asc': sorted.sort((a, b) => a.price - b.price); break;
        case 'price-desc': sorted.sort((a, b) => b.price - a.price); break;
        case 'name-asc': sorted.sort((a, b) => productName(a).localeCompare(productName(b))); break;
        case 'newest': sorted.sort((a, b) => finiteNonNegative(b.newest) - finiteNonNegative(a.newest)); break;

    }
    return sorted;
}

function getPriceLimit() {
    return finiteNonNegative(catalogState.maxPrice) || CATALOG_PRICE_MAX;
}

function imageVariant(path, width) {
    if (!path) return '';
    return width ? path.replace(/\.(webp|jpe?g|png)$/i, '-' + width + '.$1') : path;
}

function stockLabel(product) {
    if (product.stock === 'low-stock') return catalogText('catalog.stock.low', 'Low stock');
    if (product.stock === 'out-of-stock') return catalogText('catalog.stock.out', 'Out of stock');
    return catalogText('catalog.stock.in', 'In stock');
}

function catalogFirstRowCount() {
    if (catalogState.density === 'list') return 1;
    const grid = document.getElementById('productsGrid');
    if (grid && typeof getComputedStyle === 'function') {
        const columns = getComputedStyle(grid).gridTemplateColumns;
        const count = columns.split(/\s+/).filter(Boolean).length;
        if (count > 0) return count;
    }
    const width = typeof window !== 'undefined' ? window.innerWidth : 390;
    if (width < 600) return 2;
    if (width < 900) return 3;
    return 4;
}

function renderProductCard(product, index = 0) {
    const isWish = Array.isArray(wishlist) && wishlist.includes(product.id);
    const name = sanitizeHTML(productName(product));
    const grade = sanitizeHTML(productGrade(product));
    const size = sanitizeHTML(product.size || '9 × 4.5 × 3 in');
    const price = finiteNonNegative(product.price);
    const mrp = finiteNonNegative(product.mrp);
    const discount = discountPercent(price, mrp);
    const stockClass = product.stock === 'low-stock' ? 'low' : (product.stock === 'out-of-stock' ? 'out' : 'in');
    const badge = product.badgeKey
        ? catalogText(product.badgeKey, product.badge || productGrade(product))
        : productGrade(product);
    const image = product.img || 'src/assets/images/brick-product-1.jpg';
    const webp = product.imageWebp || image;
    const eager = index < catalogFirstRowCount();
    const wishlistLabel = catalogText(isWish ? 'catalog.wishlist.remove' : 'catalog.wishlist.add',
        isWish ? 'Remove ' + productName(product) + ' from wishlist' : 'Add ' + productName(product) + ' to wishlist',
        { name: productName(product) });
    const addLabel = catalogText('catalog.addLabel', 'Add ' + productName(product) + ' to cart', { name: productName(product) });
    const whatsappLabel = catalogText('catalog.whatsapp', 'Order on WhatsApp');
    const imageAlt = catalogText('catalog.imageAlt', productName(product) + ' brick', { name: productName(product) });
    const outOfStock = product.stock === 'out-of-stock';

    return `
    <li class="product-card-item">
      <article class="product-card industrial-card" data-category="${sanitizeHTML(product.category)}" data-product-id="${product.id}" data-render-key="${isHindi() ? 'hi' : 'en'}:${isWish ? '1' : '0'}">
        <div class="product-card-media">
          <button type="button" class="product-image-button" data-action="quick-view" data-product-id="${product.id}" aria-label="${sanitizeHTML(catalogText('catalog.quickView', 'Quick view'))}: ${name}">
            <picture class="product-card-picture is-loading">
              <source type="image/webp" srcset="${sanitizeHTML(imageVariant(webp, 320))} 320w, ${sanitizeHTML(webp)} 640w" sizes="(max-width: 599px) calc(50vw - 24px), (max-width: 899px) calc(33vw - 24px), 220px">
              <img class="product-card-img" src="${sanitizeHTML(image)}" srcset="${sanitizeHTML(imageVariant(image, 320))} 320w, ${sanitizeHTML(image)} 640w" sizes="(max-width: 599px) calc(50vw - 24px), (max-width: 899px) calc(33vw - 24px), 220px" alt="${sanitizeHTML(imageAlt)}" width="640" height="480" loading="${eager ? 'eager' : 'lazy'}" decoding="async" ${index === 0 ? 'fetchpriority="high"' : ''} onerror="this.onerror=null;this.src=window.BRICK_PLACEHOLDER_SVG;">
            </picture>
          </button>
          <span class="product-pill-badge product-card-badge">${sanitizeHTML(badge)}</span>
          <button type="button" class="wishlist-btn ${isWish ? 'active' : ''}" data-wish-id="${product.id}" aria-pressed="${isWish ? 'true' : 'false'}" aria-label="${sanitizeHTML(wishlistLabel)}">${_heartSVG(isWish)}</button>
          ${discount >= 5 ? `<span class="product-discount-chip">-${discount}%</span>` : ''}
        </div>
        <div class="product-card-body">
          <p class="product-card-eyebrow"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M9 21v-6h6v6"/></svg><span>${sanitizeHTML(catalogText('products.cardEyebrow','Gurukripa kiln brick'))}</span></p>
          <h3 class="product-card-name"><button type="button" class="product-card-name-btn" data-action="quick-view" data-product-id="${product.id}">${name}</button></h3>
          <div class="product-card-meta">
            <span class="product-card-grade">${grade} <span aria-hidden="true">|</span> ${size}</span>
          </div>
<div class="product-card-price-row">
            <div class="price-val-group"><span class="product-price-current">₹${formatRupee(price)}</span>${mrp > price ? `<span class="product-price-old">₹${formatRupee(mrp)}</span>` : ''}</div>
            <span class="product-price-unit">${sanitizeHTML(catalogText('catalog.perPiece', '/ pc'))}</span>
          </div>
          <div class="product-per1000">${sanitizeHTML(catalogText('catalog.perThousand', '₹{price} per 1,000 pcs', { price: formatRupee(perThousand(price)) }))}</div>
          <div class="product-stock-status ${stockClass}"><span class="stock-status-dot" aria-hidden="true"></span><span>${sanitizeHTML(stockLabel(product))}</span></div>
          <div class="product-card-actions" data-card-actions="${product.id}">
            ${(() => {
                const inCart = (typeof cart !== 'undefined' && Array.isArray(cart))
                    ? cart.find(i => String(i.id) === String(product.id))
                    : null;
                const cartQty = inCart ? Math.max(0, Math.floor(Number(inCart.qty) || 0)) : 0;
                if (cartQty > 0 && !outOfStock) {
                    return `<div class="product-card-stepper" data-stepper-id="${product.id}" role="group" aria-label="${sanitizeHTML(name)} quantity">
                      <button type="button" class="stepper-btn" data-action="qty-dec" data-product-id="${product.id}" onclick="changeQty('${product.id}', -1)" aria-label="Decrease quantity">−</button>
                      <span class="stepper-val" aria-live="polite">${cartQty}</span>
                      <button type="button" class="stepper-btn" data-action="qty-inc" data-product-id="${product.id}" onclick="changeQty('${product.id}', 1)" aria-label="Increase quantity">+</button>
                    </div>`;
                }
                return `<button type="button" class="product-add-btn" data-action="add-cart" data-product-id="${product.id}" aria-label="${sanitizeHTML(addLabel)}" ${outOfStock ? 'disabled' : ''}>${_cartSVG}<span>${sanitizeHTML(catalogText('catalog.add', 'Add'))}</span></button>`;
            })()}
            ${outOfStock
                ? `<a class="product-wa-btn product-notify-btn" href="${waOrderURL(productName(product), product.minOrder || 100)}" target="_blank" rel="noopener" aria-label="${sanitizeHTML(catalogText('catalog.notify', 'Notify on WhatsApp'))}">${_waSVG}</a>`
                : `<a class="product-wa-btn" href="${waOrderURL(productName(product), 1000)}" target="_blank" rel="noopener" aria-label="${sanitizeHTML(whatsappLabel)}" title="${sanitizeHTML(whatsappLabel)}">${_waSVG}</a>`}
                    <button type="button" class="product-compare-btn ${isCompared(product.id)?'active':''}" data-compare-id="${product.id}" aria-pressed="${isCompared(product.id)?'true':'false'}" aria-label="${sanitizeHTML(catalogText('catalog.compareToggle','Compare {name}',{name:productName(product)}))}"><svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 3H5a2 2 0 00-2 2v5m11-7h5a2 2 0 012 2v5M3 14v5a2 2 0 002 2h5m4 0h5a2 2 0 002-2v-5"/></svg></button>
          </div>
        </div>
      </article>
    </li>`;
}

function syncProductCardSteppers() {
    if (typeof document === 'undefined' || !document.querySelectorAll) return;
    document.querySelectorAll('[data-card-actions]').forEach((wrap) => {
        const pid = wrap.getAttribute('data-card-actions');
        const p = (typeof PRODUCTS !== 'undefined' && Array.isArray(PRODUCTS))
            ? PRODUCTS.find(x => String(x.id) === String(pid))
            : null;
        if (!p || p.stock === 'out-of-stock') return;
        const inCart = (typeof cart !== 'undefined' && Array.isArray(cart))
            ? cart.find(i => String(i.id) === String(pid))
            : null;
        const qty = inCart ? Math.max(0, Math.floor(Number(inCart.qty) || 0)) : 0;
        const existingStepper = wrap.querySelector('.product-card-stepper');
        const existingAdd = wrap.querySelector('.product-add-btn');
        if (qty > 0) {
            if (existingStepper) {
                const valEl = existingStepper.querySelector('.stepper-val');
                if (valEl) valEl.textContent = String(qty);
            } else if (existingAdd) {
                const div = document.createElement('div');
                div.className = 'product-card-stepper';
                div.setAttribute('data-stepper-id', pid);
                div.setAttribute('role', 'group');
                div.setAttribute('aria-label', productName(p) + ' quantity');
                div.innerHTML = `<button type="button" class="stepper-btn" data-action="qty-dec" data-product-id="${pid}" onclick="changeQty('${pid}', -1)" aria-label="Decrease quantity">−</button><span class="stepper-val" aria-live="polite">${qty}</span><button type="button" class="stepper-btn" data-action="qty-inc" data-product-id="${pid}" onclick="changeQty('${pid}', 1)" aria-label="Increase quantity">+</button>`;
                existingAdd.replaceWith(div);
            }
        } else if (existingStepper) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'product-add-btn';
            btn.setAttribute('data-action', 'add-cart');
            btn.setAttribute('data-product-id', pid);
            btn.setAttribute('aria-label', catalogText('catalog.addLabel', 'Add ' + productName(p) + ' to cart', { name: productName(p) }));
            btn.innerHTML = `${_cartSVG}<span>${sanitizeHTML(catalogText('catalog.add', 'Add'))}</span>`;
            existingStepper.replaceWith(btn);
        }
    });
}
if (typeof window !== 'undefined') window.syncProductCardSteppers = syncProductCardSteppers;

function copyCatalogFilters(target, source) {
    target.categories = [...source.categories];
    target.dispatch = [...source.dispatch];
    target.grades = [...source.grades];
    target.minPrice = source.minPrice;
    target.maxPrice = source.maxPrice;
}

function filterSheetIsOpen() {
    return !!document.getElementById('catalogSidebar')?.classList?.contains('open');
}

function activeCatalogFilterState() {
    return filterSheetIsOpen() ? catalogDraftState : catalogState;
}

function updateRangeControls(state = activeCatalogFilterState()) {
    const min = document.getElementById('filterPriceMin');
    const max = document.getElementById('filterPriceMax');
    const legacy = document.getElementById('filterPriceRange');
    if (min) min.value = String(state.minPrice);
    if (max) max.value = String(state.maxPrice);
    if (legacy) legacy.value = String(state.maxPrice);
    const span = CATALOG_PRICE_MAX - CATALOG_PRICE_MIN;
    const start = ((state.minPrice - CATALOG_PRICE_MIN) / span * 100) + '%';
    const end = ((state.maxPrice - CATALOG_PRICE_MIN) / span * 100) + '%';
    if (min?.style?.setProperty) min.style.setProperty('--range-start', start);
    if (max?.style?.setProperty) max.style.setProperty('--range-start', end);
    const minLabel = document.getElementById('currentMinPriceLabel');
    const maxLabel = document.getElementById('currentMaxPriceLabel');
    if (minLabel) minLabel.textContent = '₹' + formatRupee(state.minPrice);
    if (maxLabel) maxLabel.textContent = '₹' + formatRupee(state.maxPrice);
    const apply = document.getElementById('filterApplyLabel');
    if (apply) {
        const source = currentSearchQuery ? (currentSearchResults || []) : PRODUCTS;
        apply.textContent = catalogText('catalog.apply', 'Show {n} products', { n: filterProductList(source, state).length });
    }
    const track = document.querySelector('.dual-range-track');
    if (track?.style?.setProperty) {
        track.style.setProperty('--range-start', start);
        track.style.setProperty('--range-end', end);
    }
    document.querySelectorAll('[data-price-preset]').forEach(button => {
        const active = Number(button.dataset.min) === state.minPrice && Number(button.dataset.max) === state.maxPrice;
        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    updateCatalogFilterCount();
}

function updateDraftCheckboxes() {
    document.querySelectorAll('[data-dispatch-filter]').forEach(input => {
        input.checked = catalogDraftState.dispatch.includes(input.dataset.dispatchFilter);
    });
    document.querySelectorAll('[data-grade-filter]').forEach(input => {
        input.checked = catalogDraftState.grades.includes(input.dataset.gradeFilter);
    });
}

function previewDraftFilters() {
    updateRangeControls(catalogDraftState);
}

function finishFilterChange(state) {
    state.page = 1;
    if (state === catalogDraftState) previewDraftFilters();
    else renderProducts();
}

function schedulePriceFilter() {
    clearTimeout(catalogFilterTimer);
    if (filterSheetIsOpen()) {
        previewDraftFilters();
        return;
    }
    catalogFilterTimer = setTimeout(() => {
        if (!filterSheetIsOpen()) renderProducts();
    }, 120);
}

function handlePriceRangeFilter(value) {
    ensureCatalogState();
    const state = activeCatalogFilterState();
    state.maxPrice = Math.min(CATALOG_PRICE_MAX, Math.max(state.minPrice, finiteNonNegative(value) || CATALOG_PRICE_MAX));
    state.page = 1;
    schedulePriceFilter();
}

function handleMinPriceFilter(value) {
    ensureCatalogState();
    const state = activeCatalogFilterState();
    state.minPrice = Math.min(state.maxPrice, Math.max(CATALOG_PRICE_MIN, finiteNonNegative(value) || CATALOG_PRICE_MIN));
    state.page = 1;
    schedulePriceFilter();
}

function applyPricePreset(min, max) {
    ensureCatalogState();
    const state = activeCatalogFilterState();
    const nextMin = Math.max(CATALOG_PRICE_MIN, finiteNonNegative(min));
    const nextMax = Math.min(CATALOG_PRICE_MAX, finiteNonNegative(max));
    if (nextMin > nextMax) return;
    state.minPrice = nextMin;
    state.maxPrice = nextMax;
    finishFilterChange(state);
}

function toggleCategoryFilter(category, checkbox) {
    ensureCatalogState();
    if (category === 'all') {
        filterProducts('all');
        return;
    }
    const selected = checkbox ? checkbox.checked : !catalogState.categories.includes(category);
    catalogState.categories = selected
        ? Array.from(new Set([...catalogState.categories, category]))
        : catalogState.categories.filter(item => item !== category);
    currentFilter = catalogState.categories.length === 1 ? catalogState.categories[0] : (catalogState.categories.length ? 'multi' : 'all');
    finishFilterChange(catalogState);
}

function filterProducts(category) {
    ensureCatalogState();
    if (category === 'all') catalogState.categories = [];
    else if (catalogState.categories.includes(category)) catalogState.categories = catalogState.categories.filter(item => item !== category);
    else catalogState.categories = Array.from(new Set([...catalogState.categories, category]));
    currentFilter = catalogState.categories.length === 1 ? catalogState.categories[0] : (catalogState.categories.length ? 'multi' : 'all');
    finishFilterChange(catalogState);
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById('products')?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
}

function removeCategoryFilter(category) {
    ensureCatalogState();
    catalogState.categories = catalogState.categories.filter(item => item !== category);
    currentFilter = catalogState.categories.length === 1 ? catalogState.categories[0] : (catalogState.categories.length ? 'multi' : 'all');
    finishFilterChange(catalogState);
}

function toggleCatalogListFilter(type, value, checked) {
    ensureCatalogState();
    const state = activeCatalogFilterState();
    const key = type === 'dispatch' ? 'dispatch' : 'grades';
    state[key] = checked
        ? Array.from(new Set([...state[key], value]))
        : state[key].filter(item => item !== value);
    finishFilterChange(state);
}

function removeCatalogListFilter(type, value) {
    toggleCatalogListFilter(type, value, false);
}

function clearFilterSheetDraft() {
    catalogDraftState.categories = [];
    catalogDraftState.dispatch = [];
    catalogDraftState.grades = [];
    catalogDraftState.minPrice = CATALOG_PRICE_MIN;
    catalogDraftState.maxPrice = CATALOG_PRICE_MAX;
    updateDraftCheckboxes();
    previewDraftFilters();
}

function applyProductFilters() {
    ensureCatalogState();
    copyCatalogFilters(catalogState, catalogDraftState);
    currentFilter = catalogState.categories.length === 1 ? catalogState.categories[0] : (catalogState.categories.length ? 'multi' : 'all');
    catalogState.page = 1;
    renderProducts();
    toggleFilterSheet(false);
}

function toggleFilterGroup(button) {
    if (!button) return;
    const body = document.getElementById(button.getAttribute('aria-controls'));
    if (!body) return;
    const expanded = button.getAttribute('aria-expanded') !== 'true';
    button.setAttribute('aria-expanded', String(expanded));
    body.hidden = !expanded;
}

function setCatalogDensity(density) {
    ensureCatalogState();
    if (!['compact', 'comfortable', 'list'].includes(density)) return;
    catalogState.density = density;
    try { localStorage.setItem('gb_catalog_density', density); } catch (_) { /* storage is optional */ }
    renderProducts();
}

function syncCatalogFacts() { /* removed with catalog stat cards */ }
function updateCategoryControls() {
    syncCatalogFacts();
    document.querySelectorAll('.filter-btn[data-category]').forEach(button => {
        const category = button.dataset.category;
        const active = category === 'all' ? catalogState.categories.length === 0 : catalogState.categories.includes(category);
        const count = category === 'all'
            ? PRODUCTS.length
            : PRODUCTS.filter(product => product.category === category).length;
        const countNode = button.querySelector('[data-category-count]');
        if (countNode) countNode.textContent = String(count);
        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    document.querySelectorAll('[data-dispatch-filter]').forEach(input => {
        input.checked = catalogState.dispatch.includes(input.dataset.dispatchFilter);
    });
    document.querySelectorAll('[data-grade-filter]').forEach(input => {
        input.checked = catalogState.grades.includes(input.dataset.gradeFilter);
    });
    updateRangeControls();
}

let categoryRailFrame = 0;
function updateCategoryRailEdges() {
    categoryRailFrame = 0;
    const rail = document.querySelector('.products-filters');
    if (!rail) return;
    const overflow = rail.scrollWidth - rail.clientWidth > 2;
    rail.classList.toggle('has-overflow', overflow);
    rail.classList.toggle('at-start', rail.scrollLeft <= 2);
    rail.classList.toggle('at-end', rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 2);
}

function scheduleCategoryRailUpdate() {
    if (categoryRailFrame || typeof window.requestAnimationFrame !== 'function') return;
    categoryRailFrame = window.requestAnimationFrame(updateCategoryRailEdges);
}

function updateDensityControls() {
    document.querySelectorAll('[data-density]').forEach(button => {
        const active = button.dataset.density === catalogState.density;
        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    document.getElementById('productsGrid')?.classList?.toggle('density-' + catalogState.density, true);
}

function updateCatalogFilterCount() {
    const count = catalogState.categories.length + catalogState.dispatch.length + catalogState.grades.length
        + (catalogState.minPrice > CATALOG_PRICE_MIN || catalogState.maxPrice < CATALOG_PRICE_MAX ? 1 : 0);
    const label = document.getElementById('filterCountLabel');
    if (label) label.textContent = count ? String(count) : '';
    const button = document.getElementById('catalogFilterButton');
    if (button) button.setAttribute('aria-label', catalogText('catalog.filterCount', 'Filters ({n})', { n: count }));
}

function restoreCatalogState() {
    let params = null;
    try { params = new URLSearchParams(window.location.search || ''); } catch (_) { params = null; }
    const validCategories = CATEGORY_DEFS.map(item => item.id);
    const categories = params ? (params.get('category') || '').split(',').filter(id => validCategories.includes(id)) : [];
    const dispatch = params ? (params.get('dispatch') || '').split(',').filter(id => DISPATCH_GROUPS.includes(id)) : [];
    const grades = params ? (params.get('grade') || '').split(',').filter(id => GRADE_GROUPS.includes(id)) : [];
    let density = params?.get('density') || '';
    if (!density) {
        try { density = localStorage.getItem('gb_catalog_density') || ''; } catch (_) { density = ''; }
    }
    const sort = params?.get('sort') || 'default';
    catalogState.categories = Array.from(new Set(categories));
    catalogState.dispatch = Array.from(new Set(dispatch));
    catalogState.grades = Array.from(new Set(grades));
    catalogState.minPrice = params ? Math.max(CATALOG_PRICE_MIN, Math.min(CATALOG_PRICE_MAX, finiteNonNegative(params.get('min')) || CATALOG_PRICE_MIN)) : CATALOG_PRICE_MIN;
    catalogState.maxPrice = params ? Math.max(catalogState.minPrice, Math.min(CATALOG_PRICE_MAX, finiteNonNegative(params.get('max')) || CATALOG_PRICE_MAX)) : CATALOG_PRICE_MAX;
    catalogState.density = ['compact', 'comfortable', 'list'].includes(density) ? density : 'compact';
    catalogState.sort = ['default', 'price-asc', 'price-desc', 'name-asc', 'newest', 'newest'].includes(sort) ? sort : 'default';
    catalogState.page = 1;
    currentFilter = catalogState.categories.length === 1 ? catalogState.categories[0] : (catalogState.categories.length ? 'multi' : 'all');
}

function ensureCatalogState() {
    if (catalogState.initialized) return;
    restoreCatalogState();
    catalogState.initialized = true;
    updateCategoryControls();
    updateDensityControls();
    const sort = document.getElementById('productsSort');
    if (sort) sort.value = catalogState.sort;
}

function syncCatalogUrl() {
    if (typeof history === 'undefined' || !history.replaceState || !window.location) return;
    try {
        const url = new URL(window.location.href);
        const set = (key, value) => value ? url.searchParams.set(key, value) : url.searchParams.delete(key);
        set('category', catalogState.categories.join(','));
        set('min', catalogState.minPrice > CATALOG_PRICE_MIN ? String(catalogState.minPrice) : '');
        set('max', catalogState.maxPrice < CATALOG_PRICE_MAX ? String(catalogState.maxPrice) : '');
        set('dispatch', catalogState.dispatch.join(','));
        set('grade', catalogState.grades.join(','));
        set('sort', catalogState.sort !== 'default' ? catalogState.sort : '');
        set('density', catalogState.density !== 'compact' ? catalogState.density : '');
        set('q', currentSearchQuery);
        history.replaceState(null, '', url.pathname + url.search + url.hash);
    } catch (_) { /* URL synchronization must never block filtering */ }
}

function renderProductsSkeleton(count = 8) {
    const grid = document.getElementById('productsGrid');
    if (!grid) return;
    grid.setAttribute('aria-busy', 'true');
    grid.innerHTML = Array.from({ length: count }, () => `
        <li class="product-card-item skeleton-card" aria-hidden="true">
            <div class="product-card industrial-card">
                <div class="skeleton-box skeleton-media"></div>
                <div class="product-card-body">
                    <div class="skeleton-box skeleton-line skeleton-line--sm"></div>
                    <div class="skeleton-box skeleton-line skeleton-line--lg"></div>
                    <div class="skeleton-box skeleton-line"></div>
                    <div class="skeleton-box skeleton-line skeleton-line--md"></div>
                    <div class="skeleton-box skeleton-btn"></div>
                </div>
            </div>
        </li>`).join('');
}

function renderEmptyProductsHTML(msg) {
    return `
        <li class="product-card-item products-empty">
            <div class="empty-state products-empty-state">
                <div class="empty-state__illus" aria-hidden="true">
                    <svg width="72" height="56" viewBox="0 0 72 56" fill="none">
                        <rect x="4" y="6" width="28" height="12" rx="3" fill="#9a2a1a" opacity=".85"/>
                        <rect x="36" y="6" width="32" height="12" rx="3" fill="#c2410c" opacity=".85"/>
                        <rect x="14" y="22" width="32" height="12" rx="3" fill="#f59e0b" opacity=".85"/>
                        <rect x="50" y="22" width="18" height="12" rx="3" fill="#9a2a1a" opacity=".7"/>
                        <rect x="4" y="38" width="28" height="12" rx="3" fill="#c2410c" opacity=".65"/>
                        <rect x="36" y="38" width="32" height="12" rx="3" fill="#9a2a1a" opacity=".65"/>
                    </svg>
                </div>
                <h3 class="empty-state__title">${sanitizeHTML(msg || catalogText('catalog.emptyTitle', 'No bricks match these filters'))}</h3>
                <p class="empty-state__desc">${sanitizeHTML(catalogText('catalog.emptyText', 'Try another category or widen the price range.'))}</p>
                <button type="button" class="btn btn-primary btn-sm" onclick="resetProductFilters()">${sanitizeHTML(catalogText('catalog.clearFilters', 'Clear filters'))}</button>
            </div>
        </li>`;
}

function resetPriceFilter() {
    ensureCatalogState();
    catalogState.minPrice = CATALOG_PRICE_MIN;
    catalogState.maxPrice = CATALOG_PRICE_MAX;
    catalogState.page = 1;
    renderProducts();
}

function clearProductSearch() {
    ensureCatalogState();
    currentSearchQuery = '';
    currentSearchResults = null;
    const input = document.getElementById('navSearch');
    if (input) input.value = '';
    renderProducts();
}

function resetProductFilters() {
    ensureCatalogState();
    if (filterSheetIsOpen()) {
        clearFilterSheetDraft();
        return;
    }
    clearTimeout(catalogFilterTimer);
    currentSearchQuery = '';
    currentSearchResults = null;
    catalogState.categories = [];
    catalogState.dispatch = [];
    catalogState.grades = [];
    catalogState.minPrice = CATALOG_PRICE_MIN;
    catalogState.maxPrice = CATALOG_PRICE_MAX;
    catalogState.page = 1;
    currentFilter = 'all';
    const input = document.getElementById('navSearch');
    if (input) input.value = '';
    renderProducts();
}

function catalogListLabel(type, value) {
    if (type === 'dispatch') {
        return catalogText(value === 'same-day' ? 'catalog.dispatch.sameDay' : 'catalog.dispatch.scheduled', value);
    }
    const keys = {
        a: 'catalog.grade.a', heavy: 'catalog.grade.heavy', first: 'catalog.grade.first',
        standard: 'catalog.grade.standard', machine: 'catalog.grade.machine'
    };
    return catalogText(keys[value] || '', value);
}

function renderActiveFilterChips() {
    const host = document.getElementById('activeFilterChips');
    if (!host) return;
    const chips = [];
    catalogState.categories.forEach(category => {
        const label = categoryLabel(category);
        chips.push(`<button type="button" class="active-filter-chip" onclick="removeCategoryFilter('${category}')" aria-label="${sanitizeHTML(catalogText('catalog.removeFilter', 'Remove {name}', { name: label }))}">${sanitizeHTML(label)} <span aria-hidden="true">✕</span></button>`);
    });
    if (catalogState.minPrice > CATALOG_PRICE_MIN || catalogState.maxPrice < CATALOG_PRICE_MAX) {
        const price = catalogState.minPrice > CATALOG_PRICE_MIN
            ? `${catalogText('catalog.minPrice', 'Min ₹{price}', { price: formatRupee(catalogState.minPrice) })} · ${catalogText('catalog.maxPrice', 'Max ₹{price}', { price: formatRupee(catalogState.maxPrice) })}`
            : catalogText('catalog.maxPrice', 'Max ₹{price}', { price: formatRupee(catalogState.maxPrice) });
        chips.push(`<button type="button" class="active-filter-chip" onclick="resetPriceFilter()" aria-label="${sanitizeHTML(catalogText('catalog.removeFilter', 'Remove {name}', { name: price }))}">${sanitizeHTML(price)}${sanitizeHTML(catalogText('catalog.perPiece', '/ pc'))} <span aria-hidden="true">✕</span></button>`);
    }
    catalogState.dispatch.forEach(value => {
        const label = catalogListLabel('dispatch', value);
        chips.push(`<button type="button" class="active-filter-chip" onclick="removeCatalogListFilter('dispatch', '${value}')" aria-label="${sanitizeHTML(catalogText('catalog.removeFilter', 'Remove {name}', { name: label }))}">${sanitizeHTML(label)} <span aria-hidden="true">✕</span></button>`);
    });
    catalogState.grades.forEach(value => {
        const label = catalogListLabel('grade', value);
        chips.push(`<button type="button" class="active-filter-chip" onclick="removeCatalogListFilter('grade', '${value}')" aria-label="${sanitizeHTML(catalogText('catalog.removeFilter', 'Remove {name}', { name: label }))}">${sanitizeHTML(label)} <span aria-hidden="true">✕</span></button>`);
    });
    if (currentSearchQuery) {
        const label = catalogText('catalog.search', 'Search') + ': ' + currentSearchQuery;
        chips.push(`<button type="button" class="active-filter-chip" onclick="clearProductSearch()">${sanitizeHTML(label)} <span aria-hidden="true">✕</span></button>`);
    }
    if (chips.length) chips.push(`<button type="button" class="active-filter-chip active-filter-chip--clear" onclick="resetProductFilters()">${sanitizeHTML(catalogText('catalog.clearAll', 'Clear all'))}</button>`);
    host.innerHTML = chips.join('');
    host.hidden = chips.length === 0;
}

function updateCardImagePriority(item, index, firstRowCount = catalogFirstRowCount()) {
    const img = item.querySelector?.('.product-card-img');
    if (!img) return;
    img.loading = index < firstRowCount ? 'eager' : 'lazy';
    if (index === 0) img.setAttribute('fetchpriority', 'high');
    else img.removeAttribute('fetchpriority');
}

function syncProductImageStates(root) {
    if (!root?.querySelectorAll) return;
    root.querySelectorAll('.product-card-picture.is-loading').forEach(picture => {
        const img = picture.querySelector('.product-card-img');
        if (!img) return;
        if (img.complete) {
            if (img.naturalWidth > 0) {
                picture.classList.remove('is-loading');
                picture.classList.add('is-loaded');
            } else {
                handleProductImageError(img);
            }
        }
    });
}

function handleProductImageLoad(img) {
    const picture = img.closest?.('.product-card-picture');
    if (!picture) return;
    picture.classList.remove('is-loading', 'is-error');
    picture.classList.add('is-loaded');
}

function handleProductImageError(img) {
    if (!img || img.dataset.failed === '1') return;
    img.dataset.failed = '1';
    const picture = img.closest?.('.product-card-picture');
    picture?.classList.remove('is-loading');
    picture?.classList.add('is-error');
    img.removeAttribute('srcset');
    picture?.querySelectorAll('source').forEach(source => source.removeAttribute('srcset'));
    img.src = BRICK_PLACEHOLDER_SVG;
}

function updateCatalogLoadMore(shown, total) {
    const host = document.getElementById('catalogLoadMore');
    if (!host) return;
    host.hidden = shown >= total;
    const button = document.getElementById('loadMoreProducts');
    if (button) {
        button.textContent = catalogText('catalog.loadMore', 'Load more');
        button.setAttribute('aria-label', catalogText('catalog.showing', 'Showing {shown} of {total}', { shown, total }));
    }
}

function loadMoreProducts() {
    ensureCatalogState();
    const firstNewIndex = catalogState.page * CATALOG_PAGE_SIZE;
    catalogState.page += 1;
    renderProducts();
    const grid = document.getElementById('productsGrid');
    const firstNewCard = grid?.querySelectorAll?.('.product-card-item')[firstNewIndex];
    const target = firstNewCard?.querySelector?.('.product-card-name-btn');
    if (target && typeof target.focus === 'function') target.focus();
}

function renderProducts(filter, options = {}) {
    try {
        return renderProductsSafe(filter, options);
    } catch (err) {
        // A bad product record or a broken image URL must never blank the page.
        if (typeof console !== 'undefined' && console.error) console.error('[catalog] render failed:', err);
        const grid = document.getElementById('productsGrid');
        if (grid) {
            grid.setAttribute('aria-busy', 'false');
            grid.innerHTML = renderEmptyProductsHTML(catalogText('catalog.emptyTitle', 'No bricks match these filters'));
        }
        if (typeof showToast === 'function') {
            showToast(catalogText('catalog.renderError', 'Catalog could not update. Please refresh.'), 'error');
        }
        return false;
    }
}

function renderProductsSafe(filter, options = {}) {
    const grid = document.getElementById('productsGrid');
    if (!grid) return;
    ensureCatalogState();
    updateCompareCount();
    renderRecentlyViewed();
    if (typeof filter === 'string') {
        catalogState.categories = filter === 'all' ? [] : (CATEGORY_DEFS.some(item => item.id === filter) ? [filter] : []);
        currentFilter = catalogState.categories.length ? catalogState.categories[0] : 'all';
        catalogState.page = 1;
    }
    if (Object.prototype.hasOwnProperty.call(options, 'query')) {
        currentSearchQuery = String(options.query || '').trim();
        currentSearchResults = currentSearchQuery && Array.isArray(options.products)
            ? options.products.slice()
            : null;
        catalogState.page = 1;
    }
    if (options.sortBy) catalogState.sort = options.sortBy;

    const source = currentSearchQuery ? (currentSearchResults || []) : PRODUCTS;
    const filtered = sortProductList(filterProductList(source, catalogState), catalogState.sort);
    const visible = filtered.slice(0, catalogState.page * CATALOG_PAGE_SIZE);
    const count = document.getElementById('productsCount');
    const live = document.getElementById('catalogLiveRegion');
    const countText = filtered.length === 1
        ? catalogText('catalog.countOne', '1 product')
        : catalogText('catalog.count', '{n} products', { n: filtered.length });
    if (count) count.textContent = countText;
    if (live) live.textContent = catalogText('catalog.showing', 'Showing {shown} of {total}', { shown: visible.length, total: filtered.length });

    updateCategoryControls();
    updateDensityControls();
    scheduleCategoryRailUpdate();
    renderActiveFilterChips();
    updateCatalogLoadMore(visible.length, filtered.length);
    syncCatalogUrl();
    grid.setAttribute('aria-busy', 'false');

    if (!filtered.length) {
        const emptyMsg = currentSearchQuery
            ? `${catalogText('catalog.emptyTitle', 'No bricks match these filters')}: ${currentSearchQuery}`
            : catalogText('catalog.emptyTitle', 'No bricks match these filters');
        grid.innerHTML = renderEmptyProductsHTML(emptyMsg);
        return;
    }

    ['compact', 'comfortable', 'list'].forEach(density => grid.classList?.remove('density-' + density));
    grid.classList?.add('density-' + catalogState.density);

    // The Node test harness intentionally has no DOM implementation. Keep a
    // small string-render fallback while browsers reuse keyed card nodes so a
    // filter or sort never reloads an image that is already on screen.
    if (typeof document.createElement !== 'function' || typeof grid.querySelectorAll !== 'function' || typeof grid.replaceChildren !== 'function') {
        grid.innerHTML = visible.map((product, index) => renderProductCard(product, index)).join('');
        return;
    }

    const fragment = document.createDocumentFragment();
    const firstRowCount = catalogFirstRowCount();
    visible.forEach((product, index) => {
        const key = String(product.id);
        const renderKey = `${isHindi() ? 'hi' : 'en'}:${Array.isArray(wishlist) && wishlist.includes(product.id) ? '1' : '0'}`;
        let item = renderedProductCards.get(key);
        const article = item?.querySelector?.('.product-card');
        if (!item || article?.dataset.renderKey !== renderKey) {
            const template = document.createElement('template');
            template.innerHTML = renderProductCard(product, index);
            item = template.content.firstElementChild;
            renderedProductCards.set(key, item);
        }
        updateCardImagePriority(item, index, firstRowCount);
        fragment.appendChild(item);
    });
    grid.replaceChildren(fragment);
    syncProductImageStates(grid);
}

function sortProducts(sortBy) {
    ensureCatalogState();
    catalogState.sort = ['default', 'price-asc', 'price-desc', 'name-asc', 'newest', 'newest'].includes(sortBy) ? sortBy : 'default';
    catalogState.page = 1;
    const sortEl = document.getElementById('productsSort');
    if (sortEl) sortEl.value = catalogState.sort;
    renderProducts();
}

function triggerCartBounce(btn) {
    btn.classList.add('cart-bounce');
    setTimeout(() => btn.classList.remove('cart-bounce'), 500);
}

// Single entry point for the card "Add to Cart" tap. Guards against rapid
// duplicate taps (which would silently add extra pieces), keeps the cart-count
// update immediate (addCartItem -> updateCartUI) and gives haptic + bounce feedback.
function handleAddToCart(btn, id) {
    if (!btn || btn.dataset.busy === '1') return;
    const safeId = Number(id);
    const product = PRODUCTS.find(p => Number(p.id) === safeId);
    if (!product) {
        showToast(catalogText('catalog.toast.unavailable', 'This product is unavailable right now.'), 'error');
        return;
    }
    btn.dataset.busy = '1';
    btn.setAttribute('aria-disabled', 'true');
    triggerCartBounce(btn);
    const originalContent = btn.innerHTML;
    const added = (typeof addCartItem === 'function')
        ? addCartItem(product, 1)
        : (typeof addToCart === 'function' ? addToCart(product.id, 1) !== false : false);
    if (!added) {
        btn.dataset.busy = '0';
        btn.removeAttribute('aria-disabled');
        showToast(catalogText('catalog.toast.unavailable', 'Could not add this item. Please try again.'), 'error');
        return;
    }
    btn.classList.add('is-added');
    btn.innerHTML = `${_checkSVG}<span>${sanitizeHTML(catalogText('catalog.added', 'Added'))}</span>`;
    // Single toast is emitted by cart.js addCartItem() to avoid duplicate/conflicting messages.
    if (typeof navigator.vibrate === 'function') navigator.vibrate(10);
    setTimeout(function () {
        btn.dataset.busy = '0';
        btn.removeAttribute('aria-disabled');
        btn.classList.remove('is-added');
        if (btn.isConnected) btn.innerHTML = originalContent;
    }, 450);
}

// The same sidebar is a sticky desktop panel and a staged mobile bottom sheet.
function filterSheetUsesMobileLayout() {
    return !window.matchMedia || window.matchMedia('(max-width: 899px)').matches;
}

function syncFilterSheetMode() {
    const sb = document.getElementById('catalogSidebar');
    if (!sb) return;
    const mobile = filterSheetUsesMobileLayout();
    const open = mobile && sb.classList.contains('open');
    sb.setAttribute?.('role', mobile ? 'dialog' : 'complementary');
    if (mobile) sb.setAttribute?.('aria-modal', 'true');
    else sb.removeAttribute?.('aria-modal');
    // The sidebar is only a modal sheet on phones. On desktop it is a normal
    // sticky column, so it must stay exposed even when no sheet is "open".
    const hidden = mobile && !open;
    sb.setAttribute?.('aria-hidden', String(hidden));
    if ('inert' in sb) sb.inert = hidden;
    const bd = document.getElementById('filterSheetBackdrop');
    if (!mobile) {
        sb.classList.remove('open');
        bd?.classList.remove('open');
    }
}

function toggleFilterSheet(force) {
    const sb = document.getElementById('catalogSidebar');
    if (!sb || !filterSheetUsesMobileLayout()) return;
    const wasOpen = sb.classList.contains('open');
    const isOpen = (typeof force === 'boolean') ? force : !wasOpen;
    if (isOpen === wasOpen) return;
    const bd = document.getElementById('filterSheetBackdrop');
    const btn = document.getElementById('catalogFilterButton');
    if (isOpen) {
        copyCatalogFilters(catalogDraftState, catalogState);
        updateDraftCheckboxes();
        updateRangeControls(catalogDraftState);
    }
    sb.classList.toggle('open', isOpen);
    if (bd) bd.classList.toggle('open', isOpen);
    sb.setAttribute?.('aria-hidden', String(!isOpen));
    if ('inert' in sb) sb.inert = !isOpen;
    if (isOpen) overlayLock();
    else overlayUnlock();
    if (btn) btn.setAttribute('aria-expanded', String(isOpen));
    if (isOpen) sb.querySelector?.('.filter-sheet-close')?.focus?.({ preventScroll: true });
    else btn?.focus?.({ preventScroll: true });
}

syncFilterSheetMode();
if (window.matchMedia) {
    const filterLayoutQuery = window.matchMedia('(max-width: 899px)');
    if (typeof filterLayoutQuery.addEventListener === 'function') {
        filterLayoutQuery.addEventListener('change', syncFilterSheetMode);
    }
}

const PD_GRADES = {
    'shiv-eent': [['Shiv Eent', 12], ['Premium Red', 10], ['Standard', 8]],
    'awwal': [['Awwal', 7.05], ['Laal Peti', 6.25], ['Standard', 8]],
    'laal-peti': [['Laal Peti', 6.25], ['Awwal', 7.05], ['Standard', 8]],
    'premium': [['Premium Red', 10], ['Shiv Eent', 12], ['Standard', 8]],
    'machine-made': [['Machine Wirecut', 11], ['Premium Red', 10], ['Shiv Eent', 12]],
    'standard': [['Standard', 8], ['Laal Peti', 6.25], ['Awwal', 7.05]]
};
const PD_GRADE_HI = {
    'Shiv Eent': 'शिव ईंट', 'Premium Red': 'प्रीमियम लाल',
    'Standard': 'स्टैंडर्ड', 'Awwal': 'आव्वल', 'Laal Peti': 'लाल पेटी',
    'Machine Wirecut': 'मशीन वायरकट'
};

function pdGradeLabel(name) {
    if (!isHindi()) return name;
    const product = PRODUCTS.find(item => item.name === name);
    return PD_GRADE_HI[name] || (product ? productGrade(product) : name);
}

function selectedPdProduct() {
    const content = document.getElementById('pdContent');
    return PRODUCTS.find(item => item.id === Number(content?.dataset.productId));
}

function openProductDetail(id) {
    const p = PRODUCTS.find(x => x.id === Number(id));
    if (!p) return;
    const content = document.getElementById('pdContent');
    if (!content) return;
    const baseGrades = PD_GRADES[p.category] || [[p.name, p.price]];
    const grades = baseGrades.some((grade) => grade[1] === p.price) ? baseGrades : [[p.name, p.price], ...baseGrades];
    const related = PRODUCTS.filter(item => item.id !== p.id).sort((a, b) => Number(b.category === p.category) - Number(a.category === p.category)).slice(0, 2);
    const galleryProducts = [p, ...related];
    const minOrder = finiteNonNegative(p.minOrder) || 100;
    content.dataset.productId = String(p.id);
    content.dataset.grade = grades[0][0];
    content.dataset.unitPrice = String(grades[0][1]);
    content.dataset.minOrder = String(minOrder);
    content.innerHTML = `
        <div class="pd-layout">
            <section class="pd-gallery-column">
                <div class="gk-3d-stage gk-3d-stage--product" id="product3dStage" data-3d-scene="product-brick">
                    <div class="gk-3d-dims"><span>9 × 4.5 × 3 in</span></div>
                    <div class="gk-3d-controls" aria-label="Rotate and zoom 3D brick">
                        <button type="button" class="gk-3d-btn" data-3d-rot="left" aria-label="Rotate left">↺</button>
                        <button type="button" class="gk-3d-btn" data-3d-rot="right" aria-label="Rotate right">↻</button>
                        <button type="button" class="gk-3d-btn" data-3d-rot="in" aria-label="Zoom in">+</button>
                        <button type="button" class="gk-3d-btn" data-3d-rot="out" aria-label="Zoom out">−</button>
                    </div>
                </div>
                <div class="pd-gallery" aria-label="${sanitizeHTML(catalogText('catalog.quick.gallery', '{name} image gallery', { name: productName(p) }))}">
                    ${galleryProducts.map((item, i) => {
                        const image = item.img || 'src/assets/images/brick-product-1.jpg';
                        const webp = item.imageWebp || image;
                        return `<figure><picture class="pd-gallery-picture"><source type="image/webp" srcset="${sanitizeHTML(imageVariant(webp, 320))} 320w, ${sanitizeHTML(webp)} 640w" sizes="(max-width: 767px) 100vw, 440px"><img src="${sanitizeHTML(image)}" srcset="${sanitizeHTML(imageVariant(image, 320))} 320w, ${sanitizeHTML(image)} 640w" sizes="(max-width: 767px) 100vw, 440px" alt="${sanitizeHTML(productName(p))} — ${i + 1}" width="640" height="480" loading="${i ? 'lazy' : 'eager'}" decoding="async" onerror="this.onerror=null;this.src=window.BRICK_PLACEHOLDER_SVG;"></picture><figcaption>${i ? sanitizeHTML(productName(related[i - 1])) : sanitizeHTML(productGrade(p))}</figcaption></figure>`;
                    }).join('')}
                </div>
                <div class="pd-gallery-dots" role="group" aria-label="${sanitizeHTML(catalogText('catalog.quick.gallery', '{name} image gallery', { name: productName(p) }))}">
                    ${galleryProducts.map((_, i) => `<button type="button" class="${i === 0 ? 'is-active' : ''}" data-gallery-dot="${i}" aria-label="${i + 1}" aria-pressed="${i === 0}"></button>`).join('')}
                </div>
                <div class="pd-section-title">${sanitizeHTML(catalogText('catalog.quick.specs', 'Specifications'))}</div>
                <div class="pd-spec-wrap">
                    <table class="pd-spec-table"><tbody>
                        <tr><td>${sanitizeHTML(catalogText('catalog.quick.material', 'Material'))}</td><td>${sanitizeHTML(catalogText('catalog.quick.materialValue', 'Red clay masonry brick'))}</td></tr>
                        <tr><td>${sanitizeHTML(catalogText('catalog.quick.size', 'Nominal size'))}</td><td>${sanitizeHTML(p.size || '230 × 110 × 70 mm')}</td></tr>
                        <tr><td>${sanitizeHTML(catalogText('catalog.quick.selectedGrade', 'Selected grade'))}</td><td id="pdSpecGrade">${sanitizeHTML(pdGradeLabel(grades[0][0]))}</td></tr>
                        <tr><td>${sanitizeHTML(catalogText('catalog.quick.trolleyLoad', 'Trolley load'))}</td><td>4,000 ${sanitizeHTML(catalogText('studio.bricks', 'Bricks'))}</td></tr>
                        <tr><td>${sanitizeHTML(catalogText('catalog.quick.trolleyRate', 'Trolley rate'))}</td><td id="pdTrolleyRate">₹${formatRupee(trolleyPrice(p))}</td></tr>
                        <tr><td>${sanitizeHTML(catalogText('catalog.quick.stock', 'Stock'))}</td><td>${sanitizeHTML(stockLabel(p))}</td></tr>
                    </tbody></table>
                </div>
            </section>
            <section class="pd-info">
                <span class="sec-tag">${sanitizeHTML(categoryLabel(p.category))}</span>
                <h3 class="pd-title">${sanitizeHTML(productName(p))}</h3>
                <div class="pd-price" id="pdCurrentPrice">₹${formatRupee(p.price)} <small>${sanitizeHTML(catalogText('catalog.perPiece', '/ pc'))}</small></div>
                <div class="pd-rate-summary">
                    <span><strong id="pdPerThousandRate">₹${formatRupee(perThousand(p.price))}</strong> ${sanitizeHTML(catalogText('catalog.perThousandUnit', 'per 1,000 pcs'))}</span>
                    <span><strong id="pdSummaryTrolleyRate">₹${formatRupee(trolleyPrice(p))}</strong> ${sanitizeHTML(catalogText('catalog.quick.trolleyRate', 'Trolley rate'))}</span>
                </div>
                <p class="pd-copy">${sanitizeHTML(productDescription(p))}</p>
                <div class="pd-section-title">${sanitizeHTML(catalogText('catalog.quick.chooseGrade', 'Choose grade'))}</div>
                <div class="pd-grade-select" role="group" aria-label="${sanitizeHTML(catalogText('catalog.quick.chooseGrade', 'Choose grade'))}">
                    ${grades.map((grade, i) => `<button type="button" class="pd-grade-option${i === 0 ? ' is-active' : ''}" data-grade-price="${grade[1]}" data-grade-name="${sanitizeHTML(grade[0])}" aria-pressed="${i === 0}"><strong>${sanitizeHTML(pdGradeLabel(grade[0]))}</strong><span>₹${formatRupee(grade[1])} ${sanitizeHTML(catalogText('catalog.perPiece', '/ pc'))}</span></button>`).join('')}
                </div>
                <div class="pd-feature-list">${productFeatures(p).map(feature => `<span>✓ ${sanitizeHTML(feature)}</span>`).join('')}</div>
                <div class="pd-quantity-block">
                    <div class="pd-qty-row">
                        <span>${sanitizeHTML(catalogText('catalog.quick.quantity', 'Quantity'))}</span>
                        <div class="pd-qty-controls">
                            <button type="button" class="qty-btn" onclick="changePdQty(-1)" aria-label="${sanitizeHTML(catalogText('catalog.quick.decrease', 'Decrease quantity'))}">−</button>
                            <input type="number" id="pdQty" class="qty-val" value="${minOrder}" min="${minOrder}" step="100" inputmode="numeric" aria-label="${sanitizeHTML(catalogText('catalog.quick.quantity', 'Quantity'))}" oninput="updatePdTotals()" onblur="normalizePdQuantity()">
                            <button type="button" class="qty-btn" onclick="changePdQty(1)" aria-label="${sanitizeHTML(catalogText('catalog.quick.increase', 'Increase quantity'))}">+</button>
                        </div>
                    </div>
                    <p class="pd-min-order">${sanitizeHTML(catalogText('catalog.quick.minOrder', 'Minimum {n} bricks', { n: minOrder }))}</p>
                    <div class="pd-total-row"><span>${sanitizeHTML(catalogText('catalog.quick.total', 'Estimated total'))}</span><strong id="pdEstimatedTotal">₹${formatRupee(p.price * minOrder)}</strong></div>
                </div>
                <form class="pd-delivery" onsubmit="checkPdDelivery(event)">
                    <div class="pd-section-title">${sanitizeHTML(catalogText('catalog.quick.delivery', 'Delivery estimate'))}</div>
                    <div class="pd-delivery-controls">
                        <input type="text" id="pdPincode" inputmode="numeric" pattern="[0-9]{6}" maxlength="6" autocomplete="postal-code" placeholder="${sanitizeHTML(catalogText('catalog.quick.pincode', '6-digit pincode'))}" aria-label="${sanitizeHTML(catalogText('catalog.quick.pincode', '6-digit pincode'))}">
                        <button type="submit" class="btn btn-outline btn-sm">${sanitizeHTML(catalogText('catalog.quick.checkDelivery', 'Check'))}</button>
                    </div>
                    <div id="pdDeliveryResult" class="pd-delivery-result" aria-live="polite">${sanitizeHTML(catalogText('catalog.quick.deliveryUnknown', 'Enter a valid pincode to check delivery.'))}</div>
                </form>
            </section>
        </div>`;
    const modal = document.getElementById('productModal');
    if (!modal) return;
    if (window.Gurukripa3D) {
        const tints = { 'shiv-eent': '#A8402A', 'awwal': '#B84B31', 'laal-peti': '#C95E42', 'premium': '#92301E', 'machine-made': '#9E3A26', 'standard': '#B0543C' };
        window.Gurukripa3D.setProductTint(tints[p.category] || '#A8402A');
        const stage = document.getElementById('product3dStage');
        if (stage) window.Gurukripa3D.mount(stage);
    }
    const changed = !modal.classList.contains('open');
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    modal.removeAttribute('inert');
    const body = document.getElementById('productModalBody');
    if (body) body.scrollTop = 0;
    updatePdTotals();
    if (changed) overlayLock();
}

function refreshProductDetailLanguage() {
    const content = document.getElementById('pdContent');
    const modal = document.getElementById('productModal');
    if (!content || !modal?.classList.contains('open') || !content.dataset.productId) return;

    const id = content.dataset.productId;
    const grade = content.dataset.grade;
    const unitPrice = content.dataset.unitPrice;
    const quantity = readPdQty();
    const pincode = document.getElementById('pdPincode')?.value || '';
    const deliveryChecked = document.getElementById('pdDeliveryResult')?.dataset.checked === '1';
    const gallery = content.querySelector('.pd-gallery');
    const galleryIndex = gallery?.clientWidth ? Math.round(gallery.scrollLeft / gallery.clientWidth) : 0;
    const body = document.getElementById('productModalBody');
    const scrollTop = body?.scrollTop || 0;

    openProductDetail(id);
    const restoredContent = document.getElementById('pdContent');
    if (!restoredContent) return;
    restoredContent.dataset.grade = grade;
    restoredContent.dataset.unitPrice = unitPrice;
    const qtyInput = document.getElementById('pdQty');
    if (qtyInput) qtyInput.value = String(quantity);
    restoredContent.querySelectorAll('.pd-grade-option').forEach((option) => {
        const active = option.dataset.gradeName === grade;
        option.classList.toggle('is-active', active);
        option.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    updatePdTotals();

    const restoredPin = document.getElementById('pdPincode');
    if (restoredPin) restoredPin.value = pincode;
    if (deliveryChecked && pincode.length === 6) checkPdDelivery();
    const restoredGallery = restoredContent.querySelector('.pd-gallery');
    if (restoredGallery) restoredGallery.scrollLeft = restoredGallery.clientWidth * galleryIndex;
    if (body) body.scrollTop = scrollTop;
}

function updatePdGrade(button) {
    const content = document.getElementById('pdContent');
    if (!content || !button) return;
    const price = Number(button.dataset.gradePrice);
    if (!Number.isFinite(price) || price <= 0) return;
    content.dataset.grade = button.dataset.gradeName || 'Selected grade';
    content.dataset.unitPrice = String(price);
    content.querySelectorAll('.pd-grade-option').forEach((option) => {
        const active = option === button;
        option.classList.toggle('is-active', active);
        option.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    updatePdTotals();
}

function readPdQty() {
    const content = document.getElementById('pdContent');
    const min = finiteNonNegative(content?.dataset.minOrder) || 100;
    return clampQuantity(document.getElementById('pdQty')?.value, min, 100);
}

function normalizePdQuantity() {
    const input = document.getElementById('pdQty');
    if (!input) return;
    input.value = String(readPdQty());
    updatePdTotals();
}

function updatePdTotals() {
    const content = document.getElementById('pdContent');
    const p = selectedPdProduct();
    if (!content || !p) return;
    const price = finiteNonNegative(content.dataset.unitPrice) || finiteNonNegative(p.price);
    const qty = readPdQty();
    const current = document.getElementById('pdCurrentPrice');
    const footerPrice = document.getElementById('pdStickyPrice');
    const spec = document.getElementById('pdSpecGrade');
    const total = document.getElementById('pdEstimatedTotal');
    const footerTotal = document.getElementById('pdFooterTotal');
    const trolley = document.getElementById('pdTrolleyRate');
    const perThousandRate = document.getElementById('pdPerThousandRate');
    const summaryTrolleyRate = document.getElementById('pdSummaryTrolleyRate');
    const resolvedTrolleyPrice = price === p.price ? trolleyPrice(p) : price * 4000;
    if (current) current.innerHTML = `₹${formatRupee(price)} <small>${sanitizeHTML(catalogText('catalog.perPiece', '/ pc'))}</small>`;
    if (footerPrice) footerPrice.innerHTML = `₹${formatRupee(price)}<small>${sanitizeHTML(catalogText('catalog.perPiece', '/ pc'))}</small>`;
    if (spec) spec.textContent = pdGradeLabel(content.dataset.grade);
    if (total) total.textContent = '₹' + formatRupee(price * qty);
    if (footerTotal) footerTotal.textContent = '₹' + formatRupee(price * qty);
    if (perThousandRate) perThousandRate.textContent = '₹' + formatRupee(perThousand(price));
    if (summaryTrolleyRate) summaryTrolleyRate.textContent = '₹' + formatRupee(resolvedTrolleyPrice);
    if (trolley) trolley.textContent = '₹' + formatRupee(resolvedTrolleyPrice);
    const whatsapp = document.getElementById('pdWhatsappAction');
    if (whatsapp) {
        whatsapp.href = waOrderURL(`${productName(p)} — ${pdGradeLabel(content.dataset.grade)}`, qty);
        whatsapp.setAttribute('aria-label', catalogText('catalog.whatsapp', 'Order on WhatsApp'));
    }
    const result = document.getElementById('pdDeliveryResult');
    if (result?.dataset.checked === '1' && document.getElementById('pdPincode')?.value.length === 6) checkPdDelivery();
}

function checkPdDelivery(event) {
    if (event) event.preventDefault();
    const input = document.getElementById('pdPincode');
    const result = document.getElementById('pdDeliveryResult');
    if (!input || !result) return;
    const pin = String(input.value || '').trim();
    result.dataset.checked = pin.length === 6 ? '1' : '0';
    if (typeof window.checkPincodeDelivery !== 'function') {
        result.textContent = catalogText('catalog.quick.deliveryUnknown', 'Enter a valid pincode to check delivery.');
        return;
    }
    const trolleys = Math.max(1, Math.ceil(readPdQty() / 4000));
    const delivery = window.checkPincodeDelivery(pin, trolleys, 'trolley');
    if (!delivery.found) {
        result.textContent = delivery.error || catalogText('catalog.quick.deliveryUnknown', 'Enter a valid pincode to check delivery.');
        return;
    }
    const freight = delivery.charge === 0
        ? catalogText('catalog.quick.deliveryFree', 'Free delivery')
        : `${catalogText('catalog.quick.deliveryCharge', 'Estimated freight')}: ₹${formatRupee(delivery.charge)}`;
    result.innerHTML = `<strong>${sanitizeHTML(delivery.area)}</strong><span>${sanitizeHTML(delivery.zone)} · ${delivery.km} km</span><span>${sanitizeHTML(freight)}</span><span>${sanitizeHTML(delivery.eta)}</span><small>${sanitizeHTML(delivery.accessNotice)}</small>`;
}

function addPdToCart() {
    const content = document.getElementById('pdContent');
    const p = selectedPdProduct();
    if (!p || !content) {
        showToast(catalogText('catalog.toast.unavailable', 'This product is unavailable right now.'), 'error');
        return;
    }
    const qty = normalizeCartQty ? normalizeCartQty(readPdQty(), 0) : readPdQty();
    const price = finiteNonNegative(content.dataset.unitPrice) || finiteNonNegative(p.price);
    if (!Number.isFinite(qty) || qty <= 0 || !Number.isFinite(price) || price <= 0) {
        showToast(catalogText('catalog.toast.unavailable', 'Please select a valid quantity and grade.'), 'error');
        return;
    }
    const grade = content.dataset.grade || p.grade || p.name;
    const added = (typeof addCartItem === 'function')
        ? addCartItem({ ...p, price, grade }, qty)
        : false;
    if (!added) {
        showToast(catalogText('catalog.toast.unavailable', 'Could not add this item. Please try again.'), 'error');
        return;
    }
    closeProductModal();
    if (window.GBiOS) { GBiOS.island(catalogText('catalog.add', 'Added')); if (typeof GBiOS.haptic === 'function') GBiOS.haptic(); }
}

function addPdToEnquiry() {
    const p = selectedPdProduct();
    if (!p) return;
    closeProductModal();
    if (window.GBiOS && typeof GBiOS.openOrder === 'function') GBiOS.openOrder(p.id);
    else window.open(waOrderURL(productName(p), readPdQty()), '_blank', 'noopener');
}

function selectPdGallery(index) {
    const gallery = document.querySelector('#pdContent .pd-gallery');
    if (!gallery) return;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    gallery.scrollTo({ left: gallery.clientWidth * index, behavior: reduce ? 'auto' : 'smooth' });
}

function updatePdGalleryDots(gallery) {
    if (!gallery || !gallery.clientWidth) return;
    const index = Math.max(0, Math.min(2, Math.round(gallery.scrollLeft / gallery.clientWidth)));
    gallery.parentElement?.querySelectorAll('[data-gallery-dot]').forEach((dot, i) => {
        dot.classList.toggle('is-active', i === index);
        dot.setAttribute('aria-pressed', i === index ? 'true' : 'false');
    });
}

document.addEventListener('keydown', (event) => {
    const sheet = document.getElementById('catalogSidebar');
    if (!sheet?.classList.contains('open')) return;
    if (event.key === 'Escape') {
        event.preventDefault();
        toggleFilterSheet(false);
        return;
    }
    if (event.key !== 'Tab') return;
    const focusable = Array.from(sheet.querySelectorAll?.('button:not([disabled]), input:not([disabled]), select, a[href]') || [])
        .filter(element => element.getClientRects?.().length);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
    }
});

const COMPARE_KEY = 'gb_compare_products';
const RECENT_KEY = 'gb_recent_products';

function getCompareIds() {
    try { const v = JSON.parse(localStorage.getItem(COMPARE_KEY) || '[]'); return Array.isArray(v) ? v.map(Number).filter(Number.isFinite) : []; }
    catch (_) { return []; }
}
function saveCompareIds(ids) { try { localStorage.setItem(COMPARE_KEY, JSON.stringify(ids.slice(0,4))); } catch (_) {} }
function isCompared(id) { return getCompareIds().includes(Number(id)); }
function updateCompareCount() {
    const n = getCompareIds().length;
    const el = document.getElementById('catalogCompareCount');
    const btn = document.getElementById('catalogCompareBtn');
    if (el) el.textContent = String(n);
    if (btn) { btn.disabled = n < 2; btn.setAttribute('aria-label', catalogText('catalog.compareCount', 'Compare ({n})', { n })); }
}
function toggleCompare(id) {
    id = Number(id);
    let ids = getCompareIds();
    if (ids.includes(id)) ids = ids.filter(x => x !== id);
    else {
        if (ids.length >= 4) { showToast(catalogText('catalog.compareMax', 'You can compare up to 4 products.'), 'warning'); return; }
        ids.push(id);
    }
    saveCompareIds(ids);
    updateCompareCount();
    document.querySelectorAll('[data-compare-id="' + id + '"]').forEach(btn => {
        const active = ids.includes(id);
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
}
function openCompareModal() {
    const ids = getCompareIds();
    const items = ids.map(id => PRODUCTS.find(p => p.id === id)).filter(Boolean);
    if (items.length < 2) { showToast(catalogText('catalog.compareNeed', 'Select at least 2 products to compare.'), 'warning'); return; }
    let modal = document.getElementById('compareModal');
    if (!modal) {
        modal = document.createElement('div');
        modal.id = 'compareModal';
        modal.className = 'modal-overlay';
        modal.setAttribute('role', 'dialog');
        modal.setAttribute('aria-modal', 'true');
        modal.setAttribute('aria-labelledby', 'compareModalTitle');
        modal.addEventListener('click', (e) => { if (e.target === modal) closeCompareModal(); });
        document.body.appendChild(modal);
    }
    const rows = [
        [catalogText('catalog.quick.selectedGrade','Grade'), (p) => productGrade(p)],
        [catalogText('catalog.quick.size','Size'), (p) => p.size || '9 x 4.5 x 3 in'],
        ['Price / pc', (p) => '₹' + formatRupee(p.price)],
        [catalogText('catalog.perThousandUnit','per 1,000 pcs'), (p) => '₹' + formatRupee(perThousand(p.price))],
        [catalogText('catalog.quick.stock','Stock'), (p) => stockLabel(p)],
        [catalogText('catalog.quick.delivery','Delivery'), (p) => p.dispatch === 'same-day' ? catalogText('catalog.dispatch.sameDay','Same day') : catalogText('catalog.dispatch.scheduled','Scheduled')],
        ['Grade', (p) => isHindi() ? (p.grade_hi || p.grade || '-') : (p.grade || '-')]
    ];
    modal.innerHTML = '<div class="modal-box compare-modal-box"><div class="modal-header"><div><span class="sec-tag">' + sanitizeHTML(catalogText('catalog.compareTag','Product comparison')) + '</span><h3 id="compareModalTitle">' + sanitizeHTML(catalogText('catalog.compareTitle','Compare bricks')) + '</h3></div><button type="button" class="close-btn" onclick="closeCompareModal()" aria-label="Close">&times;</button></div><div class="compare-table-wrap"><table class="compare-table"><thead><tr><th>' + sanitizeHTML(catalogText('catalog.compareFeature','Feature')) + '</th>' + items.map(p => '<th><div class="compare-product-head"><strong>' + sanitizeHTML(productName(p)) + '</strong><button type="button" class="compare-remove" data-compare-remove="' + p.id + '">' + sanitizeHTML(catalogText('catalog.remove','Remove')) + '</button></div></th>').join('') + '</tr></thead><tbody>' + rows.map(r => '<tr><td>' + sanitizeHTML(r[0]) + '</td>' + items.map(p => '<td>' + sanitizeHTML(String(r[1](p))) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div><div class="compare-modal-actions">' + items.map(p => '<button type="button" class="btn btn-outline btn-sm" onclick="closeCompareModal();openProductDetail(' + p.id + ')">' + sanitizeHTML(catalogText('catalog.quickView','Quick view')) + ': ' + sanitizeHTML(productName(p)) + '</button>').join('') + '</div></div>';
    modal.classList.add('open');
    modal.setAttribute('aria-hidden','false');
    overlayLock();
    modal.querySelector('.close-btn')?.focus?.({preventScroll:true});
}
function closeCompareModal() {
    const modal = document.getElementById('compareModal');
    if (!modal || !modal.classList.contains('open')) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden','true');
    overlayUnlock();
}

function getRecentIds() {
    try { const v = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); return Array.isArray(v) ? v.map(Number).filter(Number.isFinite) : []; }
    catch (_) { return []; }
}
function saveRecentIds(ids) { try { localStorage.setItem(RECENT_KEY, JSON.stringify(ids.slice(0,8))); } catch (_) {} }
function trackRecentProduct(id) {
    id = Number(id);
    if (!id) return;
    const ids = getRecentIds().filter(x => x !== id);
    ids.unshift(id);
    saveRecentIds(ids);
    renderRecentlyViewed();
}
function renderRecentlyViewed() {
    const section = document.getElementById('recentlyViewedSection');
    const grid = document.getElementById('recentlyViewedGrid');
    if (!section || !grid) return;
    const ids = getRecentIds().slice(0,4);
    const items = ids.map(id => PRODUCTS.find(p => Number(p.id) === Number(id))).filter(Boolean);
    if (items.length < 1) { section.hidden = true; grid.innerHTML = ''; return; }
    section.hidden = false;
    grid.innerHTML = items.map(p => '<button type="button" class="recent-product-card" data-action="quick-view" data-product-id="' + Number(p.id) + '"><img src="' + sanitizeHTML(p.img || '') + '" alt="' + sanitizeHTML(productName(p)) + '" loading="lazy" decoding="async" width="96" height="72" onerror="this.onerror=null;this.src=window.BRICK_PLACEHOLDER_SVG;"><span><span class="recent-product-name">' + sanitizeHTML(productName(p)) + '</span><span class="recent-product-price">₹' + formatRupee(p.price) + ' / pc</span></span></button>').join('');
}

async function shareCurrentProduct() {
    const p = selectedPdProduct();
    if (!p) return;
    const url = new URL(window.location.href);
    url.searchParams.set('product', String(p.id));
    url.hash = 'products';
    const shareUrl = url.toString();
    const title = productName(p) + ' - Gurukripa Bricks';
    const text = productName(p) + ' (Rs ' + formatRupee(p.price) + ' / pc).';
    try {
        if (navigator.share) { await navigator.share({ title, text, url: shareUrl }); return; }
    } catch (_) { /* user cancelled or unsupported */ }
    try {
        await navigator.clipboard.writeText(shareUrl);
        showToast(catalogText('catalog.shareCopied', 'Product link copied.'), 'success');
    } catch (_) {
        window.prompt(catalogText('catalog.shareCopy', 'Copy product link:'), shareUrl);
    }
}

function applyProductDeepLink() {
    try {
        const url = new URL(window.location.href);
        const id = Number(url.searchParams.get('product'));
        if (id) { const p = PRODUCTS.find(x => x.id === id); if (p) { openProductDetail(id); trackRecentProduct(id); } }
    } catch (_) {}
}

document.addEventListener('click', (event) => {
    const compareBtn = event.target.closest?.('[data-compare-id]');
    if (compareBtn) { event.preventDefault(); event.stopPropagation(); toggleCompare(compareBtn.dataset.compareId); return; }
    const removeCompare = event.target.closest?.('[data-compare-remove]');
    if (removeCompare) { toggleCompare(removeCompare.dataset.compareRemove); openCompareModal(); return; }
    const grade = event.target.closest?.('.pd-grade-option');
    if (grade) { updatePdGrade(grade); return; }
    const dot = event.target.closest?.('[data-gallery-dot]');
    if (dot) { selectPdGallery(Number(dot.dataset.galleryDot)); return; }
    const action = event.target.closest?.('[data-action]');
    if (!action) return;
    const id = Number(action.dataset.productId);
    if (action.dataset.action === 'quick-view') { openProductDetail(id); trackRecentProduct(id); }
    if (action.dataset.action === 'add-cart') handleAddToCart(action, id);
});

document.addEventListener('scroll', (event) => {
    if (event.target.classList?.contains('pd-gallery')) updatePdGalleryDots(event.target);
    if (event.target.classList?.contains('products-filters')) scheduleCategoryRailUpdate();
}, { passive: true, capture: true });
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('resize', scheduleCategoryRailUpdate, { passive: true });
}

function changePdQty(d) {
    const input = document.getElementById('pdQty');
    if (!input) return;
    const current = readPdQty();
    input.value = String(Math.max(finiteNonNegative(document.getElementById('pdContent')?.dataset.minOrder) || 100, current + d * 100));
    updatePdTotals();
}

function closeProductModal() {
    const modal = document.getElementById('productModal');
    if (!modal || !modal.classList.contains('open')) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    modal.setAttribute('inert', '');
    if (window.Gurukripa3D && typeof window.Gurukripa3D.dispose === 'function') window.Gurukripa3D.dispose();
    overlayUnlock();
}

function handleProductModalClick(e) {
    if (e.target.id === 'productModal') closeProductModal();
}

// Image events are delegated because cards are keyed and reordered in place.
document.addEventListener('load', (event) => {
    if (event.target.classList?.contains('product-card-img')) handleProductImageLoad(event.target);
}, true);
document.addEventListener('error', (event) => {
    if (event.target.classList?.contains('product-card-img')) handleProductImageError(event.target);
}, true);

// Wishlist hearts are event-delegated: cards are re-rendered on every
// filter/sort, so binding per-button would leak handlers.
document.addEventListener('click', (e) => {
    const btn = e.target.closest && e.target.closest('.wishlist-btn[data-wish-id]');
    if (!btn) return;
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(parseInt(btn.getAttribute('data-wish-id'), 10), btn);
});

function toggleWishlist(id, btn) {
    const wasAdded = !isWishlisted(id);
    setWishlistMembership(id, wasAdded);
    // Repaint every control for this product (catalogue card, wishlist
    // drawer, profile hub) so state can never disagree between surfaces.
    syncWishlistUI();
    if (btn && btn.classList.contains('wishlist-btn')) {
        btn.classList.add('pop');
        setTimeout(() => btn.classList.remove('pop'), 400);
    }
    if (window.Platform) Platform.haptic('light');
    if (wasAdded && window.GBiOS && typeof GBiOS.island === 'function') {
        GBiOS.island(catalogText('catalog.toast.wishlist', 'Saved to wishlist'));
    }
    showToast(wasAdded ? t('wishlist.added') : t('wishlist.removed'), wasAdded ? 'success' : '');
}


// Deep-link / compare / recently viewed init
window.openCompareModal = openCompareModal;
window.closeCompareModal = closeCompareModal;
window.shareCurrentProduct = shareCurrentProduct;
window.trackRecentProduct = trackRecentProduct;
window.applyProductDeepLink = applyProductDeepLink;

document.addEventListener('DOMContentLoaded', function(){
    try { updateCompareCount(); renderRecentlyViewed(); applyProductDeepLink(); } catch (_) {}
});


// Home featured/picks section (uses real PRODUCTS catalog; no fake data)
function getHomePicks(kind) {
  const list = (typeof PRODUCTS !== 'undefined' && Array.isArray(PRODUCTS)) ? PRODUCTS.slice() : [];
  if (kind === 'new') return list.slice().sort((a,b)=>(Number(b.newest)||0)-(Number(a.newest)||0) || (Number(b.id)||0)-(Number(a.id)||0)).slice(0,3);
  if (kind === 'value') return list.slice().sort((a,b)=>(Number(a.price)||0)-(Number(b.price)||0)).slice(0,3);
  return list.slice().sort((a,b)=>(Number(b.newest)||0)-(Number(a.newest)||0)).slice(0,3);
}
function renderHomePicks(kind, btn) {
  const grid = document.getElementById('homePicksGrid');
  if (!grid) return;
  const active = ['popular','new','value'].includes(kind) ? kind : (grid.dataset.pickKind || 'popular');
  grid.dataset.pickKind = active;
  document.querySelectorAll('[data-pick-tab]').forEach(el => {
    const on = el.getAttribute('data-pick-tab') === active;
    el.classList.toggle('active', on);
    el.setAttribute('aria-selected', on ? 'true' : 'false');
    el.setAttribute('tabindex', on ? '0' : '-1');
  });
  const items = getHomePicks(active);
  grid.innerHTML = items.map(p => {
    const name = (typeof productName==='function'?productName(p):p.name) || '';
    const img = (p.img || 'src/assets/images/brick-product-1.jpg');
    const webp = p.imageWebp || img;
    const grade = (typeof productGrade==='function'?productGrade(p):(p.grade||p.category||''));
    const price = Number(p.price)||0;
    const badge = p.badge ? '<span class="home-pick-card__badge">'+sanitizeHTML(String(p.badge))+'</span>' : '';
    return '<article class="home-pick-card">' +
      '<button type="button" class="home-pick-card__media" onclick="openProductDetail('+Number(p.id)+')" aria-label="View '+sanitizeHTML(name)+'">' +
        '<picture><source type="image/webp" srcset="'+sanitizeHTML(imageVariant(webp,320))+' 320w, '+sanitizeHTML(webp)+' 640w" sizes="(max-width:700px) 50vw, 220px"><img src="'+sanitizeHTML(img)+'" alt="'+sanitizeHTML(name)+'" loading="lazy" decoding="async" width="640" height="480" onerror="this.onerror=null;this.src=window.BRICK_PLACEHOLDER_SVG;"></picture>' +
      '</button>' +
      '<div class="home-pick-card__body">' +
        '<div class="home-pick-card__top">' + badge + '<span class="home-pick-card__grade">'+sanitizeHTML(String(grade))+'</span></div>' +
        '<h3 class="home-pick-card__title"><button type="button" class="home-pick-card__title-btn" onclick="openProductDetail('+Number(p.id)+')">'+sanitizeHTML(name)+'</button></h3>' +
        '<p class="home-pick-card__price">₹'+formatRupee(price)+' <small>/ pc</small></p>' +
        '<div class="home-pick-card__actions">' +
          '<button type="button" class="btn btn-primary btn-sm home-pick-card__add" data-action="add-cart" onclick="handleAddToCart(this, '+Number(p.id)+')">Add to cart</button>' +
          '<button type="button" class="btn btn-outline btn-sm" onclick="openProductDetail('+Number(p.id)+')">Details</button>' +
        '</div>' +
      '</div>' +
    '</article>';
  }).join('');
}
window.renderHomePicks = renderHomePicks;
window.getHomePicks = getHomePicks;


;(function(){
  if (window.__homePicksWrapped) return;
  window.__homePicksWrapped = true;
  const _rp = typeof renderProducts === 'function' ? renderProducts : null;
  if (_rp) {
    window.renderProducts = function(){
      const r = _rp.apply(this, arguments);
      try { if (typeof renderHomePicks === 'function') renderHomePicks(document.getElementById('homePicksGrid')?.dataset?.pickKind || 'popular'); } catch (_) {}
      return r;
    };
    // keep local reference name used by other code
    try { renderProducts = window.renderProducts; } catch (_) {}
  }
})();


// Expose product UI handlers for inline onclick attributes (defensive; function decls are already global).
if (typeof window !== 'undefined') {
  window.handleAddToCart = window.handleAddToCart || handleAddToCart;
  window.addPdToCart = window.addPdToCart || addPdToCart;
  window.openProductDetail = window.openProductDetail || openProductDetail;
  window.closeProductModal = window.closeProductModal || closeProductModal;
  window.filterProducts = window.filterProducts || filterProducts;
  window.renderProducts = window.renderProducts || renderProducts;
  if (typeof updatePdGrade === 'function') window.updatePdGrade = window.updatePdGrade || updatePdGrade;
  if (typeof selectGrade === 'function') window.selectGrade = window.selectGrade || selectGrade;
  if (typeof selectQty === 'function') window.selectQty = window.selectQty || selectQty;
  window.readPdQty = window.readPdQty || readPdQty;
  window.changePdQty = window.changePdQty || changePdQty;
  window.filterHomePicks = window.filterHomePicks || function(kind, btn){ renderHomePicks(kind, btn); };
  window.toggleWishlist = window.toggleWishlist || toggleWishlist;
  window.quickOrder = window.quickOrder || quickOrder;
  if (typeof scrollToSection === 'function') window.scrollToSection = window.scrollToSection || scrollToSection;
}


function quickOrder(id, gradeName, price) {
  const p = (typeof PRODUCTS !== 'undefined' && Array.isArray(PRODUCTS)) ? PRODUCTS.find(x => Number(x.id) === Number(id)) : null;
  if (!p) { if (typeof showToast==='function') showToast('Product not found', 'error'); return; }
  const grade = gradeName || (typeof productGrade==='function' ? productGrade(p) : (p.grade||''));
  const resolvedPrice = Number(price) > 0 ? Number(price) : (Number(p.price)||0);
  if (typeof addCartItem === 'function') addCartItem({ ...p, price: resolvedPrice }, grade, 1);
  else if (typeof addToCart === 'function') addToCart(Number(id));
}


function selectQty(btn, qty) {
  if (!btn) return;
  document.querySelectorAll('[data-pd-qty-option]').forEach(b => { b.classList.remove('active'); b.setAttribute('aria-checked','false'); });
  btn.classList.add('active');
  btn.setAttribute('aria-checked','true');
  const input = document.getElementById('pdQty');
  if (input) { input.value = String(normalizeCartQty ? normalizeCartQty(qty,1) : Math.max(1, Number(qty)||1)); input.dispatchEvent(new Event('input',{bubbles:true})); }
}
if (typeof window !== 'undefined') { window.selectQty = window.selectQty || selectQty; window.selectGrade = window.selectGrade || (typeof updatePdGrade==='function' ? function(btn){ updatePdGrade(btn); } : undefined); }
