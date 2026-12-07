// Shared "virtual band": a synthesized 4-bar loop with one mixer channel per
// member. Placeholder until we have real stems (Demucs on a real song); every
// prototype talks to this API, so swapping synths for stems later is local.
import { enableSound, onSound } from './audio';
import { u } from './url';

type ToneNS = typeof import('tone');
type Channel = import('tone').Channel;
type Meter = import('tone').Meter;

export const MEMBER_IDS = ['andrei', 'razvan-m', 'razvan-r', 'vlad', 'gion'] as const;
export type MemberId = (typeof MEMBER_IDS)[number];

export const MEMBER_INFO: Record<MemberId, { name: string; short: string; role: string; color: string }> = {
  andrei: { name: 'Andrei Hâncu', short: 'Andrei', role: 'tobe', color: '#d2563a' },
  'razvan-m': { name: 'Răzvan Moroșanu', short: 'Răzvan M.', role: 'bas', color: '#7aa6c2' },
  'razvan-r': { name: 'Răzvan Rusu', short: 'Răzvan R.', role: 'voce, chitară', color: '#e8c26a' },
  vlad: { name: 'Vlad Alui Gheorghe', short: 'Vlad', role: 'chitară, voce', color: '#9fc27a' },
  gion: { name: 'Gion', short: 'Gion', role: 'clape', color: '#c79ad6' },
};

export interface Band {
  Tone: ToneNS;
  channels: Record<MemberId, Channel>;
  meters: Record<MemberId, Meter>;
  /** 0..1 linear level, ramped. */
  setLevel(id: MemberId, level: number, rampSeconds?: number): void;
  setAll(level: number, rampSeconds?: number): void;
  solo(id: MemberId | null): void;
  start(): void;
  stop(): void;
  /** Fires on every note an instrument plays, synced to what you hear. */
  onHit(cb: (id: MemberId, velocity: number) => void): () => void;
  bpm: number;
  /** 'stems' = real song (Viktoria, live), 'synth' = generated test loop. */
  kind: 'stems' | 'synth';
  /** Song length in seconds (stems) or loop length (synth). */
  duration: number;
  /** Jump to a position in the song (seconds). */
  seek(seconds: number): void;
}

const BPM = 96;
// Am F C G, one bar each.
const ROOTS = ['A1', 'F1', 'C2', 'G1'];
const CHORDS = [
  ['A3', 'C4', 'E4'], ['F3', 'A3', 'C4'], ['G3', 'C4', 'E4'], ['G3', 'B3', 'D4'],
];
const POWER = [['A2', 'E3', 'A3'], ['F2', 'C3', 'F3'], ['C3', 'G3', 'C4'], ['G2', 'D3', 'G3']];

