// What the player unlocks as they clear speaker stacks. Members board the van
// first (one seat each), then band facts and links. Facts are placeholders the
// band should check before launch.
import { MEMBER_INFO, type MemberId } from '../../../scripts/band';

export type Reward =
  | { at: number; kind: 'member'; id: MemberId; line: string }
  | { at: number; kind: 'fact'; title: string; line: string; href?: string; cta?: string };

export const SEAT_ORDER: MemberId[] = ['andrei', 'razvan-m', 'vlad', 'razvan-r', 'gion'];

export const REWARDS: Reward[] = [
  { at: 1, kind: 'member', id: 'andrei', line: 'Pornește ritmul. Muzician de meserie, cu studio propriu.' },
  { at: 3, kind: 'member', id: 'razvan-m', line: 'Basul care ține duba pe drum. Tot el se ocupă de înregistrări și master.' },
  { at: 5, kind: 'member', id: 'vlad', line: 'A doua chitară și a doua voce.' },
  { at: 7, kind: 'member', id: 'razvan-r', line: 'Voce, chitară și, când e cazul, trompetă.' },
  { at: 9, kind: 'member', id: 'gion', line: 'Cel mai nou în cuib și tocilarul de serviciu.', },
  { at: 12, kind: 'fact', title: 'Trupa e completă!', line: 'Adam’s Nest, rock alternativ din Iași.' },
  { at: 15, kind: 'fact', title: 'Plecări (2025)', line: 'Cel mai nou album. Ascultă-l pe Spotify.', href: 'https://open.spotify.com/artist/16Aaw2KKbNHol99mlEY5Fu', cta: 'Spotify' },
  { at: 20, kind: 'fact', title: 'Irezistibil (2020)', line: 'Și tot ce a fost înainte, pe Bandcamp.', href: 'https://adamsnest.bandcamp.com', cta: 'Bandcamp' },
  { at: 25, kind: 'fact', title: 'Din culise', line: 'Repetiții, drumuri, concerte.', href: 'https://www.instagram.com/adams.nest/', cta: 'Instagram' },
  { at: 30, kind: 'fact', title: 'Vino la concert', line: 'Datele noi apar întâi pe Facebook.', href: 'https://www.facebook.com/adamsnestt/', cta: 'Facebook' },
  { at: 40, kind: 'fact', title: 'Ai ajuns în cuib.', line: 'Gata, ești fan oficial. Dă-i share.' },
];

export function memberTitle(id: MemberId): string {
  const m = MEMBER_INFO[id];
  return `${m.short} urcă în dubă · ${m.role}`;
}

export const MEMBER_LINKS: Partial<Record<MemberId, { href: string; cta: string }>> = {
  gion: { href: 'https://gion.here', cta: 'gion.here' },
};
