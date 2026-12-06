import { ScrollTrigger, reducedMotion } from '../../../scripts/scroll';
import { withBand, getBand, enableSound, MEMBER_IDS, type Band, type MemberId } from '../../../scripts/band';

const track = document.querySelector<HTMLElement>('[data-album]')!;
const cards = [...track.querySelectorAll<HTMLElement>('[data-card]')];
const countEl = track.querySelector<HTMLElement>('[data-count]')!;
const tipEl = track.querySelector<HTMLElement>('[data-tip]')!;
const N = cards.length;
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

let top = -1;

// ---------- Scroll: flipbook ----------
function render(progress: number) {
  const p = progress * (N - 1);
  cards.forEach((card, i) => {
    const t = i === N - 1 ? 0 : clamp(p - i);
    if (reducedMotion) {
      // Crossfade only.
      card.style.opacity = String(clamp(1 - t * 1.6));
      card.style.transform = '';
      return;
    }
    const dir = i % 2 ? 1 : -1;
    const e = t * t; // accelerate off the stack
    const depth = clamp(i - p, 0, 3); // cards waiting underneath
    const x = dir * e * 115;
    const y = -e * 30;
    const rot = dir * e * 38;
    const s = 1 - depth * 0.04 + t * 0.06;
    card.style.transform = `translate3d(${x.toFixed(2)}vw, calc(${y.toFixed(2)}vh + ${(depth * 10).toFixed(1)}px), 0) rotate(${rot.toFixed(2)}deg) scale(${s.toFixed(4)})`;
    card.style.opacity = i - p > 3.5 ? '0' : String(clamp(1 - (t - 0.8) * 5));
  });
  setTop(Math.min(N - 1, Math.floor(p + 0.6)));
}

function setTop(i: number) {
  if (i === top) return;
  const prev = cards[top];
  if (prev) { prev.classList.remove('is-top', 'is-flipped'); }
  top = i;
  const card = cards[i];
  card.classList.add('is-top');
  countEl.textContent = `${i + 1} / ${N}`;
  const member = card.dataset.member;
  tipEl.textContent = member
    ? 'atinge poza ca s-o întorci'
    : i === N - 1 ? 'gata albumul ↓' : 'dă scroll ca să răsfoiești';
  emphasize();
}

ScrollTrigger.create({
  trigger: track,
  start: 'top top',
  end: 'bottom bottom',
  onUpdate: (st) => render(st.progress),
  onRefresh: (st) => render(st.progress),
});
render(0);

// ---------- Flip ----------
track.addEventListener('click', (e) => {
  const target = e.target as HTMLElement;
  const card = target.closest<HTMLElement>('[data-card]');
  if (!card || !card.classList.contains('is-top')) return;
  if (target.closest('[data-flip]')) card.classList.add('is-flipped');
  else if (target.closest('[data-unflip]')) card.classList.remove('is-flipped');
  else if (target.closest('[data-enable-sound]')) void enableSound();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') cards[top]?.classList.remove('is-flipped');
});

// ---------- Band ----------
function emphasize() {
  const band = getBand();
  if (!band) return;
  const member = cards[top]?.dataset.member as MemberId | undefined;
  if (member) MEMBER_IDS.forEach((m) => band.setLevel(m, m === member ? 1 : 0.4, 0.5));
  else band.setAll(0.8, 0.5);
}

withBand((band) => {
  band.start();
  band.setAll(0.8, 1);
  emphasize();
  addCrowd(band);
  if (!reducedMotion) {
    band.onHit((id, v) => {
      const card = cards[top];
      if (!card) return;
      const member = card.dataset.member;
      if (member ? member !== id : id !== 'andrei') return;
      card.querySelector('[data-flash]')?.animate(
        [{ opacity: 0.35 + v * 0.65 }, { opacity: 0 }],
        { duration: 320, easing: 'ease-out' },
      );
    });
  }
});

/** Quiet, breathing room/crowd noise under the loop: makes it feel "live". */
function addCrowd(band: Band) {
  const T = band.Tone;
  const gain = new T.Gain(0.02).toDestination();
  const filter = new T.Filter({ type: 'bandpass', frequency: 900, Q: 0.6 }).connect(gain);
  new T.Noise('pink').connect(filter).start();
  new T.LFO(0.11, 0.008, 0.03).connect(gain.gain).start();
}

// ---------- Instruments ----------
type Player = (note: string, velocity: number) => void;
const players = new Map<string, Player>();

