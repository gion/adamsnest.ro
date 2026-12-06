import type { MemberId } from '../../scripts/band';

export interface Chapter {
  id: MemberId;
  name: string;
  role: string;
  /** Short line about the person. Keep to facts the band confirmed. */
  line: string;
  photo: string;
  clip: string;
  clipLabel: string;
  link?: { href: string; label: string };
}

// Order builds the song bottom-up: rhythm section first, keys last.
export const CHAPTERS: Chapter[] = [
  {
    id: 'andrei', name: 'Andrei Hâncu', role: 'Tobe',
    line: 'Muzician de profesie, cu studio propriu. Cel mai tehnic dintre noi.',
    photo: '/media/band/andrei.jpg', clip: '/media/viktoria/drums.mp4', clipLabel: 'tobe',
  },
  {
    id: 'razvan-m', name: 'Răzvan Moroșanu', role: 'Bas',
    line: 'Linia de bas pe care stă restul piesei.',
    photo: '/media/band/razvan-m.jpg', clip: '/media/viktoria/bass.mp4', clipLabel: 'bas',
  },
  {
    id: 'razvan-r', name: 'Răzvan Rusu', role: 'Chitară, voce',
    line: 'Profesor la medicină. Chitara acustică a trupei. Cântă și la trompetă.',
    photo: '/media/band/razvan-r.jpg', clip: '/media/viktoria/acoustic.mp4', clipLabel: 'chitară',
  },
  {
    id: 'vlad', name: 'Vlad Alui Gheorghe', role: 'Voce, chitară',
    line: 'Vocea din „Viktoria” și chitara electrică.',
    photo: '/media/band/vlad.jpg', clip: '/media/viktoria/vocals.mp4', clipLabel: 'voce',
  },
  {
    id: 'gion', name: 'Bogdan „gion”', role: 'Clape',
    line: 'Cel mai nou în cuib și geek-ul tehnic al trupei.',
    photo: '/media/band/gion.jpg', clip: '/media/viktoria/keys.mp4', clipLabel: 'clape',
    link: { href: 'https://gion.here', label: 'experimente pe gion.here' },
  },
];
