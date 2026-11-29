/* Tropical Townhouse · v3, a feature film. Signature: climb the floating stair,
   one teak tread per step of scroll. One read phase per scroll, then writes. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];

  const bar = $('#bar'), hero = $('#street'), pill = $('#pill'), now = $('#pillNow'), next = $('#pillNext');
  const stair = $('#stair'), step = $('#step'), count = $('#count'), frames = $$('#frames img');
  const drift = $('.courtyards'), plot = $('#plot');
  const secs = $$('main > section');

  // the treads: 14 teak rectangles climbing the drawing
  const NS = 'http://www.w3.org/2000/svg', g = $('#treads'), N = 14, treads = [];
  for (let i = 0; i < N; i++) {
    const r = document.createElementNS(NS, 'rect');
    r.setAttribute('x', 20 + i * 28); r.setAttribute('y', 272 - i * 18.5); r.setAttribute('width', 40); r.setAttribute('height', 9); r.setAttribute('rx', 1.5);
    r.style.transformBox = 'fill-box'; r.style.transformOrigin = '100% 50%';
    if (!reduce) r.style.transition = 'transform .35s cubic-bezier(.2,.8,.2,1),opacity .35s';
    g.appendChild(r); treads.push(r);
  }
  const STEPS = ['It starts beside the dining table.', 'Teak treads cantilever off the wall, with nothing underneath.', 'Up through the double height, with courtyard light on every step.', 'And out onto the upper floor, level with the trees.'];


  /* hero parallax: house rises over the headline, headline drifts more slowly */
  const stickH = hero.querySelector('.stick'), house = $('#heroHouse');
  function heroLayers(hr, vh) {
    const p = reduce ? 0 : clamp(-hr.top / Math.max(1, hr.height - vh));
    const portrait = innerWidth <= 820, w = house.offsetWidth || innerWidth, h = house.offsetHeight || w * 1463 / 2048;
    // the top of the house (the white block's roof) sits about 12% down the photo
    const ROOF = .12, copy = stickH.querySelector('.hero-copy'), h1 = copy.querySelector('h1');
    const base = copy.offsetTop, textBottom = base + copy.offsetHeight, h1Bottom = base + h1.offsetTop + h1.offsetHeight;
    let y0, y1;
    if (!portrait) {
      // start: roof 6% of the screen below the intro; end: roof just under the headline
      y0 = Math.max(0, textBottom + vh * .06 - ROOF * h - vh + h);
      y1 = 0; // end: the whole photo, bottom edge on the bottom of the screen
    } else { y0 = vh * .16; y1 = 0; }
    const q = clamp(p / .75), e = q * q * (3 - 2 * q);
    stickH.style.setProperty('--hy', (y0 + (y1 - y0) * e).toFixed(1) + 'px');
    stickH.style.setProperty('--hs', 1);
    stickH.style.setProperty('--ty', (-e * vh * (portrait ? .03 : .05)).toFixed(1) + 'px');
    stickH.style.setProperty('--po', (1 - clamp((p - .12) / .22)).toFixed(3));
    stickH.style.setProperty('--ho', (1 - clamp((p - .3) / .25)).toFixed(3));
    stickH.style.setProperty('--fo', (portrait ? 1 : clamp((p - .86) / .14)).toFixed(3));
  }
  let queued = false, lastK = -1, lastF = -1, lastSec = -1;
  const tick = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  function frame() {
    queued = false;
    const vh = innerHeight, hr = hero.getBoundingClientRect(), sr = stair.getBoundingClientRect(), dr = drift.getBoundingClientRect(), pr = plot.getBoundingClientRect();
    const tops = secs.map(s => s.getBoundingClientRect().top);

    bar.classList.toggle('ink', hr.bottom < 70);
    heroLayers(hr, vh);
    const pv = hr.bottom < vh * .4 && pr.top > vh * .55;
    pill.style.setProperty('--pv', pv ? 1 : 0); pill.style.setProperty('--pvv', pv ? 'visible' : 'hidden');

    // courtyard drift
    drift.style.setProperty('--d', clamp((vh - dr.top) / (dr.height + vh)).toFixed(3));

    // the stair
    const ps = clamp(-sr.top / Math.max(1, sr.height - vh));
    const k = reduce && sr.top < vh ? N : Math.round(clamp((ps - .06) / .82) * N);
    if (k !== lastK) { lastK = k; treads.forEach((r, i) => { r.style.transform = i < k ? 'scaleX(1)' : 'scaleX(0)'; r.style.opacity = i < k ? 1 : 0; }); count.textContent = `tread ${k} of ${N}`; }
    const f = Math.min(3, Math.floor(clamp((ps - .02) / .9) * 4));
    if (f !== lastF) { lastF = f; frames.forEach((im, i) => im.classList.toggle('on', i === f)); step.textContent = STEPS[f]; }

    // the plot plan lights its courtyards when it arrives
    if (pr.top < vh * .7) plot.style.setProperty('--on', 1);

    // pill: name of the section in view, link to the next
    let i = 0; tops.forEach((t, j) => { if (t <= vh * .5) i = j; });
    if (i !== lastSec) {
      lastSec = i; now.textContent = secs[i].dataset.name || '';
      const n = secs[i + 1];
      if (n) { next.href = '#' + n.id; next.firstChild.textContent = 'Next'; } else { next.href = '#street'; next.firstChild.textContent = 'Top'; }
      next.querySelector('span').textContent = n ? ' ↓' : ' ↑';
    }
  }
  next.addEventListener('click', e => {
    e.preventDefault(); const el = document.getElementById(next.getAttribute('href').slice(1));
    const y = el === hero ? 0 : el.getBoundingClientRect().top + scrollY - (el === stair ? 0 : 60);
    scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
  });
  $$('.plan .court').forEach((c, j) => c.style.setProperty('--dl', (j * .18) + 's'));
  addEventListener('scroll', tick, { passive: true });

  /* gallery lightbox: every photo on the site, opened at the one you clicked */
  const PHOTOS = [
    ['hero-street', 'The street front'], ['courtyard-ground-floor', 'Courtyard room, ground floor'], ['porch', 'The porch'], ['park-courtyard', 'Front courtyard'],
    ['another-view-from-above-car-prk', 'Looking down the open courtyard'], ['view-from-car-park-courtyard-above', 'The front courtyard, from upstairs'],
    ['dining-stairs', 'Dining under the floating stair'], ['stairs-high-ceiling', 'The floating teak stair'], ['stairs-to-the-pool-high-ceiling', 'From the stair, down to the pool'],
    ['mezanine-2nd-floor', 'The mezzanine'], ['hallways-2nd-floor', 'Upper hallway'], ['dining-to-living-view', 'Through the house'],
    ['dining-to-pool-view', 'Dining by the pool'], ['outdoor-pool', 'The pool and deck'], ['view-from-pool', 'From the pool deck into the living room'],
    ['entire-ground-floor', 'The whole ground floor'], ['living-room', 'Living room'], ['porch-2', 'Porch and courtyard tree']];
  const lbx = $('#lightbox'), lbImg = $('#lbImg'), lbCap = $('#lbCap'), lbN = $('#lbN');
  let cur = 0, opener = null;
  function show(i) {
    cur = (i + PHOTOS.length) % PHOTOS.length; const [f, t] = PHOTOS[cur];
    lbImg.classList.add('swap');
    const im = new Image(); im.src = `assets/${f}.jpg`;
    const done = () => { lbImg.src = im.src; lbImg.alt = t; lbImg.classList.remove('swap'); };
    im.complete ? done() : (im.onload = done, im.onerror = done);
    lbCap.textContent = t; lbN.textContent = `${cur + 1} of ${PHOTOS.length}`;
    [PHOTOS[(cur + 1) % PHOTOS.length], PHOTOS[(cur - 1 + PHOTOS.length) % PHOTOS.length]].forEach(([n]) => { new Image().src = `assets/${n}.jpg`; });
  }
  $$('[data-photo]').forEach(b => b.addEventListener('click', () => {
    opener = b; const i = PHOTOS.findIndex(([f]) => f === b.dataset.photo); show(i < 0 ? 0 : i); lbx.showModal(); $('#lbNext').focus();
  }));
  $('#lbPrev').addEventListener('click', () => show(cur - 1));
  $('#lbNext').addEventListener('click', () => show(cur + 1));
  $('#lbClose').addEventListener('click', () => lbx.close());
  lbx.addEventListener('keydown', e => { if (e.key === 'ArrowRight') show(cur + 1); if (e.key === 'ArrowLeft') show(cur - 1); });
  lbx.addEventListener('click', e => { if (e.target === lbx) lbx.close(); });
  lbx.addEventListener('close', () => { if (opener) opener.focus(); });
  let sx = null;
  lbx.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
  lbx.addEventListener('touchend', e => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 45) show(cur + (dx < 0 ? 1 : -1)); sx = null; });
  addEventListener('resize', tick);
  frame();
})();
