// Anatomically Sculpted Vice City Humanoid Characters (No Blocky Boxes!),
// Jointed Elbows & Knees, Sculpted Hairstyles, Miami Clothing, 3rd/1st-Person Camera,
// Drivable Campus Golf Carts & Vice Neon E-Scooters, & Time-Trial Beacons.
import * as THREE from 'three';
import {
  inGym, gymCenter, to3D, to2D, resolveMovement2D, getBaseGroundHeight2D, getSupportHeight2D, clipCameraRayXZ, isPavedSurface,
  CHARACTERS, VEHICLE_SPAWNS,
} from './campusData.js';
import { campusCharacters } from './campusCharacters.js';

export function buildCharacterMesh(charDef) {
  const grp = new THREE.Group();

  const shirtMat = new THREE.MeshStandardMaterial({ color: charDef.shirtColor, roughness: 0.72 });
  const accentMat = new THREE.MeshStandardMaterial({ color: charDef.accentColor || 0xffffff, roughness: 0.5 });
  const skinMat = new THREE.MeshStandardMaterial({ color: charDef.skinColor, roughness: 0.62 });
  const hairMat = new THREE.MeshStandardMaterial({ color: charDef.hairColor, roughness: 0.82 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: charDef.pantsColor || 0x1e293b, roughness: 0.8 });
  const packMat = new THREE.MeshStandardMaterial({ color: charDef.backpackColor || 0x334155, roughness: 0.72 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.55 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });
  const shadeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.12, metalness: 0.85 });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x1e1b18, roughness: 0.2 });

  const isProf = Boolean(charDef.isProfessor);
  // Determine Miami outfit variations (professors wear tailored blazers + slacks; students wear casual Miami wear!)
  const wearsShorts = !isProf && (charDef.prop === 'headband' || charDef.prop === 'tube' || ((charDef.shirtColor & 1) === 1));
  const longSleeves = isProf || charDef.prop === 'cafecito' || charDef.prop === 'camera';
  const hasPonytail = charDef.prop === 'headband';
  const hasWavyHair = charDef.prop === 'camera' || (isProf && (charDef.hairColor === 0x94a3b8 || charDef.hairColor === 0x9c7a56)) || (!isProf && (charDef.shirtColor & 3) === 2);

  // Soft ground contact shadow disc (grounds characters firmly on pavers & grass!)
  const aoShadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.46, 16),
    new THREE.MeshBasicMaterial({ color: 0x050814, transparent: true, opacity: 0.34, depthWrite: false })
  );
  aoShadow.rotation.x = -Math.PI / 2;
  aoShadow.position.y = 0.09;
  grp.add(aoShadow);

  // Pelvis / Hips root (allows natural torso bounce, lean & twist while running!)
  const bodyRoot = new THREE.Group();
  bodyRoot.position.y = 0.92;
  grp.add(bodyRoot);

  // Sculpted Hips & Waist
  const hips = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.19, 0.22, 12), pantsMat);
  hips.scale.set(1.22, 1.0, 0.82);
  hips.castShadow = true;
  bodyRoot.add(hips);

  // Upper Torso Pivot (bends forward slightly while sprinting!)
  const torsoGrp = new THREE.Group();
  torsoGrp.position.y = 0.1;
  bodyRoot.add(torsoGrp);

  // Athletic Tapered Ribcage / Shirt (smooth cylinder + chest curve, NOT a box!)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.52, 14), shirtMat);
  torso.scale.set(1.22, 1.0, 0.78);
  torso.position.y = 0.26;
  torso.castShadow = true;
  torsoGrp.add(torso);

  // Rounded Shoulder Yoke
  const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), shirtMat);
  shoulderCap.scale.set(1.36, 0.52, 0.76);
  shoulderCap.position.y = 0.49;
  torsoGrp.add(shoulderCap);

  // Collar / Shirt Accent Trim
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.025, 8, 16), accentMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.55;
  torsoGrp.add(collar);

  // Hoodie hood resting on back for Mateo
  if (charDef.prop === 'cafecito') {
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), shirtMat);
    hood.scale.set(1.15, 0.7, 0.85);
    hood.position.set(0, 0.51, -0.15);
    torsoGrp.add(hood);
  }

  // Sculpted Curved Backpack (Students) OR Academic Leather Satchel & Book (Professors!)
  if (isProf) {
    // Crisp white dress shirt V-front & academic tie/scarf accent!
    const shirtFront = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.36, 0.05),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 })
    );
    shirtFront.position.set(0, 0.34, 0.165);
    torsoGrp.add(shirtFront);

    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.28, 0.06), accentMat);
    tie.position.set(0, 0.31, 0.175);
    torsoGrp.add(tie);

    // Side leather professor satchel
    const satchel = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.28, 0.32),
      new THREE.MeshStandardMaterial({ color: 0x6b3e26, roughness: 0.72 })
    );
    satchel.position.set(-0.24, 0.06, -0.02);
    satchel.castShadow = true;
    torsoGrp.add(satchel);
  } else {
    const pack = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.24, 6, 10), packMat);
    pack.scale.set(1.28, 1.0, 0.72);
    pack.position.set(0, 0.3, -0.22);
    pack.castShadow = true;
    torsoGrp.add(pack);
    [-0.14, 0.14].forEach((sx) => {
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.022, 6, 12, Math.PI), packMat);
      strap.rotation.y = Math.PI / 2;
      strap.position.set(sx, 0.36, -0.02);
      torsoGrp.add(strap);
    });
  }

  if (charDef.prop === 'tube') {
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.88, 10), accentMat);
    tube.rotation.z = 0.55;
    tube.position.set(0.04, 0.36, -0.32);
    torsoGrp.add(tube);
  } else if (charDef.prop === 'camera') {
    const cam = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.13, 0.11), shadeMat);
    cam.position.set(0, 0.22, 0.2);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.08, 10), accentMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, 0.22, 0.26);
    torsoGrp.add(cam, lens);
  }

  // Sculpted Neck & Head Group
  const headGrp = new THREE.Group();
  headGrp.position.y = 0.58;
  torsoGrp.add(headGrp);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.078, 0.14, 10), skinMat);
  neck.position.y = 0.04;
  headGrp.add(neck);

  // Realistic Oval Sculpted Cranium + Tapered Jaw
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.165, 16, 14), skinMat);
  head.scale.set(0.92, 1.12, 0.98);
  head.position.y = 0.22;
  head.castShadow = true;
  headGrp.add(head);

  // Subtle Nose & Ears!
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.065, 6), skinMat);
  nose.rotation.x = Math.PI * 0.42;
  nose.position.set(0, 0.21, 0.165);
  headGrp.add(nose);

  [-0.145, 0.145].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), skinMat);
    ear.scale.set(0.55, 1.1, 0.85);
    ear.position.set(ex, 0.22, -0.01);
    headGrp.add(ear);
  });

  // Eyes + Sleek Miami Vice Sunglasses (for heroes) / Gold-Rimmed Academic Glasses (for Professors) / Eyes (for Students)
  if (charDef.id !== undefined) {
    const lensGeo = new THREE.BoxGeometry(0.1, 0.055, 0.025);
    const lLens = new THREE.Mesh(lensGeo, shadeMat);
    lLens.position.set(-0.055, 0.24, 0.15);
    const rLens = new THREE.Mesh(lensGeo, shadeMat);
    rLens.position.set(0.055, 0.24, 0.15);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.018, 0.02), shadeMat);
    bridge.position.set(0, 0.248, 0.152);
    headGrp.add(lLens, rLens, bridge);
  } else {
    [-0.052, 0.052].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), eyeWhiteMat);
      eye.position.set(ex, 0.24, 0.142);
      const pup = new THREE.Mesh(new THREE.SphereGeometry(0.011, 6, 6), pupilMat);
      pup.position.set(ex, 0.24, 0.156);
      headGrp.add(eye, pup);
      if (isProf) {
        const rim = new THREE.Mesh(
          new THREE.TorusGeometry(0.036, 0.006, 6, 14),
          new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.7, roughness: 0.25 })
        );
        rim.position.set(ex, 0.24, 0.158);
        headGrp.add(rim);
      }
    });
  }

  // Sculpted Hairstyles!
  const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.174, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
  hairCap.scale.set(0.95, 1.08, 1.02);
  hairCap.position.set(0, 0.235, -0.01);
  headGrp.add(hairCap);

  if (hasPonytail) {
    const pony = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.2, 6, 8), hairMat);
    pony.rotation.x = 0.45;
    pony.position.set(0, 0.2, -0.2);
    headGrp.add(pony);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.018, 6, 18), accentMat);
    band.rotation.x = Math.PI * 0.46;
    band.position.set(0, 0.3, -0.005);
    headGrp.add(band);
  } else if (hasWavyHair) {
    const backHair = new THREE.Mesh(new THREE.CapsuleGeometry(0.135, 0.2, 6, 10), hairMat);
    backHair.scale.set(1.15, 1.0, 0.72);
    backHair.position.set(0, 0.12, -0.075);
    headGrp.add(backHair);
  } else {
    // Textured top volume fade
    const topWave = new THREE.Mesh(new THREE.SphereGeometry(0.135, 10, 8), hairMat);
    topWave.scale.set(1.0, 0.55, 1.08);
    topWave.position.set(0, 0.37, 0.02);
    headGrp.add(topWave);
  }

  // Jointed Arms: Shoulder Pivot -> Upper Arm -> Elbow Pivot -> Forearm -> Hand!
  function makeArm(side) {
    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.set(side * 0.295, 0.47, 0);

    const upperArm = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.058, 0.2, 6, 8),
      longSleeves ? shirtMat : shirtMat
    );
    upperArm.position.y = -0.14;
    upperArm.castShadow = true;
    shoulderPivot.add(upperArm);

    const elbowPivot = new THREE.Group();
    elbowPivot.position.y = -0.28;
    shoulderPivot.add(elbowPivot);

    const forearm = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.048, 0.2, 6, 8),
      longSleeves ? shirtMat : skinMat
    );
    forearm.position.y = -0.13;
    forearm.castShadow = true;
    elbowPivot.add(forearm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), skinMat);
    hand.position.y = -0.27;
    elbowPivot.add(hand);

    return { shoulderPivot, elbowPivot, hand };
  }

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  torsoGrp.add(leftArm.shoulderPivot, rightArm.shoulderPivot);

  if (charDef.prop === 'cafecito') {
    const cup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.065, 0.048, 0.15, 10),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7 })
    );
    cup.position.set(0, -0.32, 0.06);
    rightArm.elbowPivot.add(cup);
  }

  // Jointed Legs: Hip Pivot -> Thigh -> Knee Pivot -> Calf/Shin -> Sculpted Sneaker!
  function makeLeg(side) {
    const hipPivot = new THREE.Group();
    hipPivot.position.set(side * 0.115, -0.05, 0);

    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.28, 6, 10), pantsMat);
    thigh.position.y = -0.2;
    thigh.castShadow = true;
    hipPivot.add(thigh);

    const kneePivot = new THREE.Group();
    kneePivot.position.y = -0.41;
    hipPivot.add(kneePivot);

    const shin = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.06, 0.28, 6, 10),
      wearsShorts ? skinMat : pantsMat
    );
    shin.position.y = -0.19;
    shin.castShadow = true;
    kneePivot.add(shin);

    // Sculpted athletic sneaker (rounded toe + contrast sole!)
    const sneaker = new THREE.Group();
    sneaker.position.set(0, -0.4, 0.04);
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.12, 6, 8), shoeMat);
    upper.rotation.x = Math.PI / 2;
    upper.scale.set(1.0, 1.0, 0.75);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.04, 0.25), soleMat);
    sole.position.y = -0.04;
    sneaker.add(upper, sole);
    kneePivot.add(sneaker);

    return { hipPivot, kneePivot };
  }

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  bodyRoot.add(leftLeg.hipPivot, rightLeg.hipPivot);

  grp.userData = {
    bodyRoot,
    torsoGrp,
    headGrp,
    leftArm: leftArm.shoulderPivot,
    rightArm: rightArm.shoulderPivot,
    leftElbow: leftArm.elbowPivot,
    rightElbow: rightArm.elbowPivot,
    leftLeg: leftLeg.hipPivot,
    rightLeg: rightLeg.hipPivot,
    leftKnee: leftLeg.kneePivot,
    rightKnee: rightLeg.kneePivot,
  };
  return grp;
}

