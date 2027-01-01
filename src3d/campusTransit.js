// Real Miami Motion: Miami-Dade Transit Metrobus (Route 104 / 88) with authentic bus shelters,
// scheduled stops, disembarking commuting students, and campus perimeter loop traffic.
import * as THREE from 'three';
import {
  to3D, getBaseGroundHeight2D, registerPropBox3D, registerSlab3D,
} from './campusData.js';
import { buildCharacterMesh } from './playerAndVehicles.js';
import { campusCharacters } from './campusCharacters.js';

function makeTransitTex(w, h, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function buildBusMesh(atmosphere, routeNum, destination, isMobile) {
  const grp = new THREE.Group();
  const bodyW = 2.62, bodyH = 2.95, bodyL = 12.1;

  // Authentic Miami-Dade Transit livery texture: crisp white + royal-blue & emerald-green side ribbons!
  const liveryTex = makeTransitTex(1024, 256, (c, w, h) => {
    c.fillStyle = '#f4f6f8';
    c.fillRect(0, 0, w, h);
    // Signature Miami-Dade Transit lower royal-blue & bright green wave stripes
    c.fillStyle = '#0e4d92';
    c.fillRect(0, 174, w, 46);
    c.fillStyle = '#19a35b';
    c.fillRect(0, 152, w, 22);
    c.fillStyle = '#0c3566';
    c.fillRect(0, 220, w, 36);
    // Dark panoramic tinted side windows
    c.fillStyle = '#14202c';
    for (let i = 0; i < 6; i++) {
      c.fillRect(72 + i * 144, 34, 128, 96);
      c.fillStyle = 'rgba(186,230,253,0.16)';
      c.fillRect(76 + i * 144, 38, 120, 24);
      c.fillStyle = '#14202c';
    }
    // Crisp "MIAMI-DADE TRANSIT" side branding
    c.fillStyle = '#ffffff';
    c.font = '900 26px Arial';
    c.fillText('MIAMI-DADE TRANSIT', 94, 206);
    c.fillStyle = '#bae6fd';
    c.font = 'bold 20px Arial';
    c.fillText(`METROBUS · ROUTE ${routeNum}`, 640, 204);
  });

  const headsignTex = makeTransitTex(512, 96, (c, w, h) => {
    c.fillStyle = '#0b1016';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#fbbf24';
    c.font = '900 54px monospace';
    c.textAlign = 'left';
    c.fillText(routeNum, 20, 68);
    c.font = 'bold 34px monospace';
    c.fillText(destination, 142, 64, w - 160);
  });

  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45, metalness: 0.12 });
  const sideMat = new THREE.MeshStandardMaterial({ map: liveryTex, roughness: 0.38, metalness: 0.15 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x13202c, roughness: 0.14, metalness: 0.45 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1f242c, roughness: 0.72 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.9 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.35, metalness: 0.7 });

  const signMat = new THREE.MeshStandardMaterial({
    map: headsignTex,
    emissiveMap: headsignTex,
    emissive: new THREE.Color(0xffb703),
    emissiveIntensity: 0.95,
    roughness: 0.3,
  });
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xfff8dc, emissive: new THREE.Color(0xfff1b8), emissiveIntensity: 0.4, roughness: 0.2,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b, emissive: new THREE.Color(0xef4444), emissiveIntensity: 0.35, roughness: 0.25,
  });
  const doorGlowMat = new THREE.MeshStandardMaterial({
    color: 0xffe8b6, emissive: new THREE.Color(0xfbbf24), emissiveIntensity: 0.0, roughness: 0.4,
  });
  if (atmosphere) {
    atmosphere.registerLamp(headMat);
    atmosphere.registerLamp(tailMat);
  }

  // Main bus shell (+Z is forward)
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(bodyW, bodyH, bodyL),
    [sideMat, sideMat, whiteMat, darkMat, whiteMat, whiteMat]
  );
  body.position.y = bodyH * 0.5 + 0.42;
  body.castShadow = !isMobile;
  body.receiveShadow = true;
  grp.add(body);

  // Panoramic front windshield + amber LED destination sign + front bumper
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(bodyW - 0.16, 1.38, 0.12), glassMat);
  windshield.position.set(0, 1.92, bodyL * 0.5 + 0.02);
  const headsign = new THREE.Mesh(new THREE.BoxGeometry(bodyW - 0.34, 0.38, 0.12), signMat);
  headsign.position.set(0, 2.92, bodyL * 0.5 + 0.03);
  const frontStripe = new THREE.Mesh(new THREE.BoxGeometry(bodyW + 0.02, 0.42, 0.1), new THREE.MeshStandardMaterial({ color: 0x0e4d92, roughness: 0.45 }));
  frontStripe.position.set(0, 0.88, bodyL * 0.5 + 0.02);
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(bodyW + 0.08, 0.28, 0.22), darkMat);
  frontBumper.position.set(0, 0.52, bodyL * 0.5 + 0.06);
  const rearBumper = frontBumper.clone();
  rearBumper.position.z = -bodyL * 0.5 - 0.06;
  grp.add(windshield, headsign, frontStripe, frontBumper, rearBumper);

  // Roof HVAC unit & transit number pod
  const hvac = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.28, 4.4), whiteMat);
  hvac.position.set(0, bodyH + 0.54, -0.6);
  grp.add(hvac);

  // Illuminated boarding doorway panel on curbside (-X right side when facing +Z)
  const doorStrip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.1, 1.15), doorGlowMat);
  doorStrip.position.set(-bodyW * 0.5 - 0.01, 1.55, 3.85);
  grp.add(doorStrip);

  // Headlights & Taillights
  for (const sx of [-0.92, 0.92]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.08), headMat);
    hl.position.set(sx, 0.88, bodyL * 0.5 + 0.06);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.24, 0.08), tailMat);
    tl.position.set(sx, 1.04, -bodyL * 0.5 - 0.04);
    grp.add(hl, tl);
  }

  // 4 Spinning Heavy-Duty Transit Wheels
  const wheels = [];
  const wheelGeo = new THREE.CylinderGeometry(0.52, 0.52, 0.34, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.37, 10);
  hubGeo.rotateZ(Math.PI / 2);
  for (const wz of [3.55, -3.55]) {
    for (const wx of [-bodyW * 0.5 + 0.06, bodyW * 0.5 - 0.06]) {
      const wg = new THREE.Group();
      wg.position.set(wx, 0.52, wz);
      wg.add(new THREE.Mesh(wheelGeo, tireMat), new THREE.Mesh(hubGeo, rimMat));
      grp.add(wg);
      wheels.push(wg);
    }
  }

  grp.userData = { wheels, doorGlowMat, headMat, tailMat };
  return grp;
}

