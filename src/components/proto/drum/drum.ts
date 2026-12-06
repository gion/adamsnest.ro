// "Plecări — drumul": scroll drives a night drive and a virtual tape machine.
// Scroll = the car moves and the tape runs; stop scrolling = tape-stop
// (tempo, volume and a lowpass sweep fall together, then the transport pauses).
import { gsap, reducedMotion } from '../../../scripts/scroll';
import { withBand, MEMBER_IDS, type Band, type MemberId } from '../../../scripts/band';
import { STOPS } from './stops';

const $ = <T extends Element>(s: string) => document.querySelector<T>(s)!;
const $$ = <T extends Element>(s: string) => [...document.querySelectorAll<T>(s)];

const track = $<HTMLElement>('[data-track]');
const intro = $<HTMLElement>('[data-intro]');
const moon = $<HTMLElement>('[data-moon]');
const car = $<HTMLElement>('[data-car]');
const wheels = $$<SVGGElement>('[data-wheel]');
const glow = $<HTMLElement>('[data-glow]');
const layers = $$<HTMLElement>('[data-layer]').map((el) => ({
  el, factor: Number(el.dataset.factor), tile: Number(el.dataset.tile),
}));
const signs = $$<HTMLElement>('[data-sign]');
const cards = $$<HTMLElement>('[data-card]');
const tape = $<HTMLElement>('[data-tape]');
const reels = $$<SVGGElement>('[data-reel]');
const countEl = $<HTMLElement>('[data-count]');
const stateEl = $<HTMLElement>('[data-state-label]');
const bpmEl = $<HTMLElement>('[data-bpm]');
const meters = $$<HTMLElement>('[data-meter]');

const N = STOPS.length;
let step = 0;
let vw = 0;
function layout() {
  vw = window.innerWidth;
  step = Math.max(520, window.innerHeight * 0.95);
  // Stop i is centred at scroll (i + 1) * step; leave half a step after the last one.
  track.style.height = `${(N + 0.6) * step + window.innerHeight}px`;
}
layout();
window.addEventListener('resize', layout);

// ---- tape machine state ------------------------------------------------------
type TapeState = 'playing' | 'slowing' | 'stopped';
let state: TapeState = 'stopped';
let rate = 0; // 0 = stopped, 1 = nominal tempo, clamp 0.8..1.2 while moving
let vel = 0; // px/s, smoothed
let lastY = window.scrollY;
let lastMove = -Infinity;
let kick = 0;
let active = -1;
let reelAngle = 0;
const IDLE_MS = 220;
const STOP_SECONDS = 1.1;

let band: Band | null = null;
let lowpass: InstanceType<Band['Tone']['Filter']> | null = null;
let tapeGain: InstanceType<Band['Tone']['Gain']> | null = null;
let sentRate = -1;

function mix() {
  if (!band) return;
  const m = active >= 0 ? STOPS[active].member : undefined;
  MEMBER_IDS.forEach((id: MemberId) => band!.setLevel(id, m ? (id === m ? 1 : 0.3) : 0.85, 0.5));
}

withBand((b) => {
  band = b;
  const { Tone } = b;
  lowpass = new Tone.Filter({ frequency: 300, type: 'lowpass', rolloff: -24 });
  tapeGain = new Tone.Gain(0);
  Tone.getDestination().chain(lowpass, tapeGain);
  b.onHit((id, v) => { if (id === 'andrei' && v >= 1) kick = 1; });
  mix();
  // Little demo right after the tap: the tape rolls for a moment, then stops.
  lastMove = performance.now() + 700;
});

function audio() {
  if (!band || !lowpass || !tapeGain) return;
  if (rate > 0.03) band.start();
  else if (state === 'stopped') { band.stop(); sentRate = -1; return; }
  if (Math.abs(rate - sentRate) < 0.004) return;
  sentRate = rate;
  const r = Math.max(rate, 0.2);
  band.Tone.getTransport().bpm.rampTo(band.bpm * r, 0.06);
  const t = Math.min(rate / 0.8, 1);
  tapeGain.gain.rampTo(Math.pow(t, 1.4), 0.06);
  lowpass.frequency.rampTo(250 + 19000 * Math.pow(t, 3), 0.06);
}

