// High-Detail Multi-Variant 2-Tier LOD South Florida Botanical Tree System
// Mirrors the parkedCars.js distance-LOD instancing architecture:
// - Sculpted curved tapered trunks with root buttress flares & multi-level gnarled limbs
// - Volumetric bent-normal botanical leaf-sprig canopies with interior-to-exterior AO
// - 3D V-folded plumose Cuban Royal Palm fronds + glossy sculpted emerald crownshafts
// - GPU trade-wind flutter + warm backlit Miami sunlight translucency at locked 60 FPS!
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TREES, FLORA_SPECIES, to3D, registerPropCircle3D } from './campusData.js';
import {
  getSurfaceBumpTexture,
  getPalmTrunkTexture,
  getPalmCrownshaftTexture,
  getOakBarkTexture,
  getPoincianaBarkTexture,
  getSlashPineBarkTexture,
  getGumboBarkTexture,
  getPalmFrondTexture,
  getPalmettoFanTexture,
  getCoontieFrondTexture,
  getFoliageClusterTexture,
} from './textures.js';

function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

// Guarantee consistent non-indexed attributes (position, normal, uv, color) before merging.
function finalizePart(rawGeo, colorFn = null) {
  const geo = rawGeo.index ? rawGeo.toNonIndexed() : rawGeo;
  if (!geo.attributes.normal) geo.computeVertexNormals();
  const count = geo.attributes.position.count;
  if (!geo.attributes.uv) {
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(count * 2), 2));
  }
  const pos = geo.attributes.position;
  const colors = new Float32Array(count * 3);
  const tmp = new THREE.Color();
  for (let i = 0; i < count; i++) {
    if (colorFn) {
      colorFn(pos.getX(i), pos.getY(i), pos.getZ(i), tmp);
      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    } else {
      colors[i * 3] = 1;
      colors[i * 3 + 1] = 1;
      colors[i * 3 + 2] = 1;
    }
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return geo;
}

// Build a smooth organic tapered & curved branch/trunk with optional root buttress flare
// and optional bottle-swell profile (for Cuban Royal Palms).
function buildOrganicTube(points, {
  rStart = 0.45,
  rEnd = 0.12,
  tubularSegs = 10,
  radialSegs = 8,
  rootFlare = 0,
  flareLobes = 5,
  bottleSwell = 0,
  vRepeat = 2.5,
  aoBottom = 0.72,
  aoTop = 0.96,
  capEnd = false,
} = {}) {
  const curve = new THREE.CatmullRomCurve3(points);
  const frames = curve.computeFrenetFrames(tubularSegs, false);
  const ringStride = radialSegs + 1;
  const vertCount = (tubularSegs + 1) * ringStride;
  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const colors = new Float32Array(vertCount * 3);
  const indices = [];

  const P = new THREE.Vector3();
  const N = new THREE.Vector3();
  const B = new THREE.Vector3();

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    curve.getPointAt(t, P);
    N.copy(frames.normals[i]);
    B.copy(frames.binormals[i]);

    // Taper smoothly with optional royal-palm bottle bulge
    let baseR = THREE.MathUtils.lerp(rStart, rEnd, Math.pow(t, 0.88));
    if (bottleSwell > 0) {
      baseR *= 1 + bottleSwell * Math.sin(Math.pow(t, 0.72) * Math.PI);
    }

    // Subtle bark shading: darker near soil/root crevices & upper crown shadow
    const shade = THREE.MathUtils.lerp(aoBottom, aoTop, Math.min(1, t * 1.35));

    for (let j = 0; j <= radialSegs; j++) {
      const u = j / radialSegs;
      const ang = u * Math.PI * 2;
      let r = baseR;
      if (rootFlare > 0 && t < 0.24) {
        const ft = 1 - t / 0.24;
        const lobe = 0.58 + 0.42 * Math.cos(ang * flareLobes + t * 2.5);
        r *= 1 + rootFlare * ft * ft * lobe;
      }

      const cosA = Math.cos(ang);
      const sinA = Math.sin(ang);
      const vx = P.x + r * (cosA * N.x + sinA * B.x);
      const vy = P.y + r * (cosA * N.y + sinA * B.y);
      const vz = P.z + r * (cosA * N.z + sinA * B.z);

      const idx = i * ringStride + j;
      positions[idx * 3] = vx;
      positions[idx * 3 + 1] = vy;
      positions[idx * 3 + 2] = vz;
      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = t * vRepeat;

      // Slight furrow/buttress AO variation around circumference
      const radialShade = shade * (rootFlare > 0 && t < 0.24 ? (0.88 + 0.12 * Math.cos(ang * flareLobes)) : 1.0);
      colors[idx * 3] = radialShade;
      colors[idx * 3 + 1] = radialShade;
      colors[idx * 3 + 2] = radialShade;
    }
  }

  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * ringStride + j;
      const b = (i + 1) * ringStride + j;
      const c = (i + 1) * ringStride + j + 1;
      const d = i * ringStride + j + 1;
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const nonIndexed = geo.toNonIndexed();
  geo.dispose();

  if (capEnd) {
    const cap = new THREE.SphereGeometry(rEnd * 1.04, Math.max(6, radialSegs), 4);
    const tip = points[points.length - 1];
    cap.translate(tip.x, tip.y, tip.z);
    const capPart = finalizePart(cap, (_x, _y, _z, c) => c.setScalar(aoTop));
    const merged = mergeGeometries([nonIndexed, capPart]);
    nonIndexed.dispose();
    capPart.dispose();
    return merged;
  }
  return nonIndexed;
}

// Create a gently cupped botanical leaf-sprig card with volumetric radial-bent normals
// and interior-to-exterior canopy AO baked into vertex colors!
function buildVolumetricLeafCard({
  cx, cy, cz,
  sizeW, sizeH,
  rotX, rotY, rotZ,
  crownCenter,
  crownRadius,
  cupDepth = 0.18,
  tintHex = 0xffffff,
  minAo = 0.56,
  maxAo = 1.04,
  subdivs = 2,
}) {
  const raw = new THREE.PlaneGeometry(sizeW, sizeH, subdivs, subdivs);
  const pos = raw.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const nx = x / (sizeW * 0.5);
    const ny = y / (sizeH * 0.5);
    // Cup outward gently so cards read as organic boughs rather than razor-flat paper
    pos.setZ(i, -(nx * nx + ny * ny) * cupDepth);
  }

  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(cx, cy, cz),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rotX, rotY, rotZ, 'YXZ')),
    new THREE.Vector3(1, 1, 1)
  );
  raw.applyMatrix4(m);

  const geo = raw.toNonIndexed();
  raw.dispose();

  const p = geo.attributes.position;
  const normals = new Float32Array(p.count * 3);
  const colors = new Float32Array(p.count * 3);
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  const baseTint = new THREE.Color(tintHex);

  for (let i = 0; i < p.count; i++) {
    v.set(p.getX(i), p.getY(i), p.getZ(i));
    // Radial-outward + upward-biased hemisphere normal creates smooth, cohesive volumetric crown shading!
    n.copy(v).sub(crownCenter);
    const dist = n.length();
    if (dist > 0.001) n.divideScalar(dist);
    else n.set(0, 1, 0);
    n.y = n.y * 0.72 + 0.42;
    n.normalize();

    normals[i * 3] = n.x;
    normals[i * 3 + 1] = n.y;
    normals[i * 3 + 2] = n.z;

    // Bake soft canopy ambient occlusion: darker cool core -> warm bright top/outer leaves
    const heightFrac = THREE.MathUtils.clamp((v.y - (crownCenter.y - crownRadius * 0.65)) / (crownRadius * 1.45), 0, 1);
    const radialFrac = THREE.MathUtils.clamp(dist / (crownRadius * 1.05), 0, 1);
    const ao = THREE.MathUtils.lerp(minAo, maxAo, radialFrac * 0.55 + heightFrac * 0.45);
    colors[i * 3] = baseTint.r * ao;
    colors[i * 3 + 1] = baseTint.g * ao * (0.97 + heightFrac * 0.05);
    colors[i * 3 + 2] = baseTint.b * ao * (0.92 + (1 - heightFrac) * 0.08);
  }

  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return geo;
}

