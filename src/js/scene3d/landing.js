/*
   src/js/scene3d/landing.js - Scroll-driven landing controller (scenes 1-2)

   Scene 1 (Hero): one large 9 x 4.5 x 3 in clay brick. Scroll scrubs the
     brick turn and a gentle camera push-in; the HTML headline and
     "Order on WhatsApp" sit over the canvas.
   Scene 2 (Kiln map): a 3D kiln yard. Scroll flies the camera from area to
     area (clay, moulding, drying, kiln, loading); tapping a numbered pin
     or step zooms to that area and the note card shows its short copy.
   Motion: Lenis smooth scroll is synced with GSAP ScrollTrigger (one
     short pin, scrubbed forward and backward). Lenis is stopped while a
     site popup is open (body.overlay-open). "Skip to products" jumps past
     the pin.
   Fallback: the default DOM/CSS is a static hero photo + illustrated map
     with all five notes. JS only switches on scroll mode when WebGL is
     available, motion is allowed and GSAP loaded. Any failure (no WebGL,
     reduced motion, save-data, renderer or module error) returns the
     section to that static view.
   Performance: one shared renderer (GBSceneCore), pixel ratio max 1.5,
     lazily mounted while in view, paused off-screen / hidden tab, simpler
     scenes on phones.
*/
(function (global) {
    'use strict';

    var doc = document;
    var root = doc.querySelector('[data-gk-landing]');
    if (!root) return;
    var viewport = doc.getElementById('gkLandingViewport');
    var canvasHost = doc.getElementById('gkLandingCanvas');
    var body = doc.body;
    if (!viewport || !canvasHost) return;

    var HERO_END = 0.34;
    var STEPS = 5;
    var NOTE_KEYS = [
        ['landing.area1', 'landing.area1Title', 'landing.area1Text'],
        ['landing.area2', 'landing.area2Title', 'landing.area2Text'],
        ['landing.area3', 'landing.area3Title', 'landing.area3Text'],
        ['landing.area4', 'landing.area4Title', 'landing.area4Text'],
        ['landing.area5', 'landing.area5Title', 'landing.area5Text']
    ];
    var FALLBACK = {
        'landing.area1': 'Clay', 'landing.area2': 'Moulding', 'landing.area3': 'Drying',
        'landing.area4': 'Kiln', 'landing.area5': 'Loading',
        'landing.area1Title': 'Clay preparation', 'landing.area1Text': 'Raw clay is prepared at the kiln before moulding.',
        'landing.area2Title': 'Moulding', 'landing.area2Text': 'Clay is moulded into consistent brick shapes for reliable masonry work.',
        'landing.area3Title': 'Drying', 'landing.area3Text': 'Moulded bricks are dried before kiln firing.',
        'landing.area4Title': 'Kiln firing', 'landing.area4Text': 'Bricks are kiln-fired with controlled handling and double-fired for strength and durability.',
        'landing.area5Title': 'Loading & dispatch', 'landing.area5Text': 'Quantity, rate, road access and unloading are confirmed before dispatch.',
        'landing.pinAria': 'Zoom to {area}',
        'landing.next': 'Next area', 'landing.seeProducts': 'See products'
    };

    var copyEl = root.querySelector('[data-gk-hero-copy]');
    var hintEl = root.querySelector('[data-gk-hero-hint]');
    var pins = Array.prototype.slice.call(root.querySelectorAll('[data-gk-pin]'));
    var stepBtns = Array.prototype.slice.call(root.querySelectorAll('[data-gk-step-btn]'));
    var nextBtn = root.querySelector('[data-gk-note-next]');
    var nextLabel = root.querySelector('[data-gk-note-next-label]');
    var noteEl = root.querySelector('[data-gk-note]');
    var noteNum = root.querySelector('[data-gk-note-num]');
    var noteBadge = root.querySelector('[data-gk-note-badge]');
    var noteTitle = root.querySelector('[data-gk-note-title]');
    var noteText = root.querySelector('[data-gk-note-text]');
    var pinBlockers = [];
    var headEl = root.querySelector('.gk-map__head');
    var bottomEl = root.querySelector('.gk-map__bottom');
    var skipEl = root.querySelector('.gk-landing__skip');
    if (headEl) pinBlockers.push(headEl);
    if (bottomEl) pinBlockers.push(bottomEl);
    if (skipEl) pinBlockers.push(skipEl);

    var state = {
        enabled: false,
        failed: false,
        inView: true,
        mounting: false,
        activeArea: -1,
        progress: 0,
        copyFade: -1,
        hintOpacity: -1,
        isMap: false,
        overlayOpen: false,
        frozenP: null,
        frozenY: null,
        lastY: 0,
        initialHashDone: false,
        time: 0,
        lastNow: 0,
        pinElsVisible: false,
        threeState: 'off'
    };
    var tl = null;
    var lenis = null;
    var tickerFn = null;
    var session = null;
    var heroScene = null;
    var yardScene = null;
    var io = null;
    var bodyObserver = null;
    var langObserver = null;
    var reduceMq = null;
    var pendingEnsure = 0;
    var projV = null;

    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
    function easeInOutCubic(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
    function isMobile() { return (global.innerWidth || 1200) <= 900; }
    function tr(key, fallback) {
        try {
            if (typeof global.t === 'function') {
                var v = global.t(key);
                if (v && v !== key) return v;
            }
        } catch (_e) { /* ignore */ }
        return fallback != null ? fallback : (FALLBACK[key] || '');
    }

    // ── DOM state (progress -> copy fade, active area, note, pins) ──────
    function setActiveArea(i, force) {
        i = clamp(i, 0, STEPS - 1);
        var changed = i !== state.activeArea;
        state.activeArea = i;
        root.setAttribute('data-gk-step', String(i));
        var k;
        for (k = 0; k < pins.length; k++) {
            var on = k === i;
            pins[k].classList.toggle('is-active', on);
            pins[k].setAttribute('aria-label', tr('landing.pinAria', 'Zoom to {area}').replace('{area}', tr(NOTE_KEYS[k][0])));
        }
        for (k = 0; k < stepBtns.length; k++) {
            var onS = k === i;
            stepBtns[k].classList.toggle('is-active', onS);
            if (onS) stepBtns[k].setAttribute('aria-current', 'step');
            else stepBtns[k].removeAttribute('aria-current');
        }
        var keys = NOTE_KEYS[i];
        if (noteNum) noteNum.textContent = '0' + (i + 1);
        if (noteBadge) noteBadge.textContent = tr(keys[0]);
        if (noteTitle) noteTitle.textContent = tr(keys[1]);
        if (noteText) noteText.textContent = tr(keys[2]);
        if (nextLabel) {
            var nk = i < STEPS - 1 ? 'landing.next' : 'landing.seeProducts';
            nextLabel.setAttribute('data-i18n', nk);
            nextLabel.textContent = tr(nk, i < STEPS - 1 ? 'Next area' : 'See products');
        }
        if (changed && noteEl && noteEl.animate && state.enabled) {
            try {
                noteEl.animate(
                    [{ opacity: 0.25, transform: 'translateY(8px)' }, { opacity: 1, transform: 'translateY(0)' }],
                    { duration: 260, easing: 'cubic-bezier(.22,.8,.3,1)' }
                );
            } catch (_e) { /* ignore */ }
        }
    }

    function currentProgress() {
        // While a popup is open the site locks body scroll (window scrollY
        // becomes 0), so keep rendering the scene the visitor was looking at
        // until afterOverlayClose() restores the scroll position.
        if (state.frozenP != null) return clamp(state.frozenP, 0, 1);
        return tl ? clamp(tl.progress(), 0, 1) : 0;
    }

    function syncProgress(force) {
        if (!tl) return;
        var p = currentProgress();
        if (!force && Math.abs(p - state.progress) < 0.0003) return;
        state.progress = p;
        var isMap = p >= HERO_END - 0.0005;
        if (isMap !== state.isMap || force) {
            state.isMap = isMap;
            root.classList.toggle('is-map', isMap);
        }
        var fade = clamp((p - 0.19) / (HERO_END - 0.23), 0, 1);
        if (force || Math.abs(fade - state.copyFade) > 0.004) {
            state.copyFade = fade;
            if (copyEl) {
                copyEl.style.opacity = String(1 - fade);
                copyEl.style.transform = 'translate3d(0,' + (-22 * fade).toFixed(2) + 'px,0)';
                copyEl.style.visibility = fade >= 0.995 ? 'hidden' : '';
            }
        }
        var hintOp = clamp(1 - (p - 0.045) / 0.085, 0, 1);
        if (force || Math.abs(hintOp - state.hintOpacity) > 0.004) {
            state.hintOpacity = hintOp;
            if (hintEl) hintEl.style.opacity = String(hintOp);
        }
        if (isMap) {
            var mp = clamp((p - HERO_END) / (1 - HERO_END), 0, 1);
            var idx = Math.min(STEPS - 1, Math.floor(mp * STEPS + 0.0001));
            setActiveArea(idx, false);
        }
    }

    // ── Smooth scroll + ScrollTrigger pin ───────────────────────────────
    function scrollDistance() {
        var vh = Math.max(360, viewport.clientHeight || global.innerHeight || 700);
        var w = global.innerWidth || 1200;
        // Shorter scenes on phones and small tablets
        var screens = w <= 900 ? 3.0 : (w <= 1280 ? 3.5 : 4.0);
        return Math.round(vh * screens);
    }

    function isOverlayOpen() {
        return body.classList.contains('overlay-open') || body.classList.contains('drawer-open') || body.classList.contains('cart-open');
    }

    function setupLenis() {
        if (!global.Lenis || lenis) return;
        try {
            lenis = new global.Lenis({
                autoRaf: false,
                duration: 1.05,
                smoothWheel: true,
                wheelMultiplier: 1,
                touchMultiplier: 1.5,
                syncTouch: false
            });
            lenis.on('scroll', function () {
                if (global.ScrollTrigger) global.ScrollTrigger.update();
            });
            tickerFn = function (time) {
                if (lenis) lenis.raf(time * 1000);
            };
            global.gsap.ticker.add(tickerFn);
            global.gsap.ticker.lagSmoothing(0);
            if (isOverlayOpen()) lenis.stop();
        } catch (_e) {
            lenis = null;
        }
    }

    function setupScroll() {
        if (tl || !global.gsap || !global.ScrollTrigger) return false;
        var gsap = global.gsap;
        var ST = global.ScrollTrigger;
        try { gsap.registerPlugin(ST); } catch (_e) { /* ignore */ }
        try { ST.config({ ignoreMobileResize: true }); } catch (_e2) { /* ignore */ }
        setupLenis();
        tl = gsap.timeline({
            defaults: { ease: 'none' },
            scrollTrigger: {
                trigger: viewport,
                start: 'top top',
                end: function () { return '+=' + scrollDistance(); },
                pin: true,
                pinSpacing: true,
                anticipatePin: 1,
                scrub: isMobile() ? 0.35 : 0.55,
                invalidateOnRefresh: true,
                onUpdate: function () { syncProgress(true); },
                onRefresh: function () { syncProgress(true); },
                onEnter: scheduleEnsure,
                onEnterBack: scheduleEnsure
            }
        });
        tl.to({}, { duration: 1 }, 0);
        tl.eventCallback('onUpdate', function () { syncProgress(true); });
        syncProgress(true);
        return true;
    }

    function scrollToY(y) {
        y = Math.max(0, Math.round(y));
        if (lenis) {
            try {
                lenis.scrollTo(y, { duration: 0.95, easing: easeInOutCubic });
                return;
            } catch (_e) { /* fall through */ }
        }
        if (global.scrollTo) {
            try { global.scrollTo({ top: y, behavior: 'smooth' }); } catch (_e2) { global.scrollTo(0, y); }
        }
    }

    function goToArea(i) {
        if (!state.enabled || !tl || !tl.scrollTrigger) return;
        var st = tl.scrollTrigger;
        var p = HERO_END + ((i + 0.45) / STEPS) * (1 - HERO_END);
        scrollToY(st.start + p * (st.end - st.start));
    }

    function scrollToProducts() {
        var target = doc.getElementById('products');
        if (!target) return;
        var y = target.getBoundingClientRect().top + (global.scrollY || global.pageYOffset || 0);
        scrollToY(y - 8);
    }

    // ── 3D session (one shared renderer, remounted when it is our turn) ──
    function maxAnisoOf(sess) {
        try {
            return (sess.renderer.capabilities && sess.renderer.capabilities.getMaxAnisotropy)
                ? sess.renderer.capabilities.getMaxAnisotropy() : 1;
        } catch (_e) { return 1; }
    }

    function releaseSession() {
        if (session && global.GBSceneCore && global.GBSceneCore.getActive() === session) {
            try { global.GBSceneCore.disposeActive(); } catch (_e) { /* ignore */ }
        }
    }

    function handleDispose() {
        if (session && session.io) {
            try { session.io.disconnect(); } catch (_e) { /* ignore */ }
        }
        session = null;
        if (heroScene) { try { heroScene.dispose(); } catch (_e2) { /* ignore */ } heroScene = null; }
        if (yardScene) { try { yardScene.dispose(); } catch (_e3) { /* ignore */ } yardScene = null; }
        state.pinElsVisible = false;
        for (var i = 0; i < pins.length; i++) pins[i].classList.remove('is-visible', 'is-offscreen');
        if (state.threeState !== 'off') {
            state.threeState = 'off';
            root.setAttribute('data-gk-3d', 'off');
        }
        scheduleEnsure();
    }

    function fail() {
        if (state.failed) return;
        state.failed = true;
        disableScroll();
    }

    function ensure() {
        if (!state.enabled || state.failed || state.mounting) return;
        if (!state.inView || doc.hidden || isOverlayOpen()) return;
        var core = global.GBSceneCore;
        if (!core) return;
        var active = core.getActive();
        if (session && active === session && session.renderer) return;
        // Another scene owns the single renderer: never steal it from an open popup
        if (active && active.renderer && active.container !== canvasHost) return;
        state.mounting = true;
        if (state.threeState !== 'loading') {
            state.threeState = 'loading';
            root.setAttribute('data-gk-3d', 'loading');
        }
        core.loadThree().then(function (THREE) {
            state.mounting = false;
            if (!state.enabled || state.failed || !state.inView || doc.hidden || isOverlayOpen()) {
                if (state.threeState === 'loading' && !session) {
                    state.threeState = 'off';
                    root.setAttribute('data-gk-3d', 'off');
                }
                return;
            }
            var act = core.getActive();
            if (act && act.renderer && act.container !== canvasHost) return;
            mountScenes(THREE);
        }).catch(function () {
            state.mounting = false;
            fail();
        });
    }

    function scheduleEnsure() {
        if (pendingEnsure) return;
        pendingEnsure = global.requestAnimationFrame(function () {
            pendingEnsure = 0;
            ensure();
        });
    }

    function mountScenes(THREE) {
        var core = global.GBSceneCore;
        if (session && core.getActive() === session && session.renderer) return;
        var w = viewport.clientWidth || global.innerWidth || 1000;
        var h = viewport.clientHeight || global.innerHeight || 700;
        var mobile = isMobile();
        var useShadows = !mobile && w > 760;
        var sess = core.acquireRenderer(THREE, canvasHost, h, {
            host: root,
            antialias: !mobile,
            toneMapping: true,
            exposure: 1.05,
            shadows: useShadows
        });
        if (!sess) { fail(); return; }
        session = sess;
        try {
            heroScene = global.GBLandingHero.create(THREE, {
                shadows: useShadows,
                grade: 'shiv',
                maxAniso: maxAnisoOf(sess)
            });
            yardScene = global.GBLandingYard.create(THREE, {
                shadows: useShadows,
                heroEnd: HERO_END,
                steps: STEPS,
                shadowMap: w > 1180 ? 1024 : 512
            });
        } catch (_e) {
            fail();
            return;
        }
        if (!projV) projV = new THREE.Vector3();
        heroScene.resize(sess.w, sess.h, mobile);
        yardScene.resize(sess.w, sess.h, mobile);
        state.time = 0;
        state.lastNow = 0;

        sess.onResize = function (nw, nh) {
            var mob = isMobile();
            if (heroScene) heroScene.resize(nw, nh, mob);
            if (yardScene) yardScene.resize(nw, nh, mob);
        };
        sess.onDispose = handleDispose;
        core.observeSession(sess, tick, { threshold: 0.01 });
        tick();
    }

    function updatePins(yard, w, h, time) {
        if (!yard || !pins.length || !projV) return;
        if (!state.pinElsVisible) {
            state.pinElsVisible = true;
            for (var k = 0; k < pins.length; k++) pins[k].classList.add('is-visible');
        }
        var cam = yard.camera;
        var mobile = isMobile();
        var shortLand = mobile && h <= 560;
        // Horizontal phones keep the right half free for the note card
        var minY = mobile ? (shortLand ? Math.max(60, h * 0.2) : 150) : 40;
        var maxY = mobile ? (shortLand ? h - Math.max(72, h * 0.26) : h - 250) : h - 60;
        var minX = 22;
        var maxX = mobile && shortLand ? w * 0.52 : w - 22;
        var blockPad = mobile ? 6 : 8;
        // Keep pins clear of the heading card, bottom note/steps and skip button
        var vpRect = viewport.getBoundingClientRect();
        var blocked = [];
        for (var b = 0; b < pinBlockers.length; b++) {
            var el = pinBlockers[b];
            if (!el) continue;
            var br = el.getBoundingClientRect();
            if (!br.width || !br.height) continue;
            blocked.push([br.left - vpRect.left - blockPad, br.top - vpRect.top - blockPad, br.right - vpRect.left + blockPad, br.bottom - vpRect.top + blockPad]);
        }
        for (var i = 0; i < pins.length; i++) {
            var a = yard.anchors[i];
            projV.set(a.x, a.y + Math.sin(time * 1.4 + i * 1.7) * 0.035, a.z);
            projV.project(cam);
            var sx = (projV.x * 0.5 + 0.5) * w;
            var sy = (-projV.y * 0.5 + 0.5) * h;
            var vis = projV.z > -1 && projV.z < 1 && sx > minX && sx < maxX && sy > minY && sy < maxY;
            if (vis) {
                var lx = sx - 24, rx = sx + 24, ty = sy - 24, by = sy + (mobile ? 38 : 60);
                for (var q = 0; q < blocked.length; q++) {
                    var r = blocked[q];
                    if (lx < r[2] && rx > r[0] && ty < r[3] && by > r[1]) { vis = false; break; }
                }
            }
            var pin = pins[i];
            if (vis) {
                pin.style.transform = 'translate3d(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px,0) translate(-50%,-50%)';
            }
            if (pin._vis !== vis) {
                pin._vis = vis;
                pin.classList.toggle('is-offscreen', !vis);
                pin.tabIndex = vis ? 0 : -1;
                pin.setAttribute('aria-hidden', vis ? 'false' : 'true');
            }
        }
    }

    function hidePins() {
        if (!state.pinElsVisible) return;
        state.pinElsVisible = false;
        for (var i = 0; i < pins.length; i++) pins[i].classList.remove('is-visible', 'is-offscreen');
    }

    function tick(now) {
        if (!session || !session.renderer || !session.visible) {
            if (session) session.rafId = 0;
            return;
        }
        if (typeof now !== 'number') {
            now = (global.performance && global.performance.now) ? global.performance.now() : Date.now();
        }
        var dt = state.lastNow ? clamp((now - state.lastNow) / 1000, 0.001, 0.05) : 0.016;
        state.lastNow = now;
        state.time += dt;

        var p = currentProgress();
        if (p < HERO_END) {
            hidePins();
            if (heroScene) heroScene.update(clamp(p / HERO_END, 0, 1), state.time, session.renderer);
        } else if (yardScene) {
            yardScene.update(p, state.time);
            session.renderer.render(yardScene.scene, yardScene.camera);
            updatePins(yardScene, session.w, session.h, state.time);
        }
        if (state.threeState !== 'ready') {
            state.threeState = 'ready';
            root.setAttribute('data-gk-3d', 'ready');
        }
        session.rafId = global.requestAnimationFrame(tick);
    }

    // ── Enable / disable scroll mode ────────────────────────────────────
    function disableScroll() {
        if (!state.enabled) return;
        state.enabled = false;
        state.isMap = false;
        state.copyFade = -1;
        state.hintOpacity = -1;
        state.activeArea = -1;
        state.frozenP = null;
        state.frozenY = null;
        state.threeState = 'off';
        state.pinElsVisible = false;
        if (pendingEnsure) {
            global.cancelAnimationFrame(pendingEnsure);
            pendingEnsure = 0;
        }
        root.classList.remove('is-map');
        root.style.removeProperty('--gk-pull');
        root.setAttribute('data-gk-mode', 'static');
        root.setAttribute('data-gk-3d', 'off');
        root.removeAttribute('data-gk-step');
        if (copyEl) { copyEl.style.opacity = ''; copyEl.style.transform = ''; copyEl.style.visibility = ''; }
        if (hintEl) hintEl.style.opacity = '';
        for (var i = 0; i < pins.length; i++) {
            pins[i].classList.remove('is-visible', 'is-offscreen', 'is-active');
            pins[i].style.transform = '';
            pins[i].tabIndex = 0;
            pins[i].removeAttribute('aria-hidden');
            pins[i]._vis = undefined;
        }
        for (var s = 0; s < stepBtns.length; s++) {
            stepBtns[s].classList.toggle('is-active', s === 0);
            if (s === 0) stepBtns[s].setAttribute('aria-current', 'step');
            else stepBtns[s].removeAttribute('aria-current');
        }
        if (tl) {
            var oldTl = tl;
            tl = null;
            try {
                if (oldTl.scrollTrigger) oldTl.scrollTrigger.kill(true);
                oldTl.kill();
            } catch (_e) { /* ignore */ }
        }
        if (tickerFn && global.gsap) {
            try { global.gsap.ticker.remove(tickerFn); } catch (_e2) { /* ignore */ }
            tickerFn = null;
        }
        if (lenis) {
            try { lenis.destroy(); } catch (_e3) { /* ignore */ }
            lenis = null;
        }
        releaseSession();
        handleDispose();
        if (global.ScrollTrigger) {
            try { global.ScrollTrigger.refresh(); } catch (_e4) { /* ignore */ }
        }
        // Do not leave the visitor stranded mid-way through a pin that no longer exists
        var top = root.getBoundingClientRect().top + (global.scrollY || global.pageYOffset || 0);
        if ((global.scrollY || global.pageYOffset || 0) > Math.max(0, top)) {
            try { global.scrollTo(0, Math.max(0, top)); } catch (_e5) { /* ignore */ }
        }
    }

    function enableScroll() {
        if (state.enabled || state.failed) return;
        if (!global.GBSceneCore || !global.GBSceneCore.canUse3D()) return;
        if (!global.gsap || !global.ScrollTrigger) return;
        state.enabled = true;
        state.threeState = 'off';
        // In scroll mode the stage becomes the first thing on the page (the
        // pinned viewport), so measure how far down the landing starts and
        // pull it up by that amount. This keeps the hero fully framed at
        // scroll 0 instead of being cut off by the nav bar above it.
        try {
            var topOffset = Math.max(0, Math.round(root.getBoundingClientRect().top + (global.scrollY || global.pageYOffset || 0)));
            root.style.setProperty('--gk-pull', topOffset + 'px');
        } catch (_pullErr) { /* ignore */ }
        root.setAttribute('data-gk-mode', 'scroll');
        root.setAttribute('data-gk-3d', 'off');
        setActiveArea(0, true);
        if (!setupScroll()) {
            state.enabled = false;
            root.setAttribute('data-gk-mode', 'static');
            return;
        }
        state.overlayOpen = isOverlayOpen();
        // Re-measure after the layout switches to the pinned stage
        global.requestAnimationFrame(function () {
            if (!state.enabled) return;
            try { global.ScrollTrigger.refresh(); } catch (_e) { /* ignore */ }
            applyInitialHash();
            syncProgress(true);
            scheduleEnsure();
        });
    }

    // Deep links (index.html#products, #contact, …) are jumped to by the
    // browser before scroll mode expands the pinned landing, which leaves
    // the page short of the section. Re-apply the jump once the layout is in
    // its final scroll-mode shape.
    function applyInitialHash() {
        if (state.initialHashDone) return;
        state.initialHashDone = true;
        var h = global.location && global.location.hash;
        if (!h || h.length < 2) return;
        var id = h.slice(1);
        try { id = decodeURIComponent(id); } catch (_e) { /* keep raw */ }
        var el = doc.getElementById(id);
        if (!el) return;
        var y = 0;
        if (el !== root) {
            var rect = el.getBoundingClientRect();
            var sm = 0;
            try { sm = parseFloat(global.getComputedStyle(el).scrollMarginTop) || 0; } catch (_e2) { sm = 0; }
            y = Math.max(0, Math.round(rect.top + (global.scrollY || global.pageYOffset || 0) - sm));
        }
        if (lenis) {
            try { lenis.scrollTo(y, { immediate: true, force: true }); } catch (_e3) { /* ignore */ }
        }
        try { global.scrollTo(0, y); } catch (_e4) { /* ignore */ }
        if (global.ScrollTrigger) { try { global.ScrollTrigger.update(); } catch (_e5) { /* ignore */ } }
        syncProgress(true);
    }

    // ── Wiring ──────────────────────────────────────────────────────────
    function setupObservers() {
        if (bodyObserver || !('MutationObserver' in global)) return;
        bodyObserver = new global.MutationObserver(function () {
            var open = isOverlayOpen();
            if (open !== state.overlayOpen) {
                state.overlayOpen = open;
                if (open) {
                    // Snapshot the scene position before body scroll is locked
                    if (state.frozenP == null) state.frozenP = state.progress;
                    // ui.js pins the body with top:-scrollY while a popup is open
                    // (and drops html.lenis-smooth, so native smooth scrolling
                    // would otherwise race the restore on close).
                    var bodyTop = parseInt(body.style.top, 10);
                    state.frozenY = (!isNaN(bodyTop) && bodyTop < 0) ? -bodyTop : state.lastY;
                }
                if (lenis) {
                    try { if (open) lenis.stop(); else lenis.start(); } catch (_e) { /* ignore */ }
                }
                if (!open) afterOverlayClose();
            } else if (!open) {
                state.lastY = global.scrollY || 0;
                scheduleEnsure();
            }
        });
        bodyObserver.observe(body, { attributes: true, attributeFilter: ['class'] });
        global.addEventListener('scroll', function () {
            if (!isOverlayOpen()) state.lastY = global.scrollY || global.pageYOffset || 0;
        }, { passive: true });
    }

    function afterOverlayClose() {
        if (!state.enabled) { state.frozenP = null; state.frozenY = null; return; }
        global.requestAnimationFrame(function () {
            try {
                if (!state.enabled) { state.frozenP = null; state.frozenY = null; return; }
                var y = state.frozenY != null ? state.frozenY : (global.scrollY || global.pageYOffset || 0);
                state.frozenY = null;
                state.lastY = y;
                if (lenis) {
                    lenis.start();
                    lenis.resize();
                    lenis.scrollTo(y, { immediate: true, force: true });
                }
                if (global.ScrollTrigger) global.ScrollTrigger.update();
                state.frozenP = null;
                syncProgress(true);
                scheduleEnsure();
            } catch (_e) {
                state.frozenP = null;
                state.frozenY = null;
            }
        });
    }

    function setupIO() {
        if (!('IntersectionObserver' in global)) { state.inView = true; return; }
        io = new global.IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                state.inView = !!entry.isIntersecting;
                if (state.inView) scheduleEnsure();
                else releaseSession();
            });
        }, { rootMargin: '120px 0px', threshold: 0.01 });
        io.observe(root);
    }

    function wrapDispose() {
        var api = global.Gurukripa3D;
        if (!api || api.__gkLandingWrapped) return;
        var orig = api.dispose;
        api.dispose = function () {
            var r;
            try { r = orig.apply(this, arguments); } catch (_e) { /* ignore */ }
            scheduleEnsure();
            return r;
        };
        api.__gkLandingWrapped = true;
    }

    function bindUi() {
        pins.forEach(function (pin, k) {
            pin.addEventListener('click', function () { goToArea(k); });
        });
        stepBtns.forEach(function (btn, k) {
            btn.addEventListener('click', function () { goToArea(k); });
        });
        if (nextBtn) {
            nextBtn.addEventListener('click', function () {
                if (state.activeArea >= STEPS - 1) scrollToProducts();
                else goToArea(Math.max(0, state.activeArea) + 1);
            });
        }
        root.addEventListener('click', function (e) {
            if (!state.enabled) return;
            var a = (e.target && e.target.closest) ? e.target.closest('a[href="#products"]') : null;
            if (!a || !root.contains(a)) return;
            e.preventDefault();
            scrollToProducts();
        });
        if ('MutationObserver' in global) {
            // Language switch: refresh the JS-driven note copy in place
            langObserver = new global.MutationObserver(function () {
                if (state.enabled) setActiveArea(Math.max(0, state.activeArea), true);
            });
            langObserver.observe(doc.documentElement, { attributes: true, attributeFilter: ['lang'] });
        }
        doc.addEventListener('visibilitychange', function () {
            if (!doc.hidden) {
                scheduleEnsure();
                if (lenis) { try { lenis.resize(); } catch (_e) { /* ignore */ } }
            }
        });
        global.addEventListener('pageshow', scheduleEnsure);
    }

    function init() {
        state.overlayOpen = isOverlayOpen();
        reduceMq = global.matchMedia ? global.matchMedia('(prefers-reduced-motion: reduce)') : null;
        wrapDispose();
        bindUi();
        setupObservers();
        setupIO();
        // If motion is now allowed again after a previous reduce setting, try scroll mode
        bindUiReduceHook();
        if (reduceMq && reduceMq.matches) {
            state.failed = true;
            root.setAttribute('data-gk-mode', 'static');
            return;
        }
        if (!global.GBSceneCore || !global.GBSceneCore.canUse3D() || !global.gsap || !global.ScrollTrigger) {
            root.setAttribute('data-gk-mode', 'static');
            return;
        }
        enableScroll();
    }

    function bindUiReduceHook() {
        if (!reduceMq) return;
        var onReduce = function () {
            if (reduceMq.matches) {
                state.failed = true;
                disableScroll();
            } else if (!state.enabled && !state.failed) {
                enableScroll();
            } else if (!state.enabled && state.failed && !reduceMq.matches) {
                state.failed = false;
                enableScroll();
            }
        };
        if (reduceMq.addEventListener) reduceMq.addEventListener('change', onReduce);
        else if (reduceMq.addListener) reduceMq.addListener(onReduce);
    }

    // Small public hook (used by QA scripts and the step buttons' shared maths)
    global.GBLanding = {
        goToArea: goToArea,
        goToProgress: function (p) {
            if (!state.enabled || !tl || !tl.scrollTrigger) return;
            var st = tl.scrollTrigger;
            scrollToY(st.start + clamp(p, 0, 1) * (st.end - st.start));
        },
        getState: function () {
            return {
                enabled: state.enabled, failed: state.failed, inView: state.inView,
                activeArea: state.activeArea, progress: state.progress,
                three: root.getAttribute('data-gk-3d'),
                session: !!session, hasLenis: !!lenis,
                w: session ? session.w : 0, h: session ? session.h : 0
            };
        }
    };

    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
    else init();
})(window);
