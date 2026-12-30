// The band: two rigged bodies (Microsoft Rocketbox, MIT, taken from Good Boy) re-dressed on canvas,
// with shell hair and beards, posed by code (two-bone IK on the instruments, look-at, jaw).
import { fitPortrait } from './portraits.js';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const Q = () => new T.Quaternion(), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const base = {};
export async function loadBodies() {
  const L = new GLTFLoader();
  const images = new T.ImageLoader();
  const ids = Object.keys(LOOKS);
  const [a, b, ...faces] = await Promise.all([
    L.loadAsync('models/om-a.glb'), L.loadAsync('models/om-b.glb'),
    ...ids.map(id => images.loadAsync('tex/' + id + '.jpg')),
  ]);
  Object.assign(base, { a, b, faces: Object.fromEntries(ids.map((id, i) => [id, faces[i]])) });
}
const canvas = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
const tex = (c, srgb = true) => { const t = new T.CanvasTexture(c); t.flipY = false; t.anisotropy = 4; if (srgb) t.colorSpace = T.SRGBColorSpace; return t; };

/* blur by scaling down and up: canvas filters are missing in older Safari */
function soft(g, src, S, k) { const [c, q] = canvas(Math.max(8, S / k | 0)); q.imageSmoothingQuality = 'high'; q.drawImage(src, 0, 0, c.width, c.height); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, S, S); }
/* UV layout shared by both bodies, in 0..1: torso, two sleeves, two forearms, two trouser legs */
const TORSO = [.29, .0, .42, .9], SLEEVES = [[0, .435, .305, .3], [.69, .435, .31, .3]], LEGS = [[0, 0, .3, .43], [.7, 0, .3, .43]];
/* repaint a region: keep its shading (luminance around the region's mean), change its colour */
function dye(g, S, [x, y, w, h], col, o = {}) {
  x = x * S | 0; y = y * S | 0; w = Math.min(S - x, w * S | 0); h = Math.min(S - y, h * S | 0);
  const im = g.getImageData(x, y, w, h), d = im.data, c = new T.Color(col).convertLinearToSRGB(), s2 = o.stripe && new T.Color(o.stripe).convertLinearToSRGB();
  let m = 0, n = 0; for (let i = 0; i < d.length; i += 16) { const l = d[i] + d[i + 1] + d[i + 2]; if (l > 60) { m += l; n++; } } m /= n || 1;
  for (let i = 0; i < d.length; i += 4) {
    const px = (i / 4) % w, py = (i / 4 / w) | 0, l = d[i] + d[i + 1] + d[i + 2];
    if (o.skip && o.skip(d[i], d[i + 1], d[i + 2])) continue;
    let k = o.flat ? 1 : 1 + ((l / m) - 1) * (o.k ?? 1); k = clamp(k, .25, 1.5);
    let q = c; if (s2 && o.plaid) { const A = py % 46 < 20, Z = px % 46 < 20; if (A && Z) q = s2; else if (A || Z) q = o.mid ??= c.clone().lerp(s2, .55); } else if (s2 && (py % (o.pitch || 17)) < (o.sw || 5)) q = s2;
    const f = 255 * k * (1 + ((px * 7 + py * 13) % 5 - 2) * .008); d[i] = q.r * f; d[i + 1] = q.g * f; d[i + 2] = q.b * f;
  }
  g.putImageData(im, x, y);
}
const skinish = (r, g, b) => r > 120 && r > b * 1.35 && r > g * 1.12;
export const LOOKS = {
  andrei: { body: 'b', h: 1.77, wide: 1.09, arms: 1.2, shirt: '#c9c4b8', stripe: '#2b2c30', plaid: 1, legs: '#24262c', iris: '#915733', hair: { col: '#281913' }, shape: [.92, 1.018, 1], skin: '#fffffa' },
  'razvan-m': { body: 'b', h: 1.8, shirt: '#161c2c', legs: '#7f9bb8', hair: { col: '#33241a', low: 1 }, shape: [.945, .985, 1], beard: { col: '#33241a', len: .007, a: .41 }, skin: '#fff' },
  'razvan-r': { body: 'b', h: 1.79, shirt: '#5a1620', legs: '#3a3d42', trousers: { thigh: .8, knee: .76, hem: .68 }, hair: { col: '#241811', len: .006, dens: 220, layers: 7 }, shape: [1, .99, 1], iris: '#77543a', lid: .2, beard: { col: '#36251d', len: .0046, a: .23, dens: 1120, goatee: true }, skin: '#fffaf6' },
  vlad: { body: 'b', h: 1.83, wide: 1.03, shirt: '#c99c86', legs: '#1b1c20', under: '#121214', hair: { col: '#100f12', len: .0035, dens: 700, layers: 5 }, shape: [1.01, 1.01, 1], beard: { col: '#201a19', len: .0048, a: .42, dens: 1190, stubble: true }, glasses: 1, skin: '#fffaf6', iris: '#755137', lid: .15 },
  gion: { body: 'b', h: 1.82, shirt: '#5a5038', legs: '#4a4436', trousers: { thigh: 1.28, knee: 1.6, hem: 1.95 }, skin: '#fffaf6', hair: { col: '#1d1512', len: .007, dens: 240, droop: .5, layers: 8 }, shape: [.95, 1.03, 1], iris: '#9a8151', lid: .143, beard: { col: '#1d1512', len: .013, a: .48, droop: .93, layers: 13 }, bun: 1 },
};
function bodyTex(src, L, clay) {
  const S = 1024, [c, g] = canvas(S); clay ? soft(g, src, S, 7) : g.drawImage(src, 0, 0, S, S);
  const st = { stripe: L.stripe, plaid: L.plaid, k: clay ? .5 : 1.1, pitch: 18, sw: 5 };
  dye(g, S, TORSO, L.shirt, st); for (const s of SLEEVES) dye(g, S, s, L.shirt, { ...st, skip: skinish });
  for (const l of LEGS) dye(g, S, l, L.legs, { k: clay ? .4 : 1 });
  return c;
}
function masks(src, L, face) {
  // red = hair, green = beard, in head UV space
  const short = !!L.hair?.len;
  const S = 256, [c, g] = canvas(S); g.drawImage(src, 0, 0, S, S); const im = g.getImageData(0, 0, S, S), d = im.data, low = L.hair?.low;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 4, u = x / S, v = y / S, l = (d[i] + d[i + 1] + d[i + 2]) / 765, side = Math.abs(u - .5);
    const hairy = v < .47 && !(side < .23 && v > .30) && (l < .36 || v < .1) && !(side < .185 && v > .16) && !(side > .2 && side < .3 && v > .29 && v < .43 && !(low && side < .31 && v < .36));
    // The short cuts need continuous coverage underneath the locks at the temples.
    const temple = short && side > .115 && side < .23 && y < Math.min(71, 34 + (side * S - 30) * 1.75);
    d[i] = temple || hairy || (low && v < .44 && side > .3) ? 255 : 0; d[i + 1] = d[i + 2] = 0; d[i + 3] = 255;
  }
  g.putImageData(im, 0, 0);
  if (L.beard) {
    // Match shell length to the photographed facial hair. Keep the upper lip
    // short even on a long beard and feather into the skin above the jaw.
    const [, ctx] = canvas(S);
    ctx.drawImage(face, 88, 38, 80, 96);
    const data = ctx.getImageData(0, 0, S, S).data;
    const mask = g.getImageData(0, 0, S, S);
    const ramp = T.MathUtils.smoothstep;
    for (let y = 81; y < 138; y++) for (let x = 70; x < 186; x++) {
      const i = (y * S + x) * 4, side = Math.abs(x - 128);
      const dark = 1 - ramp(data[i], 52, 164);
      const jaw = ramp(y, 111 - .51 * side, 124 - .49 * side);
      const edge = (1 - ramp(side, 48, 55)) * (1 - ramp(y, 136 - .007 * side ** 2, 141 - .007 * side ** 2));
      const lip = (1 - ramp(side, 12, 19)) * (1 - ramp(Math.abs(y - 105), 1.5, 3.8));
      const moustache = (1 - ramp(side, 15, 21)) * ramp(y, 93, 98) * (1 - ramp(y, 103, 106));
      let beard;
      if (L.beard.goatee) {
        const patch = (1 - ramp(side, 1, 6)) * ramp(y, 109, 112) * (1 - ramp(y, 113, 117));
        const chin = (1 - ramp(side, 6, 19)) * ramp(y, 114, 125);
        beard = (.72 * patch + chin) * (.17 + .67 * dark);
      } else {
        const cheek = ramp(y, 102 - side * .64, 117 - side * .56);
        const chin = L.beard.stubble ? ramp(y, 109, 119) * .71 : 0;
        const coverage = Math.max(cheek * (.48 + .52 * dark), chin, jaw);
        beard = coverage * (.53 + .47 * Math.max(dark, jaw, chin));
      }
      // A soft transition from the sideburns to the shorter growth on Vlad's cheeks.
      if (L.beard.stubble) beard *= .53 + .41 * ramp(y, 97, 124);
      const strength = Math.max(beard, moustache * dark * (L.beard.stubble ? .48 : .62));
      mask.data[i + 1] = 255 * strength * edge * (1 - lip);
    }
    g.putImageData(mask, 0, 0);
  }
  const [c2, g2] = canvas(S); soft(g2, c, S, 2); return c2;
}
function headTex(src, L, mask, clay, face) {
  const S = 1024, [c, g] = canvas(S); clay ? soft(g, src, S, 9) : g.drawImage(src, 0, 0, S, S);
  if (clay) { // eyes stay sharp
    g.save(); g.beginPath(); g.rect(0, S * .6, S, S * .4); g.clip(); g.drawImage(src, 0, 0, S, S); g.restore();
  }
  // Face patches follow the common head UVs. The eyes move independently.
  g.drawImage(face, 352, 152);
  g.save(); g.globalCompositeOperation = 'multiply';
  g.fillStyle = L.iris || '#875c40'; g.beginPath(); g.arc(270, 955, 18, 0, Math.PI * 2); g.fill(); g.restore();
  const m = mask.getContext('2d').getImageData(0, 0, 256, 256).data, im = g.getImageData(0, 0, S, S), d = im.data;
  const sk = new T.Color(L.skin || '#fff').convertLinearToSRGB(), hc = new T.Color(L.hair?.col || '#222').convertLinearToSRGB(), bc = new T.Color(L.beard?.col || '#222').convertLinearToSRGB();
  for (let y = 0; y < S * .86; y++) for (let x = 0; x < S; x++) {
    const i = (y * S + x) * 4, j = ((y >> 2) * 256 + (x >> 2)) * 4, isEye = y > S * .6 && x < S * .42; if (isEye) continue;
    const l = (d[i] + d[i + 1] + d[i + 2]) / 765, n = .75 + .5 * (((x * 73 ^ y * 179) & 63) / 63);
    let r = d[i] * sk.r, gg = d[i + 1] * sk.g, b = d[i + 2] * sk.b;
    // Prevent the selective red pass from tinting the lips and nostrils.
    if (clay) {
      const grey = 255 * l;
      r += (grey - r) * .55; gg += (grey - gg) * .55; b += (grey - b) * .55;
    }
    const h = m[j] / 255 * (L.hair ? .92 : 0), q = m[j + 1] / 255 * (L.beard ? L.beard.a * .82 : 0), k = 255 * (.45 + l * 1.1) * (clay ? 1 : n);
    r += (hc.r * k - r) * h; gg += (hc.g * k - gg) * h; b += (hc.b * k - b) * h;
    r += (bc.r * k - r) * q; gg += (bc.g * k - gg) * q; b += (bc.b * k - b) * q;
    d[i] = r; d[i + 1] = gg; d[i + 2] = b;
  }
  g.putImageData(im, 0, 0); return c;
}
/* fur shells: N copies of the masked triangles, pushed out along the normal, noise-cut per layer */
function shells(head, mask, ch, o, up, unit, clay) {
  const G = head.geometry, uv = G.attributes.uv, ix = G.index.array, md = mask.getContext('2d').getImageData(0, 0, 256, 256).data;
  const w = (i) => md[((clamp(uv.getY(i) * 256 | 0, 0, 255)) * 256 + clamp(uv.getX(i) * 256 | 0, 0, 255)) * 4 + ch];
  const tri = []; for (let i = 0; i < ix.length; i += 3) if (w(ix[i]) + w(ix[i + 1]) + w(ix[i + 2]) > 90 && uv.getY(ix[i]) < .6) tri.push(ix[i], ix[i + 1], ix[i + 2]);
  const N = clay ? Math.max(6, o.layers * .7 | 0) : o.layers || 10, n = tri.length, g = new T.BufferGeometry();
  for (const k of ['position', 'normal', 'uv', 'skinIndex', 'skinWeight']) {
    const a = G.attributes[k], s = a.itemSize, A = new (k == 'skinIndex' ? Uint16Array : Float32Array)(n * N * s);
    for (let l = 0; l < N; l++) for (let i = 0; i < n; i++) for (let j = 0; j < s; j++) A[(l * n + i) * s + j] = a.getComponent(tri[i], j);
    g.setAttribute(k, new T.BufferAttribute(A, s));
  }
  const ly = new Float32Array(n * N); for (let i = 0; i < ly.length; i++) ly[i] = ((i / n | 0) + 1) / N; g.setAttribute('ly', new T.BufferAttribute(ly, 1));
  const M = new T.MeshStandardMaterial({ color: o.col, roughness: clay ? .6 : .72, side: T.DoubleSide, envMapIntensity: .5 });
  const mt = tex(mask, false), chan = 'rgb'[ch], dens = (o.dens || 180) * (clay ? .75 : 1);
  M.onBeforeCompile = (s) => {
    s.uniforms.mk = { value: mt }; s.uniforms.uUp = { value: up };
    s.vertexShader = 'attribute float ly;varying float vL;varying vec2 vU;uniform vec3 uUp;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vL=ly;vU=uv;{float L=${(o.len / unit).toFixed(3)};vec3 a=vec3(sin(uv.x*61.+uv.y*23.),sin(uv.y*71.+2.),sin(uv.x*47.-uv.y*39.+4.));
      transformed+=normal*L*ly*(1.+.28*a.x*${(o.curl || .3).toFixed(2)})+uUp*L*(${(o.up || 0).toFixed(2)}*ly-${(o.droop || 0).toFixed(2)}*ly*ly)+a*L*ly*ly*${((o.curl || .15) * .34).toFixed(3)};}`);
    s.fragmentShader = 'varying float vL;varying vec2 vU;uniform sampler2D mk;float hh(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      {vec2 p=vU*${dens.toFixed(1)};p+=${((o.curl || 0) * 1.1).toFixed(2)}*vec2(sin(vL*6.+floor(p.y)*2.1),cos(vL*6.+floor(p.x)*1.7));vec2 c=floor(p),f=fract(p)-.5;float r=hh(c);float m=texture2D(mk,vU).${chan};
      if(hh(c+3.1)>smoothstep(.08,.75,m))discard;float t=vL/max(.001,m*(.55+.45*r));if(m<.1||t>1.||dot(f,f)>.42*(1.05-t*.85)+.02)discard;diffuseColor.rgb*=(.65+1.1*vL)*(.7+.6*hh(c+7.));}`);
  };
  M.customProgramCacheKey = () => ['sh', ch, clay, JSON.stringify(o)].join();
  const m = new T.SkinnedMesh(g, M); m.bind(head.skeleton, head.bindMatrix); m.frustumCulled = false; m.castShadow = o.len > .02; m.receiveShadow = true; head.parent.add(m); return m;
}
/* the cut of the trousers: the cloth is moved around the leg bones, `thigh`, `knee` and `hem` say how wide it is there compared with the scan */
function trousers(body, cut) {
  const G = (body.geometry = body.geometry.clone()), S = body.skeleton, P = G.attributes.position = G.attributes.position.clone(), si = G.attributes.skinIndex, sw = G.attributes.skinWeight, inv = body.bindMatrix.clone().invert(), at = (r) => { const i = S.bones.findIndex((b) => r.test(b.name)); return V().setFromMatrixPosition(S.boneInverses[i].clone().invert()); };
  const nm = S.bones.map((b) => b.name), leg = ['L', 'R'].map((s) => ({ h: at(new RegExp(s + '_?.?Thigh$')), k: at(new RegExp(s + '_?.?Calf$')), a: at(new RegExp(s + '_?.?Foot$')), w: nm.map((n) => (new RegExp(s + '_?.?(Thigh|Calf)').test(n) ? 1 : 0)) })), mid = leg[0].h.clone().add(leg[1].h).multiplyScalar(.5), side = leg[0].h.clone().sub(leg[1].h).normalize(), p = V(), c = V(), d = V(), ss = T.MathUtils.smoothstep;
  for (let i = 0; i < P.count; i++) for (const g of leg) {
    let w = 0; for (let j = 0; j < 4; j++) w += g.w[si.getComponent(i, j)] * sw.getComponent(i, j); if (w < .02) continue; p.fromBufferAttribute(P, i).applyMatrix4(body.bindMatrix);
    const up = c.copy(g.k).sub(g.h), a = p.clone().sub(g.h).dot(up) / up.lengthSq(), low = V().copy(g.a).sub(g.k), b = p.clone().sub(g.k).dot(low) / low.lengthSq(), t = a < 1 ? clamp(a, 0, 1) : 1 + clamp(b, 0, 1.1), f = t < 1 ? 1 + (cut.thigh - 1) * ss(t, .08, .4) + (cut.knee - cut.thigh) * ss(t, .45, 1) : cut.knee + (cut.hem - cut.knee) * Math.min(1, t - 1);
    if (t < 1) c.copy(g.h).addScaledVector(up.clone(), t); else c.copy(g.k).addScaledVector(low, t - 1); d.copy(p).sub(c); const x = d.dot(side) * Math.sign(g.h.clone().sub(mid).dot(side)), fold = f > 1 ? 1 + .05 * Math.sin(Math.atan2(d.z, d.x) * 5 + t * 5) * Math.min(1, t) : 1; let k = (f * fold - 1) * w; if (k > 0 && x < 0) k *= t < 1 ? .35 + .3 * t : .65; p.addScaledVector(d, k); p.applyMatrix4(inv); P.setXYZ(i, p.x, p.y, p.z);
  }
}
export class Person {
  constructor(id, { firstPerson = false } = {}) {
    const L = this.L = LOOKS[id]; this.id = id; const src = base[L.body]; this.root = new T.Group(); const o = this.o = skClone(src.scene); this.root.add(o);
    this.b = {}; this.styles = [{}, {}];
    // relaxed standing pose from the first idle frame
    const clip = src.animations.find((a) => a.name == 'stat'), mx = new T.AnimationMixer(o); mx.clipAction(clip).play(); mx.update(.01);
    o.updateMatrixWorld(true);
    o.traverse((m) => { if (m.isBone) this.b[m.name.replace(/^Bip01_?/, '').replace(/[ .]/g, '_') || 'root'] = m; });
    mx.stopAllAction && (this.mx = mx);
    const box = () => { const b = new T.Box3(), p = V(); for (const k in this.b) if (!/Nub/.test(k)) b.expandByPoint(this.b[k].getWorldPosition(p)); return b; };
    let e = box(); const s = L.h / ((e.max.y - e.min.y) * 1.09); o.scale.multiplyScalar(s); o.updateMatrixWorld(true); e = box();
    const pv = this.b.Pelvis.getWorldPosition(V()); o.position.x -= pv.x; o.position.z -= pv.z; o.position.y -= e.min.y - .03; o.updateMatrixWorld(true);
    this.rest = {}; for (const k in this.b) this.rest[k] = { q: this.b[k].quaternion.clone(), p: this.b[k].position.clone() };
    const meshes = []; o.traverse((m) => { if (m.isSkinnedMesh) meshes.push(m); });
    this.meshes = meshes; let head;
    for (const m of meshes) {
      m.frustumCulled = false; m.castShadow = m.receiveShadow = true; const n = m.material.name; m.material = m.material.clone(); m.userData.k = /head/.test(n) ? 'head' : /opac/.test(n) ? 'op' : 'body';
      if (m.userData.k == 'head') head = m; if (m.userData.k == 'op') { m.material.alphaTest = .4; m.material.transparent = false; m.visible = false; }
    }
    this.head = head; this.fur = [[], []];
    const body = meshes.find((m) => m.userData.k == 'body'), hi = head.material.map.image, bi = body.material.map.image, mask = masks(hi, L, base.faces[id]);
    const unit = head.getWorldScale(V()).x || 1; const bs = new T.Matrix4().copy(head.bindMatrix); // bind space -> world scale through a bone
    const bi0 = head.skeleton.boneInverses[head.skeleton.bones.indexOf(this.b.Head)], sc = this.b.Head.getWorldScale(V()).x * V().setFromMatrixScale(bi0).x * V().setFromMatrixScale(bs).x;
    // world up expressed in bind space
    const hm = this.b.Head.matrixWorld.clone().multiply(bi0).multiply(bs).invert(), up = V(0, 1, 0).transformDirection(hm);
    this.unit = sc || unit;
    if (!firstPerson) fitPortrait(this, hm.invert());
    for (const st of [0, 1]) {
      const clay = st == 0, bt = tex(bodyTex(bi, L, clay)), ht = tex(headTex(hi, L, mask, clay, base.faces[id]));
      this.styles[st] = {
        body: new T.MeshStandardMaterial({ map: bt, normalMap: body.material.normalMap, normalScale: new T.Vector2(1, 1).multiplyScalar(clay ? .55 : 1), roughness: clay ? .62 : .86, envMapIntensity: .6 }),
        head: new T.MeshPhysicalMaterial({ map: ht, normalMap: clay ? null : head.material.normalMap, roughness: clay ? .5 : .58, envMapIntensity: .6, sheen: clay ? 0 : .25, sheenRoughness: .5, sheenColor: new T.Color('#ff9a7a') }),
      };
      // The bass position is right above the red floor light. Desaturate its
      // reflection before the monochrome pass picks it up as a red accent.
      if (clay && id == 'razvan-m' && !firstPerson) {
        this.styles[st].head.onBeforeCompile = shader => {
          shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>',
            'outgoingLight = vec3(dot(outgoingLight, vec3(.36, .52, .12)));\n#include <opaque_fragment>');
        };
      }
      if (!firstPerson) {
        if (L.hair?.len) this.fur[st].push(shells(head, mask, 0, L.hair, up, this.unit, clay));
        if (L.beard && L.beard.len > .004) this.fur[st].push(shells(head, mask, 1, { layers: 9, dens: 840, droop: .7, ...L.beard }, up, this.unit, clay));
      }
    }

