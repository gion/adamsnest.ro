import { u } from '../../../scripts/url';
// The live recording of "Viktoria" (TVR Iași) as one stereo mix. With no stems
// yet, "the band building up" is a low-pass filter that opens and a gain that
// rises with every cleared stack. When stems exist, swap `setEnergy` to fade
// stems in per member; the game only talks to this small API.

export interface Music {
  ready: Promise<void>;
  /** Must run inside a tap/click handler (iOS). */
  unlock(): void;
  start(): void;
  /** 0 = muffled through the van wall, 1 = full band, full volume. */
  setEnergy(e: number, ramp?: number): void;
  /** Short filter swell on each tap. */
  pulse(): void;
  /** Tape-stop on crash. */
  crash(): void;
  /** 0..1 low/mid level for visuals. */
  level(): number;
  muted: boolean;
  setMuted(m: boolean): void;
  suspend(): void;
  /** Song as a MediaStream for recording (before the mute switch). */
  stream(): MediaStream | null;
  resume(): void;
}

const SRC = u('/audio/viktoria.mp3');
const FMIN = 320;
const FMAX = 20000;

export function createMusic(): Music {
  const fetched = fetch(SRC).then((r) => r.arrayBuffer());
  let ctx: AudioContext | null = null;
  let buffer: AudioBuffer | null = null;
  let src: AudioBufferSourceNode | null = null;
  let filter: BiquadFilterNode;
  let gain: GainNode;
  let master: GainNode;
  let analyser: AnalyserNode;
  let bins: Uint8Array<ArrayBuffer>;
  let dest: MediaStreamAudioDestinationNode | null = null;
  let energy = 0;
  // Where we are in the song, so a restart picks up instead of rewinding.
  let offset = 0;
  let startedAt = 0;
  let resolveReady!: () => void;
  const ready = new Promise<void>((r) => (resolveReady = r));

  const freqFor = (e: number) => FMIN * Math.pow(FMAX / FMIN, Math.min(1, e));
  const gainFor = (e: number) => 0.28 + 0.72 * Math.min(1, e);

  function graph(c: AudioContext) {
    filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 0.9;
    filter.frequency.value = freqFor(0);
    gain = c.createGain();
    gain.gain.value = gainFor(0);
    master = c.createGain();
    analyser = c.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.7;
    bins = new Uint8Array(analyser.frequencyBinCount);
    filter.connect(gain).connect(analyser).connect(master).connect(c.destination);
  }

  const api: Music = {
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
      graph(ctx);
      fetched
        .then((ab) => ctx!.decodeAudioData(ab))
        .then((b) => { buffer = b; resolveReady(); })
        .catch(() => resolveReady());
    },
    start() {
      if (!ctx || !buffer) return;
      if (src) { try { src.stop(); } catch { /* already stopped */ } }
      src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      src.connect(filter);
      offset %= buffer.duration;
      src.start(ctx.currentTime + 0.02, offset);
      startedAt = ctx.currentTime + 0.02 - offset;
      energy = 0;
      filter.frequency.cancelScheduledValues(ctx.currentTime);
      filter.frequency.setTargetAtTime(freqFor(0), ctx.currentTime, 0.1);
      gain.gain.cancelScheduledValues(ctx.currentTime);
      gain.gain.setTargetAtTime(gainFor(0), ctx.currentTime, 0.1);
    },
    setEnergy(e, ramp = 0.35) {
      if (!ctx) return;
      energy = e;
      const t = ctx.currentTime;
      filter.frequency.cancelScheduledValues(t);
      filter.frequency.setTargetAtTime(freqFor(e), t, ramp / 3);
      gain.gain.setTargetAtTime(gainFor(e), t, ramp / 3);
    },
    pulse() {
      if (!ctx) return;
      const t = ctx.currentTime;
      const base = freqFor(energy);
      const peak = Math.min(FMAX, base * 1.9);
      filter.frequency.cancelScheduledValues(t);
      filter.frequency.setValueAtTime(filter.frequency.value, t);
      filter.frequency.linearRampToValueAtTime(peak, t + 0.04);
      filter.frequency.setTargetAtTime(base, t + 0.05, 0.12);
    },
    crash() {
      if (!ctx || !src || !buffer) return;
      const t = ctx.currentTime;
      offset = (t - startedAt) % buffer.duration;
      src.playbackRate.cancelScheduledValues(t);
      src.playbackRate.setValueAtTime(1, t);
      src.playbackRate.exponentialRampToValueAtTime(0.08, t + 0.9);
      gain.gain.cancelScheduledValues(t);
      gain.gain.setValueAtTime(gain.gain.value, t);
      gain.gain.linearRampToValueAtTime(0, t + 1);
      filter.frequency.setTargetAtTime(FMIN, t, 0.3);
      const s = src;
      setTimeout(() => { try { s.stop(); } catch { /* ok */ } }, 1100);
      src = null;
    },
    level() {
      if (!ctx || !analyser) return 0;
      analyser.getByteFrequencyData(bins);
      let sum = 0;
      for (let i = 1; i < 12; i++) sum += bins[i];
      return sum / (11 * 255);
    },
    stream() {
      if (!ctx) return null;
      if (!dest) { dest = ctx.createMediaStreamDestination(); analyser.connect(dest); }
      return dest.stream;
    },
    suspend() { void ctx?.suspend(); },
    resume() { void ctx?.resume(); },
    setMuted(m) {
      api.muted = m;
      if (ctx) master.gain.setTargetAtTime(m ? 0 : 1, ctx.currentTime, 0.05);
    },
  };
  return api;
}
