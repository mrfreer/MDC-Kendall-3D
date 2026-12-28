// Developer-Only Spatial Measurement & Geographic Comparison Mode
// Completely hidden during normal gameplay; lazy-loaded ONLY via `?spatialDebug=1`
// or keyboard chord `Alt+Shift+M`.
// Features:
//  - Two-point click measurement in meters & feet (with ΔX / ΔZ + 3D laser line)
//  - Live player coordinates (World 3D, Plaza-relative meters, 2D Blueprint)
//  - Live actual movement speed (m/s, MPH & ratio vs real 1.4 m/s walking pace)
//  - Accumulated walking distance & route timer (Start / Pause / Reset)
//  - Toggleable 1m or 5m reference ground grid
//  - Toggleable simulated building bounding boxes + real-world OSM 1:1 footprint overlay
//  - Perspective switcher: Normal 3rd-Person | Eye-Level (1.65m / 50° FOV) | Overhead Orthographic

import * as THREE from 'three';
import { BUILDINGS, PLAZAS, rectTo3D, to2D } from './campusData.js';
import {
  SPATIAL_ORIGIN,
  REAL_WORLD_BUILDINGS,
  REAL_WORLD_FEATURES,
  plazaMetersToCurrentWorld,
} from './spatialReferenceData.js';

const M_TO_FT = 3.28084;

export class SpatialDebugController {
  constructor(game) {
    this.game = game;
    this.active = false;
    this.viewMode = 'normal'; // 'normal' | 'eye' | 'ortho'
    this.gridMode = 'off'; // 'off' | '1m' | '5m'
    this.showBoxes = false;
    this.showOsmOverlay = false;
    this.pickMode = false;

    // 2-Point measurement state
    this.pointA = null;
    this.pointB = null;
    this.raycaster = new THREE.Raycaster();
    this.groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

    // Walking distance & route timer
    this.walkTracking = false;
    this.walkDistM = 0;
    this.walkTimeSec = 0;
    this.walkStartPos = null;
    this.prevPos = new THREE.Vector3();

    // Overhead orthographic camera state (centered on Fred Shaw Plaza by default)
    const plaza = rectTo3D(PLAZAS[0].rect);
    this.plazaCenter = new THREE.Vector3(plaza.x, 0, plaza.z);
    this.orthoCenter = new THREE.Vector3(plaza.x, 0, plaza.z);
    this.orthoHalfH = 340; // meters half-height visible in ortho view
    this.orthoCam = new THREE.OrthographicCamera(-340, 340, 340, -340, 1, 1200);
    this.orthoCam.up.set(0, 0, -1); // True North (-Z) is UP on screen!

    // 3D helper groups
    this.helperRoot = new THREE.Group();
    this.helperRoot.name = 'SpatialDebugHelpers';
    this.grid1m = null;
    this.grid5m = null;
    this.boxGroup = null;
    this.osmGroup = null;
    this.measureGroup = new THREE.Group();
    this.helperRoot.add(this.measureGroup);

    this._buildPanel();
    this._onCanvasClick = this._handleCanvasClick.bind(this);
    this._onCanvasWheel = this._handleWheel.bind(this);
  }

  get activeCamera() {
    return this.active && this.viewMode === 'ortho' ? this.orthoCam : null;
  }

