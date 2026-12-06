// The backstage map. # wall, . pick, o setlist sheet, C sound desk (techs
// only), - desk door (techs only), P player start. Built from a left half
// mirrored around column 10, so it stays symmetric.
import type { MemberId } from '../../scripts/band';

const HALF = [
  '###########',
  '#....#....#',
  '#o##.#.##.#',
  '#..........',
  '#.##.#.####',
  '#....#....#',
  '####.###.##',
  '####.......',
  '####.#.###-',
  '####.#.#CCC',
  '####.#.#CCC',
  '####.#.####',
  '####.......',
  '####.#.####',
  '#....#....#',
  '#.##.###.##',
  '#o.#......P',
  '##.#.#.####',
  '#....#....#',
  '#.###.###.#',
  '#..........',
  '###########',
];

export const MAP = HALF.map((h) => h + h.slice(0, -1).split('').reverse().join(''));
export const W = MAP[0].length;
export const H = MAP.length;

export const PLAYER_START = { x: 10, y: 16 };
export const DESK = { x: 10, y: 9 };
export const DOOR = { x: 10, y: 8 };
export const DESK_EXIT = { x: 10, y: 7 };

/** Five zones of the backstage, one per member: clear a zone and that member's stem joins. */
export const ZONES: { id: MemberId; label: string; name: string }[] = [
  { id: 'gion', label: 'Clape', name: 'Gion' },
  { id: 'vlad', label: 'Chitare', name: 'Vlad' },
  { id: 'razvan-r', label: 'Voce', name: 'Răzvan R.' },
  { id: 'razvan-m', label: 'Bas', name: 'Răzvan M.' },
  { id: 'andrei', label: 'Tobe', name: 'Andrei' },
];

export function zoneOf(x: number, y: number): number {
  if (y <= 5) return 0;
  if (y <= 13) return x <= 10 ? 1 : 2;
  if (y <= 17) return 3;
  return 4;
}

export const cell = (x: number, y: number): string => (y < 0 || y >= H || x < 0 || x >= W ? '#' : MAP[y][x]);
export const openForPlayer = (x: number, y: number): boolean => '.o P'.includes(cell(x, y));
export const openForTech = (x: number, y: number): boolean => cell(x, y) !== '#';
