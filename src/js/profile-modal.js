// ══════════════════════════════════════════════
// ACCOUNT HUB — profile dialog, account details, orders,
// enquiries, saved sites, wishlist and GST business info.
// Depends on: auth-modal.js, invoice.js, saved-sites.js, state.js, ui.js.
// ══════════════════════════════════════════════

const PROFILE_TABS = ['info', 'orders', 'enquiries', 'sites', 'wishlist', 'gst'];
let _profileActiveTab = 'info';
let _profileRenderTimer = 0;
let _profileHistoryOpen = false;
let _profileIgnorePop = false;
let _profileScrollFrame = 0;
const _profileScrollPositions = new Map();

function profileText(key, fallback, vars) {
    if (typeof t !== 'function') return String(fallback || key);
    const value = t(key, vars);
    if (!value || value === key) {
        return String(fallback || key).replace(/\{(\w+)\}/g, (_, name) => vars && vars[name] != null ? String(vars[name]) : '');
    }
    return value;
}

function profileModalEl() {
    return document.getElementById('profileModal');
}

function profileBodyEl() {
    return document.getElementById('profileBody');
}

function profilePanelId(tab) {
    return 'pTab' + tab.charAt(0).toUpperCase() + tab.slice(1);
}

function renderProfileSkeleton(host, count = 3) {
    if (!host) return;
    host.innerHTML = Array.from({ length: count }, () => `
        <div class="profile-skeleton-card" aria-hidden="true">
            <span class="skeleton-box skeleton-line skeleton-line--sm"></span>
            <span class="skeleton-box skeleton-line"></span>
            <span class="skeleton-box skeleton-line skeleton-line--md"></span>
        </div>`).join('');
}

function renderProfileData(hydrateForms = false) {
    renderAccountHub();
    renderOrderHistory();
    renderWishlistInProfile();
    renderEnquiriesInProfile();
    if (window.SavedSites) {
        SavedSites.renderInto('pTabSitesList', { emptyText: profileText('profile.sites.empty', 'No saved sites yet. Save a site once and every future order can reuse its pincode and road access.') });
    }
    if (hydrateForms) renderGstForm();
    else renderGstState();
    syncProfileScrollChrome();
}

function openProfile() {
    if (!user) { openAuth('login'); return; }
    closeUserDropdown();

    const modal = profileModalEl();
    const wasOpen = !!modal?.classList.contains('open');
    const name = sanitizeHTML(user.name || 'User');
    const email = sanitizeHTML(user.email || '—');
    const hName = document.getElementById('profileHeaderName');
    const hEmail = document.getElementById('profileHeaderEmail');
    if (hName) hName.textContent = name;
    if (hEmail) hEmail.textContent = email;

    const initial = name[0]?.toUpperCase() || 'U';
    const avatar = document.getElementById('profileAvatarLg');
    const aLetter = document.getElementById('profileAvatarLetter');
    if (aLetter) aLetter.textContent = initial;
    if (avatar) avatar.style.background = getAvatarBg(name);

    const vName = document.getElementById('profileViewName');
    const vEmail = document.getElementById('profileViewEmail');
    const vMobile = document.getElementById('profileViewMobile');
    const vAddr = document.getElementById('profileViewAddress');
    const aDisp = document.getElementById('profileAddressDisplay');
    if (vName) vName.textContent = name;
    if (vEmail) vEmail.textContent = email;
    if (vMobile) vMobile.textContent = sanitizeHTML(user.mobile || '—');
    if (vAddr) vAddr.textContent = sanitizeHTML(user.address || '—');
    const vRef = document.getElementById('profileViewRef');
    if (vRef) vRef.textContent = getAccountRef(user);
    if (aDisp) aDisp.textContent = sanitizeHTML(user.address || profileText('profile.noAddress', 'No saved address yet.'));

    cancelEditProfile(false);
    renderAccountHub();
    if (wasOpen) {
        renderProfileData();
        translateProfileModal();
        return;
    }

    if (!modal) return;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    modal.removeAttribute('inert');
    _profileActiveTab = 'info';
    _profileScrollPositions.clear();
    switchProfileTab('info', null, { restore: false });
    overlayLock();
    pushProfileHistory();
    translateProfileModal();

    renderProfileSkeleton(document.getElementById('orderHistoryList'), 2);
    renderProfileSkeleton(document.getElementById('enquiryList'), 2);
    renderProfileSkeleton(document.getElementById('profileWishlistGrid'), 2);
    renderProfileSkeleton(document.getElementById('pTabSitesList'), 2);
    const gstContent = document.getElementById('gstFormContent');
    if (gstContent) {
        gstContent.dataset.profileContent = gstContent.innerHTML;
        gstContent.innerHTML = '<div class="profile-skeleton-card" aria-hidden="true"><span class="skeleton-box skeleton-line"></span><span class="skeleton-box skeleton-line skeleton-line--md"></span></div>';
    }
    clearTimeout(_profileRenderTimer);
    _profileRenderTimer = setTimeout(() => {
        if (!modal.classList.contains('open')) return;
        if (gstContent && gstContent.dataset.profileContent) {
            gstContent.innerHTML = gstContent.dataset.profileContent;
            delete gstContent.dataset.profileContent;
        }
        renderProfileData(true);
        translateProfileModal();
    }, 90);
}