// =========================================================================
// 1. CUBAN ROYAL PALM (Roystonea regia) — 3 variants x 2 LODs
// =========================================================================
function buildRoyalPalmModel(variantIdx, close) {
  const rand = makeRng(1001 + variantIdx * 271);
  const trunkH = [10.8, 12.2, 9.8][variantIdx];
  const leanX = [0.42, -0.34, 0.58][variantIdx];
  const leanZ = [0.22, 0.36, -0.28][variantIdx];
  const shaftH = 2.05;

  // Gently curving smooth limestone trunk with authentic mid-lower bottle bulge & basal flare
  const trunkPts = [
    new THREE.Vector3(0, -0.35, 0),
    new THREE.Vector3(leanX * 0.14, trunkH * 0.25, leanZ * 0.14),
    new THREE.Vector3(leanX * 0.44, trunkH * 0.55, leanZ * 0.44),
    new THREE.Vector3(leanX * 0.78, trunkH * 0.82, leanZ * 0.78),
    new THREE.Vector3(leanX, trunkH, leanZ),
  ];
  const trunkGeo = buildOrganicTube(trunkPts, {
    rStart: 0.38,
    rEnd: 0.25,
    tubularSegs: close ? 12 : 6,
    radialSegs: close ? 12 : 7,
    rootFlare: 0.32,
    flareLobes: 6,
    bottleSwell: 0.22,
    vRepeat: 3.4,
    aoBottom: 0.74,
    aoTop: 0.96,
  });

  // Smooth glossy emerald-green crownshaft clasping the limestone trunk
  const shaftBase = trunkPts[trunkPts.length - 1];
  const shaftPts = [
    new THREE.Vector3(shaftBase.x, shaftBase.y - 0.14, shaftBase.z),
    new THREE.Vector3(shaftBase.x + leanX * 0.06, shaftBase.y + shaftH * 0.42, shaftBase.z + leanZ * 0.06),
    new THREE.Vector3(shaftBase.x + leanX * 0.1, shaftBase.y + shaftH, shaftBase.z + leanZ * 0.1),
  ];
  const shaftGeo = buildOrganicTube(shaftPts, {
    rStart: 0.30,
    rEnd: 0.21,
    tubularSegs: close ? 7 : 4,
    radialSegs: close ? 11 : 6,
    bottleSwell: 0.12,
    vRepeat: 1.0,
    aoBottom: 0.84,
    aoTop: 1.0,
    capEnd: true,
  });

  // 3D Arched Plumose Fronds (3 realistic vertical tiers!)
  const crownTop = shaftPts[shaftPts.length - 1];
  const frondParts = [];
  const tiers = close
    ? [
        { count: 7, pitch: 0.53, len: 4.72, width: 2.04, droop: 2.45, lift: 1.25, yOff: -0.22, ao: 0.82 },
        { count: 8, pitch: 0.06, len: 5.55, width: 2.38, droop: 2.15, lift: 1.85, yOff: -0.05, ao: 0.96 },
        { count: 5, pitch: -0.55, len: 4.35, width: 1.78, droop: 1.35, lift: 2.05, yOff: 0.12, ao: 1.05 },
        { count: 3, pitch: -1.08, len: 3.75, width: 1.1, droop: .42, lift: .65, yOff: 0, ao: 1.15 },
      ]
    : [
        { count: 5, pitch: 0.34, len: 5.2, width: 2.4, droop: 2.35, lift: 1.35, yOff: -0.18, ao: 0.86 },
        { count: 5, pitch: -0.18, len: 4.9, width: 2.2, droop: 1.75, lift: 1.9, yOff: 0.04, ao: 1.0 },
      ];

  const lenSegs = close ? 10 : 4;
  const wSegs = close ? 4 : 2;

  for (let ti = 0; ti < tiers.length; ti++) {
    const tier = tiers[ti];
    for (let f = 0; f < tier.count; f++) {
      const ang = (f / tier.count) * Math.PI * 2 + ti * 0.48 + (rand() - 0.5) * 0.24;
      const len = tier.len * (0.91 + rand() * 0.18);
      const wid = tier.width * (0.9 + rand() * 0.2);
      const pitch = tier.pitch + (rand() - 0.5) * 0.35;
      const roll = (rand() - 0.5) * 0.34;

      // Keep the spine continuous and fold the feathered edges independently.
      {
        const raw = new THREE.PlaneGeometry(wid, len, wSegs, lenSegs);
        const p = raw.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const fx = p.getX(i);
          const fy = p.getY(i);
          const t = (fy + len * 0.5) / len; // 0 at crownshaft -> 1 at frond tip
          const archY = Math.sin(t * Math.PI * 0.82) * tier.lift - t * t * tier.droop;
          // 3D V-dihedral leaflet fold across the rachis spine
          const lateral=fx*2/wid;
          const bend=t*(1-t)*Math.sin(ang*5.3)*1.26;
          const twist=Math.sin(t*5+ang*3)*.49;
          const fold=fx*twist - Math.abs(fx*lateral)*(.36+.24*t)
            + Math.abs(fx)*.13*Math.sin(t*27+ang+lateral);
          p.setXYZ(i, fx+bend, archY+fold, t*len*.94);
        }
        raw.computeVertexNormals();

        const mat = new THREE.Matrix4().compose(
          new THREE.Vector3(crownTop.x, crownTop.y + tier.yOff, crownTop.z),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, ang, roll, 'YXZ')),
          new THREE.Vector3(1, 1, 1)
        );
        raw.applyMatrix4(mat);
        const part = raw.toNonIndexed();
        raw.dispose();

        // Upward-biased smooth normals + AO gradient from crownshaft base to golden-lit tip
        const pos = part.attributes.position;
        const norm = part.attributes.normal;
        const col = new Float32Array(pos.count * 3);
        const nTmp = new THREE.Vector3();
        for (let i = 0; i < pos.count; i++) {
          const dx = pos.getX(i) - crownTop.x;
          const dy = pos.getY(i) - crownTop.y;
          const dz = pos.getZ(i) - crownTop.z;
          const rDist = Math.min(1, Math.hypot(dx, dz) / 4.8);
          nTmp.set(norm.getX(i) * 0.45 + dx * 0.12, norm.getY(i) * 0.45 + 0.65, norm.getZ(i) * 0.45 + dz * 0.12).normalize();
          norm.setXYZ(i, nTmp.x, nTmp.y, nTmp.z);
          const shade = (1+.12*Math.sin(ang*13))*tier.ao * (0.72 + rDist * 0.32 + Math.max(0, dy) * 0.04);
          col[i * 3] = shade;
          col[i * 3 + 1] = shade * (ti===0 ? .77 : 1);
          col[i * 3 + 2] = shade * 0.95;
        }
        part.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
        frondParts.push(part);
      }
    }
  }

  return {
    trunk: trunkGeo,
    shaft: shaftGeo,
    fronds: mergeGeometries(frondParts),
  };
}

