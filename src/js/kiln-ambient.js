/* ══════════════════════════════════════════════════════════════════
   KILN AMBIENT — Subtle full-page brick-kiln background layer.
   Single fixed, pointer-events:none, aria-hidden component file.
   Uses CSS transform & opacity only (no library, no WebGL canvas).
   Pauses when tab is hidden or any popup is open; stays static for
   prefers-reduced-motion, Save-Data, and low-end devices.
   ══════════════════════════════════════════════════════════════════ */
(function initKilnAmbient() {
    'use strict';
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    if (document.getElementById('gbKilnAmbient')) return;

    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var saveData = !!(navigator.connection && navigator.connection.saveData);
    var lowEnd = (typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 2) ||
                 (typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 2);
    var isStatic = reduceMotion || saveData || lowEnd;
    var isMobile = window.matchMedia && window.matchMedia('(max-width: 768px)').matches;

    // 1. Inject single scoped stylesheet
    var css = [
        '.gb-kiln-bg{',
        '  position:fixed;inset:0;z-index:0;pointer-events:none;overflow:hidden;',
        '  contain:strict;--kiln-py:0px;',
        '}',
        '.gb-kiln-bg__grad{',
        '  position:absolute;inset:-15%;',
        '  background:',
        '    radial-gradient(60% 45% at 18% 12%, rgba(212,92,42,.08), transparent 68%),',
        '    radial-gradient(55% 45% at 84% 28%, rgba(240,165,43,.06), transparent 70%),',
        '    radial-gradient(65% 50% at 50% 92%, rgba(168,64,42,.07), transparent 72%);',
        '  will-change:transform,opacity;',
        '  animation:gbKilnDrift 26s ease-in-out infinite alternate;',
        '}',
        'html[data-theme="dark"] .gb-kiln-bg__grad{',
        '  background:',
        '    radial-gradient(60% 45% at 18% 12%, rgba(212,92,42,.11), transparent 68%),',
        '    radial-gradient(55% 45% at 84% 28%, rgba(240,165,43,.07), transparent 70%),',
        '    radial-gradient(65% 50% at 50% 92%, rgba(168,64,42,.10), transparent 72%);',
        '}',
        '.gb-kiln-bg__bricks{',
        '  position:absolute;inset:-60px 0;opacity:.038;',
        '  background-image:url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'96\' height=\'48\' viewBox=\'0 0 96 48\'%3E%3Cg fill=\'none\' stroke=\'%237c2c19\' stroke-width=\'1\'%3E%3Crect x=\'0\' y=\'0\' width=\'48\' height=\'24\'/%3E%3Crect x=\'48\' y=\'0\' width=\'48\' height=\'24\'/%3E%3Crect x=\'-24\' y=\'24\' width=\'48\' height=\'24\'/%3E%3Crect x=\'24\' y=\'24\' width=\'48\' height=\'24\'/%3E%3Crect x=\'72\' y=\'24\' width=\'48\' height=\'24\'/%3E%3C/g%3E%3C/svg%3E");',
        '  background-size:96px 48px;',
        '  transform:translate3d(0,var(--kiln-py),0);',
        '  will-change:transform;',
        '}',
        'html[data-theme="dark"] .gb-kiln-bg__bricks{',
        '  opacity:.055;',
        '  background-image:url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'96\' height=\'48\' viewBox=\'0 0 96 48\'%3E%3Cg fill=\'none\' stroke=\'%23f4b58f\' stroke-width=\'1\'%3E%3Crect x=\'0\' y=\'0\' width=\'48\' height=\'24\'/%3E%3Crect x=\'48\' y=\'0\' width=\'48\' height=\'24\'/%3E%3Crect x=\'-24\' y=\'24\' width=\'48\' height=\'24\'/%3E%3Crect x=\'24\' y=\'24\' width=\'48\' height=\'24\'/%3E%3Crect x=\'72\' y=\'24\' width=\'48\' height=\'24\'/%3E%3C/g%3E%3C/svg%3E");',
        '}',
        '.gb-kiln-bg__embers{position:absolute;inset:0;}',
        '.gb-kiln-ember{',
        '  position:absolute;border-radius:50%;',
        '  background:radial-gradient(circle, rgba(240,140,48,.85) 0%, rgba(168,64,42,.35) 55%, transparent 100%);',
        '  opacity:0;',
        '  will-change:transform,opacity;',
        '  animation:gbEmberRise var(--d,14s) linear var(--dl,0s) infinite;',
        '}',
        'html[data-theme="dark"] .gb-kiln-ember{',
        '  background:radial-gradient(circle, rgba(255,184,92,.9) 0%, rgba(212,92,42,.38) 58%, transparent 100%);',
        '}',
        '.gb-kiln-bg.is-paused .gb-kiln-bg__grad,',
        '.gb-kiln-bg.is-paused .gb-kiln-ember{animation-play-state:paused;}',
        '.gb-kiln-bg.is-static .gb-kiln-bg__grad{animation:none;}',
        '.gb-kiln-bg.is-static .gb-kiln-bg__embers{display:none;}',
        'body > main, body > header, body > footer{position:relative;z-index:1;}',
        '@keyframes gbKilnDrift{',
        '  0%{transform:translate3d(-1.5%,-1%,0) scale(1);opacity:.85;}',
        '  100%{transform:translate3d(1.5%,1.2%,0) scale(1.04);opacity:1;}',
        '}',
        '@keyframes gbEmberRise{',
        '  0%{transform:translate3d(0,0,0) scale(.6);opacity:0;}',
        '  16%{opacity:.55;}',
        '  78%{opacity:.35;}',
        '  100%{transform:translate3d(var(--dx,12px),-120px,0) scale(1);opacity:0;}',
        '}',
        '@media (prefers-reduced-motion: reduce){',
        '  .gb-kiln-bg__grad,.gb-kiln-ember{animation:none !important;}',
        '  .gb-kiln-bg__embers{display:none !important;}',
        '}'
    ].join('');

    var style = document.createElement('style');
    style.id = 'gbKilnAmbientStyle';
    style.textContent = css;
    document.head.appendChild(style);

    // 2. Inject single fixed background layer behind content
    var root = document.createElement('div');
    root.id = 'gbKilnAmbient';
    root.className = 'gb-kiln-bg' + (isStatic ? ' is-static' : '');
    root.setAttribute('aria-hidden', 'true');

    var grad = document.createElement('div');
    grad.className = 'gb-kiln-bg__grad';
    var bricks = document.createElement('div');
    bricks.className = 'gb-kiln-bg__bricks';
    var embers = document.createElement('div');
    embers.className = 'gb-kiln-bg__embers';

    root.appendChild(grad);
    root.appendChild(bricks);
    root.appendChild(embers);
    document.body.insertBefore(root, document.body.firstChild);

    if (isStatic) return;

    // 3. Deterministic ember particles: 14 on desktop (hero + footer bands), 6 on mobile
    var desktopSeeds = [
        // Hero band (upper)
        [8, 28, 4, 14, -2, 10],  [19, 34, 3, 17, -6, -8], [32, 24, 5, 13, -9, 14],
        [68, 30, 3, 16, -4, -12],[79, 26, 4, 15, -11, 10],[88, 33, 3, 18, -7, -6],
        [94, 22, 4, 14, -3, 12],
        // Footer band (lower)
        [10, 92, 4, 15, -5, 12], [22, 95, 3, 18, -10, -10],[38, 90, 5, 14, -3, 14],
        [54, 94, 3, 16, -8, -8], [71, 91, 4, 13, -12, 10], [83, 96, 3, 17, -6, -12],
        [92, 89, 4, 15, -1, 8]
    ];
    var mobileSeeds = [
        [12, 30, 4, 15, -2, 8],  [52, 26, 3, 17, -7, -6], [86, 32, 4, 14, -10, 6],
        [18, 92, 4, 16, -4, 8],  [60, 94, 3, 18, -9, -6], [88, 90, 4, 15, -12, 6]
    ];
    var seeds = isMobile ? mobileSeeds : desktopSeeds;
    var frag = document.createDocumentFragment();
    seeds.forEach(function (s) {
        var el = document.createElement('span');
        el.className = 'gb-kiln-ember';
        el.style.left = s[0] + '%';
        el.style.top = s[1] + '%';
        el.style.width = s[2] + 'px';
        el.style.height = s[2] + 'px';
        el.style.setProperty('--d', s[3] + 's');
        el.style.setProperty('--dl', s[4] + 's');
        el.style.setProperty('--dx', s[5] + 'px');
        frag.appendChild(el);
    });
    embers.appendChild(frag);

    // 4. Pause when tab hidden or any popup/overlay is open
    function hasOpenPopup() {
        return document.body.classList.contains('overlay-open') ||
               document.body.classList.contains('modal-open') ||
               !!document.querySelector('.modal-overlay.open, .cart-drawer.open, .wishlist-drawer.open, .drawer.open, #userDropdown.open');
    }
    function syncPaused() {
        root.classList.toggle('is-paused', document.hidden || hasOpenPopup());
    }
    document.addEventListener('visibilitychange', syncPaused);
    if (typeof MutationObserver !== 'undefined') {
        var mo = new MutationObserver(syncPaused);
        mo.observe(document.body, { attributes: true, attributeFilter: ['class'], subtree: false });
    }
    syncPaused();

    // 5. Gentle scroll parallax on the faint brick-course pattern (rAF-throttled)
    var ticking = false;
    function updateParallax() {
        ticking = false;
        if (root.classList.contains('is-paused')) return;
        var y = (window.scrollY || 0) * -0.04;
        if (y < -48) y = -48;
        if (y > 48) y = 48;
        root.style.setProperty('--kiln-py', y.toFixed(1) + 'px');
    }
    window.addEventListener('scroll', function () {
        if (!ticking) {
            ticking = true;
            window.requestAnimationFrame(updateParallax);
        }
    }, { passive: true });
})();
