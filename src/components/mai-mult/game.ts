// "Mai mult" rhythm game: notes fall in five lanes, one per member, in the
// order they stand on stage. Tap a lane as its note crosses the line. Miss one
// and that member goes quiet until you catch their next note.
import { MEMBER_INFO, type MemberId } from '../../scripts/band';
import { createSongAudio, LANE_IDS } from './audio';
import chart from './chart.json';
import { isDesk } from '../../scripts/device';

const LEAD = 2.0; // seconds a note is visible before the line
const PERFECT = 0.1;
const GOOD = 0.21;
const INPUT_LAG = 0.03; // taps register a bit after the finger lands
const LANE_KEYS = ['D', 'F', 'G', 'J', 'K'];
const KEYS: Record<string, number> = { d: 0, f: 1, g: 2, h: 2, j: 3, k: 4, '1': 0, '2': 1, '3': 2, '4': 3, '5': 4 };

interface Note { t: number; lane: number; state: 0 | 1 | 2 | 3 } // 0 pending, 1 perfect, 2 good, 3 miss

const $ = <T extends Element>(sel: string, root: ParentNode = document) => root.querySelector(sel) as T;
type LogProperties = Record<string, number>;
type PostHogClient = {
  capture: (event: string, properties?: LogProperties) => void;
  logger?: { info: (message: string, properties?: LogProperties) => void };
};
const posthog = () => (window as Window & { posthog?: PostHogClient }).posthog;
const capture = (event: string, properties?: LogProperties) => posthog()?.capture(event, properties);
const logInfo = (message: string, properties: LogProperties) => posthog()?.logger?.info(message, properties);

