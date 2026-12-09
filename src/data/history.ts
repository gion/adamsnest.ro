// Band history for /istoric: milestones between the concerts, and the eras
// that decide which instruments of "Viktoria" you hear while you scroll.
// Concerts themselves come from concerts.ts (CONCERTS), not from here.
import type { MemberId } from '../scripts/band';

export interface Milestone {
  id: string;
  /** YYYY-MM-DD, used only for ordering. */
  date: string;
  /** What we show as the date. */
  when: string;
  title: string;
  text: string;
  /** release = album/EP; lineup = who's in the band. Used by the filters. */
  type: 'release' | 'lineup';
  /** Date deduced, not stated anywhere: shown as "probabil". */
  probable?: boolean;
}

export const MILESTONES: Milestone[] = [
  {
    id: 'inceput', date: '2017-01-01', when: '2017', type: 'lineup',
    title: 'Două chitare, în Iași.',
    text: "Adam's Nest începe ca un duo acustic-alternativ: Vlad și Răzvan Rusu, două chitare și voci.",
  },
  {
    id: 'ep', date: '2018-04-01', when: 'aprilie 2018', type: 'release',
    title: "EP-ul Adam's Nest.",
    text: 'Primul EP, doar digital. După el, duo-ul începe să devină trupă.',
  },
  {
    id: 'gabi', date: '2019-03-09', when: '9 martie 2019', type: 'lineup',
    title: 'Intră basul.',
    text: 'Gabriel Belcescu la bas, la LondoHome, în București: prima seară documentată în trei. Debutul lui real poate fi mai devreme.',
  },
  {
    id: 'andrei', date: '2019-03-15', when: '15 martie 2019', type: 'lineup', probable: true,
    title: 'Intră tobele.',
    text: 'Andrei Hâncu la tobe. Deschiderea pentru byron, la Iași, e primul concert anunțat în patru.',
  },
  {
    id: 'irezistibil', date: '2020-07-20', when: '20 iulie 2020', type: 'release',
    title: 'Irezistibil.',
    text: 'Primul album, lansat online în vara pandemiei. Concertul de lansare vine două săptămâni mai târziu.',
  },
  {
    id: 'razvanm', date: '2023-07-01', when: 'vara lui 2023', type: 'lineup',
    title: 'Răzvan Moroșanu la bas.',
    text: 'Gabi pleacă, iar basul trece la Răzvan Moroșanu, care de atunci face și înregistrările trupei. Primul concert în care apare creditat: Sinestezia, în octombrie.',
  },
  {
    id: 'plecari', date: '2025-02-06', when: '6 februarie 2025', type: 'release',
    title: 'Plecări.',
    text: 'Al doilea album.',
  },
  {
    id: 'gion', date: '2026-03-20', when: '20 martie 2026', type: 'lineup',
    title: 'Intră clapele. Cinci pe scenă.',
    text: 'Gion urcă prima dată pe scenă cu trupa, la Negru Zi, în seara electro-acustică. De aici, Adam’s Nest sunt cinci.',
  },
];

/**
 * Which stems of "Viktoria" play from a given date on. Stems map to members as in
 * scripts/band.ts: razvan-r = both guitars, vlad = vocals, razvan-m = bass,
 * andrei = drums, gion = keys. Labels name instruments, not people, because the
 * lineup changed over the years.
 * Bass 9 Mar 2019 (Gabi, LondoHome, ProgNotes), drums 15 Mar 2019 (Andrei, probable), keys 20 Mar 2026 (confirmed by gion). The bass strip covers both bassists.
 */
export interface Era { from: string; on: MemberId[]; label: string }
export const ERAS: Era[] = [
  { from: '2017-01-01', on: ['razvan-r', 'vlad'], label: 'chitare și voce' },
  { from: '2019-03-09', on: ['razvan-r', 'vlad', 'razvan-m'], label: 'intră basul' },
  { from: '2019-03-15', on: ['razvan-r', 'vlad', 'razvan-m', 'andrei'], label: 'intră tobele' },
  { from: '2026-03-20', on: ['razvan-r', 'vlad', 'razvan-m', 'andrei', 'gion'], label: 'intră clapele' }, // Gion's first show: Negru Zi, 20 Mar 2026 (confirmed by gion)
];

export const DUO: Era = { from: '', on: ['razvan-r', 'vlad'], label: 'în duo, ca la început' };
export const eraAt = (isoDate: string): Era =>
  [...ERAS].reverse().find((e) => isoDate.slice(0, 10) >= e.from) ?? ERAS[0];

/** Mixer strips, in the order shown on the page. */
export const STRIPS: { id: MemberId; label: string }[] = [
  { id: 'razvan-r', label: 'Chitări' },
  { id: 'vlad', label: 'Voce' },
  { id: 'razvan-m', label: 'Bas' },
  { id: 'andrei', label: 'Tobe' },
  { id: 'gion', label: 'Clape' },
];
