// 1:1 3D Campus Blueprint for Miami Dade College — Kendall Campus
// Directly ported from src/CampusMap.cpp & src/Types.h with architectural 3D metadata,
// South Florida wildlife habitats, vehicles, and bilingual Miami NPC hangouts.

export const WORLD_W = 2400;
export const WORLD_H = 1920;
// True 1:1 real-world meter calibration against OpenStreetMap WGS84 survey of MDC Kendall (~980m E-W x ~790m N-S)
export const WORLD_SCALE_X = 0.42;  // 2400 -> 1008.0m East-West
export const WORLD_SCALE_Z = 0.465; // 1920 -> 892.8m North-South
export const WORLD_SCALE = 0.44;    // scalar average for legacy radius/width helpers

export function to3D(x2d, y2d, yHeight = 0) {
  return {
    x: (x2d - WORLD_W * 0.5) * WORLD_SCALE_X,
    y: yHeight,
    z: (y2d - WORLD_H * 0.5) * WORLD_SCALE_Z,
  };
}

export function to2D(x3d, z3d) {
  return {
    x: x3d / WORLD_SCALE_X + WORLD_W * 0.5,
    y: z3d / WORLD_SCALE_Z + WORLD_H * 0.5,
  };
}

export function rectTo3D(rect) {
  const cx = rect.x + rect.w * 0.5;
  const cy = rect.y + rect.h * 0.5;
  const p = to3D(cx, cy, 0);
  return {
    x: p.x,
    z: p.z,
    w: rect.w * WORLD_SCALE_X,
    d: rect.h * WORLD_SCALE_Z,
  };
}

function hashU32(x) {
  x = Math.imul(x ^ (x >>> 16), 0x7feb352d) >>> 0;
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b) >>> 0;
  return (x ^ (x >>> 16)) >>> 0;
}

function distPointToSegmentSq(px, py, ax, ay, bx, by) {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby;
  if (lenSq < 1e-5) {
    const dx = px - ax;
    const dy = py - ay;
    return dx * dx + dy * dy;
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / lenSq));
  const projX = ax + t * abx;
  const projY = ay + t * aby;
  const dx = px - projX;
  const dy = py - projY;
  return dx * dx + dy * dy;
}

export const ROADS = [
  // SW 104 Street (South highway)
  { a: [0, 1852], b: [2400, 1852], width: 62, centerLine: true, highway: true },
  // West Perimeter Road / SW 113 Place
  { a: [188, 1852], b: [188, 940], width: 46, centerLine: true },
  { a: [188, 940], b: [265, 760], width: 44, centerLine: true },
  { a: [265, 760], b: [385, 520], width: 44, centerLine: true },
  { a: [385, 520], b: [430, 295], width: 44, centerLine: true },
  { a: [430, 295], b: [520, 206], width: 44, centerLine: true },
  // SW 112 Avenue (To Kendall Drive)
  { a: [795, 0], b: [795, 204], width: 52, centerLine: true },
  { a: [520, 206], b: [640, 125], width: 30, centerLine: false },
  { a: [640, 125], b: [795, 125], width: 30, centerLine: false },
  // North Perimeter Road
  { a: [520, 206], b: [1140, 202], width: 44, centerLine: true },
  { a: [1140, 202], b: [1640, 188], width: 44, centerLine: true },
  { a: [1640, 188], b: [1985, 145], width: 44, centerLine: true },
  { a: [1985, 145], b: [2165, 178], width: 44, centerLine: true },
  { a: [2165, 178], b: [2238, 285], width: 44, centerLine: true },
  // East Perimeter Road
  { a: [2238, 285], b: [2238, 1852], width: 48, centerLine: true },
  { a: [2238, 1082], b: [2400, 1082], width: 46, centerLine: true },
  // Bamboo Drive
  { a: [328, 636], b: [465, 795], width: 40, centerLine: true },
  { a: [465, 795], b: [1035, 795], width: 40, centerLine: true },
  // Poinciana Drive
  { a: [188, 1380], b: [645, 1380], width: 38, centerLine: true },
  // West-Central Interior Drop-off Drive
  { a: [964, 795], b: [964, 1055], width: 26, centerLine: false },
  { a: [952, 1410], b: [952, 1795], width: 32, centerLine: false },
  { a: [952, 1795], b: [1520, 1795], width: 30, centerLine: false },
  // Main Entrance Boulevard
  { a: [1520, 1852], b: [1520, 1525], width: 48, centerLine: true },
  { a: [1520, 1525], b: [1575, 1485], width: 34, centerLine: false },
  // East Interior Campus Drive (cleanly skirts south & east of Building R at real OSM position!)
  { a: [2015, 1795], b: [2015, 1045], width: 38, centerLine: false },
  { a: [2015, 860], b: [2015, 340], width: 38, centerLine: false },
  { a: [2015, 1082], b: [2238, 1082], width: 42, centerLine: true },
  { a: [1768, 1140], b: [2015, 1140], width: 34, centerLine: false },
  { a: [1768, 1140], b: [1768, 1585], width: 34, centerLine: false },
  { a: [1520, 1585], b: [2015, 1585], width: 32, centerLine: false },
  { a: [1520, 1795], b: [2015, 1795], width: 32, centerLine: false },
];

export const ROAD_LABELS = [
  { text: 'SOUTHWEST 104TH ST', pos: [1200, 1852], angleDeg: 0 },
  { text: 'MAIN ENTRANCE', pos: [1520, 1745], angleDeg: 0 },
  { text: 'NORTH PERIMETER RD', pos: [1045, 202], angleDeg: 0 },
  { text: 'SOUTHWEST 112TH AVE', pos: [795, 75], angleDeg: -90 },
  { text: 'WEST PERIMETER RD', pos: [188, 1160], angleDeg: -90 },
  { text: 'SOUTHWEST 113TH PL', pos: [188, 1650], angleDeg: -90 },
  { text: 'EAST PERIMETER RD', pos: [2238, 1480], angleDeg: -90 },
  { text: 'TO SOUTHWEST 107TH', pos: [2320, 1082], angleDeg: 0 },
  { text: 'BAMBOO DRIVE', pos: [755, 795], angleDeg: 0 },
  { text: 'POINCIANA DRIVE', pos: [420, 1380], angleDeg: 0 },
];

export const PARKING_LOTS = [
  { label: 'LOT 5', rect: { x: 345, y: 835, w: 265, h: 165 }, employee: false, vertical: false },
  { label: 'LOT 3', rect: { x: 255, y: 1030, w: 355, h: 315 }, employee: false, vertical: false },
  { label: 'LOT 2', rect: { x: 255, y: 1418, w: 392, h: 385 }, employee: false, vertical: false },
  { label: 'LOT 4', rect: { x: 1245, y: 270, w: 65, h: 415 }, employee: true, vertical: true },
  { label: 'LOT 16', rect: { x: 1615, y: 520, w: 330, h: 82 }, employee: false, vertical: false },
  { label: 'LOT 7', rect: { x: 1995, y: 290, w: 200, h: 310 }, employee: false, vertical: true },
  { label: 'LOT 6', rect: { x: 980, y: 902, w: 56, h: 138 }, employee: true, vertical: true },
  { label: 'LOT 1', rect: { x: 995, y: 1408, w: 118, h: 135 }, employee: true, vertical: false },
  { label: 'LOT 14', rect: { x: 1422, y: 1545, w: 72, h: 195 }, employee: true, vertical: true },
  { label: 'LOT 9', rect: { x: 1795, y: 715, w: 148, h: 155 }, employee: true, vertical: false },
  { label: 'LOT 8', rect: { x: 2015, y: 650, w: 180, h: 220 }, employee: false, vertical: true },
  { label: 'LOT 10', rect: { x: 1795, y: 1175, w: 148, h: 215 }, employee: true, vertical: true },
  { label: 'LOT 11', rect: { x: 1995, y: 1130, w: 200, h: 325 }, employee: false, vertical: true },
  { label: 'LOT 13', rect: { x: 1795, y: 1425, w: 148, h: 130 }, employee: true, vertical: false },
  { label: 'LOT 12', rect: { x: 1995, y: 1505, w: 200, h: 290 }, employee: false, vertical: true },
];

export const PLAZAS = [
  { rect: { x: 1378, y: 1030, w: 236, h: 184 }, label: 'FRED SHAW PLAZA', hero: true },
  { rect: { x: 1234, y: 1230, w: 162, h: 175 }, label: 'STARBUCKS COURTYARD', hero: false },
  { rect: { x: 1320, y: 944, w: 186, h: 82 }, label: 'AQUATIC DECK', hero: false },
  { rect: { x: 1404, y: 1392, w: 248, h: 52 }, label: 'BUILDING 2 BREEZEWAY', hero: false },
];

export const SIDEWALKS = [
  { x: 665, y: 1218, w: 1110, h: 16 },
  { x: 665, y: 1378, w: 1110, h: 32 },
  { x: 680, y: 1044, w: 1275, h: 30 },
  { x: 1025, y: 882, w: 285, h: 28 },
  { x: 836, y: 1044, w: 34, h: 360 },
  { x: 958, y: 1060, w: 34, h: 345 },
  { x: 1138, y: 895, w: 36, h: 520 },
  { x: 1368, y: 930, w: 34, h: 675 },
  { x: 1588, y: 925, w: 34, h: 665 },
  { x: 1742, y: 920, w: 34, h: 520 },
  { x: 1435, y: 670, w: 32, h: 115 },
  { x: 1545, y: 600, w: 30, h: 350 },
  { x: 342, y: 370, w: 75, h: 34 },
  { x: 1140, y: 1592, w: 455, h: 26 },
];

export const ATHLETIC_FIELDS = [
  { kind: 'baseball', rect: { x: 555, y: 335, w: 315, h: 295 }, label: 'Baseball Diamond' },
  { kind: 'soccerGrid', rect: { x: 915, y: 260, w: 315, h: 405 }, label: 'Soccer Fields' },
  { kind: 'soccerStadium', rect: { x: 1328, y: 270, w: 240, h: 390 }, label: 'Soccer Stadium' },
  { kind: 'softball', rect: { x: 1618, y: 295, w: 232, h: 208 }, label: 'Softball Diamond' },
  { kind: 'tennis', rect: { x: 1598, y: 616, w: 326, h: 94 }, label: 'Racquet Sports Complex' },
  { kind: 'tennis', rect: { x: 1598, y: 734, w: 166, h: 82 }, label: '' },
  { kind: 'tennis', rect: { x: 1598, y: 832, w: 166, h: 82 }, label: '' },
];

export const WATER_BODIES = [
  { name: 'Environmental Center Lake', rect: { x: 215, y: 185, w: 112, h: 415 }, isPool: false, isOrganic: true },
  { name: 'West Pond', rect: { x: 112, y: 875, w: 44, h: 255 }, isPool: false, isOrganic: true },
  { name: 'Lotus Pond', rect: { x: 255, y: 965, w: 88, h: 52 }, isPool: false, isOrganic: true },
  { name: 'South-West Lake', rect: { x: 1028, y: 1630, w: 340, h: 118 }, isPool: false, isOrganic: true },
  { name: 'South-East Lake', rect: { x: 1605, y: 1630, w: 315, h: 118 }, isPool: false, isOrganic: true },
  { name: 'Aquatic Center Pool', rect: { x: 1346, y: 964, w: 122, h: 55 }, isPool: true, isOrganic: false },
  { name: 'Aquatic Diving Well', rect: { x: 1396, y: 1024, w: 42, h: 36 }, isPool: true, isOrganic: false },
];

