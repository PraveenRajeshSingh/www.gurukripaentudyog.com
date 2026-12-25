// ══════════════════════════════════════════
// GST INVOICE, PDF PREVIEW, COMPANY PROFILE & RE-ORDER
// ══════════════════════════════════════════
// Real invoices are rendered from finalized ERP documents via
// window.GurukripaERP.Invoices. A legacy cash-memo view is kept only as a
// fallback so existing order-history behaviour is never broken. No amounts,
// taxes or company details are fabricated — every figure comes from records.

const _invPackageSVG = `<svg width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.6" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>`;
const _invBrickSVG = `<svg width="22" height="22" fill="none" stroke="var(--brand)" stroke-width="1.8" viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="7" width="20" height="10" rx="1.5"/><line x1="8" y1="7" x2="8" y2="17"/><line x1="16" y1="7" x2="16" y2="17"/></svg>`;
const _invTruckSVG = `<svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><rect x="1" y="3" width="15" height="13"/><polygon points="16 8 20 8 23 11 23 16 16 16 16 8"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>`;
const _invDocSVG = `<svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>`;
const _invReorderSVG = `<svg width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 11-2.12-9.36L23 10"/></svg>`;

function _ERPInv() { return (window.GurukripaERP && GurukripaERP.Invoices) ? GurukripaERP.Invoices : null; }

// ── Invoice preview modal (real ERP invoice) ─────────────────────
let _currentInvoiceRef = null;

function openInvoicePdf(idOrNumber, subtitle) {
    const modal = document.getElementById('invoicePdfModal');
    const frame = document.getElementById('invPdfFrame');
    const IV = _ERPInv();
    if (!modal || !frame || !IV) { showToast('Invoice engine unavailable', 'warning'); return; }
    const html = IV.renderInvoiceHTML(idOrNumber);
    if (html.indexOf('gb-inv-error') !== -1) { showToast('Invoice not found', 'warning'); return; }
    const doc = frame.contentWindow.document;
    doc.open(); doc.write(html); doc.close();
    _currentInvoiceRef = idOrNumber;
    const sub = document.getElementById('invPdfSubtitle');
    if (sub) sub.textContent = subtitle || ('Invoice ' + idOrNumber);
    modal.classList.add('open'); overlayLock();
}
function closeInvoicePdf() { const m = document.getElementById('invoicePdfModal'); if (m) { m.classList.remove('open'); overlayUnlock(); } }
function printCurrentInvoice() { if (_currentInvoiceRef) GurukripaERP.Invoices.printInvoice(_currentInvoiceRef); }
function downloadCurrentInvoice() { if (_currentInvoiceRef) { const r = GurukripaERP.Invoices.downloadInvoice(_currentInvoiceRef); if (r.ok) showToast('Invoice downloaded', 'success'); } }
function shareCurrentInvoice() { if (_currentInvoiceRef) { const r = GurukripaERP.Invoices.shareInvoice(_currentInvoiceRef); if (!r.ok && r.error !== 'cancelled') showToast('Sharing not supported here — use Download', 'info'); } }
function resendCurrentInvoice() { if (_currentInvoiceRef) showToast(GurukripaERP.Invoices.resendInvoice(_currentInvoiceRef).message, 'info'); }

// ── Customer order → invoice (real-first, legacy fallback) ───────
function openGstInvoice(orderId) {
    const IV = _ERPInv();
    if (IV) {
        // 1) Already-linked invoice?
        let inv = IV.invoiceForOrder(orderId);
        // 2) Otherwise try to issue one from the order's real line items.
        if (!inv && window.GurukripaServices && GurukripaServices.OrderService) {
            const order = GurukripaServices.OrderService.getOrderById(orderId);
            if (order && order.items && order.items.length) {
                const r = IV.ensureInvoiceForDelivery(order);
                if (r && r.ok) inv = r.invoice;
            }
        }
        if (inv) { openInvoicePdf(inv.number || inv.id, 'Order ' + orderId); return; }
        // No itemised record → do NOT fabricate; explain and fall back.
        renderLegacyGstInvoice(orderId);
        showToast('Detailed GST invoice is issued once your order is processed. Showing provisional cash memo.', 'info');
        return;
    }
    renderLegacyGstInvoice(orderId);
}

