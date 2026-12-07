import { say } from '../../scripts/device';
import { createSongAudio, type Strike } from './audio';
import { BAR_COUNT, CUES, END, IN_KEY, LABEL, LICKS, LYRICS, NAME, OUT_KEY, barAt, barStart, sectionAt, type Chord, type Cue } from './chart';
import { createKeys } from './keys';

const LATE = 0.32; // s after the change a pick still counts (late)
type Result = 'right' | 'late' | 'near' | 'wrong' | 'none';
const VERDICT: Record<Result, string> = {
  right: 'Armonie', late: 'Armonie, puțin târziu', near: 'Merge, dar nu e ăsta', wrong: 'Fals', none: 'Gion a tăcut',
};

interface Play extends Cue { opts: Chord[]; pick: Chord | null; at: number; strike: Strike | null; result: Result | null; sounded: boolean; released: boolean }

const $ = <T extends HTMLElement>(root: ParentNode, s: string) => root.querySelector<T>(s)!;
const shuffle = <T,>(a: T[]) => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const any = <T,>(a: T[]) => a[(Math.random() * a.length) | 0];

function options(cue: Cue): Chord[] {
  if (cue.solo) return shuffle([...LICKS]).slice(0, 3);
  return shuffle([cue.chord, any(IN_KEY.filter((c) => c !== cue.chord)), any(OUT_KEY)]);
}

