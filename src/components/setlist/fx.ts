import { audioCtx } from './stems';
// Small synthesized sounds and haptics for the runner. No samples: a few
// oscillators and a noise buffer on the shared AudioContext.
//
// Haptics: navigator.vibrate works on Android (Chrome, Firefox). iOS Safari has
// no Vibration API; since iOS 18 toggling an <input type="checkbox" switch>
// gives a short tick, which we trigger through a hidden label. It only fires
// inside a user gesture, so on iPhone you feel jump/duck, not crashes.

export interface Fx {
  jump(): void;
  duck(): void;
  hit(): void;
  collect(step: number): void;
  join(): void;
  turn(): void;
  muted: boolean;
}

export function createFx(): Fx {
  let out: GainNode | null = null;
  let noise: AudioBuffer | null = null;
  let iosSwitch: HTMLLabelElement | null = null;

  if (!('vibrate' in navigator)) {
    iosSwitch = document.createElement('label');
    iosSwitch.setAttribute('aria-hidden', 'true');
    iosSwitch.style.cssText = 'position:fixed;left:-100px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.setAttribute('switch', '');
    input.tabIndex = -1;
    iosSwitch.append(input);
    document.body.append(iosSwitch);
  }

  function buzz(ms: number | number[]) {
    if ('vibrate' in navigator) { try { navigator.vibrate(ms); } catch { /* ignore */ } }
    else iosSwitch?.click();
  }

  function graph() {
    const [ctx] = audioCtx();
    if (!out) {
      out = ctx.createGain();
      out.gain.value = 0.55;
      out.connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    return ctx;
  }

  function whoosh(from: number, to: number, dur: number, level: number) {
    const ctx = graph();
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 1.4;
    bp.frequency.setValueAtTime(from, t);
    bp.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(level, t + dur * 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(bp).connect(g).connect(out!);
    src.start(t);
    src.stop(t + dur + 0.05);
  }

  function tone(freq: number, dur: number, level: number, type: OscillatorType = 'sine', to?: number, delay = 0) {
    const ctx = graph();
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(level, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(out!);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  // A minor pentatonic-ish ladder, so a run of pickups climbs.
  const LADDER = [0, 3, 5, 7, 10, 12, 15, 17];

  const api: Fx = {
    muted: false,
    jump() {
      buzz(12);
      if (api.muted) return;
      whoosh(500, 2400, 0.22, 0.35);
    },
    duck() {
      buzz(12);
      if (api.muted) return;
      whoosh(1800, 300, 0.24, 0.3);
    },
    hit() {
      buzz([40, 30, 60]);
      if (api.muted) return;
      tone(140, 0.35, 0.9, 'sine', 45);
      whoosh(900, 200, 0.18, 0.5);
    },
    collect(step) {
      if (api.muted) return;
      const semi = LADDER[step % LADDER.length];
      tone(880 * Math.pow(2, semi / 12), 0.12, 0.16, 'triangle');
    },
    join() {
      buzz([15, 40, 15]);
      if (api.muted) return;
      [0, 7, 12].forEach((s, i) => tone(440 * Math.pow(2, s / 12), 0.5, 0.12, 'triangle', undefined, i * 0.06));
    },
    turn() {
      buzz(10);
      if (api.muted) return;
      whoosh(300, 1200, 0.3, 0.3);
    },
  };
  return api;
}
