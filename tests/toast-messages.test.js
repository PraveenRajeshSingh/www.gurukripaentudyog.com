const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}

function walk(dir) {
  const out = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...walk(p));
    else if (/\.(js|html|css)$/i.test(ent.name)) out.push(p);
  }
  return out;
}

test('source files do not contain broken mojibake characters', () => {
  const bad = /Γ£|Γò|ÃÂ|â€(?!\s*$)|�|\uFFFD/;
  const files = [...walk(path.join(ROOT, 'src')), path.join(ROOT, 'index.html')];
  const offenders = [];
  for (const file of files) {
    const text = read(path.relative(ROOT, file));
    const lines = text.split(/\r?\n/);
    lines.forEach((line, i) => {
      if (bad.test(line)) offenders.push(path.relative(ROOT, file) + ':' + (i + 1) + ':' + line.trim().slice(0, 120));
    });
  }
  assert.deepEqual(offenders, []);
});

test('cart add toast is singular, localized, and includes amount', () => {
  const cart = read('src/js/cart.js');
  const i18n = read('src/js/i18n.js');
  assert.match(cart, /toast\.addedToCart/);
  assert.match(cart, /qty:\s*actionQty/);
  assert.match(cart, /amount:\s*actionAmount/);
  assert.doesNotMatch(cart, /Added to enquiry/);
  assert.ok(i18n.includes('toast.addedToCart'));
  assert.ok(i18n.includes('{qty} {unit}'));
  assert.ok(i18n.includes('{amount}'));
  assert.ok(i18n.includes('कार्ट में जोड़ी गई'));
  assert.ok(i18n.includes('added to cart'));
});

test('add-to-cart UI emits one toast source (no duplicate enquiry island)', () => {
  const products = read('src/js/products.js');
  const ios = read('src/js/ios-ui.js');
  const ui = read('src/js/ui.js');
  assert.doesNotMatch(products, /GBiOS\.island\(catalogText\('catalog\.toast\.added'/);
  assert.doesNotMatch(ios, /island\('Added to enquiry'\)/);
  assert.ok(ui.includes('class="toast-close"'));
  assert.ok(ui.includes('aria-label="Close"'));
  assert.ok(ui.includes('✕'));
});
