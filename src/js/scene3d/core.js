/* ══════════════════════════════════════════════════════════════════
   src/js/scene3d/core.js — Shared Three.js WebGL Engine (Offline)
   - Loads pinned local Three.js r170 (no CDN) lazily when near view.
   - Enforces ONE active WebGL canvas at a time to protect low-cost
     Android GPUs and iOS WKWebView memory.
   - Pauses on off-screen or background (visibilitychange).
   - Caps pixelRatio at 2, keeps touch-action: pan-y for vertical scroll.
   ══════════════════════════════════════════════════════════════════ */
(function (global) {
    'use strict';

    var LOCAL_THREE = '../../assets/vendors/three/three.module.min.js';
    var threePromise = null;
    var activeSession = null;

    function canUse3D() {
        try {
            if (global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
            var conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
            if (conn && conn.saveData) return false;
            var c = document.createElement('canvas');
            return !!(global.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl')));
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

    function disposeSession(session) {
        if (!session) return;
        if (session.rafId) {
            global.cancelAnimationFrame(session.rafId);
            session.rafId = 0;
        }
        if (session.io) {
            session.io.disconnect();
            session.io = null;
        }
        if (session.container) {
            session.container.classList.remove('is-3d-ready');
        }
        if (session.renderer) {
            var dom = session.renderer.domElement;
            try {
                session.renderer.dispose();
                var gl = session.renderer.getContext && session.renderer.getContext();
                if (gl) {
                    var ext = gl.getExtension('WEBGL_lose_context');
                    if (ext) ext.loseContext();
                }
            } catch (_e) { /* ignore */ }
            if (dom && dom.parentNode) dom.parentNode.removeChild(dom);
            session.renderer = null;
        }
        if (activeSession === session) activeSession = null;
    }

    function acquireRenderer(THREE, container, heightPx) {
        if (activeSession && activeSession.container !== container) {
            disposeSession(activeSession);
        }
        if (activeSession && activeSession.container === container && activeSession.renderer) {
            return activeSession;
        }
        var w = Math.max(240, container.clientWidth || 320);
        var h = heightPx || container.clientHeight || 220;
        var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
        renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 2));
        renderer.setSize(w, h);
        renderer.domElement.className = 'gk-3d-canvas';
        renderer.domElement.style.touchAction = 'pan-y';
        container.appendChild(renderer.domElement);
        container.classList.add('is-3d-ready');

        activeSession = {
            container: container,
            renderer: renderer,
            w: w,
            h: h,
            visible: true,
            rafId: 0,
            io: null,
            tick: null
        };
        return activeSession;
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

    // One shared brick model: 9 x 4.5 x 3 in -> 2.25 x 0.75 x 1.125
    function createBrickMesh(THREE, tintHex, stampText) {
        var geo = new THREE.BoxGeometry(2.25, 0.75, 1.125);
        var sideMat = new THREE.MeshStandardMaterial({ map: makeClayTexture(THREE, tintHex, ''), roughness: 0.86 });
        var topMat = new THREE.MeshStandardMaterial({ map: makeClayTexture(THREE, tintHex, stampText || 'SHIV'), roughness: 0.82 });
        return new THREE.Mesh(geo, [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]);
    }

    function observeSession(session, onTick) {
        session.tick = onTick;
        if ('IntersectionObserver' in global) {
            session.io = new IntersectionObserver(function (entries) {
                entries.forEach(function (entry) {
                    session.visible = entry.isIntersecting && !document.hidden;
                    if (session.visible && !session.rafId && session.tick) session.tick();
                });
            }, { threshold: 0.05 });
            session.io.observe(session.container);
        }
    }

    document.addEventListener('visibilitychange', function () {
        if (!activeSession) return;
        if (document.hidden) {
            activeSession.visible = false;
            if (activeSession.rafId) {
                global.cancelAnimationFrame(activeSession.rafId);
                activeSession.rafId = 0;
            }
        } else {
            activeSession.visible = true;
            if (activeSession.tick && !activeSession.rafId) activeSession.tick();
        }
    });

    global.GBSceneCore = {
        canUse3D: canUse3D,
        loadThree: loadThree,
        acquireRenderer: acquireRenderer,
        disposeActive: function () { disposeSession(activeSession); },
        getActive: function () { return activeSession; },
        addLighting: addLighting,
        createBrickMesh: createBrickMesh,
        observeSession: observeSession
    };
})(window);
