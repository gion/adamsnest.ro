// What people do when nobody asks them to do anything: shift their weight, look around, scratch their nose, tune.
import * as T from 'three';
import { lick } from './idle.js';
import { SONGS } from './audio.js';
const V = (x, y, z) => new T.Vector3(x, y, z), Q = () => new T.Quaternion(), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), rnd = (a, b) => a + Math.random() * (b - a), ease = (x) => x * x * (3 - 2 * x), pick = (a) => a[Math.random() * a.length | 0];
// how each of them moves with the music: head, hips, knees, foot
const FEEL = { andrei: [1.3, 0, 0, 0], vlad: [.9, 1.25, .8, 1], 'razvan-r': [.8, .8, 1.1, 1], 'razvan-m': [.45, .45, .5, .5], gion: [1.25, 1, 1, 1] };
const DOES = {
  gion: ['nose', 'beard', 'beard', 'head', 'neck', 'roll', 'shake'], vlad: ['phone', 'phone', 'glasses', 'nose', 'head', 'tune', 'beard', 'roll'], 'razvan-r': ['cough', 'cough', 'nose', 'tune', 'neck', 'head', 'shake', 'roll'], 'razvan-m': ['sigh', 'sigh', 'beard', 'nose', 'neck', 'tune', 'roll', 'shake'], andrei: ['stick', 'stick', 'roll', 'spin', 'spin'],
};
const LONG = { phone: 5, cough: 1.9, sigh: 3.2, nose: 2, glasses: 1.5, beard: 2.9, head: 2.7, neck: 3, tune: 4.2, shake: 2.2, roll: 2.8, stick: 2.8, spin: .8, riff: 5, taps: 3.4, warm: 2.6, hum: 2.8, keys: 5, shades: 1.28, flex: 4.1, talk: 2.4 };
// gestures that make a noise; only one of them at a time, and never over a spoken line
const LOUD = { gion: ['keys', 'keys', 'hum'], vlad: ['tune', 'tune', 'riff', 'riff', 'phone', 'hum'], 'razvan-r': ['tune', 'tune', 'riff', 'riff', 'cough', 'warm'], 'razvan-m': ['tune', 'tune', 'riff', 'riff', 'sigh'], andrei: ['taps', 'taps', 'taps', 'hum'] };
/* what is heard during a gesture, in seconds from its start; the hands follow the same list */
function score(id, k, d, song) {
  if (k == 'tune') { const s = Math.random() * 3 | 0, e = [[.2, 1], [.44, 2], [.7, 3]].map(([u, i]) => ({ t: u * d, k: 'tune', s: s + i - 1, c: -rnd(25, 70), g: rnd(-3, 3) })); return Math.random() < .5 ? e.concat({ t: d * .96, k: 'check' }) : e; }
  if (k == 'riff') return lick(id, song); if (k == 'cough') return [{ t: d * .417, k: 'cough', i: 0 }, { t: d * .75, k: 'cough', i: 1 }]; if (k == 'sigh') return [{ t: d * .36, k: 'sigh' }]; if (k == 'warm') return [{ t: .3, k: 'voice', n: ['cald1', 'cald2'] }];
  if (k == 'hum') return [{ t: .3, k: 'voice', n: ['fredon1', 'fredon2', 'guratobe'] }]; if (k == 'beard') return [{ t: .7, k: 'rub' }];
  if (k == 'phone') return [...(Math.random() < .65 ? [{ t: 0, k: 'ding' }] : []), ...Array.from({ length: 9 }, () => ({ t: rnd(.35, .8) * d, k: 'type' })).sort((a, b) => a.t - b.t)];
  if (k == 'keys') { const C = SONGS[song].A.c, i = Math.random() * (C.length - 1) | 0; return [0, 1].map((n) => ({ t: .7 + n * 2.1, k: 'keys', c: C[i + n], sp: pick([1, 2, 2]), d: rnd(.05, .19), v: rnd(.45, .6) })); }
  if (k == 'taps') { const b = rnd(.13, .17), P = pick(['r.r.R.r.r.r.R...', 'rlrlRlrlrlRlR...', 'x...x...x.x.x...', 's..ss.s.S...s...', 'rlrrlrllRlrrlrll', 'c.......r.r.R...', 't.t.tt..t.t.tt..']); return [...P].map((q, i) => q == '.' ? null : { t: .35 + i * b, k: 'hit', h: q == 'l' || (q != 'r' && i % 4 == 2) ? 'L' : 'R', n: { r: 'rim', l: 'rim', R: 'snare', x: 'sticks', s: 'hat', S: 'snare', c: 'swell', t: 'tom' }[q], v: q == 'R' || q == 'S' ? .34 : q == 't' ? .45 : rnd(.5, .85) }).filter(Boolean); }
}
const noise = (t, p) => (Math.sin(t * .41 + p) + Math.sin(t * .23 + p * 2.7) + Math.sin(t * .13 + p * 5.1)) / 3;

