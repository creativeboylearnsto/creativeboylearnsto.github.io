import * as THREE from 'three';

/* ======================================================================
   Casa Alon: one continuous scene. Scroll position (0..1) drives the
   camera along seven waypoints, lifts the roof, and moves the sun.
   ====================================================================== */

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = document.getElementById('world');
const spacer = document.getElementById('spacer');
const loading = document.getElementById('loading');

/* ---------- waypoints: t on the track, camera position, look target -- */
const K = [
  { t: 0,     name: 'Arrive',    p: [62, 46, 92],   g: [0, 1, 6],      m: 1.35 },
  { t: 0.165, name: 'The land',  p: [-38, 20, 42],  g: [2, 0, 6],      m: 1.45 },
  { t: 0.31,  name: 'The house', p: [19, 5.5, 21],  g: [0, 3.4, 0],    m: 1.6  },
  { t: 0.50,  name: 'Inside',    p: [14, 31, 22],   g: [0, 3, 0],      m: 1.55 },
  { t: 0.675, name: 'The light', p: [-17, 8, 23],   g: [1, 2.6, 3],    m: 1.6  },
  { t: 0.83,  name: 'The cove',  p: [-8, 13, 72],   g: [0, 1, 6],      m: 1.3  },
  { t: 1,     name: 'The door',  p: [6, 2.6, -27],  g: [0, 3, -4],     m: 1.25 },
];
// sun: 0 = sunrise behind the house (east), 1 = sunset over the sea (west)
const SUN = [[0, .82], [.56, .82], [.60, .05], [.755, .90], [.80, .86], [.885, .88], [.95, .995], [1, .995]];

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };
const lerp = (a, b, u) => a + (b - a) * u;
function table(T, t) {
  for (let i = 0; i < T.length - 1; i++) if (t <= T[i + 1][0]) return lerp(T[i][1], T[i + 1][1], smooth(T[i][0], T[i + 1][0], t));
  return T[T.length - 1][1];
}

/* ---------- WebGL or posters ----------------------------------------- */
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  if (!renderer.getContext()) throw new Error('no gl');
} catch (e) {
  document.documentElement.classList.add('no-webgl');
  renderer = null;
}

const isPhone = () => innerWidth < 760;
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(32, innerWidth / innerHeight, 0.1, 900);

if (renderer) {
  renderer.setPixelRatio(Math.min(devicePixelRatio, isPhone() ? 1.5 : 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
}
scene.fog = new THREE.Fog(0xEEC9A0, 90, 320);

/* ---------- materials ---------------------------------------------- */
const M = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .88, ...o });
const mat = {
  stone: M(0xECE6DA), stoneDark: M(0xD9CFBE), chalk: M(0xF7F4EE), narra: M(0x9A6A43, { roughness: .7 }),
  narraDark: M(0x7A5233, { roughness: .7 }), roof: M(0x3A4044, { roughness: .8 }),
  capiz: M(0xF3EEE2, { roughness: .45, transparent: true, opacity: .86, emissive: 0xFFC27A, emissiveIntensity: 0 }),
  glass: M(0x9FC6BF, { roughness: .08, metalness: .2, transparent: true, opacity: .45, emissive: 0xFFC27A, emissiveIntensity: 0 }),
  water: M(0x6FB2AE, { roughness: .18, metalness: .1, emissive: 0x3FA7A0, emissiveIntensity: 0 }),
  sea: M(0x7FB4B0, { roughness: .25, metalness: .05 }),
  sand: M(0xE8D9BE), lawn: M(0xA7B98A), leaf: M(0x5E7F55, { side: THREE.DoubleSide }), trunk: M(0x8A6D52),
  tree: M(0xB9C9A0, { flatShading: true }), hill: M(0xA9B88E, { flatShading: true }), rock: M(0xC9C0B0, { flatShading: true }),
  fabric: M(0xE7DCCB), rug: M(0xC9A27E), door: M(0x8A5A34, { roughness: .6, emissive: 0xFFB060, emissiveIntensity: 0 }),
  lantern: M(0xF7F4EE, { emissive: 0xFFC27A, emissiveIntensity: 0 }),
};
let lampShades = null;
const box = (w, h, d, m, x, y, z, parent) => {
  const g = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  g.position.set(x, y, z); g.castShadow = g.receiveShadow = true; parent.add(g); return g;
};

/* ---------- land and sea -------------------------------------------- */
const land = new THREE.Group(); scene.add(land);
const ground = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), mat.sand);
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; land.add(ground);

const shoreZ = x => 31 + 0.0045 * x * x;             // a cove: the beach curves out into headlands
const seaShape = new THREE.Shape();
seaShape.moveTo(-450, -shoreZ(-450));
for (let x = -450; x <= 450; x += 10) seaShape.lineTo(x, -shoreZ(x));
seaShape.lineTo(450, -500); seaShape.lineTo(-450, -500);
const sea = new THREE.Mesh(new THREE.ShapeGeometry(seaShape, 4), mat.sea);
sea.rotation.x = -Math.PI / 2; sea.position.y = 0.06; sea.receiveShadow = true; land.add(sea);
const foamPts = []; for (let x = -160; x <= 160; x += 2) foamPts.push(new THREE.Vector3(x, .1, shoreZ(x) - .4));
const foam = new THREE.Line(new THREE.BufferGeometry().setFromPoints(foamPts), new THREE.LineBasicMaterial({ color: 0xFBF8F1, transparent: true, opacity: .8 }));
land.add(foam);
const wet = new THREE.Mesh(new THREE.ShapeGeometry((() => {
  const s = new THREE.Shape(); s.moveTo(-160, -(shoreZ(-160) - 2.5));
  for (let x = -160; x <= 160; x += 4) s.lineTo(x, -(shoreZ(x) - 2.5));
  for (let x = 160; x >= -160; x -= 4) s.lineTo(x, -shoreZ(x)); return s; })(), 2), M(0xDCC9A8));
