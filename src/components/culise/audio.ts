// "Mai mult" (live at TVR Iași) for the backstage maze. Five full-length
// Demucs stems, one per member, start together and silent; under them the
// whole band plays quietly through a low-pass, like hearing the stage through
// a door. Each cleared zone brings one member up front. Without stems the
// game still runs, silent apart from its own blips.
import { u } from '../../scripts/url';
import type { MemberId } from '../../scripts/band';

const IDS: MemberId[] = ['gion', 'vlad', 'razvan-r', 'razvan-m', 'andrei'];

export interface CuliseAudio {
  unlock(): void;
  load(): Promise<void>;
  start(): void;
  stop(): void;
  join(id: MemberId): void;
  /** 0..1 of a zone cleared: that member creeps in, quietly. */
  progress(id: MemberId, frac: number): void;
  /** That member plays out loud for a few seconds. */
  solo(id: MemberId, seconds: number): void;
  /** Tape stop: the band grinds to a halt. resume() picks up where it stopped. */
  tapeStop(): void;
  resume(): void;
  pick(zoneIndex: number): void;
  sheet(): void;
  caught(): void;
  setMuted(m: boolean): void;
  muted: boolean;
  kind: 'stems' | 'none';
}

export function createCuliseAudio(): CuliseAudio {
  const get = (path: string) => fetch(u(path)).then((r) => {
    if (!r.ok) throw new Error(`${path}: ${r.status}`);
    return r.arrayBuffer();
  });
  const stems = Promise.all(IDS.map((id) => get(`/audio/mai-mult/${id}.mp3`)));
  stems.catch(() => { /* falls back in load() */ });

  let ctx: AudioContext | null = null;
  let master!: GainNode;
  let sfx!: GainNode;
  let room!: GainNode;
  let lp!: BiquadFilterNode;
  const gains = {} as Record<MemberId, GainNode>;
  let buffers: AudioBuffer[] = [];
  let sources: AudioBufferSourceNode[] = [];
  let joined = 0;
  const on = new Set<MemberId>();
  const level = {} as Record<MemberId, number>;
  const soloTimers = {} as Record<MemberId, number>;
  let offset = 0;
  let playedFrom = 0;
  let stopped = false;

  function tone(freq: number, len: number, vol: number, type: OscillatorType = 'square', slide?: number) {
    if (!ctx) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + len);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0005, t + len);
    o.connect(g).connect(sfx);
    o.start(t);
    o.stop(t + len + 0.02);
  }

  function halt() {
    sources.forEach((s) => { try { s.stop(); } catch { /* already stopped */ } });
    sources = [];
  }

  function play(from: number) {
    if (!ctx || !buffers.length) return;
    halt();
    const c = ctx;
    const dur = buffers[0].duration;
    offset = ((from % dur) + dur) % dur;
    const at = c.currentTime + 0.05;
    playedFrom = at;
    stopped = false;
    buffers.forEach((b, i) => {
      const s = c.createBufferSource();
      s.buffer = b;
      s.loop = true;
      s.connect(gains[IDS[i]]);
      s.connect(lp);
      s.start(at, offset);
      sources.push(s);
    });
  }

  const api: CuliseAudio = {
    muted: false,
    kind: 'none',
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
      sfx = ctx.createGain();
      sfx.gain.value = 0.5;
      sfx.connect(master);
      lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 380;
      room = ctx.createGain();
      room.gain.value = 0;
      lp.connect(room).connect(master);
      for (const id of IDS) {
        gains[id] = ctx.createGain();
        gains[id].gain.value = 0;
        gains[id].connect(master);
      }
    },
    async load() {
      const c = ctx!;
      try {
        const abs = await stems;
        buffers = await Promise.all(abs.map((ab) => c.decodeAudioData(ab.slice(0))));
        api.kind = 'stems';
      } catch {
        buffers = [];
        api.kind = 'none';
      }
    },
    start() {
      if (!ctx) return;
      const t = ctx.currentTime;
      joined = 0;
      on.clear();
      for (const id of IDS) {
        level[id] = 0;
        clearTimeout(soloTimers[id]);
        gains[id].gain.cancelScheduledValues(t);
        gains[id].gain.setValueAtTime(0, t);
      }
      lp.frequency.cancelScheduledValues(t);
      lp.frequency.setValueAtTime(380, t);
      room.gain.cancelScheduledValues(t);
      room.gain.setValueAtTime(0, t);
      room.gain.linearRampToValueAtTime(0.55, t + 1);
      play(0);
    },
    stop() {
      halt();
    },
    tapeStop() {
      if (!ctx || stopped || !sources.length) return;
      const t = ctx.currentTime;
      offset += t - playedFrom + 0.45; // ~what plays while slowing down
      for (const s of sources) {
        s.playbackRate.cancelScheduledValues(t);
        s.playbackRate.setValueAtTime(1, t);
        s.playbackRate.linearRampToValueAtTime(0.1, t + 0.9);
        s.stop(t + 0.95);
      }
      sources = [];
      stopped = true;
    },
    resume() {
      if (!ctx || !stopped) return;
      play(offset);
    },
    progress(id, frac) {
      if (!ctx || on.has(id)) return;
      level[id] = 0.32 * frac;
      gains[id].gain.setTargetAtTime(level[id], ctx.currentTime, 0.15);
    },
    solo(id, seconds) {
      if (!ctx || on.has(id)) return;
      const t = ctx.currentTime;
      gains[id].gain.cancelScheduledValues(t);
      gains[id].gain.setTargetAtTime(1.15, t, 0.05);
      clearTimeout(soloTimers[id]);
      soloTimers[id] = window.setTimeout(() => {
        if (!ctx || on.has(id)) return;
        gains[id].gain.setTargetAtTime(level[id] ?? 0, ctx.currentTime, 0.3);
      }, seconds * 1000);
    },
    join(id) {
      if (!ctx) return;
      joined++;
      on.add(id);
      clearTimeout(soloTimers[id]);
      const t = ctx.currentTime;
      gains[id].gain.cancelScheduledValues(t);
      gains[id].gain.setTargetAtTime(1, t, 0.25);
      room.gain.cancelScheduledValues(t);
      room.gain.setTargetAtTime(0.55 * (1 - joined / IDS.length), t, 0.6);
      tone(523, 0.12, 0.12, 'triangle');
      setTimeout(() => tone(784, 0.25, 0.12, 'triangle'), 110);
    },
    pick(zoneIndex) {
      tone(1180 + zoneIndex * 90, 0.045, 0.035);
    },
    sheet() {
      tone(330, 0.35, 0.12, 'sawtooth', 880);
    },
    caught() {
      tone(440, 0.6, 0.18, 'square', 70);
      // Feedback squeal, the sound engineer's nightmare.
      tone(2900, 0.5, 0.04, 'sine', 3300);
    },
    setMuted(m) {
      api.muted = m;
      if (ctx) master.gain.setTargetAtTime(m ? 0 : 1, ctx.currentTime, 0.05);
    },
  };
  return api;
}
