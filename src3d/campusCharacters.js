// Shared Mobile-First SkinnedMesh Character Factory for MDC Kendall 3D
// Loads student_female.glb & student_male.glb ONCE, retargets all campus animations
// ONCE per archetype, shares geometry & clips across all instances via SkeletonUtils.clone(),
// applies surgical UV-atlas retexturing (erasing RPM logos, giving the player an exclusive
// MDC 305 hero look, giving professors tailored blazers/ties/scarves/dress shoes/mature hair,
// and giving students diverse casual Miami wardrobes), and attaches bone-parented accessories!

import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  CharacterAssetPipeline,
  SkinnedCharacterController,
} from './characterPipeline.js';

const FEMALE_NAMES = new Set([
  'sofia', 'camila', 'valeria', 'yanelis', 'gaby', 'isabella', 'lia', 'elena',
  'theresa', 'kendra', 'prof. elena morales', 'dr. theresa chormanski', 'dr. kendra t. merchant',
  'ines', 'inés', 'celia', 'maya', 'dani', 'luz', 'tess', 'yara', 'zuri', 'vale',
  'nina', 'bea', 'jules', 'imani', 'lina', 'alma', 'sasha', 'nia', 'mari',
]);

export function inferArchetype(def = {}) {
  if (def.archetype === 'female' || def.archetype === 'male') return def.archetype;
  const first = String(def.name || '').trim().toLowerCase().split(/\s+/)[0];
  const full = String(def.name || '').trim().toLowerCase();
  if (FEMALE_NAMES.has(first) || FEMALE_NAMES.has(full)) return 'female';
  return 'male';
}

function hexToRgb(hex) {
  return [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
}

function hexToCss(hex) {
  return '#' + (hex & 0xffffff).toString(16).padStart(6, '0');
}

function recolorRegion(data, w, h, x0f, y0f, x1f, y1f, targetHex, {
  baseMid = 0.5,
  contrast = 1.0,
  minLum = 0.015,
  tweed = false,
  skipWarmSkin = false,
} = {}) {
  const x0 = Math.max(0, Math.floor(x0f * w));
  const y0 = Math.max(0, Math.floor(y0f * h));
  const x1 = Math.min(w, Math.ceil(x1f * w));
  const y1 = Math.min(h, Math.ceil(y1f * h));
  const [tr, tg, tb] = hexToRgb(targetHex);

  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const i = (y * w + x) * 4;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      if (lum < minLum) continue;
      if (skipWarmSkin && (r - b) > 28 && r > 125 && g > 75) continue;

      let shade = 1.0 + ((lum - baseMid) / Math.max(0.12, baseMid)) * 0.48 * contrast;
      shade = Math.max(0.46, Math.min(1.22, shade));
      if (tweed) {
        const weave = (((x + y) & 3) === 0 ? 1.06 : (((x - y) & 3) === 0 ? 0.94 : 1.0));
        shade *= weave;
      }
      data[i] = Math.min(255, Math.max(0, Math.round(tr * shade * 255)));
      data[i + 1] = Math.min(255, Math.max(0, Math.round(tg * shade * 255)));
      data[i + 2] = Math.min(255, Math.max(0, Math.round(tb * shade * 255)));
    }
  }
}

