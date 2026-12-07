// Scenes for „Poza perfectă”. Coordinates are in source-image pixels.
// focus = the area that must stay inside the viewfinder; faces = circles the
// camera "detects" (cx, cy, r) in the photo.

export type Who = 'andrei' | 'vlad' | 'gion' | 'razvan-r' | 'razvan-m';

export const NAMES: Record<Who, string> = {
  andrei: 'Andrei',
  vlad: 'Vlad',
  gion: 'Gion',
  'razvan-r': 'Răzvan R.',
  'razvan-m': 'Răzvan M.',
};

export interface Face { who: Who; x: number; y: number; r: number }
export interface Scene {
  id: string;
  title: string;
  src: string; // path under public/
  w: number;
  h: number;
  aspect: number; // viewfinder width / height
  focus: { x: number; y: number; w: number; h: number };
  faces: Face[];
}

const portrait = (who: Who, x: number, y: number, r: number): Scene => ({
  id: who,
  title: `Portret · ${NAMES[who]}`,
  src: `/media/band/${who}.jpg`,
  w: 960, h: 1200, aspect: 4 / 5,
  focus: { x: Math.max(0, x - 380), y: Math.max(0, y - 300), w: 760, h: 950 },
  faces: [{ who, x, y, r }],
});

export const PORTRAITS: Scene[] = [
  portrait('andrei', 288, 420, 95),
  portrait('vlad', 655, 360, 80),
  portrait('gion', 590, 360, 85),
  portrait('razvan-r', 440, 340, 72),
  portrait('razvan-m', 432, 365, 72),
];

export const GROUPS: Scene[] = [
  {
    id: 'wall', title: 'La zid · toată trupa', src: '/media/band/wall.jpg', w: 1536, h: 1024, aspect: 4 / 3,
    focus: { x: 270, y: 200, w: 1060, h: 560 },
    faces: [
      { who: 'andrei', x: 335, y: 365, r: 45 },
      { who: 'vlad', x: 543, y: 330, r: 45 },
      { who: 'gion', x: 800, y: 320, r: 45 },
      { who: 'razvan-r', x: 1075, y: 340, r: 42 },
      { who: 'razvan-m', x: 1265, y: 300, r: 45 },
    ],
  },
  {
    id: 'street', title: 'Noaptea, pe stradă', src: '/media/band/street.jpg', w: 1536, h: 1024, aspect: 4 / 3,
    focus: { x: 410, y: 330, w: 680, h: 520 },
    faces: [
      { who: 'razvan-r', x: 475, y: 425, r: 30 },
      { who: 'vlad', x: 610, y: 405, r: 30 },
      { who: 'gion', x: 785, y: 405, r: 32 },
      { who: 'razvan-m', x: 875, y: 405, r: 28 },
      { who: 'andrei', x: 1000, y: 430, r: 30 },
    ],
  },
  {
    id: 'tvr', title: 'În platou, la TVR Iași', src: '/media/band/tvr.jpg', w: 1536, h: 1152, aspect: 4 / 3,
    focus: { x: 0, y: 260, w: 1380, h: 520 },
    faces: [
      { who: 'gion', x: 140, y: 520, r: 150 },
      { who: 'andrei', x: 605, y: 600, r: 55 },
      { who: 'razvan-m', x: 822, y: 350, r: 50 },
      { who: 'razvan-r', x: 1012, y: 405, r: 52 },
      { who: 'vlad', x: 1245, y: 415, r: 90 },
    ],
  },
];

/** Two random portraits, then the three group shots. */
export function pickScenes(): Scene[] {
  const p = [...PORTRAITS].sort(() => Math.random() - 0.5).slice(0, 2);
  return [...p, ...GROUPS];
}

// What goes wrong. `fx` is the CSS class that shows it on the face.
export interface Bad { id: string; label: string; min: number; max: number; weight: number }
export const BAD: Bad[] = [
  { id: 'blink', label: 'ochi închiși', min: 0.16, max: 0.34, weight: 4 },
  { id: 'scratch', label: 'se scarpină', min: 0.6, max: 1.2, weight: 3 },
  { id: 'away', label: 'se uită în altă parte', min: 0.6, max: 1.3, weight: 3 },
  { id: 'talk', label: 'vorbește', min: 0.5, max: 1.0, weight: 2 },
  { id: 'sneeze', label: 'strănută', min: 0.35, max: 0.6, weight: 1 },
];

export const ROLL = 10; // frames on the film roll
export const ALBUM = 5; // perfect shots needed