function buildBusShelter(root, x3d, z3d, yaw, routeLabel, stopTitle, atmosphere) {
  const grp = new THREE.Group();
  grp.position.set(x3d, 0.1, z3d);
  grp.rotation.y = yaw;

  const frameMat = new THREE.MeshStandardMaterial({ color: 0x0e4d92, roughness: 0.42, metalness: 0.45 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.55, metalness: 0.15 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.28, roughness: 0.15 });
  const benchMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.52, metalness: 0.5 });

  // Clean Miami-Dade Transit shelter canopy + rear glass windbreak + bench + route pole
  const roof = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.14, 1.85), roofMat);
  roof.position.set(0, 2.68, 0);
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(4.46, 0.22, 1.9), frameMat);
  fascia.position.set(0, 2.72, 0);
  grp.add(roof, fascia);

  for (const sx of [-1.95, 1.95]) {
    for (const sz of [-0.72, 0.72]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 2.68, 0.11), frameMat);
      post.position.set(sx, 1.34, sz);
      grp.add(post);
    }
  }
  const backGlass = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.15, 0.06), glassMat);
  backGlass.position.set(0, 1.38, -0.72);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.09, 0.52), benchMat);
  seat.position.set(0, 0.48, -0.35);
  grp.add(backGlass, seat);

  // Iconic Miami-Dade Transit Bus Stop sign pole beside shelter!
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 3.05, 8), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.35 }));
  pole.position.set(2.65, 1.52, 0.55);
  const signTex = makeTransitTex(256, 320, (c, w, h) => {
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#0e4d92'; c.fillRect(0, 0, w, 92);
    c.fillStyle = '#19a35b'; c.fillRect(0, 92, w, 24);
    c.fillStyle = '#ffffff'; c.font = '900 34px Arial'; c.textAlign = 'center';
    c.fillText('METROBUS', w / 2, 58);
    c.fillStyle = '#0f172a'; c.font = '900 72px Arial';
    c.fillText(routeLabel, w / 2, 204);
    c.fillStyle = '#334155'; c.font = 'bold 24px Arial';
    c.fillText(stopTitle, w / 2, 268, w - 24);
  });
  const signMat = new THREE.MeshStandardMaterial({
    map: signTex, emissiveMap: signTex, emissive: new THREE.Color(0xffffff), emissiveIntensity: 0.22, roughness: 0.45,
  });
  if (atmosphere) atmosphere.registerLamp(signMat);
  const signPlate = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.78, 0.06), signMat);
  signPlate.position.set(2.65, 2.75, 0.55);
  grp.add(pole, signPlate);

  root.add(grp);
  registerPropBox3D(x3d, z3d, Math.abs(Math.sin(yaw)) > 0.5 ? 1.85 : 4.4, Math.abs(Math.sin(yaw)) > 0.5 ? 4.4 : 1.85, 0.55);
  registerSlab3D(x3d, z3d, 4.46, 1.92, 2.58, 2.86, yaw, false);
}

