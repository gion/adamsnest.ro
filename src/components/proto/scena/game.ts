// "Fiecare la locul lui": pull a member's portrait back like a slingshot and
// throw it onto their spot on stage. The stage is a real live photo of the
// chosen song; a correct landing lights that person up and adds their stem.
// Pseudo-3D: the throw happens on a floor plane (x lateral, z depth) with a
// height arc, projected in perspective towards the photo.
import { u } from '../../../scripts/url';
import { CHAPTERS } from '../../viktoria/data';
import type { MemberId } from '../../../scripts/band';
import { createStageAudio, STAGE_IDS } from './audio';
import { SONGS, type Song } from './songs';

const INK = '#0b0b0a';
const PAPER = '#ecebe6';
const DIM = '#8a8983';
const RED = '#c8452c';
const MONO = "'JetBrains Mono', ui-monospace, Menlo, monospace";

const SLOT_Z = 0.8;
const GRAV = 4;
const VH = 2;
const VZ = 1.2;
const VX = 1.5;

type Phase = 'intro' | 'aim' | 'fly' | 'land' | 'miss' | 'done';
interface Throw { x: number; z: number; h: number; vx: number; vz: number; vh: number; rot: number; vr: number; t: number }

const $ = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel)!;
const byId = Object.fromEntries(CHAPTERS.map((c) => [c.id, c])) as Record<MemberId, (typeof CHAPTERS)[number]>;
const first = (id: MemberId) => (id === 'gion' ? 'gion' : byId[id].name.split(' ')[0] + (id.startsWith('razvan') ? ` ${id.slice(-1).toUpperCase()}.` : ''));

