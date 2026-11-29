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

// SVG helpers for product cards
const _starSVG = (filled) => filled
    ? `<svg width="13" height="13" fill="#F5A623" stroke="#F5A623" stroke-width="1" viewBox="0 0 24 24" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`
    : `<svg width="13" height="13" fill="none" stroke="#ccc" stroke-width="1.5" viewBox="0 0 24 24" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>`;

const _heartSVG = (filled) => filled
    ? `<svg width="16" height="16" fill="#e53e3e" stroke="#e53e3e" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`
    : `<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>`;

const _cartSVG = `<svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 01-8 0"/></svg>`;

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

// Trolley price data keyed by category
const TROLLEY_PRICES = { 'awwal': 28200, 'laal-peti': 25000 };

// Search is another catalog filter. Keep its results in the same render path as
// category, price and sort so clearing or changing one control cannot resurrect
// products excluded by another.
let currentSearchQuery = '';
let currentSearchResults = null;

// Category display labels
const CAT_LABELS = {
    'shiv-eent': 'Shiv Eent',
    'awwal': 'Awwal ईंट',
    'laal-peti': 'Laal Peti',
    'premium': 'Premium',
    'standard': 'Standard',
    'machine-made': 'Machine Made'
};

function renderProductCard(p) {
    const isWish = wishlist.includes(p.id);
    const name = sanitizeHTML(p.name);
    const desc = sanitizeHTML(p.desc);
    const catLabel = CAT_LABELS[p.category] || sanitizeHTML(p.category);
    const fullStars = Math.floor(p.rating);
    const starHTML = Array.from({length:5}, (_,i) => _starSVG(i < fullStars)).join('');
    const trolleyPrice = TROLLEY_PRICES[p.category] || Math.round(p.price * 4000);
    const discountPct = p.oldPrice ? Math.round(((p.oldPrice - p.price) / p.oldPrice) * 100) : 14;
    const unitLabel = (p.unit || 'per piece').replace(/^per\s+/i, '').trim() || 'piece';
    const per1000 = Math.round(p.price * 1000).toLocaleString('en-IN');
    const stockCls = p.stock === 'low-stock' ? 'low' : (p.stock === 'out-of-stock' ? 'out' : 'in');
    const stockTxt = sanitizeHTML(p.stockText || (p.stock === 'in-stock' ? 'In Stock (10k+) · Chamber #3 Live' : 'Limited Stock'));

    return `
    <article class="product-card industrial-card fade-in" data-category="${sanitizeHTML(p.category)}" data-product-id="${p.id}">
      <div class="product-card-media">
        <img class="product-card-img" src="${p.img}" alt="${name}" loading="lazy" decoding="async" width="320" height="240" onerror="this.onerror=null;this.src=window.BRICK_PLACEHOLDER_SVG;">
        <!-- Badges and the wishlist control share one flow row, so the heart
             can never land on top of a badge, the image caption or the price. -->
        <div class="card-media-bar">
            <div class="card-pill-tags">
                ${p.badge ? `<span class="product-pill-badge best-seller">${sanitizeHTML(p.badge)}</span>` : '<span class="product-pill-badge best-seller">Grade-A</span>'}
                <span class="product-pill-badge discount">-${discountPct}%</span>
            </div>
            <button type="button" class="wishlist-btn ${isWish ? 'active' : ''}" data-wish-id="${p.id}"
                aria-pressed="${isWish ? 'true' : 'false'}"
                aria-label="${isWish ? 'Remove ' + name + ' from wishlist' : 'Add ' + name + ' to wishlist'}">
                ${_heartSVG(isWish)}
            </button>
        </div>
      </div>

      <div class="product-card-body">
        <div class="product-card-rating">
          <span class="product-card-stars" role="img" aria-label="${p.rating} out of 5 stars">${starHTML}</span>
          <span class="product-card-rating-num">(${p.reviews || 48})</span>
        </div>

        <h3 class="product-card-name">
          <button type="button" class="product-card-name-btn" onclick="openProductDetail(${p.id})">${name}</button>
        </h3>

        <p class="product-card-desc">${desc}</p>

        <div class="product-card-price-row">
          <div class="price-val-group">
            <span class="product-price-current">₹${p.price}</span>
            ${p.oldPrice ? `<span class="product-price-old">₹${p.oldPrice}</span>` : `<span class="product-price-old">₹${(p.price * 1.15).toFixed(1)}</span>`}
          </div>
          <span class="product-price-unit">/ ${unitLabel}</span>
        </div>

        <div class="product-per1000">≈ ₹${per1000} per 1,000 pcs · Min 100 pcs</div>
        <div class="product-stock-status ${stockCls}">
          <span class="stock-status-dot" aria-hidden="true"></span>
          <span>${stockTxt}</span>
        </div>

        <div class="product-trolley-badge">Trolley Rate: <strong>₹${trolleyPrice.toLocaleString('en-IN')}</strong> (4k pcs)</div>

        <div class="product-delivery-meta">
            <span class="product-delivery-meta__label">${_truckSVG} Same-day dispatch</span>
            <button type="button" class="link-btn" onclick="openPincodeModal('${name}')">Check Delivery ${_chevRightSVG}</button>
        </div>

        <div class="product-card-actions">
          <button type="button" class="product-add-btn btn-full" aria-label="Add ${name} to cart" onclick="handleAddToCart(this, ${p.id})">
            ${_cartSVG}<span class="pa-btn-full">${typeof t === 'function' ? t('products.addToCart') : 'Add to Cart'}</span><span class="pa-btn-short">${typeof t === 'function' ? t('product.add') : 'Add'}</span>
          </button>
          <a class="product-wa-btn" href="${waOrderURL(p.name, 1000)}" target="_blank" rel="noopener" aria-label="Order ${name} on WhatsApp" title="Order on WhatsApp">${_waSVG}</a>
        </div>
      </div>
    </article>`;
}

