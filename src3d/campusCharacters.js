// Shared Mobile-First SkinnedMesh Character Factory for MDC Kendall 3D
// Loads student_female.glb & student_male.glb ONCE, retargets all campus animations
// ONCE per archetype, shares geometry & clips across all instances via SkeletonUtils.clone(),
// pools compact outfit-tinted textures (zero VRAM blowup), and attaches backpacks/satchels/glasses
// directly to real skeleton bones (Spine2 / Head / RightHand / LeftHand).

import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import {
  CharacterAssetPipeline,
  SkinnedCharacterController,
  normalizeCharacterModel,
} from './characterPipeline.js';

const FEMALE_NAMES = new Set([
  'sofia', 'camila', 'valeria', 'yanelis', 'gaby', 'isabella', 'lia', 'elena',
  'theresa', 'kendra', 'prof. elena morales', 'dr. theresa chormanski', 'dr. kendra t. merchant',
]);

export function inferArchetype(def = {}) {
  if (def.archetype === 'female' || def.archetype === 'male') return def.archetype;
  const first = String(def.name || '').trim().toLowerCase().split(/\s+/)[0];
  const full = String(def.name || '').trim().toLowerCase();
  if (FEMALE_NAMES.has(first) || FEMALE_NAMES.has(full)) return 'female';
  return 'male';
}

// Safely tints ONLY bright neutral-white fabric pixels (e.g. white t-shirt on student_female.glb)
// without touching skin tones, hair, eyes, or sneakers — downsampled to 512px (mobile) / 1024px (desktop).
function createTintedOutfitTexture(sourceTex, hexColor, maxSize = 512) {
  const img = sourceTex?.image;
  if (!img || !img.width || !img.height) return sourceTex;

  const w = Math.min(maxSize, img.width);
  const h = Math.min(maxSize, img.height);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, w, h);

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;
  const tr = ((hexColor >> 16) & 255) / 255;
  const tg = ((hexColor >> 8) & 255) / 255;
  const tb = (hexColor & 255) / 255;

  for (let i = 0; i < d.length; i += 4) {
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    // Target neutral light cloth (white/light-gray shirt fabric, avoiding skin which has strong R > B warmth)
    const isNeutralLight = maxC > 135 && (maxC - minC) < 22 && (r - b) < 16;
    if (isNeutralLight) {
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      // Preserve natural fabric folds/shading while shifting hue cleanly
      const shade = Math.min(1.08, lum * 1.06);
      d[i] = Math.min(255, Math.round(tr * shade * 255));
      d[i + 1] = Math.min(255, Math.round(tg * shade * 255));
      d[i + 2] = Math.min(255, Math.round(tb * shade * 255));
    }
  }
  ctx.putImageData(imgData, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = sourceTex.colorSpace || THREE.SRGBColorSpace;
  tex.flipY = sourceTex.flipY;
  tex.wrapS = sourceTex.wrapS;
  tex.wrapT = sourceTex.wrapT;
  tex.anisotropy = Math.min(4, sourceTex.anisotropy || 4);
  tex.needsUpdate = true;
  return tex;
}

// Build lightweight sculpted backpack / professor satchel / glasses attached directly to real skeleton bones!
function createBackpackMesh(colorHex = 0x1e3a5f, accentHex = 0x38bdf8) {
  const grp = new THREE.Group();
  const mainMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.78 });
  const accMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.65 });

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.115, 0.21, 5, 10), mainMat);
  body.scale.set(1.22, 1.0, 0.68);
  body.castShadow = true;
  const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.06), accMat);
  pocket.position.set(0, -0.05, -0.085);
  grp.add(body, pocket);
  return grp;
}

function createSatchelMesh() {
  const grp = new THREE.Group();
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x6b3e26, roughness: 0.75 });
  const claspMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.6, roughness: 0.3 });
  const bag = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.25, 0.3), leatherMat);
  bag.castShadow = true;
  const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.04, 0.06), claspMat);
  clasp.position.set(0, 0.04, 0);
  grp.add(bag, clasp);
  return grp;
}