function buildSynth(Tone: ToneNS): Band {
  const hitListeners = new Set<(id: MemberId, v: number) => void>();
  const draw = Tone.getDraw();
  const hit = (id: MemberId, time: number, v = 1) =>
    draw.schedule(() => hitListeners.forEach((cb) => cb(id, v)), time);

  const reverb = new Tone.Reverb({ decay: 2.5, wet: 0.2 }).toDestination();
  const channels = {} as Record<MemberId, Channel>;
  const meters = {} as Record<MemberId, Meter>;
  for (const id of MEMBER_IDS) {
    channels[id] = new Tone.Channel({ volume: -60 }).connect(reverb);
    meters[id] = new Tone.Meter({ normalRange: true, smoothing: 0.8 });
    channels[id].connect(meters[id]);
  }

  // Drums
  const kick = new Tone.MembraneSynth({ octaves: 6, pitchDecay: 0.04 }).connect(channels.andrei);
  const snare = new Tone.NoiseSynth({ noise: { type: 'white' }, envelope: { attack: 0.001, decay: 0.18, sustain: 0 } });
  snare.chain(new Tone.Filter(1800, 'bandpass'), channels.andrei);
  const hat = new Tone.NoiseSynth({ envelope: { attack: 0.001, decay: 0.04, sustain: 0 }, volume: -14 });
  hat.chain(new Tone.Filter(8000, 'highpass'), channels.andrei);
  new Tone.Sequence((time, step) => {
    if (step === 0 || step === 5 || step === 8 || step === 10) { kick.triggerAttackRelease('C1', '8n', time); hit('andrei', time, 1); }
    if (step === 4 || step === 12) { snare.triggerAttackRelease('16n', time); hit('andrei', time, 0.8); }
    if (step % 2 === 0) hat.triggerAttackRelease('32n', time, step % 4 === 0 ? 0.9 : 0.5);
  }, [...Array(16).keys()], '16n').start(0);

  // Bass: driving eighths on the root
  const bass = new Tone.MonoSynth({
    oscillator: { type: 'sawtooth' },
    filter: { Q: 2, type: 'lowpass' },
    filterEnvelope: { attack: 0.005, decay: 0.15, sustain: 0.3, baseFrequency: 120, octaves: 2.5 },
    envelope: { attack: 0.005, decay: 0.2, sustain: 0.5, release: 0.1 },
  }).connect(channels['razvan-m']);
  new Tone.Sequence((time, i) => {
    const bar = Math.floor(i / 8) % 4;
    const note = i % 8 === 7 ? Tone.Frequency(ROOTS[bar]).transpose(12).toNote() : ROOTS[bar];
    bass.triggerAttackRelease(note, '16n', time); hit('razvan-m', time, 0.7);
  }, [...Array(32).keys()], '8n').start(0);

  // Rhythm guitar (Răzvan R.): distorted power-chord strums
  const dist = new Tone.Distortion(0.5).connect(channels['razvan-r']);
  const rhythm = new Tone.PolySynth(Tone.Synth, {
    oscillator: { type: 'fatsawtooth', count: 2, spread: 15 },
    envelope: { attack: 0.003, decay: 0.25, sustain: 0.15, release: 0.2 },
    volume: -14,
  }).connect(dist);
  const strum = [1, 0, 0, 1, 0, 1, 1, 0]; // eighth-note pattern
  new Tone.Sequence((time, i) => {
    if (!strum[i % 8]) return;
    rhythm.triggerAttackRelease(POWER[Math.floor(i / 8) % 4], '8n', time); hit('razvan-r', time, 0.9);
  }, [...Array(32).keys()], '8n').start(0);

  // Lead guitar (Vlad): plucked arpeggio with delay
  const delay = new Tone.FeedbackDelay('8n.', 0.3).connect(channels.vlad);
  const lead = new Tone.PolySynth(Tone.Synth, {
    oscillator: { type: 'square' },
    envelope: { attack: 0.002, decay: 0.3, sustain: 0, release: 0.2 },
    volume: -18,
  }).connect(delay);
  const ARP = [0, 1, 2, 1, 2, 0, 2, 1];
  new Tone.Sequence((time, i) => {
    const chord = CHORDS[Math.floor(i / 8) % 4];
    const note = Tone.Frequency(chord[ARP[i % 8]]).transpose(12).toNote();
    lead.triggerAttackRelease(note, '16n', time); hit('vlad', time, 0.6);
  }, [...Array(32).keys()], '8n').start(0);

  // Keys (gion): pad chords on beats 1 and 3
  const keys = new Tone.PolySynth(Tone.Synth, {
    oscillator: { type: 'custom', partials: [1, 0.5, 0.3, 0.1] },
    envelope: { attack: 0.02, decay: 0.6, sustain: 0.4, release: 1 },
    volume: -12,
  }).connect(channels.gion);
  new Tone.Sequence((time, i) => {
    keys.triggerAttackRelease(CHORDS[Math.floor(i / 2) % 4], '2n', time); hit('gion', time, 0.8);
  }, [...Array(8).keys()], '2n').start(0);

  const transport = Tone.getTransport();
  transport.bpm.value = BPM;

  const toDb = (v: number) => (v <= 0.001 ? -60 : Tone.gainToDb(v));

  return {
    Tone,
    channels,
    meters,
    bpm: BPM,
    setLevel(id, level, ramp = 0.15) {
      channels[id].volume.rampTo(toDb(Math.max(0, Math.min(1, level))), ramp);
    },
    setAll(level, ramp = 0.15) {
      MEMBER_IDS.forEach((id) => this.setLevel(id, level, ramp));
    },
    solo(id) {
      MEMBER_IDS.forEach((m) => { channels[m].solo = m === id; });
    },
    start() { if (transport.state !== 'started') transport.start('+0.05'); },
    stop() { transport.pause(); },
    onHit(cb) { hitListeners.add(cb); return () => hitListeners.delete(cb); },
    kind: 'synth',
    duration: (4 * 4 * 60) / BPM,
    seek(seconds) { transport.seconds = seconds % ((4 * 4 * 60) / BPM); },
  };
}

