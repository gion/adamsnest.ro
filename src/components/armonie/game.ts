import { say } from '../../scripts/device';
import { createSongAudio, type Strike } from './audio';
import { BARS, END, FIRST_CUE, IN_KEY, LABEL, LYRICS, OUT_KEY, sectionAt, type Bar, type Chord } from './chart';
import { createKeys } from './keys';

const LATE = 0.32; // s after the downbeat a pick still counts (late)
const POINTS = { right: 100, late: 60, near: 20, wrong: 0, none: 0 };
type Result = keyof typeof POINTS;
const VERDICT: Record<Result, string> = {
  right: 'Armonie', late: 'Armonie, puțin târziu', near: 'Merge, dar nu e ăsta', wrong: 'Fals', none: 'Gion a tăcut',
};

interface Cue extends Bar { opts: Chord[]; pick: Chord | null; at: number; strike: Strike | null; result: Result | null; sounded: boolean; released: boolean }

const $ = <T extends HTMLElement>(root: ParentNode, s: string) => root.querySelector<T>(s)!;
const shuffle = <T,>(a: T[]) => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const any = <T,>(a: T[]) => a[(Math.random() * a.length) | 0];

function options(right: Chord): Chord[] {
  const near = any(IN_KEY.filter((c) => c !== right));
  const far = any(OUT_KEY);
  return shuffle([right, near, far]);
}

