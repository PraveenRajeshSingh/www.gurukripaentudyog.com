const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

function runBuild(extraEnv) {
    const env = { ...process.env };
    delete env.GOOGLE_MAPS_API_KEY;
    Object.assign(env, extraEnv || {});
    return spawnSync(process.execPath, ['scripts/build.js'], { cwd: ROOT, env, encoding: 'utf8' });
}

function metaContent(html) {
    const m = html.match(/<meta\s+name="google-maps-api-key"\s+content="([^"]*)"/i);
    return m ? m[1] : null;
}

describe('Live Google Maps photo gallery', () => {
    test('API key is injected only at build time and is empty when unset', () => {
        const head = read('src/pages/partials/head.html');
        assert.ok(head.includes('name="google-maps-api-key"'));
        assert.ok(head.includes('content="{{GOOGLE_MAPS_API_KEY}}"'));
        assert.ok(!/AIza[0-9A-Za-z_-]{35}/.test(head), 'partial must never contain a real key');

        try {
            const empty = runBuild({});
            assert.equal(empty.status, 0, empty.stderr);
            let index = read('index.html');
            assert.equal(metaContent(index), '');
            assert.ok(!/AIza[0-9A-Za-z_-]{35}/.test(index), 'default build must not contain a key');

            const keyed = runBuild({ GOOGLE_MAPS_API_KEY: 'test-key-123&"<x>' });
            assert.equal(keyed.status, 0, keyed.stderr);
            assert.ok(!keyed.stdout.includes('test-key-123'), 'build output must not print the key');
            index = read('index.html');
            assert.equal(metaContent(index), 'test-key-123&amp;&quot;&lt;x&gt;');
            assert.ok(!read('src/pages/partials/head.html').includes('test-key-123'));
        } finally {
            runBuild({});
        }
        assert.equal(metaContent(read('index.html')), '');
    });

    test('gallery uses the official Maps JavaScript API + Places API (New) live only', () => {
        const js = read('src/js/google-gallery.js');
        assert.ok(js.includes("PLACE_ID = 'ChIJHxSgC7gvkDkRQQdMNGsxg4M'"));
        assert.ok(js.includes("PLACE_LINK = 'https://maps.app.goo.gl/9CujHsBqmR2Fcc2MA?g_st=ac'"));
        assert.ok(js.includes('https://maps.googleapis.com/maps/api/js'));
        assert.ok(js.includes('libraries=places'));
        assert.ok(js.includes('loading=async'));
        assert.ok(js.includes("importLibrary('places')"));
        assert.ok(js.includes('new placesLib.Place({ id: PLACE_ID })'));
        assert.ok(js.includes("fetchFields({ fields: ['photos', 'displayName'] })"));
        assert.ok(js.includes('photo.getURI('));
        assert.ok(js.includes('authorAttributions'));
        assert.ok(js.includes('displayName'));
        assert.ok(js.includes("https://cloud.google.com/maps-platform/terms"));
        assert.ok(js.includes("https://policies.google.com/privacy"));

        // Photos must stay live Google URLs: no manual fetch/download/persistence.
        assert.ok(!/\bfetch\s*\(/.test(js));
        assert.ok(!/XMLHttpRequest/.test(js));
        assert.ok(!/localStorage|sessionStorage|indexedDB|caches\./.test(js));
        assert.ok(!/createObjectURL|\.blob\(/.test(js));
        assert.ok(!/\bdownload\s*=/.test(js));

        // Loads only when the gallery scrolls into view.
        assert.ok(js.includes('IntersectionObserver'));
        assert.ok(js.includes("rootMargin: '0px'"));
        assert.ok(js.includes('state.observer.disconnect()'));

        // Uses the site's shared overlay lock and keyboard/swipe controls.
        assert.ok(js.includes('overlayLock()'));
        assert.ok(js.includes('overlayUnlock()'));
        assert.ok(js.includes('pointerdown'));
        assert.ok(js.includes("event.key === 'ArrowLeft'"));
        assert.ok(js.includes("event.key === 'ArrowRight'"));
        assert.ok(js.includes('prefers-reduced-motion'));
    });

    test('fallback gallery markup, stylesheet, script order and service worker are wired', () => {
        const html = read('src/pages/partials/factory-gallery.html');
        assert.ok(html.includes('data-google-gallery-root'));
        assert.ok(html.includes('data-google-gallery hidden'));
        assert.ok(html.includes('data-factory-gallery'));
        assert.equal((html.match(/data-gallery-item/g) || []).length, 5);
        assert.ok(html.includes('src/assets/images/gurukripaEnt.jpg'));

        const head = read('src/pages/partials/head.html');
        assert.ok(head.includes('src/styles/google-gallery.css'));

        const modules = read('src/pages/partials/javascript-modules.html');
        assert.ok(modules.includes('src/js/google-gallery.js'));
        assert.ok(modules.indexOf('src/js/ui.js') < modules.indexOf('src/js/google-gallery.js'));

        const sw = read('sw.js');
        assert.ok(sw.includes("'./src/js/google-gallery.js'"));
        assert.ok(sw.includes("'./src/styles/google-gallery.css'"));
        assert.ok(sw.includes('url.origin !== self.location.origin'));
        assert.ok(sw.includes('const CACHE_VERSION = \'4.9.1\''));

        const ui = read('src/js/ui.js');
        assert.ok(ui.includes('.gg-viewer.open'));
        assert.ok(ui.includes('ggViewer'));
        assert.ok(ui.includes('GBGoogleGallery.closeViewer'));

        const maps = read('src/services/maps-service.js');
        assert.ok(maps.includes("PLACE_ID = 'ChIJHxSgC7gvkDkRQQdMNGsxg4M'"));
        assert.ok(maps.includes("SHORT_PLACE_URL = 'https://maps.app.goo.gl/9CujHsBqmR2Fcc2MA?g_st=ac'"));
        assert.ok(maps.includes('exports.PlaceId = PLACE_ID'));
        assert.ok(maps.includes('exports.ShortPlaceUrl = SHORT_PLACE_URL'));

        const privacy = read('privacy.html');
        assert.ok(privacy.includes('https://policies.google.com/privacy'));
        assert.ok(privacy.includes('https://cloud.google.com/maps-platform/terms'));
        assert.ok(privacy.includes('Google Maps photos'));
        assert.ok(privacy.includes('do not download, copy, store or edit'));
    });

    test('every gallery string has English and Hindi copy with matching placeholders', () => {
        const i18nJs = read('src/js/i18n.js');
        const scope = {};
        new Function('scope', i18nJs + '; scope.TRANSLATIONS = TRANSLATIONS;')(scope);
        const { TRANSLATIONS } = scope;
        const js = read('src/js/google-gallery.js');
        const keys = new Set();
        for (const m of js.matchAll(/tr\('([^']+)'/g)) keys.add(m[1]);
        for (const m of js.matchAll(/data-i18n="([^"]+)"/g)) keys.add(m[1]);
        for (const m of js.matchAll(/data-i18n-aria-label="([^"]+)"/g)) keys.add(m[1]);
        assert.ok(keys.size >= 15, 'expected gallery i18n keys to be referenced');
        const placeholderRe = /\{([a-zA-Z0-9_]+)\}/g;
        for (const key of keys) {
            const en = TRANSLATIONS.en[key];
            const hi = TRANSLATIONS.hi[key];
            assert.ok(typeof en === 'string' && en.length, `missing EN key ${key}`);
            assert.ok(typeof hi === 'string' && hi.length, `missing HI key ${key}`);
            const enPh = (en.match(placeholderRe) || []).sort();
            const hiPh = (hi.match(placeholderRe) || []).sort();
            assert.deepEqual(hiPh, enPh, `placeholder mismatch for ${key}`);
        }
    });

    test('CI passes the optional API key secret to the build step only', () => {
        const deploy = read('.github/workflows/deploy.yml');
        assert.ok(deploy.includes('GOOGLE_MAPS_API_KEY: ${{ secrets.GOOGLE_MAPS_API_KEY }}'));
        assert.ok(deploy.includes('run: node scripts/build.js && node scripts/prepare-www.js'));
        const ci = read('.github/workflows/web-ci-deploy.yml');
        assert.ok(ci.includes('GOOGLE_MAPS_API_KEY: ${{ secrets.GOOGLE_MAPS_API_KEY }}'));
    });
});