  _buildPanel() {
    const el = document.createElement('aside');
    el.id = 'vk-spatial-debug';
    el.setAttribute('aria-label', 'Developer Spatial Measurement Mode');
    el.style.cssText = [
      'position:fixed', 'top:12px', 'right:12px', 'z-index:120',
      'width:280px', 'max-width:calc(100vw - 24px)', 'box-sizing:border-box',
      'max-height:calc(100vh - 24px)', 'overflow-y:auto',
      'padding:10px 11px', 'border-radius:12px',
      'background:rgba(8,14,28,0.92)', 'border:1px solid rgba(56,189,248,0.45)',
      'box-shadow:0 12px 32px rgba(0,0,0,0.55)', 'backdrop-filter:blur(10px)',
      'color:#e2e8f0', 'font:500 12px/1.38 ui-monospace,SFMono-Regular,Consolas,monospace',
      'display:none', 'pointer-events:auto',
    ].join(';');

    el.innerHTML = `
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;padding-bottom:6px;border-bottom:1px solid rgba(255,255,255,0.14);">
        <div>
          <div style="font-size:10px;letter-spacing:0.12em;color:#38bdf8;font-weight:800;">DEV SPATIAL AUDIT</div>
          <div style="font-size:11px;color:#94a3b8;">1 unit = 1m · Alt+Shift+M</div>
        </div>
        <button data-sd="close" type="button" style="border:1px solid rgba(255,255,255,0.22);background:rgba(255,255,255,0.08);color:#f8fafc;border-radius:6px;padding:3px 8px;cursor:pointer;font:inherit;">✕</button>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;margin-bottom:8px;background:rgba(15,23,42,0.75);padding:7px 8px;border-radius:8px;border:1px solid rgba(148,163,184,0.2);">
        <div><span style="color:#94a3b8;">WORLD (m)</span><div data-sd-val="world" style="color:#f8fafc;font-weight:700;">0, 0, 0</div></div>
        <div><span style="color:#94a3b8;">PLAZA REL (m)</span><div data-sd-val="plaza" style="color:#5eead4;font-weight:700;">0, 0</div></div>
        <div><span style="color:#94a3b8;">SPEED</span><div data-sd-val="speed" style="color:#fde047;font-weight:700;">0.00 m/s</div></div>
        <div><span style="color:#94a3b8;">PACE RATIO</span><div data-sd-val="pace" style="color:#fda4af;font-weight:700;">0.0× walk</div></div>
      </div>

      <div style="margin-bottom:8px;">
        <div style="font-size:10px;color:#94a3b8;letter-spacing:0.08em;margin-bottom:4px;">PERSPECTIVE</div>
        <div style="display:flex;gap:4px;">
          <button data-sd-view="normal" type="button" class="sd-btn">3rd-P</button>
          <button data-sd-view="eye" type="button" class="sd-btn">Eye 1.65m</button>
          <button data-sd-view="ortho" type="button" class="sd-btn">Overhead Ortho</button>
        </div>
        <div data-sd-ortho-bar style="display:none;margin-top:6px;align-items:center;gap:6px;">
          <span style="color:#94a3b8;font-size:11px;">Zoom</span>
          <input data-sd="zoom" type="range" min="45" max="580" value="340" style="flex:1;accent-color:#38bdf8;">
          <button data-sd="centerPlaza" type="button" class="sd-btn" style="padding:2px 6px;">Plaza</button>
        </div>
      </div>

      <div style="margin-bottom:8px;">
        <div style="font-size:10px;color:#94a3b8;letter-spacing:0.08em;margin-bottom:4px;">OVERLAYS</div>
        <div style="display:flex;flex-wrap:wrap;gap:4px;">
          <button data-sd="grid" type="button" class="sd-btn">Grid: Off</button>
          <button data-sd="boxes" type="button" class="sd-btn">Bldg Boxes: Off</button>
          <button data-sd="osm" type="button" class="sd-btn">Real OSM 1:1: Off</button>
        </div>
      </div>

      <div style="margin-bottom:8px;padding:7px 8px;border-radius:8px;background:rgba(15,23,42,0.75);border:1px solid rgba(148,163,184,0.2);">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:5px;">
          <span style="font-size:10px;color:#94a3b8;letter-spacing:0.08em;">2-POINT DISTANCE</span>
          <div style="display:flex;gap:4px;">
            <button data-sd="pick" type="button" class="sd-btn">Pick: Off</button>
            <button data-sd="clearPts" type="button" class="sd-btn">Clear</button>
          </div>
        </div>
        <div data-sd-val="measure" style="color:#fde047;font-size:11.5px;">Click Pick, then click 2 points on campus.</div>
      </div>

      <div style="padding:7px 8px;border-radius:8px;background:rgba(15,23,42,0.75);border:1px solid rgba(148,163,184,0.2);">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:5px;">
          <span style="font-size:10px;color:#94a3b8;letter-spacing:0.08em;">WALK ROUTE TRACKER</span>
          <div style="display:flex;gap:4px;">
            <button data-sd="walkToggle" type="button" class="sd-btn">Start</button>
            <button data-sd="walkReset" type="button" class="sd-btn">Reset</button>
          </div>
        </div>
        <div data-sd-val="walk" style="color:#e2e8f0;font-size:11.5px;">0.0 m (0 ft) · 0.0 s</div>
      </div>
    `;

    // Minimal scoped button style
    const style = document.createElement('style');
    style.textContent = `
      #vk-spatial-debug .sd-btn {
        border:1px solid rgba(148,163,184,0.35);
        background:rgba(30,41,59,0.9);
        color:#e2e8f0;
        border-radius:6px;
        padding:4px 7px;
        font:600 11px/1.2 ui-monospace,SFMono-Regular,Consolas,monospace;
        cursor:pointer;
      }
      #vk-spatial-debug .sd-btn.on {
        background:#0284c7;
        border-color:#7dd3fc;
        color:#ffffff;
      }
    `;
    el.appendChild(style);
    this.panelEl = el;
    this.game.root.appendChild(el);

    el.querySelector('[data-sd="close"]').addEventListener('click', () => this.disable());
    el.querySelectorAll('[data-sd-view]').forEach((b) => {
      b.addEventListener('click', () => this.setViewMode(b.dataset.sdView));
    });
    el.querySelector('[data-sd="zoom"]').addEventListener('input', (e) => {
      this.orthoHalfH = Number(e.target.value);
      this._syncOrthoProjection();
    });
    el.querySelector('[data-sd="centerPlaza"]').addEventListener('click', () => {
      this.orthoCenter.copy(this.plazaCenter);
    });
    el.querySelector('[data-sd="grid"]').addEventListener('click', () => {
      const next = this.gridMode === 'off' ? '5m' : (this.gridMode === '5m' ? '1m' : 'off');
      this.setGridMode(next);
    });
    el.querySelector('[data-sd="boxes"]').addEventListener('click', () => this.setShowBoxes(!this.showBoxes));
    el.querySelector('[data-sd="osm"]').addEventListener('click', () => this.setShowOsmOverlay(!this.showOsmOverlay));
    el.querySelector('[data-sd="pick"]').addEventListener('click', () => this.setPickMode(!this.pickMode));
    el.querySelector('[data-sd="clearPts"]').addEventListener('click', () => this.clearPoints());
    el.querySelector('[data-sd="walkToggle"]').addEventListener('click', () => {
      this.walkTracking = !this.walkTracking;
      if (this.walkTracking && !this.walkStartPos) {
        this.walkStartPos = this.game.player.pos.clone();
      }
      this.prevPos.copy(this.game.player.pos);
      this._syncButtons();
    });
    el.querySelector('[data-sd="walkReset"]').addEventListener('click', () => {
      this.walkDistM = 0;
      this.walkTimeSec = 0;
      this.walkStartPos = this.walkTracking ? this.game.player.pos.clone() : null;
      this.prevPos.copy(this.game.player.pos);
      this._renderTelemetry(0);
    });
  }