export function initGame(root: HTMLElement) {
  const audio = createSongAudio();
  const keys = createKeys($(root, '[data-keys]'));
  const video = root.querySelector<HTMLVideoElement>('[data-video]');
  const lane = $<HTMLCanvasElement>(root, '[data-lane]');
  const lg = lane.getContext('2d')!;
  const optBtns = [...root.querySelectorAll<HTMLButtonElement>('[data-opt]')];
  const scoreEl = $(root, '[data-score]');
  const streakEl = $(root, '[data-streak]');
  const sectionEl = $(root, '[data-section]');
  const lyricEl = $(root, '[data-lyric]');
  const verdictEl = $(root, '[data-verdict]');
  const countEl = $(root, '[data-count]');
  const intro = $(root, '[data-intro]');
  const done = $(root, '[data-done]');
  const loading = $(root, '[data-loading]');
  const muteBtn = $<HTMLButtonElement>(root, '[data-mute]');
  const bar = $(root, '[data-progress]');
  const hintEl = $(root, '[data-hint]');
  const params = new URLSearchParams(location.search);
  const autopilot = params.has('autopilot');
  /** ?from=200 starts the song at 200 s (testing). */
  const from = Math.max(0, Number(params.get('from')) || 0);

  let plays: Play[] = [];
  let active = 0;
  let running = false;
  let streak = 0;
  let best = 0;
  let licks = 0;
  let soloStrike: Strike | null = null;
  let raf = 0;
  let verdictTimer = 0;
  let lastSection = '';
  let optsKey = '';

  const judged = () => plays.filter((c) => !c.solo && c.result);
  const graded = () => plays.filter((c) => !c.solo);
  const goodCount = () => plays.filter((c) => c.result === 'right' || c.result === 'late').length;
  const harmony = () => { const n = judged().length; return n ? Math.round((goodCount() / n) * 100) : 100; };

  /** A choice opens one bar before its chord (or when the previous chord starts, if that is shorter). */
  const opensAt = (k: number) => {
    const c = plays[k];
    const prev = plays[k - 1];
    const oneBar = barStart(c.bar - 1);
    return Math.max(prev ? prev.t : 0, oneBar);
  };

  function reset() {
    plays.forEach((c) => c.strike?.stop());
    soloStrike?.stop();
    plays = CUES.filter((c) => c.end > from + 1).map((c) => ({ ...c, opts: options(c), pick: null, at: 0, strike: null, result: null, sounded: false, released: false }));
    active = 0; streak = 0; best = 0; licks = 0; lastSection = ''; optsKey = '';
    scoreEl.textContent = '100'; streakEl.textContent = '';
    verdictEl.textContent = ''; lyricEl.textContent = '';
    keys.release();
    showOptions(0);
  }

  function showOptions(t: number) {
    const cue = plays[active];
    const open = !!cue && t >= opensAt(active) - 0.05;
    const key = `${active}:${open}:${cue?.pick ?? ''}`;
    if (key === optsKey) return;
    optsKey = key;
    root.classList.toggle('is-solo', !!cue?.solo && open);
    optBtns.forEach((b, i) => {
      const c = open ? cue.opts[i] : undefined;
      b.disabled = !c;
      b.dataset.chord = c ?? '';
      $(b, '[data-label]').textContent = c ? LABEL[c] : '·';
      $(b, '[data-name]').textContent = c ? NAME[c] : 'ascultă';
      b.classList.toggle('is-picked', !!c && cue.pick === c);
    });
    hintEl.textContent = cue?.solo && open ? say('Solo: atinge orice frază', 'Solo: 1 2 3, orice frază') : say('Atinge acordul', 'Click sau tastele 1 2 3');
  }

  function pick(i: number) {
    if (!running) return;
    const t = audio.time();
    const cue = plays[active];
    if (!cue || t < opensAt(active) - 0.05) return;
    const c = cue.opts[i];
    if (!c) return;
    if (cue.solo) return solo(c, t);
    if (cue.result || cue.pick === c) return;
    cue.strike?.stop();
    cue.pick = c;
    cue.at = t;
    cue.strike = audio.chord(c, cue.t, cue.end - cue.t);
    if (t >= cue.t) { cue.sounded = true; keys.play(c, c === cue.chord, t - cue.t); }
    optsKey = '';
  }

  // solo: a phrase on the next half beat, cutting the previous one
  function solo(c: Chord, t: number) {
    const b = barAt(t);
    const beat = (barStart(b + 1) - barStart(b)) / 4;
    const half = beat / 2;
    const at = barStart(b) + Math.ceil((t - barStart(b)) / half) * half;
    soloStrike?.stop(audio.at(at));
    soloStrike = audio.chord(c, at, Math.min(beat * 4, plays[active].end - at));
    keys.play(c, true);
    licks++;
    flash(`Solo · ${licks}`, 'right');
  }

  function flash(text: string, cls: string) {
    verdictEl.textContent = text;
    verdictEl.className = `verdict vk-mono is-${cls}`;
    clearTimeout(verdictTimer);
    verdictTimer = window.setTimeout(() => { verdictEl.textContent = ''; }, 1400);
  }

  function resolve(cue: Play) {
    if (cue.solo) { cue.result = 'right'; return; }
    let r: Result;
    if (!cue.pick) r = 'none';
    else if (cue.pick === cue.chord) r = cue.at > cue.t + 0.08 ? 'late' : 'right';
    else r = IN_KEY.includes(cue.pick) ? 'near' : 'wrong';
    cue.result = r;
    if (r === 'right' || r === 'late') { streak++; best = Math.max(best, streak); } else streak = 0;
    scoreEl.textContent = String(harmony());
    streakEl.textContent = streak >= 4 ? `${streak} la rând` : '';
    flash(VERDICT[r], r);
  }

  function tick() {
    raf = requestAnimationFrame(tick);
    if (!running) return;
    const t = audio.time();
    bar.style.transform = `scaleX(${Math.min(1, t / END)})`;
    // keep the band video on the audio clock
    if (video && !video.paused && Math.abs(video.currentTime - t) > 0.2 && t > 0) video.currentTime = t;
    // the keys light up when a picked chord actually sounds
    plays.forEach((cue, k) => {
      if (cue.pick && !cue.sounded && t >= cue.t) { cue.sounded = true; keys.play(cue.pick, cue.pick === cue.chord); }
      if (cue.sounded && !cue.released && t >= cue.end) { cue.released = true; if (!plays[k + 1]?.pick) keys.release(); }
    });
    if (autopilot) {
      const cue = plays[active];
      if (cue && !cue.solo && !cue.pick && t > cue.t - 0.7) pick(cue.opts.indexOf(cue.chord));
      if (cue?.solo && t > cue.t && Math.random() < 0.012) pick((Math.random() * 3) | 0);
    }
    while (plays[active] && t > (plays[active].solo ? plays[active].end - 0.3 : plays[active].t + LATE)) {
      resolve(plays[active]);
      active++;
      optsKey = '';
    }
    showOptions(t);
    const curBar = barAt(Math.max(0, t));
    const sec = sectionAt(curBar);
    if (sec !== lastSection) { lastSection = sec; sectionEl.textContent = sec; }
    lyricEl.textContent = LYRICS[curBar] || '';
    // countdown: beats left until the next change, shown in its last bar
    const next = plays[active];
    if (next && !next.solo) {
      const beat = (barStart(next.bar) - barStart(next.bar - 1)) / 4;
      const left = Math.ceil((next.t - t) / beat);
      countEl.dataset.left = String(left >= 1 && left <= 4 ? left : 0);
    } else countEl.dataset.left = '0';
    drawLane(t);
    keys.frame();
    if (t >= END) finish();
  }

  // ---------- the lane: chords sliding past a playhead ----------
  function drawLane(t: number) {
    const r = lane.getBoundingClientRect();
    const dpr = Math.min(2, devicePixelRatio || 1);
    const W = Math.round(r.width * dpr), H = Math.round(r.height * dpr);
    if (!W || !H) return;
    if (lane.width !== W || lane.height !== H) { lane.width = W; lane.height = H; }
    const g = lg;
    g.clearRect(0, 0, W, H);
    const head = W * 0.2;
    const span = r.width > 700 ? 14 : r.width > 420 ? 10 : 8; // seconds visible
    const pps = W / span;
    const x = (s: number) => head + (s - t) * pps;
    const y0 = H * 0.2, h = H * 0.64;
    const fs = Math.round(Math.min(h * 0.42, 46 * dpr));
    g.textBaseline = 'middle';
    // bar lines
    for (let b = Math.max(0, barAt(t - head / pps)); b < BAR_COUNT; b++) {
      const a = x(barStart(b));
      if (a > W) break;
      g.fillStyle = '#2a2a27';
      g.fillRect(a, y0 + h * 0.8, dpr, h * 0.2);
    }
    plays.forEach((cue, k) => {
      const a = x(cue.t), e = x(cue.end);
      if (e < 0 || a > W) return;
      const isActive = k === active;
      g.fillStyle = '#3a3a36';
      g.fillRect(a, y0, dpr, h);
      if (cue.solo) {
        g.fillStyle = 'rgba(200, 69, 44, 0.12)';
        g.fillRect(a, y0, e - a, h);
      }
      if (isActive && !cue.solo) {
        g.strokeStyle = '#c8452c';
        g.lineWidth = 1.5 * dpr;
        g.strokeRect(a + 2 * dpr, y0 + 2 * dpr, Math.min(e - a, pps * 2.2) - 4 * dpr, h - 4 * dpr);
      }
      let text = '', col = '#8a8983';
      if (cue.solo) { text = 'Solo'; col = '#c8452c'; }
      else if (cue.pick) {
        const ok = cue.pick === cue.chord;
        text = LABEL[cue.pick];
        // white until judged, so the lane doesn't give the answer away
        col = !cue.result || ok ? '#ecebe6' : IN_KEY.includes(cue.pick) ? '#8a8983' : '#c8452c';
      } else if (cue.result === 'none') { text = '—'; col = '#4a4a45'; }
      else if (isActive) { text = '?'; col = '#c8452c'; }
      if (text) {
        g.fillStyle = col;
        g.font = `${Math.min(fs, Math.round((e - a) * 0.36))}px "Instrument Serif", Georgia, serif`;
        g.textAlign = 'left';
        g.fillText(text, (cue.solo ? Math.max(a, head) : a) + 10 * dpr, y0 + h * 0.45);
      }
      if (cue.result && !cue.solo && cue.result !== 'right') {
        g.fillStyle = cue.result === 'late' ? '#8a8983' : '#c8452c';
        g.fillRect(a + 10 * dpr, y0 + h * 0.72, 28 * dpr, 2 * dpr);
      }
    });
    // section names over their first bar
    let prevSec = '';
    for (let b = 0; b < BAR_COUNT; b++) {
      const sec = sectionAt(b);
      if (sec === prevSec) continue;
      prevSec = sec;
      const a = x(barStart(b));
      if (a < -200 || a > W) continue;
      g.fillStyle = '#8a8983';
      g.font = `${Math.round(10.5 * dpr)}px "JetBrains Mono", monospace`;
      g.textAlign = 'left';
      g.fillText(sec.toUpperCase(), a + 4 * dpr, y0 - 9 * dpr);
    }
    g.fillStyle = '#ecebe6';
    g.fillRect(head - dpr, y0 - 4 * dpr, 2 * dpr, h + 8 * dpr);
  }

  // ---------- flow ----------
  async function start() {
    audio.unlock();
    intro.hidden = true;
    done.hidden = true;
    loading.hidden = false;
    loading.textContent = 'Se încarcă piesa…';
    try {
      await audio.load((d, n) => { loading.textContent = `Se încarcă piesa… ${Math.round((d / n) * 100)}%`; });
    } catch {
      loading.textContent = 'Nu am putut încărca piesa. Reîncarcă pagina.';
      return;
    }
    loading.hidden = true;
    reset();
    audio.start(from);
    if (video) { video.currentTime = from; void video.play().catch(() => {}); }
    running = true;
    root.classList.add('is-playing');
    cancelAnimationFrame(raf);
    tick();
  }

  function finish() {
    if (!running) return;
    running = false;
    root.classList.remove('is-playing');
    while (plays[active]) { resolve(plays[active]); active++; }
    audio.stop();
    video?.pause();
    keys.release();
    const pct = harmony();
    $(done, '[data-done-score]').textContent = `${pct}%`;
    $(done, '[data-done-right]').textContent = `${goodCount() - plays.filter((c) => c.solo).length}/${graded().length}`;
    $(done, '[data-done-streak]').textContent = String(best);
    $(done, '[data-done-solo]').textContent = String(licks);
    $(done, '[data-done-line]').textContent =
      pct >= 90 ? 'Gion și-a găsit locul în piesă. Re, Mi, Sol, La: patru acorduri și mult aer între ele.'
      : pct >= 65 ? 'Aproape. Băieții au ridicat o sprânceană de câteva ori, dar Gion a prins firul.'
      : pct >= 35 ? 'Gion are curaj, armonia încă nu. Ascultă basul: el îți spune acordul.'
      : 'Piesa se învârte în patru acorduri. Mai încearcă: primul e Re și ține mult.';
    done.hidden = false;
    done.scrollTop = 0;
  }

  // ---------- input ----------
  optBtns.forEach((b, i) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); pick(i); }));
  optBtns.forEach((b, i) => b.addEventListener('click', (e) => { if (e.detail === 0) pick(i); }));
  addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const map: Record<string, number> = { Digit1: 0, Digit2: 1, Digit3: 2, Numpad1: 0, Numpad2: 1, Numpad3: 2, ArrowLeft: 0, ArrowDown: 1, ArrowRight: 2 };
    if (running && e.code in map) { e.preventDefault(); pick(map[e.code]); return; }
    if (!running && (e.code === 'Space' || e.code === 'Enter') && !intro.hidden) { e.preventDefault(); void start(); }
  });
  $(root, '[data-start]').addEventListener('click', () => void start());
  root.addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('[data-again]')) void start();
  });
  muteBtn.addEventListener('click', () => {
    audio.setMuted(!audio.muted);
    muteBtn.textContent = audio.muted ? 'Sunet off' : 'Sunet on';
  });
  document.addEventListener('visibilitychange', () => {
    if (!running) return;
    if (document.hidden) { audio.suspend(); video?.pause(); } else { audio.resume(); void video?.play().catch(() => {}); }
  });
  reset();
  keys.frame();
  addEventListener('resize', () => keys.frame());
  if (autopilot) void start();
}
