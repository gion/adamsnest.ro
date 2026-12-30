// The two Răzvans' seats. Răzvan R. strums and holds his voice: the recorded vocal is heard only while the button is held.
// Răzvan M. plays the bass straight, and stops the band when somebody drifts away from the record.
import * as X from './text.js';
import { N, root, minor } from './audio.js';
const low = (ch) => { const r = N[root(ch)]; let b = 40 + ((r + 8) % 12); if (b > 48) b -= 12; if (b < 40) b += 12; return b; }, third = (ch) => (minor(ch) ? 3 : 4), off = (k) => k == 'reggae' || k == 'ska';
/* what the two chapters share: pads, lane, timing, one part from start to end */
function seat(E, C) {
  const { $, snd, el, live, raf, AUTO, feel, banter } = E, st = () => E.st, fine = matchMedia('(pointer:fine)').matches;
  const chord = () => { const G = E.G, P = snd.part?.P; return P ? P.c[Math.max(G.from || 0, Math.min(P.c.length - 1, G.bar))] : 'Am'; };
  const pads = () => { const b = $('pads'); b.innerHTML = ''; b.className = C.cls || ''; C.pads.forEach(([t, k], i) => { const e = el('button', i == C.hold ? 'hold' : '', `<span>${t}</span><small>${fine ? k : '&nbsp;'}</small>`); e.onpointerdown = (v) => { v.preventDefault(); i == C.hold ? hold(true) : hit(i); }; if (i == C.hold) { try { e.onpointerdown = (v) => { v.preventDefault(); e.setPointerCapture(v.pointerId); hold(true); }; } catch (x) {} e.onpointerup = e.onpointercancel = e.onlostpointercapture = () => hold(false); } e.onclick = (v) => { if (v.detail == 0 && i != C.hold) hit(i); }; b.append(e); }); E.edges(b); };
  const lane = (w, sing) => { const l = $('lane'); l.innerHTML = ''; for (let i = 0; i < 8; i++) { const x = w.find((q) => q.i == i); l.append(el('div', sing?.[i] ? 'sg' : '', `<i></i><span>${x ? x.s : '·'}</span>`)); } };
  const mark = (b, i, c) => { if (b == E.G.bar) $('lane').children[i]?.classList.add(c); };
  function hold(on) { const G = E.G; if (!G?.seat || C.hold === undefined || !!G.held == on) return; G.held = on; $('pads').children[C.hold]?.classList.toggle('dn', on); C.onHold(on); }
  function hit(i) {
    const G = E.G; if (!G?.seat || !snd.c || i == C.hold) return; C.sound(i, chord(), snd.part && G.genre ? G.kind : null); st().pickString(i, C.strum); G.hits++; G.onHit?.(); const e = $('pads').children[i]; e?.classList.add('dn'); setTimeout(() => e?.classList.remove('dn'), 110);
    const P = snd.part?.P, B = G.bars; if (!P || !B) return; const p = snd.pos; let best = null;
    for (const b of G.bar < 0 ? [G.from] : [G.bar, G.bar + 1]) for (const w of B[b]?.w ?? []) { const d = Math.abs(p - w.t); if (!w.ok && d < w.win && (w.n == i || w.any) && (!best || d < best.d)) best = { w, d, b }; }
    if (best) { best.w.ok = 1; G.good++; mark(best.b, best.w.i, 'ok'); e?.classList.add('gd'); setTimeout(() => e?.classList.remove('gd'), 260); return; } const b = B[G.bar]; if (b) b.fill++;
  }
  function end(i) { const G = E.G, b = G.bars?.[i]; if (!b) return; G.n += b.w.length; C.judge(i, b, b.w.filter((w) => w.ok).length / b.w.length); }
  /* resolves at the end of the part, or 'halt' when somebody stops it */
  function play(kind, from = 0) {
    const G = E.G, genre = off(kind); Object.assign(G, { bar: -1, from, genre, kind, cell: -1 }); hold(false); st().genre = genre ? kind : null; st().lights(); $('play').hidden = false; document.activeElement?.blur?.(); snd.latched = null; snd.start(kind, from); st().ty = 0; st().tp = E.baseP(); const P = snd.part.P, r = live(), S = C.hold === undefined ? null : snd.sung(kind); let lt = 0;
    G.bars = P.c.map((_, b) => { const a = P.t[b], bt = (P.t[b + 1] - a) / 4; return { fill: 0, on: 0, of: 0, sing: S?.[b], w: C.want(kind, b).map((x) => ({ ...x, t: a + x.i * bt / 2, win: Math.min(.17, bt * .34) })) }; }); lane(C.want(kind, from), S?.[from]); C.begin?.(kind);
    const over = (v, ok) => { hold(false); $('bBook').hidden = true; ok(v); };
    return new Promise((ok, no) => { const f = () => {
      if (!r()) return no(E.gone()); if (G.halt) { G.halt = 0; return over('halt', ok); } if (!snd.part) return over('stop', ok); const p = snd.pos; let b = -1; while (b + 1 < P.c.length && P.t[b + 1] <= p) b++; if (b < from) b = -1;
      if (b != G.bar) { if (G.bar >= from) end(G.bar); G.bar = b; if (b >= 0) { const c = P.c[b]; lane(G.bars[b].w, S?.[b]); G.bars[b].w.forEach((w) => { if (w.ok) $('lane').children[w.i].classList.add('ok'); }); const w = genre ? E.voicing(c, 1) : snd.chord(c, 1, .24); st().playKeys(w); snd.latched = { ch: c, sp: 1, bar: b }; C.onBar(kind, b, c); } }
      if (b >= 0) { const B = G.bars[b], k = Math.min(7, (p - P.t[b]) / (P.t[b + 1] - P.t[b]) * 8 | 0), dt = Math.max(0, Math.min(.1, p - lt)); if (S?.[b][k]) { B.of += dt; if (G.held) B.on += dt; } if (AUTO && S) hold(!!S[b][k]); if (k != G.cell) { G.cell = k; [...$('lane').children].forEach((c, i) => c.classList.toggle('cur', i == k)); C.onCell?.(kind, b, k); } for (const w of B.w) { if (!w.ok && !w.bad && p > w.t + w.win) { w.bad = 1; mark(b, w.i, 'no'); } if (AUTO && !w.ok && p >= w.t && p < w.t + w.win) hit(w.n ?? 0); } } lt = p;
      if (p > P.t[P.c.length] + .02) { end(G.bar); G.bar = -1; G.bars = null; hit(0); st().playKeys(snd.chord(P.c[0], 1, .4)); snd.stop(1.2); setTimeout(() => st().playKeys(null), 1500); return over('end', ok); } raf(f);
    }; f(); });
  }
  const key = (e) => { const G = E.G; if (!G?.seat || $('play').hidden) return false; if (e.code == 'Space') { e.preventDefault(); if (!e.repeat) C.hold !== undefined ? hold(true) : C.space?.(); return true; } const i = C.keys[e.code] ?? (+e.key >= 1 && +e.key <= C.pads.length ? +e.key - 1 : undefined); if (i === undefined || i == C.hold) return false; e.preventDefault(); if (!e.repeat) hit(i); return true; };
  addEventListener('keyup', (e) => { if (e.code == 'Space') hold(false); }); addEventListener('blur', () => hold(false));
  /* everybody arrives, the instrument is tried out, somebody counts in */
  async function warm(L, touch, keys, n) {
    const G = E.G; await E.arrive(); Object.assign(G, { seat: 1, hits: 0, bar: -1, held: false }); pads(); lane(C.want('A', 0)); $('spice').hidden = true; $('play').hidden = false; E.goal(fine ? keys : touch); const r = live(); if (AUTO) (async () => { for (let i = 0; i < n + 1; i++) { await E.wait(260); hit(i % (C.hold ?? C.pads.length)); } })().catch(() => {});
    await new Promise((ok, no) => { G.onHit = () => { if (!r()) return no(E.gone()); if (G.hits >= n) ok(); }; }); G.onHit = null; await E.wait(500); await E.say(L.warm); $('play').hidden = true; await E.ask([['go', 'Gata, trei, patru!']]); $('moods').style.visibility = ''; st().bored = false;
  }
  /* the music breaks off, everybody looks around */
  const cutOff = () => { const G = E.G, at = Math.max(0, G.bar - (G.bar % 4)); for (const b of [G.bar, G.bar + 1]) G.good -= G.bars[b]?.w.filter((w) => w.ok).length || 0; /* the unfinished bar does not count */ snd.stop(.3, true); G.bars = null; st().playKeys(null); $('ask').hidden = $('play').hidden = true; E.goal('…'); return at; };
  return { play, hit, key, warm, cutOff, hold, mood: (id) => { const p = st().P[id]; if (p) p.gaze = { at: 'cam', until: st().t + 1.8 }; }, say: (l) => { const p = st().P[l[0]]; if (p) p.gaze = { at: 'cam', until: st().t + 1.8 }; banter(l); }, feel };
}
const FINAL = [['reggae', 'O tragem în reggae', 'Andrei zâmbește'], ['ska', 'Ska, mai repede', 'trompeta e deja scoasă'], ['B', 'La fel, ca pe disc', 'varianta sigură']];

