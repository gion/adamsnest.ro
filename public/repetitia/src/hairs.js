// Single hairs grown out of the skin of the head: beards, moustaches and the clipped sides of the short cuts.
// Everything is worked out in millimetres from the midpoint of the eyes (x across, y up, z forward).
import * as T from 'three';
// phones get fewer, slightly thicker hairs
export const LITE = matchMedia('(pointer: coarse)').matches;
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), smooth = T.MathUtils.smoothstep;

/* mask(u, v) says how thick it grows there, 0..1. o: n hairs, len and w in mm, seg, col, lift, curl, flow(p, n), long(p) in mm */
export function hairs(p, mask, o) {
  const head = p.head, G = head.geometry, { position: P, normal: N, uv: U, skinIndex: I, skinWeight: W } = G.attributes, ix = G.index.array;
  let s = o.seed || 77; const rand = () => (s = s * 16807 % 2147483647) / 2147483647;
  const { toWorld, centre } = p.cap, back = toWorld.clone().invert(), q = [], nr = [], nm = new T.Matrix3().getNormalMatrix(toWorld);
  for (let i = 0; i < P.count; i++) { q.push(V().fromBufferAttribute(P, i).applyMatrix4(toWorld).sub(centre).multiplyScalar(1000)); nr.push(V().fromBufferAttribute(N, i).applyMatrix3(nm).normalize()); }
  // pick triangles by how much skin they cover and how thick the hair is on them
  const tri = [], sum = []; let all = 0; const e = V(), f = V();
  for (let i = 0; i < ix.length; i += 3) {
    const [a, b, c] = [ix[i], ix[i + 1], ix[i + 2]]; if (U.getY(a) > .6) continue;
    let m = mask((U.getX(a) + U.getX(b) + U.getX(c)) / 3, (U.getY(a) + U.getY(b) + U.getY(c)) / 3); for (const k of [a, b, c]) m = Math.max(m, mask(U.getX(k), U.getY(k)));
    if (m < .04) continue; all += e.subVectors(q[b], q[a]).cross(f.subVectors(q[c], q[a])).length() / 2; tri.push([a, b, c]); sum.push(all);
  }
  const seg = o.seg || 2, per = seg * 2 + 1, n = LITE ? o.n * .55 | 0 : o.n, pos = new Float32Array(n * per * 3), nor = new Int8Array(n * per * 3), col = new Uint16Array(n * per * 3), si = new Uint16Array(n * per * 4), sw = new Uint8Array(n * per * 4), idx = [];
  const tint = new T.Color(o.col).multiplyScalar(1.5), r = V(), g = V(), d = V(), side = V(), x = V(); let k = 0;
  for (let tries = 0; k < n && tries < n * 8; tries++) {
    const t = rand() * all; let lo = 0, hi = sum.length - 1; while (lo < hi) { const m = lo + hi >> 1; if (sum[m] < t) lo = m + 1; else hi = m; }
    let a = rand(), b = rand(); if (a + b > 1) { a = 1 - a; b = 1 - b; } const c = 1 - a - b, T3 = tri[lo], w = [a, b, c];
    const u = T3.reduce((z, j, h) => z + U.getX(j) * w[h], 0), v = T3.reduce((z, j, h) => z + U.getY(j) * w[h], 0), m = mask(u, v); if (rand() > smooth(m, .03, .62)) continue;
    r.set(0, 0, 0); g.set(0, 0, 0); T3.forEach((j, h) => { r.addScaledVector(q[j], w[h]); g.addScaledVector(nr[j], w[h]); }); g.normalize();
    d.copy(o.flow(r, g)).addScaledVector(g, -d.dot(g)).normalize(); d.x += (rand() - .5) * .7; d.y += (rand() - .5) * .5; d.z += (rand() - .5) * .5; d.normalize();
    const L = (o.long ? o.long(r, rand) : o.len) * (.6 + .6 * rand()) * (.4 + .6 * smooth(m, .05, .6)), lift = (o.lift ?? .45) * (.6 + .8 * rand()), ph = rand() * 6.28, curl = (o.curl || 0) * L * (.5 + rand()), wd = o.w * (LITE ? 1.35 : 1) * (.7 + .6 * rand()), tone = .55 + .95 * rand() ** 1.6;
    side.crossVectors(d, g).normalize();
    // the four strongest bones of the nearest corner are enough: a hair is a few millimetres from it
    const near = T3[a > b ? (a > c ? 0 : 2) : (b > c ? 1 : 2)], o0 = k * per;
    for (let y = 0; y <= seg; y++) {
      const h = y / seg, half = wd * (1 - h * .75) / 2, wave = curl * h * Math.sin(ph + h * 7);
      x.copy(r).addScaledVector(d, L * h).addScaledVector(g, L * lift * h * (1 - h * .55) - .25).addScaledVector(side, wave); if (o.bend) o.bend(x, r, h, L);
      for (const z of y < seg ? [-1, 1] : [0]) {
        const i = o0 + y * 2 + (z > 0 ? 1 : 0), e2 = e.copy(x).addScaledVector(side, z * half).multiplyScalar(.001).add(centre).applyMatrix4(back); pos.set([e2.x, e2.y, e2.z], i * 3);
        f.copy(g).addScaledVector(side, z * .55).addScaledVector(d, .2 * h).normalize().transformDirection(back); nor.set([f.x * 127, f.y * 127, f.z * 127], i * 3);
        const C = tone * (.75 + .5 * h) * 65535; col.set([tint.r * C, tint.g * C, tint.b * C], i * 3);
        for (let j = 0; j < 4; j++) { si[i * 4 + j] = I.getComponent(near, j); sw[i * 4 + j] = Math.round(W.getComponent(near, j) * 255); }
      }
      if (y) { const A = o0 + y * 2 - 2; if (y < seg) idx.push(A, A + 1, A + 2, A + 1, A + 3, A + 2); else idx.push(A, A + 1, A + 2); }
    }
    k++;
  }
  const geo = new T.BufferGeometry(), at = (A, z, norm) => new T.BufferAttribute(A, z, norm);
  geo.setAttribute('position', at(pos, 3)); geo.setAttribute('normal', at(nor, 3, true)); geo.setAttribute('color', at(col, 3, true)); geo.setAttribute('skinIndex', at(si, 4)); geo.setAttribute('skinWeight', at(sw, 4, true)); geo.setIndex(idx);
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: o.rough ?? .7, envMapIntensity: .3, side: T.DoubleSide });
  const mesh = new T.SkinnedMesh(geo, mat); mesh.bind(head.skeleton, head.bindMatrix); mesh.frustumCulled = false; mesh.receiveShadow = true; head.parent.add(mesh);
  // thinner from across the room, where single hairs are smaller than a pixel
  const c0 = V(), cnt = idx.length; mesh.onBeforeRender = (_, __, cam) => { const far = c0.setFromMatrixPosition(p.b.Head.matrixWorld).distanceTo(cam.position); geo.setDrawRange(0, far < 1.6 ? cnt : far < 3 ? (cnt / 6 | 0) * 3 : (cnt / 12 | 0) * 3); };
  return mesh;
}
/* smooth lookups in one channel of a mask canvas */
export function lookup(c, ch) {
  const S = c.width, D = c.getContext('2d').getImageData(0, 0, S, S).data, at = (x, y) => D[(Math.min(S - 1, Math.max(0, y)) * S + Math.min(S - 1, Math.max(0, x))) * 4 + ch] / 255;
  return (u, v) => { const x = u * S - .5, y = v * S - .5, i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j; return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b; };
}
/* down the cheeks, outwards over the lip */
export const beardFlow = (p, n) => p.y > -66 && Math.abs(p.x) < 34 && p.z > 0 ? V(Math.sign(p.x) * .9, -.75, 0) : V(-Math.sign(p.x) * .12, -1, .28);
