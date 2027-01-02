/*
   src/js/scene3d/core.js - Shared Three.js WebGL Engine (Offline)

   - Loads the pinned local Three.js r170 module lazily, only when a scene
     actually becomes visible.
   - Keeps ONE active WebGL renderer at a time to protect low-cost phones.
   - Pauses rendering when the scene is off-screen or the tab is hidden.
   - Caps devicePixelRatio at 1.5 (requirement) and re-fits on resize.
   - Never blocks vertical page scrolling: canvases use touch-action: pan-y.
   - The hero brick is generated here: beveled 9 x 4.5 x 3 in clay body,
     frog + stamp, baked clay surface / bump maps, one geometry per grade.
*/
(function (global) {
    'use strict';

    var heroScript = document.currentScript;
    var scriptBase = (heroScript && heroScript.src) ? heroScript.src : global.location.href;
    var LOCAL_THREE = new URL('../../assets/vendors/three/three.module.min.js', scriptBase).href;
    var MAX_PIXEL_RATIO = 1.5;
    var threePromise = null;
    var activeSession = null;

    function canUse3D() {
        try {
            if (global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
            var conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
            if (conn && conn.saveData) return false;
            if (!global.WebGLRenderingContext) return false;
            var c = document.createElement('canvas');
            var gl = c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl');
            if (!gl) return false;
            var ext = gl.getExtension('WEBGL_lose_context');
            if (ext) ext.loseContext();
            return true;
        } catch (_e) {
            return false;
        }
    }

    function loadThree() {
        if (global.__GB_THREE__) return Promise.resolve(global.__GB_THREE__);
        if (threePromise) return threePromise;
        threePromise = import(LOCAL_THREE).then(function (mod) {
            global.__GB_THREE__ = mod;
            return mod;
        });
        return threePromise;
    }

    function stopLoop(session) {
        if (session && session.rafId) {
            global.cancelAnimationFrame(session.rafId);
            session.rafId = 0;
        }
    }

    function syncSession(session) {
        if (!session) return;
        session.visible = !!(session.inView && session.pageVisible && session.renderer);
        if (!session.visible) {
            stopLoop(session);
            return;
        }
        if (session.tick && !session.rafId) session.tick();
    }

    function disposeSession(session) {
        if (!session) return;
        stopLoop(session);
        if (session.io) {
            session.io.disconnect();
            session.io = null;
        }
        if (session.ro) {
            session.ro.disconnect();
            session.ro = null;
        }
        if (session._onWinResize) {
            global.removeEventListener('resize', session._onWinResize);
            session._onWinResize = null;
        }
        if (session.onDispose) {
            try { session.onDispose(); } catch (_e) { /* ignore */ }
            session.onDispose = null;
        }
        if (session.container) session.container.classList.remove('is-3d-ready');
        if (session.host && session.host.dataset) session.host.dataset.gkMounted = '0';
        if (session.renderer) {
            var dom = session.renderer.domElement;
            try {
                session.renderer.dispose();
                var gl = session.renderer.getContext && session.renderer.getContext();
                if (gl) {
                    var ext = gl.getExtension('WEBGL_lose_context');
                    if (ext) ext.loseContext();
                }
            } catch (_e2) { /* ignore */ }
            if (dom && dom.parentNode) dom.parentNode.removeChild(dom);
            session.renderer = null;
        }
        session.tick = null;
        if (activeSession === session) activeSession = null;
    }

    function resizeSession(session) {
        if (!session || !session.renderer || !session.container) return;
        var w = Math.max(120, session.container.clientWidth || session.w || 300);
        var h = Math.max(100, session.container.clientHeight || session.h || 220);
        var dpr = Math.min(global.devicePixelRatio || 1, session.maxDpr || MAX_PIXEL_RATIO);
        if (w === session.w && h === session.h && dpr === session.dpr) return;
        session.w = w;
        session.h = h;
        session.dpr = dpr;
        session.renderer.setPixelRatio(dpr);
        session.renderer.setSize(w, h, false);
        if (session.onResize) {
            try { session.onResize(w, h); } catch (_e) { /* ignore */ }
        }
        if (session.visible && !session.rafId && session.tick) session.tick();
    }

    function acquireRenderer(THREE, container, heightPx, options) {
        options = options || {};
        if (activeSession && activeSession.container !== container) {
            disposeSession(activeSession);
        }
        if (activeSession && activeSession.container === container && activeSession.renderer) {
            return activeSession;
        }
        var w = Math.max(120, container.clientWidth || 320);
        var h = Math.max(100, heightPx || container.clientHeight || 220);
        var maxDpr = Math.min(MAX_PIXEL_RATIO, Number(options.maxPixelRatio) || MAX_PIXEL_RATIO);
        var renderer;
        try {
            renderer = new THREE.WebGLRenderer({
                antialias: options.antialias !== false,
                alpha: true,
                powerPreference: 'low-power'
            });
        } catch (_e) {
            container.classList.add('is-fallback');
            return null;
        }
        var dpr = Math.min(global.devicePixelRatio || 1, maxDpr);
        renderer.setPixelRatio(dpr);
        renderer.setSize(w, h, false);
        if (options.toneMapping && THREE.ACESFilmicToneMapping !== undefined) {
            renderer.toneMapping = THREE.ACESFilmicToneMapping;
            renderer.toneMappingExposure = Number(options.exposure) || 1;
        }
        if (options.shadows && renderer.shadowMap) {
            renderer.shadowMap.enabled = true;
            renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        }
        var dom = renderer.domElement;
        dom.className = 'gk-3d-canvas';
        dom.style.touchAction = 'pan-y';
        dom.setAttribute('aria-hidden', 'true');
        container.appendChild(dom);
        container.classList.add('is-3d-ready');

        var session = {
            container: container,
            host: options.host || container,
            renderer: renderer,
            w: w,
            h: h,
            dpr: dpr,
            maxDpr: maxDpr,
            visible: true,
            inView: true,
            pageVisible: !document.hidden,
            rafId: 0,
            io: null,
            ro: null,
            tick: null,
            onResize: options.onResize || null,
            onDispose: options.onDispose || null,
            _onWinResize: null
        };
        activeSession = session;

        if ('ResizeObserver' in global) {
            session.ro = new ResizeObserver(function () { resizeSession(session); });
            session.ro.observe(container);
        } else {
            session._onWinResize = function () { resizeSession(session); };
            global.addEventListener('resize', session._onWinResize, { passive: true });
        }
        return session;
    }

    function addLighting(THREE, scene) {
        scene.add(new THREE.AmbientLight(0xfff5ea, 0.78));
        var dir = new THREE.DirectionalLight(0xffffff, 1.15);
        dir.position.set(4, 6, 5);
        scene.add(dir);
        var rim = new THREE.DirectionalLight(0xf0a52b, 0.35);
        rim.position.set(-4, -2, -3);
        scene.add(rim);
    }

    function makeClayTexture(THREE, tintHex, stampText) {
        var canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 128;
        var ctx = canvas.getContext('2d');
        ctx.fillStyle = tintHex || '#A8402A';
        ctx.fillRect(0, 0, 256, 128);

        for (var i = 0; i < 650; i++) {
            var x = (i * 73) % 256;
            var y = (i * 41) % 128;
            ctx.fillStyle = i % 2 === 0 ? 'rgba(42,23,18,0.12)' : 'rgba(240,165,43,0.08)';
            ctx.fillRect(x, y, 2, 2);
        }

        if (stampText) {
            ctx.fillStyle = 'rgba(42, 23, 18, 0.36)';
            ctx.fillRect(36, 28, 184, 72);
            ctx.strokeStyle = 'rgba(235, 232, 226, 0.25)';
            ctx.lineWidth = 2;
            ctx.strokeRect(36, 28, 184, 72);
            ctx.fillStyle = '#EBE8E2';
            ctx.font = 'bold 30px Mukta, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(stampText, 128, 64);
        }
        var tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
    }

    // One shared brick model: 9 x 4.5 x 3 in -> 2.25 x 0.75 x 1.125.
    function createBrickMesh(THREE, tintHex, stampText) {
        var geo = new THREE.BoxGeometry(2.25, 0.75, 1.125);
        var sideMat = new THREE.MeshStandardMaterial({ map: makeClayTexture(THREE, tintHex, ''), roughness: 0.86 });
        var topMat = new THREE.MeshStandardMaterial({ map: makeClayTexture(THREE, tintHex, stampText || 'SHIV'), roughness: 0.82 });
        return new THREE.Mesh(geo, [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]);
    }

    /* ------------------------------------------------------------------
       Hero brick: beveled 9 x 4.5 x 3 in clay body with a recessed frog
       and grade stamp. All grades share one geometry; only the clay tone,
       surface variation and stamp differ.
       ------------------------------------------------------------------ */
    var HERO_GRADE_SPECS = {
        shiv: { key: 'shiv', stamp: 'SHIV', clay: [168, 62, 40], hi: [226, 126, 86], lo: [92, 27, 19], seed: 17, roughness: 0.82 },
        awwal: { key: 'awwal', stamp: 'AWWAL', clay: [186, 76, 44], hi: [242, 150, 100], lo: [112, 36, 22], seed: 31, roughness: 0.88 },
        laal: { key: 'laal', stamp: 'LAAL PETI', clay: [152, 52, 40], hi: [214, 112, 84], lo: [80, 22, 22], seed: 53, roughness: 0.92 }
    };

    function makeRng(seed) {
        var s = (seed >>> 0) || 1;
        return function () {
            s = (s * 1664525 + 1013904223) >>> 0;
            return s / 4294967296;
        };
    }

    function rgba(c, a) {
        return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
    }

    function rgb(c) {
        return 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')';
    }

    function roundedRectPath(ctx, x, y, w, h, r) {
        var rr = Math.max(0, Math.min(r, w / 2, h / 2));
        ctx.beginPath();
        ctx.moveTo(x + rr, y);
        ctx.lineTo(x + w - rr, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
        ctx.lineTo(x + w, y + h - rr);
        ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
        ctx.lineTo(x + rr, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
        ctx.lineTo(x, y + rr);
        ctx.quadraticCurveTo(x, y, x + rr, y);
        ctx.closePath();
    }

    function frogLayout(w, h) {
        var fw = w * 0.56;
        var fh = h * 0.56;
        return { x: (w - fw) / 2, y: (h - fh) / 2, w: fw, h: fh, r: fh * 0.14 };
    }

    function paintClay(ctx, w, h, spec, rng, options) {
        options = options || {};
        ctx.fillStyle = rgb(spec.clay);
        ctx.fillRect(0, 0, w, h);

        // Large soft mottling
        var blobs = options.blobs || 40;
        for (var i = 0; i < blobs; i++) {
            var x = rng() * w;
            var y = rng() * h;
            var r = (0.10 + rng() * 0.24) * Math.min(w, h);
            var light = rng() < 0.5;
            var c = light ? spec.hi : spec.lo;
            var a = light ? 0.05 + rng() * 0.06 : 0.05 + rng() * 0.085;
            var g = ctx.createRadialGradient(x, y, 0, x, y, r);
            g.addColorStop(0, rgba(c, a));
            g.addColorStop(1, rgba(c, 0));
            ctx.fillStyle = g;
            ctx.fillRect(x - r, y - r, r * 2, r * 2);
        }

        // Kiln striations
        var streaks = options.streaks || 44;
        for (i = 0; i < streaks; i++) {
            var sx = rng() * w;
            var sy = rng() * h;
            var len = (0.08 + rng() * 0.32) * w;
            ctx.fillStyle = rng() < 0.6 ? rgba(spec.lo, 0.045 + rng() * 0.07) : rgba(spec.hi, 0.04 + rng() * 0.05);
            ctx.fillRect(sx, sy, len, rng() < 0.8 ? 1 : 2);
        }

        // Grog and iron speckles
        var specks = options.specks || 1050;
        for (i = 0; i < specks; i++) {
            var px = rng() * w;
            var py = rng() * h;
            var t = rng();
            if (t < 0.56) ctx.fillStyle = rgba(spec.lo, 0.18 + rng() * 0.22);
            else if (t < 0.80) ctx.fillStyle = 'rgba(255,224,198,' + (0.10 + rng() * 0.16) + ')';
            else ctx.fillStyle = rgba(spec.hi, 0.25 + rng() * 0.2);
            var s = rng() < 0.88 ? 1 : 2;
            ctx.fillRect(px, py, s, s);
        }

        // Small pits
        for (i = 0; i < 26; i++) {
            var qx = rng() * w;
            var qy = rng() * h;
            ctx.beginPath();
            ctx.arc(qx, qy, 0.8 + rng() * 1.8, 0, Math.PI * 2);
            ctx.fillStyle = rgba(spec.lo, 0.32);
            ctx.fill();
        }

        if (options.edges) {
            var e = Math.min(w, h) * 0.085;
            var grad;
            grad = ctx.createLinearGradient(0, 0, 0, e);
            grad.addColorStop(0, rgba(spec.lo, 0.32)); grad.addColorStop(1, rgba(spec.lo, 0));
            ctx.fillStyle = grad; ctx.fillRect(0, 0, w, e);
            grad = ctx.createLinearGradient(0, h, 0, h - e);
            grad.addColorStop(0, rgba(spec.lo, 0.36)); grad.addColorStop(1, rgba(spec.lo, 0));
            ctx.fillStyle = grad; ctx.fillRect(0, h - e, w, e);
            grad = ctx.createLinearGradient(0, 0, e, 0);
            grad.addColorStop(0, rgba(spec.lo, 0.26)); grad.addColorStop(1, rgba(spec.lo, 0));
            ctx.fillStyle = grad; ctx.fillRect(0, 0, e, h);
            grad = ctx.createLinearGradient(w, 0, w - e, 0);
            grad.addColorStop(0, rgba(spec.lo, 0.28)); grad.addColorStop(1, rgba(spec.lo, 0));
            ctx.fillStyle = grad; ctx.fillRect(w - e, 0, e, h);
        }
    }

    function drawStamp(ctx, L, w, h, spec, mode) {
        var cx = L.x + L.w / 2;
        var cy = L.y + L.h / 2;
        var hasSpacing = ('letterSpacing' in ctx);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // Brand line
        var brand = 'GURUKRIPA';
        var bs = Math.max(10, Math.round(h * 0.068));
        ctx.font = '700 ' + bs + 'px "Segoe UI", Arial, sans-serif';
        if (hasSpacing) ctx.letterSpacing = Math.round(bs * 0.30) + 'px';
        var brandY = cy - L.h * 0.215;
        if (mode === 'bump') {
            ctx.fillStyle = '#1d1d1d';
            ctx.fillText(brand, cx, brandY);
        } else {
            ctx.fillStyle = 'rgba(255,222,194,0.26)';
            ctx.fillText(brand, cx + 1, brandY + 1.6);
            ctx.fillStyle = rgba(spec.lo, 0.70);
            ctx.fillText(brand, cx, brandY);
        }

        // Main grade stamp, auto-fitted to the frog width
        var text = spec.stamp;
        var maxW = L.w * 0.80;
        var size = Math.round(h * 0.245);
        var family = ' Georgia, "Times New Roman", serif';
        ctx.font = '700 ' + size + 'px' + family;
        if (hasSpacing) ctx.letterSpacing = Math.round(Math.max(1, size * 0.055)) + 'px';
        var guard = 0;
        while (ctx.measureText(text).width > maxW && size > 12 && guard < 30) {
            size -= 2;
            guard++;
            ctx.font = '700 ' + size + 'px' + family;
            if (hasSpacing) ctx.letterSpacing = Math.round(Math.max(1, size * 0.055)) + 'px';
        }
        var stampY = cy + L.h * 0.055;
        if (mode === 'bump') {
            ctx.fillStyle = '#141414';
            ctx.fillText(text, cx, stampY);
        } else {
            ctx.fillStyle = 'rgba(255,224,196,0.30)';
            ctx.fillText(text, cx + 2, stampY + 2.6);
            ctx.fillStyle = rgba(spec.lo, 0.86);
            ctx.fillText(text, cx, stampY);
            ctx.fillStyle = 'rgba(28,8,5,0.28)';
            ctx.fillText(text, cx, stampY);
        }
        if (hasSpacing) ctx.letterSpacing = '0px';
    }

    function paintTopColor(ctx, w, h, spec) {
        var rng = makeRng(spec.seed);
        paintClay(ctx, w, h, spec, rng, { blobs: 46, streaks: 48, specks: 1150, edges: true });

        var L = frogLayout(w, h);
        ctx.save();
        roundedRectPath(ctx, L.x, L.y, L.w, L.h, L.r);
        ctx.fillStyle = rgba(spec.lo, 0.28);
        ctx.fill();
        ctx.clip();

        var g = ctx.createLinearGradient(0, L.y, 0, L.y + L.h * 0.42);
        g.addColorStop(0, 'rgba(20,6,4,0.48)');
        g.addColorStop(1, 'rgba(20,6,4,0)');
        ctx.fillStyle = g;
        ctx.fillRect(L.x, L.y, L.w, L.h * 0.42);

        g = ctx.createLinearGradient(0, L.y + L.h, 0, L.y + L.h * 0.72);
        g.addColorStop(0, 'rgba(255,214,180,0.17)');
        g.addColorStop(1, 'rgba(255,214,180,0)');
        ctx.fillStyle = g;
        ctx.fillRect(L.x, L.y + L.h * 0.72, L.w, L.h * 0.28);

        g = ctx.createLinearGradient(L.x, 0, L.x + L.w * 0.13, 0);
        g.addColorStop(0, 'rgba(20,6,4,0.36)');
        g.addColorStop(1, 'rgba(20,6,4,0)');
        ctx.fillStyle = g;
        ctx.fillRect(L.x, L.y, L.w * 0.13, L.h);

        g = ctx.createLinearGradient(L.x + L.w, 0, L.x + L.w * 0.9, 0);
        g.addColorStop(0, 'rgba(255,214,180,0.13)');
        g.addColorStop(1, 'rgba(255,214,180,0)');
        ctx.fillStyle = g;
        ctx.fillRect(L.x + L.w * 0.9, L.y, L.w * 0.1, L.h);
        ctx.restore();

        // Frog lip
        ctx.save();
        ctx.lineWidth = Math.max(2, h * 0.012);
        roundedRectPath(ctx, L.x + 1, L.y + 1.5, L.w, L.h, L.r);
        ctx.strokeStyle = rgba(spec.lo, 0.55);
        ctx.stroke();
        roundedRectPath(ctx, L.x - 1, L.y - 1.5, L.w, L.h, L.r);
        ctx.strokeStyle = 'rgba(255,214,180,0.22)';
        ctx.stroke();

        // Inner frame line
        var inset = Math.min(L.w, L.h) * 0.075;
        ctx.lineWidth = Math.max(1.5, h * 0.008);
        roundedRectPath(ctx, L.x + inset + 0.8, L.y + inset + 1.2, L.w - inset * 2, L.h - inset * 2, L.r * 0.6);
        ctx.strokeStyle = rgba(spec.lo, 0.42);
        ctx.stroke();
        roundedRectPath(ctx, L.x + inset - 0.8, L.y + inset - 1.2, L.w - inset * 2, L.h - inset * 2, L.r * 0.6);
        ctx.strokeStyle = 'rgba(255,214,180,0.18)';
        ctx.stroke();
        ctx.restore();

        drawStamp(ctx, L, w, h, spec, 'color');
    }

    function paintTopBump(ctx, w, h, spec) {
        ctx.fillStyle = '#808080';
        ctx.fillRect(0, 0, w, h);
        var rng = makeRng(spec.seed + 101);
        for (var i = 0; i < 800; i++) {
            var v = 104 + Math.floor(rng() * 46);
            ctx.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',0.55)';
            ctx.fillRect(rng() * w, rng() * h, 1 + rng() * 2, 1 + rng() * 2);
        }
        var L = frogLayout(w, h);
        ctx.save();
        roundedRectPath(ctx, L.x, L.y, L.w, L.h, L.r);
        ctx.lineWidth = Math.max(3, h * 0.015);
        ctx.strokeStyle = '#a8a8a8';
        ctx.stroke();
        ctx.fillStyle = '#474747';
        ctx.fill();
        ctx.clip();
        var g = ctx.createLinearGradient(0, L.y, 0, L.y + L.h * 0.35);
        g.addColorStop(0, 'rgba(0,0,0,0.5)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(L.x, L.y, L.w, L.h * 0.35);
        ctx.restore();

        var inset = Math.min(L.w, L.h) * 0.075;
        roundedRectPath(ctx, L.x + inset, L.y + inset, L.w - inset * 2, L.h - inset * 2, L.r * 0.6);
        ctx.lineWidth = Math.max(2, h * 0.008);
        ctx.strokeStyle = '#2c2c2c';
        ctx.stroke();
        drawStamp(ctx, L, w, h, spec, 'bump');
    }

    function paintSideColor(ctx, w, h, spec) {
        var rng = makeRng(spec.seed + 7);
        paintClay(ctx, w, h, spec, rng, { blobs: 34, streaks: 36, specks: 760, edges: false });
        // Wire-cut drag ridges along the brick side
        for (var i = 0; i < 16; i++) {
            var y = rng() * h;
            ctx.fillStyle = rng() < 0.55 ? rgba(spec.lo, 0.06 + rng() * 0.06) : rgba(spec.hi, 0.05 + rng() * 0.05);
            ctx.fillRect(0, y, w, rng() < 0.7 ? 1 : 2);
        }
    }

    function createHeroBrickGeometry(THREE) {
        var L = 9, D = 4.5, H = 3; // inches, listed size 9 x 4.5 x 3 in
        var bevel = 0.055;
        var w = L - bevel * 2;
        var d = D - bevel * 2;
        var depth = H - bevel * 2;
        var shape = new THREE.Shape();
        roundedRectShape(shape, -w / 2, -d / 2, w, d, 0.16);
        var geo = new THREE.ExtrudeGeometry(shape, {
            depth: depth,
            bevelEnabled: true,
            bevelThickness: bevel,
            bevelSize: bevel,
            bevelSegments: 3,
            curveSegments: 4,
            steps: 1
        });
        geo.translate(0, 0, -depth / 2);
        geo.rotateX(-Math.PI / 2);
        geo.scale(0.25, 0.25, 0.25);
        geo.computeBoundingBox();
        geo.computeBoundingSphere();
        return { geo: geo, shapeW: w, shapeD: d };
    }

    function roundedRectShape(shape, x, y, w, h, r) {
        var rr = Math.min(r, w / 2, h / 2);
        shape.moveTo(x + rr, y);
        shape.lineTo(x + w - rr, y);
        shape.quadraticCurveTo(x + w, y, x + w, y + rr);
        shape.lineTo(x + w, y + h - rr);
        shape.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
        shape.lineTo(x + rr, y + h);
        shape.quadraticCurveTo(x, y + h, x, y + h - rr);
        shape.lineTo(x, y + rr);
        shape.quadraticCurveTo(x, y, x + rr, y);
        return shape;
    }

    function makeHeroTextures(THREE, gradeKey, shapeW, shapeD, anisotropy) {
        var spec = HERO_GRADE_SPECS[gradeKey] || HERO_GRADE_SPECS.shiv;
        var topW = 768, topH = 384;

        var topCanvas = document.createElement('canvas');
        topCanvas.width = topW;
        topCanvas.height = topH;
        paintTopColor(topCanvas.getContext('2d'), topW, topH, spec);
        var topMap = new THREE.CanvasTexture(topCanvas);
        topMap.colorSpace = THREE.SRGBColorSpace;
        topMap.anisotropy = anisotropy;
        topMap.repeat.set(1 / shapeW, 1 / shapeD);
        topMap.offset.set(0.5, 0.5);

        var bumpW = 384, bumpH = 192;
        var bumpCanvas = document.createElement('canvas');
        bumpCanvas.width = bumpW;
        bumpCanvas.height = bumpH;
        var bctx = bumpCanvas.getContext('2d');
        bctx.scale(bumpW / topW, bumpH / topH);
        paintTopBump(bctx, topW, topH, spec);
        var bumpMap = new THREE.CanvasTexture(bumpCanvas);
        bumpMap.anisotropy = anisotropy;
        bumpMap.repeat.set(1 / shapeW, 1 / shapeD);
        bumpMap.offset.set(0.5, 0.5);

        var sideCanvas = document.createElement('canvas');
        sideCanvas.width = 512;
        sideCanvas.height = 256;
        paintSideColor(sideCanvas.getContext('2d'), 512, 256, spec);
        var sideMap = new THREE.CanvasTexture(sideCanvas);
        sideMap.colorSpace = THREE.SRGBColorSpace;
        sideMap.anisotropy = anisotropy;
        sideMap.wrapS = THREE.MirroredRepeatWrapping;
        sideMap.wrapT = THREE.MirroredRepeatWrapping;
        sideMap.repeat.set(0.16, 0.16);
        sideMap.offset.set(0.31, 0.27);

        return { topMap: topMap, bumpMap: bumpMap, sideMap: sideMap, roughness: spec.roughness || 0.86 };
    }

    function createHeroBrick(THREE, initialGrade, options) {
        options = options || {};
        var anisotropy = Math.max(1, Math.min(4, Number(options.anisotropy) || 1));
        var built = createHeroBrickGeometry(THREE);
        var geo = built.geo;
        var cache = {};
        var current = null;

        function ensure(gradeKey) {
            var key = HERO_GRADE_SPECS[gradeKey] ? gradeKey : 'shiv';
            if (!cache[key]) cache[key] = makeHeroTextures(THREE, key, built.shapeW, built.shapeD, anisotropy);
            return cache[key];
        }

        current = ensure(initialGrade);
        var capMat = new THREE.MeshStandardMaterial({
            map: current.topMap,
            bumpMap: current.bumpMap,
            bumpScale: 0.85,
            roughness: current.roughness,
            metalness: 0
        });
        var sideMat = new THREE.MeshStandardMaterial({
            map: current.sideMap,
            roughness: Math.min(0.95, current.roughness + 0.05),
            metalness: 0
        });
        var mesh = new THREE.Mesh(geo, [capMat, sideMat]);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.name = 'hero-brick';

        return {
            mesh: mesh,
            setGrade: function (gradeKey) {
                var next = ensure(gradeKey);
                if (next === current) return;
                current = next;
                capMat.map = next.topMap;
                capMat.bumpMap = next.bumpMap;
                capMat.roughness = next.roughness;
                capMat.needsUpdate = true;
                sideMat.map = next.sideMap;
                sideMat.roughness = Math.min(0.95, next.roughness + 0.05);
                sideMat.needsUpdate = true;
            },
            warm: function (gradeKey) {
                ensure(gradeKey);
            },
            dispose: function () {
                geo.dispose();
                capMat.dispose();
                sideMat.dispose();
                Object.keys(cache).forEach(function (k) {
                    var t = cache[k];
                    if (t.topMap) t.topMap.dispose();
                    if (t.bumpMap) t.bumpMap.dispose();
                    if (t.sideMap) t.sideMap.dispose();
                });
                cache = {};
            }
        };
    }

    function observeSession(session, onTick, options) {
        options = options || {};
        if (!session) return;
        session.tick = onTick;
        session.visible = !!(session.inView && session.pageVisible && session.renderer);
        if ('IntersectionObserver' in global) {
            if (session.io) session.io.disconnect();
            session.io = new IntersectionObserver(function (entries) {
                entries.forEach(function (entry) {
                    session.inView = !!entry.isIntersecting;
                    syncSession(session);
                });
            }, {
                threshold: options.threshold || 0.01,
                rootMargin: options.rootMargin || '0px'
            });
            session.io.observe(session.container);
        }
    }

    document.addEventListener('visibilitychange', function () {
        if (!activeSession) return;
        activeSession.pageVisible = !document.hidden;
        syncSession(activeSession);
    });

    global.GBSceneCore = {
        MAX_PIXEL_RATIO: MAX_PIXEL_RATIO,
        HERO_GRADE_SPECS: HERO_GRADE_SPECS,
        canUse3D: canUse3D,
        loadThree: loadThree,
        acquireRenderer: acquireRenderer,
        disposeActive: function (options) {
            if (!activeSession) return;
            if (options && options.keepHero && activeSession.container && activeSession.container.closest && (activeSession.container.closest('.hero-3d-showcase') || activeSession.container.closest('.gk-landing'))) {
                return;
            }
            disposeSession(activeSession);
        },
        getActive: function () { return activeSession; },
        addLighting: addLighting,
        createBrickMesh: createBrickMesh,
        createHeroBrick: createHeroBrick,
        observeSession: observeSession
    };
})(window);
