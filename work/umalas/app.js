/* Umalas House · one slow film. A single rAF loop reads scroll and writes CSS
   custom properties; CSS draws. Signature: the scroll is the light switch. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const smooth = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];

  const facade = $('#facade'), passage = $('#passage'), inside = $('#inside'), dusk = $('#dusk'), rest = $('#rest'), close = $('#close');
  const house = $('#house'), stickF = facade.querySelector('.stick'), bar = $('#bar');
  const roomA = $('#roomA'), roomB = $('#roomB'), sw = $('#switch'), label = $('#roomLabel');
  const panels = $$('#panels li');

  /* ground drift: each section owns a ground; the next one bleeds in as it rises */
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const order = [[facade, '#17191A', 'light'], [passage, '#17191A', 'light'], [inside, '#EFE2C8', 'dark'], [dusk, '#0F1517', 'light'], [rest, '#1C1511', 'light'], [close, '#0F1517', 'light']]
    .map(([el, c, ink]) => ({ el, c: hex(c), ink }));
  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

  /* hero geometry: landscape tilts down the facade; portrait pushes in */
  let geo = {};
  function layout() {
    const vw = innerWidth, vh = innerHeight, portrait = vw / vh < 1;
    const w = portrait ? vw * 1.6 : vw, h = w * 1479 / 1800;
    const y0 = portrait ? vh - h : vh * .10;
    const y1 = portrait ? y0 : Math.min(y0, vh - h);
    geo = { portrait, y0, y1, vh };
    stickF.style.setProperty('--hw', w + 'px'); stickF.style.setProperty('--hx', ((vw - w) / 2) + 'px');
  }
  layout(); addEventListener('resize', () => { layout(); });

  let force = null, forceY = 0; // switch override: null, or the scrollY where it was flipped

  // one read phase, then one write phase; runs only when scroll or size changed
  const els = [facade, passage, inside, dusk, rest, close];
  const pinOf = r => clamp(-r.top / Math.max(1, r.height - innerHeight));
  let queued = false;
  const tick = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };

  function frame() {
    queued = false;
    const vh = innerHeight;
    const R = els.map(e => e.getBoundingClientRect());
    const [rF, rP, , rD, rR, rC] = R;

    // 1 · facade
    const pf = reduce ? 0 : pinOf(rF), t = smooth(0, .78, pf);
    const hy = geo.y0 + (geo.y1 - geo.y0) * t;
    stickF.style.setProperty('--hy', hy.toFixed(1) + 'px');
    stickF.style.setProperty('--hs', (1 + smooth(.5, 1, pf) * (geo.portrait ? .5 : .3)).toFixed(4));
    stickF.style.setProperty('--ty', (geo.portrait ? -pf * vh * .18 : (geo.y1 - geo.y0) * t * .78).toFixed(1) + 'px');
    stickF.style.setProperty('--dark', smooth(.72, 1, pf).toFixed(3));
    stickF.style.setProperty('--nameO', (1 - smooth(.22, .5, pf)).toFixed(3));

    // 2 · passage
    passage.style.setProperty('--p', (reduce ? .5 : pinOf(rP)).toFixed(4));

    // 4 · dusk: dusk settles, the courtyard lights, then the dining room (skipped off screen)
    const duskOn = rD.bottom > -vh * .2 && rD.top < vh * 1.2;
    dusk.classList.toggle('idle', !duskOn);
    if (duskOn) {
      const P = reduce ? .5 : pinOf(rD);
      if (force !== null && Math.abs(scrollY - forceY) > 160) { force = null; sw.setAttribute('aria-pressed', 'false'); }
      let sA = smooth(.08, .42, P), aA = smooth(.40, .50, P), oB = smooth(.50, .58, P), sB = smooth(.60, .86, P), aB = smooth(.86, .95, P);
      if (force !== null) { const v = force ? 1 : 0; if (oB < .5) { sA = aA = v; } else { sB = aB = v; } }
      roomA.style.setProperty('--s', sA.toFixed(4)); roomA.style.setProperty('--a', aA.toFixed(4));
      roomB.style.setProperty('--o', oB.toFixed(4)); roomB.style.setProperty('--s', sB.toFixed(4)); roomB.style.setProperty('--a', aB.toFixed(4));
      dusk.style.setProperty('--c1', (reduce ? 1 : smooth(.02, .1, P)).toFixed(3));
      dusk.style.setProperty('--c2', (reduce ? 1 : smooth(.2, .3, P)).toFixed(3));
      const cur = oB < .5 ? sA : sB; sw.style.setProperty('--sw', cur.toFixed(3));
      const lab = oB < .5 ? 'Courtyard · cove and floor lights' : 'Dining and living · ceiling line';
      if (label.textContent !== lab) label.textContent = lab;
      sw.setAttribute('aria-label', cur > .5 ? 'Light switch: turn the lights off' : 'Light switch: turn the lights on');
    }

    // 5 · rest: the panel you are on widens
    const f = (reduce ? 0 : pinOf(rR)) * (panels.length - 1);
    panels.forEach((li, i) => { const k = Math.max(0, 1 - Math.abs(f - i)); const w = reduce ? 1 : 1 + 3.4 * k * k * (3 - 2 * k);
      li.style.setProperty('--w', w.toFixed(3)); li.style.setProperty('--lab', reduce ? 1 : clamp((w - 1.8) / 1.2).toFixed(3)); });

    // 6 · close
    close.style.setProperty('--cp', (reduce ? 1 : smooth(.15, .85, (vh - rC.top) / vh)).toFixed(3));

    // ground and bar ink
    let gi = 0; R.forEach((r, k) => { if (r.top <= vh * .5) gi = k; });
    let g = order[gi].c;
    if (order[gi + 1]) g = mix(order[gi].c, order[gi + 1].c, smooth(vh, vh * .3, R[gi + 1].top));
    document.body.style.background = `rgb(${g})`;
    let bi = 0; R.forEach((r, k) => { if (r.top <= 40) bi = k; });
    bar.style.setProperty('--ink', order[bi].ink === 'dark' && g[0] > 150 ? 'var(--umber)' : 'var(--warm)');
  }
  addEventListener('scroll', tick, { passive: true });
  addEventListener('resize', tick);
  frame();

  sw.addEventListener('click', () => {
    const on = parseFloat(sw.style.getPropertyValue('--sw') || 0) < .5;
    force = on; forceY = scrollY; sw.setAttribute('aria-pressed', String(on)); tick();
  });

  // inside: photos rise in once
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } }), { threshold: .2 });
  $$('.rise').forEach(el => io.observe(el));

  // close: a warm spotlight follows the pointer; the action leans toward it
  const spot = $('#spot'), mag = $('.magnet');
  if (!reduce && matchMedia('(pointer:fine)').matches) {
    spot.addEventListener('pointermove', e => {
      const r = spot.getBoundingClientRect();
      spot.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 100).toFixed(1) + '%');
      spot.style.setProperty('--my', ((e.clientY - r.top) / r.height * 100).toFixed(1) + '%');
      const b = mag.getBoundingClientRect(), dx = e.clientX - (b.left + b.width / 2), dy = e.clientY - (b.top + b.height / 2), d = Math.hypot(dx, dy);
      mag.style.transform = d < 140 ? `translate(${(dx * .22).toFixed(1)}px,${(dy * .3).toFixed(1)}px)` : '';
    });
    spot.addEventListener('pointerleave', () => { mag.style.transform = ''; });
  }

  // enquiry: says plainly that nothing is sent
  const enq = $('#enquire'), form = $('#enqForm');
  $$('[data-enquire]').forEach(b => b.addEventListener('click', () => { enq.classList.remove('sent'); form.reset(); enq.showModal(); }));
  form.addEventListener('submit', e => { if (e.submitter && e.submitter.value === 'send') { e.preventDefault(); if (form.reportValidity()) enq.classList.add('sent'); } });
})();
