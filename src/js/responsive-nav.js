/* ==========================================================================
   RESPONSIVE NAVIGATION, HEADER, DRAWER, TAB BAR, SEARCH & FAB CONTROLLER
   Pure static JS — no external dependencies, safe in Node for unit tests.
   ========================================================================== */
(function (root) {
    'use strict';

    function computeScrollState(opts) {
        const y = Math.max(0, Number(opts && opts.y) || 0);
        const lastY = Math.max(0, Number(opts && opts.lastY) || 0);
        const threshold = Number(opts && opts.threshold) || 6;
        const headerCompactAt = Number(opts && opts.headerCompactAt) || 24;
        const tabbarExpandAt = Number(opts && opts.tabbarExpandAt) || 24;
        const delta = y - lastY;

        let tabbarCompact = null;
        if (y < tabbarExpandAt) {
            tabbarCompact = false;
        } else if (delta > threshold) {
            tabbarCompact = true;
        } else if (delta < -threshold) {
            tabbarCompact = false;
        }

        return {
            headerCompact: y > headerCompactAt,
            tabbarCompact,
            showBackToTop: y > 400,
            nextLastY: y
        };
    }

    function computeTabbarHeight(opts) {
        if (opts && opts.isDesktop) return 0;
        if (opts && opts.isCompact) return 44;
        if (opts && opts.isLandscapePhone) return 48;
        return 56;
    }

    function resolveActiveTabSection(sectionId) {
        const map = {
            home: '#home',
            'home-editorial': '#home',
            products: '#products',
            categories: '#categories',
            calculator: '#calculator',
            contact: '#contact',
            about: '#contact',
            cities: '#contact'
        };
        return map[String(sectionId || '').toLowerCase()] || '#home';
    }

    function shouldCloseDrawerSwipe(opts) {
        const dx = Number(opts && opts.dx) || 0;
        const dy = Number(opts && opts.dy) || 0;
        const width = Math.max(1, Number(opts && opts.width) || 360);
        // Left-side drawer: natural dismiss is a leftward swipe; accept either direction.
        return Math.abs(dx) >= Math.min(72, width * 0.24) && Math.abs(dx) >= Math.abs(dy) * 1.25;
    }

    const api = {
        computeScrollState,
        computeTabbarHeight,
        resolveActiveTabSection,
        shouldCloseDrawerSwipe
    };

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = api;
    }
    if (root) {
        root.GBResponsiveNav = api;
    }

    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    function safeInit(name, fn) {
        try {
            fn();
        } catch (err) {
            if (typeof console !== 'undefined' && console.warn) {
                console.warn('[responsive-nav] ' + name + ' init skipped:', err);
            }
        }
    }

    function updateTabbarCssVar(isCompact) {
        const isDesktop = window.matchMedia && window.matchMedia('(min-width: 900px)').matches;
        const isLandscapePhone = window.matchMedia && window.matchMedia('(max-height: 500px) and (orientation: landscape)').matches;
        const h = computeTabbarHeight({ isDesktop, isCompact, isLandscapePhone });
        document.documentElement.style.setProperty('--tabbar-h', h + 'px');
    }

    function initHeaderAndScroll() {
        const header = document.querySelector('header.nav');
        const tabbar = document.querySelector('.mobile-nav');
        const topWrap = document.getElementById('scrollTopWrap');
        const topBtn = document.getElementById('scrollTopBtn');
        window.__gbUnifiedScrollHandled = true;

        let lastY = Math.max(0, window.scrollY || window.pageYOffset || 0);
        let rafId = 0;

        function applyScroll() {
            rafId = 0;
            const y = Math.max(0, window.scrollY || window.pageYOffset || 0);
            const state = computeScrollState({ y, lastY, threshold: 6, headerCompactAt: 24, tabbarExpandAt: 24 });
            lastY = state.nextLastY;

            if (header) {
                header.classList.toggle('is-compact', state.headerCompact);
                document.documentElement.style.setProperty('--header-h', state.headerCompact ? '56px' : '64px');
            }
            if (tabbar && state.tabbarCompact !== null) {
                tabbar.classList.toggle('is-compact', state.tabbarCompact);
                updateTabbarCssVar(state.tabbarCompact);
            } else if (tabbar) {
                updateTabbarCssVar(tabbar.classList.contains('is-compact'));
            }
            if (topWrap) topWrap.hidden = !state.showBackToTop;
            if (topBtn) topBtn.classList.toggle('visible', state.showBackToTop);
        }

        function onScroll() {
            if (rafId) return;
            rafId = window.requestAnimationFrame(applyScroll);
        }

        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', () => {
            lastY = Math.max(0, window.scrollY || 0);
            onScroll();
        }, { passive: true });
        applyScroll();

        // Desktop "More" popover with keyboard arrow support
        const moreBtn = document.getElementById('navMoreBtn');
        const moreMenu = document.getElementById('navMoreMenu');
        if (moreBtn && moreMenu) {
            const items = () => Array.from(moreMenu.querySelectorAll('[role="menuitem"]'));
            function setMoreOpen(open) {
                moreMenu.hidden = !open;
                moreBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
                if (open) {
                    const first = items()[0];
                    if (first) first.focus();
                }
            }
            moreBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                setMoreOpen(moreMenu.hidden);
            });
            moreMenu.addEventListener('keydown', (e) => {
                const list = items();
                const idx = list.indexOf(document.activeElement);
                if (e.key === 'Escape') {
                    setMoreOpen(false);
                    moreBtn.focus();
                } else if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    if (list.length) list[(idx + 1) % list.length].focus();
                } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    if (list.length) list[(idx - 1 + list.length) % list.length].focus();
                }
            });
            moreMenu.addEventListener('click', (e) => {
                if (e.target.closest('a')) setMoreOpen(false);
            });
            document.addEventListener('click', (e) => {
                if (!moreMenu.hidden && !moreMenu.contains(e.target) && e.target !== moreBtn) {
                    setMoreOpen(false);
                }
            });
        }
    }

    function initDrawer() {
        const drawer = document.getElementById('mobileDrawer');
        if (!drawer) return;

        // Categories accordion (smooth expand/collapse with rotating chevron)
        const catToggle = document.getElementById('drawerCatToggle');
        const catPanel = document.getElementById('drawerCatPanel');
        if (catToggle && catPanel && !catToggle.__gbAccordionBound) {
            catToggle.__gbAccordionBound = true;
            const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            const setCatExpanded = (expand) => {
                catToggle.setAttribute('aria-expanded', String(expand));
                catPanel.hidden = false;
                if (reduceMotion) {
                    catPanel.hidden = !expand;
                    return;
                }
                if (expand) {
                    catPanel.style.maxHeight = '0px';
                    catPanel.style.opacity = '0';
                    catPanel.getBoundingClientRect();
                    catPanel.style.maxHeight = catPanel.scrollHeight + 'px';
                    catPanel.style.opacity = '1';
                } else {
                    catPanel.style.maxHeight = catPanel.scrollHeight + 'px';
                    catPanel.style.opacity = '1';
                    catPanel.getBoundingClientRect();
                    catPanel.style.maxHeight = '0px';
                    catPanel.style.opacity = '0';
                }
            };
            catToggle.addEventListener('click', () => {
                setCatExpanded(catToggle.getAttribute('aria-expanded') !== 'true');
            });
            catPanel.addEventListener('transitionend', (e) => {
                if (e.target !== catPanel || e.propertyName !== 'max-height') return;
                if (catToggle.getAttribute('aria-expanded') !== 'true') catPanel.hidden = true;
                else catPanel.style.maxHeight = 'none';
            });
        }

        // Swipe left (or right) to dismiss without stealing vertical scroll.
        let swipe = null;
        let suppressClickUntil = 0;
        drawer.addEventListener('pointerdown', (e) => {
            if (!drawer.classList.contains('open') || e.isPrimary === false || e.button !== 0) return;
            swipe = { id: e.pointerId, x: e.clientX, y: e.clientY, active: false };
        }, { passive: true });

        drawer.addEventListener('pointermove', (e) => {
            if (!swipe || swipe.id !== e.pointerId) return;
            const dx = e.clientX - swipe.x;
            const dy = e.clientY - swipe.y;
            if (!swipe.active) {
                if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
                if (Math.abs(dx) <= Math.abs(dy)) {
                    swipe = null;
                    return;
                }
                swipe.active = true;
                drawer.classList.add('is-swiping');
                try { drawer.setPointerCapture?.(e.pointerId); } catch (_) {}
                try { e.preventDefault(); } catch (_) {}
            }
            const width = drawer.offsetWidth || 360;
            drawer.style.transform = `translateX(${Math.max(-width, Math.min(dx, 0))}px)`;
        }, { passive: false });

        function finishDrawerSwipe(event, cancelled) {
            if (!swipe || swipe.id !== event.pointerId) return;
            const dx = event.clientX - swipe.x;
            const dy = event.clientY - swipe.y;
            const wasActive = swipe.active;
            swipe = null;
            drawer.classList.remove('is-swiping');
            drawer.style.transform = '';
            try { drawer.releasePointerCapture?.(event.pointerId); } catch (_) {}
            if (!wasActive || cancelled) return;
            if (shouldCloseDrawerSwipe({ dx, dy, width: drawer.offsetWidth || 360 })) {
                suppressClickUntil = Date.now() + 350;
                if (typeof window.toggleDrawer === 'function') window.toggleDrawer(false);
            }
        }

        drawer.addEventListener('pointerup', (event) => finishDrawerSwipe(event, false), { passive: true });
        drawer.addEventListener('pointercancel', (event) => finishDrawerSwipe(event, true), { passive: true });
        drawer.addEventListener('click', (event) => {
            if (Date.now() < suppressClickUntil) {
                event.preventDefault();
                event.stopPropagation();
            }
        }, true);

        // Keep the hamburger notification dot in sync with the existing unread badge.
        const alertBadge = document.getElementById('alertBadgeNav');
        const menuDot = document.getElementById('navToggleDot');
        function syncMenuNotificationDot() {
            const unreadRaw = alertBadge && !alertBadge.hidden ? String(alertBadge.textContent || '').trim() : '';
            const unread = Boolean(unreadRaw && unreadRaw !== '0');
            if (menuDot) menuDot.hidden = !unread;
            const drawerAlert = document.getElementById('drawerAlertCount');
            if (drawerAlert) {
                drawerAlert.textContent = unreadRaw || '0';
                drawerAlert.hidden = !unread;
            }
        }
        syncMenuNotificationDot();
        if (alertBadge && menuDot && typeof MutationObserver === 'function') {
            new MutationObserver(syncMenuNotificationDot).observe(alertBadge, {
                attributes: true,
                attributeFilter: ['hidden'],
                childList: true,
                subtree: true,
                characterData: true
            });
        }

        // Focus trap inside drawer when open
        drawer.addEventListener('keydown', (e) => {
            if (!drawer.classList.contains('open')) return;
            if (e.key === 'Escape') {
                if (typeof window.toggleDrawer === 'function') window.toggleDrawer();
                return;
            }
            if (e.key !== 'Tab') return;
            const focusables = Array.from(drawer.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'))
                .filter((el) => !el.hidden && el.offsetParent !== null);
            if (!focusables.length) return;
            const first = focusables[0];
            const last = focusables[focusables.length - 1];
            if (e.shiftKey && document.activeElement === first) {
                e.preventDefault();
                last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
                e.preventDefault();
                first.focus();
            }
        });

        // Theme toggle
        const themeBtn = document.getElementById('drawerThemeBtn');
        if (themeBtn) {
            function syncThemeLabel() {
                const cur = document.documentElement.getAttribute('data-theme') || 'light';
                const dark = cur === 'dark';
                const translate = typeof window.t === 'function'
                    ? window.t
                    : (key, fallback) => fallback || key;
                themeBtn.textContent = translate(dark ? 'drawer.themeDark' : 'drawer.themeLight', dark ? 'Theme: Dark' : 'Theme: Light');
                themeBtn.setAttribute('aria-label', translate(dark ? 'drawer.switchLight' : 'drawer.switchDark', dark ? 'Switch to light theme' : 'Switch to dark theme'));
                themeBtn.setAttribute('title', themeBtn.getAttribute('aria-label'));
            }
            syncThemeLabel();
            themeBtn.addEventListener('click', () => {
                const cur = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
                const next = cur === 'dark' ? 'light' : 'dark';
                document.documentElement.setAttribute('data-theme', next);
                try { localStorage.setItem('gb_theme', next); } catch (_) {}
                syncThemeLabel();
            });
        }

        // PWA Install prompt
        const installBtn = document.getElementById('drawerInstallBtn');
        let deferredPrompt = null;
        window.addEventListener('beforeinstallprompt', (e) => {
            e.preventDefault();
            deferredPrompt = e;
            if (installBtn) installBtn.hidden = false;
        });
        if (installBtn) {
            installBtn.addEventListener('click', async () => {
                if (!deferredPrompt) return;
                try {
                    deferredPrompt.prompt();
                    await deferredPrompt.userChoice;
                } finally {
                    deferredPrompt = null;
                    installBtn.hidden = true;
                }
            });
        }

        // Auto-close drawer if resized to desktop (>=900px)
        const mq = window.matchMedia && window.matchMedia('(min-width: 900px)');
        if (mq && mq.addEventListener) {
            mq.addEventListener('change', (e) => {
                if (e.matches && drawer.classList.contains('open') && typeof window.toggleDrawer === 'function') {
                    window.toggleDrawer();
                }
            });
        }
    }

    function initTabBar() {
        const nav = document.querySelector('.mobile-nav');
        if (!nav || !('IntersectionObserver' in window)) return;
        const sections = ['home', 'categories', 'products', 'contact']
            .map((id) => document.getElementById(id))
            .filter(Boolean);
        if (!sections.length) return;

        const observer = new IntersectionObserver((entries) => {
            const visible = entries.find((e) => e.isIntersecting);
            if (!visible) return;
            const href = resolveActiveTabSection(visible.target.id);
            const target = nav.querySelector('.mn-item[href="' + href + '"]');
            if (target && typeof window.setMNActive === 'function') {
                window.setMNActive(target);
            }
        }, { rootMargin: '-35% 0px -50% 0px', threshold: 0.05 });

        sections.forEach((sec) => observer.observe(sec));
    }

    function initSearchBar() {
        const header = document.querySelector('header.nav');
        const toggle = document.getElementById('mobileSearchToggle');
        const closeBtn = document.getElementById('mobileSearchClose');
        const input = document.getElementById('navSearch');
        if (!header || !toggle || !input) return;

        function setSearchOpen(open) {
            header.classList.toggle('is-search-open', open);
            document.body.classList.toggle('is-search-open', open);
            toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
            if (open) {
                setTimeout(() => input.focus({ preventScroll: true }), 40);
            }
        }

        toggle.addEventListener('click', () => {
            setSearchOpen(!header.classList.contains('is-search-open'));
        });
        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                setSearchOpen(false);
                toggle.focus();
            });
        }
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && header.classList.contains('is-search-open')) {
                setSearchOpen(false);
                toggle.focus();
            }
        });
    }

    function initFabStack() {
        const btn = document.getElementById('fabMainBtn');
        const tip = document.getElementById('fabWaTooltip');
        if (!btn || !tip) return;
        let timer = 0;
        btn.addEventListener('pointerdown', () => {
            clearTimeout(timer);
            timer = setTimeout(() => {
                tip.classList.add('is-visible');
                setTimeout(() => tip.classList.remove('is-visible'), 4000);
            }, 450);
        }, { passive: true });
        ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => {
            btn.addEventListener(ev, () => clearTimeout(timer), { passive: true });
        });
    }

    function boot() {
        safeInit('header', initHeaderAndScroll);
        safeInit('drawer', initDrawer);
        safeInit('tab bar', initTabBar);
        safeInit('search', initSearchBar);
        safeInit('FAB', initFabStack);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot, { once: true });
    } else {
        boot();
    }
})(typeof window !== 'undefined' ? window : globalThis);
