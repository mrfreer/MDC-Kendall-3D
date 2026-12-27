// Vice Kendall — Standalone SkinnedMesh Character Showcase
// Allows orbiting, zooming, lighting preview, skeletal animation cross-fading,
// bone inspection, and direct side-by-side comparison with the existing procedural generator.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CHARACTERS } from './campusData.js';
import { buildCharacterMesh } from './playerAndVehicles.js';
import { getPlazaPaverTexture } from './textures.js';
import {
  CharacterAssetPipeline,
  SkinnedCharacterController,
} from './characterPipeline.js';

const stageEl = document.getElementById('stage');
const loadingEl = document.getElementById('loading');
const loadingSubEl = document.getElementById('loading-sub');
const animListEl = document.getElementById('anim-list');
const telemetryEl = document.getElementById('telemetry');
const compareTagsEl = document.getElementById('compare-tags');

// Renderer (physically calibrated lighting, ACES Filmic, soft PCF shadows)
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
stageEl.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1e2542);
scene.fog = new THREE.FogExp2(0x1e2542, 0.032);

const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.08, 120);
camera.position.set(0.15, 1.48, 3.65);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.07;
controls.minDistance = 0.65;
controls.maxDistance = 8.5;
controls.maxPolarAngle = Math.PI * 0.495;
controls.target.set(0.0, 0.96, 0.0);

// Lights (switchable across actual Vice Kendall lighting presets + neutral studio)
const hemiLight = new THREE.HemisphereLight(0xffb4c8, 0x3b2c45, 0.95);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xffbe86, 2.4);
sunLight.position.set(4.2, 6.4, 4.5);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.camera.near = 0.5;
sunLight.shadow.camera.far = 22;
sunLight.shadow.camera.left = -4;
sunLight.shadow.camera.right = 4;
sunLight.shadow.camera.top = 4;
sunLight.shadow.camera.bottom = -4;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

const rimLight = new THREE.DirectionalLight(0x5eead4, 0.95);
rimLight.position.set(-4.0, 3.6, -4.2);
scene.add(rimLight);

const fillLight = new THREE.DirectionalLight(0xfff1e0, 0.85);
fillLight.position.set(-2.2, 2.3, 4.0);
scene.add(fillLight);

// Ground: Fred Shaw Plaza pavers disc so the character is judged in real campus context
const paverTex = getPlazaPaverTexture();
paverTex.repeat.set(8, 8);
const floor = new THREE.Mesh(
  new THREE.CircleGeometry(14, 48),
  new THREE.MeshStandardMaterial({ map: paverTex, roughness: 0.82 })
);
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);

// Subtle pedestal reference rings under each character
const makeGroundRing = (colorHex) => {
  const r = new THREE.Mesh(
    new THREE.RingGeometry(0.46, 0.52, 32),
    new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.65, side: THREE.DoubleSide })
  );
  r.rotation.x = -Math.PI / 2;
  r.position.y = 0.006;
  return r;
};
const skinnedRing = makeGroundRing(0x5eead4);
const legacyRing = makeGroundRing(0xfacc15);
scene.add(skinnedRing, legacyRing);

// Campus Bench prop (shown cleanly beneath the student during seated animations!)
function buildShowcaseBench() {
  const grp = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x8f5b34, roughness: 0.78 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x222c3a, roughness: 0.45, metalness: 0.65 });
  for (let i = 0; i < 3; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.06, 0.16), woodMat);
    slat.position.set(0, 0.44, -0.16 + i * 0.18);
    slat.castShadow = true;
    slat.receiveShadow = true;
    grp.add(slat);
  }
  for (let i = 0; i < 2; i++) {
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.13, 0.05), woodMat);
    back.position.set(0, 0.72 + i * 0.18, -0.3 - i * 0.02);
    back.rotation.x = -0.15;
    back.castShadow = true;
    grp.add(back);
  }
  [-0.72, 0.72].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.45, 0.56), metalMat);
    leg.position.set(lx, 0.225, 0);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.56, 0.07), metalMat);
    post.position.set(lx, 0.7, -0.3);
    post.rotation.x = -0.15;
    grp.add(leg, post);
  });
  grp.visible = false;
  return grp;
}
const benchProp = buildShowcaseBench();
scene.add(benchProp);

