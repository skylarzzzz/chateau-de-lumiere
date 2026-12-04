// ─────────────────────────────────────────────────────────────
//  build-helpers.js — 两个场景共用的“建筑零件”
//  屋顶 / 窗 / 门 / 栏杆 / 路灯 / 石板路 / 树 / 土壤花床 / 散布
// ─────────────────────────────────────────────────────────────
import * as K from './kit.js';
const { THREE } = K;
export const DEG = Math.PI / 180;
export const UP = new THREE.Vector3(0, 1, 0);

const _mx = new THREE.Matrix4();
export function orient(obj, x, y, z) { _mx.makeBasis(x, y, z); obj.quaternion.setFromRotationMatrix(_mx); return obj; }

// 屋面板：UV 让瓦片沿屋檐排列、鳞片朝下
export function slabGeo(L, t, D) {
  const g = new THREE.BoxGeometry(L, t, D), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getZ(i) + D / 2, L / 2 - p.getX(i));
  return g;
}

// 双坡屋顶（屋脊沿局部 z），含山墙三角 + 封檐板 + 屋脊
export function gableRoof(parent, { w, d, rise, y = 0, x = 0, z = 0, rot = 0, over = 0.28, t = 0.12, wall, trim, roof, capMat }) {
  const R = new THREE.Group(); R.position.set(x, y, z); R.rotation.y = rot; parent.add(R);
  if (wall) R.add(K.mesh(K.prismGeo(w, rise, d), wall));
  const half = w / 2, a = Math.atan2(rise, half), L = Math.hypot(half, rise) + over;
  for (const s of [-1, 1]) {
    const dir = new THREE.Vector3(s * Math.cos(a), -Math.sin(a), 0), n = new THREE.Vector3(s * Math.sin(a), Math.cos(a), 0);
    const zA = new THREE.Vector3().crossVectors(dir, n);
    const c = new THREE.Vector3(0, rise, 0).addScaledVector(dir, L / 2).addScaledVector(n, t / 2);
    const slab = K.mesh(slabGeo(L, t, d + over * 2), roof); slab.position.copy(c); orient(slab, dir, n, zA); R.add(slab);
    if (trim) for (const zz of [-1, 1]) {
      const b = K.mesh(K.boxGeo(L, 0.13, 0.05), trim);
      b.position.copy(c).addScaledVector(n, -t / 2 - 0.05); b.position.z = zz * (d / 2 + over - 0.03);
      orient(b, dir, n, zA); R.add(b);
    }
  }
  R.add(K.mesh(K.boxGeo(0.13, 0.11, d + over * 2 + 0.02), capMat || roof, [0, rise + t * 0.85, 0]));
  return R;
}