/* ---------- Răzvan R.: acoustic guitar and voice ---------- */
export function singer(E) {
  const { $, S, snd, say, banter, feel, goal, ask, wait, pick } = E, st = () => E.st, L = X.RL, lead = () => S.song == 'mai-mult';
  const quiet = () => (lead() ? .06 : .45), gate = (on) => { if (E.G.kind != 'ska') snd.duck(on ? 1.1 : quiet(), on ? .025 : .07, 'vocals'); };
  const K = seat(E, {
    pads: [['↓ jos', 'A'], ['↑ sus', 'S'], ['Vocea', 'Spațiu, ținut']], cls: 'voce', hold: 2, strum: true, keys: { KeyA: 0, KeyS: 1, KeyJ: 0, KeyK: 1 },
    want: (kind) => (off(kind) ? [1, 3, 5, 7].map((i) => ({ i, any: 1, s: kind == 'ska' ? 'pa' : 'ța' })) : [[0, 0], [2, 0], [4, 0], [6, 1]].map(([i, n]) => ({ i, n, s: n ? '↑' : '↓' }))),
    sound(i, c, genre) {
      const b = low(c), t = third(c), v = [b, b + 7, b + 12, b + 12 + t, b + 19]; if (genre == 'ska') { const f = (m) => (m > 76 ? m - 12 : m); snd.horn([b + 24, b + 24 + t, b + 31].map(f), snd.now, .1); return; }
      const l = genre ? v.slice(2) : i ? v.slice(2).reverse() : v; l.forEach((m, k) => E.idle.pluck('razvan-r', m, i ? .62 : .8, 0, 0, k * .013, genre ? .1 : 0));
    },
    onHold: gate, begin() { gate(false); if (E.G.kind == 'ska') $('pads').classList.add('mut'); else $('pads').classList.remove('mut'); },
    onBar(kind, b) {
      const G = E.G; snd.duck(.18, .06, 'guitar'); if (kind == 'A') {
        if (b == 0) goal('Acustica: jos, jos, jos, sus.'); if (b == 2) { goal(lead() ? 'Linia roșie înseamnă voce: ține „Vocea” apăsat.' : 'La linia roșie intri cu Vlad: ține „Vocea”.'); say(L.unlock).catch(() => {}); } if (b == 9 && !G.liveAsked) { G.liveAsked = 1; E.askLive(X.L); }
      } else { if (b == 0) goal(kind == 'ska' ? 'Cu trompeta la gură nu poți cânta. Doar contratimp.' : kind == 'reggae' ? 'Contratimp la chitară, voce la linia roșie.' : 'Ca pe disc. Jos, jos, jos, sus, și ține notele.'); if (b == 5 || b == 10) banter(kind == 'B' ? L.inB[b == 5 ? 0 : 1] : L.inGenre[b == 5 ? 0 : 1]); if (b % 4 == 3) feel(G.genre ? { gion: .06, andrei: .06, vlad: .05, 'razvan-m': -.04 } : { 'razvan-m': .05 }); }
    },
    judge(i, b, h) {
      const G = E.G, v = b.of > .3 ? b.on / b.of : -1; if (v >= 0 && G.kind != 'ska') { G.of += b.of; G.on += b.on; } if (st().live) G.v = (G.v || 3) * (v > .6 ? 1.3 : 1.1) + 2 | 0;
      if (v >= 0 && v < .35 && i > 2 && G.kind != 'ska') { feel({ vlad: -.05, 'razvan-m': -.07, gion: -.04, andrei: -.03 }); return K.say(pick(L.mute)); } if (h < .5) { feel({ 'razvan-m': -.06, andrei: -.05, vlad: -.04, gion: -.03 }); return K.say(pick(h ? L.wrong : L.miss)); }
      feel({ 'razvan-m': .04, vlad: .04, gion: .05, andrei: .03 }); if (v > .8) { feel({ vlad: .05, gion: .05 }); if (Math.random() < .3) K.say(pick(L.sweet)); }
    },
  });
  async function chapter() {
    const G = E.G; Object.assign(G, { on: 0, of: 0 }); await K.warm(L, 'Încălzire: lovește corzile în jos și în sus.', 'Încălzire: A lovește corzile în jos, S în sus.', 5); await K.play('A'); $('play').hidden = true; $('ask').hidden = true; await wait(900);
    // everybody talks at once; one of them knows a martial art
    goal('S-au luat la ceartă.'); for (const l of L.row) await say(l, 700); const q = await ask([['salut', 'Salutul din Qwan Ki Do', 'fără cuvinte'], ['voce', 'Ridici vocea', 'ești încălzit, doar']]); G.calm = q;
    if (q == 'salut') { goal('…'); $('bub').hidden = true; snd.release(.3); const s = st(); s.stare = s.t + 5; s.ty = 0; s.tp = -.1; await wait(700); E.idle.breath(); s.tp = -.8; await wait(900); s.tp = -.12; await wait(500); s.bow = s.t + 1.7; await wait(2100); feel({ andrei: .15, 'razvan-m': .15, vlad: .1, gion: .1 }); } else feel({ 'razvan-m': -.05, vlad: .04 }); for (const l of L[q]) await say(l);
    goal('Cum o mai cântați o dată?'); const g = await ask(FINAL.map((x) => (x[0] == 'ska' ? ['ska', 'Ska. Iau trompeta', 'atunci cine cântă?'] : x))); G.genreSel = g; for (const l of L[g]) await say(l); feel(g == 'B' ? { 'razvan-m': .25, gion: -.1 } : { gion: .2, andrei: .2, vlad: .1, 'razvan-m': -.12 }); await K.play(g); $('play').hidden = true; await wait(1700);
  }
  return { ...K, chapter };
}

