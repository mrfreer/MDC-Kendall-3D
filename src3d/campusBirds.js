// Sculpted 3D South Florida Bird Species for MDC Kendall Campus
// 6 authentic species: White Ibis, Muscovy Duck, Monk Parakeet, Great Blue Heron,
// Northern Mockingbird, and Laughing Gull.
// Preserves `userData.leftWing`, `userData.rightWing`, and `userData.headPivot` contracts.
import * as THREE from 'three';

// Build a tapered curved tube along a 3D curve (used for decurved beaks & graceful S-necks)
function makeTaperedTubeGeometry(curve, segments, rStart, rEnd, radialSegments = 8) {
  const geo = new THREE.TubeGeometry(curve, segments, 1.0, radialSegments, false);
  const pos = geo.attributes.position;
  const ringVerts = radialSegments + 1;
  const center = new THREE.Vector3();
  const v = new THREE.Vector3();
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    curve.getPointAt(t, center);
    const radius = THREE.MathUtils.lerp(rStart, rEnd, t);
    for (let j = 0; j < ringVerts; j++) {
      const idx = i * ringVerts + j;
      v.fromBufferAttribute(pos, idx);
      v.sub(center).multiplyScalar(radius).add(center);
      pos.setXYZ(idx, v.x, v.y, v.z);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

// Build an anatomical teardrop bird body via LatheGeometry rotated onto the +Z forward axis
function makeTorsoGeometry(points2D, radialSegments = 14) {
  const pts = points2D.map(([r, z]) => new THREE.Vector2(r, z));
  const geo = new THREE.LatheGeometry(pts, radialSegments);
  geo.rotateX(Math.PI / 2); // Lathe +Y -> +Z (forward)
  geo.computeVertexNormals();
  return geo;
}

// Build a tapered swept bird wing panel with realistic cambered airfoil profile
function makeCamberedWingGeometry(innerSpan, outerSpan, rootChord, midChord, tipChord, sweepBack, dihedral, side) {
  // side: -1 for left wing (-X), +1 for right wing (+X)
  const x0 = 0;
  const x1 = side * innerSpan;
  const x2 = side * (innerSpan + outerSpan);
  const y0 = 0;
  const y1 = dihedral * 0.55;
  const y2 = dihedral;

  const shapePts = [
    // Leading edge: root -> wrist -> tip
    [x0, y0 + 0.025, rootChord * 0.45],
    [x1, y1 + 0.028, midChord * 0.48 - sweepBack * 0.18],
    [x2, y2 + 0.012, tipChord * 0.32 - sweepBack],
    // Trailing edge: tip -> wrist -> root
    [x2, y2 - 0.008, -tipChord * 0.68 - sweepBack],
    [x1, y1 - 0.014, -midChord * 0.52 - sweepBack * 0.25],
    [x0, y0 - 0.014, -rootChord * 0.55],
  ];

  // Build thin cambered 3D airfoil slab (top + bottom surfaces)
  const positions = [];
  const pushTri = (a, b, c) => {
    positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  };
  const top = shapePts;
  const bot = shapePts.map(([x, y, z], idx) => [x, y - (idx === 2 || idx === 3 ? 0.012 : 0.028), z]);

  if (side > 0) {
    // Top surface
    pushTri(top[0], top[5], top[1]);
    pushTri(top[1], top[5], top[4]);
    pushTri(top[1], top[4], top[2]);
    pushTri(top[2], top[4], top[3]);
    // Bottom surface
    pushTri(bot[0], bot[1], bot[5]);
    pushTri(bot[1], bot[4], bot[5]);
    pushTri(bot[1], bot[2], bot[4]);
    pushTri(bot[2], bot[3], bot[4]);
  } else {
    // Mirror winding for left wing
    pushTri(top[0], top[1], top[5]);
    pushTri(top[1], top[4], top[5]);
    pushTri(top[1], top[2], top[4]);
    pushTri(top[2], top[3], top[4]);
    pushTri(bot[0], bot[5], bot[1]);
    pushTri(bot[1], bot[5], bot[4]);
    pushTri(bot[1], bot[4], bot[2]);
    pushTri(bot[2], bot[4], bot[3]);
  }

  // Edge strips so wing is solid from any viewing angle
  for (let i = 0; i < 6; i++) {
    const n = (i + 1) % 6;
    if (side > 0) {
      pushTri(top[i], top[n], bot[i]);
      pushTri(top[n], bot[n], bot[i]);
    } else {
      pushTri(top[i], bot[i], top[n]);
      pushTri(top[n], bot[i], bot[n]);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

function addWadingLeg(parent, x, hipY, kneeY, mat, upperFeatherMat = null, toeScale = 1.0) {
  const legGrp = new THREE.Group();
  legGrp.position.set(x, 0, 0);

  if (upperFeatherMat) {
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.024, (hipY - kneeY) * 0.55, 7), upperFeatherMat);
    thigh.position.set(0, hipY - (hipY - kneeY) * 0.28, -0.01);
    thigh.rotation.x = -0.18;
    legGrp.add(thigh);
  }

  // Tibia (angled slightly backward to ankle joint)
  const tibiaLen = hipY - kneeY;
  const tibia = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.015, tibiaLen, 6), mat);
  tibia.position.set(0, kneeY + tibiaLen * 0.5, -0.02);
  tibia.rotation.x = -0.16;
  legGrp.add(tibia);

  // Subtle ankle joint knuckle
  const joint = new THREE.Mesh(new THREE.SphereGeometry(0.019, 6, 6), mat);
  joint.position.set(0, kneeY, -0.042);
  legGrp.add(joint);

  // Tarsus (angled slightly forward down to toes)
  const tarsus = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.013, kneeY, 6), mat);
  tarsus.position.set(0, kneeY * 0.5, -0.018);
  tarsus.rotation.x = 0.09;
  legGrp.add(tarsus);

  // 3 forward splayed toes + 1 rear hallux grounded cleanly at y = 0.012
  const toeLen = 0.11 * toeScale;
  [-0.42, 0, 0.42].forEach((ang) => {
    const toe = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.006, toeLen, 5), mat);
    toe.rotation.x = Math.PI / 2;
    toe.rotation.z = -ang;
    toe.position.set(Math.sin(ang) * toeLen * 0.48, 0.01, 0.005 + Math.cos(ang) * toeLen * 0.48);
    legGrp.add(toe);
  });
  const hindToe = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.006, toeLen * 0.55, 5), mat);
  hindToe.rotation.x = Math.PI / 2;
  hindToe.position.set(0, 0.01, -0.032 * toeScale);
  legGrp.add(hindToe);

  parent.add(legGrp);
  return legGrp;
}

