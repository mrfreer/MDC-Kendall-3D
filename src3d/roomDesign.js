import { indoorPeople } from './studentStories.js';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const pi=Math.PI, ink=0x222b36, steel=0x87939b, ivory=0xebe9df, oak=0xa76736;
const cube = new THREE.BoxGeometry();
const soft = new RoundedBoxGeometry(1,1,1,2,.14);
const tube = new THREE.CylinderGeometry(.5,.5,1,12);
const plane = new THREE.PlaneGeometry();
const shadowPlane = plane.clone().rotateX(-Math.PI/2);
const surfaces = new Map();

function paint(w,h,draw) {
  const canvas=document.createElement('canvas');
  canvas.width=w; canvas.height=h;
  draw(canvas.getContext('2d'),w,h);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=4;
  return map;
}

function label(text,bg='#103967',color='#edf7ff') {
  return paint(768,128,(c,w,h)=>{
    c.fillStyle=bg; c.fillRect(0,0,w,h);
    c.fillStyle=color; c.font='bold 68px Arial'; c.textAlign='center';
    c.fillText(text,w/2,88,w-49);
  });
}
function panel(group,x,y,z,w,h,map,yaw=0,pitch=0) {
  const mesh=new THREE.Mesh(plane,new THREE.MeshBasicMaterial({map}));
  mesh.position.set(x,y,z); mesh.rotation.set(pitch,yaw,0,'YXZ');
  mesh.scale.set(w,h,1);
  group.add(mesh);
  return mesh;
}
function doorwaySignTexture(code, name) {
  return paint(768, 136, (c, w, h) => {
    // Refined brushed-navy architectural plaque with crisp anodized silver trim (replaces bright flat blue box!)
    const bg = c.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#163557');
    bg.addColorStop(1, '#0d223b');
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#b9c6d4';
    c.lineWidth = 6;
    c.strokeRect(5, 5, w - 10, h - 10);
    // Warm architectural badge for the building number
    c.fillStyle = '#e8c468';
    c.fillRect(20, 22, 92, h - 44);
    c.fillStyle = '#0d223b';
    c.font = '900 66px Arial';
    c.textAlign = 'center';
    c.fillText(code, 66, 91);
    c.fillStyle = '#f1f5f9';
    c.font = 'bold 52px Arial';
    c.textAlign = 'left';
    c.fillText(name.toUpperCase(), 134, 86, w - 160);
  });
}

function vestibuleBackdropTexture() {
  return paint(256, 256, (c, w, h) => {
    // Softly lit warm lobby interior visible through the semi-transparent dark bronze glass doors!
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#4b4539');
    g.addColorStop(0.24, '#7a6c56');
    g.addColorStop(0.55, '#594e3f');
    g.addColorStop(1, '#26231f');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    // Soft recessed lobby ceiling troffer glow & interior glass vestibule mullions
    c.fillStyle = 'rgba(255, 241, 208, 0.55)';
    c.fillRect(36, 22, 68, 18);
    c.fillRect(152, 22, 68, 18);
    c.fillStyle = 'rgba(28, 32, 38, 0.35)';
    c.fillRect(0, 148, w, 12);
    c.fillRect(122, 0, 12, h);
  });
}

let sharedVestibuleTex = null;
let sharedWellnessDecalTex = null;

function mdcWellnessDecalTexture() {
  if (sharedWellnessDecalTex) return sharedWellnessDecalTex;
  sharedWellnessDecalTex = paint(512, 512, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    // Authentic MDC Kendall Fitness & Wellness Center glass vinyl decal (frame_00060.jpg!):
    // Red apple outline + green leaf on top + blue stethoscope curving beneath + bold blue "MD"
    c.save();
    c.translate(w * 0.5, h * 0.46);
    // Red apple heart silhouette
    c.strokeStyle = '#d93848';
    c.lineWidth = 14;
    c.beginPath();
    c.moveTo(0, -108);
    c.bezierCurveTo(-115, -162, -196, -54, -148, 64);
    c.bezierCurveTo(-116, 146, -34, 166, 0, 128);
    c.bezierCurveTo(34, 166, 116, 146, 148, 64);
    c.bezierCurveTo(196, -54, 115, -162, 0, -108);
    c.stroke();

    // Bright green leaf & dark stem on top
    c.strokeStyle = '#479447';
    c.lineWidth = 11;
    c.beginPath();
    c.moveTo(0, -112);
    c.quadraticCurveTo(-56, -158, -58, -206);
    c.quadraticCurveTo(-6, -192, 0, -112);
    c.stroke();
    c.strokeStyle = '#1e293b';
    c.lineWidth = 8;
    c.beginPath();
    c.moveTo(0, -112);
    c.quadraticCurveTo(14, -148, 30, -166);
    c.stroke();

    // Blue stethoscope tubing curving around both sides down to the white chestpiece
    c.strokeStyle = '#4a6ea9';
    c.lineWidth = 13;
    c.beginPath();
    c.moveTo(-142, -92);
    c.bezierCurveTo(-228, -22, -206, 98, -28, 124);
    c.moveTo(142, -92);
    c.bezierCurveTo(228, -22, 206, 98, 28, 124);
    c.stroke();
    // Stethoscope white chestpiece diaphragm
    c.fillStyle = '#f1f5f9';
    c.strokeStyle = '#475569';
    c.lineWidth = 6;
    c.beginPath();
    c.arc(0, 134, 34, 0, pi * 2);
    c.fill();
    c.stroke();

    // Bold MDC Blue "MD" block monogram centered inside the apple!
    c.fillStyle = '#5278b8';
    c.font = '900 132px Arial';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('MD', 0, -4);
    c.restore();

    // Crisp lower caption & authentic red no-smoking corner sticker
    c.fillStyle = 'rgba(248,250,252,0.92)';
    c.font = '900 28px Arial';
    c.textAlign = 'center';
    c.fillText('FITNESS & WELLNESS CENTER', w * 0.5, h - 52);
    // Small red no-smoking icon bottom right (frame_00060!)
    c.fillStyle = '#f8fafc';
    c.fillRect(w - 78, h - 78, 62, 62);
    c.strokeStyle = '#dc2626';
    c.lineWidth = 6;
    c.beginPath(); c.arc(w - 47, h - 47, 22, 0, pi * 2); c.stroke();
    c.beginPath(); c.moveTo(w - 62, h - 62); c.lineTo(w - 32, h - 32); c.stroke();
  });
  return sharedWellnessDecalTex;
}

export function doorway(scene,wing,[x,z,yaw,baseY=0]) {
  const door=new THREE.Group();
  door.position.set(x,baseY,z);
  door.rotation.y=yaw;
  scene.add(door);
  const depth = wing.code === '2' && z > 100 ? 0.18 : 0.24;
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x22262b, roughness: 0.42, metalness: 0.55 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xb7c0c7, roughness: 0.28, metalness: 0.72 });
  const add=(px,py,pz,w,h,d,mat)=>{
    const m=new THREE.Mesh(cube,typeof mat==='number'?new THREE.MeshStandardMaterial({color:mat,roughness:0.75}):mat);
    m.position.set(px,py,pz); m.scale.set(w,h,d); door.add(m);
  };
  if(wing.code==='K'||wing.code==='M') {
    for(let i=0;i<4;i++)add(0,.038,depth+.68+i*1.36,4.16,.078,1.345,0xbdb9ad);
  }
  door.userData.photo={name:wing.name,depth:depth+.04};

  // Warm recessed interior lobby backing visible behind transparent dark-bronze doors
  if (!sharedVestibuleTex) sharedVestibuleTex = vestibuleBackdropTexture();
  const backing = new THREE.Mesh(
    plane,
    new THREE.MeshStandardMaterial({
      map: sharedVestibuleTex,
      emissiveMap: sharedVestibuleTex,
      emissive: 0xffe4b8,
      emissiveIntensity: 0.28,
      roughness: 0.85,
    })
  );
  backing.position.set(0, 1.48, depth - 0.06);
  backing.scale.set(3.22, 2.86, 1);
  door.add(backing);

  // Semi-transparent reflective dark-bronze architectural glass doors
  const doorGlass = new THREE.Mesh(
    plane,
    new THREE.MeshStandardMaterial({
      color: 0x1e323c,
      roughness: 0.08,
      metalness: 0.28,
      transparent: true,
      opacity: 0.56,
      envMapIntensity: 1.4,
    })
  );
  doorGlass.position.set(0, 1.48, depth - 0.02);
  doorGlass.scale.set(3.2, 2.84, 1);
  door.add(doorGlass);

  // Recessed bronze storefront jambs, center stile, transom & stainless push/pull bars
  add(0, 2.94, depth - 0.03, 3.46, 0.14, 0.18, frameMat);
  for (const dx of [-1.66, 1.66]) add(dx, 1.48, depth - 0.03, 0.14, 2.96, 0.18, frameMat);
  add(0, 1.44, depth, 0.075, 2.86, 0.08, frameMat);
  add(0, 2.48, depth + 0.01, 3.24, 0.06, 0.07, frameMat);
  add(0, 0.16, depth + 0.01, 3.24, 0.2, 0.05, steelMat);
  for (const dx of [-0.15, 0.15]) add(dx, 1.24, depth + 0.07, 0.045, 0.68, 0.05, steelMat);
  for (const s of [-1, 1]) {
    add(0.82 * s, 1.26, depth + 0.03, 1.38, 0.045, 0.04, steelMat);
  }

  // Building G Fitness & Wellness Center signature glass vinyl decal (frame_00060!)
  if (wing.code === 'G') {
    const decalMesh = new THREE.Mesh(
      plane,
      new THREE.MeshBasicMaterial({ map: mdcWellnessDecalTexture(), transparent: true, depthWrite: false })
    );
    decalMesh.position.set(0, 1.54, depth + 0.03);
    decalMesh.scale.set(2.35, 2.35, 1);
    door.add(decalMesh);
  }

  // Refined architectural brushed-navy fascia plaque (Building 8 uses its full 4-bay Bookstore transom!)
  if (wing.code !== '8') {
    const plaqueTex = doorwaySignTexture(wing.code, wing.code === '9' ? 'Prof. Freer' : wing.name);
    const plaque = new THREE.Mesh(
      cube,
      new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.48, metalness: 0.2 })
    );
    plaque.position.set(0, 3.26, depth + 0.04);
    plaque.scale.set(3.38, 0.56, 0.09);
    door.add(plaque);
  }
  return door;
}

// Deterministic finish swatches. One shared canvas per floor type.
function finish(type,w,d) {
  if(!surfaces.has(type)) {
    let seed=495;
    const rand=()=> (seed=seed*16807%2147483647)/2147483647;
    surfaces.set(type,paint(768,768,(c,size)=>{
      const fill=(color,x,y,a,b)=>{c.fillStyle=color;c.fillRect(x,y,a,b)};
      fill('#777978',0,0,size,size);
      if(type==='class') {
        // CIC Building 6000 photos show the two LVT tones interlocking.
        for(let i=0;i<48;i++) {
          const edge=(5+Math.floor(rand()*4))*60;
          for(let j=-1;j<13;j++) {
            const y=j*60+(i%2)*30;
            fill(y<edge?['#d1d2d3','#d9dbdc','#c9cbd0'][i%3]:['#333a57','#414960','#474f6a'][i%3],i*16,y,15.7,59.8);
          }
        }
      } else if(type==='tile'||type==='grid'){
        for(let i=0;i<8;i++)for(let j=0;j<8;j++) {
          fill(type==='grid'?'#d6d5ce':i%3===1&&j%3===1?'#717985':'#deddd7',96*i,96*j,94.5,94.5);
        }
      } else if(type==='gym_rubber') {
        // Real MDC Kendall Fitness Center matte black speckled rubber gym flooring!
        fill('#1e2126', 0, 0, size, size);
        const tileSz = size / 6;
        for (let tx = 0; tx < 6; tx++) {
          for (let ty = 0; ty < 6; ty++) {
            fill((tx + ty) % 2 ? '#21252b' : '#1b1f24', tx * tileSz, ty * tileSz, tileSz - 1.2, tileSz - 1.2);
          }
        }
        for (let i = 0; i < 42000; i++) {
          fill(i % 7 === 0 ? '#64748b44' : i % 3 === 0 ? '#94a3b826' : '#0f121640', rand() * size, rand() * size, 1.8, 1.8);
        }
      } else if(type==='library_carpet') {
        // Real MDC Kendall Building 2 Learning Commons large woven-checkered warm-gray/charcoal carpet tiles!
        const tileSz = size / 6;
        for (let tx = 0; tx < 6; tx++) {
          for (let ty = 0; ty < 6; ty++) {
            const horiz = (tx + ty) % 2 === 0;
            const bx = tx * tileSz, by = ty * tileSz;
            const palettes = horiz
              ? ['#6c6964', '#7b7871', '#5c5a56', '#8d8a82', '#64625d']
              : ['#565552', '#696660', '#7e7b73', '#4e4d4b', '#737069'];
            const strips = 8;
            for (let k = 0; k < strips; k++) {
              const col = palettes[(tx * 5 + ty * 3 + k * 2) % palettes.length];
              if (horiz) fill(col, bx, by + k * (tileSz / strips), tileSz - 0.8, tileSz / strips + 0.5);
              else fill(col, bx + k * (tileSz / strips), by, tileSz / strips + 0.5, tileSz - 0.8);
            }
            c.strokeStyle = 'rgba(28,28,30,0.22)';
            c.lineWidth = 1.2;
            c.strokeRect(bx, by, tileSz, tileSz);
          }
        }
      } else {
        const tones=type==='dark'?['#282934','#292b32','#33353a']:type==='warm'?
          ['#837b68','#706e64','#8e8a7e','#646257']:['#666668','#727373','#83807d','#73767a'];
        for(let i=0;i<48;i++)for(let j=-1;j<8;j++)
          fill(tones[Math.floor(rand()*tones.length)],i*16,j*96+(i%3)*32,16,96);
      }
      for(let i=0;i<68000;i++) fill(i%2?'#ffffff18':'#191b2418',rand()*768,rand()*768,1.4,type==='warm'?6:1.5);
    }));
  }
  const t=surfaces.get(type).clone();
  t.wrapS=t.wrapT=THREE.RepeatWrapping;
  if(type!=='class') t.repeat.set(Math.max(1,Math.round(w/4.9)), Math.max(1,Math.round(d/4.9)));
  t.needsUpdate=true;
  return t;
}

const BOOKSTORE_TITLES = [
  { code: 'COP 2800', title: 'JAVA', sub: 'PROGRAMMING', author: 'LIANG', ed: '12th Ed', bg: '#15345e', accent: '#eab308', text: '#f8fafc', motif: 'code', used: true, serif: false },
  { code: 'COP 1334', title: 'JAVASCRIPT', sub: 'FIELD NOTES', author: 'FREER', ed: 'Lab Ed', bg: '#323f8c', accent: '#38bdf8', text: '#f8fafc', motif: 'code', used: false, serif: false },
  { code: 'MAC 2311', title: 'CALCULUS', sub: 'EARLY TRANSCENDENTALS', author: 'STEWART', ed: '9th Ed', bg: '#7b1d28', accent: '#f5c451', text: '#fefce8', motif: 'wave', used: true, serif: true },
  { code: 'BSC 2010', title: 'BIOLOGY', sub: 'PRINCIPLES OF LIFE', author: 'CAMPBELL', ed: '11th Ed', bg: '#1b5540', accent: '#86efac', text: '#f8fafc', motif: 'leaf', used: true, serif: false },
  { code: 'CHM 1045', title: 'CHEMISTRY', sub: 'MOLECULAR APPROACH', author: 'TRO', ed: '6th Ed', bg: '#155468', accent: '#fbbf24', text: '#f8fafc', motif: 'hex', used: false, serif: false },
  { code: 'ENC 1101', title: 'RHETORIC', sub: '& COMPOSITION', author: 'LUNSFORD', ed: 'MDC Ed', bg: '#a34028', accent: '#f5ebd6', text: '#fff8ec', motif: 'band', used: false, serif: true },
  { code: 'PGY 1800', title: 'CAMPUS', sub: 'PHOTOGRAPHY', author: 'KIM', ed: 'Field Guide', bg: '#3b6645', accent: '#fde68a', text: '#f8fafc', motif: 'lens', used: false, serif: false },
  { code: 'ACG 2021', title: 'FINANCIAL', sub: 'ACCOUNTING', author: 'WEYGANDT', ed: '10th Ed', bg: '#283446', accent: '#d4a64a', text: '#f8fafc', motif: 'bars', used: true, serif: false },
  { code: 'PSY 2012', title: 'PSYCHOLOGY', sub: 'MIND & BEHAVIOR', author: 'MYERS', ed: '13th Ed', bg: '#572a5e', accent: '#fda4af', text: '#fdf2f8', motif: 'arc', used: false, serif: false },
  { code: 'ECO 2013', title: 'MACRO', sub: 'ECONOMICS', author: 'MANKIW', ed: '8th Ed', bg: '#1d4ba8', accent: '#93c5fd', text: '#f8fafc', motif: 'bars', used: true, serif: false },
  { code: 'STA 2023', title: 'STATISTICS', sub: 'DATA & DECISIONS', author: 'TRIOLA', ed: '14th Ed', bg: '#9b4a16', accent: '#fde68a', text: '#fffbeb', motif: 'bars', used: true, serif: false },
  { code: 'AMH 2020', title: 'MIAMI', sub: 'HISTORY & CULTURE', author: 'GEORGE', ed: 'South FL', bg: '#dfd2ba', accent: '#123a6d', text: '#162338', motif: 'palm', used: false, serif: true },
  { code: 'NUR 1025', title: 'NURSING', sub: 'FUNDAMENTALS', author: 'POTTER', ed: 'Clinical', bg: '#e9eef4', accent: '#c82333', text: '#0f2544', motif: 'cross', used: false, serif: false },
  { code: 'SPN 2340', title: 'ESPAÑOL', sub: 'HERITAGE SPEAKERS', author: 'VALDÉS', ed: '4th Ed', bg: '#9d2832', accent: '#facc15', text: '#fffbeb', motif: 'band', used: true, serif: true },
  { code: 'PHI 2604', title: 'ETHICS', sub: '& CRITICAL THINKING', author: 'VAUGHN', ed: '7th Ed', bg: '#3c556e', accent: '#e7dec8', text: '#f8fafc', motif: 'band', used: false, serif: true },
  { code: 'ARC 1126', title: 'TROPICAL', sub: 'MODERNISM', author: 'SHULMAN', ed: 'Kendall', bg: '#cfc4b0', accent: '#222b36', text: '#1b2028', motif: 'grid', used: false, serif: false },
];

let sharedBookAssets = null;
function getBookstoreBookAssets() {
  if (sharedBookAssets) return sharedBookAssets;

  // Shared striated cream paper page-block textures (top/bottom & fore-edge) with subtle cover lip shadow
  const makePageTex = (w, h, horizontalLines) => paint(w, h, (c, cw, ch) => {
    c.fillStyle = '#ede5d2';
    c.fillRect(0, 0, cw, ch);
    // Subtle aged cream paper warmth gradient across page block
    const g = c.createLinearGradient(0, 0, cw, ch);
    g.addColorStop(0, 'rgba(255,252,244,0.35)');
    g.addColorStop(0.5, 'rgba(180,156,120,0.06)');
    g.addColorStop(1, 'rgba(120,98,70,0.22)');
    c.fillStyle = g;
    c.fillRect(0, 0, cw, ch);
    // Fine individual page-sheet striations
    const count = horizontalLines ? 44 : 28;
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const alpha = 0.06 + ((i * 7) % 5) * 0.025;
      c.fillStyle = `rgba(92,76,54,${alpha.toFixed(3)})`;
      if (horizontalLines) c.fillRect(6, t * ch, cw - 12, 1.3);
      else c.fillRect(t * cw, 0, 1.5, ch);
    }
    // Dark hardcover board overhang edges on left & right (book cover thickness framing the pages!)
    c.fillStyle = 'rgba(24,22,20,0.68)';
    c.fillRect(0, 0, 7, ch);
    c.fillRect(cw - 7, 0, 7, ch);
    c.fillStyle = 'rgba(65,52,36,0.28)';
    c.fillRect(7, 0, 5, ch);
    c.fillRect(cw - 12, 0, 5, ch);
  });

  const pageTopMat = new THREE.MeshStandardMaterial({
    map: makePageTex(96, 128, false),
    roughness: 0.92,
    metalness: 0.0,
  });
  const pageForeMat = new THREE.MeshStandardMaterial({
    map: makePageTex(96, 256, false),
    roughness: 0.92,
    metalness: 0.0,
  });

  const drawMotif = (c, motif, accent, textCol, w, h) => {
    c.save();
    c.strokeStyle = accent;
    c.fillStyle = accent;
    if (motif === 'code') {
      c.globalAlpha = 0.28;
      c.font = 'bold 92px monospace';
      c.textAlign = 'center';
      c.fillText('{ }', w * 0.52, h * 0.72);
      c.globalAlpha = 0.7;
      for (let i = 0; i < 4; i++) {
        c.fillRect(36 + (i % 2) * 18, h * 0.58 + i * 16, 70 + (i * 23) % 78, 5);
      }
    } else if (motif === 'wave') {
      c.lineWidth = 4;
      c.globalAlpha = 0.72;
      for (let k = 0; k < 3; k++) {
        c.beginPath();
        for (let x = 26; x <= w - 20; x += 6) {
          const y = h * 0.68 + Math.sin(x * 0.045 + k * 0.9) * (24 - k * 5);
          if (x === 26) c.moveTo(x, y); else c.lineTo(x, y);
        }
        c.stroke();
      }
    } else if (motif === 'leaf') {
      c.globalAlpha = 0.42;
      c.beginPath();
      c.ellipse(w * 0.55, h * 0.68, 58, 30, -0.55, 0, pi * 2);
      c.fill();
      c.globalAlpha = 0.8;
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(w * 0.34, h * 0.78);
      c.lineTo(w * 0.74, h * 0.56);
      c.stroke();
    } else if (motif === 'hex') {
      c.lineWidth = 4;
      c.globalAlpha = 0.68;
      for (const [cx, cy, r] of [[w * 0.44, h * 0.66, 30], [w * 0.64, h * 0.72, 24]]) {
        c.beginPath();
        for (let a = 0; a < 6; a++) {
          const ang = (a / 6) * pi * 2;
          const px = cx + Math.cos(ang) * r, py = cy + Math.sin(ang) * r;
          if (a === 0) c.moveTo(px, py); else c.lineTo(px, py);
        }
        c.closePath(); c.stroke();
      }
    } else if (motif === 'lens') {
      c.lineWidth = 4;
      c.globalAlpha = 0.7;
      c.beginPath(); c.arc(w * 0.54, h * 0.68, 42, 0, pi * 2); c.stroke();
      c.beginPath(); c.arc(w * 0.54, h * 0.68, 22, 0, pi * 2); c.stroke();
      c.beginPath();
      c.moveTo(w * 0.54 - 56, h * 0.68); c.lineTo(w * 0.54 + 56, h * 0.68);
      c.moveTo(w * 0.54, h * 0.68 - 56); c.lineTo(w * 0.54, h * 0.68 + 56);
      c.stroke();
    } else if (motif === 'bars') {
      c.globalAlpha = 0.62;
      const hs = [34, 58, 46, 78, 64, 92];
      hs.forEach((bh, idx) => {
        c.fillRect(36 + idx * 32, h * 0.79 - bh, 20, bh);
      });
    } else if (motif === 'arc') {
      c.lineWidth = 6;
      c.globalAlpha = 0.55;
      for (let r = 24; r <= 72; r += 16) {
        c.beginPath(); c.arc(w * 0.54, h * 0.72, r, -pi * 0.85, pi * 0.15); c.stroke();
      }
    } else if (motif === 'palm') {
      c.lineWidth = 4;
      c.globalAlpha = 0.55;
      c.beginPath(); c.moveTo(w * 0.54, h * 0.82); c.quadraticCurveTo(w * 0.50, h * 0.68, w * 0.56, h * 0.56); c.stroke();
      for (let f = -3; f <= 3; f++) {
        c.beginPath(); c.moveTo(w * 0.56, h * 0.57);
        c.quadraticCurveTo(w * 0.56 + f * 18, h * 0.50, w * 0.56 + f * 26, h * 0.60 + Math.abs(f) * 4);
        c.stroke();
      }
    } else if (motif === 'cross') {
      c.globalAlpha = 0.78;
      c.fillRect(w * 0.48, h * 0.56, 26, 74);
      c.fillRect(w * 0.36, h * 0.65, 86, 24);
    } else if (motif === 'grid') {
      c.lineWidth = 2.5;
      c.globalAlpha = 0.42;
      for (let gx = 32; gx < w - 16; gx += 26) { c.beginPath(); c.moveTo(gx, h * 0.55); c.lineTo(gx, h * 0.81); c.stroke(); }
      for (let gy = h * 0.55; gy <= h * 0.82; gy += 22) { c.beginPath(); c.moveTo(32, gy); c.lineTo(w - 18, gy); c.stroke(); }
    } else {
      c.globalAlpha = 0.25;
      c.fillRect(26, h * 0.57, w - 42, 6);
      c.fillRect(26, h * 0.78, w - 42, 3);
      c.globalAlpha = 0.6;
      c.strokeStyle = textCol;
      c.lineWidth = 2;
      c.strokeRect(32, h * 0.60, w - 54, h * 0.16);
    }
    c.restore();
  };

  const materialSets = BOOKSTORE_TITLES.map((spec) => {
    const fontFamily = spec.serif ? 'Georgia, serif' : 'Arial, sans-serif';
    // 1. Front Cover (+X face)
    const frontTex = paint(256, 384, (c, cw, ch) => {
      c.fillStyle = spec.bg;
      c.fillRect(0, 0, cw, ch);
      // Subtle paper sheen & cloth vignette
      const grad = c.createLinearGradient(0, 0, cw, ch);
      grad.addColorStop(0, 'rgba(255,255,255,0.14)');
      grad.addColorStop(0.5, 'rgba(255,255,255,0.0)');
      grad.addColorStop(1, 'rgba(0,0,0,0.22)');
      c.fillStyle = grad;
      c.fillRect(0, 0, cw, ch);
      // Accent top bar & left spine-hinge crease groove (makes 3D books instantly tactile!)
      c.fillStyle = spec.accent;
      c.fillRect(14, 0, cw - 14, 14);
      const hinge = c.createLinearGradient(0, 0, 22, 0);
      hinge.addColorStop(0, 'rgba(0,0,0,0.42)');
      hinge.addColorStop(0.45, 'rgba(0,0,0,0.12)');
      hinge.addColorStop(0.65, 'rgba(255,255,255,0.18)');
      hinge.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = hinge;
      c.fillRect(0, 0, 22, ch);
      // Course code pill at upper-left
      c.fillStyle = spec.accent;
      c.fillRect(30, 34, 108, 28);
      c.fillStyle = (spec.bg === '#dfd2ba' || spec.bg === '#e9eef4' || spec.bg === '#cfc4b0') ? '#f8fafc' : '#0f172a';
      c.font = '900 17px Arial';
      c.textAlign = 'center';
      c.fillText(spec.code, 84, 54);
      // Edition tag at upper-right
      c.fillStyle = spec.text;
      c.globalAlpha = 0.78;
      c.font = 'bold 15px Arial';
      c.textAlign = 'right';
      c.fillText(spec.ed, cw - 20, 54);
      c.globalAlpha = 1;
      // Bold Title & Subtitle
      c.fillStyle = spec.text;
      c.textAlign = 'left';
      c.font = `900 34px ${fontFamily}`;
      c.fillText(spec.title, 30, 118, cw - 48);
      c.font = `bold 17px ${fontFamily}`;
      c.globalAlpha = 0.88;
      c.fillText(spec.sub, 30, 148, cw - 48);
      c.globalAlpha = 1;
      c.fillStyle = spec.accent;
      c.fillRect(30, 162, 64, 4);
      // Subject cover graphic
      drawMotif(c, spec.motif, spec.accent, spec.text, cw, ch);
      // Author & publisher footer
      c.fillStyle = spec.text;
      c.globalAlpha = 0.85;
      c.font = `bold 17px ${fontFamily}`;
      c.fillText(spec.author, 30, ch - 42);
      c.globalAlpha = 0.62;
      c.font = '13px Arial';
      c.fillText('MDC KENDALL BOOKSTORE', 30, ch - 20);
      c.globalAlpha = 1;
      // Iconic college bookstore yellow "USED" corner sticker!
      if (spec.used) {
        c.save();
        c.translate(cw - 48, ch - 52);
        c.rotate(-0.18);
        c.fillStyle = '#facc15';
        c.fillRect(-34, -18, 68, 36);
        c.strokeStyle = '#a16207';
        c.lineWidth = 2;
        c.strokeRect(-34, -18, 68, 36);
        c.fillStyle = '#111827';
        c.font = '900 18px Arial';
        c.textAlign = 'center';
        c.fillText('USED', 0, 7);
        c.restore();
      }
    });

    // 2. Book Spine (+Z face) — curved shading, horizontal foil bands, vertical typography & USED band!
    const spineTex = paint(96, 384, (c, cw, ch) => {
      c.fillStyle = spec.bg;
      c.fillRect(0, 0, cw, ch);
      // Subtle cylindrical spine highlight & dark binding creases on edges
      const curve = c.createLinearGradient(0, 0, cw, 0);
      curve.addColorStop(0, 'rgba(0,0,0,0.40)');
      curve.addColorStop(0.14, 'rgba(255,255,255,0.06)');
      curve.addColorStop(0.42, 'rgba(255,255,255,0.16)');
      curve.addColorStop(0.84, 'rgba(0,0,0,0.08)');
      curve.addColorStop(1, 'rgba(0,0,0,0.42)');
      c.fillStyle = curve;
      c.fillRect(0, 0, cw, ch);
      // Top & bottom headband caps + embossed publisher bands
      c.fillStyle = spec.accent;
      c.fillRect(0, 14, cw, 8);
      c.fillRect(0, 28, cw, 3);
      c.fillRect(0, ch - 46, cw, 4);
      // Author/Course top label
      c.fillStyle = spec.text;
      c.font = 'bold 16px Arial';
      c.textAlign = 'center';
      c.fillText(spec.code.split(' ')[0], cw * 0.5, 54, cw - 12);
      // Vertical American-style spine title (reads top-to-bottom standing, left-to-right stacked flat!)
      c.save();
      c.translate(cw * 0.5, ch * 0.49);
      c.rotate(pi / 2);
      c.fillStyle = spec.text;
      c.font = `900 26px ${fontFamily}`;
      c.textAlign = 'center';
      c.fillText(`${spec.title} · ${spec.author}`, 0, 9, 232);
      c.restore();
      // Iconic wrap-around yellow "USED" textbook sticker near bottom of spine!
      if (spec.used) {
        c.fillStyle = '#facc15';
        c.fillRect(4, ch - 94, cw - 8, 34);
        c.fillStyle = '#111827';
        c.font = '900 20px Arial';
        c.textAlign = 'center';
        c.fillText('USED', cw * 0.5, ch - 70);
      }
      // Small publisher colophon mark at foot
      c.fillStyle = spec.text;
      c.globalAlpha = 0.72;
      c.font = 'bold 14px Arial';
      c.textAlign = 'center';
      c.fillText(spec.code.split(' ')[1] || 'MDC', cw * 0.5, ch - 18);
      c.globalAlpha = 1;
    });

    // 3. Back Cover (-X face) — matching cloth color + subtle blurb lines + white ISBN barcode
    const backTex = paint(128, 192, (c, cw, ch) => {
      c.fillStyle = spec.bg;
      c.fillRect(0, 0, cw, ch);
      c.fillStyle = 'rgba(0,0,0,0.16)';
      c.fillRect(cw - 10, 0, 10, ch);
      c.fillStyle = spec.text;
      c.globalAlpha = 0.25;
      for (let l = 0; l < 6; l++) c.fillRect(16, 26 + l * 11, cw - 36 - (l % 3) * 14, 4);
      c.globalAlpha = 1;
      // Crisp white ISBN barcode box at lower-left
      c.fillStyle = '#f8fafc';
      c.fillRect(16, ch - 44, 52, 28);
      c.fillStyle = '#111827';
      for (let b = 0; b < 15; b++) c.fillRect(20 + b * 3, ch - 40, (b % 3 === 0 ? 2 : 1), 19);
    });

    const frontMat = new THREE.MeshStandardMaterial({ map: frontTex, roughness: 0.54, metalness: 0.04 });
    const backMat = new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.62, metalness: 0.03 });
    const spineMat = new THREE.MeshStandardMaterial({ map: spineTex, roughness: 0.58, metalness: 0.04 });
    // BoxGeometry face order: [+X frontCover, -X backCover, +Y pageTop, -Y pageBottom, +Z spine, -Z pageFore]
    return [frontMat, backMat, pageTopMat, pageTopMat, spineMat, pageForeMat];
  });

  sharedBookAssets = { materialSets, count: BOOKSTORE_TITLES.length, pageTopMat, pageForeMat };
  return sharedBookAssets;
}