function buildGolfCartMesh(colorHex, stripeHex, atmosphere) {
  const grp = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.35, metalness: 0.25 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: stripeHex, roughness: 0.4 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.3 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.42, roughness: 0.1 });

  const base = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.45, 2.85), bodyMat);
  base.position.y = 0.58;
  base.castShadow = true;
  grp.add(base);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.16, 2.88), stripeMat);
  stripe.position.y = 0.62;
  grp.add(stripe);

  const frontCowl = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.62, 0.85), bodyMat);
  frontCowl.position.set(0, 0.92, 0.95);
  frontCowl.castShadow = true;
  grp.add(frontCowl);

  // Steering column & steering wheel!
  const steerCol = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.65, 8), poleMat);
  steerCol.position.set(0, 1.25, 0.52);
  steerCol.rotation.x = 0.45;
  grp.add(steerCol);
  const wheelRing = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.025, 8, 16), poleMat);
  wheelRing.position.set(0, 1.48, 0.38);
  wheelRing.rotation.x = 0.45;
  grp.add(wheelRing);

  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.22, 0.68), seatMat);
  seat.position.set(0, 0.94, -0.15);
  grp.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.56, 0.18), seatMat);
  back.position.set(0, 1.32, -0.48);
  grp.add(back);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.12, 2.55), bodyMat);
  roof.position.set(0, 2.28, -0.05);
  roof.castShadow = true;
  grp.add(roof);

  [[-0.68, 0.85], [0.68, 0.85], [-0.68, -1.05], [0.68, -1.05]].forEach(([px, pz]) => {
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.48, 6), poleMat);
    strut.position.set(px, 1.54, pz);
    grp.add(strut);
  });

  const shield = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.88, 0.05), glassMat);
  shield.position.set(0, 1.72, 0.85);
  grp.add(shield);

  const beaconMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 1.5 });
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.22, 10), beaconMat);
  beacon.position.set(0, 2.44, -0.05);
  grp.add(beacon);

  const headMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfffbeb, emissiveIntensity: 1.4 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xff2244, emissive: 0xff1133, emissiveIntensity: 1.4 });
  if (atmosphere) {
    atmosphere.registerLamp(headMat);
    atmosphere.registerLamp(tailMat);
  }
  [-0.5, 0.5].forEach((lx) => {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.08), headMat);
    hl.position.set(lx, 0.92, 1.4);
    grp.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.08), tailMat);
    tl.position.set(lx, 0.72, -1.44);
    grp.add(tl);
  });

  const wheels = [];
  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  [[-0.78, 0.95], [0.78, 0.95], [-0.78, -0.95], [0.78, -0.95]].forEach(([wx, wz]) => {
    const w = new THREE.Mesh(wheelGeo, tireMat);
    w.position.set(wx, 0.32, wz);
    grp.add(w);
    wheels.push(w);
  });

  grp.userData = { wheels, beacon, seatY: 0.56, seatZ: -0.14 };
  return grp;
}

