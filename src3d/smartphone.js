// Vice Kendall | Between Classes — Virtual MDC Student Smartphone
// Consolidates existing tools & data (Campus Map, Journal, Schedule, Camera,
// Wildlife, Plants, Radio, Weather, Profile, Settings, Help) into one clean device
// with zero duplicate state or competing counters.
import './smartphone.css';
import {
  BIRD_SPECIES, FLORA_SPECIES, CHARACTERS, BUILDINGS, ROADS, WATER_BODIES,
  WORLD_W, WORLD_H, describeLocation,
} from './campusData.js';
import {
  SCHEDULE_DESTINATIONS, MILESTONE1_ANCHORS, JOURNAL_TEMPLATES, PEOPLE_DIRECTORY,
} from './exploreData.js';
import { WEATHER_PRESETS, formatClockTime, getTimePeriodLabel } from './atmosphere.js';
import { CAMPUS_EVENTS } from './campusEvents.js';
import { classmatesById } from './studentStories.js';

const PRESET_CLOCK = {
  morning: { time: '8:30 AM', desc: 'Morning' },
  sunset: { time: '5:45 PM', desc: 'Golden hour' },
  noon: { time: '1:45 PM', desc: 'Partly cloudy' },
  night: { time: '8:20 PM', desc: 'Night classes' },
  sunshower: { time: '3:40 PM', desc: 'Passing rain' },
  cold_front: { time: '10:15 AM', desc: 'Crisp cold front' },
};

export function getMiamiClockText(presetId) {
  return PRESET_CLOCK[presetId] || PRESET_CLOCK.sunset;
}

// Clean, consistent vector SVG iconography (no messy mismatched emojis!)
const ICONS = {
  phone: '<svg viewBox="0 0 24 24"><rect x="6" y="2.5" width="12" height="19" rx="3"/><line x1="10" y1="18.2" x2="14" y2="18.2"/></svg>',
  map: '<svg viewBox="0 0 24 24"><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/></svg>',
  journal: '<svg viewBox="0 0 24 24"><path d="M5 4.5A2.5 2.5 0 0 1 7.5 2H19v19.5H7.5A2.5 2.5 0 0 1 5 19Z"/><path d="M5 18.5A2.5 2.5 0 0 1 7.5 16H19"/><line x1="9.5" y1="7" x2="15.5" y2="7"/><line x1="9.5" y1="10.5" x2="14.5" y2="10.5"/></svg>',
  schedule: '<svg viewBox="0 0 24 24"><rect x="3" y="4.5" width="18" height="16.5" rx="2.5"/><line x1="8" y1="2.5" x2="8" y2="6.5"/><line x1="16" y1="2.5" x2="16" y2="6.5"/><line x1="3" y1="9.5" x2="21" y2="9.5"/><line x1="8" y1="14" x2="16" y2="14"/></svg>',
  camera: '<svg viewBox="0 0 24 24"><path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h2l1.6-2h3.8l1.6 2h2A2.5 2.5 0 0 1 20 8.5v9A2.5 2.5 0 0 1 17.5 20h-11A2.5 2.5 0 0 1 4 17.5Z"/><circle cx="12" cy="13" r="3.6"/></svg>',
  wildlife: '<svg viewBox="0 0 24 24"><path d="M16 7h.01"/><path d="M3.4 18H12a8 8 0 0 0 8-8V7a4 4 0 0 0-7.28-2.3L2 20"/><path d="M20 7l2 .5-2 .5"/><path d="M10 18v3"/><path d="M14 17.75V21"/></svg>',
  plants: '<svg viewBox="0 0 24 24"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z"/><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12"/></svg>',
  radio: '<svg viewBox="0 0 24 24"><path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9"/><path d="M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5"/><circle cx="12" cy="12" r="2"/><path d="M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5"/><path d="M19.1 4.9C23 8.8 23 15.1 19.1 19"/></svg>',
  weather: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2"/><path d="M12 19.5v2"/><path d="m4.9 4.9 1.5 1.5"/><path d="m17.6 17.6 1.5 1.5"/><path d="M2.5 12h2"/><path d="M19.5 12h2"/><path d="m6.4 17.6-1.5 1.5"/><path d="m19.1 4.9-1.5 1.5"/></svg>',
  profile: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8.2" r="3.8"/><path d="M5 19.5a7 7 0 0 1 14 0"/></svg>',
  settings: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
  buzz: '<svg viewBox="0 0 24 24"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v13a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 18.5Z"/><line x1="8" y1="8" x2="16" y2="8"/><line x1="8" y1="12" x2="16" y2="12"/><line x1="8" y1="16" x2="12.5" y2="16"/></svg>',
  help: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.4 9.5a2.7 2.7 0 0 1 5.1 1.2c0 1.8-2.5 2.1-2.5 3.6"/><line x1="12" y1="17.5" x2="12.01" y2="17.5"/></svg>',
  back: '<svg viewBox="0 0 24 24" style="width:14px;height:14px;"><polyline points="15 18 9 12 15 6"/></svg>',
};

const APPS = [
  { id: 'map', name: 'Campus Map', bg: 'linear-gradient(145deg, #16989d, #0f5f7a)' },
  { id: 'buzz', name: 'Campus Buzz', bg: 'linear-gradient(145deg, #e06d53, #a83c38)' },
  { id: 'journal', name: 'Journal', bg: 'linear-gradient(145deg, #27568b, #17355c)' },
  { id: 'schedule', name: 'Schedule', bg: 'linear-gradient(145deg, #f27a66, #c9524c)' },
  { id: 'camera', name: 'Camera', bg: 'linear-gradient(145deg, #4b5563, #1f2937)' },
  { id: 'wildlife', name: 'Wildlife', bg: 'linear-gradient(145deg, #2ea87c, #196b52)' },
  { id: 'plants', name: 'Plants', bg: 'linear-gradient(145deg, #4f9e59, #2b6639)' },
  { id: 'radio', name: 'Radio', bg: 'linear-gradient(145deg, #d96b8e, #983d62)' },
  { id: 'weather', name: 'Weather', bg: 'linear-gradient(145deg, #3b93d1, #1e5b96)' },
  { id: 'profile', name: 'Profile', bg: 'linear-gradient(145deg, #e09a47, #b26b25)' },
  { id: 'settings', name: 'Settings', bg: 'linear-gradient(145deg, #64748b, #334155)' },
  { id: 'help', name: 'Help', bg: 'linear-gradient(145deg, #5277a8, #2d4973)' },
];

export class VirtualSmartphone {
  constructor(game) {
    this.game = game;
    this.isOpen = false;
    this.activeApp = null; // null = Home Screen
    this.journalTab = 'observations';
    this._hasUnread = false;

    this._buildDom();
  }