// Surgical UV-atlas retexturing for BOTH student_male.glb & student_female.glb:
// - Erases repetitive "READY PLAYER ME" logos cleanly
// - Recolors shirt, pants, shoes & hair independently without touching face/eyes/skin
// - Paints tailored professor blazers (lapels, crisp dress shirt, tie/scarf, buttons, MDC lanyard)
// - Paints exclusive MDC 305 varsity graphic strictly for the player hero!
function buildCharacterAtlasTexture(sourceTex, {
  archetype = 'male',
  shirtColor = 0x3b82f6,
  pantsColor = 0x1e293b,
  shoesColor = null,
  hairColor = null,
  accentColor = 0xf5c642,
  isProfessor = false,
  isHero = false,
  maxSize = 1024,
} = {}) {
  const img = sourceTex?.image;
  if (!img || !img.width || !img.height) return sourceTex;

  const w = Math.min(maxSize, img.width);
  const h = Math.min(maxSize, img.height);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, w, h);

  // 1. Heal/erase the repetitive "READY PLAYER ME" chest & back logos using clean cloth right below!
  ctx.drawImage(
    canvas,
    Math.floor(0.14 * w), Math.floor(0.77 * h), Math.floor(0.105 * w), Math.floor(0.08 * h),
    Math.floor(0.14 * w), Math.floor(0.678 * h), Math.floor(0.105 * w), Math.floor(0.082 * h)
  );
  ctx.drawImage(
    canvas,
    Math.floor(0.315 * w), Math.floor(0.785 * h), Math.floor(0.145 * w), Math.floor(0.095 * h),
    Math.floor(0.315 * w), Math.floor(0.672 * h), Math.floor(0.145 * w), Math.floor(0.102 * h)
  );

  const imgData = ctx.getImageData(0, 0, w, h);
  const d = imgData.data;

  // 2. Recolor Shirt UV quadrant [0..0.50, 0.50..1.00]
  const isMale = archetype === 'male';
  recolorRegion(d, w, h, 0.0, 0.50, 0.50, 1.0, shirtColor, {
    baseMid: isMale ? 0.19 : 0.78,
    contrast: isMale ? 0.88 : 1.0,
    minLum: isMale ? 0.03 : 0.08,
    tweed: isProfessor,
  });

  // 3. Recolor Pants UV region
  if (pantsColor !== null && pantsColor !== undefined) {
    if (isMale) {
      recolorRegion(d, w, h, 0.50, 0.0, 0.75, 0.25, pantsColor, { baseMid: 0.14, contrast: 0.85, minLum: 0.025 });
    } else {
      recolorRegion(d, w, h, 0.50, 0.0, 1.0, 0.50, pantsColor, { baseMid: 0.14, contrast: 0.85, minLum: 0.025 });
    }
  }

  // 4. Recolor Shoes UV region (dark leather dress shoes for professors, or tinted sneakers)
  if (shoesColor !== null && shoesColor !== undefined) {
    if (isMale) {
      recolorRegion(d, w, h, 0.50, 0.25, 1.0, 0.75, shoesColor, { baseMid: 0.82, contrast: 0.9, minLum: 0.04 });
    } else {
      recolorRegion(d, w, h, 0.75, 0.50, 1.0, 0.75, shoesColor, { baseMid: 0.26, contrast: 0.85, minLum: 0.03 });
    }
  }

  // 5. Recolor Hair swatch [0.75..0.875, 0.875..1.0] + scalp hair strip [0..0.50, 0..0.21]
  if (hairColor !== null && hairColor !== undefined) {
    recolorRegion(d, w, h, 0.75, 0.875, 0.875, 1.0, hairColor, { baseMid: 0.18, contrast: 0.5, minLum: 0.01 });
    recolorRegion(d, w, h, 0.0, 0.0, 0.50, 0.215, hairColor, {
      baseMid: 0.22,
      contrast: 0.55,
      minLum: 0.01,
      skipWarmSkin: true,
    });
  }

  ctx.putImageData(imgData, 0, 0);

  // 6. Paint Role-Specific Garment Details onto the Front & Back Torso UV!
  // Front torso center sits at x ≈ 0.131*w, collar at y ≈ 0.635*h, waist hem at y ≈ 0.955*h
  // Back torso center sits at x ≈ 0.382*w
  const fCx = 0.131 * w;
  const bCx = 0.382 * w;

  if (isProfessor) {
    // --- TAILORED FACULTY BLAZER: crisp white/ivory collared shirt V, notched lapels, tie/scarf, buttons & MDC lanyard ---
    const vTopY = 0.625 * h;
    const vBotY = 0.825 * h;
    const vHalfW = 0.048 * w;

    // Crisp white/ivory collared dress shirt V-insert
    ctx.fillStyle = isMale ? '#f6f7fb' : '#faf5eb';
    ctx.beginPath();
    ctx.moveTo(fCx - vHalfW, vTopY);
    ctx.lineTo(fCx + vHalfW, vTopY);
    ctx.lineTo(fCx, vBotY);
    ctx.closePath();
    ctx.fill();

    // Subtle dress-shirt collar wings
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.28)';
    ctx.lineWidth = Math.max(1.5, w * 0.0025);
    ctx.beginPath();
    ctx.moveTo(fCx - vHalfW * 0.82, vTopY + 0.012 * h);
    ctx.lineTo(fCx - vHalfW * 0.22, vTopY + 0.055 * h);
    ctx.lineTo(fCx, vTopY + 0.032 * h);
    ctx.lineTo(fCx + vHalfW * 0.22, vTopY + 0.055 * h);
    ctx.lineTo(fCx + vHalfW * 0.82, vTopY + 0.012 * h);
    ctx.stroke();

    if (isMale) {
      // Classic academic striped silk necktie!
      const tieCol = hexToCss(accentColor || 0x8b1e3f);
      ctx.fillStyle = tieCol;
      ctx.beginPath();
      ctx.moveTo(fCx - 0.011 * w, vTopY + 0.025 * h);
      ctx.lineTo(fCx + 0.011 * w, vTopY + 0.025 * h);
      ctx.lineTo(fCx + 0.016 * w, vBotY - 0.02 * h);
      ctx.lineTo(fCx, vBotY + 0.004 * h);
      ctx.lineTo(fCx - 0.016 * w, vBotY - 0.02 * h);
      ctx.closePath();
      ctx.fill();
      // Diagonal regimental tie stripes
      ctx.strokeStyle = 'rgba(255, 245, 220, 0.48)';
      ctx.lineWidth = Math.max(1.2, w * 0.0025);
      for (let sy = vTopY + 0.045 * h; sy < vBotY - 0.02 * h; sy += 0.024 * h) {
        ctx.beginPath();
        ctx.moveTo(fCx - 0.012 * w, sy);
        ctx.lineTo(fCx + 0.012 * w, sy + 0.012 * h);
        ctx.stroke();
      }
      // Tie knot
      ctx.fillStyle = tieCol;
      ctx.fillRect(fCx - 0.011 * w, vTopY + 0.018 * h, 0.022 * w, 0.02 * h);
    } else {
      // Draped professorial silk scarf + gold pin for female faculty
      const scarfCol = hexToCss(accentColor || 0x0f766e);
      ctx.strokeStyle = scarfCol;
      ctx.lineWidth = Math.max(5, w * 0.014);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(fCx - vHalfW * 0.72, vTopY + 0.018 * h);
      ctx.quadraticCurveTo(fCx, vTopY + 0.095 * h, fCx + vHalfW * 0.72, vTopY + 0.018 * h);
      ctx.stroke();
      ctx.fillStyle = '#e5c158';
      ctx.beginPath();
      ctx.arc(fCx + 0.018 * w, vTopY + 0.08 * h, 0.006 * w, 0, Math.PI * 2);
      ctx.fill();
    }

    // Structured notched blazer lapels flanking the V-opening
    ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(fCx + side * vHalfW, vTopY);
      ctx.lineTo(fCx + side * (vHalfW + 0.028 * w), vTopY + 0.072 * h);
      ctx.lineTo(fCx + side * (vHalfW * 0.5), vTopY + 0.125 * h);
      ctx.lineTo(fCx, vBotY);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = Math.max(1.2, w * 0.002);
      ctx.stroke();
    }

    // Center blazer seam + 2 horn jacket buttons
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.42)';
    ctx.lineWidth = Math.max(1.5, w * 0.0024);
    ctx.beginPath();
    ctx.moveTo(fCx, vBotY);
    ctx.lineTo(fCx, 0.945 * h);
    ctx.stroke();

    for (const by of [0.852, 0.902]) {
      ctx.fillStyle = '#271e18';
      ctx.beginPath();
      ctx.arc(fCx + 0.011 * w, by * h, 0.0072 * w, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,240,210,0.35)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Crisp off-white pocket square on left chest (avoids bloom glare)
    ctx.fillStyle = '#dce4ef';
    ctx.fillRect(fCx + 0.044 * w, 0.728 * h, 0.032 * w, 0.011 * h);
    ctx.strokeStyle = 'rgba(15,23,42,0.4)';
    ctx.lineWidth = Math.max(1.2, w * 0.002);
    ctx.beginPath();
    ctx.moveTo(fCx + 0.040 * w, 0.739 * h);
    ctx.lineTo(fCx + 0.080 * w, 0.739 * h);
    ctx.stroke();

    // MDC Faculty ID Lanyard + Badge on chest!
    ctx.strokeStyle = '#1d4ed8';
    ctx.lineWidth = Math.max(2, w * 0.0042);
    ctx.beginPath();
    ctx.moveTo(fCx - 0.032 * w, vTopY + 0.006 * h);
    ctx.lineTo(fCx - 0.022 * w, 0.802 * h);
    ctx.lineTo(fCx + 0.028 * w, vTopY + 0.006 * h);
    ctx.stroke();
    ctx.fillStyle = '#dce4ef';
    ctx.fillRect(fCx - 0.034 * w, 0.802 * h, 0.024 * w, 0.034 * h);
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(fCx - 0.034 * w, 0.802 * h, 0.024 * w, 0.01 * h);
  } else if (isHero) {
    // --- EXCLUSIVE PLAYER HERO LOOK: MDC 305 Varsity Crest + Shoulder Stripes (NEVER on any NPC!) ---
    const stripeCol = hexToCss(accentColor || 0xf5c642);

    // Bold varsity sleeve/shoulder stripes (visible in sleeve quadrant [0..0.5, 0.5..0.63])
    ctx.fillStyle = stripeCol;
    ctx.fillRect(0.01 * w, 0.562 * h, 0.48 * w, 0.018 * h);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0.01 * w, 0.584 * h, 0.48 * w, 0.009 * h);

    // Front chest varsity band + crisp "MDC" crest
    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.fillRect(fCx - 0.082 * w, 0.706 * h, 0.164 * w, 0.008 * h);
    ctx.fillStyle = stripeCol;
    ctx.fillRect(fCx - 0.082 * w, 0.778 * h, 0.164 * w, 0.008 * h);
    ctx.font = `900 ${Math.round(0.044 * w)}px Arial, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('MDC', fCx, 0.744 * h);

    // Back torso varsity emblem ("SHARKS / 305") — unmistakable in 3rd-person view!
    ctx.fillStyle = stripeCol;
    ctx.font = `900 ${Math.round(0.026 * w)}px Arial, sans-serif`;
    ctx.fillText('KENDALL', bCx, 0.692 * h);
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${Math.round(0.064 * w)}px Arial, sans-serif`;
    ctx.fillText('305', bCx, 0.752 * h);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = sourceTex.colorSpace || THREE.SRGBColorSpace;
  tex.flipY = sourceTex.flipY;
  tex.wrapS = sourceTex.wrapS;
  tex.wrapT = sourceTex.wrapT;
  tex.anisotropy = Math.min(4, sourceTex.anisotropy || 4);
  tex.needsUpdate = true;
  return tex;
}

