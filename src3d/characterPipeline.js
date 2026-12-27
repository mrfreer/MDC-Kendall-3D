// Reusable SkinnedMesh GLB + Skeletal Animation + World-Space Delta Retargeting Pipeline
// Built for Vice Kendall's next-generation character system:
// - Loads externally authored PBR rigged GLB human models (GLTFLoader)
// - Retargets external CC0 / Mixamo skeletal animations cleanly across differing rest poses
//   and coordinate conventions (Rigify Z-up DEF-* <-> Mixamo mixamorig:*) via world-space deltas
// - Smooth AnimationMixer cross-fading, subtle micro-motion, anti-sync variance & distance LOD
// - Supports SkeletonUtils.clone() for sharing geometry, textures & clips across campus NPCs

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

// Clean 1:1 anatomical bone mapping: Quaternius CC0 Universal Animation Library (Rigify DEF-*) -> Mixamo (mixamorig:*)
// Note: Three.js GLTFLoader sanitizes node names via THREE.PropertyBinding.sanitizeNodeName()
// (stripping ":" and "."), so we normalize all map keys & values with sanitizeNodeName().
const RAW_UAL1_TO_MIXAMO_MAP = {
  'mixamorig:Hips': 'DEF-hips',
  'mixamorig:Spine': 'DEF-spine.001',
  'mixamorig:Spine1': 'DEF-spine.002',
  'mixamorig:Spine2': 'DEF-spine.003',
  'mixamorig:Neck': 'DEF-neck',
  'mixamorig:Head': 'DEF-head',

  'mixamorig:LeftShoulder': 'DEF-shoulder.L',
  'mixamorig:LeftArm': 'DEF-upper_arm.L',
  'mixamorig:LeftForeArm': 'DEF-forearm.L',
  'mixamorig:LeftHand': 'DEF-hand.L',
  'mixamorig:LeftHandThumb1': 'DEF-thumb.01.L',
  'mixamorig:LeftHandThumb2': 'DEF-thumb.02.L',
  'mixamorig:LeftHandThumb3': 'DEF-thumb.03.L',
  'mixamorig:LeftHandIndex1': 'DEF-f_index.01.L',
  'mixamorig:LeftHandIndex2': 'DEF-f_index.02.L',
  'mixamorig:LeftHandIndex3': 'DEF-f_index.03.L',
  'mixamorig:LeftHandMiddle1': 'DEF-f_middle.01.L',
  'mixamorig:LeftHandMiddle2': 'DEF-f_middle.02.L',
  'mixamorig:LeftHandMiddle3': 'DEF-f_middle.03.L',
  'mixamorig:LeftHandRing1': 'DEF-f_ring.01.L',
  'mixamorig:LeftHandRing2': 'DEF-f_ring.02.L',
  'mixamorig:LeftHandRing3': 'DEF-f_ring.03.L',
  'mixamorig:LeftHandPinky1': 'DEF-f_pinky.01.L',
  'mixamorig:LeftHandPinky2': 'DEF-f_pinky.02.L',
  'mixamorig:LeftHandPinky3': 'DEF-f_pinky.03.L',

  'mixamorig:RightShoulder': 'DEF-shoulder.R',
  'mixamorig:RightArm': 'DEF-upper_arm.R',
  'mixamorig:RightForeArm': 'DEF-forearm.R',
  'mixamorig:RightHand': 'DEF-hand.R',
  'mixamorig:RightHandThumb1': 'DEF-thumb.01.R',
  'mixamorig:RightHandThumb2': 'DEF-thumb.02.R',
  'mixamorig:RightHandThumb3': 'DEF-thumb.03.R',
  'mixamorig:RightHandIndex1': 'DEF-f_index.01.R',
  'mixamorig:RightHandIndex2': 'DEF-f_index.02.R',
  'mixamorig:RightHandIndex3': 'DEF-f_index.03.R',
  'mixamorig:RightHandMiddle1': 'DEF-f_middle.01.R',
  'mixamorig:RightHandMiddle2': 'DEF-f_middle.02.R',
  'mixamorig:RightHandMiddle3': 'DEF-f_middle.03.R',
  'mixamorig:RightHandRing1': 'DEF-f_ring.01.R',
  'mixamorig:RightHandRing2': 'DEF-f_ring.02.R',
  'mixamorig:RightHandRing3': 'DEF-f_ring.03.R',
  'mixamorig:RightHandPinky1': 'DEF-f_pinky.01.R',
  'mixamorig:RightHandPinky2': 'DEF-f_pinky.02.R',
  'mixamorig:RightHandPinky3': 'DEF-f_pinky.03.R',

  'mixamorig:LeftUpLeg': 'DEF-thigh.L',
  'mixamorig:LeftLeg': 'DEF-shin.L',
  'mixamorig:LeftFoot': 'DEF-foot.L',
  'mixamorig:LeftToeBase': 'DEF-toe.L',

  'mixamorig:RightUpLeg': 'DEF-thigh.R',
  'mixamorig:RightLeg': 'DEF-shin.R',
  'mixamorig:RightFoot': 'DEF-foot.R',
  'mixamorig:RightToeBase': 'DEF-toe.R',
};