export function initScena(): void {
  const canvas = $<HTMLCanvasElement>('[data-canvas]');
  const g = canvas.getContext('2d')!;
  const ui = {
    intro: $('[data-intro]'),
    songBtns: [...document.querySelectorAll<HTMLButtonElement>('[data-song]')],
    loading: $('[data-loading]'),
    change: $<HTMLButtonElement>('[data-change]'),
    doneSong: $('[data-done-song]'),
    doneImg: $<HTMLImageElement>('[data-done] .panel__img'),
    throws: $('[data-throws]'),
    msg: $('[data-msg]'),
    queue: $('[data-queue]'),
    done: $('[data-done]'),
    doneScore: $('[data-done-score]'),
    doneLine: $('[data-done-line]'),
    again: $<HTMLButtonElement>('[data-again]'),
    mute: $<HTMLButtonElement>('[data-mute]'),
  };
  const params = new URLSearchParams(location.search);
  let song: Song = SONGS.find((x) => x.id === params.get('piesa')) ?? SONGS[0];
  const audio = createStageAudio(song.audio);

  const img = (src: string) => Object.assign(new Image(), { src, decoding: 'async' as const });
  const faces = Object.fromEntries(STAGE_IDS.map((id) => [id, img(u(`/img/joc/${id}.webp`))])) as Record<MemberId, HTMLImageElement>;
  // Per song: the stage photo, and a muted video that replaces it once playing.
  const photos = new Map<string, HTMLImageElement>();
  const videos = new Map<string, HTMLVideoElement>();
  function prepare(sg: Song) {
    if (photos.has(sg.id)) return;
    photos.set(sg.id, img(u(sg.photo)));
    if (!sg.video) return;
    const v = document.createElement('video');
    v.muted = true;
    v.loop = true;
    v.playsInline = true;
    v.setAttribute('playsinline', '');
    v.setAttribute('muted', '');
    v.preload = sg.id === song.id ? 'auto' : 'metadata';
    v.src = u(sg.video);
    // In the DOM (invisible) so iOS Safari keeps decoding frames for the canvas.
    v.style.cssText = 'position:fixed;width:1px;height:1px;opacity:0;pointer-events:none;left:0;top:0';
    document.body.append(v);
    videos.set(sg.id, v);
  }
  // Each lit member is the stage source masked to their slice, soft-edged.
  const mask = document.createElement('canvas');
  const mx = mask.getContext('2d')!;
  function drawLit(src: CanvasImageSource, sw: number, sh: number, id: MemberId, alpha: number) {
    if (mask.width !== sw || mask.height !== sh) { mask.width = sw; mask.height = sh; }
    mx.globalCompositeOperation = 'source-over';
    mx.clearRect(0, 0, sw, sh);
    mx.drawImage(src, 0, 0, sw, sh);
    mx.globalCompositeOperation = 'destination-in';
    const { from, to } = song.spots[id];
    const gr = mx.createLinearGradient(from * sw, 0, to * sw, 0);
    gr.addColorStop(0, 'rgb(0 0 0 / 0)');
    gr.addColorStop(0.18, 'rgb(0 0 0 / 1)');
    gr.addColorStop(0.82, 'rgb(0 0 0 / 1)');
    gr.addColorStop(1, 'rgb(0 0 0 / 0)');
    mx.fillStyle = gr;
    mx.fillRect(0, 0, sw, sh);
    g.globalAlpha = alpha;
    g.drawImage(mask, L.px, L.py, L.pw, L.ph);
    g.globalAlpha = 1;
  }
  let syncT = 0;
  function playVideo() {
    videos.forEach((v, id) => { if (id !== song.id) v.pause(); });
    const v = videos.get(song.id);
    if (!v) return;
    v.preload = 'auto';
    v.currentTime = 0;
    void v.play().catch(() => {});
  }
  // The audio clock drives the video: nudge playbackRate for small drift,
  // seek only for large drift (seeks stutter on phones).
  function syncVideo(dt: number) {
    syncT += dt;
    if (syncT < 0.25 || !song.videoSync) return;
    syncT = 0;
    const v = videos.get(song.id);
    const pos = audio.position();
    if (!v || pos === null || v.readyState < 2 || !v.duration || v.paused) return;
    let d = v.currentTime - pos;
    if (d > v.duration / 2) d -= v.duration;
    if (d < -v.duration / 2) d += v.duration;
    if (Math.abs(d) > 0.4) { v.currentTime = Math.min(v.duration - 0.05, pos + 0.08); v.playbackRate = 1; }
    else if (Math.abs(d) > 0.03) v.playbackRate = d > 0 ? 0.94 : 1.06;
    else v.playbackRate = 1;
  }
  SONGS.forEach(prepare);

  // Layout (CSS px)
  let W = 400;
  let H = 800;
  let dpr = 1;
  const L = { px: 0, py: 0, pw: 0, ph: 0, yFar: 0, yNear: 0, hwFar: 0, hwNear: 0, cx: 0, sling: { x: 0, y: 0 }, pull: 0 };
  function layout() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = canvas.clientWidth;
    H = canvas.clientHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    L.pw = Math.min(W, H * 1.25);
    L.ph = L.pw * song.aspect;
    L.px = (W - L.pw) / 2;
    L.py = Math.max(H * 0.13, 70);
    L.cx = W / 2;
    L.yFar = L.py + L.ph * 0.97;
    L.yNear = H * 0.8;
    L.hwFar = L.pw / 2;
    L.hwNear = Math.max(L.pw * 0.62, W * 0.5);
    L.sling = { x: W / 2, y: L.yNear };
    L.pull = Math.min(H * 0.2, 170);
  }
  window.addEventListener('resize', layout);
  layout();

  // Perspective: s=1 at the sling (z=0), s=0 at the back of the stage (z=1).
  const sOf = (z: number) => (1 / (1 + 3 * z) - 0.25) / 0.75;
  const proj = (x: number, z: number, h = 0) => {
    const s = sOf(Math.max(-0.2, z));
    const hw = L.hwFar + (L.hwNear - L.hwFar) * s;
    const k = 0.45 + 0.55 * s;
    return { x: L.cx + x * hw, y: L.yFar + (L.yNear - L.yFar) * s - h * 190 * k, k };
  };
  const slotX = (id: MemberId) => {
    const sx = L.px + song.spots[id].at * L.pw;
    const s = sOf(SLOT_Z);
    const hw = L.hwFar + (L.hwNear - L.hwFar) * s;
    return (sx - L.cx) / hw;
  };

  // Game state
  let phase: Phase = 'intro';
  let queue: MemberId[] = [];
  let current: MemberId | null = null;
  let placed = new Set<MemberId>();
  const lit = Object.fromEntries(STAGE_IDS.map((id) => [id, 0])) as Record<MemberId, number>;
  let misses = Object.fromEntries(STAGE_IDS.map((id) => [id, 0])) as Record<MemberId, number>;
  let throws = 0;
  let th: Throw | null = null;
  let drag: { x: number; y: number; sx: number; sy: number } | null = null;
  let phaseT = 0;
  let time = 0;
  let flashSpot: MemberId | null = null;
  let flashT = 0;

  function shuffle<T>(a: T[]) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  async function newGame() {
    layout();
    ui.loading.hidden = false;
    try { await audio.start(song.audio); } catch { /* play on without sound */ }
    playVideo();
    ui.loading.hidden = true;
    ui.intro.hidden = true;
    queue = shuffle([...STAGE_IDS]);
    placed = new Set();
    STAGE_IDS.forEach((id) => (lit[id] = 0));
    misses = Object.fromEntries(STAGE_IDS.map((id) => [id, 0])) as Record<MemberId, number>;
    throws = 0;
    ui.throws.textContent = '00';
    ui.done.hidden = true;
    next();
  }

  function next() {
    current = queue.shift() ?? null;
    th = null;
    if (!current) { finish(); return; }
    phase = 'aim';
    renderQueue();
    say(`${byId[current].name}`, misses[current] >= 2 ? byId[current].role : 'Trage de portret și dă drumul');
  }

  function renderQueue() {
    ui.queue.innerHTML = '';
    for (const id of queue) {
      const im = document.createElement('img');
      im.src = u(`/img/joc/${id}.webp`);
      im.alt = byId[id].name;
      ui.queue.append(im);
    }
  }

  let msgTimer = 0;
  function say(title: string, line = '', tone: 'ok' | 'bad' | '' = '') {
    ui.msg.innerHTML = '';
    const t = document.createElement('p');
    t.className = 'serif';
    t.textContent = title;
    const l = document.createElement('p');
    l.className = 'mono';
    l.textContent = line;
    ui.msg.append(t, l);
    ui.msg.dataset.tone = tone;
    ui.msg.classList.remove('in');
    void ui.msg.offsetWidth;
    ui.msg.classList.add('in');
    window.clearTimeout(msgTimer);
  }

  function finish() {
    phase = 'done';
    const extra = throws - STAGE_IDS.length;
    ui.doneScore.textContent = `${throws}`;
    ui.doneSong.textContent = `„${song.title}”, ${song.venue}`;
    ui.doneImg.src = u(song.photo);
    ui.doneLine.textContent = extra === 0
      ? 'Din prima, toți cinci. Știi trupa pe de rost.'
      : `${STAGE_IDS.length} oameni, ${throws} aruncări. ${extra === 1 ? 'O singură greșeală.' : `${extra} greșeli.`}`;
    window.setTimeout(() => (ui.done.hidden = false), 1600);
  }

  // Input: drag from anywhere below the stage; the portrait follows the finger.
  canvas.addEventListener('pointerdown', (e) => {
    if (phase !== 'aim') return;
    canvas.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY };
  });
  canvas.addEventListener('pointermove', (e) => {
    if (drag) { drag.x = e.clientX; drag.y = e.clientY; }
  });
  const release = () => {
    if (!drag || phase !== 'aim' || !current) { drag = null; return; }
    const { dx, dy, p } = pullVec(drag);
    drag = null;
    if (p < 0.12 || dy <= 4) return;
    const len = Math.hypot(dx, dy);
    const ux = -dx / len;
    const uz = dy / len;
    const vh = VH * (0.6 + 0.4 * p);
    th = { x: 0, z: 0, h: 0, vx: ux * VX * p, vz: uz * VZ * p, vh, rot: 0, vr: (Math.random() - 0.5) * 6, t: 0 };
    throws++;
    ui.throws.textContent = String(throws).padStart(2, '0');
    phase = 'fly';
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', () => (drag = null));

  // Relative drag: wherever you start, pulling down/back loads the sling.
  function pullVec(d: { x: number; y: number; sx: number; sy: number }) {
    let dx = d.x - d.sx;
    let dy = d.y - d.sy;
    const len = Math.hypot(dx, dy);
    if (len > L.pull) { dx *= L.pull / len; dy *= L.pull / len; }
    return { dx, dy, p: Math.min(1, len / L.pull) };
  }

  function land() {
    if (!th || !current) return;
    const id = current;
    let best: MemberId | null = null;
    let bestD = 0.13;
    if (th.z > SLOT_Z - 0.13 && th.z < SLOT_Z + 0.16) {
      for (const s of STAGE_IDS) {
        const d = Math.abs(th.x - slotX(s));
        if (d < bestD) { bestD = d; best = s; }
      }
    }
    if (best === id && !placed.has(id)) {
      placed.add(id);
      phase = 'land';
      phaseT = 0;
      flashSpot = id;
      flashT = 0;
      audio.join(id, song.gain?.[id] ?? 1);
      say(byId[id].name, `${byId[id].role} · ${placed.size} din 5`, 'ok');
      return;
    }
    misses[id]++;
    phase = 'miss';
    phaseT = 0;
    audio.thud();
    const who = first(id);
    if (best && placed.has(best)) say(`Locul ăsta e luat.`, `${first(best)} e deja acolo`, 'bad');
    else if (best) say(`${who} nu cântă la ${song.spots[best].label.toLowerCase()}.`, misses[id] >= 2 ? `Indiciu: ${byId[id].role}` : 'Mai încearcă', 'bad');
    else if (th.z < SLOT_Z - 0.13) say('Prea scurt.', 'Trage mai tare', 'bad');
    else if (th.z >= SLOT_Z + 0.16) say('Prea departe.', 'A zburat peste scenă', 'bad');
    else say('Pe lângă.', 'Între două locuri', 'bad');
  }

  function update(dt: number) {
    time += dt;
    syncVideo(dt);
    ui.msg.classList.toggle('dim', phase === 'fly' || drag !== null);
    phaseT += dt;
    for (const id of STAGE_IDS) if (placed.has(id)) lit[id] = Math.min(1, lit[id] + dt / 0.9);
    flashT += dt;
    if (phase === 'fly' && th) {
      th.t += dt;
      th.x += th.vx * dt;
      th.z += th.vz * dt;
      th.vh -= GRAV * dt;
      th.h += th.vh * dt;
      th.rot += th.vr * dt;
      if (th.h <= 0) { th.h = 0; land(); }
    }
    if (phase === 'miss' && th) {
      // Tumble off the stage edge.
      th.vh -= GRAV * dt;
      th.h += th.vh * dt * 0.6;
      th.rot += th.vr * 2 * dt;
      if (phaseT > 1.1) { queue.push(current!); next(); }
    }
    if (phase === 'land' && phaseT > 1.2) next();
  }

  // ---------- drawing ----------
  function drawStage() {
    g.fillStyle = INK;
    g.fillRect(0, 0, W, H);
    const photo = photos.get(song.id)!;
    const v = videos.get(song.id);
    const live = !!v && v.readyState >= 2 && !v.paused;
    const src: CanvasImageSource | null = live ? v! : photo.complete && photo.naturalWidth ? photo : null;
    if (src) {
      const sw = live ? v!.videoWidth : photo.naturalWidth;
      const sh = live ? v!.videoHeight : photo.naturalHeight;
      g.globalAlpha = 0.16;
      g.drawImage(src, L.px, L.py, L.pw, L.ph);
      g.globalAlpha = 1;
      for (const id of STAGE_IDS) {
        if (lit[id] <= 0) continue;
        drawLit(src, sw, sh, id, lit[id]);
        // Spot from above
        const sx = L.px + song.spots[id].at * L.pw;
        const gr = g.createRadialGradient(sx, L.py, 4, sx, L.py + L.ph * 0.4, L.ph * 0.9);
        gr.addColorStop(0, `rgb(255 250 235 / ${0.18 * lit[id]})`);
        gr.addColorStop(1, 'rgb(255 250 235 / 0)');
        g.fillStyle = gr;
        g.globalAlpha = 1;
        g.fillRect(L.px + song.spots[id].from * L.pw, L.py, (song.spots[id].to - song.spots[id].from) * L.pw, L.ph);
      }
    }
    // Frame lines
    g.strokeStyle = 'rgb(236 235 230 / 0.25)';
    g.lineWidth = 1;
    g.strokeRect(L.px + 0.5, L.py + 0.5, L.pw - 1, L.ph - 1);

    // Floor: perspective lines from the stage edge to the viewer.
    g.strokeStyle = 'rgb(236 235 230 / 0.09)';
    for (let i = -6; i <= 6; i++) {
      const a = proj(i / 6, 1);
      const b = proj(i / 6 * 1.4, -0.1);
      g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
    }
    for (const z of [0.2, 0.4, 0.6, 0.8, 1]) {
      const a = proj(-1.4, z);
      const b = proj(1.4, z);
      g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke();
    }

    // Spots on the floor: dashed ellipses with mono labels.
    g.font = `400 10px ${MONO}`;
    g.textAlign = 'center';
    for (const id of STAGE_IDS) {
      const c = proj(slotX(id), SLOT_Z);
      const rx = 0.11 * (L.hwFar + (L.hwNear - L.hwFar) * sOf(SLOT_Z));
      const ry = rx * 0.32;
      const done = placed.has(id);
      const flash = flashSpot === id && flashT < 0.6 ? 1 - flashT / 0.6 : 0;
      g.setLineDash(done ? [] : [3, 4]);
      g.strokeStyle = done ? PAPER : 'rgb(236 235 230 / 0.45)';
      g.lineWidth = done ? 1.5 : 1;
      g.beginPath(); g.ellipse(c.x, c.y, rx + flash * 18, ry + flash * 6, 0, 0, Math.PI * 2); g.stroke();
      g.setLineDash([]);
      g.fillStyle = done ? PAPER : DIM;
      g.fillText(song.spots[id].label.toUpperCase(), c.x, c.y + ry + 14);
    }
    g.textAlign = 'left';
  }

  function drawCard(id: MemberId, x: number, y: number, k: number, rot: number, alpha = 1) {
    const w = 58 * k;
    const h = 72 * k;
    g.save();
    g.translate(x, y);
    g.rotate(rot);
    g.globalAlpha = alpha;
    g.fillStyle = PAPER;
    g.fillRect(-w / 2 - 3 * k, -h / 2 - 3 * k, w + 6 * k, h + 16 * k);
    const im = faces[id];
    if (im.complete && im.naturalWidth) {
      const s = Math.max(w / im.naturalWidth, h / im.naturalHeight);
      const sw = w / s;
      const sh = h / s;
      g.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) / 2, sw, sh, -w / 2, -h / 2, w, h);
    }
    g.fillStyle = INK;
    g.font = `400 ${Math.max(7, 8 * k)}px ${MONO}`;
    g.textAlign = 'center';
    g.fillText(first(id).toUpperCase(), 0, h / 2 + 10 * k);
    g.textAlign = 'left';
    g.restore();
  }

  function drawSling() {
    const { x, y } = L.sling;
    const postL = { x: x - 46, y: y + 6 };
    const postR = { x: x + 46, y: y + 6 };
    g.strokeStyle = 'rgb(236 235 230 / 0.6)';
    g.lineWidth = 1;
    for (const p of [postL, postR]) {
      g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x, p.y + 70); g.stroke();
      g.fillStyle = RED;
      g.fillRect(p.x - 2, p.y - 2, 4, 4);
    }
    if (phase !== 'aim' || !current) return;
    let cx = x;
    let cy = y;
    let p = 0;
    if (drag) {
      const v = pullVec(drag);
      cx = x + v.dx;
      cy = y + v.dy;
      p = v.p;
    }
    g.strokeStyle = PAPER;
    g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(postL.x, postL.y); g.lineTo(cx, cy); g.lineTo(postR.x, postR.y); g.stroke();
    // Trajectory hint: only the first part of the arc.
    if (drag && p > 0.12) {
      const v = pullVec(drag);
      const len = Math.hypot(v.dx, v.dy);
      if (v.dy > 4) {
        const vx = (-v.dx / len) * VX * p;
        const vz = (v.dy / len) * VZ * p;
        const vh = VH * (0.6 + 0.4 * p);
        g.fillStyle = PAPER;
        for (let i = 1; i <= 7; i++) {
          const t = i * 0.05;
          const q = proj(vx * t, vz * t, vh * t - (GRAV * t * t) / 2);
          g.globalAlpha = 0.7 - i * 0.08;
          g.beginPath(); g.arc(q.x, q.y, 2, 0, Math.PI * 2); g.fill();
        }
        g.globalAlpha = 1;
      }
    }
    drawCard(current, cx, cy - 20, 1, 0);
  }

  function drawThrow() {
    if (!th || !current || phase === 'aim') return;
    if (phase === 'land') {
      // Fade into the photo.
      const q = proj(th.x, th.z, phaseT * 0.6);
      drawCard(current, q.x, q.y - 30 * q.k, q.k, th.rot * (1 - phaseT), Math.max(0, 1 - phaseT / 0.8));
      return;
    }
    const q = proj(th.x, th.z, th.h);
    // Shadow on the floor
    const sh = proj(th.x, th.z, 0);
    g.fillStyle = 'rgb(0 0 0 / 0.45)';
    g.beginPath(); g.ellipse(sh.x, sh.y, 22 * sh.k, 6 * sh.k, 0, 0, Math.PI * 2); g.fill();
    drawCard(current, q.x, q.y - 30 * q.k, q.k, th.rot, phase === 'miss' ? Math.max(0, 1 - phaseT) : 1);
  }

  function draw() {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawStage();
    drawThrow();
    drawSling();
  }

  let last = performance.now();
  function frame(now: number) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  for (const btn of ui.songBtns) {
    btn.addEventListener('click', () => {
      audio.unlock();
      song = SONGS.find((x) => x.id === btn.dataset.song) ?? SONGS[0];
      ui.songBtns.forEach((b) => (b.disabled = true));
      void newGame().finally(() => ui.songBtns.forEach((b) => (b.disabled = false)));
    });
  }
  ui.again.addEventListener('click', () => { audio.unlock(); void newGame(); });
  ui.change.addEventListener('click', () => { ui.done.hidden = true; ui.intro.hidden = false; phase = 'intro'; });
  ui.mute.addEventListener('click', () => {
    audio.setMuted(!audio.muted);
    ui.mute.textContent = audio.muted ? 'Sunet off' : 'Sunet on';
  });

  // Test hook: ?autoaim throws every member at their spot (used by screenshots).
  if (new URLSearchParams(location.search).has('autoaim')) {
    (window as unknown as { __scena: unknown }).__scena = {
      aim() {
        if (phase !== 'aim' || !current) return false;
        const tx = slotX(current);
        // Solve for p with straight-ish aim: z = VZ p uz * T, x = VX p ux * T, T = 2 VH (0.6+0.4p) / GRAV
        let best = { err: 1e9, dx: 0, dy: 0 };
        for (let p = 0.3; p <= 1; p += 0.01) {
          const T = (2 * VH * (0.6 + 0.4 * p)) / GRAV;
          for (let a = -1.2; a <= 1.2; a += 0.01) {
            const ux = Math.sin(a);
            const uz = Math.cos(a);
            const err = Math.hypot(VX * p * ux * T - tx, VZ * p * uz * T - SLOT_Z);
            if (err < best.err) best = { err, dx: -ux * p * L.pull, dy: uz * p * L.pull };
          }
        }
        drag = { sx: L.sling.x, sy: L.sling.y, x: L.sling.x + best.dx, y: L.sling.y + best.dy };
        return true;
      },
      release,
      state: () => ({ phase, placed: placed.size, throws }),
    };
  }
}
