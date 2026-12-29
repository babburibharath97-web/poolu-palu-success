// Each step: collect `goal` good items while dodging the bad ones. `pay` is rupees per item.
const STAGES = [
  { name: "Milk", te: "పాలు", icon: "🥛", verb: "పాలు అమ్ముడు Start", ride: "milk", good: ["milk"], bad: ["cow", "rock"], goal: 12, pay: 10, speed: 14, sky: "#ffb765", mid: "#a34a86", top: "#1b2a63", stars: 1, ground: "#8fce58", hill: "#6fae5b", road: "#b98458", edge: "#efbd80", side: ["palm", "hut", "tree", "palm", "field"] },
  { name: "Flowers", te: "పూలు", icon: "🌼", verb: "పూలు అమ్ముడు Start", ride: "flowers", good: ["marigold", "rose"], bad: ["dog", "barrier", "cow"], goal: 14, pay: 20, speed: 16, sky: "#ffbf9e", mid: "#f59ab0", top: "#e0699a", stars: 0, ground: "#7cc26a", hill: "#5fa873", road: "#b98458", edge: "#efbd80", side: ["field", "palm", "bathukamma", "houseA", "tree"] },
  { name: "Borewell", te: "బోర్", icon: "💧", verb: "బోర్ వేసుడు Start", ride: "borewell", good: ["drop", "gear"], bad: ["rock", "cow", "auto"], goal: 16, pay: 30, speed: 17.5, sky: "#ffe2a6", mid: "#b5dcdc", top: "#58aee0", stars: 0, ground: "#c9b765", hill: "#b08a55", road: "#a87650", edge: "#e3b57c", side: ["hut", "palm", "houseA", "tree", "hut"] },
  { name: "College", te: "కాలేజ్", icon: "🎓", verb: "College కట్టుడు Start", ride: "college", good: ["book", "cap", "pencil"], bad: ["auto", "barrier", "bus"], goal: 18, pay: 40, speed: 19, sky: "#d3f0f4", mid: "#92cdee", top: "#3d9be0", stars: 0, ground: "#a9c46c", hill: "#6da89a", road: "#5b5f6b", edge: "#e9c98d", side: ["shop", "houseA", "tree", "houseB", "houseC"] },
  { name: "Hospital", te: "దవాఖాన", icon: "🏥", verb: "దవాఖాన కట్టుడు Start", ride: "hospital", good: ["heart", "kit"], bad: ["truck", "bus", "auto", "barrier"], goal: 19, pay: 50, speed: 20.5, sky: "#d9f5e6", mid: "#96dbd6", top: "#38a8b8", stars: 0, ground: "#83bd86", hill: "#5f9f97", road: "#5b5f6b", edge: "#e9c98d", side: ["houseB", "tower", "tree", "shop", "houseC"] },
  { name: "Minister", te: "మంత్రి", icon: "🏆", verb: "Minister అయితా, పద!", ride: "minister", good: ["trophy", "medal"], bad: ["truck", "bus", "auto", "barrier"], goal: 20, pay: 60, speed: 22, sky: "#ffb98a", mid: "#b0528f", top: "#2c2468", stars: 1, ground: "#83bd86", hill: "#7a7fc0", road: "#4d505c", edge: "#e8d6a0", side: ["tower", "houseB", "tree", "tower", "houseC"] }
];
const UPGRADES = {
  price: { icon: "💰", name: "మంచి Rate", costs: [150, 500, 1500], about: l => `ప్రతి దానికి ${l * 25}% ఎక్కువ పైసలు` },
  life: { icon: "❤️", name: "Extra life", costs: [200, 800], about: l => `${3 + l} lives తో ride start` },
  magnet: { icon: "🧲", name: "Magnet", costs: [300, 1200], about: l => l > 1 ? "అన్ని lanes నుంచి గుంజుతది" : "పక్క lane నుంచి గుంజుతది" }
};
const $ = id => document.getElementById(id), LANE = 2, GAP = 16, pick = a => a[Math.floor(Math.random() * a.length)];
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const S = { stage: 0, money: 0, open: 0, up: { price: 0, life: 0, magnet: 0 }, lives: 3, got: 0, lane: 1, x: 1, items: [], safe: 0, dist: 0, row: 0, shake: 0, step: 0, t: 0, on: false, won: false, cam: 0 };

