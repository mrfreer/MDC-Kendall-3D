// Vice Kendall | Between Classes — Milestone 1 3D Scene Elements
// 1. Fred Shaw Plaza Sitting Bench + Small Tiered Fountain
// 2. Half-Sandwich Student + White Ibis 3-Pose Vignette (+ Alternate Visit Classmates)
// 3. Building 9 Southwest Concrete Overhang + Fictional Architecture Instructor + Shade Helpers
// 4. Subtle Pinned Destination Approach Marker (no arrow through buildings)
// 5. Prof. Freer's Temporary Arrival Radius Experiment Ring & Example Student Marker

import * as THREE from 'three';
import {
  to3D, to2D, WORLD_SCALE, BIRD_SPECIES,
  registerPropBox3D, registerPropCircle3D,
} from './campusData.js';
import { buildCharacterMesh } from './playerAndVehicles.js';
import { campusCharacters } from './campusCharacters.js';
import {
  MILESTONE1_ANCHORS,
  SANDWICH_VIGNETTE,
  ARCHITECTURE_ENCOUNTER,
  FREER_MINICLASS,
} from './exploreData.js';

function buildVignetteIbisMesh() {
  const grp = new THREE.Group();
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 });
  const pinkMat = new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.5 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), whiteMat);
  body.scale.set(0.8, 0.76, 1.4);
  body.position.y = 0.65;
  body.castShadow = true;
  grp.add(body);

  // Pivoted neck + head + curved coral-pink beak so the ibis can clearly track the sandwich!
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.78, 0.22);
  grp.add(headPivot);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 0.42, 8), whiteMat);
  neck.position.set(0, 0.16, 0.06);
  neck.rotation.x = 0.34;
  headPivot.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), whiteMat);
  head.position.set(0, 0.34, 0.16);
  headPivot.add(head);

  [-0.06, 0.06].forEach((ex) => {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), eyeMat);
    eye.position.set(ex, 0.36, 0.24);
    headPivot.add(eye);
  });

  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.36, 7), pinkMat);
  beak.rotation.x = Math.PI * 0.64;
  beak.position.set(0, 0.26, 0.34);
  headPivot.add(beak);

  [-0.08, 0.08].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.56, 6), pinkMat);
    leg.position.set(lx, 0.28, 0);
    grp.add(leg);
  });

  grp.userData = { headPivot };
  return grp;
}

function buildHalfSandwichMesh() {
  const grp = new THREE.Group();
  const breadMat = new THREE.MeshStandardMaterial({ color: 0xe6c79c, roughness: 0.85 });
  const crustMat = new THREE.MeshStandardMaterial({ color: 0xa67442, roughness: 0.9 });
  const lettuceMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.8 });
  const cheeseMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.6 });

  const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.16), breadMat);
  const fill = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.035, 0.15), lettuceMat);
  fill.position.y = 0.03;
  const cheese = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.015, 0.155), cheeseMat);
  cheese.position.y = 0.05;
  const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.16), breadMat);
  b2.position.y = 0.07;
  const crust = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.1, 0.025), crustMat);
  crust.position.set(0, 0.035, -0.075);

  grp.add(b1, fill, cheese, b2, crust);
  return grp;
}

function buildFoldedWrapperMesh() {
  const mat = new THREE.MeshStandardMaterial({ color: 0xf1ede4, roughness: 0.92 });
  return new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.045, 0.12), mat);
}

export class Milestone1Scenes {
  constructor(scene, exploreStore, bubbleLayerEl, { isMobile = false } = {}) {
    this.scene = scene;
    this.store = exploreStore;
    this.bubbleLayer = bubbleLayerEl;
    this.isMobile = isMobile;
    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.reducedMotion = typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    // Vignette runtime state
    this.vignettePhase = 'idle'; // 'idle' | 'playing' | 'aftermath' | 'alt_lunch' | 'alt_classmates'
    this.vignetteTimer = 0;
    this.vignetteLineSpoken = false;
    this.playerWasFarSinceSeen = false;
    this.vignetteBubbleEl = null;
    this.vignetteBubbleTimer = 0;
    this.vignetteBubbleText = '';
    this.vignetteBubbleTarget = new THREE.Vector3();

    // Architecture instructor visual helpers
    this.archPaused = false;
    this.shadeOutlineGroup = null;
    this.comparisonGroup = null;
    this.archNpc = null;

    // Realistic SkinnedMesh controllers for Milestone 1 actors (hydrated once GLBs load)
    this.tomasSkinned = null;
    this.archSkinned = null;
    this.altMateASkinned = null;
    this.altMateBSkinned = null;
    this.exampleSkinned = null;

    // Pinned destination subtle marker
    this.pinMarker = null;

    // Prof. Freer arrival radius experiment visuals
    this.radiusLabActive = false;
    this.radiusLabRadius2D = FREER_MINICLASS.defaultRadius;
    this.radiusLabUsingExample = false;
    this.exampleStudentPos2D = [
      FREER_MINICLASS.goalPos[0] - 54,
      FREER_MINICLASS.goalPos[1],
    ];
    this.radiusRingGroup = null;
    this.radiusRingMesh = null;
    this.radiusFillMesh = null;
    this.exampleStudentMesh = null;

    // Build all Milestone 1 3D props & actors
    this._buildBenchAndFountain();
    this._buildSandwichVignette();
    this._buildCoveredWalkAndArchInstructor();
    this._buildPinnedDestinationMarker();
    this._buildRadiusLabVisuals();

    // Sync initial vignette visual mode from persisted state
    const st = this.store.get();
    if (st.vignetteState === 'revisited' || st.benchVisits >= 2) {
      this._switchToAlternateVisitMode(st.benchVisits % 2 === 0 ? 'alt_classmates' : 'alt_lunch');
    } else if (st.vignetteState === 'seen') {
      this._switchToAlternateVisitMode('alt_lunch');
    }
  }

