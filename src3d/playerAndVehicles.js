// Anatomically Sculpted Vice City Humanoid Characters (No Blocky Boxes!),
// Jointed Elbows & Knees, Sculpted Hairstyles, Miami Clothing, 3rd/1st-Person Camera,
// Drivable Campus Golf Carts & Vice Neon E-Scooters, & Time-Trial Beacons.
import * as THREE from 'three';
import {
  inGym, gymCenter, to3D, to2D, resolveMovement2D, getBaseGroundHeight2D, getSupportHeight2D, getCeilingHeight2D, PLAYER_HEAD_HEIGHT, clipCameraRayXZ, isPavedSurface,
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

function createCartDecalTexture(label = 'MDC FACILITIES', stripeHex = 0x0ea5e9) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 128);
  const accent = '#' + (stripeHex & 0xffffff).toString(16).padStart(6, '0');
  ctx.fillStyle = accent;
  ctx.fillRect(0, 14, 512, 22);
  ctx.fillStyle = '#0f2747';
  ctx.fillRect(0, 36, 512, 6);
  ctx.font = '900 32px Arial, sans-serif';
  ctx.fillStyle = '#0f2747';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const short = /safety/i.test(label) ? 'MDC PUBLIC SAFETY' : /shuttle/i.test(label) ? 'KENDALL SHUTTLE' : 'MDC FACILITIES';
  ctx.fillText(short, 256, 78);
  ctx.font = '700 18px Arial, sans-serif';
  ctx.fillStyle = '#475569';
  ctx.fillText('KENDALL CAMPUS · FLEET UNIT', 256, 108);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function buildGolfCartMesh(colorHex, stripeHex, atmosphere, label = 'MDC Facilities') {
  const grp = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.28, metalness: 0.26 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: stripeHex, roughness: 0.35, metalness: 0.2 });
  const darkTrimMat = new THREE.MeshStandardMaterial({ color: 0x1c222b, roughness: 0.82, metalness: 0.15 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x15181e, roughness: 0.92 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0xd9cdb8, roughness: 0.72 });
  const seatPipingMat = new THREE.MeshStandardMaterial({ color: 0x2a3342, roughness: 0.78 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x262e3a, metalness: 0.72, roughness: 0.28 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xdbe3ec, metalness: 0.88, roughness: 0.16 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xcbe8f8, transparent: true, opacity: 0.36, roughness: 0.08, metalness: 0.4, side: THREE.DoubleSide,
  });

  // 1. Low steel chassis frame + black ribbed floorboard + side rocker steps
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.16, 2.74), darkTrimMat);
  chassis.position.set(0, 0.36, 0);
  chassis.castShadow = true;
  grp.add(chassis);

  const floorboard = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.06, 1.05), rubberMat);
  floorboard.position.set(0, 0.45, 0.28);
  floorboard.receiveShadow = true;
  grp.add(floorboard);

  // Wraparound front & rear tubular black/chrome bumpers
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.15, 0.18), darkTrimMat);
  frontBumper.position.set(0, 0.42, 1.46);
  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.14, 0.14), darkTrimMat);
  rearBumper.position.set(0, 0.44, -1.46);
  grp.add(frontBumper, rearBumper);

  // 2. Sculpted sloped front hood cowl + fender arches + grille slats
  const hoodLower = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.44, 0.92), bodyMat);
  hoodLower.position.set(0, 0.68, 0.98);
  hoodLower.castShadow = true;
  hoodLower.receiveShadow = true;
  grp.add(hoodLower);

  const hoodTop = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.16, 0.86), bodyMat);
  hoodTop.position.set(0, 0.96, 0.94);
  hoodTop.rotation.x = 0.14;
  hoodTop.castShadow = true;
  grp.add(hoodTop);

  // Front accent racing stripe & dark radiator grille inset
  const frontStripe = new THREE.Mesh(new THREE.BoxGeometry(1.51, 0.11, 0.95), stripeMat);
  frontStripe.position.set(0, 0.72, 0.98);
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.28, 0.06), darkTrimMat);
  grille.position.set(0, 0.66, 1.43);
  grp.add(frontStripe, grille);
  for (let g = -2; g <= 2; g++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.022, 0.08), chromeMat);
    slat.position.set(0, 0.66 + g * 0.052, 1.44);
    grp.add(slat);
  }

  // Molded wheel-arch fender flares (front & rear)
  [[-0.74, 0.95], [0.74, 0.95], [-0.74, -0.95], [0.74, -0.95]].forEach(([fx, fz]) => {
    const fender = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.22, 12, 1, true, 0, Math.PI), darkTrimMat);
    fender.rotation.z = Math.PI / 2;
    fender.rotation.y = Math.PI / 2;
    fender.position.set(fx, 0.36, fz);
    grp.add(fender);
  });

  // Side lower body skirts with crisp MDC Facilities / Public Safety decals
  // Placed cleanly in the mid-body span (z = -0.52..+0.52) completely clear of front & rear wheel-arch fenders!
  const decalMat = new THREE.MeshStandardMaterial({ map: createCartDecalTexture(label, stripeHex), roughness: 0.38 });
  for (const side of [-1, 1]) {
    const sidePanel = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.38, 1.12), bodyMat);
    sidePanel.position.set(side * 0.72, 0.62, 0.0);
    sidePanel.castShadow = true;
    grp.add(sidePanel);
    const decal = new THREE.Mesh(new THREE.PlaneGeometry(1.04, 0.26), decalMat);
    decal.position.set(side * 0.755, 0.64, 0.0);
    decal.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    grp.add(decal);
  }

  // 3. Cockpit: Dashboard + Digital Display + Tilted Spoked Steering Wheel + Bolstered Bench Seat
  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.36, 0.36), darkTrimMat);
  dash.position.set(0, 0.96, 0.62);
  dash.rotation.x = -0.22;
  grp.add(dash);

  const speedo = new THREE.Mesh(
    new THREE.PlaneGeometry(0.24, 0.11),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  speedo.position.set(0, 1.07, 0.44);
  speedo.rotation.x = -0.4;
  grp.add(speedo);

  const steerCol = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 0.62, 10), metalMat);
  steerCol.position.set(-0.26, 1.18, 0.44);
  steerCol.rotation.x = 0.52;
  grp.add(steerCol);
  const wheelGrp = new THREE.Group();
  wheelGrp.position.set(-0.26, 1.4, 0.28);
  wheelGrp.rotation.x = 0.52;
  const wheelRing = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.022, 8, 18), rubberMat);
  const wheelHub = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.03, 10), metalMat);
  wheelHub.rotation.x = Math.PI / 2;
  wheelGrp.add(wheelRing, wheelHub);
  for (let sp = 0; sp < 3; sp++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.16, 0.018), metalMat);
    spoke.rotation.z = (sp * Math.PI * 2) / 3;
    spoke.position.set(-Math.sin(spoke.rotation.z) * 0.08, Math.cos(spoke.rotation.z) * 0.08, 0);
    wheelGrp.add(spoke);
  }
  grp.add(wheelGrp);

  // Under-seat battery box + sculpted rounded bench cushion + backrest + side hip armrests
  const seatBox = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.44, 0.72), bodyMat);
  seatBox.position.set(0, 0.66, -0.18);
  const seatCushion = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.18, 0.68), seatMat);
  seatCushion.position.set(0, 0.96, -0.16);
  seatCushion.receiveShadow = true;
  const seatBack = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.52, 0.16), seatMat);
  seatBack.position.set(0, 1.32, -0.48);
  seatBack.rotation.x = -0.12;
  const seatTrim = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.06, 0.18), seatPipingMat);
  seatTrim.position.set(0, 1.56, -0.51);
  grp.add(seatBox, seatCushion, seatBack, seatTrim);

  for (const side of [-1, 1]) {
    const hipRail = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.022, 6, 12, Math.PI), metalMat);
    hipRail.position.set(side * 0.69, 1.06, -0.18);
    hipRail.rotation.y = Math.PI / 2;
    grp.add(hipRail);
  }

  // 4. Rear Utility Cargo Bed with hinged tailgate & safety cone
  const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.08, 0.84), darkTrimMat);
  bedFloor.position.set(0, 0.88, -0.98);
  grp.add(bedFloor);
  for (const side of [-1, 1]) {
    const bedWall = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.28, 0.84), darkTrimMat);
    bedWall.position.set(side * 0.66, 1.04, -0.98);
    grp.add(bedWall);
  }
  const tailgate = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.28, 0.06), darkTrimMat);
  tailgate.position.set(0, 1.04, -1.39);
  grp.add(tailgate);

  // Cute safety cone riding in the back cargo bed
  const coneMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5 });
  const coneBase = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.03, 0.26), coneMat);
  coneBase.position.set(0.34, 0.94, -1.02);
  const coneBody = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.42, 10), coneMat);
  coneBody.position.set(0.34, 1.15, -1.02);
  grp.add(coneBase, coneBody);

  // 5. Roof Canopy + Angled Pillars + Framed Split Windshield + Amber Strobe Beacon
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.1, 2.48), bodyMat);
  roof.position.set(0, 2.26, -0.04);
  roof.castShadow = true;
  const roofRim = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.055, 2.52), stripeMat);
  roofRim.position.set(0, 2.24, -0.04);
  grp.add(roof, roofRim);

  // Front angled A-pillars & sturdy rear pillars
  for (const side of [-1, 1]) {
    const frontStrut = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 1.32, 8), metalMat);
    frontStrut.position.set(side * 0.67, 1.62, 0.82);
    frontStrut.rotation.x = -0.14;
    const rearStrut = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.038, 1.36, 8), metalMat);
    rearStrut.position.set(side * 0.67, 1.6, -1.1);
    grp.add(frontStrut, rearStrut);
  }

  // Tinted folding acrylic windshield + center seam + black trim frame
  const shield = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.92, 0.035), glassMat);
  shield.position.set(0, 1.62, 0.83);
  shield.rotation.x = -0.14;
  const shieldSeam = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.03, 0.045), darkTrimMat);
  shieldSeam.position.set(0, 1.62, 0.83);
  shieldSeam.rotation.x = -0.14;
  grp.add(shield, shieldSeam);

  // Roof amber strobe beacon on chrome pedestal
  const beaconBase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.06, 12), chromeMat);
  beaconBase.position.set(0, 2.34, -0.02);
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 1.4, transparent: true, opacity: 0.9, roughness: 0.15,
  });
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.1, 0.18, 12), beaconMat);
  beacon.position.set(0, 2.45, -0.02);
  grp.add(beaconBase, beacon);

  // 6. Dual Recessed Headlights + Amber Turn Lenses + Red Tail Clusters
  const headMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfffbeb, emissiveIntensity: 1.2, roughness: 0.1 });
  const amberMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 0.8, roughness: 0.2 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 1.2, roughness: 0.2 });
  if (atmosphere) {
    atmosphere.registerLamp(headMat);
    atmosphere.registerLamp(tailMat);
  }
  [-0.5, 0.5].forEach((lx) => {
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.15, 0.06), darkTrimMat);
    bezel.position.set(lx, 0.74, 1.43);
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.04, 12), headMat);
    hl.rotation.x = Math.PI / 2;
    hl.position.set(lx, 0.74, 1.46);
    const turn = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.04), amberMat);
    turn.position.set(lx + Math.sign(lx) * 0.11, 0.74, 1.45);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.06), tailMat);
    tl.position.set(lx, 0.72, -1.42);
    grp.add(bezel, hl, turn, tl);
  });

  // 7. Detailed 20-Segment Tires + Recessed Silver Alloy Rims + Center Lug Caps!
  const wheels = [];
  const tireGeo = new THREE.CylinderGeometry(0.31, 0.31, 0.22, 20);
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.23, 14);
  rimGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.245, 10);
  hubGeo.rotateZ(Math.PI / 2);
  [[-0.75, 0.95], [0.75, 0.95], [-0.75, -0.95], [0.75, -0.95]].forEach(([wx, wz]) => {
    const wGrp = new THREE.Group();
    wGrp.position.set(wx, 0.31, wz);
    const tire = new THREE.Mesh(tireGeo, rubberMat);
    tire.castShadow = true;
    const rim = new THREE.Mesh(rimGeo, chromeMat);
    const hub = new THREE.Mesh(hubGeo, darkTrimMat);
    wGrp.add(tire, rim, hub);
    grp.add(wGrp);
    wheels.push(wGrp);
  });

  grp.userData = { wheels, beacon, seatY: 0.56, seatZ: -0.14 };
  return grp;
}

