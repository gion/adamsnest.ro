// "Camera de repetiții": a pinned scroll timeline moves a camera across the
// rehearsal-room SVG; each station reached fades its channel into the mix.
import { gsap, ScrollTrigger, reducedMotion } from '../../../scripts/scroll';
import { withBand, MEMBER_IDS, MEMBER_INFO, type MemberId, type Band } from '../../../scripts/band';

const SIZE = 1200;
const FOCUS: Record<MemberId, [number, number]> = {
  andrei: [600, 455],
  'razvan-m': [250, 600],
  'razvan-r': [985, 580],
  vlad: [420, 940],
  gion: [870, 950],
};
const LINES: Record<MemberId, string> = {
  andrei: 'Totul pornește din spate: ritmul.',
  'razvan-m': 'Basul ține camera laolaltă.',
  'razvan-r': 'Riff-ul de bază și vocea.',
  vlad: 'Pedale, ecou, a doua chitară.',
  gion: 'Clapele umplu tot ce a rămas gol.',
};

const root = document.querySelector<HTMLElement>('[data-cam]')!;
const stage = root.querySelector<HTMLElement>('[data-cam-stage]')!;
const scene = root.querySelector<HTMLElement>('[data-cam-scene]')!;
const intro = root.querySelectorAll<HTMLElement>('[data-cam-intro],[data-cam-cue]');
const cta = root.querySelector<HTMLElement>('[data-cam-cta]')!;
const card = root.querySelector<HTMLElement>('[data-cam-card]')!;
const soloPill = document.querySelector<HTMLElement>('[data-cam-solo]')!;

const stations = {} as Record<MemberId, SVGGElement>;
const spots = {} as Record<MemberId, SVGElement>;
for (const id of MEMBER_IDS) {
  stations[id] = scene.querySelector<SVGGElement>(`.station[data-member="${id}"]`)!;
  spots[id] = scene.querySelector<SVGElement>(`[data-spot="${id}"]`)!;
  const g = stations[id];
  const m = MEMBER_INFO[id];
  g.setAttribute('role', 'button');
  g.setAttribute('tabindex', '0');
  g.setAttribute('aria-pressed', 'false');
  g.setAttribute('aria-label', `${m.name}, ${m.role}. Atinge pentru solo.`);
}

// ---------- state: which channels are in the mix, who is soloed ----------
let band: Band | null = null;
let reached = reducedMotion ? MEMBER_IDS.length : 0;
let soloId: MemberId | null = null;
const isOn = (id: MemberId, i: number) => i < reached || id === soloId;

function applyMix() {
  MEMBER_IDS.forEach((id, i) => {
    const on = isOn(id, i);
    stations[id].classList.toggle('is-on', on);
    spots[id].classList.toggle('is-on', on);
    stations[id].classList.toggle('is-solo', id === soloId);
    stations[id].setAttribute('aria-pressed', String(id === soloId));
    band?.setLevel(id, on ? 1 : 0, 0.6);
  });
  root.classList.toggle('has-solo', soloId !== null);
  band?.solo(soloId);
  if (soloId) {
    soloPill.querySelector('b')!.textContent = MEMBER_INFO[soloId].short;
    soloPill.style.setProperty('--c', MEMBER_INFO[soloId].color);
  }
  soloPill.classList.toggle('is-on', soloId !== null);
  document.querySelectorAll<HTMLElement>('[data-solo-btn]').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.soloBtn === soloId));
  });
}

function setReached(n: number) {
  if (n === reached) return;
  reached = n;
  applyMix();
}

function toggleSolo(id: MemberId) {
  soloId = soloId === id ? null : id;
  applyMix();
}

for (const id of MEMBER_IDS) {
  const g = stations[id];
  g.addEventListener('click', () => toggleSolo(id));
  g.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleSolo(id); }
  });
}
document.querySelectorAll<HTMLElement>('[data-solo-btn]').forEach((b) =>
  b.addEventListener('click', () => toggleSolo(b.dataset.soloBtn as MemberId)),
);
soloPill.addEventListener('click', () => { soloId = null; applyMix(); });

