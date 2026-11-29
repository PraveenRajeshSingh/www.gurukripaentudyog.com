// ══════════════════════════════════════════
// CLIENT-SIDE SEARCH ENGINE (Synonyms, Typo Tolerance, ARIA Combobox)
// Zero dependencies, no network calls, Devanagari-aware normalization.
// ══════════════════════════════════════════
(function (global) {
    'use strict';

    const RECENT_KEY = 'gb_recent_searches';
    const MAX_RECENT = 5;
    const MAX_SUGGESTIONS = 8;

    const SYNONYM_MAP = {
        'eent': 'brick',
        'eet': 'brick',
        'ent': 'brick',
        'ईंट': 'brick',
        'ईट': 'brick',
        'bricks': 'brick',
        'brick': 'brick',
        'inta': 'brick',
        'bhatta': 'kiln',
        'bhatha': 'kiln',
        'kiln': 'kiln',
        'भट्टा': 'kiln',
        'laal': 'red',
        'lal': 'red',
        'red': 'red',
        'लाल': 'red',
        'peti': 'peti',
        'paeti': 'peti',
        'पेटी': 'peti',
        'awwal': 'awwal',
        'aawal': 'awwal',
        'avval': 'awwal',
        'अव्वल': 'awwal',
        'आव्वल': 'awwal',
        'first class': 'awwal',
        '1st class': 'awwal',
        'shiv': 'shiv',
        'shiva': 'shiv',
        'शिव': 'shiv',
        'machine': 'machine wirecut',
        'wirecut': 'machine wirecut',
        'wire cut': 'machine wirecut',
        'mashin': 'machine wirecut',
        'heavy': 'heavy duty',
        'heavy duty': 'heavy duty',
        'bhari': 'heavy duty',
        'load bearing': 'heavy duty',
        'partition': 'partition',
        '4.5': 'partition',
        'four inch': 'partition',
        'foundation': 'foundation',
        'neev': 'foundation',
        'नींव': 'foundation',
        '13.5': 'foundation',
        'rate': 'price',
        'price': 'price',
        'bhav': 'price',
        'kimat': 'price',
        'दाम': 'price',
        'भाव': 'price',
        'trolley': 'trolley',
        'tractor': 'trolley',
        'load': 'trolley',
        'ट्रॉली': 'trolley',
        'delivery': 'delivery',
        'supply': 'delivery',
        'dispatch': 'delivery',
        'pahuchana': 'delivery',
        'quote': 'quote',
        'quotation': 'quote',
        'estimate': 'quote',
        'hisaab': 'quote'
    };

    const QUICK_ANSWERS = [
        { id: 'qa-calc', title: 'Brick calculator', keywords: 'calculator estimate wall bricks hisaab count', action: () => document.getElementById('calculator')?.scrollIntoView({ behavior: 'smooth' }) },
        { id: 'qa-quote', title: 'Get a quote', keywords: 'quote quotation bulk rate price bhatta', action: () => typeof global.openBulkQuoteModal === 'function' && global.openBulkQuoteModal() },
        { id: 'qa-pincode', title: 'Delivery to my pincode', keywords: 'delivery pincode supply dispatch trolley pahuchana', action: () => typeof global.openPincodeModal === 'function' && global.openPincodeModal('Bricks') },
        { id: 'qa-rates', title: 'Brick rates & trolley price', keywords: 'price rate bhav kimat trolley tractor bhatta kiln', action: () => document.getElementById('products')?.scrollIntoView({ behavior: 'smooth' }) }
    ];

    const CATEGORY_ENTRIES = [
        { id: 'cat-shiv', slug: 'shiv-eent', title: 'Shiv Eent (Grade-A)', keywords: 'shiv eent grade-a double fired load bearing' },
        { id: 'cat-awwal', slug: 'awwal', title: 'Awwal Bricks (Heavy Duty)', keywords: 'awwal first class 1st class heavy duty foundation neev' },
        { id: 'cat-laal', slug: 'laal-peti', title: 'Laal Peti Bricks', keywords: 'laal peti red clay home boundary' },
        { id: 'cat-machine', slug: 'machine-made', title: 'Machine Made Wirecut', keywords: 'machine wirecut mashin precision exposed' },
        { id: 'cat-premium', slug: 'premium', title: 'Premium & First Class Red', keywords: 'premium first class red clay structural' },
        { id: 'cat-standard', slug: 'standard', title: 'Standard & Hollow Partition', keywords: 'standard hollow partition 4.5 four inch' }
    ];

    const POPULAR_SEARCHES = ['Awwal', 'Laal Peti', 'Shiv Eent', 'Wirecut', 'Bhatta rate'];

    function normalizeText(str) {
        if (!str) return '';
        return String(str)
            .toLowerCase()
            .trim()
            // Preserve ASCII alphanumeric, Devanagari (\u0900-\u097F), and spaces
            .replace(/[^\u0900-\u097Fa-z0-9.\s]/gi, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    function expandSynonyms(normQuery) {
        if (!normQuery) return { normalized: '', tokens: [], expandedTokens: [], didYouMean: null };
        let expandedPhrase = normQuery;
        // Phrase-level synonyms first (sorted longest-first)
        Object.keys(SYNONYM_MAP)
            .filter(k => k.includes(' '))
            .sort((a, b) => b.length - a.length)
            .forEach(phrase => {
                if (expandedPhrase.includes(phrase)) {
                    expandedPhrase = expandedPhrase.replace(phrase, phrase + ' ' + SYNONYM_MAP[phrase]);
                }
            });

        const rawTokens = normQuery.split(' ').filter(Boolean);
        const expandedSet = new Set(rawTokens);
        expandedPhrase.split(' ').filter(Boolean).forEach(t => expandedSet.add(t));

        rawTokens.forEach(tok => {
            if (SYNONYM_MAP[tok]) {
                SYNONYM_MAP[tok].split(' ').forEach(s => expandedSet.add(s));
            }
        });

        return {
            normalized: normQuery,
            tokens: rawTokens,
            expandedTokens: Array.from(expandedSet),
            didYouMean: null
        };
    }

    function levenshtein(a, b) {
        if (a === b) return 0;
        const la = a.length;
        const lb = b.length;
        if (!la) return lb;
        if (!lb) return la;
        const prev = new Array(lb + 1);
        const curr = new Array(lb + 1);
        for (let j = 0; j <= lb; j++) prev[j] = j;
        for (let i = 1; i <= la; i++) {
            curr[0] = i;
            for (let j = 1; j <= lb; j++) {
                const cost = a[i - 1] === b[j - 1] ? 0 : 1;
                curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
            }
            for (let j = 0; j <= lb; j++) prev[j] = curr[j];
        }
        return prev[lb];
    }

    function fuzzyMatchToken(token, vocabWord) {
        if (!token || !vocabWord) return false;
        if (vocabWord.startsWith(token) || vocabWord.includes(token)) return true;
        const maxDist = token.length <= 5 ? 1 : 2;
        if (Math.abs(token.length - vocabWord.length) > maxDist) return false;
        return levenshtein(token, vocabWord) <= maxDist;
    }

    function buildProductIndex(products) {
        const list = Array.isArray(products) ? products : [];
        return list.map(p => {
            const extraTags = [
                p.category === 'awwal' ? 'awwal first class 1st class heavy duty foundation neev 28200 trolley' : '',
                p.category === 'laal-peti' ? 'laal peti red clay 25000 trolley' : '',
                p.category === 'shiv-eent' ? 'shiv eent grade-a double fired load bearing' : '',
                p.category === 'machine-made' ? 'machine wirecut mashin precision' : '',
                p.category === 'standard' ? 'partition 4.5 four inch hollow' : '',
                'brick kiln bhatta price rate trolley delivery'
            ].join(' ');
            const nameNorm = normalizeText((p.name || '') + ' ' + (p.name_hi || ''));
            const catNorm = normalizeText(p.category);
            const descNorm = normalizeText(
                (p.desc || '') + ' ' + (p.desc_hi || '') + ' ' +
                (p.grade || '') + ' ' + (p.grade_hi || '') + ' ' +
                (p.features || []).join(' ') + ' ' + (p.features_hi || []).join(' ') + ' ' + extraTags
            );
            const vocab = Array.from(new Set((nameNorm + ' ' + catNorm + ' ' + descNorm).split(' ').filter(w => w.length >= 2)));
            return {
                product: p,
                nameNorm,
                catNorm,
                descNorm,
                vocab
            };
        });
    }

    function findDidYouMean(tokens, vocabPool) {
        if (!tokens.length || !vocabPool.length) return null;
        let changed = false;
        const corrected = tokens.map(tok => {
            if (SYNONYM_MAP[tok] || vocabPool.some(v => v.startsWith(tok))) return tok;
            let best = null;
            let bestDist = Infinity;
            const maxDist = tok.length <= 5 ? 1 : 2;
            for (const word of vocabPool) {
                if (Math.abs(word.length - tok.length) > maxDist) continue;
                const d = levenshtein(tok, word);
                if (d > 0 && d <= maxDist && d < bestDist) {
                    bestDist = d;
                    best = word;
                }
            }
            if (best) { changed = true; return best; }
            return tok;
        });
        return changed ? corrected.join(' ') : null;
    }

    function searchProducts(query, productsInput) {
        const list = Array.isArray(productsInput) ? productsInput : (typeof PRODUCTS !== 'undefined' ? PRODUCTS : []);
        const norm = normalizeText(query);
        if (!norm) return { products: list, categories: [], quickAnswers: [], didYouMean: null };

        const { tokens, expandedTokens } = expandSynonyms(norm);
        const index = buildProductIndex(list);
        const vocabPool = Array.from(new Set(index.flatMap(entry => entry.vocab).concat(Object.keys(SYNONYM_MAP))));
        const didYouMean = findDidYouMean(tokens, vocabPool);

        const scored = [];
        for (const entry of index) {
            const p = entry.product;
            let score = 0;

            // Exact name match / substring
            if (entry.nameNorm === norm) score += 120;
            else if (entry.nameNorm.includes(norm)) score += 85;

            for (const tok of tokens) {
                if (entry.nameNorm.includes(tok)) score += 45;
                else if (entry.catNorm.includes(tok)) score += 28;
                else if (entry.descNorm.includes(tok)) score += 14;
                else if (entry.vocab.some(v => fuzzyMatchToken(tok, v))) score += 22;
            }

            for (const exp of expandedTokens) {
                if (tokens.includes(exp)) continue;
                if (entry.nameNorm.includes(exp)) score += 36;
                else if (entry.catNorm.includes(exp)) score += 24;
                else if (entry.descNorm.includes(exp)) score += 12;
            }

            if (score > 0) {
                // Boost in-stock and best sellers
                if (p.stock === 'in-stock') score += 8;
                if (p.badge === 'Best Seller' || p.badge === 'Heavy Duty' || p.badge === 'Popular') score += 6;
                score += Math.min(5, Number(p.rating || 0));
                scored.push({ product: p, score });
            }
        }

        scored.sort((a, b) => b.score - a.score);

        const matchedCats = CATEGORY_ENTRIES.filter(c => {
            const hay = normalizeText(c.title + ' ' + c.keywords);
            return expandedTokens.some(tok => hay.includes(tok));
        });

        const matchedQA = QUICK_ANSWERS.filter(q => {
            const hay = normalizeText(q.title + ' ' + q.keywords);
            return expandedTokens.some(tok => hay.includes(tok));
        });

        return {
            products: scored.map(s => s.product),
            categories: matchedCats,
            quickAnswers: matchedQA,
            didYouMean
        };
    }

    function getRecentSearches() {
        try {
            const raw = localStorage.getItem(RECENT_KEY);
            const arr = raw ? JSON.parse(raw) : [];
            return Array.isArray(arr) ? arr.slice(0, MAX_RECENT) : [];
        } catch (_) {
            return [];
        }
    }

    function saveRecentSearch(q) {
        const clean = String(q || '').trim();
        if (!clean || clean.length < 2) return;
        try {
            const existing = getRecentSearches().filter(x => x.toLowerCase() !== clean.toLowerCase());
            existing.unshift(clean);
            localStorage.setItem(RECENT_KEY, JSON.stringify(existing.slice(0, MAX_RECENT)));
        } catch (_) { /* ignore */ }
    }

    function clearRecentSearches() {
        try {
            localStorage.removeItem(RECENT_KEY);
        } catch (_) { /* ignore */ }
    }

    function escapeHTML(value) {
        const text = String(value ?? '');
        return typeof global.sanitizeHTML === 'function'
            ? global.sanitizeHTML(text)
            : text.replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#039;' }[c]));
    }

    function highlightMatch(text, query) {
        const source = String(text ?? '');
        const tokens = normalizeText(query).split(' ').filter(t => t.length >= 2);
        if (!tokens.length) return escapeHTML(source);
        const escaped = tokens.map(t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
        const re = new RegExp('(' + escaped.join('|') + ')', 'gi');
        let html = '';
        let cursor = 0;
        let match;
        while ((match = re.exec(source)) !== null) {
            html += escapeHTML(source.slice(cursor, match.index));
            html += '<mark>' + escapeHTML(match[0]) + '</mark>';
            cursor = match.index + match[0].length;
        }
        return html + escapeHTML(source.slice(cursor));
    }

    function focusSearchInput() {
        const input = document.getElementById('navSearch');
        if (!input) return;
        const header = document.querySelector('header.nav');
        const toggle = document.getElementById('mobileSearchToggle');
        header?.classList.add('is-search-open');
        toggle?.setAttribute('aria-expanded', 'true');
        input.focus({ preventScroll: true });
        input.select();
    }

    function initSearchUI() {
        if (typeof document === 'undefined') return;
        const input = document.getElementById('navSearch');
        const box = document.getElementById('searchSuggestions');
        const header = document.querySelector('header.nav');
        const mobileToggle = document.getElementById('mobileSearchToggle');
        if (!input || !box) return;

        let debounceTimer = null;
        let activeIdx = -1;
        let currentItems = [];

        function setMobileSearchOpen(open, focusInput = false) {
            header?.classList.toggle('is-search-open', !!open);
            mobileToggle?.setAttribute('aria-expanded', String(!!open));
            if (open && focusInput) focusSearchInput();
        }

        function closeDropdown() {
            clearTimeout(debounceTimer);
            box.hidden = true;
            box.innerHTML = '';
            activeIdx = -1;
            currentItems = [];
            input.setAttribute('aria-expanded', 'false');
            input.removeAttribute('aria-activedescendant');
            setMobileSearchOpen(false);
        }

        function setActiveIndex(idx) {
            const opts = Array.from(box.querySelectorAll('.search-sug-item'));
            opts.forEach((el, i) => {
                const selected = i === idx;
                el.setAttribute('aria-selected', selected ? 'true' : 'false');
                if (selected) {
                    input.setAttribute('aria-activedescendant', el.id);
                    el.scrollIntoView({ block: 'nearest' });
                }
            });
            activeIdx = idx;
            if (idx < 0) input.removeAttribute('aria-activedescendant');
        }

        function applyProductResults(query, res) {
            const cleanQuery = String(query || '').trim();
            if (typeof global.renderProducts !== 'function') return;
            global.renderProducts(undefined, {
                query: cleanQuery,
                products: cleanQuery ? res.products : []
            });
        }

        function renderDropdown(query) {
            const q = String(query || '').trim();
            currentItems = [];
            activeIdx = -1;

            if (!q) {
                const recent = getRecentSearches();
                let html = '';
                if (recent.length) {
                    html += `<div class="search-sug-group"><span>Recent Searches</span><button type="button" class="search-sug-clear" id="clearRecentSearchBtn">Clear</button></div>`;
                    recent.forEach((term, i) => {
                        const id = 'sug-rec-' + i;
                        currentItems.push({ type: 'recent', value: term });
                        html += `<button type="button" class="search-sug-item" id="${id}" role="option" aria-selected="false" data-sug-idx="${currentItems.length - 1}"><span>${highlightMatch(term, '')}</span><span class="search-sug-meta">Recent</span></button>`;
                    });
                }
                html += `<div class="search-sug-group"><span>Popular Searches</span></div>`;
                POPULAR_SEARCHES.forEach((term, i) => {
                    const id = 'sug-pop-' + i;
                    currentItems.push({ type: 'popular', value: term });
                    html += `<button type="button" class="search-sug-item" id="${id}" role="option" aria-selected="false" data-sug-idx="${currentItems.length - 1}"><span>${term}</span><span class="search-sug-meta">Popular</span></button>`;
                });
                box.innerHTML = html;
                box.hidden = false;
                input.setAttribute('aria-expanded', 'true');
                return;
            }

            const res = searchProducts(q);
            let html = '';
            if (res.didYouMean) {
                html += `<div class="search-sug-dym">Did you mean <button type="button" data-popular-q="${escapeHTML(res.didYouMean)}">${escapeHTML(res.didYouMean)}</button>?</div>`;
            }

            const maxP = Math.min(4, res.products.length);
            if (maxP > 0) {
                html += `<div class="search-sug-group"><span>Products</span></div>`;
                for (let i = 0; i < maxP; i++) {
                    if (currentItems.length >= MAX_SUGGESTIONS) break;
                    const p = res.products[i];
                    const id = 'sug-prod-' + p.id;
                    currentItems.push({ type: 'product', product: p });
                    html += `<button type="button" class="search-sug-item" id="${id}" role="option" aria-selected="false" data-sug-idx="${currentItems.length - 1}"><span>${highlightMatch(p.name, q)}</span><span class="search-sug-meta">₹${p.price}/pc</span></button>`;
                }
            }

            if (res.categories.length && currentItems.length < MAX_SUGGESTIONS) {
                html += `<div class="search-sug-group"><span>Categories</span></div>`;
                for (const c of res.categories) {
                    if (currentItems.length >= MAX_SUGGESTIONS) break;
                    const id = 'sug-' + c.id;
                    currentItems.push({ type: 'category', category: c });
                    html += `<button type="button" class="search-sug-item" id="${id}" role="option" aria-selected="false" data-sug-idx="${currentItems.length - 1}"><span>${highlightMatch(c.title, q)}</span><span class="search-sug-meta">Category</span></button>`;
                }
            }

            if (res.quickAnswers.length && currentItems.length < MAX_SUGGESTIONS) {
                html += `<div class="search-sug-group"><span>Quick Answers</span></div>`;
                for (const qa of res.quickAnswers) {
                    if (currentItems.length >= MAX_SUGGESTIONS) break;
                    const id = 'sug-' + qa.id;
                    currentItems.push({ type: 'qa', qa });
                    html += `<button type="button" class="search-sug-item" id="${id}" role="option" aria-selected="false" data-sug-idx="${currentItems.length - 1}"><span>${highlightMatch(qa.title, q)}</span><span class="search-sug-meta">Quick Action</span></button>`;
                }
            }

            if (!currentItems.length) {
                html += `<div class="search-sug-group"><span>No direct matches · Try popular</span></div>`;
                POPULAR_SEARCHES.slice(0, 4).forEach((term, i) => {
                    const id = 'sug-empty-' + i;
                    currentItems.push({ type: 'popular', value: term });
                    html += `<button type="button" class="search-sug-item" id="${id}" role="option" aria-selected="false" data-sug-idx="${currentItems.length - 1}"><span>${term}</span><span class="search-sug-meta">Popular</span></button>`;
                });
            }

            box.innerHTML = html;
            box.hidden = false;
            input.setAttribute('aria-expanded', 'true');
        }

        function activateItem(item) {
            if (!item) return;
            if (item.type === 'product') {
                saveRecentSearch(item.product.name);
                closeDropdown();
                if (typeof global.openProductDetail === 'function') global.openProductDetail(item.product.id);
            } else if (item.type === 'category') {
                saveRecentSearch(item.category.title);
                closeDropdown();
                if (typeof global.filterProducts === 'function') global.filterProducts(item.category.slug);
            } else if (item.type === 'qa') {
                closeDropdown();
                if (typeof item.qa.action === 'function') item.qa.action();
            } else if (item.type === 'recent' || item.type === 'popular') {
                input.value = item.value;
                saveRecentSearch(item.value);
                const res = searchProducts(item.value);
                applyProductResults(item.value, res);
                closeDropdown();
                document.getElementById('products')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        }

        mobileToggle?.addEventListener('click', () => {
            const open = !header?.classList.contains('is-search-open');
            if (open) setMobileSearchOpen(true, true);
            else closeDropdown();
        });

        input.addEventListener('focus', () => renderDropdown(input.value));

        input.addEventListener('input', () => {
            clearTimeout(debounceTimer);
            const q = input.value;
            debounceTimer = setTimeout(() => {
                const res = searchProducts(q);
                renderDropdown(q);
                applyProductResults(q.trim(), res);
            }, 150);
        });

        input.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowDown') {
                if (box.hidden) renderDropdown(input.value);
                if (!currentItems.length) return;
                e.preventDefault();
                setActiveIndex((activeIdx + 1) % currentItems.length);
            } else if (e.key === 'ArrowUp') {
                if (!currentItems.length) return;
                e.preventDefault();
                setActiveIndex(activeIdx <= 0 ? currentItems.length - 1 : activeIdx - 1);
            } else if (e.key === 'Enter') {
                if (activeIdx >= 0 && currentItems[activeIdx]) {
                    e.preventDefault();
                    activateItem(currentItems[activeIdx]);
                } else {
                    const q = input.value.trim();
                    if (q) {
                        saveRecentSearch(q);
                        const res = searchProducts(q);
                        applyProductResults(q, res);
                        closeDropdown();
                        document.getElementById('products')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }
                }
            } else if (e.key === 'Escape') {
                closeDropdown();
                input.blur();
            }
        });

        box.addEventListener('click', (e) => {
            const clearBtn = e.target.closest('#clearRecentSearchBtn');
            if (clearBtn) {
                clearRecentSearches();
                renderDropdown(input.value);
                return;
            }
            const popBtn = e.target.closest('[data-popular-q]');
            if (popBtn) {
                const val = popBtn.getAttribute('data-popular-q');
                input.value = val;
                saveRecentSearch(val);
                applyProductResults(val, searchProducts(val));
                closeDropdown();
                return;
            }
            const opt = e.target.closest('.search-sug-item');
            if (opt) {
                const idx = Number(opt.getAttribute('data-sug-idx'));
                if (!Number.isNaN(idx) && currentItems[idx]) activateItem(currentItems[idx]);
            }
        });

        document.addEventListener('click', (e) => {
            const searchArea = input.closest('.nav-search');
            if (searchArea?.contains(e.target) || e.target === mobileToggle) return;
            closeDropdown();
        });
    }

    function initSearchSafely() {
        try {
            initSearchUI();
        } catch (err) {
            console.error('[GBI] search initialization failed:', err);
        }
    }

    if (typeof document !== 'undefined') {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initSearchSafely);
        else initSearchSafely();
    }

    const api = {
        SYNONYM_MAP,
        normalizeText,
        expandSynonyms,
        levenshtein,
        searchProducts,
        getRecentSearches,
        saveRecentSearch,
        clearRecentSearches,
        highlightMatch,
        focusSearchInput
    };

    global.SearchEngine = api;
    if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