function getPriceLimit() {
    const range = document.getElementById('filterPriceRange');
    const max = parseFloat(range?.value);
    return Number.isFinite(max) ? max : Infinity;
}

function sortProductList(list, sortBy) {
    const sorted = [...list];
    switch (sortBy) {
        case 'price-asc':    sorted.sort((a, b) => a.price - b.price); break;
        case 'price-desc':   sorted.sort((a, b) => b.price - a.price); break;
        case 'name-asc':     sorted.sort((a, b) => a.name.localeCompare(b.name)); break;
        case 'rating-desc':  sorted.sort((a, b) => b.rating - a.rating); break;
    }
    return sorted;
}

function handlePriceRangeFilter(val) {
    const range = document.getElementById('filterPriceRange');
    if (range) range.value = val;
    const max = getPriceLimit();
    const label = document.getElementById('currentMaxPriceLabel');
    if (label) label.textContent = `Up to ₹${max.toFixed(2)}`;
    renderProducts();
}

function toggleCategoryFilter(cat, checkbox) {
    if (cat === 'all') {
        filterProducts('all');
    } else {
        filterProducts(cat);
    }
}

function filterProducts(cat, btn) {
    currentFilter = cat;
    if (btn) {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
    }
    // Reset sort dropdown when filter changes
    const sortEl = document.getElementById('productsSort');
    if (sortEl) sortEl.value = 'default';
    renderProducts(cat);
    document.getElementById('products')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function renderProductsSkeleton(count = 6) {
    const grid = document.getElementById('productsGrid');
    if (!grid) return;
    grid.setAttribute('aria-busy', 'true');
    grid.innerHTML = Array.from({ length: count }, () => `
        <div class="product-card skeleton-card" aria-hidden="true">
            <div class="skeleton-box skeleton-media"></div>
            <div class="product-card-body">
                <div class="skeleton-box skeleton-line skeleton-line--sm"></div>
                <div class="skeleton-box skeleton-line skeleton-line--lg"></div>
                <div class="skeleton-box skeleton-line"></div>
                <div class="skeleton-box skeleton-line skeleton-line--md"></div>
                <div class="skeleton-box skeleton-btn"></div>
            </div>
        </div>`).join('');
}

function renderEmptyProductsHTML(msg) {
    return `
        <div class="empty-state products-empty" style="grid-column:1/-1">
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
            <h3 class="empty-state__title">${sanitizeHTML(msg || 'No bricks match these filters')}</h3>
            <p class="empty-state__desc">Try clearing a category or increasing the maximum price per brick.</p>
            <button type="button" class="btn btn-primary btn-sm" onclick="resetProductFilters()">Show All Bricks</button>
        </div>`;
}

function resetPriceFilter() {
    const range = document.getElementById('filterPriceRange');
    if (range) range.value = range.max || '15';
    const label = document.getElementById('currentMaxPriceLabel');
    if (label) label.textContent = 'Up to ₹15.00';
    renderProducts();
}

function clearProductSearch() {
    currentSearchQuery = '';
    currentSearchResults = null;
    const input = document.getElementById('navSearch');
    if (input) input.value = '';
    renderProducts();
}

function resetProductFilters() {
    currentSearchQuery = '';
    currentSearchResults = null;
    const input = document.getElementById('navSearch');
    if (input) input.value = '';
    resetPriceFilter();
    filterProducts('all', document.querySelector('.products-filters .filter-btn'));
}

function renderActiveFilterChips() {
    const host = document.getElementById('activeFilterChips');
    if (!host) return;
    const chips = [];
    if (currentFilter && currentFilter !== 'all') {
        chips.push(`<button type="button" class="active-filter-chip" onclick="filterProducts('all', document.querySelector('.products-filters .filter-btn'))">Category: ${sanitizeHTML(CAT_LABELS[currentFilter] || currentFilter)} <span aria-hidden="true">✕</span></button>`);
    }
    const range = document.getElementById('filterPriceRange');
    if (range && parseFloat(range.value) < parseFloat(range.max || '15')) {
        chips.push(`<button type="button" class="active-filter-chip" onclick="resetPriceFilter()">Max ₹${parseFloat(range.value).toFixed(2)}/pc <span aria-hidden="true">✕</span></button>`);
    }
    if (currentSearchQuery) {
        chips.push(`<button type="button" class="active-filter-chip" onclick="clearProductSearch()">Search: ${sanitizeHTML(currentSearchQuery)} <span aria-hidden="true">✕</span></button>`);
    }
    host.innerHTML = chips.join('');
    host.hidden = chips.length === 0;
}

function renderProducts(filter, options = {}) {
    const grid = document.getElementById('productsGrid');
    if (!grid) return;
    if (typeof filter === 'string') currentFilter = filter;
    if (Object.prototype.hasOwnProperty.call(options, 'query')) {
        currentSearchQuery = String(options.query || '').trim();
        currentSearchResults = currentSearchQuery && Array.isArray(options.products)
            ? options.products.slice()
            : null;
    }

    const source = currentSearchQuery ? (currentSearchResults || []) : PRODUCTS;
    const maxPrice = getPriceLimit();
    let filtered = source.filter(p =>
        p.price <= maxPrice && (currentFilter === 'all' || p.category === currentFilter)
    );
    const sortBy = options.sortBy || document.getElementById('productsSort')?.value || 'default';
    filtered = sortProductList(filtered, sortBy);

    const count = document.getElementById('productsCount');
    renderActiveFilterChips();
    if (!filtered.length) {
        const emptyMsg = currentSearchQuery
            ? `No bricks matching "${currentSearchQuery}"`
            : (typeof t === 'function' ? t('products.empty') : 'No products found in this category.');
        grid.innerHTML = renderEmptyProductsHTML(emptyMsg);
        grid.setAttribute('aria-busy', 'false');
        if (count) count.textContent = '0 products';
        return;
    }
    if (count) count.textContent = filtered.length + ' product' + (filtered.length !== 1 ? 's' : '');
    grid.innerHTML = filtered.map(p => renderProductCard(p)).join('');
    grid.setAttribute('aria-busy', 'false');
}

function sortProducts(sortBy) {
    const sortEl = document.getElementById('productsSort');
    if (sortEl) sortEl.value = sortBy;
    renderProducts();
}

function triggerCartBounce(btn) {
    btn.classList.add('cart-bounce');
    setTimeout(() => btn.classList.remove('cart-bounce'), 500);
}

// Single entry point for the card "Add to Cart" tap. Guards against rapid
// duplicate taps (which would silently add extra pieces), keeps the cart-count
// update immediate (addToCart -> updateCartUI) and gives haptic + bounce feedback.
function handleAddToCart(btn, id) {
    if (btn.dataset.busy === '1') return;
    btn.dataset.busy = '1';
    btn.setAttribute('aria-disabled', 'true');
    triggerCartBounce(btn);
    addToCart(id);
    if (typeof navigator.vibrate === 'function') navigator.vibrate(10);
    setTimeout(function () {
        btn.dataset.busy = '0';
        btn.removeAttribute('aria-disabled');
    }, 450);
}

// Mobile/app filter bottom sheet — the desktop sidebar becomes a slide-up sheet
// on small screens so phone users keep full filtering without a shrunk desktop.
function toggleFilterSheet(force) {
    const sb = document.getElementById('catalogSidebar');
    if (!sb) return;
    const bd = document.getElementById('filterSheetBackdrop');
    const btn = document.querySelector('.mobile-filter-toggle');
    const isOpen = (typeof force === 'boolean') ? force : !sb.classList.contains('open');
    sb.classList.toggle('open', isOpen);
    if (bd) bd.classList.toggle('open', isOpen);
    isOpen ? overlayLock() : overlayUnlock();
    if (btn) btn.setAttribute('aria-expanded', String(isOpen));
}

const PD_GRADES = {
    'shiv-eent': [['Grade-A / Shiv Eent', 12], ['Premium Red', 10], ['Standard', 8]],
    'awwal': [['Awwal', 7.05], ['Laal Peti', 6.25], ['Standard', 8]],
    'laal-peti': [['Laal Peti', 6.25], ['Awwal', 7.05], ['Standard', 8]],
    'premium': [['Premium Red', 10], ['Grade-A / Shiv Eent', 12], ['Standard', 8]],
    'machine-made': [['Machine Wirecut', 11], ['Premium Red', 10], ['Grade-A / Shiv Eent', 12]],
    'standard': [['Standard', 8], ['Laal Peti', 6.25], ['Awwal', 7.05]]
};

function openProductDetail(id) {
    const p = PRODUCTS.find(x => x.id === id);
    if (!p) return;
    const content = document.getElementById('pdContent');
    if (!content) return;
    const baseGrades = PD_GRADES[p.category] || [[p.name, p.price]];
    const grades = baseGrades.some((grade) => grade[1] === p.price) ? baseGrades : [[p.name, p.price], ...baseGrades];
    const gallery = [p.img, p.category === 'standard' ? 'src/assets/images/brick_product_1.png' : 'src/assets/images/brick_product_2.png', 'src/assets/images/gurukripaEnt.jpg'];
    const trolleyPrice = TROLLEY_PRICES[p.category] || Math.round(p.price * 4000);
    content.dataset.productId = String(p.id);
    content.dataset.grade = grades[0][0];
    content.innerHTML = `
        <div class="pd-layout">
            <div>
                <div class="pd-gallery" aria-label="${sanitizeHTML(p.name)} image gallery">
                    ${gallery.map((src, i) => `<figure><img src="${src}" alt="${sanitizeHTML(p.name)} view ${i + 1}" width="640" height="480" loading="${i ? 'lazy' : 'eager'}" decoding="async" onerror="this.onerror=null;this.src=window.BRICK_PLACEHOLDER_SVG;"><figcaption>${i ? 'Material and yard detail' : 'Selected brick grade'}</figcaption></figure>`).join('')}
                </div>
                <div class="pd-section-title">Specifications</div>
                <div class="pd-spec-wrap">
                    <table class="pd-spec-table"><thead><tr><th scope="col">Specification</th><th scope="col">Detail</th></tr></thead><tbody>
                        <tr><td>Material</td><td>Red clay masonry brick</td></tr>
                        <tr><td>Nominal size</td><td>230 × 110 × 70 mm</td></tr>
                        <tr><td>Selected grade</td><td id="pdSpecGrade">${sanitizeHTML(grades[0][0])}</td></tr>
                        <tr><td>Trolley load</td><td>4,000 bricks</td></tr>
                        <tr><td>Listed trolley rate</td><td>₹${trolleyPrice.toLocaleString('en-IN')}</td></tr>
                        <tr><td>Stock</td><td>${sanitizeHTML(p.stockText || 'In Stock')}</td></tr>
                    </tbody></table>
                </div>
            </div>
            <div>
                <span class="sec-tag" style="margin-bottom:10px">${sanitizeHTML(p.category.replace('-', ' '))}</span>
                <h3 class="pd-title">${sanitizeHTML(p.name)}</h3>
                <div class="pd-rating">${Array.from({length:5},(_,i)=>_starSVG(i < Math.floor(p.rating))).join('')}<span>${p.rating} · ${p.reviews} reviews</span></div>
                <div class="pd-price" id="pdCurrentPrice">₹${p.price} <small>/ piece</small></div>
                <p class="pd-copy">${sanitizeHTML(p.desc)}</p>
                <div class="pd-section-title">Choose grade</div>
                <div class="pd-grade-select" role="group" aria-label="Brick grade selector">
                    ${grades.map((grade, i) => `<button type="button" class="pd-grade-option${i === 0 ? ' is-active' : ''}" data-grade-price="${grade[1]}" data-grade-name="${sanitizeHTML(grade[0])}" aria-pressed="${i === 0}"><strong>${sanitizeHTML(grade[0])}</strong><span>₹${grade[1]} / pc</span></button>`).join('')}
                </div>
                <div class="pd-feature-list">${p.features.map(f => `<span>✓ ${sanitizeHTML(f)}</span>`).join('')}</div>
                <div class="pd-qty-row"><span style="font-size:.82rem;font-weight:700">Quantity</span>
                    <button type="button" class="qty-btn" onclick="changePdQty(-1)" aria-label="Decrease quantity">−</button>
                    <input type="number" id="pdQty" class="qty-val" value="1000" min="100" step="100" inputmode="numeric" aria-label="Brick quantity">
                    <button type="button" class="qty-btn" onclick="changePdQty(1)" aria-label="Increase quantity">+</button>
                </div>
                <div class="pd-sticky-bar">
                    <div class="pd-sticky-bar__price" id="pdStickyPrice">₹${p.price}<small>per piece</small></div>
                    <button type="button" class="ios-gradient-btn" onclick="addPdToCart()">${_cartSVG} Add to cart</button>
                    <button type="button" class="pd-more-btn" data-open-product-actions aria-label="More product actions" aria-haspopup="dialog">•••</button>
                </div>
                <button type="button" class="btn btn-outline btn-full" style="margin-top:12px;min-height:48px" onclick="GBiOS.openOrder(${p.id})">Add to enquiry</button>
            </div>
        </div>`;
    const modal = document.getElementById('productModal');
    if (!modal) return;
    const changed = !modal.classList.contains('open');
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    modal.removeAttribute('inert');
    if (changed) overlayLock();
}

function updatePdGrade(button) {
    const content = document.getElementById('pdContent');
    if (!content || !button) return;
    const price = Number(button.dataset.gradePrice);
    if (!Number.isFinite(price) || price <= 0) return;
    content.dataset.grade = button.dataset.gradeName || 'Selected grade';
    content.querySelectorAll('.pd-grade-option').forEach((option) => {
        const active = option === button;
        option.classList.toggle('is-active', active);
        option.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    const current = document.getElementById('pdCurrentPrice');
    const sticky = document.getElementById('pdStickyPrice');
    const spec = document.getElementById('pdSpecGrade');
    if (current) current.innerHTML = `₹${price} <small>/ piece</small>`;
    if (sticky) sticky.innerHTML = `₹${price}<small>per piece</small>`;
    if (spec) spec.textContent = content.dataset.grade;
}

function readPdQty() {
    const qty = Number(document.getElementById('pdQty')?.value);
    return Number.isInteger(qty) && qty >= 100 ? qty : null;
}

function addPdToCart() {
    const content = document.getElementById('pdContent');
    const p = PRODUCTS.find((item) => item.id === Number(content?.dataset.productId));
    const qty = readPdQty();
    if (!p || qty === null) {
        if (window.GBiOS) GBiOS.hud('Enter at least 100 whole bricks');
        else showToast('Enter at least 100 whole bricks.', 'error');
        return;
    }
    const active = content.querySelector('.pd-grade-option.is-active');
    const price = Number(active?.dataset.gradePrice);
    if (!Number.isFinite(price) || price <= 0) return;
    const existing = cart.find((item) => item.id === p.id);
    if (existing) { existing.qty += qty; existing.price = price; }
    else { cart.push({ ...p, price, grade: content.dataset.grade, qty }); }
    saveCart();
    updateCartUI();
    closeProductModal();
    if (window.GBiOS) { GBiOS.island('Added to cart'); GBiOS.haptic(); }
    showToast(t('toast.addedToCart', { name: sanitizeHTML(p.name) }), 'success');
}

document.addEventListener('click', (event) => {
    const grade = event.target.closest?.('.pd-grade-option');
    if (grade) updatePdGrade(grade);
});

function changePdQty(d) {
    const i = document.getElementById('pdQty');
    if (!i) return;
    const current = Number(i.value);
    if (!Number.isInteger(current) || current < 100) {
        if (window.GBiOS) GBiOS.hud('Enter at least 100 whole bricks');
        return;
    }
    i.value = Math.max(100, current + d * 100);
}

function closeProductModal() {
    const modal = document.getElementById('productModal');
    if (!modal || !modal.classList.contains('open')) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    modal.setAttribute('inert', '');
    overlayUnlock();
}

function handleProductModalClick(e) {
    if (e.target.id === 'productModal') closeProductModal();
}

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
    showToast(wasAdded ? t('wishlist.added') : t('wishlist.removed'), wasAdded ? 'success' : '');
}