// 窗：玻璃（发光贴图）+ 挤出窗框 + 窗棂 + 窗台 + 百叶
export function windowUnit({ w = 0.6, h = 1.0, arch = 'round', frame, glass, shutter = null, sill = true, hood = false, f = 0.07, depth = 0.08, mullion = true, keystone = null }) {
  const G = new THREE.Group();
  const gg = K.remapUV(new THREE.ShapeGeometry(K.archShape(w, h, arch), 14));
  G.add(K.mesh(gg, glass, [0, 0, 0.012], null, null, { cast: false }));
  const outer = K.archShape(w + 2 * f, h + 2 * f, arch, -f);
  outer.holes.push(K.archShape(w, h, arch));
  const fg = new THREE.ExtrudeGeometry(outer, { depth, bevelEnabled: false, curveSegments: 14 });
  G.add(K.mesh(fg, frame));
  if (mullion) {
    const bar = 0.032, z = 0.03;
    if (arch === 'circle') {
      G.add(K.mesh(new THREE.BoxGeometry(bar, w, bar), frame, [0, w / 2, z]));
      G.add(K.mesh(new THREE.BoxGeometry(w, bar, bar), frame, [0, w / 2, z]));
    } else {
      G.add(K.mesh(new THREE.BoxGeometry(bar, h, bar), frame, [0, h / 2, z]));
      const yh = arch === 'round' ? h - w / 2 : h * 0.55;
      G.add(K.mesh(new THREE.BoxGeometry(w, bar, bar), frame, [0, yh, z]));
      if (h > w * 1.9) G.add(K.mesh(new THREE.BoxGeometry(w, bar, bar), frame, [0, yh * 0.5, z]));
    }
  }
  if (sill) G.add(K.mesh(new THREE.BoxGeometry(w + 2 * f + 0.12, 0.06, 0.16), frame, [0, -f - 0.03, 0.07]));
  if (hood) G.add(K.mesh(new THREE.BoxGeometry(w + 2 * f + 0.16, 0.08, 0.14), frame, [0, h + f + 0.05, 0.06]));
  if (keystone) G.add(K.mesh(new THREE.BoxGeometry(0.12, 0.18, 0.12), keystone, [0, h + f * 0.4, 0.06]));
  if (shutter) {
    const hs = arch === 'round' ? h - w / 2 + 0.06 : h;
    for (const s of [-1, 1]) G.add(K.mesh(new THREE.BoxGeometry(w * 0.5, hs, 0.04), shutter, [s * (w / 2 + f + w * 0.25 + 0.02), hs / 2 - 0.02, 0.03]));
  }
  return G;
}

// 在长方体立面上放置零件：face = front/back/left/right
export function onFace(parent, obj, face, x, y, W, D, inset = 0) {
  const p = { front: [x, y, D / 2 + inset, 0], back: [-x, y, -D / 2 - inset, Math.PI], right: [W / 2 + inset, y, -x, Math.PI / 2], left: [-W / 2 - inset, y, x, -Math.PI / 2] }[face];
  obj.position.set(p[0], p[1], p[2]); obj.rotation.y = p[3]; parent.add(obj); return obj;
}

// 双开门
export function doorUnit({ w = 0.9, h = 1.3, frame, door, glass, knob }) {
  const G = new THREE.Group();
  G.add(K.mesh(new THREE.BoxGeometry(w + 0.22, 0.1, 0.1), frame, [0, h + 0.05, 0.03]));
  for (const s of [-1, 1]) {
    G.add(K.mesh(new THREE.BoxGeometry(0.09, h, 0.09), frame, [s * (w / 2 + 0.045), h / 2, 0.03]));
    G.add(K.mesh(new THREE.BoxGeometry(w / 2 - 0.01, h, 0.05), door, [s * w / 4, h / 2, 0.02]));
    G.add(K.mesh(new THREE.PlaneGeometry(w / 2 * 0.62, h * 0.36), glass, [s * w / 4, h * 0.68, 0.047], null, null, { cast: false }));
    G.add(K.mesh(new THREE.BoxGeometry(w / 2 * 0.62, h * 0.22, 0.02), door, [s * w / 4, h * 0.24, 0.05]));
    if (knob) G.add(K.mesh(new THREE.SphereGeometry(0.025, 8, 6), knob, [s * 0.06, h * 0.48, 0.07]));
  }
  return G;
}

// 栏杆（沿局部 x，从 -len/2 到 len/2）
export function railing(len, h, mat, { gap = 0.13, r = 0.012, ball = null, baluster = null } = {}) {
  const G = new THREE.Group();
  G.add(K.mesh(new THREE.BoxGeometry(len, 0.04, 0.05), mat, [0, h, 0]));
  G.add(K.mesh(new THREE.BoxGeometry(len, 0.03, 0.04), mat, [0, 0.05, 0]));
  const n = Math.max(2, Math.round(len / gap));
  for (let i = 0; i <= n; i++) {
    const x = -len / 2 + (i / n) * len;
    if (baluster) G.add(K.mesh(baluster, mat, [x, 0.03, 0], null, [1, h / 0.5, 1]));
    else G.add(K.mesh(new THREE.CylinderGeometry(r, r, h, 5), mat, [x, h / 2, 0]));
  }
  if (ball) for (const s of [-1, 1]) G.add(K.mesh(new THREE.SphereGeometry(0.05, 8, 6), ball, [s * len / 2, h + 0.06, 0]));
  return G;
}

