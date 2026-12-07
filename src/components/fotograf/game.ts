import { u } from '../../scripts/url';
import { isDesk } from '../../scripts/device';
import { ALBUM, BAD, NAMES, ROLL, pickScenes, type Bad, type Scene } from './scenes';

// Calm window (everyone ready) per shot: gets shorter as the album fills.
const CALM = [0.95, 0.8, 0.68, 0.58, 0.5];
// How long the band fidgets between calm windows.
const BUSY: [number, number][] = [[1.4, 2.6], [1.5, 2.8], [1.6, 3.0], [1.6, 3.2], [1.7, 3.4]];
const GRACE = 0.07; // s: a face that turned bad this recently still counts as ready

interface FaceState { bad: Bad | null; until: number; since: number; el: HTMLElement; img: HTMLElement; box: HTMLElement; label: HTMLElement }
interface Shot { scene: Scene; url: string }

const $ = <T extends HTMLElement>(root: ParentNode, s: string) => root.querySelector<T>(s)!;
const track = (event: string, properties?: Record<string, number | boolean>) =>
  (window as Window & { posthog?: { capture: (event: string, properties?: Record<string, number | boolean>) => void } }).posthog?.capture(event, properties);
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pickBad = (): Bad => {
  const total = BAD.reduce((s, b) => s + b.weight, 0);
  let r = Math.random() * total;
  for (const b of BAD) if ((r -= b.weight) <= 0) return b;
  return BAD[0];
};

