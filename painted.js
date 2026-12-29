// Painted Mallanna: flat cut-out pictures that always turn towards the camera, standing in the 3D world.
const TEX = {};
for (const k in window.ART || {}) {
  const t = TEX[k] = new THREE.Texture(), i = new Image();
  t.premultiplyAlpha = true; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
  i.onload = () => { t.image = i; t.needsUpdate = true; t.ready = true; }; i.src = ART[k].src;
}
function makeCut() {
  const u = { a: { value: null }, b: { value: null }, m: { value: 0 }, t: { value: 0 }, w: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, premultipliedAlpha: true, side: THREE.DoubleSide,
    vertexShader: "varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    // m blends the two pedalling pictures; w swings the raised hand (top left of the picture)
    fragmentShader: `varying vec2 v; uniform sampler2D a, b; uniform float m, t, w;
      void main() {
        vec2 p = v; p.x += w * sin(t * 8.) * .05 * smoothstep(.8, 1., v.y) * smoothstep(.42, .3, v.x);
        vec4 c = mix(texture2D(a, p), texture2D(b, p), m); if (c.a < .03) discard; gl_FragColor = c;
      }` });
  const geo = new THREE.PlaneGeometry(1, 1); geo.translate(0, .5, 0);
  const mesh = new THREE.Mesh(geo, mat); mesh.castShadow = true; mesh.renderOrder = 2;
  mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaTest: .5, side: THREE.DoubleSide });
  mesh.show = (a, b = a, m = 0) => {
    const A = ART[a]; if (u.a.value !== TEX[a]) { mesh.customDepthMaterial.map = TEX[a]; mesh.customDepthMaterial.needsUpdate = true; }
    u.a.value = TEX[a]; u.b.value = TEX[b]; u.m.value = m;
    mesh.scale.set(A.w / A.px, A.h / A.px, 1); mesh.position.y = -A.pad / A.px;
  };
  mesh.face = (parent, x = 1) => { // turn to the camera around the upright axis
    const p = parent.getWorldPosition(new THREE.Vector3()); mesh.rotation.y = Math.atan2(cam.position.x - p.x, cam.position.z - p.z) - parent.rotation.y; mesh.scale.x *= x;
  };
  mesh.u = u; return mesh;
}
const painted = k => TEX[k] && TEX[k].ready;
// The painted rider, with the 3D vehicle kept for when it is parked and empty.
function makeRide(kind) {
  const g = new THREE.Group(), solid = makeVehicle(kind), cut = makeCut(); g.add(solid, cut);
  g.rider = solid.rider; g.pedals = solid.pedals; cut.visible = false;
  g.animate = (dist, wave, t) => {
    const front = kind + "_f", on = g.rider.visible && painted(front) && painted(kind + "_l");
    solid.visible = !on; cut.visible = !!on; if (!on) return solid.animate(dist, wave, t);
    const turn = Math.cos(Math.atan2(cam.position.x - g.position.x, cam.position.z - g.position.z)); // 1 = seen from behind
    if (turn < 0) cut.show(front);
    else if (g.pedals) { const s = Math.sin(dist * .75); cut.show(kind + "_l", kind + "_r", Math.min(1, Math.max(0, .5 + s * 1.6))); }
    else cut.show(kind + "_l");
    cut.u.t.value = t; cut.u.w.value = turn < 0 && wave ? 1 : 0;
    cut.face(g, Math.min(1, .12 + Math.abs(turn) * 1.6));
    cut.position.y += g.pedals ? Math.abs(Math.sin(dist * .75)) * .03 : dist && !wave ? Math.sin(t * 24) * .012 : 0;
    cut.rotation.z = g.pedals && !wave ? Math.sin(dist * .75) * .022 : 0;
  };
  return g;
}
// Mallanna on foot, at the market and the building sites.
function makeWalker() {
  const g = new THREE.Group(), solid = makeHero(), cut = makeCut(); g.add(solid, cut);
  g.act = (t, wave) => {
    const on = painted("stand") && painted("joy"); solid.visible = !on; cut.visible = !!on; if (!on) return solid.act(t, wave);
    cut.show(wave > 0 ? "joy" : "stand"); cut.u.t.value = t; cut.u.w.value = wave > 0 ? 0 : 1; cut.face(g);
    if (wave > 0) cut.position.y += Math.abs(Math.sin(t * 6)) * .16; else cut.scale.y *= 1 + Math.sin(t * 2.4) * .006;
  };
  return g;
}

// Painted villagers. Each keeps its 3D figure as a stand-in until the pictures have loaded.
const SHARED = new THREE.PlaneGeometry(1, 1); SHARED.translate(0, .5, 0);
const FOLKMAT = {};
function folkMat(k) {
  return FOLKMAT[k] = FOLKMAT[k] || [new THREE.MeshBasicMaterial({ map: TEX[k], transparent: true, premultipliedAlpha: true, alphaTest: .04, side: THREE.DoubleSide }),
    new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: TEX[k], alphaTest: .5, side: THREE.DoubleSide })];
}
const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _f = new THREE.Vector3();
function makeVillager(solid, n) {
  const g = new THREE.Group(), cut = new THREE.Mesh(SHARED); g.add(solid, cut); cut.castShadow = true; cut.visible = false; cut.renderOrder = 2;
  g.face = () => {
    const front = "v" + n + "_f", back = "v" + n + "_b"; if (!painted(front) || !painted(back)) return;
    solid.visible = false; cut.visible = true;
    g.getWorldPosition(_p); g.getWorldQuaternion(_q); _f.set(0, 0, 1).applyQuaternion(_q);
    const dx = cam.position.x - _p.x, dz = cam.position.z - _p.z, len = Math.hypot(dx, dz) || 1;
    const k = _f.x * dx / len + _f.z * dz / len < -.25 ? back : front, side = (_f.x * dz - _f.z * dx) / len, A = ART[k]; // side > 0: looking to the right on screen
    if (cut.userData.k !== k) { cut.userData.k = k; [cut.material, cut.customDepthMaterial] = folkMat(k); }
    cut.scale.set(A.w / A.px * (k === front && side > 0 ? -1 : 1), A.h / A.px, 1); cut.position.y = -A.pad / A.px;
    cut.rotation.y = Math.atan2(dx, dz) - Math.atan2(_f.x, _f.z);
  };
  return g;
}
function faceAll(site) { site.traverse(o => { if (o.face) o.face(); }); }
