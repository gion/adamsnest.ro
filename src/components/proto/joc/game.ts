// "Duba din cuib": tap to keep the band's flying van between speaker stacks.
// Canvas 2D, fixed-step physics in a 1000-unit-tall world scaled to the screen.
import { MEMBER_INFO, type MemberId } from '../../../scripts/band';
import { createMusic } from './music';
import { REWARDS, SEAT_ORDER, MEMBER_LINKS, memberTitle, type Reward } from './rewards';

const H = 1000;
const GROUND = H - 90;
const GRAVITY = 2500;
const FLAP = -700;
const MAX_FALL = 1100;
const STACK_W = 112;
const VAN_W = 150;
const VAN_H = 74;
const STEP = 1 / 120;

type State = 'intro' | 'ready' | 'play' | 'dead' | 'over' | 'paused';
interface Stack { x: number; gapY: number; gap: number; passed: boolean }
interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; color: string; glyph: string }
interface Star { x: number; y: number; r: number; z: number; tw: number }

const $ = <T extends HTMLElement>(sel: string) => document.querySelector<T>(sel)!;

export function initGame(): void {
  const root = $<HTMLElement>('[data-joc]');
  const canvas = $<HTMLCanvasElement>('[data-joc-canvas]');
  const g = canvas.getContext('2d')!;
  const ui = {
    intro: $('[data-intro]'),
    startBtn: $<HTMLButtonElement>('[data-start]'),
    over: $('[data-over]'),
    overScore: $('[data-over-score]'),
    overBest: $('[data-over-best]'),
    overSeats: $('[data-over-seats]'),
    overLinks: $('[data-over-links]'),
    again: $<HTMLButtonElement>('[data-again]'),
    score: $('[data-score]'),
    hint: $('[data-hint]'),
    seats: $('[data-seats]'),
    toast: $('[data-toast]'),
    mute: $<HTMLButtonElement>('[data-mute]'),
  };

  const music = createMusic();
  // ?autopilot: the van flies itself (demo / testing rewards).
  const autopilot = new URLSearchParams(location.search).has('autopilot');

  // Viewport
  let W = 600;
  let scale = 1;
  let dpr = 1;
  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    const cw = canvas.clientWidth;
    const ch = canvas.clientHeight;
    canvas.width = Math.round(cw * dpr);
    canvas.height = Math.round(ch * dpr);
    scale = ch / H;
    W = cw / scale;
  }
  window.addEventListener('resize', resize);
  resize();

  // World state
  let state: State = 'intro';
  let van = { x: 0, y: H * 0.42, vy: 0, rot: 0 };
  let stacks: Stack[] = [];
  let particles: Particle[] = [];
  let score = 0;
  let speed = 300;
  let dist = 0;
  let deadT = 0;
  let shake = 0;
  let boarded: MemberId[] = [];
  let unlocked: Reward[] = [];
  let best = Number(localStorage.getItem('joc-best') || 0);
  let time = 0;
  let level = 0;
  let flash = 0;

  const stars: Star[] = Array.from({ length: 90 }, () => ({
    x: Math.random() * 2400, y: Math.random() * GROUND * 0.8,
    r: Math.random() * 1.6 + 0.4, z: Math.random() * 0.25 + 0.05, tw: Math.random() * 6,
  }));
  // Skyline: random blocks plus a palace-like tower, repeated.
  const SKY_W = 1600;
  const skyline: { x: number; w: number; h: number; spire?: boolean }[] = [];
  for (let x = 0; x < SKY_W;) {
    const w = 40 + Math.random() * 90;
    skyline.push({ x, w, h: 60 + Math.random() * 150 });
    x += w + Math.random() * 12;
  }
  skyline.push({ x: 700, w: 70, h: 300, spire: true });

  function reset() {
    van = { x: Math.min(W * 0.3, 320), y: H * 0.42, vy: 0, rot: 0 };
    stacks = [];
    particles = [];
    score = 0;
    speed = 300;
    dist = 0;
    boarded = [];
    unlocked = [];
    renderSeats();
    ui.score.textContent = '0';
  }

  function spawnStack(x: number) {
    const gap = Math.max(250, 330 - score * 3);
    const margin = 150;
    const gapY = margin + gap / 2 + Math.random() * (GROUND - 2 * margin - gap);
    stacks.push({ x, gapY, gap, passed: false });
  }

  // Input
  function flap() {
    if (state === 'ready') { state = 'play'; ui.hint.hidden = true; }
    if (state === 'paused') { state = 'play'; music.resume(); ui.hint.hidden = true; }
    if (state !== 'play') return;
    van.vy = FLAP;
    music.pulse();
    for (let i = 0; i < 3; i++) {
      particles.push({
        x: van.x - VAN_W / 2, y: van.y + 10, vx: -120 - Math.random() * 160, vy: (Math.random() - 0.3) * 160,
        life: 0, max: 0.9, color: boarded.length ? MEMBER_INFO[boarded[Math.floor(Math.random() * boarded.length)]].color : '#e8c26a',
        glyph: Math.random() < 0.5 ? '♪' : '♫',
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
    ui.startBtn.textContent = 'se acordează…';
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
    ui.mute.textContent = music.muted ? '🔇' : '🔊';
    ui.mute.setAttribute('aria-pressed', String(music.muted));
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state === 'play') {
      state = 'paused';
      music.suspend();
      ui.hint.textContent = 'Pauză. Atinge ca să continui.';
      ui.hint.hidden = false;
    }
  });

  function begin() {
    reset();
    state = 'ready';
    ui.hint.textContent = 'Atinge ca să zbori';
    ui.hint.hidden = false;
    music.start();
  }

  // Rewards
  let toastTimer = 0;
  function toast(title: string, line: string, color = '#e8c26a') {
    ui.toast.innerHTML = '';
    const t = document.createElement('strong');
    t.textContent = title;
    const l = document.createElement('span');
    l.textContent = line;
    ui.toast.append(t, l);
    ui.toast.style.setProperty('--c', color);
    ui.toast.hidden = false;
    ui.toast.classList.remove('in');
    void ui.toast.offsetWidth;
    ui.toast.classList.add('in');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => (ui.toast.hidden = true), 2800);
  }

  function renderSeats() {
    ui.seats.innerHTML = '';
    for (const id of SEAT_ORDER) {
      const m = MEMBER_INFO[id];
      const li = document.createElement('li');
      li.textContent = m.short;
      li.title = `${m.name} · ${m.role}`;
      li.style.setProperty('--c', m.color);
      if (boarded.includes(id)) li.classList.add('on');
      ui.seats.append(li);
    }
  }

  function onPass() {
    score++;
    ui.score.textContent = String(score);
    ui.score.classList.remove('bump');
    void ui.score.offsetWidth;
    ui.score.classList.add('bump');
    speed = Math.min(470, 300 + score * 7);
    music.setEnergy(Math.min(1, score / 14));
    flash = 1;
    const r = REWARDS.find((x) => x.at === score);
    if (!r) return;
    unlocked.push(r);
    if (r.kind === 'member') {
      boarded.push(r.id);
      renderSeats();
      toast(memberTitle(r.id), r.line, MEMBER_INFO[r.id].color);
      burst(van.x, van.y, MEMBER_INFO[r.id].color, 14);
    } else {
      toast(r.title, r.cta ? `${r.line} (link la final)` : r.line);
      burst(van.x, van.y, '#f1ede4', 18);
    }
  }

  function burst(x: number, y: number, color: string, n: number) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      particles.push({
        x, y, vx: Math.cos(a) * 260, vy: Math.sin(a) * 260, life: 0, max: 1.1, color,
        glyph: ['♪', '♫', '★'][i % 3],
      });
    }
  }

  // Romanian plural: 1 boxă, 2–19 boxe, 20+ de boxe.
  function boxe(n: number) {
    if (n === 1) return 'la prima boxă';
    const m = n % 100;
    return `după ${n} ${m === 0 || m >= 20 ? 'de boxe' : 'boxe'}`;
  }

  function die() {
    state = 'dead';
    deadT = 0;
    shake = 1;
    music.crash();
    if (navigator.vibrate) navigator.vibrate(60);
    if (score > best) { best = score; localStorage.setItem('joc-best', String(best)); }
  }

  function showOver() {
    state = 'over';
    ui.overScore.textContent = String(score);
    ui.overBest.textContent = score >= best && score > 0 ? 'Record nou!' : `Record: ${best}`;
    ui.overSeats.textContent = boarded.length === 5
      ? 'Toată trupa a fost în dubă.'
      : `${boarded.length} din 5 membri au urcat în dubă.`;
    ui.overLinks.innerHTML = '';
    const links: { href: string; cta: string; title: string }[] = [];
    for (const r of unlocked) {
      if (r.kind === 'fact' && r.href && r.cta) links.push({ href: r.href, cta: r.cta, title: r.title });
      if (r.kind === 'member' && MEMBER_LINKS[r.id]) links.push({ ...MEMBER_LINKS[r.id]!, title: MEMBER_INFO[r.id].short });
    }
    for (const l of links) {
      const a = document.createElement('a');
      a.href = l.href;
      a.target = '_blank';
      a.rel = 'noopener';
      a.textContent = `${l.cta} ↗`;
      ui.overLinks.append(a);
    }
    const next = REWARDS.find((x) => x.at > score);
    if (next) {
      const p = document.createElement('p');
      p.className = 'next';
      p.textContent = `Următoarea surpriză: ${boxe(next.at)}.`;
      ui.overLinks.append(p);
    }
    ui.over.hidden = false;
    ui.again.focus({ preventScroll: true });
  }

  // Simulation
  function update(dt: number) {
    time += dt;
    const moving = state === 'play' || state === 'ready' || state === 'intro';
    if (moving) dist += (state === 'play' ? speed : 140) * dt;

    if (state === 'ready' || state === 'intro') {
      van.x = Math.min(W * 0.3, 320);
      van.y = H * 0.42 + Math.sin(time * 3) * 14;
      van.rot = Math.sin(time * 3) * 0.04;
    } else if (state === 'play' || state === 'dead' || state === 'over') {
      if (state !== 'over' || van.y < GROUND - VAN_H / 2) {
        van.vy = Math.min(MAX_FALL, van.vy + GRAVITY * dt);
        van.y += van.vy * dt;
      }
      if (van.y < VAN_H / 2) { van.y = VAN_H / 2; van.vy = 0; }
      if (van.y > GROUND - VAN_H / 2) { van.y = GROUND - VAN_H / 2; van.vy = 0; if (state === 'play') die(); }
      const target = Math.max(-0.45, Math.min(0.9, van.vy / 1400));
      van.rot += (target - van.rot) * Math.min(1, dt * 10);
    }

    if (state === 'play' && autopilot) {
      const next = stacks.find((s) => s.x + STACK_W > van.x - VAN_W / 2);
      const aim = next ? next.gapY + next.gap * 0.12 : H * 0.45;
      if (van.y > aim && van.vy > 0) flap();
    }

    if (state === 'play') {
      for (const s of stacks) s.x -= speed * dt;
      stacks = stacks.filter((s) => s.x > -STACK_W);
      const last = stacks[stacks.length - 1];
      const spacing = Math.max(470, 560 - score * 3);
      if (!last) spawnStack(W + 120);
      else if (last.x < W + 120 - spacing) spawnStack(last.x + spacing);

      // Collision: forgiving box inside the van sprite.
      const hw = VAN_W * 0.42;
      const hh = VAN_H * 0.38;
      for (const s of stacks) {
        if (!s.passed && s.x + STACK_W < van.x - hw) { s.passed = true; onPass(); }
        if (van.x + hw > s.x + 6 && van.x - hw < s.x + STACK_W - 6) {
          if (van.y - hh < s.gapY - s.gap / 2 || van.y + hh > s.gapY + s.gap / 2) { die(); break; }
        }
      }
    }

    if (state === 'dead') {
      deadT += dt;
      if (deadT > 0.9) showOver();
    }

    for (const p of particles) {
      p.life += dt;
      p.x += p.vx * dt - (state === 'play' ? speed * dt * 0.3 : 0);
      p.y += p.vy * dt;
      p.vy += 300 * dt;
    }
    particles = particles.filter((p) => p.life < p.max);
    shake = Math.max(0, shake - dt * 2.5);
    flash = Math.max(0, flash - dt * 3);
    const lv = music.level();
    level += (lv - level) * Math.min(1, dt * 12);
  }

  // Drawing
  function drawBackground(energy: number) {
    const sky = g.createLinearGradient(0, 0, 0, GROUND);
    sky.addColorStop(0, '#07070b');
    sky.addColorStop(1, `hsl(${265 - energy * 40} ${25 + energy * 25}% ${10 + energy * 8}%)`);
    g.fillStyle = sky;
    g.fillRect(0, 0, W, H);

    // Stage lights sweeping once the band warms up.
    if (energy > 0.35) {
      const a = (energy - 0.35) * 0.35 * (0.6 + level);
      for (let i = 0; i < 3; i++) {
        const ang = Math.sin(time * (0.6 + i * 0.2) + i * 2) * 0.5;
        const ox = W * (0.2 + i * 0.3);
        g.save();
        g.translate(ox, GROUND);
        g.rotate(ang);
        const grad = g.createLinearGradient(0, 0, 0, -GROUND);
        const col = ['232 194 106', '199 154 214', '122 166 194'][i];
        grad.addColorStop(0, `rgb(${col} / ${a})`);
        grad.addColorStop(1, `rgb(${col} / 0)`);
        g.fillStyle = grad;
        g.beginPath();
        g.moveTo(-10, 0); g.lineTo(10, 0); g.lineTo(160, -GROUND); g.lineTo(-160, -GROUND);
        g.fill();
        g.restore();
      }
    }

    for (const s of stars) {
      const x = ((s.x - dist * s.z) % 2400 + 2400) % 2400;
      if (x > W) continue;
      const tw = 0.5 + 0.5 * Math.sin(time * 2 + s.tw);
      g.globalAlpha = 0.3 + tw * 0.4 + level * 0.5;
      g.fillStyle = '#f1ede4';
      g.beginPath();
      g.arc(x, s.y, s.r * (1 + level * 0.8), 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;

    // Moon
    g.fillStyle = '#f1ede4';
    g.globalAlpha = 0.9;
    g.beginPath(); g.arc(W * 0.78, 250, 46, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#07070b';
    g.beginPath(); g.arc(W * 0.78 + 18, 240, 42, 0, Math.PI * 2); g.fill();
    g.globalAlpha = 1;

    // Skyline
    const off = (dist * 0.25) % SKY_W;
    g.fillStyle = '#121119';
    for (let rep = 0; rep < Math.ceil(W / SKY_W) + 1; rep++) {
      for (const b of skyline) {
        const x = b.x - off + rep * SKY_W;
        if (x + b.w < 0 || x > W) continue;
        g.fillRect(x, GROUND - b.h, b.w, b.h);
        if (b.spire) {
          g.beginPath();
          g.moveTo(x + 18, GROUND - b.h); g.lineTo(x + b.w / 2, GROUND - b.h - 90); g.lineTo(x + b.w - 18, GROUND - b.h);
          g.fill();
          g.fillRect(x - 60, GROUND - 170, b.w + 120, 170);
        }
      }
      // Lit windows
      g.fillStyle = `rgb(232 194 106 / ${0.25 + energy * 0.35})`;
      for (const b of skyline) {
        const x = b.x - off + rep * SKY_W;
        if (x + b.w < 0 || x > W) continue;
        for (let wy = GROUND - b.h + 14; wy < GROUND - 14; wy += 26) {
          for (let wx = x + 8; wx < x + b.w - 10; wx += 18) {
            if (((wx * 7 + wy * 13) | 0) % 5 === 0) g.fillRect(wx, wy, 6, 9);
          }
        }
      }
      g.fillStyle = '#121119';
    }

    // Road
    g.fillStyle = '#16151a';
    g.fillRect(0, GROUND, W, H - GROUND);
    g.fillStyle = '#2a2926';
    g.fillRect(0, GROUND, W, 4);
    g.fillStyle = '#8d887d';
    const dash = 80;
    for (let x = -((dist) % (dash * 2)); x < W; x += dash * 2) g.fillRect(x, GROUND + 44, dash, 6);
  }

  function drawStack(s: Stack) {
    const top = s.gapY - s.gap / 2;
    const bot = s.gapY + s.gap / 2;
    drawCabinets(s.x, 0, top, true);
    drawCabinets(s.x, bot, GROUND, false);
  }

  function drawCabinets(x: number, y0: number, y1: number, hanging: boolean) {
    const h = y1 - y0;
    if (h <= 0) return;
    g.fillStyle = '#1d1c1a';
    g.fillRect(x, y0, STACK_W, h);
    g.strokeStyle = '#3a3833';
    g.lineWidth = 3;
    const cab = 120;
    // Cabinets aligned from the gap edge outward so the gap always shows a full face.
    const start = hanging ? y1 : y0;
    const dir = hanging ? -1 : 1;
    for (let k = 0; k * cab < h + cab; k++) {
      const cy = start + dir * k * cab;
      const top = hanging ? cy - cab : cy;
      if (hanging ? cy < y0 : cy > y1) break;
      g.strokeRect(x + 2, top + 2, STACK_W - 4, cab - 4);
      const cx = x + STACK_W / 2;
      const mid = top + cab / 2;
      const pump = 1 + level * 0.12;
      g.fillStyle = '#0c0c0b';
      g.beginPath(); g.arc(cx, mid, 40, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#26241f';
      g.beginPath(); g.arc(cx, mid, 30 * pump, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#3a3833';
      g.beginPath(); g.arc(cx, mid, 10 * pump, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#1d1c1a';
    }
    // Gap lip with a light strip
    const lipY = hanging ? y1 - 10 : y0;
    g.fillStyle = '#2f2d29';
    g.fillRect(x - 6, lipY, STACK_W + 12, 10);
    g.fillStyle = `rgb(232 194 106 / ${0.35 + level * 0.6})`;
    g.fillRect(x - 6, hanging ? y1 - 3 : y0, STACK_W + 12, 3);
  }

  function drawVan() {
    g.save();
    g.translate(van.x, van.y);
    g.rotate(van.rot);
    const w = VAN_W;
    const h = VAN_H;

    // Nest on the roof
    g.strokeStyle = '#8a6a3b';
    g.lineWidth = 3;
    for (let i = 0; i < 7; i++) {
      g.beginPath();
      g.ellipse(-8 + Math.sin(i * 1.7) * 6, -h / 2 - 8, 34 - i * 2, 9, Math.sin(i) * 0.15, Math.PI, Math.PI * 2);
      g.stroke();
    }
    g.fillStyle = '#e8c26a';
    g.beginPath(); g.ellipse(-14, -h / 2 - 12, 6, 8, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(-1, -h / 2 - 12, 6, 8, 0, 0, Math.PI * 2); g.fill();

    // Body
    g.fillStyle = '#f1ede4';
    roundRect(-w / 2, -h / 2, w, h, 18);
    g.fill();
    g.fillStyle = '#d2563a';
    g.fillRect(-w / 2, 9, w, 8);
    // Windshield
    g.fillStyle = '#20303a';
    g.beginPath();
    g.moveTo(w / 2 - 28, -h / 2 + 8); g.lineTo(w / 2 - 4, -h / 2 + 8); g.lineTo(w / 2 - 2, 0); g.lineTo(w / 2 - 28, 0);
    g.closePath(); g.fill();

    // Five side windows, a member in each once they board
    const ww = 18;
    for (let i = 0; i < 5; i++) {
      const x = -w / 2 + 10 + i * (ww + 4);
      g.fillStyle = '#20303a';
      roundRect(x, -h / 2 + 8, ww, 26, 4);
      g.fill();
      const id = SEAT_ORDER[i];
      if (boarded.includes(id)) {
        const bob = Math.sin(time * 10 + i) * (1 + level * 3);
        g.fillStyle = MEMBER_INFO[id].color;
        g.beginPath(); g.arc(x + ww / 2, -h / 2 + 22 + bob, 6.5, 0, Math.PI * 2); g.fill();
        g.fillRect(x + 3, -h / 2 + 28 + bob, ww - 6, 8);
      }
    }
    g.fillStyle = '#0d0d0c';
    g.font = '700 10px ui-sans-serif, system-ui, sans-serif';
    g.fillText("ADAM'S NEST", -w / 2 + 34, 4);

    // Wheels
    for (const wx of [-w / 2 + 30, w / 2 - 30]) {
      g.fillStyle = '#0d0d0c';
      g.beginPath(); g.arc(wx, h / 2, 15, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#8d887d';
      g.lineWidth = 2;
      const a = dist / 15;
      g.beginPath(); g.moveTo(wx + Math.cos(a) * 9, h / 2 + Math.sin(a) * 9); g.lineTo(wx - Math.cos(a) * 9, h / 2 - Math.sin(a) * 9); g.stroke();
    }
    // Headlight
    g.fillStyle = `rgb(255 236 180 / ${0.6 + level * 0.4})`;
    g.beginPath(); g.arc(w / 2 - 6, 10, 5, 0, Math.PI * 2); g.fill();
    g.restore();

    // Headlight beam
    g.save();
    g.translate(van.x, van.y);
    g.rotate(van.rot);
    const beam = g.createLinearGradient(VAN_W / 2, 0, VAN_W / 2 + 260, 0);
    beam.addColorStop(0, 'rgb(255 236 180 / 0.25)');
    beam.addColorStop(1, 'rgb(255 236 180 / 0)');
    g.fillStyle = beam;
    g.beginPath(); g.moveTo(VAN_W / 2 - 6, 6); g.lineTo(VAN_W / 2 + 260, -40); g.lineTo(VAN_W / 2 + 260, 70); g.closePath(); g.fill();
    g.restore();
  }

  function roundRect(x: number, y: number, w: number, h: number, r: number) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  function draw() {
    const energy = Math.min(1, score / 14);
    g.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
    if (shake > 0) g.translate((Math.random() - 0.5) * 18 * shake, (Math.random() - 0.5) * 18 * shake);
    drawBackground(energy);
    for (const s of stacks) drawStack(s);
    for (const p of particles) {
      g.globalAlpha = 1 - p.life / p.max;
      g.fillStyle = p.color;
      g.font = '700 28px ui-sans-serif, system-ui, sans-serif';
      g.fillText(p.glyph, p.x, p.y);
    }
    g.globalAlpha = 1;
    drawVan();
    if (flash > 0) {
      g.fillStyle = `rgb(232 194 106 / ${flash * 0.08})`;
      g.fillRect(0, 0, W, H);
    }
    if (state === 'dead' || state === 'over') {
      g.fillStyle = `rgb(13 13 12 / ${Math.min(0.55, deadT)})`;
      g.fillRect(0, 0, W, H);
    }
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
    requestAnimationFrame(frame);
  }
  reset();
  requestAnimationFrame(frame);
}
