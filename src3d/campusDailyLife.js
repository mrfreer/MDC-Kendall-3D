// Dynamic Living Campus Daily Happenings — MDC Kendall Campus (1:1 True Scale)
// Makes every visit across the full 1 km campus feel fresh, authentic, and worth exploring:
// 1. Dynamic "The Reporter" student newspaper stands (front page reflects today's roll!)
// 2. 3-4 Rotating Student Club pop-up tables (out of 12 authentic MDC Kendall clubs)
// 3. Occasional Student Life Free Food Giveaways (pizza, pastelitos, shaved ice, empanadas)
// 4. Rare Miami-Dade Early Voting at Building M (trilingual signs, line, mock ballot + sticker!)
// 5. Occasional Far-Campus Micro-Scenes: Building M Music Practice, Building 3 Solar Telescope,
//    and North Athletic Complex Tennis Rally & Baseball Practice!
import * as THREE from 'three';
import {
  BUILDINGS, PLAZAS, ATHLETIC_FIELDS, rectTo3D, to3D, to2D,
  registerPropBox3D, registerPropCircle3D, registerSlab3D,
} from './campusData.js';
import { buildCharacterMesh } from './playerAndVehicles.js';
import { campusCharacters } from './campusCharacters.js';
import { createSignTexture } from './textures.js';

const VOTED_STORAGE_KEY = 'mdc3d_voted_sticker_v1';

const CLUB_POOL = [
  {
    id: 'shark_tech', name: 'Shark Tech & CS Club', short: 'SHARK TECH', color: 0x0284c7, bg: '#0c4a6e',
    pitch: 'Building apps, AI tools, and games in Building 6! Stop by our Friday hackathon — free stickers and cafecito.',
    prop: 'laptop',
  },
  {
    id: 'anime_gaming', name: 'MDC Anime & Gaming', short: 'ANIME & GAMING', color: 0x9333ea, bg: '#581c87',
    pitch: 'Super Smash Bros. bracket starts at 3 PM in Student Life! Bring your own controller or borrow one of ours.',
    prop: 'poster',
  },
  {
    id: 'salsa_bachata', name: 'Salsa & Bachata Club', short: 'SALSA CLUB', color: 0xe11d48, bg: '#881337',
    pitch: 'Free beginner salsa & bachata footwork workshop this Thursday — two left feet 100% welcome!',
    prop: 'speaker',
  },
  {
    id: 'pine_rockland', name: 'Pine Rockland Eco Club', short: 'ECO CLUB', color: 0x16a34a, bg: '#14532d',
    pitch: 'Join our native plant restoration walk out by the Environmental Center! We protect endangered Pine Rockland habitat.',
    prop: 'plant',
  },
  {
    id: 'film_photo', name: 'Kendall Film & Photo', short: 'FILM & PHOTO', color: 0x334155, bg: '#1e293b',
    pitch: 'Golden hour campus photo walk meets at Fred Shaw Plaza at 5:15! Bring a DSLR, film camera, or just your phone.',
    prop: 'camera',
  },
  {
    id: 'chess', name: 'MDC Chess Club', short: 'CHESS CLUB', color: 0xb45309, bg: '#78350f',
    pitch: 'Five-minute blitz games right here at the table! Beat our club president and get your name on the board.',
    prop: 'chess',
  },
  {
    id: 'model_un', name: 'Model UN & Debate', short: 'MODEL UN', color: 0x1d4ed8, bg: '#1e3a8a',
    pitch: 'Sharpen your public speaking and travel to conferences — plus we debate Lot 2 parking using parliamentary procedure.',
    prop: 'flyers',
  },
  {
    id: 'pre_med', name: 'Pre-Med & Nursing Assoc.', short: 'PRE-MED MDC', color: 0x0d9488, bg: '#134e4a',
    pitch: 'Free Anatomy & Physiology study packets and MCAT prep sessions every Wednesday in Building 3!',
    prop: 'flyers',
  },
  {
    id: 'arch_studio', name: 'Architecture Collective', short: 'ARCH STUDIO', color: 0x475569, bg: '#334155',
    pitch: 'Sketching Hilario Candela\'s 1967 waffle slabs and courtyard concrete! Come tour our scale models in Building 6.',
    prop: 'model',
  },
  {
    id: 'miambiance', name: 'Miambiance Literary Mag', short: 'MIAMBIANCE', color: 0xdb2777, bg: '#831843',
    pitch: 'Kendall\'s award-winning student art & literary magazine is open for submissions — poetry, prose, and photography!',
    prop: 'flyers',
  },
  {
    id: 'robotics', name: 'Robotics & Drone Lab', short: 'ROBOTICS LAB', color: 0x0ea5e9, bg: '#075985',
    pitch: 'We 3D-print parts and test autonomous rovers in the Building N Makerspace — come see our prototype!',
    prop: 'drone',
  },
  {
    id: 'entrepreneur', name: 'Entrepreneurship Sharks', short: 'SHARK STARTUPS', color: 0xd97706, bg: '#78350f',
    pitch: 'Got a Miami side-hustle or app idea? Pitch it at our 60-second Shark Tank night next Tuesday!',
    prop: 'laptop',
  },
];

const GIVEAWAY_MENU = [
  {
    id: 'pizza',
    title: 'Free Pizza Slices',
    banner: 'FREE PIZZA',
    sub: 'STUDENT LIFE · SHOW SHARKCARD',
    accent: '#fde047',
    bg: '#b91c1c',
    snackMsg: 'You grabbed a hot pepperoni slice with your SharkCard! Three students immediately asked where the line ends.',
    prop: 'pizza',
  },
  {
    id: 'pastelitos',
    title: 'Free Pastelitos & Cafecito',
    banner: 'FREE PASTELITOS',
    sub: 'GUAVA & CHEESE · WHILE THEY LAST!',
    accent: '#fef08a',
    bg: '#9a3412',
    snackMsg: 'Warm flaky guava-and-cheese pastelito + tiny cafecito cup secured! Peak Kendall Campus morning.',
    prop: 'pastelitos',
  },
  {
    id: 'shaved_ice',
    title: 'Free Shaved Ice Cups',
    banner: 'FREE SHAVED ICE',
    sub: 'BEAT THE KENDALL HEAT · STUDENT LIFE',
    accent: '#a5f3fc',
    bg: '#0369a1',
    snackMsg: 'Mango-passionfruit shaved ice cup! Instant ten-degree drop in the Miami sun.',
    prop: 'shaved_ice',
  },
  {
    id: 'empanadas',
    title: 'Free Empanadas',
    banner: 'FREE EMPANADAS',
    sub: 'STUDENT GOVERNMENT · BUILDING QUAD',
    accent: '#fde68a',
    bg: '#166534',
    snackMsg: 'Fresh golden beef & spinach empanada right out of the foil warmer — worth every step!',
    prop: 'empanadas',
  },
];

// Random evening classes (2-3 active each visit — authentic quiet post-Covid night-class Kendall!)
const NIGHT_CLASS_POOL = [
  { id: 'night_cop2800', code: 'COP 2800', title: 'Evening Java Programming', prof: 'Prof. Freer', bldg: '6', room: 'Building 6 · Rm 6214', time: '6:30 – 9:15 PM' },
  { id: 'night_enc1101', code: 'ENC 1101', title: 'Evening English Composition', prof: 'Prof. Morales', bldg: '2', room: 'Building 2 · Rm 2208', time: '6:00 – 8:40 PM' },
  { id: 'night_phi2010', code: 'PHI 2010', title: 'Intro to Philosophy', prof: 'Prof. Kim', bldg: 'M', room: 'Building M · Arts Wing', time: '7:00 – 9:30 PM' },
  { id: 'night_mac1105', code: 'MAC 1105', title: 'College Algebra', prof: 'Prof. Delgado', bldg: '3', room: 'Building 3 · Rm 3112', time: '6:15 – 8:55 PM' },
  { id: 'night_bul2241', code: 'BUL 2241', title: 'Business Law', prof: 'Prof. Castellanos', bldg: 'R', room: 'Building R · Rm R404', time: '6:30 – 9:10 PM' },
  { id: 'night_acg2021', code: 'ACG 2021', title: 'Financial Accounting', prof: 'Prof. Reyes', bldg: '8', room: 'Building 8 · Rm 8204', time: '6:00 – 8:40 PM' },
];

function shufflePick(arr, n) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, n);
}

function fp(code, idx = 0) {
  const b = BUILDINGS.find((x) => x.code === code);
  return b ? rectTo3D(b.parts[idx]) : { x: 0, z: 0, w: 20, d: 20 };
}

