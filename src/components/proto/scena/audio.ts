// Five 40-second loops cut from the Viktoria stems (same section, so they stay
// in sync), one per member. They all run from the start: each is silent until
// its member lands in the right spot. Under them, the whole band plays quietly
// through a low-pass, like hearing the hall from the street.
import { u } from '../../../scripts/url';
import type { MemberId } from '../../../scripts/band';

export const STAGE_IDS: MemberId[] = ['gion', 'vlad', 'andrei', 'razvan-r', 'razvan-m'];

export interface StageAudio {
  ready: Promise<void>;
  unlock(): void;
  start(): void;
  join(id: MemberId): void;
  reset(): void;
  thud(): void;
  setMuted(m: boolean): void;
  muted: boolean;
}

export function createStageAudio(): StageAudio {
  const fetched = STAGE_IDS.map((id) => fetch(u(`/audio/scena/${id}.mp3`)).then((r) => r.arrayBuffer()));
  let ctx: AudioContext | null = null;
  let master!: GainNode;
  let room!: GainNode;
  let lp!: BiquadFilterNode;
  const gains = {} as Record<MemberId, GainNode>;
  const buffers = {} as Record<MemberId, AudioBuffer>;
  let sources: AudioBufferSourceNode[] = [];
  let joined = 0;
  let resolveReady!: () => void;
  const ready = new Promise<void>((r) => (resolveReady = r));

  const api: StageAudio = {
    ready,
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
      room.gain.value = 0.5;
      lp.connect(room).connect(master);
      for (const id of STAGE_IDS) {
        gains[id] = ctx.createGain();
        gains[id].gain.value = 0;
        gains[id].connect(master);
      }
      const c = ctx;
      Promise.all(fetched.map((p) => p.then((ab) => c.decodeAudioData(ab))))
        .then((bufs) => {
          bufs.forEach((b, i) => (buffers[STAGE_IDS[i]] = b));
          resolveReady();
        })
        .catch(() => resolveReady());
    },
    start() {
      if (!ctx || !buffers.andrei) return;
      sources.forEach((s) => { try { s.stop(); } catch { /* ok */ } });
      sources = [];
      const at = ctx.currentTime + 0.05;
      for (const id of STAGE_IDS) {
        const s = ctx.createBufferSource();
        s.buffer = buffers[id];
        s.loop = true;
        s.connect(gains[id]);
        s.connect(lp);
        s.start(at);
        sources.push(s);
      }
      api.reset();
    },
    join(id) {
      if (!ctx) return;
      joined++;
      const t = ctx.currentTime;
      gains[id].gain.cancelScheduledValues(t);
      gains[id].gain.setTargetAtTime(id === 'gion' ? 1.25 : 1, t, 0.25);
      room.gain.setTargetAtTime(0.5 * (1 - joined / STAGE_IDS.length), t, 0.6);
    },
    reset() {
      if (!ctx) return;
      joined = 0;
      const t = ctx.currentTime;
      for (const id of STAGE_IDS) gains[id].gain.setTargetAtTime(0, t, 0.3);
      room.gain.setTargetAtTime(0.5, t, 0.3);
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
    setMuted(m) {
      api.muted = m;
      if (ctx) master.gain.setTargetAtTime(m ? 0 : 1, ctx.currentTime, 0.05);
    },
  };
  return api;
}
