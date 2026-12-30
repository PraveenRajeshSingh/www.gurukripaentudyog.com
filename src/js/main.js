// ══════════════════════════════════════════
// MAIN BOOTSTRAP & APPLICATION INITIALIZATION
// ══════════════════════════════════════════

// ── Global error resilience ──────────────────────────────
// One unexpected error should never leave a customer staring at a broken,
// frozen page. We log the technical detail for developers and show a calm,
// friendly message to the user (rate-limited so it can never spam).
(function initGlobalErrorHandling() {
    let lastNotice = 0;
    const notify = () => {
        const now = Date.now();
        if (now - lastNotice < 8000) return; // max one notice per 8s
        lastNotice = now;
        try {
            if (typeof showToast === 'function') {
                showToast('Something didn\u2019t load as expected. Please pull down to refresh \u2014 your cart &amp; details are safe.', 'error');
            }
        } catch (_) { /* never let the error handler itself throw */ }
    };
    window.addEventListener('error', (e) => {
        console.error('[GBI]', e.error || e.message || e);
        if (e.error) notify(); // ignore benign resource load failures
    });
    window.addEventListener('unhandledrejection', (e) => {
        console.error('[GBI] Unhandled promise rejection:', e.reason);
        notify();
    });
})();

// Run an init step in isolation so a single failing module cannot abort the
// rest of the page bootstrap (this is what causes "half-loaded" / laggy pages).
function safeRun(label, fn) {
    try {
        if (typeof fn === 'function') fn();
    } catch (err) {
        console.error(`[GBI] init "${label}" failed:`, err);
    }
}

// Main Bootstrap & Initialization
document.addEventListener('DOMContentLoaded', () => {
    try { if (typeof initNavMoreMenu === 'function') initNavMoreMenu(); } catch (_) {}
    try { if (typeof initImageFallbacks === 'function') initImageFallbacks(); } catch (_) {}
    const steps = {
        'setLang': () => setLang((typeof getPreferredLang==='function'?getPreferredLang():((localStorage.getItem('gb_lang')==='hi'||localStorage.getItem('gb_lang')==='en')?localStorage.getItem('gb_lang'):'en')), { silent: true, render: false }),
        'renderProducts': () => renderProducts(),
        'renderHomePicks': () => { if (typeof renderHomePicks === 'function') renderHomePicks('popular'); },
        'updateCartUI': () => updateCartUI(),
        'updateWishlistBadges': () => { if (typeof updateWishlistBadges === 'function') updateWishlistBadges(); },
        'updateAuthUI': () => updateAuthUI(),
        'initScrollProgress': () => initScrollProgress(),
        'initCounters': () => initCounters(),
        'initNavHighlight': () => initNavHighlight(),
        'initScrollReveal': () => initScrollReveal(),
        'initFactoryGallery': () => initFactoryGallery(),
        'initContactSection': () => initContactSection(),
        'initCalcStudioUI': () => initCalcStudioUI(),
        'initTouchSwipe': () => initTouchSwipe(),
        'prefillUserInCheckout': () => prefillUserInCheckout(),
        'initGoogleSignIn': () => initGoogleSignIn(),
        'initAlerts': () => { if (window.PushNotifications) PushNotifications.init(); },
        'checkOrderStatus': () => { if (window.PushNotifications) PushNotifications.checkOrderStatusChanges(); },
        'renderOfflineOutbox': () => { if (window.WhatsAppOrder) WhatsAppOrder.renderQueuedNotice(); },
        'Platform.init': () => { if (window.Platform && typeof window.Platform.init === 'function') window.Platform.init(); }
    };
    Object.keys(steps).forEach((k) => safeRun(k, steps[k]));
});

// FAQ Accordion
function toggleFaq(btn) {
    const item = btn.closest('.faq-item');
    if (!item) return;
    const isOpen = item.classList.contains('open');
    document.querySelectorAll('.faq-item').forEach(i => {
        i.classList.remove('open');
        const q = i.querySelector('.faq-q');
        if (q) q.setAttribute('aria-expanded', 'false');
    });
    if (!isOpen) {
        item.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
    }
}

// Contact Form Handler
// The static storefront has no message server, so this form must NOT pretend a
// send happened. It validates the enquiry, then hands the details to the kiln's
// real, always-working channel (WhatsApp) and tells the user the truth. Mirrors
// the honest handoff used by the estimator, cart and pincode checker.
function setContactFieldError(fieldId, errorId, message) {
    const field = document.getElementById(fieldId);
    const error = document.getElementById(errorId);
    if (field) {
        field.classList.toggle('is-invalid', !!message);
        field.setAttribute('aria-invalid', message ? 'true' : 'false');
    }
    if (error) error.textContent = message || '';
}