function buildPolylinePath(points2D) {
  const pts3D = points2D.map(([x, y]) => to3D(x, y, 0.05));
  const segs = [];
  let total = 0;
  for (let i = 0; i < pts3D.length - 1; i++) {
    const a = pts3D[i], b = pts3D[i + 1];
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    if (len < 0.05) continue;
    segs.push({ a, b, len, start: total, heading: Math.atan2(b.x - a.x, b.z - a.z) });
    total += len;
  }
  return {
    segs,
    total,
    sample(dist) {
      const d = ((dist % total) + total) % total;
      for (let i = 0; i < segs.length; i++) {
        const s = segs[i];
        if (d <= s.start + s.len || i === segs.length - 1) {
          const u = Math.max(0, Math.min(1, (d - s.start) / s.len));
          return {
            x: s.a.x + (s.b.x - s.a.x) * u,
            z: s.a.z + (s.b.z - s.a.z) * u,
            heading: s.heading,
          };
        }
      }
      return { x: segs[0].a.x, z: segs[0].a.z, heading: segs[0].heading };
    },
  };
}

export class CampusTransitSystem {
  constructor(root, atmosphere, makeCar, { isMobile = false } = {}) {
    this.root = root;
    this.atmosphere = atmosphere;
    this.isMobile = isMobile;
    this.buses = [];
    this.riders = [];
    this.loopCars = [];

    this._buildSheltersAndBuses();
    this._buildPerimeterCommuterLoop(makeCar);
  }

  _buildSheltersAndBuses() {
    // 1. SW 104th St Main Entrance Metrobus Shelter (Route 104 — iconic Kendall bus stop!)
    const mainStop3D = to3D(1408, 1814, 0);
    buildBusShelter(this.root, mainStop3D.x, mainStop3D.z, 0, '104', 'MDC KENDALL', this.atmosphere);

    // 2. Building M West / Poinciana Drive Bus Stop Shelter (Route 88 Shuttle!)
    const bldgMStop3D = to3D(612, 1360, 0);
    buildBusShelter(this.root, bldgMStop3D.x, bldgMStop3D.z, 0, '88', 'BLDG M STOP', this.atmosphere);

    // Bus #1: Route 104 cruising Westbound along SW 104th St & stopping at Main Entrance!
    const route104 = buildPolylinePath([
      [2550, 1838],
      [1408, 1838],
      [-150, 1838],
    ]);
    const stop104Dist = Math.hypot(to3D(2550, 1838).x - to3D(1408, 1838).x, 0);
    const bus1Mesh = buildBusMesh(this.atmosphere, '104', 'MDC KENDALL', this.isMobile);
    this.root.add(bus1Mesh);
    this.buses.push({
      mesh: bus1Mesh,
      route: route104,
      dist: Math.max(0, stop104Dist - 55), // Arrives at Main Entrance quickly so players see it within seconds!
      maxSpeed: 13.5,
      speed: 11.0,
      stopDist: stop104Dist,
      dwellTimer: 0,
      stopCooldown: 0,
      riderSpawn: to3D(1408, 1824, 0),
      riderGoal: to3D(1505, 1520, 0), // Walk up Main Entrance Blvd toward Fred Shaw Plaza!
      stopName: 'Main Entrance',
    });

    // Bus #2: Route 88 Campus Loop cruising East on Poinciana Dr -> stopping outside Building M!
    const route88 = buildPolylinePath([
      [188, 1790],
      [188, 1380],
      [620, 1380],
      [188, 1380],
      [188, 940],
      [265, 760],
      [385, 520],
      [430, 295],
      [520, 206],
      [1140, 202],
      [1640, 188],
      [1985, 145],
      [2165, 178],
      [2238, 285],
      [2238, 1844],
      [188, 1844],
      [188, 1790],
    ]);
    // Compute distance along route88 to Building M stop (segment 1 -> 2 end at [620, 1380])
    const stop88Dist = route88.segs[0].len + route88.segs[1].len;
    const bus2Mesh = buildBusMesh(this.atmosphere, '88', 'KENDALL LOOP', this.isMobile);
    this.root.add(bus2Mesh);
    this.buses.push({
      mesh: bus2Mesh,
      route: route88,
      dist: Math.max(0, stop88Dist - 36),
      maxSpeed: 10.5,
      speed: 8.5,
      stopDist: stop88Dist,
      dwellTimer: 0,
      stopCooldown: 0,
      riderSpawn: to3D(628, 1370, 0),
      riderGoal: to3D(724, 1390, 0), // Walk into Building M's south piloti colonnade!
      stopName: 'Building M',
    });
  }

