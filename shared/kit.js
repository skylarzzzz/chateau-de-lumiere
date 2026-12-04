// ─────────────────────────────────────────────────────────────
//  kit.js — 程序化建模工具箱（几何 / 材质 / 贴图 / 花草 / 喷泉）
//  所有模型都用代码生成，没有任何外部 3D 文件。
// ─────────────────────────────────────────────────────────────
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export { THREE, RoundedBoxGeometry };

// 全局共享 uniform —— 由引擎每帧根据光照预设更新
export const U = {
  time: { value: 0 },
  rim: { value: 1 },        // 花朵轮廓光强度
  fglow: { value: 1 },      // 花朵自发光强度
  fountain: { value: 1 },   // 喷泉粒子亮度
  firefly: { value: 1 },    // 萤火虫可见度
};

// ── 随机数（可复现） ───────────────────────────────────────────
export function rng(seed = 1) {
  let a = seed | 0;
  return function () {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

// ── 颜色/CSS ──────────────────────────────────────────────────
export function css(hex, k = 1) {
  const c = new THREE.Color(hex).multiplyScalar(k);
  c.r = Math.min(c.r, 1); c.g = Math.min(c.g, 1); c.b = Math.min(c.b, 1);
  return c.getStyle();
}

// ── Canvas 贴图 ───────────────────────────────────────────────
export function canvasTex(w, h, draw, { repeat = null, srgb = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}

// 护墙板（维多利亚木条墙），1 世界单位 = 1 次平铺
export function sidingTex(base, boards = 7) {
  const R = rng(7);
  return canvasTex(256, 256, (g, w, h) => {
    const bh = h / boards;
    for (let i = 0; i < boards; i++) {
      const y = i * bh;
      const gr = g.createLinearGradient(0, y, 0, y + bh);
      gr.addColorStop(0, css(base, 1.12)); gr.addColorStop(0.8, css(base, 0.97)); gr.addColorStop(1, css(base, 0.62));
      g.fillStyle = gr; g.fillRect(0, y, w, bh);
    }
    for (let i = 0; i < 900; i++) {
      g.fillStyle = `rgba(0,0,0,${R() * 0.05})`;
      g.fillRect(R() * w, R() * h, R() * 30 + 6, 1);
    }
  }, { repeat: [1, 1] });
}

// 鱼鳞瓦屋顶
export function shingleTex(base, rows = 7) {
  const R = rng(3);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = css(base, 0.55); g.fillRect(0, 0, w, h);
    const rh = h / rows, cw = w / 8;
    for (let r = rows; r >= -1; r--) {
      for (let c = -1; c <= 8; c++) {
        const x = c * cw + (r % 2 ? cw / 2 : 0), y = r * rh;
        const k = 0.85 + R() * 0.3;
        const gr = g.createLinearGradient(0, y, 0, y + rh * 1.2);
        gr.addColorStop(0, css(base, 0.75 * k)); gr.addColorStop(1, css(base, 1.15 * k));
        g.fillStyle = gr;
        g.beginPath();
        g.moveTo(x, y); g.lineTo(x + cw, y); g.lineTo(x + cw, y + rh * 0.7);
        g.arc(x + cw / 2, y + rh * 0.7, cw / 2, 0, Math.PI, false);
        g.closePath(); g.fill();
        g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1.5; g.stroke();
      }
    }
  }, { repeat: [1, 1] });
}

// 石块/砖缝贴图
export function blockTex(base, { cols = 4, rows = 4, mortar = '#00000055', jitter = 0.12 } = {}) {
  const R = rng(11);
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = mortar; g.fillRect(0, 0, w, h);
    const bw = w / cols, bh = h / rows;
    for (let r = 0; r < rows; r++) for (let c = -1; c <= cols; c++) {
      const x = c * bw + (r % 2 ? bw / 2 : 0);
      g.fillStyle = css(base, 1 - jitter + R() * jitter * 2);
      g.fillRect(x + 2, r * bh + 2, bw - 4, bh - 4);
    }
  }, { repeat: [1, 1] });
}

// 草地（可带割草条纹）
export function grassTex(base, { stripes = 0 } = {}) {
  const R = rng(5);
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = css(base); g.fillRect(0, 0, w, h);
    if (stripes) {
      const sw = w / stripes;
      for (let i = 0; i < stripes; i += 2) { g.fillStyle = 'rgba(255,255,230,0.07)'; g.fillRect(i * sw, 0, sw, h); }
    }
    for (let i = 0; i < 9000; i++) {
      const k = 0.75 + R() * 0.5;
      g.fillStyle = css(base, k);
      g.fillRect(R() * w, R() * h, 1 + R() * 2, 2 + R() * 4);
    }
  }, { repeat: [1, 1] });
}

// 窗内暖光 + 窗帘剪影（做 emissiveMap）
export function interiorTex(warm = '#ffcf8a', curtain = '#7a2f3a') {
  return canvasTex(128, 192, (g, w, h) => {
    const gr = g.createRadialGradient(w / 2, h * 0.55, 6, w / 2, h * 0.55, h * 0.7);
    gr.addColorStop(0, css(warm, 1.15)); gr.addColorStop(0.6, css(warm, 0.85)); gr.addColorStop(1, css(warm, 0.45));
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    // 窗帘
    for (const side of [0, 1]) {
      const x0 = side ? w * 0.74 : 0, x1 = side ? w : w * 0.26;
      for (let x = x0; x < x1; x += 4) {
        g.fillStyle = css(curtain, 0.55 + 0.35 * Math.abs(Math.sin(x * 0.45)));
        g.fillRect(x, 0, 4, h);
      }
    }
    // 窗帘绑带弧线
    g.fillStyle = css(curtain, 0.4);
    g.fillRect(0, 0, w, h * 0.07);
    // 室内家具剪影
    g.fillStyle = 'rgba(60,25,10,0.35)';
    g.fillRect(w * 0.3, h * 0.78, w * 0.4, h * 0.22);
    g.beginPath(); g.arc(w * 0.5, h * 0.62, w * 0.09, 0, Math.PI * 2); g.fill();
  });
}