// 宝瓶栏杆柱（古典）
export function balusterGeo() {
  const prof = [[0.0, 0], [0.055, 0], [0.055, 0.04], [0.035, 0.07], [0.06, 0.2], [0.03, 0.36], [0.025, 0.4], [0.05, 0.44], [0.05, 0.5], [0, 0.5]].map(([x, y]) => new THREE.Vector2(x, y));
  return new THREE.LatheGeometry(prof, 8);
}

// 牧羊杖路灯（维多利亚）
export function crookLamp({ iron, lampGlass, h = 1.55 }) {
  const G = new THREE.Group();
  G.add(K.mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.16, 8), iron, [0, 0.08, 0]));
  G.add(K.mesh(new THREE.CylinderGeometry(0.022, 0.03, h, 6), iron, [0, h / 2, 0]));
  const c = new THREE.CatmullRomCurve3([[0, h - 0.05, 0], [0.02, h + 0.12, 0], [0.18, h + 0.22, 0], [0.33, h + 0.14, 0], [0.36, h + 0.02, 0]].map((p) => new THREE.Vector3(...p)));
  G.add(K.mesh(new THREE.TubeGeometry(c, 16, 0.016, 5, false), iron));
  const lx = 0.36, ly = h - 0.12;
  G.add(K.mesh(K.cylGeo(0.075, 0.06, 0.17, 6), lampGlass, [lx, ly, 0], null, null, { cast: false }));
  G.add(K.mesh(new THREE.ConeGeometry(0.1, 0.09, 6), iron, [lx, ly + 0.13, 0]));
  G.add(K.mesh(new THREE.CylinderGeometry(0.05, 0.03, 0.04, 6), iron, [lx, ly - 0.1, 0]));
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + Math.PI / 6; G.add(K.mesh(new THREE.BoxGeometry(0.012, 0.18, 0.012), iron, [lx + Math.cos(a) * 0.07, ly, Math.sin(a) * 0.07])); }
  G.userData.lampPos = new THREE.Vector3(lx, ly, 0);
  return G;
}

// 三头古典路灯（庄园）
export function grandLamp({ iron, gold, lampGlass, h = 2.0 }) {
  const G = new THREE.Group();
  const prof = [[0, 0], [0.16, 0], [0.16, 0.08], [0.1, 0.14], [0.08, 0.4], [0.05, 0.5], [0.04, 0.5], [0, 0.5]].map(([x, y]) => new THREE.Vector2(x, y));
  G.add(K.mesh(new THREE.LatheGeometry(prof, 10), iron));
  G.add(K.mesh(new THREE.CylinderGeometry(0.03, 0.045, h - 0.5, 8), iron, [0, 0.5 + (h - 0.5) / 2, 0]));
  G.add(K.mesh(new THREE.TorusGeometry(0.05, 0.015, 6, 12).rotateX(Math.PI / 2), gold, [0, h * 0.62, 0]));
  const heads = [[0, h + 0.18, 0]];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 2, ex = Math.cos(a) * 0.32, ez = Math.sin(a) * 0.32;
    const c = new THREE.CatmullRomCurve3([[0, h - 0.1, 0], [ex * 0.5, h + 0.02, ez * 0.5], [ex, h - 0.02, ez], [ex, h + 0.05, ez]].map((p) => new THREE.Vector3(...p)));
    G.add(K.mesh(new THREE.TubeGeometry(c, 10, 0.014, 5, false), iron));
    heads.push([ex, h + 0.12, ez]);
  }
  for (const [x, y, z] of heads) {
    G.add(K.mesh(new THREE.SphereGeometry(0.085, 12, 10), lampGlass, [x, y, z], null, null, { cast: false }));
    G.add(K.mesh(new THREE.ConeGeometry(0.06, 0.07, 8), gold, [x, y + 0.11, z]));
    G.add(K.mesh(new THREE.SphereGeometry(0.018, 6, 4), gold, [x, y + 0.16, z]));
  }
  G.userData.lampPos = new THREE.Vector3(0, h + 0.12, 0);
  return G;
}

