const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const dataCode = fs.readFileSync(path.join(ROOT, 'src', 'js', 'data.js'), 'utf8');
const scope = {};
new Function('scope', dataCode + '; scope.PRODUCTS = PRODUCTS;')(scope);
const PRODUCTS = scope.PRODUCTS;

const SearchEngine = require(path.join(ROOT, 'src', 'js', 'search-engine.js'));

function loadCatalog() {
    const elements = {
        filterPriceRange: { value: '15', max: '15' },
        productsSort: { value: 'default' },
        currentMaxPriceLabel: { textContent: '' },
        productsGrid: { innerHTML: '', setAttribute() {} },
        productsCount: { textContent: '' },
        activeFilterChips: { innerHTML: '', hidden: true },
        navSearch: { value: '' }
    };
    const document = {
        readyState: 'loading',
        addEventListener() {},
        getElementById: (id) => elements[id] || null,
        querySelector: () => null,
        querySelectorAll: () => []
    };
    const scope = { document, window: {}, console };
    const productsCode = fs.readFileSync(path.join(ROOT, 'src', 'js', 'products.js'), 'utf8');
    new Function('scope', 'PRODUCTS', `
        const document = scope.document;
        const window = scope.window;
        const console = scope.console;
        let currentFilter = 'all';
        let wishlist = [];
        function sanitizeHTML(value) {
            return String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[c]));
        }
        function t(key) { return key; }
        ${productsCode}
        renderProductCard = product => '<article data-product-id="' + product.id + '">' + product.name + '</article>';
        scope.api = {
            renderProducts,
            filterProducts,
            handlePriceRangeFilter,
            sortProducts,
            clearProductSearch,
            resetPriceFilter,
            resetProductFilters,
            getState: () => ({ currentFilter, currentSearchQuery })
        };
    `)(scope, PRODUCTS);
    return { api: scope.api, elements };
}

describe('Client-side SearchEngine (Synonyms, Devanagari & Typo Tolerance)', () => {
    test('matches "laal peti" and Hindi "लाल पेटी" to Laal Peti Bricks', () => {
        const resEn = SearchEngine.searchProducts('laal peti', PRODUCTS);
        assert.ok(resEn.products.length >= 1);
        assert.equal(resEn.products[0].category, 'laal-peti');

        const resHi = SearchEngine.searchProducts('लाल पेटी', PRODUCTS);
        assert.ok(resHi.products.length >= 1);
        assert.equal(resHi.products[0].category, 'laal-peti');
    });

    test('matches Hindi "ईंट" and "bhatta rate" to brick products & quick answers', () => {
        const resBrick = SearchEngine.searchProducts('ईंट', PRODUCTS);
        assert.ok(resBrick.products.length >= 3);

        const resRate = SearchEngine.searchProducts('bhatta rate', PRODUCTS);
        assert.ok(resRate.products.length >= 1);
        assert.ok(resRate.quickAnswers.some(q => q.id === 'qa-rates' || q.id === 'qa-quote'));
    });

    test('tolerates typos like "awal" -> Awwal Bricks with Did You Mean', () => {
        const res = SearchEngine.searchProducts('awal', PRODUCTS);
        assert.ok(res.products.some(p => p.category === 'awwal'));
        assert.ok(res.didYouMean === 'awwal' || res.products[0].category === 'awwal');
    });

    test('preserves Devanagari characters during normalization', () => {
        const norm = SearchEngine.normalizeText('  लाल पेटी! ईंट?  ');
        assert.equal(norm, 'लाल पेटी ईंट');
    });

    test('highlights raw text without corrupting escaped entities or allowing markup', () => {
        assert.equal(
            SearchEngine.highlightMatch('A & <Brick>', 'brick'),
            'A &amp; &lt;<mark>Brick</mark>&gt;'
        );
        assert.equal(SearchEngine.highlightMatch('A & Bricks', 'amp'), 'A &amp; Bricks');
        assert.equal(SearchEngine.highlightMatch('<script>alert(1)</script>', 'script'), '&lt;<mark>script</mark>&gt;alert(1)&lt;/<mark>script</mark>&gt;');
    });

    test('keyboard focus opens the mobile search bar and updates its trigger', () => {
        const previousDocument = global.document;
        const classes = new Set();
        const attributes = new Map();
        let focused = false;
        let selected = false;
        global.document = {
            getElementById(id) {
                if (id === 'navSearch') return { focus: () => { focused = true; }, select: () => { selected = true; } };
                if (id === 'mobileSearchToggle') return { setAttribute: (name, value) => attributes.set(name, value) };
                return null;
            },
            querySelector: () => ({ classList: { add: (name) => classes.add(name) } })
        };
        try {
            SearchEngine.focusSearchInput();
            assert.ok(classes.has('is-search-open'));
            assert.equal(attributes.get('aria-expanded'), 'true');
            assert.ok(focused);
            assert.ok(selected);
        } finally {
            if (previousDocument === undefined) delete global.document;
            else global.document = previousDocument;
        }
    });
});

describe('Catalog search and filter integration', () => {
    test('search, category, price and sorting share one filtered result set', () => {
        const { api, elements } = loadCatalog();
        api.filterProducts('awwal');
        api.handlePriceRangeFilter('7.05');
        assert.equal(elements.productsCount.textContent, '1 product');
        assert.match(elements.productsGrid.innerHTML, /Awwal/);
        assert.doesNotMatch(elements.productsGrid.innerHTML, /Laal Peti/);

        const results = SearchEngine.searchProducts('awwal', PRODUCTS);
        api.renderProducts(undefined, { query: 'awwal', products: results.products });
        assert.deepEqual(api.getState(), { currentFilter: 'awwal', currentSearchQuery: 'awwal' });
        assert.match(elements.activeFilterChips.innerHTML, /Search: awwal/);
        assert.match(elements.activeFilterChips.innerHTML, /Max ₹7\.05/);

        api.renderProducts(undefined, { query: '', products: [] });
        assert.equal(api.getState().currentSearchQuery, '');
        assert.equal(api.getState().currentFilter, 'awwal');
        assert.match(elements.activeFilterChips.innerHTML, /Max ₹7\.05/);
        assert.equal(elements.productsCount.textContent, '1 product');

        api.renderProducts(undefined, { query: 'awwal', products: results.products });
        api.clearProductSearch();
        assert.equal(api.getState().currentFilter, 'awwal');
        assert.equal(api.getState().currentSearchQuery, '');
        assert.equal(elements.productsCount.textContent, '1 product');

        api.resetPriceFilter();
        assert.doesNotMatch(elements.activeFilterChips.innerHTML, /Max ₹/);
        assert.match(elements.productsGrid.innerHTML, /Awwal/);

        api.resetProductFilters();
        assert.equal(api.getState().currentFilter, 'all');
        assert.equal(elements.productsCount.textContent, PRODUCTS.length + ' products');
    });
});