  enable({ viewMode = null, osm = null, boxes = null, grid = null } = {}) {
    if (!this.active) {
      this.active = true;
      this.panelEl.style.display = 'block';
      this.game.scene.add(this.helperRoot);
      this.prevPos.copy(this.game.player.pos);
      this.game.canvasWrap.addEventListener('click', this._onCanvasClick);
      this.game.canvasWrap.addEventListener('wheel', this._onCanvasWheel, { passive: false });
    }
    if (viewMode) this.setViewMode(viewMode);
    if (osm !== null) this.setShowOsmOverlay(osm);
    if (boxes !== null) this.setShowBoxes(boxes);
    if (grid) this.setGridMode(grid);
    this._syncButtons();
  }

  disable() {
    if (!this.active) return;
    this.active = false;
    this.setViewMode('normal');
    this.setPickMode(false);
    this.panelEl.style.display = 'none';
    this.game.scene.remove(this.helperRoot);
    this.game.canvasWrap.removeEventListener('click', this._onCanvasClick);
    this.game.canvasWrap.removeEventListener('wheel', this._onCanvasWheel);
  }

  toggle() {
    if (this.active) this.disable();
    else this.enable();
  }

  setViewMode(mode) {
    this.viewMode = ['normal', 'eye', 'ortho'].includes(mode) ? mode : 'normal';
    const p = this.game.player;
    if (this.viewMode === 'eye') {
      p.cameraMode = 'first';
      p.camPitch = 0.0;
    } else if (this.viewMode === 'normal') {
      p.cameraMode = 'third';
      p.camera.fov = 64;
      p.camera.updateProjectionMatrix();
    } else if (this.viewMode === 'ortho') {
      this._syncOrthoProjection();
    }
    this._syncButtons();
  }

  _syncOrthoProjection() {
    const w = this.game.root.clientWidth || window.innerWidth;
    const h = this.game.root.clientHeight || window.innerHeight;
    const aspect = w / Math.max(1, h);
    const hh = this.orthoHalfH;
    this.orthoCam.left = -hh * aspect;
    this.orthoCam.right = hh * aspect;
    this.orthoCam.top = hh;
    this.orthoCam.bottom = -hh;
    this.orthoCam.updateProjectionMatrix();
  }