// =========================================================================
// 2. SOUTHERN LIVE OAK (Quercus virginiana) — 3 gnarled cathedral variants x 2 LODs
// =========================================================================
function buildLiveOakModel(variantIdx, close) {
  const rand = makeRng(2021 + variantIdx * 389);
  const woodParts = [];
  const leafParts = [];
  const mossParts = [];

  const trunkH = [2.9, 3.25, 2.7][variantIdx];
  const trunkLeanX = [0.24, -0.32, 0.18][variantIdx];
  const trunkLeanZ = [-0.18, 0.22, 0.28][variantIdx];
  const crownCenter = new THREE.Vector3(trunkLeanX * 0.6, trunkH + 2.35, trunkLeanZ * 0.6);
  const crownRadius = 5.4;

  // Massive fluted root-buttressed gnarled trunk
  const forkPt = new THREE.Vector3(trunkLeanX, trunkH, trunkLeanZ);
  woodParts.push(buildOrganicTube([
    new THREE.Vector3(0, -0.35, 0),
    new THREE.Vector3(-trunkLeanX * 0.38, trunkH * 0.35, -trunkLeanZ * 0.28),
    forkPt,
  ], {
    rStart: 0.64,
    rEnd: 0.46,
    tubularSegs: close ? 8 : 4,
    radialSegs: close ? 10 : 6,
    rootFlare: 0.48,
    flareLobes: 6,
    vRepeat: 1.8,
    aoBottom: 0.66,
    aoTop: 0.86,
  }));

  // Interrupted forks give the live oak its broad, irregular scaffold.
  // The same joints anchor both detail levels, including the hanging moss.
  const scaffold=makeRng(51+variantIdx*71);
  if(close) {
    for(let i=0;i<7;i++) {
      const angle=i*2.4+variantIdx;
      const radial=(d,y)=>new THREE.Vector3(d*Math.cos(angle),y,d*Math.sin(angle));
      woodParts.push(buildOrganicTube([radial(.29,.85),radial(.58,.36),radial(1.06,.17),radial(1.42,-.06)],{
        rStart:.22,rEnd:.045,tubularSegs:4,radialSegs:5,vRepeat:.68,aoBottom:.62,aoTop:.72,
      }));
    }
  }
  const limbCount = 6;
  const boughTips = [];
  for (let b = 0; b < limbCount; b++) {
    const ang = b*2.4+variantIdx*.65+scaffold()*.45;
    const reach = 3.65 + scaffold()*1.65;
    const rise = 1.8 + scaffold()*1.9;
    const bend = (scaffold()-.5)*1.25;
    const p0 = forkPt.clone();
    p0.y -= .07+scaffold()*.89;
    function joint(t,lift,turn) {
      return new THREE.Vector3(p0.x+Math.cos(ang+turn)*reach*t,p0.y+lift,p0.z+Math.sin(ang+turn)*reach*t);
    }
    const elbow=joint(.22,.7+scaffold()*.48,bend);
    const p1=joint(.48,rise*.51+scaffold()*.56,bend*.37);
    const crook=joint(.78,rise*.59+scaffold()*.38,-bend*.14);
    const p2=joint(1,rise,0);
    woodParts.push(buildOrganicTube([p0,elbow,p1,crook,p2], {
      rStart:.32+scaffold()*.09,
      rEnd: 0.05,
      tubularSegs: close ? 7 : 3,
      radialSegs: close ? 7 : 5,
      vRepeat: 2.2,
      aoBottom: 0.72,
      aoTop: 0.84,
      capEnd: true,
    }));
    // Place foliage clusters at both outer tip and mid-bough for a lush, continuous Live Oak dome
    boughTips.push({ pos: p2, ang, r: 2.3 });
    boughTips.push({ pos: p1.clone().lerp(p2, 0.52).add(new THREE.Vector3(0, 0.45, 0)), ang, r: 2.0 });

    // Drape wispy Spanish Moss curtains beneath horizontal outer live-oak boughs!
    if (b % 2 === 0) {
      const mPos = crook;
      const mRaw = new THREE.PlaneGeometry(1.04, 2.05);
      const mRot = new THREE.Matrix4().compose(
        new THREE.Vector3(mPos.x, mPos.y - 1.02, mPos.z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ang + Math.PI * 0.5, 0, 'YXZ')),
        new THREE.Vector3(1, 1, 1)
      );
      mRaw.applyMatrix4(mRot);
      mossParts.push(finalizePart(mRaw, (_x, y, _z, c) => {
        const t = THREE.MathUtils.clamp((y - (mPos.y - 2.0)) / 2.0, 0, 1);
        c.setScalar(0.78 + t * 0.22);
      }));
      mRaw.dispose();
    }

    // Secondary forked sub-branches (gives realistic gnarled cathedral structure when looking up!)
    if (close) {
      for (const side of [-1, 1]) {
        const subAng = ang + side * (0.48 + rand() * 0.35);
        const subLen = 1.65 + rand() * 0.95;
        const s0 = side<0 ? p1 : crook;
        const s1 = new THREE.Vector3(
          s0.x + Math.cos(subAng) * subLen * 0.55,
          s0.y + 0.55 + rand() * 0.55,
          s0.z + Math.sin(subAng) * subLen * 0.55
        );
        const s2 = new THREE.Vector3(
          s0.x + Math.cos(subAng) * subLen,
          s0.y + 0.85 + rand() * 0.85,
          s0.z + Math.sin(subAng) * subLen
        );
        woodParts.push(buildOrganicTube([s0, s1, s2], {
          rStart: 0.12,
          rEnd: 0.024,
          tubularSegs: 4,
          radialSegs: 5,
          vRepeat: 1.5,
          aoBottom: 0.7,
          aoTop: 0.82,
          capEnd: true,
        }));
        boughTips.push({ pos: s2, ang: subAng, r: 1.8 });
      }
    }
  }

  // Central upper crown boughs
  boughTips.push({ pos: new THREE.Vector3(forkPt.x, forkPt.y + 3.1, forkPt.z), ang: 0, r: 2.65 });
  boughTips.push({ pos: new THREE.Vector3(forkPt.x + 1.2, forkPt.y + 2.65, forkPt.z - 1.0), ang: 1, r: 2.25 });
  boughTips.push({ pos: new THREE.Vector3(forkPt.x - 1.1, forkPt.y + 2.75, forkPt.z + 1.1), ang: 3, r: 2.25 });
  boughTips.push({ pos: new THREE.Vector3(forkPt.x - 1.1, forkPt.y + 2.55, forkPt.z - 1.1), ang: 4, r: 2.15 });

  // Volumetric cupped radial-normal leaf-sprig clusters distributed organically around every bough tip!
  const cardsPerTip = close ? 5 : 3;
  const tints = [0xffffff, 0xf2f7eb, 0xe8f0e2, 0xf7f5e8];
  for (const tip of boughTips) {
    for (let k = 0; k < cardsPerTip; k++) {
      const a = (k / cardsPerTip) * Math.PI * 2 + rand() * 1.1;
      const spread = (close ? 0.65 : 0.48) * tip.r * Math.sqrt(rand());
      const sz = (close ? 2.65 : 3.8) * (0.80 + rand() * 0.42) * (tip.r / 2.05);
      leafParts.push(buildVolumetricLeafCard({
        cx: tip.pos.x + Math.cos(a) * spread,
        cy: tip.pos.y + (rand() - 0.3) * 1.15,
        cz: tip.pos.z + Math.sin(a) * spread,
        sizeW: sz,
        sizeH: sz * (0.88 + rand() * 0.24),
        rotX: k%3===0 ? -1.38+rand()*.36 : (rand() - 0.5)*1.8,
        rotY: rand() * Math.PI * 2,
        rotZ: (rand() - 0.5) * 0.9,
        crownCenter,
        crownRadius,
        cupDepth: close ? 0.22 : 0.14,
        tintHex: tints[Math.floor(rand() * tints.length)],
        subdivs: close ? 2 : 1,
      }));
    }
  }

  return {
    wood: mergeGeometries(woodParts),
    leaves: mergeGeometries(leafParts),
    moss: mossParts.length ? mergeGeometries(mossParts) : null,
  };
}