// ---------- Scene ----------
const renderer = new THREE.WebGLRenderer({ canvas: $("c"), antialias: true });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(62, 1, .1, 260);
// Painted sky: a gradient dome with light rays and, before dawn and at dusk, stars.
const sky = new THREE.Mesh(new THREE.SphereGeometry(230, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, stars: { value: 0 }, time: { value: 0 } },
  vertexShader: "varying vec3 d; void main(){ d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
  fragmentShader: `varying vec3 d; uniform vec3 top, low, mid; uniform float stars, time;
    float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    void main(){ float h = clamp(d.y * 2.1, 0., 1.); vec3 c = mix(mix(low, mid, smoothstep(0., .3, h)), top, smoothstep(.22, .72, h));
      vec2 q = vec2(d.x / (abs(d.z) + .15), d.y); float a = atan(q.x - (d.z < 0. ? .12 : 0.), q.y + .08);
      float ray = pow(.5 + .5 * sin(a * 15. + time * .08), 5.) * smoothstep(1.3, .1, abs(a)) * smoothstep(.75, .02, d.y); c += vec3(1., .8, .42) * ray * .17;
      c += vec3(1., .74, .34) * exp(-6. * length(q)) * .4;
      vec2 g = vec2(atan(d.x, d.z) * 34., d.y * 44.), id = floor(g), f = fract(g) - .5; float s = hash(id);
      if (s > .9) { vec2 p = f - (vec2(hash(id + 3.), hash(id + 7.)) - .5) * .5; float tw = .6 + .4 * sin(time * 2. + s * 90.); c += vec3(1., .93, .75) * stars * tw * smoothstep(.12, .4, d.y) * (smoothstep(.1, .0, length(p)) + (s > .975 ? smoothstep(.36, 0., abs(p.x) + abs(p.y) * 6.) + smoothstep(.36, 0., abs(p.y) + abs(p.x) * 6.) : 0.)); }
      gl_FragColor = vec4(c, 1.); }` }));
sky.renderOrder = -1; scene.add(sky);
scene.fog = new THREE.Fog(0xffffff, 45, 105);
scene.add(new THREE.HemisphereLight(0xfff6ea, 0xe0b88a, .5));
const sun = new THREE.DirectionalLight(0xffe9c2, .64); sun.position.set(-7, 14, 7); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 3; Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 24, bottom: -10, near: 1, far: 50 }); sun.shadow.bias = -.002;
scene.add(sun);
function slab(w, color, x, y) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 260), new THREE.MeshLambertMaterial({ color }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, y, -40); m.receiveShadow = true; scene.add(m); return m;
}
const ground = slab(240, "#86c357", 0, -.04); edge = slab(8, "#e9c98d", 0, -.02), road = slab(6.5, "#5b5f6b", 0, 0);
for (const x of [-3.1, 3.1]) slab(.12, "#fff6dc", x, .012);
const dashes = [];
for (let i = 0; i < 38; i++) for (const x of [-1, 1]) {
  const d = new THREE.Mesh(new THREE.PlaneGeometry(.12, 1.7), new THREE.MeshBasicMaterial({ color: "#fff6dc" }));
  d.rotation.x = -Math.PI / 2; d.position.set(x, .015, 0); d.userData.z = i * 4; scene.add(d); dashes.push(d);
}
const hillMat = new THREE.MeshBasicMaterial({ fog: false });
for (const [x, z, r] of [[-70, -170, 45], [-20, -190, 34], [30, -185, 40], [80, -170, 48], [-60, 120, 40], [10, 140, 36], [70, 125, 44]]) {
  const h = new THREE.Mesh(new THREE.SphereGeometry(r, 48, 24), hillMat); h.scale.y = .55; h.position.set(x, -5, z); scene.add(h);
}
const cloudMat = new THREE.MeshBasicMaterial({ color: "#ffffff", fog: false }), clouds = [];
for (let i = 0; i < 9; i++) {
  const c = new THREE.Group();
  for (const [x, y, r] of [[-3, 0, 2.2], [0, .8, 3.2], [3.2, 0, 2.4]]) { const b = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), cloudMat); b.position.set(x, y, 0); b.scale.y = .7; c.add(b); }
  c.position.set((i * 37) % 130 - 65, 30 + i % 3 * 8, i < 6 ? -150 : 110); scene.add(c); clouds.push(c);
}
const sunBall = new THREE.Mesh(new THREE.SphereGeometry(7, 24, 16), new THREE.MeshBasicMaterial({ color: "#fff3b0", fog: false })); sunBall.position.set(20, 38, -180); scene.add(sunBall);

