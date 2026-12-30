// The instruments, modelled in code from the band's photos: guitars to real scale lengths, kit, trumpet, amps.
import * as T from 'three';
import { V } from './people.js';
import { mat, mesh, box, cyl, rod, draw } from './room.js';
const CHR = () => mat('#c9ccd0', .16, 1), NIK = () => mat('#a9abad', .32, 1), BLK = () => mat('#121214', .5);
const rnd = (s) => () => (s = s * 16807 % 2147483647) / 2147483647;
const PI = Math.PI;
/* procedural grain: long soft streaks along u */
function grain(base, dark, w, h, seed, n = 260, a = .16) { return draw(w, h, (k) => { const r = rnd(seed); k.fillStyle = base; k.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { k.strokeStyle = dark; k.globalAlpha = a * r(); k.lineWidth = .6 + r() * 2.4; const y = r() * h, b = (r() - .5) * h * .1; k.beginPath(); k.moveTo(0, y); k.bezierCurveTo(w * .3, y + b, w * .6, y - b, w, y + b * .4); k.stroke(); } k.globalAlpha = 1; }); }
const memo = {}, M = (k, f) => (memo[k] ??= f());
const maple = () => M('maple', () => new T.MeshPhysicalMaterial({ map: grain('#d9a75f', '#7a4716', 1024, 128, 11), roughness: .34, clearcoat: .5, clearcoatRoughness: .25, envMapIntensity: .8 }));
const uvPlanar = (g, w, h) => { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5); return g; };
const TELE = [[.125, .029], [.148, .046], [.168, .085], [.158, .128], [.112, .151], [.05, .141], [-.01, .122], [-.07, .121], [-.13, .143], [-.19, .158], [-.246, .135], [-.276, .07], [-.281, 0], [-.276, -.07], [-.247, -.136], [-.19, -.162], [-.12, -.151], [-.06, -.127], [0, -.119], [.06, -.134], [.12, -.156], [.172, -.148], [.196, -.119], [.178, -.088], [.138, -.071], [.108, -.052], [.1, -.03]];
const OFFS = [[.13, .031], [.158, .05], [.205, .078], [.246, .112], [.232, .148], [.176, .157], [.1, .131], [.03, .111], [-.04, .113], [-.11, .136], [-.18, .16], [-.25, .152], [-.297, .1], [-.307, .03], [-.292, -.06], [-.252, -.13], [-.19, -.166], [-.12, -.165], [-.05, -.131], [.01, -.109], [.07, -.116], [.13, -.136], [.174, -.135], [.189, -.111], [.166, -.081], [.142, -.056], [.13, -.031]];
// Vlad's: round single-cut body, close to a Les Paul, with cream binding
const SINGLE = [[.112, .03], [.122, .062], [.148, .098], [.146, .128], [.108, .146], [.056, .141], [0, .121], [-.048, .111], [-.1, .121], [-.158, .149], [-.214, .158], [-.264, .137], [-.297, .082], [-.306, 0], [-.297, -.084], [-.264, -.142], [-.208, -.17], [-.148, -.161], [-.09, -.131], [-.045, -.114], [0, -.115], [.05, -.134], [.1, -.15], [.145, -.145], [.173, -.12], [.168, -.094], [.138, -.08], [.106, -.066], [.09, -.047], [.09, -.03]];
// Răzvan R.'s: a dreadnought acoustic, half outline from the neck joint to the tail, mirrored
const HALF = [[.155, .03], [.153, .085], [.13, .128], [.085, .146], [.035, .143], [-.02, .134], [-.07, .137], [-.13, .16], [-.19, .188], [-.25, .198], [-.305, .178], [-.34, .115], [-.351, .04]];
const DREAD = [...HALF, ...[...HALF].reverse().map(([x, y]) => [x, -y])];
const outline = (pts, k = 1) => { const c = new T.CatmullRomCurve3(pts.map((p) => V(p[0], p[1], 0)), false, 'centripetal'), s = new T.Shape(); c.getPoints(150).forEach((p, i) => s[i ? 'lineTo' : 'moveTo'](p.x * k, p.y * k)); s.closePath(); return s; };
export const GUITARS = {
  el: { pts: SINGLE, scale: .648, body: 'black', strings: 6, guard: 0, hum: 1, single: 1 },
  ac: { pts: DREAD, scale: .645, body: 'mahog', strings: 6, guard: 0, ac: 1 },
  te: { pts: TELE, scale: .648, body: 'burst', strings: 6, guard: '#17130f', hum: 1 },
  bass: { pts: OFFS, scale: .82, body: 'blue', strings: 4, guard: '#ece7da' },
};
function finish(kind) {
  return M('fin' + kind, () => {
    const o = { roughness: .28, clearcoat: 1, clearcoatRoughness: .07, envMapIntensity: 1 };
    if (kind == 'black') return new T.MeshPhysicalMaterial({ ...o, color: '#08080a' });
    if (kind == 'mahog') return new T.MeshPhysicalMaterial({ ...o, clearcoat: .6, map: grain('#6b3418', '#2a0f05', 1024, 640, 8, 420, .3) });
    if (kind == 'spruce') return new T.MeshPhysicalMaterial({ ...o, clearcoat: .6, clearcoatRoughness: .14, envMapIntensity: .7, map: grain('#cf9a58', '#8a5522', 1024, 640, 17, 380, .13) });
    if (kind == 'blue') return new T.MeshPhysicalMaterial({ ...o, color: '#7ea9b9' });
    const g = grain('#8a4a1c', '#2c1206', 1024, 640, 5, 420, .3); const c = g.image, k = c.getContext('2d'), a = k.createRadialGradient(470, 320, 90, 470, 320, 470); a.addColorStop(0, 'rgba(120,58,18,0)'); a.addColorStop(.55, 'rgba(50,18,8,.55)'); a.addColorStop(1, 'rgba(12,6,4,.97)'); k.fillStyle = a; k.fillRect(0, 0, 1024, 640); g.needsUpdate = true;
    return new T.MeshPhysicalMaterial({ ...o, map: g });
  });
}
/* neck towards +x, top = the face the audience sees (+z); the nut is at x1 */
export function guitar(kind) {
  const P = GUITARS[kind], bass = kind == 'bass', g = new T.Group(), ac = !!P.ac, d = ac ? .092 : .034, bv = ac ? .003 : .006, top = d / 2 + bv, xb = bass ? -.17 : -.135, x1 = xb + P.scale, x0 = ac ? .125 : .1, n = P.strings;
  const os = outline(P.pts); if (ac) os.holes.push(new T.Path().absarc(.008, 0, .05, 0, PI * 2, true));
  const bg = uvPlanar(new T.ExtrudeGeometry(os, { depth: d, bevelSize: bv, bevelThickness: bv, bevelSegments: 5, curveSegments: 12 }), .6, .36); mesh(bg, ac ? [finish('spruce'), finish('mahog')] : finish(P.body), 0, 0, -d / 2, g);
  if (ac) acoustic(g, top, d, xb, x1);
  if (P.single) {
    mesh(new T.ExtrudeGeometry(outline(P.pts), { depth: .0045, bevelSize: bv + .0022, bevelThickness: .0008, bevelSegments: 2, curveSegments: 12 }), mat('#e6dcc0', .4), 0, 0, d / 2 - .0002, g);
    const loop = [[.088, .036], [.1, .07], [.066, .083], [.03, .066], [.012, .03], [-.02, -.052], [-.085, -.062], [-.16, -.07], [-.176, -.094], [-.152, -.118], [-.08, -.108], [-.03, -.099], [.03, -.108], [.095, -.131], [.138, -.128], [.142, -.108], [.108, -.088], [.08, -.06], [.078, -.034]], ln = (k, z, m) => { const s = new T.Shape(), c = new T.CatmullRomCurve3(loop.map((p) => V(...p, 0)), true, 'centripetal'); c.getPoints(120).forEach((p, i) => s[i ? 'lineTo' : 'moveTo'](p.x, p.y)); mesh(new T.ExtrudeGeometry(s, { depth: .0009, bevelSize: k, bevelThickness: .0004, bevelSegments: 1 }), m, 0, 0, z, g).castShadow = false; };
    ln(.0024, top, mat('#d9d6cc', .4)); ln(.0004, top + .0011, new T.MeshPhysicalMaterial({ color: '#0a0a0c', roughness: .2, clearcoat: .8 }));
  }
  // neck, fretboard, frets where a real scale puts them
  const w0 = bass ? .06 : .056, w1 = bass ? .04 : .0425, wd = (x) => w0 + (w1 - w0) * (x - x0) / (x1 - x0), zf = top + .012;
  const taper = (a, b, z, h, m, e = 0) => { const s = new T.Shape(); s.moveTo(a, -wd(a) / 2 + e); s.lineTo(b, -wd(b) / 2 + e); s.lineTo(b, wd(b) / 2 - e); s.lineTo(a, wd(a) / 2 - e); s.closePath(); const q = new T.ExtrudeGeometry(s, { depth: h, bevelSize: .0015, bevelThickness: .0015, bevelSegments: 2 }); uvPlanar(q, 1, .1); return mesh(q, m, 0, 0, z, g); };
  taper(x0 - .055, x1, zf - .006, .005, ac ? M('rose', () => mat('#2b1710', .5)) : maple()); // board
  { const q = new T.CylinderGeometry(w1 * .47, w0 * .47, x1 - x0 + .02, 20, 1, false, PI / 2, PI); q.rotateZ(-PI / 2); q.scale(1, 1, .85); q.rotateX(0); const b = mesh(q, maple(), (x0 + x1) / 2, 0, zf - .006, g); b.rotation.x = PI; b.rotation.y = 0; b.scale.y = 1; b.rotation.set(0, 0, 0); const c = b.geometry; c.computeBoundingBox(); if (c.boundingBox.max.z > .004) c.rotateX(PI); }
  const fr = CHR(); for (let i = 1; i < 25; i++) { const x = x1 - P.scale * (1 - 2 ** (-i / 12)); if (x < x0 - .05) break; const f = cyl(.0011, .0011, wd(x) - .002, fr, x, 0, zf + .0008, g, 6); f.castShadow = false; if ([3, 5, 7, 9, 12, 15, 17, 19, 21].includes(i)) { const xm = (x + x1 - P.scale * (1 - 2 ** (-(i - 1) / 12))) / 2; for (const y of i == 12 ? [-.011, .011] : [0]) { const c = mesh(new T.CircleGeometry(.0032, 14), mat(ac ? '#e6dcc0' : '#18120c', .5), xm, y, zf + .0006, g); c.castShadow = false; } } }
  box(.004, w1, .007, mat('#efe8d8', .4), x1 + .001, 0, zf, g, .001);
  if (!ac) {
  // headstock: six (or four) in line, tuners on the player's upper side
  const hl = bass ? .215 : .18, h = new T.Shape(); h.moveTo(x1, -w1 / 2); h.bezierCurveTo(x1 + .02, -w1 / 2, x1 + .03, -.028, x1 + .055, -.03); h.lineTo(x1 + hl * .72, -.02); h.bezierCurveTo(x1 + hl * .95, -.022, x1 + hl * 1.04, .006, x1 + hl * .97, .03); h.bezierCurveTo(x1 + hl * .9, .05, x1 + hl * .8, .05, x1 + hl * .72, .046); h.lineTo(x1 + .035, .032); h.bezierCurveTo(x1 + .02, .03, x1 + .012, w1 / 2, x1, w1 / 2);
  mesh(uvPlanar(new T.ExtrudeGeometry(h, { depth: .01, bevelSize: .002, bevelThickness: .002, bevelSegments: 3 }), .4, .12), maple(), 0, 0, zf - .018, g);
  const zh = zf - .004; const st = bass ? NIK() : CHR();
  for (let i = 0; i < n; i++) {
    const px = x1 + .04 + i * (hl * .74 / n), py = .017 + i * (bass ? .003 : .0021); cyl(bass ? .0065 : .0038, bass ? .0065 : .0038, .014, CHR(), px, py, zh + .006, g, 14).rotation.x = PI / 2; cyl(bass ? .011 : .007, bass ? .011 : .007, .003, CHR(), px, py, zh + .001, g, 18).rotation.x = PI / 2;
    cyl(.0028, .0028, .026, CHR(), px, py + .026, zh - .014, g, 8); const key = mesh(new T.SphereGeometry(1, 14, 10), CHR(), px, py + (bass ? .048 : .043), zh - .014, g); key.scale.set(bass ? .013 : .0078, bass ? .011 : .0068, .0035); box(.017, .019, .012, CHR(), px, py + .006, zh - .02, g, .003);
    const y0 = (i - (n - 1) / 2) * (bass ? .019 : .0104), yn = (i - (n - 1) / 2) * (bass ? .0098 : .007), r = bass ? .0013 - i * .00016 : .00062 - i * .00006, j = n - 1 - i; // bass strings on top (+y)
    const s1 = rod(V(xb, -y0, top + .0125), V(x1, -yn, zf + .0035), r, st, g), s2 = rod(V(x1, -yn, zf + .0035), V(x1 + .04 + j * (hl * .74 / n), .017 + j * (bass ? .003 : .0021), zh + .009), r, st, g); s1.castShadow = s2.castShadow = false;
    box(bass ? .03 : .015, bass ? .012 : .0088, .007, CHR(), xb - .004, -y0, top + .0085, g, .002);
  }
  }
  // hardware
  if (P.guard) { const s = new T.Shape(), c = new T.CatmullRomCurve3((bass ? [[.13, .034], [.17, .075], [.12, .108], [.03, .088], [-.02, .02], [-.05, -.06], [-.1, -.115], [-.03, -.11], [.05, -.098], [.12, -.116], [.14, -.07], [.126, -.034]] : [[.1, .034], [.13, .06], [.1, .09], [.03, .062], [-.03, .05], [-.045, 0], [-.05, -.06], [-.045, -.105], [.02, -.103], [.09, -.12], [.13, -.12], [.128, -.075], [.095, -.034]]).map((p) => V(...p, 0)), true, 'centripetal'); c.getPoints(110).forEach((p, i) => s[i ? 'lineTo' : 'moveTo'](p.x, p.y)); mesh(new T.ExtrudeGeometry(s, { depth: .0016, bevelSize: .0006, bevelThickness: .0005, bevelSegments: 1 }), new T.MeshPhysicalMaterial({ color: P.guard, roughness: .32, clearcoat: .4 }), 0, 0, top, g).castShadow = false; }
  const pu = (x, w, l, chrome, rot = 0) => { const q = new T.Group(); q.position.set(x, 0, top + .004); q.rotation.z = rot; g.add(q); box(w, l, .009, chrome ? CHR() : BLK(), 0, 0, 0, q, .003); for (let i = 0; i < n; i++) { const m = mesh(new T.CircleGeometry(.0024, 12), NIK(), 0, (i - (n - 1) / 2) * (bass ? .0165 : .0098), .0048, q); m.castShadow = false; } };
  if (bass) { pu(-.02, .03, .09); pu(-.1, .026, .092); box(.052, .084, .004, CHR(), xb - .008, 0, top + .002, g, .002); }
  else if (P.single) {
    pu(.05, .037, .07, 1); pu(-.082, .037, .07, 1); box(.013, .084, .011, CHR(), xb - .002, 0, top + .005, g, .004); box(.014, .094, .012, CHR(), xb - .042, 0, top + .006, g, .006); for (const s of [-1, 1]) { cyl(.0065, .0065, .012, CHR(), xb - .042, s * .043, top + .006, g, 16).rotation.x = PI / 2; cyl(.004, .004, .012, CHR(), xb - .002, s * .038, top + .006, g, 12).rotation.x = PI / 2; }
    const cp = box(.115, .026, .003, CHR(), -.112, -.09, top + .0032, g, .0014); cp.rotation.z = .1;
  }
  else if (!ac) { pu(.045, .038, .07, 1); pu(-.095, P.hum ? .038 : .02, .072, P.hum, P.hum ? 0 : .2); box(.05, .076, .004, CHR(), xb - .008, 0, top + .002, g, .002); box(.034, .125, .003, CHR(), -.165, -.082, top + .0015, g, .001).rotation.z = 1.38; }
  if (!ac) {
  const knob = (x, y) => { cyl(.0085, .009, .013, CHR(), x, y, top + .009, g, 24).rotation.x = PI / 2; for (let i = 0; i < 14; i++) { const w = i / 14 * PI * 2; box(.0008, .0008, .011, NIK(), x + Math.cos(w) * .0088, y + Math.sin(w) * .0088, top + .009, g, 0).castShadow = false; } };
  if (P.single) { knob(-.15, -.094); knob(-.118, -.0905); rod(V(-.078, -.0865, top + .004), V(-.07, -.086, top + .018), .0016, CHR(), g); mesh(new T.SphereGeometry(.0042, 12, 10), BLK(), -.069, -.086, top + .02, g); knob(.085, .112); }
  else if (bass) { knob(-.045, -.108); knob(-.08, -.122); knob(-.115, -.13); } else { knob(-.2, -.088); knob(-.17, -.083); rod(V(-.125, -.075, top + .002), V(-.118, -.074, top + .016), .0016, CHR(), g); mesh(new T.SphereGeometry(.0042, 12, 10), BLK(), -.117, -.074, top + .018, g); }
  cyl(.0085, .0085, .004, CHR(), -.252, -.116, 0, g, 20).rotation.set(0, 0, -.9); for (const [x, y] of [[P.single ? -.309 : -.284, 0], [P.single ? .145 : .16, .128]]) cyl(.0045, .003, .012, CHR(), x, y, 0, g, 12).rotation.z = x < 0 ? PI / 2 : -.7;
  }
  g.userData = { x1, x0, top, zf, wd, bass, tail: ac ? -.355 : P.single ? -.309 : -.284, horn: ac ? [.1, .142] : [P.single ? .146 : .16, .128] }; return g;
}
/* what only an acoustic has: inside of the box, binding, rosette, pickguard, bridge with pins, heel, 3+3 headstock */
function acoustic(g, top, d, xb, x1) {
  const rose = mat('#2b1710', .5), cream = mat('#e6dcc0', .4), flat = (m) => { m.castShadow = false; return m; };
  mesh(new T.CircleGeometry(.056, 40), mat('#0d0705', .95), .008, 0, top - .012, g);
  for (const z of [d / 2 - .0012, -d / 2 - .003]) { const s = outline(DREAD); s.holes.push(new T.Path(outline(DREAD, .996).getPoints().reverse())); mesh(new T.ExtrudeGeometry(s, { depth: .0042, bevelSize: .0046, bevelThickness: .0006, bevelSegments: 1 }), cream, 0, 0, z, g); }
  { const s = outline(DREAD), b = mesh(uvPlanar(new T.ExtrudeGeometry(s, { depth: .0015, bevelEnabled: false }), .6, .36), finish('mahog'), 0, 0, -d / 2 - .0042, g); b.castShadow = false; } // the back is closed; only the top has a hole
  for (const [a, b, m] of [[.0505, .0525, mat('#120b07', .5)], [.056, .0575, mat('#120b07', .5)], [.0575, .0625, cream], [.0625, .064, mat('#120b07', .5)]]) flat(mesh(new T.RingGeometry(a, b, 64), m, .008, 0, top + .0006, g));
  { const s = new T.Shape(), c = new T.CatmullRomCurve3([[.048, -.052], [.01, -.068], [-.03, -.056], [-.048, -.05], [-.075, -.085], [-.085, -.115], [-.05, -.122], [.005, -.112], [.05, -.085]].map((p) => V(...p, 0)), true, 'centripetal'); c.getPoints(90).forEach((p, i) => s[i ? 'lineTo' : 'moveTo'](p.x, p.y)); flat(mesh(new T.ExtrudeGeometry(s, { depth: .001, bevelSize: .0005, bevelThickness: .0004, bevelSegments: 1 }), new T.MeshPhysicalMaterial({ color: '#1a0d08', roughness: .25, clearcoat: .7 }), 0, 0, top, g)); }
  box(.034, .155, .009, rose, xb - .01, 0, top + .0045, g, .004); box(.003, .074, .006, cream, xb, 0, top + .0105, g, .001);
  box(.03, .046, d * .8, finish('mahog'), .163, 0, -.004, g, .01); // heel
  const zf = top + .012, w = .0425, h = new T.Shape(); h.moveTo(x1, -w / 2); h.lineTo(x1 + .03, -.031); h.lineTo(x1 + .175, -.037); h.quadraticCurveTo(x1 + .182, 0, x1 + .175, .037); h.lineTo(x1 + .03, .031); h.lineTo(x1, w / 2); h.closePath();
  mesh(uvPlanar(new T.ExtrudeGeometry(h, { depth: .012, bevelSize: .002, bevelThickness: .002, bevelSegments: 3 }), .4, .12), finish('mahog'), 0, 0, zf - .02, g); const zh = zf - .005;
  for (let i = 0; i < 6; i++) {
    const up = i < 3 ? 1 : -1, k = i < 3 ? i : 5 - i, px = x1 + .05 + k * .043, py = up * .021, y = (2.5 - i) * .0104, yn = (2.5 - i) * .007, r = .00068 - i * .00008, st = i < 4 ? M('bronze', () => mat('#b98a4c', .35, 1)) : CHR(); // low strings on top (+y)
    cyl(.0034, .0034, .016, CHR(), px, py, zh + .006, g, 14).rotation.x = PI / 2; cyl(.0065, .0065, .003, CHR(), px, py, zh + .0005, g, 18).rotation.x = PI / 2; cyl(.0026, .0026, .024, CHR(), px, up * .044, zh - .014, g, 8); const key = mesh(new T.SphereGeometry(1, 14, 10), CHR(), px, up * .06, zh - .014, g); key.scale.set(.0085, .0065, .0038);
    for (const [a, b] of [[V(xb - .016, y, top + .009), V(xb, y, top + .0142)], [V(xb, y, top + .0142), V(x1, yn, zf + .0035)], [V(x1, yn, zf + .0035), V(px, py, zh + .008)]]) flat(rod(a, b, r, st, g));
    flat(mesh(new T.SphereGeometry(.0033, 12, 8), cream, xb - .016, y, top + .0098, g));
  }
}
/* woven strap lying over the shoulder; Vlad's has the lightning */
export function strap(root, g, bolt, body = []) {
  const loc = (x, y, z) => root.worldToLocal(g.localToWorld(V(x, y, z))); g.updateWorldMatrix(true, false); const u = g.userData, a = loc(...u.horn, -.004), z = loc(u.tail, 0, -.004);
  let c = new T.CatmullRomCurve3([a, V(a.x + .02, a.y + .1, .165), V(.135, 1.4, .135), V(.115, 1.525, .05), V(.07, 1.52, -.075), V(-.05, 1.36, -.165), V(-.17, 1.16, -.15), V(z.x - .015, z.y + .05, z.z - .13), z]), N = 70, W = .026, pos = [], uv = [], ix = [];
  if (body.length) { // lay it on the actual shirt: from outside towards the middle of the chest, stop at the cloth
    const n = 36, ray = new T.Raycaster(), P = c.getPoints(n), q = root.getWorldQuaternion(new T.Quaternion()), out = P.map((p) => V(p.x - .02, Math.max(0, p.y - 1.33) * 1.2, p.z).normalize());
    const S = P.map((p, i) => { if (i < 3 || i > n - 2) return p; const C = V(.02, Math.min(p.y, 1.33), 0); ray.set(root.localToWorld(C.clone().addScaledVector(out[i], .5)), out[i].clone().negate().applyQuaternion(q)); const h = ray.intersectObjects(body, false)[0]; return h ? root.worldToLocal(h.point.clone()).addScaledVector(out[i], .015) : p; });
    for (let k = 0; k < 3; k++) for (let i = 2; i < n - 1; i++) { const m = S[i - 1].clone().add(S[i + 1]).multiplyScalar(.5), d = m.sub(S[i]); S[i] = S[i].clone().addScaledVector(d, d.dot(out[i]) > 0 ? .7 : .3); } // straight over hollows, never through the chest
    c = new T.CatmullRomCurve3(S);
  }
  for (let i = 0; i <= N; i++) { const p = c.getPoint(i / N), t = c.getTangent(i / N), o = V(p.x * .55, (p.y - 1.25) * .8, p.z).normalize(), s = V().crossVectors(t, o).normalize(); for (const e of [-1, 1]) { const q = p.clone().addScaledVector(s, e * W); pos.push(q.x, q.y, q.z); uv.push((e + 1) / 2, i / N * 12); } if (i < N) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); G.setIndex(ix); G.computeVertexNormals();
  const t = draw(128, 256, (k) => { k.fillStyle = bolt ? '#0d0d10' : '#2a1c12'; k.fillRect(0, 0, 128, 256); k.globalAlpha = .18; for (let y = 0; y < 256; y += 4) { k.fillStyle = y % 8 ? '#000' : '#fff'; k.fillRect(0, y, 128, 1.5); } k.globalAlpha = 1; if (bolt) { k.fillStyle = '#efe9dc'; k.beginPath(); [[78, 18], [38, 138], [64, 132], [44, 240], [94, 108], [66, 114], [88, 18]].forEach(([x, y], i) => k[i ? 'lineTo' : 'moveTo'](x, y)); k.fill(); } else { k.fillStyle = '#4a3320'; k.fillRect(6, 0, 4, 256); k.fillRect(118, 0, 4, 256); } }); t.wrapS = t.wrapT = T.RepeatWrapping; if (bolt) t.repeat.set(1, .75);
  mesh(G, new T.MeshStandardMaterial({ map: t, side: T.DoubleSide, roughness: .85, envMapIntensity: .4 }), 0, 0, 0, root);
}
/* ---- drums: natural maple shells, brass cymbals ---- */
export function drums(scene, x, z, ry) {
  const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
  const wood = new T.MeshPhysicalMaterial({ map: grain('#a8672c', '#4a2208', 1024, 256, 21, 420, .32), roughness: .36, clearcoat: .7, clearcoatRoughness: .18, envMapIntensity: .8 });
  const head = new T.MeshStandardMaterial({ roughness: .62, envMapIntensity: .5, map: draw(512, 512, (k) => { const r = rnd(3); k.fillStyle = '#e4dfd2'; k.fillRect(0, 0, 512, 512); for (let i = 0; i < 900; i++) { const a = r() * 7, q = r() * r() * 130; k.fillStyle = `rgba(70,62,52,${r() * .06})`; k.beginPath(); k.ellipse(256 + Math.cos(a) * q, 256 + Math.sin(a) * q, 2 + r() * 13, 2 + r() * 5, a, 0, 7); k.fill(); } }) });
  const drum = (r, h, px, py, pz, rx = 0, rz = 0, lugs = 8, wh = 0) => {
    const a = new T.Group(); a.position.set(px, py, pz); a.rotation.set(rx, 0, rz); g.add(a); mesh(new T.CylinderGeometry(r, r, h, 64, 1, true), wood, 0, 0, 0, a);
    for (const s of [-1, 1]) {
      const c = mesh(new T.CircleGeometry(r * .99, 56), head, 0, s * (h / 2 + .002), 0, a); c.rotation.x = -s * PI / 2; c.castShadow = false;
      const w = wh ? .014 : .006, hp = mesh(new T.LatheGeometry([[r + .002, -.018], [r + w, -.018], [r + w, .008], [r + w - .003, .011], [r - .001, .011], [r - .001, -.0]].map((p) => new T.Vector2(...p)), 64), wh ? wood : CHR(), 0, s * h / 2, 0, a); if (s < 0) hp.rotation.x = PI;
    }
    for (let i = 0; i < lugs; i++) { const w = (i + .5) / lugs * PI * 2, q = new T.Group(); q.rotation.y = -w; a.add(q); const R = r + (wh ? .02 : .012); cyl(.0028, .0028, h + .03, CHR(), R, 0, 0, q, 6); for (const s of h > .2 ? [-1, 1] : [0]) { const l = mesh(new T.CapsuleGeometry(.0085, .03, 4, 10), CHR(), r + .009, s * h * .26, 0, q); l.scale.z = .9; } for (const s of [-1, 1]) cyl(.0045, .0045, .012, CHR(), R, s * (h / 2 + .012), 0, q, 6); }
    return a;
  };
  drum(.27, .42, 0, .285, .82, PI / 2, 0, 10, 1);
  mesh(new T.CircleGeometry(.262, 64), new T.MeshStandardMaterial({ roughness: .55, envMapIntensity: .5, map: draw(768, 768, (k) => { k.fillStyle = '#e9e4d6'; k.fillRect(0, 0, 768, 768); const a = k.createRadialGradient(384, 384, 200, 384, 384, 384); a.addColorStop(0, 'rgba(0,0,0,0)'); a.addColorStop(1, 'rgba(60,45,25,.28)'); k.fillStyle = a; k.fillRect(0, 0, 768, 768); k.fillStyle = '#141414'; k.textAlign = 'center'; k.font = 'italic 138px "Instrument Serif"'; k.fillText("Adam's", 384, 350); k.fillText('Nest', 384, 470); k.fillStyle = '#0a0908'; k.beginPath(); k.arc(560, 560, 74, 0, 7); k.fill(); k.strokeStyle = '#1a1a1c'; k.lineWidth = 12; k.stroke(); }) }), 0, .285, 1.034, g);
  for (const s of [-1, 1]) rod(V(s * .27, .3, .92), V(s * .4, .012, 1.05), .007, CHR(), g);
  drum(.178, .14, .1, .62, .42, -.07, 0, 10); drum(.152, .2, -.05, .8, .74, -.35, 0, 6); drum(.2, .36, -.48, .48, .42, 0, 0, 8);
  for (let i = 0; i < 3; i++) { const w = i * 2.09 + .5; rod(V(-.48 + Math.cos(w) * .216, .55, .42 + Math.sin(w) * .216), V(-.48 + Math.cos(w) * .225, .01, .42 + Math.sin(w) * .225), .006, CHR(), g); cyl(.012, .013, .02, BLK(), -.48 + Math.cos(w) * .225, .012, .42 + Math.sin(w) * .225, g, 12); }
  rod(V(-.05, .56, .8), V(-.05, .74, .74), .009, CHR(), g);
  // double-braced stands
  const st = (px, pz, h, base = .3) => { cyl(.0125, .0125, h * .55, CHR(), px, h * .275 + .06, pz, g, 14); cyl(.0085, .0085, h * .5, CHR(), px, h * .75, pz, g, 12); cyl(.017, .017, .035, NIK(), px, h * .58, pz, g, 14); for (let i = 0; i < 3; i++) { const w = i * 2.09 + px * 9, cx = Math.cos(w), cz = Math.sin(w); for (const o of [-.008, .008]) { rod(V(px - cz * o, .34, pz + cx * o), V(px + cx * base - cz * o, .02, pz + cz * base + cx * o), .0042, CHR(), g); rod(V(px - cz * o, .12, pz + cx * o), V(px + cx * base * .62 - cz * o, .142, pz + cz * base * .62 + cx * o), .003, CHR(), g); } const f = cyl(.012, .012, .03, BLK(), px + cx * base, .013, pz + cz * base, g, 10); f.rotation.set(0, -w, PI / 2); } };
  const cy = M('cym', () => { const f = (big) => draw(1024, 1024, (k) => { const r = rnd(big ? 4 : 9), C = 512; k.fillStyle = big ? '#808080' : '#cfa95c'; k.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 420; i++) { const q = 20 + r() * 490; k.strokeStyle = big ? `rgba(${r() < .5 ? '0,0,0' : '255,255,255'},${r() * .3})` : `rgba(${r() < .5 ? '70,40,8' : '255,226,150'},${r() * .16})`; k.lineWidth = .5 + r() * 2; k.beginPath(); k.arc(C, C, q, 0, 7); k.stroke(); } if (!big) { for (let i = 0; i < 260; i++) { const a = r() * 7, q = 120 + r() * 380; k.fillStyle = `rgba(70,46,14,${r() * .13})`; k.beginPath(); k.ellipse(C + Math.cos(a) * q, C + Math.sin(a) * q, 6 + r() * 22, 4 + r() * 12, a, 0, 7); k.fill(); } } }); const n = f(1); n.colorSpace = T.NoColorSpace; return new T.MeshStandardMaterial({ map: f(0), roughnessMap: n, roughness: .62, metalness: 1, bumpMap: n, bumpScale: .5, envMapIntensity: 1.25, side: T.DoubleSide }); });
  const cym = (r, px, py, pz, rx, rz) => { const pts = [[.004, .024], [.02, .0225], [.034, .015], [.043, .006], [r * .55, .001], [r * .85, -.006], [r, -.012]].map((a) => new T.Vector2(...a)), G = new T.LatheGeometry(pts, 72), p = G.attributes.position, u = G.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / r / 2 + .5, p.getZ(i) / r / 2 + .5); const c = mesh(G, cy, px, py, pz, g); c.rotation.set(rx, 0, rz); cyl(.016, .016, .008, mat('#1c1a18', .95), 0, .028, 0, c, 16); cyl(.004, .004, .05, CHR(), 0, .035, 0, c, 8); mesh(new T.CapsuleGeometry(.007, .008, 4, 8), CHR(), 0, .052, 0, c).rotation.z = PI / 2; return c; };
  st(.5, .5, .87, .26); const hh = cym(.18, .5, .9, .5, 0, 0); cym(.18, .5, .885, .5, PI, 0); box(.085, .012, .26, NIK(), .5, .05, .36, g, .004).rotation.x = .22; st(.62, .95, 1.2); const cr = cym(.215, .62, 1.22, .95, -.3, .12); st(-.62, .85, 1.06); const rd = cym(.26, -.62, 1.08, .85, -.3, -.18); st(.1, .42, .5, .24);
  for (let i = 0; i < 3; i++) { const w = i * 2.09; rod(V(.1, .46, .42), V(.1 + Math.cos(w) * .165, .54, .42 + Math.sin(w) * .165), .005, CHR(), g); }
  // kick pedal, throne
  box(.09, .012, .3, NIK(), -.02, .06, .42, g, .004).rotation.x = .25; box(.12, .01, .34, BLK(), -.02, .012, .42, g, .003); rod(V(-.02, .1, .56), V(-.02, .27, .6), .004, CHR(), g); mesh(new T.CapsuleGeometry(.024, .03, 6, 14), mat('#d8d0bf', .95), -.02, .28, .6, g).rotation.x = PI / 2;
  mesh(new T.LatheGeometry([[0, .05], [.13, .052], [.165, .04], [.172, .012], [.165, -.03], [0, -.032]].map((a) => new T.Vector2(...a)), 40), mat('#15120f', .55), 0, .5, 0, g); cyl(.018, .018, .42, CHR(), 0, .26, 0, g, 14); for (let i = 0; i < 3; i++) { const w = i * 2.09 + 1.6; rod(V(0, .24, 0), V(Math.cos(w) * .24, .012, Math.sin(w) * .24), .008, CHR(), g); }
  return { g, hh, cr, rd, at: (v) => g.localToWorld(v.clone()) };
}
/* ---- trumpet, lying along +x: bell at +x; stands on a small tripod ---- */
export function trumpet(scene, x, y, z, ry = .5) {
  const g = new T.Group(), b = new T.MeshPhysicalMaterial({ color: '#c8923a', metalness: 1, roughness: .17, clearcoat: .6, envMapIntensity: 1.5, side: T.DoubleSide }), s = CHR(); g.position.set(x, y, z); g.rotation.y = ry; scene.add(g);
  const k = new T.Group(); g.add(k); k.position.y = .16; k.rotation.z = .16; const R = .0058, tube = (p, r = R, c = false) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(p.map((a) => V(...a)), c, 'catmullrom', .35), 60, r, 12), b, 0, 0, 0, k);
  const bell = mesh(new T.LatheGeometry([[.0062, 0], [.0075, .08], [.0105, .14], [.017, .185], [.029, .213], [.045, .23], [.0605, .238], [.0615, .2385], [.0605, .2395]].map((a) => new T.Vector2(...a)), 48), b, .02, .034, 0, k); bell.rotation.z = -PI / 2; bell.scale.y = 1.05;
  tube([[.03, .034, 0], [-.09, .034, 0], [-.15, .034, 0], [-.178, .02, 0], [-.178, -.012, 0], [-.15, -.026, 0], [-.05, -.026, 0]]); // bell bow
  tube([[-.24, .034, .022], [0, .034, .022], [.14, .034, .022], [.168, .022, .022], [.17, .004, .022], [.168, -.014, .022], [.14, -.026, .022], [.05, -.026, .012]]); // leadpipe + tuning slide
  for (const px of [.045, .1]) { cyl(R * 1.28, R * 1.28, .03, s, px, .034, .022, k, 16).rotation.z = PI / 2; cyl(R * 1.28, R * 1.28, .03, s, px, -.026, .022, k, 16).rotation.z = PI / 2; }
  const mp = mesh(new T.LatheGeometry([[.0045, 0], [.0055, .03], [.007, .045], [.0125, .06], [.0135, .068], [.011, .07], [.004, .06]].map((a) => new T.Vector2(...a)), 28), s, -.235, .034, .022, k); mp.rotation.z = PI / 2;
  for (let i = 0; i < 3; i++) { const px = -.045 + i * .0265; cyl(.0112, .0112, .118, b, px, .004, .008, k, 28); for (const e of [-1, 1]) cyl(.0122, .0122, .012, s, px, .004 + e * .06, .008, k, 28); cyl(.0024, .0024, .03, s, px, .083, .008, k, 8); cyl(.0085, .0085, .004, mat('#efe9dc', .25), px, .099, .008, k, 20); tube([[px, -.02, .016], [px, -.02, .045], [px, 0, .052], [px, .015, .045], [px, .015, .016]], .0045); }
  tube([[-.02, .044, 0], [-.012, .058, 0], [.004, .058, 0], [.01, .044, 0]], .0022); rod(V(.03, .034, 0), V(.03, -.026, .014), .0022, s, k); rod(V(-.1, .034, 0), V(-.1, -.026, 0), .0022, s, k);
  cyl(.0045, .006, .16, BLK(), .06, .075, 0, g, 10); for (let i = 0; i < 3; i++) { const w = i * 2.09; rod(V(.06, .03, 0), V(.06 + Math.cos(w) * .09, .004, Math.sin(w) * .09), .004, BLK(), g); }
  return g;
}
/* ---- amps: tolex, piping, woven grille, corners, handle, knobs ---- */
const weave = (a, b, c) => { const t = draw(128, 128, (k) => { k.fillStyle = a; k.fillRect(0, 0, 128, 128); for (let y = 0; y < 128; y += 4) for (let x = 0; x < 128; x += 4) { k.fillStyle = (x / 4 + y / 4) % 2 ? b : (y % 32 ? a : c); k.fillRect(x, y, 3, 3); } }); t.wrapS = t.wrapT = T.RepeatWrapping; return t; };
export function amp(scene, x, z, r, w, h, name, col = '#17171a', y0 = 0, face = '#c9b88c', cl = 0) {
  const a = new T.Group(), D = .28; a.position.set(x, y0, z); a.rotation.y = r; scene.add(a); const tol = new T.MeshStandardMaterial({ color: col, roughness: .72, envMapIntensity: .5, bumpScale: .6, bumpMap: M('tolex', () => { const t = draw(256, 256, (k) => { const q = rnd(17); k.fillStyle = '#888'; k.fillRect(0, 0, 256, 256); for (let i = 0; i < 3000; i++) { k.fillStyle = q() < .5 ? '#555' : '#bbb'; k.fillRect(q() * 256, q() * 256, 2 + q() * 4, 1 + q() * 2); } }); t.colorSpace = T.NoColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(5, 5); return t; }) });
  box(w, h, D, tol, 0, h / 2 + .03, 0, a, .018); const cp = h * .17, gh = h - cp - .06, gy = .03 + .025 + gh / 2;
  const gt = weave(...[['#8d8371', '#5e5646', '#a1967f'], ['#1b1b1d', '#2c2c30', '#3a3a3f'], ['#6d4a28', '#3f2a16', '#a37a42']][cl]); gt.repeat.set(w * 12, gh * 12); box(w - .05, gh, .014, new T.MeshStandardMaterial({ map: gt, roughness: .95, envMapIntensity: .3 }), 0, gy, D / 2 - .002, a, .003);
  for (const [px, py, ww, hh] of [[0, gy + gh / 2, w - .044, .006], [0, gy - gh / 2, w - .044, .006], [-w / 2 + .024, gy, .006, gh], [w / 2 - .024, gy, .006, gh]]) box(ww, hh, .009, mat('#d8cdb4', .5), px, py, D / 2 + .004, a, .002);
  const fy = .03 + h - cp / 2 - .012; box(w - .05, cp - .012, .008, new T.MeshStandardMaterial({ color: face, roughness: .35, metalness: .35, envMapIntensity: .7 }), 0, fy, D / 2 + .001, a, .002);
  const lb = mesh(new T.PlaneGeometry(.13, cp * .62), new T.MeshStandardMaterial({ transparent: true, roughness: .5, map: draw(256, 96, (k) => { k.fillStyle = '#19150f'; k.font = 'italic 74px "Instrument Serif"'; k.fillText(name, 8, 70); }) }), -w / 2 + .1, fy, D / 2 + .0062, a); lb.castShadow = false;
  const kn = 7; for (let i = 0; i < kn; i++) { const px = -w * .12 + i * (w * .5 / kn); const q = cyl(.0095, .0115, .016, BLK(), px, fy, D / 2 + .013, a, 20); q.rotation.x = PI / 2; box(.0014, .008, .001, mat('#efe9dc', .5), px, fy + .004, D / 2 + .0215, a, 0).castShadow = false; }
  const led = mesh(new T.SphereGeometry(.006, 12, 10), new T.MeshBasicMaterial({ color: '#ff3a24' }), w / 2 - .05, fy, D / 2 + .008, a); led.castShadow = false;
  for (const sx of [-1, 1]) for (const sy of [0, 1]) for (const sz of [-1, 1]) box(.032, .032, .032, mat('#1c1c1f', .35, .6), sx * (w / 2 - .0135), .03 + (sy ? h - .0135 : .0135), sz * (D / 2 - .0135), a, .012);
  const hd = mesh(new T.TubeGeometry(new T.CatmullRomCurve3([V(-.1, h + .032, 0), V(-.07, h + .058, 0), V(.07, h + .058, 0), V(.1, h + .032, 0)]), 20, .008, 8), mat('#141210', .6), 0, 0, 0, a); hd.scale.z = 1.6; for (const s of [-1, 1]) { box(.03, .012, .03, CHR(), s * .1, h + .034, 0, a, .003); for (const q of [-1, 1]) cyl(.014, .012, .032, BLK(), s * (w / 2 - .06), .016, q * .09, a, 12); }
  a.userData.led = led; return a;
}
