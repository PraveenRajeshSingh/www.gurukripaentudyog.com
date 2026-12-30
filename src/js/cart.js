// ══════════════════════════════════════════
// CART DRAWER & FREE DELIVERY BAR
// ══════════════════════════════════════════
const _trashSVG = `<svg width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>`;
const _tagSVG = `<svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>`;

function normalizeCartId(value) {
    const n = Number(value);
    return Number.isFinite(n) && n > 0 ? n : null;
}

function normalizeCartQty(value, fallback) {
    const n = Number(value);
    if (!Number.isFinite(n) || n <= 0) return fallback;
    return Math.max(1, Math.floor(n));
}

function normalizeCartItem(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const id = normalizeCartId(raw.id);
    if (id == null) return null;
    const product = (typeof PRODUCTS !== 'undefined' && Array.isArray(PRODUCTS))
        ? PRODUCTS.find(p => normalizeCartId(p.id) === id)
        : null;
    const qty = normalizeCartQty(raw.qty, 0);
    const price = Number(raw.price);
    const resolvedPrice = Number.isFinite(price) && price >= 0
        ? price
        : (product && Number.isFinite(Number(product.price)) ? Number(product.price) : NaN);
    if (qty <= 0 || !Number.isFinite(resolvedPrice) || resolvedPrice < 0) return null;
    return {
        ...(product || {}),
        ...raw,
        id,
        qty,
        price: resolvedPrice,
        name: raw.name || (product && product.name) || 'Product',
        unit: raw.unit || (product && product.unit) || 'pc',
        img: raw.img || (product && product.img) || ''
    };
}


const CART_STORAGE_KEY = 'gb_cart';
function saveCart() {
    try { localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(Array.isArray(cart) ? cart : [])); } catch (_) {}
}
function loadCart() {
    try {
        const raw = localStorage.getItem(CART_STORAGE_KEY) || localStorage.getItem('gb_cart_v1');
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) { cart = parsed; normalizeCartState(); }
    } catch (_) {}
}
function normalizeCartState() {
    if (!Array.isArray(cart)) { cart = []; return; }
    const merged = [];
    cart.forEach((item) => {
        const normalized = normalizeCartItem(item);
        if (!normalized) return;
        const existing = merged.find(i => i.id === normalized.id && (i.grade || '') === (normalized.grade || '') && Number(i.price) === Number(normalized.price));
        if (existing) existing.qty += normalized.qty;
        else merged.push(normalized);
    });
    cart = merged;
}

loadCart();

function addCartItem(product, qty = 1, options) {
    const silent = !!(options && options.silent);
    const id = normalizeCartId(product && product.id);
    const safeQty = normalizeCartQty(qty, 0);
    if (id == null || safeQty <= 0) return false;
    const base = (typeof PRODUCTS !== 'undefined' && Array.isArray(PRODUCTS))
        ? PRODUCTS.find(p => normalizeCartId(p.id) === id)
        : null;
    const source = base ? { ...base, ...(product || {}), id } : { ...(product || {}), id };
    const price = Number(source.price);
    if (!Number.isFinite(price) || price < 0) return false;
    source.price = price;
    source.qty = safeQty;

    const existing = cart.find(i => normalizeCartId(i.id) === id && (i.grade || '') === (source.grade || '') && Number(i.price) === Number(source.price));
    if (existing) {
        existing.qty = normalizeCartQty(existing.qty, 0) + safeQty;
        existing.price = price;
        if (source.grade) existing.grade = source.grade;
        if (source.name) existing.name = source.name;
        if (source.img) existing.img = source.img;
        if (source.unit) existing.unit = source.unit;
    } else {
        cart.push(source);
    }

    saveCart();
    updateCartUI();
    renderCartItems();
    bounceCartBadges();
    if (!silent && typeof window !== 'undefined' && ((window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) || (window.Platform && window.Platform.isNative && window.Platform.isNative()))) {
        try {
            if (window.Capacitor.Plugins && window.Capacitor.Plugins.Haptics && window.Capacitor.Plugins.Haptics.impact) {
                window.Capacitor.Plugins.Haptics.impact({ style: 'LIGHT' });
            } else if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
                navigator.vibrate(12);
            }
        } catch (_e) { /* ignore */ }
    }
    const label = typeof productName === 'function' ? productName(source) : (source.name || 'Item');
    const actionQty = cartFiniteNumber(safeQty);
    const actionAmountValue = cartFiniteNumber(source.price) * actionQty;
    const actionAmount = (typeof formatINR === 'function') ? formatINR(actionAmountValue) : ('₹' + Math.round(actionAmountValue).toLocaleString('en-IN'));
    const unit = actionQty === 1 ? t('cart.brick') : t('cart.bricks');
    if (!silent && typeof showToast === 'function') {
        showToast(t('toast.addedToCart', { name: label, qty: actionQty, unit: unit, amount: actionAmount }), 'success');
    }
    return true;
}