function clearContactErrors() {
    setContactFieldError('cName', 'cNameErr', '');
    setContactFieldError('cEmail', 'cEmailErr', '');
    setContactFieldError('cPhone', 'cPhoneErr', '');
    setContactFieldError('cSubject', 'cSubjectErr', '');
    setContactFieldError('cMessage', 'cMessageErr', '');
}

function handleContactSubmit(e) {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    const form = (e && e.target) || document.getElementById('contactForm');
    const btn = document.getElementById('contactSubmitBtn');
    if (!form || !btn) return;

    const val = (id) => {
        const el = document.getElementById(id);
        return el && typeof el.value === 'string' ? el.value.trim() : '';
    };
    const name = val('cName');
    const email = val('cEmail');
    const phone = val('cPhone');
    const subjectEl = document.getElementById('cSubject');
    const subject = (subjectEl && subjectEl.selectedOptions && subjectEl.selectedOptions[0]
        ? subjectEl.selectedOptions[0].text : val('cSubject')) || 'General Inquiry';
    const message = val('cMessage');

    clearContactErrors();

    // Validation mirrors the visible required fields (see enquiry form rules).
    const problems = [];
    let firstInvalid = null;
    const fail = (fieldId, errorId, text, problem) => {
        setContactFieldError(fieldId, errorId, text);
        problems.push(problem);
        if (!firstInvalid) firstInvalid = document.getElementById(fieldId);
    };

    if (name.length < 2) fail('cName', 'cNameErr', t('contact.errName'), 'your full name');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) fail('cEmail', 'cEmailErr', t('contact.errEmail'), 'a valid email address');
    if (!/^[6-9]\d{9}$/.test(phone.replace(/\D/g, '').slice(-10))) fail('cPhone', 'cPhoneErr', t('contact.errPhone'), 'a valid 10-digit mobile number');
    if (!subjectEl || !subjectEl.value) fail('cSubject', 'cSubjectErr', t('contact.errSubject'), 'a subject');
    if (message.length < 5) fail('cMessage', 'cMessageErr', t('contact.errMessage'), 'a short message');

    if (problems.length) {
        showToast(t('contact.provideFields', { fields: problems.join(', ') }), 'error');
        if (firstInvalid && typeof firstInvalid.focus === 'function') firstInvalid.focus({ preventScroll: false });
        return;
    }

    const text = encodeURIComponent(
        'Website enquiry\n' +
        'Name: ' + name + '\n' +
        'Phone: ' + phone + '\n' +
        'Email: ' + email + '\n' +
        'Subject: ' + subject + '\n' +
        'Message: ' + message
    );

    const originalLabel = btn.textContent;
    btn.disabled = true;
    btn.textContent = t('contact.opening');
    try {
        window.open('https://wa.me/919198923230?text=' + text, '_blank', 'noopener');
        showToast(t('contact.handedOff'), 'success');
        form.reset();
        clearContactErrors();
    } catch (err) {
        // Pop-up blocked or WebView cannot open externally: be honest, offer mailto.
        showToast(t('contact.handoffFailed'), 'error');
    } finally {
        btn.disabled = false;
        btn.textContent = originalLabel || t('contact.sendBtn');
    }
}

// Newsletter: there is no mailing backend on the static site, so instead of a
// fake "subscribed" toast we open the visitor's mail app addressed to the yard
// office. Honest, and the request genuinely reaches the business.
function handleNewsletter(e) {
    e.preventDefault();
    const input = e.target.querySelector('input');
    if (!input) return;
    const email = input.value.trim();
    if (!email || !/\S+@\S+\.\S+/.test(email)) { showToast(t('toast.invalidEmail'), 'error'); return; }
    window.location.href = 'mailto:info@gurukripaentudyog.com?subject=' +
        encodeURIComponent('Newsletter signup request') +
        '&body=' + encodeURIComponent('Please add ' + email + ' to your offers & new-rate alerts.');
    showToast(t('toast.newsletterHandoff'), 'info');
}

// Bulk RFQ Modal Handlers
function openBulkQuoteModal(prefill) {
    const modal = document.getElementById('bulkQuoteModal');
    if (!modal) return;
    if (prefill && typeof prefill === 'object') {
        const setVal = (id, value) => {
            const el = document.getElementById(id);
            if (!el || value === undefined || value === null || value === '') return;
            el.value = String(value);
        };
        setVal('rfqProduct', prefill.product);
        setVal('rfqQty', prefill.qty);
        setVal('rfqSite', prefill.site);
        setVal('rfqName', prefill.name);
        setVal('rfqPhone', prefill.phone);
        setVal('rfqCompany', prefill.company);
        setVal('rfqGstin', prefill.gstin);
        if (prefill.roadAccess) setVal('rfqRoad', prefill.roadAccess);
        if (prefill.unloadingReq) setVal('rfqUnload', prefill.unloadingReq);
        const note = document.getElementById('rfqContextNote');
        if (note) {
            if (prefill.context) { note.hidden = false; note.textContent = String(prefill.context); }
            else { note.hidden = true; note.textContent = ''; }
        }
    }
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    overlayLock();
    rfqStepSet(1);
    const first = modal.querySelector('[data-rfq-step="1"] input, [data-rfq-step="1"] select, [data-rfq-step="1"] textarea, [data-rfq-step="1"] button');
    if (first && typeof first.focus === 'function') first.focus({ preventScroll: true });
}