function pushProfileHistory() {
    if (!history.pushState || !window.location) return;
    try {
        history.pushState(Object.assign({}, history.state || {}, { gbProfileOpen: true }), '', location.href);
        _profileHistoryOpen = true;
    } catch (_) { /* history is optional in embedded webviews */ }
}

function closeProfile(options = {}) {
    const modal = profileModalEl();
    if (!modal?.classList.contains('open')) return;
    clearTimeout(_profileRenderTimer);
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    modal.setAttribute('inert', '');
    overlayUnlock();

    if (_profileHistoryOpen) {
        _profileHistoryOpen = false;
        if (!options.fromHistory && history.state?.gbProfileOpen && typeof history.back === 'function') {
            _profileIgnorePop = true;
            history.back();
        }
    }
}

function handleProfilePopstate() {
    if (_profileIgnorePop) {
        _profileIgnorePop = false;
        return;
    }
    const modal = profileModalEl();
    if (modal?.classList.contains('open') && !history.state?.gbProfileOpen) closeProfile({ fromHistory: true });
}

function translateProfileModal() {
    const modal = profileModalEl();
    if (modal && typeof applyTranslations === 'function') applyTranslations(modal);
    const saveBtn = document.getElementById('profileSaveBtn');
    if (saveBtn && !saveBtn.disabled) saveBtn.textContent = profileText('profile.save', 'Save Changes');
    const copyBtn = document.getElementById('profileCopyEmailBtn');
    if (copyBtn) copyBtn.setAttribute('aria-label', profileText('profile.copyEmail', 'Copy email address'));
    syncProfileScrollChrome();
}

function refreshProfileLanguage() {
    translateProfileModal();
    renderAccountHub();
    renderOrderHistory();
    renderWishlistInProfile();
    renderEnquiriesInProfile();
    if (window.SavedSites) {
        SavedSites.renderInto('pTabSitesList', { emptyText: profileText('profile.sites.empty', 'No saved sites yet. Save a site once and every future order can reuse its pincode and road access.') });
    }
    renderGstState();
}