export const UAL1_TO_MIXAMO_MAP = Object.fromEntries(
  Object.entries(RAW_UAL1_TO_MIXAMO_MAP).map(([k, v]) => [
    THREE.PropertyBinding.sanitizeNodeName(k),
    THREE.PropertyBinding.sanitizeNodeName(v),
  ])
);

// Build bone map dynamically for any target skeleton using either `mixamorigHips` OR standard RPM/Mixamo `Hips` naming!
function buildBoneMapForTarget(targetRest, sourceKind) {
  const hasMixamoPrefix = targetRest.byName.has('mixamorigHips');
  const toTargetName = (mixamoCleanName) => (
    hasMixamoPrefix ? mixamoCleanName : mixamoCleanName.replace(/^mixamorig/, '')
  );

  const map = {};
  if (sourceKind === 'xbot') {
    for (const mixamoCleanName of Object.keys(UAL1_TO_MIXAMO_MAP)) {
      const tName = toTargetName(mixamoCleanName);
      if (targetRest.byName.has(tName)) {
        map[tName] = mixamoCleanName;
      }
    }
    return {
      map,
      targetHipName: hasMixamoPrefix ? 'mixamorigHips' : 'Hips',
    };
  }

  // sourceKind === 'ual1' (Quaternius CC0 Rigify DEF-*)
  for (const [mixamoCleanName, ualCleanName] of Object.entries(UAL1_TO_MIXAMO_MAP)) {
    const tName = toTargetName(mixamoCleanName);
    if (targetRest.byName.has(tName)) {
      map[tName] = ualCleanName;
    }
  }
  return {
    map,
    targetHipName: hasMixamoPrefix ? 'mixamorigHips' : 'Hips',
  };
}

function collectBonesInHierarchyOrder(root) {
  const bones = [];
  const byName = new Map();
  root.traverse((obj) => {
    if (obj.isBone) {
      bones.push(obj);
      if (!byName.has(obj.name)) byName.set(obj.name, obj);
    }
  });
  return { bones, byName };
}

function captureRestPose(root, restClip = null) {
  root.updateMatrixWorld(true);
  if (restClip) {
    const mixer = new THREE.AnimationMixer(root);
    const act = mixer.clipAction(restClip);
    act.play();
    mixer.update(0.01);
    root.updateMatrixWorld(true);
    mixer.stopAllAction();
  }
  const { bones, byName } = collectBonesInHierarchyOrder(root);
  const worldQuats = new Map();
  const worldPositions = new Map();
  const localPositions = new Map();
  const q = new THREE.Quaternion();
  const v = new THREE.Vector3();

  for (const b of bones) {
    b.getWorldQuaternion(q);
    b.getWorldPosition(v);
    worldQuats.set(b.name, q.clone());
    worldPositions.set(b.name, v.clone());
    localPositions.set(b.name, b.position.clone());
  }
  return { bones, byName, worldQuats, worldPositions, localPositions };
}

