// The song as a tape: an AudioWorklet reads the decoded file at a signed,
// variable rate (pitch follows speed, like a real tape). The page sets the rate;
// the worklet reports where the head is.
import { u } from '../../scripts/url';
import { SONG } from './lyrics';

export interface Tape {
  /** Call from a tap/click: creates and resumes the AudioContext (iOS unlock). */
  unlock(): Promise<void>;
  ready: boolean;
  duration: number;
  /** Head position in seconds, extrapolated between worklet reports. */
  pos(): number;
  rate(): number;
  setRate(r: number): void;
  seek(sec: number): void;
  setMuted(m: boolean): void;
  suspend(): void;
  resume(): void;
}

export function createTape(onProgress?: (msg: string) => void): Tape {
  // Start downloading right away; decoding has to wait for the AudioContext.
  const file = fetch(u(SONG.src)).then((r) => {
    if (!r.ok) throw new Error(`audio ${r.status}`);
    return r.arrayBuffer();
  });
  file.catch(() => { /* reported in unlock() */ });

  let ctx: AudioContext | null = null;
  let out!: GainNode;
  let engine: Engine | null = null;
  let unlocking: Promise<void> | null = null;

  const tape: Tape = {
    ready: false,
    duration: SONG.duration,
    unlock() {
      if (ctx) { void ctx.resume(); return unlocking ?? Promise.resolve(); }
      const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
      if (session) session.type = 'playback'; // iOS: play even with the silent switch on
      ctx = new AudioContext({ latencyHint: 'interactive' });
      // a silent buffer inside the gesture fully unlocks iOS Safari
      const s = ctx.createBufferSource();
      s.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
      s.connect(ctx.destination);
      s.start();
      void ctx.resume();
      const c = ctx;
      unlocking = (async () => {
        onProgress?.('Se încarcă banda…');
        // AudioWorklet needs a secure context (https or localhost); on a LAN
        // preview over plain http it is missing, so fall back to buffer sources.
        const useWorklet = !!c.audioWorklet && window.isSecureContext;
        const [buf] = await Promise.all([
          file.then((ab) => c.decodeAudioData(ab)),
          useWorklet ? c.audioWorklet.addModule(u('/paduri/tape-worklet.js')) : Promise.resolve(),
        ]);
        out = c.createGain();
        out.connect(c.destination);
        tape.duration = buf.duration;
        engine = useWorklet ? workletEngine(c, buf, out) : sourceEngine(c, buf, out);
        tape.ready = true;
        onProgress?.('');
      })();
      return unlocking;
    },
    pos: () => (engine ? Math.max(0, Math.min(tape.duration, engine.pos())) : 0),
    rate: () => engine?.rate() ?? 0,
    setRate(r) { engine?.setRate(r); },
    seek(sec) { engine?.seek(sec); },
    setMuted(m) { if (out && ctx) out.gain.setTargetAtTime(m ? 0 : 1, ctx.currentTime, 0.05); },
    suspend() { void ctx?.suspend(); },
    resume() { void ctx?.resume(); },
  };
  return tape;
}

interface Engine { pos(): number; rate(): number; setRate(r: number): void; seek(sec: number): void }

/** The real tape: an AudioWorklet reads the buffer at any signed rate. */
function workletEngine(c: AudioContext, buf: AudioBuffer, out: GainNode): Engine {
  let lastPos = 0, lastRate = 0, lastAt = performance.now();
  const node = new AudioWorkletNode(c, 'tape-head', { numberOfInputs: 0, outputChannelCount: [2] });
  node.connect(out);
  node.port.onmessage = (e) => { lastPos = e.data.pos; lastRate = e.data.rate; lastAt = performance.now(); };
  const channels: Float32Array[] = [];
  for (let i = 0; i < Math.min(2, buf.numberOfChannels); i++) channels.push(buf.getChannelData(i).slice());
  node.port.postMessage({ channels, sampleRate: buf.sampleRate }, channels.map((ch) => ch.buffer));
  return {
    pos: () => lastPos + lastRate * Math.min((performance.now() - lastAt) / 1000, 0.1),
    rate: () => lastRate,
    setRate: (r) => node.port.postMessage({ rate: r }),
    seek(sec) { lastPos = sec; lastRate = 0; lastAt = performance.now(); node.port.postMessage({ seek: sec }); },
  };
}

/**
 * Fallback without AudioWorklet: a buffer source with playbackRate (pitch
 * follows speed too), a reversed copy of the buffer for scrolling back, and the
 * head position integrated here from the same smoothed rate.
 */
function sourceEngine(c: AudioContext, buf: AudioBuffer, out: GainNode): Engine {
  const rev = c.createBuffer(buf.numberOfChannels, buf.length, buf.sampleRate);
  for (let i = 0; i < buf.numberOfChannels; i++) rev.getChannelData(i).set(buf.getChannelData(i).slice().reverse());
  const dur = buf.duration;
  let pos = 0, rate = 0, target = 0, at = performance.now();
  let src: AudioBufferSourceNode | null = null, dir = 0;
  const fade = c.createGain();
  fade.connect(out);

  const stop = () => { if (src) { try { src.stop(); } catch { /* already stopped */ } src.disconnect(); src = null; } dir = 0; };
  const play = (d: number) => {
    stop();
    src = c.createBufferSource();
    src.buffer = d > 0 ? buf : rev;
    src.playbackRate.value = Math.max(0.01, Math.abs(rate));
    src.connect(fade);
    src.start(0, Math.max(0, Math.min(dur - 0.01, d > 0 ? pos : dur - pos)));
    dir = d;
  };
  const step = () => {
    const now = performance.now();
    const dt = Math.min(0.1, (now - at) / 1000);
    at = now;
    pos = Math.max(0, Math.min(dur, pos + rate * dt));
    rate += (target - rate) * (1 - Math.exp(-dt / 0.07));
    const s = Math.abs(rate);
    const d = s < 0.02 ? 0 : Math.sign(rate);
    if (d === 0) { if (dir !== 0) stop(); }
    else if (d !== dir) play(d);
    if (src) src.playbackRate.setTargetAtTime(Math.max(0.01, s), c.currentTime, 0.02);
    fade.gain.setTargetAtTime(s >= 0.12 ? 1 : s / 0.12, c.currentTime, 0.02);
  };
  return {
    pos: () => pos,
    rate: () => rate,
    setRate(r) { target = r; step(); },
    seek(sec) { pos = sec; rate = 0; target = 0; at = performance.now(); stop(); },
  };
}
