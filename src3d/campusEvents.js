import { createSquad, playMatch } from './soccerPlayers.js';
// Dynamic MDC Kendall Campus Events System — Ultra-Lightweight & Mobile-First!
// Randomly spawns authentic MDC Kendall events (~2 in 3 sessions, or selectable on demand!):
// 1. MDC Sharks Live Soccer Match (Soccer Stadium — 10 animated players, live ball, cheering bleachers!)
// 2. Hispanic Heritage Month Celebration (Fred Shaw Plaza — banners, booths, stage & dancing crowd!)
// 3. Black History Month Celebration (Fred Shaw Plaza — red/gold/green heritage showcase, stage & crowd!)
// 4. Haitian Heritage Month Celebration (Fred Shaw Plaza — blue/red Kompa stage, art booths & crowd!)
// 5. Kendall STEM & Makerspace Expo (Bldg N / 6 Courtyard — demo tents, glowing 3D Shark & flying drones!)
import * as THREE from 'three';
import { to3D, clearEventColliders, registerEventBox3D, registerEventCircle3D, registerEventSlab3D } from './campusData.js';
import { createSignTexture } from './textures.js';
import { campusCharacters } from './campusCharacters.js';

export const CAMPUS_EVENTS = [
  {
    id: 'soccer',
    name: 'MDC Sharks Soccer Match',
    shortName: 'Sharks Soccer',
    icon: '⚽',
    locationName: 'Soccer Stadium (North Campus)',
    pos2D: [1448, 465],
    teleport2D: [1448, 675],
    desc: 'MDC Sharks vs. Rivals! Watch the live 5-a-side match & cheering bleachers at the Soccer Stadium.',
    weight: 0.30,
  },
  {
    id: 'hispanic',
    name: 'Hispanic Heritage Month',
    shortName: 'Hispanic Heritage',
    icon: '🎉',
    locationName: 'Fred Shaw Plaza',
    pos2D: [1500, 1132],
    teleport2D: [1500, 1215],
    desc: 'Celebrating Hispanic Heritage Month at Fred Shaw Plaza with Latin music, cafecito, pastelitos & student showcases!',
    palette: [0xf97316, 0xfacc15, 0xef4444, 0x06b6d4, 0xec4899],
    bannerTitle: 'HISPANIC HERITAGE MONTH',
    bannerSub: 'MIAMI DADE COLLEGE · KENDALL CAMPUS',
    booths: ['CAFECITO & PASTELITOS', 'LATIN MUSIC & DANCE', 'HERENCIA HISPANA ART'],
    accentHex: '#facc15',
    bgHex: '#7c1d18',
    weight: 0.22,
  },
  {
    id: 'black_history',
    name: 'Black History Month',
    shortName: 'Black History',
    icon: '✊🏾',
    locationName: 'Fred Shaw Plaza',
    pos2D: [1500, 1132],
    teleport2D: [1500, 1215],
    desc: 'Honoring Black History Month & MDC\'s 1960 legacy as Florida\'s first integrated junior college with jazz, poetry & exhibits!',
    palette: [0xdc2626, 0xfacc15, 0x16a34a, 0x1e293b, 0xf59e0b],
    bannerTitle: 'BLACK HISTORY MONTH',
    bannerSub: 'FLORIDA\'S FIRST INTEGRATED COLLEGE · EST. 1960',
    booths: ['MDC 1960 TRAILBLAZERS', 'JAZZ & SPOKEN WORD', 'CULTURAL HERITAGE ART'],
    accentHex: '#facc15',
    bgHex: '#143d22',
    weight: 0.20,
  },
  {
    id: 'haitian',
    name: 'Haitian Heritage Month',
    shortName: 'Haitian Heritage',
    icon: '🇭🇹',
    locationName: 'Fred Shaw Plaza',
    pos2D: [1500, 1132],
    teleport2D: [1500, 1215],
    desc: 'Celebrating Haitian Heritage Month at Fred Shaw Plaza with Kompa rhythms, vibrant art & Caribbean flavors!',
    palette: [0x1d4ed8, 0xdc2626, 0xfacc15, 0xffffff, 0x0ea5e9],
    bannerTitle: 'HAITIAN HERITAGE MONTH',
    bannerSub: 'L\'UNION FAIT LA FORCE · MDC KENDALL',
    booths: ['KOMPA & LIVE RHYTHMS', 'HAITIAN FINE ART', 'CARIBBEAN CUISINE'],
    accentHex: '#fde047',
    bgHex: '#102a6b',
    weight: 0.14,
  },
  {
    id: 'stem_expo',
    name: 'Kendall STEM & Makerspace Expo',
    shortName: 'STEM Expo',
    icon: '🤖',
    locationName: 'Building N / 6 Courtyard',
    pos2D: [1155, 1280],
    teleport2D: [1155, 1210],
    desc: 'Building N Makerspace & EnTec showcase! Watch hovering student drones & 3D-printed Shark prototypes.',
    weight: 0.14,
  },
];

