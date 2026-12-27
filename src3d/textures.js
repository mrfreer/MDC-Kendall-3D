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
  const paving = kind === 'concrete' || kind === 'plaza';
  const variations = Array.from({ length: 16 }, () => 12 * random() - 6);
  for (let y = 0; y < n; y++) {
    const v = y * Math.PI * 2 / n;
    const brush = paving ? (random() - 0.5) * 4 : 0;
    for (let x = 0; x < n; x++) {
      const u = x * Math.PI * 2 / n;
      const patch = Math.sin(3 * u + Math.sin(5 * v)) + Math.cos(4 * v - 2 * u)
        + 0.6 * Math.cos(9 * u + 7 * v) + 0.3 * Math.sin(21 * v - 14 * u);
      let tone = patch * (grass ? 6 : 2) + brush + (random() + random() - 1) * (paving ? 15 : 26);
      if (paving) {
        const edge = Math.min(x % 128, y % 128);
        tone += variations[(y >> 7) * 4 + (x >> 7)];
        if (edge < 2) tone -= kind === 'plaza' ? 73 : 53;
        else if (edge === 2) tone += 15;
        else if (edge < 7) tone -= 5;
        if (random() < 0.008) tone -= random() * 48;
      }
      const i = (y * n + x) * 4;
      pixels.data[i] = base[0] + tone;
      pixels.data[i + 1] = base[1] + tone;
      pixels.data[i + 2] = base[2] + tone * (grass ? 0.6 : 1);
      pixels.data[i + 3] = 255;
    }
  }
  ctx.putImageData(pixels, 0, 0);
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

export const getCampusPaverTexture = () => groundTexture('plaza', [198, 190, 177]);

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