function makeCanvasTex(w, h, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class CampusDailyLife {
  constructor(scene, audioEngine, { isMobile = false } = {}) {
    this.scene = scene;
    this.audio = audioEngine;
    this.isMobile = isMobile;
    this.root = new THREE.Group();
    this.root.name = 'CampusDailyLife';
    this.scene.add(this.root);
    this.nightRoot = new THREE.Group();
    this.nightRoot.name = 'CampusNightClasses';
    this.nightRoot.visible = false;
    this.scene.add(this.nightRoot);

    this.interactables = [];
    this.animators = [];
    this.people = [];
    this.daytimeChildren = [];
    this.nightGlowLights = [];
    this.nightGlowMats = [];
    this.liveEventRoot = new THREE.Group();
    this.liveEventRoot.name = 'CampusLiveEvents';
    this.root.add(this.liveEventRoot);
    this.liveFeed = null;
    this.isNightQuiet = false;
    this.musicAnchor = null;
    this.musicChordTimer = 1.4;
    this.musicChordIdx = 0;
    this.hasVoted = this._loadVoted();

    this.today = {
      clubs: [],
      foodGiveaway: null,
      earlyVoting: false,
      musicPractice: false,
      solarTelescope: false,
      athleticGames: null, // 'tennis' | 'baseball' | 'both' | null
      nightClasses: [],
    };

    this._rollAndBuild();
  }

  _loadVoted() {
    try { return localStorage.getItem(VOTED_STORAGE_KEY) === '1'; } catch { return false; }
  }

  markVoted() {
    this.hasVoted = true;
    try { localStorage.setItem(VOTED_STORAGE_KEY, '1'); } catch {}
  }

  _parseForcedFlags() {
    if (typeof window === 'undefined') return null;
    const raw = new URLSearchParams(window.location.search).get('daily');
    if (!raw) return null;
    if (raw === 'all') {
      return { clubs: true, food: true, voting: true, music: true, telescope: true, tennis: true, baseball: true };
    }
    const set = new Set(raw.split(',').map((s) => s.trim().toLowerCase()));
    return {
      clubs: set.has('clubs') || set.has('all'),
      food: set.has('food'),
      voting: set.has('voting'),
      music: set.has('music'),
      telescope: set.has('telescope'),
      tennis: set.has('tennis'),
      baseball: set.has('baseball'),
    };
  }

  _rollAndBuild() {
    const forced = this._parseForcedFlags();

    // 1. Always build 5 dynamic "The Reporter" student newspaper stands, 2 Campus Café Counters, & 6 Scenic Benches (available day & night)!
    this._buildReporterStands();
    this._buildCafeCountersAndScenicBenches();
    const afterPersistentIdx = this.root.children.length;

    // 2. Roll 3-4 rotating Student Club pop-up booths across the 1 km campus (different every visit!)
    const clubCount = forced?.clubs ? 4 : (3 + (Math.random() < 0.5 ? 1 : 0));
    this.today.clubs = shufflePick(CLUB_POOL, clubCount);
    this._buildClubPopups(this.today.clubs);

    // 3. Occasional Student Life Free Food Giveaway (~48% of visits!)
    if (forced ? forced.food : Math.random() < 0.48) {
      this.today.foodGiveaway = GIVEAWAY_MENU[Math.floor(Math.random() * GIVEAWAY_MENU.length)];
      this._buildFreeFoodGiveaway(this.today.foodGiveaway);
    }

    // 4. Rare Early Voting / Election Day near Building M (~28% of visits!)
    if (forced ? forced.voting : Math.random() < 0.28) {
      this.today.earlyVoting = true;
      this._buildBuildingMVoting();
    }

    // 5. Occasional Building M Performing Arts outdoor music practice (~36% of visits!)
    if (forced ? forced.music : Math.random() < 0.36) {
      this.today.musicPractice = true;
      this._buildBuildingMMusicPractice();
    }

    // 6. Rare aspirational Solar Telescope on Building 3 terrace/lawn (~24% of visits!)
    if (forced ? forced.telescope : Math.random() < 0.24) {
      this.today.solarTelescope = true;
      this._buildBuilding3Telescope();
    }

    // 7. Occasional North Athletic Complex Tennis Rally & Baseball Practice (~50% of visits!)
    const doTennis = forced ? forced.tennis : Math.random() < 0.44;
    const doBaseball = forced ? forced.baseball : Math.random() < 0.34;
    if (doTennis) this._buildTennisRally();
    if (doBaseball) this._buildBaseballPractice();
    this.today.athleticGames = doTennis && doBaseball ? 'both' : doTennis ? 'tennis' : doBaseball ? 'baseball' : null;

    // Record all daytime-only pop-ups so they cleanly pack up after sunset!
    this.daytimeChildren = this.root.children.slice(afterPersistentIdx);

    // 8. Roll 2-3 Random Active Night Classes (illuminated doorway glow & evening plaques after dusk!)
    const nightCount = 2 + (Math.random() < 0.55 ? 1 : 0);
    this.today.nightClasses = shufflePick(NIGHT_CLASS_POOL, nightCount);
    this._buildNightClassBeacons(this.today.nightClasses);
  }

  _buildNightClassBeacons(classes) {
    const b2 = fp('2'), b3 = fp('3', 1), b6 = fp('6'), b8 = fp('8'), bM = fp('M', 0), bR = fp('R');
    const anchors = {
      '2': { x: b2.x, z: b2.z - b2.d * 0.5 - 1.6, yaw: Math.PI },
      '3': { x: b3.x, z: b3.z + b3.d * 0.5 + 1.8, yaw: 0 },
      '6': { x: b6.x, z: b6.z + b6.d * 0.5 + 1.8, yaw: 0 },
      '8': { x: b8.x, z: b8.z + b8.d * 0.5 + 1.8, yaw: 0 },
      'M': { x: bM.x + 1.65, z: bM.z + bM.d * 0.5 - 27.6, yaw: 0 },
      'R': { x: bR.x, z: bR.z + bR.d * 0.5 + 1.8, yaw: 0 },
    };
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.4 });
    for (const nc of classes) {
      const a = anchors[nc.bldg];
      if (!a) continue;
      // Sleek illuminated evening class placard standing beside the lit entrance
      const signTex = makeCanvasTex(384, 256, (c, w, h) => {
        c.fillStyle = '#0d223b'; c.fillRect(0, 0, w, h);
        c.strokeStyle = '#fbbf24'; c.lineWidth = 8; c.strokeRect(8, 8, w - 16, h - 16);
        c.fillStyle = '#fbbf24'; c.font = '900 24px Arial'; c.textAlign = 'center';
        c.fillText('EVENING CLASS IN SESSION', w / 2, 50);
        c.fillStyle = '#ffffff'; c.font = '900 42px Arial';
        c.fillText(nc.code, w / 2, 108);
        c.fillStyle = '#e2e8f0'; c.font = 'bold 24px Arial';
        c.fillText(nc.title, w / 2, 148, w - 40);
        c.fillStyle = '#7dd3fc'; c.font = 'bold 21px Arial';
        c.fillText(`${nc.prof}  •  ${nc.time}`, w / 2, 194, w - 40);
        c.fillStyle = '#94a3b8'; c.font = '18px Arial';
        c.fillText(nc.room, w / 2, 228, w - 40);
      });
      const signMat = new THREE.MeshStandardMaterial({
        map: signTex,
        emissiveMap: signTex,
        emissive: new THREE.Color(0xfff1cc),
        emissiveIntensity: 0.42,
        roughness: 0.45,
      });
      this.nightGlowMats.push(signMat);
      const sx = a.x + Math.cos(a.yaw) * 2.9;
      const sz = a.z - Math.sin(a.yaw) * 2.9;
      const stand = new THREE.Group();
      stand.position.set(sx, 0.14, sz);
      stand.rotation.y = a.yaw + (a.yaw === 0 ? -0.18 : 0.18);
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.68, 0.08), [frameMat, frameMat, frameMat, frameMat, signMat, signMat]);
      board.position.y = 0.88;
      const legL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.95, 0.06), frameMat);
      legL.position.set(-0.38, 0.46, 0);
      const legR = legL.clone();
      legR.position.x = 0.38;
      stand.add(board, legL, legR);
      this.nightRoot.add(stand);

      // Warm golden evening doorway light pool spilling out of the active night-class entrance!
      if (!this.isMobile) {
        const pt = new THREE.PointLight(0xffd28a, 0, 18, 1.8);
        pt.position.set(a.x, 3.6, a.z);
        this.nightRoot.add(pt);
        this.nightGlowLights.push(pt);
      }
    }
    // Warm architectural beacon light under Fred Shaw Plaza Pavilion after dusk
    if (!this.isMobile) {
      const plazaPt = new THREE.PointLight(0xffe0a8, 0, 28, 1.6);
      plazaPt.position.set(fp('9').x - 24, 4.4, fp('9').z + 16);
      this.nightRoot.add(plazaPt);
      this.nightGlowLights.push(plazaPt);
    }
  }

  _spawnPerson(x, z, yaw, { shirt = 0x1d4ed8, skin = 0xdca77e, hair = 0x1f1a17, pants = 0x1e293b, seated = false, clip = 'idle' } = {}) {
    const mesh = buildCharacterMesh({
      shirtColor: shirt, skinColor: skin, hairColor: hair, pantsColor: pants,
      backpackColor: 0x1e293b,
    });
    mesh.position.set(x, 0.12, z);
    mesh.rotation.y = yaw;
    this.root.add(mesh);
    const rec = { x, z, yaw, shirt, hair, seated, clip, mesh, skinned: null, phase: this.people.length * 1.13 };
    this.people.push(rec);
    return rec;
  }

  upgradeToRealisticPeople() {
    if (!campusCharacters.ready) return;
    for (const p of this.people) {
      if (p.skinned) continue;
      const sk = campusCharacters.createCharacter({
        archetype: (Math.round(p.phase * 10) % 2 === 0) ? 'female' : 'male',
        shirtColor: p.shirt,
        hairColor: p.hair,
        backpackColor: 0x1e293b,
        withBackpack: !p.seated,
        heightScale: 0.94 + (p.phase % 0.11),
        phaseOffset: p.phase % 1,
        defaultAnim: p.seated ? 'sit_idle' : (p.clip || 'idle'),
      });
      if (!sk) continue;
      this.root.remove(p.mesh);
      sk.group.position.set(p.x, 0.12, p.z);
      sk.group.rotation.y = p.yaw;
      sk.group.traverse((o) => { if (o.isMesh) o.castShadow = false; });
      this.root.add(sk.group);
      p.mesh = sk.group;
      p.skinned = sk;
    }
  }

  _buildCanopyTent(x, z, w, d, roofHex, bannerTitle, bannerSub, bannerBg, bannerAccent, rotY = 0) {
    const grp = new THREE.Group();
    grp.position.set(x, 0.12, z);
    grp.rotation.y = rotY;
    const poleMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.5, roughness: 0.35 });
    const roofMat = new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.72, side: THREE.DoubleSide });
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.55, 6), poleMat);
        leg.position.set(sx * (w * 0.46), 1.28, sz * (d * 0.46));
        grp.add(leg);
      }
    }
    const peak = new THREE.Mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.72, 1.05, 4), roofMat);
    peak.rotation.y = Math.PI * 0.25;
    peak.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
    peak.position.y = 3.05;
    peak.castShadow = !this.isMobile;
    grp.add(peak);

    const bTex = createSignTexture(bannerTitle, bannerSub, bannerAccent, bannerBg);
    const banner = new THREE.Mesh(
      new THREE.PlaneGeometry(w * 0.94, 0.62),
      new THREE.MeshBasicMaterial({ map: bTex, side: THREE.DoubleSide })
    );
    banner.position.set(0, 2.34, d * 0.48);
    grp.add(banner);
    this.root.add(grp);
    registerSlab3D(x, z, w, d, 2.34, 3.65, rotY, false);
    return grp;
  }

  // =========================================================================
  // 1. DYNAMIC "THE REPORTER" STUDENT NEWSPAPER STANDS (Buildings 2, 6, 8, M, R)
  // =========================================================================
  _buildReporterStands() {
    const b2 = fp('2'), b6 = fp('6'), b8 = fp('8'), bM = fp('M'), bR = fp('R');
    const spots = [
      { x: b2.x - 16.0, z: b2.z - b2.d * 0.5 - 6.8, yaw: Math.PI, place: 'Building 2 North Plaza' },
      { x: b6.x + 12.0, z: b6.z + b6.d * 0.5 + 3.8, yaw: 0, place: 'Building 6 Walkway' },
      { x: b8.x - 12.5, z: b8.z + b8.d * 0.5 + 3.6, yaw: 0, place: 'Building 8 Bookstore Portico' },
      { x: bM.x - bM.w * 0.5 - 2.6, z: bM.z + bM.d * 0.5 - 32.0, yaw: -Math.PI * 0.5, place: 'Building M (The Reporter HQ)' },
      { x: bR.x - 12.0, z: bR.z + bR.d * 0.5 + 3.6, yaw: 0, place: 'Building R Entrance' },
    ];

    const blueMat = new THREE.MeshStandardMaterial({ color: 0x0e3f9c, roughness: 0.42, metalness: 0.35 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.4 });
    const headerTex = createSignTexture('THE REPORTER', 'MIAMI DADE COLLEGE', '#ffffff', '#0e3f9c');
    const paperTex = createSignTexture('THE REPORTER', 'KENDALL CAMPUS EDITION', '#111827', '#f5f0e4');
    const headerMat = new THREE.MeshBasicMaterial({ map: headerTex });
    const paperMat = new THREE.MeshBasicMaterial({ map: paperTex });

    spots.forEach((sp, i) => {
      const g = new THREE.Group();
      g.position.set(sp.x, 0.12, sp.z);
      g.rotation.y = sp.yaw;

      const base = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, 0.44), darkMat);
      base.position.y = 0.21;
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.72, 0.46), blueMat);
      body.position.y = 0.78;
      body.castShadow = !this.isMobile;
      const roof = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.50), blueMat);
      roof.position.y = 1.16;
      const headSign = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 0.16), headerMat);
      headSign.position.set(0, 1.02, 0.236);
      const windowCover = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.40), paperMat);
      windowCover.position.set(0, 0.69, 0.236);

      g.add(base, body, roof, headSign, windowCover);
      this.root.add(g);
      registerPropBox3D(sp.x, sp.z, 0.64, 0.52, 1.2);

      this.interactables.push({
        id: `reporter_${i}`,
        kind: 'reporter',
        pos: new THREE.Vector3(sp.x, 1.0, sp.z),
        radius: 4.0,
        label: 'Read The Reporter (Campus Newspaper)',
        mobileLabel: '📰 PAPER',
        data: { place: sp.place },
      });
    });
  }

  _buildCafeCountersAndScenicBenches() {
    const b100 = fp('100'), b8 = fp('8'), b9 = fp('9'), b2 = fp('2'), bM = fp('M', 0), bR = fp('R');

    // 1. Physical Cafecito & Coffee Counters (Building 100 Starbucks Patio + Building 8 La Cantina Express!)
    const cafes = [
      {
        id: 'cafe_starbucks_100',
        x: b100.x - b100.w * 0.5 - 2.35,
        z: b100.z - 2.0,
        yaw: -Math.PI * 0.5,
        style: 'starbucks',
        title: 'Starbucks Patio · Building 100',
        drinkLabel: 'Starbucks Iced Latte',
        prompt: '☕ Order Coffee · Building 100 Starbucks',
        mobile: '☕ COFFEE',
        bannerBg: '#14532d',
        bannerAccent: '#bbf7d0',
        bannerTop: 'BUILDING 100 · PATIO',
        bannerMain: 'STARBUCKS COFFEE',
      },
      {
        id: 'cafe_cantina_8',
        x: b8.x - 5.2,
        z: b8.z + b8.d * 0.5 + 2.35,
        yaw: 0,
        style: 'cafecito',
        title: 'La Cantina · Building 8',
        drinkLabel: 'La Cantina Cuban Cafecito',
        prompt: '☕ Order Cafecito · La Cantina (Bldg 8)',
        mobile: '☕ CAFECITO',
        bannerBg: '#7c2d12',
        bannerAccent: '#fde68a',
        bannerTop: 'BUILDING 8 · LA CANTINA',
        bannerMain: 'CUBAN CAFECITO',
      },
    ];

    const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.55 });
    const counterTopMat = new THREE.MeshStandardMaterial({ color: 0xe7dfd1, roughness: 0.6 });
    const cupWhiteMat = new THREE.MeshStandardMaterial({ color: 0xfaf7f2, roughness: 0.45 });

    for (const cf of cafes) {
      const grp = new THREE.Group();
      grp.position.set(cf.x, 0.14, cf.z);
      grp.rotation.y = cf.yaw;

      const tex = makeCanvasTex(384, 224, (c, w, h) => {
        c.fillStyle = cf.bannerBg; c.fillRect(0, 0, w, h);
        c.strokeStyle = cf.bannerAccent; c.lineWidth = 8; c.strokeRect(8, 8, w - 16, h - 16);
        c.fillStyle = cf.bannerAccent; c.font = 'bold 22px Arial'; c.textAlign = 'center';
        c.fillText(cf.bannerTop, w / 2, 54);
        c.fillStyle = '#ffffff'; c.font = '900 38px Arial';
        c.fillText(cf.bannerMain, w / 2, 118, w - 36);
        c.fillStyle = '#e2e8f0'; c.font = 'bold 21px Arial';
        c.fillText('GRAB A CUP FOR YOUR WALK', w / 2, 174, w - 36);
      });
      const frontMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 });
      const base = new THREE.Mesh(
        new THREE.BoxGeometry(1.75, 0.96, 0.72),
        [darkMetal, darkMetal, counterTopMat, darkMetal, frontMat, darkMetal]
      );
      base.position.y = 0.48;
      base.castShadow = !this.isMobile;
      base.receiveShadow = true;
      grp.add(base);

      for (let k = -1; k <= 1; k++) {
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.042, 0.12, 10), cupWhiteMat);
        cup.position.set(k * 0.22, 1.02, 0.08);
        grp.add(cup);
      }
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.28, 10), darkMetal);
      pot.position.set(0.55, 1.1, -0.05);
      grp.add(pot);

      this.root.add(grp);
      registerPropBox3D(cf.x, cf.z, Math.abs(Math.sin(cf.yaw)) > 0.5 ? 0.85 : 1.85, Math.abs(Math.sin(cf.yaw)) > 0.5 ? 1.85 : 0.85, 1.05);
      this.interactables.push({
        id: cf.id,
        kind: 'cafe',
        pos: new THREE.Vector3(cf.x, 0, cf.z),
        radius: 4.4,
        label: cf.prompt,
        mobileLabel: cf.mobile,
        data: { style: cf.style, label: cf.drinkLabel, title: cf.title },
      });
    }

    // 2. Six Additional Scenic Campus Benches (Sit anywhere for a cozy camera drift + cafecito sip!)
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x8f5b34, roughness: 0.78 });
    const ftn3D = to3D(1790, 1080, 0);
    const lake3D = to3D(1725, 1608, 0);
    const benches = [
      {
        id: 'bench_starbucks',
        name: 'Starbucks Courtyard Bench',
        x: b100.x + b100.w * 0.5 + 3.4,
        z: b100.z + 3.2,
        yaw: Math.PI * 0.5,
        caption: '[Warm espresso aroma drifting from Building 100]',
      },
      {
        id: 'bench_fountain',
        name: 'Building 9 Fountain Bench',
        x: ftn3D.x - 7.8,
        z: ftn3D.z + 2.0,
        yaw: Math.PI * 0.45,
        caption: '[Fountain water sparkling east of Building 9]',
      },
      {
        id: 'bench_b2_breezeway',
        name: 'Building 2 Breezeway Bench',
        x: b2.x - b2.w * 0.5 - 6.8,
        z: b2.z + 2.5,
        yaw: -Math.PI * 0.5,
        caption: '[Cool breeze beneath Building 2\'s waffle-slab colonnade]',
      },
      {
        id: 'bench_bldg_m',
        name: 'Building M Piloti Bench',
        x: bM.x + 1.5,
        z: bM.z + bM.d * 0.5 - 17.5,
        yaw: 0,
        caption: '[Afternoon shade under Building M\'s towering pilotis]',
      },
      {
        id: 'bench_bldg_r',
        name: 'Pine Rockland Promenade Bench',
        x: bR.x - 12.5,
        z: bR.z + bR.d * 0.5 + 10.5,
        yaw: -Math.PI * 0.72,
        caption: '[Breeze rustling through the native Miami slash pines]',
      },
      {
        id: 'bench_south_lake',
        name: 'South-East Lake Overlook Bench',
        x: lake3D.x,
        z: lake3D.z,
        yaw: 0,
        caption: '[Muscovy ducks gliding across the South-East Lake]',
      },
    ];

    for (const b of benches) {
      const grp = new THREE.Group();
      for (let i = 0; i < 3; i++) {
        const slat = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.07, 0.18), woodMat);
        slat.position.set(0, 0.48, -0.18 + i * 0.2);
        slat.castShadow = !this.isMobile;
        slat.receiveShadow = true;
        grp.add(slat);
      }
      for (let i = 0; i < 2; i++) {
        const back = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.14, 0.06), woodMat);
        back.position.set(0, 0.78 + i * 0.2, -0.32 - i * 0.03);
        back.rotation.x = -0.16;
        grp.add(back);
      }
      for (const lx of [-0.9, 0.9]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.62), darkMetal);
        leg.position.set(lx, 0.25, 0);
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.54), darkMetal);
        arm.position.set(lx, 0.68, -0.04);
        grp.add(leg, arm);
      }
      const baseY = 0.08;
      grp.position.set(b.x, baseY, b.z);
      grp.rotation.y = b.yaw;
      this.root.add(grp);
      registerPropBox3D(b.x, b.z, Math.abs(Math.sin(b.yaw)) > 0.5 ? 0.9 : 2.25, Math.abs(Math.sin(b.yaw)) > 0.5 ? 2.25 : 0.9, 0.55);

      const exitX = b.x + Math.sin(b.yaw) * 1.45;
      const exitZ = b.z + Math.cos(b.yaw) * 1.45;
      const exit2D = to2D(exitX, exitZ);
      this.interactables.push({
        id: b.id,
        kind: 'bench',
        pos: new THREE.Vector3(b.x, 0, b.z),
        radius: 3.8,
        label: `🪑 Sit · ${b.name}`,
        mobileLabel: '🪑 SIT',
        data: {
          name: b.name,
          caption: b.caption,
          benchInfo: {
            pos3D: new THREE.Vector3(b.x, baseY, b.z),
            seatPos3D: new THREE.Vector3(b.x, baseY + 0.08, b.z),
            exitPos2D: [exit2D.x, exit2D.y],
            facingYaw: b.yaw,
          },
        },
      });
    }
  }

  // =========================================================================
  // 2. ROTATING STUDENT CLUB POP-UP BOOTHS (3-4 Random Clubs Each Visit!)
  // =========================================================================
  _buildClubPopups(clubs) {
    const b2 = fp('2'), b6 = fp('6'), b8 = fp('8'), bR = fp('R');
    const pl = rectTo3D(PLAZAS[0].rect);
    const locations = [
      { x: pl.x - 24.0, z: pl.z + 24.0, yaw: 0.4, place: 'Fred Shaw Plaza West Walk' },
      { x: b6.x - 16.0, z: b6.z + b6.d * 0.5 + 8.5, yaw: 0.15, place: 'Building 6 South Lawn Walk' },
      { x: b8.x + 15.0, z: b8.z + b8.d * 0.5 + 7.5, yaw: -0.2, place: 'Building 8 Courtyard' },
      { x: bR.x + 11.0, z: bR.z + bR.d * 0.5 + 7.2, yaw: -0.15, place: 'Building R Global Business Apron' },
    ];
    const skins = [0xe6bc98, 0xd49b72, 0x9b6642, 0xebd0b8];
    const hairs = [0x1e1b18, 0x3b2314, 0x111827, 0x523926];

    clubs.forEach((club, idx) => {
      const loc = locations[idx % locations.length];
      club.place = loc.place;
      club.worldPos = new THREE.Vector3(loc.x, 0.12, loc.z);

      const g = new THREE.Group();
      g.position.set(loc.x, 0.12, loc.z);
      g.rotation.y = loc.yaw;

      const clothMat = new THREE.MeshStandardMaterial({ color: club.color, roughness: 0.82 });
      const table = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.78, 0.86), clothMat);
      table.position.y = 0.39;
      table.castShadow = !this.isMobile;
      table.receiveShadow = true;
      g.add(table);

      const skirtTex = createSignTexture(club.short, 'MDC KENDALL CLUB', '#ffffff', club.bg);
      const skirt = new THREE.Mesh(
        new THREE.PlaneGeometry(2.26, 0.68),
        new THREE.MeshBasicMaterial({ map: skirtTex })
      );
      skirt.position.set(0, 0.41, 0.436);
      g.add(skirt);

      // Tabletop club-specific visual prop (tri-fold sign + flyers + club item!)
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, 0.62, 0.06),
        new THREE.MeshBasicMaterial({ map: skirtTex })
      );
      board.position.set(0, 1.09, -0.22);
      g.add(board);

      const flyerMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
      for (const fx of [-0.72, 0.72]) {
        const stack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.3), flyerMat);
        stack.position.set(fx, 0.81, 0.12);
        g.add(stack);
      }
      if (club.prop === 'chess') {
        const cb = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.03, 0.46), new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.5 }));
        cb.position.set(0.18, 0.80, 0.15);
        g.add(cb);
      } else if (club.prop === 'laptop' || club.prop === 'drone') {
        const lap = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.04, 0.28), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5, roughness: 0.35 }));
        lap.position.set(-0.22, 0.80, 0.12);
        g.add(lap);
      } else if (club.prop === 'plant') {
        const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.09, 0.22, 8), new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.85 }));
        pot.position.set(0.24, 0.90, 0.12);
        const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.7 }));
        leaf.position.set(0.24, 1.08, 0.12);
        g.add(pot, leaf);
      }

      // Tall club pennant flag beside the table
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 2.75, 6), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.5 }));
      pole.position.set(1.42, 1.38, 0);
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 1.45), new THREE.MeshStandardMaterial({ color: club.color, roughness: 0.65, side: THREE.DoubleSide }));
      flag.position.set(1.76, 1.92, 0);
      g.add(pole, flag);

      this.root.add(g);
      registerPropBox3D(loc.x, loc.z, 2.4, 0.96, 0.84);

      // Animated student club promoter standing cheerfully behind the booth!
      const px = loc.x - Math.sin(loc.yaw) * 0.95;
      const pz = loc.z - Math.cos(loc.yaw) * 0.95;
      this._spawnPerson(px, pz, loc.yaw, {
        shirt: club.color,
        skin: skins[idx % skins.length],
        hair: hairs[idx % hairs.length],
        clip: 'talk',
      });

      this.interactables.push({
        id: `club_${club.id}`,
        kind: 'club',
        pos: new THREE.Vector3(loc.x, 1.2, loc.z),
        radius: 4.5,
        label: `Check out ${club.name}`,
        mobileLabel: `🎪 ${club.short}`,
        data: club,
      });
    });
  }

  // =========================================================================
  // 3. OCCASIONAL STUDENT LIFE FREE FOOD GIVEAWAY (Pizza / Pastelitos / Shaved Ice / Empanadas!)
  // =========================================================================
  _buildFreeFoodGiveaway(menu) {
    const b8 = fp('8'), b2 = fp('2'), bR = fp('R');
    const spots = [
      { x: b8.x - 24.0, z: b8.z + b8.d * 0.5 + 9.5, yaw: 0.25, place: 'outside Building 8 Food Court' },
      { x: b2.x + 28.0, z: b2.z - b2.d * 0.5 - 12.0, yaw: Math.PI - 0.18, place: 'on the east side of Fred Shaw Plaza' },
      { x: bR.x - 22.0, z: bR.z + bR.d * 0.5 + 8.5, yaw: 0.1, place: 'outside Building R' },
    ];
    const loc = spots[Math.floor(Math.random() * spots.length)];
    menu.place = loc.place;
    menu.worldPos = new THREE.Vector3(loc.x, 0.12, loc.z);

    this._buildCanopyTent(loc.x, loc.z, 4.2, 3.2, 0x0e3f9c, menu.banner, menu.sub, menu.bg, menu.accent, loc.yaw);

    const g = new THREE.Group();
    g.position.set(loc.x, 0.12, loc.z);
    g.rotation.y = loc.yaw;

    const tbl = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 0.82, 0.92),
      new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.8 })
    );
    tbl.position.y = 0.41;
    g.add(tbl);

    // Authentic tabletop giveaway stacks (pizza boxes / silver pastelito trays / colorful shaved ice!)
    if (menu.prop === 'pizza') {
      const boxMat = new THREE.MeshStandardMaterial({ color: 0xe7d6bc, roughness: 0.85 });
      for (const bx of [-0.75, 0, 0.75]) {
        for (let st = 0; st < 4; st++) {
          const pb = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.065, 0.52), boxMat);
          pb.position.set(bx, 0.85 + st * 0.068, 0);
          pb.rotation.y = (st % 2) * 0.08;
          g.add(pb);
        }
      }
    } else if (menu.prop === 'shaved_ice') {
      const syrups = [0xef4444, 0xfacc15, 0x06b6d4, 0x22c55e, 0xa855f7];
      syrups.forEach((c, si) => {
        const btl = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.28, 8), new THREE.MeshStandardMaterial({ color: c, roughness: 0.35 }));
        btl.position.set(-0.7 + si * 0.35, 0.96, -0.15);
        g.add(btl);
      });
    } else {
      const trayMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.7, roughness: 0.3 });
      const pastryMat = new THREE.MeshStandardMaterial({ color: 0xc27834, roughness: 0.72 });
      for (const tx of [-0.68, 0.68]) {
        const tray = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.08, 0.56), trayMat);
        tray.position.set(tx, 0.86, 0);
        g.add(tray);
        for (let k = -1; k <= 1; k++) {
          const p = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 0.18), pastryMat);
          p.position.set(tx + k * 0.22, 0.93, 0);
          g.add(p);
        }
      }
    }
    this.root.add(g);
    registerPropBox3D(loc.x, loc.z, 3.2, 1.4, 0.9);

    // Student Life host behind table + a hilarious eager line of 4 students queuing out front!
    const fwdX = Math.sin(loc.yaw), fwdZ = Math.cos(loc.yaw);
    this._spawnPerson(loc.x - fwdX * 0.95, loc.z - fwdZ * 0.95, loc.yaw, { shirt: 0x0e3f9c, clip: 'talk' });
    const lineShirts = [0xf97316, 0x10b981, 0xec4899, 0x6366f1];
    for (let q = 0; q < 4; q++) {
      const dist = 2.1 + q * 1.35;
      const side = (q % 2 ? 0.28 : -0.28);
      const sx = loc.x + fwdX * dist + fwdZ * side;
      const sz = loc.z + fwdZ * dist - fwdX * side;
      this._spawnPerson(sx, sz, loc.yaw + Math.PI, { shirt: lineShirts[q], clip: q === 0 ? 'talk' : 'idle' });
    }

    this.interactables.push({
      id: 'daily_free_food',
      kind: 'food_giveaway',
      pos: new THREE.Vector3(loc.x, 1.2, loc.z),
      radius: 5.0,
      label: `Grab ${menu.title} (MDC ID)`,
      mobileLabel: '🍕 FREE FOOD',
      data: menu,
    });
  }

  // =========================================================================
  // 4. RARE MIAMI-DADE EARLY VOTING NEAR BUILDING M!
  // =========================================================================
  _buildBuildingMVoting() {
    const bM = fp('M');
    // Positioned prominently right beside Building M's west drive & south pilotis entrance!
    const tentX = bM.x - bM.w * 0.5 - 6.8;
    const tentZ = bM.z + bM.d * 0.5 - 12.0;
    this.votingPos = new THREE.Vector3(tentX, 0.12, tentZ);

    this._buildCanopyTent(
      tentX, tentZ, 4.6, 3.6, 0xf8fafc,
      'MIAMI-DADE EARLY VOTING', 'VOTE HERE · VOTE AQUÍ · VOTE ISIT',
      '#1e3a8a', '#fde047', -Math.PI * 0.5
    );

    // Folding check-in table + "I VOTED / YO VOTÉ" sticker bowl + sample ballot stacks
    const tbl = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.82, 2.8),
      new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.78 })
    );
    tbl.position.set(tentX, 0.53, tentZ);
    this.root.add(tbl);
    registerPropBox3D(tentX, tentZ, 1.2, 3.0, 0.9);

    // 5 Authentic Red-White-and-Blue Trilingual "VOTE HERE · VOTE AQUÍ · VOTE ISIT" Yard Signs!
    const signTex = createSignTexture('VOTE HERE', 'VOTE AQUÍ · VOTE ISIT', '#ffffff', '#b91c1c');
    const signMat = new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide });
    const wireMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.35 });
    const signOffsets = [-18, -10, 8, 16, 23];
    for (const dz of signOffsets) {
      const sx = tentX - 3.6;
      const sz = tentZ + dz;
      const sg = new THREE.Group();
      sg.position.set(sx, 0.12, sz);
      sg.rotation.y = -Math.PI * 0.5 + (dz > 0 ? 0.2 : -0.15);
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.68), signMat);
      plate.position.y = 0.76;
      for (const wx of [-0.34, 0.34]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.55, 5), wireMat);
        leg.position.set(wx, 0.28, 0);
        sg.add(leg);
      }
      sg.add(plate);
      this.root.add(sg);
    }

    // Orange "150 FT NO SOLICITATION ZONE" cones framing the entrance walk
    const coneMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.55 });
    for (const [cx, cz] of [[tentX - 2.6, tentZ - 4.2], [tentX - 2.6, tentZ + 4.2], [tentX - 5.2, tentZ + 11.5]]) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.65, 8), coneMat);
      cone.position.set(cx, 0.44, cz);
      this.root.add(cone);
    }

    // Poll worker volunteer + diverse line of 5 Kendall voters chatting patiently!
    this._spawnPerson(tentX + 1.1, tentZ, -Math.PI * 0.5, { shirt: 0x1e3a8a, skin: 0xdca77e, clip: 'talk' });
    const voterSpecs = [
      [tentX - 1.9, tentZ + 0.4, 0x0f766e, 0xc98f65],
      [tentX - 2.4, tentZ + 2.1, 0xbe123c, 0xeac2a2],
      [tentX - 2.1, tentZ + 3.8, 0x4338ca, 0x8a583b],
      [tentX - 2.6, tentZ + 5.5, 0xca8a04, 0xd49b72],
      [tentX - 2.2, tentZ + 7.2, 0x334155, 0xebd0b8],
    ];
    voterSpecs.forEach(([vx, vz, shirt, skin], i) => {
      this._spawnPerson(vx, vz, i === 0 ? Math.PI * 0.5 : Math.PI, { shirt, skin, clip: i % 2 ? 'talk' : 'idle' });
    });

    this.interactables.push({
      id: 'bldgM_early_voting',
      kind: 'voting',
      pos: new THREE.Vector3(tentX - 0.8, 1.2, tentZ),
      radius: 5.5,
      label: this.hasVoted ? 'Visit Building M Early Voting Booth (Voted ✓)' : 'Cast Mock Campus Ballot (Early Voting)',
      mobileLabel: '🗳️ VOTE',
      data: { place: 'Building M West Entrance' },
    });
  }

  // =========================================================================
  // 5. OCCASIONAL BUILDING M PERFORMING ARTS OUTDOOR MUSIC PRACTICE!
  // =========================================================================
  _buildBuildingMMusicPractice() {
    const bM = fp('M');
    const mx = bM.x + 1.2;
    const mz = bM.z + bM.d * 0.5 - 8.5; // Right under Building M's soaring open south pilotis!
    this.musicAnchor = new THREE.Vector3(mx, 0.12, mz);

    const woodMat = new THREE.MeshStandardMaterial({ color: 0x9a5b2c, roughness: 0.62 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });
    const sheetMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 });

    // Music stand with sheet music + wooden cajon drum box + stylized acoustic guitar!
    const standPole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 1.15, 6), darkMat);
    standPole.position.set(mx, 0.7, mz);
    const standTray = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.36, 0.04), darkMat);
    standTray.position.set(mx, 1.25, mz);
    standTray.rotation.x = -0.45;
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.30), sheetMat);
    sheet.position.set(mx, 1.26, mz + 0.025);
    sheet.rotation.x = -0.45;
    const cajon = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.52, 0.36), woodMat);
    cajon.position.set(mx + 1.45, 0.38, mz - 0.5);
    // Open black guitar case on the pavement
    const gCase = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 1.05), darkMat);
    gCase.position.set(mx - 1.55, 0.18, mz + 0.45);
    gCase.rotation.y = 0.4;
    this.root.add(standPole, standTray, sheet, cajon, gCase);
    registerPropCircle3D(mx, mz, 0.45, 1.3);

    // 2 Performing Arts musicians swaying to the groove
    const m1 = this._spawnPerson(mx - 0.85, mz - 0.65, 0.45, { shirt: 0x334155, skin: 0xdca77e, clip: 'talk' });
    const m2 = this._spawnPerson(mx + 1.45, mz - 0.5, -0.55, { shirt: 0x7c2d12, skin: 0x9b6642, seated: true, clip: 'sit_talk' });

    // Acoustic guitar silhouette held by musician 1
    const gtr = new THREE.Group();
    const gBody = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.10, 12), woodMat);
    gBody.rotation.x = Math.PI * 0.5;
    const gNeck = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.52, 0.04), darkMat);
    gNeck.position.set(0.24, 0.22, 0);
    gNeck.rotation.z = -0.78;
    gtr.add(gBody, gNeck);
    gtr.position.set(mx - 0.65, 1.08, mz - 0.42);
    gtr.rotation.y = 0.45;
    this.root.add(gtr);

    this.animators.push((elapsed) => {
      gtr.rotation.z = Math.sin(elapsed * 3.2) * 0.06;
      if (m1.mesh) m1.mesh.rotation.z = Math.sin(elapsed * 2.1) * 0.03;
      if (m2.mesh) m2.mesh.rotation.x = Math.sin(elapsed * 4.2) * 0.035;
    });

    this.interactables.push({
      id: 'bldgM_music_jam',
      kind: 'music',
      pos: new THREE.Vector3(mx, 1.2, mz),
      radius: 5.0,
      label: 'Listen to Building M Music Practice',
      mobileLabel: '🎸 JAM',
      data: { place: 'Building M South Pilotis' },
    });
  }

  // =========================================================================
  // 6. RARE ASPIRATIONAL SOLAR TELESCOPE AT BUILDING 3 (Science & Math!)
  // =========================================================================
  _buildBuilding3Telescope() {
    const b3ew = fp('3', 0), b3ns = fp('3', 1);
    const tx = b3ns.x + b3ns.w * 0.5 + 9.0;
    const tz = b3ew.z + b3ew.d * 0.5 + 16.5; // Right on Building 3's sunlit south apron!
    this.telescopePos = new THREE.Vector3(tx, 0.12, tz);

    const g = new THREE.Group();
    g.position.set(tx, 0.12, tz);

    const legMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.35 });
    const tubeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.2 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.78, roughness: 0.28 });
    const filterMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.9, roughness: 0.1 });

    // Tripod legs
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, 1.48, 6), legMat);
      leg.position.set(Math.cos(a) * 0.34, 0.68, Math.sin(a) * 0.34);
      leg.rotation.z = Math.cos(a) * 0.42;
      leg.rotation.x = -Math.sin(a) * 0.42;
      g.add(leg);
    }
    const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.10, 0.18, 10), brassMat);
    mount.position.y = 1.38;
    g.add(mount);

    // Refracting solar telescope tube aimed skyward with gleaming golden mylar solar filter cap!
    const tubeGrp = new THREE.Group();
    tubeGrp.position.y = 1.48;
    tubeGrp.rotation.set(-0.62, 0.55, 0);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.068, 1.25, 14), tubeMat);
    tube.rotation.x = Math.PI * 0.5;
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.096, 0.096, 0.07, 14), filterMat);
    cap.rotation.x = Math.PI * 0.5;
    cap.position.z = 0.64;
    const eye = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.22, 8), brassMat);
    eye.rotation.x = Math.PI * 0.5;
    eye.position.z = -0.70;
    tubeGrp.add(tube, cap, eye);
    g.add(tubeGrp);

    // Crisp A-frame sign beside telescope
    const sTex = createSignTexture('SOLAR VIEWING', 'BLDG 3 ASTRONOMY · SAFE FILTER', '#fef08a', '#0f172a');
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.82, 1.02, 0.10), new THREE.MeshBasicMaterial({ map: sTex }));
    board.position.set(1.25, 0.52, 0.25);
    board.rotation.y = -0.35;
    g.add(board);

    this.root.add(g);
    registerPropCircle3D(tx, tz, 0.72, 1.7);
    this._spawnPerson(tx - 1.15, tz - 0.35, 0.6, { shirt: 0x1e3a8a, skin: 0xe6bc98, clip: 'talk' });

    this.interactables.push({
      id: 'bldg3_solar_telescope',
      kind: 'telescope',
      pos: new THREE.Vector3(tx, 1.4, tz),
      radius: 4.5,
      label: 'Look Through Building 3 Solar Telescope',
      mobileLabel: '🔭 SOLAR',
      data: { place: 'Building 3 Science & Math Lawn' },
    });
  }

  // =========================================================================
  // 7. OCCASIONAL NORTH ATHLETIC COMPLEX GAMES (Tennis Rally & Baseball Practice!)
  // =========================================================================
  _buildTennisRally() {
    const court = ATHLETIC_FIELDS.find((f) => f.kind === 'tennis');
    if (!court) return;
    const r = rectTo3D(court.rect);
    // Use the west-most court bay inside Racquet Sports Complex
    const cx = r.x - r.w * 0.32;
    const cz = r.z;
    const pA = this._spawnPerson(cx - 10.5, cz - 1.5, Math.PI * 0.5, { shirt: 0x0ea5e9, pants: 0xf8fafc, clip: 'idle' });
    const pB = this._spawnPerson(cx + 10.5, cz + 1.5, -Math.PI * 0.5, { shirt: 0xf43f5e, pants: 0x0f172a, clip: 'idle' });
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xd9f99d })
    );
    this.root.add(ball);

    this.animators.push((elapsed) => {
      const cycle = (elapsed * 0.72) % 2;
      const dir = cycle < 1 ? 1 : -1;
      const t = cycle < 1 ? cycle : 2 - cycle;
      const bx = cx - 10.0 + t * 20.0;
      const bz = cz + Math.sin(elapsed * 0.4) * 2.2 * (t - 0.5);
      const by = 0.65 + Math.sin(t * Math.PI) * 3.1;
      ball.position.set(bx, by, bz);
      if (pA.mesh) pA.mesh.position.z = cz - 1.5 + Math.sin(elapsed * 0.85) * 2.8;
      if (pB.mesh) pB.mesh.position.z = cz + 1.5 + Math.cos(elapsed * 0.85) * 2.8;
      void dir;
    });
  }

  _buildBaseballPractice() {
    const field = ATHLETIC_FIELDS.find((f) => f.kind === 'baseball');
    if (!field) return;
    const r = rectTo3D(field.rect);
    const homeX = r.x - r.w * 0.26, homeZ = r.z + r.d * 0.24;
    const moundX = r.x - r.w * 0.08, moundZ = r.z + r.d * 0.08;
    const outX = r.x + r.w * 0.24, outZ = r.z - r.d * 0.22;

    this._spawnPerson(homeX, homeZ, 0.75, { shirt: 0x1e3a8a, pants: 0xf1f5f9, clip: 'idle' });
    this._spawnPerson(moundX, moundZ, -2.35, { shirt: 0xf8fafc, pants: 0x1e293b, clip: 'idle' });
    this._spawnPerson(outX, outZ, -2.35, { shirt: 0x1e3a8a, pants: 0xf1f5f9, clip: 'idle' });

    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    this.root.add(ball);

    this.animators.push((elapsed) => {
      const cycle = (elapsed * 0.36) % 2;
      if (cycle < 0.45) {
        // Pitch from mound to home plate
        const t = cycle / 0.45;
        ball.position.set(
          THREE.MathUtils.lerp(moundX, homeX, t),
          1.35 + Math.sin(t * Math.PI) * 0.35,
          THREE.MathUtils.lerp(moundZ, homeZ, t)
        );
      } else if (cycle < 1.35) {
        // Crisp fly ball arcing into the outfield!
        const t = (cycle - 0.45) / 0.9;
        ball.position.set(
          THREE.MathUtils.lerp(homeX, outX, t),
          1.2 + Math.sin(t * Math.PI) * 14.5,
          THREE.MathUtils.lerp(homeZ, outZ, t)
        );
      } else {
        // Throw back to the pitcher's mound
        const t = (cycle - 1.35) / 0.65;
        ball.position.set(
          THREE.MathUtils.lerp(outX, moundX, t),
          1.4 + Math.sin(t * Math.PI) * 3.8,
          THREE.MathUtils.lerp(outZ, moundZ, t)
        );
      }
    });
  }

  // =========================================================================
  // INTERACTIONS, "TODAY AT KENDALL" BUZZ & DYNAMIC "THE REPORTER" EDITION
  // =========================================================================
  addTargets(targets, playerPos, viewBonus) {
    for (const item of this.interactables) {
      if (this.isNightQuiet && item.kind !== 'reporter' && item.kind !== 'bench' && item.kind !== 'cafe' && item.kind !== 'live_event') continue;
      const d = Math.hypot(item.pos.x - playerPos.x, item.pos.z - playerPos.z);
      if (d > item.radius) continue;
      targets.push({
        id: item.id,
        kind: `daily_${item.kind}`,
        label: item.label,
        mobileLabel: item.mobileLabel,
        data: item.data,
        priority: 30 - d * 2.5 + 1.8 * viewBonus(item.pos),
      });
    }
  }

  getNightClasses() {
    return this.today.nightClasses || [];
  }

  applyLiveFeed(feed) {
    if (!feed) return;
    this.liveFeed = feed;
    // Spawn sleek 3D MDC Official Live Event Easels right outside their real Kendall buildings!
    while (this.liveEventRoot.children.length) {
      this.liveEventRoot.remove(this.liveEventRoot.children[0]);
    }
    this.interactables = this.interactables.filter((i) => i.kind !== 'live_event');

    const b2 = fp('2'), b3 = fp('3', 1), b6 = fp('6'), b8 = fp('8'), b9 = fp('9'), bM = fp('M', 0), bR = fp('R'), bG = fp('G');
    const pl = rectTo3D(PLAZAS[0].rect);
    const anchors = {
      '2': { x: b2.x - 10.5, z: b2.z - b2.d * 0.5 - 5.2, yaw: Math.PI },
      '3': { x: b3.x + 8.5, z: b3.z + b3.d * 0.5 + 4.8, yaw: 0 },
      '6': { x: b6.x + 6.5, z: b6.z + b6.d * 0.5 + 4.8, yaw: 0 },
      '8': { x: b8.x + 5.8, z: b8.z + b8.d * 0.5 + 3.8, yaw: 0 },
      '9': { x: b9.x - b9.w * 0.5 - 4.2, z: b9.z + 8.5, yaw: -Math.PI * 0.5 },
      'M': { x: bM.x + 6.8, z: bM.z + bM.d * 0.5 - 26.2, yaw: 0 },
      'R': { x: bR.x - 5.5, z: bR.z + bR.d * 0.5 + 4.6, yaw: 0 },
      'G': { x: bG.x - 8.5, z: bG.z + bG.d * 0.5 + 5.2, yaw: 0 },
      'PLAZA': { x: pl.x - 8.0, z: pl.z + 10.5, yaw: 0.25 },
    };

    const usedBuildings = new Set();
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x0f2544, roughness: 0.42, metalness: 0.48 });
    const featured = (feed.events || []).filter((e) => !/fitness class schedule/i.test(e.title));
    const list = featured.length ? featured : (feed.events || []);

    let placed = 0;
    for (const ev of list) {
      if (placed >= 4) break;
      const bKey = anchors[ev.building] ? ev.building : 'PLAZA';
      if (usedBuildings.has(bKey)) continue;
      usedBuildings.add(bKey);
      const a = anchors[bKey];

      const signTex = makeCanvasTex(448, 320, (c, w, h) => {
        const bg = c.createLinearGradient(0, 0, 0, h);
        bg.addColorStop(0, '#0c274d');
        bg.addColorStop(1, '#123d75');
        c.fillStyle = bg;
        c.fillRect(0, 0, w, h);
        c.strokeStyle = '#facc15';
        c.lineWidth = 10;
        c.strokeRect(8, 8, w - 16, h - 16);
        c.fillStyle = '#facc15';
        c.fillRect(18, 18, w - 36, 44);
        c.fillStyle = '#0c274d';
        c.font = '900 22px Arial';
        c.textAlign = 'center';
        c.fillText(ev.isToday ? '★ HAPPENING TODAY AT KENDALL' : 'LIVE · MDC KENDALL CALENDAR', w / 2, 48);

        // Word-wrap event title cleanly up to 2 lines
        c.fillStyle = '#ffffff';
        c.font = '900 32px Arial';
        const words = ev.title.split(' ');
        let line1 = '', line2 = '';
        for (const wd of words) {
          if ((line1 + ' ' + wd).trim().length <= 20) line1 = (line1 + ' ' + wd).trim();
          else line2 = (line2 + ' ' + wd).trim();
        }
        c.fillText(line1, w / 2, line2 ? 124 : 146, w - 44);
        if (line2) c.fillText(line2, w / 2, 166, w - 44);

        c.fillStyle = '#7dd3fc';
        c.font = 'bold 24px Arial';
        c.fillText(`${ev.dateLabel}${ev.timeLabel ? ' · ' + ev.timeLabel : ''}`, w / 2, 224, w - 44);
        c.fillStyle = '#e2e8f0';
        c.font = '20px Arial';
        c.fillText(ev.room || 'Kendall Campus', w / 2, 266, w - 44);
      });

      const boardMat = new THREE.MeshStandardMaterial({
        map: signTex,
        emissiveMap: signTex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.16,
        roughness: 0.48,
      });
      const grp = new THREE.Group();
      grp.position.set(a.x, 0.14, a.z);
      grp.rotation.y = a.yaw;
      const panel = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.86, 0.08), [frameMat, frameMat, frameMat, frameMat, boardMat, boardMat]);
      panel.position.y = 1.08;
      panel.castShadow = !this.isMobile;
      for (const sx of [-0.46, 0.46]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.18, 0.06), frameMat);
        leg.position.set(sx, 0.58, 0);
        grp.add(leg);
      }
      grp.add(panel);
      this.liveEventRoot.add(grp);

      this.interactables.push({
        id: `live_${ev.id}`,
        kind: 'live_event',
        pos: new THREE.Vector3(a.x, 0, a.z),
        radius: 4.5,
        label: `📅 Real MDC Event: ${ev.title}`,
        mobileLabel: '📅 EVENT',
        data: ev,
      });
      placed++;
    }
  }

  getTodayBuzz(weatherId, activeEvent, nightFactor = 0, gymBasketball = null) {
    const items = [];
    if (this.liveFeed?.events?.length) {
      const topReal = this.liveFeed.events.filter((e) => !/fitness class schedule/i.test(e.title)).slice(0, 3);
      for (const ev of topReal) {
        items.push({
          tag: ev.isToday ? 'REAL · TODAY' : `MDC · ${ev.dateLabel.toUpperCase()}`,
          title: ev.title,
          text: `${ev.timeLabel ? ev.timeLabel + ' · ' : ''}${ev.room || 'Kendall Campus'}`,
          url: ev.url,
        });
      }
    }
    if (this.liveFeed?.athletics?.length) {
      const nextHome = this.liveFeed.athletics.find((g) => g.isHome);
      if (nextHome) {
        items.push({
          tag: nextHome.isToday ? 'SHARKS HOME · TODAY' : `SHARKS · ${nextHome.dateLabel.toUpperCase()}`,
          title: `${nextHome.sport} vs. ${nextHome.opponent}`,
          text: `Home game at Kendall Campus (${nextHome.timeLabel || 'See schedule'}).`,
          url: nextHome.url,
        });
      }
    }
    if (gymBasketball) {
      items.push({
        tag: 'BUILDING G · LIVE',
        title: `Sharks Basketball Tip-Off (${gymBasketball})`,
        text: 'A live 4-on-4 Sharks game is underway inside the Gibson Center — walk in through the south doors and grab a bleacher seat!',
      });
    }
    if (nightFactor > 0.45) {
      items.push({
        tag: 'NIGHT CAMPUS',
        title: 'Quiet Evening on Kendall Campus',
        text: 'Most daytime crowds have headed home — a handful of evening classes and labs are lit up across the quad.',
      });
      for (const nc of this.today.nightClasses) {
        items.push({
          tag: `BLDG ${nc.bldg} · NIGHT`,
          title: `${nc.code} · ${nc.title}`,
          text: `${nc.prof} · ${nc.time} (${nc.room}).`,
        });
      }
      return items;
    }
    if (weatherId === 'cold_front') {
      items.push({
        tag: 'WEATHER',
        title: 'Rare 54°F Miami Cold Front!',
        text: 'Students are in puffer jackets and a Falling Iguana Advisory is active under the oaks.',
      });
    }
    if (this.today.earlyVoting) {
      items.push({
        tag: 'BUILDING M',
        title: 'Early Voting Line at Building M',
        text: 'Miami-Dade Elections tents are up along the west drive — stop by for an "I Voted" sticker.',
      });
    }
    if (this.today.foodGiveaway) {
      items.push({
        tag: 'FREE FOOD',
        title: `${this.today.foodGiveaway.title} While They Last`,
        text: `Student Life set up a giveaway table ${this.today.foodGiveaway.place} — bring your SharkCard!`,
      });
    }
    if (this.today.clubs.length) {
      const names = this.today.clubs.slice(0, 3).map((c) => c.name).join(', ');
      items.push({
        tag: 'CLUBS TODAY',
        title: `${this.today.clubs.length} Student Clubs Tabling Around Campus`,
        text: `Spotted today: ${names}${this.today.clubs.length > 3 ? ' & more' : ''}.`,
      });
    }
    if (this.today.musicPractice) {
      items.push({
        tag: 'ARTS',
        title: 'Acoustic Rehearsal Under Building M',
        text: 'Performing Arts students are jamming under the south pilotis.',
      });
    }
    if (this.today.solarTelescope) {
      items.push({
        tag: 'SCIENCE',
        title: 'Solar Telescope on Building 3 Lawn',
        text: 'Safe filtered sunspot viewing is set up outside Building 3 Science & Math.',
      });
    }
    if (this.today.athleticGames) {
      items.push({
        tag: 'NORTH CAMPUS',
        title: this.today.athleticGames === 'both' ? 'Tennis & Baseball Practice Active' : this.today.athleticGames === 'tennis' ? 'Tennis Rally at Racquet Sports' : 'Baseball Practice on the Diamond',
        text: 'Worth a stroll past Building G up to the north athletic fields.',
      });
    }
    if (activeEvent) {
      items.push({
        tag: 'EVENT',
        title: activeEvent.name,
        text: `Happening now at ${activeEvent.locationName}.`,
      });
    }
    return items;
  }

  buildReporterFrontPage(weatherId, activeEvent) {
    const liveArticles = this.liveFeed?.reporter || [];
    if (liveArticles.length > 0) {
      // Pick the first real feature story (skipping brief photo-only roundups when a full story exists)
      const lead = liveArticles.find((a) => !/^photo briefing/i.test(a.title)) || liveArticles[0];
      const others = liveArticles.filter((a) => a !== lead).slice(0, 3);
      const briefs = others.map((a) => `${a.title}${a.dateLabel ? ` (${a.dateLabel})` : ''}`);
      if (this.liveFeed?.events?.length) {
        const up = this.liveFeed.events.filter((e) => !/fitness class schedule/i.test(e.title)).slice(0, 2);
        for (const ev of up) briefs.push(`Kendall Calendar: ${ev.title} — ${ev.dateLabel}${ev.timeLabel ? ' ' + ev.timeLabel : ''} (${ev.room})`);
      }
      if (this.today.clubs.length) {
        briefs.push(`Around Campus Today: ${this.today.clubs.map((c) => c.name).join(' · ')} tabling outdoors.`);
      }
      return {
        headline: lead.title.toUpperCase(),
        deck: `Live from mdcthereporter.com${lead.dateLabel ? ` · Published ${lead.dateLabel}` : ''}`,
        story: lead.excerpt || 'Read the latest student reporting from Miami Dade College\'s award-winning student newspaper, headquartered right here in Building M.',
        briefs,
        liveUrl: lead.link,
        isLive: true,
      };
    }

    let headline = 'SPRING SEMESTER IN FULL SWING ACROSS KENDALL CAMPUS';
    let deck = 'Students pack Fred Shaw Plaza, Building 2 breezeways, and walkways from Lot 2 to Building R.';
    let story = 'Across all 185 acres of Miami Dade College\'s Kendall Campus, student life is buzzing between classes — from quick cafecito stops at Building 100 to curly-tailed lizards sprinting across the warm concrete.';

    if (weatherId === 'cold_front') {
      headline = 'TEMPERATURES PLUNGE TO 54°F; KENDALL STUDENTS DEMAND SNOW DAY';
      deck = 'Puffer jackets emerge from closets as National Weather Service notes cold-stunned iguanas under campus oaks.';
      story = 'A rare South Florida cold front swept across SW 104th Street this morning, dropping humidity to 42% and prompting dramatic outerwear across every breezeway. Wildlife experts remind students that stiff iguanas beneath oak trees are simply cold-stunned and will thaw safely once the sun climbs.';
    } else if (this.today.earlyVoting) {
      headline = 'STEADY EARLY VOTING TURNOUT OUTSIDE BUILDING M';
      deck = 'Trilingual "Vote Here · Vote Aquí · Vote Isit" signs line the west entrance as neighbors and first-time student voters cast ballots.';
      story = 'Miami-Dade Elections volunteers welcomed a steady stream of students, faculty, and Kendall residents outside Building M today. Civic engagement clubs are reminding Sharks that early voting is open right between classes.';
    } else if (this.today.foodGiveaway) {
      headline = `${this.today.foodGiveaway.banner} DRAW LIGHTNING-FAST LINE ${this.today.foodGiveaway.place.toUpperCase()}`;
      deck = 'Witnesses report students detecting free snacks from as far away as Parking Garage L.';
      story = `Student Life\'s pop-up giveaway (${this.today.foodGiveaway.title}) drew an enthusiastic crowd ${this.today.foodGiveaway.place}. Organizers recommend bringing your SharkCard early before the last tray disappears.`;
    } else if (activeEvent) {
      headline = `${activeEvent.name.toUpperCase()} LIGHTS UP ${activeEvent.locationName.toUpperCase()}`;
      deck = activeEvent.desc;
      story = `Sharks gathered at ${activeEvent.locationName} today for ${activeEvent.name}, bringing music, energy, and campus pride across Kendall.`;
    }

    const briefs = [];
    if (this.today.clubs.length) {
      briefs.push(`Club Spotlight: ${this.today.clubs.map((c) => c.name).join(' · ')} are tabling around campus today.`);
    }
    if (this.today.musicPractice) briefs.push('Under the Pilotis: Performing Arts students are holding an open-air acoustic jam under Building M.');
    if (this.today.solarTelescope) briefs.push('Eyes on the Sun: A safe solar-filtered telescope is open for viewing outside Building 3.');
    if (this.today.athleticGames) briefs.push('North Fields: Live student rallies and practice sessions are underway past Building G.');
    briefs.push('Gibson Center: Check Building G on game days to catch live MDC Sharks basketball tip-offs.');
    briefs.push('Wildlife Watch: Curly-tailed lizards, brown anoles, and green iguanas have been added to the Kendall Wildlife Guide.');

    return { headline, deck, story, briefs };
  }

  update(dt, elapsed, playerPos, indoors = false, nightFactor = 0) {
    const quietNight = nightFactor > 0.62;
    this.isNightQuiet = quietNight;

    // Daytime pop-ups (clubs, food giveaways, telescope, voting, sports) pack up cleanly after dusk!
    for (const ch of this.daytimeChildren) {
      ch.visible = !quietNight;
    }
    // Warm architectural doorway glow & evening class signs illuminate smoothly at dusk/night!
    const nightVis = nightFactor > 0.25;
    this.nightRoot.visible = nightVis;
    if (nightVis) {
      const glow = THREE.MathUtils.smoothstep((nightFactor - 0.25) / 0.55, 0, 1);
      for (const pt of this.nightGlowLights) pt.intensity = glow * 16;
      for (const m of this.nightGlowMats) m.emissiveIntensity = 0.25 + glow * 0.65;
    }

    if (!quietNight) {
      for (const fn of this.animators) fn(elapsed, dt);
    }

    // Distance-culled skeletal animation updates for daily-life people
    const cull = this.isMobile ? 75 : 170;
    for (const p of this.people) {
      if (quietNight) {
        p.mesh.visible = false;
        continue;
      }
      const d = Math.hypot(p.x - playerPos.x, p.z - playerPos.z);
      p.mesh.visible = d < cull;
      if (p.skinned && p.mesh.visible) {
        p.skinned.controller.update(dt, d);
      }
    }

    // Spatial acoustic jazz chords when approaching Building M's outdoor music practice (daytime only!)
    if (!quietNight && this.musicAnchor && !indoors && this.audio) {
      const dist = Math.hypot(this.musicAnchor.x - playerPos.x, this.musicAnchor.z - playerPos.z);
      if (dist < 28) {
        this.musicChordTimer -= dt;
        if (this.musicChordTimer <= 0) {
          this.musicChordTimer = 1.65;
          const vol = Math.max(0.015, (1 - dist / 28) * 0.11);
          this.audio.playAcousticJamChord(this.musicChordIdx++, vol);
        }
      }
    }
  }
}