// Lightweight low-poly celebratory crowd / soccer player builder (only 4 meshes per figure!)
function buildLitePerson(shirtHex, shortsHex, skinHex) {
  const g = new THREE.Group();
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.7 });
  const shortsMat = new THREE.MeshStandardMaterial({ color: shortsHex, roughness: 0.8 });
  const skinMat = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.65 });

  const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.82, 7), shortsMat);
  legs.position.y = 0.41;
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.62, 7), shirtMat);
  torso.position.y = 1.12;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), skinMat);
  head.position.y = 1.62;
  const arms = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.14, 0.14), shirtMat);
  arms.position.y = 1.26;
  g.add(legs, torso, head, arms);
  g.userData = { arms, head };
  return g;
}

export class CampusEventsManager {
  constructor(scene, audioEngine, { isMobile = false } = {}) {
    this.scene = scene;
    this.audio = audioEngine;
    this.isMobile = isMobile;
    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.activeEvent = null;
    this.eventPos3D = new THREE.Vector3();
    this.animators = [];
    this.sfxTimer = 3.0;

    // Organic random roll on entry: ~72% chance an iconic MDC Kendall event is live today!
    // (~1 in 3 sessions Soccer Match, ~1 in 3 Heritage Month Festival, ~1 in 3 Quiet Day or STEM Expo)
    this.rollRandomEvent();
  }

  rollRandomEvent() {
    const r = Math.random();
    if (r < 0.28) {
      // Quiet regular campus day (~28% of visits so events feel special!)
      this.setEvent(null);
      return null;
    }
    // Weighted pick among our 5 authentic MDC Kendall events
    let pick = Math.random();
    let acc = 0;
    for (const ev of CAMPUS_EVENTS) {
      acc += ev.weight;
      if (pick <= acc) {
        this.setEvent(ev.id);
        return ev;
      }
    }
    this.setEvent('soccer');
    return this.activeEvent;
  }

  clearEvent() {
    this.releaseMatch?.();
    this.releaseMatch = null;
    while (this.root.children.length > 0) {
      const child = this.root.children[0];
      this.root.remove(child);
    }
    clearEventColliders();
    this.animators = [];
    this.activeEvent = null;
  }

  setEvent(eventId) {
    this.clearEvent();
    if (!eventId || eventId === 'none') return null;

    const def = CAMPUS_EVENTS.find((e) => e.id === eventId);
    if (!def) return null;
    this.activeEvent = def;
    const p = to3D(def.pos2D[0], def.pos2D[1], 0);
    this.eventPos3D.set(p.x, 0, p.z);

    if (def.id === 'soccer') this._buildSoccerMatch(p);
    else if (def.id === 'stem_expo') this._buildStemExpo(p);
    else this._buildHeritageFestival(def, p);

    return def;
  }