// All 18 MDC Kendall buildings with realistic stories, styles, and Vice-City neon trims
export const BUILDINGS = [
  {
    code: 'NURSERY',
    name: 'Landscape Technology Nursery',
    subtitle: 'Greenhouse & Nursery',
    parts: [{ x: 112, y: 88, w: 128, h: 68 }],
    stories: 1, height: 5.5, style: 'greenhouse',
    wallColor: 0xd9e8e3, roofColor: 0x2c7294, neonColor: 0x4ade80,
    labelPos: [176, 122], hasSkylights: true,
  },
  {
    code: 'MAINT',
    name: 'Motor Pool / Grounds Maintenance',
    subtitle: 'Campus Facilities',
    parts: [{ x: 368, y: 98, w: 162, h: 74 }],
    stories: 1, height: 6.2, style: 'industrial',
    wallColor: 0xd6cfc2, roofColor: 0x3e5c7e, neonColor: 0x38bdf8,
    labelPos: [449, 135],
  },
  {
    code: 'E',
    name: 'Environmental Center',
    subtitle: 'Nature Preserve & Trail',
    parts: [{ x: 256, y: 336, w: 96, h: 104 }],
    stories: 2, height: 8.5, style: 'eco',
    wallColor: 0xe6dcc8, roofColor: 0x167698, neonColor: 0x2dd4bf,
    labelPos: [304, 388], hasSkylights: true,
  },
  {
    code: 'L',
    name: 'Parking Garage L',
    subtitle: 'Student Parking & Facilities',
    parts: [{ x: 697, y: 940, w: 255, h: 158 }],
    stories: 4, height: 15.0, style: 'garage',
    wallColor: 0xcbc7be, roofColor: 0x225694, neonColor: 0x38bdf8,
    labelPos: [824, 1019],
  },
  {
    code: 'M',
    name: 'Building M',
    subtitle: 'The Reporter, Art Gallery & Blackbox',
    parts: [
      { x: 692, y: 1122, w: 66, h: 356 },
      { x: 758, y: 1224, w: 60, h: 124 },
    ],
    stories: 3, height: 13.6, style: 'brutalist',
    wallColor: 0xe7dfd1, roofColor: 0x125ca8, neonColor: 0xf472b6,
    labelPos: [752, 1286], hasSkylights: true,
  },
  {
    code: 'N',
    name: 'Building N — Makerspace',
    subtitle: '3D Printing & Innovation Lab',
    parts: [{ x: 870, y: 1263, w: 94, h: 128 }],
    stories: 2, height: 9.8, style: 'modern',
    wallColor: 0xe5e1d8, roofColor: 0x266aae, neonColor: 0xfb923c,
    labelPos: [917, 1327], hasSkylights: true,
  },
  {
    code: 'K',
    name: 'Conference Center - Fascell',
    subtitle: 'Events & Conferences',
    parts: [{ x: 935, y: 1116, w: 50, h: 116 }],
    stories: 2, height: 9.2, style: 'brutalist',
    wallColor: 0xe8e0d2, roofColor: 0x0e488e, neonColor: 0x38bdf8,
    labelPos: [960, 1174],
  },
  {
    code: '4',
    name: 'Building 4',
    subtitle: 'School for Advanced Studies',
    parts: [{ x: 1021, y: 1104, w: 82, h: 138 }],
    stories: 3, height: 10.2, style: 'brutalist',
    wallColor: 0xe6ddd0, roofColor: 0x125ca8, neonColor: 0x60a5fa,
    labelPos: [1062, 1173],
  },
  {
    code: '5',
    name: 'Building 5 — Public Safety',
    subtitle: 'Room 5118 & Mailroom',
    parts: [{ x: 1004, y: 1275, w: 114, h: 110 }],
    stories: 2, height: 10.0, style: 'brutalist',
    wallColor: 0xe5dcd0, roofColor: 0x0e488e, neonColor: 0xfacc15,
    labelPos: [1061, 1330],
  },
  {
    code: '8',
    name: 'Building 8 — Hernandez Center',
    subtitle: 'Food Court, Bookstore & AI Center',
    parts: [{ x: 1058, y: 938, w: 226, h: 125 }],
    stories: 2, height: 10.6, style: 'modern',
    wallColor: 0xede6da, roofColor: 0x125ca8, neonColor: 0x38bdf8,
    labelPos: [1171, 1000], hasSkylights: true,
  },
  {
    code: 'G',
    name: 'Building G — Gymnasium',
    subtitle: 'Athletics, SharkFit & Aquatic Center',
    parts: [{ x: 1294, y: 794, w: 216, h: 155 }],
    stories: 3, height: 13.0, style: 'gym',
    wallColor: 0xe2dfd7, roofColor: 0x0e488e, neonColor: 0x22d3ee,
    labelPos: [1402, 871], hasSkylights: true,
  },
  {
    code: '6',
    name: 'Building 6',
    subtitle: 'Architecture, Education & McCarthy Hall',
    parts: [{ x: 1179, y: 1079, w: 195, h: 146 }],
    stories: 3, height: 14.0, style: 'brutalist',
    wallColor: 0xe9e0d3, roofColor: 0x125ca8, neonColor: 0x38bdf8,
    labelPos: [1276, 1152], hasSkylights: true,
  },
  {
    code: '100',
    name: 'Building 100 — Starbucks',
    subtitle: 'Student Life (Rm 127) & Coffee',
    parts: [{ x: 1238, y: 1260, w: 92, h: 118 }],
    stories: 2, height: 8.6, style: 'starbucks',
    wallColor: 0xf0e7d8, roofColor: 0x1e5c4a, neonColor: 0x22c55e,
    labelPos: [1284, 1319], hasStarbucks: true,
  },
  {
    code: '3',
    name: 'Building 3 — Science & Math',
    subtitle: 'Science Labs & Mathematics',
    parts: [
      { x: 1175, y: 1446, w: 231, h: 98 },
      { x: 1232, y: 1396, w: 118, h: 196 },
    ],
    stories: 3, height: 15.2, style: 'brutalist',
    wallColor: 0xe6ded2, roofColor: 0x0e488e, neonColor: 0x38bdf8,
    labelPos: [1290, 1494], hasSkylights: true,
  },
  {
    code: '9',
    name: 'Building 9 — Engineering',
    subtitle: 'Technology & Dean of Students',
    parts: [{ x: 1615, y: 940, w: 107, h: 258 }],
    stories: 2, height: 10.0, style: 'modern',
    wallColor: 0xeae4d9, roofColor: 0x125ca8, neonColor: 0x38bdf8,
    labelPos: [1668, 1069], hasSkylights: true,
  },
  {
    code: '2',
    name: 'Building 2 — Learning Commons',
    subtitle: 'Library, Computer Courtyard & ACCESS',
    parts: [{ x: 1402, y: 1207, w: 304, h: 186 }],
    stories: 2, height: 10.2, style: 'modern',
    wallColor: 0xeee6d8, roofColor: 0x0e488e, neonColor: 0xfacc15,
    labelPos: [1554, 1300], hasSkylights: true,
  },
  {
    code: '1',
    name: 'Building 1',
    subtitle: 'College Administrative Offices',
    parts: [{ x: 1604, y: 1428, w: 111, h: 104 }],
    stories: 2, height: 11.0, style: 'brutalist',
    wallColor: 0xebe3d5, roofColor: 0x125ca8, neonColor: 0x60a5fa,
    labelPos: [1659, 1480],
  },
  {
    code: 'R',
    name: 'Building R — Admissions',
    subtitle: 'Registration, Advising & Global Business',
    parts: [
      { x: 1762, y: 912, w: 234, h: 90 },
      { x: 1852, y: 912, w: 86, h: 24 },
    ],
    stories: 5, height: 22.8, style: 'modern',
    wallColor: 0xede7dc, roofColor: 0x0e488e, neonColor: 0x38bdf8,
    labelPos: [1879, 957], hasSkylights: true,
  },
];

// Keep landscaping and wildlife out of the whole footprint, while anchoring the
// regulation 51x34m NCAA arena flush with Building G's south entrance!
const gym = BUILDINGS.find(b => b.code === 'G').parts[0];
const gymFoot = rectTo3D(gym);
export const gymCenter = {
  x: gymFoot.x,
  z: gymFoot.z + gymFoot.d * 0.5 - 17.5,
  w: gymFoot.w,
  d: gymFoot.d,
  fullZ: gymFoot.z,
};
export function inGym(x, z, margin = 0) {
  return Math.abs(x - gymCenter.x) <= 25.5 + margin && Math.abs(z - gymCenter.z) <= 17.7 + margin;
}
function gymWalls() {
  const { x, z } = gymCenter;
  const walls = [];
  function add(cx, cz, w, d) {
    const p = to2D(x + cx - w / 2, z + cz - d / 2);
    walls.push({ ...p, w: w / WORLD_SCALE_X, h: d / WORLD_SCALE_Z, kind: 'building', code: 'G' });
  }
  add(0, -16.8, 51, .4);
  for (const side of [-1, 1]) {
    add(side * 25.3, 0, .4, 34);
    add(side * 14.55, 17.15, 22.1, 1.4);
  }
  // Keep outer north/east/west wings of Building G solid around the regulation arena shell
  const northDepth = Math.max(2, gymFoot.d - 35.5);
  add(0, -(17.2 + northDepth * 0.5), gymFoot.w, northDepth);
  const sideW = Math.max(2, (gymFoot.w - 51.4) * 0.5);
  for (const side of [-1, 1]) {
    add(side * (25.7 + sideW * 0.5), 0, sideW, 35.5);
  }
  return walls;
}

// Build collision rects matching CampusMap.cpp exactly
export const COLLIDERS = (() => {
  const cols = [];
  for (const b of BUILDINGS) {
    if (b.code === 'G') {
      cols.push(...gymWalls());
      continue;
    }
    if (b.code === 'M') {
      // Exact 3D bounds of Building M's recessed warm-terracotta north-central lobby core
      // (matches worldBuilder.js brickLobby & lobbyGlass to the centimeter so players can NEVER
      // clip half-in/half-out of the south lobby doors or west brick wall, while keeping BOTH
      // the shaded west colonnade AND the soaring south piloti undercroft 100% walkable!)
      const mp = rectTo3D(b.parts[0]);
      const mNorthZ = mp.z - mp.d * 0.5;
      const mSouthZ = mp.z + mp.d * 0.5;
      const lobbySouthZ = mSouthZ - 29.5;
      const northCoreD = Math.max(24, lobbySouthZ - (mNorthZ + 0.5));
      const northCoreZ = mNorthZ + 0.5 + northCoreD * 0.5;
      const lobbyW = mp.w - 4.2;
      const lobbyX = mp.x + 1.65;
      const pMin = to2D(lobbyX - lobbyW * 0.5, northCoreZ - northCoreD * 0.5);
      const pMax = to2D(lobbyX + lobbyW * 0.5, northCoreZ + northCoreD * 0.5);
      cols.push({ x: pMin.x, y: pMin.y, w: pMax.x - pMin.x, h: pMax.y - pMin.y, kind: 'building', code: 'M' });
      // Art Gallery east wing stays solid
      if (b.parts[1]) cols.push({ ...b.parts[1], kind: 'building', code: 'M' });
      continue;
    }
    for (const p of b.parts) {
      cols.push({ ...p, kind: 'building', code: b.code });
    }
  }
  for (const w of WATER_BODIES) {
    const r = { ...w.rect, kind: 'water', name: w.name };
    if (w.isOrganic) {
      r.x += 8;
      r.y += 8;
      r.w -= 16;
      r.h -= 16;
    }
    cols.push(r);
  }
  return cols;
})();

