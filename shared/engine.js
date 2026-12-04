// ─────────────────────────────────────────────────────────────
//  engine.js — 微缩场景通用引擎
//  渲染器 / 后期辉光 / 天空 + 远山 / 四种光照预设 / 镜头导览 /
//  轻点靠近 / 萤火虫 / 烟花 / 合成环境音 / 全部 UI
// ─────────────────────────────────────────────────────────────
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as kit from './kit.js';
import { U, rng, glowTex, clamp } from './kit.js';

// ── 图标（线性 SVG） ─────────────────────────────────────────
const sv = (d, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" ${extra}>${d}</svg>`;
export const ICONS = {
  moon: sv('<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>'),
  bright: sv('<path d="M9 4.5A7.5 7.5 0 1 0 19.5 15 6 6 0 0 1 9 4.5z"/><path d="M18 3v3M16.5 4.5h3"/>'),
  sun: sv('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
  sunset: sv('<path d="M17 18a5 5 0 0 0-10 0"/><path d="M12 9V3M4.2 10.2l1.4 1.4M2 18h2M20 18h2M18.4 11.6l1.4-1.4M23 22H1M16 6l-4-4-4 4"/>'),
  gala: sv('<path d="M12 2v4M12 18v4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M2 12h4M18 12h4M4.9 19.1l2.8-2.8M16.3 7.7l2.8-2.8"/><circle cx="12" cy="12" r="2"/>'),
  sound: sv('<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>'),
  mute: sv('<path d="M11 5 6 9H2v6h4l5 4z"/><path d="m23 9-6 6M17 9l6 6"/>'),
  pause: sv('<path d="M9 5v14M15 5v14"/>'),
  play: sv('<path d="M7 4.5v15l12-7.5z"/>'),
  full: sv('<path d="M3 8V3h5M21 8V3h-5M3 16v5h5M21 16v5h-5"/>'),
  orbit: sv('<ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(-20 12 12)"/><circle cx="12" cy="12" r="2.5"/>'),
  peak: sv('<path d="m3 19 6-9 4 5 3-4 5 8z"/>'),
  house: sv('<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10M10 20v-6h4v6"/>'),
  fountain: sv('<path d="M12 4v8M8 7c1-2 3-3 4-3s3 1 4 3"/><path d="M4 14h16M6 14l1 6h10l1-6"/>'),
  flower: sv('<circle cx="12" cy="10" r="2.2"/><path d="M12 7.8c0-3 0-4 0-4M14.2 10h3.5M9.8 10H6.3M13.6 8.4l2.5-2.5M10.4 8.4 7.9 5.9M12 12.2V21M12 17c-2-2-4-2-5-1M12 15c2-2 4-2 5-1"/>'),
  terrace: sv('<path d="M4 20h16M6 20v-5h12v5M8 15V9h8v6M12 9V4M10 6h4"/>'),
  tree: sv('<circle cx="12" cy="9" r="6"/><path d="M12 15v6M9 21h6"/>'),
  rose: sv('<path d="M12 14c-3 0-5-2-5-5 2 0 3 .5 5 2 2-1.5 3-2 5-2 0 3-2 5-5 5z"/><path d="M12 11c-1-2-1-4 0-6 1 2 1 4 0 6zM12 14v7M12 18c-2 0-3-1-4-2"/>'),
  glass: sv('<path d="M3 20h18M5 20v-8a7 7 0 0 1 14 0v8M12 5v15M5 14h14"/>'),
  temple: sv('<path d="M4 9h16M5 9a7 5 0 0 1 14 0M6 9v9M10 9v9M14 9v9M18 9v9M3 21h18M4 18h16"/>'),
  palace: sv('<path d="M2 20h20M4 20V11h4v9M16 20V11h4v9M8 20V8h8v12M12 3v2M9 8a3 3 0 0 1 6 0M11 20v-4h2v4"/>'),
  castle: sv('<path d="M3 21h18M5 21V11h4v10M15 21V11h4v10M9 21v-7h6v7M5 11l2-6 2 6M15 11l2-6 2 6M9 14l3-8 3 8M12 6V3"/>'),
  carousel: sv('<path d="M3 9 12 4l9 5H3z"/><path d="M12 2v2M5 9v10M19 9v10M12 9v10M3 19h18"/><path d="M8 13.5c0-1.2 1-2 2-2h1.5M8 13.5v2M16 15c0-1.2-1-2-2-2"/>'),
  film: sv('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 5v14M17 5v14M3 9h4M3 15h4M17 9h4M17 15h4"/><path d="m10.5 9.8 3.5 2.2-3.5 2.2z" fill="currentColor"/>'),
  tower: sv('<path d="M8 21V11h8v10M6.5 11h11M12 3.5 7.5 11h9zM11 21v-3h2v3M12 3.5V2"/>'),
  view: sv('<path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
  tea: sv('<path d="M4 10h12v3a6 6 0 0 1-12 0z"/><path d="M16 11h1.5a2.5 2.5 0 0 1 0 5H15M3 21h15M8 3c-1 1.5 1 2.5 0 4M12 3c-1 1.5 1 2.5 0 4"/>'),
  swan: sv('<path d="M3 16c2 3 9 4 14 1 2-1.2 3-3 3-5-2 1-4 1.5-6 .5"/><path d="M14 12.5c-1.5-2-1.6-4.6-.2-6.3 1-1.2 2.8-1.2 3.6.2"/><path d="M17.4 6.4 19.5 7"/>'),
  help: sv('<path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14"/><circle cx="12" cy="17.5" r=".6" fill="currentColor"/>'),
  close: sv('<path d="M6 6l12 12M18 6 6 18"/>'),
};

// ── 默认光照预设 ─────────────────────────────────────────────
const BASE_PRESETS = {
  dark: {
    skyTop: '#05040c', skyMid: '#0d0a1b', skyBot: '#1a1430', midPos: -0.16,
    fog: '#0d0a16', fogNear: 120, fogFar: 1500,
    hemiSky: '#4a4f86', hemiGround: '#1a1222', hemi: 0.35, ambient: 0.04,
    sun: '#9aa8ff', sunI: 0.5, sunPos: [-6, 16, -14],
    env: 0.08, exposure: 1.0,
    win: 1.25, lamp: 1.0, water: 0.5,
    stars: 1, clouds: 0, cloud: '#2d2940',
    hillNear: '#0c0a15', hillFar: '#120f20', hillFar2: '#161226', tree: '#08070d',
    celest: '#ebe6ff', celestA: 1, celestSize: 62, celestDir: [-12, -7.2], celestSun: 0,
    bloom: 0.6, bloomT: 0.82, bloomR: 0.45,
    rim: 0.75, fglow: 0.28, fountain: 0.9, firefly: 1, fireworks: 0,
  },
  bright: {
    skyTop: '#05051a', skyMid: '#0c0d26', skyBot: '#191838', midPos: -0.16,
    fog: '#151430', fogNear: 120, fogFar: 1500,
    hemiSky: '#8f9cff', hemiGround: '#2a2135', hemi: 0.95, ambient: 0.08,
    sun: '#c6ceff', sunI: 1.4, sunPos: [-8, 18, -10],
    env: 0.3, exposure: 1.05,
    win: 1.05, lamp: 0.9, water: 0.4,
    stars: 1, clouds: 0, cloud: '#3c3858',
    hillNear: '#100e1d', hillFar: '#141228', hillFar2: '#1a1830', tree: '#0a0912',
    celest: '#f1eeff', celestA: 1, celestSize: 66, celestDir: [-10, -7.2], celestSun: 0,
    bloom: 0.45, bloomT: 0.88, bloomR: 0.42,
    rim: 0.55, fglow: 0.18, fountain: 0.9, firefly: 0.85, fireworks: 0,
  },
  day: {
    skyTop: '#7aa6c8', skyMid: '#b5cfdc', skyBot: '#dce8e6', midPos: -0.16,
    fog: '#c3d6d4', fogNear: 140, fogFar: 1700,
    hemiSky: '#e3f0ff', hemiGround: '#5d6b4f', hemi: 1.15, ambient: 0.12,
    sun: '#fff3e0', sunI: 2.7, sunPos: [14, 24, 16],
    env: 0.7, exposure: 1.0,
    win: 0.35, lamp: 0.0, water: 0.06,
    stars: 0, clouds: 1, cloud: '#ffffff',
    hillNear: '#3f7d55', hillFar: '#6b9a7e', hillFar2: '#9cbba8', tree: '#2a573d',
    celest: '#fffbe8', celestA: 0, celestSize: 50, celestDir: [30, 25], celestSun: 1,
    bloom: 0.18, bloomT: 1.1, bloomR: 0.4,
    rim: 0.12, fglow: 0.0, fountain: 0.55, firefly: 0.12, fireworks: 0,
  },
  sunset: {
    skyTop: '#5e4a86', skyMid: '#b07c9c', skyBot: '#f4bb8e', midPos: -0.16,
    fog: '#9a6e86', fogNear: 120, fogFar: 1600,
    hemiSky: '#ffc4a8', hemiGround: '#3d2a3e', hemi: 0.75, ambient: 0.08,
    sun: '#ffab78', sunI: 1.9, sunPos: [-24, 8, 6],
    env: 0.38, exposure: 1.0,
    win: 0.9, lamp: 0.6, water: 0.22,
    stars: 0.25, clouds: 1, cloud: '#f0b3a5',
    hillNear: '#493252', hillFar: '#6d4c6d', hillFar2: '#8e6983', tree: '#2a1c30',
    celest: '#fff1d4', celestA: 0.9, celestSize: 56, celestDir: [-50, -7.8], celestSun: 1,
    bloom: 0.35, bloomT: 0.92, bloomR: 0.45,
    rim: 0.3, fglow: 0.1, fountain: 0.8, firefly: 0.5, fireworks: 0,
  },
};
const COLOR_KEYS = ['skyTop', 'skyMid', 'skyBot', 'fog', 'hemiSky', 'hemiGround', 'sun', 'cloud', 'hillNear', 'hillFar', 'hillFar2', 'tree', 'celest'];

function toState(p) {
  const s = {};
  for (const [k, v] of Object.entries(p)) {
    if (COLOR_KEYS.includes(k)) s[k] = new THREE.Color(v);
    else if (Array.isArray(v)) s[k] = v.slice();
    else s[k] = v;
  }
  return s;
}

// ── 主入口 ──────────────────────────────────────────────────
export async function createExperience(cfg) {
  const presetDefs = {};
  for (const p of cfg.presetOrder) {
    const base = BASE_PRESETS[p.base || p.id] || BASE_PRESETS.dark;
    presetDefs[p.id] = { ...base, ...(cfg.presets?.[p.id] || {}) };
  }
  let presetId = cfg.defaultPreset || cfg.presetOrder[0].id;
  const target = toState(presetDefs[presetId]);
  const state = toState(presetDefs[presetId]);

  const ui = buildUI(cfg);
  ui.setProgress(0.08, '正在搭建舞台…');

  // ── 渲染器 ──
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  const maxPR = Math.min(devicePixelRatio, 1.25);
  let pr = maxPR;
  renderer.setPixelRatio(pr);
  renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false; // 场景是静态的：只在光照变化时重绘阴影
  ui.stage.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(cfg.fov || 34, innerWidth / innerHeight, 0.1, 2400);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

  // ── 灯光 ──
  const hemi = new THREE.HemisphereLight('#ffffff', '#222222', 1);
  const ambient = new THREE.AmbientLight('#ffffff', 0.1);
  const sun = new THREE.DirectionalLight('#ffffff', 1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera, ext = cfg.shadowExtent || 20;
  sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 1; sc.far = 120;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  scene.add(hemi, ambient, sun, sun.target);

  // ── 天空（跟随相机） ──
  const skyGroup = new THREE.Group(); scene.add(skyGroup);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, midPos: { value: 0.1 } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }`,
    fragmentShader: `uniform vec3 top, mid, bot; uniform float midPos; varying vec3 vDir;
      void main(){ float h = vDir.y;
        vec3 c = h > midPos ? mix(mid, top, smoothstep(midPos, midPos + 0.5, h)) : mix(bot, mid, smoothstep(midPos - 0.14, midPos, h));
        gl_FragColor = vec4(c, 1.0); }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1000, 32, 16), skyMat);
  sky.renderOrder = -10; sky.frustumCulled = false; skyGroup.add(sky);

  // 星星
  const starCount = 1800, sp = new Float32Array(starCount * 3), ss = new Float32Array(starCount);
  const R = rng(4);
  for (let i = 0; i < starCount; i++) {
    const az = R() * Math.PI * 2, el = Math.asin(-0.3 + R() * 1.3);
    sp.set([Math.cos(az) * Math.cos(el) * 900, Math.sin(el) * 900, Math.sin(az) * Math.cos(el) * 900], i * 3);
    ss[i] = R();
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  starGeo.setAttribute('aSeed', new THREE.BufferAttribute(ss, 1));
  const starMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: U.time, uA: { value: 1 }, uPR: { value: renderer.getPixelRatio() } },
    vertexShader: `attribute float aSeed; uniform float uTime, uPR; varying float vA;
      void main(){ vA = 0.45 + 0.55 * sin(uTime * (0.6 + aSeed * 2.0) + aSeed * 40.0);
        vA *= step(0.35, aSeed) * 0.7 + 0.3;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = (1.0 + aSeed * aSeed * 2.6) * uPR; gl_Position = projectionMatrix * mv; gl_Position.z = gl_Position.w * 0.9999; }`,
    fragmentShader: `uniform float uA; varying float vA;
      void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d) * vA * uA; if (a < 0.01) discard;
        gl_FragColor = vec4(vec3(1.0, 0.97, 0.92), a); }`,
  });
  const stars = new THREE.Points(starGeo, starMat); stars.frustumCulled = false; stars.renderOrder = -9; skyGroup.add(stars);

  // 月亮 / 太阳
  const celestTex = kit.canvasTex(256, 256, (g, w) => {
    const c = w / 2;
    const halo = g.createRadialGradient(c, c, w * 0.1, c, c, c);
    halo.addColorStop(0, 'rgba(255,255,255,0.55)'); halo.addColorStop(0.35, 'rgba(255,255,255,0.12)'); halo.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = halo; g.fillRect(0, 0, w, w);
    const disc = g.createRadialGradient(c - 6, c - 6, 2, c, c, w * 0.13);
    disc.addColorStop(0, '#ffffff'); disc.addColorStop(0.85, '#f1eef6'); disc.addColorStop(1, '#d9d4e6');
    g.fillStyle = disc; g.beginPath(); g.arc(c, c, w * 0.13, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(160,150,190,0.18)';
    [[-10, -8, 7], [12, 6, 9], [-4, 14, 5], [9, -13, 4]].forEach(([x, y, r]) => { g.beginPath(); g.arc(c + x, c + y, r, 0, 7); g.fill(); });
  });
  // 太阳：没有斑点的柔光盘 + 大范围暖光晕（白天 / 夕阳用）
  const sunTex = kit.canvasTex(256, 256, (g, w) => {
    const c = w / 2;
    const halo = g.createRadialGradient(c, c, w * 0.06, c, c, c);
    halo.addColorStop(0, 'rgba(255,255,255,0.9)'); halo.addColorStop(0.18, 'rgba(255,255,255,0.45)'); halo.addColorStop(0.45, 'rgba(255,255,255,0.12)'); halo.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = halo; g.fillRect(0, 0, w, w);
    const disc = g.createRadialGradient(c, c, 0, c, c, w * 0.12);
    disc.addColorStop(0, '#ffffff'); disc.addColorStop(0.7, '#fffaf0'); disc.addColorStop(1, 'rgba(255,248,235,0.85)');
    g.fillStyle = disc; g.beginPath(); g.arc(c, c, w * 0.12, 0, Math.PI * 2); g.fill();
  });
  const celest = new THREE.Sprite(new THREE.SpriteMaterial({ map: celestTex, transparent: true, depthWrite: false, fog: false }));
  celest.renderOrder = -8; scene.add(celest);

  // ── 地形（远山 + 树） ──
  const terrain = buildTerrain(cfg.terrain || {});
  scene.add(terrain.group);

  // ── 云 ──
  const clouds = buildClouds(cfg.cloudSeed || 2);
  scene.add(clouds.group);

  // ── 萤火虫 ──
  const flies = buildFireflies(cfg.fireflies || { rx: 17, rz: 13, count: 160 }, renderer.getPixelRatio());
  scene.add(flies);

  // ── 烟花（可选） ──
  const fireworks = cfg.presetOrder.some((p) => presetDefs[p.id].fireworks > 0) ? buildFireworks(renderer.getPixelRatio()) : null;
  if (fireworks) scene.add(fireworks.points, fireworks.light);

  // ── 后期 ──
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 1, 0.5, 0.7);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  // ── 控制 ──
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.minDistance = cfg.minDistance || 3.5; controls.maxDistance = cfg.maxDistance || 60;
  controls.minPolarAngle = 0.15; controls.maxPolarAngle = 1.48;
  controls.autoRotateSpeed = 0.35; controls.rotateSpeed = 0.6; controls.zoomSpeed = 0.8;

  // ── 场景上下文 ──
  const glows = [], lights = [], ticks = [], pickables = [];
  const ctx = {
    THREE, kit, U, scene, camera, renderer, controls, pickables,
    glow(mat, base = 1, kind = 'win') { glows.push({ mat, base, kind }); return mat; },
    light(l, base = 1, kind = 'lamp') { lights.push({ l, base, kind }); scene.add(l); return l; },
    onTick(fn) { ticks.push(fn); },
    get preset() { return presetId; },
    state,
  };

  ui.setProgress(0.25, cfg.loadingText || '正在种花…');
  await new Promise((r) => setTimeout(r, 30));
  try { await document.fonts?.ready; } catch (e) { /* ignore */ }
  await cfg.build(ctx, (p, txt) => ui.setProgress(0.25 + p * 0.7, txt));

  // ── 预设应用 ──
  function applyState() {
    skyMat.uniforms.top.value.copy(state.skyTop); skyMat.uniforms.mid.value.copy(state.skyMid);
    skyMat.uniforms.bot.value.copy(state.skyBot); skyMat.uniforms.midPos.value = state.midPos;
    if (!scene.fog) scene.fog = new THREE.Fog(0, 1, 2);
    scene.fog.color.copy(state.fog); scene.fog.near = state.fogNear; scene.fog.far = state.fogFar;
    hemi.color.copy(state.hemiSky); hemi.groundColor.copy(state.hemiGround); hemi.intensity = state.hemi;
    ambient.intensity = state.ambient;
    sun.color.copy(state.sun); sun.intensity = state.sunI;
    sun.position.set(...state.sunPos).normalize().multiplyScalar(50);
    scene.environmentIntensity = state.env;
    renderer.toneMappingExposure = state.exposure;
    starMat.uniforms.uA.value = state.stars; stars.visible = state.stars > 0.01;
    clouds.mat.color.copy(state.cloud); clouds.mat.emissive.copy(state.cloud).multiplyScalar(0.55);
    clouds.mat.opacity = state.clouds; clouds.group.visible = state.clouds > 0.01;
    terrain.near.color.copy(state.hillNear); terrain.far.color.copy(state.hillFar); terrain.far2.color.copy(state.hillFar2);
    terrain.tree.color.copy(state.tree);
    const [az, el] = state.celestDir, a = az * Math.PI / 180, e = el * Math.PI / 180;
    celest.position.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)).multiplyScalar(cfg.celestDist || 95);
    celest.material.color.copy(state.celest); celest.material.opacity = state.celestA; celest.visible = state.celestA > 0.01;
    celest.material.map = state.celestSun > 0.5 ? sunTex : celestTex;
    celest.scale.setScalar(state.celestSize * 0.27 * (cfg.celestDist || 95) / 95);
    bloom.strength = state.bloom; bloom.threshold = state.bloomT; bloom.radius = state.bloomR;
    U.rim.value = state.rim; U.fglow.value = state.fglow; U.fountain.value = state.fountain; U.firefly.value = state.firefly;
    for (const g of glows) g.mat.emissiveIntensity = g.base * (state[g.kind] ?? 1);
    for (const o of lights) o.l.intensity = o.base * (state[o.kind] ?? 1);
  }
  let shadowFrames = 8;
  function lerpState(k) {
    let moving = false;
    for (const key of Object.keys(target)) {
      const tv = target[key], sv2 = state[key];
      if (tv instanceof THREE.Color) { if (!sv2.equals(tv)) { sv2.lerp(tv, k); moving = true; } }
      else if (Array.isArray(tv)) for (let i = 0; i < tv.length; i++) { const d = tv[i] - sv2[i]; if (Math.abs(d) > 1e-4) { sv2[i] += d * k; if (key === 'sunPos') shadowFrames = 2; } else sv2[i] = tv[i]; }
      else if (typeof tv === 'number') { const d = tv - sv2; if (Math.abs(d) > 1e-4) { state[key] = sv2 + d * k; moving = true; } else state[key] = tv; }
    }
    return moving;
  }
  function setPreset(id) {
    presetId = id;
    Object.assign(target, toState(presetDefs[id]));
    ui.markPreset(id, presetDefs[id].uiLight);
    audio.setMode(id);
    cfg.onPreset?.(id, ctx);
  }

  // ── 镜头导览 ──
  let tween = null, activeSpot = cfg.hotspots[0].id, idleT = 0;
  const portraitK = () => { const a = camera.aspect; return a < 1 ? clamp(1.25 / a, 1, 2.3) : a < 1.35 ? 1.15 : 1; };
  function spotPose(h) {
    const t = new THREE.Vector3(...h.target), p = new THREE.Vector3(...h.pos);
    p.sub(t).multiplyScalar(h.id === cfg.hotspots[0].id ? portraitK() : Math.sqrt(portraitK())).add(t);
    return { p, t };
  }
  function flyTo(p, t, dur = 2.0, fov = camera.fov) {
    const from = { p: camera.position.clone(), t: controls.target.clone() };
    tween = { from, to: { p, t }, t0: performance.now(), dur: dur * 1000, arc: Math.min(5, from.p.distanceTo(p) * 0.18), f0: camera.fov, f1: fov };
    controls.enabled = false; controls.autoRotate = false;
  }
  function goSpot(id, dur) {
    const h = cfg.hotspots.find((x) => x.id === id); if (!h) return;
    if (h.tour) { startTour(h.tour, { loop: true }); return; }
    activeSpot = id; ui.markSpot(id); ui.hero(id === cfg.hotspots[0].id);
    const { p, t } = spotPose(h); flyTo(p, t, dur, h.fov || cfg.fov || 34);   // 镜头可带自己的视角宽度（如阳台广角）
  }

  // 轻点靠近
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let down = null;
  renderer.domElement.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; idleT = 0; controls.autoRotate = false; });
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (!down) return;
    if (tour) { down = null; stopTour(); return; }
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), dt = performance.now() - down.t; down = null;
    if (moved > 6 || dt > 400) return;
    ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(pickables, true)[0];
    if (!hit) return;
    const t = hit.point.clone();
    const dir = camera.position.clone().sub(controls.target).normalize();
    const dist = Math.max(controls.minDistance + 1.5, camera.position.distanceTo(controls.target) * 0.55);
    activeSpot = null; ui.markSpot(null); ui.hero(false);
    flyTo(t.clone().addScaledVector(dir, dist), t, 1.6);
  });

  // ── 电影漫游（录屏用）：按 cfg.tour 依次播放镜头；镜头可指定光照与临时状态（如太阳方位），黑场淡入淡出 ──
  let tour = null;
  const baseFov = camera.fov;
  const easeS = (k) => 0.5 - 0.5 * Math.cos(Math.PI * clamp(k));
  function override(o) {
    for (const [k, v] of Object.entries(o || {})) {
      if (Array.isArray(v)) { target[k] = [...v]; state[k] = [...v]; }
      else if (typeof v === 'number') { target[k] = v; state[k] = v; }
      else if (typeof v === 'string' && target[k] instanceof THREE.Color) { target[k].set(v); state[k].set(v); }
    }
  }
  function loadShot(i) {
    const s = tour.list[i], V = (a) => new THREE.Vector3(...a);
    if (s.preset) { setPreset(s.preset); Object.assign(state, toState(presetDefs[presetId])); }
    override(s.state); shadowFrames = 2;
    const fn = typeof s.pose === 'function' ? s.pose : null;   // 跟随式镜头：每帧由 pose(k, elapsed) 给出机位
    Object.assign(tour, { i, s, fn, t0: performance.now(), c0: fn ? null : V(s.cam[0]), l0: fn ? null : V(s.look[0]),
      cam: !fn && s.cam.length > 1 ? new THREE.CatmullRomCurve3(s.cam.map(V), false, 'centripetal') : null,
      look: !fn && s.look.length > 1 ? new THREE.CatmullRomCurve3(s.look.map(V), false, 'centripetal') : null });
    camera.fov = s.fov || baseFov; camera.updateProjectionMatrix();
    poseTour(0);
  }
  function poseTour(k) {
    if (tour.fn) { const r = tour.fn(k, elapsed); camera.position.set(...r.p); controls.target.set(...r.t); }
    else {
      const e = tour.s.linear ? clamp(k) : easeS(k);
      camera.position.copy(tour.cam ? tour.cam.getPoint(e) : tour.c0);
      controls.target.copy(tour.look ? tour.look.getPoint(e) : tour.l0);
    }
    camera.lookAt(controls.target);
  }
  function startTour(list = cfg.tour, opts = {}) {
    if (!list?.length || tour) return;
    tween = null; activeSpot = null; ui.markSpot(null); ui.hero(false);
    controls.enabled = false; controls.autoRotate = false;
    tour = { i: -1, phase: 'wait', until: performance.now() + 700, list, loop: !!opts.loop };
    ui.touring(true); ui.fade(true); ui.tourHint(true); setTimeout(() => ui.tourHint(false), 3500);
  }
  function stopTour() {
    if (!tour) return;
    tour = null; ui.touring(false); ui.fade(false); ui.tourHint(false);
    camera.fov = baseFov; camera.updateProjectionMatrix(); controls.enabled = true;
    goSpot(cfg.hotspots[0].id, 2.4);
  }
  function tickTour(now) {
    if (tour.phase === 'wait') {
      if (now < tour.until) return;
      let n = tour.i + 1;
      if (n >= tour.list.length) { if (!tour.loop) { stopTour(); return; } n = 0; }
      loadShot(n); tour.phase = 'play'; ui.fade(false); return;
    }
    const k = (now - tour.t0) / (tour.s.dur * 1000);
    poseTour(Math.min(1, k));
    if (tour.phase === 'play' && k >= 1 - 0.65 / tour.s.dur) { tour.phase = 'out'; ui.fade(true); }
    if (k >= 1) { tour.phase = 'wait'; tour.until = now + 120; }
  }
  ui.onTour = () => (tour ? stopTour() : startTour());
  // 导航里带 tour 的镜头（如“骑木马”）：进入循环播放

  // ── 声音 ──
  const audio = new Ambience(cfg.audio || {});

  // ── UI 事件 ──
  ui.onPreset = setPreset;
  ui.onSpot = (id) => goSpot(id);
  let paused = false;
  ui.onPause = () => { paused = !paused; ui.setPaused(paused); };
  ui.onSound = () => { const on = audio.toggle(presetId); ui.setSound(on); };

  addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT') return;
    const n = parseInt(e.key, 10);
    if (n >= 1 && n <= cfg.hotspots.length) goSpot(cfg.hotspots[n - 1].id);
    if (e.code === 'Space') { e.preventDefault(); ui.onPause(); }
    if (e.code === 'Escape') stopTour();
    if (e.code === 'KeyT') ui.onTour();
  });
  function resize() {
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    renderer.setPixelRatio(pr); composer.setPixelRatio(pr);
    renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight);
  }
  addEventListener('resize', resize);
  // 自适应分辨率：低端显卡自动降低像素比，保证流畅
  let perfT0 = 0, perfN = 0, perfSkip = 1;
  function adapt() {
    const now = performance.now();
    if (!perfT0) perfT0 = now;
    perfN++;
    if (now - perfT0 < 1500) return;
    const fps = (perfN * 1000) / (now - perfT0); perfT0 = now; perfN = 0;
    if (perfSkip-- > 0) return;
    let npr = pr;
    if (fps < 34 && pr > 0.6) npr = Math.max(0.6, pr - (fps < 20 ? 0.35 : 0.2));
    else if (fps > 58 && pr < maxPR) npr = Math.min(maxPR, pr + 0.15);
    if (npr !== pr) { pr = npr; resize(); perfSkip = 1; }
  }

  // 初始机位：从更远处滑入
  const first = spotPose(cfg.hotspots[0]);
  camera.position.copy(first.p).sub(first.t).multiplyScalar(1.6).add(first.t).add(new THREE.Vector3(8, 6, 0));
  controls.target.copy(first.t);
  ui.markSpot(activeSpot); ui.markPreset(presetId, presetDefs[presetId].uiLight); ui.hero(true);
  applyState();

  // 调试句柄（控制台可用）：__mm.snap('day') 立即切换光照，__mm.go('house') 立即跳机位
  window.__mm = {
    ctx, renderer, composer, bloom, scene, camera, sun,
    snap(id) { if (id) setPreset(id); Object.assign(state, toState(presetDefs[presetId])); shadowFrames = 2; },
    go(id) { const h = cfg.hotspots.find((x) => x.id === id); if (!h) return; activeSpot = id; ui.markSpot(id); ui.hero(id === cfg.hotspots[0].id); const { p, t } = spotPose(h); tween = null; camera.position.copy(p); controls.target.copy(t); controls.enabled = true; camera.fov = h.fov || cfg.fov || 34; camera.updateProjectionMatrix(); },
  };

  // ── 主循环 ──
  const clock = new THREE.Clock();
  let elapsed = 0, started = false;
  const frame = () => {
    const dt = Math.min(clock.getDelta(), 0.1);
    if (!paused) elapsed += dt;
    U.time.value = elapsed;

    lerpState(1 - Math.exp(-dt * 2.6));
    applyState();
    if (shadowFrames > 0) { renderer.shadowMap.needsUpdate = true; shadowFrames--; }
    if (started) adapt();

    if (tour) tickTour(performance.now());
    else if (tween) {
      const k = clamp((performance.now() - tween.t0) / tween.dur);
      const e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      camera.position.lerpVectors(tween.from.p, tween.to.p, e);
      if (tween.f0 !== tween.f1) { camera.fov = tween.f0 + (tween.f1 - tween.f0) * e; camera.updateProjectionMatrix(); }
      camera.position.y += Math.sin(Math.PI * e) * tween.arc;
      controls.target.lerpVectors(tween.from.t, tween.to.t, e);
      if (k >= 1) { tween = null; controls.enabled = true; idleT = 0; }
    } else {
      idleT += dt;
      controls.autoRotate = !paused && activeSpot === cfg.hotspots[0].id && idleT > 3.5;
    }
    controls.update();
    skyGroup.position.copy(camera.position);
    clouds.group.rotation.y = elapsed * 0.004;
    if (fireworks) fireworks.update(elapsed, state.fireworks, dt);
    for (const f of ticks) f(dt, elapsed);
    composer.render();
    if (!started) { started = true; ui.done(); setTimeout(() => goSpot(activeSpot, 2.8), 250); }
  };
  renderer.setAnimationLoop(frame);
  window.__mm.frame = frame;
  window.__mm.tour = () => ui.onTour();
  window.__mm.tourAt = (i, k = 0, list = cfg.tour) => { tour = { i, phase: 'debug', list }; loadShot(i); poseTour(k); tour = null; };   // 调试：定格到第 i 个镜头的进度 k   // 调试：页面在后台（rAF 暂停）时可手动推进一帧

  return ctx;
}

