import { Stage, HORN } from './stage.js';
import { Sound, SONGS, voicing, chordName, root, minor } from './audio.js';
import * as X from './text.js';
import { Walk } from './walk.js';
import { drums } from './drums.js';
import { Idle } from './idle.js';
import { room, mesh, box, mat } from './room.js';
import * as T from 'three';
const $ = (id) => document.getElementById(id), qs = new URLSearchParams(location.search), AUTO = qs.has('auto'), pick = (a) => a[Math.random() * a.length | 0], clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h !== undefined) e.innerHTML = h; return e; };
const S = { song: qs.get('piesa') == 'viktoria' ? 'viktoria' : 'mai-mult', style: qs.get('stil') == 'a' ? 0 : 1, who: qs.get('cine') == 'andrei' ? 'andrei' : 'gion' }, snd = new Sound(); let st, wk, idle, run = 0, G = null;
const COL = { gion: '#e0463a', vlad: '#e7b75f', andrei: '#6fae7f', 'razvan-m': '#6f9bc4', 'razvan-r': '#b58ad0' };
class Gone extends Error {} // the current playthrough was left (menu, replay)
let paused = false;
const wait = (ms) => { const r = run; let left = AUTO && qs.get('auto') == 'fast' ? ms * .25 : ms, t = performance.now(); return new Promise((ok, no) => { const f = () => { const n = performance.now(); if (!paused) left -= n - t; t = n; if (r != run) return no(new Gone()); if (left <= 1 && !paused) return ok(); setTimeout(f, paused ? 100 : clamp(left, 0, 200)); }; setTimeout(f, clamp(left, 0, 200)); }); };
const tap = (b) => { const r = run; return new Promise((ok, no) => { b.addEventListener('click', () => (r == run ? ok() : no(new Gone())), { once: true }); if (AUTO) setTimeout(() => b.click(), 500); }); };
/* ---------- title ---------- */
function opts() {
  const mk = (box, list, cur, set) => { box.innerHTML = ''; list.forEach(([v, a, b]) => { const e = el('button', v == cur ? 'on' : '', `<b>${a}</b><small>${b}</small>`); e.setAttribute('aria-pressed', v == cur); e.onclick = () => { set(v); opts(); }; box.append(e); }); };
  mk($('oWho'), Object.entries(X.WHO).map(([v, [a, b]]) => [v, a, b]), S.who, (v) => (S.who = v)); $('intro').textContent = X.INTRO[S.who];
  mk($('oSong'), [['mai-mult', 'Mai mult', 'cântă Răzvan R.'], ['viktoria', 'Viktoria', 'cântă Vlad']], S.song, (v) => (S.song = v));
  mk($('oStyle'), [[0, 'Stil A', 'alb-negru, personaje ușor stilizate'], [1, 'Stil B', 'color, cât mai realist']], S.style, setStyle);
}
function setStyle(v) { S.style = v; st?.setStyle(v); $('bStyle').textContent = v ? 'Stil B' : 'Stil A'; }
/* ---------- speech ---------- */
let bub = null, sayQ = Promise.resolve();
function say([who, t], hold) { const r = run, sp = snd.speak(who, t), d = Math.max(hold || 1100 + t.length * 45, sp * 1000 + 450); st.talk[who] = st.t + (sp || Math.min(d / 1000, .4 + t.length * .055)); bub = { who, r }; const b = $('bub'); b.hidden = false; b.children[0].textContent = X.NAME[who]; b.children[1].textContent = t; b.style.animation = 'none'; void b.offsetWidth; b.style.animation = ''; if (!st.bookOpen && !st.free && (innerWidth < innerHeight || !snd.part)) st.lookAtWho(who, innerWidth < innerHeight ? .8 : .45); const n = say.n = (say.n || 0) + 1, w = wait(d), off = () => { if (n != say.n) return; b.hidden = true; bub = null; if (snd.part) st.ty = 0; }; w.then(off, off); return w; }
const banter = (l) => { if (performance.now() - (banter.t || 0) < 3600) return; banter.t = performance.now(); say(Array.isArray(l[0]) ? pick(l) : l).catch(() => {}); };
function placeBub() { if (!bub) return; const p = st.headOnScreen(bub.who), b = $('bub'), w = b.offsetWidth / 2 + 10, h = b.offsetHeight; let x = p.front ? p.x : p.x < innerWidth / 2 ? innerWidth : 0; b.style.left = clamp(x, w, innerWidth - w) + 'px'; b.style.top = clamp(p.front ? p.y : innerHeight * .3, h + 92, innerHeight * .62) + 'px'; }
/* ---------- phone: chat + calendar ---------- */
async function chat() {
  for (const w of ['grup', ...Object.keys(COL)]) new Image().src = `img/av-${w}.jpg`;
  $('phone').hidden = false; const s = $('scr'); s.innerHTML = `<div class="ph gr"><img src="img/av-grup.jpg" alt=""><div><b>ADAMS BAZA DE OPERATII</b><small>Vlad, ${S.who == 'gion' ? 'Andrei' : 'Gion'}, Răzvan M., Răzvan R., tu</small></div></div><div class="ms"></div><div class="sd"><button disabled></button></div>`; const ms = s.querySelector('.ms'), bt = s.querySelector('.sd button'), add = (e) => { ms.append(e); ms.scrollTop = 1e6; }; let last;
  for (const m of S.who == 'andrei' ? X.CHAT_ANDREI : X.CHAT) {
    if (m.me) { bt.disabled = false; bt.innerHTML = `<span>${m.me}</span><b>Trimite</b>`; await tap(bt); bt.disabled = true; bt.innerHTML = '&nbsp;'; add(el('div', 'm me', m.me)); snd.tick(1); last = 0; await wait(700); }
    else if (m.sys) { add(el('div', 'sy', m.sys)); await wait(m.wait || 900); }
    else if (m.poll) { add(el('div', 'm pl', '<b>La ce oră?</b>' + m.poll.map(([a, b]) => `<div><span>${a}</span><u></u>${b}</div>`).join(''))); await wait(1500); }
    else { await wait((m.wait || 0) + 420 + m.t.length * 20); add(el('div', 'm fr' + (m.who != last ? ' nw' : ''), (m.who != last ? `<img src="img/av-${m.who}.jpg" alt="">` : '') + (m.who != last ? `<small style="color:${COL[m.who]}">${X.NAME[m.who]}</small>` : '') + m.t)); last = m.who; snd.tick(0); await wait(420); }
  }
  await wait(500);
}
async function calendar() {
  const s = $('scr'), who = Object.keys(COL), r = run; let sd = 11; const R = () => (sd = sd * 16807 % 2147483647) / 2147483647;
  s.innerHTML = `<div class="ph"><b>Un slot liber pentru toți cinci</b><div class="lg">${who.map((w) => `<span><i style="background:${COL[w]}"></i>${w == S.who ? 'Tu' : X.NAME[w]}</span>`).join('')}</div></div><div class="cd"><span></span>${X.DAYS.map((d) => `<span>${d}</span>`).join('')}</div><div class="cg"></div>`; const g = s.querySelector('.cg'); let n = 0, tm;
  const toast = (t, d = 2300) => { s.querySelector('.ts')?.remove(); const e = el('div', 'ts', t); e.setAttribute('role', 'status'); s.append(e); clearTimeout(tm); tm = setTimeout(() => e.remove(), d); };
  await new Promise((ok, no) => {
    for (let h = 10; h < 24; h++) { const row = el('div', 'cr', `<span>${h}:00</span>`); for (let d = 0; d < 7; d++) {
      const free = d == 2 && h == 23; let busy = free ? [] : who.filter((w) => R() < (h < 18 ? .62 : h > 21 ? .5 : .55)); if (!free && !busy.length) busy = [pick(who)]; if (!free && (h * 7 + d) % 9 == 0) busy = [who[(h + d) % 5]]; if (X.ANDREI[d] && !busy.includes('andrei')) busy = [...busy, 'andrei'];
      const b = el('button', '', busy.map((w) => `<i style="background:${COL[w]}"></i>`).join('')); b.setAttribute('aria-label', `${X.DAYS[d]} ${h}:00, ${busy.length ? 'ocupat: ' + busy.map((w) => X.NAME[w]).join(', ') : 'liber'}`);
      b.onclick = () => { if (r != run) return no(new Gone()); if (free) { b.className = 'f'; snd.tick(2); toast('Miercuri, 23:00. Toți cinci. Normal.', 4000); return ok(); } b.className = 'x'; n++; const w = pick(busy); toast((busy.length == 1 ? X.ALMOST : '') + `<b>${w == S.who ? 'tu' : X.NAME[w]}</b>: „${w == 'andrei' && X.ANDREI[d] || pick(w == 'gion' && S.who != 'gion' ? X.EXCUSE_GION : X.EXCUSE[w])}”` + (n == 4 ? '<br>' + X.HINTS[0] : n == 8 ? '<br>' + X.HINTS[1] : '')); snd.tick(3); }; row.append(b); } g.append(row); }
    if (AUTO) setTimeout(() => { g.querySelectorAll('.cr')[2].children[3].click(); g.scrollTop = 1e5; setTimeout(() => g.querySelectorAll('.cr')[13].children[3].click(), 1200); }, 900);
  });
  await wait(1900);
}
snd.tick = (k) => { if (!snd.c) return; const t = snd.now; if (k == 3) snd.tone(t, 190, 150, .06, .25, 'triangle', snd.out); else [[740], [520, 780], [523, 659, 784]][k].forEach((f, i) => snd.tone(t + i * .07, f, f, .05, .12, 'sine', snd.out)); };
/* ---------- notebook ---------- */
const PAGES = ['blank', 'other', 'song', 'doodle']; let page = 0;
function drawPage(n, only3d) {
  const c = $('pg'), k = c.getContext('2d'), W = 900, H = 620; k.fillStyle = '#efe6cf'; k.fillRect(0, 0, W, H); k.strokeStyle = '#9db4c855'; k.lineWidth = 1.5; for (let y = 96; y < H; y += 40) { k.beginPath(); k.moveTo(0, y); k.lineTo(W, y); k.stroke(); } k.strokeStyle = '#c4554a88'; k.beginPath(); k.moveTo(84, 0); k.lineTo(84, H); k.stroke();
  const T = (t, x, y, s = 40, col = '#1d2a4a', rot = 0, al = 'left') => { k.save(); k.translate(x, y); k.rotate(rot); k.fillStyle = col; k.textAlign = al; k.font = `italic ${s}px "Instrument Serif"`; k.fillText(t, 0, 0); k.restore(); }, p = PAGES[n];
  if (p == 'blank') { T('Repertoriu', 120, 84, 66); T('· Manifest: întreabă-l pe Vlad cum intră', 120, 174, 38); T('· Păduri: Andrei numără, tu NU', 120, 254, 38); T('· cablul bun e cel cu bandă roșie', 120, 334, 38); T('· aaa, aici nu era Em, era G7(9+)', 120, 414, 38, '#a3271d'); T('· (joi) ba da, era Em', 120, 454, 38); T('piesa de azi e pe undeva pe aici…', 120, 554, 34, '#555'); }
  if (p == 'other') { T(X.SONG[S.song == 'viktoria' ? 'mai-mult' : 'viktoria'], 120, 84, 66); T('altă piesă. nu asta.', 560, 80, 34, '#a3271d', -.05); const q = SONGS[S.song == 'viktoria' ? 'mai-mult' : 'viktoria'].A.c.slice(0, 4); q.forEach((c, i) => T(chordName(c, 0), 150 + i * 180, 230, 74)); T('cafea:', 130, 380, 36, '#555'); k.strokeStyle = '#7a4a2255'; k.lineWidth = 12; k.beginPath(); k.arc(660, 440, 96, .3, 6.1); k.stroke(); }
  if (p == 'song') { T(X.SONG[S.song], 120, 84, 70); T('se repetă la infinit', 560, 78, 34, '#555', -.03); SONGS[S.song].A.c.slice(0, 4).forEach((c, i) => { k.strokeStyle = '#1d2a4a'; k.lineWidth = 3; k.strokeRect(116 + i * 178, 150, 166, 150); T(chordName(c, 0), 199 + i * 178, 248, 82, '#1d2a4a', 0, 'center'); }); T('un acord pe măsură', 120, 356, 36, '#555'); if (S.song == 'viktoria') T('la final, uneori G în loc de Dm!!', 120, 420, 38, '#a3271d'); T('idee: 7, 9, 11, 13 (când nu se uită Răzvan M.)', 120, 510, 38, '#a3271d', -.015); }
  if (p == 'doodle') { T('De întrebat trupa:', 120, 84, 60); T('1. de ce repetăm miercuri la 23', 120, 174, 40); T('2. a cui e trompeta de pe amplificator', 120, 254, 40); T('3. putem s-o tragem în reggae?', 120, 334, 40, '#a3271d'); T('nu', 640, 390, 60, '#1d2a4a', -.1); T('(scrisul lui Răzvan M.)', 560, 440, 30, '#555'); }
  if (!only3d) $('pNo').textContent = `${n + 1} / ${PAGES.length}`; if (!only3d) page = n; st.setPage(c); if (p == 'song' && G && !only3d) { G.seen = true; G.onSeen?.(); }
}
function book(open) { $('book').hidden = !open; st.bookOpen = open; st.tp = open ? -.34 : baseP(); if (open) { st.ty = .12; drawPage(page); if (G) G.bookBar = G.bar; } else { st.ty = 0; drawPage(0, true); } $('bBook').hidden = open || !G?.canBook; }
const baseP = () => (innerWidth < innerHeight ? -.36 : -.33);
/* ---------- HUD ---------- */
const band = () => [S.who == 'gion' ? 'andrei' : 'gion', 'razvan-m', 'vlad', 'razvan-r'], mood = {}; function moods() { const m = $('moods'); if (m.dataset.w != S.who) m.innerHTML = ''; m.dataset.w = S.who; if (!m.children.length) for (const w of band()) { const d = el('div', '', `<span>${X.NAME[w]}</span><u><i></i></u>`); d.dataset.w = w; m.append(d); } for (const d of m.children) { const v = mood[d.dataset.w], i = d.querySelector('i'); i.style.width = v * 100 + '%'; i.style.background = v < .3 ? '#d6281c' : v > .7 ? '#9fd0a8' : ''; st.P[d.dataset.w].mood = v; } }
const feel = (o) => { for (const k in o) if (k in mood) mood[k] = clamp(mood[k] + o[k], .04, 1); moods(); };
const goal = (t) => ($('goal').textContent = t);
function ask(list, up = false) { const a = $('ask'), r = run; a.className = up ? 'up' : ''; a.innerHTML = ''; a.hidden = false; return new Promise((ok, no) => { list.forEach(([v, t, s]) => { const b = el('button', '', t + (s ? `<small>${s}</small>` : '')); b.onclick = () => { a.hidden = true; r == run ? ok(v) : no(new Gone()); }; a.append(b); }); if (AUTO) setTimeout(() => a.children[Math.max(0, list.findIndex((l) => l[0] == qs.get('gen')))]?.click(), 700); }); }
/* ---------- the chapter ---------- */
function pads() { const P = SONGS[S.song], set = [...new Set([...P.A.c, ...P.B.c])].sort((a, b) => 'CDEFGAB'.indexOf(a[0]) - 'CDEFGAB'.indexOf(b[0])), b = $('pads'); G.set = set; b.innerHTML = ''; b.className = ''; $('spice').hidden = false; set.forEach((c, i) => { const e = el('button', '', `<span></span><small>${matchMedia('(pointer:fine)').matches ? i + 1 : '&nbsp;'}</small>`); e.onpointerdown = (v) => { v.preventDefault(); hit(i); }; e.onclick = (v) => { if (v.detail == 0) hit(i); }; b.append(e); }); edges(b); names(); const s = $('spice'); s.innerHTML = ''; ['simplu', '7', '9', '11', '13'].forEach((t, i) => { const e = el('button', i == 0 ? 'on' : '', t); e.onclick = () => spice(i); s.append(e); }); }
/* which edge and row each button takes on a phone held sideways */
const edges = (b) => { const n = b.children.length, k = Math.ceil(n / 2); [...b.children].forEach((e, i) => { const r = i >= k, m = r ? n - k : k; e.classList.toggle('r', r); e.style.setProperty('--r', 3 - m + (r ? i - k : i) + 1); }); };
const names = () => [...$('pads').children].forEach((e, i) => { e.firstChild.textContent = chordName(G.set[i], G.sp); e.firstChild.style.fontSize = chordName(G.set[i], G.sp).length > 4 ? '.68em' : ''; });
function spice(i) { if (!G || !G.free) return; G.sp = i; [...$('spice').children].forEach((e, j) => e.classList.toggle('on', i == j)); names(); }
function lane() { const l = $('lane'); l.innerHTML = ''; for (let i = 0; i < 8; i++) l.append(el('div', '', '<i></i><span>?</span>')); }
function hit(i) {
  if (!G || !snd.c || G.drum) return; const c = G.set[i]; if (!c) return; const w = snd.part && G.genre ? voicing(c, G.sp) : snd.chord(c, G.sp, .62); if (snd.part && G.genre && !G.any) snd.chord(c, G.sp, .3); st.playKeys(w); snd.latched = { ch: c, sp: G.sp, bar: Math.max(0, G.bar) }; const e = $('pads').children[i]; e.classList.add('dn'); setTimeout(() => e.classList.remove('dn'), 130);
  const P = snd.part?.P; if (!P) return; let b = P.t.findIndex((t, k) => snd.pos < (P.t[k + 1] ?? 1e9) && snd.pos >= t); if (b < 0) b = snd.pos < P.t[0] && snd.pos > P.t[0] - .45 ? 0 : -1; if (b < 0) return; const len = P.t[b + 1] - P.t[b]; if (P.t[b + 1] - snd.pos < Math.min(.42, len * .22) && b + 1 < P.c.length) b++; if (b >= P.c.length) return;
  snd.latched.bar = b; if (G.res[b] !== undefined) return; const ok = c == P.c[b], late = snd.pos - P.t[b] > len * .55; G.res[b] = ok ? (late ? 1 : 2) : 0; judge(b, ok, late, e);
}
function judge(b, ok, late, e) {
  const sp = G.sp, cell = $('lane').children[b % 8]; e?.classList.add(ok ? 'gd' : 'bd'); setTimeout(() => e?.classList.remove('gd', 'bd'), 380); if (cell) { cell.className = (ok ? 'ok' : 'no') + ' cur'; cell.querySelector('span').textContent = ok ? chordName(snd.part.P.c[b], sp) : '✕'; }
  G.n++; if (!ok) { G.bad++; G.hot = 0; st.stare = st.t + 1.6; feel({ 'razvan-m': -.12, andrei: -.04, vlad: -.05, 'razvan-r': -.03 }); return banter(X.L.wrong); }
  G.good++; G.spSum += sp; if (sp) G.spiced++; G.flat = sp ? 0 : G.flat + 1; G.hot = sp >= 3 ? G.hot + 1 : 0; const k = late ? .4 : 1;
  const F = [{ 'razvan-m': .07, andrei: G.free ? -.06 : 0, vlad: .01, 'razvan-r': .01 }, { 'razvan-m': .02, andrei: .06, vlad: .04, 'razvan-r': .06 }, { 'razvan-m': -.02, andrei: .08, vlad: .06, 'razvan-r': .08 }, { 'razvan-m': -.08, andrei: .09, vlad: .03, 'razvan-r': .06 }, { 'razvan-m': -.13, andrei: .08, vlad: -.03, 'razvan-r': .03 }][sp]; for (const w in F) F[w] *= F[w] > 0 ? k : 1; feel(F);
  if (sp >= 3) { st.P['razvan-m'].gaze = { at: 'cam', until: st.t + 1.8 }; if (Math.random() < .55) banter(X.L.hot); } else if (sp && Math.random() < .4) { const l = pick(X.L.sweet); st.P[l[0]].gaze = { at: 'cam', until: st.t + 1.6 }; banter(l); } else if (G.free && G.flat > 2) banter(X.L.plain);
  if (st.live) G.v = (G.v || 3) * (1.18 + sp * .13) + 2 | 0;
}
/* plays a part; resolves at its end, or 'halt' when the band stops you */
function playPart(kind, from = 0) {
  G.res = {}; G.bar = -1; G.genre = kind == 'reggae' || kind == 'ska'; G.kind = kind; st.genre = G.genre ? kind : null; st.lights(); $('play').hidden = false; lane(); snd.latched = null; for (let i = 0; i < from; i++) G.res[i] = 2; snd.start(kind, from); st.ty = 0; st.tp = baseP(); const r = run, P = snd.part.P;
  return new Promise((ok, no) => { const f = () => { if (r != run) return no(new Gone()); if (G.halt) { G.halt = 0; return ok('halt'); } if (!snd.part) return ok('stop'); const p = snd.pos; let b = -1; while (b + 1 < P.c.length && P.t[b + 1] <= p) b++; if (b != G.bar) { if (G.bar >= from && G.res[G.bar] === undefined) { G.res[G.bar] = -1; G.miss++; const c = $('lane').children[G.bar % 8]; c.className = 'no'; c.querySelector('span').textContent = '–'; feel({ andrei: -.03, 'razvan-m': -.03, vlad: -.03, 'razvan-r': -.02 }); if (G.miss > 1) banter(X.L.miss); } G.bar = b; onBar(kind, b, P); }
    const c = $('lane').children[b % 8]; if (c && b >= 0) c.querySelector('i').style.transform = `scaleX(${clamp((p - P.t[b]) / (P.t[b + 1] - P.t[b]), 0, 1)})`;
    if (AUTO && b >= 0 && G.res[b] === undefined && p - P.t[b] > .03) { if (G.free) spice(qs.get('pic') ? +qs.get('pic') : [0, 1, 2, 1, 2, 3][b % 6]); hit(G.set.indexOf(P.c[b])); }
    if (p > P.t[P.c.length] + .05) { const w = voicing(P.c[0], G.sp); snd.chord(P.c[0], G.sp, .55); st.playKeys(w); snd.stop(1.2); setTimeout(() => st.playKeys(null), 1500); return ok('end'); } requestAnimationFrame(f); }; f(); });
}
function askLive(L) { banter.t = performance.now() + 4000; say(L.live, 2600).catch(() => {}); ask([['da', 'Hai, live!'], ['nu', 'După piesă']], true).then((v) => { if (v == 'da') { st.live = true; G.v = 3; $('live').hidden = false; feel({ vlad: .3, 'razvan-m': -.16 }); say(L.liveYes).then(() => say(L.liveYesM)).catch(() => {}); fans(); } else { feel({ vlad: -.14, 'razvan-m': .08 }); say(L.liveNo).catch(() => {}); } }).catch(() => {}); setTimeout(() => { if (!$('ask').hidden && $('ask').className == 'up') $('ask').lastChild.click(); }, 7000); }
function onBar(kind, b, P) {
  if (b < 0) return; const ls = $('lane').children; if (b % 8 == 0) for (let i = 0; i < 8; i++) { ls[i].className = ''; ls[i].querySelector('i').style.transform = 'scaleX(0)'; }
  for (let i = 0; i < 8; i++) { const j = b - b % 8 + i; ls[i].classList.toggle('cur', i == b % 8); if (j >= b && G.res[j] === undefined) ls[i].querySelector('span').textContent = G.known[P.c[j] + (j % 4)] && G.free ? chordName(P.c[j], 0) : '?'; } if (b > 0 && G.res[b - 1] > 0) G.known[P.c[b - 1] + ((b - 1) % 4)] = 1;
  if (st.bookOpen && b - G.bookBar >= 3) { book(false); if (!G.flip) { G.flip = 1; goal('S-a închis singură agenda. Clasic.'); } }
  if (kind == 'A') {
    if (b == 0) goal('Un acord pe măsură. Uită-te în agendă dacă nu-l știi.'); if (b == 4 && G.good > 2) banter(X.L.good4);
    if (b == 5 && !G.free) banter(X.L.boredA); if (b == 6 && !G.free) { G.free = 1; $('spice').className = ''; setTimeout(() => G && say(X.L.unlock).catch(() => {}), 1400); goal('Alege 7, 9, 11 sau 13, apoi acordul. Câte suportă trupa?'); }
    if (b == 10 && !G.liveAsked) { G.liveAsked = 1; askLive(X.L); }
    if (G.hot >= 3 && !G.halted && b < 13) { G.halted = 1; G.halt = 1; }
  } else { if (b == 0) goal(kind == 'B' ? 'Ca pe disc. Fără surprize.' : 'Tu ții acordul, contratimpul vine singur.'); if (b == 4 || b == 10) banter(kind == 'B' ? X.L.inB[b == 4 ? 0 : 1] : X.L.inGenre[b == 4 ? 0 : 1 + (Math.random() * 2 | 0)]); if (b % 4 == 3 && G.genre) feel({ andrei: .06, 'razvan-r': .06, vlad: .06, 'razvan-m': -.04 }); if (kind == 'B' && b % 4 == 3) feel({ 'razvan-m': .06 }); }
}
async function fans() { try { while (st.live) { $('views').textContent = G.v; const p = el('p', '', pick(S.who == 'andrei' ? X.FANS_ANDREI : X.FANS)); $('fans').append(p); while ($('fans').children.length > 3) $('fans').firstChild.remove(); await wait(1500); } } catch (e) { if (!(e instanceof Gone)) throw e; } }
async function arrive() { st.bored = true; const sat = wander(true); $('veil').style.opacity = 0; await wait(900); (S.who == 'andrei' ? X.DL : X.L).idle.reduce((p, l) => p.then(() => (st.free && !G.met ? say(l) : 0)), Promise.resolve()).catch(() => {}); await sat; await wait(1300); st.tp = baseP(); }
async function chapter() {
  snd.tone_ = 'rhodes'; G = { sp: 0, res: {}, good: 0, bad: 0, miss: 0, n: 0, spSum: 0, spiced: 0, flat: 0, hot: 0, known: {}, bar: -1, set: [] }; for (const w in mood) delete mood[w]; Object.assign(mood, { [band()[0]]: .5, 'razvan-m': .6, vlad: .55, 'razvan-r': .6 }); moods(); snd.brush = false; $('song').textContent = X.SONG[S.song]; goal(''); $('hud').hidden = false; for (const k of ['play', 'live', 'ask', 'bBook']) $(k).hidden = true; $('fans').innerHTML = ''; $('moods').style.visibility = 'hidden'; $('spice').className = 'lock'; st.live = false; st.genre = null; st.lights(); page = 0; drawPage(0); if (S.who == 'andrei') { Object.assign(G, { hits: 0, fills: 0, rude: 0 }); await DR.chapter(); return finish(); } pads();
  await arrive();
  G.canBook = true; $('bBook').hidden = false; goal('Găsește piesa în agendă.'); st.ty = 0; const r = run; const seen = new Promise((ok, no) => (G.onSeen = () => (r == run ? ok() : no(new Gone())))); if (AUTO) setTimeout(() => { if (r != run) return; book(true); drawPage(2); }, 600); await say(X.L.firstBook); await seen; goal('Asta e. Ține minte cele patru acorduri.'); await wait(1600); const t = ask([['go', 'Gata, trei, patru!']]); await t; book(false); $('moods').style.visibility = ''; st.bored = false;
  let res = await playPart('A');
  if (res == 'halt') { const at = G.bar - (G.bar % 4); snd.stop(.3, true); st.playKeys(null); $('ask').hidden = true; st.stare = st.t + 9; feel({ 'razvan-m': -.12, andrei: .1 }); goal('…'); await wait(1300); for (const l of X.L.halt) await say(l); G.hot = 0; spice(1); res = await playPart('A', at); }
  $('play').hidden = true; $('ask').hidden = true; book(false); $('bBook').hidden = true; await wait(1100); for (const l of X.L.before) await say(l); goal('Ce sunet pui la clape?');
  for (const l of X.L.synth) await say(l); const sy = await ask([['ep', 'Rămân pe Wurli', 'e frumos și cald, gata'], ['synth', 'Bine, pun synth', 'doar azi']]); snd.tone_ = sy == 'synth' ? 'synth' : 'rhodes'; feel(sy == 'synth' ? { 'razvan-m': .18, andrei: .02 } : { 'razvan-m': -.06, andrei: .05 }); snd.chord(SONGS[S.song].A.c[0], 1, .5); setTimeout(() => snd.release(.3), 1200); for (const l of X.L[sy == 'synth' ? 'syn' : 'ep']) await say(l); goal('Schimbi piesa?');
  const g = await ask([['reggae', 'O tragem în reggae', 'Andrei zâmbește, Răzvan M. nu'], ['ska', 'Ska, mai repede', 'trompeta e deja scoasă'], ['B', 'La fel, ca pe disc', 'varianta sigură']]); G.genreSel = g; for (const l of X.L[g]) await say(l); if (g != 'B') feel({ andrei: .2, 'razvan-r': .2, vlad: .15, 'razvan-m': -.15 }); else feel({ 'razvan-m': .25, andrei: -.15 }); if (G.canBook) $('bBook').hidden = false;
  await playPart(g); $('play').hidden = true; $('bBook').hidden = true; book(false); await wait(1700); finish();
}
const DR = drums({ edges, $, S, snd, el, wait, say, banter, feel, goal, ask, pick, AUTO, voicing, baseP, raf: (f) => requestAnimationFrame(f), gone: () => new Gone(), live: () => { const r = run; return () => r == run; }, askLive, arrive, get st() { return st; }, get G() { return G; } });
/* ---------- walking around the room ---------- */
const SPOTS = [[1.6, .612, 2.1], [.25, .425, 2.34], [1.98, 1.235, -3.54]]; let capo = null;
function wander(tasks) {
  const r = run, done = {}, P = st.P, A = S.who == 'andrei', D = tasks && A ? X.DO_ANDREI : X.DO, TD = A ? X.TODO_ANDREI : X.TODO, n = {}, next = (k, l) => l[(n[k] = (n[k] ?? -1) + 1) % l.length], pt = (x, z) => () => ({ x, z }), who = (w) => () => P[w].root.position, talk = (l) => { G && (G.met = 1); P[l[0]].gaze = { at: 'cam', until: st.t + 4 }; say(l).catch(() => {}); };
  const kn = {}; const list = () => { $('todo').innerHTML = tasks ? Object.keys(TD).map((k) => `<span class="${done[k] ? 'ok' : ''}">${done[k] ? '✓' : '○'} ${TD[k]}${k == 'knock' && !done[k] ? ` (${Object.keys(kn).length}/4)` : ''}</span>`).join('') : ''; };
  const ok = (k, l) => { done[k] = 1; list(); snd.tick(2); talk(l); feel({ andrei: .05, gion: .05, [l[0]]: .2 }); if (Object.keys(done).length == 3) setTimeout(() => { if (r == run && st.free) talk(D.all); }, 3600); };
  capo?.removeFromParent(); capo = null; let has = false; if (tasks) { const c = (capo = new T.Group()), s = SPOTS[Math.random() * SPOTS.length | 0]; if (A) { const m = mat('#c9ccd0', .2, 1); box(.06, .012, .012, m, 0, .012, 0, c, .003); box(.013, .012, .05, m, 0, .012, .028, c, .003); } else { box(.075, .012, .014, mat('#101012', .35), 0, .012, 0, c, .004); box(.07, .01, .012, mat('#c9ccd0', .2, 1), 0, .034, .004, c, .003).rotation.z = .22; box(.012, .034, .014, mat('#c9ccd0', .2, 1), -.036, .022, 0, c, .003); } const g = mesh(new T.SphereGeometry(.05, 12, 10), new T.MeshBasicMaterial({ color: '#ffe0a0', transparent: true, opacity: .16, depthWrite: false }), 0, .02, 0, c); g.castShadow = g.receiveShadow = false; c.position.set(...s); c.rotation.y = 1; st.scene.add(c); if (room.bassAmp) room.bassAmp.userData.led.material.color.set('#2a0a08'); }
  const tapWho = (w) => { const i = next(w, w == 'gion' ? X.TAPS_GION : X.TAPS[w]); talk([w, i]); };
  let end; const p = new Promise((yes, no) => (end = () => (r == run ? yes() : no(new Gone()))));
  const knock = (id, k, x, z, r) => ({ at: typeof x == 'function' ? x : pt(x, z), r, t: 'Bate în ' + { sofa: 'canapea', nord: 'Nord', bass: 'amplificator', horn: 'boxă', orange: 'amplificator', mic: 'stativ' }[id], on: () => !kn[id] || done.knock, fn: () => { [0, 170, 340, 510].forEach((d) => setTimeout(() => { if (r_() && st.free) snd.knock(k); }, d + 40)); st.air = st.t; kn[id] = 1; list(); setTimeout(() => { if (!r_()) return; if (Object.keys(kn).length > 3 && !done.knock) ok('knock', D.knockDone); else talk(D.knock[id]); }, 750); } }), r_ = () => r == run;
  const items = tasks && A ? [
    { at: pt(-.84, -2.2), r: 1.7, t: () => (has && !done.key ? 'Acordează premierul' : 'Treci la tobe'), fn: () => { if (has && !done.key) { [0, 380, 760].forEach((d, i) => setTimeout(() => { if (r == run) { snd.brush = i < 2; snd.drum('snare', .7 + i * .15); } }, d)); goal(''); setTimeout(() => r == run && ok('key', D.keyDone), 1300); done.key = 1; return; } wk.leave(); st.sit(); capo?.removeFromParent(); end(); } },
    { at: who('razvan-r'), r: 1.5, t: 'Vorbește cu Răzvan R.', fn: () => tapWho('razvan-r') },
    { at: who('razvan-m'), r: 1.5, t: 'Vorbește cu Răzvan M.', fn: () => tapWho('razvan-m') },
    { at: who('vlad'), r: 1.5, t: () => (!done.photo && n.vl ? 'Ia telefonul pentru poză' : 'Vorbește cu Vlad'), fn: () => { if (!done.photo) { if (n.vl) photo().then((v) => v && ok('photo', D.photoOk)).catch(() => {}); else { n.vl = 1; talk(D.photoAsk); } } else tapWho('vlad'); } },
    { at: who('gion'), r: 1.9, t: 'Vorbește cu Gion', fn: () => tapWho('gion') },
    knock('sofa', 'soft', -.9, 2.25, 1.25), knock('nord', 'keys', -.42, .95, 1.1), knock('bass', 'box', -3.1, -.75, 1.25), knock('horn', 'box', HORN[0], HORN[2], 1.15), knock('orange', 'wood', 1.62, 2.12, 1.05), knock('mic', 'metal', () => P['razvan-r'].kin[0].position, 0, .8),
    { at: () => capo.position, r: 1.35, t: 'Ia cheia de tobe', on: () => !!capo?.parent && !has, fn: () => { has = true; capo.removeFromParent(); snd.tick(2); goal(D.keyGot); } },
  ] : [
    { at: tasks ? pt(0, .95) : pt(-.3, 2.45), r: tasks ? 1.25 : 1.3, t: tasks ? 'Treci la clape' : 'Încă o tură, de la capăt', fn: () => { wk.leave(); if (tasks) st.sit(); capo?.removeFromParent(); end(); } },
    { at: who('razvan-r'), r: 1.5, t: () => (has && !done.capo ? 'Dă-i capodastrul' : 'Vorbește cu Răzvan R.'), fn: () => { if (tasks && !done.capo) { if (has) { ok('capo', D.capoGive); goal(''); } else if (n.ca) tapWho('razvan-r'); else { n.ca = 1; talk(D.capoAsk); } } else tapWho('razvan-r'); } },
    { at: who('razvan-m'), r: 1.5, t: 'Vorbește cu Răzvan M.', fn: () => { if (tasks && !done.amp && !n.am) { n.am = 1; talk(D.ampAsk); } else tapWho('razvan-m'); } },
    { at: who('vlad'), r: 1.5, t: () => (tasks && !done.photo && n.vl ? 'Ia telefonul pentru poză' : 'Vorbește cu Vlad'), fn: () => { if (tasks && !done.photo) { if (n.vl) photo().then((v) => v && ok('photo', D.photoOk)).catch(() => {}); else { n.vl = 1; talk(D.photoAsk); } } else tapWho('vlad'); } },
    { at: pt(-.84, -2.2), r: 1.75, t: 'Vorbește cu Andrei', fn: () => { if (tasks) P.andrei.shades.pending = true; tapWho('andrei'); } },
    { at: () => { const c = st.kit.cr.getWorldPosition(new T.Vector3()); return c; }, r: .95, t: 'Lovește cinelul', fn: () => { snd.crashHit(); st.crash = st.t; talk(next('cr', D.crash)); } },
    { at: pt(HORN[0], HORN[2]), r: 1.15, t: 'Suflă în trompetă', fn: () => { snd.blow(); talk(next('ho', D.horn)); } },
    { at: pt(-3.1, -.75), r: 1.25, t: 'Pornește amplificatorul', on: () => tasks && !done.amp, fn: () => { room.bassAmp.userData.led.material.color.set('#ff3a24'); snd.hum(); ok('amp', D.ampOn); } },
    { at: pt(1.62, 2.12), r: 1.05, t: 'Umblă la butoane', on: () => !(capo?.parent && capo.position.z > 2 && capo.position.x > 1), fn: () => { snd.tick(3); talk(D.orange[0]); } },
    { at: () => capo.position, r: 1.35, t: 'Ia capodastrul', on: () => !!capo?.parent && !has, fn: () => { has = true; capo.removeFromParent(); snd.tick(2); goal(D.capoGot); } },
    ...(tasks ? [] : [{ at: who('gion'), r: 1.9, t: 'Vorbește cu Gion', fn: () => tapWho('gion') }]),
  ];
  if (tasks && !A) room.bassAmp?.userData.led.material.color.set('#2a0a08'); if (tasks && A && room.bassAmp) room.bassAmp.userData.led.material.color.set('#ff3a24'); wk.enter(2.85, -.45, 1.4, items); list(); goal(wk.fine ? 'W A S D ca să mergi. Click și mișcă mouse-ul ca să te uiți. E ca să atingi.' : 'Stânga: mergi. Dreapta: te uiți în jur.');
  if (tasks) setTimeout(() => { if (r == run && st.free && !AUTO) talk(D.start); }, 100000); if (AUTO) setTimeout(() => r == run && items[0].fn(), 900); return p;
}
async function photo() {
  const r = run; wk.busy = true; wk.free(); $('snap').hidden = false; $('bub').hidden = true; $('todo').hidden = true; wk.busy = false; st.cam.fov = innerWidth < innerHeight ? 113 : 74; st.cam.updateProjectionMatrix(); const items = wk.items; wk.items = []; let tm;
  const back = () => { clearInterval(tm); $('snap').hidden = true; st.resize(); if (wk.on) { $('todo').hidden = false; wk.items = items; } };
  const n = await new Promise((yes, no) => { tm = setInterval(() => { if (r != run) { back(); return no(new Gone()); } const k = st.inFrame(); $('snap').querySelector('p').textContent = `${k} din 4 în cadru`; }, 120); $('noShot').onclick = () => { back(); yes(0); }; $('shot').onclick = () => { const k = st.inFrame(); if (k < 4) { say(X.DO.photoFew).catch(() => {}); return; } yes(k); }; });
  if (!n) return 0; st.render(); const c = document.createElement('canvas'), W = gl.width, H = gl.height, x = W * .07, y = H * .09, w = W * .86, h = H * .71, s = Math.min(1.6, 1600 / w); c.width = w * s; c.height = h * s; const k = c.getContext('2d'); k.drawImage(gl, x, y, w, h, 0, 0, c.width, c.height); const f = Math.max(26, c.width * .034); k.font = `italic ${f}px "Instrument Serif"`; k.fillStyle = '#efe9dc'; k.shadowColor = '#000'; k.shadowBlur = 8; k.fillText('Adam’s Nest, la repetiție. Miercuri, 23:19', f * .8, c.height - f * .8);
  const u = c.toDataURL('image/jpeg', .92); snd.noise(snd.now, .012, 3000, 2, .4, 'bandpass', snd.out); $('pic').querySelector('img').src = u; $('pSave').href = u; $('pic').hidden = false; wk.busy = true; await new Promise((yes) => ($('pOk').onclick = yes)); $('pic').hidden = true; wk.busy = false; back(); if (r != run) throw new Gone(); return n;
}
async function roam() {
  strolling = true; const r = ++run; st.setWho('all'); $('end').hidden = true; $('hud').hidden = false; for (const k of ['play', 'live', 'ask', 'bBook', 'book']) $(k).hidden = true; $('moods').style.visibility = 'hidden'; st.live = false; st.genre = null; st.bored = false; st.lights();
  wander(false).then(() => { snd.stop(.4); start(true); }).catch(() => {}); goal('Plimbă-te cât cântă ei. Se aude altfel lângă fiecare.');
  try { for (let i = 0; r == run && st.free; i++) { const k = i % 2 ? 'B' : 'A'; snd.start(k); while (r == run && st.free && snd.part && snd.pos < snd.part.P.t[snd.part.P.c.length]) await wait(120); if (r == run && st.free) snd.stop(.5); await wait(900); } } catch (e) { if (!(e instanceof Gone)) throw e; }
}
function finish() {
  const A = S.who == 'andrei', a = G.good ? G.spSum / G.good : 0, tot = A ? G.n : G.n + G.miss, acc = tot ? G.good / tot : 0, k = acc < .55 ? 'rusty' : A ? (G.rude > 3 ? 'solo' : G.genreSel != 'B' ? 'jam' : !G.fills && !G.rude ? 'metronom' : 'gust') : a >= 2.4 ? 'jazz' : G.genreSel != 'B' ? 'jam' : a < .6 ? 'vinil' : 'gust', [h, p] = (A ? X.END_ANDREI : X.END)[k], lv = (v) => (v > .66 ? 'hi' : v > .33 ? 'mid' : 'lo'), e = $('end'), other = S.song == 'viktoria' ? 'mai-mult' : 'viktoria'; $('hud').hidden = true; $('bub').hidden = true; bub = null;
  e.firstElementChild.innerHTML = `<p class="k">${X.SONG[S.song]} · ${{ reggae: 'versiunea reggae', ska: 'versiunea ska', B: 'ca pe disc' }[G.genreSel]}</p><h2>${h}</h2><p class="s">${p}</p><p>${A ? `${G.good} din ${tot} lovituri la locul lor, ${G.fills} fill-uri unde era loc${G.rude ? `, ${G.rude} unde nu` : ''}` : `${G.good} din ${tot} acorduri, ${G.spiced} condimentate`}${st.live ? `, ${G.v} oameni pe live` : ''}</p><p class="ag">${A ? 'Scris pe grup, la 01:12' : 'Notat în agendă'}: <i>${pick(A ? X.NOTES_ANDREI : X.NOTES)}</i></p><div class="vd">${band().map((w) => `<div><img src="img/${w}.jpg" alt=""><span><small>${X.NAME[w]}</small><p>${X.VERDICT[w][lv(mood[w])]}</p></span></div>`).join('')}</div><button class="big" id="eA">Încă o dată</button><div class="row"><button id="eS">Cealaltă piesă: ${X.SONG[other]}</button><button id="eW">Ca ${S.who == 'gion' ? 'Andrei, la tobe' : 'Gion, la clape'}</button></div><div class="row one"><button id="eR">Plimbă-te prin sală cât cântă ei</button></div><button class="lnk" id="eM">Înapoi la început</button>`; e.hidden = false; e.scrollTop = 0; st.live = false; window.__done = { k, acc, a, mood: { ...mood }, G: { good: G.good, bad: G.bad, miss: G.miss, n: G.n, fills: G.fills, rude: G.rude, halted: G.halted } };
  const again = () => { e.hidden = true; start(true); }; $('eR').onclick = roam; $('eA').onclick = again; $('eS').onclick = () => { S.song = other; opts(); again(); }; $('eW').onclick = () => { S.who = S.who == 'gion' ? 'andrei' : 'gion'; opts(); again(); }; $('eM').onclick = menu;
}
/* ---------- pause: the music, the story and everybody in the room stop together ---------- */
let pLock = false, pAt = 0, strolling = false;
function pause(on) {
  if (on == paused || (on && (!$('title').hidden || !$('end').hidden || !$('pic').hidden))) return; paused = on; pAt = performance.now(); $('pause').hidden = !on;
  if (!on) { snd.c?.resume(); if (pLock && wk.on) wk.lock(); pLock = false; return; }
  snd.c?.suspend(); dr = null; wk.k = {}; wk.stick = wk.look = null; $('joy').hidden = true; if (document.pointerLockElement) { pLock = true; wk.free(); }
  const seat = S.who == 'gion' ? 'clape' : 'tobe', roaming = st.free && strolling; $('pS').textContent = roaming ? 'Trupa te așteaptă. Nimeni nu pleacă la țigară.' : 'Toți stau pe loc până te întorci.'; $('pPlay').textContent = roaming ? `Cântă și tu, la ${seat}` : 'Ia-o de la capăt'; $('pStyle').textContent = 'Schimbă pe stil ' + (S.style ? 'A' : 'B'); $('pGo').focus({ preventScroll: true });
}
const leave = (f) => () => { pLock = false; pause(false); f(); };
$('pGo').onclick = () => pause(false); $('pPlay').onclick = leave(() => start(true)); $('pM').onclick = leave(() => menu()); $('pStyle').onclick = () => { setStyle(S.style ? 0 : 1); opts(); $('pStyle').textContent = 'Schimbă pe stil ' + (S.style ? 'A' : 'B'); };
addEventListener('keydown', (e) => { if (e.code == 'Escape') { if (!e.repeat && performance.now() - pAt > 250) pause(!paused); e.preventDefault(); } if (paused) e.stopImmediatePropagation(); }, true);
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && wk?.on && !paused && performance.now() - (wk.freed || -1e4) > 400) { pLock = true; pause(true); } }); // Esc while the mouse is held
function menu() { run++; idle.quiet(); snd.hush(); snd.stop(.1); G = null; wk.leave(); wk.busy = false; st.free = null; $('snap').hidden = $('pic').hidden = true; for (const k of ['hud', 'phone', 'end', 'book', 'bub']) $(k).hidden = true; bub = null; st.bookOpen = false; st.live = false; st.genre = null; st.playKeys(null); $('veil').style.opacity = 1; $('title').hidden = false; opts(); }
async function start(skip) {
  strolling = false;
  run++; wk.leave(); wk.busy = false; st.free = null; $('snap').hidden = $('pic').hidden = true; const r = run; snd.hush(); snd.stop(.05); st.playKeys(null); st.setWho(S.who); $('title').hidden = true; $('end').hidden = true; $('phone').hidden = true; $('veil').style.opacity = 1; const go = $('go');
  try { const ld = snd.init().then(() => Promise.all([snd.load(S.song), Promise.race([snd.loadVoices(), new Promise((ok) => setTimeout(ok, 4000))])])); /* the first line should already have its voice, but never hold the start for long */ ld.catch(() => {}); if (!skip) { await chat(); await calendar(); $('phone').hidden = true; await wait(500); } await ld; if (r != run) return; await chapter(); }
  catch (e) { if (e instanceof Gone) return; console.error(e); if (r == run) { menu(); go.textContent = 'Ceva nu s-a încărcat. Încearcă din nou'; } }
}
/* ---------- input + loop ---------- */
const tapN = {}; let dr = null; const gl = $('gl'); gl.addEventListener('pointerdown', (e) => { if (st.free) return; if (G?.drum && !$('play').hidden) { const n = st.drumAt(e.clientX, e.clientY); if (n) return DR.hit(n); } dr = { x: e.clientX, y: e.clientY, ty: st.ty, tp: st.tp, m: 0 }; gl.setPointerCapture(e.pointerId); });
gl.addEventListener('pointermove', (e) => { if (!dr) return; const dx = e.clientX - dr.x, dy = e.clientY - dr.y; dr.m = Math.max(dr.m, Math.hypot(dx, dy)); if (dr.m > 6) { st.ty = clamp(dr.ty - dx * .0035, -1.5, 1.5); st.tp = clamp(dr.tp - dy * .003, -.95, .4); } });
gl.addEventListener('pointerup', (e) => { if (dr && dr.m <= 6 && G?.idle) { const w = st.pick(e.clientX, e.clientY); if (w) { st.P[w].gaze = { at: 'cam', until: st.t + 3 }; { const n = (tapN[w] = (tapN[w] ?? -1) + 1); say([w, X.TAPS[w][n % X.TAPS[w].length]]).catch(() => {}); } } } dr = null; }); gl.addEventListener('pointercancel', () => (dr = null));
addEventListener('keydown', (e) => { if (DR.key(e) || G?.drum) return; if (e.repeat || !G || $('play').hidden) return; const n = +e.key; if (n >= 1 && n <= G.set.length) hit(n - 1); const q = 'qwert'.indexOf(e.key.toLowerCase()); if (q >= 0) spice(q); if (e.key == ' ' && e.target.tagName != 'BUTTON') { e.preventDefault(); if (G.canBook) book(!st.bookOpen); } });
$('bBook').onclick = () => book(true); $('pClose').onclick = () => book(false); $('pNext').onclick = () => drawPage((page + 1) % PAGES.length); $('pPrev').onclick = () => drawPage((page + PAGES.length - 1) % PAGES.length); $('pg').onclick = $('pNext').onclick; $('bStyle').onclick = () => { setStyle(S.style ? 0 : 1); opts(); }; $('bMenu').onclick = () => pause(true); $('go').onclick = () => start(false); $('skip').onclick = () => start(true);
document.addEventListener('visibilitychange', () => { if (!snd.c) return; if (document.hidden) snd.c.suspend(); else if (!paused) snd.c.resume(); });
let lt = 0, slow = 0, fc = 0, cut = null, steady = false; function frame(now) {
  requestAnimationFrame(frame); const raw = (now - lt) / 1000, dt = Math.min(.05, raw); lt = now; if (!$('title').hidden || !$('phone').hidden) return; if (paused) return st.render(); // nothing 3D on screen / nobody moves
  if (raw < .2) { slow += (raw - slow) * .03; if (++fc > 120 && !steady) { if (cut && slow > cut.slow * .9) { st.pr = cut.pr; st.resize(); steady = true; } /* fewer pixels did not help: the phone itself holds back the frame rate (battery saver), so give the sharpness back */ else if (slow > .026 && st.pr > .9) { cut = { pr: st.pr, slow }; st.pr = Math.max(.9, st.pr * .8); st.resize(); fc = 0; } } }
  if (st.walkT) { st.walk = Math.min(1, st.walk + dt / st.walkT); if (st.walk == 1) st.walkT = 0; }
  wk.tick(dt || .001); if (st.free && snd.part) { const q = st.P, o = (w) => q[w].root.position; snd.place(st.free.x, st.free.z, st.yaw, { drums: st.kit.g.position, bass: o('razvan-m'), guitar: S.song == 'viktoria' ? o('razvan-r') : o('vlad'), vocals: o(S.song == 'viktoria' ? 'vlad' : 'razvan-r') }); }
  const P = snd.part?.P, p = snd.pos; let beat = 0; if (P) { let b = 0; while (b + 1 < P.c.length && P.t[b + 1] <= p) b++; beat = b * 4 + (p - P.t[b]) / (P.t[b + 1] - P.t[b]) * 4; }
  if (snd.vo) { const h = st.P[snd.vo.who]?.wp('Head'); if (h) { const c = st.cam.position, dx = h.x - c.x, dz = h.z - c.z, d = Math.hypot(dx, dz), y = st.cam.rotation.y; snd.voiceAt(Math.min(1.3, 2.4 / (1 + d * .6)), clamp((dx * Math.cos(y) - dz * Math.sin(y)) / (d + .8) * .8, -.8, .8)); st.P[snd.vo.who].say = snd.mouth(snd.vo.who); } } for (const k in st.P) if (snd.vo?.who != k) st.P[k].say = idle.mouth(k); st.song = S.song; st.quiet = !!snd.vo; idle.tick($('end').hidden && $('pic').hidden);
  st.tick(dt, { on: !!P, beat, kind: snd.part?.kind || '', vox: snd.level('vocals'), singer: S.song == 'viktoria' ? 'vlad' : 'razvan-r' }); st.render(); placeBub();
}
addEventListener('resize', () => st?.resize());
opts(); setStyle(S.style); st = new Stage(gl); wk = new Walk(st, snd); idle = new Idle(snd, st); st.load().then(() => { st.tp = baseP(); setStyle(S.style); moodsInit(); st.tick(.016, { on: false, beat: 0, kind: '', vox: 0 }); st.render(); $('go').disabled = $('skip').disabled = false; $('go').textContent = 'Scrie pe grup'; requestAnimationFrame(frame); window.__g = { roam, idle, st, snd, S, wk, get G() { return G; }, get fps() { return 1 / slow; } }; document.title = 'Repetiția · prototip'; if (AUTO) start(qs.has('sala')); }).catch((e) => { console.error(e); $('go').textContent = 'Nu s-a putut încărca sala. Reîncarcă pagina.'; });
function moodsInit() { for (const w of band()) mood[w] = .5; }
