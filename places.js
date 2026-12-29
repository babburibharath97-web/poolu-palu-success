// The end point of each step: a market, a drilling site, two building sites, a rally and the secretariat.
function sign(w, h, lines, bg = "#0f8272", fg = "#fff8e6") {
  const c = document.createElement("canvas"); c.width = 1024; c.height = Math.round(1024 * h / w);
  const x = c.getContext("2d"); x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height);
  x.strokeStyle = fg; x.lineWidth = 14; x.strokeRect(16, 16, c.width - 32, c.height - 32);
  x.fillStyle = fg; x.textAlign = "center"; x.textBaseline = "middle";
  lines.forEach((t, i) => {
    let size = c.height / lines.length * (lines.length > 1 ? .5 : .56); const f = () => x.font = `800 ${size}px "Baloo Tammudu 2",sans-serif`; f();
    while (x.measureText(t).width > c.width * .88) { size *= .94; f(); }
    x.fillText(t, c.width / 2, c.height * ((i + .5) / lines.length * .8 + (lines.length > 1 ? .15 : .17)));
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), side: THREE.DoubleSide }));
  m.material.map.anisotropy = 4; return m;
}
function at(o, x, y, z, ry = 0) { o.position.set(x, y, z); o.rotation.y = ry; return o; }

// Townspeople. They face +z.
function folk({ skin = SKIN, top, bottom, saree, hat, old, kid }) {
  const m = new Model(.015), hair = old ? "#e8e4dc" : "#1d1412";
  if (saree) m.cyl(.2, .38, 1.02, top, [0, .51, 0]).cyl(.385, .4, .08, bottom, [0, .1, 0]).cyl(.19, .2, .4, bottom, [0, 1.16, 0]).rod([-.17, .95, .16], [.17, 1.34, .1], .09, top).rod([.17, 1.34, -.05], [.12, .55, -.27], .1, top).ball(.13, hair, [0, 1.58, -.26]).ring(.11, .04, "#ff9d1f", [0, 1.59, -.3]);
  else { for (const x of [-.12, .12]) m.cyl(.1, .1, .7, bottom, [x, .4, 0]).box(.15, .1, .28, "#4a2c1d", [x, .05, .04]); m.cyl(.2, .24, .62, top, [0, 1.03, 0]); }
  for (const x of [-1, 1]) m.rod([x * .23, 1.28, 0], [x * .31, .98, .08], .065, saree ? bottom : top).rod([x * .31, .98, .08], [x * .24, .85, .27], .05, skin);
  m.ball(.25, skin, [0, 1.62, 0]).ball(.245, hair, [0, 1.68, -.045], [1.04, .98, 1]).ball(.05, skin, [0, 1.6, .25]);
  if (hat === "helmet") m.ball(.27, "#ffc531", [0, 1.73, 0], [1, .75, 1]).cyl(.31, .31, .03, "#ffc531", [0, 1.72, .03]);
  if (hat === "turban") m.ring(.21, .075, "#ffffff", [0, 1.78, 0], [H, 0, 0]).ball(.17, "#ffffff", [0, 1.85, 0]);
  const g = m.build(), f = new Model(0);
  for (const x of [-.09, .09]) f.ball(.05, "#fff", [x, 1.66, .205], [1, 1.15, .6]).ball(.026, "#1d1412", [x, 1.66, .236]);
  f.ball(.05, "#8e2f24", [0, 1.505, .215], [1.3, .4, .4]); if (saree) f.ball(.022, "#d8262c", [0, 1.75, .235]);
  if (!saree && !kid) f.ball(.05, hair, [0, 1.555, .235], [1.7, .4, .5]);
  g.add(f.build()); if (kid) g.scale.setScalar(.72); return g;
}
const FOLK = [
  folk({ saree: 1, top: "#d63a6a", bottom: "#ffc531" }), folk({ top: "#3b7dd8", bottom: "#4a4f5c" }), folk({ top: "#fffaf0", bottom: "#fffaf0", hat: "turban", old: 1, skin: "#8f5630" }),
  folk({ saree: 1, top: "#1f9e6f", bottom: "#d8262c", skin: "#bd7848" }), folk({ top: "#ff8a2a", bottom: "#2b3350", kid: 1 }), folk({ saree: 1, top: "#7a4fc0", bottom: "#ff9d1f", skin: "#8f5630" }), folk({ top: "#7ac943", bottom: "#6b4a34", skin: "#bd7848" })
];
const ENGINEER = folk({ top: "#ff8a2a", bottom: "#3f62a8", hat: "helmet", skin: "#bd7848" });
const person = i => makeVillager(FOLK[i % FOLK.length].clone(), i % FOLK.length);
function crowd(g, spots, ry) { return spots.map(([x, z, a], i) => { const p = at(person(i + 1), x, 0, z, a ?? ry); p.userData.bob = i * 1.7; g.add(p); return p; }); }
// Mallanna on foot
function makeHero() { const r = makeRider([0, 1.0, 0]); r.act = (t, wave) => { const w = Math.sin(t * 7) * .12; r.pose([[-.14, .1, 0], [.14, .1, 0]], [wave ? [-.55 + w, 2.0, -.05] : [-.3, .98, -.38], wave > 1 ? [.55 - w, 2.0, -.05] : [.3, .98, -.38]]); r.head.rotation.z = Math.sin(t * 2.2) * .07; }; return r; }