// ─────────────────────────────────────────────────────────────
//  地形：近景丘陵 + 两层远山剪影 + 实例化树
// ─────────────────────────────────────────────────────────────
function buildTerrain({ style = 'pine', seed = 3 }) {
  // 舞台式背景：地面从岛下方向远处“落下”，远处两层山脊剪影，让顶部露出一条天空
  const group = new THREE.Group();
  const R = rng(seed);
  const S = THREE.MathUtils.smoothstep;
  const hfn = (x, z) => {
    const r = Math.hypot(x, z);
    const und = Math.sin(x * 0.011 + 1.3) * Math.cos(z * 0.014) * 14 + Math.sin(x * 0.029 + z * 0.021) * 6 + Math.sin(z * 0.053 - x * 0.041) * 2.2;
    return -34 - 0.42 * r + und * S(r, 40, 200);
  };
  const geo = new THREE.PlaneGeometry(1500, 1500, 110, 110); geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = hfn(x, z); p.setY(i, y);
    const k = 0.8 + clamp((y + 0.42 * Math.hypot(x, z) + 50) / 40) * 0.35 + (R() - 0.5) * 0.05;
    col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = k;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const near = new THREE.MeshLambertMaterial({ vertexColors: true });
  group.add(new THREE.Mesh(geo, near));

  // 远山剪影环：topY 为山脊绝对高度
  function ring(radius, yMid, yVar, freq, s) {
    const N = 260, pos = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI * 2;
      const h = yMid + yVar * (0.55 * Math.sin(a * freq + s) + 0.3 * Math.sin(a * freq * 2.7 + s * 2) + 0.15 * Math.sin(a * freq * 6.1 + s));
      const x = Math.cos(a) * radius, z = Math.sin(a) * radius;
      pos.push(x, h - 260, z, x, h, z);
      if (i < N) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    return g;
  }
  const far = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  const far2 = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  group.add(new THREE.Mesh(ring(480, -178, 24, 4, 1.2), far));
  group.add(new THREE.Mesh(ring(720, -222, 30, 3, 4.1), far2));

  // 树
  const tree = new THREE.MeshLambertMaterial({ color: '#2a573d' });
  let tg;
  if (style === 'cypress') {
    tg = kit.merge([new THREE.SphereGeometry(1, 8, 6).scale(0.35, 1.6, 0.35).translate(0, 1.6, 0), new THREE.CylinderGeometry(0.08, 0.1, 0.5, 5).translate(0, 0.25, 0)]);
  } else {
    tg = kit.merge([new THREE.ConeGeometry(0.7, 1.8, 7).translate(0, 1.6, 0), new THREE.ConeGeometry(0.9, 1.6, 7).translate(0, 0.9, 0)]);
  }
  const round = kit.merge([new THREE.IcosahedronGeometry(1, 1).translate(0, 1.6, 0), new THREE.CylinderGeometry(0.1, 0.12, 1, 5).translate(0, 0.5, 0)]);
  const pts = [], pts2 = [];
  for (let i = 0; i < 650; i++) {
    const a = R() * Math.PI * 2, r = 165 + Math.pow(R(), 0.8) * 300;
    const x = Math.cos(a) * r, z = Math.sin(a) * r, sc = 2.6 + R() * 3 + r * 0.01;
    const item = { x, z, y: hfn(x, z) - 0.3, s: [sc, sc * (0.9 + R() * 0.5), sc], ry: R() * 6 };
    (style === 'cypress' && R() < 0.45 ? pts2 : pts).push(item);
  }
  // 山脊上的树（剪影感）
  for (let i = 0; i < 260; i++) {
    const a = R() * Math.PI * 2, r = 476;
    const y = -178 + 24 * (0.55 * Math.sin(a * 4 + 1.2) + 0.3 * Math.sin(a * 4 * 2.7 + 2.4) + 0.15 * Math.sin(a * 4 * 6.1 + 1.2));
    const sc = 6 + R() * 6;
    pts.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, y: y - 2, s: [sc, sc * 1.3, sc], ry: R() * 6 });
  }
  group.add(kit.instances(tg, tree, pts, { cast: false, recv: false }));
  if (pts2.length) group.add(kit.instances(round, tree, pts2, { cast: false, recv: false }));
  return { group, near, far, far2, tree };
}