// ============================================================================
// 1. AMERICAN WHITE IBIS (Eudocimus albus)
// Sculpted ivory torso, folded wings with black primary tips, graceful S-neck,
// coral-pink facial mask, true decurved coral bill, articulated wading legs.
// ============================================================================
function buildWhiteIbis() {
  const grp = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf4f1e8, roughness: 0.88, metalness: 0.0 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xe9e4d7, roughness: 0.9, metalness: 0.0 });
  const blackTipMat = new THREE.MeshStandardMaterial({ color: 0x161c24, roughness: 0.68 });
  const coralMat = new THREE.MeshStandardMaterial({ color: 0xe2586a, roughness: 0.58 });
  const beakTipMat = new THREE.MeshStandardMaterial({ color: 0x3b2428, roughness: 0.48 });
  const eyeIrisMat = new THREE.MeshStandardMaterial({ color: 0x60a5fa, roughness: 0.25 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.12 });

  // Sculpted teardrop torso along Z
  const torsoGeo = makeTorsoGeometry([
    [0.01, -0.34],
    [0.08, -0.28],
    [0.16, -0.16],
    [0.21, -0.02],
    [0.20, 0.14],
    [0.14, 0.26],
    [0.06, 0.33],
    [0.01, 0.35],
  ], 14);
  const body = new THREE.Mesh(torsoGeo, whiteMat);
  body.scale.set(0.88, 0.84, 1.04);
  body.position.set(0, 0.62, 0.0);
  body.rotation.x = -0.14;
  body.castShadow = true;
  grp.add(body);

  // Layered folded wings hugging flanks + signature black primary tips at rear!
  [-1, 1].forEach((side) => {
    const wing = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), creamMat);
    wing.scale.set(0.42, 0.68, 1.48);
    wing.position.set(side * 0.135, 0.64, -0.05);
    wing.rotation.set(-0.18, side * -0.08, side * 0.12);
    wing.castShadow = true;
    grp.add(wing);

    const blackTip = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.18, 7), blackTipMat);
    blackTip.rotation.x = -Math.PI * 0.56;
    blackTip.scale.set(0.65, 1.0, 0.45);
    blackTip.position.set(side * 0.065, 0.56, -0.35);
    grp.add(blackTip);
  });

  // Neat fanned tail under black primary tips
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.032, 0.18), whiteMat);
  tail.position.set(0, 0.54, -0.36);
  tail.rotation.x = -0.22;
  grp.add(tail);

  // Pivoted neck + head + decurved coral bill (for vignette sandwich-tracking & campus pecking!)
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.72, 0.22);
  grp.add(headPivot);

  const neckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.03, -0.02),
    new THREE.Vector3(0, 0.10, 0.09),
    new THREE.Vector3(0, 0.24, 0.08),
    new THREE.Vector3(0, 0.34, 0.14),
  ]);
  const neck = new THREE.Mesh(makeTaperedTubeGeometry(neckCurve, 12, 0.072, 0.048, 8), whiteMat);
  neck.castShadow = true;
  headPivot.add(neck);

  // Oval sculpted head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.092, 10, 8), whiteMat);
  head.scale.set(0.82, 0.92, 1.18);
  head.position.set(0, 0.36, 0.17);
  headPivot.add(head);

  // Coral-pink bare lore/face skin around bill base
  const faceMask = new THREE.Mesh(new THREE.SphereGeometry(0.064, 8, 8), coralMat);
  faceMask.scale.set(0.84, 0.76, 1.12);
  faceMask.position.set(0, 0.35, 0.235);
  headPivot.add(faceMask);

  // Pale sky-blue eyes with crisp dark pupils (authentic adult White Ibis!)
  [-0.056, 0.056].forEach((ex) => {
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.017, 7, 7), eyeIrisMat);
    iris.position.set(ex, 0.375, 0.225);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.010, 6, 6), pupilMat);
    pupil.position.set(ex * 1.1, 0.375, 0.236);
    headPivot.add(iris, pupil);
  });

  // Signature LONG DECURED CORAL-PINK BILL!
  const billCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0, 0.348, 0.26),
    new THREE.Vector3(0, 0.338, 0.45),
    new THREE.Vector3(0, 0.195, 0.56)
  );
  const bill = new THREE.Mesh(makeTaperedTubeGeometry(billCurve, 12, 0.028, 0.008, 7), coralMat);
  headPivot.add(bill);

  // Darkened tip at end of decurved bill
  const billTip = new THREE.Mesh(new THREE.ConeGeometry(0.009, 0.045, 6), beakTipMat);
  billTip.position.set(0, 0.18, 0.57);
  billTip.rotation.x = Math.PI * 0.78;
  headPivot.add(billTip);

  // Articulated pink wading legs grounded at y = 0 (authentic ~2ft / 0.62m Miami White Ibis height!)
  addWadingLeg(grp, -0.075, 0.52, 0.27, coralMat, whiteMat, 1.0);
  addWadingLeg(grp, 0.075, 0.52, 0.27, coralMat, whiteMat, 1.0);

  grp.scale.setScalar(0.58);
  grp.userData = { leftWing: null, rightWing: null, headPivot };
  return grp;
}

