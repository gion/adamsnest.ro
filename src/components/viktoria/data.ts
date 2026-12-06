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
  /** Second in the song where this member is most audible ("Doar …" jumps here). */
  highlight?: number;
}

// Order follows the song: the guitar opens Viktoria, then bass, drums, vocals, keys.
export const CHAPTERS: Chapter[] = [
  {
    id: 'razvan-r', name: 'Răzvan Rusu', role: 'Chitară, voce',
    line: 'Chitarist, vocalist și trompetist. Între concerte, profesor la medicină.',
    photo: '/media/band/razvan-r.jpg', clip: '/media/viktoria/acoustic.mp4', highlight: 5, clipLabel: 'chitare',
  },
  {
    id: 'razvan-m', name: 'Răzvan Moroșanu', role: 'Bas',
    line: 'Basul trupei. Tot el se ocupă de înregistrări și de masterizare.',
    photo: '/media/band/razvan-m.jpg', clip: '/media/viktoria/bass.mp4', highlight: 147, clipLabel: 'bas',
  },
  {
    id: 'andrei', name: 'Andrei Hâncu', role: 'Tobe',
    line: 'Muzician de profesie, cu studio propriu. Cel mai tehnic dintre noi.',
    photo: '/media/band/andrei.jpg', clip: '/media/viktoria/drums.mp4', highlight: 20, clipLabel: 'tobe',
  },
  {
    id: 'vlad', name: 'Vlad Alui Gheorghe', role: 'Voce, chitară',
    line: 'Vocea din „Viktoria” și chitara electrică.',
    photo: '/media/band/vlad.jpg', clip: '/media/viktoria/vocals.mp4', highlight: 46, clipLabel: 'voce',
  },
  {
    id: 'gion', name: 'Bogdan „gion”', role: 'Clape',
    line: 'Cel mai nou în cuib și geek-ul tehnic al trupei.',
    photo: '/media/band/gion.jpg', clip: '/media/viktoria/keys.mp4', highlight: 0, clipLabel: 'clape',
    link: { href: 'https://gion.here', label: 'experimente pe gion.here' },
  },
];