// ── 云：一簇簇压扁的球 ───────────────────────────────────────
function buildClouds(seed) {
  const R = rng(seed), group = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color: '#fff', emissive: '#888', transparent: true, opacity: 1, fog: false, depthWrite: false });
  const geos = [];
  for (let c = 0; c < 14; c++) {
    const a = R() * Math.PI * 2, r = 240 + R() * 170, y = -30 - R() * 45, s = 10 + R() * 10;
    const cx = Math.cos(a) * r, cz = Math.sin(a) * r;
    const n = 5 + Math.floor(R() * 4);
    for (let i = 0; i < n; i++) {
      const g = new THREE.IcosahedronGeometry(1, 2);
      const t = (i / (n - 1) - 0.5) * 2, k = s * (1 - Math.abs(t) * 0.45) * (0.8 + R() * 0.4);
      kit.xf(g, [cx + Math.cos(a + Math.PI / 2) * t * s * 1.6, y + R() * s * 0.25, cz + Math.sin(a + Math.PI / 2) * t * s * 1.6], [0, 0, 0], [k, k * 0.62, k]);
      geos.push(g);
    }
    const base = new THREE.IcosahedronGeometry(1, 2);
    kit.xf(base, [cx, y - s * 0.25, cz], [0, a, 0], [s * 2.6, s * 0.35, s * 1.2]); geos.push(base);
  }
  group.add(new THREE.Mesh(kit.merge(geos), mat));
  return { group, mat };
}