// ============================================================================
// 2. MUSCOVY DUCK (Cairina moschata)
// Boat-shaped white & iridescent dark-emerald plumage, bumpy red caruncles,
// broad flat duck bill, fanned tail, orange webbed feet.
// ============================================================================
function buildMuscovyDuck() {
  const grp = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.78 });
  const glossyDarkMat = new THREE.MeshStandardMaterial({ color: 0x162920, roughness: 0.42, metalness: 0.22 });
  const caruncleMat = new THREE.MeshStandardMaterial({ color: 0xc81e1e, roughness: 0.38 });
  const billMat = new THREE.MeshStandardMaterial({ color: 0xe6b89c, roughness: 0.52 });
  const billTipMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.45 });
  const footMat = new THREE.MeshStandardMaterial({ color: 0xea7a1c, roughness: 0.65 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0b0f19, roughness: 0.12 });

  // Broad, plump boat-shaped duck torso
  const torsoGeo = makeTorsoGeometry([
    [0.02, -0.44],
    [0.13, -0.35],
    [0.24, -0.18],
    [0.28, 0.02],
    [0.26, 0.20],
    [0.18, 0.35],
    [0.07, 0.43],
    [0.01, 0.45],
  ], 14);
  const body = new THREE.Mesh(torsoGeo, whiteMat);
  body.scale.set(0.95, 0.72, 1.04);
  body.position.set(0, 0.30, -0.02);
  body.castShadow = true;
  grp.add(body);

  // Glossy dark green-black saddle & sculpted folded wings with white wing patch
  const saddle = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 10), glossyDarkMat);
  saddle.scale.set(0.96, 0.52, 1.38);
  saddle.position.set(0, 0.38, -0.08);
  grp.add(saddle);

  [-1, 1].forEach((side) => {
    const foldedWing = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), glossyDarkMat);
    foldedWing.scale.set(0.45, 0.56, 1.48);
    foldedWing.position.set(side * 0.20, 0.33, -0.08);
    foldedWing.rotation.y = side * -0.12;
    grp.add(foldedWing);

    const speculum = new THREE.Mesh(new THREE.SphereGeometry(0.10, 8, 6), whiteMat);
    speculum.scale.set(0.35, 0.55, 1.15);
    speculum.position.set(side * 0.25, 0.34, 0.02);
    grp.add(speculum);
  });

  // Broad flat duck tail
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.30, 6), glossyDarkMat);
  tail.rotation.x = -Math.PI * 0.47;
  tail.scale.set(1.15, 1.0, 0.24);
  tail.position.set(0, 0.34, -0.52);
  grp.add(tail);

  // Thick curved duck neck + slightly crested head
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.38, 0.26);
  grp.add(headPivot);

  const neckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.02, -0.02),
    new THREE.Vector3(0, 0.09, 0.06),
    new THREE.Vector3(0, 0.21, 0.09),
  ]);
  const neck = new THREE.Mesh(makeTaperedTubeGeometry(neckCurve, 10, 0.105, 0.078, 9), whiteMat);
  headPivot.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), whiteMat);
  head.scale.set(0.86, 0.88, 1.18);
  head.position.set(0, 0.25, 0.13);
  headPivot.add(head);

  // Subtle dark crest feathers on crown
  const crest = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 6), glossyDarkMat);
  crest.scale.set(0.65, 0.52, 1.35);
  crest.position.set(0, 0.33, 0.10);
  headPivot.add(crest);

  // Iconic bumpy crimson-red facial caruncles (clustered warty mask around bill & eyes!)
  const caruncleOffsets = [
    [0, 0.265, 0.245, 0.042],
    [-0.052, 0.26, 0.215, 0.036],
    [0.052, 0.26, 0.215, 0.036],
    [-0.066, 0.25, 0.175, 0.028],
    [0.066, 0.25, 0.175, 0.028],
    [0, 0.292, 0.215, 0.030],
    [-0.032, 0.235, 0.235, 0.025],
    [0.032, 0.235, 0.235, 0.025],
  ];
  for (const [cx, cy, cz, cr] of caruncleOffsets) {
    const bump = new THREE.Mesh(new THREE.SphereGeometry(cr, 7, 6), caruncleMat);
    bump.position.set(cx, cy, cz);
    headPivot.add(bump);
  }

  // Glossy dark eyes
  [-0.072, 0.072].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.017, 7, 6), eyeMat);
    eye.position.set(ex, 0.27, 0.185);
    headPivot.add(eye);
  });

  // Broad flat duck bill with dark hooked nail tip
  const bill = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.058, 0.16, 8), billMat);
  bill.rotation.x = Math.PI / 2;
  bill.scale.set(1.25, 1.0, 0.56);
  bill.position.set(0, 0.232, 0.31);
  headPivot.add(bill);

  const billTip = new THREE.Mesh(new THREE.SphereGeometry(0.032, 7, 6), billTipMat);
  billTip.scale.set(1.2, 0.55, 0.8);
  billTip.position.set(0, 0.228, 0.39);
  headPivot.add(billTip);

  // Sturdy orange legs + webbed duck feet grounded cleanly at y = 0
  [-0.11, 0.11].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, 0.16, 6), footMat);
    leg.position.set(lx, 0.09, -0.02);
    const webFoot = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.14, 4), footMat);
    webFoot.rotation.x = Math.PI / 2;
    webFoot.rotation.y = Math.PI / 4;
    webFoot.scale.set(1.1, 1.0, 0.16);
    webFoot.position.set(lx, 0.012, 0.04);
    grp.add(leg, webFoot);
  });

  grp.userData = { leftWing: null, rightWing: null, headPivot };
  return grp;
}