function buildScooterMesh(colorHex, stripeHex, atmosphere) {
  const grp = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.3, metalness: 0.55 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x181d25, roughness: 0.78, metalness: 0.25 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xdbe3ec, metalness: 0.85, roughness: 0.2 });
  const neonMat = new THREE.MeshStandardMaterial({ color: stripeHex, emissive: stripeHex, emissiveIntensity: 1.5 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 1.3 });
  if (atmosphere) {
    atmosphere.registerNeonMaterial(neonMat);
    atmosphere.registerLamp(tailMat);
  }
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x11141a, roughness: 0.92 });

  // Contoured aluminum deck + grip tape pad + sleek LED side trim strips
  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.085, 1.24), frameMat);
  deck.position.y = 0.2;
  deck.castShadow = true;
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.016, 1.06), darkMat);
  grip.position.set(0, 0.248, -0.02);
  grp.add(deck, grip);

  for (const side of [-1, 1]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.032, 0.96), neonMat);
    strip.position.set(side * 0.165, 0.19, 0);
    grp.add(strip);
  }

  // Curved rear fender + red taillight
  const rearFender = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.12, 12, 1, true, 0, Math.PI * 0.7), frameMat);
  rearFender.rotation.z = Math.PI / 2;
  rearFender.rotation.y = Math.PI / 2;
  rearFender.position.set(0, 0.16, -0.58);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.04, 0.04), tailMat);
  tail.position.set(0, 0.25, -0.76);
  grp.add(rearFender, tail);

  // Angled neck joint + tapered stem + folding clamp + cockpit LCD + rubber grips & headlamp
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, 0.26), darkMat);
  neck.position.set(0, 0.26, 0.56);
  neck.rotation.x = -0.55;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.044, 1.18, 10), frameMat);
  stem.position.set(0, 0.84, 0.54);
  stem.rotation.x = -0.18;
  const clamp = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.09, 10), chromeMat);
  clamp.position.set(0, 0.42, 0.61);
  clamp.rotation.x = -0.18;
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.62, 10), darkMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 1.4, 0.43);
  const lcd = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.05, 0.07), darkMat);
  lcd.position.set(0, 1.42, 0.45);
  const headlamp = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.08, 10), neonMat);
  headlamp.rotation.x = Math.PI / 2;
  headlamp.position.set(0, 1.33, 0.51);
  grp.add(neck, stem, clamp, bar, lcd, headlamp);

  for (const side of [-1, 1]) {
    const gripHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.15, 10), tireMat);
    gripHandle.rotation.z = Math.PI / 2;
    gripHandle.position.set(side * 0.26, 1.4, 0.43);
    grp.add(gripHandle);
  }

  // Pneumatic wheels with silver hub motors
  const tireGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.095, 16);
  tireGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.085, 0.085, 0.105, 12);
  hubGeo.rotateZ(Math.PI / 2);
  const wheels = [];
  for (const wz of [0.64, -0.58]) {
    const wGrp = new THREE.Group();
    wGrp.position.set(0, 0.16, wz);
    wGrp.add(new THREE.Mesh(tireGeo, tireMat), new THREE.Mesh(hubGeo, chromeMat));
    grp.add(wGrp);
    wheels.push(wGrp);
  }

  grp.userData = { wheels, seatY: 0.26, seatZ: -0.08 };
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
    this.camPitch = 0.14;
    this.camDist = 5.0;
    this._effectiveCamDist = 5.0;
    this.binoculars = false;
    this.isPointerDragging = false;

    // Bench sitting & held cafecito state
    this.seatedBench = null;
    this.preSitCameraMode = 'third';
    this.preSitCamPitch = 0.16;
    this.benchElapsed = 0;
    this._lastLookDragAt = -99;
    this._benchDriftBlend = 0;
    this.onAutoStand = null;
    this.heldDrink = null;
    this.fpDrinkMesh = null;
    this._drinkStyle = null;
    this._drinkLabel = '';
    this._drinkSips = 0;
    this._sipAnim = 0;
    this._autoSipTimer = 11;
    this._finishDrinkPending = false;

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
      const groundY = getBaseGroundHeight2D(v.pos[0], v.pos[1]);
      const p = to3D(v.pos[0], v.pos[1], groundY);
      const mesh = v.type === 'golfcart'
        ? buildGolfCartMesh(v.color, v.stripe, this.atmosphere, v.label)
        : buildScooterMesh(v.color, v.stripe, this.atmosphere);
      mesh.position.set(p.x, groundY, p.z);
      mesh.rotation.y = v.heading;
      this.scene.add(mesh);

      this.vehicles.push({
        ...v,
        mesh,
        pos: new THREE.Vector3(p.x, groundY, p.z),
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

  setBookstoreGear(gear) {
    this.bookstoreGear = gear;
    if (!this.avatar) return;
    if (campusCharacters.ready && this._mountRealisticAvatar()) return;
    const old = this.avatar;
    this.avatar = buildCharacterMesh({...this.charDef, ...gear});
    this.avatar.position.copy(old.position);
    this.avatar.rotation.copy(old.rotation);
    this.avatar.visible = old.visible;
    this.scene.remove(old);
    this.scene.add(this.avatar);
    this._attachHeldDrinkToAvatar();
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

    this.avatar = buildCharacterMesh({...this.charDef, ...this.bookstoreGear});
    this.avatar.position.copy(this.pos);
    this.avatar.rotation.y = this.heading;
    this.scene.add(this.avatar);
    this._attachHeldDrinkToAvatar();
  }

  _mountRealisticAvatar() {
    const c = {...this.charDef, ...this.bookstoreGear};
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
    this._attachHeldDrinkToAvatar();
    return true;
  }

  _createCupMesh(style = 'cafecito', scale = 1.0) {
    const grp = new THREE.Group();
    const isStarbucks = style === 'starbucks';
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xfaf7f2, roughness: 0.42 });
    const coffeeMat = new THREE.MeshStandardMaterial({ color: 0x3c1e0c, roughness: 0.22 });
    const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.72 });
    const lidMat = new THREE.MeshStandardMaterial({ color: 0x181c22, roughness: 0.4 });
    const steamMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.34, depthWrite: false });

    const cupH = isStarbucks ? 0.145 : 0.092;
    const rTop = isStarbucks ? 0.044 : 0.036;
    const rBot = isStarbucks ? 0.031 : 0.025;
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, cupH, 12), whiteMat);
    cup.position.y = cupH * 0.5;
    grp.add(cup);

    if (isStarbucks) {
      const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(rTop * 0.94, rBot * 1.08, cupH * 0.44, 12), sleeveMat);
      sleeve.position.y = cupH * 0.48;
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(rTop * 1.08, rTop * 1.05, 0.018, 12), lidMat);
      lid.position.y = cupH + 0.008;
      grp.add(sleeve, lid);
    } else {
      // Classic tiny white Miami Cuban cafecito cup with rich dark espresso espuma on top!
      const rim = new THREE.Mesh(new THREE.TorusGeometry(rTop, 0.004, 6, 12), whiteMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = cupH;
      const espresso = new THREE.Mesh(new THREE.CircleGeometry(rTop * 0.9, 12), coffeeMat);
      espresso.rotation.x = -Math.PI / 2;
      espresso.position.y = cupH - 0.008;
      grp.add(rim, espresso);
    }

    // 3 delicate animated rising steam wisps
    const puffs = [];
    const puffGeo = new THREE.SphereGeometry(0.014, 6, 6);
    for (let i = 0; i < 3; i++) {
      const pf = new THREE.Mesh(puffGeo, steamMat.clone());
      pf.position.set(0, cupH + 0.02 + i * 0.025, 0);
      grp.add(pf);
      puffs.push({ mesh: pf, phase: i * 2.1, baseY: cupH + 0.018 });
    }
    grp.scale.setScalar(scale);
    grp.userData = { puffs };
    return grp;
  }

  _attachHeldDrinkToAvatar() {
    if (this.heldDrink?.parent) this.heldDrink.parent.remove(this.heldDrink);
    if (!this._drinkStyle || this._drinkSips <= 0) {
      this.heldDrink = null;
      if (this.fpDrinkMesh) this.fpDrinkMesh.visible = false;
      return;
    }
    const cup = this._createCupMesh(this._drinkStyle, 1.08);
    if (this.skinnedAvatar?.bones?.rightHand) {
      cup.position.set(0.01, 0.06, 0.03);
      cup.rotation.set(-Math.PI * 0.42, 0, 0.15);
      this.skinnedAvatar.bones.rightHand.add(cup);
    } else if (this.avatar?.userData?.rightArm) {
      cup.position.set(0, -0.52, 0.06);
      this.avatar.userData.rightArm.add(cup);
    } else {
      return;
    }
    this.heldDrink = cup;
    if (this.fpDrinkMesh?.parent) this.fpDrinkMesh.parent.remove(this.fpDrinkMesh);
    const fpCup = this._createCupMesh(this._drinkStyle, 1.15);
    fpCup.position.set(0.24, -0.24, -0.46);
    fpCup.rotation.set(0.08, -0.28, 0.06);
    fpCup.visible = false;
    this.camera.add(fpCup);
    this.fpDrinkMesh = fpCup;
  }

  giveDrink(style = 'cafecito', label = 'Cuban Cafecito') {
    this._drinkStyle = style;
    this._drinkLabel = label;
    this._drinkSips = 8;
    this._sipAnim = 0.9;
    this._autoSipTimer = 11;
    this._finishDrinkPending = false;
    this._attachHeldDrinkToAvatar();
    return { style, label, sipsLeft: this._drinkSips };
  }

  hasDrink() {
    return Boolean(this._drinkStyle && this._drinkSips > 0);
  }

  sipDrink() {
    if (!this.hasDrink()) return null;
    this._sipAnim = 1.35;
    this._autoSipTimer = 13;
    this._drinkSips = Math.max(0, this._drinkSips - 1);
    const label = this._drinkLabel;
    const finished = this._drinkSips <= 0;
    if (finished) this._finishDrinkPending = true;
    return { label, sipsLeft: this._drinkSips, finished };
  }

  _updateHeldDrink(dt, elapsed, showFpCup) {
    if (this._sipAnim > 0) {
      this._sipAnim = Math.max(0, this._sipAnim - dt);
      if (this._sipAnim === 0 && this._finishDrinkPending) {
        this._finishDrinkPending = false;
        this._drinkStyle = null;
        this._attachHeldDrinkToAvatar();
        return;
      }
    }
    if (!this.heldDrink && !this.fpDrinkMesh) return;

    // Gentle auto-sip every ~13s when casually strolling or relaxing on a bench
    if (this.hasDrink() && !this.activeVehicle && (this.seatedBench || this.speed < 3.0)) {
      this._autoSipTimer -= dt;
      if (this._autoSipTimer <= 0 && this._sipAnim <= 0) {
        this._sipAnim = 1.25;
        this._autoSipTimer = 13 + Math.random() * 6;
      }
    }

    const sipLift = this._sipAnim > 0 ? Math.sin(Math.min(1, this._sipAnim / 1.3) * Math.PI) : 0;
    const animateSteam = (cup) => {
      if (!cup?.userData?.puffs) return;
      for (const pf of cup.userData.puffs) {
        const life = (elapsed * 0.72 + pf.phase) % 1.0;
        pf.mesh.position.set(
          Math.sin(elapsed * 2.4 + pf.phase) * 0.012 * life,
          pf.baseY + life * 0.095,
          Math.cos(elapsed * 2.1 + pf.phase) * 0.01 * life
        );
        pf.mesh.scale.setScalar(0.55 + life * 1.1);
        pf.mesh.material.opacity = Math.sin(life * Math.PI) * 0.36;
      }
    };

    if (this.heldDrink) {
      this.heldDrink.visible = !this.activeVehicle && this.avatar.visible;
      if (this.heldDrink.visible) animateSteam(this.heldDrink);
    }
    if (this.fpDrinkMesh) {
      this.fpDrinkMesh.visible = Boolean(showFpCup && !this.binoculars && !this.activeVehicle);
      if (this.fpDrinkMesh.visible) {
        const bob = Math.sin(elapsed * 1.8) * 0.005;
        this.fpDrinkMesh.position.set(
          0.24 - sipLift * 0.14,
          -0.24 + bob + sipLift * 0.13,
          -0.46 + sipLift * 0.14
        );
        this.fpDrinkMesh.rotation.set(0.08 + sipLift * 0.36, -0.28 + sipLift * 0.22, 0.06 + sipLift * 0.18);
        animateSteam(this.fpDrinkMesh);
      }
    }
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
    this.benchElapsed = 0;
    this._benchDriftBlend = 0;
    this._lastLookDragAt = -99;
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
    const resolved = resolveMovement2D(exit2D[0], exit2D[1], 1.5);
    const exit3D = to3D(resolved.x, resolved.y, getBaseGroundHeight2D(resolved.x, resolved.y));
    this.pos.set(exit3D.x, exit3D.y, exit3D.z);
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
    const resolved = resolveMovement2D(p2.x, p2.y, 1.6);
    const p3 = to3D(resolved.x, resolved.y, getBaseGroundHeight2D(resolved.x, resolved.y));
    this.pos.set(p3.x, p3.y, p3.z);
    this.activeVehicle = null;
  }

  onMouseDelta(dx, dy) {
    const sens = this.binoculars ? 0.0018 : 0.0042;
    this.camYaw -= dx * sens;
    const isEyeCam = this.cameraMode === 'first' || Boolean(this.seatedBench);
    const minPitch = isEyeCam ? -0.58 : 0.04;
    const maxPitch = isEyeCam ? 0.72 : 1.08;
    this.camPitch = Math.max(minPitch, Math.min(maxPitch, this.camPitch + dy * sens));
    if (this.seatedBench) this._lastLookDragAt = this.benchElapsed;
  }

  onWheel(deltaY) {
    if (this.cameraMode !== 'third' || this.seatedBench) return;
    this.camDist = Math.max(3.4, Math.min(18.0, this.camDist + deltaY * 0.01));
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

    // Seated on any Scenic Campus Bench: slow, cozy cinematic camera drift + steaming cafecito view!
    if (this.seatedBench) {
      if (this.audio) this.audio.setVehicleHum(0);
      this.stamina = Math.min(this.charDef.maxStamina, this.stamina + this.charDef.staminaRegen * dt);
      if (canMove && (Math.abs(forwardIn) > 0.14 || Math.abs(rightIn) > 0.14 || this.keys.has('Space'))) {
        this.standUp(true);
      } else {
        this.speed = 0;
        this.avatar.visible = false;
        this.benchElapsed += dt;
        const idleSinceDrag = this.benchElapsed - this._lastLookDragAt;
        const wantDrift = !this.binoculars && idleSinceDrag > 3.5 ? 1 : 0;
        this._benchDriftBlend += (wantDrift - this._benchDriftBlend) * Math.min(1, dt * 1.4);

        const driftYaw = Math.sin(this.benchElapsed * 0.21) * 0.15 * this._benchDriftBlend;
        const driftPitch = Math.sin(this.benchElapsed * 0.16) * 0.025 * this._benchDriftBlend;
        const swaySide = Math.sin(this.benchElapsed * 0.18) * 0.09 * this._benchDriftBlend;

        const eyeY = this.seatedBench.seatPos3D.y + 1.18 + Math.sin(this.benchElapsed * 0.35) * 0.015 * this._benchDriftBlend;
        const faceYaw = this.seatedBench.facingYaw;
        const targetPos = new THREE.Vector3(
          this.seatedBench.seatPos3D.x + Math.sin(faceYaw) * 0.18 + Math.cos(faceYaw) * swaySide,
          eyeY,
          this.seatedBench.seatPos3D.z + Math.cos(faceYaw) * 0.18 - Math.sin(faceYaw) * swaySide
        );
        this.camera.position.lerp(targetPos, Math.min(1, dt * 6));
        const viewYaw = this.camYaw + driftYaw;
        const viewPitch = this.camPitch + driftPitch;
        const lookDist = 20;
        const lx = targetPos.x + Math.sin(viewYaw) * Math.cos(viewPitch) * lookDist;
        const ly = eyeY - Math.sin(viewPitch) * lookDist;
        const lz = targetPos.z + Math.cos(viewYaw) * Math.cos(viewPitch) * lookDist;
        this.camera.lookAt(lx, ly, lz);

        const targetFov = this.binoculars ? 26 : 58;
        this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 4);
        this.camera.updateProjectionMatrix();
        this._updateHeldDrink(dt, elapsed, true);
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
      const vRadius2D = v.type === 'golfcart' ? 2.6 : 1.6;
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
      // Unlimited sprinting in Between Classes exploration; competitive stamina preserved in Time Trials!
      const canSprint = isTimeTrial
        ? (sprintHeld && this.stamina > 2 && isMoving)
        : (sprintHeld && isMoving);
      if (isTimeTrial) {
        if (canSprint && this.boostTimer <= 0) {
          this.stamina = Math.max(0, this.stamina - this.charDef.staminaDrain * dt);
        } else {
          this.stamina = Math.min(this.charDef.maxStamina, this.stamina + this.charDef.staminaRegen * dt);
        }
      } else {
        this.stamina = this.charDef.maxStamina;
        this.boostTimer = 0;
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
        const cur2d = to2D(this.pos.x, this.pos.z);
        const ceilNow = getCeilingHeight2D(cur2d.x, cur2d.y, 1.5, this.pos.y);
        if (ceilNow - this.pos.y > PLAYER_HEAD_HEIGHT + 0.08) {
          this.velY = 8.4; // Crisp 1.68m jump — clears raised palm planters, stages, benches & car hoods!
          this.onGround = false;
        }
      }

      const nextX = this.pos.x + moveX * this.speed * dt;
      const nextZ = this.pos.z + moveZ * this.speed * dt;
      if (inRoom) {
        this.interiors.move(dt,nextX,nextZ);
      } else {
        const p2d = to2D(nextX, nextZ);
        let resolved = resolveMovement2D(p2d.x, p2d.y, 1.5, this.pos.y, true);
        let res3D = to3D(resolved.x, resolved.y, this.pos.y);
        this.pos.set(res3D.x, this.pos.y, res3D.z);
        this._resolveDynamicVehicleCollisions(this.pos, 0.55, null);
        // Re-clamp against building, prop & 3D slab walls so a vehicle bump can NEVER push the player into a wall!
        const afterDyn2D = to2D(this.pos.x, this.pos.z);
        resolved = resolveMovement2D(afterDyn2D.x, afterDyn2D.y, 1.5, this.pos.y, true);
        res3D = to3D(resolved.x, resolved.y, this.pos.y);
        this.pos.set(res3D.x, this.pos.y, res3D.z);

        // Vertical physics with 3D jumpable platforms & true overhead ceiling/soffit headroom clamping!
        const supportY = getSupportHeight2D(resolved.x, resolved.y, 1.5, this.pos.y);
        const ceilingY = getCeilingHeight2D(resolved.x, resolved.y, 1.5, this.pos.y);
        const maxFeetY = Number.isFinite(ceilingY) ? Math.max(supportY, ceilingY - PLAYER_HEAD_HEIGHT) : Infinity;

        if (this.onGround) {
          if (supportY < this.pos.y - 0.05) {
            // Walked off a raised ledge, ramp, or skybridge — fall smoothly!
            this.onGround = false;
            this.velY = 0;
          } else if (supportY > this.pos.y) {
            // Smoothly step up low stairs / ramps / amphitheater ledges (never past an overhead ceiling!)
            this.pos.y += Math.min(supportY - this.pos.y, dt * 8.5);
          } else {
            this.pos.y = supportY;
          }
        }
        if (!this.onGround) {
          this.velY -= 21.0 * dt;
          this.pos.y += this.velY * dt;
          if (this.pos.y > maxFeetY) {
            // Head bonked cleanly off an overhead ceiling, doorway lintel, skybridge, or canopy!
            this.pos.y = maxFeetY;
            if (this.velY > 0) this.velY = 0;
          }
          if (this.pos.y <= supportY && this.velY <= 0) {
            this.pos.y = supportY;
            this.velY = 0;
            this.onGround = true;
          }
        } else if (this.pos.y > maxFeetY) {
          this.pos.y = maxFeetY;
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
      const focusY = this.pos.y + (this.activeVehicle ? 1.72 : 1.56);
      const indoors = inGym(this.pos.x, this.pos.z, 1);
      const atEntry = Math.abs(this.pos.x - gymCenter.x) < 7 &&
        Math.abs(this.pos.z - gymCenter.z - 18) < 7;
      const targetDist = this.activeVehicle
        ? Math.max(this.camDist * 1.35, 7.8)
        : isTimeTrial
          ? Math.max(this.camDist, 7.2)
          : (indoors || atEntry)
            ? Math.min(this.camDist, 4.4)
            : this.camDist;
      this._effectiveCamDist += (targetDist - this._effectiveCamDist) * Math.min(1, dt * 6);
      const dist = this._effectiveCamDist;
      const horiz = Math.cos(this.camPitch) * dist;
      const vert = Math.sin(this.camPitch) * dist;
      const rawCamX = this.pos.x - Math.sin(this.camYaw) * horiz;
      const rawCamZ = this.pos.z - Math.cos(this.camYaw) * horiz;
      // Pull camera forward if a building wall or stage sits behind the player (never clip inside walls!)
      const clipped = clipCameraRayXZ(this.pos.x, this.pos.z, rawCamX, rawCamZ, 1.6);
      const camX = clipped.x;
      const camZ = clipped.z;
      let camY = Math.max(1.2, focusY + vert);
      // Keep 3rd-person camera cleanly beneath any overhead breezeway, skybridge, pavilion, or canopy slab!
      const cam2D = to2D(camX, camZ);
      const camCeil = getCeilingHeight2D(cam2D.x, cam2D.y, 0.4, Math.max(0, this.pos.y));
      if (Number.isFinite(camCeil) && camY > camCeil - 0.28) {
        camY = Math.max(this.pos.y + 0.65, camCeil - 0.28);
      }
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

    this._updateHeldDrink(dt, elapsed, this.cameraMode === 'first' && !inRoom);
    return { surface, pos2D: to2D(this.pos.x, this.pos.z) };
  }
}
