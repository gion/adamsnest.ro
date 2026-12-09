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
}

export const MILESTONES: Milestone[] = [
  {
    id: 'inceput', date: '2017-01-01', when: '2017',
    title: 'Două chitare, în Iași.',
    text: "Adam's Nest începe ca un duo acustic-alternativ: două chitare și o voce.",
  },
  {
    id: 'ep', date: '2018-04-01', when: 'aprilie 2018',
    title: "EP-ul Adam's Nest.",
    text: 'Primul EP, doar digital. După el, duo-ul începe să devină trupă.',
  },
  {
    id: 'irezistibil', date: '2020-07-20', when: '20 iulie 2020',
    title: 'Irezistibil.',
    text: 'Primul album, lansat online în vara pandemiei. Concertul de lansare vine două săptămâni mai târziu.',
  },
  {
    id: 'cinci', date: '2026-05-28', when: 'mai 2026',
    title: 'Cinci pe scenă.',
    text: 'După câteva concerte în formulă nouă, o spun oficial: de acum sunt cinci, cu Gion la clape.',
  },
  {
    id: 'plecari', date: '2025-02-06', when: '6 februarie 2025',
    title: 'Plecări.',
    text: 'Al doilea album.',
  },
];

/**
 * Which stems of "Viktoria" play from a given date on. Stems map to members as in
 * scripts/band.ts: razvan-r = both guitars, vlad = vocals, razvan-m = bass,
 * andrei = drums, gion = keys. Labels name instruments, not people, because the
 * lineup changed over the years.
 * TODO(gion): confirm when bass/drums and keys came in; these dates are estimates.
 */
export interface Era { from: string; on: MemberId[]; label: string }
export const ERAS: Era[] = [
  { from: '2017-01-01', on: ['razvan-r', 'vlad'], label: 'chitare și voce' },
  { from: '2019-03-01', on: ['razvan-r', 'vlad', 'razvan-m', 'andrei'], label: 'intră basul și tobele' },
  { from: '2026-04-01', on: ['razvan-r', 'vlad', 'razvan-m', 'andrei', 'gion'], label: 'intră clapele' },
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