function createGlassesMesh(gold = true) {
  const grp = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({
    color: gold ? 0xd4af37 : 0x0f172a,
    metalness: 0.75,
    roughness: 0.22,
  });
  const lensMat = new THREE.MeshStandardMaterial({
    color: gold ? 0xbae6fd : 0x0f172a,
    transparent: true,
    opacity: gold ? 0.28 : 0.84,
    roughness: 0.12,
    metalness: 0.5,
  });
  [-0.032, 0.032].forEach((x) => {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.0032, 6, 14), frameMat);
    rim.position.set(x, 0, 0);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.02, 12), lensMat);
    lens.position.set(x, 0, 0.001);
    grp.add(rim, lens);
  });
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.004, 0.004), frameMat);
  grp.add(bridge);
  return grp;
}

function findBone(root, candidates) {
  let found = null;
  root.traverse((obj) => {
    if (!found && obj.isBone && candidates.includes(obj.name)) found = obj;
  });
  return found;
}

const CURATED_SHIRT_POOL = [
  0xf4f4f5, // crisp white
  0x1d4ed8, // MDC royal blue
  0x0d9488, // Miami teal
  0xf43f5e, // Vice coral pink
  0xf59e0b, // sunset amber
  0x6366f1, // indigo
  0x334155, // slate charcoal
  0x16a34a, // palm green
];

class CampusCharacterFactory {
  constructor() {
    this.pipeline = null;
    this.ready = false;
    this.loadingPromise = null;
    this.isMobile = false;
    this.archetypes = {}; // 'female' | 'male' -> { baseRoot, clips, baseDiffuseMap, baseMaterial }
    this.tintedMaterialPool = new Map(); // `${archetype}_${hex}` -> MeshStandardMaterial
  }

  ensureLoaded({ isMobile = false, maxAnisotropy = 4 } = {}) {
    if (this.ready) return Promise.resolve(this);
    if (this.loadingPromise) return this.loadingPromise;

    this.isMobile = isMobile;
    this.pipeline = new CharacterAssetPipeline(maxAnisotropy);

    this.loadingPromise = Promise.all([
      this.pipeline.loadShowcaseStudent({
        studentUrl: '/assets/showcase/student_female.glb',
        targetHeight: 1.68,
      }),
      this.pipeline.loadShowcaseStudent({
        studentUrl: '/assets/showcase/student_male.glb',
        targetHeight: 1.77,
      }),
    ]).then(([fem, masc]) => {
      const extractMeta = (res) => {
        let baseMat = null;
        res.root.traverse((o) => {
          if (!baseMat && o.isSkinnedMesh && o.material) {
            baseMat = Array.isArray(o.material) ? o.material[0] : o.material;
          }
        });
        return {
          baseRoot: res.root,
          clips: res.clips,
          baseMat,
          baseDiffuseMap: baseMat?.map || null,
        };
      };

      this.archetypes.female = extractMeta(fem);
      this.archetypes.male = extractMeta(masc);
      this.ready = true;
      return this;
    }).catch((err) => {
      console.warn('[CampusCharacterFactory] Failed to load realistic GLB models, keeping fallback:', err);
      this.loadingPromise = null;
      throw err;
    });

    return this.loadingPromise;
  }

  _getPooledMaterial(archetypeKey, shirtColorHex) {
    const arch = this.archetypes[archetypeKey];
    if (!arch || !arch.baseMat) return null;

    // On male archetype, the default black shirt looks sharp — keep base material for crispness
    // and differentiate via stature, animations, backpacks, satchels, and glasses!
    if (archetypeKey === 'male' || shirtColorHex === undefined || shirtColorHex === null) {
      return arch.baseMat;
    }

    // Snap requested color to our 8-entry curated pool so we NEVER allocate 24 separate canvas textures!
    const poolIdx = Math.abs(Number(shirtColorHex) || 0) % CURATED_SHIRT_POOL.length;
    const poolHex = CURATED_SHIRT_POOL[poolIdx];
    if (poolHex === 0xf4f4f5) return arch.baseMat;

    const key = `${archetypeKey}_${poolHex}`;
    if (this.tintedMaterialPool.has(key)) return this.tintedMaterialPool.get(key);

    const mat = arch.baseMat.clone();
    if (arch.baseDiffuseMap) {
      mat.map = createTintedOutfitTexture(arch.baseDiffuseMap, poolHex, this.isMobile ? 512 : 1024);
    }
    mat.needsUpdate = true;
    this.tintedMaterialPool.set(key, mat);
    return mat;
  }