export function overlapsAnySolid(x, y, margin = 0) {
  if (x >= gym.x - margin && x <= gym.x + gym.w + margin &&
      y >= gym.y - margin && y <= gym.y + gym.h + margin) return true;
  for (let i = 0; i < COLLIDERS.length; i++) {
    const r = COLLIDERS[i];
    if (x >= r.x - margin && x <= r.x + r.w + margin && y >= r.y - margin && y <= r.y + r.h + margin) {
      return true;
    }
  }
  return false;
}

// Full obstacle check including buildings, water, AND all dynamic 3D architectural walls, planters, columns, benches & event props!
export function overlapsAnyObstacle2D(x, y, margin = 0) {
  if (overlapsAnySolid(x, y, margin)) return true;
  for (let i = 0; i < DYNAMIC_RECT_COLLIDERS.length; i++) {
    const r = DYNAMIC_RECT_COLLIDERS[i];
    if (x >= r.x - margin && x <= r.x + r.w + margin && y >= r.y - margin && y <= r.y + r.h + margin) return true;
  }
  for (let i = 0; i < EVENT_RECT_COLLIDERS.length; i++) {
    const r = EVENT_RECT_COLLIDERS[i];
    if (x >= r.x - margin && x <= r.x + r.w + margin && y >= r.y - margin && y <= r.y + r.h + margin) return true;
  }
  for (let i = 0; i < DYNAMIC_CIRCLE_COLLIDERS.length; i++) {
    const c = DYNAMIC_CIRCLE_COLLIDERS[i];
    const minD = c.r + margin;
    const dx = x - c.x, dy = y - c.y;
    if (dx * dx + dy * dy < minD * minD) return true;
  }
  for (let i = 0; i < EVENT_CIRCLE_COLLIDERS.length; i++) {
    const c = EVENT_CIRCLE_COLLIDERS[i];
    const minD = c.r + margin;
    const dx = x - c.x, dy = y - c.y;
    if (dx * dx + dy * dy < minD * minD) return true;
  }
  return false;
}

export const DYNAMIC_RECT_COLLIDERS = [];
export const DYNAMIC_CIRCLE_COLLIDERS = [];
export const DYNAMIC_SLAB_COLLIDERS = [];
export const EVENT_RECT_COLLIDERS = [];
export const EVENT_CIRCLE_COLLIDERS = [];
export const EVENT_SLAB_COLLIDERS = [];

export const PLAYER_HEAD_HEIGHT = 1.82;

export function clearDynamicColliders() {
  DYNAMIC_RECT_COLLIDERS.length = 0;
  DYNAMIC_CIRCLE_COLLIDERS.length = 0;
  DYNAMIC_SLAB_COLLIDERS.length = 0;
}

export function clearEventColliders() {
  EVENT_RECT_COLLIDERS.length = 0;
  EVENT_CIRCLE_COLLIDERS.length = 0;
  EVENT_SLAB_COLLIDERS.length = 0;
}

// Register a true 3D elevated slab / ceiling / skybridge / overhang in world meters:
// - Blocks upward head travel & jumping from underneath (bottomY)
// - Blocks sideways head/body clipping into the slab band [bottomY, topY]
// - Supports walking on top when walkableTop=true without blocking walking underneath!
export function registerSlab3D(x3d, z3d, w3d, d3d, bottomY, topY, rotY = 0, walkableTop = false) {
  DYNAMIC_SLAB_COLLIDERS.push({
    x: x3d, z: z3d, hw: w3d * 0.5, hd: d3d * 0.5,
    bottomY, topY,
    cos: Math.cos(-rotY), sin: Math.sin(-rotY),
    walkableTop,
  });
}

export function registerEventSlab3D(x3d, z3d, w3d, d3d, bottomY, topY, rotY = 0, walkableTop = false) {
  EVENT_SLAB_COLLIDERS.push({
    x: x3d, z: z3d, hw: w3d * 0.5, hd: d3d * 0.5,
    bottomY, topY,
    cos: Math.cos(-rotY), sin: Math.sin(-rotY),
    walkableTop,
  });
}

// Register a solid axis-aligned 3D prop box (x, z center; w, d size in meters; optional topY for jumpable platforms!)
export function registerPropBox3D(x3d, z3d, w3d, d3d, topY = Infinity) {
  const cx = x3d / WORLD_SCALE_X + WORLD_W * 0.5;
  const cy = z3d / WORLD_SCALE_Z + WORLD_H * 0.5;
  const w = w3d / WORLD_SCALE_X;
  const h = d3d / WORLD_SCALE_Z;
  DYNAMIC_RECT_COLLIDERS.push({ x: cx - w * 0.5, y: cy - h * 0.5, w, h, topY });
}

// Register a solid circular 3D prop (fountain, tree trunk, lamp pole, patio table; optional topY for jumpable rims!)
export function registerPropCircle3D(x3d, z3d, radius3d, topY = Infinity) {
  const cx = x3d / WORLD_SCALE_X + WORLD_W * 0.5;
  const cy = z3d / WORLD_SCALE_Z + WORLD_H * 0.5;
  DYNAMIC_CIRCLE_COLLIDERS.push({ x: cx, y: cy, r: radius3d / WORLD_SCALE, topY });
}

export function registerEventBox3D(x3d, z3d, w3d, d3d, topY = Infinity) {
  const cx = x3d / WORLD_SCALE_X + WORLD_W * 0.5;
  const cy = z3d / WORLD_SCALE_Z + WORLD_H * 0.5;
  const w = w3d / WORLD_SCALE_X;
  const h = d3d / WORLD_SCALE_Z;
  EVENT_RECT_COLLIDERS.push({ x: cx - w * 0.5, y: cy - h * 0.5, w, h, topY });
}

export function registerEventCircle3D(x3d, z3d, radius3d, topY = Infinity) {
  const cx = x3d / WORLD_SCALE_X + WORLD_W * 0.5;
  const cy = z3d / WORLD_SCALE_Z + WORLD_H * 0.5;
  EVENT_CIRCLE_COLLIDERS.push({ x: cx, y: cy, r: radius3d / WORLD_SCALE, topY });
}

// Exact visual ground surface height (matches worldBuilder.js plaza/sidewalk slabs so sneakers NEVER sink!)
export function getBaseGroundHeight2D(x, y) {
  // Teleports and resets within the regulation gym arena must land on the hardwood court.
  const p3 = to3D(x, y, 0);
  if (inGym(p3.x, p3.z, -0.5)) return .915;
  for (let i = 0; i < PLAZAS.length; i++) {
    const r = PLAZAS[i].rect;
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return 0.14;
  }
  for (let i = 0; i < SIDEWALKS.length; i++) {
    const s = SIDEWALKS[i];
    if (x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h) return 0.10;
  }
  return 0.05;
}

// Highest walkable platform surface directly beneath (x, y) reachable from currentFeetY
export function getSupportHeight2D(x, y, radius = 2.2, currentFeetY = 0) {
  let maxTop = getBaseGroundHeight2D(x, y);
  const stepReach = currentFeetY + 0.44;

  const checkRects = (list) => {
    for (let i = 0; i < list.length; i++) {
      const r = list[i];
      if (!Number.isFinite(r.topY) || r.topY <= maxTop || r.topY > stepReach) continue;
      const cx = Math.max(r.x, Math.min(r.x + r.w, x));
      const cy = Math.max(r.y, Math.min(r.y + r.h, y));
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= (radius * 0.72) * (radius * 0.72)) {
        maxTop = r.topY;
      }
    }
  };
  const checkCircles = (list) => {
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      if (!Number.isFinite(c.topY) || c.topY <= maxTop || c.topY > stepReach) continue;
      const dx = x - c.x;
      const dy = y - c.y;
      const reach = c.r + radius * 0.55;
      if (dx * dx + dy * dy <= reach * reach) {
        maxTop = c.topY;
      }
    }
  };

  checkRects(DYNAMIC_RECT_COLLIDERS);
  checkRects(EVENT_RECT_COLLIDERS);
  checkCircles(DYNAMIC_CIRCLE_COLLIDERS);
  checkCircles(EVENT_CIRCLE_COLLIDERS);

  // Also check elevated 3D walkable slabs (2nd-floor skybridges, sloped ramps, platforms!)
  const p3 = to3D(x, y, 0);
  const rMeters = radius * WORLD_SCALE * 0.65;
  const checkSlabs = (list) => {
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      if (!s.walkableTop || s.topY <= maxTop || s.topY > stepReach) continue;
      const rx = p3.x - s.x;
      const rz = p3.z - s.z;
      const lx = rx * s.cos - rz * s.sin;
      const lz = rx * s.sin + rz * s.cos;
      if (Math.abs(lx) <= s.hw + rMeters && Math.abs(lz) <= s.hd + rMeters) {
        maxTop = s.topY;
      }
    }
  };
  checkSlabs(DYNAMIC_SLAB_COLLIDERS);
  checkSlabs(EVENT_SLAB_COLLIDERS);
  return maxTop;
}

// Lowest overhead solid ceiling / soffit / lintel directly above (x, y) whose underside is above currentFeetY
export function getCeilingHeight2D(x, y, radius = 1.5, currentFeetY = 0) {
  let minCeil = Infinity;
  const p3 = to3D(x, y, 0);
  const rMeters = radius * WORLD_SCALE * 0.55;
  const checkSlabs = (list) => {
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      if (s.bottomY <= currentFeetY + 0.35 || s.bottomY >= minCeil) continue;
      const rx = p3.x - s.x;
      const rz = p3.z - s.z;
      const lx = rx * s.cos - rz * s.sin;
      const lz = rx * s.sin + rz * s.cos;
      if (Math.abs(lx) <= s.hw + rMeters && Math.abs(lz) <= s.hd + rMeters) {
        minCeil = s.bottomY;
      }
    }
  };
  checkSlabs(DYNAMIC_SLAB_COLLIDERS);
  checkSlabs(EVENT_SLAB_COLLIDERS);
  return minCeil;
}