export function initMaiMult() {
  const desk = isDesk();
  const root = $<HTMLElement>('.mm');
  const canvas = $<HTMLCanvasElement>('[data-canvas]', root);
  const g = canvas.getContext('2d')!;
  const video = $<HTMLVideoElement>('[data-video]', root);
  const intro = $<HTMLElement>('[data-intro]', root);
  const done = $<HTMLElement>('[data-done]', root);
  const loading = $<HTMLElement>('[data-loading]', root);
  const scoreEl = $<HTMLElement>('[data-score]', root);
  const comboEl = $<HTMLElement>('[data-combo]', root);
  const progress = $<HTMLElement>('[data-progress]', root);
  const muteBtn = $<HTMLButtonElement>('[data-mute]', root);
  const audio = createSongAudio();
  const vp = document.querySelector<HTMLMetaElement>('meta[name=viewport]');
  if (vp) vp.content = 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover';
  const autopilot = new URLSearchParams(location.search).has('autopilot');

  const notes: Note[] = (chart.notes as [number, string][])
    .map(([t, id]) => ({ t, lane: LANE_IDS.indexOf(id as MemberId), state: 0 as const }))
    .filter((n) => n.lane >= 0);

  let running = false;
  let score = 0;
  let combo = 0;
  let best = 0;
  let next = 0; // first note that may still be pending
  const out = LANE_IDS.map(() => false);
  const flash = LANE_IDS.map(() => 0);
  const label = LANE_IDS.map(() => ({ text: '', at: -9, bad: false }));
  const hits = LANE_IDS.map(() => ({ ok: 0, all: 0 }));
  let fullBand = 0; // seconds with all five playing
  let lastT = 0;

  let W = 0, H = 0, dpr = 1;
  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
  }
  resize();
  addEventListener('resize', resize);

  const geom = () => {
    const width = Math.min(W * 0.92, 560);
    const x0 = (W - width) / 2;
    const lw = width / LANE_IDS.length;
    const hitY = H - Math.max(120, H * 0.2);
    const topY = Math.max(90, H * 0.14);
    return { x0, lw, hitY, topY };
  };

  function judge(lane: number, now: number) {
    let bestN: Note | null = null;
    for (let i = next; i < notes.length && notes[i].t < now + GOOD; i++) {
      const n = notes[i];
      if (n.lane !== lane || n.state) continue;
      if (Math.abs(n.t - now) <= GOOD && (!bestN || Math.abs(n.t - now) < Math.abs(bestN.t - now))) bestN = n;
    }
    flash[lane] = now;
    if (!bestN) return;
    const perfect = Math.abs(bestN.t - now) <= PERFECT;
    bestN.state = perfect ? 1 : 2;
    combo++;
    best = Math.max(best, combo);
    score += (perfect ? 300 : 120) * Math.min(4, 1 + Math.floor(combo / 16));
    hits[lane].ok++;
    label[lane] = { text: perfect ? 'perfect' : 'bine', at: now, bad: false };
    if (out[lane]) { out[lane] = false; audio.setOn(LANE_IDS[lane], true); }
  }

  function miss(n: Note) {
    n.state = 3;
    combo = 0;
    label[n.lane] = { text: 'ratat', at: n.t, bad: true };
    if (!out[n.lane]) { out[n.lane] = true; audio.setOn(LANE_IDS[n.lane], false); }
  }

  function press(lane: number) {
    if (!running) return;
    judge(lane, audio.time() - INPUT_LAG);
  }

  // no double-tap zoom / scroll / long-press menu while playing
  for (const ev of ['touchstart', 'touchend', 'dblclick', 'gesturestart', 'contextmenu'])
    root.addEventListener(ev, (e) => { if (!(e.target as Element).closest('a,button')) e.preventDefault(); }, { passive: false });

  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    const { x0, lw } = geom();
    const lane = Math.floor((e.clientX - x0) / lw);
    if (lane >= 0 && lane < LANE_IDS.length) press(lane);
  });
  addEventListener('keydown', (e) => {
    if (e.repeat || e.metaKey || e.ctrlKey) return;
    const lane = KEYS[e.key.toLowerCase()];
    if (lane !== undefined) { e.preventDefault(); press(lane); }
  });

  function draw(now: number) {
    const { x0, lw, hitY, topY } = geom();
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    const speed = (hitY - topY) / LEAD;

    for (let l = 0; l < LANE_IDS.length; l++) {
      const x = x0 + l * lw;
      // lane body
      const f = Math.max(0, 1 - (now - flash[l]) / 0.18);
      g.fillStyle = out[l] ? 'rgba(200,69,44,0.10)' : `rgba(236,235,230,${0.035 + f * 0.12})`;
      g.fillRect(x + 1, topY, lw - 2, H - topY);
      g.strokeStyle = 'rgba(236,235,230,0.12)';
      g.lineWidth = 1;
      g.beginPath(); g.moveTo(x + 0.5, topY); g.lineTo(x + 0.5, H); g.stroke();
      if (l === LANE_IDS.length - 1) { g.beginPath(); g.moveTo(x + lw - 0.5, topY); g.lineTo(x + lw - 0.5, H); g.stroke(); }

      // names under the line
      const info = MEMBER_INFO[LANE_IDS[l]];
      g.textAlign = 'center';
      g.fillStyle = out[l] ? '#c8452c' : '#ecebe6';
      let fs = Math.min(26, lw * 0.3);
      g.font = `${fs}px 'Instrument Serif', Georgia, serif`;
      const tw = g.measureText(info.short).width;
      if (tw > lw * 0.88) { fs *= (lw * 0.88) / tw; g.font = `${fs}px 'Instrument Serif', Georgia, serif`; }
      g.fillText(info.short, x + lw / 2, hitY + 34);
      g.fillStyle = out[l] ? 'rgba(200,69,44,0.8)' : '#8a8983';
      g.font = `${Math.min(10, lw * 0.11)}px 'JetBrains Mono', monospace`;
      g.fillText((out[l] ? 'tace' : LANE_ROLE[LANE_IDS[l]]).toUpperCase(), x + lw / 2, hitY + 52);
      if (desk) {
        // the key for this lane, in a small keycap
        const k = LANE_KEYS[l], ky = hitY + 78;
        g.strokeStyle = 'rgba(236,235,230,0.35)';
        g.strokeRect(x + lw / 2 - 11.5, ky - 15.5, 23, 22);
        g.fillStyle = '#ecebe6';
        g.font = `12px 'JetBrains Mono', monospace`;
        g.fillText(k, x + lw / 2, ky);
      }

      // judgement
      const lb = label[l];
      const age = now - lb.at;
      if (age >= 0 && age < 0.5) {
        g.globalAlpha = 1 - age / 0.5;
        g.fillStyle = lb.bad ? '#c8452c' : '#ecebe6';
        g.font = `${Math.min(11, lw * 0.13)}px 'JetBrains Mono', monospace`;
        g.fillText(lb.text.toUpperCase(), x + lw / 2, hitY - 18 - age * 30);
        g.globalAlpha = 1;
      }
    }

    // hit zone: the band where a tap still counts, with a thick white line in the middle
    const zone = GOOD * speed;
    const full = lw * LANE_IDS.length;
    g.fillStyle = 'rgba(236,235,230,0.10)';
    g.fillRect(x0, hitY - zone, full, zone * 2);
    g.fillStyle = 'rgba(236,235,230,0.16)';
    g.fillRect(x0, hitY - PERFECT * speed, full, PERFECT * speed * 2);
    g.fillStyle = '#ffffff';
    g.fillRect(x0, hitY - 3, full, 6);
    // per-lane: light the zone when a note is inside it
    for (let i = next; i < notes.length && notes[i].t < now + GOOD; i++) {
      const n = notes[i];
      if (n.state || Math.abs(n.t - now) > GOOD) continue;
      g.fillStyle = 'rgba(255,255,255,0.22)';
      g.fillRect(x0 + n.lane * lw + 1, hitY - zone, lw - 2, zone * 2);
    }

    // notes
    for (let i = next; i < notes.length; i++) {
      const n = notes[i];
      const dt = n.t - now;
      if (dt > LEAD + 0.1) break;
      if (n.state === 1 || n.state === 2) continue;
      const y = hitY - dt * speed;
      if (y > H + 20) continue;
      const x = x0 + n.lane * lw;
      const h = Math.max(16, lw * 0.2);
      const inZone = !n.state && Math.abs(dt) <= GOOD;
      g.fillStyle = n.state === 3 ? 'rgba(200,69,44,0.55)' : inZone ? '#ffffff' : 'rgba(236,235,230,0.82)';
      g.fillRect(x + lw * 0.08, y - h / 2, lw * 0.84, h);
      if (inZone) { g.strokeStyle = '#c8452c'; g.lineWidth = 2; g.strokeRect(x + lw * 0.08, y - h / 2, lw * 0.84, h); }
    }
  }

  function frame() {
    if (!running) return;
    const now = audio.time();
    while (next < notes.length && notes[next].state) next++;
    if (autopilot) for (let i = next; i < notes.length && notes[i].t <= now; i++) if (!notes[i].state && Math.random() > 0.08) judge(notes[i].lane, now);
    for (let i = next; i < notes.length && notes[i].t < now - GOOD; i++) if (!notes[i].state) miss(notes[i]);
    while (next < notes.length && notes[next].state) next++;

    if (now > 0 && !out.some(Boolean)) fullBand += Math.max(0, now - lastT);
    lastT = now;

    // keep the live video on the song's clock
    if (now > 0 && Math.abs(video.currentTime - now) > 0.25 && video.readyState >= 2) video.currentTime = now;
    if (now > 0 && video.paused) void video.play().catch(() => {});

    scoreEl.textContent = String(score).padStart(6, '0');
    comboEl.textContent = combo >= 4 ? `×${combo}` : '';
    progress.style.transform = `scaleX(${Math.min(1, Math.max(0, now / audio.duration))})`;
    draw(now);
    if (now >= audio.duration - 0.05) { finish(); return; }
    requestAnimationFrame(frame);
  }

  function reset() {
    score = 0; combo = 0; best = 0; next = 0; fullBand = 0; lastT = 0;
    notes.forEach((n) => { n.state = 0; });
    out.fill(false); flash.fill(-9);
    label.forEach((l) => { l.at = -9; });
    hits.forEach((h) => { h.ok = 0; h.all = 0; });
    notes.forEach((n) => hits[n.lane].all++);
  }

  async function begin() {
    audio.unlock();
    intro.hidden = true; done.hidden = true;
    loading.hidden = false;
    loading.textContent = 'Se încarcă trupa…';
    try {
      await audio.load((d, t) => { loading.textContent = `Se încarcă trupa… ${d}/${t}`; });
    } catch {
      loading.textContent = 'Nu s-a putut încărca piesa. Reîncearcă.';
      intro.hidden = false;
      return;
    }
    loading.hidden = true;
    reset();
    video.currentTime = 0;
    video.pause();
    audio.start();
    running = true;
    capture('rhythm_game_started');
    logInfo('rhythm game started', { note_count: notes.length });
    root.classList.add('playing');
    requestAnimationFrame(frame);
  }

  function finish() {
    running = false;
    root.classList.remove('playing');
    audio.stop();
    video.pause();
    const total = notes.length;
    const perfect = notes.filter((n) => n.state === 1).length;
    const good = notes.filter((n) => n.state === 2).length;
    const acc = Math.round(((perfect + good * 0.6) / total) * 100);
    const band = Math.round((fullBand / audio.duration) * 100);
    $('[data-done-score]', done).textContent = String(score);
    $('[data-done-acc]', done).textContent = `${acc}%`;
    $('[data-done-band]', done).textContent = `${band}%`;
    $('[data-done-combo]', done).textContent = String(best);
    $('[data-done-line]', done).textContent =
      acc >= 85 ? 'Poți urca pe scenă cu noi.' :
      acc >= 60 ? 'Ai ținut trupa în picioare. Încă o repetiție și ești gata.' :
      'Trupa s-a cam risipit pe drum. Mai încearcă.';
    const list = $('[data-done-members]', done);
    list.innerHTML = '';
    LANE_IDS.forEach((id, l) => {
      const li = document.createElement('li');
      li.innerHTML = `<span>${MEMBER_INFO[id].short}</span><span>${hits[l].ok}/${hits[l].all}</span>`;
      list.append(li);
    });
    done.hidden = false;
    const completionAttributes = { accuracy_percent: acc, full_band_percent: band, score, best_combo: best };
    capture('rhythm_game_completed', completionAttributes);
    logInfo('rhythm game completed', completionAttributes);
  }

  root.querySelectorAll('[data-start],[data-again]').forEach((b) => b.addEventListener('click', () => void begin()));
  muteBtn.addEventListener('click', () => {
    audio.setMuted(!audio.muted);
    muteBtn.textContent = audio.muted ? 'Sunet off' : 'Sunet on';
  });
  document.addEventListener('visibilitychange', () => {
    if (!running) return;
    if (document.hidden) { audio.suspend(); video.pause(); } else audio.resume();
  });

  // idle: draw empty lanes behind the intro
  draw(-LEAD);
}

const LANE_ROLE: Record<MemberId, string> = {
  gion: 'clape',
  vlad: 'chitară',
  andrei: 'tobe',
  'razvan-r': 'voce',
  'razvan-m': 'bas',
};
