/* ══════════════════════════════════════════════════════════════════
   src/js/scene3d/index.js — Unified 3D Scenes (Web, Android, iOS)
   1. Hero: SHIV brick turns slowly; drag/buttons rotate; mini-wall assembles.
   2. Product view: rotate & zoom brick tinted per grade; disposes on close.
   3. Calculator: InstancedMesh wall builds row by row (capped for 30fps+).
   4. Process: clay, moulding, firing, dispatch advancing on scroll/tap.
   5. Cart: trolley fills toward 4,000 bricks; disposes on close.
   ══════════════════════════════════════════════════════════════════ */
(function (global) {
    'use strict';

    var MAX_WALL_INSTANCES = 450;
    var TROLLEY_CAP = 4000;
    var lastWallSpec = { lenFt: 20, htFt: 10, thick: 9, openings: 0 };
    var lastTrolleyQty = 0;
    var lastProductTint = '#A8402A';
    var wallRebuildFn = null;
    var trolleySetQtyFn = null;
    var productSetTintFn = null;

    function attachDragZoom(container, state, allowZoom) {
        if (container.dataset.b3dBound === '1') return;
        container.dataset.b3dBound = '1';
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
            state.targetRotY += dx * 0.014;
        });
        if (allowZoom) {
            container.addEventListener('wheel', function (e) {
                e.preventDefault();
                state.zoom = Math.max(2.0, Math.min(4.6, state.zoom + (e.deltaY > 0 ? 0.25 : -0.25)));
            }, { passive: false });
        }
        container.querySelectorAll('[data-3d-rot]').forEach(function (btn) {
            btn.addEventListener('click', function () {
                var act = btn.getAttribute('data-3d-rot');
                if (act === 'left') state.targetRotY -= Math.PI / 4;
                else if (act === 'right') state.targetRotY += Math.PI / 4;
                else if (act === 'in' && allowZoom) state.zoom = Math.max(2.0, state.zoom - 0.35);
                else if (act === 'out' && allowZoom) state.zoom = Math.min(4.6, state.zoom + 0.35);
            });
        });
    }

    function runHero(THREE, container) {
        var session = global.GBSceneCore.acquireRenderer(THREE, container, container.clientHeight || 300);
        var scene = new THREE.Scene();
        var aspect = (session.w || 300) / Math.max(1, session.h || 300);
        var baseFov = aspect < 1 ? Math.min(54, 38 / Math.max(0.68, aspect)) : 38;
        var camera = new THREE.PerspectiveCamera(baseFov, aspect, 0.1, 50);
        camera.position.set(2.8, 2.1, 4.3);
        camera.lookAt(0, 0, 0);
        global.GBSceneCore.addLighting(THREE, scene);

        var brick = global.GBSceneCore.createBrickMesh(THREE, '#A8402A', 'SHIV');
        brick.position.set(0.08, 0.05, 0.08);
        scene.add(brick);

        // Mini-wall assembly on first load behind the hero brick
        var miniGeo = new THREE.BoxGeometry(0.56, 0.19, 0.28);
        var miniMat = new THREE.MeshStandardMaterial({ color: 0x8C3320, roughness: 0.85 });
        var miniBricks = [];
        for (var r = 0; r < 3; r++) {
            for (var c = 0; c < 3; c++) {
                var mb = new THREE.Mesh(miniGeo, miniMat);
                var tx = -1.2 + c * 0.6 + (r % 2) * 0.25;
                var ty = -0.55 + r * 0.22;
                mb.position.set(tx, ty + 1.4, -0.9);
                mb.userData = { tx: tx, ty: ty, delay: (r * 3 + c) * 0.08 };
                scene.add(mb);
                miniBricks.push(mb);
            }
        }

        var state = { targetRotY: 0.35, zoom: 3.6, t: 0 };
        attachDragZoom(container, state, false);

        function tick() {
            if (!session.visible || !session.renderer) { session.rafId = 0; return; }
            state.t += 0.025;
            state.targetRotY += 0.003;
            brick.rotation.y += (state.targetRotY - brick.rotation.y) * 0.12;
            miniBricks.forEach(function (mb) {
                var p = Math.max(0, Math.min(1, (state.t - mb.userData.delay) * 1.4));
                var ease = 1 - Math.pow(1 - p, 3);
                mb.position.y = mb.userData.ty + (1 - ease) * 1.4;
            });
            session.renderer.render(scene, camera);
            session.rafId = global.requestAnimationFrame(tick);
        }
        global.GBSceneCore.observeSession(session, tick);
        tick();
    }

    function runProduct(THREE, container) {
        var session = global.GBSceneCore.acquireRenderer(THREE, container, 200);
        var scene = new THREE.Scene();
        var camera = new THREE.PerspectiveCamera(36, session.w / session.h, 0.1, 50);
        global.GBSceneCore.addLighting(THREE, scene);

        var brick = global.GBSceneCore.createBrickMesh(THREE, lastProductTint, 'SHIV');
        scene.add(brick);

        var state = { targetRotY: 0.4, zoom: 3.1 };
        attachDragZoom(container, state, true);
        productSetTintFn = function (hex) {
            brick.material.forEach(function (m) { m.color.set(hex || '#A8402A'); });
        };

        function tick() {
            if (!session.visible || !session.renderer) { session.rafId = 0; return; }
            state.targetRotY += 0.004;
            brick.rotation.y += (state.targetRotY - brick.rotation.y) * 0.12;
            camera.position.set(state.zoom * 0.72, state.zoom * 0.48, state.zoom);
            camera.lookAt(0, 0, 0);
            session.renderer.render(scene, camera);
            session.rafId = global.requestAnimationFrame(tick);
        }
        global.GBSceneCore.observeSession(session, tick);
        tick();
    }

    function runWall(THREE, container) {
        var session = global.GBSceneCore.acquireRenderer(THREE, container, 220);
        var scene = new THREE.Scene();
        var camera = new THREE.PerspectiveCamera(40, session.w / session.h, 0.1, 100);
        camera.position.set(0, 2.2, 8.5);
        camera.lookAt(0, 1.2, 0);
        global.GBSceneCore.addLighting(THREE, scene);

        var geo = new THREE.BoxGeometry(0.42, 0.18, 0.24);
        var mat = new THREE.MeshStandardMaterial({ color: 0xA8402A, roughness: 0.85 });
        var mesh = new THREE.InstancedMesh(geo, mat, MAX_WALL_INSTANCES);
        scene.add(mesh);
        var dummy = new THREE.Object3D();
        var targetCount = 0;
        var drawnCount = 0;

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
            targetCount = idx;
            drawnCount = 0;
            mesh.instanceMatrix.needsUpdate = true;
            if (!session.rafId) tick();
        }
        wallRebuildFn = rebuild;

        function tick() {
            if (!session.visible || !session.renderer) { session.rafId = 0; return; }
            if (drawnCount < targetCount) {
                drawnCount = Math.min(targetCount, drawnCount + Math.max(4, Math.ceil(targetCount / 18)));
                mesh.count = drawnCount;
                session.renderer.render(scene, camera);
                session.rafId = global.requestAnimationFrame(tick);
            } else {
                mesh.count = targetCount;
                session.renderer.render(scene, camera);
                session.rafId = 0;
            }
        }
        rebuild(lastWallSpec);
        global.GBSceneCore.observeSession(session, tick);
    }

    function runProcess(THREE, container) {
        var session = global.GBSceneCore.acquireRenderer(THREE, container, 200);
        var scene = new THREE.Scene();
        var camera = new THREE.PerspectiveCamera(38, session.w / session.h, 0.1, 50);
        camera.position.set(2.4, 2.0, 3.6);
        camera.lookAt(0, 0, 0);
        global.GBSceneCore.addLighting(THREE, scene);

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

        function setStep(idx) {
            var currentStep = Math.max(0, Math.min(3, Number(idx) || 0));
            var col = stageColors[currentStep];
            bricks.forEach(function (b, i) {
                b.material.color.setHex(col);
                b.position.y = currentStep === 1 ? Math.floor(i / 3) * 0.48 - 0.2 : Math.floor(i / 3) * 0.38 - 0.2;
            });
            document.querySelectorAll('[data-process-btn]').forEach(function (el) {
                el.classList.toggle('is-active', Number(el.getAttribute('data-process-btn')) === currentStep);
            });
        }

        document.querySelectorAll('[data-process-btn]').forEach(function (btn) {
            btn.addEventListener('click', function () { setStep(btn.getAttribute('data-process-btn')); });
        });

        // Advance on scroll through the 4 steps
        if ('IntersectionObserver' in global) {
            var stepIo = new IntersectionObserver(function (entries) {
                entries.forEach(function (entry) {
                    if (entry.isIntersecting) setStep(entry.target.getAttribute('data-process-btn'));
                });
            }, { threshold: 0.6 });
            document.querySelectorAll('[data-process-btn]').forEach(function (el) { stepIo.observe(el); });
        }

        function tick() {
            if (!session.visible || !session.renderer) { session.rafId = 0; return; }
            group.rotation.y += 0.004;
            session.renderer.render(scene, camera);
            session.rafId = global.requestAnimationFrame(tick);
        }
        setStep(0);
        global.GBSceneCore.observeSession(session, tick);
        tick();
    }

    function runTrolley(THREE, container) {
        var session = global.GBSceneCore.acquireRenderer(THREE, container, 110);
        var scene = new THREE.Scene();
        var camera = new THREE.PerspectiveCamera(36, session.w / session.h, 0.1, 50);
        camera.position.set(3.2, 2.1, 3.8);
        camera.lookAt(0, 0.2, 0);
        global.GBSceneCore.addLighting(THREE, scene);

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
            if (session.renderer) session.renderer.render(scene, camera);
        }
        trolleySetQtyFn = setQty;
        setQty(lastTrolleyQty);
        global.GBSceneCore.observeSession(session, function () {
            if (session.renderer) session.renderer.render(scene, camera);
            session.rafId = 0;
        });
    }

    function mountScene(el) {
        if (!el || !global.GBSceneCore || !global.GBSceneCore.canUse3D()) return;
        var kind = el.getAttribute('data-3d-scene');
        global.GBSceneCore.loadThree().then(function (THREE) {
            if (!THREE) return;
            if (kind === 'hero-brick') runHero(THREE, el);
            else if (kind === 'product-brick') runProduct(THREE, el);
            else if (kind === 'wall') runWall(THREE, el);
            else if (kind === 'process') runProcess(THREE, el);
            else if (kind === 'trolley') runTrolley(THREE, el);
        }).catch(function () { /* keep photo fallback */ });
    }

    function boot() {
        var targets = document.querySelectorAll('[data-3d-scene]');
        if (!targets.length || !global.GBSceneCore || !global.GBSceneCore.canUse3D()) return;
        if (!('IntersectionObserver' in global)) {
            targets.forEach(mountScene);
            return;
        }
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                mountScene(entry.target);
            });
        }, { rootMargin: '200px', threshold: 0.05 });
        targets.forEach(function (el) { io.observe(el); });
    }

    global.Gurukripa3D = {
        mount: mountScene,
        dispose: function () {
            if (global.GBSceneCore) global.GBSceneCore.disposeActive();
        },
        updateWall: function (spec) {
            lastWallSpec = spec || lastWallSpec;
            if (wallRebuildFn) wallRebuildFn(lastWallSpec);
        },
        updateTrolley: function (qty) {
            lastTrolleyQty = Number(qty) || 0;
            if (trolleySetQtyFn) trolleySetQtyFn(lastTrolleyQty);
        },
        setProductTint: function (hex) {
            lastProductTint = hex || '#A8402A';
            if (productSetTintFn) productSetTintFn(lastProductTint);
        }
    };

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})(window);
