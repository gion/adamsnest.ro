// Abstract black-and-white scenes for "Păduri", one per stanza, drawn on one
// canvas from the song position. No illustration: foam, contour lines, frost,
// strings, night. Everything is a function of time t (seconds into the song),
// so scrolling back rewinds the picture with the tape.
import { SECTIONS, sectionOf, type SceneId } from './lyrics';

const PAPER = '236,235,230';
const RED = '200,69,44';

// ---------- small helpers ----------
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const smooth = (a: number, b: number, x: number) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };

// value noise
const PERM = (() => { const r = rng(7); const p = Array.from({ length: 256 }, (_, i) => i); for (let i = 255; i > 0; i--) { const j = (r() * (i + 1)) | 0; [p[i], p[j]] = [p[j], p[i]]; } return p.concat(p); })();
const GRAD = (() => { const r = rng(11); return Array.from({ length: 256 }, () => r() * 2 - 1); })();
function noise3(x: number, y: number, z: number) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const xf = x - xi, yf = y - yi, zf = z - zi;
  const fx = xf * xf * (3 - 2 * xf), fy = yf * yf * (3 - 2 * yf), fz = zf * zf * (3 - 2 * zf);
  const h = (a: number, b: number, c: number) => GRAD[PERM[PERM[PERM[(a & 255)] + (b & 255)] + (c & 255)] & 255];
  const l = (a: number, b: number, k: number) => a + (b - a) * k;
  return l(
    l(l(h(xi, yi, zi), h(xi + 1, yi, zi), fx), l(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), fx), fy),
    l(l(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), fx), l(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), fx), fy),
    fz,
  );
}

/** Progress 0..1 through a sung line of a section, for timing effects. */
function lineAt(sc: SceneId, li: number, t: number) {
  const l = sectionOf(sc).lines[li];
  return l ? clamp((t - l.start) / (l.end - l.start)) : 0;
}
const lineStart = (sc: SceneId, li: number) => sectionOf(sc).lines[li]?.start ?? 0;
const lineEnd = (sc: SceneId, li: number) => sectionOf(sc).lines[li]?.end ?? 0;

// ---------- the mini-game marks (snowballs, stones) ----------
export interface Mark { x: number; y: number; t: number; kind: 'snow' | 'stone'; rays?: number[][] }

export function makeStone(x: number, y: number, t: number, scale: number): Mark {
  const r = rng((x * 997 + y * 31) | 0);
  const rays: number[][] = [];
  const n = 6 + ((r() * 5) | 0);
  for (let i = 0; i < n; i++) {
    let a = (i / n) * Math.PI * 2 + r() * 0.6, px = x, py = y;
    const pts = [px, py];
    const len = (40 + r() * 120) * scale;
    for (let s = 0; s < 5; s++) {
      a += (r() - 0.5) * 0.7;
      px += Math.cos(a) * len / 5; py += Math.sin(a) * len / 5;
      pts.push(px, py);
    }
    rays.push(pts);
  }
  return { x, y, t, kind: 'stone', rays };
}

// ---------- scenes ----------
interface Ctx { g: CanvasRenderingContext2D; w: number; h: number; s: number; t: number; a: number; speed: number }

// I · foam forest: columns of bubbles, like trunks; autumn specks fall later.
const BUBBLES = (() => {
  const r = rng(3); const cols = [0.08, 0.22, 0.37, 0.5, 0.63, 0.79, 0.93];
  return Array.from({ length: 340 }, () => {
    const c = cols[(r() * cols.length) | 0];
    const g = (r() + r() + r() - 1.5) * 0.05;
    return { x: c + g, y: r() * 1.3, r: 2 + Math.pow(r(), 3) * 26, v: 0.008 + r() * 0.02, ph: r() * 6.28 };
  });
})();
const SPECKS = (() => { const r = rng(5); return Array.from({ length: 90 }, () => ({ x: r(), y: r(), v: 0.03 + r() * 0.05, w: 2 + r() * 5, rot: r() * 6.28, sp: (r() - 0.5) * 3 })); })();

