// Cartoon 3D models, built from simple shapes. Everything faces -z (the direction of travel).
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const UP = V(0, 1, 0);
const steps = new Uint8Array(64); // dark side -> soft edge -> light side
for (let i = 0; i < 64; i++) { const t = i / 63, e = Math.max(0, Math.min(1, (t - .38) / .34)); steps[i] = 118 + 100 * e * e * (3 - 2 * e) + 37 * t * t; }
const ramp = new THREE.DataTexture(steps, 64, 1, THREE.LuminanceFormat);
ramp.minFilter = ramp.magFilter = THREE.LinearFilter; ramp.needsUpdate = true;
const TOON = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp });
TOON.onBeforeCompile = sh => { // golden rim light and a small highlight, for a painted look
  sh.fragmentShader = sh.fragmentShader.replace("#include <dithering_fragment>", `#include <dithering_fragment>
    vec3 eye = normalize(vViewPosition), nn = normalize(normal);
    float rim = pow(1. - max(dot(nn, eye), 0.), 3.) * smoothstep(-.2, .7, nn.y);
    float shine = pow(max(dot(nn, normalize(eye + vec3(-.45, .75, .5))), 0.), 38.);
    float lum = dot(diffuseColor.rgb, vec3(.3, .59, .11));
    gl_FragColor.rgb += vec3(1., .76, .36) * rim * .34 + vec3(1., .95, .82) * shine * (.1 + lum * .26);`);
};
const INK = new THREE.MeshBasicMaterial({ color: 0x4a2a1c, side: THREE.BackSide });
const LINE = .017; // cartoon outline thickness

// Collects shapes, then merges them into one coloured mesh plus one outline mesh.
class Model {
  constructor(line = LINE) { this.parts = []; this.hulls = []; this.o = line; }
  add(make, color, p, r = [0, 0, 0], s = [1, 1, 1]) {
    const m = new THREE.Matrix4().compose(V(...p), r.isQuaternion ? r : new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), V(...s));
    this.parts.push([make(0), m, new THREE.Color(color)]);
    if (this.o) this.hulls.push([make(this.o), m, new THREE.Color(0)]);
    return this;
  }
  box(w, h, d, c, p, r) { return this.add(o => new THREE.BoxGeometry(w + 2 * o, h + 2 * o, d + 2 * o), c, p, r); }
  ball(rad, c, p, s, r) { return this.add(o => new THREE.SphereGeometry(rad + o, ...(rad > .16 ? [28, 20] : [16, 12])), c, p, r, s); }
  cyl(a, b, h, c, p, r) { return this.add(o => new THREE.CylinderGeometry(a + o, b + o, h + 2 * o, a > .12 || b > .12 ? 28 : 14), c, p, r); }
  ring(R, t, c, p, r) { return this.add(o => new THREE.TorusGeometry(R, t + o, 12, 36), c, p, r); }
  rod(a, b, rad, c) {
    const A = V(...a), B = V(...b), d = B.clone().sub(A), len = d.length();
    return this.cyl(rad, rad, len, c, A.add(B).multiplyScalar(.5).toArray(), new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
  }
  static merge(list) {
    const P = [], N = [], C = [];
    for (const [geo, m, col] of list) {
      const g = geo.toNonIndexed(); g.applyMatrix4(m);
      const p = g.attributes.position.array, n = g.attributes.normal.array;
      for (let i = 0; i < p.length; i++) { P.push(p[i]); N.push(n[i]); }
      for (let i = 0; i < p.length; i += 3) C.push(col.r, col.g, col.b);
    }
    const out = new THREE.BufferGeometry();
    [["position", P], ["normal", N], ["color", C]].forEach(([k, a]) => out.setAttribute(k, new THREE.Float32BufferAttribute(a, 3)));
    return out;
  }
  build() {
    const g = new THREE.Group(), body = new THREE.Mesh(Model.merge(this.parts), TOON);
    body.castShadow = true; g.add(body);
    if (this.o) g.add(new THREE.Mesh(Model.merge(this.hulls), INK));
    return g;
  }
}
const H = Math.PI / 2;

