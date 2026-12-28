import { classmatesById } from './studentStories.js';
// Vice Kendall | Between Classes — Milestone 1 UI Controllers
// Renders:
// 1. Pocket Journal (Schedule / Discoveries [reusing Birds & Flora] / People)
// 2. Non-blocking Architecture Instructor Panel (with daylight preview & SVG diagram fallback)
// 3. Non-blocking Prof. Freer Mini-Class & Live Arrival Radius Experiment Panel

import { BIRD_SPECIES, FLORA_SPECIES } from './campusData.js';
import {
  MILESTONE1_ANCHORS,
  SCHEDULE_DESTINATIONS,
  ARCHITECTURE_ENCOUNTER,
  FACADE_SHADE_SVG,
  FREER_MINICLASS,
  JOURNAL_TEMPLATES,
  PEOPLE_DIRECTORY,
} from './exploreData.js';

export class Milestone1UI {
  constructor(game) {
    this.game = game;
    this.store = game.exploreStore;
    this.panelEl = game.vkPanelEl;
    this.scheduleCardEl = game.scheduleCardEl;
    this.nextClassEl = game.nextClassEl;
    this.nextClassBtnEl = game.nextClassBtnEl;
    this.nextClassMenuEl = game.nextClassMenuEl;
    this.pinChipEl = game.pinChipEl;
    this.seatedBarEl = game.seatedBarEl;
    this.captionEl = game.captionEl;

    this.nextClassMenuOpen = false;
    this.activeNextClassDestId = 'bldg9.class';

    this.activeOverlay = null; // null | 'architecture' | 'freer' | 'archNote' | 'classmate'
    this.archNode = 'invite';
    this.archPreviewPrevWeather = null;

    this.freerStep = 0; // 0=opening/return, 1=ring walk, 2=code+slider, 3=closing
    this.freerOpeningChoice = null;
    this.freerRadiusChanged = false;
    this.freerStandaloneSandbox = false;
    this.exampleCycleIdx = 0;

    this.captionTimer = 0;
    this.journalTab = 'discoveries';
  }

  isBlockingMovement() {
    // Dialogue panels consume movement input, EXCEPT the live radius experiment steps (1 & 2)
    // where walking back and forth across the ring is part of the lesson!
    if (!this.activeOverlay) return false;
    if (this.activeOverlay === 'freer' && (this.freerStep === 1 || this.freerStep === 2)) {
      return false;
    }
    return true;
  }

  isAnyOverlayOpen() {
    return this.activeOverlay !== null;
  }

  showCaption(text, duration = 4.2) {
    if (!this.captionEl || !text) return;
    this.captionEl.textContent = text;
    this.captionEl.classList.add('visible');
    this.captionTimer = duration;
  }

  tickCaption(dt) {
    if (this.captionTimer > 0) {
      this.captionTimer -= dt;
      if (this.captionTimer <= 0 && this.captionEl) {
        this.captionEl.classList.remove('visible');
      }
    }
  }

  toggleNextClassMenu(force = null) {
    if (!this.nextClassEl || !this.nextClassBtnEl) return;
    const next = force !== null ? Boolean(force) : !this.nextClassMenuOpen;
    this.nextClassMenuOpen = next;
    this.nextClassEl.classList.toggle('menu-open', next);
    this.nextClassBtnEl.setAttribute('aria-expanded', next ? 'true' : 'false');
  }

  closeNextClassMenu() {
    if (!this.nextClassMenuOpen) return;
    this.toggleNextClassMenu(false);
  }

  _resolveNextClassEntry(st) {
    const attended = new Set(st.attendedClasses || []);
    const pinnedId = st.pinnedDestination;

    // Real walkable campus courses mapped strictly to existing SCHEDULE_DESTINATIONS & indoor classrooms
    const realClasses = [
      {
        roomId: 'JavaScript',
        destId: 'bldg9.class',
        title: 'Programming',
        meta: 'Prof. Freer · Building 6',
        sub: st.freer.status === 'in_progress' ? 'In progress · Building 6' : 'Room 6120 & JavaScript Lab',
        done: Boolean(st.freer.completed) || attended.has('JavaScript'),
      },
      {
        roomId: 'Arts & Philosophy',
        destId: 'bldgM.arts',
        title: 'Photography & Visual Arts',
        meta: 'Prof. Kim · Building M',
        sub: 'Arts & Philosophy studio',
        done: attended.has('Arts & Philosophy'),
      },
      {
        roomId: 'Classroom',
        destId: 'bldg6.mccarthy',
        title: 'Design Studio',
        meta: 'Prof. Solano · Building 9',
        sub: 'East side of Fred Shaw Plaza',
        done: attended.has('Classroom'),
      },
      {
        roomId: '6120',
        destId: 'bldg9.class',
        title: 'Public Speaking',
        meta: 'Prof. Dorsey · Building 6',
        sub: 'Room 6120 Lecture Hall',
        done: attended.has('6120'),
      },
      {
        roomId: 'ENTEC',
        destId: 'bldg9.class',
        title: 'Game Loops · ENTEC',
        meta: 'Prof. Vega · Building 6',
        sub: 'ENTEC Computer Lab',
        done: attended.has('ENTEC'),
      },
    ];

    const upcoming = realClasses.find((c) => !c.done) || null;

    // If the player explicitly pinned a specific destination from Schedule, reflect that cleanly
    if (pinnedId && SCHEDULE_DESTINATIONS[pinnedId]) {
      const matchClass = realClasses.find((c) => c.destId === pinnedId && !c.done)
        || realClasses.find((c) => c.destId === pinnedId);
      if (matchClass && pinnedId === (upcoming?.destId || 'bldg9.class')) {
        return {
          kicker: 'NEXT CLASS',
          title: matchClass.title,
          meta: matchClass.meta,
          sub: 'Directions active',
          destId: pinnedId,
          pinned: true,
        };
      }
      const d = SCHEDULE_DESTINATIONS[pinnedId];
      return {
        kicker: 'ON YOUR SCHEDULE',
        title: d.courseTitle,
        meta: `Building ${d.buildingCode}`,
        sub: 'Directions active',
        destId: pinnedId,
        pinned: true,
      };
    }

    if (upcoming) {
      return {
        kicker: 'NEXT CLASS',
        title: upcoming.title,
        meta: upcoming.meta,
        sub: upcoming.sub,
        destId: upcoming.destId,
        pinned: false,
      };
    }

    return {
      kicker: 'BETWEEN CLASSES',
      title: 'All classes attended',
      meta: 'Kendall Campus',
      sub: 'Free to explore',
      destId: null,
      pinned: false,
    };
  }

