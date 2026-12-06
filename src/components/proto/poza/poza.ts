// Scroll-driven camera over the group photo + the virtual band mixer.
import { gsap, ScrollTrigger, reducedMotion } from '../../../scripts/scroll';
import { withBand, enableSound, MEMBER_IDS, type Band, type MemberId } from '../../../scripts/band';
import { ORDER } from './shots';

const root = document.querySelector<HTMLElement>('[data-pz]');
if (root) init(root);

function init(root: HTMLElement) {
  const $ = <T extends Element = HTMLElement>(sel: string, el: ParentNode = root) => el.querySelector<T>(sel)!;
  const pin = $('[data-pin]');
  const stage = $('[data-stage]');
  const photo = $('[data-photo]');
  const dim = $('[data-dim]');
  const intro = $('[data-intro]');
  const shade = $('.pz-shade');
  const mixer = $('[data-mixer]');
  const mixerHead = $('[data-mixer-head]');
  const screen = $('[data-screen]');
  const W = Number(photo.dataset.width) || 1600;
  const H = Number(photo.dataset.height) || 1000;

  type Els = { fig: HTMLButtonElement; sil: Element; glow: HTMLElement; cap: HTMLElement; strip: HTMLElement;
    fader: HTMLElement; meter: HTMLElement; led: HTMLElement; solo: HTMLButtonElement; mute: HTMLButtonElement };
  const els = {} as Record<MemberId, Els>;
  for (const id of MEMBER_IDS) {
    const fig = $<HTMLButtonElement>(`[data-fig="${id}"]`);
    const strip = $(`[data-strip="${id}"]`);
    els[id] = {
      fig, sil: $('.pz-sil', fig), glow: $('[data-glow]', fig), cap: $(`[data-cap="${id}"]`), strip,
      fader: $('[data-fader]', strip), meter: $('[data-meter]', strip), led: $('[data-led]', strip),
      solo: $<HTMLButtonElement>('[data-solo]', strip), mute: $<HTMLButtonElement>('[data-mute]', strip),
    };
  }

  // ---------- mix state (source of truth; band mirrors it when sound is on) ----------
  const level = {} as Record<MemberId, number>;
  const muted = {} as Record<MemberId, boolean>;
  let solo: MemberId | null = null;
  let band: Band | null = null;

  const audible = (id: MemberId) => level[id] > 0.01 && !muted[id] && (!solo || solo === id);

  function setLevel(id: MemberId, v: number, ramp = 0.15) {
    level[id] = Math.max(0, Math.min(1, v));
    const { strip, fader } = els[id];
    strip.style.setProperty('--lvl', level[id].toFixed(3));
    const pctVal = Math.round(level[id] * 100);
    fader.setAttribute('aria-valuenow', String(pctVal));
    fader.setAttribute('aria-valuetext', `${pctVal}%`);
    band?.setLevel(id, level[id], ramp);
  }
  function setMute(id: MemberId, m: boolean) {
    muted[id] = m;
    els[id].mute.setAttribute('aria-pressed', String(m));
    els[id].strip.classList.toggle('is-muted', m);
    if (band) band.channels[id].mute = m;
  }
  function setSolo(id: MemberId | null) {
    solo = id;
    root.classList.toggle('has-solo', !!id);
    for (const m of MEMBER_IDS) {
      const on = m === id;
      els[m].fig.classList.toggle('is-solo', on);
      els[m].fig.setAttribute('aria-pressed', String(on));
      els[m].strip.classList.toggle('is-solo', on);
      els[m].solo.setAttribute('aria-pressed', String(on));
    }
    band?.solo(id);
  }

  for (const id of MEMBER_IDS) {
    level[id] = 0;
    muted[id] = false;
    setLevel(id, reducedMotion ? 1 : 0);
    const { fig, fader, solo: soloBtn, mute } = els[id];
    fig.addEventListener('click', () => setSolo(solo === id ? null : id));
    soloBtn.addEventListener('click', () => setSolo(solo === id ? null : id));
    mute.addEventListener('click', () => setMute(id, !muted[id]));
    bindFader(id, fader);
  }

  function bindFader(id: MemberId, fader: HTMLElement) {
    let drag = false;
    const fromPointer = (e: PointerEvent) => {
      const r = fader.getBoundingClientRect();
      const th = 34;
      setLevel(id, 1 - (e.clientY - r.top - th / 2) / Math.max(1, r.height - th), 0.05);
    };
    fader.addEventListener('pointerdown', (e) => {
      drag = true;
      fader.setPointerCapture(e.pointerId);
      fromPointer(e);
      e.preventDefault();
    });
    fader.addEventListener('pointermove', (e) => { if (drag) fromPointer(e); });
    const end = () => { drag = false; };
    fader.addEventListener('pointerup', end);
    fader.addEventListener('pointercancel', end);
    fader.addEventListener('keydown', (e) => {
      const step: Record<string, number> = { ArrowUp: 0.05, ArrowRight: 0.05, ArrowDown: -0.05, ArrowLeft: -0.05, PageUp: 0.2, PageDown: -0.2 };
      if (e.key in step) setLevel(id, level[id] + step[e.key]);
      else if (e.key === 'Home') setLevel(id, 0);
      else if (e.key === 'End') setLevel(id, 1);
      else return;
      e.preventDefault();
    });
  }

  $('[data-pz-sound]').addEventListener('click', () => { void enableSound(); });

  // ---------- sound ----------
  withBand((b) => {
    band = b;
    for (const id of MEMBER_IDS) {
      b.setLevel(id, level[id], 0.05);
      b.channels[id].mute = muted[id];
    }
    b.solo(solo);
    b.onHit((id, v) => {
      if (!audible(id)) return;
      const { glow, led, sil } = els[id];
      gsap.fromTo(glow, { opacity: 0.3 + 0.6 * v }, { opacity: 0, duration: 0.5, ease: 'power2.out', overwrite: true });
      gsap.fromTo(led, { opacity: 1 }, { opacity: 0.15, duration: 0.35, ease: 'power2.out', overwrite: true });
      gsap.fromTo(sil, { scale: 1 + 0.03 * v }, { scale: 1, duration: 0.3, ease: 'power2.out', overwrite: true });
    });
    b.start();
  });

  // ---------- meters (real when sound is on, a gentle imitation otherwise) ----------
  let metersOn = reducedMotion;
  const frac = (x: number) => x - Math.floor(x);
  const fake: Record<MemberId, (beat: number) => number> = {
    andrei: (b) => 0.25 + 0.75 * Math.exp(-6 * frac(b)),
    'razvan-m': (b) => 0.35 + 0.45 * Math.exp(-4 * frac(b * 2)),
    'razvan-r': (b) => 0.3 + 0.55 * Math.exp(-3 * frac(b * 2 + 0.5)),
    vlad: (b) => 0.2 + 0.5 * Math.exp(-5 * frac(b * 2)),
    gion: (b) => 0.35 + 0.4 * Math.exp(-1.2 * frac(b / 2)),
  };
  gsap.ticker.add(() => {
    if (!metersOn) return;
    const beat = (performance.now() / 1000) * ((band?.bpm ?? 96) / 60);
    for (const id of MEMBER_IDS) {
      let v: number;
      if (band) {
        const raw = band.meters[id].getValue();
        v = Math.min(1, Math.sqrt(Math.max(0, typeof raw === 'number' ? raw : raw[0])) * 1.3);
      } else {
        v = audible(id) ? level[id] * fake[id](beat) : 0;
      }
      els[id].meter.style.transform = `scaleY(${v.toFixed(3)})`;
    }
  });

  // ---------- reduced motion: static photo, everything on ----------
  if (reducedMotion) {
    const fit = () => {
      const s = stage.clientWidth / W;
      gsap.set(photo, { x: 0, y: 0, scale: s });
      stage.style.setProperty('--pz-h', `${H * s}px`);
    };
    fit();
    window.addEventListener('resize', fit);
    return;
  }

  // ---------- camera ----------
  let vw = 0;
  let vh = 0;
  const measure = () => { vw = pin.clientWidth; vh = pin.clientHeight; };
  measure();
  ScrollTrigger.addEventListener('refreshInit', measure);

  const landscape = () => vw >= vh;
  const pose = (fx: number, fy: number, s: number, cx: number, cy: number) =>
    ({ x: vw * cx - fx * W * s, y: vh * cy - fy * H * s, scale: s });
  const introPose = () => {
    const s = landscape() ? Math.max(vw / W, vh / H) : (vw / W) * 1.08;
    return pose(0.5, 0.5, s, 0.5, 0.5);
  };
  const focusPose = (id: MemberId) => {
    const d = els[id].fig.dataset;
    const fit = Math.min(vw / W, vh / H);
    const maxH = landscape() ? 0.66 : 0.78;
    const s = Math.min(fit * Number(d.zoom), (maxH * vh) / (Number(d.boxH) * H), (0.9 * vw) / (Number(d.boxW) * W));
    return landscape()
      ? pose(Number(d.focusX), Number(d.focusY), s, 0.33, 0.5)
      : pose(Number(d.focusX), Number(d.focusY), s, 0.5, 0.42);
  };
  const mixPose = () => {
    let x = 0;
    let y = 0;
    for (let el: HTMLElement | null = screen; el && el !== pin; el = el.offsetParent as HTMLElement | null) {
      x += el.offsetLeft;
      y += el.offsetTop;
    }
    return { x, y, scale: screen.offsetWidth / W };
  };
  const at = <K extends 'x' | 'y' | 'scale'>(fn: () => Record<K, number>, k: K) => () => fn()[k];
  const poseVars = (fn: () => { x: number; y: number; scale: number }) =>
    ({ x: at(fn, 'x'), y: at(fn, 'y'), scale: at(fn, 'scale') });

  const tl = gsap.timeline({
    defaults: { ease: 'power2.inOut', duration: 1 },
    onUpdate: () => sync(tl.time()),
    scrollTrigger: {
      trigger: pin,
      start: 'top top',
      end: () => `+=${Math.round(vh * 6.5)}`,
      pin: true,
      scrub: 0.7,
      anticipatePin: 1,
      invalidateOnRefresh: true,
    },
  });

  const figs = ORDER.map((id) => els[id].fig);
  ORDER.forEach((id, i) => {
    const label = `m${i}`;
    tl.addLabel(label, i === 0 ? 0.2 : '+=0.6');
    const camera = poseVars(() => focusPose(id));
    if (i === 0) {
      tl.fromTo(photo, poseVars(introPose), camera, label)
        .to(intro, { autoAlpha: 0, y: -40, duration: 0.5, ease: 'power1.in' }, label)
        .to(shade, { opacity: 1, duration: 0.6 }, label)
        .to(dim, { opacity: 0.62 }, label);
    } else {
      const prev = ORDER[i - 1];
      tl.to(photo, camera, label)
        .to(els[prev].fig, { scale: 1, y: 0, opacity: 0.28 }, label)
        .to(els[prev].cap, { autoAlpha: 0, y: -24, duration: 0.4, ease: 'power1.in' }, label);
    }
    tl.to(figs.filter((f) => f !== els[id].fig), { opacity: 0.28 }, label)
      .to(els[id].fig, { scale: 1.12, y: () => -Number(els[id].fig.dataset.boxH) * H * 0.04, opacity: 1 }, label)
      .fromTo(els[id].cap, { autoAlpha: 0, y: 28 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power2.out' }, `${label}+=0.5`);
  });

  const last = ORDER[ORDER.length - 1];
  tl.addLabel('mix', '+=0.6')
    .to(els[last].cap, { autoAlpha: 0, y: -24, duration: 0.4, ease: 'power1.in' }, 'mix')
    .to(shade, { opacity: 0, duration: 0.5 }, 'mix')
    .to(photo, { ...poseVars(mixPose), duration: 1.2 }, 'mix')
    .to(dim, { opacity: 0, duration: 1.2 }, 'mix')
    .to(figs, { scale: 1, y: 0, opacity: 1, duration: 1.2 }, 'mix')
    .to(mixer, { autoAlpha: 1, duration: 0.3 }, 'mix+=0.3')
    .fromTo(mixerHead, { autoAlpha: 0, y: 20 }, { autoAlpha: 1, y: 0, duration: 0.5, ease: 'power2.out' }, 'mix+=0.6')
    .fromTo(ORDER.map((id) => els[id].strip), { autoAlpha: 0, y: 70 },
      { autoAlpha: 1, y: 0, duration: 0.6, ease: 'power3.out', stagger: 0.08 }, 'mix+=0.6')
    .to({}, { duration: 0.5 });

  // Levels follow the scroll: each member enters the song as the camera reaches them.
  // Only *crossings* change levels, so faders the visitor moved stay put.
  const entered = {} as Record<MemberId, boolean>;
  let active: MemberId | null = null;
  function sync(t: number) {
    const L = tl.labels;
    let now: MemberId | null = null;
    for (const [i, id] of ORDER.entries()) {
      const on = t >= L[`m${i}`] + 0.55;
      if (on !== !!entered[id]) {
        entered[id] = on;
        setLevel(id, on ? 1 : 0, 0.5);
      }
      if (t >= L[`m${i}`] + 0.3) now = id;
    }
    if (t >= L.mix + 0.3) now = null;
    if (now !== active) {
      if (active) els[active].fig.classList.remove('is-active');
      if (now) els[now].fig.classList.add('is-active');
      active = now;
    }
    const mix = t >= L.mix + 0.5;
    metersOn = mix;
    root.classList.toggle('is-mix', mix);
  }
  sync(0);
}