// 招牌贴图
export function signTex(text, { bg = '#1d1f3a', fg = '#e9cf93', w = 1024, h = 150, font = 'Cormorant Garamond' } = {}) {
  return canvasTex(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.strokeStyle = fg; g.lineWidth = 5; g.strokeRect(12, 12, w - 24, h - 24);
    g.lineWidth = 1.5; g.strokeRect(22, 22, w - 44, h - 44);
    g.fillStyle = fg;
    g.font = `600 ${Math.round(h * 0.46)}px "${font}", Georgia, serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    if (g.letterSpacing !== undefined) g.letterSpacing = '6px';
    g.fillText(text, w / 2, h / 2 + 4);
  });
}

// 柔光圆点（粒子/月亮/光晕）
export function glowTex(inner = 0.15, soft = true) {
  return canvasTex(128, 128, (g, w) => {
    const gr = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(inner, 'rgba(255,255,255,0.95)');
    gr.addColorStop(soft ? 0.45 : inner + 0.05, 'rgba(255,255,255,0.25)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, w);
  });
}

// 水面法线贴图（可平铺）
export function waterNormalTex() {
  const N = 256, hgt = new Float32Array(N * N);
  const R = rng(21); const waves = [];
  for (let i = 0; i < 9; i++) waves.push([Math.floor(R() * 6) + 1, Math.floor(R() * 6) - 3, R() * 6.28, 0.3 + R()]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let v = 0;
    for (const [a, b, p, amp] of waves) v += Math.sin((x * a + y * b) / N * Math.PI * 2 + p) * amp;
    hgt[y * N + x] = v;
  }
  return canvasTex(N, N, (g) => {
    const img = g.createImageData(N, N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const l = hgt[y * N + ((x - 1 + N) % N)], r = hgt[y * N + ((x + 1) % N)];
      const d = hgt[((y - 1 + N) % N) * N + x], u = hgt[((y + 1) % N) * N + x];
      const nx = (l - r) * 0.5, ny = (d - u) * 0.5, nz = 1;
      const len = Math.hypot(nx, ny, nz); const i = (y * N + x) * 4;
      img.data[i] = (nx / len * 0.5 + 0.5) * 255; img.data[i + 1] = (ny / len * 0.5 + 0.5) * 255;
      img.data[i + 2] = (nz / len * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }, { repeat: [1, 1], srgb: false });
}

// ── 几何工具 ─────────────────────────────────────────────────
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3();
export function xf(g, p = [0, 0, 0], r = [0, 0, 0], s = 1) {
  _e.set(r[0], r[1], r[2]); _q.setFromEuler(_e);
  if (typeof s === 'number') _s.set(s, s, s); else _s.set(s[0], s[1], s[2]);
  _m.compose(_v.set(p[0], p[1], p[2]), _q, _s);
  g.applyMatrix4(_m); return g;
}
export function tint(g, color) {
  const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
function prep(g, withColor) {
  let ng = g.index ? g.toNonIndexed() : g;
  if (!ng.attributes.normal) ng.computeVertexNormals();
  if (!ng.attributes.uv) ng.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(ng.attributes.position.count * 2), 2));
  if (withColor && !ng.attributes.color) tint(ng, '#ffffff');
  for (const k of Object.keys(ng.attributes)) {
    if (!['position', 'normal', 'uv', ...(withColor ? ['color'] : [])].includes(k)) ng.deleteAttribute(k);
  }
  ng.morphAttributes = {};
  ng.clearGroups();
  return ng;
}
export function merge(geos, withColor = false) {
  return mergeGeometries(geos.map((g) => prep(g, withColor)), false);
}

// 世界单位 UV 的盒子（贴图不拉伸）
export function boxGeo(w, h, d) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv;
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) {
    const k = f * 4 + i; uv.setXY(k, uv.getX(k) * dims[f][0], uv.getY(k) * dims[f][1]);
  }
  return g;
}
export function cylGeo(rt, rb, h, seg = 16, open = false) {
  const g = new THREE.CylinderGeometry(rt, rb, h, seg, 1, open);
  const uv = g.attributes.uv, circ = Math.PI * (rt + rb);
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * circ, uv.getY(i) * h);
  return g;
}
export function remapUV(g) {
  g.computeBoundingBox(); const b = g.boundingBox, uv = g.attributes.uv, p = g.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) - b.min.x) / (b.max.x - b.min.x || 1), (p.getY(i) - b.min.y) / (b.max.y - b.min.y || 1));
  return g;
}
// 顶部向内收的盒子（四坡屋顶 / 曼莎屋顶）
export function frustumGeo(w, h, d, insetX, insetZ = insetX) {
  const g = boxGeo(w, h, d), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) > 0) {
      p.setX(i, Math.sign(p.getX(i)) * Math.max(0.001, w / 2 - insetX));
      p.setZ(i, Math.sign(p.getZ(i)) * Math.max(0.001, d / 2 - insetZ));
    }
  }
  g.computeVertexNormals(); return g;
}
// 三角棱柱（山墙 / 三角楣）宽 w，高 rise，深 d，底边在 y=0，居中
export function prismGeo(w, rise, d) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(0, rise); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
  g.translate(0, 0, -d / 2); return g;
}
// 拱形轮廓
export function archShape(w, h, arch = 'round', y0 = 0) {
  const s = new THREE.Shape(), hw = w / 2;
  if (arch === 'round') {
    const sh = Math.max(0, h - hw);
    s.moveTo(-hw, y0); s.lineTo(hw, y0); s.lineTo(hw, y0 + sh);
    s.absarc(0, y0 + sh, hw, 0, Math.PI, false); s.lineTo(-hw, y0);
  } else if (arch === 'segment') {
    const rise = w * 0.18, sh = h - rise, R = (hw * hw + rise * rise) / (2 * rise), cy = y0 + sh + rise - R;
    const a = Math.asin(hw / R);
    s.moveTo(-hw, y0); s.lineTo(hw, y0); s.lineTo(hw, y0 + sh);
    s.absarc(0, cy, R, Math.PI / 2 - a, Math.PI / 2 + a, false); s.lineTo(-hw, y0);
  } else if (arch === 'circle') {
    s.absarc(0, y0 + hw, hw, 0, Math.PI * 2, false);
  } else {
    s.moveTo(-hw, y0); s.lineTo(hw, y0); s.lineTo(hw, y0 + h); s.lineTo(-hw, y0 + h); s.lineTo(-hw, y0);
  }
  return s;
}
export function mesh(geo, mat, p, r, s, { cast = true, recv = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  if (p) m.position.set(p[0], p[1], p[2]);
  if (r) m.rotation.set(r[0], r[1], r[2]);
  if (s != null) typeof s === 'number' ? m.scale.setScalar(s) : m.scale.set(s[0], s[1], s[2]);
  m.castShadow = cast; m.receiveShadow = recv;
  return m;
}
// 两点之间的圆柱（树枝/栏杆）
const _up = new THREE.Vector3(0, 1, 0);
export function beam(a, b, r0, r1 = r0, mat, seg = 6) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
  const g = new THREE.CylinderGeometry(r1, r0, L, seg, 1);
  const m = new THREE.Mesh(g, mat);
  m.position.copy(A).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(_up, d.normalize());
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
export function beamGeo(a, b, r0, r1 = r0, seg = 5) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length();
  const g = new THREE.CylinderGeometry(r1, r0, L, seg, 1);
  const q = new THREE.Quaternion().setFromUnitVectors(_up, d.clone().normalize());
  g.applyQuaternion(q); const c = A.clone().addScaledVector(d, 0.5); g.translate(c.x, c.y, c.z);
  return g;
}

// 把一组静态 Mesh 按材质合并 —— 几百个零件 → 十几个 draw call
export function bake(root) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const buckets = new Map(), remove = [], rel = new THREE.Matrix4();
  root.traverse((o) => {
    if (o.isMesh && !o.isInstancedMesh && !o.userData.keep) {
      const g = o.geometry.clone();
      g.applyMatrix4(rel.multiplyMatrices(inv, o.matrixWorld));
      const key = o.material.uuid;
      if (!buckets.has(key)) buckets.set(key, { mat: o.material, geos: [], cast: false, recv: false });
      const b = buckets.get(key); b.geos.push(g); b.cast ||= o.castShadow; b.recv ||= o.receiveShadow;
      remove.push(o);
    }
  });
  remove.forEach((o) => o.parent.remove(o));
  for (const b of buckets.values()) {
    const m = new THREE.Mesh(merge(b.geos, !!b.mat.vertexColors), b.mat);
    m.castShadow = b.cast; m.receiveShadow = b.recv;
    root.add(m);
  }
  return root;
}

// ── 材质补丁：风吹摇摆 / 菲涅尔轮廓光 / 顶点色自发光 ───────────
export function patch(mat, { sway = 0, rim = null, rimPower = 2.5, rimAmt = 1, selfGlow = 0, baseGlow = 0 } = {}) {
  const rc = rim ? new THREE.Color(rim) : null;
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = U.time; sh.uniforms.uRim = U.rim; sh.uniforms.uFGlow = U.fglow;
    if (sway) {
      sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 ip = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
        #else
          vec3 ip = vec3(modelMatrix[3][0], modelMatrix[3][1], modelMatrix[3][2]);
        #endif
        float hh = max(position.y, 0.0);
        float sw = sin(uTime * 1.5 + ip.x * 0.9 + ip.z * 0.7) + 0.45 * sin(uTime * 2.6 + ip.z * 1.7);
        transformed.x += sw * ${sway.toFixed(4)} * hh * hh;
        transformed.z += cos(uTime * 1.2 + ip.x * 0.8) * ${(sway * 0.6).toFixed(4)} * hh * hh;`);
    }
    if (rc || selfGlow || baseGlow) {
      let inj = '#include <emissivemap_fragment>\n';
      if (rc) inj += `float fr = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), ${rimPower.toFixed(2)});
        totalEmissiveRadiance += vec3(${rc.r.toFixed(3)}, ${rc.g.toFixed(3)}, ${rc.b.toFixed(3)}) * fr * uRim * ${rimAmt.toFixed(3)};\n`;
      if (selfGlow) inj += `#ifdef USE_COLOR
        totalEmissiveRadiance += vColor.rgb * vColor.rgb * uFGlow * ${selfGlow.toFixed(3)};
        #endif\n`;
      if (baseGlow) inj += `#ifdef USE_COLOR
        totalEmissiveRadiance += vColor.rgb * ${baseGlow.toFixed(3)};
        #endif\n`;
      sh.fragmentShader = 'uniform float uRim;\nuniform float uFGlow;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', inj);
    }
  };
  mat.customProgramCacheKey = () => `pt_${sway}_${rim}_${rimPower}_${rimAmt}_${selfGlow}_${baseGlow}`;
  return mat;
}