    if (L.trousers && !firstPerson) trousers(body, L.trousers);
    if (firstPerson) { // only the arms (and the legs of whoever is sitting)
      head.visible = false; const G = body.geometry = body.geometry.clone(), ix = G.index.array, si = G.attributes.skinIndex, sw = G.attributes.skinWeight, bn = body.skeleton.bones.map((b) => (firstPerson == 'legs' ? /Arm|Forearm|Hand|Finger|Thigh|Calf|Foot|Toe/i : /Forearm|Hand|Finger/i).test(b.name)), arm = (v) => { let w = 0; for (let j = 0; j < 4; j++) if (bn[si.getComponent(v, j)]) w += sw.getComponent(v, j); return w > (firstPerson == 'legs' ? .6 : .5); }, keep = [];
      for (let i = 0; i < ix.length; i += 3) if (arm(ix[i]) && arm(ix[i + 1]) && arm(ix[i + 2])) keep.push(ix[i], ix[i + 1], ix[i + 2]); G.setIndex(keep);
      if (firstPerson != 'legs') this.ownSleeves(L);
    }
    this.look = V(0, 1.6, 3); this.lookW = 0; this.yaw = 0; this.pit = 0; this.jaw = 0; this.nod = 0; this.brow = 0; this.blink = 2 + Math.random() * 3;
    if (L.arms) for (const s of 'LR') { this.b[s + '_UpperArm'].scale.set(1, L.arms, L.arms); this.b[s + '_Hand'].scale.set(1, 1 / L.arms, 1 / L.arms); } this.root.scale.x = L.wide || 1;
    this.setStyle(1);
  }
  /* first person: the scan's upper arm cannot be cut off cleanly, so a whole sleeve of its own runs from the cuff up to the shoulder */
  ownSleeves(L) {
    const cloth = (n) => { const t = new T.TextureLoader().load('tex/tesatura_' + n + '.jpg'); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(3, 4); if (n == 'c') t.colorSpace = T.SRGBColorSpace; return t; }, M = new T.MeshStandardMaterial({ color: new T.Color(L.shirt).multiplyScalar(1.15), map: cloth('c'), normalMap: cloth('n'), normalScale: new T.Vector2(1.6, 1.6), roughness: .9, envMapIntensity: .5, side: T.DoubleSide }), fold = (g, u) => { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(z, x), k = 1 + .05 * Math.sin(y * 62 * u + Math.sin(a * 2) * 2.6) + .02 * Math.sin(a * 5 + y * 30 * u); P.setXYZ(i, x * k, y, z * k); } g.computeVertexNormals(); return g; };
    // the end by the shoulder goes past the eyes, below and behind them, where one's own shoulder is
    const pts = [[0, -.13], [.03, -.12], [.05, -.07], [.0555, .02], [.053, .3], [.057, .62], [.064, 1], [.05, 1.12], [0, 1.16]].map(([r, y]) => new T.Vector2(r, y)), g = fold(new T.LatheGeometry(new T.SplineCurve(pts).getPoints(46).map((v) => new T.Vector2(Math.max(0, v.x), v.y)), 28), .3), Y = V(0, 1, 0), e = V(), a = V(), q = new T.Quaternion(), k = V(1, 1, 1);
    for (const s of 'LR') { const m = new T.Mesh(g, M), el = this.b[s + '_Forearm']; m.frustumCulled = false; m.receiveShadow = true; m.matrixWorldAutoUpdate = false; this.root.add(m); m.onBeforeRender = () => { e.setFromMatrixPosition(el.matrixWorld); this.root.localToWorld(a.set(s == 'L' ? .21 : -.21, 1.2, -.3)).sub(e); k.y = a.length(); m.matrixWorld.compose(e, q.setFromUnitVectors(Y, a.normalize()), k); };
      const c = new T.Mesh(fold(new T.LatheGeometry([[0, -.055], [.03, -.047], [.049, -.022], [.055, .005], [.053, .04], [.052, .085], [.047, .1]].map(([r, y]) => new T.Vector2(r, y)), 28), 1), M), h = this.b[s + '_Hand'], d = V(); c.frustumCulled = false; c.receiveShadow = true; c.matrixWorldAutoUpdate = false; this.root.add(c); c.onBeforeRender = () => { e.setFromMatrixPosition(el.matrixWorld); d.setFromMatrixPosition(h.matrixWorld).sub(e).normalize(); c.matrixWorld.compose(e, q.setFromUnitVectors(Y, d), a.set(1, 1, 1)); }; }
  }
  setStyle(s) {
    this.style = s; for (const m of this.meshes) if (this.styles[s][m.userData.k]) m.material = this.styles[s][m.userData.k];
    this.fur.forEach((f, i) => f.forEach((m) => (m.visible = i == s))); this.headScale = s == 0 ? 1.13 : 1;
  }
  wp(k) { return this.b[k].getWorldPosition(V()); }
  /* rotate bone so that the segment bone->child points along dir (world) */
  aim(k, child, dir) {
    const b = this.b[k]; b.updateWorldMatrix(true, false); this.b[child].updateWorldMatrix(true, false);
    const cur = this.wp(child).sub(this.wp(k)).normalize(), d = Q().setFromUnitVectors(cur, dir.clone().normalize()); this.wrot(b, d);
  }
  wrot(b, d) { const w = b.getWorldQuaternion(Q()), p = b.parent.getWorldQuaternion(Q()); b.quaternion.copy(p.invert().multiply(d).multiply(w)); b.updateMatrixWorld(true); }
  /* target = wrist position in world; pole = where the elbow points */
  reach(side, target, pole) { this.ik(side + '_UpperArm', side + '_Forearm', side + '_Hand', target, pole); }
  ik(U, F, H, target, pole) {
    if (!Number.isFinite(target.x + target.y + target.z)) return; // a bad target must never make a limb vanish
    const a = this.wp(U), l1 = a.distanceTo(this.wp(F)), l2 = this.wp(F).distanceTo(this.wp(H));
    const d = target.clone().sub(a), L = clamp(d.length(), .05, (l1 + l2) * .995); d.normalize();
    const c = clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1), pl = pole.clone().addScaledVector(d, -pole.dot(d)).normalize();
    this.aim(U, F, d.clone().multiplyScalar(c).addScaledVector(pl, Math.sqrt(1 - c * c)));
    this.aim(F, H, a.clone().addScaledVector(d, L).sub(this.wp(F)));
  }
  /* fingers = direction the fingers point, palm = direction the palm faces (world) */
  hand(side, fingers, palm, curl = .5, thumb = .2) {
    const H = side + '_Hand', h = this.b[H], p0 = this.wp(H), f = this.wp(side + '_Finger2').sub(p0).normalize(), s = this.wp(side + '_Finger1').sub(this.wp(side + '_Finger4')).normalize();
    const n = V().crossVectors(f, s).multiplyScalar(side == 'L' ? 1 : -1).normalize(); s.crossVectors(f, n);
    const F = fingers.clone().normalize(), Nn = palm.clone().addScaledVector(F, -palm.dot(F)).normalize(), S2 = V().crossVectors(F, Nn);
    const A = Q().setFromRotationMatrix(new T.Matrix4().makeBasis(f, n, s)), B = Q().setFromRotationMatrix(new T.Matrix4().makeBasis(F, Nn, S2)); this.wrot(h, B.multiply(A.invert()));
    const ax = V().crossVectors(F, Nn).normalize();
    for (let i = 1; i <= 4; i++) { const c = Array.isArray(curl) ? curl[i - 1] : curl; for (const [k, m] of [['', .9], ['1', 1.1], ['2', .7]]) { const b = this.b[`${side}_Finger${i}${k}`]; if (b) this.wrot(b, Q().setFromAxisAngle(ax, c * m)); } }
  }
  reset() { for (const k in this.b) { this.b[k].quaternion.copy(this.rest[k].q); this.b[k].position.copy(this.rest[k].p); } this.o.updateMatrixWorld(true); }
  /* world-axis turn in the character's own frame: x = pitch forward, y = yaw left, z = lean */
  turn(k, x, y, z = 0) { const q = this.root.getWorldQuaternion(Q()), e = Q().setFromEuler(new T.Euler(x, y, z, 'YXZ')); this.wrot(this.b[k], q.clone().multiply(e).multiply(q.invert())); }
  face(dt) {
    const h = this.b.Head, p = this.wp('Head'), inv = this.root.getWorldQuaternion(Q()).invert(), d = this.look.clone().sub(p).applyQuaternion(inv);
    const ty = clamp(Math.atan2(d.x, d.z), -1.15, 1.15), tp = clamp(-Math.atan2(d.y - .06, Math.hypot(d.x, d.z)), -.5, .75), k = 1 - Math.exp(-dt * 4.2);
    this.yaw += (ty - this.yaw) * k; this.pit += (tp - this.pit) * k;
    this.turn('Neck', this.pit * .35, this.yaw * .4); this.turn('Head', this.pit * .65 + this.nod, this.yaw * .6, this.tilt || 0);
    { const p = this.L.shape || [1, 1, 1], k = this.headScale; h.scale.set(k * p[1], k * p[2], k * p[0]); }
    { const ex = clamp(tp - this.pit, -.25, .3), ey = clamp(ty - this.yaw, -.42, .42); this.turn('LEye', ex, ey); this.turn('REye', ex, ey); } // the eyes get there first
    if (this.jaw > .01) this.turn('MJaw', this.jaw * (this.id == 'andrei' ? .155 : .28), 0);
    this.blink -= dt; const bl = this.blink < .12 ? 1 : 0; if (this.blink < 0) this.blink = 1.5 + Math.random() * 4;
    const lid = bl ? .5 : this.L.lid ?? .075;
    if (lid) for (const e of ['LEyeBlinkTop', 'REyeBlinkTop']) this.b[e] && this.turn(e, lid, 0);
    this.swayHair?.(dt);
    if (this.brow) for (const e of ['LInnerEyebrow', 'RInnerEyebrow', 'MMiddleEyebrow', 'LOuterEyebrow', 'ROuterEyebrow']) { const b = this.b[e]; if (b) { b.position.y += 0; const w = b.getWorldPosition(V()); w.y += this.brow * .007; b.position.copy(b.parent.worldToLocal(w)); } }
  }
}