wet.rotation.x = -Math.PI / 2; wet.position.y = .03; wet.receiveShadow = true; land.add(wet);

const lawn = new THREE.Mesh(new THREE.CircleGeometry(17, 64), mat.lawn);
lawn.rotation.x = -Math.PI / 2; lawn.position.set(-1, .02, -2); lawn.receiveShadow = true; land.add(lawn);

const hill = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), mat.hill);
hill.scale.set(170, 42, 70); hill.position.set(0, -18, -130); hill.receiveShadow = true; land.add(hill);
for (const [x, z, s] of [[-62, 40, 9], [-70, 50, 6], [-55, 52, 5], [64, 46, 8], [72, 36, 6], [58, 56, 5], [-78, 30, 7], [80, 30, 6]]) {
  const r = new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), mat.rock);
  r.position.set(x, s * .35, z); r.rotation.set(x, z, s); r.castShadow = r.receiveShadow = true; land.add(r);
}

// deterministic scatter of model trees (sphere on a stick, like an architect's model)
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const treeGeo = new THREE.IcosahedronGeometry(1, 1), stickGeo = new THREE.CylinderGeometry(.12, .16, 1, 6);
// keep every camera's line of sight to the house clear
const sightlines = K.map(k => [new THREE.Vector2(k.p[0], k.p[2]), new THREE.Vector2(k.g[0], k.g[2])]);
const blocksView = (x, z) => sightlines.some(([a, b]) => {
  const ab = b.clone().sub(a), ap = new THREE.Vector2(x, z).sub(a);
  const u = clamp(ap.dot(ab) / ab.lengthSq());
  return a.clone().add(ab.multiplyScalar(u)).distanceTo(new THREE.Vector2(x, z)) < 9;
});
for (let i = 0; i < 90; i++) {
  const a = rnd() * Math.PI * 2, r = 26 + rnd() * 80;
  const x = Math.cos(a) * r, z = Math.sin(a) * r * .8 - 18;
  if (z > shoreZ(x) - 10 || (Math.abs(x) < 10 && z < -6 && z > -45) || blocksView(x, z)) continue;
  if (z > -14 && Math.abs(x) < 34) continue;                                   // open garden around the house
  const h = 2.6 + rnd() * 3, s = 1.3 + rnd() * 1.4;
  const st = new THREE.Mesh(stickGeo, mat.trunk); st.scale.y = h; st.position.set(x, h / 2, z); st.castShadow = true; land.add(st);
  const c = new THREE.Mesh(treeGeo, mat.tree); c.scale.set(s, s * 1.1, s); c.position.set(x, h + s * .6, z); c.castShadow = c.receiveShadow = true; land.add(c);
}
function palm(x, z, h, lean = .9) {
  const g = new THREE.Group(); g.position.set(x, 0, z); land.add(g);
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(lean * .35, h * .5, .1), new THREE.Vector3(lean, h, .2)]);
  const t = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, .2, 8), mat.trunk); t.castShadow = true; g.add(t);
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2 + h, L = 3.6;
    const pts = [0, .25, .5, .75, 1].map(u => new THREE.Vector3(Math.cos(a) * L * u, -1.6 * u * u + .5 * u, Math.sin(a) * L * u));
    const f = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, .28, 3), mat.leaf);
    f.position.set(lean, h, .2); f.castShadow = true; g.add(f);
  }
}
for (const [x, z, h, l] of [[-12, 6, 9, .9], [-10.5, 11, 7.5, -.7], [12.5, -3, 8.5, .9], [-19, 21, 8.5, 1.1], [-14, -9, 8, .6], [24, 4, 9, -.9]]) if (!blocksView(x, z)) palm(x, z, h, l);

// paths: stepping stones to the beach, a lantern-lit path to the door
for (let i = 0; i < 9; i++) box(1.4, .12, .9, mat.stoneDark, 5 + Math.sin(i * .7) * .8, .06, 12.2 + i * 2.1, land);
const lanterns = [];
for (let i = 0; i < 7; i++) {
  box(1.6, .12, 1.1, mat.stoneDark, 0, .06, -6.5 - i * 2.4, land);
  if (i % 2 === 0) for (const s of [-1, 1]) {
    const l = box(.22, .7, .22, mat.lantern, s * 1.5, .35, -7 - i * 2.4, land); lanterns.push(l);
  }
}

