// MDC Kendall Racquet Sports Complex — Playable 3D Pickleball Court & Match!
// Built right onto the southern Racquet Sports Complex pad (east of Building G & north of Building 9).
// Features regulation-proportioned Miami Lagoon Teal & Ocean Blue acrylic court, "The Kitchen"
// non-volley zone, woven mesh net, handheld paddles, glowing landing target, hollow "TOK!" audio,
// Drive / Soft Kitchen Dink / Power Smash shots, and a friendly animated MDC opponent!
import * as THREE from 'three';
import { ATHLETIC_FIELDS, rectTo3D, registerPropBox3D } from './campusData.js';
import { buildCharacterMesh } from './playerAndVehicles.js';
import './pickleballGame.css';

const COURT_W = 8.4;       // Playable court width (X: -4.2 .. +4.2)
const COURT_L = 17.6;      // Playable court length (Z: -8.8 .. +8.8)
const HALF_W = COURT_W * 0.5;
const HALF_L = COURT_L * 0.5;
const KITCHEN_Z = 2.85;    // Non-volley zone ("The Kitchen") extends 2.85m from net on each side
const NET_H = 0.96;        // Official 36" net height (~0.91–0.96m)
const WIN_SCORE = 5;

function makeCourtSurfaceTexture() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d');
  // Deep ocean-navy surround apron
  ctx.fillStyle = '#0f3860';
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle acrylic court grit texture
  let s = 9041;
  const rand = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  for (let i = 0; i < 6500; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.035)';
    ctx.fillRect(rand() * 1024, rand() * 1024, 2, 2);
  }

  // Playing rectangle inside outer apron
  const padX = 160, padY = 104;
  const cw = 1024 - padX * 2;
  const ch = 1024 - padY * 2;

  // Vibrant Miami Lagoon Teal playing court!
  ctx.fillStyle = '#148e98';
  ctx.fillRect(padX, padY, cw, ch);

  // "THE KITCHEN" (Non-Volley Zone) in rich Miami Ocean Blue contrast on both sides of the net!
  const kFrac = KITCHEN_Z / HALF_L;
  const kitchenPx = Math.round((ch * 0.5) * kFrac);
  ctx.fillStyle = '#1d5fa8';
  ctx.fillRect(padX, 512 - kitchenPx, cw, kitchenPx * 2);

  // Crisp 2-inch white court lines
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 10;
  ctx.strokeRect(padX, padY, cw, ch);
  // Non-volley Kitchen lines (top & bottom)
  ctx.beginPath();
  ctx.moveTo(padX, 512 - kitchenPx); ctx.lineTo(padX + cw, 512 - kitchenPx);
  ctx.moveTo(padX, 512 + kitchenPx); ctx.lineTo(padX + cw, 512 + kitchenPx);
  // Center service lines (from baseline to kitchen line on both ends)
  ctx.moveTo(512, padY); ctx.lineTo(512, 512 - kitchenPx);
  ctx.moveTo(512, 512 + kitchenPx); ctx.lineTo(512, padY + ch);
  ctx.stroke();

  // Subtle net shadow line across center
  ctx.fillStyle = 'rgba(8, 18, 36, 0.32)';
  ctx.fillRect(padX - 18, 506, cw + 36, 12);

  // Crisp court stencil lettering ("MDC KENDALL · PICKLEBALL") on apron + subtle "KITCHEN" watermark
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.font = '900 32px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('THE KITCHEN', 512, 512 - kitchenPx * 0.45);
  ctx.fillText('THE KITCHEN', 512, 512 + kitchenPx * 0.62);

  ctx.fillStyle = '#e2f1ff';
  ctx.font = '900 40px Arial';
  ctx.fillText('MDC KENDALL  •  PICKLEBALL', 512, 68);
  ctx.fillText('SHARKS RACQUET CLUB', 512, 982);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeNetMeshTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 512, 128);
  // Woven dark mesh grid
  ctx.strokeStyle = 'rgba(24, 30, 38, 0.85)';
  ctx.lineWidth = 2.5;
  for (let x = 0; x <= 512; x += 12) {
    ctx.beginPath(); ctx.moveTo(x, 16); ctx.lineTo(x, 128); ctx.stroke();
  }
  for (let y = 16; y <= 128; y += 12) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
  }
  // Crisp white top vinyl net tape & center strap
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 18);
  ctx.fillRect(250, 16, 12, 112);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeClubBannerTexture() {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 192;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 768, 0);
  g.addColorStop(0, '#0c284a'); g.addColorStop(1, '#124a78');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 768, 192);
  ctx.fillStyle = '#14b8a6'; ctx.fillRect(0, 0, 768, 14);
  ctx.fillStyle = '#eab308'; ctx.fillRect(0, 178, 768, 14);
  ctx.fillStyle = '#fef08a'; ctx.font = '800 28px Arial'; ctx.textAlign = 'center';
  ctx.fillText('RACQUET SPORTS COMPLEX  •  COURT 1', 384, 58);
  ctx.fillStyle = '#ffffff'; ctx.font = '900 62px Arial';
  ctx.fillText('MDC PICKLEBALL CLUB', 384, 128);
  ctx.fillStyle = '#99f6e4'; ctx.font = 'bold 22px Arial';
  ctx.fillText('OPEN PLAY  •  FIRST TO 5  •  STAY OUT OF THE KITCHEN!', 384, 164);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function buildPaddleMesh(faceColor = 0xfacc15, rimColor = 0x0f2847) {
  const g = new THREE.Group();
  const handle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.021, 0.14, 8),
    new THREE.MeshStandardMaterial({ color: 0x181c24, roughness: 0.85 })
  );
  handle.position.y = 0.07;
  const face = new THREE.Mesh(
    new THREE.BoxGeometry(0.21, 0.27, 0.018),
    new THREE.MeshStandardMaterial({ color: faceColor, roughness: 0.42 })
  );
  face.position.y = 0.26;
  const rim = new THREE.Mesh(
    new THREE.BoxGeometry(0.224, 0.284, 0.014),
    new THREE.MeshStandardMaterial({ color: rimColor, roughness: 0.55 })
  );
  rim.position.y = 0.26;
  g.add(handle, rim, face);
  return g;
}