// =========================================================================
// 3. ROYAL POINCIANA (Delonix regia — Wide Flat Umbrella Flamboyán!) — 2 variants x 2 LODs
// =========================================================================
function buildPoincianaModel(variantIdx, close) {
  const rand = makeRng(3037 + variantIdx * 419);
  const woodParts = [];
  const leafParts = [];

  const trunkH = [3.1, 3.35][variantIdx];
  const forkPt = new THREE.Vector3(variantIdx ? -0.18 : 0.16, trunkH, variantIdx ? 0.15 : -0.15);
  const crownCenter = new THREE.Vector3(forkPt.x, trunkH + 1.9, forkPt.z);
  const crownRadius = 5.9;

  // Smooth silvery buttressed trunk
  woodParts.push(buildOrganicTube([
    new THREE.Vector3(0, -0.35, 0),
    new THREE.Vector3(forkPt.x * 0.4, trunkH * 0.5, forkPt.z * 0.4),
    forkPt,
  ], {
    rStart: 0.52,
    rEnd: 0.36,
    tubularSegs: close ? 7 : 4,
    radialSegs: close ? 9 : 6,
    rootFlare: 0.45,
    flareLobes: 5,
    vRepeat: 1.6,
    aoBottom: 0.76,
    aoTop: 0.92,
  }));

  // Iconic wide, low-angle spreading limbs creating the unmistakable flat-topped umbrella silhouette!
  const boughTips = [];
  const limbCount = close ? 6 : 5;
  for (let b = 0; b < limbCount; b++) {
    const ang = (b / limbCount) * Math.PI * 2 + variantIdx * 0.5 + (rand() - 0.5) * 0.3;
    const reach = 4.2 + rand() * 1.15;
    const p0 = new THREE.Vector3(forkPt.x, forkPt.y - 0.18, forkPt.z);
    const p1 = new THREE.Vector3(p0.x + Math.cos(ang) * reach * 0.52, p0.y + 1.15, p0.z + Math.sin(ang) * reach * 0.52);
    const p2 = new THREE.Vector3(p0.x + Math.cos(ang) * reach, p0.y + 1.55 + (rand() - 0.5) * 0.32, p0.z + Math.sin(ang) * reach);
    woodParts.push(buildOrganicTube([p0, p1, p2], {
      rStart: 0.22,
      rEnd: 0.08,
      tubularSegs: close ? 6 : 3,
      radialSegs: close ? 6 : 5,
      vRepeat: 2.0,
      aoBottom: 0.78,
      aoTop: 0.9,
      capEnd: true,
    }));
    boughTips.push({ pos: p2, r: 2.1 });
    if (close) {
      for (const side of [-1, 1]) {
        const subAng = ang + side * 0.52;
        const s0 = p1.clone().lerp(p2, 0.45);
        const s1 = new THREE.Vector3(s0.x + Math.cos(subAng) * 1.85, p2.y + 0.28, s0.z + Math.sin(subAng) * 1.85);
        woodParts.push(buildOrganicTube([s0, s1], {
          rStart: 0.11,
          rEnd: 0.045,
          tubularSegs: 3,
          radialSegs: 5,
          capEnd: true,
        }));
        boughTips.push({ pos: s1, r: 1.65 });
      }
    }
  }
  boughTips.push({ pos: new THREE.Vector3(forkPt.x, forkPt.y + 2.15, forkPt.z), r: 2.6 });

  const cardsPerTip = close ? 4 : 2;
  for (const tip of boughTips) {
    for (let k = 0; k < cardsPerTip; k++) {
      const a = (k / cardsPerTip) * Math.PI * 2 + rand() * 0.9;
      const spread = tip.r * 0.58 * Math.sqrt(rand());
      const sz = (close ? 2.65 : 3.85) * (0.82 + rand() * 0.36);
      // Flatter horizontal umbrella tilt so the flamboyán reads as a broad spreading canopy!
      leafParts.push(buildVolumetricLeafCard({
        cx: tip.pos.x + Math.cos(a) * spread,
        cy: tip.pos.y + (rand() - 0.42) * 0.62,
        cz: tip.pos.z + Math.sin(a) * spread,
        sizeW: sz,
        sizeH: sz * 0.92,
        rotX: -Math.PI * 0.42 + (rand() - 0.5) * 0.55,
        rotY: rand() * Math.PI * 2,
        rotZ: (rand() - 0.5) * 0.45,
        crownCenter,
        crownRadius,
        cupDepth: 0.18,
        minAo: 0.64,
        maxAo: 1.06,
        subdivs: close ? 2 : 1,
      }));
    }
  }

  return {
    wood: mergeGeometries(woodParts),
    leaves: mergeGeometries(leafParts),
  };
}

