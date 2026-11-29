/* avatar.js · the chibi "you" for the Creative Boi Studios hero.
   Pass 2, refined against the user's own avatar picture (front view only; the back
   and sides are inferred): tall oval head with full cheeks and big ears, a blue
   quiff swept to the character's left with spiky ends over the left lens, short
   right side, big gold wire aviators with a double bridge and peach lenses,
   wide-set dark eyes with flicked lashes, two silver hoops on the LEFT ear, cream
   hoodie with a big hood, denim button-up collar, bowed drawstrings, "FRIDAY"
   chest print and two navy stripes on the left sleeve.
   Forward is +Z, the character's own left is +X (the viewer's right). */
export function makeAvatar(THREE) {
  const g = new THREE.Group(); g.name = 'avatar';
  const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .7, ...o });
  const SKIN = mat(0xF7CBAA, { roughness: .6 }), EAR_IN = mat(0xEFAE93, { roughness: .7 });
  const HAIR = mat(0x3F7BEE, { roughness: .42 }), HAIR2 = mat(0x2D63D8, { roughness: .48 }), HAIRL = mat(0x6C9DF6, { roughness: .4 });
  const HOOD = mat(0xEEE8DC, { roughness: .92 }), HOOD_D = mat(0xDCD4C4, { roughness: .95 });
  const DENIM = mat(0x8DB2E0, { roughness: .8 }), NAVY = mat(0x24309A, { roughness: .6 }), WHITE = mat(0xFFFFFF, { roughness: .6 });
  const GOLD = mat(0xC8A060, { metalness: .9, roughness: .28 }), SILVER = mat(0xE3E6EA, { metalness: 1, roughness: .18 });
  const PANTS = mat(0x2B2A33), SHOES = mat(0xF1EEE8);
  const add = (geo, m, x, y, z, parent = g) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; };
  const canvasTex = (w, h, draw) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d')); const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

  /* ---------- seated body: hips at y=0.55 on the chair seat ---------- */
  const body = new THREE.Group(); body.position.y = .55; g.add(body);
  const torso = add(new THREE.CapsuleGeometry(.24, .26, 6, 18), HOOD, 0, .32, 0, body); torso.scale.set(1.2, 1, .84);
  // "FRIDAY" chest print: light blue outlined letters on a curved patch
  const print = canvasTex(512, 128, c => {
    c.font = '900 92px "Arial Rounded MT Bold", "Arial Black", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineJoin = 'round'; c.lineWidth = 14; c.strokeStyle = '#9CC2F0'; c.strokeText('FRIDAY', 256, 68);
    c.fillStyle = '#F4F7FB'; c.fillText('FRIDAY', 256, 68);
  });
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(.245, .245, .07, 32, 1, true, -.6, 1.2), new THREE.MeshStandardMaterial({ map: print, transparent: true, roughness: .9, depthWrite: false }));
  chest.position.set(0, .3, 0); chest.scale.set(1.21, 1, .86); body.add(chest);
  // big hood bunched around the neck, open in a V at the front
  // opening faces the front (+Z) so the denim collar shows in the V
  const hood = add(new THREE.TorusGeometry(.17, .09, 14, 32, Math.PI * 1.45), HOOD, 0, .66, -.03, body);
  hood.rotation.set(Math.PI / 2.05, 0, Math.PI * .775); hood.scale.set(1.25, 1.15, 1.6);
  const hoodBack = add(new THREE.SphereGeometry(.2, 16, 12), HOOD_D, 0, .62, -.17, body); hoodBack.scale.set(1.1, .7, .6);
  // denim button-up underneath: collar points, placket and two buttons in the V
  const placket = add(new THREE.BoxGeometry(.1, .14, .02), DENIM, 0, .53, .19, body); placket.rotation.x = -.25;
  for (const sx of [-1, 1]) { const c = add(new THREE.BoxGeometry(.1, .075, .018), DENIM, sx * .055, .615, .17, body); c.rotation.set(-.45, 0, sx * .55); }
  for (const y of [.57, .51]) add(new THREE.SphereGeometry(.009, 8, 6), WHITE, 0, y, .205 - (.57 - y) * .25, body);
  // drawstrings tied in a small bow
  for (const sx of [-1, 1]) {
    add(new THREE.CylinderGeometry(.007, .007, .16, 6), WHITE, sx * .035, .43, .205, body).rotation.z = sx * .12;
    const loop = add(new THREE.TorusGeometry(.028, .006, 6, 14), WHITE, sx * .03, .5, .205, body); loop.rotation.z = sx * .9;
  }
  // legs (bent at the knee, feet on the floor)
  for (const sx of [-1, 1]) {
    add(new THREE.CapsuleGeometry(.085, .26, 4, 10), PANTS, sx * .12, .02, .17, body).rotation.x = Math.PI / 2;
    add(new THREE.CapsuleGeometry(.075, .3, 4, 10), PANTS, sx * .12, -.24, .36, body);
    add(new THREE.BoxGeometry(.13, .08, .22), SHOES, sx * .12, -.47, .41, body);
  }
  // arms reaching to the keyboard; two navy stripes on the left sleeve (+X)
  const arms = [];
  for (const sx of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set(sx * .31, .5, 0); body.add(sh);
    add(new THREE.CapsuleGeometry(.078, .2, 4, 12), HOOD, 0, -.13, 0, sh);
    if (sx === 1) for (const dz of [-.012, .03]) { const s = add(new THREE.BoxGeometry(.014, .22, .014), NAVY, .074, -.12, dz, sh); s.rotation.set(0, 0, -.12); s.rotation.x = dz * 4; }
    const el = new THREE.Group(); el.position.set(0, -.27, 0); sh.add(el);
    add(new THREE.CapsuleGeometry(.07, .2, 4, 12), HOOD, 0, 0, .13, el).rotation.x = Math.PI / 2;
    add(new THREE.SphereGeometry(.06, 12, 10), SKIN, 0, 0, .28, el);
    sh.rotation.x = -.55; el.rotation.x = -.5; el.rotation.y = -sx * .25;
    arms.push({ sh, el, sx });
  }

  /* ---------- head: tall chibi oval, full cheeks ---------- */
  const head = new THREE.Group(); head.position.set(0, 1.0, .02); body.add(head);
  add(new THREE.CylinderGeometry(.06, .068, .14, 14), SKIN, 0, -.33, 0, head); // neck
  const SK = [.98, 1.06, .94];
  const skull = add(new THREE.SphereGeometry(.34, 40, 28), SKIN, 0, 0, 0, head); skull.scale.set(...SK);
  const cheeks = add(new THREE.SphereGeometry(.3, 32, 20), SKIN, 0, -.1, -.03, head); cheeks.scale.set(1.1, .78, .9);
  // big ears that stick out, with a soft inner bowl
  for (const sx of [-1, 1]) {
    const ear = add(new THREE.SphereGeometry(.1, 18, 14), SKIN, sx * .345, -.03, -.02, head); ear.scale.set(.45, 1, .8); ear.rotation.y = sx * .4;
    const inner = add(new THREE.SphereGeometry(.06, 14, 10), EAR_IN, sx * .38, -.03, .0, head); inner.scale.set(.25, 1, .7); inner.rotation.y = sx * .35;
  }
  // two silver hoops through the lower LEFT ear (+X): a small spiral pair
  for (const [y, z, r] of [[-.09, .02, .03], [-.07, .035, .027]]) { const h = add(new THREE.TorusGeometry(r, .0065, 8, 24), SILVER, .39, y, z, head); h.rotation.set(0, Math.PI / 2 - .35, .25); }

  // face decal: brows, eyes with flicked lashes, blush, nose, smile.
  // The decal is a slice of a sphere just outside the skull: canvas left = viewer's left.
  const faceTex = canvasTex(512, 256, c => {
    for (const [ex, side] of [[124, -1], [388, 1]]) {
      const g2 = c.createRadialGradient(ex + side * 10, 170, 2, ex + side * 10, 170, 46); g2.addColorStop(0, 'rgba(243,150,150,.55)'); g2.addColorStop(1, 'rgba(243,150,150,0)');
      c.fillStyle = g2; c.beginPath(); c.ellipse(ex + side * 10, 170, 50, 26, 0, 0, Math.PI * 2); c.fill();
      // eye
      c.fillStyle = '#17141C'; c.beginPath(); c.ellipse(ex, 122, 19, 23, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#5B4A44'; c.beginPath(); c.ellipse(ex, 130, 12, 11, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(ex + 7, 113, 6, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.arc(ex - 6, 132, 2.5, 0, Math.PI * 2); c.fill();
      // upper lid line with a flick at the outer corner
      c.strokeStyle = '#17141C'; c.lineCap = 'round'; c.lineWidth = 5;
      c.beginPath(); c.ellipse(ex, 122, 22, 25, 0, Math.PI * 1.12, Math.PI * 1.88); c.stroke();
      c.lineWidth = 4; c.beginPath(); c.moveTo(ex + side * 20, 108); c.quadraticCurveTo(ex + side * 30, 102, ex + side * 34, 92); c.stroke();
      // thin arched brow
      c.lineWidth = 4.5; c.beginPath(); c.moveTo(ex - 26, 82); c.quadraticCurveTo(ex, 64, ex + 26, 80); c.stroke();
    }
    c.fillStyle = 'rgba(214,140,110,.55)'; c.beginPath(); c.ellipse(256, 150, 9, 6, 0, 0, Math.PI * 2); c.fill(); // nose
    c.strokeStyle = '#9A4C3E'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(228, 186); c.quadraticCurveTo(256, 204, 284, 184); c.stroke(); // smile
  });
  const face = new THREE.Mesh(new THREE.SphereGeometry(.343, 48, 24, Math.PI * .25, Math.PI * .5, Math.PI * .32, Math.PI * .4),
    new THREE.MeshStandardMaterial({ map: faceTex, transparent: true, roughness: .6, polygonOffset: true, polygonOffsetFactor: -2 }));
  face.scale.set(SK[0] * 1.005, SK[1] * 1.005, SK[2] * 1.02); head.add(face);

  // glasses: big gold wire aviators, double bridge, peach lenses
  const lensPts = (a, b) => { const p = []; for (let i = 0; i < 40; i++) { const t = i / 40 * Math.PI * 2, ct = Math.cos(t), st = Math.sin(t); p.push([a * Math.sign(ct) * Math.abs(ct) ** .8, b * Math.sign(st) * Math.abs(st) ** (st > 0 ? .55 : .8)]); } return p; };
  const LENS = new THREE.MeshStandardMaterial({ color: 0xF9CB98, transparent: true, opacity: .32, roughness: .08, metalness: .1, depthWrite: false });
  for (const sx of [-1, 1]) {
    const pts = lensPts(.122, .082).map(([x, y]) => [x * sx, y]);
    const shape = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
    const cx = sx * .142, cy = -.012, cz = .352;
    const lens = new THREE.Mesh(new THREE.ShapeGeometry(shape, 24), LENS); lens.position.set(cx, cy, cz); lens.rotation.y = sx * .2; head.add(lens);
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), true);
    const rim = new THREE.Mesh(new THREE.TubeGeometry(curve, 80, .0055, 6, true), GOLD); rim.position.copy(lens.position); rim.rotation.y = lens.rotation.y; head.add(rim);
    // temple arm back to the ear
    const arm = add(new THREE.CylinderGeometry(.004, .004, .3, 6), GOLD, sx * .29, .01, .18, head); arm.rotation.set(Math.PI / 2, 0, 0); arm.rotation.y = sx * .32;
  }
  // double bridge: a low nose bridge and a straight top bar
  const bridge = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(-.03, .0, .355), new THREE.Vector3(0, .025, .37), new THREE.Vector3(.03, .0, .355)), 12, .005, 6), GOLD); head.add(bridge);
  add(new THREE.CylinderGeometry(.0045, .0045, .33, 6), GOLD, 0, .068, .355, head).rotation.z = Math.PI / 2;

  /* ---------- hair: blue quiff swept to the character's left ---------- */
  const blob = (r, m, x, y, z, s, rot = [0, 0, 0]) => { const o = add(new THREE.SphereGeometry(r, 24, 18), m, x, y, z, head); o.scale.set(...s); o.rotation.set(...rot); return o; };
  // cap over the crown and back, sitting a little high so the forehead shows
  const cap = add(new THREE.SphereGeometry(.365, 40, 20, 0, Math.PI * 2, 0, Math.PI * .56), HAIR, 0, .05, -.03, head); cap.scale.set(1.0, 1.08, .99); cap.rotation.x = -.32;
  // short, tight right side (-X) down to the temple
  blob(.14, HAIR2, -.27, .1, .05, [.55, 1.15, 1.2], [0, 0, -.15]);
  // the quiff: big rolled volume rising off the front and leaning to +X
  blob(.2, HAIR, .0, .3, .08, [1.3, .72, 1.05], [.35, 0, -.22]);
  blob(.13, HAIRL, .08, .37, .12, [1.25, .5, .85], [.45, 0, -.3]);
  blob(.16, HAIR2, -.1, .32, -.06, [1.2, .65, 1.1], [0, 0, .15]);
  // fringe line across the forehead, dipping toward +X
  blob(.1, HAIR, -.12, .2, .25, [1.25, .55, .7], [.5, 0, -.3]);
  blob(.1, HAIR2, .06, .19, .27, [1.3, .55, .7], [.55, 0, -.45]);
  // spiky ends hanging over the left lens and temple (+X)
  const spike = (x, y, z, len, rz, rx = .15, m = HAIR) => { const o = add(new THREE.ConeGeometry(.045, len, 10), m, x, y, z, head); o.rotation.set(Math.PI + rx, 0, rz); return o; };
  spike(.15, .12, .305, .14, .3, .35);
  spike(.21, .09, .285, .17, .18, .3, HAIR2);
  spike(.265, .06, .235, .17, .1, .25);
  spike(.305, .06, .15, .15, .02, .15, HAIR2);
  spike(.09, .13, .32, .1, .45, .4);
  blob(.13, HAIR, .22, .2, .14, [1.0, .95, 1.15], [0, 0, -.3]);
  // nape
  blob(.2, HAIR2, 0, -.02, -.2, [1.35, .9, .8]);

  return { group: g, head, arms, body };
}