// ============================================================================
// 3. MONK PARAKEET (Myiopsitta monachus — "Miami Quaker Parrot")
// Vibrant lime-emerald plumage, dove-gray face & scalloped chest bib,
// cobalt-blue flight tips, curved pale parrot beak, long graduated tail.
// ============================================================================
function buildMonkParakeet() {
  const grp = new THREE.Group();
  const emeraldMat = new THREE.MeshStandardMaterial({ color: 0x34d349, roughness: 0.58 });
  const limeMat = new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.62 });
  const grayBibMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.72 });
  const cobaltMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.54 });
  const beakMat = new THREE.MeshStandardMaterial({ color: 0xf3d8a3, roughness: 0.45 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.15 });
  const footMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.75 });

  // Sleek upright parrot torso
  const torsoGeo = makeTorsoGeometry([
    [0.01, -0.22],
    [0.09, -0.15],
    [0.14, -0.02],
    [0.14, 0.11],
    [0.10, 0.20],
    [0.02, 0.24],
  ], 12);
  const body = new THREE.Mesh(torsoGeo, emeraldMat);
  body.position.set(0, 0.28, 0);
  body.rotation.x = -0.68; // Upright perched posture
  grp.add(body);

  // Authentic dove-gray scalloped chest bib & cheeks
  const bib = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), grayBibMat);
  bib.scale.set(0.88, 1.05, 0.72);
  bib.position.set(0, 0.34, 0.085);
  grp.add(bib);

  // Warm chartreuse lower belly
  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), limeMat);
  belly.scale.set(0.86, 0.92, 0.78);
  belly.position.set(0, 0.22, 0.06);
  grp.add(belly);

  // Parrot head + pale gray forehead/cheeks
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.102, 10, 8), emeraldMat);
  head.scale.set(0.92, 0.96, 1.05);
  head.position.set(0, 0.47, 0.09);
  grp.add(head);

  const face = new THREE.Mesh(new THREE.SphereGeometry(0.084, 8, 8), grayBibMat);
  face.scale.set(0.92, 0.85, 0.82);
  face.position.set(0, 0.46, 0.13);
  grp.add(face);

  // Dark eyes with pale eye-ring
  [-0.064, 0.064].forEach((ex) => {
    const ring = new THREE.Mesh(new THREE.SphereGeometry(0.021, 7, 6), grayBibMat);
    ring.position.set(ex, 0.485, 0.145);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 6), eyeMat);
    eye.position.set(ex * 1.08, 0.485, 0.153);
    grp.add(ring, eye);
  });

  // Sculpted hooked pale parrot beak (curved upper + lower mandible)
  const beakCurve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(0, 0.485, 0.185),
    new THREE.Vector3(0, 0.475, 0.26),
    new THREE.Vector3(0, 0.415, 0.245)
  );
  const upperBeak = new THREE.Mesh(makeTaperedTubeGeometry(beakCurve, 8, 0.036, 0.008, 7), beakMat);
  const lowerBeak = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), beakMat);
  lowerBeak.position.set(0, 0.44, 0.20);
  grp.add(upperBeak, lowerBeak);

  // Articulated flapping parrot wings (emerald coverts + cobalt-blue primaries!)
  const makeParakeetWing = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.11, 0.34, 0.01);
    const inner = new THREE.Mesh(makeCamberedWingGeometry(0.16, 0.12, 0.20, 0.18, 0.08, 0.12, 0.02, side), emeraldMat);
    const tip = new THREE.Mesh(makeCamberedWingGeometry(0.04, 0.15, 0.14, 0.12, 0.05, 0.14, 0.01, side), cobaltMat);
    tip.position.set(side * 0.15, 0.01, -0.04);
    pivot.add(inner, tip);
    // Tuck slightly when perched, animates open when fluttering
    pivot.rotation.z = side * -0.95;
    grp.add(pivot);
    return pivot;
  };
  const leftWing = makeParakeetWing(-1);
  const rightWing = makeParakeetWing(1);

  // Long graduated turquoise-emerald tail feathers
  const tailMain = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.48, 6), emeraldMat);
  tailMain.rotation.x = -Math.PI * 0.78;
  tailMain.scale.set(1.0, 1.0, 0.32);
  tailMain.position.set(0, 0.07, -0.22);
  const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.34, 6), cobaltMat);
  tailTip.rotation.x = -Math.PI * 0.78;
  tailTip.scale.set(0.85, 1.0, 0.25);
  tailTip.position.set(0, 0.01, -0.30);
  grp.add(tailMain, tailTip);

  // Little gripping gray feet
  [-0.048, 0.048].forEach((lx) => {
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.012, 0.10, 5), footMat);
    foot.position.set(lx, 0.09, 0.03);
    grp.add(foot);
  });

  grp.scale.setScalar(1.38);
  grp.userData = { leftWing, rightWing, headPivot: null };
  return grp;
}

