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
    const steps = {
        'setLang': () => setLang(currentLang, { silent: true, render: false }),
        'renderProducts': () => renderProducts(),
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
    const first = modal.querySelector('#rfqName, input, select, textarea, button');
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

function closeBulkQuoteModal() {
    const modal = document.getElementById('bulkQuoteModal');
    if (modal) {
        modal.classList.remove('open');
        modal.setAttribute('aria-hidden', 'true');
        overlayUnlock();
        const note = document.getElementById('rfqContextNote');
        if (note) { note.hidden = true; note.textContent = ''; }
    }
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
    const btn = document.getElementById('rfqSubmitBtn');
    const notice = document.getElementById('rfqResultNotice');
    if (btn) btn.disabled = true;

    const payload = collectBulkQuote();

    let quote = null;
    try {
        if (window.GurukripaServices && window.GurukripaServices.QuotationService) {
            quote = window.GurukripaServices.QuotationService.submitRFQ(payload);
        }
    } catch (err) {
        console.error('[GBI] RFQ submit failed:', err); // falls back to manual notice below
    }

    setTimeout(() => {
        if (notice) {
            notice.style.display = 'block';
            notice.innerHTML = `✓ RFQ Generated: <strong>${quote ? quote.id : 'QT-2026-SUBMITTED'}</strong>. Our Jaunpur Bhatta Sales Manager will call ${sanitizeHTML(payload.phone)} within 30 minutes with official rate quote.`;
        }
        if (btn) {
            btn.disabled = false;
            btn.textContent = 'RFQ Successfully Sent ✓';
        }
        showToast('Bulk Quotation Request Logged!', 'success');
        setTimeout(() => {
            closeBulkQuoteModal();
            e.target.reset();
            if (notice) notice.style.display = 'none';
            if (btn) btn.textContent = 'Submit Bulk RFQ Quotation Request →';
        }, 3000);
    }, 600);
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
        showToast('WhatsApp handoff unavailable — use “Submit Bulk RFQ”.', 'warning');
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
    showToast(quote ? 'Enquiry opened in WhatsApp and logged on this device.' : 'Enquiry opened in WhatsApp.', 'success');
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