  setGridMode(mode) {
    this.gridMode = mode;
    if (this.grid1m) this.grid1m.visible = mode === '1m';
    if (this.grid5m) this.grid5m.visible = mode === '5m';
    if (mode === '1m' && !this.grid1m) {
      this.grid1m = new THREE.GridHelper(60, 60, 0x38bdf8, 0x1e3a5f);
      this.grid1m.position.y = 0.22;
      this.helperRoot.add(this.grid1m);
    }
    if (mode === '5m' && !this.grid5m) {
      this.grid5m = new THREE.GridHelper(400, 80, 0x5eead4, 0x1e3a5f);
      this.grid5m.position.set(this.plazaCenter.x, 0.24, this.plazaCenter.z);
      this.helperRoot.add(this.grid5m);
    }
    this._syncButtons();
  }

  setShowBoxes(on) {
    this.showBoxes = Boolean(on);
    if (this.showBoxes && !this.boxGroup) {
      this.boxGroup = new THREE.Group();
      const mat = new THREE.LineBasicMaterial({ color: 0x38bdf8 });
      for (const b of BUILDINGS) {
        for (const part of b.parts) {
          const r = rectTo3D(part);
          const geo = new THREE.EdgesGeometry(new THREE.BoxGeometry(r.w, b.height, r.d));
          const wire = new THREE.LineSegments(geo, mat);
          wire.position.set(r.x, b.height * 0.5 + 0.1, r.z);
          this.boxGroup.add(wire);
        }
      }
      this.helperRoot.add(this.boxGroup);
    }
    if (this.boxGroup) this.boxGroup.visible = this.showBoxes;
    this._syncButtons();
  }

  setShowOsmOverlay(on) {
    this.showOsmOverlay = Boolean(on);
    if (this.showOsmOverlay && !this.osmGroup) {
      this.osmGroup = new THREE.Group();
      const lineMat = new THREE.LineBasicMaterial({ color: 0xfb7185 });
      const fillMat = new THREE.MeshBasicMaterial({
        color: 0xfb7185,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const poolMat = new THREE.LineBasicMaterial({ color: 0xfde047 });

      const addPoly = (poly, yHeight, mat, addFill = true) => {
        if (!poly || poly.length < 3) return;
        const pts3 = poly.map(([px, pz]) => {
          const w = plazaMetersToCurrentWorld(px, pz);
          return new THREE.Vector3(w.x, yHeight, w.z);
        });
        pts3.push(pts3[0].clone());
        const geo = new THREE.BufferGeometry().setFromPoints(pts3);
        this.osmGroup.add(new THREE.Line(geo, mat));
        if (addFill) {
          const shape = new THREE.Shape();
          poly.forEach(([px, pz], idx) => {
            const w = plazaMetersToCurrentWorld(px, pz);
            if (idx === 0) shape.moveTo(w.x, -w.z);
            else shape.lineTo(w.x, -w.z);
          });
          shape.closePath();
          const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), fillMat);
          mesh.rotation.x = -Math.PI / 2;
          mesh.position.y = yHeight - 0.05;
          this.osmGroup.add(mesh);
        }
      };

      for (const b of REAL_WORLD_BUILDINGS) {
        // Draw crisp real-world 1:1 OSM footprints at both roof-clear elevation (y=26m) & ground (y=0.35m)
        addPoly(b.polygon, 26.0, lineMat, true);
        addPoly(b.polygon, 0.35, lineMat, false);
      }
      addPoly(REAL_WORLD_FEATURES.olympicPool.polygon, 26.0, poolMat, false);
      addPoly(REAL_WORLD_FEATURES.divingWell.polygon, 26.0, poolMat, false);

      // Origin crosshair marker at Fred Shaw Plaza (0, 0)
      const originRing = new THREE.Mesh(
        new THREE.RingGeometry(2.2, 3.4, 24),
        new THREE.MeshBasicMaterial({ color: 0xfde047, side: THREE.DoubleSide })
      );
      originRing.rotation.x = -Math.PI / 2;
      originRing.position.set(this.plazaCenter.x, 26.2, this.plazaCenter.z);
      this.osmGroup.add(originRing);

      this.helperRoot.add(this.osmGroup);
    }
    if (this.osmGroup) this.osmGroup.visible = this.showOsmOverlay;
    this._syncButtons();
  }