/* ---------- textures drawn in code ---------------------------------- */
function canvasTex(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
const stoneTex = canvasTex(512, 256, (g, w, h) => {
  g.fillStyle = '#D9CEBB'; g.fillRect(0, 0, w, h);
  let r = 3; const rr = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  for (let y = 0, row = 0; y < h; y += 32, row++) for (let x = -(row % 2) * 40; x < w; x += 80) {
    const l = 88 + rr() * 6; g.fillStyle = `hsl(38 30% ${l}%)`; g.fillRect(x + 2, y + 2, 76, 28);
    g.fillStyle = 'rgba(160,140,110,.08)'; for (let k = 0; k < 6; k++) g.fillRect(x + 4 + rr() * 68, y + 4 + rr() * 20, 3, 3);
  }
}, 3, 1.2);
const capizTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#F5EFE2'; g.fillRect(0, 0, w, h);
  let r = 11; const rr = () => (r = (r * 9301 + 49297) % 233280) / 233280;
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = `rgba(255,248,232,${.25 + rr() * .5})`; g.fillRect(x * 32 + 3, y * 32 + 3, 26, 26); }
  g.strokeStyle = '#7A5233'; g.lineWidth = 4; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 32); g.lineTo(w, i * 32); g.stroke(); }
}, 1, 2);
const woodTex = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#9A6A43'; g.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 32) { g.fillStyle = 'rgba(60,30,10,.35)'; g.fillRect(x, 0, 2, h); g.fillStyle = `rgba(255,220,180,${.04 + (x % 64) / 900})`; g.fillRect(x + 3, 0, 27, h); }
}, 4, 1);
const roofTex = canvasTex(64, 64, (g, w, h) => {
  g.fillStyle = '#3F464A'; g.fillRect(0, 0, w, h); g.fillStyle = '#2E3437'; g.fillRect(0, 0, 4, h); g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(5, 0, 3, h);
}, 1, 1);
mat.stone.map = stoneTex; mat.stone.color.set(0xFFFFFF);
mat.capiz.map = capizTex; mat.capiz.emissiveMap = capizTex; mat.capiz.color.set(0xFFFFFF);
mat.narra.map = woodTex; mat.narra.color.set(0xFFFFFF);
mat.roof.map = roofTex; mat.roof.color.set(0xFFFFFF); mat.roof.metalness = .35; mat.roof.roughness = .55;
const bloomM = M(0xC2367A, { flatShading: true }), bloomL = M(0xD95A98, { flatShading: true }), leafD = M(0x55744B, { flatShading: true });
const potM = M(0xB7764E), metal = M(0x2E3236, { roughness: .4, metalness: .6 }), linen = M(0xF1EBE0), throwA = M(0x8FB8B0), throwB = M(0xC98BA8);
const shade = M(0xF7EFE0, { emissive: 0xFFC27A, emissiveIntensity: 0 }); lampShades = shade;
const cyl = (rt, rb, h, m, x, y, z, parent, seg = 14) => { const g = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m); g.position.set(x, y, z); g.castShadow = g.receiveShadow = true; parent.add(g); return g; };
const plant = (x, y, z, parent, s = 1) => { cyl(.28 * s, .2 * s, .5 * s, potM, x, y + .25 * s, z, parent); const f = new THREE.Mesh(new THREE.IcosahedronGeometry(.55 * s, 1), leafD); f.position.set(x, y + .5 * s + .45 * s, z); f.scale.y = 1.25; f.castShadow = true; parent.add(f); };

/* ---------- the house --------------------------------------------- */
const house = new THREE.Group(); scene.add(house);
const gf = new THREE.Group(); house.add(gf);
box(16.6, .4, 10.6, mat.chalk, 0, .2, 0, gf);
// back wall with the door opening, a canopy and lanterns
box(7.1, 3.2, .5, mat.stone, -4.45, 2, -4.75, gf); box(7.1, 3.2, .5, mat.stone, 4.45, 2, -4.75, gf);
box(1.8, .8, .5, mat.stone, 0, 3.2, -4.75, gf);
const door = box(1.8, 2.4, .14, mat.door, 0, 1.6, -4.98, gf); door.name = 'door';
for (const x of [-.45, .45]) box(.62, 1.9, .06, mat.narraDark, x, 1.62, -5.07, gf);
box(.08, .5, .1, metal, .7, 1.5, -5.1, gf);
box(2.8, .14, 1.2, mat.narra, 0, 3.02, -5.45, gf); box(2.9, .1, 1.3, mat.roof, 0, 3.14, -5.45, gf);
for (const s of [-1, 1]) { const l = box(.26, .42, .26, mat.lantern, s * 1.35, 2.6, -5.15, gf); lanterns.push(l); }
box(.5, 3.2, 10, mat.stone, -7.75, 2, 0, gf); box(.5, 3.2, 10, mat.stone, 7.75, 2, 0, gf);
// arched stone front: three elliptical arches onto the loggia
const facade = new THREE.Shape(); facade.moveTo(-8.1, 0); facade.lineTo(8.1, 0); facade.lineTo(8.1, 3.2); facade.lineTo(-8.1, 3.2); facade.closePath();
for (const [x0, x1] of [[-7.35, -2.95], [-2.25, 2.25], [2.95, 7.35]]) {
  const hole = new THREE.Path(); const cx = (x0 + x1) / 2, rx = (x1 - x0) / 2;
  hole.moveTo(x0, .06); hole.lineTo(x0, 1.9); hole.absellipse(cx, 1.9, rx, .75, Math.PI, 0, true); hole.lineTo(x1, .06); hole.closePath(); facade.holes.push(hole);
}
const fg = new THREE.ExtrudeGeometry(facade, { depth: .7, bevelEnabled: false, curveSegments: 18 });
const fMesh = new THREE.Mesh(fg, mat.stone); fMesh.position.set(0, .4, 4.35); fMesh.castShadow = fMesh.receiveShadow = true; gf.add(fMesh);
stoneTex.repeat.set(3, 1.2);
box(15, 2.6, .08, mat.glass, 0, 1.7, 3.9, gf);
for (const x of [-5.1, 0, 5.1]) box(.08, 2.6, .12, metal, x, 1.7, 3.9, gf);
box(.15, 3, 5, mat.chalk, 1, 1.9, -2.2, gf);
// living room
const sofa = (x, z, w, rot = 0) => { const g = new THREE.Group(); g.position.set(x, .4, z); g.rotation.y = rot; gf.add(g);
  box(w, .42, 1.1, linen, 0, .21, 0, g); box(w, .55, .25, linen, 0, .62, -.45, g); box(.25, .5, 1.1, linen, -w / 2 + .12, .45, 0, g); box(.25, .5, 1.1, linen, w / 2 - .12, .45, 0, g);
  for (let i = 0; i < Math.round(w / 1); i++) box(.8, .14, .9, M(0xE7DCCB), -w / 2 + .6 + i * ((w - 1.2) / Math.max(1, Math.round(w / 1) - 1)), .5, .05, g); return g; };
