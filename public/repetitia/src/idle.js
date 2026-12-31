// The small noises of a band that is waiting: tuning, a few notes, sticks, a phone, a cough. life.js decides who does what
// and when (SCORE); the stage moves the hand at that moment and calls play(), so what is heard is what is seen.
import { SONGS, root, minor, N, voicing } from './audio.js';
const hz = (m) => 440 * 2 ** ((m - 69) / 12), rnd = (a, b) => a + Math.random() * (b - a), pick = (a) => a[Math.random() * a.length | 0], clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const KIND = { vlad: 'el', 'razvan-r': 'ac', 'razvan-m': 'bs' }, OPEN = { el: [40, 45, 50, 55, 59, 64], ac: [40, 45, 50, 55, 59, 64], bs: [28, 33, 38, 43] };
const VOL = { el: .3, ac: .42, bs: .5, voice: .8, drum: .75 };
export class Idle {
  constructor(snd, st) { this.s = snd; this.st = st; this.at = {}; this.bufs = {}; this.log = []; st.onSound = (who, e) => this.play(who, e); }
  /* a place in the room to play from: follows the person, like the spoken lines */
  spot(who) { return (this.at[who] ??= (() => { const c = this.s.c, i = c.createGain(), p = c.createStereoPanner(), w = c.createGain(); w.gain.value = .45; i.connect(p); p.connect(this.bus); p.connect(w); w.connect(this.wet); return { i, p }; })()); }
  tick(active) {
    const c = this.s.c; if (!c) return; if (!this.bus) { this.bus = c.createGain(); this.bus.connect(this.s.out); this.wet = c.createGain(); this.wet.connect(this.s.rv); this.hum(); }
    const t = this.s.now, cam = this.st.cam.position, y = this.st.cam.rotation.y, v = !active ? 0 : this.s.vo ? .4 : 1; for (const b of [this.bus, this.wet]) b.gain.setTargetAtTime(v, t, .08); // lines come first
    const rel = (x, z) => { const dx = x - cam.x, dz = z - cam.z, d = Math.hypot(dx, dz); return [Math.min(1.3, 2.4 / (1 + d * .7)), clamp((dx * Math.cos(y) - dz * Math.sin(y)) / (d + .8) * .85, -.85, .85), d]; };
    for (const w in this.st.P) { const p = this.st.P[w].root.position, s = this.spot(w), [g, pan] = rel(p.x, p.z); s.i.gain.setTargetAtTime(g, t, .06); s.p.pan.setTargetAtTime(pan, t, .06); }
    if (KIND[this.st.who]) { const s = this.spot(this.st.who); s.i.gain.setTargetAtTime(1, t, .06); s.p.pan.setTargetAtTime(0, t, .06); } // in the player's own hands
    let g = 0, pan = 0; for (const [x, z] of [[-3.1, -.75], [.98, -3.4], [1.68, -3.4], [3.26, -2.3], [1.62, 2.12], [3.1, .35]]) { const [, b, d] = rel(x, z), k = 1 / (1 + d * d * 1.6); if (k > g) { g = k; pan = b; } } this.hg.gain.setTargetAtTime(active && !this.s.part ? g * .05 : 0, t, .15); this.hp.pan.setTargetAtTime(pan, t, .15);
  }
  quiet() { if (!this.bus) return; const t = this.s.now; for (const g of [this.bus.gain, this.wet.gain, this.hg.gain]) g.setTargetAtTime(0, t, .03); }
  /* tube amps left on: mains hum and a little hiss */
  hum() { const c = this.s.c; this.hg = c.createGain(); this.hg.gain.value = 0; this.hp = c.createStereoPanner(); this.hg.connect(this.hp); this.hp.connect(this.s.out); for (const [f, v] of [[50, .5], [100, 1], [150, .35], [200, .3], [300, .16]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; g.gain.value = v * .4; o.connect(g); g.connect(this.hg); o.start(); } const n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); n.buffer = this.s.nz; n.loop = true; f.type = 'bandpass'; f.frequency.value = 3200; f.Q.value = .5; g.gain.value = .12; n.connect(f); f.connect(g); g.connect(this.hg); n.start(); }
  /* one plucked string (Karplus-Strong), rendered once per note */
  string(k, m) {
    const id = k + m; if (this.bufs[id]) return this.bufs[id]; const c = this.s.c, sr = c.sampleRate, f = hz(m), P = sr / f, n = Math.floor(P + .5), len = Math.floor(sr * (k == 'bs' ? 2.6 : k == 'ac' ? 2.2 : 2.8)), b = c.createBuffer(1, len, sr), d = b.getChannelData(0), z = new Float32Array(n), dark = { el: .45, ac: .3, bs: .8 }[k]; let lp = 0;
    for (let i = 0; i < n; i++) { lp += (Math.random() * 2 - 1 - lp) * (1 - dark); z[i] = lp; } const pk = Math.max(1, Math.floor(n * (k == 'ac' ? .17 : .13))), e = z.slice(); for (let i = 0; i < n; i++) z[i] = e[i] - e[(i + n - pk) % n]; // where the pick hits
    const loss = Math.pow(.001, 1 / (f * { el: 4.2, ac: 2.7, bs: 4.5 }[k] * Math.pow(82 / Math.max(60, f), .45))); let j = 0, mx = 0; for (let i = 0; i < len; i++) { const q = (j + 1) % n, v = z[j]; d[i] = v; z[j] = loss * (v * .5 + z[q] * .5); j = q; mx = Math.max(mx, Math.abs(v)); }
    const fade = sr * .25; for (let i = 0; i < len; i++) d[i] *= .9 / mx * Math.min(1, (len - i) / fade); b.tune = f / (sr / (n - .5)); return (this.bufs[id] = b);
  }
  chain(who, k) { const o = this.spot(who); if (o.s) return o.s; const c = this.s.c, s = (o.s = c.createGain()); let x = s; const bq = (type, f, q, g) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; if (g) b.gain.value = g; x.connect(b); x = b; }; if (k == 'ac') { bq('highpass', 75, .7); bq('peaking', 112, 2, 5); bq('peaking', 215, 2, 4); bq('peaking', 2600, .8, 3); bq('lowpass', 7500, .6); } else if (k == 'el') { bq('highpass', 90, .7); bq('peaking', 700, .8, 3); bq('lowpass', 3400, .8); } else { bq('lowpass', 850, .7); bq('peaking', 90, 1, 4); } x.connect(o.i); return s; }
  pluck(who, m, v = 1, cents = 0, glide = 0, at = 0, ring = 0) {
    const k = KIND[who], c = this.s.c, t = this.s.now + at, s = c.createBufferSource(), g = c.createGain(), b = this.string(k, m); s.buffer = b; const r = (x) => b.tune * 2 ** (x / 1200); s.playbackRate.setValueAtTime(r(cents), t); if (glide) { s.playbackRate.setValueAtTime(r(cents), t + .25); s.playbackRate.linearRampToValueAtTime(r(cents + (glide - cents) * .7), t + .7); s.playbackRate.linearRampToValueAtTime(r(glide + 6), t + 1.1); s.playbackRate.linearRampToValueAtTime(r(glide), t + 1.35); }
    g.gain.setValueAtTime(VOL[k] * v, t); if (ring) g.gain.setTargetAtTime(0, t + ring, .06); s.connect(g); g.connect(this.chain(who, k)); s.start(t);
  }
  /* one slow breath, close by */
  breath() { const S = this.s, c = S.c, t = S.now, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = S.nz; s.loop = true; f.type = 'bandpass'; f.Q.value = .8; f.frequency.setValueAtTime(700, t); f.frequency.linearRampToValueAtTime(1500, t + .8); f.frequency.linearRampToValueAtTime(500, t + 2.2); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.1, t + .5); g.gain.linearRampToValueAtTime(.02, t + .9); g.gain.linearRampToValueAtTime(.12, t + 1.2); g.gain.linearRampToValueAtTime(0, t + 2.3); s.connect(f); f.connect(g); g.connect(S.out); s.start(t); s.stop(t + 2.4); }
  /* Vlad's pedalboard: an echo with some room around it, a little dirt */
  pedals(on) { if (!this.bus) return; const c = this.s.c, t = this.s.now; if (!this.fx) { const i = this.chain('vlad', 'el'), g = (this.fx = c.createGain()), d = c.createDelay(1), f = c.createGain(), lp = c.createBiquadFilter(), w = c.createWaveShaper(), cv = new Float32Array(257); for (let k = 0; k < 257; k++) cv[k] = Math.tanh((k / 128 - 1) * 3.2) * .5; w.curve = cv; d.delayTime.value = .365; f.gain.value = .42; lp.type = 'lowpass'; lp.frequency.value = 2300; g.gain.value = 0; i.connect(g); g.connect(w); w.connect(lp); lp.connect(d); d.connect(f); f.connect(d); const o = this.spot('vlad').i; lp.connect(o); d.connect(o); d.connect(this.wet); } this.fx.gain.setTargetAtTime(on ? .5 : 0, t, .05); }
  /* a recorded little sound in the person's own voice; false when there is none */
  voice(who, names) {
    const S = this.s, l = names.map((n) => `${who}~${n}`).filter((k) => S.vb?.[S.vx?.l[k]?.[0]]); if (!l.length) return false; if (S.vo) return true; const k = pick(l), P = this.st.P[who] || this;
    S.clip(k).then((b) => { if (S.vo) return; const c = S.c, s = c.createBufferSource(), a = c.createAnalyser(), g = c.createGain(); a.fftSize = 512; g.gain.value = VOL.voice; s.buffer = b; s.connect(a); a.connect(g); g.connect(this.spot(who).i); P.hm = { a, d: new Float32Array(512), end: S.now + b.duration }; s.start(); }).catch(() => {}); return true;
  }
  mouth(who) { const h = this.st.P[who].hm; if (!h || this.s.now > h.end) return -1; h.a.getFloatTimeDomainData(h.d); let v = 0; for (const x of h.d) v += x * x; return Math.min(1, Math.sqrt(v / 512) * 5); }
  play(who, e) {
    const S = this.s; if (!this.bus || S.c.state != 'running') return; this.log.push(who + ':' + e.k); if (this.log.length > 60) this.log.shift(); const t = S.now, o = this.spot(who).i, k = KIND[who];
    if (e.k == 'tune') { const a = OPEN[k], m = a[e.s % a.length]; this.pluck(who, m, .8, e.c, e.g || 0); }
    if (e.k == 'check') { const a = OPEN[k]; a.forEach((m, i) => this.pluck(who, m, .55, 0, 0, i * .07)); }
    if (e.k == 'note') this.pluck(who, e.m, e.v, 0, 0, 0, e.r); if (e.k == 'chord') e.m.forEach((m, i) => this.pluck(who, m, e.v * .6, 0, 0, i * .017, e.r)); if (e.k == 'dead') { S.noise(t, .018, k == 'bs' ? 500 : 1600, 2, .12, 'bandpass', o); }
    if (e.k == 'hit') { if (e.n == 'rim') { S.noise(t, .012, 2300, 4, .7 * e.v, 'bandpass', o); S.tone(t, 1700, 1600, .014, .38 * e.v, 'triangle', o); } else if (e.n == 'sticks') { S.noise(t, .01, 2800, 6, .8 * e.v, 'bandpass', o); S.tone(t, 2050, 1850, .012, .2 * e.v, 'triangle', o); } else if (e.n == 'swell') { S.noise(t, .55, 5200, .6, .07 * e.v, 'bandpass', o); S.noise(t, .8, 3100, 3, .025 * e.v, 'bandpass', o); } else S.drum(e.n, VOL.drum * e.v, o); }
    if (e.k == 'ding') { for (const [d, m] of [[0, 88], [.11, 93]]) S.tone(t + d, hz(m), hz(m), .09, .11, 'sine', o); for (const d of [0, .2]) for (let i = 0; i < 8; i++) S.tone(t + d + i * .016, 165, 160, .007, .06, 'square', o); } if (e.k == 'type') S.noise(t, .004, 3400, 3, .1, 'bandpass', o);
    if (e.k == 'cough' && !e.i) this.own = this.voice(who, ['tuse1', 'tuse2']); if (e.k == 'cough' && !this.own) { S.noise(t, .05, 620, 1.4, .8, 'bandpass', o); S.noise(t, .04, 1500, 1.6, .3, 'bandpass', o); S.noise(t + .05, .07, 900, .8, .12, 'bandpass', o); S.tone(t, 170, 105, .05, .16, 'sawtooth', o); }
    if (e.k == 'sigh') { const c = S.c, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = S.nz; s.loop = true; f.type = 'bandpass'; f.Q.value = .9; f.frequency.setValueAtTime(1500, t); f.frequency.linearRampToValueAtTime(600, t + 1.1); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.13, t + .16); g.gain.linearRampToValueAtTime(0, t + 1.15); s.connect(f); f.connect(g); g.connect(o); s.start(t); s.stop(t + 1.2); }
    if (e.k == 'voice') this.voice(who, e.n); if (e.k == 'keys') { const w = voicing(e.c, e.sp), a = [...w.lh.slice(0, 1), ...w.rh]; this.st.playKeys(w); a.forEach((m, i) => this.keys(m, t + i * e.d, e.v, o)); } if (e.k == 'rub') { for (let i = 0; i < 5; i++) S.noise(t + i * .17 + rnd(0, .03), .035, 2600, .7, .035, 'bandpass', o); }
  }
  keys(m, t, v, o) { const c = this.s.c, f = hz(m), a = c.createOscillator(), b = c.createOscillator(), bg = c.createGain(), g = c.createGain(); a.frequency.value = f; b.frequency.value = f; bg.gain.setValueAtTime(f * .9 * v, t); bg.gain.setTargetAtTime(f * .15, t, .3); b.connect(bg); bg.connect(a.frequency); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * .16, t + .005); g.gain.setTargetAtTime(0, t + .1, .75); a.connect(g); g.connect(o); for (const x of [a, b]) { x.start(t); x.stop(t + 3.5); } }
}
/* two bars around the chords of the song they are about to play */
export function lick(id, song) {
  const C = SONGS[song].A.c, i = Math.random() * (C.length - 1) | 0, ev = []; let t = .7; const beat = rnd(.42, .52);
  for (const ch of [C[i], C[i + 1]]) {
    const r = N[root(ch)], th = minor(ch) ? 3 : 4; let b = 40 + ((r + 8) % 12); if (b > 48) b -= 12; if (b < 40) b += 12; const fr = ((r + 8) % 12) / 12;
    if (id == 'razvan-m') { const B = b - 12; for (const [q, n, v] of pick([[[0, 0, 1], [1, 7, .7], [1.5, 12, .8], [2.5, 7, .7], [3, th, .7]], [[0, 0, 1], [.75, 0, .6], [1.5, 7, .8], [2, 12, .8], [3, 10, .6]]])) ev.push({ t: t + q * beat, k: 'note', m: B + n, v, r: beat * .8, fr }); }
    else if (id == 'razvan-r' && Math.random() < .55) { const v = [b, b + 7, b + 12, b + 12 + th, b + 19]; for (const [q, w] of [[0, .9], [1, .5], [1.5, .6], [2.5, .55], [3, .7], [3.5, .4]]) ev.push({ t: t + q * beat, k: 'chord', m: q % 1 ? v.slice(2) : v, v: w, r: beat * (q == 0 ? 1 : .6), fr }); }
    else { const v = [0, 7, 12, 12 + th, 19, 12 + th, 12, 7].map((x) => b + x); v.forEach((m, j) => ev.push({ t: t + j * beat / 2, k: 'note', m, v: j ? rnd(.5, .7) : .9, r: 1.1, fr })); }
    t += 4 * beat;
  }
  return ev;
}