// ── Hub renderers ───────────────────────────────────────────
function renderAccountHub() {
    if (!window.BuyerProfile || !window.SavedSites) return;

    const badge = BuyerProfile.badge();
    const badgeEl = document.getElementById('profileBuyerBadge');
    const badgeText = document.getElementById('profileBuyerBadgeText');
    const badgeCopy = badge.tone === 'verified'
        ? profileText('profile.badge.verified', 'GST Business · Number Valid')
        : badge.tone === 'pending'
            ? profileText('profile.badge.pending', 'Contractor · Add GSTIN')
            : profileText('profile.badge.retail', 'Retail Buyer');
    if (badgeEl) {
        badgeEl.className = 'profile-header-badge profile-badge--' + badge.tone;
        badgeEl.title = badgeCopy;
    }
    if (badgeText) badgeText.textContent = badgeCopy;

    const rows = (typeof orders !== 'undefined' && Array.isArray(orders)) ? orders : [];
    const active = rows.filter(o => !/deliver|cancel/i.test(o.status || '')).length;
    const sites = SavedSites.list();
    const set = (id, value) => {
        const el = document.getElementById(id);
        if (el) el.textContent = value;
    };

    set('profileStatOrders', rows.length);
    set('profileStatWishlist', (typeof wishlist !== 'undefined') ? wishlist.length : 0);
    set('profileStatBricks', formatNum(BuyerProfile.piecesOrdered()));
    set('profileStatSites', sites.length);

    set('hubOrdersBadge', active
        ? profileText('profile.count.active', '{n} Active', { n: active })
        : profileText('profile.count.total', '{n} Total', { n: rows.length }));
    set('hubOrdersMeta', rows.length
        ? profileText('profile.lastOrder', 'Last: {id}', { id: rows[0].id || '—' })
        : profileText('profile.noOrders', 'No orders placed from this device yet'));
    set('hubSitesBadge', sites.length);
    if (sites.length) {
        const def = SavedSites.defaultSite();
        const town = (def && (def.city || def.pincode)) || profileText('profile.siteFallback', 'site');
        set('hubSitesMeta', rows.length === 1
            ? String(town)
            : profileText('profile.sites.meta', '{n} sites · {town}', { n: sites.length, town }));
    } else {
        set('hubSitesMeta', profileText('profile.sites.none', 'None yet'));
    }
    set('hubWishlistBadge', (typeof wishlist !== 'undefined') ? wishlist.length : 0);

    const quotes = (window.GurukripaServices && GurukripaServices.QuotationService)
        ? GurukripaServices.QuotationService.getAllQuotations() : [];
    const openQuotes = quotes.filter(q => !/resolved|closed|cancelled/i.test(q.status || '')).length;
    const gst = (user && user.gstin) ? user.gstin : '';
    set('hubGstBadge', gst ? BuyerProfile.mask(gst) : '—');
    set('hubGstMeta', BuyerProfile.type() === 'contractor'
        ? ((user && user.businessName) || profileText('profile.gst.pending', 'Contractor — GSTIN pending'))
        : profileText('profile.badge.retail', 'Retail Buyer'));

    set('hubNavOrders', rows.length + ' ' + (rows.length === 1 ? profileText('profile.unit.order', 'order') : profileText('profile.unit.orders', 'orders')));
    set('hubNavSites', sites.length + ' ' + (sites.length === 1 ? profileText('profile.unit.site', 'site') : profileText('profile.unit.sites', 'sites')));
    set('hubNavGst', gst ? BuyerProfile.mask(gst) : profileText('profile.gst.notOnFile', 'Not on file'));
    set('hubNavEnquiries', quotes.length
        ? quotes.length + ' ' + (quotes.length === 1 ? profileText('profile.unit.rfq', 'RFQ') : profileText('profile.unit.rfqs', 'RFQs'))
        : profileText('profile.noneYet', 'None yet'));
    set('hubNavWishlist', ((typeof wishlist !== 'undefined') ? wishlist.length : 0) + ' ' + profileText('profile.unit.items', 'items'));
    set('hubEnquiryBadge', openQuotes
        ? profileText('profile.count.open', '{n} Open', { n: openQuotes })
        : profileText('profile.count.total', '{n} Total', { n: quotes.length }));
    set('hubEnquiryMeta', quotes.length
        ? profileText('profile.latestEnquiry', 'Latest: {id}', { id: quotes[0].id || '—' })
        : profileText('profile.noEnquiries', 'No quotation requests yet'));
    set('hubNavAlerts', profileText('profile.alerts', 'Order & rate alerts'));
}