// ============================================================================
// 4. GREAT BLUE HERON (Ardea herodias)
// Tall lakeside wader with slate-blue plumage, shaggy chest plumes, folded S-neck,
// white crown with trailing black crest plumes, yellow dagger bill, spreading wings.
// ============================================================================
function buildGreatBlueHeron() {
  const grp = new THREE.Group();
  const slateMat = new THREE.MeshStandardMaterial({ color: 0x62748a, roughness: 0.74 });
  const darkSlateMat = new THREE.MeshStandardMaterial({ color: 0x2b3648, roughness: 0.68 });
  const lightBreastMat = new THREE.MeshStandardMaterial({ color: 0xdbe3ec, roughness: 0.78 });
  const blackMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.55 });
  const daggerBillMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.42 });
  const legMat = new THREE.MeshStandardMaterial({ color: 0x3f473e, roughness: 0.72 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.2 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.1 });

  // Stately elongated slate-blue torso
  const torsoGeo = makeTorsoGeometry([
    [0.01, -0.44],
    [0.10, -0.34],
    [0.20, -0.16],
    [0.24, 0.04],
    [0.21, 0.22],
    [0.13, 0.35],
    [0.02, 0.41],
  ], 14);
  const body = new THREE.Mesh(torsoGeo, slateMat);
  body.scale.set(0.84, 0.96, 1.08);
  body.position.set(0, 0.96, 0.0);
  body.rotation.x = -0.38;
  body.castShadow = true;
  grp.add(body);

  // Cascading shaggy breast plumes
  for (let i = -1; i <= 1; i++) {
    const plume = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.30, 6), lightBreastMat);
    plume.rotation.x = Math.PI * 0.92;
    plume.position.set(i * 0.055, 0.95, 0.26 - Math.abs(i) * 0.02);
    grp.add(plume);
  }

  // Neat folded dark slate tail
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.26, 6), darkSlateMat);
  tail.rotation.x = -Math.PI * 0.62;
  tail.scale.set(1.0, 1.0, 0.35);
  tail.position.set(0, 0.76, -0.44);
  grp.add(tail);

  // Classic graceful heron S-neck
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 1.12, 0.22);
  grp.add(headPivot);

  const neckCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.04, 0.0),
    new THREE.Vector3(0, 0.14, 0.12),
    new THREE.Vector3(0, 0.34, 0.02),
    new THREE.Vector3(0, 0.52, 0.10),
  ]);
  const neck = new THREE.Mesh(makeTaperedTubeGeometry(neckCurve, 14, 0.072, 0.044, 8), lightBreastMat);
  neck.castShadow = true;
  headPivot.add(neck);

  // Sleek white crown + dark black brow stripe + two trailing black crest plumes!
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 8), lightBreastMat);
  head.scale.set(0.76, 0.80, 1.38);
  head.position.set(0, 0.55, 0.14);
  headPivot.add(head);

  const browStripe = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.032, 0.16), blackMat);
  browStripe.position.set(0, 0.585, 0.11);
  headPivot.add(browStripe);

  [-0.022, 0.022].forEach((px) => {
    const crestPlume = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.24, 5), blackMat);
    crestPlume.rotation.x = -Math.PI * 0.58;
    crestPlume.position.set(px, 0.57, -0.05);
    headPivot.add(crestPlume);
  });

  // Bright yellow eyes
  [-0.052, 0.052].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 6), eyeMat);
    eye.position.set(ex, 0.565, 0.185);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 6), pupilMat);
    pupil.position.set(ex * 1.1, 0.565, 0.194);
    headPivot.add(eye, pupil);
  });

  // Sharp golden-yellow dagger bill
  const bill = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.34, 7), daggerBillMat);
  bill.rotation.x = Math.PI * 0.52;
  bill.scale.set(0.75, 1.0, 0.9);
  bill.position.set(0, 0.545, 0.38);
  headPivot.add(bill);

  // Broad, cambered two-tone spreading wings (slate coverts + dark primaries)
  const makeHeronWing = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.18, 1.04, 0.02);
    const inner = new THREE.Mesh(makeCamberedWingGeometry(0.56, 0.06, 0.44, 0.40, 0.34, 0.12, 0.08, side), slateMat);
    const outer = new THREE.Mesh(makeCamberedWingGeometry(0.05, 0.52, 0.36, 0.30, 0.12, 0.26, -0.08, side), darkSlateMat);
    outer.position.set(side * 0.54, 0.07, -0.06);
    inner.castShadow = true;
    pivot.add(inner, outer);
    grp.add(pivot);
    return pivot;
  };
  const leftWing = makeHeronWing(-1);
  const rightWing = makeHeronWing(1);

  // Tall articulated wading legs grounded at y = 0
  addWadingLeg(grp, -0.095, 0.80, 0.42, legMat, slateMat, 1.25);
  addWadingLeg(grp, 0.095, 0.80, 0.42, legMat, slateMat, 1.25);

  grp.userData = { leftWing, rightWing, headPivot };
  return grp;
}

