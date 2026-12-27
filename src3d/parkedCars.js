import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  PARKING_LOTS, PICKUPS, VEHICLE_SPAWNS, NPC_SPAWNS, TRIPS, rectTo3D, to3D, WORLD_SCALE,
  registerPropBox3D, DYNAMIC_CIRCLE_COLLIDERS, DYNAMIC_RECT_COLLIDERS,
} from './campusData.js';

// Dimensions in metres. The roof and beltline coordinates run rear to front (+Z).
const fleet = [
  { name: 'Sedan', length: 4.66, width: 1.83, height: 1.46, belt: 0.93, tire: 0.327, base: 2.77, glass: [-1.69, 1.15], roof: [-0.94, 0.39] },
  { name: 'Hatchback', length: 4.04, width: 1.76, height: 1.53, belt: 0.96, tire: 0.31, base: 2.51, glass: [-1.91, 1.03], roof: [-1.49, 0.32] },
  { name: 'Crossover', length: 4.55, width: 1.88, height: 1.72, belt: 1.05, tire: 0.365, base: 2.71, glass: [-2.12, 1.13], roof: [-1.68, 0.46], rails: true },
  { name: 'Coupe', length: 4.41, width: 1.88, height: 1.34, belt: 0.90, tire: 0.33, base: 2.64, glass: [-1.88, 0.93], roof: [-0.78, 0.21], coupe: true },
  { name: 'Pickup', length: 5.14, width: 1.98, height: 1.83, belt: 1.15, tire: 0.395, base: 3.15, glass: [-0.88, 1.19], roof: [-0.79, 0.69], truck: true },
];
const finishes = [
  0xf1f0ed, 0xffffff, 0xe7e9ed, 0xbcc2c8, 0x909ba6, 0x59636d, 0x343a41,
  0x181b21, 0x202329, 0x203a60, 0x28639e, 0x8e1926, 0xc52c25, 0x34635e, 0xc2ab8e,
];
const rubber = 0x191b20, black = 0x101419, chrome = 0xc1c9d0;