// =========================================================================
// 4. SOUTH FLORIDA SLASH PINE (Pinus elliottii var. densa) — 2 variants x 2 LODs
// =========================================================================
function buildSlashPineModel(variantIdx, close) {
  const rand = makeRng(4051 + variantIdx * 503);
  const woodParts = [];
  const leafParts = [];

  const h = [13.8, 15.1][variantIdx];
  const leanX = [0.55, -0.45][variantIdx];
  const leanZ = [-0.25, 0.38][variantIdx];

  const trunkPts = [
    new THREE.Vector3(0, -0.35, 0),
    new THREE.Vector3(leanX * 0.25, h * 0.32, leanZ * 0.25),
    new THREE.Vector3(leanX * 0.62, h * 0.68, leanZ * 0.62),
    new THREE.Vector3(leanX, h, leanZ),
  ];
  woodParts.push(buildOrganicTube(trunkPts, {
    rStart: 0.34,
    rEnd: 0.11,
    tubularSegs: close ? 10 : 5,
    radialSegs: close ? 9 : 6,
    rootFlare: 0.28,
    flareLobes: 5,
    vRepeat: 4.0,
    aoBottom: 0.72,
    aoTop: 0.94,
    capEnd: true,
  }));

  const crownCenter = new THREE.Vector3(leanX * 0.85, h * 0.84, leanZ * 0.85);
  const crownRadius = 3.8;
  const curve = new THREE.CatmullRomCurve3(trunkPts);
  const boughCount = close ? 7 : 4;
  const tips = [];

  for (let b = 0; b < boughCount; b++) {
    const t = 0.64 + (b / Math.max(1, boughCount - 1)) * 0.32;
    const origin = curve.getPointAt(t);
    const ang = b * 2.39996 + variantIdx * 1.1;
    const len = (2.8 - (t - 0.64) * 3.8) * (0.85 + rand() * 0.3);
    const p1 = new THREE.Vector3(origin.x + Math.cos(ang) * len * 0.55, origin.y + 0.15, origin.z + Math.sin(ang) * len * 0.55);
    const p2 = new THREE.Vector3(origin.x + Math.cos(ang) * len, origin.y + 0.42 + rand() * 0.35, origin.z + Math.sin(ang) * len);
    woodParts.push(buildOrganicTube([origin, p1, p2], {
      rStart: 0.12,
      rEnd: 0.04,
      tubularSegs: close ? 4 : 2,
      radialSegs: 5,
      capEnd: true,
    }));
    tips.push({ pos: p2, r: 1.45 });
  }
  tips.push({ pos: new THREE.Vector3(leanX, h + 0.35, leanZ), r: 1.75 });

  const cardsPerTip = close ? 4 : 2;
  for (const tip of tips) {
    for (let k = 0; k < cardsPerTip; k++) {
      const a = (k / cardsPerTip) * Math.PI * 2 + rand();
      const spread = tip.r * 0.45 * Math.sqrt(rand());
      const sz = (close ? 2.15 : 3.0) * (0.8 + rand() * 0.38);
      leafParts.push(buildVolumetricLeafCard({
        cx: tip.pos.x + Math.cos(a) * spread,
        cy: tip.pos.y + (rand() - 0.3) * 0.55,
        cz: tip.pos.z + Math.sin(a) * spread,
        sizeW: sz,
        sizeH: sz * 0.82,
        rotX: (rand() - 0.5) * 1.1,
        rotY: rand() * Math.PI * 2,
        rotZ: (rand() - 0.5) * 0.7,
        crownCenter,
        crownRadius,
        cupDepth: 0.15,
        subdivs: close ? 2 : 1,
      }));
    }
  }

  return {
    wood: mergeGeometries(woodParts),
    leaves: mergeGeometries(leafParts),
  };
}

// =========================================================================
// 5. GUMBO-LIMBO ("Tourist Tree", Bursera simaruba) — 2 variants x 2 LODs
// =========================================================================
function buildGumboModel(variantIdx, close) {
  const rand = makeRng(5081 + variantIdx * 293);
  const woodParts = [];
  const leafParts = [];

  const h = [3.3, 3.6][variantIdx];
  const forkPt = new THREE.Vector3(variantIdx ? -0.45 : 0.48, h, variantIdx ? -0.22 : 0.25);
  const crownCenter = new THREE.Vector3(forkPt.x, h + 2.1, forkPt.z);
  const crownRadius = 4.2;

  // Iconic sinuous leaning copper-peeling trunk
  woodParts.push(buildOrganicTube([
    new THREE.Vector3(0, -0.35, 0),
    new THREE.Vector3(forkPt.x * 0.65, h * 0.48, forkPt.z * 0.3),
    forkPt,
  ], {
    rStart: 0.46,
    rEnd: 0.30,
    tubularSegs: close ? 8 : 4,
    radialSegs: close ? 9 : 6,
    rootFlare: 0.32,
    flareLobes: 5,
    vRepeat: 2.0,
    aoBottom: 0.78,
    aoTop: 0.96,
  }));

  const tips = [];
  const limbCount = close ? 5 : 4;
  for (let b = 0; b < limbCount; b++) {
    const ang = (b / limbCount) * Math.PI * 2 + variantIdx * 0.7 + (rand() - 0.5) * 0.35;
    const reach = 2.5 + rand() * 1.05;
    const p1 = new THREE.Vector3(forkPt.x + Math.cos(ang) * reach * 0.5, forkPt.y + 1.05, forkPt.z + Math.sin(ang) * reach * 0.5);
    const p2 = new THREE.Vector3(forkPt.x + Math.cos(ang) * reach, forkPt.y + 1.9 + rand() * 0.65, forkPt.z + Math.sin(ang) * reach);
    woodParts.push(buildOrganicTube([forkPt, p1, p2], {
      rStart: 0.19,
      rEnd: 0.07,
      tubularSegs: close ? 5 : 3,
      radialSegs: close ? 6 : 5,
      capEnd: true,
    }));
    tips.push({ pos: p2, r: 1.75 });
  }
  tips.push({ pos: new THREE.Vector3(forkPt.x, forkPt.y + 2.55, forkPt.z), r: 1.9 });

  const cardsPerTip = close ? 4 : 2;
  for (const tip of tips) {
    for (let k = 0; k < cardsPerTip; k++) {
      const a = (k / cardsPerTip) * Math.PI * 2 + rand();
      const spread = tip.r * 0.5 * Math.sqrt(rand());
      const sz = (close ? 2.2 : 3.1) * (0.82 + rand() * 0.36);
      leafParts.push(buildVolumetricLeafCard({
        cx: tip.pos.x + Math.cos(a) * spread,
        cy: tip.pos.y + (rand() - 0.35) * 0.8,
        cz: tip.pos.z + Math.sin(a) * spread,
        sizeW: sz,
        sizeH: sz * 0.92,
        rotX: (rand() - 0.5) * 1.1,
        rotY: rand() * Math.PI * 2,
        rotZ: (rand() - 0.5) * 0.8,
        crownCenter,
        crownRadius,
        cupDepth: 0.18,
        subdivs: close ? 2 : 1,
      }));
    }
  }

  return {
    wood: mergeGeometries(woodParts),
    leaves: mergeGeometries(leafParts),
  };
}

// =========================================================================
// 6. UNDERSTORY SPECIALTY FLORA (Bougainvillea, Saw Palmetto, Coontie)
// =========================================================================
function buildBougainvilleaPrototype(close) {
  const rand = makeRng(6113);
  const woodParts = [];
  const leafParts = [];
  const center = new THREE.Vector3(0, 1.0, 0);

  // Grounded mulch/soil mound underneath so plaza shrubs never float on bare concrete
  const mound = new THREE.CylinderGeometry(0.95, 1.18, 0.24, close ? 12 : 8);
  mound.translate(0, 0.1, 0);
  woodParts.push(finalizePart(mound, (_x, y, _z, c) => c.setRGB(0.45 + y * 0.4, 0.36 + y * 0.3, 0.28 + y * 0.2)));
  mound.dispose();

  // Short arching woody canes tucked cleanly inside the blooming canopy
  for (let c = 0; c < (close ? 5 : 3); c++) {
    const a = (c / 5) * Math.PI * 2 + rand() * 0.5;
    woodParts.push(buildOrganicTube([
      new THREE.Vector3(0, 0.05, 0),
      new THREE.Vector3(Math.cos(a) * 0.42, 0.58, Math.sin(a) * 0.42),
      new THREE.Vector3(Math.cos(a) * 0.78, 0.86 + rand() * 0.22, Math.sin(a) * 0.78),
    ], { rStart: 0.055, rEnd: 0.015, tubularSegs: 4, radialSegs: 4, capEnd: true }));
  }

  const cardCount = close ? 18 : 10;
  for (let i = 0; i < cardCount; i++) {
    const a = (i * 2.39996) + rand() * 0.4;
    const rad = Math.sqrt(i / cardCount) * 1.05;
    const y = 0.58 + (1 - rad / 1.3) * 0.78 + (rand() - 0.5) * 0.22;
    const sz = (close ? 1.32 : 1.58) * (0.84 + rand() * 0.34);
    leafParts.push(buildVolumetricLeafCard({
      cx: Math.cos(a) * rad,
      cy: y,
      cz: Math.sin(a) * rad,
      sizeW: sz,
      sizeH: sz * 0.9,
      rotX: (rand() - 0.5) * 1.15,
      rotY: rand() * Math.PI * 2,
      rotZ: (rand() - 0.5) * 0.8,
      crownCenter: center,
      crownRadius: 1.55,
      cupDepth: 0.14,
      minAo: 0.62,
      maxAo: 1.06,
      subdivs: close ? 2 : 1,
    }));
  }

  return {
    wood: mergeGeometries(woodParts),
    leaves: mergeGeometries(leafParts),
  };
}

