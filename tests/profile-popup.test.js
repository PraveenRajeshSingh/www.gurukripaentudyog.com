const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

describe('Profile popup & shared popup scrolling', () => {
    test('switchProfileTab targets .profile__tabs and resets scrollTop to 0', () => {
        const js = read('src/js/profile-modal.js');
        assert.ok(js.includes('.profile__tabs [role="tab"]'), 'must query .profile__tabs');
        assert.ok(js.includes('body.scrollTop = 0;'), 'must scroll body to top on tab switch');
        assert.ok(js.includes('ArrowRight') && js.includes('ArrowLeft'), 'must support arrow keys');
    });

    test('every profile tab keeps its SVG outside data-i18n span', () => {
        const html = read('src/pages/partials/profile-modal.html');
        const tabButtons = html.match(/<button[^>]*role="tab"[^>]*>[\s\S]*?<\/button>/g) || [];
        assert.equal(tabButtons.length, 6, 'expected 6 profile tabs');
        for (const btn of tabButtons) {
            assert.ok(btn.includes('<svg'), 'tab button must contain an SVG icon');
            assert.ok(!/role="tab"[^>]*data-i18n=/.test(btn), 'data-i18n must be on inner span, not button');
            assert.ok(/<span data-i18n="profile\.tab\./.test(btn), 'label must be wrapped in data-i18n span');
        }
    });

    test('shared popup styles enforce flex column, min-height:0, and overscroll contain', () => {
        const css = read('src/styles/components.css');
        assert.ok(css.includes('.profile-shell') && css.includes('max-height: 90dvh'));
        assert.ok(css.includes('.profile__body') && css.includes('min-height: 0') && css.includes('overscroll-behavior: contain'));
        assert.ok(css.includes('#accountPopupBackdrop') && css.includes('z-index: 1099'));
        assert.ok(css.includes('#userDropdown') && css.includes('z-index: 1110'));
    });

    test('config.js computes IST open/closed status without fake data', () => {
        const cfg = read('src/js/config.js');
        assert.ok(cfg.includes("timeZone: 'Asia/Kolkata'"));
        assert.ok(cfg.includes('ratesUpdatedOn: null'));
    });
});