function addToCart(id, qty = 1, options) {
    const safeId = normalizeCartId(id);
    const p = (typeof PRODUCTS !== 'undefined' && Array.isArray(PRODUCTS))
        ? PRODUCTS.find(x => normalizeCartId(x.id) === safeId)
        : null;
    if (!p) return false;
    return addCartItem(p, qty);
}

// Bounce animation on cart badges (nav + bottom nav) after adding items
function bounceCartBadges() {
    ['cartBadgeNav', 'mobileCartBadge', 'mn-cart-badge'].forEach(id => {
        const badge = document.getElementById(id);
        if (!badge) return;
        badge.classList.remove('bounce');
        void badge.offsetWidth; // restart animation
        badge.classList.add('bounce');
    });
}

function removeFromCart(id, options) {
    const silent = !!(options && options.silent);
    const removed = cart.find(i => String(i.id) === String(id));
    cart = cart.filter(i => String(i.id) !== String(id));
    saveCart();
    updateCartUI();
    renderCartItems();
    if (!silent && removed && typeof showToast === 'function') {
        const label = typeof productName === 'function' ? productName(removed) : (removed.name || 'Item');
        showToast(t('toast.itemRemoved', { name: label }), 'success');
    }
}

function changeQty(id, delta) {
    const safeId = normalizeCartId(id);
    const item = cart.find(i => normalizeCartId(i.id) === safeId);
    if (!item) return;
    const step = Number(delta);
    if (!Number.isFinite(step) || step === 0) return;
    const beforeQty = normalizeCartQty(item.qty, 1);
    item.qty = beforeQty + step;
    if (item.qty <= 0) {
        const removed = item;
        cart = cart.filter(i => i !== item);
        saveCart();
        updateCartUI();
        renderCartItems();
        if (typeof showToast === 'function') {
            const label = typeof productName === 'function' ? productName(removed) : (removed.name || 'Item');
            showToast(t('toast.itemRemoved', { name: label }), 'success');
        }
        return;
    }
    item.qty = Math.max(1, Math.floor(item.qty));
    saveCart();
    updateCartUI();
    renderCartItems();
    if (typeof showToast === 'function') {
        const label = typeof productName === 'function' ? productName(item) : (item.name || 'Item');
        const qty = cartFiniteNumber(item.qty);
        const amount = formatINR(cartFiniteNumber(item.price) * qty);
        const unit = qty === 1 ? t('cart.brick') : t('cart.bricks');
        showToast(t('toast.cartUpdated', { name: label, qty: qty, unit: unit, amount: amount }), 'success');
    }
}

function updateCartUI() {
    normalizeCartState();
    const total = cart.reduce((s, i) => s + normalizeCartQty(i.qty, 0), 0);
    const navBadge = document.getElementById('cartBadgeNav');
    if (navBadge) navBadge.textContent = total;
    const mb = document.getElementById('mobileCartBadge') || document.getElementById('mn-cart-badge');
    if (mb) mb.textContent = total;
    // An empty cart shows no pill at all — a permanent "0" reads as a glitch.
    [navBadge, mb].forEach(b => { if (b) b.classList.toggle('cart-badge-off', total === 0); });
    const headCount = document.getElementById('cartHeadCount');
    if (headCount) headCount.textContent = total + ' ' + (total !== 1 ? t('cart.itemPlural') : t('cart.itemSingular'));

    // Trolley Capacity Progress & Discount Ladder (4,000 pcs = 1 Trolley)
    const trolleyCap = 4000;
    const trolleyPct = Math.min(100, Math.round((total / trolleyCap) * 100));
    const tFill = document.getElementById('cartTrolleyFill');
    const tPctEl = document.getElementById('cartTrolleyPct');
    const tLadder = document.getElementById('cartTrolleyLadder');
    if (tFill) tFill.style.width = trolleyPct + '%';
    if (tPctEl) tPctEl.textContent = `${total.toLocaleString('en-IN')} / 4,000 (${trolleyPct}%)`;
    if (window.Gurukripa3D && typeof window.Gurukripa3D.updateTrolley === 'function') {
        window.Gurukripa3D.updateTrolley(total);
    }
    if (tLadder) {
        if (total === 0) {
            tLadder.innerHTML = t('cart.ladderEmpty');
        } else if (total < trolleyCap) {
            const need = trolleyCap - total;
            tLadder.innerHTML = t('cart.ladderMore', { n: need.toLocaleString('en-IN') });
        } else {
            const trolleys = (total / trolleyCap).toFixed(1);
            tLadder.innerHTML = t('cart.ladderDone', { n: trolleys + ' ' + t('cart.trolleys') });
        }
    }
    updateEnquiryDock();
}

