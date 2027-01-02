// Living Miami Campus Ecosystem:
// 1. "Find the Birds" — 6 Animated South Florida Bird Species with Field Guide Spotting
// 2. Bilingual Miami NPCs — Authentic Spanish & "Bro" English with Spatial Bubbles & Speech Synthesis
import * as THREE from 'three';
import {
  to3D, to2D, overlapsAnySolid, overlapsAnyObstacle2D, resolveMovement2D, getBaseGroundHeight2D,
  BIRD_SPECIES, FLORA_SPECIES, NPC_SPAWNS, PROFESSOR_SPAWNS,
} from './campusData.js';
import { buildCharacterMesh } from './playerAndVehicles.js';
import { campusCharacters } from './campusCharacters.js';
import { buildBirdMesh } from './campusBirds.js';
import { buildLizardMesh } from './campusLizards.js';
import {
  STUDENT_CHATTER_POOL, PROFESSOR_FACTS_POOL, COLD_FRONT_CHATTER_POOL, SUNSHOWER_CHATTER_POOL,
  NIGHT_CAMPUS_CHATTER_POOL, ShuffledDeck, normalizeMiamiSpeech,
} from './campusDialogue.js';

const STORAGE_BIRDS_KEY = 'mdc3d_spotted_birds_v1';
const STORAGE_FLORA_KEY = 'mdc3d_spotted_flora_v1';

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
    this.coldFrontDeck = new ShuffledDeck(COLD_FRONT_CHATTER_POOL);
    this.sunshowerDeck = new ShuffledDeck(SUNSHOWER_CHATTER_POOL);
    this.nightDeck = new ShuffledDeck(NIGHT_CAMPUS_CHATTER_POOL);
    this.professorDeck = new ShuffledDeck(PROFESSOR_FACTS_POOL);
    this.currentWeatherId = 'sunset';
    this.currentNightFactor = 0;
    this._wildlifeGrounded = false;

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
        const isReptile = sp.category === 'reptile';
        const mesh = isReptile ? buildLizardMesh(sp.id) : buildBirdMesh(sp.id);

        let baseY = getBaseGroundHeight2D(bx, by);
        if (sp.id === 'parakeet') baseY = 9.2 + (idx % 3) * 1.4; // Perched in palm crowns!
        else if (sp.id === 'mockingbird') baseY = 4.6 + (idx % 3) * 0.9; // In Poincianas & shrubs!
        else if (sp.id === 'gull') baseY = 21.0 + (idx % 4) * 3.5; // Soaring overhead!

        mesh.position.set(p3.x, baseY, p3.z);
        this.scene.add(mesh);

        // Subtle glowing indicator ring on unspotted wildlife when close
        const haloMat = new THREE.MeshBasicMaterial({
          color: sp.accent,
          transparent: true,
          opacity: 0.45,
          side: THREE.DoubleSide,
        });
        const haloRadius = isReptile ? [0.55, 0.72] : [0.85, 1.08];
        const halo = new THREE.Mesh(new THREE.RingGeometry(haloRadius[0], haloRadius[1], 16), haloMat);
        halo.rotation.x = -Math.PI / 2;
        halo.position.y = sp.id === 'gull' || sp.id === 'parakeet' ? 0 : 0.08;
        mesh.add(halo);

        this.birds.push({
          species: sp,
          isReptile,
          mesh,
          halo,
          home: new THREE.Vector3(p3.x, baseY, p3.z),
          pos: new THREE.Vector3(p3.x, baseY, p3.z),
          heading: (idx * 1.37) % (Math.PI * 2),
          phase: idx * 1.7,
          dartTimer: 0,
          dartHeading: 0,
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
        homePos: new THREE.Vector3(p3.x, 0, p3.z),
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
      if (!n.mesh.visible) continue;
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
    // Weather-aware dialogue: Cold Front (54°F!) & Sunshower trigger authentic Miami reactions!
    let line;
    if (npc.spokenCount === undefined) npc.spokenCount = 0;
    if (!npc.isProfessor && this.currentWeatherId === 'cold_front' && Math.random() < 0.82) {
      line = this.coldFrontDeck.next();
    } else if (!npc.isProfessor && this.currentWeatherId === 'sunshower' && Math.random() < 0.78) {
      line = this.sunshowerDeck.next();
    } else if (!npc.isProfessor && this.currentNightFactor > 0.55 && Math.random() < 0.78) {
      line = this.nightDeck.next();
    } else if (npc.spokenCount === 0 && npc.def.lines && npc.def.lines.length > 0 && Math.random() < 0.45) {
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

  update(dt, elapsed, playerPos, camera, viewportW, viewportH, binoculars, onAutoSpotBird, onAutoSpotFlora, { suppressChatter = false, indoors = false, onSoundCaption = null, weatherId = 'sunset', nightFactor = 0 } = {}) {
    this.currentWeatherId = weatherId || 'sunset';
    this.currentNightFactor = nightFactor || 0;
    const isColdFront = this.currentWeatherId === 'cold_front';
    const isSunshower = this.currentWeatherId === 'sunshower';
    const isQuietNight = this.currentNightFactor > 0.58;

    // One-time spawn sweep after dynamic architectural colliders finish registering so no lizard or bird starts inside a wall/planter!
    if (!this._wildlifeGrounded) {
      this._wildlifeGrounded = true;
      for (const b of this.birds) {
        const sp = b.species.id;
        if (sp === 'gull' || sp === 'parakeet' || sp === 'mockingbird' || sp === 'heron') continue;
        const p2 = to2D(b.pos.x, b.pos.z);
        const rad2D = b.isReptile ? (sp === 'iguana' ? 4.2 : 2.8) : 4.5;
        if (overlapsAnyObstacle2D(p2.x, p2.y, rad2D)) {
          const safe = resolveMovement2D(p2.x, p2.y, rad2D + 1.5, 0, false);
          const safe3 = to3D(safe.x, safe.y, getBaseGroundHeight2D(safe.x, safe.y));
          b.pos.copy(safe3);
          b.home.copy(safe3);
        }
      }
    }

    // 1. Update animated 3D birds & South Florida lizards (distance-culled on mobile for 60 FPS!)
    const canStepWildlife = (nx, nz, heading, pad2D, noseLookAhead) => {
      const p2 = to2D(nx, nz);
      if (overlapsAnyObstacle2D(p2.x, p2.y, pad2D)) return null;
      if (noseLookAhead > 0) {
        const ahead = to2D(nx + Math.sin(heading) * noseLookAhead, nz + Math.cos(heading) * noseLookAhead);
        if (overlapsAnyObstacle2D(ahead.x, ahead.y, Math.max(1.5, pad2D * 0.65))) return null;
      }
      const res = resolveMovement2D(p2.x, p2.y, pad2D, 0, false);
      if (Math.hypot(res.x - p2.x, res.y - p2.y) > 0.35) return null;
      return p2;
    };

    const birdCullDist = this.isMobile ? 105 : 260;
    for (const b of this.birds) {
      const sp = b.species.id;
      const ud = b.mesh.userData;
      const dist = b.pos.distanceTo(playerPos);
      b.mesh.visible = dist < (b.isReptile ? (this.isMobile ? 65 : 135) : birdCullDist);
      if (!b.mesh.visible) continue;

      if (b.isReptile) {
        if (sp === 'iguana') {
          if (isColdFront) {
            // Iconic Miami 54°F "Falling Iguana Advisory" — harmlessly cold-stunned belly-up thawing in the sun!
            ud.bodyPivot.rotation.z += (Math.PI * 0.94 - ud.bodyPivot.rotation.z) * Math.min(1, dt * 4);
            ud.bodyPivot.position.y += (0.25 - ud.bodyPivot.position.y) * Math.min(1, dt * 4);
            if (ud.headPivot) ud.headPivot.rotation.y = Math.sin(elapsed * 0.4 + b.phase) * 0.05;
            if (ud.tailPivot) ud.tailPivot.rotation.y = 0.08;
            if (ud.legs) ud.legs.forEach((lg, li) => { lg.rotation.z = (li % 2 ? 0.35 : -0.35); });
          } else {
            // Warm Miami sunbathing — slowly scans head, sways banded tail, lounges on concrete/grass!
            ud.bodyPivot.rotation.z += (0 - ud.bodyPivot.rotation.z) * Math.min(1, dt * 4);
            ud.bodyPivot.position.y += (0 - ud.bodyPivot.position.y) * Math.min(1, dt * 4);
            if (ud.headPivot) {
              ud.headPivot.rotation.y = Math.sin(elapsed * 0.65 + b.phase) * 0.34;
              ud.headPivot.rotation.x = Math.sin(elapsed * 1.1 + b.phase) * 0.06;
            }
            if (ud.tailPivot) {
              ud.tailPivot.rotation.y = Math.sin(elapsed * 1.2 + b.phase) * 0.22;
            }
            if (ud.legs) ud.legs.forEach((lg) => { lg.rotation.z = 0; });
            // Lazy slow crawl if player steps super close (< 2.6m) — strictly blocked by all walls, planters & columns!
            if (dist < 2.6) {
              const away = Math.atan2(b.pos.x - playerPos.x, b.pos.z - playerPos.z);
              const tryAngles = [away, away + 0.85, away - 0.85, away + 1.55, away - 1.55];
              for (const ang of tryAngles) {
                const nx = b.pos.x + Math.sin(ang) * 1.35 * dt;
                const nz = b.pos.z + Math.cos(ang) * 1.35 * dt;
                if (Math.hypot(nx - b.home.x, nz - b.home.z) >= 7.5) continue;
                const p2 = canStepWildlife(nx, nz, ang, 4.5, 0.95);
                if (p2) {
                  b.pos.x = nx;
                  b.pos.z = nz;
                  b.pos.y = getBaseGroundHeight2D(p2.x, p2.y);
                  b.heading = ang;
                  break;
                }
              }
            }
          }
        } else if (sp === 'curly_tail') {
          // Zippy sidewalk sprinter: bolts away fast when approached, turns cleanly off ANY wall/planter, never phases through!
          if (!isColdFront && dist < 5.2 && b.dartTimer <= 0) {
            b.dartTimer = 0.75 + (b.phase % 0.4);
            const away = Math.atan2(b.pos.x - playerPos.x, b.pos.z - playerPos.z);
            b.dartHeading = away + (Math.sin(elapsed * 5 + b.phase) * 0.55);
          } else if (!isColdFront && b.dartTimer <= 0 && Math.sin(elapsed * 0.9 + b.phase * 2.1) > 0.96) {
            b.dartTimer = 0.45;
            b.dartHeading = Math.atan2(b.home.x - b.pos.x, b.home.z - b.pos.z) + (Math.random() - 0.5) * 1.6;
          }
          if (b.dartTimer > 0) {
            b.dartTimer = Math.max(0, b.dartTimer - dt);
            const spd = 4.6;
            const nx = b.pos.x + Math.sin(b.dartHeading) * spd * dt;
            const nz = b.pos.z + Math.cos(b.dartHeading) * spd * dt;
            const p2 = Math.hypot(nx - b.home.x, nz - b.home.z) < 9.5
              ? canStepWildlife(nx, nz, b.dartHeading, 3.2, 0.65)
              : null;
            if (p2) {
              b.pos.x = nx;
              b.pos.z = nz;
              b.pos.y = getBaseGroundHeight2D(p2.x, p2.y);
              b.heading = b.dartHeading;
            } else {
              // Hit a wall, planter, or column — scurry cleanly along/away from the obstacle instead of clipping through!
              const turnDir = ((Math.floor(b.phase * 10) % 2) === 0 ? 1 : -1);
              b.dartHeading += turnDir * (Math.PI * 0.68);
              b.heading = b.dartHeading;
            }
            if (ud.tailPivot) ud.tailPivot.rotation.x = -0.68; // Flatten tail while sprinting!
            if (ud.bodyPivot) ud.bodyPivot.rotation.y = Math.sin(elapsed * 32) * 0.14;
          } else {
            if (ud.tailPivot) ud.tailPivot.rotation.x += (0 - ud.tailPivot.rotation.x) * Math.min(1, dt * 8);
            if (ud.bodyPivot) ud.bodyPivot.rotation.y *= 0.85;
            if (ud.headPivot) ud.headPivot.rotation.y = Math.sin(elapsed * 1.4 + b.phase) * 0.25;
          }
        } else if (sp === 'anole') {
          // Territorial push-ups & bright flashing crimson-orange throat dewlap!
          const cycle = (elapsed * 0.45 + b.phase) % 1;
          const showingOff = !isColdFront && cycle < 0.36;
          const push = showingOff ? Math.abs(Math.sin(elapsed * 13.5 + b.phase)) : 0;
          if (ud.bodyPivot) {
            ud.bodyPivot.position.y = push * 0.032;
            ud.bodyPivot.rotation.x = -push * 0.16;
          }
          if (ud.dewlap) {
            const targetScale = showingOff ? (0.35 + 0.85 * Math.abs(Math.sin(elapsed * 5.2 + b.phase))) : 0.08;
            ud.dewlap.scale.y += (targetScale - ud.dewlap.scale.y) * Math.min(1, dt * 12);
          }
          if (ud.headPivot) ud.headPivot.rotation.y = Math.sin(elapsed * 0.9 + b.phase) * 0.22;
        }
      } else if (sp === 'gull') {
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
        if (ud.leftWing && ud.rightWing) {
          const flutter = Math.sin(elapsed * 16 + b.phase) * (hop > 0.14 ? 0.65 : 0.12);
          ud.leftWing.rotation.z = 0.55 + flutter;
          ud.rightWing.rotation.z = -0.55 - flutter;
        }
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
        // Majestically drying wings & scanning the lake shoreline
        if (ud.leftWing && ud.rightWing) {
          const spread = 0.22 + Math.sin(elapsed * 1.4 + b.phase) * 0.14;
          ud.leftWing.rotation.z = spread;
          ud.rightWing.rotation.z = -spread;
        }
        if (ud.headPivot) {
          ud.headPivot.rotation.y = Math.sin(elapsed * 0.75 + b.phase) * 0.32;
        }
      } else {
        // Waddling Muscovy Ducks & Pecking White Ibises — strictly respect all buildings, walls, planters & columns!
        const wanderAng = Math.sin(elapsed * 0.35 + b.phase) * Math.PI;
        const spd = sp === 'muscovy' ? 1.5 : 1.1;
        const nx = b.pos.x + Math.sin(wanderAng) * spd * dt;
        const nz = b.pos.z + Math.cos(wanderAng) * spd * dt;
        const off = Math.hypot(nx - b.home.x, nz - b.home.z);
        const p2 = off < b.orbitRadius ? canStepWildlife(nx, nz, wanderAng, 5.2, 0.55) : null;
        if (p2) {
          b.pos.x = nx;
          b.pos.z = nz;
          b.pos.y = getBaseGroundHeight2D(p2.x, p2.y);
          b.heading = wanderAng;
        }
        // Cute duck waddle roll or graceful articulated ibis neck-pecking
        b.mesh.rotation.z = sp === 'muscovy' ? Math.sin(elapsed * 8 + b.phase) * 0.12 : 0;
        if (sp === 'ibis' && ud.headPivot) {
          const peck = Math.max(0, Math.sin(elapsed * 2.4 + b.phase));
          ud.headPivot.rotation.x = peck * 0.58;
          ud.headPivot.rotation.y = Math.sin(elapsed * 1.1 + b.phase) * 0.16;
          b.mesh.rotation.x = peck * 0.08;
        } else if (sp === 'muscovy' && ud.headPivot) {
          ud.headPivot.rotation.x = Math.sin(elapsed * 4.5 + b.phase) * 0.08;
        }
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

      // Spatial proximity bird calls (reptiles stay quiet; birds roost quietly at night and stay silenced indoors!)
      b.callCooldown -= dt;
      if (!b.isReptile && !indoors && !isQuietNight && dist < 32 && b.callCooldown <= 0) {
        b.callCooldown = 7.5 + Math.random() * 9;
        if (this.audio) {
          const vol = Math.max(0.15, 1 - dist / 34);
          this.audio.playBirdCall(sp, vol);
        }
        if (onSoundCaption && dist < 24) {
          onSoundCaption(`[${b.species.name} calling nearby]`);
        }
      }

      // Auto-spot unspotted wildlife if you walk right up to them or zoom binoculars directly onto them!
      if (!indoors && unspotted) {
        const directClose = dist < (b.isReptile ? 4.4 : 6.5);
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
      if (!indoors && unspotted && dist < 4.8) {
        const res = this.spotFlora(f);
        if (onAutoSpotFlora) onAutoSpotFlora(res);
      }
    }

    // 2. Update Bilingual Miami NPCs & 3D-projected Speech Bubbles (distance-culled on mobile!)
    // During a sudden Miami Sunshower, stationary outdoor students hurry toward nearby covered walkways!
    const rainShelters = isSunshower ? [
      to3D(1495, 1200, 0), // Building 2 North Colonnade
      to3D(1390, 1295, 0), // Building 2 West Breezeway
      to3D(1608, 1110, 0), // Building 9 West Overhang
      to3D(1171, 1068, 0), // Building 8 South Portico
      to3D(722, 1430, 0),  // Building M South Pilotis
    ] : null;
    const projVec = new THREE.Vector3();
    const npcCullDist = this.isMobile ? 95 : 240;
    for (const n of this.npcs) {
      const dist = n.pos.distanceTo(playerPos);
      // Authentic post-Covid MDC Kendall evening rhythm: after ~7 PM most daytime crowds head home,
      // leaving a peaceful, quiet night campus with a small handful of night-class commuters & faculty!
      const isNightRegular = n.id === 'faculty.freer' || (n.isProfessor ? n.idx % 3 === 0 : n.idx % 4 === 0);
      if (isQuietNight && !isNightRegular) {
        n.mesh.visible = false;
        const el = this.activeBubbles.get(n.id);
        if (el) el.style.display = 'none';
        continue;
      }
      n.mesh.visible = dist < npcCullDist;

      const isPaused = this.pausedNpcIds.has(n.id);
      let isWalkingNow = false;
      if (!isPaused && isSunshower && !n.isProfessor && rainShelters) {
        // Duck under the closest covered walkway within 45m during a sudden rainstorm!
        let bestS = null, bestD = 45;
        for (const sh of rainShelters) {
          const d = Math.hypot(sh.x - n.homePos.x, sh.z - n.homePos.z);
          if (d < bestD) { bestD = d; bestS = sh; }
        }
        if (bestS) {
          const ox = bestS.x + ((n.idx % 5) - 2) * 1.4;
          const oz = bestS.z + ((n.idx % 3) - 1) * 1.1;
          const dx = ox - n.pos.x, dz = oz - n.pos.z;
          const d = Math.hypot(dx, dz);
          if (d > 0.9) {
            isWalkingNow = true;
            const spd = 3.6;
            n.pos.x += (dx / d) * spd * dt;
            n.pos.z += (dz / d) * spd * dt;
            n.heading = Math.atan2(dx, dz);
          }
        }
      } else if (!isPaused && n.patrolPts && n.patrolPts.length >= 2) {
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
      } else if (!isPaused && !isSunshower && n.homePos && n.pos.distanceTo(n.homePos) > 0.8) {
        // Stroll back out once the Miami sunshower clears!
        const dx = n.homePos.x - n.pos.x, dz = n.homePos.z - n.pos.z;
        const d = Math.hypot(dx, dz);
        isWalkingNow = true;
        n.pos.x += (dx / d) * 2.1 * dt;
        n.pos.z += (dz / d) * 2.1 * dt;
        n.heading = Math.atan2(dx, dz);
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