function enquiryStatusLabel(status) {
    const value = String(status || '').trim();
    if (/resolved/i.test(value)) return profileText('profile.enquiries.status.resolved', 'Resolved');
    if (/closed/i.test(value)) return profileText('profile.enquiries.status.closed', 'Closed');
    if (/cancel/i.test(value)) return profileText('profile.enquiries.status.cancelled', 'Cancelled');
    if (/review|pending|new|processing/i.test(value) || !value) return profileText('profile.enquiries.status.review', 'Under Review');
    return sanitizeHTML(value);
}

function renderEnquiriesInProfile() {
    const host = document.getElementById('enquiryList');
    if (!host) return;
    const svc = window.GurukripaServices && window.GurukripaServices.QuotationService;
    const rows = svc ? svc.getAllQuotations() : [];
    if (!rows.length) {
        host.innerHTML = `<div class="hub-empty"><span class="hub-empty__icon" aria-hidden="true">✦</span><strong>${sanitizeHTML(profileText('profile.enquiries.emptyTitle', 'No enquiries yet'))}</strong><p>${sanitizeHTML(t('profile.enquiries.empty'))}</p><button type="button" class="btn btn-outline btn-sm" onclick="openBulkQuoteModal()">${sanitizeHTML(profileText('profile.enquiries.new', 'Raise a New Quotation Request'))}</button></div>`;
        return;
    }
    host.innerHTML = rows.map(q => `
        <article class="enquiry-row">
            <div class="enquiry-row__top"><span class="enquiry-row__ref">${sanitizeHTML(q.id)}</span><span class="enquiry-row__status">${sanitizeHTML(enquiryStatusLabel(q.status))}</span></div>
            <h3 class="enquiry-row__title">${sanitizeHTML(q.product || profileText('profile.enquiries.bulk', 'Bulk enquiry'))} · ${formatNum(q.qty || 0)} ${sanitizeHTML(profileText('profile.unit.pcs', 'pcs'))}</h3>
            <p class="enquiry-row__meta">${sanitizeHTML(q.site || profileText('profile.enquiries.noSite', 'Site not specified'))} · ${new Date(q.createdAt || Date.now()).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</p>
            <a class="enquiry-row__action" href="${waOrderURL(q.product || profileText('profile.enquiries.bulk', 'Bulk enquiry'), q.qty || 1000)}" target="_blank" rel="noopener">${sanitizeHTML(profileText('profile.enquiries.followUp', 'Follow up on WhatsApp'))}</a>
        </article>`).join('');
}

function renderGstState() {
    const box = document.getElementById('gstState');
    const text = document.getElementById('gstStateText');
    if (!box || !text || !window.BuyerProfile) return;
    const raw = ((document.getElementById('editGstin') || {}).value || '').trim();
    const checked = document.querySelector('input[name="buyerType"]:checked');
    const isContractor = !!checked && checked.value === 'contractor';
    let tone = 'neutral';
    let msg;
    if (!raw) {
        msg = isContractor
            ? profileText('profile.gst.addPrompt', 'Add the 15-character GSTIN so the yard can bill your firm by name.')
            : profileText('profile.gst.retailState', 'Retail buyer — orders are billed as a cash supply, no input tax credit.');
    } else {
        const check = BuyerProfile.validGstin(raw);
        if (check.ok) {
            tone = 'verified';
            msg = profileText('profile.gst.valid', 'Format valid: {gstin} — state code {state}. The yard still confirms the registration before a tax invoice is issued.', { gstin: check.value, state: check.value.slice(0, 2) });
        } else {
            tone = 'pending';
            msg = profileText('profile.gst.invalid', 'Not a valid GSTIN shape yet — {n} of 15 characters, e.g. 09AAACG1234A1Z5.', { n: check.value.length });
        }
    }
    box.className = 'gst-state gst-state--' + tone;
    text.textContent = msg;
}