function updateEnquiryDock() {
    const dock = document.getElementById('catalogEnquiryDock');
    if (!dock) return;
    const quantity = cart.reduce((sum, item) => sum + cartFiniteNumber(item.qty), 0);
    const subtotal = cart.reduce((sum, item) => sum + cartFiniteNumber(item.price) * cartFiniteNumber(item.qty), 0);
    const discount = typeof couponDiscount !== 'undefined' ? cartFiniteNumber(couponDiscount) : 0;
    const amount = Math.max(0, subtotal - discount);
    const dismissed = window.__enquiryDockDismissedQty;
    // Keep dock hidden until the user adds another item after dismissing.
    if (typeof dismissed === 'number' && quantity > dismissed) window.__enquiryDockDismissedQty = null;
    const hideBecauseDismissed = typeof window.__enquiryDockDismissedQty === 'number' && quantity <= window.__enquiryDockDismissedQty;
    dock.hidden = cart.length === 0 || hideBecauseDismissed;
    dock.classList.toggle('is-visible', !dock.hidden);
    document.body.classList.toggle('has-cart-dock', !dock.hidden);
    const count = document.getElementById('catalogDockCount');
    const total = document.getElementById('catalogDockTotal');
    if (count) {
            const n = quantity.toLocaleString('en-IN');
            const unit = quantity === 1 ? t('cart.brick') : t('cart.bricks');
            count.textContent = n + ' ' + unit;
        }
    if (total) total.textContent = '₹' + amount.toLocaleString('en-IN', { maximumFractionDigits: 2 });
    const whatsapp = document.getElementById('catalogDockWhatsapp');
    if (whatsapp) {
        const lines = cart.map(item => `${item.name} x ${item.qty} @ ₹${item.price}`).join('\n');
        const message = t('cart.whatsappGreeting') + `\n${lines}\n${t('cart.estimatedTotal')}: ₹${amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
        whatsapp.href = `https://wa.me/919198923230?text=${encodeURIComponent(message)}`;
    }
}

function dismissEnquiryDock() {
    const dock = document.getElementById('catalogEnquiryDock');
    if (!dock) return;
    const quantity = cart.reduce((sum, item) => sum + cartFiniteNumber(item.qty), 0);
    window.__enquiryDockDismissedQty = quantity;
    dock.hidden = true;
    dock.classList.remove('is-visible');
}

function cartFiniteNumber(value) {
    const number = Number(value);
    return Number.isFinite(number) && number >= 0 ? number : 0;
}

function openCart() {
    document.getElementById('cartOverlay')?.classList.add('open');
    document.getElementById('cartDrawer')?.classList.add('open');
    overlayLock();
    renderCartItems();
    if (window.WhatsAppOrder) WhatsAppOrder.renderQueuedNotice();
}

function closeCart() {
    document.getElementById('cartOverlay')?.classList.remove('open');
    document.getElementById('cartDrawer')?.classList.remove('open');
    if (window.Gurukripa3D && typeof window.Gurukripa3D.dispose === 'function') window.Gurukripa3D.dispose();
    overlayUnlock();
}