/**
 * World-space delta skeletal retargeter.
 * Invariant to Z-up vs Y-up armatures, bone roll conventions, and 0.01 vs 1.0 rig scales:
 * computes ΔR_world = R_src(t) * inv(R_src_rest) and applies it onto R_tgt_rest,
 * then converts top-down into each target bone's local quaternion space.
 */
export function retargetClipWorldDelta({
  clipName,
  targetRoot,
  targetRest,
  sourceRoot,
  sourceRest,
  sourceClip,
  boneMap, // { targetBoneName: sourceBoneName } (or identity if null)
  targetHipName = 'mixamorigHips',
  fps = 30,
  hipHeightScale = null,
  stripHorizontalRootMotion = true,
  hipYOffset = 0,
}) {
  const cleanHipName = THREE.PropertyBinding.sanitizeNodeName(targetHipName);
  const duration = Math.max(0.05, sourceClip.duration);
  const numFrames = Math.max(2, Math.round(duration * fps) + 1);
  const dt = duration / (numFrames - 1);

  const srcHipName = boneMap ? boneMap[cleanHipName] : cleanHipName;
  const tgtHipRestWorld = targetRest.worldPositions.get(cleanHipName) || new THREE.Vector3(0, 0.95, 0);
  const srcHipRestWorld = sourceRest.worldPositions.get(srcHipName) || new THREE.Vector3(0, 0.95, 0);
  const scaleRatio = hipHeightScale ?? (
    srcHipRestWorld.y > 0.05 ? tgtHipRestWorld.y / srcHipRestWorld.y : 1.0
  );

  // Build ordered list of target bones that exist in source
  const mappedPairs = [];
  for (const tBone of targetRest.bones) {
    const sName = boneMap ? boneMap[tBone.name] : tBone.name;
    if (!sName) continue;
    const sBone = sourceRest.byName.get(sName);
    if (!sBone) continue;
    mappedPairs.push({
      tBone,
      tName: tBone.name,
      sBone,
      sName,
      tRestWorldQ: targetRest.worldQuats.get(tBone.name),
      sRestWorldQInv: sourceRest.worldQuats.get(sName).clone().invert(),
      isHip: tBone.name === cleanHipName,
    });
  }

  // Allocate track buffers
  const times = new Float32Array(numFrames);
  const quatBuffers = new Map();
  for (const p of mappedPairs) {
    quatBuffers.set(p.tName, new Float32Array(numFrames * 4));
  }
  const hipPosBuffer = new Float32Array(numFrames * 3);

  // Sample source clip on an isolated clone so we never mutate cached source pose
  const srcClone = SkeletonUtils.clone(sourceRoot);
  srcClone.updateMatrixWorld(true);
  const srcCloneBones = collectBonesInHierarchyOrder(srcClone).byName;
  const mixer = new THREE.AnimationMixer(srcClone);
  const action = mixer.clipAction(sourceClip);
  action.play();

  // Compute animated world orientations on a scratch target clone
  const tgtClone = SkeletonUtils.clone(targetRoot);
  tgtClone.updateMatrixWorld(true);
  const tgtCloneBones = collectBonesInHierarchyOrder(tgtClone).byName;

  const qSrcWorld = new THREE.Quaternion();
  const qDeltaWorld = new THREE.Quaternion();
  const qTgtWorld = new THREE.Quaternion();
  const qParentWorld = new THREE.Quaternion();
  const qLocal = new THREE.Quaternion();
  const vSrcHip = new THREE.Vector3();
  const vDeltaWorld = new THREE.Vector3();
  const vDesiredWorld = new THREE.Vector3();
  const vLocalHip = new THREE.Vector3();
  const mParentInv = new THREE.Matrix4();

  for (let f = 0; f < numFrames; f++) {
    const t = f * dt;
    times[f] = t;
    mixer.setTime(Math.min(t, duration - 1e-5));
    srcClone.updateMatrixWorld(true);

    // Apply rotations top-down (parent before child) so parent world matrices stay exact
    for (const p of mappedPairs) {
      const sB = srcCloneBones.get(p.sName);
      const tB = tgtCloneBones.get(p.tName);
      if (!sB || !tB) continue;

      sB.getWorldQuaternion(qSrcWorld);
      qDeltaWorld.copy(qSrcWorld).multiply(p.sRestWorldQInv);
      qTgtWorld.copy(qDeltaWorld).multiply(p.tRestWorldQ);

      if (tB.parent) {
        tB.parent.getWorldQuaternion(qParentWorld);
        qLocal.copy(qParentWorld).invert().multiply(qTgtWorld).normalize();
      } else {
        qLocal.copy(qTgtWorld).normalize();
      }

      tB.quaternion.copy(qLocal);

      if (p.isHip) {
        sB.getWorldPosition(vSrcHip);
        vDeltaWorld.subVectors(vSrcHip, srcHipRestWorld).multiplyScalar(scaleRatio);
        if (stripHorizontalRootMotion) {
          // Keep subtle natural lateral weight shift (45%) while stripping forward travel drift
          vDeltaWorld.x *= 0.45;
          vDeltaWorld.z = 0;
        }
        vDesiredWorld.copy(tgtHipRestWorld).add(vDeltaWorld);
        vDesiredWorld.y += hipYOffset;

        if (tB.parent) {
          tB.parent.updateMatrixWorld(true);
          mParentInv.copy(tB.parent.matrixWorld).invert();
          vLocalHip.copy(vDesiredWorld).applyMatrix4(mParentInv);
        } else {
          vLocalHip.copy(vDesiredWorld);
        }
        tB.position.copy(vLocalHip);
        hipPosBuffer[f * 3] = vLocalHip.x;
        hipPosBuffer[f * 3 + 1] = vLocalHip.y;
        hipPosBuffer[f * 3 + 2] = vLocalHip.z;
      }

      tB.updateMatrixWorld(true);
      const buf = quatBuffers.get(p.tName);
      buf[f * 4] = qLocal.x;
      buf[f * 4 + 1] = qLocal.y;
      buf[f * 4 + 2] = qLocal.z;
      buf[f * 4 + 3] = qLocal.w;
    }
  }

  const tracks = [];
  tracks.push(new THREE.VectorKeyframeTrack(`${cleanHipName}.position`, times, hipPosBuffer));
  for (const p of mappedPairs) {
    tracks.push(new THREE.QuaternionKeyframeTrack(`${p.tName}.quaternion`, times, quatBuffers.get(p.tName)));
  }

  return new THREE.AnimationClip(clipName, duration, tracks);
}

