// "Spre scenă" (setlist runner): first-person run down a backstage corridor to
// the stage. What you collect depends on who runs (drumsticks, picks, mics,
// keys); every PICKS_PER items another band member joins and their "Viktoria"
// stem comes in. Trip on a cable, walk into a flight case, hit a lighting truss
// or miss a turn and the last one to join drops out. The stage at the end of the
// corridor is the TVR Iași "Viktoria" footage, playing from the first metre it
// is in sight; the end screen keeps the song with whoever made it. Same art direction as the
// home page: B&W, real band photos on the walls, serif + mono type, one red.
import { CHAPTERS, type Chapter } from '../viktoria/data';
import type { MemberId } from '../../scripts/band';
import { u } from '../../scripts/url';
import { createStems, VIKTORIA } from './stems';
import { createFx } from './fx';

type Kind = 'pick' | 'red' | 'cable' | 'case' | 'truss';
type Item = 'pick' | 'mic' | 'stick' | 'synth' | 'pedal';
interface Turn { s: number; dir: -1 | 1; done?: boolean }
interface Obj { kind: Kind; s: number; lane: number; y: number; done?: boolean }
interface Poster { s: number; side: -1 | 1; img: HTMLImageElement }

const LANES = [-1.25, 0, 1.25];
const HALF_W = 2.4;
const WALL_H = 3.1;
const CAM_H = 1.5;
const Z_NEAR = 0.5;
const Z_FAR = 70;
const PZ = 1.2; // where the runner's feet are, in front of the camera
export const TRACK = 900; // metres to the stage
export const PICKS_PER = 8;
const RED_VALUE = 3;
const TURN_WINDOW = 11; // metres before a turn when a swipe counts as turning
const DUCK_TIME = 0.75;
const STAGE_SIGHT = 160; // metres from which the stage door is visible
const JUMP_V = 4.4;
const GRAV = 13;
const BEST_KEY = 'an-setlist-best';

const INK = '#0b0b0a';
const PAPER = '#ecebe6';
const RED = '#c8452c';

const CABLE_LINES = ['Jack-ul a ieșit din priză.', 'Gaffer tape-ul n-a ținut.', 'Cablu de 10 metri, toți pe jos.'];
const CASE_LINES = ['Case-ul n-a avut nicio vină.', 'Cine a lăsat case-ul pe hol?', 'Scria „fragil” pe el.'];
const TRUSS_LINES = ['Rampa de lumini era la nivelul capului.', 'Capul tău, contra unui PAR de 1000 W.', 'Aplecarea, cea mai grea figură de scenă.'];
const WALL_LINES = ['Holul cotea. Tu nu.', 'Scena e în cealaltă parte.', 'Perete, fără ieșire de urgență.'];

/** What each member picks up on the way. */
export const ITEMS: Record<MemberId, { items: Item[]; unit: string; label: string }> = {
  andrei: { items: ['stick'], unit: 'bețe', label: 'bețe de tobă' },
  'razvan-r': { items: ['pick', 'mic', 'pedal'], unit: 'puncte', label: 'pene, microfoane și pedale' },
  vlad: { items: ['pick', 'mic', 'pedal'], unit: 'puncte', label: 'pene, microfoane și pedale' },
  'razvan-m': { items: ['pick', 'pedal'], unit: 'puncte', label: 'pene și pedale' },
  gion: { items: ['synth'], unit: 'clape', label: 'clape și synth-uri' },
};

const $ = <T extends Element>(sel: string, root: ParentNode = document) => root.querySelector<T>(sel)!;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));

function loadImg(src: string) {
  const img = new Image();
  img.decoding = 'async';
  img.src = src;
  return img;
}