// One small atlas for the fictional Florida plates. White padding lets the
// untextured trim share the same draw call.
export function plateAtlas() {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0,0,canvas.width,canvas.height);
  const prefixes = ['KND','MIA','SW ','FIN','DAD','BAY','SUN','PAL'];
  for (let i = 0; i < 64; i++) {
    const tag = prefixes[i%8] + '  ' + (100 + (i*317 + 205)%900);
    ctx.save();
    ctx.translate(128 + (i%8)*256, Math.floor(i/8)*128 + 64);
    ctx.fillStyle = '#fffbea';
    ctx.fillRect(-128,-64,256,128);
    ctx.fillStyle = '#ed9224';
    ctx.beginPath();
    ctx.arc(0,4,20,0,Math.PI*2);
    ctx.fill();
    ctx.fillStyle = '#14623b';
    ctx.textAlign = 'center';
    ctx.font = 'bold 20px Arial';
    ctx.fillText('FLORIDA',0,-36);
    ctx.font = 'bold 58px monospace';
    ctx.fillText(tag,0,25,226);
    ctx.font = 'bold 15px Arial';
    ctx.fillText('SUNSHINE STATE',0,51);
    ctx.restore();
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

// Build the three shared meshes for each silhouette once, never per parking space.
function buildModel(spec, close, moving = false) {
  const wheels = [], lamps = [];
  const { belt, height, tire, roof, glass, truck, coupe } = spec;
  const w = spec.width / 2, l = spec.length / 2, axle = spec.base / 2;
  const paint = [], trim = [], windows = [];
  function add(parts, geo, hex = 0xffffff, plate = false) {
    if (parts === trim) {
      const uv = geo.attributes.uv;
      if (!moving && !plate) uv.array.fill(-1);
      if (moving) {
        // Pick a stable atlas cell independent of the moving world position.
        const slot = fleet.indexOf(spec);
        for (let i = 0; i < uv.count; i++) {
          if (plate) uv.setXY(i, (uv.getX(i)*0.98 + slot + 0.01)/8, (uv.getY(i)*0.98 + 3.01)/8);
          else uv.setXY(i, 0.003, 0.997);
        }
      }
    }
    const color = new THREE.Color(hex);
    const rgb = new Float32Array(geo.attributes.position.count * 3);
    for (let i = 0; i < rgb.length; i += 3) color.toArray(rgb, i);
    geo.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
    parts.push(geo);
  }
  function box(parts, hex, x, y, z, width, h, depth, rx = 0, rz = 0) {
    const geo = new THREE.BoxGeometry(width, h, depth);
    geo.rotateX(rx).rotateZ(rz).translate(x, y, z);
    add(parts, geo, hex);
  }
  // Join matching cross sections. Duplicate corners at the glass and sill so
  // their highlights stay crisp, but smooth the longitudinal curves.
  function shell(parts, rings, hex) {
    const vertices = [], indices = [];
    for (let j = 0; j < rings[0].length; j++) {
      const next = (j + 1) % rings[0].length;
      for (let i = 0; i < rings.length; i++) {
        const k = vertices.length / 3;
        vertices.push(...rings[i][j], ...rings[i][next]);
        if (i) indices.push(k - 2, k - 1, k, k - 1, k + 1, k);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(vertices.length / 3 * 2), 2));
    add(parts, geo, hex);
  }

  const bottom = tire * 0.64;
  const sections = [-l, -l + 0.16, 0, l - 0.19, l];
  for (const z of [-axle, axle]) {
    const steps = close ? 12 : 3;
    sections.push(z-tire-0.085,z+tire+0.085);
    for (let i = 0; i <= steps; i++) sections.push(z + (tire + 0.044) * Math.cos(i * Math.PI / steps));
  }
  const endDrop = truck ? 0.05 : 0.135;
  const body = sections.sort((a,b) => a-b).map(z => {
    const edge = Math.max(0, 1 - (l - Math.abs(z)) / 0.35) ** 2;
    const x = w - edge * 0.125;
    const y = belt - Math.pow(Math.abs(z) / l, 5) * (z > 0 ? endDrop : 0.035);
    const dz = Math.abs(Math.abs(z) - axle);
    const arch = dz <= tire + 0.0441 ? tire + Math.sqrt(Math.max(0, (tire + 0.044) ** 2 - dz ** 2)) : bottom;
    const waist = y - 0.09;
    const rocker = arch + 0.14*(waist-arch);
    if (!close) return [[-x+0.035,arch,z],[x-0.035,arch,z],[x,y,z],[-x,y,z]];
    const top = [[x,y-0.09,z], [x-0.065,y,z], [0,y+0.022,z], [-x+0.065,y,z], [-x,y-0.09,z]];
    return [[-x+0.068,arch,z],[x-0.068,arch,z],[x-0.017,rocker,z],
      [x+0.01,waist-0.035,z], ...top, [-x-0.01,waist-0.035,z],[-x+0.017,rocker,z]];
  });
  shell(paint, body);
  // Inset dark wheel wells and a painted front and rear fascia.
  box(trim, black, 0, bottom + 0.18, 0, 2*w - 0.32, 0.36, 2*l - 0.18);
  for (const side of [-1, 1]) {
    const top = belt - (side > 0 ? endDrop : 0.035);
    box(paint, 0xffffff, 0, (top + bottom)/2, side*(l - 0.053), 2*w - 0.245, top-bottom, 0.11);
  }

  const sill = belt - 0.035, crown = height - 0.065;
  const low = w - 0.09, high = w - 0.235;
  const ring = (y, half, back, front) => [
    [-half, y, back], [-half, y, front], [half, y, front], [half, y, back],
  ];
  shell(windows, [ring(sill, low, ...glass), ring(crown, high, ...roof)]);
  shell(paint, [ring(crown - 0.012, high + 0.018, roof[0]-0.03, roof[1]+0.03),
    ring(height, high - 0.06, roof[0]+0.06, roof[1]-0.06)]);
  box(paint, 0xffffff, 0, height - 0.021, (roof[0]+roof[1])/2, 2*high-0.115, 0.044, roof[1]-roof[0]-0.115);

  for (const side of [-1, 1]) {
    for (const z of [-axle, axle]) {
      const start = trim.length;
      function wheel(radius, depth, offset, color) {
        const geo = new THREE.CylinderGeometry(radius, radius, depth, 24);
        geo.rotateZ(Math.PI/2).translate(side*(w + offset), tire, z);
        add(trim, geo, color);
      }
      if (!close) {
        const face = new THREE.CircleGeometry(tire, 10).rotateY(side*Math.PI/2);
        add(trim, face.translate(side*(w+0.01),tire,z), rubber);
        const hub = new THREE.CircleGeometry(tire*0.63, 8).rotateY(side*Math.PI/2);
        add(trim, hub.translate(side*(w+0.014),tire,z), chrome);
        continue;
      }
      wheel(tire, 0.228, -0.103, rubber);
      wheel(tire*0.69, 0.018, 0.012, chrome);
      wheel(tire*0.59, 0.019, 0.015, 0x30353a);
      wheel(tire*0.195, 0.025, 0.021, 0x90969d);
      for (let i = 0; i < (coupe ? 5 : 3); i++) {
        box(trim, chrome, side*(w+0.026), tire, z, 0.014, tire*1.24, coupe ? 0.031 : 0.053,
          i*Math.PI/(coupe ? 5 : 3));
      }
      if (moving) {
        // Both axles use the same wheel pair, rotating about its local X axis.
        const pieces = trim.splice(start);
        if (z > 0) for (const part of pieces) wheels.push(part.translate(0,-tire,-z));
      }
    }
    // Headlight lenses and rear clusters wrap around the bumper corners.
    const lampY = belt - endDrop - 0.094;
    box(trim, 0xb4c6d2, side*(w-0.347), lampY, l, 0.414, truck ? 0.19 : 0.116, 0.032);
    box(trim, 0xa80917, side*(w-0.32), belt-0.157, -l, 0.364, truck ? 0.23 : 0.135, 0.035);
    if (!close) continue;
    box(moving ? lamps : trim, 0xf6f9ff, side*(w-0.355), lampY+0.025, l+0.018, 0.367, 0.031, 0.012);
    box(trim, 0xff9928, side*(w-0.169), lampY, l+0.018, 0.045, 0.085, 0.012);
    box(moving ? lamps : trim, 0xff3844, side*(w-0.31), belt-0.14, -l-0.02, 0.32, 0.031, 0.012);
    box(trim, 0xaf1121, side*(w-0.102), belt-0.16, -l+0.096, 0.052, 0.106, 0.19, 0, 0);
    const rise = crown - sill;
    for (const i of [0, 1]) {
      const a = new THREE.Vector3(side*low, sill, glass[i]);
      const b = new THREE.Vector3(side*high, crown, roof[i]);
      const geo = new THREE.BoxGeometry(0.073, a.distanceTo(b)+0.045, i ? 0.085 : 0.146);
      geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0), b.clone().sub(a).normalize()));
      const mid = a.lerp(b,0.5);
      add(paint, geo.translate(mid.x,mid.y,mid.z));
    }
    const split = truck ? 0.15 : coupe ? -0.53 : -0.23;
    box(trim, black, side*(low+high)/2, (sill+crown)/2, split, 0.035, Math.hypot(rise,low-high), 0.085, 0, side*Math.atan2(low-high,rise));
    // Thin recessed door joints follow the rocker taper.
    const doorBottom = bottom + 0.091;
    const doorTop = belt - 0.104;
    const seamHeight = doorTop-doorBottom;
    if (!coupe) box(trim, 0x292e34, side*(w-0.003), (doorTop+doorBottom)/2, split,
      0.012, seamHeight, 0.012, 0, -side*Math.atan2(0.028,seamHeight));
    box(trim, rubber, side*(w-0.026), bottom+0.05, 0, 0.038, 0.06, 2*(axle-tire-0.07));
    box(trim, chrome, side*low, belt, (glass[0]+glass[1])/2, 0.025, 0.022, glass[1]-glass[0]);
    for (const handle of coupe ? [split+0.16] : [split+0.15, glass[0]+0.31]) {
      box(trim, chrome, side*(w-0.003), belt-0.128, handle, 0.039, 0.038, 0.165);
    }
    box(trim, black, side*(w-0.006), belt+0.052, glass[1]-0.22, 0.22, 0.044, 0.08);
    box(paint, 0xffffff, side*(w+0.11), belt+0.105, glass[1]-0.22, 0.21, 0.121, 0.135);
    box(trim, 0x627682, side*(w+0.11), belt+0.105, glass[1]-0.29, 0.18, 0.093, 0.009);
    if (spec.rails) box(trim, 0x454b51, side*(high-0.1), height+0.025, -0.61, 0.058, 0.057, 1.95);
  }
  if (truck) {
    box(trim, rubber, 0, belt+0.032, -1.69, 1.69, 0.04, 1.53);
    for (const s of [-1,1]) box(paint, 0xffffff, s*0.85, belt+0.037, -1.69, 0.09, 0.087, 1.57);
    if (close) for (let i = -5; i <= 5; i++) box(trim, 0x34363b, i*0.143, belt+0.057, -1.69, 0.036, 0.012, 1.46);
  }
  const grilleY = belt - endDrop - (truck ? 0.205 : 0.15);
  box(trim, black, 0, grilleY, l+0.01, 2*w-1.12, truck ? 0.35 : 0.21, 0.035);
  box(trim, rubber, 0, bottom+0.059, -l, 2*w-0.31, 0.11, 0.032);
  if (close) {
    for (let i = -1; i <= 1; i++) box(trim, 0x73777b, 0, grilleY+i*0.055, l+0.03, 2*w-1.15, 0.014, 0.008);
    box(trim, chrome, 0, grilleY, l+0.04, 0.091, 0.071, 0.02);
    box(trim, rubber, 0, bottom+0.098, l, 1.23, 0.119, 0.027);
    for (const side of [-1,1]) {
      box(trim, rubber, side*(w-0.29), bottom+0.136, l+0.013, 0.186, 0.12, 0.036);
      box(trim, chrome, side*(w-0.29), bottom+0.128, l+0.033, 0.125, 0.027, 0.014);
    }
    const plate = belt-0.265;
    box(trim, chrome, 0, plate+0.12, -l-0.015, 0.51, 0.022, 0.041);
    box(paint, 0xffffff, 0, bottom+0.17, -l-0.032, 2*w-0.33, 0.142, 0.107);
    for (const sign of [-1,1]) {
      box(trim, 0xb71520, sign*(w-0.31), bottom+0.155, -l-0.09, 0.126, 0.035, 0.015);
      if (coupe || sign === 1) {
        add(trim, new THREE.CylinderGeometry(0.054,0.054,0.11,12).rotateX(Math.PI/2)
          .translate(sign*(w-0.329),bottom+0.038,-l-0.048), chrome);
        add(trim, new THREE.CircleGeometry(0.042,12).rotateY(Math.PI)
          .translate(sign*(w-0.329),bottom+0.038,-l-0.105), black);
      }
    }
    box(trim, black, 0, plate, -l-0.01, 0.352, 0.188, 0.03);
    const tag = new THREE.PlaneGeometry(0.322,0.16).rotateY(Math.PI).translate(0,plate,-l-0.029);
    add(trim, tag, 0xffffff, true);
  }
  const groups = moving ? [paint, windows, trim, wheels, lamps] : [paint, windows, trim];
  return groups.map(parts => mergeGeometries(parts));
}