/**
 * Normalizes an externally authored GLB character so feet rest cleanly at y = 0,
 * height matches realistic human stature (default 1.70m), and PBR textures look crisp.
 */
export function normalizeCharacterModel(sceneRoot, targetHeightMeters = 1.70, maxAnisotropy = 4) {
  sceneRoot.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(sceneRoot);
  const size = new THREE.Vector3();
  box.getSize(size);

  if (size.y > 0.05) {
    const s = targetHeightMeters / size.y;
    sceneRoot.scale.multiplyScalar(s);
    sceneRoot.updateMatrixWorld(true);
  }

  // Re-measure after scaling and place soles cleanly at y = 0, centered on X/Z
  const box2 = new THREE.Box3().setFromObject(sceneRoot);
  const center = new THREE.Vector3();
  box2.getCenter(center);
  sceneRoot.position.x -= center.x;
  sceneRoot.position.z -= center.z;
  sceneRoot.position.y -= box2.min.y;
  sceneRoot.updateMatrixWorld(true);

  let triangleCount = 0;
  let meshCount = 0;
  let boneCount = 0;
  const textureSet = new Set();

  sceneRoot.traverse((obj) => {
    if (obj.isBone) boneCount++;
    if (obj.isMesh) {
      meshCount++;
      obj.castShadow = true;
      obj.receiveShadow = true;
      if (obj.isSkinnedMesh) obj.frustumCulled = false;

      const geo = obj.geometry;
      if (geo) {
        if (geo.index) triangleCount += geo.index.count / 3;
        else if (geo.attributes.position) triangleCount += geo.attributes.position.count / 3;
      }

      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (!m) continue;
        // Soften overly glossy Mixamo cloth/hair exports so skin & fabric read naturally in Miami sunlight
        if (m.roughness !== undefined) {
          m.roughness = Math.max(0.76, m.roughness);
        }
        if (m.metalness !== undefined) {
          m.metalness = Math.min(0.05, m.metalness);
        }
        if (m.roughnessMap) {
          // Mixamo exports often pack inverted glossiness into roughnessMap, making hair/cloth look wet
          m.roughnessMap = null;
          m.roughness = 0.78;
        }
        for (const key of ['map', 'normalMap', 'roughnessMap', 'metalnessMap']) {
          if (m[key]) {
            m[key].anisotropy = Math.min(maxAnisotropy, 8);
            textureSet.add(m[key]);
          }
        }
        m.needsUpdate = true;
      }
    }
  });

  return {
    height: targetHeightMeters,
    triangleCount: Math.round(triangleCount),
    meshCount,
    boneCount,
    textureCount: textureSet.size,
  };
}