// ---------- Rider ----------
const SKIN = "#a9683c", SHIRT = "#fffaf0", PANTS = "#3f62a8", TURBAN = "#f0592b";
function limb(r1, color) { // unit-length bone, stretched between two points each frame
  return new Model().cyl(r1, r1, 1, color, [0, 0, 0]).build();
}
function setBone(b, p, q) {
  const d = q.clone().sub(p), len = d.length();
  b.position.copy(p).addScaledVector(d, .5); b.scale.set(1, len, 1);
  b.quaternion.setFromUnitVectors(UP, d.divideScalar(len));
}
function joint(a, b, L, bend) { // where the knee or elbow goes
  const d = b.clone().sub(a), len = Math.min(d.length(), L * 1.99), n = d.normalize();
  const side = bend.clone().addScaledVector(n, -bend.dot(n)).normalize();
  return a.clone().addScaledVector(n, len / 2).addScaledVector(side, Math.sqrt(L * L - len * len / 4));
}
function makeRider(hip) {
  const g = new THREE.Group(), [, y, z] = hip;
  g.add(new Model()
    .ball(.25, PANTS, [0, y + .02, z], [1, .75, .95])
    .cyl(.22, .26, .5, SHIRT, [0, y + .3, z - .08], [-.28, 0, 0])
    .ball(.25, SHIRT, [0, y + .53, z - .15], [1.15, .75, .9])
    .ring(.17, .055, "#d8262c", [0, y + .7, z - .19], [H - .3, 0, 0])
    .box(.13, .42, .05, "#d8262c", [.12, y + .5, z + .1], [-.2, 0, .1])
    .build());
  const head = new THREE.Group(); head.position.set(0, y + 1.0, z - .24);
  head.add(new Model()
    .ball(.31, SKIN, [0, 0, 0], [1, 1.02, .96])
    .ball(.075, SKIN, [-.31, -.02, .02]).ball(.075, SKIN, [.31, -.02, .02])
    .ball(.07, "#bd7848", [0, -.03, -.31])
    .ball(.3, "#1d1412", [0, .02, .09], [1.02, .95, .92])
    .ring(.255, .08, TURBAN, [0, .215, .02], [H - .12, 0, 0])
    .ring(.2, .085, "#ff7a3d", [0, .3, .03], [H + .1, 0, 0])
    .ball(.2, TURBAN, [0, .33, .03], [1, .75, 1])
    .box(.1, .3, .04, TURBAN, [.1, .02, .37], [.15, 0, -.15])
    .build());
  head.add(new Model(0)
    .ball(.075, "#ffffff", [-.115, .045, -.262], [1, 1.2, .55]).ball(.075, "#ffffff", [.115, .045, -.262], [1, 1.2, .55])
    .ball(.036, "#1d1412", [-.105, .04, -.302]).ball(.036, "#1d1412", [.105, .04, -.302])
    .ball(.075, "#1d1412", [-.075, -.115, -.285], [1.35, .5, .5], [0, 0, .25]).ball(.075, "#1d1412", [.075, -.115, -.285], [1.35, .5, .5], [0, 0, -.25])
    .ball(.07, "#ffffff", [0, -.175, -.25], [1.1, .45, .4])
    .build());
  g.add(head);
  const parts = [-1, 1].map(s => {
    const o = { s, thigh: limb(.11, PANTS), shin: limb(.085, PANTS), arm: limb(.085, SHIRT), fore: limb(.065, SKIN),
      hand: new Model().ball(.085, SKIN, [0, 0, 0]).build(),
      foot: new Model().box(.13, .09, .27, "#6b3d22", [0, -.01, -.05]).build() };
    for (const k in o) if (k !== "s") g.add(o[k]);
    return o;
  });
  // feet and hands: arrays of two positions (left, right)
  g.pose = (feet, hands) => parts.forEach((o, i) => {
    const hp = V(o.s * .13, y, z - .03), f = V(...feet[i]), sh = V(o.s * .27, y + .56, z - .16), h = V(...hands[i]);
    const knee = joint(hp, f, .48, V(o.s * .12, .3, -1)), elbow = joint(sh, h, .36, V(o.s * .8, -.6, .3));
    setBone(o.thigh, hp, knee); setBone(o.shin, knee, f); setBone(o.arm, sh, elbow); setBone(o.fore, elbow, h);
    o.foot.position.copy(f); o.hand.position.copy(h);
  });
  g.head = head;
  return g;
}
function wheel(R, t, spokes, hub) {
  const m = new Model().ring(R, t, "#26262b", [0, 0, 0], [0, H, 0]).cyl(hub, hub, .12, "#c9ced6", [0, 0, 0], [0, 0, H]);
  const s = new Model(0);
  for (let i = 0; i < spokes; i++) s.box(.025, R * 2, .025, "#e3e7ee", [0, 0, 0], [i * Math.PI / spokes, 0, 0]);
  const g = m.build(); if (spokes) g.add(s.build());
  return g;
}
function flowerHeap(m, x, y, z, w) {
  const cols = ["#ff9d1f", "#ffcf2e", "#f2487a", "#ff9d1f"];
  for (let i = 0; i < 9; i++) m.ball(.12, cols[i % 4], [x + (i % 3 - 1) * w, y + (i % 2) * .06, z + (Math.floor(i / 3) - 1) * w]);
}
// kind: "milk" cycle, "flowers" cycle, "borewell" scooter, "college" jeep, "hospital" van-jeep, "minister" car
function makeVehicle(kind) {
  const g = new THREE.Group(), wheels = [];
  const put = (w, x, y, z) => { w.position.set(x, y, z); g.add(w); wheels.push(w); };
  let rider, feet, hands;
  if (kind === "milk" || kind === "flowers") {
    const red = kind === "milk" ? "#1f9e8f" : "#d63a6a", crank = [0, .44, .06], seat = [0, 1.02, .28], neck = [0, 1.05, -.45], rear = [0, .46, .68], front = [0, .46, -.7];
    put(wheel(.41, .05, 6, .05), ...rear); put(wheel(.41, .05, 6, .05), ...front);
    const m = new Model().rod(crank, seat, .035, red).rod(crank, neck, .035, red).rod(seat, neck, .035, red).rod(crank, rear, .03, red).rod(seat, rear, .03, red)
      .rod(front, [0, 1.25, -.4], .035, red).rod([-.34, 1.28, -.34], [.34, 1.28, -.34], .03, "#c9ced6")
      .ball(.17, "#4a2c1d", [0, 1.08, .3], [.85, .4, 1.1]).box(.36, .04, .5, "#8a8f99", [0, .96, .78])
      .ball(.06, "#ffd23e", [.2, 1.34, -.36]).cyl(.09, .07, .1, "#fff3b0", [0, 1.12, -.55], [H, 0, 0]);
    if (kind === "milk") for (const s of [-1, 1])
      m.cyl(.2, .21, .46, "#cfd6df", [s * .4, .72, .76]).cyl(.12, .2, .12, "#e6ebf1", [s * .4, 1.0, .76]).cyl(.13, .13, .07, "#9aa4b1", [s * .4, 1.09, .76]).ring(.205, .02, "#3b7dd8", [s * .4, .78, .76], [H, 0, 0]);
    else { m.cyl(.42, .3, .32, "#b57a3a", [0, 1.13, .84]); flowerHeap(m, 0, 1.34, .84, .19); }
    g.add(m.build());
    const pedals = new Model().rod([-.12, 0, 0], [.12, 0, 0], .05, "#8a8f99").rod([-.13, 0, 0], [-.13, .17, 0], .025, "#8a8f99").rod([.13, 0, 0], [.13, -.17, 0], .025, "#8a8f99")
      .box(.14, .04, .1, "#26262b", [-.2, .17, 0]).box(.14, .04, .1, "#26262b", [.2, -.17, 0]).build();
    pedals.position.set(...crank); g.add(pedals); g.pedals = pedals;
    rider = makeRider([0, 1.17, .28]);
    feet = a => [-1, 1].map(s => [s * .2, .44 + .07 - s * Math.cos(a) * .17, .06 - s * Math.sin(a) * .17]);
    hands = [[-.3, 1.32, -.34], [.3, 1.32, -.34]];
  } else if (kind === "borewell") {
    put(wheel(.25, .1, 0, .15), 0, .35, .65); put(wheel(.25, .1, 0, .15), 0, .35, -.75);
    const c = "#2f8fdc", m = new Model().ball(.4, c, [0, .7, .55], [.8, .85, 1.25]).box(.5, .1, .6, c, [0, .42, -.15]).box(.56, .75, .1, c, [0, .78, -.5], [.18, 0, 0])
      .ball(.17, "#eaf4ff", [0, 1.2, -.62]).ball(.1, "#fff3b0", [0, 1.2, -.75]).rod([-.36, 1.28, -.5], [.36, 1.28, -.5], .035, "#26262b")
      .ball(.3, "#3a2620", [0, 1.03, .45], [.8, .35, 1.4]).ball(.18, c, [0, .5, -.75], [.8, .7, 1.5]).box(.34, .1, .04, "#ff4438", [0, .8, 1.05])
      .box(.5, .3, .4, "#8a8f99", [0, 1.2, .95]);
    for (const [x, y] of [[-.4, .75], [-.4, .95], [.4, .75], [.4, .95]]) m.rod([x, y, -.1], [x, y, 1.45], .08, "#4db3ff");
    g.add(m.build()); rider = makeRider([0, 1.2, .28]);
    feet = () => [[-.17, .53, -.2], [.17, .53, -.2]]; hands = [[-.3, 1.32, -.48], [.3, 1.32, -.48]];
  } else {
    for (const x of [-.72, .72]) for (const z of [-.95, .85]) put(wheel(.27, .13, 0, .16), x, .4, z);
    const c = { college: "#5fae3e", hospital: "#e9f7f4", minister: "#fdfdf8" }[kind], m = new Model().box(1.3, .4, 2.7, c, [0, .68, -.05]).box(1.2, .32, .85, c, [0, .98, -.95]).box(.1, .45, 1.1, c, [-.62, 1.02, .6]).box(.1, .45, 1.1, c, [.62, 1.02, .6])
      .box(1.3, .4, .1, c, [0, 1.0, 1.25]).rod([-.6, 1.1, -.52], [-.6, 1.75, -.4], .035, "#26262b").rod([.6, 1.1, -.52], [.6, 1.75, -.4], .035, "#26262b").rod([-.6, 1.75, -.4], [.6, 1.75, -.4], .035, "#26262b")
      .ball(.13, "#fff3b0", [-.4, 1.0, -1.38]).ball(.13, "#fff3b0", [.4, 1.0, -1.38]).box(1.45, .14, .14, "#c9ced6", [0, .55, -1.45]).box(1.45, .14, .14, "#c9ced6", [0, .55, 1.35])
      .cyl(.3, .3, .16, "#26262b", [0, .95, 1.42], [H, 0, 0]).box(.7, .5, .12, "#4a2c1d", [0, 1.2, .55]).ring(.17, .03, "#26262b", [0, 1.42, -.28], [.4, 0, 0])
      .box(.18, .1, .04, "#ff4438", [-.5, 1.0, 1.32]).box(.18, .1, .04, "#ff4438", [.5, 1.0, 1.32]);
    if (kind === "college") m.box(.5, .12, .4, "#e14b4b", [0, 1.02, .98]).box(.46, .12, .38, "#2f7fe0", [0, 1.14, .98]).box(.48, .12, .36, "#ffc531", [.02, 1.26, .98]);
    if (kind === "hospital") { m.box(1.34, .12, 2.74, "#1fa88a", [0, .72, -.05]).box(.6, .5, .4, "#ffffff", [0, 1.25, .98]); for (const z of [1.2]) m.box(.34, .1, .06, "#1fa88a", [0, 1.28, z]).box(.1, .34, .06, "#1fa88a", [0, 1.28, z]); }
    if (kind === "minister") {
      m.box(1.34, .08, 2.74, "#d9a520", [0, .72, -.05]).cyl(.09, .11, .15, "#ff4438", [.42, 1.86, -.4]);
      for (let i = 0; i < 13; i++) { const x = (i - 6) / 6; m.ball(.1, i % 2 ? "#ff9d1f" : "#ffcf2e", [x * .55, .92 - (1 - x * x) * .22, -1.42]); }
    }
    g.add(m.build()); rider = makeRider([0, 1.1, .32]);
    feet = () => [[-.16, .92, -.35], [.16, .92, -.35]]; hands = [[-.16, 1.46, -.24], [.16, 1.46, -.24]];
  }
  g.add(rider); g.rider = rider;
  g.animate = (dist, wave, t) => {
    wheels.forEach(w => w.rotation.x = -dist / .46);
    const a = -dist * .75; if (g.pedals) g.pedals.rotation.x = a;
    const h = hands.map(p => p.slice());
    if (wave) h[1] = [.55 + Math.sin(t * 9) * .12, hands[1][1] + 1.0, .05];
    rider.pose(feet(a), h);
    rider.head.rotation.z = Math.sin(dist * .75) * .05 + (wave ? Math.sin(t * 2.2) * .09 : 0);
    rider.position.y = g.pedals ? Math.abs(Math.sin(a)) * .025 : Math.sin(t * 22) * .008;
  };
  return g;
}

