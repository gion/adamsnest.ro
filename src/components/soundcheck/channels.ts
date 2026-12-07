// The five channels on Gabi's desk, left to right as the band stands on stage.
// Stems: piano+other → Gion, guitar → Vlad, vocals → Răzvan R., bass → Răzvan M.,
// drums → Andrei (same mapping as the "Mai mult" rhythm game).
import type { MemberId } from '../../scripts/band';

export interface Channel {
  id: MemberId;
  label: string;
  name: string;
  /** Used in captions: "Din scenă: {the} mai tare." */
  the: string;
  /** Where the fader should sit (0 = bottom, 1 = top). */
  target: number;
}

export const CHANNELS: Channel[] = [
  { id: 'gion', label: 'Clape', name: 'Gion', the: 'clapele', target: 0.64 },
  { id: 'vlad', label: 'Chitare', name: 'Vlad', the: 'chitările', target: 0.66 },
  { id: 'razvan-r', label: 'Voce', name: 'Răzvan R.', the: 'vocea', target: 0.72 },
  { id: 'razvan-m', label: 'Bas', name: 'Răzvan M.', the: 'basul', target: 0.6 },
  { id: 'andrei', label: 'Tobe', name: 'Andrei', the: 'tobele', target: 0.68 },
];
