/* hero.js · the 3D desk (you, building a site) and the browser that builds itself as you scroll. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { makeAvatar } from './avatar.js';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };

/* ---------------- the mid-century desk scene ---------------- */
const host = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
host.prepend(renderer.domElement);
const scene = new THREE.Scene();
const world = new THREE.Group(); world.rotation.y = -2.05; world.position.set(.2, 0, 0);
const camera = new THREE.PerspectiveCamera(32, 1, .1, 60);
camera.position.set(4.4, 3.4, 8.6);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(.2, 1.15, 0); controls.enableZoom = false; controls.enablePan = false; controls.enableDamping = true;
controls.minPolarAngle = Math.PI * .28; controls.maxPolarAngle = Math.PI * .47; controls.minAzimuthAngle = -1.1; controls.maxAzimuthAngle = 1.5;
controls.autoRotate = false;

const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .75, ...o });
const WALNUT = M(0x5A3520, { roughness: .55 }), WALNUT_D = M(0x3C2214, { roughness: .6 }), BRASS = M(0xC69A4E, { metalness: .8, roughness: .3 });
const ORANGE = M(0xE8541C, { roughness: .45 }), BLACK = M(0x161514, { roughness: .5 }), CREAM = M(0xEDE5D6), OLIVE = M(0x5F5E33), RUST = M(0x8A3B2C);
const box = (w, h, d, m, x, y, z, p = world) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
const cyl = (r1, r2, h, m, x, y, z, p = world, seg = 20) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o; };