sofa(-4.6, .2, 3.6); sofa(-6.8, 1.9, 1.3, Math.PI / 2); sofa(-2.4, 1.9, 1.3, -Math.PI / 2);
box(5.4, .04, 3.8, mat.rug, -4.6, .42, 1.5, gf);
box(1.8, .08, 1, mat.narra, -4.6, .78, 1.8, gf); for (const [x, z] of [[-5.4, 1.4], [-3.8, 1.4], [-5.4, 2.2], [-3.8, 2.2]]) box(.08, .36, .08, mat.narraDark, x, .58, z, gf);
cyl(.03, .03, 1.6, metal, -7.2, 1.2, -.9, gf); const fl = cyl(.3, .4, .4, shade, -7.2, 2.05, -.9, gf);
box(.4, 2.2, 3, mat.narra, -7.3, 1.5, -2.9, gf);
plant(-2.4, .4, -.6, gf, 1.2); plant(-7, .4, 3.3, gf);
// kitchen and dining
box(5.6, .95, .7, mat.stoneDark, 4.4, .87, -4.1, gf); box(5.6, .06, .76, mat.chalk, 4.4, 1.37, -4.1, gf);
box(5.6, .06, .45, mat.narra, 4.4, 2.4, -4.25, gf); box(5.6, .06, .45, mat.narra, 4.4, 2.9, -4.25, gf);
box(3.2, .95, 1.1, mat.narra, 4.6, .87, .6, gf); box(3.3, .06, 1.2, mat.chalk, 4.6, 1.37, .6, gf);
for (const x of [3.6, 4.6, 5.6]) { cyl(.2, .2, .08, mat.narraDark, x, 1.05, 1.45, gf); cyl(.03, .03, .65, metal, x, .7, 1.45, gf); }
box(2.8, .08, 1.2, mat.narra, 4.6, 1.15, -2.3, gf); for (const [x, z] of [[3.4, -2.8], [5.8, -2.8], [3.4, -1.8], [5.8, -1.8]]) box(.08, .72, .08, mat.narraDark, x, .76, z, gf);
for (const x of [3.6, 4.6, 5.6]) for (const z of [-3.15, -1.45]) { box(.45, .06, .45, mat.narraDark, x, .85, z, gf); box(.45, .5, .06, mat.narraDark, x, 1.1, z + (z < -2 ? -.2 : .2), gf); }
for (const x of [3.8, 5.4]) { cyl(.01, .01, 1.2, metal, x, 3, -2.3, gf); cyl(.22, .3, .25, shade, x, 2.3, -2.3, gf); }
plant(7, .4, 3.3, gf, 1.1);
// stair along the back wall
for (let i = 0; i < 9; i++) box(.9, .4 + i * .38, 1.1, mat.narra, -7 + i * .42, .2 + (.4 + i * .38) / 2, -3.9, gf);

// upper floor: narra frame, ventanilla balusters below, capiz lattice above
const uf = new THREE.Group(); house.add(uf);
box(17.4, .35, 11.4, mat.narra, 0, 3.78, 0, uf);
const balGeo = new THREE.BoxGeometry(.07, .5, .07);
const bal = new THREE.InstancedMesh(balGeo, mat.narraDark, 2 * 60); let bi = 0; const dm = new THREE.Object3D();
for (const z of [5.32, -5.32]) for (let i = 0; i < 60; i++) { dm.position.set(-7.4 + i * .25, 4.24, z); dm.updateMatrix(); bal.setMatrixAt(bi++, dm.matrix); }
bal.castShadow = true; uf.add(bal);
for (const z of [5.32, -5.32]) { box(15.2, .08, .16, mat.narra, 0, 4.5, z, uf); box(15.2, .08, .16, mat.narra, 0, 3.98, z, uf); }
const open = new Set([9, 10]);                                                  // two panels slid open on the sea side
for (let i = 0; i < 12; i++) {
  box(1.25, 1.95, .08, mat.capiz, -6.9 + i * 1.25 + (open.has(i) ? -1.25 * (i - 8) * .9 : 0), 5.55, 5.3 + (open.has(i) ? .1 : 0), uf);
  box(1.25, 1.95, .08, mat.capiz, -6.9 + i * 1.25, 5.55, -5.3, uf);
}
for (let i = 0; i < 13; i++) for (const z of [5.38, -5.38]) box(.12, 2.1, .12, mat.narraDark, -7.5 + i * 1.25, 5.55, z, uf);
for (const z of [5.38, -5.38]) { box(15.4, .16, .2, mat.narraDark, 0, 6.6, z, uf); box(15.4, .1, .2, mat.narraDark, 0, 4.58, z, uf); }
box(.18, 2.6, 10.6, mat.narra, -7.6, 5.25, 0, uf); box(.18, 2.6, 10.6, mat.narra, 7.6, 5.25, 0, uf);
for (const x of [-2.6, 2.6]) box(.15, 2.6, 10.4, mat.chalk, x, 5.25, 0, uf);
// three bedrooms
for (const [x, w, th] of [[-5.1, 2, throwA], [0, 2, throwB], [5.1, 2.6, throwA]]) {
  box(w + .2, .3, 2.6, mat.narraDark, x, 4.1, -2.6, uf); box(w, .28, 2.4, linen, x, 4.38, -2.55, uf);
  box(w, .06, 1, th, x, 4.53, -1.8, uf); box(w + .2, 1, .12, mat.narraDark, x, 4.45, -3.95, uf);
  for (const s of [-1, 1]) { box(w * .4, .16, .45, M(0xFFFFFF), x + s * w * .22, 4.6, -3.55, uf); box(.5, .55, .45, mat.narra, x + s * (w / 2 + .5), 4.23, -3.6, uf); cyl(.14, .18, .25, shade, x + s * (w / 2 + .5), 4.65, -3.6, uf); }
  box(w + 1.4, .03, 3.4, mat.rug, x, 3.97, -1.4, uf);
  box(1.6, 2.1, .6, mat.narra, x + (x > 0 ? -.6 : .6), 5, 3.9, uf);
  plant(x + (x > 0 ? 1.4 : -1.4), 3.95, 2.6, uf, .8);
}