function makePlayer(band: Band, kind: string, id: MemberId): Player {
  const T = band.Tone;
  const ch = band.channels[id];
  const safe = (fn: () => void) => { try { fn(); } catch { /* retrigger at same instant */ } };
  if (kind === 'drums') {
    const kick = new T.MembraneSynth({ octaves: 6, pitchDecay: 0.05 }).connect(ch);
    const snare = new T.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: 0.001, decay: 0.2, sustain: 0 } });
    snare.chain(new T.Filter(1800, 'bandpass'), ch);
    const hat = new T.NoiseSynth({ envelope: { attack: 0.001, decay: 0.05, sustain: 0 }, volume: -8 });
    hat.chain(new T.Filter(8000, 'highpass'), ch);
    return (pad, v) => safe(() => {
      const now = T.now();
      if (pad === 'kick') kick.triggerAttackRelease('C1', '8n', now, v);
      else if (pad === 'snare') snare.triggerAttackRelease('16n', now, v);
      else hat.triggerAttackRelease('32n', now, v);
    });
  }
  if (kind === 'bass') {
    const filter = new T.Filter(700, 'lowpass').connect(ch);
    const bass = new T.PolySynth(T.MonoSynth, {
      oscillator: { type: 'sawtooth' },
      filter: { Q: 2, type: 'lowpass' },
      filterEnvelope: { attack: 0.005, decay: 0.2, sustain: 0.3, baseFrequency: 140, octaves: 2.5 },
      envelope: { attack: 0.004, decay: 0.5, sustain: 0.2, release: 0.6 },
      volume: -4,
    }).connect(filter);
    return (note, v) => safe(() => bass.triggerAttackRelease(note, 0.9, T.now(), v));
  }
  if (kind === 'guitar') {
    const fx = id === 'razvan-r'
      ? new T.Distortion(0.35).connect(ch)
      : new T.FeedbackDelay('8n.', 0.25).connect(ch);
    const strings = new Map<string, InstanceType<typeof T.PluckSynth>>();
    return (note, v) => safe(() => {
      let s = strings.get(note);
      if (!s) {
        s = new T.PluckSynth({ attackNoise: 1.2, dampening: 3800, resonance: 0.96, volume: -2 }).connect(fx);
        strings.set(note, s);
      }
      s.volume.value = -2 + (v - 1) * 12;
      s.triggerAttack(note, T.now() + 0.005);
    });
  }
  const keys = new T.PolySynth(T.Synth, {
    oscillator: { type: 'custom', partials: [1, 0.5, 0.3, 0.1] },
    envelope: { attack: 0.01, decay: 0.5, sustain: 0.3, release: 0.8 },
    volume: -6,
  }).connect(ch);
  return (note, v) => safe(() => keys.triggerAttackRelease(note, 0.6, T.now(), v));
}

function play(el: HTMLElement, note: string, velocity: number) {
  const kind = el.dataset.instrument!;
  const id = el.dataset.member as MemberId;
  const band = getBand();
  if (!band) return;
  const key = `${kind}:${id}`;
  let p = players.get(key);
  if (!p) { p = makePlayer(band, kind, id); players.set(key, p); }
  p(note, clamp(velocity, 0.3, 1));
}

function flashEl(el: Element) {
  el.classList.remove('is-hit');
  void (el as HTMLElement).offsetWidth; // restart animation
  el.classList.add('is-hit');
  window.setTimeout(() => el.classList.remove('is-hit'), 450);
}

// Drums: pads
track.querySelectorAll<HTMLElement>('[data-instrument="drums"]').forEach((inst) => {
  inst.addEventListener('pointerdown', (e) => {
    const pad = (e.target as HTMLElement).closest<HTMLElement>('[data-pad]');
    if (!pad) return;
    e.preventDefault();
    play(inst, pad.dataset.pad!, 1);
    flashEl(pad);
  });
});

// Strings (bass, guitar): tap to pluck, swipe across to strum.
track.querySelectorAll<HTMLElement>('[data-instrument="bass"], [data-instrument="guitar"]').forEach((inst) => {
  const strings = [...inst.querySelectorAll<HTMLElement>('[data-string]')];
  let ys: number[] = [];
  let lastY = 0;
  let lastT = 0;
  let active = false;
  const lastPluck = new Map<number, number>();

  const pluck = (i: number, v: number) => {
    const now = performance.now();
    if (now - (lastPluck.get(i) ?? 0) < 45) return;
    lastPluck.set(i, now);
    play(inst, strings[i].dataset.string!, v);
    flashEl(strings[i]);
  };

  inst.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    inst.setPointerCapture(e.pointerId);
    ys = strings.map((s) => { const r = s.getBoundingClientRect(); return r.top + r.height / 2; });
    active = true;
    lastY = e.clientY;
    lastT = performance.now();
    // Tap: pluck the nearest string if close enough.
    let best = -1, dist = Infinity;
    ys.forEach((y, i) => { const d = Math.abs(y - e.clientY); if (d < dist) { dist = d; best = i; } });
    const gap = ys.length > 1 ? Math.abs(ys[1] - ys[0]) : 40;
    if (best >= 0 && dist < gap * 0.45) pluck(best, 0.8);
  });
  inst.addEventListener('pointermove', (e) => {
    if (!active) return;
    const y = e.clientY;
    const now = performance.now();
    const speed = Math.abs(y - lastY) / Math.max(1, now - lastT); // px/ms
    const v = 0.45 + Math.min(speed, 2) * 0.3;
    ys.forEach((sy, i) => {
      if ((lastY - sy) * (y - sy) < 0) pluck(i, v);
    });
    lastY = y;
    lastT = now;
  });
  const end = () => { active = false; };
  inst.addEventListener('pointerup', end);
  inst.addEventListener('pointercancel', end);
});

// Keys: press, and glide across.
track.querySelectorAll<HTMLElement>('[data-instrument="keys"]').forEach((inst) => {
  let active = false;
  let current: HTMLElement | null = null;
  const press = (x: number, y: number) => {
    const key = (document.elementFromPoint(x, y) as HTMLElement | null)?.closest<HTMLElement>('[data-key]');
    if (!key || key === current || !inst.contains(key)) return;
    current = key;
    play(inst, key.dataset.key!, 0.8);
    flashEl(key);
  };
  inst.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    inst.setPointerCapture(e.pointerId);
    active = true;
    current = null;
    press(e.clientX, e.clientY);
  });
  inst.addEventListener('pointermove', (e) => { if (active) press(e.clientX, e.clientY); });
  const end = () => { active = false; current = null; };
  inst.addEventListener('pointerup', end);
  inst.addEventListener('pointercancel', end);
});