function foam({ g, w, h, s, t, a }: Ctx) {
  // fog trunks
  for (const c of [0.08, 0.22, 0.37, 0.5, 0.63, 0.79, 0.93]) {
    const gr = g.createLinearGradient((c - 0.07) * w, 0, (c + 0.07) * w, 0);
    gr.addColorStop(0, `rgba(${PAPER},0)`); gr.addColorStop(0.5, `rgba(${PAPER},${0.05 * a})`); gr.addColorStop(1, `rgba(${PAPER},0)`);
    g.fillStyle = gr; g.fillRect((c - 0.07) * w, 0, 0.14 * w, h);
  }
  // the head sleeping in the foam: one slow, big bubble, rising with line 2
  const sleep = lineAt('spuma', 1, t);
  g.lineWidth = 1 * s;
  for (const b of BUBBLES) {
    const y = ((b.y - t * b.v) % 1.3 + 1.3) % 1.3 - 0.15;
    const x = b.x + Math.sin(t * 0.4 + b.ph) * 0.006;
    const r = b.r * s * (1 + 0.15 * Math.sin(t + b.ph));
    g.strokeStyle = `rgba(${PAPER},${(0.18 + b.r / 60) * a})`;
    g.beginPath(); g.arc(x * w, y * h, r, 0, Math.PI * 2); g.stroke();
    if (b.r > 12) { g.beginPath(); g.arc(x * w - r * 0.3, y * h - r * 0.3, r * 0.35, Math.PI * 1.1, Math.PI * 1.6); g.stroke(); }
  }
  if (t > lineStart('spuma', 1) - 1) {
    const k = smooth(0, 1, sleep) * a;
    const R = Math.min(w, h) * 0.22;
    g.strokeStyle = `rgba(${PAPER},${0.35 * k})`; g.lineWidth = 1.2 * s;
    g.beginPath(); g.arc(w * 0.5, h * (0.42 + 0.02 * Math.sin(t * 0.7)), R * (0.9 + 0.1 * k), 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(w * 0.5 - R * 0.35, h * 0.42 - R * 0.35, R * 0.3, Math.PI * 1.1, Math.PI * 1.6); g.stroke();
  }
  // autumn: specks fall from line 3 on
  const fall = smooth(lineStart('spuma', 2) - 1, lineStart('spuma', 2) + 3, t) * a;
  if (fall > 0) {
    g.fillStyle = `rgba(${PAPER},${0.5 * fall})`;
    for (const p of SPECKS) {
      const y = ((p.y + t * p.v) % 1.1) - 0.05, x = p.x + Math.sin(t * 0.8 + p.rot) * 0.03;
      g.save(); g.translate(x * w, y * h); g.rotate(p.rot + t * p.sp); g.fillRect(-p.w * s, -p.w * 0.35 * s, p.w * 2 * s, p.w * 0.7 * s); g.restore();
    }
  }
}

// II · territories: contour lines of two fields; the red border fades into peace,
// then rings ("colaci") drift across.
const RINGS = (() => { const r = rng(9); return Array.from({ length: 14 }, (_, i) => ({ x: r(), d: i * 0.33 + r() * 0.3, r: 10 + r() * 22, v: 0.05 + r() * 0.05 })); })();

function contours({ g, w, h, s, t, a }: Ctx, field: (x: number, y: number) => number, levels: number[], style: (lv: number) => string) {
  const cell = 14 * s, nx = Math.ceil(w / cell) + 1, ny = Math.ceil(h / cell) + 1;
  const v = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[j * nx + i] = field(i * cell / w, j * cell / h);
  for (const lv of levels) {
    g.strokeStyle = style(lv); g.beginPath();
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const a0 = v[j * nx + i] - lv, b0 = v[j * nx + i + 1] - lv, c0 = v[(j + 1) * nx + i + 1] - lv, d0 = v[(j + 1) * nx + i] - lv;
      const idx = (a0 > 0 ? 8 : 0) | (b0 > 0 ? 4 : 0) | (c0 > 0 ? 2 : 0) | (d0 > 0 ? 1 : 0);
      if (idx === 0 || idx === 15) continue;
      const x = i * cell, y = j * cell;
      const top = [x + cell * a0 / (a0 - b0), y], right = [x + cell, y + cell * b0 / (b0 - c0)];
      const bot = [x + cell * d0 / (d0 - c0), y + cell], left = [x, y + cell * a0 / (a0 - d0)];
      const seg = (p: number[], q: number[]) => { g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); };
      switch (idx) {
        case 1: case 14: seg(left, bot); break;
        case 2: case 13: seg(bot, right); break;
        case 3: case 12: seg(left, right); break;
        case 4: case 11: seg(top, right); break;
        case 6: case 9: seg(top, bot); break;
        case 7: case 8: seg(left, top); break;
        case 5: seg(left, top); seg(bot, right); break;
        case 10: seg(left, bot); seg(top, right); break;
      }
    }
    g.stroke();
  }
  void a; void t;
}

