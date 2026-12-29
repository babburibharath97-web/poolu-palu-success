// All music and effects are synthesised here, so there are no audio files to load.
const Sound = (() => {
  let ac, out, music, noiseBuf, muted = false, timer = null, step = 0, next = 0, tempo = 104;
  try { muted = localStorage.getItem("mts-mute") === "1"; } catch {}
  function init() { // must be called from a tap or key press
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      ac = new AC(); out = ac.createGain(); out.gain.value = muted ? 0 : .8;
      const comp = ac.createDynamicsCompressor(); out.connect(comp); comp.connect(ac.destination);
      music = ac.createGain(); music.gain.value = .5; music.connect(out);
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    ac.resume?.()?.catch?.(() => {});
  }
  function tone(f, at, len, type = "sine", vol = .2, to = f, bus = out) {
    if (!ac) return;
    const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    o.connect(g); g.connect(bus); o.start(t); o.stop(t + len + .02);
  }
  function hiss(at, len, vol, freq, bus = out) {
    if (!ac) return;
    const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; f.type = "bandpass"; f.frequency.value = freq; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len);
    s.connect(f); f.connect(g); g.connect(bus); s.start(t, Math.random() * .5); s.stop(t + len);
  }
  // Original folk-style tune: scale steps of a pentatonic, "." is a rest.
  const TUNE = "0.24 5.42 2.45 4.2. 5.57 5.42 4.24 2.0.".replace(/ /g, ""), SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19];
  const hz = n => 293.66 * 2 ** (n / 12);
  function tick() {
    if (!ac || ac.state !== "running") { next = 0; return; }
    if (next < ac.currentTime) next = ac.currentTime + .05;
    while (next < ac.currentTime + .25) {
      const at = next - ac.currentTime, i = step % 32, n = TUNE[i];
      if (n !== ".") { const f = hz(SCALE[+n]); tone(f, at, .32, "triangle", .24, f, music); tone(f * 2, at, .15, "sine", .08, f * 2, music); }
      if (i % 8 === 0 || i % 8 === 3) tone(120, at, .22, "sine", .5, 52, music);          // drum, low side
      if (i % 4 === 2 || i % 8 === 5) { tone(330, at, .07, "sine", .18, 240, music); hiss(at, .05, .16, 1900, music); } // drum, high side
      if (i % 8 === 0) tone(hz([0, 0, 7, 0][i / 8]) / 2, at, .5, "triangle", .2, hz([0, 0, 7, 0][i / 8]) / 2, music);
      next += 30 / tempo; step++;
    }
  }
  return {
    init, get muted() { return muted; }, get state() { return ac?.state; },
    toggle() { muted = !muted; init(); if (out) out.gain.value = muted ? 0 : .8; try { localStorage.setItem("mts-mute", muted ? "1" : "0"); } catch {} },
    play(stage) { tempo = 100 + stage * 6; if (!timer) { step = 0; next = 0; timer = setInterval(tick, 80); } },
    stop() { clearInterval(timer); timer = null; },
    pause(p) { if (ac) p ? ac.suspend() : ac.resume(); },
    bell() { for (const t of [0, .13, .32, .45]) { tone(2300, t, .3, "sine", .13); tone(3450, t, .2, "sine", .06); } },
    horn() { for (const t of [0, .22]) { tone(420, t, .16, "square", .06); tone(525, t, .16, "square", .06); } },
    coin(n) { const f = 880 * 2 ** ((n % 5) / 12); tone(f, 0, .1, "square", .07); tone(f * 1.5, .07, .22, "square", .07); },
    swish() { hiss(0, .14, .14, 1300); },
    crash() { tone(190, 0, .3, "square", .16, 45); hiss(0, .3, .5, 700); tone(1500, .1, .25, "triangle", .08, 700); },
    moo() { tone(165, 0, .75, "sawtooth", .09, 112); tone(168, .03, .7, "triangle", .13, 114); },
    bark() { for (const t of [0, .17]) tone(520, t, .09, "sawtooth", .12, 230); },
    ride(cycle) { cycle ? hiss(0, .02, .09, 4200) : tone(85, 0, .05, "square", .035, 60); },
    cheer() { [0, 4, 7, 12].forEach((n, i) => tone(hz(n), i * .12, .35, "square", .08)); },
    thud() { tone(110, 0, .35, "sine", .5, 38); hiss(0, .18, .35, 420); },
    drill() { for (let i = 0; i < 9; i++) { tone(95 + i * 4, i * .05, .06, "sawtooth", .14, 60); hiss(i * .05, .05, .22, 900); } },
    splash() { for (let i = 0; i < 26; i++) hiss(i * .11, .22, .2, 900 + Math.random() * 1400); [0, 4, 7, 12].forEach((n, i) => tone(hz(n), .3 + i * .12, .35, "square", .08)); },
    crowd() { for (let i = 0; i < 14; i++) hiss(i * .06, .2, .16, 700 + Math.random() * 1200); for (let i = 0; i < 5; i++) tone(300 + Math.random() * 250, i * .07, .4, "sawtooth", .025, 500); },
    roll() { for (let i = 0; i < 60; i++) hiss(i * .056, .05, .1 + i * .003, 500); },
    sad() { [7, 4, 2, 0].forEach((n, i) => tone(hz(n) / 2, i * .18, .3, "triangle", .2)); },
    win() { [0, 4, 7, 12, 7, 12, 16].forEach((n, i) => { tone(hz(n), i * .14, .5, "square", .08); tone(hz(n) / 2, i * .14, .5, "triangle", .14); }); for (let i = 0; i < 18; i++) hiss(.9 + i * .07, .1, .13, 1500 + Math.random() * 1500); }
  };
})();
