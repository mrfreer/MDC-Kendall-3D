// Random Live MDC Sharks Basketball Game inside the Theodore R. Gibson Center (Building G)
// Plays authentic full-court 4-on-4 possessions: dribbling up court, perimeter passing,
// jump shots & layups arcing into the exact NCAA hoops (±12.76, 3.965, 0), swishes/rebounds,
// cheering bleacher fans, and a live-updating Gibson Center scoreboard!
import * as THREE from 'three';
import { gymCenter, inGym } from './campusData.js';
import { campusCharacters } from './campusCharacters.js';
import { buildCharacterMesh } from './playerAndVehicles.js';

const FLOOR_Y = 0.915;
const RIM_X = 12.76;
const RIM_Y = FLOOR_Y + 3.05; // 3.965m exact NCAA rim height!
const BALL_R = 0.125;

// Real basketball texture (pebbled burnt-orange leather with black regulation ribs)
function createBasketballTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const c = canvas.getContext('2d');
  c.fillStyle = '#d9631c';
  c.fillRect(0, 0, 256, 128);
  // Subtle leather pebble stipple
  c.fillStyle = 'rgba(92,34,8,0.16)';
  for (let i = 0; i < 650; i++) {
    const x = (i * 53) % 256;
    const y = (i * 29) % 128;
    c.fillRect(x, y, 2, 2);
  }
  c.strokeStyle = '#181412';
  c.lineWidth = 4;
  // Equator & vertical meridian seams
  c.beginPath();
  c.moveTo(0, 64); c.lineTo(256, 64);
  c.moveTo(64, 0); c.lineTo(64, 128);
  c.moveTo(192, 0); c.lineTo(192, 128);
  c.stroke();
  // Curved side ribs
  c.beginPath();
  c.arc(64, 64, 42, -Math.PI * 0.42, Math.PI * 0.42);
  c.stroke();
  c.beginPath();
  c.arc(192, 64, 42, Math.PI * 0.58, Math.PI * 1.42);
  c.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Offensive half-court spacing slots relative to attacking direction (dir = +1 attacking East hoop, -1 attacking West hoop)
const OFFENSE_SLOTS = [
  { x: 4.8, z: 0.0 },   // 0: Point Guard (top of key)
  { x: 8.6, z: -5.4 },  // 1: Left Wing / 3pt Shooter
  { x: 8.6, z: 5.4 },   // 2: Right Wing / 3pt Shooter
  { x: 10.6, z: 1.8 },  // 3: Low-Post Forward
];

const DEFENSE_SLOTS = [
  { x: 6.4, z: 0.0 },
  { x: 9.5, z: -4.1 },
  { x: 9.5, z: 4.1 },
  { x: 11.4, z: 1.2 },
];

export function rollHasBasketballGame() {
  if (typeof window !== 'undefined') {
    const q = new URLSearchParams(window.location.search).get('daily');
    if (q) {
      const set = new Set(q.split(',').map((s) => s.trim().toLowerCase()));
      if (set.has('basketball') || set.has('all')) return true;
      if (set.has('nobasketball')) return false;
    }
  }
  // Random (~38% of visits) so walking into Building G and catching a live Sharks game feels special!
  return Math.random() < 0.38;
}

export class GibsonBasketballGame {
  constructor(hallGroup, { updateScoreboard, audio = null, isMobile = false } = {}) {
    this.hall = hallGroup;
    this.updateScoreboard = updateScoreboard || null;
    this.audio = audio;
    this.isMobile = isMobile;

    this.root = new THREE.Group();
    this.root.name = 'GibsonBasketballGame';
    this.hall.add(this.root);

    // Match clock & score (start mid-game so it feels authentically in progress when you walk in!)
    this.sharksScore = 24 + Math.floor(Math.random() * 14);
    this.guestScore = 22 + Math.floor(Math.random() * 14);
    this.guestLabel = 'GUEST';
    this.clockSec = 420 + Math.floor(Math.random() * 480); // ~7–15 min left in 2nd half
    this.period = 2;
    this._lastClockInt = -1;

    // Possession state machine: 'advance' | 'pass' | 'shoot' | 'swish' | 'rebound'
    this.offenseTeam = 0; // 0 = MDC Sharks (attacking +X East), 1 = Visitors (attacking -X West)
    this.phase = 'advance';
    this.phaseTimer = 0;
    this.phaseDur = 2.6;
    this.carrierIdx = 0; // 0..3 within offenseTeam
    this.passFromIdx = 0;
    this.passToIdx = 1;
    this.passCount = 0;
    this.shotStart = new THREE.Vector3();
    this.shotTarget = new THREE.Vector3();
    this.shotIsThree = false;
    this.shotWillMake = true;
    this.cheerTimer = 0;
    this.dribbleSoundTimer = 0;
    this.squeakTimer = 2.5;
    this._upgradedToGlb = false;

    this.players = [];
    this.fans = [];

    this._buildBall();
    this._buildTeams();
    this._buildBleacherCrowd();
    this._syncScoreboard(true);
  }