// =========================================================================
// BONE-PARENTED 3D ACCESSORIES (Hero Cap, Matte Canvas Backpack, Faculty Satchel, Glasses, Beard)
// =========================================================================
let sharedContactShadowTex = null;
function getSoftContactShadowTexture() {
  if (sharedContactShadowTex) return sharedContactShadowTex;
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 3, 32, 32, 31);
  g.addColorStop(0, 'rgba(8, 12, 22, 0.44)');
  g.addColorStop(0.55, 'rgba(8, 12, 22, 0.20)');
  g.addColorStop(1, 'rgba(8, 12, 22, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  sharedContactShadowTex = new THREE.CanvasTexture(c);
  return sharedContactShadowTex;
}

const packBodyGeo = new RoundedBoxGeometry(0.25, 0.34, 0.125, 3, 0.038);
const packPocketGeo = new RoundedBoxGeometry(0.19, 0.135, 0.045, 2, 0.018);

function createBackpackMesh(colorHex = 0x1e3a5f, accentHex = 0x38bdf8) {
  const grp = new THREE.Group();
  const mainMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.92, metalness: 0.0 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x1f242c, roughness: 0.88, metalness: 0.0 });
  const accMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.86, metalness: 0.0 });

  const body = new THREE.Mesh(packBodyGeo, mainMat);
  body.castShadow = true;
  const pocket = new THREE.Mesh(packPocketGeo, accMat);
  pocket.position.set(0, -0.068, -0.064);
  const zipLine = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.01, 0.012), trimMat);
  zipLine.position.set(0, -0.015, -0.088);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.008, 6, 10, Math.PI), trimMat);
  handle.position.set(0, 0.172, 0.005);
  // Subtle shoulder strap stubs wrapping onto the upper back so the pack feels worn, not floating!
  [-0.085, 0.085].forEach((sx) => {
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.24, 0.025), trimMat);
    strap.position.set(sx, 0.02, 0.056);
    grp.add(strap);
  });
  grp.add(body, pocket, zipLine, handle);
  return grp;
}

