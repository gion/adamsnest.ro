// Film-like snowfall on a canvas: soft paper-white flakes in three depths.
// `setDensity(0..1)` decides how many flakes fall; the change is eased, so
// scroll or song position can drive it directly.

interface Flake { x: number; y: number; r: number; z: number; sway: number; phase: number; a: number }

export interface Snow {
  setDensity(d: number): void;
  /** Extra sideways push, e.g. from scroll speed (-1..1). */
  setWind(w: number): void;
  destroy(): void;
}

const MAX_FLAKES = 520;

export function snow(canvas: HTMLCanvasElement, opts: { reduced?: boolean; color?: string } = {}): Snow {
  const ctx = canvas.getContext('2d')!;
  const color = opts.color ?? '236,235,230';
  let w = 0, h = 0, dpr = 1;
  let target = 0, density = 0, wind = 0, windNow = 0;
  const flakes: Flake[] = [];

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  const spawn = (top: boolean): Flake => {
    const z = Math.random() ** 1.6; // most flakes far away
    return {
      x: Math.random() * w,
      y: top ? -10 - Math.random() * 40 : Math.random() * h,
      z,
      r: 0.6 + z * 3.2,
      sway: 0.4 + Math.random() * 1.2,
      phase: Math.random() * Math.PI * 2,
      a: 0.35 + z * 0.6,
    };
  };

  // Phones get fewer flakes; area-scaled so a desktop window isn't sparse.
  const cap = () => Math.min(MAX_FLAKES, Math.round((w * h) / 2600));

  let last = performance.now();
  let raf = 0;
  const frame = (now: number) => {
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    density += (target - density) * Math.min(1, dt * 1.6);
    windNow += (wind - windNow) * Math.min(1, dt * 2);
    const want = Math.round(cap() * density);
    while (flakes.length < want) flakes.push(spawn(flakes.length > 8));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    for (let i = flakes.length - 1; i >= 0; i--) {
      const f = flakes[i];
      if (!opts.reduced) {
        f.phase += dt * f.sway;
        f.y += (18 + f.z * 70) * dt;
        f.x += (Math.sin(f.phase) * (6 + f.z * 14) + windNow * (30 + f.z * 120)) * dt;
      }
      if (f.y > h + 10 || f.x < -20 || f.x > w + 20) {
        // Over the target: let it go instead of respawning.
        if (flakes.length > want) { flakes.splice(i, 1); continue; }
        Object.assign(f, spawn(true));
        if (windNow > 0.05 && Math.random() < 0.4) { f.x = -10; f.y = Math.random() * h * 0.6; }
        if (windNow < -0.05 && Math.random() < 0.4) { f.x = w + 10; f.y = Math.random() * h * 0.6; }
      }
      ctx.globalAlpha = f.a;
      ctx.fillStyle = `rgb(${color})`;
      if (f.r > 2.4) {
        // Near flakes are out of focus: a soft disc.
        const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 1.6);
        g.addColorStop(0, `rgba(${color},0.9)`);
        g.addColorStop(1, `rgba(${color},0)`);
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r * 1.6, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);

  return {
    setDensity: (d) => { target = Math.max(0, Math.min(1, d)); },
    setWind: (v) => { wind = Math.max(-1, Math.min(1, v)); },
    destroy: () => { cancelAnimationFrame(raf); ro.disconnect(); },
  };
}

/** Song shared by the homepage section and the greeting page. */
export const CAROL = {
  title: 'Ninge ușor',
  subtitle: 'Nopți, zăpezi, ierni',
  youtube: 'https://www.youtube.com/watch?v=fkfxf4tguAY',
};