export function flowerMat(opts = {}) {
  // Lambert：比 PBR 便宜得多，几千株花的主要开销在这里
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  return patch(m, { sway: 0.05, ...opts });
}

// ── 实例化散布 ───────────────────────────────────────────────
const _d = new THREE.Object3D(), _c = new THREE.Color();
export function instances(geo, mat, pts, { cast = false, recv = true } = {}) {
  const im = new THREE.InstancedMesh(geo, mat, Math.max(1, pts.length));
  const hasC = pts.some((p) => p.c);
  pts.forEach((p, i) => {
    _d.position.set(p.x, p.y ?? 0, p.z);
    _d.rotation.set(p.rx ?? 0, p.ry ?? 0, p.rz ?? 0);
    if (Array.isArray(p.s)) _d.scale.set(p.s[0], p.s[1], p.s[2]); else _d.scale.setScalar(p.s ?? 1);
    _d.updateMatrix(); im.setMatrixAt(i, _d.matrix);
    if (hasC) im.setColorAt(i, _c.set(p.c || '#ffffff'));
  });
  if (!pts.length) im.count = 0;
  im.instanceMatrix.needsUpdate = true;
  if (im.instanceColor) im.instanceColor.needsUpdate = true;
  im.castShadow = cast; im.receiveShadow = recv;
  return im;
}