function buildPalmettoPrototype(close) {
  const rand = makeRng(7211);
  const parts = [];
  const count = close ? 14 : 9;
  const center = new THREE.Vector3(0, 0.65, 0);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + (rand() - 0.5) * 0.22;
    const tier = i % 3;
    const pitch = 0.32 + tier * 0.26 + (rand() - 0.5) * 0.1;
    const sz = 1.48 + (2 - tier) * 0.16;
    const raw = new THREE.PlaneGeometry(sz, sz, 2, 2);
    const p = raw.attributes.position;
    for (let v = 0; v < p.count; v++) {
      const fx = p.getX(v);
      const fy = p.getY(v) + sz * 0.5;
      const t = fy / sz;
      // Arched pleated palmate fan bend
      p.setXYZ(v, fx, fy, -t * t * 0.34 - Math.abs(fx) * 0.18);
    }
    const mat = new THREE.Matrix4().compose(
      new THREE.Vector3(0, 0.04, 0),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, a, (rand() - 0.5) * 0.18, 'YXZ')),
      new THREE.Vector3(1, 1, 1)
    );
    raw.applyMatrix4(mat);
    const geo = raw.toNonIndexed();
    raw.dispose();
    const pos = geo.attributes.position;
    const norm = new Float32Array(pos.count * 3);
    const col = new Float32Array(pos.count * 3);
    const nTmp = new THREE.Vector3();
    for (let v = 0; v < pos.count; v++) {
      nTmp.set(pos.getX(v), pos.getY(v) + 0.45, pos.getZ(v)).sub(center).normalize();
      nTmp.y = Math.max(0.35, nTmp.y);
      nTmp.normalize();
      norm[v * 3] = nTmp.x;
      norm[v * 3 + 1] = nTmp.y;
      norm[v * 3 + 2] = nTmp.z;
      const ao = 0.72 + Math.min(1, pos.getY(v) / 1.35) * 0.3;
      col[v * 3] = ao;
      col[v * 3 + 1] = ao;
      col[v * 3 + 2] = ao;
    }
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    parts.push(geo);
  }
  return mergeGeometries(parts);
}

function buildCoontiePrototype(close) {
  const parts = [];
  const count = close ? 14 : 9;
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const raw = new THREE.PlaneGeometry(0.86, 1.85, 2, 5);
    const p = raw.attributes.position;
    for (let v = 0; v < p.count; v++) {
      const fx = p.getX(v);
      const fy = p.getY(v);
      const t = (fy + 0.925) / 1.85;
      p.setXYZ(v, fx, t * 1.18 - t * t * 0.36 - Math.abs(fx) * 0.14, Math.sin(t * Math.PI * 0.8) * 0.25 + t * 0.72);
    }
    raw.computeVertexNormals();
    const mat = new THREE.Matrix4().compose(
      new THREE.Vector3(0, 0.05, 0),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(i % 2 === 0 ? 0.14 : -0.1, a, 0, 'YXZ')),
      new THREE.Vector3(1, 1, 1)
    );
    raw.applyMatrix4(mat);
    parts.push(finalizePart(raw, (_x, y, _z, c) => c.setScalar(0.74 + Math.min(1, y / 1.0) * 0.28)));
    raw.dispose();
  }
  return mergeGeometries(parts);
}