// floor + a round rust-and-cream rug
const floor = new THREE.Mesh(new THREE.CircleGeometry(4.2, 64), M(0x2A1A10, { roughness: .9 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; world.add(floor);
const rug = new THREE.Mesh(new THREE.CircleGeometry(1.9, 64), M(0xC9B48F, { roughness: 1 })); rug.rotation.x = -Math.PI / 2; rug.position.y = .005; rug.receiveShadow = true; world.add(rug);
const rugRing = new THREE.Mesh(new THREE.RingGeometry(1.6, 1.78, 64), RUST); rugRing.rotation.x = -Math.PI / 2; rugRing.position.y = .008; world.add(rugRing);

// desk: walnut top, tapered splayed legs, a drawer block
const desk = new THREE.Group(); desk.position.set(0, 0, -.35); world.add(desk);
box(1.9, .06, .85, WALNUT, 0, .78, 0, desk);
box(.5, .16, .78, WALNUT_D, .62, .67, 0, desk);
for (const [x, z] of [[-.86, -.34], [.86, -.34], [-.86, .34], [.86, .34]]) { const l = cyl(.025, .018, .78, WALNUT_D, x, .39, z, desk, 10); l.rotation.z = x > 0 ? -.08 : .08; l.rotation.x = z > 0 ? .08 : -.08; }
// monitor + keyboard + mouse, and a little plant and mug
const mon = new THREE.Group(); mon.position.set(0, .81, -.18); desk.add(mon);
box(.07, .32, .05, BRASS, 0, .16, 0, mon); box(.3, .015, .18, BRASS, 0, .008, .03, mon);
box(1.02, .62, .04, BLACK, 0, .58, .02, mon);
const scrCanvas = document.createElement('canvas'); scrCanvas.width = 512; scrCanvas.height = 300; const scr = scrCanvas.getContext('2d'); const scrTex = new THREE.CanvasTexture(scrCanvas); scrTex.colorSpace = THREE.SRGBColorSpace;
const screen = new THREE.Mesh(new THREE.PlaneGeometry(.96, .56), new THREE.MeshBasicMaterial({ map: scrTex, toneMapped: false })); screen.position.set(0, .58, .045); mon.add(screen);
box(.5, .02, .16, CREAM, -.05, .82, .2, desk); box(.07, .025, .11, CREAM, .32, .82, .22, desk);
cyl(.05, .045, .1, ORANGE, -.72, .86, .12, desk); // mug
const pot = cyl(.09, .07, .16, CREAM, .72, .89, -.22, desk);
for (let i = 0; i < 7; i++) { const leaf = new THREE.Mesh(new THREE.SphereGeometry(.07, 8, 6), OLIVE); leaf.scale.set(.6, 1.6, .25); const a = i / 7 * Math.PI * 2; leaf.position.set(.72 + Math.cos(a) * .06, 1.08 + (i % 2) * .05, -.22 + Math.sin(a) * .06); leaf.rotation.set(Math.sin(a) * .5, a, Math.cos(a) * .5); leaf.castShadow = true; desk.add(leaf); }
// orange shell chair (Eames-ish) on a swivel base
const chair = new THREE.Group(); chair.position.set(0, 0, .55); world.add(chair);
const shell = new THREE.Mesh(new THREE.SphereGeometry(.42, 28, 16, 0, Math.PI * 2, Math.PI * .5, Math.PI * .5), ORANGE); shell.scale.set(1, .45, 1); shell.position.y = .58; shell.castShadow = true; chair.add(shell);
const back = new THREE.Mesh(new THREE.CylinderGeometry(.4, .38, .45, 28, 1, true, Math.PI * .35, Math.PI * 1.3), ORANGE); back.material = ORANGE.clone(); back.material.side = THREE.DoubleSide; back.position.set(0, .8, .02); back.rotation.y = Math.PI; back.castShadow = true; chair.add(back);
cyl(.025, .025, .4, BRASS, 0, .3, 0, chair, 10);
for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + Math.PI / 4; const l = box(.42, .025, .04, BLACK, Math.cos(a) * .2, .05, Math.sin(a) * .2, chair); l.rotation.y = -a; }
// credenza behind with records, a framed print and an arc lamp
const cred = new THREE.Group(); cred.position.set(-.1, 0, 1.75); cred.rotation.y = Math.PI; world.add(cred);
box(2.2, .5, .45, WALNUT, 0, .45, 0, cred); for (const x of [-.6, 0, .6]) box(.68, .42, .01, WALNUT_D, x, .45, .23, cred);
for (const x of [-1, 1]) { const l = cyl(.02, .015, .2, BRASS, x * 1.0, .1, 0, cred, 8); }
for (let i = 0; i < 9; i++) box(.02, .3, .3, [RUST, OLIVE, CREAM, ORANGE][i % 4], -.9 + i * .035, .85, 0, cred);
box(.9, .62, .03, CREAM, .3, 1.5, -.1, cred); box(.78, .5, .035, M(0x1F3A2C), .3, 1.5, -.08, cred); // framed print
const sun = new THREE.Mesh(new THREE.CircleGeometry(.13, 32), ORANGE); sun.position.set(.42, 1.56, -.06); cred.add(sun);
const lamp = new THREE.Group(); lamp.position.set(-1.35, 0, -1.25); lamp.rotation.y = Math.PI * .85; world.add(lamp);
cyl(.2, .22, .06, BLACK, 0, .03, 0, lamp);
const arc = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(-.05, 1.4, .1), new THREE.Vector3(-.6, 2.1, .5), new THREE.Vector3(-1.15, 1.95, .75)]), 40, .018, 8), BRASS); lamp.add(arc);
const dome = new THREE.Mesh(new THREE.SphereGeometry(.24, 24, 12, 0, Math.PI * 2, 0, Math.PI * .5), BRASS); dome.position.set(-1.15, 1.95, .75); dome.material = BRASS.clone(); dome.material.side = THREE.DoubleSide; lamp.add(dome);
const bulb = new THREE.PointLight(0xffb36b, 6, 4, 2); bulb.position.set(-1.15, 1.8, .75); lamp.add(bulb);

// the avatar, seated in the chair facing the desk
const you = makeAvatar(THREE); you.group.position.set(0, 0, .55); you.group.rotation.y = Math.PI; world.add(you.group);

scene.add(world);
// lights: warm key, orange rim, soft fill
scene.add(new THREE.HemisphereLight(0xfff1e0, 0x1a0f08, .55));
const key = new THREE.DirectionalLight(0xffe2c0, 1.6); key.position.set(3, 5, 4); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.camera.left = -3; key.shadow.camera.right = 3; key.shadow.camera.top = 3; key.shadow.camera.bottom = -3; scene.add(key);
const rim = new THREE.DirectionalLight(0xff6a2a, 1.4); rim.position.set(-3, 2.5, -3); scene.add(rim);

