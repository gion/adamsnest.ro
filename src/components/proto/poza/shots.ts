// Where each member sits in the group photo and where the camera lands on them.
// All values are fractions of the photo (0..1), so they survive any resolution.
//
// To use the real photo later:
//   1. Set PHOTO.src to the group shot (same aspect as width/height, e.g. 1600×1000).
//   2. Optionally set `cutout` for each member: a transparent PNG cut out of that
//      same photo, exported at the size of `box` (it's drawn exactly over the box,
//      so it "pops" forward when focused while the photo behind gets dimmed).
//   3. Adjust `box` to wrap each person and `focus` (x/y = point to center,
//      zoom = magnification relative to the whole photo fitted on screen).
import type { MemberId } from '../../../scripts/band';

export type Kind = 'drums' | 'bass' | 'guitar' | 'guitar-vox' | 'keys';

export interface Shot {
  id: MemberId;
  kind: Kind;
  box: { x: number; y: number; w: number; h: number };
  focus: { x: number; y: number; zoom: number };
  z: number;
  cutout?: string;
}

export const PHOTO: { width: number; height: number; src?: string; alt: string } = {
  width: 1600,
  height: 1000,
  src: undefined,
  alt: "Adam's Nest pe scenă: Andrei la tobe, Răzvan M. la bas, Răzvan R. și Vlad la chitare, gion la clape",
};

/** Order in which the camera visits members (and the song builds up). */
export const ORDER: MemberId[] = ['andrei', 'razvan-m', 'razvan-r', 'vlad', 'gion'];

const shot = (id: MemberId, kind: Kind, x: number, y: number, w: number, h: number, zoom: number, z: number): Shot => ({
  id, kind, z, box: { x, y, w, h }, focus: { x: x + w / 2, y: y + h * 0.46, zoom },
});

export const SHOTS: Record<MemberId, Shot> = {
  andrei: shot('andrei', 'drums', 0.38, 0.38, 0.24, 0.36, 3.4, 1),
  'razvan-m': shot('razvan-m', 'bass', 0.07, 0.27, 0.165, 0.58, 3.1, 2),
  'razvan-r': shot('razvan-r', 'guitar-vox', 0.235, 0.26, 0.176, 0.62, 3, 3),
  vlad: shot('vlad', 'guitar', 0.585, 0.26, 0.176, 0.62, 3, 3),
  gion: shot('gion', 'keys', 0.775, 0.33, 0.179, 0.52, 3.1, 2),
};
