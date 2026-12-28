// Procedural PBR / Canvas Texture Generator — Authentic MDC Kendall Architecture
// Captures Hilario Candela's 1960s Tropical Brutalism (board-formed & precast coral-buff concrete,
// deeply recessed bronze hurricane glazing, waffle-slab soffits) AND Perkins+Will's modern glass Building R.
import * as THREE from 'three';

const cache = new Map();

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function finalizeTexture(canvas, { repeatX = 1, repeatY = 1, srgb = true } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

// Authentic sun-weathered Florida board-formed & precast Brutalist concrete!
export function getBrutalistConcreteTexture(tintHex = '#cfc7b8') {
  const key = `brutalist_conc_${tintHex}`;
  if (cache.has(key)) return cache.get(key);

  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = tintHex;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle horizontal board-form pour bands & South Florida tropical weathering streaks
  for (let y = 0; y < 512; y += 32) {
    ctx.fillStyle = (y % 64 === 0) ? 'rgba(85, 76, 66, 0.09)' : 'rgba(255, 250, 240, 0.06)';
    ctx.fillRect(0, y, 512, 30);
    ctx.fillStyle = 'rgba(55, 48, 42, 0.16)';
    ctx.fillRect(0, y, 512, 2);
  }

  // Exposed Florida oolite / limestone aggregate speckle
  for (let i = 0; i < 16000; i++) {
    const x = (i * 89) % 512;
    const y = ((i * 173 + (i >> 3) * 29) % 512);
    const v = i % 6;
    if (v === 0) ctx.fillStyle = 'rgba(65, 58, 50, 0.14)';
    else if (v === 1) ctx.fillStyle = 'rgba(255, 250, 238, 0.14)';
    else if (v === 2) ctx.fillStyle = 'rgba(110, 102, 90, 0.11)';
    else ctx.fillStyle = 'rgba(90, 82, 74, 0.08)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Precast panel vertical seams & form-tie holes (classic Hilario Candela Brutalism!)
  ctx.strokeStyle = 'rgba(52, 46, 40, 0.24)';
  ctx.lineWidth = 2;
  for (let x = 0; x < 512; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
    // Tie-rod dimples
    ctx.fillStyle = 'rgba(42, 38, 34, 0.32)';
    for (let y = 48; y < 512; y += 96) {
      ctx.beginPath();
      ctx.arc(x + 22, y, 3, 0, Math.PI * 2);
      ctx.arc(x + 106, y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Subtle tropical rain runoff patina near top edges
  const grad = ctx.createLinearGradient(0, 0, 0, 90);
  grad.addColorStop(0, 'rgba(48, 44, 38, 0.24)');
  grad.addColorStop(1, 'rgba(48, 44, 38, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 90);

  const tex = finalizeTexture(c, { repeatX: 2, repeatY: 2 });
  cache.set(key, tex);
  return tex;
}

// Waffle-slab coffered ceiling texture for the undersides of MDC Kendall overhangs & breezeways!
export function getWaffleSlabTexture() {
  if (cache.has('waffle')) return cache.get('waffle');
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#c8c0b2';
  ctx.fillRect(0, 0, 256, 256);

  const cell = 64;
  for (let gx = 0; gx < 256; gx += cell) {
    for (let gy = 0; gy < 256; gy += cell) {
      // Deeply recessed coffer box
      ctx.fillStyle = '#6f695e';
      ctx.fillRect(gx + 10, gy + 10, cell - 20, cell - 20);
      ctx.fillStyle = '#8b8478';
      ctx.fillRect(gx + 16, gy + 16, cell - 32, cell - 32);
      // Warm inset breezeway ceiling light in alternating coffers
      if (((gx / cell) + (gy / cell)) % 2 === 0) {
        ctx.fillStyle = 'rgba(255, 240, 200, 0.55)';
        ctx.fillRect(gx + 24, gy + 24, cell - 48, cell - 48);
      }
    }
  }
  const tex = finalizeTexture(c, { repeatX: 4, repeatY: 4 });
  cache.set('waffle', tex);
  return tex;
}

// Tileable aggregate, tool marks and variation between individual poured slabs.
function groundTexture(kind, base) {
  if (cache.has(kind)) return cache.get(kind);
  const n = 512;
  const canvas = makeCanvas(n, n);
  const ctx = canvas.getContext('2d');
  const pixels = ctx.createImageData(n, n);
  let seed = 3917;
  const random = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
  const grass = kind === 'grass';
  const isPlaza = kind === 'plaza';
  const paving = kind === 'concrete' || isPlaza;
  const variations = Array.from({ length: 16 }, () => (isPlaza ? 24 : 14) * random() - (isPlaza ? 12 : 7));
  const warmShifts = Array.from({ length: 16 }, () => (random() - 0.5) * (isPlaza ? 11 : 4));
  for (let y = 0; y < n; y++) {
    const v = y * Math.PI * 2 / n;
    const brush = paving ? (random() - 0.5) * 4.5 : 0;
    for (let x = 0; x < n; x++) {
      const u = x * Math.PI * 2 / n;
      const patch = Math.sin(3 * u + Math.sin(5 * v)) + Math.cos(4 * v - 2 * u)
        + 0.6 * Math.cos(9 * u + 7 * v) + 0.3 * Math.sin(21 * v - 14 * u);
      let tone = patch * (grass ? 6 : isPlaza ? 4.2 : 2) + brush + (random() + random() - 1) * (paving ? 14 : 26);
      let warm = 0;
      if (paving) {
        const tx = x % 128;
        const ty = y % 128;
        const edge = Math.min(tx, ty, 127 - tx, 127 - ty);
        const tileIdx = (y >> 7) * 4 + (x >> 7);
        tone += variations[tileIdx];
        warm = warmShifts[tileIdx];
        // Soft weathered architectural bevels & limestone mortar instead of harsh CAD black lines
        if (edge < 1) tone -= isPlaza ? 44 : 42;
        else if (edge < 2) tone -= isPlaza ? 24 : 22;
        else if (edge === 2) tone += isPlaza ? 10 : 12;
        else if (edge < 7) tone -= 4;
        if (random() < 0.008) tone -= random() * 36;
      }
      const i = (y * n + x) * 4;
      pixels.data[i] = Math.min(255, Math.max(0, base[0] + tone + warm * 0.65));
      pixels.data[i + 1] = Math.min(255, Math.max(0, base[1] + tone + warm * 0.25));
      pixels.data[i + 2] = Math.min(255, Math.max(0, base[2] + tone * (grass ? 0.6 : 1) - warm * 0.55));
      pixels.data[i + 3] = 255;
    }
  }
  ctx.putImageData(pixels, 0, 0);
  if (isPlaza) {
    // Subtle sun-baked South Florida limestone patina + tiny weathered flecks & fallen petal specks
    for (let i = 0; i < 18; i++) {
      const px = random() * n, py = random() * n, pr = 18 + random() * 38;
      const g = ctx.createRadialGradient(px, py, 2, px, py, pr);
      g.addColorStop(0, i % 2 === 0 ? 'rgba(92,82,68,0.065)' : 'rgba(248,240,224,0.06)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(px - pr, py - pr, pr * 2, pr * 2);
    }
    for (let i = 0; i < 42; i++) {
      const lx = random() * n, ly = random() * n;
      ctx.fillStyle = i % 5 === 0 ? 'rgba(186,62,102,0.34)' : 'rgba(128,110,64,0.28)';
      ctx.beginPath();
      ctx.ellipse(lx, ly, 2.2 + random() * 2, 1.1 + random() * 0.8, random() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (grass) {
    for (let i = 0; i < 42000; i++) {
      const x = random() * n, y = random() * n;
      ctx.strokeStyle = i % 2 ? 'rgba(180,181,82,.32)' : 'rgba(33,63,30,.38)';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + random() * 4 - 2, y - random() * 4);
      ctx.stroke();
    }
  }
  const texture = finalizeTexture(canvas);
  cache.set(kind, texture);
  return texture;
}

export const getGrassTexture = () => groundTexture('grass', [93, 130, 57]);
export const getAsphaltTexture = () => groundTexture('asphalt', [63, 65, 68]);
export const getConcreteTexture = () => groundTexture('concrete', [204, 198, 185]);
export function getPlazaPaverTexture() {
  if (cache.has('plaza_real')) return cache.get('plaza_real');
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');

  // Authentic Fred Shaw Plaza brushed light-gray architectural concrete slabs with crisp grid expansion joints!
  ctx.fillStyle = '#cfcac0';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 6500; i++) {
    const x = (i * 53) % 256;
    const y = (i * 119 + (i >> 2) * 19) % 256;
    const v = 188 + (i % 34);
    ctx.fillStyle = `rgba(${v},${v - 3},${v - 8},0.42)`;
    ctx.fillRect(x, y, 2, 2);
  }
  // Darker smooth concrete accent divider strips (seen in Stops 2, 8 & 13!)
  ctx.strokeStyle = 'rgba(92, 88, 80, 0.55)';
  ctx.lineWidth = 4;
  for (let g = 0; g <= 256; g += 64) {
    ctx.beginPath();
    ctx.moveTo(g, 0); ctx.lineTo(g, 256);
    ctx.moveTo(0, g); ctx.lineTo(256, g);
    ctx.stroke();
  }

  const tex = finalizeTexture(c, { repeatX: 7, repeatY: 7 });
  cache.set('plaza_real', tex);
  return tex;
}

export const getCampusPaverTexture = () => groundTexture('plaza', [208, 196, 176]);

// Recessed Glass Curtain-Wall & Facade Texture paired with 3D Brutalist concrete geometry!
export function getBuildingFacadeMaps(style, stories = 2, wallHex = 0xd6cfc2, roofHex = 0x125ca8) {
  const key = `facade_v2_${style}_${stories}_${wallHex}_${roofHex}`;
  if (cache.has(key)) return cache.get(key);

  const w = 512;
  const h = 256;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');

  // Keep reflections and interior light confined to the glazing.
  const finish = makeCanvas(w, h).getContext('2d');
  const light = makeCanvas(w, h).getContext('2d');
  finish.fillStyle = '#ffffff';
  finish.fillRect(0, 0, w, h);
  finish.fillStyle = '#383838';
  light.fillStyle = '#000000';
  light.fillRect(0, 0, w, h);
  function pane(x, y, width, height, lit) {
    finish.fillRect(x, y, width, height);
    if (!lit) return;
    const glow = light.createLinearGradient(x, y, x, y + height);
    glow.addColorStop(0, '#372e26');
    glow.addColorStop(0.45, '#ffeed8');
    glow.addColorStop(1, '#a48867');
    light.fillStyle = glow;
    light.fillRect(x, y, width, height);
  }

  const wallCol = '#' + wallHex.toString(16).padStart(6, '0');

  if (style === 'modern_r') {
    // REAL BUILDING R (Stop 5): Smooth light-gray architectural concrete with irregular barcode-style recessed vertical slit windows!
    ctx.fillStyle = '#d4d1c9';
    ctx.fillRect(0, 0, w, h);

    // Clean precast architectural panel grid lines
    ctx.strokeStyle = 'rgba(85, 82, 76, 0.25)';
    ctx.lineWidth = 2;
    for (let x = 0; x < w; x += 64) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    const rows = Math.max(3, stories);
    const rowH = h / rows;
    for (let r = 0; r < rows; r++) {
      const ry = r * rowH;
      ctx.fillStyle = '#c5c1b8';
      ctx.fillRect(0, ry, w, 10);
      // Barcode-style varied vertical recessed slit windows!
      for (let col = 0; col < 14; col++) {
        const hash = (r * 13 + col * 7) % 5;
        if (hash === 0) continue; // solid concrete rhythm gap
        const wx = col * 36 + 8;
        const ww = hash === 2 ? 22 : 13;
        const wy = ry + 13;
        const wh = rowH - 18;
        const ig = ctx.createLinearGradient(wx, wy, wx, wy + wh);
        ig.addColorStop(0, '#182433');
        ig.addColorStop(0.65, '#2b445e');
        ig.addColorStop(1, hash === 3 ? '#d8aa6a' : '#4a6b87');
        ctx.fillStyle = ig;
        ctx.fillRect(wx, wy, ww, wh);
        pane(wx, wy, ww, wh, hash === 3);
      }
    }
  } else if (style === 'building_6_teeth') {
    // REAL BUILDING 6 (Stop 7): Iconic alternating narrow paired dark recessed windows & protruding precast concrete "teeth" fins!
    ctx.fillStyle = '#d6d1c6';
    ctx.fillRect(0, 0, w, h);
    // Warm coarse precast speckles
    for (let i = 0; i < 4500; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(65,60,54,0.12)' : 'rgba(255,252,244,0.1)';
      ctx.fillRect((i * 83) % w, (i * 59) % h, 2, 2);
    }
    // Top cornice & bottom drip ledge
    ctx.fillStyle = '#b9b3a7';
    ctx.fillRect(0, 0, w, 24);
    ctx.fillRect(0, h - 24, w, 24);
    // Paired narrow tall dark recessed windows alternating with ribbed concrete bays!
    for (let bx = 12; bx < w - 24; bx += 64) {
      // Paired dark recessed tall slit windows
      ctx.fillStyle = '#181c22';
      ctx.fillRect(bx, 34, 15, h - 68);
      ctx.fillRect(bx + 21, 34, 15, h - 68);
      pane(bx, 34, 15, h - 68, bx % 192 === 12);
      pane(bx + 21, 34, 15, h - 68, bx % 192 === 12);
      // Warm subtle interior tint at lower half
      ctx.fillStyle = 'rgba(218, 165, 95, 0.28)';
      ctx.fillRect(bx + 2, h * 0.55, 11, h * 0.25);
      ctx.fillRect(bx + 23, h * 0.55, 11, h * 0.25);
      // Raised vertical precast fin shadow between pairs
      ctx.fillStyle = 'rgba(40, 36, 32, 0.28)';
      ctx.fillRect(bx + 44, 24, 6, h - 48);
    }
  } else if (style === 'building_m_sawtooth') {
    // REAL BUILDING M (Stop 9): Light-gray concrete bar with rhythmic recessed square windows & angled trapezoidal sunshade shadows!
    ctx.fillStyle = '#d8d5ce';
    ctx.fillRect(0, 0, w, h);
    const rows = 2;
    const rowH = h / rows;
    for (let r = 0; r < rows; r++) {
      const ry = r * rowH;
      ctx.fillStyle = '#c2beb6';
      ctx.fillRect(0, ry, w, 16);
      for (let x = 16; x < w - 16; x += 48) {
        // Angled sawtooth shadow wedge to the left of each window
        ctx.fillStyle = 'rgba(45, 42, 38, 0.24)';
        ctx.beginPath();
        ctx.moveTo(x - 14, ry + 26);
        ctx.lineTo(x, ry + 22);
        ctx.lineTo(x, ry + rowH - 22);
        ctx.lineTo(x - 14, ry + rowH - 28);
        ctx.closePath();
        ctx.fill();
        // Recessed dark tinted window
        ctx.fillStyle = '#1c2633';
        ctx.fillRect(x, ry + 24, 24, rowH - 46);
        pane(x, ry + 24, 24, rowH - 46, (x + r * 48) % 144 === 16);
      }
    }
  } else if (style === 'garage') {
    // Open multi-deck Parking Garage L concrete decks with shadowed interior bays
    ctx.fillStyle = '#c5bfb3';
    ctx.fillRect(0, 0, w, h);
    const decks = Math.max(3, stories);
    const deckH = h / decks;
    for (let d = 0; d < decks; d++) {
      const y = d * deckH;
      ctx.fillStyle = '#141c29';
      ctx.fillRect(0, y + 6, w, deckH * 0.54);
      // Interior garage fluorescent strips
      ctx.fillStyle = 'rgba(255, 244, 210, 0.35)';
      for (let lx = 24; lx < w; lx += 96) {
        ctx.fillRect(lx, y + 11, 48, 4);
        pane(lx, y + 11, 48, 4, true);
      }
      // Heavy ribbed concrete parapet wall
      ctx.fillStyle = '#cec8bc';
      ctx.fillRect(0, y + deckH * 0.58, w, deckH * 0.42);
      ctx.fillStyle = 'rgba(40, 36, 32, 0.22)';
      ctx.fillRect(0, y + deckH * 0.58, w, 4);
      // Structural concrete piers
      ctx.fillStyle = '#bfb9ac';
      for (let x = 0; x < w; x += 64) {
        ctx.fillRect(x, y, 11, deckH);
      }
    }
  } else if (style === 'starbucks') {
    // Building 100 Starbucks & Student Life — warm dark bronze framing, cedar wood soffit & glowing cafe interior
    ctx.fillStyle = '#2c2623';
    ctx.fillRect(0, 0, w, h);
    // Warm cedar wood upper fascia + Starbucks emerald accent strip
    ctx.fillStyle = '#006241';
    ctx.fillRect(0, 0, w, 24);
    ctx.fillStyle = '#9a6439';
    for (let x = 0; x < w; x += 12) {
      ctx.fillRect(x, 24, 9, 36);
    }
    for (let x = 16; x < w - 16; x += 78) {
      const grad = ctx.createLinearGradient(0, 68, 0, h - 10);
      grad.addColorStop(0, '#2a3842');
      grad.addColorStop(0.55, '#9e6b3b');
      grad.addColorStop(1, '#f4c578');
      ctx.fillStyle = grad;
      ctx.fillRect(x, 68, 64, h - 78);
      pane(x + 2, 70, 60, h - 82, true);
      ctx.strokeStyle = '#1b1918';
      ctx.lineWidth = 4;
      ctx.strokeRect(x, 68, 64, h - 78);
      // Warm cafe pendant lamps
      ctx.fillStyle = 'rgba(255, 236, 175, 0.9)';
      ctx.beginPath();
      ctx.arc(x + 32, 102, 7, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (style === 'greenhouse') {
    ctx.fillStyle = '#c5e8df';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#336b64';
    ctx.lineWidth = 4;
    for (let x = 0; x <= w; x += 32) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0; y <= h; y += 38) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }
  } else {
    // AUTHENTIC HILARIO CANDELA TROPICAL BRUTALISM (Buildings 1, 2, 3, 4, 5, 6, 8, 9, M, K, G, E!)
    // Warm coral-buff exposed precast concrete + deeply recessed bronze-charcoal Miami hurricane glass!
    ctx.fillStyle = wallCol;
    ctx.fillRect(0, 0, w, h);

    // Concrete board-form grain
    for (let i = 0; i < 5500; i++) {
      const x = (i * 83) % w;
      const y = (i * 61 + (i >> 3) * 19) % h;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,250,240,0.09)' : 'rgba(68,60,52,0.11)';
      ctx.fillRect(x, y, 2, 2);
    }

    const rows = Math.max(1, stories);
    const rowH = h / rows;
    const cols = style === 'gym' ? 5 : 6;
    const colW = w / cols;

    for (let r = 0; r < rows; r++) {
      const ry = r * rowH;

      // Heavy precast concrete floor slab + deep sun shadow underneath
      ctx.fillStyle = '#d3cbbd';
      ctx.fillRect(0, ry, w, 14);
      ctx.fillStyle = 'rgba(28, 24, 20, 0.34)';
      ctx.fillRect(0, ry + 14, w, 9);

      for (let col = 0; col < cols; col++) {
        const pad = style === 'gym' ? 18 : 11;
        const wx = col * colW + pad;
        const ww = colW - pad * 2;
        const wy = ry + 21;
        const wh = rowH - 34;

        // Deep shadowed concrete window reveal
        ctx.fillStyle = '#4c463e';
        ctx.fillRect(wx - 4, wy - 4, ww + 8, wh + 8);

        // Dark bronze-charcoal Miami solar-tinted glass with subtle warm interior classroom lights
        const grad = ctx.createLinearGradient(wx, wy, wx, wy + wh);
        const lit = ((r * 5 + col * 7) % 3) === 0;
        if (lit) {
          grad.addColorStop(0, '#2a333d');
          grad.addColorStop(0.55, '#8c6943');
          grad.addColorStop(1, '#f2c983');
        } else {
          grad.addColorStop(0, '#18222e');
          grad.addColorStop(0.5, '#2b3e4f');
          grad.addColorStop(1, '#435e70');
        }
        ctx.fillStyle = grad;
        ctx.fillRect(wx, wy, ww, wh);

        const paneWidth = ww * 0.5 - 3;
        pane(wx + 1.5, wy + 1.5, paneWidth, wh - 3, lit);
        pane(wx + ww * 0.5 + 1.5, wy + 1.5, paneWidth, wh - 3, lit);

        // Dark bronze vertical mullions
        ctx.strokeStyle = '#1c1917';
        ctx.lineWidth = 3;
        ctx.strokeRect(wx, wy, ww, wh);
        if (ww > 32) {
          ctx.beginPath();
          ctx.moveTo(wx + ww * 0.5, wy);
          ctx.lineTo(wx + ww * 0.5, wy + wh);
          ctx.stroke();
        }
      }
    }
  }

  const maps = {
    map: finalizeTexture(c),
    roughnessMap: finalizeTexture(finish.canvas, { srgb: false }),
    emissiveMap: finalizeTexture(light.canvas),
  };
  cache.set(key, maps);
  return maps;
}

export function getPoolTileTexture() {
  if (cache.has('poolTile')) return cache.get('poolTile');
  const c = makeCanvas(512, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0ea5c6';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 1;
  for (let x = 0; x < 512; x += 16) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 256); ctx.stroke();
  }
  for (let y = 0; y < 256; y += 16) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
  }
  ctx.fillStyle = '#082f49';
  for (let i = 1; i <= 6; i++) {
    const y = (i / 7) * 256;
    ctx.fillRect(36, y - 3, 440, 6);
    ctx.fillRect(36, y - 10, 6, 20);
    ctx.fillRect(470, y - 10, 6, 20);
  }
  const tex = finalizeTexture(c);
  cache.set('poolTile', tex);
  return tex;
}

export function getSoccerPitchTexture() {
  if (cache.has('soccer_track')) return cache.get('soccer_track');
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');

  // Outer lush grass apron
  ctx.fillStyle = '#367d3d';
  ctx.fillRect(0, 0, 512, 512);

  // Authentic MDC Kendall Terracotta/Brick-Red Oval Rubberized Running Track (Stop 6!)
  ctx.strokeStyle = '#a84434';
  ctx.lineWidth = 44;
  ctx.beginPath();
  ctx.roundRect(42, 42, 428, 428, 175);
  ctx.stroke();

  // Crisp white track lane lines
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
  ctx.lineWidth = 2;
  for (const inset of [26, 36, 46, 56]) {
    ctx.beginPath();
    ctx.roundRect(inset, inset, 512 - inset * 2, 512 - inset * 2, Math.max(40, 190 - inset));
    ctx.stroke();
  }

  // Striped Bermuda grass soccer pitch infield!
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(66, 66, 380, 380, 150);
  ctx.clip();
  for (let i = 0; i < 12; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#2f8a42' : '#399c4d';
    ctx.fillRect(60, 60 + (i * 392) / 12, 392, 392 / 12 + 1);
  }
  ctx.restore();

  // Pitch markings
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 4;
  ctx.strokeRect(108, 92, 296, 328);
  ctx.beginPath();
  ctx.moveTo(108, 256); ctx.lineTo(404, 256);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(256, 256, 46, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeRect(178, 92, 156, 54);
  ctx.strokeRect(178, 366, 156, 54);

  const tex = finalizeTexture(c);
  cache.set('soccer_track', tex);
  return tex;
}

export function getBaseballTexture() {
  if (cache.has('baseball')) return cache.get('baseball');
  const c = makeCanvas(512, 512);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#338440';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)';
    ctx.fillRect(i * 32, 0, 32, 512);
  }
  ctx.strokeStyle = '#b47d54';
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.arc(110, 400, 340, -Math.PI * 0.48, 0.02);
  ctx.stroke();
  ctx.fillStyle = '#c98e5e';
  ctx.beginPath();
  ctx.arc(178, 332, 138, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#389447';
  ctx.beginPath();
  ctx.moveTo(118, 392); ctx.lineTo(242, 392); ctx.lineTo(242, 268); ctx.lineTo(118, 268);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c98e5e';
  ctx.beginPath(); ctx.arc(180, 330, 18, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(110, 400); ctx.lineTo(110, 56);
  ctx.moveTo(110, 400); ctx.lineTo(454, 400);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  [[110, 400], [244, 400], [244, 266], [110, 266]].forEach(([bx, by]) => {
    ctx.fillRect(bx - 6, by - 6, 12, 12);
  });
  const tex = finalizeTexture(c);
  cache.set('baseball', tex);
  return tex;
}

export function getTennisCourtTexture(courtCount = 4) {
  const key = `tennis_${courtCount}`;
  if (cache.has(key)) return cache.get(key);
  const c = makeCanvas(512, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#1f7a53';
  ctx.fillRect(0, 0, 512, 256);
  const pad = 16;
  const cw = (512 - pad * (courtCount + 1)) / courtCount;
  for (let i = 0; i < courtCount; i++) {
    const x = pad + i * (cw + pad);
    const y = 26;
    const ch = 204;
    ctx.fillStyle = '#1d5da8';
    ctx.fillRect(x, y, cw, ch);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(x + 4, y + 6, cw - 8, ch - 12);
    ctx.beginPath();
    ctx.moveTo(x, y + ch * 0.5); ctx.lineTo(x + cw, y + ch * 0.5);
    ctx.moveTo(x + 4, y + ch * 0.25); ctx.lineTo(x + cw - 4, y + ch * 0.25);
    ctx.moveTo(x + 4, y + ch * 0.75); ctx.lineTo(x + cw - 4, y + ch * 0.75);
    ctx.moveTo(x + cw * 0.5, y + ch * 0.25); ctx.lineTo(x + cw * 0.5, y + ch * 0.75);
    ctx.stroke();
  }
  const tex = finalizeTexture(c);
  cache.set(key, tex);
  return tex;
}

export function createSignTexture(title, subtitle = '', accentHex = '#38bdf8', bgHex = '#0a1930') {
  const key = `sign_${title}_${subtitle}_${accentHex}_${bgHex}`;
  if (cache.has(key)) return cache.get(key);
  const c = makeCanvas(512, 128);
  const ctx = c.getContext('2d');
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, 502, 118);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 44px "Segoe UI", Impact, sans-serif';
  ctx.fillText(title, 256, subtitle ? 48 : 64, 476);
  if (subtitle) {
    ctx.fillStyle = accentHex;
    ctx.font = '700 22px "Segoe UI", sans-serif';
    ctx.fillText(subtitle.toUpperCase(), 256, 94, 476);
  }
  const tex = finalizeTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  cache.set(key, tex);
  return tex;
}

export function getParkingLotTexture() {
  if (cache.has('lot')) return cache.get('lot');
  const c = makeCanvas(128, 768);
  const ctx = c.getContext('2d');
  const asphalt = getAsphaltTexture().image;
  for (let y = 0; y < 768; y += 256) ctx.drawImage(asphalt, 0, y, 256, 256);
  ctx.fillStyle = 'rgba(228,224,201,0.80)';
  for (const y of [0, 512]) {
    ctx.fillRect(0, y, 2, 256);
    ctx.fillRect(126, y, 2, 256);
  }
  ctx.fillRect(0, 0, 128, 3);
  ctx.fillRect(0, 765, 128, 3);
  const tex = finalizeTexture(c);
  cache.set('lot', tex);
  return tex;
}

// ============================================================================
// HIGH-RES BOTANICAL BARK, ALPHA-CUTOUT FOLIAGE, & SURFACE BUMP TEXTURES
// ============================================================================

// Micro-relief bump map for concrete, pavers, asphalt, and bark (real sunlight depth!)
export function getSurfaceBumpTexture() {
  if (cache.has('surface_bump')) return cache.get('surface_bump');
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 12000; i++) {
    const x = (i * 59) % 256;
    const y = (i * 137 + (i >> 2) * 29) % 256;
    const v = 96 + (i % 64);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = finalizeTexture(c, { repeatX: 4, repeatY: 4, srgb: false });
  cache.set('surface_bump', tex);
  return tex;
}

function makeRng(seed = 1337) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

// Cuban Royal Palm (Roystonea regia) concrete-smooth pale-limestone ringed trunk bark
export function getPalmTrunkTexture() {
  if (cache.has('palm_trunk')) return cache.get('palm_trunk');
  const w = 256, h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const rand = makeRng(2107);

  ctx.fillStyle = '#c8c3b8';
  ctx.fillRect(0, 0, w, h);

  // Subtle vertical weathered sun-bleach streaks & grey-green Florida lichen blotches
  for (let i = 0; i < 140; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const rw = 6 + rand() * 22;
    const rh = 18 + rand() * 64;
    ctx.fillStyle = i % 5 === 0
      ? `rgba(116, 126, 108, ${0.06 + rand() * 0.08})`
      : i % 2 === 0
        ? `rgba(82, 78, 70, ${0.04 + rand() * 0.07})`
        : `rgba(242, 238, 228, ${0.06 + rand() * 0.08})`;
    ctx.fillRect(x, y, rw, rh);
  }

  // Natural uneven horizontal annular leaf-scar rings (subtle organic grooves, not zebra stripes)
  for (let y = 10; y < h; y += 18 + Math.floor(rand() * 8)) {
    const wobble = (rand() - 0.5) * 3;
    ctx.strokeStyle = `rgba(74, 70, 62, ${0.18 + rand() * 0.14})`;
    ctx.lineWidth = 1.6 + rand() * 1.4;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 16) {
      const py = y + Math.sin((x / w) * Math.PI * 2) * wobble + (rand() - 0.5) * 1.1;
      if (x === 0) ctx.moveTo(x, py);
      else ctx.lineTo(x, py);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(248, 244, 234, 0.14)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, y + 2.5);
    ctx.lineTo(w, y + 2.5);
    ctx.stroke();
  }

  // Fine mineral grain
  for (let i = 0; i < 4500; i++) {
    const x = rand() * w;
    const y = rand() * h;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(68,64,58,0.09)' : 'rgba(248,244,236,0.09)';
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = finalizeTexture(c, { repeatX: 1, repeatY: 3 });
  cache.set('palm_trunk', tex);
  return tex;
}

// Smooth glossy emerald-green Cuban Royal Palm crownshaft with subtle vertical fibers & olive collar
export function getPalmCrownshaftTexture() {
  if (cache.has('palm_crownshaft')) return cache.get('palm_crownshaft');
  const w = 256, h = 256;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const rand = makeRng(4419);

  const grad = ctx.createLinearGradient(0, h, 0, 0);
  grad.addColorStop(0.0, '#787d56');
  grad.addColorStop(0.11, '#4c7c32');
  grad.addColorStop(0.32, '#3d8d34');
  grad.addColorStop(0.82, '#4ea33e');
  grad.addColorStop(1.0, '#62b347');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Fine longitudinal fibrous leaf-sheath striations
  for (let x = 0; x < w; x += 2) {
    ctx.fillStyle = x % 4 === 0 ? 'rgba(20, 52, 16, 0.14)' : 'rgba(182, 232, 130, 0.10)';
    ctx.fillRect(x, 0, 1, h);
  }
  // Subtle collar ring where crownshaft clasps the limestone trunk
  ctx.fillStyle = 'rgba(54, 48, 34, 0.42)';
  ctx.fillRect(0, h - 14, w, 6);
  for (let i = 0; i < 500; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(30,60,20,0.08)' : 'rgba(210,245,160,0.08)';
    ctx.fillRect(rand() * w, rand() * h, 2, 6);
  }
  const tex = finalizeTexture(c, { repeatX: 1, repeatY: 1 });
  tex.wrapT = THREE.ClampToEdgeWrapping;
  cache.set('palm_crownshaft', tex);
  return tex;
}

// Southern Live Oak (Quercus virginiana) deeply furrowed wavy vertical bark with silvery Florida lichen
export function getOakBarkTexture() {
  if (cache.has('oak_bark')) return cache.get('oak_bark');
  const w = 512, h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const rand = makeRng(8291);

  ctx.fillStyle = '#362d26';
  ctx.fillRect(0, 0, w, h);

  // Interlacing wavy vertical bark ridges & deep shadow fissures
  for (let i = 0; i < 110; i++) {
    const baseX = (i / 110) * w;
    const ridgeW = 4 + rand() * 8;
    const phase = rand() * Math.PI * 2;
    const amp = 3 + rand() * 7;
    ctx.strokeStyle = i % 3 === 0 ? '#1b1511' : i % 3 === 1 ? '#4d4137' : '#5e5247';
    ctx.lineWidth = ridgeW;
    ctx.beginPath();
    for (let y = 0; y <= h; y += 16) {
      const x = baseX + Math.sin((y / h) * Math.PI * 4 + phase) * amp;
      if (y === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  // Rough blocky bark plates & cross-cracks
  for (let i = 0; i < 900; i++) {
    const x = rand() * w;
    const y = rand() * h;
    ctx.fillStyle = i % 4 === 0 ? 'rgba(18, 13, 10, 0.55)'
      : i % 4 === 1 ? 'rgba(98, 88, 78, 0.34)'
      : 'rgba(68, 57, 48, 0.42)';
    ctx.fillRect(x, y, 3 + rand() * 8, 10 + rand() * 24);
  }

  // Authentic South Florida pale silvery-green crustose lichen & resurrection fern moss dabs
  for (let i = 0; i < 85; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const r = 4 + rand() * 14;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(156, 168, 152, 0.24)' : 'rgba(92, 114, 72, 0.18)';
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.6 + rand() * 0.7), rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = finalizeTexture(c, { repeatX: 2, repeatY: 2 });
  cache.set('oak_bark', tex);
  return tex;
}

// Royal Poinciana (Delonix regia) smooth silvery-grey elephant-skin bark with fine horizontal lenticels
export function getPoincianaBarkTexture() {
  if (cache.has('poinciana_bark')) return cache.get('poinciana_bark');
  const w = 256, h = 256;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const rand = makeRng(5193);

  ctx.fillStyle = '#999287';
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 120; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(122, 116, 104, 0.22)' : 'rgba(188, 182, 170, 0.20)';
    ctx.beginPath();
    ctx.ellipse(rand() * w, rand() * h, 10 + rand() * 24, 6 + rand() * 16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Fine horizontal bark lenticels
  for (let i = 0; i < 420; i++) {
    ctx.fillStyle = i % 3 ? 'rgba(72, 66, 58, 0.32)' : 'rgba(218, 212, 200, 0.28)';
    ctx.fillRect(rand() * w, rand() * h, 6 + rand() * 16, 1.5);
  }
  const tex = finalizeTexture(c, { repeatX: 2, repeatY: 2 });
  cache.set('poinciana_bark', tex);
  return tex;
}

// South Florida Slash Pine (Pinus elliottii var. densa) flaky dark-gray & russet-orange plated bark!
export function getSlashPineBarkTexture() {
  if (cache.has('slash_pine_bark')) return cache.get('slash_pine_bark');
  const w = 512, h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const rand = makeRng(6347);

  ctx.fillStyle = '#2d231f';
  ctx.fillRect(0, 0, w, h);

  const cols = ['#7a482d', '#9e5e36', '#5b4c45', '#463832', '#b36e3e', '#69584f'];
  for (let i = 0; i < 520; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const pw = 14 + rand() * 28;
    const ph = 28 + rand() * 54;
    ctx.fillStyle = cols[Math.floor(rand() * cols.length)];
    ctx.beginPath();
    ctx.moveTo(x + rand() * 4, y);
    ctx.lineTo(x + pw, y + rand() * 6);
    ctx.lineTo(x + pw - rand() * 5, y + ph);
    ctx.lineTo(x, y + ph - rand() * 6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(20, 14, 11, 0.65)';
    ctx.lineWidth = 2.2;
    ctx.stroke();
  }
  const tex = finalizeTexture(c, { repeatX: 1, repeatY: 3 });
  cache.set('slash_pine_bark', tex);
  return tex;
}

// Gumbo-Limbo ("Tourist Tree", Bursera simaruba) peeling glossy copper-red & bronze papery bark!
export function getGumboBarkTexture() {
  if (cache.has('gumbo_bark')) return cache.get('gumbo_bark');
  const w = 512, h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const rand = makeRng(7711);

  // Smooth photosynthetic greenish-tan inner bark showing through
  ctx.fillStyle = '#8b8763';
  ctx.fillRect(0, 0, w, h);

  const cols = ['#b84624', '#9a3419', '#cc5d31', '#822916', '#d87646', '#a83d1f'];
  for (let i = 0; i < 290; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const pw = 28 + rand() * 68;
    const ph = 14 + rand() * 26;
    ctx.fillStyle = cols[Math.floor(rand() * cols.length)];
    ctx.fillRect(x, y, pw, ph);
    // Curled pale papery peeling lip + drop shadow
    ctx.fillStyle = 'rgba(248, 212, 178, 0.62)';
    ctx.fillRect(x, y, pw, 2.5);
    ctx.fillStyle = 'rgba(38, 16, 10, 0.35)';
    ctx.fillRect(x, y + ph, pw, 2.5);
  }
  const tex = finalizeTexture(c, { repeatX: 2, repeatY: 2 });
  cache.set('gumbo_bark', tex);
  return tex;
}

// High-resolution feathery pinnate Cuban Royal Palm Frond (512x512, 60 delicate slender leaflets/side!)
export function getPalmFrondTexture() {
  if (cache.has('palm_frond')) return cache.get('palm_frond');
  const w = 512, h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const rand = makeRng(3141);
  ctx.clearRect(0, 0, w, h);

  // Tapered yellow-green central rachis spine
  const rachisGrad = ctx.createLinearGradient(0, h, 0, 0);
  rachisGrad.addColorStop(0, '#729e3a');
  rachisGrad.addColorStop(0.5, '#82b544');
  rachisGrad.addColorStop(1, '#5d9432');
  ctx.fillStyle = rachisGrad;
  ctx.beginPath();
  ctx.moveTo(250, h);
  ctx.lineTo(262, h);
  ctx.lineTo(257, 10);
  ctx.lineTo(255, 10);
  ctx.closePath();
  ctx.fill();

  // Delicate slender feathery pinnate leaflets (varied angles & slight natural droop for plumose look)
  const pairs = 71;
  for (let i = 0; i < pairs; i++) {
    const t = i / (pairs - 1);
    const y = h - 46 - t * (h - 61) + (rand()-.5)*4;
    const env = Math.sin(Math.pow(t, 0.62) * Math.PI);
    const baseSpan = env * 228 + 16;
    const leafW = 3.2 + (1 - t) * 2.0;

    for (const side of [-1, 1]) {
      const span = baseSpan * (0.68 + rand() * 0.39);
      const lift = (18 + t * 28) * (0.5 + rand() * 0.96);
      const bend = (rand() - 0.5) * 14;
      const gTone = 88 + Math.floor(rand() * 51) + Math.floor(t * 22);
      const rTone = 42 + Math.floor(rand() * 24) + Math.floor(t * 14);
      const bTone = 34 + Math.floor(rand() * 18);

      const lg = ctx.createLinearGradient(256, y, 256 + side * span, y - lift);
      lg.addColorStop(0, `rgb(${rTone - 12}, ${gTone - 22}, ${bTone - 8})`);
      lg.addColorStop(0.55, `rgb(${rTone}, ${gTone}, ${bTone})`);
      lg.addColorStop(1, `rgb(${rTone + 16}, ${gTone + 24}, ${bTone + 4})`);

      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.moveTo(256, y);
      ctx.quadraticCurveTo(
        256 + side * span * 0.48, y - lift * 0.75 + bend,
        256 + side * span, y - lift + bend * 0.5
      );
      ctx.quadraticCurveTo(
        256 + side * span * 0.52, y - lift * 0.45 + leafW + bend,
        256, y + leafW
      );
      ctx.closePath();
      ctx.fill();
    }
  }

  const tex = finalizeTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  cache.set('palm_frond', tex);
  return tex;
}

// High-resolution Palmate Saw Palmetto Fan Leaf (pleated blue-green radiating blades)
export function getPalmettoFanTexture() {
  if (cache.has('palmetto_fan')) return cache.get('palmetto_fan');
  const w = 512, h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  const cx = 256, cy = 408;
  ctx.strokeStyle = '#5c7c57';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(cx, 512);
  ctx.lineTo(cx, cy);
  ctx.stroke();

  const fingers = 23;
  for (let i = 0; i < fingers; i++) {
    const f = i / (fingers - 1);
    const ang = -Math.PI * 0.96 + f * Math.PI * 0.92;
    const len = 205 + Math.sin(f * Math.PI) * 70;
    const tipX = cx + Math.cos(ang) * len;
    const tipY = cy + Math.sin(ang) * len;
    const perpX = -Math.sin(ang) * 12;
    const perpY = Math.cos(ang) * 12;

    // Two-tone pleated half-blades for realistic 3D light crease
    ctx.fillStyle = i % 2 === 0 ? '#5c9874' : '#4d8767';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(ang) * (len * 0.48) + perpX, cy + Math.sin(ang) * (len * 0.48) + perpY);
    ctx.lineTo(tipX, tipY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = i % 2 === 0 ? '#437859' : '#3a6b4f';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(ang) * (len * 0.48) - perpX, cy + Math.sin(ang) * (len * 0.48) - perpY);
    ctx.lineTo(tipX, tipY);
    ctx.closePath();
    ctx.fill();

    // Pale central midrib highlight
    ctx.strokeStyle = 'rgba(195, 232, 198, 0.32)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();
  }

  const tex = finalizeTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  cache.set('palmetto_fan', tex);
  return tex;
}

// Real Coontie Palm (Zamia integrifolia) glossy dark-green paired oblong cycad leaflets!
export function getCoontieFrondTexture() {
  if (cache.has('coontie_frond')) return cache.get('coontie_frond');
  const w = 256, h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  ctx.strokeStyle = '#2d5c28';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(128, h);
  ctx.lineTo(128, 22);
  ctx.stroke();

  for (let i = 0; i < 18; i++) {
    const t = i / 17;
    const y = h - 54 - t * (h - 86);
    const len = 34 + Math.sin(t * Math.PI) * 76;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(128, y);
      ctx.rotate(side * -0.34);
      ctx.fillStyle = i % 2 === 0 ? '#1d682a' : '#2b8236';
      ctx.beginPath();
      ctx.ellipse(side * len * 0.52, 0, len * 0.52, 9.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(190, 240, 155, 0.28)';
      ctx.fillRect(side > 0 ? 5 : -len + 5, -2, len - 10, 2.2);
      ctx.restore();
    }
  }

  const tex = finalizeTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  cache.set('coontie_frond', tex);
  return tex;
}

// Botanical 512x512 Branch-and-Leaf Sprig Cards (with woody twigs, multi-layer leaf depth & veins!)
export function getFoliageClusterTexture(kind = 'oak') {
  const key = `foliage_cluster_v2_${kind}`;
  if (cache.has(key)) return cache.get(key);

  const w = kind === 'moss' ? 256 : 512;
  const h = 512;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const rand = makeRng(kind.split('').reduce((a, ch) => a * 31 + ch.charCodeAt(0), 917));
  ctx.clearRect(0, 0, w, h);

  if (kind === 'moss') {
    // Wispy, scalloped silvery-sage Spanish Moss (Tillandsia usneoides) curtains
    const cols = ['#8d9c86', '#a4b39c', '#778772', '#b3c0ab'];
    for (let s = 0; s < 40; s++) {
      const sx = w*.5 + (rand()+rand()-1)*108;
      const len = 72 + rand()*384*(1-Math.abs(sx-128)/165);
      ctx.strokeStyle = cols[s % cols.length];
      ctx.lineWidth = 1.4 + rand() * 1.85;
      ctx.beginPath();
      let px = sx;
      ctx.moveTo(px, 0);
      for (let y = 10; y < len; y += 12) {
        px += (sx-px)*.13 + (rand()-.5)*12 + Math.sin(y*.029+s)*2;
        ctx.lineTo(px, y);
        // Tiny wispy curly side tendrils
        if (rand() < 0.55) {
          ctx.moveTo(px, y);
          ctx.lineTo(px + (rand() - 0.5) * 18, y + 8 + rand() * 8);
          ctx.moveTo(px, y);
        }
      }
      ctx.stroke();
    }
    const tex = finalizeTexture(c);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    cache.set(key, tex);
    return tex;
  }

  // Helper: draw fine woody twigs radiating from center-bottom of the sprig card
  function drawTwigs(twigColor, branches = 6) {
    ctx.strokeStyle = twigColor;
    ctx.lineCap = 'round';
    const cx = 256, cy = 278;
    for (let b = 0; b < branches; b++) {
      const ang = (b / branches) * Math.PI * 2 + (rand() - 0.5) * 0.35;
      const len = 135 + rand() * 55;
      ctx.lineWidth = 5.5;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      const mx = cx + Math.cos(ang) * len * 0.55 + (rand() - 0.5) * 26;
      const my = cy + Math.sin(ang) * len * 0.55 + (rand() - 0.5) * 26;
      const ex = cx + Math.cos(ang) * len;
      const ey = cy + Math.sin(ang) * len;
      ctx.quadraticCurveTo(mx, my, ex, ey);
      ctx.stroke();
      // Sub-twigs
      for (const side of [-1, 1]) {
        const subAng = ang + side * (0.45 + rand() * 0.35);
        const subLen = 50 + rand() * 42;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(mx, my);
        ctx.lineTo(mx + Math.cos(subAng) * subLen, my + Math.sin(subAng) * subLen);
        ctx.stroke();
      }
    }
  }

  function drawPointedLeaf(x, y, rx, ry, ang, fill, veinColor) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(ang);
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(-rx, 0);
    ctx.quadraticCurveTo(0, -ry, rx, 0);
    ctx.quadraticCurveTo(0, ry, -rx, 0);
    ctx.closePath();
    ctx.fill();
    if (veinColor) {
      ctx.strokeStyle = veinColor;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-rx * 0.72, 0);
      ctx.lineTo(rx * 0.75, 0);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (kind === 'pine') {
    // South Florida Slash Pine: scaly brown twigs + radiating starburst tufts of long pine needles
    drawTwigs('#4a3528', 7);
    const layers = [
      { count: 16, cols: ['#183a22', '#1f472a'], rMax: 165 },
      { count: 22, cols: ['#245732', '#2d683b', '#33723f'], rMax: 185 },
      { count: 14, cols: ['#3e8044', '#4e8f4b'], rMax: 175 },
    ];
    for (const layer of layers) {
      for (let t = 0; t < layer.count; t++) {
        const a = rand() * Math.PI * 2;
        const r = Math.sqrt(rand()) * layer.rMax;
        const tx = 256 + Math.cos(a) * r;
        const ty = 256 + Math.sin(a) * r;
        const needles = 18;
        for (let n = 0; n < needles; n++) {
          const na = a + (n / needles - 0.5) * 3.8 + (rand() - 0.5) * 0.3;
          const nl = 28 + rand() * 34;
          ctx.strokeStyle = layer.cols[n % layer.cols.length];
          ctx.lineWidth = 2.0 + rand() * 0.8;
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(tx + Math.cos(na) * nl, ty + Math.sin(na) * nl);
          ctx.stroke();
        }
      }
    }
  } else if (kind === 'oak') {
    // Branched sprays of small elliptical leaves. Offset the forks and leave
    // gaps between their tips so overlapping cards don't read as rosettes.
    ctx.lineCap='round';
    function spray(x,y,angle,len,depth) {
      const dx=Math.cos(angle)*len, dy=Math.sin(angle)*len;
      const ex=x+dx, ey=y+dy;
      if(ex<18 || ex>494 || ey<18 || ey>494) return;
      ctx.strokeStyle=depth===0?'#627038':'#50412c';
      ctx.lineWidth=1.6+depth*1.4;
      ctx.beginPath();
      ctx.moveTo(x,y);
      ctx.quadraticCurveTo(x+dx*.45-dy*.075,y+dy*.45+dx*.075,ex,ey);
      ctx.stroke();
      if(depth>0) {
        for(let j=0;j<4;j++) {
          const t=.25+j*.22;
          spray(x+t*dx,y+t*dy,angle+(j%2?1:-1)*(.42+rand()*.99),
            len*(.48+rand()*.32),depth-1);
        }
      }
      const count=depth?4:10;
      for(let k=0;k<count;k++) {
        const t=(k+rand())/count;
        const a=angle+(k%2?1:-1)*(.42+rand()*1.17);
        const r=8+rand()*6;
        const tone=22+rand()*16-depth*4+t*5;
        const px=x+t*dx+Math.cos(a)*r*.8, py=y+t*dy+Math.sin(a)*r*.8;
        ctx.save();
        ctx.translate(px,py);
        ctx.rotate(a);
        ctx.fillStyle='hsl('+(81+rand()*33)+',36%,'+tone+'%)';
        ctx.beginPath();
        ctx.ellipse(0,0,r,r*(.32+rand()*.24),0,0,2*Math.PI);
        ctx.fill();
        ctx.strokeStyle='rgba(209,222,128,.36)';
        ctx.lineWidth=.9;
        ctx.beginPath();
        ctx.moveTo(-r,0);
        ctx.lineTo(r*.7,0);
        ctx.stroke();
        ctx.restore();
      }
    }
    for(let i=0;i<7;i++) spray(262,291,i*2.4+.35*rand(),105+rand()*49,2);
  } else if (kind === 'poinciana') {
    // Royal Poinciana: feathery bipinnate fern-like leaflets + fiery scarlet-orange flamboyán blossoms
    drawTwigs('#5e5347', 6);
    // Layer 1: delicate dark-green feathery bipinnate fern fronds
    for (let f = 0; f < 34; f++) {
      const a = (f / 34) * Math.PI * 2 + (rand() - 0.5) * 0.4;
      const dist = 42 + rand() * 145;
      const fx = 256 + Math.cos(a) * dist;
      const fy = 256 + Math.sin(a) * dist;
      ctx.save();
      ctx.translate(fx, fy);
      ctx.rotate(a);
      ctx.strokeStyle = '#3d692c';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-36, 0);
      ctx.lineTo(36, 0);
      ctx.stroke();
      for (let p = -30; p <= 30; p += 7.5) {
        ctx.fillStyle = p % 15 === 0 ? '#2b6127' : '#3d7d34';
        ctx.fillRect(p - 2.5, -11, 5, 10);
        ctx.fillRect(p - 2.5, 1, 5, 10);
      }
      ctx.restore();
    }
    // Layer 2: rich clusters of 5-petal scarlet, vermilion & flame-orange flamboyán blossoms!
    const bloomCols = ['#c82112', '#e83416', '#ff4d1c', '#ff6e24', '#d92814'];
    for (let b = 0; b < 78; b++) {
      const a = rand() * Math.PI * 2;
      const r = Math.sqrt(rand()) * 188;
      const bx = 256 + Math.cos(a) * r;
      const by = 256 + Math.sin(a) * r;
      const br = 11 + rand() * 11;
      for (let p = 0; p < 5; p++) {
        const pa = (p / 5) * Math.PI * 2 + rand() * 0.3;
        const col = p === 0 && rand() < 0.45 ? '#ffb72b' : bloomCols[(b + p) % bloomCols.length];
        drawPointedLeaf(bx + Math.cos(pa) * br * 0.55, by + Math.sin(pa) * br * 0.55, br * 0.65, br * 0.42, pa, col, null);
      }
      // Bright yellow stamen dot
      ctx.fillStyle = '#ffe066';
      ctx.beginPath();
      ctx.arc(bx, by, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'bougainvillea') {
    // Bougainvillea: dark-green heart leaves + vibrant papery magenta/fuchsia 3-bract clusters & tiny white centers
    drawTwigs('#4b3a2c', 6);
    for (let i = 0; i < 85; i++) {
      const a = rand() * Math.PI * 2;
      const r = Math.sqrt(rand()) * 190;
      drawPointedLeaf(256 + Math.cos(a) * r, 256 + Math.sin(a) * r, 20, 11, a + (rand() - 0.5),
        i % 2 ? '#1e5226' : '#2b6b33', 'rgba(130, 190, 110, 0.25)');
    }
    const bractCols = ['#c91168', '#e61c7e', '#ff3498', '#b50c5c', '#ff5aad'];
    for (let i = 0; i < 95; i++) {
      const a = rand() * Math.PI * 2;
      const r = Math.sqrt(rand()) * 195;
      const bx = 256 + Math.cos(a) * r;
      const by = 256 + Math.sin(a) * r;
      const sz = 14 + rand() * 10;
      for (let p = 0; p < 3; p++) {
        const pa = (p / 3) * Math.PI * 2 + rand() * 0.5;
        drawPointedLeaf(bx + Math.cos(pa) * sz * 0.45, by + Math.sin(pa) * sz * 0.45, sz * 0.72, sz * 0.5, pa,
          bractCols[(i + p) % bractCols.length], null);
      }
      if (i % 3 === 0) {
        ctx.fillStyle = '#fff9e6';
        ctx.beginPath();
        ctx.arc(bx, by, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    // Southern Live Oak & Gumbo-Limbo: layered deep-shadowed -> mid -> sunlit pointed botanical leaves on woody twigs
    const isGumbo = kind === 'gumbo';
    drawTwigs(isGumbo ? '#6e3a24' : '#3a2e24', 7);
    const layers = isGumbo
      ? [
          { n: 65, cols: ['#1f5727', '#26692e'], rx: 24, ry: 12, rMax: 175, vein: null },
          { n: 90, cols: ['#328038', '#3e9241', '#48a147'], rx: 22, ry: 11, rMax: 196, vein: 'rgba(170,225,135,0.22)' },
          { n: 50, cols: ['#5cb34f', '#6ec458'], rx: 19, ry: 9.5, rMax: 185, vein: 'rgba(215,248,175,0.28)' },
        ]
      : [
          { n: 85, cols: ['#1a3c1f', '#214a26', '#26532b'], rx: 20, ry: 10.5, rMax: 178, vein: null },
          { n: 125, cols: ['#2c6030', '#356d37', '#3f793d'], rx: 19, ry: 9.8, rMax: 198, vein: 'rgba(155,198,125,0.22)' },
          { n: 65, cols: ['#4b8744', '#5a964c', '#69a155'], rx: 17, ry: 8.8, rMax: 190, vein: 'rgba(205,235,165,0.25)' },
        ];

    for (const layer of layers) {
      for (let i = 0; i < layer.n; i++) {
        const a = (i * 2.39996) + (rand() - 0.5) * 0.45;
        const r = Math.sqrt(i / layer.n) * layer.rMax * (0.85 + rand() * 0.25);
        const lx = 256 + Math.cos(a) * r;
        const ly = 256 + Math.sin(a) * r;
        const scale = 0.78 + rand() * 0.44;
        drawPointedLeaf(
          lx, ly,
          layer.rx * scale, layer.ry * scale,
          a + (rand() - 0.5) * 1.1,
          layer.cols[i % layer.cols.length],
          layer.vein
        );
      }
    }
  }

  const tex = finalizeTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  cache.set(key, tex);
  return tex;
}
