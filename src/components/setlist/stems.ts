import { u } from '../../scripts/url';
import type { MemberId } from '../../scripts/band';
// "Viktoria" stems (Demucs split of the TVR Iași live take), one gain per band
// member. Plain Web Audio: all stems start on the same clock and loop, and the
// game only opens and closes member channels.

export interface Song { base: string; stems: Record<MemberId, string[]>; gainDb?: Record<string, number> }

export const VIKTORIA: Song = {
  base: u('/audio/viktoria/'),
  stems: { 'razvan-r': ['guitar'], 'razvan-m': ['bass'], andrei: ['drums'], vlad: ['vocals'], gion: ['piano', 'other'] },
  // Keys come out of Demucs ~9 dB quieter than the rest (same as band.ts).
  gainDb: { piano: 9, other: 6 },
};
// Q-Fest live loops, 40 s, in sync with /media/manifest/stage.mp4.
export const MANIFEST: Song = {
  base: u('/audio/manifest/'),
  stems: { 'razvan-r': ['razvan-r'], 'razvan-m': ['razvan-m'], andrei: ['andrei'], vlad: ['vlad'], gion: ['gion'] },
  gainDb: { vlad: 5 },
};
const OFF = 0.0001;

// One AudioContext for every song on the page (iOS unlocks one per tap).
let shared: AudioContext | null = null;
export function audioCtx(): [AudioContext, boolean] {
  if (shared) return [shared, false];
  const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
  if (session) session.type = 'playback';
  shared = new AudioContext({ latencyHint: 'interactive' });
  const s = shared.createBufferSource();
  s.buffer = shared.createBuffer(1, 1, shared.sampleRate);
  s.connect(shared.destination);
  s.start();
  return [shared, true];
}

export interface Stems {
  /** 0..1, how many stems are decoded. */
  progress(): number;
  ready: Promise<void>;
  /** Must run inside a tap (iOS). Starts downloading too. */
  unlock(): void;
  start(): void;
  set(id: MemberId, on: boolean, ramp?: number): void;
  /** Seconds into the loop. */
  time(): number;
  /** Short tape wobble when you trip. */
  wobble(): void;
  /** Tape-stop. */
  stop(): void;
  level(): number;
  muted: boolean;
  setMuted(m: boolean): void;
  suspend(): void;
  resume(): void;
}

export function createStems(song: Song, { eager = true } = {}): Stems {
  const STEMS = song.stems;
  const STEM_GAIN_DB = song.gainDb ?? {};
  const FILES = Object.values(STEMS).flat();
  const BASE = song.base;
  let ctx: AudioContext | null = null;
  let master: GainNode;
  let analyser: AnalyserNode;
  let bins: Uint8Array<ArrayBuffer>;
  const gains = {} as Record<MemberId, GainNode>;
  const buffers: Record<string, AudioBuffer> = {};
  let sources: AudioBufferSourceNode[] = [];
  let done = 0;
  let offset = 0;
  let startedAt = 0;
  let resolveReady!: () => void;
  const ready = new Promise<void>((r) => (resolveReady = r));
  // Downloading can start before the tap; decoding waits for the AudioContext.
  let fetched: Promise<ArrayBuffer>[] | null = null;
  const fetchAll = () => (fetched ??= FILES.map((f) => fetch(`${BASE}${f}.mp3`).then((r) => r.arrayBuffer())));
  if (eager) fetchAll();

  function graph(c: AudioContext) {
    master = c.createGain();
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -6;
    analyser = c.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.75;
    bins = new Uint8Array(analyser.frequencyBinCount);
    comp.connect(analyser).connect(master).connect(c.destination);
    for (const id of Object.keys(STEMS) as MemberId[]) {
      gains[id] = c.createGain();
      gains[id].gain.value = OFF;
      gains[id].connect(comp);
    }
  }

  const api: Stems = {
    ready,
    muted: false,
    progress: () => done / FILES.length,
    unlock() {
      if (ctx) { void ctx.resume(); return; }
      [ctx] = audioCtx();
      void ctx.resume();
      graph(ctx);
      const c = ctx;
      Promise.all(
        fetchAll().map((p, i) =>
          p.then((ab) => c.decodeAudioData(ab))
            .then((b) => { buffers[FILES[i]] = b; })
            .catch(() => { /* missing stem: that member stays silent */ })
            .finally(() => { done++; }),
        ),
      ).then(() => resolveReady());
    },
    start() {
      if (!ctx) return;
      sources.forEach((s) => { try { s.stop(); } catch { /* ok */ } });
      sources = [];
      const first = Object.values(buffers)[0];
      if (!first) return;
      offset %= first.duration;
      const at = ctx.currentTime + 0.05;
      startedAt = at - offset;
      for (const [id, files] of Object.entries(STEMS) as [MemberId, string[]][]) {
        for (const f of files) {
          const b = buffers[f];
          if (!b) continue;
          const s = ctx.createBufferSource();
          s.buffer = b;
          s.loop = true;
          const g = ctx.createGain();
          g.gain.value = Math.pow(10, (STEM_GAIN_DB[f] ?? 0) / 20);
          s.connect(g).connect(gains[id]);
          s.start(at, offset);
          sources.push(s);
        }
      }
    },
    set(id, on, ramp = 0.4) {
      if (!ctx) return;
      const g = gains[id].gain;
      const t = ctx.currentTime;
      g.cancelScheduledValues(t);
      g.setValueAtTime(Math.max(OFF, g.value), t);
      g.exponentialRampToValueAtTime(on ? 1 : OFF, t + ramp);
    },
    time() {
      if (!ctx || !sources.length) return 0;
      return (ctx.currentTime - startedAt) % sources[0].buffer!.duration;
    },
    wobble() {
      if (!ctx) return;
      const t = ctx.currentTime;
      for (const s of sources) {
        s.playbackRate.cancelScheduledValues(t);
        s.playbackRate.setValueAtTime(1, t);
        s.playbackRate.linearRampToValueAtTime(0.82, t + 0.12);
        s.playbackRate.linearRampToValueAtTime(1, t + 0.5);
      }
    },
    stop() {
      if (!ctx || !sources.length) return;
      const t = ctx.currentTime;
      const dur = sources[0].buffer!.duration;
      offset = (t - startedAt) % dur;
      for (const s of sources) {
        s.playbackRate.cancelScheduledValues(t);
        s.playbackRate.setValueAtTime(s.playbackRate.value, t);
        s.playbackRate.exponentialRampToValueAtTime(0.06, t + 1);
      }
      const old = sources;
      sources = [];
      setTimeout(() => old.forEach((s) => { try { s.stop(); } catch { /* ok */ } }), 1100);
    },
    level() {
      if (!ctx) return 0;
      analyser.getByteFrequencyData(bins);
      let sum = 0;
      for (let i = 1; i < 14; i++) sum += bins[i];
      return sum / (13 * 255);
    },
    setMuted(m) {
      api.muted = m;
      if (ctx) master.gain.setTargetAtTime(m ? 0 : 1, ctx.currentTime, 0.05);
    },
    suspend() { void ctx?.suspend(); },
    resume() { void ctx?.resume(); },
  };
  return api;
}