  // ============================================================================
  // 1. LIVE MDC SHARKS SOCCER MATCH (Soccer Stadium)
  // ============================================================================
  _buildSoccerMatch(center) {
    const grp = new THREE.Group();
    this.root.add(grp);

    // Sideline MDC Sharks Championship Banners
    const bannerTex = createSignTexture('MDC SHARKS SOCCER', 'LIVE MATCH · KENDALL STADIUM', '#5eead4', '#0b2a5b');
    const bannerMat = new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.4 });
    [-18, 18].forEach((dz) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.25, 1.8, 10), bannerMat);
      b.position.set(center.x - 28, 1.1, center.z + dz);
      grp.add(b);
    });

    // Scoreboard at north end of pitch!
    const scoreTex = createSignTexture('SHARKS 2  —  1 VISITORS', 'MDC KENDALL STADIUM · LIVE', '#facc15', '#09152b');
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(11, 2.8, 0.4),
      new THREE.MeshStandardMaterial({ map: scoreTex, emissiveMap: scoreTex, emissive: new THREE.Color(0xffffff), emissiveIntensity: 0.45 })
    );
    board.position.set(center.x, 5.2, center.z - 46);
    grp.add(board);

    // One instanced crowd draw, with a staggered wave down the bleachers.
    const palette = [0x0e87c5, 0xe9ab23, 0xd3d4ce, 0x3258af, 0xc73049, 0x2dafa8];
    const skins = [0xe2b28a, 0xc98f65, 0x8a5c3e, 0xdca77e, 0xead0b8];
    const fans = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6),
      new THREE.MeshStandardMaterial({ roughness: .8 }), 36 * 9);
    const dummy = new THREE.Object3D();
    const tint = new THREE.Color();
    function cheer(elapsed, init = false) {
      let slot = 0;
      function part(x, y, z, w, h, d, color, tilt = 0) {
        dummy.position.set(x, y, z);
        dummy.scale.set(w, h, d);
        dummy.rotation.z = tilt;
        dummy.updateMatrix();
        fans.setMatrixAt(slot, dummy.matrix);
        if (init) fans.setColorAt(slot, tint.setHex(color));
        slot++;
      }
      for (let i = 0; i < 36; i++) {
        const row = i % 4;
        const x = center.x + 31.8 + row * 1.2;
        const y = .675 + row * .65;
        const z = center.z - 22 + Math.floor(i / 4) * 5.2 + (row % 2) * 1.2;
        const skin = skins[i % skins.length];
        const shirt = palette[i % palette.length];
        const wave = Math.max(0, Math.sin(elapsed * 2.4 + i * .33)) ** 4;
        const lift = .08 * wave;
        part(x, y + 1.1 + lift, z, .155, .37, .245, shirt);
        part(x, y + 1.58 + lift, z, .132, .181, .14, skin);
        part(x + .023, y + 1.68 + lift, z, .133, .104, .148, i % 3 ? 0x382923 : 0x1046a2);
        for (const side of [-1, 1]) {
          part(x, y + .46, z + side * .099, .096, .49, .092, 0x223249);
          part(x - .055, y + .058, z + side * .099, .145, .064, .082, 0x272525);
          const angle = .32 + wave * 2.4;
          const reach = .28 * Math.sin(angle);
          const drop = .28 * Math.cos(angle);
          part(x - reach, y + 1.31 + lift - drop, z + side * .226, .068, .32, .068, shirt, -angle);
          part(x - 2 * reach, y + 1.31 + lift - 2 * drop, z + side * .226, .076, .096, .07, skin);
        }
      }
      fans.instanceMatrix.needsUpdate = true;
    }
    cheer(0, true);
    grp.add(fans);


    const formations = [
      // MDC Sharks (Blue jerseys, attacking North)
      { team: 0, ox: 0, oz: 32, role: 'gk' },
      { team: 0, ox: -11, oz: 15, role: 'def' },
      { team: 0, ox: 11, oz: 14, role: 'def' },
      { team: 0, ox: -6, oz: -4, role: 'fwd' },
      { team: 0, ox: 8, oz: -9, role: 'fwd' },
      // Visitors (Coral-Red jerseys, attacking South)
      { team: 1, ox: 0, oz: -32, role: 'gk' },
      { team: 1, ox: -10, oz: -15, role: 'def' },
      { team: 1, ox: 10, oz: -14, role: 'def' },
      { team: 1, ox: -7, oz: 5, role: 'fwd' },
      { team: 1, ox: 6, oz: 10, role: 'fwd' },
    ];
    const squad = createSquad(formations, (f, i) => buildLitePerson(
      f.team ? 0xe11d48 : 0x0284c7, f.team ? 0xf8fafc : 0x0f172a, skins[i % skins.length]
    ));
    const { players } = squad;
    for (const p of players) grp.add(p.mesh);

    // Dark pentagons around the twelve original icosahedron vertices.
    const shell = new THREE.IcosahedronGeometry(.125, 5);
    const corners = new THREE.IcosahedronGeometry(.125).attributes.position;
    const points = shell.attributes.position;
    const colors = [];
    const v = new THREE.Vector3(), corner = new THREE.Vector3();
    for (let i = 0; i < points.count; i++) {
      v.fromBufferAttribute(points, i);
      let shade = 1;
      for (let j = 0; j < corners.count; j++) {
        if (v.distanceTo(corner.fromBufferAttribute(corners, j)) < .039) shade = .012;
      }
      colors.push(shade, shade, shade);
    }
    shell.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    const ball = new THREE.Mesh(shell, new THREE.MeshStandardMaterial({ vertexColors: true }));
    ball.castShadow = true;
    grp.add(ball);
    this.releaseMatch = () => {
      squad.dispose();
      fans.dispose();
      for (const obj of grp.children) {
        if (obj.isMesh) obj.geometry.dispose();
      }
      for (const mat of [bannerMat, board.material, fans.material, ball.material]) {
        mat.dispose();
      }
    };
    this.animators.push((dt, elapsed, viewer) => {
      playMatch(players, ball, center, elapsed, dt, viewer);

      cheer(elapsed);
    });
  }

  // ============================================================================
  // 2. HERITAGE MONTH FESTIVALS (Hispanic / Black History / Haitian Heritage)
  // ============================================================================
  upgradeToRealisticCrowd() {
    if (!campusCharacters.ready || !this.activeEvent) return;
    if (['soccer', 'hispanic', 'black_history', 'haitian'].includes(this.activeEvent.id)) {
      this.setEvent(this.activeEvent.id);
    }
  }

  _buildHeritageFestival(def, center) {
    const grp = new THREE.Group();
    this.root.add(grp);

    const poleMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.4, metalness: 0.5 });
    const stageMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
    const tableMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 });

    // 1. Outdoor Cultural Stage on East Side of Fred Shaw Plaza (jumpable stage deck + solid backdrop!)
    const stageX = center.x + 12.5;
    const stageZ = center.z - 2.0;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.85, 11.5), stageMat);
    deck.position.set(stageX, 0.5, stageZ);
    grp.add(deck);
    registerEventBox3D(stageX, stageZ, 6.8, 11.5, 0.92);
    registerEventBox3D(stageX + 3.0, stageZ, 0.6, 11.2, Infinity);

    // Big Vibrant Festival Stage Backdrop Banner!
    const heroTex = createSignTexture(def.bannerTitle, def.bannerSub, def.accentHex, def.bgHex);
    const backdrop = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 3.6, 11.2),
      new THREE.MeshStandardMaterial({
        map: heroTex, emissiveMap: heroTex, emissive: new THREE.Color(0xffffff), emissiveIntensity: 0.48,
      })
    );
    backdrop.position.set(stageX + 3.0, 2.75, stageZ);
    grp.add(backdrop);

    // Pulsing neon speaker stacks flanking stage
    const speakerNeonMat = new THREE.MeshStandardMaterial({
      color: def.palette[0], emissive: def.palette[1], emissiveIntensity: 1.4,
    });
    [-4.8, 4.8].forEach((sz) => {
      const spk = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.2, 1.2), stageMat);
      spk.position.set(stageX - 1.2, 2.0, stageZ + sz);
      const ring = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.8, 0.9), speakerNeonMat);
      ring.position.set(stageX - 1.78, 2.0, stageZ + sz);
      grp.add(spk, ring);
    });

    // 2. Three Pop-Up Cultural Heritage Canopy Tents around Fred Shaw Plaza (mathematically clear of all planters, palms, bougainvillea & cabanas!)
    const tentSpots = [
      { x: center.x - 21.0, z: center.z - 3.5, rot: Math.PI / 2, col: def.palette[0], label: def.booths[0] },
      { x: center.x - 2.0, z: center.z - 13.5, rot: 0, col: def.palette[1], label: def.booths[1] },
      { x: center.x + 12.5, z: center.z + 11.5, rot: Math.PI, col: def.palette[2], label: def.booths[2] },
    ];
    for (const t of tentSpots) {
      const tg = new THREE.Group();
      tg.position.set(t.x, 0.1, t.z);
      tg.rotation.y = t.rot;

      // Canopy roof
      const canopy = new THREE.Mesh(
        new THREE.ConeGeometry(3.4, 1.35, 4),
        new THREE.MeshStandardMaterial({ color: t.col, roughness: 0.65 })
      );
      canopy.rotation.y = Math.PI / 4;
      canopy.position.y = 3.25;
      tg.add(canopy);

      // 4 slim white canopy legs
      [[-2.1, -2.1], [2.1, -2.1], [-2.1, 2.1], [2.1, 2.1]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 6), poleMat);
        leg.position.set(lx, 1.3, lz);
        tg.add(leg);
      });

      // Booth table + crisp sign banner! (Collide on the table & corner legs, not an oversized invisible cube)
      const tbl = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.85, 1.0), tableMat);
      tbl.position.set(0, 0.45, 1.2);
      tg.add(tbl);
      const cosR = Math.cos(t.rot);
      const sinR = Math.sin(t.rot);
      const tblX = t.x + 1.2 * sinR;
      const tblZ = t.z + 1.2 * cosR;
      const isSideways = Math.abs(sinR) > 0.7;
      registerEventBox3D(tblX, tblZ, isSideways ? 1.1 : 3.4, isSideways ? 3.4 : 1.1, 0.92);
      [[-2.1, -2.1], [2.1, -2.1], [-2.1, 2.1], [2.1, 2.1]].forEach(([lx, lz]) => {
        const px = t.x + lx * cosR + lz * sinR;
        const pz = t.z - lx * sinR + lz * cosR;
        registerEventCircle3D(px, pz, 0.14);
      });

      const bTex = createSignTexture(t.label, def.shortName.toUpperCase(), def.accentHex, def.bgHex);
      const bSign = new THREE.Mesh(
        new THREE.BoxGeometry(3.6, 0.85, 0.14),
        new THREE.MeshStandardMaterial({ map: bTex, emissiveMap: bTex, emissive: new THREE.Color(0xffffff), emissiveIntensity: 0.35 })
      );
      bSign.position.set(0, 2.45, 2.15);
      tg.add(bSign);
      grp.add(tg);
      registerEventSlab3D(t.x, t.z, 4.4, 4.4, 2.55, 3.95, t.rot, false);
    }

    // 3. Overhead Festive Cultural Flag Bunting Garlands (1 GPU InstancedMesh!)
    const buntingCount = 48;
    const flagGeo = new THREE.ConeGeometry(0.42, 0.72, 3);
    flagGeo.rotateX(Math.PI);
    const flagMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, side: THREE.DoubleSide });
    const flagInst = new THREE.InstancedMesh(flagGeo, flagMat, buntingCount);
    const dummy = new THREE.Object3D();
    const lines = [
      { a: [center.x - 16, center.z - 16], b: [center.x + 15, center.z - 14] },
      { a: [center.x - 16, center.z + 14], b: [center.x + 15, center.z + 14] },
      { a: [center.x - 16, center.z - 16], b: [center.x + 15, center.z + 14] },
    ];
    let fi = 0;
    for (const ln of lines) {
      const perLine = 16;
      for (let i = 0; i < perLine && fi < buntingCount; i++) {
        const t = (i + 0.5) / perLine;
        const fx = ln.a[0] + (ln.b[0] - ln.a[0]) * t;
        const fz = ln.a[1] + (ln.b[1] - ln.a[1]) * t;
        const sag = Math.sin(t * Math.PI) * 1.4;
        dummy.position.set(fx, 6.2 - sag, fz);
        dummy.rotation.set(0, Math.atan2(ln.b[0] - ln.a[0], ln.b[1] - ln.a[1]), 0);
        dummy.updateMatrix();
        flagInst.setMatrixAt(fi, dummy.matrix);
        flagInst.setColorAt(fi, new THREE.Color(def.palette[fi % def.palette.length]));
        fi++;
      }
    }
    flagInst.instanceMatrix.needsUpdate = true;
    if (flagInst.instanceColor) flagInst.instanceColor.needsUpdate = true;
    grp.add(flagInst);

    // 4. Animated Celebrating Festival Crowd in front of the stage (Realistic SkinnedMesh students when ready!)
    const dancers = [];
    const skinnedDancers = [];
    const skins = [0xe2b28a, 0x8a5c3e, 0xc98f65, 0xead0b8, 0xa8704a];
    const crowdCount = campusCharacters.ready ? (this.isMobile ? 5 : 7) : 10;
    const festivalClips = ['talk', 'agree', 'idle'];

    for (let i = 0; i < crowdCount; i++) {
      const col = def.palette[i % def.palette.length];
      const dx = stageX - 4.8 - (i % 3) * 2.3;
      const dz = stageZ - 4.8 + Math.floor(i / 3) * 3.1 + (i % 2) * 1.1;

      if (campusCharacters.ready) {
        const sk = campusCharacters.createCharacter({
          name: i % 2 === 0 ? 'Sofia' : 'Carlos',
          archetype: i % 2 === 0 ? 'female' : 'male',
          shirtColor: col,
          backpackColor: 0x1e293b,
          withBackpack: i % 3 === 0,
          heightScale: 0.94 + (i % 5) * 0.025,
          phaseOffset: (i * 0.29) % 1,
          speedVariance: 0.9 + (i % 4) * 0.06,
          defaultAnim: festivalClips[i % festivalClips.length],
        });
        if (sk) {
          sk.group.position.set(dx, 0.14, dz);
          sk.group.lookAt(stageX, 0.14, stageZ);
          grp.add(sk.group);
          skinnedDancers.push(sk);
          continue;
        }
      }

      const person = buildLitePerson(col, 0x1e293b, skins[i % skins.length]);
      person.position.set(dx, 0.14, dz);
      person.lookAt(stageX, 0.14, stageZ);
      grp.add(person);
      dancers.push({ mesh: person, baseY: 0.14, phase: i * 0.9 });
    }

    this.animators.push((dt, elapsed) => {
      speakerNeonMat.emissiveIntensity = 1.1 + Math.sin(elapsed * 8.0) * 0.6;
      for (const sk of skinnedDancers) {
        sk.controller.update(dt, 18.0);
      }
      for (const d of dancers) {
        const beat = Math.sin(elapsed * 6.5 + d.phase);
        d.mesh.position.y = d.baseY + Math.max(0, beat) * 0.24;
        d.mesh.rotation.z = Math.sin(elapsed * 3.25 + d.phase) * 0.08;
        d.mesh.userData.arms.rotation.x = Math.sin(elapsed * 6.5 + d.phase) * 0.65;
      }
    });
  }

  // ============================================================================
  // 3. KENDALL STEM & MAKERSPACE EXPO (Building N / 6 Courtyard)
  // ============================================================================
  _buildStemExpo(center) {
    const grp = new THREE.Group();
    this.root.add(grp);

    const tentMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.55 });
    const poleMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.6 });

    // Demo Tent + Sign
    const canopy = new THREE.Mesh(new THREE.ConeGeometry(3.8, 1.4, 4), tentMat);
    canopy.rotation.y = Math.PI / 4;
    canopy.position.set(center.x, 3.3, center.z);
    grp.add(canopy);
    [[-2.4, -2.4], [2.4, -2.4], [-2.4, 2.4], [2.4, 2.4]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 6), poleMat);
      leg.position.set(center.x + lx, 1.3, center.z + lz);
      grp.add(leg);
    });

    const signTex = createSignTexture('KENDALL STEM & MAKERSPACE EXPO', '3D PRINTING · ROBOTICS · DRONES', '#5eead4', '#0c1c36');
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(6.4, 1.5, 0.2),
      new THREE.MeshStandardMaterial({ map: signTex, emissiveMap: signTex, emissive: new THREE.Color(0xffffff), emissiveIntensity: 0.45 })
    );
    sign.position.set(center.x, 4.3, center.z);
    grp.add(sign);

    // Glowing Holographic 3D-Printed Shark Pedestal!
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.3, 1.1, 12), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
    ped.position.set(center.x, 0.55, center.z);
    registerEventCircle3D(center.x, center.z, 1.45);
    const holoShark = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.95, 1),
      new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 1.5, wireframe: true })
    );
    holoShark.position.set(center.x, 2.1, center.z);
    grp.add(ped, holoShark);

    // 3 Zippy Neon-Lit Student Quadcopter Drones flying smooth figure-8 loops overhead!
    const drones = [];
    const droneCols = [0xff2e93, 0x22d3ee, 0xfacc15];
    for (let i = 0; i < 3; i++) {
      const dg = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(0.75, 0.16, 0.75),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: droneCols[i], emissiveIntensity: 1.6 })
      );
      dg.add(body);
      grp.add(dg);
      drones.push({ mesh: dg, phase: i * 2.1, h: 6.0 + i * 1.4 });
    }

    this.animators.push((dt, elapsed) => {
      holoShark.rotation.y = elapsed * 1.8;
      holoShark.position.y = 2.0 + Math.sin(elapsed * 3.0) * 0.2;
      for (const dr of drones) {
        const t = elapsed * 1.1 + dr.phase;
        dr.mesh.position.set(
          center.x + Math.sin(t) * 11.5,
          dr.h + Math.sin(t * 2.3) * 0.8,
          center.z + Math.sin(t * 2.0) * 6.5
        );
        dr.mesh.rotation.y = elapsed * 6;
      }
    });
  }

  update(dt, elapsed, playerPos3D) {
    if (!this.activeEvent) return;
    const dist = playerPos3D ? this.eventPos3D.distanceTo(playerPos3D) : 0;

    // Distance-cull entire event on mobile when across campus -> 0 GPU cost when far away!
    const cullRange = this.isMobile ? 125 : 260;
    this.root.visible = dist < cullRange;
    if (!this.root.visible) return;

    for (let i = 0; i < this.animators.length; i++) {
      this.animators[i](dt, elapsed, playerPos3D);
    }

    // Spatial live event audio cues when close!
    if (dist < 48 && this.audio) {
      this.sfxTimer -= dt;
      if (this.sfxTimer <= 0) {
        this.sfxTimer = 9 + Math.random() * 8;
        if (this.activeEvent.id === 'soccer') {
          this.audio.playEventSound('soccer', Math.max(0.25, 1 - dist / 50));
        } else if (this.activeEvent.id !== 'stem_expo') {
          this.audio.playEventSound('festival', Math.max(0.25, 1 - dist / 50));
        }
      }
    }
  }
}