function openBulkQuoteForCurrentProduct() {
    const p = typeof selectedPdProduct === 'function' ? selectedPdProduct() : null;
    const qty = typeof readPdQty === 'function' ? readPdQty() : '';
    const grade = (typeof productGrade === 'function' && p) ? productGrade(p) : (p && p.name) || '';
    const profile = (typeof getSafeStorage === 'function') ? getSafeStorage('gb_user', null) : null;
    const prefill = {
        product: p ? p.category : '',
        qty: qty || (p && p.minOrder) || 4000,
        name: profile && profile.name || '',
        phone: profile && profile.phone || '',
        context: p ? ('Selected product: ' + (typeof productName === 'function' ? productName(p) : p.name) + (grade ? ' (' + grade + ')' : '') + '. Final rate/availability is confirmed by the yard on call/WhatsApp.') : ''
    };
    if (typeof closeProductModal === 'function') closeProductModal();
    openBulkQuoteModal(prefill);
}

function rfqStepSet(step) {
    const modal = document.getElementById('bulkQuoteModal');
    if (!modal) return;
    const n = Math.max(1, Math.min(4, Number(step) || 1));
    modal.querySelectorAll('[data-rfq-step]').forEach(p => p.classList.toggle('is-active', Number(p.dataset.rfqStep) === n));
    modal.querySelectorAll('[data-rfq-step-indicator]').forEach(i => {
        const s = Number(i.dataset.rfqStepIndicator);
        i.classList.toggle('is-active', s === n);
        i.classList.toggle('is-done', s < n);
    });
    if (n === 4 && typeof rfqRenderReview === 'function') rfqRenderReview();
    const active = modal.querySelector('[data-rfq-step="' + n + '"]');
    const focus = active && active.querySelector('input,select,textarea,button');
    if (focus && typeof focus.focus === 'function') focus.focus({ preventScroll: true });
}
function rfqStepPrev(step){ rfqStepSet(Math.max(1, (Number(step)||1)-1)); }
function rfqStepValidate(step) {
    const modal = document.getElementById('bulkQuoteModal');
    const panel = modal && modal.querySelector('[data-rfq-step="' + step + '"]');
    if (!panel) return true;
    const fields = Array.from(panel.querySelectorAll('input,select,textarea'));
    for (const el of fields) {
        const val = (el.value || '').trim();
        const id = el.id || '';
        let msg = '';
        if (['rfqProduct','rfqQty','rfqSite','rfqName','rfqPhone'].includes(id) && !val) msg = (typeof t==='function' ? t('rfq.required') : 'This field is required.');
        if (!msg && id === 'rfqPhone' && !/^\d{10}$/.test(val)) msg = (typeof t==='function' ? t('rfq.invalidPhone') : 'Enter a valid 10-digit phone number.');
        if (!msg && id === 'rfqQty' && (!(Number(val) > 0))) msg = (typeof t==='function' ? t('rfq.invalidQty') : 'Enter a valid quantity.');
        if (msg) { el.setCustomValidity(msg); if (typeof el.reportValidity === 'function') el.reportValidity(); else el.focus(); el.setCustomValidity(''); return false; }
        if (typeof el.setCustomValidity === 'function') el.setCustomValidity('');
    }
    return true;
}
function rfqStepNext(step){ if (!rfqStepValidate(step)) return; rfqStepSet((Number(step)||1)+1); }
function rfqRenderReview() {
    const box = document.getElementById('rfqReviewBox');
    if (!box) return;
    const d = collectBulkQuote();
    const tr = (k, fb) => (typeof t==='function' ? t(k) : fb);
    const product = (document.getElementById('rfqProduct')?.selectedOptions?.[0]?.textContent || d.product || '').trim();
    const road = d.roadAccess === 'narrow' ? tr('rfq.road.narrow','Narrow road') : tr('rfq.road.wide','Wide road');
    const unload = d.unloadingReq === 'self' ? tr('rfq.unload.self','Self-unloading') : tr('rfq.unload.labour','Bhatta unloading labour');
    const rows = [
        [tr('rfq.review.requirement','Requirement'), (d.qty ? formatNum(Number(d.qty)||0) + ' pcs' : '') + (product ? ' / ' + product : '')],
        [tr('rfq.review.site','Site'), d.site || '-'],
        [tr('rfq.review.roadUnload','Road / Unloading'), road + ' / ' + unload],
        [tr('rfq.review.contact','Contact'), [d.name, d.phone].filter(Boolean).join(' / ') || '-'],
        [tr('rfq.review.companyGstin','Company / GSTIN'), [d.company, d.gstin ? String(d.gstin).toUpperCase() : ''].filter(Boolean).join(' / ') || tr('rfq.review.notProvided','Not provided')]
    ];
    box.innerHTML = rows.map(([k,v]) => '<div class="rfq-review-item"><span>'+sanitizeHTML(k)+'</span><strong>'+sanitizeHTML(v||'-')+'</strong></div>').join('');
}