// hip roof with standing seams, fascia and soffit
const roof = new THREE.Group(); house.add(roof);
function hipRoof(W, D, H) {
  const R = (W - D) / 2, a = [-W / 2, 0, D / 2], b = [W / 2, 0, D / 2], c = [W / 2, 0, -D / 2], d = [-W / 2, 0, -D / 2], r1 = [-R, H, 0], r2 = [R, H, 0];
  const tris = [a, b, r2, a, r2, r1, c, d, r1, c, r1, r2, b, c, r2, d, a, r1];
  const pos = new Float32Array(tris.flat()), uv = new Float32Array(tris.flatMap(v => [v[0] / 1.2, (v[2] + v[1]) / 1.2]));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
}
const roofMesh = new THREE.Mesh(hipRoof(19.6, 13.6, 2.9), mat.roof); roofMesh.position.y = 6.82; roofMesh.castShadow = true; roofMesh.receiveShadow = true; roof.add(roofMesh);
box(19.6, .14, 13.6, mat.narra, 0, 6.75, 0, roof);
for (const [w, d, x, z] of [[19.8, .12, 0, 6.86], [19.8, .12, 0, -6.86], [.12, 13.8, 9.86, 0], [.12, 13.8, -9.86, 0]]) box(w, .3, d, mat.narraDark, x, 6.82, z, roof);
box(6.1, .14, .18, mat.roof, 0, 9.74, 0, roof);

/* ---------- pool deck --------------------------------------------- */
const deckM = M(0xD9CFBE); deckM.map = stoneTex;
box(9.6, .3, .8, deckM, 4, .15, 6.6, land); box(9.6, .3, .8, deckM, 4, .15, 10.6, land);
box(1.3, .3, 3.2, deckM, -.15, .15, 8.6, land); box(1.3, .3, 3.2, deckM, 8.15, .15, 8.6, land);
const pool = box(7, .2, 3.2, mat.water, 4, .1, 8.6, land);
for (let i = 0; i < 3; i++) box(1, .1, .3, mat.chalk, 7.2, .25 - i * .08, 7.25 + i * .3, land);
for (const z of [12.2, 13.6]) { const g = new THREE.Group(); g.position.set(1.2, 0, z); land.add(g);
  box(2, .1, .7, mat.narraDark, 0, .3, 0, g); box(1.8, .1, .6, linen, -.1, .4, 0, g); box(.6, .1, .6, linen, .85, .58, 0, g).rotation.z = .5; }
cyl(.04, .04, 2.5, metal, -.3, 1.25, 12.9, land); const umb = new THREE.Mesh(new THREE.ConeGeometry(1.6, .6, 10, 1, true), M(0xEFE6D6, { side: THREE.DoubleSide })); umb.position.set(-.3, 2.5, 12.9); umb.castShadow = true; land.add(umb);

/* ---------- garden: stone wall, gate, bougainvillea, grass ----------- */
for (const [w, d, x, z] of [[18, .5, -12, -15], [18, .5, 12, -15], [.5, 26, -21, -2], [.5, 26, 21, -2]]) box(w, .9, d, mat.stone, x, .45, z, land);
for (const x of [-3, 3]) box(.7, 1.6, .7, mat.stone, x, .8, -15, land);
let br = 21; const brn = () => (br = (br * 9301 + 49297) % 233280) / 233280;
function bougainvillea(x, z, n = 14, s = 1) {
  for (let i = 0; i < n; i++) {
    const m = brn() < .55 ? (brn() < .5 ? bloomM : bloomL) : leafD;
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry((.35 + brn() * .4) * s, 0), m);
    b.position.set(x + (brn() - .5) * 2.2 * s, (.4 + brn() * 1.4) * s, z + (brn() - .5) * 1.2 * s); b.rotation.set(brn() * 3, brn() * 3, 0); b.castShadow = true; land.add(b);
  }
}
for (const [x, z, s] of [[-4.5, -15.4, 1], [4.5, -15.4, 1], [-12, -15.2, .9], [12, -15.2, .9], [-8.6, -4.5, 1.1], [8.6, -4.5, 1.1], [-21, 4, .9], [21, -8, .9], [-9.2, 3.5, .8]]) bougainvillea(x, z, 14, s);
const tuft = new THREE.InstancedMesh(new THREE.ConeGeometry(.12, .45, 4), M(0x7F9B62), 260);
for (let i = 0; i < 260; i++) {
  const a = brn() * Math.PI * 2, r = 9 + brn() * 7.5; const x = -1 + Math.cos(a) * r, z = -2 + Math.sin(a) * r;
  if (x > -.5 && x < 9 && z > 5.5 && z < 12) { dm.position.set(0, -5, 0); } else dm.position.set(x, .2, z);
  dm.rotation.set(0, brn() * 3, 0); dm.scale.setScalar(.7 + brn() * .8); dm.updateMatrix(); tuft.setMatrixAt(i, dm.matrix);
}
tuft.castShadow = true; land.add(tuft);

