// Join the many small static parts of a model into one mesh per material: same picture, far fewer draw calls.
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export function bake(root, keep = []) {
  root.updateWorldMatrix(true, true); const inv = root.matrixWorld.clone().invert(), by = new Map(), gone = [];
  const go = (o) => { if (keep.includes(o) || o.userData.moves) return; if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !Array.isArray(o.material) && o.geometry.attributes.uv && o.visible) { const k = [o.material.uuid, o.castShadow, o.receiveShadow, o.renderOrder].join(); if (!by.has(k)) by.set(k, []); by.get(k).push(o); } for (const c of o.children) go(c); }; go(root);
  for (const l of by.values()) {
    if (l.length < 2) continue; const gs = l.map((o) => { let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const a of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(a)) g.deleteAttribute(a); g.morphAttributes = {}; g.clearGroups(); return g.applyMatrix4(inv.clone().multiply(o.matrixWorld)); });
    const g = mergeGeometries(gs), m = new T.Mesh(g, l[0].material); m.castShadow = l[0].castShadow; m.receiveShadow = l[0].receiveShadow; m.renderOrder = l[0].renderOrder; gone.push([l, m]);
  }
  for (const [l, m] of gone) { for (const o of l) { if (o.children.length) { o.geometry = new T.BufferGeometry(); o.geometry.setAttribute('position', new T.Float32BufferAttribute([], 3)); o.visible = o.children.length > 0; } else o.removeFromParent(); } root.add(m); }
  return root;
}