// Clip a 3D camera ray (from player focus to desired camera XZ) against solid building walls
// so the 3rd-person camera NEVER clips inside a building when standing beside a wall!
export function clipCameraRayXZ(fromX, fromZ, toX, toZ, pad2D = 5) {
  const a = to2D(fromX, fromZ);
  const b = to2D(toX, toZ);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  let bestT = 1.0;

  const testRect = (r) => {
    const minX = r.x - pad2D;
    const maxX = r.x + r.w + pad2D;
    const minY = r.y - pad2D;
    const maxY = r.y + r.h + pad2D;
    let tmin = 0.0;
    let tmax = bestT;

    if (Math.abs(dx) < 1e-6) {
      if (a.x < minX || a.x > maxX) return;
    } else {
      let t1 = (minX - a.x) / dx;
      let t2 = (maxX - a.x) / dx;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return;
    }

    if (Math.abs(dy) < 1e-6) {
      if (a.y < minY || a.y > maxY) return;
    } else {
      let t1 = (minY - a.y) / dy;
      let t2 = (maxY - a.y) / dy;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return;
    }

    if (tmin > 0 && tmin < bestT) {
      bestT = tmin;
    } else if (tmin === 0 && tmax > 0) {
      // Player stands within pad2D of a wall: block the ray if it heads toward the building face
      const cx = Math.max(r.x, Math.min(r.x + r.w, a.x));
      const cy = Math.max(r.y, Math.min(r.y + r.h, a.y));
      if ((cx - a.x) * dx + (cy - a.y) * dy > 0) {
        bestT = 0;
      }
    }
  };

  for (let i = 0; i < COLLIDERS.length; i++) {
    if (COLLIDERS[i].kind === 'building') testRect(COLLIDERS[i]);
  }
  for (let i = 0; i < EVENT_RECT_COLLIDERS.length; i++) {
    testRect(EVENT_RECT_COLLIDERS[i]);
  }

  const hit = bestT < 1.0;
  const safeT = Math.max(0.06, bestT - 0.03);
  return {
    x: fromX + (toX - fromX) * (hit ? safeT : 1.0),
    z: fromZ + (toZ - fromZ) * (hit ? safeT : 1.0),
    hit,
  };
}

function pushOutOfRect2D(px, py, radius, r) {
  const cx = Math.max(r.x, Math.min(r.x + r.w, px));
  const cy = Math.max(r.y, Math.min(r.y + r.h, py));
  const dx = px - cx;
  const dy = py - cy;
  const distSq = dx * dx + dy * dy;
  if (distSq < radius * radius) {
    if (distSq > 1e-5) {
      const dist = Math.sqrt(distSq);
      const push = radius - dist;
      return [px + (dx / dist) * push, py + (dy / dist) * push];
    }
    const left = px - r.x;
    const right = r.x + r.w - px;
    const top = py - r.y;
    const bottom = r.y + r.h - py;
    const m = Math.min(left, right, top, bottom);
    if (m === left) return [r.x - radius, py];
    if (m === right) return [r.x + r.w + radius, py];
    if (m === top) return [px, r.y - radius];
    return [px, r.y + r.h + radius];
  }
  return [px, py];
}

export function resolveMovement2D(x, y, radius = 14, feetY = 0, allowClimb = true) {
  let px = Math.max(radius + 24, Math.min(WORLD_W - radius - 24, x));
  let py = Math.max(radius + 24, Math.min(WORLD_H - radius - 24, y));
  const climbClear = allowClimb ? feetY + 0.38 : -1;

  for (let iter = 0; iter < 3; iter++) {
    // 1. Buildings & Water Bodies (always full-height solid)
    for (let i = 0; i < COLLIDERS.length; i++) {
      [px, py] = pushOutOfRect2D(px, py, radius, COLLIDERS[i]);
    }
    // 2. Solid 3D Props (Planters, Benches, Cars, Bleachers — jumpable when topY is finite!)
    for (let i = 0; i < DYNAMIC_RECT_COLLIDERS.length; i++) {
      const r = DYNAMIC_RECT_COLLIDERS[i];
      if (allowClimb && Number.isFinite(r.topY) && climbClear >= r.topY) continue;
      [px, py] = pushOutOfRect2D(px, py, radius, r);
    }
    // 2b. Solid Dynamic Event Structures (Stage deck jumpable; tall backdrops stay solid!)
    for (let i = 0; i < EVENT_RECT_COLLIDERS.length; i++) {
      const r = EVENT_RECT_COLLIDERS[i];
      if (allowClimb && Number.isFinite(r.topY) && climbClear >= r.topY) continue;
      [px, py] = pushOutOfRect2D(px, py, radius, r);
    }
    // 3. Solid Circular 3D Props (Fountain rim jumpable; tree trunks & poles stay full-height!)
    for (let i = 0; i < DYNAMIC_CIRCLE_COLLIDERS.length; i++) {
      const c = DYNAMIC_CIRCLE_COLLIDERS[i];
      if (allowClimb && Number.isFinite(c.topY) && climbClear >= c.topY) continue;
      const dx = px - c.x;
      const dy = py - c.y;
      const minDist = radius + c.r;
      const dSq = dx * dx + dy * dy;
      if (dSq < minDist * minDist) {
        if (dSq > 1e-5) {
          const dist = Math.sqrt(dSq);
          const push = minDist - dist;
          px += (dx / dist) * push;
          py += (dy / dist) * push;
        } else {
          px += minDist;
        }
      }
    }
    // 3b. Solid Circular Event Props
    for (let i = 0; i < EVENT_CIRCLE_COLLIDERS.length; i++) {
      const c = EVENT_CIRCLE_COLLIDERS[i];
      if (allowClimb && Number.isFinite(c.topY) && climbClear >= c.topY) continue;
      const dx = px - c.x;
      const dy = py - c.y;
      const minDist = radius + c.r;
      const dSq = dx * dx + dy * dy;
      if (dSq < minDist * minDist) {
        if (dSq > 1e-5) {
          const dist = Math.sqrt(dSq);
          const push = minDist - dist;
          px += (dx / dist) * push;
          py += (dy / dist) * push;
        } else {
          px += minDist;
        }
      }
    }
    // 4. Elevated 3D Slabs & Parapets (blocks sideways head/body clipping into any slab band [bottomY, topY]!)
    const bodyTop = feetY + PLAYER_HEAD_HEIGHT;
    const bodyBot = allowClimb ? feetY + 0.42 : feetY + 0.1;
    const rMeters = radius * WORLD_SCALE;
    const pushSlabs = (list) => {
      for (let i = 0; i < list.length; i++) {
        const s = list[i];
        // Pass freely completely underneath (head clears bottomY) OR cleanly on top of walkable slab
        if (bodyTop <= s.bottomY + 0.04) continue;
        if (s.walkableTop && bodyBot >= s.topY - 0.05) continue;
        if (!s.walkableTop && feetY >= s.topY) continue;
        const wx = (px - WORLD_W * 0.5) * WORLD_SCALE_X;
        const wz = (py - WORLD_H * 0.5) * WORLD_SCALE_Z;
        const rx = wx - s.x;
        const rz = wz - s.z;
        const lx = rx * s.cos - rz * s.sin;
        const lz = rx * s.sin + rz * s.cos;
        const ox = s.hw + rMeters - Math.abs(lx);
        const oz = s.hd + rMeters - Math.abs(lz);
        if (ox > 0 && oz > 0) {
          let dlx = 0, dlz = 0;
          if (ox < oz) dlx = (lx >= 0 ? 1 : -1) * ox;
          else dlz = (lz >= 0 ? 1 : -1) * oz;
          // Rotate local push back to world XZ (inverse of -rotY is +rotY)
          const dwx = dlx * s.cos + dlz * s.sin;
          const dwz = -dlx * s.sin + dlz * s.cos;
          px += dwx / WORLD_SCALE_X;
          py += dwz / WORLD_SCALE_Z;
        }
      }
    };
    pushSlabs(DYNAMIC_SLAB_COLLIDERS);
    pushSlabs(EVENT_SLAB_COLLIDERS);
  }
  px = Math.max(radius + 24, Math.min(WORLD_W - radius - 24, px));
  py = Math.max(radius + 24, Math.min(WORLD_H - radius - 24, py));
  return { x: px, y: py };
}

export function isPavedSurface(x, y) {
  const p = to3D(x, y);
  if (inGym(p.x, p.z, 2)) return 'concrete';
  for (const p of PLAZAS) {
    if (x >= p.rect.x && x <= p.rect.x + p.rect.w && y >= p.rect.y && y <= p.rect.y + p.rect.h) return 'plaza';
  }
  for (const s of SIDEWALKS) {
    if (x >= s.x && x <= s.x + s.w && y >= s.y && y <= s.y + s.h) return 'concrete';
  }
  for (const l of PARKING_LOTS) {
    if (x >= l.rect.x && x <= l.rect.x + l.rect.w && y >= l.rect.y && y <= l.rect.y + l.rect.h) return 'asphalt';
  }
  for (const seg of ROADS) {
    const hw = seg.width * 0.5 + 6;
    if (distPointToSegmentSq(x, y, seg.a[0], seg.a[1], seg.b[0], seg.b[1]) <= hw * hw) return 'asphalt';
  }
  return 'grass';
}

export function describeLocation(x, y) {
  const pos = to3D(x, y);
  if (inGym(pos.x, pos.z)) return 'GIBSON CENTER • GYMNASIUM';
  for (const p of PLAZAS) {
    if (p.label && x >= p.rect.x && x <= p.rect.x + p.rect.w && y >= p.rect.y && y <= p.rect.y + p.rect.h) {
      return p.label;
    }
  }
  for (const f of ATHLETIC_FIELDS) {
    if (f.label && x >= f.rect.x && x <= f.rect.x + f.rect.w && y >= f.rect.y && y <= f.rect.y + f.rect.h) {
      return f.label.toUpperCase();
    }
  }
  for (const l of PARKING_LOTS) {
    if (x >= l.rect.x && x <= l.rect.x + l.rect.w && y >= l.rect.y && y <= l.rect.y + l.rect.h) {
      return `PARKING ${l.label}`;
    }
  }
  let bestDistSq = 185 * 185;
  let nearest = 'MDC KENDALL CAMPUS';
  for (const b of BUILDINGS) {
    const dx = x - b.labelPos[0];
    const dy = y - b.labelPos[1];
    const dSq = dx * dx + dy * dy;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      nearest = `NEAR ${b.name.toUpperCase()}`;
    }
  }
  return nearest;
}