function closeBulkQuoteModal() {
    const modal = document.getElementById('bulkQuoteModal');
    if (modal) {
        modal.classList.remove('open');
        modal.setAttribute('aria-hidden', 'true');
        overlayUnlock();
        const note = document.getElementById('rfqContextNote');
        if (note) { note.hidden = true; note.textContent = ''; }
        rfqStepSet(1);
        const notice = document.getElementById('rfqResultNotice');
        if (notice) notice.style.display = 'none';
    }
}

const RFQ_DRAFT_KEY = 'gb_rfq_draft_v1';
function rfqDraftSave(silent) {
    try {
        const payload = collectBulkQuote();
        payload.savedAt = new Date().toISOString();
        localStorage.setItem(RFQ_DRAFT_KEY, JSON.stringify(payload));
        if (!silent) showToast(t('rfq.draftSaved'), 'success');
    } catch (_) { if (!silent) showToast(t('rfq.draftSaveFail'), 'warning'); }
}
function rfqDraftLoad() {
    try {
        const raw = localStorage.getItem(RFQ_DRAFT_KEY);
        const d = raw ? JSON.parse(raw) : null;
        if (!d || typeof d !== 'object') return false;
        const setVal = (id, value) => { const el = document.getElementById(id); if (el && value !== undefined && value !== null && value !== '') el.value = String(value); };
        setVal('rfqProduct', d.product); setVal('rfqQty', d.qty); setVal('rfqSite', d.site);
        setVal('rfqName', d.name); setVal('rfqPhone', d.phone); setVal('rfqCompany', d.company); setVal('rfqGstin', d.gstin);
        setVal('rfqRoad', d.roadAccess); setVal('rfqUnload', d.unloadingReq);
        return true;
    } catch (_) { return false; }
}
function rfqDraftClear(silent) {
    try { localStorage.removeItem(RFQ_DRAFT_KEY); } catch (_) {}
    if (!silent) showToast(t('rfq.draftCleared'), 'info');
}
function rfqLocalRef() {
    const d = new Date();
    const ymd = d.getFullYear() + String(d.getMonth()+1).padStart(2,'0') + String(d.getDate()).padStart(2,'0');
    const rnd = Math.random().toString(36).slice(2,6).toUpperCase();
    return 'GBI-RFQ-' + ymd + '-' + rnd;
}