// ---- frame loop -------------------------------------------------------------
function setActive(i: number) {
  if (i === active) return;
  if (active >= 0) { cards[active].classList.remove('is-active'); signs[active].classList.remove('is-active'); }
  active = i;
  if (i >= 0) { cards[i].classList.add('is-active'); signs[i].classList.add('is-active'); }
  mix();
}

const LABEL: Record<TapeState, string> = { playing: '▶ în mers', slowing: '◢ frânează', stopped: '■ oprit' };

gsap.ticker.add((_t, deltaMs) => {
  const now = performance.now();
  const dt = Math.min(deltaMs, 100) / 1000;
  const y = window.scrollY;
  const dy = y - lastY;
  lastY = y;
  if (Math.abs(dy) > 0.3) lastMove = Math.max(lastMove, now);
  vel += ((Math.abs(dy) / Math.max(dt, 0.001)) - vel) * 0.2;

  // Tape transport
  const moving = now - lastMove < IDLE_MS;
  if (moving) {
    const target = 0.8 + Math.min(vel / 2000, 1) * 0.4;
    rate += (target - rate) * Math.min(1, dt * 8);
  } else {
    rate = Math.max(0, rate - dt / STOP_SECONDS); // linear, like a reel losing power
  }
  const next: TapeState = moving ? 'playing' : rate > 0.02 ? 'slowing' : 'stopped';
  if (next !== state) {
    state = next;
    tape.dataset.state = state;
    stateEl.textContent = LABEL[state];
  }
  audio();

  // Scene
  const d = y;
  if (!reducedMotion) {
    for (const l of layers) l.el.style.transform = `translate3d(${-((d * l.factor) % l.tile)}px,0,0)`;
    moon.style.transform = `translate3d(${-d * 0.01}px,0,0)`;
    const deg = (d / 11) * (180 / Math.PI);
    for (const w of wheels) w.style.transform = `rotate(${deg}deg)`;
  } else {
    // No parallax: only the road markings move.
    for (const l of layers) if (l.factor === 1) l.el.style.transform = `translate3d(${-(d % l.tile)}px,0,0)`;
  }
  kick *= Math.exp(-dt * 12);
  glow.style.opacity = (1 - 0.75 * kick).toFixed(3);
  car.style.transform = `translate3d(0,${(kick * 1.5).toFixed(2)}px,0)`;

  intro.style.opacity = Math.max(0, 1 - d / (step * 0.45)).toFixed(3);
  intro.style.visibility = d > step * 0.5 ? 'hidden' : 'visible';

  // Stops: signs glide along the far kerb; the nearest one opens its card.
  let nearest = -1;
  for (let i = 0; i < N; i++) {
    const delta = (i + 1) * step - d;
    const x = vw * 0.55 + delta * (vw / step) * 0.9 - 64;
    signs[i].style.transform = `translate3d(${x.toFixed(1)}px,0,0)`;
    if (Math.abs(delta) < step * 0.5 || (i === N - 1 && delta < 0)) nearest = i;
  }
  setActive(nearest);

  // Cassette
  reelAngle += rate * 220 * dt;
  for (const r of reels) r.style.transform = `rotate(${reelAngle}deg)`;
  countEl.textContent = String(Math.floor(d / 10) % 1000).padStart(3, '0');
  bpmEl.textContent = rate > 0.02 ? `${Math.round((band?.bpm ?? 96) * rate)} bpm` : '— bpm';

  if (band && active >= 0) {
    const m = STOPS[active].member;
    if (m) for (const el of meters) if (el.dataset.meter === m) {
      const v = Number(band.meters[m].getValue());
      el.style.transform = `scaleX(${Math.max(0.04, Math.min(1, v * 3)).toFixed(3)})`;
    }
  }
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) { rate = 0; lastMove = -Infinity; band?.stop(); }
});
