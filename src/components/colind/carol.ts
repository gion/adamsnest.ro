// One <audio> for the carol, shared by every button on the page.
// The file starts at 0:25 of the original, where the lyrics begin.
import { track } from '../../scripts/analytics';

let audio: HTMLAudioElement | null = null;
const listeners = new Set<(playing: boolean) => void>();

export function carol(src: string): HTMLAudioElement {
  if (audio) return audio;
  audio = new Audio(src);
  audio.preload = 'none';
  const emit = () => listeners.forEach((fn) => fn(!audio!.paused));
  audio.addEventListener('play', emit);
  audio.addEventListener('pause', emit);
  audio.addEventListener('ended', emit);
  return audio;
}

export function onCarol(fn: (playing: boolean) => void) {
  listeners.add(fn);
}

export async function playCarol(src: string, where: string) {
  const a = carol(src);
  try {
    await a.play();
    track('music_playback_changed', { song: 'ninge-usor', playing: true, where });
  } catch { /* blocked: the button stays in "play" state */ }
}

export function pauseCarol() {
  if (audio && !audio.paused) {
    audio.pause();
    track('music_playback_changed', { song: 'ninge-usor', playing: false });
  }
}

export function carolPlaying() {
  return !!audio && !audio.paused;
}