// ============================================================================
// 5. NORTHERN MOCKINGBIRD (Mimus polyglottos — Florida State Bird!)
// Slender ash-gray songbird, pale belly, flapping dark wings with bold white
// wing patches, long slender cocked tail with white outer feathers.
// ============================================================================
function buildMockingbird() {
  const grp = new THREE.Group();
  const grayMat = new THREE.MeshStandardMaterial({ color: 0x8e99a6, roughness: 0.72 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xeef2f6, roughness: 0.78 });
  const wingDarkMat = new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.68 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65 });
  const beakMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 });

  const torsoGeo = makeTorsoGeometry([
    [0.01, -0.22],
    [0.08, -0.15],
    [0.12, -0.02],
    [0.12, 0.10],
    [0.08, 0.19],
    [0.01, 0.23],
  ], 12);
  const body = new THREE.Mesh(torsoGeo, grayMat);
  body.scale.set(0.86, 0.84, 1.05);
  grp.add(body);

  const breast = new THREE.Mesh(new THREE.SphereGeometry(0.105, 8, 8), bellyMat);
  breast.scale.set(0.82, 0.72, 1.35);
  breast.position.set(0, -0.032, 0.03);
  grp.add(breast);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.082, 9, 8), grayMat);
  head.scale.set(0.86, 0.88, 1.12);
  head.position.set(0, 0.08, 0.22);
  grp.add(head);

  [-0.055, 0.055].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 6), beakMat);
    eye.position.set(ex, 0.095, 0.265);
    grp.add(eye);
  });

  const bill = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.11, 6), beakMat);
  bill.rotation.x = Math.PI * 0.54;
  bill.position.set(0, 0.072, 0.34);
  grp.add(bill);

  // Flapping songbird wings with signature bold WHITE wing-bars!
  const makeSongbirdWing = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.09, 0.035, 0.02);
    const wingMesh = new THREE.Mesh(makeCamberedWingGeometry(0.24, 0.26, 0.20, 0.20, 0.09, 0.12, 0.02, side), wingDarkMat);
    // Bold white flight patch visible mid-wing
    const patch = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.032, 0.08), whiteMat);
    patch.position.set(side * 0.24, 0.01, -0.05);
    pivot.add(wingMesh, patch);
    grp.add(pivot);
    return pivot;
  };
  const leftWing = makeSongbirdWing(-1);
  const rightWing = makeSongbirdWing(1);

  // Long expressive mockingbird tail with white outer feathers
  const tailCenter = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.018, 0.34), wingDarkMat);
  tailCenter.position.set(0, 0.035, -0.35);
  tailCenter.rotation.x = 0.12;
  grp.add(tailCenter);
  [-0.036, 0.036].forEach((tx) => {
    const outerFeather = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.016, 0.31), whiteMat);
    outerFeather.position.set(tx, 0.034, -0.34);
    outerFeather.rotation.set(0.12, tx * -1.4, 0);
    grp.add(outerFeather);
  });

  grp.scale.setScalar(1.22);
  grp.userData = { leftWing, rightWing, headPivot: null };
  return grp;
}

