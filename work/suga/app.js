import * as THREE from 'three';
import { makeKoi } from './koi.js';

/* =====================================================================
   SUGA: the companion. One paper koi on a fixed transparent canvas. It
   hangs over the hero table, then swims to an anchor beside each section,
   turns toward the pointer, and opens to bamboo ribs in the craft section.
   ===================================================================== */

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const isPhone = () => innerWidth < 860;

/* ---------- renderer ------------------------------------------------- */
const canvas = document.getElementById('koi');
let renderer = null;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { canvas.remove(); }
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(30, innerWidth / innerHeight, .1, 100); cam.position.set(0, 0, 14);
let koi = null, halo = null;
if (renderer) {
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  scene.add(new THREE.HemisphereLight(0xFFF4E6, 0xB8A890, 1.15));
  const key = new THREE.DirectionalLight(0xFFF1DC, .85); key.position.set(-4, 6, 8); scene.add(key);
  koi = makeKoi(THREE); scene.add(koi.group);
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, 'rgba(255,214,150,.55)'); gr.addColorStop(1, 'rgba(255,214,150,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthWrite: false, transparent: true })); scene.add(halo);
}
function size() {
  cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
  if (renderer) { renderer.setPixelRatio(Math.min(devicePixelRatio, isPhone() ? 1.5 : 1.75)); renderer.setSize(innerWidth, innerHeight, false); }
}
addEventListener('resize', size); size();
const worldW = () => 2 * 14 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.aspect;
const at = (nx, ny) => { const v = new THREE.Vector3(nx * 2 - 1, -(ny * 2 - 1), .5).unproject(cam); return cam.position.clone().add(v.sub(cam.position).normalize().multiplyScalar(14)); };

/* ---------- sections and the koi's anchor in each ---------------------- */
const secs = [...document.querySelectorAll('main > section')];
const hero = document.getElementById('koi-room'), plate = document.getElementById('plate');
const craft = document.getElementById('craft'), lamps = document.getElementById('lamps'), track = document.getElementById('track');
// keep the big SUGA word clear of the intro card: the CSS reads the card's height
const intro = hero.querySelector('.intro');
const setIntro = () => hero.style.setProperty('--intro-h', intro.offsetHeight + 'px');
new ResizeObserver(setIntro).observe(intro); setIntro();
const pinned = el => { const r = el.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)); };
const callouts = [...document.querySelectorAll('.co')].map(el => { const [a, b] = el.dataset.at.split(' ').map(Number); return { el, a, b }; });

function plateBox() {
  // where the photo actually draws (object-fit: cover, position 50% 40%), in screen px
  const r = plate.getBoundingClientRect(), iw = 1086, ih = 992, s = Math.max(r.width / iw, r.height / ih);
  const dw = iw * s, dh = ih * s;
  return { x: r.left + (r.width - dw) * .5, y: r.top + (r.height - dh) * .4, w: dw, h: dh, bottom: r.bottom };
}
function heroAnchor() {
  // the photo's original lantern sat at ~57% x, 30% y; follow the plate as it scrolls
  const b = plateBox(), x = b.x + .57 * b.w, y = b.y + .3 * b.h;
  return { nx: x / innerWidth, ny: y / innerHeight, len: Math.min(isPhone() ? .7 : .36, .34 * b.w / innerWidth) };
}

