// Photos in the album, top of the stack first. To use real photos, drop files in
// public/photos/ and set `src` (e.g. '/photos/control-2024.jpg'); the stylized
// placeholder is only drawn when `src` is missing. `memberId` makes the polaroid
// flippable, with that member's mini-instrument on the back.
import type { MemberId } from '../../../scripts/band';

export interface Photo {
  src?: string;
  caption: string;
  alt: string;
  memberId?: MemberId;
  /** Resting tilt of the polaroid, degrees. */
  tilt: number;
}

export const PHOTOS: Photo[] = [
  { caption: 'Control Club, 2024', alt: 'Trupa pe scenă, lumini roșii și galbene', tilt: -3 },
  { caption: 'Andrei, soundcheck', alt: 'Andrei la tobe', memberId: 'andrei', tilt: 2.5 },
  { caption: 'ARTmania', alt: 'Răzvan M. cântând la bas', memberId: 'razvan-m', tilt: -2 },
  { caption: 'repetiție', alt: 'Trupa la repetiție', tilt: 3.5 },
  { caption: 'Răzvan R., Iași', alt: 'Răzvan R. la microfon, cu chitara', memberId: 'razvan-r', tilt: -3.5 },
  { caption: 'Vlad, solo-ul lung', alt: 'Vlad cântând la chitară', memberId: 'vlad', tilt: 2 },
  { caption: 'gion & clapele', alt: 'gion la clape', memberId: 'gion', tilt: -1.5 },
  { caption: 'după concert ♥', alt: 'Trupa după concert, cu publicul', tilt: 1.5 },
];