/* ---------- Răzvan M.: bass, like on the record ---------- */
export function bassist(E) {
  const { $, snd, say, banter, feel, goal, ask, wait, pick, AUTO } = E, st = () => E.st, L = X.BL, WHO = ['andrei', 'gion', 'vlad', 'razvan-r'], ONE = [[0, 0], [2, 0], [4, 1], [6, 2]], REG = [[0, 0], [3, 0], [5, 1], [7, 2]];
  /* somebody leaves the record behind, for two bars; k = eighths since they started */
  const DRIFT = {
    gion: (c, k) => { if (k % 2 == 0) st().playKeys(snd.chord(c, k % 4 ? 4 : 3, .85)); }, vlad: (c, k) => { const b = low(c) + 24, t = third(c); [[0, 0], [t, .5], [7, 0], [12, .5]].slice((k * 2) % 4, (k * 2) % 4 + 2).forEach(([n, h]) => E.idle.pluck('vlad', b + n, 1.9, 0, 0, h * .24, .3)); },
    andrei: (c, k) => { const o = E.idle.spot('andrei').i, n = ['tom', 'tom', 'floor', 'snare', 'tom', 'floor', 'floor', 'crash'][k % 8]; snd.drum(n, 1, o); setTimeout(() => snd.part && snd.drum(k % 2 ? 'snare' : 'tom', .7, o), 120); }, 'razvan-r': (c, k) => { if (k % 2) snd.horn([low(c) + 24 + [0, third(c), 7, 12][(k >> 1) % 4]], snd.now, .16); },
  };
  const K = seat(E, {
    pads: [['1', 'A'], ['5', 'S'], ['8', 'D']], keys: { KeyA: 0, KeyS: 1, KeyD: 2, KeyJ: 0, KeyK: 1, KeyL: 2 }, space: () => stop(),
    want: (kind) => (kind == 'reggae' ? REG : ONE).map(([i, n]) => ({ i, n, s: ['1', '5', '8'][n] })), sound: (i, c) => E.idle.pluck('razvan-m', low(c) - 12 + [0, 7, 12][i], 1.75, 0, 0, 0, .55),
    begin(kind) { const G = E.G; G.drift = null; snd.noBass = true; if (kind == 'A' && !G.order) { G.order = WHO.slice().sort(() => Math.random() - .5); G.plan = { 3: G.order[0], 7: G.order[1], 11: G.order[2] }; } if (kind == 'B' && !G.last) { G.last = 1; G.plan = { 6: G.order[3] }; } if (off(kind)) G.plan = {}; $('bBook').textContent = 'Stop!'; },
    onBar(kind, b, c) {
      const G = E.G; snd.duck(.05, .06, 'bass'); if (!off(kind)) $('bBook').hidden = b < 2; if (G.drift && b >= G.drift.b + 2) { G.missed++; const l = L.missed[G.drift.who]; G.drift = null; K.say(l); } if (G.plan[b]) { G.drift = { who: G.plan[b], b, k: 0 }; delete G.plan[b]; lock(false); }
      if (kind == 'A') { if (b == 0) goal('Basul: unu, unu, cinci, opt. Nimic în plus.'); if (b == 2) { goal('Cineva o să iasă de pe disc. Când auzi, „Stop!”.'); say(L.unlock).catch(() => {}); } }
      else { if (b == 0) goal(kind == 'B' ? 'Ca pe disc. Patru măsuri curate și se așază tot.' : 'Fără „Stop!”. Aici totul e altfel decât pe disc.'); if (off(kind) && (b == 5 || b == 10)) banter(L.inGenre[b == 5 ? 0 : 1]); if (b % 4 == 3) feel(G.genre ? { gion: .06, 'razvan-r': .06, vlad: .05, andrei: .06 } : { 'razvan-r': .04, vlad: .03 }); }
    },
    onCell(kind, b, k) { const G = E.G, d = G.drift; if (!d) return; DRIFT[d.who](snd.part.P.c[b], d.k++); if (AUTO && d.k == 6) stop(); },
    judge(i, b, h) {
      const G = E.G; if (h < .5) { G.run = 0; lock(false); feel({ andrei: -.06, gion: -.04, vlad: -.04, 'razvan-r': -.05 }); return K.say(pick(h ? L.wrong : L.miss)); }
      if (b.fill > 2) { G.run = 0; G.fancy++; lock(false); feel({ andrei: .1, gion: .1, vlad: .08, 'razvan-r': .06 }); return K.say(pick(L.fancy)); }
      feel({ andrei: .03, gion: .02, vlad: .03, 'razvan-r': .04 }); G.run = h > .7 ? G.run + 1 : 0; if (!G.drift && !G.genre && G.run >= 4) lock(true); if (G.lock) G.locked++;
    },
  });
  /* when it finally locks in, it sounds like the record: a little crackle, warm light */
  function lock(on) { const G = E.G; if (!!G.lock == on) return; G.lock = on; snd.vinyl(on); st().dark = 0; if (on) { goal('S-a așezat. Sună ca pe disc.'); feel({ andrei: .06, gion: .06, vlad: .06, 'razvan-r': .06 }); K.say(L.lock[(G.locks = (G.locks ?? -1) + 1) % L.lock.length]); } }
  function stop() { const G = E.G; if (!G?.seat || !G.bars || $('bBook').hidden || G.bar < 0) return; G.caughtNow = G.drift?.who || null; G.drift = null; G.halt = 1; }
  async function part(kind) {
    const G = E.G; let from = 0; for (;;) {
      if (await K.play(kind, from) != 'halt') break; lock(false); G.run = 0; from = K.cutOff(); const w = G.caughtNow; await wait(700); if (!w) { G.false++; feel({ andrei: -.08, gion: -.05, vlad: -.05, 'razvan-r': -.05 }); await say(pick(L.nobody)); }
      else { goal('Cine a cântat altceva?'); const a = await ask(WHO.map((x) => [x, X.NAME[x]])); if (a == w) { G.caught++; feel({ [w]: .04 }); await say(L.caught[w]); } else { feel({ [a]: -.12 }); await say(L.notMe[a]); await say(L.caught[w]); } } await say(L.again[G.stops++ % L.again.length]);
    } lock(false); $('play').hidden = true;
  }
  async function chapter() {
    const G = E.G; Object.assign(G, { run: 0, fancy: 0, locked: 0, caught: 0, missed: 0, false: 0, stops: 0 }); await K.warm(L, 'Încălzire: unu, cinci, opt. Ajunge.', 'Încălzire: tastele A S D sau 1 2 3. Ajunge.', 4); await part('A'); await wait(900);
    goal('Mai e o problemă. Pianul.'); for (const l of L.piano) await say(l); const q = await ask([['synth', '„Pe disc e synth.”', 'a patra oară'], ['pian', 'Îl lași cu pianul lui', 'semn de prietenie']]); snd.tone_ = q == 'synth' ? 'synth' : 'rhodes'; feel(q == 'synth' ? { gion: -.05 } : { gion: .2 }); snd.chord('Am', 1, .5); setTimeout(() => snd.release(.3), 1200); for (const l of L[q]) await say(l);
    goal('Încă o dată. Cum?'); const g = await ask([['B', 'Ca pe disc', 'evident'], ['reggae', 'Bine, reggae. O dată', 'să nu ne audă cineva'], ['ska', 'Ska, dacă țin toți pasul', 'nu țin']]); G.genreSel = g; for (const l of L[g]) await say(l); feel(g == 'B' ? { gion: -.05, andrei: -.05, 'razvan-r': .08 } : { gion: .25, andrei: .25, vlad: .15, 'razvan-r': .2 }); await part(g); snd.noBass = false; await wait(1700);
  }
  return { ...K, chapter, film: stop };
}