// Real song: Demucs stems of "Viktoria" (live at TVR Iași). Two guitars can't
// be separated from each other, so: guitar stem -> Răzvan R., vocals -> Vlad
// (lead vocal in Viktoria), keys (piano + "other", levels evened out) -> gion.
const STEM_BASE = u('/audio/viktoria/');
const STEMS: Record<MemberId, string[]> = {
  andrei: ['drums'],
  'razvan-m': ['bass'],
  'razvan-r': ['guitar'],
  vlad: ['vocals'],
  gion: ['keys'],
};
const STEM_GAIN_DB: Record<string, number> = {};
const VIKTORIA_BPM = 72; // rough estimate, only used for idle visuals

// The full live mix, streamed through an <audio> element: it starts playing
// after a few KB, while the ~6 MB of stems download and decode in the
// background. Once they're ready we cross over to them at the same spot.
const MIX_URL = u('/audio/viktoria.mp3');
const SONG_SECONDS = 184.398;
let mixEl: HTMLAudioElement | null = null;
function mixElement(): HTMLAudioElement {
  if (mixEl) return mixEl;
  mixEl = new Audio();
  mixEl.preload = 'auto';
  mixEl.loop = true;
  mixEl.src = MIX_URL;
  return mixEl;
}

/**
 * Call inside a tap: starts the song right away (streamed mix), before the
 * audio engine has even loaded. The band picks it up from there.
 */
export function playSong(): void {
  void mixElement().play().catch(() => {});
  void enableSound();
}

const nextEvent = (el: HTMLMediaElement, ev: string) =>
  new Promise<void>((res) => el.addEventListener(ev, () => res(), { once: true }));
const sleep = (ms: number) => new Promise<void>((res) => setTimeout(res, ms));