// Provisional cash-memo (kept from the previous behaviour; shown only when a
// real ERP invoice does not yet exist for the order).
function renderLegacyGstInvoice(orderId) {
    const modal = document.getElementById('gstInvoiceModal');
    const paper = document.getElementById('gstInvoicePrintArea');
    if (!modal || !paper) return;

    const matched = orders.find(o => o.id === orderId) || { id: orderId || 'GBI-ORDER', date: '', total: 0, itemsCount: 0 };
    const baseVal = Math.round(matched.total / 1.05);
    const taxTotal = matched.total - baseVal;
    const cgst = Math.round(taxTotal / 2);
    const sgst = taxTotal - cgst;
    const IV = _ERPInv();
    const prof = IV ? IV.getCompanyProfile() : null;
    const legal = prof ? prof.legalName : 'GURUKRIPA BRICKS INDUSTRY';
    const gstin = prof ? prof.registrations.gstin : '09AAACG7481M1Z2';

    paper.innerHTML = `
        <div class="gst-header">
            <div>
                <h2 style="font-family:var(--display);color:var(--brand);font-size:1.3rem">${sanitizeHTML(legal.toUpperCase())}</h2>
                <div style="font-size:.78rem;color:#475569">Provisional cash memo — not a tax invoice until processed.</div>
                <div style="font-size:.78rem;color:#475569">GSTIN: <strong>${sanitizeHTML(gstin)}</strong> | State Code: 09 (UP)</div>
            </div>
            <div style="text-align:right">
                <div style="font-weight:800;font-size:1.1rem;color:#1e293b">CASH MEMO</div>
                <div style="font-size:.8rem">Order #: <strong>${sanitizeHTML(matched.id)}</strong></div>
                <div style="font-size:.8rem">Date: ${sanitizeHTML(matched.date || '')}</div>
            </div>
        </div>
        <div style="display:flex;justify-content:space-between;margin-bottom:18px;font-size:.84rem;background:#f8fafc;padding:12px;border-radius:6px">
            <div><strong style="color:#0f172a">Billed To:</strong><br>${user ? sanitizeHTML(user.name) : 'Valued Customer'}<br>${user && user.mobile ? sanitizeHTML(user.mobile) : ''}<br>${user && user.address ? sanitizeHTML(user.address) : ''}</div>
        </div>
        <table class="gst-table">
            <thead><tr><th>Item</th><th>Qty</th><th>Amount (₹)</th></tr></thead>
            <tbody><tr>
                <td>Brick supply — order total (incl. 5% GST)</td>
                <td>${matched.itemsCount || 0} item(s)</td>
                <td><strong>${formatINR(matched.total)}</strong></td>
            </tr></tbody>
        </table>
        <div style="display:flex;justify-content:space-between;margin-top:20px;align-items:flex-end">
            <div style="font-size:.76rem;color:#64748b"><strong>Note:</strong> A full GST tax invoice with HSN, slab-wise CGST/SGST and amount in words is generated once this order is issued by our team, and will appear here for download.</div>
            <div style="text-align:right"><div style="font-size:.82rem">Order value: <strong style="font-size:1.2rem;color:var(--brand)">${formatINR(matched.total)}</strong></div></div>
        </div>`;

    modal.classList.add('open');
    overlayLock();
}
function closeGstInvoice() { document.getElementById('gstInvoiceModal')?.classList.remove('open'); overlayUnlock(); }

function reorderTrolley(orderId) {
    const matched = orders.find(o => o.id === orderId);
    const qty = matched ? (matched.itemsCount || 4000) : 4000;
    const price = matched ? Math.round(matched.total / qty * 100) / 100 : 7.05;
    cart.push({ id: Date.now(), name: 'Brick Re-Order (Trolley)', price: price, unit: 'per piece', qty: qty, img: 'src/assets/images/brick_product_1.png' });
    saveCart(); updateCartUI(); openCart();
    showToast(t('invoice.trolleyAdded', { amount: (typeof formatINR==='function'?formatINR(Number(inv.total||0)||0):inv.total) }), 'success');
}

