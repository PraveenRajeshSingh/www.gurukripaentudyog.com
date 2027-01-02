'use strict';
// ══════════════════════════════════════════
// UI SYSTEM
// ══════════════════════════════════════════

// ══════════════════════════════════════════
// TOAST NOTIFICATIONS
// ══════════════════════════════════════════
function _escapeToastText(value) {
    return String(value ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}
function showToast(msg, type = '') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<span>${_escapeToastText(msg)}</span><button class="toast-close" type="button" aria-label="Close" onclick="this.parentElement.remove()">✕</button>`;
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


function initNavMoreMenu() {
    const wrap = document.getElementById('navMoreWrap');
    const btn = document.getElementById('navMoreBtn');
    const menu = document.getElementById('navMoreMenu');
    if (!wrap || !btn || !menu || btn.dataset.bound === '1') return;
    btn.dataset.bound = '1';
    const close = () => {
        wrap.classList.remove('open');
        btn.setAttribute('aria-expanded', 'false');
        menu.hidden = true;
    };
    const open = () => {
        menu.hidden = false;
        wrap.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
    };
    btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (wrap.classList.contains('open')) close(); else open();
    });
    menu.addEventListener('click', (e) => {
        const t = e.target;
        if (t && t.closest && t.closest('a,button')) close();
    });
    document.addEventListener('click', (e) => {
        if (!wrap.classList.contains('open')) return;
        if (!wrap.contains(e.target)) close();
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && wrap.classList.contains('open')) { close(); btn.focus({ preventScroll: true }); }
    });
    window.addEventListener('resize', () => { if (window.innerWidth < 900) close(); }, { passive: true });
    close();
}

function initImageFallbacks() {
    const FALLBACK = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600"><rect width="800" height="600" fill="#eef2f6"/><g fill="none" stroke="#98a7b5" stroke-width="2"><rect x="260" y="200" width="280" height="190" rx="12"/><circle cx="320" cy="255" r="22"/><path d="M290 360l70-78 52 54 34-34 64 58"/></g><text x="400" y="438" text-anchor="middle" font-family="Arial, sans-serif" font-size="24" fill="#6b7a87">Image unavailable</text></svg>');
    const apply = (img) => {
        if (!img || img.__gbImgFallback) return;
        // Live Google Maps photos are rendered only by google-gallery.js, which
        // hides broken cards or falls back to the local gallery instead.
        if (img.closest && img.closest('.gg-live, .gg-viewer')) return;
        img.__gbImgFallback = true;
        img.addEventListener('error', function () {
            if (img.dataset.fallbackApplied === '1') return;
            img.dataset.fallbackApplied = '1';
            img.removeAttribute('srcset');
            img.src = FALLBACK;
            img.classList.add('img-fallback');
        }, { passive: true });
        if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) {
            // broken before handler attached
            img.dispatchEvent(new Event('error'));
        }
    };
    document.querySelectorAll('img').forEach(apply);
    const obs = new MutationObserver((mutations) => {
        mutations.forEach((m) => {
            (m.addedNodes || []).forEach((node) => {
                if (!node) return;
                if (node.tagName === 'IMG') apply(node);
                if (node.querySelectorAll) node.querySelectorAll('img').forEach(apply);
            });
        });
    });
    try { obs.observe(document.body, { childList: true, subtree: true }); } catch (_) {}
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

let _drawerToggleTs = 0;
let _drawerToggling = false;
function toggleDrawer(options = {}) {
    const d = document.getElementById('mobileDrawer');
    const o = document.getElementById('drawerOverlay');
    const trigger = document.getElementById('navToggle') || document.querySelector('[aria-controls="mobileDrawer"]');
    if (!d) return;
    const settings = typeof options === 'boolean' ? { open: options } : (options || {});
    const isOpen = typeof settings.open === 'boolean' ? settings.open : !d.classList.contains('open');
    if (isOpen === d.classList.contains('open')) { _drawerToggling = false; return; }
    if (isOpen && typeof closeAllPopups === 'function') closeAllPopups('mobileDrawer');
    // Prevent double-toggle when inline onclick and a JS listener both fire for the same user action.
    if (!settings.force && _drawerToggling) return;
    _drawerToggling = true;
    _drawerToggleTs = Date.now();
    try {
        d.classList.toggle('open', isOpen);
        if (o) o.classList.toggle('open', isOpen);
        if (trigger) {
            trigger.classList.toggle('open', isOpen);
            trigger.classList.toggle('is-open', isOpen);
            trigger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
            trigger.setAttribute('aria-label', isOpen ? t('nav.closeMenu') : t('nav.openMenu'));
        }
        document.body.classList.toggle('drawer-open', isOpen);
        d.setAttribute('aria-hidden', isOpen ? 'false' : 'true');
        if (isOpen) {
            _drawerAfterClose = null;
            d.removeAttribute('inert');
            if (typeof overlayLock === 'function') overlayLock();
            pushDrawerHistory();
            setTimeout(() => {
                const first = d.querySelector('.drawer-close, .drawer-link, button:not([disabled]), a[href]');
                if (first && typeof first.focus === 'function') first.focus({ preventScroll: true });
            }, 120);
        } else {
            d.setAttribute('inert', '');
            if (typeof overlayUnlock === 'function') overlayUnlock();
            if (_drawerHistoryOpen) {
                _drawerHistoryOpen = false;
                // Clear the back-button marker without navigating history: a real
                // history.back() fires dialogs.js's popstate closer, which would
                // immediately close the overlay opened by this drawer action.
                if (window.history?.replaceState && window.history?.state?.gbDrawerOpen) {
                    try {
                        const next = Object.assign({}, window.history.state);
                        delete next.gbDrawerOpen;
                        window.history.replaceState(next, '', window.location.href);
                    } catch (_) {}
                }
            }
            runDrawerAfterClose();
            if (trigger && typeof trigger.focus === 'function') {
                setTimeout(() => { try { trigger.focus({ preventScroll: true }); } catch (_) {} }, 0);
            }
        }
    } catch (err) {
        console.error('[GBI] toggleDrawer error:', err);
    } finally {
        if (o) o.setAttribute('aria-hidden', isOpen ? 'false' : 'true');
        _drawerToggling = false;
    }
}
window.toggleDrawer = toggleDrawer;
window.closeDrawerThen = closeDrawerThen;
window.closeDrawerAndNavigate = closeDrawerAndNavigate;

// Defensive binding: ensures hamburger works even if inline onclick is missed/blocked.
function bindHamburgerToggle(){
  const btn = document.getElementById('navToggle') || document.querySelector('[aria-controls="mobileDrawer"]');
  if (!btn || btn.__gbDrawerBound) return;
  btn.__gbDrawerBound = true;
  // Avoid double-fire when inline onclick already calls toggleDrawer().
  const inline = (btn.getAttribute('onclick') || '');
  if (inline.includes('toggleDrawer')) return;
  btn.addEventListener('click', function(e){
    e.preventDefault();
    toggleDrawer();
  });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindHamburgerToggle);
else bindHamburgerToggle();

// currentLang is declared in state.js; do not redeclare here (causes SyntaxError).
function getPreferredLang() {
    try {
        const saved = localStorage.getItem('gb_lang');
        if (saved === 'en' || saved === 'hi') return saved;
    } catch (_) { }
    return navigator.language && navigator.language.startsWith('hi') ? 'hi' : 'en';
}
try { if (typeof currentLang === 'undefined' || !currentLang) { currentLang = getPreferredLang(); } } catch (_) { window.currentLang = getPreferredLang(); }

function toggleLang() {
    setLang(currentLang === 'hi' ? 'en' : 'hi');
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
    // Match mobile-fixes: #navUserMenu hidden <=1024px — use bottom sheet there.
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
    const selector = '[data-i18n],[data-i18n-aria-label],[data-i18n-title],[data-i18n-placeholder]';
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

window.setLang = setLang;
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
    const drawerLangEn = document.getElementById('drawerLangEn');
    const drawerLangHi = document.getElementById('drawerLangHi');
    drawerLangEn?.classList.toggle('active', lang === 'en');
    drawerLangHi?.classList.toggle('active', lang === 'hi');
    drawerLangEn?.setAttribute('aria-pressed', lang === 'en' ? 'true' : 'false');
    drawerLangHi?.setAttribute('aria-pressed', lang === 'hi' ? 'true' : 'false');

    const drawerLang = document.getElementById('drawerLangLabel');
    if (drawerLang) drawerLang.textContent = lang === 'hi' ? t('lang.switchToHindi') : t('lang.switchToEnglish');

    document.documentElement.setAttribute('lang', lang === 'hi' ? 'hi' : 'en');
    const docTitle = translationValue('doc.title');
    if (docTitle !== null) document.title = docTitle;
    applyTranslations(document);
    if (window.GBGoogleGallery && typeof window.GBGoogleGallery.refreshLanguage === 'function') {
        try { window.GBGoogleGallery.refreshLanguage(); } catch (_) { /* gallery refresh is optional */ }
    }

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
    if (typeof refreshChatbotLanguage === 'function') refreshChatbotLanguage();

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
function hasOpenOverlayLayers() {
    try {
        return !!document.querySelector('.modal-overlay.open, .cart-drawer.open, .cart-overlay.open, .drawer.open, .wishlist-drawer.open, #searchOverlay.open, .filter-sheet.open, .filter-sheet-backdrop.open, #lb.open, .gg-viewer.open');
    } catch (_) { return false; }
}
function _clearOverlayScrollLockStyles() {
    const y = __overlayScrollY;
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
    } else {
        document.body.style.position = '';
        document.body.style.top = '';
        document.body.style.left = '';
        document.body.style.right = '';
        document.body.style.width = '';
        document.body.style.overflow = '';
        document.body.style.paddingRight = '';
    }
    __overlayScrollY = 0;
    if (y) window.scrollTo(0, y);
}
function syncOverlayScrollLock() {
    try {
        const open = hasOpenOverlayLayers();
        if (open) {
            if (!__overlayBodyStyle && !document.body.classList.contains('overlay-open')) {
                __overlayCount = Math.max(1, __overlayCount);
                // don't steal scroll position if unknown; just ensure class removal not needed
            } else if (!__overlayBodyStyle && document.body.classList.contains('overlay-open')) {
                // stuck state: no style snapshot but class set
                __overlayCount = Math.max(1, __overlayCount);
            }
        } else {
            __overlayCount = 0;
            __overlayFocus = [];
            if (__overlayBodyStyle || document.body.classList.contains('overlay-open') || document.body.style.position === 'fixed' || document.body.style.overflow === 'hidden') {
                _clearOverlayScrollLockStyles();
            } else {
                document.body.classList.remove('overlay-open','drawer-open','cart-open');
            }
        }
    } catch (_) {}
}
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
    if (__overlayCount <= 0) { syncOverlayScrollLock(); return; }
    const prev = __overlayFocus.pop();
    __overlayCount--;
    if (__overlayCount <= 0) {
        __overlayCount = 0;
        if (hasOpenOverlayLayers()) {
            __overlayCount = 1; // keep lock for still-open layer
        } else {
            _clearOverlayScrollLockStyles();
        }
    }
    // Return focus without letting the browser scroll away.
    if (prev && document.contains && document.contains(prev) && typeof prev.focus === 'function') {
        try { prev.focus({ preventScroll: true }); } catch (_e) {}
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
    ['searchOverlay', () => typeof closeSearchOverlay === 'function' && closeSearchOverlay()],
    ['wishlistDrawer',   () => typeof closeWishlistDrawer === 'function' && closeWishlistDrawer()],
    ['cartDrawer',       () => typeof closeCart           === 'function' && closeCart()],
    ['mobileDrawer',     () => typeof toggleDrawer        === 'function' && toggleDrawer()],
    ['ggViewer',         () => !!(window.GBGoogleGallery && typeof window.GBGoogleGallery.closeViewer === 'function' && window.GBGoogleGallery.closeViewer())]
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
        // Chatbot widget (floating, not in modal overlay stack)
        const chatWrap = document.getElementById('chatbotWrap');
        const chatBox = document.getElementById('chatbotBox');
        if (chatWrap && chatBox && chatBox.classList.contains('open')) {
            e.preventDefault();
            if (typeof toggleChatbot === 'function') toggleChatbot(false);
            return;
        }
        // Topmost dismissible: the account dropdown (not a locked overlay).
        const dd = document.getElementById('userDropdown');
        if (dd && dd.classList.contains('open')) {
            closeUserDropdown();
            const btn = document.getElementById('userMenuBtn');
            // Prefer navbar trigger; on <=1024 it is hidden — return focus to mobile profile tab.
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
            return;
        }
        // Floating "Your enquiry" dock: ESC dismisses only the dock, never the cart.
        const enquiryDock = document.getElementById('catalogEnquiryDock');
        if (enquiryDock && !enquiryDock.hidden && typeof dismissEnquiryDock === 'function') {
            dismissEnquiryDock();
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

// Outside-click dismisses the floating enquiry popup without touching cart items.
document.addEventListener('click', function (e) {
    const dock = document.getElementById('catalogEnquiryDock');
    if (!dock || dock.hidden || typeof dismissEnquiryDock !== 'function') return;
    if (activeOverlay()) return;
    if (dock.contains(e.target)) return;
    if (e.target.closest && e.target.closest('[data-add-to-cart], .product-add-btn, .add-cart-btn, #pdAddBtn')) return;
    dismissEnquiryDock();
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

/* Contact section: dynamic channels, status, map lazy-load, topic prefill */
function initContactSection() {
    const root = document.querySelector('[data-contact-root]') || document.getElementById('contact');
    if (!root || root.dataset.contactReady === 'true') return;
    root.dataset.contactReady = 'true';

    const channels = Array.from(root.querySelectorAll('[data-contact-channel]'));
    const labelEl = document.getElementById('contactActionLabel');
    const valueEl = document.getElementById('contactActionValue');
    const noteEl = document.getElementById('contactActionNote');
    const primary = document.getElementById('contactPrimaryAction');
    const copyBtn = document.getElementById('contactCopyAction');
    const formNote = document.getElementById('contactFormNoteText');
    const statusPill = document.getElementById('contactStatusPill');
    const statusText = root.querySelector('[data-contact-status-text]');
    const subjectEl = document.getElementById('cSubject');
    const messageEl = document.getElementById('cMessage');
    const topicBtns = Array.from(root.querySelectorAll('[data-contact-topic]'));
    const mapFrame = document.getElementById('contactMapFrame');
    const mapLoading = document.getElementById('contactMapLoading');
    const dirLink = document.getElementById('contactDirectionsLink');
    const mapsLink = document.getElementById('contactOpenMapsLink');
    const mapTitle = document.getElementById('contactMapTitle');
    const mapAddr = document.getElementById('contactMapAddress');
    const mapCoords = document.getElementById('contactMapCoords');
    const locationCards = Array.from(root.querySelectorAll('[data-map-lat][data-map-lng]'));

    const phoneDisplay = '+91 91989 23230';
    const phoneTel = '+919198923230';
    const waNumber = '919198923230';
    const email = 'info@gurukripaentudyog.com';
    const address = 'Newada, Jalalpur-Chavri Road, Jalalpur, Jaunpur (UP) - 222001';

    const getLang = () => {
        const lang = (typeof currentLang !== 'undefined' && currentLang) ? currentLang : (document.documentElement.lang || 'en');
        return String(lang).toLowerCase().startsWith('hi') ? 'hi' : 'en';
    };
    const copy = () => {
        const hi = getLang() === 'hi';
        return {
            open: hi ? 'अभी खुला है' : 'Open now',
            closed: hi ? 'अभी बंद है' : 'Closed now',
            opensAt: hi ? 'सोम-शनि, सुबह 8:00 बजे खुलेगा' : 'Opens Mon-Sat, 8:00 AM',
            openNowNote: hi ? 'त्वरित जवाब के लिए कॉल या WhatsApp करें।' : 'Call or WhatsApp now for a quick response.',
            closedNote: hi ? 'अभी संदेश भेजें, हम काम के समय जवाब देंगे।' : 'Send a message now and we will reply during business hours.',
            whatsapp: 'WhatsApp',
            call: hi ? 'फ़ोन' : 'Phone',
            visit: hi ? 'पता' : 'Address',
            waNote: hi ? 'तेज़ कोट के लिए मात्रा, ईंट का प्रकार और डिलीवरी स्थान लिखें।' : 'Share quantity, brick type and delivery location for a fast quote.',
            callNote: hi ? 'तुरंत ऑर्डर, उपलब्धता या डिस्पैच के लिए कॉल करें।' : 'Call for urgent orders, availability, or dispatch.',
            visitNote: hi ? 'स्टॉक, लाइव रेट और डिस्पैच योजना के लिए भट्ठे पर आएं।' : 'Visit the kiln for stock confirmation, live rates, and dispatch planning.',
            chat: hi ? 'WhatsApp चैट' : 'Chat',
            callBtn: hi ? 'कॉल करें' : 'Call',
            directions: hi ? 'दिशा देखें' : 'Directions',
            copyNumber: hi ? 'नंबर कॉपी' : 'Copy',
            copyAddress: hi ? 'पता कॉपी' : 'Copy',
            copied: hi ? 'कॉपी हो गया' : 'Copied',
            copyFail: hi ? 'कॉपी नहीं हुआ' : 'Could not copy',
            topicHint: hi ? 'सुझाव: संदेश भरने के लिए विषय चुनें।' : 'Tip: select a quick topic to prefill your message.',
            topics: {
                quote: hi ? 'मुझे ईंट का रेट चाहिए। मात्रा: ____ | ईंट का प्रकार: ____ | डिलीवरी स्थान: ____' : 'I need a brick rate quote. Quantity: ____ | Brick type: ____ | Delivery location: ____',
                bulk: hi ? 'मुझे बल्क ऑर्डर कोट चाहिए। मात्रा: ____ | ईंट का प्रकार: ____ | साइट स्थान: ____' : 'I need a bulk order quote. Quantity: ____ | Brick type: ____ | Site location: ____',
                delivery: hi ? 'मुझे डिलीवरी उपलब्धता/चार्ज जानना है। डिलीवरी स्थान: ____ | मात्रा: ____' : 'I want to know delivery availability and charges. Delivery location: ____ | Quantity: ____',
                product: hi ? 'मुझे उत्पाद जानकारी चाहिए। ईंट प्रकार/ग्रेड: ____ | उपयोग: ____' : 'I need product details. Brick type/grade: ____ | Usage: ____'
            }
        };
    };

    const businessOpen = () => {
        const now = new Date();
        const day = now.getDay(); // 0 Sun ... 6 Sat
        const mins = now.getHours() * 60 + now.getMinutes();
        const open = 8 * 60;
        const close = 18 * 60;
        return day >= 1 && day <= 6 && mins >= open && mins < close;
    };

    const refreshStatus = () => {
        if (!statusPill || !statusText) return;
        const t = copy();
        const isOpen = businessOpen();
        statusPill.classList.toggle('is-open', isOpen);
        statusPill.classList.toggle('is-closed', !isOpen);
        statusText.textContent = isOpen ? (t.open + ' · ' + t.openNowNote) : (t.closed + ' · ' + t.closedNote);
    };

    let activeChannel = 'whatsapp';
    let activeTopic = 'quote';

    const waLink = () => {
        const t = copy();
        const topicText = (t.topics[activeTopic] || t.topics.quote || '').trim();
        const text = encodeURIComponent('Namaste! I have an enquiry about Gurukripa bricks.\n' + topicText);
        return 'https://wa.me/' + waNumber + '?text=' + text;
    };

    const setChannel = (name) => {
        activeChannel = name;
        const t = copy();
        channels.forEach((btn) => {
            const active = btn.dataset.contactChannel === name;
            btn.classList.toggle('is-active', active);
            btn.setAttribute('aria-selected', active ? 'true' : 'false');
            btn.tabIndex = active ? 0 : -1;
        });
        if (!primary || !labelEl || !valueEl || !noteEl || !copyBtn) return;

        if (name === 'call') {
            labelEl.textContent = t.call;
            valueEl.textContent = phoneDisplay;
            noteEl.textContent = t.callNote;
            primary.href = 'tel:' + phoneTel;
            primary.removeAttribute('target');
            primary.removeAttribute('rel');
            primary.textContent = t.callBtn;
            copyBtn.dataset.copyValue = phoneDisplay;
            copyBtn.textContent = t.copyNumber;
            copyBtn.style.display = '';
        } else if (name === 'visit') {
            labelEl.textContent = t.visit;
            valueEl.textContent = address;
            noteEl.textContent = t.visitNote;
            primary.href = dirLink ? dirLink.href : 'https://www.google.com/maps/dir/?api=1&destination=25.6041031,82.7939421';
            primary.target = '_blank';
            primary.rel = 'noopener';
            primary.textContent = t.directions;
            copyBtn.dataset.copyValue = address;
            copyBtn.textContent = t.copyAddress;
            copyBtn.style.display = '';
        } else {
            labelEl.textContent = t.whatsapp;
            valueEl.textContent = phoneDisplay;
            noteEl.textContent = t.waNote;
            primary.href = waLink();
            primary.target = '_blank';
            primary.rel = 'noopener';
            primary.textContent = t.chat;
            copyBtn.dataset.copyValue = phoneDisplay;
            copyBtn.textContent = t.copyNumber;
            copyBtn.style.display = '';
        }
    };

    const applyTopic = (topic, userInitiated) => {
        activeTopic = topic;
        const t = copy();
        topicBtns.forEach((btn) => {
            const active = btn.dataset.contactTopic === topic;
            btn.classList.toggle('is-active', active);
            btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
        const btn = topicBtns.find((b) => b.dataset.contactTopic === topic) || topicBtns[0];
        if (btn) {
            if (subjectEl && btn.dataset.subject) subjectEl.value = btn.dataset.subject;
            if (messageEl && typeof btn.dataset.message === 'string') {
                const current = messageEl.value.trim();
                const known = new Set(Object.values(copy().topics).map(v => v.trim()));
                // also allow other language values
                ['I need a brick rate quote. Quantity: ____ | Brick type: ____ | Delivery location: ____','I need a bulk order quote. Quantity: ____ | Brick type: ____ | Site location: ____','I want to know delivery availability and charges. Delivery location: ____ | Quantity: ____','I need product details. Brick type/grade: ____ | Usage: ____','Mujhe rate quote chahiye. Quantity: ____ | Brick type: ____ | Delivery location: ____','Mujhe bulk order quote chahiye. Quantity: ____ | Brick type: ____ | Site location: ____','Delivery availability/charge janna hai. Delivery location: ____ | Quantity: ____','Product details chahiye. Brick type/grade: ____ | Use: ____'].forEach(v=>known.add(v));
                if (!current || known.has(current)) messageEl.value = t.topics[topic] || btn.dataset.message;
            }
            if (formNote) formNote.textContent = (t.topicHint);
        }
        if (activeChannel === 'whatsapp') setChannel('whatsapp');
        if (userInitiated && messageEl) {
            messageEl.focus({ preventScroll: true });
        }
    };

    channels.forEach((btn) => {
        btn.addEventListener('click', () => setChannel(btn.dataset.contactChannel || 'whatsapp'));
        btn.addEventListener('keydown', (e) => {
            if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
            e.preventDefault();
            const idx = channels.indexOf(btn);
            const next = e.key === 'ArrowDown' ? channels[(idx + 1) % channels.length] : channels[(idx - 1 + channels.length) % channels.length];
            next.focus();
            next.click();
        });
    });

    if (copyBtn) {
        copyBtn.addEventListener('click', async () => {
            const text = copyBtn.dataset.copyValue || phoneDisplay;
            const t = copy();
            try {
                await navigator.clipboard.writeText(text);
                showToast(t.copied + ': ' + text, 'success');
            } catch (_) {
                const ta = document.createElement('textarea');
                ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
                document.body.appendChild(ta); ta.select();
                try { document.execCommand('copy'); showToast(t.copied + ': ' + text, 'success'); }
                catch (err) { showToast(t.copyFail, 'error'); }
                document.body.removeChild(ta);
            }
        });
    }

    topicBtns.forEach((btn) => btn.addEventListener('click', () => applyTopic(btn.dataset.contactTopic || 'quote', true)));

    // Map lazy load + location switching
    const loadMap = (src) => {
        if (!mapFrame) return;
        const next = src || mapFrame.dataset.src;
        if (!next) return;
        if (mapFrame.getAttribute('src') !== next) {
            if (mapLoading) mapLoading.style.display = 'flex';
            mapFrame.addEventListener('load', () => { if (mapLoading) mapLoading.style.display = 'none'; }, { once: true });
            mapFrame.setAttribute('src', next);
        } else if (mapLoading) {
            mapLoading.style.display = 'none';
        }
    };

    const setLocation = (card) => {
        if (!card) return;
        locationCards.forEach((c) => c.classList.toggle('is-active', c === card));
        const lat = card.dataset.mapLat;
        const lng = card.dataset.mapLng;
        const title = card.dataset.mapTitle || 'Gurukripa Bricks';
        const addr = card.dataset.mapAddress || address;
        const place = card.dataset.mapPlace || 'Guru+Kripa+Eant+Udyog,+Newada,+Jalalpur,+Jaunpur';
        if (mapTitle) mapTitle.textContent = title;
        if (mapAddr) mapAddr.textContent = addr;
        if (mapCoords) mapCoords.textContent = Number(lat).toFixed(4) + '° N, ' + Number(lng).toFixed(4) + '° E';
        const embed = 'https://maps.google.com/maps?q=' + encodeURIComponent(lat + ',' + lng) + '&z=16&output=embed';
        const dir = 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(lat + ',' + lng);
        const open = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(lat + ',' + lng);
        if (mapFrame) mapFrame.dataset.src = embed;
        if (dirLink) dirLink.href = dir;
        if (mapsLink) mapsLink.href = open;
        loadMap(embed);
        if (activeChannel === 'visit') setChannel('visit');
    };

    locationCards.forEach((card) => card.addEventListener('click', () => setLocation(card)));

    // Lazy-load map when contact section is near viewport
    if (mapFrame) {
        const triggerLoad = () => loadMap(mapFrame.dataset.src);
        if ('IntersectionObserver' in window) {
            const io = new IntersectionObserver((entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) { triggerLoad(); io.disconnect(); }
                });
            }, { rootMargin: '200px 0px' });
            io.observe(root);
        } else {
            triggerLoad();
        }
    }

    document.addEventListener('languageChanged', () => {
        refreshStatus();
        setChannel(activeChannel);
        applyTopic(activeTopic, false);
    });

    refreshStatus();
    setChannel(activeChannel);
    applyTopic(activeTopic, false);
    if (locationCards.length) {
        // mark first active without forcing iframe reload twice (already lazy)
        locationCards.forEach((c, i) => c.classList.toggle('is-active', i === 0));
    }
    // Refresh open/closed status periodically
    setInterval(refreshStatus, 60000);
}

/* Smart Construction Studio UI: live summary, presets, dynamic status (non-breaking) */
function initCalcStudioUI() {
    const section = document.getElementById('calculator');
    if (!section || section.dataset.calcUiReady === 'true') return;
    section.dataset.calcUiReady = 'true';

    const $ = (id) => document.getElementById(id);
    const modeLabels = { wall: 'Wall / Brick', house: 'Full Building', boundary: 'Boundary Wall' };
    const modeBadge = { wall: 'Wall estimate', house: 'Building estimate', boundary: 'Boundary estimate' };
    const getMode = () => (typeof currentCalcTab !== 'undefined' && currentCalcTab) ? currentCalcTab : 'wall';
    const getUnit = () => ($('calcUnit') && $('calcUnit').value) === 'm' ? 'm' : 'ft';
    const fmtRate = (v) => {
        const n = Number(v);
        return Number.isFinite(n) && n > 0 ? ('₹' + (Math.round(n * 100) / 100) + ' / pc') : '—';
    };
    const setStatus = (text, state) => {
        const el = $('calcLiveStatus');
        if (!el) return;
        el.textContent = text;
        el.dataset.state = state || 'ready';
    };
    const updateSummary = () => {
        const mode = getMode();
        const unit = getUnit();
        const areaUnit = unit === 'm' ? 'sq m' : 'sq ft';
        const badge = $('calcLiveModeBadge');
        const modeEl = $('calcLiveMode');
        const sizeEl = $('calcLiveSize');
        const rateEl = $('calcLiveRate');
        if (badge) badge.textContent = modeBadge[mode] || modeBadge.wall;
        if (modeEl) modeEl.textContent = modeLabels[mode] || modeLabels.wall;

        let size = '—';
        let rate = '—';
        if (mode === 'house') {
            const area = $('houseArea')?.value || '0';
            const floors = $('houseFloors')?.value || '1';
            size = area + ' ' + areaUnit + ' × ' + floors + ' floor' + (String(floors) === '1' ? '' : 's');
            rate = fmtRate($('houseRate')?.value);
        } else if (mode === 'boundary') {
            const len = $('boundaryLength')?.value || '0';
            const ht = $('boundaryHeight')?.value || '0';
            size = len + ' × ' + ht + ' ' + unit;
            rate = fmtRate(typeof GB_CONFIG !== 'undefined' ? GB_CONFIG.boundaryRatePerPc : 7.05);
        } else {
            const len = $('calcLength')?.value || '0';
            const ht = $('calcHeight')?.value || '0';
            const th = $('calcThickness')?.value || '9';
            size = len + ' × ' + ht + ' ' + unit + ' · ' + th + '″ thick';
            rate = fmtRate($('calcRate')?.value);
        }
        if (sizeEl) sizeEl.textContent = size;
        if (rateEl) rateEl.textContent = rate;
    };

    const syncAfterModeChange = () => {
        updateSummary();
        // renderEmpty() is called by switchCalcTab; keep status aligned.
        setStatus('Ready to calculate', 'ready');
        // Show preview for wall/boundary default dimensions by doing a silent non-saving calc.
        const mode = getMode();
        if ((mode === 'wall' || mode === 'boundary') && typeof runEstimate === 'function') {
            window.requestAnimationFrame(() => {
                try { runEstimate(false); setStatus('Live preview updated', 'live'); } catch (_) { /* no-op */ }
            });
        }
    };

    // Quick presets (set values only; user can adjust then calculate)
    const presets = {
        'room-wall': () => { if (typeof switchCalcTab === 'function') switchCalcTab('wall'); setValSafe('calcLength', 12); setValSafe('calcHeight', 10); setValSafe('calcThickness', '9'); setValSafe('calcOpenings', 0); },
        'small-room': () => { if (typeof switchCalcTab === 'function') switchCalcTab('wall'); setValSafe('calcLength', 40); setValSafe('calcHeight', 10); setValSafe('calcThickness', '9'); setValSafe('calcOpenings', 25); },
        'house-1000': () => { if (typeof switchCalcTab === 'function') switchCalcTab('house'); setValSafe('houseArea', 1000); setValSafe('houseFloors', '2'); setValSafe('houseBrickRate', '7.05'); setValSafe('houseRate', 7.05); },
        'boundary-150': () => { if (typeof switchCalcTab === 'function') switchCalcTab('boundary'); setValSafe('boundaryLength', 150); setValSafe('boundaryHeight', 6); }
    };
    function setValSafe(id, val) { const el = $(id); if (el) el.value = String(val); }

    section.querySelectorAll('[data-calc-preset]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const key = btn.dataset.calcPreset;
            if (presets[key]) presets[key]();
            section.querySelectorAll('[data-calc-preset]').forEach(b => b.classList.toggle('is-active', b === btn));
            updateSummary();
            setStatus('Preset applied - adjust values or calculate', 'ready');
            if (typeof onCalcUnitChange === 'function') onCalcUnitChange();
        });
    });

    // Live summary updates on input changes (no auto-recalc of stored result)
    section.querySelectorAll('input, select').forEach((el) => {
        el.addEventListener('input', () => { updateSummary(); if (el.id !== 'pincodeInput') setStatus('Values updated', 'editing'); });
        el.addEventListener('change', () => { updateSummary(); if (el.id !== 'pincodeInput') setStatus('Values updated', 'editing'); });
    });

    // Wrap key calculator actions to keep status dynamic without changing their logic
    if (typeof window.runEstimate === 'function' && !window.__calcUiRunEstimateWrapped) {
        const orig = window.runEstimate;
        window.runEstimate = function(save = true) {
            const before = (typeof lastEstimateResult !== 'undefined') ? lastEstimateResult : null;
            const ret = orig.apply(this, arguments);
            const after = (typeof lastEstimateResult !== 'undefined') ? lastEstimateResult : null;
            updateSummary();
            if (after && after !== before) {
                setStatus(save ? 'Estimate calculated' : 'Live preview updated', 'done');
            } else if (!after) {
                setStatus('Check highlighted inputs', 'error');
            }
            return ret;
        };
        window.__calcUiRunEstimateWrapped = true;
    }
    if (typeof window.switchCalcTab === 'function' && !window.__calcUiSwitchWrapped) {
        const origSwitch = window.switchCalcTab;
        window.switchCalcTab = function(tab) {
            const ret = origSwitch.apply(this, arguments);
            syncAfterModeChange();
            return ret;
        };
        window.__calcUiSwitchWrapped = true;
    }
    if (typeof window.resetCalc === 'function' && !window.__calcUiResetWrapped) {
        const origReset = window.resetCalc;
        window.resetCalc = function() {
            // resetCalc shows a confirmation dialog in some environments; only update status when it actually resets.
            const hadResult = (typeof lastEstimateResult !== 'undefined') ? lastEstimateResult : null;
            const ret = origReset.apply(this, arguments);
            // Defer check: if confirmed, renderEmpty() clears lastEstimateResult and empties results.
            setTimeout(() => {
                updateSummary();
                const res = (typeof lastEstimateResult !== 'undefined') ? lastEstimateResult : null;
                const body = document.getElementById('calcResultsBody');
                const empty = !!(body && body.querySelector('.studio-empty'));
                if (!res && empty && hadResult !== null) setStatus('Defaults restored', 'ready');
                else if (!res && empty) setStatus('Ready to calculate', 'ready');
            }, 0);
            return ret;
        };
        window.__calcUiResetWrapped = true;
    }

    // Initial state
    updateSummary();
    setStatus('Ready to calculate', 'ready');
    syncAfterModeChange();
}

/* Factory gallery: dynamic featured image + thumbs + autoplay */
function initFactoryGallery() {
    const root = document.querySelector('[data-factory-gallery]');
    if (!root || root.dataset.ready === 'true') return;
    root.dataset.ready = 'true';

    const items = Array.from(root.querySelectorAll('[data-gallery-item]'));
    const main = root.querySelector('[data-gallery-main]');
    const caption = root.querySelector('[data-gallery-caption]');
    const current = root.querySelector('[data-gallery-current]');
    const total = root.querySelector('[data-gallery-total]');
    const progress = root.querySelector('[data-gallery-progress]');
    const openBtn = root.querySelector('[data-gallery-open]');
    const prevBtn = root.querySelector('[data-gallery-prev]');
    const nextBtn = root.querySelector('[data-gallery-next]');
    const toggleBtn = root.querySelector('[data-gallery-toggle]');
    if (!items.length || !main) return;

    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let index = Math.max(0, items.findIndex((btn) => btn.classList.contains('is-active')));
    let timer = null;
    let paused = !!reduceMotion;
    let hoverPaused = false;
    const duration = 4200;

    const copy = () => {
        const lang = (typeof currentLang !== 'undefined' && currentLang) ? currentLang : (document.documentElement.lang || 'en');
        const hi = String(lang).toLowerCase().startsWith('hi');
        return {
            pause: hi ? 'रोकें' : 'Pause',
            play: hi ? 'चलाएं' : 'Play',
            view: hi ? 'फ़ोटो देखें' : 'View photo',
            open: hi ? 'भट्ठी की फ़ोटो खोलें' : 'Open factory photo'
        };
    };

    const captionFor = (btn) => {
        const key = btn.dataset.captionKey;
        if (key && typeof i18n !== 'undefined' && i18n[currentLang] && i18n[currentLang][key]) return i18n[currentLang][key];
        if (key && typeof i18n !== 'undefined' && i18n.en && i18n.en[key]) return i18n.en[key];
        return btn.dataset.caption || '';
    };

    const syncToggle = () => {
        if (!toggleBtn) return;
        const t = copy();
        toggleBtn.textContent = paused ? t.play : t.pause;
        toggleBtn.setAttribute('aria-pressed', paused ? 'false' : 'true');
        toggleBtn.setAttribute('aria-label', paused ? (t.play + ' slideshow') : (t.pause + ' slideshow'));
    };

    const setProgress = (pct) => { if (progress) progress.style.width = pct + '%'; };

    const render = (next, animate) => {
        index = (next + items.length) % items.length;
        const btn = items[index];
        items.forEach((item, i) => {
            const active = i === index;
            item.classList.toggle('is-active', active);
            item.setAttribute('aria-current', active ? 'true' : 'false');
            item.tabIndex = active ? 0 : -1;
        });
        const src = btn.dataset.src || '';
        const alt = btn.dataset.alt || captionFor(btn);
        const text = captionFor(btn);
        if (main.getAttribute('src') !== src) {
            if (animate) {
                openBtn && openBtn.classList.add('is-changing');
                const swap = () => {
                    main.src = src;
                    main.alt = alt;
                    openBtn && openBtn.classList.remove('is-changing');
                };
                // quick fade swap
                setTimeout(swap, 90);
            } else {
                main.src = src;
                main.alt = alt;
            }
        } else {
            main.alt = alt;
        }
        if (caption) caption.textContent = text;
        if (current) current.textContent = String(index + 1);
        if (total) total.textContent = String(items.length);
        if (openBtn) openBtn.setAttribute('aria-label', copy().open + ': ' + text);
        setProgress(((index + 1) / items.length) * 100);
    };

    const stop = () => { if (timer) { clearInterval(timer); timer = null; } };
    const start = () => {
        stop();
        if (paused || hoverPaused || reduceMotion || items.length < 2) return;
        timer = setInterval(() => render(index + 1, true), duration);
    };

    const go = (next, userInitiated) => {
        render(next, true);
        if (userInitiated && !reduceMotion) { paused = false; syncToggle(); }
        start();
    };

    prevBtn && prevBtn.addEventListener('click', () => { paused = true; syncToggle(); render(index - 1, true); start(); });
    nextBtn && nextBtn.addEventListener('click', () => { paused = true; syncToggle(); render(index + 1, true); start(); });
    toggleBtn && toggleBtn.addEventListener('click', () => { paused = !paused; syncToggle(); start(); });

    items.forEach((btn) => {
        btn.addEventListener('click', () => { paused = true; syncToggle(); render(Number(btn.dataset.index || 0), true); start(); });
        btn.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowRight') { e.preventDefault(); const n = items[(index + 1) % items.length]; n.focus(); n.click(); }
            if (e.key === 'ArrowLeft') { e.preventDefault(); const n = items[(index - 1 + items.length) % items.length]; n.focus(); n.click(); }
        });
    });

    openBtn && openBtn.addEventListener('click', () => {
        const btn = items[index];
        const src = btn.dataset.full || btn.dataset.src || main.getAttribute('src') || '';
        if (typeof lbOpen === 'function') lbOpen(src, captionFor(btn));
    });

    root.addEventListener('mouseenter', () => { hoverPaused = true; stop(); });
    root.addEventListener('mouseleave', () => { hoverPaused = false; start(); });
    root.addEventListener('focusin', () => { hoverPaused = true; stop(); });
    root.addEventListener('focusout', (e) => { if (!root.contains(e.relatedTarget)) { hoverPaused = false; start(); } });

    document.addEventListener('languageChanged', () => { render(index, false); syncToggle(); });

    syncToggle();
    render(index, false);
    start();
}

function initScrollReveal() {
    document.documentElement.classList.add('js-reveal');
    const reduce = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const selectors = [
        '.sec-head',
        '.catalog-head',
        '.hero-copy > *',
        '.products-filters',
        '.products-toolbar',
        '.product-card',
        '.why-card',
        '.why-stat',
        '.about-img-wrap',
        '.about-copy > *',
        '.factory-feature',
        '.factory-thumb',
        '.review-card',
        '.faq-item',
        '.contact-panel-card',
        '.contact-map-card',
        '.contact-form-wrap',
        '.footer-col'
    ];

    const nodes = [];
    const seen = new Set();
    selectors.forEach((sel) => {
        document.querySelectorAll(sel).forEach((el) => {
            if (seen.has(el)) return;
            seen.add(el);
            nodes.push(el);
        });
    });

    if (!nodes.length) return;

    nodes.forEach((el, idx) => {
        if (el.classList.contains('hero-copy') || el.dataset.revealReady === '1') return;
        el.dataset.revealReady = '1';
        // Stagger siblings lightly for a dynamic but calm feel.
        const parentKey = el.parentElement ? (el.parentElement.id || el.parentElement.className || 'p') : 'p';
        if (!el.style.getPropertyValue('--reveal-delay')) {
            const bucket = (idx % 6) * 40;
            el.style.setProperty('--reveal-delay', bucket + 'ms');
        }
        // Preserve existing behavior for sections/cards that relied on fade-in class.
        if (!el.classList.contains('sec')) el.classList.add('reveal-item');
        if (parentKey && !el.dataset.revealParent) el.dataset.revealParent = String(parentKey).slice(0, 24);
    });

    if (reduce || typeof IntersectionObserver === 'undefined') {
        nodes.forEach((el) => { el.classList.add('fade-in', 'is-visible'); });
        return;
    }

    const revealObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('fade-in', 'is-visible');
                observer.unobserve(entry.target);
            }
        });
    }, { root: null, rootMargin: '0px 0px -8% 0px', threshold: 0.12 });

    nodes.forEach(el => revealObserver.observe(el));
}

// Touch swipe for cart drawer is implemented in cart.js (initTouchSwipe).


window.addEventListener('pageshow', function () { try { if (typeof syncOverlayScrollLock === 'function') syncOverlayScrollLock(); } catch (_) {} });
window.addEventListener('keydown', function (e) { if (e.key === 'Escape') { setTimeout(function(){ try{ if(typeof syncOverlayScrollLock==='function') syncOverlayScrollLock(); }catch(_){}} , 0); } });
// Defensive recovery: if no overlay layer is actually open, never leave page scroll locked.
window.addEventListener('click', function () { setTimeout(function(){ try {
  if (typeof hasOpenOverlayLayers === 'function' && !hasOpenOverlayLayers() && (document.body.classList.contains('overlay-open') || __overlayCount > 0 || document.body.style.position === 'fixed')) {
    if (typeof syncOverlayScrollLock === 'function') syncOverlayScrollLock();
  }
} catch (_) {} }, 60); }, true);
window.addEventListener('touchmove', function () {
  try {
    if (typeof hasOpenOverlayLayers === 'function' && !hasOpenOverlayLayers() && (document.body.classList.contains('overlay-open') || document.body.style.position === 'fixed')) {
      if (typeof syncOverlayScrollLock === 'function') syncOverlayScrollLock();
    }
  } catch (_) {}
}, { passive: true });
window.addEventListener('wheel', function () {
  try {
    if (typeof hasOpenOverlayLayers === 'function' && !hasOpenOverlayLayers() && (document.body.classList.contains('overlay-open') || document.body.style.position === 'fixed')) {
      if (typeof syncOverlayScrollLock === 'function') syncOverlayScrollLock();
    }
  } catch (_) {}
}, { passive: true });
window.addEventListener('DOMContentLoaded', function () { try { if (typeof syncOverlayScrollLock === 'function') syncOverlayScrollLock(); } catch (_) {} });


function openMobileCartTab(el){
  if (typeof setMNActive === 'function') setMNActive(el, false);
  if (typeof openCart === 'function') openCart();
}
function openMobileAccountTab(el){
  if (typeof setMNActive === 'function') setMNActive(el, false);
  if (typeof handleMobileProfile === 'function') return handleMobileProfile();
  if (typeof openAuthModal === 'function') return openAuthModal();
  if (typeof openAuth === 'function') return openAuth('login');
}
window.openMobileCartTab = openMobileCartTab;
window.openMobileAccountTab = openMobileAccountTab;
window.setMNActive = window.setMNActive || setMNActive;
window.mnFeedback = window.mnFeedback || mnFeedback;
window.openMobileCart = window.openMobileCart || openMobileCartTab;


// Search overlay (single source of truth; uses SearchEngine + page index)
const GB_SEARCH_PAGES = [
    { title: 'Products & Brick Rates', text: '2 number, awwal, laal peti, chharra, rora, rates, sizes', action: () => scrollToSection('products'), type: 'Section' },
    { title: 'Brick Calculator', text: 'estimate quantity, wall, room, trolley, cost', action: () => scrollToSection('calculator'), type: 'Tool' },
    { title: 'Request a Quote', text: 'rfq, bulk order, enquiry, project quote', action: () => typeof openBulkQuoteModal === 'function' && openBulkQuoteModal(), type: 'Action' },
    { title: 'Check Delivery & Pincode', text: 'jaunpur, varanasi, jalalpur, shipping, trolley', action: () => typeof openPincodeModal === 'function' && openPincodeModal(''), type: 'Delivery' },
    { title: 'Track Order', text: 'order status, dispatch, tracking', action: () => typeof openTrackerModal === 'function' && openTrackerModal(), type: 'Order' },
    { title: 'Contact & Directions', text: 'phone, whatsapp, address, newada jalalpur jaunpur, map', action: () => scrollToSection('contact'), type: 'Section' },
    { title: 'Quality & Process', text: 'kiln firing, sorting, dispatch, quality checks', action: () => scrollToSection('quality-process'), type: 'Section' },
    { title: 'Factory Gallery', text: 'kiln photos, factory, infrastructure', action: () => scrollToSection('gallery'), type: 'Section' },
    { title: 'About Gurukripa', text: 'newada kiln, manufacturer, jaunpur', action: () => scrollToSection('about'), type: 'Section' },
    { title: 'Privacy / Terms / Shipping', text: 'policy, legal, shipping, terms', action: () => typeof openLegalModal === 'function' && openLegalModal('privacy'), type: 'Policy' }
];

function openSearchOverlay(prefill) {
    const overlay = document.getElementById('searchOverlay');
    const input = document.getElementById('globalSearchInput');
    if (!overlay) {
        const navInput = document.getElementById('navSearch');
        if (navInput) { navInput.focus({ preventScroll: true }); navInput.select?.(); }
        return;
    }
    const wasOpen = overlay.classList.contains('open');
    if (!wasOpen) {
        overlay.classList.add('open');
        overlay.setAttribute('aria-hidden', 'false');
        if (typeof overlayLock === 'function') overlayLock();
        else document.body.classList.add('modal-open');
        document.body.classList.add('overlay-open');
    }
    renderGlobalSearchSuggestions();
    if (input) {
        if (typeof prefill === 'string') input.value = prefill;
        renderGlobalSearchResults(input.value || '');
        setTimeout(() => { input.focus({ preventScroll: true }); input.select?.(); }, 30);
    }
}
function closeSearchOverlay() {
    const overlay = document.getElementById('searchOverlay');
    if (!overlay || !overlay.classList.contains('open')) return;
    overlay.classList.remove('open');
    overlay.setAttribute('aria-hidden', 'true');
    if (typeof overlayUnlock === 'function') overlayUnlock();
    if (!document.querySelector('.modal-overlay.open, .cart-overlay.open, .drawer-overlay.open')) {
        document.body.classList.remove('overlay-open', 'modal-open');
    }
}
function clearGlobalSearch() {
    const input = document.getElementById('globalSearchInput');
    if (input) { input.value = ''; input.focus({ preventScroll: true }); }
    renderGlobalSearchSuggestions();
    renderGlobalSearchResults('');
}
function renderGlobalSearchSuggestions() {
    const box = document.getElementById('globalSearchSuggestions');
    if (!box) return;
    const recent = (window.SearchEngine && SearchEngine.getRecentSearches ? SearchEngine.getRecentSearches() : []).slice(0,5);
    const popular = ['Awwal', 'Laal Peti', 'Shiv Eent', 'Wirecut', 'Bhatta rate'];
    const chips = (items, label) => items.length ? '<div class="search-sug-group"><span>'+label+'</span></div><div class="search-chip-row">' + items.map(v => '<button type="button" class="search-chip" data-q="'+String(v).replace(/"/g,'&quot;')+'">'+String(v)+'</button>').join('') + '</div>' : '';
    box.innerHTML = chips(recent, 'Recent searches') + chips(popular.filter(p=>!recent.includes(p)).slice(0,5), 'Popular');
    box.querySelectorAll('[data-q]').forEach(btn => btn.addEventListener('click', () => {
        const q = btn.getAttribute('data-q') || '';
        const input = document.getElementById('globalSearchInput');
        if (input) input.value = q;
        renderGlobalSearchResults(q);
    }));
}
function renderGlobalSearchResults(query) {
    const box = document.getElementById('globalSearchResults');
    if (!box) return;
    const q = String(query || '').trim();
    if (!q) {
        box.innerHTML = '<div class="search-empty-hint">Search by product name, category, price, quote, delivery or calculator.</div>';
        return;
    }
    const engine = window.SearchEngine;
    const res = engine && engine.searchProducts ? engine.searchProducts(q) : { products: [], categories: [], quickAnswers: [], didYouMean: null };
    const ql = q.toLowerCase();
    const pages = GB_SEARCH_PAGES.filter(x => (x.title + ' ' + x.text).toLowerCase().includes(ql)).slice(0, 5);
    const esc = (s) => String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
    let html = '';
    if (res.didYouMean) html += '<div class="search-sug-dym">Did you mean <button type="button" class="search-dym-btn" data-q="'+esc(res.didYouMean)+'">'+esc(res.didYouMean)+'</button>?</div>';
    if (res.quickAnswers && res.quickAnswers.length) {
        html += '<div class="search-sug-group"><span>Quick actions</span></div>';
        html += res.quickAnswers.slice(0,3).map(qa => '<button type="button" class="search-result-row" data-qa="'+esc(qa.id)+'"><span>'+esc(qa.title)+'</span><span class="search-sug-meta">Open</span></button>').join('');
    }
    if (res.categories && res.categories.length) {
        html += '<div class="search-sug-group"><span>Categories</span></div>';
        html += res.categories.slice(0,4).map(c => '<button type="button" class="search-result-row" data-cat="'+esc(c.slug)+'"><span>'+esc(c.title)+'</span><span class="search-sug-meta">Category</span></button>').join('');
    }
    if (res.products && res.products.length) {
        html += '<div class="search-sug-group"><span>Products</span></div>';
        html += res.products.slice(0,8).map(p => {
            const name = (typeof productName==='function'?productName(p):p.name) || p.name || 'Product';
            const price = Number(p.price)||0;
            return '<button type="button" class="search-result-row" data-product-id="'+Number(p.id)+'"><span class="search-result-main"><strong>'+esc(name)+'</strong><small>₹'+price.toLocaleString('en-IN')+'/pc</small></span><span class="search-sug-meta">View</span></button>';
        }).join('');
    }
    if (pages.length) {
        html += '<div class="search-sug-group"><span>Pages &amp; sections</span></div>';
        html += pages.map((p, i) => '<button type="button" class="search-result-row" data-search-page="'+i+'"><span>'+esc(p.title)+'</span><span class="search-sug-meta">'+esc(p.type)+'</span></button>').join('');
    }
    if (!html) html = '<div class="search-empty-hint">No direct matches. Try Awwal, Laal Peti, Shiv Eent, calculator, or delivery.</div>';
    box.innerHTML = html;
    box.querySelectorAll('[data-product-id]').forEach(btn => btn.addEventListener('click', () => {
        const id = Number(btn.getAttribute('data-product-id'));
        const p = (typeof PRODUCTS!=='undefined' && Array.isArray(PRODUCTS)) ? PRODUCTS.find(x=>Number(x.id)===id) : null;
        if (p && window.SearchEngine?.saveRecentSearch) SearchEngine.saveRecentSearch((typeof productName==='function'?productName(p):p.name)||p.name||'');
        closeSearchOverlay();
        if (typeof openProductDetail === 'function') openProductDetail(id);
    }));
    box.querySelectorAll('[data-cat]').forEach(btn => btn.addEventListener('click', () => {
        const slug = btn.getAttribute('data-cat');
        closeSearchOverlay();
        scrollToSection('products');
        const chip = document.querySelector('.cat-chip[data-category="'+slug+'"]') || Array.from(document.querySelectorAll('.cat-chip')).find(c => c.getAttribute('data-category')===slug);
        if (typeof filterProducts === 'function') filterProducts(slug, chip || null);
    }));
    box.querySelectorAll('[data-qa]').forEach(btn => btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-qa');
        closeSearchOverlay();
        if (id === 'qa-calc') scrollToSection('calculator');
        else if (id === 'qa-quote' && typeof openBulkQuoteModal === 'function') openBulkQuoteModal();
        else if (id === 'qa-pincode' && typeof openPincodeModal === 'function') openPincodeModal('Bricks');
        else if (id === 'qa-rates') scrollToSection('products');
    }));
    box.querySelectorAll('[data-search-page]').forEach(btn => btn.addEventListener('click', () => {
        const item = pages[Number(btn.getAttribute('data-search-page'))];
        if (item) { closeSearchOverlay(); item.action(); }
    }));
    box.querySelectorAll('[data-q]').forEach(btn => btn.addEventListener('click', () => {
        const qv = btn.getAttribute('data-q') || '';
        const input = document.getElementById('globalSearchInput');
        if (input) input.value = qv;
        renderGlobalSearchResults(qv);
    }));
}

function initGlobalSearchOverlay() {
    const navInput = document.getElementById('navSearch');
    if (navInput && !navInput.__gbKeyBound) {
        navInput.__gbKeyBound = true;
        navInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
                e.preventDefault();
                openSearchOverlay(navInput.value);
            }
        });
    }
    const input = document.getElementById('globalSearchInput');
    if (input && !input.__gbBound) {
        input.__gbBound = true;
        input.addEventListener('input', (e) => renderGlobalSearchResults(e.target.value));
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') { e.preventDefault(); closeSearchOverlay(); }
            if (e.key === 'Enter') {
                const first = document.querySelector('#globalSearchResults [data-product-id], #globalSearchResults [data-cat], #globalSearchResults [data-qa], #globalSearchResults [data-search-page], #globalSearchResults [data-q]');
                if (first) { e.preventDefault(); first.click(); }
            }
        });
    }
    if (!window.__gbSearchHotkeyBound) {
        window.__gbSearchHotkeyBound = true;
        document.addEventListener('keydown', (e) => {
            if ((e.ctrlKey || e.metaKey) && String(e.key || '').toLowerCase() === 'k') {
                const tag = (document.activeElement && document.activeElement.tagName || '').toLowerCase();
                if (tag === 'input' || tag === 'textarea' || document.activeElement?.isContentEditable) return;
                e.preventDefault();
                openSearchOverlay('');
            }
        });
    }
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initGlobalSearchOverlay); else initGlobalSearchOverlay();

window.openSearchOverlay = openSearchOverlay;
window.closeSearchOverlay = closeSearchOverlay;
window.clearGlobalSearch = clearGlobalSearch;
window.runGlobalSearch = renderGlobalSearchResults;
window.openGlobalSearch = openSearchOverlay;
window.closeGlobalSearch = closeSearchOverlay;


function initMobileDrawerEnhancements() {
  const drawer = document.getElementById('mobileDrawer');
  const overlay = document.getElementById('drawerOverlay');
  // close when clicking non-link area is handled by overlay; links already close via closeDrawerThen/closeDrawerAndNavigate
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initMobileDrawerEnhancements);
else initMobileDrawerEnhancements();