// The canvas fills the whole hero, but the camera is framed on the left column
// (or the top band on phones), so the desk keeps its old size and position and
// the rest of the room carries on underneath the browser card.
function size() {
  const r = host.getBoundingClientRect(), W = r.width, H = r.height, phone = matchMedia('(max-width:860px)').matches;
  const copyEl = document.getElementById('copy'), footEl = document.getElementById('foot');
  let top, bottom;
  if (phone) {
    // reserve the buttons' space under the card first, then frame the room between headline and card
    const stick = host.parentElement;
    stick.style.setProperty('--foot', Math.ceil(r.bottom - footEl.getBoundingClientRect().top) + 'px');
    top = Math.max(0, copyEl.getBoundingClientRect().bottom - r.top);
    // the rug's front edge tucks just under the card's top (a small overlap, like desktop)
    const br = document.getElementById('browser').getBoundingClientRect();
    bottom = Math.max(0, r.bottom - (br.top + br.height * .12));
  } else {
    // the room is framed between the headline block and the buttons, so text never sits on it
    top = Math.max(0, copyEl.getBoundingClientRect().bottom - r.top - H * .02);
    bottom = Math.max(0, r.bottom - footEl.getBoundingClientRect().top - H * .02);
  }
  const fw = phone ? W : W * 5 / 12, fh = Math.max(120, H - top - bottom);
  renderer.setSize(W, H, false); camera.aspect = fw / fh; camera.fov = phone ? 32 : 27;
  camera.setViewOffset(fw, fh, 0, -top, W, H); camera.updateProjectionMatrix();
}
size(); addEventListener('resize', size); document.fonts?.ready.then(size);

/* ---------------- the website that builds itself ---------------- */
const page = document.getElementById('page'), wire = document.getElementById('wire'), cursor = document.getElementById('cursor'), stageEl = document.getElementById('stage'), url = document.getElementById('url'), browser = document.getElementById('browser');
// each piece: [label, x%, y%, w%, h%, appears from, to]
// each piece traces the real Umalas hero: [label, x%, y%, w%, h%, appears from, to]
const PIECES = [
  ['NAV', 1.5, 1.6, 97, 8.6, .06, .12], ['LOGO', 3.6, 2.6, 15, 5.8, .12, .16], ['BUTTON', 85.2, 1.8, 11.2, 5.4, .16, .2],
  ['HERO IMAGE', 0, 11, 100, 89, .2, .32], ['HEADLINE', 3.2, 12, 40.5, 23, .32, .4]];
const boxes = PIECES.map(([l, x, y, w, h]) => { const d = document.createElement('div'); d.className = 'box'; Object.assign(d.style, { left: x + '%', top: y + '%', width: w + '%', height: h + '%' }); d.innerHTML = `<b>${l} · ${w}×${h}</b>`; wire.appendChild(d); return d; });
const bars = [[57, 13, 12, .4, .44], [57, 16.6, 8.5, .43, .47]].map(([x, y, w, a, b]) => { const d = document.createElement('div'); d.className = 'bar-txt'; Object.assign(d.style, { left: x + '%', top: y + '%', width: w + '%' }); wire.appendChild(d); return { d, a, b }; });
const icons = [['★', 70, 3.2, .47], ['⌂', 74.5, 3.2, .5], ['✉', 79, 3.2, .53]].map(([t, x, y, a]) => { const d = document.createElement('div'); d.className = 'ico'; d.textContent = t; Object.assign(d.style, { left: x + '%', top: y + '%' }); wire.appendChild(d); return { d, a }; });
// cursor path keyframes: [progress, x%, y%]
const PATH = [[0, 50, 50], [.06, 1.5, 1.6], [.12, 98.5, 10.2], [.14, 3.6, 2.6], [.16, 18.6, 8.4], [.17, 85.2, 1.8], [.2, 96.4, 7.2], [.21, 1, 11], [.32, 99, 98], [.33, 3.2, 12], [.4, 43.7, 35], [.44, 65, 18], [.5, 79, 4], [.56, 50, 60], [.7, 92, 4], [.85, 92, 4], [1, 92, 4]];
const STAGES = [[0, 'BLANK PAGE'], [.06, 'LAYOUT'], [.4, 'CONTENT'], [.56, 'PHOTOGRAPHY'], [.66, 'TYPE + COLOUR'], [.82, 'POLISH'], [.9, 'LIVE']];
function cursorAt(p) { let i = 0; while (i < PATH.length - 2 && PATH[i + 1][0] < p) i++; const [a, ax, ay] = PATH[i], [b, bx, by] = PATH[i + 1]; const t = sm(a, b, p); return [ax + (bx - ax) * t, ay + (by - ay) * t]; }

