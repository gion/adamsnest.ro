// The way in, one step after another, done with the hands and not with menus:
// pick who you are, the phone buzzes, type the answers, drag the rehearsal through the calendar, put a record on, push the door.
import * as X from './text.js';
export function intro(E) {
  const { $, S, el, snd, AUTO, COL, wait, live, gone, pick, clamp } = E, W = X.WAY, WHO = Object.keys(X.WHO), wide = matchMedia('(min-aspect-ratio:1/1)');
  /* resolves with done(v); rejects as soon as this playthrough is left */
  const till = (f) => new Promise((ok, no) => { const r = live(), iv = setInterval(() => { if (!r()) { clearInterval(iv); no(gone()); } }, 120); f((v) => { clearInterval(iv); ok(v); }); });
  const drag = (e, on) => {
    let d = null; e.addEventListener('pointerdown', (v) => { if (d) return; d = { id: v.pointerId, x: v.clientX, y: v.clientY, m: 0 }; try { e.setPointerCapture(v.pointerId); } catch (x) {} on.start?.(v); });
    e.addEventListener('pointermove', (v) => { if (d?.id != v.pointerId) return; const x = v.clientX - d.x, y = v.clientY - d.y; d.m = Math.max(d.m, Math.hypot(x, y)); on.move(x, y, v); });
    const up = (v) => { if (d?.id != v.pointerId) return; const q = d; d = null; const ok = v.type == 'pointerup'; on.end(ok ? v.clientX - q.x : 0, ok ? v.clientY - q.y : 0, ok && q.m < 7, v); }; e.addEventListener('pointerup', up); e.addEventListener('pointercancel', up);
  };
  /* ---------- 1. who are you ---------- */
  const box = $('oWho'), dots = $('dots'); let cur = 0, lock = 0;
  WHO.forEach((w, i) => {
    const [n, r] = X.WHO[w], b = el('button', 'wh', `<img src="img/${w}.jpg" alt="" draggable="false"><span><b>${n}</b><small>${r}</small><em>${X.INTRO[w]}</em></span>`); b.setAttribute('aria-label', `${n}, ${r}`); let touch = false;
    b.onpointerdown = (e) => (touch = e.pointerType != 'mouse'); b.onpointerenter = (e) => { if (e.pointerType == 'mouse' && wide.matches) show(i); }; b.onfocus = () => { if (b.matches(':focus-visible')) show(i, true); };
    b.onclick = (e) => { if (wide.matches && touch && e.detail && i != cur) return show(i); choose(i); }; box.append(b);
    const d = el('button', '', ''); d.setAttribute('aria-label', n); d.onclick = () => show(i, true); dots.append(d);
  });
  function show(i, move) { cur = i; S.who = WHO[i]; [...box.children].forEach((b, k) => b.classList.toggle('on', k == i)); [...dots.children].forEach((b, k) => { b.classList.toggle('on', k == i); b.setAttribute('aria-pressed', k == i); }); $('hint').textContent = wide.matches ? W.pickWide : W.pick; $('skip').style.left = wide.matches ? `calc(${i / 6.3 * 100}vw + 18px)` : ''; /* on a wide screen it stands under the chosen one, so that the mouse does not cross the others on its way there */ if (move && !wide.matches) { lock = performance.now() + 500; box.scrollTo({ left: i * box.clientWidth, behavior: 'smooth' }); } }
  function choose(i) { if (box.classList.contains('go')) return; show(i); snd.init(); box.classList.add('go'); box.children[i].classList.add('me'); setTimeout(() => { E.start(false); reset(); }, 520); }
  const reset = () => { box.classList.remove('go'); box.querySelector('.me')?.classList.remove('me'); };
  box.addEventListener('scroll', () => { if (wide.matches || !box.clientWidth || performance.now() < lock) return; /* no width once the page is hidden */ const i = clamp(Math.round(box.scrollLeft / box.clientWidth), 0, WHO.length - 1); if (i != cur) show(i); }, { passive: true });
  addEventListener('keydown', (e) => { if ($('title').hidden) return; const d = { ArrowLeft: -1, ArrowRight: 1 }[e.code]; if (d) { e.preventDefault(); show(clamp(cur + d, 0, WHO.length - 1), true); } if (e.code == 'Enter' && !document.activeElement?.closest('button,a')) choose(cur); });
  const place = () => { show(WHO.indexOf(S.who)); if (!wide.matches) { lock = performance.now() + 300; box.scrollTo({ left: cur * box.clientWidth, behavior: 'instant' }); } }; addEventListener('resize', () => { if (!$('title').hidden) place(); });
  /* ---------- 2. the phone buzzes ---------- */
  async function ringing() {
    $('phone').hidden = false; const s = $('scr'); s.innerHTML = `<div class="lk"><time>21:07</time><small>${W.day}</small><div class="nt"></div><p></p></div>`; const nt = s.querySelector('.nt'), L = S.who == 'vlad' ? W.memo : X.CHAT.filter((m) => m.who).slice(0, 2).map((m) => ['ADAMS BAZA DE OPERATII', `${X.NAME[m.who]}: ${m.t}`, 'img/av-grup.jpg']); await wait(700); let open;
    const p = till((ok) => { open = ok; }); p.catch(() => {});
    for (const [a, t, i] of L) {
      const b = el('button', 'nf', `${i ? `<img src="${i}" alt="" draggable="false">` : '<u>!</u>'}<span><b>${a}</b>${t}</span>`); nt.prepend(b); snd.buzz(); navigator.vibrate?.([90, 60, 90]); s.classList.remove('bz'); void s.offsetWidth; s.classList.add('bz'); const lk = s.querySelector('.lk'); let used = false; const go = () => { if (used) return; used = true; lk.style.transition = 'transform .28s ease-in,opacity .28s'; lk.style.transform = 'translateY(-70%)'; lk.style.opacity = 0; snd.tick(1); setTimeout(open, 280); };
      drag(b, { start() { lk.style.transition = ''; }, move(x, y) { const u = Math.min(0, y); lk.style.transform = `translateY(${u}px)`; lk.style.opacity = 1 + u / 420; }, end(x, y, tap) { if (tap || y < -70) return go(); lk.style.transition = 'transform .25s,opacity .25s'; lk.style.transform = lk.style.opacity = ''; } }); b.onclick = (e) => { if (e.detail == 0) go(); }; await Promise.race([wait(1100), p]);
    }
    s.querySelector('.lk p').textContent = W.open; if (AUTO) setTimeout(open, 500); await p; s.classList.remove('bz');
  }
  /* ---------- 3. typing: any key will do, the fingers know the message ---------- */
  function write(sd, text) {
    const T = Array.from(text), step = Math.max(2, Math.ceil(T.length / 7)); let n = 0; sd.innerHTML = `<div class="wr"><p><span></span><i></i></p><button class="snd" disabled aria-label="Trimite">↑</button></div><div class="kb" role="button" tabindex="0" aria-label="${W.type}">${['qwertyuiop', 'asdfghjkl', 'zxcvbnm'].map((r) => `<div>${[...r].map((c) => `<i data-c="${c}">${c}</i>`).join('')}</div>`).join('')}</div>`;
    const ms = sd.previousElementSibling; ms.scrollTop = 1e6; const out = sd.querySelector('span'), send = sd.querySelector('.snd'), kb = sd.querySelector('.kb'), cap = sd.querySelector('.wr p'); cap.dataset.h = write.known ? '' : W.type;
    const add = (k) => { if (n >= T.length) return; write.known = 1; cap.dataset.h = ''; n = Math.min(T.length, n + step); out.textContent = T.slice(0, n).join(''); snd.key(); k ??= kb.querySelector(`[data-c="${T[n - 1].toLowerCase()}"]`); if (k) { k.classList.add('dn'); setTimeout(() => k.classList.remove('dn'), 110); } if (n >= T.length) { send.disabled = false; sd.classList.add('full'); } };
    let off; return till((ok) => {
      kb.onpointerdown = (e) => { e.preventDefault(); add(e.target.closest('i')); }; cap.onpointerdown = () => add(); send.onclick = () => ok();
      const kd = (e) => { if (e.repeat || e.metaKey || e.ctrlKey || $('phone').hidden) return; if (e.key == 'Enter') { e.preventDefault(); if (n >= T.length) ok(); else add(); } else if (e.key.length == 1) { e.preventDefault(); add(kb.querySelector(`[data-c="${CSS.escape(e.key.toLowerCase())}"]`)); } }; addEventListener('keydown', kd); off = () => removeEventListener('keydown', kd); if (AUTO) { const iv = setInterval(() => { add(); if (n >= T.length) { clearInterval(iv); ok(); } }, 40); }
    }).finally(() => { off(); sd.classList.remove('full'); sd.innerHTML = '<button disabled>&nbsp;</button>'; });
  }
  /* the poll in the chat really takes a vote, for whoever hurries */
  async function vote(e) { if (S.who == 'razvan-m') return wait(1500); e.classList.add('can'); let t; const bs = [...e.querySelectorAll('div')]; bs.forEach((d) => { d.tabIndex = 0; d.setAttribute('role', 'button'); d.onclick = () => { if (t) return; t = 1; const n = d.lastChild; n.textContent = +n.textContent + 1; d.querySelector('u').style.width = '50%'; d.classList.add('mine'); snd.tick(1); }; }); for (let i = 0; i < 12 && !t; i++) await wait(300); await wait(500); e.classList.remove('can'); bs.forEach((d) => (d.onclick = null)); }
  /* Vlad looks for the hour; everybody else only says if they can: the card goes right for yes, left for no */
  async function answer(add) {
    const sd = $('scr').querySelector('.sd'), me = S.who, other = (l) => l.find((w) => w != me), ex = (w) => pick(w == 'gion' ? X.EXCUSE_GION : X.EXCUSE[w]);
    const card = (h) => { sd.innerHTML = `<p class="sw">${W.swipe}</p><div class="yn"><span>${W.no}</span><button class="cdr"><b>${h}</b><small>miercuri</small></button><span>${W.yes}</span></div>`; const ms = sd.previousElementSibling; ms.scrollTop = 1e6; const b = sd.querySelector('.cdr'), box = sd.querySelector('.yn'); let kd;
      return till((ok) => {
        let used = false; const go = (v) => { if (used) return; used = true; b.style.transition = 'transform .25s,opacity .25s'; b.style.transform = `translateX(${v ? 260 : -260}px) rotate(${v ? 14 : -14}deg)`; b.style.opacity = 0; snd.tick(1); setTimeout(() => ok(v), 240); }, look = (x) => { box.classList.toggle('y', x > 46); box.classList.toggle('n', x < -46); };
        drag(b, { start() { b.style.transition = ''; }, move(x) { if (used) return; b.style.transform = `translateX(${x}px) rotate(${x * .05}deg)`; look(x); }, end(x) { if (used) return; if (Math.abs(x) > 70) return go(x > 0); look(0); b.style.transition = 'transform .25s'; b.style.transform = ''; } });
        box.children[0].onclick = () => go(false); box.children[2].onclick = () => go(true); kd = (e) => { if (e.code == 'ArrowRight' || e.code == 'ArrowLeft') { e.preventDefault(); go(e.code == 'ArrowRight'); } }; addEventListener('keydown', kd); if (AUTO) setTimeout(() => go(true), 200);
      }).finally(() => { removeEventListener('keydown', kd); sd.innerHTML = '<button disabled>&nbsp;</button>'; }); };
    for (const [h, l] of W.hours) { await add('vlad', W.seek + h + '?'); const v = await card(h); await add(me, v ? W.yes : ex(me)); if (v) { const w = other(l); await add(w, ex(w)); } }
    for (;;) { await add('vlad', W.seek + W.late + '?'); if (await card(W.late)) break; await add(me, ex(me)); await add('vlad', W.only); } await add(me, W.yes); for (const [w, t] of W.done) await add(w, t); await wait(900);
  }
  /* ---------- 4. the rehearsal is a block to be dragged through everybody's week ---------- */
  function block(s, g, look, drop) {
    const tray = el('div', 'tr', `<p>${W.block}</p><button class="bl"><b>Repetiție</b><small>unde încape?</small></button>`); s.append(tray); const b = tray.lastChild, sm = b.lastChild; let at = null, xy = null, iv, r0;
    const cell = () => { const r = b.getBoundingClientRect(), G = g.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; if (y < G.top || y > G.bottom) return null; return document.elementsFromPoint(x, y).find((e) => e.parentNode?.className == 'cr' && e.tagName == 'BUTTON') || null; };
    const move = () => { if (!xy) return; b.style.transform = `translate(${xy[0] - r0.left - r0.width / 2}px,${xy[1] - r0.top - r0.height / 2 - 42}px)`; const c = cell(); if (c == at) return; at?.classList.remove('ov'); at = c; c?.classList.add('ov'); const w = c && look(c); b.className = 'bl fly' + (!c ? '' : w ? ' no' : ' ok'); sm.textContent = !c ? 'unde încape?' : w ? `${w == S.who ? 'tu' : X.NAME[w]}: nu pot` : 'toți pot!'; if (c) { snd.key(); if (!w) navigator.vibrate?.(30); } };
    const home = () => { clearInterval(iv); xy = null; at?.classList.remove('ov'); at = null; b.className = 'bl'; b.style.transform = ''; sm.textContent = 'unde încape?'; };
    drag(b, { start(v) { r0 = b.getBoundingClientRect(); xy = [v.clientX, v.clientY]; iv = setInterval(() => { const G = g.getBoundingClientRect(), y = xy[1] - 42, e = Math.min(48, G.height * .16), k = y > G.bottom - e ? 1 : y < G.top + e && y > G.top - 60 ? -1 : 0; if (k && b.classList.contains('fly')) { g.scrollTop += k * 9; move(); } }, 16); }, move(x, y, v) { xy = [v.clientX, v.clientY]; b.classList.add('fly'); move(); }, end(x, y, tap) { const c = at; if (tap) { home(); tray.firstChild.textContent = W.blockTap; return; } if (c && drop(c)) { clearInterval(iv); xy = null; b.className = 'bl in'; return; } home(); } });
    return () => tray.remove();
  }
  /* ---------- 5. on the way: a record ---------- */
  async function road() {
    const w = $('way'); w.hidden = false; w.innerHTML = `<div class="hd"><p class="k">${W.when}</p><h2>${W.road}</h2><p class="s">${W.drop}</p></div><div class="tt"><div class="plt"></div><div class="arm"></div></div><div class="ds">${[['mai-mult', 'razvan-r'], ['viktoria', 'vlad']].map(([v, a]) => `<div><button class="dc" data-v="${v}" aria-label="${X.SONG[v]}, cântă ${X.NAME[a]}"><i style="background-image:url(img/${a}.jpg)"></i></button><b>${X.SONG[v]}</b><small>cântă ${X.NAME[a]}</small></div>`).join('')}</div>`; const pl = w.querySelector('.plt'), tt = w.querySelector('.tt'); snd.tick(1);
    const v = await till((ok) => { let done = false; w.querySelectorAll('.dc').forEach((d) => {
      const put = () => { if (done) return; done = true; const p = pl.getBoundingClientRect(), r = d.getBoundingClientRect(), m = new DOMMatrix(getComputedStyle(d).transform), k = p.width / d.offsetWidth; d.style.transition = 'transform .35s cubic-bezier(.3,1.3,.5,1)'; d.style.transform = `translate(${m.e + p.left + p.width / 2 - r.left - r.width / 2}px,${m.f + p.top + p.height / 2 - r.top - r.height / 2}px) scale(${k})`; w.classList.add('set'); d.classList.add('on'); snd.key(); setTimeout(() => ok(d.dataset.v), 380); };
      const near = () => { const p = pl.getBoundingClientRect(), r = d.getBoundingClientRect(); return Math.hypot(p.left + p.width / 2 - r.left - r.width / 2, p.top + p.height / 2 - r.top - r.height / 2) < p.width * .55; };
      drag(d, { start() { if (!done) d.style.transition = ''; }, move(x, y) { if (done) return; d.style.transform = `translate(${x}px,${y}px) scale(1.08)`; tt.classList.toggle('near', near()); }, end(x, y, tap) { if (done) return; tt.classList.remove('near'); if (tap || near()) return put(); d.style.transition = 'transform .3s'; d.style.transform = ''; } }); d.onclick = (e) => { if (e.detail == 0) put(); }; }); if (AUTO) setTimeout(() => ok(S.song), 500); });
    S.song = v; tt.classList.add('play'); w.querySelector('h2').textContent = X.SONG[v]; w.querySelector('.s').textContent = S.who == 'razvan-m' ? W.listenM : W.listen; w.querySelector('.k').textContent = W.skip; snd.vinyl(true); const r = live(), ld = snd.load(v); ld.catch(() => {}); let go; const tap = new Promise((ok) => (go = ok)); w.onclick = () => go();
    try { await Promise.race([ld, tap]); if (!r()) throw gone(); await ld; if (!r()) throw gone(); const st = snd.stick; snd.stick = () => {}; snd.start('A'); snd.stick = st; await Promise.race([wait(9500), tap]); } finally { w.onclick = null; if (r()) { snd.stop(.5); snd.vinyl(false); } }
    if (!r()) throw gone(); w.classList.add('out'); await wait(420); w.hidden = true; w.className = '';
  }
  /* ---------- 6. the door ---------- */
  async function door() {
    const d = $('door'); d.className = ''; d.hidden = false; d.innerHTML = `<i class="wl"></i><button class="leaf" aria-label="${W.push}"><img class="gs" src="tex/sigla.webp" alt="Studioul de bază" draggable="false"><span class="sg">${W.sign}</span><span class="hl"></span></button><i class="wl"></i><p>${W.push}</p>`; const f = d.querySelector('.leaf'), h = d.querySelector('p'); let k = 0, n = 0, base = 0, done = false; snd.muffle(0);
    const set = (v) => { k = clamp(v, 0, 1); f.style.transform = `perspective(1500px) rotateY(${k * 86}deg)`; snd.muffle(k); };
    await till((ok) => {
      const run = (to, end) => { const a = k, t0 = performance.now(), r = live(), g = () => { if (!r()) return; const u = Math.min(1, (performance.now() - t0) / (to ? 480 : 260)), e = 1 - (1 - u) ** 3; set(a + (to - a) * e); u < 1 ? requestAnimationFrame(g) : end?.(); }; g(); }, open = () => { if (done) return; done = true; h.textContent = ''; run(1, () => { d.classList.add('out'); setTimeout(ok, 380); }); };
      drag(f, { start() { base = k; }, move(x) { if (done) return; if (!k && Math.abs(x) > 3) snd.latch(); set(base + Math.abs(x) / (f.offsetWidth * .62)); }, end(x, y, tap) { if (done) return; if (tap) { snd.knock('wood'); setTimeout(() => snd.knock('wood'), 170); h.textContent = W.knock[Math.min(n++, W.knock.length - 1)]; if (n > 2) open(); return; } k > .34 ? open() : run(0); } }); f.onclick = (e) => { if (e.detail == 0) { snd.latch(); open(); } }; if (AUTO) setTimeout(open, 400);
    }); d.hidden = true; snd.muffle(1);
  }
  const clear = () => { $('way').hidden = $('door').hidden = $('back').hidden = true; $('way').className = $('door').className = ''; snd.muffle(1); };
  return { place, ringing, write, vote, answer, block, road, door, clear };
}
