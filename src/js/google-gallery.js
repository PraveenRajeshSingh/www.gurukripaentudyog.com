'use strict';
/*
 * Live Google Maps photo gallery.
 *
 * Shows the business's public photos from Google Maps inside the existing
 * factory gallery. Photos are fetched live through the official Google Maps
 * JavaScript API + Places API (New) (Place Details "photos" field) and are
 * rendered with Google-hosted URLs only. Nothing is downloaded, copied,
 * edited, persisted or used as a 3D texture; the only stored Google detail is
 * the Place ID below.
 *
 * - Loads the Google loader only when the gallery section scrolls into view.
 * - Falls back to the local photos already in the HTML when no build-time API
 *   key is configured, or when loading/fetching/rendering fails.
 * - Each photo keeps its author attribution and a Google Maps link, and the
 *   gallery links to the Google Maps Platform Terms and Google Privacy Policy.
 * - Cards tilt in 3D with a fine pointer (reduced motion respected) and open a
 *   swipeable, keyboard-accessible full-screen viewer that uses the site's
 *   shared overlay lock.
 */
(function (global) {
    'use strict';

    // Public business identifiers (not secrets). Photos are always fetched live.
    const PLACE_ID = 'ChIJHxSgC7gvkDkRQQdMNGsxg4M';
    const PLACE_LINK = 'https://maps.app.goo.gl/9CujHsBqmR2Fcc2MA?g_st=ac';
    const TERMS_URL = 'https://cloud.google.com/maps-platform/terms';
    const PRIVACY_URL = 'https://policies.google.com/privacy';
    const MAPS_API_BASE = 'https://maps.googleapis.com/maps/api/js';
    const SCRIPT_ID = 'gb-google-maps-api';
    const CALLBACK_NAME = '__gbGoogleMapsReady';
    const LOAD_TIMEOUT_MS = 12000;
    const MAX_PHOTOS = 8;
    const CARD_IMAGE = { maxWidth: 900, maxHeight: 675 };
    const VIEWER_IMAGE = { maxWidth: 1600, maxHeight: 1200 };

    const ICONS = {
        expand: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>',
        close: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12"/></svg>',
        prev: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>',
        next: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>'
    };

    const state = {
        inited: false,
        status: 'idle', // idle | waiting | loading | live | fallback
        reason: '',
        key: '',
        photos: [],
        displayName: '',
        cards: [],
        index: 0,
        imageErrors: 0,
        rootEl: null,
        liveEl: null,
        fallbackEl: null,
        observer: null,
        viewerEl: null,
        viewerImg: null,
        viewerCount: null,
        viewerCredit: null,
        viewerError: null,
        viewerPrev: null,
        viewerNext: null,
        viewerClose: null,
        viewerStage: null,
        viewerOpen: false,
        viewerLocked: false,
        lastFocus: null,
        authHooked: false
    };

    let mapsPromise = null;
    let pendingAuthReject = null;

    // ---------------------------------------------------------------------
    // Text helpers
    // ---------------------------------------------------------------------
    function tr(key, fallback) {
        try {
            if (typeof translationValue === 'function') {
                const value = translationValue(key);
                if (typeof value === 'string' && value && value !== key) return value;
            }
        } catch (_) { /* fall through to fallback */ }
        return fallback;
    }

    function format(template, vars) {
        return String(template || '').replace(/\{([a-zA-Z0-9_]+)\}/g, function (match, name) {
            return Object.prototype.hasOwnProperty.call(vars || {}, name) ? String(vars[name]) : match;
        });
    }

    function safeUrl(value) {
        if (typeof value !== 'string' || !value) return '';
        try {
            const base = (global.location && global.location.href) ? global.location.href : 'https://www.gurukripaentudyog.com/';
            const parsed = new URL(value, base);
            return (parsed.protocol === 'https:' || parsed.protocol === 'http:') ? parsed.href : '';
        } catch (_) {
            return '';
        }
    }

    function readKey() {
        try {
            const meta = document.querySelector('meta[name="google-maps-api-key"]');
            const value = meta ? String(meta.getAttribute('content') || '').trim() : '';
            if (!value) return '';
            if (/\{\{|\}\}/.test(value)) return '';
            if (/^YOUR_|_KEY_HERE$/i.test(value)) return '';
            return value;
        } catch (_) {
            return '';
        }
    }

    // ---------------------------------------------------------------------
    // Photo data helpers (in-memory only; never persisted)
    // ---------------------------------------------------------------------
    function photoUri(photo, maxWidth, maxHeight) {
        if (!photo || typeof photo.getURI !== 'function') return '';
        try {
            const uri = photo.getURI({ maxWidth: maxWidth, maxHeight: maxHeight });
            if (typeof uri === 'string' && /^https:\/\//i.test(uri)) return uri;
        } catch (_) { /* ignore */ }
        return '';
    }

    function authorsFor(photo) {
        const raw = (photo && Array.isArray(photo.authorAttributions)) ? photo.authorAttributions : [];
        const list = [];
        raw.forEach(function (author) {
            if (!author) return;
            const name = (typeof author.displayName === 'string') ? author.displayName.trim() : '';
            const uri = safeUrl(author.uri);
            if (!name && !uri) return;
            list.push({
                name: name || tr('gallery.authorFallback', 'Google Maps contributor'),
                uri: uri
            });
        });
        if (!list.length) {
            list.push({ name: tr('gallery.authorFallback', 'Google Maps contributor'), uri: '' });
        }
        return list;
    }

    function photoAlt(index) {
        const total = state.photos.length;
        const base = format(
            tr('gallery.googlePhotoAlt', 'Photo {n} of {total} from the Google Maps listing of Guru Kripa Eant Udyog'),
            { n: index + 1, total: total }
        );
        const names = authorsFor(state.photos[index]).map(function (a) { return a.name; }).filter(Boolean);
        if (!names.length) return base;
        return base + ' ' + format(tr('gallery.byAuthor', 'by {author}'), { author: names.join(', ') });
    }

    function openLabel(index) {
        return format(
            tr('gallery.openPhoto', 'Open photo {n} of {total} in full screen'),
            { n: index + 1, total: state.photos.length }
        );
    }

    function renderAuthorLine(el, photo) {
        if (!el) return;
        el.textContent = '';
        const label = document.createElement('span');
        label.className = 'gg-credit__label';
        label.setAttribute('data-i18n', 'gallery.creditPrefix');
        label.textContent = tr('gallery.creditPrefix', 'Photo by');
        el.appendChild(label);
        el.appendChild(document.createTextNode(' '));
        authorsFor(photo).forEach(function (author, i) {
            if (i) el.appendChild(document.createTextNode(', '));
            let node;
            if (author.uri) {
                node = document.createElement('a');
                node.href = author.uri;
                node.target = '_blank';
                node.rel = 'noopener noreferrer';
            } else {
                node = document.createElement('span');
            }
            node.className = 'gg-credit__author';
            node.textContent = author.name;
            el.appendChild(node);
        });
    }

    function appendLegal(parent, className) {
        if (!parent) return null;
        const legal = document.createElement('p');
        legal.className = className || 'gg-live__legal';
        const note = document.createElement('span');
        note.setAttribute('data-i18n', 'gallery.legalNote');
        note.textContent = tr('gallery.legalNote', 'Photos and credits are shown live from Google Maps.');
        legal.appendChild(note);
        legal.appendChild(document.createTextNode(' '));
        const terms = document.createElement('a');
        terms.href = TERMS_URL;
        terms.target = '_blank';
        terms.rel = 'noopener noreferrer';
        terms.setAttribute('data-i18n', 'gallery.terms');
        terms.textContent = tr('gallery.terms', 'Google Maps Platform Terms of Service');
        legal.appendChild(terms);
        const sep = document.createElement('span');
        sep.setAttribute('aria-hidden', 'true');
        sep.textContent = ' \u00b7 ';
        legal.appendChild(sep);
        const privacy = document.createElement('a');
        privacy.href = PRIVACY_URL;
        privacy.target = '_blank';
        privacy.rel = 'noopener noreferrer';
        privacy.setAttribute('data-i18n', 'gallery.privacy');
        privacy.textContent = tr('gallery.privacy', 'Google Privacy Policy');
        legal.appendChild(privacy);
        parent.appendChild(legal);
        return legal;
    }

    // ---------------------------------------------------------------------
    // Maps JavaScript API + Places API (New) loader (lazy, once)
    // ---------------------------------------------------------------------
    function hookAuthFailure() {
        if (state.authHooked) return;
        state.authHooked = true;
        const prev = global.gm_authFailure;
        global.gm_authFailure = function () {
            if (typeof pendingAuthReject === 'function') {
                const fn = pendingAuthReject;
                pendingAuthReject = null;
                try { fn(new Error('auth-failure')); } catch (_) { /* ignore */ }
            }
            if (typeof prev === 'function') {
                try { prev.apply(this, arguments); } catch (_) { /* ignore */ }
            }
        };
    }

    function loadMapsApi(key) {
        const existing = global.google && global.google.maps;
        if (existing) {
            if (typeof existing.importLibrary === 'function') {
                return existing.importLibrary('places').then(function () { return existing; });
            }
            if (existing.places && typeof existing.places.Place === 'function') {
                return Promise.resolve(existing);
            }
        }
        if (mapsPromise) return mapsPromise;

        mapsPromise = new Promise(function (resolve, reject) {
            if (document.getElementById(SCRIPT_ID)) {
                reject(new Error('loader-duplicate'));
                return;
            }
            let settled = false;
            let timer = null;
            function finish(err) {
                if (settled) return;
                settled = true;
                if (timer) clearTimeout(timer);
                pendingAuthReject = null;
                if (err) {
                    try { delete global[CALLBACK_NAME]; } catch (_) { global[CALLBACK_NAME] = undefined; }
                    reject(err);
                } else {
                    resolve();
                }
            }
            timer = setTimeout(function () { finish(new Error('timeout')); }, LOAD_TIMEOUT_MS);
            pendingAuthReject = finish;
            hookAuthFailure();
            global[CALLBACK_NAME] = function () {
                try {
                    const g = global.google;
                    if (!g || !g.maps) { finish(new Error('api-missing')); return; }
                    if (typeof g.maps.importLibrary === 'function') {
                        g.maps.importLibrary('places').then(function () {
                            finish(null);
                        }, function () {
                            finish(new Error('places-library'));
                        });
                    } else if (g.maps.places && typeof g.maps.places.Place === 'function') {
                        finish(null);
                    } else {
                        finish(new Error('places-library'));
                    }
                } catch (_) {
                    finish(new Error('callback-error'));
                }
            };
            const script = document.createElement('script');
            script.id = SCRIPT_ID;
            script.async = true;
            script.defer = true;
            script.src = MAPS_API_BASE + '?key=' + encodeURIComponent(key) +
                '&libraries=places&loading=async&callback=' + CALLBACK_NAME;
            script.onerror = function () { finish(new Error('script-error')); };
            (document.head || document.documentElement).appendChild(script);
        }).then(function () {
            return global.google.maps;
        });
        return mapsPromise;
    }

    function fetchPlacePhotos(key) {
        return loadMapsApi(key).then(function (maps) {
            if (maps.places && typeof maps.places.Place === 'function') return maps.places;
            if (typeof maps.importLibrary === 'function') {
                return maps.importLibrary('places').then(function (loaded) {
                    if (!loaded || typeof loaded.Place !== 'function') throw new Error('places-missing');
                    return loaded;
                });
            }
            throw new Error('places-missing');
        }).then(function (placesLib) {
            const place = new placesLib.Place({ id: PLACE_ID });
            if (!place || typeof place.fetchFields !== 'function') throw new Error('place-unsupported');
            const request = place.fetchFields({ fields: ['photos', 'displayName'] });
            return Promise.resolve(request).then(function () {
                const photos = Array.isArray(place.photos)
                    ? place.photos.filter(function (photo) { return photo && typeof photo.getURI === 'function'; })
                    : [];
                let displayName = '';
                if (typeof place.displayName === 'string') displayName = place.displayName;
                else if (place.displayName && typeof place.displayName.text === 'string') displayName = place.displayName.text;
                return { photos: photos, displayName: displayName };
            });
        });
    }

    // ---------------------------------------------------------------------
    // Tilt cards + live grid
    // ---------------------------------------------------------------------
    function finePointer() {
        try { return !!(global.matchMedia && global.matchMedia('(hover: hover) and (pointer: fine)').matches); } catch (_) { return false; }
    }

    function prefersReducedMotion() {
        try { return !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (_) { return false; }
    }

    function attachTilt(card) {
        if (!finePointer()) return;
        let raf = 0;
        let pending = null;
        const reset = function () {
            if (raf) { cancelAnimationFrame(raf); raf = 0; }
            pending = null;
            card.classList.remove('is-tilting');
            card.style.transform = '';
            card.style.removeProperty('--gg-mx');
            card.style.removeProperty('--gg-my');
        };
        card.addEventListener('pointermove', function (event) {
            if (event.pointerType !== 'mouse' || prefersReducedMotion()) return;
            pending = { x: event.clientX, y: event.clientY };
            if (raf) return;
            raf = requestAnimationFrame(function () {
                raf = 0;
                if (!pending) return;
                const rect = card.getBoundingClientRect();
                if (!rect.width || !rect.height) return;
                const px = Math.max(-0.5, Math.min(0.5, (pending.x - rect.left) / rect.width - 0.5));
                const py = Math.max(-0.5, Math.min(0.5, (pending.y - rect.top) / rect.height - 0.5));
                card.classList.add('is-tilting');
                card.style.transform = 'perspective(900px) rotateX(' + (-py * 6).toFixed(2) + 'deg) rotateY(' +
                    (px * 8).toFixed(2) + 'deg) translateY(-4px)';
                card.style.setProperty('--gg-mx', ((px + 0.5) * 100).toFixed(1) + '%');
                card.style.setProperty('--gg-my', ((py + 0.5) * 100).toFixed(1) + '%');
            });
        });
        card.addEventListener('pointerleave', reset);
        card.addEventListener('pointercancel', reset);
        card.addEventListener('focusout', function (event) {
            if (!card.contains(event.relatedTarget)) reset();
        });
    }

    function onCardImageError(index, card) {
        if (!card || card.dataset.ggError === '1') return;
        card.dataset.ggError = '1';
        card.hidden = true;
        state.imageErrors++;
        if (state.photos.length && state.imageErrors >= state.photos.length) {
            fallbackToLocal('images-failed');
        }
    }

    function buildCard(photo, index) {
        const card = document.createElement('article');
        card.className = 'gg-card';
        card.dataset.ggCard = String(index);

        const openBtn = document.createElement('button');
        openBtn.type = 'button';
        openBtn.className = 'gg-card__open';
        openBtn.dataset.ggOpen = String(index);
        openBtn.setAttribute('aria-haspopup', 'dialog');
        openBtn.setAttribute('aria-label', openLabel(index));

        const img = document.createElement('img');
        img.className = 'gg-card__img';
        img.loading = 'lazy';
        img.decoding = 'async';
        img.draggable = false;
        img.width = CARD_IMAGE.maxWidth;
        img.height = CARD_IMAGE.maxHeight;
        img.alt = photoAlt(index);
        const uri = photoUri(photo, CARD_IMAGE.maxWidth, CARD_IMAGE.maxHeight);
        if (uri) img.src = uri;
        else img.hidden = true;
        img.addEventListener('error', function () { onCardImageError(index, card); }, { once: true });

        const glare = document.createElement('span');
        glare.className = 'gg-card__glare';
        glare.setAttribute('aria-hidden', 'true');
        const expand = document.createElement('span');
        expand.className = 'gg-card__expand';
        expand.setAttribute('aria-hidden', 'true');
        expand.innerHTML = ICONS.expand;

        openBtn.appendChild(img);
        openBtn.appendChild(glare);
        openBtn.appendChild(expand);
        openBtn.addEventListener('click', function () { openViewer(index); });

        const meta = document.createElement('div');
        meta.className = 'gg-card__meta';
        const credit = document.createElement('p');
        credit.className = 'gg-card__credit';
        renderAuthorLine(credit, photo);
        const source = document.createElement('a');
        source.className = 'gg-card__source';
        source.href = PLACE_LINK;
        source.target = '_blank';
        source.rel = 'noopener noreferrer';
        source.setAttribute('data-i18n', 'gallery.googleMaps');
        source.textContent = tr('gallery.googleMaps', 'Google Maps');
        meta.appendChild(credit);
        meta.appendChild(source);

        card.appendChild(openBtn);
        card.appendChild(meta);
        attachTilt(card);

        state.cards.push({ card: card, openBtn: openBtn, img: img, creditEl: credit, photo: photo, index: index });
        return card;
    }

    function renderLive() {
        const live = state.liveEl;
        if (!live) return;
        live.textContent = '';

        const bar = document.createElement('div');
        bar.className = 'gg-live__bar';
        const note = document.createElement('p');
        note.className = 'gg-live__note';
        note.setAttribute('data-i18n', 'gallery.liveNote');
        note.textContent = tr('gallery.liveNote', 'Live photos from the Google Maps listing for Guru Kripa Eant Udyog.');
        const mapsBtn = document.createElement('a');
        mapsBtn.className = 'btn btn-outline btn-sm gg-live__maps';
        mapsBtn.href = PLACE_LINK;
        mapsBtn.target = '_blank';
        mapsBtn.rel = 'noopener noreferrer';
        mapsBtn.setAttribute('data-i18n', 'gallery.viewOnMaps');
        mapsBtn.textContent = tr('gallery.viewOnMaps', 'View on Google Maps');
        bar.appendChild(note);
        bar.appendChild(mapsBtn);

        const count = document.createElement('p');
        count.className = 'gg-live__count';
        count.setAttribute('aria-live', 'polite');
        count.dataset.ggCount = '';

        const grid = document.createElement('div');
        grid.className = 'gg-grid';
        state.cards = [];
        state.photos.forEach(function (photo, index) {
            grid.appendChild(buildCard(photo, index));
        });

        live.appendChild(bar);
        live.appendChild(count);
        live.appendChild(grid);
        appendLegal(live, 'gg-live__legal');
    }

    // ---------------------------------------------------------------------
    // Full-screen viewer (swipe + keyboard + shared overlay lock)
    // ---------------------------------------------------------------------
    function ensureViewer() {
        if (state.viewerEl) return state.viewerEl;
        const el = document.createElement('div');
        el.className = 'gg-viewer';
        el.id = 'ggViewer';
        el.hidden = true;
        el.tabIndex = -1;
        el.setAttribute('role', 'dialog');
        el.setAttribute('aria-modal', 'true');
        el.setAttribute('aria-hidden', 'true');
        el.setAttribute('aria-label', tr('gallery.viewerLabel', 'Google Maps photos of Guru Kripa Eant Udyog'));
        el.innerHTML =
            '<div class="gg-viewer__backdrop" data-gg-close></div>' +
            '<div class="gg-viewer__panel">' +
                '<div class="gg-viewer__top">' +
                    '<span class="gg-viewer__counter" data-gg-viewer-count aria-live="polite"></span>' +
                    '<a class="gg-viewer__source" href="' + PLACE_LINK + '" target="_blank" rel="noopener noreferrer" data-i18n="gallery.googleMaps">Google Maps</a>' +
                    '<button type="button" class="gg-viewer__close" data-gg-close data-i18n-aria-label="gallery.closeViewer" aria-label="Close photo viewer">' + ICONS.close + '</button>' +
                '</div>' +
                '<div class="gg-viewer__stage" data-gg-stage>' +
                    '<button type="button" class="gg-viewer__nav gg-viewer__nav--prev" data-gg-prev data-i18n-aria-label="gallery.previousPhoto" aria-label="Previous photo">' + ICONS.prev + '</button>' +
                    '<img class="gg-viewer__img" data-gg-viewer-img alt="" draggable="false">' +
                    '<button type="button" class="gg-viewer__nav gg-viewer__nav--next" data-gg-next data-i18n-aria-label="gallery.nextPhoto" aria-label="Next photo">' + ICONS.next + '</button>' +
                    '<p class="gg-viewer__error" data-gg-viewer-error role="status" hidden></p>' +
                '</div>' +
                '<div class="gg-viewer__foot">' +
                    '<p class="gg-viewer__credit" data-gg-viewer-credit></p>' +
                '</div>' +
            '</div>';
        document.body.appendChild(el);

        state.viewerEl = el;
        state.viewerImg = el.querySelector('[data-gg-viewer-img]');
        state.viewerCount = el.querySelector('[data-gg-viewer-count]');
        state.viewerCredit = el.querySelector('[data-gg-viewer-credit]');
        state.viewerError = el.querySelector('[data-gg-viewer-error]');
        state.viewerPrev = el.querySelector('[data-gg-prev]');
        state.viewerNext = el.querySelector('[data-gg-next]');
        state.viewerClose = el.querySelector('.gg-viewer__close');
        state.viewerStage = el.querySelector('[data-gg-stage]');
        appendLegal(el.querySelector('.gg-viewer__foot'), 'gg-viewer__legal');

        try {
            if (typeof applyTranslations === 'function') applyTranslations(el);
        } catch (_) { /* ignore */ }

        el.addEventListener('click', function (event) {
            const target = event.target;
            if (!target || !target.closest) return;
            if (target.closest('[data-gg-close]')) { closeViewer(); return; }
            if (target.closest('[data-gg-prev]')) { showViewer(state.index - 1); return; }
            if (target.closest('[data-gg-next]')) { showViewer(state.index + 1); }
        });
        if (state.viewerImg) {
            state.viewerImg.addEventListener('error', function () { showViewerError(); });
        }
        bindSwipe(el);
        bindViewerKeys();
        return el;
    }

    function bindViewerKeys() {
        if (state.keysBound) return;
        state.keysBound = true;
        document.addEventListener('keydown', function (event) {
            if (!state.viewerOpen) return;
            if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
            if (event.key === 'ArrowLeft') {
                event.preventDefault();
                showViewer(state.index - 1);
            } else if (event.key === 'ArrowRight') {
                event.preventDefault();
                showViewer(state.index + 1);
            }
        });
    }

    function bindSwipe(el) {
        const stage = state.viewerStage;
        if (!stage) return;
        let drag = null;
        stage.addEventListener('pointerdown', function (event) {
            if (!state.viewerOpen || event.pointerType === 'mouse') return;
            if (event.target && event.target.closest && event.target.closest('button, a')) return;
            drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
            try { stage.setPointerCapture(event.pointerId); } catch (_) { /* ignore */ }
        });
        stage.addEventListener('pointermove', function (event) {
            if (!drag || event.pointerId !== drag.id) return;
            const dx = event.clientX - drag.x;
            const dy = event.clientY - drag.y;
            if (Math.abs(dx) <= Math.abs(dy)) return;
            const max = Math.min(stage.clientWidth * 0.28, 160) || 80;
            const shift = Math.max(-max, Math.min(max, dx));
            if (state.viewerImg) {
                state.viewerImg.style.transform = 'translateX(' + shift.toFixed(1) + 'px)';
                state.viewerImg.style.opacity = String(Math.max(0.55, 1 - Math.abs(shift) / (max * 2.2)).toFixed(3));
            }
        });
        const finish = function (event) {
            if (!drag || event.pointerId !== drag.id) return;
            const dx = event.clientX - drag.x;
            const dy = event.clientY - drag.y;
            drag = null;
            if (state.viewerImg) {
                state.viewerImg.style.transform = '';
                state.viewerImg.style.opacity = '';
            }
            if (event.type === 'pointercancel') return;
            if (Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy) * 1.15) {
                showViewer(state.index + (dx < 0 ? 1 : -1));
            }
        };
        stage.addEventListener('pointerup', finish);
        stage.addEventListener('pointercancel', finish);
    }

    function showViewerError() {
        if (state.viewerImg) state.viewerImg.hidden = true;
        if (state.viewerError) {
            state.viewerError.textContent = tr('gallery.photoUnavailable', 'This photo could not be loaded from Google Maps.');
            state.viewerError.hidden = false;
        }
    }

    function showViewer(index) {
        if (!state.photos.length) return;
        ensureViewer();
        const total = state.photos.length;
        const next = ((index % total) + total) % total;
        state.index = next;
        const photo = state.photos[next];
        if (state.viewerError) state.viewerError.hidden = true;
        if (state.viewerImg) {
            state.viewerImg.hidden = false;
            state.viewerImg.style.transform = '';
            state.viewerImg.style.opacity = '';
            state.viewerImg.alt = photoAlt(next);
            const uri = photoUri(photo, VIEWER_IMAGE.maxWidth, VIEWER_IMAGE.maxHeight);
            if (uri) {
                state.viewerImg.src = uri;
            } else {
                state.viewerImg.removeAttribute('src');
                showViewerError();
            }
        }
        if (state.viewerCount) state.viewerCount.textContent = (next + 1) + ' / ' + total;
        renderAuthorLine(state.viewerCredit, photo);
        const single = total < 2;
        if (state.viewerPrev) state.viewerPrev.disabled = single;
        if (state.viewerNext) state.viewerNext.disabled = single;
        if (state.viewerEl) state.viewerEl.dataset.index = String(next);
    }

    function openViewer(index) {
        if (!state.photos.length) return;
        if (state.viewerOpen) {
            showViewer(index);
            return;
        }
        ensureViewer();
        const el = state.viewerEl;
        const cardItem = state.cards[index] || state.cards[0];
        state.lastFocus = document.activeElement || (cardItem && cardItem.openBtn) || null;
        state.viewerOpen = true;
        el.hidden = false;
        el.classList.add('open');
        el.setAttribute('aria-hidden', 'false');
        showViewer(index);
        if (typeof overlayLock === 'function') {
            state.viewerLocked = true;
            overlayLock();
        } else {
            state.viewerLocked = false;
            document.body.classList.add('overlay-open');
            try { el.focus({ preventScroll: true }); } catch (_) { /* ignore */ }
        }
    }

    function closeViewer() {
        if (!state.viewerOpen) return false;
        state.viewerOpen = false;
        const el = state.viewerEl;
        if (el) {
            el.classList.remove('open');
            el.setAttribute('aria-hidden', 'true');
            el.hidden = true;
        }
        if (state.viewerImg) {
            state.viewerImg.removeAttribute('src');
            state.viewerImg.style.transform = '';
            state.viewerImg.style.opacity = '';
        }
        if (state.viewerError) state.viewerError.hidden = true;
        if (state.viewerLocked && typeof overlayUnlock === 'function') {
            state.viewerLocked = false;
            overlayUnlock();
        } else {
            state.viewerLocked = false;
            document.body.classList.remove('overlay-open');
            if (state.lastFocus && typeof state.lastFocus.focus === 'function') {
                try { state.lastFocus.focus({ preventScroll: true }); } catch (_) { /* ignore */ }
            }
        }
        state.lastFocus = null;
        return true;
    }

    function refreshViewerLanguage() {
        if (!state.viewerEl || !state.photos.length) return;
        const photo = state.photos[state.index];
        if (!photo) return;
        if (state.viewerImg) state.viewerImg.alt = photoAlt(state.index);
        renderAuthorLine(state.viewerCredit, photo);
        if (state.viewerError && !state.viewerError.hidden) {
            state.viewerError.textContent = tr('gallery.photoUnavailable', 'This photo could not be loaded from Google Maps.');
        }
    }

    // ---------------------------------------------------------------------
    // Language + status
    // ---------------------------------------------------------------------
    function refreshLanguage() {
        if (!state.inited) return;
        try {
            if (typeof applyTranslations === 'function') {
                if (state.liveEl) applyTranslations(state.liveEl);
                if (state.viewerEl) applyTranslations(state.viewerEl);
            }
        } catch (_) { /* ignore */ }
        if (state.viewerEl) {
            state.viewerEl.setAttribute('aria-label', tr('gallery.viewerLabel', 'Google Maps photos of Guru Kripa Eant Udyog'));
        }
        if (state.liveEl) {
            const countEl = state.liveEl.querySelector('[data-gg-count]');
            if (countEl && state.photos.length) {
                countEl.textContent = format(
                    tr('gallery.liveLoaded', 'Showing {count} photos from Google Maps'),
                    { count: state.photos.length }
                );
            }
        }
        state.cards.forEach(function (item) {
            if (item.img) item.img.alt = photoAlt(item.index);
            if (item.openBtn) item.openBtn.setAttribute('aria-label', openLabel(item.index));
            renderAuthorLine(item.creditEl, item.photo);
        });
        if (state.viewerOpen) refreshViewerLanguage();
    }

    function fallbackToLocal(reason) {
        state.status = 'fallback';
        state.reason = reason || 'error';
        state.photos = [];
        state.cards = [];
        state.imageErrors = 0;
        if (state.viewerOpen) closeViewer();
        if (state.liveEl) {
            state.liveEl.hidden = true;
            state.liveEl.textContent = '';
        }
        if (state.fallbackEl) state.fallbackEl.hidden = false;
        if (state.rootEl) {
            state.rootEl.dataset.gallerySource = 'local';
            state.rootEl.dataset.galleryReason = state.reason;
        }
    }

    function showLive() {
        renderLive();
        if (state.liveEl) state.liveEl.hidden = false;
        if (state.fallbackEl) state.fallbackEl.hidden = true;
        if (state.rootEl) {
            state.rootEl.dataset.gallerySource = 'google';
            delete state.rootEl.dataset.galleryReason;
        }
        refreshLanguage();
    }

    function load() {
        state.status = 'loading';
        state.reason = '';
        if (state.rootEl) {
            state.rootEl.dataset.gallerySource = 'loading';
            delete state.rootEl.dataset.galleryReason;
        }
        fetchPlacePhotos(state.key).then(function (result) {
            const photos = (result.photos || []).slice(0, MAX_PHOTOS);
            if (!photos.length) throw new Error('no-photos');
            state.photos = photos;
            state.displayName = result.displayName || '';
            state.imageErrors = 0;
            state.cards = [];
            state.index = 0;
            state.status = 'live';
            state.reason = '';
            showLive();
        }).catch(function (err) {
            fallbackToLocal((err && err.message) || 'error');
        });
    }

    // ---------------------------------------------------------------------
    // Init: wait for the gallery section to scroll into view, then load once
    // ---------------------------------------------------------------------
    function init() {
        if (state.inited) return;
        const root = document.querySelector('[data-google-gallery-root]');
        const live = document.querySelector('[data-google-gallery]');
        if (!root || !live) return;
        state.inited = true;
        state.rootEl = root;
        state.liveEl = live;
        state.fallbackEl = root.querySelector('[data-factory-gallery]');
        state.status = 'fallback';
        state.reason = 'no-key';
        if (!root.dataset.gallerySource) root.dataset.gallerySource = 'local';
        const key = readKey();
        if (!key) {
            root.dataset.galleryReason = 'no-key';
            return;
        }
        state.key = key;
        state.status = 'waiting';
        state.reason = '';
        const observeEl = state.fallbackEl || root;
        const start = function () {
            if (state.status !== 'waiting') return;
            load();
        };
        if ('IntersectionObserver' in global) {
            try {
                state.observer = new IntersectionObserver(function (entries) {
                    const visible = entries.some(function (entry) {
                        return entry.isIntersecting || entry.intersectionRatio > 0;
                    });
                    if (!visible) return;
                    if (state.observer) {
                        state.observer.disconnect();
                        state.observer = null;
                    }
                    start();
                }, { root: null, rootMargin: '0px', threshold: 0.01 });
                state.observer.observe(observeEl);
            } catch (_) {
                start();
            }
        } else {
            start();
        }
    }

    global.GBGoogleGallery = {
        PLACE_ID: PLACE_ID,
        PLACE_LINK: PLACE_LINK,
        TERMS_URL: TERMS_URL,
        PRIVACY_URL: PRIVACY_URL,
        init: init,
        refreshLanguage: refreshLanguage,
        openViewer: openViewer,
        closeViewer: closeViewer,
        getState: function () {
            return {
                inited: state.inited,
                status: state.status,
                reason: state.reason,
                photos: state.photos.length,
                index: state.index,
                viewerOpen: state.viewerOpen,
                source: state.rootEl ? state.rootEl.dataset.gallerySource : ''
            };
        }
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init, { once: true });
    } else {
        init();
    }
})(window);
