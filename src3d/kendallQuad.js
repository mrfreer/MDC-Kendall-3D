import * as THREE from 'three';
import { BUILDINGS, PLAZAS, rectTo3D, to3D, registerPropBox3D, registerPropCircle3D, registerSlab3D } from './campusData.js';

const navy = 0x164980, white = 0xeeeede, dark = 0x302c28, steel = 0x9caaac;
const pi = Math.PI;

// References: MDC Kendall Exterior Spaces galleries and the Courtyard
// Street View panorama at 25.6749532, -80.3738739. Dimensions use game metres.
// Peripheral elevations are interpretations, with profiles keyed to campus use.
export function buildQuad({ world, InstanceCollector, stone, trim, glazing, poles, box,
  label, decal, artwork, elevations, footprint }) {
  const umbrellas = new InstanceCollector();
  const profiles = {
    // entry side (S,E,N,W), bay spacing, upper screens, number of upper floors
    '2': [2, 6.2, 'gallery', 1],
    '4': [1, 4.3, 'paired', 1],
    '5': [2, 5.2, 'gallery', 1],
    '8': [0, 6.5, 'gallery', 1],
    '9': [3, 6.1, 'paired', 1],
    K: [1, 6.3, 'hall', 1],
    N: [1, 4.7, 'studio', 1],
    E: [0, 4, 'timber', 1],
  };

  function doors(face, u, depth, width = 5.6) {
    const { panel } = face;
    panel(glazing, u, 1.85, depth, width, 3.7, 0.10, 0x293d46);
    for (let j = -2; j <= 2; j++) panel(trim, u + j * width / 4, 1.86, depth + 0.05, 0.085, 3.72, 0.08, dark);
    panel(trim, u, 2.85, depth + 0.06, width, 0.12, 0.10, dark);
    for (const sign of [-1, 1]) panel(trim, u + sign * 0.14, 1.45, depth + 0.10, 0.05, 0.68, 0.05, steel);
  }

  function academic(b, r, part) {
    const { x, z, w, d } = r;
    const [entry, spacing, style, floors] = profiles[b.code];
    const h = b.height - part * 0.25;
    const base = 4.6;
    const level = (h - base) / floors;
    const overhang = style === 'hall' ? 2.5 : 1.55;
    box(glazing, x, h / 2, z, w, h, d, style === 'studio' ? 0x456071 : 0x293437);
    box(stone, x, h, z, w + overhang * 2, 0.64, d + overhang * 2);
    box(trim, x, h + 0.38, z, w + 1.7, 0.16, d + 1.7, 0x817e78);
    const faces = elevations(r, box);
    faces.forEach((face, side) => {
      const { panel, span, point, angle } = face;
      const bays = Math.max(3, Math.round(span / spacing));
      const pitch = span / bays;
      const isFront = side === entry && !part;
      const core = span / 2 - Math.min(3, pitch * 0.48);
      const solidEnd = style === 'hall' && side !== entry;
      panel(stone, 0, 4.36, 0.6, span + 1.3, 0.48, 1.44);
      panel(trim, 0, 3.66, 0.04, span, 0.13, 0.14, dark);
      for (let i = 0; i < bays; i++) {
        const u = (i + 0.5) * pitch - span / 2;
        const edge = u - pitch / 2;
        panel(stone, edge, h / 2, 0.22, 0.52, h, 0.59);
        if (i % 3 === 0 && Math.abs(u) > 3.3) panel(stone, u, 2.08, 0.06, pitch - 0.55, 4.16, 0.22);
        for (const offset of [-0.25, 0, 0.25]) panel(trim, u + offset * pitch, 2.05, 0.03, 0.08, 4.1, 0.1, dark);
        if (solidEnd) {
          panel(stone, u, base + level / 2, 0.48, pitch - 0.045, level, 0.95);
        } else if (style === 'paired' || style === 'timber') {
          const wood = style === 'timber';
          for (const offset of wood ? [-2,-1,0,1,2] : [-1,1]) {
            panel(wood ? trim : stone, u + offset * pitch * 0.17, (base + h) / 2,
              0.78, wood ? 0.17 : 0.29, h - base, 1.5, wood ? 0x885a37 : undefined);
          }
        } else if (style === 'gallery') {
          panel(stone, edge, (base + h) / 2, 1.12, 0.39, h - base, 0.54);
        }
      }
      for (let floor = 0; floor < floors; floor++) {
        const y = base + floor * level;
        panel(trim, 0, y + 0.83, 0.07, span, 1.67, 0.17, style === 'studio' ? 0x657880 : 0x57463a);
        panel(trim, 0, y + level - 0.38, 0.07, span, 0.78, 0.18, dark);
        panel(stone, 0, y + 0.16, 0.66, span + 1.4, 0.34, 1.46);
        for (let j = 1; j < bays * 3; j++) {
          panel(trim, j * pitch / 3 - span / 2, y + level / 2, 0.04, 0.08, level, 0.11, dark);
        }
        if (style === 'gallery' || style === 'lab') {
          panel(stone, 0, y + 0.8, 1.22, span, 0.92, 0.26);
          panel(stone, 0, y + 1.58, 1.22, span, 0.32, 0.26);
          if (style === 'lab') panel(stone, 0, y + level - 0.62, 0.65, span, 0.18, 1.56);
        }
      }
      // Offset stair cores give the corners a solid return against the glass.
      const coreWidth = Math.min(6, pitch * 0.96);
      panel(stone, core, h / 2, 0.71, coreWidth, h, 1.5);
      const [cx, cz] = point(core, 0.72);
      registerPropBox3D(cx, cz, side % 2 ? 1.5 : coreWidth, side % 2 ? coreWidth : 1.5);
      if (isFront || (!part && side === (entry + 2) % 4 && !(b.code === '8' && side === 2))) {
        const [lx, lz] = point(core, 1.49);
        label(lx, h - 2.34, lz, angle, b.code);
        doors(face, 0, 0.08, Math.min(6, span * 0.39));
        panel(stone, 0, 4, 1.3, Math.min(9, span * 0.6), 0.29, 2.7);
      }
    });
    if (!part && ['3', '8', '9', 'N'].includes(b.code)) {
      const width = w * 0.39;
      box(trim, x, h + 1.27, z, width, 1.8, d * 0.44, 0x6c7172);
      for (let i = 0; i < 7; i++) box(trim, x, h + 0.51 + i * 0.26, z, width + 0.24, 0.14, d * 0.44 + 0.22, white);
    }
  }

  function serviceBuildings() {
    const garage = footprint('L');
    const { x, z, w, d } = garage;
    box(trim, x, 7.5, z, w - 0.5, 15, d - 0.5, 0x26292c);
    for (let i = 1; i <= 5; i++) box(stone, x, i * 3, z, w + 1.4, 0.5, d + 1.4);
    for (const { panel, span } of elevations(garage, box)) {
      for (let i = 0; i < 5; i++) panel(stone, 0, i * 3 + 0.54, 0.46, span, 0.94, 0.24);
      for (let j = 0; j < span; j += 6) panel(stone, j - span / 2, 7.5, 0.24, 0.56, 15, 0.72);
    }
    box(stone, x + 27, 8.6, z + 15.6, 7.4, 17.2, 6.8);
    box(glazing, x + 25.2, 8.3, z + 19, 2.95, 16.6, 0.25, 0x44677a);
    label(x + 28.6, 13.1, z + 19.04, 0, 'L');
    // West parking elevation at Lot 5, with a deep square screen and open stair flights.
    const west = elevations(garage, box)[3];
    for (let j = 0; j <= 18; j++) west.panel(stone, (j - 9) * 2, 7.5, 0.9, 0.4, 15, 0.54);
    for (let j = 0; j <= 10; j++) west.panel(stone, 0, j * 1.5, 0.91, 36.5, 0.32, 0.58);
    west.panel(trim, 0, 1.43, -0.15, 36.3, 2.8, 0.26, 0x884b36);
    for (let i = 0; i < 5; i++) {
      const stairX = x - w / 2 - 1.82;
      box(stone, stairX, 3 * i + 0.2, z + 15, 3.5, 0.36, 6.5);
      stone.addPRS(stairX, 3 * i + 1.55, z + 15, (i % 2 ? -1 : 1) * 0.48, 0, 0, 3.28, 0.65, 6.68);
    }
    registerPropBox3D(x - w / 2 - 1.82, z + 15, 3.5, 6.5);
    const shop = footprint('MAINT');
    box(stone, shop.x, 3, shop.z, shop.w, 6, shop.d);
    box(trim, shop.x, 6.1, shop.z, shop.w + 1.8, 0.44, shop.d + 1.8, 0x808983);
    const front = elevations(shop, box)[0];
    for (let bay = -2; bay <= 2; bay++) {
      front.panel(trim, bay * 7.5, 2.24, 0.09, 5.88, 4.48, 0.2, 0x586168);
      for (let i = 0; i < 11; i++) front.panel(trim, bay * 7.5, i * 0.39 + 0.2, 0.21, 5.6, 0.36, 0.08, 0xa4aaa8);
    }
    const house = footprint('NURSERY');
    box(glazing, house.x, 1.8, house.z, house.w, 3.6, house.d, 0x57766a);
    for (let row = -1; row <= 1; row++) {
      const center = house.x + row * house.w / 3;
      for (const sign of [-1, 1]) {
        trim.addPRS(center + sign * 2.68, 4.46, house.z, 0, 0, -sign * 0.32, 5.72, 0.15, house.d + 0.8, 0xb7cfca);
        for (let i = -4; i <= 4; i++) {
          trim.addPRS(center + sign * 2.68, 4.56, house.z + i * 2.16, 0, 0, -sign * 0.32, 5.78, 0.12, 0.12, white);
          box(trim, center + sign * 5.32, 1.8, house.z + i * 2.16, 0.14, 3.6, 0.13, white);
        }
      }
    }
  }

  function pavilion(centerX, centerZ) {
    // Authentic Concept3D Stop 13 Fred Shaw Plaza Pavilion:
    // All-white open steel lattice box-truss frame, bright white taut canopy + raised pitched
    // clerestory fabric monitor roof, over stepped exposed-aggregate amphitheater tiers with
    // smooth cream concrete coping ledges. Stage-local +Z faces west into Fred Shaw Plaza.
    const x = 0, z = 0;
    const batches = [stone, trim, poles].map(batch => [batch, batch.matrices.length]);
    const stageFrame = new THREE.Matrix4().makeRotationY(-pi / 2).setPosition(centerX, 0, centerZ);
    const whiteTruss = 0xf2f3ef;
    const whiteRoof = 0xf8f9f6;
    const copingCream = 0xdfd7c6;
    const riserDark = 0x8b867d;

    // 1. Central elevated stage deck + smooth cream coping edge + overhead canopy ceiling collider!
    box(stone, x, 0.39, z, 13.5, 0.68, 9.2);
    box(trim, x, 0.745, z, 13.66, 0.08, 9.36, copingCream);
    registerPropBox3D(centerX, centerZ, 9.2, 13.5, 0.79);
    registerSlab3D(centerX, centerZ, 9.8, 15.8, 4.60, 6.75, 0, false);

    // 2. Walkable stepped amphitheater tiers wrapping the west front (+Z) & side stairs (smooth coping!)
    // Tier 1 (middle step: topY = 0.54m) & Tier 2 (outer low bench step: topY = 0.32m)
    box(stone, x, 0.27, z + 5.22, 15.1, 0.44, 1.22);
    box(trim, x, 0.505, z + 5.22, 15.22, 0.075, 1.3, copingCream);
    box(trim, x, 0.44, z + 5.83, 15.1, 0.05, 0.06, riserDark);
    registerPropBox3D(centerX - 5.22, centerZ, 1.26, 15.15, 0.54);

    box(stone, x, 0.16, z + 6.46, 16.5, 0.24, 1.24);
    box(trim, x, 0.295, z + 6.46, 16.62, 0.07, 1.32, copingCream);
    registerPropBox3D(centerX - 6.46, centerZ, 1.28, 16.55, 0.33);

    // Side stepped amphitheater stairs on north & south flanks
    for (const side of [-1, 1]) {
      for (let j = 0; j < 2; j++) {
        const px = x + side * (7.12 + j * 0.62);
        const h = 0.56 - j * 0.22;
        box(stone, px, h * 0.5, z + 0.55, 0.62, h, 10.3);
        box(trim, px, h + 0.032, z + 0.55, 0.66, 0.065, 10.38, copingCream);
        registerPropBox3D(centerX - 0.55, centerZ + px, 10.34, 0.64, h + 0.06);
      }
    }

    // Crisp carved stone FRED SHAW MEMORIAL PLAZA engraving along the main front stage riser
    const lettering = artwork(1536, 96, ctx => {
      ctx.textAlign = 'center';
      ctx.font = 'bold 74px Arial';
      ctx.fillStyle = '#f3eedc';
      ctx.fillText('F R E D   S H A W   M E M O R I A L   P L A Z A', 770, 76, 1510);
      ctx.fillStyle = '#5e584e';
      ctx.fillText('F R E D   S H A W   M E M O R I A L   P L A Z A', 768, 73, 1510);
    });
    decal(centerX - 4.69, 0.61, centerZ, -pi / 2, 9.4, 0.34, lettering);

    // 3. Six vertical all-white square open steel box-truss lattice columns (3 front + 3 back, Stop 13 Angle 1!)
    for (const sign of [-1, 1]) {
      for (const colX of [-6.12, 0, 6.12]) {
        const px = colX, pz = z + sign * 4.08;
        registerPropCircle3D(centerX - pz, centerZ + px, 0.24);
        // Anchored square white steel base shoe
        box(trim, px, 0.82, pz, 0.42, 0.08, 0.42, whiteTruss);
        for (const dx of [-0.14, 0.14]) for (const dz of [-0.14, 0.14]) {
          box(poles, px + dx, 2.74, pz + dz, 0.05, 3.88, 0.05, whiteTruss);
        }
        // Horizontal rungs + diagonal lattice zigzag bracing on both faces
        for (let i = 0; i < 10; i++) {
          const ly = 1.02 + i * 0.36;
          trim.addPRS(px, ly, pz + 0.14, 0, 0, (i % 2 ? -1 : 1) * 0.72, 0.032, 0.44, 0.032, whiteTruss);
          trim.addPRS(px, ly, pz - 0.14, 0, 0, (i % 2 ? 1 : -1) * 0.72, 0.032, 0.44, 0.032, whiteTruss);
          trim.addPRS(px + 0.14, ly, pz, (i % 2 ? -1 : 1) * 0.72, 0, 0, 0.032, 0.44, 0.032, whiteTruss);
        }
      }

      // 4. Longitudinal open white horizontal box-truss beams (front & back, overhanging to 15.6m!)
      for (const y of [4.62, 5.26]) {
        for (const dz of [-0.15, 0.15]) {
          box(trim, x, y, z + sign * 4.08 + dz, 15.6, 0.062, 0.062, whiteTruss);
        }
      }
      for (let i = 0; i < 28; i++) {
        const bx = x - 7.5 + i * 0.555;
        const tilt = (i % 2 ? -1 : 1) * 0.74;
        trim.addPRS(bx, 4.94, z + sign * 4.08 + 0.14, 0, 0, tilt, 0.036, 0.82, 0.036, whiteTruss);
        trim.addPRS(bx, 4.94, z + sign * 4.08 - 0.14, 0, 0, -tilt, 0.036, 0.82, 0.036, whiteTruss);
        if (i % 2 === 0) box(trim, bx - 0.27, 4.94, z + sign * 4.08 + 0.14, 0.038, 0.64, 0.038, whiteTruss);
      }

      // Sleek white cantilevered perimeter roof eaves & rafters
      box(trim, x, 5.34, z + sign * 4.78, 15.8, 0.12, 0.14, whiteTruss);
      // Translucent-bright white taut membrane roof halves
      trim.addPRS(x, 5.44, z + sign * 2.45, sign * 0.045, 0, 0, 15.75, 0.07, 4.92, whiteRoof);
      for (let i = -4; i <= 4; i++) {
        trim.addPRS(x + i * 1.9, 5.37, z + sign * 2.45, sign * 0.045, 0, 0, 0.065, 0.075, 4.92, whiteTruss);
      }

      // 5. Overhead pavilion ceiling fans (clean white blades)
      const fanX = x + sign * 3.1;
      box(poles, fanX, 5.18, z, 0.075, 1.35, 0.075, whiteTruss);
      box(poles, fanX, 4.46, z, 0.34, 0.2, 0.34, whiteTruss);
      for (let i = 0; i < 3; i++) {
        const a = i * pi * 2 / 3;
        box(trim, fanX + Math.cos(a) * 0.76, 4.47, z - Math.sin(a) * 0.76, 1.48, 0.055, 0.16, whiteRoof, a);
      }
    }

    // 6. Transverse open white lattice cross-trusses (ends + interior ribs for authentic space-frame ceiling!)
    for (const tx of [-7.62, -3.05, 3.05, 7.62]) {
      for (const y of [4.62, 5.26]) {
        box(trim, tx, y, z, 0.062, 0.062, 8.2, whiteTruss);
      }
      for (let i = 0; i < 14; i++) {
        const bz = -3.72 + i * 0.57;
        trim.addPRS(tx, 4.94, bz, (i % 2 ? -1 : 1) * 0.74, 0, 0, 0.036, 0.8, 0.036, whiteTruss);
      }
    }

    // 7. Iconic raised bright-white pitched clerestory fabric monitor skylight atop center of canopy (Stop 13 Angle 1!)
    for (const side of [-1, 1]) {
      // Gently sloped translucent white fabric monitor roofs rising to ridge y = 6.72m
      trim.addPRS(x, 6.18, z + side * 1.18, side * 0.44, 0, 0, 10.6, 0.065, 2.65, whiteRoof);
      // White structural monitor rafters & translucent vertical clerestory struts
      for (let i = -3; i <= 3; i++) {
        const rx = i * 1.72;
        trim.addPRS(rx, 6.14, z + side * 1.18, side * 0.44, 0, 0, 0.06, 0.08, 2.66, whiteTruss);
        box(trim, rx, 5.56, z + side * 2.34, 0.055, 0.54, 0.055, whiteTruss);
      }
      box(trim, x, 5.8, z + side * 2.34, 10.6, 0.065, 0.065, whiteTruss);
    }
    // Crisp white ridge beam & gabled end caps on clerestory monitor
    box(trim, x, 6.74, z, 10.65, 0.09, 0.09, whiteTruss);
    for (const endX of [-5.28, 5.28]) {
      box(trim, endX, 6.02, z, 0.06, 1.12, 3.6, whiteRoof);
    }

    for (const [batch, start] of batches) {
      for (let i = start; i < batch.matrices.length; i++) batch.matrices[i].premultiply(stageFrame);
    }
  }

  function breezeway() {
    // Match pools of warm light to the soffit fixtures, without a separate
    // dynamic light and shader cost per bay on mobile.
    const lenses=new InstanceCollector(), spill=new InstanceCollector();
    function downlight(x,y,z,size) {
      box(lenses,x,y,z,size,.04,size,0xfff3dd);
      spill.addPRS(x,.146,z,-pi/2,0,0,7.6,6.5,1);
    }
    // 1. Building 2 NORTH Colonnade (facing Fred Shaw Plaza — dynamically anchored to Building 2 north wall!)
    const b2 = footprint('2');
    const b2N = b2.z - b2.d * 0.5;
    const b2W = b2.x - b2.w * 0.5;
    const b2S = b2.z + b2.d * 0.5;
    const nColSpan = Math.min(b2.w - 16, 92);
    const nColX0 = b2.x - nColSpan * 0.5;
    const nColZ = b2N - 2.9;
    box(stone, b2.x, 5.35, nColZ, nColSpan, 0.44, 5.86);
    registerSlab3D(b2.x, nColZ, nColSpan, 5.86, 4.72, 5.58, 0, false);
    const nRibs = Math.round(nColSpan / 1.5);
    for (let i = 0; i <= nRibs; i++) box(stone, nColX0 + i * (nColSpan / nRibs), 4.94, nColZ, 0.16, 0.42, 5.8);
    for (const dz of [-2.6, -1.0, 0.6, 2.2]) box(stone, b2.x, 4.93, nColZ + dz, nColSpan + 0.2, 0.44, 0.17);
    const nCols = Math.max(8, Math.round(nColSpan / 7.2));
    for (let i = 0; i <= nCols; i++) {
      const x = nColX0 + i * (nColSpan / nCols);
      const colZ = b2N - 5.3;
      box(stone, x, 0.24, colZ, 0.64, 0.22, 0.64);
      box(trim, x, 0.36, colZ, 0.56, 0.05, 0.56, dark);
      box(stone, x, 2.54, colZ, 0.48, 4.38, 0.48);
      box(stone, x, 4.78, colZ, 0.58, 0.14, 0.58);
      registerPropBox3D(x, colZ, 0.56, 0.56);
      if (i < nCols) {
        const mid = x + (nColSpan / nCols) * 0.5;
        box(trim, mid, 4.89, nColZ - 0.2, 0.42, 0.49, 0.42, dark);
        downlight(mid, 4.64, nColZ - 0.2, .32);
      }
    }

    // 2. Real MDC Kendall BUILDING 2 WEST WAFFLE-SLAB BREEZEWAY & STUDENT LOUNGE HUB
    // Dynamically anchored flush along Building 2's west wall!
    const wbX1 = b2W + 0.2, wbX0 = wbX1 - 12.0, wbCx = (wbX0 + wbX1) * 0.5, wbW = wbX1 - wbX0;
    const wbZ0 = b2N + 0.2, wbZ1 = b2S - 0.2, wbCz = (wbZ0 + wbZ1) * 0.5, wbD = wbZ1 - wbZ0;

    // Broom-finished concrete breezeway floor with crisp geometric expansion joints
    const wbFloorTex = artwork(512, 512, (c) => {
      c.fillStyle = '#cfcbc2';
      c.fillRect(0, 0, 512, 512);
      let s = 31337;
      const rnd = () => ((s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296);
      for (let i = 0; i < 6500; i++) {
        c.fillStyle = i % 2 ? 'rgba(85,80,72,0.08)' : 'rgba(255,252,245,0.12)';
        c.fillRect(rnd() * 512, rnd() * 512, 2.5, 2.5);
      }
      c.strokeStyle = 'rgba(88,83,76,0.42)';
      c.lineWidth = 3;
      for (let g = 0; g <= 512; g += 128) {
        c.beginPath(); c.moveTo(g, 0); c.lineTo(g, 512); c.stroke();
        c.beginPath(); c.moveTo(0, g); c.lineTo(512, g); c.stroke();
      }
    });
    wbFloorTex.wrapS = wbFloorTex.wrapT = THREE.RepeatWrapping;
    wbFloorTex.repeat.set(3, 9);
    const wbFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(wbW + 0.8, wbD + 0.8),
      new THREE.MeshStandardMaterial({ map: wbFloorTex, roughness: 0.88 })
    );
    wbFloor.rotation.x = -pi / 2;
    wbFloor.position.set(wbCx, 0.148, wbCz);
    wbFloor.receiveShadow = true;
    world.root.add(wbFloor);

    // Monumental Overhead Coffered Waffle-Slab Concrete Ceiling (exact Hilario Candela waffle grid!)
    box(stone, wbCx, 5.52, wbCz, wbW + 1.0, 0.34, wbD + 0.8);
    registerSlab3D(wbCx, wbCz, wbW + 1.0, wbD + 0.8, 4.92, 5.70, 0, false);
    // Deep perimeter concrete fascia girders (west open edge + north/south portal beams)
    box(stone, wbX0 - 0.12, 5.14, wbCz, 0.46, 0.62, wbD + 0.8);
    box(stone, wbX1 - 0.15, 5.14, wbCz, 0.44, 0.62, wbD + 0.8);
    for (const pz of [wbZ0, wbZ1]) {
      box(stone, wbCx, 5.14, pz, wbW + 0.8, 0.62, 0.46);
    }
    // Exposed square waffle-slab ribs running N-S & E-W across the entire breezeway ceiling!
    for (let rx = wbX0 + 0.8; rx <= wbX1 - 0.6; rx += 1.45) {
      box(stone, rx, 5.14, wbCz, 0.17, 0.44, wbD + 0.2);
    }
    for (let rz = wbZ0 + 0.8; rz <= wbZ1 - 0.6; rz += 1.65) {
      box(stone, wbCx, 5.14, rz, wbW + 0.2, 0.44, 0.17);
    }
    // Deep intermediate structural cross-girders spanning between each pair of columns
    const wbColCount = Math.max(5, Math.round(wbD / 7.2));
    for (let ci = 0; ci <= wbColCount; ci++) {
      const cz = wbZ0 + 0.6 + ci * ((wbD - 1.2) / wbColCount);
      box(stone, wbCx, 5.04, cz, wbW + 0.4, 0.56, 0.44);
      for (const cx of [wbX0 + 0.45, wbX1 - 1.15]) {
        box(stone, cx, 0.19, cz, 0.68, 0.12, 0.68);
        box(stone, cx, 2.58, cz, 0.56, 4.72, 0.56);
        registerPropBox3D(cx, cz, 0.62, 0.62);
      }
    }
    // 2nd-floor open balustrade railing glimpsed atop the west roof edge (matching photo right!)
    box(stone, wbX0 - 0.12, 5.82, wbCz, 0.24, 0.34, wbD + 0.6);
    box(trim, wbX0 - 0.12, 6.42, wbCz, 0.08, 0.08, wbD + 0.6, dark);
    for (let rz = wbZ0; rz <= wbZ1; rz += 1.4) {
      box(trim, wbX0 - 0.12, 6.18, rz, 0.06, 0.5, 0.06, dark);
    }

    // Exposed Pebble-Aggregate Concrete Accent Panels & Curved Stairwell Drums along Building 2 West Wall!
    const pebbleTex = artwork(256, 256, (c) => {
      c.fillStyle = '#9c9385';
      c.fillRect(0, 0, 256, 256);
      let s = 7717;
      const rnd = () => ((s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296);
      const tones = ['#c8bfb0', '#7e7568', '#b4a998', '#6a6257', '#d5cdc0', '#8d8375'];
      for (let i = 0; i < 4200; i++) {
        c.fillStyle = tones[i % tones.length];
        c.beginPath();
        c.arc(rnd() * 256, rnd() * 256, 1.4 + rnd() * 2.4, 0, pi * 2);
        c.fill();
      }
    });
    pebbleTex.wrapS = pebbleTex.wrapT = THREE.RepeatWrapping;
    pebbleTex.repeat.set(3, 2);
    const pebbleMat = new THREE.MeshStandardMaterial({ map: pebbleTex, roughness: 0.94 });
    for (const frac of [0.14, 0.5, 0.86]) {
      const pz = wbZ0 + wbD * frac;
      const drum = new THREE.Mesh(
        new THREE.CylinderGeometry(1.75, 1.75, 4.78, 18, 1, false, pi, pi),
        pebbleMat
      );
      drum.position.set(wbX1 - 0.08, 2.52, pz);
      drum.castShadow = !world.isMobile;
      drum.receiveShadow = true;
      world.root.add(drum);
      registerPropCircle3D(wbX1 - 0.6, pz, 1.25);
    }

    // Suspended black cylindrical downlights + recessed warm-white ceiling puck lights inside coffers
    for (let lz = wbZ0 + 4.0; lz <= wbZ1 - 3.5; lz += 7.5) {
      for (const lx of [wbCx - 2.3, wbCx + 2.3]) {
        box(poles, lx, 4.72, lz, 0.16, 0.42, 0.16, 0x191b1f);
        downlight(lx, 4.5, lz, 0.14);
      }
      // Round bright recessed ceiling light down the center beam
      downlight(wbCx, 4.91, lz + 3.2, 0.28);
    }

    // ---- Sculptural Cyan & Royal-Blue Modular Lounge Islands + Ribbed Tangerine-Orange Drum Tables ----
    const cyanLoungeMat = new THREE.MeshStandardMaterial({ color: 0x56c7f2, roughness: 0.32, metalness: 0.06 });
    const royalBenchMat = new THREE.MeshStandardMaterial({ color: 0x2054c6, roughness: 0.34, metalness: 0.06 });
    const orangeDrumMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.36, metalness: 0.05 });

    // Custom sculptural molded-polymer scoop lounge chair profile (arched hollow base + curved high backrest!)
    const chairShape = new THREE.Shape();
    chairShape.moveTo(-0.56, 0);
    chairShape.lineTo(-0.38, 0);
    chairShape.quadraticCurveTo(0, 0.34, 0.36, 0);
    chairShape.lineTo(0.56, 0);
    chairShape.quadraticCurveTo(0.62, 0.34, 0.44, 0.50);
    chairShape.quadraticCurveTo(0.08, 0.36, -0.18, 0.56);
    chairShape.quadraticCurveTo(-0.34, 0.88, -0.44, 1.08);
    chairShape.quadraticCurveTo(-0.62, 0.98, -0.60, 0.46);
    chairShape.closePath();
    const scoopChairGeo = new THREE.ExtrudeGeometry(chairShape, {
      depth: 0.78, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.045, bevelSegments: 3, curveSegments: 14,
    });
    scoopChairGeo.translate(0, 0, -0.39);

    // Curved royal-blue boomerang modular bench linking the scoop chairs
    const benchShape = new THREE.Shape();
    benchShape.moveTo(-1.18, -0.26);
    benchShape.quadraticCurveTo(0, 0.28, 1.18, -0.26);
    benchShape.lineTo(1.06, -0.78);
    benchShape.quadraticCurveTo(0, -0.24, -1.06, -0.78);
    benchShape.closePath();
    const boomBenchGeo = new THREE.ExtrudeGeometry(benchShape, {
      depth: 0.44, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.035, bevelSegments: 2, curveSegments: 12,
    });
    boomBenchGeo.rotateX(-pi / 2);

    // Ribbed accordion tangerine-orange cylindrical drum side table (LatheGeometry!)
    const drumPts = [new THREE.Vector2(0.01, 0), new THREE.Vector2(0.24, 0)];
    for (let r = 0; r < 5; r++) {
      const y0 = 0.02 + r * 0.088;
      drumPts.push(new THREE.Vector2(0.28, y0 + 0.024));
      drumPts.push(new THREE.Vector2(0.225, y0 + 0.064));
    }
    drumPts.push(new THREE.Vector2(0.265, 0.475), new THREE.Vector2(0.01, 0.475));
    const orangeDrumGeo = new THREE.LatheGeometry(drumPts, 20);

    const buildLoungeIsland = (ix, iz, rotY) => {
      const grp = new THREE.Group();
      grp.position.set(ix, 0.148, iz);
      grp.rotation.y = rotY;
      // Central royal-blue serpentine boomerang bench
      const bench = new THREE.Mesh(boomBenchGeo, royalBenchMat);
      bench.position.set(0, 0.02, 0.24);
      bench.castShadow = !world.isMobile;
      bench.receiveShadow = true;
      grp.add(bench);
      // 3 sky-blue sculptural molded wave scoop chairs nestled organically around the boomerang bench!
      const chairs = [
        [-1.18, -0.45, 0.42],
        [1.18, -0.35, pi - 0.38],
        [0.08, 0.82, -pi * 0.48],
      ];
      for (const [cx, cz, cyaw] of chairs) {
        const ch = new THREE.Mesh(scoopChairGeo, cyanLoungeMat);
        ch.position.set(cx, 0, cz);
        ch.rotation.y = cyaw;
        ch.castShadow = !world.isMobile;
        ch.receiveShadow = true;
        grp.add(ch);
      }
      // Signature ribbed tangerine-orange drum side tables!
      for (const [dx, dz] of [[-0.08, -0.58], [1.05, 0.56]]) {
        const drum = new THREE.Mesh(orangeDrumGeo, orangeDrumMat);
        drum.position.set(dx, 0, dz);
        drum.castShadow = !world.isMobile;
        drum.receiveShadow = true;
        grp.add(drum);
      }
      world.root.add(grp);
      registerPropBox3D(ix, iz, 2.9, 2.35, 0.56);
    };
    buildLoungeIsland(wbCx - 0.2, wbCz - 13.5, 0.18);
    buildLoungeIsland(wbCx - 0.1, wbCz, pi - 0.16);
    buildLoungeIsland(wbCx - 0.2, wbCz + 13.5, 0.22);

    // ---- MDC Student Club & Department Tabling (Royal-Blue Draped Tables + Curved Teardrop Feather Flags!) ----
    const clubClothBlue = new THREE.MeshStandardMaterial({ color: 0x103c9c, roughness: 0.84 });
    const makeTableSkirtMat = (dept, sub) => {
      const tex = artwork(512, 192, (c) => {
        c.fillStyle = '#113f9e';
        c.fillRect(0, 0, 512, 192);
        c.fillStyle = '#0c2f7a';
        c.fillRect(0, 0, 512, 18);
        c.fillRect(0, 174, 512, 18);
        c.fillStyle = '#ffffff';
        c.textAlign = 'center';
        c.font = 'bold 24px Arial';
        c.fillText('MIAMI DADE COLLEGE  •  KENDALL CAMPUS', 256, 56);
        c.fillStyle = '#7dd3fc';
        c.font = '900 38px Arial';
        c.fillText(dept, 256, 114, 460);
        c.fillStyle = '#e2e8f0';
        c.font = 'bold 21px Arial';
        c.fillText(sub, 256, 152, 460);
      });
      return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.82 });
    };

    // Custom curved teardrop feather flag blade geometry (matching the blue-and-white MDC teardrop flags!)
    const flagBladeShape = new THREE.Shape();
    flagBladeShape.moveTo(0, 0);
    flagBladeShape.bezierCurveTo(-0.08, 0.72, -0.02, 1.55, 0.34, 2.02);
    flagBladeShape.bezierCurveTo(0.68, 1.88, 0.76, 1.05, 0.58, 0.32);
    flagBladeShape.quadraticCurveTo(0.32, 0.04, 0, 0);
    const teardropGeo = new THREE.ShapeGeometry(flagBladeShape, 14);
    // Normalize UVs [0..1] cleanly across the teardrop shape
    const tPos = teardropGeo.attributes.position;
    const tUv = new Float32Array(tPos.count * 2);
    for (let i = 0; i < tPos.count; i++) {
      tUv[i * 2] = (tPos.getX(i) + 0.08) / 0.84;
      tUv[i * 2 + 1] = tPos.getY(i) / 2.04;
    }
    teardropGeo.setAttribute('uv', new THREE.BufferAttribute(tUv, 2));

    const makeTeardropMat = (labelA, labelB) => {
      const tex = artwork(256, 512, (c) => {
        const g = c.createLinearGradient(0, 0, 256, 512);
        g.addColorStop(0, '#0a3a8c');
        g.addColorStop(0.48, '#2b82d9');
        g.addColorStop(0.55, '#eef6ff');
        g.addColorStop(1, '#1554b5');
        c.fillStyle = g;
        c.fillRect(0, 0, 256, 512);
        c.strokeStyle = '#092352';
        c.lineWidth = 14;
        c.strokeRect(7, 7, 242, 498);
        c.save();
        c.translate(128, 265);
        c.rotate(-pi / 2);
        c.textAlign = 'center';
        c.fillStyle = '#ffffff';
        c.font = '900 36px Arial';
        c.fillText(labelA, 0, -10, 340);
        c.fillStyle = '#0b2a5e';
        c.font = 'bold 24px Arial';
        c.fillText(labelB, 0, 26, 340);
        c.restore();
      });
      return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.76, side: THREE.DoubleSide });
    };
    const flagPoleMat = new THREE.MeshStandardMaterial({ color: 0x1e242b, roughness: 0.45, metalness: 0.55 });
    const flyerMats = [
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 }),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.8 }),
      new THREE.MeshStandardMaterial({ color: 0x7dd3fc, roughness: 0.8 }),
    ];

    const clubTables = [
      // West column line (facing east into breezeway)
      { x: wbX0 + 1.7, z: wbCz - 16.5, faceDir: 1, dept: 'EARTH & PHYSICAL SCIENCES', sub: 'LABS • RESEARCH • STEM CLUB', flagA: 'PHYSICAL SCIENCES', flagB: 'MDC KENDALL' },
      { x: wbX0 + 1.7, z: wbCz - 6.5, faceDir: 1, dept: 'iCED · CHANGEMAKING', sub: 'CIVIC ENGAGEMENT & DEMOCRACY', flagA: 'iCED · MDC', flagB: 'CHANGEMAKING' },
      { x: wbX0 + 1.7, z: wbCz + 10.5, faceDir: 1, dept: 'MATHEMATICS DEPT', sub: 'TUTORING • STEM HONORS', flagA: 'MATHEMATICS', flagB: 'KENDALL CAMPUS' },
      // East Building 2 side (facing west into breezeway)
      { x: wbX1 - 2.4, z: wbCz - 7.0, faceDir: -1, dept: 'LEARNING RESOURCES', sub: 'LIBRARY • WRITING CENTER', flagA: 'LEARNING RESOURCES', flagB: 'BUILDING 2' },
      { x: wbX1 - 2.4, z: wbCz + 10.0, faceDir: -1, dept: 'MDC TELEVISION & ARTS', sub: 'STUDENT MEDIA • CAMPUS CLUBS', flagA: 'MDC SHARKS', flagB: 'STUDENT LIFE' },
    ];
    for (let i = 0; i < clubTables.length; i++) {
      const t = clubTables[i];
      const tg = new THREE.Group();
      tg.position.set(t.x, 0.148, t.z);
      const skirtMat = makeTableSkirtMat(t.dept, t.sub);
      // Draped royal-blue 6ft club table with crisp front graphic skirt facing the breezeway
      const tbl = new THREE.Mesh(
        new THREE.BoxGeometry(0.86, 0.78, 2.2),
        [
          t.faceDir > 0 ? skirtMat : clubClothBlue,
          t.faceDir < 0 ? skirtMat : clubClothBlue,
          clubClothBlue, clubClothBlue, clubClothBlue, clubClothBlue,
        ]
      );
      tbl.position.y = 0.39;
      tbl.castShadow = !world.isMobile;
      tbl.receiveShadow = true;
      tg.add(tbl);
      // Brochures, tri-fold display board & giveaways on the table
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.56, 0.92), skirtMat);
      board.position.set(-t.faceDir * 0.24, 1.06, 0);
      tg.add(board);
      for (let f = -1; f <= 1; f++) {
        const stack = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.28), flyerMats[(i + f + 3) % 3]);
        stack.position.set(t.faceDir * 0.14, 0.80, f * 0.56);
        stack.rotation.y = f * 0.15;
        tg.add(stack);
      }
      world.root.add(tg);
      registerPropBox3D(t.x, t.z, 0.92, 2.25, 0.86);

      // Curved Teardrop Feather Flag standing right beside each club table!
      const fg = new THREE.Group();
      fg.position.set(t.x + t.faceDir * 0.22, 0.148, t.z - 1.48);
      fg.rotation.y = t.faceDir > 0 ? -0.35 : pi + 0.35;
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.42), flagPoleMat);
      base.position.y = 0.015;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 2.65, 6), flagPoleMat);
      pole.position.y = 1.34;
      const blade = new THREE.Mesh(teardropGeo, makeTeardropMat(t.flagA, t.flagB));
      blade.position.set(0.02, 0.62, 0);
      blade.castShadow = !world.isMobile;
      fg.add(base, pole, blade);
      world.root.add(fg);
      registerPropCircle3D(t.x + t.faceDir * 0.22, t.z - 1.48, 0.22);
    }

    // 3. Real MDC Kendall BUILDING 2 SOUTH FLAG GALLERY BREEZEWAY (Stop 8 — anchored flush to Building 2 south wall!)
    const rotCx = b2.x - 9.0; // Matches Building 2 South Rotunda center!
    const sgLeft = rotCx - 26.5, sgRight = rotCx + 21.5, sgCenterX = (sgLeft + sgRight) * 0.5, sgW = sgRight - sgLeft;
    const sgZ0 = b2S, sgZ1 = b2S + 10.6, sgCenterZ = (sgZ0 + sgZ1) * 0.5, sgD = sgZ1 - sgZ0;
    // Main roof slab + closely-spaced deeply ribbed precast concrete T-beams running N-S
    box(stone, sgCenterX, 5.76, sgCenterZ, sgW + 1.2, 0.38, sgD + 0.6);
    registerSlab3D(sgCenterX, sgCenterZ, sgW + 1.2, sgD + 0.6, 4.96, 5.96, 0, false);
    for (let rx = sgLeft; rx <= sgRight + 0.01; rx += 1.0) {
      box(stone, rx, 5.34, sgCenterZ, 0.18, 0.48, sgD + 0.2);
    }
    // Deep transverse girder along the south edge & mid-span
    box(stone, sgCenterX, 5.18, sgZ1 - 0.35, sgW + 0.6, 0.44, 0.42);
    box(stone, sgCenterX, 5.18, sgZ0 + 7.2, sgW + 0.6, 0.32, 0.34);

    // Tall square concrete support columns flanking the Rotunda Drum & south breezeway (clear of doorways!)
    for (const dx of [-24.8, -17.4, -7.8, 7.8, 15.2, 20.8]) {
      const cx = rotCx + dx;
      box(stone, cx, 0.22, sgZ1 - 0.9, 0.62, 0.2, 0.62);
      box(stone, cx, 2.74, sgZ1 - 0.9, 0.48, 4.86, 0.48);
      registerPropBox3D(cx, sgZ1 - 0.9, 0.56, 0.56);
    }
    // Black cylindrical downlight cans tucked between T-beam ribs overhead
    for (let lx = sgLeft + 4.0; lx <= sgRight - 3.0; lx += 4.5) {
      for (const lz of [sgZ0 + 4.5, sgZ0 + 8.4]) {
        box(poles, lx, 5.24, lz, 0.22, 0.32, 0.22, 0x1b1d21);
        downlight(lx,5.07,lz,.16);
      }
    }

    const diffuser=new THREE.MeshStandardMaterial({color:0xefe6cf,emissive:0xffd590});
    world.atmosphere.lampMaterials.push(diffuser);
    world.root.add(lenses.build(new THREE.BoxGeometry(),diffuser,{castShadow:false}));
    const falloff=artwork(128,128,c=>{
      const glow=c.createRadialGradient(64,64,0,64,64,64);
      glow.addColorStop(0,'white');
      glow.addColorStop(.45,'rgba(255,255,255,.55)');
      glow.addColorStop(1,'rgba(255,255,255,0)');
      c.fillStyle=glow;
      c.fillRect(0,0,128,128);
    });
    const wash=new THREE.MeshBasicMaterial({color:0xffba70,map:falloff,transparent:true,opacity:0,
      blending:THREE.AdditiveBlending,depthWrite:false,fog:false,polygonOffset:true,
      polygonOffsetFactor:-1,polygonOffsetUnits:-1});
    const spillMesh=spill.build(new THREE.PlaneGeometry(),wash,{castShadow:false,receiveShadow:false});
    if (spillMesh) {
      spillMesh.onBeforeRender=()=>{ wash.opacity=.082*diffuser.emissiveIntensity; };
      world.root.add(spillMesh);
    }

    // Modular precast concrete H-shaped benches wrapping beside the Rotunda Drum (Stop 8 signature!)
    const hBenchOffsets = [-23.8, -21.4, -19.0, -16.6, -6.0, 6.2, 8.6, 11.0, 13.4];
    for (const dx of hBenchOffsets) {
      const bx = rotCx + dx;
      const bz = dx < -15 ? sgZ0 + 6.8 : sgZ0 + 4.4;
      box(stone, bx, 0.46, bz, 1.85, 0.14, 0.56);
      for (const lx of [-0.72, 0.72]) box(stone, bx + lx, 0.22, bz, 0.16, 0.42, 0.52);
      box(stone, bx, 0.24, bz, 1.44, 0.1, 0.14);
      registerPropBox3D(bx, bz, 1.85, 0.56, 0.54);
    }
    // Royal-blue draped student-org tabling booth right in front of the left curved pebble drum (Stop 8!)
    box(trim, rotCx - 9.4, 0.45, sgZ0 + 6.0, 2.35, 0.78, 0.88, 0x1644a8);
    box(trim, rotCx - 9.4, 0.85, sgZ0 + 6.0, 2.4, 0.04, 0.92, 0x1d52c4);
    registerPropBox3D(rotCx - 9.4, sgZ0 + 6.0, 2.4, 0.94, 0.88);

    // Authentic MDC Kendall Building 2 International Flag Gallery (dense waving fabric flags in front of the Rotunda Drum!)
    const flagSpecs = [
      { kind: 'us' },
      { kind: 'cuba' },
      { kind: 'haiti' },
      { kind: 'colombia' },
      { kind: 'venezuela' },
      { kind: 'brazil' },
      { kind: 'jamaica' },
      { kind: 'dr' },
      { kind: 'pr' },
      { kind: 'peru' },
      { kind: 'argentina' },
      { kind: 'mexico' },
      { kind: 'mdc' },
      { kind: 'france' },
      { kind: 'italy' },
      { kind: 'spain' },
      { kind: 'germany' },
      { kind: 'japan' },
      { kind: 'ireland' },
      { kind: 'india' },
    ];
    const makeFlagTex = (spec) => artwork(192, 256, (c) => {
      const w = 192, h = 256;
      const hStripes = (cols, ratios) => {
        let y = 0;
        cols.forEach((col, idx) => {
          const sh = h * (ratios ? ratios[idx] : 1 / cols.length);
          c.fillStyle = col;
          c.fillRect(0, y, w, sh + 1);
          y += sh;
        });
      };
      const vStripes = (cols) => cols.forEach((col, idx) => {
        c.fillStyle = col;
        c.fillRect(idx * (w / cols.length), 0, w / cols.length + 1, h);
      });
      if (spec.kind === 'us') {
        for (let i = 0; i < 13; i++) { c.fillStyle = i % 2 ? '#f4f4ef' : '#b22234'; c.fillRect(i * (w / 13), 0, w / 13 + 1, h); }
        c.fillStyle = '#1b3668'; c.fillRect(0, 0, w * 0.48, h * 0.44);
        c.fillStyle = '#f8fafc';
        for (let r = 0; r < 5; r++) for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(14 + k * 21, 16 + r * 20, 3.2, 0, pi * 2); c.fill(); }
      } else if (spec.kind === 'cuba' || spec.kind === 'pr') {
        const blue = spec.kind === 'cuba' ? '#002a8f' : '#0050f0';
        const red = '#cf142b';
        vStripes(spec.kind === 'cuba' ? [blue, '#f4f4ef', blue, '#f4f4ef', blue] : [red, '#f4f4ef', red, '#f4f4ef', red]);
        c.fillStyle = spec.kind === 'cuba' ? red : blue;
        c.beginPath(); c.moveTo(0, 0); c.lineTo(w, 0); c.lineTo(w * 0.5, h * 0.42); c.closePath(); c.fill();
        c.fillStyle = '#ffffff'; c.beginPath(); c.arc(w * 0.5, h * 0.16, 15, 0, pi * 2); c.fill();
      } else if (spec.kind === 'haiti') {
        hStripes(['#00209f', '#d21034']);
        c.fillStyle = '#ffffff'; c.fillRect(w * 0.34, h * 0.38, w * 0.32, h * 0.24);
        c.fillStyle = '#15803d'; c.fillRect(w * 0.41, h * 0.43, w * 0.18, h * 0.14);
      } else if (spec.kind === 'colombia') {
        hStripes(['#fcd116', '#003893', '#ce1126'], [0.5, 0.25, 0.25]);
      } else if (spec.kind === 'venezuela') {
        hStripes(['#ffcc00', '#00247d', '#cf142b']);
        c.fillStyle = '#ffffff';
        for (let i = -3; i <= 3; i++) { c.beginPath(); c.arc(w * 0.5 + i * 16, h * 0.5 + Math.abs(i) * 4 - 4, 4, 0, pi * 2); c.fill(); }
      } else if (spec.kind === 'brazil') {
        c.fillStyle = '#009c3b'; c.fillRect(0, 0, w, h);
        c.fillStyle = '#ffdf00';
        c.beginPath(); c.moveTo(w * 0.5, 24); c.lineTo(w - 18, h * 0.5); c.lineTo(w * 0.5, h - 24); c.lineTo(18, h * 0.5); c.closePath(); c.fill();
        c.fillStyle = '#002776'; c.beginPath(); c.arc(w * 0.5, h * 0.5, 36, 0, pi * 2); c.fill();
        c.strokeStyle = '#ffffff'; c.lineWidth = 6; c.beginPath(); c.moveTo(w * 0.32, h * 0.53); c.quadraticCurveTo(w * 0.5, h * 0.45, w * 0.68, h * 0.5); c.stroke();
      } else if (spec.kind === 'jamaica') {
        c.fillStyle = '#009b3a'; c.fillRect(0, 0, w, h);
        c.fillStyle = '#141414';
        c.beginPath(); c.moveTo(0, 0); c.lineTo(w * 0.44, h * 0.5); c.lineTo(0, h); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(w, 0); c.lineTo(w * 0.56, h * 0.5); c.lineTo(w, h); c.closePath(); c.fill();
        c.strokeStyle = '#fed100'; c.lineWidth = 22;
        c.beginPath(); c.moveTo(0, 0); c.lineTo(w, h); c.moveTo(w, 0); c.lineTo(0, h); c.stroke();
      } else if (spec.kind === 'dr') {
        c.fillStyle = '#002d62'; c.fillRect(0, 0, w * 0.5, h * 0.5); c.fillRect(w * 0.5, h * 0.5, w * 0.5, h * 0.5);
        c.fillStyle = '#ce1126'; c.fillRect(w * 0.5, 0, w * 0.5, h * 0.5); c.fillRect(0, h * 0.5, w * 0.5, h * 0.5);
        c.fillStyle = '#ffffff'; c.fillRect(w * 0.42, 0, w * 0.16, h); c.fillRect(0, h * 0.43, w, h * 0.14);
      } else if (spec.kind === 'peru') {
        vStripes(['#d91023', '#f4f4ef', '#d91023']);
      } else if (spec.kind === 'argentina') {
        hStripes(['#74acdf', '#f4f4ef', '#74acdf']);
        c.fillStyle = '#f6b40e'; c.beginPath(); c.arc(w * 0.5, h * 0.5, 22, 0, pi * 2); c.fill();
      } else if (spec.kind === 'mexico') {
        vStripes(['#006847', '#f4f4ef', '#ce1126']);
        c.fillStyle = '#6b4423'; c.beginPath(); c.arc(w * 0.5, h * 0.5, 18, 0, pi * 2); c.fill();
      } else if (spec.kind === 'mdc') {
        c.fillStyle = '#0e4282'; c.fillRect(0, 0, w, h);
        c.fillStyle = '#f3b738'; c.fillRect(0, 22, w, 12); c.fillRect(0, h - 34, w, 12);
        c.fillStyle = '#f8fafc'; c.font = '900 62px Arial'; c.textAlign = 'center';
        c.fillText('MDC', w * 0.5, h * 0.48);
        c.font = 'bold 26px Arial'; c.fillStyle = '#7dd3fc'; c.fillText('KENDALL', w * 0.5, h * 0.64);
      } else if (spec.kind === 'france') {
        vStripes(['#002395', '#f4f4ef', '#ed2939']);
      } else if (spec.kind === 'italy') {
        vStripes(['#009246', '#f4f4ef', '#ce2b37']);
      } else if (spec.kind === 'germany') {
        hStripes(['#141414', '#dd0000', '#ffce00']);
      } else if (spec.kind === 'japan') {
        c.fillStyle = '#f8f8f5'; c.fillRect(0, 0, w, h);
        c.fillStyle = '#bc002d'; c.beginPath(); c.arc(w * 0.5, h * 0.5, 44, 0, pi * 2); c.fill();
      } else if (spec.kind === 'ireland') {
        vStripes(['#169b62', '#f4f4ef', '#ff883e']);
      } else if (spec.kind === 'india') {
        hStripes(['#ff9933', '#f4f4ef', '#138808']);
        c.strokeStyle = '#000080'; c.lineWidth = 4; c.beginPath(); c.arc(w * 0.5, h * 0.5, 19, 0, pi * 2); c.stroke();
      } else {
        hStripes(['#aa151b', '#f1bf00', '#aa151b'], [0.25, 0.5, 0.25]);
      }
      c.fillStyle = 'rgba(0,0,0,0.08)';
      for (let y = 0; y < h; y += 6) c.fillRect(0, y, w, 1);
      const hem = c.createLinearGradient(0, 0, 0, h);
      hem.addColorStop(0, 'rgba(0,0,0,0.18)');
      hem.addColorStop(0.14, 'rgba(0,0,0,0)');
      hem.addColorStop(0.86, 'rgba(0,0,0,0)');
      hem.addColorStop(1, 'rgba(0,0,0,0.14)');
      c.fillStyle = hem; c.fillRect(0, 0, w, h);
    });

    const flagGeo = new THREE.PlaneGeometry(0.96, 1.42, 5, 7);
    const windU = world.windUniform;
    const makeFlagMat = (tex, phase) => {
      const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.86, metalness: 0.0, side: THREE.DoubleSide });
      m.customProgramCacheKey = () => `breezeway-flag-${phase}`;
      m.onBeforeCompile = (shader) => {
        shader.uniforms.uWindTime = windU;
        shader.vertexShader = 'uniform float uWindTime;\n' + shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float hang = clamp(0.5 - position.y / 1.42, 0.0, 1.0);
          float w = sin(uWindTime * 2.2 + position.x * 3.1 + position.y * 2.6 + ${(phase * 1.37).toFixed(2)}) * 0.055 * hang * hang;
          float w2 = cos(uWindTime * 1.45 + position.x * 1.8 + ${(phase * 2.13).toFixed(2)}) * 0.028 * hang;
          transformed.z += w + w2;`
        );
      };
      return m;
    };

    const flagMats = flagSpecs.map((spec, idx) => makeFlagMat(makeFlagTex(spec), idx));
    // Hang the proud International Flag Gallery across Building 2's South Rotunda Breezeway!
    for (const [rowIdx, fz] of [[0, sgZ0 + 8.1], [1, sgZ0 + 9.85]]) {
      box(trim, sgCenterX, 4.98, fz, sgW - 2.4, 0.04, 0.04, steel);
      const count = 20;
      for (let i = 0; i < count; i++) {
        const fx = sgLeft + 2.5 + i * 2.22;
        box(trim, fx, 4.96, fz, 1.02, 0.032, 0.032, steel);
        const banner = new THREE.Mesh(flagGeo, flagMats[(i + rowIdx * 9) % flagMats.length]);
        banner.position.set(fx, 4.22, fz);
        // Subtle gallery angle like Stop 8 so flags read cleanly both straight-on & walking through the breezeway!
        banner.rotation.y = rowIdx === 0 ? 0.14 : -0.14;
        banner.receiveShadow = true;
        world.root.add(banner);
      }
    }
  }

  function table(x, z, color, shade) {
    box(poles, x, 0.94, z, 1.46, 0.085, 1.46, color);
    box(poles, x, 1.46, z, 0.09, 2.86, 0.09, steel);
    umbrellas.addPRS(x, 2.71, z, 0, 0, 0, 3.56, 0.65, 3.56, shade);
    registerPropCircle3D(x, z, 1.23);
    for (let i = 0; i < 4; i++) {
      const a = i * pi / 2;
      const sx = Math.sin(a), sz = Math.cos(a);
      box(trim, x + sx, 0.58, z + sz, 0.72, 0.08, 0.46, color, a);
      box(trim, x + sx * 1.21, 0.8, z + sz * 1.21, 0.72, 0.41, 0.06, color, a);
      box(poles, x + sx, 0.32, z + sz, 0.085, 0.55, 0.085, steel);
      box(trim, x + sx * 0.5, 0.22, z + sz * 0.5, 0.08, 0.08, 1, steel, a);
    }
  }

  const pl = rectTo3D(PLAZAS[0].rect);
  const b6F = footprint('6');
  const b100F = footprint('100');
  const tpX = b6F.x + b6F.w * 0.5 + 12.5, tpZ = b6F.z;

  function talkingPlace() {
    // Keep the existing accessible grade. Place the tile court cleanly east of Building 6!
    const tiles = artwork(512, 512, ctx => {
      ctx.fillStyle = '#c5a68b';
      ctx.fillRect(0, 0, 512, 512);
      for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) {
        ctx.fillStyle = ['#ac6143','#a35a3e','#ab684b','#b87051'][(i * j + i + 3 * j) % 4];
        ctx.fillRect(i * 32, j * 32, 31, 31);
      }
    });
    tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping;
    tiles.repeat.set(2, 3);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 16), new THREE.MeshStandardMaterial({map: tiles}));
    floor.rotation.x = -pi / 2;
    floor.position.set(tpX, 0.151, tpZ);
    floor.receiveShadow = true;
    world.root.add(floor);
    for (const z of [tpZ - 7.6, tpZ + 7.6]) {
      box(stone, tpX, 0.4, z, 7.7, 0.54, 0.77);
      registerPropBox3D(tpX, z, 7.7, 0.77, 0.67);
    }
    for (const x of [tpX - 2.4, tpX + 2.5]) for (const z of [tpZ - 4.4, tpZ + 4.4]) table(x, z, navy, 0x99b6cf);
    for (const [x, z] of [[pl.x + 28, pl.z - 22], [pl.x + 33, pl.z - 22], [pl.x + 30, pl.z + 22]]) table(x, z, navy, 0x8db2d1);
    // Finn's Bistro patio anchored cleanly around Building 100!
    [
      [b100F.x - 16, b100F.z - 12], [b100F.x - 16, b100F.z], [b100F.x - 16, b100F.z + 12],
      [b100F.x + 22, b100F.z - 10], [b100F.x + 22, b100F.z + 6], [b100F.x, b100F.z - b100F.d * 0.5 - 6],
      [b100F.x - 26, b100F.z - 6], [b100F.x - 26, b100F.z + 10],
    ].forEach(([x,z], i) => table(x, z, [0x108b8f, 0xe47732, navy][i % 3], i % 2 ? 0xdd692d : navy));
    const fabric = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.86 });
    world.root.add(umbrellas.build(new THREE.ConeGeometry(0.5, 1, 10, 1, true), fabric));
  }

  for (const b of BUILDINGS) {
    if (profiles[b.code]) b.parts.forEach((part, i) => academic(b, rectTo3D(part), i));
  }
  serviceBuildings();
  // Building 9 (authentic 2-story west overhang: 2nd-floor balcony + top roof deck)
  const b9F = footprint('9');
  const nine = elevations(b9F, box)[3];
  const b9OverLen = Math.min(b9F.d - 22, 68);
  nine.panel(stone, 0, 4.29, 2.6, b9OverLen, 0.48, 5.4);
  registerSlab3D(b9F.x - b9F.w * 0.5 - 2.6, b9F.z, 5.4, b9OverLen, 4.05, 5.80, 0, false);
  nine.panel(stone, 0, 4.94, 4.94, b9OverLen, 0.85, 0.32);
  nine.panel(stone, 0, 5.64, 4.94, b9OverLen, 0.29, 0.32);
  // Roof slab extending cleanly across the 2nd-floor balcony (no 3rd-story parapet!)
  nine.panel(stone, 0, 9.88, 2.6, b9OverLen, 0.44, 5.4);
  const b9ColCount = Math.max(6, Math.round(b9OverLen / 7.2));
  for (let i = 0; i <= b9ColCount; i++) {
    const u = -b9OverLen * 0.46 + i * (b9OverLen * 0.92 / b9ColCount);
    nine.panel(stone, u, 4.9, 4.93, 0.39, 9.8, 0.46);
    const [cx, cz] = nine.point(u, 4.93);
    registerPropBox3D(cx, cz, 0.46, 0.39);
  }
  // Building 8 South Entrance: Authentic MDC Bookstore & Food Court Terracotta Portico (matches real Bldg H/8000 photo!)
  const b8 = footprint('8');
  const b8South = b8.z + b8.d / 2;
  const terraTex = artwork(512, 512, (c) => {
    c.fillStyle = '#b99c88';
    c.fillRect(0, 0, 512, 512);
    const cols = ['#a1583e', '#985038', '#ac6044', '#904a33', '#a65c42'];
    for (let gx = 0; gx < 16; gx++) for (let gy = 0; gy < 16; gy++) {
      c.fillStyle = cols[(gx * 5 + gy * 7 + gx * gy) % cols.length];
      c.fillRect(gx * 32 + 1.5, gy * 32 + 1.5, 29, 29);
    }
  });
  terraTex.wrapS = terraTex.wrapT = THREE.RepeatWrapping;
  terraTex.repeat.set(4, 2);
  const terraApron = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 6.2),
    new THREE.MeshStandardMaterial({ map: terraTex, roughness: 0.72 })
  );
  terraApron.rotation.x = -pi / 2;
  terraApron.position.set(b8.x, 0.125, b8South + 3.0);
  terraApron.receiveShadow = true;
  world.root.add(terraApron);

  // Iconic green circular "We are happy you are here!" floor welcome sticker right outside the doors
  const welcomeStickerTex = artwork(256, 256, (c) => {
    c.clearRect(0, 0, 256, 256);
    c.fillStyle = '#22a559';
    c.beginPath(); c.arc(128, 128, 120, 0, pi * 2); c.fill();
    c.fillStyle = '#ffffff'; c.font = 'bold 30px Arial'; c.textAlign = 'center';
    c.fillText('We are', 128, 92);
    c.fillText('happy you', 128, 130);
    c.fillText('are here!', 128, 168);
  });
  const welcomeSticker = new THREE.Mesh(
    new THREE.PlaneGeometry(1.15, 1.15),
    new THREE.MeshStandardMaterial({ map: welcomeStickerTex, transparent: true, alphaTest: 0.3, roughness: 0.75 })
  );
  welcomeSticker.rotation.x = -pi / 2;
  welcomeSticker.position.set(b8.x - 1.2, 0.132, b8South + 2.45);
  world.root.add(welcomeSticker);

  // 4-Bay Crisp White Transom Signage above Building 8 glass doors: [MDC] | [BOOKSTORE] | [BOOKSTORE] | [SHARKS]
  const bsTransomTex = artwork(1536, 192, (c) => {
    c.fillStyle = '#f8fafc'; c.fillRect(0, 0, 1536, 192);
    c.fillStyle = '#2e2926';
    for (const bx of [384, 768, 1152]) c.fillRect(bx - 6, 0, 12, 192);
    // Bay 1: MDC Logo
    c.fillStyle = '#4e79b2'; c.font = '900 88px Arial'; c.textAlign = 'center';
    c.fillText('MD', 192, 108);
    c.fillStyle = '#64748b'; c.font = 'bold 26px Arial';
    c.fillText('Miami Dade College', 192, 154);
    // Bays 2 & 3: Varsity outline BOOKSTORE
    c.lineWidth = 4; c.strokeStyle = '#1e40af'; c.fillStyle = '#e0e7ff';
    c.font = '900 58px Arial';
    for (const cx of [576, 960]) {
      c.fillText('BOOKSTORE', cx, 118, 340);
      c.strokeText('BOOKSTORE', cx, 118, 340);
    }
    // Bay 4: MDC SHARKS
    c.fillStyle = '#0e3c78'; c.font = '900 54px Arial';
    c.fillText('SHARKS', 1344, 116);
    c.fillStyle = '#64748b'; c.font = 'bold 22px Arial';
    c.fillText('FOOD COURT  •  AI CENTER', 1344, 156);
  });
  // Mount cleanly right above the glass storefront doors & below the y=4.0 concrete overhang
  box(trim, b8.x, 3.38, b8South + 0.78, 13.56, 0.94, 0.12, dark);
  decal(b8.x, 3.38, b8South + 0.86, 0, 13.4, 0.86, bsTransomTex);

  // Charming Red-Framed Chalkboard A-Frame ("Store Hours") right outside the Bookstore doors!
  const chalkTex = artwork(192, 256, (c) => {
    c.fillStyle = '#991b1b'; c.fillRect(0, 0, 192, 256);
    c.fillStyle = '#1e2228'; c.fillRect(14, 14, 164, 228);
    c.fillStyle = '#f8fafc'; c.font = 'italic bold 26px Arial'; c.textAlign = 'center';
    c.fillText('Store Hours', 96, 56);
    c.font = '18px Arial'; c.fillStyle = '#cbd5e1';
    c.fillText('Mon–Thu 8–7', 96, 102);
    c.fillText('Fri  8–4', 96, 134);
    c.fillStyle = '#fde047'; c.font = 'bold 20px Arial';
    c.fillText('MDC GEAR', 96, 184);
    c.fillText('& TEXTBOOKS', 96, 212);
  });
  const aFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.96, 0.14),
    new THREE.MeshStandardMaterial({ map: chalkTex, roughness: 0.72 })
  );
  aFrame.position.set(b8.x + 2.35, 0.58, b8South + 1.85);
  aFrame.rotation.set(-0.14, -0.22, 0);
  world.root.add(aFrame);
  registerPropBox3D(b8.x + 2.35, b8South + 1.85, 0.75, 0.45, 0.98);

  // Flat, ribbed service wall and screened vents facing the west access drive (2-story height matching Building 8!).
  const eight = elevations(b8, box)[3];
  eight.panel(stone, 0, 5.25, 1.5, b8.d, 10.5, 0.28);
  const b8Ribs = Math.floor(b8.d / 4);
  for (let i = -b8Ribs; i <= b8Ribs; i++) eight.panel(stone, i * 2, 5.25, 1.89, 0.17, 10.5, 0.63);
  for (const u of [-14, 4, 14]) {
    eight.panel(trim, u, 3.4, 1.68, 1.8, 6.4, 0.12, dark);
    for (let i = 0; i < 18; i++) eight.panel(trim, u, 0.46 + i * 0.34, 1.82, 1.82, 0.12, 0.23, steel);
  }
  registerPropBox3D(b8.x - b8.w * 0.5 - 1.5, b8.z, 1.76, b8.d);

  // =========================================================================
  // BUILDING 8 — HERNANDEZ CENTER NORTH STREET-VIEW FACADE (Exact Street View Match!)
  // Monumental thick weathered concrete roof fascia, 2-story white projecting vertical window frames
  // with "Kendall Food Court" & Chick-fil-A window decals, open 2nd-floor shaded balcony with slotted
  // parapet, colorful blue/lime silverware mural wall, concrete H-benches, "8 Hernandez Center" sign,
  // magenta Ti-plant bed, dense fan-palm clusters & yellow street curb!
  // =========================================================================
  const b8North = b8.z - b8.d / 2; // z = -12.0 (facing -Z NORTH toward Bamboo Drive / drop-off!)
  const b8NorthF = b8North - 1.65; // Clean outer architectural fascia plane forward of academic() gallery rails

  // 1. Monumental continuous deep weathered concrete roof fascia band across the full north elevation (y = 8.6..10.9m!)
  box(stone, b8.x, 9.78, b8NorthF - 0.15, b8.w + 3.6, 2.28, 0.95);
  box(trim, b8.x, 10.92, b8NorthF - 0.15, b8.w + 3.8, 0.14, 1.05, 0x8e8b84);
  for (let s = -18; s <= 18; s += 6) {
    box(trim, b8.x + s, 9.78, b8NorthF - 0.64, 0.06, 2.22, 0.04, 0x6b6760);
    // Subtle dark floodlight boxes tucked beneath the upper fascia edge (Street View top!)
    if (s % 12 === 0) box(trim, b8.x + s, 8.95, b8NorthF - 0.72, 0.46, 0.24, 0.26, dark);
  }

  // 2. Center 2-Story Projecting White/Concrete Framed Curtain-Wall Food Court Bays!
  // (Viewed from the north street looking south: +X is left, -X is right!)
  const fcLeft = b8.x + 11.4, fcRight = b8.x - 2.4;
  const fcMidX = (fcLeft + fcRight) * 0.5;
  const fcW = fcLeft - fcRight;
  // Clean recessed dark reflective glass backing across all 3 tall Food Court bays (forward of academic() rails!)
  box(glazing, fcMidX, 4.35, b8NorthF + 0.22, fcW + 1.2, 8.6, 0.34, 0x16222a);
  // Keep Building 8's projecting north street-view Food Court & mural wall solid so players never clip inside it!
  registerPropBox3D(b8.x, b8North - 0.85, b8.w + 0.5, 1.7);
  // Crisp bright light-concrete projecting vertical bay frames & mid-floor transom slab (Street View center!)
  box(trim, fcMidX, 8.58, b8NorthF - 0.28, fcW + 0.5, 0.28, 1.35, 0xe8e6df);
  box(trim, fcMidX, 4.42, b8NorthF - 0.18, fcW + 0.3, 0.56, 1.15, 0xd9d6ce);
  for (let i = 0; i < 4; i++) {
    const fx = fcRight + i * (fcW / 3);
    box(trim, fx, 4.35, b8NorthF - 0.26, 0.28, 8.65, 1.28, 0xe8e6df);
    registerPropBox3D(fx, b8NorthF - 0.26, 0.34, 1.28);
  }
  // Subtle dark horizontal mullions on the upper 2nd-floor Food Court glass
  for (const my of [5.85, 7.25]) box(trim, fcMidX, my, b8NorthF + 0.02, fcW, 0.08, 0.08, dark);

  // Authentic Ground-Floor Window Graphics: Center "Kendall Food Court" + Flanking Red "Chick-fil-A" Posters!
  const kfcTextTex = artwork(512, 512, (c) => {
    c.clearRect(0, 0, 512, 512);
    c.fillStyle = 'rgba(18,24,30,0.45)';
    c.fillRect(0, 0, 512, 512);
    c.fillStyle = '#f8fafc';
    c.textAlign = 'center';
    c.font = 'bold 74px Georgia, serif';
    c.fillText('Kendall', 256, 224);
    c.font = 'bold 66px Georgia, serif';
    c.fillText('Food Court', 256, 306);
  });
  const cfaPosterTex = artwork(256, 384, (c) => {
    c.fillStyle = '#b91c1c';
    c.fillRect(0, 0, 256, 384);
    c.fillStyle = '#f8fafc';
    c.fillRect(14, 14, 228, 356);
    c.fillStyle = '#c81e1e';
    c.fillRect(22, 22, 212, 340);
    // Stylized white crest emblem + crisp script logo
    c.fillStyle = '#ffffff';
    c.beginPath(); c.arc(128, 152, 62, 0, pi * 2); c.fill();
    c.fillStyle = '#c81e1e';
    c.font = 'italic 900 76px Georgia, serif';
    c.textAlign = 'center';
    c.fillText('C', 124, 178);
    c.fillStyle = '#ffffff';
    c.font = 'italic bold 40px Georgia, serif';
    c.fillText('Chick-fil-A', 128, 286, 196);
    c.font = 'bold 18px Arial';
    c.fillStyle = '#fecaca';
    c.fillText('NOW SERVING', 128, 326);
  });
  // Facing NORTH (-Z), so rotation = pi!
  decal(fcMidX, 2.25, b8NorthF + 0.02, pi, 3.9, 3.6, kfcTextTex);
  for (const side of [-1, 1]) {
    decal(fcMidX + side * (fcW / 3), 2.38, b8NorthF + 0.01, pi, 1.55, 2.25, cfaPosterTex);
  }

  // 4 Low Precast Concrete H-Benches neatly lined outside the Food Court glass (Street View center-bottom!)
  for (let i = 0; i < 4; i++) {
    const bx = fcRight + 0.8 + i * 2.4;
    box(stone, bx, 0.44, b8NorthF - 1.05, 1.85, 0.14, 0.56);
    for (const lx of [-0.72, 0.72]) box(stone, bx + lx, 0.22, b8NorthF - 1.05, 0.16, 0.42, 0.52);
    registerPropBox3D(bx, b8NorthF - 1.05, 1.85, 0.56, 0.52);
  }

  // 3. RIGHT HALF (West half of North Facade: x = b8.x - 26.5 .. b8.x - 2.6):
  // Open Shaded 2nd-Floor Balcony with Iconic Horizontal Slotted Brutalist Concrete Parapet + Silverware Mural Wall!
  const rightX0 = b8.x - 26.5, rightX1 = b8.x - 2.6;
  const rightCx = (rightX0 + rightX1) * 0.5, rightW = rightX1 - rightX0;
  // Deep shaded dark open-air 2nd-floor ceiling bay + clean recessed dark ground wall behind the mural
  box(trim, rightCx, 6.65, b8NorthF + 0.3, rightW, 4.2, 0.34, 0x1b1e23);
  box(trim, rightCx, 2.2, b8NorthF + 0.32, rightW, 4.2, 0.34, 0x26292e);
  // Slotted horizontal Brutalist concrete 2nd-floor parapet wall (lower deck slab + crisp dark slot + solid upper parapet!)
  box(stone, rightCx, 4.45, b8NorthF - 0.18, rightW + 0.4, 0.78, 1.25);
  box(stone, rightCx, 5.56, b8NorthF - 0.48, rightW + 0.4, 0.86, 0.48);
  for (let px = rightX0 + 1.5; px <= rightX1 - 1.5; px += 4.6) {
    box(stone, px, 5.0, b8NorthF - 0.48, 0.34, 0.44, 0.44);
  }
  // Slender structural concrete piers inside the shaded open balcony
  for (const px of [b8.x - 14.5, b8.x - 24.5]) {
    box(stone, px, 6.75, b8NorthF - 0.32, 0.48, 4.3, 0.48);
  }

  // Iconic Playful Colorful Modern "FORK / SPOON / KNIFE" Silverware Dining Mural on Ground-Floor Wall! (Street View right!)
  const muralTex = artwork(1024, 384, (c) => {
    c.fillStyle = '#c8ced4';
    c.fillRect(0, 0, 1024, 384);
    const cols = 10;
    const cw = 1024 / cols;
    for (let i = 0; i < cols; i++) {
      const x0 = i * cw;
      const cx = x0 + cw * 0.5;
      // Alternating subtle light-gray & muted slate panels
      c.fillStyle = i % 2 === 0 ? '#bac2ca' : '#cfd5db';
      c.fillRect(x0, 0, cw, 384);
      // Bold stylized vertical cobalt-blue, lime-green & charcoal silverware silhouettes!
      const kind = i % 3;
      const palette = ['#2d4fa8', '#68a628', '#3c4856', '#3362c4', '#7ab832'];
      c.fillStyle = palette[i % palette.length];
      if (kind === 0) {
        // Stylized giant upright SPOON
        c.beginPath(); c.ellipse(cx, 128, cw * 0.34, 98, 0, 0, pi * 2); c.fill();
        c.fillRect(cx - cw * 0.12, 210, cw * 0.24, 174);
      } else if (kind === 1) {
        // Stylized giant inverted BOTTLE / SPOON-NECK silhouette
        c.beginPath(); c.ellipse(cx, 266, cw * 0.34, 96, 0, 0, pi * 2); c.fill();
        c.fillRect(cx - cw * 0.12, 0, cw * 0.24, 190);
      } else {
        // Stylized giant upright FORK with tall crisp tines!
        c.fillRect(cx - cw * 0.3, 126, cw * 0.6, 56);
        for (const tx of [-0.26, -0.09, 0.09, 0.26]) c.fillRect(cx + tx * cw - 5, 22, 10, 114);
        c.fillRect(cx - cw * 0.12, 176, cw * 0.24, 208);
      }
      // Subtle vertical architectural panel seam
      c.fillStyle = 'rgba(32,38,44,0.22)';
      c.fillRect(x0, 0, 3, 384);
    }
  });
  decal(b8.x - 10.6, 2.2, b8NorthF + 0.12, pi, 15.8, 3.85, muralTex);

  // 4. LEFT HALF (East half of North Facade: x = b8.x + 11.8 .. b8.x + 26.5):
  // Continuing white vertical concrete bays + lush dense tropical Fan Palm / Palmetto clusters!
  for (let fx = b8.x + 15.5; fx <= b8.x + 25.5; fx += 4.6) {
    box(trim, fx, 4.35, b8NorthF - 0.16, 0.26, 8.65, 1.15, 0xe5e3dc);
  }

  // 5. FOREGROUND "8 Hernandez Center" MDC MONUMENT SIGN, MAGENTA TI-PLANT BED, FAN PALMS & YELLOW CURB!
  // Crisp MDC Royal-Blue Monument Sign on twin matte-black steel legs (Street View foreground right!)
  const hcSignX = b8.x - 12.6, hcSignZ = b8NorthF - 3.6;
  const hcSignTex = artwork(512, 192, (c) => {
    c.fillStyle = '#255bb5';
    c.fillRect(0, 0, 512, 192);
    c.fillStyle = '#1b4791';
    c.fillRect(0, 0, 512, 10);
    c.fillRect(0, 182, 512, 10);
    c.fillStyle = '#ffffff';
    c.textBaseline = 'middle';
    c.textAlign = 'left';
    c.font = 'bold 116px Arial';
    c.fillText('8', 28, 100);
    c.font = 'bold 42px Arial';
    c.fillText('Hernandez Center', 112, 98, 376);
  });
  const hcPostMat = new THREE.MeshStandardMaterial({ color: 0x1a1e24, roughness: 0.45, metalness: 0.6 });
  const hcSignMesh = new THREE.Mesh(
    new THREE.BoxGeometry(2.65, 0.96, 0.14),
    [hcPostMat, hcPostMat, hcPostMat, hcPostMat,
      new THREE.MeshStandardMaterial({ map: hcSignTex, roughness: 0.42 }),
      new THREE.MeshStandardMaterial({ map: hcSignTex, roughness: 0.42 })]
  );
  hcSignMesh.position.set(hcSignX, 1.18, hcSignZ);
  hcSignMesh.castShadow = !world.isMobile;
  for (const px of [-1.15, 1.15]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.68, 0.1), hcPostMat);
    post.position.set(hcSignX + px, 0.84, hcSignZ);
    world.root.add(post);
  }
  world.root.add(hcSignMesh);
  registerPropBox3D(hcSignX, hcSignZ, 2.75, 0.45, 1.72);

  // Foreground sidewalk apron + warm pine-bark mulch beds + bright yellow-painted street drop-off curb + Bamboo Drive asphalt!
  const b8NorthWalk = new THREE.Mesh(
    new THREE.PlaneGeometry(b8.w + 4, 6.2),
    new THREE.MeshStandardMaterial({ color: 0xcfcac0, roughness: 0.88 })
  );
  b8NorthWalk.rotation.x = -pi / 2;
  b8NorthWalk.position.set(b8.x, 0.105, b8NorthF - 3.1);
  b8NorthWalk.receiveShadow = true;
  world.root.add(b8NorthWalk);
  // Small crisp turf verge tucked behind the yellow curb left of the entry walk (exact Street View detail!)
  const b8VergeTurf = new THREE.Mesh(
    new THREE.PlaneGeometry(9.6, 1.85),
    new THREE.MeshStandardMaterial({ color: 0x4f7d36, roughness: 0.94 })
  );
  b8VergeTurf.rotation.x = -pi / 2;
  b8VergeTurf.position.set(b8.x + 5.8, 0.112, b8NorthF - 5.15);
  b8VergeTurf.receiveShadow = true;
  world.root.add(b8VergeTurf);
  // Iconic yellow-painted drop-off curb right along the Bamboo Drive edge (Street View foreground!)
  box(trim, b8.x, 0.14, b8NorthF - 6.3, b8.w + 4.0, 0.22, 0.36, 0xd9a728);
  // Sun-weathered Bamboo Drive asphalt street drop-off lane directly abutting the yellow curb!
  const b8AsphaltTex = artwork(256, 256, (c) => {
    c.fillStyle = '#3c4047';
    c.fillRect(0, 0, 256, 256);
    let s = 9182;
    const rnd = () => ((s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296);
    for (let i = 0; i < 3200; i++) {
      const v = 46 + Math.floor(rnd() * 34);
      c.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
      c.fillRect(rnd() * 256, rnd() * 256, 2, 2);
    }
  });
  b8AsphaltTex.wrapS = b8AsphaltTex.wrapT = THREE.RepeatWrapping;
  b8AsphaltTex.repeat.set(8, 3);
  const b8StreetLane = new THREE.Mesh(
    new THREE.PlaneGeometry(b8.w + 8.0, 14.5),
    new THREE.MeshStandardMaterial({ map: b8AsphaltTex, roughness: 0.92 })
  );
  b8StreetLane.rotation.x = -pi / 2;
  b8StreetLane.position.set(b8.x, 0.098, b8NorthF - 13.72);
  b8StreetLane.receiveShadow = true;
  world.root.add(b8StreetLane);

  // Lush Magenta-Red Ti Plant (Cordyline) bed around the "8 Hernandez Center" sign + Dense Fan Palms on the left!
  const tiBed = new THREE.Mesh(
    new THREE.BoxGeometry(15.2, 0.08, 3.2),
    new THREE.MeshStandardMaterial({ color: 0x453120, roughness: 0.96 })
  );
  tiBed.position.set(b8.x - 13.4, 0.115, b8NorthF - 2.65);
  world.root.add(tiBed);
  const tiMulchLeft = new THREE.Mesh(
    new THREE.BoxGeometry(11.5, 0.06, 2.4),
    new THREE.MeshStandardMaterial({ color: 0x5c3e26, roughness: 0.96 })
  );
  tiMulchLeft.position.set(b8.x + 7.2, 0.112, b8NorthF - 1.55);
  world.root.add(tiMulchLeft);

  const b8PlantInst = new InstanceCollector();
  const b8FrondGeo = new THREE.BufferGeometry();
  const fv = [], fi = [];
  for (let s = 0; s <= 5; s++) {
    const t = s / 5;
    const hw = 0.24 * Math.pow(Math.sin(pi * t), 0.65);
    const y = 1.65 * t - 0.72 * t * t;
    const z = 1.05 * t * t;
    fv.push(-hw, y, z, 0, y + 0.025, z, hw, y, z);
    if (s < 5) {
      const j = s * 3;
      fi.push(j, j + 3, j + 1, j + 1, j + 3, j + 4, j + 1, j + 4, j + 2, j + 2, j + 4, j + 5);
    }
  }
  b8FrondGeo.setAttribute('position', new THREE.Float32BufferAttribute(fv, 3));
  b8FrondGeo.setIndex(fi);
  b8FrondGeo.computeVertexNormals();

  // Deep crimson-magenta Hawaiian Ti plants behind the "8 Hernandez Center" sign + low green border in front!
  const tiColors = [0x8b1e3f, 0xa8254a, 0x6f1932, 0xb83258, 0x5d182d];
  const lowGreens = [0x2d5e2b, 0x3d7536, 0x4e8842, 0x244f22];
  for (let i = 0; i < 16; i++) {
    const tx = b8.x - 6.5 - i * 0.92;
    for (let k = 0; k < 7; k++) {
      const a = k * 0.9 + i * 1.3;
      b8PlantInst.addPRS(tx, 0.14, b8NorthF - 1.85 + (i % 2) * 0.35, 0.15, a, 0.1, 0.75, 0.92, 0.75, tiColors[(i + k) % tiColors.length]);
    }
    if (i % 2 === 0) {
      for (let k = 0; k < 6; k++) {
        const a = k * 1.05 + i;
        b8PlantInst.addPRS(tx, 0.12, b8NorthF - 3.65, 0.32, a, 0, 0.55, 0.45, 0.55, lowGreens[(i + k) % lowGreens.length]);
      }
    }
  }
  // Lush dense multi-stemmed tropical Fan Palm clusters framing the left side of Building 8 (Street View far left!)
  const fanPalmCenters = [
    [b8.x + 12.8, b8NorthF - 1.65, 2.35, 4.1],
    [b8.x + 15.2, b8NorthF - 2.1, 2.65, 5.2],
    [b8.x + 17.8, b8NorthF - 1.75, 2.5, 4.7],
    [b8.x + 20.6, b8NorthF - 2.0, 2.7, 5.4],
    [b8.x + 23.6, b8NorthF - 1.8, 2.4, 4.5],
  ];
  const fanTrunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4b39, roughness: 0.94 });
  for (const [fx, fz, fsc, fh] of fanPalmCenters) {
    // Cluster of 2 slender slightly angled multi-stem fan palm trunks
    for (const [dx, dz, lean, th] of [[0, 0, 0.05, fh], [0.55, -0.35, -0.08, fh * 0.72]]) {
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, th, 7), fanTrunkMat);
      tr.position.set(fx + dx, th * 0.5, fz + dz);
      tr.rotation.z = lean;
      tr.castShadow = !world.isMobile;
      world.root.add(tr);
    }
    for (let tier = 0; tier < 3; tier++) {
      const n = 10;
      const ty = 0.55 + tier * (fh * 0.36);
      const tScale = tier === 2 ? fsc * 1.08 : fsc * 0.92;
      for (let k = 0; k < n; k++) {
        const a = (k / n) * pi * 2 + tier * 0.42 + fx;
        const pitch = tier === 0 ? 0.22 : (tier === 1 ? -0.05 : -0.34);
        b8PlantInst.addPRS(fx, ty, fz, pitch, a, 0.14, tScale * 0.92, tScale * 1.12, tScale * 0.92, lowGreens[(k + tier) % lowGreens.length]);
      }
    }
  }
  const b8PlantMesh = b8PlantInst.build(
    b8FrondGeo,
    new THREE.MeshStandardMaterial({ roughness: 0.72, side: THREE.DoubleSide }),
    { castShadow: !world.isMobile, receiveShadow: true }
  );
  if (b8PlantMesh) world.root.add(b8PlantMesh);
  // MDC Conference Day 2026, Flickr album 72177720332430072.
  // Adapt the low, lamp-lined approach to the clear east side of our Olympic pool.
  const bGF = footprint('G');
  const walkX = bGF.x + 30.5;
  const walkZ = bGF.z + bGF.d * 0.5 + 18.0;
  const paving = artwork(512, 336, ctx => {
    ctx.fillStyle = '#7d8083';
    ctx.fillRect(0, 0, 512, 336);
    let seed = 21;
    const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 18000; i++) {
      ctx.fillStyle = i % 2 ? '#403c3933' : '#ecdcc940';
      ctx.fillRect(rand() * 512, rand() * 336, 1.5, 1.5);
    }
    ctx.fillStyle = '#bfbcb5';
    ctx.fillRect(0, 0, 512, 4);
    ctx.fillStyle = '#5e5c5c';
    ctx.fillRect(0, 4, 512, 1);
  });
  paving.wrapT = THREE.RepeatWrapping;
  paving.repeat.y = 6;
  const path = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 26.0),
    new THREE.MeshStandardMaterial({ map: paving, roughness: .94 }));
  path.rotation.x = -pi / 2;
  path.position.set(walkX, .155, walkZ);
  path.receiveShadow = true;
  world.root.add(path);
  for (const edge of [-1, 1]) {
    const x = walkX + 2.31 * edge;
    box(stone, x, .59, walkZ, .24, .91, 26.0);
    box(trim, x, .22, walkZ, .254, .14, 26.0, 0x948e80);
    box(trim, x, 1.055, walkZ, .265, .036, 26.0, 0xd5cebf);
    registerPropBox3D(x, walkZ, .27, 26.0, 1.08);
    for (const dz of [-8.0, 0, 8.0]) {
      const z = walkZ + dz;
      box(trim, x - edge * .126, .57, z, .03, .273, .46, steel);
      box(trim, x - edge * .144, .57, z, .016, .216, .397, 0x454744);
      for (let i = -2; i <= 2; i++) {
        box(trim, x - edge * .156, .57 + i * .039, z, .018, .016, .38, 0xc9c7b9);
      }
    }
  }

  // Iconic Concept3D Stop 13 & Stop 2 Fred Shaw Plaza Raised Concrete Royal Palm & Hammock Island!
  // Dynamically anchored to the true-scale Fred Shaw Plaza center!
  const islandCx = pl.x - 10, islandCz = pl.z - 4, islandW = 11.4, islandD = 10.6;
  const copingTone = 0xded6c5;
  const kickShadow = 0x676157;
  // Inner solid poured-concrete retaining core (jumpable topY = 0.88m!)
  box(stone, islandCx, 0.44, islandCz, islandW - 1.15, 0.84, islandD - 1.15);
  // Subtle recessed dark toe-kick plinth around the entire outer base
  box(trim, islandCx, 0.12, islandCz, islandW - 0.18, 0.14, islandD - 0.18, kickShadow);
  registerPropBox3D(islandCx, islandCz, islandW, islandD, 0.88);

  // Corner architectural concrete piers (matching Stop 13 Angle 2!)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const cx = islandCx + sx * (islandW * 0.5 - 0.42);
    const cz = islandCz + sz * (islandD * 0.5 - 0.42);
    box(stone, cx, 0.46, cz, 0.84, 0.84, 0.84);
    box(trim, cx, 0.895, cz, 0.9, 0.06, 0.9, copingTone);
  }

  // Carved recessed square seating niches along NORTH & SOUTH walls (6 niches per side!)
  const nsNicheCount = 6;
  const nsInnerSpan = islandW - 1.68;
  const nsStep = nsInnerSpan / nsNicheCount;
  for (const sz of [-1, 1]) {
    const wallZ = islandCz + sz * (islandD * 0.5 - 0.34);
    const seatZ = islandCz + sz * (islandD * 0.5 - 0.31);
    const backZ = islandCz + sz * (islandD * 0.5 - 0.62);
    // Continuous recessed backrest wall behind niches + upper coping lintel strip
    box(stone, islandCx, 0.46, backZ, nsInnerSpan + 0.1, 0.84, 0.24);
    box(trim, islandCx, 0.895, backZ, nsInnerSpan + 0.16, 0.06, 0.34, copingTone);
    for (let i = 0; i < nsNicheCount; i++) {
      const nx = islandCx - nsInnerSpan * 0.5 + (i + 0.5) * nsStep;
      // Individual recessed concrete seat slab at ergonomic bench height (y = 0.44m)
      box(stone, nx, 0.28, seatZ, nsStep - 0.36, 0.34, 0.56);
      box(trim, nx, 0.465, seatZ, nsStep - 0.34, 0.045, 0.6, copingTone);
      // Thick carved square divider pier between seating alcoves
      if (i < nsNicheCount - 1) {
        const px = islandCx - nsInnerSpan * 0.5 + (i + 1) * nsStep;
        box(stone, px, 0.46, wallZ, 0.38, 0.84, 0.68);
        box(trim, px, 0.895, wallZ, 0.42, 0.06, 0.72, copingTone);
      }
    }
  }

  // Carved recessed square seating niches along WEST & EAST walls (5 niches per side!)
  const ewNicheCount = 5;
  const ewInnerSpan = islandD - 1.68;
  const ewStep = ewInnerSpan / ewNicheCount;
  for (const sx of [-1, 1]) {
    const wallX = islandCx + sx * (islandW * 0.5 - 0.34);
    const seatX = islandCx + sx * (islandW * 0.5 - 0.31);
    const backX = islandCx + sx * (islandW * 0.5 - 0.62);
    box(stone, backX, 0.46, islandCz, 0.24, 0.84, ewInnerSpan + 0.1);
    box(trim, backX, 0.895, islandCz, 0.34, 0.06, ewInnerSpan + 0.16, copingTone);
    for (let i = 0; i < ewNicheCount; i++) {
      const nz = islandCz - ewInnerSpan * 0.5 + (i + 0.5) * ewStep;
      box(stone, seatX, 0.28, nz, 0.56, 0.34, ewStep - 0.36);
      box(trim, seatX, 0.465, nz, 0.6, 0.045, ewStep - 0.34, copingTone);
      if (i < ewNicheCount - 1) {
        const pz = islandCz - ewInnerSpan * 0.5 + (i + 1) * ewStep;
        box(stone, wallX, 0.46, pz, 0.68, 0.84, 0.38);
        box(trim, wallX, 0.895, pz, 0.72, 0.06, 0.42, copingTone);
      }
    }
  }

  // Lush South Florida turf bed + dark bark mulch rings around the 6 Royal Palms inside the island!
  const islandTurfTex = artwork(256, 256, (c) => {
    c.fillStyle = '#4f7d3a';
    c.fillRect(0, 0, 256, 256);
    let s = 4207;
    const rnd = () => ((s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296);
    for (let i = 0; i < 2800; i++) {
      c.fillStyle = ['#3f6a2e', '#5e8f44', '#6d994e', '#497535', '#78964e'][i % 5];
      c.fillRect(rnd() * 256, rnd() * 256, 2 + rnd() * 3, 2 + rnd() * 4);
    }
  });
  islandTurfTex.wrapS = islandTurfTex.wrapT = THREE.RepeatWrapping;
  islandTurfTex.repeat.set(3, 3);
  const islandTurf = new THREE.Mesh(
    new THREE.BoxGeometry(islandW - 1.32, 0.08, islandD - 1.32),
    new THREE.MeshStandardMaterial({ map: islandTurfTex, roughness: 0.94 })
  );
  islandTurf.position.set(islandCx, 0.84, islandCz);
  islandTurf.receiveShadow = true;
  world.root.add(islandTurf);

  // Dark pine-bark mulch rings neatly framing each of the 6 Royal Palm trunks inside the raised island
  const palmRingMat = new THREE.MeshStandardMaterial({ color: 0x422f1f, roughness: 0.97 });
  const islandPalms = [
    [islandCx - 4, islandCz - 3.5], [islandCx, islandCz - 3.5], [islandCx + 4, islandCz - 3.5],
    [islandCx - 4, islandCz + 3.5], [islandCx, islandCz + 3.5], [islandCx + 4, islandCz + 3.5],
  ];
  for (const [px, pz] of islandPalms) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.05, 14), palmRingMat);
    ring.position.set(px, 0.885, pz);
    ring.receiveShadow = true;
    world.root.add(ring);
  }

  // 2 Authentic Navy-Blue Student Hammocks slung directly between the Royal Palm trunks! (Stop 13 Angles 2 & 3!)
  const hammockClothMat = new THREE.MeshStandardMaterial({ color: 0x103373, roughness: 0.82, side: THREE.DoubleSide });
  const hammockTrimMat = new THREE.MeshStandardMaterial({ color: 0x1d68b8, roughness: 0.78 });
  const cordMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
  const buildPalmHammock = (ax, az, bx, bz, sagY) => {
    const dx = bx - ax, dz = bz - az;
    const span = Math.hypot(dx, dz);
    const ux = dx / span, uz = dz / span;
    const yaw = Math.atan2(dx, dz);
    const anchorY = 1.94;
    // Taut angled suspension cords anchored cleanly into both Royal Palm trunk cores (no protruding flat discs!)
    const pStart = new THREE.Vector3(ax, anchorY, az);
    const pEnd = new THREE.Vector3(bx, anchorY, bz);
    const hStart = new THREE.Vector3(ax + ux * 0.66, 1.78, az + uz * 0.66);
    const hEnd = new THREE.Vector3(bx - ux * 0.66, 1.78, bz - uz * 0.66);
    for (const [a, b] of [[pStart, hStart], [pEnd, hEnd]]) {
      const ropeCurve = new THREE.LineCurve3(a, b);
      const rope = new THREE.Mesh(new THREE.TubeGeometry(ropeCurve, 4, 0.02, 6, false), cordMat);
      world.root.add(rope);
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 6), cordMat);
      knot.position.copy(b);
      world.root.add(knot);
    }
    // Gently draped hammock cradle cloth (local curve then oriented cleanly between trunks)
    const mid = new THREE.Vector3((ax + bx) * 0.5, 1.78, (az + bz) * 0.5);
    const halfLen = (span - 1.32) * 0.5;
    const localCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, -halfLen),
      new THREE.Vector3(0, -(1.78 - sagY) * 0.72, -halfLen * 0.48),
      new THREE.Vector3(0, -(1.78 - sagY), 0),
      new THREE.Vector3(0, -(1.78 - sagY) * 0.72, halfLen * 0.48),
      new THREE.Vector3(0, 0, halfLen),
    ]);
    const hGrp = new THREE.Group();
    hGrp.position.copy(mid);
    hGrp.rotation.y = yaw;
    const body = new THREE.Mesh(new THREE.TubeGeometry(localCurve, 16, 0.26, 8, false), hammockClothMat);
    body.scale.set(1.85, 0.68, 1);
    body.castShadow = !world.isMobile;
    body.receiveShadow = true;
    // Lighter royal-blue fabric trim band along the rim
    const trimBand = new THREE.Mesh(new THREE.TubeGeometry(localCurve, 14, 0.075, 6, false), hammockTrimMat);
    trimBand.position.set(0.41, 0.05, 0);
    const trimBand2 = trimBand.clone();
    trimBand2.position.set(-0.41, 0.05, 0);
    hGrp.add(body, trimBand, trimBand2);
    world.root.add(hGrp);
  };
  buildPalmHammock(islandCx - 4, islandCz - 3.5, islandCx, islandCz - 3.5, 1.28);
  buildPalmHammock(islandCx, islandCz + 3.5, islandCx + 4, islandCz + 3.5, 1.22);

  // Dark glazing with suspended linear lights and transoms at the cafeteria.
  const dining = elevations(footprint('8'), box)[1];
  const bay = dining.span / 5;
  for (const i of [1, 2, 4]) {
    const u = (i - 2) * bay;
    dining.panel(trim, u, 2.85, .103, bay - .51, .085, .07, dark);
    for (const sign of [-1,1]) {
      const light = u + sign * bay / 4;
      dining.panel(trim, light, 3.46, .18, 2.32, .095, .17, 0x686660);
      dining.panel(trim, light, 3.4, .18, 2.25, .045, .16, 0xfff4d8);
      for (const end of [-1,1]) dining.panel(trim, light + end, 3.81, .18, .02, .66, .02, dark);
    }
  }

  pavilion(pl.x + 22.0, pl.z - 2.0);
  breezeway();
  talkingPlace();

  // Low planter seats with organic pine-bark mulch & lush tropical South Florida shrub clusters


  const bloomInst = new InstanceCollector();
  const mulchTex = artwork(256, 256, (c) => {
    c.fillStyle = '#3b2b1e';
    c.fillRect(0, 0, 256, 256);
    let s = 1337;
    const rnd = () => ((s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296);
    for (let i = 0; i < 2400; i++) {
      c.fillStyle = ['#4e3826', '#2a1e15', '#5d4430', '#382a1e', '#694e36'][i % 5];
      c.save();
      c.translate(rnd() * 256, rnd() * 256);
      c.rotate(rnd() * pi);
      c.fillRect(-5, -1.6, 7 + rnd() * 7, 2.2 + rnd() * 2);
      c.restore();
    }
  });
  mulchTex.wrapS = mulchTex.wrapT = THREE.RepeatWrapping;
  const mulchMat = new THREE.MeshStandardMaterial({ map: mulchTex, roughness: 0.96 });
  // Folded strap leaves, shaded at the base. One shared blade for all beds.
  const leaves = new InstanceCollector();
  const blade = new THREE.BufferGeometry();
  const vertices=[], colors=[], triangles=[];
  for(let i=0;i<=6;i++) {
    const t=i/6;
    const width=.5*Math.pow(Math.sin(Math.PI*t),.72);
    for(let edge=-1;edge<=1;edge++) {
      vertices.push(width*edge,1.52*t-.96*t*t+(edge===0?.04*width:0),t*t);
      const light=(.36+.64*t)*(edge===0?1.2:1);
      colors.push(light,light,light);
      const j=i*3+edge+1;
      if(i<6 && edge<1) triangles.push(j,j+3,j+1,j+1,j+3,j+4);
    }
  }
  blade.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  blade.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  blade.setIndex(triangles);
  blade.computeVertexNormals();
  const green=[0x447936,0x74963e,0x1d633e,0x94ac41,0x336c42,0x539750];
  const bloomPalette=[0xf25461,0xff8338,0xffbc36,0xe23b61];
  const plantTropicalCluster = (cx,cy,cz,radius,seedIdx) => {
    const n=world.isMobile?12:18;
    for(let k=0;k<n;k++) {
      const angle=k*2.4+seedIdx*1.73;
      const size=radius*(1.1+.42*Math.sin(k*7+seedIdx));
      const lift=(k%5)*.21-.24;
      leaves.addPRS(cx,cy+.035,cz, -lift,angle,.18*Math.cos(angle),
        size*.36,size*1.15,size,green[(seedIdx+k)%green.length]);
    }
    if(seedIdx%3===1) return;
    // Clusters of small coral and gold florets among the leaves.
    const tint=bloomPalette[seedIdx%4];
    for(let b=0;b<3;b++) {
      const a=b*2.1+seedIdx;
      const x=cx+Math.cos(a)*radius*.6, z=cz+Math.sin(a)*radius*.6;
      const y=cy+radius*(1.02+.13*Math.sin(a));
      for(let f=0;f<8;f++) {
        const r=.031*Math.sqrt(f);
        bloomInst.addPRS(x+r*Math.sin(f*2.4),y-.006*f,z+r*Math.cos(f*2.4),
          .42,a+f,0,.069,.054,.069,f===0?0xffc84b:tint);
      }
    }
  };

  let clusterSeed = 1;
  // Talking Place planter strips (lush variegated foliage instead of box bricks)
  for (const z of [tpZ - 7.6, tpZ + 7.6]) {
    const bed = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.06, 0.48), mulchMat);
    bed.position.set(tpX, 0.65, z);
    world.root.add(bed);
    for (let j = 0; j < 11; j++) {
      plantTropicalCluster(tpX - 3.3 + j * 0.66, 0.64, z, 0.34, clusterSeed++);
    }
  }
  // Low planter seats leave the diagonal from the library to the stage open (matching campusData.js trees!).
  for (const [x, z, w, d] of [
    [pl.x - 14, pl.z - 26, 5, 3.6], [pl.x + 8, pl.z - 30, 5, 3.6], [pl.x + 24, pl.z - 26, 4, 4],
    [pl.x + 36, pl.z - 12, 5, 4], [pl.x + 36, pl.z + 14, 5, 4], [pl.x + 12, pl.z + 32, 4, 3],
  ]) {
    box(stone, x, 0.38, z, w, 0.51, d);
    // Subtle beveled seat coping overhang around the concrete planter edge
    box(stone, x, 0.62, z, w + 0.12, 0.08, d + 0.12);
    const soil = new THREE.Mesh(new THREE.BoxGeometry(w - 0.68, 0.06, d - 0.68), mulchMat);
    soil.position.set(x, 0.645, z);
    soil.receiveShadow = true;
    world.root.add(soil);
    registerPropBox3D(x, z, w, d, 0.65);
    const cols = Math.ceil(w * 1.15);
    const rows = Math.ceil(d);
    for (let ix = 0; ix < cols; ix++) {
      for (let iz = 0; iz < rows; iz++) {
        const ox = ((ix + 0.5) / cols - 0.5) * (w - 1.35);
        const oz = ((iz + 0.5) / rows - 0.5) * (d - 1.35);
        // Leave center space clear for the palm trunk!
        if (Math.hypot(ox, oz) < 0.45) continue;
        plantTropicalCluster(x + ox, 0.64, z + oz, 0.33 + ((ix + iz) % 3) * 0.075, clusterSeed++);
      }
    }
  }
  // Continue the strap-leaf & flowering planting across the four taller corner beds (anchored to to3D corner planters!).
  for (const [px2, py2] of [[1418, 1054], [1582, 1054], [1418, 1212], [1582, 1212]]) {
    const cp = to3D(px2, py2, 0);
    for(let j=0;j<20;j++) {
      const a=j*pi/10;
      const r=2.09/Math.max(Math.abs(Math.sin(a)),Math.abs(Math.cos(a)));
      plantTropicalCluster(cp.x+r*Math.cos(a),.87,cp.z+r*Math.sin(a),.38,clusterSeed++);
    }
    for(let j=0;j<10;j++) {
      const a=j*pi/5+.25;
      plantTropicalCluster(cp.x+1.26*Math.cos(a),.87,cp.z+1.26*Math.sin(a),.41,clusterSeed++);
    }
  }
  const leafMat = new THREE.MeshStandardMaterial({roughness:.68,vertexColors:true,side:THREE.DoubleSide});
  world.root.add(leaves.build(blade,leafMat,{castShadow:!world.isMobile}));
  const bloomMesh = bloomInst.build(new THREE.OctahedronGeometry(0.5), new THREE.MeshStandardMaterial({ roughness: 0.72 }), { castShadow: false });
  if (bloomMesh) world.root.add(bloomMesh);
  // Slotted parapets, blue tile band and coffered soffit at the Talking Place (glued to Building 6 east wall!)
  const b6E = b6F.x + b6F.w * 0.5;
  registerSlab3D(b6E + 4.7, tpZ, 5.8, 18.2, 3.35, 3.95, 0, false);
  box(trim, b6E + 0.14, 2.35, tpZ, 0.19, 2.2, 12.6, 0x16355a);
  for (let j = 0; j <= 42; j++) box(trim, b6E + 0.27, 2.35, tpZ - 6.3 + j * 0.3, 0.075, 2.2, 0.034, 0x376796);
  for (let j = 0; j < 13; j++) box(stone, b6E + 4.7, 3.46, tpZ - 9.0 + j * 1.5, 5.55, 0.21, 0.16);
  for (let j = 0; j < 4; j++) box(stone, b6E + 2.5 + j * 1.45, 3.46, tpZ, 0.14, 0.21, 18);
  for (const z of [tpZ - 9.0, tpZ + 9.0]) {
    box(stone, b6E + 3.5, 0.48, z, 6.2, 0.72, 0.26);
    box(stone, b6E + 3.5, 1.09, z, 6.2, 0.24, 0.26);
    for (const x of [b6E + 0.5, b6E + 3.5, b6E + 6.5]) box(stone, x, 0.9, z, 0.18, 0.4, 0.26);
    registerPropBox3D(b6E + 3.5, z, 6.2, 0.26, 1.21);
  }

  // Detail the custom gallery, gymnasium and cafe shells in worldBuilder.
  const wing = footprint('M', 1);
  box(stone, wing.x, 4.7, wing.z, wing.w, 9.4, wing.d);
  box(stone, wing.x, 9.6, wing.z, wing.w + 2, 0.48, wing.d + 2);
  const gallery = elevations(wing, box)[1];
  doors(gallery, 0, 0.08);
  gallery.panel(stone, 0, 4.07, 1.25, 10, 0.46, 2.7);
  label(wing.x + wing.w * 0.5 + 0.05, 6.52, wing.z, pi / 2, 'M', 'Art Gallery');
  const gym = elevations(footprint('G'), box)[0];
  for (let i = -2; i <= 2; i++) if (i !== 0 && i !== 2) doors(gym, i * 6.8, -0.8, 6.4);
  for (let i = -9; i <= 9; i++) gym.panel(trim, i * 2.9, 11.65, 2.32, 0.035, 4.1, 0.05, 0x8e8984);
  // Echo the blue athletics pennants inside G at the two entry bays.
  const pennant = artwork(192, 512, ctx => {
    ctx.fillStyle = '#103765';
    ctx.fillRect(0, 0, 192, 512);
    ctx.fillStyle = '#daa845';
    ctx.fillRect(0, 16, 192, 9);
    ctx.fillRect(0, 476, 192, 9);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f3f2e8';
    ctx.font = '900 58px Arial';
    ctx.fillText('MDC', 96, 109);
    ctx.save();
    ctx.translate(69, 292);
    ctx.rotate(-pi / 2);
    ctx.font = 'bold 66px Arial';
    ctx.fillText('SHARKS', 0, 50);
    ctx.restore();
  });
  for (const side of [-1, 1]) {
    const u = side * 19.3;
    gym.panel(trim, u, 4.32, -.42, 1.52, .064, .08, steel);
    const [px, pz] = gym.point(u, -.4);
    decal(px, 2.61, pz, 0, 1.22, 3.38, pennant);
  }
  const cafe = elevations(footprint('100'), box);
  for (const face of cafe) {
    face.panel(glazing, 0, 2.08, -0.81, face.span - 2, 4.16, 0.12, 0x233a3a);
    for (let i = -5; i <= 5; i++) face.panel(trim, i * (face.span - 2) / 10, 2.1, -0.71, 0.1, 4.2, 0.14, dark);
    face.panel(trim, 0, 4.4, -0.35, face.span, 0.43, 1.6, 0x174a39);
  }
  doors(cafe[3], 0, -0.55);
  const cafeSign = artwork(1024, 144, ctx => {
    ctx.fillStyle = '#124636';
    ctx.fillRect(0, 0, 1024, 144);
    ctx.fillStyle = '#fff9e9';
    ctx.font = 'bold 82px Arial';
    ctx.textAlign = 'center';
    ctx.fillText('100   /   FINN’S BISTRO', 512, 104, 965);
  });
  decal(b100F.x - b100F.w * 0.5 - 0.06, 5.8, b100F.z, -pi / 2, 8, 1.13, cafeSign);
}