function renderGstForm() {
    if (!user) return;
    const put = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.value = val || '';
    };
    put('editBusinessName', user.businessName);
    put('editGstin', user.gstin);
    put('editPan', user.pan);
    const wantContractor = BuyerProfile.type() === 'contractor';
    const retail = document.getElementById('buyerTypeRetail');
    const contractor = document.getElementById('buyerTypeContractor');
    if (retail) retail.checked = !wantContractor;
    if (contractor) contractor.checked = wantContractor;
    renderGstState();
}

function saveBuyerProfileType() {
    const res = BuyerProfile.saveFromForm();
    if (res.error) { showToast(res.error, 'error'); return; }
    renderAccountHub();
    renderGstForm();
    showToast(profileText('profile.gst.saved', 'Business info saved on this device.'), 'success');
}

function handleProfileOverlayClick(e) {
    if (e.target === profileModalEl()) closeProfile();
}

function switchProfileTab(tabName, btn, options = {}) {
    if (tabName === 'address') tabName = 'sites';
    if (!PROFILE_TABS.includes(tabName)) return;
    const modal = profileModalEl();
    const body = profileBodyEl();
    if (body && _profileActiveTab !== tabName) _profileScrollPositions.set(_profileActiveTab, body.scrollTop);

    const buttons = Array.from(modal?.querySelectorAll?.('.profile__tabs [role="tab"], .profile-tabs [role="tab"]') || []);
    const active = buttons.find(item => item.dataset.profileTab === tabName) || btn;
    buttons.forEach(item => {
        const selected = item === active;
        item.classList.toggle('active', selected);
        item.setAttribute('aria-selected', selected ? 'true' : 'false');
        item.tabIndex = selected ? 0 : -1;
    });
    PROFILE_TABS.forEach(tab => {
        const panel = document.getElementById(profilePanelId(tab));
        if (!panel) return;
        const selected = tab === tabName;
        panel.hidden = !selected;
        panel.classList.toggle('active', selected);
    });

    _profileActiveTab = tabName;
    if (body) {
        body.scrollTop = 0;
    }
    if (typeof renderProfileData === 'function' && modal?.classList.contains('open')) {
        if (tabName === 'orders' && typeof renderOrderHistory === 'function') renderOrderHistory();
        else if (tabName === 'enquiries' && typeof renderEnquiriesInProfile === 'function') renderEnquiriesInProfile();
        else if (tabName === 'wishlist' && typeof renderWishlistInProfile === 'function') renderWishlistInProfile();
        else if (tabName === 'gst' && typeof renderGstForm === 'function') renderGstForm();
    }
    const rail = modal?.querySelector?.('.profile__tabs');
    if (rail && active && typeof rail.scrollTo === 'function') {
        const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        const left = active.offsetLeft - (rail.clientWidth - active.offsetWidth) / 2;
        rail.scrollTo({ left: Math.max(0, left), behavior: reduce ? 'auto' : 'smooth' });
    }
    if (options.focus && active) active.focus({ preventScroll: true });
    syncProfileScrollChrome();
}

function handleProfileTabKeydown(event) {
    const current = PROFILE_TABS.indexOf(_profileActiveTab);
    let next = current;
    if (event.key === 'ArrowRight') next = (current + 1) % PROFILE_TABS.length;
    else if (event.key === 'ArrowLeft') next = (current - 1 + PROFILE_TABS.length) % PROFILE_TABS.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = PROFILE_TABS.length - 1;
    else return;
    event.preventDefault();
    switchProfileTab(PROFILE_TABS[next], null, { focus: true, restore: false });
}

