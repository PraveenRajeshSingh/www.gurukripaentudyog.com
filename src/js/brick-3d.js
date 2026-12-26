/* 3D brick animations. No libraries. Add with: <script src="src/js/brick-3d.js" defer></script> */
(function () {
  'use strict';
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const css = `
  .b3-host{position:relative}
  .b3-layer{position:absolute;inset:0;overflow:hidden;pointer-events:none;perspective:900px;z-index:1}
  .b3{position:absolute;width:var(--w);height:calc(var(--w)/3);transform-style:preserve-3d;
      animation:b3spin var(--t) linear infinite;animation-play-state:paused}
  .b3-on .b3{animation-play-state:running}
  .b3 i{position:absolute;left:50%;top:50%;background:#b5492f;border:1px solid #7d2c1b;box-sizing:border-box}
  .b3 i:nth-child(-n+2){width:var(--w);height:calc(var(--w)/3);margin:calc(var(--w)/-6) 0 0 calc(var(--w)/-2)}
  .b3 i:nth-child(1){transform:translateZ(calc(var(--w)/4))}
  .b3 i:nth-child(2){transform:rotateY(180deg) translateZ(calc(var(--w)/4))}
  .b3 i:nth-child(3),.b3 i:nth-child(4){width:calc(var(--w)/2);height:calc(var(--w)/3);
      margin:calc(var(--w)/-6) 0 0 calc(var(--w)/-4);background:#8f3522}
  .b3 i:nth-child(3){transform:rotateY(90deg) translateZ(calc(var(--w)/2))}
  .b3 i:nth-child(4){transform:rotateY(-90deg) translateZ(calc(var(--w)/2))}
  .b3 i:nth-child(5),.b3 i:nth-child(6){width:var(--w);height:calc(var(--w)/2);
      margin:calc(var(--w)/-4) 0 0 calc(var(--w)/-2);background:#cc5d3f}
  .b3 i:nth-child(5){transform:rotateX(90deg) translateZ(calc(var(--w)/6))}
  .b3 i:nth-child(6){transform:rotateX(-90deg) translateZ(calc(var(--w)/6))}
  @keyframes b3spin{
    0%{transform:translateY(0) rotateX(-20deg) rotateY(0)}
    50%{transform:translateY(-22px) rotateX(-28deg) rotateY(180deg)}
    100%{transform:translateY(0) rotateX(-20deg) rotateY(360deg)}}
  .b3-wall{display:grid;grid-template-columns:repeat(5,46px);gap:3px;justify-content:center;
      perspective:600px;margin:24px auto}
  .b3-wall span{height:18px;background:#b5492f;box-shadow:4px 4px 0 #7d2c1b;opacity:0;
      transform:translate3d(0,-60px,120px) rotateX(70deg);
      transition:transform .6s cubic-bezier(.2,.8,.3,1.2),opacity .3s}
  .b3-on .b3-wall span{opacity:1;transform:none}
  .b3-tilt{transition:transform .15s;will-change:transform}
  @media(max-width:760px){.b3-layer .b3:nth-child(n+2){display:none}.b3{opacity:.55}}
  `;
  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: css }));

  // Play only while the section is on screen
  const seen = new IntersectionObserver(
    list => list.forEach(e => e.target.classList.toggle('b3-on', e.isIntersecting)),
    { threshold: 0.15 }
  );

  // [section id, bricks as [left %, top %, width px, seconds]]
  const SCENES = [
    ['home',       [[90, 8, 80, 14], [3, 78, 46, 18], [48, 4, 34, 22]]],
    ['products',   [[88, 5, 64, 16], [4, 9, 38, 20]]],
    ['calculator', [[90, 6, 56, 15]]],
    ['contact',    [[86, 7, 70, 17], [5, 4, 36, 21]]]
  ];
  SCENES.forEach(([id, bricks]) => {
    const host = document.getElementById(id);
    if (!host) return;
    if (getComputedStyle(host).position === 'static') host.classList.add('b3-host');
    const layer = document.createElement('div');
    layer.className = 'b3-layer';
    layer.setAttribute('aria-hidden', 'true');
    layer.innerHTML = bricks.map(([x, y, w, t]) =>
      `<div class="b3" style="left:${x}%;top:${y}%;--w:${w}px;--t:${t}s">${'<i></i>'.repeat(6)}</div>`).join('');
    host.appendChild(layer);
    seen.observe(host);
  });

  // Quality and process: a wall builds itself, bottom row first
  const quality = document.getElementById('quality-process');
  if (quality) {
    const wall = document.createElement('div');
    wall.className = 'b3-wall';
    wall.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 25; i++) {
      const s = document.createElement('span');
      const row = Math.floor(i / 5);
      s.style.transitionDelay = ((4 - row) * 5 + (i % 5)) * 70 + 'ms';
      if (row % 2) s.style.marginLeft = '22px';
      wall.appendChild(s);
    }
    quality.appendChild(wall);
    seen.observe(quality);
  }

  // Product cards tilt toward the mouse (cards are rendered later, so delegate)
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    let card = null;
    const reset = () => { if (card) card.style.transform = ''; card = null; };
    document.addEventListener('pointermove', e => {
      const next = e.target.closest && e.target.closest('.product-card');
      if (next !== card) reset();
      if (!next) return;
      card = next;
      card.classList.add('b3-tilt');
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = `perspective(800px) rotateX(${-y * 8}deg) rotateY(${x * 8}deg)`;
    }, { passive: true });
    document.addEventListener('pointerleave', reset);
  }
})();
