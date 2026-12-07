// Gion's real Rhodes clips, filmed from above, one per chord. Until they exist
// this stays empty and the game uses the synth + a drawn keyboard.
// video: muted top-down clip; audio: the same take as mp3;
// onset: seconds from the start of the file to the moment the chord sounds.
import type { Chord } from './chart';

export interface Clip { video: string; audio: string; onset: number; poster?: string }

export const CLIPS: Partial<Record<Chord, Clip>> = {};