function collectBulkQuote() {
    const val = (id) => {
        const el = document.getElementById(id);
        return el && typeof el.value === 'string' ? el.value.trim() : '';
    };
    return {
        name: val('rfqName'),
        phone: val('rfqPhone'),
        company: val('rfqCompany'),
        gstin: val('rfqGstin'),
        product: val('rfqProduct'),
        qty: val('rfqQty'),
        site: val('rfqSite'),
        roadAccess: val('rfqRoad') || 'wide',
        unloadingReq: val('rfqUnload') || 'driver'
    };
}
function handleBulkQuoteSubmit(e) {
    e.preventDefault();
    const payload = collectBulkQuote();
    const missing = [];
    if (!payload.name || payload.name.length < 2) missing.push('name (min 2 chars)');
    const _rqPhone=(payload.phone||'').replace(/\D/g,'').slice(-10); if(!/^[6-9]\d{9}$/.test(_rqPhone)) missing.push('valid 10-digit mobile'); payload.phone=_rqPhone;
    if (!payload.qty || !(Number(payload.qty) > 0)) missing.push('quantity');
    if (!payload.site || payload.site.length < 5) missing.push('site address (min 5 chars)');
    if (missing.length) {
        showToast(t('rfq.completeFields', { fields: missing.join(', ') }), 'warning');
        if (!payload.qty) rfqStepSet(1);
        else if (!payload.site) rfqStepSet(2);
        else rfqStepSet(3);
        return;
    }
    const btn = document.getElementById('rfqSubmitBtn');
    const notice = document.getElementById('rfqResultNotice');
    if (btn) btn.disabled = true;

    let quote = null;
    try {
        if (window.GurukripaServices && window.GurukripaServices.QuotationService) {
            quote = window.GurukripaServices.QuotationService.submitRFQ(payload);
        }
    } catch (err) {
        console.error('[GBI] RFQ submit failed:', err); // falls back to manual notice below
    }

    setTimeout(() => {
        const ref = (quote && (quote.id || quote.ref)) || rfqLocalRef();
        if (notice) {
            notice.style.display = 'block';
            notice.innerHTML = 'RFQ reference: <strong>' + sanitizeHTML(String(ref)) + '</strong>. Our team will confirm rate/availability by call/WhatsApp. (Local reference on this device; server tracking needs backend API.)';
        }
        if (btn) {
            btn.disabled = false;
            btn.textContent = 'RFQ Submitted';
        }
        showToast('RFQ request captured. Reference: ' + ref, 'success');
        try { localStorage.removeItem(RFQ_DRAFT_KEY); } catch (_) {}
        setTimeout(() => {
            closeBulkQuoteModal();
            e.target.reset();
            if (notice) notice.style.display = 'none';
            if (btn) btn.textContent = 'Submit Bulk RFQ Quotation Request';
        }, 2600);
    }, 500);
}
// One-tap WhatsApp route for the same form: the enquiry is logged locally first
// (identical record to the Submit button), then handed to the yard's WhatsApp so
// a builder on a feature phone can enquire without waiting for a call back.
function sendBulkQuoteViaWhatsApp() {
    const payload = collectBulkQuote();
    const labels = { name: 'your name', phone: 'phone number', qty: 'brick count', site: 'site address' };
    const missing = ['name', 'phone', 'qty', 'site'].filter((key) => !payload[key]);
    if (missing.length) {
        showToast('The yard needs ' + missing.map((key) => labels[key]).join(', ') + ' before it can quote a rate.', 'warning');
        return;
    }
    if (!window.WhatsAppOrder) {
        showToast(typeof t==='function'?t('rfq.whatsappUnavailable'):'WhatsApp handoff unavailable - use Submit Bulk RFQ.', 'warning');
        return;
    }

    let quote = null;
    try {
        if (window.GurukripaServices && GurukripaServices.QuotationService) {
            quote = GurukripaServices.QuotationService.submitRFQ(payload);
        }
    } catch (err) {
        console.error('[GBI] RFQ log failed before WhatsApp handoff:', err);
    }

    const sel = document.getElementById('rfqProduct');
    const grade = (sel && sel.selectedOptions && sel.selectedOptions[0])
        ? sel.selectedOptions[0].text : payload.product;
    const gstin = payload.gstin.toUpperCase();
    const gstOk = gstin && (!window.BuyerProfile || BuyerProfile.validGstin(gstin).ok);

    const lines = ['*BULK RFQ — Gurukripa Bricks Industry*'];
    if (quote && quote.id) lines.push(`Enquiry ref: *${quote.id}*`);
    lines.push(`Name: ${payload.name}`);
    if (payload.company) lines.push(`Firm / Project: ${payload.company}`);
    lines.push(`Phone: ${payload.phone}`);
    lines.push(`Grade: ${grade}`);
    lines.push(`Quantity: ${formatNum(Number(payload.qty) || 0)} pcs`);
    lines.push(`Site: ${payload.site}`);
    lines.push(`Road access: ${payload.roadAccess === 'narrow' ? 'Narrow village road (mini trolley)' : 'Wide road (standard trolley)'}`);
    lines.push(`Unloading: ${payload.unloadingReq === 'self' ? 'Self-unloading at site' : 'Bhatta unloading labour required'}`);
    if (gstOk) lines.push(`GSTIN: ${gstin} — please bill in our firm name.`);
    else if (gstin) lines.push(`GSTIN on file (${gstin}) is not 15 characters — kindly check before invoicing.`);
    lines.push('');
    lines.push('Please share the latest rate and the next dispatch slot from the Jalalpur yard.');

    WhatsAppOrder.openLink(WhatsAppOrder.buildLink(lines.join('\n')));
    showToast('Enquiry opened in WhatsApp. Reference: ' + ref, 'success');
}

// Privacy-friendly local-only MVP metrics counter (no network calls)
function trackLocalEvent(eventName) {
    try {
        const raw = localStorage.getItem('gb_mvp_metrics');
        const data = raw ? JSON.parse(raw) : {};
        data[eventName] = (Number(data[eventName]) || 0) + 1;
        data.lastUpdated = new Date().toISOString();
        localStorage.setItem('gb_mvp_metrics', JSON.stringify(data));
    } catch (_) { /* ignore */ }
}

