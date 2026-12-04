// ─────────────────────────────────────────────────────────────
//  Château de Lumière —— 花束配色的童话城堡庄园
//  配色取自两束花：钴蓝飞燕草 · 珊瑚/腮红/蜜桃洋牡丹 · 奶油黄郁金香 · 白绣球
//  深红鸡冠花 · 巧克力波斯菊 · 紫铁线莲 · 白百子莲 · 黄绿配叶 · 奶白包装纸
//  不对称布局：高低错落的尖顶塔楼、偏心喷泉广场、旋转木马、天鹅湖、山丘爱神亭
// ─────────────────────────────────────────────────────────────
import { createExperience } from '../shared/engine.js';
import * as K from '../shared/kit.js';
import * as B from '../shared/build-helpers.js';
const { THREE } = K;
const { DEG } = B;

const FLEUR = `<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round"><path d="M16 3c-3 3.5-3.4 8.2 0 13 3.4-4.8 3-9.5 0-13z"/><path d="M15 16c-2.2-5-7.5-6.5-10-3.6-2 2.3-.6 6 2.6 5.6 1.8-.2 2.4-2 1.4-3"/><path d="M17 16c2.2-5 7.5-6.5 10-3.6 2 2.3.6 6-2.6 5.6-1.8-.2-2.4-2-1.4-3"/><path d="M10 18.5h12M11.5 21h9"/><path d="M16 21v4c0 2-1.5 3.5-3 4M16 25c0 2 1.5 3.5 3 4"/></svg>`;

// ── 花束色板 ──
const P = {
  delph: '#3d5ee0', delphDeep: '#2a3fae', delphPale: '#9fb4f6',
  clematis: '#7d63c8', lilac: '#c4aee8',
  blush: '#f6c9d1', orchid: '#f3b6cb',
  coral: '#f0866a', apricot: '#f6a879', peach: '#f9c6a6',
  magenta: '#d24e8c', butter: '#f5d33f',
  celosia: '#9c1b36', cosmos: '#3e1019',
  white: '#f6f4ee', cream: '#f5ecdc',
  chartreuse: '#bfcf3a', lime: '#d3d64a',
};

// ── 岛屿轮廓 ──
const RX = 17, RZ = 12.5;
function contour(a) {
  const c = Math.cos(a), s = Math.sin(a);
  return (RX * RZ) / Math.sqrt((RZ * c) ** 2 + (RX * s) ** 2) * (1 + 0.018 * Math.sin(5 * a + 1) + 0.01 * Math.sin(11 * a + 2));
}
const polar = (deg, f) => { const a = deg * DEG, r = contour(a) * f; return [Math.cos(a) * r, Math.sin(a) * r]; };

// ── 关键坐标（刻意不对称） ──
const FC = { x: -3.0, z: 1.7 }, FR = 3.2;                       // 喷泉广场
const CC = { x: 5.7, z: 3.7 }, CR = 3.0;                        // 旋转木马广场
const PD = { x: -9.8, z: 5.9, rx: 3.0, rz: 1.85, rot: -0.3 };   // 天鹅湖
const KN = { x: 12.0, z: -0.5, r: 3.6, top: 2.15, h: 1.15 };    // 爱神亭山丘
const OC = { x: -12.7, z: -0.9, ry: -0.26 };                    // 玻璃温室
const TER_H = 1.0, TER2_H = 0.5;                                // 两级露台
const STAIR_X = -1.3;                                            // 主台阶（偏左）
const GATE_A = 72;                                               // 大门所在角度（偏右）

// ── 镜头语言 ──
// 骑木马第一视角：机位绑在外圈第一匹白马的鞍上，与场景里木马的旋转 / 起伏公式完全一致
// 每次上马时，挑外圈 8 匹里此刻视线最正对城堡的那一匹 → 第一幕先看到城堡，再依次转到喷泉、天鹅湖、大门
const RIDE = { r: 1.55, speed: 0.42, n: 8, sel: 0, lastK: 2 };
const rideLook = (th) => { const c = Math.cos(th), s = Math.sin(th), dx = -s * 0.62 + c * 0.78, dz = -c * 0.62 - s * 0.78, L = Math.hypot(dx, dz); return [dx / L, dz / L]; };
function ridePose(k, t) {
  if (k < RIDE.lastK - 0.5 || k === 0) {
    let best = -2;
    for (let i = 0; i < RIDE.n; i++) {
      const th = t * RIDE.speed + (i / RIDE.n) * Math.PI * 2, x = CC.x + RIDE.r * Math.cos(th), z = CC.z - RIDE.r * Math.sin(th);
      const [lx, lz] = rideLook(th), tx = -0.8 - x, tz = -6.4 - z, tl = Math.hypot(tx, tz), d = (lx * tx + lz * tz) / tl;
      if (d > best) { best = d; RIDE.sel = i; }
    }
  }
  RIDE.lastK = k;
  const i = RIDE.sel, th = t * RIDE.speed + (i / RIDE.n) * Math.PI * 2, c = Math.cos(th), s = Math.sin(th);
  const x = CC.x + RIDE.r * c, z = CC.z - RIDE.r * s;
  const y = 0.26 + 0.42 + Math.sin(t * 2.3 + i * 1.7 + RIDE.r) * 0.12 + 0.7 * 1.15 + 0.4;
  const [dx, dz] = rideLook(th);
  return { p: [x, y, z], t: [x + dx * 6, y - 0.75, z + dz * 6] };
}
// 夕阳金色时刻：暖金大太阳 + 更强的光晕（只在漫游镜头里用）
const GOLDEN = { celestDir: [-64.5, 11], celest: '#ffd27e', celestSize: 92, celestA: 1, celestSun: 1, skyBot: '#ffc27e', skyMid: '#e88fa6' };
const RIDE_SHOT = { preset: 'sunset', state: GOLDEN, dur: 14, fov: 62, pose: ridePose };
const TOUR = [
  { name: '夕阳城堡', preset: 'sunset', state: GOLDEN, dur: 8, fov: 36, cam: [[15.2, 7.6, 11.0], [13.0, 6.6, 9.0]], look: [[-1.0, 5.2, -6.4], [-0.8, 5.5, -6.6]] },
  { name: '屋顶推进', preset: 'sunset', state: GOLDEN, dur: 14, cam: [[-7.9, 7.3, -8.6], [-6.3, 8.3, -6.2], [-6.2, 11.0, 1.0], [-13.5, 14.0, 14.5]], look: [[3.0, 0.5, 3.5], [3.0, 0.4, 3.2], [1.5, 0.5, 2.5], [-1.2, 3.0, -1.6]] },
  { name: '喷泉', preset: 'sunset', state: GOLDEN, dur: 8, cam: [[-2.6, 6.8, 7.0], [-1.2, 3.3, 5.4]], look: [[-3.0, 0.6, 1.7], [-3.0, 1.3, 1.6]] },
  { name: '玫瑰拱廊', preset: 'sunset', state: GOLDEN, dur: 9, fov: 46, cam: [[5.86, 1.02, 1.1], [5.95, 1.02, 0.3], [6.06, 1.04, -0.45]], look: [[6.2, 1.0, -2.6], [6.4, 1.1, -3.9], [6.6, 1.5, -6.0]] },
  { name: '天鹅湖', preset: 'sunset', state: GOLDEN, dur: 8, cam: [[-4.2, 2.3, 10.2], [-6.2, 2.0, 10.7]], look: [[-9.4, 0.4, 6.0], [-10.6, 0.4, 5.6]] },
  { name: '二楼阳台远眺', preset: 'sunset', state: GOLDEN, dur: 10, fov: 54, cam: [[-1.3, 3.6, -4.68], [-1.3, 3.62, -4.64]], look: [[3.8, -1.2, 5.2], [-6.2, -1.3, 5.6]] },
  { ...RIDE_SHOT, name: '骑木马', dur: 12 },
  { name: '舞会全景', preset: 'gala', dur: 12, cam: [[8.0, 19.5, 36.0], [-3.6, 23.0, 39.5], [-14.0, 20.5, 34.0]], look: [[-2.6, 2.6, -1.4], [-2.6, 2.6, -1.4]] },
];

createExperience({
  brand: { name: 'Maison Miniature', icon: FLEUR },
  hero: { eyebrow: 'INSPIRED BY DELIANE', line1: 'Château', line2: 'de Lumière' },
  credit: '灵感来源于 Deliane。配色取自两束花（钴蓝飞燕草、珊瑚与腮红洋牡丹、奶油黄郁金香、白绣球、深红鸡冠花、巧克力波斯菊、紫铁线莲、黄绿配叶），城堡轮廓参考童话城堡的尖顶塔楼。全部模型由代码程序化生成。',
  loadingText: '正在扎花束…',
  presetOrder: [
    { id: 'dark', label: '暗景', icon: 'moon' },
    { id: 'day', label: '白天', icon: 'sun' },
    { id: 'sunset', label: '夕阳', icon: 'sunset' },
    { id: 'gala', label: '舞会', icon: 'gala', base: 'dark' },
  ],
  presets: {
    dark: { skyTop: '#05040f', skyMid: '#0e0b24', skyBot: '#1c1638', hemiSky: '#6a5fae', win: 1.35, celestDir: [-14, -7.4] },
    day: { uiLight: true, sunI: 2.2, hemi: 0.9, env: 0.45, exposure: 0.9, win: 0.55, skyTop: '#7aa6dc', skyMid: '#b7cdea', skyBot: '#f1e6ec', hillNear: '#5a9550', hillFar: '#86b08c', hillFar2: '#b0c8bc' },
    sunset: { skyTop: '#4f3c80', skyMid: '#cf88a8', skyBot: '#ffcb94', sun: '#ffb47a', sunI: 2.1, hemiSky: '#ffcfb0', win: 1.0, celest: '#ffd9a0', celestSize: 80, celestDir: [-64.5, 11], hillNear: '#523558', hillFar: '#7e5076', hillFar2: '#a4728c' },
    gala: {
      skyTop: '#07041c', skyMid: '#140a32', skyBot: '#28154a', fog: '#160c2a',
      hemiSky: '#7a62b8', hemi: 0.45, sunI: 0.45, win: 1.3, lamp: 1.2, water: 0.9,
      bloom: 0.7, bloomT: 0.8, rim: 0.85, fglow: 0.35, firefly: 1.2, fireworks: 1,
      hillNear: '#0e0a1c', hillFar: '#150e28', hillFar2: '#1b1230', celestA: 0.6, celestDir: [-14, -7.4],
    },
  },
  defaultPreset: 'dark',
  // palette 只是每个机位对应的撞色组设计备注，不在画面上显示
  hotspots: [
    { id: 'all', label: '全景', icon: 'peak', pos: [-3.6, 23.0, 39.5], target: [-2.6, 2.6, -1.4] },
    { id: 'castle', label: '城堡', icon: 'castle', pos: [13.0, 6.6, 9.0], target: [-0.8, 5.5, -6.6], palette: { name: '粉紫屋顶 × 黄绿配叶 × 奶油黄', colors: ['#c27acb', P.chartreuse, P.butter] } },
    { id: 'roof', label: '屋顶远眺', icon: 'view', pos: [-20.36, 10.6, -5.54], target: [0.91, 1.0, -0.6], fov: 34 },
    { id: 'tower', label: '塔楼远眺', icon: 'tower', pos: [-1.3, 3.6, -4.68], target: [-1.2, -0.9, 6.0], fov: 58 },
    { id: 'carousel', label: '旋转木马', icon: 'carousel', pos: [0.9, 2.6, 7.9], target: [5.5, 1.9, 3.4], palette: { name: '纯白浮雕 × 钴蓝飞燕草 × 奶油黄', colors: ['#fbf8f2', P.delph, P.butter] } },
    { id: 'ride', label: '骑木马', icon: 'carousel', pos: [0.4, 3.6, 10.2], target: [5.7, 1.9, 3.7], tour: [RIDE_SHOT] },
    { id: 'fountain', label: '喷泉', icon: 'fountain', pos: [0.8, 3.6, 7.2], target: [-3.0, 1.1, 1.7], palette: { name: '蔷薇粉 × 嫩叶绿 × 纯白喷泉', colors: ['#f27fb0', '#8cc63f', '#ffffff'] } },
    { id: 'tea', label: '花园茶歇', icon: 'tea', pos: [1.2, 3.4, 11.9], target: [-2.5, 0.5, 7.6], palette: { name: '腮红桌布 × 铁线莲紫 × 奶油黄', colors: [P.blush, P.clematis, P.butter] } },
    { id: 'pond', label: '天鹅湖', icon: 'swan', pos: [-4.6, 2.8, 10.4], target: [-9.8, 0.3, 5.9], palette: { name: '铁线莲紫 × 郁金香奶黄', colors: [P.clematis, P.butter, '#ffffff'] } },
    { id: 'temple', label: '爱神亭', icon: 'temple', pos: [9.6, 4.4, 7.6], target: [12.0, 2.0, -0.4], palette: { name: '玫红洋牡丹 × 黄绿配叶 × 巧克力波斯菊', colors: [P.magenta, P.chartreuse, P.cosmos] } },
    { id: 'orangery', label: '温室', icon: 'glass', pos: [-5.7, 3.8, 4.6], target: [-12.6, 1.0, -0.8], palette: { name: '钴蓝飞燕草 × 杏橙洋牡丹', colors: [P.delph, P.apricot, '#f39a1e'] } },
    { id: 'arbor', label: '玫瑰拱廊', icon: 'rose', pos: [1.8, 3.0, 0.9], target: [6.3, 0.8, -2.3], palette: { name: '蔷薇粉白 × 纯白拱门 × 钴蓝飞燕草', colors: ['#f4a0bf', '#ffffff', P.delph] } },
  ],
  tour: TOUR,
  terrain: { style: 'cypress', seed: 8 },
  fireflies: { rx: 16, rz: 11.5, count: 160, color: '#ffe6b8' },
  shadowExtent: 19,
  maxDistance: 70,
  audio: { scale: [523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5], tempo: 0.36, waltz: true },
  build,
});