// ── 萤火虫 / 漂浮光点 ────────────────────────────────────────
function buildFireflies({ rx = 17, rz = 13, count = 240, color = '#fff2c2', yMax = 5 }, pr) {
  const R = rng(17), pos = new Float32Array(count * 3), seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const a = R() * Math.PI * 2, r = Math.sqrt(R());
    pos.set([Math.cos(a) * rx * r, 0.3 + R() * yMax, Math.sin(a) * rz * r], i * 3); seed[i] = R();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: U.time, uA: U.firefly, uPR: { value: pr }, uColor: { value: new THREE.Color(color).multiplyScalar(1.6) } },
    vertexShader: `attribute float aSeed; uniform float uTime, uPR; varying float vA;
      void main(){ float s = aSeed * 6.283;
        vec3 p = position + vec3(sin(uTime * 0.35 + s * 3.0) * 0.9, sin(uTime * 0.5 + s * 5.0) * 0.5, cos(uTime * 0.3 + s * 2.0) * 0.9);
        vA = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(uTime * (1.2 + aSeed) + s * 7.0), 3.0);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = min(14.0 * uPR, (0.03 + 0.045 * aSeed) * 900.0 * uPR / -mv.z); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uColor; uniform float uA; varying float vA;
      void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.05, d) * vA * uA; if (a < 0.01) discard;
        gl_FragColor = vec4(uColor, a); }`,
  });
  const pts = new THREE.Points(g, m); pts.frustumCulled = false;
  return pts;
}

