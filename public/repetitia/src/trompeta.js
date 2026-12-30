// Someone who cannot play picks up the trumpet: air, spit, a note that will not come, then a long dying moan. Written sample by sample.
export function moan(sr, seed = Math.random() * 1e6 | 0) {
  let s = seed + 1; const r = () => (s = s * 16807 % 2147483647) / 2147483647, k = .94 + r() * .14, len = 3.5, n = Math.floor(sr * len), d = new Float32Array(n);
  // pitch (Hz), strength and wetness over time: a splutter, a squawk that cracks, the moan, the last breath
  const P = [[0, 92], [.34, 128], [.36, 236], [.5, 262], [.62, 238], [.64, 455], [.74, 430], [.76, 205], [.86, 150], [1.02, 150], [1.2, 196], [1.5, 311], [1.78, 344], [1.8, 516], [1.93, 498], [1.95, 322], [2.2, 262], [2.55, 176], [2.95, 104], [3.2, 72], [3.5, 60]];
  const A = [[0, 0], [.04, .35], [.3, .5], [.36, .95], [.6, 1], [.74, .85], [.8, .4], [.88, .1], [1.0, .16], [1.12, .7], [1.5, 1], [1.95, 1], [2.3, .85], [2.8, .55], [3.15, .3], [3.42, 0], [3.5, 0]];
  const W = [[0, 1], [.33, .85], [.4, .3], [.74, .45], [.88, 1], [1.05, .9], [1.35, .3], [1.9, .35], [2.4, .55], [2.8, .9], [3.5, 1]];
  const at = (L, t) => { let i = 1; while (i < L.length - 1 && L[i][0] < t) i++; const [a, x] = L[i - 1], [b, y] = L[i]; return x + (y - x) * Math.min(1, Math.max(0, (t - a) / (b - a))); };
  let ph = 0, jit = 0, gate = 1, gt = 1, next = 0, lp = 0, hp = 0; const F = [[560, 4, .8], [1250, 5, 1], [2400, 5, .7]].map(([f, q, g]) => { const w = 2 * Math.PI * f / sr, al = Math.sin(w) / (2 * q), a0 = 1 + al; return { b: al / a0, a1: -2 * Math.cos(w) / a0, a2: (1 - al) / a0, g: g * q * .55, x1: 0, x2: 0, y1: 0, y2: 0 }; });
  for (let i = 0; i < n; i++) {
    const t = i / sr, wet = at(W, t), amp = at(A, t); jit += (r() - .5) * .012 - jit * .002; const f = at(P, t) * k * (1 + jit * (.6 + wet) + .022 * Math.sin(t * 34) * (t > 1.1 ? 1 : .3)); ph += f / sr; if (ph > 1) ph -= 1;
    if (t > next) { gt = r() < .5 * wet ? .08 + r() * .25 : .75 + r() * .25; next = t + .012 + r() * (.05 - .025 * wet); } gate += (gt - gate) * .006; // spit in the tube opens and closes the sound
    const lip = Math.sin(Math.PI * 2 * ph), buzz = Math.tanh((lip + .45 * Math.sin(Math.PI * ph * 4 + 1)) * (2 + 6 * amp)) - .35, growl = 1 - .38 * wet * (.5 + .5 * Math.sin(Math.PI * 2 * t * 27)), air = (r() * 2 - 1) * (.06 + .3 * wet) * (.4 + .6 * gate);
    const x = (buzz * gate * growl * .8 + air) * amp; let y = x * .3; for (const o of F) { const v = o.b * (x - o.x2) - o.a1 * o.y1 - o.a2 * o.y2; o.x2 = o.x1; o.x1 = x; o.y2 = o.y1; o.y1 = v; y += v * o.g; } lp += (y - lp) * .8; hp += (lp - hp) * .012; d[i] = Math.tanh((lp - hp) * 1.5);
  }
  let mx = 0; for (const v of d) mx = Math.max(mx, Math.abs(v)); for (let i = 0; i < n; i++) d[i] *= .92 / mx; return d;
}