  syncScheduleAndPinUi() {
    const st = this.store.get();
    const inTrial = this.game.trialState !== 'free';
    const splashVisible = !this.game.splashEl.classList.contains('hidden');

    // Folded schedule card (dismissible, never shown during time trials or splash)
    const showCard = !splashVisible && !inTrial && !st.scheduleCardDismissed && !this.activeOverlay;
    this.scheduleCardEl.classList.toggle('visible', showCard);

    // Optional subtle Next Class reminder (upper-left, hidden in splash/trials/overlays/lectures/photo/screenshot/immersive default)
    const showNextClass = Boolean(
      this.nextClassEl
      && this.game.isNextClassReminderEnabled()
      && !splashVisible
      && !inTrial
      && st.scheduleCardDismissed
      && !this.activeOverlay
      && !this.game.cleanScreenshotMode
      && !this.game.player.attendance?.seat
      && !this.game.photos?.active
    );

    let nextEntry = null;
    if (this.nextClassEl) {
      this.nextClassEl.classList.toggle('visible', showNextClass);
      if (showNextClass) {
        nextEntry = this._resolveNextClassEntry(st);
        this.activeNextClassDestId = nextEntry.destId;
        this.nextClassEl.querySelector('#vk-nc-kicker').textContent = nextEntry.kicker;
        this.nextClassEl.querySelector('#vk-nc-title').textContent = nextEntry.title;
        this.nextClassEl.querySelector('#vk-nc-meta').textContent = nextEntry.meta;
        const subEl = this.nextClassEl.querySelector('#vk-nc-sub');
        subEl.textContent = nextEntry.sub || '';
        subEl.hidden = !nextEntry.sub;
        const dotEl = this.nextClassEl.querySelector('#vk-nc-pin-dot');
        dotEl.hidden = !nextEntry.pinned;
        const wayBtn = this.nextClassEl.querySelector('#vk-nc-way');
        if (nextEntry.destId) {
          wayBtn.hidden = false;
          wayBtn.textContent = nextEntry.pinned ? 'Hide directions' : 'Show the way';
        } else {
          wayBtn.hidden = true;
        }
      } else {
        this.closeNextClassMenu();
      }
    }

    // Pinned destination HUD chip + 3D breezeway ground marker
    // Avoid showing a duplicate chip when the Next Class reminder already displays the active pin!
    const dest = st.pinnedDestination ? SCHEDULE_DESTINATIONS[st.pinnedDestination] : null;
    const anchor = dest ? MILESTONE1_ANCHORS[dest.anchor] : null;
    const pinActive = Boolean(dest) && !inTrial && !splashVisible;
    const redundantWithNextClass = Boolean(showNextClass && nextEntry && nextEntry.pinned && nextEntry.destId === st.pinnedDestination);
    this.pinChipEl.classList.toggle('visible', pinActive && !redundantWithNextClass);
    if (pinActive && !redundantWithNextClass) {
      this.pinChipEl.querySelector('#vk-pin-code').textContent = `BLDG ${dest.buildingCode}`;
      this.pinChipEl.querySelector('#vk-pin-cue').textContent = dest.landmarkCue;
    }
    this.game.m1Scenes.setPinnedMarkerVisible(
      pinActive && !this.game.m1Scenes.radiusLabActive,
      anchor?.pos || null
    );
  }

  syncSeatedUi(isSeated) {
    this.game.root.classList.toggle('is-seated', Boolean(isSeated));
    this.seatedBarEl.classList.toggle('visible', Boolean(isSeated));
  }

  closeActiveOverlay({ restoreWeather = true } = {}) {
    if (!this.activeOverlay) return;
    const prev = this.activeOverlay;
    this.activeOverlay = null;
    this.panelEl.classList.remove('open');
    this.panelEl.innerHTML = '';

    if (prev === 'classmate') {
      this.game.courtyard.speaker = null;
      this.game.root.classList.remove('vk-in-chat');
      this.restoreChatCamera?.();
      this.restoreChatCamera = this.frameStudent = null;
      this.game._lastRenderedPromptKey = '';
      this.panelEl.classList.remove('vk-chat');
      this.panelEl.removeAttribute('aria-label');
      this.game._contextCheckTimer = 0;
    }

    if (prev === 'architecture' || prev === 'archNote') {
      this.game.m1Scenes.setArchPaused(false);
      this.game.m1Scenes.clearArchHelpers();
      if (restoreWeather && this.archPreviewPrevWeather) {
        const prevId = this.archPreviewPrevWeather;
        this.archPreviewPrevWeather = null;
        this.game.applyWeatherPreset(prevId, false);
      }
    }

    if (prev === 'freer') {
      this.game.m1Scenes.setRadiusLabActive(false);
      this.game.life.resumeNpc('faculty.freer');
      this.freerStandaloneSandbox = false;
    }

    this.game._clearAllInputs();
    this.syncScheduleAndPinUi();
  }

  // =========================================================================
  // 1. ARCHITECTURE INSTRUCTOR (Fictional) — Non-blocking Overlay
  // =========================================================================
  openArchitectureEncounter() {
    this.closeActiveOverlay();
    this.game._clearAllInputs();
    this.activeOverlay = 'architecture';
    this.game.m1Scenes.setArchPaused(true);
    this.store.markPersonMet(ARCHITECTURE_ENCOUNTER.speaker.id);

    const st = this.store.get().architecture;
    const weatherId = this.game.atmosphere.currentId;
    const visits = st.visits + 1;
    this.store.updateArchitecture({ visits });

    if (st.explanationSeen && weatherId === 'sunshower' && !st.sunshowerRemarkSeen) {
      this.store.updateArchitecture({ sunshowerRemarkSeen: true });
      this.archNode = 'sunshowerReturn';
    } else if (st.explanationSeen && visits % 2 === 0 && weatherId !== 'sunshower') {
      // "A professor should sometimes just say hello."
      this.archNode = 'casualHello';
    } else {
      this.archNode = 'invite';
    }
    this._renderArchPanel();
  }