// Existing procedural character for direct side-by-side comparison (scaled to matching ~1.72m student height!)
const legacyChar = buildCharacterMesh(CHARACTERS[0]);
legacyChar.scale.setScalar(0.89);
legacyChar.position.set(-0.88, 0, 0);
legacyRing.position.set(-0.88, 0.006, 0);
scene.add(legacyChar);

// State
let showComparison = true;
let showSkeleton = false;
let autoBlendDemo = false;
let fadeDuration = 0.35;
let speedScale = 1.0;
let autoDemoTimer = 0;
let autoDemoIdx = 0;
const AUTO_DEMO_SEQUENCE = ['idle', 'walk', 'run', 'walk_formal', 'talk', 'sit_idle', 'sit_talk'];

const SHOWCASE_MODELS = {
  female: {
    id: 'female',
    label: 'Realistic Student F (RPM · 11k tris · 1 Draw Call)',
    url: '/assets/showcase/student_female.glb',
    height: 1.69,
  },
  male: {
    id: 'male',
    label: 'Realistic Student M (RPM · 11k tris · 1 Draw Call)',
    url: '/assets/showcase/student_male.glb',
    height: 1.78,
  },
  michelle: {
    id: 'michelle',
    label: 'Michelle.glb (Mixamo Stylized · 28k tris)',
    url: '/assets/showcase/Michelle.glb',
    height: 1.68,
  },
};

let currentModelId = 'female';
let pipeline = null;
let skinnedRoot = null;
let skeletonHelper = null;
let controller = null;
let modelStats = null;
let clipMeta = {};
let isLoadingModel = false;

// Smooth camera preset lerping
let camGoalPos = null;
let camGoalTarget = null;

function setCameraPreset(preset) {
  const sx = showComparison ? 0.62 : 0.0;
  if (preset === 'compare') {
    // Framed cleanly below top-left title card so both heads & full silhouettes are unobstructed
    camGoalPos = new THREE.Vector3(-0.08, 1.34, 4.15);
    camGoalTarget = new THREE.Vector3(-0.08, 1.02, 0);
  } else if (preset === 'full') {
    camGoalPos = new THREE.Vector3(sx + 0.35, 1.32, 2.75);
    camGoalTarget = new THREE.Vector3(sx, 0.9, 0);
  } else if (preset === 'face') {
    camGoalPos = new THREE.Vector3(sx + 0.14, 1.54, 0.92);
    camGoalTarget = new THREE.Vector3(sx, 1.49, 0.02);
  } else if (preset === 'hands') {
    camGoalPos = new THREE.Vector3(sx + 0.55, 1.12, 1.45);
    camGoalTarget = new THREE.Vector3(sx, 0.98, 0.04);
  } else if (preset === 'side') {
    camGoalPos = new THREE.Vector3(sx + 2.55, 1.25, 0.35);
    camGoalTarget = new THREE.Vector3(sx, 0.92, 0);
  }
  document.querySelectorAll('[data-cam]').forEach((b) => b.classList.toggle('active', b.dataset.cam === preset));
}