function renderCartItems() {
    const empty = document.getElementById('cartEmpty');
    const list = document.getElementById('cartItemsList');
    const bill = document.getElementById('cartBill');
    const footer = document.getElementById('cartFooter');
    const couponSection = document.getElementById('cartCouponSection');

    const delProg = document.getElementById('cartDeliveryProgress');
    const trolProg = document.getElementById('cartTrolleyProgress');

    if (!cart.length) {
        if (empty) empty.style.display = 'block';
        if (list) list.style.display = 'none';
        if (bill) bill.classList.add('hidden');
        if (footer) footer.style.display = 'none';
        if (couponSection) couponSection.style.display = 'none';
        if (delProg) delProg.style.display = 'none';
        if (trolProg) trolProg.style.display = 'none';
        updateRepeatOrderBtn();
        return;
    }
    if (empty) empty.style.display = 'none';
    if (list) list.style.display = 'block';
    if (bill) bill.classList.remove('hidden');
    if (footer) footer.style.display = 'block';
    if (couponSection) couponSection.style.display = 'block';
    if (delProg) delProg.style.display = 'block';
    if (trolProg) trolProg.style.display = 'block';
    updateRepeatOrderBtn();

    if (list) {
        list.innerHTML = cart.map(item => {
            const qty = normalizeCartQty(item.qty, 1);
            const line = (Number(item.price)||0) * qty;
            const name = sanitizeHTML(typeof productName==='function'?productName(item): (item.name||'Product'));
            const img = item.img || 'src/assets/images/brick-product-1.jpg';
            return `
            <div class="cart-item cart-item--compact">
              <div class="cart-item-img"><img src="${img}" alt="${name}" loading="lazy" decoding="async" width="56" height="56" onerror="this.onerror=null;this.src=window.BRICK_PLACEHOLDER_SVG||'src/assets/images/brick-product-1.jpg';"></div>
              <div class="cart-item-info">
                <div class="cart-item-name">${name}</div>
                <div class="cart-item-meta">${formatINR(item.price)} / ${sanitizeHTML(item.unit || 'pc')}</div>
                <div class="cart-item-qty cart-qty">
                  <button type="button" class="qty-btn" onclick="changeQty(${item.id},-1)" aria-label="Decrease quantity">−</button>
                  <span class="qty-val" aria-live="polite">${qty}</span>
                  <button type="button" class="qty-btn" onclick="changeQty(${item.id},1)" aria-label="Increase quantity">+</button>
                </div>
              </div>
              <div class="cart-item-end">
                <div class="cart-item-line-total">${formatINR(line)}</div>
                <button type="button" class="cart-item-remove" onclick="removeFromCart(${item.id})" title="${t('cart.remove')}" aria-label="${t('cart.remove')}">${_trashSVG}</button>
              </div>
            </div>`;
        }).join('');
    }

    const subtotal = cart.reduce((sum, item) => sum + cartFiniteNumber(item.price) * cartFiniteNumber(item.qty), 0);
    const discount = typeof couponDiscount !== 'undefined' ? cartFiniteNumber(couponDiscount) : 0;
    const amount = Math.max(0, subtotal - discount);
    const dismissed = window.__enquiryDockDismissedQty;
    // Keep dock hidden until the user adds another item after dismissing.
    if (typeof dismissed === 'number' && quantity > dismissed) window.__enquiryDockDismissedQty = null;
    const hideBecauseDismissed = typeof window.__enquiryDockDismissedQty === 'number' && quantity <= window.__enquiryDockDismissedQty;
    dock.hidden = cart.length === 0 || hideBecauseDismissed;
    dock.classList.toggle('is-visible', !dock.hidden);
    document.body.classList.toggle('has-cart-dock', !dock.hidden);
    const count = document.getElementById('catalogDockCount');
    const total = document.getElementById('catalogDockTotal');
    if (count) {
            const n = quantity.toLocaleString('en-IN');
            const unit = quantity === 1 ? t('cart.brick') : t('cart.bricks');
            count.textContent = n + ' ' + unit;
        }
    if (total) total.textContent = '₹' + amount.toLocaleString('en-IN', { maximumFractionDigits: 2 });
    const whatsapp = document.getElementById('catalogDockWhatsapp');
    if (whatsapp) {
        const lines = cart.map(item => `${item.name} x ${item.qty} @ ₹${item.price}`).join('\n');
        const message = t('cart.whatsappGreeting') + `\n${lines}\n${t('cart.estimatedTotal')}: ₹${amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
        whatsapp.href = `https://wa.me/919198923230?text=${encodeURIComponent(message)}`;
    }
}

function dismissEnquiryDock() {
    const dock = document.getElementById('catalogEnquiryDock');
    if (!dock) return;
    const quantity = cart.reduce((sum, item) => sum + cartFiniteNumber(item.qty), 0);
    window.__enquiryDockDismissedQty = quantity;
    dock.hidden = true;
    dock.classList.remove('is-visible');
}

function cartFiniteNumber(value) {
    const number = Number(value);
    return Number.isFinite(number) && number >= 0 ? number : 0;
}

function openCart() {
    document.getElementById('cartOverlay')?.classList.add('open');
    document.getElementById('cartDrawer')?.classList.add('open');
    overlayLock();
    renderCartItems();
    if (window.WhatsAppOrder) WhatsAppOrder.renderQueuedNotice();
}