  openArchitectureJournalNote() {
    this.closeActiveOverlay();
    this.game._clearAllInputs();
    this.activeOverlay = 'archNote';
    this.panelEl.innerHTML = `
      <div class="vk-panel-head">
        <div>
          <div class="vk-panel-kicker">FIELD NOTE · ${ARCHITECTURE_ENCOUNTER.speaker.fictionNote.toUpperCase()}</div>
          <div class="vk-panel-title">A roof can shade a wall</div>
        </div>
        <button class="vk-close-btn" data-vk-close type="button" aria-label="Close note">✕ Close</button>
      </div>
      <div class="vk-panel-body">
        <p>${JOURNAL_TEMPLATES['journal.architecture.shade'].detail}</p>
        ${FACADE_SHADE_SVG}
      </div>
    `;
    this.panelEl.querySelector('[data-vk-close]').addEventListener('click', () => this.closeActiveOverlay());
    this.panelEl.classList.add('open');
  }

  _renderArchPanel() {
    const enc = ARCHITECTURE_ENCOUNTER;
    const weatherId = this.game.atmosphere.currentId;
    const isNightOrRain = weatherId === 'night' || weatherId === 'sunshower';

    let bodyHtml = '';
    let actionsHtml = '';
    let showDiagram = false;

    if (this.archNode === 'casualHello') {
      const greeting = weatherId === 'night'
        ? 'Good evening. Quiet out here on the covered walkway tonight.'
        : weatherId === 'sunshower'
          ? 'Staying dry under the overhang?'
          : enc.casualHello;
      const closeLabel = weatherId === 'night' ? 'Good evening' : 'Good afternoon';
      bodyHtml = `<p class="vk-quote">“${greeting}”</p>`;
      actionsHtml = `
        <button class="vk-btn vk-btn-ghost" data-arch-node="question" type="button">Look at the overhang again</button>
        <button class="vk-btn vk-btn-primary" data-vk-close type="button">${closeLabel}</button>
      `;
    } else if (this.archNode === 'sunshowerReturn') {
      bodyHtml = `<p class="vk-quote">“${enc.sunshowerReturn}”</p>`;
      showDiagram = true;
      actionsHtml = `
        <button class="vk-btn vk-btn-primary" data-vk-close type="button">Back to campus</button>
      `;
    } else if (this.archNode === 'invite') {
      bodyHtml = `<p class="vk-quote">“${enc.invitation}”</p>`;
      actionsHtml = `
        <button class="vk-btn vk-btn-primary" data-arch-node="question" type="button">Show me</button>
        <button class="vk-btn" data-arch-node="explainDirect" type="button">Just tell me</button>
        <button class="vk-btn vk-btn-ghost" data-arch-decline type="button">Maybe later</button>
      `;
    } else if (this.archNode === 'question') {
      const node = enc.nodes.question;
      const promptText = weatherId === 'night'
        ? node.nightPrompt
        : weatherId === 'sunshower'
          ? node.rainPrompt
          : node.prompt;
      showDiagram = isNightOrRain;
      bodyHtml = `
        <p class="vk-quote">“${promptText}”</p>
        ${isNightOrRain ? `
          <div class="vk-preview-bar">
            <button class="vk-btn vk-btn-accent" data-arch-preview-sun type="button">☀️ Preview sunny afternoon</button>
            <button class="vk-btn vk-btn-ghost" data-arch-node="rainShelterNote" type="button">🌦️ Ask about shelter instead</button>
          </div>
        ` : ''}
      `;
      actionsHtml = node.choices.map((c) => (
        `<button class="vk-btn ${c.id === 'looking' ? 'vk-btn-ghost' : ''}" data-arch-choice="${c.id}" data-arch-node="${c.next}" type="button">${c.label}</button>`
      )).join('');
    } else {
      const node = enc.nodes[this.archNode];
      if (!node) {
        this.closeActiveOverlay();
        return;
      }

      // World visual cues
      this.game.m1Scenes.setShadeOutlineVisible(node.worldEffect === 'outlineShade');
      this.game.m1Scenes.setComparisonSpotsVisible(node.worldEffect === 'comparisonSpots');

      // Award observation ONLY once the explanation is genuinely seen!
      if (node.awardsObservation) {
        const newlyAdded = this.store.markObservation(enc.observationId);
        this.store.updateArchitecture({ status: 'explained', explanationSeen: true });
        if (newlyAdded) {
          this.game.showToast('📓 Journal note added', 'A roof can shade a wall.', 3200);
        }
      }

      showDiagram = isNightOrRain || node.worldEffect === 'outlineShade';
      const comparisonHint = node.worldEffect === 'comparisonSpots'
        ? `<div class="vk-subnote">Two rings are marked nearby: teal under the concrete slab and gold out on the sunny plaza pavers.</div>`
        : '';

      bodyHtml = `<p class="vk-quote">“${node.text}”</p>${comparisonHint}`;
      actionsHtml = (node.followups || []).map((f, idx) => (
        `<button class="vk-btn ${idx === 0 ? 'vk-btn-primary' : 'vk-btn-ghost'}" data-arch-node="${f.next}" type="button">${f.label}</button>`
      )).join('');
    }

    const previewNote = this.archPreviewPrevWeather
      ? `<div class="vk-subnote">Daylight preview active — closing restores your previous weather.</div>`
      : '';

    this.panelEl.innerHTML = `
      <div class="vk-panel-head">
        <div>
          <div class="vk-panel-kicker">${enc.speaker.title}</div>
          <div class="vk-panel-title">${enc.speaker.name}</div>
        </div>
        <button class="vk-close-btn" data-vk-close type="button" aria-label="Close conversation">✕ Close</button>
      </div>
      <div class="vk-panel-body">
        ${bodyHtml}
        ${showDiagram ? FACADE_SHADE_SVG : ''}
        ${previewNote}
      </div>
      <div class="vk-panel-actions">${actionsHtml}</div>
    `;

    this.panelEl.querySelectorAll('[data-vk-close]').forEach((btn) => {
      btn.addEventListener('click', () => this.closeActiveOverlay());
    });
    this.panelEl.querySelectorAll('[data-arch-decline]').forEach((btn) => {
      btn.addEventListener('click', () => {
        // Declining never awards the observation and never nags!
        const st = this.store.get().architecture;
        if (!st.explanationSeen) {
          this.store.updateArchitecture({ status: 'declined' });
        }
        this.closeActiveOverlay();
      });
    });
    this.panelEl.querySelectorAll('[data-arch-preview-sun]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!this.archPreviewPrevWeather) {
          this.archPreviewPrevWeather = this.game.atmosphere.currentId;
        }
        this.game.applyWeatherPreset('noon', false);
        this._renderArchPanel();
      });
    });
    this.panelEl.querySelectorAll('[data-arch-node]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = btn.dataset.archNode;
        const choiceId = btn.dataset.archChoice;
        if (choiceId) {
          this.store.updateArchitecture({ lastChoice: choiceId });
        }
        if (next === 'close') {
          this.closeActiveOverlay();
          return;
        }
        this.archNode = next;
        this._renderArchPanel();
      });
    });

    this.panelEl.classList.add('open');
  }

  // =========================================================================
  // 2. PROFESSOR FREER MINI-CLASS ("How does the game know you're here?")
  // =========================================================================
  openFreerMiniClass({ standaloneSandbox = false } = {}) {
    this.closeActiveOverlay();
    this.game._clearAllInputs();
    this.activeOverlay = 'freer';
    this.freerStandaloneSandbox = Boolean(standaloneSandbox);
    this.game.life.pauseNpc('faculty.freer');
    this.store.markPersonMet(FREER_MINICLASS.speaker.id);

    const st = this.store.get().freer;
    this.freerOpeningChoice = st.openingChoice;
    this.freerRadiusChanged = false;
    this.exampleCycleIdx = 0;

    if (standaloneSandbox) {
      // Opened from Pocket Journal ("Try again · Change the finish radius")
      this.freerStep = 2;
      this.game.m1Scenes.setRadiusLabActive(true, st.lastRadius || FREER_MINICLASS.defaultRadius);
      // Place example student outside ring if player is far away from Building 9
      const p2 = this.game.getPlayerPos2D();
      const d = Math.hypot(p2.x - FREER_MINICLASS.goalPos[0], p2.y - FREER_MINICLASS.goalPos[1]);
      if (d > 140) {
        this.game.m1Scenes.setExampleStudentPosition(
          [FREER_MINICLASS.goalPos[0] + 52, FREER_MINICLASS.goalPos[1]],
          true
        );
      }
    } else if (st.completed) {
      this.freerStep = 'return';
      this.game.m1Scenes.setRadiusLabActive(false);
    } else if (st.status === 'in_progress' && st.step >= 1) {
      this.freerStep = Math.min(2, st.step);
      this.game.m1Scenes.setRadiusLabActive(true, st.lastRadius || FREER_MINICLASS.defaultRadius);
    } else {
      this.freerStep = 0;
      this.store.updateFreer({ status: 'in_progress', step: 0 });
      this.game.m1Scenes.setRadiusLabActive(false);
    }

    this.syncScheduleAndPinUi();
    this._renderFreerPanel();
  }

  _cycleExampleStudent() {
    const gx = FREER_MINICLASS.goalPos[0];
    const gy = FREER_MINICLASS.goalPos[1];
    const r = this.game.m1Scenes.radiusLabRadius2D;
    // Cycle cleanly through Outside -> Exact Boundary (distance === radius!) -> Inside
    const offsets = [
      { label: 'Outside', dx: -(r + 16) },
      { label: 'Exact boundary (distance = radius)', dx: -r },
      { label: 'Inside', dx: -Math.max(4, r - 14) },
    ];
    const pick = offsets[this.exampleCycleIdx % offsets.length];
    this.exampleCycleIdx += 1;
    this.game.m1Scenes.setExampleStudentPosition([gx + pick.dx, gy], true);
    this.updateFreerLiveReadout();
  }

  _renderFreerPanel() {
    const cls = FREER_MINICLASS;
    const rVal = Math.round(this.game.m1Scenes.radiusLabRadius2D);
    let bodyHtml = '';
    let actionsHtml = '';

    if (this.freerStep === 'return') {
      const answered = this._returnWallAnswer;
      bodyHtml = answered
        ? `<p class="vk-quote">“${answered}”</p>`
        : `<p class="vk-quote">“${cls.returnWallPrompt}”</p>`;
      actionsHtml = answered
        ? `
          <button class="vk-btn vk-btn-primary" data-freer-open-sandbox type="button">Open finish-radius sandbox</button>
          <button class="vk-btn vk-btn-ghost" data-vk-close type="button">Keep exploring</button>
        `
        : `
          ${cls.returnWallChoices.map((c) => (
            `<button class="vk-btn" data-freer-wall="${c.id}" type="button">${c.label}</button>`
          )).join('')}
          <button class="vk-btn vk-btn-accent" data-freer-open-sandbox type="button">Open finish-radius sandbox</button>
        `;
    } else if (this.freerStep === 0) {
      bodyHtml = `<p class="vk-quote">“${cls.openingPrompt}”</p>`;
      actionsHtml = cls.openingChoices.map((c) => (
        `<button class="vk-btn" data-freer-open="${c.id}" type="button">${c.label}</button>`
      )).join('');
    } else if (this.freerStep === 1) {
      const choiceObj = cls.openingChoices.find((c) => c.id === this.freerOpeningChoice) || cls.openingChoices[1];
      bodyHtml = `
        <p class="vk-quote">“${choiceObj.response}”</p>
        <div class="vk-lab-metrics" aria-live="polite">
          <div class="vk-metric"><span class="vk-m-lbl">distance</span><strong id="vk-lab-dist">--</strong></div>
          <div class="vk-metric"><span class="vk-m-lbl">radius</span><strong id="vk-lab-rad">${rVal} units</strong></div>
          <div class="vk-metric"><span class="vk-m-lbl">arrived</span><strong id="vk-lab-status">--</strong></div>
        </div>
        <div class="vk-subnote">Walk back and forth across the glowing ring on the pavers—or move the example student below.</div>
      `;
      actionsHtml = `
        <button class="vk-btn" data-freer-move-example type="button">Move the example student</button>
        ${this.game.m1Scenes.radiusLabUsingExample ? `<button class="vk-btn vk-btn-ghost" data-freer-use-player type="button">Track my position</button>` : ''}
        <button class="vk-btn vk-btn-primary" data-freer-step="2" type="button">Show the JavaScript</button>
      `;
    } else if (this.freerStep === 2) {
      bodyHtml = `
        <p class="vk-quote">“${cls.radiusChallengePrompt}”</p>
        <pre class="vk-code"><code>${cls.codeSnippet}</code></pre>
        <div class="vk-lab-metrics" aria-live="polite">
          <div class="vk-metric"><span class="vk-m-lbl">distance</span><strong id="vk-lab-dist">--</strong></div>
          <div class="vk-metric"><span class="vk-m-lbl">radius</span><strong id="vk-lab-rad">${rVal} units</strong></div>
          <div class="vk-metric"><span class="vk-m-lbl">status</span><strong id="vk-lab-status">--</strong></div>
        </div>
        <div class="vk-slider-row">
          <label for="vk-radius-slider">Finish radius</label>
          <input id="vk-radius-slider" type="range" min="${cls.minRadius}" max="${cls.maxRadius}" step="1" value="${rVal}" />
          <div class="vk-slider-btns">
            <button class="vk-mini-btn" data-freer-delta="-8" type="button">−8</button>
            <button class="vk-mini-btn" data-freer-match type="button">= distance</button>
            <button class="vk-mini-btn" data-freer-delta="8" type="button">+8</button>
          </div>
        </div>
        <div class="vk-subnote">Sandbox only — real Time Trial finish rules and records stay unchanged.</div>
      `;
      actionsHtml = `
        <button class="vk-btn" data-freer-move-example type="button">Move the example student</button>
        <button class="vk-btn" data-freer-demo type="button">Demonstrate</button>
        ${this.freerStandaloneSandbox
          ? `<button class="vk-btn vk-btn-primary" data-vk-close type="button">Done</button>`
          : `<button class="vk-btn vk-btn-primary" data-freer-step="3" type="button">${this.freerRadiusChanged ? 'Continue' : 'Finish mini-class'}</button>`
        }
      `;
    } else if (this.freerStep === 3) {
      // Award observation cleanly
      const newlyAdded = this.store.markObservation(cls.observationId);
      this.store.updateFreer({
        status: 'completed',
        step: 3,
        completed: true,
        experimentUnlocked: true,
        lastRadius: Math.round(this.game.m1Scenes.radiusLabRadius2D),
      });
      this.syncScheduleAndPinUi();
      if (newlyAdded) {
        this.game.showToast('📓 Journal note added', 'Saved Prof. Freer’s arrival-radius experiment.', 3400);
      }

      bodyHtml = `
        <p class="vk-quote">“${cls.closingLine}”</p>
        <div class="vk-subnote">Saved to your Pocket Journal — you can reopen the finish-radius sandbox anytime.</div>
      `;
      actionsHtml = `
        <button class="vk-btn vk-btn-primary" data-freer-exit="plaza" type="button">Walk back to the plaza</button>
        <button class="vk-btn vk-btn-accent" data-freer-exit="race" type="button">Try a race using this rule</button>
        <button class="vk-btn vk-btn-ghost" data-freer-exit="explore" type="button">Keep exploring</button>
      `;
    }

    const classroom=this.game.player.interiors.target()?.wing?.code==='9';
    actionsHtml=`<button type="button" class="vk-btn vk-btn-primary" style="display:${classroom?'':'none'}" data-enter-nine>Enter Prof. Freer’s classroom (E)</button>`+actionsHtml;
    this.panelEl.innerHTML = `
      <div class="vk-panel-head">
        <div>
          <div class="vk-panel-kicker">${cls.speaker.title} · OUTDOOR LAB</div>
          <div class="vk-panel-title">${cls.speaker.name} — How does the game know you're here?</div>
        </div>
        <button class="vk-close-btn" data-vk-close type="button">Leave lab</button>
      </div>
      <div class="vk-panel-body">${bodyHtml}</div>
      <div class="vk-panel-actions">${actionsHtml}</div>
    `;

    // Bind events
    this.panelEl.querySelectorAll('[data-vk-close]').forEach((btn) => {
      btn.addEventListener('click', () => this.closeActiveOverlay());
    });
    this.panelEl.querySelector('[data-enter-nine]')?.addEventListener('click',()=>{
      this.closeActiveOverlay();
      if(this.game.player.interiors.target()?.wing?.code==='9') this.game._handleInteract();
    });
    this.panelEl.querySelectorAll('[data-freer-open]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.freerOpeningChoice = btn.dataset.freerOpen;
        this.freerStep = 1;
        this.store.updateFreer({
          status: 'in_progress',
          step: 1,
          openingChoice: this.freerOpeningChoice,
        });
        this.game.m1Scenes.setRadiusLabActive(true, this.store.get().freer.lastRadius || cls.defaultRadius);
        this._renderFreerPanel();
      });
    });
    this.panelEl.querySelectorAll('[data-freer-wall]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const picked = cls.returnWallChoices.find((c) => c.id === btn.dataset.freerWall);
        this._returnWallAnswer = picked ? picked.response : '';
        this.store.updateFreer({ returnWallQuestionSeen: true });
        this._renderFreerPanel();
      });
    });
    this.panelEl.querySelectorAll('[data-freer-open-sandbox]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this._returnWallAnswer = null;
        this.freerStandaloneSandbox = true;
        this.freerStep = 2;
        this.game.m1Scenes.setRadiusLabActive(true, this.store.get().freer.lastRadius || cls.defaultRadius);
        this._renderFreerPanel();
      });
    });
    this.panelEl.querySelectorAll('[data-freer-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = Number(btn.dataset.freerStep);
        this.freerStep = next;
        this.store.updateFreer({ step: next });
        if (next === 1 || next === 2) {
          this.game.m1Scenes.setRadiusLabActive(true, this.game.m1Scenes.radiusLabRadius2D);
        }
        this._renderFreerPanel();
      });
    });
    this.panelEl.querySelectorAll('[data-freer-move-example]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this._cycleExampleStudent();
        this._renderFreerPanel();
      });
    });
    this.panelEl.querySelectorAll('[data-freer-use-player]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.game.m1Scenes.setExampleStudentPosition(null, false);
        this._renderFreerPanel();
      });
    });

    const slider = this.panelEl.querySelector('#vk-radius-slider');
    if (slider) {
      slider.addEventListener('input', () => {
        const val = Number(slider.value);
        this.freerRadiusChanged = true;
        this.game.m1Scenes.setRadiusLabRadius(val);
        this.store.updateFreer({ lastRadius: Math.round(val) });
        this.updateFreerLiveReadout();
      });
    }
    this.panelEl.querySelectorAll('[data-freer-delta]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = Math.max(cls.minRadius, Math.min(cls.maxRadius, this.game.m1Scenes.radiusLabRadius2D + Number(btn.dataset.freerDelta)));
        this.freerRadiusChanged = true;
        this.game.m1Scenes.setRadiusLabRadius(next);
        this.store.updateFreer({ lastRadius: Math.round(next) });
        if (slider) slider.value = String(Math.round(next));
        this.updateFreerLiveReadout();
      });
    });
    this.panelEl.querySelectorAll('[data-freer-match]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const m = this.game.m1Scenes.getRadiusLabMetrics(this.game.getPlayerPos2D());
        // Set radius to EXACT current distance (rounded to 1 decimal, clamping within slider bounds)
        const exact = Math.max(cls.minRadius, Math.min(cls.maxRadius, Number(m.distance.toFixed(1))));
        this.freerRadiusChanged = true;
        this.game.m1Scenes.setRadiusLabRadius(exact);
        this.store.updateFreer({ lastRadius: Math.round(exact) });
        if (slider) slider.value = String(Math.round(exact));
        this.updateFreerLiveReadout();
      });
    });
    this.panelEl.querySelectorAll('[data-freer-demo]').forEach((btn) => {
      btn.addEventListener('click', () => {
        // Place example student outside at 54 units, then expand radius to 64 units to demonstrate arriving without moving!
        this.game.m1Scenes.setExampleStudentPosition([cls.goalPos[0] - 54, cls.goalPos[1]], true);
        this.game.m1Scenes.setRadiusLabRadius(64);
        this.freerRadiusChanged = true;
        this.store.updateFreer({ lastRadius: 64 });
        if (slider) slider.value = '64';
        this.updateFreerLiveReadout();
      });
    });
    this.panelEl.querySelectorAll('[data-freer-exit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const act = btn.dataset.freerExit;
        this.store.setPinnedDestination(null);
        this.closeActiveOverlay();
        if (act === 'plaza') {
          // Turn player gently west toward Fred Shaw Plaza without sudden disorienting warp
          this.game.player.camYaw = -1.57;
          this.game.showToast('Fred Shaw Plaza is straight ahead', 'Take your time walking back across the plaza.', 2800);
        } else if (act === 'race') {
          // Only explicit player choice starts a time trial!
          this.game.startTrip(4);
        }
      });
    });

    this.panelEl.classList.add('open');
    this.updateFreerLiveReadout();
  }

  updateFreerLiveReadout(metrics = null) {
    if (this.activeOverlay !== 'freer' || (this.freerStep !== 1 && this.freerStep !== 2)) return;
    const entry=this.panelEl.querySelector('[data-enter-nine]');
    if(entry) entry.style.display=this.game.player.interiors.target()?.wing?.code==='9'?'':'none';
    const m = metrics || this.game.m1Scenes.getRadiusLabMetrics(this.game.getPlayerPos2D());
    const distEl = this.panelEl.querySelector('#vk-lab-dist');
    const radEl = this.panelEl.querySelector('#vk-lab-rad');
    const statEl = this.panelEl.querySelector('#vk-lab-status');
    if (distEl) distEl.textContent = `${m.distance.toFixed(1)} units`;
    if (radEl) radEl.textContent = `${Number(m.radius.toFixed(1))} units`;
    if (statEl) {
      statEl.textContent = m.arrived ? 'Inside (arrived = true)' : 'Outside (arrived = false)';
      statEl.className = m.arrived ? 'vk-status-in' : 'vk-status-out';
    }
  }

  // =========================================================================
  // 3. POCKET JOURNAL MODAL (Schedule · Discoveries · People)
  // =========================================================================
  openJournalModal(initialTab = null) {
    if (initialTab) this.journalTab = initialTab;
    this.game._clearAllInputs();
    this._renderJournalModal();
    this.game.modalBackdrop.classList.add('open');
  }

  _renderJournalModal() {
    const st = this.store.get();
    const dest = SCHEDULE_DESTINATIONS['bldg9.class'];
    const isPinned = st.pinnedDestination === 'bldg9.class';
    const birdsCount = this.game.life.spottedSpecies.size;
    const floraCount = this.game.life.spottedFlora.size;

    let tabBody = '';

    if (this.journalTab === 'bag') {
      tabBody = '<section class="mdc-shop" data-bag></section>';
    } else if (this.journalTab === 'schedule') {
      const statusText = st.freer.completed
        ? 'Visited · Mini-class completed'
        : st.freer.status === 'in_progress'
          ? 'In progress · Resume anytime at Building 6'
          : 'Between classes · No timer, go whenever you like';

      tabBody = `
        <div class="vk-journal-section">
          <div class="vk-sched-card-lg">
            <div class="vk-sched-badge">BLDG ${dest.buildingCode}</div>
            <div style="flex:1;">
              <div style="font-weight:900;font-size:1rem;color:#f8fafc;">${dest.courseTitle}</div>
              <div style="font-size:0.8rem;color:#5eead4;margin-top:2px;">${dest.landmarkCue}</div>
              <div style="font-size:0.78rem;color:#cbd5e1;margin-top:4px;">${statusText}</div>
            </div>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;">
            <button class="vc-pill-btn ${isPinned ? 'active' : ''}" data-j-toggle-pin type="button">
              ${isPinned ? '📍 Unpin Building 6' : '📍 Show the way to Building 6'}
            </button>
            ${st.freer.status === 'in_progress' ? `<button class="vc-pill-btn" data-j-resume-freer type="button">▶ Resume Prof. Freer’s class</button>` : ''}
            ${st.freer.experimentUnlocked ? `<button class="vc-pill-btn" data-j-open-sandbox type="button">🧪 Try again · Change the finish radius</button>` : ''}
          </div>
        </div>
      `;
    } else if (this.journalTab === 'discoveries') {
      const obsHtml = st.observations.length > 0
        ? st.observations.map((id) => {
          const tpl = JOURNAL_TEMPLATES[id];
          if (!tpl) return '';
          let actionBtn = '';
          if (tpl.actionType === 'openArchNote') {
            actionBtn = `<button class="vk-link-btn" data-j-arch-note type="button">${tpl.actionLabel}</button>`;
          } else if (tpl.actionType === 'openFreerSandbox') {
            actionBtn = `<button class="vk-link-btn" data-j-open-sandbox type="button">${tpl.actionLabel}</button>`;
          }
          return `
            <div class="vk-note-row">
              <div class="vk-note-dot"></div>
              <div style="flex:1;">
                <div class="vk-note-summary">${tpl.summary}</div>
                <div class="vk-note-title">${tpl.title}</div>
                ${actionBtn}
              </div>
            </div>
          `;
        }).join('')
        : `<p class="vk-empty-note">Your walk notes appear here as you notice things around Fred Shaw Plaza and Building 6. Take your time—nothing here is required.</p>`;

      // Reuse the two existing field guides directly (no duplicate counters!)
      const birdSummary = BIRD_SPECIES.map((sp) => {
        const done = this.game.life.spottedSpecies.has(sp.id);
        return `<span class="vk-guide-pill ${done ? 'done' : ''}">${sp.icon} ${sp.name}</span>`;
      }).join('');
      const floraSummary = FLORA_SPECIES.map((sp) => {
        const done = this.game.life.spottedFlora.has(sp.id);
        return `<span class="vk-guide-pill ${done ? 'done' : ''}">${sp.icon} ${sp.name}</span>`;
      }).join('');

      tabBody = `
        <div class="vk-journal-section">
          <div class="vk-journal-heading">Between classes · Fred Shaw Plaza</div>
          <div class="vk-notes-list">${obsHtml}</div>
        </div>
        <div class="vk-journal-section" style="margin-top:16px;">
          <div class="vk-journal-heading" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
            <span>Field Guides (existing guides)</span>
            <div style="display:flex;gap:6px;">
              <button class="vc-pill-btn" data-j-open-birds type="button">🦜 Birds (${birdsCount}/${BIRD_SPECIES.length})</button>
              <button class="vc-pill-btn" data-j-open-flora type="button">🌿 Plants &amp; Trees (${floraCount}/${FLORA_SPECIES.length})</button>
            </div>
          </div>
          <div class="vk-guide-row">${birdSummary}</div>
          <div class="vk-guide-row" style="margin-top:6px;">${floraSummary}</div>
        </div>
      `;
    } else if (this.journalTab === 'campus') {
      const photoWalk = this.game.photos;
      const photoCount = photoWalk?.roll?.length || 0;
      const photoDone = Boolean(photoWalk?.completed);
      let hasCodeSaved = false;
      try { hasCodeSaved = Boolean(window.localStorage?.getItem('mdc.freer.js.v1')); } catch {}
      const totalPeople = classmatesById.size + 3;
      const metCount = st.peopleMet.length;

      const buildingsHtml = Object.values(SCHEDULE_DESTINATIONS).map((d) => {
        const pinned = st.pinnedDestination === d.id;
        return `
          <div class="vk-bldg-card ${pinned ? 'pinned' : ''}">
            <div class="vk-bldg-top">
              <span class="vk-bldg-code" style="background:${d.badgeColor || '#5eead4'};">BLDG ${d.buildingCode}</span>
              <span class="vk-bldg-title">${d.courseTitle}</span>
            </div>
            <div class="vk-bldg-rooms">${d.roomsSummary || d.landmarkCue}</div>
            <div class="vk-bldg-cue">${d.landmarkCue}</div>
            <div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap;">
              <button class="vc-pill-btn ${pinned ? 'active' : ''}" data-j-pin-dest="${d.id}" type="button">
                ${pinned ? '📍 Pinned on radar' : '📍 Pin directions'}
              </button>
            </div>
          </div>
        `;
      }).join('');

      tabBody = `
        <div class="vk-journal-section">
          <div class="vk-journal-heading">Campus Activities &amp; Progress</div>
          <div class="vk-progress-strip">
            <div class="vk-prog-chip ${photoDone ? 'done' : ''}">
              <strong>📸 Photo Walk</strong>
              <span>${photoDone ? 'Assignment complete ✓' : `${photoCount}/6 shots taken`}</span>
              <button class="vk-link-btn" data-j-open-camera type="button" style="margin-top:2px;">Open Camera (C) →</button>
            </div>
            <div class="vk-prog-chip ${(st.freer.completed || hasCodeSaved) ? 'done' : ''}">
              <strong>💻 JS CodeLab</strong>
              <span>${hasCodeSaved ? 'Sketch saved in Bldg 9 ✓' : (st.freer.completed ? 'Mini-class complete ✓' : 'Interactive stations in Bldg 9')}</span>
            </div>
            <div class="vk-prog-chip ${birdsCount === BIRD_SPECIES.length ? 'done' : ''}">
              <strong>🦜 Wildlife &amp; Flora</strong>
              <span>${birdsCount}/${BIRD_SPECIES.length} birds · ${floraCount}/${FLORA_SPECIES.length} plants</span>
            </div>
            <div class="vk-prog-chip ${metCount >= 10 ? 'done' : ''}">
              <strong>👥 Campus Voices</strong>
              <span>${metCount}/${totalPeople} people met</span>
            </div>
          </div>
        </div>
        <div class="vk-journal-section" style="margin-top:16px;">
          <div class="vk-journal-heading">Enterable Buildings &amp; Classes (${Object.keys(SCHEDULE_DESTINATIONS).length})</div>
          <div class="vk-campus-grid">${buildingsHtml}</div>
        </div>
      `;
    } else if (this.journalTab === 'people') {
      const peopleHtml = st.peopleMet.length > 0
        ? st.peopleMet.map((id) => {
          const student = classmatesById.get(id);
          const advice = st.studentAdvice[id];
          const p = student ? {
            name: student.name,
            role: student.course.title + ' · ' + student.course.professor,
            note: advice === undefined ? student.project :
              (student.lesson ? 'Your answer · “' : 'Your suggestion · “') + student.course.options[advice][0] + '”',
          } : PEOPLE_DIRECTORY[id];
          if (!p) return '';
          return `
            <div class="vc-card">
              <div style="font-weight:900;font-size:0.95rem;color:#fde047;">${p.name}</div>
              <div style="font-size:0.74rem;color:#5eead4;">${p.role}</div>
              <div style="font-size:0.8rem;color:#cbd5e1;line-height:1.4;">${p.note}</div>
            </div>
          `;
        }).join('')
        : `<p class="vk-empty-note">People you meet along your walk between classes will appear here.</p>`;

      tabBody = `<div class="${st.peopleMet.length ? 'vc-grid' : ''}">${peopleHtml}</div>`;
    }

    const storageNotice = !this.store.storageAvailable
      ? `<div class="vk-subnote" style="margin-top:10px;">Playing in memory-only mode (local browser storage is unavailable).</div>`
      : '';

    this.game.modalContent.innerHTML = `
      <div class="vc-modal-header">
        <div>
          <div class="vc-modal-title"><span>📓</span><span class="vc-grad-text">POCKET JOURNAL</span></div>
          <div style="font-size:0.78rem;color:#cbd5e1;">Local &amp; automatic · Between classes at MDC Kendall</div>
        </div>
        <button class="vc-pill-btn" id="vc-close-modal" type="button">✕ Close</button>
      </div>
      <div class="vk-tabs" role="tablist">
        <button class="vk-tab ${this.journalTab === 'schedule' ? 'active' : ''}" data-j-tab="schedule" role="tab" type="button">Schedule</button>
        <button class="vk-tab ${this.journalTab === 'campus' ? 'active' : ''}" data-j-tab="campus" role="tab" type="button">Campus &amp; Classes</button>
        <button class="vk-tab ${this.journalTab === 'discoveries' ? 'active' : ''}" data-j-tab="discoveries" role="tab" type="button">Discoveries</button>
        <button class="vk-tab ${this.journalTab === 'people' ? 'active' : ''}" data-j-tab="people" role="tab" type="button">People</button>
        <button class="vk-tab ${this.journalTab === 'bag' ? 'active' : ''}" data-j-tab="bag" role="tab" type="button">My bag</button>
      </div>
      ${tabBody}
      ${storageNotice}
    `;

    this.game.modalContent.querySelector('#vc-close-modal').addEventListener('click', () => {
      this.game.modalBackdrop.classList.remove('open');
    });
    const bag = this.game.modalContent.querySelector('[data-bag]');
    if (bag) this.game.bookstore.renderBag(bag);
    this.game.modalContent.querySelectorAll('[data-j-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.journalTab = btn.dataset.jTab;
        this._renderJournalModal();
      });
    });
    this.game.modalContent.querySelector('[data-j-toggle-pin]')?.addEventListener('click', () => {
      this.store.setPinnedDestination(isPinned ? null : 'bldg9.class');
      this.store.dismissScheduleCard();
      this.syncScheduleAndPinUi();
      this._renderJournalModal();
    });
    this.game.modalContent.querySelector('[data-j-resume-freer]')?.addEventListener('click', () => {
      this.game.modalBackdrop.classList.remove('open');
      this.openFreerMiniClass({ standaloneSandbox: false });
    });
    this.game.modalContent.querySelector('[data-j-open-sandbox]')?.addEventListener('click', () => {
      this.game.modalBackdrop.classList.remove('open');
      this.openFreerMiniClass({ standaloneSandbox: true });
    });
    this.game.modalContent.querySelector('[data-j-arch-note]')?.addEventListener('click', () => {
      this.game.modalBackdrop.classList.remove('open');
      this.openArchitectureJournalNote();
    });
    this.game.modalContent.querySelector('[data-j-open-birds]')?.addEventListener('click', () => {
      this.game._openBirdsModal();
    });
    this.game.modalContent.querySelector('[data-j-open-flora]')?.addEventListener('click', () => {
      this.game._openFloraModal();
    });
    this.game.modalContent.querySelector('[data-j-open-camera]')?.addEventListener('click', () => {
      this.game.modalBackdrop.classList.remove('open');
      this.game.photos?.open?.();
    });
    this.game.modalContent.querySelectorAll('[data-j-pin-dest]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.jPinDest;
        const already = this.store.get().pinnedDestination === id;
        this.store.setPinnedDestination(already ? null : id);
        this.store.dismissScheduleCard();
        this.syncScheduleAndPinUi();
        this._renderJournalModal();
      });
    });
  }
}