// Nav Search Live Filter is now handled by SearchEngine (src/js/search-engine.js)
// with synonyms, Devanagari normalization, typo tolerance, and ARIA combobox.
document.addEventListener('DOMContentLoaded', () => {
    trackLocalEvent('page_view');
    const quoteForm = document.getElementById('bulkQuoteForm');
    if (quoteForm) {
        quoteForm.addEventListener('submit', () => trackLocalEvent('quote_request_submit'));
    }
});











// Search overlay & global shortcuts are owned by ui.js (single source of truth).
// Safe aliases for legacy/markup handler names (no-op fallbacks)
window.openGlobalSearch = window.openGlobalSearch || window.openSearchOverlay;
window.closeGlobalSearch = window.closeGlobalSearch || window.closeSearchOverlay;
window.goHome = window.goHome || function(){ try{ if(typeof scrollToSection==='function') scrollToSection('home'); else window.scrollTo({top:0,behavior:'smooth'}); }catch(_){ window.location.hash='#home'; } };
window.openOrderVia = window.openOrderVia || function(method){ try{ if(method==='cart'){ if(typeof openCart==='function') openCart(); return; } if(method==='whatsapp'){ window.open('https://wa.me/919198923230','_blank','noopener'); return; } if(typeof openBulkQuoteModal==='function') openBulkQuoteModal(); }catch(_){} };
window.openCalculatorModal = window.openCalculatorModal || function(){ try{ if(typeof scrollToSection==='function') scrollToSection('calculator'); }catch(_){ location.hash='#calculator'; } };
window.closeCalculatorModal = window.closeCalculatorModal || function(){};

window.toggleCart = window.toggleCart || function(){ try{ const drawer=document.getElementById('cartDrawer'); if(drawer && drawer.classList.contains('open')){ if(typeof closeCart==='function') closeCart(); } else if(typeof openCart==='function') openCart(); }catch(_){} };

window.openBulkQuoteModal = window.openBulkQuoteModal || openBulkQuoteModal;
window.closeBulkQuoteModal = window.closeBulkQuoteModal || closeBulkQuoteModal;


function ensureMobileBottomNav(){
  try {
    var nav = document.getElementById('mobileBottomNav') || document.querySelector('.mobile-nav[data-mobile-nav]');
    if (!nav) return;
    // Root-cause guard: if nav was nested inside a hidden modal/overlay, move it to body.
    if (nav.parentElement !== document.body) document.body.appendChild(nav);
    nav.style.display = '';
    nav.removeAttribute('hidden');
    if (typeof updateCartUI === 'function') updateCartUI();
  } catch (e) { console.warn('[GBI] ensureMobileBottomNav failed', e); }
}
window.ensureMobileBottomNav = ensureMobileBottomNav;
window.dismissEnquiryDock = window.dismissEnquiryDock || function(){ try{ if(typeof dismissEnquiryDock==='function') dismissEnquiryDock(); }catch(_){} };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ensureMobileBottomNav, { once: true }); else ensureMobileBottomNav();


function registerSafeSW() {
    if (!('serviceWorker' in navigator)) return;
    window.addEventListener('load', async () => {
        try {
            const reg = await navigator.serviceWorker.register('./sw.js', { scope: './' });
            // Remove any previously injected update banner if present.
            document.getElementById('swUpdateBanner')?.remove();
            if (reg.waiting) {
                try { reg.waiting.postMessage({ type: 'SKIP_WAITING' }); } catch (_) {}
            }
            reg.addEventListener('updatefound', () => {
                const nw = reg.installing;
                if (!nw) return;
                nw.addEventListener('statechange', () => {
                    if (nw.state === 'installed' && navigator.serviceWorker.controller) {
                        try { nw.postMessage({ type: 'SKIP_WAITING' }); } catch (_) {}
                    }
                });
            });
        } catch (e) { console.warn('[SW] registration failed', e); }
    });
}
if(!window.__gbSwSafe){window.__gbSwSafe=true; registerSafeSW();}

