import { u } from '../../../scripts/url';
// What the player unlocks as they clear columns: members join the film strip
// first (names and lines shared with the Viktoria page), then band links.
import { CHAPTERS, type Chapter } from '../../viktoria/data';

export type Reward =
  | { at: number; kind: 'member'; member: Chapter; index: number }
  | { at: number; kind: 'fact'; title: string; line: string; href?: string; cta?: string };

// The game keeps its own boarding order (rhythm section first, keys last),
// independent of the Viktoria page's chapter order.
const ORDER = ['andrei', 'razvan-m', 'razvan-r', 'vlad', 'gion'];
export const MEMBERS = [...CHAPTERS].sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));

export const REWARDS: Reward[] = [
  ...MEMBERS.map((member, index) => ({ at: 1 + index * 2, kind: 'member' as const, member, index })),
  { at: 12, kind: 'fact', title: 'Trupa e completă', line: 'Adam’s Nest, rock alternativ din Iași.' },
  { at: 15, kind: 'fact', title: 'Plecări', line: 'Albumul din 2025.', href: 'https://open.spotify.com/artist/16Aaw2KKbNHol99mlEY5Fu', cta: 'Spotify' },
  { at: 20, kind: 'fact', title: 'Irezistibil', line: 'Albumul din 2020, și tot ce a fost înainte.', href: 'https://adamsnest.bandcamp.com', cta: 'Bandcamp' },
  { at: 25, kind: 'fact', title: 'Din culise', line: 'Repetiții, drumuri, concerte.', href: 'https://www.instagram.com/adams.nest/', cta: 'Instagram' },
  { at: 30, kind: 'fact', title: 'Concerte', line: 'Datele noi apar întâi pe Facebook.', href: 'https://www.facebook.com/adamsnestt/', cta: 'Facebook' },
  { at: 40, kind: 'fact', title: 'Ai ajuns în cuib', line: 'Rola e plină.' },
];

export const face = (id: string) => u(`/img/joc/${id}.webp`);