function closeCart() {
    document.getElementById('cartOverlay')?.classList.remove('open');
    document.getElementById('cartDrawer')?.classList.remove('open');
    if (window.Gurukripa3D && typeof window.Gurukripa3D.dispose === 'function') window.Gurukripa3D.dispose();
    overlayUnlock();
}

function renderCartItems() {
    const empty = document.getElementById('cartEmpty');
    const list = document.getElementById('cartItemsList');
    const bill = document.getElementById('cartBill');
    const footer = document.getElementById('cartFooter');
    const couponSection = document.getElementById('cartCouponSection');

    const delProg = document.getElementById('cartDeliveryProgress');
    const trolProg = document.getElementById('cartTrolleyProgress');

    if (!cart.length) {
        if (empty) empty.style.display = 'block';
        if (list) list.style.display = 'none';
        if (bill) bill.classList.add('hidden');
        if (footer) footer.style.display = 'none';
        if (couponSection) couponSection.style.display = 'none';
        if (delProg) delProg.style.display = 'none';
        if (trolProg) trolProg.style.display = 'none';
        updateRepeatOrderBtn();
        return;
    }
    if (empty) empty.style.display = 'none';
    if (list) list.style.display = 'block';
    if (bill) bill.classList.remove('hidden');
    if (footer) footer.style.display = 'block';
    if (couponSection) couponSection.style.display = 'block';
    if (delProg) delProg.style.display = 'block';
    if (trolProg) trolProg.style.display = 'block';
    updateRepeatOrderBtn();

    if (list) {
        list.innerHTML = cart.map(item => `
            <div class="cart-item">
              <div class="cart-item-img"><img src="${item.img}" alt="${sanitizeHTML(item.name)}" loading="lazy" decoding="async" onerror="this.onerror=null;this.removeAttribute('srcset');this.src='data:image/svg+xml;utf8,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22120%22 height=%22120%22 viewBox=%220 0 120 120%22%3E%3Crect width=%22120%22 height=%22120%22 fill=%22%23eef2f6%22/%3E%3Ctext x=%2260%22 y=%2264%22 text-anchor=%22middle%22 font-family=%22Arial%22 font-size=%2212%22 fill=%22%236b7a87%22%3ENo image%3C/text%3E%3C/svg%3E';"></div>
              <div class="cart-item-info">
                <div class="cart-item-name">${sanitizeHTML(item.name)}</div>
                <div class="cart-item-price">${formatINR(item.price * item.qty)} <span style="font-size:.72rem;color:var(--ink-3)">(₹${item.price}/${item.unit || 'pc'})</span></div>
                <div class="cart-item-qty">
                  <button type="button" class="qty-btn" onclick="changeQty(${item.id},-1)" aria-label="Decrease quantity">−</button>
                  <span class="qty-val">${item.qty}</span>
                  <button type="button" class="qty-btn" onclick="changeQty(${item.id},1)" aria-label="Increase quantity">+</button>
                </div>
              </div>
              <button type="button" class="cart-item-remove" onclick="removeFromCart(${item.id})" title="${t('cart.remove')}" aria-label="${t('cart.remove')}">${_trashSVG}</button>
            </div>
        `).join('');
    }

    const subtotal = cart.reduce((s, i) => s + (Number(i.price)||0) * normalizeCartQty(i.qty, 0), 0);
    const total = Math.max(0, subtotal - couponDiscount);
    const subtotalEl = document.getElementById('cartSubtotal');
    if (subtotalEl) subtotalEl.textContent = formatINR(subtotal);
    const totalEl = document.getElementById('cartTotal');
    if (totalEl) totalEl.textContent = formatINR(total);
    const footerTotalEl = document.getElementById('cartFooterTotal');
    if (footerTotalEl) footerTotalEl.textContent = formatINR(total);
    if (typeof syncProductCardSteppers === 'function') syncProductCardSteppers();

    const dRow = document.getElementById('discountRow');
    if (couponDiscount > 0 && dRow) {
        dRow.style.display = 'flex';
        const dAmt = document.getElementById('discountAmt');
        if (dAmt) dAmt.textContent = '-' + formatINR(couponDiscount);
    } else if (dRow) { dRow.style.display = 'none'; }

    // Keep the tax split in step with the amount actually being paid.
    calculateCartGstBreakup();
}