export class PickleballGameSystem {
  constructor(game) {
    this.game = game;
    this.scene = game.scene;

    // Anchor cleanly on the southern Racquet Sports Complex pad (closest to Bldg G, Aquatic Center & Bldg 9!)
    const padDef = ATHLETIC_FIELDS.find((f) => f.kind === 'tennis' && f.rect.y === 832) || {
      rect: { x: 1598, y: 832, w: 166, h: 82 },
    };
    const pad = rectTo3D(padDef.rect);
    this.cx = pad.x - 14.0; // West court — closest to campus walkways & Gibson Center!
    this.cz = pad.z;
    this.twinCx = pad.x + 14.0;
    this.exitPos = new THREE.Vector3(this.cx - HALF_W - 3.6, 0.08, this.cz + HALF_L - 1.2);

    this.active = false;
    this.phase = 'idle'; // 'idle' | 'serve_ready' | 'rally' | 'point_pause' | 'match_over'
    this.playerScore = 0;
    this.aiScore = 0;
    this.rallyCount = 0;
    this.bestRally = 0;
    this.servingSide = 'player'; // 'player' | 'ai'
    this.pauseTimer = 0;

    // Court actors (in court-local coords: player on +Z half, AI opponent Alex on -Z half!)
    this.playerCourtX = 0;
    this.playerCourtZ = HALF_L - 1.4;
    this.playerSwingAnim = 0;
    this.aiCourtX = 0;
    this.aiCourtZ = -(HALF_L - 1.4);
    this.aiSwingAnim = 0;

    // Ball physics (court-local X, Y, Z)
    this.ballPos = new THREE.Vector3(0, 1.1, HALF_L - 2.0);
    this.ballVel = new THREE.Vector3();
    this.ballLastHitBy = 'player';
    this.ballBouncesOnSide = 0;
    this.ballTargetX = 0;
    this.ballTargetZ = HALF_L * 0.5;
    this.ballSmashGlow = 0;

    this._buildCourtsAndActors();
    this._buildHud();
  }

  isActive() {
    return this.active;
  }

  _buildCourtsAndActors() {
    const grp = new THREE.Group();
    const courtTex = makeCourtSurfaceTexture();
    const netTex = makeNetMeshTexture();
    const courtMat = new THREE.MeshStandardMaterial({ map: courtTex, roughness: 0.78 });
    const netMat = new THREE.MeshStandardMaterial({
      map: netTex, transparent: true, alphaTest: 0.12, side: THREE.DoubleSide, roughness: 0.7,
    });
    const postMat = new THREE.MeshStandardMaterial({ color: 0x0f2847, roughness: 0.4, metalness: 0.5 });

    const buildCourtVisual = (cx, cz, includeProps = false) => {
      // Court surface slightly above the racquet pad (`y = 0.082`)
      const apronW = COURT_W * (1024 / (1024 - 320));
      const apronL = COURT_L * (1024 / (1024 - 208));
      const surface = new THREE.Mesh(new THREE.PlaneGeometry(apronW, apronL), courtMat);
      surface.rotation.x = -Math.PI / 2;
      surface.position.set(cx, 0.085, cz);
      surface.receiveShadow = true;
      grp.add(surface);

      // Woven black mesh pickleball net with crisp white tape & navy steel posts
      const netW = COURT_W + 0.9;
      const netMesh = new THREE.Mesh(new THREE.PlaneGeometry(netW, NET_H), netMat);
      netMesh.position.set(cx, NET_H * 0.5 + 0.08, cz);
      grp.add(netMesh);
      for (const side of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, NET_H + 0.14, 10), postMat);
        post.position.set(cx + side * (netW * 0.5), (NET_H + 0.14) * 0.5 + 0.06, cz);
        post.castShadow = true;
        grp.add(post);
      }
      registerPropBox3D(cx, cz, netW, 0.35, NET_H + 0.1);