// unified toast (single, above bottom bar)
window.showToast = function(message, type, opts){
  try{
    type = type || 'info';
    opts = opts || {};
    var existing = document.getElementById('gbToast');
    var toast = existing || document.createElement('div');
    toast.id='gbToast';
    toast.className='gb-toast gb-toast--'+type;
    toast.setAttribute('role', type==='error' ? 'alert' : 'status');
    toast.setAttribute('aria-live', type==='error' ? 'assertive' : 'polite');
    toast.setAttribute('aria-atomic','true');
    var title = opts.title || (type==='success' ? (typeof t==='function'?t('toast.addedTitle','Added to cart'):'Added to cart') : type==='error' ? (typeof t==='function'?t('toast.error','Error'):'Error') : (typeof t==='function'?t('toast.notice','Notice'):'Notice'));
    var img = opts.image ? '<img class="gb-toast__img" src="'+String(opts.image).replace(/"/g,'&quot;')+'" alt="" loading="lazy" decoding="async" width="40" height="40">' : '<span class="gb-toast__icon" aria-hidden="true">✓</span>';
    var action = opts.actionLabel ? '<button type="button" class="gb-toast__action" id="gbToastAction">'+String(opts.actionLabel)+'</button>' : '';
    toast.innerHTML = img + '<div class="gb-toast__body"><div class="gb-toast__title">'+String(title)+'</div><div class="gb-toast__msg">'+String(message||'')+'</div></div>' + action + '<button type="button" class="gb-toast__close" id="gbToastClose" aria-label="Close">×</button>';
    toast.dataset.type = type;
    if(!existing) document.body.appendChild(toast);
    toast.classList.add('is-visible');
    var close=function(){ toast.classList.remove('is-visible'); };
    var c=toast.querySelector('#gbToastClose'); if(c) c.onclick = close;
    var a=toast.querySelector('#gbToastAction'); if(a && opts.onAction) a.onclick = function(){ try{opts.onAction();}catch(e){} close(); };
    clearTimeout(window.__gbToastT);
    var ms = (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) ? 2000 : (opts.duration||3000);
    window.__gbToastT = setTimeout(close, ms);
  }catch(e){ console.warn('toast failed',e); }
};



function init3DEnhancements() {
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const scene = document.getElementById('hero3dScene');
  const wrap = document.getElementById('hero3dWrap');
  const leftBtn = document.getElementById('hero3dRotateLeft');
  const rightBtn = document.getElementById('hero3dRotateRight');
  if (scene) {
    let angle = -28;
    let auto = !reduce;
    const apply = () => { scene.style.transform = `rotateX(-18deg) rotateY(${angle}deg)`; };
    const setAuto = (on) => {
      auto = !!on && !reduce;
      scene.classList.toggle('is-auto', auto);
      scene.style.animationPlayState = auto ? 'running' : 'paused';
      if (!auto) apply();
    };
    setAuto(!reduce);
    if (!reduce && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach(e => { scene.style.animationPlayState = (auto && e.isIntersecting) ? 'running' : 'paused'; });
      }, { threshold: 0.05 });
      io.observe(scene);
    }
    const rotate = (dir) => { angle += dir * 28; setAuto(false); };
    leftBtn?.addEventListener('click', (e) => { e.preventDefault(); rotate(-1); });
    rightBtn?.addEventListener('click', (e) => { e.preventDefault(); rotate(1); });
    if (!reduce && finePointer && wrap) {
      wrap.style.pointerEvents = 'auto';
      wrap.addEventListener('mousemove', (e) => {
        if (auto) return;
        const r = wrap.getBoundingClientRect();
        const x = (e.clientX - r.left) / Math.max(r.width, 1);
        const y = (e.clientY - r.top) / Math.max(r.height, 1);
        scene.style.transform = `rotateX(${(-14 - (y - 0.5) * 10).toFixed(2)}deg) rotateY(${(angle + (x - 0.5) * 18).toFixed(2)}deg)`;
      });
      wrap.addEventListener('mouseleave', () => { if (!auto) apply(); });
    }
  }
  if (!reduce && finePointer) {
    const bindTilt = (card) => {
      if (!card || card.__tiltBound) return;
      card.__tiltBound = true;
      card.addEventListener('mousemove', (e) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width;
        const y = (e.clientY - r.top) / r.height;
        card.style.setProperty('--gb-tilt-y', ((x - 0.5) * 6).toFixed(2) + 'deg');
        card.style.setProperty('--gb-tilt-x', ((0.5 - y) * 6).toFixed(2) + 'deg');
      });
      card.addEventListener('mouseleave', () => {
        card.style.setProperty('--gb-tilt-y', '0deg');
        card.style.setProperty('--gb-tilt-x', '0deg');
      });
    };
    document.querySelectorAll('.product-card').forEach(bindTilt);
    const grid = document.getElementById('productGrid') || document.getElementById('productsGrid');
    if (grid && 'MutationObserver' in window) {
      new MutationObserver(() => grid.querySelectorAll('.product-card').forEach(bindTilt)).observe(grid, { childList: true, subtree: true });
    }
  }
}
window.addEventListener('load', () => { try { init3DEnhancements(); } catch(e){ console.warn('3D init failed', e); } try { initCalcPresets(); } catch(e){ console.warn('Calc presets init failed', e); } });


