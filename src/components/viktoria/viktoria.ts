import { withBand, getBand, playSong, MEMBER_IDS, type MemberId, type Band } from '../../scripts/band';
import { gsap, ScrollTrigger, reducedMotion } from '../../scripts/scroll';
import { CHAPTERS } from './data';
import { track } from '../../scripts/analytics';

const $ = <T extends Element = HTMLElement>(s: string, root: ParentNode = document) => root.querySelector<T>(s)!;
const $$ = <T extends Element = HTMLElement>(s: string, root: ParentNode = document) => [...root.querySelectorAll<T>(s)];

const player = $('[data-player]');
const nowEl = $('[data-now]');
const timeEl = $('[data-time]');
const progressEl = $('[data-progress]');
const toggleBtn = $<HTMLButtonElement>('[data-toggle]');

// ---------------- mix state ----------------
// focus: a member in the spotlight (others ducked), or null = full band.
let focus: MemberId | null = null;
let solo: MemberId | null = null;
const userLevels = Object.fromEntries(MEMBER_IDS.map((id) => [id, 1])) as Record<MemberId, number>;
const muted = new Set<MemberId>();
const DUCK = 0.12;

function applyMix(b: Band | null = getBand()) {
  if (!b) return;
  for (const id of MEMBER_IDS) {
    let lvl = userLevels[id];
    if (focus && id !== focus) lvl *= DUCK;
    if (muted.has(id)) lvl = 0;
    b.setLevel(id, lvl, 0.6);
  }
  b.solo(solo);
  const name = solo ?? focus;
  nowEl.textContent = name ? `Viktoria · ${CHAPTERS.find((c) => c.id === name)!.clipLabel}` : 'Viktoria (live) · toată trupa';
}

// ---------------- play / pause ----------------
let playing = false;
function setPlaying(p: boolean) {
  const changed = playing !== p;
  playing = p;
  toggleBtn.dataset.state = p ? 'pause' : 'play';
  toggleBtn.setAttribute('aria-label', p ? 'Pauză' : 'Redă');
  const b = getBand();
  if (!b) return;
  if (p) b.start(); else b.stop();
  if (changed) track('music_playback_changed', { song: 'viktoria', playing: p });
}

function startListening() {
  playSong();
  player.classList.add('is-on');
  document.documentElement.dataset.player = 'on';
  nowEl.textContent = 'Se încarcă piesa…';
  withBand((b) => {
    applyMix(b);
    setPlaying(true);
  });
}

$$('[data-play]').forEach((el) => el.addEventListener('click', startListening));
toggleBtn.addEventListener('click', () => {
  if (!getBand()) return startListening();
  setPlaying(!playing);
});

// ---------------- hero ----------------
if (!reducedMotion) {
  gsap.fromTo('.vk-hero__img', { scale: 1.12 }, {
    scale: 1, yPercent: 8, ease: 'none',
    scrollTrigger: { trigger: '[data-hero]', start: 'top top', end: 'bottom top', scrub: true },
  });
  gsap.to('.vk-hero__bottom', {
    yPercent: -30, opacity: 0, ease: 'none',
    scrollTrigger: { trigger: '[data-hero]', start: 'top top', end: '70% top', scrub: true },
  });
}

// ---------------- chapters ----------------
for (const sec of $$('[data-ch]')) {
  const id = sec.dataset.ch as MemberId;
  const video = $<HTMLVideoElement>('video', sec);
  const photo = $('.vk-ch__photo', sec);
  const text = $('.vk-ch__text', sec);

  ScrollTrigger.create({
    trigger: sec,
    start: 'top 55%',
    end: 'bottom 55%',
    onToggle: (self) => {
      if (self.isActive) {
        focus = id;
        if (!video.src) video.src = video.dataset.src!;
        void video.play().catch(() => {});
      } else {
        if (focus === id) focus = null;
        video.pause();
      }
      applyMix();
    },
  });

  if (!reducedMotion) {
    gsap.fromTo(photo, { scale: 1.18, yPercent: -4 }, {
      scale: 1, yPercent: 4, ease: 'none',
      scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: true },
    });
    gsap.from(text.children, {
      y: 40, opacity: 0, stagger: 0.07, duration: 0.9, ease: 'power3.out',
      scrollTrigger: { trigger: sec, start: 'top 40%', toggleActions: 'play none none reverse' },
    });
  }
}

// Final section: full band again.
ScrollTrigger.create({
  trigger: '[data-final]', start: 'top 60%',
  onEnter: () => { focus = null; applyMix(); },
});
// Back at the top: full band.
ScrollTrigger.create({
  trigger: '.vk-intro', start: 'top 60%', end: 'bottom 55%',
  onToggle: (self) => { if (self.isActive) { focus = null; applyMix(); } },
});

// ---------------- solo buttons ----------------
const soloBtns = $$<HTMLButtonElement>('[data-solo]');
soloBtns.forEach((btn) => btn.addEventListener('click', () => {
  const id = btn.dataset.solo as MemberId;
  if (!getBand()) startListening();
  solo = solo === id ? null : id;
  track('instrument_solo_changed', { member: id, enabled: solo === id });
  // Jump to where this instrument is most audible, unless we're already near it.
  const hl = CHAPTERS.find((c) => c.id === id)?.highlight;
  if (solo && hl !== undefined) withBand((b) => {
    const t = b.Tone.getTransport().seconds % b.duration;
    if (t < hl - 1 || t > hl + 10) b.seek(hl);
  });
  soloBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.solo === solo)));
  applyMix();
}));

// ---------------- mixer ----------------
$$<HTMLInputElement>('[data-fader]').forEach((input) => input.addEventListener('input', () => {
  userLevels[input.dataset.fader as MemberId] = Number(input.value) / 100;
  if (!getBand()) startListening();
  applyMix();
}));
// Capture the committed value, rather than every slider movement.
$$<HTMLInputElement>('[data-fader]').forEach((input) => input.addEventListener('change', () => {
  track('mixer_level_changed', { member: input.dataset.fader!, level: Number(input.value) });
}));
$$<HTMLButtonElement>('[data-mute]').forEach((btn) => btn.addEventListener('click', () => {
  const id = btn.dataset.mute as MemberId;
  if (muted.has(id)) muted.delete(id); else muted.add(id);
  track('instrument_mute_changed', { member: id, muted: muted.has(id) });
  btn.setAttribute('aria-pressed', String(muted.has(id)));
  if (!getBand()) startListening();
  applyMix();
}));

// ---------------- meters + progress ----------------
const meterEls = new Map($$('[data-meter]').map((el) => [el.dataset.meter as MemberId, el]));
const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function frame() {
  const b = getBand();
  if (b) {
    for (const [id, el] of meterEls) {
      const v = b.meters[id].getValue() as number;
      el.style.setProperty('--lvl', Math.min(1, v * 4).toFixed(3));
    }
    const t = b.Tone.getTransport().seconds % b.duration;
    progressEl.style.setProperty('--p', (t / b.duration).toFixed(4));
    timeEl.textContent = fmt(t);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