// Generate all campus trees faithfully from CampusMap.cpp
export const TREES = (() => {
  const list = [];
  let seedCounter = 101;
  const addTree = (x, y, radius, kind) => {
    if (x < 45 || x > WORLD_W - 45 || y < 45 || y > WORLD_H - 95) return;
    if (overlapsAnySolid(x, y, 14)) return;
    for (const seg of ROADS) {
      const hw = seg.width * 0.5 + 14;
      if (distPointToSegmentSq(x, y, seg.a[0], seg.a[1], seg.b[0], seg.b[1]) < hw * hw) return;
    }
    for (const lot of PARKING_LOTS) {
      if (x >= lot.rect.x && x <= lot.rect.x + lot.rect.w && y >= lot.rect.y && y <= lot.rect.y + lot.rect.h) return;
    }
    for (const f of ATHLETIC_FIELDS) {
      if (x >= f.rect.x && x <= f.rect.x + f.rect.w && y >= f.rect.y && y <= f.rect.y + f.rect.h) return;
    }
    // Keep Building 8 North Hernandez Center sidewalk, yellow curb & Bamboo Drive asphalt lane clear of stray trees
    if (x >= 1024 && x <= 1278 && y >= 818 && y <= 914) return;
    const h = hashU32(seedCounter++);
    list.push({
      x,
      y,
      radius,
      kind,
      phase: (h % 628) * 0.01,
      seed: h,
    });
  };

  // 1. Environmental Center Preserve
  const preserveTrees = [
    [148, 225], [165, 290], [142, 355], [172, 425], [146, 495],
    [170, 565], [135, 625], [195, 645], [255, 650], [315, 625],
    [102, 685], [162, 700], [215, 712], [92, 752], [142, 770],
    [360, 235], [382, 285], [366, 465], [342, 535], [310, 145],
    [255, 130], [195, 158], [118, 210], [100, 440], [96, 540],
  ];
  preserveTrees.forEach(([x, y], i) => {
    const k = i % 5 === 0 ? 'pine' : i % 7 === 0 ? 'palm' : 'oak';
    addTree(x, y, 24 + (i % 4) * 5, k);
  });

  // 2. North Perimeter belt
  for (let x = 510; x <= 2120; x += 62) {
    if (x > 740 && x < 850) continue;
    const h = hashU32(seedCounter++);
    const yNorth = x < 1600 ? 132 : x < 1980 ? 96 : 112;
    const jitterY = (h % 28) - 14;
    const k = h % 6 === 0 ? 'poinciana' : h % 4 === 0 ? 'palm' : 'oak';
    addTree(x, yNorth + jitterY, 22 + (h % 9), k);
    if (h % 2 === 0) {
      const ySouth = x < 1550 ? 242 : 228;
      addTree(x + 18, ySouth + (h % 12), 20 + (h % 7), h % 3 === 0 ? 'palm' : 'oak');
    }
  }

  // 3. Northeast grove
  const neGrove = [
    [1888, 242], [1938, 264], [1905, 310], [1915, 375], [1900, 440],
    [1940, 495], [2120, 228], [2180, 245], [2055, 225], [1845, 228],
    [1765, 232], [1675, 238], [1595, 248], [1525, 242], [2295, 260],
  ];
  neGrove.forEach(([x, y], i) => {
    addTree(x, y, 23 + (i % 4) * 4, i % 5 === 0 ? 'poinciana' : 'oak');
  });

  // 4. Palm boulevards along East Perimeter & SW 104 St
  for (let y = 320; y <= 1780; y += 92) {
    if (y > 1030 && y < 1140) continue;
    addTree(2305, y, 22, Math.floor(y) % 184 === 0 ? 'palm' : 'oak');
  }
  for (let x = 260; x <= 2160; x += 115) {
    if (x > 1445 && x < 1600) continue;
    addTree(x, 1796, 19, 'palm');
  }

  // 5. Royal Palms & Poincianas framing Main Entrance & South Lakes
  const southLakeTrees = [
    [1468, 1762], [1572, 1762], [1468, 1680], [1572, 1680],
    [1005, 1680], [1005, 1748], [1120, 1770], [1245, 1770],
    [1385, 1720], [1392, 1635], [1650, 1770], [1790, 1770],
    [1925, 1735], [1930, 1645], [1122, 1595], [1425, 1516],
  ];
  southLakeTrees.forEach(([x, y], i) => {
    const k = i < 4 ? 'palm' : i % 4 === 0 ? 'poinciana' : 'oak';
    addTree(x, y, 21 + (i % 3) * 4, k);
  });

  // 6. Signature Royal Palms & Poincianas in Central Campus
  const campusAccentTrees = [
    [1418, 1054], [1582, 1054], [1418, 1212], [1582, 1212],
    [515, 748], [615, 748], [715, 748], [815, 748], [915, 748],
    [535, 845], [645, 845],
    [888, 1110], [925, 1152], [888, 1185],
    [1015, 1072], [1218, 1068], [1260, 1052],
    [1085, 855], [1185, 855], [1272, 855],
    [515, 420], [515, 520], [515, 620],
    [595, 685], [715, 685], [835, 685],
    [910, 710], [1030, 710], [1160, 710], [1280, 710],
    [1562, 815], [1562, 912], [1758, 868], [1758, 965],
    [1955, 865], [1762, 1410], [1962, 1475],
    [642, 1065], [642, 1165], [642, 1275], [642, 1345],
    [118, 1265], [118, 1455], [118, 1655],
  ];
  campusAccentTrees.forEach(([x, y], i) => {
    let k = 'palm';
    if (i >= 11 && i % 3 === 1) k = 'oak';
    if (i === 13 || i === 25 || i === 33 || i === 39) k = 'poinciana';
    addTree(x, y, 20 + (i % 4) * 3, k);
  });

  // Fred Shaw Plaza palm rows, shade trees, Pine Rockland Slash Pines & Building M Live Oaks — anchored dynamically in true 1:1 metres!
  const pl = rectTo3D(PLAZAS[0].rect);
  const b9 = rectTo3D(BUILDINGS.find((b) => b.code === '9').parts[0]);
  const bR = rectTo3D(BUILDINGS.find((b) => b.code === 'R').parts[0]);
  const bM = rectTo3D(BUILDINGS.find((b) => b.code === 'M').parts[0]);
  const bG = rectTo3D(BUILDINGS.find((b) => b.code === 'G').parts[0]);
  const b6 = rectTo3D(BUILDINGS.find((b) => b.code === '6').parts[0]);
  const islCx = pl.x - 10, islCz = pl.z - 4;
  [
    // Fred Shaw Plaza low planter oaks & palms (matching kendallQuad.js planter seats!)
    [pl.x - 14, pl.z - 26, 'oak', 30], [pl.x + 8, pl.z - 30, 'oak', 28], [pl.x + 24, pl.z - 26, 'palm', 21],
    [pl.x + 36, pl.z - 12, 'oak', 29], [pl.x + 36, pl.z + 14, 'oak', 30], [pl.x + 12, pl.z + 32, 'palm', 19],
    // 6 Royal Palms inside the Fred Shaw Plaza Hammock Island (matches kendallQuad.js islandPalms!)
    [islCx - 4, islCz - 3.5, 'palm', 20], [islCx, islCz - 3.5, 'palm', 21], [islCx + 4, islCz - 3.5, 'palm', 19],
    [islCx - 4, islCz + 3.5, 'palm', 22], [islCx, islCz + 3.5, 'palm', 20], [islCx + 4, islCz + 3.5, 'palm', 20],
    // Talking Place flanking palms (east of Building 6)
    [b6.x + b6.w * 0.5 + 9, b6.z - 8, 'palm', 18], [b6.x + b6.w * 0.5 + 9, b6.z + 8, 'palm', 19],
    // Palm row alongside the Gibson Center east pool approach
    [bG.x + 36, bG.z + bG.d * 0.5 + 8, 'palm', 18], [bG.x + 36, bG.z + bG.d * 0.5 + 18, 'palm', 21], [bG.x + 36, bG.z + bG.d * 0.5 + 28, 'palm', 19],
    // Native South Florida Slash Pines (tall + young saplings) framing the Pine Rockland Walk between Bldg 9 & Bldg R!
    [b9.x + b9.w * 0.5 + 12, bR.z + 24, 'pine', 22], [b9.x + b9.w * 0.5 + 22, bR.z + 18, 'pine', 20],
    [b9.x + b9.w * 0.5 + 32, bR.z + 14, 'pine', 23], [b9.x + b9.w * 0.5 + 42, bR.z + 19, 'pine', 19],
    [b9.x + b9.w * 0.5 + 15, bR.z + 40, 'pine', 21], [b9.x + b9.w * 0.5 + 26, bR.z + 44, 'pine', 23],
    [b9.x + b9.w * 0.5 + 37, bR.z + 38, 'pine', 20], [b9.x + b9.w * 0.5 + 48, bR.z + 34, 'pine', 22],
    [b9.x + b9.w * 0.5 + 10, bR.z + 56, 'pine', 20], [b9.x + b9.w * 0.5 + 22, bR.z + 60, 'pine', 22],
    [b9.x + b9.w * 0.5 + 34, bR.z + 52, 'pine', 19], [b9.x + b9.w * 0.5 + 44, bR.z + 48, 'pine', 21],
    [b9.x + b9.w * 0.5 + 14, bR.z + 32, 'pine', 14], [b9.x + b9.w * 0.5 + 24, bR.z + 26, 'pine', 15],
    [b9.x + b9.w * 0.5 + 35, bR.z + 22, 'pine', 13], [b9.x + b9.w * 0.5 + 46, bR.z + 25, 'pine', 14],
    // Stately South Florida Live Oaks framing Building M's west drive & south-east lawn!
    [bM.x - bM.w * 0.5 - 16, bM.z + bM.d * 0.5 - 14, 'oak', 25],
    [bM.x - bM.w * 0.5 - 18, bM.z + 10, 'oak', 27],
    [bM.x - bM.w * 0.5 - 18, bM.z - 22, 'oak', 25],
    [bM.x + bM.w * 0.5 + 14, bM.z + bM.d * 0.5 + 6, 'oak', 26],
    [bM.x + bM.w * 0.5 + 24, bM.z + bM.d * 0.5 + 2, 'oak', 28],
    [bM.x + bM.w * 0.5 + 18, bM.z + bM.d * 0.5 - 10, 'oak', 24],
    [bM.x + bM.w * 0.5 + 30, bM.z + bM.d * 0.5 + 14, 'oak', 26],
  ].forEach(([x, z, kind, radius]) => {
    const point = to2D(x, z);
    addTree(point.x, point.y, radius, kind);
  });
  return list;
})();

export const PICKUPS = [
  { pos: [1500, 1132], kind: 'cafecito', label: 'Fred Shaw Cafecito' },
  { pos: [770, 795], kind: 'cafecito', label: 'Bamboo Dr Colada' },
  { pos: [972, 1235], kind: 'cafecito', label: 'Bldg N Cafecito' },
  { pos: [1158, 1234], kind: 'cafecito', label: 'Bldg 100 Cortadito' },
  { pos: [1384, 1388], kind: 'water', label: 'Shark Water' },
  { pos: [1286, 892], kind: 'water', label: 'Gym Hydration' },
  { pos: [1560, 710], kind: 'water', label: 'Stadium Water' },
  { pos: [1756, 1082], kind: 'cafecito', label: 'Bldg R Colada' },
  { pos: [635, 1520], kind: 'cafecito', label: 'Lot 2 Cafecito' },
  { pos: [430, 560], kind: 'water', label: 'Preserve Water' },
  { pos: [1090, 675], kind: 'water', label: 'Soccer Field Water' },
  { pos: [1545, 1580], kind: 'cafecito', label: 'Main Entrance Colada' },
];