// 石板路：多条曲线 → 一个 InstancedMesh；返回采样点用于避让
export function stonePath(paths, { mat, base = '#8b8598', vary = 0.16, seed = 5, step = 0.24, size = 0.27, h = 0.07 }) {
  const R = K.rng(seed), pts = [], samples = [];
  const col = new THREE.Color(base), tmp = new THREE.Color();
  for (const { p, w, closed = false } of paths) {
    const c = new THREE.CatmullRomCurve3(p.map(([x, z]) => new THREE.Vector3(x, 0, z)), closed, 'centripetal');
    const L = c.getLength(), rows = Math.max(2, Math.floor(L / step)), across = Math.max(2, Math.round(w / size));
    for (let r = 0; r <= rows; r++) {
      const u = r / rows, q = c.getPointAt(u), tan = c.getTangentAt(u);
      const side = new THREE.Vector3(-tan.z, 0, tan.x);
      samples.push({ x: q.x, z: q.z, w });
      const shift = r % 2 ? 0.5 : 0;
      for (let k = 0; k < across + (shift ? 1 : 0); k++) {
        let o = (k + 0.5 - shift) / across - 0.5;
        const half = 0.5 / across;
        let sw = (w / across) * (0.84 + R() * 0.12);
        if (Math.abs(o) > 0.5 - half * 0.6) { sw *= 0.55; o = Math.sign(o) * (0.5 - half * 0.55); }
        if ((k === 0 || k === across) && R() < 0.12) continue;
        const pos = q.clone().addScaledVector(side, o * w);
        tmp.copy(col).multiplyScalar(1 - vary + R() * vary * 2);
        pts.push({ x: pos.x + (R() - 0.5) * 0.02, y: 0.015 + R() * 0.01, z: pos.z + (R() - 0.5) * 0.02, ry: Math.atan2(tan.x, tan.z) + (R() - 0.5) * 0.12, s: [sw, h, step * 0.86], c: '#' + tmp.getHexString() });
      }
    }
  }
  return { mesh: K.instances(stoneGeo(), mat, pts, { cast: false, recv: true }), samples, pts };
}

// 低多边形石块（顶面内收的斜边盒，12 个三角形）
export function stoneGeo() {
  const g = K.frustumGeo(1, 1, 1, 0.16, 0.16);
  g.translate(0, 0, 0);
  return g;
}

// 空间哈希：快速判断某点离路面是否太近
export function makeSpatial(samples, cell = 1) {
  const map = new Map();
  for (const s of samples) {
    const k = `${Math.floor(s.x / cell)},${Math.floor(s.z / cell)}`;
    if (!map.has(k)) map.set(k, []); map.get(k).push(s);
  }
  return function near(x, z, pad) {
    const cx = Math.floor(x / cell), cz = Math.floor(z / cell);
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
      const l = map.get(`${cx + i},${cz + j}`); if (!l) continue;
      for (const s of l) { const r = s.w / 2 + pad; if ((s.x - x) ** 2 + (s.z - z) ** 2 < r * r) return true; }
    }
    return false;
  };
}

