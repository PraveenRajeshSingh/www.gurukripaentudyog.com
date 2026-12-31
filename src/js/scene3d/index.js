/*
   src/js/scene3d/index.js - Unified 3D Scenes (Web, Android, iOS)
   1. Hero: single 9 x 4.5 x 3 in clay brick with frog + grade stamp.
      Drag/swipe or arrow buttons rotate it; it auto-rotates slowly and
      pauses off-screen / when the tab is hidden. Grade buttons switch
      Shiv Eent / Awwal / Laal Peti (same geometry, real differences only).
   2. Product view: rotate & zoom brick tinted per grade; disposes on close.
   3. Calculator: InstancedMesh wall builds row by row (capped for 30fps+).
   4. Process: colour steps for clay, moulding, firing, dispatch.
   5. Cart: trolley fills toward 4,000 bricks; disposes on close.
*/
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

    // Hero grade mapping mirrors src/js/data.js (ids 1, 7, 8). All three are
    // listed at 9 x 4.5 x 3 in, so only stamp / clay tone / surface vary.
    var HERO_GRADES = {
        shiv: {
            key: 'shiv',
            webp: 'src/assets/images/brick-product-3.webp',
            jpg: 'src/assets/images/brick-product-3.jpg',
            altKey: 'hero.3dAltShiv',
            labelKey: 'catalog.category.shivEent'
        },
        awwal: {
            key: 'awwal',
            webp: 'src/assets/images/brick-product-1.webp',
            jpg: 'src/assets/images/brick-product-1.jpg',
            altKey: 'hero.3dAltAwwal',
            labelKey: 'catalog.category.awwal'
        },
        laal: {
            key: 'laal',
            webp: 'src/assets/images/brick-product-2.webp',
            jpg: 'src/assets/images/brick-product-2.jpg',
            altKey: 'hero.3dAltLaal',
            labelKey: 'catalog.category.laalPeti'
        }
    };

    var hero = null;
    var heroState = { grade: 'shiv', ctrl: null };
    var heroDrag = { active: false, id: null, x: 0, y: 0 };

    function tr(key, fallback) {
        try {
            if (typeof global.t === 'function') {
                var v = global.t(key);
                if (v && v !== key) return v;
            }
        } catch (_e) { /* ignore */ }
        return fallback || '';
    }

    function setHeroState(state) {
        if (!hero || !hero.root) return;
        hero.root.setAttribute('data-hero3d-state', state);
    }

    function setHeroGrade(key) {
        if (!HERO_GRADES[key]) key = 'shiv';
        var g = HERO_GRADES[key];
        heroState.grade = key;
        if (!hero) return;
        hero.root.setAttribute('data-grade', key);
        hero.gradeButtons.forEach(function (btn) {
            var on = btn.getAttribute('data-hero-grade') === key;
            btn.classList.toggle('is-active', on);
            btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        if (hero.webp) hero.webp.setAttribute('srcset', g.webp);
        if (hero.img) hero.img.setAttribute('src', g.jpg);
        if (hero.viewport) {
            hero.viewport.setAttribute('data-i18n-aria-label', g.altKey);
            hero.viewport.setAttribute('aria-label', tr(g.altKey, tr('hero.3dBadge', '3D Brick Preview')));
        }
        if (heroState.ctrl) heroState.ctrl.setGrade(key);
    }

    function ensureHeroController() {
        if (hero) return hero;
        var root = document.getElementById('hero3dStage');
        if (!root) return null;
        var viewport = document.getElementById('hero3dViewport');
        var media = root.parentNode;
        var gradeButtons = media ? Array.prototype.slice.call(media.querySelectorAll('[data-hero-grade]')) : [];
        hero = {
            root: root,
            viewport: viewport,
            media: media,
            img: document.getElementById('hero3dFallbackImg'),
            webp: document.getElementById('hero3dFallbackWebp'),
            gradeButtons: gradeButtons
        };
        gradeButtons.forEach(function (btn) {
            btn.addEventListener('click', function () {
                var key = btn.getAttribute('data-hero-grade');
                if (key === heroState.grade) return;
                setHeroGrade(key);
            });
        });
        var left = document.getElementById('hero3dRotateLeft');
        var right = document.getElementById('hero3dRotateRight');
        if (left) left.addEventListener('click', function () {
            if (heroState.ctrl) heroState.ctrl.rotate(-1);
        });
        if (right) right.addEventListener('click', function () {
            if (heroState.ctrl) heroState.ctrl.rotate(1);
        });
        bindHeroDrag(viewport);
        var initial = root.getAttribute('data-grade');
        setHeroGrade(HERO_GRADES[initial] ? initial : 'shiv');
        return hero;
    }

    function bindHeroDrag(viewport) {
        if (!viewport || viewport.dataset.heroDragBound === '1') return;
        viewport.dataset.heroDragBound = '1';
        viewport.addEventListener('pointerdown', function (e) {
            if (!heroState.ctrl) return;
            if (e.pointerType === 'mouse' && e.button !== 0) return;
            heroDrag.active = true;
            heroDrag.id = e.pointerId;
            heroDrag.x = e.clientX;
            heroDrag.y = e.clientY;
            viewport.classList.add('is-dragging');
            if (heroState.ctrl.dragStart) heroState.ctrl.dragStart();
        });
        global.addEventListener('pointermove', function (e) {
            if (!heroDrag.active || e.pointerId !== heroDrag.id) return;
            var dx = e.clientX - heroDrag.x;
            var dy = e.clientY - heroDrag.y;
            heroDrag.x = e.clientX;
            heroDrag.y = e.clientY;
            if (heroState.ctrl && heroState.ctrl.dragMove) heroState.ctrl.dragMove(dx, dy);
        }, { passive: true });
        function endDrag(e) {
            if (!heroDrag.active) return;
            if (e && e.pointerId !== undefined && e.pointerId !== heroDrag.id) return;
            heroDrag.active = false;
            heroDrag.id = null;
            viewport.classList.remove('is-dragging');
            if (heroState.ctrl && heroState.ctrl.dragEnd) heroState.ctrl.dragEnd();
        }
        global.addEventListener('pointerup', endDrag, { passive: true });
        global.addEventListener('pointercancel', endDrag, { passive: true });
        global.addEventListener('blur', function () { endDrag(); });
    }

    function runHero(THREE, root) {
        ensureHeroController();
        var h = hero;
        if (!h || !h.viewport) return;
        var viewport = h.viewport;
        var session = global.GBSceneCore.acquireRenderer(THREE, viewport, viewport.clientHeight || 300, {
            host: root,
            antialias: true,
            toneMapping: true,
            exposure: 1.06,
            shadows: true
        });
        if (!session) {
            root.dataset.gkMounted = '0';
            setHeroState('fallback');
            return;
        }
        setHeroState('loading');

        var scene = new THREE.Scene();
        var camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
        var cameraDir = new THREE.Vector3(0.58, 0.54, 1).normalize();
        var cameraTarget = new THREE.Vector3(0, -0.10, 0);
        var fitRadius = 1.92;

        function fitCamera(w, hh) {
            var aspect = Math.max(0.45, w / Math.max(1, hh));
            camera.aspect = aspect;
            var halfV = (camera.fov * Math.PI / 180) / 2;
            var dist = Math.max(fitRadius / Math.tan(halfV), fitRadius / (Math.tan(halfV) * aspect));
            camera.position.copy(cameraDir).multiplyScalar(dist).add(cameraTarget);
            camera.lookAt(cameraTarget);
            camera.updateProjectionMatrix();
        }

        // Warm kiln studio lights
        scene.add(new THREE.HemisphereLight(0xfff0dc, 0x2e1a14, 1.05));

        var key = new THREE.DirectionalLight(0xfff1de, 3.1);
        key.position.set(-3.6, 5.6, 4.4);
        key.target.position.set(0, -0.1, 0);
        key.castShadow = true;
        var shadowRes = (session.w < 460 || (global.innerWidth || 1200) < 640) ? 512 : 1024;
        key.shadow.mapSize.set(shadowRes, shadowRes);
        key.shadow.camera.left = -3.2;
        key.shadow.camera.right = 3.2;
        key.shadow.camera.top = 3.2;
        key.shadow.camera.bottom = -3.2;
        key.shadow.camera.near = 1.5;
        key.shadow.camera.far = 18;
        key.shadow.bias = -0.0005;
        key.shadow.normalBias = 0.02;
        scene.add(key);
        scene.add(key.target);

        var rim = new THREE.DirectionalLight(0xff9a52, 1.7);
        rim.position.set(4.6, 2.4, -4.2);
        scene.add(rim);

        var fill = new THREE.DirectionalLight(0xffd7bd, 0.5);
        fill.position.set(-2.6, 1.0, 4.4);
        scene.add(fill);

        // Floor: warm light pool, soft contact shadow and a real shadow catcher
        var floorY = -0.62;
        function makeRadialTexture(size, stops) {
            var c = document.createElement('canvas');
            c.width = size;
            c.height = size;
            var ctx = c.getContext('2d');
            var g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
            for (var i = 0; i < stops.length; i++) g.addColorStop(stops[i][0], stops[i][1]);
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, size, size);
            var tex = new THREE.CanvasTexture(c);
            tex.colorSpace = THREE.SRGBColorSpace;
            return tex;
        }
        var poolTex = makeRadialTexture(256, [
            [0, 'rgba(255,196,134,0.50)'],
            [0.42, 'rgba(255,158,96,0.20)'],
            [1, 'rgba(255,140,80,0)']
        ]);
        var poolGeo = new THREE.CircleGeometry(3.4, 48);
        var poolMat = new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, depthWrite: false, toneMapped: false });
        var pool = new THREE.Mesh(poolGeo, poolMat);
        pool.rotation.x = -Math.PI / 2;
        pool.position.y = floorY - 0.02;
        scene.add(pool);

        var contactTex = makeRadialTexture(256, [
            [0, 'rgba(10,5,4,0.62)'],
            [0.42, 'rgba(10,5,4,0.38)'],
            [0.75, 'rgba(10,5,4,0.10)'],
            [1, 'rgba(10,5,4,0)']
        ]);
        var contactGeo = new THREE.PlaneGeometry(3.1, 2.5);
        var contactMat = new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false, toneMapped: false });
        var contact = new THREE.Mesh(contactGeo, contactMat);
        contact.rotation.x = -Math.PI / 2;
        contact.position.set(0.16, floorY - 0.012, -0.1);
        scene.add(contact);

        var shadowGeo = new THREE.PlaneGeometry(7, 7);
        var shadowMat = new THREE.ShadowMaterial({ opacity: 0.42 });
        var shadowFloor = new THREE.Mesh(shadowGeo, shadowMat);
        shadowFloor.rotation.x = -Math.PI / 2;
        shadowFloor.position.y = floorY;
        shadowFloor.receiveShadow = true;
        scene.add(shadowFloor);

        // Rig: tilt around world X -> yaw around Y -> brick
        var tiltGroup = new THREE.Group();
        var yawGroup = new THREE.Group();
        tiltGroup.add(yawGroup);
        scene.add(tiltGroup);

        var maxAniso = (session.renderer.capabilities && session.renderer.capabilities.getMaxAnisotropy)
            ? session.renderer.capabilities.getMaxAnisotropy() : 1;
        var brickApi = global.GBSceneCore.createHeroBrick(THREE, heroState.grade, { anisotropy: maxAniso });
        yawGroup.add(brickApi.mesh);

        var AUTO_SPEED = 0.17;
        var state = {
            yaw: -0.48, targetYaw: -0.48,
            pitch: 0.03, targetPitch: 0.03,
            pauseAuto: 0, pop: 0,
            dragging: false, t: 0, last: 0, hasLast: false, ready: false
        };
        yawGroup.rotation.y = state.yaw;
        tiltGroup.position.y = 0.04;

        function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

        var warmTimer1 = 0;
        var warmTimer2 = 0;
        var disposed = false;
        var disposables = [poolGeo, poolMat, poolTex, contactGeo, contactMat, contactTex, shadowGeo, shadowMat];

        function tick(now) {
            if (!session.visible || !session.renderer) { session.rafId = 0; return; }
            if (typeof now !== 'number') {
                now = (global.performance && global.performance.now) ? global.performance.now() : Date.now();
            }
            var dt = state.hasLast ? clamp((now - state.last) / 1000, 0.001, 0.05) : 0.016;
            state.last = now;
            state.hasLast = true;
            state.t += dt;

            if (!state.dragging) {
                if (state.pauseAuto > 0) state.pauseAuto = Math.max(0, state.pauseAuto - dt);
                else state.targetYaw += AUTO_SPEED * dt;
            } else {
                state.pauseAuto = 2.2;
            }
            var ease = 1 - Math.exp(-dt * 8.5);
            state.yaw += (state.targetYaw - state.yaw) * ease;
            state.pitch += (state.targetPitch - state.pitch) * ease;
            state.pop *= Math.exp(-dt * 6.5);

            yawGroup.rotation.y = state.yaw;
            tiltGroup.rotation.x = state.pitch + Math.sin(state.t * 0.6) * 0.012;
            tiltGroup.rotation.z = Math.sin(state.t * 0.45 + 0.8) * 0.007;
            var bob = Math.sin(state.t * 0.9) * 0.026;
            tiltGroup.position.y = 0.04 + bob;
            var sc = 1 - state.pop * 0.035;
            yawGroup.scale.set(sc, sc, sc);
            var cs = 1 - bob * 0.6;
            contact.scale.set(cs, cs, 1);

            session.renderer.render(scene, camera);
            if (!state.ready) {
                state.ready = true;
                setHeroState('ready');
            }
            session.rafId = global.requestAnimationFrame(tick);
        }

        session.onResize = function (w, hh) { fitCamera(w, hh); };
        session.onDispose = function () {
            disposed = true;
            if (warmTimer1) { clearTimeout(warmTimer1); warmTimer1 = 0; }
            if (warmTimer2) { clearTimeout(warmTimer2); warmTimer2 = 0; }
            try { brickApi.dispose(); } catch (_e) { /* ignore */ }
            for (var i = 0; i < disposables.length; i++) {
                try { disposables[i].dispose(); } catch (_e2) { /* ignore */ }
            }
            if (heroState.ctrl === ctrl) heroState.ctrl = null;
            setHeroState('fallback');
        };

        var ctrl = {
            setGrade: function (key) {
                brickApi.setGrade(key);
                state.pop = 1;
                state.targetYaw += 0.16;
                state.pauseAuto = 1.6;
            },
            rotate: function (dir) {
                state.targetYaw += dir * Math.PI / 4;
                state.pauseAuto = 2.6;
                state.pop = Math.max(state.pop, 0.3);
            },
            dragStart: function () {
                state.dragging = true;
            },
            dragMove: function (dx, dy) {
                state.targetYaw += dx * 0.0085;
                state.targetPitch = clamp(state.targetPitch + dy * 0.0045, -0.3, 0.42);
            },
            dragEnd: function () {
                state.dragging = false;
                state.pauseAuto = 2.2;
            }
        };
        heroState.ctrl = ctrl;

        // Honour a grade the visitor picked while the module was still loading
        brickApi.setGrade(heroState.grade);
        fitCamera(session.w, session.h);
        global.GBSceneCore.observeSession(session, tick, { threshold: 0.01 });
        tick();

        // Warm the other two grade textures after first paint for instant switching
        warmTimer1 = setTimeout(function () {
            if (disposed) return;
            brickApi.warm('awwal');
            warmTimer2 = setTimeout(function () {
                if (disposed) return;
                brickApi.warm('laal');
            }, 600);
        }, 900);
    }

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

    function runProduct(THREE, container) {
        var session = global.GBSceneCore.acquireRenderer(THREE, container, 200);
        if (!session) return;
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
        if (!session) return;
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
        if (!session) return;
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
        if (!session) return;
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
        if (!el || !global.GBSceneCore) return;
        var kind = el.getAttribute('data-3d-scene');
        if (el.dataset.gkMounted === '1') return;
        if (!global.GBSceneCore.canUse3D()) {
            if (kind === 'hero-brick') setHeroState('fallback');
            return;
        }
        el.dataset.gkMounted = '1';
        if (kind === 'hero-brick') {
            ensureHeroController();
            setHeroState('loading');
        }
        global.GBSceneCore.loadThree().then(function (THREE) {
            if (!THREE) throw new Error('Three.js module unavailable');
            if (kind === 'hero-brick') runHero(THREE, el);
            else if (kind === 'product-brick') runProduct(THREE, el);
            else if (kind === 'wall') runWall(THREE, el);
            else if (kind === 'process') runProcess(THREE, el);
            else if (kind === 'trolley') runTrolley(THREE, el);
        }).catch(function () {
            try { global.GBSceneCore.disposeActive(); } catch (_e) { /* ignore */ }
            el.dataset.gkMounted = '0';
            if (kind === 'hero-brick') {
                heroState.ctrl = null;
                setHeroState('fallback');
            }
        });
    }

    function boot() {
        ensureHeroController();
        var targets = document.querySelectorAll('[data-3d-scene]');
        if (!targets.length || !global.GBSceneCore) {
            if (hero) setHeroState('fallback');
            return;
        }
        if (!global.GBSceneCore.canUse3D()) {
            targets.forEach(function (el) {
                if (el.getAttribute('data-3d-scene') === 'hero-brick') setHeroState('fallback');
            });
            return;
        }
        if (!('IntersectionObserver' in global)) {
            targets.forEach(mountScene);
            return;
        }
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                mountScene(entry.target);
            });
        }, { rootMargin: '160px', threshold: 0.02 });
        targets.forEach(function (el) { io.observe(el); });
    }

    global.Gurukripa3D = {
        mount: mountScene,
        dispose: function () {
            if (global.GBSceneCore) global.GBSceneCore.disposeActive({ keepHero: true });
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