const shot = new Image(); shot.src = 'assets/work/umalas.jpg';
function drawScreen(p) {
  const c = scr, W = 512, H = 300; c.fillStyle = '#0e0d0c'; c.fillRect(0, 0, W, H);
  const done = sm(.6, .8, p);
  if (done > 0 && shot.complete) { c.globalAlpha = done; c.drawImage(shot, 0, 0, W, H); c.globalAlpha = 1; }
  c.strokeStyle = '#FF5A1F'; c.lineWidth = 2; c.setLineDash([6, 4]);
  PIECES.forEach(([l, x, y, w, h, a, b]) => { const k = sm(a, b, p) * (1 - sm(.66, .8, p)); if (k > 0) c.strokeRect(x / 100 * W, y / 100 * H, w / 100 * W * k, h / 100 * H * k); });
  c.setLineDash([]); scrTex.needsUpdate = true;
}

const hero = document.getElementById('hero'), siteEl = page.querySelector('.site');
function fitSite() { const k = page.clientWidth / 1440; siteEl.style.setProperty('--k', k); siteEl.style.setProperty('--vh', Math.round(page.clientHeight / k) + 'px'); last = -1; }
new ResizeObserver(fitSite).observe(page);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let onScreen = true, running = true; // pause the 3D loop once the hero has scrolled away
new IntersectionObserver(e => { onScreen = e[0].isIntersecting; if (onScreen && !running) { running = true; requestAnimationFrame(frame); } }).observe(hero);
let last = -1;
function frame() {
  if (!onScreen) { running = false; return; }
  const r = hero.getBoundingClientRect(), p = clamp(-r.top / Math.max(1, r.height - innerHeight));
  if (Math.abs(p - last) > .0005) {
    last = p;
    PIECES.forEach((pc, k) => { const t = sm(pc[5], pc[6], p); boxes[k].style.setProperty('--sx', t); boxes[k].style.setProperty('--sy', t); });
    bars.forEach(({ d, a, b }) => d.style.setProperty('--sx', sm(a, b, p)));
    icons.forEach(({ d, a }) => d.style.setProperty('--s', sm(a, a + .03, p)));
    page.style.setProperty('--clean', sm(.66, .8, p));
    const site = siteEl;
    site.style.setProperty('--done', sm(.56, .62, p)); site.style.setProperty('--photo', sm(.56, .66, p)); site.style.setProperty('--type', sm(.66, .74, p));
    browser.style.setProperty('--done', sm(.88, .92, p));
    const [cx, cy] = cursorAt(p); cursor.style.setProperty('--cx', cx / 100 * page.clientWidth + 'px'); cursor.style.setProperty('--cy', cy / 100 * page.clientHeight + 'px');
    cursor.style.opacity = 1 - sm(.88, .92, p);
    let st = STAGES[0][1]; STAGES.forEach(([a, s]) => { if (p >= a) st = s; }); stageEl.textContent = st;
    url.textContent = p > .88 ? 'umalas-house.concept' : p > .06 ? 'untitled.html · editing' : 'untitled.html';
    drawScreen(p);
  }
  // typing: hands bob while the site is being built, rest when it's live
  const t = reduce ? 0 : performance.now() / 1000, typing = p < .88 ? 1 : 0;
  you.arms.forEach(({ el, sx }) => { el.rotation.x = -.5 + Math.sin(t * 14 + sx * 1.7) * .06 * typing; });
  you.head.rotation.x = Math.sin(t * 1.3) * .03 - .05 * typing; you.head.rotation.y = typing ? Math.sin(t * .6) * .08 : .35;
  controls.update(); renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