  setAudio(audio) {
    this.audio = audio;
  }

  _buildBall() {
    const ballMat = new THREE.MeshStandardMaterial({
      map: createBasketballTexture(),
      roughness: 0.62,
      metalness: 0.04,
    });
    this.ball = new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 16, 12), ballMat);
    this.ball.position.set(0, FLOOR_Y + 0.9, 0);
    this.ball.castShadow = !this.isMobile;
    this.root.add(this.ball);

    // Crisp floor contact shadow directly beneath the basketball
    this.ballShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.18, 12),
      new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.34, depthWrite: false })
    );
    this.ballShadow.rotation.x = -Math.PI / 2;
    this.ballShadow.position.set(0, FLOOR_Y + 0.016, 0);
    this.root.add(this.ballShadow);
  }

  _spawnAthlete(team, slotIdx) {
    const isSharks = team === 0;
    const shirtColor = isSharks ? 0x0e4eb8 : 0xe11d48; // MDC Sharks Royal Blue vs Visitors Crimson
    const pantsColor = isSharks ? 0x0b2c68 : 0xf1f5f9;
    const skins = [0x9c6744, 0x6f4329, 0xd8a27a, 0x845334, 0xc9926b, 0x5c3621];
    const hairs = [0x151210, 0x241912, 0x1b1817, 0x3b2619];
    const idx = team * 4 + slotIdx;
    const heightScale = [0.98, 1.02, 1.04, 1.08][slotIdx];

    let skinned = null;
    let mesh = null;
    if (campusCharacters.ready) {
      skinned = campusCharacters.createCharacter({
        name: `${isSharks ? 'Sharks' : 'Visitors'} #${[4, 11, 23, 32][slotIdx]}`,
        archetype: idx % 3 === 0 ? 'female' : 'male',
        shirtColor,
        pantsColor,
        hairColor: hairs[idx % hairs.length],
        withBackpack: false,
        heightScale,
        phaseOffset: (idx * 0.21) % 1,
        defaultAnim: 'jog',
      });
    }
    if (skinned) {
      mesh = skinned.group;
    } else {
      mesh = buildCharacterMesh({
        shirtColor,
        pantsColor,
        skinColor: skins[idx % skins.length],
        hairColor: hairs[idx % hairs.length],
        withBackpack: false,
      });
      mesh.scale.setScalar(heightScale);
    }

    const dir = isSharks ? 1 : -1;
    const startX = -dir * (3.5 + slotIdx * 1.4);
    const startZ = (slotIdx - 1.5) * 2.4;
    const pos = new THREE.Vector3(startX, FLOOR_Y, startZ);
    mesh.position.copy(pos);
    this.root.add(mesh);

    return {
      team,
      slotIdx,
      shirtColor,
      pantsColor,
      hairColor: hairs[idx % hairs.length],
      heightScale,
      mesh,
      skinned,
      pos,
      target: pos.clone(),
      heading: dir > 0 ? Math.PI / 2 : -Math.PI / 2,
      speed: 0,
      jumpY: 0,
      phase: idx * 1.17,
    };
  }

  _buildTeams() {
    for (let team = 0; team < 2; team++) {
      for (let slot = 0; slot < 4; slot++) {
        this.players.push(this._spawnAthlete(team, slot));
      }
    }
    this._upgradedToGlb = campusCharacters.ready;
    this._assignFormationTargets();
  }

  upgradeToRealisticPlayers() {
    if (this._upgradedToGlb || !campusCharacters.ready) return;
    this._upgradedToGlb = true;
    for (let i = 0; i < this.players.length; i++) {
      const p = this.players[i];
      const skinned = campusCharacters.createCharacter({
        name: `${p.team === 0 ? 'Sharks' : 'Visitors'} #${[4, 11, 23, 32][p.slotIdx]}`,
        archetype: i % 3 === 0 ? 'female' : 'male',
        shirtColor: p.shirtColor,
        pantsColor: p.pantsColor,
        hairColor: p.hairColor,
        withBackpack: false,
        heightScale: p.heightScale,
        phaseOffset: (i * 0.21) % 1,
        defaultAnim: 'jog',
      });
      if (!skinned) continue;
      this.root.remove(p.mesh);
      p.skinned = skinned;
      p.mesh = skinned.group;
      p.mesh.position.copy(p.pos);
      p.mesh.rotation.y = p.heading;
      this.root.add(p.mesh);
    }
  }

  _buildBleacherCrowd() {
    // 22 cheering student fans seated across the north & south blue bleachers!
    const shirtPalette = [0x12479b, 0x1d4ed8, 0xfacc15, 0xf8fafc, 0x0f766e, 0xe11d48, 0x334155];
    const skinPalette = [0xdca77e, 0x9b6644, 0xf1c29b, 0x71472c, 0xc38a62];
    const bodyGeo = new THREE.BoxGeometry(0.36, 0.46, 0.24);
    const headGeo = new THREE.SphereGeometry(0.13, 8, 6);
    const armGeo = new THREE.BoxGeometry(0.10, 0.34, 0.10);

    const spots = [];
    const sections = [-18, -9, 0, 9, 18];
    const maxFans = this.isMobile ? 12 : 22;
    let seed = 3051;
    const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);

    for (let f = 0; f < maxFans; f++) {
      const side = f % 2 === 0 ? -1 : 1;
      let sec = sections[Math.floor(rnd() * sections.length)];
      if (side > 0 && sec === 0) sec = 9;
      const row = 1 + Math.floor(rnd() * 5); // rows 1..5 (clear of front-row indoorLife spectators on row 0!)
      const seatCol = (rnd() < 0.5 ? -1 : 1) * (2 + Math.floor(rnd() * 3));
      const x = sec + seatCol * 0.594;
      const z = side * (10.87 + row * 0.82);
      const y = FLOOR_Y + 0.33 * (row + 1) + 0.08;
      spots.push({ x, y, z, yaw: side < 0 ? 0 : Math.PI, phase: rnd() * Math.PI * 2 });
    }

    spots.forEach((sp, i) => {
      const grp = new THREE.Group();
      const shirtMat = new THREE.MeshStandardMaterial({ color: shirtPalette[i % shirtPalette.length], roughness: 0.8 });
      const skinMat = new THREE.MeshStandardMaterial({ color: skinPalette[i % skinPalette.length], roughness: 0.78 });
      const torso = new THREE.Mesh(bodyGeo, shirtMat);
      torso.position.y = 0.25;
      const head = new THREE.Mesh(headGeo, skinMat);
      head.position.y = 0.62;
      const armL = new THREE.Mesh(armGeo, shirtMat);
      armL.position.set(-0.24, 0.32, 0.06);
      const armR = new THREE.Mesh(armGeo, shirtMat);
      armR.position.set(0.24, 0.32, 0.06);
      grp.add(torso, head, armL, armR);
      grp.position.set(sp.x, sp.y, sp.z);
      grp.rotation.y = sp.yaw;
      this.root.add(grp);
      this.fans.push({ grp, armL, armR, baseY: sp.y, phase: sp.phase });
    });
  }

  setGuestLabel(name) {
    if (!name) return;
    const clean = String(name)
      .replace(/\bSt\.?\s*Petersburg\b/gi, 'St. Pete')
      .replace(/\b(State\s+College|Community\s+College|College|University)\b/gi, '')
      .replace(/\s+/g, ' ')
      .trim()
      .toUpperCase();
    this.guestLabel = (clean || 'GUEST').slice(0, 14);
    this._syncScoreboard(true);
  }

  _syncScoreboard(force = false) {
    const secInt = Math.max(0, Math.floor(this.clockSec));
    if (!force && secInt === this._lastClockInt) return;
    this._lastClockInt = secInt;
    if (this.updateScoreboard) {
      const mins = Math.floor(secInt / 60);
      const secs = secInt % 60;
      const clockText = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
      this.updateScoreboard({
        sharks: this.sharksScore,
        guest: this.guestScore,
        guestLabel: this.guestLabel,
        clock: clockText,
        period: this.period,
        live: true,
      });
    }
  }

  _getTeamPlayers(team) {
    return this.players.filter((p) => p.team === team);
  }

  _assignFormationTargets() {
    const dir = this.offenseTeam === 0 ? 1 : -1;
    const off = this._getTeamPlayers(this.offenseTeam);
    const def = this._getTeamPlayers(1 - this.offenseTeam);
    for (let i = 0; i < 4; i++) {
      const oSlot = OFFENSE_SLOTS[i];
      const jitterX = (Math.sin(this.clockSec * 0.7 + i * 2.1) * 1.1);
      const jitterZ = (Math.cos(this.clockSec * 0.6 + i * 1.7) * 1.15);
      off[i].target.set(
        THREE.MathUtils.clamp(dir * oSlot.x + jitterX, -12.2, 12.2),
        FLOOR_Y,
        THREE.MathUtils.clamp(oSlot.z + jitterZ, -6.6, 6.6)
      );
      const dSlot = DEFENSE_SLOTS[i];
      def[i].target.set(
        THREE.MathUtils.clamp(dir * dSlot.x + jitterX * 0.6, -12.4, 12.4),
        FLOOR_Y,
        THREE.MathUtils.clamp(dSlot.z + jitterZ * 0.7, -6.6, 6.6)
      );
    }
  }

  _startPass() {
    const options = [0, 1, 2, 3].filter((idx) => idx !== this.carrierIdx);
    this.passFromIdx = this.carrierIdx;
    this.passToIdx = options[Math.floor(Math.random() * options.length)];
    this.phase = 'pass';
    this.phaseTimer = 0;
    this.phaseDur = 0.62;
    this.passCount++;
  }

  _startShot(insideGym) {
    const off = this._getTeamPlayers(this.offenseTeam);
    const shooter = off[this.carrierIdx];
    const dir = this.offenseTeam === 0 ? 1 : -1;
    const rimX = dir * RIM_X;

    this.shotStart.set(shooter.pos.x, FLOOR_Y + 2.05, shooter.pos.z);
    this.shotTarget.set(rimX, RIM_Y, 0);
    const distToRim = Math.hypot(shooter.pos.x - rimX, shooter.pos.z);
    this.shotIsThree = distToRim > 6.65;
    this.shotWillMake = Math.random() < (this.shotIsThree ? 0.52 : 0.68);
    this.phase = 'shoot';
    this.phaseTimer = 0;
    this.phaseDur = THREE.MathUtils.clamp(0.75 + distToRim * 0.045, 0.85, 1.35);
    shooter.jumpY = 0.45; // Crisp jump-shot release hop!
    if (insideGym && this.audio?.playSneakerSqueak) {
      this.audio.playSneakerSqueak(0.18);
    }
  }

  update(dt, elapsed, playerPos3D) {
    const nearGym = inGym(playerPos3D.x, playerPos3D.z, 32);
    if (!nearGym) return;
    if (!this._upgradedToGlb && campusCharacters.ready) {
      this.upgradeToRealisticPlayers();
    }

    const insideGym = inGym(playerPos3D.x, playerPos3D.z, -0.2);

    // Tick match clock smoothly (loop cleanly if clock hits 0:00!)
    this.clockSec -= dt;
    if (this.clockSec <= 0) {
      this.clockSec = 1200;
      this.period = this.period === 1 ? 2 : 1;
      if (this.period === 1) {
        this.sharksScore = 0;
        this.guestScore = 0;
      }
    }
    this._syncScoreboard(false);

    if (this.cheerTimer > 0) this.cheerTimer = Math.max(0, this.cheerTimer - dt);

    const off = this._getTeamPlayers(this.offenseTeam);
    const def = this._getTeamPlayers(1 - this.offenseTeam);
    const carrier = off[this.carrierIdx];
    const dir = this.offenseTeam === 0 ? 1 : -1;

    // 1. Advance possession state machine
    this.phaseTimer += dt;
    if (this.phase === 'advance') {
      // Dribble bounce sound when inside the gym
      if (insideGym) {
        this.dribbleSoundTimer -= dt;
        if (this.dribbleSoundTimer <= 0) {
          this.dribbleSoundTimer = 0.42;
          if (this.audio?.playBasketballBounce) this.audio.playBasketballBounce(0.22);
        }
      }
      if (this.phaseTimer >= this.phaseDur) {
        if (this.passCount < 2 && Math.random() < 0.78) {
          this._startPass();
        } else {
          this._startShot(insideGym);
        }
      }
    } else if (this.phase === 'pass') {
      if (this.phaseTimer >= this.phaseDur) {
        this.carrierIdx = this.passToIdx;
        this.phase = 'advance';
        this.phaseTimer = 0;
        this.phaseDur = 1.15 + Math.random() * 0.9;
        this._assignFormationTargets();
      }
    } else if (this.phase === 'shoot') {
      if (this.phaseTimer >= this.phaseDur) {
        if (this.shotWillMake) {
          // BUCKET!! Scoreboard updates + net swish + crowd cheer!
          const pts = this.shotIsThree ? 3 : 2;
          if (this.offenseTeam === 0) this.sharksScore += pts;
          else this.guestScore += pts;
          this._syncScoreboard(true);
          this.cheerTimer = 2.8;
          if (insideGym && this.audio?.playBasketballSwish) {
            this.audio.playBasketballSwish(this.offenseTeam === 0);
          }
          this.phase = 'swish';
          this.phaseTimer = 0;
          this.phaseDur = 0.95;
        } else {
          // Rim bounce & defensive rebound!
          if (insideGym && this.audio?.playBasketballBounce) {
            this.audio.playBasketballBounce(0.32, true);
          }
          this.phase = 'rebound';
          this.phaseTimer = 0;
          this.phaseDur = 0.9;
        }
      }
    } else if (this.phase === 'swish' || this.phase === 'rebound') {
      if (this.phaseTimer >= this.phaseDur) {
        // Flip possession to the other team!
        this.offenseTeam = 1 - this.offenseTeam;
        this.carrierIdx = 0;
        this.passCount = 0;
        this.phase = 'advance';
        this.phaseTimer = 0;
        this.phaseDur = 2.8 + Math.random() * 0.9;
        this._assignFormationTargets();
      }
    }

    // Occasional sneaker squeaks on hardwood cuts (only inside Gibson!)
    if (insideGym) {
      this.squeakTimer -= dt;
      if (this.squeakTimer <= 0) {
        this.squeakTimer = 2.8 + Math.random() * 3.8;
        if (this.audio?.playSneakerSqueak) this.audio.playSneakerSqueak(0.14);
      }
    }

    // 2. Move & animate all 8 athletes smoothly across the hardwood
    const rimWorld = new THREE.Vector3(dir * RIM_X, FLOOR_Y, 0);
    for (const p of this.players) {
      const dx = p.target.x - p.pos.x;
      const dz = p.target.z - p.pos.z;
      const dist = Math.hypot(dx, dz);
      const maxSpd = p.team === this.offenseTeam && p.slotIdx === this.carrierIdx ? 4.8 : 4.4;
      let spd = 0;
      if (dist > 0.35) {
        spd = Math.min(maxSpd, dist * 2.4);
        p.pos.x += (dx / dist) * spd * dt;
        p.pos.z += (dz / dist) * spd * dt;
      }
      p.speed = spd;
      if (p.jumpY > 0) p.jumpY = Math.max(0, p.jumpY - dt * 1.45);

      // Face movement direction while sprinting, or face the ball/hoop when set!
      const desiredYaw = spd > 1.2
        ? Math.atan2(dx, dz)
        : Math.atan2(this.ball.position.x - p.pos.x, this.ball.position.z - p.pos.z);
      let dYaw = desiredYaw - p.heading;
      while (dYaw > Math.PI) dYaw -= Math.PI * 2;
      while (dYaw < -Math.PI) dYaw += Math.PI * 2;
      p.heading += dYaw * Math.min(1, dt * 8.5);

      p.mesh.position.set(p.pos.x, FLOOR_Y + p.jumpY, p.pos.z);
      p.mesh.rotation.y = p.heading;

      if (p.skinned) {
        const clip = spd > 3.1 ? 'run' : spd > 1.4 ? 'jog' : spd > 0.3 ? 'walk' : 'idle';
        p.skinned.controller.play(clip, { fadeDuration: 0.18 });
        p.skinned.controller.setTimeScale(spd > 0.3 ? Math.max(0.8, spd / 3.4) : 1.0);
        const camDist = Math.hypot(gymCenter.x + p.pos.x - playerPos3D.x, gymCenter.z + p.pos.z - playerPos3D.z);
        p.skinned.controller.update(dt, camDist);
      } else if (p.mesh.userData?.leftLeg) {
        const sw = spd > 0.3 ? Math.sin(elapsed * 9.5 + p.phase) * 0.58 : 0;
        p.mesh.userData.leftLeg.rotation.x = sw;
        p.mesh.userData.rightLeg.rotation.x = -sw;
        p.mesh.userData.leftArm.rotation.x = -sw * 0.65;
        p.mesh.userData.rightArm.rotation.x = sw * 0.65;
      }
    }

    // 3. Position & spin the basketball accurately for the current phase
    const u = Math.min(1, this.phaseTimer / Math.max(0.01, this.phaseDur));
    if (this.phase === 'advance') {
      const bounce = Math.abs(Math.sin(elapsed * 7.4)) * 0.88;
      const handX = carrier.pos.x + Math.sin(carrier.heading) * 0.42 + Math.cos(carrier.heading) * 0.22;
      const handZ = carrier.pos.z + Math.cos(carrier.heading) * 0.42 - Math.sin(carrier.heading) * 0.22;
      this.ball.position.set(handX, FLOOR_Y + BALL_R + bounce, handZ);
      this.ball.rotation.x += dt * 7;
    } else if (this.phase === 'pass') {
      const a = off[this.passFromIdx].pos;
      const b = off[this.passToIdx].pos;
      this.ball.position.lerpVectors(a, b, u);
      this.ball.position.y = FLOOR_Y + 1.25 + Math.sin(u * Math.PI) * 0.65;
      this.ball.rotation.x += dt * 15;
      this.ball.rotation.z += dt * 8;
    } else if (this.phase === 'shoot') {
      this.ball.position.lerpVectors(this.shotStart, this.shotTarget, u);
      const peakBoost = 1.65 + Math.hypot(this.shotTarget.x - this.shotStart.x, this.shotTarget.z - this.shotStart.z) * 0.12;
      this.ball.position.y += Math.sin(u * Math.PI) * peakBoost;
      this.ball.rotation.x -= dt * 16;
    } else if (this.phase === 'swish') {
      // Drop straight through the braided net and bounce cleanly once on the hardwood!
      const dropU = Math.min(1, u * 1.45);
      const y = dropU < 0.72
        ? THREE.MathUtils.lerp(RIM_Y, FLOOR_Y + BALL_R, (dropU / 0.72) ** 1.7)
        : FLOOR_Y + BALL_R + Math.sin(((dropU - 0.72) / 0.28) * Math.PI) * 0.85;
      this.ball.position.set(this.shotTarget.x - dir * u * 0.45, y, 0);
      this.ball.rotation.x += dt * 6;
    } else if (this.phase === 'rebound') {
      const reb = def[3].pos;
      const rebTarget = new THREE.Vector3(reb.x, FLOOR_Y + 1.45, reb.z);
      this.ball.position.lerpVectors(this.shotTarget, rebTarget, u);
      this.ball.position.y += Math.sin(u * Math.PI) * 1.15;
      this.ball.rotation.z += dt * 12;
    }

    // Ground contact shadow beneath the basketball
    const heightAboveFloor = Math.max(0, this.ball.position.y - FLOOR_Y);
    this.ballShadow.position.set(this.ball.position.x, FLOOR_Y + 0.018, this.ball.position.z);
    const shScale = Math.max(0.42, 1.0 - heightAboveFloor * 0.11);
    this.ballShadow.scale.setScalar(shScale);
    this.ballShadow.material.opacity = Math.max(0.1, 0.36 - heightAboveFloor * 0.055);

    // 4. Animate cheering fans in the bleachers (arms shoot up when the Sharks score!)
    const cheering = this.cheerTimer > 0;
    for (const f of this.fans) {
      const bob = cheering
        ? Math.abs(Math.sin(elapsed * 9.5 + f.phase)) * 0.18
        : Math.sin(elapsed * 2.1 + f.phase) * 0.02;
      f.grp.position.y = f.baseY + bob;
      const armRot = cheering ? Math.PI * 0.82 + Math.sin(elapsed * 11 + f.phase) * 0.25 : 0.08;
      f.armL.rotation.x = -armRot;
      f.armR.rotation.x = -armRot;
    }
  }
}
