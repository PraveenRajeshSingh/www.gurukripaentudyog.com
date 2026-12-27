// ==========================================================================
// iOS-STYLE WEB INTERACTIONS
// Progressive enhancement over the existing storefront and overlay manager.
// Every subsystem initializes independently; no MutationObserver or RAF loop.
// ==========================================================================

(function () {
    'use strict';

    const STATUSES = ['enquiry', 'confirmed', 'dispatched', 'delivered'];
    const STATUS_LABELS = { enquiry: 'Enquiry', confirmed: 'Confirmed', dispatched: 'Dispatched', delivered: 'Delivered' };
    const ENQUIRY_KEY = 'gb_ios_enquiries';
    const $ = (id) => document.getElementById(id);
    const reducedMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let islandTimer = null;
    let islandCollapseTimer = null;
    let hudTimer = null;
    let currentProduct = null;
    let lastEnquiry = null;
    let selectedBoardStatus = 'enquiry';
    let popoverAnchor = null;
    let popoverListeners = false;
    let productSaveBusy = false;
    let enquiries = [];

    function escapeAttr(value) {
        return String(value == null ? '' : value).replace(/[&<>"']/g, (char) => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        }[char]));
    }

    function safeRead(key, fallback) {
        try {
            const raw = localStorage.getItem(key);
            const value = raw ? JSON.parse(raw) : fallback;
            return Array.isArray(value) ? value : fallback;
        } catch (_e) {
            return fallback;
        }
    }

    function safeWrite(key, value) {
        try { localStorage.setItem(key, JSON.stringify(value)); } catch (_e) { /* storage may be blocked */ }
    }

    function setSwipeState(row, open) {
        if (!row) return;
        row.classList.toggle('actions-open', open);
        row.querySelector('[data-swipe-toggle]')?.setAttribute('aria-expanded', open ? 'true' : 'false');
        const actions = row.querySelector('.ios-swipe-actions');
        if (!actions) return;
        actions.setAttribute('aria-hidden', open ? 'false' : 'true');
        if (open) actions.removeAttribute('inert');
        else actions.setAttribute('inert', '');
    }

    function haptic() {
        try {
            if (typeof navigator.vibrate === 'function' && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) {
                navigator.vibrate(10);
            }
        } catch (_e) { /* optional feedback only */ }
    }

    function island(message) {
        const el = $('iosIsland');
        const text = $('iosIslandText');
        if (!el || !text) return;
        clearTimeout(islandTimer);
        clearTimeout(islandCollapseTimer);
        text.textContent = String(message || 'Saved');
        el.classList.add('is-expanded', 'is-visible');
        islandCollapseTimer = setTimeout(() => el.classList.remove('is-expanded'), 1900);
        islandTimer = setTimeout(() => el.classList.remove('is-visible'), 2500);
    }

    function hud(message) {
        const el = $('iosHud');
        const text = $('iosHudText');
        if (!el || !text) return;
        clearTimeout(hudTimer);
        text.textContent = String(message || 'Saved');
        el.classList.add('is-visible');
        hudTimer = setTimeout(() => el.classList.remove('is-visible'), 1500);
    }

    async function shareOrCopy(title, text, url) {
        const payload = { title: title || 'Gurukripa Bricks', text: text || '' };
        if (url) payload.url = url;
        if (navigator.share) {
            try { await navigator.share(payload); return; } catch (_e) { return; }
        }
        const copyText = [payload.text, payload.url].filter(Boolean).join('\n');
        try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
                await navigator.clipboard.writeText(copyText);
                hud('Copied');
                return;
            }
        } catch (_e) { /* fall through to WhatsApp */ }
        window.open('https://wa.me/919198923230?text=' + encodeURIComponent(copyText), '_blank', 'noopener');
    }

    function whatsapp(text) {
        window.open('https://wa.me/919198923230?text=' + encodeURIComponent(text), '_blank', 'noopener');
    }

    function setModalState(id, open) {
        const modal = $(id);
        if (!modal) return false;
        const changed = modal.classList.contains('open') !== open;
        modal.classList.toggle('open', open);
        modal.classList.toggle('is-open', open);
        modal.setAttribute('aria-hidden', open ? 'false' : 'true');
        if (open) modal.removeAttribute('inert');
        else modal.setAttribute('inert', '');
        if (changed && typeof overlayLock === 'function' && typeof overlayUnlock === 'function') {
            open ? overlayLock() : overlayUnlock();
        }
        return changed;
    }

    function loadEnquiries() {
        enquiries = safeRead(ENQUIRY_KEY, [])
            .filter((item) => item && typeof item === 'object')
            .slice(0, 20)
            .map((item) => Object.assign({}, item, { status: STATUSES.includes(item.status) ? item.status : 'enquiry' }));
        return enquiries;
    }

    function saveEnquiries() {
        enquiries = enquiries.slice(0, 20);
        safeWrite(ENQUIRY_KEY, enquiries);
    }

    function orderCard(order) {
        const id = escapeAttr(order.id);
        const safeName = String(order.name || 'Customer').replace(/[<>&"']/g, '');
        const safeSite = String(order.site || 'Site to confirm').replace(/[<>&"']/g, '');
        const qty = Number(order.qty) || 0;
        return `<div class="ios-swipe-row ios-order-card" data-order-id="${id}">
            <div class="ios-swipe-actions" aria-hidden="true" inert>
                <button type="button" data-row-action="delete" data-kind="order" data-id="${id}" aria-label="Delete enquiry ${safeName}">Delete</button>
                <button type="button" data-row-action="share" data-kind="order" data-id="${id}" aria-label="Share enquiry ${safeName}">Share</button>
            </div>
            <div class="ios-swipe-content">
                <div class="ios-swipe-main"><strong>${safeName}</strong><span>${safeSite}</span></div>
                <div class="ios-swipe-meta">${qty.toLocaleString('en-IN')} bricks · ${new Date(order.createdAt || Date.now()).toLocaleDateString('en-IN')}</div>
                <label class="ios-order-move">Move to
                    <select data-move-order="${id}" aria-label="Move ${safeName} to another stage">
                        ${STATUSES.map((status) => `<option value="${status}"${order.status === status ? ' selected' : ''}>${STATUS_LABELS[status]}</option>`).join('')}
                    </select>
                </label>
                <button type="button" class="ios-swipe-fallback" data-swipe-toggle aria-expanded="false">Actions</button>
            </div>
        </div>`;
    }

    function renderBoard() {
        const board = $('iosOrderBoard');
        if (!board) return;
        loadEnquiries();
        STATUSES.forEach((status) => {
            const list = $('kanban' + status.charAt(0).toUpperCase() + status.slice(1) + 'List');
            const count = $('kanban' + status.charAt(0).toUpperCase() + status.slice(1) + 'Count');
            const rows = enquiries.filter((order) => (order.status || 'enquiry') === status);
            if (count) count.textContent = String(rows.length);
            if (list) list.innerHTML = rows.length ? rows.map(orderCard).join('') : '<div class="ios-kanban-empty">No enquiries here yet.</div>';
        });
        updateLiveActivity();
    }

    function updateLiveActivity() {
        const live = $('iosLiveActivity');
        if (!live) return;
        const order = enquiries.find((item) => item.status === 'dispatched') || enquiries.find((item) => item.status === 'delivered');
        if (!order) { live.hidden = true; return; }
        live.hidden = false;
        const delivered = order.status === 'delivered';
        $('iosLiveTitle').textContent = delivered ? 'Order delivered' : 'Order dispatched';
        $('iosLiveStatus').textContent = delivered ? 'Delivered' : 'On the way';
        $('iosLiveMeta').textContent = `${order.qty || 0} bricks · ${order.site || 'Site to confirm'}`;
        const progress = $('iosLiveProgress');
        progress.setAttribute('aria-valuenow', delivered ? '100' : '66');
        progress.querySelector('span').style.transform = delivered ? 'scaleX(1)' : 'scaleX(.66)';
    }

    function openOrder(productId) {
        closeActionSheet();
        if (typeof closeProductModal === 'function' && $('productModal')?.classList.contains('open')) closeProductModal();
        if (productId && typeof PRODUCTS !== 'undefined') {
            const product = PRODUCTS.find((item) => item.id === Number(productId));
            if (product) {
                const qty = $('iosEnquiryQty');
                const notes = $('iosEnquiryNotes');
                const selectedQty = Number($('pdQty')?.value);
                const validQty = Number.isInteger(selectedQty) && selectedQty >= 100;
                const grade = $('pdContent')?.dataset.grade;
                if (qty) qty.value = validQty ? String(selectedQty) : '1000';
                if (notes) notes.value = `${product.name} · ${grade || 'Selected grade'} · ${validQty ? selectedQty.toLocaleString('en-IN') : '1,000'} pieces`;
// island toast removed: cart.js emits the single localized add-to-cart toast
            }
        }
        renderBoard();
        if (setModalState('orderModal', true)) haptic();
    }

    function closeOrder() { setModalState('orderModal', false); }

    function submitEnquiry(event) {
        if (event) event.preventDefault();
        const name = $('iosEnquiryName')?.value.trim() || '';
        const phone = ($('iosEnquiryPhone')?.value || '').replace(/\D/g, '');
        const site = $('iosEnquirySite')?.value.trim() || '';
        const qty = Number($('iosEnquiryQty')?.value);
        const notes = $('iosEnquiryNotes')?.value.trim() || '';
        const error = $('iosEnquiryError');
        let message = '';
        if (name.length < 2) message = 'Enter your name.';
        else if (phone.length < 10 || phone.length > 15) message = 'Enter a valid mobile number.';
        else if (site.length < 3) message = 'Enter the site or locality.';
        else if (!Number.isFinite(qty) || !Number.isInteger(qty) || qty < 100) message = 'Quantity must be at least 100 whole bricks.';
        if (error) error.textContent = message;
        if (message) return;

        lastEnquiry = {
            id: 'enq_' + Date.now(),
            name, phone, site, qty, notes,
            status: 'enquiry',
            createdAt: Date.now()
        };
        loadEnquiries();
        enquiries.unshift(lastEnquiry);
        saveEnquiries();
        renderBoard();
        if ($('iosEnquiryNotice')) $('iosEnquiryNotice').hidden = false;
        $('iosEnquiryForm')?.reset();
        if ($('iosEnquiryQty')) $('iosEnquiryQty').value = '1000';
        // Single localized toast emitted by cart.js
haptic();
    }

    function sendEnquiryWhatsApp() {
        if (!lastEnquiry) return;
        const text = `Namaste Gurukripa!\nName: ${lastEnquiry.name}\nPhone: ${lastEnquiry.phone}\nSite: ${lastEnquiry.site}\nQuantity: ${lastEnquiry.qty} bricks${lastEnquiry.notes ? '\nNotes: ' + lastEnquiry.notes : ''}\nPlease confirm availability and dispatch.`;
        whatsapp(text);
    }

    function moveOrder(id, status) {
        if (!STATUSES.includes(status)) return;
        loadEnquiries();
        const order = enquiries.find((item) => String(item.id) === String(id));
        if (!order) return;
        order.status = status;
        order.updatedAt = Date.now();
        saveEnquiries();
        selectedBoardStatus = status;
        renderBoard();
        document.querySelectorAll('[data-order-stage]').forEach((button) => button.classList.toggle('is-active', button.dataset.orderStage === status));
        const column = document.querySelector(`[data-kanban-status="${status}"]`);
        column?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', inline: 'start', block: 'nearest' });
        if (status === 'confirmed') island('Order confirmed');
        else if (status === 'dispatched') island('Order dispatched');
        else if (status === 'delivered') island('Order delivered');
        haptic();
    }

    function deleteOrder(id) {
        loadEnquiries();
        enquiries = enquiries.filter((item) => String(item.id) !== String(id));
        saveEnquiries();
        renderBoard();
        hud('Deleted');
    }

    function estimateRow(row, index) {
        const id = escapeAttr(row.id);
        const label = String(row.label || 'Estimate').replace(/[<>&"']/g, '');
        const bricks = Number(row.bricks) || 0;
        const cost = Number(row.cost) || 0;
        return `<div class="ios-swipe-row" data-estimate-id="${id}">
            <div class="ios-swipe-actions" aria-hidden="true" inert>
                <button type="button" data-row-action="delete" data-kind="estimate" data-id="${id}" aria-label="Delete ${label}">Delete</button>
                <button type="button" data-row-action="share" data-kind="estimate" data-id="${id}" aria-label="Share ${label}">Share</button>
            </div>
            <div class="ios-swipe-content">
                <button type="button" class="ios-swipe-main" data-reuse-estimate="${index}" style="text-align:left;background:none;color:inherit">
                    <strong>${label}</strong><span>${bricks.toLocaleString('en-IN')} bricks · ₹${cost.toLocaleString('en-IN')}</span>
                </button>
                <div class="ios-swipe-meta">${row.createdAt ? new Date(row.createdAt).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Saved on this device'}</div>
                <button type="button" class="ios-swipe-fallback" data-swipe-toggle aria-expanded="false">Actions</button>
            </div>
        </div>`;
    }

    async function renderSavedEstimates() {
        const list = $('iosSavedEstimatesList');
        if (!list) return;
        list.innerHTML = '<div class="ios-skeleton ios-skeleton--row"></div><div class="ios-skeleton ios-skeleton--row"></div><div class="ios-skeleton ios-skeleton--row"></div>';
        try {
            const rows = window.OfflineStore ? await window.OfflineStore.listEstimates(20) : [];
            list.innerHTML = rows.length ? rows.map(estimateRow).join('') : '<div class="ios-saved-empty">No saved estimates yet. Run the brick calculator to save one.</div>';
        } catch (_error) {
            list.innerHTML = '<div class="ios-saved-empty">Saved estimates could not be loaded on this device.</div>';
        }
    }

    function openSavedEstimates() {
        if (setModalState('savedEstimatesModal', true)) haptic();
        renderSavedEstimates();
    }

    function closeSavedEstimates() { setModalState('savedEstimatesModal', false); }

    function deleteEstimate(id) {
        if (!window.OfflineStore) return;
        window.OfflineStore.deleteEstimate(id).then(() => {
            renderSavedEstimates();
            if (typeof window.renderSavedEstimates === 'function') window.renderSavedEstimates();
            hud('Deleted');
        });
    }

    function openActionSheet() {
        const layer = $('iosActionSheet');
        const content = $('pdContent');
        const id = Number(content?.dataset.productId);
        currentProduct = typeof PRODUCTS !== 'undefined' ? PRODUCTS.find((item) => item.id === id) : null;
        if (!layer || !currentProduct) return;
        $('iosActionProductName').textContent = currentProduct.name;
        if (setModalState('iosActionSheet', true)) haptic();
        setTimeout(() => layer.querySelector('[data-product-action="share"]')?.focus({ preventScroll: true }), 60);
    }

    function closeActionSheet() { setModalState('iosActionSheet', false); }

    function productContext() {
        const content = $('pdContent');
        const product = currentProduct || (typeof PRODUCTS !== 'undefined'
            ? PRODUCTS.find((item) => item.id === Number(content?.dataset.productId))
            : null);
        if (!product) return null;
        const qty = Number($('pdQty')?.value);
        const active = content?.querySelector('.pd-grade-option.is-active');
        const activePrice = Number(active?.dataset.gradePrice);
        const price = Number.isFinite(activePrice) && activePrice > 0 ? activePrice : Number(product.price);
        const grade = content?.dataset.grade || product.name;
        return { product, qty, price, grade };
    }

    function productSelection() {
        const context = productContext();
        if (!context || !Number.isInteger(context.qty) || context.qty < 100 ||
            !Number.isFinite(context.price) || context.price <= 0) return null;
        return context;
    }

    function saveProductEstimate() {
        const selection = productSelection();
        if (!selection) { hud('Enter a valid quantity'); return; }
        if (!window.OfflineStore) { hud('Device storage unavailable'); return; }
        if (productSaveBusy) return;
        const { product, qty, price, grade } = selection;
        productSaveBusy = true;
        window.OfflineStore.saveEstimate({
            tab: 'product',
            productId: product.id,
            label: `${product.name} · ${grade}`,
            bricks: qty,
            cost: Math.ceil(qty * price),
            inputs: { productId: product.id, qty, price, grade }
        }).then(() => {
            closeActionSheet();
            if (typeof window.renderSavedEstimates === 'function') window.renderSavedEstimates();
            renderSavedEstimates();
            island('Estimate saved');
            haptic();
        }).catch(() => hud('Could not save estimate')).finally(() => { productSaveBusy = false; });
    }

    function handleProductAction(action) {
        const context = productContext();
        if (!context) return;
        const { product, price, grade } = context;
        if (action === 'share') {
            closeActionSheet();
            const priceText = Number.isFinite(price) && price > 0 ? ` · ${grade} — ₹${price} per piece.` : '';
            shareOrCopy(product.name, `${product.name}${priceText}`, location.href.split('#')[0] + '#products');
            return;
        }
        if (action === 'call') {
            closeActionSheet();
            location.href = 'tel:+919198923230';
            return;
        }
        const selection = productSelection();
        if (!selection) { hud('Enter a valid quantity'); return; }
        const { qty } = selection;
        if (action === 'whatsapp') {
            closeActionSheet();
            whatsapp(`Namaste! I would like to enquire about ${product.name} · ${grade} at ₹${price} per piece, quantity ${qty.toLocaleString('en-IN')}.`);
        } else if (action === 'save') {
            saveProductEstimate();
        }
    }

    function closePopover(restoreFocus) {
        const popover = $('iosPopover');
        if (!popover || !popover.classList.contains('is-open')) return;
        popover.classList.remove('is-open');
        popover.style.visibility = '';
        popover.style.left = '';
        popover.style.top = '';
        try {
            if (typeof popover.hidePopover === 'function' && popover.matches(':popover-open')) popover.hidePopover();
        } catch (_e) { /* manual fallback */ }
        if (restoreFocus && popoverAnchor) popoverAnchor.focus({ preventScroll: true });
        popoverAnchor = null;
    }

    function positionPopover(anchor) {
        const popover = $('iosPopover');
        if (!popover || !anchor) return;
        const rect = anchor.getBoundingClientRect();
        const box = popover.getBoundingClientRect();
        const margin = 12;
        const gap = 9;
        const placement = rect.bottom + gap + box.height > window.innerHeight - margin && rect.top > box.height + gap ? 'top' : 'bottom';
        let left = Math.min(Math.max(margin, rect.left + rect.width / 2 - box.width / 2), window.innerWidth - box.width - margin);
        let top = placement === 'top' ? rect.top - box.height - gap : rect.bottom + gap;
        popover.style.left = Math.round(left) + 'px';
        popover.style.top = Math.round(top) + 'px';
        popover.dataset.placement = placement;
        const arrow = popover.querySelector('.ios-popover__arrow');
        if (arrow) arrow.style.left = Math.round(Math.min(Math.max(14, rect.left + rect.width / 2 - left - 6), box.width - 26)) + 'px';
    }

    function openPopover(trigger) {
        const popover = $('iosPopover');
        if (!popover) return;
        if (popoverAnchor === trigger && popover.classList.contains('is-open')) { closePopover(true); return; }
        closePopover(false);
        popoverAnchor = trigger;
        $('iosPopoverText').textContent = trigger.getAttribute('data-ios-popover') || '';
        popover.classList.add('is-open');
        try {
            if (typeof popover.showPopover === 'function' && !popover.matches(':popover-open')) popover.showPopover();
        } catch (_e) { /* CSS/JS fallback remains active */ }
        window.requestAnimationFrame(() => {
            if (popover.classList.contains('is-open')) positionPopover(trigger);
        });
    }

    function initPopoverPositioning() {
        if (popoverListeners) return;
        popoverListeners = true;
        let frame = null;
        const request = () => {
            if (frame !== null || !popoverAnchor) return;
            frame = window.requestAnimationFrame(() => {
                frame = null;
                if (popoverAnchor && document.contains(popoverAnchor)) positionPopover(popoverAnchor);
                else closePopover(false);
            });
        };
        window.addEventListener('scroll', request, { passive: true });
        window.addEventListener('resize', request, { passive: true });
    }

    const LOCATIONS = [
        { id: 'kiln', title: 'Kiln', detail: 'Firing and production · Newada' },
        { id: 'yard', title: 'Dispatch yard', detail: 'Trolley loading and collection · Newada' },
        { id: 'shop', title: 'Sales / collection desk', detail: 'On-site estimates and order help · Newada' }
    ];
    const MAP_ADDRESS = 'Newada, Jalalpur-Chavri Road, Jalalpur, Jaunpur (UP) — 222001';
    const MAP_COORDS = '25.6041031,82.7939421';

    function selectLocation(id, loadNow) {
        const location = LOCATIONS.find((item) => item.id === id) || LOCATIONS[0];
        document.querySelectorAll('.ios-location-btn').forEach((button) => {
            const active = button.dataset.location === location.id;
            button.classList.toggle('is-active', active);
            button.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
        $('contactMapTitle').textContent = location.title;
        $('contactMapAddress').textContent = MAP_ADDRESS;
        $('contactMapCoords').textContent = '25.6041° N, 82.7939° E · same verified site';
        const directions = $('contactDirectionsLink');
        if (directions) directions.href = 'https://www.google.com/maps/dir/?api=1&destination=' + MAP_COORDS;
        const frame = $('contactMapFrame');
        if (frame && !frame.getAttribute('src')) {
            if (loadNow) frame.src = frame.dataset.src;
        }
    }

    function initMap() {
        const list = $('iosLocationList');
        if (!list) return;
        list.innerHTML = LOCATIONS.map((location) => `<button type="button" class="ios-location-btn${location.id === 'kiln' ? ' is-active' : ''}" data-location="${location.id}" aria-pressed="${location.id === 'kiln'}"><strong>${location.title}</strong><span>${location.detail}</span></button>`).join('');
        selectLocation('kiln', false);
        const load = () => {
            const frame = $('contactMapFrame');
            if (frame && !frame.getAttribute('src')) frame.src = frame.dataset.src;
            const loading = $('contactMapLoading');
            if (loading) loading.classList.add('is-hidden');
        };
        if (document.readyState === 'complete') setTimeout(load, 0);
        else window.addEventListener('load', load, { once: true });
        $('contactMapFrame')?.addEventListener('load', () => $('contactMapLoading')?.classList.add('is-hidden'), { once: true });
    }

    function initTabBar() {
        if (window.__gbUnifiedScrollHandled) return;
        const nav = document.querySelector('.mobile-nav');
        if (!nav) return;
        let lastY = window.scrollY;
        let frame = null;
        function update() {
            frame = null;
            const y = Math.max(0, window.scrollY);
            const delta = y - lastY;
            if (y < 24) nav.classList.remove('is-compact');
            else if (delta > 6) nav.classList.add('is-compact');
            else if (delta < -6) nav.classList.remove('is-compact');
            lastY = y;
        }
        function request() {
            if (frame !== null) return;
            frame = window.requestAnimationFrame(update);
        }
        window.addEventListener('scroll', request, { passive: true });
        window.addEventListener('resize', () => { lastY = window.scrollY; request(); }, { passive: true });
        update();
    }

    function initReveals() {
        if (reducedMotion() || !('IntersectionObserver' in window)) return;
        document.documentElement.classList.add('ios-motion');
        const observer = new IntersectionObserver((entries, obs) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add('is-revealed');
                obs.unobserve(entry.target);
            });
        }, { threshold: .12, rootMargin: '0px 0px -6% 0px' });
        document.querySelectorAll('.ios-reveal').forEach((el) => observer.observe(el));
    }

    function initStory() {
        const steps = Array.from(document.querySelectorAll('.ios-story-step'));
        const scenes = Array.from(document.querySelectorAll('.ios-story-scene'));
        const cssTimeline = window.CSS && typeof window.CSS.supports === 'function' && window.CSS.supports('animation-timeline: view()');
        if (cssTimeline && window.matchMedia && window.matchMedia('(min-width: 900px)').matches) return;
        if (!steps.length || !scenes.length || !('IntersectionObserver' in window)) return;
        let active = '';
        function setScene(step) {
            const stage = step.dataset.stage;
            if (stage === active) return;
            active = stage;
            steps.forEach((item) => item.classList.toggle('is-active', item === step));
            scenes.forEach((scene) => scene.classList.toggle('is-active', scene.dataset.scene === stage));
        }
        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => { if (entry.isIntersecting) setScene(entry.target); });
        }, { threshold: .55, rootMargin: '-18% 0px -24% 0px' });
        steps.forEach((step) => observer.observe(step));
        setScene(steps[0]);
    }

    function initDesigner() {
        const canvas = $('wallDesignerCanvas');
        if (!canvas || !window.GBWallPreview) return;
        const status = $('designerStatus');
        const error = document.createElement('p');
        error.className = 'ios-designer-error';
        error.id = 'designerError';
        canvas.parentElement.appendChild(error);
        function read() {
            const length = Number($('designerLength')?.value);
            const height = Number($('designerHeight')?.value);
            const openings = Number($('designerOpenings')?.value || 0);
            const valid = Number.isFinite(length) && length > 0 && Number.isFinite(height) && height > 0 && Number.isFinite(openings) && openings >= 0 && openings < length * height;
            status.textContent = valid ? `${length} ft × ${height} ft · ${openings ? openings + ' sq ft openings' : 'no openings'}` : 'Enter valid wall dimensions';
            error.textContent = valid ? '' : 'Length and height must be positive; openings cannot exceed the wall area.';
            return valid ? { length, height, openings, thickness: 9 } : { length: 0, height: 0, openings: 0 };
        }
        const control = window.GBWallPreview.controller(canvas, read, 160);
        ['designerLength', 'designerHeight', 'designerOpenings'].forEach((id) => {
            $(id)?.addEventListener('input', control.schedule, { passive: true });
        });
        window.addEventListener('resize', control.resize, { passive: true });
    }

    function initSwipe() {
        let drag = null;
        let suppressClick = false;
        document.addEventListener('pointerdown', (event) => {
            const content = event.target.closest?.('.ios-swipe-content');
            if (!content) return;
            const control = event.target.closest('button, input, select, textarea, a');
            if (control && !control.classList.contains('ios-swipe-main')) return;
            const row = content.closest('.ios-swipe-row');
            drag = { row, content, id: event.pointerId, x: event.clientX, y: event.clientY, dx: 0, horizontal: false };
            row.classList.add('is-dragging');
            try { content.setPointerCapture(event.pointerId); } catch (_e) { /* optional */ }
        });
        document.addEventListener('pointermove', (event) => {
            if (!drag || event.pointerId !== drag.id) return;
            drag.dx = event.clientX - drag.x;
            const dy = event.clientY - drag.y;
            if (!drag.horizontal && Math.abs(drag.dx) > 8 && Math.abs(drag.dx) > Math.abs(dy)) drag.horizontal = true;
            if (!drag.horizontal) return;
            if (event.cancelable) event.preventDefault();
            const offset = Math.min(0, Math.max(-148, drag.dx));
            drag.content.style.transform = `translate3d(${offset}px,0,0)`;
        }, { passive: false });
        function finish(event) {
            if (!drag || event.pointerId !== drag.id) return;
            const { row, content, dx, horizontal } = drag;
            row.classList.remove('is-dragging');
            if (horizontal) {
                suppressClick = true;
                setSwipeState(row, dx < -64);
                setTimeout(() => { suppressClick = false; }, 80);
            } else {
                setSwipeState(row, false);
            }
            content.style.transform = '';
            drag = null;
        }
        document.addEventListener('pointerup', finish);
        document.addEventListener('pointercancel', finish);

        document.addEventListener('click', async (event) => {
            if (suppressClick) { event.preventDefault(); return; }
            const toggle = event.target.closest?.('[data-swipe-toggle]');
            if (toggle) {
                const row = toggle.closest('.ios-swipe-row');
                const open = !row.classList.contains('actions-open');
                document.querySelectorAll('.ios-swipe-row.actions-open').forEach((other) => { if (other !== row) setSwipeState(other, false); });
                setSwipeState(row, open);
                return;
            }
            const action = event.target.closest?.('[data-row-action]');
            if (action) {
                const { kind, id } = action.dataset;
                if (kind === 'order') {
                    if (action.dataset.rowAction === 'delete') deleteOrder(id);
                    else {
                        const order = enquiries.find((item) => String(item.id) === id);
                        if (order) whatsapp(`Gurukripa enquiry: ${order.name}, ${order.site}, ${order.qty} bricks, ${STATUS_LABELS[order.status] || order.status}.`);
                    }
                } else if (kind === 'estimate') {
                    if (action.dataset.rowAction === 'delete') deleteEstimate(id);
                    else {
                        const rows = window.OfflineStore ? await window.OfflineStore.listEstimates(20) : [];
                        const row = rows.find((item) => String(item.id) === id);
                        if (row) shareOrCopy(row.label || 'Gurukripa estimate', `${row.label || 'Estimate'}: ${row.bricks || 0} bricks · ₹${row.cost || 0}`);
                    }
                }
                return;
            }
            const reuse = event.target.closest?.('[data-reuse-estimate]');
            if (reuse && typeof reuseEstimate === 'function') {
                closeSavedEstimates();
                reuseEstimate(Number(reuse.dataset.reuseEstimate));
            }
        });
    }

    function initDelegation() {
        document.addEventListener('click', (event) => {
            const popTrigger = event.target.closest?.('[data-ios-popover]');
            if (popTrigger) { event.preventDefault(); openPopover(popTrigger); return; }
            if (!$('iosPopover')?.contains(event.target) && !popTrigger) closePopover(false);

            const sheetClose = event.target.closest?.('[data-ios-close-sheet]');
            if (sheetClose) closeActionSheet();
            const productAction = event.target.closest?.('[data-product-action]');
            if (productAction) handleProductAction(productAction.dataset.productAction);
            if (event.target.closest?.('[data-open-product-actions]')) openActionSheet();
            const location = event.target.closest?.('[data-location]');
            if (location) selectLocation(location.dataset.location, true);
            const stage = event.target.closest?.('[data-order-stage]');
            if (stage) {
                selectedBoardStatus = stage.dataset.orderStage;
                document.querySelectorAll('[data-order-stage]').forEach((button) => button.classList.toggle('is-active', button === stage));
                document.querySelector(`[data-kanban-status="${selectedBoardStatus}"]`)?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', inline: 'start', block: 'nearest' });
            }
        });
        document.addEventListener('change', (event) => {
            const select = event.target.closest?.('[data-move-order]');
            if (select) moveOrder(select.dataset.moveOrder, select.value);
        });
        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape') closePopover(true);
        });
    }

    function initClosedStates() {
        ['iosActionSheet', 'orderModal', 'savedEstimatesModal'].forEach((id) => {
            const el = $(id);
            if (el && !el.classList.contains('open')) el.setAttribute('inert', '');
        });
        $('iosLiveToggle')?.addEventListener('click', () => {
            const live = $('iosLiveActivity');
            const details = $('iosLiveDetails');
            const open = live.classList.toggle('is-expanded');
            details.hidden = !open;
            $('iosLiveToggle').setAttribute('aria-expanded', open ? 'true' : 'false');
        });
        document.addEventListener('click', (event) => {
            if (event.target.closest?.('[data-open-order]')) openOrder(event.target.closest('[data-open-order]').dataset.openOrder);
        });
    }

    const api = {
        island, hud, haptic,
        openOrder, closeOrder,
        submitEnquiry, sendEnquiryWhatsApp, moveOrder,
        openSavedEstimates, closeSavedEstimates,
        openProductActions: openActionSheet,
        closeActionSheet,
        renderSavedEstimates,
        shareOrCopy
    };
    window.GBiOS = api;

    function safe(name, fn) {
        try { fn(); } catch (error) { console.warn('[GBiOS] ' + name + ' unavailable:', error); }
    }

    function init() {
        safe('enquiry storage', loadEnquiries);
        safe('tab bar', initTabBar);
        safe('reveals', initReveals);
        safe('story', initStory);
        safe('map', initMap);
        safe('canvas designer', initDesigner);
        safe('swipe rows', initSwipe);
        safe('delegation', () => { initPopoverPositioning(); initDelegation(); });
        safe('saved estimates', renderSavedEstimates);
        safe('closed states', initClosedStates);
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
    else init();
})();
