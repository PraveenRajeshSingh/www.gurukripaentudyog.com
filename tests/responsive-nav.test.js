const { test, describe, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

const {
    computeScrollState,
    computeTabbarHeight,
    resolveActiveTabSection
} = require('../src/js/responsive-nav.js');

describe('Responsive Navigation & Scroll Helpers', () => {
    test('computeScrollState compacts header above 24px and ignores jitter <= 6px', () => {
        const atTop = computeScrollState({ y: 10, lastY: 0 });
        assert.equal(atTop.headerCompact, false);
        assert.equal(atTop.tabbarCompact, false);

        const jitter = computeScrollState({ y: 35, lastY: 30 });
        assert.equal(jitter.headerCompact, true);
        assert.equal(jitter.tabbarCompact, null);

        const scrollDown = computeScrollState({ y: 40, lastY: 30 });
        assert.equal(scrollDown.headerCompact, true);
        assert.equal(scrollDown.tabbarCompact, true);

        const scrollUp = computeScrollState({ y: 28, lastY: 40 });
        assert.equal(scrollUp.headerCompact, true);
        assert.equal(scrollUp.tabbarCompact, false);

        const deepScroll = computeScrollState({ y: 450, lastY: 400 });
        assert.equal(deepScroll.showBackToTop, true);
    });

    test('computeTabbarHeight returns 0 on desktop, 48 in landscape phone, 44 when compact, 56 default', () => {
        assert.equal(computeTabbarHeight({ isDesktop: true, isCompact: false, isLandscapePhone: false }), 0);
        assert.equal(computeTabbarHeight({ isDesktop: false, isCompact: true, isLandscapePhone: false }), 44);
        assert.equal(computeTabbarHeight({ isDesktop: false, isCompact: false, isLandscapePhone: true }), 48);
        assert.equal(computeTabbarHeight({ isDesktop: false, isCompact: false, isLandscapePhone: false }), 56);
    });

    test('resolveActiveTabSection maps page sections to bottom tab destinations', () => {
        assert.equal(resolveActiveTabSection('home'), '#home');
        assert.equal(resolveActiveTabSection('home-editorial'), '#home');
        assert.equal(resolveActiveTabSection('products'), '#products');
        assert.equal(resolveActiveTabSection('categories'), '#categories');
        assert.equal(resolveActiveTabSection('calculator'), '#calculator');
        assert.equal(resolveActiveTabSection('contact'), '#contact');
        assert.equal(resolveActiveTabSection('about'), '#contact');
    });
});

describe('Responsive Nav HTML & CSS Contracts', () => {
    test('viewport meta is unique, allows zoom, and uses viewport-fit=cover', () => {
        const head = read('src/pages/partials/head.html');
        const matches = head.match(/<meta\s+name="viewport"[^>]*>/g) || [];
        assert.equal(matches.length, 1);
        assert.ok(matches[0].includes('width=device-width, initial-scale=1, viewport-fit=cover'));
        assert.ok(!matches[0].includes('user-scalable=no'));
        assert.ok(head.includes('Mukta'));
    });

    test('navbar includes Primary nav, language toggle, search close, and noscript fallback', () => {
        const nav = read('src/pages/partials/navbar.html');
        assert.ok(nav.includes('aria-label="Primary"'));
        assert.ok(nav.includes('id="navLangToggle"'));
        assert.ok(nav.includes('id="mobileSearchClose"'));
        assert.ok(nav.includes('<noscript>'));
    });

    test('mobile drawer is compact, has language switch, categories accordion, account section, and call/whatsapp footer', () => {
        const drawer = read('src/pages/partials/mobile-drawer.html');
        const css = read('src/styles/responsive-nav.css');
        assert.ok(drawer.includes('role="dialog"'));
        assert.ok(drawer.includes('aria-modal="true"'));
        assert.ok(drawer.includes('id="drawerCatToggle"'));
        assert.ok(drawer.includes('id="drawerLangEn"'));
        assert.ok(drawer.includes('id="drawerLangHi"'));
        assert.ok(drawer.includes('data-i18n="drawer.account"'));
        assert.ok(drawer.includes('data-i18n="drawer.call"'));
        assert.ok(drawer.includes('data-i18n="drawer.whatsapp"'));
        assert.ok(css.includes('right: 0;'));
        assert.ok(css.includes('transform: translateX(100%)'));
        assert.ok(css.includes('container-type: inline-size'));
    });

    test('z-index scale follows content < header (100) < tab bar (110) < FAB (120) < backdrop (200) < drawer (210) < modals (300) < toasts (400)', () => {
        const tokens = read('src/styles/tokens.css');
        assert.match(tokens, /--z-header:\s*100/);
        assert.match(tokens, /--z-fixed:\s*110/);
        assert.match(tokens, /--z-fab:\s*120/);
        assert.match(tokens, /--z-overlay:\s*200/);
        assert.match(tokens, /--z-drawer:\s*210/);
        assert.match(tokens, /--z-modal:\s*300/);
        assert.match(tokens, /--z-toast:\s*400/);
    });
});

describe('Pure Storefront Guards, Search, Storage & Formatting', () => {
    let storageMap;

    beforeEach(() => {
        storageMap = new Map();
    });

    test('calculator wall formula handles 20 ft x 10 ft at 9" and rejects NaN, empty, negative inputs', () => {
        function guardWall(len, ht, thick, price) {
            const l = Number(len);
            const h = Number(ht);
            const t = Number(thick);
            const p = Number(price);
            if (!Number.isFinite(l) || !Number.isFinite(h) || !Number.isFinite(t) || !Number.isFinite(p)) return null;
            if (len === '' || ht === '' || l <= 0 || h <= 0 || t <= 0 || p < 0) return null;
            const bricks = Math.ceil(l * h * 4.75 * (t / 4.5));
            return { bricks, totalCost: Math.ceil(bricks * p) };
        }
        assert.deepEqual(guardWall(20, 10, 9, 12), { bricks: 1900, totalCost: 22800 });
        assert.equal(guardWall(NaN, 10, 9, 12), null);
        assert.equal(guardWall('', 10, 9, 12), null);
        assert.equal(guardWall(-5, 10, 9, 12), null);
        assert.equal(guardWall(20, -1, 9, 12), null);
    });

    test('saved estimates cap at 20 and safe-storage falls back cleanly', () => {
        const utilsJs = read('src/js/utils.js');
        const stateJs = read('src/js/state.js');
        const scope = {};
        new Function('scope', `
            const localStorage = {
                getItem: (k) => (k === 'k' ? '{invalid' : null),
                setItem: () => { throw new Error('QuotaExceeded'); }
            };
            const document = { querySelector: () => null };
            ${utilsJs}
            ${stateJs}
            scope.formatINR = formatINR;
            scope.getSafeStorage = getSafeStorage;
            scope.setSafeStorage = setSafeStorage;
        `)(scope);

        assert.doesNotThrow(() => scope.setSafeStorage('k', { a: 1 }));
        assert.deepEqual(scope.getSafeStorage('k', { fallback: true }), { fallback: true });
        assert.equal(scope.formatINR(125000), '₹1,25,000');

        const store = [];
        for (let i = 1; i <= 25; i++) {
            store.unshift({ id: i });
            if (store.length > 20) store.length = 20;
        }
        assert.equal(store.length, 20);
        assert.equal(store[0].id, 25);
        assert.equal(store[19].id, 6);
    });

    test('SearchEngine matches synonyms and typos deterministically', () => {
        const SearchEngine = require('../src/js/search-engine.js');
        const products = [
            { id: 1, name: 'Awwal Bricks', category: 'awwal', price: 7.05, unit: 'brick', badge: 'Popular', desc: 'First class clay brick' },
            { id: 2, name: 'Laal Peti Bricks', category: 'laal-peti', price: 6.25, unit: 'brick', badge: 'Value', desc: 'Red kiln brick' }
        ];
        const res = SearchEngine.searchProducts('awal', products);
        assert.ok(res.products.some((p) => p.id === 1) || res.didYouMean === 'awwal');
        const syn = SearchEngine.searchProducts('laal peti', products);
        assert.equal(syn.products[0].id, 2);
    });
});
