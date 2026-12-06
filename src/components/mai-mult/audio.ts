// Five full-length Demucs stems of "Mai mult" (live), one per member, started
// together on one AudioContext clock. A miss drops that member's stem; the next
// hit brings it back. The clock (ctx.currentTime) is also the game clock.
import { u } from '../../scripts/url';
import type { MemberId } from '../../scripts/band';

export const LANE_IDS: MemberId[] = ['gion', 'vlad', 'andrei', 'razvan-r', 'razvan-m'];

/** Stems come out of Demucs at different levels; even them out a bit. */
const GAIN: Partial<Record<MemberId, number>> = {};

export interface SongAudio {
  unlock(): void;
  load(onProgress?: (done: number, total: number) => void): Promise<void>;
  start(): void;
  stop(): void;
  /** Seconds since the song started, as heard (output latency removed). */
  time(): number;
  duration: number;
  setOn(id: MemberId, on: boolean): void;
  setMuted(m: boolean): void;
  muted: boolean;
  suspend(): void;
  resume(): void;
}

export function createSongAudio(): SongAudio {
  const raw = Promise.all(LANE_IDS.map((id) => fetch(u(`/audio/mai-mult/${id}.mp3`)).then((r) => {
    if (!r.ok) throw new Error(`${id}: ${r.status}`);
    return r.arrayBuffer();
  })));
  raw.catch(() => { /* surfaced in load() */ });

  let ctx: AudioContext | null = null;
  let master!: GainNode;
  const gains = {} as Record<MemberId, GainNode>;
  let buffers: AudioBuffer[] = [];
  let sources: AudioBufferSourceNode[] = [];
  let startAt = 0;

  const api: SongAudio = {
    muted: false,
    duration: 0,
    unlock() {
      if (ctx) { void ctx.resume(); return; }
      const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
      if (session) session.type = 'playback';
      ctx = new AudioContext({ latencyHint: 'interactive' });
      const s = ctx.createBufferSource();
      s.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
      s.connect(ctx.destination);
      s.start();
      void ctx.resume();
      master = ctx.createGain();
      master.connect(ctx.destination);
      for (const id of LANE_IDS) {
        gains[id] = ctx.createGain();
        gains[id].connect(master);
      }
    },
    async load(onProgress) {
      if (buffers.length) return;
      const c = ctx!;
      const abs = await raw;
      let done = 0;
      buffers = await Promise.all(abs.map((ab) => c.decodeAudioData(ab.slice(0)).then((b) => {
        onProgress?.(++done, abs.length);
        return b;
      })));
      api.duration = Math.min(...buffers.map((b) => b.duration));
    },
    start() {
      const c = ctx!;
      api.stop();
      startAt = c.currentTime + 0.1;
      LANE_IDS.forEach((id, i) => {
        const g = gains[id].gain;
        g.cancelScheduledValues(0);
        g.setValueAtTime(GAIN[id] ?? 1, c.currentTime);
        const s = c.createBufferSource();
        s.buffer = buffers[i];
        s.connect(gains[id]);
        s.start(startAt);
        sources.push(s);
      });
    },
    stop() {
      sources.forEach((s) => { try { s.stop(); } catch { /* not started */ } });
      sources = [];
    },
    time() {
      if (!ctx) return 0;
      const lat = (ctx.outputLatency || 0) + (ctx.baseLatency || 0);
      return ctx.currentTime - startAt - lat;
    },
    setOn(id, on) {
      if (!ctx) return;
      const g = gains[id].gain;
      const t = ctx.currentTime;
      g.cancelScheduledValues(t);
      g.setTargetAtTime(on ? GAIN[id] ?? 1 : 0, t, on ? 0.03 : 0.06);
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
