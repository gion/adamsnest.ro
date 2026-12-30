// Vlad's seat: picking the chords apart one string at a time, a solo at the end of every phrase, and a phone that wants to film it all.
// Whatever string you touch is a note of the chord being played, so nothing you do is out of key, only out of place.
import * as X from './text.js';
import { N, root, minor } from './audio.js';
const KEYS = { KeyA: 0, KeyS: 1, KeyD: 2, KeyF: 3, KeyJ: 0, KeyK: 1, KeyL: 2, Semicolon: 3 }, NOTE = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const PICK = [[0, 1, 2, 3], [0, 2, 1, 3], [0, 1, 3, 2]]; // one string per beat; the pattern turns a little every phrase
export function lead(E) {
  const { $, S, snd, el, wait, live, say, banter, feel, goal, ask, raf, pick, AUTO } = E, st = () => E.st, fine = matchMedia('(pointer:fine)').matches;
  /* the four strings for a chord: bass, octave, third, fifth */
  const notes = (ch) => { const r = N[root(ch)]; let b = 40 + ((r + 8) % 12); if (b > 48) b -= 12; if (b < 40) b += 12; return [b, b + 12, b + 12 + (minor(ch) ? 3 : 4), b + 19]; };
  const chord = () => { const G = E.G, P = snd.part?.P; return P ? P.c[Math.max(G.from || 0, Math.min(P.c.length - 1, G.bar))] : 'Am'; };
  const names = () => { const n = notes(chord()); [...$('pads').children].forEach((e, i) => (e.lastChild.textContent = NOTE[n[i] % 12])); };
  const pads = () => { const b = $('pads'); b.innerHTML = ''; b.className = ''; for (let i = 0; i < 4; i++) { const e = el('button', '', `<span>${i + 1}</span><small></small>`); e.setAttribute('aria-label', 'Coarda ' + (i + 1)); e.onpointerdown = (v) => { v.preventDefault(); hit(i); }; e.onclick = (v) => { if (v.detail == 0) hit(i); }; b.append(e); } E.edges(b); names(); };
  const want = (kind, b) => (kind == 'reggae' || kind == 'ska' ? [1, 3, 5, 7].map((i) => ({ i, any: 1, s: 'ța' })) : PICK[(b >> 2) % 3].map((n, k) => ({ i: k * 2, n, s: n + 1 })));
  const solo = (kind, b) => b % 4 == 3 && (kind != 'A' || b > 2);
  const lane = (w, so) => { const l = $('lane'); l.innerHTML = ''; for (let i = 0; i < 8; i++) { const x = w.find((q) => q.i == i), f = so && i > 3; l.append(el('div', f ? 'fl' : '', `<i></i><span>${f ? (i == 4 ? 'solo' : '♪') : x ? x.s : '·'}</span>`)); } };
  const mark = (b, i, c) => { if (b == E.G.bar) $('lane').children[i]?.classList.add(c); };
  function hit(i) {
    const G = E.G; if (!G?.gtr || G.film || !snd.c) return; const c = chord(), n = notes(c), genre = snd.part && G.genre;
    if (genre) [n[1], n[2], n[3], n[1] + 12].slice(i ? 1 : 0, i ? 4 : 3).forEach((m, k) => E.idle.pluck('vlad', m + (i == 3 ? 12 : 0), 1.1, 0, 0, k * .008, .09)); else E.idle.pluck('vlad', n[i] + (G.bar >= 0 && solo(G.kind, G.bar) && G.half ? 12 : 0), i ? 2.1 : 2.3);
    st().pickString(i); G.hits++; G.onHit?.(); const e = $('pads').children[i]; e?.classList.add('dn'); setTimeout(() => e?.classList.remove('dn'), 110);
    const P = snd.part?.P, B = G.bars; if (!P || !B) return; const p = snd.pos; let best = null;
    for (const b of G.bar < 0 ? [G.from] : [G.bar, G.bar + 1]) for (const w of B[b]?.w ?? []) { const d = Math.abs(p - w.t); if (!w.ok && d < w.win && (w.n == i || w.any) && (!best || d < best.d)) best = { w, d, b }; }
    if (best) { best.w.ok = 1; G.good++; mark(best.b, best.w.i, 'ok'); e?.classList.add('gd'); setTimeout(() => e?.classList.remove('gd'), 260); if (best.w.free) B[best.b].fill++; return; }
    const b = B[G.bar]; if (!b) return; b.fill++; if (p - P.t[G.bar] < .4 * (P.t[G.bar + 1] - P.t[G.bar])) b.early++;
  }
  /* what the band makes of the bar that just ended */
  function judge(i) {
    const G = E.G, b = G.bars[i], L = X.VL, h = b.w.filter((w) => w.ok).length / b.w.length, end = solo(G.kind, i), f = b.fill; G.n += b.w.length;
    if (h < .5) { G.flat = 0; feel({ 'razvan-m': -.07, andrei: -.05, 'razvan-r': -.05, gion: -.04 }); if (b.film) { G.filmed++; if (++G.miss > 1) banter(L.film); } else if (h == 0 && !f) { if (++G.miss > 1) banter(L.miss); } else banter(L.wrong); return; } G.miss = 0;
    if (f >= 3 && end && b.early < 3) { G.fills++; G.flat = 0; G.hot = f > 9 ? G.hot + 1 : 0; feel({ gion: .08, andrei: .08, 'razvan-r': .07, 'razvan-m': f > 9 ? -.1 : .02 }); if (Math.random() < .75) { const l = pick(f > 9 ? L.hot : L.sweet); st().P[l[0]].gaze = { at: 'cam', until: st().t + 1.8 }; banter(l); } }
    else if (f >= 4) { G.rude++; G.hot++; G.flat = 0; feel({ andrei: .03, 'razvan-m': -.12, gion: -.03, 'razvan-r': -.07 }); st().P['razvan-r'].gaze = { at: 'cam', until: st().t + 1.8 }; banter(L.rude); }
    else { G.hot = 0; G.flat++; feel({ 'razvan-m': .06, 'razvan-r': .04, gion: .02, andrei: G.free && G.flat > 3 ? -.05 : .01 }); if (G.free && G.flat > 5 && Math.random() < .5) banter(L.plain); }
  }
  function onBar(kind, b, P) {
    const G = E.G, L = X.VL, c = P.c[b]; lane(want(kind, b), solo(kind, b)); G.bars[b].film = !!G.film; G.bars[b].w.forEach((w) => { if (w.ok) $('lane').children[w.i].classList.add('ok'); }); names();
    const w = G.genre ? E.voicing(c, 1) : snd.chord(c, 1, .24); st().playKeys(w); snd.latched = { ch: c, sp: 1, bar: b }; snd.duck(.16, .06, 'guitar'); // Gion keeps the chords going, the recorded guitar steps back
    if (kind == 'A') {
      if (b == 0) goal(S.song == 'viktoria' ? 'Vocea ta merge singură. Tu ciupești corzile după numere.' : 'Ciupește corzile după numere, una pe timp.'); if (b == 2) { G.free = 1; say(L.unlock).catch(() => {}); goal('La fiecare a patra măsură ai loc de un solo mic.'); }
      if (b == 5) { goal('Poți să și filmezi. Dar atunci nu mai cânți.'); filmButton(true); } if (G.hot >= 3 && !G.halted && b < 13) { G.halted = 1; G.halt = 1; }
    } else { if (b == 0) { filmButton(true); goal(kind == 'B' ? 'Ca pe disc. Solo la a patra măsură, scurt.' : 'Contratimp: ține „ța”-ul, pe orice coardă.'); } if (b == 5 || b == 10) banter(kind == 'B' ? L.inB[b == 5 ? 0 : 1] : L.inGenre[b == 5 ? 0 : 1 + (Math.random() * 2 | 0)]); if (b % 4 == 3) feel(G.genre ? { gion: .06, 'razvan-r': .05, andrei: .06, 'razvan-m': -.04 } : { 'razvan-m': .05 }); }
  }
  /* ---------- filming: one hand on the phone means no hand on the strings ---------- */
  const filmButton = (on) => { const b = $('bBook'); b.hidden = !on; b.textContent = E.G.film ? 'Pune telefonul jos' : 'Filmează'; };
  function film(on = !E.G?.film) {
    const G = E.G; if (!G?.gtr || on == !!G.film) return; G.film = on; $('film').hidden = !on; $('pads').classList.toggle('off', on); if (on && G.bars?.[G.bar]) G.bars[G.bar].film = true; st().film = on; filmButton(true);
    if (!on) { $('live').hidden = true; st().live = false; st().ty = 0; st().tp = E.baseP(); return; }
    snd.tick(2); st().tp = -.1; G.v ||= 3; $('live').hidden = false; st().live = true; E.fans(); if (!G.wasLive) { G.wasLive = 1; goal('Trage de imagine ca să-i prinzi pe ceilalți.'); }
    const r = live(); let last = null, held = 0; (async () => { while (r() && G.film) {
      await wait(400); if (!r() || !G.film) return; const w = st().centred(); $('film').querySelector('p').textContent = w ? X.FILMING[w] : 'Filmezi peretele'; held = w && w == last ? held + 1 : 0; last = w; G.v = G.v * (w ? { andrei: 1.05, 'razvan-m': 1.06, 'razvan-r': 1.04, gion: 1.03 }[w] : .96) + (w ? 1.4 : 0); $('views').textContent = G.v | 0;
      if (held == 2) { st().P[w].gaze = { at: w == 'razvan-m' ? 'away' : 'cam', until: st().t + 3 }; if (w == 'andrei') st().P.andrei.shades.pending = true; feel(w == 'razvan-m' ? { 'razvan-m': -.12 } : { [w]: .06 }); if (!G.seenOn[w]) { G.seenOn[w] = 1; say(X.VL.onCam[w]).catch(() => {}); } }
      if (AUTO && held > 3) { const o = Object.keys(st().P); st().lookAtWho(o[(o.indexOf(w) + 1) % o.length], 1); }
    } })().catch(() => {}); if (AUTO) { st().lookAtWho('andrei', 1); setTimeout(() => r() && film(false), 6000); }
  }
  /* plays a part; resolves at its end, or 'halt' when the band stops you */
  function play(kind, from = 0) {
    const G = E.G, genre = kind == 'reggae' || kind == 'ska'; Object.assign(G, { bar: -1, from, genre, kind, hot: 0 }); st().genre = genre ? kind : null; st().lights(); $('play').hidden = false; document.activeElement?.blur?.(); snd.latched = null; lane(want(kind, from)); snd.start(kind, from); st().ty = 0; st().tp = E.baseP(); const P = snd.part.P, r = live();
    G.bars = P.c.map((_, b) => { const a = P.t[b], bt = (P.t[b + 1] - a) / 4, so = solo(kind, b); return { fill: 0, early: 0, w: want(kind, b).map((x) => ({ ...x, t: a + x.i * bt / 2, win: Math.min(.17, bt * .34), free: so && x.i > 3, any: x.any || (so && x.i > 3) })) }; }); names();
    const over = (v, ok) => { film(false); $('bBook').hidden = true; ok(v); };
    return new Promise((ok, no) => { const f = () => {
      if (!r()) return no(E.gone()); if (G.halt) { G.halt = 0; return over('halt', ok); } if (!snd.part) return over('stop', ok); const p = snd.pos; let b = -1; while (b + 1 < P.c.length && P.t[b + 1] <= p) b++; if (b < from) b = -1; // the count-in
      if (b != G.bar) { if (G.bar >= from) judge(G.bar); G.bar = b; if (b >= 0) onBar(kind, b, P); if (AUTO && b == 8 && !G.wasLive) film(true); }
      if (b >= 0) { const k = Math.min(7, (p - P.t[b]) / (P.t[b + 1] - P.t[b]) * 8 | 0); G.half = k > 3; if (k != G.cell) { G.cell = k; [...$('lane').children].forEach((c, i) => c.classList.toggle('cur', i == k)); if (AUTO && solo(kind, b) && k > 3) hit(k % 4); } for (const w of G.bars[b].w) { if (!w.ok && !w.bad && p > w.t + w.win) { w.bad = 1; mark(b, w.i, 'no'); } if (AUTO && !w.ok && p >= w.t && p < w.t + w.win) hit(w.n ?? 1); } }
      if (p > P.t[P.c.length] + .02) { judge(G.bar); G.bar = -1; G.bars = null; if (!G.film) notes(P.c[0]).forEach((m, i) => E.idle.pluck('vlad', m, 1.4, 0, 0, i * .03)); st().pickString(0); st().playKeys(snd.chord(P.c[0], 1, .4)); snd.stop(1.2); setTimeout(() => st().playKeys(null), 1500); return over('end', ok); } raf(f);
    }; f(); });
  }
  async function chapter() {
    const G = E.G, L = X.VL; await E.arrive(); G.gtr = 1; G.hits = 0; G.bar = -1; G.seenOn = {}; G.filmed = 0; E.idle.pedals(false); pads(); lane(want('A', 0)); $('spice').hidden = true; $('play').hidden = false; goal(fine ? 'Încălzire: corzile sunt pe tastele 1 2 3 4 sau A S D F.' : 'Încălzire: atinge cele patru corzi.');
    const r = live(); if (AUTO) (async () => { for (const n of [0, 1, 2, 3, 2, 1]) { await wait(260); hit(n); } })().catch(() => {});
    await new Promise((ok, no) => { G.onHit = () => { if (!r()) return no(E.gone()); if (G.hits > 5) ok(); }; }); G.onHit = null; await wait(500); await say(L.warm); $('play').hidden = true; await ask([['go', 'Gata, trei, patru!']]); $('moods').style.visibility = ''; st().bored = false;
    let res = await play('A');
    if (res == 'halt') { const at = G.halted == 1 ? Math.max(0, G.bar - (G.bar % 4)) : 0; snd.stop(.3, true); G.bars = null; st().playKeys(null); $('ask').hidden = true; st().stare = st().t + 9; feel({ 'razvan-m': -.1, andrei: .06 }); goal('…'); await wait(1300); for (const l of L.halt) await say(l); res = await play('A', at); }
    $('play').hidden = true; $('ask').hidden = true; await wait(1100); goal('Câte pedale?'); for (const l of L.pedals) await say(l);
    const q = await ask([['toate', 'Pe toate. De-asta le-am cărat', 'delay, reverb, ce-o fi'], ['curat', 'Bine, sunet curat', 'doar azi']]); E.idle.pedals(q == 'toate'); feel(q == 'toate' ? { gion: .08, 'razvan-r': .05, 'razvan-m': -.1 } : { 'razvan-m': .18, gion: -.03 }); notes('Am').forEach((m, i) => E.idle.pluck('vlad', m, 1.4, 0, 0, i * .16)); await wait(1300); for (const l of L[q]) await say(l); goal('Cum o mai cântați o dată?');
    const g = await ask([['reggae', 'O tragem în reggae', 'Andrei zâmbește, Răzvan M. nu'], ['ska', 'Ska, mai repede', 'trompeta e deja scoasă'], ['B', 'La fel, ca pe disc', 'varianta sigură']]); G.genreSel = g; for (const l of L[g]) await say(l); feel(g == 'B' ? { 'razvan-m': .25, andrei: -.12 } : { gion: .15, 'razvan-r': .2, andrei: .2, 'razvan-m': -.15 });
    await play(g); $('play').hidden = true; await wait(1700);
  }
  const key = (e) => { const G = E.G; if (!G?.gtr || $('play').hidden) return false; if (e.code == 'Space') { e.preventDefault(); if (!e.repeat && !$('bBook').hidden) film(); return true; } const n = KEYS[e.code] ?? { 1: 0, 2: 1, 3: 2, 4: 3 }[e.key]; if (n === undefined) return false; e.preventDefault(); if (!e.repeat) hit(n); return true; };
  return { hit, chapter, key, film };
}