const LIBRARY_TITLES = [
  { call: 'QA 76.7', title: 'ALGORITHMS', sub: 'DESIGN & ANALYSIS', author: 'CORMEN', bg: '#1e324a', accent: '#d4af37', text: '#f8fafc', serif: true, motif: 'grid' },
  { call: 'F 319.M6', title: 'MIAMI', sub: 'MAGIC CITY CHRONICLES', author: 'MUIR', bg: '#7b2d26', accent: '#e7d5a8', text: '#fdf6e3', serif: true, motif: 'palm' },
  { call: 'QH 308', title: 'EVERGLADES', sub: 'RIVER OF GRASS', author: 'DOUGLAS', bg: '#1f4f3c', accent: '#c9d99e', text: '#f4f7f0', serif: true, motif: 'leaf' },
  { call: 'NA 735', title: 'BRUTALISM', sub: 'TROPICAL CONCRETE', author: 'CANDELA', bg: '#5a5853', accent: '#e2d9c8', text: '#f8fafc', serif: false, motif: 'grid' },
  { call: 'PQ 7081', title: 'LATIN AM.', sub: 'MODERN FICTION', author: 'BORGES', bg: '#6e2638', accent: '#e5c171', text: '#fff8eb', serif: true, motif: 'band' },
  { call: 'PN 1995', title: 'CINEMA', sub: 'WORLD FILM HISTORY', author: 'BORDWELL', bg: '#272f3d', accent: '#93c5fd', text: '#f8fafc', serif: false, motif: 'lens' },
  { call: 'HF 5635', title: 'ECONOMICS', sub: 'GLOBAL MARKETS', author: 'KRUGMAN', bg: '#224566', accent: '#e5c171', text: '#f8fafc', serif: true, motif: 'bars' },
  { call: 'BF 121', title: 'COGNITION', sub: 'MIND & MEMORY', author: 'KAHNEMAN', bg: '#4e3357', accent: '#e9d5ff', text: '#faf5ff', serif: true, motif: 'arc' },
  { call: 'QD 31', title: 'CHEMISTRY', sub: 'CRC HANDBOOK', author: 'LIDE', bg: '#8a3c24', accent: '#f3d9a4', text: '#fffbeb', serif: true, motif: 'hex' },
  { call: 'B 72', title: 'PHILOSOPHY', sub: 'HISTORY OF IDEAS', author: 'RUSSELL', bg: '#384b44', accent: '#decba4', text: '#f8f5ee', serif: true, motif: 'band' },
  { call: 'R 131', title: 'ANATOMY', sub: 'CLINICAL ATLAS', author: 'NETTER', bg: '#1d4459', accent: '#f59e0b', text: '#f8fafc', serif: false, motif: 'cross' },
  { call: 'E 178', title: 'AMERICAS', sub: 'ATLANTIC CROSSROADS', author: 'FONER', bg: '#8a6b3d', accent: '#f6ebd6', text: '#fffbeb', serif: true, motif: 'band' },
  { call: 'ML 3521', title: 'SON & JAZZ', sub: 'CARIBBEAN RHYTHMS', author: 'SUBLETTE', bg: '#914325', accent: '#fde68a', text: '#fffbeb', serif: true, motif: 'wave' },
  { call: 'QC 21', title: 'PHYSICS', sub: 'FEYNMAN LECTURES', author: 'FEYNMAN', bg: '#8b1e24', accent: '#f3e5ab', text: '#fffbeb', serif: true, motif: 'wave' },
  { call: 'PR 1109', title: 'ANTHOLOGY', sub: 'WORLD LITERATURE', author: 'NORTON', bg: '#d8ceb9', accent: '#1e3a5f', text: '#1b2430', serif: true, motif: 'band' },
  { call: 'Q 335', title: 'ARTIFICIAL', sub: 'INTELLIGENCE', author: 'NORVIG', bg: '#183c54', accent: '#5eead4', text: '#f8fafc', serif: false, motif: 'code' },
];

let sharedLibraryBookAssets = null;
function getLibraryBookAssets() {
  if (sharedLibraryBookAssets) return sharedLibraryBookAssets;
  const { pageTopMat, pageForeMat } = getBookstoreBookAssets();

  const materialSets = LIBRARY_TITLES.map((spec) => {
    const fontFamily = spec.serif ? 'Georgia, serif' : 'Arial, sans-serif';
    // 1. Scholarly Cloth/Archival Front Cover (+X)
    const frontTex = paint(256, 384, (c, cw, ch) => {
      c.fillStyle = spec.bg;
      c.fillRect(0, 0, cw, ch);
      // Subtle woven buckram cloth sheen & spine hinge crease
      const g = c.createLinearGradient(0, 0, cw, ch);
      g.addColorStop(0, 'rgba(255,255,255,0.10)');
      g.addColorStop(1, 'rgba(0,0,0,0.24)');
      c.fillStyle = g; c.fillRect(0, 0, cw, ch);
      const hinge = c.createLinearGradient(0, 0, 20, 0);
      hinge.addColorStop(0, 'rgba(0,0,0,0.44)');
      hinge.addColorStop(0.55, 'rgba(255,255,255,0.14)');
      hinge.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = hinge; c.fillRect(0, 0, 20, ch);
      // Embossed archival double border
      c.strokeStyle = spec.accent;
      c.lineWidth = 3;
      c.strokeRect(28, 22, cw - 46, ch - 44);
      c.globalAlpha = 0.45;
      c.lineWidth = 1.5;
      c.strokeRect(34, 28, cw - 58, ch - 56);
      c.globalAlpha = 1;
      // Title & subtitle
      c.fillStyle = spec.text;
      c.textAlign = 'center';
      c.font = `900 30px ${fontFamily}`;
      c.fillText(spec.title, cw * 0.52, 114, cw - 78);
      c.fillStyle = spec.accent;
      c.fillRect(cw * 0.52 - 42, 128, 84, 3);
      c.fillStyle = spec.text;
      c.globalAlpha = 0.85;
      c.font = `bold 16px ${fontFamily}`;
      c.fillText(spec.sub, cw * 0.52, 158, cw - 78);
      // Subtle center medallion emblem
      c.globalAlpha = 0.35;
      c.strokeStyle = spec.accent;
      c.lineWidth = 3;
      c.beginPath(); c.arc(cw * 0.52, 232, 34, 0, pi * 2); c.stroke();
      c.beginPath(); c.arc(cw * 0.52, 232, 24, 0, pi * 2); c.stroke();
      c.globalAlpha = 0.85;
      c.fillStyle = spec.text;
      c.font = `bold 18px ${fontFamily}`;
      c.fillText(spec.author, cw * 0.52, ch - 76, cw - 78);
      c.globalAlpha = 0.6;
      c.font = '12px Arial';
      c.fillText('MDC LEARNING COMMONS', cw * 0.52, ch - 44);
      c.globalAlpha = 1;
    });

    // 2. Scholarly Library Spine (+Z) — foil bands + vertical serif title + authentic white LC call-number sticker!
    const spineTex = paint(96, 384, (c, cw, ch) => {
      c.fillStyle = spec.bg;
      c.fillRect(0, 0, cw, ch);
      const curve = c.createLinearGradient(0, 0, cw, 0);
      curve.addColorStop(0, 'rgba(0,0,0,0.42)');
      curve.addColorStop(0.18, 'rgba(255,255,255,0.08)');
      curve.addColorStop(0.45, 'rgba(255,255,255,0.16)');
      curve.addColorStop(0.84, 'rgba(0,0,0,0.10)');
      curve.addColorStop(1, 'rgba(0,0,0,0.44)');
      c.fillStyle = curve; c.fillRect(0, 0, cw, ch);
      // Embossed gold/silver archival double spine ribs
      c.fillStyle = spec.accent;
      c.fillRect(0, 20, cw, 4);
      c.fillRect(0, 30, cw, 2);
      c.fillRect(0, ch - 110, cw, 3);
      c.fillRect(0, ch - 102, cw, 2);
      // Vertical title & author
      c.save();
      c.translate(cw * 0.5, ch * 0.41);
      c.rotate(pi / 2);
      c.fillStyle = spec.text;
      c.font = `900 24px ${fontFamily}`;
      c.textAlign = 'center';
      c.fillText(`${spec.title} · ${spec.author}`, 0, 8, 224);
      c.restore();
      // Authentic white Library of Congress call-number sticker near spine base!
      c.fillStyle = '#f6f4ec';
      c.fillRect(10, ch - 84, cw - 20, 56);
      c.strokeStyle = 'rgba(30,41,59,0.22)';
      c.lineWidth = 2;
      c.strokeRect(10, ch - 84, cw - 20, 56);
      const parts = spec.call.split(' ');
      c.fillStyle = '#111827';
      c.font = 'bold 17px monospace';
      c.textAlign = 'center';
      c.fillText(parts[0] || 'QA', cw * 0.5, ch - 60, cw - 26);
      c.font = 'bold 15px monospace';
      c.fillText(parts[1] || '76', cw * 0.5, ch - 38, cw - 26);
    });

    // 3. Matching Scholarly Cloth Back Cover (-X)
    const backTex = paint(128, 192, (c, cw, ch) => {
      c.fillStyle = spec.bg;
      c.fillRect(0, 0, cw, ch);
      c.fillStyle = 'rgba(0,0,0,0.16)';
      c.fillRect(cw - 10, 0, 10, ch);
      // Small white library barcode sticker at upper-left
      c.fillStyle = '#f8fafc';
      c.fillRect(16, 18, 52, 20);
      c.fillStyle = '#111827';
      for (let b = 0; b < 14; b++) c.fillRect(20 + b * 3, 21, b % 3 === 0 ? 2 : 1, 13);
    });

    const frontMat = new THREE.MeshStandardMaterial({ map: frontTex, roughness: 0.72, metalness: 0.03 });
    const backMat = new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.76, metalness: 0.02 });
    const spineMat = new THREE.MeshStandardMaterial({ map: spineTex, roughness: 0.68, metalness: 0.04 });
    return [frontMat, backMat, pageTopMat, pageTopMat, spineMat, pageForeMat];
  });

  sharedLibraryBookAssets = { materialSets, count: LIBRARY_TITLES.length };
  return sharedLibraryBookAssets;
}

const APPAREL_STYLES = [
  { name: 'MDC SHARKS', sub: 'KENDALL', bg: '#133464', ink: '#f8fafc', accent: '#facc15', hoodie: false },
  { name: 'SHARKS', sub: 'EST. 1960', bg: '#e6b128', ink: '#10284e', accent: '#10284e', hoodie: false },
  { name: 'MIAMI DADE', sub: 'LAGOON ED.', bg: '#129b94', ink: '#f8fafc', accent: '#fef08a', hoodie: false },
  { name: 'MDC KENDALL', sub: 'SHARKS', bg: '#e5e9ef', ink: '#123466', accent: '#2563eb', hoodie: false },
  { name: 'SHARKS', sub: 'FLEECE', bg: '#1e2530', ink: '#f8fafc', accent: '#38bdf8', hoodie: true },
  { name: 'MIAMI DADE', sub: 'COLLEGE', bg: '#1b4aa6', ink: '#f8fafc', accent: '#fde047', hoodie: true },
];

let sharedApparelAssets = null;
function getBookstoreApparelAssets() {
  if (sharedApparelAssets) return sharedApparelAssets;
  const sets = APPAREL_STYLES.map((st) => {
    // Top face of a folded shirt/hoodie (+Y): woven cotton/fleece knit + collar rib + varsity chest print + fold shadows!
    const topTex = paint(256, 320, (c, cw, ch) => {
      c.fillStyle = st.bg;
      c.fillRect(0, 0, cw, ch);
      // Soft perimeter pillow shading so each folded garment feels plush & rounded
      const edgeL = c.createLinearGradient(0, 0, 28, 0);
      edgeL.addColorStop(0, 'rgba(0,0,0,0.30)'); edgeL.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = edgeL; c.fillRect(0, 0, 28, ch);
      const edgeR = c.createLinearGradient(cw - 28, 0, cw, 0);
      edgeR.addColorStop(0, 'rgba(0,0,0,0)'); edgeR.addColorStop(1, 'rgba(0,0,0,0.30)');
      c.fillStyle = edgeR; c.fillRect(cw - 28, 0, 28, ch);
      const edgeT = c.createLinearGradient(0, 0, 0, 24);
      edgeT.addColorStop(0, 'rgba(0,0,0,0.24)'); edgeT.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = edgeT; c.fillRect(0, 0, cw, 24);
      const edgeB = c.createLinearGradient(0, ch - 26, 0, ch);
      edgeB.addColorStop(0, 'rgba(0,0,0,0)'); edgeB.addColorStop(1, 'rgba(0,0,0,0.28)');
      c.fillStyle = edgeB; c.fillRect(0, ch - 26, cw, 26);
      // Subtle woven fabric heather grain
      for (let i = 0; i < 650; i++) {
        c.fillStyle = i % 2 ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.05)';
        c.fillRect((i * 47) % cw, (i * 83) % ch, 3, 2);
      }
      // Subtle vertical sleeve-fold crease shadows on left & right thirds
      c.fillStyle = 'rgba(0,0,0,0.12)';
      c.fillRect(36, 18, 3, ch - 36);
      c.fillRect(cw - 39, 18, 3, ch - 36);
      // Ribbed crewneck collar arc (or hoodie collar & drawcord laces!) at top edge
      c.strokeStyle = 'rgba(0,0,0,0.32)';
      c.lineWidth = 7;
      c.beginPath(); c.arc(cw * 0.5, 4, 48, 0.12 * pi, 0.88 * pi); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.16)';
      c.lineWidth = 3;
      c.beginPath(); c.arc(cw * 0.5, 4, 54, 0.14 * pi, 0.86 * pi); c.stroke();
      // Small woven neck size tag inside collar
      c.fillStyle = '#f8fafc';
      c.fillRect(cw * 0.5 - 12, 10, 24, 14);
      c.fillStyle = '#1e293b'; c.font = 'bold 9px Arial'; c.textAlign = 'center';
      c.fillText('MDC', cw * 0.5, 20);
      if (st.hoodie) {
        // Hoodie cotton drawstrings draping cleanly down from collar
        c.strokeStyle = '#f1f5f9'; c.lineWidth = 4;
        c.beginPath(); c.moveTo(cw * 0.44, 48); c.quadraticCurveTo(cw * 0.42, 86, cw * 0.45, 118); c.stroke();
        c.beginPath(); c.moveTo(cw * 0.56, 48); c.quadraticCurveTo(cw * 0.58, 84, cw * 0.54, 115); c.stroke();
      }
      // Crisp varsity chest screenprint graphic!
      c.fillStyle = st.ink;
      c.font = '900 32px Arial';
      c.textAlign = 'center';
      c.fillText(st.name, cw * 0.5, 174, cw - 44);
      c.fillStyle = st.accent;
      c.fillRect(cw * 0.5 - 56, 186, 112, 5);
      c.fillStyle = st.ink;
      c.globalAlpha = 0.86;
      c.font = 'bold 19px Arial';
      c.fillText(st.sub, cw * 0.5, 216, cw - 54);
      c.globalAlpha = 1;
    });

    // Folded side face (front/back/sides of a single folded garment): fabric knit + soft seam crease!
    const sideTex = paint(128, 48, (c, cw, ch) => {
      c.fillStyle = st.bg;
      c.fillRect(0, 0, cw, ch);
      const g = c.createLinearGradient(0, 0, 0, ch);
      g.addColorStop(0, 'rgba(255,255,255,0.12)');
      g.addColorStop(0.45, 'rgba(0,0,0,0.02)');
      g.addColorStop(0.55, 'rgba(0,0,0,0.22)'); // inner fold pocket crease!
      g.addColorStop(0.65, 'rgba(255,255,255,0.06)');
      g.addColorStop(1, 'rgba(0,0,0,0.34)');
      c.fillStyle = g; c.fillRect(0, 0, cw, ch);
      for (let i = 0; i < 160; i++) {
        c.fillStyle = i % 2 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.05)';
        c.fillRect((i * 29) % cw, (i * 19) % ch, 2, 2);
      }
    });

    const topMat = new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.86, metalness: 0.0 });
    const sideMat = new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.90, metalness: 0.0 });
    // BoxGeometry face order: [+X, -X, +Y top, -Y bottom, +Z, -Z]
    return [sideMat, sideMat, topMat, sideMat, sideMat, sideMat];
  });

  // Embroidered "MDC" badge texture for baseball caps & backpacks
  const patchTex = paint(128, 64, (c, cw, ch) => {
    c.fillStyle = '#0f2847'; c.fillRect(0, 0, cw, ch);
    c.strokeStyle = '#facc15'; c.lineWidth = 4; c.strokeRect(3, 3, cw - 6, ch - 6);
    c.fillStyle = '#f8fafc'; c.font = '900 34px Arial'; c.textAlign = 'center';
    c.fillText('MDC', cw * 0.5, 44);
  });
  const patchMat = new THREE.MeshStandardMaterial({ map: patchTex, roughness: 0.72 });
  const capDomeGeo = new THREE.SphereGeometry(0.105, 14, 10, 0, pi * 2, 0, pi * 0.54);
  const capBrimGeo = new THREE.CylinderGeometry(0.105, 0.112, 0.012, 14, 1, false, -pi * 0.42, pi * 0.84);

  sharedApparelAssets = { sets, count: APPAREL_STYLES.length, patchMat, capDomeGeo, capBrimGeo };
  return sharedApparelAssets;
}