export function initGame(root: HTMLElement) {
  const vf = $(root, '[data-vf]');
  const photo = $<HTMLImageElement>(root, '[data-photo]');
  const layer = $(root, '[data-faces]');
  const flash = $(root, '[data-flash]');
  const verdict = $(root, '[data-verdict]');
  const shutter = $<HTMLButtonElement>(root, '[data-shutter]');
  const framesEl = $(root, '[data-frames]');
  const sceneEl = $(root, '[data-scene]');
  const strip = $(root, '[data-strip]');
  const intro = $(root, '[data-intro]');
  const done = $(root, '[data-done]');
  const muteBtn = $<HTMLButtonElement>(root, '[data-mute]');
  const autopilot = new URLSearchParams(location.search).has('autopilot');

  let scenes: Scene[] = [];
  let idx = 0;
  let frames = ROLL;
  let album: Shot[] = [];
  let rejects: string[] = [];
  let faces: FaceState[] = [];
  let geom = { s: 1, ox: 0, oy: 0, w: 0, h: 0 };
  let phase: 'busy' | 'calm' = 'busy';
  let phaseEnd = 0;
  let running = false;
  let frozen = false;
  let t0 = 0;
  let startedAt = 0;
  let muted = false;
  let ac: AudioContext | null = null;
  const now = () => (performance.now() - t0) / 1000;

  // ---------- music: Viktoria, soft; muffled while someone isn't ready ----------
  let music: { el: HTMLAudioElement; lp: BiquadFilterNode; gain: GainNode } | null = null;
  const MUSIC_VOL = 0.55;
  function musicStart() {
    try {
      ac ??= new AudioContext();
      if (ac.state === 'suspended') void ac.resume();
      if (!music) {
        const el = new Audio(u('/audio/viktoria.mp3'));
        el.loop = true;
        el.preload = 'auto';
        el.setAttribute('playsinline', '');
        const src = ac.createMediaElementSource(el);
        const lp = ac.createBiquadFilter();
        lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = 0.5;
        const gain = ac.createGain();
        gain.gain.value = muted ? 0 : MUSIC_VOL;
        src.connect(lp).connect(gain).connect(ac.destination);
        music = { el, lp, gain };
      }
      void music.el.play().catch(() => {});
    } catch { /* no audio, no problem */ }
  }
  let lastReady: boolean | null = null;
  function musicReady(ready: boolean) {
    if (!music || !ac || ready === lastReady) return;
    lastReady = ready;
    music.lp.frequency.setTargetAtTime(ready ? 16000 : 900, ac.currentTime, ready ? 0.05 : 0.12);
  }

  // ---------- layout ----------
  function layout() {
    const sc = scenes[idx];
    if (!sc) return;
    // fit the viewfinder (scene aspect) inside its slot
    const slot = vf.parentElement!;
    const aw = slot.clientWidth, ah = slot.clientHeight;
    const w = Math.round(Math.min(aw, ah * sc.aspect)), h = Math.round(w / sc.aspect);
    vf.style.width = `${w}px`; vf.style.height = `${h}px`;
    const F = sc.focus;
    let s = Math.min(w / F.w, h / F.h);
    s = Math.max(s, w / sc.w, h / sc.h);
    let ox = w / 2 - (F.x + F.w / 2) * s;
    let oy = h / 2 - (F.y + F.h / 2) * s;
    ox = Math.min(0, Math.max(w - sc.w * s, ox));
    oy = Math.min(0, Math.max(h - sc.h * s, oy));
    geom = { s, ox, oy, w, h };
    Object.assign(photo.style, { width: `${sc.w * s}px`, height: `${sc.h * s}px`, transform: `translate(${ox}px, ${oy}px)` });
    sc.faces.forEach((f, i) => {
      const st = faces[i];
      if (!st) return;
      const R = f.r * s * 1.45; // patch radius: head + a bit of shoulders
      const cx = ox + f.x * s, cy = oy + f.y * s;
      Object.assign(st.el.style, { left: `${cx - R}px`, top: `${cy - R}px`, width: `${2 * R}px`, height: `${2 * R}px` });
      Object.assign(st.img.style, {
        backgroundImage: `url(${u(sc.src)})`,
        backgroundSize: `${sc.w * s}px ${sc.h * s}px`,
        backgroundPosition: `${-(cx - R - ox)}px ${-(cy - R - oy)}px`,
      });
      const B = Math.max(18, f.r * s * 1.25);
      st.box.classList.toggle('edge-l', cx < w * 0.25);
      st.box.classList.toggle('edge-r', cx > w * 0.75);
      Object.assign(st.box.style, { left: `${cx - B}px`, top: `${cy - B * 1.1}px`, width: `${2 * B}px`, height: `${2.2 * B}px` });
    });
  }

  function buildScene() {
    const sc = scenes[idx];
    photo.src = u(sc.src);
    layer.textContent = '';
    faces = sc.faces.map((f) => {
      const el = document.createElement('div');
      el.className = 'face';
      const img = document.createElement('div');
      img.className = 'face__img';
      el.append(img);
      const box = document.createElement('div');
      box.className = 'af';
      const label = document.createElement('span');
      label.className = 'af__label';
      label.textContent = NAMES[f.who];
      box.append(label);
      layer.append(el, box);
      return { bad: null, until: 0, since: 0, el, img, box, label };
    });
    sceneEl.textContent = `${String(idx + 1).padStart(2, '0')}/${String(ALBUM).padStart(2, '0')} · ${sc.title}`;
    layout();
    startBusy(now() + 0.3);
  }

  // ---------- the band fidgets ----------
  function setFace(st: FaceState, bad: Bad | null, t: number, dur: number) {
    st.bad = bad;
    st.since = t;
    st.until = t + dur;
    st.el.dataset.fx = bad ? bad.id : '';
    st.box.classList.toggle('is-bad', !!bad);
    const who = NAMES[scenes[idx].faces[faces.indexOf(st)].who];
    st.label.textContent = bad ? `${who} · ${bad.label}` : who;
  }

  function startBusy(t: number) {
    phase = 'busy';
    const [a, b] = BUSY[Math.min(idx, BUSY.length - 1)];
    phaseEnd = t + rand(a, b);
    const st = faces[Math.floor(Math.random() * faces.length)];
    const bad = pickBad();
    setFace(st, bad, t, rand(bad.min, bad.max));
  }

  function startCalm(t: number) {
    phase = 'calm';
    phaseEnd = t + CALM[Math.min(idx, CALM.length - 1)] * rand(0.85, 1.15);
    for (const st of faces) if (st.bad) setFace(st, null, t, 0);
  }

  function tick() {
    if (!running) return;
    requestAnimationFrame(tick);
    if (frozen) return;
    const t = now();
    if (phase === 'calm') {
      if (t >= phaseEnd) startBusy(t);
    } else {
      for (const st of faces) {
        if (t < st.until) continue;
        // group shots: each face flips on its own; portraits keep one face busy
        if (st.bad || Math.random() < 0.5) setFace(st, null, t, rand(0.25, 0.8));
        else { const b = pickBad(); setFace(st, b, t, rand(b.min, b.max)); }
      }
      if (t >= phaseEnd && faces.every((s) => !s.bad || t >= s.until - 0.05)) startCalm(t);
      else if (!faces.some((s) => s.bad)) {
        // never leave a gap outside the calm window
        const st = faces[Math.floor(Math.random() * faces.length)];
        const b = pickBad();
        setFace(st, b, t, rand(b.min, b.max));
      }
    }
    const ready = faces.every((s) => !s.bad);
    root.classList.toggle('all-ready', ready);
    musicReady(ready);
    if (autopilot && phase === 'calm' && t - (phaseEnd - CALM[Math.min(idx, 4)]) > 0.25 && Math.random() < 0.08) shoot();
  }

  // ---------- shutter ----------
  function sound() {
    if (muted) return;
    try {
      ac ??= new AudioContext();
      if (ac.state === 'suspended') void ac.resume();
      const click = (at: number, f: number, g: number) => {
        const len = Math.floor(ac!.sampleRate * 0.035);
        const buf = ac!.createBuffer(1, len, ac!.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4);
        const src = ac!.createBufferSource();
        src.buffer = buf;
        const bp = ac!.createBiquadFilter();
        bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 0.9;
        const gain = ac!.createGain(); gain.gain.value = g;
        src.connect(bp).connect(gain).connect(ac!.destination);
        src.start(ac!.currentTime + at);
      };
      click(0, 2400, 0.9);
      click(0.055, 1500, 0.7);
    } catch { /* no audio, no problem */ }
  }

  function capture(sc: Scene): string {
    const c = document.createElement('canvas');
    const W = 800, H = Math.round(W * geom.h / geom.w);
    c.width = W; c.height = H;
    const g = c.getContext('2d')!;
    g.drawImage(photo, -geom.ox / geom.s, -geom.oy / geom.s, geom.w / geom.s, geom.h / geom.s, 0, 0, W, H);
    void sc;
    return c.toDataURL('image/jpeg', 0.85);
  }

  function shoot() {
    if (!running || frozen || frames <= 0) return;
    const t = now();
    sound();
    navigator.vibrate?.(12);
    frames--;
    framesEl.textContent = String(frames).padStart(2, '0');
    const bad = faces
      .map((st, i) => ({ st, f: scenes[idx].faces[i] }))
      .filter(({ st }) => st.bad && t - st.since > GRACE);
    frozen = true;
    flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go');
    const sc = scenes[idx];
    if (!bad.length) {
      const shot = { scene: sc, url: capture(sc) };
      album.push(shot);
      const slot = strip.children[album.length - 1] as HTMLElement;
      slot.style.backgroundImage = `url(${shot.url})`;
      slot.classList.add('is-full');
      showVerdict('Perfectă.', album.length < ALBUM ? `${album.length} din ${ALBUM} în album` : 'Albumul e gata', true);
      setTimeout(() => {
        if (album.length >= ALBUM) return finish();
        if (frames <= 0) return finish();
        idx++;
        hideVerdict();
        frozen = false;
        buildScene();
      }, 1300);
    } else {
      const lines = bad.map(({ st, f }) => `${NAMES[f.who]} · ${st.bad!.label}`);
      rejects.push(lines[0]);
      showVerdict('Ratată.', lines.join('\n'), false);
      setTimeout(() => {
        if (frames <= 0) return finish();
        hideVerdict();
        frozen = false;
        startBusy(now());
      }, 1300);
    }
  }

  function showVerdict(big: string, small: string, ok: boolean) {
    verdict.hidden = false;
    verdict.classList.toggle('ok', ok);
    $(verdict, '[data-v-big]').textContent = big;
    $(verdict, '[data-v-small]').textContent = small;
  }
  function hideVerdict() { verdict.hidden = true; }

  // ---------- end ----------
  function finish() {
    running = false;
    hideVerdict();
    const secs = Math.round((performance.now() - startedAt) / 1000);
    const won = album.length >= ALBUM;
    const used = ROLL - frames;
    track('photo_game_completed', { completed_album: won, perfect_shots: album.length, frames_used: used, duration_seconds: secs });
    $(done, '[data-done-title]').innerHTML = won ? 'Albumul <em>e gata</em>' : 'S-a terminat <em>filmul</em>';
    $(done, '[data-done-line]').textContent = won
      ? (used === ALBUM
        ? `Cinci cadre, cinci poze perfecte. Andrei nu mai crede că se poate. Nici noi.`
        : `${ALBUM} poze perfecte din ${used} cadre, în ${secs} secunde. Andrei îți mulțumește. Restul rolei rămâne pentru concert.`)
      : `Andrei a rămas iar fără film, cu ${album.length} din ${ALBUM} poze în album. ${rejects.length ? `Ultima ratată: ${rejects[rejects.length - 1]}.` : ''} Mai încearcă, el sigur o face.`;
    $(done, '[data-done-frames]').textContent = `${used}/${ROLL}`;
    $(done, '[data-done-album]').textContent = `${album.length}/${ALBUM}`;
    $(done, '[data-done-time]').textContent = `${secs}s`;
    const grid = $(done, '[data-album]');
    grid.textContent = '';
    album.forEach((s, i) => {
      const fig = document.createElement('figure');
      const img = document.createElement('img');
      img.src = s.url; img.alt = s.scene.title;
      const cap = document.createElement('figcaption');
      cap.className = 'vk-mono';
      cap.textContent = `${String(i + 1).padStart(2, '0')} · ${s.scene.title}`;
      fig.append(img, cap);
      grid.append(fig);
    });
    ($(done, '[data-save]') as HTMLElement).hidden = !album.length;
    done.hidden = false;
    done.scrollTop = 0;
    musicReady(true);
    // build the album image now, so the share sheet opens straight from the tap
    // (iOS refuses navigator.share after async work: it would fall back to Files)
    albumFile = null;
    if (album.length) void sheet().then((b) => { if (b) albumFile = new File([b], 'adams-nest-album.jpg', { type: 'image/jpeg' }); });
  }

  async function sheet(): Promise<Blob | null> {
    await document.fonts?.ready;
    const W = 1080, H = 1180, M = 48, G = 16;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d')!;
    g.fillStyle = '#0b0b0a'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#ecebe6';
    g.font = '96px "Instrument Serif", Georgia, serif';
    g.fillText("Adam's Nest", M, 132);
    g.fillStyle = '#c8452c';
    g.font = '22px "JetBrains Mono", monospace';
    g.fillText('ALBUM · FOTOGRAF: ANDREI POPA · @THE_PHOPE', M, 178);
    const tw = (W - 2 * M - 2 * G) / 3, th = tw * 1.25, top = 220;
    const imgs = await Promise.all(album.map((s) => new Promise<HTMLImageElement>((res) => { const i = new Image(); i.onload = () => res(i); i.src = s.url; })));
    imgs.forEach((im, i) => {
      const x = M + (i % 3) * (tw + G), y = top + Math.floor(i / 3) * (th + 64);
      const r = Math.min(tw / im.width, th / im.height);
      const dw = im.width * r, dh = im.height * r;
      g.fillStyle = '#151513'; g.fillRect(x, y, tw, th);
      g.drawImage(im, x + (tw - dw) / 2, y + (th - dh) / 2, dw, dh);
      g.fillStyle = '#8a8983';
      g.font = '17px "JetBrains Mono", monospace';
      g.fillText(`${String(i + 1).padStart(2, '0')} · ${album[i].scene.title.toUpperCase()}`.slice(0, 30), x, y + th + 30);
    });
    // 6th tile: the concert
    const x = M + 2 * (tw + G), y = top + th + 64;
    g.strokeStyle = '#c8452c'; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, tw - 2, th - 2);
    g.fillStyle = '#ecebe6';
    g.font = '54px "Instrument Serif", Georgia, serif';
    ['Ne vedem', 'pe 13', 'decembrie.'].forEach((l, i) => g.fillText(l, x + 22, y + 80 + i * 56));
    g.fillStyle = '#c8452c';
    g.font = '17px "JetBrains Mono", monospace';
    ['ACAJU · IAȘI', 'ADAMSNEST.RO'].forEach((l, i) => g.fillText(l, x + 22, y + th - 56 + i * 28));
    return new Promise((res) => c.toBlob(res, 'image/jpeg', 0.9));
  }

  let albumFile: File | null = null;
  function save() {
    const file = albumFile;
    if (!file) { void sheet().then((b) => { if (b) { albumFile = new File([b], 'adams-nest-album.jpg', { type: 'image/jpeg' }); save(); } }); return; }
    // Desktop: plain download (the OS share panel there doesn't save the file).
    if (isDesk()) return download(file);
    // Phones: share sheet first; on iPhone it has „Salvează imaginea” → Poze.
    if (navigator.canShare?.({ files: [file] })) {
      navigator.share({ files: [file] }).catch((e: Error) => { if (e.name !== 'AbortError') download(file); });
      return;
    }
    download(file);
  }
  function download(file: File) {
    // phones: show the image so a long-press can add it to Photos (a download lands in Files)
    if (!isDesk()) {
      const box = $(root, '[data-press]');
      const img = $<HTMLImageElement>(box, 'img');
      if (img.src.startsWith('blob:')) URL.revokeObjectURL(img.src);
      img.src = URL.createObjectURL(file);
      box.hidden = false;
      return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  // ---------- start / restart ----------
  function start() {
    scenes = pickScenes();
    // preload everything so scene switches don't flash
    scenes.forEach((s) => { const i = new Image(); i.src = u(s.src); });
    idx = 0; frames = ROLL; album = []; rejects = [];
    framesEl.textContent = String(frames).padStart(2, '0');
    strip.querySelectorAll<HTMLElement>('span').forEach((s) => { s.style.backgroundImage = ''; s.classList.remove('is-full'); });
    intro.hidden = true; done.hidden = true; hideVerdict();
    frozen = false;
    t0 = performance.now();
    startedAt = t0;
    track('photo_game_started');
    musicStart();
    if (!running) { running = true; requestAnimationFrame(tick); }
    buildScene();
    if (!photo.complete) photo.addEventListener('load', layout, { once: true });
  }

  $(root, '[data-start]').addEventListener('click', start);
  root.querySelectorAll('[data-again]').forEach((b) => b.addEventListener('click', start));
  $(root, '[data-save]').addEventListener('click', save);
  $(root, '[data-press-close]').addEventListener('click', () => { $(root, '[data-press]').hidden = true; });
  shutter.addEventListener('pointerdown', (e) => { e.preventDefault(); shoot(); });
  vf.addEventListener('pointerdown', (e) => { e.preventDefault(); shoot(); });
  addEventListener('keydown', (e) => {
    if ((e.code === 'Space' || e.code === 'Enter') && running) { e.preventDefault(); shoot(); }
  });
  muteBtn.addEventListener('click', () => {
    muted = !muted;
    muteBtn.textContent = muted ? 'Sunet off' : 'Sunet on';
    if (music && ac) music.gain.gain.setTargetAtTime(muted ? 0 : MUSIC_VOL, ac.currentTime, 0.05);
  });
  addEventListener('resize', layout);
  photo.addEventListener('load', layout);

  // no double-tap zoom / long-press menu while playing
  for (const ev of ['touchstart', 'touchend', 'dblclick', 'gesturestart', 'contextmenu'])
    root.addEventListener(ev, (e) => { if (!(e.target as Element).closest('a,button,[data-done]')) e.preventDefault(); }, { passive: false });

  if (autopilot) start();
}