export function initRunner() {
  const root = $<HTMLElement>('[data-run]');
  const canvas = $<HTMLCanvasElement>('[data-run-canvas]', root);
  const ctx = canvas.getContext('2d')!;
  const autopilot = new URLSearchParams(location.search).has('autopilot');
  const stems = createStems(VIKTORIA);
  const fx = createFx();

  const byId = Object.fromEntries(CHAPTERS.map((c) => [c.id, c])) as Record<MemberId, Chapter>;
  const photos = Object.fromEntries(CHAPTERS.map((c) => [c.id, loadImg(c.photo)])) as Record<MemberId, HTMLImageElement>;
  const posterImgs = [...Object.values(photos), loadImg(u('/media/band/street.jpg')), loadImg(u('/media/band/wall.jpg'))];
  const stageImg = loadImg(u('/media/viktoria/wide.jpg'));
  const overVideo = $<HTMLVideoElement>('[data-over-video]', root);
  const stageVideo = overVideo;

  // ---------- DOM ----------
  const scoreEl = $<HTMLElement>('[data-score]', root);
  const distEl = $<HTMLElement>('[data-dist]', root);
  const barEl = $<HTMLElement>('[data-bar]', root);
  const setlistEl = $<HTMLElement>('[data-setlist]', root);
  const cardEl = $<HTMLElement>('[data-card]', root);
  const hintEl = $<HTMLElement>('[data-hint]', root);
  const intro = $<HTMLElement>('[data-intro]', root);
  const over = $<HTMLElement>('[data-over]', root);
  const startBtn = $<HTMLButtonElement>('[data-start]', root);
  const startLabel = $<HTMLElement>('[data-start-label]', root);
  const muteBtn = $<HTMLButtonElement>('[data-mute]', root);
  const huds = root.querySelectorAll<HTMLElement>('[data-hud]');

  // Member choice on the intro.
  let chosen: MemberId = 'razvan-r';
  root.querySelectorAll<HTMLButtonElement>('[data-choose]').forEach((b) => {
    b.addEventListener('click', () => {
      chosen = b.dataset.choose as MemberId;
      root.querySelectorAll('[data-choose]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      startLabel.textContent = `Pornește cu ${short(chosen)}`;
      $('[data-items]', root).textContent = `${short(chosen)} strânge ${ITEMS[chosen].label}.`;
    });
  });

  function short(id: MemberId) { return byId[id].name.split(' ')[0].replace('Bogdan', 'gion'); }
  // Setlist HUD: five small portraits.
  setlistEl.innerHTML = CHAPTERS.map((c) => `<i data-m="${c.id}"><img src="${c.photo}" alt="${c.name}"></i>`).join('');

  // ---------- canvas ----------
  let W = 0, H = 0, dpr = 1, f = 300, cx = 0, hy = 0;
  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = root.clientWidth;
    H = root.clientHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    f = Math.min(W * 0.62, H * 0.5);
    cx = W / 2;
    hy = H * 0.43;
  }
  resize();
  addEventListener('resize', resize);

  // ---------- state ----------
  let state: 'intro' | 'run' | 'arrive' | 'over' = 'intro';
  let paused = false;
  let pos = 0, speed = 9, laneIdx = 1, camX = 0, jumpY = 0, vy = 0;
  let objs: Obj[] = [];
  let posters: Poster[] = [];
  let nextS = 0, nextPoster = 0;
  let band: MemberId[] = [];
  let order: MemberId[] = [];
  let picks = 0, sinceJoin = 0, score = 0;
  let invuln = 0, hitT = 0, shake = 0, arriveT = 0, t = 0;
  let duckT = 0, duck = 0, whip = 0, whipDir = 1;
  let turns: Turn[] = [];
  let cardTimer = 0;

  const best = () => Number(localStorage.getItem(BEST_KEY) || 0);

  function reset() {
    pos = 0; speed = 10; laneIdx = 1; camX = 0; jumpY = 0; vy = 0;
    duckT = 0; duck = 0; whip = 0;
    objs = []; posters = []; nextS = 30; nextPoster = 14;
    turns = [0.27, 0.52, 0.76].map((f) => ({ s: Math.round(TRACK * f + rnd(-25, 25)), dir: Math.random() < 0.5 ? -1 : 1 }) as Turn);
    $('[data-unit]', root).textContent = ITEMS[chosen].unit;
    picks = 0; sinceJoin = 0; score = 0; invuln = 0; hitT = 0; shake = 0; arriveT = 0;
    order = [chosen, ...CHAPTERS.map((c) => c.id).filter((id) => id !== chosen)];
    band = [chosen];
    for (const id of order) stems.set(id, id === chosen, 0.05);
    renderHud();
  }

  // ---------- spawning ----------
  function line(s: number, lane: number, n = 3, gap = 3) {
    for (let i = 0; i < n; i++) {
      const red = i === Math.floor(n / 2) && Math.random() < 0.12;
      objs.push({ kind: red ? 'red' : 'pick', s: s + i * gap, lane, y: 0.45 });
    }
  }
  const nearTurn = (S: number) => turns.some((tn) => S > tn.s - 16 && S < tn.s + 10);
  function spawn(S: number) {
    const p = S / TRACK;
    const lanes = [0, 1, 2].sort(() => Math.random() - 0.5);
    const r = Math.random();
    if (S > TRACK - 40) { line(S, 1, 3); return; }
    if (nearTurn(S)) return;
    if (p > 0.08 && Math.random() < 0.2) {
      objs.push({ kind: 'truss', s: S, lane: 1, y: 0 });
      if (Math.random() < 0.4) line(S - 2.2, lanes[0], 1);
      return;
    }
    if (r < 0.24 - p * 0.12) {
      line(S, lanes[0]);
    } else if (r < 0.5) {
      objs.push({ kind: 'cable', s: S, lane: 1, y: 0 });
      const l = lanes[0];
      if (Math.random() < 0.6) objs.push({ kind: Math.random() < 0.3 ? 'red' : 'pick', s: S, lane: l, y: 1.25 });
    } else if (r < 0.72 || p < 0.2) {
      objs.push({ kind: 'case', s: S, lane: lanes[0], y: 0 });
      if (Math.random() < 0.5) line(S - 4, lanes[1], 2);
    } else if (r < 0.88 || p < 0.45) {
      objs.push({ kind: 'case', s: S, lane: lanes[0], y: 0 }, { kind: 'case', s: S, lane: lanes[1], y: 0 });
      line(S - 5, lanes[2], 2);
    } else {
      objs.push({ kind: 'case', s: S, lane: lanes[0], y: 0 }, { kind: 'case', s: S, lane: lanes[1], y: 0 });
      line(S - 5, lanes[2], 2);
      objs.push({ kind: 'cable', s: S + 9, lane: 1, y: 0 });
    }
  }
  function fill() {
    while (nextS < pos + Z_FAR + 10 && nextS < TRACK - 12) {
      spawn(nextS);
      const p = nextS / TRACK;
      nextS += rnd(15, 20) - p * 7;
    }
    while (nextPoster < pos + Z_FAR + 10 && nextPoster < TRACK - 20) {
      if (turns.some((tn) => nextPoster > tn.s - 6 && nextPoster < tn.s + 4)) { nextPoster += 8; continue; }
      posters.push({ s: nextPoster, side: posters.length % 2 ? 1 : -1, img: posterImgs[posters.length % posterImgs.length] });
      nextPoster += 26;
    }
    objs = objs.filter((o) => o.s - pos > -2);
    posters = posters.filter((o) => o.s + 2 - pos > 0);
  }

  // ---------- input ----------
  const activeTurn = () => turns.find((tn) => !tn.done);
  const move = (d: -1 | 1) => {
    if (state !== 'run' || paused) return;
    const tn = activeTurn();
    if (tn && tn.dir === d && tn.s - pos < TURN_WINDOW) { doTurn(tn); return; }
    laneIdx = clamp(laneIdx + d, 0, 2);
  };
  const jump = () => { if (state === 'run' && !paused && jumpY <= 0.001 && duckT <= 0) { vy = JUMP_V; fx.jump(); } };
  const crouch = () => {
    if (state !== 'run' || paused) return;
    if (duckT <= 0) fx.duck();
    duckT = DUCK_TIME;
    if (jumpY > 0) vy = -7; // drop out of a jump
  };

  let sx = 0, sy = 0, swiped = false, tracking = false;
  canvas.addEventListener('pointerdown', (e) => {
    if (state !== 'run') return;
    if (paused) { unpause(); return; }
    sx = e.clientX; sy = e.clientY; swiped = false; tracking = true;
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!tracking || swiped) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) > 28 && Math.abs(dx) > Math.abs(dy)) { move(dx > 0 ? 1 : -1); swiped = true; }
    else if (dy < -28 && Math.abs(dy) > Math.abs(dx)) { jump(); swiped = true; }
    else if (dy > 28 && Math.abs(dy) > Math.abs(dx)) { crouch(); swiped = true; }
  });
  canvas.addEventListener('pointerup', () => { if (tracking && !swiped) jump(); tracking = false; });
  canvas.addEventListener('pointercancel', () => { tracking = false; });
  addEventListener('keydown', (e) => {
    if (state !== 'run') return;
    if (paused) { unpause(); return; }
    if (['ArrowLeft', 'a', 'A'].includes(e.key)) move(-1);
    else if (['ArrowRight', 'd', 'D'].includes(e.key)) move(1);
    else if (['ArrowUp', ' ', 'w', 'W'].includes(e.key)) { e.preventDefault(); jump(); }
    else if (['ArrowDown', 's', 'S'].includes(e.key)) { e.preventDefault(); crouch(); }
  });

  function pauseGame() {
    if (state !== 'run' || paused) return;
    paused = true;
    stems.suspend();
    hintEl.classList.remove('turn');
    hintEl.textContent = 'Pauză · atinge ca să continui';
    hintEl.hidden = false;
  }
  function unpause() {
    paused = false;
    stems.resume();
    hintEl.hidden = true;
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) pauseGame(); });

  muteBtn.addEventListener('click', () => {
    stems.setMuted(!stems.muted);
    fx.muted = stems.muted;
    muteBtn.setAttribute('aria-pressed', String(stems.muted));
    muteBtn.textContent = stems.muted ? 'Sunet off' : 'Sunet on';
  });

  // ---------- flow ----------
  startBtn.addEventListener('click', async () => {
    stems.unlock();
    startBtn.disabled = true;
    const tick = setInterval(() => {
      startLabel.textContent = `Se acordează trupa… ${Math.round(stems.progress() * 100)}%`;
    }, 150);
    await stems.ready;
    clearInterval(tick);
    startBtn.disabled = false;
    begin();
  });
  root.querySelector('[data-again]')!.addEventListener('click', () => {
    stems.unlock();
    begin();
  });
  root.querySelector('[data-pick]')!.addEventListener('click', () => {
    stems.stop();
    overVideo.pause();
    over.hidden = true;
    intro.hidden = false;
    state = 'intro';
    startBtn.disabled = false;
    startLabel.textContent = `Pornește cu ${short(chosen)}`;
  });
  root.querySelector('[data-full]')!.addEventListener('click', (e) => {
    const b = e.currentTarget as HTMLButtonElement;
    const on = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', String(on));
    for (const id of order) stems.set(id, on || band.includes(id), 0.6);
  });

  function begin() {
    reset();
    stems.start();
    for (const id of order) stems.set(id, id === chosen, 0.05);
    over.classList.remove('won');
    root.querySelector('[data-full]')!.setAttribute('aria-pressed', 'false');
    // The stage footage runs (muted) the whole time, so it is already live when it comes into view.
    stageVideo.currentTime = 0;
    void stageVideo.play().catch(() => {});
    intro.hidden = true;
    over.hidden = true;
    huds.forEach((h) => (h.hidden = false));
    state = 'run';
    paused = false;
    hintEl.classList.remove('turn');
    hintEl.textContent = matchMedia('(pointer: coarse)').matches
      ? 'Glisează ← → · sus sari · jos te apleci'
      : '← → culoar · ↑ sari · ↓ te apleci';
    hintEl.hidden = false;
    setTimeout(() => { if (state === 'run' && !paused) hintEl.hidden = true; }, 3800);
    showCard(`<div><p class="mono">Primul din setlist</p><p class="serif">${byId[chosen].name}</p><p class="line">Strânge ${PICKS_PER} ${ITEMS[chosen].unit === 'puncte' ? 'obiecte' : ITEMS[chosen].unit} și mai intră cineva.</p></div>`, photos[chosen].src, 2600);
  }

  function showCard(html: string, img?: string, ms = 2400) {
    cardEl.innerHTML = (img ? `<img src="${img}" alt="">` : '') + html;
    cardEl.classList.toggle('has-face', !!img);
    cardEl.classList.remove('in');
    void cardEl.offsetWidth;
    cardEl.classList.add('in');
    cardEl.hidden = false;
    clearTimeout(cardTimer);
    cardTimer = window.setTimeout(() => (cardEl.hidden = true), ms);
  }

  function renderHud() {
    scoreEl.textContent = String(score).padStart(2, '0');
    const left = Math.max(0, Math.ceil(TRACK - pos));
    distEl.textContent = left > 0 ? `Scena în ${left} m` : 'Scena';
    barEl.style.transform = `scaleX(${clamp(pos / TRACK)})`;
    setlistEl.querySelectorAll<HTMLElement>('i').forEach((el) => {
      const id = el.dataset.m as MemberId;
      el.classList.toggle('on', band.includes(id));
      el.style.order = String(order.indexOf(id));
    });
  }

  function collect(o: Obj) {
    o.done = true;
    const v = o.kind === 'red' ? RED_VALUE : 1;
    fx.collect(sinceJoin);
    score += v; picks += 1; sinceJoin += v;
    if (sinceJoin >= PICKS_PER && band.length < order.length) {
      sinceJoin = 0;
      const id = order[band.length];
      band.push(id);
      stems.set(id, true, 0.8);
      fx.join();
      const c = byId[id];
      showCard(`<div><p class="mono">Intră în setlist · ${c.role}</p><p class="serif">${c.name}</p><p class="line">${c.line}</p></div>`, c.photo, 2800);
    }
    renderHud();
  }

  function hit(kind: 'cable' | 'case' | 'truss' | 'wall') {
    if (invuln > 0) return;
    hitT = 1; shake = 1; stems.wobble(); fx.hit();
    const joke = pick({ cable: CABLE_LINES, case: CASE_LINES, truss: TRUSS_LINES, wall: WALL_LINES }[kind]);
    if (band.length > 1) {
      const id = band.pop()!;
      stems.set(id, false, 0.25);
      sinceJoin = 0;
      invuln = 1.6;
      const c = byId[id];
      showCard(`<div><p class="mono red">${joke}</p><p class="serif">${short(id)} a rămas în urmă.</p></div>`, c.photo, 2200);
      renderHud();
    } else {
      end(false, joke);
    }
  }

  function doTurn(tn: Turn) {
    tn.done = true;
    whip = 1; whipDir = tn.dir;
    fx.turn();
    pos = Math.max(pos, tn.s - 2);
    hintEl.hidden = true;
    hintEl.classList.remove('turn');
  }

  function end(arrived: boolean, joke = '') {
    state = 'over';
    cardEl.hidden = true;
    hintEl.hidden = true;
    // The song keeps going with whoever made it; the footage keeps looping.
    void overVideo.play().catch(() => {});
    const prev = best();
    if (score > prev) localStorage.setItem(BEST_KEY, String(score));
    const full = band.length === order.length;
    over.classList.toggle('won', arrived);
    $('[data-over-kicker]', over).textContent = arrived ? (full ? 'Trupa completă pe scenă' : 'Ai ajuns pe scenă') : joke || 'Te-ai împiedicat';
    $('[data-over-best]', over).textContent = `Record ${String(Math.max(prev, score)).padStart(2, '0')}`;
    $('[data-over-score]', over).textContent = String(score).padStart(2, '0');
    $('[data-over-verdict]', over).textContent = arrived
      ? full
        ? 'Toți cinci, la timp. Exact așa vrem și pe 13 decembrie.'
        : `Ai urcat pe scenă cu ${band.length} din 5. Restul încă își caută cablurile.`
      : `Ai rămas singur pe hol, la ${Math.ceil(TRACK - pos)} m de scenă.`;
    $('[data-over-faces]', over).innerHTML = order
      .map((id) => `<figure class="${band.includes(id) ? 'on' : ''}"><img src="${byId[id].photo}" alt=""><figcaption>${byId[id].role.split(',')[0]}</figcaption></figure>`)
      .join('');
    const full$ = $<HTMLButtonElement>('[data-full]', over);
    full$.hidden = full;
    full$.setAttribute('aria-pressed', 'false');
    huds.forEach((h) => (h.hidden = true));
    over.hidden = false;
  }

  // ---------- autopilot (demo/tests) ----------
  function pilot() {
    const ahead = objs.filter((o) => !o.done && o.s - pos > PZ - 0.2 && o.s - pos < 14);
    const danger = [0, 0, 0], reward = [0, 0, 0];
    for (const o of ahead) {
      const z = o.s - pos;
      if (o.kind === 'case' && z < 9) danger[o.lane] += 10 / z;
      if ((o.kind === 'pick' || o.kind === 'red') && o.y < 1) reward[o.lane] += 1 / z;
      if (o.kind === 'cable' && (z - PZ) / speed < 0.2 && jumpY <= 0.001) vy = JUMP_V;
      if (o.kind === 'truss' && (z - PZ) / speed < 0.3 && duckT <= 0) duckT = DUCK_TIME;
      if ((o.kind === 'pick' || o.kind === 'red') && o.y > 1 && o.lane === laneIdx && (z - PZ) / speed < 0.25 && jumpY <= 0.001) vy = JUMP_V;
    }
    let bestLane = laneIdx, bestV = -Infinity;
    for (let l = 0; l < 3; l++) {
      if (Math.abs(l - laneIdx) === 2 && danger[1] > 0) continue;
      const v = reward[l] - danger[l] * 3 - Math.abs(l - laneIdx) * 0.05;
      if (v > bestV) { bestV = v; bestLane = l; }
    }
    if (bestLane !== laneIdx) laneIdx += Math.sign(bestLane - laneIdx);
    const tn = activeTurn();
    if (tn && tn.s - pos < 6) doTurn(tn);
  }

  // ---------- update ----------
  function update(dt: number) {
    t += dt;
    whip = Math.max(0, whip - dt * 3.2);
    hitT = Math.max(0, hitT - dt * 2.2);
    shake = Math.max(0, shake - dt * 3);
    if (state === 'arrive') {
      arriveT += dt / 1.4;
      pos += speed * dt * (1 - arriveT);
      if (arriveT >= 1) end(true);
      return;
    }
    if (state !== 'run' || paused) return;
    if (autopilot) pilot();
    const p = pos / TRACK;
    speed = 10 + 9 * p;
    const prev = pos;
    pos += speed * dt;
    invuln = Math.max(0, invuln - dt);
    camX += (LANES[laneIdx] - camX) * (1 - Math.exp(-dt * 16));
    duckT = Math.max(0, duckT - dt);
    duck += ((duckT > 0 ? 1 : 0) - duck) * (1 - Math.exp(-dt * 18));
    if (vy !== 0 || jumpY > 0) {
      vy -= GRAV * dt;
      jumpY += vy * dt;
      if (jumpY <= 0) { jumpY = 0; vy = 0; }
    }
    fill();
    for (const o of objs) {
      if (o.done) continue;
      const z0 = o.s - prev, z1 = o.s - pos;
      if (!(z0 > PZ && z1 <= PZ)) continue;
      const near = Math.abs(camX - LANES[o.lane]);
      if (o.kind === 'cable') { o.done = true; if (jumpY < 0.3) hit('cable'); }
      else if (o.kind === 'truss') { o.done = true; if (duck < 0.5) hit('truss'); }
      else if (o.kind === 'case') { o.done = true; if (near < 0.85) hit('case'); }
      else if (near < 0.6 && (o.y > 1 ? jumpY > 0.3 : jumpY < 0.9)) collect(o);
      if (state !== 'run') return;
    }
    const tn = activeTurn();
    if (tn) {
      const z = tn.s - pos;
      if (z < TURN_WINDOW && z > PZ && hintEl.hidden) {
        hintEl.textContent = tn.dir < 0 ? '← La stânga' : 'La dreapta →';
        hintEl.classList.add('turn');
        hintEl.hidden = false;
      }
      if (z <= PZ + 0.4) { hit('wall'); if (state !== 'run') return; doTurn(tn); }
    }
    if (pos >= TRACK - PZ - 1) {
      state = 'arrive'; cardEl.hidden = true; hintEl.hidden = true;
    }
    renderHud();
  }

  // ---------- drawing ----------
  const camY = () => CAM_H + jumpY - 0.8 * duck;
  const px = (x: number, z: number) => cx + ((x - camX) * f) / z;
  const py = (y: number, z: number) => hy - ((y - camY()) * f) / z;

  function quad(pts: [number, number, number][], fill: string | CanvasGradient) {
    ctx.beginPath();
    pts.forEach(([x, y, z], i) => (i ? ctx.lineTo(px(x, z), py(y, z)) : ctx.moveTo(px(x, z), py(y, z))));
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }
  const fog = (z: number) => clamp((Z_FAR - z) / 22);

  function drawCorridor(far: number, lvl: number, turn: { z: number; dir: -1 | 1 } | null) {
    // far light
    ctx.fillStyle = INK;
    ctx.fillRect(0, 0, W, H);
    const fz = far;
    const floor = ctx.createLinearGradient(0, py(0, Z_NEAR), 0, py(0, Math.min(fz, 40)));
    floor.addColorStop(0, '#0d0d0c');
    floor.addColorStop(1, '#3b3a37');
    quad([[-HALF_W, 0, Z_NEAR], [HALF_W, 0, Z_NEAR], [HALF_W, 0, fz], [-HALF_W, 0, fz]], floor);
    for (const side of [-1, 1]) {
      const wall = ctx.createLinearGradient(px(side * HALF_W, Z_NEAR), 0, px(side * HALF_W, Math.min(fz, 40)), 0);
      wall.addColorStop(0, '#090908');
      wall.addColorStop(1, '#2a2927');
      const wz = turn && turn.dir === side ? turn.z - HALF_W : fz;
      if (wz > Z_NEAR) quad([[side * HALF_W, 0, Z_NEAR], [side * HALF_W, WALL_H, Z_NEAR], [side * HALF_W, WALL_H, wz], [side * HALF_W, 0, wz]], wall);
    }
    quad([[-HALF_W, WALL_H, Z_NEAR], [HALF_W, WALL_H, Z_NEAR], [HALF_W, WALL_H, fz], [-HALF_W, WALL_H, fz]], '#080807');
    if (turn) {
      // the corridor bends: side opening, cross corridor, end wall with a sign
      const d = turn.dir, za = Math.max(Z_NEAR, turn.z - HALF_W), zb = turn.z + HALF_W, X = HALF_W + 40;
      const fl = ctx.createLinearGradient(px(d * HALF_W, zb), 0, px(d * X, zb), 0);
      fl.addColorStop(0, '#3b3a37');
      fl.addColorStop(1, '#c9c8c2');
      quad([[d * HALF_W, 0, za], [d * X, 0, za], [d * X, 0, zb], [d * HALF_W, 0, zb]], fl);
      quad([[d * HALF_W, WALL_H, za], [d * X, WALL_H, za], [d * X, WALL_H, zb], [d * HALF_W, WALL_H, zb]], '#0b0b0a');
      quad([[-d * HALF_W, 0, zb], [d * X, 0, zb], [d * X, WALL_H, zb], [-d * HALF_W, WALL_H, zb]], '#1d1c1a');
      const k = f / zb;
      ctx.fillStyle = PAPER;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `${0.42 * k}px "JetBrains Mono", monospace`;
      ctx.fillText(d < 0 ? '← SCENA' : 'SCENA →', px(0, zb), py(1.9, zb));
      ctx.fillStyle = RED;
      ctx.beginPath(); ctx.arc(px(0, zb), py(2.55, zb), 0.1 * k, 0, Math.PI * 2); ctx.fill();
      // light spilling in from the stage side
      const gx = px(d * (HALF_W + 1), turn.z);
      const g = ctx.createRadialGradient(gx, py(1, turn.z), 0, gx, py(1, turn.z), (4 * f) / turn.z);
      g.addColorStop(0, 'rgba(236,235,230,0.35)');
      g.addColorStop(1, 'rgba(236,235,230,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }

    // far end: haze, or the stage door when it is in view
    if (fz >= Z_FAR && !turn) {
      quad([[-HALF_W, 0, fz], [HALF_W, 0, fz], [HALF_W, WALL_H, fz], [-HALF_W, WALL_H, fz]], '#5c5b56');
    }

    // floor seams and lane tape, moving with the run
    ctx.lineCap = 'butt';
    for (let k = Math.ceil((pos + Z_NEAR) / 4) * 4; k < pos + fz; k += 4) {
      const z = k - pos;
      ctx.strokeStyle = `rgba(0,0,0,${0.45 * fog(z)})`;
      ctx.lineWidth = Math.max(1, (0.03 * f) / z);
      ctx.beginPath(); ctx.moveTo(px(-HALF_W, z), py(0, z)); ctx.lineTo(px(HALF_W, z), py(0, z)); ctx.stroke();
      // wall panel joints
      for (const side of [-1, 1]) {
        if (k % 8) continue;
        ctx.beginPath(); ctx.moveTo(px(side * HALF_W, z), py(0, z)); ctx.lineTo(px(side * HALF_W, z), py(WALL_H, z)); ctx.stroke();
      }
    }
    for (const lx of [-0.625, 0.625]) {
      for (let k = Math.ceil((pos + Z_NEAR) / 3) * 3; k < pos + fz; k += 3) {
        const z0 = Math.max(Z_NEAR, k - pos), z1 = Math.min(fz, k - pos + 1.4);
        if (z1 <= z0) continue;
        ctx.globalAlpha = 0.55 * fog(z0);
        quad([[lx - 0.03, 0, z0], [lx + 0.03, 0, z0], [lx + 0.03, 0, z1], [lx - 0.03, 0, z1]], PAPER);
      }
    }
    ctx.globalAlpha = 1;
    // ceiling lights, pulsing with the band
    for (let k = Math.ceil((pos + 2) / 10) * 10; k < pos + fz; k += 10) {
      const z = k - pos;
      ctx.globalAlpha = (0.35 + lvl * 0.65) * fog(z);
      quad([[-0.25, WALL_H, z], [0.25, WALL_H, z], [0.25, WALL_H, z + 1.4], [-0.25, WALL_H, z + 1.4]], PAPER);
    }
    ctx.globalAlpha = 1;
  }

  function drawPoster(p: Poster) {
    const z0 = p.s - pos, z1 = z0 + 1.7;
    if (z1 < Z_NEAR || z0 > Z_FAR) return;
    const img = p.img;
    if (!img.complete || !img.naturalWidth) return;
    const x = p.side * (HALF_W - 0.01);
    const n = 14;
    const crop = img.naturalWidth > img.naturalHeight ? img.naturalHeight * 0.8 : img.naturalWidth;
    const ox = (img.naturalWidth - crop) / 2;
    ctx.globalAlpha = 0.9 * fog(z0);
    for (let i = 0; i < n; i++) {
      const za = z0 + ((z1 - z0) * i) / n, zb = z0 + ((z1 - z0) * (i + 1)) / n;
      if (za < Z_NEAR) continue;
      const xa = px(x, za), xb = px(x, zb);
      const ya = py(2.7, za), yb = py(0.7, za);
      // the image runs away from the camera on both walls
      const si = p.side < 0 ? n - 1 - i : i;
      ctx.drawImage(img, ox + (crop * si) / n, 0, crop / n + 1, img.naturalHeight, Math.min(xa, xb), ya, Math.abs(xb - xa) + 0.6, yb - ya);
    }
    ctx.globalAlpha = 1;
  }

  function drawStage(z: number, lvl: number) {
    // end wall with an open stage door, the band photo blown out by the lights
    quad([[-HALF_W, 0, z], [HALF_W, 0, z], [HALF_W, WALL_H, z], [-HALF_W, WALL_H, z]], '#141413');
    const x0 = px(-2.15, z), x1 = px(2.15, z), y0 = py(2.6, z), y1 = py(0, z);
    const vid = stageVideo.readyState >= 2;
    const src: CanvasImageSource = vid ? stageVideo : stageImg;
    const iw = vid ? stageVideo.videoWidth : stageImg.naturalWidth, ih = vid ? stageVideo.videoHeight : stageImg.naturalHeight;
    if (iw && ih) {
      const r = (x1 - x0) / (y1 - y0);
      const sw = Math.min(iw, ih * r), sh = sw / r;
      ctx.drawImage(src, (iw - sw) / 2, (ih - sh) / 2, sw, sh, x0, y0, x1 - x0, y1 - y0);
    }
    ctx.fillStyle = `rgba(236,235,230,${vid ? 0.08 + lvl * 0.1 : 0.35 + lvl * 0.3})`;
    ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    // stage light spilling into the corridor, visible from far away
    const gcx = (x0 + x1) / 2, gcy = (y0 + y1) / 2;
    const gr = Math.max(60, (5 * f) / z);
    const glow = ctx.createRadialGradient(gcx, gcy, 0, gcx, gcy, gr);
    glow.addColorStop(0, `rgba(236,235,230,${0.28 + lvl * 0.2})`);
    glow.addColorStop(1, 'rgba(236,235,230,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(gcx - gr, gcy - gr, gr * 2, gr * 2);
    ctx.strokeStyle = PAPER;
    ctx.lineWidth = Math.max(1, (0.04 * f) / z);
    ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
    const s = (0.16 * f) / z;
    ctx.font = `${s}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = PAPER;
    ctx.fillText('SCENA', (x0 + x1) / 2, py(2.7, z));
    ctx.fillStyle = RED;
    ctx.beginPath(); ctx.arc((x0 + x1) / 2 - s * 2.4, py(2.7, z) - s * 0.35, s * 0.22, 0, Math.PI * 2); ctx.fill();
  }

  function itemOf(o: Obj): Item {
    const list = ITEMS[chosen].items;
    return list[Math.floor(o.s * 3.7) % list.length];
  }
  function drawPick(o: Obj, z: number) {
    const x = px(LANES[o.lane], z), y = py(o.y, z);
    const s = (0.2 * f) / z;
    const item = itemOf(o);
    const a = fog(z);
    // shadow on the floor
    ctx.globalAlpha = 0.35 * a;
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.ellipse(x, py(0, z), s * 0.7, s * 0.18, 0, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = a;
    ctx.save();
    ctx.translate(x, y + Math.sin(t * 3 + o.s) * s * 0.12);
    const col = o.kind === 'red' ? RED : PAPER;
    ctx.fillStyle = col;
    ctx.strokeStyle = col;
    if (item === 'stick') {
      // drumstick, spinning in the plane
      ctx.rotate(t * 4 + o.s);
      ctx.lineCap = 'round';
      ctx.lineWidth = s * 0.13;
      ctx.beginPath(); ctx.moveTo(-s * 0.95, 0); ctx.lineTo(s * 0.75, 0); ctx.stroke();
      ctx.lineWidth = s * 0.08;
      ctx.beginPath(); ctx.moveTo(s * 0.75, 0); ctx.lineTo(s * 0.95, 0); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(s * 1.0, 0, s * 0.09, s * 0.07, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.scale(Math.max(0.15, Math.abs(Math.cos(t * 3.2 + o.s))), 1);
      ctx.beginPath();
      if (item === 'pick') {
        ctx.moveTo(-s * 0.55, -s * 0.45);
        ctx.quadraticCurveTo(0, -s * 0.75, s * 0.55, -s * 0.45);
        ctx.quadraticCurveTo(s * 0.62, -s * 0.05, 0, s * 0.62);
        ctx.quadraticCurveTo(-s * 0.62, -s * 0.05, -s * 0.55, -s * 0.45);
        ctx.fill();
      } else if (item === 'mic') {
        ctx.arc(0, -s * 0.5, s * 0.32, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-s * 0.2, -s * 0.22); ctx.lineTo(s * 0.2, -s * 0.22); ctx.lineTo(s * 0.1, s * 0.85); ctx.lineTo(-s * 0.1, s * 0.85);
        ctx.closePath(); ctx.fill();
        // grille lines
        ctx.strokeStyle = 'rgba(11,11,10,0.55)';
        ctx.lineWidth = Math.max(0.5, s * 0.05);
        ctx.beginPath(); ctx.moveTo(-s * 0.3, -s * 0.5); ctx.lineTo(s * 0.3, -s * 0.5); ctx.stroke();
      } else if (item === 'pedal') {
        // stompbox: body, two knobs, footswitch
        ctx.beginPath(); ctx.roundRect(-s * 0.42, -s * 0.6, s * 0.84, s * 1.2, s * 0.1); ctx.fill();
        ctx.fillStyle = '#111';
        for (const kx of [-0.2, 0.2]) { ctx.beginPath(); ctx.arc(kx * s, -s * 0.33, s * 0.1, 0, Math.PI * 2); ctx.fill(); }
        ctx.beginPath(); ctx.arc(0, s * 0.3, s * 0.15, 0, Math.PI * 2); ctx.fill();
      } else {
        // a stage keyboard: body with a row of keys (the red ones are Nords)
        const w = s * 1.5, h = s * 0.62;
        ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, s * 0.06); ctx.fill();
        ctx.fillStyle = '#f4f3ee';
        ctx.fillRect(-w / 2 + s * 0.08, -h / 2 + h * 0.42, w - s * 0.16, h * 0.48);
        ctx.fillStyle = '#111';
        for (let i = 0; i < 9; i++) {
          if (i % 7 === 2 || i % 7 === 6) continue;
          const kx = -w / 2 + s * 0.08 + ((w - s * 0.16) * (i + 0.7)) / 10;
          ctx.fillRect(kx, -h / 2 + h * 0.42, s * 0.07, h * 0.28);
        }
      }
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawCable(o: Obj, z: number) {
    const a = fog(z);
    const lw = Math.max(1.5, (0.075 * f) / z);
    const pts: [number, number][] = [];
    for (let i = 0; i <= 24; i++) {
      const xw = -HALF_W + (2 * HALF_W * i) / 24;
      const zz = z + Math.sin(i * 0.9 + o.s) * 0.18;
      pts.push([px(xw, zz), py(0.04, zz)]);
    }
    ctx.globalAlpha = a;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#000';
    ctx.lineWidth = lw;
    ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
    ctx.strokeStyle = 'rgba(236,235,230,0.55)';
    ctx.lineWidth = Math.max(1, lw * 0.22);
    ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y - lw * 0.28) : ctx.moveTo(x, y - lw * 0.28))); ctx.stroke();
    // jack plug at one end
    const [jx, jy] = pts[o.s % 2 > 1 ? 3 : 21];
    ctx.fillStyle = PAPER;
    ctx.fillRect(jx - lw * 1.4, jy - lw * 0.8, lw * 2.8, lw * 1.2);
    ctx.globalAlpha = 1;
  }

  function drawTruss(z: number) {
    const a = fog(z);
    const k = f / z;
    const y0 = 1.05, y1 = 1.4;
    ctx.globalAlpha = a;
    // light cones from the cans
    for (const x of [-1.3, 0, 1.3]) {
      ctx.fillStyle = 'rgba(236,235,230,0.07)';
      ctx.beginPath();
      ctx.moveTo(px(x - 0.08, z), py(y0 - 0.2, z));
      ctx.lineTo(px(x + 0.08, z), py(y0 - 0.2, z));
      ctx.lineTo(px(x + 0.5, z), py(0, z));
      ctx.lineTo(px(x - 0.5, z), py(0, z));
      ctx.closePath(); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(236,235,230,0.8)';
    ctx.lineWidth = Math.max(1, 0.045 * k);
    ctx.beginPath();
    ctx.moveTo(px(-HALF_W, z), py(y0, z)); ctx.lineTo(px(HALF_W, z), py(y0, z));
    ctx.moveTo(px(-HALF_W, z), py(y1, z)); ctx.lineTo(px(HALF_W, z), py(y1, z));
    ctx.stroke();
    ctx.lineWidth = Math.max(0.7, 0.018 * k);
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const xa = -HALF_W + (2 * HALF_W * i) / 16, xb = -HALF_W + (2 * HALF_W * (i + 1)) / 16;
      ctx.moveTo(px(xa, z), py(i % 2 ? y1 : y0, z)); ctx.lineTo(px(xb, z), py(i % 2 ? y0 : y1, z));
    }
    ctx.stroke();
    for (const x of [-1.3, 0, 1.3]) {
      ctx.fillStyle = '#111';
      ctx.fillRect(px(x - 0.11, z), py(y0, z), 0.22 * k, 0.24 * k);
      ctx.fillStyle = PAPER;
      ctx.fillRect(px(x - 0.11, z), py(y0 - 0.2, z), 0.22 * k, Math.max(1, 0.03 * k));
    }
    ctx.globalAlpha = 1;
  }

  function drawCase(o: Obj, z: number) {
    const a = fog(z);
    const x = LANES[o.lane], hw = 0.58, h = 1.05, d = 0.75;
    ctx.globalAlpha = a;
    // sides that face the camera
    if (x + hw < camX) quad([[x + hw, 0, z], [x + hw, h, z], [x + hw, h, z + d], [x + hw, 0, z + d]], '#252522');
    if (x - hw > camX) quad([[x - hw, 0, z], [x - hw, h, z], [x - hw, h, z + d], [x - hw, 0, z + d]], '#252522');
    if (h < camY()) quad([[x - hw, h, z], [x + hw, h, z], [x + hw, h, z + d], [x - hw, h, z + d]], '#3d3c38');
    const x0 = px(x - hw, z), x1 = px(x + hw, z), y0 = py(h, z), y1 = py(0, z);
    ctx.fillStyle = '#1a1a18';
    ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    const k = f / z;
    ctx.strokeStyle = 'rgba(236,235,230,0.7)';
    ctx.lineWidth = Math.max(1, 0.025 * k);
    ctx.strokeRect(x0, y0, x1 - x0, y1 - y0);
    ctx.beginPath(); ctx.moveTo(x0, py(h * 0.62, z)); ctx.lineTo(x1, py(h * 0.62, z)); ctx.stroke();
    // corner caps
    ctx.fillStyle = 'rgba(236,235,230,0.75)';
    const c = 0.09 * k;
    for (const [cx0, cy0] of [[x0, y0], [x1 - c, y0], [x0, y1 - c], [x1 - c, y1 - c]]) ctx.fillRect(cx0, cy0, c, c);
    // stencil
    ctx.fillStyle = 'rgba(236,235,230,0.85)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `${0.12 * k}px "JetBrains Mono", monospace`;
    ctx.fillText("ADAM'S NEST", (x0 + x1) / 2, py(h * 0.8, z));
    ctx.font = `${0.075 * k}px "JetBrains Mono", monospace`;
    ctx.fillText('FRAGIL · IAȘI', (x0 + x1) / 2, py(h * 0.35, z));
    ctx.globalAlpha = 1;
  }

  function draw() {
    const lvl = stems.level();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (shake > 0) ctx.translate(rnd(-1, 1) * shake * 10, rnd(-1, 1) * shake * 6);
    if (whip > 0) ctx.translate(whipDir * W * 0.6 * whip * whip, 0);
    const rem = TRACK - pos;
    const tn = activeTurn();
    const turn = tn && tn.s - pos + HALF_W < Z_FAR ? { z: tn.s - pos, dir: tn.dir } : null;
    // After the last turn the corridor runs straight to the stage: see it from far away.
    const reach = !tn && rem < STAGE_SIGHT ? STAGE_SIGHT : Z_FAR;
    const far = Math.min(reach, Math.max(Z_NEAR + 0.3, rem), turn ? turn.z + HALF_W : Infinity);
    drawCorridor(far, lvl, turn);
    // light at the end of the corridor
    const vx = px(0, Z_FAR);
    const g = ctx.createRadialGradient(vx, hy, 0, vx, hy, W * 0.6);
    g.addColorStop(0, `rgba(236,235,230,${0.22 + lvl * 0.25})`);
    g.addColorStop(1, 'rgba(236,235,230,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    if (rem < reach) drawStage(Math.max(Z_NEAR + 0.3, rem), lvl);

    for (const p of posters) if (p.s - pos < far) drawPoster(p);
    const vis = objs
      .filter((o) => !o.done && o.s - pos > Z_NEAR + 0.15 && o.s - pos < far)
      .sort((a, b) => b.s - a.s);
    for (const o of vis) {
      const z = o.s - pos;
      if (o.kind === 'cable') drawCable(o, z);
      else if (o.kind === 'case') drawCase(o, z);
      else if (o.kind === 'truss') drawTruss(z);
      else drawPick(o, z);
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // vignette, red when you trip
    const v = ctx.createRadialGradient(cx, H * 0.5, H * 0.25, cx, H * 0.5, H * 0.8);
    v.addColorStop(0, 'rgba(0,0,0,0)');
    v.addColorStop(1, hitT > 0 ? `rgba(200,69,44,${0.55 * hitT})` : 'rgba(0,0,0,0.55)');
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, W, H);
    if (whip > 0) { ctx.fillStyle = `rgba(11,11,10,${0.7 * whip})`; ctx.fillRect(0, 0, W, H); }
    if (invuln > 0 && Math.floor(t * 10) % 2) { ctx.fillStyle = 'rgba(11,11,10,0.12)'; ctx.fillRect(0, 0, W, H); }
    if (state === 'arrive' || (state === 'over' && arriveT > 0)) {
      ctx.fillStyle = `rgba(236,235,230,${clamp(arriveT)})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  let last = performance.now();
  function frame(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  }
  reset();
  requestAnimationFrame(frame);

  if (autopilot) {
    root.classList.add('is-demo');
    // A tap is still needed for sound (browser rule); the run itself plays itself.
  }
}
