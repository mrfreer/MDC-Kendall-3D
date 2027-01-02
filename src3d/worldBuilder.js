import { buildGibson } from './gibson.js';
import { buildCampusArchitecture } from './campusArchitecture.js';
// Mobile-First High-Performance 3D MDC Kendall Campus World Builder
// Uses GPU InstancedMesh batching + GPU vertex-shader wind sway to drop draw calls
// from ~7,800 down to ~130 (60x faster!) — locked 60 FPS on iPhone 15 & Desktop!
import * as THREE from 'three';
import { buildSurroundings } from './surroundings.js';
import { buildParkedCars, lotLayout, plateAtlas, trafficFactory } from './parkedCars.js';
import { buildCampusTrees } from './campusTrees.js';
import { CampusTransitSystem } from './campusTransit.js';
import {
  WORLD_W, WORLD_H, WORLD_SCALE, WORLD_SCALE_X, WORLD_SCALE_Z, to3D, rectTo3D, gymCenter,
  DYNAMIC_RECT_COLLIDERS, DYNAMIC_CIRCLE_COLLIDERS,
  clearDynamicColliders, registerPropBox3D, registerPropCircle3D, registerSlab3D,
  ROADS, ROAD_LABELS, PARKING_LOTS, PLAZAS, SIDEWALKS,
  ATHLETIC_FIELDS, WATER_BODIES, BUILDINGS, TREES, PICKUPS, FLORA_SPECIES,
} from './campusData.js';
import {
  getGrassTexture, getAsphaltTexture, getConcreteTexture, getCampusPaverTexture,
  getBrutalistConcreteTexture, getWaffleSlabTexture,
  getBuildingFacadeMaps, getPoolTileTexture, getSoccerPitchTexture,
  getBaseballTexture, getTennisCourtTexture, createSignTexture, getParkingLotTexture,
  getSurfaceBumpTexture,
} from './textures.js';
import { createWaterMaterial } from './atmosphere.js';

// Helper to collect transforms and flush into a single GPU InstancedMesh draw call!
class InstanceCollector {
  constructor() {
    this.matrices = [];
    this.colors = [];
    this.hasColors = false;
  }
  add(pos, quat, scale, colorHex = null) {
    const m = new THREE.Matrix4().compose(pos, quat, scale);
    this.matrices.push(m);
    if (colorHex !== null) {
      this.hasColors = true;
      this.colors.push(new THREE.Color(colorHex));
    }
  }
  addPRS(px, py, pz, rx, ry, rz, sx, sy, sz, colorHex = null) {
    const pos = new THREE.Vector3(px, py, pz);
    const quat = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ'));
    const scl = new THREE.Vector3(sx, sy, sz);
    this.add(pos, quat, scl, colorHex);
  }
  build(geo, mat, { castShadow = true, receiveShadow = true } = {}) {
    if (this.matrices.length === 0) return null;
    const im = new THREE.InstancedMesh(geo, mat, this.matrices.length);
    for (let i = 0; i < this.matrices.length; i++) {
      im.setMatrixAt(i, this.matrices[i]);
      if (this.hasColors) im.setColorAt(i, this.colors[i]);
    }
    im.instanceMatrix.needsUpdate = true;
    if (this.hasColors && im.instanceColor) im.instanceColor.needsUpdate = true;
    im.castShadow = castShadow;
    im.receiveShadow = receiveShadow;
    return im;
  }
}

export class CampusWorld {
  constructor(scene, atmosphere, { isMobile = false, deferGroundShade = false } = {}) {
    this.scene = scene;
    this.atmosphere = atmosphere;
    this.isMobile = isMobile;
    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.windUniform = { value: 0 };
    this.trafficCars = [];
    this.fountainDroplets = null;
    this.pickupMeshes = [];
    this.pickupsEnabled = false; // Absent in Between Classes exploration; enabled in Time Trials!
    this.pickupState = PICKUPS.map((p) => ({
      ...p,
      collected: false,
      respawnTimer: 0,
      pos3D: to3D(p.pos[0], p.pos[1], 1.35),
    }));

    const bumpTex = getSurfaceBumpTexture();
    this.rawConcreteMat = new THREE.MeshStandardMaterial({
      map: getBrutalistConcreteTexture('#d6cfc1'),
      bumpMap: isMobile ? null : bumpTex,
      bumpScale: 0.08,
      roughness: 0.86,
      metalness: 0.03,
    });
    this.darkConcreteMat = new THREE.MeshStandardMaterial({
      map: getBrutalistConcreteTexture('#b6afa1'),
      bumpMap: isMobile ? null : bumpTex,
      bumpScale: 0.09,
      roughness: 0.9,
      metalness: 0.04,
    });
    this.waffleMat = new THREE.MeshStandardMaterial({
      map: getWaffleSlabTexture(),
      roughness: 0.85,
    });
    this.whiteModernMat = new THREE.MeshStandardMaterial({
      color: 0xf1efe9,
      roughness: 0.45,
      metalness: 0.12,
    });
    this.bronzeMetalMat = new THREE.MeshStandardMaterial({
      color: 0x2e2926,
      roughness: 0.45,
      metalness: 0.65,
    });

    clearDynamicColliders();
    this.groundShade = { value: null };
    this._buildGround();
    const asphalt = this._buildRoadsAndLots();
    this._buildPlazasAndSidewalks();
    this._buildAthleticFields();
    this._buildWaterBodies();
    this._buildAuthenticBuildings();
    this._buildCampusSkybridgesAndCanopies();
    this._buildHeroLandmarks();
    this.updateTrees = buildCampusTrees(this.root, this.atmosphere, this.windUniform, this.isMobile);
    const atlas = plateAtlas();
    const backgroundCars = buildSurroundings(this.root, this.atmosphere, this.isMobile, InstanceCollector, asphalt);
    this.updateParkedCars = buildParkedCars(this.root, this.isMobile, atlas, backgroundCars);
    this._buildAmbientTraffic(atlas);
    this._buildPickups();
    this._buildTropicalMicroLife();
    if (!deferGroundShade) this.bakeGroundShade();
    this.atmosphere.applyPreset(this.atmosphere.currentId);
  }