// ---------- Things on the road ----------
const T = {}; // templates, cloned when placed
{
  const m = new Model(.022).ball(.55, "#fffaf0", [0, 1.0, 0], [.85, .85, 1.35]).ball(.3, "#fffaf0", [0, 1.4, .85], [.9, .95, 1.15]).ball(.2, "#f2a7a0", [0, 1.28, 1.13], [1.1, .8, .8])
    .ball(.3, "#5a3a28", [.3, 1.2, -.2], [.7, .8, 1]).ball(.25, "#5a3a28", [-.32, 1.1, .3], [.6, .8, 1]).ball(.12, "#f2a7a0", [0, .58, -.35]);
  for (const x of [-.28, .28]) { for (const z of [-.45, .45]) m.cyl(.1, .1, .65, "#fffaf0", [x, .35, z]).cyl(.11, .11, .14, "#4a2c1d", [x, .08, z]);
    m.cyl(.02, .07, .3, "#e8cf9a", [x * .65, 1.78, .8], [0, 0, -x]).ball(.13, "#5a3a28", [x * 1.3, 1.48, .75], [1.3, .55, .6]).ball(.05, "#1d1412", [x * .5, 1.48, 1.13]); }
  T.cow = m.rod([0, 1.2, -.7], [.12, .6, -.85], .035, "#fffaf0").ball(.08, "#5a3a28", [.12, .56, -.85]).build();
}
T.rock = new Model(.022).add(o => new THREE.IcosahedronGeometry(.65 + o, 0), "#8d8f98", [0, .4, 0], [.4, .3, 0], [1.1, .85, 1]).add(o => new THREE.IcosahedronGeometry(.35 + o, 0), "#a5a7b0", [.6, .22, .3]).build();
{
  const c = "#d99548", m = new Model(.02).ball(.32, c, [0, .62, 0], [.85, .85, 1.5]).ball(.25, c, [0, 1.0, .5]).ball(.13, "#f6d9a8", [0, .93, .72], [1, .8, 1.1]).ball(.05, "#1d1412", [0, .98, .86]).rod([0, .75, -.42], [0, 1.15, -.65], .05, c).ring(.2, .035, "#d8262c", [0, .8, .4], [H - .6, 0, 0]);
  for (const x of [-.17, .17]) { for (const z of [-.3, .3]) m.cyl(.06, .06, .45, c, [x, .24, z]); m.ball(.1, "#8c5a26", [x * 1.1, 1.2, .45], [.7, 1.3, .5]).ball(.04, "#1d1412", [x * .55, 1.07, .72]); }
  T.dog = m.build();
}
{
  const m = new Model(.02);
  for (const y of [.55, 1.0]) for (let i = 0; i < 6; i++) m.box(.29, .28, .1, i % 2 ? "#ffffff" : "#e8352b", [-.725 + i * .29, y, 0]);
  for (const x of [-.65, .65]) m.box(.12, 1.25, .12, "#ffb52e", [x, .62, -.1]).box(.14, .08, .7, "#6b6f78", [x, .05, 0]).ball(.1, "#ff9a1f", [x, 1.32, -.1]);
  T.barrier = m.build();
}
{
  const y = "#ffc62b", k = "#23252b", m = new Model(.022).box(1.35, .6, 2.0, y, [0, .75, 0]).box(1.35, .14, 1.9, k, [0, 1.95, -.05]).ball(.62, y, [0, .72, .95], [1, .75, .7]).box(1.1, .55, .05, "#bfe6f5", [0, 1.5, .85], [-.2, 0, 0])
    .box(1.3, .9, .08, k, [0, 1.45, -.95]).ball(.12, "#fffbd6", [0, .85, 1.42]).box(.3, .7, .3, "#7a5a3c", [0, 1.2, .2]).ball(.17, SKIN, [0, 1.65, .25]);
  for (const x of [-.62, .62]) m.rod([x, 1.0, .9], [x, 1.9, .7], .03, k).cyl(.27, .27, .16, "#26262b", [x, .3, -.6], [0, 0, H]);
  T.auto = m.cyl(.27, .27, .16, "#26262b", [0, .3, 1.1], [0, 0, H]).build();
}
function bigVehicle(c, trim, truck) {
  const m = new Model(.026);
  if (truck) m.box(1.6, 1.25, 1.1, c, [0, 1.2, 1.3]).box(1.65, 1.5, 2.7, trim, [0, 1.35, -.75]).box(1.7, .18, 2.75, "#e8352b", [0, 2.1, -.75]).box(1.7, .15, 1.2, "#ffd23e", [0, 1.95, 1.3]);
  else m.box(1.65, 1.95, 4.0, c, [0, 1.45, 0]).box(1.69, .2, 4.05, trim, [0, 1.15, 0]).box(1.5, .1, 3.8, trim, [0, 2.48, 0]);
  const z = truck ? 1.87 : 2.02;
  m.box(1.35, truck ? .5 : .75, .05, "#bfe6f5", [0, truck ? 1.5 : 1.85, z]).box(.9, .2, .05, "#ffd23e", [0, truck ? 1.05 : 2.33, z]).box(1.6, .2, .15, "#c9ced6", [0, .55, z]);
  for (const x of [-.6, .6]) { m.ball(.14, "#fffbd6", [x, .85, z]); for (const w of [-1.3, 1.25]) m.cyl(.38, .38, .22, "#26262b", [x * 1.22, .4, w], [0, 0, H]).cyl(.16, .16, .26, "#c9ced6", [x * 1.22, .4, w], [0, 0, H]);
    if (!truck) for (let i = -1; i < 3; i++) m.box(.05, .55, .7, "#bfe6f5", [x * 1.38, 1.85, i * .9 - .45]); }
  return m.build();
}
T.bus = bigVehicle("#2fa36b", "#fff1c9"); T.truck = bigVehicle("#ff8a2a", "#3b7dd8", true);

