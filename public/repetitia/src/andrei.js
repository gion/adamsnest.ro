import * as T from 'three';
import { bake } from './bake.js';
const V = (x, y, z) => new T.Vector3(x, y, z);
const smooth = T.MathUtils.smoothstep;

export function fitAndrei(p, mount) {
  p.shades = sunglasses(mount);
  fitSleeves(p);
}

// Sculpt each sleeve in the bind pose, keeping the elbow, cuff and hand
// attached to their original bones. Only the drummer gets these two shapes.
function fitSleeves(p) {
  const mesh = p.meshes.find(m => m.userData.k == 'body');
  const geo = mesh.geometry = mesh.geometry.clone();
  const { position, skinWeight, skinIndex } = geo.attributes;
  const shapes = [];
  for (const side of 'RL') {
    const upper = p.b[side + '_UpperArm'];
    const index = mesh.skeleton.bones.indexOf(upper);
    const local = mesh.skeleton.boneInverses[index].clone().multiply(mesh.bindMatrix);
    const bind = local.clone().invert();
    const length = p.b[side + '_Forearm'].position.length();
    const delta = new T.Float32BufferAttribute(new Float32Array(position.count * 3), 3);
    for (let i = 0; i < position.count; i++) {
      let w = 0;
      for (let k = 0; k < 4; k++) if (skinIndex.getComponent(i, k) == index) w += skinWeight.getComponent(i, k);
      if (!w) continue;
      const base = V().fromBufferAttribute(position, i);
      const v = base.clone().applyMatrix4(local);
      const t = v.x / length;
      const swell = w * smooth(t, .16, .53) * (1 - smooth(t, .61, .93));
      v.y *= 1 + swell * (v.y < 0 ? .24 : .095);
      v.z *= 1 + swell * .10;
      v.applyMatrix4(bind).sub(base);
      delta.setXYZ(i, v.x, v.y, v.z);
    }
    shapes.push(delta);
  }
  geo.morphTargetsRelative = true;
  geo.morphAttributes.position = shapes;
  mesh.updateMorphTargets();
  p.sleeves = mesh.morphTargetInfluences;
}

// Hinges above the ears, with a little clearance as the frames pass the brow.
function sunglasses(mount) {
  const pivot = new T.Group(), frames = new T.Group();
  mount.add(pivot);
  pivot.position.set(0, -6, -78);
  pivot.add(frames);
  const acetate = new T.MeshStandardMaterial({ color: '#0a1725', roughness: .26 });
  const silver = new T.MeshStandardMaterial({ color: '#d6d6c9', metalness: .75, roughness: .25 });
  const mirror = new T.MeshStandardMaterial({ side: T.DoubleSide, vertexColors: true, metalness: .65, roughness: .085, envMapIntensity: 2.4 });
  function add(geo, mat) {
    const m = new T.Mesh(geo, mat);
    frames.add(m);
    return m;
  }
  function rod(points, r) {
    add(new T.TubeGeometry(new T.CatmullRomCurve3(points), 18, r, 8), acetate);
  }
  // Rounded trapezoids with a thicker brow, wrapped around the temples.
  const path = new T.Shape();
  path.moveTo(10, 10);
  path.bezierCurveTo(13, 20, 54, 22, 63, 14);
  path.bezierCurveTo(68, 9, 64, -10, 59, -17);
  path.bezierCurveTo(53, -25, 28, -24, 21, -19);
  path.bezierCurveTo(14, -14, 8, 3, 10, 10);
  const rim = new T.Shape(path.getPoints(10).map(p => new T.Vector2(37 + (p.x - 37) * 1.16, p.y * 1.16 + 1)));
  rim.holes.push(path);
  const wrap = (g) => {
    const a = g.attributes.position;
    for (let i = 0; i < a.count; i++) {
      const x = a.getX(i), y = a.getY(i);
      a.setZ(i, a.getZ(i) - x * x * .0026 - y * .065);
    }
    g.computeVertexNormals();
    return g;
  };
  // Geometry gets merged for rendering. Reverse winding on the reflected
  // half so the two front faces point in the same direction.
  function half(g, sign) {
    if (sign > 0) return g;
    const h = g.clone().scale(-1, 1, 1);
    if (!h.index) h.setIndex(Array.from({ length: h.attributes.position.count }, (_, i) => i));
    const a = h.index.array;
    for (let i = 0; i < a.length; i += 3) [a[i], a[i + 2]] = [a[i + 2], a[i]];
    return h;
  }
  const border = wrap(new T.ExtrudeGeometry(rim, { depth: 3, bevelSize: .65, bevelThickness: .65, bevelSegments: 2, curveSegments: 10 }));
  const lens = wrap(new T.ShapeGeometry(path, 10));
  const pos = lens.attributes.position, normal = lens.attributes.normal, rgb = [];
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i);
    const n = V(x * .009 - .14, y * .008 + .07, 1).normalize();
    normal.setXYZ(i, n.x, n.y, n.z);
    rgb.push(...new T.Color('#0086b0').lerp(new T.Color('#96ed9a'), smooth(y, -13, 19)).toArray());
  }
  lens.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
  const lenses = [];
  for (const sign of [-1, 1]) {
    add(half(border, sign), acetate);
    lenses.push(half(lens, sign));
    const stud = add(new T.SphereGeometry(1, 10, 6), silver);
    stud.position.set(66 * sign, 14, -8.2);
    stud.scale.set(2.7, 1, 1);
    rod([V(66 * sign, 13, -10), V(73 * sign, 13, -23), V(80 * sign, 7, -103), V(79 * sign, -6, -137)], 2.7);
  }
  rod([V(-10, 13, 1), V(0, 12, 1), V(10, 13, 1)], 4.5);
  bake(frames);
  for (const g of lenses) add(g, mirror).position.z = 1.65;
  const shades = {
    frames, worn: false, pending: false,
    pose(u) {
      pivot.rotation.x = -.87 * (1 - u);
      frames.position.set(0, 4, 121 + 13 * Math.sin(Math.PI * u) + 30 * (1 - u));
    }
  };
  shades.pose(0);
  return shades;
}
