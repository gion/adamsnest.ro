// Songs the slingshot game can be played with. Each has its own stage photo
// (where people stand differs per gig), its own slices to light up, and five
// synced 40 s loops in public/audio/<audio>/ (one per member).
import type { MemberId } from '../../../scripts/band';

export interface Spot { label: string; at: number; from: number; to: number }
export interface Song {
  id: string;
  title: string;
  venue: string;
  photo: string;
  /** Muted B&W stage video drawn instead of the photo once it plays. */
  video?: string;
  /** The video is cut from the same 40 s as the audio loops: keep them in step. */
  videoSync?: boolean;
  /** Photo height / width. */
  aspect: number;
  audio: string;
  /** Linear gain per member loop when they join (default 1). */
  gain?: Partial<Record<MemberId, number>>;
  /** Left to right as they stand on stage. */
  spots: Record<MemberId, Spot>;
}

export const SONGS: Song[] = [
  {
    id: 'viktoria',
    title: 'Viktoria',
    venue: 'live la TVR Iași',
    photo: '/media/viktoria/wide.jpg',
    // The only frontal wide shot in the TVR edit is 4 s, so it loops on its own.
    video: '/media/viktoria/wide.mp4',
    aspect: 464 / 1280,
    audio: 'scena',
    gain: { gion: 1.25 },
    spots: {
      gion: { label: 'Clape', at: 0.17, from: 0.03, to: 0.245 },
      vlad: { label: 'Voce', at: 0.33, from: 0.2, to: 0.39 },
      andrei: { label: 'Tobe', at: 0.47, from: 0.37, to: 0.55 },
      'razvan-r': { label: 'Acustică', at: 0.64, from: 0.52, to: 0.73 },
      'razvan-m': { label: 'Bas', at: 0.83, from: 0.74, to: 0.92 },
    },
  },
  {
    id: 'manifest',
    title: 'Manifest',
    venue: 'live la Q-Fest, 1 octombrie 2026',
    photo: '/media/manifest/stage.jpg',
    // One continuous camera, same 93.5–133.5 s window as the loops.
    video: '/media/manifest/stage.mp4',
    videoSync: true,
    aspect: 592 / 1280,
    audio: 'manifest',
    // Vocals and keys take turns in this section; lift the quieter vocal loop.
    gain: { vlad: 1.8 },
    spots: {
      gion: { label: 'Clape', at: 0.11, from: 0.02, to: 0.2 },
      vlad: { label: 'Voce', at: 0.35, from: 0.26, to: 0.43 },
      'razvan-r': { label: 'Chitară', at: 0.6, from: 0.53, to: 0.68 },
      andrei: { label: 'Tobe', at: 0.73, from: 0.66, to: 0.79 },
      'razvan-m': { label: 'Bas', at: 0.87, from: 0.77, to: 0.99 },
    },
  },
];