/**
 * Shared Character Asset Registry + Retargeting Loader
 * Loads external GLB/glTF assets once and caches retargeted AnimationClips so
 * campus-wide instances share geometry, textures, and clips in memory.
 */
export class CharacterAssetPipeline {
  constructor(maxAnisotropy = 4) {
    this.loader = new GLTFLoader();
    this.maxAnisotropy = maxAnisotropy;
    this.cache = new Map();
  }

  async _loadGltf(url) {
    if (this.cache.has(url)) return this.cache.get(url);
    const gltf = await this.loader.loadAsync(url);
    this.cache.set(url, gltf);
    return gltf;
  }

  async loadShowcaseStudent({
    studentUrl = '/assets/showcase/student_female.glb',
    mixamoClipsUrl = '/assets/showcase/Xbot.glb',
    ual1Url = '/assets/showcase/AnimationLibrary_Godot_Standard.gltf',
    targetHeight = 1.70,
  } = {}) {
    const [studentGltf, xbotGltf, ual1Gltf] = await Promise.all([
      this._loadGltf(studentUrl),
      this._loadGltf(mixamoClipsUrl),
      this._loadGltf(ual1Url),
    ]);

    // Prepare student root in T-pose so world-space rest pose is exact
    const studentRoot = SkeletonUtils.clone(studentGltf.scene);
    const studentTPose = studentGltf.animations.find((a) => /tpose/i.test(a.name)) || null;
    if (studentTPose) {
      const m = new THREE.AnimationMixer(studentRoot);
      m.clipAction(studentTPose).play();
      m.update(0.01);
      m.stopAllAction();
    }
    const stats = normalizeCharacterModel(studentRoot, targetHeight, this.maxAnisotropy);
    const targetRest = captureRestPose(studentRoot, null);
    const xbotBinding = buildBoneMapForTarget(targetRest, 'xbot');
    const ualBinding = buildBoneMapForTarget(targetRest, 'ual1');

    // Prepare Xbot (Mixamo native mocap) & UAL1 (CC0 Rigify) rest poses
    const xbotRoot = SkeletonUtils.clone(xbotGltf.scene);
    normalizeCharacterModel(xbotRoot, targetHeight, 1);
    const xbotRest = captureRestPose(xbotRoot, null);

    const ual1Root = SkeletonUtils.clone(ual1Gltf.scene);
    const ual1TPose = ual1Gltf.animations.find((a) => a.name === 'A_TPose') || null;
    const ual1Rest = captureRestPose(ual1Root, ual1TPose);

    const clips = {};
    const clipMeta = {};

    const addXbotClip = (key, srcName, label, category, note) => {
      const src = xbotGltf.animations.find((a) => a.name === srcName);
      if (!src) return;
      clips[key] = retargetClipWorldDelta({
        clipName: key,
        targetRoot: studentRoot,
        targetRest,
        sourceRoot: xbotRoot,
        sourceRest: xbotRest,
        sourceClip: src,
        boneMap: xbotBinding.map,
        targetHipName: xbotBinding.targetHipName,
        fps: 30,
        stripHorizontalRootMotion: true,
      });
      clipMeta[key] = { key, label, category, source: 'Mixamo Mocap (retargeted)', note };
    };

    const addUalClip = (key, srcName, label, category, note, { hipYOffset = 0 } = {}) => {
      const src = ual1Gltf.animations.find((a) => a.name === srcName);
      if (!src) return;
      clips[key] = retargetClipWorldDelta({
        clipName: key,
        targetRoot: studentRoot,
        targetRest,
        sourceRoot: ual1Root,
        sourceRest: ual1Rest,
        sourceClip: src,
        boneMap: ualBinding.map,
        targetHipName: ualBinding.targetHipName,
        fps: 30,
        stripHorizontalRootMotion: true,
        hipYOffset,
      });
      clipMeta[key] = { key, label, category, source: 'Quaternius UAL1 (CC0 Public Domain)', note };
    };

    // Core locomotion & natural idle (Mixamo mocap — ultra-fluid weight transfer!)
    addXbotClip('idle', 'idle', 'Idle (Natural Weight Shift)', 'Standing', 'Subtle breathing and asymmetrical relaxed stance');
    addXbotClip('walk', 'walk', 'Walk (Casual Campus Stroll)', 'Locomotion', 'Natural hip roll, contralateral arm swing, heel-to-toe gait');
    addXbotClip('run', 'run', 'Run (Late for Class)', 'Locomotion', 'Forward torso lean, athletic knee lift and full stride');

    // Additional realistic campus states from CC0 UAL1!
    addUalClip('walk_formal', 'Walk_Formal_Loop', 'Walk (Confident / Professor)', 'Locomotion', 'Distinct upright posture and slower stride cadence for NPC variety');
    addUalClip('jog', 'Jog_Fwd_Loop', 'Jog (Light Campus Jog)', 'Locomotion', 'Mid-tempo jog between buildings');
    addUalClip('talk', 'Idle_Talking_Loop', 'Talk (Conversational)', 'Social', 'Measured hand gestures and natural posture shift while talking');
    addXbotClip('agree', 'agree', 'Agree / Nod (Conversational)', 'Social', 'Subtle conversational acknowledgement');
    addXbotClip('head_shake', 'headShake', 'Head Shake (Conversational)', 'Social', 'Natural disagreement / reaction');
    addUalClip('sit_idle', 'Sitting_Idle_Loop', 'Sit (Plaza Bench Idle)', 'Seated', 'Seated relaxed posture for Fred Shaw Plaza benches', { hipYOffset: -0.02 });
    addUalClip('sit_talk', 'Sitting_Talking_Loop', 'Sit (Bench Conversation)', 'Seated', 'Seated conversational gestures with classmates', { hipYOffset: -0.02 });
    addUalClip('drive', 'Driving_Loop', 'Drive (Campus Golf Cart)', 'Vehicle', 'Seated hands-on-wheel posture for campus carts', { hipYOffset: -0.04 });

    return {
      root: studentRoot,
      stats,
      clips,
      clipMeta,
    };
  }
}

