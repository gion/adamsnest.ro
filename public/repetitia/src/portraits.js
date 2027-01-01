// Bind-pose measurements in millimetres from the midpoint of the eyes.
import * as T from 'three';
import { LITE } from './hairs.js';
import { bake } from './bake.js';
import { fitAndrei } from './andrei.js';
const V = (x, y, z) => new T.Vector3(x, y, z);
const smooth = T.MathUtils.smoothstep;

export function fitPortrait(p, toWorld, cap) {
  const centre = p.wp('LEye').lerp(p.wp('REye'), .5);
  p.cap = { toWorld, centre }; // for tools/fata
  const head = p.head;
  // Deform the bind mesh only. The jaw, eyelids and brows keep their own weights.
  const geometry = head.geometry = head.geometry.clone();
  const { position: pos, uv } = geometry.attributes, toBind = toWorld.clone().invert();
  for (let i = 0; i < pos.count; i++) {
    const v = V().fromBufferAttribute(pos, i).applyMatrix4(toWorld).sub(centre).multiplyScalar(1000);
    const { x, y, z } = v, a = Math.abs(x);
    const jaw = smooth(-y, 27, 105) * smooth(z, -95, 10);
    const nose = (1 - smooth(a, 7, 27)) * smooth(z, 22, 38) * (1 - smooth(-y, 44, 58));
    const lips = smooth(z, 10, 30) * smooth(-y, 44, 58) * (1 - smooth(-y, 73, 92));
    const cheeks = smooth(a, 25, 55) * smooth(z, -64, 0) * (1 - smooth(Math.abs(y + 26), 12, 45));
    if (p.id == 'andrei') {
      v.x *= 1 - .18 * jaw - .13 * nose + .09 * lips;
      v.z += nose * (4.5 + 2.5 * smooth(-y, 4, 33)) - jaw * 4 + lips * 2;
      v.y -= nose * smooth(-y, 8, 41) * 6 + jaw * 5;
      v.y += lips * (smooth(a, 4, 23) * 2.4 - 1.5);
    } else if (p.id == 'razvan-m') {
      v.x *= 1 - .09 * jaw - .12 * nose - .04 * cheeks;
      v.z += nose * 3 + jaw * 3;
      v.y -= nose * 4 + jaw * 3;
    } else if (p.id == 'razvan-r' && uv.getY(i) < .6) {
      // A longer, rounder chin with one cheek raised more than the other.
      const smile = smooth(a, 9, 29) * (1 - smooth(a, 36, 57)) * smooth(z, 0, 21);
      const corner = smile * (1 - smooth(Math.abs(y + 64), 5, 32));
      const lid = smile * smooth(-y, 2, 9) * (1 - smooth(-y, 11, 28));
      const tip = nose * smooth(-y, 5, 34);
      // Soften the hollow below the cheek, keeping the jaw narrower at the chin.
      const lowerCheek = smooth(a, 25, 48) * smooth(z, -51, 0) * (1 - smooth(Math.abs(y + 59), 4, 38));
      v.x *= 1 - .043 * jaw + .035 * cheeks + .065 * lowerCheek + .08 * lips + .055 * tip;
      v.y += corner * (2.65 - Math.sign(x) * .78) + 3.8 * lid - jaw * 2.8 + tip * 1.3;
      v.z += lips * 1.8 + jaw * 1.4 - tip * 3.2 + lid * 2 + cheeks * 2.5 + lowerCheek * 4;
      v.z += nose * 2.1 * (1 - smooth(Math.abs(y), 4, 21));
      v.z -= smile * (1 - smooth(Math.abs(y - 17), 3, 15)) * 2;
    } else if (p.id == 'gion' && uv.getY(i) < .6) {
      const outer = smooth(a, 24, 46) * (1 - smooth(a, 49, 66));
      const eye = (1 - smooth(Math.abs(y), 5, 25)) * smooth(z, -5, 10);
      v.x *= 1 - .065 * jaw + .02 * nose;
      v.y -= jaw * 10 + nose * 4 + outer * eye * 3.45;
      v.z += nose * (5.5 - 4.5 * smooth(a, 6, 18)) + jaw * 6;
      // Blend the ridge into the forehead. Leave the nostrils and tip rounded.
      const bridge = (1 - smooth(a, 2, 14)) * smooth(z, 23, 33);
      const height = smooth(v.y, -44, -33) * (1 - smooth(v.y, 23, 48));
      v.z = T.MathUtils.lerp(v.z, 47 - .388 * v.y, bridge * height);
    } else if (p.id == 'vlad' && uv.getY(i) < .6) {
      const tip = nose * smooth(-y, 7, 34);
      v.x *= 1 - .04 * jaw + .025 * cheeks - .08 * nose - .065 * lips;
      v.z += jaw * 4 + lips * 2 + tip * 1.5;
      v.y -= jaw * 4 + tip * 2;
    }
    if (!globalThis.NOCAP) v.add(V(cap[i * 3], cap[i * 3 + 1], cap[i * 3 + 2]).multiplyScalar(.01));
    v.multiplyScalar(.001).add(centre).applyMatrix4(toBind);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geometry.computeVertexNormals();

  const mount = new T.Group();
  mount.position.copy(centre);
  mount.scale.setScalar(.001);
  p.root.add(mount);
  p.b.Head.attach(mount);
  if (p.id == 'andrei') fitAndrei(p, mount);
  if (p.L.glasses) glasses(mount);
  const crown = new T.Group(), curls = hair(p.id, p.L.hair.col);
  crown.position.set(0, 77, -68);
  curls.position.copy(crown.position).negate();
  crown.add(curls);
  mount.add(crown);
  if (p.id != 'andrei' && p.id != 'razvan-m') return;
  // A damped lag at the tips as he nods to the beat. Anchor the part.
  let pitch = 0, yaw = 0;
  p.swayHair = dt => {
    const k = 1 - Math.exp(-13 * dt);
    pitch += (p.pit + p.nod - pitch) * k;
    yaw += (p.yaw - yaw) * k;
    crown.rotation.x = T.MathUtils.clamp((pitch - p.pit - p.nod) * .32, -.08, .08);
    crown.rotation.z = T.MathUtils.clamp((yaw - p.yaw) * .28, -.09, .09);
  };
}

// Vlad's acetate frames. Shape both rims around the eye line and sweep the
// outer corners back to the hinges. Fit the bridge just above the nose.
function glasses(mount) {
  const frame = new T.Group();
  frame.position.set(0, -3, 41);
  mount.add(frame);
  const black = new T.MeshStandardMaterial({ color: '#101014', roughness: .43 });
  const lenses = new T.MeshPhysicalMaterial({
    color: '#adbfdf', transparent: true, opacity: .045, roughness: .1,
    envMapIntensity: .25, specularIntensity: .38, depthWrite: false, side: T.DoubleSide
  });
  const metal = new T.MeshStandardMaterial({ color: '#77736d', metalness: .65, roughness: .38 });
  const extrude = shape => new T.ExtrudeGeometry(shape, {
    depth: 3, bevelSize: .45, bevelThickness: .55, bevelSegments: 2, curveSegments: 10
  });
  const wrap = geo => {
    const a = geo.attributes.position;
    for (let i = 0; i < a.count; i++) a.setZ(i, a.getZ(i) - .0023 * a.getX(i) ** 2);
    geo.computeVertexNormals();
    return geo;
  };
  for (const s of [-1, 1]) {
    const rim = new T.Shape();
    rim.moveTo(s * 5, 11);
    rim.bezierCurveTo(s * 16, 29, s * 48, 25, s * 66, 17);
    rim.lineTo(s * 66, 9);
    rim.bezierCurveTo(s * 58, 8, s * 65, -23, s * 35, -24);
    rim.bezierCurveTo(s * 11, -25, s * 7, -5, s * 5, 11);
    const lens = new T.Shape();
    lens.moveTo(s * 10, 7);
    lens.bezierCurveTo(s * 12, 23, s * 54, 25, s * 57, 8);
    lens.bezierCurveTo(s * 60, -8, s * 50, -22, s * 35, -22);
    lens.bezierCurveTo(s * 17, -22, s * 9, -9, s * 10, 7);
    rim.holes.push(lens);
    frame.add(new T.Mesh(wrap(extrude(rim)), black));
    frame.add(new T.Mesh(wrap(new T.ShapeGeometry(lens, 12)), lenses));
    const arm = new T.CatmullRomCurve3([
      V(s * 64, 13, -9), V(s * 69, 13, -15), V(s * 76, 11, -53),
      V(s * 81, 5, -120), V(s * 78, -12, -145)
    ]);
    frame.add(new T.Mesh(new T.TubeGeometry(arm, 18, 2.4, 8), black));
    const hinge = new T.Mesh(new T.BoxGeometry(5, 6.4, 21), metal);
    hinge.position.set(s * 70.7, 12.6, -23);
    hinge.rotation.y = -s * .19;
    frame.add(hinge);
  }
  const bridge = new T.Shape();
  bridge.moveTo(-9, 14);
  bridge.quadraticCurveTo(0, 12, 9, 14);
  bridge.lineTo(7, 3);
  bridge.bezierCurveTo(6, 10, -6, 10, -7, 3);
  frame.add(new T.Mesh(extrude(bridge), black));
  bake(frame);
}

// Locks flow from a loose centre part. A swept, tapered core and fine
// flyaways share the same curve, with the tightest bends near the ends.
function hair(id, tint) {
  const curly = id == 'andrei', beard = id == 'beard';
  let seed = 341;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  // Keep the part below the raised lenses, including the longer flyaways.
  const up = V(0, Math.sin(.87), Math.cos(.87));
  const jitter = r => (2 * rand() - 1) * r;
  const pos = [], norm = [], rgb = [], core = [], wisps = [], uv = [];
  function lock(curve, width, waves, radius, phase, fine) {
    const ix = fine ? wisps : core;
    const steps = !curly ? 17 : radius <= 4 ? 54 : fine ? 30 : 36, sides = fine ? 3 : 5, start = pos.length / 3;
    const points = curve.getPoints(steps), angle = rand() * 6.28, spread = fine ? (6 + rand() * 11) * Math.min(1, radius / 8) : 0;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, a = phase + waves * t ** 1.4;
      const r = radius * (beard ? .65 + t * .6 : .22 + t), s = spread * Math.sin(t * 2.6);
      points[i].add(V(r * Math.cos(a) + s * Math.cos(angle), r * .65 * Math.sin(a) + s * Math.sin(angle), r * Math.sin(a + t * 2) + s * Math.cos(angle + t * 8)));
      // Keep side locks behind the cheekbones.
      const p = points[i];
      if (!beard && p.y < 17 && p.z > -60) {
        const clearance = (1 - smooth(p.y, -9, 17)) * smooth(p.z, -60, -18);
        p.x += Math.sign(p.x) * Math.max(0, 79 - Math.abs(p.x)) * clearance;
      }
    }
    const color = new T.Color(curly ? '#291b17' : tint).multiplyScalar((fine ? 1.65 : 1) * (.62 + rand() * 1.1));
    let n = V(0, 0, 1);
    // Flat strands lying on the lock, so up close it reads as hair instead of a rope.
    const strands = fine ? [] : Array.from({ length: LITE ? 3 : curly ? 5 : 8 }, () => ({ a: rand() * 6.28, out: .82 + rand() * .55, w: .45 + rand() * .6, twist: jitter(2.2), tone: .6 + rand() ** 2 * 1.7, end: .78 + rand() * .34, ph: rand() * 6.28, at: [] }));
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, p = points[i];
      const tangent = points[Math.min(i + 1, steps)].clone().sub(points[Math.max(i - 1, 0)]).normalize();
      const bin = V().crossVectors(tangent, n).normalize();
      n = V().crossVectors(bin, tangent).normalize();
      const root = curly ? 1 : .16 + .84 * smooth(t, 0, id == 'vlad' || id == 'razvan-r' ? .26 : .13);
      const w = root * width * (.79 + .2 * Math.sin(t * 3)) * (1 - smooth(t, .74, 1));
      for (const q of strands) {
        const a = q.a + q.twist * t, d = n.clone().multiplyScalar(Math.cos(a)).addScaledVector(bin, Math.sin(a));
        q.at.push({ p: p.clone().addScaledVector(d, root * width * q.out * (.85 + .25 * Math.sin(t * 9 + q.ph)) * (1 - .55 * smooth(t, .7, 1))).addScaledVector(tangent, width * (q.end - 1) * 3 * t), d, s: V().crossVectors(tangent, d).normalize(), w: q.w * (1 - smooth(t, .72, 1) * .85) });
      }
      for (let j = 0; j <= sides; j++) {
        const a = 2 * Math.PI * j / sides;
        const d = n.clone().multiplyScalar(Math.cos(a)).addScaledVector(bin, Math.sin(a));
        const vertex = p.clone().addScaledVector(d, w);
        if (curly && vertex.y > 55 && Math.abs(vertex.x) < 80) {
          const depth = (vertex.y + 6) * up.y + (vertex.z + 78) * up.z;
          const limit = 141 - vertex.x ** 2 * .0026;
          if (depth > limit) vertex.addScaledVector(up, (limit - depth) * (1 - smooth(Math.abs(vertex.x), 69, 80)));
        }
        pos.push(...vertex.toArray());
        norm.push(...d.toArray());
        rgb.push(...color.toArray());
        uv.push(j / sides, t);
        const k = start + i * (sides + 1) + j;
        if (i && j) ix.push(k - sides - 2, k - sides - 1, k, k - sides - 2, k, k - 1);
      }
    }
    for (const q of strands) {
      const first = pos.length / 3;
      q.at.forEach(({ p, d, s, w }, i) => {
        for (const e of [-1, 1]) {
          if (curly && p.y > 55 && (p.y + 6) * up.y + (p.z + 78) * up.z > 139 - p.x ** 2 * .0026) w = 0;
          pos.push(p.x + s.x * e * w, p.y + s.y * e * w, p.z + s.z * e * w);
          norm.push(d.x + s.x * e * .5, d.y + s.y * e * .5, d.z + s.z * e * .5);
          rgb.push(color.r * q.tone, color.g * q.tone, color.b * q.tone); uv.push(.5, i / steps);
        }
        if (i) { const k = first + i * 2; wisps.push(k - 2, k - 1, k, k - 1, k + 1, k); }
      });
    }
  }
  function tuft(points, width, r) {
    const curve = new T.CatmullRomCurve3(points);
    const phase = rand() * 6.28, waves = (rand() > .5 ? 1 : -1) * (curly ? 17 + rand() * 11 : beard ? 13 + rand() * 6 : 5 + rand() * 3);
    lock(curve, width, waves, r, phase, false);
    for (let i = 0; i < (curly ? 4 : beard ? 2 : 3); i++) lock(curve, .28 + rand() * .79, waves, r, phase + jitter(.55), true);
  }
  if (beard) {
    // Stagger the tips and fill the underside as well as the visible front.
    for (let layer = 0; layer < 5; layer++) {
      for (let i = 0; i < 60; i++) {
        const u = (i / 59 - .5) * 2, edge = u ** 2;
        const x = u * (62 - layer * 3), z = 44 - 53 * edge - layer * 12;
        const end = -190 + 49 * edge + layer * 6 + jitter(12);
        tuft([V(x, -89 + 39 * edge, z - 10), V(x, -108 + 28 * edge, z),
          V(x * .96, -136 + 34 * edge, z + 4), V(x * .84, end + 21, z + 6 + jitter(5)),
          V(x * .72 + jitter(6), end, z + jitter(6))], 2.7 + rand() * 2.9, 1.5 + rand() * 2.7);
      }
    }
  } else if (curly) curls();
  else if (id == 'razvan-m') {
    // Close the centre seam with crossed roots under the parted locks.
    for (let i = 0; i < 17; i++) {
      const t = i / 17, z = 22 - t * 88, side = i % 2 ? 1 : -1;
      const top = 124 - 43 * (1 - smooth(t, 0, .63));
      tuft([V(-25 * side, top - 11, z - 7), V(-6 * side, top + 1, z),
        V(side * 18, top + 5, z), V(side * 45, top - 14, z - 6)], 7 + rand() * 3, 2);
    }
    // Centre part, tucked above the ears, with a second layer down the nape.
    for (const sign of [-1, 1]) {
      const point = (x, y, z) => V(sign * x, y, z);
      for (let i = 0; i < 44; i++) {
        const t = i / 44, z = 13 - t * 153, lift = jitter(6);
        const front = 1 - smooth(t, 0, .35), back = smooth(t, .57, 1);
        tuft([
          point(jitter(7) - 6, 123 - 46 * front - 19 * back, z + 10 * front),
          point(30 + jitter(6), 128 - 39 * front - 28 * back + lift, z + 6),
          point(68 - front * 13 - back * 27, 95 + lift - front * 30, z + 8),
          point(87 - front * 17 - back * 31, 34 + lift - front * 23, z - front * 35),
          point(87 - back * 28, 4 + lift - front * 23, z - 58 * front - 12),
          point(84 - back * 44, -33 + jitter(20) - back * 47, z - 83 * front - 34 + jitter(10))
        ], 7 + rand() * 5, 2 + rand() * 4);
      }
      for (let i = 0; i < 34; i++) {
        const t = i / 34, x = 81 * Math.sin(t * 1.57), z = -115 - 63 * Math.cos(t * 1.57);
        tuft([point(x * .74, 77, z + 27), point(x, 32, z), point(x, -29, z - 9),
          point(x * .94, -86, z + 4), point(x + jitter(9), -140 + jitter(17) + 32 * t, z + jitter(18))],
          7 + rand() * 6, 3 + rand() * 4);
      }
    }
  } else if (id == 'vlad' || id == 'razvan-r') {
    // Răzvan R. wears the same cut lower on the crown, combed the other way, with a few locks on the forehead.
    const low = id == 'razvan-r', dir = low ? -1 : 1, flat = low ? 9 : 0;
    // Short, irregular waves swept to one side. Each group has a different
    // length so the ends overlap instead of making a single straight fringe.
    for (let i = 0; i < 122; i++) {
      const x = jitter(63), edge = (x / 65) ** 2, sweep = (1 - edge) * (20 + jitter(15));
      const lift = jitter(6) - edge * 34, z = jitter(6) - edge * 44;
      tuft([
        V(x * .92, 59 + lift * .42, 4 + z * .9),
        V(x, 88 + lift, 15 + z),
        V(x + .52 * sweep * dir, 108 + lift - flat * .6, 4 + z),
        V(x + sweep * dir, 130 + lift - flat, -41 + z),
        V(x + sweep * .4 * dir, 125 + lift - flat * .6, -94 + z),
        V(x * .6, 82 + lift, -156 + jitter(9))
      ], 1.75 + rand() * 2.8, 2 + rand() * 4);
    }
    for (const s of [-1, 1]) {
      // Blend the clipped sides into the crown, following the skull at the part.
      for (let i = 0; i < 26; i++) {
        const d = i / 26, y = 89 - 43 * d;
        tuft([V(s * (29 + 25 * d), y - 16, -16 - d * 18),
          V(s * (45 + 19 * d), y + 6, -8 - d * 22),
          V(s * (47 + 26 * d), y + 24, -45 - d * 16),
          V(s * (51 + 24 * d), y + 22, -86),
          V(s * (45 + 16 * d), y + 7, -137)], 2.2 + rand() * 2.8, 2 + rand() * 3);
      }
      for (let i = 0; i < 38; i++) {
        const d = i / 38, y = 61 - 75 * d;
        tuft([V(s * (48 + 19 * d), y, -17 - 21 * d), V(s * (62 + 11 * d), y + 9, -27 - 17 * d),
          V(s * 76, y + 20, -66), V(s * 75, y + 15, -114), V(s * 53, y + jitter(16), -149)],
          2 + rand() * 2.5, 1 + rand() * 3);
      }
    }
    // Fine locks curve across the hairline, starting below the scalp.
    for (let i = 0; i < 72; i++) {
      const x = jitter(45), lift = jitter(13), tip = jitter(12);
      const z = 22 - x * x * .0105;
      tuft([V(x - 5, 65, z - 11), V(x, 80 + lift * .25, z + 1),
        V(x + 15 * dir, 91 + lift * .45, z + 5), V(x + (16 + tip) * dir, 105 + lift - flat, z + 3),
        V(x + (19 + tip) * dir, 117 + lift - flat, z - 11), V(x + (30 + tip) * dir, 107 + lift - flat * .6, z - 36)],
        .7 + rand() * 1.65, 2 + rand() * 2);
    }
    for (let i = 0; low && i < 26; i++) {
      const x = -6 + jitter(30), drop = 8 + rand() * 20, z = 24 - x * x * .009;
      tuft([V(x + 12, 92, z - 20), V(x + 7, 99 + jitter(4), z - 4), V(x, 91, z + 7), V(x - 7, 78 - drop * .4, z + 8), V(x - 8 + jitter(7), 72 - drop, z + 6 + jitter(3))], .8 + rand() * 1.5, 2 + rand() * 3);
    }
  } else if (id == 'gion') {
    for (let i = 0; i < 93; i++) {
      const x = (i / 92 - .5) * 131, edge = (x / 66) ** 2;
      const lift = jitter(3);
      tuft([V(x * .91, 71 - edge * 26 + jitter(4), 14 - edge * 52),
        V(x, 99 + lift - edge * 36, 10 - edge * 39 + jitter(4)),
        V(x, 123 + lift - edge * 42, -63),
        V(x * .91, 113 - edge * 32 + lift * .3, -120),
        V(x * .16, 38 + jitter(8), -172)],
      2 + rand() * 4, 2);
    }
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 23; i++) {
        const d = i / 23;
        tuft([V(sign * (43 + 22 * d), 44 - d * 56, -23 - 13 * d),
          V(sign * (58 + 14 * d), 64 - d * 73 + jitter(6), -22 - 20 * d + jitter(5)),
          V(sign * (67 + 11 * d), 81 - d * 62 + jitter(6), -69),
          V(sign * (55 + 21 * d), 76 - d * 56, -123),
          V(sign * 12, 47 - d * 46, -157)], 3 + rand() * 4, 2 + rand() * 3);
      }
    }
    // Gather the swept hair into the knot just behind the skull.
    for (let i = 0; i < 53; i++) {
      const a = i / 53 * 2 * Math.PI;
      const loop = (angle, r, depth) => V(Math.sin(angle) * r, 40 + Math.cos(angle) * r, depth);
      tuft([loop(a, 50, -146), loop(a, 18, -184),
        loop(a + .6, 33 + jitter(4), -205), loop(a + 1.45, 28, -226),
        loop(a + 2.7, 12, -233), loop(a + 3, 5, -208)], 4 + rand() * 4, 3);
    }
  }
  function curls() {
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 68; i++) {
        const t = i / 68, front = 1 - smooth(t, 0, .33), back = smooth(t, .67, 1);
        const z = 10 - 190 * t, lift = jitter(12), length = jitter(26);
        // Let the side locks fall to the jaw, the back ones to the collar.
        const extra = 4 + back * 4 - front * 6;
        const point = (x, y, dz) => V(sign * x, y, z + dz);
        tuft([
          point(jitter(18) - 6, 105 - 44 * front - 58 * back, -4),
          point(32 + jitter(15), 114 + lift - 36 * front - 43 * back, jitter(13)),
          point(79 - front * 22 - back * 39 + jitter(9), 78 + lift - front * 13, jitter(13)),
          point(98 - front * 28 - back * 40 + jitter(11), 24 + lift, jitter(14) - front * 31),
          point(111 - front * 24 - back * 55 + jitter(10), -20 + length * .5 - extra * .38, jitter(16) - front * 62),
          point(85 - front * 6 - back * 69 + jitter(15), -66 + length + front * 22 - extra, jitter(22) - front * 48),
        ], 5 + rand() * 6, 6 + rand() * 9);
      }
    }
    // A few uneven wisps breaking up the hairline.
    for (let i = 0; i < 3; i++) {
      const x = jitter(8);
      tuft([V(x, 80, 5), V(-15 + x, 87, 30), V(-28 + x, 62, 35),
        V(-44 + x, 43, 36), V(-54 + x, 30 + jitter(18), 27)], 1 + rand() * 2, 4);
    }
    // Fill the crown between the two banks of curls.
    for (let i = 0; i < 10; i++) {
      const z = i * -6, x = i % 2 ? 1 : -1;
      tuft([V(-12 * x, 77, z), V(2 * x, 99 + jitter(4), z + 4), V(30 * x, 102, z + 9),
        V(55 * x, 80, z + 8), V(69 * x, 56, z)], 7 + rand() * 4, 4);
    }
  }
  const geo = new T.BufferGeometry(), coreCount = core.length;
  for (const [k, a, n] of [['position', pos, 3], ['normal', norm, 3], ['color', rgb, 3], ['uv', uv, 2]]) geo.setAttribute(k, new T.Float32BufferAttribute(a, n));
  geo.setIndex(core.concat(wisps));
  const fibers = new Uint8Array(128 * 4);
  for (let i = 0; i < 128; i++) {
    const c = 80 + 175 * rand();
    fibers.set([c, c, c, 255], i * 4);
  }
  const map = new T.DataTexture(fibers, 128, 1);
  map.needsUpdate = map.generateMipmaps = true;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.magFilter = T.LinearFilter;
  const material = id == 'vlad'
    ? new T.MeshPhysicalMaterial({ side: T.DoubleSide, map, vertexColors: true, roughness: .85, specularIntensity: .35, envMapIntensity: .22 })
    : new T.MeshStandardMaterial({ side: T.DoubleSide, map, vertexColors: true, roughness: beard ? .94 : .76, envMapIntensity: beard ? .18 : .35 });
  const mesh = new T.Mesh(geo, material);
  mesh.castShadow = mesh.receiveShadow = true;
  // Skip sub-pixel flyaways at the keyboard and in wider shots.
  const centre = V();
  mesh.onBeforeRender = (_, scene, camera) => {
    const near = centre.setFromMatrixPosition(mesh.matrixWorld).distanceToSquared(camera.position) < 2.4 ** 2;
    geo.setDrawRange(0, near ? geo.index.count : coreCount);
  };
  return mesh;
}
