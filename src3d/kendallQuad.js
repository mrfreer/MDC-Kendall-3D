import * as THREE from 'three';
import { BUILDINGS, rectTo3D, registerPropBox3D, registerPropCircle3D } from './campusData.js';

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
    '2': [2, 6.2, 'gallery', 2],
    '3': [0, 5.6, 'lab', 2],
    '4': [1, 4.3, 'paired', 1],
    '5': [2, 5.2, 'gallery', 1],
    '8': [0, 6.5, 'gallery', 2],
    '9': [3, 6.1, 'paired', 2],
    K: [1, 6.3, 'hall', 1],
    N: [1, 4.7, 'studio', 1],
    E: [0, 4, 'timber', 1],
  };

  function doors(face, u, depth, width = 5.6) {
    const { panel } = face;
    panel(glazing, u, 1.85, depth, width, 3.7, 0.12, 0x293d46);
    for (let j = -2; j <= 2; j++) panel(trim, u + j * width / 4, 1.86, depth + 0.1, 0.085, 3.72, 0.1, dark);
    panel(trim, u, 2.85, depth + 0.11, width, 0.12, 0.13, dark);
    for (const sign of [-1, 1]) panel(trim, u + sign * 0.14, 1.45, depth + 0.2, 0.05, 0.68, 0.06, steel);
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
      if (isFront || (!part && side === (entry + 2) % 4)) {
        const [lx, lz] = point(core, 1.49);
        label(lx, h - 2.34, lz, angle, b.code);
        doors(face, 0, 0.66, Math.min(6, span * 0.39));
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
    // Stage-local +Z faces west. The event deck fits inside these truss posts.
    const x = 0, z = 0;
    const batches = [stone, trim, poles].map(batch => [batch, batch.matrices.length]);
    const stageFrame = new THREE.Matrix4().makeRotationY(-pi / 2).setPosition(centerX, 0, centerZ);
    box(stone, x, 0.45, z, 13.5, 0.68, 9.2);
    registerPropBox3D(centerX, centerZ, 9.2, 13.5, 0.79);
    for (const side of [-1, 1]) {
      for (let j = 0; j < 2; j++) {
        const px = x + side * (7 + j * 0.48);
        box(stone, px, 0.3 - j * 0.1, z, 0.48, 0.6 - j * 0.2, 8.8);
        registerPropBox3D(centerX, centerZ + px, 8.8, 0.48, 0.6 - j * 0.2);
      }
    }
    const lettering = artwork(1536, 96, ctx => {
      ctx.textAlign = 'center';
      ctx.font = 'bold 77px Arial';
      ctx.fillStyle = '#f3eedc';
      ctx.fillText('F R E D   S H A W   M E M O R I A L   P L A Z A', 770, 78, 1510);
      ctx.fillStyle = '#665f55';
      ctx.fillText('F R E D   S H A W   M E M O R I A L   P L A Z A', 768, 75, 1510);
    });
    decal(centerX - 4.615, 0.46, centerZ, -pi / 2, 9.4, 0.54, lettering);
    for (const sign of [-1, 1]) {
      trim.addPRS(x, 5.72, z + sign * 2.65, sign * 0.18, 0, 0, 15.6, 0.076, 5.43, 0x1c579d);
      box(trim, x, 5.23, z + sign * 5.29, 15.6, 0.14, 0.11, white);
      for (let i = -4; i <= 4; i++) trim.addPRS(x + i * 1.92, 5.64, z + sign * 2.65, sign * 0.18, 0, 0, 0.07, 0.08, 5.43, white);
      for (const end of [-1, 1]) {
        const px = x + end * 6.12, pz = z + sign * 4;
        registerPropCircle3D(centerX - pz, centerZ + px, 0.26);
        for (const dx of [-0.14, 0.14]) {
          box(poles, px + dx, 2.95, pz, 0.066, 4.6, 0.066, white);
        }
        for (let i = 0; i < 12; i++) trim.addPRS(px, 0.96 + i * 0.36, pz, 0, 0, (i % 2 ? -1 : 1) * 0.67, 0.038, 0.46, 0.04, white);
      }
      for (const y of [4.73, 5.24]) box(trim, x, y, z + sign * 4, 15.4, 0.065, 0.065, white);
      for (let i = 0; i < 28; i++) trim.addPRS(x - 7.425 + i * 0.55, 4.985, z + sign * 4, 0, 0, (i % 2 ? -1 : 1) * 0.75, 0.043, 0.76, 0.04, white);
      const fanX = x + sign * 3;
      box(poles, fanX, 5.27, z, 0.08, 1.8, 0.08, white);
      box(poles, fanX, 4.38, z, 0.38, 0.24, 0.38, white);
      for (let i = 0; i < 3; i++) {
        const a = i * pi * 2 / 3;
        box(trim, fanX + Math.cos(a) * 0.77, 4.39, z - Math.sin(a) * 0.77, 1.5, 0.065, 0.17, white, a);
      }
    }
    for (const [batch, start] of batches) {
      for (let i = start; i < batch.matrices.length; i++) batch.matrices[i].premultiply(stageFrame);
    }
  }

  function breezeway() {
    // Two rows of hanging banners in a deep grid of beams.
    const flags = [[0x1455a3, white, 0xc83037], [0x148952, white, 0xd43037],
      [0x202023, 0xffcc18, 0xd72c35], [0x228358, white, 0xff852d],
      [0x1550a9, 0xffda21, 0xce2536], [0x128155, 0xffd531, 0xbf2c35]];
    box(stone, 87, 5.35, 68.63, 54, 0.44, 5.86);
    for (let i = 0; i <= 36; i++) box(stone, 60 + i * 1.5, 4.94, 68.62, 0.16, 0.42, 5.8);
    for (const z of [66, 67.6, 69.2, 70.8]) box(stone, 87, 4.93, z, 54.2, 0.44, 0.17);
    for (let i = 0; i <= 8; i++) {
      const x = 60 + i * 6.75;
      box(stone, x, 2.48, 66.2, 0.48, 4.96, 0.48);
      registerPropBox3D(x, 66.2, 0.48, 0.48);
      if (i < 8) box(trim, x + 3.37, 5.07, 68.4, 0.26, 0.18, 0.26, dark);
    }
    for (const z of [66.57, 70.45]) {
      box(trim, 87, 4.66, z, 53.9, 0.055, 0.055, steel);
      for (let i = 0; i < 16; i++) {
        const x = 61.68 + i * 3.375;
        const colors = flags[(i + (z > 70 ? 3 : 0)) % flags.length];
        colors.forEach((color, j) => {
          box(trim, x + (1 - j) * 0.355, 3.93, z + (j === 1 ? 0.044 : 0), 0.365, 1.44, 0.046, color, (j - 1) * 0.23);
        });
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

  function talkingPlace() {
    // Keep the existing accessible grade. Place the tile court beside the
    // covered route instead of cutting a basement into the playable ground.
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
    floor.position.set(54, 0.151, 44);
    floor.receiveShadow = true;
    world.root.add(floor);
    for (const z of [36.4, 51.6]) {
      box(stone, 54, 0.4, z, 7.7, 0.54, 0.77);
      registerPropBox3D(54, z, 7.7, 0.77, 0.67);
      for (let j = 0; j < 15; j++) {
        const h = 0.42 + Math.sin(j * 1.3) * 0.095;
        box(trim, 50.52 + j * 0.496, 0.63 + h / 2, z, 0.51, h, 0.63, j % 3 ? 0x476331 : 0x5a743b);
      }
    }
    for (const x of [51.6, 56.5]) for (const z of [39.6, 48.4]) table(x, z, navy, 0x99b6cf);
    for (const [x, z] of [[92, 29], [97, 29], [94, 56]]) table(x, z, navy, 0x8db2d1);
    // Finn's Bistro patio.
    [[6,79.5],[6,90],[6,100.5],[36.5,79.5],[36.5,93.75],[21.25,71],[-3,83.75],[-3,98]]
      .forEach(([x,z], i) => table(x, z, [0x108b8f, 0xe47732, navy][i % 3], i % 2 ? 0xdd692d : navy));
    const fabric = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.86 });
    world.root.add(umbrellas.build(new THREE.ConeGeometry(0.5, 1, 10, 1, true), fabric));
  }

  for (const b of BUILDINGS) {
    if (profiles[b.code]) b.parts.forEach((part, i) => academic(b, rectTo3D(part), i));
  }
  serviceBuildings();
  const nine = elevations(footprint('9'), box)[3];
  nine.panel(stone, 13, 4.29, 2.6, 35, 0.48, 5.4);
  for (const y of [4.94, 9.95]) {
    nine.panel(stone, 13, y, 4.94, 35, 0.85, 0.32);
    nine.panel(stone, 13, y + 0.7, 4.94, 35, 0.29, 0.32);
    nine.panel(stone, 13, y - 0.55, 2.6, 35, 0.3, 5.25);
  }
  for (let i = 0; i < 6; i++) {
    const u = -4 + i * 6.8;
    nine.panel(stone, u, 4.8, 4.93, 0.39, 9.6, 0.46);
    registerPropBox3D(101.07, 27 + u, 0.46, 0.39);
  }
  // Flat, ribbed service wall and screened vents facing the west access drive.
  const eight = elevations(footprint('8'), box)[3];
  eight.panel(stone, 0, 6.7, 1.5, 30.5, 13.4, 0.28);
  for (let i = -7; i <= 7; i++) eight.panel(stone, i * 2, 6.7, 1.89, 0.17, 13.4, 0.63);
  for (const u of [-9, 3, 9]) {
    eight.panel(trim, u, 3.62, 1.68, 1.8, 6.9, 0.12, dark);
    for (let i = 0; i < 20; i++) eight.panel(trim, u, 0.46 + i * 0.34, 1.82, 1.82, 0.12, 0.23, steel);
  }
  registerPropBox3D(-39.88, 3.25, 1.76, 30.5);
  // MDC Conference Day 2026, Flickr album 72177720332430072.
  // Adapt the low, lamp-lined approach to the clear east side of our pool.
  const walkX = 73.4;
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
  const path = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 18.6),
    new THREE.MeshStandardMaterial({ map: paving, roughness: .94 }));
  path.rotation.x = -pi / 2;
  path.position.set(walkX, .155, 6);
  path.receiveShadow = true;
  world.root.add(path);
  for (const edge of [-1, 1]) {
    const x = walkX + 2.31 * edge;
    box(stone, x, .59, 6, .24, .91, 18.6);
    box(trim, x, .22, 6, .254, .14, 18.6, 0x948e80);
    box(trim, x, 1.055, 6, .265, .036, 18.6, 0xd5cebf);
    registerPropBox3D(x, 6, .27, 18.6, 1.08);
    for (const z of [-.2, 6, 12.2]) {
      box(trim, x - edge * .126, .57, z, .03, .273, .46, steel);
      box(trim, x - edge * .144, .57, z, .016, .216, .397, 0x454744);
      for (let i = -2; i <= 2; i++) {
        box(trim, x - edge * .156, .57 + i * .039, z, .018, .016, .38, 0xc9c7b9);
      }
    }
  }

  // Flush metal tree grates between the palm court benches.
  for (const [x,z] of [[63,36],[67,36],[71,36],[63,43],[67,43]]) {
    box(trim, x, .15, z, 1.37, .02, 1.37, 0x574c3e);
    for (let i = -6; i <= 6; i++) {
      const len = Math.abs(i) < 4 ? .32 : .66;
      for (const dir of [-1, 1]) {
        box(trim, x + i * .105, .163, z + dir * (.68 - len / 2), .076, .02, len, 0x787770);
      }
    }
  }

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

  pavilion(87.5, 41);
  // Segmented bench rows below the palm allee. Keep a cross aisle open.
  for (const x of [62.2, 66.2, 70.2]) {
    for (const z of [35.9, 43]) {
      const length = x === 70.2 && z === 43 ? 3.5 : 5;
      box(trim, x, 0.31, z, 0.48, 0.36, length - 0.4, 0x71695c);
      box(stone, x, 0.56, z, 0.83, 0.19, length);
      registerPropBox3D(x, z, 0.83, length, 0.655);
    }
  }
  breezeway();
  talkingPlace();

  // Low planter seats leave the diagonal from the library to the stage open.
  for (const [x, z, w, d] of [[66, 25, 5, 3.6], [79, 22, 5, 3.6], [88, 24, 4, 4], [98, 35, 5, 4],
    [98, 51, 5, 4], [82, 61, 4, 3]]) {
    box(stone, x, 0.38, z, w, 0.51, d);
    box(trim, x, 0.64, z, w - 0.72, 0.055, d - 0.72, 0x433627);
    registerPropBox3D(x, z, w, d, 0.65);
    for (let i = 0; i < Math.floor(w); i++) {
      const offset = i - (w - 1) / 2;
      if (Math.abs(offset) < 0.7) continue;
      const h = 0.38 + 0.13 * Math.sin(i * 10);
      box(trim, x + offset * 0.8, 0.66 + h / 2, z, 0.85, h, d - 1.22, i % 2 ? 0x3e692e : 0x456934);
    }
  }
  // Slotted parapets, blue tile band and coffered soffit at the Talking Place.
  box(trim, 41.64, 2.35, 43, 0.19, 2.2, 12.6, 0x16355a);
  for (let j = 0; j <= 42; j++) box(trim, 41.77, 2.35, 36.7 + j * 0.3, 0.075, 2.2, 0.034, 0x376796);
  for (let j = 0; j < 13; j++) box(stone, 46.2, 3.46, 34 + j * 1.5, 5.55, 0.21, 0.16);
  for (let j = 0; j < 4; j++) box(stone, 44 + j * 1.45, 3.46, 43, 0.14, 0.21, 18);
  for (const z of [34, 52]) {
    box(stone, 45, 0.48, z, 6.2, 0.72, 0.26);
    box(stone, 45, 1.09, z, 6.2, 0.24, 0.26);
    for (const x of [42, 45, 48]) box(stone, x, 0.9, z, 0.18, 0.4, 0.26);
    registerPropBox3D(45, z, 6.2, 0.26, 1.21);
  }

  // Detail the custom gallery, gymnasium and cafe shells in worldBuilder.
  const wing = footprint('M', 1);
  box(stone, wing.x, 4.7, wing.z, wing.w, 9.4, wing.d);
  box(stone, wing.x, 9.6, wing.z, wing.w + 2, 0.48, wing.d + 2);
  const gallery = elevations(wing, box)[1];
  doors(gallery, 0, 0.15);
  gallery.panel(stone, 0, 4.07, 1.25, 10, 0.46, 2.7);
  label(-93.95, 6.52, wing.z, pi / 2, 'M', 'Art Gallery');
  for (let i = 0; i < 24; i++) {
    const a = i * pi / 12;
    box(trim, -130.6 + 5.86 * Math.sin(a), 6.1, 86.25 + 5.86 * Math.cos(a), 0.09, 2.59, 0.12, steel, a);
  }
  const gym = elevations(footprint('G'), box)[0];
  for (let i = -2; i <= 2; i++) if (i !== 0) doors(gym, i * 6.8, -0.8, 6.4);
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
  decal(11.94, 5.8, 89.25, -pi / 2, 8, 1.13, cafeSign);
}