/* ---------- hanging cables: one from each hook up to the ceiling beam ---------- */
// The wires are drawn here, not in the photo, so both always meet the koi's hooks.
// In the hero they follow the hooks; when the koi swims off they stay hanging in
// the room (pinned to the photo) and it re-hooks when it comes back.
const cables = [];
if (renderer) {
  const m = new THREE.MeshBasicMaterial({ color: 0xE4DCCE, transparent: true, opacity: .9, toneMapped: false });
  for (let i = 0; i < 2; i++) {
    const line = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 6, 1, true), m);
    const end = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), m);
    scene.add(line, end);
    cables.push({ line, end, rest: null, bot: new THREE.Vector3(), seen: false });
  }
}
const UP = new THREE.Vector3(0, 1, 0), tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();
function hangCables(T, settled) {
  cam.updateMatrixWorld(); const b = plateBox(), pxW = worldW() / innerWidth;
  const show = b.bottom > 0;
  for (let i = 0; i < cables.length; i++) {
    const c = cables[i]; c.line.visible = c.end.visible = show; if (!show) continue;
    const hook = koi.hooks[i].localToWorld(tmpA.set(0, .06, 0));   // top of the ring
    tmpB.copy(hook).project(cam);
    const hx = (tmpB.x + 1) / 2 * innerWidth, hy = (1 - tmpB.y) / 2 * innerHeight;
    const rest = c.rest && { x: b.x + c.rest[0] * b.w, y: b.y + c.rest[1] * b.h };
    const attached = T.sec === 0 && settled;   // hooked on while the koi hangs at its spot in the room
    if (!attached && !rest) { c.line.visible = c.end.visible = false; continue; }
    let goal;
    if (attached) { c.rest = [(hx - b.x) / b.w, (hy - b.y) / b.h]; goal = hook; }
    else goal = at(rest.x / innerWidth, rest.y / innerHeight);
    if (!c.seen || reduce) { c.bot.copy(goal); c.seen = true; } else c.bot.lerp(goal, attached ? (c.was ? 1 : .35) : .25);
    c.was = attached;
    const bx = c.rest[0] * b.w + b.x;   // hang straight down from the beam above the hook
    const top = at(bx / innerWidth, b.y / innerHeight);
    const dir = tmpB.copy(top).sub(c.bot), len = dir.length();
    c.line.position.copy(c.bot).addScaledVector(dir, .5);
    c.line.quaternion.setFromUnitVectors(UP, dir.normalize());
    c.line.scale.set(pxW * .75, len, pxW * .75);
    c.end.position.copy(c.bot); c.end.scale.setScalar(pxW * (attached ? .1 : 2));
  }
}
function target() {
  const mid = innerHeight * .5; let i = 0;
  secs.forEach((s, k) => { if (s.getBoundingClientRect().top <= mid) i = k; });
  const ph = isPhone();
  const id = secs[i].id;
  if (id === 'koi-room') { const h = heroAnchor(); return { sec: 0, nx: h.nx, ny: h.ny, len: h.len, glow: .35, ribs: 0, face: 'free' }; }
  if (id === 'craft') {
    const p = pinned(craft);
    return { sec: 1, nx: ph ? .5 : .62, ny: ph ? .52 : .44, len: ph ? .82 : .5, glow: .9, ribs: smooth(.14, .4, p) * (1 - smooth(.74, .94, p)), face: 'show', p };
  }
  if (id === 'lamps') return { sec: 2, nx: ph ? .78 : .8, ny: ph ? .045 : .15, len: ph ? .24 : .2, glow: .35, ribs: 0, face: 'free' };
  if (id === 'room') return { sec: 3, nx: ph ? .78 : .84, ny: ph ? .045 : .16, len: ph ? .24 : .19, glow: .35, ribs: 0, face: 'free' };
  if (id === 'care') return { sec: 4, nx: ph ? .78 : .82, ny: ph ? .045 : .17, len: ph ? .24 : .18, glow: .35, ribs: 0, face: 'free' };
  return { sec: 5, nx: ph ? .78 : .72, ny: ph ? .045 : .36, len: ph ? .24 : .22, glow: .45, ribs: 0, face: 'free' };
}

/* ---------- pointer ------------------------------------------------- */
const ptr = new THREE.Vector2(.5, .5); let ptrSeen = false;
addEventListener('pointermove', e => { ptr.set(e.clientX / innerWidth, e.clientY / innerHeight); ptrSeen = true; }, { passive: true });

