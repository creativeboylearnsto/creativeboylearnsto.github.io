// SUGA paper koi lantern, modelled to the reference sheet (media/src/koi-reference.png):
// domed head with a raised C-shaped gill cover, pursed mouth with long whiskers,
// bead eyes in sockets, big overlapping washi scale flaps that point toward the
// tail (with real surface relief), plain paneled belly, a long raked dorsal that
// starts right behind the head, broad drooping pectorals, small pelvic and anal
// fins, a full forked fan tail with ragged edges, two hanging hooks, and a
// bamboo skeleton with a bulb inside.
// makeKoi(THREE) -> { group, skeleton, hookPoints, update(t, { swim, ribs, glow }) }

export function makeKoi(THREE) {
  const L = 6, X0 = -L / 2;
  const lerp = (a, b, t) => a + (b - a) * t;
  const curve = (P, u) => { for (let i = 0; i < P.length - 1; i++) if (u <= P[i + 1][0]) { const t = (u - P[i][0]) / (P[i + 1][0] - P[i][0]); const s = t * t * (3 - 2 * t); return lerp(P[i][1], P[i + 1][1], s); } return P[P.length - 1][1]; };

  // side profile (half height), width ratio, centre line; u = 0 nose, 1 tail root
  const HH = [[0, 0], [.012, .32], [.04, .6], [.09, .8], [.17, .96], [.3, 1.07], [.42, 1.06], [.56, .93], [.7, .7], [.82, .47], [.92, .31], [1, .22]];
  const WR = [[0, .98], [.18, .93], [.45, .8], [.8, .68], [1, .6]];
  const CY = [[0, -.16], [.1, -.02], [.3, .02], [.5, -.01], [.8, .02], [1, .04]];
  const hh = u => curve(HH, u), wr = u => curve(WR, u), cy = u => curve(CY, u);
  const HOOPS = 10, HEAD = .19;
  const facet = u => (u > HEAD + .02 && u < .97) ? 1 - .018 * (1 - Math.abs(Math.sin(Math.PI * (u - HEAD) / (1 - HEAD) * HOOPS))) : 1;
  const section = (u, th, f = 1) => {           // th = 0 on the back, PI on the belly; sign = side
    const r = hh(u) * facet(u) * f, c = Math.cos(th), s = Math.sin(th);
    const belly = c < 0 ? 1.04 : 1;               // a fuller, rounder belly
    return new THREE.Vector3(X0 + u * L, cy(u) + r * c * belly, r * wr(u) * s);
  };

  /* ---------- textures: colour, glow and relief, all drawn in code ---------- */
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const toTex = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  let seed = 9; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const fibres = (g, w, h, a = 1) => { for (let i = 0; i < w * h / 700; i++) { g.strokeStyle = `rgba(${140 + rnd() * 40},${110 + rnd() * 30},${70 + rnd() * 30},${(.04 + rnd() * .05) * a})`; g.lineWidth = .6 + rnd(); const x = rnd() * w, y = rnd() * h, an = rnd() * 6.3, l = 4 + rnd() * 18; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(an) * l, y + Math.sin(an) * l); g.stroke(); } };

  // canvas x = around the body (0 = back), y = nose (top) to tail (bottom)
  const W = 2048, H = 1024, s = 118;
  const flank = ux => !(Math.abs(ux - .5) < .09 || ux < .03 || ux > .97);
  const rows = []; for (let y = HEAD * H + 14, row = 0; y < H * .985; y += s * .4, row++) rows.push([y, row]);
  const colC = mk(W, H), bumpC = mk(W, H);
  {
    const g = colC.getContext('2d'), b = bumpC.getContext('2d');
    g.fillStyle = '#F2E9D9'; g.fillRect(0, 0, W, H); b.fillStyle = '#808080'; b.fillRect(0, 0, W, H);
    // draw from the tail forward so each scale overlaps the one behind it
    for (const [y, row] of rows.slice().reverse()) for (let x = (row % 2) * s / 2 - s; x < W + s; x += s) {
      if (!flank(x / W)) continue;
      const rx = s * .55, ry = s * .5;
      let gr = g.createLinearGradient(0, y - ry * .2, 0, y + ry);
      gr.addColorStop(0, '#EFE4D1'); gr.addColorStop(.7, '#F8F1E4'); gr.addColorStop(1, '#E4D5BC');
      g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(118,88,56,.6)'; g.lineWidth = 2.6; g.beginPath(); g.ellipse(x, y, rx, ry, 0, .04, Math.PI - .04); g.stroke();
      gr = b.createLinearGradient(0, y - ry * .1, 0, y + ry);
      gr.addColorStop(0, '#5a5a5a'); gr.addColorStop(.85, '#d8d8d8'); gr.addColorStop(1, '#ffffff');
      b.fillStyle = gr; b.beginPath(); b.ellipse(x, y, rx, ry, 0, 0, Math.PI); b.closePath(); b.fill();
      b.strokeStyle = '#303030'; b.lineWidth = 3; b.beginPath(); b.ellipse(x, y, rx, ry, 0, .04, Math.PI - .04); b.stroke();
    }
    // soft kohaku patches, brushed on like dye: [around (0 = spine, .25/.75 = flanks), along (0 nose, 1 tail), half-width, half-length, tilt]
    // kept asymmetric left to right, mostly on the back, never on the belly
    const patches = [[0, .1, .07, .07, 0], [.04, .36, .2, .14, .2], [.9, .32, .15, .1, -.3], [.97, .62, .16, .09, .1], [.12, .7, .09, .06, -.2], [.02, .86, .07, .05, 0]];
    g.save(); g.globalCompositeOperation = 'multiply'; g.filter = 'blur(10px)';
    for (const [ax, ay, rx, ry, tilt] of patches) for (const off of [-W, 0, W]) {
      g.fillStyle = 'rgba(196,86,56,.5)'; g.beginPath();
      for (let k = 0; k <= 48; k++) {
        const a = k / 48 * Math.PI * 2, wob = 1 + .14 * Math.sin(a * 3 + ax * 20) + .08 * Math.sin(a * 7 + ay * 30);
        const px = Math.cos(a) * rx * W * wob, py = Math.sin(a) * ry * H * wob;
        const x = ax * W + off + px * Math.cos(tilt) - py * Math.sin(tilt), y = ay * H + px * Math.sin(tilt) + py * Math.cos(tilt);
        k ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.fill();
    }
    g.restore();
    fibres(g, W, H);
    g.strokeStyle = 'rgba(118,88,56,.32)'; g.lineWidth = 2;
    for (const ux of [.41, .59]) { g.beginPath(); g.moveTo(ux * W, HEAD * H); g.lineTo(ux * W, H); g.stroke(); }
    for (let i = 0; i <= HOOPS; i++) { const v = HEAD + (1 - HEAD) * i / HOOPS; g.beginPath(); g.moveTo(.41 * W, v * H); g.lineTo(.59 * W, v * H); g.stroke(); }
    g.strokeStyle = 'rgba(118,88,56,.35)'; for (const ux of [.03, .97]) { g.beginPath(); g.moveTo(ux * W, HEAD * H); g.lineTo(ux * W, H); g.stroke(); }
  }
  const skinTex = toTex(colC), bumpTex = toTex(bumpC, false);
  const finTex = (() => { const c = mk(512, 512), g = c.getContext('2d'); g.fillStyle = '#F4EBDC'; g.fillRect(0, 0, 512, 512); fibres(g, 512, 512, 1.2);
    for (let i = 0; i <= 12; i++) { const x = i / 12 * 512; g.strokeStyle = 'rgba(118,88,56,.55)'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(x, 512); g.quadraticCurveTo(x + 10, 256, x + (i / 12 - .5) * 36, 0); g.stroke(); }
    const gr = g.createLinearGradient(0, 0, 0, 60); gr.addColorStop(0, 'rgba(150,120,85,.35)'); gr.addColorStop(1, 'rgba(150,120,85,0)'); g.fillStyle = gr; g.fillRect(0, 0, 512, 60);
    return toTex(c); })();

  const skin = new THREE.MeshStandardMaterial({ map: skinTex, bumpMap: bumpTex, bumpScale: 1.4, emissive: 0xFFC488, emissiveMap: skinTex, emissiveIntensity: .25, roughness: .93, transparent: true, side: THREE.DoubleSide });
  const plain = new THREE.MeshStandardMaterial({ color: 0xF4ECDF, emissive: 0xFFC488, emissiveIntensity: .2, roughness: .93, transparent: true, side: THREE.DoubleSide });
  const finM = new THREE.MeshStandardMaterial({ map: finTex, emissive: 0xFFC488, emissiveMap: finTex, emissiveIntensity: .2, roughness: .93, transparent: true, opacity: .97, side: THREE.DoubleSide });
  const wire = new THREE.MeshStandardMaterial({ color: 0x8E7558, roughness: .6, transparent: true });
  const edge = new THREE.MeshStandardMaterial({ color: 0xCDBB99, roughness: .8, transparent: true });
  const opM = new THREE.MeshStandardMaterial({ color: 0xF7F0E4, emissive: 0xFFC488, emissiveIntensity: .2, roughness: .9, transparent: true, side: THREE.DoubleSide });
  const bamboo = new THREE.MeshStandardMaterial({ color: 0xB08550, roughness: .7, transparent: true, opacity: 0 });
  const eyeM = new THREE.MeshStandardMaterial({ color: 0x110E0B, roughness: .12, metalness: .1 });
  const metal = new THREE.MeshStandardMaterial({ color: 0xB9B3A8, roughness: .35, metalness: .8 });

  const group = new THREE.Group();
  const swimmers = [];

  /* ---------- body ---------- */
  function surface(u0, u1, th0, th1, nu, nt, f, mat, uEnd, uStart) {
    const P = [], U = [], I = [];
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nt; j++) {
      const th = lerp(th0, th1, j / nt), a0 = uStart ? uStart(th) : u0, uu = uEnd ? lerp(a0, uEnd(th), i / nu) : lerp(a0, u1, i / nu);
      const p = section(uu, th, f); P.push(p.x, p.y, p.z); U.push(((th / (Math.PI * 2)) % 1 + 1) % 1, 1 - uu);
    }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nt; j++) { const a = i * (nt + 1) + j, b = a + nt + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setIndex(I); geo.computeVertexNormals();
    return new THREE.Mesh(geo, mat);
  }
  const body = surface(0, 1, 0, Math.PI * 2, 120, 80, 1, skin); body.castShadow = true; group.add(body);
  const bodyGeo = body.geometry, basePos = bodyGeo.attributes.position.array.slice();
  const tailCap = new THREE.Mesh(new THREE.CircleGeometry(1, 32), plain); tailCap.rotation.y = Math.PI / 2; tailCap.position.set(X0 + L, cy(1), 0); tailCap.scale.set(hh(1) * wr(1), hh(1), 1); group.add(tailCap); swimmers.push([tailCap, 1]);

  // raised gill covers: a domed paper plate on each side with a C-shaped back edge
  const opT = th => Math.min(1, Math.max(0, (Math.abs(th) - .16 * Math.PI) / (.7 * Math.PI)));
  const opEnd = th => .115 + .14 * Math.pow(Math.sin(opT(th) * Math.PI), .8), opStart = th => .095 + .01 * Math.sin(opT(th) * Math.PI);
  for (const sd of [-1, 1]) {
    const th0 = sd * .16 * Math.PI, th1 = sd * .86 * Math.PI;
    const op = surface(.1, 0, th0, th1, 20, 44, 1.06, opM, opEnd, opStart); group.add(op); swimmers.push([op, .12]);
    const pts = []; for (let j = 0; j <= 36; j++) { const th = lerp(th0, th1, j / 36); pts.push(section(opEnd(th), th, 1.065)); }
    const rim = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 72, .022, 6), edge); group.add(rim); swimmers.push([rim, .2]);
  }

  // bamboo skeleton for the "paper to ribs" reveal
  const loop = (u, f, rad, m) => { const pts = []; for (let j = 0; j < 48; j++) pts.push(section(u, j / 48 * Math.PI * 2, f)); return new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 96, rad, 6, true), m); };
  const skeleton = new THREE.Group(); group.add(skeleton);
  for (let i = 0; i <= HOOPS; i++) { const u = HEAD + (1 - HEAD) * i / HOOPS; const h = loop(u, .985, .028, bamboo); skeleton.add(h); swimmers.push([h, u]); }
  for (const u of [.06, .12]) { const h = loop(u, .97, .022, bamboo); skeleton.add(h); swimmers.push([h, u]); }
  for (const th of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) { const pts = []; for (let k = 0; k <= 30; k++) pts.push(section(.03 + k / 30 * .96, th, .97)); skeleton.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, .02, 5), bamboo)); }
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(.2, 20, 14), new THREE.MeshStandardMaterial({ color: 0xFFF4DE, emissive: 0xFFCF85, emissiveIntensity: 2.2, transparent: true, opacity: 0 }));
  bulb.position.set(X0 + .4 * L, .05, 0); skeleton.add(bulb);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(.015, .015, 1, 6), wire); cord.position.set(bulb.position.x, .55, 0); skeleton.add(cord);

  /* ---------- face ---------- */
  const face = new THREE.Group(); group.add(face); swimmers.push([face, .05]);
  const upper = new THREE.Mesh(new THREE.SphereGeometry(.16, 20, 14), plain); upper.scale.set(.75, .55, 1.05); upper.position.set(X0 + .03, -.1, 0); face.add(upper);
  const lower = new THREE.Mesh(new THREE.SphereGeometry(.13, 20, 14), plain); lower.scale.set(.75, .5, .95); lower.position.set(X0 + .07, -.24, 0); face.add(lower);
  const slit = new THREE.Mesh(new THREE.TorusGeometry(.12, .01, 6, 24, Math.PI), wire); slit.rotation.set(0, Math.PI / 2, Math.PI); slit.position.set(X0 - .06, -.17, 0); face.add(slit);
  for (const sd of [-1, 1]) {
    const p = section(.072, sd * Math.PI * .4, 1.0);
    const socket = new THREE.Mesh(new THREE.SphereGeometry(.12, 20, 14), plain); socket.scale.set(.6, 1, 1); socket.position.copy(p); face.add(socket);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(.095, 20, 16), eyeM); eye.position.copy(p).add(new THREE.Vector3(0, 0, sd * .045)); face.add(eye);
    const w = new THREE.CatmullRomCurve3([new THREE.Vector3(X0 - .02, -.2, sd * .1), new THREE.Vector3(X0 - .15, -.38, sd * .2), new THREE.Vector3(X0 - .12, -.62, sd * .27), new THREE.Vector3(X0 + .02, -.8, sd * .3), new THREE.Vector3(X0 + .12, -.86, sd * .3)]);
    face.add(new THREE.Mesh(new THREE.TubeGeometry(w, 30, .009, 5), wire));
  }

  /* ---------- fins: strips from a base on the body to a soft scalloped edge ---------- */
  function finStrip(baseFn, edgeFn, K, ragged = .05, bend = .08) {
    const P = [], U = [], I = [];
    for (let m = 0; m <= K * 2; m++) {
      const t = m / (K * 2), b = baseFn(t), e = edgeFn(t);
      const inset = (m % 2) ? ragged : 0;
      const ex = lerp(e.x, b.x, inset), ey = lerp(e.y, b.y, inset), ez = lerp(e.z, b.z, inset);
      P.push(b.x, b.y, b.z, ex, ey, ez + Math.sin(Math.PI * t) * bend + (m % 4 === 1 ? .025 : 0)); U.push(t, 0, t, 1 - inset);
    }
    for (let m = 0; m < K * 2; m++) { const a = m * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setIndex(I); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, finM); m.castShadow = true; return m;
  }
  const top = u => section(u, 0, .99), bot = u => section(u, Math.PI, .99);
  const dorsal = finStrip(t => top(lerp(.21, .64, t)),
    t => { const b = top(lerp(.21, .64, t)); const h = .52 * Math.pow(1 - t, .45) * Math.min(1, t / .05) + .1; return new THREE.Vector3(b.x + .42 + t * .1, b.y + h, 0); }, 13, .07, .03);
  group.add(dorsal); swimmers.push([dorsal, .42]);
  const anal = finStrip(t => bot(lerp(.72, .84, t)), t => { const b = bot(lerp(.72, .84, t)); return new THREE.Vector3(b.x + .38, b.y - .42 * Math.sin(Math.PI * Math.min(1, t * 1.15)), 0); }, 6, .06, .03);
  group.add(anal); swimmers.push([anal, .78]);
  function fan(len, wid, k = 7) {
    return finStrip(t => new THREE.Vector3(t * wid * .3, 0, 0),
      t => new THREE.Vector3(lerp(-.05, wid, t) + len * .5, -len * (.68 + .32 * Math.sin(Math.PI * t)), 0), k, .05, .12);
  }
  const fins = [];
  for (const sd of [-1, 1]) {
    const pg = new THREE.Group(); pg.position.copy(section(.2, sd * Math.PI * .74)); pg.add(fan(1.25, .95, 8)); pg.rotation.set(-sd * .8, 0, -.22); group.add(pg); swimmers.push([pg, .2]); fins.push([pg, sd, .8]);
    const vg = new THREE.Group(); vg.position.copy(section(.5, sd * Math.PI * .87)); vg.add(fan(.62, .5, 5)); vg.rotation.set(-sd * .45, 0, -.3); group.add(vg); swimmers.push([vg, .5]); fins.push([vg, sd, .45]);
  }
  const tail = new THREE.Group(); tail.position.set(X0 + L - .06, cy(1), 0); group.add(tail);
  tail.add(finStrip(t => { const a = lerp(1, -1, t); return new THREE.Vector3(0, a * .16, 0); },
    t => { const a = lerp(1, -1, t), q = Math.abs(a); const lobe = a < 0 ? 1.08 : 1; return new THREE.Vector3((1.5 - .55 * Math.pow(1 - q, 1.2)) * lobe, a * 1.3 * lobe, 0); }, 12, .05, .16));

  const hooks = [];
  for (const u of [.36, .64]) { const p = top(u); const h = new THREE.Mesh(new THREE.TorusGeometry(.06, .014, 8, 18), metal); h.position.set(p.x, p.y + .05, 0); group.add(h); swimmers.push([h, u]); hooks.push(h); }

  group.children.forEach(c => c.position.x -= .7);
  const hookPoints = [.36, .64].map(u => new THREE.Vector3(top(u).x - .7, top(u).y + .1, 0));

  /* ---------- motion ---------- */
  const wave = (u, t, a, k) => Math.sin(u * 3.4 - t * k) * a * Math.pow(Math.max(0, u), 1.8);
  function update(t, { swim = 0, ribs = 0, glow = .25 } = {}) {
    const a = .05 + swim * .3, k = 1.2 + swim * 3.2;
    const p = bodyGeo.attributes.position.array;
    for (let i = 0; i < p.length; i += 3) { const u = (basePos[i] - X0) / L; p[i + 2] = basePos[i + 2] + wave(u, t, a, k); }
    bodyGeo.attributes.position.needsUpdate = true; bodyGeo.computeVertexNormals();
    for (const [o, u] of swimmers) { if (o.userData.z0 === undefined) o.userData.z0 = o.position.z; o.position.z = o.userData.z0 + wave(u, t, a, k); }
    tail.position.z = wave(1, t, a, k); tail.rotation.y = Math.cos(3.4 - t * k) * a * 2.4;
    fins.forEach(([g, sd, base], i) => { g.rotation.x = -sd * (base + Math.sin(t * 1.6 + i) * (.05 + swim * .12)); });
    const op = 1 - ribs * .9;
    skin.opacity = op; plain.opacity = op; edge.opacity = op; opM.opacity = op; finM.opacity = .97 - ribs * .8; bamboo.opacity = ribs; bulb.material.opacity = ribs; skeleton.visible = ribs > .01;
    skin.emissiveIntensity = glow * (1 - ribs * .6); plain.emissiveIntensity = glow * .8 * (1 - ribs * .6); finM.emissiveIntensity = glow * .8;
  }
  update(0);
  return { group, skeleton, hookPoints, hooks, update, length: L + 1.7 };
}