  _buildPerimeterCommuterLoop(makeCar) {
    if (!makeCar) return;
    // Complete real MDC Kendall Campus Perimeter Road Loop (SW 104th -> West Perimeter -> North Perimeter -> East Perimeter!)
    const loop = buildPolylinePath([
      [2232, 1840],
      [194, 1840],
      [194, 940],
      [270, 760],
      [390, 520],
      [435, 298],
      [524, 212],
      [1140, 208],
      [1640, 194],
      [1985, 152],
      [2160, 184],
      [2232, 288],
      [2232, 1840],
    ]);
    const carCount = this.isMobile ? 4 : 7;
    for (let i = 0; i < carCount; i++) {
      const car = makeCar(40 + i);
      const dist = (i / carCount) * loop.total;
      const sample = loop.sample(dist);
      car.mesh.position.set(sample.x, 0.05, sample.z);
      car.mesh.rotation.y = sample.heading;
      this.root.add(car.mesh);
      this.loopCars.push({
        car,
        loop,
        dist,
        speed: 9.5 + (i % 3) * 1.4,
      });
    }
  }

  _spawnDisembarkingRiders(bus) {
    // Keep total active bus-rider walkers capped cleanly for crisp performance
    if (this.riders.length >= 6) return;
    const count = this.isMobile ? 1 : 2;
    const shirts = [0x1d4ed8, 0x0f766e, 0xd97706, 0xbe185d, 0x4338ca];
    const skins = [0xdca77e, 0x9b6644, 0xf1c29b, 0x71472c];
    for (let i = 0; i < count; i++) {
      const idx = this.riders.length + i;
      const shirtColor = shirts[idx % shirts.length];
      let skinned = null;
      let mesh = null;
      if (campusCharacters.ready) {
        skinned = campusCharacters.createCharacter({
          name: `Commuter ${idx + 1}`,
          archetype: idx % 2 === 0 ? 'female' : 'male',
          shirtColor,
          withBackpack: true,
          defaultAnim: 'walk',
          phaseOffset: (idx * 0.37) % 1,
        });
      }
      if (skinned) {
        mesh = skinned.group;
      } else {
        mesh = buildCharacterMesh({
          shirtColor,
          skinColor: skins[idx % skins.length],
          hairColor: 0x1f1916,
          pantsColor: 0x1e293b,
          backpackColor: 0x334155,
        });
      }
      const ox = (i - 0.5) * 1.2;
      const start = new THREE.Vector3(bus.riderSpawn.x + ox, 0.1, bus.riderSpawn.z + i * 0.6);
      const goal = new THREE.Vector3(bus.riderGoal.x + ox * 1.8, 0.1, bus.riderGoal.z + (i - 0.5) * 2.2);
      mesh.position.copy(start);
      this.root.add(mesh);
      this.riders.push({
        mesh,
        skinned,
        pos: start,
        goal,
        speed: 1.65 + (i % 2) * 0.25,
        phase: idx * 1.3,
        life: 0,
      });
    }
  }

