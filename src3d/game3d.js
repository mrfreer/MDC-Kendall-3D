import { Bookstore } from './bookstore.js';
import { CampusCorkboards } from './corkboards.js';
import { RetroTerminal } from './retroTerminal.js';
import { DivingTowerSystem } from './divingTower.js';
import { PickleballGameSystem } from './pickleballGame.js';
import { PhotoWalk } from './photoWalk.js';
import { Attendance } from './attendance.js';
import { AcademicInteriors } from './academicInteriors.js';
import { openStudentChat } from './studentChat.js';
// MDC Kendall 3D — Vice City Edition Main Engine Orchestrator
// Connects Three.js WebGL2 + UnrealBloomPass, CampusWorld, MiamiAtmosphere,
// PlayerController, Drivable Vehicles, Wildlife & Bilingual NPCs, Audio, Radar & HUD.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import './styles3d.css';
import {
  WORLD_W, WORLD_H, to2D, to3D, rectTo3D, describeLocation, overlapsAnySolid,
  BUILDINGS, PLAZAS, WATER_BODIES, ROADS, CHARACTERS, TRIPS, BIRD_SPECIES, FLORA_SPECIES,
} from './campusData.js';
import { MiamiAtmosphere } from './atmosphere.js';
import { CampusWorld } from './worldBuilder.js';
import { PlayerController } from './playerAndVehicles.js';
import { CourtyardLife } from './courtyardLife.js';
import { WildlifeAndNpcs } from './wildlifeAndNpcs.js';
import { MiamiAudioEngine } from './audioEngine.js';
import { CampusEventsManager, CAMPUS_EVENTS } from './campusEvents.js';
import { CampusDailyLife } from './campusDailyLife.js';
import { ExploreStateStore } from './exploreState.js';
import {
  MILESTONE1_ANCHORS,
  SCHEDULE_DESTINATIONS,
  validateMilestone1Content,
} from './exploreData.js';
import { Milestone1Scenes } from './milestone1Scenes.js';
import { Milestone1UI } from './milestone1Ui.js';
import { campusCharacters } from './campusCharacters.js';
import { VirtualSmartphone, getMiamiClockText } from './smartphone.js';
import { fetchLiveKendallFeed } from './liveKendallFeed.js';

const RECORDS_KEY = 'mdc3d_trip_records_v1';
const HUD_PREFS_KEY = 'viceKendall.hudPrefs.v1';

export class MDCKendall3DGame {
  constructor({ onSwitchTo2D } = {}) {
    this.onSwitchTo2D = onSwitchTo2D || (() => {});
    this.running = false;
    this.rafId = 0;
    this.lastTs = 0;
    this.elapsed = 0;

    // Time trial state
    this.activeTrip = null;
    this.trialState = 'free'; // 'free' | 'countdown' | 'running' | 'finished'
    this.countdownTimer = 0;
    this.trialTimer = 0;
    this.records = this._loadRecords();

    // Detect mobile / touch device (iPhone, iPad, Android) for mobile-first renderer & dual-thumb HUD!
    this.isMobile =
      /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) ||
      (window.matchMedia?.('(pointer: coarse)').matches && window.innerWidth <= 1024);
    this.touchEnabled = this.isMobile || ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
    this.sprintToggled = false;
    this.hudPrefs = this._loadHudPrefs();
    this.cleanScreenshotMode = false;
    this._lastNotifiedLocation = '';
    this._locationCooldowns = new Map();
    this._locNoticeTimer = null;
    this._radioNoticeTimer = null;
    this._discoverNoticeTimer = null;
    this._hintTimer = null;
    this._immersiveIdleTimer = null;

    // DOM & HUD
    this._buildDom();
    if (this.isMobile) this.root.classList.add('is-mobile');
    if (this.touchEnabled) this.root.classList.add('touch-on');

