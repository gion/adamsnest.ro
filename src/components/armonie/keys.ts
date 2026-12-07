// The keyboard seen from above: Gion's real clips when CLIPS has them, otherwise
// a plain drawn keyboard that lights the keys of the chord. Lies horizontally at
// the bottom (desktop, landscape) or vertically on the right (phone, portrait),
// low notes at the bottom, like a top-down video turned 90°.
import { u } from '../../scripts/url';
import { VOICING, type Chord } from './chart';
import { CLIPS } from './clips';

const LO = 36; // C2
const HI = 76; // E5
const isBlack = (m: number) => [1, 3, 6, 8, 10].includes(m % 12);

export interface KeysView {
  play(c: Chord | null, ok: boolean, late?: number): void;
  release(): void;
  frame(): void;
}

export function createKeys(host: HTMLElement): KeysView {
  const canvas = host.querySelector<HTMLCanvasElement>('canvas')!;
  const g = canvas.getContext('2d')!;
  const videos: Partial<Record<Chord, HTMLVideoElement>> = {};
  for (const [c, clip] of Object.entries(CLIPS) as [Chord, NonNullable<(typeof CLIPS)[Chord]>][]) {
    const v = document.createElement('video');
    v.src = u(clip.video);
    if (clip.poster) v.poster = u(clip.poster);
    v.muted = true; v.playsInline = true; v.preload = 'auto';
    v.className = 'keys__video';
    v.setAttribute('aria-hidden', 'true');
    host.append(v);
    videos[c] = v;
  }
  const hasVideo = Object.keys(videos).length > 0;
  host.classList.toggle('has-video', hasVideo);

  let lit: number[] = [];
  let bad = false;
  let hitAt = 0;
  let current: HTMLVideoElement | null = null;

  function draw() {
    const r = canvas.getBoundingClientRect();
    const dpr = Math.min(2, devicePixelRatio || 1);
    const W = Math.round(r.width * dpr), H = Math.round(r.height * dpr);
    if (!W || !H) return;
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    const vertical = r.height > r.width;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#0b0b0a';
    g.fillRect(0, 0, W, H);
    // draw in "keyboard space": x along the keys, y from the player's side (front edge at the bottom)
    if (vertical) { g.translate(0, H); g.rotate(-Math.PI / 2); }
    const len = vertical ? H : W;
    const depth = vertical ? W : H;
    const whites: number[] = [];
    for (let m = LO; m <= HI; m++) if (!isBlack(m)) whites.push(m);
    const kw = len / whites.length;
    const top = depth * 0.08, kh = depth * 0.84;
    const glow = Math.max(0, 1 - (performance.now() - hitAt) / 260);
    const litCol = bad ? '#c8452c' : '#ecebe6';
    // felt strip
    g.fillStyle = '#3a1712';
    g.fillRect(0, top - depth * 0.025, len, depth * 0.025);
    whites.forEach((m, i) => {
      const on = lit.includes(m);
      g.fillStyle = on ? (bad ? '#8f3a2a' : '#9e9d97') : '#d9d8d2';
      g.fillRect(i * kw + 1, top, kw - 2, kh);
      if (on) {
        g.fillStyle = litCol;
        g.globalAlpha = 0.35 + 0.65 * glow;
        g.fillRect(i * kw + kw * 0.3, top + kh * 0.78, kw * 0.4, kh * 0.06);
        g.globalAlpha = 1;
      }
      if (m % 12 === 0) {
        g.fillStyle = '#8a8983';
        g.font = `${Math.round(kw * 0.32)}px JetBrains Mono, monospace`;
        g.textAlign = 'center';
        g.fillText(`C${Math.floor(m / 12) - 1}`, i * kw + kw / 2, top + kh * 0.95);
      }
    });
    let wi = 0;
    for (let m = LO; m <= HI; m++) {
      if (!isBlack(m)) { wi++; continue; }
      const x = wi * kw - kw * 0.3;
      const on = lit.includes(m);
      g.fillStyle = on ? (bad ? '#c8452c' : '#8a8983') : '#151513';
      g.fillRect(x, top, kw * 0.6, kh * 0.6);
      if (on) {
        g.fillStyle = litCol;
        g.globalAlpha = 0.35 + 0.65 * glow;
        g.fillRect(x + kw * 0.15, top + kh * 0.48, kw * 0.3, kh * 0.05);
        g.globalAlpha = 1;
      }
    }
  }

  return {
    play(c, ok, late = 0) {
      bad = !ok;
      hitAt = performance.now();
      host.classList.toggle('is-bad', bad);
      lit = c ? VOICING[c] : [];
      if (!hasVideo) return;
      const v = c ? videos[c] : undefined;
      if (current && current !== v) { current.pause(); current.classList.remove('on'); }
      current = v ?? null;
      if (v && c) {
        v.currentTime = Math.max(0, CLIPS[c]!.onset - 0.05 + late);
        void v.play().catch(() => {});
        v.classList.add('on');
      }
    },
    release() {
      lit = [];
      host.classList.remove('is-bad');
    },
    frame() { if (!hasVideo || !current) draw(); },
  };
}