// ---------- Collectables ----------
T.milk = new Model(.022).cyl(.24, .26, .5, "#ffffff", [0, 0, 0]).cyl(.13, .24, .2, "#ffffff", [0, .34, 0]).cyl(.15, .15, .12, "#2f7fe0", [0, .48, 0]).ring(.255, .03, "#2f7fe0", [0, -.02, 0], [H, 0, 0]).build();
function flower(c, mid) { const m = new Model(.02); for (let i = 0; i < 7; i++) m.ball(.19, c, [Math.cos(i * .8976) * .3, Math.sin(i * .8976) * .3, 0], [1, 1, .5]); return m.ball(.2, mid, [0, 0, .02], [1, 1, .8]).build(); }
T.marigold = flower("#ff9d1f", "#d9480f"); T.rose = flower("#ff5c93", "#ffd23e");
T.book = new Model(.02).box(.62, .8, .06, "#e14b4b", [0, 0, .1]).box(.56, .74, .16, "#fffaf0", [.02, 0, 0]).box(.62, .8, .06, "#e14b4b", [0, 0, -.1]).box(.36, .12, .02, "#ffd23e", [0, .15, .14]).build();
T.pencil = new Model(.02).cyl(.12, .12, .75, "#ffc531", [0, 0, 0], [0, 0, -.5]).cyl(0, .12, .22, "#f3d3a2", [.23, .42, 0], [0, 0, -.5]).cyl(.125, .125, .14, "#ff6f91", [-.2, -.37, 0], [0, 0, -.5]).build();
T.cap = new Model(.02).box(.85, .06, .85, "#23305e", [0, .15, 0], [0, .78, 0]).cyl(.28, .3, .26, "#23305e", [0, 0, 0]).rod([0, .2, 0], [.42, .2, .1], .02, "#ffd23e").rod([.42, .2, .1], [.42, -.12, .1], .03, "#ffd23e").build();
T.medal = new Model(.02).cyl(.3, .3, .1, "#ffc531", [0, -.12, 0], [H, 0, 0]).cyl(.2, .2, .13, "#ffe07a", [0, -.12, 0], [H, 0, 0]).box(.14, .45, .05, "#e8352b", [-.12, .32, 0], [0, 0, .35]).box(.14, .45, .05, "#2f7fe0", [.12, .32, 0], [0, 0, -.35]).build();