  /**
   * Instantiates a realistic SkinnedMesh character sharing geometry, clips & pooled textures.
   * Returns { group, controller, bones: { head, spine2, leftHand, rightHand } }
   */
  createCharacter({
    name = '',
    archetype = null,
    shirtColor = null,
    accentColor = 0x38bdf8,
    backpackColor = 0x1e293b,
    isProfessor = false,
    isHero = false,
    withBackpack = true,
    heightScale = 1.0,
    phaseOffset = 0,
    speedVariance = 1.0,
    defaultAnim = 'idle',
  } = {}) {
    if (!this.ready) return null;

    const kind = archetype || inferArchetype({ name });
    const arch = this.archetypes[kind];
    if (!arch) return null;

    const outer = new THREE.Group();
    const cloned = SkeletonUtils.clone(arch.baseRoot);

    // Apply subtle natural stature & build variation (re-grounding y so soles stay strictly at local y = 0!)
    const clampedScale = Math.max(0.90, Math.min(1.10, heightScale));
    cloned.scale.multiplyScalar(clampedScale);
    cloned.position.y *= clampedScale;

    // Apply pooled outfit material (only 1 draw call per character!)
    const pooledMat = this._getPooledMaterial(kind, shirtColor);
    cloned.traverse((obj) => {
      if (obj.isSkinnedMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        obj.frustumCulled = false;
        if (pooledMat) obj.material = pooledMat;
      }
    });

    outer.add(cloned);

    // Soft ground contact shadow disc right at sole height (never buried under pavers!)
    const aoShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.42, 14),
      new THREE.MeshBasicMaterial({ color: 0x050814, transparent: true, opacity: 0.3, depthWrite: false })
    );
    aoShadow.rotation.x = -Math.PI / 2;
    aoShadow.position.y = 0.015;
    outer.add(aoShadow);

    // Attach bone-parented campus props (backpack, professor satchel, academic glasses/shades)
    const spine2 = findBone(cloned, ['Spine2', 'mixamorigSpine2']);
    const head = findBone(cloned, ['Head', 'mixamorigHead']);
    const leftHand = findBone(cloned, ['LeftHand', 'mixamorigLeftHand']);
    const rightHand = findBone(cloned, ['RightHand', 'mixamorigRightHand']);

    if (spine2) {
      if (isProfessor) {
        const satchel = createSatchelMesh();
        satchel.position.set(-0.22, -0.18, -0.02);
        spine2.add(satchel);
      } else if (withBackpack) {
        const pack = createBackpackMesh(backpackColor || 0x1e293b, accentColor || 0x38bdf8);
        pack.position.set(0, 0.04, -0.16);
        spine2.add(pack);
      }
    }
    if (head && (isProfessor || isHero)) {
      const glasses = createGlassesMesh(isProfessor);
      glasses.position.set(0, 0.095, 0.115);
      head.add(glasses);
    }

    const controller = new SkinnedCharacterController(cloned, arch.clips, {
      phaseOffset,
      speedVariance,
    });
    controller.play(defaultAnim, { fadeDuration: 0.05, resetTime: true });

    return {
      group: outer,
      modelRoot: cloned,
      controller,
      archetype: kind,
      bones: { head, spine2, leftHand, rightHand },
    };
  }
}

export const campusCharacters = new CampusCharacterFactory();
