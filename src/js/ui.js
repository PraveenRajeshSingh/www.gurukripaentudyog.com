'use strict';
// ══════════════════════════════════════════
// UI SYSTEM
// ══════════════════════════════════════════

// ══════════════════════════════════════════
// TOAST NOTIFICATIONS
// ══════════════════════════════════════════
function showToast(msg, type = '') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<span>${msg}</span><button class="toast-close" onclick="this.parentElement.remove()">✕</button>`;
    container.appendChild(toast);
    setTimeout(() => {
        toast.style.animation = 'toastOut .3s var(--ease) forwards';
        setTimeout(() => toast.remove(), 300);
    }, 3200);
}

// ══════════════════════════════════════════
// SCROLL PROGRESS & 60FPS RAF DISPATCHER
// ══════════════════════════════════════════
let _scrollTicking = false;
let _cachedSectionOffsets = null;

function _updateCachedOffsets() {
    const sections = document.querySelectorAll('section[id], header[id]');
    _cachedSectionOffsets = Array.from(sections).map(s => ({
        id: s.id,
        offsetTop: s.offsetTop
    }));
}

function _onScrollFrame() {
    const scrollY = window.scrollY;
    const bar = document.getElementById('spbar');
    const scrollTopBtn = document.getElementById('scrollTopBtn');
    if (bar) {
        const dh = document.documentElement.scrollHeight - window.innerHeight;
        bar.style.width = (dh > 0 ? (scrollY / dh) * 100 : 0) + '%';
    }
    if (scrollTopBtn) {
        scrollTopBtn.classList.toggle('visible', scrollY > 300);
    }

    if (!_cachedSectionOffsets) _updateCachedOffsets();
    let current = '';
    if (_cachedSectionOffsets) {
        for (let i = 0; i < _cachedSectionOffsets.length; i++) {
            if (scrollY >= _cachedSectionOffsets[i].offsetTop - 120) {
                current = _cachedSectionOffsets[i].id;
            }
        }
    }
    const navLinks = document.querySelectorAll('.nav-link');
    navLinks.forEach(l => {
        l.classList.toggle('active', l.getAttribute('href') === '#' + current);
    });

    _scrollTicking = false;
}

function _requestScrollTick() {
    if (!_scrollTicking) {
        window.requestAnimationFrame(_onScrollFrame);
        _scrollTicking = true;
    }
}

function initScrollProgress() {
    window.addEventListener('scroll', _requestScrollTick, { passive: true });
    window.addEventListener('resize', () => {
        _updateCachedOffsets();
        _requestScrollTick();
    }, { passive: true });
    _requestScrollTick();
}

function initNavHighlight() {
    _updateCachedOffsets();
    _requestScrollTick();
}

function setActiveNav(el) {
    document.querySelectorAll('.nav-link, .drawer-link').forEach(l => {
        l.classList.remove('active');
        l.removeAttribute('aria-current');
    });
    if (!el) return;
    el.classList.add('active');
    // Tell assistive tech which control is the current location, not just which
    // one happens to be painted in brand colour. This is a one-page site, so the
    // value is "true" (current item in a set) rather than "page".
    el.setAttribute('aria-current', 'true');
}

function initCounters() {
    const counters = document.querySelectorAll('.counter');
    if (!counters.length) return;
    const obs = new IntersectionObserver(entries => {
        entries.forEach(e => {
            if (e.isIntersecting && !e.target.dataset.done) {
                e.target.dataset.done = '1';
                const target = parseInt(e.target.dataset.target, 10);
                let current = 0;
                const step = target / 60;
                const t = setInterval(() => {
                    current = Math.min(current + step, target);
                    e.target.textContent = current >= 1000
                        ? Math.floor(current / 1000) + 'k'
                        : Math.floor(current);
                    if (current >= target) {
                        clearInterval(t);
                        e.target.textContent = target >= 1000 ? (target / 1000) + 'k' : target;
                    }
                }, 18);
            }
        });
    }, { threshold: 0.5 });
    counters.forEach(c => obs.observe(c));
}

function scrollToSection(id) {
    const el = document.getElementById(id);
    if (!el) return;
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    // scroll-margin-top on `main section[id]` keeps the sticky bar from covering
    // the heading, so no manual offset arithmetic is needed here.
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    // Reflect the destination in the URL without pushing an entry per tap, so
    // browser Back still returns to where the reader came from.
    if (history.replaceState) history.replaceState(null, '', '#' + id);
}

/**
 * Back-to-top for the floating scroll button.
 * Same reduced-motion contract as scrollToSection(): readers who ask the
 * browser not to animate get an instant jump instead of a glide.
 */
function scrollDocumentTop() {
    const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    // Clear any section hash left by scrollToSection() so browser Back is not
    // an apparent no-op that just re-anchors to the same section.
    if (history.replaceState && location.hash) history.replaceState(null, '', location.pathname + location.search);
}

// One haptic pulse per bottom-nav tap. Platform.haptic() already falls back to
// navigator.vibrate() on the web, so calling both made every tap buzz twice.
function mnFeedback() {
    if (window.Platform) Platform.haptic('light');
}

function setMNActive(el, markCurrent) {
    document.querySelectorAll('.mn-item').forEach(i => {
        i.classList.remove('active');
        i.removeAttribute('aria-current');
    });
    if (!el) return;
    el.classList.add('active');
    // Cart and Track open overlays, not destinations, so they get the painted
    // active state without claiming to be the current location.
    if (markCurrent !== false) el.setAttribute('aria-current', 'true');
}

// Bottom-nav shortcuts that open in-page sections or overlays rather than
// navigating to a hash. Kept next to setMNActive so the active state always
// follows the tapped item.
function openMobileEstimator(el) {
    // The estimator is a real section on this page, so it does become the
    // current location - unlike Cart and Track, which open overlays.
    setMNActive(el);
    scrollToSection('calculator');
    mnFeedback();
}

function openMobileTrack(el) {
    setMNActive(el, false);
    const latest = (typeof orders !== 'undefined' && orders.length) ? orders[0].id : undefined;
    if (typeof openTrackerModal === 'function') openTrackerModal(latest);
    mnFeedback();
}

// ══════════════════════════════════════════
// ORDER & RATE ALERT CENTER
// ══════════════════════════════════════════
function openNotificationCenter() {
    const modal = document.getElementById('notificationCenterModal');
    if (!modal) return;
    modal.classList.add('open');
    overlayLock();
    if (typeof PushNotifications !== 'undefined') {
        PushNotifications.renderCenter();
        PushNotifications.renderSettings();
    }
}

function closeNotificationCenter() {
    document.getElementById('notificationCenterModal')?.classList.remove('open');
    overlayUnlock();
    // Alerts are considered seen once the panel is dismissed, so the bell
    // badge clears while the unread highlight stays visible during reading.
    if (typeof PushNotifications !== 'undefined') PushNotifications.markAllRead();
}

// ══════════════════════════════════════════
// MOBILE DRAWER
// ══════════════════════════════════════════
var _drawerHistoryOpen = false;
var _drawerIgnorePop = false;
var _drawerAfterClose = null;

function pushDrawerHistory() {
    const historyApi = window.history;
    if (!historyApi?.pushState || !window.location) return;
    try {
        historyApi.pushState(Object.assign({}, historyApi.state || {}, { gbDrawerOpen: true }), '', window.location.href);
        _drawerHistoryOpen = true;
    } catch (_) { /* history is optional in embedded webviews */ }
}

function runDrawerAfterClose() {
    const callback = _drawerAfterClose;
    _drawerAfterClose = null;
    if (typeof callback === 'function') callback();
}

function closeDrawerThen(callback) {
    const drawer = document.getElementById('mobileDrawer');
    if (!drawer?.classList.contains('open')) {
        if (typeof callback === 'function') callback();
        return;
    }
    _drawerAfterClose = callback;
    toggleDrawer();
}

function closeDrawerAndNavigate(sectionId, link) {
    closeDrawerThen(function () {
        if (link) setActiveNav(link);
        scrollToSection(sectionId);
    });
}

function handleDrawerPopstate() {
    if (_drawerIgnorePop) {
        _drawerIgnorePop = false;
        runDrawerAfterClose();
        return;
    }
    const drawer = document.getElementById('mobileDrawer');
    if (drawer?.classList.contains('open') && !window.history?.state?.gbDrawerOpen) {
        toggleDrawer({ fromHistory: true });
    }
}

function toggleDrawer(options = {}) {
    const d = document.getElementById('mobileDrawer');
    const o = document.getElementById('drawerOverlay');
    const trigger = document.getElementById('navToggle');
    if (!d || !o || !trigger) return;
    const settings = typeof options === 'boolean' ? { open: options } : (options || {});
    const isOpen = typeof settings.open === 'boolean' ? settings.open : !d.classList.contains('open');
    if (isOpen === d.classList.contains('open')) return;

    d.classList.toggle('open', isOpen);
    try {
        o.classList.toggle('open', isOpen);
        trigger.classList.toggle('open', isOpen);
        document.body.classList.toggle('drawer-open', isOpen);
        trigger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
        trigger.setAttribute('aria-label', isOpen ? t('nav.closeMenu') : t('nav.openMenu'));
        d.setAttribute('aria-hidden', isOpen ? 'false' : 'true');
        if (isOpen) {
            _drawerAfterClose = null;
            d.removeAttribute('inert');
            overlayLock();
            pushDrawerHistory();
            setTimeout(() => d.querySelector('.drawer-close')?.focus({ preventScroll: true }), 120);
        } else {
            d.setAttribute('inert', '');
            overlayUnlock();
            if (_drawerHistoryOpen) {
                _drawerHistoryOpen = false;
                if (!settings.fromHistory && window.history?.state?.gbDrawerOpen && typeof window.history.back === 'function') {
                    _drawerIgnorePop = true;
                    try { window.history.back(); } catch (_) { _drawerIgnorePop = false; runDrawerAfterClose(); }
                } else {
                    runDrawerAfterClose();
                }
            } else {
                runDrawerAfterClose();
            }
        }
    } finally {
        o.setAttribute('aria-hidden', isOpen ? 'false' : 'true');
    }
}

function refreshDrawerLanguage() {
    const drawer = document.getElementById('mobileDrawer');
    if (drawer && typeof applyTranslations === 'function') applyTranslations(drawer);

    const name = document.getElementById('drawerUserName');
    const subtitle = document.getElementById('drawerUserSub');
    const signedIn = typeof user !== 'undefined' && Boolean(user);
    if (name) name.textContent = signedIn ? (user.name || t('drawer.guestName')) : t('drawer.guestName');
    if (subtitle) subtitle.textContent = t(signedIn ? 'drawer.signedInSubtitle' : 'drawer.guestSubtitle');

    const trigger = document.getElementById('navToggle');
    if (trigger) {
        const open = drawer?.classList.contains('open');
        trigger.setAttribute('aria-label', t(open ? 'nav.closeMenu' : 'nav.openMenu'));
    }

    const themeButton = document.getElementById('drawerThemeBtn');
    if (themeButton) {
        const dark = document.documentElement.getAttribute('data-theme') === 'dark';
        themeButton.textContent = t(dark ? 'drawer.themeDark' : 'drawer.themeLight');
        themeButton.setAttribute('aria-label', t(dark ? 'drawer.switchLight' : 'drawer.switchDark'));
        themeButton.setAttribute('title', t(dark ? 'drawer.switchLight' : 'drawer.switchDark'));
    }
}

window.addEventListener('popstate', handleDrawerPopstate);

// ══════════════════════════════════════════
// USER DROPDOWN (portaled fixed popup — avoids sticky-nav clipping)
// ══════════════════════════════════════════
function isAccountSheetMode() {
    // Match mobile-fixes: #navUserMenu hidden ≤1024px — use bottom sheet there.
    return typeof window.matchMedia === 'function' && window.matchMedia('(max-width: 1024px)').matches;
}

function ensureAccountPopupPortaled() {
    const dd = document.getElementById('userDropdown');
    const backdrop = document.getElementById('accountPopupBackdrop');
    if (backdrop && backdrop.parentElement !== document.body) {
        document.body.appendChild(backdrop);
    }
    if (dd && dd.parentElement !== document.body) {
        document.body.appendChild(dd);
    }
}

function clearAccountPopupPosition(dd) {
    if (!dd) return;
    dd.style.top = '';
    dd.style.left = '';
    dd.style.right = '';
    dd.style.bottom = '';
    dd.style.width = '';
    dd.style.maxHeight = '';
    dd.style.setProperty('--account-popup-max-h', '');
}

function positionAccountPopup() {
    const dd = document.getElementById('userDropdown');
    if (!dd) return;
    ensureAccountPopupPortaled();

    const sheet = isAccountSheetMode();
    dd.classList.toggle('is-sheet', sheet);

    if (sheet) {
        clearAccountPopupPosition(dd);
        return;
    }

    const btn = document.getElementById('userMenuBtn');
    const headerEl = document.querySelector('header.nav');
    const headerH = headerEl ? Math.round(headerEl.getBoundingClientRect().height) : 72;
    const margin = 12;
    const gap = 8;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const width = Math.min(340, vw - margin * 2);
    const maxAllowedH = Math.max(240, vh - headerH - 16);
    const wasOpen = dd.classList.contains('open');

    // Keep layout measurable without flashing when already open.
    if (!wasOpen) {
        dd.style.visibility = 'hidden';
        dd.style.opacity = '0';
        dd.style.pointerEvents = 'none';
    }
    dd.style.width = width + 'px';
    dd.style.left = '0';
    dd.style.top = '0';
    const panelH = Math.min(dd.scrollHeight || 480, maxAllowedH);
    dd.style.maxHeight = maxAllowedH + 'px';
    dd.style.setProperty('--account-popup-max-h', maxAllowedH + 'px');

    let top;
    let left;
    if (btn) {
        const r = btn.getBoundingClientRect();
        const spaceBelow = vh - r.bottom - gap - margin;
        const spaceAbove = r.top - gap - margin;
        const openUp = spaceBelow < Math.min(panelH, 320) && spaceAbove > spaceBelow;
        top = openUp
            ? Math.max(margin, r.top - gap - panelH)
            : Math.min(r.bottom + gap, vh - margin - Math.min(panelH, spaceBelow + gap));
        left = Math.min(Math.max(margin, r.right - width), vw - width - margin);
        const btnCenter = r.left + r.width / 2;
        const arrowLeft = Math.max(20, Math.min(width - 28, Math.round(btnCenter - left - 6)));
        dd.style.setProperty('--arrow-left', arrowLeft + 'px');
        dd.classList.toggle('is-open-up', openUp);
    } else {
        top = headerH + gap;
        left = vw - width - margin;
        dd.style.setProperty('--arrow-left', (width - 36) + 'px');
        dd.classList.remove('is-open-up');
    }

    dd.style.top = Math.round(top) + 'px';
    dd.style.left = Math.round(left) + 'px';
    dd.style.right = 'auto';
    dd.style.bottom = 'auto';
    if (wasOpen) {
        dd.style.visibility = '';
        dd.style.opacity = '';
        dd.style.pointerEvents = '';
    }
}

function syncAccountPopupChrome(open) {
    const backdrop = document.getElementById('accountPopupBackdrop');
    const sheet = isAccountSheetMode();
    if (backdrop) {
        // Desktop also gets a light dismiss layer so clicks outside never miss.
        backdrop.classList.toggle('is-open', !!open);
        backdrop.setAttribute('aria-hidden', open ? 'false' : 'true');
        backdrop.style.background = sheet ? '' : 'transparent';
    }
    document.body.classList.toggle('account-popup-open', !!open && sheet);
    document.body.classList.toggle('account-dropdown-open', !!open);
}

function openUserDropdown() {
    const dd = document.getElementById('userDropdown');
    if (!dd || dd.classList.contains('open')) return;
    ensureAccountPopupPortaled();
    if (typeof refreshAccountPopupStats === 'function') refreshAccountPopupStats();
    if (typeof fillAccountPopupIdentity === 'function' && typeof user !== 'undefined' && user) {
        fillAccountPopupIdentity(user);
    }
    positionAccountPopup();
    dd.classList.add('open');
    // Reposition after paint so max-height matches real content.
    requestAnimationFrame(() => {
        positionAccountPopup();
        if (dd.classList.contains('open')) {
            dd.style.visibility = '';
            dd.style.opacity = '';
            dd.style.pointerEvents = '';
        }
    });
    document.getElementById('userMenuBtn')?.setAttribute('aria-expanded', 'true');
    syncAccountPopupChrome(true);
    const first = dd.querySelector('.account-popup__close, .ud-item');
    if (first && typeof first.focus === 'function') {
        setTimeout(() => first.focus({ preventScroll: true }), 40);
    }
}

function toggleUserDropdown() {
    const dd = document.getElementById('userDropdown');
    if (!dd) return;
    if (dd.classList.contains('open')) closeUserDropdown();
    else openUserDropdown();
}

function closeUserDropdown() {
    const dd = document.getElementById('userDropdown');
    if (dd) {
        dd.classList.remove('open');
        dd.classList.remove('is-sheet');
        clearAccountPopupPosition(dd);
        dd.style.visibility = '';
        dd.style.opacity = '';
        dd.style.pointerEvents = '';
        dd.style.width = '';
    }
    document.getElementById('userMenuBtn')?.setAttribute('aria-expanded', 'false');
    syncAccountPopupChrome(false);
}

document.addEventListener('click', e => {
    const dd = document.getElementById('userDropdown');
    if (!dd || !dd.classList.contains('open')) return;
    const btn = document.getElementById('userMenuBtn');
    const backdrop = document.getElementById('accountPopupBackdrop');
    if (backdrop && (e.target === backdrop || backdrop.contains(e.target))) return;
    if (dd.contains(e.target)) return;
    if (btn && btn.contains(e.target)) return;
    closeUserDropdown();
});

let accountPopupFrame = 0;
function requestAccountPopupUpdate() {
    if (accountPopupFrame) return;
    accountPopupFrame = window.requestAnimationFrame(() => {
        accountPopupFrame = 0;
        const dd = document.getElementById('userDropdown');
        if (!dd || !dd.classList.contains('open')) return;
        if (isAccountSheetMode()) positionAccountPopup();
        else closeUserDropdown();
    });
}

window.addEventListener('resize', requestAccountPopupUpdate, { passive: true });

// Desktop: close on scroll so the menu never floats over moving content.
// Mobile sheet stays open while the page behind is locked.
window.addEventListener('scroll', requestAccountPopupUpdate, { passive: true });
window.addEventListener('hashchange', () => closeUserDropdown());

// ══════════════════════════════════════════
// FAB (Unified Speed-Dial Stack)
// ══════════════════════════════════════════
function toggleFab(forceState) {
    const wrap = document.getElementById('fabWrap');
    const btn = document.getElementById('fabMainBtn');
    const actions = document.getElementById('fabActions');
    if (!btn || !actions) return;
    const isOpen = typeof forceState === 'boolean' ? forceState : !btn.classList.contains('open');
    btn.classList.toggle('open', isOpen);
    actions.classList.toggle('open', isOpen);
    if (wrap) wrap.classList.toggle('is-open', isOpen);
    btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    btn.setAttribute('aria-label', isOpen ? t('fab.closeMenu') : t('fab.help'));
    if (isOpen) {
        const tip = document.getElementById('fabWaTooltip');
        if (tip) tip.classList.remove('is-visible');
    }
}

// Let a visitor permanently hide the floating help button for this session.
// It reappears after a reload, so support stays reachable without nagging.
function dismissFab() {
    const wrap = document.getElementById('fabWrap');
    if (wrap) {
        wrap.classList.remove('is-open');
        wrap.classList.add('is-dismissed');
    }
    document.getElementById('fabMainBtn')?.classList.remove('open');
    document.getElementById('fabActions')?.classList.remove('open');
    try { sessionStorage.setItem('gb_fab_dismissed', '1'); } catch (_) { /* optional */ }
}

function restoreFab() {
    const wrap = document.getElementById('fabWrap');
    if (!wrap) return;
    wrap.classList.remove('is-dismissed');
    try { sessionStorage.removeItem('gb_fab_dismissed'); } catch (_) { /* optional */ }
}

(function initFabStack() {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    // Respect a previous dismissal inside this browsing session.
    try {
        if (sessionStorage.getItem('gb_fab_dismissed') === '1') {
            document.getElementById('fabWrap')?.classList.add('is-dismissed');
        }
    } catch (_) { /* optional */ }

    // Close speed-dial on outside click
    document.addEventListener('click', (e) => {
        const wrap = document.getElementById('fabWrap');
        const btn = document.getElementById('fabMainBtn');
        if (!wrap || !btn || !btn.classList.contains('open')) return;
        if (!wrap.contains(e.target)) toggleFab(false);
    });

    // Escape closes the speed-dial before anything else.
    document.addEventListener('keydown', (e) => {
        const btn = document.getElementById('fabMainBtn');
        if (e.key === 'Escape' && btn && btn.classList.contains('open')) {
            toggleFab(false);
            btn.focus({ preventScroll: true });
        }
    });

    // Never float over an open sheet, modal or the chat window.
    const overlayObserver = new MutationObserver(() => {
        const busy = document.body.classList.contains('overlay-open')
            || document.body.classList.contains('gb-chat-open')
            || document.body.classList.contains('drawer-open');
        const wrap = document.getElementById('fabWrap');
        if (wrap) wrap.classList.toggle('is-suspended', busy);
        if (busy) toggleFab(false);
    });
    overlayObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] });

    // Show "Order on WhatsApp" tooltip once per session for 4s
    window.addEventListener('load', () => {
        try {
            if (sessionStorage.getItem('gb_wa_tip_shown')) return;
            sessionStorage.setItem('gb_wa_tip_shown', '1');
            const tip = document.getElementById('fabWaTooltip');
            if (!tip) return;
            setTimeout(() => {
                if (document.body.classList.contains('overlay-open') || document.body.classList.contains('account-dropdown-open')) return;
                if (document.getElementById('fabWrap')?.classList.contains('is-dismissed')) return;
                tip.classList.add('is-visible');
                setTimeout(() => tip.classList.remove('is-visible'), 4000);
            }, 1200);
        } catch (_) { /* ignore storage errors */ }
    }, { once: true });

    // Passive, rAF-throttled scroll listener: show Back-to-top inside stack after 400px
    let fabScrollRaf = 0;
    window.addEventListener('scroll', () => {
        if (fabScrollRaf) return;
        fabScrollRaf = window.requestAnimationFrame(() => {
            fabScrollRaf = 0;
            const y = window.scrollY || window.pageYOffset || 0;
            const topWrap = document.getElementById('scrollTopWrap');
            const topBtn = document.getElementById('scrollTopBtn');
            const show = y > 400;
            if (topWrap) topWrap.hidden = !show;
            if (topBtn) topBtn.classList.toggle('visible', show);
            // Also compact sticky header on scroll > 40px
            const header = document.querySelector('header.nav');
            if (header) header.classList.toggle('is-compact', y > 40);
        });
    }, { passive: true });
})();

// ══════════════════════════════════════════
// LANGUAGE TRANSLATION SYSTEM (Comprehensive)
// ══════════════════════════════════════════
// Translation helper — use for all dynamic strings (toasts, buttons, errors).
// Falls back to English when a key is missing in the active language.
function translationValue(key, vars) {
    if (typeof TRANSLATIONS === 'undefined') return null;
    const active = TRANSLATIONS[currentLang];
    const english = TRANSLATIONS.en;
    let val;
    if (active && Object.prototype.hasOwnProperty.call(active, key)) val = active[key];
    else if (english && Object.prototype.hasOwnProperty.call(english, key)) val = english[key];
    else return null;
    if (val === undefined || val === null) return null;
    val = String(val);
    if (vars) {
        Object.keys(vars).forEach(k => {
            val = val.split('{' + k + '}').join(vars[k] == null ? '' : String(vars[k]));
        });
    }
    return val;
}

function t(key, vars) {
    const val = translationValue(key, vars);
    return val === null ? key : val;
}

function translationVars(el) {
    const raw = el.getAttribute('data-i18n-vars');
    if (!raw) return null;
    try {
        const vars = JSON.parse(raw);
        return vars && typeof vars === 'object' ? vars : null;
    } catch (_) {
        return null;
    }
}

/**
 * Translate text, placeholders, titles and accessible names inside `root`.
 * Scoped so dynamically built surfaces can re-localise themselves without
 * paying for a full-document pass. Plain strings use textContent so translation
 * never destroys an icon; the few dictionary values containing intentional
 * markup retain their existing rich-text behaviour.
 */
function applyTranslations(root) {
    const scope = root && root.querySelectorAll ? root : document;
    const selector = '[data-i18n],[data-i18n-aria-label],[data-i18n-title]';
    const nodes = [];
    if (scope.matches?.(selector)) nodes.push(scope);
    scope.querySelectorAll?.(selector).forEach(el => nodes.push(el));

    nodes.forEach(el => {
        const vars = translationVars(el);
        const key = el.getAttribute('data-i18n');
        if (key) {
            const val = translationValue(key, vars);
            if (val !== null) {
                const tag = (el.tagName || '').toUpperCase();
                if (tag === 'INPUT' || tag === 'TEXTAREA') {
                    if (el.type !== 'submit' && el.type !== 'button') el.placeholder = val;
                } else if (tag === 'OPTION') {
                    el.textContent = val;
                } else if (/<[^>]+>/.test(val)) {
                    el.innerHTML = val;
                } else {
                    el.textContent = val;
                }
            }
        }

        const ariaKey = el.getAttribute('data-i18n-aria-label');
        if (ariaKey) {
            const val = translationValue(ariaKey, vars);
            if (val !== null) el.setAttribute('aria-label', val);
        }
        const titleKey = el.getAttribute('data-i18n-title');
        if (titleKey) {
            const val = translationValue(titleKey, vars);
            if (val !== null) el.setAttribute('title', val);
        }
    });
}

function setLang(lang, options = {}) {
    // Guard: only 'en' or 'hi'. Bootstrap can suppress the toast and defer
    // rendering to its own isolated init step.
    if (lang !== 'en' && lang !== 'hi') lang = 'en';
    const settings = typeof options === 'boolean' ? { silent: options } : (options || {});
    currentLang = lang;
    try { localStorage.setItem('gb_lang', lang); } catch (_) { /* storage is optional */ }

    const langEn = document.getElementById('langEn');
    const langHi = document.getElementById('langHi');
    langEn?.classList.toggle('active', lang === 'en');
    langHi?.classList.toggle('active', lang === 'hi');
    langEn?.setAttribute('aria-pressed', lang === 'en' ? 'true' : 'false');
    langHi?.setAttribute('aria-pressed', lang === 'hi' ? 'true' : 'false');

    const drawerLang = document.getElementById('drawerLangLabel');
    if (drawerLang) drawerLang.textContent = lang === 'hi' ? 'English / हिंदी' : 'हिंदी / EN';

    document.documentElement.setAttribute('lang', lang === 'hi' ? 'hi' : 'en');
    const docTitle = translationValue('doc.title');
    if (docTitle !== null) document.title = docTitle;
    applyTranslations(document);

    if (settings.render !== false) {
        if (typeof renderProducts === 'function') renderProducts();
        if (typeof refreshProductDetailLanguage === 'function') refreshProductDetailLanguage();
        if (typeof renderVendors === 'function') renderVendors();
    }

    if (typeof updateCartUI === 'function') updateCartUI();

    const profileModal = document.getElementById('profileModal');
    if (profileModal?.classList.contains('open')) {
        if (typeof refreshProfileLanguage === 'function') refreshProfileLanguage();
        else if (typeof translateProfileModal === 'function') translateProfileModal();
    }
    if (window.SavedSites && typeof SavedSites.renderAll === 'function') SavedSites.renderAll();

    refreshDrawerLanguage();

    if (!settings.silent) showToast(lang === 'hi' ? t('toast.langChangedHi') : t('toast.langChanged'));
}

// ══════════════════════════════════════════
// OVERLAY MANAGER — ref-counted scroll lock +
// focus return, ESC closes the topmost layer,
// Tab keeps focus trapped inside it.
// ══════════════════════════════════════════
var __overlayCount = 0;
var __overlayFocus = [];
var __overlayScrollY = 0;
var __overlayBodyStyle = null;
function overlayLock() {
    __overlayFocus.push(document.activeElement);
    if (__overlayCount === 0) {
        document.body.classList.add('overlay-open');
        // Fixed positioning prevents iOS Safari from scrolling the page behind
        // a dialog. The exact offset is restored when the last layer closes.
        __overlayScrollY = window.scrollY || window.pageYOffset || 0;
        const body = document.body;
        const gutter = Math.max(0, window.innerWidth - document.documentElement.clientWidth);
        __overlayBodyStyle = {
            position: body.style.position, top: body.style.top, left: body.style.left,
            right: body.style.right, width: body.style.width,
            overflow: body.style.overflow, paddingRight: body.style.paddingRight
        };
        body.style.position = 'fixed';
        body.style.top = -__overlayScrollY + 'px';
        body.style.left = '0';
        body.style.right = '0';
        body.style.width = '100%';
        body.style.overflow = 'hidden';
        if (gutter) body.style.paddingRight = gutter + 'px';
    }
    __overlayCount++;
    // Move keyboard / screen-reader focus into the dialog that just opened.
    // Fields that want the caret (pincode, search) focus themselves after.
    setTimeout(function () {
        const ov = activeOverlayEl();
        if (!ov || ov.contains(document.activeElement)) return;
        const target = ov.querySelector('[data-autofocus]') || ov.querySelector('.modal-box') || ov;
        if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
        try { target.focus({ preventScroll: true }); } catch (_e) {}
    }, 40);
}
function overlayUnlock() {
    if (__overlayCount === 0) return;
    const prev = __overlayFocus.pop();
    __overlayCount--;
    if (__overlayCount === 0) {
        document.body.classList.remove('overlay-open');
        if (__overlayBodyStyle) {
            const body = document.body;
            body.style.position = __overlayBodyStyle.position;
            body.style.top = __overlayBodyStyle.top;
            body.style.left = __overlayBodyStyle.left;
            body.style.right = __overlayBodyStyle.right;
            body.style.width = __overlayBodyStyle.width;
            body.style.overflow = __overlayBodyStyle.overflow;
            body.style.paddingRight = __overlayBodyStyle.paddingRight;
            __overlayBodyStyle = null;
        }
        // Return focus without letting the browser scroll away from the saved
        // page offset, then restore that offset exactly.
        if (prev && document.contains(prev) && typeof prev.focus === 'function') {
            try { prev.focus({ preventScroll: true }); } catch (_e) {}
        }
        window.scrollTo(0, __overlayScrollY);
    }
}

// [element-id, closer] — checked top-most first (reverse paint order).
const OVERLAY_STACK = [
    ['pincodeModal',     () => typeof closePincodeModal   === 'function' && closePincodeModal()],
    ['lb',               () => typeof lbClose             === 'function' && lbClose()],
    ['catalogSidebar',   () => typeof toggleFilterSheet   === 'function' && toggleFilterSheet(false)],
    ['legalModal',       () => typeof closeLegalModal     === 'function' && closeLegalModal()],
    ['compareModal',     () => typeof closeCompareModal   === 'function' && closeCompareModal()],
    ['bulkQuoteModal',   () => typeof closeBulkQuoteModal === 'function' && closeBulkQuoteModal()],
    ['checkoutModal',    () => typeof closeCheckout       === 'function' && closeCheckout()],
    ['adminPortalModal', () => typeof closeAdminPortal    === 'function' && closeAdminPortal()],
    ['gstInvoiceModal',  () => typeof closeGstInvoice     === 'function' && closeGstInvoice()],
    ['invoicePdfModal',  () => typeof closeInvoicePdf     === 'function' && closeInvoicePdf()],
    ['companyProfileModal', () => typeof closeCompanyProfile === 'function' && closeCompanyProfile()],
    ['iosActionSheet',    () => window.GBiOS && typeof GBiOS.closeActionSheet === 'function' && GBiOS.closeActionSheet()],
    ['orderModal',        () => window.GBiOS && typeof GBiOS.closeOrder === 'function' && GBiOS.closeOrder()],
    ['savedEstimatesModal', () => window.GBiOS && typeof GBiOS.closeSavedEstimates === 'function' && GBiOS.closeSavedEstimates()],
    ['productModal',     () => typeof closeProductModal   === 'function' && closeProductModal()],
    ['profileModal',     () => typeof closeProfile        === 'function' && closeProfile()],
    ['authModal',        () => typeof closeAuth           === 'function' && closeAuth()],
    ['trackerModal',     () => typeof closeTrackerModal   === 'function' && closeTrackerModal()],
    ['notificationCenterModal', () => typeof closeNotificationCenter === 'function' && closeNotificationCenter()],
    ['wishlistDrawer',   () => typeof closeWishlistDrawer === 'function' && closeWishlistDrawer()],
    ['cartDrawer',       () => typeof closeCart           === 'function' && closeCart()],
    ['mobileDrawer',     () => typeof toggleDrawer        === 'function' && toggleDrawer()]
];

function activeOverlay() {
    for (let index = OVERLAY_STACK.length - 1; index >= 0; index--) {
        const pair = OVERLAY_STACK[index];
        const el = document.getElementById(pair[0]);
        if (el && el.classList.contains('open')) return pair;
    }
    const dynamic = Array.from(document.querySelectorAll('.modal-overlay.open, .cart-drawer.open, .wishlist-drawer.open, .drawer.open')).pop();
    if (dynamic && dynamic.id) {
        return [dynamic.id, () => {
            const closeBtn = dynamic.querySelector('[data-close-overlay], .modal-close-btn, .cart-close, .wishlist-close, .drawer-close, .close-btn');
            if (closeBtn) closeBtn.click();
            else { dynamic.classList.remove('open'); dynamic.setAttribute('aria-hidden','true'); if (typeof overlayUnlock === 'function') overlayUnlock(); }
        }];
    }
    return null;
}
function activeOverlayEl() {
    const p = activeOverlay();
    return p ? document.getElementById(p[0]) : null;
}

const OVERLAY_FOCUSABLE = 'a[href],button:not([disabled]),textarea:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])';

// Global keyboard: ESC closes topmost, Tab traps focus inside it, Ctrl/Cmd+K search.
document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
        // Topmost dismissible: the account dropdown (not a locked overlay).
        const dd = document.getElementById('userDropdown');
        if (dd && dd.classList.contains('open')) {
            closeUserDropdown();
            const btn = document.getElementById('userMenuBtn');
            // Prefer navbar trigger; on ≤1024 it is hidden — return focus to mobile profile tab.
            if (btn && btn.offsetParent !== null) btn.focus();
            else document.querySelector('.mn-item[onclick*="handleMobileProfile"]')?.focus();
            e.preventDefault();
            return;
        }
        const pair = activeOverlay();
        if (pair) {
            // Unsaved form text? Ask before discarding (GBDialogs, dialogs.js).
            if (window.GBDialogs && pair[0] !== 'gbDialogModal' &&
                GBDialogs.isDirty(document.getElementById(pair[0]))) {
                GBDialogs.requestDismiss(document.getElementById(pair[0]), pair);
                e.preventDefault();
                return;
            }
            pair[1]();
            e.preventDefault();
        }
    } else if (e.key === 'Tab') {
        const ov = activeOverlayEl();
        if (!ov) return;
        const items = Array.prototype.slice.call(ov.querySelectorAll(OVERLAY_FOCUSABLE))
            .filter(item => item.getClientRects?.().length && !item.closest?.('[inert]'));
        if (!items.length) return;
        const first = items[0], last = items[items.length - 1];
        if (!ov.contains(document.activeElement)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
        else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        if (window.SearchEngine && typeof window.SearchEngine.focusSearchInput === 'function') {
            e.preventDefault();
            window.SearchEngine.focusSearchInput();
        }
    }
});

// ══════════════════════════════════════════
// LEGAL & POLICIES MODAL SYSTEM
// ══════════════════════════════════════════
function openLegalModal(tab = 'privacy') {
    switchLegalTab(tab);
    const modal = document.getElementById('legalModal');
    if (modal) {
        modal.classList.add('open');
        overlayLock();
    }
}

function closeLegalModal() {
    const modal = document.getElementById('legalModal');
    if (modal) {
        modal.classList.remove('open');
        overlayUnlock();
    }
}

function switchLegalTab(tab) {
    const tabs = ['privacy', 'terms', 'shipping', 'quality'];
    tabs.forEach(t => {
        const cap = t.charAt(0).toUpperCase() + t.slice(1);
        const tabBtn = document.getElementById('legalTab' + cap);
        const content = document.getElementById('legalContent' + cap);
        if (tabBtn) tabBtn.classList.toggle('active', t === tab);
        if (content) content.classList.toggle('active', t === tab);
    });
}

// ══════════════════════════════════════════
// LIGHTBOX
// ══════════════════════════════════════════
function lbOpen(src, caption) {
    const lb = document.getElementById('lb');
    const img = document.getElementById('lbImg');
    const cap = document.getElementById('lbCap');
    if (!lb || !img) return;
    img.src = src;
    img.alt = caption || '';
    if (cap) cap.textContent = caption || '';
    lb.classList.add('open');
    overlayLock();
}

function lbClose(e) {
    if (!e || e.target.id === 'lb' || e.target.classList.contains('lb-close')) {
        document.getElementById('lb')?.classList.remove('open');
        overlayUnlock();
    }
}

// ══════════════════════════════════════════
// SCROLL REVEAL (Intersection Observer)
// ══════════════════════════════════════════
function initScrollReveal() {
    const revealObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('fade-in');
                observer.unobserve(entry.target);
            }
        });
    }, { root: null, rootMargin: '0px', threshold: 0.12 });

    document.querySelectorAll('.sec, .cat-card, .product-card, .quality-card, .brick-detail-card, .vendor-card')
        .forEach(el => revealObserver.observe(el));
}

// ══════════════════════════════════════════
// TOUCH SWIPE (for mobile carousels etc.)
// ══════════════════════════════════════════
function initTouchSwipe() {
    // Reserved for future carousel/swipe gestures
}