function territories(c: Ctx) {
  const { g, w, h, s, t, a } = c;
  const z = t * 0.05;
  g.lineWidth = 1 * s;
  contours(c, (x, y) => noise3(x * 2.2, y * 3.2 * h / w * 0.6, z) + 0.4 * noise3(x * 5, y * 5, z + 9),
    [-0.45, -0.3, -0.15, 0, 0.15, 0.3, 0.45], (lv) => `rgba(${PAPER},${(0.12 + Math.abs(lv) * 0.35) * a})`);
  // the border between territories, red, fading into peace with line 2
  const peace = smooth(lineStart('teritorii', 1), lineStart('teritorii', 1) + 4, t);
  const border = (1 - peace) * a;
  if (border > 0.01) {
    g.lineWidth = 2 * s;
    contours(c, (x, y) => x - 0.5 + 0.25 * noise3(y * 3, 3, z * 2), [0], () => `rgba(${RED},${0.9 * border})`);
  }
  // rings thrown as alms, from line 3
  const rings = smooth(lineStart('teritorii', 2) - 0.5, lineStart('teritorii', 2) + 1, t) * a;
  if (rings > 0) {
    const t0 = lineStart('teritorii', 2) - 0.5;
    g.lineWidth = 3 * s;
    for (const r of RINGS) {
      const k = (t - t0) * r.v - r.d * 0.25;
      if (k < 0) continue;
      const y = -0.1 + k, x = r.x + Math.sin(k * 6 + r.d) * 0.04;
      if (y > 1.15) continue;
      g.strokeStyle = `rgba(${PAPER},${0.7 * rings})`;
      g.beginPath(); g.ellipse(x * w, y * h, r.r * s, r.r * s * (0.4 + 0.3 * Math.sin(k * 4 + r.d)), k * 2, 0, Math.PI * 2); g.stroke();
    }
  }
}

// III · winter, then summer laid over it: frost grows from the edges, a white
// summer glare melts it. Snowballs and stones (the mini-game) land on the glass.
const FROST = (() => {
  const r = rng(21); const segs: number[][] = [];
  const grow = (x: number, y: number, ang: number, len: number, d: number, order: number) => {
    if (d > 6 || len < 0.006) return;
    const x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len;
    segs.push([x, y, x2, y2, order, d]);
    const n = 2 + ((r() * 2) | 0);
    for (let i = 0; i < n; i++) {
      const fx = x + (x2 - x) * (0.4 + r() * 0.6), fy = y + (y2 - y) * (0.4 + r() * 0.6);
      grow(fx, fy, ang + (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.6), len * (0.45 + r() * 0.2), d + 1, order + 1 + r());
    }
    grow(x2, y2, ang + (r() - 0.5) * 0.3, len * 0.7, d + 1, order + 1);
  };
  const seeds: [number, number, number][] = [[0, 0.1, 0.4], [0, 0.7, -0.3], [1, 0.3, Math.PI + 0.3], [1, 0.85, Math.PI - 0.4], [0.3, 0, 1.4], [0.7, 1, -1.6], [0.5, 0, 1.7], [0.15, 1, -1.2]];
  for (const [x, y, ang] of seeds) grow(x, y, ang, 0.16, 0, 0);
  const max = Math.max(...segs.map((q) => q[4]));
  return segs.map((q) => { q[4] /= max; return q; });
})();

function frost(c: Ctx, freeze: number, melt: number) {
  const { g, w, h, s, a } = c;
  g.lineCap = 'round';
  for (const [x1, y1, x2, y2, ord, d] of FROST) {
    if (ord > freeze) continue;
    const k = clamp((freeze - ord) * 8);
    g.strokeStyle = `rgba(${PAPER},${(0.55 - d * 0.06) * a * melt})`;
    g.lineWidth = Math.max(0.6, (2.2 - d * 0.3)) * s;
    g.beginPath(); g.moveTo(x1 * w, y1 * h); g.lineTo((x1 + (x2 - x1) * k) * w, (y1 + (y2 - y1) * k) * h); g.stroke();
  }
}

function winter(c: Ctx) {
  const { g, w, h, t, a } = c;
  const freeze = smooth(lineStart('iarna', 0) - 2, lineEnd('iarna', 0) + 1, t);
  const summer = smooth(lineStart('iarna', 1), lineStart('iarna', 1) + 3, t);
  const melt = 1 - summer * 0.85;
  const m = Math.max(w, h);
  frost(c, freeze, melt);
  // summer glare
  if (summer > 0) {
    const gr = g.createRadialGradient(w * 0.5, h * 0.35, 0, w * 0.5, h * 0.35, m * 0.7);
    const pulse = 0.85 + 0.15 * Math.sin(t * 1.3);
    gr.addColorStop(0, `rgba(${PAPER},${0.55 * summer * a * pulse})`);
    gr.addColorStop(0.5, `rgba(${PAPER},${0.12 * summer * a})`);
    gr.addColorStop(1, `rgba(${PAPER},0)`);
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }
}