function applyLightingPreset(id) {
  if (id === 'golden') {
    scene.background.setHex(0x281c3f);
    scene.fog.color.setHex(0x281c3f);
    hemiLight.color.setHex(0xffb4c8);
    hemiLight.groundColor.setHex(0x3b2c45);
    hemiLight.intensity = 1.0;
    sunLight.color.setHex(0xffb37c);
    sunLight.intensity = 2.4;
    sunLight.position.set(4.5, 5.2, 4.2);
    rimLight.color.setHex(0x5eead4);
    rimLight.intensity = 1.0;
  } else if (id === 'noon') {
    scene.background.setHex(0x63a4d8);
    scene.fog.color.setHex(0x8bc2e8);
    hemiLight.color.setHex(0xdbeafe);
    hemiLight.groundColor.setHex(0x64748b);
    hemiLight.intensity = 1.25;
    sunLight.color.setHex(0xfff8e6);
    sunLight.intensity = 2.7;
    sunLight.position.set(2.8, 9.5, 3.2);
    rimLight.color.setHex(0xbae6fd);
    rimLight.intensity = 0.5;
  } else if (id === 'night') {
    scene.background.setHex(0x0b0d24);
    scene.fog.color.setHex(0x0b0d24);
    hemiLight.color.setHex(0x3b2c78);
    hemiLight.groundColor.setHex(0x111827);
    hemiLight.intensity = 0.85;
    sunLight.color.setHex(0x93c5fd);
    sunLight.intensity = 1.15;
    sunLight.position.set(3.5, 6.5, 3.0);
    rimLight.color.setHex(0xf472b6);
    rimLight.intensity = 1.8;
  } else {
    scene.background.setHex(0x1e293b);
    scene.fog.color.setHex(0x1e293b);
    hemiLight.color.setHex(0xffffff);
    hemiLight.groundColor.setHex(0x475569);
    hemiLight.intensity = 1.1;
    sunLight.color.setHex(0xffffff);
    sunLight.intensity = 2.1;
    sunLight.position.set(3.8, 6.2, 5.0);
    rimLight.color.setHex(0x94a3b8);
    rimLight.intensity = 0.9;
  }
  document.querySelectorAll('[data-light]').forEach((b) => b.classList.toggle('active', b.dataset.light === id));
}

function syncComparisonLayout() {
  const sx = showComparison ? 0.62 : 0.0;
  legacyChar.visible = showComparison;
  legacyRing.visible = showComparison;
  compareTagsEl.style.display = showComparison ? 'flex' : 'none';
  if (skinnedRoot) skinnedRoot.position.x = sx;
  skinnedRing.position.x = sx;
  benchProp.position.set(sx, 0, -0.04);
}

function selectAnimation(key) {
  if (!controller) return;
  controller.play(key, { fadeDuration });
  const isSeated = key === 'sit_idle' || key === 'sit_talk';
  benchProp.visible = isSeated;
  document.querySelectorAll('.anim-btn').forEach((b) => b.classList.toggle('active', b.dataset.anim === key));
}

function animateLegacyProcedural(dt, elapsed) {
  if (!legacyChar.visible) return;
  const ud = legacyChar.userData;
  const active = controller?.activeKey || 'idle';
  if (active === 'walk' || active === 'walk_formal' || active === 'jog' || active === 'run') {
    const rate = active === 'run' ? 12.5 : active === 'jog' ? 10.0 : 7.8;
    const amp = active === 'run' ? 0.85 : 0.6;
    const s = Math.sin(elapsed * rate);
    const c = Math.cos(elapsed * rate);
    ud.leftLeg.rotation.x = s * amp;
    ud.rightLeg.rotation.x = -s * amp;
    ud.leftKnee.rotation.x = Math.max(0.05, -c * 0.65 + 0.25);
    ud.rightKnee.rotation.x = Math.max(0.05, c * 0.65 + 0.25);
    ud.leftArm.rotation.x = -s * amp;
    ud.rightArm.rotation.x = s * amp;
    ud.leftElbow.rotation.x = -0.55;
    ud.rightElbow.rotation.x = -0.55;
    ud.torsoGrp.rotation.x = active === 'run' ? 0.2 : 0.08;
    ud.bodyRoot.position.y = 0.92 + Math.abs(s) * 0.06;
  } else if (active === 'sit_idle' || active === 'sit_talk' || active === 'drive') {
    ud.leftLeg.rotation.x = -1.35;
    ud.rightLeg.rotation.x = -1.35;
    ud.leftKnee.rotation.x = 1.35;
    ud.rightKnee.rotation.x = 1.35;
    ud.leftArm.rotation.x = -0.45;
    ud.rightArm.rotation.x = -0.45;
    ud.torsoGrp.rotation.x = 0.04;
    ud.bodyRoot.position.y = 0.62;
  } else {
    const breathe = Math.sin(elapsed * 2.4);
    ud.leftLeg.rotation.x *= 0.85;
    ud.rightLeg.rotation.x *= 0.85;
    ud.leftKnee.rotation.x *= 0.85;
    ud.rightKnee.rotation.x *= 0.85;
    ud.leftArm.rotation.x *= 0.85;
    ud.rightArm.rotation.x *= 0.85;
    ud.torsoGrp.rotation.x *= 0.85;
    ud.bodyRoot.position.y = 0.92 + breathe * 0.015;
    ud.headGrp.rotation.y = Math.sin(elapsed * 0.9) * 0.08;
  }
}

