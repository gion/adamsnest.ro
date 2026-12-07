// "Mai mult" (live at TVR Iași) as five Demucs stems on one mixer: every
// channel's fader really sets that stem's level, so a bad mix sounds bad.
// Feedback is a real whistle on top, growing until it's cut.
import { u } from '../../scripts/url';
import type { MemberId } from '../../scripts/band';

export interface MixAudio {
  unlock(): void;
  load(): Promise<void>;
  start(): void;
  stop(): void;
  /** Seconds into the song, as heard. */
  time(): number;
  duration: number;
  /** Linear gain for a channel (0 = silent). */
  set(id: MemberId, gain: number): void;
  /** 0..1 feedback whistle level; 0 stops it. */
  feedback(level: number): void;
  click(): void;
  setMuted(m: boolean): void;
  muted: boolean;
  suspend(): void;
  resume(): void;
}

export function createMixAudio(ids: MemberId[]): MixAudio {
  const raw = Promise.all(ids.map((id) => fetch(u(`/audio/mai-mult/${id}.mp3`)).then((r) => {
    if (!r.ok) throw new Error(`${id}: ${r.status}`);
    return r.arrayBuffer();
  })));
  raw.catch(() => { /* surfaced in load() */ });

  let ctx: AudioContext | null = null;
  let master!: GainNode;
  let fbGain!: GainNode;
  let fbOsc: OscillatorNode | null = null;
  const gains = {} as Record<MemberId, GainNode>;
  let buffers: AudioBuffer[] = [];
  let sources: AudioBufferSourceNode[] = [];
  let startAt = 0;

  const api: MixAudio = {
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
      fbGain = ctx.createGain();
      fbGain.gain.value = 0;
      fbGain.connect(master);
      for (const id of ids) {
        gains[id] = ctx.createGain();
        gains[id].gain.value = 0;
        gains[id].connect(master);
      }
    },
    async load() {
      if (buffers.length) return;
      const c = ctx!;
      const abs = await raw;
      buffers = await Promise.all(abs.map((ab) => c.decodeAudioData(ab.slice(0))));
      api.duration = Math.min(...buffers.map((b) => b.duration));
    },
    start() {
      const c = ctx!;
      api.stop();
      startAt = c.currentTime + 0.1;
      ids.forEach((id, i) => {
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
      api.feedback(0);
    },
    time() {
      if (!ctx || !sources.length) return 0;
      const lat = (ctx.outputLatency || 0) + (ctx.baseLatency || 0);
      return Math.max(0, ctx.currentTime - startAt - lat);
    },
    set(id, gain) {
      if (!ctx) return;
      gains[id].gain.setTargetAtTime(gain, ctx.currentTime, 0.04);
    },
    feedback(level) {
      if (!ctx) return;
      const t = ctx.currentTime;
      if (level <= 0) {
        fbGain.gain.setTargetAtTime(0, t, 0.03);
        if (fbOsc) { const o = fbOsc; fbOsc = null; setTimeout(() => { try { o.stop(); } catch { /* done */ } }, 200); }
        return;
      }
      if (!fbOsc) {
        fbOsc = ctx.createOscillator();
        fbOsc.type = 'sine';
        fbOsc.frequency.value = 2400 + Math.random() * 900;
        // A slow wobble, like a mic ringing in a monitor.
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.value = 5.5;
        lfoGain.gain.value = 14;
        lfo.connect(lfoGain).connect(fbOsc.frequency);
        lfo.start();
        fbOsc.connect(fbGain);
        fbOsc.start();
      }
      fbGain.gain.setTargetAtTime(0.16 * level * level, t, 0.08);
    },
    click() {
      if (!ctx) return;
      const t = ctx.currentTime;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = 1800;
      g.gain.setValueAtTime(0.05, t);
      g.gain.exponentialRampToValueAtTime(0.0005, t + 0.03);
      o.connect(g).connect(master);
      o.start(t);
      o.stop(t + 0.04);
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
