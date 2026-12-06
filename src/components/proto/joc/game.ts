import { u } from '../../../scripts/url';
// "Viktoria, în zbor": tap to keep a strip of film in the air between columns.
// Each column cleared develops one more member's frame on the strip and opens
// up the live recording. Art direction follows /v/viktoria: black and white,
// serif + mono type, grain, a single red accent. Canvas 2D, fixed-step physics
// in a 1000-unit-tall world scaled to the screen.
import { createMusic } from './music';
import { REWARDS, MEMBERS, face, type Reward } from './rewards';
import { createRecorder, type Clip } from './recorder';
import { CONTEST } from './contest';

const H = 1000;
const GROUND = H - 70;
const GRAVITY = 2500;
const FLAP = -700;
const MAX_FALL = 1100;
const COL_W = 96;
const FRAME_W = 44;
const FRAME_H = 54;
const STRIP_W = MEMBERS.length * (FRAME_W + 6) + 18;
const STRIP_H = 96;
const STEP = 1 / 120;

const INK = '#0b0b0a';
const PAPER = '#ecebe6';
const DIM = '#8a8983';
const RED = '#c8452c';
const MONO = "'JetBrains Mono', ui-monospace, Menlo, monospace";
const SERIF = "'Instrument Serif', Georgia, serif";

type State = 'intro' | 'ready' | 'play' | 'dead' | 'won' | 'over' | 'paused';
interface Column { x: number; gapY: number; gap: number; passed: boolean; n: number }
interface Speck { x: number; y: number; vx: number; vy: number; life: number; max: number }

const $ = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel)!;