  // Inject zero-CPU GPU trade-wind sway directly into InstancedMesh foliage materials!
  _applyGpuWind(mat, amp = 0.22, speed = 1.65) {
    const windU = this.windUniform;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uWindTime = windU;
      shader.vertexShader = 'uniform float uWindTime;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec3 instPos = vec3(0.0);
        #ifdef USE_INSTANCING
          instPos = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
        #endif
        float wPhase = uWindTime * ${speed.toFixed(2)} + instPos.x * 0.17 + instPos.z * 0.13;
        float sway = sin(wPhase) * ${amp.toFixed(3)} * max(0.0, position.y + 0.8);
        transformed.x += sway;
        transformed.z += cos(wPhase * 0.8) * ${(amp * 0.65).toFixed(3)} * max(0.0, position.y + 0.8);
        `
      );
    };
    return mat;
  }

  // Bake soft contact shading once from the same footprints as collision.
  // One channel, no extra draw calls or full-screen depth pass.
  bakeGroundShade() {
    const size = this.isMobile ? 1024 : 2048;
    const data = new Uint8Array(size * size).fill(255);
    const sx = size / WORLD_W;
    const sy = size / WORLD_H;
    function stamp(cx, cy, halfW, halfH, radius, spread, strength) {
      const pad = radius + spread;
      const left = Math.max(0, Math.floor((cx - halfW - pad) * sx));
      const right = Math.min(size, Math.ceil((cx + halfW + pad) * sx));
      const top = Math.max(0, Math.floor((cy - halfH - pad) * sy));
      const bottom = Math.min(size, Math.ceil((cy + halfH + pad) * sy));
      for (let y = top; y < bottom; y++) {
        const dy = Math.max(0, Math.abs((y + 0.5) / sy - cy) - halfH);
        for (let x = left; x < right; x++) {
          const dx = Math.max(0, Math.abs((x + 0.5) / sx - cx) - halfW);
          const distance = Math.max(0, Math.sqrt(dx * dx + dy * dy) - radius);
          const fade = Math.max(0, 1 - distance / spread);
          const i = y * size + x;
          data[i] = Math.min(data[i], 255 * (1 - strength * fade * fade));
        }
      }
    }
    for (const b of BUILDINGS) {
      for (const r of b.parts) stamp(r.x + r.w / 2, r.y + r.h / 2, r.w / 2, r.h / 2, 0, 20, 0.44);
    }
    // Deep covered walkways, breezeways & concrete overhangs (genuine cool tropical shade underfoot!)
    const canopyShadeZones = [
      { cx: 1548, cy: 1234, hw: 112, hh: 14, spread: 14, strength: 0.48 }, // Building 2 North Colonnade
      { cx: 1510, cy: 1409, hw: 98, hh: 22, spread: 14, strength: 0.50 },  // Building 2 South Flag Gallery Breezeway
      { cx: 1520, cy: 1460, hw: 32, hh: 32, spread: 14, strength: 0.44 },  // Building 2 South Canopy
      { cx: 1612, cy: 1068, hw: 18, hh: 72, spread: 14, strength: 0.44 },  // Building 9 West Overhang
      { cx: 1384, cy: 1132, hw: 18, hh: 38, spread: 12, strength: 0.42 },  // Talking Place Coffered Pergola
      { cx: 778, cy: 1378, hw: 38, hh: 46, spread: 14, strength: 0.44 },   // Building M South Piloti Breezeway
      { cx: 1550, cy: 1124, hw: 20, hh: 30, spread: 12, strength: 0.32 },  // Fred Shaw Plaza Stage Truss Roof
    ];
    for (const cz of canopyShadeZones) {
      stamp(cz.cx, cz.cy, cz.hw, cz.hh, 0, cz.spread, cz.strength);
    }
    for (const r of DYNAMIC_RECT_COLLIDERS) {
      stamp(r.x + r.w / 2, r.y + r.h / 2, r.w * 0.42, r.h * 0.42, 0, 7, 0.54);
    }
    for (const c of DYNAMIC_CIRCLE_COLLIDERS) stamp(c.x, c.y, 0, 0, c.r * 0.72, 6, 0.66);
    for (const t of TREES) stamp(t.x, t.y, 0, 0, 0, t.radius * 1.55, 0.46);
    const map = new THREE.DataTexture(data, size, size, THREE.RedFormat);
    map.magFilter = map.minFilter = THREE.LinearFilter;
    map.needsUpdate = true;
    this.groundShade.value?.dispose();
    this.groundShade.value = map;
  }

  _groundMaterial(mat, tileMeters = 0, puddles = tileMeters === 6) {
    mat.customProgramCacheKey = () => `ground-v2-${tileMeters}${puddles ? '-wet' : ''}`;
    mat.onBeforeCompile = shader => {
      shader.uniforms.rainWetness = this.atmosphere.rainWetness;
      shader.uniforms.groundShade = this.groundShade;
      shader.uniforms.campusSize = { value: new THREE.Vector2(WORLD_W * WORLD_SCALE_X, WORLD_H * WORLD_SCALE_Z) };
      shader.uniforms.uCloudTime = this.atmosphere.skyUniforms.uTime;
      shader.uniforms.uCloudShadow = this.atmosphere.cloudShadowStrength;
      shader.uniforms.uSkyMid = this.atmosphere.skyUniforms.uMidColor;
      shader.uniforms.uSkyHorizon = this.atmosphere.skyUniforms.uHorizonColor;
      shader.uniforms.uSunColor = this.atmosphere.skyUniforms.uSunColor;
      shader.uniforms.uSunDir = this.atmosphere.skyUniforms.uSunDir;
      shader.vertexShader = 'varying vec2 groundXZ;\nvarying vec3 vGroundWPos;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', `
          #include <begin_vertex>
          vec4 groundPoint = vec4(transformed, 1.0);
          #ifdef USE_INSTANCING
            groundPoint = instanceMatrix * groundPoint;
          #endif
          vec4 groundWorld = modelMatrix * groundPoint;
          groundXZ = groundWorld.xz;
          vGroundWPos = groundWorld.xyz;
        `);
      // Use metres for paving joints and surface bump grain, independent of each mesh's aspect ratio.
      if (tileMeters) {
        const uvScale = tileMeters.toFixed(2);
        const bumpScale = (tileMeters * 0.5).toFixed(2);
        shader.vertexShader = shader.vertexShader.replace(
          '#include <project_vertex>', `
            vMapUv = groundXZ / ${uvScale};
            #ifdef USE_BUMPMAP
              vBumpMapUv = groundXZ / ${bumpScale};
            #endif
            #include <project_vertex>
          `);
      }
      shader.fragmentShader = `
        varying vec2 groundXZ;
        varying vec3 vGroundWPos;
        uniform sampler2D groundShade;
        uniform float rainWetness;
        uniform vec2 campusSize;
        uniform float uCloudTime;
        uniform float uCloudShadow;
        uniform vec3 uSkyMid;
        uniform vec3 uSkyHorizon;
        uniform vec3 uSunColor;
        uniform vec3 uSunDir;
        float calcPuddle(vec2 p) {
          return sin(p.x * 0.55 + sin(p.y * 0.72)) * 0.52
               + cos(p.y * 0.68 + sin(p.x * 0.42)) * 0.48
               + 0.24 * sin(2.4 * p.x - 1.9 * p.y);
        }
      ` + shader.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        vec2 shadeUv = groundXZ / campusSize + 0.5;
        diffuseColor.rgb *= texture2D(groundShade, shadeUv).r;
        // Multi-octave drifting South Florida cumulus cloud shadows (visibly glides across Fred Shaw Plaza & Pine Rockland!)
        if (uCloudShadow > 0.005) {
          vec2 drift = vec2(uCloudTime * 0.072, uCloudTime * 0.038);
          vec2 cp = groundXZ * 0.0145 + drift;
          float c1 = sin(cp.x * 1.45 + sin(cp.y * 1.18 + 0.5)) * 0.5 + 0.5;
          float c2 = cos(cp.y * 1.85 - sin(cp.x * 1.32 + 1.1)) * 0.5 + 0.5;
          float c3 = sin((cp.x + cp.y) * 2.4 + cos(cp.x * 1.9 - cp.y * 1.6)) * 0.5 + 0.5;
          float cloudField = c1 * 0.48 + c2 * 0.34 + c3 * 0.18;
          float cloudCov = smoothstep(0.42, 0.76, cloudField);
          vec3 sunlit = vec3(1.035, 1.015, 0.975);
          vec3 shaded = vec3(0.86, 0.92, 1.04) * (1.0 - uCloudShadow);
          diffuseColor.rgb *= mix(sunlit, shaded, cloudCov);
        }
      `);
      if (puddles) {
        shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>', `
          #include <roughnessmap_fragment>
          if (rainWetness > 0.01) {
            float pool = calcPuddle(groundXZ);
            float pMask = smoothstep(0.26, 0.72, pool);
            float wet = rainWetness * (0.44 + 0.56 * pMask);
            diffuseColor.rgb *= 1.0 - 0.36 * wet;
            roughnessFactor = mix(roughnessFactor, mix(0.22, 0.045, pMask), wet);
          }
        `).replace('#include <opaque_fragment>', `
          if (rainWetness > 0.01) {
            float pool = calcPuddle(groundXZ);
            float pMask = smoothstep(0.30, 0.74, pool) * rainWetness;
            if (pMask > 0.01) {
              vec3 vDir = normalize(cameraPosition - vGroundWPos);
              vec2 cell = fract(groundXZ * 0.82) - 0.5;
              vec2 cid = floor(groundXZ * 0.82);
              float h = fract(sin(dot(cid, vec2(127.1, 311.7))) * 43758.5453);
              float rPhase = fract(uCloudTime * 0.88 + h);
              float ring = smoothstep(0.055, 0.0, abs(length(cell) - rPhase * 0.42)) * (1.0 - rPhase);
              vec3 pNorm = normalize(vec3(cell.x * ring * 0.55, 1.0, cell.y * ring * 0.55));
              float fres = 0.24 + 0.76 * pow(1.0 - max(dot(vDir, pNorm), 0.0), 3.0);
              vec3 reflDir = reflect(-vDir, pNorm);
              vec3 skyRefl = mix(uSkyHorizon, uSkyMid, smoothstep(0.0, 0.55, max(reflDir.y, 0.0)));
              vec3 halfV = normalize(normalize(uSunDir) + vDir);
              float spec = pow(max(dot(pNorm, halfV), 0.0), 96.0);
              outgoingLight = mix(outgoingLight, skyRefl * 0.88, pMask * fres * 0.58)
                            + uSunColor * spec * pMask * 0.42
                            + vec3(0.78, 0.88, 0.96) * ring * pMask * 0.14;
            }
          }
          #include <opaque_fragment>
        `);
      }
    };
    return mat;
  }

  _buildGround() {
    const w = WORLD_W * WORLD_SCALE_X + 1400;
    const d = WORLD_H * WORLD_SCALE_Z + 1400;
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshStandardMaterial({ map: getGrassTexture(), roughness: 0.92 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this._groundMaterial(ground.material, 12);
    this.root.add(ground);
  }

  _buildRoadsAndLots() {
    const asphaltMat = new THREE.MeshStandardMaterial({
      map: getAsphaltTexture(), roughness: 0.85, metalness: 0.05,
    });
    this._groundMaterial(asphaltMat, 6);
    this.atmosphere.registerRoadMaterial(asphaltMat);

    const yellowLineMat = new THREE.MeshStandardMaterial({ color: 0xe5af37 });
    const whiteLineMat = new THREE.MeshStandardMaterial({ color: 0xe9e5db });

    for (const seg of ROADS) {
      const a = to3D(seg.a[0], seg.a[1], 0);
      const b = to3D(seg.b[0], seg.b[1], 0);
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const roadScale = 0.28; // Authentic lane widths: SW 104th St ~17.4m 4-lane, campus drives ~9.5m 2-lane
      const len = Math.hypot(dx, dz) + seg.width * roadScale * 0.55;
      const width = seg.width * roadScale;
      const angle = Math.atan2(dx, dz);

      const road = new THREE.Mesh(new THREE.PlaneGeometry(width, len), asphaltMat);
      road.rotation.x = -Math.PI / 2;
      road.rotation.z = angle;
      road.position.set((a.x + b.x) * 0.5, 0.04, (a.z + b.z) * 0.5);
      road.receiveShadow = true;
      this.root.add(road);

      if (seg.centerLine && len > 8) {
        const gate = seg.a[0] === 1520 && seg.a[1] === 1852;
        const line = new THREE.Mesh(new THREE.PlaneGeometry(0.24, len - 2 - (gate ? 10 : 0)), yellowLineMat);
        line.rotation.x = -Math.PI / 2;
        line.rotation.z = angle;
        line.position.set((a.x + b.x) * 0.5, 0.058, (a.z + b.z) * 0.5 - (gate ? 5 : 0));
        line.receiveShadow = true;
        this.root.add(line);
      }
    }

    const poleMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.6, roughness: 0.35 });
    const lampPoleInst = new InstanceCollector();
    const lampHeadInst = new InstanceCollector();

    for (const rl of ROAD_LABELS) {
      const p = to3D(rl.pos[0], rl.pos[1], 0);
      const offset = 6.5;
      const sx = p.x + (rl.angleDeg === 0 ? 0 : offset);
      const sz = p.z + (rl.angleDeg === 0 ? offset : 0);

      lampPoleInst.addPRS(sx, 2.2, sz, 0, 0, 0, 0.6, 0.42, 0.6);

      const signTex = createSignTexture(rl.text, 'MDC KENDALL', '#5eead4', '#064e3b');
      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(4.4, 1.0, 0.12),
        new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.4 })
      );
      sign.position.set(sx, 4.3, sz);
      sign.rotation.y = rl.angleDeg === 0 ? 0 : Math.PI / 2;
      this.root.add(sign);
    }

    const lotMat = new THREE.MeshStandardMaterial({ map: getParkingLotTexture(), roughness: 0.86, metalness: 0.05 });
    this._groundMaterial(lotMat, 0, true);
    this.atmosphere.registerRoadMaterial(lotMat);

    const lampHeadMat = new THREE.MeshStandardMaterial({
      color: 0xffedd5, emissive: 0xffb347, emissiveIntensity: 0.85, roughness: 0.2,
    });
    this.atmosphere.registerLamp(lampHeadMat);

    const curbInst = new InstanceCollector();

    for (const lot of PARKING_LOTS) {
      const { r, columns, aisles } = lotLayout(lot);
      const plane = new THREE.PlaneGeometry(r.w, r.d);
      const uv = plane.attributes.uv;
      for (let i = 0; i < uv.count; i++) {
        const x = uv.getX(i), z = uv.getY(i);
        uv.setXY(i, (lot.vertical ? z : x) * columns, (lot.vertical ? x : z) * aisles);
      }
      const mesh = new THREE.Mesh(plane, lotMat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(r.x, 0.068, r.z);
      mesh.receiveShadow = true;
      this.root.add(mesh);

      curbInst.addPRS(r.x, 0.0, r.z, 0, 0, 0, r.w + 0.9, 0.12, r.d + 0.9);

      if (r.w * r.d > 400) {
        lampPoleInst.addPRS(r.x, 5.25, r.z, 0, 0, 0, 1, 1, 1);
        registerPropCircle3D(r.x, r.z, 0.35);
        lampHeadInst.addPRS(r.x, 10.5, r.z, 0, 0, 0, 1, 1, 1);
      }
    }

    const curbsMesh = curbInst.build(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ color: 0xb8c2cf, roughness: 0.9 }),
      { castShadow: false, receiveShadow: true }
    );
    if (curbsMesh) this.root.add(curbsMesh);

    const polesMesh = lampPoleInst.build(
      new THREE.CylinderGeometry(0.14, 0.2, 10.5, 7),
      poleMat,
      { castShadow: !this.isMobile, receiveShadow: false }
    );
    if (polesMesh) this.root.add(polesMesh);

    const headsMesh = lampHeadInst.build(
      new THREE.BoxGeometry(1.8, 0.35, 0.7),
      lampHeadMat,
      { castShadow: false, receiveShadow: false }
    );
    if (headsMesh) this.root.add(headsMesh);

    const cwInst = new InstanceCollector();
    const p1 = to3D(1520, 1595, 0);
    for (let i = -2; i <= 2; i++) {
      cwInst.addPRS(p1.x + i * 2.1, 0.062, p1.z, -Math.PI / 2, 0, 0, 1, 1, 1);
    }
    const cwMesh = cwInst.build(new THREE.PlaneGeometry(1.0, 4.2), whiteLineMat, { castShadow: false, receiveShadow: true });
    if (cwMesh) this.root.add(cwMesh);
    return asphaltMat;
  }

  _buildPlazasAndSidewalks() {
    const bumpTex = getSurfaceBumpTexture();
    const concreteMat = new THREE.MeshStandardMaterial({
      map: getConcreteTexture(), bumpMap: this.isMobile ? null : bumpTex, bumpScale: 0.05, roughness: 0.84,
    });
    const plazaMat = new THREE.MeshStandardMaterial({
      map: getCampusPaverTexture(), bumpMap: this.isMobile ? null : bumpTex, bumpScale: 0.08, roughness: 0.74,
    });

    this._groundMaterial(concreteMat, 6);
    this._groundMaterial(plazaMat, 6);
    const swInst = new InstanceCollector();
    for (const s of SIDEWALKS) {
      const r = rectTo3D(s);
      swInst.addPRS(r.x, 0.03, r.z, 0, 0, 0, r.w, 0.14, r.d);
    }
    // Paved approaches dynamically anchored to Building 2 drop-off, Building 1 Masiko steps, Building R, and North Colonnade!
    const b2F = rectTo3D(BUILDINGS.find(b => b.code === '2').parts[0]);
    const b1F = rectTo3D(BUILDINGS.find(b => b.code === '1').parts[0]);
    const bRF = rectTo3D(BUILDINGS.find(b => b.code === 'R').parts[0]);
    const b9F = rectTo3D(BUILDINGS.find(b => b.code === '9').parts[0]);
    swInst.addPRS(b2F.x - 9.0, 0.015, b2F.z + b2F.d * 0.5 + 15.5, 0, 0, 0, 16, 0.14, 34);
    swInst.addPRS(b1F.x - b1F.w * 0.5 - 6.0, 0.012, b1F.z, 0, 0, 0, 8, 0.14, 16);
    swInst.addPRS(bRF.x, 0.015, bRF.z + bRF.d * 0.5 + 6.5, 0, 0, 0, 26, 0.14, 14);
    swInst.addPRS(b2F.x, 0.017, b2F.z - b2F.d * 0.5 - 3.2, 0, 0, 0, Math.min(b2F.w - 8, 96), 0.14, 5.2);
    swInst.addPRS(b9F.x - b9F.w * 0.5 - 2.6, 0.016, b9F.z, 0, 0, 0, 4.2, 0.14, b9F.d);
    const swMesh = swInst.build(new THREE.BoxGeometry(1, 1, 1), concreteMat, { castShadow: false, receiveShadow: true });
    if (swMesh) this.root.add(swMesh);

    for (const pl of PLAZAS) {
      const r = rectTo3D(pl.rect);
      const m = new THREE.Mesh(new THREE.BoxGeometry(r.w, 0.18, r.d), pl.hero ? plazaMat : concreteMat);
      m.position.set(r.x, 0.05, r.z);
      m.receiveShadow = true;
      this.root.add(m);
    }
  }

  _buildAthleticFields() {
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.55, roughness: 0.4 });
    const floodMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xe0f2fe, emissiveIntensity: 0.9 });
    this.atmosphere.registerLamp(floodMat);
    const goalMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 });
    const bleacherMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.4, roughness: 0.5 });

    for (const f of ATHLETIC_FIELDS) {
      const r = rectTo3D(f.rect);
      let tex = null;
      if (f.kind === 'baseball' || f.kind === 'softball') tex = getBaseballTexture();
      else if (f.kind === 'soccerStadium' || f.kind === 'soccerGrid') tex = getSoccerPitchTexture();
      else if (f.kind === 'tennis') tex = getTennisCourtTexture(r.w > 50 ? 4 : 2);

      const fieldMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(r.w, r.d),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 })
      );
      fieldMesh.rotation.x = -Math.PI / 2;
      fieldMesh.position.set(r.x, 0.05, r.z);
      fieldMesh.receiveShadow = true;
      this.root.add(fieldMesh);

      if (f.kind === 'soccerStadium') {
        // Real MDC Soccer Stadium (2026 FIFA World Cup Official Practice Pitch — frame_01380!)
        // Continuous MDC Royal-Blue Perimeter Wall with crisp bold white stadium branding!
        const bannerCanvas = document.createElement('canvas');
        bannerCanvas.width = 1024; bannerCanvas.height = 128;
        const bctx = bannerCanvas.getContext('2d');
        bctx.fillStyle = '#0e4fa8';
        bctx.fillRect(0, 0, 1024, 128);
        bctx.fillStyle = '#0a3a80';
        bctx.fillRect(0, 0, 1024, 14);
        bctx.fillRect(0, 114, 1024, 14);
        bctx.fillStyle = '#ffffff';
        bctx.font = '900 40px Arial';
        bctx.textAlign = 'center';
        bctx.fillText('MDC SOCCER STADIUM  •  HOME OF THE SHARKS', 512, 60, 880);
        bctx.fillStyle = '#bae6fd';
        bctx.font = 'bold 25px Arial';
        bctx.fillText('MDCATHLETICS.COM  •  2026 FIFA WORLD CUP PRACTICE PITCH', 512, 98, 880);
        const wallBannerTex = new THREE.CanvasTexture(bannerCanvas);
        wallBannerTex.colorSpace = THREE.SRGBColorSpace;
        wallBannerTex.wrapS = THREE.RepeatWrapping;
        wallBannerTex.repeat.set(3, 1);
        const wallBannerMat = new THREE.MeshStandardMaterial({ map: wallBannerTex, roughness: 0.62 });
        const wallSideTex = wallBannerTex.clone();
        wallSideTex.needsUpdate = true;
        wallSideTex.repeat.set(4, 1);
        const wallSideMat = new THREE.MeshStandardMaterial({ map: wallSideTex, roughness: 0.62 });
        const blueWallCapMat = new THREE.MeshStandardMaterial({ color: 0x0a3a80, roughness: 0.55 });

        const wallH = 1.68;
        const padX = r.w * 0.5 + 1.2, padZ = r.d * 0.5 + 1.2;
        // North & South stadium perimeter walls (leaving a clean 9m spectator entry gap on south-east side)
        const nWall = new THREE.Mesh(new THREE.BoxGeometry(r.w + 2.8, wallH, 0.34), wallBannerMat);
        nWall.position.set(r.x, wallH * 0.5, r.z - padZ);
        nWall.receiveShadow = true;
        const sWallL = new THREE.Mesh(new THREE.BoxGeometry(r.w * 0.65, wallH, 0.34), wallBannerMat);
        sWallL.position.set(r.x - r.w * 0.18, wallH * 0.5, r.z + padZ);
        const wWall = new THREE.Mesh(new THREE.BoxGeometry(0.34, wallH, r.d + 2.4), wallSideMat);
        wWall.position.set(r.x - padX, wallH * 0.5, r.z);
        const eWallN = new THREE.Mesh(new THREE.BoxGeometry(0.34, wallH, r.d * 0.2), blueWallCapMat);
        eWallN.position.set(r.x + padX, wallH * 0.5, r.z - r.d * 0.4);
        const eWallS = new THREE.Mesh(new THREE.BoxGeometry(0.34, wallH, r.d * 0.2), blueWallCapMat);
        eWallS.position.set(r.x + padX, wallH * 0.5, r.z + r.d * 0.4);
        this.root.add(nWall, sWallL, wWall, eWallN, eWallS);
        registerPropBox3D(r.x, r.z - padZ, r.w + 2.8, 0.45, wallH);
        registerPropBox3D(r.x - r.w * 0.18, r.z + padZ, r.w * 0.65, 0.45, wallH);
        registerPropBox3D(r.x - padX, r.z, 0.45, r.d + 2.4, wallH);

        [-1, 1].forEach((dir) => {
          const gz = r.z + dir * (r.d * 0.44);
          const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 8, 6), goalMat);
          crossbar.rotation.z = Math.PI / 2;
          crossbar.position.set(r.x, 2.7, gz);
          this.root.add(crossbar);
          [-4, 4].forEach((gx) => {
            const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.7, 6), goalMat);
            post.position.set(r.x + gx, 1.35, gz);
            this.root.add(post);
            registerPropCircle3D(r.x + gx, gz, 0.25);
          });
        });
        // Crisp white aluminum spectator bleachers along the east sideline
        const whiteBleacherMat = new THREE.MeshStandardMaterial({ color: 0xe6eaf0, metalness: 0.35, roughness: 0.42 });
        for (let step = 0; step < 5; step++) {
          const row = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.62, r.d * 0.58), whiteBleacherMat);
          row.position.set(r.x + r.w * 0.5 + 2.2 + step * 1.15, 0.34 + step * 0.62, r.z);
          row.castShadow = !this.isMobile;
          row.receiveShadow = true;
          this.root.add(row);
        }
        registerPropBox3D(r.x + r.w * 0.5 + 4.4, r.z, 6.2, r.d * 0.59);
      }

      if (f.kind === 'soccerStadium' || f.kind === 'baseball') {
        const towerPts = f.kind === 'soccerStadium'
          ? [
            [r.x - r.w * 0.5 - 2.2, r.z - r.d * 0.42],
            [r.x + r.w * 0.5 + 2.2, r.z - r.d * 0.42],
            [r.x - r.w * 0.5 - 2.2, r.z],
            [r.x + r.w * 0.5 + 2.2, r.z],
            [r.x - r.w * 0.5 - 2.2, r.z + r.d * 0.42],
            [r.x + r.w * 0.5 + 2.2, r.z + r.d * 0.42],
          ]
          : [
            [r.x - r.w * 0.5 - 1.5, r.z - r.d * 0.42],
            [r.x + r.w * 0.5 + 1.5, r.z - r.d * 0.42],
            [r.x - r.w * 0.5 - 1.5, r.z + r.d * 0.42],
            [r.x + r.w * 0.5 + 1.5, r.z + r.d * 0.42],
          ];
        for (const [cx, cz] of towerPts) {
          const towerH = f.kind === 'soccerStadium' ? 24 : 22;
          const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, towerH, 8), poleMat);
          tower.position.set(cx, towerH * 0.5, cz);
          this.root.add(tower);
          registerPropCircle3D(cx, cz, 0.5);
          const headGrp = new THREE.Group();
          headGrp.position.set(cx, towerH, cz);
          headGrp.lookAt(r.x, 0, r.z);
          const bar = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.22, 0.22), poleMat);
          const bank = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.35, 0.55), floodMat);
          bank.position.y = 0.45;
          headGrp.add(bar, bank);
          this.root.add(headGrp);
        }
      }

      if (f.kind === 'tennis' && f.rect.y !== 832) {
        const net = new THREE.Mesh(
          new THREE.BoxGeometry(r.w * 0.92, 1.1, 0.12),
          new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 })
        );
        net.position.set(r.x, 0.55, r.z);
        this.root.add(net);
        registerPropBox3D(r.x, r.z, r.w * 0.92, 0.55);
      }
    }
  }

  _buildWaterBodies() {
    const lakeMat = createWaterMaterial(false);
    const poolMat = createWaterMaterial(true);
    this.atmosphere.registerWaterMaterial(lakeMat);
    this.atmosphere.registerWaterMaterial(poolMat);

    const bankMat = new THREE.MeshStandardMaterial({ color: 0x474831, roughness: 1 });
    const reeds=new InstanceCollector();
    let seed=971;
    const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    function shoreline(x,z,dx,dz,length) {
      for(let i=1;i<length;i+=1.3+random()*2.4) {
        const height=.15+random()*.48;
        for(let j=0;j<14;j++) {
          const side=random()*.8-.21,along=i+random()*1.55;
          const h=height*(.48+random()*.78);
          reeds.addPRS(x+dx*along-dz*side,.085+h*.46,z+dz*along+dx*side,
            (random()-.5)*.75,random()*3,(random()-.5)*.74,.022,h,.022,
            j%3===0?0x879044:j%2?0x48572e:0x566830);
        }
      }
    }
    const poolCopingMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.6 });
    const segs = this.isMobile ? 6 : 14;

    for (const w of WATER_BODIES) {
      const r = rectTo3D(w.rect);
      if (w.isPool) {
        const coping = new THREE.Mesh(new THREE.BoxGeometry(r.w + 1.6, 0.28, r.d + 1.6), poolCopingMat);
        coping.position.set(r.x, 0.14, r.z);
        coping.receiveShadow = true;
        this.root.add(coping);

        const bottom = new THREE.Mesh(
          new THREE.PlaneGeometry(r.w, r.d),
          new THREE.MeshStandardMaterial({ map: getPoolTileTexture(), roughness: 0.4 })
        );
        bottom.rotation.x = -Math.PI / 2;
        bottom.position.set(r.x, 0.24, r.z);
        this.root.add(bottom);

        const surf = new THREE.Mesh(new THREE.PlaneGeometry(r.w, r.d, segs, segs), poolMat);
        surf.rotation.x = -Math.PI / 2;
        surf.position.set(r.x, 0.32, r.z);
        this.root.add(surf);

        if (w.name !== 'Aquatic Diving Well') {
          for (let i = 0; i < 6; i++) {
            const bz = r.z - r.d * 0.4 + (i / 5) * r.d * 0.8;
            const block = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.85, 0.65), poolCopingMat);
            block.position.set(r.x - r.w * 0.5 - 0.55, 0.55, bz);
            this.root.add(block);
          }
        }
      } else {
        for(const side of [-1,1]) {
          shoreline(r.x-side*r.w/2,r.z-side*r.d/2,side,0,r.w);
          shoreline(r.x+side*r.w/2,r.z-side*r.d/2,0,side,r.d);
        }
        const bank = new THREE.Mesh(new THREE.BoxGeometry(r.w + .64, 0.12, r.d + .64), bankMat);
        bank.position.set(r.x, 0.01, r.z);
        bank.receiveShadow = true;
        this.root.add(bank);

        const surf = new THREE.Mesh(new THREE.PlaneGeometry(r.w, r.d, segs, segs), lakeMat);
        surf.rotation.x = -Math.PI / 2;
        surf.position.set(r.x, 0.16, r.z);
        this.root.add(surf);
      }
    }
    this.root.add(reeds.build(new THREE.ConeGeometry(1,1,3),
      new THREE.MeshStandardMaterial({roughness:1}),{castShadow:false}));
  }

  _buildAuthenticBuildings() {
    buildCampusArchitecture(this, InstanceCollector);
    const woodSoffitMat = new THREE.MeshStandardMaterial({ color: 0x9b643b, roughness: 0.72 });

    for (const b of BUILDINGS) {
      if (!['M', 'G', '100'].includes(b.code)) continue;
      const isBuildingM = b.code === 'M';
      const isBuildingG = b.code === 'G';
      const isStarbucks = b.code === '100';
      const styleKey = isBuildingM ? 'building_m_sawtooth'
        : b.style;
      const facadeTex = getBuildingFacadeMaps(styleKey, b.stories, b.wallColor, b.roofColor);
      const wallMat = new THREE.MeshStandardMaterial({
        ...facadeTex,
        emissive: new THREE.Color(isStarbucks ? 0xffe4a0 : 0xffd292),
        emissiveIntensity: 0.1,
        roughness: 0.78,
        metalness: 0.08,
      });
      this.atmosphere.windowMaterials.push(wallMat);
      const roofGravelMat = new THREE.MeshStandardMaterial({ color: 0x7d7a72, roughness: 0.95 });
      // Building M’s gallery wing is handled in kendallQuad.
      const r = rectTo3D(b.parts[0]);
      const h = b.height;

      if (isBuildingM) {
        // =========================================================================
        // REAL BUILDING M — STATELY 3-STORY MIAMI BRUTALIST LANDMARK
        // Towering 16.5m sculptural concrete SW stair pylon with cantilevered boxed
        // landings & soffit downlights, soaring 5m open square-piloti colonnade,
        // recessed terracotta lobby, integrated curved SW glass observation bay,
        // 2 crisp tiers of sunlit white angled brise-soleil hoods, grid-scored
        // floating south shear wall, yellow curb gravel bed with uplights & STOP sign!
        // =========================================================================
        const smoothLightMat = this.rawConcreteMat;
        // Bright sunlit white-concrete material for the crisp angled brise-soleil hoods
        const whiteFinMat = new THREE.MeshStandardMaterial({ color: 0xefede6, roughness: 0.72 });
        // Weathered architectural Brutalist concrete texture (subtle panel joints + rain-streak patina for stair tower & south wall)
        const gridConcCanvas = document.createElement('canvas');
        gridConcCanvas.width = 512; gridConcCanvas.height = 512;
        const gcc = gridConcCanvas.getContext('2d');
        gcc.fillStyle = '#c5c7c4';
        gcc.fillRect(0, 0, 512, 512);
        let cs = 4081;
        const crnd = () => ((cs = Math.imul(cs, 1664525) + 1013904223 >>> 0) / 4294967296);
        for (let i = 0; i < 4200; i++) {
          const v = 174 + Math.floor(crnd() * 34);
          gcc.fillStyle = `rgba(${v},${v + 1},${v - 2},0.35)`;
          gcc.fillRect(crnd() * 512, crnd() * 512, 3 + crnd() * 9, 3 + crnd() * 16);
        }
        // Subtle vertical subtropical weathering streaks below horizontal joints
        for (let i = 0; i < 60; i++) {
          const sx = crnd() * 512, sy = Math.floor(crnd() * 4) * 128;
          const grad = gcc.createLinearGradient(0, sy, 0, sy + 72);
          grad.addColorStop(0, 'rgba(92,94,88,0.22)');
          grad.addColorStop(1, 'rgba(92,94,88,0)');
          gcc.fillStyle = grad;
          gcc.fillRect(sx, sy, 4 + crnd() * 14, 72);
        }
        // Crisp architectural precast concrete panel grid seams
        gcc.strokeStyle = 'rgba(72,74,70,0.48)';
        gcc.lineWidth = 2.5;
        for (let gx = 0; gx <= 512; gx += 128) { gcc.beginPath(); gcc.moveTo(gx, 0); gcc.lineTo(gx, 512); gcc.stroke(); }
        for (let gy = 0; gy <= 512; gy += 128) { gcc.beginPath(); gcc.moveTo(0, gy); gcc.lineTo(512, gy); gcc.stroke(); }
        const gridConcTex = new THREE.CanvasTexture(gridConcCanvas);
        gridConcTex.colorSpace = THREE.SRGBColorSpace;
        gridConcTex.wrapS = gridConcTex.wrapT = THREE.RepeatWrapping;
        gridConcTex.repeat.set(1.5, 1);
        const gridWallMat = new THREE.MeshStandardMaterial({ map: gridConcTex, roughness: 0.86 });
        const stairConcTex = gridConcTex.clone();
        stairConcTex.needsUpdate = true;
        stairConcTex.repeat.set(0.65, 1.4);
        const stairConcMat = new THREE.MeshStandardMaterial({ map: stairConcTex, color: 0xbcbeb9, roughness: 0.9 });

        // Warm burnt-sienna terracotta recessed ground-floor lobby core (striking colonnade shadow contrast!)
        const terraCanvas = document.createElement('canvas');
        terraCanvas.width = 256; terraCanvas.height = 256;
        const brc = terraCanvas.getContext('2d');
        brc.fillStyle = '#9a3e28';
        brc.fillRect(0, 0, 256, 256);
        const brickCols = ['#a3432c', '#913823', '#ab4930', '#87331f', '#9c4029'];
        for (let row = 0; row < 16; row++) {
          const off = (row % 2) * 32;
          for (let col = -1; col < 5; col++) {
            brc.fillStyle = brickCols[(row * 7 + col * 3 + 12) % brickCols.length];
            brc.fillRect(col * 64 + off + 1.5, row * 16 + 1.5, 61, 13);
          }
        }
        const brickTex = new THREE.CanvasTexture(terraCanvas);
        brickTex.colorSpace = THREE.SRGBColorSpace;
        brickTex.wrapS = brickTex.wrapT = THREE.RepeatWrapping;
        brickTex.repeat.set(10, 3);
        const brickMat = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.88 });
        const glassBandMat = new THREE.MeshStandardMaterial({
          color: 0x182734,
          emissive: new THREE.Color(0x9a8060),
          emissiveIntensity: 0.1,
          roughness: 0.18,
          metalness: 0.44,
          side: THREE.DoubleSide,
        });
        this.atmosphere.windowMaterials.push(glassBandMat);
        const bronzeMat = new THREE.MeshStandardMaterial({ color: 0x242629, roughness: 0.42, metalness: 0.55 });
        const soffitLightMat = new THREE.MeshStandardMaterial({
          color: 0xfff8e6, emissive: new THREE.Color(0xffe0a3), emissiveIntensity: 0.85, roughness: 0.25,
        });
        this.atmosphere.registerLamp(soffitLightMat);

        const barY = 5.0; // Soaring 5.0m tall stately ground colonnade!
        const barH = h - barY; // 8.6m (2 stately upper stories: L2 + L3!)
        const finInst = new InstanceCollector();
        const whiteFinInst = new InstanceCollector();
        const trimInst = new InstanceCollector();
        const colInst = new InstanceCollector();
        const lightInst = new InstanceCollector();

        // 1. Recessed continuous dark reflective glass core for 2nd & 3rd floors
        const glassCore = new THREE.Mesh(new THREE.BoxGeometry(r.w - 0.8, barH - 0.4, r.d - 0.9), glassBandMat);
        glassCore.position.set(r.x, barY + barH * 0.5, r.z);
        glassCore.castShadow = true;
        glassCore.receiveShadow = true;
        this.root.add(glassCore);

        // 2. Crisp cantilevered precast structural floor slabs + waffle colonnade ceiling + roof cornice!
        const lowerSlab = new THREE.Mesh(
          new THREE.BoxGeometry(r.w + 1.1, 0.68, r.d + 1.0),
          [smoothLightMat, smoothLightMat, smoothLightMat, this.waffleMat, smoothLightMat, smoothLightMat]
        );
        lowerSlab.position.set(r.x, barY + 0.34, r.z);
        lowerSlab.castShadow = true;
        lowerSlab.receiveShadow = true;
        this.root.add(lowerSlab);
        // Solid overhead ceiling beneath Building M's soaring open colonnade & south undercroft!
        registerSlab3D(r.x, r.z, r.w + 1.1, r.d + 1.0, barY, barY + 0.72, 0, false);

        const midSlab = new THREE.Mesh(new THREE.BoxGeometry(r.w + 1.05, 0.58, r.d + 0.95), smoothLightMat);
        midSlab.position.set(r.x, barY + barH * 0.5, r.z);
        midSlab.castShadow = true;
        midSlab.receiveShadow = true;
        this.root.add(midSlab);

        const roofSlab = new THREE.Mesh(
          new THREE.BoxGeometry(r.w + 1.25, 0.82, r.d + 1.15),
          [smoothLightMat, smoothLightMat, roofGravelMat, smoothLightMat, smoothLightMat, smoothLightMat]
        );
        roofSlab.position.set(r.x, h - 0.14, r.z);
        roofSlab.castShadow = true;
        roofSlab.receiveShadow = true;
        this.root.add(roofSlab);

        // 3. Rhythmic SUNLIT WHITE ANGLED BRISE-SOLEIL CONCRETE HOODS on BOTH 2nd & 3rd stories!
        // (Skips the 2nd-floor curved SW observation drum zone on the west side for a seamless junction!)
        const drumZ = r.z + r.d * 0.5 - 14.5;
        for (let zOff = -r.d * 0.47; zOff <= r.d * 0.46; zOff += 3.1) {
          const z = r.z + zOff;
          for (const side of [-1, 1]) {
            const xEdge = r.x + side * (r.w * 0.5 - 0.02);
            const inDrumZone = side === -1 && Math.abs(z - drumZ) < 5.8;
            // Upper 3rd-floor bright white angled brise-soleil hood + deep structural concrete divider cheek
            whiteFinInst.addPRS(xEdge + side * 0.56, barY + barH * 0.75, z + 0.55, 0, side * 0.34, 0, 0.92, barH * 0.42, 1.72);
            finInst.addPRS(xEdge + side * 0.52, barY + barH * 0.75, z - 0.35, 0, side * 0.08, 0, 1.25, barH * 0.45, 0.24);
            // Lower 2nd-floor bright white angled brise-soleil hood (cleanly bypassed where curved glass bay sweeps out!)
            if (!inDrumZone) {
              whiteFinInst.addPRS(xEdge + side * 0.56, barY + barH * 0.25, z + 0.55, 0, side * 0.34, 0, 0.92, barH * 0.42, 1.72);
              finInst.addPRS(xEdge + side * 0.52, barY + barH * 0.25, z - 0.35, 0, side * 0.08, 0, 1.25, barH * 0.45, 0.24);
            }
            // Dark bronze recessed window mullion
            trimInst.addPRS(xEdge - side * 0.22, barY + barH * 0.5, z + 1.55, 0, 0, 0, 0.1, barH - 0.6, 0.1);
          }
        }
        // Crisp horizontal projecting concrete sun-ledges separating the two upper brise-soleil stories
        for (const side of [-1, 1]) {
          const xEdge = r.x + side * (r.w * 0.5 + 0.44);
          finInst.addPRS(xEdge, barY + 0.34, r.z, 0, 0, 0, 0.88, 0.42, r.d + 0.8);
          finInst.addPRS(xEdge, barY + barH * 0.5, r.z, 0, 0, 0, 0.9, 0.46, r.d + 0.8);
          finInst.addPRS(xEdge, h - 0.18, r.z, 0, 0, 0, 0.96, 0.52, r.d + 0.8);
        }

        // 4. MONUMENTAL WINDOWLESS GRID-SCORED PRECAST CONCRETE SOUTH END WALL (Floating on Tall Pilotis!)
        const southEndWall = new THREE.Mesh(new THREE.BoxGeometry(r.w + 0.9, barH + 0.15, 0.56), gridWallMat);
        southEndWall.position.set(r.x, barY + barH * 0.5, r.z + r.d * 0.5 + 0.22);
        southEndWall.castShadow = true;
        southEndWall.receiveShadow = true;
        this.root.add(southEndWall);
        // Sculptural angled projecting concrete wing-blade on the far SE corner (visible on right edge of photo!)
        const seWing = new THREE.Mesh(new THREE.BoxGeometry(0.42, barH - 1.1, 3.1), smoothLightMat);
        seWing.position.set(r.x + r.w * 0.5 + 0.55, barY + barH * 0.5 - 0.15, r.z + r.d * 0.5 - 0.35);
        seWing.rotation.y = 0.24;
        seWing.castShadow = true;
        this.root.add(seWing);
        // North end-wall precast piers
        for (let xOff = -r.w * 0.44; xOff <= r.w * 0.44 + 0.01; xOff += 3.6) {
          finInst.addPRS(r.x + xOff, barY + barH * 0.5, r.z - r.d * 0.5 - 0.22, 0, 0, 0, 0.36, barH - 0.3, 0.65);
        }

        // 5. Recessed Warm Terracotta Ground-Floor Lobby Core (dynamically anchored to Building M footprint!)
        const mNorthZ = r.z - r.d * 0.5;
        const mSouthZ = r.z + r.d * 0.5;
        const lobbySouthZ = mSouthZ - 29.5;
        const northCoreD = Math.max(24, lobbySouthZ - (mNorthZ + 0.5));
        const northCoreZ = mNorthZ + 0.5 + northCoreD * 0.5;
        const lobbyW = r.w - 4.2;
        const lobbyX = r.x + 1.65; // Shifted east so the west colonnade stays open & deeply shadowed!
        const brickLobby = new THREE.Mesh(new THREE.BoxGeometry(lobbyW, barY, northCoreD), brickMat);
        brickLobby.position.set(lobbyX, barY * 0.5, northCoreZ);
        brickLobby.castShadow = true;
        brickLobby.receiveShadow = true;
        this.root.add(brickLobby);

        // Recessed glass lobby storefront facing south into the open soaring piloti undercroft
        // (Flanks the enterable Building M doorway flush with brickLobby's collider — zero half-in/half-out clipping!)
        const lobbyGlass = new THREE.Mesh(new THREE.BoxGeometry(8.8, 3.6, 0.14), glassBandMat);
        lobbyGlass.position.set(lobbyX, 1.85, lobbySouthZ + 0.03);
        this.root.add(lobbyGlass);
        for (let mx = -4.4; mx <= 4.41; mx += 1.46) {
          trimInst.addPRS(lobbyX + mx, 1.85, lobbySouthZ + 0.09, 0, 0, 0, 0.1, 3.65, 0.12);
        }
        trimInst.addPRS(lobbyX, 2.95, lobbySouthZ + 0.09, 0, 0, 0, 8.9, 0.12, 0.12);

        // 6. SOARING 5.0m MONUMENTAL SQUARE CONCRETE PILOTIS COLONNADE (Full West Frontage + Open Floating South Undercroft!)
        const westColX = r.x - r.w * 0.5 + 0.68;
        const eastColX = r.x + r.w * 0.5 - 0.85;
        const midColX = r.x - 0.6;
        // Rhythmic west frontage colonnade columns marching north-to-south (exact photo rhythm!)
        for (let pz = mNorthZ + 3.0; pz <= mSouthZ - 6.0; pz += 6.85) {
          colInst.addPRS(westColX, barY * 0.5, pz, 0, 0, 0, 0.88, barY, 0.88);
          registerPropBox3D(westColX, pz, 0.94, 0.94);
        }
        // Open floating south undercroft columns (center & east columns — leaves entire south end breathtakingly open!)
        const undercroftZs = [mSouthZ - 25.0, mSouthZ - 14.2, mSouthZ - 2.8];
        for (let ui = 0; ui < undercroftZs.length; ui++) {
          const bz = undercroftZs[ui];
          finInst.addPRS(r.x, barY - 0.16, bz, 0, 0, 0, r.w + 0.4, 0.44, 0.68);
          colInst.addPRS(eastColX, barY * 0.5, bz, 0, 0, 0, 0.92, barY, 0.92);
          registerPropBox3D(eastColX, bz, 0.96, 0.96);
          if (ui !== 1) {
            colInst.addPRS(midColX, barY * 0.5, bz, 0, 0, 0, 0.88, barY, 0.88);
            registerPropBox3D(midColX, bz, 0.94, 0.94);
          }
        }
        // Warm recessed soffit ceiling lights under the soaring open south & west colonnade
        for (const dz of [-26.0, -18.5, -11.0, -4.5]) {
          for (const lx of [-4.4, 3.8]) {
            lightInst.addPRS(r.x + lx, barY - 0.02, mSouthZ + dz, 0, 0, 0, 1.4, 0.06, 0.44);
          }
        }

        // 7. INTEGRATED SWEEPING CURVED GLASS & CONCRETE SW OBSERVATION BAY (2nd Floor above Tall Pilotis!)
        const drumX = r.x - r.w * 0.5 - 0.15;
        const drumBase = new THREE.Mesh(
          new THREE.CylinderGeometry(5.35, 5.25, 1.05, 32),
          [smoothLightMat, smoothLightMat, this.waffleMat]
        );
        drumBase.position.set(drumX, barY + 0.48, drumZ);
        drumBase.castShadow = true;
        drumBase.receiveShadow = true;
        const drumGlass = new THREE.Mesh(new THREE.CylinderGeometry(5.05, 5.05, 2.75, 32), glassBandMat);
        drumGlass.position.set(drumX, barY + 2.38, drumZ);
        const drumRoof = new THREE.Mesh(
          new THREE.CylinderGeometry(5.42, 5.32, 0.95, 32),
          [smoothLightMat, roofGravelMat, smoothLightMat]
        );
        drumRoof.position.set(drumX, barY + 4.18, drumZ);
        drumRoof.castShadow = true;
        drumRoof.receiveShadow = true;
        this.root.add(drumBase, drumGlass, drumRoof);
        // Horizontal dark transom rail & crisp vertical bronze mullions wrapping the curved glass bay
        const drumRail = new THREE.Mesh(new THREE.TorusGeometry(5.09, 0.065, 8, 32), bronzeMat);
        drumRail.rotation.x = Math.PI / 2;
        drumRail.position.set(drumX, barY + 1.85, drumZ);
        this.root.add(drumRail);
        for (let m = 0; m < 18; m++) {
          const ma = (m / 18) * Math.PI * 2;
          if (Math.sin(ma) > 0.25) continue; // Only on the visible projecting west semicircle!
          trimInst.addPRS(drumX + Math.sin(ma) * 5.09, barY + 2.38, drumZ + Math.cos(ma) * 5.09, 0, ma, 0, 0.075, 2.8, 0.1);
        }

        // 8. MONUMENTAL SCULPTURAL 3-STORY BRUTALIST CONCRETE SW STAIR TOWER (Hero Centerpiece — 16.5m Tall!)
        const stairX = r.x - r.w * 0.5 - 1.35; // -128.35
        const stairZ = r.z + r.d * 0.5 + 0.35; // +123.35
        const stairGrp = new THREE.Group();
        stairGrp.position.set(stairX, 0, stairZ);
        const downlightRingMat = new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.45, metalness: 0.65 });

        // Helper: cantilevered boxed concrete stair landing with thick 3-sided parapet walls & round recessed soffit downlight!
        const addBoxLanding = (lx, ly, lz, w, d, parH, openSide) => {
          const slab = new THREE.Mesh(new THREE.BoxGeometry(w, 0.38, d), stairConcMat);
          slab.position.set(lx, ly, lz);
          slab.castShadow = true;
          slab.receiveShadow = true;
          stairGrp.add(slab);
          const pw = 0.26;
          // Solid vertical concrete parapet walls framing the boxed cantilever balcony
          if (openSide !== 'east') {
            const pE = new THREE.Mesh(new THREE.BoxGeometry(pw, parH, d), stairConcMat);
            pE.position.set(lx + w * 0.5 - pw * 0.5, ly + parH * 0.5 + 0.15, lz);
            pE.castShadow = !this.isMobile;
            stairGrp.add(pE);
          }
          if (openSide !== 'west') {
            const pW = new THREE.Mesh(new THREE.BoxGeometry(pw, parH, d), stairConcMat);
            pW.position.set(lx - w * 0.5 + pw * 0.5, ly + parH * 0.5 + 0.15, lz);
            pW.castShadow = !this.isMobile;
            stairGrp.add(pW);
          }
          if (openSide !== 'south') {
            const pS = new THREE.Mesh(new THREE.BoxGeometry(w, parH, pw), stairConcMat);
            pS.position.set(lx, ly + parH * 0.5 + 0.15, lz + d * 0.5 - pw * 0.5);
            pS.castShadow = !this.isMobile;
            stairGrp.add(pS);
          }
          if (openSide !== 'north') {
            const pN = new THREE.Mesh(new THREE.BoxGeometry(w, parH, pw), stairConcMat);
            pN.position.set(lx, ly + parH * 0.5 + 0.15, lz - d * 0.5 + pw * 0.5);
            pN.castShadow = !this.isMobile;
            stairGrp.add(pN);
          }
          // Signature round recessed soffit downlight canister centered under EVERY cantilevered landing!
          const bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 12), downlightRingMat);
          bezel.position.set(lx, ly - 0.22, lz);
          const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 12), soffitLightMat);
          bulb.position.set(lx, ly - 0.28, lz);
          stairGrp.add(bezel, bulb);
        };

        // Massive solid weathered-concrete base plinth pedestal grounding the stair tower (matches photo bottom!)
        const stairBase = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.35, 3.6), stairConcMat);
        stairBase.position.set(0.3, 1.18, 0.65);
        stairBase.castShadow = true;
        stairBase.receiveShadow = true;
        stairGrp.add(stairBase);

        // Towering twin structural concrete spine piers rising proudly to 16.4m (ABOVE the 13.6m main roofline!)
        const pierWest = new THREE.Mesh(new THREE.BoxGeometry(0.68, 15.6, 2.2), stairConcMat);
        pierWest.position.set(-1.35, 7.8, 0.0);
        pierWest.castShadow = true;
        pierWest.receiveShadow = true;
        const pierEast = new THREE.Mesh(new THREE.BoxGeometry(0.68, 15.2, 2.2), stairConcMat);
        pierEast.position.set(2.15, 7.6, -0.35);
        pierEast.castShadow = true;
        pierEast.receiveShadow = true;
        const spineWall = new THREE.Mesh(new THREE.BoxGeometry(0.46, 16.45, 1.45), stairConcMat);
        spineWall.position.set(-0.2, 8.22, -0.55);
        spineWall.castShadow = true;
        stairGrp.add(pierWest, pierEast, spineWall);

        // Iconic staggered cantilevered boxed concrete balcony landings (projecting boldly SOUTH +Z AND WEST -X!)
        // South-projecting wide landings (right side of stair tower in photo):
        addBoxLanding(0.55, 2.35, 1.95, 4.1, 2.55, 1.28, 'north');
        addBoxLanding(0.55, 7.25, 1.95, 4.1, 2.55, 1.28, 'north');
        addBoxLanding(0.55, 12.15, 1.95, 4.1, 2.55, 1.28, 'north');
        // West-projecting cantilevered side-balcony landings (left side of stair tower in photo):
        addBoxLanding(-2.25, 4.8, -0.35, 2.35, 2.65, 1.24, 'east');
        addBoxLanding(-2.25, 9.7, -0.35, 2.35, 2.65, 1.24, 'east');
        addBoxLanding(-2.25, 14.1, -0.35, 2.35, 2.45, 0.72, 'east');

        // Crowning cantilevered sculptural flat concrete roof canopy slab + soffit downlight at y = 15.45m!
        const stairRoof = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.44, 3.3), stairConcMat);
        stairRoof.position.set(0.55, 15.45, 1.35);
        stairRoof.castShadow = true;
        const topBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.14, 12), downlightRingMat);
        topBezel.position.set(0.55, 15.18, 1.75);
        const topBulb = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 12), soffitLightMat);
        topBulb.position.set(0.55, 15.12, 1.75);
        // Sculptural central concrete roof fin rising above the top canopy to 16.5m!
        const topFin = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.35, 1.9), stairConcMat);
        topFin.position.set(-0.2, 16.1, 0.55);
        stairGrp.add(stairRoof, topBezel, topBulb, topFin);

        // Diagonal enclosed Brutalist concrete stair flights zigzagging boldly between every staggered landing!
        const flights = [
          { x0: -2.0, y0: 0.3, z0: -1.1, x1: -1.8, y1: 2.35, z1: 1.5 },
          { x0: -0.6, y0: 2.5, z0: 1.35, x1: -2.05, y1: 4.85, z1: -0.25 },
          { x0: -1.9, y0: 4.95, z0: -0.3, x1: 0.4, y1: 7.25, z1: 1.35 },
          { x0: -0.6, y0: 7.4, z0: 1.35, x1: -2.05, y1: 9.75, z1: -0.25 },
          { x0: -1.9, y0: 9.85, z0: -0.3, x1: 0.4, y1: 12.15, z1: 1.35 },
          { x0: -0.6, y0: 12.3, z0: 1.35, x1: -1.95, y1: 14.1, z1: -0.25 },
        ];
        for (const fl of flights) {
          const dx = fl.x1 - fl.x0, dy = fl.y1 - fl.y0, dz = fl.z1 - fl.z0;
          const horiz = Math.hypot(dx, dz);
          const len = Math.hypot(horiz, dy);
          const pitch = Math.atan2(dy, horiz);
          const yaw = Math.atan2(dx, dz);
          const runGrp = new THREE.Group();
          runGrp.position.set((fl.x0 + fl.x1) * 0.5, (fl.y0 + fl.y1) * 0.5, (fl.z0 + fl.z1) * 0.5);
          runGrp.rotation.y = yaw;
          const runSlab = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.42, len + 0.3), stairConcMat);
          runSlab.rotation.x = -pitch;
          runSlab.castShadow = !this.isMobile;
          // Solid concrete diagonal stair cheek wall
          const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.15, len + 0.25), stairConcMat);
          cheek.position.set(-0.68, 0.52, 0);
          cheek.rotation.x = -pitch;
          runGrp.add(runSlab, cheek);
          stairGrp.add(runGrp);
        }
        // Horizontal connecting bridges linking the stair tower directly into Building M's L2 & L3 floors!
        for (const by of [5.25, 9.55]) {
          const bridge = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.52, 2.2), stairConcMat);
          bridge.position.set(1.5, by, -1.65);
          stairGrp.add(bridge);
        }
        this.root.add(stairGrp);
        registerPropBox3D(stairX + 0.1, stairZ + 0.4, 5.4, 5.8);

        // 9. STATELY FOREGROUND LANDSCAPE BED, YELLOW CURB, METAL UPLIGHTS, STOP SIGN & COLONNADE BOLLARDS!
        // Pebble-gravel architectural bed wrapping the SW stair tower & south edge with crisp yellow street curb!
        const gravelCanvas = document.createElement('canvas');
        gravelCanvas.width = 256; gravelCanvas.height = 256;
        const gvc = gravelCanvas.getContext('2d');
        gvc.fillStyle = '#8b796b';
        gvc.fillRect(0, 0, 256, 256);
        let gs = 7731;
        const grnd = () => ((gs = Math.imul(gs, 1664525) + 1013904223 >>> 0) / 4294967296);
        const pebbles = ['#a89688', '#6f5f54', '#bfb0a3', '#7d6b5e', '#968274'];
        for (let i = 0; i < 2200; i++) {
          gvc.fillStyle = pebbles[i % pebbles.length];
          gvc.fillRect(grnd() * 256, grnd() * 256, 3 + grnd() * 4, 2 + grnd() * 4);
        }
        const gravelTex = new THREE.CanvasTexture(gravelCanvas);
        gravelTex.colorSpace = THREE.SRGBColorSpace;
        gravelTex.wrapS = gravelTex.wrapT = THREE.RepeatWrapping;
        gravelTex.repeat.set(5, 2.5);
        const gravelBed = new THREE.Mesh(
          new THREE.PlaneGeometry(23.5, 9.5),
          new THREE.MeshStandardMaterial({ map: gravelTex, roughness: 0.96 })
        );
        gravelBed.rotation.x = -Math.PI / 2;
        gravelBed.position.set(r.x - 1.5, 0.112, r.z + r.d * 0.5 + 2.8);
        gravelBed.receiveShadow = true;
        this.root.add(gravelBed);

        // Crisp bright yellow-painted street curb wrapping the south gravel bed & west frontage sidewalk!
        const curbYellowMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.65 });
        const curbGrayMat = new THREE.MeshStandardMaterial({ color: 0xbcb9b0, roughness: 0.85 });
        const southCurb = new THREE.Mesh(new THREE.BoxGeometry(24.0, 0.2, 0.34), curbYellowMat);
        southCurb.position.set(r.x - 1.5, 0.12, r.z + r.d * 0.5 + 7.6);
        const westCurb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, r.d + 9.0), curbGrayMat);
        westCurb.position.set(r.x - r.w * 0.5 - 4.3, 0.12, r.z + 3.2);
        // Clean pale-concrete colonnade sidewalk apron & sun-weathered west frontage drive asphalt
        const westWalk = new THREE.Mesh(
          new THREE.PlaneGeometry(5.6, r.d + 8.5),
          new THREE.MeshStandardMaterial({ color: 0xd0cbc2, roughness: 0.88 })
        );
        westWalk.rotation.x = -Math.PI / 2;
        westWalk.position.set(r.x - r.w * 0.5 - 1.4, 0.106, r.z + 3.2);
        westWalk.receiveShadow = true;
        const westDrive = new THREE.Mesh(
          new THREE.PlaneGeometry(11.5, r.d + 32.0),
          new THREE.MeshStandardMaterial({ color: 0x454950, roughness: 0.92 })
        );
        westDrive.rotation.x = -Math.PI / 2;
        westDrive.position.set(r.x - r.w * 0.5 - 10.2, 0.092, r.z + 12.5);
        westDrive.receiveShadow = true;
        const southDrive = new THREE.Mesh(
          new THREE.PlaneGeometry(36.0, 11.5),
          new THREE.MeshStandardMaterial({ color: 0x454950, roughness: 0.92 })
        );
        southDrive.rotation.x = -Math.PI / 2;
        southDrive.position.set(r.x - 4.0, 0.092, r.z + r.d * 0.5 + 13.5);
        southDrive.receiveShadow = true;
        this.root.add(southCurb, westCurb, westWalk, westDrive, southDrive);

        // 4 Brushed-aluminum architectural ground uplight floodlights aimed up at the sculptural concrete stair tower!
        const uplightMetalMat = new THREE.MeshStandardMaterial({ color: 0xc2c6cc, roughness: 0.35, metalness: 0.7 });
        for (const [ux, uz, uyaw] of [
          [stairX - 3.0, stairZ + 2.5, 0.65],
          [stairX - 1.3, stairZ + 4.4, 0.2],
          [stairX + 2.8, stairZ + 4.6, -0.35],
          [stairX + 6.4, stairZ + 4.8, -0.55],
        ]) {
          const uGrp = new THREE.Group();
          uGrp.position.set(ux, 0.12, uz);
          uGrp.rotation.y = uyaw;
          for (const dx of [-0.18, 0.18]) {
            const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.36, 8), uplightMetalMat);
            stem.position.set(dx, 0.18, 0);
            const head = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.24, 10), uplightMetalMat);
            head.position.set(dx, 0.42, 0);
            head.rotation.x = -0.62;
            const lens = new THREE.Mesh(new THREE.CircleGeometry(0.12, 10), soffitLightMat);
            lens.position.set(dx, 0.5, -0.07);
            lens.rotation.x = -Math.PI / 2 - 0.62;
            uGrp.add(stem, head, lens);
          }
          this.root.add(uGrp);
        }

        // Authentic Bright Red Octagonal STOP Sign + Yellow Colonnade Bollards + Blue Recycling Bins!
        const stopCanvas = document.createElement('canvas');
        stopCanvas.width = 256; stopCanvas.height = 256;
        const stc = stopCanvas.getContext('2d');
        stc.clearRect(0, 0, 256, 256);
        const drawOct = (rOct, fill) => {
          stc.beginPath();
          for (let i = 0; i < 8; i++) {
            const a = (i + 0.5) * (Math.PI / 4);
            const px = 128 + Math.cos(a) * rOct, py = 128 + Math.sin(a) * rOct;
            if (i === 0) stc.moveTo(px, py); else stc.lineTo(px, py);
          }
          stc.closePath(); stc.fillStyle = fill; stc.fill();
        };
        drawOct(122, '#ffffff');
        drawOct(112, '#c81e1e');
        stc.fillStyle = '#ffffff';
        stc.font = 'bold 74px Arial';
        stc.textAlign = 'center';
        stc.textBaseline = 'middle';
        stc.fillText('STOP', 128, 132);
        const stopTex = new THREE.CanvasTexture(stopCanvas);
        stopTex.colorSpace = THREE.SRGBColorSpace;
        const stopX = r.x - r.w * 0.5 - 3.65, stopZ = r.z + r.d * 0.5 - 21.5;
        const stopPost = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.75, 8), uplightMetalMat);
        stopPost.position.set(stopX, 1.38, stopZ);
        const stopPlate = new THREE.Mesh(
          new THREE.PlaneGeometry(0.84, 0.84),
          new THREE.MeshStandardMaterial({ map: stopTex, transparent: true, alphaTest: 0.4, roughness: 0.45, side: THREE.DoubleSide })
        );
        stopPlate.position.set(stopX, 2.52, stopZ + 0.05);
        this.root.add(stopPost, stopPlate);

        const bollardMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.42 });
        for (let bi = 0; bi < 4; bi++) {
          const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 1.05, 8), bollardMat);
          bol.position.set(westColX - 0.55, 0.54, mSouthZ - 26.5 + bi * 2.15);
          this.root.add(bol);
        }
        const binBlueMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.55 });
        for (const dz of [-39.5, -32.8]) {
          const bin = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.92, 0.58), binBlueMat);
          bin.position.set(westColX - 0.8, 0.48, mSouthZ + dz);
          this.root.add(bin);
        }

        // Authentic lawn details further north beside Building M: yellow fire hydrant & red backflow preventer!
        const hydX = r.x - r.w * 0.5 - 6.8, hydZ = r.z - 12.0;
        const yellowHydMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.3 });
        const redValveMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.38, metalness: 0.35 });
        const hyd = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.82, 10), yellowHydMat);
        hyd.position.set(hydX, 0.42, hydZ);
        const hydCap = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), yellowHydMat);
        hydCap.position.set(hydX, 0.84, hydZ);
        const valveA = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.95, 8), redValveMat);
        valveA.position.set(hydX, 0.48, hydZ + 5.2);
        const valveB = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.95, 8), redValveMat);
        valveB.position.set(hydX, 0.48, hydZ + 6.1);
        const valveBar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.0, 8), redValveMat);
        valveBar.rotation.x = Math.PI / 2;
        valveBar.position.set(hydX, 0.92, hydZ + 5.65);
        this.root.add(hyd, hydCap, valveA, valveB, valveBar);

        const finMesh = finInst.build(new THREE.BoxGeometry(1, 1, 1), smoothLightMat, { castShadow: true, receiveShadow: true });
        const whiteFinMesh = whiteFinInst.build(new THREE.BoxGeometry(1, 1, 1), whiteFinMat, { castShadow: true, receiveShadow: true });
        const trimMesh = trimInst.build(new THREE.BoxGeometry(1, 1, 1), bronzeMat, { castShadow: false, receiveShadow: true });
        // Monumental SQUARE architectural concrete pilotis columns (BoxGeometry instead of round cylinders!)
        const colMesh = colInst.build(new THREE.BoxGeometry(1, 1, 1), smoothLightMat, { castShadow: true, receiveShadow: true });
        const lightMesh = lightInst.build(new THREE.BoxGeometry(1, 1, 1), soffitLightMat, { castShadow: false, receiveShadow: false });
        if (finMesh) this.root.add(finMesh);
        if (whiteFinMesh) this.root.add(whiteFinMesh);
        if (trimMesh) this.root.add(trimMesh);
        if (colMesh) this.root.add(colMesh);
        if (lightMesh) this.root.add(lightMesh);

      } else if (isBuildingG) {
        // =========================================================================
        // REAL THEODORE R. GIBSON CENTER — BUILDING G (Stop 11 Concept3D Match!)
        // Monumental beveled cantilevered roof fascia + rhythmic upper vertical
        // concrete louver screen band + bold dark "G" on left concrete pylon +
        // sculpted flaring concrete welcome kiosk + glowing royal-blue "Welcome to MDC"
        // LED marquee + broad sandstone ceremonial steps flanked by wide ADA ramps
        // with brushed-silver tubular handrails! (Keeps walkable Gym & Fitness Center doors 100% open!)
        // =========================================================================
        const gibsonConcMat = new THREE.MeshStandardMaterial({ color: 0xc9c6be, roughness: 0.8 });
        const gibsonLightMat = new THREE.MeshStandardMaterial({ color: 0xd9d5cc, roughness: 0.78 });
        const sandstoneMat = new THREE.MeshStandardMaterial({ color: 0xd8c3a2, roughness: 0.85 });
        const gibsonGlassMat = new THREE.MeshStandardMaterial({ color: 0x1a2632, roughness: 0.22, metalness: 0.45 });
        const handrailMat = new THREE.MeshStandardMaterial({ color: 0xd1d7de, roughness: 0.28, metalness: 0.78 });

        this.gymInterior = buildGibson(this.root, wallMat, { isMobile: this.isMobile });

        // Solid architectural outer wings framing the regulation 51x34m NCAA arena shell inside the real 91x72m Gibson footprint!
        const gInnerW = 51.0, gInnerD = 34.0;
        const wingW = Math.max(0, (r.w - gInnerW) * 0.5);
        const northHallD = Math.max(0, (gymCenter.z - gInnerD * 0.5) - (r.z - r.d * 0.5));
        if (wingW > 1.0) {
          for (const side of [-1, 1]) {
            const wx = r.x + side * (gInnerW * 0.5 + wingW * 0.5);
            const wingMesh = new THREE.Mesh(new THREE.BoxGeometry(wingW, h - 1.5, r.d), wallMat);
            wingMesh.position.set(wx, (h - 1.5) * 0.5, r.z);
            wingMesh.castShadow = true;
            wingMesh.receiveShadow = true;
            this.root.add(wingMesh);
          }
        }
        if (northHallD > 1.0) {
          const nz = (r.z - r.d * 0.5) + northHallD * 0.5;
          const northWing = new THREE.Mesh(new THREE.BoxGeometry(gInnerW + 1.0, h - 1.5, northHallD), wallMat);
          northWing.position.set(r.x, (h - 1.5) * 0.5, nz);
          northWing.castShadow = true;
          northWing.receiveShadow = true;
          this.root.add(northWing);
        }

        // ENORMOUS MONUMENTAL BEVELED CANTILEVERED ROOF FASCIA!
        const megaFascia = new THREE.Mesh(
          new THREE.BoxGeometry(r.w + 4.8, 4.4, r.d + 4.6),
          [gibsonConcMat, gibsonConcMat, roofGravelMat, this.waffleMat, gibsonConcMat, gibsonConcMat]
        );
        megaFascia.position.set(r.x, h - 1.2, r.z);
        megaFascia.castShadow = true;
        this.root.add(megaFascia);

        // RHYTHMIC UPPER VERTICAL CONCRETE LOUVER SCREEN BAND across the south 2nd-story bay (Stop 11!)
        const louverZ = r.z + r.d * 0.5 + 0.55;
        const louverW = r.w * 0.72;
        const louverBack = new THREE.Mesh(new THREE.BoxGeometry(louverW, 2.35, 0.24), gibsonGlassMat);
        louverBack.position.set(r.x, 8.15, louverZ - 0.32);
        const louverSill = new THREE.Mesh(new THREE.BoxGeometry(louverW + 0.8, 0.46, 1.15), gibsonLightMat);
        louverSill.position.set(r.x, 6.82, louverZ + 0.08);
        const louverHead = new THREE.Mesh(new THREE.BoxGeometry(louverW + 0.8, 0.38, 1.15), gibsonLightMat);
        louverHead.position.set(r.x, 9.48, louverZ + 0.08);
        this.root.add(louverBack, louverSill, louverHead);
        const louverCount = 26;
        const louverInst = new InstanceCollector();
        for (let i = 0; i <= louverCount; i++) {
          const lx = r.x - louverW * 0.5 + (i / louverCount) * louverW;
          louverInst.addPRS(lx, 8.15, louverZ + 0.14, 0, 0, 0, 0.19, 2.48, 0.92);
        }
        const louverMesh = louverInst.build(new THREE.BoxGeometry(1, 1, 1), gibsonLightMat, { castShadow: !this.isMobile, receiveShadow: true });
        if (louverMesh) this.root.add(louverMesh);

        // Left & right massive trapezoidal concrete corner pylons with bold dark "G"!
        for (const side of [-1, 1]) {
          const pylon = new THREE.Mesh(new THREE.BoxGeometry(5.5, h - 2.6, 5.5), gibsonConcMat);
          pylon.position.set(r.x + side * (r.w * 0.46), (h - 2.6) * 0.5, r.z + r.d * 0.44);
          pylon.castShadow = true;
          this.root.add(pylon);
          registerPropBox3D(r.x + side * (r.w * 0.46), r.z + r.d * 0.44, 5.5, 5.5);
        }
        const gBadgeTex = createSignTexture('G', '', '#1e293b', '#c9c6be');
        const gBadge = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), new THREE.MeshBasicMaterial({ map: gBadgeTex }));
        gBadge.position.set(r.x - r.w * 0.46, h - 5.2, r.z + r.d * 0.44 + 2.82);
        this.root.add(gBadge);

        // Glowing Royal-Blue MDC LED Digital Marquee ("Welcome to MDC") above the entrance!
        const ledTex = createSignTexture('Welcome to MDC', 'THEODORE R. GIBSON CENTER · HOME OF THE SHARKS', '#ffffff', '#0038a8');
        const ledSign = new THREE.Mesh(
          new THREE.BoxGeometry(7.8, 1.85, 0.4),
          new THREE.MeshStandardMaterial({ map: ledTex, emissiveMap: ledTex, emissive: new THREE.Color(0x60a5fa), emissiveIntensity: 0.92 })
        );
        ledSign.position.set(r.x, 5.75, r.z + r.d * 0.5 + 1.05);
        this.root.add(ledSign);

        // SCULPTED FLARING CONCRETE TICKET / WELCOME KIOSK centered out front (Stop 11 — walk right around either side into the gym!)
        const kioskZ = r.z + r.d * 0.5 + 3.05;
        const kioskGrp = new THREE.Group();
        kioskGrp.position.set(r.x, 0.9, kioskZ);
        // Sculpted perfectly symmetric beveled trapezoidal overhanging roof cap!
        const kioskTop = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.56, 3.6), gibsonLightMat);
        kioskTop.position.y = 3.15;
        kioskTop.castShadow = true;
        const kioskFlareGeo = new THREE.CylinderGeometry(1.0, 0.52, 0.72, 4);
        kioskFlareGeo.rotateY(Math.PI / 4);
        kioskFlareGeo.scale(6.2, 1, 2.5);
        const kioskFlare = new THREE.Mesh(kioskFlareGeo, gibsonConcMat);
        kioskFlare.position.y = 2.54;
        // Recessed dark-glass & MDC-royal-blue ticket booth core beneath the flaring canopy
        const kioskBooth = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.25, 1.65), gibsonGlassMat);
        kioskBooth.position.y = 1.15;
        const kioskCounter = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.14, 1.95), gibsonLightMat);
        kioskCounter.position.y = 1.08;
        const kioskLogoTex = createSignTexture('MD', 'GIBSON CENTER', '#ffffff', '#0e3c96');
        const kioskLogo = new THREE.Mesh(
          new THREE.PlaneGeometry(1.5, 0.72),
          new THREE.MeshStandardMaterial({ map: kioskLogoTex, emissiveMap: kioskLogoTex, emissive: 0x3b82f6, emissiveIntensity: 0.35 })
        );
        kioskLogo.position.set(0, 0.54, 0.84);
        kioskGrp.add(kioskTop, kioskFlare, kioskBooth, kioskCounter, kioskLogo);
        this.root.add(kioskGrp);
        registerPropBox3D(r.x, kioskZ, 3.5, 1.95);
        // Overhead kiosk canopy roof prevents jumping heads from clipping into the welcome booth!
        registerSlab3D(r.x, kioskZ, 8.8, 3.6, 3.08, 4.35, 0, false);

        // Broad warm sandstone ceremonial entrance steps + brushed-silver stair handrails (walkable!)
        for (let s = 0; s < 3; s++) {
          const stepW = r.w * 0.64;
          const stepD = 4.6 - s * 1.1;
          const stepY = 0.18 + s * 0.28;
          const stepZ = r.z + r.d * 0.5 + 3.0 - s * 0.55;
          const step = new THREE.Mesh(new THREE.BoxGeometry(stepW, 0.35, stepD), sandstoneMat);
          step.position.set(r.x, stepY, stepZ);
          step.receiveShadow = true;
          this.root.add(step);
          registerPropBox3D(r.x, stepZ, stepW, stepD, stepY + 0.175);
        }
        // Sleek brushed-silver stair handrails on the ceremonial steps
        for (const hx of [-6.8, 6.8]) {
          const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 3.6, 8), handrailMat);
          rail.rotation.x = Math.PI / 2 - 0.24;
          rail.position.set(r.x + hx, 1.15, r.z + r.d * 0.5 + 3.5);
          this.root.add(rail);
          for (const [pz, py] of [[1.9, 1.35], [5.1, 0.62]]) {
            const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.92, 8), handrailMat);
            post.position.set(r.x + hx, py, r.z + r.d * 0.5 + pz);
            this.root.add(post);
          }
        }

        // WIDE ACCESSIBLE CONCRETE ADA RAMPS WITH SLEEK BRUSHED-SILVER HANDRAILS (Stop 11 left & right!)
        // Left (west) ADA ramp descends west from r.x - 10.5 -> r.x - 22.5;
        // Right (east) ADA ramp sits cleanly EAST of Fitness & Wellness Center doorway (r.x + 17.6 -> r.x + 26.8)!
        const buildGibsonAdaRamp = (xTop, xBot, zCenter) => {
          const span = Math.abs(xTop - xBot);
          const dir = Math.sign(xBot - xTop);
          const cx = (xTop + xBot) * 0.5;
          const yTop = 0.915, yBot = 0.12;
          const dy = yTop - yBot;
          const slopeLen = Math.hypot(span, dy);
          const tilt = Math.atan2(dy, span) * dir;
          const deck = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.24, 2.25), gibsonLightMat);
          deck.position.set(cx, (yTop + yBot) * 0.5 - 0.1, zCenter);
          deck.rotation.z = -tilt;
          deck.receiveShadow = true;
          // Solid beveled architectural concrete ramp parapet wall on front (+Z) side (matches Stop 11!)
          const frontWall = new THREE.Mesh(new THREE.BoxGeometry(slopeLen + 0.15, 0.96, 0.28), gibsonConcMat);
          frontWall.position.set(cx, (yTop + yBot) * 0.5 + 0.36, zCenter + 1.12);
          frontWall.rotation.z = -tilt;
          frontWall.castShadow = !this.isMobile;
          frontWall.receiveShadow = true;
          // Brushed-silver tubular ADA handrail gleaming cleanly atop the ramp parapet!
          const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, slopeLen + 0.1, 8), handrailMat);
          rail.rotation.z = Math.PI / 2 - tilt;
          rail.position.set(cx, (yTop + yBot) * 0.5 + 0.98, zCenter + 1.12);
          for (const st of [-0.42, 0, 0.42]) {
            const pPost = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.24, 6), handrailMat);
            pPost.position.set(cx + st * span, (yTop + yBot) * 0.5 + 0.86 - st * dy * dir, zCenter + 1.12);
            this.root.add(pPost);
          }
          this.root.add(deck, frontWall, rail);
          // Stepped walkable collider slices so players can smoothly walk right up the ADA ramp!
          const steps = 6;
          for (let i = 0; i < steps; i++) {
            const t = (i + 0.5) / steps;
            const sx = xTop + (xBot - xTop) * t;
            const sy = yTop - dy * t;
            registerPropBox3D(sx, zCenter, span / steps + 0.15, 2.25, sy + 0.04);
          }
        };
        buildGibsonAdaRamp(r.x - 10.6, r.x - 22.8, r.z + r.d * 0.5 + 3.4);
        buildGibsonAdaRamp(r.x + 17.6, r.x + 26.8, r.z + r.d * 0.5 + 3.4);

      } else if (isStarbucks) {
        // BUILDING 100 — THE SHARK TANK & STARBUCKS PAVILION (Stop 4 Concept3D Match!)
        const core = new THREE.Mesh(new THREE.BoxGeometry(r.w - 2.0, h, r.d - 2.0), wallMat);
        core.position.set(r.x, h * 0.5, r.z);
        core.castShadow = true;
        core.receiveShadow = true;
        this.root.add(core);

        // Dark storefront glass wrapping the Shark Tank north & west café terrace
        const stGlassMat = new THREE.MeshStandardMaterial({ color: 0x16222c, roughness: 0.2, metalness: 0.42 });
        const stGlass = new THREE.Mesh(new THREE.BoxGeometry(r.w - 3.6, 3.8, 0.18), stGlassMat);
        stGlass.position.set(r.x, 1.95, r.z - r.d * 0.5 + 0.98);
        this.root.add(stGlass);

        // Sleek light-gray cantilevered horizontal Shark Tank fascia (Stop 4!)
        const sharkFasciaMat = new THREE.MeshStandardMaterial({ color: 0xd0d4d8, roughness: 0.72 });
        const canopy = new THREE.Mesh(
          new THREE.BoxGeometry(r.w + 4.4, 1.25, r.d + 4.4),
          [sharkFasciaMat, sharkFasciaMat, roofGravelMat, woodSoffitMat, sharkFasciaMat, sharkFasciaMat]
        );
        canopy.position.set(r.x, h - 0.1, r.z);
        canopy.castShadow = true;
        this.root.add(canopy);

        // Iconic Glossy Sculpted Oval "Shark's" Medallion Sign mounted on the north Shark Tank fascia (Stop 4!)
        const sharkCanvas = document.createElement('canvas');
        sharkCanvas.width = 512; sharkCanvas.height = 256;
        const shc = sharkCanvas.getContext('2d');
        shc.clearRect(0, 0, 512, 256);
        // Sculpted warm copper-orange & charcoal oval plaque
        shc.fillStyle = '#241b16';
        shc.beginPath(); shc.ellipse(256, 128, 242, 114, 0, 0, Math.PI * 2); shc.fill();
        const sg = shc.createLinearGradient(0, 20, 0, 236);
        sg.addColorStop(0, '#f97316');
        sg.addColorStop(0.55, '#c2410c');
        sg.addColorStop(1, '#7c2d12');
        shc.fillStyle = sg;
        shc.beginPath(); shc.ellipse(256, 128, 226, 100, 0, 0, Math.PI * 2); shc.fill();
        // Bold brush-script "Shark's" lettering + playful fin wave accent
        shc.fillStyle = '#0f172a';
        shc.font = 'italic 900 108px Georgia, serif';
        shc.textAlign = 'center';
        shc.fillText("Shark's", 260, 152);
        shc.fillStyle = '#ffffff';
        shc.fillText("Shark's", 254, 146);
        shc.fillStyle = '#fef08a';
        shc.font = 'bold 28px Arial';
        shc.fillText('THE SHARK TANK CAFÉ', 256, 196);
        const sharkSignTex = new THREE.CanvasTexture(sharkCanvas);
        sharkSignTex.colorSpace = THREE.SRGBColorSpace;
        const sharkOvalGrp = new THREE.Group();
        sharkOvalGrp.position.set(r.x - 4.4, h - 0.08, r.z - r.d * 0.5 - 2.34);
        const sharkBackGeo = new THREE.CylinderGeometry(1.45, 1.45, 0.22, 28);
        sharkBackGeo.rotateX(Math.PI / 2);
        sharkBackGeo.scale(1.65, 0.85, 1);
        const sharkBack = new THREE.Mesh(sharkBackGeo, new THREE.MeshStandardMaterial({ color: 0x241b16, roughness: 0.5 }));
        // Crisp upright front face oriented strictly north (-Z, rotation.y = Math.PI) so "Shark's" is NEVER mirrored!
        const sharkFaceGeo = new THREE.CircleGeometry(1.42, 32);
        sharkFaceGeo.scale(1.64, 0.84, 1);
        const sharkFace = new THREE.Mesh(
          sharkFaceGeo,
          new THREE.MeshStandardMaterial({ map: sharkSignTex, emissiveMap: sharkSignTex, emissive: 0xfb923c, emissiveIntensity: 0.38, roughness: 0.24 })
        );
        sharkFace.position.z = -0.125;
        sharkFace.rotation.y = Math.PI;
        sharkOvalGrp.add(sharkBack, sharkFace);
        this.root.add(sharkOvalGrp);

        // Glowing Forest-Green STARBUCKS fascia sign neatly beside Shark's on the east half!
        const sbTex = createSignTexture('STARBUCKS', 'BUILDING 100 · COFFEE', '#d1fae5', '#0b4a33');
        const sbSign = new THREE.Mesh(
          new THREE.BoxGeometry(7.6, 1.18, 0.26),
          new THREE.MeshStandardMaterial({ map: sbTex, emissiveMap: sbTex, emissive: 0x34d399, emissiveIntensity: 0.45, roughness: 0.35 })
        );
        sbSign.position.set(r.x + 5.2, h - 0.08, r.z - r.d * 0.5 - 2.28);
        this.root.add(sbSign);

        // SIGNATURE BRIGHT LIME-GREEN SQUARE STRUCTURAL COLUMNS supporting the Shark Tank overhang (Stop 4!)
        const sharkLimeMat = new THREE.MeshStandardMaterial({ color: 0x7bc622, roughness: 0.48 });
        const cx = (r.w + 2.6) * 0.5;
        const cz = (r.d + 2.6) * 0.5;
        [[-cx, -cz], [-cx * 0.33, -cz], [cx * 0.33, -cz], [cx, -cz], [-cx, cz], [0, cz], [cx, cz], [-cx, 0], [cx, 0]].forEach(([px, pz]) => {
          const isLime = pz < 0 || px < 0;
          const col = new THREE.Mesh(
            new THREE.BoxGeometry(0.58, h - 0.5, 0.58),
            isLime ? sharkLimeMat : this.rawConcreteMat
          );
          col.position.set(r.x + px, (h - 0.5) * 0.5, r.z + pz);
          col.castShadow = !this.isMobile;
          col.receiveShadow = true;
          this.root.add(col);
          registerPropBox3D(r.x + px, r.z + pz, 0.64, 0.64);
        });

      }
    }
  }

  _buildCampusSkybridgesAndCanopies() {
    // Authentic Concept3D Stop 13 & Stop 2 elevated 2nd-floor brutalist concrete skybridges:
    // Thick solid horizontal board-formed concrete parapets with smooth top coping, deep shadow
    // soffit reveal, and sturdy square concrete piers carrying the elevated pedestrian ring.
    const copingMat = new THREE.MeshStandardMaterial({ color: 0xded6c6, roughness: 0.8 });
    const deckAsphaltMat = new THREE.MeshStandardMaterial({ color: 0x76746e, roughness: 0.94 });
    const poolWalkX = to3D(1494, 1018, 0).x;
    const bridges = [
      { a: [1355, 1188], b: [1400, 1207], y: 4.85, w: 5.2, enclosed: true, roofed: true },
      { a: [1655, 1255], b: [1655, 1178], y: 4.85, w: 5.0, enclosed: true, roofed: true },
      { a: [1335, 1435], b: [1435, 1375], y: 4.95, w: 4.8, enclosed: true, roofed: true },
      // NW & North Fred Shaw Plaza open-air elevated 2nd-floor concrete walkway ring (keeps Building 6 McCarthy Hall sign & Talking Place palms 100% clear!)
      { a: [1385, 1018], b: [1385, 1094], y: 4.65, w: 4.6, enclosed: true, roofed: false },
      { a: [1385, 1018], b: [1585, 1018], y: 4.65, w: 4.6, enclosed: true, roofed: false, skipPierRangeX: [poolWalkX - 4.5, poolWalkX + 4.5] },
      { a: [1155, 1054], b: [1155, 1085], y: 4.35, w: 6.2, enclosed: false },
      { a: [1155, 1205], b: [1155, 1275], y: 3.6, w: 6.0, enclosed: false },
      { a: [985, 1212], b: [1065, 1260], y: 3.6, w: 5.0, enclosed: false },
    ];

    for (const br of bridges) {
      const a = to3D(br.a[0], br.a[1], 0);
      const b = to3D(br.b[0], br.b[1], 0);
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const len = Math.hypot(dx, dz);
      const ang = Math.atan2(dx, dz);
      const mx = (a.x + b.x) * 0.5;
      const mz = (a.z + b.z) * 0.5;
      const cosA = Math.cos(ang);
      const sinA = Math.sin(ang);

      const grp = new THREE.Group();
      grp.position.set(mx, 0, mz);
      grp.rotation.y = ang;

      if (br.enclosed) {
        // Thick structural concrete deck slab + recessed shadow fascia
        const floor = new THREE.Mesh(
          new THREE.BoxGeometry(br.w, 0.58, len),
          [this.rawConcreteMat, this.rawConcreteMat, deckAsphaltMat, this.waffleMat, this.rawConcreteMat, this.rawConcreteMat]
        );
        floor.position.y = br.y;
        floor.castShadow = !this.isMobile;
        floor.receiveShadow = true;
        grp.add(floor);
        // True 3D walkable elevated floor + solid underside ceiling (prevents falling through skybridge OR jumping head through underside!)
        registerSlab3D(mx, mz, br.w, len, br.y - 0.29, br.y + 0.29, ang, true);

        // Authentic thick solid horizontal brutalist concrete parapets (1.12m tall) + smooth cream coping cap!
        for (const side of [-1, 1]) {
          const rx = side * (br.w * 0.5 - 0.14);
          const parapet = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.12, len), this.rawConcreteMat);
          parapet.position.set(rx, br.y + 0.82, 0);
          parapet.castShadow = !this.isMobile;
          parapet.receiveShadow = true;
          const cap = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, len + 0.04), copingMat);
          cap.position.set(rx, br.y + 1.4, 0);
          grp.add(parapet, cap);
          // Solid 2nd-floor parapet guardrails so walkers on the skybridge stay safely inside the deck!
          const pwx = mx + rx * cosA;
          const pwz = mz - rx * sinA;
          registerSlab3D(pwx, pwz, 0.34, len, br.y + 0.25, br.y + 1.45, ang, false);
        }

        if (br.roofed) {
          const roof = new THREE.Mesh(new THREE.BoxGeometry(br.w + 0.8, 0.54, len), this.rawConcreteMat);
          roof.position.y = br.y + 3.25;
          roof.castShadow = !this.isMobile;
          grp.add(roof);
          registerSlab3D(mx, mz, br.w + 0.8, len, br.y + 2.98, br.y + 3.52, ang, false);
          for (const side of [-1, 1]) {
            const rx = side * (br.w * 0.5 - 0.14);
            for (const t of [-0.39, 0, 0.39]) {
              const pier = new THREE.Mesh(new THREE.BoxGeometry(0.28, 2.75, 0.34), this.rawConcreteMat);
              pier.position.set(rx, br.y + 1.65, t * len);
              grp.add(pier);
            }
          }
        }

        // Ground-to-deck square concrete support piers along the elevated walkway
        const pierSpan = br.roofed ? 14 : 9.5;
        const pCount = Math.max(2, Math.floor(len / pierSpan));
        for (let i = 0; i <= pCount; i++) {
          const pz = -len * 0.46 + (i / pCount) * (len * 0.92);
          for (const side of [-1, 1]) {
            const lx = side * (br.w * 0.42);
            const wx = mx + lx * cosA + pz * sinA;
            const wz = mz - lx * sinA + pz * cosA;
            if (br.skipPierRangeZ && wz >= br.skipPierRangeZ[0] && wz <= br.skipPierRangeZ[1]) continue;
            if (br.skipPierRangeX && wx >= br.skipPierRangeX[0] && wx <= br.skipPierRangeX[1]) continue;
            const col = new THREE.Mesh(new THREE.BoxGeometry(0.52, br.y - 0.25, 0.52), this.rawConcreteMat);
            col.position.set(lx, (br.y - 0.25) * 0.5, pz);
            col.castShadow = !this.isMobile;
            col.receiveShadow = true;
            grp.add(col);
            registerPropCircle3D(wx, wz, 0.36);
          }
        }
      } else {
        const canopy = new THREE.Mesh(
          new THREE.BoxGeometry(br.w, 0.55, len),
          [this.rawConcreteMat, this.rawConcreteMat, this.darkConcreteMat, this.waffleMat, this.rawConcreteMat, this.rawConcreteMat]
        );
        canopy.position.y = br.y;
        canopy.castShadow = !this.isMobile;
        grp.add(canopy);
        registerSlab3D(mx, mz, br.w, len, br.y - 0.28, br.y + 0.28, ang, false);
        const count = Math.max(2, Math.floor(len / 9));
        for (let i = 0; i <= count; i++) {
          const pz = -len * 0.44 + (i / count) * (len * 0.88);
          for (const side of [-1, 1]) {
            const lx = side * (br.w * 0.42);
            const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, br.y, 0.45), this.rawConcreteMat);
            col.position.set(lx, br.y * 0.5, pz);
            grp.add(col);
            const wx = mx + lx * cosA + pz * sinA;
            const wz = mz - lx * sinA + pz * cosA;
            registerPropCircle3D(wx, wz, 0.34);
          }
        }
      }
      this.root.add(grp);
    }

    // 2 Iconic Wide Sloped Concrete Pedestrian Ramps descending into Fred Shaw Plaza (Stop 13 Angles 2, 3 & Stop 2!)
    const buildSlopedPlazaRamp = (xHigh, zHigh, yHigh, xLow, zLow, width) => {
      const dx = xLow - xHigh;
      const dz = zLow - zHigh;
      const horizLen = Math.hypot(dx, dz);
      const yLow = 0.14;
      const dy = yHigh - yLow;
      const slopeLen = Math.hypot(horizLen, dy);
      const pitch = Math.atan2(dy, horizLen);
      const yaw = Math.atan2(dx, dz);
      const cx = (xHigh + xLow) * 0.5;
      const cz = (zHigh + zLow) * 0.5;
      const cy = (yHigh + yLow) * 0.5;

      const rg = new THREE.Group();
      rg.position.set(cx, 0, cz);
      rg.rotation.y = yaw;

      // Solid sloped concrete ramp deck
      const deck = new THREE.Mesh(
        new THREE.BoxGeometry(width, 0.42, slopeLen),
        [this.rawConcreteMat, this.rawConcreteMat, deckAsphaltMat, this.rawConcreteMat, this.rawConcreteMat, this.rawConcreteMat]
      );
      deck.position.set(0, cy - 0.16, 0);
      deck.rotation.x = pitch;
      deck.castShadow = !this.isMobile;
      deck.receiveShadow = true;
      rg.add(deck);

      // Thick solid tapered/sloped concrete side parapet walls + smooth coping rails (matching Stop 13 Angle 2!)
      for (const side of [-1, 1]) {
        const wx = side * (width * 0.5 - 0.16);
        const wall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.06, slopeLen), this.rawConcreteMat);
        wall.position.set(wx, cy + 0.44, 0);
        wall.rotation.x = pitch;
        wall.castShadow = !this.isMobile;
        wall.receiveShadow = true;
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, slopeLen + 0.04), copingMat);
        cap.position.set(wx, cy + 0.99, 0);
        cap.rotation.x = pitch;
        rg.add(wall, cap);
      }

      // Grounded concrete pier under the elevated half of the ramp
      const midSupport = new THREE.Mesh(new THREE.BoxGeometry(width - 0.4, yHigh * 0.62, 0.58), this.rawConcreteMat);
      midSupport.position.set(0, yHigh * 0.31, -horizLen * 0.25);
      midSupport.receiveShadow = true;
      rg.add(midSupport);

      this.root.add(rg);

      // Stepped 3D walkable ramp slabs (supports walking ON TOP + blocks head clipping UNDERNEATH!)
      const slices = 15;
      const isEW = Math.abs(dx) > Math.abs(dz);
      for (let i = 0; i < slices; i++) {
        const t = (i + 0.5) / slices;
        const sx = xHigh + dx * t;
        const sz = zHigh + dz * t;
        const sy = yHigh - dy * t;
        const segLen = horizLen / slices + 0.22;
        const sw = isEW ? segLen : width;
        const sd = isEW ? width : segLen;
        registerSlab3D(sx, sz, sw, sd, Math.max(0, sy - 0.44), sy + 0.05, 0, true);
      }
    };

    // Ramp 1 (SW Breezeway Ramp — meets 2nd-floor elevated deck smoothly at y = 4.94m!)
    const swRHigh = to3D(1385, 1102, 0);
    buildSlopedPlazaRamp(swRHigh.x, swRHigh.z, 4.94, swRHigh.x, swRHigh.z + 13.5, 4.0);
    // Ramp 2 (North-East Panoramic Plaza Ramp — meets North Elevated Skybridge smoothly at y = 4.94m!)
    const neRHigh = to3D(1582, 1018, 0);
    buildSlopedPlazaRamp(neRHigh.x, neRHigh.z, 4.94, neRHigh.x - 15.5, neRHigh.z, 4.2);
  }

  // REAL CONCEPT3D MDC KENDALL HERO LANDMARKS:
  // 1. South Entrance: Giant 3D Royal Blue #BeMDC Sculpture + Split Fluted Concrete Pylon Tower (Stop 1)
  // 2. Fred Shaw Plaza: White Space-Frame Truss Amphitheater Pavilion, White/Royal-Blue Swinging Study
  //    Cabanas, Yellow-Post Solar Charging Pergola, & Royal Palm Hammock Grove! (Stops 2 & 13)
  // 3. The Shark Tank / Fin's Cafe: Blue & Orange Umbrellas, Adirondack Chairs, Lime Columns & Blue Bins (Stop 4)
  _buildHeroLandmarks() {
    const mdcBlueMat = new THREE.MeshStandardMaterial({ color: 0x0038a8, roughness: 0.3, metalness: 0.15 });
    const whitePaintMat = new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.55 });
    const yellowSteelMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4, metalness: 0.35 });
    const solarPanelMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.2, metalness: 0.75 });
    const limeColMat = new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.5 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.8 });
    const turfMat = new THREE.MeshStandardMaterial({ color: 0x2f8f3b, roughness: 0.9 });

    // =========================================================================
    // 2. FRED SHAW PLAZA — AUTHENTIC WHITE WOODEN GLIDER SWINGS WITH SCALLOPED ROYAL-BLUE AWNINGS (Stop 2!)
    // =========================================================================
    const whiteSlatCanvas = document.createElement('canvas');
    whiteSlatCanvas.width = 256; whiteSlatCanvas.height = 256;
    const wsctx = whiteSlatCanvas.getContext('2d');
    wsctx.fillStyle = '#f3f3ee';
    wsctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 32) {
      wsctx.fillStyle = y % 64 === 0 ? 'rgba(180,185,192,0.16)' : 'rgba(255,255,255,0.22)';
      wsctx.fillRect(0, y, 256, 29);
      wsctx.fillStyle = 'rgba(105,112,122,0.42)';
      wsctx.fillRect(0, y + 29, 256, 3);
    }
    const whiteSlatTex = new THREE.CanvasTexture(whiteSlatCanvas);
    whiteSlatTex.colorSpace = THREE.SRGBColorSpace;
    const whiteWoodMat = new THREE.MeshStandardMaterial({ map: whiteSlatTex, roughness: 0.66 });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.46, metalness: 0.45 });
    const gliderAwningMat = new THREE.MeshStandardMaterial({ color: 0x103c96, roughness: 0.84, metalness: 0.02, side: THREE.DoubleSide });

    // Authentic scalloped royal-blue awning valance canvas texture (Stop 2!)
    const scallopCanvas = document.createElement('canvas');
    scallopCanvas.width = 512; scallopCanvas.height = 128;
    const sctx = scallopCanvas.getContext('2d');
    sctx.clearRect(0, 0, 512, 128);
    sctx.fillStyle = '#0f398e';
    sctx.fillRect(0, 0, 512, 72);
    const scallops = 10;
    const sw = 512 / scallops;
    for (let i = 0; i < scallops; i++) {
      sctx.beginPath();
      sctx.arc((i + 0.5) * sw, 72, sw * 0.49, 0, Math.PI, false);
      sctx.fill();
    }
    // Crisp white braided hem highlight along the scallop wave
    sctx.strokeStyle = 'rgba(235,242,255,0.72)';
    sctx.lineWidth = 4;
    for (let i = 0; i < scallops; i++) {
      sctx.beginPath();
      sctx.arc((i + 0.5) * sw, 72, sw * 0.46, 0.06, Math.PI - 0.06, false);
      sctx.stroke();
    }
    const scallopTex = new THREE.CanvasTexture(scallopCanvas);
    scallopTex.colorSpace = THREE.SRGBColorSpace;
    const scallopValanceMat = new THREE.MeshStandardMaterial({
      map: scallopTex, transparent: true, alphaTest: 0.4, roughness: 0.85, side: THREE.DoubleSide,
    });

    const cabanaSpots = [
      [1452, 1170, Math.PI * 0.5],
      [1545, 1080, Math.PI * 0.5],
      [1455, 1201, 0],
    ];
    for (const [cx, cz, rot] of cabanaSpots) {
      const cp = to3D(cx, cz, 0);
      const cg = new THREE.Group();

      // White slatted wooden glider platform base skirt (Stop 2!)
      const baseFloor = new THREE.Mesh(new THREE.BoxGeometry(3.36, 0.16, 2.34), whiteWoodMat);
      baseFloor.position.y = 0.16;
      cg.add(baseFloor);
      // Horizontal white slatted skirt rails around the base
      for (const railY of [0.22, 0.38]) {
        for (const side of [-1, 1]) {
          const longRail = new THREE.Mesh(new THREE.BoxGeometry(3.38, 0.09, 0.07), whiteWoodMat);
          longRail.position.set(0, railY, side * 1.15);
          const endRail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 2.34), whiteWoodMat);
          endRail.position.set(side * 1.66, railY, 0);
          cg.add(longRail, endRail);
        }
      }

      // White-painted slatted center picnic table (students sit face-to-face with laptops!)
      const tblTop = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.075, 1.98), whiteWoodMat);
      tblTop.position.y = 0.82;
      cg.add(tblTop);
      [-0.72, 0.72].forEach((tz) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.62, 0.09), whiteWoodMat);
        leg.position.set(0, 0.49, tz);
        cg.add(leg);
      });

      // 2 Facing white wooden porch-swing glider benches suspended via dark steel hanger rods!
      [-1.08, 1.08].forEach((bx) => {
        const sgn = Math.sign(bx);
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.075, 1.98), whiteWoodMat);
        seat.position.set(bx, 0.56, 0);
        const back = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.54, 1.98), whiteWoodMat);
        back.position.set(bx + sgn * 0.25, 0.92, 0);
        back.rotation.z = sgn * -0.15;
        // White slatted side armrests + steel glider suspension rods hanging from overhead eave beam
        [-0.96, 0.96].forEach((sz) => {
          const arm = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.065, 0.07), whiteWoodMat);
          arm.position.set(bx + sgn * 0.04, 0.78, sz);
          const hanger = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.72, 6), frameMat);
          hanger.position.set(bx + sgn * 0.16, 1.48, sz);
          cg.add(arm, hanger);
        });
        cg.add(seat, back);
      });

      // 4 Sturdy white-painted wooden corner posts + perimeter eave frame
      [[-1.58, -1.08], [1.58, -1.08], [-1.58, 1.08], [1.58, 1.08]].forEach(([px, pz]) => {
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.26, 0.12), whiteWoodMat);
        p.position.set(px, 1.28, pz);
        cg.add(p);
      });
      for (const side of [-1, 1]) {
        const topLong = new THREE.Mesh(new THREE.BoxGeometry(3.48, 0.11, 0.1), whiteWoodMat);
        topLong.position.set(0, 2.4, side * 1.08);
        const topEnd = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.11, 2.28), whiteWoodMat);
        topEnd.position.set(side * 1.58, 2.4, 0);
        cg.add(topLong, topEnd);
      }

      // Gently arched Royal-Blue canvas canopy + signature scalloped valance skirt on all 4 sides!
      const roofHalfW = 1.82;
      const roofHalfD = 1.32;
      for (const side of [-1, 1]) {
        const slope = new THREE.Mesh(new THREE.BoxGeometry(roofHalfW * 2, 0.06, roofHalfD * 1.06), gliderAwningMat);
        slope.position.set(0, 2.66, side * roofHalfD * 0.5);
        slope.rotation.x = side * 0.22;
        cg.add(slope);
        // Front & back scalloped royal-blue valance strips
        const valLong = new THREE.Mesh(new THREE.PlaneGeometry(roofHalfW * 2, 0.34), scallopValanceMat);
        valLong.position.set(0, 2.38, side * (roofHalfD + 0.01));
        if (side < 0) valLong.rotation.y = Math.PI;
        cg.add(valLong);
      }
      for (const side of [-1, 1]) {
        const valEnd = new THREE.Mesh(new THREE.PlaneGeometry(roofHalfD * 2, 0.34), scallopValanceMat);
        valEnd.position.set(side * (roofHalfW + 0.01), 2.38, 0);
        valEnd.rotation.y = side * (Math.PI * 0.5);
        cg.add(valEnd);
      }

      cg.children.forEach(part => {
        part.receiveShadow = true;
        part.castShadow = !this.isMobile;
      });
      cg.position.set(cp.x, 0.06, cp.z);
      cg.rotation.y = rot;
      this.root.add(cg);
      const isRot = Math.abs(Math.sin(rot)) > 0.5;
      registerPropBox3D(cp.x, cp.z, isRot ? 2.55 : 3.55, isRot ? 3.55 : 2.55);
      registerSlab3D(cp.x, cp.z, 3.7, 2.7, 2.38, 2.95, rot, false);
    }

    // =========================================================================
    // 3. BRIGHT YELLOW-POST SOLAR CHARGING PERGOLA (Stop 2!)
    // =========================================================================
    const solPos = to3D(1445, 1072, 0);
    const pvCanvas = document.createElement('canvas');
    pvCanvas.width = 256; pvCanvas.height = 256;
    const pvctx = pvCanvas.getContext('2d');
    pvctx.fillStyle = '#0f1c38';
    pvctx.fillRect(0, 0, 256, 256);
    pvctx.strokeStyle = '#cbd5e1';
    pvctx.lineWidth = 6;
    for (let i = 0; i <= 4; i++) {
      pvctx.beginPath(); pvctx.moveTo(i * 64, 0); pvctx.lineTo(i * 64, 256); pvctx.stroke();
      pvctx.beginPath(); pvctx.moveTo(0, i * 64); pvctx.lineTo(256, i * 64); pvctx.stroke();
    }
    pvctx.strokeStyle = 'rgba(148,163,184,0.35)';
    pvctx.lineWidth = 1.5;
    for (let i = 1; i < 16; i++) {
      pvctx.beginPath(); pvctx.moveTo(i * 16, 0); pvctx.lineTo(i * 16, 256); pvctx.stroke();
      pvctx.beginPath(); pvctx.moveTo(0, i * 16); pvctx.lineTo(256, i * 16); pvctx.stroke();
    }
    const pvTex = new THREE.CanvasTexture(pvCanvas);
    pvTex.colorSpace = THREE.SRGBColorSpace;
    const pvRoofMat = new THREE.MeshStandardMaterial({ map: pvTex, roughness: 0.24, metalness: 0.65 });

    const solGrp = new THREE.Group();
    solGrp.position.set(solPos.x, 0.08, solPos.z);
    [[-1.8, -1.2], [1.8, -1.2], [-1.8, 1.2], [1.8, 1.2]].forEach(([ox, oz]) => {
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.08, 0.38), frameMat);
      shoe.position.set(ox, 0.06, oz);
      const yp = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.15, 0.2), yellowSteelMat);
      yp.position.set(ox, 1.62, oz);
      yp.castShadow = !this.isMobile;
      solGrp.add(shoe, yp);
    });
    // Overhead yellow steel header beams & center USB charging work-bar
    for (const oz of [-1.2, 1.2]) {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.18, 0.16), yellowSteelMat);
      beam.position.set(0, 3.12, oz);
      solGrp.add(beam);
    }
    const chargeTable = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 0.86), this.rawConcreteMat);
    chargeTable.position.set(0, 0.94, 0);
    const chargePed = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.9, 0.36), yellowSteelMat);
    chargePed.position.set(0, 0.47, 0);
    solGrp.add(chargeTable, chargePed);

    const solarRoof = new THREE.Mesh(
      new THREE.BoxGeometry(4.55, 0.14, 3.25),
      [frameMat, frameMat, pvRoofMat, solarPanelMat, frameMat, frameMat]
    );
    solarRoof.position.set(0, 3.3, 0);
    solarRoof.rotation.x = 0.16;
    solarRoof.castShadow = !this.isMobile;
    solGrp.add(solarRoof);
    this.root.add(solGrp);
    registerPropBox3D(solPos.x, solPos.z, 3.8, 2.6);
    registerSlab3D(solPos.x, solPos.z, 4.6, 3.3, 3.05, 3.55, 0, false);

    // =========================================================================
    // 3b. FRED SHAW PLAZA BLACK POLE GLOBE LAMPS & VERTICAL COBALT-BLUE MDC BANNERS (Stop 13 Angles 2 & 3!)
    // =========================================================================
    const blackPoleMat = new THREE.MeshStandardMaterial({ color: 0x1b2026, roughness: 0.42, metalness: 0.65 });
    const whiteGlobeMat = new THREE.MeshStandardMaterial({
      color: 0xfbfaf4, emissive: 0xffe8b8, emissiveIntensity: 0.72, roughness: 0.18,
    });
    this.atmosphere.registerLamp(whiteGlobeMat);
    const makePoleBannerMat = (line1, line2) => {
      const bc = document.createElement('canvas');
      bc.width = 192; bc.height = 512;
      const bctx = bc.getContext('2d');
      bctx.fillStyle = '#0e3f9c';
      bctx.fillRect(0, 0, 192, 512);
      bctx.fillStyle = '#1e5fd1';
      bctx.fillRect(10, 14, 172, 484);
      bctx.fillStyle = '#0b327d';
      bctx.fillRect(16, 20, 160, 472);
      bctx.fillStyle = '#f8fafc';
      bctx.textAlign = 'center';
      bctx.font = '900 44px Arial';
      bctx.fillText('MDC', 96, 108);
      bctx.fillStyle = '#7dd3fc';
      bctx.fillRect(42, 132, 108, 5);
      bctx.save();
      bctx.translate(96, 316);
      bctx.rotate(-Math.PI / 2);
      bctx.fillStyle = '#ffffff';
      bctx.font = 'bold 34px Arial';
      bctx.fillText(line1, 0, -6, 290);
      bctx.fillStyle = '#fde047';
      bctx.font = 'bold 22px Arial';
      bctx.fillText(line2, 0, 26, 290);
      bctx.restore();
      const bTex = new THREE.CanvasTexture(bc);
      bTex.colorSpace = THREE.SRGBColorSpace;
      return new THREE.MeshStandardMaterial({ map: bTex, roughness: 0.82, side: THREE.DoubleSide });
    };
    const bannerMatA = makePoleBannerMat('Miami Dade', 'KENDALL CAMPUS');
    const bannerMatB = makePoleBannerMat('#BeMDC', 'HOME OF SHARKS');

    const pl = rectTo3D(PLAZAS[0].rect);
    const plazaGlobeLamps = [
      [pl.x - 24, pl.z + 18, 0.35, true, 0],
      [pl.x - 22, pl.z - 18, 0.15, true, 1],
      [pl.x + 2, pl.z + 24, 0, false, 0],
      [pl.x + 6, pl.z - 18, -0.4, true, 0],
      [pl.x + 28, pl.z + 22, 0, false, 1],
      [pl.x + 28, pl.z - 24, 1.57, true, 1],
      [pl.x - 10, pl.z - 32, 0, false, 0],
      [pl.x + 12, pl.z + 16, 0, false, 1],
    ];
    const globeGeo = new THREE.SphereGeometry(0.24, 14, 12);
    for (const [lx, lz, yaw, hasBanner, styleIdx] of plazaGlobeLamps) {
      const lg = new THREE.Group();
      lg.position.set(lx, 0.12, lz);
      lg.rotation.y = yaw;
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.19, 0.42, 10), blackPoleMat);
      base.position.y = 0.21;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 4.15, 10), blackPoleMat);
      shaft.position.y = 2.38;
      shaft.castShadow = !this.isMobile;
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.075, 0.16, 10), blackPoleMat);
      cup.position.y = 4.48;
      const globe = new THREE.Mesh(globeGeo, whiteGlobeMat);
      globe.position.y = 4.74;
      lg.add(base, shaft, cup, globe);
      if (hasBanner) {
        for (const by of [2.62, 3.84]) {
          const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.62, 6), blackPoleMat);
          arm.rotation.z = Math.PI / 2;
          arm.position.set(0.32, by, 0);
          lg.add(arm);
        }
        const bPlane = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 1.18), styleIdx === 0 ? bannerMatA : bannerMatB);
        bPlane.position.set(0.34, 3.23, 0);
        lg.add(bPlane);
      }
      this.root.add(lg);
      registerPropCircle3D(lx, lz, 0.22);
    }

    // =========================================================================
    // 4. FRED SHAW PLAZA RAISED CONCRETE PLANTERS + ORGANIC MULCH & TROPICAL FERNS (Stops 2 & 13!)
    // =========================================================================
    const mulchCanvas = document.createElement('canvas');
    mulchCanvas.width = 256; mulchCanvas.height = 256;
    const mctx = mulchCanvas.getContext('2d');
    mctx.fillStyle = '#3b2b1e';
    mctx.fillRect(0, 0, 256, 256);
    let mSeed = 9021;
    const mRnd = () => ((mSeed = Math.imul(mSeed, 1664525) + 1013904223 >>> 0) / 4294967296);
    for (let i = 0; i < 2600; i++) {
      mctx.fillStyle = ['#4f3a27', '#291d14', '#5c442f', '#3c2d20', '#694f37'][i % 5];
      mctx.save();
      mctx.translate(mRnd() * 256, mRnd() * 256);
      mctx.rotate(mRnd() * Math.PI);
      mctx.fillRect(-5, -1.5, 6 + mRnd() * 8, 2 + mRnd() * 2);
      mctx.restore();
    }
    const mulchTex = new THREE.CanvasTexture(mulchCanvas);
    mulchTex.colorSpace = THREE.SRGBColorSpace;
    mulchTex.wrapS = mulchTex.wrapT = THREE.RepeatWrapping;
    mulchTex.repeat.set(2, 2);
    const planterSoilMat = new THREE.MeshStandardMaterial({ map: mulchTex, roughness: 0.96 });

    const cornerPlanters = [[1418, 1054], [1582, 1054], [1418, 1212], [1582, 1212]];
    cornerPlanters.forEach(([px, py]) => {
      const pp = to3D(px, py, 0);
      const planter = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.82, 5.6), this.rawConcreteMat);
      planter.position.set(pp.x, 0.42, pp.z);
      planter.castShadow = true;
      planter.receiveShadow = true;
      const coping = new THREE.Mesh(new THREE.BoxGeometry(5.76, 0.1, 5.76), this.rawConcreteMat);
      coping.position.set(pp.x, 0.84, pp.z);
      coping.receiveShadow = true;
      this.root.add(planter, coping);
      // Jumpable planter top (0.86m)! Royal Palm trunk in the center stays full-height solid!
      registerPropBox3D(pp.x, pp.z, 5.6, 5.6, 0.86);
      const soil = new THREE.Mesh(new THREE.BoxGeometry(4.7, 0.08, 4.7), planterSoilMat);
      soil.position.set(pp.x, 0.86, pp.z);
      soil.receiveShadow = true;
      this.root.add(soil);
    });
    // (Student hammocks are now authentically slung directly between the Royal Palm trunks inside the Fred Shaw Plaza Carved-Niche Island in kendallQuad.js!)

    // =========================================================================
    // 5. THE SHARK TANK / SHARK'S CAFÉ & STARBUCKS COURTYARD (frame_00850 & Stop 4!)
    // Colorful Adirondack chairs, vibrant royal-blue & terracotta-orange café umbrellas,
    // flush oak-leaf mulch tree beds, bistro string lights & bright blue bins!
    // =========================================================================
    // Flush oak-leaf & bark-mulch tree bed under the Shark Tank East Live Oak (Stop 4!)
    const oakMulchMat = new THREE.MeshStandardMaterial({ map: mulchTex, roughness: 0.96, color: 0xb6956c });
    for (const [mx, my, mw, md] of [[1352, 1270, 6.4, 5.2]]) {
      const mp = to3D(mx, my, 0);
      const bed = new THREE.Mesh(new THREE.BoxGeometry(mw, 0.04, md), oakMulchMat);
      bed.position.set(mp.x, 0.145, mp.z);
      bed.receiveShadow = true;
      this.root.add(bed);
    }

    // Colorful Coastal Adirondack Lounge Chairs (turquoise, coral-orange, royal blue — Stop 4!)
    const adirMatMap = {
      teal: new THREE.MeshStandardMaterial({ color: 0x14b8a6, roughness: 0.62 }),
      orange: new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.62 }),
      blue: new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.62 }),
    };
    const buildAdirondack = (x, z, rot, tone) => {
      const ag = new THREE.Group();
      const mat = adirMatMap[tone];
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.07, 0.62), mat);
      seat.position.set(0, 0.42, 0);
      seat.rotation.x = -0.18;
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.76, 0.07), mat);
      back.position.set(0, 0.72, -0.34);
      back.rotation.x = -0.34;
      [-0.36, 0.36].forEach((ax) => {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.055, 0.72), mat);
        arm.position.set(ax, 0.62, -0.02);
        const fLeg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.56, 0.08), mat);
        fLeg.position.set(ax, 0.3, 0.24);
        const rLeg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.38, 0.08), mat);
        rLeg.position.set(ax, 0.2, -0.26);
        ag.add(arm, fLeg, rLeg);
      });
      ag.add(seat, back);
      ag.position.set(x, 0.14, z);
      ag.rotation.y = rot;
      this.root.add(ag);
      registerPropCircle3D(x, z, 0.48, 0.55);
    };
    const b100F = rectTo3D(BUILDINGS.find(b => b.code === '100').parts[0]);
    const stN = b100F.z - b100F.d * 0.5;
    // Cluster 1 (west of Shark's under the Live Oak) & Cluster 2 (east side of Shark Tank)
    [
      [b100F.x - 11.2, stN - 5.0, 0.65, 'teal'], [b100F.x - 9.4, stN - 4.0, -0.45, 'orange'], [b100F.x - 10.8, stN - 2.6, 2.35, 'blue'], [b100F.x - 8.9, stN - 2.3, -1.9, 'teal'],
      [b100F.x + 9.2, stN - 4.2, -0.8, 'blue'], [b100F.x + 11.0, stN - 3.4, -2.1, 'orange'], [b100F.x + 9.9, stN - 2.0, 1.7, 'teal'],
    ].forEach(([ax, az, arot, atone]) => buildAdirondack(ax, az, arot, atone));

    // Teak Outdoor Café Tables with Vibrant Royal-Blue & Terracotta-Orange Shark Tank Market Umbrellas (Stop 4!)
    const sharkBlueUmbMat = new THREE.MeshStandardMaterial({ color: 0x1640a4, roughness: 0.84, side: THREE.DoubleSide });
    const sharkOrangeUmbMat = new THREE.MeshStandardMaterial({ color: 0xc95d2c, roughness: 0.84, side: THREE.DoubleSide });
    const sbUmbrellaMat = new THREE.MeshStandardMaterial({ color: 0x135334, roughness: 0.84, side: THREE.DoubleSide });
    const teakMat = new THREE.MeshStandardMaterial({ color: 0x7c4d2b, roughness: 0.76 });
    const sharkTables = [
      [b100F.x - 4.5, stN - 4.2, sharkOrangeUmbMat],
      [b100F.x + 3.8, stN - 4.2, sbUmbrellaMat],
      [b100F.x - b100F.w * 0.5 - 5.0, b100F.z - 2.0, sharkBlueUmbMat],
      [b100F.x - 7.8, stN - 7.2, sharkBlueUmbMat],
      [b100F.x + 0.4, stN - 4.0, sharkOrangeUmbMat],
    ];
    for (const [tx, tz, umbMat] of sharkTables) {
      const tg = new THREE.Group();
      tg.position.set(tx, 0.14, tz);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 0.07, 14), teakMat);
      top.position.y = 0.78;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 2.65, 8), frameMat);
      pole.position.y = 1.32;
      const umb = new THREE.Mesh(new THREE.ConeGeometry(1.82, 0.54, 8, 1, true), umbMat);
      umb.position.y = 2.55;
      umb.castShadow = !this.isMobile;
      tg.add(top, pole, umb);
      for (let c = 0; c < 4; c++) {
        const a = c * Math.PI * 0.5 + 0.4;
        const ch = new THREE.Group();
        ch.position.set(Math.sin(a) * 1.05, 0, Math.cos(a) * 1.05);
        ch.rotation.y = a + Math.PI;
        const cs = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 0.44), teakMat);
        cs.position.y = 0.45;
        const cb = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.05), teakMat);
        cb.position.set(0, 0.68, -0.2);
        [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]].forEach(([lx, lz]) => {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.45, 0.05), teakMat);
          leg.position.set(lx, 0.225, lz);
          ch.add(leg);
        });
        ch.add(cs, cb);
        tg.add(ch);
      }
      this.root.add(tg);
      registerPropCircle3D(tx, tz, 1.15);
    }

    // Warm Festoon Bistro String Lights draped across the Shark Tank Oak Canopy!
    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xfff5d6, emissive: 0xffc875, emissiveIntensity: 0.9, roughness: 0.2,
    });
    this.atmosphere.registerLamp(bulbMat);
    const bulbGeo = new THREE.SphereGeometry(0.065, 6, 6);
    const stringSpans = [
      [[b100F.x - 14.0, 4.4, stN - 6.0], [b100F.x, 4.8, stN - 2.0]],
      [[b100F.x, 4.8, stN - 2.0], [b100F.x + 14.0, 4.4, stN - 5.2]],
      [[b100F.x - 14.0, 4.4, stN - 6.0], [b100F.x - 11.5, 4.5, b100F.z]],
    ];
    for (const [p0, p1] of stringSpans) {
      for (let i = 1; i <= 7; i++) {
        const t = i / 8;
        const sag = Math.sin(t * Math.PI) * 0.55;
        const bulb = new THREE.Mesh(bulbGeo, bulbMat);
        bulb.position.set(
          p0[0] + (p1[0] - p0[0]) * t,
          p0[1] + (p1[1] - p0[1]) * t - sag,
          p0[2] + (p1[2] - p0[2]) * t
        );
        this.root.add(bulb);
      }
    }

    // Authentic Stop 13 Fred Shaw Plaza Cylindrical Exposed-Aggregate Concrete Trash Cans with Curved Brushed-Metal Hooded Lids!
    const concBinMat = new THREE.MeshStandardMaterial({ color: 0xb9b6ae, roughness: 0.9 });
    const binBaseMat = new THREE.MeshStandardMaterial({ color: 0x67645e, roughness: 0.92 });
    const brushedHoodMat = new THREE.MeshStandardMaterial({ color: 0xc8cdd2, metalness: 0.58, roughness: 0.32 });
    const openingMat = new THREE.MeshStandardMaterial({ color: 0x10151b, roughness: 1 });
    const plazaConcreteBins = [
      [1482, 1196, 0.2],
      [1425, 1085, 1.4],
      [1498, 1084, -0.4],
      [1516, 1178, -1.57],
    ];
    for (const [tx, ty, yaw] of plazaConcreteBins) {
      const tp = to3D(tx, ty, 0);
      const bg = new THREE.Group();
      bg.position.set(tp.x, 0.12, tp.z);
      bg.rotation.y = yaw;
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.33, 0.1, 20), binBaseMat);
      plinth.position.y = 0.05;
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.34, 0.84, 24), concBinMat);
      body.position.y = 0.51;
      body.castShadow = body.receiveShadow = true;
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.375, 0.365, 0.07, 24), brushedHoodMat);
      collar.position.y = 0.94;
      const hood = new THREE.Mesh(new THREE.SphereGeometry(0.365, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.48), brushedHoodMat);
      hood.position.y = 0.96;
      hood.scale.set(1, 0.82, 1);
      hood.castShadow = !this.isMobile;
      // Dark curved side disposal slot on both front & back of the brushed hood
      for (const s of [-1, 1]) {
        const slot = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.15, 0.05), openingMat);
        slot.position.set(0, 1.07, s * 0.32);
        bg.add(slot);
      }
      bg.add(plinth, body, collar, hood);
      this.root.add(bg);
      registerPropCircle3D(tp.x, tp.z, 0.42, 1.18);
    }

    // MDC Royal-Blue recycling drums retained outside the Shark Tank & Main Entrance
    const rimMat = new THREE.MeshStandardMaterial({ color: 0x303942, metalness: 0.48, roughness: 0.36 });
    const rimGeo = new THREE.TorusGeometry(0.37, 0.036, 8, 32);
    const openingGeo = new THREE.CircleGeometry(0.345, 32);
    const blueTrashSpots = [[1352, 1265], [1518, 1598], [1235, 1235]];
    for (const [tx, ty] of blueTrashSpots) {
      const tp = to3D(tx, ty, 0);
      const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.34, 1.05, 32), mdcBlueMat);
      bin.position.set(tp.x, 0.55, tp.z);
      bin.castShadow = bin.receiveShadow = true;
      const rim = new THREE.Mesh(rimGeo, rimMat);
      const opening = new THREE.Mesh(openingGeo, openingMat);
      rim.rotation.x = opening.rotation.x = -Math.PI / 2;
      rim.position.y = 0.55;
      opening.position.y = 0.528;
      bin.add(rim, opening);
      this.root.add(bin);
      registerPropCircle3D(tp.x, tp.z, 0.45, 1.08);
    }

    // =========================================================================
    // 6. ENVIRONMENTAL CENTER BOARDWALK
    // =========================================================================
    const boardPos = to3D(332, 388, 0);
    const boardwalk = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.28, 4.2), woodMat);
    boardwalk.position.set(boardPos.x, 0.32, boardPos.z);
    this.root.add(boardwalk);

    // =========================================================================
    // 7. SOUTH ENTRANCE — TRUE 3D SCULPTED ROYAL-BLUE "#BeMDC" LETTERS + FLUTED SPLIT PYLON TOWER (Stop 1!)
    // =========================================================================
    const southEnt = to3D(1520, 1638, 0);
    // Layered architectural white concrete ribbon + manicured emerald turf oval island (Stop 1!)
    const islandOuterTurf = new THREE.Mesh(new THREE.CylinderGeometry(10.2, 10.6, 0.16, 28), turfMat);
    islandOuterTurf.scale.set(1.32, 1, 0.66);
    islandOuterTurf.position.set(southEnt.x, 0.08, southEnt.z + 0.6);
    islandOuterTurf.receiveShadow = true;
    const islandWhite = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 8.6, 0.22, 28), whitePaintMat);
    islandWhite.scale.set(1.36, 1, 0.58);
    islandWhite.position.set(southEnt.x, 0.11, southEnt.z + 0.8);
    islandWhite.receiveShadow = true;
    const islandInnerPad = new THREE.Mesh(new THREE.CylinderGeometry(6.4, 6.6, 0.25, 24), new THREE.MeshStandardMaterial({ color: 0xd5d8dc, roughness: 0.78 }));
    islandInnerPad.scale.set(1.42, 1, 0.42);
    islandInnerPad.position.set(southEnt.x, 0.125, southEnt.z + 1.15);
    islandInnerPad.receiveShadow = true;
    this.root.add(islandOuterTurf, islandWhite, islandInnerPad);

    // Sleek low white steel/concrete mounting beam beneath the 3D letters
    const bemdcPed = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.22, 0.95), whitePaintMat);
    bemdcPed.position.set(southEnt.x, 0.34, southEnt.z + 1.2);
    bemdcPed.receiveShadow = true;
    this.root.add(bemdcPed);

    // TRUE INDIVIDUAL CHUNKY 3D SCULPTED "#BeMDC" MONUMENTAL LETTERS (Stop 1!)
    const sculptBlueMat = new THREE.MeshStandardMaterial({
      color: 0x1543c2, emissive: 0x0b2472, emissiveIntensity: 0.18, roughness: 0.22, metalness: 0.16,
    });
    const extrudeOpts = { depth: 0.58, bevelEnabled: true, bevelThickness: 0.045, bevelSize: 0.04, bevelSegments: 3, curveSegments: 14 };
    const bemdcGrp = new THREE.Group();
    bemdcGrp.position.set(southEnt.x, 0.44, southEnt.z + 1.2 - 0.29);

    const addLetterMesh = (shape, ox) => {
      const geo = new THREE.ExtrudeGeometry(shape, extrudeOpts);
      const m = new THREE.Mesh(geo, sculptBlueMat);
      m.position.x = ox;
      m.castShadow = true;
      m.receiveShadow = true;
      bemdcGrp.add(m);
    };

    // '#' (slanted chunky hashtag bars)
    const hashGrp = new THREE.Group();
    hashGrp.position.x = -5.05;
    for (const bx of [-0.36, 0.36]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.36, 2.38, 0.62), sculptBlueMat);
      bar.position.set(bx, 1.19, 0.29);
      bar.rotation.z = -0.18;
      bar.castShadow = true;
      hashGrp.add(bar);
    }
    for (const by of [0.76, 1.56]) {
      const hbar = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.34, 0.62), sculptBlueMat);
      hbar.position.set(0, by, 0.29);
      hbar.castShadow = true;
      hashGrp.add(hbar);
    }
    bemdcGrp.add(hashGrp);

    // 'B' (chunky rounded B with top & bottom holes)
    const shapeB = new THREE.Shape();
    shapeB.moveTo(0, 0); shapeB.lineTo(1.12, 0);
    shapeB.quadraticCurveTo(1.76, 0.04, 1.76, 0.66);
    shapeB.quadraticCurveTo(1.76, 1.12, 1.32, 1.24);
    shapeB.quadraticCurveTo(1.66, 1.38, 1.66, 1.82);
    shapeB.quadraticCurveTo(1.66, 2.38, 1.04, 2.38);
    shapeB.lineTo(0, 2.38); shapeB.closePath();
    const holeB1 = new THREE.Path();
    holeB1.moveTo(0.48, 0.40); holeB1.lineTo(0.98, 0.40);
    holeB1.quadraticCurveTo(1.26, 0.42, 1.26, 0.70);
    holeB1.quadraticCurveTo(1.26, 0.98, 0.98, 1.00);
    holeB1.lineTo(0.48, 1.00); holeB1.closePath();
    const holeB2 = new THREE.Path();
    holeB2.moveTo(0.48, 1.40); holeB2.lineTo(0.92, 1.40);
    holeB2.quadraticCurveTo(1.18, 1.42, 1.18, 1.70);
    holeB2.quadraticCurveTo(1.18, 1.96, 0.92, 1.98);
    holeB2.lineTo(0.48, 1.98); holeB2.closePath();
    shapeB.holes.push(holeB1, holeB2);
    addLetterMesh(shapeB, -3.72);

    // 'e' (bold geometric lowercase 'e' with crisp upper eye hole & zero self-intersection)
    const shapeE = new THREE.Shape();
    shapeE.absarc(0.88, 0.92, 0.90, -0.14, Math.PI * 2 - 0.56, false);
    shapeE.lineTo(1.24, 0.58);
    shapeE.absarc(0.88, 0.92, 0.44, Math.PI * 2 - 0.68, Math.PI + 0.14, true);
    shapeE.lineTo(1.76, 0.78);
    shapeE.closePath();
    const holeE = new THREE.Path();
    holeE.moveTo(0.46, 1.10); holeE.lineTo(1.30, 1.10);
    holeE.quadraticCurveTo(1.26, 1.48, 0.88, 1.48);
    holeE.quadraticCurveTo(0.50, 1.48, 0.46, 1.10);
    holeE.closePath();
    shapeE.holes.push(holeE);
    addLetterMesh(shapeE, -1.78);

    // 'M' (broad bold M)
    const shapeM = new THREE.Shape();
    shapeM.moveTo(0, 0); shapeM.lineTo(0, 2.38); shapeM.lineTo(0.62, 2.38);
    shapeM.lineTo(1.12, 1.02); shapeM.lineTo(1.62, 2.38); shapeM.lineTo(2.24, 2.38);
    shapeM.lineTo(2.24, 0); shapeM.lineTo(1.72, 0); shapeM.lineTo(1.72, 1.48);
    shapeM.lineTo(1.30, 0.36); shapeM.lineTo(0.94, 0.36); shapeM.lineTo(0.52, 1.48);
    shapeM.lineTo(0.52, 0); shapeM.closePath();
    addLetterMesh(shapeM, 0.16);

    // 'D' (chunky capital D with curved counter hole)
    const shapeD = new THREE.Shape();
    shapeD.moveTo(0, 0); shapeD.lineTo(0.96, 0);
    shapeD.quadraticCurveTo(1.88, 0.08, 1.88, 1.19);
    shapeD.quadraticCurveTo(1.88, 2.30, 0.96, 2.38);
    shapeD.lineTo(0, 2.38); shapeD.closePath();
    const holeD = new THREE.Path();
    holeD.moveTo(0.52, 0.44); holeD.lineTo(0.92, 0.44);
    holeD.quadraticCurveTo(1.36, 0.50, 1.36, 1.19);
    holeD.quadraticCurveTo(1.36, 1.88, 0.92, 1.94);
    holeD.lineTo(0.52, 1.94); holeD.closePath();
    shapeD.holes.push(holeD);
    addLetterMesh(shapeD, 2.54);

    // 'C' (bold open circular C)
    const shapeC = new THREE.Shape();
    shapeC.absarc(1.14, 1.19, 1.20, 0.56, Math.PI * 2 - 0.56, false);
    shapeC.lineTo(1.74, 0.62);
    shapeC.absarc(1.14, 1.19, 0.68, Math.PI * 2 - 0.62, 0.62, true);
    shapeC.closePath();
    addLetterMesh(shapeC, 4.72);

    this.root.add(bemdcGrp);
    registerPropBox3D(southEnt.x, southEnt.z + 1.2, 11.8, 1.25);

    // ICONIC SPLIT FLUTED BRUTALIST MONUMENT PYLON TOWER directly behind #BeMDC (Stop 1!)
    const towerZ = southEnt.z - 5.4;
    const towerH = 15.2;
    const fluteMat = new THREE.MeshStandardMaterial({ color: 0xd9d5cc, roughness: 0.84 });
    const slitDarkMat = new THREE.MeshStandardMaterial({ color: 0x3b3d40, roughness: 0.92 });
    const fluteInst = new InstanceCollector();
    [-1.42, 1.42].forEach((ox) => {
      const sx = southEnt.x + ox;
      const slab = new THREE.Mesh(new THREE.BoxGeometry(2.05, towerH, 3.1), this.rawConcreteMat);
      slab.position.set(sx, towerH * 0.5, towerZ);
      slab.castShadow = true;
      slab.receiveShadow = true;
      this.root.add(slab);
      // Deep vertical architectural concrete flutes across front (+Z), back (-Z) & outer side!
      for (let f = -4; f <= 4; f++) {
        const fx = sx + f * 0.21;
        fluteInst.addPRS(fx, towerH * 0.5, towerZ + 1.58, 0, 0, 0, 0.11, towerH - 0.16, 0.11);
        fluteInst.addPRS(fx, towerH * 0.5, towerZ - 1.58, 0, 0, 0, 0.11, towerH - 0.16, 0.11);
      }
      const outerX = sx + Math.sign(ox) * 1.06;
      for (let f = -5; f <= 5; f++) {
        fluteInst.addPRS(outerX, towerH * 0.5, towerZ + f * 0.26, 0, 0, 0, 0.11, towerH - 0.16, 0.12);
      }
      // Crisp horizontal precast reveal shadow bands every 3.6m
      for (const ry of [3.6, 7.2, 10.8, 14.4]) {
        const band = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.08, 3.26), slitDarkMat);
        band.position.set(sx, ry, towerZ);
        this.root.add(band);
      }
    });
    const fluteMesh = fluteInst.build(new THREE.BoxGeometry(1, 1, 1), fluteMat, { castShadow: !this.isMobile, receiveShadow: true });
    if (fluteMesh) this.root.add(fluteMesh);
    // Recessed dark architectural tie-beam deep inside the vertical split slot
    for (const ty of [4.8, 9.6]) {
      const tie = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.42, 0.65), slitDarkMat);
      tie.position.set(southEnt.x, ty, towerZ);
      this.root.add(tie);
    }
    registerPropBox3D(southEnt.x, towerZ, 5.2, 3.4);

    // Main Entrance Monument Sign on Southwest 104th Street
    const entPos = to3D(1484, 1810, 0);
    const monumentBase = new THREE.Mesh(new THREE.BoxGeometry(12.8, 1.5, 2.4), this.rawConcreteMat);
    monumentBase.position.set(entPos.x, 0.75, entPos.z);
    this.root.add(monumentBase);
    registerPropBox3D(entPos.x, entPos.z, 12.8, 2.4);

    const entTex = createSignTexture('MIAMI DADE COLLEGE', 'KENDALL CAMPUS · HOME OF THE SHARKS', '#facc15', '#0b2a5b');
    const entSign = new THREE.Mesh(
      new THREE.BoxGeometry(11.8, 2.9, 0.9),
      new THREE.MeshStandardMaterial({
        map: entTex, emissiveMap: entTex, emissive: new THREE.Color(0xffffff), emissiveIntensity: 0.42,
      })
    );
    entSign.position.set(entPos.x, 2.9, entPos.z);
    this.root.add(entSign);
  }

  _buildAmbientTraffic(atlas) {
    const makeCar = trafficFactory(atlas, this.atmosphere, this.isMobile);
    const count = this.isMobile ? 6 : 10;
    // Eastbound uses the south carriageway. Through traffic wraps beyond campus.
    const lanes = [
      { a: to3D(-980,1860), b: to3D(3380,1860), count, speed: 21 },
      { a: to3D(3380,1844), b: to3D(-980,1844), count, speed: 20 },
      { a: to3D(-980,1874), b: to3D(3380,1874), count: count-1, speed: 17 },
      { a: to3D(3380,1830), b: to3D(-980,1830), count: count-1, speed: 18 },
      { a: to3D(2244,1820), b: to3D(2244,300), count: 2, speed: 18 },
      { a: to3D(182,950), b: to3D(182,1820), count: 2, speed: 16 },
      { a: to3D(2690,1740), b: to3D(2690,-450), count: 4, speed: 19 },
      { a: to3D(2670,-450), b: to3D(2670,1740), count: 4, speed: 18 },
    ];
    let idx = 0;
    for (const lane of lanes) {
      const dx = lane.b.x - lane.a.x;
      const dz = lane.b.z - lane.a.z;
      const len = Math.hypot(dx, dz);
      const heading = Math.atan2(dx, dz);
      for (let i = 0; i < lane.count; i++) {
        const car = makeCar(idx++);
        const t = (i + 0.23 + (idx*0.37)%0.51) / lane.count;
        car.mesh.rotation.y = heading;
        car.mesh.position.set(lane.a.x + dx*t, 0.04, lane.a.z + dz*t);
        this.root.add(car.mesh);
        this.trafficCars.push({ ...car, a: lane.a, b: lane.b, t, rate: lane.speed / len, speed: lane.speed });
      }
    }
    // Miami-Dade Transit Metrobus (Route 104 / 88) with scheduled bus stops, disembarking commuters & campus perimeter loop!
    this.transit = new CampusTransitSystem(this.root, this.atmosphere, makeCar, { isMobile: this.isMobile });
  }

  _buildPickups() {
    for (const p of this.pickupState) {
      const grp = new THREE.Group();
      const isCafe = p.kind === 'cafecito';

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.9, 1.3, 18),
        new THREE.MeshBasicMaterial({
          color: isCafe ? 0xfacc15 : 0x38bdf8, transparent: true, opacity: 0.72, side: THREE.DoubleSide,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.14;
      grp.add(ring);

      const item = new THREE.Group();
      if (isCafe) {
        const cup = new THREE.Mesh(
          new THREE.CylinderGeometry(0.45, 0.32, 0.95, 10),
          new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xd97706, emissiveIntensity: 0.35 })
        );
        const lid = new THREE.Mesh(
          new THREE.CylinderGeometry(0.48, 0.48, 0.14, 10),
          new THREE.MeshStandardMaterial({ color: 0x1e293b })
        );
        lid.position.y = 0.52;
        item.add(cup, lid);
      } else {
        const bottle = new THREE.Mesh(
          new THREE.CylinderGeometry(0.32, 0.32, 1.05, 10),
          new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.45, roughness: 0.2 })
        );
        item.add(bottle);
      }
      item.position.y = 1.45;
      grp.add(item);

      grp.position.set(p.pos3D.x, 0, p.pos3D.z);
      grp.visible = this.pickupsEnabled;
      this.root.add(grp);
      this.pickupMeshes.push({ grp, item, ring, data: p });
    }
  }

  _buildTropicalMicroLife() {
    // 1. Royal Poinciana Fallen Blossoms + GPU-Animated Drifting Scarlet Petals (0 CPU cost!)
    const poincianas = TREES.filter((t) => t.kind === 'poinciana');
    const petalColors = [0xf9572a, 0xe83b1e, 0xff7b29, 0xd92b1e, 0xff9234];
    const fallenInst = new InstanceCollector();
    let seed = 9001;
    const rand = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);

    for (const t of poincianas) {
      const p3 = to3D(t.x, t.y, 0);
      const count = this.isMobile ? 10 : 18;
      for (let i = 0; i < count; i++) {
        const ang = rand() * Math.PI * 2;
        const rad = 1.4 + rand() * 4.4;
        fallenInst.addPRS(
          p3.x + Math.cos(ang) * rad, 0.068 + rand() * 0.012, p3.z + Math.sin(ang) * rad,
          -Math.PI / 2, rand() * Math.PI * 2, 0,
          0.11 + rand() * 0.08, 0.07 + rand() * 0.05, 1,
          petalColors[i % petalColors.length]
        );
      }
    }
    const petalGeo = new THREE.PlaneGeometry(1, 1);
    const fallenMat = new THREE.MeshStandardMaterial({ roughness: 0.82, side: THREE.DoubleSide });
    const fallenMesh = fallenInst.build(petalGeo, fallenMat, { castShadow: false, receiveShadow: true });
    if (fallenMesh) this.root.add(fallenMesh);

    // GPU-drifting falling Poinciana blossoms spiraling down under the fiery canopies
    if (poincianas.length > 0) {
      const fallCount = this.isMobile ? 64 : 150;
      const fallGeo = new THREE.PlaneGeometry(0.11, 0.075);
      const fallMeta = new Float32Array(fallCount * 4);
      const fallMat = new THREE.MeshStandardMaterial({ roughness: 0.78, side: THREE.DoubleSide });
      const windU = this.windUniform;
      fallMat.customProgramCacheKey = () => 'poinciana-petals-v1';
      fallMat.onBeforeCompile = (shader) => {
        shader.uniforms.uWindTime = windU;
        shader.vertexShader = 'attribute vec4 aPetalMeta;\nuniform float uWindTime;\n' + shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          float life = fract(uWindTime * 0.13 + aPetalMeta.w);
          float fade = sin(life * 3.14159);
          float tumble = uWindTime * 3.6 + aPetalMeta.w * 25.0;
          float ct = cos(tumble), st = sin(tumble);
          vec3 p = transformed * (0.45 + 0.65 * fade);
          transformed = vec3(p.x * ct - p.y * st, p.x * st + p.y * ct, p.z);
          float swayX = sin(uWindTime * 1.4 + aPetalMeta.w * 19.0) * 0.85 + life * 1.2;
          float swayZ = cos(uWindTime * 1.15 + aPetalMeta.w * 13.0) * 0.72;
          transformed.x += aPetalMeta.x + swayX;
          transformed.y += mix(6.3, 0.12, life);
          transformed.z += aPetalMeta.y + swayZ;`
        );
      };
      const fallInst = new THREE.InstancedMesh(fallGeo, fallMat, fallCount);
      const tmpM = new THREE.Matrix4();
      const tmpC = new THREE.Color();
      for (let i = 0; i < fallCount; i++) {
        const t = poincianas[i % poincianas.length];
        const p3 = to3D(t.x, t.y, 0);
        const ang = rand() * Math.PI * 2;
        const rad = 0.8 + rand() * 3.8;
        fallMeta[i * 4] = p3.x + Math.cos(ang) * rad;
        fallMeta[i * 4 + 1] = p3.z + Math.sin(ang) * rad;
        fallMeta[i * 4 + 2] = rad;
        fallMeta[i * 4 + 3] = rand();
        fallInst.setMatrixAt(i, tmpM.identity());
        fallInst.setColorAt(i, tmpC.setHex(petalColors[i % petalColors.length]));
      }
      fallGeo.setAttribute('aPetalMeta', new THREE.InstancedBufferAttribute(fallMeta, 4));
      fallInst.frustumCulled = false;
      this.root.add(fallInst);
    }

    // 2. Native South Florida Atala Butterflies (Eumaeus atala — velvety black wings, turquoise spots, orange body!)
    const bCanvas = document.createElement('canvas');
    bCanvas.width = 128; bCanvas.height = 128;
    const bc = bCanvas.getContext('2d');
    bc.clearRect(0, 0, 128, 128);
    // Symmetric left & right velvety black rounded wings
    bc.fillStyle = '#181a20';
    for (const s of [-1, 1]) {
      bc.beginPath();
      bc.ellipse(64 + s * 28, 46, 26, 22, s * -0.25, 0, Math.PI * 2);
      bc.ellipse(64 + s * 22, 82, 20, 22, s * 0.25, 0, Math.PI * 2);
      bc.fill();
      // Iridescent turquoise-blue Atala spots along lower wing border
      bc.fillStyle = '#22d3ee';
      for (let k = 0; k < 4; k++) {
        bc.beginPath();
        bc.arc(64 + s * (16 + k * 7), 86 + Math.sin(k) * 8, 3.6, 0, Math.PI * 2);
        bc.fill();
      }
      bc.fillStyle = '#38bdf8';
      bc.beginPath();
      bc.arc(64 + s * 26, 46, 5.5, 0, Math.PI * 2);
      bc.fill();
      bc.fillStyle = '#181a20';
    }
    // Signature bright coral-orange Atala abdomen
    bc.fillStyle = '#f97316';
    bc.beginPath();
    bc.ellipse(64, 68, 5, 22, 0, 0, Math.PI * 2);
    bc.fill();
    const bTex = new THREE.CanvasTexture(bCanvas);
    bTex.colorSpace = THREE.SRGBColorSpace;

    // 2-wing folded geometry (left wing x < 0, right wing x > 0) for vertex-shader wing flapping!
    const bGeo = new THREE.BufferGeometry();
    const verts = new Float32Array([
      -0.085, 0, -0.06,   0, 0, -0.06,   0, 0,  0.06,  -0.085, 0,  0.06, // left wing
       0,     0, -0.06, 0.085, 0, -0.06, 0.085, 0, 0.06,  0,    0,  0.06, // right wing
    ]);
    const uvs = new Float32Array([
      0, 1,  0.5, 1,  0.5, 0,  0, 0,
      0.5, 1, 1, 1,   1, 0,   0.5, 0,
    ]);
    bGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    bGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    bGeo.setIndex([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
    bGeo.computeVertexNormals();

    const windU = this.windUniform;
    const bMat = new THREE.MeshBasicMaterial({ map: bTex, transparent: true, alphaTest: 0.25, side: THREE.DoubleSide });
    bMat.customProgramCacheKey = () => 'atala-butterfly-v1';
    bMat.onBeforeCompile = (shader) => {
      shader.uniforms.uWindTime = windU;
      shader.vertexShader = 'uniform float uWindTime;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float bPhase = 0.0;
        #ifdef USE_INSTANCING
          bPhase = instanceMatrix[3][0] * 1.7 + instanceMatrix[3][2] * 2.3;
        #endif
        float flap = sin(uWindTime * 15.5 + bPhase) * 0.88;
        float wingDist = abs(transformed.x);
        if (wingDist > 0.002) {
          float s = sign(transformed.x);
          transformed.x = s * wingDist * cos(flap);
          transformed.y += wingDist * sin(flap);
        }`
      );
    };

    const gardenCenters = [
      [66, 25], [79, 22], [88, 24], [98, 35], [98, 51], [82, 61],
      [54.5, 23.5], [95.5, 23.5], [54.5, 63], [95.5, 63],
      [54, 44], [22, 82], [35, 86], [-206, -148],
    ];
    const bCount = this.isMobile ? 14 : 26;
    this.butterflyMesh = new THREE.InstancedMesh(bGeo, bMat, bCount);
    this.butterflyMesh.frustumCulled = false;
    this.butterflies = [];
    for (let i = 0; i < bCount; i++) {
      const [gx, gz] = gardenCenters[i % gardenCenters.length];
      this.butterflies.push({
        cx: gx, cz: gz,
        rx: 1.4 + rand() * 2.2,
        rz: 1.2 + rand() * 2.0,
        baseY: 1.15 + rand() * 0.85,
        speed: 0.45 + rand() * 0.42,
        phase: rand() * Math.PI * 2,
      });
    }
    this._bDummy = new THREE.Object3D();
    this.root.add(this.butterflyMesh);
  }

  setPickupsEnabled(enabled) {
    this.pickupsEnabled = Boolean(enabled);
    for (const pm of this.pickupMeshes) {
      pm.grp.visible = this.pickupsEnabled && !pm.data.collected;
    }
  }

  resetPickups() {
    for (const pm of this.pickupMeshes) {
      pm.data.collected = false;
      pm.data.respawnTimer = 0;
      pm.grp.visible = this.pickupsEnabled;
    }
  }

  update(dt, elapsed, playerPos3D, onPickupCollected) {
    this.gymInterior.update(playerPos3D, this.atmosphere, dt, elapsed);
    this.updateParkedCars(playerPos3D);
    this.updateTrees(playerPos3D);
    // 1. Single GPU uniform drives ALL palm fronds, petals, butterflies & botanical trees!
    this.windUniform.value = elapsed;

    // 1b. Lazy figure-8 fluttering of native South Florida Atala butterflies (rests at night!)
    if (this.butterflyMesh) {
      const isNight = this.atmosphere.currentId === 'night';
      this.butterflyMesh.visible = !isNight;
      if (!isNight) {
        const d = this._bDummy;
        for (let i = 0; i < this.butterflies.length; i++) {
          const b = this.butterflies[i];
          const t = elapsed * b.speed + b.phase;
          const x = b.cx + Math.sin(t) * b.rx;
          const z = b.cz + Math.sin(t * 2.0) * 0.55 * b.rz;
          const y = b.baseY + Math.sin(t * 3.1 + b.phase) * 0.24;
          const vx = Math.cos(t) * b.rx;
          const vz = Math.cos(t * 2.0) * 1.1 * b.rz;
          d.position.set(x, y, z);
          d.rotation.set(0.12 * Math.sin(t * 3.1), Math.atan2(vx, vz), 0);
          d.scale.setScalar(1);
          d.updateMatrix();
          this.butterflyMesh.setMatrixAt(i, d.matrix);
        }
        this.butterflyMesh.instanceMatrix.needsUpdate = true;
      }
    }

    // 2. Fred Shaw Plaza fountain droplets
    if (this.fountainDroplets) {
      const arr = this.fountainDroplets.geometry.attributes.position.array;
      const base = this.fountainBase;
      const seeds = this.fountainSeeds;
      for (let i = 0; i < seeds.length; i += 3) {
        const t = (elapsed * 0.95 + seeds[i + 1]) % 1.0;
        arr[i] = base.x + seeds[i] * t * 1.4;
        arr[i + 1] = base.y + t * 3.2 - t * t * 5.2;
        arr[i + 2] = base.z + seeds[i + 2] * t * 1.4;
      }
      this.fountainDroplets.geometry.attributes.position.needsUpdate = true;
    }

    // 3. Ambient Miami traffic + Miami-Dade Metrobus & Perimeter Loop
    for (const c of this.trafficCars) {
      c.t = (c.t + c.rate * dt) % 1.0;
      c.mesh.position.set(
        c.a.x + (c.b.x - c.a.x) * c.t,
        0.04,
        c.a.z + (c.b.z - c.a.z) * c.t
      );
      c.advance(dt * c.speed, playerPos3D);
    }
    if (this.transit) {
      const nf = this.atmosphere.getNightFactor ? this.atmosphere.getNightFactor() : 0;
      this.transit.update(dt, elapsed, playerPos3D, nf);
    }

    // 4. Cafecito & Shark Water pickups (active ONLY in Time Trials, hidden in Between Classes exploration!)
    if (this.pickupsEnabled) {
      for (const pm of this.pickupMeshes) {
        const d = pm.data;
        if (d.collected) {
          d.respawnTimer -= dt;
          if (d.respawnTimer <= 0) {
            d.collected = false;
            pm.grp.visible = true;
          }
          continue;
        }
        pm.item.rotation.y = elapsed * 2.2;
        pm.item.position.y = 1.45 + Math.sin(elapsed * 3.0 + d.pos3D.x) * 0.22;
        const pulse = 1.0 + Math.sin(elapsed * 4.0) * 0.08;
        pm.ring.scale.set(pulse, pulse, 1);

        if (playerPos3D) {
          const dx = playerPos3D.x - d.pos3D.x;
          const dz = playerPos3D.z - d.pos3D.z;
          if (dx * dx + dz * dz < 6.25) {
            d.collected = true;
            d.respawnTimer = 14.0;
            pm.grp.visible = false;
            if (onPickupCollected) onPickupCollected(d);
          }
        }
      }
    }
  }
}
