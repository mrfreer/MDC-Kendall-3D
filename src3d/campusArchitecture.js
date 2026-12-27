import * as THREE from 'three';
import { BUILDINGS, rectTo3D, registerPropBox3D, registerPropCircle3D } from './campusData.js';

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
    const { x, z, w, d } = r;
    box(trim, wing.x, 7.25, wing.z, wing.w, 14.5, wing.d, 0xdedfdc);
    box(glazing, x, 2.2, z, w, 4.4, d, 0x344952);
    box(trim, x, 4.42, z, w + 3.8, 0.26, d + 3.8, ivory);
    box(trim, x, 9.9, z, w + 1.6, 10.72, d + 1.6, 0xe9eae6);
    box(trim, x, 16.78, z, w + 4, 0.34, d + 4, ivory);
    box(trim, x - w / 2, 8.4, z, 2.2, 16.8, d + 3.8, ivory);
    for (const { panel, span, point, angle } of elevations(r, box)) {
      if (angle === 3 * halfPi) continue;
      const count = Math.floor((span - 3) / 1.26);
      for (let i = 0; i < count; i++) {
        const u = (i - (count - 1) / 2) * 1.26;
        panel(trim, u, 2.18, 0.05, 0.07, 4.36, 0.1, bronze);
        if (i % 4 === 0) {
          const [a, b] = point(u, 1.14);
          box(poles, a, 2.2, b, 0.48, 4.4, 0.48, ivory);
          box(poles, a, 15.92, b, 0.24, 1.42, 0.24, ivory);
        }
        if (angle === 0 && u > span / 2 - 7) continue;
        if (i % 3 === 0) panel(trim, u - 0.57, 9.9, 0.806, 0.025, 10.7, 0.02, 0xb4bab9);
        for (let floor = 0; floor < 3; floor++) {
          const phase = (i * 7 + floor * 3) % 11;
          if (phase === 5) continue;
          const h = 1.81 + phase * 0.134;
          const y = 6.33 + floor * 3.53 + ((phase % 3) - 1) * 0.18;
          panel(glazing, u, y, 0.84, phase % 2 ? 0.64 : 0.43, h, 0.13, phase % 3 ? 0x25323d : 0x46555d);
          panel(trim, u + 0.31, y, 1.11, 0.105, h + 0.31, 0.66, ivory);
        }
      }
      panel(trim, 0, 3.28, 0.04, span, 0.12, 0.12, bronze);
      for (const y of [8.1, 11.63]) panel(trim, 0, y, 0.804, span, 0.034, 0.02, 0xb7baba);
    }
    box(trim, x + w / 2 - 2.64, 9.93, z + d / 2 + 1, 6.85, 10.76, 1.9, ivory);
    const entrance = z + d / 2;
    box(trim, x, 2.99, entrance + 0.42, 8.2, 0.15, 1.12, silver);
    for (const dx of [-3, 0, 3]) {
      for (const side of [-1, 1]) {
        box(glazing, x + dx + side * 0.68, 1.49, entrance + 0.17, 1.31, 2.86, 0.08, 0x243339);
        box(trim, x + dx + side * 1.38, 1.49, entrance + 0.2, 0.09, 2.86, 0.12, bronze);
        box(trim, x + dx + side * 0.14, 1.43, entrance + 0.29, 0.055, 0.73, 0.07, silver);
      }
    }
    label(x + w / 2 - 2.64, 7.6, z + d / 2 + 1.97, 0, 'R');
    for (const offset of [-14, 14]) {
      const pz = z + d / 2 + 2.5;
      box(stone, x + offset, 0.32, pz, 13, 0.64, 1.65);
      registerPropBox3D(x + offset, pz, 13, 1.65, 1.12);
      for (let i = -6; i <= 6; i++) box(trim, x + offset + i * 0.94, 0.86, pz, 1, 0.53, 1.18, i % 2 ? 0x496631 : 0x526e36);
    }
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
    const drumX = x - w * 0.28 + 1.35;
    label(drumX + 3.88, 3.03, z + d / 2 + 5.48, halfPi / 2, '2');
    const south = z + d / 2;
    box(glazing, 80, 2.08, south + 0.95, 10, 4.16, 1.95, 0x24353c);
    for (let i = -4; i <= 4; i++) box(trim, 80 + i * 1.24, 2.1, south + 1.96, 0.09, 4.2, 0.12, bronze);
    for (const y of [0.2, 2.9, 4.13]) box(trim, 80, y, south + 1.96, 10, 0.12, 0.12, bronze);
    for (const dx of [-0.18, 0.18]) box(trim, 80 + dx, 1.42, south + 2.04, 0.05, 0.65, 0.06, silver);
    box(stone, 80, 4.45, south + 1.18, 11, 0.52, 2.5);
    registerPropBox3D(80, south + 1, 10, 2);
    box(poles, drumX, 2.6, z + d / 2 + 1.6, 10.8, 5.2, 10.8, 0xc2b9aa);
    registerPropCircle3D(drumX, z + d / 2 + 1.6, 5.5);
    box(glazing, drumX, 2.2, z + d / 2 + 6.6, 2.8, 4.4, 1.2, 0x162230);
    registerPropBox3D(drumX, z + d / 2 + 6.6, 2.8, 1.4);
  }

  buildQuad({ world, InstanceCollector, stone, trim, glazing, poles, box, label, decal, artwork, elevations, footprint });
  masiko(footprint('1'));
  mccarthy(footprint('6'));
  academicSupport(footprint('R'), footprint('R', 1));
  commons(footprint('2'));
  southCanopy();

  const glass = new THREE.MeshStandardMaterial({ roughness: 0.24, metalness: 0.32, emissive: 0x8a7356, side: THREE.DoubleSide });
  world.atmosphere.windowMaterials.push(glass);
  const solid = new THREE.MeshStandardMaterial({ roughness: 0.69 });
  const unit = new THREE.BoxGeometry();
  // Warm aggregate chips on the precast panels.
  const aggregate = artwork(512, 512, ctx => {
    let seed = 61;
    const pixels = ctx.createImageData(512, 512);
    for (let i = 0; i < pixels.data.length; i += 4) {
      seed = Math.imul(seed, 1664525) + 1013904223 | 0;
      const v = 201 + (seed >> 25);
      pixels.data[i] = v + 9;
      pixels.data[i + 1] = v + 3;
      pixels.data[i + 2] = v - 9;
      pixels.data[i + 3] = 255;
    }
    ctx.putImageData(pixels, 0, 0);
  });
  const precast = new THREE.MeshStandardMaterial({ map: aggregate, roughness: 0.91 });
  world.root.add(stone.build(unit, precast), trim.build(unit, solid),
    glazing.build(unit, glass, { castShadow: false }),
    poles.build(new THREE.CylinderGeometry(0.5, 0.5, 1, 12), solid));
}