function buildStems(Tone: ToneNS): Band {
  const channels = {} as Record<MemberId, Channel>;
  const meters = {} as Record<MemberId, Meter>;
  const levels = {} as Record<MemberId, number>;
  const limiter = new Tone.Limiter(-1).toDestination();
  for (const id of MEMBER_IDS) {
    channels[id] = new Tone.Channel({ volume: -60 }).connect(limiter);
    meters[id] = new Tone.Meter({ normalRange: true, smoothing: 0.6 });
    channels[id].connect(meters[id]);
    levels[id] = 1;
  }

  const transport = Tone.getTransport();
  transport.loop = true;
  transport.loopStart = 0;
  transport.loopEnd = SONG_SECONDS;

  // Phase 1: streamed mix. No per-instrument split yet, so it plays at the
  // loudest member level (a spotlight keeps full volume, mute-all is silent).
  let phase: 'mix' | 'stems' = 'mix';
  const audio = mixElement();
  const mixGain = new Tone.Gain(1).connect(limiter);
  Tone.connect((Tone.getContext().rawContext as AudioContext).createMediaElementSource(audio), mixGain);
  MEMBER_IDS.forEach((id) => mixGain.connect(meters[id]));
  const mixLevel = () => Math.max(...MEMBER_IDS.map((id) => levels[id]));
  // The song may already be playing (playSong); keep the clock with it.
  if (!audio.paused) transport.start(undefined, audio.currentTime);

  // Phase 2: stems. Wait until the mix has buffered so they don't fight over
  // bandwidth, then download, decode and swap in at the mix's position.
  const swapToStems = async () => {
    await Promise.race([nextEvent(audio, 'canplaythrough'), nextEvent(audio, 'error'), sleep(4000)]);
    const files = MEMBER_IDS.flatMap((id) => STEMS[id].map((stem) => ({ id, stem })));
    const buffers = await Promise.all(files.map(({ stem }) => new Tone.ToneAudioBuffer().load(`${STEM_BASE}${stem}.mp3`)));
    const players = files.map(({ id, stem }, i) => {
      const p = new Tone.Player({ url: buffers[i], volume: STEM_GAIN_DB[stem] ?? 0 }).connect(channels[id]);
      p.sync().start(0);
      return p;
    });
    const duration = Math.min(...players.map((p) => p.buffer.duration));
    stems.duration = duration;
    transport.loopEnd = duration;
    phase = 'stems';
    // Line the stems up with what's been heard (the <audio> clock is the truth).
    if (!audio.paused || audio.currentTime > 0) transport.seconds = audio.currentTime % duration;
    const now = Tone.now();
    mixGain.gain.cancelScheduledValues(now);
    mixGain.gain.setValueAtTime(mixGain.gain.getValueAtTime(now), now);
    mixGain.gain.linearRampToValueAtTime(0, now + 0.25);
    setTimeout(() => { audio.pause(); mixGain.disconnect(); }, 600);
  };
  swapToStems().catch(() => { /* stems failed: keep the streamed mix */ });

  // Onset detection on the meters stands in for note events.
  const hitListeners = new Set<(id: MemberId, v: number) => void>();
  const prev = {} as Record<MemberId, number>;
  const lastHit = {} as Record<MemberId, number>;
  const tick = (now: number) => {
    if (transport.state === 'started' && hitListeners.size) {
      for (const id of MEMBER_IDS) {
        const v = meters[id].getValue() as number;
        const p = prev[id] ?? 0;
        if (v > 0.04 && v > p * 1.35 && now - (lastHit[id] ?? 0) > 110) {
          lastHit[id] = now;
          hitListeners.forEach((cb) => cb(id, Math.min(1, v * 3)));
        }
        prev[id] = v;
      }
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  const toDb = (v: number) => (v <= 0.001 ? -60 : Tone.gainToDb(v));
  const setLevel = (id: MemberId, level: number, ramp = 0.25) => {
    levels[id] = Math.max(0, Math.min(1, level));
    channels[id].volume.rampTo(toDb(levels[id]), ramp);
    if (phase === 'mix') mixGain.gain.rampTo(mixLevel(), ramp);
  };
  const stems: Band = {
    Tone,
    channels,
    meters,
    bpm: VIKTORIA_BPM,
    kind: 'stems',
    duration: SONG_SECONDS,
    setLevel,
    setAll(level, ramp = 0.25) {
      MEMBER_IDS.forEach((id) => setLevel(id, level, ramp));
    },
    solo(id) {
      MEMBER_IDS.forEach((m) => { channels[m].solo = m === id; });
    },
    start() {
      if (phase === 'mix') {
        void audio.play().catch(() => {});
        if (transport.state !== 'started') transport.start('+0.05', audio.currentTime);
      } else if (transport.state !== 'started') transport.start('+0.1');
    },
    stop() {
      transport.pause();
      if (phase === 'mix') audio.pause();
    },
    onHit(cb) { hitListeners.add(cb); return () => hitListeners.delete(cb); },
    seek(seconds) {
      const s = Math.max(0, seconds % stems.duration);
      transport.seconds = s;
      if (phase === 'mix') audio.currentTime = s;
    },
  };
  return stems;
}

let band: Band | null = null;
const waiting = new Set<(b: Band) => void>();
onSound(async (Tone) => {
  document.documentElement.dataset.band = 'loading';
  band = (() => { try { return buildStems(Tone); } catch { return null; } })() ?? buildSynth(Tone);
  document.documentElement.dataset.band = band.kind;
  waiting.forEach((cb) => cb(band!));
  waiting.clear();
});

/** Runs cb once sound is enabled and the band is built. */
export function withBand(cb: (b: Band) => void): void {
  if (band) cb(band);
  else waiting.add(cb);
}

export function getBand(): Band | null {
  return band;
}

export { enableSound };