// ── 烟花：GPU 粒子 + 闪光点光源 ───────────────────────────────
function buildFireworks(pr) {
  const B = 12, P = 170, N = B * P;
  const origin = new Float32Array(N * 3), vel = new Float32Array(N * 3), t0 = new Float32Array(N).fill(-999), col = new Float32Array(N * 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(origin, 3));
  g.setAttribute('aVel', new THREE.BufferAttribute(vel, 3));
  g.setAttribute('aT0', new THREE.BufferAttribute(t0, 1));
  g.setAttribute('aCol', new THREE.BufferAttribute(col, 3));
  const m = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: U.time, uPR: { value: pr } },
    vertexShader: `attribute vec3 aVel; attribute float aT0; attribute vec3 aCol; uniform float uTime, uPR; varying vec3 vC; varying float vA;
      void main(){ float age = uTime - aT0; float life = 2.6;
        vA = (age < 0.0 || age > life) ? 0.0 : pow(1.0 - age / life, 1.6) * (0.7 + 0.3 * sin(age * 40.0 + aVel.x * 10.0));
        float k = 1.7; vec3 p = position + aVel * (1.0 - exp(-k * age)) / k + vec3(0.0, -0.75 * age * age, 0.0);
        vC = aCol; vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = uPR * 220.0 / -mv.z * (1.0 - age / life * 0.6); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec3 vC; varying float vA;
      void main(){ float d = length(gl_PointCoord - 0.5); float a = smoothstep(0.5, 0.0, d) * vA; if (a < 0.01) discard;
        gl_FragColor = vec4(vC * 3.0, a); }`,
  });
  const points = new THREE.Points(g, m); points.frustumCulled = false;
  const light = new THREE.PointLight('#ffd9a0', 0, 60, 1.6);
  const R = rng(77);
  const palette = ['#ffd27a', '#ff7fb4', '#ffffff', '#b99cff', '#7fe8ff', '#ff9a5c'].map((c) => new THREE.Color(c));
  let slot = 0, next = 0, flash = 0;
  function spawn(t) {
    const ox = (R() - 0.5) * 24, oy = 9.5 + R() * 5.5, oz = -9 + (R() - 0.5) * 8;
    const c1 = palette[Math.floor(R() * palette.length)], c2 = palette[Math.floor(R() * palette.length)];
    const sp = 3.2 + R() * 2.2, base = slot * P;
    for (let i = 0; i < P; i++) {
      const u = R() * 2 - 1, a = R() * Math.PI * 2, s = Math.sqrt(1 - u * u), k = sp * (0.85 + R() * 0.25);
      origin.set([ox, oy, oz], (base + i) * 3);
      vel.set([Math.cos(a) * s * k, u * k, Math.sin(a) * s * k], (base + i) * 3);
      t0[base + i] = t + R() * 0.05;
      const c = i % 3 ? c1 : c2; col.set([c.r, c.g, c.b], (base + i) * 3);
    }
    g.attributes.position.needsUpdate = g.attributes.aVel.needsUpdate = g.attributes.aT0.needsUpdate = g.attributes.aCol.needsUpdate = true;
    light.position.set(ox, oy, oz); light.color.copy(c1); flash = 1;
    slot = (slot + 1) % B;
  }
  return {
    points, light,
    update(t, amount, dt) {
      points.visible = amount > 0.02 || flash > 0.02;
      if (amount > 0.5 && t > next) { spawn(t); next = t + 0.45 + R() * 0.9; }
      flash = Math.max(0, flash - dt * 2.2);
      light.intensity = flash * 260 * amount;
    },
  };
}