function createHeroCapMesh(crownHex = 0x164a9a, visorHex = 0xf5c642) {
  const grp = new THREE.Group();
  const crownMat = new THREE.MeshStandardMaterial({ color: crownHex, roughness: 0.72 });
  const visorMat = new THREE.MeshStandardMaterial({ color: visorHex, roughness: 0.65 });
  const badgeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5 });

  // Sculpted half-dome baseball cap crown
  const crown = new THREE.Mesh(new THREE.SphereGeometry(0.116, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.54), crownMat);
  crown.scale.set(0.96, 0.88, 1.06);
  crown.castShadow = true;

  // Curved front bill/visor
  const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.112, 0.012, 12, 1, false, -Math.PI * 0.38, Math.PI * 0.76), visorMat);
  visor.position.set(0, 0.002, 0.072);
  visor.rotation.x = 0.14;

  // Top button + small front emblem
  const btn = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), visorMat);
  btn.position.set(0, 0.102, 0);
  const emblem = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.024, 0.01), badgeMat);
  emblem.position.set(0, 0.044, 0.114);

  grp.add(crown, visor, btn, emblem);
  return grp;
}

function createSatchelMesh(withBlueprints = false) {
  const grp = new THREE.Group();
  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x5c331e, roughness: 0.68 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x3e2112, roughness: 0.75 });
  const claspMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.7, roughness: 0.25 });

  const bag = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.27, 0.34), leatherMat);
  bag.castShadow = true;
  const flap = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.11, 0.345), trimMat);
  flap.position.set(0, 0.08, 0);
  const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.112, 0.04, 0.055), claspMat);
  clasp.position.set(0, 0.03, 0);
  grp.add(bag, flap, clasp);

  if (withBlueprints) {
    // Rolled architectural blueprints peeking cleanly from the leather folio!
    const paperMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 });
    const bandMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.6 });
    const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.46, 10), paperMat);
    roll.rotation.x = Math.PI / 2 - 0.22;
    roll.position.set(0.01, 0.14, 0.03);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.04, 10), bandMat);
    band.rotation.x = roll.rotation.x;
    band.position.copy(roll.position);
    grp.add(roll, band);
  } else {
    // Hardcover academic book tucked neatly inside the satchel top
    const bookMat = new THREE.MeshStandardMaterial({ color: 0x7c1d28, roughness: 0.78 });
    const pagesMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.9 });
    const book = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.22, 0.18), bookMat);
    book.position.set(0, 0.11, -0.04);
    book.rotation.x = 0.12;
    const pages = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.21, 0.172), pagesMat);
    pages.position.set(0, 0.115, -0.04);
    pages.rotation.x = 0.12;
    grp.add(book, pages);
  }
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
    color: gold ? 0xdbeafe : 0x0f172a,
    transparent: true,
    opacity: gold ? 0.32 : 0.86,
    roughness: 0.12,
    metalness: 0.5,
  });
  [-0.032, 0.032].forEach((x) => {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.023, 0.0036, 6, 14), frameMat);
    rim.position.set(x, 0, 0);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.021, 12), lensMat);
    lens.position.set(x, 0, 0.001);
    grp.add(rim, lens);
  });
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.004, 0.004), frameMat);
  grp.add(bridge);
  return grp;
}