const rides = {}; let hero = null, side = [];
const BACK = 48, SPAN = 160;
function dress(n) {
  const s = STAGES[n];
  sky.material.uniforms.top.value.set(s.top); sky.material.uniforms.low.value.set(s.sky); sky.material.uniforms.mid.value.set(s.mid); sky.material.uniforms.stars.value = s.stars; clouds.forEach(c => c.visible = !s.stars); sunBall.visible = !s.stars; scene.fog.color.set(s.sky); ground.material.color.set(s.ground); hillMat.color.set(s.hill); road.material.color.set(s.road); edge.material.color.set(s.edge);
  if (hero) scene.remove(hero);
  hero = rides[s.ride] = rides[s.ride] || makeRide(s.ride); scene.add(hero);
  side.forEach(o => scene.remove(o)); side = [];
  for (let i = 0; i < 40; i++) {
    const kind = n > 2 && i === 6 ? "charminar" : s.side[Math.floor(i / 2) * 3 % s.side.length], o = T[kind].clone(), left = i % 2 ? -1 : 1;
    o.userData.z = Math.floor(i / 2) * 8 + (left > 0 ? 3 : 0); o.position.x = left * (6.6 + (i * 7 % 5) * .55 + (kind === "charminar" ? 2.2 : 0));
    o.rotation.y = kind === "charminar" ? 0 : /house|shop|tower|hut/.test(kind) ? -left * 1.1 : i; scene.add(o); side.push(o);
  }
}
// Small bouncing bits: sparkles, dust and confetti.
const bits = [];
for (let i = 0; i < 70; i++) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(.13, .13, .04), new THREE.MeshBasicMaterial()); b.visible = false; b.userData = { v: V(0, 0, 0), life: 0 }; scene.add(b); bits.push(b);
}
let bitI = 0;
function burst(n, pos, colors, power) {
  for (let i = 0; i < n; i++) {
    const b = bits[bitI++ % bits.length]; b.position.copy(pos); b.visible = true; b.material.color.set(pick(colors)); b.userData.life = .9;
    b.userData.v.set((Math.random() - .5) * power, Math.random() * power, (Math.random() - .5) * power);
  }
}
const PARTY = ["#ffc531", "#ff5c93", "#4fd1c5", "#ffffff", "#ff7a3d"];