// 圆形树冠（低多边形球簇）
export function roundTree({ s = 1, trunk, leaf, seed = 1, height = 1.6 }) {
  const R = K.rng(seed), G = new THREE.Group();
  G.add(K.beam([0, 0, 0], [0, height * s, 0], 0.09 * s, 0.06 * s, trunk));
  for (let i = 0; i < 6; i++) {
    const a = R() * Math.PI * 2, r = R() * 0.5 * s;
    const m = K.mesh(new THREE.IcosahedronGeometry((0.45 + R() * 0.35) * s, 1), leaf, [Math.cos(a) * r, (height + 0.2 + R() * 0.6) * s, Math.sin(a) * r]);
    G.add(m);
  }
  return G;
}

// 修剪造型树（圆锥 / 球 / 叠球）
export function topiary(kind, { leaf, pot = null, trunk = null, s = 1 }) {
  const G = new THREE.Group();
  const bump = (g, amt = 0.05, seed = 1) => {
    const p = g.attributes.position, o = seed * 1.7;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const k = 1 + amt * Math.sin(x * 12.9 + y * 7.3 + o) * Math.cos(z * 11.7 - y * 5.1 + o);
      p.setXYZ(i, x * k, y * k, z * k);
    }
    g.computeVertexNormals(); return g;
  };
  let y0 = 0;
  if (pot) { G.add(K.mesh(new THREE.CylinderGeometry(0.22 * s, 0.16 * s, 0.3 * s, 10), pot, [0, 0.15 * s, 0])); y0 = 0.3 * s; }
  if (kind === 'cone') G.add(K.mesh(bump(new THREE.ConeGeometry(0.42 * s, 1.5 * s, 14, 6)), leaf, [0, y0 + 0.75 * s, 0]));
  if (kind === 'ball') {
    if (trunk) G.add(K.mesh(new THREE.CylinderGeometry(0.035 * s, 0.045 * s, 0.7 * s, 6), trunk, [0, y0 + 0.35 * s, 0]));
    G.add(K.mesh(bump(new THREE.IcosahedronGeometry(0.42 * s, 2)), leaf, [0, y0 + (trunk ? 0.95 : 0.4) * s, 0]));
  }
  if (kind === 'tiers') {
    [[0.42, 0.42], [0.31, 1.05], [0.2, 1.52]].forEach(([r, y], i) => G.add(K.mesh(bump(new THREE.IcosahedronGeometry(r * s, 2), 0.05, i + 3), leaf, [0, y0 + y * s, 0])));
  }
  if (kind === 'spiral') {
    const pts = []; for (let i = 0; i <= 60; i++) { const t = i / 60, a = t * Math.PI * 7; pts.push(new THREE.Vector3(Math.cos(a) * 0.38 * (1 - t) * s, y0 + t * 1.7 * s, Math.sin(a) * 0.38 * (1 - t) * s)); }
    G.add(K.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.13 * s, 8), leaf));
    G.add(K.mesh(new THREE.ConeGeometry(0.1 * s, 1.7 * s, 6), leaf, [0, y0 + 0.85 * s, 0]));
  }
  return G;
}

// 极坐标扇形土壤
export function sectorShape(contour, f0, f1, a0, a1, y = 0.012) {
  const s = new THREE.Shape(), N = 40;
  for (let i = 0; i <= N; i++) { const a = (a0 + (a1 - a0) * (i / N)) * DEG, r = contour(a) * f1; const x = Math.cos(a) * r, z = Math.sin(a) * r; i ? s.lineTo(x, -z) : s.moveTo(x, -z); }
  for (let i = N; i >= 0; i--) { const a = (a0 + (a1 - a0) * (i / N)) * DEG, r = contour(a) * f0; s.lineTo(Math.cos(a) * r, -Math.sin(a) * r); }
  const g = new THREE.ShapeGeometry(s, 4); g.rotateX(-Math.PI / 2); g.translate(0, y, 0);
  return g;
}