export const CHARACTERS = [
  {
    id: 0,
    name: 'Mateo Morales',
    nickname: '"Cafecito"',
    major: 'Computer Science & Engineering',
    homeBuilding: 'Building 6',
    perk: 'Rapid Stamina + Extra Cafecito Boost',
    baseSpeed: 15.0,
    sprintMult: 1.52,
    maxStamina: 100,
    staminaDrain: 30,
    staminaRegen: 34,
    grassPenalty: 0.90,
    boostDuration: 4.0,
    shirtColor: 0x164a9a,
    accentColor: 0xf5c642,
    hairColor: 0x2a1e18,
    skinColor: 0xe2b28a,
    pantsColor: 0x1e293b,
    backpackColor: 0x374151,
    prop: 'cafecito',
  },
  {
    id: 1,
    name: 'Sofia Delgado',
    nickname: '"Shark Sprinter"',
    major: 'Sports Medicine & Athletics',
    homeBuilding: 'Building G',
    perk: 'Highest Sprint Speed + Grass Runner',
    baseSpeed: 14.8,
    sprintMult: 1.65,
    maxStamina: 96,
    staminaDrain: 34,
    staminaRegen: 28,
    grassPenalty: 0.98,
    boostDuration: 3.0,
    shirtColor: 0x008ad8,
    accentColor: 0xffffff,
    hairColor: 0x201612,
    skinColor: 0xd4a078,
    pantsColor: 0x0f172a,
    backpackColor: 0x122e5e,
    prop: 'headband',
  },
  {
    id: 2,
    name: 'Devon Brooks',
    nickname: '"Makerspace"',
    major: 'Architecture & Robotics',
    homeBuilding: 'Building N / 6',
    perk: 'Huge Stamina Tank + Endurance',
    baseSpeed: 14.5,
    sprintMult: 1.50,
    maxStamina: 140,
    staminaDrain: 24,
    staminaRegen: 26,
    grassPenalty: 0.92,
    boostDuration: 3.3,
    shirtColor: 0xe87222,
    accentColor: 0xf5ecc8,
    hairColor: 0x1c1818,
    skinColor: 0x8a5c3e,
    pantsColor: 0x334155,
    backpackColor: 0x307a76,
    prop: 'tube',
  },
  {
    id: 3,
    name: 'Camila Vega',
    nickname: '"The Reporter"',
    major: 'Journalism & Honors College',
    homeBuilding: 'Building M / 8',
    perk: 'Fastest Base Jog + Nimble Stride',
    baseSpeed: 16.4,
    sprintMult: 1.46,
    maxStamina: 112,
    staminaDrain: 30,
    staminaRegen: 30,
    grassPenalty: 0.93,
    boostDuration: 3.4,
    shirtColor: 0x10988e,
    accentColor: 0xfc7488,
    hairColor: 0x5c2e1a,
    skinColor: 0xeec6a6,
    pantsColor: 0x1e293b,
    backpackColor: 0x925c30,
    prop: 'camera',
  },
];

// All 8 iconic MDC Kendall Campus Dash Time Trials (scaled for 3D thrilling pace)
export const TRIPS = [
  {
    id: 0,
    title: 'The Cafecito Emergency',
    fromName: 'Parking Lot 2 (SW Corner)',
    toName: 'Building 100 (Starbucks)',
    story: 'You finally parked in the far corner of Lot 2 and your 8:00 AM exam starts in minutes. Sprint to Building 100 for a Cuban colada before your brain shuts down!',
    startPos: [360, 1690],
    goalPos: [1288, 1235],
    goalRadius: 58,
    goldTime: 16.0,
    silverTime: 22.0,
    bronzeTime: 30.0,
  },
  {
    id: 1,
    title: 'Finals Week Calculator Dash',
    fromName: 'Parking Garage L',
    toName: 'Building 3 (Science & Math)',
    story: 'You left your graphing calculator on Level 4 of Garage L! Sprint past the Makerspace and Public Safety back to Building 3!',
    startPos: [835, 1072],
    goalPos: [1285, 1608],
    goalRadius: 58,
    goldTime: 12.5,
    silverTime: 17.5,
    bronzeTime: 24.0,
  },
  {
    id: 2,
    title: 'Breaking Scoop: Duck on the Pitch!',
    fromName: 'Building M (The Reporter)',
    toName: 'Soccer Stadium (Midfield)',
    story: 'Hot tip into The Reporter newsroom: a fearless Muscovy duck is refusing to leave midfield at the Soccer Stadium! Sprint north for the front-page photo!',
    startPos: [662, 1280],
    goalPos: [1448, 470],
    goalRadius: 64,
    goldTime: 18.0,
    silverTime: 24.5,
    bronzeTime: 33.0,
  },
  {
    id: 3,
    title: '3D Printer Spaghetti Meltdown',
    fromName: 'Building 6 (Architecture)',
    toName: 'Building N (Makerspace)',
    story: 'Your lab partner just texted: your 6-hour architectural model in the Makerspace is printing pure plastic spaghetti! Bolt to Building N!',
    startPos: [1388, 1138],
    goalPos: [915, 1392],
    goalRadius: 54,
    goldTime: 10.0,
    silverTime: 14.0,
    bronzeTime: 20.0,
  },
  {
    id: 4,
    title: 'Last-Minute Drop/Add Sprint',
    fromName: 'Building 2 (Learning Commons)',
    toName: 'Building R (Admissions)',
    story: 'Waitlist alert! One seat just opened in the best professor\'s class and Advising in Building R closes at 4:30 PM! Tear across Fred Shaw Plaza!',
    startPos: [1465, 1418],
    goalPos: [2005, 1025],
    goalRadius: 58,
    goldTime: 11.5,
    silverTime: 16.0,
    bronzeTime: 22.0,
  },
  {
    id: 5,
    title: 'Environmental Center Trail Rescue',
    fromName: 'Building 8 (Honors / Cafeteria)',
    toName: 'Building E (Environmental Center)',
    story: 'Earth Ethics club forgot the trail maps in Building 8 and the lakeside tour starts NOW! Sprint down Bamboo Drive to Building E!',
    startPos: [1150, 882],
    goalPos: [368, 392],
    goalRadius: 60,
    goldTime: 16.0,
    silverTime: 22.0,
    bronzeTime: 30.0,
  },
  {
    id: 6,
    title: 'Lost SharkCard Recovery',
    fromName: 'Building G (Aquatic Center)',
    toName: 'Building 5 (Public Safety Rm 5118)',
    story: 'Someone turned your lost SharkCard ID into Public Safety Room 5118! Bolt from the Aquatic Center past Building 8 and Building 4!',
    startPos: [1490, 940],
    goalPos: [1065, 1395],
    goalRadius: 56,
    goldTime: 11.5,
    silverTime: 16.0,
    bronzeTime: 22.5,
  },
  {
    id: 7,
    title: 'The Grand Kendall Gauntlet',
    fromName: 'Softball Diamond / Lot 7 (NE)',
    toName: 'Main Entrance (Southwest 104th St)',
    story: 'Your ride just pulled up at the Southwest 104th Street Main Entrance right as softball practice wrapped! Cross the ENTIRE MDC Kendall campus at record speed!',
    startPos: [1860, 360],
    goalPos: [1520, 1805],
    goalRadius: 68,
    goldTime: 24.0,
    silverTime: 32.0,
    bronzeTime: 44.0,
  },
];

// Drivable Campus Vehicles in Free Roam
export const VEHICLE_SPAWNS = [
  { id: 'cart-plaza', type: 'golfcart', label: 'MDC Facilities Golf Cart', pos: [1522, 1102], heading: 0.4, color: 0xf8fafc, stripe: 0x0ea5e9 },
  { id: 'cart-safety', type: 'golfcart', label: 'Public Safety Golf Cart', pos: [956, 1345], heading: 1.57, color: 0xfef3c7, stripe: 0x1d4ed8 },
  { id: 'cart-lot2', type: 'golfcart', label: 'Campus Shuttle Cart', pos: [622, 1468], heading: -0.7, color: 0xf1f5f9, stripe: 0xf43f5e },
  { id: 'scooter-100', type: 'scooter', label: 'Vice Neon E-Scooter', pos: [1352, 1295], heading: 2.1, color: 0xf43f5e, stripe: 0x22d3ee },
  { id: 'scooter-bldg2', type: 'scooter', label: 'Shark E-Scooter', pos: [1565, 1408], heading: -1.2, color: 0x06b6d4, stripe: 0xfacc15 },
];

// 6 Authentic Miami / MDC Kendall Bird Species ("Find the Birds" Field Guide!)
export const BIRD_SPECIES = [
  {
    id: 'muscovy',
    name: 'Muscovy Duck',
    spanish: 'Pato Criollo',
    icon: '🦆',
    hint: 'Waddling fearlessly by the South Lakes, Environmental Center, & Soccer Stadium midfield.',
    fact: 'The unofficial mascots of MDC Kendall — they will stare down a golf cart without blinking.',
    color: 0xf8fafc,
    accent: 0xdc2626,
    spawns: [
      [1448, 470], [1160, 1605], [1240, 1612], [1710, 1608], [355, 455], [1070, 1600],
    ],
  },
  {
    id: 'ibis',
    name: 'American White Ibis',
    spanish: 'Coco Blanco',
    icon: '🦩',
    hint: 'Probing the sunny grass around Fred Shaw Plaza, Soccer Fields, and Building 3.',
    fact: 'Curved coral-pink beaks made for poking through humid South Florida lawns.',
    color: 0xffffff,
    accent: 0xfb7185,
    spawns: [
      [1405, 1170], [1110, 620], [1340, 1608], [1740, 1590], [995, 1082],
    ],
  },
  {
    id: 'parakeet',
    name: 'Monk Parakeet',
    spanish: 'Cotorra Verde',
    icon: '🦜',
    hint: 'Bright green & super loud — perched in the Royal Palms along Bamboo Drive & Bldg 8.',
    fact: 'Escaped decades ago in Miami and now build huge communal stick nests on campus poles & palms!',
    color: 0x4ade80,
    accent: 0x22c55e,
    spawns: [
      [715, 748], [815, 748], [1185, 855], [1418, 1054], [1582, 1212],
    ],
  },
  {
    id: 'heron',
    name: 'Anhinga / Great Heron',
    spanish: 'Garza / Pato Aguja',
    icon: '🪶',
    hint: 'Drying its wings along the Environmental Center Lake boardwalk & Lotus Pond.',
    fact: 'Spreads its wings in the Miami sun to dry feathers after diving for fish in Kendall lakes.',
    color: 0x64748b,
    accent: 0xf59e0b,
    spawns: [
      [340, 315], [335, 515], [295, 955],
    ],
  },
  {
    id: 'mockingbird',
    name: 'Northern Mockingbird',
    spanish: 'Sinsonte',
    icon: '🐦',
    hint: 'Singing from the blazing Royal Poincianas near Building M and Starbucks Courtyard.',
    fact: 'Florida\'s official state bird — mimics car alarms, whistles, and tropical birds all afternoon.',
    color: 0xcbd5e1,
    accent: 0x38bdf8,
    spawns: [
      [925, 1152], [1260, 1052], [1185, 1350], [765, 1075],
    ],
  },
  {
    id: 'gull',
    name: 'Miami Laughing Gull',
    spanish: 'Gaviota',
    icon: '🕊️',
    hint: 'Look UP! Soaring in warm thermal circles above Lot 2, Fred Shaw Plaza & the Aquatic Center.',
    fact: 'Rides the humid afternoon sea breeze blowing inland from Biscayne Bay.',
    color: 0xf1f5f9,
    accent: 0x334155,
    spawns: [
      [1500, 1130], [580, 1580], [1420, 960], [1600, 1700],
    ],
  },
  {
    id: 'iguana',
    category: 'reptile',
    name: 'Green Iguana',
    spanish: 'Iguana Verde',
    icon: '🦎',
    hint: 'Sunbathing along the South Lakes, Aquatic Center deck, and warm concrete near Building 3 & Building 2.',
    fact: 'Cold-blooded South Florida regulars! On rare 54°F Miami cold fronts, they go temporarily cold-stunned under oak trees until the sun warms them back up.',
    color: 0x4ade80,
    accent: 0x22c55e,
    spawns: [
      [1330, 1605], [1660, 1605], [1478, 976], [1416, 1485], [1432, 1164], [820, 1455], [1748, 1068],
    ],
  },
  {
    id: 'curly_tail',
    category: 'reptile',
    name: 'Curly-Tailed Lizard',
    spanish: 'Lagartija Cola Enroscada',
    icon: '🦎',
    hint: 'Zipping across warm sunlit sidewalks outside Buildings 2, 6, 8, 9, and R with a curled spiral tail.',
    fact: 'Originally from the Bahamas and Cuba, they sprint like tiny velociraptors across hot concrete and curl their tails upward whenever they pause.',
    color: 0xc2a378,
    accent: 0xf59e0b,
    spawns: [
      [1536, 1184], [1394, 1152], [1602, 1130], [1815, 1025], [1165, 1072], [1295, 1234], [995, 1168],
    ],
  },
  {
    id: 'anole',
    category: 'reptile',
    name: 'Brown Anole',
    spanish: 'Lagartija de Jardín',
    icon: '🦎',
    hint: 'Doing rapid push-ups and flashing a bright red-orange throat fan on planters near Fred Shaw Plaza, Building M, and Building 100.',
    fact: 'Male brown anoles defend their favorite sunny concrete planters with aggressive push-ups and dramatic crimson dewlap displays.',
    color: 0xa16207,
    accent: 0xf97316,
    spawns: [
      [1464, 1086], [1542, 1106], [1345, 1258], [842, 1345], [1604, 1030], [1192, 1236],
    ],
  },
];