function buildScooterMesh(colorHex, stripeHex, atmosphere) {
  const grp = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.35, metalness: 0.5 });
  const neonMat = new THREE.MeshStandardMaterial({ color: stripeHex, emissive: stripeHex, emissiveIntensity: 1.8 });
  if (atmosphere) atmosphere.registerNeonMaterial(neonMat);
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 });

  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.1, 1.35), frameMat);
  deck.position.y = 0.22;
  deck.castShadow = true;
  grp.add(deck);

  const underglow = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 1.15), neonMat);
  underglow.position.y = 0.17;
  grp.add(underglow);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.22, 8), frameMat);
  stem.position.set(0, 0.82, 0.56);
  stem.rotation.x = -0.18;
  grp.add(stem);

  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.68, 8), frameMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 1.4, 0.45);
  grp.add(bar);

  const headlight = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.12), neonMat);
  headlight.position.set(0, 1.32, 0.54);
  grp.add(headlight);

  const wheelGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.1, 10);
  wheelGeo.rotateZ(Math.PI / 2);
  const w1 = new THREE.Mesh(wheelGeo, tireMat);
  w1.position.set(0, 0.16, 0.66);
  const w2 = new THREE.Mesh(wheelGeo, tireMat);
  w2.position.set(0, 0.16, -0.62);
  grp.add(w1, w2);

  grp.userData = { wheels: [w1, w2], seatY: 0.26, seatZ: -0.08 };
  return grp;
}