T.drop = new Model(.02).ball(.3, "#35a7ff", [0, -.1, 0]).add(o => new THREE.ConeGeometry(.265 + o, .5 + 2 * o, 16), "#35a7ff", [0, .3, 0]).ball(.07, "#ffffff", [-.12, 0, .25]).build();
T.gear = (() => { const m = new Model(.02).cyl(.28, .28, .16, "#aeb6c2", [0, 0, 0], [H, 0, 0]).cyl(.11, .11, .2, "#5b5f6b", [0, 0, 0], [H, 0, 0]); for (let i = 0; i < 8; i++) m.box(.14, .16, .14, "#aeb6c2", [Math.cos(i * .7854) * .32, Math.sin(i * .7854) * .32, 0], [0, 0, i * .7854]); return m.build(); })();
T.heart = new Model(.02).ball(.21, "#ff4f6d", [-.15, .12, 0], [1, 1, .7]).ball(.21, "#ff4f6d", [.15, .12, 0], [1, 1, .7]).add(o => new THREE.ConeGeometry(.33 + o, .5 + 2 * o, 16), "#ff4f6d", [0, -.17, 0], [Math.PI, 0, 0], [1, 1, .45]).build();
T.kit = new Model(.02).box(.75, .55, .3, "#ffffff", [0, 0, 0]).box(.34, .11, .34, "#1fa88a", [0, 0, 0]).box(.11, .34, .34, "#1fa88a", [0, 0, 0]).ring(.13, .03, "#5b5f6b", [0, .3, 0]).build();
T.trophy = new Model(.02).cyl(.32, .16, .42, "#ffc531", [0, .2, 0]).cyl(.05, .05, .25, "#ffc531", [0, -.1, 0]).box(.36, .16, .36, "#6b3d22", [0, -.28, 0]).ring(.13, .035, "#ffc531", [-.32, .22, 0]).ring(.13, .035, "#ffc531", [.32, .22, 0]).build();