/* ---------- nav, reveals, rail ---------------------------------------- */
const navLinks = [...document.querySelectorAll('.rail a')];
let burst = 0;
function go(sec) {
  const el = secs[sec]; if (!el) return; burst = 1.4;
  const y = el.getBoundingClientRect().top + scrollY + (el.id === 'craft' ? innerHeight * .2 : 0);
  scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
}
navLinks.forEach(a => a.addEventListener('click', e => { e.preventDefault(); go(+a.dataset.sec); }));
document.querySelectorAll('[data-go]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); go(+a.dataset.go); }));
document.querySelector('.mark').addEventListener('click', e => { e.preventDefault(); go(0); });
const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { en.target.classList.add('on'); io.unobserve(en.target); } }), { threshold: .15 });
document.querySelectorAll('.in').forEach(el => io.observe(el));

/* ---------- room tap points ------------------------------------------ */
document.querySelectorAll('.spot').forEach(b => b.addEventListener('click', () => {
  const tip = document.getElementById(b.dataset.tip), open = !tip.classList.contains('on');
  document.querySelectorAll('.tip').forEach(t => t.classList.remove('on')); document.querySelectorAll('.spot').forEach(s => s.setAttribute('aria-expanded', 'false'));
  if (open) { tip.classList.add('on'); b.setAttribute('aria-expanded', 'true'); }
}));

/* ---------- cart / order slip ---------------------------------------- */
const CATALOG = { koi: ['Koi', 8900], hyotan: ['Hyōtan', 3400], take: ['Take', 5200], tamago: ['Tamago', 3900], tsuki: ['Tsuki', 6500] };
const cart = {};
const peso = n => '₱ ' + n.toLocaleString('en-PH');
const linesEl = document.getElementById('lines'), totalEl = document.getElementById('total'), countEl = document.getElementById('cartCount'), cartBtn = document.getElementById('cartBtn');
const toast = document.getElementById('toast'); let toastT;
function renderCart() {
  const ids = Object.keys(cart).filter(k => cart[k] > 0);
  linesEl.innerHTML = ids.length ? '' : '<li class="empty">Nothing yet. Add a lamp and it lands here.</li>';
  let total = 0, n = 0;
  for (const id of ids) {
    const [name, price] = CATALOG[id], q = cart[id]; total += price * q; n += q;
    const li = document.createElement('li');
    li.innerHTML = `<span>${name}</span><span class="q"><button type="button" aria-label="One fewer ${name}" data-dec="${id}">−</button><span>${q}</span><button type="button" aria-label="One more ${name}" data-inc="${id}">+</button></span><span>${peso(price * q)}</span>`;
    linesEl.appendChild(li);
  }
  totalEl.innerHTML = `${peso(total)} <small>sample prices</small>`;
  countEl.textContent = n; countEl.classList.toggle('on', n > 0); cartBtn.setAttribute('aria-label', `Order slip, ${n} item${n === 1 ? '' : 's'}`);
  try { localStorage.setItem('suga-cart', JSON.stringify(cart)); } catch (e) {}
}
function add(id) {
  cart[id] = (cart[id] || 0) + 1; renderCart(); burst = 1.2;
  toast.textContent = `${CATALOG[id][0]} added to your order slip`; toast.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toast.classList.remove('on'), 2200);
}
document.addEventListener('click', e => {
  const a = e.target.closest('[data-add]'); if (a) add(a.dataset.add);
  const inc = e.target.closest('[data-inc]'); if (inc) { cart[inc.dataset.inc]++; renderCart(); }
  const dec = e.target.closest('[data-dec]'); if (dec) { cart[dec.dataset.dec] = Math.max(0, cart[dec.dataset.dec] - 1); renderCart(); }
});
try { Object.assign(cart, JSON.parse(localStorage.getItem('suga-cart') || '{}')); } catch (e) {}
renderCart();
cartBtn.addEventListener('click', () => { burst = 1.2; document.getElementById('order').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); });
document.getElementById('placeOrder').addEventListener('click', () => {
  const n = Object.values(cart).reduce((a, b) => a + b, 0), sent = document.getElementById('sent');
  sent.textContent = n ? 'Thank you. SUGA is a concept shop, so this order was not placed and nothing was charged.' : 'Your slip is empty. Add a lamp first.';
  sent.classList.add('on');
});

