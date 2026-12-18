// "Păduri": scroll is the tape. The scroll position is the song position and
// the scroll speed is the playback speed: keep scrolling and the song plays,
// slow down and it slows (pitch drops, like a tape), stop and it stops, scroll
// back and it plays backwards. Lyrics and scenes follow the tape head.
import { SECTIONS, sectionOf } from './lyrics';
import { createTape } from './tape';
import { createScenes, makeStone, type Mark } from './scenes';
import { nextCtaLine, type CtaMode } from '../end-cta/lines';
import { say } from '../../scripts/device';

const SNOWBALLS = 12;

export function initPaduri(root: HTMLElement) {
  const $ = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  const canvas = $<HTMLCanvasElement>('[data-canvas]');
  const spacer = $('[data-spacer]');
  const intro = $('[data-intro]');
  const startBtn = $<HTMLButtonElement>('[data-start]');
  const status = $('[data-status]');
  const hint = $('[data-hint]');
  const clock = $('[data-clock]');
  const speedEl = $('[data-speed]');
  const needle = $('[data-needle]');
  const chapter = $('[data-chapter]');
  const lyricBox = $('[data-lyrics]');
  const ammo = $('[data-ammo]');
  const muteBtn = $<HTMLButtonElement>('[data-mute]');
  const end = $('[data-end]');

  const tape = createTape((m) => { status.textContent = m; status.hidden = !m; });
  const scenes = createScenes(canvas, root.dataset.photo);

  // ---- geometry: fixed at load so the iOS URL bar resizing never moves the timeline
  let PX = 1, OFFSET = 0;
  function layout() {
    const vh = window.innerHeight;
    PX = Math.max(380, Math.round(vh * 0.7)); // scroll pixels per second of song at 1×
    OFFSET = intro.offsetHeight;
    spacer.style.height = `${Math.ceil(tape.duration * PX + vh * 0.6)}px`;
  }
  layout();

  // ---- lyrics DOM: one block per line, words wrapped so they can light up one by one
  const lines = SECTIONS.flatMap((st, si) => st.lines.map((l, li) => ({ ...l, si, li })));
  const lineEls = lines.map((l) => {
    const p = document.createElement('p');
    p.className = 'pd-line vk-serif';
    const words = l.text.split(' ');
    const total = l.text.length;
    let acc = 0;
    for (const w of words) {
      const span = document.createElement('span');
      span.textContent = w;
      span.dataset.at = String(l.start + (acc / total) * (l.end - l.start) * 0.85);
      acc += w.length + 1;
      p.append(span, ' ');
    }
    lyricBox.append(p);
    return { p, words: [...p.querySelectorAll<HTMLSpanElement>('span')] };
  });

  // ---- state
  let started = false, muted = false;
  let lastY = window.scrollY, lastT = performance.now();
  let vel = 0; // smoothed scroll speed, song-seconds per second
  let lastLine = -2, lastScene = -1;
  let marks: Mark[] = [];
  let snow = SNOWBALLS;
  let stillFor = 0;
  let push = 0; // seconds of 1× tape motion owed to taps in the fight

  const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const target = () => Math.max(0, Math.min(tape.duration, (window.scrollY - OFFSET) / PX));

  async function start() {
    if (started) return;
    started = true;
    startBtn.disabled = true;
    try {
      await tape.unlock();
      layout();
      tape.seek(target());
      root.classList.add('is-on');
      hint.hidden = false;
    } catch (e) {
      console.error('[paduri]', e);
      status.hidden = false;
      status.textContent = 'Banda nu s-a putut încărca. Reîncarcă pagina.';
      started = false; startBtn.disabled = false;
    }
  }
  startBtn.addEventListener('click', () => {
    void start().then(() => window.scrollTo({ top: OFFSET + 2, behavior: 'smooth' }));
  });
  // any tap unlocks too (iOS needs a real tap, a scroll gesture is not enough)
  window.addEventListener('pointerup', () => { if (!started && window.scrollY > 20) void start(); });

  // iOS can suspend the context (calls, other apps): any touch wakes it
  window.addEventListener('touchend', () => { if (started) tape.resume(); }, { passive: true });

  muteBtn.addEventListener('click', () => {
    muted = !muted; tape.setMuted(muted);
    muteBtn.textContent = muted ? 'Sunet off' : 'Sunet on';
    muteBtn.setAttribute('aria-pressed', String(muted));
  });

  // ---- mini-game in the instrumental interlude: taps throw snowballs; when the
  // snow is gone (used up, or halfway through), stones crack the glass
  const fight = sectionOf('bataie'), after = sectionOf('final');
  const snowUntil = fight.start + (after.start - fight.start) * 0.6;
  const inFight = (t: number) => t >= fight.start - 0.5 && t < after.start - 1;
  const hasSnow = (t: number) => snow > 0 && t < snowUntil;
  window.addEventListener('pointerdown', (e) => {
    if (!started || (e.target as HTMLElement).closest('a,button,section')) return;
    const t = tape.pos();
    if (!inFight(t)) return;
    const s = scenes.scale;
    const x = e.clientX * s, y = e.clientY * s;
    if (hasSnow(t)) {
      snow--; marks.push({ x, y, t, kind: 'snow' });
    } else {
      marks.push(makeStone(x, y, t, s));
      navigator.vibrate?.(12);
    }
    if (marks.length > 60) marks = marks.slice(-60);
    // a tap stops a phone's momentum scroll, so every throw also pushes the tape
    push = Math.min(2.5, push + 0.75);
  });

  // ---- keyboard (desktop): hold ↓ / Space / PageDown to run the tape at 1×, ↑ rewinds.
  // A mouse wheel moves in notches, so the keys are the smooth way to play it.
  let keyDrive = 0;
  const held = new Set<string>();
  const driveOf = () => (held.has('ArrowUp') ? -1 : held.size ? 1 : 0);
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (!['ArrowDown', 'ArrowUp', ' ', 'PageDown'].includes(e.key)) return;
    if ((e.target as HTMLElement).closest('a,button,input')) return;
    e.preventDefault();
    if (!started) void start();
    held.add(e.key);
    keyDrive = driveOf();
  });
  window.addEventListener('keyup', (e) => { held.delete(e.key); keyDrive = driveOf(); });
  window.addEventListener('blur', () => { held.clear(); keyDrive = 0; });

  // ---- again (EndCta)
  root.querySelectorAll('[data-again]').forEach((b) => b.addEventListener('click', () => {
    marks = []; snow = SNOWBALLS;
    window.scrollTo({ top: OFFSET + 2, behavior: 'instant' as ScrollBehavior });
    tape.seek(0);
  }));
  // new CTA line each time the end comes into view
  new IntersectionObserver((es) => es.forEach((e) => {
    root.classList.toggle('is-end', e.isIntersecting);
    if (e.isIntersecting) { const l = end.querySelector('[data-end-cta-line]'); if (l) l.textContent = nextCtaLine((l.closest('[data-end-cta]') as HTMLElement | null)?.dataset.mode as CtaMode); }
  }), { threshold: 0.15 }).observe(end);

  // ---- the controller: scroll speed → tape speed, scroll position → tape position
  function frame(now: number) {
    const dt = Math.min(0.1, Math.max(0.001, (now - lastT) / 1000));
    lastT = now;
    if (push > 0) {
      const d = Math.min(push, dt);
      push -= d;
      window.scrollBy(0, d * PX);
    }
    if (keyDrive) window.scrollBy(0, keyDrive * dt * PX);
    const y = window.scrollY;
    const inst = (y - lastY) / PX / dt;
    lastY = y;
    // smooth over ~0.35 s: a flick becomes a push, not a chirp
    vel += (inst - vel) * (1 - Math.exp(-dt / 0.35));

    const T = target();
    let head = tape.ready ? tape.pos() : T;
    if (tape.ready && started) {
      let err = T - head;
      if (Math.abs(err) > 8) { tape.seek(T); head = T; err = 0; } // scrollbar drag / jump
      // while the finger moves, follow its speed and slowly pull the head onto the
      // scroll position; once it stops, the tape stops (no slow crawl to catch up)
      let cmd = Math.abs(vel) < 0.06 ? 0 : vel + err * 0.6;
      // groove: close to normal speed, lock exactly to 1× so the band sounds right
      if (vel > 0.4 && Math.abs(cmd - 1) < 0.5 && Math.abs(err) < 1.5) cmd = 1;
      // never run against the finger: a correction can slow the tape, not reverse it
      if (vel > 0) cmd = Math.max(0, cmd); else cmd = Math.min(0, cmd);
      if (T >= tape.duration - 0.05 && err > -0.1) cmd = Math.min(cmd, 0);
      cmd = Math.max(-2.5, Math.min(2.5, cmd));
      tape.setRate(cmd);
    }
    const t = head;
    const rate = tape.ready ? tape.rate() : vel;

    // HUD
    clock.textContent = fmt(t);
    speedEl.textContent = `${rate < -0.005 ? '−' : ''}${Math.abs(rate).toFixed(2)}×`;
    needle.style.setProperty('--v', String(Math.max(-1, Math.min(1, (rate - 1) / 1))));
    root.classList.toggle('is-groove', Math.abs(rate - 1) < 0.05);
    root.style.setProperty('--slow', String(Math.max(0, Math.min(1, 1 - Math.abs(rate)))));
    if (Math.abs(rate) < 0.1 && started && t > 0.5 && t < tape.duration - 1) stillFor += dt; else stillFor = 0;
    hint.classList.toggle('is-shown', started && (stillFor > 1.2 || t < 0.5));

    // scene + chapter label
    const sc = scenes.sectionAt(t);
    if (sc !== lastScene) { lastScene = sc; chapter.textContent = SECTIONS[sc].label; }
    // rewinding before a throw takes it back
    if (marks.length && marks[marks.length - 1].t > t + 0.3) {
      marks = marks.filter((m) => m.t <= t + 0.3);
      snow = SNOWBALLS - marks.filter((m) => m.kind === 'snow').length;
    }
    const fighting = inFight(t);
    ammo.hidden = !fighting || !started;
    const hintText = fighting ? say('Atinge ecranul sau dă scroll ↓', 'Click pe ecran, ține ↓ sau dă scroll') : say('Dă scroll în continuu ↓', 'Dă scroll în continuu sau ține apăsat ↓');
    if (hint.textContent !== hintText) hint.textContent = hintText;
    if (fighting) ammo.textContent = hasSnow(t) ? `${say('Atinge', 'Click')} ca să arunci: bulgări ×${snow}` : `Nu mai e zăpadă. ${say('Atinge', 'Click')}: pietre`;

    // lyrics: the current line big, the previous one fading above it
    let cur = -1;
    for (let i = 0; i < lines.length; i++) if (t >= lines[i].start - 0.6) cur = i;
    const curLine = cur >= 0 && t <= lines[cur].end + 2.5 ? cur : -1;
    if (curLine !== lastLine) {
      lineEls.forEach((el, i) => {
        el.p.classList.toggle('is-cur', i === curLine);
        el.p.classList.toggle('is-prev', curLine >= 0 && i === curLine - 1 && lines[i].si === lines[curLine].si);
      });
      lastLine = curLine;
    }
    if (curLine >= 0) for (const w of lineEls[curLine].words) w.classList.toggle('is-lit', t >= Number(w.dataset.at));

    scenes.draw({ t, speed: rate, marks });
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  // ---- lifecycle
  let rz = 0;
  window.addEventListener('resize', () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => scenes.resize()); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) tape.suspend(); else tape.resume(); });
}