/**
 * Runtime AnimationMixer controller with smooth cross-fading, anti-sync variance,
 * subtle head micro-motion, and distance-based mobile LOD update throttling.
 */
export class SkinnedCharacterController {
  constructor(root, clips, { phaseOffset = 0, speedVariance = 1.0 } = {}) {
    this.root = root;
    this.clips = clips;
    this.mixer = new THREE.AnimationMixer(root);
    this.actions = new Map();
    this.activeKey = null;
    this.activeAction = null;
    this.timeScale = speedVariance;
    this.phaseOffset = phaseOffset;
    this.microMotionEnabled = true;
    this.elapsed = phaseOffset * 7.3;
    this._lodAccum = 0;

    // Cache key upper-body bones for subtle additive look-at / natural micro-motion
    this.headBone = null;
    this.neckBone = null;
    this.spine2Bone = null;
    root.traverse((obj) => {
      if (!obj.isBone) return;
      if (obj.name === 'mixamorigHead' || obj.name === 'Head') this.headBone = obj;
      else if (obj.name === 'mixamorigNeck' || obj.name === 'Neck') this.neckBone = obj;
      else if (obj.name === 'mixamorigSpine2' || obj.name === 'Spine2') this.spine2Bone = obj;
    });

    for (const [key, clip] of Object.entries(clips)) {
      this.actions.set(key, this.mixer.clipAction(clip));
    }
  }