export function initGame(root: HTMLElement) {
  const audio = createSongAudio();
  const keys = createKeys($(root, '[data-keys]'));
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
  const autopilot = new URLSearchParams(location.search).has('autopilot');

  let cues: Cue[] = [];
  let active = 0;
  let running = false;
  let streak = 0;
  let best = 0;
  let raf = 0;
  let verdictTimer = 0;
  let lastSection = '';

  const resolved = () => cues.filter((c) => c.result);
  const goodCount = () => cues.filter((c) => c.result === 'right' || c.result === 'late').length;
  const harmony = () => { const n = resolved().length; return n ? Math.round((goodCount() / n) * 100) : 100; };

  function reset() {
    cues.forEach((c) => c.strike?.stop());
    cues = BARS.filter((b) => b.i >= FIRST_CUE).map((b) => ({ ...b, opts: options(b.chord), pick: null, at: 0, strike: null, result: null, sounded: false, released: false }));
    active = 0; streak = 0; best = 0; lastSection = '';
    scoreEl.textContent = '100'; streakEl.textContent = '';
    verdictEl.textContent = ''; lyricEl.textContent = '';
    keys.release();
    showOptions();
  }

  function showOptions() {
    const cue = cues[active];
    optBtns.forEach((b, i) => {
      const c = cue?.opts[i];
      b.disabled = !c;
      b.dataset.chord = c ?? '';
      $(b, '[data-label]').textContent = c ? LABEL[c] : '·';
      $(b, '[data-name]').textContent = c ?? '';
      b.classList.toggle('is-picked', !!c && cue.pick === c);
    });
  }

  function pick(i: number) {
    if (!running) return;
    const cue = cues[active];
    const c = cue?.opts[i];
    if (!cue || !c || cue.result) return;
    const t = audio.time();
    if (t < cue.t - (cue.t - prevStart(active)) - 0.05) return; // not open yet
    if (cue.pick === c) return;
    cue.strike?.stop();
    cue.pick = c;
    cue.at = t;
    cue.strike = audio.chord(c, cue.t, cue.end - cue.t);
    if (t >= cue.t) { cue.sounded = true; keys.play(c, IN_KEY.includes(c) && c === cue.chord, t - cue.t); }
    optBtns.forEach((b) => b.classList.toggle('is-picked', b.dataset.chord === c));
  }

  const prevStart = (k: number) => (k > 0 ? cues[k - 1].t : BARS[FIRST_CUE - 1].t);

  function resolve(cue: Cue) {
    let r: Result;
    if (!cue.pick) r = 'none';
    else if (cue.pick === cue.chord) r = cue.at > cue.t + 0.08 ? 'late' : 'right';
    else r = IN_KEY.includes(cue.pick) ? 'near' : 'wrong';
    cue.result = r;
    if (r === 'right' || r === 'late') { streak++; best = Math.max(best, streak); } else streak = 0;
    scoreEl.textContent = String(harmony());
    streakEl.textContent = streak >= 4 ? `${streak} la rând` : '';
    verdictEl.textContent = VERDICT[r];
    verdictEl.className = `verdict vk-mono is-${r}`;
    clearTimeout(verdictTimer);
    verdictTimer = window.setTimeout(() => { verdictEl.textContent = ''; }, 1400);
  }

  function tick() {
    raf = requestAnimationFrame(tick);
    if (!running) return;
    const t = audio.time();
    bar.style.transform = `scaleX(${Math.min(1, t / END)})`;
    // downbeats: light the keys when a picked chord actually sounds
    cues.forEach((cue, k) => {
      if (cue.pick && !cue.sounded && t >= cue.t) { cue.sounded = true; keys.play(cue.pick, cue.pick === cue.chord); }
      if (cue.sounded && !cue.released && t >= cue.end) { cue.released = true; if (!cues[k + 1]?.pick) keys.release(); }
    });
    if (autopilot) {
      const cue = cues[active];
      if (cue && !cue.pick && t > cue.t - 0.7) pick(cue.opts.indexOf(cue.chord));
    }
    while (cues[active] && t > cues[active].t + LATE) {
      resolve(cues[active]);
      active++;
      showOptions();
    }
    // section / lyric under the current bar
    const cur = BARS.find((b) => t >= b.t && t < b.end);
    const sec = cur ? sectionAt(cur.i) : 'Intro';
    if (sec !== lastSection) { lastSection = sec; sectionEl.textContent = sec; }
    const next = cues[active];
    lyricEl.textContent = (cur && LYRICS[cur.i]) || '';
    // countdown: beats left until the next chord
    if (next) {
      const beat = (next.t - prevStart(active)) / 4;
      const left = Math.ceil((next.t - t) / beat);
      countEl.dataset.left = String(Math.max(0, Math.min(4, left)));
    } else countEl.dataset.left = '0';
    drawLane(t);
    keys.frame();
    if (t >= END) finish();
  }

  // ---------- the lane: bars sliding past a playhead ----------
  function drawLane(t: number) {
    const r = lane.getBoundingClientRect();
    const dpr = Math.min(2, devicePixelRatio || 1);
    const W = Math.round(r.width * dpr), H = Math.round(r.height * dpr);
    if (!W || !H) return;
    if (lane.width !== W || lane.height !== H) { lane.width = W; lane.height = H; }
    const g = lg;
    g.clearRect(0, 0, W, H);
    const head = W * 0.22;
    const span = r.width > 700 ? 11 : r.width > 420 ? 8 : 6; // seconds visible
    const pps = W / span;
    const x = (s: number) => head + (s - t) * pps;
    const y0 = H * 0.16, h = H * 0.68;
    const fs = Math.round(Math.min(h * 0.42, 46 * dpr));
    g.textBaseline = 'middle';
    for (const b of BARS) {
      const a = x(b.t), e = x(b.end);
      if (e < 0 || a > W) continue;
      const cue = cues.find((c) => c.i === b.i);
      const isActive = cue && cue === cues[active];
      // beat ticks
      g.fillStyle = '#2a2a27';
      for (let k = 1; k < 4; k++) g.fillRect(a + ((e - a) * k) / 4, y0 + h * 0.82, dpr, h * 0.18);
      g.fillStyle = '#3a3a36';
      g.fillRect(a, y0, dpr, h);
      if (isActive) {
        g.strokeStyle = '#c8452c';
        g.lineWidth = 1.5 * dpr;
        g.strokeRect(a + 2 * dpr, y0 + 2 * dpr, e - a - 4 * dpr, h - 4 * dpr);
      }
      let text = '', col = '#8a8983';
      if (!cue) { text = ''; }
      else if (cue.pick) {
        text = LABEL[cue.pick];
        const ok = cue.pick === cue.chord;
        // white until it is judged, so the lane doesn't give the answer away
        col = !cue.result || ok ? '#ecebe6' : IN_KEY.includes(cue.pick) ? '#8a8983' : '#c8452c';
      } else if (cue.result === 'none') { text = '—'; col = '#4a4a45'; }
      else if (isActive) { text = '?'; col = '#c8452c'; }
      if (text) {
        g.fillStyle = col;
        g.font = `${Math.min(fs, Math.round((e - a) * 0.36))}px "Instrument Serif", Georgia, serif`;
        g.textAlign = 'left';
        g.fillText(text, a + 10 * dpr, y0 + h * 0.45);
      }
      if (cue?.result && cue.result !== 'right') {
        g.fillStyle = cue.result === 'late' ? '#8a8983' : '#c8452c';
        g.fillRect(a + 10 * dpr, y0 + h * 0.72, Math.min(e - a - 20 * dpr, 28 * dpr), 2 * dpr);
      }
      // section name over its first bar
      const sec = sectionAt(b.i);
      if (b.i === 0 || sectionAt(b.i - 1) !== sec) {
        g.fillStyle = '#8a8983';
        g.font = `${Math.round(10.5 * dpr)}px "JetBrains Mono", monospace`;
        g.textAlign = 'left';
        g.fillText(sec.toUpperCase(), a + 4 * dpr, y0 - 9 * dpr);
      }
    }
    // playhead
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
    audio.start();
    running = true;
    root.classList.add('is-playing');
    cancelAnimationFrame(raf);
    tick();
  }

  function finish() {
    if (!running) return;
    running = false;
    root.classList.remove('is-playing');
    while (cues[active]) { resolve(cues[active]); active++; }
    audio.stop();
    keys.release();
    const pct = harmony();
    const good = goodCount();
    $(done, '[data-done-score]').textContent = `${pct}%`;
    $(done, '[data-done-right]').textContent = `${good}/${cues.length}`;
    $(done, '[data-done-streak]').textContent = String(best);
    $(done, '[data-done-line]').textContent =
      pct >= 90 ? 'Gion a găsit armonia. La, Do, Fa, Re: așa merge „Viktoria”, și așa o cântă și pe 13 decembrie.'
      : pct >= 65 ? 'Aproape. Trupa a zâmbit de câteva ori, dar Gion a prins firul. Încă o repetiție și e gata.'
      : pct >= 35 ? 'Gion are curaj, armonia încă nu. Ascultă basul: el îți spune acordul.'
      : 'Vlad s-a uitat lung spre clape. Mai încearcă: piesa se învârte în patru acorduri.';
    done.hidden = false;
    done.scrollTop = 0;
  }

  // ---------- input ----------
  optBtns.forEach((b, i) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); pick(i); }));
  optBtns.forEach((b, i) => b.addEventListener('click', (e) => { if (e.detail === 0) pick(i); }));
  addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const map: Record<string, number> = { Digit1: 0, Digit2: 1, Digit3: 2, Numpad1: 0, Numpad2: 1, Numpad3: 2, ArrowLeft: 0, ArrowDown: 1, ArrowRight: 2, KeyJ: 0, KeyK: 1, KeyL: 2 };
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
    if (document.hidden) audio.suspend(); else audio.resume();
  });
  $(root, '[data-hint]').textContent = say('Atinge acordul', 'Click sau tastele 1 2 3');
  reset();
  keys.frame();
  addEventListener('resize', () => keys.frame());
  if (autopilot) void start();
}