// ── 花草几何（顶点色合并成单个几何，用于 InstancedMesh） ─────────
export function petalGeo(len, wid, { curl = 0.3, cup = 0.15, seg = 2, tip = 0.9, wseg = 2 } = {}) {
  const g = new THREE.PlaneGeometry(wid, len, wseg, seg);
  g.translate(0, len / 2, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i); const y = p.getY(i), t = y / len;
    x *= Math.pow(Math.sin(Math.PI * Math.min(1, t * tip + 0.08)), 0.8);
    const z = curl * t * t * len + cup * (x * x) / (wid * wid) * len;
    p.setXYZ(i, x, y, z);
  }
  g.computeVertexNormals(); return g;
}
// 低多边形茎：三棱管
function stemCurve(pts, r = 0.012, seg = 3) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  return new THREE.TubeGeometry(c, seg, r, 3, false);
}
// 一圈花瓣
function corolla(n, len, wid, open, color, o = {}) {
  const parts = [];
  for (let i = 0; i < n; i++) {
    const pg = petalGeo(len, wid, o);
    xf(pg, [0, 0, 0], [open, 0, 0]);
    xf(pg, [0, 0, 0], [0, (i / n) * Math.PI * 2 + (o.rot || 0), 0]);
    parts.push(tint(pg, color));
  }
  return parts;
}
export function leafGeo(len = 0.4, wid = 0.12, color = '#2f5a35', curl = 0.25, seg = 2) {
  return tint(petalGeo(len, wid, { curl, cup: 0.2, seg, tip: 0.95, wseg: 1 }), color);
}
function leafRosette(n, len, wid, color, tilt = 1.0, y = 0) {
  const parts = [];
  for (let i = 0; i < n; i++) {
    const l = leafGeo(len * (0.8 + (i % 3) * 0.12), wid, color, 0.35);
    xf(l, [0, y, 0], [tilt, (i / n) * Math.PI * 2 + i * 0.3, 0]);
    parts.push(l);
  }
  return parts;
}
const lowBall = (r, c, p, s = 1) => tint(xf(new THREE.OctahedronGeometry(r, 0), p, [0, 0, 0], s), c);