// ---------- Interface ----------
const rs = n => "₹" + n.toLocaleString("en-IN"), saved = () => ({ v: 2, stage: S.stage, money: S.money, open: S.open, up: S.up });
function save() { try { localStorage.setItem("mts-save", JSON.stringify(saved())); } catch {} }
function hud() {
  const s = STAGES[S.stage];
  $("stage").textContent = `${s.icon} ${s.te} ${S.got}/${s.goal}`; $("lives").textContent = "❤️".repeat(S.lives) || "💔";
  $("score").textContent = rs(S.money); $("fill").style.width = S.got / s.goal * 100 + "%";
}
function pop(text, bad) {
  const p = document.createElement("div"); p.className = "pop" + (bad ? " bad" : ""); p.textContent = text;
  const v = V(hero.position.x, 2.9, 0).project(cam); p.style.left = (v.x + 1) * 50 + "%"; p.style.top = (1 - v.y) * 50 + "%";
  $("game").appendChild(p); setTimeout(() => p.remove(), 800);
}
function clearItems() { S.items.forEach(i => scene.remove(i.obj)); S.items = []; }
// The start screen: Mallanna is parked and waving, nothing else moves until the ride starts.
function home(n, note = "") {
  clearItems(); dress(n);
  Object.assign(S, { stage: n, got: 0, lane: 1, x: 1, safe: 0, row: 0, shake: 0, dist: 0, on: false, won: false });
  $("note").textContent = note; menu(false);
}
function menu(shop) {
  $("game").classList.remove("riding"); $("home").hidden = shop; $("shop").hidden = !shop;
  document.querySelectorAll(".money").forEach(e => e.textContent = rs(S.money));
  $("go").textContent = STAGES[S.stage].verb;
  const steps = $("steps"); steps.textContent = "";
  STAGES.forEach((s, i) => {
    const b = document.createElement("button"), e = document.createElement("span"); e.textContent = i > S.open ? "🔒" : s.icon; b.append(e, s.te, document.createElement("br"), s.name);
    b.disabled = i > S.open; b.setAttribute("aria-pressed", i === S.stage); b.onclick = () => home(i); steps.append(b);
  });
  const list = $("list"); list.textContent = "";
  for (const [k, u] of Object.entries(UPGRADES)) {
    const l = S.up[k], cost = u.costs[l], row = document.createElement("div"), t = document.createElement("div"), b = document.createElement("button"), h = document.createElement("strong"), d = document.createElement("span");
    row.className = "item"; h.textContent = `${u.icon} ${u.name} ${l}/${u.costs.length}`; d.textContent = u.about(Math.min(l + 1, u.costs.length)); t.append(h, d);
    b.textContent = cost ? rs(cost) : "Full ✓"; b.disabled = !cost || S.money < cost; b.setAttribute("aria-label", cost ? `Buy ${u.name} for ${rs(cost)}` : `${u.name} is full`);
    b.onclick = () => { S.money -= cost; S.up[k]++; Sound.init(); Sound.coin(4); save(); menu(true); }; row.append(t, b); list.append(row);
  }
  fit();
}
function ride() {
  Sound.init();
  if (!S.money && !S.open && !S.told) { S.told = true; $("home").hidden = true; tell(OPENING[0], OPENING[1], "", "పద పోదాం!", () => { $("story").hidden = true; ride(); }, "story0.jpg"); fit(); return; }
  S.lives = 3 + S.up.life; S.on = true; $("game").classList.add("riding"); $("home").hidden = $("shop").hidden = true; hud();
  document.activeElement?.blur(); Sound.play(S.stage); hero.pedals ? Sound.bell() : Sound.horn();
}
$("act").onclick = () => Biz.tap(); $("go").onclick = ride; $("upgrades").onclick = () => menu(true); $("back").onclick = () => menu(false);