// Bilingual Miami Campus NPCs (Spanish + Spanglish + Miami "Bro" English!)
export const NPC_SPAWNS = [
  {
    id: 'student.carlos',
    name: 'Carlos',
    pos: [1435, 1168],
    facing: 0.5,
    shirt: 0x0ea5e9, skin: 0xdca77e, hair: 0x1e1b18,
    lines: [
      { lang: 'es', text: '¡Oye asere, qué calor hace hoy! La humedad está a cien.' },
      { lang: 'en', text: 'Fred Shaw Plaza hits different at golden hour, bro.' },
      { lang: 'es', text: 'Dale, vamos pa\'l Building 100 a buscar una colada bien cargada.' },
    ],
  },
  {
    id: 'student.valeria',
    name: 'Valeria',
    pos: [1558, 1196],
    facing: -2.4,
    shirt: 0xf472b6, skin: 0xe6bc98, hair: 0x3b2314,
    lines: [
      { lang: 'es', text: '¿Viste la fila del Starbucks? No llego ni pa\'l examen, mi amor.' },
      { lang: 'es', text: 'Ay qué rico el cafecito de aquí, sin esto no sobrevivo Cálculo.' },
      { lang: 'en', text: 'Literally everyone from Building 2 is out here in the sun today.' },
    ],
  },
  {
    name: 'Jayden',
    pos: [1345, 1290],
    facing: 1.5,
    shirt: 0xfacc15, skin: 0xc98f65, hair: 0x18181b,
    lines: [
      { lang: 'en', text: 'Bro, I parked all the way in Lot 2 again. My legs are cooked.' },
      { lang: 'en', text: 'It\'s 94 degrees and I still got my hoodie on—that\'s just Miami.' },
      { lang: 'es', text: 'Mera, tráeme un cortadito si entras al 100, dale.' },
    ],
  },
  {
    name: 'Yanelis',
    pos: [1222, 1330],
    facing: 0.7,
    shirt: 0x2dd4bf, skin: 0xd9a47c, hair: 0x271912,
    lines: [
      { lang: 'es', text: '¡Mira esas cotorras verdes en la palma! Qué bulla tienen hoy.' },
      { lang: 'es', text: 'En Kendall siempre llueve cinco minutos con sol y después hace más vapor.' },
      { lang: 'en', text: 'Have you spotted the white ibis by the plaza? They\'re everywhere!' },
    ],
  },
  {
    name: 'Ricky',
    pos: [1438, 1186],
    facing: -0.5,
    shirt: 0xf97316, skin: 0xd49b72, hair: 0x1c1917,
    lines: [
      { lang: 'en', text: 'Don\'t mess with that Muscovy duck by the soccer field, bro. He runs Kendall.' },
      { lang: 'en', text: 'Super chill vibes today—grab a golf cart and cruise Bamboo Drive!' },
      { lang: 'es', text: '¡Oye! Ten cuidado con los patos del lago que no le tienen miedo a nadie.' },
    ],
  },
  {
    name: 'Gaby',
    pos: [1585, 1410],
    facing: 2.9,
    shirt: 0xa855f7, skin: 0xeac2a2, hair: 0x452414,
    lines: [
      { lang: 'es', text: 'El aire acondicionado del Building 2 está congelado, afuera parece un sauna.' },
      { lang: 'en', text: 'I swear Building 2 is Antarctica inside and the Amazon outside.' },
      { lang: 'es', text: '¿Tienes clase en el 3? Corre que el profe cierra la puerta a las ocho.' },
    ],
  },
  {
    name: 'Dante',
    pos: [1290, 1400],
    facing: -1.4,
    shirt: 0x3b82f6, skin: 0x9b6642, hair: 0x111827,
    lines: [
      { lang: 'en', text: 'Wait, which way is Building 3? Oh—it\'s right behind me, my bad!' },
      { lang: 'en', text: 'Bro, my lab partner printed pure spaghetti in the Makerspace again.' },
    ],
  },
  {
    name: 'Isabella',
    pos: [1150, 1052],
    facing: 0.2,
    shirt: 0xec4899, skin: 0xdfb18c, hair: 0x2a1810,
    lines: [
      { lang: 'es', text: 'Me encanta el olor a lluvia tropical cuando pega el sol en el asfalto.' },
      { lang: 'es', text: '¡Dale Sharks! Hoy hay partido en el estadio de fútbol.' },
    ],
  },
  {
    id: 'student.manny',
    name: 'Manny',
    pos: [1602, 995],
    facing: -2.0,
    shirt: 0x22c55e, skin: 0xcf946a, hair: 0x1e1a17,
    lines: [
      { lang: 'en', text: 'Building 9 Wi-Fi is flying today—peak 305 energy.' },
      { lang: 'es', text: 'Asere, si vas pa\' Building R corre que Advising cierra temprano.' },
    ],
  },
  {
    name: 'Lia',
    pos: [1488, 932],
    facing: 1.8,
    shirt: 0x06b6d4, skin: 0xd9a176, hair: 0x1a1412,
    lines: [
      { lang: 'en', text: 'Jumping in the Aquatic Center pool right now sounds SO good.' },
      { lang: 'es', text: 'Qué rica la brisa aquí al lado de la piscina, ¡ni parece que estamos a 95 grados!' },
    ],
  },
  {
    name: 'Kev',
    pos: [825, 1058],
    facing: 0.0,
    shirt: 0xef4444, skin: 0xc68a5e, hair: 0x181414,
    lines: [
      { lang: 'en', text: 'Garage L Level 4 is a whole hike just to get to class.' },
      { lang: 'en', text: 'Take the golf cart down Bamboo Drive, bro—live that Vice City life!' },
    ],
  },
  {
    name: 'Sofia M.',
    pos: [648, 1340],
    facing: 1.1,
    shirt: 0x14b8a6, skin: 0xe2b490, hair: 0x3a2015,
    lines: [
      { lang: 'es', text: '¿Vas para Lot 2? Prepárate pa\' sentir el calor saliendo del pavimento.' },
      { lang: 'es', text: 'En el Building M siempre están grabando algo brutal en el estudio.' },
    ],
  },
  {
    name: 'Andre',
    pos: [392, 412],
    facing: -0.9,
    shirt: 0x84cc16, skin: 0x8c5a3c, hair: 0x141414,
    lines: [
      { lang: 'en', text: 'Yo, check the boardwalk! There\'s a huge heron drying its wings on the lake!' },
      { lang: 'es', text: 'El Environmental Center es el rincón más tranquilo de todo Kendall.' },
    ],
  },
  {
    name: 'Tito',
    pos: [1522, 1650],
    facing: -1.57,
    shirt: 0xf59e0b, skin: 0xd09468, hair: 0x221b17,
    lines: [
      { lang: 'es', text: '¡Bienvenido a Miami Dade College Kendall, papá! ¡Dale que se hace tarde!' },
      { lang: 'en', text: 'Southwest 104th traffic was insane today, barely made it past the main entrance!' },
    ],
  },
  {
    name: 'Elena',
    pos: [1768, 1015],
    facing: 2.3,
    shirt: 0xe879f9, skin: 0xe8bfa0, hair: 0x4a291a,
    lines: [
      { lang: 'es', text: 'Por fin conseguí cupo en Building R, ¡qué alivio más grande!' },
      { lang: 'en', text: 'Literally just got off the waitlist—celebrating with pastelitos!' },
    ],
  },
  // Strolling NPCs along the central promenade!
  {
    name: 'Nico',
    pos: [1080, 1232],
    patrol: [[860, 1232], [1360, 1232]],
    shirt: 0x38bdf8, skin: 0xd7a078, hair: 0x201815,
    lines: [
      { lang: 'en', text: 'Walking across campus in August humidity is a full cardio workout.' },
      { lang: 'es', text: '¡Qué pasa asere! ¿Viste el atardecer color Vice City hoy?' },
    ],
  },
  {
    name: 'Camila R.',
    pos: [1385, 1130],
    patrol: [[1385, 960], [1385, 1520]],
    shirt: 0xfb7185, skin: 0xe6ba96, hair: 0x331d12,
    lines: [
      { lang: 'es', text: 'Con esta brisa de palmeras y este cielo rosado, Miami es otro nivel.' },
      { lang: 'en', text: 'Press V for first-person and look up at the Royal Palms—trust me!' },
    ],
  },
  {
    name: 'Luis',
    pos: [1155, 1055],
    patrol: [[880, 1055], [1600, 1055]],
    shirt: 0xfde047, skin: 0xc98c62, hair: 0x1b1613,
    lines: [
      { lang: 'es', text: '¡Oye! ¿Alguien vio mi SharkCard? Creo que la dejé en Public Safety.' },
      { lang: 'en', text: 'Bro, this campus looks straight out of Vice City right now, no cap.' },
    ],
  },
];

// Pick real specimen coordinates directly from TREES by exact kind so a discovery ring
// can NEVER be mismatched to the wrong tree species!
function pickTreeSpecimens(kind, maxCount, preferCenter = true) {
  const matching = TREES.filter((t) => t.kind === kind);
  if (preferCenter) {
    matching.sort((a, b) => {
      const da = Math.hypot(a.x - 1380, a.y - 1180);
      const db = Math.hypot(b.x - 1380, b.y - 1180);
      return da - db;
    });
  }
  const picked = [];
  for (const t of matching) {
    if (picked.length >= maxCount) break;
    const tooClose = picked.some(([px, py]) => Math.hypot(px - t.x, py - t.y) < 165);
    if (!tooClose) picked.push([t.x, t.y]);
  }
  return picked;
}