  _buildDom() {
    // Discreet bottom-right Phone Icon Trigger
    this.triggerBtn = document.createElement('button');
    this.triggerBtn.id = 'vk-phone-trigger';
    this.triggerBtn.className = 'vk-phone-trigger';
    this.triggerBtn.type = 'button';
    this.triggerBtn.title = 'Open Student Smartphone (I)';
    this.triggerBtn.setAttribute('aria-label', 'Open Student Smartphone');
    this.triggerBtn.innerHTML = `
      <span class="vk-phone-trigger-dot"></span>
      ${ICONS.phone}
      <span class="vk-phone-trigger-key">I</span>
    `;
    this.triggerBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.game.audio.ensureStarted();
      this.open();
    });
    this.game.root.appendChild(this.triggerBtn);

    // Virtual Smartphone Frame
    this.shell = document.createElement('aside');
    this.shell.id = 'vk-phone-shell';
    this.shell.className = 'vk-phone-shell';
    this.shell.setAttribute('role', 'dialog');
    this.shell.setAttribute('aria-label', 'Student Smartphone');
    this.shell.innerHTML = `
      <div class="vk-phone-screen is-home">
        <div class="vk-phone-status">
          <span class="vk-phone-time">5:35 PM</span>
          <div class="vk-phone-notch" aria-hidden="true"></div>
          <div class="vk-phone-status-right">
            <span class="vk-phone-temp">89°F</span>
            <span class="vk-phone-batt" aria-hidden="true"></span>
          </div>
        </div>
        <div class="vk-phone-nav" style="display:none;"></div>
        <div class="vk-phone-body"></div>
        <div class="vk-phone-footer">
          <button class="vk-phone-homebar" type="button" title="Home / Close (Esc)" aria-label="Home or close phone"></button>
        </div>
      </div>
    `;
    // Stop pointer events inside the phone from rotating the 3D camera
    this.shell.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.shell.addEventListener('wheel', (e) => e.stopPropagation(), { passive: true });
    this.game.root.appendChild(this.shell);

    this.screenEl = this.shell.querySelector('.vk-phone-screen');
    this.timeEl = this.shell.querySelector('.vk-phone-time');
    this.tempEl = this.shell.querySelector('.vk-phone-temp');
    this.navEl = this.shell.querySelector('.vk-phone-nav');
    this.bodyEl = this.shell.querySelector('.vk-phone-body');
    this.homeBarBtn = this.shell.querySelector('.vk-phone-homebar');

    this.homeBarBtn.addEventListener('click', () => {
      if (this.activeApp) this.openApp(null);
      else this.close();
    });
  }

  markUnread() {
    if (this.isOpen) return;
    this._hasUnread = true;
    this.triggerBtn.classList.add('has-dot');
  }

  open(appId = null) {
    if (this.game.photos?.active) this.game.photos.close();
    if (this.game.m1Ui?.isAnyOverlayOpen()) this.game.m1Ui.closeActiveOverlay({ restoreWeather: true });
    this.game.m1Ui?.closeNextClassMenu();
    this.game.modalBackdrop?.classList.remove('open');
    this.game._clearAllInputs();

    this.isOpen = true;
    this._hasUnread = false;
    this.triggerBtn.classList.remove('has-dot');
    this.activeApp = appId;
    this.shell.classList.add('open');
    this.game.root.classList.add('phone-open');
    this.render();
  }

  toggle(appId = null) {
    if (this.isOpen && (appId === null || this.activeApp === appId)) {
      this.close();
    } else {
      this.open(appId);
    }
  }

  openApp(appId) {
    this.activeApp = appId;
    this.render();
  }

  handleEscape() {
    if (!this.isOpen) return false;
    if (this.activeApp) {
      this.openApp(null);
    } else {
      this.close();
    }
    return true;
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.activeApp = null;
    this.shell.classList.remove('open');
    this.game.root.classList.remove('phone-open');
    this.game._clearAllInputs();
  }

  syncStatus() {
    const p = this.game.atmosphere?.preset || WEATHER_PRESETS.sunset;
    const clk = this.game.atmosphere?.getClockText ? this.game.atmosphere.getClockText() : getMiamiClockText(p.id);
    if (this.timeEl) this.timeEl.textContent = clk.time;
    if (this.tempEl) this.tempEl.textContent = `${p.tempF}°F`;
    if (this.isOpen && !this.activeApp) {
      const homeTemp = this.bodyEl.querySelector('.vk-phone-home-temp');
      const homeCond = this.bodyEl.querySelector('.vk-phone-home-cond');
      const homePlace = this.bodyEl.querySelector('.vk-phone-home-place');
      if (homeTemp) homeTemp.textContent = `${p.tempF}°`;
      if (homeCond) homeCond.textContent = clk.desc;
      if (homePlace) {
        const pos2D = this.game.getPlayerPos2D();
        homePlace.textContent = this.game.player.interiors.location() || describeLocation(pos2D.x, pos2D.y);
      }
    }
    if (this.isOpen && this.activeApp === 'weather' && this.game.atmosphere?.autoFlow) {
      const slider = this.bodyEl.querySelector('[data-w-slider]');
      const sLbl = this.bodyEl.querySelector('[data-w-slider-label]');
      const clockEl = this.bodyEl.querySelector('[data-w-clock]');
      const nameEl = this.bodyEl.querySelector('[data-w-name]');
      const tempEl = this.bodyEl.querySelector('[data-w-temp]');
      const hrs = this.game.atmosphere.timeHours;
      if (slider) slider.value = hrs.toFixed(2);
      if (sLbl) sLbl.textContent = `${formatClockTime(hrs)} · ${getTimePeriodLabel(hrs)}`;
      if (clockEl) clockEl.textContent = `KENDALL CAMPUS · ${clk.time}`;
      if (nameEl) nameEl.textContent = p.name;
      if (tempEl) tempEl.textContent = `${p.tempF}°`;
    }
  }

  render() {
    this.syncStatus();
    const isHome = !this.activeApp;
    this.screenEl.classList.toggle('is-home', isHome);
    this.navEl.style.display = isHome ? 'none' : 'flex';
    this.bodyEl.scrollTop = 0;

    if (isHome) {
      this._renderHome();
      return;
    }

    const app = APPS.find((a) => a.id === this.activeApp);
    this.navEl.innerHTML = `
      <button class="vk-phone-nav-btn" data-nav="home" type="button">${ICONS.back} Home</button>
      <span class="vk-phone-nav-title">${app ? app.name : ''}</span>
      <button class="vk-phone-nav-btn" data-nav="close" type="button">Done</button>
    `;
    this.navEl.querySelector('[data-nav="home"]').addEventListener('click', () => this.openApp(null));
    this.navEl.querySelector('[data-nav="close"]').addEventListener('click', () => this.close());

    switch (this.activeApp) {
      case 'map': this._renderMap(); break;
      case 'buzz': this._renderBuzz(); break;
      case 'journal': this._renderJournal(); break;
      case 'schedule': this._renderSchedule(); break;
      case 'camera': this._renderCamera(); break;
      case 'wildlife': this._renderWildlife(); break;
      case 'plants': this._renderPlants(); break;
      case 'radio': this._renderRadio(); break;
      case 'weather': this._renderWeather(); break;
      case 'profile': this._renderProfile(); break;
      case 'settings': this._renderSettings(); break;
      case 'help': this._renderHelp(); break;
      default: this._renderHome(); break;
    }
  }

  _renderHome() {
    const g = this.game;
    const p = g.atmosphere.preset || WEATHER_PRESETS.sunset;
    const clk = g.atmosphere.getClockText ? g.atmosphere.getClockText() : getMiamiClockText(p.id);
    const pos2D = g.getPlayerPos2D();
    const place = g.player.interiors.location() || describeLocation(pos2D.x, pos2D.y);
    const pinned = g.exploreStore.get().pinnedDestination;
    const pinnedDest = pinned ? SCHEDULE_DESTINATIONS[pinned] : null;

    const badges = {
      wildlife: `${g.life.spottedSpecies.size}/${BIRD_SPECIES.length}`,
      plants: `${g.life.spottedFlora.size}/${FLORA_SPECIES.length}`,
    };

    const gridHtml = APPS.map((a) => `
      <button class="vk-app-tile" data-app="${a.id}" type="button">
        <span class="vk-app-icon" style="background:${a.bg};">
          ${ICONS[a.id]}
          ${badges[a.id] ? `<span class="vk-app-badge">${badges[a.id]}</span>` : ''}
        </span>
        <span class="vk-app-name">${a.name}</span>
      </button>
    `).join('');

    this.bodyEl.innerHTML = `
      <div class="vk-phone-home-top">
        <div>
          <div class="vk-phone-home-loc">MDC KENDALL</div>
          <div class="vk-phone-home-place">${place}</div>
          <div class="vk-phone-home-sub">${pinnedDest ? `Pinned: Bldg ${pinnedDest.buildingCode}` : 'Between Classes · Free Roam'}</div>
        </div>
        <div>
          <div class="vk-phone-home-temp">${p.tempF}°</div>
          <div class="vk-phone-home-cond">${clk.desc}</div>
        </div>
      </div>
      <div class="vk-phone-grid">${gridHtml}</div>
    `;

    this.bodyEl.querySelectorAll('[data-app]').forEach((btn) => {
      btn.addEventListener('click', () => this.openApp(btn.dataset.app));
    });
  }

  _renderMap() {
    const g = this.game;
    const st = g.exploreStore.get();
    const destEntries = Object.values(SCHEDULE_DESTINATIONS);

    this.bodyEl.innerHTML = `
      <canvas class="vk-p-map-canvas" width="320" height="220"></canvas>
      <div class="vk-p-row" style="margin-bottom:8px;">
        <span class="vk-p-section" style="margin:0;">CAMPUS DESTINATIONS</span>
        ${st.pinnedDestination ? '<button class="vk-p-btn" data-unpin="1" type="button">Clear Pin</button>' : ''}
      </div>
      ${destEntries.map((d) => {
        const isPinned = st.pinnedDestination === d.id;
        return `
          <div class="vk-p-card ${isPinned ? 'active' : ''}">
            <div class="vk-p-row">
              <div>
                <div class="vk-p-title">Bldg ${d.buildingCode} · ${d.shortLabel.replace(/^Building [^·]+·\s*/i, '')}</div>
                <div class="vk-p-sub">${d.landmarkCue}</div>
              </div>
              <button class="vk-p-btn ${isPinned ? 'primary' : ''}" data-pin="${d.id}" type="button">${isPinned ? 'Pinned' : 'Guide'}</button>
            </div>
          </div>
        `;
      }).join('')}
    `;

    this._drawFullCampusMap(this.bodyEl.querySelector('.vk-p-map-canvas'));

    this.bodyEl.querySelector('[data-unpin]')?.addEventListener('click', () => {
      g.exploreStore.setPinnedDestination(null);
      g.m1Ui.syncScheduleAndPinUi();
      this.render();
    });
    this.bodyEl.querySelectorAll('[data-pin]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.pin;
        const next = st.pinnedDestination === id ? null : id;
        g.exploreStore.setPinnedDestination(next);
        g.m1Ui.syncScheduleAndPinUi();
        this.render();
      });
    });
  }

  _drawFullCampusMap(canvas) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    const sx = w / WORLD_W, sy = h / WORLD_H;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#0e223d';
    ctx.fillRect(0, 0, w, h);

    // Roads
    ctx.strokeStyle = '#334155';
    ctx.lineCap = 'round';
    for (const seg of ROADS) {
      ctx.lineWidth = Math.max(1.5, seg.width * sx);
      ctx.beginPath();
      ctx.moveTo(seg.a[0] * sx, seg.a[1] * sy);
      ctx.lineTo(seg.b[0] * sx, seg.b[1] * sy);
      ctx.stroke();
    }
    // Lakes & pool
    ctx.fillStyle = '#0ea5e9';
    for (const wb of WATER_BODIES) {
      ctx.fillRect(wb.rect.x * sx, wb.rect.y * sy, wb.rect.w * sx, wb.rect.h * sy);
    }
    // Buildings
    ctx.fillStyle = '#1e4b8f';
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 0.8;
    for (const b of BUILDINGS) {
      for (const part of b.parts) {
        ctx.fillRect(part.x * sx, part.y * sy, part.w * sx, part.h * sy);
        ctx.strokeRect(part.x * sx, part.y * sy, part.w * sx, part.h * sy);
      }
      if (b.labelPos && b.code.length <= 3) {
        ctx.fillStyle = '#e2e8f0';
        ctx.font = 'bold 8px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(b.code, b.labelPos[0] * sx, b.labelPos[1] * sy + 3);
        ctx.fillStyle = '#1e4b8f';
      }
    }
    // Pinned destination
    const pinnedId = this.game.exploreStore.get().pinnedDestination;
    if (pinnedId && SCHEDULE_DESTINATIONS[pinnedId]) {
      const anchor = MILESTONE1_ANCHORS[SCHEDULE_DESTINATIONS[pinnedId].anchor];
      if (anchor) {
        ctx.strokeStyle = '#5eead4';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(anchor.pos[0] * sx, anchor.pos[1] * sy, 6, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    // Player dot
    const p2 = this.game.getPlayerPos2D();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(p2.x * sx, p2.y * sy, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  _renderJournal() {
    const g = this.game;
    const st = g.exploreStore.get();
    const tab = this.journalTab;

    let content = '';
    if (tab === 'observations') {
      const obsList = Object.values(JOURNAL_TEMPLATES);
      content = obsList.map((tpl) => {
        const done = st.observations.includes(tpl.id);
        return `
          <div class="vk-p-card ${done ? 'active' : ''}">
            <div class="vk-p-row">
              <div class="vk-p-title">${done ? tpl.title : 'Unrecorded Observation'}</div>
              <span class="vk-p-meta">${done ? 'Saved' : 'Open'}</span>
            </div>
            <div class="vk-p-sub">${done ? tpl.body : tpl.hint}</div>
          </div>
        `;
      }).join('') + `
        <div class="vk-p-card">
          <div class="vk-p-row">
            <div>
              <div class="vk-p-title">Wildlife &amp; Plants</div>
              <div class="vk-p-sub">Birds: ${g.life.spottedSpecies.size}/${BIRD_SPECIES.length} · Plants: ${g.life.spottedFlora.size}/${FLORA_SPECIES.length}</div>
            </div>
            <button class="vk-p-btn" data-jump="wildlife" type="button">Guides</button>
          </div>
        </div>
      `;
    } else if (tab === 'people') {
      const metIds = new Set(st.peopleMet);
      const directory = Object.values(PEOPLE_DIRECTORY);
      const extraStudents = [...metIds]
        .filter((id) => classmatesById.has(id) && !PEOPLE_DIRECTORY[id])
        .map((id) => {
          const c = classmatesById.get(id);
          return { id, name: c.name, role: c.course?.title || 'MDC Student', note: c.project || 'Met on Kendall Campus.' };
        });
      const allPeople = [...directory, ...extraStudents];
      content = allPeople.map((person) => {
        const met = metIds.has(person.id);
        return `
          <div class="vk-p-card ${met ? 'active' : ''}">
            <div class="vk-p-row">
              <div class="vk-p-title">${person.name}</div>
              <span class="vk-p-meta">${met ? 'Met' : 'Around campus'}</span>
            </div>
            <div class="vk-p-sub">${person.role}${met ? ` — ${person.note}` : ''}</div>
          </div>
        `;
      }).join('');
    } else {
      const roll = g.photos?.roll || [];
      content = roll.length
        ? `<div class="vk-p-card">
             <div class="vk-p-title">Campus Photo Roll (${roll.length}/6)</div>
             <div class="vk-p-thumbs">${roll.map((ph) => `<img src="${ph.src}" alt="${ph.place || 'Campus photo'}">`).join('')}</div>
           </div>`
        : `<div class="vk-p-card"><div class="vk-p-title">No photos yet</div><div class="vk-p-sub">Open the Camera app or press C to capture campus architecture and moments.</div></div>`;
    }

    this.bodyEl.innerHTML = `
      <div class="vk-p-tabs">
        <button class="${tab === 'observations' ? 'active' : ''}" data-jtab="observations" type="button">Notes (${st.observations.length})</button>
        <button class="${tab === 'people' ? 'active' : ''}" data-jtab="people" type="button">People (${st.peopleMet.length})</button>
        <button class="${tab === 'photos' ? 'active' : ''}" data-jtab="photos" type="button">Photos (${g.photos?.roll?.length || 0})</button>
      </div>
      ${content}
    `;

    this.bodyEl.querySelectorAll('[data-jtab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.journalTab = btn.dataset.jtab;
        this.render();
      });
    });
    this.bodyEl.querySelector('[data-jump="wildlife"]')?.addEventListener('click', () => this.openApp('wildlife'));
  }

  _renderSchedule() {
    const g = this.game;
    const st = g.exploreStore.get();
    const classes = Object.values(SCHEDULE_DESTINATIONS);
    const nightClasses = g.dailyLife?.getNightClasses ? g.dailyLife.getNightClasses() : [];
    const isEvening = (g.atmosphere?.getNightFactor?.() || 0) > 0.35;

    this.bodyEl.innerHTML = `
      <div class="vk-p-section">TODAY'S CLASSES &amp; SPACES</div>
      ${classes.map((d) => {
        const pinned = st.pinnedDestination === d.id;
        return `
          <div class="vk-p-card ${pinned ? 'active' : ''}">
            <div class="vk-p-row">
              <div class="vk-p-title">${d.courseTitle}</div>
              <span class="vk-p-meta">Bldg ${d.buildingCode}</span>
            </div>
            <div class="vk-p-sub">${d.roomsSummary}</div>
            <div class="vk-p-sub" style="color:#94a3b8;font-size:0.7rem;">${d.landmarkCue}</div>
            <div style="margin-top:8px;display:flex;gap:6px;">
              <button class="vk-p-btn ${pinned ? 'primary' : ''}" data-sched-pin="${d.id}" type="button">${pinned ? 'Directions Active (Unpin)' : 'Show the way'}</button>
            </div>
          </div>
        `;
      }).join('')}
      ${nightClasses.length ? `
        <div class="vk-p-section" style="margin-top:14px;">TONIGHT'S EVENING CLASSES ${isEvening ? '· LIVE NOW' : ''}</div>
        <div class="vk-p-sub" style="margin-bottom:8px;color:#94a3b8;font-size:0.71rem;">
          Kendall gets peaceful and quiet after 7 PM — only a few lit classrooms stay active tonight:
        </div>
        ${nightClasses.map((nc) => `
          <div class="vk-p-card ${isEvening ? 'active' : ''}">
            <div class="vk-p-row">
              <div class="vk-p-title">${nc.code} · ${nc.title}</div>
              <span class="vk-p-meta">Bldg ${nc.bldg}</span>
            </div>
            <div class="vk-p-sub">${nc.prof} · ${nc.time}</div>
            <div class="vk-p-sub" style="color:#94a3b8;font-size:0.7rem;">${nc.room}</div>
          </div>
        `).join('')}
      ` : ''}
    `;

    this.bodyEl.querySelectorAll('[data-sched-pin]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.schedPin;
        g.exploreStore.setPinnedDestination(st.pinnedDestination === id ? null : id);
        g.m1Ui.syncScheduleAndPinUi();
        this.render();
      });
    });
  }

  _renderCamera() {
    const g = this.game;
    const roll = g.photos?.roll || [];
    this.bodyEl.innerHTML = `
      <div class="vk-p-card">
        <div class="vk-p-title">Campus Photography Viewfinder</div>
        <div class="vk-p-sub">Frame buildings, courtyards, and student life with zoom lenses and crouch height.</div>
        <div style="margin-top:10px;display:flex;flex-direction:column;gap:7px;">
          <button class="vk-p-btn primary full" data-cam="open" type="button">Open Camera Viewfinder (C)</button>
          <button class="vk-p-btn full" data-cam="bino" type="button">${g.player.binoculars ? 'Close Birding Binoculars (Z)' : 'Birding Binoculars (Z)'}</button>
          <button class="vk-p-btn full" data-cam="clean" type="button">Clean Screenshot View (H)</button>
        </div>
      </div>
      <div class="vk-p-section">SAVED ROLL (${roll.length}/6)</div>
      ${roll.length
        ? `<div class="vk-p-card"><div class="vk-p-thumbs">${roll.map((ph) => `<img src="${ph.src}" alt="${ph.place || 'Photo'}">`).join('')}</div></div>`
        : `<div class="vk-p-card"><div class="vk-p-sub">Your saved campus photos will appear here.</div></div>`}
    `;

    this.bodyEl.querySelector('[data-cam="open"]').addEventListener('click', () => {
      this.close();
      g.photos.open();
    });
    this.bodyEl.querySelector('[data-cam="bino"]').addEventListener('click', () => {
      this.close();
      g._toggleBinoculars();
    });
    this.bodyEl.querySelector('[data-cam="clean"]').addEventListener('click', () => {
      this.close();
      g.toggleCleanScreenshotMode(true);
    });
  }

  _renderBuzz() {
    const g = this.game;
    const nightFactor = g.atmosphere?.getNightFactor ? g.atmosphere.getNightFactor() : 0;
    const gymBasketball = g.world?.gymInterior?.getScoreSummary ? g.world.gymInterior.getScoreSummary() : null;
    const buzz = g.dailyLife ? g.dailyLife.getTodayBuzz(g.atmosphere.currentId, g.events?.activeEvent, nightFactor, gymBasketball) : [];
    const votedBadge = g.dailyLife?.hasVoted
      ? `<div class="vk-p-card active" style="border-color:rgba(250,204,21,0.5);">
           <div class="vk-p-row">
             <div class="vk-p-title">I Voted · Yo Voté · Mwen Vote</div>
             <span class="vk-p-meta" style="color:#fde047;">Sticker</span>
           </div>
           <div class="vk-p-sub">Earned at the Building M Miami-Dade Early Voting booth.</div>
         </div>`
      : '';

    this.bodyEl.innerHTML = `
      <div class="vk-p-section">TODAY AT KENDALL CAMPUS</div>
      ${votedBadge}
      ${buzz.length ? buzz.map((item) => `
        <div class="vk-p-card">
          <div class="vk-p-row">
            <div class="vk-p-title">${item.title}</div>
            <span class="vk-p-meta">${item.tag}</span>
          </div>
          <div class="vk-p-sub">${item.text}</div>
        </div>
      `).join('') : `
        <div class="vk-p-card">
          <div class="vk-p-title">Quiet Day Around Campus</div>
          <div class="vk-p-sub">No big crowds today — a great afternoon to wander between buildings, spot lizards on the warm walkways, or read The Reporter.</div>
        </div>
      `}
      <div class="vk-p-sub" style="margin-top:8px;color:#94a3b8;font-size:0.71rem;">
        Every visit rolls a different mix of student clubs, giveaways, campus scenes, and rare Miami weather. Check The Reporter boxes outside Buildings 2, 6, 8, M, and R for today's edition!
      </div>
    `;
  }

  _renderWildlife() {
    const g = this.game;
    const count = g.life.spottedSpecies.size;
    this.bodyEl.innerHTML = `
      <div class="vk-p-section">KENDALL WILDLIFE (${count} OF ${BIRD_SPECIES.length} DISCOVERED)</div>
      ${BIRD_SPECIES.map((sp) => {
        const done = g.life.spottedSpecies.has(sp.id);
        const cat = sp.category === 'reptile' ? 'Reptile' : 'Bird';
        return `
          <div class="vk-p-card ${done ? 'active' : ''}">
            <div class="vk-p-row">
              <div class="vk-p-title">${sp.name}</div>
              <span class="vk-p-meta">${done ? 'Spotted' : cat}</span>
            </div>
            <div class="vk-p-sub" style="color:#fda4af;font-size:0.71rem;">${sp.spanish}</div>
            <div class="vk-p-sub">${done ? sp.fact : `Where to look: ${sp.hint}`}</div>
          </div>
        `;
      }).join('')}
    `;
  }

  _renderPlants() {
    const g = this.game;
    const count = g.life.spottedFlora.size;
    this.bodyEl.innerHTML = `
      <div class="vk-p-section">SOUTH FLORIDA FLORA (${count} OF ${FLORA_SPECIES.length} IDENTIFIED)</div>
      ${FLORA_SPECIES.map((sp) => {
        const done = g.life.spottedFlora.has(sp.id);
        return `
          <div class="vk-p-card ${done ? 'active' : ''}">
            <div class="vk-p-row">
              <div class="vk-p-title">${sp.name}</div>
              <span class="vk-p-meta">${done ? 'Identified' : 'Undiscovered'}</span>
            </div>
            <div class="vk-p-sub" style="color:#5eead4;font-style:italic;font-size:0.71rem;">${sp.latin} · ${sp.spanish}</div>
            <div class="vk-p-sub">${done ? sp.fact : `Where to find it: ${sp.hint}`}</div>
          </div>
        `;
      }).join('')}
    `;
  }

  _renderRadio() {
    const g = this.game;
    const cur = g.audio.getStation();
    const stations = g.audio.stations || [];

    this.bodyEl.innerHTML = `
      <div class="vk-p-card active">
        <div class="vk-p-meta">NOW PLAYING</div>
        <div class="vk-p-title" style="margin-top:2px;">${cur.name}</div>
        <div class="vk-p-sub">${cur.genre}</div>
      </div>
      <div class="vk-p-section">STATIONS</div>
      ${stations.map((st, idx) => {
        const isCur = idx === g.audio.stationIndex;
        return `
          <div class="vk-p-card ${isCur ? 'active' : ''}" style="cursor:pointer;" data-station="${idx}">
            <div class="vk-p-row">
              <div>
                <div class="vk-p-title">${st.name}</div>
                <div class="vk-p-sub">${st.genre}</div>
              </div>
              <span class="vk-p-meta">${isCur ? 'Playing' : 'Tune'}</span>
            </div>
          </div>
        `;
      }).join('')}
      <div class="vk-p-section">AUDIO CONTROLS</div>
      <div class="vk-p-row" style="gap:8px;">
        <button class="vk-p-btn ${g.audio.muted ? 'coral' : ''} full" data-ra="mute" type="button">${g.audio.muted ? 'Unmute Audio (M)' : 'Mute Audio (M)'}</button>
        <button class="vk-p-btn ${g.life.speechEnabled ? 'primary' : ''} full" data-ra="voices" type="button">Voices: ${g.life.speechEnabled ? 'On' : 'Off'}</button>
      </div>
    `;

    this.bodyEl.querySelectorAll('[data-station]').forEach((el) => {
      el.addEventListener('click', () => {
        g.audio.ensureStarted();
        g.audio.stationIndex = Number(el.dataset.station) % stations.length;
        g._syncRadioUi();
        g.showRadioNotice(g.audio.getStation());
        this.render();
      });
    });
    this.bodyEl.querySelector('[data-ra="mute"]').addEventListener('click', () => {
      g._toggleMute();
      this.render();
    });
    this.bodyEl.querySelector('[data-ra="voices"]').addEventListener('click', () => {
      g.toggleVoices();
      this.render();
    });
  }

  _renderWeather() {
    const g = this.game;
    const atm = g.atmosphere;
    const cur = atm.preset || WEATHER_PRESETS.sunset;
    const hours = atm.timeHours ?? 17.75;
    const clk = atm.getClockText ? atm.getClockText() : getMiamiClockText(cur.id);
    const overlay = atm.weatherOverlay || 'clear';
    const autoFlow = Boolean(atm.autoFlow);
    const live = g.liveWeather;
    const source = cur.weatherSource || 'manual';
    const sourceTag = source === 'live-clock'
      ? 'LIVE KENDALL + CLOCK'
      : source === 'live'
        ? 'LIVE KENDALL WEATHER'
        : source === 'random'
          ? 'RANDOM MIAMI FORECAST'
          : 'KENDALL CAMPUS';
    const windStr = Number.isFinite(cur.windMph) ? ` · Wind ${cur.windMph} mph` : '';

    const timeShortcuts = [
      { label: 'Morning', sub: '8:30 AM', h: 8.5 },
      { label: 'Midday', sub: '1:45 PM', h: 13.75 },
      { label: 'Golden Hr', sub: '5:45 PM', h: 17.75 },
      { label: 'Night', sub: '8:20 PM', h: 20.35 },
    ];
    const weatherOptions = [
      { id: 'clear', title: 'Clear Miami Sky', sub: 'Bright sunshine or starry evening breeze' },
      { id: 'sunshower', title: 'Miami Sunshower', sub: 'Passing 5-minute tropical rain & rainbow after' },
      { id: 'cold_front', title: 'Rare 54°F Cold Front', sub: 'Crisp low humidity & cold-stunned iguanas' },
    ];

    const liveSub = live
      ? `${live.tempF}°F · ${live.condition} · ${live.humidity}% Hum · ${live.miamiTimeLabel || ''}`
      : 'Checking 11011 SW 104th St live weather…';

    this.bodyEl.innerHTML = `
      <div class="vk-p-card active">
        <div class="vk-p-row">
          <div>
            <div class="vk-p-meta" data-w-clock>${sourceTag} · ${clk.time}</div>
            <div class="vk-p-title" data-w-name style="font-size:1.05rem;margin-top:2px;">${cur.name}</div>
            <div class="vk-p-sub" data-w-sub>${cur.humidity}% Humidity · Feels like ${cur.heatIndexF}°F${windStr}</div>
          </div>
          <div data-w-temp style="font-size:1.75rem;font-weight:300;">${cur.tempF}°</div>
        </div>
      </div>

      <div class="vk-p-section">REAL KENDALL &amp; RANDOM WEATHER</div>
      <div class="vk-p-card">
        <div class="vk-p-meta">11011 SW 104TH ST · REAL-TIME MIAMI</div>
        <div class="vk-p-sub" style="margin:3px 0 9px;">${liveSub}</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:7px;">
          <button class="vk-p-btn ${source === 'live' ? 'primary' : ''}" data-w-live="weather" type="button" style="width:100%;">
            ${source === 'live' ? 'Live Weather On' : 'Use Live Weather'}
          </button>
          <button class="vk-p-btn ${source === 'live-clock' ? 'primary' : ''}" data-w-live="clock" type="button" style="width:100%;">
            ${source === 'live-clock' ? 'Live + Clock On' : 'Live + Miami Clock'}
          </button>
        </div>
        <button class="vk-p-btn ${source === 'random' ? 'primary' : ''}" data-w-random type="button" style="width:100%;">
          🎲 Roll Random Miami Temp &amp; Weather
        </button>
      </div>

      <div class="vk-p-section">CAMPUS TIME OF DAY</div>
      <div class="vk-p-card">
        <div class="vk-p-row" style="margin-bottom:6px;">
          <div class="vk-p-title" data-w-slider-label>${formatClockTime(hours)} · ${getTimePeriodLabel(hours)}</div>
          <button class="vk-p-btn ${autoFlow ? 'primary' : ''}" data-w-autoflow type="button">${autoFlow ? 'Flowing' : 'Auto-Flow'}</button>
        </div>
        <input class="vk-time-slider" data-w-slider type="range" min="6" max="23.5" step="0.25" value="${hours.toFixed(2)}" aria-label="Time of Day">
        <div class="vk-time-ticks">
          <span>6 AM</span><span>12 PM</span><span>6 PM</span><span>11 PM</span>
        </div>
        <div class="vk-time-pills">
          ${timeShortcuts.map((s) => `
            <button class="vk-time-pill ${Math.abs(hours - s.h) < 0.65 ? 'active' : ''}" data-w-hour="${s.h}" type="button">
              <strong>${s.label}</strong>
              <span>${s.sub}</span>
            </button>
          `).join('')}
        </div>
      </div>

      <div class="vk-p-section">MANUAL PRESETS</div>
      ${weatherOptions.map((opt) => {
        const active = source === 'manual' && overlay === opt.id;
        return `
          <div class="vk-p-card ${active ? 'active' : ''}" style="cursor:pointer;" data-w-overlay="${opt.id}">
            <div class="vk-p-row">
              <div>
                <div class="vk-p-title">${opt.title}</div>
                <div class="vk-p-sub">${opt.sub}</div>
              </div>
              <span class="vk-p-meta">${active ? 'Active' : 'Set'}</span>
            </div>
          </div>
        `;
      }).join('')}
    `;

    const slider = this.bodyEl.querySelector('[data-w-slider]');
    const updateReadout = (p) => {
      const c = atm.getClockText();
      const clockEl = this.bodyEl.querySelector('[data-w-clock]');
      const nameEl = this.bodyEl.querySelector('[data-w-name]');
      const subEl = this.bodyEl.querySelector('[data-w-sub]');
      const tempEl = this.bodyEl.querySelector('[data-w-temp]');
      const sLbl = this.bodyEl.querySelector('[data-w-slider-label]');
      const tag = p.weatherSource === 'live-clock'
        ? 'LIVE KENDALL + CLOCK'
        : p.weatherSource === 'live'
          ? 'LIVE KENDALL WEATHER'
          : p.weatherSource === 'random'
            ? 'RANDOM MIAMI FORECAST'
            : 'KENDALL CAMPUS';
      const wTxt = Number.isFinite(p.windMph) ? ` · Wind ${p.windMph} mph` : '';
      if (clockEl) clockEl.textContent = `${tag} · ${c.time}`;
      if (nameEl) nameEl.textContent = p.name;
      if (subEl) subEl.textContent = `${p.humidity}% Humidity · Feels like ${p.heatIndexF}°F${wTxt}`;
      if (tempEl) tempEl.textContent = `${p.tempF}°`;
      if (sLbl) sLbl.textContent = `${formatClockTime(atm.timeHours)} · ${getTimePeriodLabel(atm.timeHours)}`;
      this.bodyEl.querySelectorAll('[data-w-hour]').forEach((b) => {
        b.classList.toggle('active', Math.abs(atm.timeHours - Number(b.dataset.wHour)) < 0.65);
      });
    };

    if (!live) {
      g.fetchLiveKendallWeather?.(false).then((w) => {
        if (w && this.isOpen && this.activeApp === 'weather') this.render();
      });
    }

    this.bodyEl.querySelectorAll('[data-w-live]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const syncClock = btn.dataset.wLive === 'clock';
        btn.disabled = true;
        await g.applyLiveKendallWeather({ syncClock, savePref: true, showNotice: true });
        this.render();
      });
    });

    this.bodyEl.querySelector('[data-w-random]')?.addEventListener('click', () => {
      g.rollRandomWeather(true);
      this.render();
    });

    slider?.addEventListener('input', () => {
      if (atm.autoFlow) g.setAutoFlowTime(false);
      const p = g.setTimeOfDay(Number(slider.value));
      updateReadout(p);
    });
    slider?.addEventListener('change', () => {
      g.showLocationNotice(true);
    });

    this.bodyEl.querySelectorAll('[data-w-hour]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (atm.autoFlow) g.setAutoFlowTime(false);
        const h = Number(btn.dataset.wHour);
        const p = g.setTimeOfDay(h);
        if (slider) slider.value = h.toFixed(2);
        updateReadout(p);
        g.showLocationNotice(true);
      });
    });

    this.bodyEl.querySelector('[data-w-autoflow]')?.addEventListener('click', () => {
      g.setAutoFlowTime(!atm.autoFlow);
      this.render();
    });

    this.bodyEl.querySelectorAll('[data-w-overlay]').forEach((el) => {
      el.addEventListener('click', () => {
        g.setWeatherOverlay(el.dataset.wOverlay);
        g.showLocationNotice(true);
        this.render();
      });
    });
  }

  _renderProfile() {
    const g = this.game;
    const activeChar = g.player.charDef;
    const activeEvId = g.events?.activeEvent ? g.events.activeEvent.id : 'none';

    this.bodyEl.innerHTML = `
      <div class="vk-p-card active">
        <div class="vk-p-meta">STUDENT ID · MDC KENDALL</div>
        <div class="vk-p-title" style="font-size:0.98rem;margin-top:2px;">${activeChar.name} ${activeChar.nickname}</div>
        <div class="vk-p-sub">${activeChar.major} · ${activeChar.homeBuilding}</div>
      </div>
      <div class="vk-p-section">SWITCH STUDENT</div>
      ${CHARACTERS.map((c) => {
        const sel = c.id === g.player.charId;
        return `
          <div class="vk-p-card ${sel ? 'active' : ''}" style="cursor:pointer;" data-char="${c.id}">
            <div class="vk-p-row">
              <div>
                <div class="vk-p-title">${c.name}</div>
                <div class="vk-p-sub">${c.major} · ${c.homeBuilding}</div>
              </div>
              <span class="vk-p-meta">${sel ? 'Active' : 'Choose'}</span>
            </div>
          </div>
        `;
      }).join('')}
      <div class="vk-p-section">CAMPUS ATMOSPHERE &amp; EVENTS</div>
      ${CAMPUS_EVENTS.map((ev) => {
        const live = activeEvId === ev.id;
        return `
          <div class="vk-p-card ${live ? 'active' : ''}" style="cursor:pointer;" data-ev="${ev.id}">
            <div class="vk-p-row">
              <div>
                <div class="vk-p-title">${ev.name}</div>
                <div class="vk-p-sub">${ev.locationName}</div>
              </div>
              <span class="vk-p-meta">${live ? 'Live' : 'Visit'}</span>
            </div>
          </div>
        `;
      }).join('')}
      <div class="vk-p-card ${activeEvId === 'none' ? 'active' : ''}" style="cursor:pointer;" data-ev="none">
        <div class="vk-p-row">
          <div>
            <div class="vk-p-title">Regular Campus Day</div>
            <div class="vk-p-sub">Quiet everyday student rhythms</div>
          </div>
          <span class="vk-p-meta">${activeEvId === 'none' ? 'Active' : 'Set'}</span>
        </div>
      </div>
    `;

    this.bodyEl.querySelectorAll('[data-char]').forEach((el) => {
      el.addEventListener('click', () => {
        g.player.setCharacter(Number(el.dataset.char));
        g._syncCharUi();
        this.render();
      });
    });
    this.bodyEl.querySelectorAll('[data-ev]').forEach((el) => {
      el.addEventListener('click', () => {
        const ev = g.events.setEvent(el.dataset.ev);
        if (ev) {
          g.stopTrip(true);
          const dx = ev.pos2D[0] - ev.teleport2D[0];
          const dy = ev.pos2D[1] - ev.teleport2D[1];
          g.player.teleportTo2D(ev.teleport2D[0], ev.teleport2D[1], Math.atan2(dx, dy));
          this.close();
          g.showLocationNotice(true, ev.name, ev.locationName);
        } else {
          this.render();
        }
      });
    });
  }

  _renderSettings() {
    const g = this.game;
    const prefs = g.hudPrefs;
    const isFirst = g.player.cameraMode === 'first';

    this.bodyEl.innerHTML = `
      <div class="vk-p-section">HUD DISPLAY MODE</div>
      <div class="vk-p-seg" role="radiogroup" aria-label="HUD display mode">
        <button class="${prefs.hudMode === 'immersive' ? 'active' : ''}" data-hud="immersive" type="button">Immersive</button>
        <button class="${prefs.hudMode === 'minimal' ? 'active' : ''}" data-hud="minimal" type="button">Minimal</button>
        <button class="${prefs.hudMode === 'full' ? 'active' : ''}" data-hud="full" type="button">Full</button>
      </div>
      <div class="vk-p-sub" style="margin:6px 2px 10px;">
        ${prefs.hudMode === 'immersive'
          ? 'Hides minimap, next class reminder, and auto-hides phone icon.'
          : prefs.hudMode === 'minimal'
            ? 'Small minimap, quiet next class reminder, phone icon, and contextual prompts.'
            : 'Shows weather, wildlife/plant counts, next class reminder, character, radio, and control bar.'}
      </div>

      <div class="vk-p-card" style="margin-bottom:10px;">
        <div class="vk-p-row">
          <div>
            <div class="vk-p-title">Show Next Class Reminder</div>
            <div class="vk-p-sub" style="margin-top:1px;">Subtle upper-left note while exploring</div>
          </div>
          <button class="vk-p-btn ${g.isNextClassReminderEnabled() ? 'primary' : ''}" data-set="nextClass" type="button">${g.isNextClassReminderEnabled() ? 'On' : 'Off'}</button>
        </div>
      </div>

      <div class="vk-p-section">VIEW &amp; AUDIO</div>
      <div class="vk-p-card">
        <div class="vk-p-row" style="margin-bottom:8px;">
          <span class="vk-p-title">Camera View (V)</span>
          <button class="vk-p-btn" data-set="cam" type="button">${isFirst ? '1st Person' : '3rd Person'}</button>
        </div>
        <div class="vk-p-row" style="margin-bottom:8px;">
          <span class="vk-p-title">Clean Screenshot View</span>
          <button class="vk-p-btn" data-set="clean" type="button">Hide HUD (H)</button>
        </div>
        <div class="vk-p-row" style="margin-bottom:8px;">
          <span class="vk-p-title">Audio (M)</span>
          <button class="vk-p-btn ${g.audio.muted ? 'coral' : ''}" data-set="mute" type="button">${g.audio.muted ? 'Muted' : 'Sound On'}</button>
        </div>
        <div class="vk-p-row" style="margin-bottom:8px;">
          <span class="vk-p-title">NPC Voices</span>
          <button class="vk-p-btn" data-set="voices" type="button">${g.life.speechEnabled ? 'On' : 'Off'}</button>
        </div>
        <div class="vk-p-row" style="margin-bottom:8px;">
          <span class="vk-p-title">Touch Controls</span>
          <button class="vk-p-btn" data-set="touch" type="button">${g.touchEnabled ? 'Shown' : 'Hidden'}</button>
        </div>
        <div class="vk-p-row">
          <span class="vk-p-title">Fullscreen</span>
          <button class="vk-p-btn" data-set="fs" type="button">${document.fullscreenElement ? 'Exit' : 'Enter'}</button>
        </div>
      </div>

      <div class="vk-p-section">MODES</div>
      <div style="display:flex;flex-direction:column;gap:7px;">
        <button class="vk-p-btn primary full" data-set="trials" type="button">Campus Dash Time Trials (8 Races)</button>
        <button class="vk-p-btn full" data-set="2d" type="button">Switch to Classic 2D Game</button>
      </div>
    `;

    this.bodyEl.querySelectorAll('[data-hud]').forEach((btn) => {
      btn.addEventListener('click', () => {
        g.setHudMode(btn.dataset.hud);
        this.render();
      });
    });
    this.bodyEl.querySelector('[data-set="nextClass"]').addEventListener('click', () => {
      g.setNextClassReminder(!g.isNextClassReminderEnabled(), true);
      this.render();
    });
    this.bodyEl.querySelector('[data-set="cam"]').addEventListener('click', () => {
      g._toggleCamera();
      this.render();
    });
    this.bodyEl.querySelector('[data-set="clean"]').addEventListener('click', () => {
      this.close();
      g.toggleCleanScreenshotMode(true);
    });
    this.bodyEl.querySelector('[data-set="mute"]').addEventListener('click', () => {
      g._toggleMute();
      this.render();
    });
    this.bodyEl.querySelector('[data-set="voices"]').addEventListener('click', () => {
      g.toggleVoices();
      this.render();
    });
    this.bodyEl.querySelector('[data-set="touch"]').addEventListener('click', () => {
      g.setTouchEnabled(!g.touchEnabled);
      this.render();
    });
    this.bodyEl.querySelector('[data-set="fs"]').addEventListener('click', () => {
      if (!document.fullscreenElement) g.root.requestFullscreen?.().catch(() => {});
      else document.exitFullscreen?.().catch(() => {});
      setTimeout(() => this.render(), 180);
    });
    this.bodyEl.querySelector('[data-set="trials"]').addEventListener('click', () => {
      this.close();
      g._openMissionsModal();
    });
    this.bodyEl.querySelector('[data-set="2d"]').addEventListener('click', () => {
      this.close();
      g.onSwitchTo2D();
    });
  }

  _renderHelp() {
    const rows = [
      ['WASD / Arrows', 'Walk around campus'],
      ['Shift', 'Sprint (unlimited in exploration)'],
      ['Space', 'Jump onto planters & benches'],
      ['Drag Mouse / Thumb', 'Look around'],
      ['E', 'Talk, sit, spot wildlife, or enter doors'],
      ['Tab', 'Switch between nearby actions'],
      ['I', 'Open or close Smartphone'],
      ['J / B / P', 'Journal, Wildlife, or Plants app'],
      ['C / Z', 'Camera viewfinder / Birding binoculars'],
      ['F / H (in cart)', 'Drive cart or scooter / Horn'],
      ['T / N / V / M', 'Weather / Radio / Camera view / Mute'],
      ['H (on foot) / F2', 'Clean Screenshot Mode (hide all HUD)'],
      ['Esc', 'Back / Close phone / Pause & Modes'],
    ];

    this.bodyEl.innerHTML = `
      <div class="vk-p-card">
        <div class="vk-p-title">Between Classes</div>
        <div class="vk-p-sub">There is no countdown or required checklist in exploration. Wander campus, sit by the fountain, enter buildings, attend lectures, or launch Time Trials anytime from Pause (Esc) or Settings.</div>
      </div>
      <div class="vk-p-section">CONTROLS</div>
      <div class="vk-p-card">
        ${rows.map(([k, desc]) => `
          <div class="vk-p-row" style="padding:4px 0;border-bottom:1px solid rgba(255,255,255,0.06);">
            <span style="font-size:0.72rem;font-weight:800;color:#5eead4;">${k}</span>
            <span style="font-size:0.72rem;color:#cbd5e1;text-align:right;">${desc}</span>
          </div>
        `).join('')}
      </div>
    `;
  }
}