export class PlayerController {
  constructor(scene, camera, atmosphere, audioEngine) {
    this.scene = scene;
    this.camera = camera;
    this.atmosphere = atmosphere;
    this.audio = audioEngine;

    this.charId = 0;
    this.charDef = CHARACTERS[0];

    const start3D = to3D(1496, 1190, getBaseGroundHeight2D(1496, 1190));
    this.pos = new THREE.Vector3(start3D.x, start3D.y, start3D.z);
    this.velY = 0;
    this.onGround = true;
    this.heading = 2.75;
    this.speed = 0;
    this.stamina = this.charDef.maxStamina;
    this.boostTimer = 0;
    this.stridePhase = 0;
    this.footstepTimer = 0;

    this.cameraMode = 'third';
    this.camYaw = 2.75;
    this.camPitch = 0.16;
    this.camDist = 7.8;
    this.binoculars = false;
    this.isPointerDragging = false;

    // Bench sitting state (Milestone 1)
    this.seatedBench = null;
    this.preSitCameraMode = 'third';
    this.preSitCamPitch = 0.16;
    this.onAutoStand = null;

    this.keys = new Set();
    this.touchMove = { x: 0, y: 0 };
    this.touchSprint = false;

    this.avatar = null;
    this.skinnedAvatar = null;
    this.setCharacter(0);

    this.boostRing = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.95, 20),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.0, side: THREE.DoubleSide })
    );
    this.boostRing.rotation.x = -Math.PI / 2;
    this.boostRing.position.y = 0.12;
    this.scene.add(this.boostRing);

    this.vehicles = [];
    this.activeVehicle = null;
    this.trafficCarsRef = [];
    this._spawnVehicles();
    this._buildTrialBeacon();
  }

  setTrafficCars(trafficCars) {
    this.trafficCarsRef = trafficCars || [];
  }

  _resolveDynamicVehicleCollisions(pos3D, myRadius, ignoreVehicle) {
    // 1. Solid collision against other parked Campus Golf Carts & E-Scooters
    for (const v of this.vehicles) {
      if (v === ignoreVehicle) continue;
      const r = v.type === 'golfcart' ? 1.35 : 0.65;
      const dx = pos3D.x - v.pos.x;
      const dz = pos3D.z - v.pos.z;
      const minD = myRadius + r;
      const dSq = dx * dx + dz * dz;
      if (dSq < minD * minD && dSq > 1e-5) {
        const d = Math.sqrt(dSq);
        pos3D.x += (dx / d) * (minD - d);
        pos3D.z += (dz / d) * (minD - d);
      }
    }
    // 2. Solid collision against moving Miami traffic cars on SW 104 St & Perimeter Roads!
    for (const tc of this.trafficCarsRef) {
      const cx = tc.mesh.position.x;
      const cz = tc.mesh.position.z;
      const horiz = Math.abs(Math.sin(tc.mesh.rotation.y)) > 0.5;
      const hw = (horiz ? tc.length/2 : tc.width/2) + myRadius;
      const hd = (horiz ? tc.width/2 : tc.length/2) + myRadius;
      const dx = pos3D.x - cx;
      const dz = pos3D.z - cz;
      if (Math.abs(dx) < hw && Math.abs(dz) < hd) {
        const penX = hw - Math.abs(dx);
        const penZ = hd - Math.abs(dz);
        if (penX < penZ) pos3D.x += dx >= 0 ? penX : -penX;
        else pos3D.z += dz >= 0 ? penZ : -penZ;
      }
    }
  }

  _spawnVehicles() {
    for (const v of VEHICLE_SPAWNS) {
      const p = to3D(v.pos[0], v.pos[1], 0);
      const mesh = v.type === 'golfcart'
        ? buildGolfCartMesh(v.color, v.stripe, this.atmosphere)
        : buildScooterMesh(v.color, v.stripe, this.atmosphere);
      mesh.position.set(p.x, 0, p.z);
      mesh.rotation.y = v.heading;
      this.scene.add(mesh);

      this.vehicles.push({
        ...v,
        mesh,
        pos: new THREE.Vector3(p.x, 0, p.z),
        heading: v.heading,
        speed: 0,
        maxSpeed: v.type === 'golfcart' ? 28.0 : 25.0,
        accel: v.type === 'golfcart' ? 24.0 : 32.0,
        turnRate: v.type === 'golfcart' ? 2.4 : 3.2,
      });
    }
  }

  _buildTrialBeacon() {
    this.goalBeacon = new THREE.Group();
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xff2e93, transparent: true, opacity: 0.34, side: THREE.DoubleSide,
      depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.4, 75, 20, 1, true), beamMat);
    beam.position.y = 37.5;
    this.goalBeacon.add(beam);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(4.2, 5.4, 28),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.2;
    this.goalBeacon.add(ring);
    this.goalBeacon.visible = false;
    this.scene.add(this.goalBeacon);

    this.guideArrow = new THREE.Group();
    const arrowMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15, emissive: 0xff2e93, emissiveIntensity: 1.15, roughness: 0.25,
    });
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.72, 12), arrowMat);
    head.rotation.x = Math.PI / 2;
    head.position.z = 0.42;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.58, 10), arrowMat);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.z = -0.14;
    this.guideArrow.add(head, shaft);
    this.guideArrow.visible = false;
    this.scene.add(this.guideArrow);
  }

  setGoalBeacon(pos2D) {
    if (!pos2D) {
      this.goalBeacon.visible = false;
      this.guideArrow.visible = false;
      return;
    }
    const p = to3D(pos2D[0], pos2D[1], 0);
    this.goalBeacon.position.set(p.x, 0, p.z);
    this.goalBeacon.visible = true;
    this.guideArrow.visible = true;
  }

  setCharacter(charId) {
    this.charId = charId;
    this.charDef = CHARACTERS[charId] || CHARACTERS[0];
    this.stamina = this.charDef.maxStamina;
    if (this.avatar) this.scene.remove(this.avatar);
    this.skinnedAvatar = null;

    if (campusCharacters.ready) {
      this._mountRealisticAvatar();
      return;
    }

    this.avatar = buildCharacterMesh(this.charDef);
    this.avatar.position.copy(this.pos);
    this.avatar.rotation.y = this.heading;
    this.scene.add(this.avatar);
  }

  _mountRealisticAvatar() {
    const c = this.charDef;
    const skinned = campusCharacters.createCharacter({
      name: c.name,
      shirtColor: c.shirtColor,
      pantsColor: c.id === 0 ? 0xc4ae89 : (c.id === 2 ? 0x3b4d63 : c.pantsColor),
      hairColor: c.hairColor,
      accentColor: c.accentColor,
      backpackColor: c.backpackColor,
      isHero: true,
      withBackpack: true,
      heightScale: c.id === 1 ? 0.98 : c.id === 2 ? 1.03 : 1.0,
      defaultAnim: 'idle',
    });
    if (!skinned) return false;
    if (this.avatar) this.scene.remove(this.avatar);
    this.skinnedAvatar = skinned;
    this.avatar = skinned.group;
    this.avatar.position.copy(this.pos);
    this.avatar.rotation.y = this.heading;
    this.avatar.visible = this.cameraMode !== 'first' && !this.binoculars && !this.seatedBench;
    this.scene.add(this.avatar);
    return true;
  }

  upgradeToRealisticAvatar() {
    if (!campusCharacters.ready) return false;
    return this._mountRealisticAvatar();
  }

  clearInputs() {
    this.keys.clear();
    this.touchMove.x = 0;
    this.touchMove.y = 0;
    this.touchSprint = false;
    this.isPointerDragging = false;
  }

  sitOnBench(benchInfo) {
    if (!benchInfo || this.activeVehicle || this.seatedBench) return false;
    this.preSitCameraMode = this.cameraMode;
    this.preSitCamPitch = this.camPitch;
    this.seatedBench = benchInfo;
    this.speed = 0;
    this.velY = 0;
    this.onGround = true;
    this.clearInputs();
    this.pos.copy(benchInfo.seatPos3D);
    this.heading = benchInfo.facingYaw;
    this.camYaw = benchInfo.facingYaw;
    this.camPitch = 0.04; // Calm eye-level plaza view
    this.avatar.position.copy(this.pos);
    this.avatar.rotation.y = this.heading;
    return true;
  }

  standUp(triggeredByMovement = false) {
    if (!this.seatedBench) return false;
    const exit2D = this.seatedBench.exitPos2D;
    const resolved = resolveMovement2D(exit2D[0], exit2D[1], 2.6);
    const exit3D = to3D(resolved.x, resolved.y, 0);
    this.pos.set(exit3D.x, 0, exit3D.z);
    this.cameraMode = this.preSitCameraMode || 'third';
    this.camPitch = this.preSitCamPitch ?? 0.16;
    this.seatedBench = null;
    this.speed = 0;
    this.avatar.position.copy(this.pos);
    this.avatar.rotation.y = this.heading;
    this.avatar.visible = this.cameraMode !== 'first' && !this.binoculars;
    if (triggeredByMovement && typeof this.onAutoStand === 'function') {
      this.onAutoStand();
    }
    return true;
  }

  teleportTo2D(x2d, y2d, facingYaw = null) {
    this.attendance?.stand();
    if (this.seatedBench) this.standUp(false);
    if (this.activeVehicle) this.exitVehicle();
    const leaving = this.interiors?.active;
    this.interiors?.leave();
    const p = to3D(x2d, y2d, getBaseGroundHeight2D(x2d, y2d));
    this.pos.set(p.x, p.y, p.z);
    if (leaving) this.camera.position.set(p.x,p.y+1.66,p.z);
    this.velY = 0;
    this.onGround = true;
    this.speed = 0;
    this.stamina = this.charDef.maxStamina;
    this.boostTimer = 0;
    if (facingYaw !== null) {
      this.heading = facingYaw;
      this.camYaw = facingYaw;
    }
    this.avatar.position.copy(this.pos);
    this.avatar.rotation.y = this.heading;
  }

  applyCafecitoBoost(kind) {
    if (kind === 'cafecito') {
      this.boostTimer = Math.max(this.boostTimer, this.charDef.boostDuration);
      this.stamina = this.charDef.maxStamina;
    } else {
      this.stamina = Math.min(this.charDef.maxStamina, this.stamina + this.charDef.maxStamina * 0.65);
      this.boostTimer = Math.max(this.boostTimer, 1.5);
    }
  }

  toggleCameraMode() {
    this.cameraMode = this.cameraMode === 'third' ? 'first' : 'third';
    this.camPitch = this.cameraMode === 'first' ? 0.04 : 0.24;
    return this.cameraMode;
  }

  toggleBinoculars(force = null) {
    this.binoculars = force !== null ? force : !this.binoculars;
    return this.binoculars;
  }

  findNearestVehicle(maxDist = 5.5) {
    if (this.interiors?.active) return null;
    let best = null;
    let bestD = maxDist * maxDist;
    for (const v of this.vehicles) {
      const dx = v.pos.x - this.pos.x;
      const dz = v.pos.z - this.pos.z;
      const dSq = dx * dx + dz * dz;
      if (dSq < bestD) {
        bestD = dSq;
        best = v;
      }
    }
    return best;
  }

  tryToggleVehicle(allowVehicles = true) {
    if (this.activeVehicle) {
      this.exitVehicle();
      return { action: 'exit', vehicle: null };
    }
    if (!allowVehicles) return null;
    const near = this.findNearestVehicle(6.0);
    if (!near) return null;
    this.activeVehicle = near;
    this.pos.copy(near.pos);
    this.heading = near.heading;
    this.camYaw = near.heading;
    return { action: 'enter', vehicle: near };
  }

  exitVehicle() {
    if (!this.activeVehicle) return;
    const v = this.activeVehicle;
    v.speed = 0;
    const sideX = v.pos.x + Math.cos(v.heading) * 2.2;
    const sideZ = v.pos.z - Math.sin(v.heading) * 2.2;
    const p2 = to2D(sideX, sideZ);
    const resolved = resolveMovement2D(p2.x, p2.y, 2.8);
    const p3 = to3D(resolved.x, resolved.y, 0);
    this.pos.set(p3.x, 0, p3.z);
    this.activeVehicle = null;
  }

  onMouseDelta(dx, dy) {
    const sens = this.binoculars ? 0.0018 : 0.0042;
    this.camYaw -= dx * sens;
    const isEyeCam = this.cameraMode === 'first' || Boolean(this.seatedBench);
    const minPitch = isEyeCam ? -0.58 : 0.04;
    const maxPitch = isEyeCam ? 0.72 : 1.08;
    this.camPitch = Math.max(minPitch, Math.min(maxPitch, this.camPitch + dy * sens));
  }

  onWheel(deltaY) {
    if (this.cameraMode !== 'third' || this.seatedBench) return;
    this.camDist = Math.max(4.0, Math.min(18.0, this.camDist + deltaY * 0.01));
  }

  update(dt, elapsed, canMove = true, { isTimeTrial = false } = {}) {
    const forwardIn =
      (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
      (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0) +
      this.touchMove.y;
    const rightIn =
      (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
      (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0) +
      this.touchMove.x;
    const sprintHeld = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchSprint;

    if (this.keys.has('KeyQ')) this.camYaw += 2.0 * dt;
    if (this.boostTimer > 0) this.boostTimer = Math.max(0, this.boostTimer - dt);

    const p2dBefore = to2D(this.pos.x, this.pos.z);
    const inRoom = this.interiors?.active;
    const surface = inRoom ? 'concrete' : isPavedSurface(p2dBefore.x, p2dBefore.y);
    const ud = this.avatar.userData;

    if (this.attendance?.seat) {
      this.attendance.update(dt);
      return { surface, pos2D: p2dBefore };
    }

    // Seated on Plaza Bench: settle at eye level, keep full camera look, stand on any movement!
    if (this.seatedBench) {
      if (this.audio) this.audio.setVehicleHum(0);
      this.stamina = Math.min(this.charDef.maxStamina, this.stamina + this.charDef.staminaRegen * dt);
      if (canMove && (Math.abs(forwardIn) > 0.14 || Math.abs(rightIn) > 0.14 || this.keys.has('Space'))) {
        this.standUp(true);
      } else {
        this.speed = 0;
        this.avatar.visible = false;
        const eyeY = this.seatedBench.seatPos3D.y + 1.18;
        const targetPos = new THREE.Vector3(
          this.seatedBench.seatPos3D.x + Math.sin(this.seatedBench.facingYaw) * 0.18,
          eyeY,
          this.seatedBench.seatPos3D.z + Math.cos(this.seatedBench.facingYaw) * 0.18
        );
        this.camera.position.lerp(targetPos, Math.min(1, dt * 8));
        const lookDist = 20;
        const lx = targetPos.x + Math.sin(this.camYaw) * Math.cos(this.camPitch) * lookDist;
        const ly = eyeY - Math.sin(this.camPitch) * lookDist;
        const lz = targetPos.z + Math.cos(this.camYaw) * Math.cos(this.camPitch) * lookDist;
        this.camera.lookAt(lx, ly, lz);

        const targetFov = this.binoculars ? 26 : 62;
        this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 8);
        this.camera.updateProjectionMatrix();
        return { surface: 'plaza', pos2D: to2D(this.pos.x, this.pos.z) };
      }
    }

    if (this.activeVehicle && canMove) {
      const v = this.activeVehicle;
      const boostMult = this.boostTimer > 0 ? 1.35 : 1.0;
      const targetAccel = forwardIn * v.accel * boostMult;
      if (Math.abs(forwardIn) > 0.05) {
        v.speed += targetAccel * dt;
      } else {
        v.speed *= Math.max(0, 1 - 4.2 * dt);
        if (Math.abs(v.speed) < 0.15) v.speed = 0;
      }
      const maxSpd = v.maxSpeed * boostMult * (surface === 'grass' ? 0.85 : 1.0);
      v.speed = Math.max(-maxSpd * 0.45, Math.min(maxSpd, v.speed));

      if (Math.abs(v.speed) > 0.35) {
        const dirSign = v.speed >= 0 ? 1 : -1;
        v.heading -= rightIn * v.turnRate * dirSign * Math.min(1, Math.abs(v.speed) / 6.0) * dt;
      }

      const nextX = v.pos.x + Math.sin(v.heading) * v.speed * dt;
      const nextZ = v.pos.z + Math.cos(v.heading) * v.speed * dt;
      const next2D = to2D(nextX, nextZ);
      const vRadius2D = v.type === 'golfcart' ? 4.4 : 2.6;
      let resolved = resolveMovement2D(next2D.x, next2D.y, vRadius2D, 0, false);
      let res3D = to3D(resolved.x, resolved.y, 0);

      if (Math.hypot(res3D.x - nextX, res3D.z - nextZ) > 0.12) v.speed *= 0.4;
      v.pos.set(res3D.x, 0, res3D.z);
      // Apply solid collision against moving ambient Miami traffic cars & parked drivable vehicles,
      // then re-clamp against static walls so a car can NEVER push a vehicle through a building wall!
      this._resolveDynamicVehicleCollisions(v.pos, v.type === 'golfcart' ? 1.45 : 0.85, v);
      const afterVeh2D = to2D(v.pos.x, v.pos.z);
      resolved = resolveMovement2D(afterVeh2D.x, afterVeh2D.y, vRadius2D, 0, false);
      res3D = to3D(resolved.x, resolved.y, 0);
      v.pos.set(res3D.x, 0, res3D.z);
      v.mesh.position.copy(v.pos);
      v.mesh.rotation.y = v.heading;

      for (const w of v.mesh.userData.wheels) w.rotation.x += v.speed * dt * 2.5;
      if (v.mesh.userData.beacon) v.mesh.userData.beacon.rotation.y = elapsed * 6.0;

      this.pos.copy(v.pos);
      this.heading = v.heading;
      this.speed = Math.abs(v.speed);
      this.avatar.position.set(
        v.pos.x + Math.sin(v.heading) * v.mesh.userData.seatZ,
        v.mesh.userData.seatY,
        v.pos.z + Math.cos(v.heading) * v.mesh.userData.seatZ
      );
      this.avatar.rotation.y = v.heading;

      // Realistic skeletal driving / scooter posture (or procedural fallback while GLB loads)
      if (this.skinnedAvatar) {
        this.skinnedAvatar.controller.setTimeScale(1.0);
        this.skinnedAvatar.controller.play(v.type === 'golfcart' ? 'drive' : 'idle', { fadeDuration: 0.25 });
        this.skinnedAvatar.controller.update(dt, 4.0);
        if (v.type === 'golfcart') {
          this.avatar.position.y = v.mesh.userData.seatY - 0.14;
        }
      } else if (v.type === 'golfcart') {
        ud.leftLeg.rotation.x = -1.35;
        ud.rightLeg.rotation.x = -1.35;
        ud.leftKnee.rotation.x = 1.35;
        ud.rightKnee.rotation.x = 1.35;
        ud.leftArm.rotation.x = -0.95;
        ud.rightArm.rotation.x = -0.95;
        ud.leftElbow.rotation.x = -0.35;
        ud.rightElbow.rotation.x = -0.35;
        ud.torsoGrp.rotation.x = 0.06;
      } else {
        ud.leftLeg.rotation.x = -0.15;
        ud.rightLeg.rotation.x = 0.15;
        ud.leftKnee.rotation.x = 0.2;
        ud.rightKnee.rotation.x = 0.15;
        ud.leftArm.rotation.x = -1.05;
        ud.rightArm.rotation.x = -1.05;
        ud.leftElbow.rotation.x = -0.25;
        ud.rightElbow.rotation.x = -0.25;
        ud.torsoGrp.rotation.x = 0.16;
      }

      if (!this.isPointerDragging && Math.abs(v.speed) > 2.0) {
        let diff = v.heading - this.camYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.camYaw += diff * Math.min(1, dt * 3.2);
      }

      if (this.audio) this.audio.setVehicleHum(Math.abs(v.speed) / v.maxSpeed);
    } else {
      if (this.audio) this.audio.setVehicleHum(0);

      let moveX = 0;
      let moveZ = 0;
      if (canMove && (Math.abs(forwardIn) > 0.05 || Math.abs(rightIn) > 0.05)) {
        const fwdX = Math.sin(this.camYaw);
        const fwdZ = Math.cos(this.camYaw);
        const rgtX = -Math.cos(this.camYaw);
        const rgtZ = Math.sin(this.camYaw);
        moveX = fwdX * forwardIn + rgtX * rightIn;
        moveZ = fwdZ * forwardIn + rgtZ * rightIn;
        const mLen = Math.hypot(moveX, moveZ);
        if (mLen > 0.01) { moveX /= mLen; moveZ /= mLen; }
      }

      const isMoving = Math.hypot(moveX, moveZ) > 0.05;
      const canSprint = sprintHeld && this.stamina > 2 && isMoving;
      if (canSprint && this.boostTimer <= 0) {
        this.stamina = Math.max(0, this.stamina - this.charDef.staminaDrain * dt);
      } else {
        this.stamina = Math.min(this.charDef.maxStamina, this.stamina + this.charDef.staminaRegen * dt);
      }

      let curSpeed = this.charDef.baseSpeed;
      // Comfortable strolling speed for looking around between classes; full speed when sprinting or racing!
      if (!isTimeTrial && !canSprint && this.boostTimer <= 0) curSpeed *= 0.68;
      if (canSprint) curSpeed *= this.charDef.sprintMult;
      if (this.boostTimer > 0) curSpeed *= 1.38;
      if (surface === 'grass') curSpeed *= this.charDef.grassPenalty;
      if (inRoom) curSpeed = canSprint ? 4.15 : 2.55;
      if (this.binoculars) curSpeed *= 0.45;

      if (isMoving) {
        this.speed += (curSpeed - this.speed) * Math.min(1, dt * 12);
        const desiredHeading = Math.atan2(moveX, moveZ);
        let diff = desiredHeading - this.heading;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.heading += diff * Math.min(1, dt * 14);
      } else {
        this.speed *= Math.max(0, 1 - dt * 14);
      }

      if (!inRoom && canMove && this.keys.has('Space') && this.onGround) {
        this.velY = 8.4; // Crisp 1.68m jump — clears raised palm planters, stages, benches & car hoods!
        this.onGround = false;
      }

      const nextX = this.pos.x + moveX * this.speed * dt;
      const nextZ = this.pos.z + moveZ * this.speed * dt;
      if (inRoom) {
        this.interiors.move(dt,nextX,nextZ);
      } else {
        const p2d = to2D(nextX, nextZ);
        let resolved = resolveMovement2D(p2d.x, p2d.y, 2.6, this.pos.y, true);
        let res3D = to3D(resolved.x, resolved.y, this.pos.y);
        this.pos.set(res3D.x, this.pos.y, res3D.z);
        this._resolveDynamicVehicleCollisions(this.pos, 0.55, null);
        // Re-clamp against building & prop walls so a vehicle bump can NEVER push the player into a wall!
        const afterDyn2D = to2D(this.pos.x, this.pos.z);
        resolved = resolveMovement2D(afterDyn2D.x, afterDyn2D.y, 2.6, this.pos.y, true);
        res3D = to3D(resolved.x, resolved.y, this.pos.y);
        this.pos.set(res3D.x, this.pos.y, res3D.z);

        // Vertical physics with 3D jumpable platforms (palm planters, steps, benches, fountain rim, stages, cars!)
        const supportY = getSupportHeight2D(resolved.x, resolved.y, 2.6, this.pos.y);
        if (this.onGround) {
          if (supportY < this.pos.y - 0.05) {
            // Walked off a raised ledge or planter — fall smoothly!
            this.onGround = false;
            this.velY = 0;
          } else if (supportY > this.pos.y) {
            // Smoothly step up low stairs / amphitheater ledges
            this.pos.y += Math.min(supportY - this.pos.y, dt * 8.5);
          } else {
            this.pos.y = supportY;
          }
        }
        if (!this.onGround) {
          this.velY -= 21.0 * dt;
          this.pos.y += this.velY * dt;
          if (this.pos.y <= supportY && this.velY <= 0) {
            this.pos.y = supportY;
            this.velY = 0;
            this.onGround = true;
          }
        }
      }

      this.avatar.position.copy(this.pos);
      this.avatar.rotation.y = this.heading;

      // Realistic SkinnedMesh Skeletal AnimationMixer (smooth Idle / Walk / Jog / Run cross-fading!)
      if (this.skinnedAvatar) {
        const ctrl = this.skinnedAvatar.controller;
        if (this.speed > 0.55 && this.onGround) {
          if (this.speed > 13.8) {
            ctrl.play('run', { fadeDuration: 0.22 });
            ctrl.setTimeScale(Math.max(0.85, Math.min(1.45, this.speed / 17.0)));
          } else if (this.speed > 10.6) {
            ctrl.play('jog', { fadeDuration: 0.24 });
            ctrl.setTimeScale(Math.max(0.85, Math.min(1.3, this.speed / 11.8)));
          } else {
            ctrl.play('walk', { fadeDuration: 0.25 });
            ctrl.setTimeScale(Math.max(0.75, Math.min(1.35, this.speed / 7.8)));
          }
          this.stridePhase += dt * (7.2 + Math.min(1, this.speed / 22) * 5.2);
          this.footstepTimer -= dt;
          if (this.footstepTimer <= 0) {
            this.footstepTimer = Math.max(0.24, 0.46 - this.speed * 0.008);
            if (this.audio) this.audio.playFootstep(surface);
          }
        } else if (!this.onGround) {
          ctrl.play('jog', { fadeDuration: 0.18 });
          ctrl.setTimeScale(0.45);
        } else {
          ctrl.play('idle', { fadeDuration: 0.32 });
          ctrl.setTimeScale(1.0);
        }
        ctrl.update(dt, 4.0);
      } else if (this.speed > 0.6 && this.onGround) {
        const sprintRatio = Math.min(1, this.speed / 22);
        const cadence = 7.8 + sprintRatio * 5.8;
        this.stridePhase += dt * cadence;

        const s = Math.sin(this.stridePhase);
        const c = Math.cos(this.stridePhase);

        // Hip swing + natural knee bend on recovery swing!
        ud.leftLeg.rotation.x = s * (0.68 + sprintRatio * 0.25);
        ud.rightLeg.rotation.x = -s * (0.68 + sprintRatio * 0.25);
        ud.leftKnee.rotation.x = Math.max(0.05, -c * 0.72 + 0.28);
        ud.rightKnee.rotation.x = Math.max(0.05, c * 0.72 + 0.28);

        // Athletic pumping arms with natural elbow bend!
        ud.leftArm.rotation.x = -s * (0.65 + sprintRatio * 0.25);
        ud.rightArm.rotation.x = s * (0.65 + sprintRatio * 0.25);
        ud.leftElbow.rotation.x = -(0.55 + sprintRatio * 0.65 + Math.max(0, -s) * 0.35);
        ud.rightElbow.rotation.x = -(0.55 + sprintRatio * 0.65 + Math.max(0, s) * 0.35);

        // Forward athletic lean + shoulder twist + subtle bounce
        ud.torsoGrp.rotation.x = 0.08 + sprintRatio * 0.16;
        ud.torsoGrp.rotation.y = s * 0.12;
        ud.bodyRoot.position.y = 0.92 + Math.abs(s) * 0.08;

        this.footstepTimer -= dt;
        if (this.footstepTimer <= 0) {
          this.footstepTimer = Math.max(0.22, 0.44 - this.speed * 0.008);
          if (this.audio) this.audio.playFootstep(surface);
        }
      } else {
        // Natural relaxed idle breathing stance!
        const breathe = Math.sin(elapsed * 2.4);
        ud.leftLeg.rotation.x *= 0.82;
        ud.rightLeg.rotation.x *= 0.82;
        ud.leftKnee.rotation.x = ud.leftKnee.rotation.x * 0.82 + 0.04 * 0.18;
        ud.rightKnee.rotation.x = ud.rightKnee.rotation.x * 0.82 + 0.04 * 0.18;
        ud.leftArm.rotation.x *= 0.82;
        ud.rightArm.rotation.x *= 0.82;
        ud.leftElbow.rotation.x = ud.leftElbow.rotation.x * 0.82 - 0.12 * 0.18;
        ud.rightElbow.rotation.x = ud.rightElbow.rotation.x * 0.82 - 0.12 * 0.18;
        ud.torsoGrp.rotation.x *= 0.85;
        ud.torsoGrp.rotation.y *= 0.85;
        ud.bodyRoot.position.y = 0.92 + breathe * 0.015;
        ud.headGrp.rotation.y = Math.sin(elapsed * 0.9) * 0.08;
      }
    }

    this.boostRing.position.set(this.pos.x, 0.14, this.pos.z);
    this.boostRing.material.opacity = this.boostTimer > 0 ? 0.68 + Math.sin(elapsed * 12) * 0.2 : 0.0;
    this.boostRing.rotation.z = elapsed * 4.0;

    if (this.goalBeacon.visible) {
      this.goalBeacon.rotation.y = elapsed * 0.8;
      this.guideArrow.position.set(this.pos.x, this.pos.y + (this.activeVehicle ? 3.4 : 2.85) + Math.sin(elapsed * 5) * 0.18, this.pos.z);
      this.guideArrow.lookAt(this.goalBeacon.position.x, this.guideArrow.position.y, this.goalBeacon.position.z);
    }

    const targetFov = this.binoculars ? 26 : (this.boostTimer > 0 ? 74 : 64);
    this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 8);
    this.camera.updateProjectionMatrix();

    if (this.cameraMode === 'first' || this.binoculars) {
      this.avatar.visible = false;
      const eyeY = this.pos.y + 1.66 + (this.speed > 1 && !this.activeVehicle ? Math.sin(this.stridePhase * 2) * 0.05 : 0);
      this.camera.position.set(this.pos.x, eyeY, this.pos.z);
      const lookDist = 20;
      const lx = this.pos.x + Math.sin(this.camYaw) * Math.cos(this.camPitch) * lookDist;
      const ly = eyeY - Math.sin(this.camPitch) * lookDist;
      const lz = this.pos.z + Math.cos(this.camYaw) * Math.cos(this.camPitch) * lookDist;
      this.camera.lookAt(lx, ly, lz);
    } else if (inRoom) {
      this.interiors.camera();
    } else {
      this.avatar.visible = true;
      const focusY = this.pos.y + (this.activeVehicle ? 1.72 : 1.55);
      const indoors = inGym(this.pos.x, this.pos.z, 1);
      const atEntry = Math.abs(this.pos.x - gymCenter.x) < 7 &&
        Math.abs(this.pos.z - gymCenter.z - 18) < 7;
      const dist = this.activeVehicle ? this.camDist * 1.15 : (indoors || atEntry) ? Math.min(this.camDist, 4.5) : this.camDist;
      const horiz = Math.cos(this.camPitch) * dist;
      const vert = Math.sin(this.camPitch) * dist;
      const rawCamX = this.pos.x - Math.sin(this.camYaw) * horiz;
      const rawCamZ = this.pos.z - Math.cos(this.camYaw) * horiz;
      // Pull camera forward if a building wall or stage sits behind the player (never clip inside walls!)
      const clipped = clipCameraRayXZ(this.pos.x, this.pos.z, rawCamX, rawCamZ, 2.8);
      const camX = clipped.x;
      const camZ = clipped.z;
      let camY = Math.max(1.2, focusY + vert);
      if (indoors || atEntry || inGym(camX, camZ, 2)) {
        // Stay below the entrance lintel when the boom crosses the door.
        const nearDoor = Math.abs(this.pos.x - gymCenter.x) < 6 &&
          Math.max(camZ, this.pos.z) > gymCenter.z + 15 &&
          Math.min(camZ, this.pos.z) < gymCenter.z + 23;
        camY = Math.min(nearDoor ? 2.79 : 7.15, Math.max(this.pos.y + .6, camY));
      }

      if (clipped.hit || (atEntry && this.camera.position.y > 3.2)) {
        // Snap immediately when pulled in by a wall so fast orbiting never sweeps through glazing
        this.camera.position.set(camX, camY, camZ);
      } else {
        this.camera.position.lerp(new THREE.Vector3(camX, camY, camZ), Math.min(1, dt * 14));
      }
      this.camera.lookAt(
        this.pos.x + Math.sin(this.camYaw) * 2.5,
        focusY + 0.15,
        this.pos.z + Math.cos(this.camYaw) * 2.5
      );
    }

    return { surface, pos2D: to2D(this.pos.x, this.pos.z) };
  }
}