/* ---------- light ---------------------------------------------- */
const hemi = new THREE.HemisphereLight(0xFFF1DE, 0x8FB8B0, .6); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xFFE2B8, 2.2);
sun.castShadow = true;
sun.shadow.mapSize.set(isPhone() ? 1024 : 2048, isPhone() ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 220 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = .02;
scene.add(sun); scene.add(sun.target);
const warm = [new THREE.PointLight(0xFFB868, 0, 16, 1.6), new THREE.PointLight(0xFFB868, 0, 16, 1.6), new THREE.PointLight(0xFFB868, 0, 10, 1.6)];
warm[0].position.set(-2, 2.2, 1); warm[1].position.set(0, 5.6, 0); warm[2].position.set(0, 2.8, -6.2);
warm.forEach(l => house.add(l));
uf.add(warm[1]);

/* ---------- rooms: tags over the opened model ----------------------- */
const ROOMS = [
  { n: 'Living room', l: 'Ground floor', p: [-4.6, 1.6, 1.2], g: gf, t: 'Opens fully to the loggia and the pool. At sunset the light comes straight down the water and into the room.' },
  { n: 'Kitchen & dining', l: 'Ground floor', p: [4.6, 1.8, -1.8], g: gf, t: 'Morning sun over the island, a long counter for cooking together, the garden through the back.' },
  { n: 'Loggia', l: 'Ground floor', p: [0, 1.6, 4.4], g: gf, t: 'The shaded outdoor room between the stone piers. Cool at midday, where most of the day happens.' },
  { n: 'Main bedroom', l: 'Upper floor', p: [5.1, 5.2, 0], g: uf, t: 'Sea views through the sliding capiz wall. Slide it open and the breeze crosses the room.' },
  { n: 'Bedroom two', l: 'Upper floor', p: [0, 5.2, 0], g: uf, t: 'A bright middle room with capiz on both sides, good for a study or guests.' },
  { n: 'Bedroom three', l: 'Upper floor', p: [-5.1, 5.2, 0], g: uf, t: 'The quiet one, over the garden. Morning light, evening shade.' },
  { n: 'Plunge pool', l: 'Garden', p: [4, .8, 8.6], g: land, t: 'Faces due west, with a stone deck and a stepping-stone path down to the sand.' },
];
const tagsEl = document.getElementById('tags'), roomEl = document.getElementById('room');
ROOMS.forEach((r, i) => {
  r.o = new THREE.Object3D(); r.o.position.set(...r.p); r.g.add(r.o);
  const b = document.createElement('button'); b.className = 'tag'; b.type = 'button'; b.textContent = r.n;
  b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', 'room');
  b.addEventListener('click', () => openRoom(i)); tagsEl.appendChild(b); r.el = b;
});
let openIdx = -1;
function openRoom(i) {
  if (openIdx === i) return closeRoom();
  openIdx = i; const r = ROOMS[i];
  document.getElementById('roomName').textContent = r.n;
  document.getElementById('roomLvl').textContent = r.l;
  document.getElementById('roomText').textContent = r.t;
  roomEl.classList.add('on'); ROOMS.forEach((x, j) => x.el.setAttribute('aria-expanded', j === i));
}
function closeRoom() { openIdx = -1; roomEl.classList.remove('on'); ROOMS.forEach(x => x.el.setAttribute('aria-expanded', 'false')); }
document.getElementById('roomClose').addEventListener('click', closeRoom);
addEventListener('keydown', e => { if (e.key === 'Escape') closeRoom(); });

/* ---------- camera path ---------------------------------------- */
const vp = K.map(k => new THREE.Vector3(...k.p)), vg = K.map(k => new THREE.Vector3(...k.g));
let pathP, pathG;
function buildPaths() {
  const m = innerWidth / innerHeight < 1;
  const ps = K.map((k, i) => m ? vg[i].clone().add(vp[i].clone().sub(vg[i]).multiplyScalar(k.m)) : vp[i].clone());
  pathP = new THREE.CatmullRomCurve3(ps, false, 'centripetal');
  pathG = new THREE.CatmullRomCurve3(vg.map(v => v.clone()), false, 'centripetal');
  cam.fov = m ? 46 : 32;
}
function camAt(t) {
  let i = 0; while (i < K.length - 2 && t > K[i + 1].t) i++;
  const s = clamp((t - K[i].t) / (K[i + 1].t - K[i].t));
  const e = .5 - .5 * Math.cos(Math.PI * s);                 // rests at each waypoint
  const u = (i + e) / (K.length - 1);
  return [pathP.getPoint(u), pathG.getPoint(u)];
}

/* ---------- scroll track -------------------------------------- */
let maxScroll = 1;
function layout() {
  spacer.style.height = (innerHeight * 9.5) + 'px';
  maxScroll = Math.max(1, spacer.offsetHeight - innerHeight);
  cam.aspect = innerWidth / innerHeight; buildPaths(); cam.updateProjectionMatrix();
  if (renderer) renderer.setSize(innerWidth, innerHeight, false);
}
addEventListener('resize', layout); layout();
let tTarget = 0, tCur = 0;
const readScroll = () => { tTarget = clamp(scrollY / maxScroll); };
addEventListener('scroll', readScroll, { passive: true }); readScroll(); tCur = tTarget;

/* ---------- copy windows, map, waypoint buttons ------------------- */
const blocks = [...document.querySelectorAll('.cb')].map(el => { const [a, b] = el.dataset.w.split(' ').map(Number); return { el, a, b }; });
const wpsEl = document.getElementById('wps'), wpName = document.getElementById('wpName');
const mapWps = document.getElementById('mapWps');
const MX = x => clamp(89 + x * 1.0, 6, 174), MY = z => clamp(62 + z * 1.0, 6, 144);
K.forEach((k, i) => {
  const b = document.createElement('button'); b.type = 'button'; b.textContent = i + 1; b.setAttribute('aria-label', `Go to ${k.name}`);
  b.addEventListener('click', () => go(i)); wpsEl.appendChild(b); k.btn = b;
  const off = ({ 2: [8, 3], 3: [-4, -10] })[i] || [0, 0];
  const NS = 'http://www.w3.org/2000/svg', x = MX(k.p[0]) + off[0], y = MY(k.p[2]) + off[1];
  const g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'chip');
  const r = document.createElementNS(NS, 'rect'); r.setAttribute('x', clamp(x - 5.5, 1, 168)); r.setAttribute('y', clamp(y - 4.5, 1, 140)); r.setAttribute('width', 11); r.setAttribute('height', 9); r.setAttribute('rx', 2);
  const tx = document.createElementNS(NS, 'text'); tx.setAttribute('x', +r.getAttribute('x') + 5.5); tx.setAttribute('y', +r.getAttribute('y') + 6.6); tx.setAttribute('text-anchor', 'middle'); tx.textContent = String(i + 1).padStart(2, '0');
  g.append(r, tx); mapWps.appendChild(g); k.chip = g;
});
// title block on each card: sheet no., place, live north arrow (north = -x in this scene)
const arrows = [];
blocks.forEach((b, i) => {
  const tb = document.createElement('div'); tb.className = 'tb'; tb.setAttribute('aria-hidden', 'true');
  tb.innerHTML = `<span>Sheet <b>${String(i + 1).padStart(2, '0')}</b> / 07</span><span>${K[i].name} · NTS</span><span class="na"><svg viewBox="-10 -10 20 20"><circle r="9" fill="none" stroke="#22272B" stroke-width="1"/><path d="M0 -7 L3 3 L0 1 L-3 3Z" fill="#C2367A"/></svg>N</span>`;
  b.el.prepend(tb); b.el.classList.add('has-tb'); arrows.push(tb.querySelector('svg'));
});
let seenMax = 0;
function go(i) { scrollTo({ top: K[i].t * maxScroll, behavior: reduce ? 'auto' : 'smooth' }); }
document.querySelectorAll('[data-go]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); go(+a.dataset.go); }));
const camDot = document.getElementById('camDot'), camCone = document.getElementById('camCone'), camPulse = document.getElementById('camPulse');
const clockEl = document.getElementById('clock'), sunItems = [...document.querySelectorAll('#sunlist li')];

/* ---------- booking ---------------------------------------------- */
const dlg = document.getElementById('bookDlg'), form = document.getElementById('bookForm');
document.querySelectorAll('[data-book]').forEach(b => b.addEventListener('click', openBook));
function openBook() { dlg.classList.remove('sent'); form.reset(); dlg.showModal(); }
form.addEventListener('submit', e => {
  if (e.submitter && e.submitter.value === 'send') { e.preventDefault(); if (form.reportValidity()) dlg.classList.add('sent'); }
});
// the front door itself books a viewing at the end
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
function hitDoor(ev) {
  if (tCur < .9 || !renderer) return false;
  ptr.set(ev.clientX / innerWidth * 2 - 1, -(ev.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ptr, cam);
  return ray.intersectObject(door).length > 0;
}
canvas.addEventListener('click', ev => { if (hitDoor(ev)) openBook(); });
canvas.addEventListener('pointermove', ev => { canvas.style.cursor = hitDoor(ev) ? 'pointer' : ''; });

/* ---------- posters fallback (no WebGL) -------------------------- */
const posters = document.getElementById('posters');
if (!renderer) K.forEach((k, i) => { const im = new Image(); im.src = `assets/poster-${i}.jpg`; im.alt = ''; posters.appendChild(im); });

/* ---------- frame ------------------------------------------------ */
const skyNoon = new THREE.Color(0xCFE3E6), skyGold = new THREE.Color(0xF0C796), skyDusk = new THREE.Color(0x2E3350), skyDawn = new THREE.Color(0xE9D3C4);
const sky = new THREE.Color(), tmp = new THREE.Vector3();
let visible = true; document.addEventListener('visibilitychange', () => { visible = !document.hidden; });
let first = true, lastWp = -1, clock = 0;

function frame(now) {
  requestAnimationFrame(frame);
  tCur += (tTarget - tCur) * (reduce ? 1 : 0.085);
  if (Math.abs(tTarget - tCur) < 1e-5) tCur = tTarget;
  const t = tCur;

  // copy windows
  for (const b of blocks) b.el.classList.toggle('on', tTarget >= b.a && tTarget < b.b);
  // nearest waypoint
  let wp = 0, best = 9; K.forEach((k, i) => { const d = Math.abs(k.t - tTarget); if (d < best) { best = d; wp = i; } });
  seenMax = Math.max(seenMax, tTarget);
  if (wp !== lastWp) { lastWp = wp; wpName.textContent = K[wp].name; K.forEach((k, i) => k.btn.setAttribute('aria-current', i === wp)); [...posters.children].forEach((im, i) => im.classList.toggle('on', i === wp)); }
  K.forEach((k, i) => { const seen = seenMax >= k.t - .02 && i !== wp; k.chip.classList.toggle('now', i === wp); k.chip.classList.toggle('seen', seen); k.btn.classList.toggle('seen', seen); });

  // sun time drives the clock card (6:00 to 19:00 across the sweep)
  const s = table(SUN, t);
  const hours = 6 + clamp((s - .05) / .85) * 13;
  const hh = Math.floor(hours), mm = Math.floor((hours - hh) * 60 / 15) * 15;
  clockEl.textContent = `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  sunItems.forEach((li, i) => li.classList.toggle('on', hours >= +li.dataset.h && (i === sunItems.length - 1 || hours < +sunItems[i + 1].dataset.h)));

  if (!renderer || !visible) return;

  // camera
  const [p, g] = camAt(t); cam.position.copy(p); cam.lookAt(g);
  // map marker
  camDot.setAttribute('cx', MX(p.x)); camDot.setAttribute('cy', MY(p.z));
  camPulse.setAttribute('cx', MX(p.x)); camPulse.setAttribute('cy', MY(p.z));
  { const fx = g.x - p.x, fz = g.z - p.z, fl = Math.hypot(fx, fz) || 1; const deg = Math.atan2(fz / fl, -fx / fl) * 180 / Math.PI;
    for (const a of arrows) a.style.transform = `rotate(${deg.toFixed(1)}deg)`; }
  const dx = g.x - p.x, dz = g.z - p.z, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L;
  const cx = MX(p.x), cy = MY(p.z);
  camCone.setAttribute('d', `M${cx} ${cy} L${cx + ux * 22 - uz * 9} ${cy + uz * 22 + ux * 9} L${cx + ux * 22 + uz * 9} ${cy + uz * 22 - ux * 9}Z`);

  // lift the roof
  const lift = smooth(.43, .485, t) * (1 - smooth(.545, .6, t));
  uf.position.y = lift * 6.2; roof.position.y = lift * 15;

  // sun and sky
  const a = Math.PI * (0.04 + s * 0.92), el = Math.sin(a), low = 1 - el;
  sun.position.set(14, el * 55 + 3, -Math.cos(a) * 75); sun.target.position.set(0, 0, 0);
  const dusk = smooth(.93, .99, s), dawn = 1 - smooth(.04, .18, s);
  sun.intensity = (0.35 + 2.1 * el) * (1 - dusk * .85);
  sun.color.setRGB(1, 1, 1).lerp(new THREE.Color(0xFFA864), clamp(low * 1.1));
  sky.copy(skyNoon).lerp(skyGold, clamp(low * 1.25)).lerp(skyDawn, dawn * .7).lerp(skyDusk, dusk);
  scene.background = sky; scene.fog.color.copy(sky);
  document.body.style.background = '#' + sky.getHexString();
  hemi.intensity = .6 - dusk * .38;
  hemi.color.set(0xFFF1DE).lerp(new THREE.Color(0x7C88B8), dusk);

  // lights on at dusk
  const glow = smooth(.9, .99, s);
  mat.capiz.emissiveIntensity = glow * 1.05; mat.glass.emissiveIntensity = glow * .8;
  mat.door.emissiveIntensity = glow * .25; mat.lantern.emissiveIntensity = glow * 1.3; mat.water.emissiveIntensity = glow * .6;
  warm[0].intensity = warm[1].intensity = glow * 18; warm[2].intensity = glow * 5;
  if (lampShades) lampShades.emissiveIntensity = glow * 1.6;

  // water shimmer
  if (!reduce) { clock = now * .001; mat.sea.color.setHSL(.47, .38, .58 + Math.sin(clock * .7) * .01); foam.material.opacity = .6 + Math.sin(clock * 1.3) * .2; }

  renderer.render(scene, cam);

  // room tags follow the opened model
  const showTags = lift > .82;
  for (const r of ROOMS) {
    r.o.getWorldPosition(tmp); tmp.project(cam);
    const on = showTags && tmp.z < 1;
    r.el.classList.toggle('on', on);
    if (on) r.el.style.transform = `translate(${(tmp.x * .5 + .5) * innerWidth}px, ${(-tmp.y * .5 + .5) * innerHeight}px) translate(-50%,-50%)`;
  }
  if (!showTags && openIdx >= 0) closeRoom();

  if (first) { first = false; loading.classList.add('gone'); }
}
if (!renderer) loading.classList.add('gone');
if (renderer && renderer.compileAsync) { const [p0, g0] = camAt(tCur); cam.position.copy(p0); cam.lookAt(g0); try { await renderer.compileAsync(scene, cam); } catch (e) {} }
requestAnimationFrame(frame);

// expose for poster capture and tests
window.__casa = { K, setT: v => { tTarget = tCur = v; }, renderer };