/* ---------- frame ------------------------------------------------- */
const pos = new THREE.Vector3(), tmp = new THREE.Vector3();
let scl = 0, glow = .35, ribs = 0, yaw = 0, pitch = 0, swim = 0, facing = 0, first = true, hidden = false, lastSec = -1;
document.addEventListener('visibilitychange', () => { hidden = document.hidden; });

function frame(now) {
  requestAnimationFrame(frame);
  const t = now * .001, T = target();

  // DOM work runs even without WebGL
  if (T.sec !== lastSec) { lastSec = T.sec; navLinks.forEach((a, i) => a.setAttribute('aria-current', i === Math.min(T.sec, 4) && T.sec < 5 ? 'true' : 'false')); }
  const cp = pinned(craft); callouts.forEach(c => c.el.classList.toggle('on', T.sec === 1 && cp >= c.a && cp < c.b));
  const lp = pinned(lamps); const travel = Math.max(0, track.scrollWidth - innerWidth);
  track.style.transform = `translate3d(${(-lp * travel).toFixed(1)}px,0,0)`;

  if (!renderer || hidden) return;
  const goal = at(T.nx, T.ny), goalS = T.len * worldW() / koi.length;
  if (first) { pos.copy(goal); scl = goalS; first = false; }
  const k = reduce ? 1 : (T.sec === 0 ? .2 : .045);
  const before = pos.clone();
  pos.lerp(goal, k); scl += (goalS - scl) * (reduce ? 1 : .05);
  glow += (T.glow - glow) * .05; ribs += (T.ribs - ribs) * (reduce ? 1 : .12);
  const vel = pos.distanceTo(before) * 60;
  burst = Math.max(0, burst - 1 / 60);
  swim += ((reduce ? 0 : clamp(vel * .6 + burst * .6)) - swim) * .08;

  // face where it's swimming; when resting, look toward the pointer
  const dx = goal.x - pos.x;
  if (Math.abs(dx) > .3 && !reduce) facing = dx > 0 ? Math.PI : 0;
  else if (T.face === 'show' || T.sec === 0) facing = 0;
  const kp = koi.group.position; tmp.copy(kp).project(cam);
  const px = (tmp.x + 1) / 2, py = (1 - tmp.y) / 2;
  const look = (ptrSeen && !reduce && T.face === 'free') ? clamp((ptr.x - px) * 1.6, -1, 1) : 0;
  const lookY = (ptrSeen && !reduce && T.face === 'free') ? clamp((ptr.y - py) * 1.2, -1, 1) : 0;
  const wantYaw = facing + (facing === 0 ? -look * .55 : look * .55) + (T.face === 'show' ? -.28 : 0);
  yaw += (wantYaw - yaw) * .06; pitch += ((-lookY * .22) - pitch) * .06;

  koi.group.position.copy(pos); koi.group.position.y += reduce ? 0 : Math.sin(t * .8) * .06 * scl / .5;
  koi.group.scale.setScalar(scl);
  koi.group.rotation.set(0, yaw, (facing === 0 ? pitch : -pitch) + (reduce ? 0 : Math.sin(t * .6) * .025));
  koi.update(reduce ? 0 : t, { swim, ribs, glow });
  koi.group.updateMatrixWorld(); hangCables(T, pos.distanceTo(goal) < worldW() * .03);
  halo.position.copy(pos); halo.scale.set(koi.length * scl * 1.25, koi.length * scl * .62, 1); halo.material.opacity = clamp(.55 + glow * .5 - ribs * .3);
  renderer.render(scene, cam);
}
requestAnimationFrame(frame);
window.__suga = { cart, target, koi };