// =========================================================================
// GPU WIND + WARM MIAMI SUN-BACKLIT FOLIAGE SHADER
// =========================================================================
function applyFoliageShader(mat, windUniform, atmosphere, { amp = 0.18, speed = 1.45, flutter = 0.05, key = 'leaf' } = {}) {
  mat.customProgramCacheKey = () => `foliage-${key}-${amp.toFixed(2)}`;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = windUniform;
    shader.uniforms.uSunDir = atmosphere.skyUniforms.uSunDir;
    shader.uniforms.uSunColor = atmosphere.skyUniforms.uSunColor;

    shader.vertexShader = `
      uniform float uWindTime;
      varying vec3 vFoliageWorldPos;
    ` + shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      vec3 instOrigin = vec3(0.0);
      #ifdef USE_INSTANCING
        instOrigin = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
      #endif
      float hWeight = clamp(position.y * 0.12, 0.0, 1.4);
      float wPhase = uWindTime * ${speed.toFixed(2)} + instOrigin.x * 0.14 + instOrigin.z * 0.11;
      float gust = sin(wPhase) + 0.35 * sin(wPhase * 2.3 + position.x * 0.7);
      transformed.x += gust * ${amp.toFixed(3)} * hWeight;
      transformed.z += cos(wPhase * 0.85) * ${(amp * 0.68).toFixed(3)} * hWeight;
      // Subtle high-frequency breeze flutter on leaf tips
      float leafRipple = sin(uWindTime * ${(speed * 2.9).toFixed(2)} + position.x * 2.1 + position.z * 1.9 + instOrigin.x);
      transformed.y += leafRipple * ${flutter.toFixed(3)} * clamp(position.y * 0.2, 0.0, 1.0);
      vec4 fWp = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        fWp = instanceMatrix * fWp;
      #endif
      vFoliageWorldPos = (modelMatrix * fWp).xyz;
      `
    );

    // Subtle warm backlit translucency when sunlight shines through palm fronds & tree canopies
    shader.fragmentShader = `
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      varying vec3 vFoliageWorldPos;
    ` + shader.fragmentShader.replace(
      '#include <dithering_fragment>',
      `vec3 fViewDir = normalize(cameraPosition - vFoliageWorldPos);
      float backLight = pow(max(dot(fViewDir, -normalize(uSunDir)), 0.0), 3.0);
      float sunUp = smoothstep(-0.05, 0.25, uSunDir.y);
      gl_FragColor.rgb += diffuseColor.rgb * uSunColor * backLight * 0.26 * sunUp;
      #include <dithering_fragment>
      `
    );
  };
  return mat;
}

// =========================================================================
// MAIN CAMPUS BOTANICAL BUILDER + DISTANCE-LOD UPDATER
// =========================================================================
export function buildCampusTrees(root, atmosphere, windUniform, isMobile) {
  const bumpTex = getSurfaceBumpTexture();
  const useBump = !isMobile;
  const leafShadow = !isMobile;

  // Materials (vertexColors enabled for baked interior-to-exterior AO + natural bark shading!)
  const palmTrunkMat = new THREE.MeshStandardMaterial({
    map: getPalmTrunkTexture(),
    bumpMap: useBump ? bumpTex : null,
    bumpScale: 0.05,
    roughness: 0.84,
    vertexColors: true,
  });
  const crownshaftMat = new THREE.MeshStandardMaterial({
    map: getPalmCrownshaftTexture(),
    roughness: 0.42,
    metalness: 0.04,
    vertexColors: true,
  });
  const palmFrondMat = applyFoliageShader(new THREE.MeshStandardMaterial({
    map: getPalmFrondTexture(),
    alphaTest: 0.29,
    roughness: 0.56,
    side: THREE.DoubleSide,
    vertexColors: true,
  }), windUniform, atmosphere, { amp: 0.24, speed: 1.55, flutter: 0.055, key: 'palm' });

  const oakBarkMat = new THREE.MeshStandardMaterial({
    map: getOakBarkTexture(),
    bumpMap: useBump ? bumpTex : null,
    bumpScale: 0.14,
    roughness: 0.94,
    vertexColors: true,
  });
  const oakLeafMat = applyFoliageShader(new THREE.MeshStandardMaterial({
    map: getFoliageClusterTexture('oak'),
    alphaTest: 0.40,
    roughness: 0.76,
    side: THREE.DoubleSide,
    vertexColors: true,
  }), windUniform, atmosphere, { amp: 0.11, speed: 1.25, flutter: 0.035, key: 'oak' });

  const mossMat = applyFoliageShader(new THREE.MeshStandardMaterial({
    map: getFoliageClusterTexture('moss'),
    alphaTest: 0.24,
    transparent: true,
    opacity: 0.86,
    roughness: 0.94,
    side: THREE.DoubleSide,
    vertexColors: true,
  }), windUniform, atmosphere, { amp: 0.22, speed: 1.85, flutter: 0.06, key: 'moss' });

  const poincBarkMat = new THREE.MeshStandardMaterial({
    map: getPoincianaBarkTexture(),
    roughness: 0.84,
    vertexColors: true,
  });
  const poincLeafMat = applyFoliageShader(new THREE.MeshStandardMaterial({
    map: getFoliageClusterTexture('poinciana'),
    alphaTest: 0.38,
    roughness: 0.68,
    side: THREE.DoubleSide,
    vertexColors: true,
  }), windUniform, atmosphere, { amp: 0.13, speed: 1.35, flutter: 0.04, key: 'poinc' });

  const pineBarkMat = new THREE.MeshStandardMaterial({
    map: getSlashPineBarkTexture(),
    bumpMap: useBump ? bumpTex : null,
    bumpScale: 0.14,
    roughness: 0.92,
    vertexColors: true,
  });
  const pineNeedleMat = applyFoliageShader(new THREE.MeshStandardMaterial({
    map: getFoliageClusterTexture('pine'),
    alphaTest: 0.36,
    roughness: 0.78,
    side: THREE.DoubleSide,
    vertexColors: true,
  }), windUniform, atmosphere, { amp: 0.10, speed: 1.3, flutter: 0.03, key: 'pine' });

  const gumboBarkMat = new THREE.MeshStandardMaterial({
    map: getGumboBarkTexture(),
    roughness: 0.36,
    metalness: 0.10,
    vertexColors: true,
  });
  const gumboLeafMat = applyFoliageShader(new THREE.MeshStandardMaterial({
    map: getFoliageClusterTexture('gumbo'),
    alphaTest: 0.38,
    roughness: 0.60,
    side: THREE.DoubleSide,
    vertexColors: true,
  }), windUniform, atmosphere, { amp: 0.12, speed: 1.4, flutter: 0.04, key: 'gumbo' });

  const palmettoMat = new THREE.MeshStandardMaterial({
    map: getPalmettoFanTexture(),
    alphaTest: 0.36,
    roughness: 0.68,
    side: THREE.DoubleSide,
    vertexColors: true,
  });
  const bougMat = new THREE.MeshStandardMaterial({
    map: getFoliageClusterTexture('bougainvillea'),
    alphaTest: 0.34,
    roughness: 0.64,
    side: THREE.DoubleSide,
    vertexColors: true,
  });
  const coontieMat = new THREE.MeshStandardMaterial({
    map: getCoontieFrondTexture(),
    alphaTest: 0.36,
    roughness: 0.44,
    side: THREE.DoubleSide,
    vertexColors: true,
  });
  const fallenPetalsMat = new THREE.MeshBasicMaterial({
    map: getFoliageClusterTexture('poinciana'),
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });

  // Collect instances per species & variant (mirrors parkedCars.js)
  const speciesDefs = [
    {
      id: 'palm',
      variants: 3,
      build: buildRoyalPalmModel,
      parts: (m) => [
        { geo: m.trunk, mat: palmTrunkMat, cast: true, recv: true },
        { geo: m.shaft, mat: crownshaftMat, cast: false, recv: true },
        { geo: m.fronds, mat: palmFrondMat, cast: leafShadow, recv: false },
      ],
      tints: [0xffffff, 0xf6faef, 0xfefdf4, 0xedf5e4],
    },
    {
      id: 'oak',
      variants: 3,
      build: buildLiveOakModel,
      parts: (m) => [
        { geo: m.wood, mat: oakBarkMat, cast: true, recv: true },
        { geo: m.leaves, mat: oakLeafMat, cast: leafShadow, recv: true },
        ...(m.moss ? [{ geo: m.moss, mat: mossMat, cast: false, recv: false }] : []),
      ],
      tints: [0xffffff, 0xf2f7ea, 0xe9f2e4, 0xf7f5e6],
    },
    {
      id: 'poinciana',
      variants: 2,
      build: buildPoincianaModel,
      parts: (m) => [
        { geo: m.wood, mat: poincBarkMat, cast: true, recv: true },
        { geo: m.leaves, mat: poincLeafMat, cast: leafShadow, recv: true },
      ],
      tints: [0xffffff, 0xfff4ee, 0xffeae4],
    },
    {
      id: 'pine',
      variants: 2,
      build: buildSlashPineModel,
      parts: (m) => [
        { geo: m.wood, mat: pineBarkMat, cast: true, recv: true },
        { geo: m.leaves, mat: pineNeedleMat, cast: leafShadow, recv: false },
      ],
      tints: [0xffffff, 0xf1f7ee, 0xeaf2ea],
    },
    {
      id: 'gumbo',
      variants: 2,
      build: buildGumboModel,
      parts: (m) => [
        { geo: m.wood, mat: gumboBarkMat, cast: true, recv: true },
        { geo: m.leaves, mat: gumboLeafMat, cast: leafShadow, recv: true },
      ],
      tints: [0xffffff, 0xf5fae8, 0xeef7e4],
    },
  ];

  const buckets = new Map();
  for (const s of speciesDefs) {
    buckets.set(s.id, Array.from({ length: s.variants }, () => []));
  }

  const petalMatrices = [];
  const tmpPos = new THREE.Vector3();
  const tmpQuat = new THREE.Quaternion();
  const tmpScale = new THREE.Vector3();

  for (const t of TREES) {
    const p = to3D(t.x, t.y, 0);
    const scale = Math.max(0.82, t.radius / 22);
    registerPropCircle3D(p.x, p.z, (t.kind === 'oak' ? 0.68 : 0.46) * scale);

    const kind = buckets.has(t.kind) ? t.kind : 'oak';
    const variants = buckets.get(kind);
    const vIdx = (t.seed >>> 0) % variants.length;
    const yaw = ((t.seed * 0.6180339) % 1) * Math.PI * 2;
    const hVar = 0.92 + ((t.seed % 17) / 17) * 0.18;
    const wVar = 0.93 + ((t.seed % 13) / 13) * 0.16;

    const matrix = new THREE.Matrix4().compose(
      tmpPos.set(p.x, 0, p.z),
      tmpQuat.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw),
      tmpScale.set(scale * wVar, scale * hVar, scale * wVar)
    );
    const specDef = speciesDefs.find((d) => d.id === kind);
    const tint = new THREE.Color(specDef.tints[(t.seed >>> 2) % specDef.tints.length]);
    variants[vIdx].push({ x: p.x, z: p.z, matrix, tint });

    if (kind === 'poinciana') {
      const pm = new THREE.Matrix4().compose(
        new THREE.Vector3(p.x, 0.07, p.z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, yaw, 0, 'YXZ')),
        new THREE.Vector3(7.6 * scale, 7.6 * scale, 1)
      );
      petalMatrices.push(pm);
    }
  }

  // Add Gumbo-Limbo specimens from FLORA_SPECIES into the gumbo LOD buckets
  for (const sp of FLORA_SPECIES) {
    if (sp.id !== 'gumbo_limbo') continue;
    const variants = buckets.get('gumbo');
    sp.spawns.forEach(([fx, fy], idx) => {
      const p = to3D(fx, fy, 0);
      registerPropCircle3D(p.x, p.z, 0.55);
      const yaw = idx * 1.9 + 0.4;
      const matrix = new THREE.Matrix4().compose(
        new THREE.Vector3(p.x, 0, p.z),
        new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw),
        new THREE.Vector3(1.05, 1.05, 1.05)
      );
      variants[idx % variants.length].push({ x: p.x, z: p.z, matrix, tint: new THREE.Color(0xffffff) });
    });
  }

  // Fallen Royal Poinciana blossoms on ground
  if (petalMatrices.length > 0) {
    const petalMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), fallenPetalsMat, petalMatrices.length);
    petalMatrices.forEach((m, i) => petalMesh.setMatrixAt(i, m));
    petalMesh.instanceMatrix.needsUpdate = true;
    root.add(petalMesh);
  }

  // Build 2-tier LOD InstancedMeshes (far = 0, near = 1) for every species & variant!
  const lodGroups = [];
  for (const def of speciesDefs) {
    const variantLists = buckets.get(def.id);
    for (let vIdx = 0; vIdx < def.variants; vIdx++) {
      const items = variantLists[vIdx];
      if (!items.length) continue;

      const levels = [false, true].map((close) => {
        const model = def.build(vIdx, close);
        return def.parts(model).map((part, pIdx) => {
          const mesh = new THREE.InstancedMesh(part.geo, part.mat, items.length);
          mesh.name = `${def.id}_v${vIdx}_${close ? 'near' : 'far'}_${pIdx}`;
          mesh.castShadow = close ? part.cast : (pIdx === 0 && !isMobile);
          mesh.receiveShadow = part.recv;
          mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
          mesh.count = 0;
          root.add(mesh);
          return { mesh, tintLeaves: pIdx === 1 || (def.id === 'palm' && pIdx === 2) };
        });
      });

      lodGroups.push({ items, levels });
    }
  }

  // Understory Native South Florida Plants (Saw Palmetto, Bougainvillea, Coontie) — static GPU instanced
  for (const sp of FLORA_SPECIES) {
    if (sp.id === 'saw_palmetto') {
      const beds = [
        [96, 125], [97, 126], [96, 144], [97, 143], [72, 130], [71, 129],
        [151, 12.5, 1], [157, 12.5, 1], [162, 12.5, 1], [180, 12.5, 1], [186, 12.5, 1],
      ];
      const spots = sp.spawns.map(([fx, fy]) => to3D(fx, fy));
      for (const [x, z, y = 0] of beds) spots.push({ x, y, z });
      const geo = buildPalmettoPrototype(!isMobile);
      const im = new THREE.InstancedMesh(geo, palmettoMat, spots.length);
      spots.forEach((p, i) => {
        const sc = 0.92 + (i % 3) * 0.1;
        im.setMatrixAt(i, new THREE.Matrix4().compose(
          new THREE.Vector3(p.x, p.y, p.z),
          new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), i * 1.7),
          new THREE.Vector3(sc, sc, sc)
        ));
      });
      im.instanceMatrix.needsUpdate = true;
      im.receiveShadow = true;
      root.add(im);
    } else if (sp.id === 'bougainvillea') {
      const proto = buildBougainvilleaPrototype(!isMobile);
      const woodIm = new THREE.InstancedMesh(proto.wood, oakBarkMat, sp.spawns.length);
      const leafIm = new THREE.InstancedMesh(proto.leaves, bougMat, sp.spawns.length);
      sp.spawns.forEach(([fx, fy], i) => {
        const p = to3D(fx, fy, 0);
        const m = new THREE.Matrix4().compose(
          new THREE.Vector3(p.x, 0, p.z),
          new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), i * 2.1),
          new THREE.Vector3(1.08, 1.05, 1.08)
        );
        woodIm.setMatrixAt(i, m);
        leafIm.setMatrixAt(i, m);
      });
      woodIm.instanceMatrix.needsUpdate = true;
      leafIm.instanceMatrix.needsUpdate = true;
      leafIm.castShadow = !isMobile;
      leafIm.receiveShadow = true;
      root.add(woodIm, leafIm);
    } else if (sp.id === 'coontie') {
      const geo = buildCoontiePrototype(!isMobile);
      const im = new THREE.InstancedMesh(geo, coontieMat, sp.spawns.length);
      sp.spawns.forEach(([fx, fy], i) => {
        const p = to3D(fx, fy, 0);
        im.setMatrixAt(i, new THREE.Matrix4().compose(
          new THREE.Vector3(p.x, 0, p.z),
          new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), i * 1.3),
          new THREE.Vector3(1, 1, 1)
        ));
      });
      im.instanceMatrix.needsUpdate = true;
      im.receiveShadow = true;
      root.add(im);
    }
  }

  // Distance-based LOD switcher (refreshes only when player moves > 3m!)
  let lastX = Infinity;
  let lastZ = Infinity;
  const nearDist = isMobile ? 32 : 56;
  const farDist = isMobile ? 165 : 320;
  const nearSq = nearDist * nearDist;
  const farSq = farDist * farDist;

  function update(pos) {
    if (!pos) return;
    if ((pos.x - lastX) ** 2 + (pos.z - lastZ) ** 2 < 9) return;
    lastX = pos.x;
    lastZ = pos.z;

    for (const group of lodGroups) {
      for (const level of group.levels) {
        for (const entry of level) entry.mesh.count = 0;
      }

      for (const item of group.items) {
        const dSq = (item.x - lastX) ** 2 + (item.z - lastZ) ** 2;
        if (dSq > farSq) continue;
        const level = group.levels[dSq < nearSq ? 1 : 0];
        const idx = level[0].mesh.count;
        for (const entry of level) {
          entry.mesh.setMatrixAt(idx, item.matrix);
          if (entry.tintLeaves) entry.mesh.setColorAt(idx, item.tint);
          entry.mesh.count = idx + 1;
        }
      }

      for (const level of group.levels) {
        for (const entry of level) {
          const m = entry.mesh;
          m.visible = m.count > 0;
          if (!m.visible) continue;
          m.instanceMatrix.needsUpdate = true;
          if (m.instanceColor) m.instanceColor.needsUpdate = true;
          m.computeBoundingSphere();
        }
      }
    }
  }

  // Prime LOD around Fred Shaw Plaza spawn immediately so frame 0 is already populated!
  update(to3D(1500, 1140, 0));
  return update;
}