// ---------- Roadside ----------
{
  const m = new Model(.03).rod([0, 0, 0], [.25, 2.2, 0], .2, "#a9774a").rod([.25, 2.1, 0], [.7, 4.3, 0], .16, "#b88553");
  for (let i = 0; i < 7; i++) { const a = i * .8976; m.ball(1, i % 2 ? "#3fa34d" : "#58bb55", [.7 + Math.cos(a) * .85, 4.25, Math.sin(a) * .85], [1, .1, .27], [0, -a, -.4]); }
  T.palm = m.ball(.17, "#7a4a24", [.55, 4.0, .15]).ball(.17, "#7a4a24", [.85, 4.0, .1]).build();
}
T.tree = new Model(.03).cyl(.18, .25, 1.4, "#8a5a34", [0, .7, 0]).ball(1, "#4fae50", [0, 2.2, 0]).ball(.7, "#6cc45f", [.6, 1.9, .3]).ball(.7, "#3f9a48", [-.6, 1.95, -.1]).build();
T.hut = new Model(.03).cyl(1.3, 1.3, 1.5, "#e2a868", [0, .75, 0]).add(o => new THREE.ConeGeometry(1.95 + o, 1.6 + 2 * o, 16), "#c98d34", [0, 2.25, 0]).box(.65, 1.05, .1, "#6b3d22", [0, .52, 1.28]).build();
{ const m = new Model(.02); for (let i = 0; i < 15; i++) m.add(o => new THREE.CylinderGeometry(.04 + o, .04 + o, .4, 5), "#3f9a48", [(i % 5 - 2) * .6, .2, (Math.floor(i / 5) - 1) * .7]).add(o => new THREE.SphereGeometry(.22 + o, 8, 5), i % 2 ? "#ff9d1f" : "#ffcf2e", [(i % 5 - 2) * .6, .48, (Math.floor(i / 5) - 1) * .7], [0, 0, 0], [1, .8, 1]); T.field = m.build(); }
function house(wall, roof, floors, sign) {
  const h = floors * 1.7, m = new Model(.03).box(3, h, 2.6, wall, [0, h / 2, 0]).box(3.3, .2, 2.9, roof, [0, h + .1, 0]).box(.75, 1.2, .1, "#6b3d22", [-.7, .6, 1.3]);
  for (let f = 0; f < floors; f++) for (const x of f ? [-.75, .75] : [.75]) m.box(.75, .7, .1, "#bfe6f5", [x, 1 + f * 1.7, 1.3]).box(.9, .1, .2, roof, [x, .6 + f * 1.7, 1.33]);
  if (sign) { m.box(2.8, .12, .8, sign, [0, 1.5, 1.65], [.3, 0, 0]); for (let i = 0; i < 4; i++) m.ball(.16, ["#ff9d1f", "#e8352b", "#7ac943", "#ffcf2e"][i], [.3 + i * .3, .35, 1.6]); }
  return m.build();
}
{ // Bathukamma: the Telangana festival flower stack
  const cols = ["#ff9d1f", "#f2487a", "#ffcf2e", "#ffffff", "#c13fb0"], m = new Model(.024).cyl(1.05, .95, .15, "#c98d34", [0, .1, 0]);
  for (let t = 0; t < 5; t++) { const R = .85 - t * .17, n = 14 - t * 2; m.cyl(R * .9, R, .34, "#3f9a48", [0, .33 + t * .33, 0]);
    for (let i = 0; i < n; i++) m.add(o => new THREE.SphereGeometry(.17 + o, 7, 5), cols[t], [Math.cos(i / n * 6.283) * R, .36 + t * .33, Math.sin(i / n * 6.283) * R]); }
  T.bathukamma = m.ball(.2, "#ffc531", [0, 2.05, 0]).build();
}
{ // Charminar-style landmark
  const c = "#f3e0b5", d = "#d9bd82", m = new Model(.034).box(4.4, 4.6, 4.4, c, [0, 2.3, 0]).box(4.8, .25, 4.8, d, [0, 4.7, 0]).box(4, 1.1, 4, c, [0, 5.35, 0]).box(4.5, .2, 4.5, d, [0, 5.95, 0]);
  for (const x of [-2.2, 2.2]) for (const z of [-2.2, 2.2]) m.cyl(.36, .45, 8.6, c, [x, 4.3, z]).cyl(.6, .5, .22, d, [x, 4.7, z]).cyl(.58, .48, .22, d, [x, 6.4, z]).cyl(.56, .44, .22, d, [x, 8.1, z]).ball(.42, c, [x, 8.85, z], [1, 1.15, 1]).cyl(.02, .06, .6, "#d9a520", [x, 9.5, z]);
  for (const [x, z, a] of [[0, 2.2, 0], [0, -2.2, 0], [2.2, 0, H], [-2.2, 0, H]]) { m.box(2.1, 2.3, .12, "#6b5238", [x, 1.15, z], [0, a, 0]).cyl(1.05, 1.05, .12, "#6b5238", [x, 2.3, z], [H, 0, a]);
    for (const k of [-1.2, -.4, .4, 1.2]) m.box(.42, .6, .1, "#6b5238", a ? [x * .92, 5.35, k] : [k, 5.35, z * .92], [0, a, 0]); }
  T.charminar = m.build();
}
T.houseA = house("#ffd98a", "#e0663a", 1); T.houseB = house("#8fd3d8", "#2f7a8c", 2); T.houseC = house("#f7a6b0", "#a8416a", 2); T.shop = house("#fff1c9", "#c23b3b", 1, "#e8352b"); T.tower = house("#c9b8f0", "#5b4a9c", 4);
{
  const m = new Model(.034).box(13, 4, 3, "#ffe3a8", [0, 2, 0]).box(13.4, .3, 3.4, "#c9553a", [0, 4.15, 0]).box(4, 5.4, 3.6, "#fff4d9", [0, 2.7, .3]).add(o => new THREE.CylinderGeometry(2.7 + o, 2.7 + o, 3.8, 3), "#c9553a", [0, 6.2, .3], [H, 0, 0], [1, 1, .6]).box(1.5, 2.1, .1, "#6b3d22", [0, 1.05, 2.15]);
  for (const x of [-5.5, -4, -2.7, 2.7, 4, 5.5]) for (const y of [1.2, 3]) m.box(.8, .95, .1, "#7cc6e0", [x, y, 1.52]);
  for (const x of [-1.6, -1.05, 1.05, 1.6]) m.cyl(.15, .15, 3.4, "#ffffff", [x, 1.7, 2.5]);
  T.college = m.box(4.2, .35, 1, "#ffffff", [0, 3.5, 2.4]).cyl(.6, .6, .15, "#ffffff", [0, 4.6, 2.15], [H, 0, 0]).build();
}