// Batch rigid pieces per wing. Each mobile chair owns a small range of
// instance matrices so pushing one never rebuilds the rest of the furniture.
function furniture(group) {
  const shade=new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,map:paint(64,64,c=>{
    const grad=c.createRadialGradient(32,32,0,32,32,32);
    grad.addColorStop(0,'#1814259c');grad.addColorStop(.56,'#18142540');grad.addColorStop(1,'#18142500');
    c.fillStyle=grad;c.fillRect(0,0,64,64);
  })});
  const batches=new Map(), tmp=new THREE.Object3D();
  const mat=new THREE.MeshStandardMaterial({roughness:.78});
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 roomP;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nroomP=(instanceMatrix*vec4(position,1.)).xyz;');
    shader.fragmentShader='varying vec3 roomP;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 n=inverseTransformDirection(normal,viewMatrix);
      float pool=.06*cos(roomP.x*2.4)*cos(roomP.z*2.4);
      float light=(.67+.19*n.y+.085*n.x+pool)*(.65+.35*smoothstep(0.,.55,roomP.y));
      outgoingLight=diffuseColor.rgb * light + outgoingLight*.12;
      if(diffuseColor.r>.995 && diffuseColor.g>.995) outgoingLight=vec3(1.28,1.28,1.22);
      #include <opaque_fragment>
    `);
  };
  function box(x,y,z,w,h,d,color,yaw=0,geometry=cube,tilt=0,chair=null) {
    if(!batches.has(geometry)) batches.set(geometry,{items:[]});
    const batch=batches.get(geometry);
    tmp.position.set(x,y,z); tmp.scale.set(w,h,d); tmp.rotation.set(tilt,yaw,0,'YXZ');
    tmp.updateMatrix();
    const item={matrix:tmp.matrix.clone(),color:new THREE.Color(color),index:batch.items.length,batch};
    batch.items.push(item);
    if(chair) chair.parts.push(item);
  }
  const out=new THREE.Matrix4();
  function place(c) {
    tmp.position.set(c.x,0,c.z); tmp.scale.setScalar(1);
    tmp.rotation.set(0,c.yaw,0); tmp.updateMatrix();
    for(const item of c.parts) {
      const mesh=item.batch.mesh;
      mesh.setMatrixAt(item.index,out.multiplyMatrices(tmp.matrix,item.matrix));
      mesh.instanceMatrix.needsUpdate=true;
    }
  }
  function build(chairs) {
    for(const [geometry,batch] of batches) {
      const mesh=batch.mesh=new THREE.InstancedMesh(geometry,geometry===shadowPlane?shade:mat,batch.items.length);
      for(const item of batch.items) {
        mesh.setMatrixAt(item.index,item.matrix);
        mesh.setColorAt(item.index,item.color);
      }
      group.add(mesh);
    }
    for(const c of chairs) place(c);
  }
  return {box,build,place};
}

export function buildSuite(wing) {
  const group=new THREE.Group();
  const {box,place,build}=furniture(group);
  const blocks=[],rooms=[],chairs=[],corkboards=[],terminals=[];
  const total=wing.rooms.reduce((sum,r)=>sum+r[1]+.18,0);
  function solid(x,z,w,d,wall=false) { blocks.push({x,z,w,d,wall}); }

  // Hidden 1984 IBM 5151 Green-Phosphor CRT Computing Terminal ("MDCC South Campus · Est. 1984")
  function retroTerminal({ id, roomId, label: termLabel, x, z, yaw = 0 }) {
    const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
    const toW = (lx, lz) => [x + lx * cosY + lz * sinY, z - lx * sinY + lz * cosY];
    const tBox = (lx, ly, lz, bw, bh, bd, col, geo = cube, tilt = 0) => {
      const [wx, wz] = toW(lx, lz);
      box(wx, ly, wz, bw, bh, bd, col, yaw, geo, tilt);
    };

    const deskTop = 0.76;
    const putty = 0xd6cfb9, puttyDark = 0xb9b096, charcoal = 0x20242b, walnutDesk = 0x7c5330;
    // 1. Vintage 1980s walnut-and-steel computer carrel desk + side modesty panels
    tBox(0, deskTop - 0.025, 0, 1.04, 0.05, 0.74, walnutDesk);
    tBox(-0.48, (deskTop - 0.05) * 0.5, 0, 0.045, deskTop - 0.05, 0.68, 0x333942);
    tBox(0.48, (deskTop - 0.05) * 0.5, 0, 0.045, deskTop - 0.05, 0.68, 0x333942);
    tBox(0, 0.44, -0.32, 0.94, 0.56, 0.035, 0x5c3e24);
    solid(x, z, 1.02, 0.88);
    // Brass museum heritage plaque mounted on the front desk apron ("EST. 1984 · MDCC COMPUTING")
    const [plX, plZ] = toW(0, 0.376);
    panel(group, plX, deskTop - 0.025, plZ, 0.54, 0.044, paint(384, 40, (c, cw, ch) => {
      c.fillStyle = '#291c10'; c.fillRect(0, 0, cw, ch);
      c.strokeStyle = '#d4a64a'; c.lineWidth = 3; c.strokeRect(2, 2, cw - 4, ch - 4);
      c.fillStyle = '#f5d278'; c.font = '900 18px monospace'; c.textAlign = 'center';
      c.fillText('EST. 1984  •  MDCC COMPUTING TERMINAL', cw * 0.5, 26, cw - 20);
    }), yaw);

    // 2. Classic 1984 IBM PC Putty-Beige Desktop Unit + Twin 5.25" Black Floppy Drives & Red LED!
    tBox(0, deskTop + 0.072, -0.07, 0.52, 0.144, 0.42, putty);
    tBox(0, deskTop + 0.072, 0.142, 0.49, 0.122, 0.012, puttyDark);
    // Left & right 5.25" floppy bays (black faceplates + disk slot + flip latch + glowing red LED!)
    for (const fx of [0.05, 0.19]) {
      tBox(fx, deskTop + 0.072, 0.149, 0.12, 0.072, 0.012, charcoal);
      tBox(fx, deskTop + 0.074, 0.156, 0.095, 0.009, 0.006, 0x0b0d11);
      tBox(fx + 0.018, deskTop + 0.072, 0.158, 0.022, 0.014, 0.012, 0x4b5563);
    }
    const [ledX, ledZ] = toW(0.23, 0.158);
    const driveLed = new THREE.Mesh(cube, new THREE.MeshBasicMaterial({ color: 0xff3b30 }));
    driveLed.position.set(ledX, deskTop + 0.052, ledZ);
    driveLed.scale.set(0.012, 0.008, 0.008);
    driveLed.rotation.y = yaw;
    group.add(driveLed);
    // Left front cooling vent louvers + IBM-style tiny metallic badge
    for (let v = 0; v < 5; v++) {
      tBox(-0.18 + v * 0.022, deskTop + 0.072, 0.149, 0.010, 0.085, 0.008, 0x8c846f);
    }
    tBox(-0.20, deskTop + 0.118, 0.149, 0.048, 0.022, 0.008, 0x1e3a8a);

    // 3. Iconic Chunky 1984 Beige CRT Monitor (IBM 5151) with Glowing Emerald Green-Phosphor Screen!
    const crtBase = deskTop + 0.144;
    tBox(0, crtBase + 0.018, -0.06, 0.34, 0.036, 0.28, puttyDark); // swivel pedestal
    tBox(0, crtBase + 0.185, -0.08, 0.39, 0.31, 0.34, putty, soft); // chunky front CRT cabinet
    tBox(0, crtBase + 0.185, -0.25, 0.27, 0.23, 0.16, puttyDark, soft); // tapered rear CRT tube housing
    tBox(0, crtBase + 0.192, 0.085, 0.34, 0.25, 0.024, charcoal); // recessed dark screen bezel
    // Brightness & contrast rotary knobs on right bezel
    tBox(0.165, crtBase + 0.10, 0.095, 0.020, 0.020, 0.018, 0x3b4048, tube);
    tBox(0.165, crtBase + 0.065, 0.095, 0.020, 0.020, 0.018, 0x3b4048, tube);

    // Crisp glowing 1984 green-phosphor CRT display canvas (scanlines + C:\KENDALL> prompt!)
    const crtTex = paint(384, 288, (c, cw, ch) => {
      const bg = c.createRadialGradient(cw * 0.5, ch * 0.5, 16, cw * 0.5, ch * 0.5, cw * 0.65);
      bg.addColorStop(0, '#072a16');
      bg.addColorStop(0.75, '#03190d');
      bg.addColorStop(1, '#010b06');
      c.fillStyle = bg;
      c.fillRect(0, 0, cw, ch);
      c.fillStyle = '#39ff88';
      c.shadowColor = '#22c55e';
      c.shadowBlur = 8;
      c.font = 'bold 17px monospace';
      c.textAlign = 'left';
      c.fillText('MDCC-DOS v2.11 (1984)', 22, 40);
      c.fillText('KENDALL SOUTH CAMPUS', 22, 66);
      c.fillStyle = '#22d37a';
      c.fillRect(22, 80, cw - 44, 2);
      c.fillStyle = '#4ade80';
      c.font = 'bold 16px monospace';
      c.fillText('640K RAM OK', 22, 112);
      c.fillText('A:\\> DIR', 22, 142);
      c.fillText('  PARKING .EXE', 22, 168);
      c.fillText('  HISTORY .TXT', 22, 194);
      c.fillText('  MAP     .ASC', 22, 220);
      c.fillStyle = '#86efac';
      c.fillText('C:\\KENDALL> _', 22, 256);
      c.shadowBlur = 0;
      // Subtle horizontal CRT phosphor scanlines
      c.fillStyle = 'rgba(0,0,0,0.24)';
      for (let y = 0; y < ch; y += 4) c.fillRect(0, y, cw, 1.5);
    });
    const [scrX, scrZ] = toW(0, 0.100);
    panel(group, scrX, crtBase + 0.192, scrZ, 0.305, 0.222, crtTex, yaw);

    // Subtle green phosphor desk-glow sheen inviting explorers from across the room!
    const [glX, glZ] = toW(0, 0.20);
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0x22c55e, transparent: true, opacity: 0.14, depthWrite: false,
    });
    const deskGlow = new THREE.Mesh(shadowPlane, glowMat);
    deskGlow.position.set(glX, deskTop + 0.004, glZ);
    deskGlow.scale.set(0.46, 1, 0.34);
    deskGlow.rotation.y = yaw;
    group.add(deskGlow);

    // 4. Chunky IBM Model F Mechanical Keyboard + 5.25" Black Floppy Disk ("PARKING.EXE")!
    tBox(0, deskTop + 0.022, 0.245, 0.44, 0.036, 0.175, putty, cube, 0.12);
    tBox(-0.165, deskTop + 0.042, 0.245, 0.075, 0.012, 0.13, 0x5c636e, cube, 0.12); // F1-F10 cluster
    tBox(0.03, deskTop + 0.042, 0.242, 0.28, 0.012, 0.13, 0xeae5d5, cube, 0.12); // ivory typing keys
    tBox(0.01, deskTop + 0.040, 0.295, 0.15, 0.012, 0.022, 0xeae5d5, cube, 0.12); // chunky spacebar
    // 5.25-inch black floppy disk resting beside the keyboard with white handwritten label!
    tBox(0.34, deskTop + 0.004, 0.21, 0.135, 0.006, 0.135, 0x16181d);
    tBox(0.34, deskTop + 0.008, 0.18, 0.112, 0.002, 0.036, 0xf8f5ec);
    // Vintage olive-brown desk stool tucked cleanly in front for flavor (non-blocking)
    const [chX, chZ] = toW(0, 0.72);
    box(chX, 0.23, chZ, 0.05, 0.46, 0.05, ink, yaw, tube);
    box(chX, 0.04, chZ, 0.42, 0.04, 0.42, ink, yaw, tube);
    box(chX, 0.46, chZ, 0.36, 0.06, 0.36, 0x5c4a38, yaw, tube);

    terminals.push({ id, roomId, label: termLabel, x, y: crtBase + 0.19, z, yaw });
  }

  // Live Alumni & Student Sticky-Note Corkboard (oak-framed physical 3D board whose canvas repaints live from Cloudflare KV!)
  const NOTE_PALETTE = {
    yellow: { fill: '#fef08a', edge: '#eab308', pin: '#dc2626' },
    pink:   { fill: '#fbcfe8', edge: '#ec4899', pin: '#2563eb' },
    mint:   { fill: '#bbf7d0', edge: '#22c55e', pin: '#d97706' },
    sky:    { fill: '#bae6fd', edge: '#0ea5e9', pin: '#dc2626' },
    peach:  { fill: '#fed7aa', edge: '#f97316', pin: '#1d4ed8' },
    cream:  { fill: '#f8f5eb', edge: '#c9bfa8', pin: '#059669' },
  };
  function corkboard({ id, roomId, title, subtitle, x, y, z, yaw = 0, bw = 1.72, bh = 1.16 }) {
    const nx = Math.sin(yaw), nz = Math.cos(yaw);
    const tx = Math.cos(yaw), tz = -Math.sin(yaw);
    // Warm mitered oak wood frame + subtle recessed backing + bottom aluminum pushpin ledge
    const frameThick = 0.068, frameDepth = 0.065;
    box(x + nx * 0.015, y, z + nz * 0.015, bw + frameThick * 2, bh + frameThick * 2, 0.032, 0x6b4728, yaw);
    box(x + nx * 0.034, y + bh * 0.5 + frameThick * 0.5, z + nz * 0.034, bw + frameThick * 2, frameThick, frameDepth, 0x8b5e34, yaw);
    box(x + nx * 0.034, y - bh * 0.5 - frameThick * 0.5, z + nz * 0.034, bw + frameThick * 2, frameThick, frameDepth, 0x8b5e34, yaw);
    box(x + nx * 0.034 - tx * (bw * 0.5 + frameThick * 0.5), y, z + nz * 0.034 - tz * (bw * 0.5 + frameThick * 0.5), frameThick, bh, frameDepth, 0x7d532d, yaw);
    box(x + nx * 0.034 + tx * (bw * 0.5 + frameThick * 0.5), y, z + nz * 0.034 + tz * (bw * 0.5 + frameThick * 0.5), frameThick, bh, frameDepth, 0x7d532d, yaw);
    // Sleek bottom pin-tray ledge with tiny colored pushpin dots
    box(x + nx * 0.075, y - bh * 0.5 - frameThick * 0.65, z + nz * 0.075, bw * 0.72, 0.022, 0.075, 0xa8b2bc, yaw);
    for (let p = -1; p <= 1; p++) {
      box(x + nx * 0.095 + tx * (p * 0.16), y - bh * 0.5 - frameThick * 0.42, z + nz * 0.095 + tz * (p * 0.16), 0.026, 0.026, 0.026, [0xdc2626, 0xeab308, 0x2563eb][p + 1], yaw, tube);
    }

    // Dynamic 1024x680 canvas repainted whenever live notes arrive or a player pins a new note!
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 680;
    const ctx = canvas.getContext('2d');
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;

    const wrapLines = (c, text, maxW, maxLines) => {
      const words = String(text || '').split(/\s+/).filter(Boolean);
      const lines = [];
      let cur = '';
      let truncated = false;
      for (let i = 0; i < words.length; i++) {
        const word = words[i];
        const test = cur ? `${cur} ${word}` : word;
        if (c.measureText(test).width <= maxW) {
          cur = test;
        } else {
          if (lines.length === maxLines - 1) {
            truncated = true;
            break;
          }
          if (cur) lines.push(cur);
          cur = word;
        }
      }
      if (cur && lines.length < maxLines) lines.push(cur);
      if (truncated && lines.length) {
        let last = lines[lines.length - 1];
        while (last.length > 4 && c.measureText(last + '…').width > maxW) {
          last = last.replace(/\s*\S+$/, '') || last.slice(0, -1);
        }
        lines[lines.length - 1] = last.replace(/[.,;:\-—\s]+$/, '') + '…';
      }
      return lines;
    };

    const repaint = (notes = []) => {
      const cw = canvas.width, ch = canvas.height;
      // 1. Warm speckled natural cork texture
      ctx.fillStyle = '#b98956';
      ctx.fillRect(0, 0, cw, ch);
      const corkGrad = ctx.createLinearGradient(0, 0, cw, ch);
      corkGrad.addColorStop(0, 'rgba(255,244,218,0.14)');
      corkGrad.addColorStop(0.5, 'rgba(130,82,36,0.06)');
      corkGrad.addColorStop(1, 'rgba(84,48,18,0.22)');
      ctx.fillStyle = corkGrad;
      ctx.fillRect(0, 0, cw, ch);
      let s = 31415;
      const rand = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
      for (let i = 0; i < 3800; i++) {
        ctx.fillStyle = i % 3 === 0 ? 'rgba(72,42,16,0.24)' : i % 2 === 0 ? 'rgba(240,206,158,0.20)' : 'rgba(132,84,40,0.18)';
        ctx.fillRect(rand() * cw, rand() * ch, 2 + rand() * 5, 2 + rand() * 4);
      }
      // Subtle inner oak frame shadow around perimeter
      ctx.strokeStyle = 'rgba(42,24,10,0.45)';
      ctx.lineWidth = 18;
      ctx.strokeRect(0, 0, cw, ch);

      // 2. Pinned MDC Navy-and-Gold Corkboard Header Strip
      ctx.save();
      ctx.fillStyle = 'rgba(24,14,6,0.28)';
      ctx.fillRect(92, 28, cw - 184, 72);
      ctx.fillStyle = '#0f2847';
      ctx.fillRect(86, 22, cw - 172, 72);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(86, 86, cw - 172, 8);
      ctx.fillStyle = '#f8fafc';
      ctx.font = '900 32px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(title.toUpperCase(), cw * 0.5, 58, cw - 230);
      ctx.fillStyle = '#bae6fd';
      ctx.font = 'bold 17px Arial';
      ctx.fillText(subtitle, cw * 0.5, 80, cw - 230);
      // Twin brass thumbtacks holding header strip
      for (const px of [112, cw - 112]) {
        ctx.fillStyle = '#d97706';
        ctx.beginPath(); ctx.arc(px, 42, 9, 0, pi * 2); ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath(); ctx.arc(px - 2, 39, 3.5, 0, pi * 2); ctx.fill();
      }
      ctx.restore();

      // 3. Render up to 12 real live sticky notes (4 cols x 3 rows) with natural tilts & pushpins!
      const shown = Array.isArray(notes) ? notes.slice(0, 12) : [];
      const cols = 4, rows = 3;
      const startX = 48, startY = 114;
      const cellW = (cw - 96) / cols;
      const cellH = (ch - 148) / rows;
      shown.forEach((note, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const pal = NOTE_PALETTE[note.color] || NOTE_PALETTE.yellow;
        const seedAng = ((idx * 37 + (note.author?.length || 3) * 13) % 11 - 5) * 0.014;
        const jx = (((idx * 19) % 9) - 4) * 3.2;
        const jy = (((idx * 23) % 7) - 3) * 2.8;
        const cx = startX + (col + 0.5) * cellW + jx;
        const cy = startY + (row + 0.5) * cellH + jy;
        const nw = 204, nh = 152;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(seedAng);
        // Drop shadow on cork
        ctx.fillStyle = 'rgba(28,16,6,0.34)';
        ctx.fillRect(-nw * 0.5 + 6, -nh * 0.5 + 8, nw, nh);
        // Sticky note paper body
        ctx.fillStyle = pal.fill;
        ctx.fillRect(-nw * 0.5, -nh * 0.5, nw, nh);
        // Top darker adhesive band
        ctx.fillStyle = pal.edge;
        ctx.globalAlpha = 0.22;
        ctx.fillRect(-nw * 0.5, -nh * 0.5, nw, 22);
        ctx.globalAlpha = 1;
        // Subtle curled bottom-right corner highlight
        ctx.fillStyle = 'rgba(0,0,0,0.06)';
        ctx.beginPath();
        ctx.moveTo(nw * 0.5 - 18, nh * 0.5);
        ctx.lineTo(nw * 0.5, nh * 0.5 - 18);
        ctx.lineTo(nw * 0.5, nh * 0.5);
        ctx.closePath();
        ctx.fill();
        // Pushpin head at top center
        ctx.fillStyle = 'rgba(0,0,0,0.28)';
        ctx.beginPath(); ctx.arc(2, -nh * 0.5 + 13, 8, 0, pi * 2); ctx.fill();
        ctx.fillStyle = pal.pin;
        ctx.beginPath(); ctx.arc(0, -nh * 0.5 + 11, 8, 0, pi * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.beginPath(); ctx.arc(-2.5, -nh * 0.5 + 8.5, 2.8, 0, pi * 2); ctx.fill();

        // Wrapped message body
        ctx.fillStyle = '#1e293b';
        ctx.font = 'bold 15px Georgia, serif';
        ctx.textAlign = 'left';
        const lines = wrapLines(ctx, note.message, nw - 26, 4);
        lines.forEach((ln, li) => {
          ctx.fillText(ln, -nw * 0.5 + 13, -nh * 0.5 + 42 + li * 21, nw - 26);
        });
        // Signature + optional class badge at bottom (clean separation!)
        ctx.fillStyle = '#0f2847';
        ctx.font = '900 13px Arial';
        ctx.textAlign = 'left';
        ctx.fillText(`— ${note.author || 'Kendall Shark'}`, -nw * 0.5 + 13, nh * 0.5 - 14, nw * 0.48);
        if (note.tag) {
          ctx.fillStyle = '#475569';
          ctx.font = 'bold 11.5px Arial';
          ctx.textAlign = 'right';
          ctx.fillText(note.tag, nw * 0.5 - 12, nh * 0.5 - 14, nw * 0.37);
        }
        ctx.restore();
      });

      // 4. Inviting bottom strip prompting visitors to read & pin their own note
      ctx.fillStyle = 'rgba(15, 40, 71, 0.90)';
      ctx.fillRect(cw * 0.5 - 230, ch - 34, 460, 26);
      ctx.fillStyle = '#fde047';
      ctx.font = 'bold 15px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(`PRESS E TO READ ALL ${Math.max(shown.length, notes.length)} NOTES & PIN YOUR OWN`, cw * 0.5, ch - 16);
      tex.needsUpdate = true;
    };

    repaint([]);
    panel(group, x + nx * 0.036, y, z + nz * 0.036, bw, bh, tex, yaw);
    corkboards.push({ id, roomId, title, subtitle, x, y, z, yaw, repaint });
  }
  function chair(x,z,yaw,color,tablet=false) {
    const c={x,z,yaw,tablet,vx:0,vz:0,parts:[]};
    chairs.push(c);
    const part=(x,y,z,w,h,d,col,a=0,geo=cube,t=0)=>box(x,y,z,w,h,d,col,a,geo,t,c);
    part(0,.007,0,1.08,1,.98,0xffffff,0,shadowPlane);
    const frame=tablet?steel:ink;
    part(0,.47,0,.49,.083,.46,color,0,soft);
    part(0,.302,0,.071,.29,.071,frame,0,tube);
    part(0,.73,.214,.48,.43,.066,color,0,soft,.14);
    for(const s of [-1,1]) {
      part(.201*s,.616,.221,.024,.32,.029,frame,0,cube,.14);
      if(!tablet) {
        part(.266*s,.56,.02,.026,.2,.032,ink);
        part(.267*s,.66,.01,.074,.038,.3,ink,0,soft);
      }
    }
    for(let j=0;j<5;j++) {
      const a=j*2*pi/5,dx=Math.sin(a),dz=Math.cos(a);
      part(.148*dx,.128,.148*dz,.042,.044,.327,frame,a,soft);
      part(.287*dx,.063,.287*dz,.073,.116,.116,ink,a,soft);
    }
    if (!tablet && color===0xb9a589) {
      for (let j=0;j<3;j++)part(0,.636+j*.099,.165+j*.014,.422,.009,.014,0x978165);
    }
    if(tablet) {
      part(.285,.557,-.08,.034,.36,.034,steel);
      part(.285,.71,-.21,.032,.04,.34,steel);
      part(.138,.751,-.355,.444,.047,.33,0xbfc2c5,0,soft);
    }
  }
  function table(x,z,w,d,color,round=false) {
    box(x,.748,z,w,.065,d,color,0,round?soft:cube);
    solid(x,z,w,d);
    box(x,.004,z,w*1.42,1,d*1.92,0xffffff,0,shadowPlane);
    for(const a of [-1,1])for(const b of [-1,1])
      box(x+a*(w/2-.13),.36,z+b*(d/2-.12),.057,.72,.057,ink);
  }
  function screen(x,z,w,txt) {
    const h=w*.5625;
    box(x,1.62,z,w+.07,h+.07,.087,ink);
    panel(group,x,1.62,z+.05,w,h,paint(768,432,c=>{
      const g=c.createLinearGradient(0,0,768,432);
      g.addColorStop(0,'#121939');g.addColorStop(1,'#1165a4');
      c.fillStyle=g;c.fillRect(0,0,768,432);
      c.fillStyle='#edf7f9';c.font='900 114px Arial';c.fillText('MDC',54,187);
      c.font='34px Arial';c.fillText('KENDALL CAMPUS',60,244);
      c.fillStyle='#96e5ea';c.fillText(txt,60,367,650);
    }));
  }
  function board(x,z,w) {
    box(x,1.51,z,w,1.24,.055,steel);
    box(x,1.51,z+.032,w-.056,1.19,.021,0xe2eceb);
    box(x,.88,z+.064,w,.04,.11,steel);
    for(let j=0;j<3;j++)box(x+j*.17,.923,z+.09,.134,.025,.026,[0x364c96,ink,0x98504a][j]);
  }


  function auditorium(room) {
    const {x,w,d,h,seats}=room;
    const rise=.155;
    const front=-14*rise;
    const stepAt=z=>Math.max(0,Math.min(14,Math.floor(-z)));
    // Enter at the back. The paired center aisles descend to the apron.
    const floorAt=(px,z)=> {
      const radius=Math.hypot(px-x,z+d+11);
      return -stepAt(z)*rise + (radius<14.75?.38:radius<15.15?.19:0);
    };
    for(let j=0;j<14;j++) {
      const y=-(j+1)*rise,z=-1.5-j;
      box(x,y-.095,z,w,.19,1.01,0x414149);
      for(const a of [-1,1]) {
        const n=j<3?9:10;
        for(let k=0;k<n;k++) {
          const px=x+a*(1.17+k*.734+(k>=6?1.26:0));
          const yaw=Math.atan2(px-x,18+z)*.34;
          const audience=[1,4,8,12].includes(j) && k===(j+a+1)%3;
          seats.push({x:px,z,yaw,audience,row:14-j});
          box(px,y+.235,z,.09,.47,.12,ink);
          box(px,y+.453,z,.566,.105,.481,0x344865,yaw,soft);
          box(px,y+.704,z+.186,.567,.59,.108,0x435776,yaw,soft,.12);
          box(px+a*.307,y+.609,z,.066,.064,.43,ink,yaw,soft);
        }
        solid(x+a*(1.17+2.5*.734),z,4.22,.72);
        solid(x+a*(1.17+1.26+(6+n-1)*.367),z,(n-6)*.734-.18,.72);
        for(const offset of [.71,5.34,6.32])
          box(x+a*offset,y+.009,z+.457,.1,.014,.058,0xeeb557);
      }
    }
    box(x,-.06,-.5,w,.12,1,0x373740);
    box(x,front-.09,-(d+15)/2,w,.18,d-15,0x3b3d42);
    // Fan-shaped wood stage cropped at the rear wall.
    for(let j=-49;j<=49;j++) {
      const offset=j*.2;
      for(const [r,y,col] of [[15.15,.19,0x93552a],[14.75,.38,0xc68a53]]) {
        const depth=Math.sqrt(r*r-offset*offset)-11;
        if(depth>0)box(x+offset,front+y/2,-d+depth/2,.201,y,depth,col);
      }
    }
    for(const side of [-1,1])for(let j=0;j<31;j++)
      box(x+side*(5.4+j*.151),front+3,-d+.26,.195,6,.28,j%2?0x101119:0x191b25);
    box(x,front+3,-d+.177,10.95,5.32,.25,ink);
    box(x,front+3,-d+.32,10.64,5.02,.058,0xd7dadd);
    box(x-4.3,front+.93,-d+1.64,.78,1.1,.61,0x764729);
    solid(x-4.3,-d+1.64,.78,.61);
    panel(group,x-4.3,front+1,-d+1.318+.64,.68,.24,label('MDC'));
    box(x,h-.66,-d+5,17,.12,.16,steel);
    for(let j=-4;j<=4;j++){
      box(x+j*1.7,h-1,-d+5,.35,.55,.45,ink,0,tube);
      box(x+j*1.7,h-1.28,-d+5,.3,.04,.3,0xffe7ae,0,tube);
    }
    // Projection booth glazing and the rear technical wall.
    for(const side of [-1,1]){
      box(x+side*4.25,2.69,-.12,4.16,1.56,.18,ink);
      for(let i=-1;i<=1;i++)
        box(x+side*4.25+i*1.34,2.69,-.223,1.29,1.41,.044,0x29384a);
      for(let j=0;j<5;j++){
        box(x+side*(w/2-.09),2.55,-2-j*3.85,.16,4.5,3.44,0x24252d);
        box(x+side*(w/2-.205),1.15,-2-j*3.85,.09,.069,1.69,0xffdf94);
      }
    }
    const slides=['The opening line','Let it land','Bring it home'].map(title=>paint(1024,484,c=>{
      const light=c.createLinearGradient(0,0,1024,484);
      light.addColorStop(0,'#0f2144'); light.addColorStop(1,'#10578c');
      c.fillStyle=light;c.fillRect(0,0,1024,484);
      c.fillStyle='#61ceca';c.fillRect(469,101,86,8);c.textAlign='center';
      c.fillStyle='#edf4f7';c.font='bold 84px Arial';c.fillText(title,512,231);
      c.font='34px Arial';c.fillText('Public Speaking     /     Prof. Dorsey     /     6120',512,311);c.textAlign='left';
      c.font='bold 51px Arial';c.fillText('MDC',813,419);
    }));
    const screen=panel(group,x,front+3,-d+.362,10.64,5.02,slides[0]);
    room.project=index=>{ screen.material.map=slides[index] || slides[0]; };
    box(x,h-.83,-7,.92,.61,1.25,ink);
    box(x,h-.44,-7,.1,.8,.1,steel);
    return floorAt;
  }

  function classroom({x,d,w,id}) {
    const art=id==='Arts & Philosophy';
    board(x,-d+.11,w*.63);
    const lesson=indoorPeople[id].teacher.lesson;
    panel(group,x,1.53,-d+.18,4.51,.99,paint(1024,224,c=>{
      c.fillStyle='#dce5e3';c.fillRect(0,0,1024,224);
      c.fillStyle='#214480';c.font='italic 56px Georgia';
      c.fillText(lesson.heading,40,78);
      c.fillStyle='#216e71';c.fillRect(40,99,368,4);
      c.fillStyle='#353f54';c.font='italic 44px Georgia';
      c.fillText(lesson.example,42,171,934);
    }));
    // Paired studies of the same entry, from below and from across the plaza.
    if(art) for(const side of [-1,1]) {
      const low=side<0;
      panel(group,x+side*2.82,1.53,-d+.19,.92,.98,paint(300,320,c=>{
        const sky=c.createLinearGradient(0,0,0,320);
        sky.addColorStop(0,'#5596c0'); sky.addColorStop(1,'#fff0d4');
        c.fillStyle=sky;c.fillRect(0,0,300,320);
        const base=low?305:183;
        c.fillStyle='#c6aa8d'; c.fillRect(0,base,300,320-base);
        function facade(top,bottom,w1,w2,color) {
          c.fillStyle=color;c.beginPath();c.moveTo(150-w1,top);c.lineTo(150+w1,top);
          c.lineTo(150+w2,bottom);c.lineTo(150-w2,bottom);c.closePath();c.fill();
        }
        facade(low?19:64,base,low?124:178,222,'#eee5d1');
        facade(low?45:81,base,low?89:54,low?140:51,'#163953');
        facade(low?56:88,base-7,low?77:48,low?127:45,'#50899a');
        facade(low?82:99,base,low?82:49,low?133:47,'#1b3d51');
        facade(low?92:105,base-9,low?74:42,low?122:40,'#386176');
        c.fillStyle='#dbded8';c.fillRect(147,low?89:104,6,base-(low?89:104));
        c.fillRect(134,base-65,4,27);c.fillRect(162,base-65,4,27);
        c.fillStyle='#153346';c.font='bold 17px Arial';c.textAlign='center';
        c.fillText('MDC',150,low?38:79);
        c.strokeStyle='white';c.lineWidth=15;c.strokeRect(0,0,300,320);
      }));
    }
    if(!art) {
      screen(x-4,-d+.14,1.84,id==='JavaScript'?'Prof. Freer':id);
      // Two teaching displays and an AV cart, as in the Building 6000 renovation.
      screen(x+4,-d+.14,1.84,'Kendall Campus');
      for (const dx of [-.36,.36]) for(const dz of [-.25,.25])
        box(x+2.2+dx,.069,-d+1.48+dz,.09,.138,.13,ink,0,soft);
      for(let j=0;j<6;j++)
        box(x+2.2,.23+.051*j,-d+1.856,.58,.018,.025,0x57616e);
      box(x+2.2,.67,-d+1.48,.93,1.1,.72,0x242832);
      solid(x+2.2,-d+1.48,.93,.72);
      box(x+2.2,1.41,-d+1.47,.58,.36,.052,ink);
      panel(group,x+2.2,.78,-d+1.85,.72,.22,label('MDC'));
    }
    table(x-1.89,-d+1.24,2.2,.77,art?ivory:0xa3a6a8);
    chair(x-1.92,-d+.483,pi,ink);
    for(const s of [-1,1]) for(let j=0;j<4;j++) {
      const z=-1.74-j*1.55;
      if(art) table(x+s*2.26,z-.63,2.66,.68,0xd8dadb);
      for(let k=0;k<(art?2:3);k++) {
        const px=x+s*(1.68+k*1.14)+(id==='JavaScript' && s<0 ? .52 : 0);
        chair(px,z,art?0:s*.1+Math.sin(k*5+j)*.09,
          art?(j%2?0x214e49:0x292f35):0x243989,!art);
      }
    }
    for(let j=0;j<3;j++) {
      const z=-2-j*2.57;
      box(x+w/2-.064,1.85,z,.095,1.8,2.29,steel);
      box(x+w/2-.128,1.85,z,.045,1.68,2.18,0xd2dde1);
      for(let k=0;k<9;k++)box(x+w/2-.17,1.11+k*.18,z,.04,.024,2.19,ivory);
    }
    if(id==='ENTEC' || id==='JavaScript') {
      // Instructor demonstration stations along the side wall.
      for (let i=0;i<3;i++) {
        const z=-2.07-i*2.1, px=x-w/2+.47;
        table(px,z,.77,2.05,0xc1c8cb);
        box(px-.12,1.01,z,.06,.48,.062,ink);
        box(px-.12,1.296,z,.065,.44,.761,ink);
        const coding=id==='JavaScript';
        const display=panel(group,px-.076,1.296,z,.708,.398,label(coding?'JS LAB   /   0'+(i+1):'ENTEC','#14324d','#75c6d0'),pi/2);
        if(coding) {
          chair(px+.72,z,pi/2,0x243989);
          const seat=chairs[chairs.length-1];
          seat.station={display,id:i+1};
          for(let j=0;j<4;j++) box(px+.106+.037*j,.831,z,.022,.009,.415,0x566373);
          box(px+.17,.824,z-.34,.095,.051,.062,ink,0,soft);
        }
        box(px+.169,.81,z,.174,.034,.464,ink);
      }
      if (id === 'JavaScript') {
        corkboard({
          id: 'lab',
          roomId: 'JavaScript',
          title: "Prof. Freer's Lab Board",
          subtitle: 'Building 6 · Student & Alumni Notes',
          x: x - w * 0.5 + 0.055,
          y: 1.52,
          z: -8.65,
          yaw: pi / 2,
          bw: 1.72,
          bh: 1.14,
        });
        // Hidden 1984 IBM 5151 Green-Phosphor CRT Terminal tucked into the north-east vintage computing corner!
        retroTerminal({
          id: 'lab1984',
          roomId: 'JavaScript',
          label: 'Building 6 · 1984 MDCC Computing Terminal',
          x: x + w * 0.5 - 0.78,
          z: -9.18,
          yaw: -pi / 2 - 0.34,
        });
      }
    }
    if(art) {
      for(let j=0;j<4;j++) {
        const z=-1.92-j*2.08;
        box(x-w/2+.29,.462,z,.57,.92,2.04,0xc9cac4);
        box(x-w/2+.303,.942,z,.62,.057,2.08,steel);
        solid(x-w/2+.29,z,.57,2.04);
        panel(group,x-w/2+.049,1.87,z,1.16,1.38,print(j),pi/2);
      }
    }
  }

  function print(i) {
    return paint(256,288,c=>{
      c.fillStyle='#473327';c.fillRect(0,0,256,288);
      c.fillStyle='#e5dacc';c.fillRect(9,9,238,270);
      for(let j=0;j<6;j++){
        c.fillStyle=['#2b5168','#c07438','#8f3b2e','#426e64','#dfa23d'][(i+j)%5];
        c.beginPath();c.arc(67+((i*13+j*96)%124),60+j*32,32+j*2,0,2*pi);c.fill();
      }
    });
  }

  function historicalGallery({ x, w, d, h }) {
    // =========================================================================
    // BUILDING M — MDC KENDALL HISTORICAL ARTWORK GALLERY ("EST. 1960")
    // Museum-grade framed archival posters, paintings, blueprints & Miami
    // screenprints celebrating real MDC Kendall history, overhead track
    // spotlights, central architectural maquette vitrines & viewing benches!
    // =========================================================================
    const walnut = 0x2d1f16, brass = 0xc59a4a, plinthStone = 0xd9d3c7, benchLeather = 0x2c3442;

    // 1. Sleek museum ceiling track rails + aimed warm gallery spotlights
    for (const tz of [-2.4, -5.8, -9.2]) {
      box(x, h - 0.14, tz, w - 2.2, 0.05, 0.06, ink);
      for (let sx = -w * 0.38; sx <= w * 0.38 + 0.01; sx += w * 0.19) {
        box(x + sx, h - 0.24, tz, 0.11, 0.14, 0.11, ink, 0, tube);
        box(x + sx, h - 0.31, tz, 0.08, 0.03, 0.08, 0xfff0c4, 0, tube);
      }
    }
    for (const side of [-1, 1]) {
      const tx = x + side * (w * 0.5 - 1.35);
      box(tx, h - 0.14, -d * 0.5, 0.06, 0.05, d - 2.2, ink);
      for (const lz of [-2.4, -5.8, -9.2]) {
        box(tx, h - 0.24, lz, 0.11, 0.14, 0.11, ink, 0, tube);
        box(tx, h - 0.31, lz, 0.08, 0.03, 0.08, 0xfff0c4, 0, tube);
      }
    }

    // Helper: museum-framed archival artwork + brass nameplate + wall placard
    const hangArtwork = (px, py, pz, aw, ah, yaw, year, title, subtitle, drawArt) => {
      const nx = Math.sin(yaw), nz = Math.cos(yaw);
      // Deep museum walnut frame box + crisp warm-white archival mat
      box(px, py, pz, aw + 0.18, ah + 0.18, 0.085, walnut, yaw);
      box(px + nx * 0.035, py, pz + nz * 0.035, aw + 0.05, ah + 0.05, 0.03, 0xf3eee3, yaw);
      // Warm museum picture lamp bar mounted cleanly above each framed work!
      box(px + nx * 0.18, py + ah * 0.5 + 0.16, pz + nz * 0.18, Math.min(0.95, aw * 0.45), 0.045, 0.08, brass, yaw);
      box(px + nx * 0.18, py + ah * 0.5 + 0.135, pz + nz * 0.18, Math.min(0.86, aw * 0.4), 0.02, 0.05, 0xfff4cf, yaw);
      // High-res canvas painting texture
      const artTex = paint(512, 384, (c, cw, ch) => {
        drawArt(c, cw, ch);
        // Subtle archival linen grain & fine museum mat border
        c.strokeStyle = 'rgba(28,22,16,0.35)';
        c.lineWidth = 4;
        c.strokeRect(2, 2, cw - 4, ch - 4);
      });
      panel(group, px + nx * 0.054, py, pz + nz * 0.054, aw, ah, artTex, yaw);

      // Curatorial museum placard cleanly positioned below each painting
      const placardTex = paint(512, 128, (c, pw, ph) => {
        c.fillStyle = '#f6f3ec';
        c.fillRect(0, 0, pw, ph);
        c.fillStyle = '#123a6d';
        c.fillRect(0, 0, 10, ph);
        c.strokeStyle = '#d4cbb8';
        c.lineWidth = 4;
        c.strokeRect(2, 2, pw - 4, ph - 4);
        c.fillStyle = '#b45309';
        c.font = 'bold 26px Georgia, serif';
        c.fillText(year, 26, 36);
        c.fillStyle = '#111827';
        c.font = 'bold 29px Arial';
        c.fillText(title, 26, 72, pw - 44);
        c.fillStyle = '#475569';
        c.font = '21px Georgia, serif';
        c.fillText(subtitle, 26, 106, pw - 44);
      });
      panel(group, px + nx * 0.03, py - ah * 0.5 - 0.34, pz + nz * 0.03, Math.min(1.55, aw * 0.72), 0.36, placardTex, yaw);
    };

    // 2. GRAND REAR EXHIBITION CURATORIAL HEADER (Centered on North Wall!)
    const headerTex = paint(1024, 256, (c, hw, hh) => {
      const bg = c.createLinearGradient(0, 0, hw, hh);
      bg.addColorStop(0, '#0f2847');
      bg.addColorStop(1, '#163d6b');
      c.fillStyle = bg;
      c.fillRect(0, 0, hw, hh);
      c.strokeStyle = '#c59a4a';
      c.lineWidth = 8;
      c.strokeRect(12, 12, hw - 24, hh - 24);
      c.fillStyle = '#e5c171';
      c.font = 'bold 26px Georgia, serif';
      c.textAlign = 'center';
      c.fillText('MIAMI DADE COLLEGE  •  KENDALL CAMPUS  •  EST. 1960', hw / 2, 64);
      c.fillStyle = '#f8fafc';
      c.font = 'bold 58px Georgia, serif';
      c.fillText('HISTORICAL ARTWORK GALLERY', hw / 2, 144);
      c.fillStyle = '#bae6fd';
      c.font = 'italic 26px Georgia, serif';
      c.fillText('Six Decades of Architecture, Community & South Florida Campus Life', hw / 2, 204);
    });
    box(x, 3.02, -d + 0.05, 5.9, 1.12, 0.07, brass);
    panel(group, x, 3.02, -d + 0.095, 5.75, 1.02, headerTex, 0);

    // 3. NORTH FEATURE WALL — TWO MONUMENTAL CENTERPIECE HISTORICAL WORKS!
    // Piece 1 (North-Left): 1960 · "Democracy's College" — Dade County Junior College Founded
    hangArtwork(x - 3.9, 1.88, -d + 0.06, 2.75, 1.85, 0,
      '1960  •  FOUNDING ERA',
      'Democracy\'s College Opens Its Doors',
      'Dade County Junior College welcomes its first 1,428 students',
      (c, cw, ch) => {
        // Warm archival sepia-and-teal mid-century commemorative poster art
        const sky = c.createLinearGradient(0, 0, 0, ch);
        sky.addColorStop(0, '#f3e5c8'); sky.addColorStop(0.6, '#e2c598'); sky.addColorStop(1, '#a9855a');
        c.fillStyle = sky; c.fillRect(0, 0, cw, ch);
        // Stylized golden sunrise beams radiating behind open campus arches
        c.fillStyle = 'rgba(255, 245, 214, 0.45)';
        for (let i = 0; i < 9; i++) {
          c.beginPath(); c.moveTo(cw * 0.5, ch * 0.65);
          const a0 = -pi + i * (pi / 9), a1 = a0 + 0.14;
          c.lineTo(cw * 0.5 + Math.cos(a0) * 420, ch * 0.65 + Math.sin(a0) * 420);
          c.lineTo(cw * 0.5 + Math.cos(a1) * 420, ch * 0.65 + Math.sin(a1) * 420);
          c.closePath(); c.fill();
        }
        // Classic 1960 modernist low pavilion silhouette & palms
        c.fillStyle = '#153a5b'; c.fillRect(46, 178, cw - 92, 128);
        c.fillStyle = '#efe6d2'; c.fillRect(34, 166, cw - 68, 18);
        c.fillStyle = '#2d6b82';
        for (let i = 0; i < 7; i++) c.fillRect(68 + i * 56, 194, 38, 102);
        // Silhouette of founding students walking across sunlit lawn
        c.fillStyle = '#2a1d14';
        c.fillRect(0, 304, cw, 80);
        for (const [sx, sh] of [[126, 62], [164, 58], [242, 66], [282, 60], [362, 62]]) {
          c.beginPath(); c.arc(sx, 298 - sh, 8, 0, pi * 2); c.fill();
          c.fillRect(sx - 6, 306 - sh, 12, sh - 6);
        }
        c.fillStyle = '#f8ecd4'; c.font = '900 44px Georgia, serif'; c.textAlign = 'center';
        c.fillText('1960', cw * 0.5, 92);
        c.font = 'bold 20px Arial'; c.fillStyle = '#153a5b';
        c.fillText('OPEN DOORS FOR ALL OF MIAMI', cw * 0.5, 130);
        c.fillStyle = '#f3d08a'; c.font = 'bold 18px Georgia, serif';
        c.fillText('DADE COUNTY JUNIOR COLLEGE', cw * 0.5, 354);
      }
    );

    // Piece 2 (North-Right): 1967 · Hilario Candela's Brutalist Kendall Campus Opens
    hangArtwork(x + 3.9, 1.88, -d + 0.06, 2.75, 1.85, 0,
      '1967  •  ARCHITECTURAL MILESTONE',
      'Hilario Candela\'s Kendall Campus',
      'Brutalist precast concrete pilotis, waffle slabs & sun-breakers',
      (c, cw, ch) => {
        // Architectural blueprint cyanotype & sunlit warm concrete elevation study!
        c.fillStyle = '#0f3458'; c.fillRect(0, 0, cw, ch);
        c.strokeStyle = 'rgba(147, 197, 253, 0.18)'; c.lineWidth = 1;
        for (let gx = 0; gx < cw; gx += 24) { c.beginPath(); c.moveTo(gx, 0); c.lineTo(gx, ch); c.stroke(); }
        for (let gy = 0; gy < ch; gy += 24) { c.beginPath(); c.moveTo(0, gy); c.lineTo(cw, gy); c.stroke(); }
        // Crisp white architectural elevation of Building M / 6 cantilevered slabs & sawtooth fins
        c.fillStyle = '#e8e2d4'; c.fillRect(58, 92, 396, 128);
        c.fillStyle = '#c5beae'; c.fillRect(44, 82, 424, 18);
        c.fillRect(44, 214, 424, 18);
        // Repeating rhythmic vertical concrete sun-breaker fins
        for (let i = 0; i < 16; i++) {
          c.fillStyle = i % 2 ? '#163554' : '#f5f2ea';
          c.fillRect(72 + i * 23, 102, 16, 110);
        }
        // Soaring open piloti columns below the cantilevered mass
        c.fillStyle = '#e8e2d4';
        for (let i = 0; i < 6; i++) c.fillRect(78 + i * 68, 232, 16, 86);
        // Blueprint dimension callouts
        c.strokeStyle = '#7dd3fc'; c.lineWidth = 2;
        c.strokeRect(24, 24, cw - 48, ch - 48);
        c.fillStyle = '#bae6fd'; c.font = 'bold 20px monospace'; c.textAlign = 'left';
        c.fillText('SOUTH CAMPUS  •  SW 104TH ST  •  1967', 40, 56);
        c.fillStyle = '#fde68a'; c.font = 'bold 17px monospace';
        c.fillText('ARCHITECT: HILARIO CANDELA (P.F.C.)', 40, 344);
      }
    );

    // 4. WEST WALL — THREE HISTORIC CAMPUS HERITAGE WORKS (Facing East: yaw = pi/2)
    const westX = x - w * 0.5 + 0.06;
    // Piece 3: 1967 · Pine Rockland to Campus — The 185-Acre South Dade Grounds
    hangArtwork(westX, 1.92, -2.5, 2.35, 1.65, pi / 2,
      '1967  •  SOUTH DADE LANDSCAPE',
      'Pine Rockland & Campus Lakes',
      '185 acres of native slash pines, royal palms & tranquil ponds',
      (c, cw, ch) => {
        const sky = c.createLinearGradient(0, 0, 0, ch * 0.6);
        sky.addColorStop(0, '#38bdf8'); sky.addColorStop(1, '#e0f2fe');
        c.fillStyle = sky; c.fillRect(0, 0, cw, ch);
        // Watercolor South Florida green meadow + serene turquoise lake
        c.fillStyle = '#4d8b38'; c.fillRect(0, 210, cw, 174);
        c.fillStyle = '#0ea5a4';
        c.beginPath(); c.ellipse(295, 292, 168, 48, 0, 0, pi * 2); c.fill();
        c.fillStyle = 'rgba(255,255,255,0.35)';
        c.fillRect(195, 282, 110, 6); c.fillRect(245, 302, 140, 5);
        // Iconic tall Miami slash pines silhouetted against bright sky
        for (const [px, py, ph] of [[86, 232, 155], [148, 224, 172], [418, 236, 148]]) {
          c.strokeStyle = '#5c4028'; c.lineWidth = 8;
          c.beginPath(); c.moveTo(px, py); c.lineTo(px + 6, py - ph); c.stroke();
          c.fillStyle = '#2d6a32';
          for (const [ox, oy, rx] of [[-22, -ph + 12, 34], [24, -ph + 26, 32], [2, -ph - 6, 38]]) {
            c.beginPath(); c.ellipse(px + ox, py + oy, rx, 16, 0, 0, pi * 2); c.fill();
          }
        }
        // White Ibis wading along the shoreline
        c.fillStyle = '#ffffff';
        c.beginPath(); c.ellipse(172, 282, 16, 10, 0, 0, pi * 2); c.fill();
        c.beginPath(); c.arc(188, 268, 7, 0, pi * 2); c.fill();
        c.strokeStyle = '#ea580c'; c.lineWidth = 3;
        c.beginPath(); c.moveTo(194, 269); c.quadraticCurveTo(208, 274, 206, 286); c.stroke();
        c.fillStyle = '#0f3d2e'; c.font = 'bold 20px Georgia, serif'; c.fillText('ENVIRONMENTAL CENTER PRESERVE', 26, 362);
      }
    );

    // Piece 4: 1970s · Fred Shaw Memorial Plaza — The Heart of Kendall
    hangArtwork(westX, 1.92, -5.8, 2.35, 1.65, pi / 2,
      '1970s  •  CAMPUS HEART',
      'Fred Shaw Memorial Plaza',
      'Honoring beloved writer, professor & Miami mentor Dr. Fred Shaw',
      (c, cw, ch) => {
        const sunset = c.createLinearGradient(0, 0, 0, ch);
        sunset.addColorStop(0, '#1e3a8a'); sunset.addColorStop(0.45, '#f97316'); sunset.addColorStop(0.72, '#fde047'); sunset.addColorStop(1, '#78350f');
        c.fillStyle = sunset; c.fillRect(0, 0, cw, ch);
        // Sunlit plaza paving perspective lines
        c.fillStyle = '#d6c5a9'; c.fillRect(0, 245, cw, 139);
        c.strokeStyle = '#9b886c'; c.lineWidth = 2;
        for (let i = -4; i <= 4; i++) {
          c.beginPath(); c.moveTo(cw * 0.5 + i * 24, 245); c.lineTo(cw * 0.5 + i * 110, ch); c.stroke();
        }
        // Iconic white open-truss Fred Shaw Plaza Pavilion roof & columns
        c.fillStyle = '#f8fafc'; c.fillRect(108, 128, 296, 24);
        c.beginPath(); c.moveTo(156, 128); c.lineTo(256, 94); c.lineTo(356, 128); c.closePath(); c.fill();
        for (const cx of [136, 256, 376]) c.fillRect(cx - 5, 152, 10, 96);
        // Framing royal palms at golden hour
        c.fillStyle = '#1e293b';
        for (const px of [44, 468]) {
          c.fillRect(px - 6, 110, 12, 155);
          for (let a = 0; a < 7; a++) {
            const ang = -pi + a * 0.52;
            c.beginPath(); c.ellipse(px + Math.cos(ang) * 34, 112 + Math.sin(ang) * 18, 36, 9, ang, 0, pi * 2); c.fill();
          }
        }
        c.fillStyle = '#1e293b'; c.font = 'bold 22px Georgia, serif'; c.textAlign = 'center';
        c.fillText('FRED SHAW MEMORIAL PLAZA', cw * 0.5, 356);
      }
    );

    // Piece 5: 1972 · "The Reporter" & Building M Arts Heritage
    hangArtwork(westX, 1.92, -9.1, 2.35, 1.65, pi / 2,
      'BUILDING M  •  STUDENT MEDIA & ARTS',
      'The Reporter & Kendall Art Gallery',
      'Award-winning student journalism, theatre & visual arts since the \'70s',
      (c, cw, ch) => {
        // Bold silkscreen & archival newsprint collage aesthetic!
        c.fillStyle = '#f5efe2'; c.fillRect(0, 0, cw, ch);
        c.fillStyle = '#111827'; c.fillRect(26, 24, cw - 52, 72);
        c.fillStyle = '#f8fafc'; c.font = '900 44px Georgia, serif'; c.textAlign = 'center';
        c.fillText('THE REPORTER', cw * 0.5, 74);
        c.fillStyle = '#b91c1c'; c.fillRect(26, 104, cw - 52, 8);
        // Vintage 3-column broadsheet & bold mid-century gallery poster blocks
        c.fillStyle = '#1d4ed8'; c.fillRect(28, 126, 198, 174);
        c.fillStyle = '#f59e0b'; c.beginPath(); c.arc(127, 213, 56, 0, pi * 2); c.fill();
        c.fillStyle = '#0f172a'; c.beginPath(); c.arc(127, 213, 28, 0, pi * 2); c.fill();
        c.fillStyle = '#1e293b'; c.textAlign = 'left'; c.font = 'bold 24px Georgia, serif';
        c.fillText('VOICES OF KENDALL', 244, 156);
        c.fillStyle = '#475569';
        for (let l = 0; l < 8; l++) c.fillRect(244, 174 + l * 16, l % 3 === 2 ? 170 : 230, 7);
        c.fillStyle = '#0f766e'; c.fillRect(28, 316, cw - 56, 44);
        c.fillStyle = '#ffffff'; c.font = 'bold 21px Arial'; c.textAlign = 'center';
        c.fillText('BLACK BOX THEATRE  •  ART GALLERY  •  ROOM M', cw * 0.5, 345);
      }
    );

    // 5. EAST WALL — THREE EVOLUTION & MIAMI SPIRIT WORKS (Facing West: yaw = -pi/2)
    const eastX = x + w * 0.5 - 0.06;
    // Piece 6: 1980s · Mainframe to Microcomputer — Computing at Kendall
    hangArtwork(eastX, 1.92, -2.5, 2.35, 1.65, -pi / 2,
      '1980s  •  COMPUTING PIONEERS',
      'From Mainframes to Microcomputers',
      'Early Kendall computer labs that paved the way for ENTEC & AI',
      (c, cw, ch) => {
        c.fillStyle = '#071521'; c.fillRect(0, 0, cw, ch);
        // Classic glowing green phosphor CRT terminal frame + punch-card motif
        c.strokeStyle = '#10b981'; c.lineWidth = 6;
        c.strokeRect(32, 30, cw - 64, 240);
        c.fillStyle = '#052e22'; c.fillRect(42, 40, cw - 84, 220);
        c.fillStyle = '#34d399'; c.font = 'bold 22px monospace'; c.textAlign = 'left';
        c.fillText('> MDC KENDALL COMPUTING LAB', 58, 80);
        c.fillText('> 10 PRINT "HELLO MIAMI"', 58, 118);
        c.fillText('> 20 GOTO KENDALL_FUTURE', 58, 154);
        c.fillStyle = '#6ee7b7';
        c.fillText('> READY _', 58, 198);
        // Stylized retro punch-card ribbon along bottom
        c.fillStyle = '#e7d7b8'; c.fillRect(36, 290, cw - 72, 64);
        c.fillStyle = '#0f172a';
        for (let col = 0; col < 18; col++) {
          c.fillRect(54 + col * 22, 302 + ((col * 7) % 3) * 14, 10, 10);
        }
      }
    );

    // Piece 7: 2003 · Becoming Miami Dade College — "Change Starts Here"
    hangArtwork(eastX, 1.92, -5.8, 2.35, 1.65, -pi / 2,
      '2003  •  A NEW CHAPTER',
      'Becoming Miami Dade College',
      'Expanding to four-year bachelor\'s degrees & national leadership',
      (c, cw, ch) => {
        // Crisp Miami modern geometric screenprint (cobalt, turquoise, coral, gold!)
        c.fillStyle = '#0e3c78'; c.fillRect(0, 0, cw, ch);
        c.fillStyle = '#14b8a6';
        c.beginPath(); c.moveTo(0, ch); c.lineTo(cw * 0.56, 0); c.lineTo(cw, 0); c.lineTo(cw, ch); c.closePath(); c.fill();
        c.fillStyle = '#fb7185';
        c.beginPath(); c.arc(384, 110, 74, 0, pi * 2); c.fill();
        c.fillStyle = '#facc15';
        c.fillRect(36, 286, cw - 72, 12);
        c.fillStyle = '#ffffff'; c.font = '900 108px Arial'; c.textAlign = 'left';
        c.fillText('MDC', 44, 174);
        c.font = 'bold 30px Georgia, serif';
        c.fillText('MIAMI DADE COLLEGE', 48, 224);
        c.fillStyle = '#0f172a'; c.font = '900 24px Arial';
        c.fillText('EST. 1960  •  FOUR-YEAR DEGREES  •  2003', 48, 342);
      }
    );

    // Piece 8: Contemporary Kendall · "Miami's Campus" — Wildlife, Sunshowers & Sharks
    hangArtwork(eastX, 1.92, -9.1, 2.35, 1.65, -pi / 2,
      'TODAY  •  KENDALL SPIRIT',
      'Sunshowers, Wildlife & Sharks',
      'A living South Florida campus between morning and evening classes',
      (c, cw, ch) => {
        // Luminous Miami pastel sky + post-sunshower rainbow arch!
        const g = c.createLinearGradient(0, 0, 0, ch);
        g.addColorStop(0, '#0284c7'); g.addColorStop(0.55, '#7dd3fc'); g.addColorStop(1, '#fef08a');
        c.fillStyle = g; c.fillRect(0, 0, cw, ch);
        const rCols = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#38bdf8', '#818cf8'];
        rCols.forEach((col, idx) => {
          c.strokeStyle = col; c.lineWidth = 7;
          c.beginPath(); c.arc(cw * 0.5, 290, 200 - idx * 8, pi * 1.08, pi * 1.92); c.stroke();
        });
        // Iconic Miami Dade College blue shark fin cresting shimmering turquoise lake
        c.fillStyle = '#0e7490'; c.fillRect(0, 260, cw, 124);
        c.fillStyle = '#0f3b6e';
        c.beginPath(); c.moveTo(192, 272); c.quadraticCurveTo(256, 152, 318, 272); c.closePath(); c.fill();
        c.fillStyle = '#e0f2fe'; c.fillRect(120, 286, 270, 5);
        c.fillStyle = '#ffffff'; c.font = 'bold 28px Georgia, serif'; c.textAlign = 'center';
        c.fillText('KENDALL CAMPUS  •  GO SHARKS', cw * 0.5, 348);
      }
    );

    // 6. THREE CENTRAL MUSEUM PEDESTALS / GLASS VITRINES DOWN THE GALLERY AXIS!
    const buildPedestal = (px, pz, pw, pd, plaqueTitle, buildArtifact) => {
      box(px, 0.52, pz, pw, 1.04, pd, plinthStone);
      box(px, 1.055, pz, pw + 0.06, 0.04, pd + 0.06, walnut);
      box(px, 0.005, pz, pw * 1.32, 1, pd * 1.32, 0xffffff, 0, shadowPlane);
      solid(px, pz, pw + 0.08, pd + 0.08);
      buildArtifact(px, 1.08, pz);
      // Translucent museum glass vitrine hood
      const hood = new THREE.Mesh(
        cube,
        new THREE.MeshBasicMaterial({ color: 0xdcf4ff, transparent: true, opacity: 0.16, depthWrite: false })
      );
      hood.position.set(px, 1.44, pz);
      hood.scale.set(pw - 0.06, 0.72, pd - 0.06);
      group.add(hood);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        box(px + sx * (pw * 0.5 - 0.03), 1.44, pz + sz * (pd * 0.5 - 0.03), 0.025, 0.72, 0.025, brass);
      }
      panel(group, px, 0.84, pz + pd * 0.5 + 0.02, Math.min(0.95, pw * 0.78), 0.18, label(plaqueTitle, '#16293d', '#f5e1a4'));
    };

    // Pedestal A: Miniature Architectural Model of Fred Shaw Plaza & Pavilion!
    buildPedestal(x, -3.2, 1.45, 1.15, 'MODEL: FRED SHAW PLAZA', (px, py, pz) => {
      box(px, py + 0.03, pz, 1.18, 0.05, 0.88, 0xcabca4);
      // Tiny white open-truss pavilion & columns
      box(px, py + 0.28, pz, 0.52, 0.04, 0.34, 0xf8fafc);
      for (const ox of [-0.22, 0, 0.22]) for (const oz of [-0.14, 0.14]) {
        box(px + ox, py + 0.16, pz + oz, 0.025, 0.22, 0.025, 0xe2e8f0);
      }
      // Tiny flanking palms & turquoise pool accent
      box(px + 0.38, py + 0.06, pz + 0.22, 0.24, 0.03, 0.18, 0x0ea5e9);
      for (const [tx, tz] of [[-0.42, -0.24], [-0.42, 0.24], [0.42, -0.24]]) {
        box(px + tx, py + 0.14, pz + tz, 0.028, 0.18, 0.028, 0x8a7965, 0, tube);
        box(px + tx, py + 0.25, pz + tz, 0.14, 0.09, 0.14, 0x2e7d32, 0, soft);
      }
    });

    // Pedestal B: 1967 Hilario Candela Sculptural Concrete Sun-Breaker Study!
    buildPedestal(x, -6.2, 1.25, 1.10, '1967 BRISE-SOLEIL STUDY', (px, py, pz) => {
      box(px, py + 0.04, pz, 0.86, 0.07, 0.68, 0x3b424c);
      box(px, py + 0.26, pz, 0.72, 0.36, 0.42, 0xd8d2c5);
      // Miniature angled Brutalist sun-breaker fins & cantilevered slab
      box(px, py + 0.46, pz, 0.82, 0.05, 0.52, 0xeae5d9);
      for (let f = -3; f <= 3; f++) {
        box(px + f * 0.10, py + 0.28, pz + 0.23, 0.035, 0.32, 0.11, 0xf3f0e8, 0.28);
      }
    });

    // Pedestal C: Archival Vitrine — Early Course Catalog & Vintage "The Reporter"
    buildPedestal(x, -9.0, 1.35, 1.05, '1972 ARCHIVAL PRESS', (px, py, pz) => {
      // Open vintage student newspaper + blue archival course catalog!
      box(px - 0.22, py + 0.04, pz, 0.56, 0.05, 0.44, 0xf5ecd8, 0.08);
      box(px - 0.22, py + 0.07, pz - 0.14, 0.48, 0.01, 0.07, 0x1e293b, 0.08);
      box(px + 0.28, py + 0.05, pz + 0.06, 0.34, 0.07, 0.42, 0x123e72, -0.14);
      box(px + 0.28, py + 0.09, pz + 0.06, 0.24, 0.01, 0.06, 0xe8c468, -0.14);
    });

    // 7. TWO SLEEK MUSEUM VIEWING BENCHES (flanking the center pedestals so players can walk smoothly all around!)
    for (const side of [-1, 1]) {
      const bx = x + side * 3.35, bz = -5.8;
      box(bx, 0.44, bz, 0.68, 0.10, 2.25, benchLeather, 0, soft);
      box(bx, 0.005, bz, 1.02, 1, 2.65, 0xffffff, 0, shadowPlane);
      for (const lz of [-0.88, 0.88]) box(bx, 0.21, bz + lz, 0.54, 0.38, 0.08, walnut);
      solid(bx, bz, 0.72, 2.30);
    }

    // 8. Gallery Visitor Spots (2 standing admiring the historical works, 2 seated on the museum benches!)
    chairs.push(
      { x: x - 3.9, z: -9.85, yaw: pi, station: true, gymRole: 'gallery', parts: [] },
      { x: x + 4.95, z: -5.8, yaw: pi / 2, station: true, gymRole: 'gallery', parts: [] },
      { x: x - 3.35, z: -5.25, yaw: -pi / 2, station: true, parts: [] },
      { x: x + 3.35, z: -6.35, yaw: pi / 2, station: true, parts: [] },
    );
  }

  function library({x,w,d}) {
    // 1. Real MDC Learning Commons dark-charcoal entry carpet apron + stepped ceiling bulkhead + green EXIT sign!
    const apronMat = new THREE.MeshBasicMaterial({ color: 0x2c2f35 });
    const apron = new THREE.Mesh(shadowPlane, apronMat);
    apron.position.set(x, 0.008, -1.15);
    apron.scale.set(w - 0.4, 1, 2.25);
    group.add(apron);
    // Stepped dark-gray entry soffit bulkhead framing the doorway vestibule (matches real Bldg 2 video!)
    box(x, 3.32, -0.78, 7.6, 0.72, 1.56, 0x3b3f46);
    // Glowing emerald-green EXIT sign mounted cleanly on the dark stepped ceiling bulkhead (clear of HALLWAY lintel!)
    panel(group, x, 3.16, -1.58, 0.56, 0.25, paint(192, 96, (c, ew, eh) => {
      c.fillStyle = '#0f2419'; c.fillRect(0, 0, ew, eh);
      c.strokeStyle = '#34d399'; c.lineWidth = 6; c.strokeRect(4, 4, ew - 8, eh - 8);
      c.fillStyle = '#4ade80'; c.font = '900 58px Arial'; c.textAlign = 'center';
      c.fillText('EXIT', ew / 2, 68);
    }), pi);

    // 2. Foreground raw concrete columns with brushed stainless-steel corner armor guards + brochure rack!
    for (const s of [-1, 1]) {
      const cx = x + s * 3.15, cz = -1.65;
      box(cx, 1.85, cz, 0.56, 3.7, 0.56, 0xc3bdb1);
      solid(cx, cz, 0.56, 0.56);
      // Brushed stainless-steel corner guards running vertically up column corners
      for (const ox of [-0.275, 0.275]) for (const oz of [-0.275, 0.275]) {
        box(cx + ox, 1.45, cz + oz, 0.055, 2.9, 0.055, 0xcbd5df);
      }
    }
    // Brochure / flyer literature stand beside the left foreground column (clear of study desks!)
    box(x - 3.68, 0.72, -1.05, 0.36, 1.44, 0.26, 0x2a2f38, 0.18);
    for (let r = 0; r < 4; r++) {
      box(x - 3.68, 0.42 + r * 0.28, -1.18, 0.3, 0.2, 0.04, [0xe8f0f8, 0xfde68a, 0x93c5fd, 0xfecdd3][r], 0.18);
    }

    // Collector for realistic 6-sided scholarly Library books (batched by InstancedMesh across all stacks & study desks!)
    const libAssets = getLibraryBookAssets();
    const libBuckets = Array.from({ length: libAssets.count }, () => []);
    const lPos = new THREE.Vector3(), lQuat = new THREE.Quaternion(), lScale = new THREE.Vector3(), lMat = new THREE.Matrix4();
    const lTmpA = new THREE.Quaternion(), lTmpB = new THREE.Quaternion(), lCaseQ = new THREE.Quaternion();
    const LX = new THREE.Vector3(1, 0, 0), LY = new THREE.Vector3(0, 1, 0), LZ = new THREE.Vector3(0, 0, 1);
    const makeLibRng = (seed) => {
      let s = (seed >>> 0) || 1;
      return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    };
    const pushLibBook = (titleIdx, px, py, pz, thick, bh, bd, quat) => {
      lPos.set(px, py, pz);
      lScale.set(thick, bh, bd);
      lMat.compose(lPos, quat, lScale);
      libBuckets[((titleIdx % libAssets.count) + libAssets.count) % libAssets.count].push(lMat.clone());
    };
    const pushShelfBooks = (cx, cz, caseYaw, shelfYs, innerW, shelfDepth, pool, seed, allowFaceOut = true) => {
      const rng = makeLibRng(seed);
      const cosY = Math.cos(caseYaw), sinY = Math.sin(caseYaw);
      const toW = (lx, lz) => [cx + lx * cosY + lz * sinY, cz - lx * sinY + lz * cosY];
      const uL = -innerW * 0.5 + 0.035, uR = innerW * 0.5 - 0.035;
      lCaseQ.setFromAxisAngle(LY, caseYaw);

      for (let row = 0; row < shelfYs.length; row++) {
        const shelfTop = shelfYs[row] + 0.016;
        // Occasional face-out staff pick or horizontal folio stack on display/middle shelves
        const hasFaceOut = allowFaceOut && (row === 2 || row === 3) && rng() < 0.62;
        const hasFolioStack = !hasFaceOut && (row === 0 || row === 4) && rng() < 0.45;
        const featX = (row % 2 === 0 ? -0.28 : 0.30) * (innerW * 0.46);
        const featHalf = hasFaceOut ? 0.145 : hasFolioStack ? 0.155 : 0;

        if (hasFaceOut) {
          const ftIdx = pool[(row * 3 + seed) % pool.length];
          const bh = 0.255, bd = 0.185, thick = 0.028;
          const [wx, wz] = toW(featX, shelfDepth - 0.12);
          lTmpA.setFromAxisAngle(LY, -pi / 2 + (rng() - 0.5) * 0.16);
          lTmpB.setFromAxisAngle(LX, -0.21);
          lQuat.copy(lCaseQ).multiply(lTmpB.clone().multiply(lTmpA));
          pushLibBook(ftIdx, wx, shelfTop + bh * 0.49, wz, thick, bh, bd, lQuat);
        } else if (hasFolioStack) {
          const stIdx = pool[(row * 5 + seed + 2) % pool.length];
          const copies = 2 + Math.floor(rng() * 3);
          let curY = shelfTop;
          for (let k = 0; k < copies; k++) {
            const thick = 0.028 + rng() * 0.014;
            const bh = 0.24 + rng() * 0.03, bd = 0.18 + rng() * 0.02;
            const [wx, wz] = toW(featX + (rng() - 0.5) * 0.015, shelfDepth - 0.14 + (rng() - 0.5) * 0.012);
            lTmpA.setFromAxisAngle(LZ, pi / 2);
            lTmpB.setFromAxisAngle(LY, (rng() - 0.5) * 0.14);
            lQuat.copy(lCaseQ).multiply(lTmpB.clone().multiply(lTmpA));
            pushLibBook(stIdx + k, wx, curY + thick * 0.5, wz, thick, bh, bd, lQuat);
            curY += thick + 0.0015;
          }
        }

        const spans = (hasFaceOut || hasFolioStack)
          ? [[uL, featX - featHalf - 0.03], [featX + featHalf + 0.03, uR]]
          : [[uL, uR]];

        for (const [spanL, spanR] of spans) {
          let curX = spanL, runCount = 0;
          while (curX < spanR - 0.045) {
            // Natural library browsing gaps with brushed-steel L-bookends
            if (curX > spanL + 0.25 && curX < spanR - 0.34 && runCount >= 4 && rng() < 0.09) {
              const [bex, bez] = toW(curX + 0.006, shelfDepth - 0.13);
              box(bex, shelfTop + 0.078, bez, 0.007, 0.155, 0.13, 0x3b424d, caseYaw);
              curX += 0.12 + rng() * 0.11;
              runCount = 0;
              continue;
            }
            // Academic libraries mix individual volumes + occasional 2-3 volume reference sets
            const volTitle = pool[Math.floor(rng() * pool.length)];
            const bh = 0.195 + rng() * 0.105; // 19.5cm pocket editions to 30cm tall reference folios!
            const bd = 0.155 + rng() * 0.068;
            const thick = 0.020 + rng() * 0.032; // thin journals up to thick encyclopedias
            if (curX + thick > spanR) break;

            const roomR = spanR - (curX + thick);
            const leanLeft = runCount >= 2 && roomR > 0.055 && roomR < 0.10 && rng() < 0.5;
            const lean = leanLeft ? (0.14 + rng() * 0.07) : 0;
            const bxC = curX + thick * 0.5 + (lean > 0 ? Math.sin(lean) * bh * 0.44 : 0);
            const byC = shelfTop + (bh * Math.cos(lean) + thick * Math.abs(Math.sin(lean))) * 0.5;
            const spineFrontZ = shelfDepth - 0.035 + (rng() - 0.5) * 0.030;
            const [wx, wz] = toW(bxC, spineFrontZ - bd * 0.5);
            lTmpA.setFromAxisAngle(LZ, lean);
            lQuat.copy(lCaseQ).multiply(lTmpA);
            pushLibBook(volTitle, wx, byC, wz, thick, bh, bd, lQuat);
            runCount++;
            curX += thick + 0.0025 + (lean > 0 ? 0.06 : 0);
          }
        }
      }
    };

    // 3. Signature MDC Learning Commons double-sided white display shelf with layered blue/teal wave endcap graphic!
    const waveEndcapTex = paint(256, 384, (c, ew, eh) => {
      c.fillStyle = '#f3f5f7'; c.fillRect(0, 0, ew, eh);
      // Iconic layered MDC ocean-blue & seafoam wave artwork on the shelf end panel!
      const drawWave = (yBase, amp, col) => {
        c.fillStyle = col;
        c.beginPath(); c.moveTo(0, eh); c.lineTo(0, yBase);
        c.bezierCurveTo(ew * 0.35, yBase - amp, ew * 0.65, yBase + amp, ew, yBase - amp * 0.4);
        c.lineTo(ew, eh); c.closePath(); c.fill();
      };
      drawWave(170, 38, '#5bb5c5');
      drawWave(215, 42, '#2272a8');
      drawWave(265, 36, '#123e73');
      drawWave(318, 28, '#0b2547');
      c.fillStyle = '#0e3c72'; c.font = 'bold 24px Arial'; c.textAlign = 'left';
      c.fillText('Learning', 22, 62);
      c.fillText('Commons', 22, 92);
      c.fillStyle = '#475569'; c.font = '15px Arial';
      c.fillText('MDC KENDALL', 22, 120);
    });
    // Right-foreground double-sided white display bookshelf (recessed shelves on BOTH south & north faces!)
    const shelfX = x + 6.95, shelfZ = -1.2;
    box(shelfX, 0.78, shelfZ, 2.26, 1.54, 0.06, 0xe8ecf0); // center divider
    box(shelfX, 0.08, shelfZ, 2.34, 0.16, 0.60, 0xe6eaee); // base plinth
    box(shelfX, 1.54, shelfZ, 2.36, 0.06, 0.62, 0xf3f5f7); // clean white top cap
    for (const sx of [-1.15, 1.15]) box(shelfX + sx, 0.78, shelfZ, 0.06, 1.56, 0.62, 0xf1f3f5);
    solid(shelfX, shelfZ, 2.35, 0.62);
    panel(group, shelfX - 1.19, 0.78, shelfZ, 0.64, 1.56, waveEndcapTex, -pi / 2);
    panel(group, shelfX + 1.19, 0.78, shelfZ, 0.64, 1.56, waveEndcapTex, pi / 2);
    const displayShelfYs = [0.18, 0.52, 0.86, 1.20];
    for (const sy of displayShelfYs) {
      box(shelfX, sy, shelfZ, 2.24, 0.03, 0.56, 0xe2e6ea);
    }
    const displayBannerTex = paint(512, 64, (c, cw, ch) => {
      c.fillStyle = '#0f2f57'; c.fillRect(0, 0, cw, ch);
      c.fillStyle = '#5bb5c5'; c.fillRect(0, ch - 6, cw, 6);
      c.fillStyle = '#f8fafc'; c.font = 'bold 28px Arial'; c.textAlign = 'center';
      c.fillText('NEW ARRIVALS  •  STAFF PICKS', cw * 0.5, 41, cw - 24);
    });
    panel(group, shelfX, 1.54, shelfZ + 0.314, 2.22, 0.09, displayBannerTex, 0);
    panel(group, shelfX, 1.54, shelfZ - 0.314, 2.22, 0.09, displayBannerTex, pi);
    // Stock BOTH sides (+Z south facing entry, -Z north facing study tables!) with real 6-sided library books
    pushShelfBooks(shelfX, shelfZ + 0.03, 0, displayShelfYs, 2.20, 0.27, [1, 2, 3, 4, 5, 12, 14, 15], 9101, true);
    pushShelfBooks(shelfX, shelfZ - 0.03, pi, displayShelfYs, 2.20, 0.27, [0, 6, 7, 8, 9, 10, 11, 13], 9207, true);

    // 4. Left-foreground frosted glass Tutoring / Computer Courtyard partition & right-side modern white lounge chairs!
    const glassPart = new THREE.Mesh(
      cube,
      new THREE.MeshStandardMaterial({ color: 0xbcd4de, transparent: true, opacity: 0.32, roughness: 0.18 })
    );
    glassPart.scale.set(2.8, 1.42, 0.05);
    glassPart.position.set(x - 6.8, 0.96, -1.25);
    group.add(glassPart);
    box(x - 6.8, 0.24, -1.25, 2.86, 0.08, 0.08, steel);
    // White modern lounge armchairs + low coffee table in right-rear nook
    for (const lz of [-9.4, -10.8]) {
      box(x + 8.6, 0.28, lz, 0.78, 0.36, 0.78, 0xe8eaec, 0, soft);
      box(x + 8.92, 0.58, lz, 0.16, 0.56, 0.76, 0xe8eaec, 0, soft);
    }
    box(x + 7.75, 0.24, -10.1, 0.56, 0.44, 0.96, 0xd8dce0);
    // Two cozy browsing books resting on the lounge coffee table!
    for (let lb = 0; lb < 2; lb++) {
      lTmpA.setFromAxisAngle(LZ, pi / 2);
      lTmpB.setFromAxisAngle(LY, -pi / 2 + (lb === 0 ? 0.22 : -0.18));
      lQuat.copy(lTmpB).multiply(lTmpA);
      pushLibBook(lb === 0 ? 1 : 3, x + 7.75, 0.475 + lb * 0.032, -10.1 + lb * 0.04, 0.030, 0.25, 0.19, lQuat);
    }

    // 5. Warm oak acoustic feature slats behind the Learning Commons header wall
    for (let sl = -16; sl <= 16; sl++) {
      box(x + sl * 0.22, 2.9, -d + 0.025, 0.11, 1.35, 0.045, sl % 2 ? 0x9b683b : 0x86562e);
    }
    // Exterior-facing Miami daylight curtain-wall windows along both east & west library walls!
    const viewTex = paint(384, 256, (c, vw, vh) => {
      const sky = c.createLinearGradient(0, 0, 0, vh);
      sky.addColorStop(0, '#5caae3');
      sky.addColorStop(0.48, '#a8daf4');
      sky.addColorStop(0.68, '#d9eef7');
      sky.addColorStop(0.74, '#6d8a68');
      sky.addColorStop(1, '#c9c1b2');
      c.fillStyle = sky; c.fillRect(0, 0, vw, vh);
      // Soft atmospheric clouds
      c.fillStyle = 'rgba(255,255,255,0.55)';
      [[75, 48, 56, 16], [220, 38, 72, 20], [320, 62, 52, 14]].forEach(([cx, cy, rx, ry]) => {
        c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, pi * 2); c.fill();
      });
      // Softly sunlit distant campus concrete roofline & atmospheric tropical foliage canopy
      c.fillStyle = '#d4cec2';
      c.fillRect(0, 146, vw, 44);
      c.fillStyle = '#4e7347';
      for (let i = 0; i < 14; i++) {
        c.beginPath();
        c.arc(16 + i * 29, 178 + (i % 3) * 8, 22 + (i % 4) * 7, 0, pi * 2);
        c.fill();
      }
      // Two asymmetrical foreground Royal Palms at varied heights (atmospheric, never repetitive!)
      [[94, 88, 1.0], [286, 108, 0.82]].forEach(([px, topY, sc]) => {
        c.fillStyle = '#9e9b93';
        c.fillRect(px - 4 * sc, topY + 8, 8 * sc, vh - topY);
        c.fillStyle = '#3c6b36';
        for (let f = -3; f <= 3; f++) {
          const ang = f * 0.42;
          c.beginPath();
          c.ellipse(px + Math.sin(ang) * 32 * sc, topY + Math.abs(f) * 5 * sc, 34 * sc, 7 * sc, ang * 0.7, 0, pi * 2);
          c.fill();
        }
      });
      // Subtle top glare shade & vertical window frost
      const glare = c.createLinearGradient(0, 0, 0, vh);
      glare.addColorStop(0, 'rgba(255,252,240,0.28)');
      glare.addColorStop(0.5, 'rgba(255,255,255,0.06)');
      glare.addColorStop(1, 'rgba(255,250,235,0.16)');
      c.fillStyle = glare; c.fillRect(0, 0, vw, vh);
    });
    const sunPatchMat = new THREE.MeshBasicMaterial({
      color: 0xfff5db, transparent: true, opacity: 0.24, depthWrite: false,
    });
    for (const side of [-1, 1]) {
      const wx = x + side * (w / 2 - 0.06);
      for (const wz of [-3.6, -7.8, -12.0]) {
        // Anodized dark bronze window frame + mullion + sunlit Miami plaza view pane
        box(wx, 2.0, wz, 0.1, 2.32, 3.16, ink);
        box(wx - side * 0.04, 2.0, wz, 0.04, 2.2, 0.07, ink);
        const pane = new THREE.Mesh(
          plane,
          new THREE.MeshBasicMaterial({ map: viewTex })
        );
        pane.position.set(wx - side * 0.055, 2.0, wz);
        pane.rotation.y = side > 0 ? -pi / 2 : pi / 2;
        pane.scale.set(3.04, 2.16, 1);
        group.add(pane);
        // Soft angled Miami daylight pool streaming across the Learning Commons carpet!
        const sunPool = new THREE.Mesh(shadowPlane, sunPatchMat);
        sunPool.position.set(wx - side * 2.55, 0.012, wz);
        sunPool.scale.set(4.6, 1, 2.95);
        group.add(sunPool);
      }
    }

    // 6. Back-Wall Academic Library of Congress Stacks (Properly Recessed Oak & Steel — Zero Clipping!)
    const makeRangeHeader = (range, sub) => paint(512, 88, (c, cw, ch) => {
      c.fillStyle = '#2d241b'; c.fillRect(0, 0, cw, ch);
      c.fillStyle = '#c59a4a'; c.fillRect(0, ch - 6, cw, 6);
      c.fillStyle = '#f8f5ec'; c.font = '900 30px Georgia, serif'; c.textAlign = 'center';
      c.fillText(range, cw * 0.5, 40, cw - 28);
      c.fillStyle = '#d6c8ad'; c.font = 'bold 18px Arial';
      c.fillText(sub, cw * 0.5, 70, cw - 28);
    });
    const libBays = [
      { s: -1, i: 2, range: 'A–F  ·  HISTORY & MIAMI', sub: 'SOUTH FLORIDA · AMERICAS', pool: [1, 2, 11, 9, 14] },
      { s: -1, i: 1, range: 'G–N  ·  ARTS & SOCIAL SCI', sub: 'ARCHITECTURE · PSYCH · ECON', pool: [3, 6, 7, 12, 5] },
      { s: -1, i: 0, range: 'P–PZ  ·  LITERATURE', sub: 'WORLD LIT · FILM · SPANISH', pool: [4, 5, 14, 12, 9] },
      { s:  1, i: 0, range: 'Q–QA  ·  MATH & COMP SCI', sub: 'ALGORITHMS · AI · CALCULUS', pool: [0, 15, 13, 6, 7] },
      { s:  1, i: 1, range: 'QB–QR  ·  SCIENCES', sub: 'BIOLOGY · CHEMISTRY · PHYSICS', pool: [2, 8, 13, 0, 10] },
      { s:  1, i: 2, range: 'R–Z  ·  HEALTH & REF', sub: 'MEDICINE · ATLASES · PERIODICALS', pool: [10, 8, 7, 14, 1] },
    ];
    const libShelfYs = [0.16, 0.51, 0.86, 1.21, 1.56, 1.91];
    for (const bay of libBays) {
      const px = x + bay.s * (2.36 + bay.i * 2.88);
      const bayW = 2.76, depth = 0.46;
      // Thin dark-walnut recessed backpanel + warm oak uprights + plinth + cornice header
      box(px, 1.15, -d + 0.055, bayW, 2.30, 0.05, 0x3b3228);
      box(px - bayW * 0.5 + 0.03, 1.15, -d + depth * 0.5 + 0.03, 0.06, 2.30, depth, 0x7c5a3b);
      box(px + bayW * 0.5 - 0.03, 1.15, -d + depth * 0.5 + 0.03, 0.06, 2.30, depth, 0x7c5a3b);
      box(px, 0.075, -d + depth * 0.5 + 0.02, bayW - 0.12, 0.15, depth - 0.02, 0x3a322a);
      box(px, 2.28, -d + depth * 0.5 + 0.03, bayW + 0.04, 0.18, depth + 0.04, 0x5c422c);
      panel(group, px, 2.28, -d + depth + 0.056, bayW - 0.08, 0.16, makeRangeHeader(bay.range, bay.sub), 0);
      solid(px, -d + depth * 0.5 + 0.03, bayW, depth + 0.04);
      for (const sy of libShelfYs) {
        box(px, sy, -d + 0.26, bayW - 0.12, 0.028, 0.37, 0xb8a389);
      }
      pushShelfBooks(px, -d + 0.04, 0, libShelfYs, bayW - 0.14, 0.40, bay.pool, 6100 + (bay.s + 2) * 311 + bay.i * 73, true);
    }

    const deskRng = makeLibRng(7711);
    for (const s of [-1,1]) {
      for(const z of [-3.25,-7.4,-11.55]) {
        const px=x+s*4.29;
        table(px,z,5.6,1.24,0xcacac7);
        box(px,.98,z,5.38,.4,.05,0x7f959c);
        // Warm brass-accented study lamps on the center divider for cozy library pools!
        for (const lx of [-1.75, 0, 1.75]) {
          box(px + lx, 1.18, z, 0.04, 0.24, 0.04, 0x3b352c);
          box(px + lx, 1.32, z, 0.26, 0.09, 0.14, 0xfff3cf);
        }
        for (const side of [-1,1])for(const offset of [-1.41,1.41]) {
          const ax=px+offset;
          chair(ax,z+side*.995,side>0?0:pi,0x282e33);
          box(ax,.807,z+side*.36,.54,.039,.36,steel);
          box(ax,1.012,z+side*.18,.54,.39,.045,ink);
          box(ax,1.01,z+side*.207,.49,.333,.015,0x5284a2);
          for(let k=0;k<4;k++)box(ax,.83,z+side*(.298+.04*k),.397,.008,.023,ink);
          box(ax-.53,.949,z+side*.46,.113,.306,.113,0x327984,0,tube);
          box(ax-.53,1.119,z+side*.46,.088,.046,.088,ink,0,tube);
          // Real 6-sided library study book(s) beside each student laptop (replaces flat brown slab!)
          const deskCopies = deskRng() < 0.4 ? 2 : 1;
          let deskY = 0.781;
          for (let dc = 0; dc < deskCopies; dc++) {
            const dt = 0.026 + deskRng() * 0.012;
            lTmpA.setFromAxisAngle(LZ, pi / 2);
            lTmpB.setFromAxisAngle(LY, (side > 0 ? -pi / 2 : pi / 2) + (deskRng() - 0.5) * 0.35);
            lQuat.copy(lTmpB).multiply(lTmpA);
            pushLibBook(Math.floor(deskRng() * libAssets.count), ax + 0.57 + (deskRng() - 0.5) * 0.03, deskY + dt * 0.5, z + side * 0.39 + (deskRng() - 0.5) * 0.03, dt, 0.245, 0.185, lQuat);
            deskY += dt + 0.0015;
          }
        }
      }
      box(x+s*8.42,1.85,-7.44,.71,3.7,.71,0xc3bdb1);
      for (const ox of [-0.34, 0.34]) for (const oz of [-0.34, 0.34]) {
        box(x + s * 8.42 + ox, 1.45, -7.44 + oz, 0.055, 2.9, 0.055, 0xcbd5df);
      }
      solid(x+s*8.42,-7.44,.71,.71);
      box(x+s*8.42,.32,-6.49,.68,.64,.68,ink,0,tube);
      for(let j=0;j<13;j++)box(x+s*8.42,.98,-6.49,.16,1.19,.077,j%2?0x2b5339:0x497447,j,soft,.2+j*.046);
    }

    // Batch all ~750 scholarly library books into 16 multi-material InstancedMeshes!
    for (let t = 0; t < libAssets.count; t++) {
      const matrices = libBuckets[t];
      if (!matrices.length) continue;
      const inst = new THREE.InstancedMesh(cube, libAssets.materialSets[t], matrices.length);
      for (let m = 0; m < matrices.length; m++) inst.setMatrixAt(m, matrices[m]);
      inst.instanceMatrix.needsUpdate = true;
      group.add(inst);
    }

    panel(group,x,2.89,-d+.08,6.2,.79,doorwaySignTexture('2','Learning Commons'));
    // Centerpiece Learning Commons Community Corkboard nestled cleanly between the oak stacks!
    corkboard({
      id: 'library',
      roomId: 'Library',
      title: 'Learning Commons Corkboard',
      subtitle: 'Building 2 · Alumni & Student Notes',
      x,
      y: 1.50,
      z: -d + 0.055,
      yaw: 0,
      bw: 1.66,
      bh: 1.14,
    });
    // Hidden 1984 IBM 5151 Green-Phosphor CRT Terminal tucked into the quiet southwest Computer Courtyard corner!
    retroTerminal({
      id: 'lib1984',
      roomId: 'Library',
      label: 'Building 2 · 1984 MDCC Library Terminal',
      x: x - w * 0.5 + 0.88,
      z: -1.68,
      yaw: pi / 2 + 0.24,
    });
  }

  function aiCenter({x,w,d,h}) {
    // Real MDC Kendall Brand-New AI Innovation Center (matched directly to frame_01840–01960!):
    // 1. Massive curved panoramic glowing LED video wall ("NETWORK DEFENDED" cyan/emerald neural hex wall!)
    const ledTex = paint(1024, 384, (c, lw, lh) => {
      const bg = c.createLinearGradient(0, 0, lw, lh);
      bg.addColorStop(0, '#071c3a');
      bg.addColorStop(0.5, '#0c3b6e');
      bg.addColorStop(1, '#062040');
      c.fillStyle = bg; c.fillRect(0, 0, lw, lh);
      // Glowing cyan digital honeycomb / neural grid
      c.strokeStyle = 'rgba(56, 189, 248, 0.34)';
      c.lineWidth = 2;
      for (let gx = 0; gx < lw; gx += 44) {
        c.beginPath(); c.moveTo(gx, 0); c.lineTo(gx, lh); c.stroke();
      }
      for (let gy = 0; gy < lh; gy += 36) {
        c.beginPath(); c.moveTo(0, gy); c.lineTo(lw, gy); c.stroke();
      }
      // Vibrant emerald security nodes & orbital rings (frame_01840!)
      [[240, 235, 52], [350, 175, 44], [485, 225, 58], [620, 175, 46], [765, 210, 52]].forEach(([nx, ny, nr]) => {
        const ng = c.createRadialGradient(nx, ny, 4, nx, ny, nr);
        ng.addColorStop(0, 'rgba(74, 222, 128, 0.95)');
        ng.addColorStop(0.55, 'rgba(16, 185, 129, 0.55)');
        ng.addColorStop(1, 'rgba(16, 185, 129, 0)');
        c.fillStyle = ng;
        c.beginPath(); c.arc(nx, ny, nr, 0, pi * 2); c.fill();
        c.strokeStyle = '#6ee7b7'; c.lineWidth = 3;
        c.beginPath(); c.arc(nx, ny, nr * 0.62, 0, pi * 2); c.stroke();
      });
      c.fillStyle = '#e0f2fe'; c.font = '900 44px Arial'; c.textAlign = 'center';
      c.fillText('MDC AI INNOVATION CENTER', lw * 0.5, 68);
      c.fillStyle = '#4ade80'; c.font = 'bold 28px Arial';
      c.fillText('AI  •  ROBOTICS  •  CYBERSECURITY  •  NETWORK DEFENDED', lw * 0.5, 108);
    });
    const ledMat = new THREE.MeshBasicMaterial({ map: ledTex });
    // Curved 5-segment panoramic LED video wall framed in crisp anodized white bezel
    const segCount = 5, segW = 1.68, wallRadius = 7.4;
    for (let i = 0; i < segCount; i++) {
      const ang = (i - 2) * 0.22;
      const sx = x + Math.sin(ang) * wallRadius;
      const sz = -d + 1.45 - (Math.cos(ang) - 1) * wallRadius;
      const segGeo = new THREE.PlaneGeometry(segW, 2.55);
      const uv = segGeo.attributes.uv;
      for (let k = 0; k < uv.count; k++) {
        uv.setX(k, (i + uv.getX(k)) / segCount);
      }
      const seg = new THREE.Mesh(segGeo, ledMat);
      seg.position.set(sx, 1.72, sz);
      seg.rotation.y = -ang;
      group.add(seg);
      box(sx, 1.72, sz - 0.08, segW + 0.06, 2.72, 0.12, 0x1b2230, -ang);
    }
    solid(x, -d + 1.15, 8.2, 1.1);

    // 2. Sculptural Royal-Blue Interlocking Donut Lounge Couch dead-center (frame_01840!)
    const donutMat = new THREE.MeshStandardMaterial({ color: 0x1642a8, roughness: 0.72 });
    const donutCenterZ = -d + 4.4;
    for (const dx of [-1.05, 1.05]) {
      const torus = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.34, 14, 28), donutMat);
      torus.rotation.x = pi / 2;
      torus.position.set(x + dx, 0.42, donutCenterZ);
      group.add(torus);
    }
    const centerPouf = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.72, 0.58, 18), donutMat);
    centerPouf.position.set(x, 0.34, donutCenterZ - 0.1);
    group.add(centerPouf);
    solid(x, donutCenterZ, 3.8, 2.1);

    // 3. Giant Glowing White Suspended Neon "AI" Ceiling Sculpture (frame_01840 overhead!)
    const neonWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const aiY = h - 0.62, aiZ = -d + 5.2;
    // Letter "A" (left)
    const aLeft = new THREE.Mesh(cube, neonWhiteMat);
    aLeft.position.set(x - 1.55, aiY, aiZ); aLeft.scale.set(0.08, 0.08, 1.55); aLeft.rotation.y = 0.28;
    const aRight = new THREE.Mesh(cube, neonWhiteMat);
    aRight.position.set(x - 0.95, aiY, aiZ); aRight.scale.set(0.08, 0.08, 1.55); aRight.rotation.y = -0.28;
    const aCross = new THREE.Mesh(cube, neonWhiteMat);
    aCross.position.set(x - 1.25, aiY, aiZ + 0.2); aCross.scale.set(0.64, 0.08, 0.08);
    // Letter "I" (right)
    const iStem = new THREE.Mesh(cube, neonWhiteMat);
    iStem.position.set(x + 0.92, aiY, aiZ); iStem.scale.set(0.09, 0.09, 1.48);
    const iTop = new THREE.Mesh(cube, neonWhiteMat);
    iTop.position.set(x + 0.92, aiY, aiZ - 0.72); iTop.scale.set(0.68, 0.09, 0.09);
    const iBot = new THREE.Mesh(cube, neonWhiteMat);
    iBot.position.set(x + 0.92, aiY, aiZ + 0.72); iBot.scale.set(0.68, 0.09, 0.09);
    group.add(aLeft, aRight, aCross, iStem, iTop, iBot);

    // 4. Exposed Galvanized Silver Circular HVAC Ducts & Diffusers overhead
    for (const s of [-1, 1]) {
      box(x + s * 3.1, h - 0.28, -d * 0.5, 0.44, 0.44, d - 1.4, 0xb8c0c8, 0, tube);
      for (const dz of [-3.2, -7.2]) {
        box(x + s * 3.1, h - 0.52, dz, 0.62, 0.14, 0.62, 0xd4dbe2, 0, tube);
      }
    }

    // 5. Flanking Frameless Glass Collaboration Pods (left & right walls) with white collaboration tables & seating!
    const podGlassMat = new THREE.MeshStandardMaterial({
      color: 0xaad8ec, transparent: true, opacity: 0.24, roughness: 0.12, metalness: 0.2,
    });
    for (const side of [-1, 1]) {
      const px = x + side * (w * 0.5 - 2.35);
      // Frameless glass divider wall facing central AI lounge
      const wallPane = new THREE.Mesh(cube, podGlassMat);
      wallPane.scale.set(0.05, 2.75, 5.4);
      wallPane.position.set(x + side * (w * 0.5 - 4.1), 1.4, -d + 6.4);
      group.add(wallPane);
      box(x + side * (w * 0.5 - 4.1), 2.78, -d + 6.4, 0.09, 0.08, 5.45, ink);
      // Glowing circular ring light overhead inside each glass pod
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.045, 8, 24), neonWhiteMat);
      ring.rotation.x = pi / 2;
      ring.position.set(px, h - 0.34, -d + 6.4);
      group.add(ring);
      // Sleek white collaboration table & chairs inside pod
      table(px, -d + 6.4, 1.35, 3.6, 0xf1f5f9);
      for (const cz of [-d + 5.3, -d + 6.4, -d + 7.5]) {
        chair(px - side * 1.05, cz, side * pi / 2, 0x1642a8);
      }
    }
    // Center entry collaboration table for robotics / AI demos
    table(x, -2.5, 2.2, 1.0, 0xf1f5f9);
    chair(x - 0.55, -1.75, 0, 0x1642a8);
    chair(x + 0.55, -1.75, 0, 0x1642a8);
  }

  function foodCourt({x,w,d,h}) {
    // Real MDC Kendall Building 8 Food Court (matched directly to frame_01180.jpg!):
    // 1. Signature Forest-Green Exposed Acoustic Ceiling Baffles + Continuous Linear LED Light Strips!
    const ledMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    for (let i = 0; i < 8; i++) {
      const bz = -1.2 - i * 1.45;
      box(x, h - 0.28, bz, w - 0.6, 0.44, 0.14, 0x1b5e3c);
      if (i % 2 === 0) {
        const strip = new THREE.Mesh(cube, ledMat);
        strip.position.set(x, h - 0.42, bz - 0.52);
        strip.scale.set(w - 1.2, 0.06, 0.11);
        group.add(strip);
      }
    }
    // 2. Warm Tan Accent Wainscoting Walls (frame_01180 right wall!)
    for (const s of [-1, 1]) {
      box(x + s * (w * 0.5 - 0.06), 1.05, -d * 0.5, 0.08, 2.1, d - 0.4, 0xd49f6c);
    }
    // 3. Back Serving Counters: Chick-fil-A (left) & La Cantina (right)!
    const counterTex = (title, sub, bg, accent) => paint(512, 160, (c, cw, ch) => {
      c.fillStyle = bg; c.fillRect(0, 0, cw, ch);
      c.fillStyle = accent; c.fillRect(0, ch - 18, cw, 18);
      c.fillStyle = '#ffffff'; c.font = '900 54px Arial'; c.textAlign = 'center';
      c.fillText(title, cw * 0.5, 78);
      c.fillStyle = '#fde68a'; c.font = 'bold 22px Arial';
      c.fillText(sub, cw * 0.5, 122, cw - 36);
    });
    // Left counter: Chick-fil-A
    box(x - 3.6, 0.55, -d + 1.15, 6.4, 1.1, 1.0, 0xf4f4f0);
    box(x - 3.6, 1.12, -d + 1.15, 6.5, 0.08, 1.15, 0xb91c1c);
    solid(x - 3.6, -d + 1.15, 6.5, 1.2);
    panel(group, x - 3.6, 2.45, -d + 0.12, 5.6, 1.1, counterTex('Chick-fil-A', 'SANDWICHES  •  WAFFLE FRIES  •  SHAKES', '#b91c1c', '#f8fafc'));
    // Right counter: La Cantina
    box(x + 3.6, 0.55, -d + 1.15, 6.4, 1.1, 1.0, 0xede5d8);
    box(x + 3.6, 1.12, -d + 1.15, 6.5, 0.08, 1.15, 0xc26124);
    solid(x + 3.6, -d + 1.15, 6.5, 1.2);
    panel(group, x + 3.6, 2.45, -d + 0.12, 5.6, 1.1, counterTex('LA CANTINA', 'CAFECITO  •  PASTELITOS  •  EMPANADAS', '#9a3412', '#facc15'));

    // Registers, pickup shelves and cup dispensers.
    for(const side of [-1,1]) {
      const cx=x+side*3.6;
      const accent=side<0?0xb91c1c:0xc26124;
      box(cx,1.37,-d+.13,6.35,1.13,.06,0x414450);
      box(cx,1.78,-d+.25,6.3,.067,.34,0x98a2a8);
      for(const off of [-2.18,2.18]) {
        box(cx+off,1.28,-d+1.31,.094,.28,.1,ink);
        box(cx+off,1.45,-d+1.33,.48,.31,.072,ink);
        panel(group,cx+off,1.45,-d+1.37,.446,.26,label('ORDER','#143047','#b9f4ed'));
      }
      for(let j=0;j<4;j++){
        box(cx+side*1.5,1.17+.018*j,-d+1.22,.46,.017,.32,j%2?ivory:accent);
        box(cx+side*2.76,1.285,-d+1.15+j*.115,.084,.25,.084,ivory,0,tube);
      }
      panel(group,cx, .75,-d+1.66,3.15,.51,label('ORDER   /   PICK UP','#223b47'));
    }
    // 4. Oak Dining Tables with Signature Bright Electric-Blue Molded Cafe Chairs (frame_01180!)
    const brightBlue = 0x1d78d8;
    const oakTop = 0xc79258;
    for (const tx of [x - 3.6, x, x + 3.6]) {
      for (const tz of [-3.4, -7.2]) {
        table(tx, tz, 1.7, 1.15, oakTop);
        for(const sign of [1,-1]){
          chair(tx, tz+sign*.85, sign>0?0:pi, brightBlue);
          chairs[chairs.length-1].dining=true;
        }
      }
    }
    // Tan-and-wood booth banquettes flanking both side walls
    for (const s of [-1, 1]) {
      for (const bz of [-3.4, -6.6]) {
        box(x + s * (w * 0.5 - 0.58), 0.48, bz, 0.92, 0.52, 2.2, 0xc89564);
        box(x + s * (w * 0.5 - 0.2), 0.96, bz, 0.18, 0.96, 2.2, 0x8f5b32);
        solid(x + s * (w * 0.5 - 0.55), bz, 0.95, 2.2);
      }
    }
  }

  function bookstore({x,w,d,h}) {
    // Real MDC Kendall Building 8 Bookstore (matched directly to uploaded Bldg H/8000 photo!):
    // 1. Parallel Linear LED Strips across Dark Industrial Ceiling
    const ledMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    for (let i = 0; i < 6; i++) {
      const strip = new THREE.Mesh(cube, ledMat);
      strip.position.set(x - 4.2 + i * 1.7, h - 0.14, -d * 0.5);
      strip.scale.set(0.11, 0.06, d - 1.2);
      strip.rotation.y = 0.22;
      group.add(strip);
    }
    // 2. Left Wall: Iconic MDC Royal-Blue BAG DROP Lockers + Checkout Counter!
    box(x - w * 0.5 + 0.48, 1.05, -3.2, 0.72, 2.1, 3.6, 0x164498);
    solid(x - w * 0.5 + 0.48, -3.2, 0.78, 3.6);
    panel(group, x - w * 0.5 + 0.86, 1.65, -3.2, 1.35, 0.65, paint(256, 128, (c, bw, bh) => {
      c.fillStyle = '#f8fafc'; c.fillRect(0, 0, bw, bh);
      c.fillStyle = '#0f172a'; c.font = '900 44px Arial'; c.textAlign = 'center';
      c.fillText('BAG', bw * 0.5, 56);
      c.fillText('DROP', bw * 0.5, 106);
    }), pi / 2);
    // Leave a standing lane for the cashier along the left wall.
    panel(group,x-w/2+.11,2.28,-7.8,3.2,.58,label('CHECKOUT'),pi/2);
    const register=x-w/2+1.44;
    box(register,1.12,-8.45,.29,.04,.37,0x172239);
    box(register,1.23,-8.45,.06,.22,.075,0x334155);
    box(register,1.39,-8.45,.058,.32,.51,0x192333);
    panel(group,register+.031,1.39,-8.45,.47,.26,label('MDC'),pi/2);
    for(let i=0;i<2;i++){
      const z=-6.85-i*.42;
      box(register,1.31,z,.19,.42,.36,0xc29462);
      panel(group,register+.098,1.31,z,.27,.11,label('SHARKS'),pi/2);
      for(const edge of [-1,1]) box(register,1.57,z+edge*.095,.017,.11,.017,0x8a6141);
      box(register,1.625,z,.017,.017,.21,0x8a6141);
    }
    // Small "RENTALS & BUYBACK" tabletop acrylic tent sign on checkout counter
    box(register + 0.14, 1.19, -9.12, 0.12, 0.20, 0.26, 0x163557);
    panel(group, register + 0.205, 1.19, -9.12, 0.24, 0.17, paint(192, 128, (c, cw, ch) => {
      c.fillStyle = '#0f2847'; c.fillRect(0, 0, cw, ch);
      c.fillStyle = '#facc15'; c.fillRect(0, 0, cw, 22);
      c.fillStyle = '#0f172a'; c.font = '900 15px Arial'; c.textAlign = 'center';
      c.fillText('TEXTBOOKS', cw * 0.5, 16);
      c.fillStyle = '#f8fafc'; c.font = 'bold 24px Arial';
      c.fillText('RENT OR', cw * 0.5, 64);
      c.fillText('BUYBACK', cw * 0.5, 96);
    }), pi / 2);
    box(x - w * 0.5 + 1.44, 0.52, -7.8, 1.25, 1.04, 3.4, 0x334155);
    box(x - w * 0.5 + 1.44, 1.06, -7.8, 1.32, 0.08, 3.5, 0xd8c9b4);
    solid(x - w * 0.5 + 1.44, -7.8, 1.35, 3.5);

    // 3. Realistic 6-Sided Textured 3D Book Collector (batched via InstancedMesh by textbook title!)
    const bookAssets = getBookstoreBookAssets();
    const bookBuckets = Array.from({ length: bookAssets.count }, () => []);
    const bPos = new THREE.Vector3();
    const bQuat = new THREE.Quaternion();
    const bScale = new THREE.Vector3();
    const bMat = new THREE.Matrix4();
    const qTmpA = new THREE.Quaternion();
    const qTmpB = new THREE.Quaternion();
    const qCase = new THREE.Quaternion();
    const AXIS_X = new THREE.Vector3(1, 0, 0);
    const AXIS_Y = new THREE.Vector3(0, 1, 0);
    const AXIS_Z = new THREE.Vector3(0, 0, 1);

    // Deterministic seeded PRNG so shelves look naturally browsed & varied (never robotic)
    const makeRng = (seed) => {
      let s = (seed >>> 0) || 1;
      return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    };

    const pushBook = (titleIdx, px, py, pz, thick, bh, bd, quat) => {
      bPos.set(px, py, pz);
      bScale.set(thick, bh, bd);
      bMat.compose(bPos, quat, bScale);
      bookBuckets[((titleIdx % bookAssets.count) + bookAssets.count) % bookAssets.count].push(bMat.clone());
    };

    // Place a book in a bookcase's local space (local +Z = out toward room, +X = right along shelf, +Y = up)
    const pushCaseBook = (caseX, caseZ, caseYaw, titleIdx, lx, ly, lz, thick, bh, bd, localQuat) => {
      const cosY = Math.cos(caseYaw), sinY = Math.sin(caseYaw);
      const wx = caseX + lx * cosY + lz * sinY;
      const wz = caseZ - lx * sinY + lz * cosY;
      qCase.setFromAxisAngle(AXIS_Y, caseYaw);
      bQuat.copy(qCase).multiply(localQuat);
      pushBook(titleIdx, wx, ly, wz, thick, bh, bd, bQuat);
    };

    // Small neat stack of 3 returned/rental textbooks right beside Dani's register!
    for (let s = 0; s < 3; s++) {
      const thick = 0.036;
      qTmpA.setFromAxisAngle(AXIS_Z, pi / 2);
      qTmpB.setFromAxisAngle(AXIS_Y, 0.35 + (s - 1) * 0.14);
      bQuat.copy(qTmpB).multiply(qTmpA);
      pushBook([0, 2, 5][s], register + 0.16, 1.10 + s * (thick + 0.002) + thick * 0.5, -7.86, thick, 0.255, 0.195, bQuat);
    }

    // 4. Center Floor: 3 Tactile MDC Sharks Apparel/Gear Tables + 1 Featured Textbooks & Study Guides Table!
    const apparelAssets = getBookstoreApparelAssets();
    const apparelBuckets = Array.from({ length: apparelAssets.count }, () => []);
    const aRng = makeRng(8241);

    const addFoldedStack = (styleIdx, sx, sz, layers, isHoodie = false) => {
      const layerH = isHoodie ? 0.044 : 0.032;
      const gw = isHoodie ? 0.31 : 0.285;
      const gd = isHoodie ? 0.38 : 0.35;
      let curY = 0.781;
      for (let l = 0; l < layers; l++) {
        const jYaw = (aRng() - 0.5) * 0.11;
        bPos.set(sx + (aRng() - 0.5) * 0.012, curY + layerH * 0.5, sz + (aRng() - 0.5) * 0.012);
        qTmpA.setFromAxisAngle(AXIS_Y, jYaw);
        bScale.set(gw, layerH, gd);
        bMat.compose(bPos, qTmpA, bScale);
        apparelBuckets[styleIdx % apparelAssets.count].push(bMat.clone());
        curY += layerH + 0.0025;
      }
    };

    const addSculptedCap = (cx, cy, cz, yaw, colorHex) => {
      const capGroup = new THREE.Group();
      capGroup.position.set(cx, cy, cz);
      capGroup.rotation.y = yaw;
      const matCap = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.82 });
      const dome = new THREE.Mesh(apparelAssets.capDomeGeo, matCap);
      dome.scale.set(1, 0.86, 1.06);
      capGroup.add(dome);
      // Curved front visor brim
      const brim = new THREE.Mesh(apparelAssets.capBrimGeo, matCap);
      brim.position.set(0, 0.01, 0.068);
      brim.rotation.x = 0.10;
      brim.scale.set(1.02, 1, 1.18);
      capGroup.add(brim);
      // Top squatchee button + embroidered front "MDC" crest
      const btn = new THREE.Mesh(cube, matCap);
      btn.position.set(0, 0.092, 0);
      btn.scale.set(0.016, 0.010, 0.016);
      capGroup.add(btn);
      const badge = new THREE.Mesh(plane, apparelAssets.patchMat);
      badge.position.set(0, 0.048, 0.102);
      badge.rotation.x = -0.34;
      badge.scale.set(0.056, 0.030, 1);
      capGroup.add(badge);
      group.add(capGroup);
    };

    const addDisplayBackpack = (bx, by, bz, yaw, bodyHex, accentHex) => {
      const bp = new THREE.Group();
      bp.position.set(bx, by, bz);
      bp.rotation.y = yaw;
      const bodyMat = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.78 });
      const accMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.74 });
      const darkMat = new THREE.MeshStandardMaterial({ color: 0x161b24, roughness: 0.65 });
      // Main rounded backpack body leaning gently upright
      const main = new THREE.Mesh(soft, bodyMat);
      main.position.set(0, 0.21, 0);
      main.scale.set(0.28, 0.40, 0.14);
      main.rotation.x = -0.10;
      bp.add(main);
      // Front zippered pouch pocket + dark zipper track
      const pouch = new THREE.Mesh(soft, accMat);
      pouch.position.set(0, 0.125, 0.072);
      pouch.scale.set(0.22, 0.18, 0.055);
      pouch.rotation.x = -0.10;
      bp.add(pouch);
      const zip = new THREE.Mesh(cube, darkMat);
      zip.position.set(0, 0.195, 0.094);
      zip.scale.set(0.19, 0.012, 0.014);
      bp.add(zip);
      // Top carry handle loop + side mesh water bottle pocket
      const handle = new THREE.Mesh(soft, darkMat);
      handle.position.set(0, 0.425, -0.02);
      handle.scale.set(0.095, 0.045, 0.026);
      bp.add(handle);
      // Embroidered MDC Sharks woven front patch
      const patch = new THREE.Mesh(plane, apparelAssets.patchMat);
      patch.position.set(0, 0.275, 0.068);
      patch.rotation.x = -0.10;
      patch.scale.set(0.088, 0.046, 1);
      bp.add(patch);
      group.add(bp);
    };

    const addTableSign = (sx, sz, kicker, headline, sub) => {
      const tableTopY = 0.781;
      box(sx, tableTopY + 0.135, sz, 0.66, 0.27, 0.024, 0x163557);
      box(sx, tableTopY + 0.014, sz, 0.70, 0.028, 0.085, 0x262d38);
      panel(group, sx, tableTopY + 0.135, sz + 0.014, 0.62, 0.23, paint(384, 144, (c, cw, ch) => {
        c.fillStyle = '#0f2847'; c.fillRect(0, 0, cw, ch);
        c.strokeStyle = '#eab308'; c.lineWidth = 5; c.strokeRect(5, 5, cw - 10, ch - 10);
        c.fillStyle = '#fde047'; c.font = 'bold 18px Arial'; c.textAlign = 'center';
        c.fillText(kicker, cw * 0.5, 38, cw - 30);
        c.fillStyle = '#f8fafc'; c.font = '900 26px Arial';
        c.fillText(headline, cw * 0.5, 82, cw - 30);
        c.fillStyle = '#bae6fd'; c.font = 'bold 17px Arial';
        c.fillText(sub, cw * 0.5, 118, cw - 30);
      }));
    };

    const tableSpots = [
      { tx: x - 0.8, tz: -4.2, kind: 'tees' },
      { tx: x + 3.0, tz: -4.2, kind: 'caps' },
      { tx: x - 0.8, tz: -7.6, kind: 'packs' },
      { tx: x + 3.0, tz: -7.6, kind: 'books' }, // Rear-right: Featured Course Books & Study Guides!
    ];
    for (const { tx, tz, kind } of tableSpots) {
      table(tx, tz, 2.2, 1.2, 0xcbb89d);
      if (kind === 'tees') {
        addTableSign(tx, tz - 0.44, 'OFFICIAL CAMPUS GEAR', 'MDC SHARKS TEES', 'S  •  M  •  L  •  XL  •  XXL');
        // 6 authentic layered stacks of folded MDC Sharks tees & crews (front & back rows!)
        addFoldedStack(0, tx - 0.72, tz - 0.14, 5, false); // MDC Navy
        addFoldedStack(1, tx + 0.72, tz - 0.14, 5, false); // Sharks Gold
        addFoldedStack(2, tx - 0.72, tz + 0.30, 4, false); // Lagoon Teal
        addFoldedStack(3, tx - 0.24, tz + 0.28, 5, false); // Heather White
        addFoldedStack(0, tx + 0.24, tz + 0.30, 4, false); // MDC Navy
        addFoldedStack(5, tx + 0.72, tz + 0.28, 4, true);  // Royal Blue Fleece
      } else if (kind === 'caps') {
        addTableSign(tx, tz - 0.44, 'GAME DAY COLLECTION', 'CAPS & SHARKS TEES', 'GOLD  •  LAGOON TEAL  •  NAVY');
        // Left & right folded tee stacks + center nested 3D embroidered MDC baseball caps!
        addFoldedStack(1, tx - 0.76, tz + 0.12, 5, false); // Sharks Gold Tee
        addFoldedStack(2, tx + 0.76, tz + 0.12, 5, false); // Lagoon Teal Tee
        addFoldedStack(3, tx - 0.76, tz - 0.26, 4, false); // Heather White Tee
        addFoldedStack(0, tx + 0.76, tz - 0.26, 4, false); // MDC Navy Tee
        // 3 sculpted nested cap displays across the middle of the table!
        for (const [ox, oz, col, yw] of [
          [-0.28, 0.22, 0xe6b128, 0.14], // Sharks Gold cap
          [0.02,  0.16, 0x123466, -0.05], // MDC Navy cap
          [0.32,  0.22, 0x129b94, -0.16], // Lagoon Teal cap
        ]) {
          addSculptedCap(tx + ox, 0.785, tz + oz, yw, col);
          addSculptedCap(tx + ox, 0.822, tz + oz - 0.012, yw + 0.06, col);
        }
      } else if (kind === 'packs') {
        addTableSign(tx, tz - 0.44, 'KENDALL BOOKSTORE', 'HOODIES & DAYPACKS', 'CORAL DAYPACK  •  FLEECE');
        // 2 upright sculpted 3D Campus Backpacks flanking the sign (keeps sign 100% unobstructed!) + plush fleece hoodie stacks in front!
        addDisplayBackpack(tx - 0.66, 0.782, tz - 0.22, 0.20, 0xef5347, 0xd43d32); // Coral daypack (from bookstore.js!)
        addDisplayBackpack(tx + 0.66, 0.782, tz - 0.22, -0.20, 0x14366b, 0x0e254c); // MDC Navy pack
        addFoldedStack(4, tx - 0.66, tz + 0.28, 4, true); // Charcoal Sharks Fleece Hoodie
        addFoldedStack(5, tx,        tz + 0.26, 5, true); // Royal Blue Hoodie
        addFoldedStack(0, tx + 0.66, tz + 0.28, 4, true); // MDC Navy Hoodie
      } else {
        // Retail Featured Textbooks & Course Packs Table (highlights the real shop study guides + core MDC textbooks!)
        const tableTopY = 0.781;
        addTableSign(tx, tz - 0.44, 'COURSE PACKS & STUDY GUIDES', 'FEATURED TEXTBOOKS', 'BUY NEW  •  USED  •  RENTALS');

        // 2 Hero Face-Out Books on slim wire display stands (JavaScript Field Notes & Campus Photography!)
        for (const [hx, hz, titleIdx, yawOff] of [
          [tx - 0.56, tz - 0.22, 1, 0.14], // JavaScript Field Notes (Prof. Freer)
          [tx + 0.56, tz - 0.22, 6, -0.14], // Campus Photography (Prof. Kim)
        ]) {
          // Matte-black wire display stand behind hero book
          box(hx, tableTopY + 0.08, hz - 0.06, 0.11, 0.16, 0.02, 0x1f242c, yawOff);
          box(hx, tableTopY + 0.012, hz - 0.01, 0.15, 0.018, 0.13, 0x1f242c, yawOff);
          const bh = 0.27, bd = 0.205, thick = 0.028;
          qTmpA.setFromAxisAngle(AXIS_Y, -pi / 2 + yawOff);
          qTmpB.setFromAxisAngle(AXIS_X, -0.24);
          bQuat.copy(qTmpB).multiply(qTmpA);
          pushBook(titleIdx, hx, tableTopY + bh * 0.49, hz + 0.01, thick, bh, bd, bQuat);
        }

        // 5 Hand-stacked retail textbook piles across the table (front cover face-up & right-side up!)
        const stacks = [
          { sx: tx - 0.78, sz: tz + 0.24, titleIdx: 0, copies: 5, thick: 0.036, bh: 0.265, bd: 0.205 }, // COP 2800 Java
          { sx: tx - 0.36, sz: tz + 0.28, titleIdx: 1, copies: 4, thick: 0.026, bh: 0.245, bd: 0.188 }, // JS Field Notes
          { sx: tx + 0.04, sz: tz + 0.22, titleIdx: 2, copies: 5, thick: 0.040, bh: 0.275, bd: 0.215 }, // MAC 2311 Calculus
          { sx: tx + 0.44, sz: tz + 0.27, titleIdx: 6, copies: 4, thick: 0.026, bh: 0.245, bd: 0.192 }, // Campus Photography
          { sx: tx + 0.82, sz: tz + 0.23, titleIdx: 11, copies: 4, thick: 0.030, bh: 0.240, bd: 0.178 }, // Miami History
        ];
        const tRng = makeRng(8088);
        for (const st of stacks) {
          let curY = tableTopY;
          for (let cpy = 0; cpy < st.copies; cpy++) {
            const jYaw = (tRng() - 0.5) * 0.14;
            qTmpA.setFromAxisAngle(AXIS_Z, pi / 2);
            qTmpB.setFromAxisAngle(AXIS_Y, -pi / 2 + jYaw);
            bQuat.copy(qTmpB).multiply(qTmpA);
            pushBook(
              st.titleIdx,
              st.sx + (tRng() - 0.5) * 0.014,
              curY + st.thick * 0.5,
              st.sz + (tRng() - 0.5) * 0.014,
              st.thick, st.bh, st.bd, bQuat
            );
            curY += st.thick + 0.0015;
          }
        }
      }
      // Browsing stool/seat beside each apparel/study table for Bookstore NPCs!
      chair(tx, tz + 1.05, 0, 0x1e3a8a);
    }

    // Batch all folded apparel layers cleanly into 6 multi-material InstancedMeshes!
    for (let s = 0; s < apparelAssets.count; s++) {
      const matrices = apparelBuckets[s];
      if (!matrices.length) continue;
      const inst = new THREE.InstancedMesh(cube, apparelAssets.sets[s], matrices.length);
      for (let m = 0; m < matrices.length; m++) inst.setMatrixAt(m, matrices[m]);
      inst.instanceMatrix.needsUpdate = true;
      group.add(inst);
    }

    // 5. Collegiate Retail Bookcases (Properly Recessed Shelves — Zero Clipping, Dept Headers, Course Tags & Real 3D Books!)
    const makeDeptSign = (dept, codes) => paint(512, 96, (c, cw, ch) => {
      const g = c.createLinearGradient(0, 0, cw, 0);
      g.addColorStop(0, '#102a4c'); g.addColorStop(1, '#1a4273');
      c.fillStyle = g; c.fillRect(0, 0, cw, ch);
      c.fillStyle = '#eab308'; c.fillRect(0, ch - 8, cw, 8);
      c.fillStyle = '#f8fafc'; c.font = '900 32px Arial'; c.textAlign = 'center';
      c.fillText(dept, cw * 0.5, 44, cw - 28);
      c.fillStyle = '#bae6fd'; c.font = 'bold 20px Arial';
      c.fillText(codes, cw * 0.5, 76, cw - 28);
    });

    const makeShelfTagStrip = (courseCodes) => paint(1024, 32, (c, cw, ch) => {
      c.fillStyle = '#262c35'; c.fillRect(0, 0, cw, ch);
      c.fillStyle = '#475569'; c.fillRect(0, 0, cw, 3);
      const count = courseCodes.length;
      for (let t = 0; t < count; t++) {
        // Real college bookstore retail shelf labels (~18cm wide cards, unstretched typography!)
        const cardCenter = Math.round(((t + 0.5) / count) * cw);
        const cardW = 108;
        const tx0 = cardCenter - Math.round(cardW * 0.5);
        c.fillStyle = '#f8fafc';
        c.fillRect(tx0, 4, cardW, ch - 8);
        c.fillStyle = t % 2 === 0 ? '#1d4ed8' : '#ca8a04';
        c.fillRect(tx0, 4, 10, ch - 8);
        c.save();
        c.translate(tx0 + 16, 22);
        c.scale(0.54, 1);
        c.fillStyle = '#0f172a';
        c.font = '900 18px Arial';
        c.textAlign = 'left';
        c.fillText(courseCodes[t], 0, 0, 155);
        c.restore();
      }
    });

    const addBookcase = (cx, cz, caseYaw, bayW, deptTitle, deptCodes, titlePool, courseTags, seed) => {
      const rng = makeRng(seed);
      const cosY = Math.cos(caseYaw), sinY = Math.sin(caseYaw);
      const toW = (lx, lz) => [cx + lx * cosY + lz * sinY, cz - lx * sinY + lz * cosY];
      const caseBox = (lx, ly, lz, bw, bh, bd, col) => {
        const [wx, wz] = toW(lx, lz);
        box(wx, ly, wz, bw, bh, bd, col, caseYaw);
      };

      // Proper recessed bookcase shell: local z=0 is back wall face, local +z extends 0.46m into the room!
      const depth = 0.46;
      const innerW = bayW - 0.12;
      // Back panel (thin 0.05m recessed backing — books sit cleanly in front of z=0.06 with ZERO clipping!)
      caseBox(0, 1.18, 0.035, bayW, 2.36, 0.05, 0x262c35);
      // Warm walnut-oak side gables & recessed base kickplate plinth
      caseBox(-bayW * 0.5 + 0.03, 1.18, depth * 0.5, 0.06, 2.36, depth, 0x5c4636);
      caseBox(bayW * 0.5 - 0.03, 1.18, depth * 0.5, 0.06, 2.36, depth, 0x5c4636);
      caseBox(0, 0.09, depth * 0.48, innerW, 0.18, depth - 0.02, 0x2a2f38);
      // Top cornice canopy & warm under-canopy LED retail wash strip
      caseBox(0, 2.27, depth * 0.52, bayW + 0.04, 0.22, depth + 0.04, 0x3b3129);
      const [ledX, ledZ] = toW(0, depth - 0.08);
      const underLed = new THREE.Mesh(cube, ledMat);
      underLed.position.set(ledX, 2.15, ledZ);
      underLed.rotation.y = caseYaw;
      underLed.scale.set(innerW - 0.08, 0.02, 0.035);
      group.add(underLed);
      // Department header sign mounted cleanly on top fascia
      const [signX, signZ] = toW(0, depth + 0.046);
      panel(group, signX, 2.27, signZ, bayW - 0.08, 0.20, makeDeptSign(deptTitle, deptCodes), caseYaw);

      // Single solid collision envelope for the whole bookcase
      const [colX, colZ] = toW(0, depth * 0.5);
      if (Math.abs(Math.sin(caseYaw)) > 0.5) solid(colX, colZ, depth + 0.04, bayW);
      else solid(colX, colZ, bayW, depth + 0.04);

      // 5 retail shelves with anodized course-tag channels & naturally varied, organic textbooks!
      const shelfYs = [0.20, 0.59, 0.98, 1.37, 1.76];
      const tagTex = makeShelfTagStrip(courseTags);
      const usableLeft = -innerW * 0.5 + 0.03;
      const usableRight = innerW * 0.5 - 0.03;

      for (let row = 0; row < shelfYs.length; row++) {
        const sy = shelfYs[row];
        const shelfTop = sy + 0.016;
        // Satin-gray steel retail shelf + crisp course-code label strip along vertical front edge
        caseBox(0, sy, 0.24, innerW, 0.036, 0.37, 0xd9dde2);
        const [tagX, tagZ] = toW(0, 0.428);
        panel(group, tagX, sy, tagZ, innerW - 0.02, 0.038, tagTex, caseYaw);

        // Pick one feature slot on middle eye-level shelves (face-out textbook or neat flat stack!)
        const hasFaceOut = (row === 2 || row === 3) && (rng() < 0.78);
        const hasFlatStack = !hasFaceOut && (row === 0 || row === 1 || row === 4) && (rng() < 0.65);
        const featureCenterX = (row % 2 === 0 ? -0.32 : 0.34) * (innerW * 0.48);
        const featureHalfW = hasFaceOut ? 0.145 : hasFlatStack ? 0.155 : 0;

        if (hasFaceOut) {
          const ftIdx = titlePool[(row * 2 + seed) % titlePool.length];
          const bh = 0.265, bd = 0.20, thick = 0.028;
          // Slim black wire stand holding featured cover-out textbook
          caseBox(featureCenterX, shelfTop + 0.07, 0.24, 0.10, 0.14, 0.018, 0x1e242c);
          qTmpA.setFromAxisAngle(AXIS_Y, -pi / 2 + (rng() - 0.5) * 0.14);
          qTmpB.setFromAxisAngle(AXIS_X, -0.21);
          const localQ = qTmpB.clone().multiply(qTmpA);
          pushCaseBook(cx, cz, caseYaw, ftIdx, featureCenterX, shelfTop + bh * 0.49, 0.31, thick, bh, bd, localQ);
        } else if (hasFlatStack) {
          const stIdx = titlePool[(row * 3 + seed + 1) % titlePool.length];
          const copies = 3 + Math.floor(rng() * 3);
          const thick = 0.030 + rng() * 0.012;
          const bh = 0.245 + rng() * 0.025;
          const bd = 0.185 + rng() * 0.02;
          let curY = shelfTop;
          for (let cpy = 0; cpy < copies; cpy++) {
            qTmpA.setFromAxisAngle(AXIS_Z, pi / 2);
            qTmpB.setFromAxisAngle(AXIS_Y, (rng() - 0.5) * 0.12);
            const localQ = qTmpB.clone().multiply(qTmpA);
            pushCaseBook(
              cx, cz, caseYaw, stIdx,
              featureCenterX + (rng() - 0.5) * 0.012,
              curY + thick * 0.5,
              0.27 + (rng() - 0.5) * 0.012,
              thick, bh, bd, localQ
            );
            curY += thick + 0.0015;
          }
        }

        // Fill remaining shelf spans with clusters of real upright & gently leaning textbooks + steel bookends!
        const spans = (hasFaceOut || hasFlatStack)
          ? [[usableLeft, featureCenterX - featureHalfW - 0.03], [featureCenterX + featureHalfW + 0.03, usableRight]]
          : [[usableLeft, usableRight]];

        for (const [spanL, spanR] of spans) {
          let curX = spanL;
          let runCount = 0;
          let clusterRemaining = 0;
          let curTitle = titlePool[Math.floor(rng() * titlePool.length)];
          let curBh = 0.24, curBd = 0.19, curThick = 0.034;

          while (curX < spanR - 0.045) {
            // Occasional natural gap where students already bought copies + matte-black steel L-bookend!
            // Keep at least 0.32m before spanR so a gap never orphans a single lone book at the shelf end.
            if (curX > spanL + 0.24 && curX < spanR - 0.36 && runCount >= 3 && rng() < 0.07) {
              // Place a steel bookend bracing the previous book
              caseBox(curX + 0.006, shelfTop + 0.08, 0.26, 0.008, 0.16, 0.14, 0x1d232b);
              caseBox(curX + 0.042, shelfTop + 0.004, 0.26, 0.072, 0.008, 0.14, 0x1d232b);
              curX += 0.10 + rng() * 0.07;
              clusterRemaining = 0;
              runCount = 0;
              continue;
            }

            // Realistic bookstore stocking: 2–4 identical course copies grouped together!
            if (clusterRemaining <= 0) {
              curTitle = titlePool[Math.floor(rng() * titlePool.length)];
              clusterRemaining = 1 + Math.floor(rng() * 4);
              curBh = 0.205 + rng() * 0.092; // 20.5cm paperback up to 29.7cm tall lab manual
              curBd = 0.165 + rng() * 0.062; // 16.5cm to 22.7cm depth
              curThick = 0.023 + rng() * 0.030; // 2.3cm thin manual to 5.3cm chunky textbook
            }
            clusterRemaining--;

            if (curX + curThick > spanR) break;

            // Gentle natural lean ONLY when supported by an adjacent stack to the left (top leans LEFT +Z onto neighbor!)
            const roomRight = spanR - (curX + curThick);
            const leanLeftOntoStack = runCount >= 2 && roomRight > 0.055 && roomRight < 0.10 && rng() < 0.55;
            const lean = leanLeftOntoStack ? (0.14 + rng() * 0.07) : 0;
            const bxCenter = curX + curThick * 0.5 + (lean > 0 ? Math.sin(lean) * curBh * 0.44 : 0);
            const byCenter = shelfTop + (curBh * Math.cos(lean) + curThick * Math.abs(Math.sin(lean))) * 0.5;
            // Subtle organic spine depth stagger so the row feels hand-shelved, NEVER a flat painted wall!
            const spineFrontZ = 0.375 + (rng() - 0.5) * 0.032;
            const bzCenter = spineFrontZ - curBd * 0.5;

            qTmpA.setFromAxisAngle(AXIS_Z, lean);
            pushCaseBook(cx, cz, caseYaw, curTitle, bxCenter, byCenter, bzCenter, curThick, curBh, curBd, qTmpA);
            runCount++;
            curX += curThick + 0.002 + (lean > 0 ? 0.06 : 0);
          }
        }
      }
    };

    // 5 Back-Wall Textbook Aisles spanning the north wall of the Bookstore
    const backWallBays = [
      { i: -2, dept: 'COMPUTER SCIENCE', codes: 'COP · CIS · CGS · AI', pool: [0, 1, 10, 7, 2], tags: ['COP 2800', 'COP 1334', 'CGS 1060'] },
      { i: -1, dept: 'MATH & PHYSICS', codes: 'MAC · STA · PHY', pool: [2, 10, 0, 4, 9], tags: ['MAC 2311', 'STA 2023', 'PHY 2048'] },
      { i: 0,  dept: 'BIOLOGY & CHEM', codes: 'BSC · CHM · MCB', pool: [3, 4, 12, 8, 10], tags: ['BSC 2010', 'CHM 1045', 'MCB 2010'] },
      { i: 1,  dept: 'HUMANITIES & ARTS', codes: 'ENC · PHI · PGY · SPN', pool: [5, 6, 13, 14, 11, 15], tags: ['ENC 1101', 'PGY 1800', 'SPN 2340'] },
      { i: 2,  dept: 'BUSINESS & HEALTH', codes: 'ACG · ECO · NUR · PSY', pool: [7, 9, 12, 8, 11], tags: ['ACG 2021', 'ECO 2013', 'NUR 1025'] },
    ];
    for (const bay of backWallBays) {
      addBookcase(x + bay.i * 2.35, -d + 0.02, 0, 2.22, bay.dept, bay.codes, bay.pool, bay.tags, 4100 + (bay.i + 3) * 137);
    }

    // 2 East-Wall Collegiate Bookcases ("MIAMI & NEW ARRIVALS" + "LAB MANUALS & TEST PREP") — >2.0m clear walkway!
    addBookcase(x + w * 0.5 - 0.02, -4.15, -pi / 2, 2.35, 'MIAMI & GENERAL', 'LOCAL AUTHORS · ARTS', [11, 15, 6, 5, 13, 14], ['AMH 2020', 'ARC 1126', 'PGY 1800'], 5201);
    addBookcase(x + w * 0.5 - 0.02, -7.55, -pi / 2, 2.35, 'STUDY GUIDES', 'LAB MANUALS · RENTALS', [1, 6, 0, 3, 2, 12], ['COP 1334', 'BSC 2010L', 'NUR 1025'], 5339);

    // Build batched InstancedMesh per textbook title (only 16 multi-material InstancedMeshes for ~500 rich 6-sided books!)
    for (let t = 0; t < bookAssets.count; t++) {
      const matrices = bookBuckets[t];
      if (!matrices.length) continue;
      const inst = new THREE.InstancedMesh(cube, bookAssets.materialSets[t], matrices.length);
      for (let m = 0; m < matrices.length; m++) inst.setMatrixAt(m, matrices[m]);
      inst.instanceMatrix.needsUpdate = true;
      group.add(inst);
    }

    panel(group, x, 2.94, -d + 0.08, 7.6, 0.76, doorwaySignTexture('8', 'MDC Bookstore · Kendall'));
    // Kendall Campus Guestbook Corkboard on the bright right entry wall right inside the Bookstore doors!
    corkboard({
      id: 'bookstore',
      roomId: 'Bookstore',
      title: 'Kendall Campus Guestbook',
      subtitle: 'Building 8 · Pin Your Story from Anywhere',
      x: x + w * 0.5 - 0.055,
      y: 1.54,
      z: -1.62,
      yaw: -pi / 2,
      bw: 1.72,
      bh: 1.16,
    });
  }

  function fitnessCenter({x,w,d,h}) {
    // Authentic MDC Kendall Fitness & Wellness Center (Building G, next to Basketball Court & Pool)
    // Matched directly to real campus video frames (frame_00060..frame_00100.jpg!):
    const gymBlue = 0x255098;
    const gymNavy = 0x1d3b66;
    const ductYellow = 0xd6b04a;
    const eqWhite = 0xf0f2f4;
    const padBlack = 0x1e2228;
    const chrome = 0xc8d0d8;
    const rubberBlack = 0x181b20;

    // 1. Signature MDC Navy-Blue Upper Wall Accent Band around the clean white walls (frame_00083)
    box(x, h - 0.44, -d + 0.04, w, 0.42, 0.06, gymNavy);
    for (const s of [-1, 1]) {
      box(x + s * (w * 0.5 - 0.04), h - 0.44, -d * 0.5, 0.06, 0.42, d, gymNavy);
    }

    // 2. Exposed White Industrial Ceiling with MUSTARD-YELLOW Cylindrical HVAC Ducts (frame_00088, 00095!)
    for (const dz of [-3.6, -10.8]) {
      box(x, h - 0.30, dz, 0.52, w - 0.8, 0.52, ductYellow, 0, tube, pi / 2);
      // Duct support hangers
      for (const hx of [-6.4, -2.0, 2.4, 6.4]) {
        box(x + hx, h - 0.14, dz, 0.04, 0.32, 0.56, steel);
      }
    }
    // Cross-branch yellow duct linking front & rear runs
    box(x - 2.3, h - 0.34, -7.2, 0.42, 7.2, 0.42, ductYellow, pi / 2, tube, pi / 2);

    // Suspended white linear fluorescent shop lights along the exposed ceiling
    const ledMat = new THREE.MeshBasicMaterial({ color: 0xfefefe });
    for (const lz of [-2.2, -6.2, -9.8, -13.0]) {
      for (const lx of [-5.2, 0.0, 5.2]) {
        box(x + lx, h - 0.22, lz, 2.4, 0.07, 0.24, eqWhite);
        const bulb = new THREE.Mesh(cube, ledMat);
        bulb.position.set(x + lx, h - 0.26, lz);
        bulb.scale.set(2.3, 0.03, 0.16);
        group.add(bulb);
      }
    }

    // 3. Signature MDC ROYAL-BLUE Square Structural Columns + Wipe Dispenser & Trash Bin (frame_00088!)
    for (const [cx, cz] of [[x - 2.3, -6.8], [x + 2.6, -6.8]]) {
      box(cx, h * 0.5, cz, 0.58, h, 0.58, gymBlue);
      box(cx, 0.06, cz, 0.64, 0.12, 0.64, padBlack);
      solid(cx, cz, 0.66, 0.66);
    }
    // Wall-mounted white/blue wipe dispenser & light-gray gym trash bin on the left royal-blue column (frame_00088!)
    box(x - 2.3, 1.52, -6.46, 0.30, 0.44, 0.18, 0xf8fafc);
    box(x - 2.3, 1.62, -6.38, 0.24, 0.16, 0.05, 0x2563eb);
    box(x - 1.68, 0.42, -6.68, 0.44, 0.84, 0.44, 0xa8b0b8, 0, tube);
    solid(x - 1.68, -6.68, 0.52, 0.52);

    // 4. Front Glass Storefront Vinyl MDC Wellness Decals (frame_00060!)
    const decalMat = new THREE.MeshBasicMaterial({ map: mdcWellnessDecalTexture(), transparent: true, depthWrite: false });
    for (const dx of [-4.6, 4.6]) {
      const dPlane = new THREE.Mesh(plane, decalMat);
      dPlane.position.set(x + dx, 1.48, 0.05);
      dPlane.scale.set(2.4, 2.4, 1);
      group.add(dPlane);
    }

    // 5. Floor-to-Ceiling Mirrored Strength Walls along Back & Right Walls (frame_00072, 00095!)
    const mirrorTex = paint(512, 512, (c, mw, mh) => {
      const g = c.createLinearGradient(0, 0, mw, mh);
      g.addColorStop(0, '#c8d8e4');
      g.addColorStop(0.45, '#aec2d2');
      g.addColorStop(1, '#c2d3e0');
      c.fillStyle = g; c.fillRect(0, 0, mw, mh);
      // Soft reflected interior depth bands (dark rubber floor reflection + subtle gym frames)
      c.fillStyle = 'rgba(30, 35, 42, 0.26)';
      c.fillRect(0, mh * 0.72, mw, mh * 0.28);
      c.fillStyle = 'rgba(37, 80, 152, 0.16)';
      c.fillRect(mw * 0.14, 0, 26, mh * 0.72);
      c.fillRect(mw * 0.78, 0, 26, mh * 0.72);
      // Crisp bright diagonal glass sheen streaks
      c.strokeStyle = 'rgba(255, 255, 255, 0.38)';
      c.lineWidth = 22;
      c.beginPath(); c.moveTo(40, mh); c.lineTo(mw * 0.62, 0); c.stroke();
      c.lineWidth = 10;
      c.beginPath(); c.moveTo(mw * 0.35, mh); c.lineTo(mw * 0.88, 0); c.stroke();
    });
    // Back mirrored bays
    for (let i = 0; i < 8; i++) {
      const mx = x - 5.2 + i * 1.82;
      panel(group, mx, 1.56, -d + 0.05, 1.76, 2.52, mirrorTex);
      box(mx - 0.9, 1.56, -d + 0.06, 0.05, 2.58, 0.06, 0x334155);
    }
    // Royal-blue framing pilasters along back mirror wall (frame_00095!)
    for (const px of [-6.25, 0.35, 8.65]) box(x + px, h * 0.5, -d + 0.14, 0.42, h, 0.28, gymBlue);
    // Right mirrored bays
    for (let i = 0; i < 6; i++) {
      const mz = -2.2 - i * 1.95;
      panel(group, x + w * 0.5 - 0.05, 1.56, mz, 1.88, 2.52, mirrorTex, -pi / 2);
      box(x + w * 0.5 - 0.06, 1.56, mz - 0.96, 0.06, 2.58, 0.05, 0x334155);
    }

    // 6. Left Wall: Check-In Desk, "Ultimate Fitness Challenge!" Whiteboard, Heart-Rate Poster & Corner TVs!
    // Front-left check-in desk (frame_00060!)
    box(x - 6.8, 0.52, -1.75, 2.6, 1.04, 0.78, 0xd8dce0);
    box(x - 6.8, 1.06, -1.75, 2.68, 0.06, 0.86, gymNavy);
    box(x - 6.3, 1.32, -1.75, 0.48, 0.36, 0.06, padBlack);
    solid(x - 6.8, -1.75, 2.65, 0.9);
    panel(group, x - w * 0.5 + 0.05, 1.72, -1.6, 1.65, 1.0, paint(384, 240, (c, cw, ch) => {
      c.fillStyle = '#f8fafc'; c.fillRect(0, 0, cw, ch);
      c.fillStyle = '#1d3b66'; c.fillRect(0, 0, cw, 54);
      c.fillStyle = '#fde047'; c.font = '900 28px Arial'; c.textAlign = 'center';
      c.fillText('IMPORTANT', cw * 0.5, 36);
      c.fillStyle = '#1e293b'; c.font = 'bold 24px Arial';
      c.fillText('PLEASE SIGN IN', cw * 0.5, 108);
      c.font = '20px Arial'; c.fillStyle = '#475569';
      c.fillText('Show MDC SharkCard', cw * 0.5, 152);
      c.fillText('Towel & Closed Shoes Required', cw * 0.5, 192);
    }), pi / 2);

    // Authentic "Ultimate Fitness Challenge!" Whiteboard (frame_00072!)
    panel(group, x - w * 0.5 + 0.05, 1.68, -6.2, 3.3, 1.65, paint(640, 320, (c, cw, ch) => {
      c.fillStyle = '#f4f6f8'; c.fillRect(0, 0, cw, ch);
      c.strokeStyle = '#94a3b8'; c.lineWidth = 8; c.strokeRect(4, 4, cw - 8, ch - 8);
      c.fillStyle = '#e2e8f0'; c.fillRect(8, 8, cw - 16, 62);
      c.fillStyle = '#b91c1c'; c.font = '900 38px Arial'; c.textAlign = 'center';
      c.fillText('Ultimate Fitness Challenge!', cw * 0.5, 50);
      c.fillStyle = '#1e3a8a'; c.font = 'bold 22px Arial'; c.textAlign = 'left';
      c.fillText('SHARKFIT KENDALL LEADERBOARD', 34, 110);
      c.fillStyle = '#334155'; c.font = '20px Arial';
      c.fillText('• 5K Treadmill Sprint   • Squat & Bench Club', 34, 156);
      c.fillText('• 2,000m Row Challenge  • Swim + Lift Combo', 34, 198);
      c.fillStyle = '#0f766e'; c.font = 'bold 20px Arial';
      c.fillText('Ask Front Desk to log your weekly sets!', 34, 258);
    }), pi / 2);

    // Warm sunset Heart-Rate Zone Poster (frame_00088!)
    panel(group, x - w * 0.5 + 0.05, 1.72, -10.0, 1.45, 1.05, paint(256, 192, (c, cw, ch) => {
      const g = c.createLinearGradient(0, 0, 0, ch);
      g.addColorStop(0, '#ef4444'); g.addColorStop(0.5, '#f97316'); g.addColorStop(1, '#fde047');
      c.fillStyle = g; c.fillRect(0, 0, cw, ch);
      c.fillStyle = '#ffffff'; c.font = '900 22px Arial'; c.textAlign = 'center';
      c.fillText('TARGET HEART RATE', cw * 0.5, 36);
      c.fillStyle = 'rgba(15,23,42,0.75)'; c.font = 'bold 18px Arial';
      c.fillText('PEAK  85–100%', cw * 0.5, 76);
      c.fillText('CARDIO  70–85%', cw * 0.5, 114);
      c.fillText('FAT BURN  55–70%', cw * 0.5, 152);
    }), pi / 2);

    // Wall-mounted Black Corner Gym TVs (frame_00083!)
    for (const [tvx, tvz, tvyaw] of [[x - w * 0.5 + 0.55, -2.5, pi * 0.35], [x - w * 0.5 + 0.55, -12.4, pi * 0.65]]) {
      box(tvx, 2.95, tvz, 0.92, 0.62, 0.34, padBlack, tvyaw, cube, 0.22);
      box(tvx, 3.32, tvz, 0.08, 0.42, 0.08, steel);
    }

    // 7. CARDIO ZONE: 4 Black & Silver LifeFitness Treadmills (frame_00080, 00083!) + 3 Ellipticals (frame_00088!)
    const lfTex = paint(256, 96, (c, cw, ch) => {
      c.fillStyle = '#181c22'; c.fillRect(0, 0, cw, ch);
      c.fillStyle = '#e2e8f0'; c.font = 'italic bold 36px Arial'; c.textAlign = 'center';
      c.fillText('LifeFitness', cw * 0.5, 44);
      c.fillStyle = '#22c55e'; c.font = 'bold 20px monospace';
      c.fillText('6.2 MPH  •  18:45', cw * 0.5, 78);
    });
    for (let i = 0; i < 4; i++) {
      const tx = x - 7.4 + i * 1.48;
      const tz = -4.25;
      // Black running belt deck + white side trim rails (frame_00080!)
      box(tx, 0.14, tz, 0.88, 0.16, 1.92, rubberBlack);
      for (const s of [-1, 1]) {
        box(tx + s * 0.42, 0.22, tz, 0.09, 0.04, 1.88, 0xd4d8dc);
        // Silver upright posts + handrails
        box(tx + s * 0.40, 0.72, tz + 0.74, 0.09, 1.15, 0.10, chrome, 0, cube, -0.14);
        box(tx + s * 0.40, 1.02, tz + 0.34, 0.06, 0.06, 0.78, 0x374151);
      }
      // Signature black curved LifeFitness console hood (frame_00083!)
      box(tx, 1.32, tz + 0.72, 0.88, 0.42, 0.34, padBlack, 0, soft, -0.35);
      panel(group, tx, 1.38, tz + 0.52, 0.68, 0.24, lfTex, pi);
      solid(tx, tz, 0.94, 1.95);
      // Add jogging station anchors on treadmills #2 & #3 (facing +z into the LifeFitness console hood!)
      if (i === 1 || i === 2) {
        chairs.push({ x: tx, z: tz - 0.12, yaw: 0, station: true, gymRole: 'treadmill', offsetY: 0.22, parts: [] });
      }
    }

    // 3 Elliptical Cross-Trainers behind the treadmills (frame_00088 background!)
    for (let i = 0; i < 3; i++) {
      const ex = x - 7.1 + i * 1.65;
      const ez = -8.4;
      box(ex, 0.26, ez - 0.35, 0.56, 0.52, 0.64, 0x3b424d, 0, soft); // flywheel housing
      box(ex, 0.08, ez + 0.1, 0.66, 0.08, 1.55, 0x262b33);
      for (const s of [-1, 1]) {
        box(ex + s * 0.28, 0.28, ez + 0.15, 0.14, 0.06, 0.46, padBlack); // pedals
        box(ex + s * 0.32, 0.98, ez + 0.42, 0.05, 1.28, 0.05, 0x4b5563, 0, cube, 0.15); // arm poles
      }
      box(ex, 0.92, ez + 0.62, 0.14, 1.24, 0.14, chrome);
      box(ex, 1.52, ez + 0.58, 0.52, 0.30, 0.16, padBlack, 0, soft, -0.35);
      solid(ex, ez, 0.82, 1.65);
    }

    // 8. STRENGTH & FREE WEIGHTS ZONE (White-Framed Hammer Strength / Cybex — frame_00068, 00072, 00088, 00095!)
    // Helper: circular Olympic 45lb weight plate (tube oriented vertically on X axis)
    const plate45 = (px, py, pz, r = 0.22, thick = 0.045, rotY = 0) => {
      box(px, py, pz, r * 2, thick, r * 2, rubberBlack, rotY, tube, pi / 2);
    };

    // A) White-Framed Plate-Loaded Chest Press (back-left, frame_00088 left!)
    {
      const cx = x - 6.2, cz = -12.2;
      box(cx, 0.06, cz, 1.35, 0.08, 1.55, eqWhite);
      for (const s of [-1, 1]) {
        box(cx + s * 0.58, 0.98, cz - 0.45, 0.09, 1.85, 0.09, eqWhite);
        box(cx + s * 0.48, 1.15, cz - 0.12, 0.07, 0.07, 0.72, eqWhite); // press arms
        plate45(cx + s * 0.68, 1.12, cz - 0.36, 0.21, 0.05, pi / 2);
      }
      box(cx, 0.52, cz + 0.25, 0.42, 0.10, 0.48, padBlack, 0, soft); // seat
      box(cx, 1.02, cz - 0.05, 0.38, 0.78, 0.12, padBlack, 0, soft, -0.18); // backrest
      solid(cx, cz, 1.45, 1.65);
    }

    // B) White-Framed Seated Cable Row + Tall Multi-Station Cable Tower (frame_00072 & 00076!)
    {
      const rx = x - 1.5, rz = -11.6;
      // Horizontal white main frame & long black vinyl seat bench
      box(rx - 0.4, 0.12, rz, 2.25, 0.10, 0.54, eqWhite);
      box(rx - 0.85, 0.46, rz, 1.18, 0.12, 0.42, padBlack, 0, soft);
      for (const dx of [-1.28, -0.45]) box(rx + dx, 0.28, rz, 0.08, 0.36, 0.46, eqWhite);
      // Angled footplates facing the seated athlete
      box(rx + 0.28, 0.42, rz, 0.12, 0.46, 0.56, chrome, 0, cube, 0.35);
      // Tall white cable weight-stack tower on right end
      box(rx + 0.82, 1.16, rz, 0.72, 2.28, 0.82, eqWhite);
      box(rx + 0.82, 0.88, rz, 0.44, 1.28, 0.34, rubberBlack); // stacked iron weight plates
      box(rx + 0.42, 0.78, rz, 0.55, 0.025, 0.025, chrome); // cable line
      solid(rx - 0.1, rz, 2.65, 0.95);
      // Seated Cable Row athlete station + standing spotter/friend station (frame_00072!)
      chairs.push({ x: rx - 0.82, z: rz, yaw: -pi / 2, station: true, gymRole: 'row', parts: [] });
      chairs.push({ x: rx - 0.1, z: rz + 1.55, yaw: 0.25, station: true, gymRole: 'spotter', parts: [] });
    }

    // C) 2 White-Framed Smith Machines / Squat Racks along the Back Mirror Wall (frame_00095 & 00068!)
    for (let i = 0; i < 2; i++) {
      const sx = x + 2.8 + i * 3.8;
      const sz = -12.45;
      // Base white steel side rails + top crossbar
      for (const s of [-1, 1]) {
        box(sx + s * 0.92, 0.06, sz, 0.11, 0.10, 1.48, eqWhite);
        // Slightly angled front & vertical rear white uprights
        box(sx + s * 0.92, 1.14, sz + 0.42, 0.10, 2.24, 0.10, eqWhite, 0, cube, 0.09);
        box(sx + s * 0.92, 1.14, sz - 0.54, 0.10, 2.24, 0.10, eqWhite);
        // Twin chrome guide rods
        box(sx + s * 0.84, 1.14, sz + 0.18, 0.036, 2.18, 0.036, chrome, 0, tube);
        // Side weight-plate storage horns loaded with black 45lb plates!
        for (const py of [0.58, 1.08, 1.58]) {
          box(sx + s * 1.06, py, sz - 0.48, 0.28, 0.04, 0.04, chrome);
          plate45(sx + s * 1.10, py, sz - 0.48, py > 1.4 ? 0.15 : 0.22, 0.07, pi / 2);
        }
      }
      box(sx, 2.24, sz - 0.06, 2.02, 0.10, 1.08, eqWhite);
      // Olympic Chrome Barbell across Smith carriage loaded with 45lb plates on both ends!
      const barY = i === 0 ? 1.42 : 1.12;
      box(sx, barY, sz + 0.18, 0.042, 2.38, 0.042, chrome, 0, tube, pi / 2);
      for (const s of [-1, 1]) {
        plate45(sx + s * 1.04, barY, sz + 0.18, 0.23, 0.05, pi / 2);
        plate45(sx + s * 1.12, barY, sz + 0.18, 0.23, 0.05, pi / 2);
      }
      // Flat black bench under Smith Machine #2 (frame_00068!)
      if (i === 1) {
        box(sx, 0.46, sz + 0.35, 0.36, 0.10, 1.32, padBlack, 0, soft);
        box(sx, 0.24, sz + 0.35, 0.24, 0.40, 1.10, eqWhite);
      }
      solid(sx, sz, 2.35, 1.58);
      if (i === 0) {
        // Squatting/lifting student inside Smith Machine #1 (facing out from back mirror, frame_00095!)
        chairs.push({ x: sx, z: sz + 0.36, yaw: 0, station: true, gymRole: 'squat', parts: [] });
      }
    }

    // D) White-Framed 45° Angled Leg Press (right-rear corner, frame_00095 right side!)
    {
      const lx = x + 7.55, lz = -9.2;
      box(lx, 0.08, lz, 2.15, 0.10, 1.18, eqWhite);
      // Angled white slide rails
      for (const s of [-1, 1]) {
        box(lx, 0.88, lz + s * 0.44, 1.85, 0.09, 0.09, eqWhite, 0, cube, 0);
        // Diagonal brace
        box(lx - 0.15, 1.02, lz + s * 0.42, 0.08, 1.65, 0.08, chrome, 0, cube, 0.65);
        plate45(lx - 0.32, 1.16, lz + s * 0.62, 0.22, 0.06, 0);
      }
      // Large dark textured footplate & angled black vinyl backrest
      box(lx - 0.48, 1.48, lz, 0.10, 0.72, 0.86, padBlack, 0, cube, 0);
      box(lx + 0.56, 0.66, lz, 0.74, 0.12, 0.54, padBlack, 0, soft, 0);
      box(lx + 0.86, 0.92, lz, 0.12, 0.58, 0.52, padBlack, 0, soft);
      solid(lx, lz, 2.25, 1.35);
    }

    // E) 2-Tier Matte-Black Rubber Dumbbell Rack along Right Mirrored Wall + Adjustable Weight Benches (frame_00088!)
    {
      const rx = x + w * 0.5 - 0.62;
      box(rx, 0.48, -4.7, 0.56, 0.86, 4.4, eqWhite);
      box(rx, 0.86, -4.7, 0.58, 0.06, 4.45, padBlack);
      box(rx, 0.48, -4.7, 0.58, 0.06, 4.45, padBlack);
      // Rows of graduated matte-black rubber dumbbells
      for (let k = 0; k < 10; k++) {
        const dz = -2.75 - k * 0.42;
        const sz = 0.09 + k * 0.008;
        for (const ty of [0.58, 0.96]) {
          box(rx, ty, dz, 0.30, 0.035, 0.035, chrome);
          for (const s of [-1, 1]) box(rx + s * 0.13, ty, dz, sz, sz * 1.15, sz * 1.15, rubberBlack, 0, tube);
        }
      }
      solid(rx, -4.7, 0.72, 4.55);

      // 2 White-Framed Adjustable Weight Benches facing the right mirror wall!
      for (let i = 0; i < 2; i++) {
        const bx = x + 5.65, bz = -3.6 - i * 2.55;
        box(bx, 0.10, bz, 1.24, 0.08, 0.44, eqWhite);
        box(bx + 0.25, 0.44, bz, 0.46, 0.10, 0.34, padBlack, 0, soft); // seat
        box(bx - 0.24, 0.72, bz, 0.64, 0.10, 0.34, padBlack, 0, soft, 0); // backrest
        box(bx - 0.42, 0.36, bz, 0.08, 0.56, 0.08, eqWhite);
        solid(bx, bz, 1.38, 0.68);
        if (i === 0) {
          chairs.push({ x: bx + 0.18, z: bz, yaw: -pi / 2, station: true, gymRole: 'lift', parts: [] });
        }
      }
      // Standing Dumbbell Curl Athlete right beside the right-center blue column (frame_00088!)
      chairs.push({ x: x + 0.95, z: -6.8, yaw: 0.35, station: true, gymRole: 'curl', parts: [] });
    }
  }


  function conference({id,x,w,d,h,count}) {
    const glass=id.startsWith('R'), big=id==='K422', small=id==='K424'||id==='K425';
    const color=glass?0x91a74c:0xb9a589;
    const wood=glass?0xd8b274:id==='K423'?0xc28742:0x8c5129;
    screen(x,-d+.13,big?2.214:1.44,id);
    if(!glass) {
      box(x-w/2+.05,1,-d/2,.09,.115,d,0x5b3922);
      box(x+w/2-.05,1,-d/2,.09,.115,d,0x5b3922);
      box(x+w/2-.052,1.59,-d*.47,.08,1.23,2.4,oak);
      box(x+w/2-.103,1.59,-d*.47,.036,1.16,2.31,0xe5e4de);
      for(let i=0;i<3;i++)panel(group,x-w/2+.065,1.74,-d*(.23+i*.24),.79,.88,print(i),pi/2);
      box(x,2.22,-d+.22,.12,.085,.11,ink);
    }
    if(big) {
      for(const s of [-1,1]) {
        table(x+s*1.91,-5.91,.74,6.96,wood);
        for(let j=0;j<9;j++)chair(x+s*2.67,-2.85-j*.76,s*pi/2,color);
        for(let j=0;j<2;j++)chair(x+s*1.27,-3.34-j*.77,-s*pi/2,color);
      }
      table(x,-2.047,4.56,.74,wood);
      for(const dx of [-1.57,-.78,.78,1.57])chair(x+dx,-1.26,0,color);
      for(let j=0;j<27;j++) {
        const px=x-w/2+.21+(j%5)*.198;
        box(px,.48,-d+.7+j*.071,.15,.7+Math.sin(j)*.31,.14,0x375939,j,soft,.34);
      }
      box(x-w/2+.77,.24,-d+1.5,1.41,.48,2.69,oak);
      solid(x-w/2+.77,-d+1.5,1.41,2.69);
    } else {
      const length=glass?3.93:small?2.5:4.46;
      const mid=-d/2;
      table(x,mid,glass?1.08:1.38,length,wood,id==='K423'||id==='K425');
      const pairs=glass?6:small?3:4;
      for(let j=0;j<pairs;j++)for(const s of [-1,1])
        chair(x+s*(glass?.93:1.09),mid+(j-(pairs-1)/2)*length/pairs,s*pi/2,color);
      if(!glass) for(const s of [-1,1])chair(x,mid+s*(length/2+.38),s===1?0:pi,color);
      for(let i=0;i<count-2*pairs-2;i++)chair(x-w/2+.45,-1.18-i*.97,-pi/2,color);
      box(x,.81,mid,.27,.071,.32,ink,0,soft);
    }
    if(big) {
      box(x,2.25,-.15,.22,.12,.16,ink);
      box(x-.16,.86,-2.05,.39,.19,.32,ink,0,soft);
      // Striped walnut veneer on the two long table runs.
      for(const s of [-1,1])for(let j=0;j<12;j++)
        box(x+s*1.91-.33+j*.06,.783,-5.91,.059,.005,6.95,j%3===0?0x915532:0x8d522e);
    }
    if(id==='K423') {
      const clock=paint(192,192,c=>{
        c.fillStyle='#302d29';c.fillRect(0,0,192,192);
        c.fillStyle='#f0e9d8';c.beginPath();c.arc(96,96,89,0,2*pi);c.fill();
        c.translate(96,96);c.fillStyle='#333639';
        for(let i=0;i<12;i++){c.fillRect(-3,-80,6,12);c.rotate(pi/6);}
        c.rotate(-pi/3);c.fillRect(-4,-48,8,53);c.rotate(2*pi/3);c.fillRect(-3,-64,6,69);
      });
      panel(group,x+2.01,2.21,-d+.028,.398,.398,clock);
    }
    if(glass||big) {
      const side=glass?1:-1;
      for(let i=0;i<4;i++) {
        const z=-d*(i+.5)/4;
        box(x+side*(w/2-.05),1.54,z,.06,2.22,d/4-.06,0xabbac9);
        box(x+side*(w/2-.12),2.47,z,.04,.36,d/4-.12,0xeef5f3);
        box(x+side*(w/2-.14),1.54,z-d/8,.09,2.26,.064,steel);
        const line=x+side*(w/2-.173);
        box(line,1.46,z+.21,.04,1.85,d/6,0x697382);
        for(let j=-5;j<=5;j++)box(line-side*.028,1.46,z+.21+j*d/69,.021,1.84,.009,0x4f5967);
        box(line-side*.04,.414,z,.14,.057,d/4,ivory);
      }
    }
  }

  const width=total+.18;
  const exitZ=3.56;
  function wall(x,z,w,d,h,col=ivory,base=0) {
    box(x,(base+h)/2,z,w,h-base,d,col);
    box(x,base+.057,z,w+.024,.115,d+.024,0x424448);
    solid(x,z,w,d,true);
  }
  function ceiling(x,z,w,d,h,dark=false) {
    panel(group,x,h,z,w,d,finish(dark?'dark':'grid',w,d),0,pi/2);
    const nx=Math.max(1,Math.round(w/2.54)),nz=Math.max(1,Math.round(d/2.66));
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
      const px=x+w*((i+.5)/nx-.5),pz=z+d*((j+.5)/nz-.5);
      box(px,h-.042,pz,1.224,.072,.611,dark?ink:steel);
      box(px,h-.087,pz,1.16,.026,dark?.15:.57,0xffffff);
      if(j%3===1)for(let k=-3;k<=3;k++)box(px+k*.074,h-.034,pz+.83,.047,.036,.41,0x555959);
    }
  }
  const lobby=3.05;
  for(const sign of [-1,1]) if(width>12) {
    panel(group,sign*width*.28,1.64,exitZ-.103,2.7,.39,
      label(sign>0?'EXIT    →':'←    EXIT','#215343'),pi);
  }
  ceiling(0,exitZ/2,width,exitZ,lobby);
  panel(group,0,0,exitZ/2,width,exitZ,finish('stone',width,exitZ),0,-pi/2);
  wall(0,exitZ,width,.16,lobby);
  if(wing.rooms.length>1) {
    const titles=wing.rooms.map(r=>r[0]).join('     /     ');
    panel(group,0,2.76,1.26,Math.min(4.6,width-.3),.42,label(titles));
    box(0,2.76,1.2,Math.min(4.64,width-.24),.43,.096,ink);
  }
  for(const s of [-1,1]) {
    wall(s*width/2,exitZ/2,.16,exitZ,lobby,0x305478);
    box(s*.62,1.17,exitZ-.15,1.19,2.34,.1,0x334454);
    box(s*.11,1.13,exitZ-.23,.043,.59,.065,steel);
  }
  panel(group,0,2.59,exitZ-.18,2.47,.39,label('EXIT   •   CAMPUS','#126250'),pi);
  let start=-total/2;
  for(const [id,w,d,h,count] of wing.rooms) {
    const x=start+.09+w/2;
    start+=w+.18;
    const startSeat=chairs.length;
    const room={id,w,d,h,x,count,seats:[]};
    rooms.push(room);
    const dark=id==='6120'||id==='Food Court'||id==='Bookstore',glass=id.startsWith('R')||id==='Fitness Center';
    const base=id==='6120'?-2.3:0;
    const col=id==='6120'?0x20202a:id==='Food Court'?0xe2d5c3:id==='Fitness Center'?0xf0f2f4:id.startsWith('K')?0xe1d6c0:ivory;
    const doorW=id==='6120'?2.43:1.79;
    wall(x,-d-.08,w+.16,.16,h,col,base);
    for(const s of [-1,1]) {
      wall(x+s*(w/2+.08),-d/2,.16,d,h,col,base);
      const span=(w-doorW)/2;
      const px=x+s*(doorW/2+span/2);
      if(glass) {
        const pane=new THREE.Mesh(cube,new THREE.MeshBasicMaterial({
          transparent:true,opacity:.14,color:0x8abfd3,depthWrite:false
        }));
        pane.scale.set(span,2.52,.04);pane.position.set(px,1.26,0);group.add(pane);
        solid(px,0,span,.12,true);
        box(px,.035,0,span,.07,.087,steel);
      } else wall(px,0,span,.15,Math.max(lobby,h),col);
      box(x+s*doorW/2,1.22,0,.077,2.44,.23,ink);
    }
    box(x,2.431,0,doorW+.1,.074,.24,ink);
    box(x,2.45+(Math.max(lobby,h)-2.45)/2,0,glass?w:doorW,Math.max(lobby,h)-2.45,.17,col);
    if(glass) {
      panel(group,x-1.47,1.58,.078,.88,.34,label(id,'#d7dad7','#303540'));
      for (const s of [-1,1])box(x+s*1.73,1.28,0,.021,2.5,.086,steel);
    }
    panel(group,x,2.646,.104,1.93,.322,label(id==='6120'?'6120   /   McCarthy':id));
    panel(group,x,2.636,-.109,1.54,.26,label('HALLWAY','#11604c'),pi);
    ceiling(x,-d/2,w,d,h,dark);
    if(id==='6120') room.floorAt=auditorium(room);
    else {
      const type=id==='Library'?'library_carpet':id==='Food Court'?'dark':id==='Bookstore'?'warm':id==='AI Center'?'tile':id==='Fitness Center'?'gym_rubber':id==='MDC Historical Gallery'?'warm':id.startsWith('K')?'warm':id==='Arts & Philosophy'?'tile':
        ['ENTEC','Classroom','JavaScript'].includes(id)?'class':'stone';
      panel(group,x,0,-d/2,w,d,finish(type,w,d),0,-pi/2);
      if(id==='Library') library(room);
      else if(id==='Food Court') foodCourt(room);
      else if(id==='Bookstore') bookstore(room);
      else if(id==='AI Center') aiCenter(room);
      else if(id==='Fitness Center') fitnessCenter(room);
      else if(id==='MDC Historical Gallery') historicalGallery(room);
      else if(id.startsWith('K')||glass) conference(room);
      else classroom(room);
      room.seats=chairs.slice(startSeat+(indoorPeople[id].teacher?1:0));
    }
  }
  // Wayfinding at each end keeps the exit easy to find from distant rooms.
  for(const side of [-1,1]) if(width>13)
    panel(group,side*(width/2-.104),1.66,1.84,2.12,.38,label(wing.name),-side*pi/2);
  build(chairs);
  return {group,rooms,blocks,chairs,corkboards,terminals,place,name:wing.name,
    height(px,z) {
      const r=rooms.find(r=>r.floorAt && Math.abs(px-r.x)<r.w/2);
      return r && z<0?r.floorAt(px,z):0;
    }};
}