function plaza(g, color, w = 34, d = 46) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshLambertMaterial({ color })); p.rotation.x = -H; p.position.set(0, .03, -d / 2 + 11); p.receiveShadow = true; g.add(p); return p; }
function arch(g, lines, bg) {
  const a = new THREE.Group(), m = new Model(.03);
  for (const x of [-3.9, 3.9]) { m.box(.6, 5, .6, "#f3e0b5", [x, 2.5, 0]).box(.85, .35, .85, "#c9553a", [x, .18, 0]).ball(.38, "#ffc531", [x, 5.3, 0]); }
  m.box(8.6, 1.5, .3, bg, [0, 5, 0]); for (let i = 0; i < 27; i++) m.add(o => new THREE.SphereGeometry(.14 + o, 7, 5), i % 2 ? "#ff9d1f" : "#ffcf2e", [(i - 13) * .27, 4.15 - Math.abs(Math.sin(i / 26 * Math.PI * 3)) * .4, .15]);
  a.add(m.build(), at(sign(8, 1.3, lines, bg), 0, 5, .19)); a.position.z = 12; g.add(a); g.userData.arch = a;
}
function stall(c, goods) {
  const m = new Model(.022).box(2.5, .85, .9, "#a8703c", [0, .43, 0]).box(2.6, .08, 1, "#c98d4c", [0, .88, 0]);
  for (const x of [-1.2, 1.2]) m.cyl(.04, .04, 2.5, "#7a5230", [x, 1.25, -.45]).cyl(.04, .04, 2.2, "#7a5230", [x, 1.1, .45]);
  for (let i = 0; i < 7; i++) m.box(.38, .06, 1.7, i % 2 ? "#fff8e6" : c, [(i - 3) * .38, 2.42, .1], [.22, 0, 0]);
  for (let b = 0; b < 3; b++) { m.box(.7, .16, .7, "#8a5a34", [(b - 1) * .8, 1.0, 0]); for (let i = 0; i < 9; i++) m.add(o => new THREE.SphereGeometry(.12 + o, 7, 5), goods[b], [(b - 1) * .8 + (i % 3 - 1) * .2, 1.12 + (i === 4 ? .1 : 0), (Math.floor(i / 3) - 1) * .2]); }
  return m.build();
}
// One storey of a real-looking building: slab, walls, framed windows, pillars and a railing.
function storey(w, d, { wall, trim, glass = "#9fd8ea", door, band }) {
  const h = 1.8, m = new Model(.018).box(w, h, d, wall, [0, h / 2, 0]).box(w + .5, .16, d + .7, trim, [0, h, .1]), n = Math.round(w / 1.25);
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * w / n, mid = Math.abs(x) < .7;
    if (door && mid) continue;
    if (band) m.box(w / n - .1, 1.05, .08, glass, [x, 1.0, d / 2]).box(.05, 1.05, .12, "#ffffff", [x, 1.0, d / 2]);
    else m.box(.82, 1.02, .08, "#ffffff", [x, 1.02, d / 2]).box(.7, .9, .1, glass, [x, 1.02, d / 2 + .02]).box(.05, .9, .14, "#ffffff", [x, 1.02, d / 2 + .02]).box(.7, .05, .14, "#ffffff", [x, 1.1, d / 2 + .02]).box(.95, .08, .25, trim, [x, .46, d / 2 + .08]);
  }
  for (let i = 0; i <= n; i += band ? n : 1) m.box(.14, h, .16, trim, [(i / n - .5) * (w - .14), h / 2, d / 2 + .1]);
  for (const s of [-1, 1]) for (const z of [-.7, .7]) m.box(.08, .9, .7, glass, [s * w / 2, 1.02, z]);
  if (door) {
    m.box(1.7, 1.55, .12, "#ffffff", [0, .78, d / 2 + .02]).box(.7, 1.4, .14, "#5a3a28", [-.37, .7, d / 2 + .05]).box(.7, 1.4, .14, "#5a3a28", [.37, .7, d / 2 + .05]);
    for (let i = 0; i < 3; i++) m.box(3 - i * .35, .12, 1.3 - i * .35, "#e6ddca", [0, .06 + i * .1, d / 2 + .65 - i * .17]);
    for (const x of [-1.2, 1.2]) m.cyl(.13, .15, 1.75, "#ffffff", [x, .88, d / 2 + .9]); m.box(3, .16, 1.2, trim, [0, 1.8, d / 2 + .6]);
  }
  return m.build();
}
function gate(g, wall) { // compound wall, trees and lamps in front of a big building
  const m = new Model(.018);
  for (const s of [-1, 1]) { m.box(5, .8, .22, wall, [s * 6.6, .4, 4.6]).box(5.1, .1, .32, "#ffffff", [s * 6.6, .85, 4.6]).box(.5, 1.5, .5, wall, [s * 4, .75, 4.6]).ball(.24, "#fff3b0", [s * 4, 1.7, 4.6]); }
  g.add(m.build()); for (const [x, z] of [[-7, 1.5], [7, 1.5], [-8.5, -3], [8.5, -3]]) g.add(at(T.tree.clone(), x, 0, z, x));
}