function createProfessorBeardMesh(hairColorHex = 0xcbd5e1) {
  const grp = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: hairColorHex, roughness: 0.92 });
  // Neat academic mustache + trimmed goatee/chin beard
  const stache = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.036, 4, 8), mat);
  stache.rotation.z = Math.PI / 2;
  stache.position.set(0, 0.026, 0.105);
  const chin = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), mat);
  chin.scale.set(1.18, 0.92, 0.78);
  chin.position.set(0, -0.016, 0.088);
  grp.add(stache, chin);
  return grp;
}

function findBone(root, candidates) {
  let found = null;
  root.traverse((obj) => {
    if (!found && obj.isBone && candidates.includes(obj.name)) found = obj;
  });
  return found;
}

// Diverse casual Miami student wardrobes (NONE of these match the player's exclusive MDC 305 gold/royal hero outfit!)
const STUDENT_OUTFIT_POOL = [
  { shirt: 0xe8edf2, pants: 0x2c4768, hair: 0x281e18 }, // heather white tee + blue denim
  { shirt: 0x0d9488, pants: 0x3a3f47, hair: 0x1c1614 }, // Miami teal + charcoal jeans
  { shirt: 0xe05568, pants: 0x263f5e, hair: 0x4b2f20 }, // coral rose + classic denim
  { shirt: 0x4e7a51, pants: 0xb6a07d, hair: 0x2b2019 }, // palm sage green + khaki chinos
  { shirt: 0xd98a2b, pants: 0x232a36, hair: 0x1f1916 }, // warm terracotta amber + dark slate
  { shirt: 0x7a6bb8, pants: 0x2d4360, hair: 0x5d3d28 }, // soft lavender + denim
  { shirt: 0x8f2d3f, pants: 0x9c8f78, hair: 0x211915 }, // burgundy + stone chinos
  { shirt: 0x4b7ea8, pants: 0x3c4338, hair: 0x6b4b32 }, // coastal sky blue + olive cargos
  { shirt: 0xd6cdb8, pants: 0x252d3a, hair: 0x1b1615 }, // warm cream + navy joggers
  { shirt: 0x2f6b64, pants: 0x2c3645, hair: 0x3b261b }, // deep seafoam + indigo jeans
];