    // Three.js Renderer (crisp DPR capped to prevent VRAM exhaustion alongside 2D Classic WASM context)
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.35 : 1.5));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = this.isMobile ? 1.08 : 1.04;
    this.canvasWrap.appendChild(this.renderer.domElement);

    // Graceful WebGL context-loss guard (drops bloom composer if GPU is under heavy memory pressure)
    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.composer = null;
      this.bloomPass = null;
    });
    this.renderer.domElement.addEventListener('webglcontextrestored', () => {
      this._onResize();
    });

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      this.isMobile ? 68 : 64,
      window.innerWidth / window.innerHeight,
      0.3,
      this.isMobile ? 1150 : 1850
    );

    // Desktop uses EffectComposer + half-res UnrealBloomPass (75% less HDR VRAM!); Mobile renders directly at 60 FPS!
    this.useBloom = !this.isMobile;
    if (this.useBloom) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(
        new THREE.Vector2(Math.max(256, Math.floor(window.innerWidth * 0.5)), Math.max(256, Math.floor(window.innerHeight * 0.5))),
        0.14, 0.42, 1.04
      );
      this.composer.addPass(this.bloomPass);
      this.composer.addPass(new OutputPass());
    } else {
      this.composer = null;
      this.bloomPass = null;
    }

    // Core Systems (passing isMobile for GPU-instanced mobile performance profile!)
    this.exploreStore = new ExploreStateStore();
    validateMilestone1Content(overlapsAnySolid);

    this.audio = new MiamiAudioEngine();
    this.atmosphere = new MiamiAtmosphere(this.scene, { isMobile: this.isMobile });
    this.world = new CampusWorld(this.scene, this.atmosphere, { isMobile: this.isMobile, deferGroundShade: true });
    this.world.gymInterior?.setAudio?.(this.audio);
    this.player = new PlayerController(this.scene, this.camera, this.atmosphere, this.audio);
    this.player.interiors = new AcademicInteriors(this.scene, this.player);
    this.player.attendance = new Attendance(this);
    this.player.setTrafficCars(this.world.trafficCars);
    this.courtyard = new CourtyardLife(this.scene, this.isMobile);
    this.life = new WildlifeAndNpcs(this.scene, this.audio, this.bubblesEl, { isMobile: this.isMobile });
    this.events = new CampusEventsManager(this.scene, this.audio, { isMobile: this.isMobile });
    this.dailyLife = new CampusDailyLife(this.scene, this.audio, { isMobile: this.isMobile });
    this.m1Scenes = new Milestone1Scenes(this.scene, this.exploreStore, this.bubblesEl, { isMobile: this.isMobile });

    // Very rare organic Miami Cold Front roll on normal startup (~9% chance of a 54°F crisp winter day!)
    const bootParams = new URLSearchParams(window.location.search);
    if (!bootParams.get('refWeather') && Math.random() < 0.09) {
      this.atmosphere.applyPreset('cold_front');
    }
    if (bootParams.get('refRainbow') === '1') {
      this.atmosphere.triggerRainbow(180);
    }
    this.world.bakeGroundShade();
    this.m1Ui = new Milestone1UI(this);
    this.bookstore = new Bookstore(this);
    this.corkboards = new CampusCorkboards(this);
    this.retroTerminal = new RetroTerminal(this);
    this.divingTower = new DivingTowerSystem(this);
    this.pickleball = new PickleballGameSystem(this);
    this.photos = new PhotoWalk(this);
    this.phone = new VirtualSmartphone(this);

    // Fetch live official MDC Kendall calendar, The Reporter RSS & Sharks Athletics asynchronously
    fetchLiveKendallFeed().then((feed) => {
      if (!feed) return;
      this.dailyLife.applyLiveFeed(feed);
      this.world.gymInterior?.applyLiveSchedule?.(feed.athletics);
      if (this.phone?.isOpen && this.phone.activeApp === 'buzz') {
        this.phone.render();
      }
    });

    // Live real-time Kendall weather (opt-in persisted in localStorage; sunlit daytime remains default for new players!)
    this.liveWeather = null;
    this.weatherMode = this._loadWeatherMode();
    this.fetchLiveKendallWeather(false).then((w) => {
      if (!w) return;
      if (!bootParams.get('refWeather') && (this.weatherMode === 'live' || this.weatherMode === 'live-clock')) {
        this.applyLiveKendallWeather({ syncClock: this.weatherMode === 'live-clock', savePref: false, showNotice: false });
      } else if (this.phone?.isOpen && this.phone.activeApp === 'weather') {
        this.phone.render();
      }
    });

    // Progressive hydration: load shared realistic 11k-tri SkinnedMesh student GLBs in the background
    // so startup is instantaneous and every runner, student, and professor upgrades seamlessly!
    campusCharacters.ensureLoaded({
      isMobile: this.isMobile,
      maxAnisotropy: this.renderer.capabilities.getMaxAnisotropy(),
    }).then(() => {
      this.player.upgradeToRealisticAvatar();
      this.life.upgradeToRealisticNpcs();
      this.m1Scenes.upgradeToRealisticActors();
      this.events.upgradeToRealisticCrowd();
      this.world.gymInterior?.upgradeToRealisticPlayers?.();
      this.dailyLife.upgradeToRealisticPeople();
    }).catch(() => {}).then(() => this.courtyard.populate());

    // Contextual action state (throttled ~6 Hz)
    this.availableTargets = [];
    this.selectedTargetIdx = 0;
    this._contextCheckTimer = 0;
    this._ambientCaptionTimer = 6.0;
    this._lastRenderedPromptKey = '';
    this._mutedBeforePause = false;
    this._resetJoyStickFn = null;

    this.player.onAutoStand = () => {
      this.m1Ui.syncSeatedUi(false);
    };

    // Sync initial atmosphere bloom & HUD
    this._syncWeatherUi(this.atmosphere.preset);
    this._syncRadioUi();
    this._syncBirdCounter();
    this._syncFloraCounter();
    this._syncCharUi();
    this.setHudMode(this.hudPrefs.hudMode, false);
    this.m1Ui.syncScheduleAndPinUi();
    this._bindEvents();
    this._registerRefViewHook();
    this._initSpatialDebugUrlHook();
  }

  async toggleSpatialDebug(opts = {}) {
    if (!this.spatialDebug) {
      const { SpatialDebugController } = await import('./spatialDebug.js');
      this.spatialDebug = new SpatialDebugController(this);
    }
    if (opts.forceEnable) this.spatialDebug.enable(opts);
    else this.spatialDebug.toggle();
  }

  _initSpatialDebugUrlHook() {
    const params = new URLSearchParams(window.location.search);
    if (params.get('spatialDebug') === '1') {
      setTimeout(() => {
        this.splashEl?.classList.add('hidden');
        this.exploreStore.dismissScheduleCard();
        this.m1Ui.syncScheduleAndPinUi();
        this.toggleSpatialDebug({
          forceEnable: true,
          viewMode: params.get('spatialOrtho') === '1' ? 'ortho' : (params.get('spatialEye') === '1' ? 'eye' : 'normal'),
          osm: params.get('spatialOsm') === '1',
          boxes: params.get('spatialBoxes') === '1',
          grid: params.get('spatialGrid') || 'off',
        });
      }, 450);
    }
  }

  _loadHudPrefs() {
    try {
      const raw = JSON.parse(localStorage.getItem(HUD_PREFS_KEY) || 'null');
      const mode = ['immersive', 'minimal', 'full'].includes(raw?.hudMode) ? raw.hudMode : 'minimal';
      const nc = typeof raw?.nextClassReminder === 'boolean' ? raw.nextClassReminder : null;
      return {
        hudMode: mode,
        immersiveVehicleSpeed: raw?.immersiveVehicleSpeed !== false,
        nextClassReminder: nc, // null = follow HUD mode default (Off in Immersive, On in Minimal & Full)
      };
    } catch {
      return { hudMode: 'minimal', immersiveVehicleSpeed: true, nextClassReminder: null };
    }
  }

  _saveHudPrefs() {
    try {
      localStorage.setItem(HUD_PREFS_KEY, JSON.stringify(this.hudPrefs));
    } catch {}
  }

  isNextClassReminderEnabled() {
    if (typeof this.hudPrefs.nextClassReminder === 'boolean') {
      return this.hudPrefs.nextClassReminder;
    }
    return this.hudPrefs.hudMode !== 'immersive';
  }

  setNextClassReminder(enabled, persist = true) {
    this.hudPrefs.nextClassReminder = Boolean(enabled);
    if (persist) this._saveHudPrefs();
    this.m1Ui?.closeNextClassMenu();
    this.m1Ui?.syncScheduleAndPinUi();
  }

  setHudMode(mode, persist = true) {
    const valid = ['immersive', 'minimal', 'full'].includes(mode) ? mode : 'minimal';
    this.hudPrefs.hudMode = valid;
    this.root.classList.remove('hud-immersive', 'hud-minimal', 'hud-full');
    this.root.classList.add(`hud-${valid}`);
    if (persist) this._saveHudPrefs();
    this.m1Ui?.syncScheduleAndPinUi();
    this._pokeImmersiveTrigger();
  }

  setTouchEnabled(on) {
    // Never disable touch controls on coarse-pointer touch-only devices unless explicitly toggled back on
    this.touchEnabled = Boolean(on);
    this.root.classList.toggle('touch-on', this.touchEnabled);
  }

  toggleVoices() {
    this.life.speechEnabled = !this.life.speechEnabled;
    return this.life.speechEnabled;
  }

  toggleCleanScreenshotMode(force = null) {
    const next = force !== null ? Boolean(force) : !this.cleanScreenshotMode;
    this.cleanScreenshotMode = next;
    this.root.classList.toggle('hud-clean-shot', next);
    if (next) {
      this.phone?.close();
      this.m1Ui?.closeNextClassMenu();
      this.showWhisper(this.isMobile ? 'Clean view · Tap bottom-right corner to restore' : 'Clean view · Press H or F2 to restore', 2400);
    } else {
      this.showWhisper('HUD restored', 1400);
    }
    this.m1Ui?.syncScheduleAndPinUi();
  }

  _pokeImmersiveTrigger() {
    if (!this.root) return;
    this.root.classList.remove('immersive-idle');
    clearTimeout(this._immersiveIdleTimer);
    if (this.hudPrefs.hudMode === 'immersive' && !this.phone?.isOpen) {
      this._immersiveIdleTimer = setTimeout(() => {
        if (this.hudPrefs.hudMode === 'immersive' && !this.phone?.isOpen) {
          this.root.classList.add('immersive-idle');
        }
      }, 3600);
    }
  }

  _formatPlaceTitle(raw) {
    if (!raw) return 'Kendall Campus';
    return raw
      .replace(/^NEAR\s+/i, '')
      .split(/\s+/)
      .map((w) => {
        if (/^(MDC|AI|R|M|G|K|N|L|E|SW|\d+[A-Z]?)$/i.test(w)) return w.toUpperCase();
        if (w === '•' || w === '·' || w === '—' || w === '&') return w;
        return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
      })
      .join(' ');
  }

  showLocationNotice(force = false, customTitle = null, customSub = null) {
    if (!this.locNoticeEl || this.trialState !== 'free' || this.cleanScreenshotMode) return;
    if (!this.splashEl.classList.contains('hidden')) return;
    const pos2D = this.getPlayerPos2D();
    const rawLoc = customTitle || this.player.interiors.location() || describeLocation(pos2D.x, pos2D.y);
    const key = rawLoc.toUpperCase();
    const now = performance.now();
    if (!force) {
      if (key === this._lastNotifiedLocation) return;
      const lastSeen = this._locationCooldowns.get(key) || 0;
      if (now - lastSeen < 18000) {
        this._lastNotifiedLocation = key;
        return;
      }
    }
    this._lastNotifiedLocation = key;
    this._locationCooldowns.set(key, now);

    const p = this.atmosphere.preset;
    const clk = this.atmosphere.getClockText ? this.atmosphere.getClockText() : getMiamiClockText(p.id);
    const title = customTitle || this._formatPlaceTitle(rawLoc);
    const sub = customSub !== null
      ? customSub
      : (this.hudPrefs.hudMode === 'immersive' ? '' : `${p.tempF}°F · ${clk.desc} · ${clk.time}`);

    this.locNoticeTitleEl.textContent = title;
    this.locNoticeSubEl.textContent = sub;
    this.locNoticeSubEl.style.display = sub ? 'block' : 'none';
    this.locNoticeEl.classList.add('show');
    clearTimeout(this._locNoticeTimer);
    const duration = this.hudPrefs.hudMode === 'immersive' ? 2600 : 4000;
    this._locNoticeTimer = setTimeout(() => {
      this.locNoticeEl.classList.remove('show');
    }, duration);
  }

  showDiscoveryNotice(title, subtitle, ms = 4000) {
    if (!this.discoverNoticeEl) return;
    this.discoverNoticeTitleEl.textContent = title;
    this.discoverNoticeSubEl.textContent = subtitle;
    this.discoverNoticeEl.classList.add('show');
    this.phone?.markUnread();
    clearTimeout(this._discoverNoticeTimer);
    this._discoverNoticeTimer = setTimeout(() => {
      this.discoverNoticeEl.classList.remove('show');
    }, ms);
  }

  showRadioNotice(station) {
    if (!this.radioNoticeEl || !station) return;
    this.radioNoticeTitleEl.textContent = station.name;
    this.radioNoticeSubEl.textContent = station.genre;
    this.radioNoticeEl.classList.add('show');
    clearTimeout(this._radioNoticeTimer);
    this._radioNoticeTimer = setTimeout(() => {
      this.radioNoticeEl.classList.remove('show');
    }, 3900);
  }

  showWhisper(text, ms = 4200) {
    if (!this.whisperEl) return;
    this.whisperEl.textContent = text;
    this.whisperEl.classList.add('show');
    clearTimeout(this._hintTimer);
    this._hintTimer = setTimeout(() => {
      this.whisperEl.classList.remove('show');
    }, ms);
  }

  // Repeatable visual evaluation camera presets dynamically anchored to true 1:1 campus footprints
  _registerRefViewHook() {
    const fp = (code, partIdx = 0) => rectTo3D(BUILDINGS.find(b => b.code === code).parts[partIdx]);
    const pl = rectTo3D(PLAZAS[0].rect);
    const b2 = fp('2'), b3 = fp('3', 0), b3n = fp('3', 1), b6 = fp('6'), b8 = fp('8'), b9 = fp('9');
    const bG = fp('G'), bM = fp('M'), bR = fp('R'), b100 = fp('100');
    const southEnt = to3D(1520, 1638, 0);
    const views = {
      A: { pos: [pl.x + 12.0, pl.z + 18.0], yaw: 0.08, pitch: -0.05, mode: 'first', label: 'Building 2 North Facade & Fred Shaw Plaza' },
      B: { pos: [b2.x - 10.0, b2.z - b2.d * 0.5 - 3.0], yaw: 1.48, pitch: -0.04, mode: 'first', label: 'Inside Building 2 Shaded North Breezeway' },
      C: { pos: [b2.x - 18.0, b2.z + b2.d * 0.5 + 17.0], yaw: 3.12, pitch: -0.02, mode: 'first', label: 'Building 2 South Flag Gallery Breezeway & Rotunda Drum' },
      D: { pos: [pl.x - 4.0, pl.z + 20.0], yaw: 0.72, pitch: -0.12, mode: 'first', label: 'Plaza Pavers, Planters, Students & Ibis' },
      SHARK: { pos: [b100.x, b100.z - b100.d * 0.5 - 14.0], yaw: 0.0, pitch: 0.02, mode: 'first', label: 'The Shark Tank & Starbucks Courtyard' },
      SHARK_C: { pos: [b100.x + 14.0, b100.z - b100.d * 0.5 - 11.0], yaw: -0.68, pitch: 0.06, mode: 'first', label: 'The Shark Tank Lime Columns & Oval Shark\'s Sign (Stop 4)' },
      B2_DRUM: { pos: [b2.x - 9.0, b2.z + b2.d * 0.5 + 16.5], yaw: 3.14, pitch: 0.05, mode: 'first', label: 'Building 2 Pebble-Aggregate Rotunda Drum & Flag Gallery (Stop 8)' },
      B3: { pos: [b3n.x + b3n.w * 0.5 + 14.0, b3.z + b3.d * 0.5 + 24.0], yaw: -2.76, pitch: 0.12, mode: 'first', label: 'Building 3 Science & Math Pebble Monoliths, Twin White Roof Cages & Pavilion' },
      B6: { pos: [b6.x - b6.w * 0.5 - 24.0, b6.z + b6.d * 0.5 + 16.0], yaw: 2.52, pitch: 0.11, mode: 'first', label: 'Building 6 Cantilevered Crown, Pebble Shear Cores, Greenspace & Picnic Court' },
      B6_CLASS: { pos: [b6.x, b6.z + b6.d * 0.5 + 12.0], yaw: 3.14, pitch: 0.04, mode: 'first', label: 'Building 6 Programming Entrance & Prof. Freer' },
      BLDG_M: { pos: [bM.x - bM.w * 0.5 - 16.0, bM.z + bM.d * 0.5 + 22.0], yaw: 2.60, pitch: -0.22, mode: 'first', label: 'Building M Stately 3-Story Brutalist Stair Tower, Pilotis & Foliage' },
      R: { pos: [bR.x - 16.0, bR.z + bR.d * 0.5 + 22.0], yaw: 2.75, pitch: 0.05, mode: 'first', label: 'Building R Global Business & Wave Bench' },
      R_SE: { pos: [bR.x + bR.w * 0.5 + 28.0, bR.z + bR.d * 0.5 + 22.0], yaw: -2.14, pitch: 0.14, mode: 'first', label: 'Building R 5-Story Cantilevered SE Landmark (Stop 5)' },
      R_WALK: { pos: [b9.x + b9.w * 0.5 + 18.0, b9.z + 10.0], yaw: 1.98, pitch: 0.09, mode: 'first', label: 'Pine Rockland Promenade from Buildings 9 & 2 to Building R' },
      SOCCER: { pos: [to3D(1400, 620, 0).x, to3D(1400, 620, 0).z], yaw: 2.88, pitch: -0.02, mode: 'first', label: 'MDC Soccer Stadium (2026 FIFA World Cup Pitch)' },
      BLDG8: { pos: [b8.x, b8.z + b8.d * 0.5 + 14.0], yaw: 3.14, pitch: 0.03, mode: 'first', label: 'Building 8 Bookstore, Food Court & AI Center South Portico' },
      B8_NORTH: { pos: [b8.x + 1.0, b8.z - b8.d * 0.5 - 24.0], yaw: 0.0, pitch: 0.09, mode: 'first', label: 'Building 8 Hernandez Center North Street-View Facade' },
      GYM: { pos: [bG.x + 14.0, bG.z + bG.d * 0.5 + 18.0], yaw: 2.98, pitch: 0.04, mode: 'first', label: 'Building G Fitness & Wellness Center next to Basketball Court & Pool' },
      G_FRONT: { pos: [bG.x, bG.z + bG.d * 0.5 + 28.0], yaw: 3.14, pitch: 0.09, mode: 'first', label: 'Building G Gibson Center Kiosk, ADA Ramps & Louver Band (Stop 11)' },
      SOUTH: { pos: [southEnt.x, southEnt.z + 24.0], yaw: 3.14, pitch: 0.08, mode: 'first', label: 'South Entrance 3D #BeMDC & Split Fluted Pylon Tower (Stop 1)' },
      B2WEST: { pos: [b2.x - b2.w * 0.5 - 5.8, b2.z - b2.d * 0.5 + 3.0], yaw: 0.0, pitch: 0.02, mode: 'first', label: 'Building 2 West Waffle-Slab Breezeway & Lounge Hub' },
      VOTING: { pos: [bM.x - bM.w * 0.5 - 15.5, bM.z + bM.d * 0.5 - 3.5], yaw: 1.95, pitch: 0.04, mode: 'first', label: 'Building M Miami-Dade Early Voting & Trilingual Signs' },
      TELESCOPE: { pos: [b3n.x + b3n.w * 0.5 + 14.5, b3.z + b3.d * 0.5 + 21.5], yaw: -2.4, pitch: 0.05, mode: 'first', label: 'Building 3 Solar Telescope Viewing' },
      LIZARDS: { pos: [to3D(1432, 1170, 0).x, to3D(1432, 1170, 0).z], yaw: 3.14, pitch: 0.44, mode: 'first', label: 'Green Iguana / Lizard Close-Up' },
      RAINBOW: { pos: [pl.x, pl.z + 18.0], yaw: 0.05, pitch: -0.22, mode: 'first', label: 'Post-Sunshower South Florida Rainbow Over South Lakes' },
      BOOKSTORE_APPAREL: { pos: [b8.x, b8.z + b8.d * 0.5 + 1.8], yaw: 3.14, pitch: 0.22, mode: 'first', interior: { room: 'Bookstore', local: [0.8, -2.3] }, label: 'Building 8 Bookstore Folded Apparel, Caps & Backpacks' },
      BOOKSTORE_PACKS: { pos: [b8.x, b8.z + b8.d * 0.5 + 1.8], yaw: 3.65, pitch: 0.20, mode: 'first', interior: { room: 'Bookstore', local: [1.1, -5.6] }, label: 'Building 8 Bookstore Hoodies, Daypacks & Shelves' },
      LIBRARY_STACKS: { pos: [b2.x, b2.z - b2.d * 0.5 - 1.8], yaw: 3.24, pitch: 0.05, mode: 'first', interior: { room: 'Library', local: [3.2, -10.8] }, label: 'Building 2 Learning Commons Library Stacks & Books' },
      LIBRARY_DISPLAY: { pos: [b2.x, b2.z - b2.d * 0.5 - 1.8], yaw: 2.38, pitch: 0.08, mode: 'first', interior: { room: 'Library', local: [3.4, -0.4] }, label: 'Building 2 Learning Commons Entry & White Wave Display Shelf' },
      CORKBOARD_LIB: { pos: [b2.x, b2.z - b2.d * 0.5 - 1.8], yaw: 3.14, pitch: 0.02, mode: 'first', interior: { room: 'Library', local: [0.0, -12.3] }, label: 'Building 2 Learning Commons Community Corkboard' },
      CORKBOARD_LAB: { pos: [b6.x, b6.z + b6.d * 0.5 + 1.8], yaw: -1.57, pitch: 0.02, mode: 'first', interior: { room: 'JavaScript', local: [-3.2, -8.65] }, label: "Building 6 Prof. Freer's Lab Corkboard" },
      CORKBOARD_BS: { pos: [b8.x, b8.z + b8.d * 0.5 + 1.8], yaw: 1.57, pitch: 0.02, mode: 'first', interior: { room: 'Bookstore', local: [4.0, -1.62] }, label: 'Building 8 Kendall Bookstore Guestbook Corkboard' },
      TERM_LAB: { pos: [b6.x, b6.z + b6.d * 0.5 + 1.8], yaw: 1.98, pitch: 0.24, mode: 'first', interior: { room: 'JavaScript', local: [3.25, -8.15] }, label: 'Building 6 Hidden 1984 Green-Phosphor CRT Terminal' },
      TERM_LIB: { pos: [b2.x, b2.z - b2.d * 0.5 - 1.8], yaw: -1.25, pitch: 0.22, mode: 'first', interior: { room: 'Library', local: [-7.75, -2.35] }, label: 'Building 2 Learning Commons Hidden 1984 CRT Terminal' },
      DIVE_TOWER: { pos: [this.divingTower.towerX + 12.5, this.divingTower.towerZ + 12.0], yaw: -2.42, pitch: -0.18, mode: 'first', label: 'MDC Aquatic Center 10m Olympic Diving Tower' },
      DIVE_10M: { pos: [this.divingTower.towerX, this.divingTower.towerZ + 3.0], yaw: 3.14, pitch: 0.34, mode: 'third', dive10m: true, label: 'Standing on the 10-Meter Olympic High Dive' },
      PICKLEBALL: { pos: [this.pickleball.cx - 8.0, this.pickleball.cz + 14.0], yaw: 0.45, pitch: -0.06, mode: 'first', label: 'MDC Kendall Pickleball Club Courts (Racquet Sports Complex)' },
      PICKLEBALL_MATCH: { pos: [this.pickleball.cx, this.pickleball.cz + 10.0], yaw: 3.14, pitch: 0.14, mode: 'third', pickleballMatch: true, label: 'Active Pickleball Match vs. Alex' },
    };
    window.__mdcRefView = (id = 'A', weather = null) => {
      if (weather) this.applyWeatherPreset(weather, false);
      const v = views[String(id).toUpperCase()];
      if (!v) return Object.keys(views);
      if (this.divingTower?.isActive()) this.divingTower.exitToDeck();
      if (this.pickleball?.isActive()) this.pickleball.exitMatch();
      if (this.player.interiors?.active) this.player.interiors.leave?.();
      this.splashEl?.classList.add('hidden');
      this.exploreStore?.dismissScheduleCard?.();
      this.m1Ui?.syncScheduleAndPinUi?.();
      const p2 = to2D(v.pos[0], v.pos[1]);
      this.player.teleportTo2D(p2.x, p2.y, v.yaw);
      if (v.dive10m && this.divingTower) {
        this.divingTower.enterTower(3);
        return { id: String(id).toUpperCase(), label: v.label, weather: this.atmosphere.currentId };
      }
      if (v.pickleballMatch && this.pickleball) {
        this.pickleball.enterMatch();
        return { id: String(id).toUpperCase(), label: v.label, weather: this.atmosphere.currentId };
      }
      if (v.interior && this.player.interiors) {
        this.player.interiors.use();
        const suite = this.player.interiors.active;
        const rm = suite?.rooms?.find((r) => r.id === v.interior.room);
        if (suite && rm) {
          this.player.pos.copy(suite.group.localToWorld(new THREE.Vector3(rm.x + v.interior.local[0], 0, v.interior.local[1])));
        }
      }
      this.player.cameraMode = v.mode;
      this.player.camYaw = v.yaw;
      this.player.camPitch = v.pitch;
      this.player.avatar.visible = v.mode !== 'first';
      return { id: String(id).toUpperCase(), label: v.label, weather: this.atmosphere.currentId };
    };
    const params = new URLSearchParams(window.location.search);
    const rv = params.get('refView');
    if (rv) {
      const rw = params.get('refWeather') || 'noon';
      setTimeout(() => {
        window.__mdcRefView(rv, rw);
        if (params.get('refClean') === '1' && !this.cleanScreenshotMode) this.toggleCleanScreenshotMode(true);
      }, 450);
    }
  }

  _loadRecords() {
    try {
      const raw = localStorage.getItem(RECORDS_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  _saveRecords() {
    try {
      localStorage.setItem(RECORDS_KEY, JSON.stringify(this.records));
    } catch {}
  }

  _buildDom() {
    this.root = document.createElement('div');
    this.root.id = 'mdc3d-root';
    this.root.innerHTML = `
      <div id="mdc3d-canvas-wrap"></div>
      <div id="vc-binoculars" class="vc-binoculars"><div class="vc-bino-reticle"></div></div>
      <div id="vc-bubbles"></div>

      <!-- Elegant Open-World Temporary Location & Weather Intro (No opaque box!) -->
      <div id="vk-loc-notice" class="vk-loc-notice" aria-live="polite">
        <div id="vk-loc-notice-title" class="vk-loc-notice-title"></div>
        <div id="vk-loc-notice-sub" class="vk-loc-notice-sub"></div>
      </div>

      <!-- Subtle Temporary Wildlife / Plant Discovery Notification -->
      <div id="vk-discover-notice" class="vk-discover-notice" aria-live="polite">
        <div id="vk-discover-title" class="vk-discover-title"></div>
        <div id="vk-discover-sub" class="vk-discover-sub"></div>
      </div>

      <!-- Temporary Radio Change Notice (fades out after ~4s) -->
      <div id="vk-radio-notice" class="vk-radio-notice" aria-live="polite">
        <span class="vk-radio-notice-dot"></span>
        <div>
          <div id="vk-radio-notice-title" class="vk-radio-notice-title"></div>
          <div id="vk-radio-notice-sub" class="vk-radio-notice-sub"></div>
        </div>
      </div>

      <!-- Subtle One-Line Tutorial / Clean-View Whisper -->
      <div id="vk-whisper" class="vk-whisper" role="status" aria-live="polite"></div>

      <!-- Clean Screenshot Mode Invisible Bottom-Right Restore Button (for touch devices!) -->
      <button id="vk-clean-restore" class="vk-clean-restore" type="button" aria-label="Restore HUD" title="Restore HUD (H)"></button>

      <!-- Top Left: Pinned Destination Cue + Full-Mode-Only Persistent Info -->
      <div class="vc-top-left">
        <div class="vk-full-only vk-full-bar">
          <div class="vk-full-chip">
            <span id="vc-loc-name" class="vk-full-loc">FRED SHAW PLAZA</span>
            <span class="vk-full-sep">·</span>
            <span id="vc-weather-label">Vice Golden Hour</span>
            <span id="vc-heat-label" class="vk-full-temp">89°F</span>
          </div>
          <div class="vk-full-counters">
            <button id="vk-full-birds" class="vk-full-mini" type="button" title="Wildlife Guide (B)">Birds <span id="vc-bird-count">0/6</span></button>
            <button id="vk-full-flora" class="vk-full-mini" type="button" title="Plants Guide (P)">Plants <span id="vc-flora-count">0/8</span></button>
          </div>
        </div>
        <!-- Optional Subtle Next Class Reminder (Upper-Left, Exploration Only) -->
        <div id="vk-next-class" class="vk-next-class" role="region" aria-label="Next class reminder">
          <button id="vk-next-class-btn" class="vk-next-class-card" type="button" aria-expanded="false" aria-controls="vk-next-class-menu">
            <div class="vk-nc-top">
              <span id="vk-nc-kicker" class="vk-nc-kicker">NEXT CLASS</span>
              <span id="vk-nc-pin-dot" class="vk-nc-pin-dot" hidden title="Directions active"></span>
            </div>
            <div id="vk-nc-title" class="vk-nc-title">Programming</div>
            <div id="vk-nc-meta" class="vk-nc-meta">Prof. Freer · Building 6</div>
            <div id="vk-nc-sub" class="vk-nc-sub">Room 6120 &amp; JavaScript Lab</div>
          </button>
          <div id="vk-next-class-menu" class="vk-next-class-menu" role="menu">
            <button id="vk-nc-way" class="vk-nc-item" type="button" role="menuitem">Show the way</button>
            <button id="vk-nc-schedule" class="vk-nc-item" type="button" role="menuitem">View schedule</button>
            <button id="vk-nc-dismiss" class="vk-nc-item subtle" type="button" role="menuitem">Dismiss</button>
          </div>
        </div>
        <!-- Pinned Destination Cue (visible when destination is pinned & Next Class reminder is off) -->
        <div id="vk-pin-chip" class="vk-pin-chip" aria-live="polite">
          <span id="vk-pin-code" class="vk-pin-badge">BLDG 9</span>
          <span id="vk-pin-cue" class="vk-pin-cue">East side of Fred Shaw Plaza · Breezeway entrance</span>
          <button id="vk-pin-unpin" class="vk-pin-unpin" type="button" aria-label="Unpin destination" title="Unpin">✕</button>
        </div>
      </div>

      <!-- Dismissible Folded Schedule Card (First arrival on Fred Shaw Plaza) -->
      <div id="vk-schedule-card" class="vk-schedule-card" role="region" aria-label="Class schedule note">
        <div class="vk-sched-kicker">FOLDED SCHEDULE</div>
        <div class="vk-sched-title">Next class · Building 6 · Programming with Prof. Freer</div>
        <div class="vk-sched-sub">West side of Fred Shaw Plaza · McCarthy Hall. No timer—head over whenever you like.</div>
        <div class="vk-sched-actions">
          <button id="vk-sched-pin" class="vk-btn vk-btn-primary" type="button">Show the way</button>
          <button id="vk-sched-wander" class="vk-btn vk-btn-ghost" type="button">I'll wander</button>
        </div>
      </div>

      <!-- Top Center: Time Trial HUD (Competitive Mode ONLY!) -->
      <div id="vc-trial-banner" class="vc-trial-banner">
        <div id="vc-trial-name" class="vc-trial-name">TIME TRIAL</div>
        <div id="vc-trial-timer" class="vc-trial-timer">00.00</div>
        <div id="vc-trial-sub" class="vc-trial-sub">Head to the pink neon beacon!</div>
        <div class="vk-trial-stamina">
          <div class="vc-status-row" style="font-size:0.66rem;color:#cbd5e1;margin:6px 0 3px;">
            <span>STAMINA</span><span id="vc-stamina-pct">100%</span>
          </div>
          <div class="vc-bar-track"><div id="vc-stamina-bar" class="vc-bar-fill vc-bar-stamina" style="width:100%"></div></div>
        </div>
        <div id="vc-boost-wrap" style="display:none;margin-top:5px;">
          <div class="vc-status-row" style="font-size:0.66rem;color:#fde047;margin-bottom:3px;">
            <span>CAFECITO TURBO</span><span id="vc-boost-sec">3.0s</span>
          </div>
          <div class="vc-bar-track"><div id="vc-boost-bar" class="vc-bar-fill vc-bar-boost" style="width:100%"></div></div>
        </div>
        <div style="margin-top:7px;display:flex;gap:8px;justify-content:center;">
          <button id="vc-trial-restart" class="vc-pill-btn" style="padding:3px 10px;font-size:0.72rem;" type="button">↺ Retry (R)</button>
          <button id="vc-trial-exit" class="vc-pill-btn" style="padding:3px 10px;font-size:0.72rem;" type="button">✕ Free Roam</button>
        </div>
      </div>

      <!-- Top Right: Full-Mode-Only Student & Radio Strip -->
      <div class="vc-top-right vk-full-only">
        <div class="vk-full-chip">
          <span id="vc-char-name" style="font-weight:800;">MATEO "CAFECITO"</span>
        </div>
        <button id="vc-radio-widget" class="vk-full-radio" type="button" title="Switch Radio Station (N)">
          <span id="vc-radio-icon" style="display:none;"></span>
          <span id="vc-radio-title" class="vk-full-radio-name">FLASH FM 84.5</span>
          <span id="vc-radio-sub" class="vk-full-radio-sub">Vice City Synthwave</span>
        </button>
      </div>

      <!-- Contextual Vehicle Speedometer & Controls (Shown ONLY while operating a vehicle!) -->
      <div id="vk-vehicle-hud" class="vk-vehicle-hud" aria-live="polite">
        <span id="vc-speed-readout" class="vk-veh-speed">0 MPH</span>
        <span class="vk-veh-sep">·</span>
        <span id="vk-veh-name" class="vk-veh-name">Golf Cart</span>
        <span class="vk-veh-keys"><kbd>F</kbd> Exit · <kbd>H</kbd> Horn</span>
      </div>

      <!-- Bottom Left: Compact Circular Minimap -->
      <div class="vc-radar-wrap" title="MDC Kendall Map (Press I for full map)">
        <span class="vc-radar-n">N</span>
        <canvas id="vc-radar-canvas" width="220" height="220"></canvas>
      </div>

      <!-- Bottom Center-Right: Contextual Interaction Prompt & Full-Mode Controls Hint -->
      <div class="vc-bottom-right">
        <div class="vk-prompt-row">
          <button id="vk-switch-target" class="vk-switch-btn" type="button" title="Switch nearby action (Tab)">Tab</button>
          <button id="vc-interact-prompt" class="vc-interact-prompt" type="button"></button>
        </div>
        <div class="vc-controls-hint vk-full-only">
          <kbd>WASD</kbd> Walk · <kbd>Shift</kbd> Sprint · <kbd>E</kbd> Interact · <kbd>Tab</kbd> Switch · <kbd>I</kbd> Phone · <kbd>H</kbd> Clean View · <kbd>Esc</kbd> Menu
        </div>
      </div>

      <!-- Quiet Seated / Observing Bar (visible when sitting on bench or using binoculars) -->
      <div id="vc-seated-bar" class="vc-seated-bar">
        <button id="vk-btn-stand" class="vk-btn vk-btn-primary" type="button">Stand up (E)</button>
        <button id="vk-btn-seated-sip" class="vk-btn vk-btn-ghost" type="button" style="display:none;">☕ Sip Cafecito</button>
        <button id="vk-btn-seated-spot" class="vk-btn vk-btn-ghost" type="button" style="display:none;">Spot bird</button>
        <button id="vk-btn-seated-journal" class="vk-btn vk-btn-ghost" type="button">Phone (I)</button>
        <button id="vk-btn-seated-mute" class="vk-btn vk-btn-ghost" type="button">Audio</button>
      </div>

      <!-- Quiet Binoculars Exit Bar -->
      <div id="vk-bino-bar" class="vc-seated-bar">
        <button id="vk-btn-bino-exit" class="vk-btn vk-btn-primary" type="button">Exit Binoculars (Z / Esc)</button>
      </div>

      <!-- Subtle Accessible Sound Captions Strip -->
      <div id="vc-sound-caption" class="vc-sound-caption" role="status" aria-live="polite"></div>

      <!-- Non-Blocking Milestone 1 Interactive Panel (Architecture & Prof. Freer Mini-Class) -->
      <div id="vk-panel" class="vk-panel" role="dialog" aria-modal="false"></div>

      <!-- Mobile-First Dual-Thumb Virtual Joystick & Action Pad -->
      <div id="vc-mobile-controls" class="vc-mobile-controls">
        <div id="vc-joy-zone" class="vc-joy-zone" aria-label="Movement Joystick">
          <div id="vc-joy-base" class="vc-joy-base">
            <div id="vc-joy-knob" class="vc-joy-knob"></div>
          </div>
          <span class="vc-joy-hint">MOVE</span>
        </div>

        <div class="vc-mobile-actions">
          <button id="vc-m-switch" class="vc-mbtn vc-mbtn-mini" type="button" style="display:none;" aria-label="Switch action">⇄</button>
          <button id="vc-m-veh" class="vc-mbtn vc-mbtn-veh" type="button" style="display:none;">DRIVE</button>
          <button id="vc-m-horn" class="vc-mbtn vc-mbtn-mini" type="button" style="display:none;">HORN</button>
          <button id="vc-m-interact" class="vc-mbtn vc-mbtn-act" type="button" style="display:none;">ACT</button>
          <button id="vc-m-jump" class="vc-mbtn vc-mbtn-jump" type="button">JUMP</button>
          <button id="vc-m-sprint" class="vc-mbtn vc-mbtn-sprint" type="button">SPRINT</button>
        </div>
      </div>

      <!-- Celebratory Toast (Time Trials & System Alerts) -->
      <div id="vc-toast" class="vc-toast">
        <div id="vc-toast-title" class="vc-toast-title"></div>
        <div id="vc-toast-body" class="vc-toast-body"></div>
      </div>

      <!-- Modal Backdrop (Pause Menu & Time Trials) -->
      <div id="vc-modal-backdrop" class="vc-modal-backdrop">
        <div id="vc-modal-content" class="vc-modal"></div>
      </div>

      <!-- Refined Opening Screen: Leads with Explore Kendall, keeps Time Trials & Classic 1 click away -->
      <div id="vc-splash" class="vc-splash">
        <div class="vc-splash-kicker">MIAMI DADE COLLEGE · KENDALL CAMPUS</div>
        <h1 class="vc-splash-title">VICE KENDALL<br>BETWEEN CLASSES</h1>
        <p class="vc-splash-desc">
          You have an hour between classes on Fred Shaw Plaza. Sit under the pavilion, notice how the buildings handle Miami sun and rain, drop into Building 6—or jump straight into a campus time trial.
        </p>
        <div class="vc-splash-actions">
          <button id="vc-splash-start" class="vc-splash-cta" type="button">Explore Kendall</button>
          <button id="vc-splash-trials" class="vc-splash-sec" type="button">Time Trials</button>
          <button id="vc-splash-2d" class="vc-splash-link" type="button">Play 2D Classic</button>
        </div>
      </div>
    `;
    document.body.appendChild(this.root);

    this.canvasWrap = this.root.querySelector('#mdc3d-canvas-wrap');
    this.bubblesEl = this.root.querySelector('#vc-bubbles');
    this.binoEl = this.root.querySelector('#vc-binoculars');
    this.binoBarEl = this.root.querySelector('#vk-bino-bar');
    this.locNoticeEl = this.root.querySelector('#vk-loc-notice');
    this.locNoticeTitleEl = this.root.querySelector('#vk-loc-notice-title');
    this.locNoticeSubEl = this.root.querySelector('#vk-loc-notice-sub');
    this.discoverNoticeEl = this.root.querySelector('#vk-discover-notice');
    this.discoverNoticeTitleEl = this.root.querySelector('#vk-discover-title');
    this.discoverNoticeSubEl = this.root.querySelector('#vk-discover-sub');
    this.radioNoticeEl = this.root.querySelector('#vk-radio-notice');
    this.radioNoticeTitleEl = this.root.querySelector('#vk-radio-notice-title');
    this.radioNoticeSubEl = this.root.querySelector('#vk-radio-notice-sub');
    this.whisperEl = this.root.querySelector('#vk-whisper');
    this.cleanRestoreBtn = this.root.querySelector('#vk-clean-restore');
    this.vehicleHudEl = this.root.querySelector('#vk-vehicle-hud');
    this.vehicleNameEl = this.root.querySelector('#vk-veh-name');
    this.locNameEl = this.root.querySelector('#vc-loc-name');
    this.weatherLabelEl = this.root.querySelector('#vc-weather-label');
    this.heatLabelEl = this.root.querySelector('#vc-heat-label');
    this.birdCountEl = this.root.querySelector('#vc-bird-count');
    this.floraCountEl = this.root.querySelector('#vc-flora-count');
    this.charNameEl = this.root.querySelector('#vc-char-name');
    this.speedEl = this.root.querySelector('#vc-speed-readout');
    this.staminaPctEl = this.root.querySelector('#vc-stamina-pct');
    this.staminaBarEl = this.root.querySelector('#vc-stamina-bar');
    this.mobileStaminaBarEl = null;
    this.joyZoneEl = this.root.querySelector('#vc-joy-zone');
    this.joyBaseEl = this.root.querySelector('#vc-joy-base');
    this.joyKnobEl = this.root.querySelector('#vc-joy-knob');
    this.mInteractBtn = this.root.querySelector('#vc-m-interact');
    this.mSwitchBtn = this.root.querySelector('#vc-m-switch');
    this.mVehBtn = this.root.querySelector('#vc-m-veh');
    this.mHornBtn = this.root.querySelector('#vc-m-horn');
    this.mSprintBtn = this.root.querySelector('#vc-m-sprint');
    this.mJumpBtn = this.root.querySelector('#vc-m-jump');
    this.boostWrapEl = this.root.querySelector('#vc-boost-wrap');
    this.boostSecEl = this.root.querySelector('#vc-boost-sec');
    this.boostBarEl = this.root.querySelector('#vc-boost-bar');
    this.interactPromptEl = this.root.querySelector('#vc-interact-prompt');
    this.switchTargetBtn = this.root.querySelector('#vk-switch-target');
    this.scheduleCardEl = this.root.querySelector('#vk-schedule-card');
    this.nextClassEl = this.root.querySelector('#vk-next-class');
    this.nextClassBtnEl = this.root.querySelector('#vk-next-class-btn');
    this.nextClassMenuEl = this.root.querySelector('#vk-next-class-menu');
    this.pinChipEl = this.root.querySelector('#vk-pin-chip');
    this.seatedBarEl = this.root.querySelector('#vc-seated-bar');
    this.seatedSpotBtn = this.root.querySelector('#vk-btn-seated-spot');
    this.seatedSipBtn = this.root.querySelector('#vk-btn-seated-sip');
    this.seatedMuteBtn = this.root.querySelector('#vk-btn-seated-mute');
    this.captionEl = this.root.querySelector('#vc-sound-caption');
    this.studentTag = document.createElement('div');
    this.studentTag.className = 'vk-student-tag';
    this.studentTag.hidden = true;
    this.root.append(this.studentTag);
    this.tagPoint = new THREE.Vector3();
    this.vkPanelEl = this.root.querySelector('#vk-panel');
    this.radioIconEl = this.root.querySelector('#vc-radio-icon');
    this.radioTitleEl = this.root.querySelector('#vc-radio-title');
    this.radioSubEl = this.root.querySelector('#vc-radio-sub');
    this.toastEl = this.root.querySelector('#vc-toast');
    this.toastTitleEl = this.root.querySelector('#vc-toast-title');
    this.toastBodyEl = this.root.querySelector('#vc-toast-body');
    this.modalBackdrop = this.root.querySelector('#vc-modal-backdrop');
    this.modalContent = this.root.querySelector('#vc-modal-content');
    this.splashEl = this.root.querySelector('#vc-splash');
    this.trialBanner = this.root.querySelector('#vc-trial-banner');
    this.trialNameEl = this.root.querySelector('#vc-trial-name');
    this.trialTimerEl = this.root.querySelector('#vc-trial-timer');
    this.trialSubEl = this.root.querySelector('#vc-trial-sub');
    this.radarCanvas = this.root.querySelector('#vc-radar-canvas');
    this.radarCtx = this.radarCanvas.getContext('2d');
  }

  _clearAllInputs() {
    this.player.clearInputs();
    this.sprintToggled = false;
    if (this.mSprintBtn) this.mSprintBtn.classList.remove('active');
    if (this._resetJoyStickFn) this._resetJoyStickFn();
  }

  getPlayerPos2D() {
    return to2D(this.player.pos.x, this.player.pos.z);
  }

  _loadWeatherMode() {
    try {
      const v = localStorage.getItem('mdc.kendall.weatherMode.v1');
      return ['manual', 'live', 'live-clock'].includes(v) ? v : 'manual';
    } catch {
      return 'manual';
    }
  }

  _saveWeatherMode(mode) {
    this.weatherMode = mode;
    try {
      localStorage.setItem('mdc.kendall.weatherMode.v1', mode);
    } catch {}
  }

  async fetchLiveKendallWeather(forceRefresh = false) {
    try {
      const res = await fetch(`/api/kendall-weather.json${forceRefresh ? '?refresh=1' : ''}`, { cache: 'no-store' });
      if (!res.ok) return this.liveWeather;
      const data = await res.json();
      if (data && Number.isFinite(data.tempF)) {
        this.liveWeather = data;
      }
    } catch {}
    return this.liveWeather;
  }

  async applyLiveKendallWeather({ syncClock = false, savePref = true, showNotice = true } = {}) {
    const data = this.liveWeather || (await this.fetchLiveKendallWeather(false));
    if (!data) return null;
    if (syncClock && this.atmosphere.autoFlow) this.atmosphere.setAutoFlow(false);
    const mode = syncClock ? 'live-clock' : 'live';
    if (savePref) this._saveWeatherMode(mode);
    const p = this.atmosphere.applyCustomWeather({
      source: mode,
      name: data.condition || 'Live Kendall Weather',
      tempF: data.tempF,
      humidity: data.humidity,
      heatIndexF: data.heatIndexF,
      windMph: data.windMph,
      cloudCover: data.cloudCover,
      overlay: data.overlay || 'clear',
      hours: syncClock ? data.miamiHour : null,
    });
    this._syncWeatherUi(p);
    if (showNotice) {
      this.showLocationNotice(true);
    }
    if (p.id === 'sunshower') {
      this.m1Ui.showCaption('[Live Kendall rain falling on campus]', 4.5);
    }
    return p;
  }

  rollRandomWeather(showNotice = true) {
    if (this.atmosphere.autoFlow) this.atmosphere.setAutoFlow(false);
    this._saveWeatherMode('manual');
    const p = this.atmosphere.rollRandomMiamiWeather();
    this._syncWeatherUi(p);
    if (showNotice) {
      this.showLocationNotice(true);
    }
    if (p.id === 'sunshower') {
      this.m1Ui.showCaption('[Sudden Miami sunshower rolled in!]', 4.5);
    } else if (p.id === 'cold_front') {
      this.m1Ui.showCaption('[Rare Miami cold front — check under the trees for iguanas!]', 4.5);
    }
    return p;
  }

  applyWeatherPreset(presetId, showToast = false) {
    this._saveWeatherMode('manual');
    const p = this.atmosphere.applyPreset(presetId);
    this._syncWeatherUi(p);
    if (showToast) {
      this.showToast(`${p.icon} ${p.name.toUpperCase()}`, `${p.tempF}°F · ${p.humidity}% Humidity · Heat Index ${p.heatIndexF}°F`);
    }
    if (p.id === 'sunshower') {
      this.m1Ui.showCaption('[Warm Miami sunshower on concrete]', 4.5);
    }
    return p;
  }

  setTimeOfDay(hours) {
    if (this.weatherMode === 'live-clock') {
      this._saveWeatherMode('live');
      if (this.atmosphere.customWeather) this.atmosphere.customWeather.source = 'live';
    }
    const p = this.atmosphere.setTimeOfDay(hours);
    this._syncWeatherUi(p);
    return p;
  }

  setWeatherOverlay(overlay) {
    this._saveWeatherMode('manual');
    const p = this.atmosphere.setWeatherOverlay(overlay);
    this._syncWeatherUi(p);
    if (overlay === 'sunshower') {
      this.m1Ui.showCaption('[Warm Miami sunshower on concrete]', 4.5);
    }
    return p;
  }

  setAutoFlowTime(enabled) {
    this.atmosphere.setAutoFlow(enabled);
    this.phone?.syncStatus();
  }

  _bindEvents() {
    // Opening screen actions: Explore Kendall / Time Trials / 2D Classic
    const enterCampus = () => {
      this.splashEl.classList.add('hidden');
      this.audio.ensureStarted();
      this._clearAllInputs();
      this.m1Ui.syncScheduleAndPinUi();
      this._pokeImmersiveTrigger();
      setTimeout(() => this.showLocationNotice(true), 450);
    };
    this.root.querySelector('#vc-splash-start').addEventListener('click', () => {
      enterCampus();
    });
    this.root.querySelector('#vc-splash-trials').addEventListener('click', () => {
      enterCampus();
      this._openMissionsModal();
    });
    this.root.querySelector('#vc-splash-2d').addEventListener('click', () => {
      this.onSwitchTo2D();
    });

    // Folded schedule card actions (stores schedule in phone + brief unobtrusive hint!)
    const afterScheduleDismiss = () => {
      this.m1Ui.syncScheduleAndPinUi();
      this.showWhisper(
        this.isMobile
          ? 'Schedule saved to your phone · Tap the phone icon anytime'
          : 'Schedule saved to your phone · Press I anytime',
        4800
      );
    };
    this.root.querySelector('#vk-sched-pin').addEventListener('click', () => {
      this.exploreStore.setPinnedDestination('bldg9.class');
      this.exploreStore.dismissScheduleCard();
      afterScheduleDismiss();
    });
    this.root.querySelector('#vk-sched-wander').addEventListener('click', () => {
      this.exploreStore.dismissScheduleCard();
      afterScheduleDismiss();
    });
    this.root.querySelector('#vk-pin-unpin').addEventListener('click', () => {
      this.exploreStore.setPinnedDestination(null);
      this.m1Ui.syncScheduleAndPinUi();
    });

    // Optional Next Class Reminder: click/tap card to reveal quiet actions
    this.nextClassBtnEl.addEventListener('click', (e) => {
      e.stopPropagation();
      this.m1Ui.toggleNextClassMenu();
    });
    this.nextClassMenuEl.addEventListener('click', (e) => {
      e.stopPropagation();
    });
    this.root.querySelector('#vk-nc-way').addEventListener('click', () => {
      const destId = this.m1Ui.activeNextClassDestId;
      if (destId) {
        const cur = this.exploreStore.get().pinnedDestination;
        this.exploreStore.setPinnedDestination(cur === destId ? null : destId);
        this.m1Ui.closeNextClassMenu();
        this.m1Ui.syncScheduleAndPinUi();
      }
    });
    this.root.querySelector('#vk-nc-schedule').addEventListener('click', () => {
      this.m1Ui.closeNextClassMenu();
      this.phone.open('schedule');
    });
    this.root.querySelector('#vk-nc-dismiss').addEventListener('click', () => {
      this.setNextClassReminder(false, true);
      this.showWhisper('Next Class reminder hidden · Re-enable in Phone › Settings', 3800);
    });
    document.addEventListener('pointerdown', (e) => {
      if (this.m1Ui.nextClassMenuOpen && !this.nextClassEl.contains(e.target)) {
        this.m1Ui.closeNextClassMenu();
      }
    });

    // Clean Screenshot Mode tap-to-restore corner
    this.cleanRestoreBtn.addEventListener('click', () => {
      if (this.cleanScreenshotMode) this.toggleCleanScreenshotMode(false);
    });

    // Seated bar & binoculars quiet exit actions
    this.root.querySelector('#vk-btn-stand').addEventListener('click', () => {
      if (this.player.standUp(false)) {
        this.m1Ui.syncSeatedUi(false);
        this._clearAllInputs();
      }
    });
    this.root.querySelector('#vk-btn-seated-journal').addEventListener('click', () => {
      this.phone.open('journal');
    });
    this.seatedSipBtn?.addEventListener('click', () => {
      const sip = this.player.sipDrink();
      if (sip) {
        this.audio.playPickup('cafecito');
        this.m1Ui.showCaption(
          sip.finished
            ? `[Finished your ${sip.label} — refreshed!]`
            : `[Warm sip of ${sip.label}]`,
          3.2
        );
      }
    });
    this.seatedSpotBtn.addEventListener('click', () => {
      const bird = this.life.findSpottableBird(
        this.player.pos, this.camera, this.player.binoculars,
        [this.m1Scenes.getVignetteIbis()].filter(Boolean)
      );
      if (bird) {
        const res = this.life.spotBird(bird);
        this._handleWildlifeSpotResult(res);
      }
    });
    this.seatedMuteBtn.addEventListener('click', () => {
      this._toggleMute();
    });
    this.root.querySelector('#vk-btn-bino-exit').addEventListener('click', () => {
      this._toggleBinoculars(false);
    });

    // Target switcher (desktop & mobile)
    this.switchTargetBtn.addEventListener('click', () => this._cycleTarget());
    this.mSwitchBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this._cycleTarget();
    });

    // Full-mode optional click hooks (birds, plants, radio)
    this.root.querySelector('#vk-full-birds')?.addEventListener('click', () => {
      this.audio.ensureStarted();
      this.phone.open('wildlife');
    });
    this.root.querySelector('#vk-full-flora')?.addEventListener('click', () => {
      this.audio.ensureStarted();
      this.phone.open('plants');
    });
    this.root.querySelector('#vc-radio-widget')?.addEventListener('click', () => {
      this.audio.ensureStarted();
      this._cycleRadio();
    });

    // Clicking the compact circular minimap opens the Smartphone Campus Map app!
    this.root.querySelector('.vc-radar-wrap')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.audio.ensureStarted();
      this.phone.open('map');
    });

    // Wake immersive phone trigger when pointer nears bottom-right corner
    window.addEventListener('pointermove', (e) => {
      if (this.hudPrefs.hudMode === 'immersive' && !this.phone.isOpen) {
        if (e.clientX > window.innerWidth - 130 && e.clientY > window.innerHeight - 130) {
          this._pokeImmersiveTrigger();
        }
      }
    }, { passive: true });

    // Context interact button (clickable too!)
    this.interactPromptEl.addEventListener('click', () => {
      this.audio.ensureStarted();
      if (this.interactPromptEl.dataset.action === 'vehicle') {
        this._handleVehicleToggle();
      } else {
        this._handleInteract();
      }
    });

    // Time trial buttons
    this.root.querySelector('#vc-trial-restart').addEventListener('click', () => {
      if (this.activeTrip) this.startTrip(this.activeTrip.id);
    });
    this.root.querySelector('#vc-trial-exit').addEventListener('click', () => {
      this.stopTrip();
    });

    // Close modal on backdrop click
    this.modalBackdrop.addEventListener('click', (e) => {
      if (e.target === this.modalBackdrop) this.modalBackdrop.classList.remove('open');
    });

    // Multi-Touch Safe Camera Look (tracks independent pointerId so Left Joystick + Right Look work simultaneously!)
    let lookPointerId = null;
    let lastX = 0;
    let lastY = 0;
    this.canvasWrap.addEventListener('pointerdown', (e) => {
      if (!this.running || this.phone.isOpen) return;
      this.audio.ensureStarted();
      if (lookPointerId !== null || this.m1Ui.activeOverlay === 'classmate') return;
      lookPointerId = e.pointerId;
      this.player.isPointerDragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    });
    window.addEventListener('pointermove', (e) => {
      if (!this.running || this.phone.isOpen) return;
      if (this.m1Ui.activeOverlay === 'classmate') return;
      if (document.pointerLockElement === this.renderer.domElement) {
        this.player.onMouseDelta(e.movementX, e.movementY);
      } else if (lookPointerId === e.pointerId && this.player.isPointerDragging) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        lastX = e.clientX;
        lastY = e.clientY;
        const mult = e.pointerType === 'touch' ? 1.55 : 1.0;
        this.player.onMouseDelta(dx * mult, dy * mult);
      }
    });
    const endLook = (e) => {
      if (lookPointerId === e.pointerId) {
        lookPointerId = null;
        this.player.isPointerDragging = false;
      }
    };
    window.addEventListener('pointerup', endLook);
    window.addEventListener('pointercancel', endLook);
    this.canvasWrap.addEventListener('wheel', (e) => {
      if (!this.running || this.phone.isOpen) return;
      this.player.onWheel(e.deltaY);
    }, { passive: true });

    // Multi-Touch Safe Left-Thumb Analog Virtual Joystick!
    let joyPointerId = null;
    let joyOriginX = 0;
    let joyOriginY = 0;
    const JOY_MAX_R = 46;

    const updateJoyStick = (clientX, clientY) => {
      const dx = clientX - joyOriginX;
      const dy = clientY - joyOriginY;
      const dist = Math.hypot(dx, dy);
      const clamped = Math.min(JOY_MAX_R, dist);
      const ang = Math.atan2(dy, dx);
      const kx = Math.cos(ang) * clamped;
      const ky = Math.sin(ang) * clamped;
      this.joyKnobEl.style.transform = `translate(${kx}px, ${ky}px)`;
      const norm = clamped / JOY_MAX_R;
      this.player.touchMove.x = Math.cos(ang) * norm;
      this.player.touchMove.y = -Math.sin(ang) * norm; // Up on joystick = forward!
    };

    const resetJoyStick = () => {
      joyPointerId = null;
      this.joyKnobEl.style.transform = 'translate(0px, 0px)';
      this.joyBaseEl.classList.remove('active');
      this.player.touchMove.x = 0;
      this.player.touchMove.y = 0;
    };
    this._resetJoyStickFn = resetJoyStick;

    this.joyZoneEl.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.audio.ensureStarted();
      if (joyPointerId !== null) return;
      joyPointerId = e.pointerId;
      this.joyZoneEl.setPointerCapture?.(e.pointerId);
      const rect = this.joyBaseEl.getBoundingClientRect();
      joyOriginX = rect.left + rect.width * 0.5;
      joyOriginY = rect.top + rect.height * 0.5;
      this.joyBaseEl.classList.add('active');
      updateJoyStick(e.clientX, e.clientY);
    });
    this.joyZoneEl.addEventListener('pointermove', (e) => {
      if (e.pointerId !== joyPointerId) return;
      e.preventDefault();
      updateJoyStick(e.clientX, e.clientY);
    });
    this.joyZoneEl.addEventListener('pointerup', (e) => {
      if (e.pointerId === joyPointerId) resetJoyStick();
    });
    this.joyZoneEl.addEventListener('pointercancel', (e) => {
      if (e.pointerId === joyPointerId) resetJoyStick();
    });
    window.addEventListener('pointerup', (e) => {
      if (e.pointerId === joyPointerId) resetJoyStick();
    });
    window.addEventListener('pointercancel', (e) => {
      if (e.pointerId === joyPointerId) resetJoyStick();
    });
    window.addEventListener('blur', resetJoyStick);

    // Right-Thumb Mobile Action Buttons
    this.mSprintBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.audio.ensureStarted();
      this.sprintToggled = !this.sprintToggled;
      this.player.touchSprint = this.sprintToggled;
      this.mSprintBtn.classList.toggle('active', this.sprintToggled);
    });
    this.mJumpBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.audio.ensureStarted();
      this.player.keys.add('Space');
      setTimeout(() => this.player.keys.delete('Space'), 110);
    });
    this.mInteractBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.audio.ensureStarted();
      this._handleInteract();
    });
    this.mVehBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.audio.ensureStarted();
      this._handleVehicleToggle();
    });
    this.mHornBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.audio.ensureStarted();
      this.audio.playHorn();
    });

    // Keyboard Controls (only active while 3D mode is running!)
    this._onKeyDown = (e) => {
      if (!this.running) return;
      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') {
        if (e.code === 'Escape') {
          document.activeElement.blur();
          if (this.m1Ui.isAnyOverlayOpen()) this.m1Ui.closeActiveOverlay();
        }
        return;
      }
      if (this.modalBackdrop.classList.contains('open')) {
        if (e.code === 'Escape') this.modalBackdrop.classList.remove('open');
        return;
      }
      if (!this.splashEl.classList.contains('hidden')) {
        if (e.code === 'Enter' || e.code === 'Space') {
          this.splashEl.classList.add('hidden');
          this.audio.ensureStarted();
          this.m1Ui.syncScheduleAndPinUi();
          this._pokeImmersiveTrigger();
          setTimeout(() => this.showLocationNotice(true), 450);
        }
        return;
      }

      // Clean Screenshot Mode restore/toggle (F2 anytime; H when on foot!)
      if (!e.repeat && (e.code === 'F2' || (e.code === 'KeyH' && !this.player.activeVehicle && !this.phone.isOpen && !this.m1Ui.isAnyOverlayOpen()))) {
        e.preventDefault();
        this.toggleCleanScreenshotMode();
        return;
      }
      if (this.cleanScreenshotMode && e.code === 'Escape') {
        this.toggleCleanScreenshotMode(false);
        return;
      }

      // Virtual Smartphone intercepts keyboard cleanly so character never walks accidentally!
      if (this.phone.isOpen) {
        if (e.repeat) return;
        if (e.code === 'Escape') {
          e.preventDefault();
          this.phone.handleEscape();
        } else if (e.code === 'KeyI' || e.code === 'Backquote') {
          e.preventDefault();
          this.phone.close();
        } else if (e.code === 'KeyJ') {
          e.preventDefault();
          this.phone.toggle('journal');
        } else if (e.code === 'KeyB') {
          e.preventDefault();
          this.phone.toggle('wildlife');
        } else if (e.code === 'KeyP') {
          e.preventDefault();
          this.phone.toggle('plants');
        }
        return;
      }

      if (e.altKey && e.shiftKey && e.code === 'KeyM' && !e.repeat) {
        e.preventDefault();
        this.toggleSpatialDebug();
        return;
      }
      if (!e.repeat && this.divingTower?.isActive()) {
        if (this.divingTower.handleKeyDown(e)) return;
      }
      if (!e.repeat && this.pickleball?.isActive()) {
        if (this.pickleball.handleKeyDown(e)) return;
      }
      if (e.code==='KeyE' && this.m1Ui.activeOverlay==='freer' && this.player.interiors.target()?.wing?.code==='9') {
        if (!e.repeat) {
          this.m1Ui.closeActiveOverlay();
          this._handleInteract();
        }
        return;
      }
      if (this.photos.active) {
        this.photos.key(e);
        return;
      }
      if (this.player.attendance.seat && !this.m1Ui.isAnyOverlayOpen()) {
        this.player.attendance.key(e);
        return;
      }
      if (e.code==='KeyC' && !e.altKey && !e.ctrlKey && !e.metaKey && !e.repeat) {
        this.photos.open();
        return;
      }
      if (this.m1Ui.activeOverlay === 'classmate' && !e.altKey && !e.ctrlKey && !e.metaKey && /^[1-4]$/.test(e.key)) {
        e.preventDefault();
        if (!e.repeat) this.vkPanelEl.querySelector('[data-reply="' + e.key + '"]')?.click();
        return;
      }
      // Close active non-blocking overlay on Escape
      if (this.m1Ui.isAnyOverlayOpen() && e.code === 'Escape') {
        this.m1Ui.closeActiveOverlay();
        return;
      }

      this.audio.ensureStarted();
      if (this.m1Ui.activeOverlay === 'classmate') {
        if (e.code === 'Tab') {
          const buttons = [...this.vkPanelEl.querySelectorAll('button')];
          const i = buttons.indexOf(document.activeElement);
          e.preventDefault();
          buttons[(i + (e.shiftKey ? -1 : 1) + buttons.length) % buttons.length].focus();
        }
        return;
      }
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) {
        if (!this.m1Ui.isAnyOverlayOpen() || e.code === 'Tab') {
          if (e.code !== 'Tab' || !this.m1Ui.isAnyOverlayOpen()) e.preventDefault();
        }
      }
      if (!this.m1Ui.isBlockingMovement()) {
        this.player.keys.add(e.code);
      }

      if (e.repeat) return;
      if (e.code === 'Tab' && !this.m1Ui.isAnyOverlayOpen() && this.availableTargets.length > 1) {
        e.preventDefault();
        this._cycleTarget();
      } else if ((e.code === 'KeyI' || e.code === 'Backquote') && !this.m1Ui.isAnyOverlayOpen()) {
        e.preventDefault();
        this.phone.toggle();
      } else if (e.code === 'KeyV' && !this.player.seatedBench) this._toggleCamera();
      else if (e.code === 'KeyT') this._cycleWeather();
      else if (e.code === 'KeyN') this._cycleRadio();
      else if (e.code === 'KeyZ') this._toggleBinoculars();
      else if (e.code === 'KeyF' && !this.m1Ui.isAnyOverlayOpen()) this._handleVehicleToggle();
      else if (e.code === 'KeyE' && !this.m1Ui.isAnyOverlayOpen()) this._handleInteract();
      else if (e.code === 'KeyJ' && !this.m1Ui.isAnyOverlayOpen()) this.phone.open('journal');
      else if (e.code === 'KeyH' && this.player.activeVehicle) this.audio.playHorn();
      else if (e.code === 'KeyM') this._toggleMute();
      else if (e.code === 'KeyR' && this.activeTrip) {
        this.startTrip(this.activeTrip.id);
      } else if (e.code === 'KeyB' && !this.m1Ui.isAnyOverlayOpen()) {
        this.phone.open('wildlife');
      } else if (e.code === 'KeyP' && !this.m1Ui.isAnyOverlayOpen()) {
        this.phone.open('plants');
      } else if (e.code === 'Escape') {
        if (this.m1Ui.nextClassMenuOpen) {
          this.m1Ui.closeNextClassMenu();
        } else if (this.player.seatedBench) {
          this.player.standUp(false);
          this.m1Ui.syncSeatedUi(false);
        } else if (this.player.binoculars) {
          this._toggleBinoculars(false);
        } else {
          this._openPauseModal();
        }
      }
    };

    this._onKeyUp = (e) => {
      this.player.keys.delete(e.code);
    };

    this._onWindowBlur = () => {
      this._clearAllInputs();
    };
    this._onVisibilityChange = () => {
      if (document.hidden) this._clearAllInputs();
    };

    this._onResize = () => {
      if (!this.running) return;
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      if (this._lastW === w && this._lastH === h) return;
      this._lastW = w;
      this._lastH = h;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      if (this.composer) {
        this.composer.setSize(w, h);
        if (this.bloomPass) {
          this.bloomPass.setSize(Math.max(256, Math.floor(w * 0.5)), Math.max(256, Math.floor(h * 0.5)));
        }
      }
    };

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onWindowBlur);
    document.addEventListener('visibilitychange', this._onVisibilityChange);
    window.addEventListener('resize', this._onResize);
  }

  _toggleMute() {
    const m = this.audio.setMuted(!this.audio.muted);
    if (this.seatedMuteBtn) this.seatedMuteBtn.textContent = m ? 'Muted' : 'Audio';
    if (m && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try { window.speechSynthesis.cancel(); } catch {}
    }
    this.showWhisper(m ? 'Audio muted' : 'Audio on', 1600);
    return m;
  }

  _cycleWeather() {
    const p = this.atmosphere.cyclePreset();
    this._syncWeatherUi(p);
    this.showLocationNotice(true);
    if (p.id === 'sunshower') {
      this.m1Ui.showCaption('[Warm Miami sunshower on concrete]', 4.5);
    }
  }

  _syncWeatherUi(p) {
    if (this.weatherLabelEl) this.weatherLabelEl.textContent = p.name;
    if (this.heatLabelEl) this.heatLabelEl.textContent = `${p.tempF}°F`;
    if (this.bloomPass) this.bloomPass.strength = p.bloomStrength;
    this.phone?.syncStatus();
  }

  _toggleCamera() {
    const mode = this.player.toggleCameraMode();
    this.showWhisper(mode === 'first' ? 'First-person camera' : 'Third-person camera', 1600);
  }

  _toggleBinoculars(force = null) {
    const on = this.player.toggleBinoculars(force);
    this.binoEl.classList.toggle('active', on);
    this.root.classList.toggle('is-observing', on);
    this.binoBarEl?.classList.toggle('visible', on);
    if (on) this.showWhisper('Aim at palms, lakes, or the sky to spot wildlife', 2800);
  }

  _cycleRadio() {
    const st = this.audio.cycleStation();
    this._syncRadioUi();
    this.showRadioNotice(st);
  }

  _syncRadioUi() {
    const st = this.audio.getStation();
    if (this.radioIconEl) this.radioIconEl.textContent = st.icon;
    if (this.radioTitleEl) this.radioTitleEl.textContent = st.name;
    if (this.radioSubEl) this.radioSubEl.textContent = st.genre;
  }

  _syncBirdCounter() {
    this.birdCountEl.textContent = `${this.life.spottedSpecies.size}/${BIRD_SPECIES.length}`;
  }

  _syncFloraCounter() {
    this.floraCountEl.textContent = `${this.life.spottedFlora.size}/${FLORA_SPECIES.length}`;
  }

  _syncCharUi() {
    const c = this.player.charDef;
    this.charNameEl.textContent = `${c.name.split(' ')[0].toUpperCase()} ${c.nickname.toUpperCase()}`;
  }

  _handleVehicleToggle() {
    if (this.player.seatedBench) return;
    const allow = this.trialState === 'free';
    const res = this.player.tryToggleVehicle(allow);
    if (!res) {
      if (!allow) this.showToast('ON-FOOT TIME TRIAL', 'Campus Dash records are on foot — exit to Free Roam to drive vehicles.');
      return;
    }
    this._clearAllInputs();
    this._syncVehicleHud();
    if (res.action === 'enter') {
      this.audio.playHorn();
    }
  }

  _syncVehicleHud() {
    const v = this.player.activeVehicle;
    const show = Boolean(v) && (this.hudPrefs.hudMode !== 'immersive' || this.hudPrefs.immersiveVehicleSpeed);
    this.vehicleHudEl?.classList.toggle('visible', show);
    if (v && this.vehicleNameEl) this.vehicleNameEl.textContent = v.label;
  }

  _cycleTarget() {
    if (this.availableTargets.length <= 1) return;
    this.selectedTargetIdx = (this.selectedTargetIdx + 1) % this.availableTargets.length;
    this.manualTarget = this.availableTargets[this.selectedTargetIdx].id;
    this._renderContextPrompt();
  }

  _handleWildlifeSpotResult(res) {
    if (!res) return;
    if (res.kind === 'bird') {
      this._syncBirdCounter();
      this.showDiscoveryNotice(
        res.species.name,
        res.isNew ? 'Added to your wildlife guide.' : `${res.species.spanish} · ${res.species.fact}`
      );
    } else if (res.kind === 'flora') {
      this._syncFloraCounter();
      this.showDiscoveryNotice(
        res.species.name,
        res.isNew ? 'Added to your plant guide.' : `${res.species.latin} · ${res.species.fact}`
      );
    }
  }

  _handleInteract() {
    if (this.player.attendance.seat) return this.player.attendance.stand();
    if (this.m1Ui.isAnyOverlayOpen()) return;
    if (this.trialState !== 'free' || this.player.activeVehicle) return;

    // Check the live doorway before using the throttled list of nearby people.
    if (this.player.interiors.target() || this.availableTargets[this.selectedTargetIdx]?.kind === 'door') {
      this.player.interiors.use();
      this._clearAllInputs();
      this.availableTargets = [];
      this._contextCheckTimer = 0;
      this._lastRenderedPromptKey = '';
      return;
    }
    const chair = this.availableTargets[this.selectedTargetIdx];
    if (chair?.kind === 'terminal') return this.retroTerminal.open(chair.data);
    if (chair?.kind === 'corkboard') return this.corkboards.open(chair.data);
    if (chair?.kind === 'shop') return this.bookstore.open(chair.data);
    if (chair?.kind === 'counter') return this.player.interiors.active?.life.food?.order(this,chair.data);
    if (chair?.kind === 'chair') return this.player.attendance.sit(chair.data);
    if (this.player.interiors.active && this.availableTargets[this.selectedTargetIdx]?.kind !== 'classmate') return;

    // If seated, pressing E stands up (unless user explicitly switched target to bird)
    if (this.player.seatedBench) {
      const target = this.availableTargets[this.selectedTargetIdx];
      if (target && target.kind === 'bird') {
        const res = this.life.spotBird(target.data);
        this._handleWildlifeSpotResult(res);
        return;
      }
      if (this.player.standUp(false)) {
        this.m1Ui.syncSeatedUi(false);
        this._clearAllInputs();
      }
      return;
    }

    const target = this.availableTargets[this.selectedTargetIdx];
    if (!target) {
      const res = this.life.interactNearest(this.player.pos, this.camera, this.player.binoculars);
      this._handleWildlifeSpotResult(res);
      return;
    }

    if (target.kind === 'diving_tower') {
      this.divingTower.enterTower(3);
    } else if (target.kind === 'pickleball') {
      this.pickleball.enterMatch();
    } else if (target.kind === 'classmate') {
      if (target.data.group.visible && target.data.group.position.distanceTo(this.player.pos) <= 3.9) {
        openStudentChat(this.m1Ui, target.data);
      }
    } else if (target.kind === 'joinClass') {
      this.m1Ui.openFreerMiniClass({ standaloneSandbox: false });
    } else if (target.kind === 'architecture') {
      this.m1Ui.openArchitectureEncounter();
    } else if (target.kind === 'bench') {
      if (this.player.sitOnBench(this.m1Scenes.getBenchInfo())) {
        this.exploreStore.recordBenchSit();
        this.m1Ui.syncSeatedUi(true);
        this.m1Ui.showCaption('[Palm fronds rustling across Fred Shaw Plaza]', 4.5);
      }
    } else if (target.kind === 'bird') {
      const res = this.life.spotBird(target.data);
      this._handleWildlifeSpotResult(res);
    } else if (target.kind === 'flora') {
      const res = this.life.spotFlora(target.data);
      this._handleWildlifeSpotResult(res);
    } else if (target.kind === 'npc') {
      this.life._triggerNpcLine(target.data, true);
    } else if (target.kind === 'daily_reporter') {
      this._openReporterModal(target.data);
    } else if (target.kind === 'daily_club') {
      this.audio.playPickup('water');
      this.showToast(`🎪 ${target.data.name}`, target.data.pitch, 5200);
    } else if (target.kind === 'daily_food_giveaway') {
      this.audio.playBirdSpottedFanfare();
      if (target.data.prop === 'pastelitos') {
        this.player.giveDrink('cafecito', 'Free Colada Cafecito');
      }
      this.showToast(`🍕 ${target.data.title}`, target.data.snackMsg, 4800);
    } else if (target.kind === 'daily_cafe') {
      this.audio.playPickup('cafecito');
      this.player.giveDrink(target.data.style, target.data.label);
      this.showToast(`☕ ${target.data.label}`, `Fresh from ${target.data.title} — stroll campus or sit on any bench to enjoy it!`, 4600);
    } else if (target.kind === 'daily_bench') {
      if (this.player.sitOnBench(target.data.benchInfo)) {
        this.exploreStore.recordBenchSit();
        this.m1Ui.syncSeatedUi(true);
        this.m1Ui.showCaption(target.data.caption || '[Taking a quiet moment on Kendall Campus]', 4.5);
      }
    } else if (target.kind === 'daily_voting') {
      this._openVotingModal();
    } else if (target.kind === 'daily_music') {
      this.audio.playAcousticJamChord(0, 0.14);
      this.showToast('🎸 Building M Performing Arts Practice', 'Students rehearsing acoustic & jazz grooves under Building M\'s soaring south pilotis.', 4200);
    } else if (target.kind === 'daily_telescope') {
      this._openTelescopeModal();
    } else if (target.kind === 'daily_live_event') {
      this._openLiveEventModal(target.data);
    }
  }

  _openLiveEventModal(ev) {
    this._clearAllInputs();
    this.modalContent.innerHTML = `
      <div class="vc-modal-header">
        <div>
          <div class="vc-modal-title"><span>📅</span><span class="vc-grad-text">${ev.title}</span></div>
          <div style="font-size:0.82rem;color:#fde047;margin-top:2px;">${ev.isToday ? 'Happening Today' : ev.dateLabel}${ev.timeLabel ? ` · ${ev.timeLabel}` : ''} · ${ev.room || 'MDC Kendall Campus'}</div>
        </div>
        <button class="vc-pill-btn" id="vc-close-modal" type="button">✕ Close</button>
      </div>
      <div class="vc-card" style="cursor:default;margin-top:10px;">
        <div style="font-size:0.74rem;font-weight:800;letter-spacing:0.1em;color:#38bdf8;margin-bottom:6px;">OFFICIAL MDC KENDALL CALENDAR</div>
        <p style="font-size:0.9rem;line-height:1.5;color:#e2e8f0;margin:0 0 12px 0;">${ev.description || 'Official Miami Dade College Kendall Campus event.'}</p>
        ${ev.url ? `<a href="${ev.url}" target="_blank" rel="noopener noreferrer" class="vc-pill-btn" style="display:inline-block;text-decoration:none;background:#0e4eb8;color:#fff;">Open on calendar.mdc.edu ↗</a>` : ''}
      </div>
    `;
    this.modalContent.querySelector('#vc-close-modal').addEventListener('click', () => {
      this.modalBackdrop.classList.remove('open');
    });
    this.modalBackdrop.classList.add('open');
  }

  _openReporterModal(info) {
    const edition = this.dailyLife.buildReporterFrontPage(this.atmosphere.currentId, this.events?.activeEvent);
    this._clearAllInputs();
    this.modalContent.innerHTML = `
      <div style="background:#f7f2e7;color:#14181f;border-radius:12px;padding:18px 20px;font-family:Georgia,serif;">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px double #1e3a8a;padding-bottom:10px;margin-bottom:12px;">
          <div>
            <div style="font:800 0.72rem/1 sans-serif;letter-spacing:0.14em;color:#0e3f9c;">MIAMI DADE COLLEGE · KENDALL CAMPUS · ${info?.place || 'CAMPUS EDITION'}</div>
            <div style="font-size:1.75rem;font-weight:900;letter-spacing:0.04em;color:#0f172a;margin-top:2px;">The Reporter</div>
          </div>
          <button class="vc-pill-btn" id="vc-close-modal" type="button" style="background:#0f172a;color:#fff;">✕ Close</button>
        </div>
        <div style="font-size:1.22rem;font-weight:900;line-height:1.22;color:#0f172a;margin-bottom:6px;">${edition.headline}</div>
        <div style="font-size:0.88rem;font-style:italic;color:#334155;margin-bottom:10px;">${edition.deck}</div>
        <p style="font-size:0.9rem;line-height:1.5;color:#1e293b;margin:0 0 12px 0;">${edition.story}</p>
        ${edition.liveUrl ? `<div style="margin-bottom:12px;"><a href="${edition.liveUrl}" target="_blank" rel="noopener noreferrer" style="font:700 0.82rem/1 sans-serif;color:#0e3f9c;text-decoration:underline;">Read full story on mdcthereporter.com ↗</a></div>` : ''}
        <div style="border-top:1px solid #cbd5e1;padding-top:10px;">
          <div style="font:800 0.72rem/1 sans-serif;letter-spacing:0.1em;color:#0e3f9c;margin-bottom:6px;">CAMPUS BRIEFS</div>
          ${edition.briefs.map((b) => `<div style="font:500 0.82rem/1.4 sans-serif;color:#334155;margin-bottom:5px;">• ${b}</div>`).join('')}
        </div>
      </div>
    `;
    this.modalContent.querySelector('#vc-close-modal').addEventListener('click', () => {
      this.modalBackdrop.classList.remove('open');
    });
    this.modalBackdrop.classList.add('open');
  }

  _openVotingModal() {
    this._clearAllInputs();
    this.modalContent.innerHTML = `
      <div class="vc-modal-header">
        <div>
          <div class="vc-modal-title"><span>🗳️</span><span class="vc-grad-text">BUILDING M EARLY VOTING · MOCK CAMPUS BALLOT</span></div>
          <div style="font-size:0.8rem;color:#cbd5e1;">Miami-Dade Kendall Campus · Vote Here · Vote Aquí · Vote Isit</div>
        </div>
        <button class="vc-pill-btn" id="vc-close-modal" type="button">✕ Close</button>
      </div>
      <div style="display:flex;flex-direction:column;gap:12px;margin-top:8px;">
        <div class="vc-card" style="cursor:default;">
          <div style="font-weight:800;margin-bottom:6px;">1. Should Kendall's Green Iguanas receive official MDC SharkCards?</div>
          <label style="display:block;font-size:0.84rem;margin-bottom:4px;cursor:pointer;"><input type="radio" name="vk_ballot_1" value="yes" checked> Yes — they attend more outdoor lectures than anyone</label>
          <label style="display:block;font-size:0.84rem;cursor:pointer;"><input type="radio" name="vk_ballot_1" value="no"> No — only if they promise to move off the Building 2 steps</label>
        </div>
        <div class="vc-card" style="cursor:default;">
          <div style="font-weight:800;margin-bottom:6px;">2. Unofficial Mayor of MDC Kendall Wildlife?</div>
          <label style="display:block;font-size:0.84rem;margin-bottom:4px;cursor:pointer;"><input type="radio" name="vk_ballot_2" value="duck" checked> Muscovy Duck (fearless right-of-way)</label>
          <label style="display:block;font-size:0.84rem;margin-bottom:4px;cursor:pointer;"><input type="radio" name="vk_ballot_2" value="ibis"> American White Ibis (pastelito inspector)</label>
          <label style="display:block;font-size:0.84rem;cursor:pointer;"><input type="radio" name="vk_ballot_2" value="lizard"> Curly-Tailed Lizard (campus sprinter)</label>
        </div>
        <button class="vc-pill-btn" id="vk-cast-ballot-btn" type="button" style="background:linear-gradient(135deg,#1d4ed8,#dc2626);color:#fff;font-weight:900;padding:10px 18px;justify-content:center;">
          Cast Ballot &amp; Collect "I Voted / Yo Voté" Sticker
        </button>
      </div>
    `;
    this.modalContent.querySelector('#vc-close-modal').addEventListener('click', () => {
      this.modalBackdrop.classList.remove('open');
    });
    this.modalContent.querySelector('#vk-cast-ballot-btn').addEventListener('click', () => {
      this.dailyLife.markVoted();
      this.audio.playBirdSpottedFanfare();
      this.modalBackdrop.classList.remove('open');
      this.showDiscoveryNotice('I Voted · Yo Voté · Mwen Vote', 'Sticker added to Campus Buzz in your phone!', 4600);
    });
    this.modalBackdrop.classList.add('open');
  }

  _openTelescopeModal() {
    this._clearAllInputs();
    this.modalContent.innerHTML = `
      <div class="vc-modal-header">
        <div>
          <div class="vc-modal-title"><span>🔭</span><span class="vc-grad-text">BUILDING 3 SOLAR TELESCOPE · SAFE FILTER VIEW</span></div>
          <div style="font-size:0.8rem;color:#cbd5e1;">Live H-alpha / Mylar filtered look at the Sun from Science &amp; Math</div>
        </div>
        <button class="vc-pill-btn" id="vc-close-modal" type="button">✕ Close</button>
      </div>
      <div style="display:flex;flex-direction:column;align-items:center;gap:12px;padding:10px 0;">
        <div style="width:190px;height:190px;border-radius:50%;background:radial-gradient(circle at 42% 38%,#fff7cc 0%,#fbbf24 38%,#ea580c 82%,#7c2d12 100%);box-shadow:0 0 38px rgba(251,191,36,0.65);position:relative;border:3px solid rgba(255,255,255,0.2);">
          <span style="position:absolute;top:58px;left:64px;width:11px;height:8px;border-radius:50%;background:#451a03;opacity:0.82;"></span>
          <span style="position:absolute;top:67px;left:78px;width:6px;height:5px;border-radius:50%;background:#451a03;opacity:0.75;"></span>
          <span style="position:absolute;top:114px;left:112px;width:9px;height:7px;border-radius:50%;background:#451a03;opacity:0.8;"></span>
        </div>
        <div style="font-size:0.86rem;color:#e2e8f0;text-align:center;max-width:440px;line-height:1.45;">
          Those dark speckles are <strong>active sunspot groups</strong> — magnetic storms larger than Earth! Because Kendall sits at 25.67°N latitude, Miami gets an unusually high solar angle almost year-round.
        </div>
      </div>
    `;
    this.modalContent.querySelector('#vc-close-modal').addEventListener('click', () => {
      this.modalBackdrop.classList.remove('open');
    });
    this.modalBackdrop.classList.add('open');
  }

  startTrip(tripId) {
    const trip = TRIPS[tripId];
    if (!trip) return;
    this.phone.close();
    this.m1Ui.closeActiveOverlay({ restoreWeather: true });
    if (this.player.seatedBench) {
      this.player.standUp(false);
      this.m1Ui.syncSeatedUi(false);
    }
    if (this.player.binoculars) this._toggleBinoculars(false);
    this._clearAllInputs();
    this.modalBackdrop.classList.remove('open');
    this.splashEl.classList.add('hidden');
    this.activeTrip = trip;
    this.trialState = 'countdown';
    this.countdownTimer = 2.4;
    this.trialTimer = 0;

    // Teleport player to start facing goal!
    const dx = trip.goalPos[0] - trip.startPos[0];
    const dy = trip.goalPos[1] - trip.startPos[1];
    const yaw = Math.atan2(dx, dy);
    this.player.teleportTo2D(trip.startPos[0], trip.startPos[1], yaw);
    this.player.setGoalBeacon(trip.goalPos);
    this.world.setPickupsEnabled(true);
    this.world.resetPickups();

    this.root.classList.add('in-time-trial');
    this.trialBanner.classList.add('active');
    this.trialNameEl.textContent = `${trip.title} · ${trip.fromName} → ${trip.toName}`;
    this.trialTimerEl.textContent = 'READY';
    this.trialSubEl.textContent = `Gold ≤ ${trip.goldTime.toFixed(1)}s · Silver ≤ ${trip.silverTime.toFixed(1)}s`;
    this.audio.playCountdownBeep(false);
    this.m1Ui.syncScheduleAndPinUi();
  }

  stopTrip(silent = false) {
    this.activeTrip = null;
    this.trialState = 'free';
    this.player.setGoalBeacon(null);
    this.world.setPickupsEnabled(false);
    this.root.classList.remove('in-time-trial');
    this.trialBanner.classList.remove('active');
    this.m1Ui.syncScheduleAndPinUi();
    if (!silent) this.showLocationNotice(true);
  }

  _openPauseModal() {
    this.phone.close();
    this.m1Ui.closeNextClassMenu();
    this._clearAllInputs();
    const mode = this.hudPrefs.hudMode;
    this.modalContent.innerHTML = `
      <div class="vc-modal-header">
        <div>
          <div class="vc-modal-title"><span class="vc-grad-text">VICE KENDALL · PAUSE MENU</span></div>
          <div style="font-size:0.8rem;color:#cbd5e1;">Between Classes Exploration · Miami Dade College Kendall Campus</div>
        </div>
        <button class="vc-pill-btn" id="vk-pause-resume" type="button">Resume (Esc)</button>
      </div>
      <div class="vk-pause-grid">
        <button class="vk-pause-btn primary" id="vk-pause-phone" type="button">
          <strong>Student Smartphone (I)</strong>
          <span>Map, Journal, Schedule, Wildlife, Plants, Radio &amp; Weather</span>
        </button>
        <button class="vk-pause-btn" id="vk-pause-trials" type="button">
          <strong>Campus Dash Time Trials</strong>
          <span>All 8 competitive footraces, runners &amp; live campus events</span>
        </button>
        <button class="vk-pause-btn" id="vk-pause-2d" type="button">
          <strong>Switch to Classic 2D</strong>
          <span>Return to the original C++ WebAssembly Campus Dash</span>
        </button>
        <button class="vk-pause-btn" id="vk-pause-clean" type="button">
          <strong>Clean Screenshot Mode (H)</strong>
          <span>Hide all overlays for uninterrupted campus photography</span>
        </button>
      </div>
      <div style="margin-top:14px;">
        <div style="font-size:0.72rem;font-weight:800;letter-spacing:0.08em;color:#94a3b8;margin-bottom:7px;">HUD DISPLAY MODE</div>
        <div class="vk-p-seg" style="max-width:340px;">
          <button class="${mode === 'immersive' ? 'active' : ''}" data-pmode="immersive" type="button">Immersive</button>
          <button class="${mode === 'minimal' ? 'active' : ''}" data-pmode="minimal" type="button">Minimal</button>
          <button class="${mode === 'full' ? 'active' : ''}" data-pmode="full" type="button">Full</button>
        </div>
      </div>
    `;
    this.modalContent.querySelector('#vk-pause-resume').addEventListener('click', () => {
      this.modalBackdrop.classList.remove('open');
    });
    this.modalContent.querySelector('#vk-pause-phone').addEventListener('click', () => {
      this.modalBackdrop.classList.remove('open');
      this.phone.open();
    });
    this.modalContent.querySelector('#vk-pause-trials').addEventListener('click', () => {
      this._openMissionsModal();
    });
    this.modalContent.querySelector('#vk-pause-2d').addEventListener('click', () => {
      this.modalBackdrop.classList.remove('open');
      this.onSwitchTo2D();
    });
    this.modalContent.querySelector('#vk-pause-clean').addEventListener('click', () => {
      this.modalBackdrop.classList.remove('open');
      this.toggleCleanScreenshotMode(true);
    });
    this.modalContent.querySelectorAll('[data-pmode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.setHudMode(btn.dataset.pmode);
        this._openPauseModal();
      });
    });
    this.modalBackdrop.classList.add('open');
  }

  _finishTrip() {
    this.trialState = 'finished';
    const t = this.trialTimer;
    const trip = this.activeTrip;
    let medal = 'NONE';
    let emoji = '🏁';
    if (t <= trip.goldTime) { medal = 'GOLD MEDAL'; emoji = '🥇'; }
    else if (t <= trip.silverTime) { medal = 'SILVER MEDAL'; emoji = '🥈'; }
    else if (t <= trip.bronzeTime) { medal = 'BRONZE MEDAL'; emoji = '🥉'; }

    const prev = this.records[trip.id];
    const isPb = !prev || t < prev.bestTime;
    if (isPb) {
      this.records[trip.id] = { bestTime: t, charName: this.player.charDef.name, medal };
      this._saveRecords();
    }

    this.audio.playBirdSpottedFanfare();
    this.trialTimerEl.textContent = `${t.toFixed(2)}s`;
    this.trialSubEl.textContent = `${emoji} ${medal}${isPb ? ' · NEW RECORD!' : ''} · Press R to retry`;
    this.showToast(`${emoji} ${trip.title.toUpperCase()} — ${t.toFixed(2)}s!`, `${medal}${isPb ? ' · New Kendall 3D Personal Best!' : ''}`);
  }

  _openBirdsModal() {
    const spottedCount = this.life.spottedSpecies.size;
    const cards = BIRD_SPECIES.map((sp) => {
      const done = this.life.spottedSpecies.has(sp.id);
      return `
        <div class="vc-card ${done ? 'spotted' : ''}">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:1.55rem;">${sp.icon}</span>
            <span style="font-size:0.72rem;font-weight:900;color:${done ? '#4ade80' : '#f59e0b'};">
              ${done ? '✓ SPOTTED' : 'UNDISCOVERED'}
            </span>
          </div>
          <div style="font-weight:900;font-size:0.98rem;">${sp.name}</div>
          <div style="font-size:0.76rem;color:#ff7eb6;font-weight:700;">${sp.spanish}</div>
          <div style="font-size:0.78rem;color:#cbd5e1;line-height:1.38;">
            ${done ? sp.fact : `<strong>Where to look:</strong> ${sp.hint}`}
          </div>
        </div>
      `;
    }).join('');

    this.modalContent.innerHTML = `
      <div class="vc-modal-header">
        <div>
          <div class="vc-modal-title"><span>🦜</span><span class="vc-grad-text">KENDALL WILDLIFE FIELD GUIDE (${spottedCount}/${BIRD_SPECIES.length})</span></div>
          <div style="font-size:0.8rem;color:#cbd5e1;">Walk near birds or use Binoculars (Z) and look up at the palms &amp; sky!</div>
        </div>
        <button class="vc-pill-btn" id="vc-close-modal" type="button">✕ Close</button>
      </div>
      <div class="vc-grid">${cards}</div>
    `;
    this.modalContent.querySelector('#vc-close-modal').addEventListener('click', () => {
      this.modalBackdrop.classList.remove('open');
    });
    this.modalBackdrop.classList.add('open');
  }

  _openFloraModal() {
    const spottedCount = this.life.spottedFlora.size;
    const cards = FLORA_SPECIES.map((sp) => {
      const done = this.life.spottedFlora.has(sp.id);
      return `
        <div class="vc-card ${done ? 'spotted' : ''}">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:1.55rem;">${sp.icon}</span>
            <span style="font-size:0.72rem;font-weight:900;color:${done ? '#4ade80' : '#2dd4bf'};">
              ${done ? '✓ IDENTIFIED' : 'UNDISCOVERED'}
            </span>
          </div>
          <div style="font-weight:900;font-size:0.96rem;">${sp.name}</div>
          <div style="font-size:0.74rem;color:#5eead4;font-style:italic;">${sp.latin} · ${sp.spanish}</div>
          <div style="font-size:0.78rem;color:#cbd5e1;line-height:1.38;">
            ${done ? sp.fact : `<strong>Where to find it:</strong> ${sp.hint}`}
          </div>
        </div>
      `;
    }).join('');

    this.modalContent.innerHTML = `
      <div class="vc-modal-header">
        <div>
          <div class="vc-modal-title"><span>🌿</span><span class="vc-grad-text">SOUTH FLORIDA FLORA &amp; TREES GUIDE (${spottedCount}/${FLORA_SPECIES.length})</span></div>
          <div style="font-size:0.8rem;color:#cbd5e1;">Walk up to glowing botanical rings or press E near trees &amp; native plants to learn South Florida's foliage!</div>
        </div>
        <button class="vc-pill-btn" id="vc-close-modal" type="button">✕ Close</button>
      </div>
      <div class="vc-grid">${cards}</div>
    `;
    this.modalContent.querySelector('#vc-close-modal').addEventListener('click', () => {
      this.modalBackdrop.classList.remove('open');
    });
    this.modalBackdrop.classList.add('open');
  }

  _openMissionsModal() {
    const charCards = CHARACTERS.map((c) => {
      const sel = c.id === this.player.charId;
      return `
        <div class="vc-card ${sel ? 'selected' : ''}">
          <div style="font-weight:900;font-size:0.95rem;">${c.name} <span style="color:#fde047;">${c.nickname}</span></div>
          <div style="font-size:0.74rem;color:#5eead4;">${c.major} · ${c.homeBuilding}</div>
          <div style="font-size:0.76rem;color:#cbd5e1;">${c.perk}</div>
          <button class="vc-card-btn" data-select-char="${c.id}" type="button">${sel ? '✓ Active Runner' : 'Select Character'}</button>
        </div>
      `;
    }).join('');

    const tripCards = TRIPS.map((tr) => {
      const rec = this.records[tr.id];
      const recLine = rec ? `Best: ${rec.bestTime.toFixed(2)}s (${rec.medal})` : `Gold ≤ ${tr.goldTime.toFixed(1)}s`;
      return `
        <div class="vc-card">
          <div style="font-weight:900;font-size:0.92rem;color:#fde047;">${tr.title}</div>
          <div style="font-size:0.73rem;color:#5eead4;">${tr.fromName} → ${tr.toName}</div>
          <div style="font-size:0.74rem;color:#cbd5e1;line-height:1.35;">${tr.story}</div>
          <div style="font-size:0.73rem;color:#ff7eb6;font-weight:800;">${recLine}</div>
          <button class="vc-card-btn" data-start-trip="${tr.id}" type="button">🏁 Start 3D Time Trial</button>
        </div>
      `;
    }).join('');

    const activeEvId = this.events.activeEvent ? this.events.activeEvent.id : 'none';
    const eventCards = [
      ...CAMPUS_EVENTS.map((ev) => {
        const isLive = activeEvId === ev.id;
        return `
          <div class="vc-card ${isLive ? 'selected' : ''}">
            <div style="font-weight:900;font-size:0.9rem;color:#fde047;">${ev.icon} ${ev.name}</div>
            <div style="font-size:0.72rem;color:#5eead4;">${ev.locationName}</div>
            <div style="font-size:0.73rem;color:#cbd5e1;line-height:1.35;">${ev.desc}</div>
            <button class="vc-card-btn" data-set-event="${ev.id}" type="button">${isLive ? '✨ Jump to Live Event' : 'Activate & Visit'}</button>
          </div>
        `;
      }),
      `
        <div class="vc-card ${activeEvId === 'none' ? 'selected' : ''}">
          <div style="font-weight:900;font-size:0.9rem;color:#94a3b8;">🌴 Regular Campus Day</div>
          <div style="font-size:0.72rem;color:#5eead4;">Quiet Study Vibes</div>
          <div style="font-size:0.73rem;color:#cbd5e1;line-height:1.35;">Clear campus events for a peaceful normal day across MDC Kendall.</div>
          <button class="vc-card-btn" data-set-event="none" type="button">${activeEvId === 'none' ? '✓ Active' : 'Switch to Quiet Day'}</button>
        </div>
      `,
    ].join('');

    this.modalContent.innerHTML = `
      <div class="vc-modal-header">
        <div>
          <div class="vc-modal-title"><span>🌴</span><span class="vc-grad-text">MDC KENDALL 3D — EVENTS, RUNNERS &amp; TRIPS</span></div>
          <div style="font-size:0.8rem;color:#cbd5e1;">Live campus events roll randomly every visit—or activate any celebration right now!</div>
        </div>
        <div style="display:flex;gap:8px;">
          <button class="vc-pill-btn" id="vc-go-freeroam" type="button">🌴 Free Roam</button>
          <button class="vc-pill-btn" id="vc-close-modal" type="button">✕ Close</button>
        </div>
      </div>
      <div style="font-size:0.82rem;font-weight:900;letter-spacing:0.08em;color:#fde047;margin-bottom:8px;">📣 LIVE CAMPUS EVENTS (RANDOM EACH VISIT)</div>
      <div class="vc-grid" style="margin-bottom:18px;">${eventCards}</div>
      <div style="font-size:0.82rem;font-weight:900;letter-spacing:0.08em;color:#5eead4;margin-bottom:8px;">CHOOSE YOUR RUNNER</div>
      <div class="vc-grid" style="margin-bottom:18px;">${charCards}</div>
      <div style="font-size:0.82rem;font-weight:900;letter-spacing:0.08em;color:#ff7eb6;margin-bottom:8px;">8 CAMPUS DASH 3D TIME TRIALS</div>
      <div class="vc-grid">${tripCards}</div>
    `;

    this.modalContent.querySelectorAll('[data-set-event]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.setEvent;
        const ev = this.events.setEvent(id);
        this.modalBackdrop.classList.remove('open');
        if (ev) {
          this.stopTrip();
          const dx = ev.pos2D[0] - ev.teleport2D[0];
          const dy = ev.pos2D[1] - ev.teleport2D[1];
          this.player.teleportTo2D(ev.teleport2D[0], ev.teleport2D[1], Math.atan2(dx, dy));
          this.showToast(`${ev.icon} ${ev.name.toUpperCase()}`, `Live now at ${ev.locationName}!`, 4500);
        } else {
          this.showToast('🌴 REGULAR CAMPUS DAY', 'Enjoy a quiet Miami afternoon across Kendall Campus.');
        }
      });
    });

    this.modalContent.querySelector('#vc-close-modal').addEventListener('click', () => {
      this.modalBackdrop.classList.remove('open');
    });
    this.modalContent.querySelector('#vc-go-freeroam').addEventListener('click', () => {
      this.modalBackdrop.classList.remove('open');
      this.stopTrip();
    });
    this.modalContent.querySelectorAll('[data-select-char]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.dataset.selectChar);
        this.player.setCharacter(id);
        this._syncCharUi();
        this._openMissionsModal();
      });
    });
    this.modalContent.querySelectorAll('[data-start-trip]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.startTrip(Number(btn.dataset.startTrip));
      });
    });
    this.modalBackdrop.classList.add('open');
  }

  showToast(title, body, ms = 3600) {
    this.toastTitleEl.textContent = title;
    this.toastBodyEl.textContent = body;
    this.toastEl.classList.add('show');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => {
      this.toastEl.classList.remove('show');
    }, ms);
  }

  _drawRadar(pos2D) {
    const ctx = this.radarCtx;
    const size = this.radarCanvas.width;
    const half = size * 0.5;
    const zoom = 0.145; // 2D world px -> radar px

    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.beginPath();
    ctx.arc(half, half, half, 0, Math.PI * 2);
    ctx.clip();

    // Dark Vice radar base
    ctx.fillStyle = '#0c1c36';
    ctx.fillRect(0, 0, size, size);

    // Rotate radar so camera forward is UP!
    // Camera looks along (+sin(camYaw), +cos(camYaw)) in 3D XZ = (+sin, +cos) in 2D XY
    ctx.translate(half, half);
    ctx.rotate(this.player.camYaw - Math.PI);
    ctx.scale(zoom, zoom);
    ctx.translate(-pos2D.x, -pos2D.y);

    // Roads
    ctx.strokeStyle = '#334155';
    ctx.lineCap = 'round';
    for (const seg of ROADS) {
      ctx.lineWidth = seg.width;
      ctx.beginPath();
      ctx.moveTo(seg.a[0], seg.a[1]);
      ctx.lineTo(seg.b[0], seg.b[1]);
      ctx.stroke();
    }

    // Water bodies
    ctx.fillStyle = '#0ea5e9';
    for (const w of WATER_BODIES) {
      ctx.fillRect(w.rect.x, w.rect.y, w.rect.w, w.rect.h);
    }

    // Buildings
    ctx.fillStyle = '#1e40af';
    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 6;
    for (const b of BUILDINGS) {
      for (const p of b.parts) {
        ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.strokeRect(p.x, p.y, p.w, p.h);
      }
    }

    // Unspotted Birds (green blips!)
    for (const b of this.life.birds) {
      if (this.life.spottedSpecies.has(b.species.id)) continue;
      const bp = to2D(b.pos.x, b.pos.z);
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.arc(bp.x, bp.y, 16, 0, Math.PI * 2);
      ctx.fill();
    }

    // Unspotted South Florida Plants & Trees (teal rings!)
    for (const f of this.life.floraSpecimens) {
      if (this.life.spottedFlora.has(f.species.id)) continue;
      const fp = to2D(f.pos.x, f.pos.z);
      ctx.strokeStyle = '#2dd4bf';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(fp.x, fp.y, 15, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Strolling MDC History Professors (gold academic diamonds!)
    ctx.fillStyle = '#facc15';
    for (const n of this.life.npcs) {
      if (!n.isProfessor) continue;
      const np = to2D(n.pos.x, n.pos.z);
      ctx.save();
      ctx.translate(np.x, np.y);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-15, -15, 30, 30);
      ctx.restore();
    }

    // Drivable Vehicles (pink squares!)
    ctx.fillStyle = '#f472b6';
    for (const v of this.player.vehicles) {
      const vp = to2D(v.pos.x, v.pos.z);
      ctx.fillRect(vp.x - 16, vp.y - 16, 32, 32);
    }

    // Live Campus Event Flashing Star Marker on Radar!
    if (this.events && this.events.activeEvent) {
      const ep = this.events.activeEvent.pos2D;
      const pulse = 32 + Math.sin(this.elapsed * 7) * 10;
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(ep[0], ep[1], pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ff2e93';
      ctx.beginPath();
      ctx.arc(ep[0], ep[1], 18, 0, Math.PI * 2);
      ctx.fill();
    }

    // Pinned Schedule Destination Marker on Radar (removed cleanly on Unpin!)
    const pinnedId = this.exploreStore.get().pinnedDestination;
    if (pinnedId && !this.activeTrip) {
      const dest = SCHEDULE_DESTINATIONS[pinnedId];
      const anchor = dest ? MILESTONE1_ANCHORS[dest.anchor] : null;
      if (anchor) {
        ctx.strokeStyle = '#5eead4';
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.arc(anchor.pos[0], anchor.pos[1], 28, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(anchor.pos[0], anchor.pos[1], 16, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Active Mission Goal Beacon (flashing gold/magenta!)
    if (this.activeTrip) {
      const pulse = 36 + Math.sin(this.elapsed * 8) * 14;
      ctx.fillStyle = '#ff2e93';
      ctx.beginPath();
      ctx.arc(this.activeTrip.goalPos[0], this.activeTrip.goalPos[1], pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(this.activeTrip.goalPos[0], this.activeTrip.goalPos[1], 22, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // Player center directional triangle
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = '#091124';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(half, half - 9);
    ctx.lineTo(half + 7, half + 7);
    ctx.lineTo(half, half + 3);
    ctx.lineTo(half - 7, half + 7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  _refreshAvailableTargets(pos2D) {
    // Suppress exploration prompts during time-trial countdowns, active races, or open dialogue overlays!
    if (this.trialState !== 'free' || this.m1Ui.isAnyOverlayOpen()) {
      this.availableTargets = [];
      this.selectedTargetIdx = 0;
      return;
    }

    if (this.photos.active || this.player.attendance.seat || this.divingTower?.isActive() || this.pickleball?.isActive()) {
      this.availableTargets = [];
      return;
    }
    const door = this.player.interiors.target();
    if (door || this.player.interiors.active) {
      const targets=door ? [door] : this.player.interiors.active.life.targets(this.player.pos,this.camera);
      if (!door) {
        this.player.attendance.offer(targets);
        this.player.interiors.active.life.food?.offer(this.player,targets);
        this.bookstore.offer(targets);
        this.corkboards.offer(targets);
        this.retroTerminal.offer(targets);
      }
      const manual=targets.findIndex(t=>t.id===this.manualTarget);
      if(manual<0) this.manualTarget=null;
      this.availableTargets=targets;
      this.selectedTargetIdx=Math.max(0,manual);
      return;
    }
    const targets = [];
    const extraBirds = [this.m1Scenes.getVignetteIbis()].filter(Boolean);
    const bird = this.life.findSpottableBird(this.player.pos, this.camera, this.player.binoculars, extraBirds);

    if (this.player.seatedBench) {
      targets.push({
        id: 'stand',
        kind: 'stand',
        label: 'Stand up',
        mobileLabel: 'STAND',
        priority: 10,
      });
      if (bird) {
        targets.push({
          id: `bird_${bird.species.id}`,
          kind: 'bird',
          label: `${bird.species.icon} Spot ${bird.species.name}`,
          mobileLabel: `${bird.species.icon} SPOT`,
          data: bird,
          priority: 5,
        });
      }
      if (this.seatedSpotBtn) {
        this.seatedSpotBtn.style.display = bird ? 'inline-flex' : 'none';
        if (bird) this.seatedSpotBtn.textContent = `${bird.species.icon} Spot ${bird.species.name}`;
      }
      if (this.seatedSipBtn) {
        this.seatedSipBtn.style.display = this.player.hasDrink() ? 'inline-flex' : 'none';
      }
      this.availableTargets = targets;
      if (this.selectedTargetIdx >= targets.length) this.selectedTargetIdx = 0;
      return;
    }

    if (this.player.activeVehicle) {
      this.availableTargets = [];
      this.selectedTargetIdx = 0;
      return;
    }

    const camDir = new THREE.Vector3();
    this.camera.getWorldDirection(camDir);
    const viewBonus = (pos3D) => {
      if (!pos3D) return 0;
      const dir = pos3D.clone().sub(this.camera.position).normalize();
      return Math.max(0, camDir.dot(dir)) * 6;
    };

    // 0. Aquatic Center Olympic Diving Tower & Racquet Sports Pickleball Club!
    this.divingTower?.offer(targets, this.player.pos);
    this.pickleball?.offer(targets, this.player.pos);

    // 1. Building 9 Breezeway Arrival -> Join / Resume class (NEVER auto-opens!)
    const freerNpc = this.life.getNpcById('faculty.freer');
    const nearFreer = freerNpc && freerNpc.pos.distanceTo(this.player.pos) < 8.5;
    if (this.m1Scenes.isNearBldg9Approach(pos2D, 48) || nearFreer) {
      const fState = this.exploreStore.get().freer;
      const actionVerb = fState.status === 'in_progress'
        ? 'Resume outdoor lab'
        : fState.completed
          ? 'Revisit outdoor lab'
          : 'Try outdoor lab';
      const refPos = freerNpc ? freerNpc.pos : this.player.pos;
      const distToFreer = this.player.pos.distanceTo(refPos);
      targets.push({
        id: 'bldg9.joinClass',
        kind: 'joinClass',
        label: `🎓 ${actionVerb} · Building 6 (Prof. Freer)`,
        mobileLabel: fState.status === 'in_progress' ? '▶ RESUME LAB' : '🎓 LAB',
        priority: 26 - Math.min(7, distToFreer * 0.55) + 2.2 * viewBonus(refPos),
      });
    }

    // 2. Fictional Architecture Instructor under covered walkway
    if (this.m1Scenes.isNearArchInstructor(this.player.pos, 6.8)) {
      targets.push({
        id: 'arch.instructor',
        kind: 'architecture',
        label: '🏛️ Talk · Prof. Elena Morales (Architecture)',
        mobileLabel: '🏛️ TALK',
        priority: 28 + viewBonus(this.m1Scenes.getArchNpc().pos),
      });
    }

    // 3. Fred Shaw Plaza Bench (only when nearby and on foot!)
    if (this.m1Scenes.isNearBench(this.player.pos, 4.4)) {
      targets.push({
        id: 'plaza.bench',
        kind: 'bench',
        label: '🪑 Sit on bench',
        mobileLabel: '🪑 SIT',
        priority: 26 + viewBonus(this.m1Scenes.getBenchInfo().pos3D),
      });
    }

    // 4. Nearby Bird (including the sandwich vignette's White Ibis!)
    if (bird) {
      const isNew = !this.life.spottedSpecies.has(bird.species.id);
      targets.push({
        id: `bird_${bird.species.id}`,
        kind: 'bird',
        label: `${bird.species.icon} Spot ${bird.species.name}`,
        mobileLabel: `${bird.species.icon} SPOT`,
        data: bird,
        priority: (isNew ? 22 : 14) + viewBonus(bird.pos),
      });
    }

    // 5. Nearby South Florida Flora
    const flora = this.life.findSpottableFlora(this.player.pos, this.camera, this.player.binoculars);
    if (flora) {
      const isNew = !this.life.spottedFlora.has(flora.species.id);
      targets.push({
        id: `flora_${flora.species.id}`,
        kind: 'flora',
        label: `${flora.species.icon} Identify ${flora.species.name}`,
        mobileLabel: `${flora.species.icon} PLANT`,
        data: flora,
        priority: (isNew ? 20 : 12) + viewBonus(flora.pos),
      });
    }

    // 6. Nearby Professor or Student NPC (excluding Freer since Building 9 Join Class handles him)
    const npc = this.life.findNearestNpc(this.player.pos, 8.2);
    if (npc && npc.id !== 'faculty.freer') {
      targets.push({
        id: `npc_${npc.id}`,
        kind: 'npc',
        label: npc.isProfessor ? `🎓 History with ${npc.def.name}` : `🗣️ Chat with ${npc.def.name}`,
        mobileLabel: npc.isProfessor ? '🎓 HIST' : '🗣️ CHAT',
        data: npc,
        priority: (npc.isProfessor ? 18 : 11) + viewBonus(npc.pos),
      });
    }

    this.courtyard.addTargets(targets, this.player.pos, viewBonus);
    this.dailyLife?.addTargets(targets, this.player.pos, viewBonus);
    targets.push(...this.player.interiors.gymLife.targets(this.player.pos,this.camera));
    targets.sort((a, b) => b.priority - a.priority);

    // Honor explicit Tab/touch selection. Otherwise favor a classmate as they approach.
    const prevId = this.availableTargets[this.selectedTargetIdx]?.id;
    this.availableTargets = targets;
    const keptIdx = prevId ? targets.findIndex((t) => t.id === prevId) : -1;
    if (keptIdx < 0 || this.manualTarget !== prevId) this.manualTarget = null;
    const nearStudents = targets[0]?.kind === 'classmate' || targets[keptIdx]?.kind === 'classmate';
    this.selectedTargetIdx = keptIdx >= 0 && (this.manualTarget || !nearStudents) ? keptIdx : 0;
  }

  _renderContextPrompt() {
    // Suppress during active time trials, open phone, or open overlays
    if (this.trialState !== 'free' || this.m1Ui.isAnyOverlayOpen() || this.phone.isOpen) {
      this.interactPromptEl.classList.remove('active');
      this.switchTargetBtn.classList.remove('visible');
      this.mVehBtn.style.display = 'none';
      this.mHornBtn.style.display = 'none';
      this.mSwitchBtn.style.display = 'none';
      this.mInteractBtn.style.display = 'none';
      this.mInteractBtn.classList.remove('highlight');
      return;
    }

    if (this.player.activeVehicle) {
      this.mVehBtn.style.display = 'flex';
      this.mVehBtn.textContent = 'EXIT';
      this.mHornBtn.style.display = 'flex';
      this.mSwitchBtn.style.display = 'none';
      this.mInteractBtn.style.display = 'none';
      this.switchTargetBtn.classList.remove('visible');
      this.interactPromptEl.classList.remove('active');
      return;
    }

    this.mHornBtn.style.display = 'none';
    const vehNear = !this.player.seatedBench ? this.player.findNearestVehicle(6.0) : null;
    if (vehNear) {
      this.mVehBtn.style.display = 'flex';
      this.mVehBtn.textContent = vehNear.type === 'scooter' ? 'RIDE' : 'DRIVE';
    } else {
      this.mVehBtn.style.display = 'none';
    }

    const multi = this.availableTargets.length > 1;
    this.switchTargetBtn.classList.toggle('visible', multi && !this.player.seatedBench);
    this.mSwitchBtn.style.display = (multi && !this.player.seatedBench) ? 'flex' : 'none';

    const cur = this.availableTargets[this.selectedTargetIdx];
    if (cur && !this.player.seatedBench) {
      const cleanLabel = cur.label.replace(/^[\p{Extended_Pictographic}\uFE0F\u200D]+\s*/u, '');
      const cleanMobile = cur.mobileLabel.replace(/^[\p{Extended_Pictographic}\uFE0F\u200D]+\s*/u, '');
      const promptKey = `${cur.id}|${multi ? this.availableTargets.length : 1}`;
      if (this._lastRenderedPromptKey !== promptKey) {
        this._lastRenderedPromptKey = promptKey;
        this.mInteractBtn.style.display = 'flex';
        this.mInteractBtn.textContent = cleanMobile || 'ACT';
        this.mInteractBtn.classList.add('highlight');
        this.interactPromptEl.innerHTML = `<span class="vk-key-cap">E</span> ${cleanLabel}`;
        this.interactPromptEl.dataset.action = 'interact';
        this.interactPromptEl.classList.add('active');
      }
      return;
    }

    this._lastRenderedPromptKey = '';
    this.mInteractBtn.style.display = 'none';
    this.mInteractBtn.classList.remove('highlight');
    if (vehNear && !this.player.seatedBench) {
      this.interactPromptEl.innerHTML = `<span class="vk-key-cap">F</span> Drive ${vehNear.label}`;
      this.interactPromptEl.dataset.action = 'vehicle';
      this.interactPromptEl.classList.add('active');
    } else {
      this.interactPromptEl.classList.remove('active');
    }
  }

  _tick = (now) => {
    if (!this.running) return;
    this.rafId = requestAnimationFrame(this._tick);

    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTs) / 1000));
    this.lastTs = now;
    this.elapsed += dt;

    // Countdown handling for Time Trials
    let canMove =
      !this.phone.isOpen &&
      !this.modalBackdrop.classList.contains('open') &&
      this.splashEl.classList.contains('hidden') &&
      !this.m1Ui.isBlockingMovement() &&
      !(this.spatialDebug?.active && this.spatialDebug.viewMode === 'ortho');

    if (this.trialState === 'countdown') {
      canMove = false;
      const prevSec = Math.ceil(this.countdownTimer);
      this.countdownTimer -= dt;
      const curSec = Math.ceil(this.countdownTimer);
      if (curSec !== prevSec && curSec > 0) this.audio.playCountdownBeep(false);
      if (this.countdownTimer <= 0) {
        this.trialState = 'running';
        this.audio.playCountdownBeep(true);
        this.trialTimerEl.textContent = 'GO!';
      } else {
        this.trialTimerEl.textContent = `${Math.max(1, curSec)}`;
      }
    }

    // 1. Player & Vehicles (or Olympic Diving Tower / Pickleball Match!)
    let pos2D;
    if (this.divingTower?.isActive()) {
      this.divingTower.update(dt, this.elapsed);
      this.pickleball?.update(dt, this.elapsed);
      pos2D = to2D(this.player.pos.x, this.player.pos.z);
    } else if (this.pickleball?.isActive()) {
      this.pickleball.update(dt, this.elapsed);
      this.divingTower?.update(dt, this.elapsed);
      pos2D = to2D(this.player.pos.x, this.player.pos.z);
    } else {
      ({ pos2D } = this.player.update(dt, this.elapsed, canMove, {
        isTimeTrial: this.trialState === 'running' || this.trialState === 'countdown',
      }));
      this.divingTower?.update(dt, this.elapsed);
      this.pickleball?.update(dt, this.elapsed);
    }

    if (canMove && !this.m1Ui.isAnyOverlayOpen() && (!this.photos.active || this.player.interiors.active) && !this.player.attendance.seat && this.trialState==='free' && this.player.interiors.walkingThrough()) {
      this.player.interiors.use();
      this.availableTargets=[];
      this._contextCheckTimer=0;
      this._lastRenderedPromptKey='';
    }
    this.player.interiors.update();
    this.player.interiors.active?.life.update(dt,this.elapsed,this.player.pos,this.courtyard);
    this.player.interiors.gymLife.update(dt,this.elapsed,this.player.pos,this.courtyard);
    this.player.interiors.active?.life.food?.carry(this);
    this.m1Ui.frameStudent?.();
    if (this.photos.active) this.photos.frame();

    // 2. Time trial progress check
    if (this.trialState === 'running' && this.activeTrip) {
      this.trialTimer += dt;
      this.trialTimerEl.textContent = `${this.trialTimer.toFixed(2)}s`;
      const dGoal = Math.hypot(pos2D.x - this.activeTrip.goalPos[0], pos2D.y - this.activeTrip.goalPos[1]);
      if (dGoal <= this.activeTrip.goalRadius) {
        this._finishTrip();
      }
    }

    // 3. World (palms, fountain, traffic, cafecito pickups)
    this.world.update(dt, this.elapsed, this.player.pos, (pickup) => {
      this.player.applyCafecitoBoost(pickup.kind);
      this.audio.playPickup(pickup.kind);
      this.showToast(
        pickup.kind === 'cafecito' ? '☕ CUBAN CAFECITO BOOST!' : '💧 SHARK WATER HYDRATION!',
        pickup.kind === 'cafecito' ? 'Stamina MAX + Turbo Speed!' : 'Stamina restored — beat the Miami heat!',
        2200
      );
    });

    // 4. Atmosphere (sky, heat shimmer, rain, sun shadows tracking player)
    this.atmosphere.update(dt, this.elapsed, this.player.pos);

    // 5. Milestone 1 Living Walk Scenes (bench vignette, fountain, architecture overhang, radius ring)
    const radiusMetrics = this.m1Scenes.update(
      dt, this.elapsed, this.player.pos, pos2D, this.camera,
      window.innerWidth, window.innerHeight,
      {
        vignetteEnabled: this.splashEl.classList.contains('hidden') && this.trialState === 'free',
        onCaption: (txt) => this.m1Ui.showCaption(txt, 4.6),
        onVignetteSeen: () => {}, // Keep it quiet and unhurried — no "Side quest accepted" banner!
      }
    );
    if (radiusMetrics) {
      this.m1Ui.updateFreerLiveReadout(radiusMetrics);
    }

    // Quiet environmental sound captions (with stretches of silence, outdoor only!)
    const indoors = Boolean(this.player.interiors.active);
    this.m1Ui.tickCaption(dt);
    this._ambientCaptionTimer -= dt;
    if (!indoors && this._ambientCaptionTimer <= 0 && this.splashEl.classList.contains('hidden')) {
      this._ambientCaptionTimer = 22 + Math.random() * 14;
      const distFountain = Math.hypot(pos2D.x - 1790, pos2D.y - 1080);
      if (this.atmosphere.currentId === 'sunshower') {
        this.m1Ui.showCaption('[Warm rain pattering on the walkway]', 3.8);
      } else if (distFountain < 95) {
        this.m1Ui.showCaption('[Fountain water running east of Building 9]', 3.8);
      }
    }

    // 6. Wildlife, South Florida Flora, Bilingual Students & History Professors
    const nightFactor = this.atmosphere.getNightFactor ? this.atmosphere.getNightFactor() : 0;
    if (this.atmosphere.autoFlow) {
      this._clockSyncAccum = (this._clockSyncAccum || 0) + dt;
      if (this._clockSyncAccum >= 0.85) {
        this._clockSyncAccum = 0;
        this._syncWeatherUi(this.atmosphere.preset);
      }
    }
    this.courtyard.update(dt, this.elapsed, this.player.pos, this.events.activeEvent);
    this.life.update(
      dt, this.elapsed, this.player.pos, this.camera,
      window.innerWidth, window.innerHeight, this.player.binoculars,
      (birdRes) => {
        this._syncBirdCounter();
        this.showDiscoveryNotice(birdRes.species.name, 'Added to your wildlife guide.');
      },
      (floraRes) => {
        this._syncFloraCounter();
        this.showDiscoveryNotice(floraRes.species.name, 'Added to your plant guide.');
      },
      {
        suppressChatter: indoors || this.m1Ui.isAnyOverlayOpen() || Boolean(this.player.seatedBench) || this.phone.isOpen,
        indoors,
        weatherId: this.atmosphere.currentId,
        nightFactor,
        onSoundCaption: (txt) => this.m1Ui.showCaption(txt, 3.6),
      }
    );

    // 7. Spatial Miami Audio, Live Campus Events, Daily Happenings & Vice Radio
    this.events.update(dt, this.elapsed, this.player.pos);
    this.dailyLife.update(dt, this.elapsed, this.player.pos, indoors, nightFactor);
    this.audio.update(dt, this.elapsed, pos2D, this.atmosphere.currentId, indoors, nightFactor);

    // 8. HUD Updates
    const loc = this.player.interiors.location() || describeLocation(pos2D.x, pos2D.y);
    if (this.locNameEl && this.locNameEl.textContent !== loc) {
      this.locNameEl.textContent = loc;
      this.showLocationNotice(false);
    }

    this._syncVehicleHud();
    if (this.player.activeVehicle) {
      const mph = Math.round(this.player.speed * 1.45);
      this.speedEl.textContent = `${mph} MPH`;
    }

    if (this.trialState !== 'free') {
      const stamPct = Math.round((this.player.stamina / this.player.charDef.maxStamina) * 100);
      if (this.staminaPctEl) this.staminaPctEl.textContent = `${stamPct}%`;
      if (this.staminaBarEl) this.staminaBarEl.style.width = `${stamPct}%`;
      if (this.player.boostTimer > 0) {
        this.boostWrapEl.style.display = 'block';
        this.boostSecEl.textContent = `${this.player.boostTimer.toFixed(1)}s`;
        this.boostBarEl.style.width = `${Math.min(100, (this.player.boostTimer / this.player.charDef.boostDuration) * 100)}%`;
      } else {
        this.boostWrapEl.style.display = 'none';
      }
    }

    // Throttled interaction scan (~6 Hz instead of rebuilding every frame!)
    this._contextCheckTimer -= dt;
    if (this._contextCheckTimer <= 0) {
      this._contextCheckTimer = 0.16;
      this._refreshAvailableTargets(pos2D);
      this._renderContextPrompt();
    }
    const selected = this.availableTargets[this.selectedTargetIdx];
    const classmate = selected?.kind === 'classmate' && selected.data;
    this.studentTag.hidden = true;
    const chair = selected?.kind === 'chair' && selected.data;
    if ((classmate?.group?.visible || chair) && !this.m1Ui.isAnyOverlayOpen()) {
      this.camera.updateMatrixWorld();
      const p = this.tagPoint;
      const label = chair ? (chair.companion?'Join '+chair.companion.person.name:chair.seat.station?'JavaScript lab':'Open seat') : classmate.person.name;
      if (chair) {
        chair.suite.group.localToWorld(p.set(chair.seat.x, chair.suite.height(chair.seat.x,chair.seat.z)+1.14, chair.seat.z));
      } else {
        p.copy(classmate.group.position);
        p.y += classmate.seated ? 1.5 : 2.05;
      }
      p.project(this.camera);
      if (Math.abs(p.x) < 0.94 && Math.abs(p.y) < 0.93 && Math.abs(p.z) < 1) {
        this.studentTag.hidden = false;
        if (this.studentTag.textContent !== label) this.studentTag.textContent = label;
        this.studentTag.style.left = (p.x + 1) * 50 + '%';
        this.studentTag.style.top = (1 - p.y) * 50 + '%';
      }
    }
    this._drawRadar(pos2D);

    if (this.spatialDebug?.active) {
      this.spatialDebug.update(dt);
    }

    // 9. Render Vice City 3D Frame (Direct WebGL2 on Mobile for 60 FPS; Bloom Composer on Desktop!)
    const overrideCam = this.spatialDebug?.activeCamera;
    if (overrideCam) {
      this.renderer.render(this.scene, overrideCam);
    } else if (this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
    if (this.photos.pending) this.photos.capture();
    window.__mdc3dStats = {
      calls: this.renderer.info.render.calls,
      triangles: this.renderer.info.render.triangles,
      isMobile: this.isMobile,
    };
  };

  start() {
    if (this.running) return;
    this.running = true;
    this.root.classList.add('active');
    this.lastTs = performance.now();
    this._onResize();
    this.rafId = requestAnimationFrame(this._tick);
  }

  pause() {
    this.running = false;
    cancelAnimationFrame(this.rafId);
    this.phone?.close();
    this.photos.close();
    this.player.attendance.stand();
    this._mutedBeforePause = this.audio.muted;
    this.m1Ui.closeActiveOverlay({ restoreWeather: true });
    if (this.player.seatedBench) {
      this.player.standUp(false);
      this.m1Ui.syncSeatedUi(false);
    }
    this.modalBackdrop.classList.remove('open');
    this._clearAllInputs();
    this.root.classList.remove('active');
    this.life.clearBubbles();
    this.m1Scenes.clearBubbles();
    this.audio.setVehicleHum(0);
    this.audio.setMuted(true);
  }

  resume() {
    this._clearAllInputs();
    this.audio.setMuted(Boolean(this._mutedBeforePause));
    if (this.seatedMuteBtn) this.seatedMuteBtn.textContent = this.audio.muted ? 'Muted' : 'Audio';
    this.m1Ui.syncScheduleAndPinUi();
    this.start();
  }
}

let singleton = null;

export function mountMDC3D({ onSwitchTo2D }) {
  if (!singleton) {
    singleton = new MDCKendall3DGame({ onSwitchTo2D });
    singleton.start();
  } else {
    singleton.resume();
  }
  return singleton;
}
