/* Urban House · a feature film. The hero settles under a slow parallax; the
   glass pavilion turns to each wall while its plan lights. One read phase per
   scroll, then writes. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const sm = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const pinOf = (r) => clamp(-r.top / Math.max(1, r.height - innerHeight));

  const garden = $('#garden'), arrival = $('#arrival'), pav = $('#pavilion'), dn = $('#daynight');
  const rail = $$('.rail a'), ids = rail.map(a => a.getAttribute('href').slice(1)), secs = ids.map(id => document.getElementById(id));
  const walls = [null, $('#wL'), $('#wF'), $('#wR')], items = $$('#wallsList li');

  /* ---------- scroll ---------- */
  let queued = false, curWall = -1, curRail = -1;
  const tick = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  function frame() {
    queued = false;
    const vh = innerHeight, rg = garden.getBoundingClientRect(), ra = arrival.getBoundingClientRect(), rp = pav.getBoundingClientRect(), rd = dn.getBoundingClientRect();
    const tops = secs.map(s => s.getBoundingClientRect().top);

    // hero: the photo settles and the name drifts up more slowly than the page
    const pg = reduce ? 0 : pinOf(rg);
    garden.style.setProperty('--pt', pg.toFixed(3));

    // arrival drift
    arrival.style.setProperty('--d', (reduce ? .5 : clamp((vh - ra.top) / (ra.height + vh))).toFixed(3));

    // pavilion: turn to each wall
    const pp = pinOf(rp), w = reduce ? 0 : pp < .14 ? 0 : pp < .38 ? 1 : pp < .62 ? 2 : pp < .86 ? 3 : 4;
    if (w !== curWall) {
      curWall = w;
      const ox = [50, 0, 50, 100, 50][w], z = [1, 1.22, 1.1, 1.22, 1][w]; // gentle: the source photo is only 1156px wide
      pav.style.setProperty('--ox', ox + '%'); pav.style.setProperty('--z', z);
      items.forEach((li, k) => li.classList.toggle('on', k === (w === 4 ? 0 : w)));
      walls.forEach((el, k) => el && el.classList.toggle('on', w === 4 || reduce || k === w));
    }

    // day to night
    const nt = reduce ? (pinOf(rd) > .5 ? 1 : 0) : sm(.25, .7, pinOf(rd));
    dn.style.setProperty('--nt', nt.toFixed(3)); dn.dataset.night = nt > .5 ? '1' : '0';

    // rail
    let i = 0; tops.forEach((t, k) => { if (t <= vh * .45) i = k; });
    if (i !== curRail) { curRail = i; rail.forEach((a, k) => a.setAttribute('aria-current', k === i ? 'true' : 'false'));
      const a = rail[i]; if (a && a.parentElement.scrollWidth > a.parentElement.clientWidth) a.parentElement.scrollTo({ left: a.offsetLeft - 18, behavior: 'smooth' }); }
  }

  rail.forEach(a => a.addEventListener('click', e => {
    e.preventDefault(); const el = document.getElementById(a.getAttribute('href').slice(1));
    let y = el.getBoundingClientRect().top + scrollY;
    if (el === garden) y = 0;
    else if (el.offsetHeight > innerHeight * 1.5) y += (el.offsetHeight - innerHeight) * .02;
    else y -= 70;
    scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
  }));


  /* ?tune: sliders for the hero photo's scale and position, kept per screen type */
  if (new URLSearchParams(location.search).has('tune')) {
    const KEY = 'uh-hero-tune', saved = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })();
    const mode = () => innerWidth <= 860 ? 'phone' : 'desktop';
    const BASE = { desktop: { s: 1.30, x: 20, y: 39 }, phone: { s: 1, x: 50, y: 52 } }; // the framing baked into site.css
    const box = document.createElement('div'); box.className = 'tune';
    box.innerHTML = `<b>Hero photo framing</b><div class="mode" id="tMode"></div>
      <label>Scale<input type="range" id="tS" min="1" max="1.8" step="0.01"><output id="oS"></output></label>
      <label>Left/right<input type="range" id="tX" min="0" max="100" step="1"><output id="oX"></output></label>
      <label>Up/down<input type="range" id="tY" min="0" max="100" step="1"><output id="oY"></output></label>
      <div class="row"><button type="button" id="tReset">Reset</button><button type="button" class="go" id="tCopy">Copy values</button></div>`;
    document.body.appendChild(box);
    const S = $('#tS'), X = $('#tX'), Y = $('#tY');
    function load() {
      const m = mode(), v = saved[m] || BASE[m];
      S.value = v.s; X.value = v.x; Y.value = v.y; $('#tMode').textContent = `Editing: ${m} (${innerWidth}px wide)`; apply();
    }
    function apply() {
      garden.style.setProperty('--fs', S.value); garden.style.setProperty('--fx', X.value + '%'); garden.style.setProperty('--fy', Y.value + '%');
      $('#oS').textContent = (+S.value).toFixed(2); $('#oX').textContent = X.value + '%'; $('#oY').textContent = Y.value + '%';
      saved[mode()] = { s: +S.value, x: +X.value, y: +Y.value }; try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) {}
    }
    [S, X, Y].forEach(el => el.addEventListener('input', apply));
    $('#tReset').addEventListener('click', () => { const v = BASE[mode()]; S.value = v.s; X.value = v.x; Y.value = v.y; apply(); });
    $('#tCopy').addEventListener('click', async () => {
      const txt = Object.entries(saved).map(([m, v]) => `${m}: scale ${(+v.s).toFixed(2)}, left/right ${v.x}%, up/down ${v.y}%`).join('\n');
      try { await navigator.clipboard.writeText(txt); $('#tCopy').textContent = 'Copied'; } catch (e) { prompt('Copy these values:', txt); }
      setTimeout(() => { $('#tCopy').textContent = 'Copy values'; }, 1500);
    });
    let lastMode = mode(); addEventListener('resize', () => { if (mode() !== lastMode) { lastMode = mode(); load(); } });
    load();
  }

  /* gallery lightbox: every photo, opened at the one you clicked */
  const PHOTOS = [['hero-facade', 'The house among the trees'], ['facade', 'The hanging garden facade'], ['garage', 'The entrance court'],
    ['living', 'The glass pavilion'], ['3', 'The pavilion by day'], ['3-night', 'The pavilion at night'], ['living-dining-at-night', 'Living and dining'],
    ['bed-1-still', 'Planters at the sill'], ['bed-1', 'Main bedroom'], ['ensuite-1', 'Ensuite'], ['night', 'The garden at night']];
  const lbx = $('#lightbox'), lbImg = $('#lbImg'), lbCap = $('#lbCap'), lbN = $('#lbN');
  let cur = 0, opener = null;
  function show(i) {
    cur = (i + PHOTOS.length) % PHOTOS.length; const [f, t] = PHOTOS[cur];
    lbImg.classList.add('swap'); const im = new Image(); im.src = `assets/${f}.jpg`;
    const done = () => { lbImg.src = im.src; lbImg.alt = t; lbImg.classList.remove('swap'); };
    im.complete ? done() : (im.onload = done, im.onerror = done);
    lbCap.textContent = t; lbN.textContent = `${cur + 1} of ${PHOTOS.length}`;
    [PHOTOS[(cur + 1) % PHOTOS.length], PHOTOS[(cur - 1 + PHOTOS.length) % PHOTOS.length]].forEach(([n]) => { new Image().src = `assets/${n}.jpg`; });
  }
  $$('[data-photo]').forEach(b => b.addEventListener('click', () => { opener = b; const i = PHOTOS.findIndex(([f]) => f === b.dataset.photo); show(i < 0 ? 0 : i); lbx.showModal(); $('#lbNext').focus(); }));
  $('#lbPrev').addEventListener('click', () => show(cur - 1));
  $('#lbNext').addEventListener('click', () => show(cur + 1));
  $('#lbClose').addEventListener('click', () => lbx.close());
  lbx.addEventListener('keydown', e => { if (e.key === 'ArrowRight') show(cur + 1); if (e.key === 'ArrowLeft') show(cur - 1); });
  lbx.addEventListener('click', e => { if (e.target === lbx) lbx.close(); });
  lbx.addEventListener('close', () => { if (opener) opener.focus(); });
  let sx = null;
  lbx.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
  lbx.addEventListener('touchend', e => { if (sx === null) return; const dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 45) show(cur + (dx < 0 ? 1 : -1)); sx = null; });
  addEventListener('scroll', tick, { passive: true });
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(frame, 150); });
  frame();
  if (reduce) walls.forEach(el => el && el.classList.add('on')), items.forEach((li, k) => li.classList.toggle('on', k === 0));
})();