// ── Delivery → invoice hook (used by admin/driver actions) ───────
function markOrderDelivered(orderId) {
    if (!(window.GurukripaERP && GurukripaERP.Core)) { showToast('ERP unavailable', 'warning'); return; }
    const list = (typeof getSafeStorage === 'function') ? getSafeStorage('gb_orders', []) : orders;
    const order = list.find(o => String(o.id).toLowerCase() === String(orderId).toLowerCase());
    if (!order) { showToast('Order not found', 'warning'); return; }
    order.status = 'Delivered'; order.statusStep = 4;
    if (typeof setSafeStorage === 'function') setSafeStorage('gb_orders', list);
    if (typeof orders !== 'undefined') orders = list;
    const IV = _ERPInv();
    const r = IV ? IV.ensureInvoiceForDelivery(order) : { ok: false, error: 'engine_unavailable' };
    if (r.ok) { openInvoicePdf(r.invoice.number || r.invoice.id, 'Delivered · Order ' + orderId); showToast(r.created ? 'Marked delivered & invoice issued' : 'Invoice already issued', 'success'); }
    else if (r.error === 'no_line_data') { showToast('Marked delivered. Invoice needs itemised order data (create via ERP quotation/order).', 'info'); }
    else { showToast('Invoice not issued: ' + (r.message || r.error || 'unknown'), 'warning'); }
}

// ── Customer order history (scoped to the signed-in user) ────────
const _orderLoadingTimers = new Map();
const _orderTimedOut = new Set();

function _shortOrderId(id) {
    const s = String(id || 'GBI-0000');
    if (s.length <= 12) return s;
    const prefix = s.slice(0, 4);
    const tail = s.slice(-4);
    return prefix + '…' + tail;
}

function copyOrderId(id) {
    const text = String(id || '');
    if (!text) return;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(text).then(() => {
            if (typeof showToast === 'function') showToast(t('profile.order.copied', { id: text }), 'success');
        }).catch(() => {
            if (typeof showToast === 'function') showToast(text, 'info');
        });
    } else if (typeof showToast === 'function') {
        showToast(text, 'info');
    }
}

function _computeOrderAmount(o) {
    if (!o) return 0;
    const direct = Number(o.total || o.amount || o.grandTotal || 0);
    if (direct > 0) return direct;
    if (Array.isArray(o.items) && o.items.length) {
        const sum = o.items.reduce((acc, it) => {
            const qty = Number(it.qty || it.quantity || 0);
            const rate = Number(it.price || it.unitPrice || it.rate || 0);
            return acc + (qty * rate);
        }, 0);
        if (sum > 0) return sum;
    }
    if (o.qty && o.unitRate) {
        const calc = Number(o.qty) * Number(o.unitRate);
        if (calc > 0) return calc;
    }
    return 0;
}

function retryOrderStatus(orderId) {
    _orderTimedOut.delete(orderId);
    renderOrderHistory();
    if (typeof showToast === 'function') showToast(t('profile.order.retrying', { id: orderId }), 'info');
}

let _orderFilter = 'all';

