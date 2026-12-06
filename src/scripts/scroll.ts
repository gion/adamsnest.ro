import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let velocity = 0;

if (!reducedMotion) {
  const lenis = new Lenis({ lerp: 0.12 });
  lenis.on('scroll', (e: { velocity: number }) => {
    velocity = e.velocity;
    ScrollTrigger.update();
  });
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}

// Expose smoothed scroll speed (0..1) as a CSS variable for scroll-reactive visuals.
const root = document.documentElement;
let smooth = 0;
gsap.ticker.add(() => {
  smooth += (Math.min(Math.abs(velocity) / 40, 1) - smooth) * 0.15;
  velocity *= 0.9;
  root.style.setProperty('--scroll-speed', smooth.toFixed(3));
});

/** Smoothed absolute scroll speed, 0..1. */
export function scrollSpeed(): number {
  return smooth;
}

export { gsap, ScrollTrigger };
