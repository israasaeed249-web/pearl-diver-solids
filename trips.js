/* رحلة كل مسار: مشي على الشاطئ، تجديف إلى الرصيف، غوّاصة تبحث بالكشّاف */
export function makeTrip({ THREE, scene, camera, place, N, AR, $, chips, button, say, beep, win }) {
  const K = place.kit, { group, ball, pill, box, tube, put, mat } = K;
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const root = new THREE.Group(); scene.add(root);
  const me = K.diver, smooth = k => k * k * (3 - 2 * k), clamp = k => Math.max(0, Math.min(1, k));
  let going = false, over = false, t = 0, lift = 1, finished = null;
  const movers = [];
  const screenOf = v => { const p = v.clone().project(camera); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight]; };
  const scrap = () => { root.visible = false; over = true; };

  function arrive(text) {
    if (over) return; over = true; $("bottom").innerHTML = ""; win(); say(text, true, true);
    setTimeout(() => { say(""); scrap(); $("dark").hidden = true; finished(); }, 1800);
  }

  /* ===== path 1: walk along the beach to the lagoon ===== */
  function walk() {
    const ground = -3, TOTAL = 5, things = [];
    put(new THREE.BoxGeometry(60, .4, 34), 0xffe2a3, root, 0, ground - .2, -2);
    const sea = new THREE.PlaneGeometry(90, 40, 60, 24); sea.rotateX(-Math.PI / 2);
    const water = put(sea, mat(0x25c0c9, { roughness: .2, metalness: .3, flatShading: true }), root, 0, ground - .15, -39);
    const sunball = put(new THREE.CircleGeometry(2, 40), new THREE.MeshBasicMaterial({ color: 0xffe36b, fog: false }), root, 3, 6.5, -30);
    for (let i = 0; i < 12; i++) {
      const side = i % 2 ? 1 : -1, z = -16 + i * 2.3;
      if (i % 3 === 0) things.push(K.palm(root, side * (3.6 + (i % 2)), ground, z));
      things.push(K.starfish(root, side * (1.7 + (i % 4) * .5), ground + .12, z + 1, [0xff7a45, 0xff5e7e, 0xc06bff][i % 3]));
      const sh = ball(.24, mat(0xfff0f4, { metalness: .4, roughness: .2 }), root, -side * (1.6 + (i % 3) * .4), ground + .08, z); sh.scale.y = .55; things.push(sh);
    }
    const prizes = Array.from({ length: TOTAL }, () => { const p = ball(.26, mat(0xfff6ee, { emissive: 0x888066, metalness: .6, roughness: .1 }), root, 0, -9, 0); return { p, k: 1 }; });
    const prints = Array.from({ length: 14 }, (_, i) => { const f = put(new THREE.CircleGeometry(.17, 12), 0xd9b374, root, (i % 2 ? .25 : -.25), ground + .02, 20); f.rotation.x = -Math.PI / 2; f.scale.y = 1.5; return f; });
    let steps = 0, move = 0, printAt = 0;
    const HOME = 2.5;
    function step() {
      if (over || move > 0 || steps >= TOTAL) return;
      move = 1; beep(300 + steps * 60);
      const z = prizes[steps]; z.k = 0;
      const f = prints[printAt++ % prints.length]; f.position.z = HOME + .3;
    }
    movers.push(dt => {
      const v = water.geometry.attributes.position; for (let i = 0; i < v.count; i++) v.setY(i, Math.sin(v.getX(i) * .7 + t * 1.8) * .14 + Math.cos(v.getZ(i) * .8 + t * 1.4) * .14); v.needsUpdate = true;
      sunball.scale.setScalar(1 + Math.sin(t * 2) * .05);
      if (move > 0) {
        const d = Math.min(move, dt / .9); move -= d;
        const shift = d * 3.2;
        for (const o of things) { o.position.z += shift; if (o.position.z > 11) o.position.z -= 27; }
        for (const f of prints) f.position.z += shift;
        water.position.z += shift * 1.25;
        if (move <= 1e-6) {
          move = 0; steps++; chips(TOTAL, steps, "🐚"); K.burst(V(0, me.position.y, HOME + .5), 16, 3); beep(880);
          if (steps === TOTAL) arrive("وصلتَ إلى الماء! المحارات أمامك.");
        }
      }
      prizes.forEach((q, i) => { if (q.k >= 1) { q.p.visible = false; return; } q.k = Math.min(1, q.k + dt * 1.1); q.p.visible = true; const j = smooth(q.k); q.p.position.set((i % 2 ? 2 : -2) * (1 - j), ground + .3 + j * 2.4 + Math.sin(j * Math.PI) * 1.2, -4 + (HOME + 4) * j); q.p.rotation.y += dt * 6; });
      /* the diver: waving at first, then walking away towards the sea */
      const s = 1.05, walking = move > 0;
      me.scale.setScalar(s); me.position.set(0, ground + 1.45 * s + (walking ? Math.abs(Math.sin(t * 9)) * .12 : 0) - (steps === TOTAL ? .7 : 0), HOME);
      me.rotation.set(0, going ? Math.PI : Math.sin(t * .8) * .25, 0);
      K.fins.forEach(f => f.visible = false);
      K.pose(!going ? "wave" : walking ? "walk" : "stand", t);
    });
    return { start() { chips(TOTAL, 0, "🐚"); $("title").textContent = "👣 امشِ إلى البحر"; $("ask").textContent = "المس زر الخطوة، واجمع اللآلئ من الرمل حتى تصل إلى الماء."; button("👣 خطوة", "go", step); }, tap: step };
  }

  /* ===== path 2: row the boat to the fisherman's dock ===== */
  function row() {
    const level = -1.8, TOTAL = 6;
    const sea = new THREE.PlaneGeometry(130, 90, 90, 50); sea.rotateX(-Math.PI / 2);
    const water = put(sea, mat(0x2f86ad, { roughness: .2, metalness: .35, flatShading: true }), root, 0, level - .25, -30);
    put(new THREE.CircleGeometry(2.8, 48), new THREE.MeshBasicMaterial({ color: 0xffd36b, fog: false }), root, 3, 1.4, -32);
    const boatG = group(root, 0, level, 2);
    const hullG = K.boat(boatG, 0, .15, -.3, .95); hullG.rotation.y = Math.PI;
    hullG.children.slice(2).forEach(o => o.visible = false);           // a rowing boat: no mast, no sail
    const oars = [1, -1].map(side => { const o = group(boatG, .1, .75, side > 0 ? .95 : -.9); tube(.06, .06, 2.7, 0x9b6a3c, o, 0, -.7); box(.34, .7, .07, 0xc98f5a, o, 0, -2.05); return o; });
    const flag = box(.7, .45, .04, 0xd63a3a, boatG, 2.2, 1.6); tube(.04, .04, 1.2, 0x5d3a1a, boatG, 2.55, 1.2);
    const floats = Array.from({ length: 7 }, (_, i) => { const g = group(root, -12 + i * 4, level, i % 2 ? -6 - i % 3 : 5.5); if (i % 3 === 0) { tube(.25, .35, .9, 0xe2463c, g, 0, .35); ball(.16, 0xfff6ee, g, 0, .95); } else put(new THREE.DodecahedronGeometry(.5 + (i % 3) * .2), 0x6a6a8a, g); return g; });
    const dock = group(root, -18, level, 1.4);
    for (let i = 0; i < 9; i++) box(.62, .22, 4.2, i % 2 ? 0xa9743f : 0x96653a, dock, -i * .66, .5);
    for (const x of [0, -2.6, -5.2]) for (const z of [-2, 2]) tube(.18, .2, 2.4, 0x6b4424, dock, x, .1, z);
    K.barrel(dock, -1.8, .6, -1.2).scale.setScalar(.8); K.barrel(dock, -3.2, .6, -.8).scale.setScalar(.7);
    ball(.3, mat(0xfff0a0, { emissive: 0xffd84d, emissiveIntensity: 1.6 }), dock, -.2, 2.3, -1.8); tube(.07, .07, 1.8, 0x3d2b20, dock, -.2, 1.4, -1.8);
    const dol = K.dolphin(root); dol.visible = false; let jump = -1;
    let strokes = 0, move = 0;
    function stroke() {
      if (over || move > 0 || strokes >= TOTAL) return;
      move = 1; beep(260 + strokes * 50);
      if (strokes % 2 === 1) jump = 0;
    }
    movers.push(dt => {
      const v = water.geometry.attributes.position; for (let i = 0; i < v.count; i++) v.setY(i, Math.sin(v.getX(i) * .7 + t * 1.7 + strokes) * .13 + Math.cos(v.getZ(i) * .8 + t * 1.3) * .13); v.needsUpdate = true;
      const half = Math.abs(camera.position.z - 2) * Math.tan(camera.fov * Math.PI / 360) * camera.aspect;
      if (move > 0) {
        const d = Math.min(move, dt / 1); move -= d;
        for (const f of floats) { f.position.x += d * 3.4; if (f.position.x > 14) f.position.x -= 28; }
        if (Math.random() < .5) K.puff(V(boatG.position.x + 2.4, level + .2, 2.8), .8);
        if (move <= 1e-6) { move = 0; strokes++; chips(TOTAL, strokes, "🚣"); if (strokes === TOTAL) arrive("وصلتَ إلى رصيف الصيّاد!"); }
      }
      const done = (strokes + (move > 0 ? 1 - move : 0)) / TOTAL;
      dock.position.x = -half - 9 + smooth(clamp((done - .35) / .65)) * (9 + Math.min(3.2, half * .45));
      const swing = move > 0 ? (1 - move) * Math.PI * 2 : 0;
      oars.forEach((o, i) => { const side = i ? -1 : 1; o.rotation.set(-side * (1.05 - Math.sin(swing) * .2), 0, Math.cos(swing) * 1 - .15); });
      boatG.position.y = level + Math.sin(t * 1.8) * .09; boatG.rotation.z = Math.sin(t * 1.3) * .025 + Math.sin(swing) * .03;
      flag.rotation.y = Math.sin(t * 5) * .25;
      floats.forEach((f, i) => f.position.y = level + Math.sin(t * 2 + i) * .1);
      if (jump >= 0) { jump += dt / 1.6; dol.visible = jump < 1; dol.position.set(4.5 - 9 * jump, level - 1.4 + Math.sin(jump * Math.PI) * 5, -4.5); dol.rotation.set(0, Math.PI, Math.cos(jump * Math.PI) * -1.1); if (jump >= 1) jump = -1; }
      const s = .95;
      me.scale.setScalar(s); me.position.set(0, boatG.position.y + 1.05, 1.9); me.rotation.set(move > 0 ? Math.sin(swing) * .22 : 0, going ? -.25 : Math.sin(t * .8) * .2, boatG.rotation.z);
      K.pose(!going ? "wave" : "row", swing);
    });
    return { start() { chips(TOTAL, 0, "🚣"); $("title").textContent = "🚣 جدّف إلى الرصيف"; $("ask").textContent = "كل لمسة ضربة مجداف. انظر إلى الدلافين وأنت تجدّف!"; button("🚣 جدّف", "go", stroke); }, tap: stroke };
  }

  /* ===== path 3: a yellow submarine searches the dark with its light ===== */
  function submarine() {
    const sub = group(scene);
    const yellow = mat(0xffc21f, { roughness: .35, metalness: .35 });
    pill(1.15, 1.7, yellow, sub, 0, 0, -.55).rotation.z = Math.PI / 2;
    tube(.5, .65, .7, yellow, sub, -.2, 1.35, -.55); tube(.09, .09, .8, 0x55656e, sub, -.2, 2, -.55); box(.55, .18, .18, 0x55656e, sub, .02, 2.4, -.55);
    put(new THREE.CircleGeometry(.92, 40), 0x0f4a66, sub, .25, 0, .62);
    put(new THREE.TorusGeometry(.95, .13, 12, 40), mat(0xc98f2a, { metalness: .6 }), sub, .25, 0, .8);
    for (let i = 0; i < 8; i++) ball(.07, 0xfff0b0, sub, .25 + Math.cos(i * .785) * .95, Math.sin(i * .785) * .95, .94);
    for (const x of [-1.25, 1.65]) ball(.2, mat(0x9be8ff, { emissive: 0x2a7f99 }), sub, x, 0, .55);
    const prop = group(sub, 2.2, 0, -.55); for (const a of [0, 1, 2]) { const blade = group(prop); blade.rotation.x = a * 2.09; ball(.34, 0xe2463c, blade, 0, .42).scale.set(.2, 1.3, .5); }
    const lampL = new THREE.PointLight(0xfff3c0, 12, 8); lampL.position.set(.3, .4, 2.2); sub.add(lampL);
    const spots = [
      { make: () => K.anchor(root, 0, 0, 0, .75), dy: -1.1, fx: .2, fy: .4, found: "وجدتَ المرساة! السفينة قريبة." },
      { make: () => { const g = group(root); K.barrel(g, -.4, -.6, 0); K.barrel(g, .55, -.8, -.6).rotation.z = .7; return g; }, dy: 0, fx: .8, fy: .52, found: "براميل السفينة! تابع البحث." },
      { make: () => { const g = group(root); const w = K.boat(g, 0, 0, 0, .62); w.rotation.z = -.22; ball(.3, 0x10202e, g, -.3, -.1, 1.1).scale.z = .2; return g; }, dy: 0, fx: .5, fy: .27, found: "ها هي السفينة الغارقة!" },
    ].map(s => ({ ...s, o: s.make() }));
    const ray = new THREE.Raycaster();
    const at = (fx, fy, z) => { ray.setFromCamera(new THREE.Vector2(fx * 2 - 1, 1 - fy * 2), camera); return ray.ray.intersectPlane(new THREE.Plane(V(0, 0, 1), -z), V(0, 0, 0)); };
    let found = 0, held = 0, lx = innerWidth * .5, ly = innerHeight * .55, pointed = false;
    const mini = () => Math.min(1, innerWidth / 620);
    function dress(inSub) { K.legs.forEach(l => l.top.visible = !inSub); }
    movers.push(dt => {
      camera.updateMatrixWorld();
      prop.rotation.x += dt * (going ? 14 : 5);
      const s = Math.max(.62, mini()), p = at(.5, going ? .74 : .4, 1);
      sub.position.set(p.x + (going ? (lx / innerWidth - .5) * 1.4 : 0), p.y + Math.sin(t * 1.6) * .12, 1); sub.scale.setScalar(s); sub.rotation.z = Math.sin(t) * .03;
      spots.forEach((q, i) => { const c = at(q.fx, q.fy, -1); q.o.position.set(c.x, c.y + q.dy * s, -1); q.o.scale.setScalar(s); q.o.visible = going && i <= found; });
      dress(true);
      me.scale.setScalar(.82 * s); me.position.set(sub.position.x + .25 * s, sub.position.y - .72 * s, 1 + 1.15 * s); me.rotation.set(0, Math.sin(t * .9) * .3, sub.rotation.z);
      K.pose(going ? "stand" : "wave", t);
      if (!going) return;
      const [sx, sy] = screenOf(sub.position), goal = spots[found];
      const d = $("dark"); d.style.setProperty("--x", lx + "px"); d.style.setProperty("--y", ly + "px"); d.style.setProperty("--sx", sx + "px"); d.style.setProperty("--sy", sy + "px");
      const [gx, gy] = screenOf(at(goal.fx, goal.fy, -1));
      held = pointed && Math.hypot(lx - gx, ly - gy) < 80 ? held + dt : 0;
      if (held > .5) {
        held = 0; found++; chips(spots.length, found, "🔦"); K.burst(goal.o.position.clone(), 24, 3); win(); say(goal.found, true);
        if (found === spots.length) { found = spots.length - 1; arrive("ها هي السفينة الغارقة! هيّا نرممها."); }
      }
      if (Math.random() < .3) K.puff(V(sub.position.x + 2.4 * s, sub.position.y, .5), .3);
    });
    return {
      start() { chips(spots.length, 0, "🔦"); $("title").textContent = "🔦 ابحث عن السفينة"; $("ask").textContent = "الأعماق مظلمة! حرّك إصبعك لتوجّه الكشّاف وابحث عن السفينة."; $("dark").hidden = false; },
      move(x, y) { lx = x; ly = y; pointed = true; },
      tap(x, y) { this.move(x, y); },
      /* after the search the pupil stays in a small submarine beside the games */
      rest(dt) {
        const s = .62 * Math.max(.7, mini()), p = at(innerWidth / innerHeight < .7 ? .78 : .86, innerWidth / innerHeight < .7 ? .34 : .6, 2);
        t += dt; prop.rotation.x += dt * 5; sub.visible = true; sub.position.set(p.x, p.y + Math.sin(t * 1.4) * .15, 2); sub.scale.setScalar(s); sub.rotation.z = Math.sin(t) * .05;
        dress(true); me.scale.setScalar(.82 * s); me.position.set(p.x + .25 * s, sub.position.y - .72 * s, 2 + 1.15 * s); me.rotation.set(0, -.3 + Math.sin(t * .8) * .25, sub.rotation.z); K.pose("stand", t);
      },
    };
  }

  const trip = [null, walk, row, submarine][N]();
  return {
    begin(done) { going = true; finished = done; trip.start(); },
    tap(x, y) { if (!over) trip.tap?.(x, y); },
    move(x, y) { if (!over) trip.move?.(x, y); },
    get active() { return !over; },
    update(dt) {
      if (over) { trip.rest?.(dt); return; }
      t += dt; lift += ((going ? 0 : 1) - lift) * Math.min(1, dt * 3);
      root.position.y = N === 3 ? 0 : lift * 3.1;
      for (const m of movers) m(dt);
      if (N !== 3) me.position.y += root.position.y;
    },
  };
}