// Interlude · the fight: the glass is frozen again; taps throw snowballs until
// the snow is gone, then stones crack the glass.
function bataie(c: Ctx, marks: Mark[]) {
  const { g, s, t, a } = c;
  const st = sectionOf('bataie').start;
  frost(c, smooth(st - 1, st + 6, t), 0.6);
  // marks
  for (const mk of marks) {
    const age = t - mk.t;
    if (age < 0) continue;
    if (mk.kind === 'snow') {
      const life = clamp(1 - age / 6) * a;
      if (life <= 0) continue;
      const r = (14 + 22 * smooth(0, 0.15, age)) * s;
      const gr = g.createRadialGradient(mk.x, mk.y, 0, mk.x, mk.y, r);
      gr.addColorStop(0, `rgba(${PAPER},${0.95 * life})`); gr.addColorStop(0.7, `rgba(${PAPER},${0.6 * life})`); gr.addColorStop(1, `rgba(${PAPER},0)`);
      g.fillStyle = gr; g.beginPath(); g.arc(mk.x, mk.y, r, 0, Math.PI * 2); g.fill();
      g.fillStyle = `rgba(${PAPER},${0.7 * life})`;
      for (let i = 0; i < 7; i++) { const an = i * 0.9 + mk.x, d = r * (1.1 + (i % 3) * 0.3) * smooth(0, 0.2, age); g.fillRect(mk.x + Math.cos(an) * d, mk.y + Math.sin(an) * d, 3 * s, 3 * s); }
    } else if (mk.rays) {
      const grow = smooth(0, 0.12, age);
      g.strokeStyle = `rgba(${PAPER},${0.85 * a})`; g.lineWidth = 1.1 * s;
      for (const ray of mk.rays) {
        const n = Math.max(2, Math.round((ray.length / 2) * grow));
        g.beginPath(); g.moveTo(ray[0], ray[1]);
        for (let i = 1; i < n; i++) g.lineTo(ray[i * 2], ray[i * 2 + 1]);
        g.stroke();
      }
      g.fillStyle = `rgba(${RED},${0.9 * a})`; g.beginPath(); g.arc(mk.x, mk.y, 3 * s, 0, Math.PI * 2); g.fill();
    }
  }
}

// IV · the broken harp: strings across the screen, they snap line by line;
// then rain, for the crying.
const STRINGS = 13;
const RAIN = (() => { const r = rng(31); return Array.from({ length: 140 }, () => ({ x: r(), y: r(), v: 0.5 + r() * 0.6, l: 0.03 + r() * 0.06 })); })();

function harp({ g, w, h, s, t, a, speed }: Ctx) {
  const st = sectionOf('harpa');
  // which strings are broken, and when: two per line, in a fixed order
  const order = [6, 2, 10, 4, 8, 0, 12, 5];
  g.lineWidth = 1.2 * s;
  for (let i = 0; i < STRINGS; i++) {
    const x = w * (0.08 + 0.84 * (i / (STRINGS - 1)));
    const which = order.indexOf(i);
    const breakAt = which >= 0 ? st.lines[which >> 1].start + (which & 1) * 1.6 + 0.4 : Infinity;
    const amp = (2 + 6 * Math.min(2, Math.abs(speed))) * s;
    if (t < breakAt) {
      g.strokeStyle = `rgba(${PAPER},${0.45 * a})`;
      g.beginPath();
      for (let y = 0; y <= h; y += 12 * s) {
        const env = Math.sin(Math.PI * y / h);
        g.lineTo(x + Math.sin(y * 0.02 + t * (9 + i)) * amp * env * (0.3 + 0.7 * Math.abs(Math.sin(t * 2 + i))), y);
      }
      g.stroke();
    } else {
      // snapped: two ends curling back toward the frame
      const k = smooth(0, 0.6, t - breakAt);
      g.strokeStyle = `rgba(${PAPER},${0.35 * a})`;
      for (const [y0, dir] of [[0, 1], [h, -1]] as const) {
        g.beginPath(); g.moveTo(x, y0);
        const L = h * (0.5 - 0.3 * k);
        for (let j = 1; j <= 16; j++) {
          const f = j / 16;
          g.lineTo(x + Math.sin(f * 3 + i) * 30 * s * k * f, y0 + dir * L * f);
        }
        g.stroke();
      }
      g.fillStyle = `rgba(${RED},${0.8 * a * (1 - k)})`; g.beginPath(); g.arc(x, h * 0.5, 3 * s, 0, 6.3); g.fill();
    }
  }
  const rain = smooth(st.lines[2].start - 1, st.lines[2].start + 2, t) * a;
  if (rain > 0) {
    g.strokeStyle = `rgba(${PAPER},${0.35 * rain})`; g.lineWidth = 1 * s;
    g.beginPath();
    for (const d of RAIN) {
      const y = ((d.y + t * d.v) % 1.2) - 0.1;
      g.moveTo(d.x * w, y * h); g.lineTo(d.x * w - 2 * s, (y + d.l) * h);
    }
    g.stroke();
  }
}