  update(dt, elapsed, playerPos3D, nightFactor = 0) {
    // 1. Update Miami-Dade Transit Metrobuses (fewer buses late at night, gentle arrival & boarding!)
    for (let bi = 0; bi < this.buses.length; bi++) {
      const b = this.buses[bi];
      const cur = b.route.sample(b.dist);

      // Polite safety yield if the player stands right in front of the bus
      let playerAhead = false;
      if (playerPos3D) {
        const dx = playerPos3D.x - cur.x;
        const dz = playerPos3D.z - cur.z;
        const d = Math.hypot(dx, dz);
        if (d < 13.5) {
          const fwdDot = (dx * Math.sin(cur.heading) + dz * Math.cos(cur.heading)) / Math.max(0.01, d);
          if (fwdDot > 0.55) playerAhead = true;
        }
      }

      if (b.stopCooldown > 0) b.stopCooldown -= dt;

      // Distance remaining to scheduled bus stop
      let toStop = b.stopDist - (b.dist % b.route.total);
      if (toStop < -b.route.total * 0.5) toStop += b.route.total;

      let targetSpeed = b.maxSpeed * (nightFactor > 0.6 ? 0.78 : 1.0);
      if (playerAhead) {
        targetSpeed = 0;
      } else if (b.dwellTimer > 0) {
        targetSpeed = 0;
        b.dwellTimer -= dt;
        if (b.dwellTimer <= 0) b.stopCooldown = 28;
      } else if (b.stopCooldown <= 0 && toStop > 0 && toStop < 26) {
        targetSpeed = Math.max(1.2, (toStop / 26) * b.maxSpeed);
        if (toStop < 1.35) {
          b.dwellTimer = 8.5;
          targetSpeed = 0;
          if (nightFactor < 0.72) this._spawnDisembarkingRiders(b);
        }
      }

      b.speed += (targetSpeed - b.speed) * Math.min(1, dt * 3.2);
      b.dist = (b.dist + b.speed * dt) % b.route.total;

      const sample = b.route.sample(b.dist);
      b.mesh.position.set(sample.x, 0.05, sample.z);
      // Smoothly turn bus heading around corners
      let dh = sample.heading - b.mesh.rotation.y;
      while (dh > Math.PI) dh -= Math.PI * 2;
      while (dh < -Math.PI) dh += Math.PI * 2;
      b.mesh.rotation.y += dh * Math.min(1, dt * 6.5);

      const ud = b.mesh.userData;
      for (const w of ud.wheels) w.rotation.x += (b.speed * dt) / 0.52;
      ud.doorGlowMat.emissiveIntensity = b.dwellTimer > 0 ? 1.15 : 0.0;
    }

    // 2. Update Disembarking Commuting Students Walking Toward Campus
    for (let i = this.riders.length - 1; i >= 0; i--) {
      const r = this.riders[i];
      r.life += dt;
      const dx = r.goal.x - r.pos.x;
      const dz = r.goal.z - r.pos.z;
      const d = Math.hypot(dx, dz);
      if (d < 1.4 || r.life > 55) {
        this.root.remove(r.mesh);
        this.riders.splice(i, 1);
        continue;
      }
      r.pos.x += (dx / d) * r.speed * dt;
      r.pos.z += (dz / d) * r.speed * dt;
      const heading = Math.atan2(dx, dz);
      const p2x = r.pos.x / 0.42 + 1200;
      const p2y = r.pos.z / 0.465 + 960;
      r.pos.y = getBaseGroundHeight2D(p2x, p2y);
      r.mesh.position.copy(r.pos);
      r.mesh.rotation.y = heading;

      if (r.skinned) {
        const distCam = playerPos3D ? r.pos.distanceTo(playerPos3D) : 25;
        r.skinned.controller.play('walk', { fadeDuration: 0.2 });
        r.skinned.controller.update(dt, distCam);
      } else if (r.mesh.userData?.leftLeg) {
        const sw = Math.sin(elapsed * 6.2 + r.phase) * 0.52;
        r.mesh.userData.leftLeg.rotation.x = sw;
        r.mesh.userData.rightLeg.rotation.x = -sw;
        r.mesh.userData.leftArm.rotation.x = -sw * 0.6;
        r.mesh.userData.rightArm.rotation.x = sw * 0.6;
      }
    }

    // 3. Update Campus Perimeter Loop Commuter Cars
    for (const lc of this.loopCars) {
      const cur = lc.loop.sample(lc.dist);
      let spd = lc.speed * (nightFactor > 0.65 ? 0.8 : 1.0);
      if (playerPos3D) {
        const dx = playerPos3D.x - cur.x, dz = playerPos3D.z - cur.z;
        const d = Math.hypot(dx, dz);
        if (d < 9.5) spd *= 0.15;
      }
      lc.dist = (lc.dist + spd * dt) % lc.loop.total;
      const s = lc.loop.sample(lc.dist);
      lc.car.mesh.position.set(s.x, 0.05, s.z);
      let dh = s.heading - lc.car.mesh.rotation.y;
      while (dh > Math.PI) dh -= Math.PI * 2;
      while (dh < -Math.PI) dh += Math.PI * 2;
      lc.car.mesh.rotation.y += dh * Math.min(1, dt * 7);
      lc.car.advance(dt * spd, playerPos3D);
    }
  }
}