// ============================================================================
// 6. LAUGHING GULL (Leucophaeus atricilla)
// Sleek coastal gull: charcoal summer hood with white eye-rings, dark crimson
// bill, white neck/belly/tail, long angled slate-gray wings with black tips.
// ============================================================================
function buildLaughingGull() {
  const grp = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.68 });
  const hoodMat = new THREE.MeshStandardMaterial({ color: 0x1e242b, roughness: 0.65 });
  const mantleMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.68 });
  const wingTipMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.55 });
  const billMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.42 });

  // Aerodynamic gull fuselage
  const torsoGeo = makeTorsoGeometry([
    [0.01, -0.36],
    [0.09, -0.25],
    [0.16, -0.06],
    [0.17, 0.12],
    [0.12, 0.26],
    [0.03, 0.34],
  ], 12);
  const body = new THREE.Mesh(torsoGeo, whiteMat);
  body.scale.set(0.92, 0.80, 1.08);
  grp.add(body);

  // Slate mantle over upper back
  const mantle = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), mantleMat);
  mantle.scale.set(0.95, 0.45, 1.45);
  mantle.position.set(0, 0.075, -0.02);
  grp.add(mantle);

  // Dark charcoal breeding hood + crisp white eye-crescents
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.102, 10, 8), hoodMat);
  head.scale.set(0.86, 0.88, 1.15);
  head.position.set(0, 0.08, 0.34);
  grp.add(head);

  [-0.074, 0.074].forEach((ex) => {
    const arc = new THREE.Mesh(new THREE.SphereGeometry(0.019, 6, 6), whiteMat);
    arc.scale.set(0.5, 0.9, 1.2);
    arc.position.set(ex, 0.098, 0.37);
    grp.add(arc);
  });

  // Slightly drooping dark crimson gull bill
  const bill = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.18, 7), billMat);
  bill.rotation.x = Math.PI * 0.54;
  bill.position.set(0, 0.065, 0.50);
  grp.add(bill);

  // Clean fanned white tail
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.24, 5), whiteMat);
  tail.rotation.x = -Math.PI * 0.5;
  tail.scale.set(1.2, 1.0, 0.14);
  tail.position.set(0, 0.01, -0.42);
  grp.add(tail);

  // Classic angled gull wings: slate inner arm -> swept-back outer hand with black tips!
  const makeGullWing = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.12, 0.06, 0.04);
    const inner = new THREE.Mesh(makeCamberedWingGeometry(0.58, 0.05, 0.34, 0.28, 0.26, 0.04, 0.12, side), mantleMat);
    const outer = new THREE.Mesh(makeCamberedWingGeometry(0.05, 0.62, 0.26, 0.20, 0.06, 0.36, -0.14, side), wingTipMat);
    outer.position.set(side * 0.58, 0.11, -0.02);
    pivot.add(inner, outer);
    grp.add(pivot);
    return pivot;
  };
  const leftWing = makeGullWing(-1);
  const rightWing = makeGullWing(1);

  grp.scale.setScalar(1.38);
  grp.userData = { leftWing, rightWing, headPivot: null };
  return grp;
}

export function buildBirdMesh(speciesId) {
  switch (speciesId) {
    case 'ibis': return buildWhiteIbis();
    case 'muscovy': return buildMuscovyDuck();
    case 'parakeet': return buildMonkParakeet();
    case 'heron': return buildGreatBlueHeron();
    case 'mockingbird': return buildMockingbird();
    case 'gull':
    default:
      return buildLaughingGull();
  }
}
