const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function loadCartHarness() {
  const code = fs.readFileSync('src/js/cart.js', 'utf8');
  const storage = new Map();
  const calls = { save: 0, update: 0, render: 0, toast: [], badges: 0 };
  const context = {
    console,
    PRODUCTS: [
      { id: 1, name: 'Awwal Bricks', price: 7.05, img: 'a.jpg', unit: 'per piece' },
      { id: 2, name: 'Laal Peti Bricks', price: 6.25, img: 'b.jpg', unit: 'per piece' }
    ],
    cart: [],
    couponDiscount: 0,
    document: { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [] },
    localStorage: {
      getItem: (k) => storage.has(k) ? storage.get(k) : null,
      setItem: (k, v) => storage.set(k, String(v)),
      removeItem: (k) => storage.delete(k)
    },
    window: {},
    navigator: { vibrate() {} },
    setTimeout: () => 0,
    clearTimeout: () => {},
    cartFiniteNumber: (v) => { const n = Number(v); return Number.isFinite(n) && n >= 0 ? n : 0; },
    formatINR: (n) => '?' + Number(n || 0).toLocaleString('en-IN'),
    formatRupee: (n) => Number(n || 0).toLocaleString('en-IN'),
    productName: (p) => p.name,
    sanitizeHTML: (s) => String(s),
    t: (k, vars) => vars && vars.name ? `added:${vars.name}` : k,
    saveCart: function() { calls.save++; context.localStorage.setItem('gb_cart', JSON.stringify(context.cart)); },
    updateCartUI: function() { calls.update++; },
    renderCartItems: function() { calls.render++; },
    bounceCartBadges: function() { calls.badges++; },
    showToast: function(msg, type) { calls.toast.push({ msg, type }); },
    overlayLock: () => {},
    overlayUnlock: () => {}
  };
  vm.createContext(context);
  vm.runInContext(code, context, { filename: 'cart.js' });
  // cart.js defines UI functions too; wrap them so we can assert calls.
  const _save = context.saveCart;
  context.saveCart = function(){ calls.save++; return _save.apply(this, arguments); };
  const _update = context.updateCartUI;
  context.updateCartUI = function(){ calls.update++; return _update.apply(this, arguments); };
  const _render = context.renderCartItems;
  context.renderCartItems = function(){ calls.render++; return _render.apply(this, arguments); };
  const _bounce = context.bounceCartBadges;
  context.bounceCartBadges = function(){ calls.badges++; return _bounce.apply(this, arguments); };
  return { context, storage, calls };
}

test('addToCart adds correct product, merges duplicates, and persists cart', () => {
  const { context, storage, calls } = loadCartHarness();
  const ok1 = context.addToCart(2, 1);
  const ok2 = context.addToCart(2, 3);
  assert.equal(ok1, true);
  assert.equal(ok2, true);
  assert.equal(context.cart.length, 1);
  assert.equal(context.cart[0].id, 2);
  assert.equal(context.cart[0].qty, 4);
  assert.equal(context.cart[0].name, 'Laal Peti Bricks');
  assert.deepEqual(JSON.parse(storage.get('gb_cart')).map(i => ({ id: i.id, qty: i.qty })), [{ id: 2, qty: 4 }]);
  assert.ok(calls.update >= 2);
  assert.ok(calls.render >= 2);
  assert.ok(calls.save >= 2);
  assert.equal(calls.toast.at(-1).type, 'success');
});

test('addToCart rejects invalid product/qty and does not mutate cart', () => {
  const { context, calls } = loadCartHarness();
  assert.equal(context.addToCart(999, 1), false);
  assert.equal(context.addToCart(1, 0), false);
  assert.equal(context.addToCart(1, -5), false);
  assert.equal(context.addToCart('abc', 1), false);
  assert.equal(context.cart.length, 0);
  assert.equal(calls.save, 0);
});

test('addCartItem merges same product+grade+price but keeps distinct grade lines', () => {
  const { context } = loadCartHarness();
  assert.equal(context.addCartItem({ id: 1, name: 'Awwal Bricks', price: 7.05, grade: 'Awwal Heavy-Duty' }, 100), true);
  assert.equal(context.addCartItem({ id: 1, name: 'Awwal Bricks', price: 7.05, grade: 'Awwal Heavy-Duty' }, 50), true);
  assert.equal(context.addCartItem({ id: 1, name: 'Awwal Bricks', price: 8, grade: 'Premium' }, 25), true);
  assert.equal(context.cart.length, 2);
  assert.equal(context.cart[0].qty, 150);
  assert.equal(context.cart[1].qty, 25);
});

test('changeQty removes line when quantity reaches zero and persists', () => {
  const { context, storage } = loadCartHarness();
  context.addToCart(1, 1);
  context.changeQty(1, -1);
  assert.equal(context.cart.length, 0);
  assert.deepEqual(JSON.parse(storage.get('gb_cart')), []);
});

test('normalizeCartState drops invalid persisted entries and keeps valid ones', () => {
  const { context } = loadCartHarness();
  context.cart = [
    { id: 1, qty: 2, price: 7.05, name: 'Awwal Bricks' },
    { id: 'x', qty: 2, price: 7.05 },
    { id: 2, qty: 0, price: 6.25 },
    null
  ];
  context.normalizeCartState();
  assert.equal(context.cart.length, 1);
  assert.equal(context.cart[0].id, 1);
  assert.equal(context.cart[0].qty, 2);
});