/* remember where the feet stand and where the face is, in the resting pose */
export function settle(p) {
  p.reset(); p.root.updateMatrixWorld(true); const iq = p.root.getWorldQuaternion(Q()).invert(), L = (p.life = { on: 0, foot: {}, fq: {}, pel: p.root.worldToLocal(p.wp('Pelvis')), side: 0, sx: 0, next: rnd(1, 6), shift: rnd(1, 6), look: 0, tgt: 'own', yaw: 0 });
  for (const s of 'LR') { L.foot[s] = p.root.worldToLocal(p.wp(s + '_Foot')); L.fq[s] = iq.clone().multiply(p.b[s + '_Foot'].getWorldQuaternion(Q())); }
  L.chest = p.root.matrixWorld.clone().invert().multiply(p.b.Spine1.matrixWorld).invert();
  const h = p.b.Head, eye = p.root.worldToLocal(p.wp('LEye').add(p.wp('REye')).multiplyScalar(.5)), at = (x, y, z) => h.worldToLocal(p.root.localToWorld(eye.clone().add(V(x, y, z)))); // x is towards the person's left
  L.at = { nose: at(0, -.038, .036), glasses: at(0, 0, .044), chin: at(0, -.098, .03), headL: at(.078, .05, -.075), headR: at(-.078, .05, -.075), neckL: at(.03, -.11, -.15), neckR: at(-.03, -.11, -.15) };
}
/* hips, knees and feet that stay on the floor; the guitar and its strap go with the chest */
export function body(p, t, dt, on, bt, nod, genre) {
  const L = p.life, f = FEEL[p.id], g = 1 + .5 * (L.gen = (L.gen || 0) + ((genre && on ? 1 : 0) - (L.gen || 0)) * (1 - Math.exp(-dt * 4))), sit = p.id == 'andrei';
  if ((L.shift -= dt) < 0) { L.shift = rnd(4, 11); L.side = L.side ? pick([0, -L.side]) : pick([-1, 1]); }
  L.sx += (L.side * (1 - .5 * (L.on || 0)) - L.sx) * (1 - Math.exp(-dt * 1.9)); L.on = (L.on || 0) + ((on ? 1 : 0) - (L.on || 0)) * (1 - Math.exp(-dt * 3));
  const n1 = noise(t, p.ph), n2 = noise(t * 1.2, p.ph + 9), groove = L.on * Math.sin(bt * Math.PI / 2 + p.ph), hips = L.sx * .036 + groove * .017 * f[1] * g + n2 * .006, yaw = n1 * .1 + groove * .035 * f[1], roll = L.sx * .05 + groove * .018 * f[1];
  if (p.sleeves) p.sleeves.fill(0);
  if (L.g?.k == 'flex') {
    const g = L.g;
    // Right arm, left arm, then a short squeeze with both.
    const pulse = at => Math.exp(-(((g.u - at) / .062) ** 2));
    g.right = pulse(.36) + pulse(.86);
    g.left = pulse(.63) + pulse(.86);
    p.sleeves[0] = g.e * (.56 + .44 * g.right);
    p.sleeves[1] = g.e * (.56 + .44 * g.left);
    const ramp = (a, b) => ease(clamp((g.u - a) / (b - a), 0, 1));
    g.inspect = -ramp(.17, .3) + ramp(.42, .55) + ramp(.48, .6) - ramp(.68, .8);
    p.turn('Spine1', -.115 * g.e, .085 * g.inspect * g.e);
    p.nod += (.22 * Math.abs(g.inspect) - .09) * g.e;
    p.tilt -= .09 * g.inspect * g.e;
  }
  if (sit) { p.turn('Spine', L.on ? .02 : n2 * .07 - .02, n1 * .14 * (1 - L.on * .6), n2 * .05); return; }
  const pel = p.b.Pelvis; pel.position.copy(pel.parent.worldToLocal(p.root.localToWorld(L.pel.clone().add(V(hips, -.02 - Math.abs(L.sx) * .008 - Math.abs(hips) * .12 - nod * .02 * f[2] * g, n1 * .008))))); pel.updateMatrixWorld(true);
  p.turn('Pelvis', 0, yaw * .5, roll); p.turn('Spine', n2 * .02, yaw * .7, -roll * 1.25);
  const rq = p.root.getWorldQuaternion(Q()), fw = V(0, 0, 1).applyQuaternion(rq);
  for (const s of 'LR') { const sx = s == 'L' ? 1 : -1; p.ik(s + '_Thigh', s + '_Calf', s + '_Foot', p.root.localToWorld(L.foot[s].clone()), fw.clone().addScaledVector(V(1, 0, 0).applyQuaternion(rq), sx * .18)); const b = p.b[s + '_Foot'], tap = s == (p.ph > 3 ? 'L' : 'R') ? L.on * f[3] * (1 - nod) * .2 : 0; p.wrot(b, rq.clone().multiply(Q().setFromAxisAngle(V(1, 0, 0), -tap)).multiply(L.fq[s]).multiply(b.getWorldQuaternion(Q()).invert())); }
}
export function carry(p) { if (!p.rig) return; p.rig.matrix.copy(p.root.matrixWorld).invert().multiply(p.b.Spine1.matrixWorld).multiply(p.life.chest); p.rig.updateMatrixWorld(true); }
/* where the eyes go when nothing calls for them */
export function glance(p, t, ids, on, singer) {
  const L = p.life; if (t > L.look) {
    L.look = t + (on ? rnd(1.6, 5) : rnd(1.1, 4.2)); const r = Math.random(), others = ids.filter((i) => i != p.id);
    L.tgt = r < (on ? .5 : .3) ? (p.id == singer && on ? 'mic' : 'own') : r < (on ? .82 : .62) ? pick(others) : r < (on ? .9 : .74) ? 'cam' : 'away'; L.away = pick([[-1.6, 2.3, 1.6], [1.9, 1.5, 1.4], [-1.9, 1.1, 1.5], [.6, .1, 1.5], [.2, 2.7, 1.6], [1.4, 1.9, 1.8]]);
  }
  return L.tgt;
}
/* is something starting? returns the running gesture with u = 0..1 along it */
export function gesture(p, t, dt, { on, talk, still, busy, bored, song, hush }) {
  const L = p.life;
  if (p.id == 'andrei') {
    // First long wait of a rehearsal, then only occasionally.
    if (!bored || on) L.flexIn = 12;
    else if (!still && !talk && !p.shades.pending) {
      L.flexIn = (L.flexIn ?? 12) - dt;
      if (L.flexIn <= 0 && !L.g) {
        L.flexIn = rnd(48, 71);
        const g = begin(p, 'flex', t);
        g.d = LONG.flex;
        g.in = .85;
        return g;
      }
    }
  }
  // A requested change waits for the current gesture or drum part to finish.
  if (p.shades?.pending && !L.g && !on && !still) {
    p.shades.pending = false;
    const g = begin(p, 'shades', t);
    g.d = LONG.shades;
    g.in = .52;
    g.from = p.shades.worn;
    g.slide = 0;
    return g;
  }
  const G = L.g;
  if (G) {
    if (!G.out && (t > G.t + G.d || on || still || (G.k == 'flex' && (!bored || p.shades.pending || talk)))) {
      G.out = t;
      G.e0 = G.e;
    }
    G.u = Math.min(1, (t - G.t) / G.d);
    const release = G.out ? ease(Math.min(1, (t - G.out) / .5)) : 0;
    G.e = G.out ? G.e0 * (1 - release) : ease(Math.min(1, (t - G.t) / G.in));
    if (G.k == 'shades') {
      // If the song starts mid-slide, return the glasses to their last resting point.
      if (!G.out) G.slide = ease(clamp((G.u - .42) / .46, 0, 1));
      if (G.slide == 1) p.shades.worn = !G.from;
      const u = G.slide == 1 ? 1 : G.slide * (1 - release);
      p.shades.pose(G.from ? 1 - u : u);
    }
    if (release == 1) {
      L.g = null;
      L.next = rnd(2.5, 8);
      return null;
    }
    return G;
  }
  if (on || still) { L.next = Math.max(L.next, 1.2); return null; }
  if (talk && !L.told) { L.told = 1; if (p.id != 'andrei' && Math.random() < .6) return begin(p, 'talk', t); } if (!talk) L.told = 0;
  if ((L.next -= dt) > 0 || talk || busy > 1) return null; if (!hush && Math.random() < (bored ? .75 : .5)) { const k = pick(LOUD[p.id].filter((x) => x != L.last)); L.last = k; return begin(p, k, t, 0, song); }
  let k; do k = pick(DOES[p.id]); while (k == L.last || (hush && ['tune', 'phone', 'cough', 'sigh'].includes(k))); L.last = k; return begin(p, k, t, 0, song);
}
export const loud = (g) => !!g?.ev && g.k != 'beard';
export function begin(p, k, t, side, song = 'viktoria') { const G = (p.life.g = { k, t, d: LONG[k] * rnd(.85, 1.25), s: side || (k == 'tune' ? 'L' : p.id == 'gion' ? pick(['L', 'R']) : 'R'), in: k == 'spin' ? .1 : .55, e: 0, u: 0, i: 0 }); G.ev = score(p.id, k, G.d, song); if (G.ev && ['riff', 'taps', 'keys'].includes(k)) G.d = G.ev.at(-1).t + (k == 'taps' ? .4 : 1.2); return G; }
/* the next sounds that are due */
export function due(G, t, f) { while (G.ev && !G.out && G.i < G.ev.length && t - G.t >= G.ev[G.i].t) f(G.ev[G.i++]); }
const arm = (p, s) => (p.life['arm' + s] ??= Object.keys(p.b).filter((k) => k == s + '_UpperArm' || k == s + '_Forearm' || k == s + '_Hand' || k.startsWith(s + '_Finger')));
/* the hand leaves the instrument, does its thing and comes back */
export function hands(p, t, stick) {
  const G = p.life.g; if (!G || ['roll', 'sigh', 'riff', 'warm', 'hum', 'keys'].includes(G.k) || (p.id == 'andrei' && G.k != 'shades') || G.e < .002) return; const s = G.s, sx = s == 'L' ? 1 : -1, names = arm(p, s), was = names.map((k) => p.b[k].quaternion.clone()), rq = p.root.getWorldQuaternion(Q()), D = (x, y, z) => V(x, y, z).applyQuaternion(rq);
  for (const k of names) p.b[k].quaternion.copy(p.rest[k].q); p.b[s + '_UpperArm'].updateMatrixWorld(true);
  const h = (k) => p.b.Head.localToWorld(p.life.at[k].clone()), rub = G.e > .9 ? Math.sin(t * 19) : 0, slow = Math.sin(t * 5.2);
  let goal, F, N, curl, pole = D(sx * .75, -1, .1), tip = '_Finger12', wrist = null;
  if (G.k == 'shades') {
    // At full reach the fingertip follows the hinge throughout the slide.
    goal = p.shades.frames.localToWorld(V(-67, 13, -4));
    F = D(.46, .83, -.28);
    N = D(.7, -.1, -.62);
    pole = D(-1, -.55, .4);
    curl = [.28, 1.05, 1.17, 1.22];
  }
  if (G.k == 'nose') { goal = h('nose').add(D(sx * .006 + rub * .004, rub * .005, .006)); F = D(-sx * .5, .78, -.42); N = D(-sx * .45, -.25, -.85); curl = [.35, 1.1, 1.25, 1.3]; }
  if (G.k == 'glasses') { goal = h('glasses').add(D(0, -.012 + .012 * Math.min(1, G.u * 2), .004)); F = D(-sx * .55, .72, -.42); N = D(-sx * .45, -.3, -.85); curl = [.3, 1, 1.2, 1.3]; }
  if (G.k == 'beard') { goal = h('chin').add(D(sx * .012, -.012 + slow * .014, .022)); F = D(-sx * .72, .62, -.3); N = D(-sx * .2, .1, -1); curl = [.55, .6, .7, .8]; }
  if (G.k == 'head') { goal = h('head' + s).add(D(-sx * .02, rub * .012, rub * .006)); F = D(-sx * .42, .55, -.72); N = D(-sx * .95, -.15, .1); curl = [.4, .45, .5, .5]; pole = D(sx, -.15, .35); tip = '_Finger22'; }
  if (G.k == 'neck') { goal = h('neck' + s).add(D(0, slow * .018, -.004)); F = D(-sx * .75, .1, -.62); N = D(-sx * .55, 0, .8); curl = [.35, .38, .42, .5]; pole = D(sx * .9, .1, .7); tip = '_Finger22'; }
  if (G.k == 'tune') { const u = p.g.userData, W = (x, y, z) => p.g.localToWorld(V(x, y, z)); goal = W(u.x1 + .06 + .04 * Math.floor(G.u * 3), .066, u.top - .012); F = D(-.15, .9, .1); N = D(-.35, .15, -.9); curl = [.7 + slow * .12, .8 + slow * .12, .95, 1]; pole = D(.6, -1, .1); }
  if (G.k == 'phone') { wrist = p.root.localToWorld(V(-.13, 1.2, .37)); F = D(.35, .75, .5); N = D(.25, .55, -.8); curl = [.55, .6, .65, .7]; pole = D(-.7, -1, -.1); }
  if (G.k == 'cough') { goal = h('chin').add(D(sx * .012, .035, .05)); F = D(-sx * .75, .6, -.05); N = D(-sx * .2, .1, -1); curl = [1.1, 1.15, 1.2, 1.25]; tip = '_Finger11'; }
  if (G.k == 'shake') { wrist = p.root.localToWorld(V(sx * (.36 + rub * .012), .95, .16)); F = D(sx * .12 + rub * .2, -1, .15); N = D(-sx, 0, rub * .3); curl = .25; pole = D(sx * .7, -.2, -.8); }
  if (G.k == 'talk') { wrist = p.root.localToWorld(V(sx * (.27 + slow * .02), 1.2 + Math.sin(t * 6.3) * .03, .36)); F = D(-sx * .25, .3 + slow * .15, .9); N = D(-sx * .55, .75, 0); curl = [.25, .3, .4, .45]; pole = D(sx * .6, -1, -.2); }
  const w0 = wrist || goal.clone().addScaledVector(F.clone().normalize(), -.17); p.reach(s, w0, pole); p.hand(s, F, N, curl);
  if (!wrist) for (let i = 0; i < 2; i++) { const a = p.wp(s + tip), b = p.wp(s + tip.slice(0, -1) + '1'), end = a.clone().addScaledVector(a.clone().sub(b), .9); p.reach(s, p.wp(s + '_Hand').add(goal).sub(end), pole); p.hand(s, F, N, 0); }
  names.forEach((k, i) => p.b[k].quaternion.slerpQuaternions(was[i], p.b[k].quaternion.clone(), G.e)); p.b[s + '_UpperArm'].updateMatrixWorld(true);
  if (G.k == 'shades') {
    // Keep the stick in the three closed fingers, clear of the face.
    const middle = p.wp('R_Finger21'), little = p.wp('R_Finger41');
    const grip = middle.clone().lerp(little, .5).lerp(p.wp('R_Finger32'), .28);
    // Interpolate between two points on the moving hand, never in midair.
    const index = p.wp('R_Finger1').lerp(p.wp('R_Finger12'), .5);
    stick.position.copy(index).lerp(grip, G.e);
    const dir = little.sub(middle).normalize();
    const out = D(-1, 0, 0);
    if (dir.dot(out) < 0) dir.negate();
    const heading = V(0, 0, 1).applyQuaternion(stick.quaternion).lerp(dir, G.e);
    stick.lookAt(stick.position.clone().add(heading));
  }
}
// Double biceps. Local X runs along each arm. The elbow hinges about Z.
// Interpolate joint rotations, avoiding a palm flip as the arm passes vertical.
export function flexArm(p, s, sx, g) {
  const upper = p.b[s + '_UpperArm'], fore = p.b[s + '_Forearm'], hand = p.b[s + '_Hand'];
  const pump = s == 'R' ? g.right : g.left;
  const x = V(sx, .055 + .12 * pump, .12).normalize();
  const z = x.clone().cross(V(0, -1, -.25)).normalize();
  const y = z.clone().cross(x);
  const raise = Q().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z));
  const local = upper.parent.getWorldQuaternion(Q()).invert().multiply(p.root.getWorldQuaternion(Q()));
  upper.quaternion.slerp(local.multiply(raise), g.e);
  const bend = Q().setFromEuler(new T.Euler(-sx * 1.34, 0, -2.04 - .215 * pump, 'ZYX'));
  const grip = Q().setFromEuler(new T.Euler(-sx * 1.67, -sx * .04, -.13 - .085 * pump, 'ZYX'));
  fore.quaternion.slerp(bend, g.e);
  hand.quaternion.slerp(grip, g.e);
  upper.updateMatrixWorld(true);
}