// ---------- instrument reactions ----------
const pulse: Record<MemberId, number> = { andrei: 0, 'razvan-m': 0, 'razvan-r': 0, vlad: 0, gion: 0 };
const q = <T extends Element>(id: MemberId, sel: string) => Array.from(stations[id].querySelectorAll<T>(sel));
const heads = {
  kick: q<SVGGElement>('andrei', '[data-drum="kick"]'),
  snare: q<SVGGElement>('andrei', '[data-drum="snare"]'),
  toms: q<SVGGElement>('andrei', '[data-drum="tom"],[data-drum="floor"]'),
  cym: q<SVGGElement>('andrei', '.cym'),
};
const strings = { 'razvan-m': q('razvan-m', '.strings'), 'razvan-r': q('razvan-r', '.strings'), vlad: q('vlad', '.strings') };
const leds = { 'razvan-m': q('razvan-m', '.led'), 'razvan-r': q('razvan-r', '.led'), vlad: q('vlad', '.pled') };
const keyGlows = q<SVGRectElement>('gion', '.kglow');
const screen = q('gion', '.screen');
const cones = { 'razvan-m': q('razvan-m', '.cone'), 'razvan-r': q('razvan-r', '.cone') };
gsap.set([...heads.kick, ...heads.snare, ...heads.toms, ...heads.cym, ...cones['razvan-m'], ...cones['razvan-r']], {
  transformOrigin: '50% 50%',
});
let tomTurn = 0;

function bounce(els: Element[], amt: number) {
  gsap.fromTo(els, { scale: 1 + amt }, { scale: 1, duration: 0.28, ease: 'power3.out', overwrite: true });
}
function flash(els: Element[], from = 1, dur = 0.35) {
  gsap.fromTo(els, { opacity: from }, { opacity: 0.25, duration: dur, ease: 'power2.out', overwrite: true });
}

function hitFx(id: MemberId, v: number) {
  pulse[id] = Math.max(pulse[id], v);
  if (id === 'gion') {
    const picks = [...keyGlows].sort(() => Math.random() - 0.5).slice(0, 3);
    gsap.fromTo(picks, { opacity: 0.9 * v + 0.1 }, { opacity: 0, duration: 0.9, ease: 'power2.out', overwrite: true });
    flash(screen, 1, 0.8);
    return;
  }
  if (id !== 'andrei') {
    flash(leds[id]);
    if (!reducedMotion) {
      gsap.fromTo(strings[id], { y: (id === 'razvan-m' ? 3 : 2) * v }, { y: 0, duration: 0.5, ease: 'elastic.out(1, 0.15)', overwrite: true });
    }
    return;
  }
  if (reducedMotion) return;
  if (v >= 1) bounce(heads.kick, 0.07);
  else {
    bounce(heads.snare, 0.14 * v + 0.04);
    if (Math.random() < 0.35) bounce([heads.toms[tomTurn++ % heads.toms.length]], 0.1);
  }
  gsap.fromTo(heads.cym[2], { rotation: -4 * v }, { rotation: 0, duration: 0.4, ease: 'elastic.out(1, 0.3)', overwrite: true });
  if (v >= 1 && Math.random() < 0.4) {
    gsap.fromTo(heads.cym[Math.random() < 0.5 ? 0 : 1], { rotation: 6 }, { rotation: 0, duration: 0.8, ease: 'elastic.out(1, 0.25)', overwrite: true });
  }
}

// Speaker cones follow the real meters when sound is on, a decaying pulse otherwise.
const meterValue = (id: MemberId) => {
  if (!band) return 0;
  const raw = band.meters[id].getValue();
  return Math.min(1, (Array.isArray(raw) ? raw[0] : raw) * 2.2);
};
// Without sound: a soft, quieter fake groove for whoever is in the mix.
const STRUM = [1, 0, 0, 1, 0, 1, 1, 0];
let lastStep = -1;
gsap.ticker.add((time) => {
  if (!band || band.Tone.getTransport().state !== 'started') {
    const step = Math.floor((time * 96) / 30); // 8th notes at 96 bpm
    if (step !== lastStep) {
      lastStep = step;
      MEMBER_IDS.forEach((id, i) => {
        if (!isOn(id, i) || (soloId && soloId !== id)) return;
        const s = step % 8;
        if (id === 'andrei' && s % 2 === 0) hitFx(id, s % 4 === 0 ? 1 : 0.5);
        if (id === 'razvan-m') hitFx(id, 0.4);
        if (id === 'razvan-r' && STRUM[s]) hitFx(id, 0.5);
        if (id === 'vlad') hitFx(id, 0.35);
        if (id === 'gion' && s % 4 === 0) hitFx(id, 0.5);
      });
    }
  }
  if (reducedMotion) return;
  for (const id of ['razvan-m', 'razvan-r'] as const) {
    const v = Math.max(meterValue(id), pulse[id] * 0.5);
    gsap.set(cones[id], { scale: 1 + v * 0.16 });
  }
  for (const id of MEMBER_IDS) pulse[id] *= 0.86;
});

