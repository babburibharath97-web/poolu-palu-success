// What happens at the end point: arrive, do the business, see the result, hear the story.
const STORY = [
  ["పాలన్నీ అమ్ముడు పోయినయ్!", "Market ల అందరికి మల్లన్న పాలే కావాలె. వచ్చిన పైసలతో మల్లన్న పూల బుట్ట కొన్నడు."],
  ["పూల business SUCCESS!", "బతుకమ్మకు పూలన్నీ అమ్ముడు పోయినయ్. కానీ ఊర్ల తాగడానికి నీళ్ళు లేవు. మల్లన్న అన్నడు: “బోర్ నేనే వేస్తా!”"],
  ["నీళ్ళు వచ్చినయ్!", "ఎండిన పొలాలు పచ్చగైనయ్. ఊరంతా పండుగ. “ఇగ మన పిల్లలు మంచిగ సదువుకోవాలె” అని college మొదలు పెట్టిండు."],
  ["College తయార్!", "పేద పిల్లలకు free seats. ఒక రాత్రి ఊర్ల ఒక అవ్వకు దవాఖాన దొరకలే. మల్లన్న నిద్రపోలే. “దవాఖాన కడతా!” అన్నడు."],
  ["దవాఖాన తయార్!", "అందరికి free వైద్యం. జనం ఇంటికొచ్చి అడిగిన్రు: “మల్లన్నా, ఎన్నికల్ల నిలబడు. మేమున్నం!”"],
  ["మంత్రి మల్లన్న!", "పాలు అమ్మిన చేతులతోనే ప్రమాణం చేసిండు. కష్టపడితే ఎవరైనా గెలుస్తరు. ఇదే పూలు పాలు SUCCESS!"]
];
const OPENING = ["మల్లన్న కథ", "చిన్న ఊరు, చిన్న ఇల్లు, జేబుల ₹0. ఒక పాత cycle, రెండు పాల క్యాన్లు. పొద్దుగాల 4 గంటలకు లేసి మల్లన్న అన్నడు: “కష్టపడతా, పెద్దోడినైతా!”"];
// type "serve": pick what the person asks for. "drill" and "stack": tap at the right moment.
const DEALS = [
  { type: "serve", title: "పాలు అమ్ము", walk: true, cam: [8.4, 2.9, 1.55], fixed: true, asks: [["1", "ఒక litre పాలు ఇయ్యన్నా"], ["2", "రెండు litre లు కావాలె"], ["5", "Function ఉంది, 5 litre ఇయ్యి"], ["2", "ఇంటికి 2 litre పాలు"], ["1", "చాయ్ కి 1 litre చాలు"]],
    pool: { 1: "🥛 1 L", 2: "🥛 2 L", 5: "🥛 5 L" } },
  { type: "serve", title: "పూలు అమ్ము", walk: true, cam: [8.4, 2.9, 1.55], fixed: true, asks: [["b", "బతుకమ్మకు బంతి పూలు"], ["m", "జడకు మల్లెలు ఇయ్యన్నా"], ["g", "ఎర్ర గులాబీలు కావాలె"], ["m", "తెల్ల మల్లెలు ఇయ్యి"], ["b", "గుడికి బంతి దండ"], ["g", "Birthday కి గులాబీ"]],
    pool: { b: "🟠 బంతి", m: "⚪ మల్లె", g: "🌹 గులాబీ" } },
  { type: "drill", title: "బోర్ వెయ్యి", cam: [10.5, 3.4, 2.5], need: 5, verb: "DRILL!" },
  { type: "stack", title: "College కట్టు", cam: [16.5, 5, 4.3], need: 5, verb: "దించు!" },
  { type: "serve", title: "దవాఖాన కట్టు", cam: [17.5, 5, 4.4], asks: [["brick", "పునాదికి ఇటుకలు కావాలె"], ["cement", "గోడలకు cement తీసుకురా"], ["steel", "Slab కి steel కావాలె"], ["glass", "కిటికీలకు అద్దాలు పెట్టాలె"], ["power", "Lights కి current కావాలె"]],
    pool: { brick: "🧱 ఇటుకలు", cement: "🪣 Cement", steel: "🔩 Steel", glass: "🪟 అద్దాలు", power: "💡 Current" } },
  { type: "serve", title: "ఓట్లు గెలువు", cam: [13.5, 4.6, 2.2], asks: [["water", "మా ఊర్ల నీళ్ళు లేవన్నా"], ["school", "పిల్లలకు బడి దూరమైంది"], ["health", "మందులకు పైసలు లేవు"], ["road", "రోడ్డు ఖరాబైంది"], ["no", "పైసలిస్తే ఓటేస్తా!"]],
    pool: { water: "💧 బోర్ వేస్తా", school: "🏫 బడి కడతా", health: "🏥 Free వైద్యం", road: "🛣️ రోడ్డు వేస్తా", no: "🙅 ఓటు అమ్మొద్దు" } }
];
const shuffle = a => a.map(v => [Math.random(), v]).sort((p, q) => p[0] - q[0]).map(v => v[1]);
const Biz = {
  on: false, arriving: false, site: null, man: null, t: 0, cam: { d: 9, h: 3, y: 1.5 }, to: { d: 9, h: 3, y: 1.5 },
  // ----- the last stretch of road -----
  arrive() {
    clearItems(); this.arriving = true; S.lane = 1; S.safe = 0; Sound.cheer(); burst(30, V(0, 2.5, -2), PARTY, 7);
    this.site = new THREE.Group(); PLACES[S.stage](this.site); this.site.position.z = -80; scene.add(this.site); pop("End point! 🏁");
  },
  roll(dt) {
    const left = -9 - this.site.position.z, go = Math.min(STAGES[S.stage].speed * 1.25, left * 1.7 + 1.2) * dt;
    S.dist += go; this.site.position.z += go; if (left > .15 || !this.arriving) return;
    this.arriving = false; S.on = false; cut(() => this.begin());
  },
  begin() {
    const d = this.deal = DEALS[S.stage], u = this.site.userData; this.site.position.z = -9; u.arch.visible = false;
    Object.assign(this, { on: true, i: 0, done: 0, busy: 0, earned: 0, t: 0, wave: 0, share: 0, count: null, want: null, state: d.type, asks: d.walk ? shuffle(d.asks).slice(0, 5) : d.asks });
    this.man = this.man || makeWalker(); this.man.visible = true; scene.add(this.man);
    const spot = [[-.45, 0, -.75, 0], [-.45, 0, -.75, 0], [-1.35, 0, 1.4, -.3], [-1.6, 0, 6, 0], [-1.5, 0, 6.2, .5], [0, .87, -.8, 0]][S.stage];
    at(this.man, spot[0], spot[1], spot[2] - 9, Math.PI + spot[3]);
    this.frame(...d.cam, true); $("game").classList.add("riding"); $("hud").hidden = true; $("mute").hidden = false;
    $("deal").hidden = false; $("dealName").textContent = d.title; $("act").hidden = d.type === "serve"; $("picks").hidden = d.type !== "serve"; $("meter").hidden = d.type !== "drill"; $("mood").hidden = d.type !== "serve"; $("vote").hidden = true;
    $("act").textContent = d.verb || ""; Sound.play(S.stage);
    if (d.type === "serve") this.ask(); else { if (d.type === "stack") this.lift(); else this.zone = .5; $("act").focus({ preventScroll: true }); }
    this.tally();
  },
  frame(d, h, y, snap) { const wide = cam.aspect > 1; this.to = { d: wide ? d * .95 : d, h, y }; if (snap) this.cam = { ...this.to }; },
  tally() { const n = this.deal.need || this.asks.length; $("dealCount").textContent = `${Math.min(this.done, n)}/${n}`; $("dealMoney").textContent = rs(S.money); },
  pay(times, where) { const p = Math.round(STAGES[S.stage].pay * times * (1 + S.up.price * .25)); S.money += p; this.earned += p; save(); this.say2(`+₹${p}`, where); Sound.coin(this.done); },
  say2(text, where, bad) { const p = document.createElement("div"); p.className = "pop" + (bad ? " bad" : ""); p.textContent = text; put(p, where || this.man.position.clone().add(V(0, 2.6, 0))); $("game").appendChild(p); setTimeout(() => p.remove(), 800); },
  // ----- selling, gathering materials, meeting voters -----
  ask() {
    const d = this.deal, [want, text] = this.asks[this.i], u = this.site.userData; this.want = want; this.left = 1; this.busy = 0;
    if (d.walk) { this.who = at(person(this.i * 2 + S.stage), 6, 0, .75, -H); this.site.add(this.who); this.goal = 1.75; }
    else if (u.asker) this.who = u.asker; else { this.who = u.people[[18, 23, 19, 22, 18][this.i]]; }
    $("bubble").textContent = text; $("bubble").hidden = !!d.walk;
    const keys = Object.keys(d.pool), show = d.fixed ? keys : shuffle([want, ...shuffle(keys.filter(k => k !== want)).slice(0, 2)]);
    $("picks").textContent = ""; show.forEach(k => { const b = document.createElement("button"); b.textContent = d.pool[k]; b.dataset.k = k; b.onclick = () => this.answer(k, b); $("picks").append(b); });
  },
  answer(k, b) {
    if (this.busy || !this.want) return; const head = this.who.getWorldPosition(V(0, 0, 0)).add(V(0, 2.2, 0));
    if (k !== this.want) { b.disabled = true; this.left = Math.max(0, this.left - .35); Sound.crash(); this.say2("అది కాదు!", head, true); return; }
    this.done++; this.share += this.left; this.busy = 1; this.want = null; $("bubble").hidden = true; this.pay(2 + this.left * 2, head); burst(14, head, PARTY, 5); this.tally();
    if (S.stage === 4) { const p = this.site.userData.parts[this.i]; p.visible = true; p.scale.y = .02; Sound.thud(); }
    if (S.stage === 5) Sound.crowd();
    if (this.deal.walk) { this.goal = 7; this.who.rotation.y = H; const w = this.who; setTimeout(() => w.parent?.remove(w), 1500); }
    this.i++; this.run(this.i < this.asks.length ? 900 : 1300, () => this.i < this.asks.length ? this.ask() : S.stage === 5 ? this.poll() : this.finish());
  },
  run(ms, fn) { const site = this.site; setTimeout(() => { if (this.on && this.site === site) fn(); }, ms); },
  // ----- timing games -----
  tap() {
    if (this.busy) return; const u = this.site.userData;
    if (this.deal.type === "drill") {
      const hit = Math.abs(this.needle - this.zone) < .15, foot = V(0, .4, -8.9);
      if (!hit) { Sound.crash(); this.say2("మళ్ళీ try చెయ్!", V(0, 3.4, -8.9), true); return; }
      this.done++; Sound.drill(); this.shake = .5; burst(16, foot, ["#8f6537", "#c99a5b", "#6b4a2c"], 7); this.pay(2.5, V(0, 3.6, -8.9)); this.tally();
      this.zone = .2 + Math.random() * .6;
      if (this.done >= this.deal.need) { this.busy = 1; this.water = 1; Sound.splash(); this.run(3200, () => this.finish()); }
    } else {
      this.busy = 1; this.fall = 0; Sound.swish();
    }
  },
  lift() { this.block = this.site.userData.floors[this.done]; this.block.position.set(-3, 0, -1.6); this.site.add(this.block); this.busy = 0; this.fall = null; this.phase = Math.random() * 6; },
  land() {
    const off = Math.abs(this.block.position.x), top = V(0, this.done * 1.96 + 2.6, -8);
    if (off > 1.5) { Sound.crash(); this.say2("పక్కకు పడ్డది!", top, true); burst(20, top, ["#c9553a", "#d9d2c4"], 6); this.site.remove(this.block); this.run(500, () => this.lift()); this.fall = null; return; }
    this.done++; this.fall = null; Sound.thud(); this.shake = .35; burst(18, V(this.block.position.x, this.block.position.y + .3, -7.5), ["#e6ddca", "#ffffff"], 5); this.pay(off < .5 ? 4 : 2.5, top); if (off < .5) this.say2("PERFECT!", top.clone().add(V(0, 1.2, 0))); this.tally();
    this.run(700, () => this.done < this.deal.need ? this.lift() : this.finish());
  },
  // ----- vote counting -----
  poll() {
    $("picks").hidden = $("mood").hidden = true; $("vote").hidden = false; $("dealName").textContent = "ఓట్ల లెక్కింపు..."; $("dealCount").textContent = "";
    this.final = 54 + Math.round(this.share / this.asks.length * 18); this.count = 0; Sound.stop(); Sound.roll();
  },
  finish() {
    $("deal").hidden = true; $("bubble").hidden = true; const st = S.stage, last = st === STAGES.length - 1;
    const show = () => {
      this.wave = last ? 2 : 1; this.state = "end"; Sound.stop(); last ? Sound.win() : Sound.cheer(); S.won = true;
      if (last) { S.stage = 5; }
      S.open = Math.max(S.open, Math.min(st + 1, STAGES.length - 1)); save();
      const [h, p] = STORY[st]; tell(h, p, `Business లో సంపాదన: ${rs(this.earned)}`, last ? "మళ్ళీ ఆడదాం" : `Next: ${STAGES[st + 1].te} ${STAGES[st + 1].icon}`, () => { const n = Math.min(st + 1, STAGES.length - 1); cut(() => { this.end(); home(last ? 0 : n); }); });
    };
    if (st === 3 || st === 4) { if (st === 3) this.site.userData.crane.visible = this.site.userData.rope.visible = false; this.frame(st === 3 ? 18 : 18.5, 4, 4.4); }
    if (last) cut(() => { scene.remove(this.site); this.site = new THREE.Group(); secretariat(this.site); this.site.position.z = -9; scene.add(this.site); at(this.man, 0, .1, -4.6, Math.PI); this.frame(20, 4, 4.2, true); show(); }); else show();
  },
  end() {
    if (this.site) scene.remove(this.site); if (this.man) scene.remove(this.man); if (hero) { hero.position.z = 0; hero.rider.visible = true; }
    Object.assign(this, { on: false, arriving: false, site: null, water: 0, count: null, want: null }); ["deal", "bubble", "story"].forEach(i => $(i).hidden = true); $("hud").hidden = false; ground.material.color.set(STAGES[S.stage].ground);
  },
  // ----- every frame while at the end point -----
  look(dt) {
    this.t += dt; const u = this.site.userData, d = this.deal, c = this.cam, e = Math.min(1, dt * 2.5);
    for (const k in c) c[k] += (this.to[k] - c[k]) * e;
    at(hero, S.stage === 5 ? 60 : cam.aspect > 1 ? -5.6 : -2.7, 0, S.stage < 2 ? -6.4 : -5.6 + (S.stage > 2 ? 3 : 0), -.7); hero.visible = !(S.stage > 2 && cam.aspect < 1); hero.rider.visible = false;
    this.man.act(this.t, this.wave);
    const joy = this.state === "end" || this.water; u.people?.forEach(p => p.position.y = Math.abs(Math.sin(this.t * (joy ? 7 : 2) + p.userData.bob)) * (joy ? .28 : .03));
    if (d.type === "serve" && this.state !== "end") {
      if (d.walk && this.who) { const w = this.who, gap = this.goal - w.position.x; w.position.x += Math.sign(gap) * Math.min(Math.abs(gap), dt * 6); const walking = Math.abs(gap) > .05; w.position.y = walking ? Math.abs(Math.sin(this.t * 14)) * .12 : 0; if (!walking && !this.busy) { w.rotation.y = -H + .55; $("bubble").hidden = false; } }
      else if (this.who && this.want) this.who.position.y = Math.abs(Math.sin(this.t * 6)) * .3;
      if (this.want) { this.left = Math.max(0, this.left - dt / 9); $("moodFill").style.width = this.left * 100 + "%"; put($("bubble"), this.who.getWorldPosition(V(0, 0, 0)).add(V(0, 2.05, 0)), true); }
      u.parts?.forEach(p => { if (p.visible) p.scale.y += (1 - p.scale.y) * Math.min(1, dt * 7); });
    }
    if (d.type === "drill") {
      this.needle = .5 + .5 * Math.sin(this.t * (2.3 + this.done * .25)); $("needle").style.left = this.needle * 100 + "%"; $("green").style.left = this.zone * 100 + "%";
      const goal = 1.3 - this.done * .62; u.drill.position.y += (goal - u.drill.position.y) * e; u.drill.rotation.y += dt * (this.water ? 0 : 9); if (this.water) u.drill.visible = false;
      if (this.water) {
        for (let i = 0; i < 3; i++) if (Math.random() < dt * 60) { burst(1, V(0, .3, -8.9), ["#35a7ff", "#8fd3ff", "#ffffff"], 3); const b = bits[(bitI - 1) % bits.length]; b.userData.v.y = 9 + Math.random() * 4; b.userData.life = 1.6; }
        u.floor.material.color.lerp(new THREE.Color("#8fce58"), dt * .9); u.fields.forEach(f => f.scale.lerp(V(1.15, 1.15, 1.15), dt * 1.4));
      }
    }
    if (d.type === "stack" && this.block && this.state !== "end") {
      const base = this.done * 1.96, b = this.block;
      if (this.fall === null && !this.busy) b.position.set(Math.sin(this.t * (1.5 + this.done * .15) + this.phase) * 3, base + 2.3, -1.6);
      else if (this.fall !== null) { this.fall += dt * 22; b.position.y -= this.fall * dt; if (b.position.y <= base) { b.position.y = base; this.land(); } }
      u.floors.slice(0, this.done).forEach(f => f.position.x *= 1 - Math.min(1, dt * 6));
      const ry = b.position.y + (this.done >= 4 ? 1.6 : 1.9); u.rope.position.set(b.position.x, ry, -1.6); u.rope.scale.y = Math.max(.1, 13 - ry); u.rope.visible = !this.busy;
      this.to.y = 3.2 + this.done * .75;
    } else if (d.type === "stack") u.floors.forEach(f => f.position.x *= 1 - Math.min(1, dt * 6));
    if (this.count !== null && this.state !== "end") {
      this.count = Math.min(1, this.count + dt / 3.4); const k = 1 - (1 - this.count) ** 2, mine = this.final * k, rest = (100 - this.final) * Math.min(1, k * 1.15);
      $("mine").style.width = mine + "%"; $("rest").style.width = rest + "%"; $("mineN").textContent = Math.round(mine) + "%"; $("restN").textContent = Math.round(rest) + "%";
      if (this.count === 1) { this.count = null; $("dealName").textContent = "మల్లన్న గెలిచిండు! 🎉"; Sound.crowd(); burst(50, V(0, 4, -5), PARTY, 9); this.run(1600, () => this.finish()); }
    }
    this.shake = Math.max(0, (this.shake || 0) - dt); const sh = calm ? 0 : this.shake * Math.sin(this.t * 60) * .15, box = $("story").hidden ? $("deal") : $("story"), g = renderer.domElement, w = g.clientWidth, h = g.clientHeight, beside = w > h && h <= 520;
    cam.position.set((calm ? 0 : Math.sin(this.t * .4) * c.d * .05) + sh, c.h, -9 + c.d); cam.lookAt(0, c.y, -9);
    const up = beside || box.hidden ? 0 : (box.offsetHeight + 10) / 2 - 14, side = beside && !box.hidden ? box.offsetWidth / 2 : 0;
    view.up += (up - view.up) * Math.min(1, dt * 6); view.side += (side - view.side) * Math.min(1, dt * 6); cam.setViewOffset(w, h, view.side, view.up, w, h);
  }
};
function put(el, pos, clamp) {
  cam.updateMatrixWorld(); const v = pos.clone().project(cam), w = $("game").clientWidth; let x = (v.x + 1) / 2 * w; if (clamp) { const half = el.offsetWidth / 2 + 8; x = Math.max(half, Math.min(w - half, x)); }
  el.style.left = x + "px"; el.style.top = (1 - v.y) * 50 + "%";
}
function cut(fn) { const f = $("fade"); f.classList.add("on"); setTimeout(() => { fn(); f.classList.remove("on"); }, 280); }
function tell(title, text, extra, label, fn, art) {
  const pic = $("art"); pic.hidden = !art; if (art) pic.src = art;
  $("storyTitle").textContent = title; $("storyText").textContent = text; $("storyExtra").textContent = extra; $("next").textContent = label; $("next").onclick = () => { Sound.init(); $("next").onclick = null; fn(); };
  $("story").hidden = false; $("next").focus({ preventScroll: true });
}