const cache = {}, once = (k, f) => cache[k] ||= f();
const PLACES = [
  function milkMarket(g) { market(g, "#2f7fe0", ["పాల మార్కెట్", "MILK MARKET"], "పాలు"); },
  function flowerMarket(g) { market(g, "#c2185b", ["పూల మార్కెట్", "FLOWER MARKET"], "పూలు"); },
  function borewell(g) {
    const floor = plaza(g, "#c99a5b"); arch(g, ["బోర్ పని జరుగుతుంది", "BOREWELL SITE"], "#a8551f");
    const dry = new Model(0); for (let i = 0; i < 34; i++) dry.box(.05, .02, 1 + i % 3 * .5, "#8f6537", [(i * 37 % 160) / 10 - 8, .05, (i * 53 % 150) / 10 - 9], [0, i * 1.3, 0]); g.add(dry.build());
    const m = new Model(.022).box(2.4, .5, 1.5, "#ffb52e", [0, .55, -.9]).box(1, 1, 1.3, "#ffb52e", [1.6, .9, -.9]).box(.7, .5, .05, "#bfe6f5", [1.6, 1.15, -.23]);
    for (const x of [-.9, .2, 1.5]) m.cyl(.32, .32, .25, "#26262b", [x, .32, -.15], [H, 0, 0]);
    for (const x of [-.4, .4]) m.rod([x, .1, .1], [x * .45, 5.2, .1], .06, "#d8432b"); for (let i = 0; i < 6; i++) { const y = .6 + i * .75, w = .4 - y * .045; m.rod([-w, y, .1], [w, y + .5, .1], .035, "#d8432b"); }
    m.box(.7, .3, .4, "#5b5f6b", [0, 5.25, .1]).cyl(.45, .5, .12, "#8f6537", [0, .06, .1]); g.add(m.build());
    const drill = new Model(.018).cyl(.09, .09, 4.4, "#c9ced6", [0, 2.2, 0]).cyl(.02, .2, .4, "#5b5f6b", [0, 0, 0], [Math.PI, 0, 0]).cyl(.22, .22, .4, "#3b7dd8", [0, 4.2, 0]).build(); at(drill, 0, .7, .1); g.add(drill);
    const fields = [[-6, -5], [-2.6, -7], [2.6, -7], [6, -5], [-6.5, -1], [6.5, -1]].map(([x, z]) => { const f = at(T.field.clone(), x, 0, z); f.scale.setScalar(.01); g.add(f); return f; });
    g.add(at(T.hut.clone(), -5.5, 0, -11, .4), at(T.hut.clone(), 5.5, 0, -11, -.4), at(T.palm.clone(), -8, 0, -8, 1), at(T.palm.clone(), 8, 0, -9, 2));
    g.userData.people = crowd(g, [[-2.3, .8, 1.1], [2.4, 1.1, -1.1], [-2.9, -.6, 1.2], [2.9, -.4, -1.2], [2.0, 2.0, -2.2]]);
    Object.assign(g.userData, { drill, fields, floor });
  },
  function college(g) {
    plaza(g, "#d8cdb4"); arch(g, ["కాలేజ్ స్థలం", "COLLEGE SITE"], "#8a3b2a"); gate(g, "#c9704a");
    const m = new Model(.024); for (const [x, y] of [[-.35, 0], [.35, 0]]) for (const z of [-.35, .35]) m.rod([x - 6, y, z - 3], [x - 6, 13, z - 3], .06, "#ffb52e");
    for (let i = 0; i < 12; i++) m.rod([-6.35, i * 1.08, -2.65], [-5.65, i * 1.08 + 1.08, -2.65], .04, "#ffb52e"); m.box(11, .4, .4, "#ffb52e", [-2.2, 13, -3]).box(1.2, .9, .9, "#5b5f6b", [-7.7, 12.7, -3]);
    const crane = m.build(); g.add(crane); const rope = new Model(0).cyl(.03, .03, 1, "#26262b", [0, .5, 0]).build(); g.add(rope);
    const pile = new Model(.018); for (let i = 0; i < 18; i++) pile.box(.5, .2, .26, i % 2 ? "#c9553a" : "#b5472f", [3.6 + (i % 3) * .54, .1 + Math.floor(i / 9) * .22, 3 + Math.floor(i % 9 / 3) * .3]); g.add(pile.build());
    const c = { wall: "#e8b98a", trim: "#9c4a30" };
    g.userData.floors = [0, 1, 2, 3].map(i => once("c" + (i ? 1 : 0), () => storey(7, 3.4, { ...c, door: !i })).clone());
    const top = once("ctop", () => new Model(.024).box(7.3, .45, 3.7, "#9c4a30", [0, .22, 0]).box(3.2, 1.3, .5, "#fff4d9", [0, 1.05, 1.6]).add(o => new THREE.CylinderGeometry(1.9 + o, 1.9 + o, .5, 3), "#9c4a30", [0, 2.1, 1.6], [-H, 0, 0], [1, 1, .5]).cyl(.03, .03, 2, "#c9ced6", [0, 3.6, 1.6]).box(.7, .42, .03, "#ffc531", [.36, 4.35, 1.6]).cyl(.5, .5, .9, "#2b2f3a", [2.4, .9, -.6]).build()).clone();
    top.add(at(sign(3, 1.1, ["మల్లన్న కాలేజ్", "MALLANNA COLLEGE"], "#23305e"), 0, 1.05, 1.89)); g.userData.floors.push(top);
    Object.assign(g.userData, { crane, rope }); g.userData.people = crowd(g, [[-3.2, 5.6], [3.2, 5.8], [4.4, 5.2]], 0);
  },
  function hospital(g) {
    plaza(g, "#cfd8d6"); arch(g, ["దవాఖాన స్థలం", "HOSPITAL SITE"], "#12806b"); gate(g, "#bfe3da");
    const c = { wall: "#f7fbfa", trim: "#1fa88a", glass: "#7cc6e0", band: true };
    const parts = [0, 1, 2, 3].map(i => once("h" + (i ? 1 : 0), () => storey(7.4, 3.6, { ...c, door: !i })).clone());
    const top = once("htop", () => { const m = new Model(.024).box(7.7, .35, 3.9, "#1fa88a", [0, .18, 0]).box(4.6, 1.5, .4, "#ffffff", [0, 1.1, 1.6]).cyl(1.2, 1.2, .12, "#e9f7f4", [2.4, .42, -.5]).box(.9, .05, .18, "#1fa88a", [2.4, .5, -.5]).box(.18, .05, .9, "#1fa88a", [2.1, .5, -.5]).box(.18, .05, .9, "#1fa88a", [2.7, .5, -.5]); return m.build(); }).clone();
    top.add(at(sign(4.4, 1.3, ["మల్లన్న దవాఖాన", "FREE HOSPITAL"], "#12806b"), 0, 1.1, 1.82)); parts.push(top);
    parts.forEach((p, i) => { p.position.set(0, i * 1.96, -1.6); p.visible = false; g.add(p); });
    g.userData.parts = parts; const e = at(makeVillager(ENGINEER.clone(), 7), 1.5, 0, 6.2, -.7); g.add(e); g.userData.asker = e;
    const pile = new Model(.018); for (let i = 0; i < 6; i++) pile.ball(.3, "#d9d2c4", [-3.4 + (i % 3) * .5, .2 + Math.floor(i / 3) * .3, 4], [1, .6, .7]); for (let i = 0; i < 5; i++) pile.rod([2.8, .1 + i * .1, 3.7], [5, .1 + i * .1, 3.9], .05, "#8a8f99"); g.add(pile.build());
  },
  function rally(g) {
    plaza(g, "#d9b98a"); arch(g, ["ఎన్నికల సభ", "ELECTION RALLY"], "#0f8272");
    const m = new Model(.024).box(7, .8, 3, "#a8703c", [0, .4, -1.2]).box(7.1, .25, 3.1, "#ffc531", [0, .75, -1.2]).box(.9, 1.1, .5, "#6b3d22", [0, 1.4, -.1]).cyl(.02, .02, .4, "#26262b", [.15, 2.1, -.1]).ball(.07, "#26262b", [.15, 2.3, -.05]);
    for (const x of [-3.4, 3.4]) m.cyl(.09, .09, 5, "#7a5230", [x, 2.5, -2.5]).box(.8, 1.3, .7, "#26262b", [x * 1.28, .65, 0]).cyl(.25, .25, .06, "#5b5f6b", [x * 1.28, .85, .37], [H, 0, 0]);
    g.add(m.build(), at(sign(6.7, 2.6, ["మల్లన్నకే మన ఓటు!", "గుర్తు: పాల క్యాన్ 🥛"], "#e2461b"), 0, 3.6, -2.4));
    const spots = []; for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) spots.push([(i - 2.5) * 1.15 + (r % 2 ? .4 : 0), 2.2 + r * 1.05, Math.PI]);
    g.userData.people = crowd(g, spots);
  }
];
function market(g, c, name, item) {
  plaza(g, "#cdb58d"); arch(g, name, c);
  const goods = item === "పాలు" ? [["#ff9d1f", "#e8352b", "#7ac943"], ["#7a4fc0", "#ffcf2e", "#d8432b"]] : [["#ff9d1f", "#ffffff", "#f2487a"], ["#ffcf2e", "#d8262c", "#ffffff"]];
  [[-4.3, .2, .5, 0], [4.6, -.9, -.5, 1], [-5.2, -3.4, .4, 1], [5.4, -4.6, -.4, 0]].forEach(([x, z, a, k], i) => g.add(at(stall(["#e8352b", "#2fa36b", "#ff8a2a", "#7a4fc0"][i], goods[k]), x, 0, z, a)));
  ["#ffd98a", "#8fd3d8", "#f7a6b0", "#c9e08a"].forEach((w, i) => { const x = (i - 1.5) * 5.1, b = storey(4.8, 3, { wall: w, trim: "#8a4a34" }), b2 = storey(4.8, 3, { wall: w, trim: "#8a4a34" }); g.add(at(b, x, 0, -8.5), at(b2, x, 1.9, -8.5)); g.add(at(sign(3.6, .7, [["కిరాణా SHOP", "చాయ్ HOTEL", "బట్టల SHOP", "మిఠాయి SWEETS"][i]], ["#c0390f", "#0f8272", "#5b4a9c", "#a8416a"][i]), x, 2.05, -6.6)); });
  const m = new Model(.022).box(2.6, .95, .8, "#8a5a34", [0, .48, 0]).box(2.8, .1, 1, c, [0, .98, 0]);
  for (const x of [-1.35, 1.35]) m.cyl(.05, .05, 3.2, "#7a5230", [x, 1.6, -1.5]).cyl(.05, .05, 2.9, "#7a5230", [x, 1.45, .3]);
  for (let i = 0; i < 9; i++) m.box(.36, .06, 2.3, i % 2 ? "#fff8e6" : c, [(i - 4) * .36, 3.05, -.6], [.13, 0, 0]);
  if (item === "పాలు") { for (const x of [-1, -.5]) m.cyl(.2, .21, .5, "#cfd6df", [x, 1.28, 0]).cyl(.12, .2, .12, "#e6ebf1", [x, 1.58, 0]).cyl(.13, .13, .07, "#9aa4b1", [x, 1.67, 0]); for (let i = 0; i < 3; i++) m.cyl(.09, .1, .26, "#ffffff", [.45 + i * .3, 1.16, .1]).cyl(.06, .06, .08, "#2f7fe0", [.45 + i * .3, 1.33, .1]); }
  else [["#ff9d1f", -.85], ["#ffffff", 0], ["#e02850", .85]].forEach(([k, x]) => { m.cyl(.38, .28, .2, "#c98d34", [x, 1.13, 0]); for (let i = 0; i < 9; i++) m.add(o => new THREE.SphereGeometry(.13 + o, 7, 5), k, [x + (i % 3 - 1) * .19, 1.28 + (i === 4 ? .1 : 0), (Math.floor(i / 3) - 1) * .17]); });
  g.add(m.build(), at(sign(2.7, .55, [`మల్లన్న ${item}`], c), 0, 2.75, .58));
  g.userData.people = crowd(g, [[-3.1, 1.7, -2.4], [-4.8, 1.6, 2.8], [3.7, .5, 2.6], [-2.6, -4.5, .5], [2.4, -4.2, -.6], [5.5, 1.3, -2.6]]);
}
function secretariat(g) {
  plaza(g, "#ddd3bb", 44, 50);
  const w = "#fdf8ec", t = "#d9bd82", m = new Model(.03).box(16, 4.4, 4, w, [0, 2.6, -4]).box(16.6, .3, 4.6, t, [0, 4.9, -4]).box(18, .5, 7, "#e6ddca", [0, .25, -3]).box(6, 6.4, 5, w, [0, 3.6, -3.6]).box(6.5, .3, 5.5, t, [0, 6.9, -3.6])
    .cyl(1.75, 1.9, 1.2, w, [0, 7.6, -3.6]).ball(1.8, t, [0, 8.2, -3.6], [1, 1.05, 1]).cyl(.03, .12, 1.4, "#d9a520", [0, 10.6, -3.6]).box(2, 3, .15, "#5a3a28", [0, 2, -1.05]);
  for (const x of [-7.2, 7.2]) m.cyl(.85, .95, .8, w, [x, 5.4, -4]).ball(.9, t, [x, 5.8, -4], [1, 1.1, 1]).cyl(.02, .07, .8, "#d9a520", [x, 7.1, -4]);
  for (const x of [-2.7, -1.6, 1.6, 2.7]) m.cyl(.2, .24, 5.6, "#ffffff", [x, 3.3, -.8]); m.box(6.4, .5, 1, t, [0, 6.3, -.8]);
  for (let i = 0; i < 12; i++) { const x = (i % 6 < 3 ? -1 : 1) * (3.7 + i % 3 * 1.45), y = i < 6 ? 1.6 : 3.7; m.box(.8, 1.2, .1, "#9fd8ea", [x, y, -1.98]).box(.05, 1.2, .16, "#ffffff", [x, y, -1.98]).box(1, .1, .25, t, [x, y - .7, -1.9]); }
  for (let i = 0; i < 4; i++) m.box(6 - i * .4, .13, 2.6 - i * .5, "#f0e8d6", [0, .07 + i * .12, 1.2 - i * .25]);
  g.add(m.build(), at(sign(5, 1, ["సచివాలయం", "SECRETARIAT"], "#8a5a1e"), 0, 5.6, -.6));
  g.userData.people = crowd(g, [[-2.6, 4.2, 2.6], [2.6, 4.2, -2.6], [-3.7, 5, 2.4], [3.7, 5, -2.4], [-1.9, 5.6, 2.9], [1.9, 5.6, -2.9], [-4.8, 4.2, 2.2], [4.8, 4.2, -2.2]]);
}
