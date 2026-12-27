// Living Miami Campus Ecosystem:
// 1. "Find the Birds" — 6 Animated South Florida Bird Species with Field Guide Spotting
// 2. Bilingual Miami NPCs — Authentic Spanish & "Bro" English with Spatial Bubbles & Speech Synthesis
import * as THREE from 'three';
import {
  to3D, to2D, overlapsAnySolid, getBaseGroundHeight2D, BIRD_SPECIES, FLORA_SPECIES, NPC_SPAWNS, PROFESSOR_SPAWNS,
} from './campusData.js';
import { buildCharacterMesh } from './playerAndVehicles.js';
import { campusCharacters } from './campusCharacters.js';
import {
  STUDENT_CHATTER_POOL, PROFESSOR_FACTS_POOL, ShuffledDeck, normalizeMiamiSpeech,
} from './campusDialogue.js';

const STORAGE_BIRDS_KEY = 'mdc3d_spotted_birds_v1';
const STORAGE_FLORA_KEY = 'mdc3d_spotted_flora_v1';

function buildBirdMesh(speciesId) {
  const grp = new THREE.Group();
  let leftWing = null;
  let rightWing = null;

  if (speciesId === 'muscovy') {
    // Plump iconic MDC Kendall Muscovy Duck with red facial caruncles!
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 });
    const beakMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.6 });

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), whiteMat);
    body.scale.set(0.85, 0.75, 1.45);
    body.position.y = 0.34;
    body.castShadow = true;
    grp.add(body);

    const wingPatch = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), darkMat);
    wingPatch.scale.set(0.95, 0.55, 1.15);
    wingPatch.position.set(0, 0.4, -0.05);
    grp.add(wingPatch);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), whiteMat);
    head.position.set(0, 0.62, 0.34);
    grp.add(head);

    const mask = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), redMat);
    mask.position.set(0, 0.62, 0.44);
    grp.add(mask);

    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 6), beakMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.6, 0.54);
    grp.add(beak);
  } else if (speciesId === 'ibis') {
    // American White Ibis with long legs & curved coral-pink beak
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 });
    const pinkMat = new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.5 });

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 8), whiteMat);
    body.scale.set(0.8, 0.75, 1.4);
    body.position.y = 0.65;
    body.castShadow = true;
    grp.add(body);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.42, 6), whiteMat);
    neck.position.set(0, 0.9, 0.25);
    neck.rotation.x = 0.35;
    grp.add(neck);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), whiteMat);
    head.position.set(0, 1.08, 0.35);
    grp.add(head);

    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.34, 6), pinkMat);
    beak.rotation.x = Math.PI * 0.62;
    beak.position.set(0, 1.0, 0.52);
    grp.add(beak);

    [-0.08, 0.08].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.55, 5), pinkMat);
      leg.position.set(lx, 0.28, 0);
      grp.add(leg);
    });
  } else if (speciesId === 'parakeet') {
    // Bright neon-green Miami Monk Parakeet!
    const greenMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x16a34a, emissiveIntensity: 0.25 });
    const bellyMat = new THREE.MeshStandardMaterial({ color: 0xd9f99d, roughness: 0.6 });
    const beakMat = new THREE.MeshStandardMaterial({ color: 0xfde047 });

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), greenMat);
    body.scale.set(0.85, 1.25, 0.95);
    body.position.y = 0.3;
    grp.add(body);

    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), bellyMat);
    chest.position.set(0, 0.32, 0.1);
    grp.add(chest);

    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.55, 5), greenMat);
    tail.rotation.x = -Math.PI * 0.72;
    tail.position.set(0, 0.14, -0.26);
    grp.add(tail);

    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.12, 6), beakMat);
    beak.rotation.x = Math.PI * 0.6;
    beak.position.set(0, 0.48, 0.2);
    grp.add(beak);
    grp.scale.setScalar(1.35);
  } else if (speciesId === 'heron') {
    // Great Blue Heron / Anhinga drying wings on the lakeside!
    const slateMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.75 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
    const beakMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b });

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), slateMat);
    body.scale.set(0.75, 1.1, 1.3);
    body.position.y = 0.95;
    body.castShadow = true;
    grp.add(body);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.65, 6), slateMat);
    neck.position.set(0, 1.45, 0.18);
    neck.rotation.x = 0.18;
    grp.add(neck);

    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.32, 6), beakMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 1.74, 0.38);
    grp.add(beak);

    const wingGeo = new THREE.BoxGeometry(0.95, 0.06, 0.45);
    leftWing = new THREE.Mesh(wingGeo, darkMat);
    leftWing.position.set(-0.58, 1.02, 0);
    rightWing = new THREE.Mesh(wingGeo, darkMat);
    rightWing.position.set(0.58, 1.02, 0);
    grp.add(leftWing, rightWing);

    [-0.1, 0.1].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.85, 5), darkMat);
      leg.position.set(lx, 0.42, 0);
      grp.add(leg);
    });
  } else {
    // Mockingbird or Soaring Miami Laughing Gull (animated flapping wings!)
    const isGull = speciesId === 'gull';
    const bodyMat = new THREE.MeshStandardMaterial({ color: isGull ? 0xf8fafc : 0x94a3b8, roughness: 0.7 });
    const wingMat = new THREE.MeshStandardMaterial({ color: isGull ? 0x475569 : 0x64748b, roughness: 0.75 });

    const body = new THREE.Mesh(new THREE.SphereGeometry(isGull ? 0.28 : 0.18, 8, 8), bodyMat);
    body.scale.set(0.8, 0.7, 1.6);
    grp.add(body);

    const wLen = isGull ? 1.25 : 0.55;
    const lwGeo = new THREE.BoxGeometry(wLen, 0.05, isGull ? 0.34 : 0.22);
    lwGeo.translate(-wLen * 0.5, 0, 0);
    leftWing = new THREE.Mesh(lwGeo, wingMat);
    leftWing.position.set(-0.1, 0.04, 0);

    const rwGeo = new THREE.BoxGeometry(wLen, 0.05, isGull ? 0.34 : 0.22);
    rwGeo.translate(wLen * 0.5, 0, 0);
    rightWing = new THREE.Mesh(rwGeo, wingMat);
    rightWing.position.set(0.1, 0.04, 0);

    grp.add(leftWing, rightWing);
    if (isGull) grp.scale.setScalar(1.35);
  }

  grp.userData = { leftWing, rightWing };
  return grp;
}