// ── B2B GST input ─────────────────────────────────────────────────
// Brick rates here are quoted GST-inclusive at 5% (2.5% CGST + 2.5% SGST),
// which is the same reading the cash memo in invoice.js uses. So this panel
// splits the tax already inside the total — it never adds to the amount the
// buyer pays. The yard's tax invoice remains the final word.
const CART_GST_PCT = 5;

function toggleCartGst(on) {
    const fields = document.getElementById('cartGstFields');
    if (fields) fields.style.display = on ? 'block' : 'none';
    if (on) {
        const input = document.getElementById('cartGstInput');
        // A contractor who saved a GSTIN in the profile shouldn't type it twice.
        if (input && !input.value && typeof user !== 'undefined' && user && user.gstin) input.value = user.gstin;
        if (input) input.focus();
    }
    calculateCartGstBreakup();
}

// Format-checks the number on this device and publishes it for the order
// handoff. A wrong-shaped GSTIN is dropped rather than sent to the yard.
function calculateCartGstBreakup() {
    const toggle = document.getElementById('cartGstToggle');
    const input = document.getElementById('cartGstInput');
    const box = document.getElementById('cartGstBreakdown');
    if (!toggle || !input || !box) return;

    const raw = input.value.trim().toUpperCase().replace(/[^0-9A-Z]/g, '');
    input.value = raw;

    const check = (raw && window.BuyerProfile) ? BuyerProfile.validGstin(raw) : null;
    const usable = toggle.checked && raw && (!check || check.ok);
    window.cartGstNumber = usable ? raw : '';

    const total = Math.max(0, cart.reduce((s, i) => s + i.price * i.qty, 0) - couponDiscount);
    const taxable = Math.round(total / (1 + CART_GST_PCT / 100));
    const tax = Math.max(0, total - taxable);
    const cgst = Math.round(tax / 2);
    const sgst = tax - cgst;

    const setC = (id, value) => {
        const el = document.getElementById(id);
        if (el) el.textContent = value;
    };
    setC('cartTaxableVal', formatINR(taxable));
    setC('cartCgstVal', formatINR(cgst));
    setC('cartSgstVal', formatINR(sgst));

    const state = document.getElementById('cartGstState');
    let tone = 'muted';
    let msg;
    if (!toggle.checked) {
        box.style.display = 'none';
        if (state) state.textContent = '';
        return;
    }
    box.style.display = 'block';
    if (!raw) {
        msg = 'Billed as a cash supply — no input tax credit.';
    } else if (!usable) {
        tone = 'error';
        msg = raw.length + ' of 15 characters — e.g. 09AAACG1234A1Z5.';
    } else {
        tone = 'ok';
        msg = 'Format valid. Tax breakup shown below is indicative; the yard issues the tax invoice in your firm name.';
    }
    if (state) {
        state.className = 'cart-gst-state cart-gst-state--' + tone;
        state.textContent = msg;
    }
}

function applyCoupon() {
    const val = (document.getElementById('couponInput')?.value || '').trim().toUpperCase();
    const msg = document.getElementById('couponMsg');
    const c = COUPONS[val];
    if (!c) {
        if (msg) {
            msg.className = 'cart-coupon-msg error';
            msg.textContent = t('cart.couponInvalid');
        }
        return;
    }
    const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
    couponDiscount = c.pct ? Math.round(subtotal * c.pct / 100) : (c.flat || 0);
    appliedCoupon = val;
    if (msg) {
        msg.className = 'cart-coupon-msg success';
        msg.innerHTML = `<span class="coupon-tag">${_tagSVG} ${val} applied <span class="coupon-tag-remove" onclick="removeCoupon()" role="button" tabindex="0" aria-label="Remove coupon"><svg width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.4" viewBox="0 0 24 24" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></span></span>`;
    }
    renderCartItems();
}

function removeCoupon() {
    couponDiscount = 0;
    appliedCoupon = '';
    const msg = document.getElementById('couponMsg');
    if (msg) msg.textContent = '';
    const input = document.getElementById('couponInput');
    if (input) input.value = '';
    renderCartItems();
}

// Touch swipe dismiss
function initTouchSwipe() {
    const drawer = document.getElementById('cartDrawer');
    if (!drawer) return;
    let startX = 0;
    let startY = 0;
    drawer.addEventListener('touchstart', e => {
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
    }, { passive: true });

    drawer.addEventListener('touchend', e => {
        const endX = e.changedTouches[0].clientX;
        const endY = e.changedTouches[0].clientY;
        const diffX = endX - startX;
        const diffY = Math.abs(endY - startY);
        if (diffX > 70 && diffY < 100) {
            closeCart();
        }
    }, { passive: true });
}