// Bind UI Controls
document.querySelectorAll('[data-cam]').forEach((btn) => {
  btn.addEventListener('click', () => setCameraPreset(btn.dataset.cam));
});
document.querySelectorAll('[data-light]').forEach((btn) => {
  btn.addEventListener('click', () => applyLightingPreset(btn.dataset.light));
});

const btnCompare = document.getElementById('btn-compare');
btnCompare.addEventListener('click', () => {
  showComparison = !showComparison;
  btnCompare.classList.toggle('active', showComparison);
  btnCompare.textContent = showComparison ? '✓ Side-by-Side On' : 'Side-by-Side Off';
  syncComparisonLayout();
  setCameraPreset(showComparison ? 'compare' : 'full');
});

const btnSkeleton = document.getElementById('btn-skeleton');
btnSkeleton.addEventListener('click', () => {
  showSkeleton = !showSkeleton;
  btnSkeleton.classList.toggle('active', showSkeleton);
  if (skeletonHelper) skeletonHelper.visible = showSkeleton;
});

const btnAutoBlend = document.getElementById('btn-auto-blend');
btnAutoBlend.addEventListener('click', () => {
  autoBlendDemo = !autoBlendDemo;
  btnAutoBlend.classList.toggle('active', autoBlendDemo);
  btnAutoBlend.textContent = autoBlendDemo ? '⏸ Stop Blend Demo' : '▶ Auto Blend Demo';
  autoDemoTimer = 0;
});

const btnMicro = document.getElementById('btn-micro');
btnMicro.addEventListener('click', () => {
  if (!controller) return;
  controller.microMotionEnabled = !controller.microMotionEnabled;
  btnMicro.classList.toggle('active', controller.microMotionEnabled);
  btnMicro.textContent = controller.microMotionEnabled ? '✓ Micro-Motion' : 'Micro-Motion Off';
});

const slFade = document.getElementById('sl-fade');
const lblFade = document.getElementById('lbl-fade');
slFade.addEventListener('input', () => {
  fadeDuration = Number(slFade.value);
  lblFade.textContent = `${fadeDuration.toFixed(2)}s`;
});

const slSpeed = document.getElementById('sl-speed');
const lblSpeed = document.getElementById('lbl-speed');
slSpeed.addEventListener('input', () => {
  speedScale = Number(slSpeed.value);
  lblSpeed.textContent = `${speedScale.toFixed(2)}×`;
  if (controller) controller.setTimeScale(speedScale);
});

controls.addEventListener('start', () => {
  // User manually grabbed camera -> cancel preset glide immediately
  camGoalPos = null;
  camGoalTarget = null;
});

document.querySelectorAll('[data-model]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const id = btn.dataset.model;
    if (id && id !== currentModelId && !isLoadingModel) {
      loadModel(id);
    }
  });
});