function openProfileTab(tab) {
    if (!user) { openAuth('login'); return; }
    const modal = profileModalEl();
    if (!modal?.classList.contains('open')) openProfile();
    switchProfileTab(tab, null, { restore: false });
}

function syncProfileScrollChrome() {
    if (_profileScrollFrame) return;
    _profileScrollFrame = window.requestAnimationFrame?.(() => {
        _profileScrollFrame = 0;
        const body = profileBodyEl();
        const shell = document.querySelector('.profile-shell');
        const back = document.getElementById('profileBackTopBtn');
        if (!body) return;
        const top = body.scrollTop;
        body.classList.toggle('is-scrolled', top > 4);
        shell?.classList.toggle('has-back-top', top > 240);
        if (back) back.hidden = top <= 240;
        const max = Math.max(1, body.scrollHeight - body.clientHeight);
        shell?.style.setProperty('--profile-scroll-progress', Math.min(1, top / max));
    }) || 0;
}

function scrollProfileTop() {
    const body = profileBodyEl();
    if (!body) return;
    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    body.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
}

function copyProfileEmail() {
    const email = String(user?.email || '').trim();
    if (!email) return;
    const done = () => showToast(profileText('profile.emailCopied', 'Email address copied.'), 'success');
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(email).then(done).catch(() => showToast(email, 'info'));
    else showToast(email, 'info');
}

function switchToEditProfile() {
    if (!user) return;
    const eName = document.getElementById('editName');
    const eEmail = document.getElementById('editEmail');
    const eMobile = document.getElementById('editMobile');
    const eAddr = document.getElementById('editAddress');
    if (eName) eName.value = user.name || '';
    if (eEmail) eEmail.value = user.email || '';
    if (eMobile) eMobile.value = user.mobile || '';
    if (eAddr) eAddr.value = user.address || '';
    const pView = document.getElementById('profileViewMode');
    const pEdit = document.getElementById('profileEditMode');
    if (pView) pView.hidden = true;
    if (pEdit) pEdit.hidden = false;
    requestAnimationFrame(() => {
        if (!eName) return;
        eName.focus({ preventScroll: true });
        eName.scrollIntoView({ block: 'center' });
    });
}

function cancelEditProfile(restoreFocus = true) {
    const pView = document.getElementById('profileViewMode');
    const pEdit = document.getElementById('profileEditMode');
    if (pView) pView.hidden = false;
    if (pEdit) pEdit.hidden = true;
    clearProfileErrors();
    const saveBtn = document.getElementById('profileSaveBtn');
    if (saveBtn) {
        saveBtn.disabled = false;
        saveBtn.textContent = profileText('profile.save', 'Save Changes');
    }
    const isOpen = profileModalEl()?.classList.contains('open');
    const back = document.getElementById('profileEditBtn');
    if (restoreFocus && isOpen && back && pView && !pView.hidden) back.focus({ preventScroll: true });
}

function clearProfileErrors() {
    ['errEditName', 'errEditEmail', 'errEditMobile'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = '';
    });
    ['editName', 'editEmail', 'editMobile'].forEach(id => {
        const input = document.getElementById(id);
        if (!input) return;
        input.classList.remove('error');
        input.removeAttribute('aria-invalid');
    });
}

function setProfileFieldError(inputId, errId, msg) {
    const input = document.getElementById(inputId);
    const err = document.getElementById(errId);
    if (err) err.textContent = msg;
    if (input) {
        input.classList.add('error');
        input.setAttribute('aria-invalid', 'true');
        input.focus({ preventScroll: true });
    }
    showToast(msg, 'error');
}

function requestProfileSignOut() {
    if (window.requestSignOut) {
        closeProfile();
        requestSignOut();
        return;
    }
    closeProfile();
    logoutUser();
}