// V · endless night: almost nothing; a few points of light, a horizon.
// The reprise at the end ('final') is the same night, slowly brighter.
const STARS = (() => { const r = rng(41); return Array.from({ length: 160 }, () => ({ x: r(), y: r() * 0.72, r: r(), p: r() * 6.28 })); })();

function night({ g, w, h, s, t, a }: Ctx, more = 0) {
  for (const st of STARS) {
    if (st.r < 0.3 - more * 0.3) continue;
    const tw = 0.5 + 0.5 * Math.sin(t * (0.5 + st.r) + st.p);
    g.fillStyle = `rgba(${PAPER},${(0.15 + (0.6 + more * 0.3) * st.r * tw) * a})`;
    const z = (0.6 + st.r * 1.6) * s;
    g.fillRect(st.x * w, (st.y + t * 0.002 * st.r) % 0.75 * h, z, z);
  }
  g.strokeStyle = `rgba(${PAPER},${(0.22 + more * 0.2) * a})`; g.lineWidth = 1 * s;
  g.beginPath(); g.moveTo(0, h * 0.78); g.lineTo(w, h * 0.78); g.stroke();
}
const finalNight = (c: Ctx) => { const st = sectionOf('final').start; night(c, smooth(st, st + 20, c.t)); };

// Intro: the band, at night, in the street; it dissolves into the first scene.
let photo: HTMLImageElement | null = null;
function intro({ g, w, h, t, a }: Ctx) {
  if (!photo?.complete || !photo.naturalWidth) return;
  const z = 1.05 + t * 0.006;
  const sc = Math.max(w / photo.naturalWidth, h / photo.naturalHeight) * z;
  const iw = photo.naturalWidth * sc, ih = photo.naturalHeight * sc;
  g.globalAlpha = 0.55 * a;
  g.drawImage(photo, (w - iw) / 2, (h - ih) * 0.6, iw, ih);
  g.globalAlpha = 1;
}

// ---------- compose ----------
const DRAW: Record<SceneId, (c: Ctx, marks: Mark[]) => void> = {
  intro, spuma: foam, teritorii: territories, iarna: winter, harpa: harp, noapte: (c) => night(c), bataie, final: finalNight,
};

export interface SceneState { t: number; speed: number; marks: Mark[] }

export function createScenes(canvas: HTMLCanvasElement, photoSrc?: string) {
  const g = canvas.getContext('2d')!;
  let w = 0, h = 0, s = 1;
  const FADE = 2;
  if (photoSrc) { photo = new Image(); photo.src = photoSrc; }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = Math.round(canvas.clientWidth * dpr); h = Math.round(canvas.clientHeight * dpr); s = dpr;
    canvas.width = w; canvas.height = h;
  }
  resize();

  return {
    resize,
    /** Index of the section playing at song time t. */
    sectionAt(t: number) { let i = 0; for (let k = 0; k < SECTIONS.length; k++) if (t >= SECTIONS[k].start) i = k; return i; },
    draw({ t, speed, marks }: SceneState) {
      g.fillStyle = '#0b0b0a'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < SECTIONS.length; i++) {
        const from = SECTIONS[i].start - FADE / 2, to = (SECTIONS[i + 1]?.start ?? Infinity) + FADE / 2;
        if (t < from || t > to) continue;
        const a = Math.min(i === 0 ? 1 : smooth(from, from + FADE, t), 1 - smooth(to - FADE, to, t));
        if (a <= 0.001) continue;
        DRAW[SECTIONS[i].scene]({ g, w, h, s, t, a, speed }, marks);
      }
      // vignette
      const vg = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75);
      vg.addColorStop(0, 'rgba(11,11,10,0)'); vg.addColorStop(1, 'rgba(11,11,10,0.85)');
      g.fillStyle = vg; g.fillRect(0, 0, w, h);
    },
    get scale() { return s; },
  };
}