// 每种花都控制在几十~几百个三角形，适合上千实例
export const FLOWERS = {
  daisy(petal = '#f4f1ea', center = '#f2c84b') {
    const p = [];
    p.push(tint(stemCurve([[0, 0, 0], [0.02, 0.18, 0], [0, 0.34, 0.01]], 0.008, 2), '#3e6b3a'));
    corolla(8, 0.09, 0.04, 1.35, petal, { curl: -0.1, cup: 0, seg: 1, wseg: 1 }).forEach((g) => p.push(xf(g, [0, 0.34, 0])));
    p.push(lowBall(0.028, center, [0, 0.35, 0], [1, 0.5, 1]));
    p.push(...leafRosette(2, 0.12, 0.04, '#3f6d3c', 1.2));
    return merge(p, true);
  },
  cornflower(color = '#4d6be0') {
    const p = [];
    p.push(tint(stemCurve([[0, 0, 0], [-0.02, 0.25, 0.01], [0, 0.5, 0]], 0.01, 2), '#3d6a4a'));
    corolla(8, 0.11, 0.05, 1.1, color, { curl: 0.2, cup: 0.3, seg: 2, wseg: 1 }).forEach((g) => p.push(xf(g, [0, 0.5, 0])));
    corolla(5, 0.07, 0.045, 0.6, new THREE.Color(color).multiplyScalar(0.6), { curl: 0.1, seg: 1, wseg: 1, rot: 0.3 }).forEach((g) => p.push(xf(g, [0, 0.5, 0])));
    p.push(...leafRosette(2, 0.18, 0.04, '#365f44', 1.0));
    return merge(p, true);
  },
  starRed(color = '#c8202b') {
    const p = [];
    p.push(tint(stemCurve([[0, 0, 0], [0.02, 0.2, 0], [0, 0.38, 0]], 0.012, 2), '#3b5f36'));
    corolla(6, 0.16, 0.08, 1.25, color, { curl: -0.05, cup: 0.35, seg: 2 }).forEach((g) => p.push(xf(g, [0, 0.38, 0])));
    corolla(5, 0.11, 0.07, 0.95, new THREE.Color(color).multiplyScalar(1.1), { curl: 0.1, cup: 0.3, seg: 1, rot: 0.5 }).forEach((g) => p.push(xf(g, [0, 0.39, 0])));
    p.push(lowBall(0.025, '#f5d061', [0, 0.4, 0]));
    p.push(...leafRosette(4, 0.2, 0.07, '#2e5232', 1.1));
    return merge(p, true);
  },
  lily(color = '#173548') {
    const p = [];
    p.push(tint(stemCurve([[0, 0, 0], [0.03, 0.35, 0], [0.06, 0.62, 0.04], [0.1, 0.72, 0.1]], 0.016, 4), '#244a33'));
    const head = [];
    head.push(...corolla(6, 0.34, 0.15, 0.55, color, { curl: 0.55, cup: 0.25, seg: 3 }));
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      head.push(tint(beamGeo([0, 0, 0], [Math.cos(a) * 0.05, 0.22, Math.sin(a) * 0.05], 0.005, 0.005, 3), '#e7e2c6'));
      head.push(lowBall(0.016, '#f0e9cf', [Math.cos(a) * 0.05, 0.22, Math.sin(a) * 0.05]));
    }
    head.forEach((g) => { xf(g, [0, 0, 0], [0.75, 0, 0]); xf(g, [0.1, 0.72, 0.1]); p.push(g); });
    p.push(...leafRosette(4, 0.42, 0.1, '#244a33', 0.9));
    return merge(p, true);
  },
  bleedingHeart(color = '#f27fb0') {
    const p = [];
    const pts = [[0, 0, 0], [0.05, 0.55, 0], [0.3, 0.85, 0], [0.62, 0.8, 0], [0.82, 0.55, 0]];
    const curve = new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q)));
    p.push(tint(new THREE.TubeGeometry(curve, 8, 0.014, 3, false), '#2f4a2c'));
    const hs = new THREE.Shape();
    hs.moveTo(0, -0.5); hs.bezierCurveTo(0.6, 0.05, 0.45, 0.6, 0, 0.32); hs.bezierCurveTo(-0.45, 0.6, -0.6, 0.05, 0, -0.5);
    const heart = new THREE.ExtrudeGeometry(hs, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.1, bevelSize: 0.08, bevelSegments: 1, curveSegments: 4 });
    heart.translate(0, -0.45, -0.15);
    for (let i = 0; i < 6; i++) {
      const t = 0.42 + i * 0.1, q = curve.getPoint(t), s = 0.11 - i * 0.009;
      const h = tint(heart.clone(), color);
      xf(h, [q.x, q.y - s * 0.25, q.z], [0, 0.4 * i, 0], s);
      p.push(h);
      p.push(lowBall(s * 0.22, '#fbe8f0', [q.x, q.y - s * 1.32, q.z]));
    }
    p.push(...leafRosette(4, 0.36, 0.13, '#2d5a35', 1.0));
    return merge(p, true);
  },
  bell(color = '#f3d35c') {
    const p = [];
    const pts = [[0, 0, 0], [0.02, 0.5, 0], [0.08, 0.85, 0], [0.22, 0.95, 0]];
    p.push(tint(stemCurve(pts, 0.016, 4), '#355a2e'));
    const prof = [[0.21, -0.03], [0.17, 0.16], [0.15, 0.32], [0.1, 0.43], [0.02, 0.47]].map(([x, y]) => new THREE.Vector2(x, y));
    const bell = new THREE.LatheGeometry(prof, 9);
    const bp = bell.attributes.position;
    for (let i = 0; i < bp.count; i++) {
      const x = bp.getX(i), z = bp.getZ(i), y = bp.getY(i), a = Math.atan2(z, x), k = 1 + 0.13 * Math.cos(6 * a);
      bp.setXYZ(i, x * k, y + (y < 0.05 ? -0.06 * Math.max(0, Math.cos(6 * a)) : 0), z * k);
    }
    bell.computeVertexNormals();
    bell.translate(0, -0.47, 0);
    const b1 = tint(bell.clone(), color); xf(b1, [0.22, 0.95, 0], [0, 0, -0.2], 0.55); p.push(b1);
    const b2 = tint(bell.clone(), color); xf(b2, [0.05, 0.72, 0.06], [0.2, 0, 0.25], 0.42); p.push(b2);
    p.push(...leafRosette(4, 0.42, 0.07, '#3c6a33', 0.7));
    for (let i = 0; i < 2; i++) { const l = leafGeo(0.25, 0.05, '#3c6a33', 0.4); xf(l, [0.02, 0.35 + i * 0.18, 0], [0.9, i * 2.7, 0]); p.push(l); }
    return merge(p, true);
  },
  mushroom(color = '#7c55d0') {
    const p = [];
    p.push(tint(new THREE.CylinderGeometry(0.05, 0.07, 0.3, 6).translate(0, 0.15, 0), '#e8dfe8'));
    const cap = new THREE.SphereGeometry(0.2, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2);
    p.push(tint(xf(cap, [0, 0.28, 0], [0, 0, 0], [1, 0.6, 1]), color));
    for (let i = 0; i < 5; i++) { const a = i * 1.25; p.push(lowBall(0.025, '#e9d9ff', [Math.cos(a) * 0.12, 0.36, Math.sin(a) * 0.12])); }
    return merge(p, true);
  },
  starLily(color = '#e0479a') {
    const p = [];
    p.push(tint(stemCurve([[0, 0, 0], [0.02, 0.2, 0], [0, 0.42, 0]], 0.012, 2), '#2f5a33'));
    corolla(6, 0.17, 0.07, 1.0, color, { curl: 0.35, cup: 0.2, seg: 2, wseg: 1 }).forEach((g) => p.push(xf(g, [0, 0.42, 0])));
    p.push(...leafRosette(3, 0.25, 0.06, '#2f5a33', 0.8));
    return merge(p, true);
  },
  fern(color = '#2c5634') {
    const p = [];
    for (let i = 0; i < 6; i++) {
      const l = leafGeo(0.45 + (i % 3) * 0.08, 0.1, i % 2 ? color : new THREE.Color(color).multiplyScalar(1.2), 0.5);
      xf(l, [0, 0, 0], [0.75 + (i % 2) * 0.2, (i / 6) * Math.PI * 2, 0]); p.push(l);
    }
    return merge(p, true);
  },
  grass(color = '#3d6b3a') {
    const p = [];
    for (let i = 0; i < 5; i++) {
      const l = leafGeo(0.3 + (i % 3) * 0.08, 0.025, i % 2 ? color : new THREE.Color(color).multiplyScalar(1.25), 0.4, 1);
      xf(l, [0, 0, 0], [0.3 + (i % 3) * 0.12, (i / 5) * Math.PI * 2, 0]); p.push(l);
    }
    return merge(p, true);
  },
  rose(color = '#c41e3a') {
    const p = [];
    p.push(tint(stemCurve([[0, 0, 0], [0.02, 0.2, 0], [0, 0.42, 0]], 0.012, 2), '#2c4d2a'));
    const head = [];
    head.push(tint(xf(new THREE.IcosahedronGeometry(0.045, 0), [0, 0.03, 0], [0, 0, 0], [1, 1.2, 1]), new THREE.Color(color).multiplyScalar(0.8)));
    head.push(...corolla(5, 0.09, 0.08, 0.5, color, { curl: 0.15, cup: 0.6, seg: 1 }));
    head.push(...corolla(6, 0.1, 0.08, 1.05, new THREE.Color(color).multiplyScalar(0.9), { curl: 0.3, cup: 0.4, seg: 1, rot: 0.4 }));
    head.forEach((g) => p.push(xf(g, [0, 0.42, 0])));
    for (let i = 0; i < 3; i++) { const l = leafGeo(0.11, 0.06, '#2f5530', 0.2, 1); xf(l, [0, 0.12 + i * 0.09, 0], [1.0, i * 2.1, 0]); p.push(l); }
    return merge(p, true);
  },
  tulip(color = '#e23d4f') {
    const p = [];
    p.push(tint(stemCurve([[0, 0, 0], [0.01, 0.2, 0], [0, 0.4, 0]], 0.012, 2), '#3e6b3a'));
    corolla(6, 0.13, 0.08, 0.18, color, { curl: -0.05, cup: 0.7, seg: 2, rot: 0 }).forEach((g) => p.push(xf(g, [0, 0.38, 0])));
    p.push(...leafRosette(2, 0.25, 0.07, '#4b7a45', 0.4));
    return merge(p, true);
  },
  lavender(color = '#8a6fd1') {
    const p = [];
    for (let s = 0; s < 3; s++) {
      const a = (s / 3) * Math.PI * 2 + 0.3, lean = 0.1 + s * 0.02, hh = 0.48 + s * 0.04;
      const top = [Math.cos(a) * lean, hh, Math.sin(a) * lean];
      p.push(tint(beamGeo([0, 0, 0], top, 0.007, 0.006, 3), '#5f7a5c'));
      p.push(tint(beamGeo([top[0] * 0.6, top[1] * 0.6, top[2] * 0.6], [top[0] * 1.1, top[1] * 1.1, top[2] * 1.1], 0.032, 0.01, 4), color));
    }
    return merge(p, true);
  },
  hydrangea(color = '#7f8de0') {
    const p = [];
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1, c = [Math.cos(a) * 0.12, 0.32 + i * 0.03, Math.sin(a) * 0.12];
      p.push(tint(beamGeo([0, 0, 0], c, 0.01, 0.01, 3), '#3a5f3a'));
      p.push(tint(xf(new THREE.IcosahedronGeometry(0.11, 0), c), new THREE.Color(color).offsetHSL(i * 0.03, 0, 0)));
    }
    p.push(...leafRosette(5, 0.2, 0.1, '#2f5530', 1.0, 0.05));
    return merge(p, true);
  },
  lotus(color = '#f6d6e4') {
    const p = [];
    corolla(8, 0.09, 0.05, 0.9, color, { curl: 0.2, cup: 0.4, seg: 2 }).forEach((g) => p.push(g));
    corolla(6, 0.07, 0.045, 0.45, '#ffffff', { curl: 0.1, cup: 0.4, seg: 2, rot: 0.4 }).forEach((g) => p.push(g));
    p.push(lowBall(0.02, '#f4cf4f', [0, 0.03, 0]));
    return merge(p, true);
  },
  // —— 花束系列（洋牡丹 / 飞燕草 / 鸡冠花 / 巧克力波斯菊 / 铁线莲 / 百子莲 / 黄绿枝叶）——
  ranunculus(color = '#f0866a') {
    const p = [], c = new THREE.Color(color);
    p.push(tint(stemCurve([[0, 0, 0], [0.02, 0.2, 0], [0, 0.4, 0.01]], 0.011, 2), '#4f7a3e'));
    const head = [];
    head.push(tint(xf(new THREE.IcosahedronGeometry(0.04, 0), [0, 0.035, 0]), c.clone().multiplyScalar(0.72).offsetHSL(0.02, 0, 0)));
    head.push(...corolla(5, 0.06, 0.07, 0.25, c.clone().multiplyScalar(0.88), { curl: 0.3, cup: 0.7, seg: 1, wseg: 1 }));
    head.push(...corolla(7, 0.085, 0.08, 0.7, c, { curl: 0.25, cup: 0.6, seg: 1, wseg: 1, rot: 0.3 }));
    head.push(...corolla(8, 0.1, 0.085, 1.15, c.clone().offsetHSL(0, -0.05, 0.06), { curl: 0.2, cup: 0.45, seg: 1, wseg: 1, rot: 0.15 }));
    head.forEach((g) => p.push(xf(g, [0, 0.4, 0])));
    for (let i = 0; i < 2; i++) { const l = leafGeo(0.13, 0.05, '#5a8a45', 0.25, 1); xf(l, [0, 0.1 + i * 0.1, 0], [1.0, i * 2.6, 0]); p.push(l); }
    return merge(p, true);
  },
  delphinium(color = '#3d5ee0') {
    const p = [], c = new THREE.Color(color);
    p.push(tint(stemCurve([[0, 0, 0], [0.015, 0.35, 0], [0, 0.78, 0.01]], 0.012, 2), '#4c7a40'));
    for (let i = 0; i < 9; i++) {
      const t = i / 8, a = i * 2.4, r = 0.055 * (1 - t * 0.6), y = 0.36 + t * 0.44;
      const col = c.clone().offsetHSL(0, 0, t * 0.12 - 0.02);
      p.push(tint(xf(new THREE.OctahedronGeometry(0.034 * (1 - t * 0.45), 0), [Math.cos(a) * r, y, Math.sin(a) * r], [0, a, 0.4], [1.25, 0.55, 1.25]), col));
    }
    p.push(...leafRosette(2, 0.18, 0.07, '#4a7a3e', 1.15));
    return merge(p, true);
  },
  celosia(color = '#9c1b36') {
    const p = [];
    p.push(tint(beamGeo([0, 0, 0], [0, 0.3, 0], 0.016, 0.014, 3), '#5f7a3a'));
    const g = new THREE.IcosahedronGeometry(0.1, 1), pp = g.attributes.position;
    for (let i = 0; i < pp.count; i++) {
      const x = pp.getX(i), y = pp.getY(i), z = pp.getZ(i);
      const k = 1 + 0.22 * Math.sin(x * 60 + y * 31) * Math.cos(z * 47 - y * 23);
      pp.setXYZ(i, x * k * 1.35, y * k * 0.85 + Math.abs(x) * 0.5, z * k * 0.55);
    }
    g.computeVertexNormals();
    p.push(tint(xf(g, [0, 0.36, 0]), color));
    p.push(...leafRosette(3, 0.2, 0.08, '#4d6e35', 0.9));
    return merge(p, true);
  },
  cosmos(color = '#3e1019') {
    const p = [];
    p.push(tint(stemCurve([[0, 0, 0], [0.03, 0.3, 0.01], [0.01, 0.62, 0]], 0.006, 3), '#557a40'));
    corolla(8, 0.075, 0.045, 1.45, color, { curl: -0.05, cup: 0.1, seg: 1, wseg: 1 }).forEach((g) => p.push(xf(g, [0.01, 0.62, 0])));
    p.push(lowBall(0.022, '#2a0a10', [0.01, 0.625, 0], [1, 0.6, 1]));
    for (let i = 0; i < 2; i++) { const l = leafGeo(0.14, 0.02, '#5a8445', 0.3, 1); xf(l, [0, 0.12 + i * 0.12, 0], [0.9, i * 2.9, 0]); p.push(l); }
    return merge(p, true);
  },
  clematis(color = '#7d63c8') {
    const p = [];
    p.push(tint(stemCurve([[0, 0, 0], [-0.03, 0.3, 0.02], [0.02, 0.6, 0]], 0.007, 3), '#4f7440'));
    corolla(5, 0.13, 0.07, 1.25, color, { curl: 0.25, cup: 0.25, seg: 2, wseg: 1, tip: 0.85 }).forEach((g) => p.push(xf(g, [0.02, 0.6, 0])));
    p.push(lowBall(0.026, '#f2e6b4', [0.02, 0.61, 0], [1, 0.8, 1]));
    for (let i = 0; i < 2; i++) { const l = leafGeo(0.12, 0.05, '#4f7440', 0.3, 1); xf(l, [0, 0.18 + i * 0.16, 0], [1.0, i * 3.0, 0]); p.push(l); }
    return merge(p, true);
  },
  agapanthus(color = '#f6f4ec') {
    const p = [];
    p.push(tint(stemCurve([[0, 0, 0], [0.01, 0.35, 0], [0, 0.7, 0]], 0.008, 3), '#5f8a48'));
    for (let i = 0; i < 9; i++) {
      const a = i * 2.39, tilt = 0.35 + (i % 3) * 0.35;
      const f = tint(petalGeo(0.11, 0.025, { curl: -0.2, cup: 0.4, seg: 1, wseg: 1 }), i % 4 ? color : '#e8f0d8');
      xf(f, [0, 0, 0], [tilt, a, 0]); xf(f, [0, 0.7, 0]); p.push(f);
    }
    p.push(...leafRosette(4, 0.32, 0.035, '#4f7a3e', 0.6));
    return merge(p, true);
  },
  mound(color = '#f6c9d1') {
    // 紧簇的一团花：小花集中在上半球、朝上朝外，带对比色花心；底下是同色系团块和几片叶（约 190 个三角形）
    const p = [], c = new THREE.Color(color), up = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
    const hsl = {}; c.getHSL(hsl);
    const eye = hsl.l > 0.82 ? new THREE.Color('#f2c94c') : hsl.h > 0.55 && hsl.h < 0.75 ? new THREE.Color('#ffffff') : c.clone().multiplyScalar(0.55);
    p.push(tint(xf(new THREE.IcosahedronGeometry(0.16, 0), [0, 0.1, 0], [0, 0.4, 0], [1.12, 0.7, 1.12]), c.clone().multiplyScalar(0.86)));
    for (let i = 0; i < 5; i++) { const l = leafGeo(0.17, 0.07, '#4f7f3e', 0.3, 1); xf(l, [0, 0.02, 0], [1.3, (i / 5) * Math.PI * 2 + 0.3, 0]); p.push(l); }
    const flower = (r) => {
      const s = new THREE.Shape();
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, rr = i % 2 ? r * 0.55 : r; i ? s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : s.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
      return new THREE.ShapeGeometry(s, 1);
    };
    const N = 11;
    for (let i = 0; i < N; i++) {
      const t = (i + 0.5) / N, phi = Math.acos(1 - t * 0.62), th = i * 2.399;
      up.set(Math.sin(phi) * Math.cos(th), Math.cos(phi), Math.sin(phi) * Math.sin(th));
      const r = 0.07 + (i % 3) * 0.01, g = flower(r), d = new THREE.CircleGeometry(r * 0.3, 5);
      d.translate(0, 0, 0.006);
      const look = up.clone().lerp(Y, 0.35).normalize();
      for (const gg of [g, d]) { gg.lookAt(look); gg.translate(up.x * 0.17, 0.1 + up.y * 0.12, up.z * 0.17); }
      p.push(tint(g, c.clone().offsetHSL(0, 0, (((i * 7) % 5) - 1) * 0.022)), tint(d, eye));
    }
    return merge(p, true);
  },
  plume(color = '#bfcf3a') {
    // 黄绿色羽状配叶：每枝两侧交错排着扁平的小叶片
    const p = [], c = new THREE.Color(color);
    for (let sp = 0; sp < 3; sp++) {
      const a = (sp / 3) * Math.PI * 2 + sp * 0.4, lean = 0.16 + (sp % 2) * 0.12, h = 0.55 + (sp % 3) * 0.12;
      const top = new THREE.Vector3(Math.cos(a) * lean, h, Math.sin(a) * lean), dir = top.clone().normalize();
      p.push(tint(beamGeo([0, 0, 0], top.toArray(), 0.006, 0.004, 3), c.clone().multiplyScalar(0.7)));
      for (let k = 0; k < 7; k++) {
        const t = 0.3 + k * 0.1, side = k % 2 ? 1 : -1, len = 0.11 * (1.15 - t * 0.6);
        const g = petalGeo(len, 0.032, { curl: 0.1, cup: 0.1, seg: 1, wseg: 1 });
        xf(g, [0, 0, 0], [0, 0, side * 0.95]);                       // 向两侧张开
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
        g.applyQuaternion(q); g.rotateY(0); g.translate(top.x * t, top.y * t, top.z * t);
        p.push(tint(g, c.clone().offsetHSL((k % 3) * 0.012, 0, (k % 2) * 0.05)));
      }
      const tip = petalGeo(0.1, 0.03, { curl: 0.1, seg: 1, wseg: 1 });
      tip.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir)); tip.translate(top.x * 0.98, top.y * 0.98, top.z * 0.98);
      p.push(tint(tip, c));
    }
    return merge(p, true);
  },
};

