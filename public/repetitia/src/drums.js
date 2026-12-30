// Andrei's seat: how the player's drumming is scored, and his version of the rehearsal.
// The recorded drums are turned down while you play, so the beat you hear is the one you keep.
import * as X from './text.js';
export const PADS = [['crash', 'Crash', 'S'], ['hat', 'Fus', 'D'], ['snare', 'Premier', 'F'], ['kick', 'Tobă mare', 'Spațiu'], ['tom', 'Tom', 'K'], ['floor', 'Cazan', 'L']];
const KEYS = { KeyS: 'crash', KeyD: 'hat', KeyF: 'snare', KeyJ: 'snare', Space: 'kick', KeyK: 'tom', KeyL: 'floor' };
const ROCK = [[0, 'kick'], [1, 'snare'], [2, 'kick'], [3, 'snare']], WANT = { A: ROCK, B: ROCK, ska: ROCK, reggae: [[1, 'kick'], [3, 'kick']] };
const SAY = { kick: 'bum', snare: 'tac' };
export function drums(E) {
  const { $, S, snd, el, wait, live, say, banter, feel, goal, ask, raf, pick, AUTO } = E, st = () => E.st;
  const pads = () => { const b = $('pads'); b.innerHTML = ''; b.className = 'dr'; for (const [n, t, k] of PADS) { const e = el('button', '', `<span>${t}</span><small>${matchMedia('(pointer:fine)').matches ? k : '&nbsp;'}</small>`); e.dataset.n = n; e.onpointerdown = (v) => { v.preventDefault(); hit(n); }; e.onclick = (v) => { if (v.detail == 0) hit(n); }; b.append(e); } E.edges(b); };
  const lane = (want, fill) => { const l = $('lane'); l.innerHTML = ''; for (let i = 0; i < 8; i++) { const w = want.find((x) => x[0] * 2 == i); l.append(el('div', fill && i > 3 ? 'fl' : '', `<i></i><span>${fill && i > 3 ? (i == 4 ? 'fill' : '♪') : w ? SAY[w[1]] : '·'}</span>`)); } };
  function hit(n) {
    const G = E.G; if (!G?.drum || !snd.c) return; snd.drum(n, n == 'hat' ? .9 : 1); st().strike(n); G.hits++; G.onHit?.(); const e = [...$('pads').children].find((x) => x.dataset.n == n); e?.classList.add('dn'); setTimeout(() => e?.classList.remove('dn'), 110);
    const P = snd.part?.P, B = G.bars; if (!P || !B) return; const p = snd.pos; let best = null; // the closest beat still waiting for this drum
    for (const b of G.bar < 0 ? [G.from] : [G.bar, G.bar + 1]) for (const w of B[b]?.w ?? []) { const d = Math.abs(p - w.t); if (!w.ok && d < w.win && (w.n == n || w.any) && (!best || d < best.d)) best = { w, d, b }; }
    if (best) { best.w.ok = 1; G.good++; mark(best.b, best.w.i, 'ok'); e?.classList.add('gd'); setTimeout(() => e?.classList.remove('gd'), 260); if (best.w.any && best.w.n != n) B[best.b].fill++; return; }
    const b = B[G.bar]; if (!b || n == 'hat') return; b.fill++; if (p - P.t[G.bar] < .4 * (P.t[G.bar + 1] - P.t[G.bar])) b.early++; if (snd.part.kind == 'reggae' && p - P.t[G.bar] < b.w[0].win && Math.random() < .6) banter(X.DL.one);
  }
  const mark = (b, i, c) => { if (b == E.G.bar) $('lane').children[i]?.classList.add(c); };
  /* what the band makes of the bar that just ended */
  function judge(i) {
    const G = E.G, b = G.bars[i], L = X.DL, h = b.w.filter((w) => w.ok).length / b.w.length, end = i % 4 == 3, f = b.fill; G.n += b.w.length;
    if (h < .5) { G.flat = 0; feel({ 'razvan-m': -.08, vlad: -.06, 'razvan-r': -.05, gion: -.04 }); if (h == 0 && !f) { if (++G.miss > 1) banter(L.miss); } else banter(L.wrong); return; } G.miss = 0;
    if (f >= 3 && end && b.early < 3) { G.fills++; G.flat = 0; G.hot = f > 9 ? G.hot + 1 : 0; feel({ gion: .1, vlad: .07, 'razvan-r': .07, 'razvan-m': f > 9 ? -.1 : .02 }); if (Math.random() < .75) { const l = pick(f > 9 ? L.hot : L.sweet); st().P[l[0]].gaze = { at: 'cam', until: st().t + 1.8 }; banter(l); } }
    else if (f >= 3) { G.rude++; G.hot++; G.flat = 0; feel({ gion: .04, 'razvan-m': -.13, vlad: -.04, 'razvan-r': -.06 }); st().P['razvan-m'].gaze = { at: 'cam', until: st().t + 1.8 }; banter(L.rude); }
    else { G.hot = 0; G.flat++; feel({ 'razvan-m': .06, vlad: .02, 'razvan-r': .03, gion: G.free && G.flat > 3 ? -.05 : .01 }); if (G.free && G.flat > 5 && Math.random() < .5) banter(L.plain); }
    if (st().live) G.v = (G.v || 3) * (1.15 + Math.min(f, 8) * .05) + 2 | 0;
  }
  function onBar(kind, b, P) {
    const G = E.G, L = X.DL, end = b % 4 == 3 && (G.free || kind != 'A'), c = P.c[b]; lane(WANT[kind], end); G.bars[b].w.forEach((w) => { if (w.ok) $('lane').children[w.i].classList.add('ok'); });
    const w = G.genre ? E.voicing(c, 1) : snd.chord(c, 1, .24); st().playKeys(w); snd.latched = { ch: c, sp: 1, bar: b }; snd.duck(b < 2 ? .5 : .06, .06); // Gion keeps the chords going
    if (kind == 'A') {
      if (b == 0) goal('Bum pe 1 și 3, tac pe 2 și 4. Tu ții trupa.'); if (b == 2) { G.free = 1; say(L.unlock).catch(() => {}); goal('La fiecare a patra măsură ai loc de un fill.'); }
      if (b == 9 && !G.liveAsked) { G.liveAsked = 1; E.askLive(L); } if (G.hot >= 3 && !G.halted && b < 13) { G.halted = 1; G.halt = 1; }
    } else { if (b == 0) goal(kind == 'reggae' ? 'Reggae: tobă mare pe 2 și 4. Pe 1, nimic.' : kind == 'ska' ? 'Bum, tac, bum, tac. Repede.' : 'Ca pe disc. Fill la a patra măsură, dacă îndrăznești.'); if (b == 5 || b == 10) banter(kind == 'B' ? L.inB[b == 5 ? 0 : 1] : L.inGenre[b == 5 ? 0 : 1 + (Math.random() * 2 | 0)]); if (b % 4 == 3) feel(G.genre ? { gion: .06, 'razvan-r': .05, vlad: .05, 'razvan-m': -.04 } : { 'razvan-m': .05 }); }
  }
  /* plays a part; resolves at its end, or 'halt' when the band stops you */
  function play(kind, from = 0) {
    const G = E.G, genre = kind == 'reggae' || kind == 'ska'; Object.assign(G, { bar: -1, from, genre, kind, hot: 0 }); st().genre = genre ? kind : null; st().lights(); $('play').hidden = false; document.activeElement?.blur?.(); snd.latched = null; lane(WANT[kind]); snd.start(kind, from); st().ty = 0; st().tp = E.baseP(); const P = snd.part.P, r = live();
    G.bars = P.c.map((_, b) => { const a = P.t[b], bt = (P.t[b + 1] - a) / 4, end = b % 4 == 3 && (kind != 'A' || b > 2); return { fill: 0, early: 0, w: WANT[kind].map(([k, n]) => ({ t: a + k * bt, n, i: k * 2, win: Math.min(.17, bt * .34), any: end && k > 1 })) }; });
    return new Promise((ok, no) => { const f = () => {
      if (!r()) return no(E.gone()); if (G.halt) { G.halt = 0; return ok('halt'); } if (!snd.part) return ok('stop'); const p = snd.pos; let b = -1; while (b + 1 < P.c.length && P.t[b + 1] <= p) b++; if (b < from) b = -1; // the count-in
      if (b != G.bar) { if (G.bar >= from) judge(G.bar); G.bar = b; if (b >= 0) onBar(kind, b, P); }
      if (b >= 0) { const k = Math.min(7, (p - P.t[b]) / (P.t[b + 1] - P.t[b]) * 8 | 0); if (k != G.cell) { G.cell = k; [...$('lane').children].forEach((c, i) => c.classList.toggle('cur', i == k)); if (AUTO && b % 4 == 3 && k > 3 && G.free) ['tom', 'tom', 'floor', 'crash'].slice(k - 4, k - 3).forEach(hit); } for (const w of G.bars[b].w) { if (!w.ok && !w.bad && p > w.t + w.win) { w.bad = 1; mark(b, w.i, 'no'); } if (AUTO && !w.ok && p >= w.t && p < w.t + w.win) hit(w.any ? 'floor' : w.n); } }
      if (p > P.t[P.c.length] + .02) { judge(G.bar); G.bar = -1; G.bars = null; snd.drum('kick'); snd.drum('crash', .8); st().strike('crash'); st().playKeys(snd.chord(P.c[0], 1, .4)); snd.stop(1.2); setTimeout(() => st().playKeys(null), 1500); return ok('end'); } raf(f);
    }; f(); });
  }
  async function chapter() {
    const G = E.G, L = X.DL; await E.arrive(); G.drum = 1; G.hits = 0; pads(); lane(ROCK); $('spice').hidden = true; $('play').hidden = false; goal(matchMedia('(pointer:fine)').matches ? 'Încălzire: lovește tobele cu mouse-ul sau cu tastele S D F K L și Spațiu.' : 'Încălzire: atinge butoanele sau chiar tobele.');
    const r = live(); if (AUTO) (async () => { for (const n of ['kick', 'snare', 'tom', 'floor', 'crash', 'hat']) { await wait(300); hit(n); } })().catch(() => {});
    await new Promise((ok, no) => { G.onHit = () => { if (!r()) return no(E.gone()); if (G.hits > 5) ok(); }; }); G.onHit = null; await wait(500); await say(L.warm); $('play').hidden = true; await ask([['go', 'Gata, trei, patru!']]); $('moods').style.visibility = ''; st().bored = false;
    let res = await play('A');
    if (res == 'halt') { const at = G.bar - (G.bar % 4); snd.stop(.3, true); G.bars = null; st().playKeys(null); $('ask').hidden = true; st().stare = st().t + 9; feel({ 'razvan-m': -.1, gion: .08 }); goal('…'); await wait(1300); for (const l of L.halt) await say(l); res = await play('A', at); }
    $('play').hidden = true; $('ask').hidden = true; await wait(1100); goal('Prea tare?'); for (const l of L.loud) await say(l);
    const q = await ask([['prosop', 'Bine, pun un prosop pe premier', 'doar azi'], ['tare', 'Tobele au un singur volum', 'e principiu']]); snd.brush = q == 'prosop'; feel(q == 'prosop' ? { 'razvan-m': .18, vlad: .04, gion: -.03 } : { 'razvan-m': -.08, gion: .06 }); snd.drum('snare'); st().strike('snare'); await wait(500); for (const l of L[q]) await say(l); goal('Cum o mai trageți o dată?');
    const g = await ask([['reggae', 'O trag în reggae', 'Gion abia așteaptă'], ['ska', 'Ska, mai repede', 'trompeta e deja scoasă'], ['B', 'La fel, ca pe disc', 'varianta sigură']]); G.genreSel = g; for (const l of L[g]) await say(l); feel(g == 'B' ? { 'razvan-m': .25, gion: -.15 } : { gion: .2, 'razvan-r': .2, vlad: .15, 'razvan-m': -.15 });
    await play(g); $('play').hidden = true; await wait(1700);
  }
  const key = (e) => { const G = E.G; if (!G?.drum || $('play').hidden) return false; const n = KEYS[e.code] || PADS[+e.key - 1]?.[0]; if (!n) return false; e.preventDefault(); if (!e.repeat) hit(n); return true; };
  return { hit, chapter, key };
}