// 悬浮岛：草地顶面 + 泥土侧壁 + 倒锥形岩底
export function floatingIsland({ contour, grass, earth, rings = 36, seg = 180, uvScale = 3.2, depth = 3.2 }) {
  const G = new THREE.Group();
  // 顶面
  const pos = [], uv = [], idx = [];
  pos.push(0, 0, 0); uv.push(0, 0);
  for (let r = 1; r <= rings; r++) for (let s = 0; s < seg; s++) {
    const a = (s / seg) * Math.PI * 2, f = r / rings, R = contour(a) * f;
    const x = Math.cos(a) * R, z = Math.sin(a) * R, y = r === rings ? -0.04 : 0;
    pos.push(x, y, z); uv.push(x / uvScale, z / uvScale);
  }
  for (let s = 0; s < seg; s++) idx.push(0, 1 + ((s + 1) % seg), 1 + s);
  for (let r = 1; r < rings; r++) for (let s = 0; s < seg; s++) {
    const a = 1 + (r - 1) * seg + s, b = 1 + (r - 1) * seg + ((s + 1) % seg), c = 1 + r * seg + s, d = 1 + r * seg + ((s + 1) % seg);
    idx.push(a, b, c, b, d, c);
  }
  const tg = new THREE.BufferGeometry();
  tg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); tg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  tg.setIndex(idx); tg.computeVertexNormals();
  const top = new THREE.Mesh(tg, grass); top.receiveShadow = true; G.add(top);
  // 侧壁 + 岩底
  const layers = [[0, 1.0, 0], [-0.22, 1.012, 0], [-0.75, 0.985, 1], [-1.5, 0.9, 1], [-depth * 0.72, 0.62, 2], [-depth, 0.3, 2], [-depth * 1.12, 0.05, 2]];
  const cols = [new THREE.Color('#4b3a2c'), new THREE.Color('#3a2c26'), new THREE.Color('#2b2428')];
  const sp = [], sc = [], si = [], R = K.rng(9);
  const S2 = 120;
  layers.forEach(([y, f, ci], li) => {
    for (let s = 0; s <= S2; s++) {
      const a = (s / S2) * Math.PI * 2, n = li > 1 ? 1 + (R() - 0.5) * 0.08 : 1, r = contour(a) * f * n;
      sp.push(Math.cos(a) * r, y + (li > 1 ? (R() - 0.5) * 0.2 : 0), Math.sin(a) * r);
      const c = cols[ci].clone().multiplyScalar(0.85 + R() * 0.3); sc.push(c.r, c.g, c.b);
    }
  });
  for (let l = 0; l < layers.length - 1; l++) for (let s = 0; s < S2; s++) {
    const a = l * (S2 + 1) + s, b = a + 1, c = a + S2 + 1, d = c + 1;
    si.push(a, b, c, b, d, c);
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); sg.setAttribute('color', new THREE.Float32BufferAttribute(sc, 3));
  sg.setIndex(si); sg.computeVertexNormals();
  const side = new THREE.Mesh(sg, earth); side.castShadow = false; side.receiveShadow = true; G.add(side);
  return { group: G, top };
}

// 在极坐标扇形内散布点
export function scatterSector(R, contour, free, { f0, f1, a0, a1, n, pad = 0.1, s = [0.8, 1.2], c = null, tilt = 0.1 }) {
  const out = []; let tries = 0;
  while (out.length < n && tries < n * 8) {
    tries++;
    const a = (a0 + R() * (a1 - a0)) * DEG, f = f0 + R() * (f1 - f0), r = contour(a) * f;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (!free(x, z, pad)) continue;
    out.push({ x, z, ry: R() * Math.PI * 2, rx: (R() - 0.5) * tilt, rz: (R() - 0.5) * tilt, s: s[0] + R() * (s[1] - s[0]), c: Array.isArray(c) ? c[Math.floor(R() * c.length)] : c });
  }
  return out;
}
// 在矩形 / 圆形区域散布
export function scatterRect(R, free, { x0, x1, z0, z1, n, pad = 0.1, s = [0.8, 1.2], c = null, tilt = 0.1 }) {
  const out = []; let tries = 0;
  while (out.length < n && tries < n * 8) {
    tries++;
    const x = x0 + R() * (x1 - x0), z = z0 + R() * (z1 - z0);
    if (!free(x, z, pad)) continue;
    out.push({ x, z, ry: R() * Math.PI * 2, rx: (R() - 0.5) * tilt, rz: (R() - 0.5) * tilt, s: s[0] + R() * (s[1] - s[0]), c: Array.isArray(c) ? c[Math.floor(R() * c.length)] : c });
  }
  return out;
}

