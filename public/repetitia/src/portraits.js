// Bind-pose measurements in millimetres from the midpoint of the eyes.
import * as T from 'three';
import { fitAndrei } from './andrei.js';
const V = (x, y, z) => new T.Vector3(x, y, z);
const smooth = T.MathUtils.smoothstep;

export function fitPortrait(p, toWorld) {
  const centre = p.wp('LEye').lerp(p.wp('REye'), .5);
  const head = p.head;
  // Deform the bind mesh only. The jaw, eyelids and brows keep their own weights.
  const geometry = head.geometry = head.geometry.clone();
  const pos = geometry.attributes.position, toBind = toWorld.clone().invert();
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
    } else if (p.id == 'razvan-r') {
      v.x *= 1 - .13 * jaw + .025 * cheeks + .1 * lips + .09 * nose;
      // Raise the mouth corners and the lower lids together.
      const smile = smooth(a, 9, 29) * (1 - smooth(a, 36, 57)) * smooth(z, 0, 21);
      v.y += smile * (1 - smooth(Math.abs(y + 64), 5, 32)) * 2.4;
      v.y += smile * smooth(-y, 3, 10) * (1 - smooth(-y, 12, 28)) * 2.5;
      v.z += lips * 2 + jaw * 3 - nose * 5;
      v.y += jaw * 4 + nose * 2;
    } else if (p.id == 'gion') {
      v.x *= 1 - .06 * jaw + .03 * nose;
      v.y -= smooth(a, 32, 52) * (1 - smooth(Math.abs(y), 4, 27)) * smooth(z, -5, 14) * 2.8;
      v.z += nose * 7 + jaw * 6;
      v.y -= jaw * 10 + nose * 4;
    } else if (p.id == 'vlad') {
      v.x *= 1 + .04 * jaw + .07 * cheeks + .09 * nose;
      v.z += jaw * 3 + lips * 2;
      v.y += jaw * 2;
    }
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
  if (p.id == 'gion') {
    const beard = hair('beard', p.L.beard.col);
    mount.add(beard);
    p.b.MJaw.attach(beard);
  }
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
    for (let i = 0; i <= steps; i++) {
      const t = i / steps, p = points[i];
      const tangent = points[Math.min(i + 1, steps)].clone().sub(points[Math.max(i - 1, 0)]).normalize();
      const bin = V().crossVectors(tangent, n).normalize();
      n = V().crossVectors(bin, tangent).normalize();
      const root = curly ? 1 : .16 + .84 * smooth(t, 0, .13);
      const w = root * width * (.79 + .2 * Math.sin(t * 3)) * (1 - smooth(t, .74, 1));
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
  }
  function tuft(points, width, r) {
    const curve = new T.CatmullRomCurve3(points);
    const phase = rand() * 6.28, waves = (rand() > .5 ? 1 : -1) * (curly ? 17 + rand() * 11 : beard ? 11 + rand() * 6 : 5 + rand() * 3);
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
          V(x * .72 + jitter(6), end, z + jitter(6))], 3 + rand() * 3.5, 1 + rand() * 2.5);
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
  } else {
    // A low swept-back crown for Gion, a side wave for Rusu and a higher quiff for Vlad.
    const tied = id == 'gion', high = id == 'vlad';
    for (let i = 0; i < 93; i++) {
      const x = (i / 92 - .5) * 131, edge = (x / 66) ** 2;
      const lift = (tied ? 2 : high ? 16 : 4) * (1 - edge) + jitter(tied ? 3 : 7);
      const sweep = tied ? 0 : (high ? 27 : 21) * (1 - edge);
      tuft([V(x * .91, 62 - edge * 26 + jitter(4), 14 - edge * 52),
        V(x + sweep * .45, 99 + lift - edge * 36, 16 - edge * 39 + jitter(4)),
        V(x + sweep, 123 + lift - edge * 42, -63),
        V(x * .91, 113 - edge * 32 + lift * .3, -120),
        V(x * (tied ? .16 : .8), 38 + jitter(8), -172 + (tied ? 0 : edge * 20))],
      3 + rand() * 4, tied ? 2 : 3 + rand() * 4);
    }
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 23; i++) {
        const d = i / 23;
        tuft([V(sign * (43 + 22 * d), 44 - d * 56, -23 - 13 * d),
          V(sign * (58 + 14 * d), 64 - d * 73 + jitter(6), -22 - 20 * d + jitter(5)),
          V(sign * (67 + 11 * d), 81 - d * 62 + jitter(6), -69),
          V(sign * (55 + 21 * d), 76 - d * 56, -123),
          V(sign * (tied ? 12 : 44), 47 - d * 46, -157)], 3 + rand() * 4, 2 + rand() * 3);
      }
    }
    if (high) {
      for (let i = 0; i < 36; i++) {
        const x = jitter(47), tip = jitter(13);
        tuft([V(x, 69, -1), V(x + 4, 100, 8), V(x + tip, 120 + jitter(11), -26),
          V(x + tip * 2, 130 + jitter(14), -50 + jitter(24))], 2 + rand() * 3, 5);
      }
    }
    if (id == 'razvan-r') {
      for (let i = 0; i < 12; i++) {
        const x = -24 + jitter(11);
        tuft([V(x, 88, -34), V(x + 15, 110, 10), V(x + 29, 71 + jitter(6), 28),
          V(x + 53, 78 + jitter(6), 23)], 2 + rand() * 3, 3);
      }
    }
  }
  function curls() {
    for (const sign of [-1, 1]) {
      for (let i = 0; i < 68; i++) {
        const t = i / 68, front = 1 - smooth(t, 0, .33), back = smooth(t, .67, 1);
        const z = 10 - 190 * t, lift = jitter(12), length = jitter(26);
        // Let the side locks fall to the jaw, the back ones to the collar.
        const extra = 29 + back * 5 - front * 6;
        const point = (x, y, dz) => V(sign * x, y, z + dz);
        tuft([
          point(jitter(18) - 6, 105 - 44 * front - 58 * back, -4),
          point(32 + jitter(15), 114 + lift - 36 * front - 43 * back, jitter(13)),
          point(79 - front * 22 - back * 39 + jitter(9), 78 + lift - front * 13, jitter(13)),
          point(98 - front * 28 - back * 40 + jitter(11), 24 + lift, jitter(14) - front * 31),
          point(111 - front * 24 - back * 55 + jitter(10), -29 + length * .5 - extra * .38, jitter(16) - front * 62),
          point(85 - front * 6 - back * 69 + jitter(15), -90 + length + front * 27 - extra, jitter(22) - front * 48),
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
  const mesh = new T.Mesh(geo, new T.MeshStandardMaterial({ map, vertexColors: true, roughness: beard ? .94 : .76, envMapIntensity: beard ? .18 : .35 }));
  mesh.castShadow = mesh.receiveShadow = true;
  // Skip sub-pixel flyaways at the keyboard and in wider shots.
  const centre = V();
  mesh.onBeforeRender = (_, scene, camera) => {
    const near = centre.setFromMatrixPosition(mesh.matrixWorld).distanceToSquared(camera.position) < 2.4 ** 2;
    geo.setDrawRange(0, near ? geo.index.count : coreCount);
  };
  return mesh;
}
