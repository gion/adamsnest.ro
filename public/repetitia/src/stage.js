// Renderer, two looks, band posing and camera.
import * as T from 'three';
import { loadBodies, Person, V } from './people.js';
import * as life from './life.js';
import { guitar, drums, trumpet, strap } from './instruments.js';
import { buildRoom, mic, nord, texturesReady, draw, mesh, rod, mat, box } from './room.js';
import { bake } from './bake.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t;
const dn0 = (b) => Math.max(0, 1 - (((b % 2) + 2) % 2) * 5);
const DRUM = { kick: V(0, .3, .9), snare: V(.1, .71, .44), hat: V(.42, .92, .46), tom: V(-.05, .92, .69), floor: V(-.46, .67, .42), crash: V(.52, 1.2, .82) }; // in the kit's own frame
export const HORN = [1.0, .47, -2.45];
// whoever plays standing up: where, facing where, with what, how the instrument sits in first person, and where it waits until picked up
const SEATS = {
  vlad: { at: [2.1, 1.2, -2.25], kind: 'el', g: [.02, 1.13, .25], r: [-.38, -.12, .3], lean: [1.44, 1.8, -2.62] },
  'razvan-r': { at: [1.75, -1.45, -.95], kind: 'ac', g: [.02, 1.05, .27], r: [-.38, -.12, .28], lean: [2.72, -1.82, -Math.PI / 2] },
  'razvan-m': { at: [-2.0, -.7, 1.15], kind: 'bass', g: [-.02, 1.1, .26], r: [-.38, -.12, .3], lean: [-2.72, -.66, Math.PI / 2] },
};
export class Stage {
  constructor(cv) {
    const R = this.R = new T.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' }); this.phone = matchMedia('(pointer:coarse)').matches; this.pr = Math.min(devicePixelRatio || 1, this.phone ? 2 : 1.75);
    R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.toneMapping = T.NoToneMapping; this.scene = new T.Scene(); this.scene.background = new T.Color('#050506'); this.cam = new T.PerspectiveCamera(66, 1, .04, 30); this.cam.rotation.order = 'YXZ';
    this.t = 0; this.yaw = 0; this.pitch = -.2; this.ty = 0; this.tp = -.27; this.beat = null; this.style = 1; this.genre = null; this.pulse = 0; this.eye = V(0, 1.66, 1.86); this.walk = 1; this.free = null; this.from = { x: 2.85, z: -.45, a: 1.4 }; this.talk = {}; this.stare = 0; this.freeze = 0; this.post();
  }
  async load() {
    await Promise.all([loadBodies(), document.fonts.load('italic 40px "Instrument Serif"', 'aăț'), document.fonts.load('700 40px "JetBrains Mono"')]); const S = this.scene; this.L = buildRoom(this.R, S);
    const P = this.P = {}; const put = (id, x, z, ry) => { const p = P[id] = new Person(id); p.root.position.set(x, 0, z); p.root.rotation.y = ry; S.add(p.root); p.root.updateMatrixWorld(true); p.home = ry; p.ph = Math.random() * 6; return p; };
    this.kit = drums(S, -.95, -2.6, .22); put('vlad', 2.1, 1.2, -2.25); put('razvan-r', 1.75, -1.45, -.95); put('razvan-m', -2.0, -.7, 1.15); /* roughly a circle, as at their rehearsals; Vlad has the corner between the doors and the keys */ put('andrei', -.95, -2.6, .22);
    const give = (p, kind, x, y, z, rz) => { const g = guitar(kind); g.position.set(x, y, z); g.rotation.set(-.06, -.12, rz); const r = (p.rig = new T.Group()); r.matrixAutoUpdate = false; p.root.add(r); r.add(g); p.g = g; strap(r, g, p.id == 'vlad', [p.meshes[0]]); bake(g); };
    give(P.vlad, 'el', .02, 1.07, .185, .44); give(P['razvan-r'], 'ac', .02, 1.06, .215, .42); give(P['razvan-m'], 'bass', -.02, 1.02, .185, .48);
    const m = (id) => { const p = P[id], f = p.root.localToWorld(V(.02, 0, .42)); p.kin = [mic(S, f.x, f.z, id == 'vlad' ? 1.56 : 1.52, p.root.position), this.L.pb[id]]; }; m('vlad'); m('razvan-r');
    this.trp = trumpet(S, ...HORN); box(.3, .46, .3, mat('#2a1d14', .7), HORN[0], .24, HORN[2], S);
    const N = nord(S, .94); this.nord = N; this.me = new Person('gion', { firstPerson: true }); this.me.root.rotation.y = Math.PI; this.me.root.position.set(0, -.1, 1.64); S.add(this.me.root); this.me.root.updateMatrixWorld(true); const GN = this.npcGion = new Person('gion'); GN.root.rotation.y = GN.home = Math.PI; GN.root.position.set(0, 0, 1.39); GN.ph = 2; S.add(GN.root); GN.root.updateMatrixWorld(true); const MA = this.meA = new Person('andrei', { firstPerson: 'legs' }); MA.root.position.set(-.95, -.4, -2.6); MA.root.rotation.y = .22; S.add(MA.root); MA.root.updateMatrixWorld(true); this.hx = { L: -.2, R: .12 }; this.htx = { L: -.2, R: .12 }; this.press = 0;
    // sticks, phone, notebook
    const st = mat('#d8b27a', .5); this.sticks = [0, 1].map(() => { const g = new T.Group(); rod(V(0, 0, -.1), V(0, 0, .22), .0072, st, g); mesh(new T.CylinderGeometry(.0035, .0072, .075, 14), st, 0, 0, .2575, g).rotation.x = Math.PI / 2; const tp = mesh(new T.SphereGeometry(.0055, 12, 10), st, 0, 0, .299, g); tp.scale.z = 1.5; mesh(new T.SphereGeometry(.0072, 12, 8), st, 0, 0, -.1, g); S.add(g); return g; });
    const ph = this.phoneM = new T.Group(); box(.076, .155, .009, mat('#0b0b0c', .25), 0, 0, 0, ph, .004); const sc = mesh(new T.PlaneGeometry(.068, .145), new T.MeshBasicMaterial({ color: '#dfe6ff' }), 0, 0, -.0055, ph); sc.rotation.y = Math.PI; mesh(new T.CylinderGeometry(.008, .008, .004, 14), mat('#223', .1), .02, .055, .006, ph).rotation.x = Math.PI / 2; mesh(new T.SphereGeometry(.004, 8, 8), new T.MeshBasicMaterial({ color: '#ff2a1c' }), -.012, .055, .006, ph); ph.visible = false; S.add(ph);
    this.book = new T.Group(); this.book.position.set(-.37, 1.02, .74); this.book.rotation.set(.38, .16, 0, 'YXZ'); S.add(this.book); box(.36, .012, .24, mat('#26150f', .7), 0, 0, 0, this.book, .004); this.page = mesh(new T.PlaneGeometry(.34, .225), new T.MeshStandardMaterial({ color: '#fff', roughness: .9 }), 0, .008, 0, this.book); this.page.rotation.x = -Math.PI / 2;
    S.updateMatrixWorld(true); const kt = this.kit; bake(kt.g, [kt.hh, kt.cr, kt.rd]); for (const c of [kt.hh, kt.cr, kt.rd]) bake(c); bake(this.trp); bake(N.g, Object.values(N.keys).map((k) => k.k)); if (this.L.room) bake(this.L.room, Object.values(this.L.pb)); for (const k in this.L.pb) bake(this.L.pb[k]); await texturesReady; this.ground(); this.capture(); this.cast = { ...this.P, gion: this.npcGion }; for (const k in this.cast) life.settle(this.cast[k]); this.setWho('gion'); this.setStyle(1); this.resize(); return this;
  }
  /* soft contact shadows, so nothing floats */
  ground() {
    const t = draw(128, 128, (k) => { const a = k.createRadialGradient(64, 64, 4, 64, 64, 63); a.addColorStop(0, 'rgba(0,0,0,.8)'); a.addColorStop(.45, 'rgba(0,0,0,.42)'); a.addColorStop(1, 'rgba(0,0,0,0)'); k.fillStyle = a; k.fillRect(0, 0, 128, 128); }), e = draw(8, 128, (k) => { const a = k.createLinearGradient(0, 0, 0, 128); a.addColorStop(0, 'rgba(0,0,0,.62)'); a.addColorStop(.35, 'rgba(0,0,0,.2)'); a.addColorStop(1, 'rgba(0,0,0,0)'); k.fillStyle = a; k.fillRect(0, 0, 8, 128); });
    const mt = (m, o) => new T.MeshBasicMaterial({ map: m, transparent: true, depthWrite: false, opacity: o, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), A = mt(t, .9), E = mt(e, .8), pl = (m, w, h, x, y, z, rx, ry, rz = 0) => { const a = new T.Mesh(new T.PlaneGeometry(w, h), m); a.position.set(x, y, z); a.rotation.set(rx, ry, rz, 'YXZ'); a.renderOrder = 1; this.scene.add(a); return a; }, f = (x, z, w, d = w, r = 0) => pl(A, w, d, x, .018, z, -Math.PI / 2, r);
    for (const id of ['vlad', 'razvan-r', 'razvan-m']) { const p = this.P[id].root.position; f(p.x, p.z, .85, .65); } f(-.95, -2.6, 1.7, 1.5); f(-.78, -1.85, .75); f(-1.35, -2.1, .6); f(HORN[0], HORN[2], .7); f(0, .95, 1.5, .7); f(-.3, 2.5, 2.6, 1.3); f(1.35, -3.35, 2, .8); f(-3.1, -.75, .75, 1); f(1.62, 2.12, .85); f(3.1, .35, .75, .85); f(3.25, -2.35, .9, 2.2); f(-3.25, -3.35, .55); f(3.2, -3.4, .55); f(2.62, -3.2, .5); this.P['razvan-r'].kin.push(f(1.16, -1.03, .85, .5, -.95)); this.P.vlad.kin.push(f(1.52, .73, .95, .5, -2.25)); f(-.1, -3.46, .9, .6);
    const W = 3.6, F = 2.9, B = -3.7, y = .012, P = Math.PI; pl(E, 7.2, .7, 0, y, B + .35, -P / 2, 0); pl(E, 7.2, .7, 0, y, F - .35, -P / 2, P); pl(E, 6.6, .7, -W + .35, y, -.4, -P / 2, P / 2); pl(E, 6.6, .7, W - .35, y, -.4, -P / 2, -P / 2);
    pl(E, 7.2, .9, 0, 3.05, B + .012, 0, 0); pl(E, 7.2, .5, 0, .25, B + .012, 0, 0, P); for (const s of [-1, 1]) pl(E, 6.6, .9, s * (W - .012), 3.05, -.4, 0, -s * P / 2); for (const [x, z] of [[-W, B], [W, B]]) { pl(E, 3.5, .6, x - Math.sign(x) * .3, 1.75, B + .014, 0, 0, x < 0 ? P / 2 : -P / 2); pl(E, 3.5, .6, x - Math.sign(x) * .014, 1.75, B + .3, 0, -Math.sign(x) * P / 2, x < 0 ? -P / 2 : P / 2); }
  }
  /* the room lights itself: reflections and ambient come from a render of this very room */
  capture() {
    const S = this.scene, hide = [...Object.values(this.P).map((p) => p.root), this.me.root, this.npcGion.root, this.meA.root], L = this.L, I = { key: 45, back: 22, warm: 8, red: 2.5, me: 5, hemi: .9 }; for (const k in I) L[k].intensity = I[k]; hide.forEach((h) => (h.visible = false)); const rt = new T.WebGLCubeRenderTarget(512, { type: T.HalfFloatType }), c = new T.CubeCamera(.1, 20, rt); c.position.set(.2, 1.55, -.2); S.add(c); S.environmentIntensity = .6; c.update(this.R, S); S.remove(c); hide.forEach((h) => (h.visible = true));
    const g = new T.PMREMGenerator(this.R); S.environment = g.fromCubemap(rt.texture).texture; rt.dispose(); g.dispose();
  }
  /* who is playing: 'gion', 'andrei' or 'all' (just walking among them). The player's own body leaves the band, */
  setWho(w) {
    this.cast.andrei.life.flexIn = 12;
    this.who = w; const C = this.cast, P = (this.P = {}); for (const id of ['vlad', 'razvan-r', 'razvan-m', 'andrei', 'gion']) { const on = id != w; C[id].root.visible = on; if (on) P[id] = C[id]; }
    const A = w == 'andrei', Q = SEATS[w], up = V(0, 1, 0); this.base = A ? Math.PI + .22 : Q ? Math.PI + Q.at[2] : 0; this.eye = A ? V(0, 1.64, .05).applyAxisAngle(up, .22).add(V(-.95, -.4, -2.6)) : Q ? V(Q.at[0], 1.66, Q.at[1]) : V(0, 1.66, 1.86); this.film = false; for (const id of ['vlad', 'razvan-r']) { const m = C[id].kin[0], a = SEATS[id].at[2]; m.userData.x ??= m.position.clone(); m.position.copy(m.userData.x); if (id == w) m.position.add(V(-Math.cos(a) * .54, 0, Math.sin(a) * .54)); } /* the player's own microphone stands a step aside, not in front of the eyes */ if (this.meS) this.meS.root.visible = this.leanO.visible = false; this.meS = this.leanO = null; if (Q) this.mine(w); this.me.root.visible = this.meA.root.visible = false; this.hands = { L: { h: -9 }, R: { h: -9 } }; this.foot = this.air = -9; this.sticks.forEach((s) => (s.visible = w != 'andrei'));
  }
  /* the player's own arms and instrument, made the first time that seat is taken */
  mine(id) {
    const Q = SEATS[id], S = this.scene, all = (this.own ??= {}); if (!all[id]) {
      const [x, z, ry] = Q.at, p = new Person(id, { firstPerson: true }); p.root.position.set(x + Math.sin(ry) * .1, .13, z + Math.cos(ry) * .1); p.root.rotation.y = ry; S.add(p.root); p.root.updateMatrixWorld(true); const g = guitar(Q.kind), r = (p.rig = new T.Group()); g.position.set(...Q.g); g.rotation.set(...Q.r); p.root.add(r); r.add(g); p.g = g; bake(g); life.settle(p); p.setStyle(this.style);
      const l = guitar(Q.kind), o = new T.Group(); bake(l); o.position.set(Q.lean[0], .035 - l.userData.tail, Q.lean[1]); o.rotation.set(-.2, Q.lean[2], 0, 'YXZ'); l.rotation.z = Math.PI / 2; o.add(l); S.add(o); all[id] = { p, o }; p.root.visible = o.visible = false;
    } this.meS = all[id].p; this.leanO = all[id].o;
  }
  /* whoever stands in the way of someone walking */
  standing() { return Object.values(this.P).filter((p) => p.id != 'andrei').map((p) => [p.root.position.x, p.root.position.z, p.id == 'gion' ? .3 : .36]); }
  /* the player's sticks: which drum, seen from where */
  strike(n) { const t = this.t, H = this.hands; if (n == 'kick') { this.foot = t; return; } const s = n == 'snare' || n == 'crash' ? 'L' : n == 'hat' || (n == 'floor' && t - H.R.h > .12) ? 'R' : H.L.h > H.R.h ? 'R' : 'L'; H[s] = { h: t, v: DRUM[n] }; if (n == 'crash') this.crash = t; }
  drumAt(x, y) { let b = null, bd = innerWidth < 700 ? 58 : 80; for (const n in DRUM) { const p = this.kit.at(n == 'kick' ? V(0, .5, .8) : DRUM[n]).project(this.cam), d = Math.hypot((p.x * .5 + .5) * innerWidth - x, (-p.y * .5 + .5) * innerHeight - y); if (p.z < 1 && d < bd) { bd = d; b = n; } } return b; }
  /* from wherever the player stands, step behind the keys */
  sit() { const f = this.free; if (!f) return; let a = (this.yaw - this.base) % (Math.PI * 2); if (a > Math.PI) a -= Math.PI * 2; if (a < -Math.PI) a += Math.PI * 2; this.from = { x: f.x, z: f.z, a }; this.free = null; this.ty = this.yaw = 0; this.walk = 0; this.walkT = 1.1; }
  inFrame(m = .86) { let n = 0; for (const id in this.P) { const p = this.P[id].wp('Head').add(V(0, .1, 0)).project(this.cam); if (p.z < 1 && Math.abs(p.x) < m && Math.abs(p.y) < m) n++; } return n; }
  setPage(cv) { const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; this.page.material.map?.dispose(); this.page.material.map = t; this.page.material.needsUpdate = true; }
  setStyle(s) { this.style = s; for (const p of [...Object.values(this.cast), this.me, this.meA, ...Object.values(this.own || {}).map((o) => o.p)]) p.setStyle(s); this.cu.st.value = s == 0 ? 1 : 0; this.scene.environmentIntensity = s ? 1.25 : .8; this.lights(true); }
  lights() {
    const L = this.L, a = this.style == 0, g = this.genre, S = (l, c, i) => { l.color.set(c); l.userData.t = i; };
    S(L.key, a ? '#fff' : '#ffdfba', a ? 34 : 25); S(L.back, a ? '#fff' : '#9fb8ff', a ? 34 : 13); S(L.warm, '#fff', a ? 2.5 : 4); S(L.red, '#ff3a26', a ? .8 : 1); S(L.me, '#ffe2bf', a ? 2 : 3); L.hemi.userData.t = a ? .35 : .4;
    if (g == 'reggae') { S(L.key, a ? '#fff' : '#ffc861', 26); S(L.back, a ? '#fff' : '#3fd06a', 40); S(L.warm, a ? '#fff' : '#ffb52e', 7); S(L.red, '#ff2a14', 5); }
    if (g == 'ska') { S(L.key, '#fff6e6', 38); S(L.back, a ? '#fff' : '#cfe0ff', 48); S(L.warm, '#fff', 4); S(L.red, '#ff2a14', 5); }
  }
  resize() { const w = innerWidth, h = innerHeight; this.R.setPixelRatio(this.pr); this.R.setSize(w, h, false); this.cam.aspect = w / h; this.cam.fov = w / h < 1 ? 88 : 60; this.cam.updateProjectionMatrix(); const W = w * this.pr | 0, H = h * this.pr | 0; this.rt?.forEach((r) => r.dispose()); const k = (q, o) => new T.WebGLRenderTarget(Math.max(2, W / q | 0), Math.max(2, H / q | 0), { type: T.HalfFloatType, ...o }); this.rt = [k(1, { samples: 4 }), k(4), k(4)]; this.cu && this.cu.px.value.set(W, H); }
  post() {
    const v = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', f = (s, un) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: un, vertexShader: v, fragmentShader: 'varying vec2 u;' + s }); this.fc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.fq = new T.Mesh(new T.PlaneGeometry(2, 2)); this.fq.frustumCulled = false; this.fs = new T.Scene(); this.fs.add(this.fq);
    this.mb = f('uniform sampler2D t;uniform vec2 p;uniform float th;void main(){vec3 c=vec3(0.);for(int i=-4;i<=4;i++){float w=exp(-float(i*i)/8.);c+=max(min(texture2D(t,u+p*float(i)*1.4).rgb,6.)-th,0.)*w;}gl_FragColor=vec4(c/4.9,1.);}', { t: { value: null }, p: { value: new T.Vector2() }, th: { value: 0 } });
    this.cu = { t: { value: null }, b: { value: null }, st: { value: 0 }, px: { value: new T.Vector2(1, 1) }, tm: { value: 0 }, gn: { value: 0 }, fd: { value: 0 } };
    this.mc = f(`uniform sampler2D t,b;uniform float st,tm,gn,fd;uniform vec2 px;float h(vec2 p){p=fract(p*vec2(233.34,851.73));p+=dot(p,p+23.45);return fract(p.x*p.y);}
     vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
     void main(){vec2 d=u-.5;vec3 c=texture2D(t,u).rgb+texture2D(b,u).rgb*.3;float e=dot(d,d);
      vec3 a=aces(c*.92);float l=dot(a,vec3(.3,.59,.11));a=mix(vec3(l),a,.93);a=mix(a*vec3(.94,.98,1.08),a*vec3(1.04,1.,.95),smoothstep(0.,.6,l));
      vec3 w=aces(c*1.05);float m=dot(w,vec3(.36,.52,.12));m=smoothstep(-.02,.94,pow(m,.92));float rd=smoothstep(.66,.82,(c.r-max(c.g,c.b))/(c.r+.01))*smoothstep(.01,.06,c.r);vec3 bw=mix(vec3(m)*vec3(1.,.985,.96),vec3(.86,.1,.07)*(w.r*1.35+.05),rd);
      vec3 o=mix(a,bw,st);o*=1.-e*mix(.75,1.15,st);o=pow(max(o,0.),vec3(1./2.2));float g=h(floor(u*px/1.5)+floor(tm*18.)*7.13)-.5;o+=g*mix(.028,.085,st)*(1.-dot(o,vec3(.33))*.6);gl_FragColor=vec4(o*(1.-fd),1.);}`, this.cu);
  }
  render() {
    const R = this.R, [a, b, c] = this.rt, P = (m, o) => { this.fq.material = m; R.setRenderTarget(o); R.render(this.fs, this.fc); }; R.setRenderTarget(a); R.render(this.scene, this.cam); const u = this.mb.uniforms; u.t.value = a.texture; u.th.value = 1.5; u.p.value.set(1 / b.width, 0); P(this.mb, b); u.t.value = b.texture; u.th.value = 0; u.p.value.set(0, 1 / b.height); P(this.mb, c); u.t.value = c.texture; u.p.value.set(2.2 / b.width, 0); P(this.mb, b); u.t.value = b.texture; u.p.value.set(0, 2.2 / b.height); P(this.mb, c); this.cu.t.value = a.texture; this.cu.b.value = c.texture; this.cu.tm.value = this.t; P(this.mc, null);
  }
  /* m = {on, beat (float, in beats), kind, vox, gtr, bss, hot} */
  playKeys(w) { const K = this.nord.keys; for (const m in K) K[m].d = 0; if (!w) { this.press = 0; return; } for (const m of [...w.lh, ...w.rh]) if (K[m]) K[m].d = 1; const av = (a) => a.reduce((s, m) => s + (K[m]?.x ?? 0), 0) / a.length; this.htx.L = clamp(av(w.lh), -.42, -.12); this.htx.R = clamp(av(w.rh), .04, .4); this.press = 1; }
  tick(dt, m) {
    this.t += dt; const t = this.t, P = this.P, on = m.on && !this.freeze, bt = m.beat || 0, fr = bt - Math.floor(bt), hit = (x, w = .2) => Math.max(0, 1 - Math.abs(((x % 1) + 1) % 1 - 0) / w, 1 - Math.abs(1 - ((x % 1) + 1) % 1) / (w * .6));
    const genre = m.kind == 'reggae' || m.kind == 'ska', cam = this.cam, cp = cam.getWorldPosition(V());
    for (const l of Object.values(this.L)) if (l.userData && l.userData.t !== undefined) l.intensity += (l.userData.t * (l == this.L.back && on ? .8 + .35 * hit(bt * (m.kind == 'ska' ? 1 : .5), .35) : 1) - l.intensity) * Math.min(1, dt * 4);
    for (const id in P) {
      const p = P[id]; p.reset(); const br = Math.sin(t * 1.5 + p.ph) * .012, ez = 1 - Math.exp(-dt * 20), nod = (p.nodS = lerp(p.nodS || 0, on ? hit(m.kind == 'reggae' ? bt * .5 + .5 : bt, .5) : 0, ez)), sw = (p.swS = lerp(p.swS || 0, on ? Math.sin(bt * Math.PI / 2 + p.ph) : Math.sin(t * .6 + p.ph) * .5, 1 - Math.exp(-dt * 9))), gv = (p.gvS = lerp(p.gvS || 1, on && genre ? 1.7 : 1, 1 - Math.exp(-dt * 4)));
      p.nod = nod * .1 * gv * (id == 'razvan-m' ? .5 : 1); p.tilt = sw * .04 * gv; if (id == 'andrei') { p.root.position.y = -.4; p.root.updateMatrixWorld(true); }
      const talk = this.talk[id] > t, still = this.stare > t, G = life.gesture(p, t, dt, { on, talk, still, bored: this.bored, song: this.song, hush: this.quiet || Object.keys(P).some((k) => this.talk[k] > t || (k != id && life.loud(P[k].life.g))), busy: Object.values(P).filter((o) => o.life.g).length }); p.pk = (p.pk || 0) * Math.exp(-dt * 9); if (G) life.due(G, t, (e) => { this.onSound?.(id, e); p.pk = p.pk > .3 ? -1 : 1; if (e.fr != null) p.fr = e.fr; if (e.h) G['l' + e.h] = t; }); if (id == 'gion' && p.wasKeys && G?.k != 'keys') this.playKeys(null); if (id == 'gion') p.wasKeys = G?.k == 'keys' && !G.out; if (G?.k == 'roll') { const a = Math.sin(G.u * Math.PI * 2); p.tilt += a * .34 * G.e; p.nod += (1 - Math.cos(G.u * Math.PI * 2)) * .1 * G.e; } if (G?.k == 'sigh') { const a = Math.sin(Math.min(1, G.u * 1.6) * Math.PI) * G.e; p.turn('Spine1', -a * .07, 0); p.nod += G.u > .45 ? G.e * .16 * Math.min(1, (G.u - .45) * 6) : -a * .1; } if (G?.k == 'cough' && G.e > .9) { const a = Math.max(0, Math.sin(G.u * Math.PI * 6)); p.nod += a * .07; p.turn('Spine1', a * .035, 0); } if (talk) { p.nod += Math.sin(t * 5.3 + p.ph) * .035 + Math.sin(t * 3.1) * .025; p.tilt += Math.sin(t * 2.3 + p.ph) * .05; }
      if (this.bow > t) { const a = Math.sin(clamp((1.7 - (this.bow - t)) / 1.7, 0, 1) * Math.PI); p.nod += a * .45; p.turn('Spine1', a * .2, 0); }
      life.body(p, t, dt, on, bt, nod, genre);
      p.turn('Spine1', .03 + br + nod * .02 * gv, sw * .03 * gv, sw * .02 * gv);
      life.carry(p); const sing = id == m.singer && on ? m.vox : 0; p.jaw = Math.max(p.jaw * .7, talk ? p.say >= 0 ? p.say * 1.1 : .25 + .75 * Math.abs(Math.sin(t * 13 + p.ph) * Math.sin(t * 7.7)) : p.say > 0 ? p.say : 0, Math.min(1, sing * 2.1)); p.jaw *= talk || sing > .03 ? 1 : .6;
      const g = p.gaze; let tgt = g && g.until > t ? g.at : null; if (talk || this.stare > t) tgt = 'cam'; if (!tgt && G?.k == 'tune') tgt = 'peg'; if (!tgt && G?.k == 'phone') tgt = 'hand'; if (!tgt) tgt = id == m.singer && m.vox > .05 && on ? 'mic' : life.glance(p, t, Object.keys(P), on, m.singer);
      const lk = tgt == 'cam' ? cp.clone() : tgt == 'mic' ? p.root.localToWorld(V(.05, 1.6, 2)) : tgt == 'hand' ? p.root.localToWorld(V(-.08, 1.26, .42)) : tgt == 'peg' ? p.g.localToWorld(V(p.g.userData.x1 + .1, 0, 0)) : tgt == 'away' ? p.root.localToWorld(V(...p.life.away)) : tgt == 'phone' ? p.root.localToWorld(V(-.2, 1.5, .5)) : tgt == 'own' ? p.root.localToWorld(id == 'andrei' ? V(.2 * sw, .85, 1) : id == 'gion' ? V(.1 * sw, .95, .5) : V(.42, .98, .7)) : P[tgt] ? P[tgt].wp('Head') : cp.clone();
      if (G?.k == 'flex') {
        const inspect = G.inspect;
        const target = p.root.localToWorld(V(.38 * inspect, 1.52, .21));
        lk.lerp(cp, G.e).lerp(target, Math.abs(inspect) * G.e);
      }
      p.look.lerp(lk, 1 - Math.exp(-dt * 7)); p.brow = lerp(p.brow, p.mood > .65 ? 1 : p.mood < .3 ? -1.2 : 0, .1);
      p.face(dt); // before the arms: in this rig the shoulders hang from the neck
      if (id == 'andrei') this.drummer(p, m, on, bt, t); else if (id == 'gion') this.keysHands(p); else this.strum(p, id, m, on, bt, t);
      if (!(id == 'vlad' && this.live)) life.hands(p, t, this.sticks[0]); if (id == 'vlad' && !this.live && p.life.g?.k == 'phone' && p.life.g.e > .45) { const h = p.wp('R_Hand'), f = p.wp('R_Finger21').sub(h).normalize(); this.phoneM.visible = true; this.phoneM.children[3].visible = false; this.phoneM.position.copy(h).addScaledVector(f, .115).addScaledVector(p.wp('Head').sub(h).normalize(), .022); this.phoneM.lookAt(p.wp('Head')); this.phoneM.rotateY(Math.PI); } /* the screen towards his face */
    }
    // player
    for (const s of 'LR') this.hx[s] += (this.htx[s] - this.hx[s]) * (1 - Math.exp(-dt * 16)); this.pd = (this.pd || 0) + (this.press - (this.pd || 0)) * (1 - Math.exp(-dt * 26)); if (this.who == 'gion') { this.me.reset(); this.keysHands(this.me); } else if (this.who == 'andrei') this.myDrums(m, on, bt, t); else if (this.meS) this.myGuitar(dt, m, on, bt, t);
    const K = this.nord.keys; for (const k in K) { const o = K[k]; o.t += (o.d - o.t) * (1 - Math.exp(-dt * 30)); o.k.rotation.x = o.t * .055; }
    // camera
    const kk = 1 - Math.exp(-dt * (this.free ? 26 : 5)); this.yaw += (this.ty - this.yaw) * kk; this.pitch += (this.tp - this.pitch) * kk; const w = this.walk, e = w * w * (3 - 2 * w), sx = lerp(this.from.x, this.eye.x, e), sz = lerp(this.from.z, this.eye.z, e), bob = w < 1 ? Math.abs(Math.sin(w * 13)) * .03 : 0; cam.position.set(sx + Math.sin(t * .5) * .004, this.eye.y + bob + Math.sin(t * .9) * .003 - (on ? hit(bt, .4) * .003 : 0), sz); const mine = this.who == 'gion' ? this.me : this.who == 'andrei' ? this.meA : this.meS; if (mine) mine.root.visible = w > .97 && !this.film; if (this.leanO) this.leanO.visible = w < .97; cam.rotation.set(this.pitch, this.base + this.yaw + (1 - e) * this.from.a, 0); if (this.free) { const u = Math.min(1, (this.moving || 0) / 1.5), h = (this.stride || 0) / .72 * Math.PI; cam.position.set(this.free.x + Math.cos(h) * .012 * u * Math.cos(this.yaw), this.eye.y - .02 + Math.abs(Math.sin(h)) * .026 * u + Math.sin(t * .9) * .003, this.free.z - Math.cos(h) * .012 * u * Math.sin(this.yaw)); cam.rotation.set(this.pitch, this.yaw, Math.cos(h) * .0035 * u); if (mine) mine.root.visible = mine == this.meA && t - this.air < .6; if (this.leanO) this.leanO.visible = true; } if (mine == this.meA) this.sticks.forEach((q) => (q.visible = mine.root.visible));
    this.cu.fd.value += ((this.dark || 0) - this.cu.fd.value) * Math.min(1, dt * 5);
  }
  keysHands(me) { const z = this.nord.g.position.z, y = this.nord.g.position.y, lift = (1 - (this.pd || 0)) * .022; for (const s of ['L', 'R']) { const x = this.hx[s], q = s == 'R' ? 1 : -1; me.reach(s, V(x + q * .01, y + .088 + lift, z + .2), V(q * .8, -.8, .35)); me.hand(s, V(-q * .1, -.16, -1), V(0, -1, .16), [.42, .36, .4, .5]); } }
  /* first person with the guitar: the picking hand answers every string, the other one follows the chords */
  pickString(i, all) { this.pk = { t: this.t, i, all }; }
  myGuitar(dt, m, on, bt, t) {
    const p = this.meS, g = p.g, u = g.userData; if (!p.root.visible) return; p.reset(); p.rig.matrix.identity(); p.root.updateMatrixWorld(true); const W = (x, y, z) => g.localToWorld(V(x, y, z)), D = (x, y, z) => V(x, y, z).transformDirection(p.root.matrixWorld), a = t - (this.pk?.t ?? -9), s = this.pk?.i ?? 1, k = a < .07 ? 1 - a / .07 * 2 : a < .3 ? -1 + (a - .07) / .23 : 0, all = this.pk?.all, bass = u.bass, y = all ? 0 : .034 - s * .021, am = all ? (s ? -.05 : .05) : .017;
    this.py = lerp(this.py ?? y, y, 1 - Math.exp(-dt * 30)); p.reach('R', W(-.1, .075 + this.py + k * am, u.top + .07), D(-1, -.35, -.35)); p.hand('R', D(.72, -.62, .05), D(.1, .1, -1), [.62 + k * .14, .78, .9, .95]);
    const slot = ((Math.floor(bt / 4) % 4) + 4) % 4, nx = on ? [.86, .76, .92, .8][slot] : .86; p.nx = lerp(p.nx ?? nx, nx, 1 - Math.exp(-dt * 7)); p.reach('L', W(u.x0 + p.nx * (u.x1 - u.x0) * (bass ? .74 : 1), -.088, u.top - .028), D(.3, -1, 0)); p.hand('L', D(-.25, .55, .8), D(-.1, .8, -.6), [.75, .85 + Math.max(0, k) * .08, .8, .9]);
  }
  /* whoever is nearest to the middle of the picture */
  centred() { let b = null, bd = .55; for (const id in this.P) { const p = this.P[id].wp('Head').project(this.cam), d = Math.abs(p.x) * Math.min(1, this.cam.aspect); if (p.z < 1 && d < bd && Math.abs(p.y) < .95) { bd = d; b = id; } } return b; }
  /* first person at the kit; or, while walking, sticks on whatever is in front */
  myDrums(m, on, bt, t) {
    const p = this.meA, H = this.hands; p.reset(); const g = this.free;
    if (g) { if (t - this.air > .6) return; const c = this.cam.position; p.root.rotation.y = this.yaw + Math.PI; p.root.position.set(c.x, c.y - 1.66, c.z); p.root.updateMatrixWorld(true); const u = (t - this.air) / .6; for (const [s, i, sx, o] of [['R', 0, -1, 0], ['L', 1, 1, .3]]) { const a = u - o, r = a < 0 ? .3 : a < .12 ? 1 : Math.max(.1, 1 - (a - .12) * 4); this.grip(p, s, i, sx, p.root.localToWorld(V(sx * .08, 1.36 - Math.max(0, u - .8) * .6, .62)), r); } return; }
    const x0 = p.root.position; x0.set(-.95, -.4, -2.6); p.root.rotation.y = .22; p.root.updateMatrixWorld(true); this.legs(p, Math.max(0, 1 - (t - this.foot) / .16)); const f = (x) => ((x % 1) + 1) % 1, dn = (x) => { const q = f(x); return q < .12 ? 1 - q / .12 * .6 : q > .72 ? (q - .72) / .28 : .4 * (1 - (q - .12) / .6); };
    for (const [s, i, sx, rest] of [['R', 0, -1, on && !m.fill ? DRUM.hat : DRUM.tom], ['L', 1, 1, DRUM.snare]]) { const h = H[s], age = t - h.h, busy = age < (m.fill ? .7 : .34), v = busy ? h.v : rest; p['d' + s] = p['d' + s] ? p['d' + s].lerp(v, age < .05 ? .75 : .3) : v.clone(); const r = age < .2 ? 1 - age / .2 * .65 : s == 'R' && on && !m.fill ? dn(bt * (m.kind == 'ska' ? 1 : 2) + (m.kind == 'ska' ? .5 : 0)) : .35; this.grip(p, s, i, sx, this.kit.at(p['d' + s]), r); }
    this.shake(m, on, bt, t, dn);
  }
  legs(p, press) { const D = (x, y, z) => V(x, y, z).transformDirection(p.root.matrixWorld); for (const [s, x] of [['L', .36], ['R', -.3]]) { p.aim(s + '_Thigh', s + '_Calf', D(x, -.08, 1)); p.aim(s + '_Calf', s + '_Foot', D(x * .15, -1, s == 'R' ? .06 + press * .08 : .06)); p.aim(s + '_Foot', s + '_Toe0', D(x * .4, -.28 - (s == 'R' ? press * .14 : 0), 1)); } }
  strum(p, id, m, on, bt, t) {
    const g = p.g, W = (x, y, z) => g.localToWorld(V(x, y, z)), D = (v) => v.transformDirection(p.root.matrixWorld), sp = m.kind == 'ska' ? 1 : m.kind == 'reggae' ? 1 : id == 'razvan-m' ? 1 : 2, off = m.kind == 'ska' || m.kind == 'reggae' ? .5 : 0, act = on ? 1 : 0, riff = p.life.g?.k == 'riff' && !p.life.g.out, k = p.life.on * Math.sin((bt * sp + off) * Math.PI * 2 / (id == 'razvan-m' ? 1 : 1)) + (1 - p.life.on) * (p.pk || 0) * .7, slot = ((Math.floor(bt / 4) % 4) + 4) % 4, /* the count-in has negative beats */ nx = [.86, .76, .92, .8][slot], u = g.userData, bass = id == 'razvan-m';
    p.nx = lerp(Number.isFinite(p.nx) ? p.nx : nx, act ? nx : riff ? .95 - (p.fr || 0) * .4 : .84, .12);
    if (id == 'vlad' && this.live) { p.reach('R', p.root.localToWorld(V(-.24, 1.5, .5)), D(V(-1, -.6, 0))); p.hand('R', D(V(.1, .8, .5)), D(V(.2, -.2, 1)), .5); const h = p.wp('R_Hand'); this.phoneM.visible = true; this.phoneM.children[3].visible = true; this.phoneM.position.copy(h).addScaledVector(D(V(.1, .85, .5)), .1); const c = this.cam.position; this.phoneM.lookAt(c.x, c.y, c.z); this.phoneM.rotateZ(Math.PI / 2); }
    else { if (id == 'vlad') this.phoneM.visible = false; const a = bass ? .015 : .05; p.reach('R', W(-.1 - (bass ? .02 : 0), .075 + k * a, u.top + (bass ? .075 : .07)), D(V(-1, -.35, -.35))); p.hand('R', D(V(.72, -.62, .05)), D(V(.1, .1, -1)), bass ? [.5 + k * .25, .5 - k * .25, .6, .7] : [.75, .85, .9, .95]); }
    p.reach('L', W(u.x0 + p.nx * (u.x1 - u.x0) * (bass ? .74 : 1), -.088, u.top - .028), D(V(.3, -1, 0))); p.hand('L', D(V(-.25, .55, .8)), D(V(-.1, .8, -.6)), [.75, .85 + k * .05, .8, .9]);
  }
  drummer(p, m, on, bt, t) {
    this.legs(p, on ? .5 + .5 * dn0(bt) : Math.max(0, Math.sin(t * 2.1 + 1) - .7));
    const k = this.kit, hh = V(.42, .92, .46), sn = V(.1, .71, .44), rd = V(-.52, 1.1, .78), f = (x) => ((x % 1) + 1) % 1, dn = (x) => { const q = f(x); return q < .12 ? 1 - q / .12 * .6 : q > .72 ? (q - .72) / .28 : .4 * (1 - (q - .12) / .6); };
    let a, b, ra, rb; if (on) { const bar = Math.floor(bt / 4) % 4 == 3 && bt % 4 > 3; if (m.kind == 'reggae') { a = hh; ra = dn(bt * 2); b = sn; rb = dn((bt - 1) / 2); } else if (m.kind == 'ska') { a = hh; ra = dn(bt + .5); b = sn; rb = dn((bt - 1) / 2); } else { a = m.vox > .05 ? hh : rd; ra = dn(bt * 2); b = sn; rb = dn((bt - 1) / 2); } if (bar) { a = V(-.05, .92, .72); ra = dn(bt * 4); rb = dn(bt * 4 + .5); } }
    else { const q = this.bored ? 1 : .3; a = V(-.08, .93, .7); b = sn; ra = q * .4 + .3 * Math.max(0, Math.sin(t * 4.5)) * q; rb = q * .4 + .3 * Math.max(0, Math.sin(t * 4.5 + 2.2)) * q; const G = p.life.g; if (G?.k == 'taps') { const nxt = (h) => { const e = G.ev.find((x, i) => i >= G.i && x.h == h); return e ? e.t - (t - G.t) : 9; }, r = (h) => { const ago = t - (G['l' + h] ?? -9), to = nxt(h); return Math.max(ago < .12 ? 1 - ago / .12 * .55 : .4, to < .09 ? 1 - to / .09 * .5 : 0); }, at = { rim: V(.02, .73, .56), snare: sn, hat: hh, swell: rd, tom: V(-.08, .93, .7), sticks: V(.0, 1.02, .62) }, w = (h) => at[(G.ev.find((x, i) => i >= G.i && x.h == h) || G.ev.findLast((x) => x.h == h) || {}).n]; a = w('R') || a; b = w('L') || b; ra = r('R'); rb = r('L'); } }
    p.da = p.da ? p.da.lerp(a, .25) : a.clone(); p.db = p.db ? p.db.lerp(b, .25) : b.clone();
    const gesture = p.life.g;
    for (const [s, tp, r, i, sx] of [['R', p.da, ra, 0, -1], ['L', p.db, rb, 1, 1]]) {
      this.grip(p, s, i, sx, k.at(tp), r, s == 'R' || gesture?.k == 'flex' ? gesture : null);
    }
    this.shake(m, on, bt, t, dn);
  }
  /* one hand and its stick: B = the spot being hit, r = 1 on the hit, 0 at the top of the stroke */
  grip(p, s, i, sx, B, r, G) {
    const D = (x, y, z) => V(x, y, z).transformDirection(p.root.matrixWorld);
    const tip = B.clone().add(V(0, (1 - r) * .16, 0)), sh = p.root.localToWorld(V(sx * .22, 1.2, .1)); const w = tip.clone().sub(sh).setY(0).normalize(), out = D(sx, 0, 0), butt = B.clone().addScaledVector(w, -.28).add(V(0, .065 + (1 - r) * .035, 0)).addScaledVector(out, .07); if (G?.k == 'stick') { const h = p.b.Head.localToWorld(p.life.at.headR.clone()).addScaledVector(D(0, 1, 0), Math.sin(this.t * 15) * .014 * (G.e > .9)); tip.lerp(h, G.e); butt.lerp(h.clone().add(D(-.6, -.42, .68).multiplyScalar(.31)), G.e); }
    const dir = tip.clone().sub(butt).normalize(), side = out.clone().addScaledVector(dir, -out.dot(dir)).normalize();
    // matched grip: palm down, the stick crosses the closed fist and leaves between thumb and index
    const F = dir.clone().multiplyScalar(.78).addScaledVector(side, .62), N = V(0, -1, 0).addScaledVector(out, -.3), pole = D(sx * .8, -.75, -.35), fulcrum = () => p.wp(s + '_Finger1').add(p.wp(s + '_Finger11')).add(p.wp(s + '_Finger12')).multiplyScalar(1 / 3).add(p.wp(s + '_Finger12').sub(p.wp(s + '_Finger1')).multiplyScalar(.12));
    p.reach(s, butt.clone().addScaledVector(F, -.09), pole); p.hand(s, F, N, [1.08, 1.16, 1.2, 1.22]);
    for (let q = 0; q < 2; q++) { p.reach(s, p.wp(s + '_Hand').add(butt).sub(fulcrum()), pole); p.hand(s, F, N, 0); }
    // The grip is already closed. Keep it while the arm rotates, then aim the thumb.
    if (G?.k == 'flex' && G.e) {
      // Carry the stick with the hand. Its tip must always exit by the thumb.
      const hand = p.b[s + '_Hand'];
      const rotation = hand.getWorldQuaternion(new T.Quaternion()).normalize().invert();
      life.flexArm(p, s, sx, G);
      rotation.premultiply(hand.getWorldQuaternion(new T.Quaternion()).normalize());
      dir.applyQuaternion(rotation);
      side.applyQuaternion(rotation);
      tip.copy(fulcrum()).addScaledVector(dir, .3);
    }
    const C = fulcrum(), st = this.sticks[i];
    const along = C.clone().addScaledVector(tip.clone().sub(C).normalize(), .022).addScaledVector(side, -.008); p.aim(s + '_Finger0', s + '_Finger01', along.clone().sub(p.wp(s + '_Finger0'))); p.aim(s + '_Finger01', s + '_Finger02', along.clone().sub(p.wp(s + '_Finger01')));
    st.position.copy(C); st.lookAt(tip);
    if (G?.k == 'spin' && !G.out) st.rotateX(G.u * Math.PI * 4);
  }
  shake(m, on, bt, t, dn) {
    const k = this.kit; if (this.crash > t - 4) { const c = Math.exp(-(t - this.crash) * 1.3) * .3; k.cr.rotation.x = -.3 + Math.sin(t * 15) * c; } else k.cr.rotation.x = -.3 + (on && bt >= 0 ? Math.sin(t * 17) * Math.exp(-((bt % 16) * .9)) * .22 : 0); // before the count-in ends the beats are negative
    if (on) { k.hh.rotation.x = Math.sin(t * 60) * dn(bt * 2) * .02; k.rd.rotation.x = -.3 + Math.sin(t * 15) * .02; }
  }
  headOnScreen(id) { const p = this.P[id].wp('Head').add(V(0, .3, 0)).project(this.cam); return { x: (p.x * .5 + .5) * innerWidth, y: (-p.y * .5 + .5) * innerHeight, front: p.z < 1 }; }
  lookAtWho(id, k = .55) { if (!this.P[id]) return; const h = this.P[id].wp('Head'), d = h.sub(this.eye); let a = Math.atan2(-d.x, -d.z) - this.base; a = Math.atan2(Math.sin(a), Math.cos(a)); this.ty = a * k; }
  pick(x, y) { const r = new T.Raycaster(); r.setFromCamera(new T.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), this.cam); let best = null, bd = .3; for (const id in this.P) for (const b of ['Head', 'Spine1']) { const d = r.ray.distanceToPoint(this.P[id].wp(b)); if (d < bd) { bd = d; best = id; } } return best; }
}