// 五瓣小花（果树花 / 爬藤花），10 个三角形
export function blossomGeo(color = '#f6e4ea') {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, r = i % 2 ? 0.55 : 1; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  return merge([tint(new THREE.ShapeGeometry(s, 1), color)], true);
}

// ── 树 ───────────────────────────────────────────────────────
// 递归枝干，返回 { group(树干Mesh), tips: Vector3[] }
export function branchTree({ height = 3, spread = 1.4, depth = 4, barkMat, seed = 1, trunkR = 0.13 }) {
  const R = rng(seed), geos = [], tips = [];
  function grow(a, dir, len, r, d) {
    const b = a.clone().addScaledVector(dir, len);
    geos.push(beamGeo(a.toArray(), b.toArray(), r, r * 0.68, 5));
    if (d === 0) { tips.push(b); return; }
    const n = d > 2 ? 2 : 3;
    for (let i = 0; i < n; i++) {
      const nd = dir.clone();
      nd.x += (R() - 0.5) * spread; nd.z += (R() - 0.5) * spread; nd.y += 0.25 + R() * 0.3;
      nd.normalize();
      grow(b, nd, len * (0.62 + R() * 0.2), r * 0.66, d - 1);
    }
    if (d < 3) tips.push(b.clone().lerp(a, 0.4));
  }
  grow(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1, 0), height * 0.38, trunkR, depth);
  const m = new THREE.Mesh(merge(geos), barkMat); m.castShadow = true; m.receiveShadow = true;
  return { mesh: m, tips };
}

