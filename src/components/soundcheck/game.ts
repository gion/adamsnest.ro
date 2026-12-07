// Soundcheck: you are Gabi at the desk while the band plays "Mai mult" live.
// Each fader really drives one member's stem. Things around the desk keep
// knocking the mix off (wind, a squirrel, a fan's beer, feedback, requests
// from the stage) and you put it back. Score = how good the mix sounded,
// averaged over the song.
import { CHANNELS, type Channel } from './channels';
import { createMixAudio } from './audio';

const ZONE = 0.075; // half-height of the OK zone
const DB_RANGE = 34; // dB per full fader travel around the target
const capture = (event: string, properties?: Record<string, number>) =>
  (window as Window & { posthog?: { capture: (event: string, properties?: Record<string, number>) => void } }).posthog?.capture(event, properties);

interface Strip {
  c: Channel;
  el: HTMLElement;
  track: HTMLElement;
  cap: HTMLElement;
  zone: HTMLElement;
  v: number;
  target: number;
  muted: boolean;
  /** Feedback level 0..1, growing while it rings. */
  fb: number;
  fbOn: boolean;
  drift: number;
  driftUntil: number;
  held: boolean;
  /** When the current problem on this strip started, for "fixed in x s". */
  since: number;
  stain?: HTMLElement;
}

type Kind = 'wind' | 'squirrel' | 'spill' | 'feedback' | 'request';

const SQUIRREL = `<svg viewBox="0 0 64 40" fill="currentColor"><path d="M19 27c-11 1-17-6-15-14 2-7 10-11 15-7 4 3 2 8-2 8-3 0-3-4-1-4-3-2-8 1-8 5 0 5 5 9 13 8z"/><ellipse cx="32" cy="27" rx="12" ry="7.5"/><circle cx="44" cy="20" r="6"/><path d="M42 14l2-6 3 7z"/><circle cx="47" cy="19" r="1.1" fill="#0b0b0a"/><path d="M25 32l-3 6h3l3-5zM37 32l1 6h3l-1-6z"/></svg>`;

