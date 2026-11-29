/* Vtrop.03 Villa: "Thresholds". Every cut between scenes happens through the
   house's own openings. One rAF loop reads scroll and sets CSS custom
   properties; CSS does the drawing. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const smooth = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];

  const scenes = $$('[data-scene]');
  const street = $('#street'), gate = $('#gate'), garden = $('#garden'), veranda = $('#veranda'), glass = $('#glass'), atrium = $('#atrium');
  const track = $('#track'), drift = $('[data-drift]');
  const pinned = el => { const r = el.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)); };

  if (reduce) { veranda.querySelector('.stick').style.overflowX = 'auto'; }

  // route along the section drawing: one point per scene
  const P = [[12, 96], [40, 96], [66, 96], [100, 96], [130, 96], [168, 96], [205, 58], [195, 50]];
  const dot = $('#routeDot'), links = $$('.route a');
  let lastScene = -1;

  function frame() {
    const ps = pinned(street);
    street.style.setProperty('--p', (reduce ? 0 : ps).toFixed(4));
    gate.style.setProperty('--p', (reduce ? 1 : smooth(.08, .8, pinned(gate))).toFixed(4));
    if (drift && !reduce) { const r = garden.getBoundingClientRect(); garden.style.setProperty('--d', clamp((innerHeight - r.top) / (r.height + innerHeight)).toFixed(4)); }
    if (!reduce) { const travel = Math.max(0, track.scrollWidth - innerWidth); track.style.transform = `translate3d(${(-pinned(veranda) * travel).toFixed(1)}px,0,0)`; }
    glass.style.setProperty('--g', (reduce ? 1 : smooth(.12, .74, pinned(glass))).toFixed(4));
    atrium.style.setProperty('--p', (reduce ? 1 : smooth(0, .7, pinned(atrium))).toFixed(4));

    // which scene owns the middle of the screen, and how far through it are we
    let i = 0; scenes.forEach((s, k) => { if (s.getBoundingClientRect().top <= innerHeight * .5) i = k; });
    const r = scenes[i].getBoundingClientRect();
    const local = clamp((innerHeight * .5 - r.top) / Math.max(1, r.height));
    const a = P[i], b = P[Math.min(i + 1, P.length - 1)];
    dot.setAttribute('cx', (a[0] + (b[0] - a[0]) * local).toFixed(1)); dot.setAttribute('cy', (a[1] + (b[1] - a[1]) * local).toFixed(1));
    if (i !== lastScene) { lastScene = i; links.forEach((l, k) => l.setAttribute('aria-current', k === i ? 'true' : 'false')); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // jump to a scene; the glass lands just before the slide so you see it happen
  function go(i) {
    const el = scenes[i]; if (!el) return;
    const top = el.getBoundingClientRect().top + scrollY + (el === glass ? (el.offsetHeight - innerHeight) * .05 : 0);
    scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
  }
  $$('[data-go]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); go(+a.dataset.go); }));

  const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('on'); io.unobserve(en.target); } }), { threshold: .15 });
  $$('.rise').forEach(el => io.observe(el));

  /* lightbox: all 18 photos, each with its credit */
  const PHOTOS = [
    ['street-facade', 'Street facade'], ['gate-sign', 'Entrance gate'], ['entry-vertical', 'Entry walk'], ['entry-steps-bonsai', 'Stepping stones and bonsai pine'],
    ['garden-path-wall', 'Side garden path'], ['pond-glass-bonsai', 'Koi pond and waterfall from inside'], ['koi-veranda', 'Veranda along the koi pond'],
    ['lounge-skylight-pond', 'Outdoor lounge under the frosted skylight'], ['ext-cantilever-vines', 'Cantilevered upper floor'], ['ext-vines-detail', 'Planters and hanging vines'],
    ['atrium-skylight', 'Atrium up to the skylights'], ['living-wide', 'Double-height living room'], ['living-tv', 'Living room'], ['kitchen', 'Kitchen'],
    ['kitchen-to-living', 'Kitchen to living room'], ['dining-stairs', 'Dining beside the spine stair'], ['dining-to-living', 'Dining to living room'], ['bedroom', 'Main bedroom, upper floor'],
  ];
  const lb = $('#lightbox'), strip = $('#lbStrip'), img = $('#lbImg'), cap = $('#lbCap');
  let cur = 0;
  PHOTOS.forEach(([f, t], k) => {
    const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', `Photo ${k + 1}: ${t}`);
    b.innerHTML = `<img src="assets/thumbs/${f}.jpg" alt="" loading="lazy">`; b.addEventListener('click', () => show(k)); strip.appendChild(b);
  });
  function show(k) {
    cur = (k + PHOTOS.length) % PHOTOS.length; const [f, t] = PHOTOS[cur];
    img.src = `assets/${f}.jpg`; img.alt = t; cap.textContent = `${t} · Vtrop.03 Villa · Photo: Triệu Chiến`;
    [...strip.children].forEach((b, j) => b.setAttribute('aria-current', j === cur ? 'true' : 'false'));
    strip.children[cur].scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  $$('[data-lightbox]').forEach(b => b.addEventListener('click', () => { show(+b.dataset.lightbox); lb.showModal(); }));
  $('#lbClose').addEventListener('click', () => lb.close());
  $('#lbPrev').addEventListener('click', () => show(cur - 1)); $('#lbNext').addEventListener('click', () => show(cur + 1));
  lb.addEventListener('keydown', e => { if (e.key === 'ArrowRight') show(cur + 1); if (e.key === 'ArrowLeft') show(cur - 1); });

  /* enquiry: says plainly that nothing is sent */
  const enq = $('#enquire'), form = $('#enqForm');
  $$('[data-enquire]').forEach(b => b.addEventListener('click', () => { enq.classList.remove('sent'); form.reset(); enq.showModal(); }));
  form.addEventListener('submit', e => { if (e.submitter && e.submitter.value === 'send') { e.preventDefault(); if (form.reportValidity()) enq.classList.add('sent'); } });
})();
