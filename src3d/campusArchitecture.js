import * as THREE from 'three';
import { BUILDINGS, rectTo3D, registerPropBox3D, registerPropCircle3D, registerSlab3D } from './campusData.js';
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
    // Authentic MDC Kendall Building 6 — Alfred L. McCarthy Hall (Exact photo match!):
    // 1. Dramatically cantilevered 3rd-floor crown (+3.2m overhang on all 4 sides) with deeply
    //    coffered waffle-slab underside, castellated vertical concrete buttress ribs rising above
    //    the roofline, thick fluted vertical sun-breaker fins & paired narrow dark vertical slit windows
    // 2. Signature single slender tall concrete corner columns supporting each overhanging 3rd-floor corner
    // 3. Recessed L1-L2 massive windowless exposed river-pebble aggregate corner shear boxes (with dark
    //    ground plinth skirt & crisp small dark "6" badge) framing recessed shaded ribbon windows & colonnades
    // 4. Expansive sunlit greenspace, clipped boxwood/croton hedges, tropical Banana/Bird-of-Paradise clusters,
    //    board-formed concrete sloped wing wall & shaded under-ramp picnic alcove + dark metal picnic tables!
    const { x, z, w, d } = r;
    const cantOver = 3.2;
    const cantW = w + cantOver * 2;
    const cantD = d + cantOver * 2;
    const l2Top = 8.85;
    const roofY = 14.0;

    // Coarse exposed river-pebble aggregate precast concrete texture for Building 6's recessed L1-L2 shear cores!
    const b6PebbleTex = artwork(512, 512, (c) => {
      c.fillStyle = '#aba396';
      c.fillRect(0, 0, 512, 512);
      let s = 60606;
      const rnd = () => ((s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296);
      const tones = ['#cfc8ba', '#797267', '#bab2a4', '#635d53', '#dcd6ca', '#8f877b', '#9a9183'];
      for (let i = 0; i < 16000; i++) {
        c.fillStyle = tones[i % tones.length];
        c.beginPath();
        c.arc(rnd() * 512, rnd() * 512, 1.15 + rnd() * 2.0, 0, Math.PI * 2);
        c.fill();
      }
      c.fillStyle = 'rgba(46,42,38,0.38)';
      for (let px = 0; px < 512; px += 128) c.fillRect(px, 0, 3, 512);
    });
    b6PebbleTex.wrapS = b6PebbleTex.wrapT = THREE.RepeatWrapping;
    b6PebbleTex.repeat.set(3, 2);
    const b6PebbleMat = new THREE.MeshStandardMaterial({
      map: b6PebbleTex,
      bumpMap: world.isMobile ? null : b6PebbleTex,
      bumpScale: 0.055,
      roughness: 0.94,
    });
    const b6ConcMat = new THREE.MeshStandardMaterial({
      map: getBrutalistConcreteTexture('#c8c3b8'),
      roughness: 0.88,
    });
    const b6PlinthMat = new THREE.MeshStandardMaterial({ color: 0x767470, roughness: 0.9 });
    const b6BoardTex = artwork(256, 256, (c) => {
      c.fillStyle = '#c4beb2';
      c.fillRect(0, 0, 256, 256);
      for (let px = 0; px < 256; px += 16) {
        c.fillStyle = px % 32 === 0 ? 'rgba(65,60,54,0.14)' : 'rgba(255,252,245,0.1)';
        c.fillRect(px, 0, 14, 256);
        c.fillStyle = 'rgba(42,38,34,0.32)';
        c.fillRect(px + 14, 0, 2, 256);
      }
    });
    b6BoardTex.wrapS = b6BoardTex.wrapT = THREE.RepeatWrapping;
    b6BoardTex.repeat.set(4, 1);
    const b6BoardMat = new THREE.MeshStandardMaterial({ map: b6BoardTex, roughness: 0.88 });

    // 1. RECESSED L1–L2 CORE (y = 0..8.85m): Shaded horizontal ribbon glass & warm walnut spandrel between corner shear boxes!
    box(glazing, x, 4.4, z, w - 0.8, 8.8, d - 0.8, 0x202d34);
    // Warm walnut-brown 2nd-floor spandrel band & shaded L2 concrete gallery slab
    box(trim, x, 5.25, z, w - 0.4, 1.35, d - 0.4, 0x5c4434);
    box(stone, x, 4.32, z, w + 0.6, 0.46, d + 0.6);
    // Ground-floor recessed dark storefront colonnade piers along mid-bays
    for (const { panel, span } of elevations(r, box)) {
      const bays = Math.max(4, Math.round(span / 6.2));
      const pitch = span / bays;
      for (let i = 1; i < bays; i++) {
        const u = i * pitch - span / 2;
        if (Math.abs(u) > span * 0.5 - 9.2) continue;
        panel(stone, u, 4.4, 0.25, 0.56, 8.8, 0.68);
      }
      // Subtle vertical mullions along recessed 2nd-floor ribbon windows
      for (let j = -10; j <= 10; j++) {
        const u = j * (span / 22);
        if (Math.abs(u) > span * 0.5 - 9.5) continue;
        panel(trim, u, 7.1, 0.04, 0.08, 3.2, 0.1, bronze);
      }
    }

    // 2. MASSIVE WINDOWLESS EXPOSED RIVER-PEBBLE AGGREGATE CORNER SHEAR BOXES (tucked under cantilevered 3rd floor!)
    const coreW = 10.2, coreD = 8.6;
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const cx = x + sx * (w * 0.5 - coreW * 0.5 + 0.2);
        const cz = z + sz * (d * 0.5 - coreD * 0.5 + 0.2);
        const coreBox = new THREE.Mesh(new THREE.BoxGeometry(coreW, l2Top - 0.95, coreD), b6PebbleMat);
        coreBox.position.set(cx, 0.95 + (l2Top - 0.95) * 0.5, cz);
        coreBox.castShadow = true;
        coreBox.receiveShadow = true;
        // Smooth dark-gray concrete ground plinth band around the bottom of each pebble box!
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(coreW + 0.08, 0.96, coreD + 0.08), b6PlinthMat);
        plinth.position.set(cx, 0.48, cz);
        plinth.receiveShadow = true;
        world.root.add(coreBox, plinth);

        // SIGNATURE SINGLE TALL SLENDER CONCRETE CORNER COLUMN supporting the overhanging 3rd-floor corner!
        const colX = x + sx * (cantW * 0.5 - 1.15);
        const colZ = z + sz * (cantD * 0.5 - 1.15);
        const cornerCol = new THREE.Mesh(new THREE.BoxGeometry(0.46, l2Top, 0.46), b6ConcMat);
        cornerCol.position.set(colX, l2Top * 0.5, colZ);
        cornerCol.castShadow = true;
        cornerCol.receiveShadow = true;
        world.root.add(cornerCol);
        registerPropBox3D(colX, colZ, 0.52, 0.52);
      }
    }

    // 3. DRAMATIC CANTILEVERED 3RD-FLOOR CROWN (y = 8.85..14.0m) WITH DEEP COFFERED WAFFLE SOFFIT & CASTELLATED RIBS!
    const cantSoffit = new THREE.Mesh(
      new THREE.BoxGeometry(cantW, 0.62, cantD),
      [b6ConcMat, b6ConcMat, b6ConcMat, world.waffleMat, b6ConcMat, b6ConcMat]
    );
    cantSoffit.position.set(x, l2Top + 0.31, z);
    cantSoffit.castShadow = true;
    cantSoffit.receiveShadow = true;
    world.root.add(cantSoffit);

    // Recessed dark glass/louver inner wall behind the 3rd-floor vertical concrete sun-breaker fins
    box(glazing, x, 11.45, z, cantW - 1.3, 4.75, cantD - 1.3, 0x192228);
    // Solid upper concrete cornice & roof cap
    box(stone, x, roofY - 0.16, z, cantW + 0.25, 0.46, cantD + 0.25);

    // Castellated vertical concrete buttress ribs + thick fluted fins + paired dark vertical slit windows on all 4 sides!
    const cantRect = { x, z, w: cantW, d: cantD };
    for (const { panel, span } of elevations(cantRect, box)) {
      const bayCount = Math.max(8, Math.round(span / 4.4));
      const pitch = span / bayCount;
      // Solid monolithic concrete corner cheeks wrapping each cantilevered corner (exact photo corner!)
      for (const side of [-1, 1]) {
        panel(stone, side * (span * 0.5 - 1.15), 11.55, 0.05, 2.35, 5.15, 0.72);
      }
      for (let i = 0; i < bayCount; i++) {
        const u = (i + 0.5) * pitch - span * 0.5;
        const ribU = i * pitch - span * 0.5;
        // Projecting castellated structural buttress rib rising +0.34m ABOVE the roof cornice!
        if (i > 0 && i < bayCount) {
          panel(stone, ribU, 11.72, 0.22, 0.48, 5.48, 0.96);
        }
        // Skip very ends covered by solid corner cheeks
        if (Math.abs(u) > span * 0.5 - 2.1) continue;
        // Center concrete divider fin splitting each bay into paired tall narrow recessed dark vertical slits!
        panel(stone, u, 11.5, 0.08, 0.36, 4.92, 0.76);
        // Side fluted concrete sun-breaker fins flanking the paired vertical window slits
        for (const off of [-0.32, 0.32]) {
          panel(stone, u + off * pitch, 11.5, 0.12, 0.24, 4.92, 0.72);
        }
        // Dark vertical bronze louver bars inside the recessed paired slits
        for (const slitOff of [-0.16, 0.16]) {
          panel(trim, u + slitOff * pitch, 11.45, -0.18, 0.08, 3.7, 0.1, bronze);
        }
        // Lower cantilevered window sill ledge & upper concrete lintel beam
        panel(stone, u, 9.52, 0.06, pitch - 0.1, 0.85, 0.68);
        panel(stone, u, 13.72, 0.06, pitch - 0.1, 0.68, 0.68);
      }
    }

    // Crisp authentic signage: small dark "6" high on pebble walls (photo!) + McCarthy Hall east & south entrance labels
    label(x + w / 2 + 0.22, 6.9, z + 3.0, halfPi, '6', 'McCarthy Hall');
    label(x - w / 2 + 1.8, 7.35, z + d / 2 + 0.28, 0, '6');
    label(x + w / 2 - 2.4, 7.35, z + d / 2 + 0.28, 0, '6');

    // 4. BUILDING 6 LUSH GREENSPACE, BOARD-FORMED SUNKEN PICNIC COURTYARD & TROPICAL FOLIAGE (Anchored cleanly to Building 6!)
    const b6W = x - w * 0.5, b6S = z + d * 0.5, b6N = z - d * 0.5;
    const ctX0 = b6W - 2.0, ctX1 = b6W + 14.0, ctZ0 = b6S + 1.8, ctZ1 = b6S + 11.4;
    const ctCx = (ctX0 + ctX1) * 0.5, ctCz = (ctZ0 + ctZ1) * 0.5;
    const ctW = ctX1 - ctX0, ctD = ctZ1 - ctZ0;

    // Lush manicured emerald grass lawns wrapping Building 6's west/southwest approach & northeast walkway approach!
    const b6LawnTex = artwork(256, 256, (c) => {
      c.fillStyle = '#538a35';
      c.fillRect(0, 0, 256, 256);
      let s = 6161;
      const rnd = () => ((s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296);
      for (let i = 0; i < 3200; i++) {
        c.fillStyle = ['#457a2a', '#639b3e', '#73a649', '#4c8230', '#5a9138'][i % 5];
        c.fillRect(rnd() * 256, rnd() * 256, 2 + rnd() * 3, 2 + rnd() * 4);
      }
    });
    b6LawnTex.wrapS = b6LawnTex.wrapT = THREE.RepeatWrapping;
    b6LawnTex.repeat.set(4, 3);
    const b6LawnMat = world._groundMaterial(new THREE.MeshStandardMaterial({ map: b6LawnTex, roughness: 0.94 }), 0, false);
    const swLawn = new THREE.Mesh(new THREE.PlaneGeometry(16.0, 15.0), b6LawnMat);
    swLawn.rotation.x = -Math.PI / 2;
    swLawn.position.set(ctX0 - 8.2, 0.112, ctCz + 0.5);
    swLawn.receiveShadow = true;
    const neLawn = new THREE.Mesh(new THREE.PlaneGeometry(24.0, 9.2), b6LawnMat);
    neLawn.rotation.x = -Math.PI / 2;
    neLawn.position.set(x + 12.0, 0.112, b6N - 5.5);
    neLawn.receiveShadow = true;
    world.root.add(swLawn, neLawn);

    // Crisp grid-jointed concrete sunken picnic patio pad
    const patioTex = artwork(512, 512, (c) => {
      c.fillStyle = '#cfcbc2';
      c.fillRect(0, 0, 512, 512);
      c.strokeStyle = 'rgba(78,74,68,0.42)';
      c.lineWidth = 4;
      for (let g = 0; g <= 512; g += 128) {
        c.beginPath(); c.moveTo(g, 0); c.lineTo(g, 512); c.stroke();
        c.beginPath(); c.moveTo(0, g); c.lineTo(512, g); c.stroke();
      }
    });
    patioTex.wrapS = patioTex.wrapT = THREE.RepeatWrapping;
    patioTex.repeat.set(3, 2);
    const patioMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(ctW, ctD),
      new THREE.MeshStandardMaterial({ map: patioTex, roughness: 0.88 })
    );
    patioMesh.rotation.x = -Math.PI / 2;
    patioMesh.position.set(ctCx, 0.085, ctCz);
    patioMesh.receiveShadow = true;
    world.root.add(patioMesh);

    // Low concrete retaining curb + cantilevered concrete perimeter bench ledge along north & west edges of the picnic court!
    box(stone, ctCx - 0.8, 0.28, ctZ0 + 0.18, ctW - 1.6, 0.46, 0.36);
    box(trim, ctCx - 0.8, 0.53, ctZ0 + 0.18, ctW - 1.5, 0.09, 0.52, 0xded8ca);
    registerPropBox3D(ctCx - 0.8, ctZ0 + 0.18, ctW - 1.6, 0.52, 0.58);
    box(stone, ctX0 + 0.16, 0.24, ctCz, 0.32, 0.38, ctD);

    // Iconic Board-Formed Sloped Concrete Wing Wall & Shaded Under-Ramp Picnic Alcove (re-anchored & comfortable 2.42m headroom!)
    const alcX0 = ctX1 - 6.0;
    const alcZ0 = ctZ0 + 4.0;
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0);
    wingShape.lineTo(5.6, 0);
    wingShape.lineTo(5.6, 2.68);
    wingShape.lineTo(4.2, 2.68);
    wingShape.lineTo(0, 0.82);
    wingShape.closePath();
    const wingGeo = new THREE.ExtrudeGeometry(wingShape, { depth: 0.36, bevelEnabled: false });
    const wingWallA = new THREE.Mesh(wingGeo, b6BoardMat);
    wingWallA.position.set(alcX0, 0.08, alcZ0);
    wingWallA.castShadow = true;
    wingWallA.receiveShadow = true;
    const wingWallB = wingWallA.clone();
    wingWallB.position.set(alcX0, 0.08, alcZ0 + 3.6);
    const alcoveDeck = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.38, 4.0), b6ConcMat);
    alcoveDeck.position.set(alcX0 + 4.0, 2.62, alcZ0 + 1.95);
    alcoveDeck.castShadow = true;
    alcoveDeck.receiveShadow = true;
    const alcoveRail = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.88, 0.28), b6ConcMat);
    alcoveRail.position.set(alcX0 + 4.0, 3.22, alcZ0 + 3.8);
    world.root.add(wingWallA, wingWallB, alcoveDeck, alcoveRail);
    registerPropBox3D(alcX0 + 2.8, alcZ0 + 0.18, 5.6, 0.42);
    registerPropBox3D(alcX0 + 2.8, alcZ0 + 3.78, 5.6, 0.42);
    // Overhead 3D slab prevents jumping heads from ever poking through the shaded alcove deck!
    registerSlab3D(alcX0 + 4.0, alcZ0 + 1.95, 3.5, 4.0, 2.42, 3.15, 0, false);

    // Dark-charcoal/forest-green perforated-metal outdoor picnic tables (sunlit court + inside shaded alcove!)
    const picnicMetalMat = new THREE.MeshStandardMaterial({ color: 0x242c2a, roughness: 0.52, metalness: 0.45 });
    const buildMetalPicnicTable = (tx, tz, isRound = false) => {
      const pg = new THREE.Group();
      pg.position.set(tx, 0.085, tz);
      const top = isRound
        ? new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.06, 16), picnicMetalMat)
        : new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.06, 1.18), picnicMetalMat);
      top.position.y = 0.76;
      top.castShadow = !world.isMobile;
      pg.add(top);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.74, 8), picnicMetalMat);
      post.position.y = 0.37;
      pg.add(post);
      for (let i = 0; i < 4; i++) {
        const a = i * halfPi;
        const sx = Math.sin(a) * 0.92, sz = Math.cos(a) * 0.92;
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.055, 0.34), picnicMetalMat);
        seat.position.set(sx, 0.44, sz);
        seat.rotation.y = a;
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.88), picnicMetalMat);
        arm.position.set(sx * 0.5, 0.24, sz * 0.5);
        arm.rotation.y = a;
        pg.add(seat, arm);
      }
      world.root.add(pg);
      registerPropCircle3D(tx, tz, 0.95, 0.78);
    };
    buildMetalPicnicTable(ctX0 + 2.6, ctZ0 + 2.4, false);
    buildMetalPicnicTable(ctX0 + 5.8, ctZ0 + 2.6, false);
    buildMetalPicnicTable(ctX0 + 4.0, ctZ0 + 6.6, true);
    buildMetalPicnicTable(alcX0 + 3.8, alcZ0 + 1.9, false); // Tucked right inside the shaded under-ramp concrete alcove!

    // Clipped dark-green boxwood hedge, deep burgundy copperleaf border & lush curved tropical Banana (Musa) clusters!
    const hedgeInst = new InstanceCollector();
    for (let i = 0; i < 18; i++) {
      const hx = ctX0 - 6.6 + i * 0.48;
      const isBurgundy = i >= 11;
      const col = isBurgundy ? (i % 2 ? 0x6b2026 : 0x54181e) : (i % 2 ? 0x244e21 : 0x2f5f28);
      const hScale = isBurgundy ? 0.96 + (i % 3) * 0.12 : 0.78 + (i % 2) * 0.08;
      hedgeInst.addPRS(hx, hScale * 0.44, b6S + 0.65, (i % 3) * 0.12, i * 0.7, 0, 0.86, hScale, 0.92, col);
    }
    const hedgeMesh = hedgeInst.build(
      new THREE.DodecahedronGeometry(0.5, 1),
      new THREE.MeshStandardMaterial({ roughness: 0.88 }),
      { castShadow: !world.isMobile, receiveShadow: true }
    );
    if (hedgeMesh) world.root.add(hedgeMesh);

    // Arched broad-leafed tropical Banana / Giant Bird-of-Paradise (Musa) paddle blades!
    const bananaGeo = new THREE.BufferGeometry();
    const bv = [], bi = [];
    for (let s = 0; s <= 6; s++) {
      const t = s / 6;
      const hw = 0.28 * Math.pow(Math.sin(Math.PI * t), 0.55);
      const y = 2.6 * t - 1.15 * t * t;
      const z = 1.45 * t * t;
      bv.push(-hw, y, z, 0, y + 0.03, z, hw, y, z);
      if (s < 6) {
        const j = s * 3;
        bi.push(j, j + 3, j + 1, j + 1, j + 3, j + 4, j + 1, j + 4, j + 2, j + 2, j + 4, j + 5);
      }
    }
    bananaGeo.setAttribute('position', new THREE.Float32BufferAttribute(bv, 3));
    bananaGeo.setIndex(bi);
    bananaGeo.computeVertexNormals();
    const bananaInst = new InstanceCollector();
    const bananaSpots = [
      [ctX1 + 0.8, ctZ0 + 0.8, 1.25], [ctX1 + 2.4, ctZ0 + 0.4, 1.05],
      [x + 8.0, b6N - 3.6, 1.2], [x + 14.0, b6N - 3.8, 1.15], [x + 18.0, b6N - 3.0, 1.05],
    ];
    for (const [bx, bz, sc] of bananaSpots) {
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2 + bx * 0.3;
        const pitch = -0.15 + (k % 3) * 0.16;
        bananaInst.addPRS(bx, 0.12, bz, pitch, a, 0.12 * Math.sin(a), sc, sc, sc, k % 2 ? 0x3b7a2c : 0x529336);
      }
    }
    const bananaMesh = bananaInst.build(
      bananaGeo,
      new THREE.MeshStandardMaterial({ roughness: 0.65, side: THREE.DoubleSide }),
      { castShadow: !world.isMobile, receiveShadow: true }
    );
    if (bananaMesh) world.root.add(bananaMesh);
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
        box(glazing, x + dx + side * 0.68, 1.49, entrance + 0.08, 1.31, 2.86, 0.08, 0x243339);
        box(trim, x + dx + side * 1.38, 1.49, entrance + 0.10, 0.11, 2.88, 0.10, ivory);
        box(trim, x + dx + side * 0.68, 2.9, entrance + 0.10, 1.38, 0.11, 0.10, ivory);
        box(trim, x + dx + side * 0.68, 0.1, entrance + 0.10, 1.38, 0.12, 0.10, ivory);
        box(trim, x + dx + side * 0.14, 1.43, entrance + 0.16, 0.055, 0.73, 0.06, silver);
      }
    }

    // Clean West Architectural Concrete Shear Wall + Recessed Northwest Exterior Switchback Stair Slot (Exact photo left!)
    const westShearX = x - w / 2 - 0.6;
    const stairSlotX = westShearX - 1.9;
    box(trim, stairSlotX, 10.4, z - d * 0.34, 2.8, 20.8, 6.2, warmArch);
    // Deep recessed open concrete stair landings tucked cleanly behind the west shear wall!
    for (let fl = 0; fl < 4; fl++) {
      const sy = 4.4 + fl * 4.15;
      box(trim, stairSlotX + 0.3, sy, z - d * 0.34, 2.4, 0.34, 5.4, ivory);
      box(trim, stairSlotX - 1.32, sy + 0.52, z - d * 0.34, 0.18, 0.96, 5.4, ivory);
      box(glazing, stairSlotX + 0.4, sy + 1.85, z - d * 0.34, 1.8, 2.6, 4.4, 0x1a242b);
    }
    registerPropBox3D(stairSlotX, z - d * 0.34, 3.0, 6.4);

    // =========================================================================
    // NATIVE SOUTH FLORIDA PINE ROCKLAND GREENSPACE & CURVED CONCRETE PROMENADE
    // (The scenic walk from Buildings 9 & 2 east to Building R — exact photo match!)
    // =========================================================================
    // 1. Lush sunlit Pine Rockland native meadow turf floor spanning the greenspace corridor between Bldg 9 & Bldg R
    const b9 = footprint('9');
    const b9E = b9.x + b9.w * 0.5;
    const rWEdge = x - w * 0.5;
    const meadowX0 = b9E + 1.5;
    const meadowX1 = rWEdge + 12.0;
    const meadowCx = (meadowX0 + meadowX1) * 0.5;
    const meadowW = Math.max(46, meadowX1 - meadowX0);
    const meadowCz = (b9.z + z) * 0.5 + 8.0;
    const meadowD = Math.max(72, Math.abs(b9.z - z) + 56);
    const prMeadowTex = artwork(256, 256, (c) => {
      c.fillStyle = '#5f9436';
      c.fillRect(0, 0, 256, 256);
      let s = 9292;
      const rnd = () => ((s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296);
      for (let i = 0; i < 3600; i++) {
        c.fillStyle = ['#4e822b', '#76a940', '#8bb54d', '#588a32', '#9db858'][i % 5];
        c.fillRect(rnd() * 256, rnd() * 256, 2 + rnd() * 3, 2 + rnd() * 5);
      }
    });
    prMeadowTex.wrapS = prMeadowTex.wrapT = THREE.RepeatWrapping;
    prMeadowTex.repeat.set(Math.round(meadowW / 5), Math.round(meadowD / 6));
    const prMeadow = new THREE.Mesh(
      new THREE.PlaneGeometry(meadowW, meadowD),
      world._groundMaterial(new THREE.MeshStandardMaterial({ map: prMeadowTex, roughness: 0.95 }), 0, false)
    );
    prMeadow.rotation.x = -Math.PI / 2;
    prMeadow.position.set(meadowCx, 0.068, meadowCz);
    prMeadow.receiveShadow = true;
    world.root.add(prMeadow);

    // 2. Sweeping Pale-Cream Curved Poured-Concrete Pedestrian Promenade (Bldg 2/9 -> Building R!)
    const walkStartX = b9E + 2.5;
    const walkStartZ = b9.z + b9.d * 0.5 + 14.0;
    const walkEndX = x - 8.0;
    const walkEndZ = entrance + 7.2;
    const dxW = walkEndX - walkStartX;
    const walkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(walkStartX, 0, walkStartZ),
      new THREE.Vector3(walkStartX + dxW * 0.16, 0, walkStartZ - 26.0),
      new THREE.Vector3(walkStartX + dxW * 0.34, 0, b9.z + 6.0),
      new THREE.Vector3(walkStartX + dxW * 0.56, 0, walkEndZ + 12.0),
      new THREE.Vector3(walkStartX + dxW * 0.78, 0, walkEndZ + 3.0),
      new THREE.Vector3(walkEndX, 0, walkEndZ),
    ]);
    const buildCurvedWalk = (curve, halfW, segs) => {
      const verts = [], uvs = [], idx = [];
      let dist = 0;
      let prev = curve.getPoint(0);
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const p = curve.getPoint(t);
        if (i > 0) dist += p.distanceTo(prev);
        prev = p;
        const tan = curve.getTangent(t).normalize();
        const nx = -tan.z, nz = tan.x;
        verts.push(p.x - nx * halfW, 0.118, p.z - nz * halfW);
        verts.push(p.x + nx * halfW, 0.118, p.z + nz * halfW);
        uvs.push(0, dist * 0.25, 1, dist * 0.25);
        if (i < segs) {
          const j = i * 2;
          idx.push(j, j + 1, j + 2, j + 1, j + 3, j + 2);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    };
    const walkTex = artwork(256, 256, (c) => {
      c.fillStyle = '#e5dfd1';
      c.fillRect(0, 0, 256, 256);
      let s = 4455;
      const rnd = () => ((s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296);
      for (let i = 0; i < 2400; i++) {
        c.fillStyle = i % 2 ? 'rgba(130,120,105,0.08)' : 'rgba(255,252,245,0.12)';
        c.fillRect(rnd() * 256, rnd() * 256, 2, 2);
      }
      c.fillStyle = 'rgba(120,112,98,0.35)';
      c.fillRect(0, 126, 256, 3);
      c.fillStyle = 'rgba(150,142,126,0.28)';
      c.fillRect(0, 0, 8, 256);
      c.fillRect(248, 0, 8, 256);
    });
    walkTex.wrapS = walkTex.wrapT = THREE.RepeatWrapping;
    const walkMat = new THREE.MeshStandardMaterial({ map: walkTex, roughness: 0.86 });
    const mainPromenade = new THREE.Mesh(buildCurvedWalk(walkCurve, 2.35, 38), walkMat);
    mainPromenade.receiveShadow = true;
    world.root.add(mainPromenade);

    // Connecting spur from Building 9 East Doors straight onto the curved promenade!
    const spurCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(b9E + 1.5, 0, b9.z + 5.0),
      new THREE.Vector3(walkStartX + dxW * 0.18, 0, b9.z + 5.5),
      new THREE.Vector3(walkStartX + dxW * 0.34, 0, b9.z + 6.0),
    ]);
    const spurWalk = new THREE.Mesh(buildCurvedWalk(spurCurve, 1.85, 10), walkMat);
    spurWalk.receiveShadow = true;
    world.root.add(spurWalk);

    // 3. Dense Billowing Golden-Green Native Muhly & Fakahatchee Prairie Grass Borders (strictly outside pavement!)
    const grassBladeGeo = new THREE.BufferGeometry();
    const gv = [], gc = [], gi = [];
    for (let s = 0; s <= 5; s++) {
      const t = s / 5;
      const hw = 0.026 * (1 - t * 0.88);
      const y = 1.38 * t - 0.56 * t * t;
      const z = 0.96 * t * t;
      const shade = 0.44 + 0.56 * t;
      gv.push(-hw, y, z, hw, y, z);
      gc.push(shade, shade, shade, shade, shade, shade);
      if (s < 5) {
        const j = s * 2;
        gi.push(j, j + 2, j + 1, j + 1, j + 2, j + 3);
      }
    }
    grassBladeGeo.setAttribute('position', new THREE.Float32BufferAttribute(gv, 3));
    grassBladeGeo.setAttribute('color', new THREE.Float32BufferAttribute(gc, 3));
    grassBladeGeo.setIndex(gi);
    grassBladeGeo.computeVertexNormals();

    // Pre-sample curved walkway & Building 9 spur so NOT A SINGLE grass tuft ever touches the concrete or fountain!
    const ftnClearX = b9E + 28.6, ftnClearZ = b9.z - 4.0;
    const walkSamples = [];
    for (let k = 0; k <= 48; k++) walkSamples.push(walkCurve.getPoint(k / 48));
    for (let k = 0; k <= 12; k++) walkSamples.push(spurCurve.getPoint(k / 12));
    const isClearOfWalk = (cx, cz) => {
      if (Math.hypot(cx - ftnClearX, cz - ftnClearZ) < 9.5) return false;
      if (cx > rWEdge - 3.5 && cz < entrance + 11.5) return false;
      for (let k = 0; k < walkSamples.length; k++) {
        const wp = walkSamples[k];
        if ((cx - wp.x) * (cx - wp.x) + (cz - wp.z) * (cz - wp.z) < 3.05 * 3.05) return false;
      }
      return true;
    };

    const muhlyInst = new InstanceCollector();
    const muhlyColors = [0x82b334, 0x9bc442, 0x6c9d2b, 0xb8ca4e, 0x5c8e26, 0xc9cf62];
    let gSeed = 8841;
    const gRnd = () => ((gSeed = Math.imul(gSeed, 1664525) + 1013904223 >>> 0) / 4294967296);
    const bladeCountPerClump = world.isMobile ? 14 : 26;
    const addMuhlyClump = (cx, cz, scale) => {
      for (let b = 0; b < bladeCountPerClump; b++) {
        const a = (b / bladeCountPerClump) * Math.PI * 2 + gRnd() * 0.45;
        const pitch = 0.08 + gRnd() * 0.48;
        const sc = scale * (0.72 + gRnd() * 0.52);
        muhlyInst.addPRS(
          cx + Math.cos(a) * 0.16, 0.06, cz + Math.sin(a) * 0.16,
          pitch, a, (gRnd() - 0.5) * 0.28,
          sc, sc, sc,
          muhlyColors[Math.floor(gRnd() * muhlyColors.length)]
        );
      }
    };
    // Lush billowing Muhly Grass banks hugging BOTH sides of the curved promenade (strictly off concrete!)
    const bankSteps = world.isMobile ? 28 : 44;
    for (let i = 1; i < bankSteps; i++) {
      const t = i / bankSteps;
      const p = walkCurve.getPoint(t);
      const tan = walkCurve.getTangent(t).normalize();
      const nx = -tan.z, nz = tan.x;
      for (const side of [-1, 1]) {
        for (const distOff of [3.25, 4.75, 6.8]) {
          const cx = p.x + side * nx * (distOff + gRnd() * 0.85);
          const cz = p.z + side * nz * (distOff + gRnd() * 0.85);
          if (!isClearOfWalk(cx, cz)) continue;
          addMuhlyClump(cx, cz, 0.92 + gRnd() * 0.45);
        }
      }
    }
    const muhlyMat = new THREE.MeshStandardMaterial({
      vertexColors: true, roughness: 0.78, side: THREE.DoubleSide,
    });
    const windU = world.windUniform;
    muhlyMat.customProgramCacheKey = () => 'muhly-grass-sway-v1';
    muhlyMat.onBeforeCompile = (shader) => {
      shader.uniforms.uWindTime = windU;
      shader.vertexShader = 'uniform float uWindTime;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        float tip = clamp(position.y, 0.0, 1.4);
        float sway = sin(uWindTime * 1.85 + position.x * 2.1 + position.z * 1.7) * 0.09 * tip * tip;
        transformed.x += sway;
        transformed.z += sway * 0.6;`
      );
    };
    const muhlyMesh = muhlyInst.build(grassBladeGeo, muhlyMat, { castShadow: false, receiveShadow: true });
    if (muhlyMesh) world.root.add(muhlyMesh);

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
    const b2 = footprint('2');
    const scX = b2.x - 9.0;
    const scZ = b2.z + b2.d * 0.5 + 18.0;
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
    box(trim, scX, 4.85, scZ, 15, 0.36, 15, ivory);
    registerSlab3D(scX, scZ, 15, 15, 4.65, 5.05, 0, false);
    decal(scX, 4.65, scZ, 0, 14.65, 14.65, map, true);
    for (const cx of [scX - 6, scX + 6]) {
      for (const cz of [scZ - 5.5, scZ + 5.0]) {
        box(stone, cx, 1.19, cz, 1, 2.38, 1);
        registerPropBox3D(cx, cz, 1, 1);
        box(trim, cx, 1.96, cz + 0.55, 0.42, 0.4, 0.13, silver);
        for (const dx of [-0.28, 0.28]) box(poles, cx + dx, 3.51, cz, 0.145, 2.32, 0.145, silver);
      }
      box(stone, cx, 0.25, scZ, 1, 0.5, 6.4);
      registerPropBox3D(cx, scZ, 1, 6.4, 0.5);
    }
  }

  function commons({ x, z, w, d }) {
    // Authentic Concept3D Stop 8 Building 2 South Rotunda:
    // Twin curved exposed river-pebble aggregate precast concrete drum walls with crisp vertical
    // panel shadow joints framing the recessed center double-height glass entrance doors!
    const south = z + d / 2;
    const rotCx = x - 9.0;
    box(glazing, rotCx, 2.4, south + 0.4, 8.2, 4.8, 1.4, 0x16242c);
    for (let i = -3; i <= 3; i++) box(trim, rotCx + i * 1.32, 2.4, south + 1.12, 0.09, 4.8, 0.12, bronze);
    for (const y of [0.2, 2.9, 4.72]) box(trim, rotCx, y, south + 1.12, 8.2, 0.12, 0.12, bronze);
    for (const dx of [-0.18, 0.18]) box(trim, rotCx + dx, 1.42, south + 1.2, 0.05, 0.65, 0.06, silver);
    box(stone, rotCx, 4.92, south + 0.75, 9.4, 0.42, 2.1);
    registerPropBox3D(rotCx, south + 0.6, 8.2, 1.6);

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
    for (const [drumX, sign] of [[rotCx - 9.2, -1], [rotCx + 9.2, 1]]) {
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
    label(rotCx - 6.6, 3.6, south + 5.08, 0, '2');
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

    // Recessed vertical smooth-concrete service shafts splitting the broad pebble-aggregate lab faces (anchored to ewWing/nsWing!)
    const ewE = ewWing.x + ewWing.w * 0.5;
    const ewW = ewWing.x - ewWing.w * 0.5;
    const ewS = ewWing.z + ewWing.d * 0.5;
    const ewN = ewWing.z - ewWing.d * 0.5;
    const nsE = nsWing.x + nsWing.w * 0.5;
    const nsS = nsWing.z + nsWing.d * 0.5;
    const nsN = nsWing.z - nsWing.d * 0.5;
    const shaftEastX = nsE + (ewE - nsE) * 0.52;
    const shaftWestX = ewW + (nsWing.x - nsWing.w * 0.5 - ewW) * 0.48;
    const shaftSpecs = [
      [shaftEastX, ewS + 0.05, 2.7, 0.65],
      [shaftEastX, ewN - 0.05, 2.7, 0.65],
      [shaftWestX, ewS + 0.05, 2.7, 0.65],
      [shaftWestX, ewN - 0.05, 2.7, 0.65],
      [ewE + 0.05, ewWing.z, 0.65, 3.0],
      [ewW - 0.05, ewWing.z, 0.65, 3.0],
    ];
    for (const [sx, sz, sw, sd] of shaftSpecs) {
      box(trim, sx, h * 0.5 - 0.4, sz, sw + 0.3, h - 1.0, sd + 0.3, 0x35322e);
      box(stone, sx, h * 0.5 - 0.35, sz, sw - 0.35, h - 0.8, sd + 0.55);
    }

    // Deep recessed vertical brutalist classroom/lab window bays on the center N-S crossing (photo left-center!)
    for (const side of [-1, 1]) {
      const fx = nsWing.x + side * (nsWing.w * 0.5 + 0.04);
      for (const wz of [nsN + 3.2, nsN + 7.2, nsS - 7.2, nsS - 3.2]) {
        for (const wy of [6.4, 10.8]) {
          box(glazing, fx, wy, wz, 0.24, 2.75, 1.85, 0x1a242c);
          box(stone, fx + side * 0.22, wy, wz - 1.15, 0.52, 3.1, 0.42);
          box(stone, fx + side * 0.22, wy, wz + 1.15, 0.52, 3.1, 0.42);
        }
      }
    }
    // South & North ceremonial glass entrance bays on Building 3 N-S wing
    for (const [ez, dir] of [[nsS, 1], [nsN, -1]]) {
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
    label(ewE + 0.08, 12.6, ewWing.z + 6.8, halfPi, '3');
    label(nsWing.x + 8.6, 12.6, nsS + 0.08, 0, '3');

    // 2. TWIN PROMINENT BRIGHT-WHITE HORIZONTALLY-LOUVERED MECHANICAL PENTHOUSE CAGES (Photo skyline!)
    const cages = [
      { cx: ewE - 9.5, cz: ewWing.z, cw: 13.8, cd: 14.2, ch: 4.15 },
      { cx: nsWing.x, cz: nsN + 11.0, cw: 13.4, cd: 12.4, ch: 3.95 },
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

    // 3. SHADED CORNER HANGOUT PORCH & PROJECTING 2ND-FLOOR SLOTTED BALCONY (Anchored flush to SE inner corner!)
    const porchW = 6.2, porchD = 6.6;
    const porchX0 = nsE, porchZ0 = ewS;
    const porchCx = porchX0 + porchW * 0.5, porchCz = porchZ0 + porchD * 0.5;
    // Deep recessed dark glass ground entry under the porch
    box(glazing, porchX0 + 0.12, 2.2, porchCz + 0.1, 0.22, 4.1, 4.8, 0x101820);
    // 2nd-floor concrete balcony slab + rhythmic slotted Brutalist parapet!
    box(stone, porchCx, 4.72, porchCz, porchW + 0.35, 0.46, porchD + 0.35);
    registerSlab3D(porchCx, porchCz, porchW + 0.35, porchD + 0.35, 4.49, 5.9, 0, false);
    // Solid upper handrail beam + lower curb + thick vertical piers creating authentic slotted cutouts!
    box(stone, porchCx, 5.74, porchCz + porchD * 0.5, porchW + 0.2, 0.28, 0.28);
    box(stone, porchCx, 5.12, porchCz + porchD * 0.5, porchW + 0.2, 0.32, 0.26);
    box(stone, porchCx + porchW * 0.5, 5.74, porchCz, 0.28, 0.28, porchD + 0.2);
    box(stone, porchCx + porchW * 0.5, 5.12, porchCz, 0.26, 0.32, porchD + 0.2);
    for (let i = 0; i <= 4; i++) {
      const px = porchX0 + 0.2 + i * 1.48;
      box(stone, px, 5.44, porchCz + porchD * 0.5, 0.22, 0.42, 0.24);
    }
    for (let i = 0; i <= 4; i++) {
      const pz = porchZ0 + 0.2 + i * 1.55;
      box(stone, porchCx + porchW * 0.5, 5.44, pz, 0.24, 0.42, 0.22);
    }
    // Tall square concrete corner columns supporting the 2nd-floor balcony porch (clear shaded seating underneath!)
    for (const [cx, cz] of [[porchX0 + 0.5, porchZ0 + 6.3], [porchX0 + 5.9, porchZ0 + 6.3], [porchX0 + 5.9, porchZ0 + 0.5]]) {
      box(stone, cx, 2.42, cz, 0.46, 4.6, 0.46);
      registerPropBox3D(cx, cz, 0.52, 0.52);
    }
    // Shaded wooden/concrete hangout bench resting cleanly on the raised terrace beneath the corner porch
    box(trim, porchX0 + 2.8, 1.32, porchZ0 + 1.2, 2.4, 0.14, 0.52, 0x5c4b3c);
    registerPropBox3D(porchX0 + 2.8, porchZ0 + 1.2, 2.4, 0.55, 1.40);

    // 4. RAISED CONCRETE TERRACE PLAZA, LOW WALLS, BLACK RAILINGS & BROAD LAWN STEPS (Anchored to SE wing!)
    const terX0 = nsE + 0.4, terX1 = ewE + 3.6, terZ0 = ewS + 0.2, terZ1 = ewS + 10.4;
    const terCx = (terX0 + terX1) * 0.5, terCz = (terZ0 + terZ1) * 0.5;
    const terW = terX1 - terX0, terD = terZ1 - terZ0;
    const terTopY = 0.84;
    const terraceDeck = new THREE.Mesh(new THREE.BoxGeometry(terW, terTopY, terD), b3SmoothMat);
    terraceDeck.position.set(terCx, terTopY * 0.5, terCz);
    terraceDeck.receiveShadow = true;
    world.root.add(terraceDeck);
    registerPropBox3D(terCx, terCz, terW, terD, terTopY);

    // Solid low concrete retaining/seat walls framing the front terrace (leaving a crisp 5.4m stair opening!)
    const stairCx = terX0 + 6.5, stairW = 5.4;
    const leftWallW = Math.max(2.0, (stairCx - stairW * 0.5) - terX0);
    const rightWallX0 = stairCx + stairW * 0.5;
    const rightWallW = Math.max(4.0, terX1 - rightWallX0);
    for (const [wx, wz, ww, wd] of [
      [rightWallX0 + rightWallW * 0.5, terZ1 - 0.22, rightWallW, 0.44],
      [terX1 - 0.22, terCz, 0.44, terD],
      [terX0 + leftWallW * 0.5, terZ1 - 0.22, leftWallW, 0.44],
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
    buildBlackRailing(rightWallX0, terZ1 - 0.6, terX1 - 0.4, terZ1 - 0.6, terTopY + 0.76);
    buildBlackRailing(terX1 - 0.4, terZ0 + 0.4, terX1 - 0.4, terZ1 - 0.6, terTopY + 0.76);

    // Broad 5-tier weathered concrete lawn steps descending cleanly onto the sunlit grass + central black handrail!
    for (let s = 0; s < 5; s++) {
      const sy = terTopY - (s + 0.5) * (terTopY - 0.12) / 5;
      const sz = terZ1 + 0.35 + s * 0.56;
      const step = new THREE.Mesh(new THREE.BoxGeometry(stairW, sy, 0.62), b3SmoothMat);
      step.position.set(stairCx, sy * 0.5, sz);
      step.receiveShadow = true;
      world.root.add(step);
      registerPropBox3D(stairCx, sz, stairW, 0.62, sy + 0.02);
    }
    for (const side of [-1, 1]) {
      const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.58, 3.25), b3SmoothMat);
      cheek.position.set(stairCx + side * (stairW * 0.5 + 0.23), 0.46, terZ1 + 1.48);
      cheek.rotation.x = 0.24;
      cheek.castShadow = !world.isMobile;
      cheek.receiveShadow = true;
      world.root.add(cheek);
    }
    const centerRail = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 3.3, 8), b3RailMat);
    centerRail.rotation.x = Math.PI / 2 + 0.24;
    centerRail.position.set(stairCx, 1.24, terZ1 + 1.48);
    world.root.add(centerRail);
    for (const [pz, py, ph] of [[0.2, 1.32, 0.96], [1.48, 0.98, 0.94], [2.75, 0.64, 0.92]]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, ph, 8), b3RailMat);
      post.position.set(stairCx, py - ph * 0.25, terZ1 + pz);
      world.root.add(post);
    }
    const apron = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 4.4), b3SmoothMat);
    apron.rotation.x = -Math.PI / 2;
    apron.position.set(stairCx, 0.08, terZ1 + 4.9);
    apron.receiveShadow = true;
    world.root.add(apron);

    // Lush organic layered South Florida shrub border tucked cleanly along the front-right concrete terrace wall!
    const b3BedW = Math.max(6.0, rightWallW - 0.8);
    const b3Bed = new THREE.Mesh(
      new THREE.BoxGeometry(b3BedW, 0.08, 1.35),
      new THREE.MeshStandardMaterial({ color: 0x453221, roughness: 0.96 })
    );
    b3Bed.position.set(rightWallX0 + rightWallW * 0.5, 0.09, terZ1 + 0.78);
    world.root.add(b3Bed);
    const b3Leaves = new InstanceCollector();
    const leafGeo = new THREE.ConeGeometry(0.18, 0.78, 4);
    leafGeo.translate(0, 0.36, 0);
    const shrubGreens = [0x2a5a26, 0x3b7132, 0x4a8238, 0x224c22, 0x568b3d];
    const shrubCols = Math.max(12, Math.floor(b3BedW / 0.52));
    for (let i = 0; i < shrubCols; i++) {
      const bx = rightWallX0 + 0.6 + i * ((b3BedW - 0.8) / shrubCols);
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
    const buildDarkCapitalColumn = (cx, cz, yBot, yTop) => {
      const capH = 0.36;
      const shaftH = yTop - yBot - capH;
      box(trim, cx, yBot + shaftH * 0.5, cz, 0.42, shaftH, 0.42, 0xeae8e1);
      box(trim, cx, yTop - capH * 0.5, cz, 0.34, capH, 0.34, darkCap);
      registerPropBox3D(cx, cz, 0.46, 0.46);
    };
    const pavW = 10.6, pavD = 8.2;
    const pavCx = terX1 - pavW * 0.5, pavCz = terCz + 0.3;
    const pavSlab = new THREE.Mesh(
      new THREE.BoxGeometry(pavW, 0.82, pavD),
      [b3SmoothMat, b3SmoothMat, b3SmoothMat, world.waffleMat, b3SmoothMat, b3SmoothMat]
    );
    pavSlab.position.set(pavCx, 4.18, pavCz);
    pavSlab.castShadow = true;
    pavSlab.receiveShadow = true;
    world.root.add(pavSlab);
    registerSlab3D(pavCx, pavCz, pavW, pavD, 3.77, 4.62, 0, false);
    box(trim, pavCx, 4.18, pavCz + pavD * 0.5 + 0.02, 0.14, 0.84, 0.08, darkCap);
    for (const px of [pavCx - 4.2, pavCx, pavCx + 4.2]) {
      for (const pz of [pavCz - 3.2, pavCz + 3.2]) {
        buildDarkCapitalColumn(px, pz, terTopY, 3.77);
      }
    }
    // Lower connecting covered concrete walkway extending west from the pavilion to the shaded corner porch!
    const walkSpan = Math.max(6.0, (pavCx - pavW * 0.5) - porchX0);
    const walkCx = porchX0 + walkSpan * 0.5;
    const walkRoof = new THREE.Mesh(new THREE.BoxGeometry(walkSpan + 0.8, 0.56, 3.4), b3SmoothMat);
    walkRoof.position.set(walkCx, 3.68, terZ0 + 3.0);
    walkRoof.castShadow = true;
    walkRoof.receiveShadow = true;
    world.root.add(walkRoof);
    registerSlab3D(walkCx, terZ0 + 3.0, walkSpan + 0.8, 3.4, 3.40, 3.98, 0, false);
    for (const f of [0.15, 0.55, 0.92]) {
      buildDarkCapitalColumn(porchX0 + walkSpan * f, terZ0 + 4.4, terTopY, 3.4);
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