// Expose cart API for inline handlers / other modules (idempotent).
if (typeof window !== 'undefined') {
  window.addCartItem = window.addCartItem || addCartItem;
  window.addToCart = window.addToCart || addToCart;
  window.removeFromCart = window.removeFromCart || removeFromCart;
  window.changeQty = window.changeQty || changeQty;
  window.updateCartUI = window.updateCartUI || updateCartUI;
  window.openCart = window.openCart || openCart;
  window.closeCart = window.closeCart || closeCart;
  window.renderCartItems = window.renderCartItems || renderCartItems;
  window.renderCart = window.renderCart || renderCartItems;
  window.toggleCartGst = window.toggleCartGst || toggleCartGst;
  window.calculateCartGstBreakup = window.calculateCartGstBreakup || calculateCartGstBreakup;
  window.applyCoupon = window.applyCoupon || applyCoupon;
  window.copyCoupon = window.copyCoupon || (typeof copyCoupon === 'function' ? copyCoupon : function(){ /* no-op */ });
}


if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('DOMContentLoaded', function () {
        try { loadCart(); updateCartUI(); if (typeof renderCartItems === 'function') renderCartItems(); } catch (_) {}
    });
}


function downloadQuotePDF() {
    const items = Array.isArray(cart) ? cart : [];
    if (!items.length) { showToast((typeof t==='function'?t('cart.emptyQuote'):'Add products to cart before downloading a quote.'), 'warning'); return; }
    const lang = (typeof currentLang !== 'undefined' && currentLang === 'hi') ? 'hi' : 'en';
    const title = lang==='hi' ? 'Rate Quotation / Order Summary' : 'Quotation / Order Summary';
    const date = new Date().toLocaleString('en-IN');
    const rows = items.map((it,i)=>{
        const qty = Number(it.qty)||0; const price = Number(it.price)||0; const total = qty*price;
        return '<tr><td>'+(i+1)+'</td><td>'+String(it.name||'')+'</td><td>'+qty+'</td><td>Rs. '+price.toLocaleString('en-IN')+'</td><td>Rs. '+total.toLocaleString('en-IN')+'</td></tr>';
    }).join('');
    const subtotal = items.reduce((s,it)=>s + (Number(it.qty)||0)*(Number(it.price)||0),0);
    const biz = (typeof SITE_CONFIG!=='undefined'&&SITE_CONFIG)?SITE_CONFIG:{};
    const name = (biz.name)||'Gurukripa Bricks';
    const phone = (biz.phone)||'';
    const addr = [biz.address,biz.city,biz.state,biz.pincode].filter(Boolean).join(', ');
    const note1 = lang==='hi'
      ? 'Yeh quotation site par uplabdh jankari ke aadhaar par hai. Antim rate, uplabdhata, delivery aur payment shartein call/WhatsApp par confirm hongi.'
      : 'This quote is based on information available on the site. Final rate, availability, delivery, and payment terms are confirmed on call/WhatsApp.';
    const note2 = lang==='hi'
      ? 'Is website par koi online payment nahi liya jata.'
      : 'No online payment is collected on this website.';
    const html = '<!doctype html><html><head><meta charset="utf-8"><title>'+title+'</title><style>body{font-family:Arial,sans-serif;padding:24px;color:#222}h1{margin:0 0 6px;font-size:24px}p{margin:4px 0}.meta{margin:12px 0 18px}table{width:100%;border-collapse:collapse}th,td{border:1px solid #ccc;padding:8px;text-align:left;font-size:14px}th{background:#f5f5f5}.total{margin-top:14px;font-size:18px;font-weight:700}.note{margin-top:18px;font-size:12px;color:#555}@media print{button{display:none}}</style></head><body>'+
      '<h1>'+name+'</h1><p>'+addr+'</p><p>'+phone+'</p>'+
      '<div class="meta"><p><strong>'+title+'</strong></p><p>'+date+'</p></div>'+
      '<table><thead><tr><th>#</th><th>'+(lang==='hi'?'Product':'Product')+'</th><th>'+(lang==='hi'?'Qty':'Qty')+'</th><th>'+(lang==='hi'?'Rate':'Rate')+'</th><th>'+(lang==='hi'?'Total':'Total')+'</th></tr></thead><tbody>'+rows+'</tbody></table>'+
      '<p class="total">'+(lang==='hi'?'Anumanit kul':'Estimated total')+': Rs. '+subtotal.toLocaleString('en-IN')+'</p>'+
      '<p class="note">'+note1+'</p>'+
      '<p class="note">'+note2+'</p>'+
      '<script>window.onload=function(){window.print();};<\/script></body></html>';
    const w = window.open('', '_blank');
    if(!w){ showToast((typeof t==='function'?t('cart.popupBlocked'):'Please allow popups to download the quote.'),'warning'); return; }
    w.document.open(); w.document.write(html); w.document.close();
}
window.downloadQuotePDF = downloadQuotePDF;

