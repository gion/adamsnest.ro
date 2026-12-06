// Shared audio gate. Browsers (iOS especially) only allow sound after a user
// gesture, so the AudioContext is created synchronously inside the tap handler
// and Tone.js is loaded lazily afterwards, keeping it out of the first paint.
type ToneNS = typeof import('tone');

let tone: ToneNS | null = null;
let pending: Promise<ToneNS> | null = null;
const waiting = new Set<(t: ToneNS) => void>();

/** Must be called from a click/tap handler. */
export function enableSound(): Promise<ToneNS> {
  if (tone) return Promise.resolve(tone);
  if (pending) return pending;

  // iOS 16.4+: play through the silent switch, like a music app would.
  const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
  if (session) session.type = 'playback';

  const ctx = new AudioContext({ latencyHint: 'interactive' });
  // Unlock on old iOS: play a 1-sample silent buffer inside the gesture.
  const src = ctx.createBufferSource();
  src.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
  src.connect(ctx.destination);
  src.start();
  void ctx.resume();

  pending = import('tone').then((T) => {
    T.setContext(ctx);
    tone = T;
    document.documentElement.dataset.sound = 'on';
    waiting.forEach((cb) => cb(T));
    waiting.clear();
    return T;
  });
  return pending;
}

/** Runs cb now if sound is on, or as soon as it gets enabled. */
export function onSound(cb: (t: ToneNS) => void): void {
  if (tone) cb(tone);
  else waiting.add(cb);
}

export function getTone(): ToneNS | null {
  return tone;
}

export function setMuted(muted: boolean): void {
  if (!tone) return;
  tone.getDestination().mute = muted;
  document.documentElement.dataset.sound = muted ? 'muted' : 'on';
}
