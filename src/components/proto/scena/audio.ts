// Five synced 40-second loops per song, one per member, cut from the Demucs
// stems. They all run from the start: each is silent until its member lands
// in the right spot. Under them, the whole band plays quietly through a
// low-pass, like hearing the hall from the street.
import { u } from '../../../scripts/url';
import type { MemberId } from '../../../scripts/band';

export const STAGE_IDS: MemberId[] = ['gion', 'vlad', 'andrei', 'razvan-r', 'razvan-m'];

type Buffers = Record<MemberId, AudioBuffer>;

export interface StageAudio {
  /** Must run inside a tap/click handler (iOS). */
  unlock(): void;
  /** Downloads and decodes a song's loops (cached). */
  load(dir: string): Promise<void>;
  /** Starts a song from silence; call after load(). */
  start(dir: string): Promise<void>;
  join(id: MemberId, gain?: number): void;
  thud(): void;
  setMuted(m: boolean): void;
  muted: boolean;
  /** Seconds into the current loop, or null before it starts. */
  position(): number | null;
}

export function createStageAudio(prefetch: string): StageAudio {
  const raw = new Map<string, Promise<ArrayBuffer[]>>();
  const decoded = new Map<string, Promise<Buffers>>();
  const fetchSong = (dir: string) => {
    if (!raw.has(dir)) {
      raw.set(dir, Promise.all(STAGE_IDS.map((id) => fetch(u(`/audio/${dir}/${id}.mp3`)).then((r) => r.arrayBuffer()))));
    }
    return raw.get(dir)!;
  };
  fetchSong(prefetch);

  let ctx: AudioContext | null = null;
  let master!: GainNode;
  let room!: GainNode;
  let lp!: BiquadFilterNode;
  const gains = {} as Record<MemberId, GainNode>;
  let sources: AudioBufferSourceNode[] = [];
  let joined = 0;
  let startedAt = 0;
  let loopLen = 0;

  function decode(dir: string): Promise<Buffers> {
    if (!ctx) return Promise.reject(new Error('audio locked'));
    const c = ctx;
    if (!decoded.has(dir)) {
      decoded.set(dir, fetchSong(dir)
        .then((abs) => Promise.all(abs.map((ab) => c.decodeAudioData(ab.slice(0)))))
        .then((bufs) => Object.fromEntries(bufs.map((b, i) => [STAGE_IDS[i], b])) as Buffers));
    }
    return decoded.get(dir)!;
  }

  const api: StageAudio = {
    muted: false,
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
      lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 420;
      room = ctx.createGain();
      lp.connect(room).connect(master);
      for (const id of STAGE_IDS) {
        gains[id] = ctx.createGain();
        gains[id].gain.value = 0;
        gains[id].connect(master);
      }
    },
    load(dir) {
      return decode(dir).then(() => undefined);
    },
    async start(dir) {
      const buffers = await decode(dir);
      const c = ctx!;
      sources.forEach((s) => { try { s.stop(); } catch { /* already stopped */ } });
      sources = [];
      joined = 0;
      const t = c.currentTime;
      for (const id of STAGE_IDS) { gains[id].gain.cancelScheduledValues(t); gains[id].gain.setValueAtTime(0, t); }
      room.gain.cancelScheduledValues(t);
      room.gain.setValueAtTime(0, t);
      room.gain.linearRampToValueAtTime(0.5, t + 0.8);
      const at = t + 0.05;
      startedAt = at;
      loopLen = buffers.andrei.duration;
      for (const id of STAGE_IDS) {
        const s = c.createBufferSource();
        s.buffer = buffers[id];
        s.loop = true;
        s.connect(gains[id]);
        s.connect(lp);
        s.start(at);
        sources.push(s);
      }
    },
    join(id, gain = 1) {
      if (!ctx) return;
      joined++;
      const t = ctx.currentTime;
      gains[id].gain.cancelScheduledValues(t);
      gains[id].gain.setTargetAtTime(gain, t, 0.25);
      room.gain.cancelScheduledValues(t);
      room.gain.setTargetAtTime(0.5 * (1 - joined / STAGE_IDS.length), t, 0.6);
    },
    thud() {
      if (!ctx) return;
      const t = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.setValueAtTime(120, t);
      o.frequency.exponentialRampToValueAtTime(45, t + 0.18);
      g.gain.setValueAtTime(0.35, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      o.connect(g).connect(master);
      o.start(t);
      o.stop(t + 0.25);
    },
    position() {
      if (!ctx || !loopLen || ctx.currentTime < startedAt) return null;
      // What's audible now lags currentTime by the output latency.
      const lat = (ctx as AudioContext & { outputLatency?: number }).outputLatency || ctx.baseLatency || 0;
      const t = ctx.currentTime - startedAt - lat;
      return t < 0 ? null : t % loopLen;
    },
    setMuted(m) {
      api.muted = m;
      if (ctx) master.gain.setTargetAtTime(m ? 0 : 1, ctx.currentTime, 0.05);
    },
  };
  return api;
}