// ---------- Play ----------
function spawn(z) {
  const s = STAGES[S.stage], lanes = [0, 1, 2].sort(() => Math.random() - .5);
  // At most two lanes are blocked, so there is always a way through.
  const bad = Math.random() < .2 + S.stage * .07 ? 2 : 1;
  lanes.forEach((lane, i) => {
    if (i > bad) return;
    const isBad = i < bad, kind = pick(isBad ? s.bad : s.good), obj = T[kind].clone();
    obj.position.set((lane - 1) * LANE, isBad ? 0 : 1.15, z);
    if (kind === "cow") obj.rotation.y = pick([.7, -.7]);
    scene.add(obj); S.items.push({ lane, bad: isBad, kind, obj, z });
  });
}
function update(dt) {
  if (Biz.arriving) return Biz.roll(dt); if (Biz.site) return;
  const s = STAGES[S.stage], go = s.speed * dt;
  S.dist += go; S.safe = Math.max(0, S.safe - dt);
  if ((S.row -= go) <= 0) { spawn(-62); S.row += GAP; }
  if ((S.step -= go) <= 0) { Sound.ride(!!hero.pedals); S.step = hero.pedals ? 2.2 : 1.8; }
  for (const it of S.items) {
    it.z += go; it.obj.position.z = it.z;
    if (!it.bad && S.up.magnet && it.z > -9 && Math.abs(it.lane - S.x) < (S.up.magnet > 1 ? 3 : 1.4)) { it.lane += (S.x - it.lane) * Math.min(1, dt * 9); it.obj.position.x = (it.lane - 1) * LANE; }
    if (!it.bad) { it.obj.rotation.y += dt * 2.5; it.obj.position.y = 1.15 + Math.sin(S.t * 4 + it.lane) * .12; }
    if (!it.called && it.z > -20) { it.called = true; if (it.kind === "cow") Sound.moo(); if (it.kind === "dog") Sound.bark(); }
    if (it.done || Math.abs(it.z) > 1.2 || Math.abs(it.lane - S.x) > .45) continue;
    if (it.bad) {
      if (S.safe) continue;
      S.lives--; S.safe = 1.3; S.shake = .4; pop("అయ్యో!", true); Sound.crash(); burst(14, V(hero.position.x, .8, -1), ["#fff", "#d9b382", "#ff7a3d"], 6);
    } else {
      it.done = true; it.obj.visible = false; S.got++; const pay = Math.round(s.pay * (1 + S.up.price * .25)); S.money += pay; save(); pop(`+₹${pay}`); Sound.coin(S.got); burst(9, it.obj.position, PARTY, 5);
    }
    hud();
  }
  S.items = S.items.filter(i => { const keep = !i.done && i.z < (Math.abs(i.lane - S.x) < .7 ? 1.6 : 7); if (!keep) scene.remove(i.obj); return keep; });
  if (S.lives <= 0) { Sound.stop(); Sound.sad(); home(S.stage, "ఫికర్ చెయ్యకు మల్లన్న! నీ పైసలు నీ దగ్గరే ఉన్నయ్."); }
  else if (S.got >= s.goal) Biz.arrive();
}
const wrap = (z, d) => ((z + d) % SPAN + SPAN) % SPAN - (SPAN - BACK);
function look(dt) { // everything that moves whether or not a stage is running
  S.t += dt;
  const before = S.x; S.x += (S.lane - S.x) * Math.min(1, dt * 13);
  sky.position.set(cam.position.x, 0, cam.position.z); sky.material.uniforms.time.value = S.t;
  const lean = dt ? (S.x - before) / dt : 0;
  hero.position.x = (S.x - 1) * LANE; hero.rotation.set(0, -lean * .07, -lean * .06 + (S.shake > 0 ? Math.sin(S.t * 45) * .12 : 0));
  hero.visible = !(S.safe && Math.floor(S.safe * 9) % 2); hero.animate(S.dist, !S.on, S.t);
  dashes.forEach(d => d.position.z = (d.userData.z + S.dist) % 152 - 110);
  side.forEach(o => { o.position.z = wrap(o.userData.z, S.dist); if (Biz.site) { const d = o.position.z - Biz.site.position.z; o.visible = Biz.on ? d < -24 : Math.abs(d + 3) > 19; } });
  clouds.forEach((c, i) => c.position.x = ((i * 37 + S.t * .8) % 130) - 65);
  if (S.won && Math.random() < dt * 30) burst(1, V((Math.random() - .5) * 8, 6, -7 + Math.random() * 4), PARTY, 2);
  for (const b of bits) if (b.visible) { const u = b.userData; u.life -= dt * (S.won ? .4 : 1); u.v.y -= 9 * dt * (S.won ? .3 : 1); b.position.addScaledVector(u.v, dt); b.rotation.x += dt * 9; b.rotation.y += dt * 7; if (u.life <= 0) b.visible = false; }
  sun.position.z = Biz.on ? 8 : -8 + 16 * S.cam; // keep the light on the side the camera sees
  if (Biz.site) faceAll(Biz.site);
  if (Biz.on) return Biz.look(dt);
  // Camera glides between the front view (menus) and the chase view (riding).
  S.cam += ((S.on ? 1 : 0) - S.cam) * Math.min(1, dt * 4.5);
  S.shake = Math.max(0, S.shake - dt);
  const k = S.cam * S.cam * (3 - 2 * S.cam), wide = cam.aspect > 1, ease = Math.min(1, dt * 6);
  view.r += (view.toR - view.r) * ease; view.up += (view.toUp - view.up) * ease; view.side += (view.toSide - view.side) * ease;
  const a = (1 - k) * Math.PI * .93, r = view.r + k * (8.2 - view.r), hx = hero.position.x, sh = calm ? 0 : S.shake * Math.sin(S.t * 60) * .3;
  cam.position.set(hx * (1 - k * .45) + Math.sin(a) * r + sh, 2.1 + k * 2.9, Math.cos(a) * r);
  cam.lookAt(hx * (1 - k * .4), 1.32 + k * (wide ? .03 : -.17), -k * 5);
  const g = renderer.domElement; cam.setViewOffset(g.clientWidth, g.clientHeight, view.side * (1 - k), view.up * (1 - k), g.clientWidth, g.clientHeight);
}
// On the start screen, frame Mallanna in the space between the title and the panel.
const view = { r: 7, up: 0, side: 0, toR: 7, toUp: 0, toSide: 0 };
function fit() {
  const h = $("game").clientHeight, w = $("game").clientWidth, box = !$("story").hidden ? $("story") : $("shop").hidden ? $("home") : $("shop"); if (!h || box.hidden) return;
  const beside = w > h && h <= 520; // sideways phones: panel sits next to Mallanna
  const top = w > h && !beside ? 16 : $("logo").offsetTop + $("logo").offsetHeight, free = Math.max(120, h - (beside ? 0 : box.offsetHeight) - 10 - top);
  view.toSide = beside ? box.offsetWidth / 2 : 0;
  view.toUp = h / 2 - (top + free / 2); view.toR = Math.min(16, 2.85 * h / free / (2 * Math.tan(cam.fov * Math.PI / 360)) + .9);
}
function resize() {
  const r = $("game").getBoundingClientRect(); if (!r.width || !r.height) return;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(r.width, r.height, false);
  cam.aspect = r.width / r.height; cam.fov = cam.aspect > 1 ? 52 : 66; cam.updateProjectionMatrix(); fit();
}
const move = d => { if (!S.on || Biz.arriving) return; const l = Math.max(0, Math.min(2, S.lane + d)); if (l !== S.lane) { S.lane = l; Sound.swish(); } };
addEventListener("keydown", e => { if (e.repeat) return; if (e.key === "ArrowLeft" || e.key === "a") move(-1); if (e.key === "ArrowRight" || e.key === "d") move(1); });
let sx = null;
$("game").addEventListener("pointerdown", e => { sx = S.on && !e.target.closest("button") ? e.clientX : null; });
addEventListener("pointerup", e => { if (sx === null) return; const dx = e.clientX - sx, r = $("game").getBoundingClientRect(); sx = null; move(Math.abs(dx) > 25 ? Math.sign(dx) : e.clientX < r.left + r.width / 2 ? -1 : 1); });
const muteLabel = () => { const off = Sound.muted; $("mute").textContent = off ? "🔇" : "🔊"; $("mute").setAttribute("aria-label", off ? "Turn sound on" : "Turn sound off"); $("sound").textContent = off ? "🔇 Sound OFF" : "🔊 Sound ON"; };
$("mute").onclick = $("sound").onclick = e => { Sound.toggle(); muteLabel(); e.currentTarget.blur(); }; muteLabel();
document.addEventListener("visibilitychange", () => Sound.pause(document.hidden));
addEventListener("resize", resize);
let last = 0;
function frame(t) { const dt = Math.min(.04, (t - last) / 1000); last = t; if (S.on) update(dt); look(dt); renderer.render(scene, cam); requestAnimationFrame(frame); }
function start(d) {
  if (d?.v !== 2) { try { d = JSON.parse(localStorage.getItem("mts-save")); } catch { d = null; } }
  if (d?.v === 2) { S.money = +d.money || 0; S.open = Math.min(STAGES.length - 1, +d.open || 0); for (const k in S.up) S.up[k] = Math.min(UPGRADES[k].costs.length, +d.up?.[k] || 0); }
  home(Math.min(S.open, +d?.stage || 0)); resize(); view.r = view.toR; view.up = view.toUp; view.side = view.toSide; requestAnimationFrame(frame);
}
document.fonts?.ready.then(fit);
const hot = window.claude?.hot;
hot?.snapshot?.(saved);
hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