// 8 Authentic South Florida Trees & Plants ("Find the Plants & Trees" Botanical Guide!)
export const FLORA_SPECIES = [
  {
    id: 'royal_palm',
    name: 'Cuban Royal Palm',
    latin: 'Roystonea regia',
    spanish: 'Palma Real',
    icon: '🌴',
    hint: 'Smooth concrete-grey columnar trunks with bright green crownshafts & feathery fronds around Fred Shaw Plaza & Bamboo Drive.',
    fact: 'Native to South Florida and Cuba—its smooth grey trunk swells into a vivid green crownshaft before bursting into feathery pinnate fronds.',
    accent: 0x4ade80,
    spawns: pickTreeSpecimens('palm', 6, true),
  },
  {
    id: 'poinciana',
    name: 'Royal Poinciana',
    latin: 'Delonix regia',
    spanish: 'Flamboyán',
    icon: '🌺',
    hint: 'Wide flat-topped umbrella crowns ablaze with scarlet-orange flowers near Building M, central courtyards & the South Lakes.',
    fact: 'Miami\'s signature summer showstopper—its broad, hyper-flattened umbrella crown blankets neighborhoods in scarlet-orange blossoms.',
    accent: 0xf97316,
    spawns: pickTreeSpecimens('poinciana', 5, true),
  },
  {
    id: 'live_oak',
    name: 'Southern Live Oak',
    latin: 'Quercus virginiana',
    spanish: 'Roble Vivo',
    icon: '🌳',
    hint: 'Massive dark furrowed trunks splitting low into sweeping limbs draped with Spanish moss around central courtyards & North Perimeter.',
    fact: 'Sweeping limbs dip toward the ground and curve skyward—its deep roots survive Category 5 hurricanes while shading campus walkways.',
    accent: 0x22c55e,
    spawns: pickTreeSpecimens('oak', 6, true),
  },
  {
    id: 'slash_pine',
    name: 'South Florida Slash Pine',
    latin: 'Pinus elliottii var. densa',
    spanish: 'Pino de Dade',
    icon: '🌲',
    hint: 'Tall flaky orange-brown plated trunks with open irregular needle tufts high up in the Building E Environmental Center preserve.',
    fact: 'The keystone tree of Miami\'s critically endangered Pine Rockland ecosystem—its thick flaky bark is naturally fire-resistant.',
    accent: 0x10b981,
    spawns: pickTreeSpecimens('pine', 5, false),
  },
  {
    id: 'gumbo_limbo',
    name: 'Gumbo-Limbo ("Tourist Tree")',
    latin: 'Bursera simaruba',
    spanish: 'Almácigo',
    icon: '🪵',
    hint: 'Spot the gleaming, peeling copper-red bark near the Environmental Center, Lotus Pond, and South-West Lake!',
    fact: 'Nicknamed the "Tourist Tree" for its sunburned red peeling bark—its branches take root so easily they grow into living fences.',
    accent: 0xea580c,
    spawns: [[375, 425], [342, 945], [1395, 1615], [1605, 1605]],
  },
  {
    id: 'saw_palmetto',
    name: 'Saw Palmetto',
    latin: 'Serenoa repens',
    spanish: 'Palma Enana',
    icon: '🪴',
    hint: 'Low spiky silver-green fan fronds clustering along the Environmental Center trail and lakeside banks.',
    fact: 'A hardy native Florida understory palm that can live for centuries, providing vital shelter and berries for South Florida wildlife.',
    accent: 0x2dd4bf,
    spawns: [[362, 345], [358, 490], [1045, 1602], [1635, 1602]],
  },
  {
    id: 'bougainvillea',
    name: 'Bougainvillea',
    latin: 'Bougainvillea spectabilis',
    spanish: 'Trinitaria',
    icon: '💐',
    hint: 'Vivid magenta-purple flowering shrubs brightening Fred Shaw Plaza, Starbucks Patio, and the Main Entrance.',
    fact: 'Its bright papery magenta "petals" are actually specialized leaves called bracts that thrive in full blazing Miami sun.',
    accent: 0xec4899,
    spawns: [[1442, 1082], [1338, 1254], [1508, 1782], [1558, 1185]],
  },
  {
    id: 'coontie',
    name: 'Coontie Palm',
    latin: 'Zamia integrifolia',
    spanish: 'Guáyiga / Coontie',
    icon: '🌿',
    hint: 'Low dark-green prehistoric fern-like fronds at the Environmental Center and Landscape Tech Nursery.',
    fact: 'Florida\'s ONLY native cycad—older than the dinosaurs—and the sole host plant that saved the rare orange-and-black Atala butterfly.',
    accent: 0x84cc16,
    spawns: [[378, 368], [262, 148], [1352, 1244], [1052, 1068]],
  },
];

// Real Celebrated Miami Dade College Kendall Campus Professors & Historians (Zero Bro-Speak!)
export const PROFESSOR_SPAWNS = [
  {
    id: 'faculty.george',
    name: 'Dr. Paul S. George',
    title: 'Miami Historian · MDC History',
    isProfessor: true,
    pos: [1465, 1184],
    patrol: [[1415, 1186], [1580, 1186], [1580, 1065], [1415, 1065]],
    shirt: 0x1e3a5f, // Academic navy blazer
    accent: 0xfacc15,
    skin: 0xe6c1a3,
    hair: 0xcbd5e1, // Distinguished silver hair
    lines: [
      { lang: 'en', text: 'Welcome to Fred Shaw Plaza! I\'m Dr. Paul George—Miami Dade College opened in September 1960 as Florida\'s first integrated junior college, and Kendall Campus opened its permanent home here in 1967.' },
      { lang: 'en', text: 'Miami is the only major American city founded by a woman: in 1896, Julia Tuttle convinced Henry Flagler to extend his railroad south after a freeze spared her Biscayne Bay orange blossoms.' },
      { lang: 'en', text: 'From 1962 to 1974, Downtown Miami\'s 1925 Freedom Tower served as the Cuban Refugee Center—nicknamed the Ellis Island of the South—and in 2005 it was donated to Miami Dade College.' },
    ],
  },
  {
    id: 'faculty.ortega',
    name: 'Prof. Mario Ortega',
    title: 'Architecture · Building 6',
    isProfessor: true,
    pos: [1250, 1230],
    patrol: [[1155, 1230], [1390, 1230], [1390, 1055], [1155, 1055]],
    shirt: 0x5c4738, // Classic architect tweed jacket
    accent: 0x38bdf8,
    skin: 0xd9a47c,
    hair: 0x475569,
    lines: [
      { lang: 'en', text: 'Look up at these sculpted concrete waffle-slab overhangs: Kendall Campus was designed in the 1960s by Cuban-American architect Hilario Candela and is celebrated on the Docomomo US register of Tropical Brutalism.' },
      { lang: 'en', text: 'As an architecture professor here in Building 6, I love how Candela adapted Cuban shaded courtyards into Building 2\'s forty-thousand-square-foot breezeway to handle South Florida\'s sun and sudden rain.' },
      { lang: 'en', text: 'Notice Building R on the east side—designed by Perkins and Will, its cantilevered silver-blue Low-E glass bridges twenty-first-century Floridian Modernism with our historic concrete core.' },
    ],
  },
  {
    id: 'faculty.chormanski',
    name: 'Dr. Theresa Chormanski',
    title: 'Landscape & Horticulture · Endowed Chair',
    isProfessor: true,
    pos: [435, 480],
    patrol: [[385, 375], [465, 765]],
    shirt: 0x2d4f3c, // Botanical olive-green jacket
    accent: 0x86efac,
    skin: 0xebd0b8,
    hair: 0x7c5c43,
    lines: [
      { lang: 'en', text: 'Our Kendall Campus Environmental Center and Landscape Technology Nursery safeguard a living piece of Miami\'s critically endangered Pine Rockland—an ecosystem found almost nowhere else on Earth.' },
      { lang: 'en', text: 'Look closely for the Gumbo-Limbo\'s copper-red peeling bark, nicknamed the tourist tree, and the low Coontie palm—Florida\'s only native cycad and host plant of the rare Atala butterfly.' },
      { lang: 'en', text: 'Across these 185 acres, students in Landscape and Horticulture Technology learn subtropical conservation firsthand among Cuban Royal Palms, Southern Live Oaks, and blazing Royal Poincianas.' },
    ],
  },
  {
    id: 'faculty.freer',
    name: 'Prof. David Freer',
    title: 'Programming & Technology (EnTec) · Building 6',
    isProfessor: true,
    pos: [1295, 1228],
    patrol: [[1252, 1228], [1316, 1228]],
    shirt: 0x0f3b6e, // MDC Royal Navy EnTec blazer
    accent: 0x5eead4,
    skin: 0xe5bfa0,
    hair: 0x524034,
    lines: [
      { lang: 'en', text: 'Welcome to Building 6, home of Programming and the School of Engineering and Technology! Whether you are compiling C++ or exploring Kendall in 3D WebGL, Miami Dade College has been launching South Florida tech careers since 1960.' },
      { lang: 'en', text: 'Dr. Eduardo Padrón arrived in the United States as a fifteen-year-old Cuban refugee, taught here at MDC, and guided our college into one of the largest and most diverse institutions in the nation.' },
      { lang: 'en', text: 'Ever notice how orderly Miami\'s street grid is? Southwest 104th Street right outside our main entrance radiates directly from Flagler Street and Miami Avenue downtown.' },
    ],
  },
  {
    id: 'faculty.merchant',
    name: 'Dr. Kendra T. Merchant',
    title: 'Biological Sciences · Building 3',
    isProfessor: true,
    pos: [1425, 1525],
    patrol: [[1280, 1600], [1550, 1600]],
    shirt: 0x4c1d45, // Deep plum academic blazer
    accent: 0xfde047,
    skin: 0x8a583b,
    hair: 0x1e1b18,
    lines: [
      { lang: 'en', text: 'Right beneath Building 3\'s science labs lies porous Miami oolitic limestone, forming the Biscayne Aquifer that supplies nearly all of Miami-Dade County\'s fresh drinking water.' },
      { lang: 'en', text: 'Author Marjory Stoneman Douglas transformed Florida conservation in 1947 by showing the world that the Everglades west of Kendall is not a swamp, but a slow-moving River of Grass.' },
      { lang: 'en', text: 'South Florida is the only place in the continental United States where both American alligators and American crocodiles coexist naturally in the wild.' },
    ],
  },
  {
    id: 'faculty.frazier',
    name: 'Dr. John Frazier',
    title: 'Global Arts & Culture · Endowed Chair',
    isProfessor: true,
    pos: [1065, 1390],
    patrol: [[845, 1390], [1375, 1390]],
    shirt: 0x334155, // Distinguished slate blazer
    accent: 0xf472b6,
    skin: 0x9c6b47,
    hair: 0x475569,
    lines: [
      { lang: 'en', text: 'Fred Shaw Plaza honors beloved Kendall Campus academic dean and poetry champion Fred Shaw, who passed away in 1972 and is also remembered through our annual Fred Shaw Poetry Contest.' },
      { lang: 'en', text: 'Every November, Miami Dade College hosts the Miami Book Fair—one of the premier literary festivals in the nation—and each spring presents the renowned Miami Film Festival.' },
      { lang: 'en', text: 'When Dade County Junior College opened in 1960, tuition was free to county residents, creating an open-door cultural bridge that has since educated more than two million students.' },
    ],
  },
];