function saveProfile(e) {
    e.preventDefault();
    const btn = document.getElementById('profileSaveBtn');
    if (btn && btn.disabled) return;
    clearProfileErrors();
    ['editName', 'editEmail', 'editMobile'].forEach(id => document.getElementById(id)?.removeAttribute('aria-invalid'));
    const name = (document.getElementById('editName')?.value || '').trim();
    const email = (document.getElementById('editEmail')?.value || '').trim();
    const mobile = (document.getElementById('editMobile')?.value || '').trim();
    const address = (document.getElementById('editAddress')?.value || '').trim();

    if (!name || name.length < 2) { setProfileFieldError('editName', 'errEditName', t('auth.nameInvalid')); return; }
    if (!/\S+@\S+\.\S+/.test(email)) { setProfileFieldError('editEmail', 'errEditEmail', t('auth.emailInvalid')); return; }
    if (mobile && !/^[0-9]{10}$/.test(mobile)) { setProfileFieldError('editMobile', 'errEditMobile', profileText('profile.mobileInvalid', 'Enter a 10-digit mobile number, or leave it blank.')); return; }

    if (btn) {
        btn.disabled = true;
        btn.textContent = profileText('profile.saving', 'Saving…');
    }
    user.name = name;
    user.email = email;
    user.mobile = mobile;
    user.address = address;
    delete user.password;
    setSafeStorage('gb_user', user);
    updateAuthUI();

    const values = {
        profileHeaderName: name, profileHeaderEmail: email, profileViewName: name,
        profileViewEmail: email, profileViewMobile: mobile || '—', profileViewAddress: address || '—',
        profileAddressDisplay: address || profileText('profile.noAddress', 'No saved address yet.')
    };
    Object.keys(values).forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = sanitizeHTML(values[id]);
    });
    const rRef = document.getElementById('profileViewRef');
    if (rRef) rRef.textContent = getAccountRef(user);
    const initial = name[0]?.toUpperCase() || 'U';
    const aLetter = document.getElementById('profileAvatarLetter');
    const avatar = document.getElementById('profileAvatarLg');
    if (aLetter) aLetter.textContent = initial;
    if (avatar) avatar.style.background = getAvatarBg(name);

    cancelEditProfile();
    renderAccountHub();
    showToast(t('auth.profileSaved'), 'success');
}

function renderWishlistInProfile() {
    const container = document.getElementById('profileWishlistGrid');
    if (!container) return;
    const items = PRODUCTS.filter(p => wishlist.includes(p.id));
    if (!items.length) {
        container.innerHTML = `<div class="hub-empty"><span class="hub-empty__icon" aria-hidden="true">♡</span><strong>${sanitizeHTML(profileText('profile.wishlist.emptyTitle', 'Your wishlist is empty'))}</strong><p>${sanitizeHTML(t('wishlist.emptyText'))}</p><button type="button" class="btn btn-outline btn-sm" onclick="closeProfile();document.getElementById('products')?.scrollIntoView({behavior:'smooth'})">${sanitizeHTML(t('wishlist.browse'))}</button></div>`;
        return;
    }
    container.innerHTML = items.map(item => {
        const image = item.img || 'src/assets/images/brick-product-1.jpg';
        const webp = item.imageWebp || image;
        return `<article class="profile-wishlist-card">
            <button type="button" class="profile-wishlist-card__image" onclick="openProductDetail(${item.id})" aria-label="${sanitizeHTML(profileText('catalog.quickView', 'Quick view'))}: ${sanitizeHTML(productName(item))}">
                <picture><source type="image/webp" srcset="${sanitizeHTML(imageVariant(webp, 320))} 320w, ${sanitizeHTML(webp)} 640w" sizes="96px"><img src="${sanitizeHTML(image)}" srcset="${sanitizeHTML(imageVariant(image, 320))} 320w, ${sanitizeHTML(image)} 640w" sizes="96px" alt="${sanitizeHTML(productName(item))}" width="640" height="480" loading="lazy" decoding="async"></picture>
            </button>
            <div class="profile-wishlist-card__body"><h3>${sanitizeHTML(productName(item))}</h3><p>${sanitizeHTML(productGrade(item))}</p><strong>₹${formatRupee(item.price)} <small>${sanitizeHTML(profileText('catalog.perPiece', '/ pc'))}</small></strong><span>${sanitizeHTML(profileText('catalog.perThousand', '₹{price} per 1,000 pcs', { price: formatRupee(perThousand(item.price)) }))}</span></div>
            <div class="profile-wishlist-card__actions"><button type="button" class="btn btn-primary btn-sm" onclick="addToCart(${item.id})" ${item.stock === 'out-of-stock' ? 'disabled' : ''}>${sanitizeHTML(t('product.add'))}</button><button type="button" class="btn btn-outline btn-sm" onclick="removeFromWishlistDrawer(${item.id})">${sanitizeHTML(profileText('profile.remove', 'Remove'))}</button></div>
        </article>`;
    }).join('');
}