// ── 喷泉粒子（GPU 抛物线，无 CPU 开销） ──────────────────────
// emitters: [{ p:[x,y,z], v:[vx,vy,vz], spread, count, floor }]
export function fountain({ emitters, life = 1.6, gravity = 4.2, size = 0.07, color = '#d9f3ff' }) {
  const total = emitters.reduce((s, e) => s + e.count, 0);
  const pos = new Float32Array(total * 3), vel = new Float32Array(total * 3), seed = new Float32Array(total), floor = new Float32Array(total);
  const R = rng(99); let k = 0;
  for (const e of emitters) {
    for (let i = 0; i < e.count; i++, k++) {
      pos.set(e.p, k * 3);
      const sp = e.spread ?? 0.1;
      vel[k * 3] = e.v[0] + (R() - 0.5) * sp; vel[k * 3 + 1] = e.v[1] * (0.9 + R() * 0.15); vel[k * 3 + 2] = e.v[2] + (R() - 0.5) * sp;
      seed[k] = R(); floor[k] = e.floor ?? (e.p[1] - 0.05);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aVel', new THREE.BufferAttribute(vel, 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  g.setAttribute('aFloor', new THREE.BufferAttribute(floor, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: U.time, uBright: U.fountain, uLife: { value: life }, uG: { value: gravity }, uSize: { value: size }, uColor: { value: new THREE.Color(color) }, uPR: { value: Math.min(devicePixelRatio, 1.75) } },
    vertexShader: `
      attribute vec3 aVel; attribute float aSeed; attribute float aFloor;
      uniform float uTime, uLife, uG, uSize, uPR; varying float vA;
      void main(){
        float t = fract(uTime / uLife + aSeed) * uLife;
        vec3 p = position + aVel * t + vec3(0.0, -0.5 * uG * t * t, 0.0);
        vA = smoothstep(0.0, 0.08, t) * (1.0 - smoothstep(uLife * 0.7, uLife, t));
        if (p.y < aFloor) vA = 0.0;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = uSize * uPR * 520.0 / -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uBright; varying float vA;
      void main(){
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d) * vA;
        if (a < 0.01) discard;
        gl_FragColor = vec4(uColor * uBright, a * 0.55);
      }`,
  });
  const pts = new THREE.Points(g, mat);
  pts.frustumCulled = false;
  return pts;
}