  _buildBenchAndFountain() {
    const benchA = MILESTONE1_ANCHORS['plaza.bench'];
    const bp = to3D(benchA.pos[0], benchA.pos[1], 0);
    const benchGrp = new THREE.Group();
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x8f5b34, roughness: 0.78 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x222c3a, roughness: 0.45, metalness: 0.65 });

    // Bench slats (facing +Z in local space, rotated by facingYaw)
    for (let i = 0; i < 3; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.07, 0.18), woodMat);
      slat.position.set(0, 0.48, -0.18 + i * 0.2);
      slat.castShadow = !this.isMobile;
      slat.receiveShadow = true;
      benchGrp.add(slat);
    }
    // Backrest slats
    for (let i = 0; i < 2; i++) {
      const back = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.14, 0.06), woodMat);
      back.position.set(0, 0.78 + i * 0.2, -0.32 - i * 0.03);
      back.rotation.x = -0.16;
      back.castShadow = !this.isMobile;
      benchGrp.add(back);
    }
    // Cast-iron legs & armrests
    [-0.95, 0.95].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.64), metalMat);
      leg.position.set(lx, 0.25, 0);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.62, 0.08), metalMat);
      post.position.set(lx, 0.76, -0.32);
      post.rotation.x = -0.15;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.56), metalMat);
      arm.position.set(lx, 0.68, -0.04);
      benchGrp.add(leg, post, arm);
    });

    benchGrp.position.set(bp.x, 0.08, bp.z);
    benchGrp.rotation.y = benchA.facingYaw;
    this.root.add(benchGrp);
    registerPropBox3D(bp.x, bp.z, 1.35, 2.35, 0.56);

    this.benchInfo = {
      id: 'plaza.bench',
      pos3D: new THREE.Vector3(bp.x, 0, bp.z),
      seatPos3D: new THREE.Vector3(bp.x, 0.08, bp.z),
      facingYaw: benchA.facingYaw,
      exitPos2D: [...benchA.exitPos],
    };

    // Small Modern Tiered Concrete Plaza Fountain (so the fountain sound has a clear visual anchor!)
    const fA = MILESTONE1_ANCHORS['plaza.fountain'];
    const fp = to3D(fA.pos[0], fA.pos[1], 0);
    const fGrp = new THREE.Group();
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xd6cfc2, roughness: 0.85 });
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9, emissive: 0x0284c7, emissiveIntensity: 0.28, roughness: 0.16, metalness: 0.2,
    });

    const basin = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.65, 0.55, 18), stoneMat);
    basin.position.y = 0.28;
    basin.castShadow = !this.isMobile;
    basin.receiveShadow = true;
    const pool = new THREE.Mesh(new THREE.CylinderGeometry(1.36, 1.36, 0.1, 18), waterMat);
    pool.position.y = 0.52;
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 0.72, 12), stoneMat);
    spout.position.y = 0.72;
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.34, 0.22, 14), stoneMat);
    bowl.position.y = 1.06;
    fGrp.add(basin, pool, spout, bowl);

    // Gentle animated water droplets
    const dropCount = this.isMobile ? 16 : 32;
    const dropPos = new Float32Array(dropCount * 3);
    this.fountainSeeds = new Float32Array(dropCount * 3);
    for (let i = 0; i < dropCount; i++) {
      const ang = (i / dropCount) * Math.PI * 2;
      this.fountainSeeds[i * 3] = Math.cos(ang) * (0.45 + (i % 3) * 0.22);
      this.fountainSeeds[i * 3 + 1] = i / dropCount;
      this.fountainSeeds[i * 3 + 2] = Math.sin(ang) * (0.45 + (i % 3) * 0.22);
    }
    const dropGeo = new THREE.BufferGeometry();
    dropGeo.setAttribute('position', new THREE.BufferAttribute(dropPos, 3));
    const dropMat = new THREE.PointsMaterial({
      color: 0xe0f2fe, size: 0.14, transparent: true, opacity: 0.85,
    });
    this.fountainDrops = new THREE.Points(dropGeo, dropMat);
    fGrp.add(this.fountainDrops);

    fGrp.position.set(fp.x, 0.08, fp.z);
    this.root.add(fGrp);
    registerPropCircle3D(fp.x, fp.z, 1.62, 0.62);
    this.fountainPos2D = fA.pos;
  }

  _buildSandwichVignette() {
    const stuA = MILESTONE1_ANCHORS['plaza.sandwichStudent'];
    const ibisA = MILESTONE1_ANCHORS['plaza.sandwichIbis'];
    const sp = to3D(stuA.pos[0], stuA.pos[1], 0);
    const ip = to3D(ibisA.pos[0], ibisA.pos[1], 0);

    // Primary vignette student (Tomas)
    this.sandwichStudent = buildCharacterMesh({
      shirtColor: 0x0d9488,
      accentColor: 0xfef08a,
      skinColor: 0xdca77e,
      hairColor: 0x1e1b18,
      pantsColor: 0x1e293b,
      backpackColor: 0x475569,
    });
    this.sandwichStudent.position.set(sp.x, 0.08, sp.z);
    this.sandwichStudent.rotation.y = stuA.facingYaw;
    this.root.add(this.sandwichStudent);

    // Attach half-sandwich to left hand AND a duplicate to right hand so switching hands is instant & crisp
    const ud = this.sandwichStudent.userData;
    this.sandwichLeft = buildHalfSandwichMesh();
    this.sandwichLeft.position.set(0, -0.28, 0.07);
    ud.leftElbow.add(this.sandwichLeft);

    this.sandwichRight = buildHalfSandwichMesh();
    this.sandwichRight.position.set(0, -0.28, 0.07);
    this.sandwichRight.visible = false;
    ud.rightElbow.add(this.sandwichRight);

    this.foldedWrapper = buildFoldedWrapperMesh();
    this.foldedWrapper.position.set(0, -0.26, 0.06);
    this.foldedWrapper.visible = false;
    ud.rightElbow.add(this.foldedWrapper);

    // Vignette White Ibis
    this.vignetteIbisMesh = buildVignetteIbisMesh();
    this.vignetteIbisMesh.position.set(ip.x, 0.08, ip.z);
    this.vignetteIbisMesh.rotation.y = ibisA.facingYaw;
    this.root.add(this.vignetteIbisMesh);

    // Small brown paper lunch bag for the "inspecting someone else's lunch" aftermath beat
    const altP = to3D(MILESTONE1_ANCHORS['plaza.altIbisSpot'].pos[0], MILESTONE1_ANCHORS['plaza.altIbisSpot'].pos[1], 0);
    const bagMat = new THREE.MeshStandardMaterial({ color: 0xb68b5a, roughness: 0.9 });
    this.otherLunchBag = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 0.16), bagMat);
    this.otherLunchBag.position.set(altP.x + 0.55, 0.23, altP.z + 0.3);
    this.otherLunchBag.visible = false;
    this.root.add(this.otherLunchBag);

    const ibisSpecies = BIRD_SPECIES.find((b) => b.id === 'ibis');
    this.vignetteIbisRecord = {
      species: ibisSpecies,
      mesh: this.vignetteIbisMesh,
      pos: this.vignetteIbisMesh.position,
      isVignetteIbis: true,
    };

    // Alternate-visit classmates comparing schedules / rehearsing a presentation
    this.altClassmatesGroup = new THREE.Group();
    const cA = MILESTONE1_ANCHORS['plaza.altClassmateA'];
    const cB = MILESTONE1_ANCHORS['plaza.altClassmateB'];
    const pA = to3D(cA.pos[0], cA.pos[1], 0);
    const pB = to3D(cB.pos[0], cB.pos[1], 0);

    const mateA = buildCharacterMesh({
      shirtColor: 0x3b82f6, accentColor: 0xffffff, skinColor: 0xe6bc98, hairColor: 0x2b1d14,
      pantsColor: 0x1e293b, backpackColor: 0x0f172a,
    });
    mateA.position.set(pA.x, 0.08, pA.z);
    mateA.rotation.y = cA.facingYaw;
    const notebook = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.03, 0.28),
      new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.7 })
    );
    notebook.position.set(0, -0.26, 0.1);
    mateA.userData.leftElbow.add(notebook);
    mateA.userData.leftArm.rotation.x = -0.65;

    const mateB = buildCharacterMesh({
      shirtColor: 0xe879f9, accentColor: 0xf8fafc, skinColor: 0xcf946a, hairColor: 0x18181b,
      pantsColor: 0x334155, backpackColor: 0x1e293b,
    });
    mateB.position.set(pB.x, 0.08, pB.z);
    mateB.rotation.y = cB.facingYaw;

    this.altClassmatesGroup.add(mateA, mateB);
    this.altClassmatesGroup.visible = false;
    this.root.add(this.altClassmatesGroup);
    this.altClassmatePos3D = new THREE.Vector3(pA.x, 0.08, pA.z);
  }

  _buildCoveredWalkAndArchInstructor() {
    const a = MILESTONE1_ANCHORS['plaza.coveredWalk'];
    const p = to3D(a.pos[0], a.pos[1], 0);

    // Real visible cantilevered Hilario Candela concrete walkway overhang projecting west off Building 9's SW facade
    // Building 9's west wall is at x2d = 1624 -> x3d = (1624 - 1200) * 0.25 = 106.0
    const wallX = to3D(1624, a.pos[1], 0).x;
    const slabMat = new THREE.MeshStandardMaterial({ color: 0xd0c9bc, roughness: 0.86 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x9e978b, roughness: 0.9 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x1a314a, roughness: 0.18, metalness: 0.55,
    });

    const overhangGrp = new THREE.Group();
    // Deep concrete roof slab extending 5.6m west from Building 9's wall over the walkway
    const slab = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.56, 10.6), slabMat);
    slab.position.set(wallX - 2.9, 4.18, p.z);
    slab.castShadow = true;
    slab.receiveShadow = true;
    overhangGrp.add(slab);

    // Subtle concrete fascia lip
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.72, 10.6), darkMat);
    fascia.position.set(wallX - 5.7, 4.08, p.z);
    fascia.castShadow = true;
    overhangGrp.add(fascia);

    // Two slender concrete colonnade piers at the north/south ends of the overhang (outside walkway path)
    [-4.8, 4.8].forEach((oz) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.42, 4.15, 0.42), slabMat);
      col.position.set(wallX - 5.35, 2.08, p.z + oz);
      col.castShadow = !this.isMobile;
      overhangGrp.add(col);
      registerPropCircle3D(wallX - 5.35, p.z + oz, 0.32);
    });

    // Recessed classroom window bay on Building 9's west wall so the shadow on the window is crystal clear!
    const windowFrame = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.4, 7.2), darkMat);
    windowFrame.position.set(wallX - 0.12, 2.2, p.z);
    const windowGlass = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.1, 6.8), glassMat);
    windowGlass.position.set(wallX - 0.22, 2.2, p.z);
    overhangGrp.add(windowFrame, windowGlass);

    this.root.add(overhangGrp);

    // Subtle shade-edge outline helper (shown when player selects "Keeping direct sun off the wall" or explanation)
    this.shadeOutlineGroup = new THREE.Group();
    const edgeMat = new THREE.MeshBasicMaterial({
      color: 0xfde047, transparent: true, opacity: 0.75, side: THREE.DoubleSide,
    });
    // Vertical shadow edge band on ground showing overhang drip/shade line
    const groundLine = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 10.2), edgeMat);
    groundLine.rotation.x = -Math.PI / 2;
    groundLine.position.set(wallX - 5.6, 0.14, p.z);
    // Horizontal shade line across the recessed window showing top shaded zone
    const wallLine = new THREE.Mesh(new THREE.PlaneGeometry(6.9, 0.1), edgeMat);
    wallLine.rotation.y = -Math.PI / 2;
    wallLine.position.set(wallX - 0.35, 2.45, p.z);
    // Subtle translucent shade apron on ground
    const shadeApron = new THREE.Mesh(
      new THREE.PlaneGeometry(5.2, 10.2),
      new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.22, side: THREE.DoubleSide })
    );
    shadeApron.rotation.x = -Math.PI / 2;
    shadeApron.position.set(wallX - 2.95, 0.12, p.z);
    this.shadeOutlineGroup.add(groundLine, wallLine, shadeApron);
    this.shadeOutlineGroup.visible = false;
    this.root.add(this.shadeOutlineGroup);

    // Two comparison spots ("In shade" under slab vs "Direct sun" in open plaza)
    this.comparisonGroup = new THREE.Group();
    const shadeP = to3D(a.shadeSpot[0], a.shadeSpot[1], 0);
    const sunP = to3D(a.sunSpot[0], a.sunSpot[1], 0);
    const shadeRing = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1.15, 24),
      new THREE.MeshBasicMaterial({ color: 0x5eead4, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
    );
    shadeRing.rotation.x = -Math.PI / 2;
    shadeRing.position.set(shadeP.x, 0.15, shadeP.z);

    const sunRing = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1.15, 24),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
    );
    sunRing.rotation.x = -Math.PI / 2;
    sunRing.position.set(sunP.x, 0.15, sunP.z);
    this.comparisonGroup.add(shadeRing, sunRing);
    this.comparisonGroup.visible = false;
    this.root.add(this.comparisonGroup);

    // Fictional Architecture Instructor (Prof. Elena Morales)
    const mesh = buildCharacterMesh({
      isProfessor: true,
      shirtColor: 0x475569, // Slate architectural jacket
      accentColor: 0x5eead4,
      skinColor: 0xe2b693,
      hairColor: 0x2c1f1a,
      pantsColor: 0x1e293b,
    });
    mesh.position.set(p.x, 0.08, p.z);
    mesh.rotation.y = a.facingYaw;
    this.root.add(mesh);

    this.archNpc = {
      id: ARCHITECTURE_ENCOUNTER.speaker.id,
      mesh,
      pos: new THREE.Vector3(p.x, 0.08, p.z),
      baseHeading: a.facingYaw,
      heading: a.facingYaw,
    };
  }

  _buildPinnedDestinationMarker() {
    const approach = MILESTONE1_ANCHORS['bldg9.approach'];
    const p = to3D(approach.pos[0], approach.pos[1], 0);
    this.pinMarker = new THREE.Group();

    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(1.7, 2.05, 32),
      new THREE.MeshBasicMaterial({
        color: 0x5eead4, transparent: true, opacity: 0.82, side: THREE.DoubleSide,
      })
    );
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.16;

    const innerRing = new THREE.Mesh(
      new THREE.RingGeometry(0.9, 1.12, 24),
      new THREE.MeshBasicMaterial({
        color: 0xfde047, transparent: true, opacity: 0.65, side: THREE.DoubleSide,
      })
    );
    innerRing.rotation.x = -Math.PI / 2;
    innerRing.position.y = 0.17;

    this.pinMarker.add(outerRing, innerRing);
    this.pinMarker.position.set(p.x, 0, p.z);
    this.pinMarker.visible = false;
    this.root.add(this.pinMarker);
  }

  _buildRadiusLabVisuals() {
    const gp = to3D(FREER_MINICLASS.goalPos[0], FREER_MINICLASS.goalPos[1], 0);
    this.radiusRingGroup = new THREE.Group();
    this.radiusRingGroup.position.set(gp.x, 0, gp.z);

    // Unit-radius ring & translucent fill disc (scaled dynamically to radius2D * WORLD_SCALE)
    const ringGeo = new THREE.RingGeometry(0.965, 1.0, 64);
    this.radiusRingMat = new THREE.MeshBasicMaterial({
      color: 0x4ade80, transparent: true, opacity: 0.92, side: THREE.DoubleSide,
    });
    this.radiusRingMesh = new THREE.Mesh(ringGeo, this.radiusRingMat);
    this.radiusRingMesh.rotation.x = -Math.PI / 2;
    this.radiusRingMesh.position.y = 0.18;

    const fillGeo = new THREE.CircleGeometry(0.965, 48);
    this.radiusFillMat = new THREE.MeshBasicMaterial({
      color: 0x22c55e, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false,
    });
    this.radiusFillMesh = new THREE.Mesh(fillGeo, this.radiusFillMat);
    this.radiusFillMesh.rotation.x = -Math.PI / 2;
    this.radiusFillMesh.position.y = 0.15;

    // Exact center teaching marker post ("goal.x, goal.y")
    const centerPost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.1, 1.2, 10),
      new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.5 })
    );
    centerPost.position.y = 0.65;
    const centerDot = new THREE.Mesh(
      new THREE.CircleGeometry(0.42, 20),
      new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide })
    );
    centerDot.rotation.x = -Math.PI / 2;
    centerDot.position.y = 0.2;

    this.radiusRingGroup.add(this.radiusFillMesh, this.radiusRingMesh, centerPost, centerDot);
    this.radiusRingGroup.visible = false;
    this.root.add(this.radiusRingGroup);

    // Accessible "Example Student" marker (placed in world coordinates, toggled when player uses Move button)
    this.exampleStudentMesh = buildCharacterMesh({
      shirtColor: 0x38bdf8,
      accentColor: 0xfde047,
      skinColor: 0xd9a47c,
      hairColor: 0x1e1b18,
      pantsColor: 0x0f172a,
      backpackColor: 0x2563eb,
    });
    const exHalo = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.78, 20),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
    );
    exHalo.rotation.x = -Math.PI / 2;
    exHalo.position.y = 0.14;
    this.exampleStudentMesh.add(exHalo);
    this.exampleStudentMesh.visible = false;
    this.root.add(this.exampleStudentMesh);

    this.setRadiusLabRadius(FREER_MINICLASS.defaultRadius);
  }

  _switchToAlternateVisitMode(mode) {
    this.vignettePhase = mode;
    if (mode === 'alt_lunch') {
      this.sandwichStudent.visible = true;
      this.sandwichLeft.visible = false;
      this.sandwichRight.visible = false;
      this.foldedWrapper.visible = true;
      this.otherLunchBag.visible = true;
      this.altClassmatesGroup.visible = false;
      const altP = to3D(MILESTONE1_ANCHORS['plaza.altIbisSpot'].pos[0], MILESTONE1_ANCHORS['plaza.altIbisSpot'].pos[1], 0);
      this.vignetteIbisMesh.position.set(altP.x, 0.08, altP.z);
      this.vignetteIbisMesh.rotation.y = 0.75;
      this.vignetteIbisMesh.visible = true;
    } else if (mode === 'alt_classmates') {
      this.sandwichStudent.visible = false;
      this.otherLunchBag.visible = false;
      this.altClassmatesGroup.visible = true;
      const altP = to3D(MILESTONE1_ANCHORS['plaza.altIbisSpot'].pos[0], MILESTONE1_ANCHORS['plaza.altIbisSpot'].pos[1], 0);
      this.vignetteIbisMesh.position.set(altP.x + 1.5, 0.08, altP.z - 1.2);
      this.vignetteIbisMesh.visible = true;
    }
  }

  setShadeOutlineVisible(visible) {
    if (this.shadeOutlineGroup) this.shadeOutlineGroup.visible = Boolean(visible);
  }

  setComparisonSpotsVisible(visible) {
    if (this.comparisonGroup) this.comparisonGroup.visible = Boolean(visible);
  }

  clearArchHelpers() {
    this.setShadeOutlineVisible(false);
    this.setComparisonSpotsVisible(false);
  }

  setArchPaused(paused) {
    this.archPaused = Boolean(paused);
  }

  setPinnedMarkerVisible(visible) {
    if (this.pinMarker) this.pinMarker.visible = Boolean(visible);
  }

  setRadiusLabActive(active, radius2D = null) {
    this.radiusLabActive = Boolean(active);
    if (radius2D !== null) this.setRadiusLabRadius(radius2D);
    if (this.radiusRingGroup) this.radiusRingGroup.visible = this.radiusLabActive;
    if (!this.radiusLabActive) {
      this.radiusLabUsingExample = false;
      if (this.exampleStudentMesh) this.exampleStudentMesh.visible = false;
    }
  }

  setRadiusLabRadius(radius2D) {
    this.radiusLabRadius2D = Math.max(FREER_MINICLASS.minRadius, Math.min(FREER_MINICLASS.maxRadius, radius2D));
    const r3d = this.radiusLabRadius2D * WORLD_SCALE;
    if (this.radiusRingMesh) this.radiusRingMesh.scale.set(r3d, r3d, 1);
    if (this.radiusFillMesh) this.radiusFillMesh.scale.set(r3d, r3d, 1);
  }

  setExampleStudentPosition(pos2D, visible = true) {
    this.radiusLabUsingExample = Boolean(visible);
    if (pos2D) {
      this.exampleStudentPos2D = [pos2D[0], pos2D[1]];
      const p3 = to3D(pos2D[0], pos2D[1], 0);
      this.exampleStudentMesh.position.set(p3.x, 0.08, p3.z);
      const gp = to3D(FREER_MINICLASS.goalPos[0], FREER_MINICLASS.goalPos[1], 0);
      this.exampleStudentMesh.rotation.y = Math.atan2(gp.x - p3.x, gp.z - p3.z);
    }
    if (this.exampleStudentMesh) this.exampleStudentMesh.visible = this.radiusLabActive && this.radiusLabUsingExample;
  }

  getRadiusLabMetrics(playerPos2D) {
    const activePos = this.radiusLabUsingExample
      ? { x: this.exampleStudentPos2D[0], y: this.exampleStudentPos2D[1] }
      : playerPos2D;
    const gx = FREER_MINICLASS.goalPos[0];
    const gy = FREER_MINICLASS.goalPos[1];
    const distance = Math.hypot(activePos.x - gx, activePos.y - gy);
    const radius = this.radiusLabRadius2D;
    const arrived = distance <= radius;
    return {
      source: this.radiusLabUsingExample ? 'example' : 'player',
      x: activePos.x,
      y: activePos.y,
      goalX: gx,
      goalY: gy,
      distance,
      radius,
      arrived,
    };
  }

  getBenchInfo() {
    return this.benchInfo;
  }

  getArchNpc() {
    return this.archNpc;
  }

  getVignetteIbis() {
    return this.vignetteIbisMesh.visible ? this.vignetteIbisRecord : null;
  }

  isNearBench(playerPos3D, maxDist = 4.2) {
    return this.benchInfo.pos3D.distanceTo(playerPos3D) <= maxDist;
  }

  isNearArchInstructor(playerPos3D, maxDist = 6.2) {
    return this.archNpc.pos.distanceTo(playerPos3D) <= maxDist;
  }

  isNearBldg9Approach(playerPos2D, maxDist2D = 52) {
    const ap = MILESTONE1_ANCHORS['bldg9.approach'].pos;
    return Math.hypot(playerPos2D.x - ap[0], playerPos2D.y - ap[1]) <= maxDist2D;
  }

  _showVignetteBubble(text, targetPos3D, duration = 4.8) {
    this.vignetteBubbleText = text;
    this.vignetteBubbleTarget.copy(targetPos3D);
    this.vignetteBubbleTimer = duration;
    if (!this.vignetteBubbleEl && this.bubbleLayer) {
      this.vignetteBubbleEl = document.createElement('div');
      this.vignetteBubbleEl.className = 'npc-bubble vk-vignette-bubble';
      this.bubbleLayer.appendChild(this.vignetteBubbleEl);
    }
    if (this.vignetteBubbleEl) {
      this.vignetteBubbleEl.innerHTML = `<strong>${SANDWICH_VIGNETTE.studentName}:</strong> ${text}`;
    }
  }

  clearBubbles() {
    this.vignetteBubbleTimer = 0;
    if (this.vignetteBubbleEl) {
      this.vignetteBubbleEl.style.display = 'none';
    }
  }

  upgradeToRealisticActors() {
    if (!campusCharacters.ready) return false;

    // 1. Upgrade Tomas (Fred Shaw Plaza sandwich student) with real bone-parented sandwich props!
    if (!this.tomasSkinned) {
      const tomas = campusCharacters.createCharacter({
        name: 'Tomas',
        archetype: 'male',
        backpackColor: 0x0f766e,
        accentColor: 0xfde047,
        heightScale: 0.99,
        phaseOffset: 0.21,
        defaultAnim: 'idle',
      });
      if (tomas) {
        tomas.group.position.set(this.sandwichStudent.position.x, 0.14, this.sandwichStudent.position.z);
        tomas.group.rotation.copy(this.sandwichStudent.rotation);
        tomas.group.visible = this.sandwichStudent.visible;
        if (tomas.bones.leftHand) {
          this.sandwichLeft.position.set(0, 0.08, 0.05);
          tomas.bones.leftHand.add(this.sandwichLeft);
        }
        if (tomas.bones.rightHand) {
          this.sandwichRight.position.set(0, 0.08, 0.05);
          this.foldedWrapper.position.set(0, 0.07, 0.04);
          tomas.bones.rightHand.add(this.sandwichRight, this.foldedWrapper);
        }
        this.root.remove(this.sandwichStudent);
        this.root.add(tomas.group);
        this.sandwichStudent = tomas.group;
        this.tomasSkinned = tomas;
      }
    }

    // 2. Upgrade Prof. Elena Morales (Architecture Instructor · Fictional)
    if (!this.archSkinned && this.archNpc) {
      const elena = campusCharacters.createCharacter({
        name: 'Prof. Elena Morales',
        title: 'Architecture · Building 6',
        archetype: 'female',
        shirtColor: 0x334155,
        hairColor: 0x3b2820,
        accentColor: 0x0f766e,
        isProfessor: true,
        withBackpack: false,
        heightScale: 1.02,
        phaseOffset: 0.55,
        defaultAnim: 'idle',
      });
      if (elena) {
        elena.group.position.set(this.archNpc.mesh.position.x, 0.10, this.archNpc.mesh.position.z);
        elena.group.rotation.y = this.archNpc.heading;
        this.root.remove(this.archNpc.mesh);
        this.root.add(elena.group);
        this.archNpc.mesh = elena.group;
        this.archSkinned = elena;
      }
    }

    // 3. Upgrade Alternate-Visit Classmates on Fred Shaw Plaza
    if (!this.altMateASkinned) {
      const cA = MILESTONE1_ANCHORS['plaza.altClassmateA'];
      const cB = MILESTONE1_ANCHORS['plaza.altClassmateB'];
      const pA = to3D(cA.pos[0], cA.pos[1], 0);
      const pB = to3D(cB.pos[0], cB.pos[1], 0);
      const mateA = campusCharacters.createCharacter({
        name: 'Sofia',
        archetype: 'female',
        shirtColor: 0x1d4ed8,
        backpackColor: 0x0f172a,
        heightScale: 0.98,
        phaseOffset: 0.14,
        defaultAnim: 'talk',
      });
      const mateB = campusCharacters.createCharacter({
        name: 'Devon',
        archetype: 'male',
        backpackColor: 0x334155,
        heightScale: 1.02,
        phaseOffset: 0.63,
        defaultAnim: 'agree',
      });
      if (mateA && mateB) {
        while (this.altClassmatesGroup.children.length) {
          this.altClassmatesGroup.remove(this.altClassmatesGroup.children[0]);
        }
        mateA.group.position.set(pA.x, 0.14, pA.z);
        mateA.group.rotation.y = cA.facingYaw;
        mateB.group.position.set(pB.x, 0.14, pB.z);
        mateB.group.rotation.y = cB.facingYaw;
        this.altClassmatesGroup.add(mateA.group, mateB.group);
        this.altMateASkinned = mateA;
        this.altMateBSkinned = mateB;
      }
    }

    // 4. Upgrade Prof. Freer's Example Student Marker
    if (!this.exampleSkinned && this.exampleStudentMesh) {
      const ex = campusCharacters.createCharacter({
        name: 'Camila',
        archetype: 'female',
        shirtColor: 0x0d9488,
        backpackColor: 0x1d4ed8,
        heightScale: 0.99,
        defaultAnim: 'idle',
      });
      if (ex) {
        const exHalo = new THREE.Mesh(
          new THREE.RingGeometry(0.55, 0.78, 20),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
        );
        exHalo.rotation.x = -Math.PI / 2;
        exHalo.position.y = 0.06;
        ex.group.add(exHalo);
        ex.group.position.copy(this.exampleStudentMesh.position);
        ex.group.rotation.copy(this.exampleStudentMesh.rotation);
        ex.group.visible = this.exampleStudentMesh.visible;
        this.root.remove(this.exampleStudentMesh);
        this.root.add(ex.group);
        this.exampleStudentMesh = ex.group;
        this.exampleSkinned = ex;
      }
    }

    return true;
  }

  update(dt, elapsed, playerPos3D, playerPos2D, camera, viewportW, viewportH, { onCaption, onVignetteSeen, vignetteEnabled = true } = {}) {
    // 1. Animate small plaza fountain droplets (respect reduced motion)
    if (this.fountainDrops) {
      const arr = this.fountainDrops.geometry.attributes.position.array;
      const speed = this.reducedMotion ? 0.25 : 0.95;
      for (let i = 0; i < this.fountainSeeds.length; i += 3) {
        const t = (elapsed * speed + this.fountainSeeds[i + 1]) % 1.0;
        arr[i] = this.fountainSeeds[i] * t * 0.9;
        arr[i + 1] = 1.05 + t * 0.85 - t * t * 1.42;
        arr[i + 2] = this.fountainSeeds[i + 2] * t * 0.9;
      }
      this.fountainDrops.geometry.attributes.position.needsUpdate = true;
    }

    // 2. Sandwich & White Ibis Vignette choreography (plays whether player sits OR stands nearby!)
    const distToSandwich = this.sandwichStudent.position.distanceTo(playerPos3D);
    const st = this.store.get();

    if (vignetteEnabled && this.vignettePhase === 'idle' && distToSandwich < 13.5) {
      this.vignettePhase = 'playing';
      this.vignetteTimer = 0;
      this.vignetteLineSpoken = false;
    }

    if (this.vignettePhase === 'playing') {
      this.vignetteTimer += dt;
      const ud = this.sandwichStudent.userData;
      const ibisHead = this.vignetteIbisMesh.userData.headPivot;

      if (this.vignetteTimer < 2.6) {
        // Pose 1: Sandwich held in LEFT hand; ibis tilts & looks left toward it
        this.sandwichLeft.visible = true;
        this.sandwichRight.visible = false;
        this.foldedWrapper.visible = false;
        if (this.tomasSkinned) {
          this.tomasSkinned.controller.play('idle', { fadeDuration: 0.3 });
        } else if (ud.leftArm) {
          ud.leftArm.rotation.x = -0.82;
          ud.leftElbow.rotation.x = -0.45;
          ud.rightArm.rotation.x = -0.08;
          ud.rightElbow.rotation.x = -0.15;
        }
        if (ibisHead) {
          ibisHead.rotation.y = 0.28 + Math.sin(elapsed * 2.1) * 0.04;
          ibisHead.rotation.x = 0.08;
        }
      } else if (this.vignetteTimer < 6.4) {
        // Pose 2: Student switches sandwich to RIGHT hand; ibis smoothly tracks it!
        this.sandwichLeft.visible = false;
        this.sandwichRight.visible = true;
        this.foldedWrapper.visible = false;
        if (this.tomasSkinned) {
          this.tomasSkinned.controller.play('talk', { fadeDuration: 0.35 });
        } else if (ud.leftArm) {
          ud.leftArm.rotation.x = -0.1;
          ud.leftElbow.rotation.x = -0.18;
          ud.rightArm.rotation.x = -0.86;
          ud.rightElbow.rotation.x = -0.42;
        }
        if (ibisHead) {
          const targetY = -0.34;
          ibisHead.rotation.y += (targetY - ibisHead.rotation.y) * Math.min(1, dt * 6);
          ibisHead.rotation.x = 0.14;
        }
        // Subtle eager step by the ibis once
        const hop = this.vignetteTimer > 3.1 && this.vignetteTimer < 3.55
          ? Math.sin(((this.vignetteTimer - 3.1) / 0.45) * Math.PI) * 0.14
          : 0;
        this.vignetteIbisMesh.position.y = 0.08 + (this.reducedMotion ? 0 : hop);

        // Timed line at 4.3s (plays once, no looping punchline!)
        if (!this.vignetteLineSpoken && this.vignetteTimer >= 4.3) {
          this.vignetteLineSpoken = true;
          this._showVignetteBubble(SANDWICH_VIGNETTE.line, this.sandwichStudent.position, 5.2);
          if (onCaption) onCaption(SANDWICH_VIGNETTE.captionLine);
          this.store.markPersonMet(SANDWICH_VIGNETTE.studentId);
          this.store.setVignetteState('seen');
          const newlyAdded = this.store.markObservation('journal.ibis.sandwich');
          if (newlyAdded && onVignetteSeen) onVignetteSeen();
        }
      } else {
        // Pose 3: Quiet aftermath — folded sandwich wrapper, relaxed idle, no repeat!
        this.vignettePhase = 'aftermath';
        this.sandwichLeft.visible = false;
        this.sandwichRight.visible = false;
        this.foldedWrapper.visible = true;
        this.vignetteIbisMesh.position.y = 0.08;
        if (this.tomasSkinned) {
          this.tomasSkinned.controller.play('idle', { fadeDuration: 0.4 });
        } else if (ud.leftArm) {
          ud.leftArm.rotation.x = -0.06;
          ud.rightArm.rotation.x = -0.42;
          ud.rightElbow.rotation.x = -0.35;
        }
      }
    } else if (this.vignettePhase === 'aftermath') {
      // Quiet idle breathing; wait until player walks away (> 24m) before switching to revisit state
      const ud = this.sandwichStudent.userData;
      if (this.tomasSkinned) {
        this.tomasSkinned.controller.play('idle', { fadeDuration: 0.4 });
      } else if (ud.headGrp) {
        ud.headGrp.rotation.y = Math.sin(elapsed * 0.6) * 0.08;
      }
      if (distToSandwich > 24) {
        this.playerWasFarSinceSeen = true;
      } else if (this.playerWasFarSinceSeen && distToSandwich < 18) {
        this.playerWasFarSinceSeen = false;
        this.store.setVignetteState('revisited');
        this._switchToAlternateVisitMode(st.benchVisits >= 2 ? 'alt_classmates' : 'alt_lunch');
      }
    } else if (this.vignettePhase === 'alt_lunch') {
      // Ibis quietly pecking near someone else's lunch bag
      const ibisHead = this.vignetteIbisMesh.userData.headPivot;
      if (ibisHead && !this.reducedMotion) {
        ibisHead.rotation.x = Math.max(0, Math.sin(elapsed * 1.9)) * 0.35;
      }
      if (distToSandwich > 26) {
        this.playerWasFarSinceSeen = true;
      } else if (this.playerWasFarSinceSeen && distToSandwich < 15) {
        this.playerWasFarSinceSeen = false;
        this._switchToAlternateVisitMode('alt_classmates');
      }
    } else if (this.vignettePhase === 'alt_classmates') {
      // Quiet alternate visit: two classmates comparing schedules
      if (distToSandwich < 10 && !this._altLineShownThisVisit) {
        this._altLineShownThisVisit = true;
        const line = SANDWICH_VIGNETTE.altVisitLines[st.benchVisits % SANDWICH_VIGNETTE.altVisitLines.length];
        if (this.vignetteBubbleEl) {
          this.vignetteBubbleEl.innerHTML = `<strong>Classmates:</strong> ${line}`;
        } else if (this.bubbleLayer) {
          this.vignetteBubbleEl = document.createElement('div');
          this.vignetteBubbleEl.className = 'npc-bubble vk-vignette-bubble';
          this.vignetteBubbleEl.innerHTML = `<strong>Classmates:</strong> ${line}`;
          this.bubbleLayer.appendChild(this.vignetteBubbleEl);
        }
        this.vignetteBubbleTarget.copy(this.altClassmatePos3D);
        this.vignetteBubbleTimer = 5.2;
      } else if (distToSandwich > 24) {
        this._altLineShownThisVisit = false;
      }
    }

    // Project vignette bubble if active
    if (this.vignetteBubbleTimer > 0 && this.vignetteBubbleEl) {
      this.vignetteBubbleTimer -= dt;
      if (this.vignetteBubbleTimer <= 0) {
        this.vignetteBubbleEl.style.display = 'none';
      } else {
        const proj = new THREE.Vector3(
          this.vignetteBubbleTarget.x,
          2.5,
          this.vignetteBubbleTarget.z
        ).project(camera);
        if (proj.z < 1.0 && proj.x > -1.05 && proj.x < 1.05 && proj.y > -1.05 && proj.y < 1.05) {
          const sx = (proj.x * 0.5 + 0.5) * viewportW;
          const sy = (-proj.y * 0.5 + 0.5) * viewportH;
          this.vignetteBubbleEl.style.display = 'block';
          this.vignetteBubbleEl.style.transform = `translate(-50%, -100%) translate(${Math.round(sx)}px, ${Math.round(sy)}px)`;
          this.vignetteBubbleEl.style.opacity = Math.min(1, this.vignetteBubbleTimer * 1.4).toFixed(2);
        } else {
          this.vignetteBubbleEl.style.display = 'none';
        }
      }
    }

    // 3. Fictional Architecture Instructor gently faces player when nearby or talking
    const distArch = this.archNpc.pos.distanceTo(playerPos3D);
    const desiredArchYaw = (this.archPaused || distArch < 9.5)
      ? Math.atan2(playerPos3D.x - this.archNpc.pos.x, playerPos3D.z - this.archNpc.pos.z)
      : this.archNpc.baseHeading;
    let diff = desiredArchYaw - this.archNpc.heading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.archNpc.heading += diff * Math.min(1, dt * 4.5);
    this.archNpc.mesh.rotation.y = this.archNpc.heading;

    // Update Milestone 1 SkinnedMesh AnimationMixers (distance-throttled for 60 FPS mobile!)
    if (this.tomasSkinned && this.sandwichStudent.visible && distToSandwich < 90) {
      this.tomasSkinned.controller.update(dt, distToSandwich);
    }
    if (this.archSkinned && distArch < 90) {
      this.archSkinned.controller.play(this.archPaused ? 'talk' : 'idle', { fadeDuration: 0.35 });
      this.archSkinned.controller.update(dt, distArch);
    }
    if (this.altClassmatesGroup.visible && distToSandwich < 90) {
      if (this.altMateASkinned) this.altMateASkinned.controller.update(dt, distToSandwich);
      if (this.altMateBSkinned) this.altMateBSkinned.controller.update(dt, distToSandwich);
    }
    if (this.exampleSkinned && this.exampleStudentMesh.visible) {
      const distEx = this.exampleStudentMesh.position.distanceTo(playerPos3D);
      this.exampleSkinned.controller.update(dt, distEx);
    }

    // 4. Subtle pulse on pinned destination approach ring
    if (this.pinMarker && this.pinMarker.visible && !this.reducedMotion) {
      const s = 1 + Math.sin(elapsed * 2.6) * 0.06;
      this.pinMarker.scale.set(s, 1, s);
    }

    // 5. Update Prof. Freer's temporary Arrival Radius Ring color (Inside = emerald, Outside = amber)
    if (this.radiusLabActive) {
      const m = this.getRadiusLabMetrics(playerPos2D);
      const col = m.arrived ? 0x4ade80 : 0xf59e0b;
      this.radiusRingMat.color.setHex(col);
      this.radiusFillMat.color.setHex(m.arrived ? 0x22c55e : 0xf59e0b);
      return m;
    }
    return null;
  }
}