// Each repeat has two opposing bays and one driving aisle.
export function lotLayout(lot) {
  const r = rectTo3D(lot.rect);
  const across = lot.vertical ? r.d : r.w;
  const depth = lot.vertical ? r.w : r.d;
  const columns = Math.floor(across / 2.78);
  const aisles = Math.max(1, Math.floor(depth / 16.2));
  return { r, columns, aisles, pitch: across / columns, span: depth / aisles };
}

export function buildParkedCars(root, mobile, atlas, backgroundCars) {
  let seed = 42;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const cars = fleet.map(() => []);
  const points = [
    ...[...VEHICLE_SPAWNS, ...PICKUPS, ...NPC_SPAWNS].map(p => to3D(...p.pos)),
    ...TRIPS.flatMap(t => [to3D(...t.startPos), to3D(...t.goalPos)]),
  ];
  const circles = DYNAMIC_CIRCLE_COLLIDERS.map(c => ({ ...to3D(c.x,c.y), radius: c.r * WORLD_SCALE }));
  const boxes = DYNAMIC_RECT_COLLIDERS.map(rectTo3D);
  for (const lot of PARKING_LOTS) {
    const { r, columns, aisles, pitch, span } = lotLayout(lot);
    for (let row = 0; row < aisles; row++) {
      for (const facing of [-1, 1]) {
        // Leave the ends open for turns and vary how full each row feels.
        const occupancy = 0.48 + rand()*0.36;
        for (let i = 1; i < columns-1; i++) {
          if (rand() > occupancy) continue;
          const roll = rand();
          const index = roll < 0.34 ? 0 : roll < 0.53 ? 1 : roll < 0.83 ? 2 : roll < 0.91 ? 3 : 4;
          const spec = fleet[index];
          const u = (i + 0.5 - columns/2)*pitch + (rand()-0.5)*0.22;
          // Short rows need extra clearance for pickup bumpers and angled parking.
          const inset = Math.max(span/6, spec.length/2 + 0.22);
          const v = (row + 0.5 - aisles/2)*span - facing*(span/2-inset) + (rand()-0.5)*0.14;
          const x = r.x + (lot.vertical ? v : u);
          const z = r.z + (lot.vertical ? u : v);
          const w = lot.vertical ? spec.length : spec.width;
          const d = lot.vertical ? spec.width : spec.length;
          const overlaps = (p, dx, dz) => Math.abs(p.x-x) < w/2+dx && Math.abs(p.z-z) < d/2+dz;
          if (points.some(p => overlaps(p,2.5,2.5)) ||
              circles.some(p => overlaps(p,p.radius+0.35,p.radius+0.35)) ||
              boxes.some(p => overlaps(p,p.w/2+0.3,p.d/2+0.3))) continue;
          const noseOut = rand() < 0.27;
          const direction = noseOut ? facing : -facing;
          const yaw = (lot.vertical ? Math.PI/2 : 0) + (direction > 0 ? 0 : Math.PI) + (rand()-0.5)*0.055;
          const matrix = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, 0.068, z);
          const color = new THREE.Color(finishes[Math.floor(rand()*finishes.length)]);
          cars[index].push({ x, z, matrix, color });
          registerPropBox3D(x,z,w,d,spec.height + 0.068);
        }
      }
    }
  }

  // Scenery beyond the playable edge uses the same distance batches, without colliders.
  for (const {x, z, yaw} of backgroundCars) {
    const matrix = new THREE.Matrix4().makeRotationY(yaw).setPosition(x,0.05,z);
    const color = new THREE.Color(finishes[Math.floor(rand()*finishes.length)]);
    cars[Math.floor(rand()*fleet.length)].push({ x, z, matrix, color });
  }

  const materials = [
    new THREE.MeshStandardMaterial({ roughness: 0.29, metalness: 0.42, vertexColors: true }),
    new THREE.MeshStandardMaterial({ color: 0x24394a, roughness: 0.18, metalness: 0.46, vertexColors: true }),
    new THREE.MeshStandardMaterial({ map: atlas, roughness: 0.46, metalness: 0.21, vertexColors: true }),
  ];
  // Choose the plate from the parking position so it stays stable when
  // the instance buffer is repacked. Non-plate vertices sample white.
  materials[2].onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>', `
      #include <uv_vertex>
      vec2 slot = mod(floor(instanceMatrix[3].xz * mat2(3., 7., 5., 2.)), 8.);
      vMapUv = uv.x < 0.0 ? vec2(0.003,0.997) : (slot + uv * 0.98 + 0.01) / 8.0;
    `);
  };
  const batches = fleet.map((spec, i) => [false,true].map(close =>
    buildModel(spec,close).map((geometry,part) => {
      const mesh = new THREE.InstancedMesh(geometry, materials[part], cars[i].length);
      mesh.name = spec.name + (close ? ' near ' : ' distant ') + ['paint','glass','trim'][part];
      mesh.castShadow = part !== 2 || (close && !mobile);
      mesh.receiveShadow = true;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.count = 0;
      root.add(mesh);
      return mesh;
    })));

  // Refresh only after the player moves. Keep instance bounds in sync when
  // teleporting across campus or transitioning between levels of detail.
  let lastX = Infinity, lastZ = Infinity;
  const near = mobile ? 22 : 38;
  const far = mobile ? 118 : 235;
  function update(pos) {
    if (!pos || (pos.x-lastX)**2 + (pos.z-lastZ)**2 < 9) return;
    lastX = pos.x;
    lastZ = pos.z;
    cars.forEach((group,i) => {
      const levels = batches[i];
      for (const meshes of levels) for (const mesh of meshes) mesh.count = 0;
      for (const car of group) {
        const dist = (car.x-lastX)**2 + (car.z-lastZ)**2;
        if (dist > far*far) continue;
        const meshes = levels[dist < near*near ? 1 : 0];
        meshes[0].setColorAt(meshes[0].count, car.color);
        for (const mesh of meshes) mesh.setMatrixAt(mesh.count++, car.matrix);
      }
      for (const meshes of levels) for (const mesh of meshes) {
        mesh.visible = mesh.count > 0;
        if (!mesh.visible) continue;
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        mesh.computeBoundingSphere();
      }
    });
  }
  return update;
}

// Reuse each detailed body, axle and lens assembly across every lane.
export function trafficFactory(atlas, atmosphere, mobile) {
  const models = fleet.map(spec => buildModel(spec, true, true));
  const colors = finishes.map(color => new THREE.MeshStandardMaterial({
    color, roughness: 0.29, metalness: 0.42,
  }));
  const glass = new THREE.MeshStandardMaterial({ color: 0x24394a, roughness: 0.18, metalness: 0.46 });
  const trim = new THREE.MeshStandardMaterial({ map: atlas, roughness: 0.46, metalness: 0.21, vertexColors: true });
  const wheels = new THREE.MeshStandardMaterial({ roughness: 0.46, metalness: 0.21, vertexColors: true });
  const lights = new THREE.MeshStandardMaterial({ vertexColors: true, emissive: 0xffffff });
  lights.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>',
      'totalEmissiveRadiance *= vColor.rgb;');
  };
  atmosphere.registerLamp(lights);
  const sequence = [0,2,1,0,4,2,3,1,2,0,3,0,1,4,2];
  return id => {
    const index = sequence[id % sequence.length];
    const spec = fleet[index];
    const [body, panes, details, axle, lenses] = models[index];
    const mesh = new THREE.Group();
    mesh.name = 'Traffic ' + spec.name;
    function part(geo, mat, cast = false) {
      const child = new THREE.Mesh(geo, mat);
      child.castShadow = cast;
      child.receiveShadow = true;
      mesh.add(child);
      return child;
    }
    part(body, colors[(id*7 + Math.floor(id/3)) % colors.length], true);
    part(panes, glass, true);
    part(details, trim);
    part(lenses, lights);
    const front = part(axle, wheels, !mobile);
    const rear = part(axle, wheels, !mobile);
    front.position.set(0,spec.tire,spec.base/2);
    rear.position.set(0,spec.tire,-spec.base/2);
    const range = mobile ? 120 : 225;
    function advance(metres, focus) {
      front.rotation.x = rear.rotation.x = (front.rotation.x + metres/spec.tire) % (Math.PI*2);
      mesh.visible = !focus || mesh.position.distanceToSquared(focus) < range*range;
    }
    return { mesh, advance, length: spec.length + 0.16, width: spec.width + 0.19 };
  };
}
