/*
   src/js/scene3d/landing-hero.js - Scene 1: the single hero brick

   One 9 x 4.5 x 3 in clay brick (shared generator in core.js, so the SHIV
   stamp and clay surface stay identical to the rest of the site) resting
   in warm studio light. Scroll turns it around and eases the camera in;
   everything else in the scene is a floor pool, contact shadow and lights.

   Exposed as window.GBLandingHero.create(THREE, options) -> {
     scene, camera,
     resize(width, height, mobile),
     update(heroProgress, time, renderer),   // heroProgress 0..1
     dispose()
   }
*/
(function (global) {
    'use strict';

    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

    function radialTexture(THREE, size, stops) {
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

    global.GBLandingHero = {
        create: function (THREE, options) {
            options = options || {};
            var shadows = !!options.shadows;
            var core = global.GBSceneCore;

            var scene = new THREE.Scene();
            var camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
            var cameraDir = new THREE.Vector3(0.3, 0.52, 1).normalize();
            var cameraTarget = new THREE.Vector3(0, -0.08, 0);
            var fitRadius = 1.72;

            // ── Warm kiln-studio lighting ──────────────────────────────
            scene.add(new THREE.HemisphereLight(0xfff0dc, 0x5c3b29, 1.0));

            var key = new THREE.DirectionalLight(0xfff1de, 3.0);
            key.position.set(-3.6, 5.6, 4.4);
            key.target.position.set(0, -0.08, 0);
            if (shadows) {
                key.castShadow = true;
                key.shadow.mapSize.set(1024, 1024);
                key.shadow.camera.left = -3.4;
                key.shadow.camera.right = 3.4;
                key.shadow.camera.top = 3.4;
                key.shadow.camera.bottom = -3.4;
                key.shadow.camera.near = 1.5;
                key.shadow.camera.far = 18;
                key.shadow.bias = -0.0005;
                key.shadow.normalBias = 0.02;
            }
            scene.add(key);
            scene.add(key.target);

            var rim = new THREE.DirectionalLight(0xff9a52, 1.65);
            rim.position.set(4.6, 2.4, -4.2);
            scene.add(rim);

            var fill = new THREE.DirectionalLight(0xffd7bd, 0.5);
            fill.position.set(-2.6, 1.0, 4.4);
            scene.add(fill);

            // ── Floor light pool + soft contact shadow ─────────────────
            var floorY = -0.43;
            var disposables = [];

            var poolTex = radialTexture(THREE, 256, [
                [0, 'rgba(255,196,134,0.55)'],
                [0.42, 'rgba(255,158,96,0.22)'],
                [1, 'rgba(255,140,80,0)']
            ]);
            var poolGeo = new THREE.CircleGeometry(3.6, 44);
            var poolMat = new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, depthWrite: false, toneMapped: false });
            var pool = new THREE.Mesh(poolGeo, poolMat);
            pool.rotation.x = -Math.PI / 2;
            pool.position.y = floorY - 0.02;
            scene.add(pool);
            disposables.push(poolTex, poolGeo, poolMat);

            var contactTex = radialTexture(THREE, 256, [
                [0, 'rgba(10,5,4,0.6)'],
                [0.42, 'rgba(10,5,4,0.36)'],
                [0.75, 'rgba(10,5,4,0.1)'],
                [1, 'rgba(10,5,4,0)']
            ]);
            var contactGeo = new THREE.PlaneGeometry(3.3, 2.4);
            var contactMat = new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false, toneMapped: false });
            var contact = new THREE.Mesh(contactGeo, contactMat);
            contact.rotation.x = -Math.PI / 2;
            contact.position.set(0.24, floorY - 0.012, -0.16);
            scene.add(contact);
            disposables.push(contactTex, contactGeo, contactMat);

            if (shadows) {
                var shadowGeo = new THREE.PlaneGeometry(8, 8);
                var shadowMat = new THREE.ShadowMaterial({ opacity: 0.36 });
                var shadowFloor = new THREE.Mesh(shadowGeo, shadowMat);
                shadowFloor.rotation.x = -Math.PI / 2;
                shadowFloor.position.y = floorY;
                shadowFloor.receiveShadow = true;
                scene.add(shadowFloor);
                disposables.push(shadowGeo, shadowMat);
            }

            // ── Brick rig: tilt -> yaw -> brick ────────────────────────
            var tiltGroup = new THREE.Group();
            var yawGroup = new THREE.Group();
            tiltGroup.add(yawGroup);
            scene.add(tiltGroup);

            var maxAniso = options.maxAniso || 1;
            var brickApi = core.createHeroBrick(THREE, options.grade || 'shiv', { anisotropy: maxAniso });
            yawGroup.add(brickApi.mesh);

            // ── Camera fit + optional composition shift ────────────────
            var view = { w: 1, h: 1, mobile: false };
            var baseDist = 8;

            function fitCamera(w, h, mobile) {
                var aspect = Math.max(0.42, w / Math.max(1, h));
                var halfV = (camera.fov * Math.PI / 180) / 2;
                var tanV = Math.tan(halfV);
                baseDist = Math.max(fitRadius / tanV, fitRadius / (tanV * aspect));
                camera.aspect = aspect;
                if (mobile && view.w > view.h * 1.15) {
                    // Landscape phones: brick sits to the right of the copy column.
                    camera.setViewOffset(view.w, view.h, -0.155 * view.w, 0.02 * view.h, view.w, view.h);
                } else if (mobile) {
                    // Brick sits in the open band under the headline.
                    camera.setViewOffset(w, h, 0, -0.155 * h, w, h);
                } else {
                    // Brick sits to the right of the headline column.
                    camera.setViewOffset(w, h, -0.155 * w, 0.015 * h, w, h);
                }
                camera.updateProjectionMatrix();
            }

            function resize(w, h, mobile) {
                view.w = Math.max(1, w);
                view.h = Math.max(1, h);
                view.mobile = !!mobile;
                fitCamera(view.w, view.h, view.mobile);
            }

            function update(hp, time, renderer) {
                hp = clamp(hp, 0, 1);

                // Scrub: one slow turn plus a soft push-in
                yawGroup.rotation.y = -0.58 + hp * Math.PI * 2.38;
                tiltGroup.rotation.x = 0.05 + Math.sin(time * 0.85) * 0.011 - hp * 0.03;
                tiltGroup.rotation.z = Math.sin(time * 0.6 + 0.7) * 0.008;
                var bob = Math.sin(time * 1.05) * 0.017;
                tiltGroup.position.y = 0.005 + bob;
                var cs = 1 - bob * 0.7;
                contact.scale.set(cs, 1, 1);

                var zoom = 1.16 - 0.19 * hp;
                camera.position.copy(cameraDir).multiplyScalar(baseDist * zoom).add(cameraTarget);
                camera.lookAt(cameraTarget);
                camera.updateMatrixWorld();
                renderer.render(scene, camera);
            }

            function dispose() {
                try { brickApi.dispose(); } catch (_e) { /* ignore */ }
                for (var i = 0; i < disposables.length; i++) {
                    try { disposables[i].dispose(); } catch (_e2) { /* ignore */ }
                }
                disposables.length = 0;
                scene.clear();
            }

            return {
                scene: scene,
                camera: camera,
                resize: resize,
                update: update,
                dispose: dispose
            };
        }
    };
})(window);