class CampusCharacterFactory {
  constructor() {
    this.pipeline = null;
    this.ready = false;
    this.loadingPromise = null;
    this.isMobile = false;
    this.archetypes = {}; // 'female' | 'male' -> { baseRoot, clips, baseDiffuseMap, baseMaterial }
    this.tintedMaterialPool = new Map();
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

  _getPooledMaterial({
    archetypeKey,
    shirtColor,
    pantsColor,
    hairColor,
    accentColor,
    isProfessor,
    isHero,
    variantSeed = 0,
  }) {
    const arch = this.archetypes[archetypeKey];
    if (!arch || !arch.baseMat) return null;

    const maxSize = this.isMobile ? 512 : 1024;
    let key;
    let texOpts;

    if (isHero) {
      // Exclusive player hero outfit (never shared with any NPC!)
      const heroShirt = shirtColor ?? 0x164a9a;
      const heroPants = pantsColor ?? 0xc4ae89; // warm sand khaki chinos
      const heroAccent = accentColor ?? 0xf5c642;
      key = `hero_${archetypeKey}_${heroShirt}_${heroPants}_${heroAccent}`;
      texOpts = {
        archetype: archetypeKey,
        shirtColor: heroShirt,
        pantsColor: heroPants,
        shoesColor: 0xd8dce0,
        hairColor: hairColor ?? null,
        accentColor: heroAccent,
        isHero: true,
        maxSize,
      };
    } else if (isProfessor) {
      // Distinguished academic faculty outfit (tailored blazer + dress shirt + tie/scarf + slacks + leather oxfords)
      const blazer = shirtColor ?? 0x1e3a5f;
      const slacks = (blazer === 0x5c4738) ? 0x3b3530 : 0x202733;
      const leatherShoes = (blazer === 0x5c4738 || blazer === 0x2d4f3c) ? 0x4a2c1a : 0x1d1c1d;
      const tieOrScarf = accentColor ?? (archetypeKey === 'male' ? 0x8b1e3f : 0x0f766e);
      const profHair = hairColor ?? (archetypeKey === 'male' ? 0x9aa3af : 0x523b2d);
      key = `prof_${archetypeKey}_${blazer}_${profHair}_${tieOrScarf}`;
      texOpts = {
        archetype: archetypeKey,
        shirtColor: blazer,
        pantsColor: slacks,
        shoesColor: leatherShoes,
        hairColor: profHair,
        accentColor: tieOrScarf,
        isProfessor: true,
        maxSize,
      };
    } else {
      // Casual Miami college student (10 diverse pooled wardrobes per gender — zero RPM logo, zero player clones!)
      const idx = Math.abs(Math.floor(variantSeed || shirtColor || 0)) % STUDENT_OUTFIT_POOL.length;
      const preset = STUDENT_OUTFIT_POOL[idx];
      key = `student_${archetypeKey}_${idx}`;
      texOpts = {
        archetype: archetypeKey,
        shirtColor: preset.shirt,
        pantsColor: preset.pants,
        shoesColor: null,
        hairColor: preset.hair,
        maxSize,
      };
    }

    if (this.tintedMaterialPool.has(key)) return this.tintedMaterialPool.get(key);

    const mat = arch.baseMat.clone();
    if (arch.baseDiffuseMap) {
      mat.map = buildCharacterAtlasTexture(arch.baseDiffuseMap, texOpts);
    }
    if (isProfessor) mat.roughness = 0.84;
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
    title = '',
    archetype = null,
    shirtColor = null,
    pantsColor = null,
    hairColor = null,
    accentColor = null,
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

    // Subtle stature variation (professors stand slightly taller and poised; re-ground soles at y = 0!)
    const rawScale = isProfessor ? Math.max(1.01, heightScale) : heightScale;
    const clampedScale = Math.max(0.90, Math.min(1.10, rawScale));
    cloned.scale.multiplyScalar(clampedScale);
    cloned.position.y *= clampedScale;

    // Deterministic per-student wardrobe hash so NPCs spread cleanly across all 10 outfits
    const nameHash = String(name).split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 17);
    const variantSeed = Math.abs(nameHash + (Number(shirtColor) || 0) + Math.round(phaseOffset * 97));

    const pooledMat = this._getPooledMaterial({
      archetypeKey: kind,
      shirtColor,
      pantsColor,
      hairColor,
      accentColor,
      isProfessor,
      isHero,
      variantSeed,
    });
    cloned.traverse((obj) => {
      if (obj.isSkinnedMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        obj.frustumCulled = false;
        if (pooledMat) obj.material = pooledMat;
      }
    });

    outer.add(cloned);

    // Soft feathered ground contact shadow disc right at sole height
    const aoShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 0.95),
      new THREE.MeshBasicMaterial({ map: getSoftContactShadowTexture(), transparent: true, depthWrite: false })
    );
    aoShadow.rotation.x = -Math.PI / 2;
    aoShadow.position.y = 0.015;
    outer.add(aoShadow);

    // Attach bone-parented campus props
    const spine2 = findBone(cloned, ['Spine2', 'mixamorigSpine2']);
    const head = findBone(cloned, ['Head', 'mixamorigHead']);
    const leftHand = findBone(cloned, ['LeftHand', 'mixamorigLeftHand']);
    const rightHand = findBone(cloned, ['RightHand', 'mixamorigRightHand']);

    if (spine2) {
      if (isProfessor) {
        const isArchitect = /arch/i.test(`${name} ${title}`) || /morales|ortega/i.test(name);
        const satchel = createSatchelMesh(isArchitect);
        satchel.position.set(-0.22, -0.36, -0.02);
        spine2.add(satchel);
      } else if (withBackpack) {
        const pack = createBackpackMesh(
          isHero ? (backpackColor || 0x164a9a) : (backpackColor || 0x334155),
          isHero ? (accentColor || 0xf5c642) : 0x64748b
        );
        pack.position.set(0, 0.025, -0.118);
        spine2.add(pack);
      }
    }

    if (head) {
      if (isHero) {
        // Exclusive MDC baseball cap + dark aviator shades ONLY for the player!
        const cap = createHeroCapMesh(shirtColor || 0x164a9a, accentColor || 0xf5c642);
        cap.position.set(0, 0.142, 0.005);
        head.add(cap);
        const shades = createGlassesMesh(false);
        shades.position.set(0, 0.094, 0.116);
        head.add(shades);
      } else if (isProfessor) {
        const glasses = createGlassesMesh(true);
        glasses.position.set(0, 0.095, 0.115);
        head.add(glasses);
        // Distinguished beard/mustache for senior male faculty (e.g. Dr. Paul S. George, Prof. Ortega, Dr. Frazier)
        if (kind === 'male' && /george|ortega|frazier/i.test(name)) {
          const beard = createProfessorBeardMesh(hairColor || 0xbec7d5);
          head.add(beard);
        }
      }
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