export class WildlifeAndNpcs {
  constructor(scene, audioEngine, bubbleLayerEl, { isMobile = false } = {}) {
    this.scene = scene;
    this.audio = audioEngine;
    this.bubbleLayer = bubbleLayerEl;
    this.isMobile = isMobile;

    this.birds = [];
    this.spottedSpecies = new Set(this._loadSet(STORAGE_BIRDS_KEY));
    this.floraSpecimens = [];
    this.spottedFlora = new Set(this._loadSet(STORAGE_FLORA_KEY));
    this.npcs = [];
    this.pausedNpcIds = new Set();
    this.activeBubbles = new Map();
    this.speechEnabled = true;
    this.lastGlobalSpeechAt = 0;
    this.voices = [];
    this.studentDeck = new ShuffledDeck(STUDENT_CHATTER_POOL);
    this.professorDeck = new ShuffledDeck(PROFESSOR_FACTS_POOL);

    this._initSpeechVoices();
    this._spawnBirds();
    this._spawnFloraSpecimens();
    this._spawnNpcs();
  }

  _loadSet(key) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return [];
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  }

  _saveSet(key, set) {
    try {
      localStorage.setItem(key, JSON.stringify([...set]));
    } catch {}
  }

  _initSpeechVoices() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const load = () => {
      this.voices = window.speechSynthesis.getVoices() || [];
    };
    load();
    window.speechSynthesis.onvoiceschanged = load;
  }

  _pickVoice(lang) {
    if (!this.voices.length) return null;
    if (lang === 'es') {
      return (
        this.voices.find((v) => /es[-_]US/i.test(v.lang)) ||
        this.voices.find((v) => /es[-_]MX|es[-_]419|es[-_]ES/i.test(v.lang)) ||
        this.voices.find((v) => v.lang.toLowerCase().startsWith('es')) ||
        null
      );
    }
    return (
      this.voices.find((v) => /en[-_]US/i.test(v.lang) && /natural|google|david|mark|aria|guy/i.test(v.name)) ||
      this.voices.find((v) => /en[-_]US/i.test(v.lang)) ||
      null
    );
  }

  speakLine(line, pitchOffset = 0, isProfessor = false) {
    if (!this.speechEnabled) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      if (window.speechSynthesis.speaking) return;
      const spokenText = line.lang === 'en' ? normalizeMiamiSpeech(line.text) : line.text.replace(/\bSW\s+(\d+)/gi, 'Southwest $1');
      const utt = new SpeechSynthesisUtterance(spokenText);
      const voice = this._pickVoice(line.lang);
      if (voice) utt.voice = voice;
      utt.lang = line.lang === 'es' ? 'es-US' : 'en-US';
      utt.rate = isProfessor ? 0.97 : (line.lang === 'es' ? 1.06 : 1.04);
      utt.pitch = Math.max(0.75, Math.min(1.35, (isProfessor ? 0.96 : 1.0) + pitchOffset));
      utt.volume = 0.82;
      window.speechSynthesis.speak(utt);
    } catch {}
  }

  _spawnBirds() {
    let idx = 0;
    for (const sp of BIRD_SPECIES) {
      for (const [bx, by] of sp.spawns) {
        const p3 = to3D(bx, by, 0);
        const mesh = buildBirdMesh(sp.id);

        let baseY = 0.05;
        if (sp.id === 'parakeet') baseY = 9.2 + (idx % 3) * 1.4; // Perched in palm crowns!
        else if (sp.id === 'mockingbird') baseY = 4.6 + (idx % 3) * 0.9; // In Poincianas & shrubs!
        else if (sp.id === 'gull') baseY = 21.0 + (idx % 4) * 3.5; // Soaring overhead!

        mesh.position.set(p3.x, baseY, p3.z);
        this.scene.add(mesh);

        // Subtle glowing indicator ring on unspotted ground birds / halo on perched birds when close
        const haloMat = new THREE.MeshBasicMaterial({
          color: sp.accent,
          transparent: true,
          opacity: 0.45,
          side: THREE.DoubleSide,
        });
        const halo = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.08, 16), haloMat);
        halo.rotation.x = -Math.PI / 2;
        halo.position.y = sp.id === 'gull' || sp.id === 'parakeet' ? 0 : 0.08;
        mesh.add(halo);

        this.birds.push({
          species: sp,
          mesh,
          halo,
          home: new THREE.Vector3(p3.x, baseY, p3.z),
          pos: new THREE.Vector3(p3.x, baseY, p3.z),
          heading: (idx * 1.37) % (Math.PI * 2),
          phase: idx * 1.7,
          callCooldown: 2 + (idx % 5) * 2.5,
          orbitRadius: sp.id === 'gull' ? 28 + (idx % 3) * 10 : (sp.id === 'mockingbird' ? 6 : 8),
        });
        idx++;
      }
    }
  }

  _spawnFloraSpecimens() {
    let idx = 0;
    for (const sp of FLORA_SPECIES) {
      for (const [fx, fy] of sp.spawns) {
        const p3 = to3D(fx, fy, 0);
        // Subtle glowing botanical discovery ring on the ground around unspotted flora!
        const ringMat = new THREE.MeshBasicMaterial({
          color: sp.accent,
          transparent: true,
          opacity: 0.52,
          side: THREE.DoubleSide,
        });
        const ring = new THREE.Mesh(new THREE.RingGeometry(1.45, 1.85, 22), ringMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(p3.x, 0.16, p3.z);
        this.scene.add(ring);

        this.floraSpecimens.push({
          species: sp,
          pos: new THREE.Vector3(p3.x, 1.8, p3.z),
          ring,
          phase: idx * 0.9,
        });
        idx++;
      }
    }
  }

  _spawnNpcs() {
    const allPeople = [...NPC_SPAWNS, ...PROFESSOR_SPAWNS];
    allPeople.forEach((def, idx) => {
      const p3 = to3D(def.pos[0], def.pos[1], 0);
      const mesh = buildCharacterMesh({
        isProfessor: Boolean(def.isProfessor),
        shirtColor: def.shirt,
        accentColor: def.accent || 0xffffff,
        skinColor: def.skin,
        hairColor: def.hair,
        pantsColor: def.isProfessor ? 0x1e293b : (idx % 2 === 0 ? 0x1e293b : 0x334155),
        backpackColor: idx % 3 === 0 ? 0x0f172a : 0x475569,
        prop: (!def.isProfessor && idx % 5 === 0) ? 'cafecito' : null,
      });
      mesh.position.set(p3.x, 0, p3.z);
      mesh.rotation.y = def.facing || 0;
      this.scene.add(mesh);

      const patrolPts = def.patrol ? def.patrol.map(([px, py]) => to3D(px, py, 0)) : null;

      this.npcs.push({
        id: def.id || `npc_${idx}`,
        def,
        idx,
        isProfessor: Boolean(def.isProfessor),
        mesh,
        skinned: null,
        pos: new THREE.Vector3(p3.x, 0, p3.z),
        heading: def.facing || 0,
        patrolPts,
        patrolTarget: 1,
        stridePhase: idx * 1.1,
        walkSpeed: def.isProfessor ? (1.65 + (idx % 3) * 0.14) : (2.15 + (idx % 5) * 0.18),
        walkClip: (def.isProfessor || idx % 3 === 0) ? 'walk_formal' : 'walk',
        lineIdx: idx % def.lines.length,
        chatterCooldown: def.isProfessor ? 1.5 : (2 + (idx % 4) * 2),
        pitchOffset: ((idx % 5) - 2) * 0.06,
        activeText: null,
        activeLang: 'en',
        bubbleTimer: 0,
      });
    });
  }

  upgradeToRealisticNpcs() {
    if (!campusCharacters.ready) return false;
    for (const n of this.npcs) {
      if (n.skinned) continue;
      // Give every campus student & professor individualized stature, pace, and phase offset (zero synchronized clones!)
      const stature = n.isProfessor
        ? (0.97 + ((n.idx * 7) % 9) * 0.014)
        : (0.93 + ((n.idx * 11) % 13) * 0.011);
      const speedVar = 0.88 + ((n.idx * 17) % 13) * 0.02;
      const phaseOffset = ((n.idx * 0.37) % 1);
      const skinned = campusCharacters.createCharacter({
        name: n.def.name,
        title: n.def.title || '',
        shirtColor: n.def.shirt,
        hairColor: n.def.hair,
        accentColor: n.def.accent || 0x8b1e3f,
        backpackColor: n.idx % 3 === 0 ? 0x0f172a : (n.idx % 3 === 1 ? 0x1e3a5f : 0x475569),
        isProfessor: n.isProfessor,
        withBackpack: !n.isProfessor && (n.idx % 4 !== 3),
        heightScale: stature,
        phaseOffset,
        speedVariance: speedVar,
        defaultAnim: 'idle',
      });
      if (!skinned) continue;
      this.scene.remove(n.mesh);
      skinned.group.position.copy(n.pos);
      skinned.group.rotation.y = n.heading;
      this.scene.add(skinned.group);
      n.mesh = skinned.group;
      n.skinned = skinned;
    }
    return true;
  }

  interactNearest(playerPos, camera, binoculars) {
    // 1. Check nearby strolling Professor or Student if very close (< 6.5m)
    const closeNpc = this.findNearestNpc(playerPos, 6.5);
    if (closeNpc && closeNpc.isProfessor) {
      const line = this._triggerNpcLine(closeNpc, true);
      return { kind: 'npc', npc: closeNpc, line };
    }

    // 2. Check for bird spotting!
    const birdHit = this.findSpottableBird(playerPos, camera, binoculars);
    if (birdHit) {
      return this.spotBird(birdHit);
    }

    // 3. Check for South Florida plant/tree identification!
    const floraHit = this.findSpottableFlora(playerPos, camera, binoculars);
    if (floraHit) {
      return this.spotFlora(floraHit);
    }

    // 4. Check for nearby NPC to chat with!
    const npc = closeNpc || this.findNearestNpc(playerPos, 9.5);
    if (npc) {
      const line = this._triggerNpcLine(npc, true);
      return { kind: 'npc', npc, line };
    }
    return null;
  }

  spotBird(bird) {
    const isNew = !this.spottedSpecies.has(bird.species.id);
    if (isNew) {
      this.spottedSpecies.add(bird.species.id);
      this._saveSet(STORAGE_BIRDS_KEY, this.spottedSpecies);
    }
    if (this.audio) {
      this.audio.playBirdCall(bird.species.id, 1.0);
      if (isNew) this.audio.playBirdSpottedFanfare();
    }
    return { kind: 'bird', species: bird.species, isNew, totalSpotted: this.spottedSpecies.size };
  }

  spotFlora(specimen) {
    const isNew = !this.spottedFlora.has(specimen.species.id);
    if (isNew) {
      this.spottedFlora.add(specimen.species.id);
      this._saveSet(STORAGE_FLORA_KEY, this.spottedFlora);
    }
    if (this.audio) {
      if (isNew) this.audio.playBirdSpottedFanfare();
      else this.audio.playPickup('water');
    }
    return { kind: 'flora', species: specimen.species, isNew, totalSpotted: this.spottedFlora.size };
  }

  findSpottableFlora(playerPos, camera, binoculars) {
    const maxDist = binoculars ? 36 : 9.5;
    let best = null;
    let bestScore = Infinity;
    const camDir = new THREE.Vector3();
    camera.getWorldDirection(camDir);

    for (const f of this.floraSpecimens) {
      const dist = Math.hypot(f.pos.x - playerPos.x, f.pos.z - playerPos.z);
      if (dist > maxDist) continue;
      const toPlant = f.pos.clone().sub(camera.position).normalize();
      const align = camDir.dot(toPlant);
      if (dist < 6.0 || align > (binoculars ? 0.92 : 0.78)) {
        const unspottedBonus = this.spottedFlora.has(f.species.id) ? 8 : 0;
        const score = dist + unspottedBonus - align * 4;
        if (score < bestScore) {
          bestScore = score;
          best = f;
        }
      }
    }
    return best;
  }

  pauseNpc(id) {
    if (!id) return;
    this.pausedNpcIds.add(id);
    const npc = this.getNpcById(id);
    if (npc) {
      npc.bubbleTimer = 0;
      const el = this.activeBubbles.get(npc.id);
      if (el) el.style.display = 'none';
    }
  }

  resumeNpc(id) {
    if (!id) return;
    this.pausedNpcIds.delete(id);
  }

  getNpcById(id) {
    return this.npcs.find((n) => n.id === id) || null;
  }

  findSpottableBird(playerPos, camera, binoculars, extraBirds = []) {
    const maxDist = binoculars ? 65 : 22;
    let best = null;
    let bestScore = Infinity;
    const camDir = new THREE.Vector3();
    camera.getWorldDirection(camDir);

    const allBirds = extraBirds && extraBirds.length ? [...this.birds, ...extraBirds] : this.birds;
    for (const b of allBirds) {
      if (!b || !b.pos) continue;
      const dist = b.pos.distanceTo(playerPos);
      if (dist > maxDist) continue;
      const toBird = b.pos.clone().sub(camera.position).normalize();
      const align = camDir.dot(toBird);
      // Either close by, or centered in binoculars/camera view!
      if (dist < 10 || align > (binoculars ? 0.92 : 0.72)) {
        const unspottedBonus = this.spottedSpecies.has(b.species.id) ? 12 : 0;
        const score = dist + unspottedBonus - align * 8;
        if (score < bestScore) {
          bestScore = score;
          best = b;
        }
      }
    }
    return best;
  }

  findNearestNpc(playerPos, maxDist = 8.5) {
    let best = null;
    let bestD = maxDist * maxDist;
    for (const n of this.npcs) {
      const dx = n.pos.x - playerPos.x;
      const dz = n.pos.z - playerPos.z;
      const dSq = dx * dx + dz * dz;
      if (dSq < bestD) {
        bestD = dSq;
        best = n;
      }
    }
    return best;
  }

  _triggerNpcLine(npc, forceSpeak = false) {
    // First interaction uses a signature location line, then draws freely from our massive
    // shuffled no-repeat pools (75+ Miami student comments / 42+ MDC & Miami professor facts)!
    let line;
    if (npc.spokenCount === undefined) npc.spokenCount = 0;
    if (npc.spokenCount === 0 && npc.def.lines && npc.def.lines.length > 0 && Math.random() < 0.45) {
      line = npc.def.lines[Math.floor(Math.random() * npc.def.lines.length)];
    } else {
      line = npc.isProfessor ? this.professorDeck.next() : this.studentDeck.next();
    }
    npc.spokenCount++;
    npc.activeText = line.text;
    npc.activeLang = line.lang;
    npc.bubbleTimer = npc.isProfessor ? 8.5 : 5.8;
    npc.chatterCooldown = npc.isProfessor ? 14 : (11 + Math.random() * 7);

    const now = performance.now();
    if (forceSpeak || now - this.lastGlobalSpeechAt > 5200) {
      this.lastGlobalSpeechAt = now;
      if (forceSpeak && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try { window.speechSynthesis.cancel(); } catch {}
      }
      this.speakLine(line, npc.pitchOffset, npc.isProfessor);
    }
    return line;
  }

  update(dt, elapsed, playerPos, camera, viewportW, viewportH, binoculars, onAutoSpotBird, onAutoSpotFlora, { suppressChatter = false, onSoundCaption = null } = {}) {
    // 1. Update animated 3D birds & proximity calls (distance-culled on mobile for 60 FPS!)
    const birdCullDist = this.isMobile ? 105 : 260;
    for (const b of this.birds) {
      const sp = b.species.id;
      const ud = b.mesh.userData;
      const dist = b.pos.distanceTo(playerPos);
      b.mesh.visible = dist < birdCullDist;
      if (!b.mesh.visible) continue;

      if (sp === 'gull') {
        const ang = elapsed * 0.42 + b.phase;
        const nx = b.home.x + Math.cos(ang) * b.orbitRadius;
        const nz = b.home.z + Math.sin(ang) * b.orbitRadius;
        b.heading = Math.atan2(nx - b.pos.x, nz - b.pos.z);
        b.pos.set(nx, b.home.y + Math.sin(elapsed * 1.2 + b.phase) * 2.0, nz);
        if (ud.leftWing && ud.rightWing) {
          const flap = Math.sin(elapsed * 5.2 + b.phase) * 0.48;
          ud.leftWing.rotation.z = flap;
          ud.rightWing.rotation.z = -flap;
        }
      } else if (sp === 'parakeet') {
        // Hopping & fluttering around palm crowns!
        const hop = Math.abs(Math.sin(elapsed * 4.5 + b.phase)) * 0.45;
        b.pos.set(
          b.home.x + Math.sin(elapsed * 0.9 + b.phase) * 1.8,
          b.home.y + hop,
          b.home.z + Math.cos(elapsed * 0.9 + b.phase) * 1.8
        );
        b.heading = elapsed * 0.9 + b.phase + Math.PI * 0.5;
      } else if (sp === 'mockingbird') {
        const ang = elapsed * 1.15 + b.phase;
        b.pos.set(
          b.home.x + Math.cos(ang) * b.orbitRadius,
          b.home.y + Math.sin(elapsed * 3.0 + b.phase) * 1.1,
          b.home.z + Math.sin(ang) * b.orbitRadius
        );
        b.heading = Math.atan2(-Math.sin(ang), Math.cos(ang));
        if (ud.leftWing && ud.rightWing) {
          const flap = Math.sin(elapsed * 14 + b.phase) * 0.65;
          ud.leftWing.rotation.z = flap;
          ud.rightWing.rotation.z = -flap;
        }
      } else if (sp === 'heron') {
        // Majestically drying wings in the sun
        if (ud.leftWing && ud.rightWing) {
          const spread = 0.25 + Math.sin(elapsed * 1.4 + b.phase) * 0.14;
          ud.leftWing.rotation.z = spread;
          ud.rightWing.rotation.z = -spread;
        }
      } else {
        // Waddling Muscovy Ducks & Pecking White Ibises
        const wanderAng = Math.sin(elapsed * 0.35 + b.phase) * Math.PI;
        const spd = sp === 'muscovy' ? 1.5 : 1.1;
        const nx = b.pos.x + Math.sin(wanderAng) * spd * dt;
        const nz = b.pos.z + Math.cos(wanderAng) * spd * dt;
        const off = Math.hypot(nx - b.home.x, nz - b.home.z);
        const p2 = to2D(nx, nz);
        if (off < b.orbitRadius && !overlapsAnySolid(p2.x, p2.y, 10)) {
          b.pos.x = nx;
          b.pos.z = nz;
          b.heading = wanderAng;
        }
        // Cute duck waddle roll or ibis pecking bob
        b.mesh.rotation.z = sp === 'muscovy' ? Math.sin(elapsed * 8 + b.phase) * 0.14 : 0;
        b.mesh.rotation.x = sp === 'ibis' ? Math.max(0, Math.sin(elapsed * 2.5 + b.phase)) * 0.32 : 0;
      }

      b.mesh.position.copy(b.pos);
      b.mesh.rotation.y = b.heading;

      // Highlight unspotted birds softly when within 32m
      const unspotted = !this.spottedSpecies.has(sp);
      b.halo.visible = unspotted && dist < 35;
      if (b.halo.visible) {
        const s = 1 + Math.sin(elapsed * 4.5 + b.phase) * 0.15;
        b.halo.scale.set(s, s, 1);
      }

      // Spatial proximity bird calls!
      b.callCooldown -= dt;
      if (dist < 32 && b.callCooldown <= 0) {
        b.callCooldown = 7.5 + Math.random() * 9;
        if (this.audio) {
          const vol = Math.max(0.15, 1 - dist / 34);
          this.audio.playBirdCall(sp, vol);
        }
        if (onSoundCaption && dist < 24) {
          onSoundCaption(`[${b.species.name} calling nearby]`);
        }
      }

      // Auto-spot unspotted birds if you walk right up to them (< 6.5m) or zoom binoculars directly onto them!
      if (unspotted) {
        const directClose = dist < 6.5;
        let binoSpot = false;
        if (binoculars && dist < 58) {
          const camDir = new THREE.Vector3();
          camera.getWorldDirection(camDir);
          const toBird = b.pos.clone().sub(camera.position).normalize();
          if (camDir.dot(toBird) > 0.975) binoSpot = true;
        }
        if (directClose || binoSpot) {
          const res = this.spotBird(b);
          if (onAutoSpotBird) onAutoSpotBird(res);
        }
      }
    }

    // 1b. Update South Florida Flora specimen discovery rings & close-up auto-identify!
    for (const f of this.floraSpecimens) {
      const unspotted = !this.spottedFlora.has(f.species.id);
      const dist = Math.hypot(f.pos.x - playerPos.x, f.pos.z - playerPos.z);
      f.ring.visible = unspotted && dist < 28;
      if (f.ring.visible) {
        const pulse = 1 + Math.sin(elapsed * 3.5 + f.phase) * 0.12;
        f.ring.scale.set(pulse, pulse, 1);
      }
      if (unspotted && dist < 4.8) {
        const res = this.spotFlora(f);
        if (onAutoSpotFlora) onAutoSpotFlora(res);
      }
    }

    // 2. Update Bilingual Miami NPCs & 3D-projected Speech Bubbles (distance-culled on mobile!)
    const projVec = new THREE.Vector3();
    const npcCullDist = this.isMobile ? 95 : 240;
    for (const n of this.npcs) {
      const dist = n.pos.distanceTo(playerPos);
      n.mesh.visible = dist < npcCullDist;

      const isPaused = this.pausedNpcIds.has(n.id);
      let isWalkingNow = false;
      if (!isPaused && n.patrolPts && n.patrolPts.length >= 2) {
        const tgt = n.patrolPts[n.patrolTarget];
        const dx = tgt.x - n.pos.x;
        const dz = tgt.z - n.pos.z;
        const d = Math.hypot(dx, dz);
        if (d < 1.2) {
          n.patrolTarget = (n.patrolTarget + 1) % n.patrolPts.length;
        } else if (dist > 3.2) {
          isWalkingNow = true;
          const spd = n.walkSpeed || (n.isProfessor ? 1.85 : 2.5);
          n.pos.x += (dx / d) * spd * dt;
          n.pos.z += (dz / d) * spd * dt;
          n.heading = Math.atan2(dx, dz);
          if (!n.skinned) {
            n.stridePhase += dt * (n.isProfessor ? 5.2 : 6.5);
            const sw = Math.sin(n.stridePhase) * 0.55;
            const cw = Math.cos(n.stridePhase);
            n.mesh.userData.leftLeg.rotation.x = sw;
            n.mesh.userData.rightLeg.rotation.x = -sw;
            if (n.mesh.userData.leftKnee) {
              n.mesh.userData.leftKnee.rotation.x = Math.max(0.05, -cw * 0.45 + 0.18);
              n.mesh.userData.rightKnee.rotation.x = Math.max(0.05, cw * 0.45 + 0.18);
            }
            n.mesh.userData.leftArm.rotation.x = -sw * 0.65;
            n.mesh.userData.rightArm.rotation.x = sw * 0.65;
            if (n.mesh.userData.leftElbow) {
              n.mesh.userData.leftElbow.rotation.x = -0.35;
              n.mesh.userData.rightElbow.rotation.x = -0.35;
            }
          }
        }
      } else if (isPaused || dist < 11) {
        // Turn gently to face player as you walk past or converse!
        const targetAng = Math.atan2(playerPos.x - n.pos.x, playerPos.z - n.pos.z);
        let diff = targetAng - n.heading;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        n.heading += diff * Math.min(1, dt * 4.5);
        if (isPaused && !n.skinned) {
          n.mesh.userData.leftLeg.rotation.x *= 0.8;
          n.mesh.userData.rightLeg.rotation.x *= 0.8;
          n.mesh.userData.leftArm.rotation.x *= 0.8;
          n.mesh.userData.rightArm.rotation.x *= 0.8;
        }
      }

      if (n.skinned && n.mesh.visible) {
        const ctrl = n.skinned.controller;
        if (isWalkingNow) {
          ctrl.play(n.walkClip || 'walk', { fadeDuration: 0.35 });
        } else if (isPaused || n.bubbleTimer > 0) {
          ctrl.play('talk', { fadeDuration: 0.38 });
        } else {
          ctrl.play('idle', { fadeDuration: 0.42 });
        }
        ctrl.update(dt, dist);
      }

      const groundY = getBaseGroundHeight2D(to2D(n.pos.x, n.pos.z).x, to2D(n.pos.x, n.pos.z).y);
      n.pos.y = groundY;
      n.mesh.position.copy(n.pos);
      n.mesh.rotation.y = n.heading;

      // Ambient Miami Spanish / Bro English chatter when you pass nearby (suppressed during class/dialogue/seated quiet!)
      n.chatterCooldown -= dt;
      if (!suppressChatter && !isPaused && n.id !== 'faculty.freer' && dist < 14.5 && n.chatterCooldown <= 0 && n.bubbleTimer <= 0) {
        this._triggerNpcLine(n, false);
      }

      // Update floating HTML speech bubble projection
      if (n.bubbleTimer > 0) {
        n.bubbleTimer -= dt;
        let el = this.activeBubbles.get(n.id);
        if (!el && this.bubbleLayer) {
          el = document.createElement('div');
          el.className = 'npc-bubble';
          this.bubbleLayer.appendChild(el);
          this.activeBubbles.set(n.id, el);
        }
        if (el) {
          if (n.bubbleTimer <= 0 || dist > 38) {
            el.style.display = 'none';
          } else {
            projVec.set(n.pos.x, 2.55, n.pos.z);
            projVec.project(camera);
            if (projVec.z < 1.0 && projVec.x > -1.05 && projVec.x < 1.05 && projVec.y > -1.05 && projVec.y < 1.05) {
              const sx = (projVec.x * 0.5 + 0.5) * viewportW;
              const sy = (-projVec.y * 0.5 + 0.5) * viewportH;
              const tagClass = n.isProfessor ? 'prof' : n.activeLang;
              const badge = n.isProfessor ? '🎓 PROF' : (n.activeLang === 'es' ? 'ES' : '305');
              if (el.dataset.text !== n.activeText) {
                el.dataset.text = n.activeText;
                el.className = n.isProfessor ? 'npc-bubble prof' : 'npc-bubble';
                const label = n.isProfessor ? `${n.def.name} (${n.def.title})` : n.def.name;
                el.innerHTML = `<span class="npc-tag ${tagClass}">${badge}</span><strong>${label}:</strong> ${n.activeText}`;
              }
              el.style.display = 'block';
              el.style.transform = `translate(-50%, -100%) translate(${Math.round(sx)}px, ${Math.round(sy)}px)`;
              el.style.opacity = Math.min(1, n.bubbleTimer * 1.5).toFixed(2);
            } else {
              el.style.display = 'none';
            }
          }
        }
      }
    }
  }

  clearBubbles() {
    for (const el of this.activeBubbles.values()) {
      el.remove();
    }
    this.activeBubbles.clear();
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch {}
    }
  }
}
