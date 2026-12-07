// "Viktoria" without the keys (drums, bass, guitars, vocals as Demucs stems),
// plus Gion's chords on top, scheduled on the same AudioContext clock.
// Chords come from real Rhodes clips when CLIPS has them, otherwise from a
// small FM Rhodes synth (placeholder until Gion films the chords).
import { u } from '../../scripts/url';
import { VOICING, type Chord } from './chart';
import { CLIPS } from './clips';

const STEMS = ['drums', 'bass', 'guitar', 'vocals'] as const;
const CHORD_GAIN = 0.55;

export interface Strike { stop(at?: number): void }

export interface SongAudio {
  unlock(): void;
  load(onProgress?: (done: number, total: number) => void): Promise<void>;
  start(): void;
  stop(): void;
  /** Seconds into the song, as heard (output latency removed). */
  time(): number;
  /** AudioContext time of a song position. */
  at(songTime: number): number;
  now(): number;
  duration: number;
  /** Plays a chord at a song position (or now, if that is past), until stop(). */
  chord(c: Chord, songTime: number, length: number): Strike;
  setMuted(m: boolean): void;
  muted: boolean;
  suspend(): void;
  resume(): void;
}

const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

export function createSongAudio(): SongAudio {
  const get = (path: string) => fetch(u(path)).then((r) => {
    if (!r.ok) throw new Error(`${path}: ${r.status}`);
    return r.arrayBuffer();
  });
  const raw = Promise.all(STEMS.map((s) => get(`/audio/viktoria/${s}.mp3`)));
  raw.catch(() => { /* surfaced in load() */ });
  const clipRaw = Object.entries(CLIPS).map(([c, clip]) => get(clip.audio).then((ab) => [c, ab] as const));
  clipRaw.forEach((p) => p.catch(() => {}));

  let ctx: AudioContext | null = null;
  let master!: GainNode;
  let keysBus!: GainNode;
  let buffers: AudioBuffer[] = [];
  const clipBufs: Partial<Record<Chord, AudioBuffer>> = {};
  let sources: AudioBufferSourceNode[] = [];
  let startAt = 0;

  // ---------- FM Rhodes (placeholder) ----------
  function rhodesNote(m: number, t: number, vel: number, out: AudioNode): (at: number) => void {
    const c = ctx!;
    const f = hz(m);
    const car = c.createOscillator(); car.frequency.value = f;
    const mod = c.createOscillator(); mod.frequency.value = f; // tine: 1:1
    const bell = c.createOscillator(); bell.frequency.value = f * 14.02;
    const modG = c.createGain();
    const bellG = c.createGain();
    const amp = c.createGain();
    // brighter, louder attack that mellows out, like a struck tine
    modG.gain.setValueAtTime(f * 2.4 * vel, t);
    modG.gain.exponentialRampToValueAtTime(f * 0.35, t + 0.9);
    bellG.gain.setValueAtTime(f * 0.9 * vel, t);
    bellG.gain.exponentialRampToValueAtTime(1, t + 0.12);
    const lowBoost = m < 52 ? 1.25 : 1;
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(0.16 * vel * lowBoost, t + 0.004);
    amp.gain.setTargetAtTime(0.06 * vel * lowBoost, t + 0.004, 0.9);
    mod.connect(modG).connect(car.frequency);
    bell.connect(bellG).connect(car.frequency);
    car.connect(amp).connect(out);
    [car, mod, bell].forEach((o) => o.start(t));
    let stopped = false;
    return (at: number) => {
      if (stopped) return;
      stopped = true;
      const s = Math.max(at, c.currentTime);
      amp.gain.cancelScheduledValues(s);
      amp.gain.setTargetAtTime(0, s, 0.07);
      [car, mod, bell].forEach((o) => o.stop(s + 0.6));
    };
  }

  function synthChord(ch: Chord, t: number, length: number): Strike {
    const c = ctx!;
    const out = c.createGain();
    out.connect(keysBus);
    // Gion's comping, roughly: chord on 1, softer again on the "and" of 2.
    const notes = VOICING[ch];
    const offs: ((at: number) => void)[] = [];
    const beat = length / 4;
    const hit = (at: number, vel: number) => notes.forEach((m, i) => {
      offs.push(rhodesNote(m, at + i * 0.006, vel * (i === 0 ? 1 : 0.85), out));
    });
    hit(t, 1);
    const second = t + beat * 1.5;
    if (second - c.currentTime > 0.02) {
      // the re-strike first releases the held chord briefly
      offs.forEach((off) => off(second - 0.02));
      offs.length = 0;
      hit(second, 0.7);
    }
    const end = t + length;
    offs.forEach((off) => off(end));
    return {
      stop(at = c.currentTime) {
        offs.forEach((off) => off(at));
        out.gain.setTargetAtTime(0, Math.max(at, c.currentTime) + 0.05, 0.05);
      },
    };
  }

  function clipChord(ch: Chord, buf: AudioBuffer, t: number, length: number, late: number): Strike {
    const c = ctx!;
    const clip = CLIPS[ch]!;
    const g = c.createGain();
    g.connect(keysBus);
    const s = c.createBufferSource();
    s.buffer = buf;
    s.connect(g);
    s.start(t, clip.onset + late);
    const end = t + length;
    g.gain.setValueAtTime(1, end - 0.03);
    g.gain.setTargetAtTime(0, end - 0.03, 0.06);
    s.stop(end + 0.5);
    return {
      stop(at = c.currentTime) {
        const a = Math.max(at, c.currentTime);
        g.gain.cancelScheduledValues(a);
        g.gain.setTargetAtTime(0, a, 0.04);
        try { s.stop(a + 0.3); } catch { /* done */ }
      },
    };
  }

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
      // the keys sit a bit to the right, with a slow Rhodes-style tremolo
      keysBus = ctx.createGain();
      keysBus.gain.value = CHORD_GAIN;
      const pan = ctx.createStereoPanner();
      const lfo = ctx.createOscillator(); lfo.frequency.value = 4.2;
      const depth = ctx.createGain(); depth.gain.value = Object.keys(CLIPS).length ? 0 : 0.35;
      lfo.connect(depth).connect(pan.pan);
      lfo.start();
      keysBus.connect(pan).connect(master);
    },
    async load(onProgress) {
      if (buffers.length) return;
      const c = ctx!;
      const total = STEMS.length + clipRaw.length;
      let done = 0;
      const abs = await raw;
      buffers = await Promise.all(abs.map((ab) => c.decodeAudioData(ab.slice(0)).then((b) => {
        onProgress?.(++done, total);
        return b;
      })));
      await Promise.all(clipRaw.map((p) => p.then(async ([ch, ab]) => {
        clipBufs[ch as Chord] = await c.decodeAudioData(ab.slice(0));
      }).catch(() => { /* missing clip: synth fallback */ }).finally(() => onProgress?.(++done, total))));
      api.duration = Math.min(...buffers.map((b) => b.duration));
    },
    start() {
      const c = ctx!;
      api.stop();
      startAt = c.currentTime + 0.15;
      for (const b of buffers) {
        const s = c.createBufferSource();
        s.buffer = b;
        s.connect(master);
        s.start(startAt);
        sources.push(s);
      }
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
    at: (t) => startAt + t,
    now: () => ctx?.currentTime ?? 0,
    chord(ch, songTime, length) {
      const c = ctx!;
      const want = startAt + songTime;
      const t = Math.max(want, c.currentTime + 0.01);
      const late = t - want;
      const len = Math.max(0.2, length - late);
      const buf = clipBufs[ch];
      return buf ? clipChord(ch, buf, t, len, late) : synthChord(ch, t, len);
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