const LAST_ORDER_KEY = 'gb_last_order';

function saveLastOrder(payload) {
    try {
        const items = (payload && Array.isArray(payload.items) && payload.items.length)
            ? payload.items
            : (Array.isArray(cart) ? cart : []);
        if (!items.length) return;
        const snapshot = {
            savedAt: Date.now(),
            items: items.map(it => ({
                id: Number(it.id),
                name: String(it.name || ''),
                price: Number(it.price) || 0,
                qty: normalizeCartQty(it.qty, 1),
                unit: String(it.unit || 'pc')
            })).filter(it => Number.isFinite(it.id) && it.id > 0)
        };
        if (snapshot.items.length) localStorage.setItem(LAST_ORDER_KEY, JSON.stringify(snapshot));
        updateRepeatOrderBtn();
    } catch (_) {}
}

function getLastOrder() {
    try {
        const raw = localStorage.getItem(LAST_ORDER_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        return (parsed && Array.isArray(parsed.items) && parsed.items.length) ? parsed : null;
    } catch (_) {
        return null;
    }
}

function updateRepeatOrderBtn() {
    const btn = document.getElementById('repeatLastOrderBtn');
    if (!btn) return;
    const has = !!getLastOrder();
    btn.disabled = !has;
    btn.setAttribute('aria-disabled', has ? 'false' : 'true');
}

function repeatLastOrder() {
    const last = getLastOrder();
    if (!last) {
        updateRepeatOrderBtn();
        if (typeof showToast === 'function') showToast(t('cart.noLastOrder'), 'info');
        return false;
    }
    const catalog = (typeof PRODUCTS !== 'undefined' && Array.isArray(PRODUCTS)) ? PRODUCTS : [];
    const rateChanges = [];
    const unavailable = [];
    let added = 0;

    last.items.forEach(saved => {
        const prod = catalog.find(p => Number(p.id) === Number(saved.id));
        if (!prod || prod.stock === 0) {
            unavailable.push(saved.name || ('#' + saved.id));
            return;
        }
        const currentPrice = Number(prod.price);
        if (Number.isFinite(currentPrice) && Number(saved.price) > 0 && currentPrice !== Number(saved.price)) {
            rateChanges.push(`${prod.name}: ₹${saved.price} → ₹${currentPrice}`);
        }
        if (addCartItem({ ...prod, price: Number.isFinite(currentPrice) ? currentPrice : saved.price }, saved.qty, { silent: true })) {
            added++;
        }
    });

    if (typeof showToast === 'function') {
        if (!added) {
            showToast('Previous items are currently unavailable.', 'warning');
        } else if (rateChanges.length || unavailable.length) {
            const parts = [];
            if (rateChanges.length) parts.push('Updated rates: ' + rateChanges.join(', '));
            if (unavailable.length) parts.push('Unavailable: ' + unavailable.join(', '));
            showToast(parts.join(' · '), 'info');
        } else {
            showToast(t('cart.repeated'), 'success');
        }
    }
    return added > 0;
}

function clearCartWithConfirm() {
    if (!Array.isArray(cart) || !cart.length) return;
    const doClear = () => {
        cart = [];
        couponDiscount = 0;
        appliedCoupon = '';
        saveCart();
        updateCartUI();
        renderCartItems();
        if (typeof showToast === 'function') showToast('Cart cleared.', 'info');
    };
    if (typeof GBDialogs !== 'undefined' && typeof GBDialogs.confirm === 'function') {
        GBDialogs.confirm({
            title: 'Clear cart?',
            message: 'Remove all bricks from your cart?',
            confirmLabel: 'Clear cart',
            danger: true
        }).then(ok => { if (ok) doClear(); });
    } else {
        doClear();
    }
}

window.saveLastOrder = saveLastOrder;
window.repeatLastOrder = repeatLastOrder;
window.clearCartWithConfirm = clearCartWithConfirm;