export function initSoundcheck(): void {
  const root = document.querySelector<HTMLElement>('.sc')!;
  const $ = <E extends HTMLElement>(s: string) => root.querySelector<E>(s)!;
  const intro = $('[data-intro]');
  const done = $('[data-done]');
  const loading = $('[data-loading]');
  const video = $<HTMLVideoElement>('[data-video]');
  const pctEl = $('[data-pct]');
  const wordEl = $('[data-word]');
  const mixEl = $('.mix');
  const progress = $('[data-progress]');
  const banner = $('[data-banner]');
  const kicker = $('[data-banner-kicker]');
  const bline = $('[data-banner-line]');
  const fx = $('[data-fx]');
  const desk = $('[data-desk]');
  const muteBtn = $<HTMLButtonElement>('[data-mute]');
  const auto = new URLSearchParams(location.search).has('autopilot');

  const audio = createMixAudio(CHANNELS.map((c) => c.id));

  const strips: Strip[] = CHANNELS.map((c) => {
    const el = root.querySelector<HTMLElement>(`[data-ch="${c.id}"]`)!;
    return {
      c, el,
      track: el.querySelector<HTMLElement>('[data-track]')!,
      cap: el.querySelector<HTMLElement>('[data-cap]')!,
      zone: el.querySelector<HTMLElement>('[data-zone]')!,
      v: 0, target: c.target, muted: false, fb: 0, fbOn: false, drift: 0, driftUntil: 0, held: false, since: 0,
    };
  });

  let playing = false;
  let t = 0; // song seconds
  let score = 0; // ∫ quality dt
  let scored = 0; // seconds counted
  let shown = 1;
  let nextEvent = 0;
  let lastFrame = performance.now();

  // ---------- mix ----------

  const quality = (s: Strip) => {
    if (s.muted) return 0;
    const off = Math.max(0, Math.abs(s.v - s.target) - ZONE);
    return Math.max(0, 1 - off / 0.22);
  };
  const gainOf = (s: Strip) => (s.muted || s.v < 0.03 ? 0 : Math.pow(10, ((s.v - s.target) * DB_RANGE) / 20));

  function render(s: Strip) {
    s.cap.style.bottom = `${s.v * 100}%`;
    s.zone.style.bottom = `${(s.target - ZONE) * 100}%`;
    s.zone.style.height = `${ZONE * 200}%`;
    s.el.classList.toggle('off', quality(s) < 0.999 && !s.muted);
    s.el.classList.toggle('muted', s.muted);
    s.el.classList.toggle('fb', s.fbOn);
    s.el.style.setProperty('--fb', String(s.fb));
  }

  function fixed(s: Strip, what: string) {
    if (!s.since) return;
    const secs = (t - s.since).toFixed(1).replace('.', ',');
    pop(s, `${what} · ${secs} s`);
    s.since = 0;
  }

  function pop(s: Strip, text: string) {
    const r = s.el.getBoundingClientRect();
    const d = desk.getBoundingClientRect();
    const el = document.createElement('span');
    el.className = 'pop';
    el.textContent = text;
    el.style.left = `${r.left - d.left + r.width / 2}px`;
    el.style.top = `${r.top - d.top + r.height * 0.45}px`;
    fx.append(el);
    setTimeout(() => el.remove(), 1300);
  }

  function say(k: string, line: string) {
    kicker.textContent = k;
    bline.textContent = line;
    banner.hidden = false;
    banner.classList.remove('in');
    void banner.offsetWidth;
    banner.classList.add('in');
    clearTimeout((say as unknown as { t?: number }).t);
    (say as unknown as { t?: number }).t = window.setTimeout(() => { banner.hidden = true; }, 3200);
  }

  // ---------- events ----------

  const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
  const calm = () => strips.filter((s) => !s.muted && !s.fbOn && t > s.driftUntil);

  function fire(kind: Kind): boolean {
    const free = calm();
    if (!free.length) return false;
    const s = pick(free);
    switch (kind) {
      case 'wind': {
        s.drift = (Math.random() < 0.5 ? -1 : 1) * (0.07 + Math.random() * 0.05);
        s.driftUntil = t + 7;
        s.since = t;
        say('Afară bate vântul', `Fader-ul de la ${s.c.the} o ia ${s.drift > 0 ? 'în sus' : 'în jos'}.`);
        gust(s);
        return true;
      }
      case 'squirrel': {
        say('Pupitru în aer liber', 'O veveriță tocmai a fugit peste mixer.');
        squirrel();
        return true;
      }
      case 'spill': {
        s.muted = true;
        s.since = t;
        say('Un fan a vărsat o bere', `Pe canalul de ${s.c.label.toLowerCase()}. Scoate-l din mute.`);
        stain(s);
        return true;
      }
      case 'feedback': {
        if (strips.some((x) => x.fbOn)) return false;
        s.fbOn = true;
        s.fb = 0.05;
        s.since = t;
        say('Feedback', `Fluieră pe ${s.c.the}. Apasă EQ pe canalul aprins.`);
        return true;
      }
      case 'request': {
        const up = s.target < 0.62 || (s.target < 0.78 && Math.random() < 0.5);
        s.target = Math.min(0.84, Math.max(0.42, s.target + (up ? 1 : -1) * (0.1 + Math.random() * 0.05)));
        s.since = t;
        say('Din scenă', `${s.c.the[0].toUpperCase()}${s.c.the.slice(1)} mai ${up ? 'tare' : 'încet'}, te rog.`);
        return true;
      }
    }
  }

  function schedule() {
    // Starts gently, gets busier towards the end of the song.
    const k = Math.min(1, t / Math.max(60, audio.duration * 0.85));
    nextEvent = t + 7.5 - 4 * k + Math.random() * 2.5;
  }

  function gust(s: Strip) {
    const r = s.el.getBoundingClientRect();
    const d = desk.getBoundingClientRect();
    for (let i = 0; i < 4; i++) {
      const g = document.createElement('i');
      g.className = 'gust';
      const y = r.top - d.top + r.height * (0.3 + Math.random() * 0.5);
      g.style.top = `${y}px`;
      g.style.width = `${30 + Math.random() * 40}%`;
      g.animate([{ left: '-50%', opacity: 0 }, { opacity: 1 }, { left: '110%', opacity: 0 }], { duration: 900 + i * 180, delay: i * 120, easing: 'ease-in-out' });
      fx.append(g);
      setTimeout(() => g.remove(), 1600 + i * 300);
    }
  }

  function squirrel() {
    const el = document.createElement('div');
    el.className = 'squirrel';
    el.innerHTML = SQUIRREL;
    const ltr = Math.random() < 0.5;
    const d = desk.getBoundingClientRect();
    const y = d.height * (0.35 + Math.random() * 0.35);
    el.style.top = `${y}px`;
    if (!ltr) el.style.transform = 'scaleX(-1)';
    fx.append(el);
    const dur = 1700;
    el.animate(
      ltr ? [{ left: '-4rem' }, { left: '100%' }] : [{ left: '100%' }, { left: '-4rem' }],
      { duration: dur, easing: 'linear', fill: 'forwards' },
    ).finished.then(() => el.remove());
    // Little hops.
    el.querySelector('svg')!.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-6px)' }, { transform: 'translateY(0)' }], { duration: 260, iterations: Infinity });
    // Knock faders as it crosses each strip.
    strips.forEach((s, i) => {
      const at = (ltr ? i + 0.5 : strips.length - i - 0.5) / strips.length;
      setTimeout(() => {
        if (!playing || Math.random() < 0.35) return;
        s.v = Math.min(1, Math.max(0, s.v + (Math.random() < 0.5 ? -1 : 1) * (0.18 + Math.random() * 0.18)));
        s.since = s.since || t;
        audio.click();
      }, dur * at);
    });
  }

  function stain(s: Strip) {
    const r = s.el.getBoundingClientRect();
    const d = desk.getBoundingClientRect();
    const el = document.createElement('i');
    el.className = 'stain';
    const w = r.width * 1.5;
    el.style.width = `${w}px`;
    el.style.height = `${w * 0.8}px`;
    el.style.left = `${r.left - d.left + r.width / 2 - w / 2}px`;
    el.style.top = `${r.top - d.top + r.height * (0.25 + Math.random() * 0.4)}px`;
    fx.append(el);
    s.stain = el;
  }

  // ---------- input ----------

  strips.forEach((s) => {
    const setFrom = (y: number) => {
      const r = s.track.getBoundingClientRect();
      s.v = Math.min(1, Math.max(0, 1 - (y - r.top) / r.height));
      s.drift = 0;
      s.driftUntil = 0;
    };
    s.track.addEventListener('pointerdown', (e) => {
      if (!playing) return;
      s.held = true;
      s.track.setPointerCapture(e.pointerId);
      setFrom(e.clientY);
    });
    s.track.addEventListener('pointermove', (e) => { if (s.held) setFrom(e.clientY); });
    const up = () => {
      if (!s.held) return;
      s.held = false;
      if (quality(s) > 0.999 && !s.muted) fixed(s, 'În zonă');
    };
    s.track.addEventListener('pointerup', up);
    s.track.addEventListener('pointercancel', up);
    s.el.querySelector('[data-mutech]')!.addEventListener('click', () => {
      if (!playing) return;
      s.muted = !s.muted;
      audio.click();
      if (!s.muted) {
        fixed(s, 'Pornit');
        if (s.stain) { const st = s.stain; st.style.opacity = '0'; setTimeout(() => st.remove(), 1300); s.stain = undefined; }
      }
    });
    s.el.querySelector('[data-knob]')!.addEventListener('click', () => {
      if (!playing) return;
      audio.click();
      if (s.fbOn) { s.fbOn = false; s.fb = 0; fixed(s, 'Feedback tăiat'); }
    });
  });

  // ---------- desktop: keyboard and mouse wheel ----------
  // 1–5 or ←/→ pick a channel, ↑/↓ move its fader while held, M mutes, E is the EQ.

  let sel = 0;
  let nudge = 0; // -1, 0, 1 while an arrow is held
  const select = (i: number) => {
    sel = (i + strips.length) % strips.length;
    strips.forEach((s, j) => s.el.classList.toggle('sel', j === sel));
  };
  const move = (s: Strip, dv: number) => {
    s.v = Math.min(1, Math.max(0, s.v + dv));
    s.drift = 0;
    s.driftUntil = 0;
  };
  const settle = (s: Strip) => { if (quality(s) > 0.999 && !s.muted) fixed(s, 'În zonă'); };
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === 'enter' && !playing && (intro.hidden === false || done.hidden === false)) { e.preventDefault(); void begin(); return; }
    if (!playing) return;
    if (/^[1-5]$/.test(k)) select(Number(k) - 1);
    else if (k === 'arrowleft') select(sel - 1);
    else if (k === 'arrowright') select(sel + 1);
    else if (k === 'arrowup' || k === 'arrowdown') nudge = k === 'arrowup' ? 1 : -1;
    else if (k === 'm') (strips[sel].el.querySelector('[data-mutech]') as HTMLElement).click();
    else if (k === 'e') (strips[sel].el.querySelector('[data-knob]') as HTMLElement).click();
    else return;
    e.preventDefault();
  });
  window.addEventListener('keyup', (e) => {
    if ((e.key === 'ArrowUp' && nudge > 0) || (e.key === 'ArrowDown' && nudge < 0)) { nudge = 0; settle(strips[sel]); }
  });
  strips.forEach((s, i) => {
    s.el.addEventListener('pointerdown', () => select(i));
    let wheelEnd = 0;
    s.track.addEventListener('wheel', (e) => {
      if (!playing) return;
      e.preventDefault();
      select(i);
      const px = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      move(s, -px / Math.max(200, s.track.clientHeight * 1.5));
      clearTimeout(wheelEnd);
      wheelEnd = window.setTimeout(() => settle(s), 250);
    }, { passive: false });
  });

  // ---------- loop ----------

  const WORDS: [number, string][] = [[0.93, 'impecabil'], [0.8, 'sună bine'], [0.6, 'se aude ciudat'], [0.35, 'sala strâmbă'], [0, 'sala fluieră']];

  function frame(now: number) {
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    if (playing) {
      t = audio.time();
      if (t >= nextEvent && t < audio.duration - 8) {
        const kinds: Kind[] = ['wind', 'wind', 'squirrel', 'spill', 'feedback', 'request', 'request'];
        if (!fire(pick(kinds))) fire('wind');
        schedule();
      }
      let fbMax = 0;
      if (nudge) move(strips[sel], nudge * 0.55 * dt);
      for (const s of strips) {
        if (!s.held && s.drift && t < s.driftUntil) s.v = Math.min(1, Math.max(0, s.v + s.drift * dt));
        if (s.fbOn) s.fb = Math.min(1, s.fb + dt / 4.5);
        fbMax = Math.max(fbMax, s.fb);
        if (auto) autopilot(s, dt);
        audio.set(s.c.id, gainOf(s));
        render(s);
      }
      audio.feedback(fbMax);
      // The first seconds are the actual soundcheck: bring everyone up, unscored.
      const q = (strips.reduce((a, s) => a + quality(s), 0) / strips.length) * (1 - 0.7 * fbMax);
      if (t > 8) { score += q * dt; scored += dt; }
      shown += (q - shown) * Math.min(1, dt * 3);
      pctEl.textContent = `${Math.round(shown * 100)}%`;
      wordEl.textContent = t < 8 ? 'soundcheck' : WORDS.find(([min]) => shown >= min)![1];
      mixEl.dataset.tone = t >= 8 && shown < 0.6 ? 'bad' : '';
      progress.style.width = `${(t / audio.duration) * 100}%`;
      if (video.readyState >= 2 && Math.abs(video.currentTime - t) > 0.3) video.currentTime = t;
      if (video.paused) void video.play().catch(() => {});
      if (t >= audio.duration - 0.2) finish();
    }
    requestAnimationFrame(frame);
  }

  let autoWait = 0;
  function autopilot(s: Strip, dt: number) {
    autoWait -= dt;
    if (s.muted && autoWait < 0) { (s.el.querySelector('[data-mutech]') as HTMLElement).click(); autoWait = 0.8; }
    if (s.fbOn && s.fb > 0.3) (s.el.querySelector('[data-knob]') as HTMLElement).click();
    if (Math.abs(s.v - s.target) > 0.03) { s.v += Math.sign(s.target - s.v) * Math.min(Math.abs(s.target - s.v), dt * 0.5); s.drift = 0; }
  }

  function finish() {
    playing = false;
    audio.stop();
    video.pause();
    const pct = Math.round((score / Math.max(1, scored)) * 100);
    capture('soundcheck_game_completed', { score_percent: pct });
    $('[data-done-score]').textContent = `${pct}%`;
    $('[data-done-title]').innerHTML = pct >= 90 ? 'Sunet de <em>album</em>' : pct >= 75 ? 'Sala a <em>plecat fericită</em>' : pct >= 55 ? 'S-a auzit <em>trupa</em>' : 'Seară <em>grea</em> la pupitru';
    $('[data-done-line]').textContent = `„Mai mult” s-a auzit ${pct}% cum trebuie. Vântul, veverița și berea n-au avut nicio șansă${pct >= 75 ? '' : ' (aproape)'}.`;
    done.hidden = false;
  }

  async function begin() {
    audio.unlock();
    intro.hidden = true;
    done.hidden = true;
    loading.hidden = false;
    try {
      await audio.load();
    } catch {
      loading.textContent = 'Nu s-a putut încărca piesa. Reîncearcă.';
      return;
    }
    loading.hidden = true;
    fx.replaceChildren();
    for (const s of strips) Object.assign(s, { v: 0, target: s.c.target, muted: false, fb: 0, fbOn: false, drift: 0, driftUntil: 0, held: false, since: 0, stain: undefined });
    strips.forEach(render);
    select(0);
    nudge = 0;
    score = 0;
    scored = 0;
    shown = 0;
    t = 0;
    nextEvent = 14;
    audio.start();
    video.currentTime = 0;
    void video.play().catch(() => {});
    playing = true;
    capture('soundcheck_game_started');
    say('Soundcheck', 'Ridică fiecare canal în zona lui. Trupa începe.');
  }

  $('[data-more]').addEventListener('click', () => $('[data-how]').scrollIntoView({ behavior: 'smooth' }));
  root.querySelectorAll('[data-start], [data-again]').forEach((b) => b.addEventListener('click', () => void begin()));
  muteBtn.addEventListener('click', () => {
    audio.setMuted(!audio.muted);
    muteBtn.textContent = audio.muted ? 'Sunet off' : 'Sunet on';
  });
  document.addEventListener('visibilitychange', () => {
    if (!playing) return;
    if (document.hidden) { audio.suspend(); video.pause(); } else audio.resume();
  });

  strips.forEach(render);
  requestAnimationFrame(frame);
  if (auto) void begin();
}
