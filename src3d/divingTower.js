// MDC Kendall Aquatic Center — Sculptural Brutalist Olympic Diving Tower (3m · 5m · 7.5m · 10m)
// Climb up to any platform, walk out to the 10-meter edge, Swan Dive / Cannonball / Double Flip
// into the turquoise diving well, make a massive 3D splash, earn playful poolside judge scores,
// and swim around the pool before climbing back onto the deck!
import * as THREE from 'three';
import { WATER_BODIES, rectTo3D, registerPropBox3D } from './campusData.js';
import './divingTower.css';

const WATER_Y = 0.32;

function makeTowerSignTex(lines, bg = '#0f2847', accent = '#eab308') {
  const c = document.createElement('canvas');
  c.width = 384;
  c.height = 160;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = accent;
  ctx.fillRect(0, c.height - 10, c.width, 10);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, c.width - 8, c.height - 8);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fde047';
  ctx.font = '800 22px Arial';
  ctx.fillText(lines[0] || '', c.width * 0.5, 44, c.width - 24);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '900 44px Arial';
  ctx.fillText(lines[1] || '', c.width * 0.5, 102, c.width - 24);
  ctx.fillStyle = '#bae6fd';
  ctx.font = 'bold 20px Arial';
  ctx.fillText(lines[2] || '', c.width * 0.5, 138, c.width - 24);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function makeHeightBadgeTex(text) {
  const c = document.createElement('canvas');
  c.width = 192;
  c.height = 96;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0f2847';
  ctx.fillRect(0, 0, 192, 96);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 184, 88);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '900 50px Arial';
  ctx.textAlign = 'center';
  ctx.fillText(text, 96, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class DivingTowerSystem {
  constructor(game) {
    this.game = game;
    this.scene = game.scene;

    const wellDef = WATER_BODIES.find((w) => w.name === 'Aquatic Diving Well') || {
      rect: { x: 1396, y: 1024, w: 42, h: 36 },
    };
    this.well = rectTo3D(wellDef.rect);
    // Tower sits on the sunny south deck of the Aquatic Diving Well, facing NORTH (-Z) straight over the deep well!
    this.towerX = this.well.x;
    this.towerZ = this.well.z + this.well.d * 0.5 + 2.35;
    this.deckExitPos = new THREE.Vector3(this.towerX + 3.2, 0.14, this.towerZ + 2.4);
    this.climbBasePos = new THREE.Vector3(this.towerX, 0.14, this.towerZ + 1.9);

    // 4 Olympic Diving Platforms (facing -Z toward the center of the Aquatic Diving Well!)
    this.platforms = [
      {
        id: '3m',
        label: '3M',
        title: '3-Meter Springboard',
        height: 3.0,
        x: this.towerX - 4.15,
        zBack: this.towerZ - 0.1,
        zTip: this.towerZ - 3.65,
        isSpringboard: true,
      },
      {
        id: '5m',
        label: '5M',
        title: '5-Meter Platform',
        height: 5.0,
        x: this.towerX + 2.35,
        zBack: this.towerZ + 0.15,
        zTip: this.towerZ - 3.25,
        isSpringboard: false,
      },
      {
        id: '7.5m',
        label: '7.5M',
        title: '7.5-Meter Platform',
        height: 7.5,
        x: this.towerX - 2.35,
        zBack: this.towerZ + 0.15,
        zTip: this.towerZ - 3.45,
        isSpringboard: false,
      },
      {
        id: '10m',
        label: '10M',
        title: '10-Meter Olympic High Dive',
        height: 10.0,
        x: this.towerX,
        zBack: this.towerZ + 0.25,
        zTip: this.towerZ - 3.95,
        isSpringboard: false,
      },
    ];

    this.state = 'idle'; // 'idle' | 'platform' | 'diving' | 'swimming'
    this.platformIdx = 3; // Default straight to the iconic 10M Olympic High Dive!
    this.walkAlong = 0.72; // 0 = rear of platform, 1 = tip edge overlooking water
    this.boardFlex = 0;
    this.boardFlexVel = 0;

    // Active dive physics state
    this.diveStyle = 'swan'; // 'swan' | 'cannonball' | 'flip'
    this.divePos = new THREE.Vector3();
    this.diveVel = new THREE.Vector3();
    this.diveTime = 0;
    this.submergedTimer = 0;
    this.swimYaw = Math.PI;
    this.swimRippleTimer = 0;

    // Splash particles & expanding foam rings
    this.splashDrops = [];
    this.rippleRings = [];
    this.bubblerDots = [];

    this._buildTowerMesh();
    this._buildSplashPool();
    this._buildHud();
  }

  isActive() {
    return this.state !== 'idle';
  }

  _buildTowerMesh() {
    const grp = new THREE.Group();
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0xeae7de, roughness: 0.72, metalness: 0.04 });
    const concreteDarkMat = new THREE.MeshStandardMaterial({ color: 0xcbc7bc, roughness: 0.80 });
    const treadMat = new THREE.MeshStandardMaterial({ color: 0x164ea6, roughness: 0.86 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0xd8e0e8, roughness: 0.24, metalness: 0.82 });
    const boardWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
    const fulcrumBlueMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.48, metalness: 0.2 });

    const addBox = (w, h, d, x, y, z, mat, rx = 0, ry = 0, rz = 0) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      m.rotation.set(rx, ry, rz);
      m.castShadow = true;
      m.receiveShadow = true;
      grp.add(m);
      return m;
    };

    const tx = this.towerX, tz = this.towerZ;

    // 1. Sculptural Brutalist White-Concrete Main Structural Twin Piers rising to 10.1m!
    addBox(3.4, 0.32, 2.8, tx, 0.16, tz + 0.1, concreteDarkMat); // concrete deck plinth
    for (const sx of [-1.15, 1.15]) {
      // Slightly angled sculptural twin concrete pylons (classic 1960s/70s Olympic tower silhouette!)
      addBox(0.62, 10.15, 1.38, tx + sx, 5.08, tz, concreteMat);
      // Crisp horizontal structural tie beams at 2.5m, 5.0m, 7.5m
      addBox(0.70, 0.32, 1.48, tx + sx, 2.5, tz, concreteDarkMat);
    }
    addBox(2.9, 0.42, 1.15, tx, 2.5, tz, concreteMat);
    addBox(2.9, 0.42, 1.15, tx, 5.0, tz, concreteMat);
    addBox(2.9, 0.42, 1.15, tx, 7.5, tz, concreteMat);

    // 2. Concrete Cantilevered Platforms (5M, 7.5M, 10M) with blue non-slip grip treads, handrails & height plaques!
    const buildPlatform = (plat, width) => {
      const len = plat.zBack - plat.zTip;
      const cz = (plat.zBack + plat.zTip) * 0.5;
      const py = plat.height;
      // Sculpted concrete cantilevered deck + underside haunch support wedge
      addBox(width, 0.28, len, plat.x, py - 0.14, cz, concreteMat);
      addBox(width * 0.72, 0.52, len * 0.52, plat.x, py - 0.46, plat.zBack - len * 0.26, concreteDarkMat);
      // Royal-blue non-slip Olympic runway mat + bright white tip edge line
      addBox(width - 0.22, 0.03, len - 0.18, plat.x, py + 0.015, cz, treadMat);
      addBox(width - 0.22, 0.034, 0.16, plat.x, py + 0.018, plat.zTip + 0.10, boardWhiteMat);

      // Brushed stainless-steel side safety rails (open front diving edge!)
      const railZEnd = plat.zTip + 0.75;
      const railLen = plat.zBack - railZEnd;
      const railCZ = (plat.zBack + railZEnd) * 0.5;
      for (const side of [-1, 1]) {
        const rx = plat.x + side * (width * 0.5 - 0.06);
        addBox(0.045, 0.045, railLen, rx, py + 0.96, railCZ, steelMat);
        addBox(0.035, 0.035, railLen, rx, py + 0.52, railCZ, steelMat);
        for (let p = 0; p <= 3; p++) {
          const pz = plat.zBack - (p / 3) * railLen;
          addBox(0.042, 0.96, 0.042, rx, py + 0.48, pz, steelMat);
        }
      }
      // Rear safety bar
      addBox(width, 0.045, 0.045, plat.x, py + 0.96, plat.zBack - 0.04, steelMat);

      // Crisp height badge on both sides of the cantilevered concrete edge (`5M`, `7.5M`, `10M`)
      const badgeTex = makeHeightBadgeTex(plat.label);
      const badgeMat = new THREE.MeshBasicMaterial({ map: badgeTex });
      for (const side of [-1, 1]) {
        const b = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.42), badgeMat);
        b.position.set(plat.x + side * (width * 0.5 + 0.02), py - 0.12, plat.zTip + 0.78);
        b.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
        grp.add(b);
      }
    };

    buildPlatform(this.platforms[1], 1.85); // 5M
    buildPlatform(this.platforms[2], 1.85); // 7.5M
    buildPlatform(this.platforms[3], 2.45); // 10M Olympic Crown!

    // Side connector bridges from main tower spine to staggered 5M & 7.5M platforms
    addBox(2.2, 0.28, 1.5, tx + 1.4, 5.0 - 0.14, tz - 0.35, concreteMat);
    addBox(2.2, 0.28, 1.5, tx - 1.4, 7.5 - 0.14, tz - 0.35, concreteMat);

    // 3. Dedicated 3-Meter Duraflex Springboard Stand beside the main tower (flexes when jumping!)
    const sb = this.platforms[0];
    addBox(0.95, 2.88, 1.35, sb.x, 1.44, sb.zBack - 0.25, concreteMat);
    addBox(0.92, 0.22, 0.48, sb.x, 2.82, sb.zBack - 1.25, fulcrumBlueMat); // adjustable fulcrum wheel base
    // Rear climbing ladder up the 3M stand
    for (const s of [-0.22, 0.22]) addBox(0.04, 3.65, 0.04, sb.x + s, 1.82, sb.zBack + 0.52, steelMat);
    for (let r = 0; r < 9; r++) addBox(0.44, 0.032, 0.04, sb.x, 0.35 + r * 0.31, sb.zBack + 0.52, steelMat);
    // Flexible springboard pivot at rear anchor so the tip bounces realistically!
    this.springboardPivot = new THREE.Group();
    this.springboardPivot.position.set(sb.x, sb.height, sb.zBack);
    const sbLen = sb.zBack - sb.zTip;
    const boardMesh = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.06, sbLen), boardWhiteMat);
    boardMesh.position.set(0, -0.02, -sbLen * 0.5);
    boardMesh.castShadow = true;
    const gripMesh = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.015, sbLen - 0.12), treadMat);
    gripMesh.position.set(0, 0.014, -sbLen * 0.5);
    this.springboardPivot.add(boardMesh, gripMesh);
    grp.add(this.springboardPivot);

    // 4. Rear Brushed-Steel Access Stairs rising up the back of the tower from Deck -> 5M -> 7.5M -> 10M
    for (const s of [-0.52, 0.52]) {
      addBox(0.06, 10.4, 0.06, tx + s, 5.2, tz + 1.05, steelMat);
    }
    for (let st = 0; st < 28; st++) {
      addBox(1.02, 0.045, 0.26, tx, 0.36 + st * 0.35, tz + 1.05, steelMat);
    }

    // 5. Poolside Sign right at the base of the tower stairs (facing South toward Fred Shaw Plaza!)
    addBox(0.08, 1.55, 0.08, tx + 2.35, 0.78, tz + 1.55, steelMat);
    addBox(1.48, 0.66, 0.06, tx + 2.35, 1.42, tz + 1.55, concreteDarkMat);
    const signPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(1.40, 0.58),
      new THREE.MeshBasicMaterial({ map: makeTowerSignTex(['MDC AQUATIC CENTER', '10M HIGH DIVE', '3M · 5M · 7.5M · 10M']) })
    );
    signPlane.position.set(tx + 2.35, 1.42, tz + 1.585);
    grp.add(signPlane);

    // 6. Twin Stainless-Steel Pool Exit Ladders on East & West edges of the Diving Well
    for (const side of [-1, 1]) {
      const lx = this.well.x + side * (this.well.w * 0.5 + 0.15);
      const lz = this.well.z + 2.4;
      for (const dz of [-0.26, 0.26]) {
        addBox(0.045, 1.35, 0.045, lx, 0.55, lz + dz, steelMat);
        addBox(0.55, 0.045, 0.045, lx - side * 0.25, 1.22, lz + dz, steelMat);
        addBox(0.045, 1.15, 0.045, lx - side * 0.52, 0.66, lz + dz, steelMat);
      }
      for (let rg = 0; rg < 3; rg++) {
        addBox(0.05, 0.035, 0.50, lx - side * 0.52, 0.22 + rg * 0.28, lz, steelMat);
      }
    }

    // 7. Olympic Surface-Agitator Bubbler Patch in the center of the Diving Well (helps divers spot the water!)
    const bubGeo = new THREE.CircleGeometry(0.16, 8);
    const bubMat = new THREE.MeshBasicMaterial({ color: 0xe0f7ff, transparent: true, opacity: 0.55, depthWrite: false });
    for (let i = 0; i < 14; i++) {
      const b = new THREE.Mesh(bubGeo, bubMat.clone());
      b.rotation.x = -Math.PI / 2;
      const ang = (i / 14) * Math.PI * 2;
      const rad = 0.25 + (i % 4) * 0.48;
      b.position.set(this.well.x + Math.cos(ang) * rad, WATER_Y + 0.04, this.well.z + 1.5 + Math.sin(ang) * rad);
      grp.add(b);
      this.bubblerDots.push({ mesh: b, phase: i * 0.85, baseR: rad, ang });
    }

    this.scene.add(grp);
    this.towerGroup = grp;

    // Register clean colliders for the concrete tower plinth & 3M stand so players walk cleanly around them
    registerPropBox3D(tx, tz + 0.15, 3.6, 2.9, Infinity);
    registerPropBox3D(sb.x, sb.zBack - 0.25, 1.15, 1.55, Infinity);
  }

  _buildSplashPool() {
    const dropGeo = new THREE.SphereGeometry(0.11, 6, 6);
    const dropMatA = new THREE.MeshBasicMaterial({ color: 0xf0fbff, transparent: true, opacity: 0.9 });
    const dropMatB = new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.82 });
    for (let i = 0; i < 84; i++) {
      const m = new THREE.Mesh(dropGeo, i % 3 === 0 ? dropMatB.clone() : dropMatA.clone());
      m.visible = false;
      this.scene.add(m);
      this.splashDrops.push({ mesh: m, vel: new THREE.Vector3(), life: 0, maxLife: 1 });
    }
    const ringGeo = new THREE.RingGeometry(0.32, 0.54, 28);
    for (let i = 0; i < 8; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xe0f7ff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false,
      });
      const m = new THREE.Mesh(ringGeo, mat);
      m.rotation.x = -Math.PI / 2;
      m.visible = false;
      this.scene.add(m);
      this.rippleRings.push({ mesh: m, life: 0, maxLife: 1.5, maxScale: 8 });
    }
  }

  _spawnSplash(x, z, power = 1.0) {
    const count = Math.min(this.splashDrops.length, Math.round(44 + power * 36));
    let used = 0;
    for (const d of this.splashDrops) {
      if (used >= count) break;
      d.mesh.visible = true;
      const ang = Math.random() * Math.PI * 2;
      const horiz = (0.8 + Math.random() * 2.8) * (0.75 + power * 0.55);
      const up = (3.4 + Math.random() * 5.2) * (0.72 + power * 0.55);
      d.mesh.position.set(x + Math.cos(ang) * 0.3, WATER_Y + 0.08, z + Math.sin(ang) * 0.3);
      const sc = (0.65 + Math.random() * 1.15) * (0.8 + power * 0.35);
      d.mesh.scale.setScalar(sc);
      d.vel.set(Math.cos(ang) * horiz, up, Math.sin(ang) * horiz);
      d.maxLife = 0.65 + Math.random() * 0.65;
      d.life = d.maxLife;
      used++;
    }
    for (let r = 0; r < 3; r++) {
      const ring = this.rippleRings.find((rr) => rr.life <= 0) || this.rippleRings[r];
      ring.mesh.visible = true;
      ring.mesh.position.set(x, WATER_Y + 0.05 + r * 0.004, z);
      ring.mesh.scale.setScalar(0.6 + r * 0.35);
      ring.maxScale = (5.5 + power * 4.5) * (0.85 + r * 0.25);
      ring.maxLife = 1.35 + r * 0.35;
      ring.life = ring.maxLife;
    }
  }

  _spawnSwimRipple(x, z) {
    const ring = this.rippleRings.find((rr) => rr.life <= 0);
    if (!ring) return;
    ring.mesh.visible = true;
    ring.mesh.position.set(x, WATER_Y + 0.045, z);
    ring.mesh.scale.setScalar(0.45);
    ring.maxScale = 2.4;
    ring.maxLife = 0.95;
    ring.life = ring.maxLife;
  }

  _buildHud() {
    this.dockEl = document.createElement('div');
    this.dockEl.className = 'vk-dive-dock';
    this.dockEl.innerHTML = `
      <div class="vk-dive-hint" data-dive-hint></div>
      <div class="vk-dive-bar" data-dive-bar></div>
    `;
    this.judgeEl = document.createElement('div');
    this.judgeEl.className = 'vk-dive-judge';
    this.judgeEl.innerHTML = `
      <div class="vk-dive-judge-kicker" data-dj-title></div>
      <div class="vk-dive-judge-scores" data-dj-scores></div>
      <div class="vk-dive-judge-quote" data-dj-quote></div>
    `;
    this.game.root.append(this.dockEl, this.judgeEl);
    this._judgeTimer = null;
  }

  _showJudgeScores(plat, style) {
    const base = plat.height >= 10 ? 9.4 : plat.height >= 7.5 ? 9.1 : plat.height >= 5 ? 8.8 : 8.5;
    const bonus = style === 'cannonball' ? 0.4 : style === 'flip' ? 0.3 : 0.2;
    const scores = [0, 1, 2].map(() => {
      const s = Math.min(10.0, Math.round((base + bonus + (Math.random() - 0.35) * 0.7) * 10) / 10);
      return s.toFixed(1);
    });
    const quotes = {
      cannonball: [
        '"Massive splash — soaked three students walking past Fred Shaw Plaza!"',
        '"Pure 305 Cannonball perfection! The lifeguard is clapping!"',
        '"Tidal wave in the Aquatic Center! Even the Muscovy ducks jumped!"',
      ],
      flip: [
        '"Double somersault off the Kendall high dive — Olympic form!"',
        '"Tight tuck, clean entry! Go MDC Sharks!"',
        '"Stuck the vertical entry like a true Kendall Shark!"',
      ],
      swan: [
        '"Graceful South Florida swan dive — barely a ripple!"',
        '"Textbook Olympic form over the turquoise deep well!"',
        '"Smooth entry! The whole pool deck gave a standing ovation!"',
      ],
    };
    const pool = quotes[style] || quotes.swan;
    const quote = pool[Math.floor(Math.random() * pool.length)];
    const styleName = style === 'cannonball' ? 'CANNONBALL' : style === 'flip' ? 'DOUBLE FLIP' : 'SWAN DIVE';

    this.judgeEl.querySelector('[data-dj-title]').textContent = `${plat.label} ${styleName} · POOLSIDE JUDGES`;
    this.judgeEl.querySelector('[data-dj-scores]').innerHTML = scores
      .map((s) => `<span class="vk-dive-scorecard">${s}</span>`)
      .join('');
    this.judgeEl.querySelector('[data-dj-quote]').textContent = quote;
    this.judgeEl.classList.add('show');
    clearTimeout(this._judgeTimer);
    this._judgeTimer = setTimeout(() => this.judgeEl.classList.remove('show'), 4600);
  }

  _renderDock() {
    const bar = this.dockEl.querySelector('[data-dive-bar]');
    const hint = this.dockEl.querySelector('[data-dive-hint]');
    if (this.state === 'platform') {
      const plat = this.platforms[this.platformIdx];
      this.dockEl.classList.add('open');
      hint.textContent = `${plat.title} · W/S walk to edge · Drag to look down`;
      bar.innerHTML = `
        <div class="vk-dive-levels">
          ${this.platforms.map((p, i) => `
            <button type="button" class="vk-dive-pill ${i === this.platformIdx ? 'active' : ''}" data-plat="${i}">${p.label}</button>
          `).join('')}
        </div>
        <button type="button" class="vk-dive-act primary" data-act="swan">Space · Swan Dive</button>
        <button type="button" class="vk-dive-act cannon" data-act="cannonball">F · Cannonball!</button>
        <button type="button" class="vk-dive-act" data-act="flip">R · Double Flip</button>
        <button type="button" class="vk-dive-act" data-act="exit">Esc · Down</button>
      `;
    } else if (this.state === 'swimming') {
      this.dockEl.classList.add('open');
      hint.textContent = 'Swimming in the MDC Aquatic Center Diving Well · WASD to swim';
      bar.innerHTML = `
        <button type="button" class="vk-dive-act primary" data-act="reclimb">R · Back to ${this.platforms[this.platformIdx].label} Dive</button>
        <button type="button" class="vk-dive-act" data-act="exit">E · Climb Out to Deck</button>
      `;
    } else {
      this.dockEl.classList.remove('open');
      return;
    }

    bar.querySelectorAll('[data-plat]').forEach((b) => {
      b.onclick = () => this.selectPlatform(Number(b.dataset.plat));
    });
    bar.querySelectorAll('[data-act]').forEach((b) => {
      b.onclick = () => {
        const a = b.dataset.act;
        if (a === 'swan' || a === 'cannonball' || a === 'flip') this.launchDive(a);
        else if (a === 'reclimb') this.enterTower(this.platformIdx);
        else if (a === 'exit') this.exitToDeck();
      };
    });
  }

  offer(targets, playerPos) {
    if (this.state !== 'idle') return;
    if (this.game.player.activeVehicle || this.game.player.seatedBench || this.game.player.interiors?.active) return;
    const distBase = Math.hypot(playerPos.x - this.climbBasePos.x, playerPos.z - this.climbBasePos.z);
    const distWell = Math.hypot(playerPos.x - this.well.x, playerPos.z - (this.well.z + this.well.d * 0.5 + 1.2));
    if (distBase < 5.2 || distWell < 6.5) {
      targets.push({
        id: 'diving_tower',
        kind: 'diving_tower',
        label: 'Climb Olympic Diving Tower (10m)',
        mobileLabel: '10M DIVE',
        priority: 45,
      });
    }
  }

  enterTower(platIdx = 3) {
    const p = this.game.player;
    this.game._clearAllInputs();
    this.platformIdx = Math.max(0, Math.min(this.platforms.length - 1, platIdx));
    this.state = 'platform';
    this.walkAlong = 0.78;
    const plat = this.platforms[this.platformIdx];
    const pz = THREE.MathUtils.lerp(plat.zBack - 0.35, plat.zTip + 0.32, this.walkAlong);
    p.pos.set(plat.x, plat.height + 0.02, pz);
    p.heading = Math.PI; // Facing NORTH (-Z) over the diving well!
    p.camYaw = Math.PI;
    p.camPitch = 0.34; // Looking gently downward over the pool edge for thrilling 10m perspective!
    p.speed = 0;
    p.avatar.visible = true;
    p.avatar.position.copy(p.pos);
    p.avatar.rotation.set(0, Math.PI, 0);
    this._renderDock();
    this.game.showLocationNotice(true);
  }

  selectPlatform(idx) {
    if (this.state !== 'platform') return;
    this.enterTower(idx);
  }

  launchDive(style = 'swan') {
    if (this.state !== 'platform') return;
    const p = this.game.player;
    const plat = this.platforms[this.platformIdx];
    this.diveStyle = style;
    this.state = 'diving';
    this.diveTime = 0;
    this.submergedTimer = 0;
    // Start right near the platform tip so player cleanly clears the cantilevered concrete!
    const tipZ = plat.zTip + 0.12;
    this.divePos.set(plat.x, plat.height + 0.08, tipZ);
    const upPop = plat.isSpringboard ? 4.4 : (style === 'flip' ? 3.5 : 2.9);
    const fwdSpeed = plat.height >= 10 ? 3.3 : 3.0;
    this.diveVel.set(0, upPop, -fwdSpeed);
    if (plat.isSpringboard) {
      this.boardFlex = -0.18;
      this.boardFlexVel = 2.6;
    }
    this.dockEl.classList.remove('open');
    p.avatar.visible = true;
  }

  exitToDeck() {
    const p = this.game.player;
    this.state = 'idle';
    this.dockEl.classList.remove('open');
    p.pos.copy(this.deckExitPos);
    p.velY = 0;
    p.speed = 0;
    p.onGround = true;
    p.heading = Math.PI;
    p.camYaw = Math.PI;
    p.camPitch = 0.14;
    p.avatar.position.copy(p.pos);
    p.avatar.rotation.set(0, p.heading, 0);
    p.avatar.visible = p.cameraMode !== 'first';
    this.game._clearAllInputs();
  }

  handleKeyDown(e) {
    if (this.state === 'idle') return false;
    if (e.code === 'Escape') {
      e.preventDefault();
      this.exitToDeck();
      return true;
    }
    if (this.state === 'platform') {
      if (e.code === 'Space') { e.preventDefault(); this.launchDive('swan'); return true; }
      if (e.code === 'KeyF') { e.preventDefault(); this.launchDive('cannonball'); return true; }
      if (e.code === 'KeyR') { e.preventDefault(); this.launchDive('flip'); return true; }
      if (e.code === 'Digit1') { this.selectPlatform(0); return true; }
      if (e.code === 'Digit2') { this.selectPlatform(1); return true; }
      if (e.code === 'Digit3') { this.selectPlatform(2); return true; }
      if (e.code === 'Digit4') { this.selectPlatform(3); return true; }
      return false;
    }
    if (this.state === 'swimming') {
      if (e.code === 'KeyE' || e.code === 'Space') { e.preventDefault(); this.exitToDeck(); return true; }
      if (e.code === 'KeyR') { e.preventDefault(); this.enterTower(this.platformIdx); return true; }
      return false;
    }
    return this.state === 'diving';
  }

  update(dt, elapsed) {
    // 1. Always animate subtle Olympic diving-well surface bubbler + active splash particles & foam rings!
    for (const b of this.bubblerDots) {
      const pulse = (Math.sin(elapsed * 5.2 + b.phase) + 1) * 0.5;
      b.mesh.scale.setScalar(0.55 + pulse * 0.75);
      b.mesh.material.opacity = 0.25 + pulse * 0.42;
    }
    if (this.springboardPivot && (Math.abs(this.boardFlex) > 0.0005 || Math.abs(this.boardFlexVel) > 0.0005)) {
      const acc = -95 * this.boardFlex - 6.5 * this.boardFlexVel;
      this.boardFlexVel += acc * dt;
      this.boardFlex += this.boardFlexVel * dt;
      this.springboardPivot.rotation.x = this.boardFlex;
    }
    for (const d of this.splashDrops) {
      if (d.life <= 0) continue;
      d.life -= dt;
      if (d.life <= 0 || d.mesh.position.y < WATER_Y - 0.15) {
        d.life = 0;
        d.mesh.visible = false;
        continue;
      }
      d.vel.y -= 13.5 * dt;
      d.mesh.position.addScaledVector(d.vel, dt);
      d.mesh.material.opacity = Math.min(0.9, (d.life / d.maxLife) * 1.2);
    }
    for (const r of this.rippleRings) {
      if (r.life <= 0) continue;
      r.life -= dt;
      if (r.life <= 0) {
        r.life = 0;
        r.mesh.visible = false;
        continue;
      }
      const prog = 1 - r.life / r.maxLife;
      r.mesh.scale.setScalar(0.5 + prog * r.maxScale);
      r.mesh.material.opacity = (1 - prog) * 0.58;
    }

    if (this.state === 'idle') return;

    const p = this.game.player;
    const cam = p.camera;

    // 2. Standing & walking on the chosen Olympic diving platform (3M / 5M / 7.5M / 10M)
    if (this.state === 'platform') {
      const plat = this.platforms[this.platformIdx];
      const fwd = (p.keys.has('KeyW') || p.keys.has('ArrowUp') ? 1 : 0) - (p.keys.has('KeyS') || p.keys.has('ArrowDown') ? 1 : 0) + p.touchMove.y;
      if (Math.abs(fwd) > 0.05) {
        this.walkAlong = THREE.MathUtils.clamp(this.walkAlong + fwd * dt * 0.55, 0.12, 0.96);
        if (plat.isSpringboard) {
          this.boardFlex = -0.025 * this.walkAlong - Math.abs(Math.sin(elapsed * 9)) * 0.014;
          this.springboardPivot.rotation.x = this.boardFlex;
        }
      }
      const pz = THREE.MathUtils.lerp(plat.zBack - 0.35, plat.zTip + 0.25, this.walkAlong);
      p.pos.set(plat.x, plat.height + 0.02, pz);
      p.avatar.visible = true;
      p.avatar.position.copy(p.pos);
      p.avatar.rotation.set(0, Math.PI, 0);
      if (p.skinnedAvatar) {
        p.skinnedAvatar.controller.play(Math.abs(fwd) > 0.05 ? 'walk' : 'idle', { fadeDuration: 0.2 });
        p.skinnedAvatar.controller.update(dt, 4.0);
      }

      // Thrilling high-dive camera behind & slightly above the diver, looking down over the pool!
      const dist = 4.6;
      const pitch = THREE.MathUtils.clamp(p.camPitch, 0.05, 1.15);
      const horiz = Math.cos(pitch) * dist;
      const vert = Math.sin(pitch) * dist;
      const targetCam = new THREE.Vector3(
        p.pos.x - Math.sin(p.camYaw) * horiz,
        p.pos.y + 1.55 + vert,
        p.pos.z - Math.cos(p.camYaw) * horiz
      );
      cam.position.lerp(targetCam, Math.min(1, dt * 8));
      cam.lookAt(
        p.pos.x + Math.sin(p.camYaw) * 2.2,
        p.pos.y + 1.15 - Math.sin(pitch) * 1.4,
        p.pos.z + Math.cos(p.camYaw) * 2.2
      );
      return;
    }

    // 3. Parabolic Olympic Dive Descent + Water Plunge + Splash!
    if (this.state === 'diving') {
      this.diveTime += dt;
      if (this.submergedTimer > 0) {
        this.submergedTimer -= dt;
        // Buoyant rise back up to swimming surface!
        const targetY = WATER_Y - 0.92;
        this.divePos.y = THREE.MathUtils.lerp(this.divePos.y, targetY, Math.min(1, dt * 5.2));
        this.divePos.z += this.diveVel.z * dt * 0.25;
        p.pos.copy(this.divePos);
        p.avatar.position.copy(this.divePos);
        p.avatar.rotation.x *= Math.exp(-dt * 8);
        if (this.submergedTimer <= 0) {
          this.state = 'swimming';
          this.swimYaw = Math.PI;
          p.camYaw = Math.PI;
          p.camPitch = 0.22;
          p.avatar.rotation.set(0, this.swimYaw, 0);
          this._renderDock();
        }
      } else {
        this.diveVel.y -= 9.8 * dt;
        this.divePos.addScaledVector(this.diveVel, dt);
        p.pos.copy(this.divePos);
        p.avatar.position.copy(this.divePos);

        // Expressive dive posture by style!
        if (this.diveStyle === 'swan') {
          const pitchDive = Math.min(Math.PI * 0.88, this.diveTime * 2.15);
          p.avatar.rotation.set(pitchDive, Math.PI, 0);
        } else if (this.diveStyle === 'cannonball') {
          p.avatar.rotation.set(this.diveTime * 5.4, Math.PI, 0);
        } else {
          // Double forward somersault!
          p.avatar.rotation.set(this.diveTime * 9.2, Math.PI, 0);
        }

        // Splashdown into the turquoise deep well!
        if (this.divePos.y <= WATER_Y + 0.05) {
          const plat = this.platforms[this.platformIdx];
          const heightFactor = plat.height / 10.0;
          const stylePower = this.diveStyle === 'cannonball' ? 1.55 : this.diveStyle === 'flip' ? 0.95 : 0.72;
          const power = (0.65 + heightFactor * 0.7) * stylePower;
          this._spawnSplash(this.divePos.x, this.divePos.z, power);
          this.game.audio?.playWaterSplash?.(power);
          this._showJudgeScores(plat, this.diveStyle);
          this.divePos.y = WATER_Y - 1.15;
          this.submergedTimer = 0.55;
        }
      }

      // Dynamic side-angle broadcast camera tracking the diver cleanly down into the splash!
      const trackCam = new THREE.Vector3(
        this.divePos.x + 5.8,
        Math.max(2.2, this.divePos.y + 2.4),
        this.divePos.z + 4.4
      );
      cam.position.lerp(trackCam, Math.min(1, dt * 7));
      cam.lookAt(this.divePos.x, Math.max(WATER_Y, this.divePos.y + 0.5), this.divePos.z);
      return;
    }

    // 4. Swimming freely in the turquoise Aquatic Diving Well!
    if (this.state === 'swimming') {
      const fwd = (p.keys.has('KeyW') || p.keys.has('ArrowUp') ? 1 : 0) - (p.keys.has('KeyS') || p.keys.has('ArrowDown') ? 1 : 0) + p.touchMove.y;
      const right = (p.keys.has('KeyD') || p.keys.has('ArrowRight') ? 1 : 0) - (p.keys.has('KeyA') || p.keys.has('ArrowLeft') ? 1 : 0) + p.touchMove.x;
      const moving = Math.hypot(fwd, right) > 0.08;
      if (moving) {
        const moveAng = p.camYaw + Math.atan2(-right, fwd);
        const swimSpd = 2.6;
        const nx = p.pos.x + Math.sin(moveAng) * swimSpd * dt;
        const nz = p.pos.z + Math.cos(moveAng) * swimSpd * dt;
        const pad = 0.95;
        p.pos.x = THREE.MathUtils.clamp(nx, this.well.x - this.well.w * 0.5 + pad, this.well.x + this.well.w * 0.5 - pad);
        p.pos.z = THREE.MathUtils.clamp(nz, this.well.z - this.well.d * 0.5 + pad, this.well.z + this.well.d * 0.5 - pad);
        let diff = moveAng - this.swimYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.swimYaw += diff * Math.min(1, dt * 8);
        this.swimRippleTimer -= dt;
        if (this.swimRippleTimer <= 0) {
          this.swimRippleTimer = 0.32;
          this._spawnSwimRipple(p.pos.x, p.pos.z);
        }
      }
      // Buoyant chest-deep bobbing in the turquoise water
      const bob = Math.sin(elapsed * 3.1) * 0.055;
      p.pos.y = WATER_Y - 1.12 + bob;
      p.avatar.visible = true;
      p.avatar.position.copy(p.pos);
      p.avatar.rotation.set(moving ? 0.35 : 0.06, this.swimYaw, Math.sin(elapsed * 4.5) * (moving ? 0.14 : 0.03));
      if (p.skinnedAvatar) {
        p.skinnedAvatar.controller.play(moving ? 'walk' : 'idle', { fadeDuration: 0.25 });
        p.skinnedAvatar.controller.update(dt, 3.0);
      }

      const dist = 5.2;
      const pitch = THREE.MathUtils.clamp(p.camPitch, 0.12, 0.95);
      const horiz = Math.cos(pitch) * dist;
      const vert = Math.sin(pitch) * dist;
      const swimCam = new THREE.Vector3(
        p.pos.x - Math.sin(p.camYaw) * horiz,
        Math.max(1.4, WATER_Y + 0.9 + vert),
        p.pos.z - Math.cos(p.camYaw) * horiz
      );
      cam.position.lerp(swimCam, Math.min(1, dt * 8));
      cam.lookAt(p.pos.x, WATER_Y + 0.35, p.pos.z);
    }
  }
}
