// "Uită tot ce știi", live at Studioul de Bază, recorded before Gion joined
// (four of them, no keys). Gion's keys go on top.
// Bar starts come from beat tracking on the live mix (≈117 BPM, live drift);
// chords from chroma + bass. Almost the whole song is one 8-bar loop:
// D (4 bars) · Em (2) · G (1) · A (1). The quiet bridge is free solo time.
// Gion can correct any of it here.

export type Chord = 'D' | 'Em' | 'G' | 'A' | 'Eb' | 'Fm' | 'Bb' | 'L1' | 'L2' | 'L3' | 'L4';

/** Chords that belong to the loop. */
export const IN_KEY: Chord[] = ['D', 'Em', 'G', 'A'];
/** Chords that clash on purpose. */
export const OUT_KEY: Chord[] = ['Eb', 'Fm', 'Bb'];
/** Solo phrases (D major pentatonic), any of them is right in the bridge. */
export const LICKS: Chord[] = ['L1', 'L2', 'L3', 'L4'];

/** Big label (Romanian names) and the jazz name under it. */
export const LABEL: Record<Chord, string> = {
  D: 'Re', Em: 'Mi m', G: 'Sol', A: 'La', Eb: 'Mi♭', Fm: 'Fa m', Bb: 'Si♭',
  L1: 'Urcă', L2: 'Coboară', L3: 'Tril', L4: 'Stab',
};
export const NAME: Record<Chord, string> = {
  D: 'Dmaj9', Em: 'Em9', G: 'Gmaj9', A: 'A7sus4', Eb: 'E♭maj7', Fm: 'Fm7', Bb: 'B♭7',
  L1: 'frază', L2: 'frază', L3: 'frază', L4: 'frază',
};
/** Rhodes voicings (MIDI): left hand root + fifth, right hand colours. */
export const VOICING: Record<Chord, number[]> = {
  D: [38, 45, 54, 57, 61, 64],
  Em: [40, 47, 55, 59, 62, 66],
  G: [43, 50, 54, 57, 59, 62],
  A: [45, 52, 55, 59, 62, 64],
  Eb: [39, 46, 55, 58, 62],
  Fm: [41, 48, 56, 60, 63],
  Bb: [46, 53, 56, 62, 65],
  L1: [62, 64, 66, 69, 71, 74, 76, 78],
  L2: [81, 78, 76, 74, 71, 69, 66, 64],
  L3: [76, 78, 76, 78, 76, 78, 74, 71],
  L4: [66, 69, 73, 76],
};
/** Solo phrases: one note per eighth note (L4 = one chord stab). */
export const PHRASE: Partial<Record<Chord, number[][]>> = {
  L1: [[62], [64], [66], [69], [71], [74], [76], [78]],
  L2: [[81], [78], [76], [74], [71], [69], [66], [64]],
  L3: [[76], [78], [76], [78], [76], [78], [74], [71]],
  L4: [[66, 69, 73, 76], [], [], [66, 69, 73, 76], [], [], [], []],
};

// bar starts (s)
const T = [
  0.39, 2.39, 4.44, 6.43, 8.45, 10.50, 12.52, 14.56, 16.60, 18.62, 20.67, 22.69, 24.75, 26.75, 28.82, 30.88, 32.93, 34.95, 37.01, 39.06,
  41.10, 43.17, 45.21, 47.28, 49.37, 51.39, 53.45, 55.47, 57.54, 59.56, 61.63, 63.67, 65.74, 67.76, 69.85, 71.87, 73.93, 75.95, 78.02, 80.06,
  82.08, 84.15, 86.19, 88.24, 90.26, 92.25, 94.30, 96.32, 98.36, 100.38, 102.45, 104.49, 106.53, 108.62, 110.71, 112.73, 114.80, 116.87, 118.93, 120.98,
  123.07, 125.11, 127.15, 129.20, 131.24, 133.28, 135.35, 137.37, 139.41, 141.46, 143.50, 145.54, 147.59, 149.65, 151.70, 153.76, 155.83, 157.85, 159.89, 161.96,
  163.98, 166.02, 168.04, 170.06, 172.08, 174.08, 176.10, 178.12, 180.16, 182.21, 184.23, 186.27, 188.27, 190.33, 192.38, 194.42, 196.42, 198.48, 200.48, 202.52,
  204.52, 206.52, 208.54, 210.54, 212.58, 214.60, 216.62, 218.62, 220.59, 222.66, 224.61, 226.63, 228.58, 230.62, 232.59, 234.61, 236.59, 238.61, 240.63, 242.65,
  244.67, 246.67, 248.66, 250.61, 252.61, 254.58, 256.58, 258.58, 260.57, 262.57, 264.61, 266.61, 268.68, 270.81, 272.93, 274.95, 276.99, 279.06, 281.17, 283.31,
  285.28, 287.25, 289.32,
];

/** Bars 0–3: guitar intro, no keys yet. */
export const FIRST_BAR = 4;
/** Bridge (≈3:24–4:00): no chords to guess, free solo. */
export const SOLO: [number, number] = [100, 118];
/** End of the song (s). */
export const END = 289;

/** Where each chord starts (bar index → chord); it lasts until the next one. */
const CHANGES: [number, Chord][] = [];
// loop: D on bars ≡ 2 (mod 8), Em on ≡ 6, G on ≡ 0, A on ≡ 1
for (let b = FIRST_BAR; b < 138; b++) {
  if (b >= SOLO[0] && b < SOLO[1]) continue;
  const m = b % 8;
  const c: Chord | null = m === 2 ? 'D' : m === 6 ? 'Em' : m === 0 ? 'G' : m === 1 ? 'A' : null;
  if (b === FIRST_BAR || c) CHANGES.push([b, c ?? 'D']);
}
CHANGES.push([138, 'D']); // final D rings out

export interface Cue { bar: number; bars: number; t: number; end: number; chord: Chord; solo?: boolean }

export const CUES: Cue[] = (() => {
  const out: Cue[] = [];
  const marks: [number, Chord | null][] = [...CHANGES, [SOLO[0], null] as [number, null]];
  marks.sort((a, b) => a[0] - b[0]);
  marks.forEach(([bar, chord], k) => {
    const nextBar = marks[k + 1]?.[0] ?? T.length - 1;
    const end = k + 1 < marks.length ? T[nextBar] : END;
    out.push({ bar, bars: nextBar - bar, t: T[bar], end, chord: chord ?? 'L1', solo: chord === null });
  });
  return out;
})();

export const barStart = (i: number) => T[Math.max(0, Math.min(T.length - 1, i))];
export const barAt = (t: number) => { let i = 0; while (i + 1 < T.length && T[i + 1] <= t) i++; return i; };
export const BAR_COUNT = T.length - 1;

/** Section names shown over the lane. */
export const SECTIONS: { from: number; name: string }[] = [
  { from: 0, name: 'Intro' },
  { from: FIRST_BAR, name: 'Intră clapele' },
  { from: SOLO[0], name: 'Solo' },
  { from: SOLO[1], name: 'Înapoi în buclă' },
  { from: 134, name: 'Final' },
];
/** Lyric line over a bar (bar index → text). Empty until Gion sends the lyrics. */
export const LYRICS: Record<number, string> = {};
export const sectionAt = (i: number) => [...SECTIONS].reverse().find((s) => i >= s.from)!.name;

export const SONG = {
  title: 'Uită tot ce știi',
  audio: '/audio/armonie/uita.mp3',
  video: '/media/armonie/uita.mp4',
  poster: '/media/armonie/uita.jpg',
};