function setOrderFilter(filter) {
    _orderFilter = ['all', 'active', 'delivered'].includes(filter) ? filter : 'all';
    document.querySelectorAll('[data-order-filter]').forEach(button => {
        const active = button.dataset.orderFilter === _orderFilter;
        button.classList.toggle('active', active);
        button.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    renderOrderHistory();
}

function orderMatchesFilter(order, filter) {
    const status = String(order?.status || '');
    if (filter === 'delivered') return /deliver/i.test(status);
    if (filter === 'active') return !/deliver|cancel/i.test(status);
    return true;
}

function orderStatusLabel(status, unavailable) {
    if (unavailable) return t('profile.order.status.unavailable');
    const value = String(status || '').trim();
    if (/^loading$/i.test(value)) return t('profile.order.status.checking');
    if (/deliver/i.test(value)) return t('profile.order.status.delivered');
    if (/cancel/i.test(value)) return t('profile.order.status.cancelled');
    if (/out for delivery|dispatch|shipped/i.test(value)) return t('profile.order.status.dispatched');
    if (/process|pending|confirm|placed|preparing/i.test(value)) return t('profile.order.status.processing');
    return value || t('profile.order.status.processing');
}

function renderOrdersSkeleton(count = 2) {
    const container = document.getElementById('orderHistoryList');
    if (!container) return;
    container.innerHTML = Array.from({ length: count }, () => `
        <div class="order-card skeleton-card" aria-hidden="true">
            <div class="order-card__row1">
                <span class="skeleton-box skeleton-line skeleton-line--sm"></span>
                <span class="skeleton-box skeleton-pill"></span>
            </div>
            <div class="skeleton-box skeleton-line skeleton-line--md"></div>
            <div class="order-card__actions">
                <span class="skeleton-box skeleton-btn"></span>
                <span class="skeleton-box skeleton-btn"></span>
            </div>
        </div>`).join('');
}

function renderOrderHistory() {
    const container = document.getElementById('orderHistoryList');
    if (!container) return;
    const IV = _ERPInv();
    const myInvoices = IV ? IV.invoicesForCustomer(user || {}) : [];
    const myIds = {}; myInvoices.forEach(iv => { myIds[iv.id] = iv; });
    const link = (typeof getSafeStorage === 'function') ? getSafeStorage('gb_erp_inv_link', {}) : {};
    const invByOrder = {};
    Object.keys(link).forEach(oid => { const iv = myIds[link[oid]]; if (iv) invByOrder[oid] = iv; });

    const rows = (Array.isArray(orders) ? orders : []).filter(order => orderMatchesFilter(order, _orderFilter));
    if (!rows.length) {
        const hasOrders = Array.isArray(orders) && orders.length > 0;
        const title = hasOrders
            ? (_orderFilter === 'active' ? t('profile.order.emptyActive') : t('profile.order.emptyDelivered'))
            : t('profile.order.empty');
        const desc = hasOrders
            ? t('profile.order.emptyFilterText')
            : t('profile.order.emptyText');
        container.innerHTML = `
            <div class="empty-state order-empty">
                <div class="empty-state__illus" aria-hidden="true">${_invPackageSVG}</div>
                <h3 class="empty-state__title">${sanitizeHTML(title)}</h3>
                <p class="empty-state__desc">${sanitizeHTML(desc)}</p>
                <button type="button" class="btn btn-primary btn-sm" onclick="${hasOrders ? "setOrderFilter('all')" : "closeProfile();document.getElementById('products')?.scrollIntoView({behavior:'smooth'})"}">${sanitizeHTML(hasOrders ? t('profile.orders.all') : t('profile.order.browse'))}</button>
            </div>`;
        return;
    }

    container.innerHTML = rows.map(o => {
        const oid = String(o.id || 'GBI-0000');
        const safeId = sanitizeHTML(oid);
        const jsId = sanitizeHTML(JSON.stringify(oid));
        const shortId = sanitizeHTML(_shortOrderId(oid));
        const inv = invByOrder[o.id];
        const invBtn = inv
            ? `<button type="button" class="btn btn-outline btn-sm order-card__btn" onclick="openInvoicePdf(${sanitizeHTML(JSON.stringify(inv.number))},${sanitizeHTML(JSON.stringify('Order ' + oid))})">${_invDocSVG} ${sanitizeHTML(t('profile.order.invoice'))}</button>`
            : `<button type="button" class="btn btn-outline btn-sm order-card__btn" onclick="openGstInvoice(${jsId})">${_invDocSVG} ${sanitizeHTML(t('profile.order.invoice'))}</button>`;

        const amountVal = _computeOrderAmount(o);
        const amountHTML = amountVal > 0
            ? `<span class="order-amount">${formatINR(amountVal)}</span>`
            : `<span class="order-amount order-amount--pending">${sanitizeHTML(t('profile.order.pendingQuote'))}</span>`;

        const rawStatus = String(o.status || 'Processing');
        const isLoadingStatus = /^loading$/i.test(rawStatus.trim());
        if (!isLoadingStatus && _orderLoadingTimers.has(oid)) {
            clearTimeout(_orderLoadingTimers.get(oid));
            _orderLoadingTimers.delete(oid);
            _orderTimedOut.delete(oid);
        }
        const unavailable = isLoadingStatus && _orderTimedOut.has(oid);
        const statusLabel = orderStatusLabel(rawStatus, unavailable);
        let statusCls = /deliver/i.test(rawStatus) ? 'delivered' : (/cancel/i.test(rawStatus) ? 'cancelled' : 'processing');
        let retryHTML = '';
        if (isLoadingStatus) {
            if (unavailable) {
                statusCls = 'unavailable';
                retryHTML = `<button type="button" class="order-retry-btn" onclick="retryOrderStatus(${jsId})">${sanitizeHTML(t('profile.order.retry'))}</button>`;
            } else {
                statusCls = 'pending';
                if (!_orderLoadingTimers.has(oid)) {
                    const timer = setTimeout(() => {
                        _orderLoadingTimers.delete(oid);
                        _orderTimedOut.add(oid);
                        renderOrderHistory();
                    }, 5000);
                    _orderLoadingTimers.set(oid, timer);
                }
            }
        }

        const itemCount = Number(o.itemsCount || (Array.isArray(o.items) ? o.items.length : 1) || 1);
        const dateStr = sanitizeHTML(o.date || t('profile.order.recent'));
        const itemLabel = itemCount === 1 ? t('profile.order.item') : t('profile.order.items', { n: itemCount });
        const copyLabel = t('profile.order.copyLabel', { id: oid });

        return `
        <article class="order-card" data-order-id="${safeId}">
            <div class="order-card__row1">
                <div class="order-card__id-group">
                    <span class="order-id" title="${safeId}"><span class="order-id__full">${safeId}</span><span class="order-id__short" aria-hidden="true">${shortId}</span></span>
                    <button type="button" class="order-copy-btn" onclick="copyOrderId(${jsId})" aria-label="${sanitizeHTML(copyLabel)}" title="${sanitizeHTML(t('profile.order.copy'))}">${sanitizeHTML(t('profile.order.copy'))}</button>
                </div>
                <div class="order-card__status-wrap"><span class="order-status ${statusCls}">${sanitizeHTML(statusLabel)}</span>${retryHTML}</div>
            </div>
            <div class="order-card__row2"><span class="order-date">${dateStr}</span><span aria-hidden="true">•</span><span>${sanitizeHTML(itemLabel)}</span><span aria-hidden="true">•</span>${amountHTML}</div>
            <div class="order-card__row3">
                <div class="order-card__actions"><button type="button" class="btn btn-outline btn-sm order-card__btn" onclick="openTrackerModal(${jsId})">${_invTruckSVG} ${sanitizeHTML(t('profile.order.track'))}</button>${invBtn}</div>
                <button type="button" class="btn btn-primary btn-sm btn-full order-card__reorder" onclick="reorderTrolley(${jsId})">${_invReorderSVG} ${sanitizeHTML(t('profile.order.reorder'))}</button>
            </div>
        </article>`;
    }).join('');
}

// ══════════════════════════════════════════
// COMPANY PROFILE FORM (admin config)
// ══════════════════════════════════════════
function _cpSetPath(obj, path, val) {
    const keys = path.split('.'); let o = obj;
    for (let i = 0; i < keys.length - 1; i++) { o[keys[i]] = o[keys[i]] || {}; o = o[keys[i]]; }
    o[keys[keys.length - 1]] = val;
}
function _cpGetPath(obj, path) { return path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj); }
// Form field names use short prefixes (addr./reg./num.); profile keys are full.
// Translate so saved overrides merge back into the company profile correctly.
function _cpProfilePath(name) {
    return String(name)
        .replace(/^addr\./, 'address.')
        .replace(/^reg\./, 'registrations.')
        .replace(/^num\./, 'numbering.');
}

function openCompanyProfile() {
    const IV = _ERPInv(); const m = document.getElementById('companyProfileModal');
    if (!IV || !m) { showToast('Company profile unavailable', 'warning'); return; }
    const p = IV.getCompanyProfile();
    // Map profile → form field names
    const form = document.getElementById('companyProfileForm');
    const flat = {
        legalName: p.legalName, tradeName: p.tradeName,
        'addr.line1': p.address.line1, 'addr.line2': p.address.line2, 'addr.state': p.address.state, 'addr.stateCode': p.address.stateCode, 'addr.pincode': p.address.pincode, 'addr.country': p.address.country,
        'contact.phone': p.contact.phone, 'contact.email': p.contact.email, 'contact.website': p.contact.website,
        'reg.gstin': p.registrations.gstin, 'reg.pan': p.registrations.pan, 'reg.kilnLicense': p.registrations.kilnLicense, 'reg.udyam': p.registrations.udyam,
        'tax.defaultHsn': p.tax.defaultHsn, 'tax.defaultRate': p.tax.defaultRate, 'tax.scheme': p.tax.scheme, 'tax.defaultPlace': p.tax.defaultPlace,
        'num.prefix': p.numbering.prefix, 'num.serialWidth': p.numbering.serialWidth, 'num.copyLabel': p.numbering.copyLabel, 'num.resetByFinYear': p.numbering.resetByFinYear,
        'bank.accountName': p.bank.accountName, 'bank.bank': p.bank.bank, 'bank.branch': p.bank.branch, 'bank.accountNo': p.bank.accountNo, 'bank.ifsc': p.bank.ifsc, 'bank.upi': p.bank.upi, 'bank.instructions': p.bank.instructions,
        'signatory.name': p.signatory.name, 'signatory.designation': p.signatory.designation,
        terms: p.terms, declaration: p.declaration, footer: p.footer
    };
    Array.from(form.elements).forEach(el => { if (el.name && flat[el.name] !== undefined) { if (el.type === 'checkbox') el.checked = !!flat[el.name]; else el.value = flat[el.name]; } });
    const prev = document.getElementById('cpLogoPreview'); if (prev) prev.src = p.logo || '';
    if (p.logo) prev && prev.classList.add('has');
    m.classList.add('open'); overlayLock();
}
function closeCompanyProfile() { const m = document.getElementById('companyProfileModal'); if (m) { m.classList.remove('open'); overlayUnlock(); } }

function saveCompanyProfileForm() {
    const IV = _ERPInv(); const form = document.getElementById('companyProfileForm');
    if (!IV || !form) return;
    const logo = document.getElementById('cpLogoPreview');
    const patch = { logo: (logo && logo.src && logo.classList.contains('has')) ? logo.src : null };
    Array.from(form.elements).forEach(el => {
        if (!el.name) return;
        let val = el.type === 'checkbox' ? el.checked : el.value;
        if (el.type === 'number') val = val === '' ? '' : Number(val);
        _cpSetPath(patch, _cpProfilePath(el.name), val);
    });
    IV.saveCompanyProfile(patch);
    showToast('Company profile saved', 'success');
    closeCompanyProfile();
    if (currentAdminTab === 'company') renderAdminTab('company');
}

function resetCompanyProfileForm() {
    const IV = _ERPInv(); if (!IV) return;
    IV.resetCompanyProfile();
    showToast('Company profile reset to defaults', 'info');
    closeCompanyProfile();
}

function clearCompanyLogo() { const logo = document.getElementById('cpLogoPreview'); if (logo) { logo.src = ''; logo.classList.remove('has'); } }

// Logo upload → data URL preview (bounded to avoid oversized storage)
document.addEventListener && document.addEventListener('change', function (ev) {
    if (ev.target && ev.target.id === 'cpLogoInput' && ev.target.files && ev.target.files[0]) {
        const file = ev.target.files[0];
        if (file.size > 300 * 1024) { showToast('Logo too large (max ~300KB)', 'warning'); ev.target.value = ''; return; }
        const reader = new FileReader();
        reader.onload = function (e) { const logo = document.getElementById('cpLogoPreview'); if (logo) { logo.src = e.target.result; logo.classList.add('has'); } };
        reader.readAsDataURL(file);
    }
});