// ─────────────────────────────────────────────────────────────
//  合成环境音（WebAudio，无音频文件）：风声 + 八音盒 + 夜晚蟋蟀 / 白天鸟鸣
// ─────────────────────────────────────────────────────────────
class Ambience {
  constructor({ scale = [440, 523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66], tempo = 0.42, waltz = false } = {}) {
    this.scale = scale; this.tempo = tempo; this.waltz = waltz; this.on = false; this.mode = 'dark'; this.beat = 0;
  }
  init() {
    const ctx = (this.ctx = new (window.AudioContext || window.webkitAudioContext)());
    this.master = ctx.createGain(); this.master.gain.value = 0; this.master.connect(ctx.destination);
    // 混响
    const len = ctx.sampleRate * 3, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    this.verb = ctx.createConvolver(); this.verb.buffer = ir;
    const wet = ctx.createGain(); wet.gain.value = 0.45; this.verb.connect(wet); wet.connect(this.master);
    // 风
    const nb = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate), nd = nb.getChannelData(0);
    let last = 0; for (let i = 0; i < nd.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; nd[i] = last * 3.5; }
    const noise = ctx.createBufferSource(); noise.buffer = nb; noise.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
    this.wind = ctx.createGain(); this.wind.gain.value = 0.22;
    noise.connect(lp); lp.connect(this.wind); this.wind.connect(this.master); noise.start();
    const lfo = ctx.createOscillator(), lfoG = ctx.createGain(); lfo.frequency.value = 0.07; lfoG.gain.value = 180;
    lfo.connect(lfoG); lfoG.connect(lp.frequency); lfo.start();
  }
  note(f, when, vol = 0.07, dec = 2.2) {
    const c = this.ctx, o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f * 4.01;
    const g2 = c.createGain(); g2.gain.value = 0.18;
    g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(vol, when + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, when + dec);
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(this.master); g.connect(this.verb);
    o.start(when); o2.start(when); o.stop(when + dec + 0.1); o2.stop(when + dec + 0.1);
  }
  chirp(when, night) {
    const c = this.ctx;
    const pan = c.createStereoPanner ? c.createStereoPanner() : null;
    if (pan) { pan.pan.value = Math.random() * 1.6 - 0.8; pan.connect(this.master); }
    const out = pan || this.master;
    if (night) {
      for (let i = 0; i < 3; i++) {
        const o = c.createOscillator(), g = c.createGain(), t = when + i * 0.07;
        o.frequency.value = 4300 + Math.random() * 300;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.012, t + 0.008); g.gain.linearRampToValueAtTime(0, t + 0.04);
        o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.05);
      }
    } else {
      const o = c.createOscillator(), g = c.createGain(), base = 2400 + Math.random() * 1500;
      o.frequency.setValueAtTime(base, when); o.frequency.exponentialRampToValueAtTime(base * 1.5, when + 0.07);
      o.frequency.exponentialRampToValueAtTime(base * 0.9, when + 0.14);
      g.gain.setValueAtTime(0, when); g.gain.linearRampToValueAtTime(0.02, when + 0.02); g.gain.linearRampToValueAtTime(0, when + 0.15);
      o.connect(g); g.connect(out); g.connect(this.verb); o.start(when); o.stop(when + 0.2);
    }
  }
  loop() {
    if (!this.on) return;
    const c = this.ctx, now = c.currentTime;
    const night = this.mode !== 'day';
    const step = this.tempo * (night ? 1.15 : 1);
    this.beat++;
    const strong = this.waltz ? this.beat % 3 === 1 : this.beat % 4 === 1;
    if (Math.random() < (strong ? 0.95 : 0.55)) {
      const s = this.scale, i = Math.floor(Math.random() * s.length);
      this.note(s[i] * (night ? 0.5 : 1) * (this.mode === 'sunset' ? 0.75 : 1), now + 0.02, strong ? 0.08 : 0.05);
      if (strong && Math.random() < 0.6) this.note(s[(i + 2) % s.length] * 0.5 * (night ? 0.5 : 1), now + 0.02, 0.04, 2.8);
    }
    if (Math.random() < (night ? 0.5 : 0.18)) this.chirp(now + Math.random() * step, night);
    this.timer = setTimeout(() => this.loop(), step * 1000);
  }
  toggle(mode) {
    if (!this.ctx) this.init();
    this.on = !this.on; this.mode = mode;
    const t = this.ctx.currentTime;
    if (this.on) { this.ctx.resume(); this.master.gain.setTargetAtTime(0.9, t, 0.6); this.loop(); }
    else { this.master.gain.setTargetAtTime(0, t, 0.3); clearTimeout(this.timer); }
    return this.on;
  }
  setMode(m) { this.mode = m; }
}