async function build(ctx, progress) {
  const { scene } = ctx;
  const R = K.rng(2412);
  const std = (o) => new THREE.MeshStandardMaterial(o);

  // ── 材质（全部取自花束色板） ──
  const M = {
    wall: std({ map: K.blockTex('#f7d0d7', { cols: 2, rows: 4, mortar: '#e6b4bd', jitter: 0.03 }), roughness: 0.8 }),      // 浅樱花粉
    wallRose: std({ map: K.blockTex('#efb9c2', { cols: 2, rows: 3, mortar: '#d1979f', jitter: 0.05 }), roughness: 0.85 }), // 柔粉石材
    paving: std({ map: K.blockTex('#efe5d6', { cols: 3, rows: 3, mortar: '#cfc1ab', jitter: 0.05 }), roughness: 0.9 }),
    trim: std({ color: '#fdf8f5', roughness: 0.55 }),
    marble: std({ color: '#f7f2ec', roughness: 0.35, metalness: 0.02 }),
    roof: std({ map: K.shingleTex('#c27acb'), roughness: 0.55 }),     // 粉紫
    roof2: std({ map: K.shingleTex('#a66fc4'), roughness: 0.55 }),    // 偏紫
    roof3: std({ map: K.shingleTex('#d487cb'), roughness: 0.55 }),    // 偏粉
    gold: std({ color: '#e6b85e', roughness: 0.26, metalness: 1, emissive: '#3a2604', emissiveIntensity: 0.4 }),
    iron: std({ color: '#283372', roughness: 0.38, metalness: 0.55 }), // 钴蓝铁艺
    door: std({ color: P.delphDeep, roughness: 0.4, metalness: 0.15 }),
    coral: std({ color: P.coral, roughness: 0.6 }),
    delph: std({ color: P.delph, roughness: 0.5 }),
    blush: std({ color: P.blush, roughness: 0.6 }),
    butter: std({ color: P.butter, roughness: 0.55 }),
    gravel: std({ map: gravelTex(), roughness: 1 }),
    lawn: std({ map: K.grassTex('#5c9143', { stripes: 14 }), roughness: 0.95 }),
    soil: std({ map: K.grassTex('#3b6431'), roughness: 1 }),   // 花床下的深绿地被，不露土
    earth: std({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }),
    hedge: std({ color: '#ffffff', roughness: 0.9 }),
    leaf: std({ color: '#4f8540', roughness: 0.9, flatShading: true }),
    leafDeep: std({ color: '#2f5c33', roughness: 0.9, flatShading: true }),
    leafLime: std({ color: '#b3c63c', roughness: 0.85, flatShading: true }),
    leafBlush: std({ color: '#f2bccb', roughness: 0.8, flatShading: true }),
    leafLilac: std({ color: '#b9a2e2', roughness: 0.8, flatShading: true }),
    bark: std({ color: '#5a4436', roughness: 0.95 }),
    terracotta: std({ color: '#c97a5a', roughness: 0.8 }),
    orange: std({ color: '#f39a1e', roughness: 0.5, emissive: '#5a2a00', emissiveIntensity: 0.3 }),
    lemon: std({ color: P.butter, roughness: 0.5, emissive: '#4a3a00', emissiveIntensity: 0.3 }),
    swan: std({ color: '#fbfbf7', roughness: 0.6 }),
    stone: std({ color: '#c9bcb4', roughness: 0.85, flatShading: true }),
    pad: std({ color: '#5d8f45', roughness: 0.7, side: THREE.DoubleSide }),
    wood: std({ color: '#f1e6d6', roughness: 0.7 }),
  };
  // 蔷薇粉：花头本身是“花心粉 → 瓣缘白”的渐变，这里只做深浅变化
  const ROSE_C = ['#ffffff', '#ffffff', '#fff0f5', '#ffe2ec', '#ffd3e2', '#fff7fa'];
  M.porcelain = std({ color: '#fbf8f2', roughness: 0.35 });
  M.marbleDS = std({ color: '#f7f2ec', roughness: 0.35, side: THREE.DoubleSide });
  M.candle = ctx.glow(std({ color: '#fff3df', roughness: 0.6, emissive: '#ffd9a0' }), 0.25, 'lamp');
  M.flame = ctx.glow(std({ color: '#fff1c8', emissive: '#ffc566' }), 3.4, 'lamp');
  M.lawn.map.repeat.set(1 / 6, 1 / 6);
  M.gravel.map.repeat.set(0.35, 0.35);
  M.paving.map.repeat.set(0.8, 0.8);
  M.glass = ctx.glow(std({ color: '#1a120a', emissive: '#ffffff', emissiveMap: K.interiorTex('#ffd496', '#e0806a'), roughness: 0.1, metalness: 0.2 }), 1.05, 'win');
  M.glassDoor = ctx.glow(std({ color: '#1a120a', emissive: '#ffffff', emissiveMap: K.interiorTex('#ffd496', '#f2b8c6'), roughness: 0.1, metalness: 0.2 }), 1.15, 'win');
  M.glass2 = ctx.glow(std({ color: '#1a120a', emissive: '#ffffff', emissiveMap: K.interiorTex('#ffdca6', '#f0b8c4'), roughness: 0.1, metalness: 0.2 }), 1.0, 'win');
  M.lampGlass = ctx.glow(std({ color: '#efe4cf', emissive: '#ffd08a', roughness: 0.25 }), 3.0, 'lamp');
  M.bulb = ctx.glow(std({ color: '#f6eedc', emissive: '#ffdca0' }), 4.0, 'lamp');
  M.greenhouse = ctx.glow(std({ color: '#e6f2ec', transparent: true, opacity: 0.3, roughness: 0.05, metalness: 0.1, emissive: '#ffd09a', depthWrite: false, side: THREE.DoubleSide }), 0.35, 'win');
  M.uplight = ctx.glow(std({ color: '#efe6d6', emissive: '#ffe2b8' }), 2.0, 'lamp');
  M.mirror = ctx.glow(std({ color: '#f3ede6', emissive: '#ffd9c0', roughness: 0.3 }), 0.35, 'lamp');
  M.cbulb = ctx.glow(std({ color: '#f6eedc', emissive: '#ffdca0' }), 1.3, 'lamp');
  const water = std({ color: '#2a5f86', roughness: 0.05, metalness: 0.2, normalMap: K.waterNormalTex(), normalScale: new THREE.Vector2(0.3, 0.3), emissive: '#3f86b8', envMapIntensity: 1.8 });
  water.normalMap.repeat.set(0.5, 0.5);
  ctx.glow(water, 0.5, 'water');
  ctx.onTick((dt, t) => water.normalMap.offset.set(t * 0.015, t * 0.011));

  // ── 岛 + 山丘 ──
  const island = B.floatingIsland({ contour, grass: M.lawn, earth: M.earth, uvScale: 1 });
  scene.add(island.group); ctx.pickables.push(island.top);
  const knollH = (x, z) => {
    const d = Math.hypot(x - KN.x, z - KN.z);
    if (d >= KN.r) return 0;
    if (d <= KN.top) return KN.h;
    return KN.h * 0.5 * (1 + Math.cos(Math.PI * (d - KN.top) / (KN.r - KN.top)));
  };
  {
    const pts = [new THREE.Vector2(KN.r + 0.05, -0.03)];
    for (let i = 1; i <= 12; i++) { const d = KN.r - (i / 12) * (KN.r - KN.top); pts.push(new THREE.Vector2(d, knollH(KN.x + d, KN.z))); }
    pts.push(new THREE.Vector2(0.001, KN.h));
    const g = new THREE.LatheGeometry(pts, 56), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) + KN.x, p.getZ(i) + KN.z);
    const knoll = K.mesh(g, M.lawn, [KN.x, 0, KN.z], null, null, { cast: true, recv: true });
    scene.add(knoll); ctx.pickables.push(knoll);
  }
  progress(0.05, '铺设蜿蜒小径…');

  // ── 砾石：两个广场 + 蜿蜒小径 ──
  const gravelGeos = [], pathSamples = [];
  const flatUV = (g) => { const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i), p.getZ(i)); return g; };
  const disc = (x, z, r, y = 0.014) => { const g = new THREE.CircleGeometry(r, 48); g.rotateX(-Math.PI / 2); g.translate(x, y, z); return flatUV(g); };
  function ribbon(pts2, w) {
    const curve = new THREE.CatmullRomCurve3(pts2.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal');
    const n = Math.max(4, Math.round(curve.getLength() / 0.18)), Pp = curve.getSpacedPoints(n);
    const pos = [], idx = [];
    for (let i = 0; i <= n; i++) {
      const a = Pp[Math.max(0, i - 1)], b = Pp[Math.min(n, i + 1)];
      let tx = b.x - a.x, tz = b.z - a.z; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
      const nx = -tz, nz = tx, hw = w / 2;
      pos.push(Pp[i].x + nx * hw, 0.014, Pp[i].z + nz * hw, Pp[i].x - nx * hw, 0.014, Pp[i].z - nz * hw);
      if (i < n) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
      pathSamples.push({ x: Pp[i].x, z: Pp[i].z, w });
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
    g.setIndex(idx); g.computeVertexNormals(); flatUV(g);
    gravelGeos.push(g, disc(Pp[0].x, Pp[0].z, w / 2, 0.0135), disc(Pp[n].x, Pp[n].z, w / 2, 0.0135));
    return curve;
  }
  const gp = polar(GATE_A, 0.975);
  const gn = new THREE.Vector2(gp[0] / RX ** 2, gp[1] / RZ ** 2).normalize();
  const GATE = { x: gp[0], z: gp[1], ry: Math.atan2(gn.x, gn.y) };
  gravelGeos.push(disc(FC.x, FC.z, FR), disc(CC.x, CC.z, CR));
  const mainCurve = ribbon([[GATE.x - gn.x * 0.5, GATE.z - gn.y * 0.5], [3.1, 9.4], [1.4, 7.7], [0.1, 6.5], [-1.0, 5.3], [-1.75, 4.65]], 1.25);  // 大门 → 喷泉
  const carCurve = ribbon([[1.4, 7.7], [2.9, 7.0], [4.3, 6.5]], 1.0);                                       // → 旋转木马
  ribbon([[-1.77, -1.26], [-1.45, -1.9], [STAIR_X, -2.3]], 1.3);                           // → 城堡主台阶
  const pondCurve = ribbon([[-5.72, 3.38], [-6.5, 3.8], [-7.0, 4.15]], 0.95);                                // → 天鹅湖
  const oraCurve = ribbon([[-6.09, 0.87], [-8.2, 0.05], [-10.0, -0.35], [-11.1, -0.5]], 0.95);              // → 温室
  ribbon([[8.2, 2.04], [8.6, 1.8], [8.95, 1.55]], 0.9);                                     // → 山丘
  const arborCurve = ribbon([[5.85, 0.75], [5.95, -1.5], [6.7, -3.75]], 1.1);              // 玫瑰拱廊 → 右露台
  const gravel = new THREE.Mesh(K.merge(gravelGeos), M.gravel); gravel.receiveShadow = true; scene.add(gravel);
  const nearPath = B.makeSpatial(pathSamples, 1);
  const onGravel = (x, z, pad = 0) => Math.hypot(x - FC.x, z - FC.z) < FR + pad || Math.hypot(x - CC.x, z - CC.z) < CR + pad || nearPath(x, z, pad);

  // ── 天鹅湖轮廓（腰果形） ──
  const pondR = (a) => {
    const e = (PD.rx * PD.rz) / Math.sqrt((PD.rz * Math.cos(a)) ** 2 + (PD.rx * Math.sin(a)) ** 2);
    return e * (1 - 0.2 * Math.pow(Math.max(0, Math.cos(a - 1.3)), 4)) * (1 + 0.04 * Math.sin(3 * a + 1));
  };
  const pondLocal = (x, z) => { const dx = x - PD.x, dz = z - PD.z, c = Math.cos(-PD.rot), s = Math.sin(-PD.rot); return [dx * c - dz * s, dx * s + dz * c]; };
  const pondWorld = (lx, lz) => { const c = Math.cos(PD.rot), s = Math.sin(PD.rot); return [PD.x + lx * c - lz * s, PD.z + lx * s + lz * c]; };
  const inPond = (x, z, pad = 0) => { const [lx, lz] = pondLocal(x, z), a = Math.atan2(lz, lx); return Math.hypot(lx, lz) < pondR(a) + pad; };

  // ── 露台（左高右低） ──
  const TER1 = [[-10.9, -6.6], [-10.6, -4.5], [-3.4, -4.5], [-3.0, -3.8], [0.4, -3.8], [0.8, -4.3], [4.7, -4.3], [4.7, -9.9], [-1.5, -10.6], [-6.8, -10.2], [-10.0, -8.5]];
  const TER2 = [[4.7, -4.7], [10.2, -4.7], [10.6, -6.5], [9.8, -8.8], [4.7, -9.9]];
  const inTerrace = (x, z, pad = 0) => inPoly(x, z, TER1) || inPoly(x, z, TER2) || (pad > 0 && (distToPoly(x, z, TER1) < pad || distToPoly(x, z, TER2) < pad))
    || (Math.abs(x - STAIR_X) < 1.45 && z > -3.9 && z < -2.3) || (Math.abs(x - 6.7) < 0.85 && z > -4.8 && z < -3.75);

  // ── 树篱工具 ──
  const hedgePts = [], hedgeSamples = [];
  function hedge(points, { h = 0.34, w = 0.24, step = 0.2, closed = false, c = '#2f5f2f' } = {}) {
    const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)), closed, 'centripetal');
    const L = curve.getLength(), n = Math.max(2, Math.round(L / step));
    const pts = curve.getSpacedPoints(n), col = new THREE.Color(c);
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1], dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz);
      const k = 0.9 + R() * 0.2;
      hedgePts.push({ x: (a.x + b.x) / 2, y: h / 2, z: (a.z + b.z) / 2, ry: Math.atan2(dx, dz), s: [w, h * (0.96 + R() * 0.08), len + 0.06], c: '#' + col.clone().multiplyScalar(k).getHexString() });
      hedgeSamples.push({ x: a.x, z: a.z, w });
    }
  }
  // 岛缘矮树篱（避开大门）
  {
    let seg = [];
    for (let i = 0; i <= 160; i++) {
      const d = (i / 160) * 360;
      if (d > GATE_A - 6 && d < GATE_A + 6) { if (seg.length > 1) hedge(seg, { h: 0.42, w: 0.3, c: i % 2 ? '#3a6a33' : '#467a3a' }); seg = []; continue; }
      seg.push(polar(d, 0.965));
    }
    if (seg.length > 1) hedge(seg, { h: 0.42, w: 0.3, c: '#3a6a33' });
  }
  // 喷泉外圈树篱（在小径入口处断开）
  const fountainGaps = [67, -61, 148, -165];
  const angGap = (deg, gaps, w) => gaps.some((g) => Math.abs(((deg - g + 540) % 360) - 180) < w);
  {
    let seg = [];
    for (let i = 0; i <= 96; i++) {
      const d = (i / 96) * 360 - 180;
      if (angGap(d, fountainGaps, 15)) { if (seg.length > 1) hedge(seg, { h: 0.3, w: 0.22 }); seg = []; continue; }
      seg.push([FC.x + Math.cos(d * DEG) * 4.45, FC.z + Math.sin(d * DEG) * 4.45]);
    }
    if (seg.length > 1) hedge(seg, { h: 0.3, w: 0.22 });
  }

  // ── 花境（不规则的“花束”花床） ──
  // 每片花床只用一组撞色：A / B 两块主色在中间相撞；back = 高花所在的方向
  const BEDS = [
    { x: -5.2, z: 8.3, rx: 2.7, rz: 1.5, rot: 0.25, seed: 1, story: 'violetGold', split: 0.9 },
    { x: 7.2, z: 8.6, rx: 2.9, rz: 1.45, rot: -0.3, seed: 2, story: 'blueGold', split: -0.5 },
    { x: -1.4, z: 10.2, rx: 1.7, rz: 0.85, rot: 0.1, seed: 3, story: 'redBlush', split: 0.3 },
    { x: -6.4, z: -3.85, rx: 2.9, rz: 0.55, rot: 0, seed: 4, edge: true, story: 'roofLime', back: [0, -1], split: 0.25 },
    { x: 2.85, z: -3.68, rx: 1.65, rz: 0.45, rot: 0, seed: 5, edge: true, story: 'roofLime', back: [0, -1], split: -0.3 },
    { x: 8.75, z: -4.08, rx: 1.0, rz: 0.4, rot: 0, seed: 6, story: 'coralBlue', back: [0, -1], split: 0 },
    { x: 2.0, z: 0.2, rx: 0.65, rz: 1.25, rot: 0.25, seed: 7, story: 'magLime', split: 1.4 },
    { x: 10.2, z: 4.9, rx: 1.2, rz: 0.7, rot: 0.4, seed: 8, story: 'blueGold', split: 0.8 },
  ];
  const bedR = (b, a) => 1 + 0.1 * Math.sin(3 * a + b.seed * 1.7) + 0.05 * Math.sin(5 * a + b.seed);
  const bedLocal = (b, x, z) => { const dx = x - b.x, dz = z - b.z, c = Math.cos(-b.rot), s = Math.sin(-b.rot); return [(dx * c - dz * s) / b.rx, (dx * s + dz * c) / b.rz]; };
  const bedVal = (b, x, z) => { const [u, v] = bedLocal(b, x, z); return Math.hypot(u, v) / bedR(b, Math.atan2(v, u)); }; // <1 在花床内
  const inBed = (x, z) => BEDS.find((b) => bedVal(b, x, z) < 1);
  {
    const soil = [];
    for (const b of BEDS) {
      const pts = [];
      for (let i = 0; i < 48; i++) {
        const a = (i / 48) * Math.PI * 2, r = bedR(b, a) * 1.04, u = Math.cos(a) * r * b.rx, v = Math.sin(a) * r * b.rz;
        const c = Math.cos(b.rot), s = Math.sin(b.rot);
        pts.push([b.x + u * c - v * s, b.z + u * s + v * c]);
      }
      const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))), 2);
      g.rotateX(-Math.PI / 2); g.translate(0, 0.02, 0); soil.push(g);
      if (b.edge) hedge(pts, { closed: true, h: 0.22, w: 0.16, step: 0.18, c: '#3c6d34' });
    }
    const sm = new THREE.Mesh(K.merge(soil), M.soil); sm.receiveShadow = true; scene.add(sm);
  }

  // ── 天鹅湖 ──
  progress(0.12, '注满天鹅湖…');
  buildPond();

  // ── 城堡 ──
  progress(0.2, '砌筑童话城堡…');
  const flags = [], windowBoxes = [], climbHeads = [], climbLeaves = [], decorFlowers = [], decorHeads = [], decorLeaves = [];
  const castle = buildCastle();
  scene.add(K.bake(castle)); ctx.pickables.push(castle);
  scene.add(K.instances(roseHeadGeo(), K.flowerMat({ rim: '#ffffff', rimAmt: 0.2, selfGlow: 0.16, sway: 0.008, baseGlow: 0.1 }), climbHeads));
  scene.add(K.instances(new THREE.IcosahedronGeometry(0.085, 0), std({ color: '#ffffff', roughness: 0.85, flatShading: true }), climbLeaves));

  // ── 露台 ──
  buildTerraces();

  progress(0.42, '安装旋转木马…');
  buildCarousel();
  progress(0.5, '注满喷泉…');
  buildFountain();

  progress(0.56, '装配玻璃温室…');
  const orangery = buildOrangery(); orangery.position.set(OC.x, 0, OC.z); orangery.rotation.y = OC.ry; scene.add(K.bake(orangery)); ctx.pickables.push(orangery);
  const temple = buildTemple(); temple.position.set(KN.x, KN.h, KN.z); scene.add(K.bake(temple)); ctx.pickables.push(temple);
  const gates = buildGates(); gates.position.set(GATE.x, 0, GATE.z); gates.rotation.y = GATE.ry; scene.add(K.bake(gates)); ctx.pickables.push(gates);
  buildArbor();

  progress(0.64, '点亮钴蓝路灯…');
  // ── 路灯（高低两种）+ 灯串 ──
  const props = new THREE.Group();
  const obstacles = [];   // 圆形占位：{x,z,r}
  // 白瓷烛台路灯：车削立柱（带竹节凸起）+ S 形烛臂 + 托盘 + 蜡烛 + 火苗
  const BASE_PTS = [[0, 0], [0.2, 0], [0.2, 0.04], [0.13, 0.08], [0.1, 0.16], [0.12, 0.2], [0.06, 0.26], [0, 0.26]].map(([a, b]) => new THREE.Vector2(a, b));
  const turned = (h, r = 0.034) => {
    const pts = [];
    for (let i = 0; i <= 26; i++) {
      const t = i / 26; let rr = r * (1.25 - t * 0.35);
      for (const k of [0.1, 0.46, 0.8]) rr += r * 0.85 * Math.exp(-(((t - k) / 0.028) ** 2));
      pts.push(new THREE.Vector2(rr, t * h));
    }
    return new THREE.LatheGeometry(pts, 10);
  };
  const candle = (G, x, y, z, s = 1) => {
    G.add(K.mesh(new THREE.CylinderGeometry(0.062 * s, 0.03 * s, 0.03 * s, 12), M.porcelain, [x, y, z]));
    G.add(K.mesh(new THREE.CylinderGeometry(0.024 * s, 0.025 * s, 0.16 * s, 8), M.candle, [x, y + 0.095 * s, z]));
    G.add(K.mesh(new THREE.SphereGeometry(0.03 * s, 8, 6), M.flame, [x, y + 0.2 * s, z], null, [0.62, 1.55, 0.62], { cast: false }));
  };
  const lampGrand = (x, z, h = 2.0) => {
    const L = new THREE.Group(); L.position.set(x, 0, z); L.rotation.y = R() * 6.28;
    L.add(K.mesh(new THREE.LatheGeometry(BASE_PTS, 14), M.porcelain));
    const top = h - 0.3;
    L.add(K.mesh(turned(top - 0.26), M.porcelain, [0, 0.26, 0]));
    L.add(K.mesh(new THREE.CylinderGeometry(0.05, 0.035, 0.3, 10), M.porcelain, [0, top + 0.15, 0]));
    candle(L, 0, top + 0.31, 0, 1.15);
    L.add(K.mesh(new THREE.TorusGeometry(0.05, 0.016, 6, 14).rotateX(Math.PI / 2), M.porcelain, [0, top - 0.02, 0]));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
      const pts = [[0, top - 0.02], [0.13, top - 0.13], [0.27, top - 0.07], [0.31, top + 0.08]].map(([r, y]) => new THREE.Vector3(r * c, y, r * sn));
      L.add(K.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.016, 5), M.porcelain));
      L.add(K.mesh(new THREE.SphereGeometry(0.02, 6, 4), M.porcelain, [0.13 * c, top - 0.17, 0.13 * sn]));
      candle(L, 0.31 * c, top + 0.1, 0.31 * sn, 1);
    }
    props.add(L); obstacles.push({ x, z, r: 0.3 }); return L;
  };
  // 白玫瑰花灯：花茎微微 S 形弯曲、顶端轻轻低头，茎外缠一圈细藤和几片叶；灯头是一朵白玫瑰，夜里从花心透出暖光
  M.roseLampPetal = ctx.glow(std({ color: '#fffaf5', emissive: '#ffe2c2', roughness: 0.45, side: THREE.DoubleSide }), 0.5, 'lamp');
  M.roseLampHeart = ctx.glow(std({ color: '#fff3e0', emissive: '#ffd49a', roughness: 0.4 }), 2.6, 'lamp');
  const UPV = new THREE.Vector3(0, 1, 0);
  const roseLampHead = () => {
    if (M._rlh) return M._rlh;
    const parts = [];
    const layer = (n, len, wid, o, open, rot, y) => { for (let i = 0; i < n; i++) { const g = K.petalGeo(len, wid, o); K.xf(g, [0, 0, 0], [open, 0, 0]); K.xf(g, [0, y, 0], [0, (i / n) * Math.PI * 2 + rot, 0]); parts.push(g); } };
    layer(7, 0.15, 0.13, { curl: 0.38, cup: 0.6, seg: 3, wseg: 2 }, 1.15, 0, 0);
    layer(6, 0.12, 0.11, { curl: 0.22, cup: 0.7, seg: 2, wseg: 2 }, 0.72, 0.4, 0.015);
    layer(5, 0.09, 0.09, { curl: 0.06, cup: 0.8, seg: 2, wseg: 1 }, 0.36, 0.9, 0.03);
    layer(5, 0.08, 0.035, { curl: -0.1, cup: 0.3, seg: 1, wseg: 1 }, 2.2, 0.2, -0.01);   // 萼片
    return (M._rlh = { petals: K.merge(parts), heart: new THREE.IcosahedronGeometry(0.045, 1).translate(0, 0.05, 0) });
  };
  const lampCrook = (x, z, ry = 0, h = 1.5) => {
    const L = new THREE.Group(); L.position.set(x, knollH(x, z), z); L.rotation.y = ry;
    L.add(K.mesh(new THREE.LatheGeometry(BASE_PTS, 14), M.porcelain, null, null, 0.75));
    const curve = new THREE.CatmullRomCurve3([[0, 0.16, 0], [0.05, h * 0.3, 0.02], [-0.05, h * 0.58, -0.03], [0.02, h * 0.82, 0.02], [0.12, h * 0.96, 0.03], [0.21, h, 0.04]].map((q) => new THREE.Vector3(...q)));
    L.add(K.mesh(new THREE.TubeGeometry(curve, 40, 0.026, 7), M.porcelain));
    // 缠绕的细藤 + 叶子
    const vine = [], turns = 5.5;
    for (let i = 0; i <= 90; i++) { const t = 0.04 + (i / 90) * 0.84, q = curve.getPointAt(t), a = t * turns * Math.PI * 2; vine.push(new THREE.Vector3(q.x + Math.cos(a) * 0.045, q.y, q.z + Math.sin(a) * 0.045)); }
    L.add(K.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(vine), 130, 0.009, 4), M.porcelain));
    const lv = [];
    for (const t of [0.2, 0.37, 0.55, 0.72, 0.86]) {
      const q = curve.getPointAt(t), a = t * turns * Math.PI * 2;
      const g = K.petalGeo(0.11, 0.055, { curl: 0.2, cup: 0.35, seg: 2, wseg: 1 });
      g.rotateZ(-0.95); g.rotateY(-a); g.translate(q.x + Math.cos(a) * 0.045, q.y, q.z + Math.sin(a) * 0.045); lv.push(g);
    }
    L.add(K.mesh(K.merge(lv), M._porcDS ||= std({ color: '#fbf8f2', roughness: 0.4, side: THREE.DoubleSide }), null, null, null, { cast: false }));
    // 灯头：顺着花茎末端方向微微朝外、朝上
    const end = curve.getPointAt(1), axis = curve.getTangentAt(1).add(new THREE.Vector3(0, 1.6, 0)).normalize();
    const head = new THREE.Group(); head.position.copy(end); head.quaternion.setFromUnitVectors(UPV, axis); head.scale.setScalar(1.4);
    const hg = roseLampHead();
    head.add(K.mesh(hg.petals, M.roseLampPetal), K.mesh(hg.heart, M.roseLampHeart, null, null, null, { cast: false }));
    L.add(head);
    props.add(L); obstacles.push({ x, z, r: 0.25 }); return L;
  };
  // 旋转木马广场一圈（不等距）
  const ringLamps = [];
  for (const a of [20, 95, 160, 232, 300]) {
    const x = CC.x + Math.cos(a * DEG) * (CR - 0.25), z = CC.z + Math.sin(a * DEG) * (CR - 0.25);
    lampGrand(x, z, a === 95 ? 2.2 : 1.9); ringLamps.push([x, (a === 95 ? 2.2 : 1.9) - 0.5, z]);
  }
  // 喷泉广场（三盏，错开）
  for (const [a, h] of [[30, 2.0], [118, 2.3], [250, 1.8]]) lampGrand(FC.x + Math.cos(a * DEG) * (FR - 0.25), FC.z + Math.sin(a * DEG) * (FR - 0.25), h);
  // 小径与台阶旁
  lampGrand(STAIR_X - 1.75, -2.75, 2.2);
  lampCrook(0.75, -2.6, Math.PI, 1.6);
  lampCrook(1.85, 9.35, Math.PI * 0.8, 1.5);
  lampCrook(-0.2, 7.5, Math.PI * 1.2, 1.55);
  lampCrook(-7.25, 3.1, Math.PI * 0.5, 1.45);
  lampCrook(-9.4, -0.9, -Math.PI * 0.4, 1.5);
  lampCrook(9.2, 2.35, -0.6, 1.4);
  lampCrook(5.15, -2.6, 0, 1.6);
  const bulbs = [];
  const festoon = (a, b, sag = 0.4, n = 14) => {
    const pts = [];
    for (let i = 0; i <= n; i++) { const t = i / n; pts.push(new THREE.Vector3(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(Math.PI * t) * sag, a[2] + (b[2] - a[2]) * t)); }
    props.add(K.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 2, 0.009, 4), M._wirePink ||= std({ color: '#f6c3d3', roughness: 0.55 }), null, null, null, { cast: false }));
    for (let i = 1; i < n; i++) bulbs.push({ x: pts[i].x, y: pts[i].y - 0.04, z: pts[i].z, s: 1, c: [P.butter, '#ffffff', P.blush, '#ffd9a8'][i % 4] });
  };
  for (let i = 0; i < ringLamps.length; i++) festoon(ringLamps[i], ringLamps[(i + 1) % ringLamps.length], 0.42, 14);
  ctx.light(new THREE.PointLight('#ffd08a', 1, 9, 1.6), 3.6, 'lamp').position.set(FC.x + 0.9, 3.1, FC.z + 1.3);
  ctx.light(new THREE.PointLight('#ffc77a', 1, 10, 1.6), 6, 'win').position.set(STAIR_X, 3.0, -3.2);
  ctx.light(new THREE.PointLight('#ffd6a0', 1, 7, 1.8), 2.6, 'lamp').position.set(CC.x, 1.9, CC.z);

  // ── 长椅 / 雕像 / 花瓶 ──
  bench(FC.x + Math.cos(205 * DEG) * 2.75, FC.z + Math.sin(205 * DEG) * 2.75, 205);
  bench(FC.x + Math.cos(-20 * DEG) * 2.75, FC.z + Math.sin(-20 * DEG) * 2.75, -20);
  bench(-7.9, 3.55, -51);
  bench(CC.x + Math.cos(200 * DEG) * 2.72, CC.z + Math.sin(200 * DEG) * 2.72, 200);
  { const st = statue(); st.position.set(-5.4, 0, 5.75); st.rotation.y = 0.6; props.add(st); obstacles.push({ x: -5.4, z: 5.75, r: 0.35 }); }
  for (const [x, z, s, sp] of [[-4.6, -2.75, 1.0, 'mCoral'], [2.8, 5.0, 0.9, 'mBlue'], [-12.0, 2.3, 0.9, 'mPeach']]) {
    const u = urn(true); u.scale.setScalar(s); u.position.set(x, 0, z); props.add(u); obstacles.push({ x, z, r: 0.35 });
    decorFlowers.push({ sp, x, y: 1.08 * s, z, s: 1.2 * s });
    for (let k = 0; k < 4; k++) { const a = k * 1.57 + 0.4; decorFlowers.push({ sp: k % 2 ? 'plume' : 'mWhite', x: x + Math.cos(a) * 0.13 * s, y: 1.02 * s, z: z + Math.sin(a) * 0.13 * s, s: 0.6 * s }); }
  }

  // ── 树木：高耸柏树 / 圆冠树 / 花树 / 黄绿灌木（高低错落） ──
  const cypress = (x, z, s, mat = M.leafDeep) => {
    const pts = [[0, 0], [0.3, 0.2], [0.44, 0.75], [0.4, 1.5], [0.24, 2.2], [0.02, 2.75]].map(([a, b]) => new THREE.Vector2(a * s, b * s));
    props.add(K.mesh(new THREE.LatheGeometry(pts, 9), mat, [x, knollH(x, z), z]));
    obstacles.push({ x, z, r: 0.45 * s });
  };
  const tree = (x, z, s, leaf) => { const t = B.roundTree({ s, trunk: M.bark, leaf, seed: Math.round(x * 7 + z * 3) }); t.position.set(x, knollH(x, z), z); props.add(t); obstacles.push({ x, z, r: 0.55 * s }); };
  const shrub = (x, z, s, leaf) => { props.add(K.mesh(new THREE.IcosahedronGeometry(0.42 * s, 1), leaf, [x, knollH(x, z) + 0.28 * s, z], [R(), R(), 0], [1, 0.75, 1])); obstacles.push({ x, z, r: 0.42 * s }); };
  for (const [x, z, s] of [[-8.6, -9.4, 2.1], [-3.4, -10.7, 2.6], [-2.2, -10.95, 1.9], [1.2, -10.8, 2.3], [7.6, -9.5, 1.8], [-11.6, -7.4, 1.6], [10.9, -7.4, 2.0], [13.4, -3.6, 1.5], [14.6, 1.6, 1.25], [-14.6, -3.4, 1.4], [-13.8, 2.9, 1.15]]) cypress(x, z, s);
  for (const [x, z, s] of [[-13.4, 5.6, 1.15], [12.2, 6.4, 1.2], [-3.9, 10.8, 0.95]]) tree(x, z, s, M.leafBlush);
  tree(-11.0, 3.4, 0.9, M.leafLilac);
  for (const [x, z, s] of [[-12.4, -5.0, 1.35], [12.9, -5.6, 1.2], [5.6, -10.2, 1.1]]) tree(x, z, s, M.leaf);
  for (const [x, z, s] of [[8.4, 9.4, 0.85], [14.3, -1.6, 0.8]]) tree(x, z, s, M.leafLime);
  for (const [x, z, s, m] of [[-7.6, 2.3, 0.8, M.leafLime], [-7.8, 7.1, 0.9, M.leaf], [3.1, 5.7, 0.7, M.leafLime], [8.95, 4.35, 0.7, M.leaf], [9.0, 0.2, 0.7, M.leafLime], [-10.6, 1.7, 0.7, M.leaf], [0.9, 11.1, 0.75, M.leafLime], [-3.9, -3.2, 0.6, M.leafLime], [4.4, -2.95, 0.7, M.leaf], [10.3, 3.0, 0.65, M.leafLime]]) shrub(x, z, s, m);
  // 修剪造型（不成对）
  for (const [k, x, z, s, m] of [['cone', -9.8, -3.6, 1.1, M.leafDeep], ['ball', -8.6, -3.25, 0.8, M.leafLime], ['tiers', 1.05, -3.25, 0.75, M.leafDeep], ['spiral', 3.95, -3.3, 0.8, M.leafDeep], ['cone', 7.95, -3.55, 0.9, M.leafLime], ['tiers', 4.6, 8.0, 0.8, M.leafLime], ['cone', 9.7, -3.35, 1.25, M.leafDeep], ['ball', -6.3, 5.3, 0.7, M.leafDeep]]) {
    const t = B.topiary(k, { leaf: m, trunk: M.bark, pot: k === 'spiral' ? M.terracotta : null, s }); t.position.set(x, 0, z); props.add(t); obstacles.push({ x, z, r: 0.45 * s });
  }
  // ── 温馨小景：花园下午茶 / 白色秋千 / 卖花车 / 小径地灯 ──
  teaSet(-2.25, 8.05, 0.4);
  gardenSwing(9.65, 6.65, Math.atan2(CC.x - 9.65, CC.z - 6.65));
  flowerCart(5.05, 10.35, -0.5);
  pathLanterns([mainCurve, carCurve, pondCurve, oraCurve], 1.35);
  scene.add(K.bake(props));
  scene.add(K.instances(new THREE.OctahedronGeometry(0.04, 0), M.bulb, bulbs));
  scene.add(K.instances(B.stoneGeo(), M.hedge, hedgePts, { cast: true, recv: true }));
  const nearHedge = B.makeSpatial(hedgeSamples, 1);

  // ── 花：按花束的花材成丛种植 ──
  progress(0.78, '按花束配色种花…');
  const F = K.FLOWERS;
  const SPECIES = {
    ranCoral: ['ranunculus', P.coral, 1.05], ranBlush: ['ranunculus', P.blush, 1.05], ranPeach: ['ranunculus', P.peach, 1.0], ranMag: ['ranunculus', P.magenta, 1.0], ranApricot: ['ranunculus', P.apricot, 1.05],
    delph: ['delphinium', P.delph, 1.2], delphPale: ['delphinium', '#6383f2', 1.1], lavPurple: ['lavender', P.clematis, 1.3],
    tulip: ['tulip', P.butter, 1.1], hyd: ['mound', '#f4f5fb', 1.5], celosia: ['celosia', P.celosia, 1.2],
    cosmos: ['cosmos', P.cosmos, 1.15], clem: ['clematis', P.clematis, 1.2], agap: ['agapanthus', '#ffffff', 1.15],
    plume: ['plume', P.chartreuse, 1.15], plumeLime: ['plume', P.lime, 1.0], plumeRose: ['plume', '#dcaaa2', 1.1], daisy: ['daisy', '#ffffff', 1.0],
    mBlush: ['mound', P.blush, 1], mCoral: ['mound', P.coral, 1], mButter: ['mound', P.butter, 1], mBlue: ['mound', P.delph, 1], mPurple: ['mound', '#8e72d4', 1],
    bleed: ['bleedingHeart', '#f2689f', 0.9], lavPink: ['lavender', '#ee559c', 1.35], ranPink: ['ranunculus', '#f0589a', 1.1],
    mPink: ['mound', '#f57db0', 1.05], mHotPink: ['mound', '#ec4a94', 1.05], mGreen: ['mound', '#b8e255', 1.05], plumeGreen: ['plume', '#a8dc45', 1.2], fernGreen: ['fern', '#8fcf45', 1.3],
    mWhite: ['mound', '#ffffff', 1], mMag: ['mound', P.magenta, 1], mLime: ['mound', P.chartreuse, 1], mPeach: ['mound', P.peach, 1], mRed: ['mound', P.celosia, 1],
  };
  // 撞色组（全部取自两束花）：tall 在后、mid 居中、low 是前缘紧簇的花团
  const STORIES = {
    roofLime: { A: { tall: ['lavPurple'], mid: ['clem', 'lavPurple'], low: ['mPurple'] }, B: { tall: ['plume'], mid: ['tulip', 'plumeLime'], low: ['mButter', 'mLime'] }, acc: ['agap', 'mWhite'] },
    blueGold: { A: { tall: ['delph', 'delphPale'], mid: ['delph'], low: ['mBlue'] }, B: { tall: ['tulip'], mid: ['tulip'], low: ['mButter'] }, acc: ['ranCoral', 'mCoral'] },
    redBlush: { A: { tall: ['hyd', 'agap'], mid: ['hyd'], low: ['mWhite'] }, B: { tall: ['plumeRose'], mid: ['celosia', 'ranBlush'], low: ['mBlush', 'mRed'] }, acc: ['ranBlush'] },
    violetGold: { A: { tall: ['lavPurple', 'clem'], mid: ['clem'], low: ['mPurple'] }, B: { tall: ['agap'], mid: ['tulip'], low: ['mButter', 'mWhite'] }, acc: ['plume'] },
    magLime: { A: { tall: ['cosmos'], mid: ['ranMag'], low: ['mMag'] }, B: { tall: ['plume', 'plumeLime'], mid: ['plume'], low: ['mLime'] }, acc: ['ranPeach', 'cosmos'] },
    blueApricot: { A: { tall: ['delph'], mid: ['delphPale'], low: ['mBlue'] }, B: { tall: ['ranApricot'], mid: ['ranApricot', 'ranCoral'], low: ['mPeach', 'mCoral'] }, acc: ['tulip'] },
    coralBlue: { A: { tall: ['delph'], mid: ['delph', 'agap'], low: ['mBlue', 'mWhite'] }, B: { tall: ['ranCoral'], mid: ['ranCoral', 'ranPeach'], low: ['mCoral', 'mBlush'] }, acc: ['agap'] },
    // 粉 × 绿（致敬原视频）：玫粉穗 / 洋牡丹 / 荷包牡丹 对 嫩绿配叶 / 绿绣球团
    pinkGreen: { A: { tall: ['lavPink'], mid: ['ranPink', 'ranBlush'], low: ['mPink', 'mHotPink'] }, B: { tall: ['plumeGreen', 'fernGreen'], mid: ['mGreen'], low: ['mGreen'] }, acc: ['bleed', 'mWhite'] },
    roseBlue: { A: { tall: ['delph'], mid: ['delph'], low: ['mBlue'] }, B: { tall: ['ranBlush'], mid: ['ranBlush'], low: ['mBlush', 'mWhite', 'mPink'] }, acc: ['agap'] },
  };
  const bins = new Map();
  const plant = (sp, x, z, s = 1, y = null) => {
    const [geo, col, k] = SPECIES[sp], key = geo + '|' + col;
    if (!bins.has(key)) bins.set(key, []);
    const v = 0.88 + R() * 0.12;
    bins.get(key).push({ x, y: y ?? knollH(x, z), z, ry: R() * 6.28, s: s * k * (0.85 + R() * 0.3), c: new THREE.Color(v, v, v).getHex() });
  };
  const blocked = (x, z, pad) => obstacles.some((o) => (o.x - x) ** 2 + (o.z - z) ** 2 < (o.r + pad) ** 2)
    || (Math.hypot(x - CC.x, z - CC.z) < CR + pad) || (Math.hypot(x - KN.x, z - KN.z) < 2.05 + pad)
    || inRotRect(x, z, OC.x, OC.z, OC.ry, 1.6 + pad, 2.75 + pad);
  const free = (x, z, pad = 0.1) => Math.hypot(x / RX, z / RZ) < 0.935 && !onGravel(x, z, pad) && !inPond(x, z, pad + 0.3)
    && !inTerrace(x, z, pad) && !nearHedge(x, z, pad) && !blocked(x, z, pad);
  const pick = (arr) => arr[Math.floor(R() * arr.length)];
  // 按层种一丛：tall / mid 是 4~6 株一丛，low 是 1~2 个紧簇花团
  function clumpOf(S, side, layer, x, z, test, hBoost = 1) {
    const grp = S[side], acc = R() < 0.1;
    const sp = acc ? pick(S.acc) : pick(grp[layer]);
    const isMound = SPECIES[sp][0] === 'mound';
    const n = isMound ? 1 + (R() < 0.5 ? 1 : 0) : sp === 'bleed' ? 2 : 4 + Math.floor(R() * 3), rad = isMound ? 0.14 : 0.24;
    const s = isMound ? 1.15 + R() * 0.5 : (layer === 'tall' ? 1.15 : layer === 'mid' ? 1.0 : 0.85) * hBoost;
    for (let i = 0; i < n; i++) {
      const a = R() * 6.28, r = Math.sqrt(R()) * rad, xx = x + Math.cos(a) * r, zz = z + Math.sin(a) * r;
      if (test(xx, zz)) plant(sp, xx, zz, s);
    }
  }
  // 撒开的单株：离花床越远越稀
  function scatterAround(S, cx, cz, side, x, z) { if (free(x, z, 0.05)) plant(pick([...S[side].mid, 'daisy']), x, z, 0.8 + R() * 0.2); }
  // —— 花床：A/B 两块撞色、后高前低、边缘紧簇、外圈撒开 ——
  for (const b of BEDS) {
    const S = STORIES[b.story], area = Math.PI * b.rx * b.rz, n = Math.round(area * 6.5);
    const sx = Math.cos(b.split), sz = Math.sin(b.split), c = Math.cos(b.rot), s = Math.sin(b.rot);
    const test = (xx, zz) => bedVal(b, xx, zz) < 0.98 && free(xx, zz, 0.06);
    for (let i = 0; i < n; i++) {
      const a = R() * 6.28, r = Math.sqrt(R()) * 0.96, u = Math.cos(a) * r * b.rx, v = Math.sin(a) * r * b.rz;
      const x = b.x + u * c - v * s, z = b.z + u * s + v * c;
      const L = b.back ? 0.5 + 0.5 * ((x - b.x) * b.back[0] + (z - b.z) * b.back[1]) / (b.rz * 0.96) : 1 - r;
      const edge = bedVal(b, x, z) > 0.8;
      const layer = edge ? 'low' : L > 0.62 ? 'tall' : L > 0.32 ? 'mid' : 'low';
      const side = (x - b.x) * sx + (z - b.z) * sz + 0.35 * Math.sin(x * 1.7 + z * 2.3) < 0 ? 'A' : 'B';
      clumpOf(S, side, layer, x, z, test);
    }
    // 外圈撒开（密度随距离衰减）
    const halo = Math.round((b.rx + b.rz) * 9);
    for (let i = 0; i < halo; i++) {
      const a = R() * 6.28, k = 1.06 + Math.pow(R(), 2) * 0.9, u = Math.cos(a) * k * b.rx * bedR(b, a), v = Math.sin(a) * k * b.rz * bedR(b, a);
      const x = b.x + u * c - v * s, z = b.z + u * s + v * c;
      scatterAround(S, b.x, b.z, (x - b.x) * sx + (z - b.z) * sz < 0 ? 'A' : 'B', x, z);
    }
  }
  // —— 喷泉花环：粉 / 绿按 40° 一段交替撞色，围着纯白喷泉，内低外高 ——
  {
    const S = STORIES.pinkGreen;
    for (let i = 0; i < 200; i++) {
      const d = R() * 360 - 180; if (angGap(d, fountainGaps, 17)) continue;
      const rr = R(), r = FR + 0.3 + rr * 0.9, x = FC.x + Math.cos(d * DEG) * r, z = FC.z + Math.sin(d * DEG) * r;
      const side = Math.floor((d + 200) / 40) % 2 ? 'A' : 'B';
      clumpOf(S, side, rr < 0.3 ? 'low' : rr < 0.65 ? 'mid' : 'tall', x, z, (xx, zz) => free(xx, zz, 0.05));
    }
  }
  // —— 天鹅湖岸：铁线莲紫 / 郁金香奶黄 + 白，近水低、靠后高 ——
  {
    const S = STORIES.violetGold;
    for (let i = 0; i < 120; i++) {
      const a = R() * 6.28, rr = R(), off = 0.35 + rr * 1.0, pr = pondR(a);
      const [x, z] = pondWorld(Math.cos(a) * (pr + off), Math.sin(a) * (pr + off));
      const side = Math.floor((a + 7) / 0.8) % 2 ? 'A' : 'B';
      clumpOf(S, side, rr < 0.3 ? 'low' : rr < 0.6 ? 'mid' : 'tall', x, z, (xx, zz) => free(xx, zz, 0.05));
    }
  }
  // —— 爱神亭山丘：玫红 / 黄绿 / 巧克力，按扇区撞色 ——
  {
    const S = STORIES.magLime;
    for (let i = 0; i < 150; i++) {
      const a = R() * 6.28, rr = R(), r = KN.top + 0.12 + rr * (KN.r - KN.top - 0.05), x = KN.x + Math.cos(a) * r, z = KN.z + Math.sin(a) * r;
      const side = Math.floor((a + 7) / 0.7) % 2 ? 'A' : 'B';
      clumpOf(S, side, rr < 0.25 ? 'low' : rr < 0.7 ? 'mid' : (R() < 0.5 ? 'tall' : 'low'), x, z, (xx, zz) => free(xx, zz, 0.05));
    }
  }
  // —— 玫瑰拱廊两侧：钴蓝飞燕草衬珊瑚拱门 ——
  {
    const S = STORIES.roseBlue, L = arborCurve.getLength();
    for (let d = 0.2; d < L; d += 0.22) for (const side of [-1, 1]) {
      // side=+1 朝向拱廊镜头：只种低矮的珊瑚 / 腮红花团；side=-1 在后面种高的钴蓝飞燕草
      const t = d / L, q = arborCurve.getPointAt(t), tg = arborCurve.getTangentAt(t), off = 0.75 + R() * (side > 0 ? 0.45 : 0.75);
      const x = q.x - tg.z * off * side, z = q.z + tg.x * off * side;
      if (side > 0) clumpOf(S, R() < 0.75 ? 'B' : 'A', 'low', x, z, (xx, zz) => free(xx, zz, 0.05));
      else clumpOf(S, off > 1.05 ? 'A' : 'B', off > 1.05 ? 'tall' : 'low', x, z, (xx, zz) => free(xx, zz, 0.05));
    }
  }
  // —— 温室外墙根：钴蓝 × 杏橙 ——
  {
    const S = STORIES.blueApricot, c = Math.cos(OC.ry), s = Math.sin(OC.ry);
    for (let lz = -2.5; lz <= 2.5; lz += 0.26) for (const lxo of [1.95, 2.35]) {
      if (Math.abs(lz - 0.4) < 0.75) continue;
      const lx = lxo + (R() - 0.5) * 0.1, x = OC.x + lx * c + lz * s, z = OC.z - lx * s + lz * c;
      clumpOf(S, Math.floor((lz + 3) / 1.3) % 2 ? 'A' : 'B', lxo < 2 ? 'tall' : 'low', x, z, (xx, zz) => free(xx, zz, 0.03));
    }
  }
  // —— 城堡台阶两侧的大花团（入口焦点） ——
  for (const [x, z] of [[STAIR_X - 1.85, -3.4], [STAIR_X + 1.85, -3.45], [5.85, -4.35], [7.55, -4.35]]) for (let k = 0; k < 5; k++) plant(pick(['mBlush', 'mWhite', 'mCoral']), x + (R() - 0.5) * 0.5, z + (R() - 0.5) * 0.35, 1.4 + R() * 0.4);
  // —— 草坪上的撒花区（留出大片草坪做“留白”） ——
  for (const zn of [{ x: 4.2, z: 9.0, r: 1.6, S: 'blueGold' }, { x: -8.4, z: -1.8, r: 1.6, S: 'blueApricot' }, { x: -0.2, z: 1.9, r: 1.0, S: 'pinkGreen' }, { x: 9.4, z: 2.6, r: 1.2, S: 'magLime' }, { x: -10.8, z: 2.4, r: 1.1, S: 'violetGold' }]) {
    const S = STORIES[zn.S];
    for (let i = 0; i < 34; i++) {
      const a = R() * 6.28, r = Math.pow(R(), 0.7) * zn.r * 1.6, x = zn.x + Math.cos(a) * r, z = zn.z + Math.sin(a) * r;
      if (R() < Math.exp(-((r / zn.r) ** 2)) + 0.1) scatterAround(S, zn.x, zn.z, R() < 0.5 ? 'A' : 'B', x, z);
    }
  }
  // —— 岛缘花带：按 51° 一段轮换撞色组，每段里 A/B 每 17° 交替；外高内低 ——
  {
    const order = ['coralBlue', 'violetGold', 'blueGold', 'redBlush', 'magLime', 'roofLime', 'blueApricot'];
    for (let i = 0; i < 240; i++) {
      const d = R() * 360; if (Math.abs(d - GATE_A) < 6) continue;
      const f = 0.89 + R() * 0.055, [x, z] = polar(d, f);
      if (inTerrace(x, z, 0.2) || blocked(x, z, 0.05) || inPond(x, z, 0.3) || onGravel(x, z, 0.05)) continue;
      const S = STORIES[order[Math.floor(d / (360 / 7)) % 7]], side = Math.floor(d / 17) % 2 ? 'A' : 'B';
      clumpOf(S, side, f > 0.925 ? 'tall' : f > 0.905 ? 'mid' : 'low', x, z, (xx, zz) => !inTerrace(xx, zz, 0.1) && !onGravel(xx, zz, 0.02) && !inPond(xx, zz, 0.2) && Math.hypot(xx / RX, zz / RZ) < 0.95);
    }
  }
  // —— 窗台花箱 / 阳台：珊瑚箱配钴蓝花，钴蓝箱配奶黄 + 珊瑚（箱与花撞色） ——
  for (const w of windowBoxes) {
    const n = w.kind === 'balcony' ? 9 : 6;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n - 0.5, x = w.x + t * w.w, z = w.z + (R() - 0.5) * 0.06;
      const sp = w.kind === 'coral' ? pick(['delph', 'mWhite', 'agap', 'mBlue']) : w.kind === 'blue' ? pick(['tulip', 'ranCoral', 'mButter', 'mCoral']) : pick(['mBlush', 'mWhite', 'ranCoral', 'plume']);
      plant(sp, x, z, SPECIES[sp][0] === 'mound' ? 0.75 : 0.5, w.y);
    }
  }
  for (const d of decorFlowers) plant(d.sp, d.x, d.z, d.s, d.y);
  scene.add(K.instances(roseHeadGeo(), K.flowerMat({ rim: '#ffffff', rimAmt: 0.2, selfGlow: 0.16, sway: 0.01, baseGlow: 0.1 }), decorHeads));
  scene.add(K.instances(new THREE.IcosahedronGeometry(0.085, 0), std({ color: '#ffffff', roughness: 0.85, flatShading: true }), decorLeaves));
  // 草丛
  const grass = [];
  for (let i = 0; i < 650; i++) {
    const x = (R() - 0.5) * 32, z = (R() - 0.5) * 24;
    if (Math.hypot(x / RX, z / RZ) > 0.88 || !free(x, z, 0.15) || inBed(x, z)) continue;
    grass.push({ x, y: knollH(x, z), z, ry: R() * 6, s: 0.55 + R() * 0.4 });
  }
  const mats = {
    def: K.flowerMat({ rim: '#ffffff', rimAmt: 0.16, baseGlow: 0.1 }),
    glow: K.flowerMat({ rim: '#ffffff', rimAmt: 0.2, selfGlow: 0.18, baseGlow: 0.12 }),
    blue: K.flowerMat({ rim: '#c8d4ff', rimAmt: 0.35, selfGlow: 0.25, baseGlow: 0.1 }),
  };
  for (const [key, pts] of bins) {
    const [geo, col] = key.split('|');
    const mat = geo === 'delphinium' || geo === 'clematis' || geo === 'lavender' ? mats.blue : geo === 'cosmos' || geo === 'celosia' || geo === 'plume' || geo === 'fern' ? mats.def : mats.glow;
    scene.add(K.instances(F[geo](col), mat, pts));
  }
  scene.add(K.instances(F.grass('#5a8a40'), mats.def, grass));

  // ── 旗帜飘动 ──
  ctx.onTick((dt, t) => flags.forEach((f, i) => { f.rotation.y = f.userData.ry + Math.sin(t * 1.7 + i * 1.3) * 0.28; f.scale.x = 1 + Math.sin(t * 3.1 + i) * 0.06; }));

  progress(0.96, '准备舞会…');

  // ═════════════════════════════════════════════════════════
  //  城堡
  // ═════════════════════════════════════════════════════════
  function buildCastle() {
    const G = new THREE.Group();
    const y0 = TER_H;

    // —— 主楼（入口门廊偏左）：楼层加高，窗户放大，一楼是落地长窗 ——
    const H = { x0: -3.9, x1: 2.5, z0: -8.8, z1: -5.4 };
    const hw = H.x1 - H.x0, hd = H.z1 - H.z0, hcx = (H.x0 + H.x1) / 2, hcz = (H.z0 + H.z1) / 2;
    const F1 = 1.65, F2 = 1.75, F3 = 1.4, hTop = y0 + F1 + F2 + F3;
    G.add(K.mesh(K.boxGeo(hw, F1, hd), M.wallRose, [hcx, y0 + F1 / 2, hcz]));
    G.add(K.mesh(K.boxGeo(hw, F2 + F3, hd), M.wall, [hcx, y0 + F1 + (F2 + F3) / 2, hcz]));
    band(G, hw, hd, y0 + F1, hcx, hcz, 0.1);
    band(G, hw, hd, y0 + F1 + F2, hcx, hcz, 0.07);
    band(G, hw, hd, hTop, hcx, hcz, 0.16);
    const hr = 2.7, hd2 = hd + 0.36;
    G.add(K.mesh(K.frustumGeo(hw + 0.36, hr, hd2, hd2 / 2 - 0.02, hd2 / 2 - 0.02), M.roof, [hcx, hTop + 0.08 + hr / 2, hcz]));
    cresting(G, hcx - (hw - hd) / 2, hcx + (hw - hd) / 2, hTop + 0.08 + hr, hcz);
    [-2.97, 0.42, 1.42].forEach((x, i) => {
      G.add(place(B.windowUnit({ w: 0.78, h: 1.3, arch: 'segment', frame: M.trim, glass: M.glass, keystone: M.gold }), x, y0 + 0.12, H.z1));
      G.add(place(B.windowUnit({ w: 0.82, h: 1.38, arch: 'round', frame: M.trim, glass: i === 2 ? M.glass2 : M.glass, keystone: M.gold }), x, y0 + F1 + 0.16, H.z1));
      windowBox(G, x, y0 + F1 + 0.06, H.z1, 1.0, i === 2 ? M.delph : M.coral);
      G.add(place(B.windowUnit({ w: 0.68, h: 0.9, arch: 'segment', frame: M.trim, glass: M.glass2, hood: true }), x, y0 + F1 + F2 + 0.18, H.z1));
    });
    for (const x of [-3.1, 1.25]) dormer(G, x, hTop, H.z1 + 0.1, 1.12, M.roof);
    chimney(G, -3.0, -7.9, hTop, 2.4);
    chimney(G, 1.9, -8.15, hTop, 2.7);

    // 入口门廊：向前凸出 + 尖山墙 + 玫瑰窗 + 暖光玻璃大门 + 壁灯 + 玫瑰花环
    const bx0 = STAIR_X - 1.15, bx1 = STAIR_X + 1.15, bz1 = -4.75, bz0 = -5.9, bw = bx1 - bx0, bd = bz1 - bz0, bTop = y0 + 5.4;
    G.add(K.mesh(K.boxGeo(bw, F1, bd), M.wallRose, [STAIR_X, y0 + F1 / 2, (bz0 + bz1) / 2]));
    G.add(K.mesh(K.boxGeo(bw, bTop - y0 - F1, bd), M.wall, [STAIR_X, (y0 + F1 + bTop) / 2, (bz0 + bz1) / 2]));
    band(G, bw, bd, y0 + F1, STAIR_X, (bz0 + bz1) / 2, 0.1);
    band(G, bw, bd, bTop, STAIR_X, (bz0 + bz1) / 2, 0.12);
    quoins(G, bw, bd, y0 + F1, bTop, (bz0 + bz1) / 2, STAIR_X);
    B.gableRoof(G, { w: bw + 0.12, d: 2.4, rise: 2.1, y: bTop + 0.06, x: STAIR_X, z: bz1 - 1.2, over: 0.2, t: 0.1, wall: M.wall, trim: M.trim, roof: M.roof3, capMat: M.gold });
    finial(G, STAIR_X, bTop + 2.3, bz1 + 0.05, null, 0.6);
    G.add(place(B.windowUnit({ w: 0.86, h: 0.86, arch: 'circle', frame: M.gold, glass: M.glass2, f: 0.07, sill: false }), STAIR_X, bTop + 0.28, bz1));
    G.add(place(B.windowUnit({ w: 1.12, h: 1.52, arch: 'round', frame: M.gold, glass: M.glassDoor, f: 0.09, sill: false }), STAIR_X, y0, bz1));
    for (const s of [-1, 1]) wallLantern(G, STAIR_X + s * 0.86, y0 + 1.25, bz1);
    G.add(K.mesh(K.boxGeo(1.8, 0.07, 0.55), M.trim, [STAIR_X, y0 + F1 + 0.04, bz1 + 0.27]));
    // 二楼阳台：白色宝瓶栏杆（也是“塔楼远眺”镜头的前景）
    { const rl = B.railing(1.8, 0.42, M.trim, { gap: 0.15, baluster: B.balusterGeo() }); rl.position.set(STAIR_X, y0 + F1 + 0.07, bz1 + 0.5); G.add(rl);
      for (const s of [-1, 1]) G.add(K.mesh(K.boxGeo(0.12, 0.5, 0.12), M.trim, [STAIR_X + s * 0.9, y0 + F1 + 0.32, bz1 + 0.5])); }
    windowBoxes.push({ x: STAIR_X, y: y0 + F1 + 0.08, z: bz1 + 0.42, w: 1.5, ry: 0, kind: 'balcony' });
    G.add(place(B.windowUnit({ w: 0.95, h: 1.45, arch: 'round', frame: M.trim, glass: M.glass, keystone: M.gold }), STAIR_X, y0 + F1 + 0.14, bz1));
    G.add(place(B.windowUnit({ w: 0.78, h: 0.95, arch: 'segment', frame: M.trim, glass: M.glass2 }), STAIR_X, y0 + F1 + F2 + 0.15, bz1));
    // 门洞玫瑰花环 + 门廊两侧爬藤
    climbArc(STAIR_X, y0 + 0.97, bz1, 0.84);
    climbWall(STAIR_X - 0.84, bz1, y0, y0 + 0.97, 0.18);
    climbWall(STAIR_X + 0.84, bz1, y0, y0 + 0.97, 0.18);
    climbWall(bx0 + 0.3, bz1, y0 + 0.9, y0 + 4.3, 0.3);
    climbWall(bx1 - 0.3, bz1, y0 + 1.0, y0 + 2.6, 0.22);

    // 主楼左前角的悬挑小塔
    tower(G, { x: H.x0 + 0.02, z: H.z1 + 0.02, r: 0.42, y0: y0 + 3.15, y1: y0 + 5.45, roof: M.roof2, spireH: 1.9, corbel: false, hang: 0.6, flag: null, seg: 14,
      windows: [{ a: 0.2, y: 0.9, w: 0.27, h: 0.52 }] });

    // —— 主塔（最高，偏右） ——
    tower(G, { x: 3.4, z: -7.4, r: 1.2, y0, y1: 8.8, roof: M.roof, spireH: 4.0, flag: P.coral, balcony: 5.5,
      windows: [{ a: 0.15, y: 1.3 }, { a: -0.5, y: 2.75 }, { a: 1.5, y: 3.4 }, { a: -0.1, y: 4.55, w: 0.66, h: 1.25 }, { a: 0.25, y: 6.1, w: 0.55, h: 0.95 }, { a: -0.4, y: 7.0, w: 0.42, h: 0.42, arch: 'circle' }] });
    climbTower(3.4, -7.4, 1.2, -0.62, y0 + 0.2, y0 + 4.2);
    tower(G, { x: 3.4 + Math.sin(0.95) * 1.48, z: -7.4 + Math.cos(0.95) * 1.48, r: 0.36, y0: 7.15, y1: 8.15, roof: M.roof3, spireH: 1.5, corbel: false, hang: 0.55, flag: null, seg: 12,
      windows: [{ a: 0.95, y: 0.3, w: 0.2, h: 0.38 }] });

    // —— 左翼（较矮，双坡屋顶） ——
    const W = { x0: -9.0, x1: H.x0, z0: -8.6, z1: -5.65 }, ww = W.x1 - W.x0, wd = W.z1 - W.z0, wcx = (W.x0 + W.x1) / 2, wcz = (W.z0 + W.z1) / 2;
    const wTop = y0 + 1.6 + 1.6;
    G.add(K.mesh(K.boxGeo(ww, 1.6, wd), M.wallRose, [wcx, y0 + 0.8, wcz]));
    G.add(K.mesh(K.boxGeo(ww, 1.6, wd), M.wall, [wcx, y0 + 1.6 + 0.8, wcz]));
    band(G, ww, wd, y0 + 1.6, wcx, wcz, 0.09);
    band(G, ww, wd, wTop, wcx, wcz, 0.13);
    B.gableRoof(G, { w: wd + 0.1, d: ww, rise: 1.85, y: wTop + 0.05, x: wcx, z: wcz, rot: Math.PI / 2, over: 0.22, t: 0.1, wall: M.wall, trim: M.trim, roof: M.roof2, capMat: M.gold });
    [-7.6, -6.6, -5.6, -4.75].forEach((x, i) => {
      G.add(place(B.windowUnit({ w: 0.7, h: 1.12, arch: 'segment', frame: M.trim, glass: M.glass, keystone: M.gold }), x, y0 + 0.26, W.z1));
      G.add(place(B.windowUnit({ w: 0.72, h: 1.22, arch: i % 2 ? 'round' : 'segment', frame: M.trim, glass: i % 2 ? M.glass2 : M.glass }), x, y0 + 1.6 + 0.13, W.z1));
      if (i !== 2) windowBox(G, x, y0 + 1.6 + 0.07, W.z1, 0.92, i % 2 ? M.coral : M.delph);
    });
    wallLantern(G, -6.1, y0 + 1.15, W.z1);
    for (const x of [-7.45, -5.2]) dormer(G, x, wTop, W.z1 + 0.1, 0.95, M.roof2);
    chimney(G, -4.55, -7.8, wTop, 2.2);

    // 左前角胖塔（中等高度）+ 爬藤玫瑰
    tower(G, { x: -9.35, z: -5.95, r: 1.35, y0, y1: 6.6, roof: M.roof3, spireH: 3.4, flag: P.delph,
      windows: [{ a: 0.25, y: 1.3, w: 0.62 }, { a: -0.45, y: 2.6 }, { a: 0.4, y: 3.75, w: 0.66, h: 1.15 }, { a: -1.3, y: 2.0 }, { a: -0.1, y: 5.0, w: 0.4, h: 0.4, arch: 'circle' }] });
    climbTower(-9.35, -5.95, 1.35, 0.85, y0 + 0.1, y0 + 4.6);
    // 左翼后方细高塔
    tower(G, { x: -5.7, z: -9.25, r: 0.72, y0, y1: 8.0, roof: M.roof, spireH: 3.0, flag: P.butter, seg: 16,
      windows: [{ a: 0.3, y: 3.1, w: 0.4, h: 0.75 }, { a: -0.4, y: 4.6, w: 0.4, h: 0.75 }, { a: 0.1, y: 6.2, w: 0.32, h: 0.32, arch: 'circle' }] });

    // —— 右翼（下一级露台，四坡屋顶） ——
    const ry0 = TER2_H;
    const Q = { x0: 5.1, x1: 9.1, z0: -8.6, z1: -5.3 }, qw = Q.x1 - Q.x0, qd = Q.z1 - Q.z0, qcx = (Q.x0 + Q.x1) / 2, qcz = (Q.z0 + Q.z1) / 2;
    const qTop = ry0 + 1.65 + 1.6;
    G.add(K.mesh(K.boxGeo(qw, 1.65, qd), M.wallRose, [qcx, ry0 + 0.825, qcz]));
    G.add(K.mesh(K.boxGeo(qw, 1.6, qd), M.wall, [qcx, ry0 + 1.65 + 0.8, qcz]));
    band(G, qw, qd, ry0 + 1.65, qcx, qcz, 0.09);
    band(G, qw, qd, qTop, qcx, qcz, 0.14);
    const qd2 = qd + 0.34;
    G.add(K.mesh(K.frustumGeo(qw + 0.34, 2.0, qd2, qd2 / 2 - 0.02, qd2 / 2 - 0.02), M.roof3, [qcx, qTop + 0.07 + 1.0, qcz]));
    cresting(G, qcx - (qw - qd) / 2, qcx + (qw - qd) / 2, qTop + 2.07, qcz);
    [5.75, 6.65, 7.55].forEach((x, i) => {
      if (i === 1) G.add(place(B.windowUnit({ w: 0.76, h: 1.42, arch: 'round', frame: M.gold, glass: M.glassDoor, f: 0.08, sill: false }), x, ry0 + 0.06, Q.z1));
      else G.add(place(B.windowUnit({ w: 0.7, h: 1.12, arch: 'round', frame: M.trim, glass: M.glass, keystone: M.gold }), x, ry0 + 0.3, Q.z1));
      G.add(place(B.windowUnit({ w: 0.7, h: 1.22, arch: 'segment', frame: M.trim, glass: i === 1 ? M.glass2 : M.glass }), x, ry0 + 1.65 + 0.13, Q.z1));
      windowBox(G, x, ry0 + 1.65 + 0.06, Q.z1, 0.88, i === 1 ? M.coral : M.delph);
    });
    for (const s of [-1, 1]) wallLantern(G, 6.65 + s * 0.47, ry0 + 1.2, Q.z1, 0.75);
    climbWall(8.16, Q.z1, ry0, qTop - 0.15, 0.2);
    dormer(G, 6.2, qTop, Q.z1 + 0.08, 0.95, M.roof3);
    chimney(G, 8.2, -7.9, qTop, 1.9);
    // 右前角方塔 + 金字塔尖顶
    squareTower(G, { x: 9.2, z: -5.6, w: 1.7, y0: ry0, y1: 6.5, roof: M.roof, spireH: 3.2, flag: P.magenta });
    // 主塔与右翼之间的连廊
    G.add(K.mesh(K.boxGeo(1.0, 3.8, 1.8), M.wall, [4.85, ry0 + 1.9, -7.0]));
    band(G, 1.0, 1.8, ry0 + 3.8, 4.85, -7.0, 0.1);
    G.add(K.mesh(K.frustumGeo(1.25, 0.9, 2.05, 0.6, 0.4), M.roof2, [4.85, ry0 + 3.85 + 0.45, -7.0]));
    G.add(place(B.windowUnit({ w: 0.5, h: 0.95, arch: 'round', frame: M.trim, glass: M.glass }), 4.85, ry0 + 2.0, -6.1));
    return G;
  }

  // —— 爬藤玫瑰（墙面 / 塔身 / 门洞花环） ——
  function climbPoint(x, y, z, nx, nz, big = 1) {
    const out = 0.05 + R() * 0.08;
    if (R() < 0.55) climbHeads.push({ x: x + nx * out, y, z: z + nz * out, rx: (R() - 0.5) * 1.2, ry: Math.atan2(nx, nz) + (R() - 0.5), rz: (R() - 0.5) * 1.2, s: (0.55 + R() * 0.35) * big, c: ROSE_C[Math.floor(R() * ROSE_C.length)] });
    climbLeaves.push({ x: x + nx * (out - 0.02), y: y - 0.03, z: z + nz * (out - 0.02), rx: R() * 6, ry: R() * 6, s: [0.55 + R() * 0.35, 0.45 + R() * 0.25, 0.55 + R() * 0.35], c: R() < 0.25 ? '#a9c45a' : R() < 0.6 ? '#6f9f4c' : '#527f3d' });
  }
  function climbWall(x, zf, yA, yB, width = 0.25) {
    for (let y = yA; y < yB; y += 0.075) {
      const k = (y - yA) / (yB - yA), wv = width * (1 - k * 0.45);
      for (let j = 0; j < 2; j++) climbPoint(x + Math.sin(y * 2.6 + x) * 0.08 + (R() - 0.5) * wv * 2, y, zf, 0, 1);
    }
  }
  function climbArc(cx, cy, zf, r) {
    for (let a = 0; a <= Math.PI + 0.001; a += 0.06) for (let j = 0; j < 2; j++) {
      const rr = r + (R() - 0.5) * 0.16;
      climbPoint(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, zf, 0, 1, 1.1);
    }
  }
  function climbTower(tx, tz, r, a0, yA, yB) {
    for (let y = yA; y < yB; y += 0.07) for (let j = 0; j < 2; j++) {
      const k = (y - yA) / (yB - yA), a = a0 + Math.sin(y * 1.9) * 0.12 + (R() - 0.5) * 0.32 * (1 - k * 0.4);
      const nx = Math.sin(a), nz = Math.cos(a);
      climbPoint(tx + nx * r, y, tz + nz * r, nx, nz);
    }
  }
  function wallLantern(G, x, y, zf, s = 1) {
    const L = new THREE.Group(); L.position.set(x, y, zf); L.scale.setScalar(s);
    L.add(K.mesh(K.boxGeo(0.08, 0.14, 0.03), M.iron, [0, 0, 0.015]));
    L.add(K.mesh(K.boxGeo(0.025, 0.025, 0.16), M.iron, [0, 0.05, 0.1]));
    L.add(K.mesh(K.cylGeo(0.07, 0.055, 0.17, 6), M.lampGlass, [0, -0.04, 0.19], null, null, { cast: false }));
    L.add(K.mesh(new THREE.ConeGeometry(0.095, 0.08, 6), M.iron, [0, 0.085, 0.19]));
    L.add(K.mesh(new THREE.SphereGeometry(0.02, 6, 4), M.iron, [0, 0.14, 0.19]));
    G.add(L);
  }

  // —— 城堡构件 ——
  function place(obj, x, y, z) { obj.position.set(x, y, z + 0.005); return obj; }
  function band(G, w, d, y, cx, cz, size) {
    G.add(K.mesh(K.boxGeo(w + size * 1.2, size * 0.55, d + size * 1.2), M.trim, [cx, y + size * 0.2, cz]));
  }
  function quoins(G, w, d, y0, y1, cz, cx = 0) {
    for (const sx of [-1, 1]) {
      let k = 0;
      for (let y = y0 + 0.1; y < y1 - 0.1; y += 0.3, k++) {
        const big = k % 2 === 0;
        G.add(K.mesh(K.boxGeo(big ? 0.36 : 0.24, 0.24, 0.05), M.trim, [cx + sx * (w / 2 - (big ? 0.18 : 0.12)), y + 0.12, cz + d / 2 + 0.025]));
      }
    }
  }
  function cresting(G, xa, xb, y, z) {
    for (let x = xa; x <= xb + 0.01; x += 0.2) G.add(K.mesh(new THREE.ConeGeometry(0.022, 0.16, 4), M.gold, [x, y + 0.08, z]));
    for (const x of [xa, xb]) { G.add(K.mesh(new THREE.SphereGeometry(0.05, 8, 6), M.gold, [x, y + 0.06, z])); G.add(K.mesh(new THREE.ConeGeometry(0.02, 0.4, 5), M.gold, [x, y + 0.3, z])); }
  }
  function dormer(G, x, y, zf, s, roofMat) {
    const D = new THREE.Group(); D.position.set(x, y, zf); D.scale.setScalar(s);
    D.add(K.mesh(K.boxGeo(0.72, 0.85, 1.1), M.wall, [0, 0.42, -0.55]));
    B.gableRoof(D, { w: 0.8, d: 1.2, rise: 0.62, y: 0.85, z: -0.55, over: 0.08, t: 0.07, wall: M.wall, trim: M.trim, roof: roofMat, capMat: M.gold });
    const dw = B.windowUnit({ w: 0.44, h: 0.6, arch: 'round', frame: M.trim, glass: M.glass, f: 0.05, sill: false }); dw.position.set(0, 0.2, 0.005); D.add(dw);
    D.add(K.mesh(new THREE.ConeGeometry(0.02, 0.32, 5), M.gold, [0, 1.62, 0.02]));
    G.add(D);
  }
  function chimney(G, x, z, y, h) {
    G.add(K.mesh(K.boxGeo(0.42, h, 0.52), M.wallRose, [x, y + h / 2, z]));
    G.add(K.mesh(K.boxGeo(0.52, 0.1, 0.62), M.trim, [x, y + h + 0.05, z]));
    for (const dx of [-0.1, 0.1]) G.add(K.mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.22, 8), M.terracotta, [x + dx, y + h + 0.2, z]));
  }
  function windowBox(G, x, y, z, w, mat) {
    G.add(K.mesh(K.boxGeo(w, 0.15, 0.2), mat, [x, y - 0.12, z + 0.15]));
    windowBoxes.push({ x, y: y - 0.05, z: z + 0.15, w: w - 0.1, ry: 0, kind: mat === M.delph ? 'blue' : 'coral' });
  }
  // 迪士尼式尖顶：内凹的锥面 + 底部外翻檐口（LatheGeometry）
  function spireGeo(R0, h, seg = 20, k = 1.75) {
    const pts = [new THREE.Vector2(R0 * 0.62, -0.03)];
    for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push(new THREE.Vector2(Math.max(0.003, R0 * Math.pow(1 - t, k)), t * h)); }
    const g = new THREE.LatheGeometry(pts, seg), uv = g.attributes.uv, L = Math.hypot(R0, h);
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.PI * 2 * R0 * 0.75, uv.getY(i) * L);
    return g;
  }
  function finial(G, x, y, z, flagColor, s = 1) {
    G.add(K.mesh(new THREE.SphereGeometry(0.07 * s, 10, 8), M.gold, [x, y + 0.02, z]));
    G.add(K.mesh(new THREE.CylinderGeometry(0.012 * s, 0.022 * s, 0.9 * s, 6), M.gold, [x, y + 0.45 * s, z]));
    G.add(K.mesh(new THREE.SphereGeometry(0.035 * s, 8, 6), M.gold, [x, y + 0.92 * s, z]));
    if (flagColor) {
      const f = new THREE.Mesh(flagGeo(), flagMat(flagColor));
      f.position.set(x, y + 0.84 * s, z); f.userData.keep = true; f.userData.ry = 0.6 + flags.length * 0.9;
      G.add(f); flags.push(f);
    }
  }
  function flagGeo() {
    if (M._flagGeo) return M._flagGeo;
    const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0.62, -0.02); s.lineTo(0.46, -0.13); s.lineTo(0.62, -0.24); s.lineTo(0, -0.26); s.closePath();
    return (M._flagGeo = new THREE.ShapeGeometry(s));
  }
  function flagMat(c) { return std({ color: c, roughness: 0.7, side: THREE.DoubleSide, emissive: c, emissiveIntensity: 0.12 }); }
  function tower(G, o) {
    const { x, z, r, y0, y1, roof, spireH, seg = 20, corbel = true, windows = [] } = o;
    const T = new THREE.Group(); T.position.set(x, 0, z); G.add(T);
    T.add(K.mesh(K.cylGeo(r, r, y1 - y0, seg), M.wall, [0, (y0 + y1) / 2, 0]));
    if (o.hang) {
      // 悬挑小塔：下方倒锥形托座
      T.add(K.mesh(new THREE.ConeGeometry(r, o.hang, seg).rotateX(Math.PI), M.wallRose, [0, y0 - o.hang / 2, 0]));
      T.add(K.mesh(K.cylGeo(r + 0.05, r + 0.05, 0.08, seg), M.trim, [0, y0 + 0.04, 0]));
    } else {
      T.add(K.mesh(K.cylGeo(r + 0.06, r + 0.09, 1.0, seg), M.wallRose, [0, y0 + 0.5, 0]));
      T.add(K.mesh(K.cylGeo(r + 0.1, r + 0.1, 0.08, seg), M.trim, [0, y0 + 1.02, 0]));
    }
    let sy = y1, R0 = r + 0.2;
    if (corbel) {
      T.add(K.mesh(K.cylGeo(r + 0.2, r + 0.2, 0.32, seg), M.trim, [0, y1 + 0.16, 0]));
      const n = Math.round(seg * 1.1);
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; T.add(K.mesh(new THREE.BoxGeometry(0.1, 0.24, 0.16), M.trim, [Math.sin(a) * (r + 0.07), y1 - 0.1, Math.cos(a) * (r + 0.07)], [0, a, 0])); }
      sy = y1 + 0.3; R0 = r + 0.36;
    }
    T.add(K.mesh(spireGeo(R0, spireH, seg), roof, [0, sy, 0]));
    T.add(K.mesh(new THREE.TorusGeometry(R0 * 0.985, 0.03, 4, seg * 2).rotateX(Math.PI / 2), M.gold, [0, sy + 0.01, 0]));
    finial(T, 0, sy + spireH - 0.02, 0, o.flag, Math.max(0.55, Math.min(1, r)));
    if (o.balcony) {
      const by = o.balcony;
      T.add(K.mesh(K.cylGeo(r + 0.42, r + 0.42, 0.08, seg * 2), M.trim, [0, by, 0]));
      T.add(K.mesh(new THREE.ConeGeometry(r + 0.42, 0.35, seg * 2, 1, true).rotateX(Math.PI), M.wallRose, [0, by - 0.215, 0]));
      T.add(K.mesh(new THREE.TorusGeometry(r + 0.4, 0.018, 4, seg * 3).rotateX(Math.PI / 2), M.gold, [0, by + 0.36, 0]));
      const n = 40;
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; T.add(K.mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.32, 4), M.iron, [Math.sin(a) * (r + 0.4), by + 0.2, Math.cos(a) * (r + 0.4)])); }
    }
    for (const w of windows) {
      const wu = B.windowUnit({ w: w.w ?? 0.58, h: w.h ?? 1.05, arch: w.arch ?? 'round', frame: M.trim, glass: (w.a * 10 | 0) % 2 ? M.glass2 : M.glass, f: 0.06, sill: (w.arch ?? 'round') !== 'circle' });
      wu.position.set(Math.sin(w.a) * (r + 0.035), y0 + w.y, Math.cos(w.a) * (r + 0.035)); wu.rotation.y = w.a; T.add(wu);
    }
    return T;
  }
  function squareTower(G, o) {
    const { x, z, w, y0, y1, roof, spireH } = o;
    const T = new THREE.Group(); T.position.set(x, 0, z); G.add(T);
    T.add(K.mesh(K.boxGeo(w, 1.2, w), M.wallRose, [0, y0 + 0.6, 0]));
    T.add(K.mesh(K.boxGeo(w - 0.02, y1 - y0 - 1.2, w - 0.02), M.wall, [0, (y0 + 1.2 + y1) / 2, 0]));
    band(T, w, w, y0 + 1.2, 0, 0, 0.09);
    band(T, w, w, y1, 0, 0, 0.16);
    quoins(T, w, w, y0 + 1.2, y1, 0, 0);
    T.add(K.mesh(K.frustumGeo(w + 0.5, 0.36, w + 0.5, 0.32, 0.32), roof, [0, y1 + 0.18 + 0.05, 0]));
    const pw = w - 0.12;
    T.add(K.mesh(K.frustumGeo(pw, spireH, pw, pw / 2 - 0.003, pw / 2 - 0.003), roof, [0, y1 + 0.41 + spireH / 2, 0]));
    finial(T, 0, y1 + 0.41 + spireH - 0.03, 0, o.flag, 0.85);
    for (const [fx, fz, ry] of [[0, w / 2, 0], [w / 2, 0, Math.PI / 2]]) {
      for (const [y, h, arch] of [[y0 + 1.5, 1.1, 'round'], [y0 + 3.15, 1.2, 'round'], [y1 - 0.85, 0.46, 'circle']]) {
        const wu = B.windowUnit({ w: arch === 'circle' ? 0.46 : 0.64, h, arch, frame: M.trim, glass: arch === 'circle' ? M.glass2 : M.glass, f: 0.06, keystone: arch === 'round' ? M.gold : null, sill: arch !== 'circle' });
        wu.position.set(fx + Math.sin(ry) * 0.005, y, fz + Math.cos(ry) * 0.005); wu.rotation.y = ry; T.add(wu);
      }
    }
    // 屋顶上的小老虎窗
    const dw = new THREE.Group(); dw.position.set(0, y1 + 0.6, w / 2 - 0.25);
    dw.add(K.mesh(K.boxGeo(0.4, 0.5, 0.5), M.wall, [0, 0.25, -0.15]));
    B.gableRoof(dw, { w: 0.46, d: 0.56, rise: 0.36, y: 0.5, z: -0.15, over: 0.05, t: 0.05, roof, trim: M.trim, wall: M.wall, capMat: M.gold });
    const ww = B.windowUnit({ w: 0.2, h: 0.3, arch: 'round', frame: M.trim, glass: M.glass2, f: 0.04, sill: false }); ww.position.set(0, 0.08, 0.105); dw.add(ww);
    T.add(dw);
  }

  // —— 露台 + 台阶 + 栏杆 ——
  function buildTerraces() {
    const G = new THREE.Group();
    const ext = (poly, h, mat) => {
      const g = new THREE.ExtrudeGeometry(new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z))), { depth: h, bevelEnabled: false });
      g.rotateX(-Math.PI / 2); G.add(K.mesh(g, mat));
      const top = new THREE.ShapeGeometry(new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z))));
      top.rotateX(-Math.PI / 2); top.translate(0, h + 0.004, 0); flatUV(top);
      G.add(K.mesh(top, M.paving, null, null, null, { cast: false }));
      // 压顶线脚
      for (let i = 0; i < poly.length; i++) {
        const a = poly[i], b = poly[(i + 1) % poly.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        G.add(K.mesh(K.boxGeo(len + 0.1, 0.07, 0.14), M.trim, [(a[0] + b[0]) / 2, h + 0.03, (a[1] + b[1]) / 2], [0, Math.atan2(-(b[1] - a[1]), b[0] - a[0]), 0]));
      }
    };
    ext(TER1, TER_H, M.wallRose);
    ext(TER2, TER2_H, M.wallRose);
    for (let i = 0; i < 5; i++) {
      const h = TER_H - i * 0.2;
      G.add(K.mesh(K.boxGeo(2.6 - i * 0.05, h, 0.28), M.marble, [STAIR_X, h / 2, -3.8 + 0.14 + i * 0.28]));
    }
    for (let i = 0; i < 3; i++) {
      const h = TER2_H - i * 0.167;
      G.add(K.mesh(K.boxGeo(1.4, h, 0.28), M.marble, [6.7, h / 2, -4.7 + 0.14 + i * 0.28]));
    }
    // 台阶两侧：左边雕像基座，右边花瓶（不对称）
    G.add(K.mesh(K.boxGeo(0.34, 0.7, 1.6), M.wallRose, [STAIR_X - 1.42, 0.35, -3.0]));
    G.add(K.mesh(K.boxGeo(0.34, 0.7, 1.6), M.wallRose, [STAIR_X + 1.42, 0.35, -3.0]));
    roseVase(G, STAIR_X - 1.42, 0.7, -2.35, 0.6);
    { const u = urn(false); u.scale.setScalar(0.62); u.position.set(STAIR_X + 1.42, 0.7, -2.35); G.add(u); }
    const bal = B.balusterGeo();
    const balRun = (a, b, y) => {
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]), r = new THREE.Group();
      r.add(B.railing(len, 0.42, M.trim, { gap: 0.15, baluster: bal }));
      const posts = Math.max(1, Math.round(len / 2.0));
      for (let i = 0; i <= posts; i++) {
        const x = -len / 2 + (i / posts) * len;
        r.add(K.mesh(K.boxGeo(0.18, 0.52, 0.18), M.trim, [x, 0.26, 0]));
        if ((i + Math.round(a[0])) % 3 === 0) { const u = urn(false); u.scale.setScalar(0.45); u.position.set(x, 0.52, 0); r.add(u); }
      }
      r.position.set((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2); r.rotation.y = Math.atan2(-(b[1] - a[1]), b[0] - a[0]);
      G.add(r);
    };
    balRun([-7.85, -4.6], [-3.45, -4.6], TER_H);
    balRun([-3.35, -4.45], [-3.0, -3.9], TER_H);
    balRun([0.45, -3.9], [0.8, -4.38], TER_H);
    balRun([0.9, -4.4], [4.6, -4.4], TER_H);
    balRun([4.8, -4.8], [6.0, -4.8], TER2_H);
    balRun([7.4, -4.8], [9.8, -4.8], TER2_H);
    scene.add(K.bake(G));
  }

  // ═════════════════════════════════════════════════════════
  //  旋转木马
  // ═════════════════════════════════════════════════════════
  function buildCarousel() {
    // 纯白 + 欧式浮雕：凹槽柱、圆章与垂花饰檐壁、浮雕盾形垂饰、带棱尖顶、白马
    // 夜里给白色一点暖光（只在有灯光的预设里生效），像被灯泡照亮的白瓷
    const Wt = ctx.glow(std({ color: '#fbf8f2', roughness: 0.4, emissive: '#ffe6c4' }), 0.1, 'lamp');
    const Ws = ctx.glow(std({ color: '#efe8dc', roughness: 0.55, emissive: '#ffe0b8' }), 0.07, 'lamp');   // 浮雕凹面（略暗的暖白，让浮雕显形）
    const G = new THREE.Group(); G.position.set(CC.x, 0, CC.z);
    G.add(K.mesh(new THREE.CylinderGeometry(2.32, 2.44, 0.14, 56), Ws, [0, 0.07, 0]));
    G.add(K.mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.12, 56), Wt, [0, 0.2, 0]));
    G.add(K.mesh(new THREE.TorusGeometry(2.21, 0.028, 5, 72).rotateX(Math.PI / 2), Wt, [0, 0.26, 0]));
    for (let i = 0; i < 64; i++) { const a = (i / 64) * Math.PI * 2; G.add(K.mesh(new THREE.BoxGeometry(0.05, 0.06, 0.04), Wt, [Math.sin(a) * 2.21, 0.17, Math.cos(a) * 2.21], [0, a, 0])); }
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; G.add(K.mesh(new THREE.SphereGeometry(0.035, 6, 4), M.uplight, [Math.cos(a) * 2.38, 0.15, Math.sin(a) * 2.38], null, null, { cast: false })); }
    scene.add(K.bake(G));

    const rot = new THREE.Group(); rot.position.set(CC.x, 0.26, CC.z); scene.add(rot);
    const add = (m) => { rot.add(m); return m; };
    add(K.mesh(new THREE.CylinderGeometry(2.05, 2.05, 0.08, 56), Wt, [0, 0.04, 0]));
    add(K.mesh(new THREE.TorusGeometry(2.05, 0.03, 5, 72).rotateX(Math.PI / 2), Wt, [0, 0.08, 0]));
    // 中心：凹槽柱 + 椭圆浮雕圆章（夜里透出暖光）
    add(K.mesh(new THREE.CylinderGeometry(0.5, 0.55, 0.3, 16), Ws, [0, 0.23, 0]));
    add(K.mesh(new THREE.CylinderGeometry(0.4, 0.4, 1.8, 24), Ws, [0, 1.28, 0]));
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; add(K.mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.72, 6), Wt, [Math.sin(a) * 0.41, 1.28, Math.cos(a) * 0.41])); }
    for (const y of [0.4, 2.18]) add(K.mesh(new THREE.TorusGeometry(0.45, 0.04, 6, 28).rotateX(Math.PI / 2), Wt, [0, y, 0]));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.26;
      add(K.mesh(new THREE.TorusGeometry(0.15, 0.025, 6, 20), Wt, [Math.sin(a) * 0.45, 1.3, Math.cos(a) * 0.45], [0, a, 0], [1, 1.45, 1]));
      add(K.mesh(new THREE.CircleGeometry(0.13, 16), M.mirror, [Math.sin(a) * 0.442, 1.3, Math.cos(a) * 0.442], [0, a, 0], [1, 1.45, 1], { cast: false }));
    }
    add(K.mesh(new THREE.CylinderGeometry(0.52, 0.44, 0.22, 16), Wt, [0, 2.3, 0]));
    add(K.mesh(new THREE.CylinderGeometry(0.2, 0.3, 1.1, 12), Ws, [0, 2.95, 0]));
    // 顶棚：白色带棱尖顶（双面，内侧就是天花）
    const roofPts = [];
    for (let i = 0; i <= 10; i++) { const t = i / 10; roofPts.push(new THREE.Vector2(Math.max(0.02, 2.42 * Math.pow(1 - t, 1.45)), 2.62 + t * 1.25)); }
    add(K.mesh(new THREE.LatheGeometry(roofPts, 48), ctx.glow(std({ color: '#fbf8f2', roughness: 0.45, side: THREE.DoubleSide, emissive: '#ffe6c4' }), 0.12, 'lamp')));
    const NW = 16, ribCurve = (a, off) => new THREE.CatmullRomCurve3(roofPts.slice(0, 10).map((q) => new THREE.Vector3(Math.sin(a) * (q.x + off), q.y + 0.01, Math.cos(a) * (q.x + off))));
    for (let i = 0; i < NW; i++) {
      const a = (i / NW) * Math.PI * 2;
      add(K.mesh(new THREE.TubeGeometry(ribCurve(a, 0.025), 14, 0.035, 5), Wt));
      // 棱间的小浮雕圆花
      const q = roofPts[3], a2 = a + Math.PI / NW;
      add(K.mesh(new THREE.TorusGeometry(0.07, 0.018, 4, 12), Wt, [Math.sin(a2) * (q.x + 0.03), q.y + 0.03, Math.cos(a2) * (q.x + 0.03)], [-0.85, a2, 0], null, { cast: false }));
    }
    // 檐壁：圆章 + 垂花饰（catenary）+ 上下线脚
    add(K.mesh(new THREE.CylinderGeometry(2.3, 2.3, 0.38, 64, 1, true), ctx.glow(std({ color: '#f6f1e8', roughness: 0.5, side: THREE.DoubleSide, emissive: '#ffe6c4' }), 0.1, 'lamp'), [0, 2.5, 0]));
    for (const [y, r] of [[2.32, 0.035], [2.68, 0.04], [2.62, 0.02]]) add(K.mesh(new THREE.TorusGeometry(2.32, r, 5, 72).rotateX(Math.PI / 2), Wt, [0, y, 0]));
    const MED = 12;
    for (let i = 0; i < MED; i++) {
      const a = (i / MED) * Math.PI * 2, a2 = ((i + 1) / MED) * Math.PI * 2;
      add(K.mesh(new THREE.TorusGeometry(0.08, 0.022, 5, 16), Wt, [Math.sin(a) * 2.33, 2.5, Math.cos(a) * 2.33], [0, a, 0]));
      add(K.mesh(new THREE.SphereGeometry(0.045, 8, 6), Wt, [Math.sin(a) * 2.32, 2.5, Math.cos(a) * 2.32], null, [1, 1, 0.6]));
      const sw = [];
      for (let k = 0; k <= 8; k++) { const t = k / 8, aa = a + (a2 - a) * t; sw.push(new THREE.Vector3(Math.sin(aa) * 2.335, 2.56 - Math.sin(Math.PI * t) * 0.16, Math.cos(aa) * 2.335)); }
      add(K.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(sw), 10, 0.022, 5), Wt, null, null, null, { cast: false }));
    }
    // 浮雕盾形垂饰
    const shield = new THREE.Shape();
    shield.moveTo(-0.11, 0); shield.lineTo(0.11, 0); shield.quadraticCurveTo(0.12, -0.14, 0, -0.22); shield.quadraticCurveTo(-0.12, -0.14, -0.11, 0);
    const shGeo = new THREE.ExtrudeGeometry(shield, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 1, curveSegments: 4 });
    const pend = [];
    for (let i = 0; i < 36; i++) { const a = (i / 36) * Math.PI * 2 + Math.PI / 36; const g = shGeo.clone(); K.xf(g, [0, 0, 0], [0, a, 0]); K.xf(g, [Math.sin(a) * 2.3, 2.33, Math.cos(a) * 2.3]); pend.push(g); }
    add(K.mesh(K.merge(pend), Wt, null, null, null, { cast: false }));
    // 顶冠：小圆亭
    add(K.mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.06, 16), Wt, [0, 3.86, 0]));
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; add(K.mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.26, 6), Wt, [Math.sin(a) * 0.25, 4.0, Math.cos(a) * 0.25])); }
    add(K.mesh(new THREE.SphereGeometry(0.3, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), Wt, [0, 4.13, 0], null, [1, 0.7, 1]));
    finial(rot, 0, 4.34, 0, '#ffffff', 0.7);
    // 灯泡：檐口一圈 + 每条棱上
    const bl = [];
    for (let i = 0; i < 36; i++) { const a = (i / 36) * Math.PI * 2 + Math.PI / 36; bl.push({ x: Math.sin(a) * 2.36, y: 2.7, z: Math.cos(a) * 2.36, s: 1.1 }); }
    for (let i = 0; i < NW; i++) for (let k = 1; k <= 4; k++) {
      const a = (i / NW) * Math.PI * 2, t = k / 5.2, r = 2.42 * Math.pow(1 - t, 1.45) + 0.07;
      bl.push({ x: Math.sin(a) * r, y: 2.62 + t * 1.25 + 0.04, z: Math.cos(a) * r, s: 0.8 });
    }
    rot.add(K.instances(new THREE.OctahedronGeometry(0.036, 0), M.cbulb, bl));
    // 白马：外圈 8 匹 + 内圈 4 匹，白色麻花立杆
    const horses = [];
    const horseMat = ctx.glow(std({ vertexColors: true, roughness: 0.38, emissive: '#ffe6c4' }), 0.1, 'lamp');
    const hGeo = [horseGeo(0), horseGeo(1)];
    const ring = (n, r, s, off) => {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + off, piv = new THREE.Group(); piv.rotation.y = a; rot.add(piv);
        piv.add(K.mesh(new THREE.CylinderGeometry(0.024, 0.024, 2.32, 8), Wt, [r, 1.2, 0]));
        for (let k = 0; k < 9; k++) piv.add(K.mesh(new THREE.TorusGeometry(0.03, 0.011, 4, 10).rotateX(Math.PI / 2 + 0.35), Wt, [r, 0.25 + k * 0.24, 0], null, null, { cast: false }));
        const h = new THREE.Mesh(hGeo[(i + (r < 1.2 ? 1 : 0)) % 2], horseMat);
        h.position.set(r, 0.5, 0); h.rotation.y = Math.PI; h.scale.setScalar(s); h.userData.keep = true; h.castShadow = false;
        piv.add(h); horses.push({ m: h, ph: i * 1.7 + r });
      }
    };
    ring(8, 1.55, 1.15, 0);
    ring(4, 0.98, 0.95, Math.PI / 4);
    K.bake(rot);
    ctx.onTick((dt, t) => {
      rot.rotation.y = t * 0.42;
      for (const h of horses) h.m.position.y = 0.42 + Math.sin(t * 2.3 + h.ph) * 0.12;
    });
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 4, 12), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.set(CC.x, 2, CC.z); scene.add(hit); ctx.pickables.push(hit);
  }
  function horseGeo(v) {
    // 全白；鬃毛、马鞍、缰绳用略暖的白区分出浮雕层次
    const body = '#fbf8f2', carve = '#efe7da', trimC = '#f7f2e9';
    const p = [], T = (g, c) => p.push(K.tint(g, c));
    T(K.xf(new THREE.SphereGeometry(0.16, 12, 8), [0, 0.5, 0], [0, 0, 0], [0.82, 0.9, 1.95]), body);
    T(K.xf(new THREE.SphereGeometry(0.13, 10, 7), [0, 0.55, 0.2]), body);
    T(K.beamGeo([0, 0.56, 0.22], [0, 0.82, 0.36], 0.075, 0.055, 8), body);
    T(K.beamGeo([0, 0.86, 0.36], [0, 0.77, 0.53], 0.06, 0.042, 8), body);
    T(K.xf(new THREE.SphereGeometry(0.06, 8, 6), [0, 0.86, 0.36]), body);
    for (const s of [-1, 1]) T(K.xf(new THREE.ConeGeometry(0.02, 0.07, 5), [s * 0.03, 0.94, 0.33], [-0.3, 0, s * 0.2]), body);
    // 浮雕鬃毛：一串卷曲的小球
    for (let k = 0; k < 7; k++) { const t = k / 6; T(K.xf(new THREE.SphereGeometry(0.035 - t * 0.008, 6, 4), [0, 0.9 - t * 0.3, 0.33 - t * 0.17]), carve); }
    // 卷曲马尾
    T(K.beamGeo([0, 0.52, -0.28], [0, 0.42, -0.42], 0.045, 0.03, 6), carve);
    T(K.beamGeo([0, 0.42, -0.42], [0, 0.28, -0.45], 0.03, 0.014, 6), carve);
    for (const s of [-1, 1]) {
      const f = s > 0 ? 0 : 0.05;
      T(K.beamGeo([s * 0.06, 0.45, 0.2], [s * 0.06, 0.33, 0.33 - f], 0.032, 0.026, 6), body);
      T(K.beamGeo([s * 0.06, 0.33, 0.33 - f], [s * 0.06, 0.2, 0.27 - f], 0.026, 0.022, 6), body);
      T(K.xf(new THREE.CylinderGeometry(0.026, 0.03, 0.04, 8), [s * 0.06, 0.19, 0.265 - f]), carve);
      T(K.beamGeo([s * 0.06, 0.45, -0.2], [s * 0.06, 0.28, -0.3], 0.036, 0.026, 6), body);
      T(K.beamGeo([s * 0.06, 0.28, -0.3], [s * 0.06, 0.1, -0.4 + f], 0.026, 0.022, 6), body);
      T(K.xf(new THREE.CylinderGeometry(0.026, 0.03, 0.04, 8), [s * 0.06, 0.09, -0.4 + f]), carve);
    }
    // 马鞍 + 带扇贝边的鞍垫 + 胸前花环 + 缰绳
    T(K.xf(new THREE.BoxGeometry(0.3, 0.018, 0.27), [0, 0.648, -0.02]), trimC);
    for (const s of [-1, 1]) {
      T(K.xf(new THREE.BoxGeometry(0.018, 0.13, 0.25), [s * 0.148, 0.59, -0.02], [0, 0, s * 0.12]), trimC);
      for (let k = 0; k < 5; k++) T(K.xf(new THREE.SphereGeometry(0.016, 5, 4), [s * 0.156, 0.522, -0.13 + k * 0.055]), carve);
    }
    T(K.xf(new THREE.BoxGeometry(0.2, 0.05, 0.18), [0, 0.675, -0.02]), trimC);
    T(K.xf(new THREE.TorusGeometry(0.1, 0.012, 4, 14, Math.PI), [0, 0.7, -0.02], [0, Math.PI / 2, 0]), carve);
    for (let k = 0; k < 6; k++) { const a = (k / 5) * Math.PI; T(K.xf(new THREE.SphereGeometry(0.02, 5, 4), [Math.cos(a) * 0.1, 0.6 - Math.sin(a) * 0.06, 0.27]), carve); }
    T(K.xf(new THREE.TorusGeometry(0.055, 0.009, 4, 12), [0, 0.8, 0.46], [0, Math.PI / 2, 0]), carve);
    T(K.xf(new THREE.TorusGeometry(0.045, 0.008, 4, 10), [0, 0.86, 0.4], [0.5, Math.PI / 2, 0]), carve);
    void v;
    return K.merge(p, true);
  }

  // ═════════════════════════════════════════════════════════
  //  喷泉（缩小一号，偏心）
  // ═════════════════════════════════════════════════════════
  function buildFountain() {
    const s = 0.82;
    const G = new THREE.Group(); G.position.set(FC.x, 0, FC.z); G.scale.setScalar(s);
    const lathe = (pts, mat, seg = 48) => K.mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg), mat);
    G.add(lathe([[2.15, 0.05], [2.2, 0.0], [2.62, 0.0], [2.68, 0.12], [2.6, 0.3], [2.7, 0.4], [2.62, 0.48], [2.3, 0.48], [2.22, 0.4], [2.2, 0.1]], M.marble, 64));
    G.add(lathe([[0, 0], [0.7, 0], [0.7, 0.22], [0.42, 0.32], [0.3, 0.5], [0.24, 0.85], [0.36, 0.98], [0, 1.0]], M.marble, 24));
    G.add(lathe([[0, 0.98], [0.3, 0.98], [0.9, 1.08], [1.18, 1.18], [1.2, 1.28], [1.1, 1.28], [0.85, 1.16], [0, 1.12]], M.marble, 40));
    G.add(K.mesh(new THREE.TorusGeometry(1.19, 0.03, 4, 48).rotateX(Math.PI / 2), M.marble, [0, 1.23, 0]));
    G.add(lathe([[0, 1.15], [0.2, 1.15], [0.16, 1.4], [0.13, 1.7], [0.22, 1.82], [0, 1.84]], M.marble, 20));
    G.add(lathe([[0, 1.82], [0.18, 1.82], [0.5, 1.9], [0.66, 1.98], [0.66, 2.05], [0.58, 2.05], [0.4, 1.96], [0, 1.94]], M.marble, 32));
    // 顶部：白色百合花盏（外六瓣外卷、内六瓣微张），水从花心喷出
    G.add(lathe([[0, 1.96], [0.1, 1.98], [0.07, 2.08], [0.11, 2.14], [0.05, 2.2], [0, 2.21]], M.marble, 16));
    const petals = [];
    for (let i = 0; i < 6; i++) for (const [len, wid, open, rot, y] of [[0.38, 0.18, 0.66, 0, 2.17], [0.27, 0.13, 0.3, Math.PI / 6, 2.18]]) {
      const g = K.petalGeo(len, wid, { curl: 0.55, cup: 0.45, seg: 3, wseg: 2 });
      K.xf(g, [0, 0, 0], [open, 0, 0]); K.xf(g, [0, y, 0], [0, (i / 6) * Math.PI * 2 + rot, 0]);
      petals.push(g);
    }
    G.add(K.mesh(K.merge(petals), M.marbleDS));
    G.add(K.mesh(new THREE.SphereGeometry(0.05, 10, 8), M.marble, [0, 2.24, 0]));
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.5, x = Math.cos(a) * 1.65, z = Math.sin(a) * 1.65;
      const ped = lathe([[0, 0], [0.22, 0], [0.18, 0.25], [0.1, 0.32], [0, 0.34]], M.marble, 12); ped.position.set(x, 0.18, z); G.add(ped);
      const fin = lathe([[0, 0], [0.1, 0], [0.06, 0.05], [0.14, 0.14], [0.16, 0.24], [0.1, 0.32], [0.12, 0.36], [0.04, 0.4], [0, 0.46]], M.marble, 14); fin.position.set(x, 0.5, z); G.add(fin);
    }
    const wd = (r, y) => { const g = new THREE.CircleGeometry(r, 48); g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, water); m.position.y = y; m.receiveShadow = true; m.userData.keep = true; return m; };
    G.add(wd(2.26, 0.3), wd(1.08, 1.2), wd(0.6, 2.0));
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; G.add(K.mesh(new THREE.SphereGeometry(0.05, 6, 4), M.uplight, [Math.cos(a) * 2.05, 0.27, Math.sin(a) * 2.05], null, null, { cast: false })); }
    scene.add(K.bake(G));
    const em = [], q = Math.sqrt(s);
    const Pp = (x, y, z) => [FC.x + x * s, y * s, FC.z + z * s];
    const V = (x, y, z) => [x * q, y * q, z * q];
    em.push({ p: Pp(0, 2.27, 0), v: V(0, 5.0, 0), spread: 0.2, count: 150, floor: 2.0 * s });
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; em.push({ p: Pp(Math.cos(a) * 1.18, 1.26, Math.sin(a) * 1.18), v: V(Math.cos(a) * 0.35, 0.15, Math.sin(a) * 0.35), spread: 0.06, count: 12, floor: 0.32 * s }); }
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; em.push({ p: Pp(Math.cos(a) * 0.64, 2.04, Math.sin(a) * 0.64), v: V(Math.cos(a) * 0.25, 0.12, Math.sin(a) * 0.25), spread: 0.05, count: 10, floor: 1.22 * s }); }
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; em.push({ p: Pp(Math.cos(a) * 2.35, 0.48, Math.sin(a) * 2.35), v: V(-Math.cos(a) * 1.25, 2.6, -Math.sin(a) * 1.25), spread: 0.08, count: 30, floor: 0.3 * s }); }
    scene.add(K.fountain({ emitters: em, life: 2.0, gravity: 4.4, size: 0.055 }));
  }

  // ═════════════════════════════════════════════════════════
  //  天鹅湖：腰果形水面 + 岸石 + 小木台 + 睡莲 + 天鹅
  // ═════════════════════════════════════════════════════════
  function buildPond() {
    const pts = [];
    for (let i = 0; i < 72; i++) { const a = (i / 72) * Math.PI * 2, r = pondR(a); pts.push(pondWorld(Math.cos(a) * r, Math.sin(a) * r)); }
    const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z))), 4);
    g.rotateX(-Math.PI / 2); g.translate(0, 0.05, 0);
    const wm = new THREE.Mesh(g, water); wm.receiveShadow = true; scene.add(wm);
    const bank = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, z]) => { const dx = x - PD.x, dz = z - PD.z; return new THREE.Vector2(PD.x + dx * 1.07, -(PD.z + dz * 1.07)); })), 4);
    bank.rotateX(-Math.PI / 2); bank.translate(0, 0.03, 0); scene.add(K.mesh(bank, M.soil, null, null, null, { cast: false }));
    // 岸石
    const rocks = [];
    const landing = [-7.15, 4.25];
    for (let i = 0; i < 70; i++) {
      const a = (i / 70) * Math.PI * 2 + R() * 0.04, r = pondR(a) * 1.04, [x, z] = pondWorld(Math.cos(a) * r, Math.sin(a) * r);
      if (Math.hypot(x - landing[0], z - landing[1]) < 0.75) continue;
      const v = 0.85 + R() * 0.25;
      rocks.push({ x, y: 0.03, z, rx: R(), ry: R() * 6, s: [0.17 + R() * 0.12, 0.1 + R() * 0.08, 0.17 + R() * 0.12], c: new THREE.Color(v, v * 0.96, v * 0.95).getHex() });
    }
    scene.add(K.instances(new THREE.DodecahedronGeometry(1, 0), M.stone, rocks, { cast: true }));
    // 小木台（白色栏杆）
    const D = new THREE.Group(); D.position.set(landing[0] - 0.25, 0, landing[1] + 0.15); D.rotation.y = -0.55;
    D.add(K.mesh(K.boxGeo(1.3, 0.08, 0.9), M.wood, [0, 0.12, 0]));
    for (const [x, z] of [[-0.6, -0.4], [0.6, -0.4], [-0.6, 0.4], [0.6, 0.4]]) D.add(K.mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.2, 6), M.wood, [x, 0.06, z]));
    { const rl = B.railing(1.3, 0.32, M.trim, { gap: 0.13 }); rl.position.set(0, 0.16, -0.43); D.add(rl); }
    scene.add(K.bake(D));
    // 睡莲
    const pads = [], lotus = [];
    for (let i = 0; i < 22; i++) {
      const a = R() * 6.28, r = Math.sqrt(R()) * 0.82, [x, z] = pondWorld(Math.cos(a) * pondR(a) * r, Math.sin(a) * pondR(a) * r);
      if (Math.hypot(x - PD.x, z - PD.z) < 0.9) continue;
      const s = 0.12 + R() * 0.08; pads.push({ x, y: 0.058, z, ry: R() * 6, s });
      if (R() < 0.45) lotus.push({ x, y: 0.06, z, ry: R() * 6, s: 1.1, c: R() < 0.5 ? P.blush : '#ffffff' });
    }
    const padGeo = new THREE.CircleGeometry(1, 10, 0.3, Math.PI * 2 - 0.6); padGeo.rotateX(-Math.PI / 2);
    scene.add(K.instances(padGeo, M.pad, pads));
    scene.add(K.instances(K.FLOWERS.lotus('#ffffff'), K.flowerMat({ rim: '#ffffff', rimAmt: 0.3, selfGlow: 0.25 }), lotus));
    // 天鹅
    const swanGeo = swanGeometry();
    const swans = [0, 1].map(() => { const m = new THREE.Mesh(swanGeo, M.swan); m.scale.setScalar(0.85); scene.add(m); return m; });
    ctx.onTick((dt, t) => swans.forEach((m, i) => {
      const u = t * 0.09 * (i ? -1 : 1) + i * 2.4, lx = Math.cos(u) * PD.rx * 0.5, lz = Math.sin(u) * PD.rz * 0.42;
      const [x, z] = pondWorld(lx, lz), [x2, z2] = pondWorld(Math.cos(u + 0.05 * (i ? -1 : 1)) * PD.rx * 0.5, Math.sin(u + 0.05 * (i ? -1 : 1)) * PD.rz * 0.42);
      m.position.set(x, 0.05, z); m.rotation.y = Math.atan2(x2 - x, z2 - z);
    }));
  }
  function swanGeometry() {
    const parts = [];
    parts.push(K.tint(K.xf(new THREE.SphereGeometry(0.2, 12, 8), [0, 0.12, 0], [0, 0, 0], [1, 0.62, 1.5]), '#ffffff'));
    for (const s of [-1, 1]) parts.push(K.tint(K.xf(new THREE.SphereGeometry(0.15, 8, 6), [s * 0.1, 0.2, -0.05], [0.3, 0, s * 0.4], [0.5, 0.45, 1.3]), '#f4f4f0'));
    const neck = new THREE.CatmullRomCurve3([[0, 0.18, 0.2], [0, 0.32, 0.3], [0, 0.48, 0.24], [0, 0.56, 0.3]].map((p) => new THREE.Vector3(...p)));
    parts.push(K.tint(new THREE.TubeGeometry(neck, 10, 0.035, 6), '#ffffff'));
    parts.push(K.tint(K.xf(new THREE.SphereGeometry(0.05, 8, 6), [0, 0.57, 0.31]), '#ffffff'));
    parts.push(K.tint(K.xf(new THREE.ConeGeometry(0.022, 0.08, 6), [0, 0.56, 0.38], [Math.PI / 2, 0, 0]), '#e0762a'));
    M.swan.vertexColors = true;
    return K.merge(parts, true);
  }

  // ═════════════════════════════════════════════════════════
  //  其他建筑
  // ═════════════════════════════════════════════════════════
  function urn(withFlowers = false) {
    const U = new THREE.Group();
    const prof = [[0, 0], [0.16, 0], [0.16, 0.06], [0.08, 0.1], [0.06, 0.18], [0.16, 0.26], [0.22, 0.4], [0.2, 0.5], [0.24, 0.54], [0.24, 0.58], [0.18, 0.56], [0, 0.55]].map(([x, y]) => new THREE.Vector2(x, y));
    U.add(K.mesh(new THREE.LatheGeometry(prof, 14), M.marble));
    U.add(K.mesh(new THREE.TorusGeometry(0.235, 0.018, 6, 20).rotateX(Math.PI / 2), M.gold, [0, 0.57, 0]));
    if (withFlowers) {
      U.add(K.mesh(K.boxGeo(0.5, 0.5, 0.5), M.wallRose, [0, 0.25, 0]));
      U.children[0].position.y = 0.5; U.children[1].position.y = 1.07;
    }
    return U;
  }
  function statue(sphinx = false, gilded = false) {
    const S = new THREE.Group();
    const mat = gilded ? M.gold : M.marble;
    if (!gilded) {
      S.add(K.mesh(K.boxGeo(0.5, 0.12, 0.5), M.trim, [0, 0.06, 0]));
      S.add(K.mesh(K.boxGeo(0.4, 0.7, 0.4), M.wallRose, [0, 0.47, 0]));
      S.add(K.mesh(K.boxGeo(0.5, 0.1, 0.5), M.trim, [0, 0.87, 0]));
    }
    const y0 = gilded ? 0 : 0.92;
    const robe = [[0, 0], [0.2, 0], [0.19, 0.2], [0.14, 0.55], [0.12, 0.7], [0.15, 0.82], [0.08, 0.9], [0, 0.9]].map(([x, y]) => new THREE.Vector2(x, y));
    S.add(K.mesh(new THREE.LatheGeometry(robe, 12), mat, [0, y0, 0]));
    S.add(K.mesh(new THREE.SphereGeometry(0.075, 10, 8), mat, [0, y0 + 0.98, 0]));
    S.add(K.beam([0.1, y0 + 0.82, 0], [0.2, y0 + 1.15, 0.05], 0.03, 0.025, mat, 5));
    S.add(K.beam([-0.1, y0 + 0.82, 0], [-0.16, y0 + 0.55, 0.08], 0.03, 0.025, mat, 5));
    S.add(K.mesh(new THREE.ConeGeometry(0.05, 0.12, 8), M.gold, [0.21, y0 + 1.22, 0.05], [Math.PI, 0, 0]));
    S.add(K.mesh(new THREE.SphereGeometry(0.035, 6, 4), M.lampGlass, [0.21, y0 + 1.29, 0.05], null, null, { cast: false }));
    void sphinx;
    return S;
  }
  function bench(x, z, deg) {
    const Bn = new THREE.Group(); Bn.position.set(x, 0, z); Bn.rotation.y = -deg * DEG - Math.PI / 2;
    for (let i = 0; i < 3; i++) Bn.add(K.mesh(K.boxGeo(1.0, 0.035, 0.07), M.trim, [0, 0.3, -0.1 + i * 0.09]));
    for (let i = 0; i < 2; i++) Bn.add(K.mesh(K.boxGeo(1.0, 0.07, 0.03), M.trim, [0, 0.42 + i * 0.1, -0.2], [-0.15, 0, 0]));
    for (const s of [-1, 1]) {
      Bn.add(K.mesh(K.boxGeo(0.04, 0.3, 0.3), M.iron, [s * 0.45, 0.15, 0]));
      Bn.add(K.mesh(K.boxGeo(0.04, 0.32, 0.04), M.iron, [s * 0.45, 0.44, -0.2], [-0.15, 0, 0]));
    }
    Bn.add(K.mesh(K.boxGeo(0.32, 0.06, 0.22), M.coral, [-0.2, 0.345, 0]));
    props.add(Bn); obstacles.push({ x, z, r: 0.6 });
  }

  // —— 温馨小景 ——
  function toWorld(obj, p) { obj.updateMatrixWorld(true); return new THREE.Vector3(...p).applyMatrix4(obj.matrixWorld); }
  function stripeLathe(pts, n, colors, seg = 2) {
    const parts = [];
    for (let i = 0; i < n; i++) parts.push(K.tint(new THREE.LatheGeometry(pts, seg, (i / n) * Math.PI * 2, (Math.PI * 2) / n), colors[i % colors.length]));
    return K.merge(parts, true);
  }
  function teaSet(x, z, ry) {
    const T = new THREE.Group(); T.position.set(x, 0, z); T.rotation.y = ry;
    const Wt = M.trim, cloth = M._cloth ||= std({ color: P.blush, roughness: 0.75, side: THREE.DoubleSide });
    T.add(K.mesh(new THREE.CylinderGeometry(0.05, 0.15, 0.5, 10), Wt, [0, 0.25, 0]));
    T.add(K.mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.035, 28), Wt, [0, 0.5, 0]));
    T.add(K.mesh(new THREE.CylinderGeometry(0.475, 0.6, 0.3, 28, 1, true), cloth, [0, 0.36, 0]));
    for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; T.add(K.mesh(new THREE.SphereGeometry(0.022, 5, 4), Wt, [Math.sin(a) * 0.6, 0.21, Math.cos(a) * 0.6], null, null, { cast: false })); }
    // 茶壶 + 茶杯
    T.add(K.mesh(new THREE.SphereGeometry(0.075, 12, 8), Wt, [-0.14, 0.58, 0.06], null, [1, 0.85, 1]));
    T.add(K.mesh(new THREE.ConeGeometry(0.018, 0.1, 6), Wt, [-0.05, 0.6, 0.06], [0, 0, -1.05]));
    T.add(K.mesh(new THREE.TorusGeometry(0.035, 0.01, 4, 10), Wt, [-0.22, 0.59, 0.06]));
    T.add(K.mesh(new THREE.SphereGeometry(0.02, 6, 4), M.gold, [-0.14, 0.65, 0.06]));
    for (const a of [0.3, 2.2, 4.1]) {
      const cx = Math.sin(a) * 0.32, cz = Math.cos(a) * 0.32;
      T.add(K.mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.006, 12), Wt, [cx, 0.52, cz]));
      T.add(K.mesh(new THREE.CylinderGeometry(0.032, 0.024, 0.045, 10), Wt, [cx, 0.545, cz]));
    }
    // 三层点心架
    T.add(K.mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.3, 5), M.gold, [0.13, 0.67, -0.1]));
    const cakeC = [M.blush, M.butter, M.coral, Wt];
    [[0.12, 0.54], [0.09, 0.64], [0.065, 0.74]].forEach(([r, y], li) => {
      T.add(K.mesh(new THREE.CylinderGeometry(r, r * 0.9, 0.01, 16), Wt, [0.13, y, -0.1]));
      for (let k = 0; k < 4; k++) { const a = k * 1.57 + li; T.add(K.mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.03, 8), cakeC[(k + li) % 4], [0.13 + Math.cos(a) * r * 0.55, y + 0.02, -0.1 + Math.sin(a) * r * 0.55])); }
    });
    // 小花瓶
    T.add(K.mesh(new THREE.CylinderGeometry(0.035, 0.028, 0.1, 10), M.delph, [0.06, 0.57, 0.2]));
    // 三把白椅子（带腮红坐垫）
    for (const a of [0.7, 2.75, 4.6]) {
      const C = new THREE.Group(); C.position.set(Math.sin(a) * 0.78, 0, Math.cos(a) * 0.78); C.rotation.y = a + Math.PI; T.add(C);
      C.add(K.mesh(K.boxGeo(0.32, 0.03, 0.3), Wt, [0, 0.31, 0]));
      C.add(K.mesh(K.boxGeo(0.28, 0.035, 0.26), cloth, [0, 0.34, 0]));
      for (const [lx, lz] of [[-0.13, -0.12], [0.13, -0.12], [-0.13, 0.12], [0.13, 0.12]]) C.add(K.mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.31, 5), Wt, [lx, 0.155, lz]));
      C.add(K.mesh(new THREE.TorusGeometry(0.15, 0.014, 4, 14, Math.PI), Wt, [0, 0.45, -0.14]));
      for (const lx of [-0.15, 0.15]) C.add(K.mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.15, 5), Wt, [lx, 0.385, -0.14]));
      for (const lx of [-0.06, 0.06]) C.add(K.mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.2, 4), Wt, [lx, 0.43, -0.14]));
    }
    // 遮阳伞：白 / 腮红条纹，微微倾斜
    const U = new THREE.Group(); U.position.set(0, 0, 0); U.rotation.z = 0.12; U.rotation.x = -0.18; T.add(U);
    U.add(K.mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.5, 6), Wt, [0, 1.15, 0]));
    const pm = M._parasol ||= std({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide });
    U.add(K.mesh(stripeLathe([[0.88, 1.66], [0.6, 1.8], [0.3, 1.9], [0.02, 1.96]].map(([a, b]) => new THREE.Vector2(a, b)), 12, ['#ffffff', P.blush]), pm));
    const hem = [];
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, g = new THREE.CircleGeometry(0.085, 5, Math.PI, Math.PI); K.xf(g, [0, 0, 0], [0, a, 0]); K.xf(g, [Math.sin(a) * 0.88, 1.66, Math.cos(a) * 0.88]); hem.push(K.tint(g, i % 2 ? '#ffffff' : P.blush)); }
    U.add(K.mesh(K.merge(hem, true), pm, null, null, null, { cast: false }));
    U.add(K.mesh(new THREE.SphereGeometry(0.03, 8, 6), M.gold, [0, 1.98, 0]));
    props.add(T);
    obstacles.push({ x, z, r: 1.0 });
    const v = toWorld(T, [0.06, 0.62, 0.2]);
    for (const sp of ['ranBlush', 'delph', 'tulip', 'ranCoral', 'plume']) decorFlowers.push({ sp, x: v.x + (R() - 0.5) * 0.06, y: v.y - 0.02, z: v.z + (R() - 0.5) * 0.06, s: 0.38 });
  }
  function gardenSwing(x, z, ry) {
    const S = new THREE.Group(); S.position.set(x, 0, z); S.rotation.y = ry;
    const Wt = M.trim, cloth = M._cloth ||= std({ color: P.blush, roughness: 0.75, side: THREE.DoubleSide });
    for (const sx of [-0.78, 0.78]) {
      S.add(K.beam([sx, 0, -0.5], [sx, 1.72, 0], 0.035, 0.03, Wt, 6));
      S.add(K.beam([sx, 0, 0.5], [sx, 1.72, 0], 0.035, 0.03, Wt, 6));
      S.add(K.mesh(K.boxGeo(0.04, 0.04, 0.6), Wt, [sx, 0.55, 0]));
    }
    S.add(K.beam([-0.86, 1.72, 0], [0.86, 1.72, 0], 0.04, 0.04, Wt, 8));
    for (const sx of [-0.55, 0.55]) S.add(K.mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.24, 4), M.iron, [sx, 1.1, 0.02]));
    S.add(K.mesh(K.boxGeo(1.2, 0.04, 0.4), Wt, [0, 0.47, 0.02]));
    S.add(K.mesh(K.boxGeo(1.12, 0.05, 0.34), cloth, [0, 0.51, 0.04]));
    for (let i = 0; i < 4; i++) S.add(K.mesh(K.boxGeo(1.2, 0.05, 0.025), Wt, [0, 0.58 + i * 0.09, -0.17 - i * 0.02], [-0.18, 0, 0]));
    for (const sx of [-0.6, 0.6]) S.add(K.mesh(K.boxGeo(0.03, 0.2, 0.36), Wt, [sx, 0.6, 0.02]));
    for (const sx of [-0.35, 0.35]) S.add(K.mesh(K.boxGeo(0.26, 0.2, 0.08), cloth, [sx, 0.62, -0.13], [-0.25, 0, sx * 0.3]));
    props.add(S); obstacles.push({ x, z, r: 0.95 });
    // 顶梁上的玫瑰花环
    S.updateMatrixWorld(true);
    for (let i = 0; i < 46; i++) {
      const t = R(), lx = -0.86 + t * 1.72, sag = (i % 3 === 0) ? Math.sin(Math.PI * ((lx * 1.2) % 1 + 1)) * 0.06 : 0;
      const v = new THREE.Vector3(lx, 1.72 + (R() - 0.3) * 0.12 - Math.abs(sag), (R() - 0.5) * 0.12).applyMatrix4(S.matrixWorld);
      if (R() < 0.6) decorHeads.push({ x: v.x, y: v.y, z: v.z, rx: (R() - 0.5) * 2, ry: R() * 6, rz: (R() - 0.5) * 2, s: 0.55 + R() * 0.3, c: ROSE_C[Math.floor(R() * ROSE_C.length)] });
      decorLeaves.push({ x: v.x, y: v.y - 0.03, z: v.z, rx: R() * 6, ry: R() * 6, s: [0.55 + R() * 0.3, 0.45, 0.55 + R() * 0.3], c: R() < 0.4 ? '#7fa94f' : '#5a8a42' });
    }
    // 两侧立柱下的花团
    for (const [lx, lz] of [[-0.78, -0.5], [0.78, -0.5], [-0.78, 0.5], [0.78, 0.5]]) { const v = toWorld(S, [lx, 0, lz]); decorFlowers.push({ sp: 'mBlush', x: v.x, y: 0, z: v.z, s: 1.3 }); }
  }
  function flowerCart(x, z, ry) {
    const C = new THREE.Group(); C.position.set(x, 0, z); C.rotation.y = ry;
    const wood = M.wood;
    C.add(K.mesh(K.boxGeo(1.0, 0.05, 0.56), wood, [0, 0.46, 0]));
    for (const sz of [-0.28, 0.28]) C.add(K.mesh(K.boxGeo(1.0, 0.12, 0.03), wood, [0, 0.54, sz]));
    for (const sx of [-0.5, 0.5]) C.add(K.mesh(K.boxGeo(0.03, 0.12, 0.56), wood, [sx, 0.54, 0]));
    for (const sz of [-0.34, 0.34]) {
      C.add(K.mesh(new THREE.TorusGeometry(0.22, 0.025, 5, 20), M.iron, [-0.15, 0.24, sz]));
      for (let k = 0; k < 6; k++) C.add(K.mesh(K.boxGeo(0.012, 0.42, 0.012), wood, [-0.15, 0.24, sz], [0, 0, (k / 6) * Math.PI]));
    }
    for (const sz of [-0.2, 0.2]) C.add(K.beam([0.48, 0.46, sz], [0.95, 0.56, sz], 0.016, 0.014, wood, 5));
    C.add(K.mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.46, 5), wood, [0.42, 0.23, 0]));
    // 条纹小雨棚
    for (const [sx, sz] of [[-0.47, -0.25], [-0.47, 0.25], [0.47, -0.25], [0.47, 0.25]]) C.add(K.mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.9, 5), wood, [sx, 0.93, sz]));
    const aw = [];
    for (let i = 0; i < 8; i++) aw.push(K.tint(K.xf(K.boxGeo(1.08 / 8, 0.02, 0.66), [-0.54 + (i + 0.5) * (1.08 / 8), 1.38, 0], [0.0, 0, 0]), i % 2 ? '#ffffff' : P.delph));
    for (let i = 0; i < 8; i++) { const g = new THREE.CircleGeometry(0.068, 5, Math.PI, Math.PI); K.xf(g, [-0.54 + (i + 0.5) * (1.08 / 8), 1.37, 0.33]); aw.push(K.tint(g, i % 2 ? '#ffffff' : P.delph)); }
    C.add(K.mesh(K.merge(aw, true), M._parasol ||= std({ vertexColors: true, roughness: 0.6, side: THREE.DoubleSide })));
    // 一排铁皮花桶
    const buckets = [[-0.33, -0.12, 'delph'], [-0.05, -0.14, 'ranCoral'], [0.25, -0.1, 'tulip'], [-0.2, 0.13, 'hyd'], [0.1, 0.14, 'ranBlush'], [0.36, 0.13, 'clem']];
    for (const [bx, bz, sp] of buckets) {
      C.add(K.mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.17, 12), M.stone, [bx, 0.57, bz]));
      const v = toWorld(C, [bx, 0.62, bz]);
      for (let k = 0; k < 5; k++) decorFlowers.push({ sp, x: v.x + (R() - 0.5) * 0.1, y: v.y, z: v.z + (R() - 0.5) * 0.1, s: 0.55 });
    }
    props.add(C); obstacles.push({ x, z, r: 0.8 });
  }
  function pathLanterns(curves, gap) {
    const widths = [1.25, 1.0, 0.95, 0.95];
    curves.forEach((cv, ci) => {
      const L = cv.getLength();
      let side = 1;
      for (let d = 0.7; d < L - 0.5; d += gap) {
        const t = d / L, q = cv.getPointAt(t), tg = cv.getTangentAt(t), off = widths[ci] / 2 + 0.2;
        const x = q.x - tg.z * off * side, z = q.z + tg.x * off * side; side = -side;
        if (onGravel(x, z, 0.05) || inPond(x, z, 0.2) || obstacles.some((o) => (o.x - x) ** 2 + (o.z - z) ** 2 < (o.r + 0.25) ** 2)) continue;
        const Lt = new THREE.Group(); Lt.position.set(x, 0, z);
        Lt.add(K.mesh(new THREE.CylinderGeometry(0.016, 0.022, 0.34, 6), M.iron, [0, 0.17, 0]));
        Lt.add(K.mesh(K.cylGeo(0.055, 0.045, 0.12, 6), M.lampGlass, [0, 0.4, 0], null, null, { cast: false }));
        Lt.add(K.mesh(new THREE.ConeGeometry(0.075, 0.07, 6), M.iron, [0, 0.49, 0]));
        props.add(Lt); obstacles.push({ x, z, r: 0.12 });
      }
    });
  }

  function buildOrangery() {
    const G = new THREE.Group();
    const L = 5.0, W = 2.5, H = 1.7;
    G.add(K.mesh(K.boxGeo(W + 0.3, 0.35, L + 0.3), M.wallRose, [0, 0.175, 0]));
    G.add(K.mesh(K.boxGeo(W, H, L), M.greenhouse, [0, 0.35 + H / 2, 0], null, null, { cast: false, recv: false }));
    const roof = new THREE.CylinderGeometry(W / 2, W / 2, L, 24, 1, true, Math.PI / 2, Math.PI); roof.rotateX(Math.PI / 2);
    G.add(K.mesh(roof, M.greenhouse, [0, 0.35 + H, 0], null, null, { cast: false, recv: false }));
    for (let z = -L / 2; z <= L / 2 + 0.01; z += 0.5) {
      for (const s of [-1, 1]) G.add(K.mesh(K.boxGeo(0.05, H, 0.05), M.trim, [s * W / 2, 0.35 + H / 2, z]));
      G.add(K.mesh(new THREE.TorusGeometry(W / 2, 0.025, 4, 20, Math.PI), M.trim, [0, 0.35 + H, z]));
    }
    for (const y of [0.35, 0.95, 1.55, 0.35 + H]) for (const s of [-1, 1]) G.add(K.mesh(K.boxGeo(0.05, 0.05, L), M.trim, [s * W / 2, y, 0]));
    for (const z of [-L / 2, L / 2]) for (let x = -W / 2; x <= W / 2 + 0.01; x += 0.42) G.add(K.mesh(K.boxGeo(0.04, H, 0.04), M.trim, [x, 0.35 + H / 2, z]));
    // 偏向一端的玻璃穹顶（不居中）
    const dz = -0.9;
    const dg = new THREE.SphereGeometry(0.85, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
    G.add(K.mesh(dg, M.greenhouse, [0, 0.35 + H + W / 2 - 0.15, dz], null, null, { cast: false, recv: false }));
    for (let i = 0; i < 8; i++) G.add(K.mesh(new THREE.TorusGeometry(0.86, 0.02, 4, 14, Math.PI / 2), M.trim, [0, 0.35 + H + W / 2 - 0.15, dz], [0, (i / 8) * Math.PI * 2, 0]));
    G.add(K.mesh(new THREE.ConeGeometry(0.05, 0.4, 8), M.gold, [0, 0.35 + H + W / 2 + 0.9, dz]));
    G.add(K.mesh(new THREE.SphereGeometry(0.07, 8, 6), M.gold, [0, 0.35 + H + W / 2 + 0.72, dz]));
    G.add(K.mesh(K.boxGeo(0.12, 1.5, 1.2), M.trim, [W / 2 + 0.02, 0.35 + 0.75, 0.4]));
    const ent = B.windowUnit({ w: 0.8, h: 1.3, arch: 'round', frame: M.gold, glass: M.glass, sill: false });
    ent.rotation.y = Math.PI / 2; ent.position.set(W / 2 + 0.09, 0.35, 0.4); G.add(ent);
    for (const z of [-1.8, -0.9, 0, 0.9, 1.8]) for (const x of [-0.6, 0.55]) {
      if (Math.abs(z - 0.4) < 0.6 && x > 0) continue;
      const t = new THREE.Group(); t.position.set(x, 0.35, z);
      t.add(K.mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.26, 8), M.terracotta, [0, 0.13, 0]));
      t.add(K.mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.4, 5), M.bark, [0, 0.46, 0]));
      t.add(K.mesh(new THREE.IcosahedronGeometry(0.3, 1), M.leaf, [0, 0.82, 0]));
      const fruit = (x + z * 3) % 2 > 0.5 ? M.lemon : M.orange;
      for (let k = 0; k < 6; k++) { const a = k * 1.1; t.add(K.mesh(new THREE.SphereGeometry(0.045, 6, 4), fruit, [Math.cos(a) * 0.27, 0.8 + (k % 3) * 0.08 - 0.08, Math.sin(a) * 0.27])); }
      G.add(t);
    }
    return G;
  }

  // 白色大理石花瓶 + 粉白蔷薇花束 + 垂藤（off：G 的世界坐标偏移）
  function roseVase(G, x, y, z, s, off = [0, 0, 0]) {
    const prof = [[0, 0], [0.14, 0], [0.14, 0.04], [0.07, 0.09], [0.06, 0.2], [0.14, 0.28], [0.24, 0.42], [0.27, 0.55], [0.24, 0.62], [0.3, 0.68], [0.3, 0.72], [0.22, 0.7], [0, 0.68]].map(([a, b]) => new THREE.Vector2(a * s, b * s));
    G.add(K.mesh(new THREE.LatheGeometry(prof, 24), M.marble, [x, y, z]));
    for (const k of [-1, 1]) {
      const c = new THREE.CatmullRomCurve3([[0.25, 0.62], [0.38, 0.6], [0.4, 0.46], [0.3, 0.4], [0.26, 0.46]].map(([a, b]) => new THREE.Vector3(x + k * a * s, y + b * s, z)));
      G.add(K.mesh(new THREE.TubeGeometry(c, 16, 0.018 * s, 5), M.marble));
    }
    const cy = y + 0.72 * s, Y = new THREE.Vector3(0, 1, 0), n = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler();
    const head = (px, py, pz, nx, ny, nz, sc) => {
      n.set(nx, ny, nz).normalize(); q.setFromUnitVectors(Y, n); e.setFromQuaternion(q);
      decorHeads.push({ x: off[0] + px, y: off[1] + py, z: off[2] + pz, rx: e.x, ry: e.y, rz: e.z, s: sc, c: ROSE_C[Math.floor(R() * ROSE_C.length)] });
    };
    const leaf = (px, py, pz) => decorLeaves.push({ x: off[0] + px, y: off[1] + py, z: off[2] + pz, rx: R() * 6, ry: R() * 6, s: [(0.7 + R() * 0.3) * s, 0.5 * s, (0.7 + R() * 0.3) * s], c: R() < 0.4 ? '#7fa94f' : '#5a8a42' });
    const R0 = 0.3 * s;
    for (let i = 0; i < 30; i++) {
      const t = (i + 0.5) / 30, phi = Math.acos(1 - t * 1.1), th = i * 2.399, nx = Math.sin(phi) * Math.cos(th), ny = Math.cos(phi), nz = Math.sin(phi) * Math.sin(th);
      head(x + nx * R0, cy + 0.05 * s + ny * R0 * 0.75, z + nz * R0, nx, ny + 0.3, nz, (0.95 + R() * 0.35) * s);
      if (i % 2) leaf(x + nx * R0 * 0.9, cy + ny * R0 * 0.6, z + nz * R0 * 0.9);
    }
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + 0.3;
      for (let j = 0; j < 7; j++) {
        const t = j / 6, r = (0.3 + t * 0.12) * s, py = cy - t * 0.55 * s, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
        if (j % 2 === 0) head(px, py, pz, Math.cos(a), 0.2, Math.sin(a), (0.7 + R() * 0.2) * s);
        leaf(px, py - 0.03 * s, pz);
      }
    }
  }

  function buildTemple() {
    const G = new THREE.Group();
    [[1.95, 0.15], [1.78, 0.3], [1.6, 0.45]].forEach(([r, y]) => G.add(K.mesh(new THREE.CylinderGeometry(r, r, 0.15, 40), M.marble, [0, y - 0.075, 0])));
    const top = 0.45, h = 2.1, n = 8, cr = 1.3;
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; G.add(column(h, 0.1, Math.cos(a) * cr, top, Math.sin(a) * cr)); }
    G.add(K.mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.28, 40, 1, true), M.trim, [0, top + h + 0.14, 0]));
    G.add(K.mesh(new THREE.CylinderGeometry(1.58, 1.52, 0.1, 40), M.trim, [0, top + h + 0.33, 0]));
    G.add(K.mesh(new THREE.TorusGeometry(1.5, 0.035, 6, 48).rotateX(Math.PI / 2), M.trim, [0, top + h + 0.04, 0]));
    // 粉紫鱼鳞瓦穹顶（与城堡屋顶呼应）
    const dg = new THREE.SphereGeometry(1.45, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2), uv = dg.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.PI * 2 * 1.45 * 0.8, uv.getY(i) * 1.45 * 1.4);
    G.add(K.mesh(dg, M.roof3, [0, top + h + 0.36, 0], null, [1, 0.95, 1]));
    for (let i = 0; i < 8; i++) G.add(K.mesh(new THREE.TorusGeometry(1.47, 0.035, 5, 18, Math.PI / 2), M.trim, [0, top + h + 0.36, 0], [0, (i / 8) * Math.PI * 2, 0], [1, 0.95, 1]));
    const dt = top + h + 0.36 + 1.45 * 0.95;
    G.add(K.mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.25, 12), M.trim, [0, dt + 0.1, 0]));
    G.add(K.mesh(new THREE.SphereGeometry(0.17, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), M.trim, [0, dt + 0.22, 0]));
    G.add(K.mesh(new THREE.SphereGeometry(0.06, 10, 8), M.trim, [0, dt + 0.43, 0]));
    G.add(K.mesh(new THREE.ConeGeometry(0.04, 0.4, 8), M.trim, [0, dt + 0.66, 0]));
    // 中央：白色大理石花瓶，满插粉白蔷薇、四周垂下花藤（爱神亭 → 玫瑰亭）
    roseVase(G, 0, top + 0.55, 0, 1, [KN.x, KN.h, KN.z]);
    G.add(K.mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.55, 16), M.marble, [0, top + 0.275, 0]));
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.4; G.add(K.mesh(new THREE.SphereGeometry(0.05, 6, 4), M.uplight, [Math.cos(a) * 0.5, top + 0.03, Math.sin(a) * 0.5], null, null, { cast: false })); }
    // 上山台阶（朝旋转木马方向）
    const dir = new THREE.Vector2(CC.x - KN.x, CC.z - KN.z).normalize();
    for (const d of [3.35, 2.95, 2.55]) {
      const hy = knollH(KN.x + dir.x * d, KN.z + dir.y * d) - KN.h;
      G.add(K.mesh(K.boxGeo(1.1, 0.14, 0.42), M.marble, [dir.x * d, hy + 0.02, dir.y * d], [0, Math.atan2(dir.x, dir.y), 0]));
    }
    return G;
  }
  function column(h, r, x, y, z) {
    const C = new THREE.Group(); C.position.set(x, y, z);
    C.add(K.mesh(K.boxGeo(r * 2.7, 0.14, r * 2.7), M.trim, [0, 0.07, 0]));
    C.add(K.mesh(new THREE.TorusGeometry(r * 1.1, r * 0.22, 6, 18).rotateX(Math.PI / 2), M.trim, [0, 0.18, 0]));
    C.add(K.mesh(new THREE.CylinderGeometry(r * 0.88, r, h - 0.5, 16, 1), M.marble, [0, 0.2 + (h - 0.5) / 2, 0]));
    // 白色科林斯式柱头：钟形芯 + 两层外卷的茛苕叶 + 四角小涡卷
    C.add(K.mesh(new THREE.CylinderGeometry(r * 1.18, r * 0.9, 0.22, 16), M.marble, [0, h - 0.21, 0]));
    const lv = [];
    for (const [cnt, len, wid, open, rad, y0, rot] of [[8, 0.11, 0.075, 0.22, 0.9, h - 0.31, 0], [8, 0.15, 0.07, 0.12, 0.98, h - 0.3, Math.PI / 8]]) {
      for (let i = 0; i < cnt; i++) {
        const g = K.petalGeo(len, wid, { curl: 0.55, cup: 0.35, seg: 2, wseg: 1 });
        K.xf(g, [0, 0, 0], [open, 0, 0]); g.translate(0, 0, r * rad); K.xf(g, [0, y0, 0], [0, (i / cnt) * Math.PI * 2 + rot, 0]); lv.push(g);
      }
    }
    C.add(K.mesh(K.merge(lv), M._porcDS ||= std({ color: '#fbf8f2', roughness: 0.4, side: THREE.DoubleSide }), null, null, null, { cast: false }));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4, pts = [];
      for (let k = 0; k <= 18; k++) { const t = k / 18, an = t * Math.PI * 1.8, rr = 0.035 * (1 - 0.7 * t); pts.push(new THREE.Vector3(Math.cos(an) * rr, Math.sin(an) * rr, 0)); }
      const vg = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 18, 0.008, 4);
      vg.rotateY(Math.PI / 2 - a); vg.translate(Math.cos(a) * r * 1.22, h - 0.15, Math.sin(a) * r * 1.22);
      C.add(K.mesh(vg, M.marble, null, null, null, { cast: false }));
    }
    C.add(K.mesh(K.boxGeo(r * 2.8, 0.1, r * 2.8), M.trim, [0, h - 0.05, 0]));
    return C;
  }

  // 玫瑰拱廊：沿弯曲小径排开（无茎花头 + 叶团，拱门显得饱满）
  function buildArbor() {
    const G = new THREE.Group(), heads = [], leaves = [];
    for (const t of [0.14, 0.34, 0.54, 0.74, 0.92]) {
      const p = arborCurve.getPointAt(t), tg = arborCurve.getTangentAt(t);
      const nx = -tg.z, nz = tg.x, Rr = 0.78, cy = 0.5;
      G.add(K.mesh(new THREE.TorusGeometry(Rr, 0.032, 6, 24, Math.PI), M.porcelain, [p.x, cy, p.z], [0, Math.atan2(-tg.x, -tg.z), 0]));
      for (const s of [-1, 1]) G.add(K.mesh(new THREE.CylinderGeometry(0.032, 0.036, cy, 6), M.porcelain, [p.x + nx * Rr * s, cy / 2, p.z + nz * Rr * s]));
      const at = (a, r, off, y = 0) => ({ x: p.x + nx * Math.cos(a) * r + tg.x * off, y: cy + Math.sin(a) * r + y, z: p.z + nz * Math.cos(a) * r + tg.z * off });
      for (let i = 0; i < 60; i++) {
        const a = -0.55 + R() * (Math.PI + 1.1), r = Rr + (R() - 0.5) * 0.14, q = at(a, r, (R() - 0.5) * 0.22);
        if (q.y < 0.08) continue;
        heads.push({ ...q, rx: (R() - 0.5) * 2.4, ry: R() * 6.28, rz: (R() - 0.5) * 2.4, s: 0.6 + R() * 0.35, c: ROSE_C[Math.floor(R() * ROSE_C.length)] });
      }
      for (let i = 0; i < 40; i++) {
        const a = -0.55 + R() * (Math.PI + 1.1), q = at(a, Rr + (R() - 0.5) * 0.1, (R() - 0.5) * 0.2, -0.02);
        if (q.y < 0.05) continue;
        leaves.push({ ...q, rx: R() * 6, ry: R() * 6, s: [0.45 + R() * 0.25, 0.35 + R() * 0.2, 0.45 + R() * 0.25], c: R() < 0.3 ? '#c9d86a' : R() < 0.5 ? '#8fb85a' : '#6e9e4a' });
      }
    }
    scene.add(K.bake(G));
    scene.add(K.instances(roseHeadGeo(), K.flowerMat({ rim: '#ffffff', rimAmt: 0.25, selfGlow: 0.18, sway: 0.01 }), heads));
    scene.add(K.instances(new THREE.IcosahedronGeometry(0.085, 0), std({ color: '#ffffff', roughness: 0.85, flatShading: true }), leaves));
  }

  function roseHeadGeo() {
    // 蔷薇：外 6 瓣 + 内 5 瓣 + 花苞；每片花瓣从瓣根的蔷薇粉渐变到瓣缘的白
    if (M._rose) return M._rose;
    const grad = (g, c0, c1) => {
      g.computeBoundingBox(); const y1 = g.boundingBox.max.y || 1, p = g.attributes.position, a = new Float32Array(p.count * 3), A = new THREE.Color(c0), Bc = new THREE.Color(c1), t = new THREE.Color();
      for (let i = 0; i < p.count; i++) { t.copy(A).lerp(Bc, Math.pow(Math.max(0, p.getY(i)) / y1, 0.8)); a.set([t.r, t.g, t.b], i * 3); }
      g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
    };
    const parts = [];
    for (let i = 0; i < 6; i++) { const g = grad(K.petalGeo(0.095, 0.08, { curl: 0.28, cup: 0.55, seg: 2, wseg: 1 }), '#f7adc6', '#ffffff'); K.xf(g, [0, 0, 0], [1.05, 0, 0]); K.xf(g, [0, 0.01, 0], [0, (i / 6) * Math.PI * 2, 0]); parts.push(g); }
    for (let i = 0; i < 5; i++) { const g = grad(K.petalGeo(0.075, 0.072, { curl: 0.15, cup: 0.65, seg: 2, wseg: 1 }), '#f4a0bd', '#fff0f5'); K.xf(g, [0, 0, 0], [0.5, 0, 0]); K.xf(g, [0, 0.02, 0], [0, (i / 5) * Math.PI * 2 + 0.6, 0]); parts.push(g); }
    parts.push(K.tint(K.xf(new THREE.IcosahedronGeometry(0.042, 0), [0, 0.04, 0], [0, 0, 0], [1, 1.2, 1]), '#f08cb0'));
    return (M._rose = K.merge(parts, true));
  }

  function buildGates() {
    // 纯白法式铸铁大门：方柱带浮雕藤蔓嵌板 + 瓶饰顶；门扇与顶拱是卷草纹（C 形涡卷 + 藤蔓小叶）
    const G = new THREE.Group();
    const Wt = M.porcelain, WtDS = M._porcDS ||= std({ color: '#fbf8f2', roughness: 0.4, side: THREE.DoubleSide });
    const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
    const mk = () => ({ tubes: [], leaves: [] });
    const tube = (bag, pts, r = 0.012) => bag.tubes.push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.max(10, pts.length * 2), r, 5, false));
    // 涡卷：由外向内收紧的螺线
    const spiral = (cx, cy, r0, a0, turns, dir = 1, z = 0) => {
      const pts = [], N = Math.ceil(turns * 22);
      for (let i = 0; i <= N; i++) { const t = i / N, a = a0 + dir * t * turns * Math.PI * 2, r = r0 * (1 - 0.8 * t); pts.push(V(cx + Math.cos(a) * r, cy + Math.sin(a) * r, z)); }
      return pts;
    };
    const leafAt = (bag, x, y, ang, sc = 1, z = 0) => {
      const g = K.petalGeo(0.11 * sc, 0.062 * sc, { curl: 0.12, cup: 0.4, seg: 2, wseg: 1 });
      g.rotateZ(ang - Math.PI / 2); g.translate(x, y, z); bag.leaves.push(g);
    };
    const vine = (bag, pts, every = 3, sc = 1, z = 0) => {
      for (let i = 2; i < pts.length - 2; i += every) {
        const a = pts[i - 1], b = pts[i + 1], ang = Math.atan2(b.y - a.y, b.x - a.x);
        leafAt(bag, pts[i].x, pts[i].y, ang + (i % 2 ? 0.95 : -0.95), sc, z);
      }
    };
    const rosette = (bag, x, y, r = 0.07, n = 6, z = 0) => { for (let i = 0; i < n; i++) leafAt(bag, x, y, (i / n) * Math.PI * 2, r / 0.11, z); };
    const flush = (grp, bag) => {
      if (bag.tubes.length) grp.add(K.mesh(K.merge(bag.tubes), Wt));
      if (bag.leaves.length) grp.add(K.mesh(K.merge(bag.leaves), WtDS, null, null, null, { cast: false }));
    };

    // —— 门柱 ——
    for (const s of [-1, 1]) {
      const P = new THREE.Group(); P.position.set(s * 1.95, 0, 0); G.add(P);
      P.add(K.mesh(K.boxGeo(0.74, 0.24, 0.74), Wt, [0, 0.12, 0]));
      P.add(K.mesh(K.boxGeo(0.64, 0.1, 0.64), Wt, [0, 0.29, 0]));
      P.add(K.mesh(K.boxGeo(0.52, 1.62, 0.52), Wt, [0, 1.15, 0]));
      P.add(K.mesh(K.boxGeo(0.6, 0.06, 0.6), Wt, [0, 1.99, 0]));
      P.add(K.mesh(K.boxGeo(0.7, 0.11, 0.7), Wt, [0, 2.07, 0]));
      P.add(K.mesh(K.boxGeo(0.62, 0.05, 0.62), Wt, [0, 2.15, 0]));
      const bag = mk();
      for (const fz of [0.262, -0.262]) {
        // 嵌板边框
        for (const [w, h, x, y] of [[0.36, 0.035, 0, 0.56], [0.36, 0.035, 0, 1.72], [0.035, 1.16, -0.18, 1.14], [0.035, 1.16, 0.18, 1.14]]) P.add(K.mesh(K.boxGeo(w, h, 0.03), Wt, [x, y, fz]));
        // 浮雕藤蔓：一根波浪主藤 + 两侧小叶 + 顶部花饰 + 底部一对小涡卷
        const z = fz + Math.sign(fz) * 0.012, pts = [];
        for (let i = 0; i <= 24; i++) { const t = i / 24; pts.push(V(Math.sin(t * Math.PI * 3) * 0.06, 0.66 + t * 0.92, z)); }
        tube(bag, pts, 0.011); vine(bag, pts, 2, 0.9, z);
        rosette(bag, 0, 1.62, 0.06, 6, z);
        tube(bag, spiral(-0.07, 0.68, 0.06, 0, 0.9, 1, z), 0.009);
        tube(bag, spiral(0.07, 0.68, 0.06, Math.PI, 0.9, -1, z), 0.009);
      }
      flush(P, bag);
      // 瓶饰 + 松果顶
      const urnPts = [[0, 0], [0.16, 0], [0.16, 0.05], [0.08, 0.1], [0.06, 0.18], [0.16, 0.27], [0.22, 0.4], [0.2, 0.5], [0.24, 0.54], [0.24, 0.58], [0.18, 0.56], [0.12, 0.6], [0.13, 0.7], [0.09, 0.82], [0.03, 0.9], [0, 0.92]];
      P.add(K.mesh(new THREE.LatheGeometry(urnPts.map(([a, b]) => new THREE.Vector2(a, b)), 16), Wt, [0, 2.18, 0], null, 0.82));
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; P.add(K.mesh(new THREE.SphereGeometry(0.028, 6, 4), Wt, [Math.cos(a) * 0.15, 2.18 + 0.38 * 0.82, Math.sin(a) * 0.15])); }
    }

    // —— 门扇（白色铸铁，向中间拱起，微微开着） ——
    const W = 1.58, n = 10;
    for (const s of [-1, 1]) {
      const L = new THREE.Group(); L.position.set(s * 1.66, 0, 0); L.rotation.y = s * (s < 0 ? 0.5 : 0.28); G.add(L);
      const bag = mk(), X = (u) => -s * u * W, H = (u) => 1.32 + 0.38 * Math.sin(u * Math.PI / 2);
      for (let i = 0; i <= n; i++) {
        const u = i / n, hh = H(u);
        L.add(K.mesh(new THREE.CylinderGeometry(0.013, 0.013, hh, 5), Wt, [X(u), hh / 2 + 0.05, 0]));
        L.add(K.mesh(new THREE.ConeGeometry(0.026, 0.09, 5), Wt, [X(u), hh + 0.12, 0]));
        L.add(K.mesh(new THREE.SphereGeometry(0.02, 6, 4), Wt, [X(u), hh + 0.06, 0]));
      }
      const top = []; for (let i = 0; i <= 20; i++) { const u = i / 20; top.push(V(X(u), H(u) - 0.08)); }
      tube(bag, top, 0.017);
      for (const y of [0.14, 0.5, 1.04]) L.add(K.mesh(K.boxGeo(W, 0.032, 0.032), Wt, [-s * W / 2, y, 0]));
      // 下段：一排小 C 形涡卷
      for (let i = 0; i < n; i++) { const xm = (X(i / n) + X((i + 1) / n)) / 2; tube(bag, spiral(xm, 0.32, 0.075, i % 2 ? Math.PI / 2 : -Math.PI / 2, 0.85, i % 2 ? 1 : -1), 0.009); }
      // 中段：椭圆花环 + 两侧相向涡卷 + 藤蔓小叶
      const cx = X(0.5), cy = 0.77;
      const ring = []; for (let i = 0; i <= 32; i++) { const a = (i / 32) * Math.PI * 2; ring.push(V(cx + Math.cos(a) * 0.13, cy + Math.sin(a) * 0.19)); }
      tube(bag, ring, 0.012); vine(bag, ring, 3, 0.8); rosette(bag, cx, cy, 0.06, 6);
      for (const k of [-1, 1]) {
        const sx = cx + k * 0.42;
        const sp = spiral(sx, cy, 0.19, k > 0 ? 0 : Math.PI, 1.15, k > 0 ? 1 : -1);
        tube(bag, sp, 0.011); vine(bag, sp, 4, 0.85);
        tube(bag, [V(sx + k * 0.19, cy), V(cx + k * 0.18, cy + 0.06), V(cx + k * 0.13, cy)], 0.01);
      }
      // 上段：靠中间的较高处加一对小涡卷
      for (const u of [0.7, 0.86]) tube(bag, spiral(X(u), 1.32, 0.08, Math.PI / 2, 0.9, s), 0.009);
      flush(L, bag);
    }

    // —— 顶拱：两个大涡卷相向卷向中间的花形圆章 ——
    {
      const bag = mk(), arch = [], y0 = 1.98;
      for (let i = 0; i <= 40; i++) { const a = Math.PI - (i / 40) * Math.PI; arch.push(V(Math.cos(a) * 1.64, y0 + Math.sin(a) * 0.82)); }
      tube(bag, arch, 0.02); vine(bag, arch, 2, 1.1);
      tube(bag, [V(-1.64, y0), V(1.64, y0)], 0.018);
      for (const k of [-1, 1]) {
        const sp = spiral(k * 0.78, y0 + 0.3, 0.26, k < 0 ? Math.PI : 0, 1.2, k < 0 ? -1 : 1);
        tube(bag, sp, 0.014); vine(bag, sp, 3, 1.0);
        const cs = spiral(k * 1.28, y0 + 0.16, 0.12, k < 0 ? 0 : Math.PI, 1.0, k < 0 ? 1 : -1);
        tube(bag, cs, 0.011);
      }
      const med = []; for (let i = 0; i <= 32; i++) { const a = (i / 32) * Math.PI * 2; med.push(V(Math.cos(a) * 0.2, y0 + 0.5 + Math.sin(a) * 0.2)); }
      tube(bag, med, 0.016);
      rosette(bag, 0, y0 + 0.5, 0.11, 8); rosette(bag, 0, y0 + 0.5, 0.06, 6);
      for (const k of [-1, 1]) tube(bag, [V(k * 0.2, y0 + 0.5), V(k * 0.34, y0 + 0.36), V(k * 0.3, y0 + 0.12), V(k * 0.12, y0)], 0.012);
      flush(G, bag);
      G.add(K.mesh(new THREE.SphereGeometry(0.06, 10, 8), Wt, [0, y0 + 0.86, 0]));
      G.add(K.mesh(new THREE.ConeGeometry(0.05, 0.22, 8), Wt, [0, y0 + 1.0, 0]));
      const lb = mk(); rosette(lb, 0, y0 + 0.86, 0.09, 6); flush(G, lb);
    }

    // —— 两侧短栅栏（白色，栏间小涡卷） ——
    for (const s of [-1, 1]) {
      const bag = mk();
      for (let i = 1; i <= 7; i++) {
        const x = s * (2.21 + i * 0.16);
        G.add(K.mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.86, 5), Wt, [x, 0.45, 0]));
        G.add(K.mesh(new THREE.SphereGeometry(0.022, 6, 4), Wt, [x, 0.9, 0]));
        if (i < 7) tube(bag, spiral(x + s * 0.08, 0.66, 0.06, i % 2 ? 0 : Math.PI, 0.85, i % 2 ? 1 : -1), 0.008);
      }
      tube(bag, [V(s * 2.3, 0.8), V(s * 3.36, 0.8)], 0.012);
      tube(bag, [V(s * 2.3, 0.14), V(s * 3.36, 0.14)], 0.012);
      flush(G, bag);
    }
    return G;
  }
}

// ── 几何小工具 ──
function gravelTex() {
  const R = K.rng(77);
  return K.canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#e2d6c4'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 6000; i++) { const k = 0.78 + R() * 0.4; g.fillStyle = K.css(R() < 0.08 ? '#e8c4bc' : '#e2d6c4', k); g.beginPath(); g.arc(R() * w, R() * h, 0.6 + R() * 1.6, 0, 7); g.fill(); }
  }, { repeat: [1, 1] });
}
function inPoly(x, z, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
function distToPoly(x, z, poly) {
  let best = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, az] = poly[j], [bx, bz] = poly[i], dx = bx - ax, dz = bz - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  }
  return best;
}
function inRotRect(x, z, cx, cz, ry, hx, hz) {
  const dx = x - cx, dz = z - cz, c = Math.cos(ry), s = Math.sin(ry);
  const lx = dx * c - dz * s, lz = dx * s + dz * c;
  return Math.abs(lx) < hx && Math.abs(lz) < hz;
}