export function initGame(): void {
  const root = $<HTMLElement>('[data-joc]');
  const canvas = $<HTMLCanvasElement>('[data-joc-canvas]');
  const g = canvas.getContext('2d')!;
  const ui = {
    intro: $('[data-intro]'),
    startBtn: $<HTMLButtonElement>('[data-start]'),
    startLabel: $('[data-start-label]'),
    over: $('[data-over]'),
    overScore: $('[data-over-score]'),
    overBest: $('[data-over-best]'),
    overFaces: $('[data-over-faces]'),
    overLinks: $('[data-over-links]'),
    again: $<HTMLButtonElement>('[data-again]'),
    score: $('[data-score]'),
    hint: $('[data-hint]'),
    card: $('[data-card]'),
    mute: $<HTMLButtonElement>('[data-mute]'),
    overKicker: $('[data-over-kicker]'),
    contest: $('[data-contest]'),
    clip: $('[data-clip]'),
    clipVideo: $<HTMLVideoElement>('[data-clip-video]'),
    share: $<HTMLButtonElement>('[data-share]'),
    download: $<HTMLAnchorElement>('[data-download]'),
    clipNote: $('[data-clip-note]'),
    demo: $('[data-demo]'),
  };

  const music = createMusic();
  // ?autopilot: the strip flies itself (demo / testing). Such runs are stamped
  // DEMO on screen and in the clip, and can't win the contest.
  const autopilot = new URLSearchParams(location.search).has('autopilot');
  ui.demo.hidden = !autopilot;
  const rec = createRecorder(() => music.stream());
  let recording = false;
  let clip: { file: File; url: string } | null = null;
  let cardInfo: { kicker: string; title: string; line: string; face: number; until: number } | null = null;
  let wonT = 0;

  let W = 600;
  let scale = 1;
  let dpr = 1;
  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(canvas.clientWidth * dpr);
    canvas.height = Math.round(canvas.clientHeight * dpr);
    scale = canvas.clientHeight / H;
    W = canvas.clientWidth / scale;
  }
  window.addEventListener('resize', resize);
  resize();

  const img = (src: string) => Object.assign(new Image(), { src, decoding: 'async' as const });
  const street = img(u('/img/joc/strada.webp'));
  const faces = MEMBERS.map((m) => img(face(m.id)));

  let state: State = 'intro';
  let strip = { x: 0, y: H * 0.42, vy: 0, rot: 0 };
  let cols: Column[] = [];
  let specks: Speck[] = [];
  let score = 0;
  let speed = 300;
  let dist = 0;
  let deadT = 0;
  let shake = 0;
  let joined = 0;
  let unlocked: Reward[] = [];
  let best = Number(localStorage.getItem('joc-best') || 0);
  let time = 0;
  let level = 0;
  let flash = 0;
  let colN = 0;
  // Per-frame "develop" progress so a new face fades in like a photo in a tray.
  const developed = MEMBERS.map(() => 0);

  const homeX = () => Math.max(STRIP_W / 2 + 24, Math.min(W * 0.3, 300));

  function reset() {
    strip = { x: homeX(), y: H * 0.42, vy: 0, rot: 0 };
    cols = [];
    specks = [];
    score = 0;
    speed = 300;
    dist = 0;
    joined = 0;
    colN = 0;
    developed.fill(0);
    unlocked = [];
    ui.score.textContent = '00';
  }

  function spawnColumn(x: number) {
    const gap = Math.max(260, 340 - score * 3);
    const margin = 140;
    const gapY = margin + gap / 2 + Math.random() * (GROUND - 2 * margin - gap);
    cols.push({ x, gapY, gap, passed: false, n: ++colN });
  }

  function flap() {
    if (state === 'ready') {
      state = 'play';
      ui.hint.hidden = true;
      if (rec.supported) { rec.start(); recording = true; }
    }
    if (state === 'paused') { state = 'play'; music.resume(); ui.hint.hidden = true; }
    if (state !== 'play') return;
    strip.vy = FLAP;
    music.pulse();
    for (let i = 0; i < 4; i++) {
      specks.push({
        x: strip.x - STRIP_W / 2, y: strip.y + (Math.random() - 0.5) * STRIP_H,
        vx: -80 - Math.random() * 140, vy: (Math.random() - 0.5) * 80, life: 0, max: 0.8,
      });
    }
  }
  root.addEventListener('pointerdown', (e) => {
    if ((e.target as HTMLElement).closest('button, a, [data-over], [data-intro]')) return;
    e.preventDefault();
    flap();
  });
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space' || e.code === 'ArrowUp') {
      e.preventDefault();
      if (state === 'over') again();
      else flap();
    }
  });

  ui.startBtn.addEventListener('click', async () => {
    music.unlock();
    ui.startBtn.disabled = true;
    ui.startLabel.textContent = 'Se încarcă piesa…';
    await music.ready;
    ui.intro.hidden = true;
    begin();
  });
  function again() {
    music.unlock();
    ui.over.hidden = true;
    begin();
  }
  ui.again.addEventListener('click', again);
  ui.mute.addEventListener('click', () => {
    music.setMuted(!music.muted);
    ui.mute.textContent = music.muted ? 'Sunet off' : 'Sunet on';
    ui.mute.setAttribute('aria-pressed', String(music.muted));
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state === 'play') {
      state = 'paused';
      music.suspend();
      ui.hint.textContent = 'Pauză · atinge ca să continui';
      ui.hint.hidden = false;
    }
  });

  function begin() {
    if (recording) { rec.cancel(); recording = false; }
    cardInfo = null;
    reset();
    state = 'ready';
    ui.hint.textContent = 'Atinge ca să zbori';
    ui.hint.hidden = false;
    music.start();
  }

  // Reward card, bottom-left, in the Viktoria chapter style.
  let cardTimer = 0;
  function card(r: Reward) {
    const el = ui.card;
    el.innerHTML = '';
    const text = document.createElement('div');
    const kicker = document.createElement('p');
    kicker.className = 'mono';
    const title = document.createElement('p');
    title.className = 'serif';
    const line = document.createElement('p');
    line.className = 'line';
    cardInfo = null;
    if (r.kind === 'member') {
      const im = document.createElement('img');
      im.src = face(r.member.id);
      im.alt = '';
      el.append(im);
      kicker.textContent = `${String(r.index + 1).padStart(2, '0')} / 05 — ${r.member.role}`;
      title.textContent = r.member.name;
      line.textContent = r.member.line;
    } else {
      kicker.textContent = r.cta ? `Deblocat — ${r.cta}, la final` : 'Deblocat';
      title.textContent = r.title;
      line.textContent = r.line;
    }
    text.append(kicker, title, line);
    cardInfo = {
      kicker: kicker.textContent!, title: title.textContent!, line: line.textContent!,
      face: r.kind === 'member' ? r.index : -1, until: time + 3.2,
    };
    el.append(text);
    el.classList.toggle('has-face', r.kind === 'member');
    el.hidden = false;
    el.classList.remove('in');
    void el.offsetWidth;
    el.classList.add('in');
    window.clearTimeout(cardTimer);
    cardTimer = window.setTimeout(() => (el.hidden = true), 3200);
  }

  function onPass() {
    score++;
    ui.score.textContent = String(score).padStart(2, '0');
    speed = Math.min(470, 300 + score * 7);
    music.setEnergy(Math.min(1, score / 14));
    flash = 1;
    checkWin();
    const r = REWARDS.find((x) => x.at === score);
    if (!r) return;
    unlocked.push(r);
    if (r.kind === 'member') joined = r.index + 1;
    card(r);
  }

  function checkWin() {
    if (autopilot || score < CONTEST.winAt || state !== 'play') return;
    state = 'won';
    wonT = 0;
    flash = 1;
    music.setEnergy(1);
    if (score > best) { best = score; localStorage.setItem('joc-best', String(best)); }
  }

  // Romanian plural: prima coloană, 2–19 coloane, 20+ de coloane.
  function coloane(n: number) {
    if (n === 1) return 'la prima coloană';
    const m = n % 100;
    return `după ${n} ${m === 0 || m >= 20 ? 'de coloane' : 'coloane'}`;
  }

  function die() {
    state = 'dead';
    deadT = 0;
    shake = 1;
    music.crash();
    if (navigator.vibrate) navigator.vibrate(60);
    if (score > best) { best = score; localStorage.setItem('joc-best', String(best)); }
  }

  function showOver(won = false) {
    state = 'over';
    ui.over.classList.toggle('won', won);
    ui.overKicker.textContent = won ? 'Ai câștigat' : 'Sfârșitul rolei';
    ui.contest.textContent = won
      ? `Ai ajuns la ${CONTEST.winAt}. Descarcă clipul și postează-l pe Instagram cu ${CONTEST.tag} și ${CONTEST.hashtag}. Primii ${CONTEST.prizes} primesc câte ${CONTEST.invitesEach} invitații (tu + un prieten) la ${CONTEST.event}.`
      : autopilot
        ? 'Rundă demo, pe autopilot. Nu intră în concurs.'
        : `Concurs: ajungi la ${CONTEST.winAt} de coloane, postezi clipul cu ${CONTEST.tag} și poți câștiga ${CONTEST.invitesEach} invitații la ${CONTEST.event}.`;
    void finishClip();
    ui.overScore.textContent = String(score).padStart(2, '0');
    ui.overBest.textContent = score >= best && score > 0 ? 'Coloane · record nou' : `Coloane · record ${String(best).padStart(2, '0')}`;
    ui.overFaces.innerHTML = '';
    MEMBERS.forEach((m, i) => {
      const fig = document.createElement('figure');
      if (i < joined) fig.classList.add('on');
      const im = document.createElement('img');
      im.src = face(m.id);
      im.alt = m.name;
      const cap = document.createElement('figcaption');
      cap.textContent = m.id === 'gion' ? 'gion' : m.id.startsWith('razvan') ? `Răzvan ${m.id.slice(-1).toUpperCase()}.` : m.name.split(' ')[0];
      fig.append(im, cap);
      ui.overFaces.append(fig);
    });
    ui.overLinks.innerHTML = '';
    const links: { href: string; cta: string }[] = [];
    for (const r of unlocked) {
      if (r.kind === 'fact' && r.href && r.cta) links.push({ href: r.href, cta: r.cta });
      if (r.kind === 'member' && r.member.link) links.push({ href: r.member.link.href, cta: r.member.link.label });
    }
    for (const l of links) {
      const a = document.createElement('a');
      a.href = l.href;
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = `${l.cta} ↗`;
      ui.overLinks.append(a);
    }
    const tickets = document.createElement('a');
    tickets.href = CONTEST.tickets;
    tickets.target = '_blank';
    tickets.rel = 'noopener';
    tickets.textContent = `Bilete ${CONTEST.event} ↗`;
    ui.overLinks.prepend(tickets);
    const next = REWARDS.find((x) => x.at > score);
    if (next && !won) {
      const p = document.createElement('p');
      p.className = 'next';
      p.textContent = `Următoarea surpriză: ${coloane(next.at)}`;
      ui.overLinks.append(p);
    }
    ui.over.hidden = false;
    ui.again.focus({ preventScroll: true });
  }

  async function finishClip() {
    ui.clip.hidden = true;
    if (clip) { URL.revokeObjectURL(clip.url); clip = null; }
    if (!recording) return;
    recording = false;
    ui.clip.hidden = false;
    ui.clip.classList.add('busy');
    ui.clipNote.textContent = 'Se pregătește clipul…';
    const c: Clip | null = await rec.stop();
    ui.clip.classList.remove('busy');
    if (!c) { ui.clip.hidden = true; return; }
    const name = `adamsnest-viktoria-${String(score).padStart(2, '0')}${autopilot ? '-demo' : ''}.${c.ext}`;
    const file = new File([c.blob], name, { type: c.type });
    clip = { file, url: URL.createObjectURL(c.blob) };
    ui.clipVideo.src = clip.url;
    void ui.clipVideo.play().catch(() => {});
    ui.download.href = clip.url;
    ui.download.download = name;
    const canShare = !!navigator.canShare?.({ files: [file] });
    ui.share.hidden = !canShare;
    ui.clipNote.textContent = c.ext === 'mp4'
      ? 'Clip vertical cu sunet, gata de Instagram sau TikTok.'
      : 'Clip WebM. Dacă aplicația nu-l acceptă, joacă din Chrome sau Safari ca să primești MP4.';
  }
  ui.share.addEventListener('click', async () => {
    if (!clip) return;
    try {
      await navigator.share({
        files: [clip.file],
        title: 'Viktoria, în zbor',
        text: `Am ajuns la ${score} în „Viktoria, în zbor” ${CONTEST.tag} ${CONTEST.hashtag} ${CONTEST.site}`,
      });
    } catch { /* cancelled */ }
  });

  function update(dt: number) {
    time += dt;
    if (state === 'play' || state === 'ready' || state === 'intro') dist += (state === 'play' ? speed : 120) * dt;

    if (state === 'won') {
      wonT += dt;
      dist += speed * 0.5 * dt;
      strip.vy = 0;
      strip.y += (H * 0.42 - strip.y) * Math.min(1, dt * 3);
      strip.rot *= 0.9;
      if (wonT > 2.2) showOver(true);
    } else if (state === 'ready' || state === 'intro') {
      strip.x = homeX();
      strip.y = H * 0.42 + Math.sin(time * 2.4) * 12;
      strip.rot = Math.sin(time * 2.4) * 0.03;
    } else {
      if (state !== 'over' || strip.y < GROUND - STRIP_H / 2) {
        strip.vy = Math.min(MAX_FALL, strip.vy + GRAVITY * dt);
        strip.y += strip.vy * dt;
      }
      if (strip.y < STRIP_H / 2) { strip.y = STRIP_H / 2; strip.vy = 0; }
      if (strip.y > GROUND - STRIP_H / 2) { strip.y = GROUND - STRIP_H / 2; strip.vy = 0; if (state === 'play') die(); }
      const target = Math.max(-0.35, Math.min(0.7, strip.vy / 1600));
      strip.rot += (target - strip.rot) * Math.min(1, dt * 10);
    }

    if (state === 'play' && autopilot) {
      const next = cols.find((c) => c.x + COL_W > strip.x - STRIP_W / 2);
      const aim = next ? next.gapY + next.gap * 0.12 : H * 0.45;
      if (strip.y > aim && strip.vy > 0) flap();
    }

    if (state === 'play') {
      for (const c of cols) c.x -= speed * dt;
      cols = cols.filter((c) => c.x > -COL_W);
      const last = cols[cols.length - 1];
      const spacing = Math.max(480, 570 - score * 3);
      if (!last) spawnColumn(W + 120);
      else if (last.x < W + 120 - spacing) spawnColumn(last.x + spacing);

      const hw = STRIP_W * 0.44;
      const hh = STRIP_H * 0.36;
      for (const c of cols) {
        if (!c.passed && c.x + COL_W < strip.x - hw) { c.passed = true; onPass(); }
        if (strip.x + hw > c.x + 4 && strip.x - hw < c.x + COL_W - 4) {
          if (strip.y - hh < c.gapY - c.gap / 2 || strip.y + hh > c.gapY + c.gap / 2) { die(); break; }
        }
      }
    }

    if (state === 'dead') {
      deadT += dt;
      if (deadT > 0.9) showOver();
    }

    for (let i = 0; i < developed.length; i++) {
      if (i < joined) developed[i] = Math.min(1, developed[i] + dt / 1.2);
    }
    for (const p of specks) {
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    specks = specks.filter((p) => p.life < p.max);
    shake = Math.max(0, shake - dt * 2.5);
    flash = Math.max(0, flash - dt * 2.5);
    level += (music.level() - level) * Math.min(1, dt * 12);
  }

  // ---------- drawing ----------
  function drawBackground(energy: number) {
    g.fillStyle = INK;
    g.fillRect(0, 0, W, H);
    if (street.complete && street.naturalWidth) {
      const ih = H;
      const iw = (street.naturalWidth / street.naturalHeight) * ih;
      const off = (dist * 0.1) % (iw * 2);
      g.globalAlpha = 0.28 + energy * 0.3 + level * 0.12;
      for (let x = -off; x < W; x += iw * 2) {
        g.drawImage(street, x, 0, iw, ih);
        g.save();
        g.translate(x + iw * 2, 0);
        g.scale(-1, 1);
        g.drawImage(street, 0, 0, iw, ih);
        g.restore();
      }
      g.globalAlpha = 1;
    }
    const vig = g.createRadialGradient(W / 2, H * 0.45, H * 0.2, W / 2, H * 0.45, Math.max(W, H) * 0.8);
    vig.addColorStop(0, 'rgb(11 11 10 / 0)');
    vig.addColorStop(1, 'rgb(11 11 10 / 0.85)');
    g.fillStyle = vig;
    g.fillRect(0, 0, W, H);
  }

  // Bottom timeline: a ruler that scrolls with distance, like a tape counter.
  function drawRuler() {
    g.fillStyle = INK;
    g.fillRect(0, GROUND, W, H - GROUND);
    g.fillStyle = PAPER;
    g.globalAlpha = 0.5;
    g.fillRect(0, GROUND, W, 1);
    const stepU = 24;
    const start = Math.floor(dist / stepU);
    g.font = `400 11px ${MONO}`;
    for (let k = start; (k - start) * stepU < W + stepU; k++) {
      const x = k * stepU - dist;
      const major = k % 10 === 0;
      g.fillRect(x, GROUND, 1, major ? 16 : 7);
      if (major) {
        g.fillStyle = DIM;
        g.fillText(String(k / 10).padStart(3, '0'), x + 4, GROUND + 28);
        g.fillStyle = PAPER;
      }
    }
    g.globalAlpha = 1;
  }

  function drawColumn(c: Column) {
    const top = c.gapY - c.gap / 2;
    const bot = c.gapY + c.gap / 2;
    const parts: [number, number, boolean][] = [[0, top, true], [bot, GROUND, false]];
    for (const [y0, y1, upper] of parts) {
      if (y1 <= y0) continue;
      const edge = upper ? y1 : y0;
      g.fillStyle = INK;
      g.fillRect(c.x, y0, COL_W, y1 - y0);
      g.strokeStyle = 'rgb(236 235 230 / 0.35)';
      g.lineWidth = 1;
      g.strokeRect(c.x + 0.5, y0 + 0.5, COL_W - 1, y1 - y0 - 1);
      // Meter ticks: those nearest the gap light up with the music.
      const lit = 3 + Math.round(level * 12);
      const dir = upper ? -1 : 1;
      for (let i = 0, y = edge + dir * 14; upper ? y > y0 : y < y1; i++, y += dir * 12) {
        g.fillStyle = PAPER;
        g.globalAlpha = i < lit ? Math.max(0.15, 0.75 - i * 0.04) : 0.1;
        g.fillRect(c.x + 18, y, COL_W - 36, 2);
      }
      g.globalAlpha = 1;
      g.fillStyle = RED;
      g.fillRect(c.x, upper ? edge - 2 : edge, COL_W, 2);
      g.fillStyle = DIM;
      g.font = `400 11px ${MONO}`;
      g.fillText(`№${String(c.n).padStart(2, '0')}`, c.x + 6, upper ? edge - 10 : edge + 20);
    }
  }

  function drawStrip() {
    g.save();
    g.translate(strip.x, strip.y);
    g.rotate(strip.rot);
    const w = STRIP_W;
    const h = STRIP_H;
    g.fillStyle = '#141413';
    g.fillRect(-w / 2, -h / 2, w, h);
    g.strokeStyle = 'rgb(236 235 230 / 0.6)';
    g.lineWidth = 1;
    g.strokeRect(-w / 2 + 0.5, -h / 2 + 0.5, w - 1, h - 1);
    // Sprocket holes
    g.fillStyle = '#3a3a36';
    for (let x = -w / 2 + 6; x < w / 2 - 8; x += 12) {
      g.fillRect(x, -h / 2 + 5, 6, 6);
      g.fillRect(x, h / 2 - 11, 6, 6);
    }
    // Frames: empty until a member joins, then develop into their photo.
    const fx0 = -w / 2 + 12;
    for (let i = 0; i < MEMBERS.length; i++) {
      const x = fx0 + i * (FRAME_W + 6);
      const y = -FRAME_H / 2;
      g.fillStyle = '#1f1f1d';
      g.fillRect(x, y, FRAME_W, FRAME_H);
      const im = faces[i];
      const d = developed[i];
      if (d > 0 && im.complete && im.naturalWidth) {
        g.save();
        g.beginPath();
        g.rect(x, y, FRAME_W, FRAME_H);
        g.clip();
        g.globalAlpha = d;
        g.drawImage(im, x - (FRAME_H - FRAME_W) / 2, y, FRAME_H, FRAME_H);
        g.restore();
      } else {
        g.fillStyle = '#4a4a45';
        g.font = `400 10px ${MONO}`;
        g.fillText(String(i + 1).padStart(2, '0'), x + 15, y + 31);
      }
    }
    // Rec light
    g.fillStyle = RED;
    g.globalAlpha = 0.6 + 0.4 * Math.sin(time * 6);
    g.beginPath(); g.arc(w / 2 - 6, 0, 2.5, 0, Math.PI * 2); g.fill();
    g.globalAlpha = 1;
    g.restore();
  }

  function draw() {
    const energy = Math.min(1, score / 14);
    g.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
    if (shake > 0) g.translate((Math.random() - 0.5) * 16 * shake, (Math.random() - 0.5) * 16 * shake);
    drawBackground(energy);
    for (const c of cols) drawColumn(c);
    drawRuler();
    g.fillStyle = PAPER;
    for (const p of specks) {
      g.globalAlpha = 0.6 * (1 - p.life / p.max);
      g.fillRect(p.x, p.y, 2, 2);
    }
    g.globalAlpha = 1;
    drawStrip();
    if (flash > 0) {
      g.fillStyle = `rgb(236 235 230 / ${flash * 0.06})`;
      g.fillRect(0, 0, W, H);
    }
    if (state === 'dead' || state === 'over') {
      g.fillStyle = `rgb(11 11 10 / ${Math.min(0.6, deadT)})`;
      g.fillRect(0, 0, W, H);
    }
  }

  // Vertical 9:16 frame for the clip: the game cropped around the strip, plus
  // the score, reward cards and a watermark baked in (the HTML HUD isn't captured).
  const stamp = new Date().toLocaleString('ro-RO', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  function composite() {
    const c = rec.ctx;
    const RW = rec.width;
    const RH = rec.height;
    const k = Math.max(RW / canvas.width, RH / canvas.height);
    const sw = RW / k;
    const sh = RH / k;
    const sx = Math.max(0, Math.min(canvas.width - sw, strip.x * scale * dpr - sw * 0.3));
    c.drawImage(canvas, sx, (canvas.height - sh) / 2, sw, sh, 0, 0, RW, RH);

    const top = c.createLinearGradient(0, 0, 0, 320);
    top.addColorStop(0, 'rgb(11 11 10 / 0.75)');
    top.addColorStop(1, 'rgb(11 11 10 / 0)');
    c.fillStyle = top;
    c.fillRect(0, 0, RW, 320);
    c.textBaseline = 'alphabetic';
    c.fillStyle = PAPER;
    c.font = `400 22px ${MONO}`;
    c.textAlign = 'left';
    c.fillText("ADAM'S NEST", 44, 70);
    c.textAlign = 'right';
    c.fillText('VIKTORIA, ÎN ZBOR', RW - 44, 70);
    c.textAlign = 'center';
    c.font = `400 170px ${SERIF}`;
    c.fillText(String(score).padStart(2, '0'), RW / 2, 250);
    c.fillStyle = DIM;
    c.font = `400 20px ${MONO}`;
    c.fillText(`COLOANE · ȚINTA ${CONTEST.winAt}`, RW / 2, 290);

    if (autopilot) {
      c.fillStyle = RED;
      c.font = `400 30px ${MONO}`;
      c.fillText('DEMO · AUTOPILOT', RW / 2, 350);
    }

    if (state === 'won' || (state === 'over' && score >= CONTEST.winAt && !autopilot)) {
      c.fillStyle = 'rgb(11 11 10 / 0.55)';
      c.fillRect(0, 0, RW, RH);
      c.fillStyle = PAPER;
      c.font = `italic 400 120px ${SERIF}`;
      c.fillText('Ai câștigat.', RW / 2, RH * 0.55);
      c.font = `400 22px ${MONO}`;
      c.fillText(`${CONTEST.winAt} DE COLOANE · ${CONTEST.tag.toUpperCase()}`, RW / 2, RH * 0.55 + 60);
    } else if (cardInfo && time < cardInfo.until) {
      const y0 = RH - 360;
      const bg = c.createLinearGradient(0, y0 - 80, 0, RH);
      bg.addColorStop(0, 'rgb(11 11 10 / 0)');
      bg.addColorStop(0.4, 'rgb(11 11 10 / 0.8)');
      c.fillStyle = bg;
      c.fillRect(0, y0 - 80, RW, RH - y0 + 80);
      let x = 44;
      const im = cardInfo.face >= 0 ? faces[cardInfo.face] : null;
      if (im && im.complete && im.naturalWidth) {
        c.drawImage(im, 0, 0, im.naturalWidth, im.naturalHeight, x, y0, 120, 120);
        x += 144;
      }
      c.textAlign = 'left';
      c.fillStyle = DIM;
      c.font = `400 20px ${MONO}`;
      c.fillText(cardInfo.kicker.toUpperCase(), x, y0 + 20);
      c.fillStyle = PAPER;
      c.font = `400 72px ${SERIF}`;
      c.fillText(cardInfo.title, x, y0 + 92);
      c.fillStyle = '#cfcec8';
      c.font = '400 26px ui-sans-serif, system-ui, sans-serif';
      wrap(c, cardInfo.line, 44, y0 + 170, RW - 88, 34);
    }

    c.textAlign = 'left';
    c.fillStyle = PAPER;
    c.globalAlpha = 0.85;
    c.font = `400 20px ${MONO}`;
    c.fillText(CONTEST.site.toUpperCase(), 44, RH - 44);
    c.textAlign = 'right';
    c.fillText(stamp, RW - 44, RH - 44);
    c.globalAlpha = 1;
    c.textAlign = 'left';
  }

  function wrap(c: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number) {
    let line = '';
    for (const word of text.split(' ')) {
      const test = line ? `${line} ${word}` : word;
      if (c.measureText(test).width > maxW && line) { c.fillText(line, x, y); line = word; y += lh; }
      else line = test;
    }
    if (line) c.fillText(line, x, y);
  }

  let last = performance.now();
  let acc = 0;
  function frame(now: number) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (state !== 'paused') {
      acc += dt;
      while (acc >= STEP) { update(STEP); acc -= STEP; }
    }
    draw();
    if (recording) composite();
    requestAnimationFrame(frame);
  }
  reset();
  requestAnimationFrame(frame);
}