      if (includeProps) {
        // Courtside MDC Pickleball Club banner stand along west sideline!
        const bannerX = cx - HALF_W - 2.35;
        for (const dz of [-2.4, 2.4]) {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.1, 8), postMat);
          pole.position.set(bannerX, 1.05, cz + dz);
          grp.add(pole);
        }
        const banner = new THREE.Mesh(
          new THREE.PlaneGeometry(4.9, 1.25),
          new THREE.MeshBasicMaterial({ map: makeClubBannerTexture(), side: THREE.DoubleSide })
        );
        banner.position.set(bannerX, 1.38, cz);
        banner.rotation.y = Math.PI / 2;
        grp.add(banner);
        registerPropBox3D(bannerX, cz, 0.45, 5.1, 2.1);

        // Players' wooden courtside bench with extra paddles & Gatorade cooler on east sideline!
        const benchX = cx + HALF_W + 2.1;
        const benchMat = new THREE.MeshStandardMaterial({ color: 0xb07d4f, roughness: 0.75 });
        const benchSeat = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.08, 3.2), benchMat);
        benchSeat.position.set(benchX, 0.48, cz + 2.6);
        benchSeat.castShadow = true;
        grp.add(benchSeat);
        for (const dz of [-1.2, 1.2]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.10), postMat);
          leg.position.set(benchX, 0.23, cz + 2.6 + dz);
          grp.add(leg);
        }
        const sparePaddle = buildPaddleMesh(0x14b8a6, 0x0f2847);
        sparePaddle.position.set(benchX, 0.54, cz + 2.0);
        sparePaddle.rotation.set(Math.PI / 2, 0.35, 0);
        grp.add(sparePaddle);
        const cooler = new THREE.Mesh(
          new THREE.CylinderGeometry(0.22, 0.20, 0.48, 12),
          new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 })
        );
        cooler.position.set(benchX, 0.76, cz + 3.45);
        grp.add(cooler);
        registerPropBox3D(benchX, cz + 2.6, 0.72, 3.4, 0.8);
      }
    };

    // Build BOTH the Hero Playable Pickleball Court (West) and a matching Twin Court (East)!
    buildCourtVisual(this.cx, this.cz, true);
    buildCourtVisual(this.twinCx, this.cz, false);

    // Friendly Animated Opponent ("Alex · MDC Pickleball Club") waiting on the North Baseline!
    this.aiMesh = buildCharacterMesh({
      shirtColor: 0x0ea5e9,
      pantsColor: 0x1e293b,
      skinColor: 0xc68652,
      hairColor: 0x261c15,
      accentColor: 0xfacc15,
      withBackpack: false,
    });
    this.aiMesh.position.set(this.cx, 0.085, this.cz + this.aiCourtZ);
    this.aiMesh.rotation.y = 0; // Facing South (+Z) toward the player!
    this.aiPaddle = buildPaddleMesh(0xf43f5e, 0x0f172a);
    this.aiPaddle.position.set(0.32, 1.05, 0.26);
    this.aiPaddle.rotation.set(0.4, 0, -0.25);
    this.aiMesh.add(this.aiPaddle);
    grp.add(this.aiMesh);

    // Player's held Sharks Gold Pickleball Paddle (attached cleanly during matches!)
    this.playerPaddle = buildPaddleMesh(0xfacc15, 0x0f2847);
    this.playerPaddle.visible = false;
    grp.add(this.playerPaddle);

    // Bright Neon-Yellow Perforated Pickleball + Crisp Ground Shadow + Glowing Landing Target Ring!
    this.ballMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 14, 12),
      new THREE.MeshStandardMaterial({
        color: 0xeaff55,
        emissive: 0xd9f99d,
        emissiveIntensity: 0.45,
        roughness: 0.35,
      })
    );
    this.ballMesh.castShadow = true;
    this.ballMesh.position.set(this.cx, 1.1, this.cz + HALF_L - 2.0);
    grp.add(this.ballMesh);

    this.ballShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.14, 12),
      new THREE.MeshBasicMaterial({ color: 0x071422, transparent: true, opacity: 0.42, depthWrite: false })
    );
    this.ballShadow.rotation.x = -Math.PI / 2;
    this.ballShadow.position.set(this.cx, 0.098, this.cz + HALF_L - 2.0);
    grp.add(this.ballShadow);

    this.targetRing = new THREE.Mesh(
      new THREE.RingGeometry(0.38, 0.56, 24),
      new THREE.MeshBasicMaterial({ color: 0x5eead4, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false })
    );
    this.targetRing.rotation.x = -Math.PI / 2;
    this.targetRing.position.set(this.cx, 0.102, this.cz + 3.0);
    this.targetRing.visible = false;
    grp.add(this.targetRing);

    this.scene.add(grp);
    this.courtGroup = grp;
  }

  _buildHud() {
    this.topEl = document.createElement('div');
    this.topEl.className = 'vk-pb-top';
    this.topEl.innerHTML = `
      <div class="vk-pb-scorebar">
        <div class="vk-pb-side"><small>YOU</small><strong data-pb-you>0</strong></div>
        <div class="vk-pb-mid"><span>PICKLEBALL · TO ${WIN_SCORE}</span><b data-pb-rally>RALLY: 0</b></div>
        <div class="vk-pb-side"><strong data-pb-ai>0</strong><small>ALEX</small></div>
      </div>
      <div class="vk-pb-callout" data-pb-callout>YOUR SERVE · PRESS SPACE!</div>
    `;
    this.dockEl = document.createElement('div');
    this.dockEl.className = 'vk-pb-dock';
    this.dockEl.innerHTML = `
      <div class="vk-pb-hint">A/D Move · W/S Kitchen Line · Space Drive · F Soft Dink · Shift Smash</div>
      <div class="vk-pb-bar" data-pb-bar>
        <button type="button" class="vk-pb-btn drive" data-shot="drive">Space · Drive</button>
        <button type="button" class="vk-pb-btn dink" data-shot="dink">F · Kitchen Dink</button>
        <button type="button" class="vk-pb-btn smash" data-shot="smash">Shift · Smash!</button>
        <button type="button" class="vk-pb-btn" data-act="restart">New Match</button>
        <button type="button" class="vk-pb-btn" data-act="exit">Esc · Leave</button>
      </div>
    `;
    this.dockEl.querySelectorAll('[data-shot]').forEach((b) => {
      b.onclick = () => this.attemptPlayerShot(b.dataset.shot);
    });
    this.dockEl.querySelector('[data-act="restart"]').onclick = () => this.resetMatch();
    this.dockEl.querySelector('[data-act="exit"]').onclick = () => this.exitMatch();
    this.game.root.append(this.topEl, this.dockEl);
  }

  _setCallout(text) {
    const el = this.topEl.querySelector('[data-pb-callout]');
    if (el) el.textContent = text;
  }

  _syncScoreUi() {
    this.topEl.querySelector('[data-pb-you]').textContent = String(this.playerScore);
    this.topEl.querySelector('[data-pb-ai]').textContent = String(this.aiScore);
    this.topEl.querySelector('[data-pb-rally]').textContent = `RALLY: ${this.rallyCount}`;
  }

  offer(targets, playerPos) {
    if (this.active) return;
    if (this.game.player.activeVehicle || this.game.player.seatedBench || this.game.player.interiors?.active) return;
    const dist = Math.hypot(playerPos.x - this.cx, playerPos.z - (this.cz + HALF_L * 0.4));
    if (dist < 13.5) {
      targets.push({
        id: 'pickleball_court',
        kind: 'pickleball',
        label: 'Play Pickleball vs. Alex (First to 5)',
        mobileLabel: 'PICKLEBALL',
        priority: 44,
      });
    }
  }

  enterMatch() {
    const p = this.game.player;
    this.game._clearAllInputs();
    this.active = true;
    this.topEl.classList.add('open');
    this.dockEl.classList.add('open');
    this.playerPaddle.visible = true;
    p.avatar.visible = true;
    this.resetMatch();
  }

  resetMatch() {
    this.playerScore = 0;
    this.aiScore = 0;
    this.rallyCount = 0;
    this.servingSide = 'player';
    this.playerCourtX = 0;
    this.playerCourtZ = HALF_L - 1.3;
    this.aiCourtX = 0;
    this.aiCourtZ = -(HALF_L - 1.3);
    this._setupServe('player');
    this._syncScoreUi();
  }

  _setupServe(server) {
    this.servingSide = server;
    this.rallyCount = 0;
    this.ballBouncesOnSide = 0;
    this.targetRing.visible = false;
    if (server === 'player') {
      this.phase = 'serve_ready';
      this.ballPos.set(this.playerCourtX + 0.35, 1.05, this.playerCourtZ - 0.35);
      this.ballVel.set(0, 0, 0);
      this._setCallout('YOUR SERVE · PRESS SPACE (OR F FOR SOFT SERVE)');
    } else {
      this.phase = 'point_pause';
      this.pauseTimer = 0.85;
      this.ballPos.set(this.aiCourtX + 0.3, 1.05, this.aiCourtZ + 0.35);
      this.ballVel.set(0, 0, 0);
      this._setCallout("ALEX'S SERVE · GET READY!");
    }
    this._syncScoreUi();
  }

  exitMatch() {
    const p = this.game.player;
    this.active = false;
    this.phase = 'idle';
    this.topEl.classList.remove('open');
    this.dockEl.classList.remove('open');
    this.targetRing.visible = false;
    this.playerPaddle.visible = false;
    p.pos.copy(this.exitPos);
    p.velY = 0;
    p.speed = 0;
    p.onGround = true;
    p.heading = Math.PI * 0.5;
    p.camYaw = Math.PI * 0.5;
    p.camPitch = 0.14;
    p.avatar.position.copy(p.pos);
    p.avatar.rotation.set(0, p.heading, 0);
    p.avatar.visible = p.cameraMode !== 'first';
    this.game._clearAllInputs();
  }

  // Launch a ballistic pickleball shot from current ballPos to landing spot (tx, tz) in flightTime seconds!
  _launchBallTo(tx, tz, flightTime, hitBy, power = 1.0) {
    const g = 14.2; // Crisp slightly buoyant plastic wiffle-ball gravity!
    const dx = tx - this.ballPos.x;
    const dz = tz - this.ballPos.z;
    const dy = 0.12 - this.ballPos.y;
    const vx = dx / flightTime;
    const vz = dz / flightTime;
    const vy = (dy + 0.5 * g * flightTime * flightTime) / flightTime;
    this.ballVel.set(vx, vy, vz);
    this.ballLastHitBy = hitBy;
    this.ballBouncesOnSide = 0;
    this.ballTargetX = tx;
    this.ballTargetZ = tz;
    this.ballSmashGlow = power > 1.25 ? 1.0 : 0.0;
    this.game.audio?.playPickleballHit?.(power);
  }

  attemptPlayerShot(style = 'drive') {
    if (!this.active) return;
    if (this.phase === 'match_over') {
      this.resetMatch();
      return;
    }

    const p = this.game.player;
    const aimDir =
      (p.keys.has('KeyD') || p.keys.has('ArrowRight') ? 1 : 0) -
      (p.keys.has('KeyA') || p.keys.has('ArrowLeft') ? 1 : 0) +
      p.touchMove.x;

    // 1. Serving!
    if (this.phase === 'serve_ready') {
      this.phase = 'rally';
      this.playerSwingAnim = 1.0;
      const targetX = THREE.MathUtils.clamp(aimDir * 2.8 + (Math.random() - 0.5) * 1.1, -HALF_W + 0.65, HALF_W - 0.65);
      const targetZ = style === 'dink' ? -(KITCHEN_Z + 1.4) : -(HALF_L - 1.8 - Math.random() * 1.6);
      const tFlight = style === 'dink' ? 1.05 : 0.92;
      this._launchBallTo(targetX, targetZ, tFlight, 'player', style === 'dink' ? 0.78 : 1.05);
      this.rallyCount = 1;
      this._syncScoreUi();
      this._setCallout(style === 'dink' ? 'SOFT SERVE OVER THE KITCHEN!' : 'CLEAN SERVE · RALLY ON!');
      return;
    }

    if (this.phase !== 'rally') return;

    // 2. Returning Alex's shot!
    if (this.ballLastHitBy !== 'ai') return;
    const distToBall = Math.hypot(this.ballPos.x - this.playerCourtX, this.ballPos.z - this.playerCourtZ);
    const onMySide = this.ballPos.z > -0.35;
    if (!onMySide || distToBall > 2.65 || this.ballPos.y > 2.9) {
      // Swung slightly early/far — still animate paddle swing!
      this.playerSwingAnim = 0.7;
      return;
    }

    // Authentic Pickleball rule flavor: volleying inside the Kitchen? Gentle playful warning if smashing in Kitchen!
    const inKitchenVolley = this.playerCourtZ < KITCHEN_Z && this.ballBouncesOnSide === 0;
    this.playerSwingAnim = 1.0;

    let targetX, targetZ, tFlight, power, msg;
    if (style === 'dink') {
      targetX = THREE.MathUtils.clamp(aimDir * 3.1 + (this.aiCourtX > 0 ? -1.8 : 1.8), -HALF_W + 0.55, HALF_W - 0.55);
      targetZ = -(1.15 + Math.random() * 1.45); // Soft drop right into Alex's Kitchen!
      tFlight = 0.96;
      power = 0.72;
      msg = 'SILKY KITCHEN DINK!';
    } else if (style === 'smash' && this.ballPos.y > 1.05 && !inKitchenVolley) {
      targetX = THREE.MathUtils.clamp(aimDir * 3.4 + (this.aiCourtX > 0 ? -2.6 : 2.6), -HALF_W + 0.5, HALF_W - 0.5);
      targetZ = -(HALF_L * 0.55 + Math.random() * 2.2);
      tFlight = 0.56;
      power = 1.5;
      msg = 'THUNDEROUS PICKLEBALL SMASH!!';
    } else {
      // Crisp forehand/backhand drive aimed away from Alex or steered with A/D!
      const defaultSide = this.aiCourtX >= 0 ? -2.1 : 2.1;
      targetX = THREE.MathUtils.clamp(Math.abs(aimDir) > 0.15 ? aimDir * 3.3 : defaultSide + (Math.random() - 0.5) * 1.2, -HALF_W + 0.55, HALF_W - 0.55);
      targetZ = -(HALF_L * 0.62 + Math.random() * 2.4);
      tFlight = 0.78;
      power = 1.12;
      msg = inKitchenVolley ? 'SNEAKY KITCHEN VOLLEY!' : (this.rallyCount >= 6 ? `${this.rallyCount + 1}-SHOT RALLY!` : 'CRISP DRIVE!');
    }

    this._launchBallTo(targetX, targetZ, tFlight, 'player', power);
    this.rallyCount++;
    this.bestRally = Math.max(this.bestRally, this.rallyCount);
    this._syncScoreUi();
    this._setCallout(msg);
  }

  _awardPoint(winner, reason) {
    if (winner === 'player') this.playerScore++;
    else this.aiScore++;
    this._syncScoreUi();
    this.targetRing.visible = false;

    if (this.playerScore >= WIN_SCORE || this.aiScore >= WIN_SCORE) {
      this.phase = 'match_over';
      const won = this.playerScore >= WIN_SCORE;
      this.game.audio?.playBirdSpottedFanfare?.();
      this._setCallout(
        won
          ? `YOU WIN ${this.playerScore}–${this.aiScore}! (BEST RALLY: ${this.bestRally}) · SPACE TO REMATCH`
          : `ALEX WINS ${this.aiScore}–${this.playerScore}! (BEST RALLY: ${this.bestRally}) · SPACE TO REMATCH`
      );
      return;
    }

    this._setCallout(`${reason} · ${winner === 'player' ? 'POINT YOU!' : 'POINT ALEX!'}`);
    this.phase = 'point_pause';
    this.pauseTimer = 1.35;
    this.servingSide = winner;
    if (winner === 'player') this.game.audio?.playPickup?.('water');
  }

  handleKeyDown(e) {
    if (!this.active) return false;
    if (e.code === 'Escape') {
      e.preventDefault();
      this.exitMatch();
      return true;
    }
    if (e.code === 'Space') {
      e.preventDefault();
      this.attemptPlayerShot('drive');
      return true;
    }
    if (e.code === 'KeyF') {
      e.preventDefault();
      this.attemptPlayerShot('dink');
      return true;
    }
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
      e.preventDefault();
      this.attemptPlayerShot('smash');
      return true;
    }
    return false;
  }

  update(dt, elapsed) {
    // Gentle idle animation for Alex waiting at the court even before player starts!
    if (!this.active) {
      this.aiMesh.position.set(this.cx + Math.sin(elapsed * 0.9) * 0.65, 0.085, this.cz - HALF_L + 1.4);
      this.aiPaddle.rotation.x = 0.4 + Math.sin(elapsed * 2.4) * 0.14;
      this.ballMesh.position.set(this.cx + Math.sin(elapsed * 0.9) * 0.65 + 0.3, 0.95 + Math.abs(Math.sin(elapsed * 3.8)) * 0.35, this.cz - HALF_L + 1.75);
      this.ballShadow.position.set(this.ballMesh.position.x, 0.098, this.ballMesh.position.z);
      return;
    }

    const p = this.game.player;
    const cam = p.camera;

    // 1. Player lateral & forward court movement (glide cleanly across the south half!)
    const right =
      (p.keys.has('KeyD') || p.keys.has('ArrowRight') ? 1 : 0) -
      (p.keys.has('KeyA') || p.keys.has('ArrowLeft') ? 1 : 0) +
      p.touchMove.x;
    const fwd =
      (p.keys.has('KeyW') || p.keys.has('ArrowUp') ? 1 : 0) -
      (p.keys.has('KeyS') || p.keys.has('ArrowDown') ? 1 : 0) +
      p.touchMove.y;
    const moveSpd = 8.4;
    this.playerCourtX = THREE.MathUtils.clamp(this.playerCourtX + right * moveSpd * dt, -HALF_W - 0.9, HALF_W + 0.9);
    this.playerCourtZ = THREE.MathUtils.clamp(this.playerCourtZ - fwd * 6.4 * dt, 0.95, HALF_L + 0.8);

    p.pos.set(this.cx + this.playerCourtX, 0.085, this.cz + this.playerCourtZ);
    p.avatar.visible = true;
    p.avatar.position.copy(p.pos);
    p.avatar.rotation.set(0, Math.PI, 0); // Always facing north across the net!
    if (p.skinnedAvatar) {
      p.skinnedAvatar.controller.play(Math.hypot(right, fwd) > 0.12 ? 'jog' : 'idle', { fadeDuration: 0.18 });
      p.skinnedAvatar.controller.update(dt, 4.0);
    }

    // Animate player's handheld Sharks Gold paddle!
    this.playerSwingAnim = Math.max(0, this.playerSwingAnim - dt * 3.8);
    const swingArc = Math.sin(this.playerSwingAnim * Math.PI) * 1.35;
    this.playerPaddle.position.set(p.pos.x + 0.36, p.pos.y + 0.98 + swingArc * 0.12, p.pos.z - 0.28 - swingArc * 0.25);
    this.playerPaddle.rotation.set(-0.45 - swingArc * 0.95, 0.15, 0.25);

    // 2. Point pause / AI Serve timer
    if (this.phase === 'point_pause') {
      this.pauseTimer -= dt;
      if (this.pauseTimer <= 0) {
        if (this.servingSide === 'player') {
          this._setupServe('player');
        } else {
          // Alex serves cleanly across to the player!
          this.phase = 'rally';
          this.aiSwingAnim = 1.0;
          this.ballPos.set(this.aiCourtX + 0.25, 1.05, this.aiCourtZ + 0.35);
          const tx = (Math.random() - 0.5) * (HALF_W * 1.15);
          const tz = HALF_L * 0.58 + Math.random() * 1.8;
          this._launchBallTo(tx, tz, 1.08, 'ai', 0.95);
          this._setCallout('ALEX SERVED · RETURN WITH SPACE OR F!');
        }
      }
    }

    // 3. Ball Physics & AI Opponent Rally Logic
    if (this.phase === 'serve_ready') {
      this.ballPos.set(this.playerCourtX + 0.38, 0.98 + Math.sin(elapsed * 4.5) * 0.08, this.playerCourtZ - 0.38);
      this.targetRing.visible = false;
    } else if (this.phase === 'rally') {
      const g = 14.2;
      this.ballVel.y -= g * dt;
      this.ballPos.addScaledVector(this.ballVel, dt);

      // Show glowing target ring on player's side when Alex hits the ball toward you!
      if (this.ballLastHitBy === 'ai') {
        this.targetRing.visible = true;
        this.targetRing.position.set(this.cx + this.ballTargetX, 0.105, this.cz + this.ballTargetZ);
        const readyToHit = Math.hypot(this.ballPos.x - this.playerCourtX, this.ballPos.z - this.playerCourtZ) < 2.65 && this.ballPos.z > -0.3;
        this.targetRing.material.color.setHex(readyToHit ? 0x4ade80 : 0x5eead4);
        const pulse = 0.92 + Math.sin(elapsed * 10) * 0.12;
        this.targetRing.scale.setScalar(pulse);
      } else {
        this.targetRing.visible = false;
      }

      // Ground bounce check (single-bounce pickleball physics!)
      if (this.ballPos.y <= 0.14 && this.ballVel.y < 0) {
        this.ballPos.y = 0.14;
        this.ballVel.y = -this.ballVel.y * 0.68;
        this.ballVel.x *= 0.88;
        this.ballVel.z *= 0.88;
        this.game.audio?.playPickleballBounce?.();
        this.ballBouncesOnSide++;

        const landedPlayerSide = this.ballPos.z > 0;
        if (this.ballBouncesOnSide >= 2) {
          this._awardPoint(landedPlayerSide ? 'ai' : 'player', 'DOUBLE BOUNCE');
        }
      }

      // AI Opponent ("Alex") tracks incoming balls smoothly and returns with fair human speed!
      const aiTargetX = this.ballLastHitBy === 'player'
        ? THREE.MathUtils.clamp(this.ballTargetX, -HALF_W - 0.5, HALF_W + 0.5)
        : 0;
      const aiTargetZ = this.ballLastHitBy === 'player'
        ? THREE.MathUtils.clamp(this.ballTargetZ - 0.5, -HALF_L - 0.4, -1.1)
        : -(HALF_L * 0.68);
      const aiMaxSpd = 6.35; // Fast enough for great rallies, beatable by clever dinks & angled smashes!
      const adx = aiTargetX - this.aiCourtX;
      const adz = aiTargetZ - this.aiCourtZ;
      const adist = Math.hypot(adx, adz);
      if (adist > 0.05) {
        const step = Math.min(adist, aiMaxSpd * dt);
        this.aiCourtX += (adx / adist) * step;
        this.aiCourtZ += (adz / adist) * step;
      }

      // AI return trigger when ball is on AI's side and within paddle reach
      if (this.ballLastHitBy === 'player' && this.ballPos.z < -0.4 && this.ballPos.z > -HALF_L - 1.5 && this.ballBouncesOnSide <= 1) {
        const dAi = Math.hypot(this.ballPos.x - this.aiCourtX, this.ballPos.z - this.aiCourtZ);
        if (dAi < 1.55 && this.ballPos.y < 2.2) {
          this.aiSwingAnim = 1.0;
          // Mix realistic returns: mostly steady drives, occasional cheeky Kitchen dink or high lob!
          const roll = Math.random();
          const retX = THREE.MathUtils.clamp((Math.random() - 0.5) * (COURT_W - 1.4), -HALF_W + 0.6, HALF_W - 0.6);
          let retZ, tFlight, pwr;
          if (roll < 0.24) {
            // Cheeky drop into player's Kitchen!
            retZ = 1.4 + Math.random() * 1.4;
            tFlight = 1.05;
            pwr = 0.78;
            this._setCallout('WATCH OUT — ALEX DROPPED A KITCHEN DINK!');
          } else if (roll < 0.42) {
            // High smashable lob!
            retZ = HALF_L * 0.45 + Math.random() * 1.5;
            tFlight = 1.24;
            pwr = 0.85;
            this._setCallout('HIGH POP-UP! PRESS SHIFT TO SMASH!');
          } else {
            retZ = HALF_L * 0.58 + Math.random() * 2.2;
            tFlight = 0.96;
            pwr = 1.02;
          }
          this._launchBallTo(retX, retZ, tFlight, 'ai', pwr);
          this.rallyCount++;
          this.bestRally = Math.max(this.bestRally, this.rallyCount);
          this._syncScoreUi();
        }
      }

      // Out-of-bounds backstop check
      if (this.ballPos.z > HALF_L + 4.5) {
        this._awardPoint('ai', 'PAST THE BASELINE');
      } else if (this.ballPos.z < -(HALF_L + 4.5)) {
        this._awardPoint('player', 'WINNER PAST ALEX!');
      }
    }

    // 4. Sync AI actor, paddle, ball mesh, shadow & broadcast court camera!
    this.aiMesh.position.set(this.cx + this.aiCourtX, 0.085, this.cz + this.aiCourtZ);
    this.aiSwingAnim = Math.max(0, this.aiSwingAnim - dt * 3.8);
    this.aiPaddle.rotation.x = 0.4 + Math.sin(this.aiSwingAnim * Math.PI) * 1.2;

    this.ballMesh.position.set(this.cx + this.ballPos.x, this.ballPos.y, this.cz + this.ballPos.z);
    this.ballShadow.position.set(this.cx + this.ballPos.x, 0.098, this.cz + this.ballPos.z);
    const shScale = Math.max(0.45, 1.15 - this.ballPos.y * 0.14);
    this.ballShadow.scale.setScalar(shScale);

    // Elevated rear-baseline tennis/pickleball broadcast camera so the entire court & Kitchen are crystal clear!
    const targetCam = new THREE.Vector3(
      this.cx + this.playerCourtX * 0.35,
      4.55,
      this.cz + HALF_L + 5.6
    );
    cam.position.lerp(targetCam, Math.min(1, dt * 7));
    cam.lookAt(this.cx + this.playerCourtX * 0.15, 0.85, this.cz - 1.2);
  }
}