function initCalcPresets() {
  const presets = {
    'room-wall': () => { switchCalcTab('wall'); setVal('calcLength',20); setVal('calcHeight',10); setVal('calcThickness','9'); setVal('calcOpenings',0); setVal('calcBrickType','12'); setVal('calcRate',12); },
    'small-room': () => { switchCalcTab('wall'); setVal('calcLength',12); setVal('calcHeight',10); setVal('calcThickness','9'); setVal('calcOpenings',20); setVal('calcBrickType','7.05'); setVal('calcRate',7.05); },
    'house-1000': () => { switchCalcTab('house'); setVal('houseArea',1000); setVal('houseFloors','2'); setVal('houseBrickRate','7.05'); setVal('houseRate',7.05); },
    'boundary-150': () => { switchCalcTab('boundary'); setVal('boundaryLength',150); setVal('boundaryHeight',6); }
  };
  function setVal(id,val){ const el=document.getElementById(id); if(!el) return; el.value=String(val); el.dispatchEvent(new Event('change',{bubbles:true})); el.dispatchEvent(new Event('input',{bubbles:true})); }
  document.querySelectorAll('[data-calc-preset]').forEach(btn => {
    btn.addEventListener('click', () => {
      const fn = presets[btn.getAttribute('data-calc-preset')];
      if (fn) { fn(); if (typeof runEstimate==='function') runEstimate(); }
    });
  });
  const sync = () => {
    const lang = (window.gbI18n && window.gbI18n.getLang) ? window.gbI18n.getLang() : (localStorage.getItem('siteLang') || 'en');
    const tr = (en, hi) => (lang === 'hi' ? hi : en);
    const active = document.querySelector('.calc-tab-panel.active')?.id || 'calcTabWall';
    const mode = active==='calcTabHouse' ? tr('Full Building Materials','पूरा भवन सामग्री') : active==='calcTabBoundary' ? tr('Boundary Wall','बाउंड्री वॉल') : tr('Wall / Brick','दीवार / ईंट');
    const modeEl=document.getElementById('calcLiveMode'); if(modeEl) modeEl.textContent=mode;
    const badge=document.getElementById('calcLiveModeBadge'); if(badge) badge.textContent = active==='calcTabHouse' ? tr('House estimate','घर अनुमान') : active==='calcTabBoundary' ? tr('Boundary estimate','बाउंड्री अनुमान') : tr('Wall estimate','दीवार अनुमान');
    const unit = document.getElementById('calcUnit')?.value === 'm' ? 'm' : 'ft';
    const unitLabel = (unit==='m') ? tr('sq m','वर्ग मी') : tr('sq ft','वर्ग फुट');
    let size='—';
    if(active==='calcTabHouse'){ const a=document.getElementById('houseArea')?.value||'0'; const f=document.getElementById('houseFloors')?.selectedOptions?.[0]?.textContent||''; size = a + ' ' + unitLabel + ' / ' + f.trim(); }
    else if(active==='calcTabBoundary'){ size=(document.getElementById('boundaryLength')?.value||'0') + ' × ' + (document.getElementById('boundaryHeight')?.value||'0') + ' ' + unit; }
    else { size=(document.getElementById('calcLength')?.value||'0') + ' × ' + (document.getElementById('calcHeight')?.value||'0') + ' ' + unit; }
    const sizeEl=document.getElementById('calcLiveSize'); if(sizeEl) sizeEl.textContent=size;
    const rate = active==='calcTabHouse' ? document.getElementById('houseRate')?.value : active==='calcTabBoundary' ? '7.05' : document.getElementById('calcRate')?.value;
    const rateEl=document.getElementById('calcLiveRate'); if(rateEl) rateEl.textContent='₹' + (rate||'0') + tr(' / pc',' / ईंट');
    const statusEl=document.getElementById('calcLiveStatus'); if(statusEl && !statusEl.dataset.userSet) statusEl.textContent = tr('Ready to calculate','गणना के लिए तैयार');
  };
  document.getElementById('calculator')?.addEventListener('input', sync);
  document.getElementById('calculator')?.addEventListener('change', sync);
  document.querySelectorAll('.studio-tab').forEach(b=>b.addEventListener('click', ()=>setTimeout(sync,0)));
  const waBtn = document.getElementById('calcWhatsAppBtn');
  if (waBtn) {
    waBtn.addEventListener('click', () => {
      try {
        if (typeof runEstimate === 'function') runEstimate(true);
        if (typeof sendEstimateWhatsApp === 'function') { sendEstimateWhatsApp(); }
        else if (window.WhatsAppOrder && typeof window.WhatsAppOrder.send === 'function') { window.WhatsAppOrder.send(); }
      } catch (e) { console.warn('Estimate WhatsApp failed', e); }
    });
  }
  sync();
}