  play(key, { fadeDuration = 0.35, loop = THREE.LoopRepeat, resetTime = false } = {}) {
    const next = this.actions.get(key);
    if (!next) return false;
    if (this.activeKey === key && this.activeAction === next) return true;

    next.enabled = true;
    next.setLoop(loop);
    next.setEffectiveTimeScale(this.timeScale);
    next.setEffectiveWeight(1.0);
    if (resetTime || !this.activeAction) {
      next.reset();
      if (this.phaseOffset > 0 && loop === THREE.LoopRepeat) {
        next.time = (this.phaseOffset % 1) * next.getClip().duration;
      }
    }

    if (this.activeAction && this.activeAction !== next) {
      next.reset();
      next.play();
      this.activeAction.crossFadeTo(next, Math.max(0.05, fadeDuration), true);
    } else {
      next.play();
    }

    this.activeKey = key;
    this.activeAction = next;
    return true;
  }

  setTimeScale(scale) {
    this.timeScale = Math.max(0.25, Math.min(2.0, scale));
    if (this.activeAction) {
      this.activeAction.setEffectiveTimeScale(this.timeScale);
    }
  }

  getBlendWeights() {
    const out = [];
    for (const [key, act] of this.actions.entries()) {
      const w = act.getEffectiveWeight();
      if (w > 0.01 && act.isRunning()) {
        out.push({ key, weight: w });
      }
    }
    return out;
  }

  update(dt, distanceToCamera = 3.0) {
    this.elapsed += dt;

    // Mobile-friendly distance-based animation update throttling (LOD)
    const stepTarget = distanceToCamera > 55 ? 0.1 : distanceToCamera > 24 ? 0.04 : 0;
    this._lodAccum += dt;
    if (stepTarget > 0 && this._lodAccum < stepTarget) return;
    const useDt = this._lodAccum;
    this._lodAccum = 0;

    this.mixer.update(useDt);

    // Subtle non-synchronized organic micro-motion (gentle head glance & torso drift)
    if (this.microMotionEnabled && this.headBone && (this.activeKey === 'idle' || this.activeKey === 'sit_idle')) {
      const glanceY = Math.sin(this.elapsed * 0.55) * 0.09 + Math.sin(this.elapsed * 1.13) * 0.03;
      const tiltX = Math.sin(this.elapsed * 0.41) * 0.035;
      this.headBone.rotation.y += glanceY;
      this.headBone.rotation.x += tiltX;
    }
  }
}
