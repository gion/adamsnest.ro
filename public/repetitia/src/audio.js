// Real stems from the two songs + synthesized Rhodes, organ, drums and bass for the genre switch.
import { moan } from './trompeta.js';
import SONGS from './songs.js';
export { SONGS };
export const N = { C: 0, 'C#': 1, D: 2, Eb: 3, E: 4, F: 5, 'F#': 6, G: 7, Ab: 8, A: 9, Bb: 10, B: 11 };
const PRETTY = { Eb: 'E♭', Ab: 'A♭', Bb: 'B♭', 'F#': 'F♯', 'C#': 'C♯' };
export const root = (c) => c.replace(/m$/, ''), minor = (c) => /m$/.test(c);
/* spice 0..4 = triad, 7, 9, 11, 13 */
export function voicing(ch, sp) {
  const r = N[root(ch)], dom = /^(G|D)$/.test(ch), iv = minor(ch) ? [[0, 3, 7], [3, 7, 10], [3, 7, 10, 14], [3, 10, 14, 17], [3, 10, 14, 17, 21]][sp] : dom ? [[0, 4, 7], [4, 7, 10], [4, 10, 14], [5, 10, 14, 19], [4, 10, 14, 21]][sp] : [[0, 4, 7], [4, 7, 11], [4, 7, 11, 14], [4, 11, 14, 18], [4, 10, 14, 18, 21]][sp];
  const rh = iv.map((i) => { let m = 60 + r + i; while (m > 76) m -= 12; while (m < 57) m += 12; return m; }).sort((a, b) => a - b); let b = 36 + r; if (b < 40) b += 12; return { lh: [b, sp < 2 ? b + 12 : b + 7], rh: [...new Set(rh)] };
}
export function chordName(ch, sp) { const r = PRETTY[root(ch)] || root(ch), dom = /^(G|D)$/.test(ch); return r + (minor(ch) ? ['m', 'm7', 'm9', 'm11', 'm13'] : dom ? ['', '7', '9', '9sus4', '13'] : ['', 'maj7', 'maj9', 'maj7♯11', '13♯11'])[sp]; }
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const off = (k) => k == 'reggae' || k == 'ska', BAND = .27; // synthesized band, level-matched to the stems
export const vid = (who, t) => { let a = 5381; for (const c of t) a = (a * 33 ^ c.codePointAt(0)) >>> 0; return who + '-' + a.toString(36); };
export class Sound {
  constructor() { this.buf = {}; this.part = null; this.held = []; this.lv = {}; }
  init() {
    if (this.c) return this.c.resume(); const c = this.c = new (window.AudioContext || webkitAudioContext)({ latencyHint: 'interactive' }); try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) {}
    const cp = c.createDynamicsCompressor(); cp.threshold.value = -12; cp.ratio.value = 4; cp.attack.value = .005; this.out = c.createGain(); this.out.gain.value = .9; this.out.connect(cp); this.mus = c.createGain(); this.mus.connect(this.out); cp.connect(c.destination); this.cp = cp;
    const n = c.sampleRate * 1.1, ir = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2) * .5; } this.rv = c.createConvolver(); this.rv.buffer = ir; const w = c.createGain(); w.gain.value = .22; this.rv.connect(w); w.connect(this.out);
    const nz = this.nz = c.createBuffer(1, c.sampleRate, c.sampleRate), z = nz.getChannelData(0); for (let i = 0; i < z.length; i++) z[i] = Math.random() * 2 - 1;
    this.keys = c.createGain(); this.keys.gain.value = .5; const tr = c.createStereoPanner(), lf = c.createOscillator(), lg = c.createGain(); lf.frequency.value = 4.6; lg.gain.value = .35; lf.connect(lg); lg.connect(tr.pan); lf.start(); this.keys.connect(tr); tr.connect(this.out); tr.connect(this.rv);
    this.newBand(); return c.resume();
  }
  /* what the first round needs; the later parts follow in the background, and until one is here start() uses the first part instead */
  async load(song) {
    const st = ['drums', 'bass', 'guitar', 'vocals'], get = (k) => (this.got ??= {})[k] ??= (this.early?.[k] || this.bytes(`audio/${k}.mp3`)).then((b) => this.c.decodeAudioData(b)).then((b) => { this.buf[k] = b; if (this.early) delete this.early[k]; }).catch((e) => { delete this.got[k]; if (this.early) delete this.early[k]; throw e; });
    await Promise.all([...new Set([...st.map((n) => `${song}-${n}`), 'viktoria-drums', 'mai-mult-drums'])].map(get)); this.song = song; (async () => { for (const n of [...st.map((s) => s + '-b'), 'vocals-reggae', 'vocals-ska']) await get(`${song}-${n}`); })().catch(() => {});
  }
  /* the drums are cut from both songs whichever is played, so they can come before the choice */
  loadEarly() { this.early ??= {}; for (const k of ['viktoria-drums', 'mai-mult-drums']) if (!this.buf[k] && !this.early[k]) { const b = (this.early[k] = this.bytes(`audio/${k}.mp3`)); b.catch(() => delete this.early[k]); } }
  get now() { return this.c.currentTime; }
  get pos() { return this.part ? this.now - this.t0 : -9; }
  /* start a part at bar `from`, after one bar of sticks */
  start(kind, from = 0) {
    this.stop(.02); const P = SONGS[this.song][kind], c = this.c, bar = P.t[from + 1] - P.t[from], bt = bar / 4, t = this.now + .15, S = this.part = { kind, P, src: [], done: from - 1, gains: {} };
    for (let i = 0; i < 4; i++) this.stick(t + i * bt); this.t0 = t + bar - P.t[from]; const g = kind == 'reggae' || kind == 'ska';
    for (const n of g ? ['vocals'] : ['drums', 'bass', 'guitar', 'vocals']) {
      const b = this.buf[`${this.song}-${n}${g ? '-' + kind : kind == 'B' ? '-b' : ''}`] || this.buf[`${this.song}-${n}`], s = c.createBufferSource(), a = c.createAnalyser(), v = c.createGain(); s.buffer = b; a.fftSize = 512; v.gain.value = { drums: 2.1, bass: 2.6, guitar: 2.3, vocals: 2.5 }[n] * (g ? 1.0 : 1); const pn = c.createStereoPanner(); s.connect(v); v.connect(a); v.connect(pn); pn.connect(this.mus); if (g) v.connect(this.rv); (S.pan ??= {})[n] = pn; (S.base ??= {})[n] = v.gain.value; s.start(this.t0 + P.t[from], P.t[from]); S.src.push(s); S.gains[n] = v; this.lv[n] = { a, d: new Float32Array(512), v: 0 };
    }
    if (g) this.tm = setInterval(() => this.ahead(), 50);
  }
  /* walking around: each stem gets louder near its player and sits on the right side of the head */
  place(x, z, yaw, at) { const S = this.part; if (!S?.base) return; const t = this.now; for (const n in S.base) { const p = at[n]; if (!p) continue; const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz); S.gains[n].gain.setTargetAtTime(S.base[n] * Math.min(1.35, Math.max(.3, 2.1 / (.75 + d))), t, .08); S.pan[n].pan.setTargetAtTime(Math.max(-.8, Math.min(.8, (dx * Math.cos(yaw) - dz * Math.sin(yaw)) / (d + .8))), t, .08); } }
  /* how loud the recorded (or synthesized) drums are: when the player holds the sticks, the groove is theirs to keep */
  duck(v, f = .03, n = 'drums') { const S = this.part; if (!S) return; const t = this.now; S.gains[n]?.gain.setTargetAtTime(S.base[n] * v, t, f); if (n == 'drums') this.dk.gain.setTargetAtTime(v, t, f); }
  /* one-shots cut at run time from the band's own drum tracks; toms and hat are synthesized */
  drum(n, v = 1, O = this.out) {
    if (!this.c) return; const t = this.now, cut = { kick: ['viktoria-drums', 2.268, .34, 1.5], snare: ['viktoria-drums', 5.06, .25, 2], crash: ['mai-mult-drums', 0, 1.7, 2] }[n]; if (n == 'tom') { this.tone(t, 215, 128, .13, .5 * v, 'sine', O); this.noise(t, .02, 900, .8, .2 * v, 'bandpass', O); this.noise(t, .05, 320, 1, .12 * v, 'bandpass', this.rv); } if (n == 'floor') { this.tone(t, 128, 74, .2, .62 * v, 'sine', O); this.noise(t, .02, 600, .8, .2 * v, 'bandpass', O); this.noise(t, .07, 200, 1, .14 * v, 'bandpass', this.rv); } if (n == 'hat') this.noise(t, .03, 7500, .8, .1 * v, 'highpass', O);
    if (!cut || !this.buf[cut[0]]) return; let [k, at, d, g] = cut; if (this.brush && n != 'kick') g *= .7; if (n == 'crash') at = SONGS['mai-mult'].A.t[13] - .012; const c = this.c, s = c.createBufferSource(), a = c.createGain(); s.buffer = this.buf[k]; a.gain.setValueAtTime(g * v, t); a.gain.setValueAtTime(g * v, t + d * .55); a.gain.linearRampToValueAtTime(0, t + d); s.connect(a); if (this.brush && n != 'kick') { const q = c.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = 2600; a.connect(q); q.connect(O); } else a.connect(O); s.start(t, at, d + .02);
  }
  /* sticks on things that are not drums */
  knock(k) { const t = this.now, O = this.out, n = (d, f, q, v, y = 'bandpass') => this.noise(t, d, f, q, v, y, O), o = (a, b, d, v, y = 'sine') => this.tone(t, a, b, d, v, y, O); if (k == 'soft') { n(.03, 260, 1, .5, 'lowpass'); o(95, 70, .05, .3); } if (k == 'wood') { n(.012, 1500, 3, .5); o(520, 430, .035, .35, 'triangle'); } if (k == 'box') { n(.015, 700, 2, .5); o(170, 120, .09, .5); n(.12, 3200, 8, .05); } if (k == 'foam') n(.02, 180, 1, .16, 'lowpass'); if (k == 'metal') { n(.01, 4200, 4, .35); for (const f of [1240, 1890, 2710]) o(f, f, .11, .08, 'triangle'); } if (k == 'keys') { n(.012, 1200, 2, .5); this.rhodes(61, t, .4); this.rhodes(62, t, .4); } }
  /* Spoken lines come in packs (tools/voci.mjs): the common one and one for each member. Fetching starts with the page, before there is any
     sound; a line is unpacked only when somebody says it. Without the packs the game stays with text only. */
  loadVoices(who) { this.vi ??= this.bytes('voci/index.json', { cache: 'no-cache' }).then((b) => (this.vx = JSON.parse(new TextDecoder().decode(b)))).catch(() => { this.vi = null; }); return this.vi.then(() => this.vx && Promise.all(['comun', who].map((p) => this.pack(p)))); }
  /* whatever is left, one at a time, once the player's own lines are here */
  async restVoices() { await this.vi; for (const p in this.vx?.packs || {}) await this.pack(p); }
  pack(p) { const P = (this.vp ??= {}), n = this.vx.packs[p]; return (P[p] ??= this.bytes('voci/' + n).then((b) => { (this.vb ??= {})[p] = b; }).catch(() => { P[p] = null; })); }
  /* the file, trying again when the connection stumbles */
  async bytes(url, o) { for (let k = 0; ; k++) { try { const r = await fetch(url, o); if (!r.ok) throw new Error(url + ' ' + r.status); return await r.arrayBuffer(); } catch (e) { if (k > 2) throw e; await new Promise((ok) => setTimeout(ok, 400 * 3 ** k)); } } }
  /* one line: from its pack, or straight from the server when the pack is still on its way */
  async clip(id) {
    const [p, at, n] = this.vx.l[id]; let b = this.vb?.[p]; if (b) b = b.slice(at, at + n); else { const r = await fetch('voci/' + this.vx.packs[p], { cache: 'no-store', headers: { Range: `bytes=${at}-${at + n - 1}` } }); if (!r.ok) throw new Error('voce'); b = await r.arrayBuffer(); if (r.status == 200) b = b.slice(at, at + n); }
    return this.c.decodeAudioData(b);
  }
  speak(who, text) {
    this.hush(); const id = vid(who, text), e = this.vx?.l[id]; if (!e || !this.c) return 0; if (this.c.state != 'running') { if (!document.hidden) this.c.resume(); return 0; }
    const c = this.c, s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(), a = c.createAnalyser(), w = c.createGain(), d = e[3] / 1000, t0 = this.now; a.fftSize = 512; w.gain.value = .5; s.connect(g); g.connect(a); g.connect(p); p.connect(this.out); p.connect(w); w.connect(this.rv);
    const V = (this.vo = { who, s, g, p, a, d: new Float32Array(512), v: 0, end: t0 + d }), over = () => { if (this.vo == V) { this.vo = null; this.mus.gain.setTargetAtTime(1, this.now, .2); } }; this.mus.gain.setTargetAtTime(.5, t0, .06); s.onended = over;
    this.clip(id).then((b) => { if (this.vo != V) return; if (this.now - t0 > 1.2) return over(); s.buffer = b; V.on = 1; V.end = this.now + b.duration; s.start(); }).catch(over); return d; // too late is worse than silent
  }
  hush() { const V = this.vo; if (!V) return; this.vo = null; const t = this.now; V.g.gain.setTargetAtTime(0, t, .02); if (V.on) V.s.stop(t + .12); this.mus.gain.setTargetAtTime(1, t, .2); }
  voiceAt(gain, pan) { const V = this.vo; if (!V) return; const t = this.now; V.g.gain.setTargetAtTime(gain, t, .06); V.p.pan.setTargetAtTime(pan, t, .06); }
  mouth(who) { const V = this.vo; if (!V || V.who != who) return -1; V.a.getFloatTimeDomainData(V.d); let s = 0; for (const x of V.d) s += x * x; const v = Math.min(1, Math.sqrt(s / 512) * 5); return (V.v += (v - V.v) * .5); }
  step() { if (this.c) { const t = this.now; this.noise(t, .018, 240 + Math.random() * 90, .8, .16, 'lowpass', this.out); this.noise(t + .05, .01, 900, 1, .02, 'bandpass', this.out); } }
  crashHit() { const t = this.now; this.noise(t, .55, 4200, .5, .16, 'highpass', this.out); this.noise(t, .25, 1100, .8, .07, 'bandpass', this.out); }
  /* the trumpet in the room; `can` = Răzvan R., everybody else only makes it suffer. Returns how long it lasts */
  blow(can) {
    const c = this.c, t = this.now, o = c.createGain(), w = c.createGain(); o.gain.value = can ? 5 : .62; w.gain.value = .3; o.connect(this.out); o.connect(w); w.connect(this.rv); if (can) { let q = t; for (const [n, d] of [[67, .12], [72, .12], [76, .12], [79, .5]]) { this.horn([n], q, d, o); q += d + .05; } return 1.2; }
    const d = moan(c.sampleRate), b = c.createBuffer(1, d.length, c.sampleRate), s = c.createBufferSource(); b.copyToChannel(d, 0); s.buffer = b; s.connect(o); s.start(t); (this.wind = s).onended = () => (this.wind = null); return b.duration;
  }
  key() { if (!this.c) return; const t = this.now; this.noise(t, .008, 1900 + Math.random() * 900, 2, .22, 'bandpass', this.out); }
  /* a phone vibrating on a table */
  buzz() { if (!this.c) return; const t = this.now; for (const d of [0, .26]) for (let i = 0; i < 9; i++) { this.tone(t + d + i * .021, 158, 150, .009, .2, 'square', this.out); this.noise(t + d + i * .021, .006, 420, 1, .12, 'lowpass', this.out); } }
  latch() { if (!this.c) return; const t = this.now; this.noise(t, .01, 2600, 4, .4, 'bandpass', this.out); this.noise(t + .06, .02, 700, 2, .4, 'bandpass', this.out); }
  /* 0 = behind a closed door, 1 = in the room */
  muffle(k) { if (!this.c) return; if (k >= 1) { if (this.mf) { this.cp.disconnect(this.mf); this.mf.disconnect(); this.mf = null; this.cp.connect(this.c.destination); } return; } if (!this.mf) { const f = (this.mf = this.c.createBiquadFilter()); f.type = 'lowpass'; f.frequency.value = 320; this.cp.disconnect(this.c.destination); this.cp.connect(f); f.connect(this.c.destination); } this.mf.frequency.setTargetAtTime(320 * 45 ** k, this.now, .03); }
  /* in which eighths of each bar somebody sings, read from the recorded voice */
  sung(kind) { const k = `${this.song}-vocals${off(kind) ? '-' + kind : kind == 'B' ? '-b' : ''}`; if ((this.sg ??= {})[k]) return this.sg[k]; const d = this.buf[k].getChannelData(0), sr = this.c.sampleRate, P = SONGS[this.song][kind], R = P.c.map((_, b) => Array.from({ length: 8 }, (_, i) => { const w = (P.t[b + 1] - P.t[b]) / 8, a = (P.t[b] + i * w) * sr | 0, e = Math.min(d.length, a + w * sr | 0); let s = 0; for (let q = a; q < e; q += 4) s += d[q] * d[q]; return Math.sqrt(s / Math.max(1, (e - a) / 4)); })), m = R.flat().sort((a, b) => a - b), top = m[m.length * .9 | 0], F = R.flat().map((v) => v > top * .22); for (let i = 1; i < F.length - 1; i++) if (!F[i] && F[i - 1] && F[i + 1]) F[i] = true; for (let i = 1; i < F.length - 1; i++) if (F[i] && !F[i - 1] && !F[i + 1]) F[i] = false; return (this.sg[k] = R.map((_, b) => F.slice(b * 8, b * 8 + 8))); }
  /* the surface noise of a record */
  vinyl(on) { const t = this.now; if (!this.vg) { const c = this.c, sr = c.sampleRate, b = c.createBuffer(1, sr * 5, sr), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l += ((Math.random() * 2 - 1) - l) * .2; d[i] = l * .035; } for (let n = 0; n < 60; n++) { const a = Math.random() * (d.length - 400) | 0, v = .15 + Math.random() ** 4 * .8, q = 4 + Math.random() * 20; for (let i = 0; i < 200; i++) d[a + i] += v * (Math.random() * 2 - 1) * Math.exp(-i / q); } const s = c.createBufferSource(), g = (this.vg = c.createGain()); s.buffer = b; s.loop = true; g.gain.value = 0; s.connect(g); g.connect(this.out); s.start(); } this.vg.gain.setTargetAtTime(on ? .22 : 0, t, .25); }
  /* a phone on the floor of somebody else's rehearsal */
  ring(g, pan) { const c = this.c, t = this.now, o = c.createGain(), p = c.createStereoPanner(); o.gain.value = g; p.pan.value = pan; o.connect(p); p.connect(this.out); for (const [d, m] of [[0, 82], [.16, 86], [.32, 89], [.48, 94]]) this.tone(t + d, hz(m), hz(m), .1, .2, 'sine', o); for (const d of [0, .7]) for (let i = 0; i < 14; i++) this.tone(t + d + i * .02, 165, 160, .008, .1, 'square', o); setTimeout(() => o.disconnect(), 3000); }
  hum() { const t = this.now; this.noise(t, .02, 300, 1, .3, 'lowpass', this.out); this.tone(t + .1, 55, 55, .5, .16, 'triangle', this.out); this.tone(t + .1, 82.4, 82.4, .35, .09, 'sine', this.out); }
  level(n) { const l = this.lv[n]; if (!l || !this.part) return 0; l.a.getFloatTimeDomainData(l.d); let s = 0; for (const x of l.d) s += x * x; const v = Math.min(1, Math.sqrt(s / 512) * 7); return (l.v += (v - l.v) * (v > l.v ? .6 : .2)); }
  stop(f = .15, tape = false) {
    clearInterval(this.tm); this.release(f); const S = this.part; if (!S) return; this.part = null; const t = this.now; for (const s of S.src) { if (tape) s.playbackRate.setTargetAtTime(.02, t, .12); try { s.stop(t + (tape ? .7 : f + .05)); } catch (e) {} } for (const k in S.gains) S.gains[k].gain.setTargetAtTime(0, t + (tape ? .35 : 0), f / 3 + .01); this.band.gain.cancelScheduledValues(t); this.band.gain.setTargetAtTime(0, t, .05); this.newBand();
  }
  newBand() { const c = this.c; this.band = c.createGain(); this.band.gain.value = BAND; this.band.connect(this.mus); this.band.connect(this.rv); this.dk = c.createGain(); this.dk.connect(this.band); }
  env(g, t, a, p, d) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(p, t + a); g.gain.setTargetAtTime(0, t + a, d); }
  /* the synth Răzvan M. keeps asking for: two detuned saws through a closing filter */
  synth(m, t, v = .5) { const c = this.c, g = c.createGain(), q = c.createBiquadFilter(), f = hz(m), p = v * .2; q.type = 'lowpass'; q.Q.value = 3; q.frequency.setValueAtTime(Math.min(9000, f * 9), t); q.frequency.setTargetAtTime(f * 2.6, t, .35); for (const d of [-7, 7]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d; o.connect(q); o.start(t); o.stop(t + 5); } q.connect(g); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(p, t + .03); g.gain.setTargetAtTime(p * .7, t + .05, .6); g.gain.setTargetAtTime(0, t + 2.6, .5); g.connect(this.keys); return g; }
  rhodes(m, t, v = .5) {
    const c = this.c, f = hz(m), o = c.createOscillator(), md = c.createOscillator(), mg = c.createGain(), tn = c.createOscillator(), tg = c.createGain(), g = c.createGain(); o.frequency.value = f; md.frequency.value = f; mg.gain.setValueAtTime(f * 1.1 * v, t); mg.gain.setTargetAtTime(f * .18, t, .35); md.connect(mg); mg.connect(o.frequency); tn.frequency.value = f * 7.02; this.env(tg, t, .001, .05 * v, .05); tn.connect(tg); tg.connect(g); o.connect(g); const p = v * .3 * (m < 52 ? 1.25 : 1); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(p, t + .004); g.gain.setTargetAtTime(p * .35, t + .004, .5); g.gain.setTargetAtTime(0, t + 1.5, .9); g.connect(this.keys); for (const x of [o, md, tn]) { x.start(t); x.stop(t + 5); } return g;
  }
  chord(ch, sp, v = .6) { this.release(.08); const w = voicing(ch, sp), t = this.now + .002; this.held = [...w.lh, ...w.rh].map((m, i) => this[this.tone_ || 'rhodes'](m, t + i * .006, v)); return w; }
  release(f = .1) { if (!this.c) return; const t = this.now; for (const g of this.held) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, f); } this.held = []; }
  noise(t, d, f, q, v, type = 'highpass', to = this.band) { const c = this.c, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.nz; b.type = type; b.frequency.value = f; b.Q.value = q; this.env(g, t, .001, v, d); s.connect(b); b.connect(g); g.connect(to); s.start(t, Math.random() * .5, d * 8); }
  tone(t, f0, f1, d, v, type = 'sine', to = this.band) { const c = this.c, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + .06); this.env(g, t, .002, v, d); o.connect(g); g.connect(to); o.start(t); o.stop(t + d * 8); }
  stick(t) { this.noise(t, .012, 2600, 5, .7, 'bandpass', this.out); this.tone(t, 1900, 1700, .012, .22, 'triangle', this.out); }
  kick(t, v = .9) { this.tone(t, 130, 48, .11, v, 'sine', this.dk); this.noise(t, .006, 1800, 1, .18, 'lowpass', this.dk); }
  rim(t) { this.tone(t, 1750, 1650, .014, .35, 'triangle', this.dk); this.noise(t, .02, 2300, 3, .3, 'bandpass', this.dk); }
  snare(t, v = .5) { this.tone(t, 230, 175, .05, .35 * v, 'triangle', this.dk); this.noise(t, .055, 1500, .6, .55 * v, 'highpass', this.dk); }
  hat(t, v = .16, d = .018) { this.noise(t, d, 7500, .8, v); }
  bassN(m, t, d) { if (this.noBass) return; const c = this.c, o = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); o.type = 'triangle'; o2.type = 'sine'; o.frequency.value = o2.frequency.value = hz(m); f.type = 'lowpass'; f.frequency.setValueAtTime(700, t); f.frequency.setTargetAtTime(240, t, .08); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.5, t + .008); g.gain.setTargetAtTime(.0, t + d, .03); o.connect(f); o2.connect(f); f.connect(g); g.connect(this.band); for (const x of [o, o2]) { x.start(t); x.stop(t + d + .3); } }
  organ(ms, t, d, v) { const c = this.c; for (const m of ms) { const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.setTargetAtTime(0, t + d, .018); g.connect(this.keys); for (const [k, a] of [[1, .5], [2, .32], [3, .16], [4, .1]]) { const o = c.createOscillator(), q = c.createGain(); o.frequency.value = hz(m) * k * (1 + (k - 2) * .0006); q.gain.value = a; o.connect(q); q.connect(g); o.start(t); o.stop(t + d + .15); } } }
  horn(ms, t, d, to = this.band) { const c = this.c, f = c.createBiquadFilter(), g = c.createGain(); f.type = 'lowpass'; f.Q.value = 1; f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(3200, t + .05); f.frequency.setTargetAtTime(1400, t + .06, .1); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.09, t + .025); g.gain.setTargetAtTime(0, t + d, .03); f.connect(g); g.connect(to); for (const m of ms) for (const k of [-4, 5]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = k; o.connect(f); o.start(t); o.stop(t + d + .3); } }
  /* band for reggae and ska, scheduled a little ahead; `latched` is what the player holds */
  ahead() {
    const S = this.part; if (!S) return; const { P, kind } = S, T0 = this.t0, lim = this.now + .16; S.ev ??= (() => { const e = []; for (let i = 0; i < P.c.length; i++) for (let s = 0; s < 8; s++) e.push([P.t[i] + (P.t[i + 1] - P.t[i]) * s / 8, i, s]); return e; })(); S.ei ??= 0;
    while (S.ei < S.ev.length && T0 + S.ev[S.ei][0] < lim) {
      const [x, i, s] = S.ev[S.ei++], t = T0 + x, b = (P.t[i + 1] - P.t[i]) / 4; if (t < this.now) continue; const ch = P.c[i], r = N[root(ch)], th = minor(ch) ? 3 : 4; let B = 33 + ((r + 3) % 12); if (B > 41) B -= 12;
      const sw = s % 2 ? b * .06 : 0;
      if (kind == 'reggae') { this.hat(t + sw, s % 2 ? .13 : .2); if (s == 2 || s == 6) { this.kick(t); this.rim(t); } if (i % 4 == 3 && s == 7) this.snare(t, .5); const q = { 0: [0, .8], 3: [0, .4], 4: [th, .4], 5: [7, .45], 7: [12, .3] }[s]; if (q) this.bassN(B + q[0], t, q[1] * b); }
      else { if (s % 4 == 0) this.kick(t, .8); if (s % 4 == 2) this.snare(t, .75); this.hat(t, s % 2 ? .24 : .1, s % 2 ? .03 : .012); if (s % 2 == 0) this.bassN(B + [0, th, 7, 9][s / 2], t, b * .8); if (i % 4 == 3 && (s == 3 || s == 5 || s == 6)) this.horn([60 + r, 64 + r + th - 4, 67 + r].map((m) => (m > 74 ? m - 12 : m)), t, s == 6 ? .28 : .1); }
      const l = this.latched; if (s % 2 && l && l.bar >= i - 1) { const w = voicing(l.ch, l.sp); this.organ(w.rh, t + sw, b * (kind == 'reggae' ? .22 : .16), .15); this.noise(t + sw, .02, 2100, 1.2, .1, 'bandpass'); (this.skank ||= []).push(t); }
    }
  }
}