withBand((b) => {
  band = b;
  b.setAll(0, 0);
  applyMix();
  b.onHit(hitFx);
  b.start();
});

// ---------- camera ----------
function caption(i: number | null) {
  if (i === null) { card.classList.remove('is-on'); return; }
  const id = MEMBER_IDS[i];
  const m = MEMBER_INFO[id];
  if (card.dataset.member !== id) {
    card.dataset.member = id;
    card.style.setProperty('--c', m.color);
    card.querySelector('[data-n]')!.textContent = `0${i + 1} / 05 · ${m.role}`;
    card.querySelector('[data-name]')!.textContent = m.name;
    card.querySelector('[data-line]')!.textContent = LINES[id];
  }
  card.classList.add('is-on');
}

if (reducedMotion) {
  root.classList.add('is-overview', 'is-static');
  const svg = scene.querySelector('svg')!;
  const fit = () => gsap.set(svg, { scale: scene.clientWidth / SIZE, transformOrigin: '0 0' });
  fit();
  addEventListener('resize', fit);
  applyMix();
} else {
  const vp = () => ({ w: stage.clientWidth, h: stage.clientHeight });
  const overview = (fy: number) => () => {
    const { w, h } = vp();
    const s = Math.min((w * 0.96) / SIZE, (h * 0.56) / SIZE);
    return { x: w / 2 - (SIZE / 2) * s, y: h * fy - (SIZE / 2) * s, s };
  };
  const focus = (id: MemberId) => () => {
    const { w, h } = vp();
    const s = Math.min(1.15, w / 470, (h * 0.58) / 500);
    const [cx, cy] = FOCUS[id];
    // Keep the room's edges from drifting too far into view.
    const x = gsap.utils.clamp(w - SIZE * s, 0, w / 2 - cx * s);
    const y = gsap.utils.clamp(h * 0.75 - SIZE * s, 0, h * 0.4 - cy * s);
    return { x, y, s };
  };
  const vars = (f: () => { x: number; y: number; s: number }) => ({
    x: () => f().x, y: () => f().y, scale: () => f().s,
  });

  gsap.set(scene, { transformOrigin: '0 0' });
  const HOLD = 0.7;
  const tl = gsap.timeline({ paused: true, defaults: { ease: 'power2.inOut' } });
  tl.set(scene, vars(overview(0.62)), 0);
  tl.to(intro, { autoAlpha: 0, y: -30, duration: 0.5, ease: 'power1.in' }, 0.25);
  const arrive: number[] = [];
  const leave: number[] = [];
  MEMBER_IDS.forEach((id, i) => {
    tl.to(scene, { ...vars(focus(id)), duration: 1 }, i === 0 ? 0.3 : `+=${HOLD}`);
    arrive.push(tl.duration());
    leave.push(tl.duration() + HOLD);
  });
  tl.to(scene, { ...vars(overview(0.36)), duration: 1.2 }, `+=${HOLD}`);
  const finalAt = tl.duration();
  tl.fromTo(cta, { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power2.out' }, finalAt - 0.35);
  tl.to({}, { duration: 0.8 });

  const sync = () => {
    const t = tl.time();
    setReached(arrive.filter((a) => t >= a - 0.25).length);
    const cur = arrive.findIndex((a, i) => t >= a - 0.3 && t < leave[i] + 0.15);
    caption(cur >= 0 ? cur : null);
    root.classList.toggle('is-overview', t < arrive[0] - 0.5 || t >= finalAt - 0.4);
  };

  tl.eventCallback('onUpdate', sync);
  gsap.set(cta, { autoAlpha: 0 });
  ScrollTrigger.create({
    trigger: stage,
    start: 'top top',
    end: () => `+=${innerHeight * 7}`,
    pin: true,
    scrub: 0.6,
    animation: tl,
    invalidateOnRefresh: true,
  });
  sync();
}