// ─────────────────────────────────────────────────────────────
//  UI
// ─────────────────────────────────────────────────────────────
function buildUI(cfg) {
  const root = document.createElement('div');
  root.className = 'mm-root';
  root.innerHTML = `
    <div class="mm-stage"></div>
    <div class="mm-loader"><div class="mm-loader-in">
      <div class="mm-loader-icon">${cfg.brand.icon}</div>
      <div class="mm-loader-title">${cfg.hero.line1} <em>${cfg.hero.line2}</em></div>
      <div class="mm-loader-bar"><i></i></div><div class="mm-loader-txt">加载中…</div>
    </div></div>
    <header class="mm-brand">${cfg.brand.icon}<span>${cfg.brand.name}</span></header>
    <div class="mm-top">
      <div class="mm-seg">${cfg.presetOrder.map((p) => `<button data-preset="${p.id}">${ICONS[p.icon] || ''}<span>${p.label}</span></button>`).join('')}</div>
      ${cfg.tour?.length ? `<button class="mm-circ" data-act="tour" title="电影漫游（录屏用，T）">${ICONS.film}</button>` : ''}
      <button class="mm-circ" data-act="sound" title="环境音">${ICONS.mute}</button>
      <button class="mm-circ" data-act="pause" title="暂停 (空格)">${ICONS.pause}</button>
      <button class="mm-circ" data-act="full" title="全屏">${ICONS.full}</button>
    </div>
    <section class="mm-hero">
      <div class="mm-eyebrow"><i></i>${cfg.hero.eyebrow}</div>
      <h1><span>${cfg.hero.line1}</span><em>${cfg.hero.line2}</em></h1>
      ${cfg.hero.sub ? `<p class="mm-sub">${cfg.hero.sub}</p>` : ''}
    </section>
    <nav class="mm-spots">${cfg.hotspots.map((h, i) => `<button data-spot="${h.id}" title="${i + 1}">${ICONS[h.icon] || ''}<span>${h.label}</span></button>`).join('')}</nav>
    <div class="mm-fade"></div><div class="mm-tourhint">电影漫游中 · 点击画面或按 Esc 退出</div>
    <div class="mm-hint">${ICONS.orbit}<span>拖动环绕</span><b>·</b><span>轻点靠近</span><button class="mm-circ sm" data-act="help">${ICONS.help}</button></div>
    <div class="mm-help"><div class="mm-help-card">
      <button class="mm-circ sm mm-help-x" data-act="help">${ICONS.close}</button>
      <h3>操作指南</h3>
      <ul>
        <li><b>拖动</b>环绕微缩模型，<b>滚轮 / 双指</b>缩放</li>
        <li><b>轻点</b>任意位置，镜头会飞过去靠近观察</li>
        <li>底部按钮是预设<b>镜头导览</b>，也可按数字键 1–${cfg.hotspots.length}</li>
        <li>右上角切换<b>光照氛围</b>；<b>空格</b>暂停动画</li>
        <li>喇叭按钮开启实时合成的<b>环境音</b></li>
      </ul>
      ${cfg.credit ? `<p class="mm-credit">${cfg.credit}</p>` : ''}
    </div></div>`;
  document.body.appendChild(root);
  const $ = (s) => root.querySelector(s), $$ = (s) => [...root.querySelectorAll(s)];
  const ui = {
    stage: $('.mm-stage'),
    onPreset: null, onSpot: null, onPause: null, onSound: null, onTour: null,
    setProgress(p, txt) { $('.mm-loader-bar i').style.width = `${Math.round(p * 100)}%`; if (txt) $('.mm-loader-txt').textContent = txt; },
    done() { root.classList.add('ready'); setTimeout(() => $('.mm-loader').remove(), 1400); },
    markPreset(id, light) {
      $$('[data-preset]').forEach((b) => b.classList.toggle('on', b.dataset.preset === id));
      root.classList.toggle('ui-light', !!light); root.dataset.preset = id;
    },
    markSpot(id) { $$('[data-spot]').forEach((b) => b.classList.toggle('on', b.dataset.spot === id)); },
    hero(show) { root.classList.toggle('hero-off', !show); },
    touring(on) { root.classList.toggle('touring', on); },
    fade(on) { root.classList.toggle('faded', on); },
    tourHint(on) { root.classList.toggle('hint-on', on); },
    setPaused(p) { $('[data-act="pause"]').innerHTML = p ? ICONS.play : ICONS.pause; },
    setSound(on) { $('[data-act="sound"]').innerHTML = on ? ICONS.sound : ICONS.mute; $('[data-act="sound"]').classList.toggle('on', on); },
  };
  $$('[data-preset]').forEach((b) => b.addEventListener('click', () => ui.onPreset?.(b.dataset.preset)));
  $$('[data-spot]').forEach((b) => b.addEventListener('click', () => ui.onSpot?.(b.dataset.spot)));
  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const act = b.dataset.act;
    if (act === 'pause') ui.onPause?.();
    if (act === 'tour') ui.onTour?.();
    if (act === 'sound') ui.onSound?.();
    if (act === 'full') { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.(); else document.exitFullscreen?.(); }
    if (act === 'help') root.classList.toggle('help-on');
  });
  return ui;
}
