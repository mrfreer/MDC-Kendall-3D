import * as THREE from 'three';
import { BUILDINGS, rectTo3D, registerPropBox3D, registerPropCircle3D } from './campusData.js';
import { getBrutalistConcreteTexture, getSurfaceBumpTexture } from './textures.js';

import { buildQuad } from './kendallQuad.js';
const halfPi = Math.PI / 2;
const bronze = 0x292829, silver = 0xb4bab9, ivory = 0xf5f4ee;

// Local facade coordinates: u runs to the viewer's right, out faces the viewer.
function elevations({ x, z, w, d }, box) {
  return [0, 1, 2, 3].map(i => {
    const angle = i * halfPi;
    const span = i % 2 ? d : w;
    const edge = (i % 2 ? w : d) / 2;
    const point = (u, out) => [
      x + Math.cos(angle) * u + Math.sin(angle) * (edge + out),
      z - Math.sin(angle) * u + Math.cos(angle) * (edge + out),
    ];
    function panel(surface, u, y, out, width, height, depth, tint) {
      const [px, pz] = point(u, out);
      box(surface, px, y, pz, width, height, depth, tint, angle);
    }
    return { span, point, panel, angle };
  });
}

function artwork(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'));
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

export function buildCampusArchitecture(world, InstanceCollector) {
  const stone = new InstanceCollector(), trim = new InstanceCollector();
  const glazing = new InstanceCollector(), poles = new InstanceCollector();
  const footprint = (code, part = 0) => rectTo3D(BUILDINGS.find(b => b.code === code).parts[part]);
  function box(batch, x, y, z, w, h, d, color, angle = 0) {
    batch.addPRS(x, y, z, 0, angle, 0, w, h, d, color);
  }
  function decal(x, y, z, angle, width, height, map, underside = false) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height),
      new THREE.MeshStandardMaterial({ map, alphaTest: 0.4, roughness: 0.78,
        emissiveMap: map, emissive: 0xffffff, emissiveIntensity: underside ? 0.35 : 0.09 }));
    mesh.rotation.set(underside ? halfPi : 0, angle, 0);
    mesh.position.set(x, y, z);
    world.root.add(mesh);
  }
  function label(x, y, z, angle, code, name = '') {
    const map = artwork(name ? 1024 : 256, 256, ctx => {
      if (name) {
        ctx.fillStyle = '#faf9f3';
        ctx.fillRect(0, 0, 1024, 256);
      }
      ctx.fillStyle = '#17191d';
      ctx.font = 'bold 242px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(code, 128, 215);
      ctx.font = 'bold 83px Arial';
      ctx.fillText(name, 615, 156, 760);
    });
    decal(x, y, z, angle, name ? 5.6 : 2.9, name ? 1.4 : 2.9, map);
  }

  function masiko({ x, z, w, d }) {
    const front = x - w / 2;
    box(stone, x, 2.92, z, w, 5.84, d);
    box(stone, x - 1, 6.21, z, w + 5.6, 0.74, d + 4);
    box(trim, x - 1, 6.62, z, w + 5.7, 0.1, d + 4.1, ivory);
    // Recessed entry behind the projecting aggregate panels.
    box(glazing, front - 0.05, 3.27, z, 0.14, 4.5, 11, 0x213239);
    for (let i = -4; i <= 4; i++) {
      box(trim, front - 0.17, 3.27, z + i * 1.25, 0.14, 4.5, 0.1, bronze);
    }
    for (const y of [1.16, 3.76, 5.42]) box(trim, front - 0.17, y, z, 0.15, 0.13, 10, bronze);
    for (const side of [-1, 1]) {
      box(trim, front - 0.28, 2.35, z + side * 0.19, 0.06, 0.68, 0.05, silver);
      for (let i = 0; i < 4; i++) {
        box(stone, front - 0.74, 2.92, z + side * (6.03 + i * 2.06), 1.5, 5.84, 2.035);
      }
      registerPropBox3D(front - 0.74, z + side * 9.12, 1.5, 8.24);
      for (let i = -5; i <= 5; i++) {
        box(glazing, x + i * 2.32, 3.4, z + side * d / 2, 2.14, 2.72, 0.1, 0x364449);
      }
    }
    for (let i = -9; i <= 9; i++) box(stone, front - 1.84, 5.56, z + i * 1.6, 3.8, 0.58, 0.22);
    for (const offset of [0.5, 2, 3.5]) box(stone, front - offset, 5.56, z, 0.22, 0.58, d + 4);
    label(front - 1.51, 3.35, z + 8.1, -halfPi, '1');
    for (let i = 0; i <= 6; i++) {
      const width = i ? 0.5 : 3;
      const sx = front - (i ? 2.75 + i * 0.5 : 1.5);
      const height = (7 - i) * 0.15;
      box(stone, sx, height / 2, z, width, height, 12);
      registerPropBox3D(sx, z, width, 12, height);
    }
    for (const rail of [-5.75, 0, 5.75]) {
      for (let j = 0; j <= 2; j++) box(trim, front - 3 - j * 1.5, 1.5 - j * 0.45, z + rail, 0.05, 1, 0.05, silver);
      trim.addPRS(front - 4.5, 1.54, z + rail, 0, 0, Math.atan(0.3), 3.6, 0.065, 0.065, silver);
    }
  }

  function mccarthy(r) {
    const { x, z, w, d } = r;
    box(glazing, x, 4.35, z, w, 8.7, d, 0x29383b);
    box(stone, x, 8.89, z, w + 3, 0.44, d + 3);
    box(glazing, x, 11.35, z, w, 4.5, d, 0x263338);
    box(stone, x, 13.8, z, w + 3, 0.4, d + 3);
    for (const { panel, span } of elevations(r, box)) {
      const bays = Math.round(span / 5.9);
      const pitch = span / bays;
      panel(trim, 0, 5.04, 0.08, span, 1.6, 0.18, 0x463c35);
      panel(trim, 0, 8.1, 0.08, span, 1.12, 0.18, bronze);
      panel(stone, 0, 4.05, 0.48, span + 1, 0.54, 1.12);
      panel(stone, 0, 4.95, 0.87, span, 0.33, 0.23);
      for (let i = 0; i < bays; i++) {
        const u = (i + 0.5) * pitch - span / 2;
        panel(stone, u - pitch / 2, 4.35, 0.36, 0.58, 8.7, 0.8);
        panel(stone, u, 4.52, 0.86, 1.52, 0.66, 0.22);
        panel(trim, u, 8.62, 0.87, 0.28, 0.12, 0.28, bronze);
        for (let j = 0; j < 4; j++) {
          const slot = u + (j - 2) * pitch / 4;
          panel(trim, slot, 4.32, 0.04, 0.09, 8.6, 0.1, bronze);
          panel(stone, slot, 11.34, 0.75, j ? 0.29 : 0.68, 4.5, 1.52);
          panel(stone, slot, 8.53, 0.75, 0.12, 0.3, 1.5);
        }
      }
      panel(stone, span / 2 - 2.1, 6.81, 0.68, 4.35, 13.62, 1.47);
    }
    label(x + w / 2 + 0.25, 6.65, z + 3, halfPi, '6', 'McCarthy Hall');
    label(x + w / 2 - 2.1, 6, z + d / 2 + 1.44, 0, '6');
    const pyramid = new THREE.Mesh(new THREE.ConeGeometry(3.8, 1.8, 4),
      new THREE.MeshStandardMaterial({ color: 0x1d68a8, roughness: 0.15, metalness: 0.6, transparent: true, opacity: 0.85 }));
    pyramid.rotation.y = Math.PI / 4;
    pyramid.position.set(x + w / 2 + 3.4, 0.95, z + 4);
    world.root.add(pyramid);
    registerPropBox3D(pyramid.position.x, pyramid.position.z, 5.4, 5.4);
  }

  function academicSupport(r, wing) {
    // Authentic Concept3D Stop 5 Building R (Academic Support Center / School of Global Business):
    // 5-story contemporary white architectural concrete landmark featuring:
    // - L1 recessed glass storefront & shaded colonnade
    // - L2-L3 rhythmic vertical slot windows with projecting white sun-shade fins
    // - L4 dramatic cantilevered solid white concrete volume supported by a monumental round corner mega-column
    // - L5 deep shaded open-air sky-loggia crowned by a thin overhanging white concrete roof canopy
    // - Tall solid white east stairwell core with projecting exterior switchback stair balconies & crisp "R" badge!
    const { x, z, w, d } = r;
    const whiteArch = 0xefefe9;
    const warmArch = 0xe3e2da;
    const jointLine = 0xb9bebd;
    const entrance = z + d / 2;

    // North rear service wing rising cleanly to 4.5 stories
    box(trim, wing.x, 9.6, wing.z, wing.w, 19.2, wing.d, warmArch);

    // 1. L1 Recessed dark curtain-wall glass ground floor (y = 0..4.4m) + L2 floor slab overhang
    box(glazing, x, 2.2, z, w, 4.4, d, 0x2b3e48);
    box(trim, x, 4.44, z, w + 3.6, 0.3, d + 3.6, ivory);

    // 2. L2–L3 Middle body (y = 4.5..12.2m) with staggered narrow vertical windows & white vertical shade fins
    box(trim, x, 8.35, z, w + 1.4, 7.7, d + 1.4, whiteArch);
    // West vertical architectural concrete shear blade rising full height to support the sky-canopy
    box(trim, x - w / 2 - 0.6, 11.2, z, 2.2, 22.4, d + 3.6, ivory);

    for (const { panel, span, point, angle } of elevations(r, box)) {
      if (angle === 3 * halfPi) continue;
      const count = Math.floor((span - 3) / 1.26);
      for (let i = 0; i < count; i++) {
        const u = (i - (count - 1) / 2) * 1.26;
        // Ground-floor storefront mullions & perimeter columns
        panel(trim, u, 2.18, 0.05, 0.07, 4.36, 0.1, bronze);
        if (i % 4 === 0 && !(angle === 0 && Math.abs(u) < 4.8)) {
          const [a, b] = point(u, 1.14);
          box(poles, a, 2.2, b, 0.46, 4.4, 0.46, ivory);
        }
        // Keep SE solid stair/core bay clean on south facade
        if (angle === 0 && u > span / 2 - 7.5) continue;
        if (i % 3 === 0) panel(trim, u - 0.57, 8.35, 0.72, 0.028, 7.65, 0.02, jointLine);
        for (let floor = 0; floor < 2; floor++) {
          const phase = (i * 7 + floor * 3) % 11;
          if (phase === 5) continue;
          const h = 1.95 + (phase % 4) * 0.24;
          const y = 6.45 + floor * 3.72 + ((phase % 3) - 1) * 0.14;
          panel(glazing, u, y, 0.76, phase % 2 ? 0.68 : 0.46, h, 0.13, phase % 3 ? 0x223340 : 0x3b5260);
          panel(trim, u + 0.33, y, 1.06, 0.11, h + 0.28, 0.68, ivory);
        }
      }
      panel(trim, 0, 3.28, 0.04, span, 0.12, 0.12, bronze);
      panel(trim, 0, 8.28, 0.72, span + 1.3, 0.04, 0.03, jointLine);
    }

    // 3. L4 DRAMATIC CANTILEVERED SOLID WHITE CONCRETE BOX (y = 12.2..18.4m — iconic Stop 5 signature!)
    // Projects boldly forward over the south-east corner while the west half steps cleanly into the 4th-floor bar!
    box(trim, x, 15.3, z, w + 1.8, 6.2, d + 1.8, whiteArch);
    // Bold southeast cantilever wing jutting +4.6m south & +2.2m east over the plaza!
    const cantW = w * 0.54;
    const cantD = d + 6.4;
    const cantX = x + w * 0.24;
    const cantZ = z + 2.2;
    box(trim, cantX, 15.3, cantZ, cantW, 6.2, cantD, ivory);
    // Crisp architectural concrete panel seam lines across the cantilevered box facade
    for (let j = -3; j <= 3; j++) {
      box(trim, cantX + j * 3.8, 15.3, cantZ + cantD * 0.5 + 0.02, 0.04, 6.16, 0.03, jointLine);
    }
    box(trim, cantX, 15.3, cantZ + cantD * 0.5 + 0.02, cantW, 0.04, 0.03, jointLine);
    // Deep recessed dark-glass band tucked directly underneath the cantilever shadow
    box(glazing, cantX - 2.0, 12.15, cantZ + cantD * 0.5 - 2.6, cantW - 4.0, 0.35, 3.2, 0x1c2830);

    // SIGNATURE MONUMENTAL ROUND WHITE CONCRETE MEGA-COLUMN supporting the SE cantilevered box (Stop 5!)
    const megaX = cantX + cantW * 0.5 - 2.1;
    const megaZ = cantZ + cantD * 0.5 - 1.5;
    const megaCol = new THREE.Mesh(
      new THREE.CylinderGeometry(0.58, 0.64, 12.35, 20),
      new THREE.MeshStandardMaterial({ color: ivory, roughness: 0.78 })
    );
    megaCol.position.set(megaX, 6.18, megaZ);
    megaCol.castShadow = !world.isMobile;
    megaCol.receiveShadow = true;
    world.root.add(megaCol);
    registerPropCircle3D(megaX, megaZ, 0.72);

    // 4. L5 OPEN-AIR SKY-LOGGIA & SOARING CANTILEVERED ROOF CANOPY (y = 18.4..22.8m — Stop 5 crown!)
    // Recessed dark-glass penthouse core inside the open-air 5th-floor terrace
    box(glazing, x - 3.5, 20.25, z - 1.0, w * 0.72, 3.7, d * 0.68, 0x20313d);
    // Razor-crisp floating overhanging white architectural concrete roof plane (y = 22.35m!)
    box(trim, x + 2.2, 22.35, z + 1.4, w + 8.6, 0.58, d + 9.2, ivory);
    // Deep structural soffit lip & slender white perimeter columns framing the open 5th-floor sky terrace
    for (let i = -3; i <= 3; i++) {
      const cx = x + i * 7.8;
      box(poles, cx, 20.25, z + d * 0.5 + 0.85, 0.28, 3.8, 0.28, ivory);
      box(poles, cx, 20.25, z - d * 0.5 - 0.85, 0.28, 3.8, 0.28, ivory);
    }
    // Corner sky-loggia piers carrying the bold roof overhang above the SE cantilever box
    for (const [px, pz] of [
      [cantX + cantW * 0.5 - 0.5, cantZ + cantD * 0.5 - 0.4],
      [cantX - cantW * 0.5 + 0.5, cantZ + cantD * 0.5 - 0.4],
    ]) {
      box(poles, px, 20.25, pz, 0.34, 3.8, 0.34, ivory);
    }

    // 5. TALL SOLID WHITE CONCRETE EAST CORE SLAB + PROJECTING EXTERIOR SWITCHBACK STAIR BALCONIES (Stop 5 right!)
    const coreX = x + w / 2 + 1.65;
    box(trim, coreX, 11.1, z + 0.8, 3.4, 22.2, d + 4.2, ivory);
    // Projecting open concrete switchback stair balconies stepping up the far east flank + grounded bottom flight!
    stone.addPRS(coreX + 2.55, 2.2, z + 1.8, 0.54, 0, 0, 1.4, 0.28, 7.6);
    for (let fl = 0; fl < 4; fl++) {
      const sy = 4.4 + fl * 4.15;
      box(trim, coreX + 2.65, sy, z + 1.8, 2.2, 0.34, 7.6, warmArch);
      box(trim, coreX + 3.68, sy + 0.58, z + 1.8, 0.16, 1.02, 7.6, ivory);
      // Angled exterior stair flight connecting between balconies
      if (fl < 3) stone.addPRS(coreX + 2.55, sy + 2.05, z + 1.8, (fl % 2 ? -1 : 1) * 0.52, 0, 0, 1.4, 0.28, 6.2);
    }
    registerPropBox3D(coreX + 1.4, z + 1.2, 5.2, d + 4.2);

    // Bold dark architectural "R" mounted high on the east white concrete core (Stop 5!) + south badge
    label(coreX + 1.74, 19.6, z + d / 2 - 0.6, halfPi, 'R');
    label(x + w / 2 - 2.64, 15.3, cantZ + cantD * 0.5 + 0.08, 0, 'R');

    // Real Building R (frame_00380): 3D Dimensional Fascia Lettering ("School of Global Business")
    // mounted along the concrete south overhang + crisp white-framed glass entrance doors!
    const bizSign = artwork(1536, 160, (c) => {
      c.clearRect(0, 0, 1536, 160);
      c.fillStyle = '#0f172a';
      c.font = 'bold 84px Arial';
      c.textAlign = 'center';
      c.fillText('Miguel B. Fernandez Family School of Global Business', 772, 114, 1490);
      c.fillStyle = '#f8fafc';
      c.fillText('Miguel B. Fernandez Family School of Global Business', 768, 110, 1490);
    });
    decal(x - 3.5, 4.56, entrance + 1.94, 0, 22.0, 1.45, bizSign);

    box(trim, x, 2.99, entrance + 0.42, 8.2, 0.15, 1.12, silver);
    for (const dx of [-3, 0, 3]) {
      for (const side of [-1, 1]) {
        box(glazing, x + dx + side * 0.68, 1.49, entrance + 0.17, 1.31, 2.86, 0.08, 0x243339);
        box(trim, x + dx + side * 1.38, 1.49, entrance + 0.2, 0.11, 2.88, 0.12, ivory);
        box(trim, x + dx + side * 0.68, 2.9, entrance + 0.2, 1.38, 0.11, 0.12, ivory);
        box(trim, x + dx + side * 0.68, 0.1, entrance + 0.2, 1.38, 0.12, 0.12, ivory);
        box(trim, x + dx + side * 0.14, 1.43, entrance + 0.29, 0.055, 0.73, 0.07, silver);
      }
    }

    // Iconic 2-Level Weathered Concrete Skybridges spanning west from Building R (frame_00380!)
    const brSpan = 16.5;
    const brX = x - w / 2 - brSpan * 0.5 - 0.6;
    for (const by of [5.4, 9.6]) {
      box(stone, brX, by, z + 2.5, brSpan, 1.55, 4.4);
      box(stone, brX, by + 2.55, z + 2.5, brSpan + 0.4, 0.36, 4.8);
      for (const s of [-1, 1]) {
        box(glazing, brX, by + 1.55, z + 2.5 + s * 2.1, brSpan - 0.4, 1.65, 0.1, 0x263842);
      }
    }
    // End concrete support pier receiving the two skybridges cleanly
    box(stone, x - w / 2 - brSpan - 1.4, 6.2, z + 2.5, 3.2, 12.4, 5.4);
    registerPropBox3D(x - w / 2 - brSpan - 1.4, z + 2.5, 3.2, 5.4);

    // Sculptural Cyan-Blue Wave Bench prominently visible under Building R's shaded south-west overhang (frame_00380 left!)
    const wbX = x - 8.2, wbZ = entrance + 3.2;
    const waveMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.36, metalness: 0.15 });
    const waveBaseMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 });
    const waveGrp = new THREE.Group();
    waveGrp.position.set(wbX, 0.12, wbZ);
    for (let s = 0; s < 14; s++) {
      const t = s / 13;
      const sx = (t - 0.5) * 4.4;
      const sy = 0.48 + Math.sin(t * Math.PI * 1.65) * 0.24;
      const seg = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.16, 0.92), waveMat);
      seg.position.set(sx, sy, 0);
      seg.rotation.z = Math.cos(t * Math.PI * 1.65) * 0.28;
      waveGrp.add(seg);
      if (s === 2 || s === 11) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.55, sy, 0.72), waveBaseMat);
        leg.position.set(sx, sy * 0.5, 0);
        waveGrp.add(leg);
      }
    }
    world.root.add(waveGrp);
    registerPropBox3D(wbX, wbZ, 4.5, 1.0, 0.72);

    // Variegated warm ochre/buff/charcoal square stone plaza pavers under Building R's approach (frame_00380!)
    const rPaverTex = artwork(512, 512, (c) => {
      const cols = ['#8c7b63', '#a69374', '#6d6355', '#968469', '#7b7060', '#b19f82'];
      for (let gx = 0; gx < 8; gx++) for (let gy = 0; gy < 8; gy++) {
        c.fillStyle = cols[(gx * 7 + gy * 11 + gx * gy) % cols.length];
        c.fillRect(gx * 64 + 2, gy * 64 + 2, 60, 60);
      }
      c.strokeStyle = 'rgba(35,30,25,0.35)';
      c.lineWidth = 3;
      for (let g = 0; g <= 512; g += 64) {
        c.beginPath(); c.moveTo(g, 0); c.lineTo(g, 512); c.moveTo(0, g); c.lineTo(512, g); c.stroke();
      }
    });
    rPaverTex.wrapS = rPaverTex.wrapT = THREE.RepeatWrapping;
    rPaverTex.repeat.set(5, 3);
    const rApron = new THREE.Mesh(
      new THREE.PlaneGeometry(42, 16),
      new THREE.MeshStandardMaterial({ map: rPaverTex, roughness: 0.84 })
    );
    rApron.rotation.x = -Math.PI / 2;
    rApron.position.set(x - 3, 0.115, entrance + 6.5);
    rApron.receiveShadow = true;
    world.root.add(rApron);

    // Organic shrub planters flanking Building R's entrance (leaving the cyan wave bench completely unobstructed!)
    const rShrubs = new InstanceCollector();
    for (const [offset, pw] of [[-16.4, 8.6], [14.0, 12.6]]) {
      const pz = z + d / 2 + 2.5;
      box(stone, x + offset, 0.32, pz, pw, 0.64, 1.65);
      registerPropBox3D(x + offset, pz, pw, 1.65, 1.12);
      const count = Math.floor(pw / 1.1);
      for (let i = 0; i < count; i++) {
        const sx = x + offset + ((i + 0.5) / count - 0.5) * (pw - 1.2);
        rShrubs.addPRS(
          sx, 0.82, pz,
          0.1, i * 0.7, 0, 1.15, 0.68 + (i % 3) * 0.14, 1.1,
          i % 2 ? 0x356830 : 0x4b7d35
        );
      }
    }
    const rShrubMesh = rShrubs.build(new THREE.DodecahedronGeometry(0.5, 1), new THREE.MeshStandardMaterial({ roughness: 0.86 }));
    if (rShrubMesh) world.root.add(rShrubMesh);
  }

  function southCanopy() {
    const map = artwork(1024, 1024, ctx => {
      const colors = ['#15457b', '#95c93c', '#3d87b8', '#112f59', '#b5d942'];
      const rows = [[0, 390, 710, 1024], [0, 220, 810, 1024], [0, 510, 655, 1024], [0, 300, 860, 1024]];
      ctx.strokeStyle = '#f8fbff';
      ctx.lineWidth = 12;
      for (let row = 0; row < 3; row++) {
        for (let i = 0; i < 3; i++) {
          const corners = [[i,row],[i+1,row],[i+1,row+1],[i,row+1]];
          for (const side of [0, 1]) {
            ctx.beginPath();
            for (const index of side ? [0,2,3] : [0,1,2]) {
              const [a,b] = corners[index];
              ctx.lineTo(rows[b][a], b * 1024 / 3);
            }
            ctx.closePath();
            ctx.fillStyle = colors[(i * 3 + row + side * 2) % colors.length];
            ctx.fill();
            ctx.stroke();
          }
        }
      }
    });
    box(trim, 80, 4.85, 125, 15, 0.36, 15, ivory);
    decal(80, 4.65, 125, 0, 14.65, 14.65, map, true);
    for (const x of [74, 86]) {
      for (const z of [119.5, 130]) {
        box(stone, x, 1.19, z, 1, 2.38, 1);
        registerPropBox3D(x, z, 1, 1);
        box(trim, x, 1.96, z + 0.55, 0.42, 0.4, 0.13, silver);
        for (const dx of [-0.28, 0.28]) box(poles, x + dx, 3.51, z, 0.145, 2.32, 0.145, silver);
      }
      box(stone, x, 0.25, 125, 1, 0.5, 6.4);
      registerPropBox3D(x, 125, 1, 6.4, 0.5);
    }
  }

  function commons({ x, z, w, d }) {
    // Authentic Concept3D Stop 8 Building 2 South Rotunda:
    // Twin curved exposed river-pebble aggregate precast concrete drum walls with crisp vertical
    // panel shadow joints framing the recessed center double-height glass entrance doors (x = 80.0)!
    const south = z + d / 2;
    box(glazing, 80, 2.4, south + 0.4, 8.2, 4.8, 1.4, 0x16242c);
    for (let i = -3; i <= 3; i++) box(trim, 80 + i * 1.32, 2.4, south + 1.12, 0.09, 4.8, 0.12, bronze);
    for (const y of [0.2, 2.9, 4.72]) box(trim, 80, y, south + 1.12, 8.2, 0.12, 0.12, bronze);
    for (const dx of [-0.18, 0.18]) box(trim, 80 + dx, 1.42, south + 1.2, 0.05, 0.65, 0.06, silver);
    box(stone, 80, 4.92, south + 0.75, 9.4, 0.42, 2.1);
    registerPropBox3D(80, south + 0.6, 8.2, 1.6);

    // Rich high-resolution Exposed River-Pebble Aggregate Precast Concrete texture + bump (Stop 8!)
    const pebbleColorTex = artwork(512, 512, (c) => {
      c.fillStyle = '#a39988';
      c.fillRect(0, 0, 512, 512);
      let s = 48151;
      const rnd = () => ((s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296);
      const tones = ['#cfc6b6', '#7b7265', '#b9ae9c', '#635b50', '#ddd6c8', '#8f8474', '#9a8c79'];
      for (let i = 0; i < 14000; i++) {
        c.fillStyle = tones[i % tones.length];
        c.beginPath();
        c.arc(rnd() * 512, rnd() * 512, 1.2 + rnd() * 2.3, 0, Math.PI * 2);
        c.fill();
      }
      // Crisp vertical precast concrete panel reveal joints across the curved drum!
      c.fillStyle = 'rgba(42,38,32,0.58)';
      for (let px = 0; px < 512; px += 128) {
        c.fillRect(px, 0, 4, 512);
      }
    });
    pebbleColorTex.wrapS = pebbleColorTex.wrapT = THREE.RepeatWrapping;
    pebbleColorTex.repeat.set(3, 1);
    const drumMat = new THREE.MeshStandardMaterial({
      map: pebbleColorTex,
      bumpMap: world.isMobile ? null : pebbleColorTex,
      bumpScale: 0.065,
      roughness: 0.94,
      metalness: 0.02,
    });
    const trimStoneMat = new THREE.MeshStandardMaterial({
      map: getBrutalistConcreteTexture('#cbc4b6'),
      roughness: 0.88,
    });

    // Twin curved exposed-pebble rotunda drum wings flanking Building 2's south glass doors (exact Stop 8!)
    const drumZ = south - 0.1;
    for (const [drumX, sign] of [[70.8, -1], [89.2, 1]]) {
      const drumMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(5.15, 5.15, 5.05, 32, 1, false, -Math.PI * 0.5, Math.PI),
        drumMat
      );
      drumMesh.position.set(drumX, 2.6, drumZ);
      drumMesh.castShadow = true;
      drumMesh.receiveShadow = true;
      // Smooth precast concrete base toe-kick & top coping crown rim
      const drumBase = new THREE.Mesh(
        new THREE.CylinderGeometry(5.28, 5.32, 0.24, 32, 1, false, -Math.PI * 0.5, Math.PI),
        trimStoneMat
      );
      drumBase.position.set(drumX, 0.14, drumZ);
      const drumCap = new THREE.Mesh(
        new THREE.CylinderGeometry(5.32, 5.24, 0.28, 32, 1, false, -Math.PI * 0.5, Math.PI),
        trimStoneMat
      );
      drumCap.position.set(drumX, 5.18, drumZ);
      // Solid interior return cheek framing the recessed glass entrance alcove cleanly!
      const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.45, 5.05, 5.2), drumMat);
      cheek.position.set(drumX - sign * 5.05, 2.6, drumZ + 2.55);
      world.root.add(drumMesh, drumBase, drumCap, cheek);
      registerPropCircle3D(drumX, drumZ + 1.8, 3.6);
    }
    label(73.4, 3.6, south + 5.08, 0, '2');
  }

  function scienceHall(ewWing, nsWing) {
    // Authentic MDC Kendall Building 3 — Science & Math (Matched to real campus photo!):
    // 1. Massive windowless exposed river-pebble aggregate precast concrete lab monoliths
    //    crowned by smooth buff concrete fascia caps & split by recessed vertical concrete shafts
    // 2. Twin prominent bright-white horizontally-louvered mechanical penthouse cages on the roof
    // 3. Shaded corner ground-floor hangout porch beneath a projecting 2nd-floor slotted balcony
    // 4. Low thick-fascia Brutalist concrete outdoor pavilion & covered walkway on white square
    //    piers with dark recessed neck capitals
    // 5. Raised concrete terrace plaza with low walls, black railings, shrub hedge, and broad
    //    concrete lawn steps with a central black tubular handrail!
    const h = 15.2;
    const smoothBuff = 0xd6cfc0;
    const darkCap = 0x20242a;
    const brightWhite = 0xf4f6f4;

    // Coarse warm river-pebble exposed aggregate precast concrete texture + natural rain streaks!
    const b3PebbleTex = artwork(512, 512, (c) => {
      c.fillStyle = '#afa594';
      c.fillRect(0, 0, 512, 512);
      let s = 30303;
      const rnd = () => ((s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296);
      const tones = ['#d2c9b8', '#7d7466', '#bfb4a2', '#686054', '#e0d8c8', '#968b7a', '#8c7e6c'];
      for (let i = 0; i < 16000; i++) {
        c.fillStyle = tones[i % tones.length];
        c.beginPath();
        c.arc(rnd() * 512, rnd() * 512, 1.2 + rnd() * 2.1, 0, Math.PI * 2);
        c.fill();
      }
      // Subtle South Florida concrete weathering streaks & vertical precast panel seams
      for (let px = 0; px < 512; px += 128) {
        c.fillStyle = 'rgba(48,43,36,0.42)';
        c.fillRect(px, 0, 3, 512);
      }
      const streak = c.createLinearGradient(0, 0, 0, 170);
      streak.addColorStop(0, 'rgba(92,70,48,0.22)');
      streak.addColorStop(1, 'rgba(92,70,48,0)');
      c.fillStyle = streak;
      c.fillRect(118, 0, 22, 170);
      c.fillRect(372, 0, 18, 145);
    });
    b3PebbleTex.wrapS = b3PebbleTex.wrapT = THREE.RepeatWrapping;
    b3PebbleTex.repeat.set(4, 2);
    const b3PebbleMat = new THREE.MeshStandardMaterial({
      map: b3PebbleTex,
      bumpMap: world.isMobile ? null : b3PebbleTex,
      bumpScale: 0.055,
      roughness: 0.94,
    });
    const b3SmoothMat = new THREE.MeshStandardMaterial({
      map: getBrutalistConcreteTexture('#d4cdbe'),
      roughness: 0.86,
    });
    const b3RailMat = new THREE.MeshStandardMaterial({ color: 0x1d2128, roughness: 0.42, metalness: 0.65 });

    // 1. Cruciform Massing: Massive Pebble-Aggregate Concrete Lab Monoliths + Smooth Crown Fascia!
    for (const part of [ewWing, nsWing]) {
      const core = new THREE.Mesh(new THREE.BoxGeometry(part.w, h - 1.5, part.d), b3PebbleMat);
      core.position.set(part.x, (h - 1.5) * 0.5, part.z);
      core.castShadow = true;
      core.receiveShadow = true;
      // Smooth precast buff architectural concrete roof crown band + subtle drip overhang
      const crown = new THREE.Mesh(new THREE.BoxGeometry(part.w + 0.7, 1.55, part.d + 0.7), b3SmoothMat);
      crown.position.set(part.x, h - 0.72, part.z);
      crown.castShadow = true;
      crown.receiveShadow = true;
      // Crisp white roof coping cap trim line
      box(trim, part.x, h + 0.14, part.z, part.w + 0.95, 0.24, part.d + 0.95, 0xeef0ec);
      world.root.add(core, crown);
    }

    // Recessed vertical smooth-concrete service shafts splitting the broad pebble-aggregate lab faces (photo right!)
    // East wing south & north faces + West wing south & north faces + NS wing east & west faces
    const shaftSpecs = [
      [42.8, 147.05, 2.7, 0.65],
      [42.8, 123.95, 2.7, 0.65],
      [-0.5, 147.05, 2.7, 0.65],
      [-0.5, 123.95, 2.7, 0.65],
      [50.05, 135.5, 0.65, 3.0],
      [-8.05, 135.5, 0.65, 3.0],
    ];
    for (const [sx, sz, sw, sd] of shaftSpecs) {
      box(trim, sx, h * 0.5 - 0.4, sz, sw + 0.3, h - 1.0, sd + 0.3, 0x35322e);
      box(stone, sx, h * 0.5 - 0.35, sz, sw - 0.35, h - 0.8, sd + 0.55);
    }

    // Deep recessed vertical brutalist classroom/lab window bays on the center N-S crossing (photo left-center!)
    for (const side of [-1, 1]) {
      const fx = nsWing.x + side * (nsWing.w * 0.5 + 0.04);
      for (const wz of [118.2, 122.0, 149.2, 153.2]) {
        for (const wy of [6.4, 10.8]) {
          box(glazing, fx, wy, wz, 0.24, 2.75, 1.85, 0x1a242c);
          box(stone, fx + side * 0.22, wy, wz - 1.15, 0.52, 3.1, 0.42);
          box(stone, fx + side * 0.22, wy, wz + 1.15, 0.52, 3.1, 0.42);
        }
      }
    }
    // South & North ceremonial glass entrance bays on Building 3 N-S wing
    for (const [ez, dir] of [[nsWing.z + nsWing.d * 0.5, 1], [nsWing.z - nsWing.d * 0.5, -1]]) {
      box(glazing, nsWing.x, 2.1, ez + dir * 0.08, 7.6, 4.2, 0.22, 0x1a2630);
      for (let i = -3; i <= 3; i++) box(trim, nsWing.x + i * 1.25, 2.1, ez + dir * 0.18, 0.09, 4.2, 0.12, bronze);
      box(stone, nsWing.x, 4.35, ez + dir * 1.15, 9.6, 0.46, 2.4);
      // Recessed upper staircase windows above the entrance
      for (const ux of [-2.4, 2.4]) {
        box(glazing, nsWing.x + ux, 7.2, ez + dir * 0.08, 1.6, 3.1, 0.2, 0x1d2a34);
        box(glazing, nsWing.x + ux, 11.4, ez + dir * 0.08, 1.6, 2.8, 0.2, 0x1d2a34);
      }
    }
    // Crisp architectural "3" signage on east & south faces
    label(ewWing.x + ewWing.w * 0.5 + 0.08, 12.6, ewWing.z + 6.8, halfPi, '3');
    label(nsWing.x + 8.6, 12.6, nsWing.z + nsWing.d * 0.5 + 0.08, 0, '3');

    // 2. TWIN PROMINENT BRIGHT-WHITE HORIZONTALLY-LOUVERED MECHANICAL PENTHOUSE CAGES (Photo skyline!)
    const cages = [
      { cx: 40.5, cz: 135.5, cw: 13.8, cd: 14.2, ch: 4.15 },
      { cx: 21.0, cz: 124.5, cw: 13.4, cd: 12.4, ch: 3.95 },
    ];
    for (const cg of cages) {
      const baseY = h + 0.22;
      // Dark mechanical equipment housing recessed inside the white louver screen
      box(trim, cg.cx, baseY + cg.ch * 0.45, cg.cz, cg.cw - 0.9, cg.ch * 0.88, cg.cd - 0.9, 0x454c54);
      // Crisp white vertical frame mullions & top cap frame
      box(trim, cg.cx, baseY + cg.ch, cg.cz, cg.cw + 0.18, 0.18, cg.cd + 0.18, brightWhite);
      box(trim, cg.cx, baseY + 0.18, cg.cz, cg.cw + 0.14, 0.34, cg.cd + 0.14, smoothBuff);
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          box(trim, cg.cx + sx * cg.cw * 0.5, baseY + cg.ch * 0.5, cg.cz + sz * cg.cd * 0.5, 0.2, cg.ch, 0.2, brightWhite);
        }
        // Intermediate vertical louver framing ribs
        for (const f of [-0.25, 0, 0.25]) {
          box(trim, cg.cx + f * cg.cw, baseY + cg.ch * 0.5, cg.cz + sx * cg.cd * 0.5, 0.12, cg.ch, 0.14, brightWhite);
          box(trim, cg.cx + sx * cg.cw * 0.5, baseY + cg.ch * 0.5, cg.cz + f * cg.cd, 0.14, cg.ch, 0.12, brightWhite);
        }
      }
      // 11 crisp bright-white horizontal louver blades wrapping all 4 sides of each penthouse cage!
      for (let s = 0; s < 11; s++) {
        const ly = baseY + 0.45 + s * ((cg.ch - 0.65) / 10);
        for (const side of [-1, 1]) {
          box(trim, cg.cx, ly, cg.cz + side * (cg.cd * 0.5 + 0.04), cg.cw + 0.08, 0.13, 0.11, brightWhite);
          box(trim, cg.cx + side * (cg.cw * 0.5 + 0.04), ly, cg.cz, 0.11, 0.13, cg.cd + 0.08, brightWhite);
        }
      }
    }

    // 3. SHADED CORNER HANGOUT PORCH & PROJECTING 2ND-FLOOR SLOTTED BALCONY (Photo left-center!)
    // Tucked inside Building 3's SE corner: x = 35.0..41.2, z = 147.0..153.6
    const porchCx = 38.1, porchCz = 150.3, porchW = 6.2, porchD = 6.6;
    // Deep recessed dark glass ground entry under the porch
    box(glazing, 35.12, 2.2, 150.4, 0.22, 4.1, 4.8, 0x101820);
    // 2nd-floor concrete balcony slab + rhythmic slotted Brutalist parapet!
    box(stone, porchCx, 4.72, porchCz, porchW + 0.35, 0.46, porchD + 0.35);
    // Solid upper handrail beam + lower curb + thick vertical piers creating authentic slotted cutouts!
    box(stone, porchCx, 5.74, porchCz + porchD * 0.5, porchW + 0.2, 0.28, 0.28);
    box(stone, porchCx, 5.12, porchCz + porchD * 0.5, porchW + 0.2, 0.32, 0.26);
    box(stone, porchCx + porchW * 0.5, 5.74, porchCz, 0.28, 0.28, porchD + 0.2);
    box(stone, porchCx + porchW * 0.5, 5.12, porchCz, 0.26, 0.32, porchD + 0.2);
    for (let i = 0; i <= 4; i++) {
      const px = 35.2 + i * 1.48;
      box(stone, px, 5.44, porchCz + porchD * 0.5, 0.22, 0.42, 0.24);
    }
    for (let i = 0; i <= 4; i++) {
      const pz = 147.2 + i * 1.55;
      box(stone, porchCx + porchW * 0.5, 5.44, pz, 0.24, 0.42, 0.22);
    }
    // Tall square concrete corner columns supporting the 2nd-floor balcony porch (clear shaded seating underneath!)
    for (const [cx, cz] of [[35.5, 153.3], [40.9, 153.3], [40.9, 147.5]]) {
      box(stone, cx, 2.42, cz, 0.46, 4.6, 0.46);
      registerPropBox3D(cx, cz, 0.52, 0.52);
    }
    // Shaded wooden/concrete hangout bench resting cleanly on the raised terrace beneath the corner porch
    box(trim, 37.8, 1.32, 148.2, 2.4, 0.14, 0.52, 0x5c4b3c);
    registerPropBox3D(37.8, 148.2, 2.4, 0.55, 1.40);

    // 4. RAISED CONCRETE TERRACE PLAZA, LOW WALLS, BLACK RAILINGS & BROAD LAWN STEPS (Photo foreground!)
    const terX0 = 35.4, terX1 = 53.6, terZ0 = 147.2, terZ1 = 157.4;
    const terCx = (terX0 + terX1) * 0.5, terCz = (terZ0 + terZ1) * 0.5;
    const terW = terX1 - terX0, terD = terZ1 - terZ0;
    const terTopY = 0.84;
    // Walkable raised concrete terrace slab!
    const terraceDeck = new THREE.Mesh(new THREE.BoxGeometry(terW, terTopY, terD), b3SmoothMat);
    terraceDeck.position.set(terCx, terTopY * 0.5, terCz);
    terraceDeck.receiveShadow = true;
    world.root.add(terraceDeck);
    registerPropBox3D(terCx, terCz, terW, terD, terTopY);

    // Solid low concrete retaining/seat walls framing the front terrace (leaving a crisp 5.4m stair opening at x = 39.2..44.6!)
    // Right front wall beneath the pavilion + East return wall + Left front low wall
    for (const [wx, wz, ww, wd] of [
      [49.1, terZ1 - 0.22, 9.0, 0.44],
      [terX1 - 0.22, terCz, 0.44, terD],
      [37.3, terZ1 - 0.22, 3.8, 0.44],
    ]) {
      box(stone, wx, terTopY + 0.36, wz, ww, 0.72, wd);
      box(trim, wx, terTopY + 0.74, wz, ww + 0.08, 0.08, wd + 0.08, 0xe0d9ca);
      registerPropBox3D(wx, wz, ww, wd, terTopY + 0.78);
    }

    // Crisp black vertical-picket metal railing along the covered walkway back/perimeter (photo mid-ground!)
    const buildBlackRailing = (ax, az, bx, bz, yBase) => {
      const dx = bx - ax, dz = bz - az;
      const len = Math.hypot(dx, dz);
      const ang = Math.atan2(dx, dz);
      const rg = new THREE.Group();
      rg.position.set((ax + bx) * 0.5, yBase, (az + bz) * 0.5);
      rg.rotation.y = ang;
      for (const ry of [0.16, 0.92]) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, len), b3RailMat);
        bar.position.y = ry;
        rg.add(bar);
      }
      const pickets = Math.max(4, Math.floor(len / 0.28));
      for (let i = 0; i <= pickets; i++) {
        const pz = -len * 0.5 + (i / pickets) * len;
        const pk = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.92, 0.03), b3RailMat);
        pk.position.set(0, 0.46, pz);
        rg.add(pk);
      }
      world.root.add(rg);
    };
    // Crisp black railings framing the raised pavilion perimeter (leaving top of stairs & porch 100% open & walkable!)
    buildBlackRailing(44.6, 156.8, 53.2, 156.8, terTopY + 0.76);
    buildBlackRailing(53.2, 147.6, 53.2, 156.8, terTopY + 0.76);

    // Broad 5-tier weathered concrete lawn steps descending cleanly onto the sunlit grass + central black handrail!
    const stairCx = 41.9, stairW = 5.4;
    for (let s = 0; s < 5; s++) {
      const sy = terTopY - (s + 0.5) * (terTopY - 0.12) / 5;
      const sz = terZ1 + 0.35 + s * 0.56;
      const step = new THREE.Mesh(new THREE.BoxGeometry(stairW, sy, 0.62), b3SmoothMat);
      step.position.set(stairCx, sy * 0.5, sz);
      step.receiveShadow = true;
      world.root.add(step);
      registerPropBox3D(stairCx, sz, stairW, 0.62, sy + 0.02);
    }
    // Sloped concrete stair cheek curbs flanking the steps (photo foreground center!)
    for (const side of [-1, 1]) {
      const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.58, 3.25), b3SmoothMat);
      cheek.position.set(stairCx + side * (stairW * 0.5 + 0.23), 0.46, terZ1 + 1.48);
      cheek.rotation.x = 0.24;
      cheek.castShadow = !world.isMobile;
      cheek.receiveShadow = true;
      world.root.add(cheek);
    }
    // Signature central black tubular handrail descending the wide lawn steps!
    const centerRail = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 3.3, 8), b3RailMat);
    centerRail.rotation.x = Math.PI / 2 + 0.24;
    centerRail.position.set(stairCx, 1.24, terZ1 + 1.48);
    world.root.add(centerRail);
    for (const [pz, py, ph] of [[0.2, 1.32, 0.96], [1.48, 0.98, 0.94], [2.75, 0.64, 0.92]]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, ph, 8), b3RailMat);
      post.position.set(stairCx, py - ph * 0.25, terZ1 + pz);
      world.root.add(post);
    }
    // Concrete landing apron pad at the foot of the lawn steps
    const apron = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 4.4), b3SmoothMat);
    apron.rotation.x = -Math.PI / 2;
    apron.position.set(stairCx, 0.08, terZ1 + 4.9);
    apron.receiveShadow = true;
    world.root.add(apron);

    // Lush organic layered South Florida shrub border tucked cleanly along the front-right concrete terrace wall!
    const b3Bed = new THREE.Mesh(
      new THREE.BoxGeometry(8.2, 0.08, 1.35),
      new THREE.MeshStandardMaterial({ color: 0x453221, roughness: 0.96 })
    );
    b3Bed.position.set(49.5, 0.09, terZ1 + 0.78);
    world.root.add(b3Bed);
    const b3Leaves = new InstanceCollector();
    const leafGeo = new THREE.ConeGeometry(0.18, 0.78, 4);
    leafGeo.translate(0, 0.36, 0);
    const shrubGreens = [0x2a5a26, 0x3b7132, 0x4a8238, 0x224c22, 0x568b3d];
    for (let i = 0; i < 16; i++) {
      const bx = 45.7 + i * 0.51;
      const bz = terZ1 + 0.65 + (i % 3) * 0.14;
      for (let k = 0; k < 9; k++) {
        const ang = k * 2.399 + i * 1.1;
        const tilt = 0.28 + (k % 3) * 0.24;
        const sc = 0.75 + ((i + k) % 4) * 0.16;
        b3Leaves.addPRS(bx, 0.12, bz, tilt * Math.cos(ang), ang, tilt * Math.sin(ang), sc, sc * 1.15, sc, shrubGreens[(i + k) % shrubGreens.length]);
      }
    }
    const b3ShrubMesh = b3Leaves.build(leafGeo, new THREE.MeshStandardMaterial({ roughness: 0.76 }), { castShadow: !world.isMobile, receiveShadow: true });
    if (b3ShrubMesh) world.root.add(b3ShrubMesh);

    // 5. ICONIC LOW THICK-FASCIA BRUTALIST CONCRETE PAVILION & COVERED WALKWAY (Photo foreground right!)
    // White square concrete piers crowned by distinctive DARK RECESSED NECK CAPITALS right under the thick slab!
    const buildDarkCapitalColumn = (cx, cz, yBot, yTop) => {
      const capH = 0.36;
      const shaftH = yTop - yBot - capH;
      box(trim, cx, yBot + shaftH * 0.5, cz, 0.42, shaftH, 0.42, 0xeae8e1);
      box(trim, cx, yTop - capH * 0.5, cz, 0.34, capH, 0.34, darkCap);
      registerPropBox3D(cx, cz, 0.46, 0.46);
    };
    // Main foreground flat concrete pavilion roof canopy (x = 43.2..53.6, z = 148.6..156.6, thick fascia y = 3.7..4.55m!)
    const pavCx = 48.4, pavCz = 152.6, pavW = 10.6, pavD = 8.2;
    const pavSlab = new THREE.Mesh(
      new THREE.BoxGeometry(pavW, 0.82, pavD),
      [b3SmoothMat, b3SmoothMat, b3SmoothMat, world.waffleMat, b3SmoothMat, b3SmoothMat]
    );
    pavSlab.position.set(pavCx, 4.18, pavCz);
    pavSlab.castShadow = true;
    pavSlab.receiveShadow = true;
    world.root.add(pavSlab);
    // Crisp architectural notch joint carved into the front pavilion fascia (visible right in the photo!)
    box(trim, pavCx, 4.18, pavCz + pavD * 0.5 + 0.02, 0.14, 0.84, 0.08, darkCap);
    for (const px of [44.2, 48.4, 52.6]) {
      for (const pz of [149.4, 155.8]) {
        buildDarkCapitalColumn(px, pz, terTopY, 3.77);
      }
    }
    // Lower connecting covered concrete walkway extending west from the pavilion to the shaded corner porch!
    const walkRoof = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.56, 3.4), b3SmoothMat);
    walkRoof.position.set(39.4, 3.68, 150.2);
    walkRoof.castShadow = true;
    walkRoof.receiveShadow = true;
    world.root.add(walkRoof);
    for (const px of [36.2, 40.0, 42.8]) {
      buildDarkCapitalColumn(px, 151.6, terTopY, 3.4);
    }
  }

  buildQuad({ world, InstanceCollector, stone, trim, glazing, poles, box, label, decal, artwork, elevations, footprint });
  masiko(footprint('1'));
  mccarthy(footprint('6'));
  academicSupport(footprint('R'), footprint('R', 1));
  commons(footprint('2'));
  scienceHall(footprint('3', 0), footprint('3', 1));
  southCanopy();

  // 1. Reflective Dark-Bronze Miami Architectural Hurricane Glass (crisp sky/cloud Fresnel + subtle interior depth!)
  const glass = new THREE.MeshStandardMaterial({
    roughness: 0.09,
    metalness: 0.22,
    envMapIntensity: 1.55,
    emissive: 0xd9b88c,
    emissiveIntensity: 0.12,
    side: THREE.DoubleSide,
  });
  // A seamless strip of shade trees and palms across the plaza. Project the
  // reflected ray onto it in world space so the reflection moves as you walk.
  const skyline = artwork(1536, 384, c => {
    c.fillStyle = '#fff';
    c.fillRect(0,0,1536,384);
    c.filter='blur(3px)';
    c.fillStyle='#879594'; c.fillRect(-10,304,1556,90);
    let seed = 47;
    const random = () => (seed = Math.imul(1664525,seed) + 1013904223 >>> 0) / 4294967296;
    for (let i=0;i<25;i++) {
      const x=42+i*60+random()*24, y=219+random()*70;
      c.fillStyle=i%2?'#71858a':'#55686e';
      c.fillRect(x-3,y,6,316-y);
      for(let k=0;k<16;k++) {
        c.beginPath();
        c.arc(x+random()*96-48,y+random()*50-25,6+random()*18,0,Math.PI*2);
        c.fill();
      }
    }
    for(const x of [126,205,503,840,924,1020,1366]) {
      const y=163+random()*69;
      c.fillStyle='#374b53';
      c.fillRect(x-3,y,6,325-y);
      c.save();
      c.translate(x,y);
      for(let j=0;j<17;j++) {
        const reach=(j%2?1:-1)*(18+random()*68);
        const lift=20+random()*64;
        c.beginPath();
        c.moveTo(0,0);
        c.quadraticCurveTo(reach*.68,-lift,reach,48-lift*.64);
        c.quadraticCurveTo(reach*.68,-lift+23,0,0);
        c.fill();
      }
      c.restore();
    }
  });
  skyline.wrapS=THREE.RepeatWrapping;
  glass.customProgramCacheKey = () => 'arch-glass-v3';
  glass.onBeforeCompile = (shader) => {
    shader.uniforms.uSkyline={value:skyline};
    shader.uniforms.uHorizon=world.atmosphere.skyUniforms.uHorizonColor;
    shader.uniforms.uSky=world.atmosphere.skyUniforms.uMidColor;
    shader.vertexShader = 'varying vec3 vGlassWPos;\nvarying vec3 vGlassWNorm;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      vec4 gLocal = vec4(transformed, 1.0);
      vec3 gNorm = normal;
      #ifdef USE_INSTANCING
        gLocal = instanceMatrix * gLocal;
        gNorm = mat3(instanceMatrix) * gNorm;
      #endif
      vGlassWPos = (modelMatrix * gLocal).xyz;
      vGlassWNorm = normalize(mat3(modelMatrix) * gNorm);`
    );
    shader.fragmentShader = `
      varying vec3 vGlassWPos;
      varying vec3 vGlassWNorm;
      uniform sampler2D uSkyline;
      uniform vec3 uHorizon;
      uniform vec3 uSky;
    ` + shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      vec3 Nglass = normalize(vGlassWNorm);
      vec3 viewRay = normalize(vGlassWPos-cameraPosition);
      vec3 refl = reflect(viewRay,Nglass);
      float facingGlass = abs(dot(viewRay,Nglass));
      vec3 across = vGlassWPos + refl * (16.0 / max(.35,facingGlass));
      float axis = abs(Nglass.z) > .5 ? across.x : across.z;
      float silhouette = texture2D(uSkyline,vec2(axis / 78.0, .18 + across.y / 19.5)).r*.71+.29;
      vec3 skyTint = mix(uHorizon,uSky,smoothstep(0.,15.,across.y));
      vec3 reflection = mix(vec3(.012,.023,.032),skyTint*vec3(.64,.85,1.),silhouette);
      reflection = mix(uHorizon*.19,reflection,smoothstep(-.7,.15,across.y));

      // Stagger shades and occupied rooms. Project the ceiling lights behind
      // the glass, leaving the blinds on the window plane.
      float bay = floor((vGlassWPos.x+vGlassWPos.z)/4.8);
      float floorId = floor(vGlassWPos.y/4.2);
      float room = fract(sin(bay*127.1+floorId*311.7)*43758.5453);
      float y = vGlassWPos.y-floorId*4.2;
      float blind = smoothstep(3.42-room*1.45,3.45-room*1.45,y);
      float slat = .9+.1*sin(y*79.)*(1.-smoothstep(.015,.08,fwidth(y)));
      float depth = (3.23-y)/max(.025,viewRay.y);
      vec3 ceiling = vGlassWPos+viewRay*depth;
      vec2 tile = abs(fract(ceiling.xz/vec2(3.,2.4))-.5);
      float fixture = (1.-smoothstep(.16,.21,tile.x))*(1.-smoothstep(.035,.055,tile.y))
                    * smoothstep(.0,.1,viewRay.y)*step(.2,depth)*(1.-smoothstep(5.,10.,depth));
      float lit = smoothstep(.15,.52,room);
      vec3 inside = emissive * (.12+lit*(.38+.47*y/4.2)+fixture*lit*3.4);
      inside = mix(inside,(emissive*(.22+.72*lit)+vec3(.043,.051,.056))*slat,blind);
      vec3 pane = max(outgoingLight-emissive,vec3(0.))*.38 + inside;
      pane += reflection * (.26+.46*pow(1.-facingGlass,2.));
      outgoingLight = mix(outgoingLight,pane,1.-abs(Nglass.y));
      #include <opaque_fragment>`
    );
  };
  world.atmosphere.windowMaterials.push(glass);

  // 2. Architectural Trim & Steel with subtle underside AO & tactile roughness
  const solid = new THREE.MeshStandardMaterial({ roughness: 0.62, metalness: 0.14, envMapIntensity: 0.85 });
  solid.customProgramCacheKey = () => 'arch-trim-v2';
  solid.onBeforeCompile = (shader) => {
    shader.vertexShader = 'varying vec3 vTrimWPos;\nvarying vec3 vTrimWNorm;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      vec4 tLocal = vec4(transformed, 1.0);
      vec3 tNorm = normal;
      #ifdef USE_INSTANCING
        tLocal = instanceMatrix * tLocal;
        tNorm = mat3(instanceMatrix) * tNorm;
      #endif
      vTrimWPos = (modelMatrix * tLocal).xyz;
      vTrimWNorm = normalize(mat3(modelMatrix) * tNorm);`
    );
    shader.fragmentShader = 'varying vec3 vTrimWPos;\nvarying vec3 vTrimWNorm;\n' + shader.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      float underShade = mix(1.0, 0.78, smoothstep(-0.35, -0.85, vTrimWNorm.y));
      float baseAO = mix(0.86, 1.0, smoothstep(0.0, 0.42, vTrimWPos.y));
      diffuseColor.rgb *= underShade * baseAO;`
    );
  };

  // 3. World-Space Triplanar Precast Brutalist Concrete (ZERO UV stretching on ANY beam, wall or column!)
  // Includes coral-buff Florida board-formed concrete grain, ground-contact patina & deep soffit/overhang AO!
  const concreteTex = getBrutalistConcreteTexture('#dcd4c5');
  const precast = new THREE.MeshStandardMaterial({
    map: concreteTex,
    bumpMap: world.isMobile ? null : getSurfaceBumpTexture(),
    bumpScale: 0.045,
    roughness: 0.88,
    metalness: 0.02,
    envMapIntensity: 0.45,
  });
  precast.customProgramCacheKey = () => 'arch-precast-triplanar-v2';
  precast.onBeforeCompile = (shader) => {
    shader.vertexShader = 'varying vec3 vConcWPos;\nvarying vec3 vConcWNorm;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      vec4 cLocal = vec4(transformed, 1.0);
      vec3 cNorm = normal;
      #ifdef USE_INSTANCING
        cLocal = instanceMatrix * cLocal;
        cNorm = mat3(instanceMatrix) * cNorm;
      #endif
      vConcWPos = (modelMatrix * cLocal).xyz;
      vConcWNorm = normalize(mat3(modelMatrix) * cNorm);`
    );
    shader.fragmentShader = 'varying vec3 vConcWPos;\nvarying vec3 vConcWNorm;\n' + shader.fragmentShader.replace(
      '#include <map_fragment>',
      `#ifdef USE_MAP
        vec3 triN = abs(normalize(vConcWNorm));
        vec3 triW = pow(triN, vec3(4.0));
        triW /= max(0.0001, triW.x + triW.y + triW.z);
        vec2 uvX = vConcWPos.zy / 5.6;
        vec2 uvY = vConcWPos.xz / 5.6;
        vec2 uvZ = vConcWPos.xy / 5.6;
        vec4 texX = texture2D(map, uvX);
        vec4 texY = texture2D(map, uvY);
        vec4 texZ = texture2D(map, uvZ);
        vec4 sampledDiffuseColor = texX * triW.x + texY * triW.y + texZ * triW.z;
        // Subtle macro warmth/coolness weathering across large walls (breaks up flat slabs)
        float macroWear = 0.955 + 0.045 * sin(vConcWPos.x * 0.19 + cos(vConcWPos.z * 0.23))
                        + 0.025 * cos(vConcWPos.y * 0.72 + vConcWPos.x * 0.31);
        // Deep soffit/overhang underside AO & grounded column/wall base patina!
        float soffitAO = mix(1.0, 0.70, smoothstep(-0.30, -0.82, vConcWNorm.y));
        float groundPatina = mix(0.80, 1.0, smoothstep(0.05, 0.62, vConcWPos.y));
        diffuseColor *= sampledDiffuseColor;
        diffuseColor.rgb *= macroWear * soffitAO * groundPatina;
      #endif`
    );
  };

  const unit = new THREE.BoxGeometry();
  world.root.add(stone.build(unit, precast), trim.build(unit, solid),
    glazing.build(unit, glass, { castShadow: false }),
    poles.build(new THREE.CylinderGeometry(0.5, 0.5, 1, 16), solid));
}