// Boot Pipeline & Model Switcher
async function loadModel(modelId) {
  const def = SHOWCASE_MODELS[modelId] || SHOWCASE_MODELS.female;
  isLoadingModel = true;
  currentModelId = def.id;
  document.querySelectorAll('[data-model]').forEach((b) => b.classList.toggle('active', b.dataset.model === def.id));
  loadingSubEl.textContent = `Loading ${def.label} + retargeting 11 skeletal clips…`;
  loadingEl.classList.remove('hidden');

  try {
    if (!pipeline) {
      pipeline = new CharacterAssetPipeline(renderer.capabilities.getMaxAnisotropy());
    }
    const prevAnim = controller?.activeKey || 'idle';
    const result = await pipeline.loadShowcaseStudent({
      studentUrl: def.url,
      targetHeight: def.height,
    });

    if (skinnedRoot) scene.remove(skinnedRoot);
    if (skeletonHelper) scene.remove(skeletonHelper);

    skinnedRoot = result.root;
    modelStats = result.stats;
    clipMeta = result.clipMeta;
    scene.add(skinnedRoot);

    skeletonHelper = new THREE.SkeletonHelper(skinnedRoot);
    skeletonHelper.visible = showSkeleton;
    scene.add(skeletonHelper);

    controller = new SkinnedCharacterController(skinnedRoot, result.clips, {
      phaseOffset: 0,
      speedVariance: speedScale,
    });
    controller.microMotionEnabled = btnMicro.classList.contains('active');

    // Populate Animation Preview Buttons
    animListEl.innerHTML = Object.values(clipMeta).map((m) => `
      <button class="anim-btn" data-anim="${m.key}" type="button" title="${m.note}">
        <span>${m.label}</span>
        <span class="anim-cat">${m.category}</span>
      </button>
    `).join('');
    animListEl.querySelectorAll('.anim-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        autoBlendDemo = false;
        btnAutoBlend.classList.remove('active');
        btnAutoBlend.textContent = '▶ Auto Blend Demo';
        selectAnimation(btn.dataset.anim);
      });
    });

    syncComparisonLayout();
    selectAnimation(clipMeta[prevAnim] ? prevAnim : 'idle');
    loadingEl.classList.add('hidden');
  } catch (err) {
    console.error('Character Showcase failed to load:', err);
    loadingSubEl.textContent = `Load error: ${err.message}`;
  } finally {
    isLoadingModel = false;
  }
}

applyLightingPreset('golden');
setCameraPreset('compare');
loadModel('female');

// Main render loop
let lastTs = performance.now();
let elapsed = 0;
let telemetryTimer = 0;

function tick(now) {
  requestAnimationFrame(tick);
  const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
  lastTs = now;
  elapsed += dt;

  if (camGoalPos && camGoalTarget) {
    camera.position.lerp(camGoalPos, Math.min(1, dt * 6));
    controls.target.lerp(camGoalTarget, Math.min(1, dt * 6));
    if (camera.position.distanceTo(camGoalPos) < 0.02) {
      camGoalPos = null;
      camGoalTarget = null;
    }
  }
  controls.update();

  if (autoBlendDemo && controller) {
    autoDemoTimer += dt;
    if (autoDemoTimer >= 3.2) {
      autoDemoTimer = 0;
      autoDemoIdx = (autoDemoIdx + 1) % AUTO_DEMO_SEQUENCE.length;
      selectAnimation(AUTO_DEMO_SEQUENCE[autoDemoIdx]);
    }
  }

  if (controller) {
    const camDist = skinnedRoot ? camera.position.distanceTo(skinnedRoot.position) : 3.0;
    controller.update(dt, camDist);
  }
  animateLegacyProcedural(dt, elapsed);

  renderer.render(scene, camera);

  telemetryTimer -= dt;
  if (telemetryTimer <= 0 && controller && modelStats) {
    telemetryTimer = 0.2;
    const meta = clipMeta[controller.activeKey];
    const weights = controller.getBlendWeights()
      .map((w) => `${w.key}: ${(w.weight * 100).toFixed(0)}%`)
      .join(' · ');
    telemetryEl.innerHTML = `
      <div><strong>Model:</strong> ${SHOWCASE_MODELS[currentModelId].label}</div>
      <div><strong>Geometry:</strong> ${modelStats.triangleCount.toLocaleString()} tris · ${modelStats.meshCount} SkinnedMesh · ${modelStats.boneCount} bones</div>
      <div><strong>Textures:</strong> ${modelStats.textureCount} PBR maps (Atlased Diffuse + Normal)</div>
      <div><strong>Active Clip:</strong> ${meta ? meta.label : '--'}</div>
      <div><strong>Clip Source:</strong> ${meta ? meta.source : '--'}</div>
      <div><strong>Blend Weights:</strong> ${weights || '--'}</div>
      <div><strong>Scene Calls:</strong> ${renderer.info.render.calls} draw calls</div>
    `;
  }
}

requestAnimationFrame(tick);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
