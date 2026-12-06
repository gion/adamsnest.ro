import { MEMBER_INFO, type MemberId } from '../../../scripts/band';

export interface Stop {
  id: string;
  station: string;
  label: string;
  color: string;
  member?: MemberId;
}

const memberStop = (member: MemberId, station: string): Stop => ({
  id: member, station, label: MEMBER_INFO[member].short, color: MEMBER_INFO[member].color, member,
});

export const STOPS: Stop[] = [
  memberStop('andrei', 'Podu Roș'),
  memberStop('razvan-m', 'Tătărași'),
  memberStop('razvan-r', 'Piața Unirii'),
  memberStop('vlad', 'Copou'),
  memberStop('gion', 'Păcurari'),
  { id: 'concerte', station: 'Centru', label: 'Concerte', color: '#e8c26a' },
  { id: 'discografie', station: 'Gara', label: 'Discografie', color: '#f1ede4' },
  { id: 'asculta', station: 'Capăt de linie', label: 'Ascultă', color: '#1ed760' },
];
