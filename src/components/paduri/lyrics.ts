// "Păduri": song sections, with the times (seconds into the song) where each
// sung line starts and ends. Measured on a Demucs vocal stem (htdemucs_6s):
// phrase onsets and the short dips between them. Each section is one scene.
export type SceneId = 'intro' | 'spuma' | 'teritorii' | 'iarna' | 'harpa' | 'noapte' | 'bataie' | 'final';

export interface Line { start: number; end: number; text: string }
export interface Section { scene: SceneId; label: string; start: number; lines: Line[] }

export const SONG = {
  title: 'Păduri',
  src: '/audio/paduri/paduri.mp3',
  /** Fallback until the file is decoded; the real length replaces it. */
  duration: 140.4,
};

const L = (start: number, end: number, text: string): Line => ({ start, end, text });

export const SECTIONS: Section[] = [
  { scene: 'intro', label: 'Adam’s Nest · Păduri', start: 0, lines: [] },
  {
    scene: 'spuma', label: 'I · Toamnă', start: 11.2, lines: [
      L(12.85, 15.65, 'În pădurile de spumă'),
      L(16.55, 18.8, 'Capul meu să doarmă'),
      L(19.45, 22.3, 'Aruncat ca un burete de baie'),
      L(22.5, 25.45, 'După curățenia de toamnă'),
    ],
  },
  {
    scene: 'teritorii', label: 'II · Pace', start: 25.75, lines: [
      L(26.05, 28.6, 'Și între teritorii'),
      L(29.3, 31.8, 'Să punem pace mare'),
      L(32.35, 35.2, 'Să aruncăm colaci de pomană'),
      L(35.7, 37.75, 'Dacă nu mai avem de salvare'),
    ],
  },
  {
    scene: 'iarna', label: 'III · Iarnă, vară', start: 37.85, lines: [
      L(37.95, 41.65, 'Să înghețăm paharele iarna'),
      L(42.3, 44.8, 'Să punem vara peste'),
      L(45.5, 48.1, 'Și-atunci să ne batem cu pietre'),
      L(48.3, 51.25, 'Dacă zăpadă nu mai este'),
    ],
  },
  {
    scene: 'harpa', label: 'IV · Harpa', start: 51.6, lines: [
      L(52.0, 54.55, 'Și toate care au să vină'),
      L(55.25, 57.8, 'Să dăm din arpia frântă'),
      L(58.55, 61.1, 'Să plângem fără milă'),
      L(61.85, 64.55, 'Care mai are ochi să plângă'),
    ],
  },
  {
    scene: 'noapte', label: 'V · Noapte', start: 64.7, lines: [
      L(64.9, 67.4, 'Și-i noapte încontinuu'),
      L(67.8, 70.8, 'Ținem ziua pentru piese'),
      L(71.35, 74.3, 'Ce frumoasă este lumea'),
      L(74.5, 77.5, 'Când încetează să îți pese.'),
    ],
  },
  { scene: 'bataie', label: 'Bulgări, apoi pietre', start: 78.5, lines: [] },
  // the last section is sung on "o", no words
  {
    scene: 'final', label: 'Final · Noapte, încontinuu', start: 106.5, lines: [
      L(108.2, 113.1, 'Ooo, ooo, ooooo'),
      L(114.75, 119.3, 'Ooo, ooo, ooooo'),
      L(120.45, 125.7, 'Ooo, ooo, ooo, ooooo'),
      L(127.75, 132.25, 'Ooo, ooooo.'),
    ],
  },
];

export const sectionOf = (scene: SceneId) => SECTIONS.find((s) => s.scene === scene)!;