// ESC / Tab focus trapping is centralized in ui.js.
if (typeof window !== 'undefined') {
    window.addEventListener('popstate', handleProfilePopstate);
}

(function initProfileInteractions() {
    if (typeof document === 'undefined') return;
    const body = profileBodyEl();
    body?.addEventListener('scroll', syncProfileScrollChrome, { passive: true });

    let swipe = null;
    body?.addEventListener('touchstart', event => {
        if (event.touches.length !== 1 || !profileModalEl()?.classList.contains('open')) return;
        if (event.target.closest?.('input,textarea,select,[contenteditable="true"],.pd-gallery,.site-grid,.profile-wishlist-card')) return;
        swipe = { x: event.touches[0].clientX, y: event.touches[0].clientY, time: Date.now() };
    }, { passive: true });
    body?.addEventListener('touchend', event => {
        if (!swipe || !event.changedTouches.length) return;
        const dx = event.changedTouches[0].clientX - swipe.x;
        const dy = event.changedTouches[0].clientY - swipe.y;
        swipe = null;
        if (Date.now() > 900 || Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.35) return;
        const index = PROFILE_TABS.indexOf(_profileActiveTab);
        const next = dx < 0 ? Math.min(PROFILE_TABS.length - 1, index + 1) : Math.max(0, index - 1);
        if (next !== index) switchProfileTab(PROFILE_TABS[next], null, { restore: false });
    }, { passive: true });

    const header = document.querySelector('.profile__header');
    let closeGesture = null;
    const canSwipeClose = () => window.matchMedia?.('(max-width: 767px)').matches && (profileBodyEl()?.scrollTop || 0) <= 0;
    header?.addEventListener('touchstart', event => {
        if (!canSwipeClose() || event.touches.length !== 1) return;
        closeGesture = { x: event.touches[0].clientX, y: event.touches[0].clientY };
    }, { passive: true });
    header?.addEventListener('touchmove', event => {
        if (!closeGesture || event.touches.length !== 1) return;
        const dy = event.touches[0].clientY - closeGesture.y;
        const dx = event.touches[0].clientX - closeGesture.x;
        if (dy > 12 && dy > Math.abs(dx) * 1.4) event.preventDefault();
    }, { passive: false });
    header?.addEventListener('touchend', event => {
        if (!closeGesture || !event.changedTouches.length) return;
        const dy = event.changedTouches[0].clientY - closeGesture.y;
        const dx = event.changedTouches[0].clientX - closeGesture.x;
        closeGesture = null;
        if (dy > 90 && dy > Math.abs(dx) * 1.4) closeProfile();
    }, { passive: true });
})();

window.openProfileModal = window.openProfileModal || function(tab){ return typeof openProfile==='function' ? openProfile(tab) : undefined; };
window.closeProfileModal = window.closeProfileModal || function(){ return typeof closeProfile==='function' ? closeProfile() : undefined; };
