/* قاع البحر 3D: الغوّاص كامل الجسم، ومكان مختلف لكل نشاط (يُستعمل من solid3d.html) */
export function makeWorld({ THREE, scene, camera, world, reef, floor, stand, rim, water, fishes, bubbleMat, hemi, sun, N, FLOOR }) {
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: .55, metalness: .08, ...extra });
  const put = (geo, m, parent, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, typeof m === "number" ? mat(m) : m); o.position.set(x, y, z); parent.add(o); return o; };
  const ball = (r, c, p, x, y, z) => put(new THREE.SphereGeometry(r, 20, 16), c, p, x, y, z);
  const pill = (r, len, c, p, x, y, z) => put(new THREE.CapsuleGeometry(r, len, 6, 14), c, p, x, y, z);
  const box = (a, b, c, col, p, x, y, z) => put(new THREE.BoxGeometry(a, b, c), col, p, x, y, z);
  const tube = (a, b, h, col, p, x, y, z, seg = 14) => put(new THREE.CylinderGeometry(a, b, h, seg), col, p, x, y, z);
  const group = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
  const movers = [];                       // (t, dt) => void

  /* ---------- the diver: a whole body with joints ---------- */
  const diver = new THREE.Group(); scene.add(diver);
  const body = group(diver);
  const SKIN = 0xd99a6c, CLOTH = 0xf6ecd6, BROWN = 0x8a5a2b, BLUE = 0x1e9be0, DARK = 0x2a1a12;
  pill(.3, .55, CLOTH, body, 0, .45);
  put(new THREE.CylinderGeometry(.34, .34, .6, 24, 1, true, .55, Math.PI * 2 - 1.1), mat(BROWN, { side: THREE.DoubleSide }), body, 0, .48);
  put(new THREE.TorusGeometry(.31, .06, 8, 28), 0x5d3a1a, body, 0, .12).rotation.x = Math.PI / 2;
  pill(.27, .08, 0xffffff, body, 0, .02);
  const head = group(body, 0, 1.3, 0);
  ball(.43, SKIN, head);
  for (const s of [-1, 1]) {
    ball(.1, 0xffffff, head, s * .15, .04, .37); ball(.058, DARK, head, s * .15, .04, .455); ball(.018, 0xffffff, head, s * .13, .07, .51);
    ball(.07, 0xf08a7a, head, s * .24, -.11, .34).scale.z = .35;
    put(new THREE.TorusGeometry(.14, .032, 10, 28), BLUE, head, s * .155, .045, .46);
    ball(.09, SKIN, head, s * .43, -.02, 0);
  }
  box(.07, .045, .04, BLUE, head, 0, .06, .47);
  put(new THREE.TorusGeometry(.435, .032, 8, 40), BLUE, head, 0, .05, 0).rotation.x = Math.PI / 2;
  put(new THREE.TorusGeometry(.1, .026, 8, 20, Math.PI), DARK, head, 0, -.17, .385).rotation.z = Math.PI;
  ball(.45, 0xfffaf0, head, 0, .17, -.05).scale.set(1.02, .72, 1.02);
  put(new THREE.TorusGeometry(.36, .12, 12, 32), 0xfffaf0, head, 0, .3, -.03).rotation.x = Math.PI / 2 - .12;
  for (const x of [-.18, -.02, .15]) ball(.09, DARK, head, x, .24, .33).scale.z = .6;
  const limb = (x, y, upper, lower, r, c1, c2) => {
    const top = group(body, x, y, 0); pill(r, upper - r, c1, top, 0, -upper / 2);
    const joint = group(top, 0, -upper, 0); pill(r * .85, lower - r, c2, joint, 0, -lower / 2);
    return { top, joint, end: group(joint, 0, -lower, 0) };
  };
  const arms = [-1, 1].map(s => { const a = limb(s * .42, .78, .46, .44, .12, CLOTH, SKIN); ball(.12, SKIN, a.end); a.s = s; return a; });
  const legs = [-1, 1].map(s => {
    const l = limb(s * .18, 0, .62, .58, .14, 0xffffff, SKIN); l.s = s;
    const fin = put(new THREE.ConeGeometry(.27, .8, 18), 0xff8a1f, l.end, 0, -.04, .3); fin.rotation.x = -Math.PI / 2; fin.scale.z = .22; l.fin = fin;
    ball(.14, 0xe8711a, l.end);
    return l;
  });
  const bag = group(body, -.2, .35, -.45);
  put(new THREE.IcosahedronGeometry(.34, 1), mat(0xf3d9a0, { wireframe: true }), bag);
  for (const [x, y] of [[0, 0], [.12, -.1], [-.12, -.08], [0, -.18]]) ball(.09, mat(0xfff6ee, { metalness: .5, roughness: .1 }), bag, x, y);
  if (N === 3) {                                                     // a lantern for the deep
    const lamp = group(arms[1].end, 0, -.25, .05);
    ball(.15, mat(0xffe08a, { emissive: 0xffc247, emissiveIntensity: 1.4 }), lamp);
    for (const y of [-.17, .17]) tube(.13, .13, .06, DARK, lamp, 0, y);
    const light = new THREE.PointLight(0xffd36b, 14, 9); lamp.add(light);
  }

  /* ---------- breath bubbles and celebration sparks ---------- */
  const breath = [];
  for (let i = 0; i < 26; i++) { const b = ball(.07 + (i % 3) * .03, bubbleMat, scene, 0, -99, 0); breath.push({ b, life: 0 }); }
  let nextBreath = 0;
  function puff(p, spread = .2) { const o = breath[nextBreath++ % breath.length]; o.life = 1.4; o.b.position.set(p.x + (Math.random() - .5) * spread, p.y + (Math.random() - .5) * spread, p.z); }
  const sparks = [];
  for (let i = 0; i < 44; i++) {
    const c = [0xffd36b, 0xfff6ee, 0xff6f91, 0x7ee8fa, 0x8dff9c][i % 5];
    const o = put(new THREE.OctahedronGeometry(.13), mat(c, { emissive: c, emissiveIntensity: .5 }), scene); o.visible = false; sparks.push({ o, v: V(0, 0, 0), life: 0 });
  }
  function burst(at, n = 30, power = 5) {
    sparks.slice(0, n).forEach(s => { const a = Math.random() * Math.PI * 2; s.o.position.copy(at); s.v.set(Math.cos(a) * Math.random() * power, 2 + Math.random() * power, Math.sin(a) * 2 + 1); s.life = 1.6; s.o.visible = true; });
  }

  /* ---------- creatures and things ---------- */
  const eye = (p, x, y, z, r = .09) => { ball(r, 0xffffff, p, x, y, z); ball(r * .55, 0x10243a, p, x, y, z + r * .7); };
  function turtle(parent) {
    const g = group(parent); const shell = ball(.75, 0x2e8b57, g); shell.scale.set(1.25, .55, 1);
    for (const [x, z] of [[0, 0], [.4, .3], [-.4, .3], [.4, -.3], [-.4, -.3]]) ball(.22, 0x6fbf73, g, x, .34, z).scale.y = .4;
    const h = ball(.3, 0x8fd18a, g, 1.15, .1, 0); eye(h, .12, .1, .2, .08);
    const flips = [[.5, .65], [.5, -.65], [-.6, .6], [-.6, -.6]].map(([x, z]) => { const f = group(g, x, -.1, z); ball(.3, 0x8fd18a, f, 0, 0, z > 0 ? .25 : -.25).scale.set(.7, .18, 1.4); return { f, s: z > 0 ? 1 : -1 }; });
    movers.push(t => flips.forEach(x => x.f.rotation.x = Math.sin(t * 2.4) * .45 * x.s));
    return g;
  }
  function jelly(parent, x, y, z, color, s = 1) {
    const g = group(parent, x, y, z); g.scale.setScalar(s);
    const skin = mat(color, { transparent: true, opacity: .75, emissive: color, emissiveIntensity: .45, side: THREE.DoubleSide });
    const dome = put(new THREE.SphereGeometry(.55, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), skin, g); eye(g, -.17, .18, .47, .07); eye(g, .17, .18, .47, .07);
    const tails = Array.from({ length: 6 }, (_, i) => tube(.035, .01, 1, skin, g, Math.cos(i) * .32, -.5, Math.sin(i) * .32, 6));
    movers.push(t => { const k = Math.sin(t * 2 + x); dome.scale.set(1 + k * .1, 1 - k * .12, 1 + k * .1); g.position.y = y + Math.sin(t * .8 + x) * .5; tails.forEach((o, i) => o.rotation.z = Math.sin(t * 3 + i) * .25); });
    return g;
  }
  function whale(parent, color = 0x5b86b5) {
    const g = group(parent); pill(1.25, 2.6, color, g).rotation.z = Math.PI / 2;
    const belly = pill(1.05, 2.4, 0xdcecf7, g, .1, -.35, .2); belly.rotation.z = Math.PI / 2;
    const tail = group(g, -2.6, 0, 0); tube(.1, .65, 1.6, color, tail, -.5).rotation.z = Math.PI / 2;
    for (const s of [-1, 1]) ball(.55, color, tail, -1.35, s * .4, 0).scale.set(.8, .45, .35);
    eye(g, 1.7, .25, 1.12, .17); ball(.6, color, g, .2, -.75, 1).scale.set(.55, .2, 1.1);
    movers.push(t => tail.rotation.z = Math.sin(t * 1.8) * .22);
    return g;
  }
  function octopus(parent, x, y, z) {
    const g = group(parent, x, y, z), c = 0xa668e0; const h = ball(.7, c, g, 0, .9); h.scale.y = 1.15; eye(h, -.24, .02, .62, .16); eye(h, .24, .02, .62, .16);
    const arms8 = Array.from({ length: 8 }, (_, i) => {
      const a = i / 8 * Math.PI * 2, root = group(g, Math.cos(a) * .42, .45, Math.sin(a) * .42); root.rotation.set(Math.sin(a) * 1.1, 0, -Math.cos(a) * 1.1);
      const segs = []; let p = root;
      for (let j = 0; j < 4; j++) { const s = group(p, 0, j ? -.3 : 0, 0); pill(.14 - j * .028, .22, c, s, 0, -.15); segs.push(s); p = s; }
      return segs;
    });
    movers.push(t => arms8.forEach((segs, i) => segs.forEach((s, j) => s.rotation.z = Math.sin(t * 2.2 + i + j * .9) * .28)));
    return g;
  }
  function crab(parent, y, z) {
    const g = group(parent, 0, y, z), c = 0xe8503a; ball(.38, c, g).scale.set(1.3, .65, 1); eye(g, -.15, .32, .2); eye(g, .15, .32, .2);
    const claws = [-1, 1].map(s => { const a = group(g, s * .5, .05, .15); pill(.08, .25, c, a, s * .15, .12).rotation.z = -s * .8; ball(.18, c, a, s * .34, .34).scale.y = 1.2; return a; });
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) pill(.05, .28, c, g, s * (.45 + i * .05), -.2, -.2 + i * .2).rotation.z = s * .7;
    movers.push(t => { g.position.x = Math.sin(t * .45) * 3.6; claws.forEach((a, i) => a.rotation.z = Math.sin(t * 5 + i) * .25); });
    return g;
  }
  function starfish(parent, x, y, z, color) {
    const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, r = i % 2 ? .18 : .48; s[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); }
    const o = put(new THREE.ExtrudeGeometry(s, { depth: .1, bevelEnabled: true, bevelSize: .06, bevelThickness: .06 }), color, parent, x, y, z); o.rotation.x = -Math.PI / 2; o.rotation.z = x; return o;
  }
  function boat(parent, x, y, z, s = 1) {
    const g = group(parent, x, y, z); g.scale.setScalar(s);
    const h = new THREE.Shape(); h.moveTo(-2.4, .5); h.lineTo(2.9, .75); h.quadraticCurveTo(2, -.7, .8, -.7); h.lineTo(-1.4, -.7); h.quadraticCurveTo(-2.2, -.3, -2.4, .5);
    put(new THREE.ExtrudeGeometry(h, { depth: 1.5, bevelEnabled: true, bevelSize: .1, bevelThickness: .1 }), 0x8c5a30, g, 0, 0, -.75);
    box(5, .16, 1.75, 0x5d3a1a, g, .2, .62);
    tube(.09, .11, 3.6, 0x5d3a1a, g, .2, 2.3);
    const tri = new THREE.Shape(); tri.moveTo(0, 0); tri.lineTo(0, 2.9); tri.quadraticCurveTo(2.2, 1.2, 2.3, .2); tri.lineTo(0, 0);
    put(new THREE.ShapeGeometry(tri), mat(0xfff3dd, { side: THREE.DoubleSide }), g, .32, 1);
    box(.6, .35, .05, 0xd63a3a, g, -.12, 3.95);
    return g;
  }
  function palm(parent, x, y, z) {
    const g = group(parent, x, y, z);
    for (let i = 0; i < 7; i++) tube(.16 - i * .008, .19 - i * .008, .5, i % 2 ? 0x9a6b3d : 0x855a32, g, i * i * .016, .25 + i * .46).rotation.z = -i * .05;
    const crown = group(g, .65, 3.35, 0);
    for (let i = 0; i < 7; i++) { const l = group(crown); l.rotation.y = i / 7 * Math.PI * 2; const leaf = ball(.5, 0x2fa84f, l, .75, -.1, 0); leaf.scale.set(1.7, .12, .45); leaf.rotation.z = -.35; }
    for (const s of [-1, 1]) ball(.17, 0x7a4a1c, crown, s * .18, -.25, .1);
    movers.push(t => crown.rotation.z = Math.sin(t * 1.4) * .08);
    return g;
  }
  function dolphin(parent) {
    const g = group(parent), c = 0x6f8fb8; pill(.36, 1.1, c, g).rotation.z = Math.PI / 2; pill(.29, .9, 0xe8f2fa, g, .05, -.12, .07).rotation.z = Math.PI / 2;
    tube(.05, .2, .55, c, g, 1.05, -.05).rotation.z = -Math.PI / 2; tube(0, .25, .55, c, g, -.1, .48).rotation.z = .5;
    for (const s of [-1, 1]) ball(.28, c, g, -1.05, s * .18, 0).scale.set(.6, .35, .25);
    eye(g, .65, .1, .3, .07); return g;
  }
  function gull(parent, r, y, z, speed) {
    const g = group(parent); ball(.16, 0xffffff, g).scale.x = 1.7; tube(0, .05, .18, 0xffa62b, g, .34).rotation.z = -Math.PI / 2;
    const wings = [-1, 1].map(s => { const w = group(g); box(.28, .04, .75, 0xf2f5f8, w, 0, 0, s * .42); return { w, s }; });
    movers.push(t => { const a = t * speed; g.position.set(Math.cos(a) * r, y + Math.sin(a * 2) * .3, z + Math.sin(a) * 2); g.rotation.y = -a - Math.PI / 2; wings.forEach(x => x.w.rotation.x = Math.sin(t * 7) * .5 * x.s); });
    return g;
  }
  function anchor(parent, x, y, z, s) {
    const g = group(parent, x, y, z); g.scale.setScalar(s); g.rotation.z = .3; const c = mat(0x55656e, { metalness: .6, roughness: .45 });
    tube(.14, .14, 2.4, c, g, 0, 1.3); put(new THREE.TorusGeometry(.32, .09, 10, 24), c, g, 0, 2.75); box(1.5, .18, .18, c, g, 0, 2.1);
    put(new THREE.TorusGeometry(1.05, .15, 10, 30, Math.PI), c, g, 0, 1.15).rotation.z = Math.PI;
    for (const k of [-1, 1]) tube(0, .25, .5, c, g, k * 1.05, 1.3);
    return g;
  }
  function barrel(parent, x, y, z) {
    const g = group(parent, x, y, z); tube(.55, .55, 1.3, 0x8c5a30, g, 0, .65); for (const h of [.2, 1.1]) put(new THREE.TorusGeometry(.57, .06, 8, 24), 0x3d4a52, g, 0, h).rotation.x = Math.PI / 2; return g;
  }
  const tint = (root, k, hex) => root.traverse(o => { if (o.material && !o.userData.t) { o.material = o.material.clone(); o.material.color.lerp(new THREE.Color(hex), k); o.userData.t = 1; } });

  /* ---------- the four places ---------- */
  let surprise = () => {};
  const once = (dur, fn, end) => { let t = 0; const m = (now, dt) => { t += dt; fn(Math.min(1, t / dur)); if (t >= dur) { movers.splice(movers.indexOf(m), 1); end && end(); } }; movers.push(m); };
  const busy = new Set();
  const act = (key, dur, fn, end) => { if (busy.has(key)) return; busy.add(key); once(dur, fn, () => { busy.delete(key); end && end(); }); };
  const fogColor = [0x0b5f93, 0x49c6cf, 0xf29a7a, 0x0d4a52][N];
  scene.fog.color.set(fogColor);

  if (N === 0) {                                   // the deep reef
    const tu = turtle(world); movers.push(t => { tu.position.set(Math.cos(t * .25) * 7, 1.6 + Math.sin(t * .5), -6 + Math.sin(t * .25) * 3); tu.rotation.y = -t * .25 - Math.PI / 2; });
    jelly(world, -5, 1.5, -5, 0xff8ad8); jelly(world, 5.5, 2.4, -7, 0x8ad8ff, .8); jelly(world, -7, 3.5, -9, 0xc9a2ff, 1.1);
    const wh = whale(world); wh.position.set(-30, 3, -16);
    surprise = () => act("whale", 7, k => wh.position.set(-22 + 44 * k, 2.6 + Math.sin(k * 6) * .5, -15), () => wh.position.x = -30);
  }
  if (N === 1) {                                   // the bright shallow lagoon
    floor.material.color.set(0xffe9b5); hemi.intensity = 2.5; sun.intensity = 2.6;
    stand.material.color.set(0xff9fb8); rim.material.color.set(0xfff6ee);
    for (let i = 0; i < 16; i++) starfish(reef, Math.sin(i * 2.4) * (3.2 + i % 4), FLOOR + .2, Math.cos(i * 1.7) * 3.5 - .5, [0xff7a45, 0xff5e7e, 0xffc12e][i % 3]);
    const oc = octopus(world, -3.7, FLOOR, -2.6); crab(world, FLOOR + .42, 2.6);
    const tu = turtle(world); tu.scale.setScalar(.7); movers.push(t => { tu.position.set(Math.sin(t * .3) * 6, 2.2, -7); tu.rotation.y = Math.cos(t * .3) > 0 ? 0 : Math.PI; });
    const shine = put(new THREE.CircleGeometry(2.2, 40), new THREE.MeshBasicMaterial({ color: 0xfff6c0, transparent: true, opacity: .5, fog: false }), world, 4.5, 6, -14);
    movers.push(t => shine.scale.setScalar(1 + Math.sin(t * 2) * .06));
    surprise = () => act("oct", 1.6, k => { oc.position.y = FLOOR + Math.sin(k * Math.PI) * 2.6; oc.rotation.y = k * Math.PI * 2; });
  }
  if (N === 2) {                                   // the fisherman's harbour at sunset (above the sea)
    reef.visible = floor.visible = water.visible = false; fishes.forEach(f => f.g.visible = false);
    hemi.color.set(0xffe2c4); hemi.groundColor.set(0x6a4a6e); hemi.intensity = 2.2; sun.color.set(0xffb066); sun.intensity = 2.6;
    stand.material.color.set(0x9b6a3c);
    const sea = new THREE.PlaneGeometry(160, 160, 80, 80); sea.rotateX(-Math.PI / 2);
    put(sea, mat(0x2f7fa8, { roughness: .25, metalness: .35, flatShading: true }), world, 0, FLOOR - 1, -20);
    movers.push(t => { const v = sea.attributes.position; for (let i = 0; i < v.count; i++) v.setY(i, Math.sin(v.getX(i) * .8 + t * 1.6) * .16 + Math.cos(v.getZ(i) * .9 + t * 1.2) * .16); v.needsUpdate = true; });
    for (let i = 0; i < 22; i++) box(10.4, .26, .78, i % 2 ? 0xa9743f : 0x96653a, world, 0, FLOOR - .1, -3 + i * .82);
    for (const x of [-5.1, 5.1]) for (let z = -3; z < 13; z += 3.2) { tube(.2, .22, 2.6, 0x6b4424, world, x, FLOOR, z); put(new THREE.TorusGeometry(.23, .06, 8, 18), 0xf3d9a0, world, x, FLOOR + .9, z).rotation.x = Math.PI / 2; }
    barrel(world, -3.9, FLOOR, -1.6); barrel(world, -3.1, FLOOR, -2.4); barrel(world, 4.1, FLOOR, -2);
    put(new THREE.CircleGeometry(3.2, 48), new THREE.MeshBasicMaterial({ color: 0xffd36b, fog: false }), world, -3.5, 1.6, -34);
    const boats = [boat(world, 5.2, FLOOR - .2, -11, .85), boat(world, -6.5, FLOOR - .2, -17, .9)];
    movers.push(t => boats.forEach((b, i) => { b.position.y = FLOOR - .2 + Math.sin(t * 1.3 + i * 2) * .18; b.rotation.z = Math.sin(t + i) * .05; }));
    const tower = group(world, 7.5, FLOOR - 1, -19);
    for (let i = 0; i < 5; i++) tube(.85 - i * .08, .93 - i * .08, 1.2, i % 2 ? 0xe2463c : 0xfff6ee, tower, 0, .6 + i * 1.2);
    ball(.55, mat(0xfff0a0, { emissive: 0xffd84d, emissiveIntensity: 1.5 }), tower, 0, 6.5); tube(0, .7, .6, 0xe2463c, tower, 0, 7.2);
    const beam = group(tower, 0, 6.5, 0); put(new THREE.ConeGeometry(.8, 6, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff3a8, transparent: true, opacity: .22, side: THREE.DoubleSide, depthWrite: false }), beam, 3, 0, 0).rotation.z = Math.PI / 2;
    movers.push(t => beam.rotation.y = t * .9);
    gull(world, 6, 4.2, -9, .5); gull(world, 4.5, 5.2, -12, -.4); gull(world, 8, 3.4, -13, .33);
    const dol = dolphin(world); dol.visible = false;
    surprise = () => act("dolphin", 1.7, k => { dol.visible = true; dol.position.set(-6 + 12 * k, FLOOR - 1.6 + Math.sin(k * Math.PI) * 5.4, -7); dol.rotation.z = Math.cos(k * Math.PI) * 1.1; }, () => dol.visible = false);
    let auto = 3; movers.push((t, dt) => { auto -= dt; if (auto < 0) { auto = 9; surprise(); } });
  }
  if (N === 3) {                                   // the rocky valley of the sunken ship
    floor.material.color.set(0x9a8f6a); hemi.intensity = 1.6; hemi.color.set(0xc4f5e6); sun.intensity = 1.5;
    stand.material.color.set(0x7a4a26); rim.material.color.set(0x8fb7a5);
    tint(reef, .45, 0x1f6a63);
    for (let i = 0; i < 22; i++) {
      const side = i % 2 ? 1 : -1, r = put(new THREE.DodecahedronGeometry(1.3 + (i % 3) * .5), mat(i % 2 ? 0x3f6b68 : 0x35585c, { flatShading: true }), world, side * (6.2 + (i % 4)), FLOOR + 1 + (i % 3), -2 - i * .65);
      r.scale.y = 1.8 + (i % 4) * .3; r.rotation.set(i, i * 2, 0);
    }
    anchor(world, -3.8, FLOOR, -2.2, .85); barrel(world, 3.7, FLOOR, -1.8).rotation.z = .5; barrel(world, 4.6, FLOOR, -2.6);
    jelly(world, -4.6, 2, -6, 0x6dffd0); jelly(world, 4.8, 3, -8, 0x9fd8ff, 1.2);
    for (let i = 0; i < 3; i++) put(new THREE.ConeGeometry(1.1 + i * .3, 16, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xbfffe9, transparent: true, opacity: .07, side: THREE.DoubleSide, depthWrite: false }), world, -5 + i * 5, 4, -9).rotation.z = .18;
    const wh = whale(world, 0x3f6f86); wh.position.set(-30, 3, -17);
    surprise = () => act("whale", 7, k => wh.position.set(22 - 44 * k, 3 + Math.sin(k * 5) * .6, -16), () => wh.position.x = -30);
    wh.rotation.y = Math.PI;
  }

  /* ---------- where the dive starts: an island or a boat ---------- */
  const launch = new THREE.Group(); scene.add(launch);
  let deck = 0;
  if (N === 1) { const isle = ball(2.4, 0xffe0a0, launch, 0, -.75); isle.scale.y = .32; palm(launch, -1.7, -.2, -.4).scale.setScalar(.85); starfish(launch, 1.2, .08, .9, 0xff7a45); }
  else { boat(launch, -.2, -.62, -.2, 1); deck = .12; }

  /* ---------- poses ---------- */
  function pose(kind, t) {
    for (const a of arms) {
      let z = .35 + Math.sin(t * 2) * .2, bend = .3;
      if (kind === "wave") { z = a.s > 0 ? 2.45 : .25; bend = a.s > 0 ? .45 + Math.sin(t * 8) * .45 : .15; }
      if (kind === "dive") { z = 2.95; bend = 0; }
      if (kind === "cheer") { z = 2.5; bend = Math.sin(t * 14) * .3; }
      a.top.rotation.set(0, 0, a.s * z); a.joint.rotation.set(0, 0, a.s * bend);
      if (kind === "walk") { a.top.rotation.set(Math.sin(t * 9) * .55 * a.s, 0, a.s * .14); a.joint.rotation.set(-.35, 0, 0); }
      if (kind === "stand") { a.top.rotation.z = a.s * .22; a.joint.rotation.z = a.s * .12; }
      if (kind === "row") { a.top.rotation.set(-1.15 - Math.sin(t) * .5, 0, a.s * .28); a.joint.rotation.set(-.55 + Math.sin(t) * .45, 0, 0); }
    }
    for (const l of legs) {
      const speed = kind === "dive" ? 15 : 3.2, amp = kind === "dive" ? .5 : kind === "wave" ? 0 : .28;
      const k = Math.sin(t * speed + (l.s > 0 ? 0 : Math.PI));
      l.top.rotation.set(k * amp, 0, l.s * .06); l.joint.rotation.x = amp * (.5 - k * .5);
      if (kind === "walk") { const w = Math.sin(t * 9 + (l.s > 0 ? 0 : Math.PI)); l.top.rotation.x = w * .6; l.joint.rotation.x = Math.max(0, -w) * .9; }
      if (kind === "stand") { l.top.rotation.x = 0; l.joint.rotation.x = 0; }
      if (kind === "row") { l.top.rotation.x = -1.35; l.joint.rotation.x = 1.3; }
    }
  }

  /* ---------- where things sit on any screen ---------- */
  const ray = new THREE.Raycaster(), rest = V(0, 0, 0), start = V(0, 0, 0), mid = V(0, 0, 0);
  let size = 1;
  const at = (fx, fy, z, out) => { ray.setFromCamera(new THREE.Vector2(fx * 2 - 1, 1 - fy * 2), camera); return ray.ray.intersectPlane(new THREE.Plane(V(0, 0, 1), -z), out); };
  function layout() {
    const w = innerWidth, h = innerHeight, px = Math.min(230, h * .25, w * .5);
    camera.updateMatrixWorld();
    size = px * 2 * Math.abs(camera.position.z - 2.5) * Math.tan(camera.fov * Math.PI / 360) / h / 3.3;
    at(1 - Math.min(.2, px * .42 / w), w / h < .7 ? .34 : .62, 2.5, rest);
    at(.5, .4, 1.5, start);
    at(.5, .46, 2.5, mid);
  }

  let state = "intro", cheer = 0, flipT = 0;
  const from = V(0, 0, 0), tmp = V(0, 0, 0);
  const smooth = k => k * k * (3 - 2 * k), clamp = k => Math.max(0, Math.min(1, k));

  return {
    diver,
    layout,
    kit: { diver, legs, fins: legs.map(l => l.fin), pose, burst, puff, group, put, ball, pill, box, tube, mat, boat, palm, starfish, dolphin, anchor, barrel },
    /* a path arrives by its own trip, not by diving */
    arrive() { state = "swim"; launch.visible = false; legs.forEach(l => l.fin.visible = true); },
    traveling() { state = "trip"; launch.visible = false; },
    celebrate(at3) { cheer = 1.3; burst(at3); surprise(); },
    /* tap on the diver: a somersault */
    tapped(r) { if (state !== "swim" || !r.intersectObject(diver, true)[0]) return false; flipT = 1; cheer = 1; burst(diver.position, 16, 2.5); return true; },
    beginDive() { state = "dive"; from.copy(diver.position); },
    /* k: 0..1 of the running dive */
    diving(k, first) {
      const s = diver.scale.x || size;
      if (first && k < .28) {                        // jump off the island / boat with a somersault
        const j = k / .28;
        diver.position.lerpVectors(from, mid, j); diver.position.y += Math.sin(j * Math.PI) * 2.6;
        diver.rotation.set(0, 0, -Math.PI * smooth(j)); diver.scale.setScalar(size * (1.1 + .25 * j));
      } else if (k < .76) {                          // head first, kicking, bubbles behind
        const j = first ? (k - .28) / .48 : k / .76;
        tmp.copy(mid); tmp.x += Math.sin(j * 9) * .5; tmp.y += Math.sin(j * Math.PI) * -.6;
        if (first) diver.position.copy(tmp); else diver.position.lerpVectors(from, tmp, smooth(clamp(j * 2.2)));
        diver.rotation.set(0, Math.sin(j * 6) * .7, -Math.PI + Math.sin(j * 9) * .16);
        diver.scale.setScalar(size * 1.35);
        for (let i = 0; i < 2; i++) { tmp.copy(diver.position); tmp.y += 1.3 * s; puff(tmp, 1.1); }
        if (first && !this.splashed) { this.splashed = true; burst(from, 40, 4); }
      } else {                                       // turn upright and swim to the side
        const j = smooth((k - .76) / .24);
        diver.position.lerpVectors(mid, rest, j); diver.rotation.set(0, -.35 * j, -Math.PI * (1 - j)); diver.scale.setScalar(size * (1.35 - .35 * j));
      }
      if (first) launch.position.y = start.y - 2.1 * size + smooth(clamp((k - .18) / .6)) * 24;
    },
    endDive() { state = "swim"; launch.visible = false; },
    update(t, dt) {
      for (const m of [...movers]) m(t, dt);
      for (const o of breath) { if (o.life > 0) { o.life -= dt; o.b.position.y += dt * 2.4; o.b.position.x += Math.sin(t * 9 + o.b.position.y * 3) * dt * .3; if (o.life <= 0) o.b.position.y = -99; } }
      for (const s of sparks) { if (s.life > 0) { s.life -= dt; s.v.y -= 7 * dt; s.o.position.addScaledVector(s.v, dt); s.o.rotation.x += dt * 8; s.o.rotation.y += dt * 6; if (s.life <= 0) s.o.visible = false; } }
      if (cheer > 0) cheer -= dt;
      if (state === "trip" || (N === 3 && state === "swim")) return;
      if (state === "intro") {
        launch.position.set(start.x, start.y - 2.1 * size + Math.sin(t * 1.6) * .07, start.z); launch.scale.setScalar(size * .95);
        diver.position.set(start.x, launch.position.y + (deck + 1.55) * size, start.z + .4); diver.scale.setScalar(size * 1.1); diver.rotation.set(0, Math.sin(t * .9) * .25, 0);
        pose("wave", t);
      } else if (state === "dive") pose("dive", t);
      else {
        const standing = N !== 0;
        diver.position.set(rest.x, rest.y + (standing ? 0 : Math.sin(t * 1.5) * .18), rest.z); diver.scale.setScalar(size);
        if (flipT > 0) flipT = Math.max(0, flipT - dt * 1.3);
        diver.rotation.set(flipT ? smooth(1 - flipT) * Math.PI * 2 : 0, -.35 + (cheer > 0 ? cheer * 9.66 : Math.sin(t * .7) * .2), standing ? 0 : Math.sin(t * 1.1) * .08);
        pose(cheer > 0 ? "cheer" : standing ? "wave" : "swim", t);
        if (!standing && (t % 2.6) < dt * 1.5) { tmp.copy(diver.position); tmp.y += 1.6 * size; tmp.z += .3; puff(tmp); puff(tmp, .35); }
      }
    },
  };
}
