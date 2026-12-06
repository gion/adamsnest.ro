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
  let node: AudioWorkletNode | null = null;
  let out!: GainNode;
  let lastPos = 0, lastRate = 0, lastAt = 0;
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
        const [buf] = await Promise.all([
          file.then((ab) => c.decodeAudioData(ab)),
          c.audioWorklet.addModule(u('/paduri/tape-worklet.js')),
        ]);
        out = c.createGain();
        out.connect(c.destination);
        node = new AudioWorkletNode(c, 'tape-head', { numberOfInputs: 0, outputChannelCount: [2] });
        node.connect(out);
        node.port.onmessage = (e) => { lastPos = e.data.pos; lastRate = e.data.rate; lastAt = performance.now(); };
        const channels: Float32Array[] = [];
        for (let i = 0; i < Math.min(2, buf.numberOfChannels); i++) channels.push(buf.getChannelData(i).slice());
        node.port.postMessage({ channels, sampleRate: buf.sampleRate }, channels.map((ch) => ch.buffer));
        tape.duration = buf.duration;
        tape.ready = true;
        onProgress?.('');
      })();
      return unlocking;
    },
    pos() {
      if (!tape.ready) return lastPos;
      const dt = (performance.now() - lastAt) / 1000;
      return Math.max(0, Math.min(tape.duration, lastPos + lastRate * Math.min(dt, 0.1)));
    },
    rate: () => lastRate,
    setRate(r) { node?.port.postMessage({ rate: r }); },
    seek(sec) { lastPos = sec; lastRate = 0; lastAt = performance.now(); node?.port.postMessage({ seek: sec }); },
    setMuted(m) { if (out && ctx) out.gain.setTargetAtTime(m ? 0 : 1, ctx.currentTime, 0.05); },
    suspend() { void ctx?.suspend(); },
    resume() { void ctx?.resume(); },
  };
  return tape;
}