  setPickMode(on) {
    this.pickMode = Boolean(on);
    this.game.canvasWrap.style.cursor = this.pickMode ? 'crosshair' : '';
    this._syncButtons();
  }

  clearPoints() {
    this.pointA = null;
    this.pointB = null;
    this._rebuildMeasureVisuals();
  }

  _handleWheel(e) {
    if (!this.active || this.viewMode !== 'ortho') return;
    e.preventDefault();
    this.orthoHalfH = Math.max(45, Math.min(580, this.orthoHalfH + e.deltaY * 0.25));
    const slider = this.panelEl.querySelector('[data-sd="zoom"]');
    if (slider) slider.value = String(Math.round(this.orthoHalfH));
    this._syncOrthoProjection();
  }

  _handleCanvasClick(e) {
    if (!this.active || !this.pickMode) return;
    const rect = this.game.canvasWrap.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );
    const cam = this.activeCamera || this.game.camera;
    this.raycaster.setFromCamera(ndc, cam);
    const hit = new THREE.Vector3();
    if (!this.raycaster.ray.intersectPlane(this.groundPlane, hit)) return;
    if (!this.pointA || (this.pointA && this.pointB)) {
      this.pointA = hit.clone();
      this.pointB = null;
    } else {
      this.pointB = hit.clone();
    }
    this._rebuildMeasureVisuals();
  }

  _rebuildMeasureVisuals() {
    while (this.measureGroup.children.length) this.measureGroup.remove(this.measureGroup.children[0]);
    const yDraw = this.viewMode === 'ortho' ? 27.0 : 0.45;
    const addBeacon = (pt, color) => {
      const m = new THREE.Mesh(
        new THREE.CylinderGeometry(0.45, 0.45, this.viewMode === 'ortho' ? 28 : 2.2, 12),
        new THREE.MeshBasicMaterial({ color })
      );
      m.position.set(pt.x, this.viewMode === 'ortho' ? 14 : 1.1, pt.z);
      this.measureGroup.add(m);
    };
    const outEl = this.panelEl.querySelector('[data-sd-val="measure"]');
    if (this.pointA) addBeacon(this.pointA, 0x38bdf8);
    if (this.pointB) addBeacon(this.pointB, 0xfb7185);
    if (this.pointA && this.pointB) {
      const lineGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(this.pointA.x, yDraw, this.pointA.z),
        new THREE.Vector3(this.pointB.x, yDraw, this.pointB.z),
      ]);
      this.measureGroup.add(new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0xfde047 })));
      const dx = this.pointB.x - this.pointA.x;
      const dz = this.pointB.z - this.pointA.z;
      const dM = Math.hypot(dx, dz);
      const dFt = dM * M_TO_FT;
      outEl.innerHTML = `<strong>${dM.toFixed(2)} m</strong> (${dFt.toFixed(1)} ft)<br><span style="color:#94a3b8;">ΔX ${dx.toFixed(1)}m · ΔZ ${dz.toFixed(1)}m</span>`;
    } else if (this.pointA) {
      outEl.textContent = `Point A: (${this.pointA.x.toFixed(1)}, ${this.pointA.z.toFixed(1)}) — click Point B`;
    } else {
      outEl.textContent = 'Click Pick, then click 2 points on campus.';
    }
  }

  _syncButtons() {
    this.panelEl.querySelectorAll('[data-sd-view]').forEach((b) => {
      b.classList.toggle('on', b.dataset.sdView === this.viewMode);
    });
    const orthoBar = this.panelEl.querySelector('[data-sd-ortho-bar]');
    if (orthoBar) orthoBar.style.display = this.viewMode === 'ortho' ? 'flex' : 'none';

    const gridBtn = this.panelEl.querySelector('[data-sd="grid"]');
    gridBtn.textContent = `Grid: ${this.gridMode === 'off' ? 'Off' : this.gridMode}`;
    gridBtn.classList.toggle('on', this.gridMode !== 'off');

    const boxBtn = this.panelEl.querySelector('[data-sd="boxes"]');
    boxBtn.textContent = `Bldg Boxes: ${this.showBoxes ? 'On' : 'Off'}`;
    boxBtn.classList.toggle('on', this.showBoxes);

    const osmBtn = this.panelEl.querySelector('[data-sd="osm"]');
    osmBtn.textContent = `Real OSM 1:1: ${this.showOsmOverlay ? 'On' : 'Off'}`;
    osmBtn.classList.toggle('on', this.showOsmOverlay);

    const pickBtn = this.panelEl.querySelector('[data-sd="pick"]');
    pickBtn.textContent = `Pick: ${this.pickMode ? 'On' : 'Off'}`;
    pickBtn.classList.toggle('on', this.pickMode);

    const walkBtn = this.panelEl.querySelector('[data-sd="walkToggle"]');
    walkBtn.textContent = this.walkTracking ? 'Pause' : 'Start';
    walkBtn.classList.toggle('on', this.walkTracking);
  }

  _renderTelemetry(actualSpeedMs) {
    const pos = this.game.player.pos;
    const p2d = to2D(pos.x, pos.z);
    const rx = pos.x - this.plazaCenter.x;
    const rz = pos.z - this.plazaCenter.z;
    this.panelEl.querySelector('[data-sd-val="world"]').textContent = `${pos.x.toFixed(1)}, ${pos.y.toFixed(1)}, ${pos.z.toFixed(1)}`;
    this.panelEl.querySelector('[data-sd-val="plaza"]').textContent = `${rx.toFixed(1)}, ${rz.toFixed(1)} (2D ${Math.round(p2d.x)},${Math.round(p2d.y)})`;
    this.panelEl.querySelector('[data-sd-val="speed"]').textContent = `${actualSpeedMs.toFixed(2)} m/s (${(actualSpeedMs * 2.237).toFixed(1)} mph)`;
    this.panelEl.querySelector('[data-sd-val="pace"]').textContent = `${(actualSpeedMs / 1.4).toFixed(1)}× real walk`;
    const avg = this.walkTimeSec > 0.1 ? (this.walkDistM / this.walkTimeSec) : 0;
    this.panelEl.querySelector('[data-sd-val="walk"]').textContent =
      `${this.walkDistM.toFixed(1)} m (${(this.walkDistM * M_TO_FT).toFixed(0)} ft) · ${this.walkTimeSec.toFixed(1)}s · avg ${avg.toFixed(1)} m/s`;
  }

  update(dt) {
    if (!this.active) return;
    const p = this.game.player;
    const stepDist = Math.hypot(p.pos.x - this.prevPos.x, p.pos.z - this.prevPos.z);
    const actualSpeed = dt > 0.0005 ? stepDist / dt : 0;
    if (this.walkTracking) {
      this.walkDistM += stepDist;
      this.walkTimeSec += dt;
    }
    this.prevPos.copy(p.pos);

    if (this.grid1m && this.grid1m.visible) {
      this.grid1m.position.x = Math.round(p.pos.x / 5) * 5;
      this.grid1m.position.z = Math.round(p.pos.z / 5) * 5;
    }

    if (this.viewMode === 'eye') {
      // Architectural eye-level validation camera: exact 1.65m eye height & natural 50° vertical FOV
      const eyeY = p.pos.y + 1.65;
      p.avatar.visible = false;
      this.game.camera.fov = 50;
      this.game.camera.updateProjectionMatrix();
      this.game.camera.position.set(p.pos.x, eyeY, p.pos.z);
      const lx = p.pos.x + Math.sin(p.camYaw) * Math.cos(p.camPitch) * 20;
      const ly = eyeY - Math.sin(p.camPitch) * 20;
      const lz = p.pos.z + Math.cos(p.camYaw) * Math.cos(p.camPitch) * 20;
      this.game.camera.lookAt(lx, ly, lz);
    } else if (this.viewMode === 'ortho') {
      // WASD / Arrow keys smoothly pan the overhead orthographic camera
      const panSpd = this.orthoHalfH * 0.9 * dt;
      if (p.keys.has('KeyW') || p.keys.has('ArrowUp')) this.orthoCenter.z -= panSpd;
      if (p.keys.has('KeyS') || p.keys.has('ArrowDown')) this.orthoCenter.z += panSpd;
      if (p.keys.has('KeyA') || p.keys.has('ArrowLeft')) this.orthoCenter.x -= panSpd;
      if (p.keys.has('KeyD') || p.keys.has('ArrowRight')) this.orthoCenter.x += panSpd;
      this._syncOrthoProjection();
      this.orthoCam.position.set(this.orthoCenter.x, 420, this.orthoCenter.z);
      this.orthoCam.lookAt(this.orthoCenter.x, 0, this.orthoCenter.z);
    }

    this._renderTelemetry(actualSpeed);
  }
}