export function getParkingLotTexture(vertical = false) {
  const key = `lot_v2_${vertical ? 'v' : 'h'}`;
  if (cache.has(key)) return cache.get(key);
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#303540';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5000; i++) {
    const x = (i * 61) % 256;
    const y = (i * 113 + (i >> 2) * 23) % 256;
    const l = 42 + (i % 24);
    ctx.fillStyle = `rgb(${l},${l + 2},${l + 6})`;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.strokeStyle = 'rgba(248, 240, 210, 0.82)';
  ctx.lineWidth = 3;
  if (!vertical) {
    ctx.beginPath();
    ctx.moveTo(0, 64); ctx.lineTo(256, 64);
    ctx.moveTo(0, 192); ctx.lineTo(256, 192);
    for (let x = 0; x <= 256; x += 32) {
      ctx.moveTo(x, 10); ctx.lineTo(x, 64);
      ctx.moveTo(x, 192); ctx.lineTo(x, 246);
    }
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(64, 0); ctx.lineTo(64, 256);
    ctx.moveTo(192, 0); ctx.lineTo(192, 256);
    for (let y = 0; y <= 256; y += 32) {
      ctx.moveTo(10, y); ctx.lineTo(64, y);
      ctx.moveTo(192, y); ctx.lineTo(246, y);
    }
    ctx.stroke();
  }
  const tex = finalizeTexture(c, { repeatX: 3, repeatY: 3 });
  cache.set(key, tex);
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

// Cuban Royal Palm concrete-smooth ringed grey trunk bark
export function getPalmTrunkTexture() {
  if (cache.has('palm_trunk')) return cache.get('palm_trunk');
  const c = makeCanvas(128, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#c4bfb6';
  ctx.fillRect(0, 0, 128, 256);
  for (let y = 0; y < 256; y += 14) {
    ctx.fillStyle = 'rgba(72, 68, 62, 0.25)';
    ctx.fillRect(0, y, 128, 2);
    ctx.fillStyle = 'rgba(255, 252, 245, 0.14)';
    ctx.fillRect(0, y + 2, 128, 2);
  }
  for (let i = 0; i < 2500; i++) {
    const x = (i * 43) % 128;
    const y = (i * 97) % 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(90,86,80,0.12)' : 'rgba(240,236,228,0.12)';
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = finalizeTexture(c, { repeatX: 1, repeatY: 3 });
  cache.set('palm_trunk', tex);
  return tex;
}

// Southern Live Oak deeply furrowed dark reddish-brown blocky bark
export function getOakBarkTexture() {
  if (cache.has('oak_bark')) return cache.get('oak_bark');
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#3d3028';
  ctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 8) {
    ctx.fillStyle = x % 16 === 0 ? '#241b16' : '#524237';
    ctx.fillRect(x, 0, 5, 256);
  }
  for (let i = 0; i < 650; i++) {
    const x = (i * 37) % 256;
    const y = (i * 71) % 256;
    ctx.fillStyle = i % 3 === 0 ? '#1b1410' : '#615044';
    ctx.fillRect(x, y, 4 + (i % 5), 14 + (i % 20));
  }
  const tex = finalizeTexture(c, { repeatX: 2, repeatY: 2 });
  cache.set('oak_bark', tex);
  return tex;
}

// South Florida Slash Pine flaky dark-gray & russet-orange plated bark!
export function getSlashPineBarkTexture() {
  if (cache.has('slash_pine_bark')) return cache.get('slash_pine_bark');
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#4e3c34';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 340; i++) {
    const x = (i * 53) % 256;
    const y = (i * 89) % 256;
    const w = 12 + (i % 20);
    const h = 24 + (i % 34);
    const cols = ['#7a482d', '#9e5c35', '#524641', '#3b312d', '#b06a3c'];
    ctx.fillStyle = cols[i % cols.length];
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(25, 18, 15, 0.55)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
  }
  const tex = finalizeTexture(c, { repeatX: 1, repeatY: 3 });
  cache.set('slash_pine_bark', tex);
  return tex;
}

// Gumbo-Limbo ("Tourist Tree") peeling glossy copper-red & bronze papery bark over greenish-tan inner bark!
export function getGumboBarkTexture() {
  if (cache.has('gumbo_bark')) return cache.get('gumbo_bark');
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  // Smooth greenish-tan inner bark showing through!
  ctx.fillStyle = '#8b8362';
  ctx.fillRect(0, 0, 256, 256);
  // Rich peeling copper-red / sunburned cinnamon bark sheets
  for (let i = 0; i < 190; i++) {
    const x = (i * 47) % 256;
    const y = (i * 73) % 256;
    const cols = ['#b84624', '#9e361b', '#c95c30', '#872c18', '#d47142'];
    ctx.fillStyle = cols[i % cols.length];
    ctx.fillRect(x, y, 22 + (i % 36), 12 + (i % 18));
    // Curled pale papery peeling edge
    ctx.fillStyle = 'rgba(245, 205, 170, 0.55)';
    ctx.fillRect(x, y, 22 + (i % 36), 2);
  }
  const tex = finalizeTexture(c, { repeatX: 2, repeatY: 2 });
  cache.set('gumbo_bark', tex);
  return tex;
}

// Real feathery pinnate Cuban Royal Palm Frond (alpha cutout with 44 individual green leaflets!)
export function getPalmFrondTexture() {
  if (cache.has('palm_frond')) return cache.get('palm_frond');
  const c = makeCanvas(256, 512);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 512);

  // Central arching yellow-green rachis spine
  ctx.strokeStyle = '#6da63c';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(128, 512);
  ctx.lineTo(128, 12);
  ctx.stroke();

  // Individual feathery pinnate leaflets radiating outward along both sides!
  for (let i = 0; i < 36; i++) {
    const t = i / 35; // 0 at base -> 1 at tip
    const y = 490 - t * 470;
    const span = Math.sin(Math.pow(t, 0.72) * Math.PI) * 116 + 10;
    const leafW = 7 + (1 - t) * 4;
    for (const side of [-1, 1]) {
      ctx.fillStyle = i % 2 === 0 ? '#2f8a36' : '#3ea342';
      ctx.beginPath();
      ctx.moveTo(128, y);
      ctx.quadraticCurveTo(128 + side * span * 0.55, y - 16, 128 + side * span, y - 24);
      ctx.quadraticCurveTo(128 + side * span * 0.55, y - 6, 128, y + leafW);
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

// Real Palmate Saw Palmetto Fan Leaf (alpha cutout with 20 stiff radiating pointed blades!)
export function getPalmettoFanTexture() {
  if (cache.has('palmetto_fan')) return cache.get('palmetto_fan');
  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  const cx = 128;
  const cy = 205;
  // Saw-toothed petiole stem
  ctx.strokeStyle = '#5c7f5a';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(cx, 256);
  ctx.lineTo(cx, cy);
  ctx.stroke();

  // 19 stiff radiating fan fingers!
  const fingers = 19;
  for (let i = 0; i < fingers; i++) {
    const f = i / (fingers - 1);
    const ang = -Math.PI * 0.96 + f * Math.PI * 0.92;
    const len = 105 + Math.sin(f * Math.PI) * 32;
    const tipX = cx + Math.cos(ang) * len;
    const tipY = cy + Math.sin(ang) * len;
    const perpX = -Math.sin(ang) * 7.5;
    const perpY = Math.cos(ang) * 7.5;

    ctx.fillStyle = i % 2 === 0 ? '#5c9c78' : '#4a8568';
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(ang) * (len * 0.45) + perpX, cy + Math.sin(ang) * (len * 0.45) + perpY);
    ctx.lineTo(tipX, tipY);
    ctx.lineTo(cx + Math.cos(ang) * (len * 0.45) - perpX, cy + Math.sin(ang) * (len * 0.45) - perpY);
    ctx.closePath();
    ctx.fill();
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
  const c = makeCanvas(192, 384);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 192, 384);

  ctx.strokeStyle = '#2d5c28';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(96, 384);
  ctx.lineTo(96, 20);
  ctx.stroke();

  for (let i = 0; i < 16; i++) {
    const t = i / 15;
    const y = 340 - t * 310;
    const len = 28 + Math.sin(t * Math.PI) * 56;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(96, y);
      ctx.rotate(side * -0.32);
      ctx.fillStyle = i % 2 === 0 ? '#1f6e2d' : '#2c8438';
      ctx.beginPath();
      ctx.ellipse(side * len * 0.52, 0, len * 0.52, 7.5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Glossy center highlight
      ctx.fillStyle = 'rgba(180, 235, 150, 0.25)';
      ctx.fillRect(side > 0 ? 4 : -len + 4, -2, len - 8, 2);
      ctx.restore();
    }
  }

  const tex = finalizeTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  cache.set('coontie_frond', tex);
  return tex;
}

// Organic Alpha-Cutout Leafy Canopy Card Texture (Eliminates Smooth Plastic Tree Balls!)
export function getFoliageClusterTexture(kind = 'oak') {
  const key = `foliage_cluster_${kind}`;
  if (cache.has(key)) return cache.get(key);

  const c = makeCanvas(256, 256);
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);

  const palettes = {
    oak: ['#1f4f26', '#2a6932', '#357d3b', '#173d1e', '#438d42'],
    poinciana: ['#e63917', '#ff5722', '#d92814', '#ff7b29', '#3f8c36', '#2e732c'],
    gumbo: ['#2e7d36', '#439944', '#58b04c', '#24662c'],
    pine: ['#1a4d2e', '#24633a', '#2e7844', '#143d24'],
    bougainvillea: ['#e0167b', '#ff2e97', '#c41068', '#ff59ae', '#23632e', '#ffffff'],
    moss: ['#8b9a84', '#a1b09a', '#748570'],
  };
  const cols = palettes[kind] || palettes.oak;

  if (kind === 'moss') {
    // Delicate hanging silvery-green Spanish moss drapes!
    for (let s = 0; s < 14; s++) {
      const sx = 24 + s * 16;
      const len = 120 + ((s * 53) % 125);
      ctx.strokeStyle = cols[s % cols.length];
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      for (let y = 12; y < len; y += 16) {
        ctx.lineTo(sx + Math.sin(y * 0.1 + s) * 7, y);
      }
      ctx.stroke();
    }
  } else {
    const count = kind === 'pine' ? 220 : 185;
    for (let i = 0; i < count; i++) {
      const ang = (i * 2.39996);
      const rad = Math.sqrt(i / count) * 102;
      const x = 128 + Math.cos(ang) * rad;
      const y = 128 + Math.sin(ang) * rad;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.fillStyle = cols[i % cols.length];
      if (kind === 'pine') {
        // Radiating long slash-pine needle tufts!
        ctx.fillRect(-16, -2, 32, 3.5);
        ctx.rotate(0.55);
        ctx.fillRect(-14, -2, 28, 3);
      } else if (kind === 'bougainvillea' && i % 11 === 0) {
        // Tiny iconic white flower center inside magenta bracts!
        ctx.beginPath();
        ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Crisp layered organic leaf / blossom petal
        const rx = kind === 'poinciana' ? 14 : 15;
        const ry = kind === 'poinciana' ? 8 : 10;
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  const tex = finalizeTexture(c);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  cache.set(key, tex);
  return tex;
}