// 南瓜（可带发光鬼脸）
export function pumpkinMats(ctx) {
  const ribs = (g, w, h) => { for (let k = 0; k < 10; k++) { const x = ((2 * k + 1) / 20) * w; g.fillStyle = 'rgba(90,30,0,0.35)'; g.fillRect(x - 4, 0, 8, h); } };
  const face = (g, w, h, fill) => {
    g.fillStyle = fill; const cx = w * 0.25, cy = h * 0.5;
    g.beginPath(); g.moveTo(cx - 52, cy - 8); g.lineTo(cx - 22, cy - 8); g.lineTo(cx - 37, cy - 40); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(cx + 52, cy - 8); g.lineTo(cx + 22, cy - 8); g.lineTo(cx + 37, cy - 40); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(cx - 62, cy + 12);
    const teeth = [[-46, 30], [-34, 18], [-20, 36], [-6, 22], [8, 38], [22, 22], [36, 34], [50, 18]];
    for (const [x, y] of teeth) g.lineTo(cx + x, cy + y);
    g.lineTo(cx + 62, cy + 12); g.quadraticCurveTo(cx, cy + 34, cx - 62, cy + 12); g.closePath(); g.fill();
  };
  const map = K.canvasTex(512, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#c55a12'); gr.addColorStop(0.5, '#e8761c'); gr.addColorStop(1, '#a8460c'); g.fillStyle = gr; g.fillRect(0, 0, w, h); ribs(g, w, h); });
  const faceMap = K.canvasTex(512, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#c55a12'); gr.addColorStop(0.5, '#e8761c'); gr.addColorStop(1, '#a8460c'); g.fillStyle = gr; g.fillRect(0, 0, w, h); ribs(g, w, h); face(g, w, h, '#2a1004'); });
  const emis = K.canvasTex(512, 256, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); face(g, w, h, '#ffc34d'); });
  const plain = new THREE.MeshStandardMaterial({ map, roughness: 0.55 });
  const lantern = ctx.glow(new THREE.MeshStandardMaterial({ map: faceMap, emissive: '#ffffff', emissiveMap: emis, roughness: 0.55 }), 2.4, 'win');
  const stem = new THREE.MeshStandardMaterial({ color: '#4f5a2a', roughness: 0.9 });
  return { plain, lantern, stem };
}
export function pumpkin(r, mats, lantern = false) {
  const g = new THREE.SphereGeometry(r, 30, 18), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), phi = Math.atan2(z, -x), k = 1 + 0.075 * Math.cos(10 * phi);
    let ny = y * 0.74; if (y > r * 0.85) ny -= (y - r * 0.85) * 0.9;
    p.setXYZ(i, x * k, ny, z * k);
  }
  g.computeVertexNormals();
  const G = new THREE.Group();
  G.add(K.mesh(g, lantern ? mats.lantern : mats.plain, [0, r * 0.7, 0]));
  const c = new THREE.CatmullRomCurve3([[0, r * 1.25, 0], [0.02, r * 1.45, 0], [0.08 * r * 3, r * 1.55, 0]].map((q) => new THREE.Vector3(...q)));
  G.add(K.mesh(new THREE.TubeGeometry(c, 6, r * 0.09, 6, false), mats.stem));
  return G;
}
