/* ══════════════════════════════════════════════════════════════════
   GURUKRIPA 3D EXPERIENCE (Lazy Three.js r170)
   - Loads pinned Three.js ONLY when a [data-3d-scene] enters near view.
   - Falls back to real photos / 2D canvas if WebGL is missing, Data Saver
     is enabled, or prefers-reduced-motion is set.
   - Pauses rendering off-screen, caps pixelRatio at 2, uses InstancedMesh
     for the calculator wall, and keeps touch-action: pan-y for scrolling.
   ══════════════════════════════════════════════════════════════════ */
(function (global) {
    'use strict';

    var THREE_CDN = 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.min.js';
    var MAX_WALL_INSTANCES = 450;
    var TROLLEY_CAP = 4000;

    var threePromise = null;
    var scenes = {};
    var lastWallSpec = { lenFt: 20, htFt: 10, thick: 9, openings: 0 };
    var lastTrolleyQty = 0;
    var lastProductTint = '#A8402A';

    function canUse3D() {
        try {
            if (global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
            var conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
            if (conn && conn.saveData) return false;
            var c = document.createElement('canvas');
            return !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl')));
        } catch (_e) {
            return false;
        }
    }

    function loadThree() {
        if (global.THREE) return Promise.resolve(global.THREE);
        if (threePromise) return threePromise;
        threePromise = new Promise(function (resolve, reject) {
            var s = document.createElement('script');
            s.src = THREE_CDN;
            s.async = true;
            s.crossOrigin = 'anonymous';
            s.onload = function () { resolve(global.THREE); };
            s.onerror = function (err) { reject(err); };
            document.head.appendChild(s);
        });
        return threePromise;
    }

    function makeClayTexture(THREE, tintHex, stampText) {
        var canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 128;
        var ctx = canvas.getContext('2d');
        ctx.fillStyle = tintHex || '#A8402A';
        ctx.fillRect(0, 0, 256, 128);

        // Subtle fired clay grain
        for (var i = 0; i < 650; i++) {
            var x = (i * 73) % 256;
            var y = (i * 41) % 128;
            ctx.fillStyle = i % 2 === 0 ? 'rgba(42,23,18,0.12)' : 'rgba(240,165,43,0.08)';
            ctx.fillRect(x, y, 2, 2);
        }

        if (stampText) {
            ctx.fillStyle = 'rgba(42, 23, 18, 0.35)';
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

    function createRenderer(THREE, container, heightPx) {
        var w = Math.max(240, container.clientWidth || 320);
        var h = heightPx || container.clientHeight || 240;
        var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
        renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 2));
        renderer.setSize(w, h);
        renderer.domElement.className = 'gk-3d-canvas';
        renderer.domElement.style.touchAction = 'pan-y';
        container.appendChild(renderer.domElement);
        container.classList.add('is-3d-ready');
        return { renderer: renderer, w: w, h: h };
    }

    function addLighting(THREE, scene) {
        scene.add(new THREE.AmbientLight(0xfff5ea, 0.75));
        var dir = new THREE.DirectionalLight(0xffffff, 1.15);
        dir.position.set(4, 6, 5);
        scene.add(dir);
        var rim = new THREE.DirectionalLight(0xf0a52b, 0.35);
        rim.position.set(-4, -2, -3);
        scene.add(rim);
    }

    function attachDragAndButtons(container, state) {
        var dragging = false;
        var lastX = 0;
        container.addEventListener('pointerdown', function (e) {
            if (e.target.closest && e.target.closest('.gk-3d-btn')) return;
            dragging = true;
            lastX = e.clientX;
        });
        global.addEventListener('pointerup', function () { dragging = false; });
        container.addEventListener('pointermove', function (e) {
            if (!dragging) return;
            var dx = e.clientX - lastX;
            lastX = e.clientX;
            state.targetRotY += dx * 0.012;
        });
        container.querySelectorAll('[data-3d-rot]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                var dir = btn.getAttribute('data-3d-rot') === 'left' ? -1 : 1;
                state.targetRotY += dir * (Math.PI / 4);
            });
        });
    }

    function observeVisibility(container, state) {
        if (!('IntersectionObserver' in global)) { state.visible = true; return; }
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                state.visible = entry.isIntersecting;
                if (state.visible && !state.rafId) state.tick();
            });
        }, { threshold: 0.05 });
        io.observe(container);
    }

    function initHeroBrick(THREE, container) {
        if (scenes.hero) return;
        var r = createRenderer(THREE, container, container.clientHeight || 300);
        var scene = new THREE.Scene();
        var camera = new THREE.PerspectiveCamera(36, r.w / r.h, 0.1, 50);
        camera.position.set(2.4, 1.8, 3.2);
        camera.lookAt(0, 0, 0);
        addLighting(THREE, scene);

        // 9 x 4.5 x 3 in brick proportions -> 2.25 x 0.75 x 1.125
        var geo = new THREE.BoxGeometry(2.25, 0.75, 1.125);
        var sideMat = new THREE.MeshStandardMaterial({ map: makeClayTexture(THREE, '#A8402A', ''), roughness: 0.86 });
        var topMat = new THREE.MeshStandardMaterial({ map: makeClayTexture(THREE, '#9A3824', 'SHIV'), roughness: 0.82 });
        var brick = new THREE.Mesh(geo, [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]);
        scene.add(brick);

        var state = { visible: true, targetRotY: 0.4, rafId: 0 };
        attachDragAndButtons(container, state);

        state.tick = function () {
            if (!state.visible) { state.rafId = 0; return; }
            state.targetRotY += 0.003;
            brick.rotation.y += (state.targetRotY - brick.rotation.y) * 0.12;
            r.renderer.render(scene, camera);
            state.rafId = global.requestAnimationFrame(state.tick);
        };
        observeVisibility(container, state);
        scenes.hero = state;
        state.tick();
    }

    function initProductBrick(THREE, container) {
        if (scenes.product) { scenes.product.setTint(lastProductTint); return; }
        var r = createRenderer(THREE, container, 200);
        var scene = new THREE.Scene();
        var camera = new THREE.PerspectiveCamera(36, r.w / r.h, 0.1, 50);
        camera.position.set(2.2, 1.5, 2.8);
        camera.lookAt(0, 0, 0);
        addLighting(THREE, scene);

        var geo = new THREE.BoxGeometry(2.25, 0.75, 1.125);
        var mat = new THREE.MeshStandardMaterial({ color: new THREE.Color(lastProductTint), roughness: 0.82 });
        var brick = new THREE.Mesh(geo, mat);
        scene.add(brick);

        var state = {
            visible: true,
            targetRotY: 0.3,
            rafId: 0,
            setTint: function (hex) { mat.color.set(hex || '#A8402A'); }
        };
        attachDragAndButtons(container, state);
        state.tick = function () {
            if (!state.visible) { state.rafId = 0; return; }
            state.targetRotY += 0.005;
            brick.rotation.y += (state.targetRotY - brick.rotation.y) * 0.12;
            r.renderer.render(scene, camera);
            state.rafId = global.requestAnimationFrame(state.tick);
        };
        observeVisibility(container, state);
        scenes.product = state;
        state.tick();
    }

    function initWallScene(THREE, container) {
        if (scenes.wall) { scenes.wall.rebuild(lastWallSpec); return; }
        var r = createRenderer(THREE, container, 220);
        var scene = new THREE.Scene();
        var camera = new THREE.PerspectiveCamera(40, r.w / r.h, 0.1, 100);
        camera.position.set(0, 2.2, 8.5);
        camera.lookAt(0, 1.2, 0);
        addLighting(THREE, scene);

        var geo = new THREE.BoxGeometry(0.42, 0.18, 0.24);
        var mat = new THREE.MeshStandardMaterial({ color: 0xA8402A, roughness: 0.85 });
        var mesh = new THREE.InstancedMesh(geo, mat, MAX_WALL_INSTANCES);
        scene.add(mesh);

        var dummy = new THREE.Object3D();
        function rebuild(spec) {
            var s = spec || lastWallSpec;
            var cols = Math.max(4, Math.min(24, Math.round((s.lenFt || 20) * 0.9)));
            var rows = Math.max(3, Math.min(18, Math.round((s.htFt || 10) * 1.4)));
            var hasOpening = (s.openings || 0) > 0;
            var idx = 0;
            var startX = -((cols - 1) * 0.44) / 2;
            for (var row = 0; row < rows && idx < MAX_WALL_INSTANCES; row++) {
                var offset = (row % 2) * 0.22;
                for (var col = 0; col < cols && idx < MAX_WALL_INSTANCES; col++) {
                    if (hasOpening && row >= 1 && row <= Math.floor(rows * 0.65) && col >= Math.floor(cols * 0.35) && col <= Math.floor(cols * 0.62)) {
                        continue;
                    }
                    dummy.position.set(startX + col * 0.44 + offset, row * 0.2, 0);
                    dummy.updateMatrix();
                    mesh.setMatrixAt(idx++, dummy.matrix);
                }
            }
            mesh.count = idx;
            mesh.instanceMatrix.needsUpdate = true;
            r.renderer.render(scene, camera);
        }

        var state = { visible: true, targetRotY: 0, rafId: 0, rebuild: rebuild };
        state.tick = function () {
            if (!state.visible) { state.rafId = 0; return; }
            r.renderer.render(scene, camera);
            state.rafId = 0; // static until updated
        };
        rebuild(lastWallSpec);
        observeVisibility(container, state);
        scenes.wall = state;
    }

    function initProcessScene(THREE, container) {
        if (scenes.process) return;
        var r = createRenderer(THREE, container, 200);
        var scene = new THREE.Scene();
        var camera = new THREE.PerspectiveCamera(38, r.w / r.h, 0.1, 50);
        camera.position.set(2.4, 2.0, 3.6);
        camera.lookAt(0, 0, 0);
        addLighting(THREE, scene);

        var group = new THREE.Group();
        scene.add(group);
        var stageColors = [0x8C5843, 0xB87352, 0xA8402A, 0x2A1712];
        var bricks = [];
        var geo = new THREE.BoxGeometry(0.9, 0.32, 0.46);
        for (var i = 0; i < 6; i++) {
            var m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: stageColors[0], roughness: 0.85 }));
            m.position.set(((i % 3) - 1) * 1.0, Math.floor(i / 3) * 0.38 - 0.2, 0);
            group.add(m);
            bricks.push(m);
        }

        var currentStep = 0;
        function setStep(idx) {
            currentStep = Math.max(0, Math.min(3, Number(idx) || 0));
            var col = stageColors[currentStep];
            bricks.forEach(function (b, i) {
                b.material.color.setHex(col);
                b.position.y = currentStep === 1 ? Math.floor(i / 3) * 0.48 - 0.2 : Math.floor(i / 3) * 0.38 - 0.2;
            });
            document.querySelectorAll('[data-process-btn]').forEach(function (el) {
                el.classList.toggle('is-active', Number(el.getAttribute('data-process-btn')) === currentStep);
            });
            r.renderer.render(scene, camera);
        }

        document.querySelectorAll('[data-process-btn]').forEach(function (btn) {
            btn.addEventListener('click', function () { setStep(btn.getAttribute('data-process-btn')); });
            btn.addEventListener('keydown', function (e) {
                if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setStep(btn.getAttribute('data-process-btn')); }
            });
        });

        var state = { visible: true, rafId: 0, setStep: setStep };
        state.tick = function () {
            if (!state.visible) { state.rafId = 0; return; }
            group.rotation.y += 0.004;
            r.renderer.render(scene, camera);
            state.rafId = global.requestAnimationFrame(state.tick);
        };
        setStep(0);
        observeVisibility(container, state);
        scenes.process = state;
        state.tick();
    }

    function initTrolleyScene(THREE, container) {
        if (scenes.trolley) { scenes.trolley.setQty(lastTrolleyQty); return; }
        var r = createRenderer(THREE, container, 110);
        var scene = new THREE.Scene();
        var camera = new THREE.PerspectiveCamera(36, r.w / r.h, 0.1, 50);
        camera.position.set(3.2, 2.1, 3.8);
        camera.lookAt(0, 0.2, 0);
        addLighting(THREE, scene);

        // Trolley bed
        var bed = new THREE.Mesh(
            new THREE.BoxGeometry(2.6, 0.22, 1.4),
            new THREE.MeshStandardMaterial({ color: 0x2A1712, roughness: 0.7 })
        );
        bed.position.y = -0.35;
        scene.add(bed);

        var brickGeo = new THREE.BoxGeometry(0.45, 0.18, 0.26);
        var brickMat = new THREE.MeshStandardMaterial({ color: 0xA8402A, roughness: 0.85 });
        var loadMesh = new THREE.InstancedMesh(brickGeo, brickMat, 36);
        scene.add(loadMesh);
        var dummy = new THREE.Object3D();

        function setQty(qty) {
            var ratio = Math.max(0, Math.min(1, (Number(qty) || 0) / TROLLEY_CAP));
            var count = Math.round(ratio * 36);
            var idx = 0;
            for (var y = 0; y < 3 && idx < count; y++) {
                for (var z = 0; z < 3 && idx < count; z++) {
                    for (var x = 0; x < 4 && idx < count; x++) {
                        dummy.position.set(-0.78 + x * 0.52, -0.15 + y * 0.2, -0.35 + z * 0.35);
                        dummy.updateMatrix();
                        loadMesh.setMatrixAt(idx++, dummy.matrix);
                    }
                }
            }
            loadMesh.count = idx;
            loadMesh.instanceMatrix.needsUpdate = true;
            r.renderer.render(scene, camera);
        }

        var state = { visible: true, rafId: 0, setQty: setQty };
        state.tick = function () {
            if (!state.visible) { state.rafId = 0; return; }
            r.renderer.render(scene, camera);
            state.rafId = 0;
        };
        setQty(lastTrolleyQty);
        observeVisibility(container, state);
        scenes.trolley = state;
    }

    function mountScene(el) {
        if (!el || !canUse3D()) return;
        var kind = el.getAttribute('data-3d-scene');
        loadThree().then(function (THREE) {
            if (!THREE) return;
            if (kind === 'hero-brick') initHeroBrick(THREE, el);
            else if (kind === 'product-brick') initProductBrick(THREE, el);
            else if (kind === 'wall') initWallScene(THREE, el);
            else if (kind === 'process') initProcessScene(THREE, el);
            else if (kind === 'trolley') initTrolleyScene(THREE, el);
        }).catch(function () { /* keep fallback visible */ });
    }

    function boot() {
        var targets = document.querySelectorAll('[data-3d-scene]');
        if (!targets.length || !canUse3D()) return;
        if (!('IntersectionObserver' in global)) {
            targets.forEach(mountScene);
            return;
        }
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                io.unobserve(entry.target);
                mountScene(entry.target);
            });
        }, { rootMargin: '200px' });
        targets.forEach(function (el) { io.observe(el); });
    }

    global.Gurukripa3D = {
        mount: mountScene,
        updateWall: function (spec) {
            lastWallSpec = spec || lastWallSpec;
            if (scenes.wall && scenes.wall.rebuild) scenes.wall.rebuild(lastWallSpec);
        },
        updateTrolley: function (qty) {
            lastTrolleyQty = Number(qty) || 0;
            if (scenes.trolley && scenes.trolley.setQty) scenes.trolley.setQty(lastTrolleyQty);
        },
        setProductTint: function (hex) {
            lastProductTint = hex || '#A8402A';
            if (scenes.product && scenes.product.setTint) scenes.product.setTint(lastProductTint);
        }
    };

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})(window);
