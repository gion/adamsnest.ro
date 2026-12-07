// "Viktoria" (live, TVR Iași) as a chord chart, one chord per bar.
// Bar starts come from beat tracking on the drum stem (≈108 BPM, live, so the
// bars drift a little); chords from chroma on the keys + bass stems. The song
// is Am · C · F · Dm over and over, with a G before Am in two places.
// Gion can correct any bar here: BARS[i] = [start in seconds, chord].

export type Chord = 'Am' | 'C' | 'F' | 'Dm' | 'G' | 'Bb' | 'Eb' | 'F#';

/** Chords that belong to the song (A minor). Anything else here sounds off. */
export const IN_KEY: Chord[] = ['Am', 'C', 'F', 'Dm', 'G'];
/** Chords that clash on purpose. */
export const OUT_KEY: Chord[] = ['Bb', 'Eb', 'F#'];
export const ALL: Chord[] = [...IN_KEY, ...OUT_KEY];

/** How each chord is spelled on screen. */
export const LABEL: Record<Chord, string> = { Am: 'La m', C: 'Do', F: 'Fa', Dm: 'Re m', G: 'Sol', Bb: 'Si♭', Eb: 'Mi♭', 'F#': 'Fa♯' };
/** Rhodes voicings (MIDI), left hand + right hand, around the middle of the keyboard. */
export const VOICING: Record<Chord, number[]> = {
  Am: [45, 57, 60, 64, 69],
  C: [48, 55, 60, 64, 67],
  F: [41, 57, 60, 65, 69],
  Dm: [50, 57, 62, 65, 69],
  G: [43, 55, 59, 62, 67],
  Bb: [46, 58, 62, 65, 70],
  Eb: [51, 58, 63, 67, 70],
  'F#': [42, 54, 58, 61, 66],
};

const T = [
  15.39, 17.76, 19.99, 22.24, 24.47, 26.68, 28.93, 31.16, 33.39, 35.62, 37.85, 40.10, 42.35, 44.61, 46.88, 49.13,
  51.39, 53.66, 55.91, 58.17, 60.42, 62.72, 64.97, 67.24, 69.52, 71.87, 74.14, 76.44, 78.69, 80.94, 83.22, 85.50,
  87.77, 90.00, 92.28, 94.51, 96.73, 98.99, 101.22, 103.49, 105.74, 108.02, 110.29, 112.57, 114.82, 117.12, 119.40, 121.67,
  123.97, 126.29, 128.59, 130.89, 133.17, 135.42, 137.69, 139.95, 142.22, 144.47, 146.75, 149.05, 151.30, 153.55, 155.81, 158.08,
  160.33, 162.68, 164.93, 167.18, 169.44, 171.69, 173.96, 176.19, 178.45,
];
const LOOP: Chord[] = ['Am', 'C', 'F', 'Dm'];
// Bars where the loop is broken (index → chord).
const EXCEPT: Record<number, Chord> = { 0: 'F', 1: 'F', 2: 'G', 38: 'G', 44: 'C', 45: 'F', 46: 'G' };

export interface Bar { i: number; t: number; end: number; chord: Chord }
export const BARS: Bar[] = T.slice(0, -1).map((t, i) => ({
  i, t, end: T[i + 1], chord: EXCEPT[i] ?? LOOP[(i + 1) % 4],
}));

/** Gion plays from bar 4; before that only the band. */
export const FIRST_CUE = 4;
/** Song length (the last Am rings until here). */
export const END = 183.5;

/** Section names shown over the bars (until we get the lyrics, see LYRICS). */
export const SECTIONS: { from: number; name: string }[] = [
  { from: 0, name: 'Intro' },
  { from: 4, name: 'Intră clapele' },
  { from: 9, name: 'Strofa 1' },
  { from: 25, name: 'Instrumental' },
  { from: 33, name: 'Strofa 2' },
  { from: 49, name: 'Instrumental' },
  { from: 57, name: 'Ultima strofă' },
  { from: 65, name: 'Final' },
];
/** Lyric line sung over a bar (bar index → text). Empty until Gion sends the lyrics. */
export const LYRICS: Record<number, string> = {};

export const sectionAt = (i: number) => [...SECTIONS].reverse().find((s) => i >= s.from)!.name;
