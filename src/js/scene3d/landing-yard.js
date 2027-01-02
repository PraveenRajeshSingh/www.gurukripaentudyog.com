/*
   src/js/scene3d/landing-yard.js - Scene 2: stylised 3D kiln yard

   A small, low-poly diorama with the five areas the landing page talks
   about: clay, moulding, drying, kiln and loading. It only uses simple
   primitives and one InstancedMesh for every brick, so phones keep a low
   draw-call count. The landing controller flies the camera from area to
   area as the visitor scrolls and projects the area anchors to HTML pins.

   Exposed as window.GBLandingYard.create(THREE, options) -> {
     scene, camera, anchors,
     resize(width, height, mobile),
     update(progress, time),          // progress 0..1 across the whole pin
     dispose()
   }
*/
(function (global) {
    'use strict';

    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
    function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }

    global.GBLandingYard = {
        create: function (THREE, options) {
            options = options || {};
            var steps = options.steps || 5;
            var heroEnd = typeof options.heroEnd === 'number' ? options.heroEnd : 0.34;
            var shadows = !!options.shadows;

            var scene = new THREE.Scene();
            scene.fog = new THREE.Fog(0xf3e3cc, 42, 88);
            var camera = new THREE.PerspectiveCamera(34, 1, 0.1, 140);

            var disposables = [];
            function track(x) { disposables.push(x); return x; }
            function geo(g) { return track(g); }
            function mat(color, opts) {
                var m = new THREE.MeshStandardMaterial({
                    color: color,
                    roughness: (opts && opts.roughness) != null ? opts.roughness : 0.9,
                    metalness: (opts && opts.metalness) || 0,
                    flatShading: !!(opts && opts.flat)
                });
                return track(m);
            }
            function add(mesh, opts) {
                opts = opts || {};
                mesh.castShadow = shadows && opts.cast !== false;
                mesh.receiveShadow = shadows && opts.receive !== false;
                scene.add(mesh);
                return mesh;
            }
            function box(w, h, d, material, x, y, z, o) {
                var m = new THREE.Mesh(geo(new THREE.BoxGeometry(w, h, d)), material);
                m.position.set(x, y, z);
                if (o) {
                    if (o.ry) m.rotation.y = o.ry;
                    if (o.rx) m.rotation.x = o.rx;
                    if (o.rz) m.rotation.z = o.rz;
                }
                return add(m, o);
            }
            function cyl(rTop, rBot, h, seg, material, x, y, z, o) {
                var m = new THREE.Mesh(geo(new THREE.CylinderGeometry(rTop, rBot, h, seg)), material);
                m.position.set(x, y, z);
                if (o) {
                    if (o.ry) m.rotation.y = o.ry;
                    if (o.rx) m.rotation.x = o.rx;
                    if (o.rz) m.rotation.z = o.rz;
                }
                return add(m, o);
            }

            // ── Lights (warm late-afternoon sun) ────────────────────────
            scene.add(new THREE.HemisphereLight(0xfff2e0, 0x8c5a3a, 1.05));
            var sun = new THREE.DirectionalLight(0xffe2b8, 2.35);
            sun.position.set(-7.5, 11.5, 8.5);
            if (shadows) {
                sun.castShadow = true;
                var mapSize = (options.shadowMap || 1024);
                sun.shadow.mapSize.set(mapSize, mapSize);
                sun.shadow.camera.left = -13;
                sun.shadow.camera.right = 13;
                sun.shadow.camera.top = 11;
                sun.shadow.camera.bottom = -11;
                sun.shadow.camera.near = 1;
                sun.shadow.camera.far = 36;
                sun.shadow.bias = -0.0006;
                sun.shadow.normalBias = 0.03;
            }
            scene.add(sun);
            scene.add(sun.target);
            sun.target.position.set(0, 0, 0);

            var fill = new THREE.DirectionalLight(0xffcfa6, 0.55);
            fill.position.set(8, 5, 7);
            scene.add(fill);
            var kilnGlow = new THREE.PointLight(0xff8a3a, 2.2, 5.5, 2);
            kilnGlow.position.set(4.6, 0.9, 0.35);
            scene.add(kilnGlow);

            // ── Materials ──────────────────────────────────────────────
            var mBase = mat(0xf0e0c6, { roughness: 1 });
            var mPad = mat(0xe2c79e, { roughness: 1 });
            var mPath = mat(0xd2b085, { roughness: 1 });
            var mHills = mat(0xecd8ba, { roughness: 1 });
            var mClayBed = mat(0x6c4a38, { roughness: 1 });
            var mClay = mat(0x80573f, { roughness: 1 });
            var mClayLight = mat(0x94664a, { roughness: 1 });
            var mWood = mat(0x8d6038, { roughness: 0.85 });
            var mWoodDark = mat(0x6a4629, { roughness: 0.85 });
            var mRoof = mat(0xb04b2d, { roughness: 0.85 });
            var mKiln = mat(0xa84a29, { roughness: 0.88, flat: true });
            var mKilnBase = mat(0x8a4a3a, { roughness: 0.95 });
            var mChimney = mat(0xb9a58c, { roughness: 0.95 });
            var mChimneyBand = mat(0x99856f, { roughness: 0.95 });
            var mDark = mat(0x2a1810, { roughness: 1 });
            var mEmber = track(new THREE.MeshBasicMaterial({ color: 0xff9a3c, toneMapped: false }));
            var mTruckCab = mat(0xf1dfc3, { roughness: 0.7 });
            var mTruckBed = mat(0xab4b2b, { roughness: 0.8 });
            var mChassis = mat(0x4a3830, { roughness: 0.9 });
            var mTyre = mat(0x2c2420, { roughness: 1 });
            var mGlass = mat(0x7c9aa6, { roughness: 0.3, metalness: 0.1 });
            var mTrunk = mat(0x6d492c, { roughness: 1 });
            var mLeafA = mat(0x77864f, { roughness: 1, flat: true });
            var mLeafB = mat(0x8e9a5a, { roughness: 1, flat: true });

            // ── Ground: a layered diorama slab on a warm plane ─────────
            var plane = new THREE.Mesh(geo(new THREE.PlaneGeometry(90, 60)), mBase);
            plane.rotation.x = -Math.PI / 2;
            plane.position.set(0, -0.5, -8);
            add(plane, { cast: false });
            box(21.5, 0.5, 12.5, mPad, 0, -0.25, 0, { cast: false });

            // Dirt path linking the areas
            function path(x1, z1, x2, z2) {
                var dx = x2 - x1, dz = z2 - z1;
                var len = Math.sqrt(dx * dx + dz * dz);
                box(len + 0.5, 0.03, 0.95, mPath, (x1 + x2) / 2, 0.015, (z1 + z2) / 2, {
                    ry: -Math.atan2(dz, dx), cast: false
                });
            }
            path(-6.4, 2.25, -2.6, 1.3);
            path(-2.5, 1.1, 1.2, -0.1);
            path(1.2, 0.0, 4.45, -1.05);
            path(4.6, -0.6, 6.2, 1.45);

            // Soft contact blobs when real shadows are off (phones)
            var blobTex = null;
            if (!shadows) {
                var bc = document.createElement('canvas');
                bc.width = 128;
                bc.height = 128;
                var bctx = bc.getContext('2d');
                var bg = bctx.createRadialGradient(64, 64, 4, 64, 64, 62);
                bg.addColorStop(0, 'rgba(70,38,20,0.42)');
                bg.addColorStop(0.55, 'rgba(70,38,20,0.20)');
                bg.addColorStop(1, 'rgba(70,38,20,0)');
                bctx.fillStyle = bg;
                bctx.fillRect(0, 0, 128, 128);
                blobTex = track(new THREE.CanvasTexture(bc));
            }
            var blobGeo = blobTex ? geo(new THREE.PlaneGeometry(1, 1)) : null;
            function blob(x, z, w, d, opacity) {
                if (!blobTex) return;
                var m = new THREE.Mesh(blobGeo, track(new THREE.MeshBasicMaterial({
                    map: blobTex, transparent: true, opacity: opacity || 0.6, depthWrite: false, toneMapped: false
                })));
                m.rotation.x = -Math.PI / 2;
                m.position.set(x, 0.022, z);
                m.scale.set(w, d, 1);
                scene.add(m);
            }

            // ── Bricks: one InstancedMesh for the whole yard ───────────
            var BRICK_L = 0.64, BRICK_H = 0.288, BRICK_D = 0.42;
            var brickList = [];
            function brick(x, y, z, ry, color) {
                brickList.push({ x: x, y: y, z: z, ry: ry || 0, c: color || 0xb5542f });
            }
            function brickBlock(cx, cz, cols, rows, layers, y0, color) {
                var sx = BRICK_L + 0.025, sz = BRICK_D + 0.025, sy = 0.298;
                for (var l = 0; l < layers; l++) {
                    for (var r = 0; r < rows; r++) {
                        for (var c = 0; c < cols; c++) {
                            brick(
                                cx + (c - (cols - 1) / 2) * sx,
                                y0 + BRICK_H / 2 + l * sy,
                                cz + (r - (rows - 1) / 2) * sz,
                                0,
                                (l % 2 === 0) ? color : (color === 0x8e4a30 ? 0x8e4a30 : 0xaa4c2b)
                            );
                        }
                    }
                }
            }

            // 1 ── Clay area (left)
            var CLAY_X = -6.4, CLAY_Z = 2.25;
            cyl(1.62, 1.62, 0.05, 22, mClayBed, CLAY_X, 0.035, CLAY_Z, { cast: false });
            var moundGeo = geo(new THREE.SphereGeometry(1, 14, 10));
            function mound(x, z, r, sx, sy, sz, material) {
                var m = new THREE.Mesh(moundGeo, material || mClay);
                m.position.set(x, r * sy * 0.86, z);
                m.scale.set(r * sx, r * sy, r * sz);
                return add(m);
            }
            mound(-7.25, 2.6, 0.82, 1.15, 0.62, 0.95, mClay);
            mound(-5.72, 1.62, 0.62, 1.2, 0.66, 1.0, mClayLight);
            mound(-6.12, 2.95, 0.56, 1.25, 0.64, 0.96, mClay);
            mound(-7.02, 1.6, 0.46, 1.2, 0.62, 1.0, mClayLight);
            blob(CLAY_X, CLAY_Z, 3.6, 2.9, 0.55);

            // 2 ── Moulding area (table + mould frame + small stack)
            var MOLD_X = -2.55, MOLD_Z = 1.2;
            box(2.55, 0.12, 1.05, mWood, MOLD_X, 0.94, MOLD_Z, {});
            [[-1.13, -0.4], [-1.13, 0.4], [1.13, -0.4], [1.13, 0.4]].forEach(function (o) {
                box(0.12, 0.88, 0.12, mWoodDark, MOLD_X + o[0], 0.44, MOLD_Z + o[1], {});
            });
            // wet bricks on the table
            brickBlock(MOLD_X - 0.28, MOLD_Z, 3, 2, 1, 1.0, 0x8e4a30);
            // wooden mould frame
            var FRAME_X = MOLD_X + 0.83, FRAME_Z = MOLD_Z, FRAME_Y = 1.075;
            box(0.76, 0.15, 0.05, mWoodDark, FRAME_X, FRAME_Y, FRAME_Z - 0.24, {});
            box(0.76, 0.15, 0.05, mWoodDark, FRAME_X, FRAME_Y, FRAME_Z + 0.24, {});
            box(0.05, 0.15, 0.43, mWoodDark, FRAME_X - 0.36, FRAME_Y, FRAME_Z, {});
            box(0.05, 0.15, 0.43, mWoodDark, FRAME_X + 0.36, FRAME_Y, FRAME_Z, {});
            // pallet of moulded bricks beside the table
            box(1.15, 0.1, 0.82, mWood, -1.1, 0.05, 2.42, {});
            brickBlock(-1.1, 2.42, 2, 2, 2, 0.1, 0xb85a36);
            blob(MOLD_X, MOLD_Z, 3.3, 2.0, 0.5);
            blob(-1.1, 2.42, 1.8, 1.4, 0.5);

            // 3 ── Drying area (open shed with rows of stacked bricks)
            var DRY_X = 1.2, DRY_Z = -0.25;
            var postGeo = geo(new THREE.BoxGeometry(0.1, 1.72, 0.1));
            [[-1.5, -1.0], [-1.5, 1.0], [1.5, -1.0], [1.5, 1.0]].forEach(function (o) {
                var p = new THREE.Mesh(postGeo, mWoodDark);
                p.position.set(DRY_X + o[0], 0.86, DRY_Z + o[1]);
                add(p);
            });
            box(3.55, 0.1, 2.45, mRoof, DRY_X, 1.78, DRY_Z, { rz: -0.1 });
            box(3.55, 0.08, 0.12, mWoodDark, DRY_X, 1.68, DRY_Z - 0.98, { rz: -0.1 });
            for (var dx = -1; dx <= 1; dx++) {
                for (var dz = -1; dz <= 1; dz += 2) {
                    brickBlock(DRY_X + dx * 1.05, DRY_Z + dz * 0.55, 1, 1, 4, 0, ((dx + dz) % 2 === 0) ? 0xb85a36 : 0xb0522f);
                }
            }
            // low drying rows in the open beside the shed
            brickBlock(DRY_X - 2.35, DRY_Z + 0.6, 2, 1, 2, 0, 0xb85a36);
            blob(DRY_X, DRY_Z, 5.0, 3.6, 0.55);

            // 4 ── Kiln (tapered body, chimney, glowing mouth, brick stack)
            var KILN_X = 4.6, KILN_Z = -1.6;
            cyl(1.95, 2.05, 0.28, 18, mKilnBase, KILN_X, 0.14, KILN_Z, {});
            cyl(1.18, 1.56, 2.3, 14, mKiln, KILN_X, 0.28 + 1.15, KILN_Z, {});
            cyl(0.74, 1.18, 0.52, 14, mKiln, KILN_X, 2.58 + 0.26, KILN_Z, {});
            cyl(0.58, 0.72, 0.24, 14, mKilnBase, KILN_X, 3.1 + 0.12, KILN_Z, {});
            // chimney beside the kiln
            var CH_X = KILN_X + 1.05, CH_Z = KILN_Z - 0.72;
            cyl(0.26, 0.4, 3.1, 10, mChimney, CH_X, 1.55, CH_Z, {});
            cyl(0.33, 0.35, 0.12, 10, mChimneyBand, CH_X, 1.35, CH_Z, {});
            cyl(0.31, 0.32, 0.12, 10, mChimneyBand, CH_X, 2.25, CH_Z, {});
            cyl(0.29, 0.3, 0.12, 10, mChimneyBand, CH_X, 2.85, CH_Z, {});
            // mouth: dark opening + ember glow + little hood
            box(0.78, 1.02, 0.26, mDark, KILN_X, 0.82, KILN_Z + 1.4, { cast: false });
            box(0.44, 0.44, 0.06, mEmber, KILN_X, 0.62, KILN_Z + 1.565, { cast: false });
            box(1.02, 0.14, 0.34, mKilnBase, KILN_X, 1.4, KILN_Z + 1.4, {});
            // stack of unfired bricks waiting near the kiln
            box(1.25, 0.08, 0.9, mWood, KILN_X - 1.85, 0.04, KILN_Z + 1.75, {});
            brickBlock(KILN_X - 1.85, KILN_Z + 1.75, 2, 2, 2, 0.08, 0xa64c2c);
            blob(KILN_X, KILN_Z, 5.2, 4.2, 0.62);

            // 5 ── Loading area (truck + pallets of fired bricks)
            var LOAD_X = 6.6, LOAD_Z = 2.05;
            var TR_X = 6.72, TR_Z = 1.42;
            box(3.3, 0.14, 0.78, mChassis, TR_X + 0.1, 0.44, TR_Z, {});
            box(2.38, 0.16, 1.12, mTruckBed, TR_X - 0.2, 0.76, TR_Z, {});
            box(2.38, 0.26, 0.07, mTruckBed, TR_X - 0.2, 0.97, TR_Z - 0.53, {});
            box(2.38, 0.26, 0.07, mTruckBed, TR_X - 0.2, 0.97, TR_Z + 0.53, {});
            box(0.07, 0.26, 1.12, mTruckBed, TR_X - 1.39, 0.97, TR_Z, {});
            box(0.86, 0.88, 1.02, mTruckCab, TR_X + 1.34, 1.07, TR_Z, {});
            box(0.44, 0.3, 0.03, mGlass, TR_X + 1.35, 1.28, TR_Z + 0.52, { cast: false });
            box(0.44, 0.3, 0.03, mGlass, TR_X + 1.35, 1.28, TR_Z - 0.52, { cast: false });
            box(0.04, 0.32, 0.8, mGlass, TR_X + 1.78, 1.3, TR_Z, { cast: false });
            var wheelGeo = geo(new THREE.CylinderGeometry(0.29, 0.29, 0.2, 14));
            [[-0.88, -0.5], [-0.88, 0.5], [1.26, -0.5], [1.26, 0.5]].forEach(function (w) {
                var wh = new THREE.Mesh(wheelGeo, mTyre);
                wh.rotation.x = Math.PI / 2;
                wh.position.set(TR_X + w[0], 0.29, TR_Z + w[1]);
                add(wh);
            });
            // loaded bricks on the truck bed
            brickBlock(TR_X - 0.22, TR_Z, 3, 2, 2, 0.84, 0xb5542f);
            // waiting pallets beside the truck
            box(1.15, 0.1, 0.82, mWood, 5.55, 0.05, 2.95, {});
            brickBlock(5.55, 2.95, 2, 2, 3, 0.1, 0xb0522f);
            box(1.15, 0.1, 0.82, mWood, 6.85, 0.05, 2.95, {});
            brickBlock(6.85, 2.95, 2, 2, 2, 0.1, 0xb85a36);
            blob(6.7, 2.2, 4.4, 3.2, 0.55);

            // ── Trees, hills for depth and yard scale ──────────────────
            function tree(x, z, s, alt) {
                cyl(0.13 * s, 0.2 * s, 1.0 * s, 6, mTrunk, x, 0.5 * s, z, {});
                var leafA = new THREE.Mesh(geo(new THREE.IcosahedronGeometry(0.8 * s, 0)), alt ? mLeafB : mLeafA);
                leafA.position.set(x, 1.55 * s, z);
                leafA.scale.set(1, 1.12, 1);
                add(leafA);
                var leafB = new THREE.Mesh(leafA.geometry, alt ? mLeafA : mLeafB);
                leafB.position.set(x + 0.42 * s, 1.2 * s, z + 0.18 * s);
                leafB.scale.set(0.66, 0.72, 0.66);
                add(leafB);
            }
            tree(-9.6, -4.4, 1.05, false);
            tree(-4.6, -5.2, 1.15, true);
            tree(0.2, -5.5, 1.0, false);
            tree(4.7, -5.8, 1.1, true);
            tree(9.4, -4.5, 1.05, false);
            tree(10.1, -0.9, 0.85, true);
            blob(-9.6, -4.4, 2.0, 1.6, 0.45);
            blob(-4.6, -5.2, 2.3, 1.8, 0.45);
            blob(0.2, -5.5, 1.9, 1.5, 0.45);
            blob(9.4, -4.5, 2.2, 1.7, 0.45);

            var hillGeo = geo(new THREE.SphereGeometry(1, 14, 8));
            [[-10, -14, 10, 3.4, 5], [4, -17, 13, 4.2, 6], [16, -13, 9, 3.0, 5]].forEach(function (h) {
                var hill = new THREE.Mesh(hillGeo, mHills);
                hill.position.set(h[0], -0.6, h[1]);
                hill.scale.set(h[2], h[3], h[4]);
                add(hill, { cast: false, receive: false });
            });

            // ── Build the instanced bricks ─────────────────────────────
            var brickGeo = geo(new THREE.BoxGeometry(1, 1, 1));
            var brickMat = track(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88, metalness: 0 }));
            var inst = new THREE.InstancedMesh(brickGeo, brickMat, brickList.length);
            var dummy = new THREE.Object3D();
            var color = new THREE.Color();
            for (var bi = 0; bi < brickList.length; bi++) {
                var b = brickList[bi];
                dummy.position.set(b.x, b.y, b.z);
                dummy.rotation.set(0, b.ry, 0);
                dummy.scale.set(BRICK_L * 0.965, BRICK_H * 0.95, BRICK_D * 0.965);
                dummy.updateMatrix();
                inst.setMatrixAt(bi, dummy.matrix);
                color.setHex(b.c);
                var v = 0.88 + ((bi * 37) % 19) / 100;
                color.multiplyScalar(v);
                inst.setColorAt(bi, color);
            }
            inst.instanceMatrix.needsUpdate = true;
            if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
            inst.castShadow = shadows;
            inst.receiveShadow = shadows;
            inst.frustumCulled = false;
            scene.add(inst);

            // ── Camera poses ───────────────────────────────────────────
            function pose(px, py, pz, lx, ly, lz, mScale) {
                return {
                    pos: new THREE.Vector3(px, py, pz),
                    look: new THREE.Vector3(lx, ly, lz),
                    mScale: mScale || 1
                };
            }
            var overview = pose(0.4, 12.5, 17.6, 0.3, 0.0, 0.3, 2.0);
            var areaPoses = [
                pose(-7.0, 4.6, 10.2, -6.3, 0.55, 2.25, 1.14),   // 1 Clay
                pose(-3.2, 4.6, 10.2, -2.5, 0.8, 1.2, 1.14),     // 2 Moulding
                pose(1.2, 6.0, 11.4, 1.2, 0.85, -0.25, 1.12),    // 3 Drying
                pose(5.5, 6.6, 9.4, 4.75, 1.65, -1.45, 1.16),    // 4 Kiln
                pose(7.9, 5.0, 11.9, 6.5, 0.85, 2.0, 1.16)       // 5 Loading
            ];

            var anchors = [
                new THREE.Vector3(CLAY_X, 1.75, CLAY_Z),
                new THREE.Vector3(-2.55, 2.0, 1.2),
                new THREE.Vector3(DRY_X, 2.45, DRY_Z),
                new THREE.Vector3(4.7, 3.42, KILN_Z - 0.1),
                new THREE.Vector3(6.55, 2.15, 2.1)
            ];

            var view = { w: 1, h: 1, mobile: false };
            var camPos = new THREE.Vector3();
            var camLook = new THREE.Vector3();
            var rel = new THREE.Vector3();

            function applyViewOffset() {
                var w = view.w, h = view.h;
                if (view.mobile) {
                    if (w > h * 1.15) {
                        // Short landscape phones: shift the diorama left, the
                        // note card sits on the right half of the screen.
                        camera.setViewOffset(w, h, 0.12 * w, 0, w, h);
                    } else {
                        // Centre the diorama in the band between the heading and the bottom card.
                        camera.setViewOffset(w, h, 0, 0.04 * h, w, h);
                    }
                } else {
                    // Leave the left side for the heading and the note card.
                    camera.setViewOffset(w, h, -0.105 * w, 0.045 * h, w, h);
                }
            }

            function resize(w, h, mobile) {
                view.w = Math.max(1, w);
                view.h = Math.max(1, h);
                view.mobile = !!mobile;
                camera.aspect = view.w / view.h;
                camera.fov = view.mobile ? 40 : 34;
                applyViewOffset();
                camera.updateProjectionMatrix();
            }

            function update(progress, time) {
                var mp = clamp((progress - heroEnd) / (1 - heroEnd), 0, 1);
                var u = mp * steps;
                var idx = Math.min(steps - 1, Math.floor(u));
                var f = u - idx;
                var from, to, s;
                if (idx === 0 && f < 0.22) {
                    from = overview;
                    to = areaPoses[0];
                    s = smooth(f / 0.22);
                } else if (idx < steps - 1 && f > 0.76) {
                    from = areaPoses[idx];
                    to = areaPoses[idx + 1];
                    s = smooth((f - 0.76) / 0.24);
                } else {
                    from = areaPoses[idx];
                    to = from;
                    s = 0;
                }
                camPos.lerpVectors(from.pos, to.pos, s);
                camLook.lerpVectors(from.look, to.look, s);

                // Gentle hold drift so a paused scroll still feels alive
                camPos.x += Math.sin(time * 0.33 + 0.6) * 0.06;
                camPos.y += Math.sin(time * 0.41) * 0.03;
                camLook.y += Math.sin(time * 0.5 + 1.1) * 0.014;

                var mScale = from.mScale + (to.mScale - from.mScale) * s;
                var dist = view.mobile ? mScale * 1.14 : 1;
                rel.copy(camPos).sub(camLook);
                camera.position.copy(camLook).addScaledVector(rel, dist);
                camera.lookAt(camLook);
                camera.updateMatrixWorld();
            }

            function dispose() {
                try { inst.dispose(); } catch (_e) { /* ignore */ }
                for (var i = 0; i < disposables.length; i++) {
                    try { disposables[i].dispose(); } catch (_e2) { /* ignore */ }
                }
                disposables.length = 0;
                scene.clear();
            }

            return {
                scene: scene,
                camera: camera,
                anchors: anchors,
                resize: resize,
                update: update,
                dispose: dispose
            };
        }
    };
})(window);
