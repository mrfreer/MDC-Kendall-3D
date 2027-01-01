import * as THREE from 'three';
import { gymCenter, inGym, registerPropBox3D, registerSlab3D } from './campusData.js';
import { GibsonBasketballGame, rollHasBasketballGame } from './basketballGame.js';

const floor = .915; // flush with the top sandstone step
const blue = 0x164890, navy = 0x10274a, gold = 0xf4b532, white = 0xdce2e2;
const pi = Math.PI;

function painted(w, h, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function lettering(ctx, text, x, y, size, color, width) {
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 ' + size + 'px Arial';
  ctx.fillText(text, x, y, width);
}

// The Conference Day flooring obscures the playing lines. Use a regulation-
// style layout, with an original center mark and a waxed maple finish.
function courtMaterial() {
  const map = painted(2048, 1344, (c, w, h) => {
    let seed = 509;
    const rand = () => (seed = 16807 * seed % 2147483647) / 2147483647;
    c.fillStyle = '#aa794c';
    c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 6) {
      for (let x = -100 * rand(); x < w;) {
        const length = 50 + rand() * 103;
        c.fillStyle = ['#e4ba85','#edc795','#deb480','#e9c38c','#d9aa70','#e6bc81'][Math.floor(rand()*6)];
        c.fillRect(x, y, length - .7, 5.75);
        c.fillStyle = '#fff3d53d';
        c.fillRect(x, y + rand() * 4, length - 1, .7);
        x += length;
      }
    }
    c.translate(w / 2, h / 2);
    c.scale(w / 51, h / 34);
    c.strokeStyle = '#123568';
    c.lineWidth = .075;
    function arc(x, z, r, a = 0, b = 2*pi) {
      c.beginPath();
      c.arc(x, z, r, a, b);
      c.stroke();
    }
    c.strokeRect(-14.3, -7.62, 28.6, 15.24);
    c.fillStyle = '#143c76';
    c.fillRect(-.035, -7.62, .07, 15.24);
    for (let i = 0; i < 2; i++) {
      c.save();
      c.rotate(i * pi);
      c.fillStyle = '#123b77';
      c.fillRect(-15.85, -9.15, 31.7, 1.45);
      c.fillRect(-15.85, -7.7, 1.47, 15.4);
      c.save();
      c.translate(0,-8.39);
      c.rotate(pi);
      lettering(c, 'M I A M I   D A D E   C O L L E G E', 0, 0, .85, '#d3d7d6', 19);
      c.restore();
      c.fillStyle = '#1854a1';
      c.fillRect(-14.3, -1.83, 5.8, 3.66);
      arc(-8.5, 0, 1.83, -pi/2, pi/2);
      arc(-12.7, 0, 6.75, -1.34, 1.34);
      c.fillStyle = '#123568';
      for (const sign of [-1, 1]) {
        c.fillRect(-14.3, sign * 6.57 - .04, 3.16, .08);
        for (let k = 0; k < 4; k++) c.fillRect(-12.8 + k, sign * 1.95 - .145, .095, .29);
      }
      c.strokeStyle = '#f2f2e8';
      c.strokeRect(-14.3, -1.83, 5.8, 3.66);
      arc(-12.7, 0, 1.22, -pi/2, pi/2);
      c.setLineDash([.31,.23]);
      arc(-8.5, 0, 1.83, pi/2, pi*1.5);
      c.restore();
    }
    // Contact shading around the two basket bases and the stands.
    for (const side of [-1,1]) {
      c.save();
      c.scale(1,side);
      c.shadowBlur = 26;
      c.shadowColor = '#21170cea';
      c.fillStyle = '#543927';
      for (const x of [-18,-9,0,9,18]) {
        if (side<0 || x) c.fillRect(x-3.7,10.5,7.4,5.7);
      }
      c.fillRect(side*16.5-1.15,-.66,2.3,1.32);
      c.restore();
    }
    c.fillStyle = '#12376c';
    arc(0,0,2.49);
    c.fill();
    c.strokeStyle = '#e9b842';
    arc(0,0,2.35);
    c.transform(1,0,-.16,1,0,0);
    lettering(c, 'MDC', 0, -.26, 1.58, '#f7f9ff', 3.94);
    lettering(c, 'S H A R K S', 0, .83, .48, '#f6c453', 3.5);
  });
  const mat = new THREE.MeshBasicMaterial({ map });
  // Broad reflected strips move with the eye, without a second scene render.
  mat.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 courtPos;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\ncourtPos = (modelMatrix*vec4(position,1.)).xyz;');
    shader.fragmentShader = 'varying vec3 courtPos;\n' + shader.fragmentShader.replace(
      '#include <map_fragment>', `#include <map_fragment>
      vec2 local = (vMapUv - .5) * vec2(51., -34.);
      vec3 eye = normalize(cameraPosition - courtPos);
      vec2 hit = local - eye.xz * (7.2 / max(.04,eye.y));
      vec2 d = abs(mod(hit + vec2(3., 3.5),vec2(6.,7.)) - vec2(3.,3.5));
      float gloss = exp(-dot(d*d,vec2(.55,3.))) * (1.-smoothstep(18.,24.,abs(hit.x)))
        * (1.-smoothstep(8.,14.,abs(hit.y)));
      float falloff = smoothstep(8.,16.,abs(local.y)) + smoothstep(16.,25.,abs(local.x));
      diffuseColor.rgb *= .89 - .32 * falloff + .044*cos(local.x*1.047)*cos(local.y*.898);
      diffuseColor.rgb += vec3(.23,.24,.26)*gloss;
    `);
  };
  return mat;
}

export function buildGibson(root, facade, { isMobile = false } = {}) {
  const { x: cx, z: cz } = gymCenter;
  const shell = new THREE.Group();
  shell.position.set(cx, 0, cz);
  root.add(shell);
  const hall = new THREE.Group();
  shell.add(hall);
  const cube = new THREE.BoxGeometry();
  function slab(x,y,z,w,h,d,mat) {
    const m = new THREE.Mesh(cube,mat);
    m.position.set(x,y,z);
    m.scale.set(w,h,d);
    m.castShadow = m.receiveShadow = true;
    shell.add(m);
  }
  const solid = (x,z,w,d,top) => registerPropBox3D(cx+x,cz+z,w,d,top);
  slab(0,4.8,-16.8,51,9.6,.4,facade);
  for (const s of [-1,1]) {
    slab(s*25.3,4.8,0,.4,9.6,34,facade);
    slab(s*14.5,4.8,16.8,22,9.6,.4,facade);
  }
  slab(0,6.6,16.8,7,6,.4,facade);
  slab(0,floor/2,1,51,floor,36,new THREE.MeshStandardMaterial({color:0xb4a998}));
  solid(0,1,51,36,floor);
  const court = new THREE.Mesh(new THREE.PlaneGeometry(51,34),courtMaterial());
  court.rotation.x = -pi/2;
  court.position.y = floor + .009;
  hall.add(court);

  // Batch structural pieces, seats and fittings into one draw call.
  const parts = [];
  const dummy = new THREE.Object3D();
  function box(x,y,z,w,h,d,color,angle = 0,tilt = 0) {
    dummy.position.set(x,y,z);
    dummy.scale.set(w,h,d);
    dummy.rotation.set(tilt,0,angle);
    dummy.updateMatrix();
    parts.push([dummy.matrix.clone(),new THREE.Color(color)]);
  }
  function sign(x,y,z,angle,w,h,tex) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w,h),
      new THREE.MeshBasicMaterial({map:tex}));
    m.position.set(x,y,z);
    m.rotation.y = angle;
    hall.add(m);
  }
  function plate(text,bg,fg) {
    return painted(512,96,c=>{
      c.fillStyle = bg;
      c.fillRect(0,0,512,96);
      lettering(c,text,256,51,64,fg,470);
    });
  }
  // Open central bank of doors. Keep the lintel and the threshold visible
  // from the approach even when the rest of the arena is culled.
  const metal = new THREE.MeshStandardMaterial({color:0x232c35});
  slab(0,3.61,17.36,7,.18,.94,metal);
  // Solid overhead ceiling collider on the entrance doorway lintel & arena roof so jumping heads NEVER clip through!
  registerSlab3D(cx, cz + 16.9, 7.2, 2.1, 3.45, 9.6, 0, false);
  registerSlab3D(cx, cz, 51, 34, 8.0, 9.6, 0, false);
  for (const s of [-1,1]) {
    slab(s*3.44,2.24,17.36,.16,2.65,1,metal);
    slab(s*3.3,2.21,16.2,.09,2.59,1.46,metal);
    slab(s*3.19,2.03,16.16,.14,.08,1.18,metal);
    solid(s*3.34,16.45,.4,2.95);
  }
  box(0,6.61,16.48,7,5.99,.22,0xbdbdb7);
  box(0,3.55,16.49,7,.3,.2,navy);
  box(0,3.56,17.82,3.72,.48,.06,navy);
  sign(0,3.46,16.36,pi,1.15,.34,plate('EXIT','#12583d','#f7ffeb'));
  sign(0,3.53,17.87,0,3.68,.35,plate('GYMNASIUM   •   G','#09295b','#e8f2ff'));


  // Blue retractable bleachers, yellow aisle rails and exposed roof steel
  // follow the wide views in MDC's Conference Day album 72177720332430072.
  box(0,9.52,0,50.2,.14,33.2,0x242830);
  for (const s of [-1,1]) {
    box(s*25,5.22,0,.22,8.6,33.2,0xb9b7ae);
    box(s*24.84,2.13,0,.16,2.42,33.2,navy);
    box(s*24.84,3.53,0,.17,.18,33.2,gold);
    const bays = s < 0 ? [[0,50]] : [[-14.3,21.6],[14.3,21.6]];
    for (const [x,w] of bays) {
      box(x,5.22,s*16.48,w,8.6,.22,0xbdbdb7);
      box(x,5.06,s*16.3,w,.44,.18,navy);
      box(x,5.36,s*16.3,w,.1,.18,gold);
    }
  }
  for (let x = -24; x <= 24; x += 3) box(x,9.28,0,.1,.27,33,0x4b5159);
  for (let z = -15; z <= 15; z += 5) {
    for (const y of [8.22,9.24]) box(0,y,z,50,.14,.16,0x666d73);
    for (let j = 0; j < 32; j++) {
      box((j-15.5)*1.56,8.73,z,1.86,.094,.1,0x878a8d,j%2 ? .58 : -.58);
    }
  }
  for (let x = -18; x <= 18; x += 6) {
    for (const z of [-7,0,7]) {
      box(x,8.16,z,2.8,.22,.64,0x67717d);
      box(x,8.03,z,2.7,.065,.56,0xffffff);
      for (const dx of [-1,1]) box(x+dx,8.7,z,.025,1.25,.025,0x666e72);
    }
  }

  function stands(x,side) {
    const width = 7.45;
    for (let i = 0; i < 7; i++) {
      const z = side * (10.87 + i * .82);
      const h = .33 * (i+1);
      const y = floor + h;
      box(x,floor+h/2,z,width,h,.82,0x323b46);
      box(x,y-.08,z,width,.16,.815,i%2 ? 0x124589 : 0x183e72);
      box(x,y-.019,z-side*.386,width,.038,.045,0x7792ac);
      solid(x,z,1.8,.82,y);
      for (let j = -5; j <= 5; j++) {
        if (Math.abs(j)<2) continue;
        const px = x + .594*j;
        box(px,y+.033,z+.13*side,.56,.066,.42,blue);
        box(px,y+.156,z+.326*side,.56,.29,.064,j%3 ? 0x1b5097 : 0x17488a);
      }
      box(x,y+.007,z-side*.353,1.7,.014,.09,0xbcc3c8);
      for (const dx of [-.91,.91]) {
        if (i%2===0) box(x+dx,y+.435,z,.047,.87,.047,gold);
      }
    }
    for (const dx of [-.91,.91]) {
      // Route feet along the center stairs instead of through the seat backs.
      solid(x+Math.sign(dx)*2.31,side*13.33,2.83,5.74);
      box(x+dx,floor+2.18,side*13.33,.06,.065,5.89,gold,0,-side*.383);

    }
  }
  for (const x of [-18,-9,0,9,18]) {
    stands(x,-1);
    if (x) stands(x,1);
  }

  const banner = painted(256,512,c=>{
    c.fillStyle = '#133973';
    c.fillRect(0,0,256,512);
    c.strokeStyle = '#e6bf5b';
    c.lineWidth = 7;
    c.strokeRect(12,12,232,488);
    lettering(c,'MDC',128,91,75,'#f6f4ea',209);
    lettering(c,'★',128,242,122,'#edbd50',200);
    lettering(c,'SHARKS',128,410,52,'#f6f4ea',209);
  });
  const flag = painted(760,400,(c,w,h)=>{
    for(let j=0;j<13;j++){
      c.fillStyle = j%2 ? '#efece6' : '#ac2337';
      c.fillRect(0,j*h/13,w,h/13+1);
    }
    c.fillStyle = '#243565';
    c.fillRect(0,0,304,216);
    for(let j=0;j<9;j++) for(let i=0;i<6-j%2;i++)
      lettering(c,'★',25+i*50+(j%2)*25,22+j*21,17,'white',18);
  });
  sign(-9,6.91,-16.23,0,5.14,2.7,flag);
  for (const x of [-21,-16,-3,3,16,21]) sign(x,6.85,-16.22,0,1.45,2.9,banner);
  for (const x of [-18,-9,9,18]) sign(x,6.85,16.22,pi,1.45,2.9,banner);
  const scoreCanvas = document.createElement('canvas');
  scoreCanvas.width = 768;
  scoreCanvas.height = 300;
  const scoreCtx = scoreCanvas.getContext('2d');
  const scoreTex = new THREE.CanvasTexture(scoreCanvas);
  scoreTex.colorSpace = THREE.SRGBColorSpace;
  scoreTex.anisotropy = 4;
  const drawScoreboard = ({ sharks = 0, guest = 0, guestLabel = 'GUEST', clock = '20:00', period = 1, live = false } = {}) => {
    const c = scoreCtx;
    c.fillStyle = '#091426';
    c.fillRect(0, 0, 768, 300);
    lettering(c, live ? 'GIBSON CENTER  •  LIVE GAME' : 'THEODORE R. GIBSON CENTER', 384, 38, 34, live ? '#fde047' : '#deeafa', 720);
    lettering(c, clock, 384, 122, 85, '#ffb746', 265);
    lettering(c, `HALF   ${period}`, 384, 233, 32, '#f5f4ee', 208);
    const fmt = (n) => String(n).padStart(2, '0');
    lettering(c, 'SHARKS', 120, 106, 36, '#7dd3fc', 210);
    lettering(c, fmt(sharks), 120, 212, 113, '#ff5339', 190);
    lettering(c, guestLabel, 648, 106, 32, '#ffffff', 225);
    lettering(c, fmt(guest), 648, 212, 113, '#ff5339', 190);
    scoreTex.needsUpdate = true;
  };
  drawScoreboard({ sharks: 0, guest: 0, clock: '20:00', period: 1, live: false });
  box(9,6.77,-16.13,6.65,2.72,.44,navy);
  sign(9,6.77,-15.89,0,6.4,2.5,scoreTex);
  sign(0,5.6,16.22,pi,7.5,1.04,plate('MIAMI DADE COLLEGE','#13376d','#efefec'));
  for (const s of [-1,1]) {
    sign(s*24.73,5.84,0,-s*pi/2,12,1.62,plate('HOME OF THE SHARKS','#123971','#f2f2f0'));
    for (let z = -15; z <= 15; z += 1.5) box(s*24.74,2.1,z,.04,2.3,.035,0x293d5c);
    // Portable stanchion, clear backboard, breakaway rim and braided net.
    const x = s*13.14;
    const rim = floor + 3.05;
    box(s*16.5,floor+.45,0,2.35,.9,1.35,navy);
    box(s*16.2,floor+1.63,0,.66,2.8,1.04,blue);
    box(s*14.75,rim+.22,0,3.17,.19,.21,0xa6afb8);
    solid(s*16.5,0,2.35,1.35);
    const glass = new THREE.Mesh(cube,new THREE.MeshBasicMaterial({
      color:0xaed2ed,transparent:true,opacity:.19,depthWrite:false
    }));
    glass.position.set(x,rim+.38,0);
    glass.scale.set(.04,1.07,1.83);
    hall.add(glass);
    for (const j of [-1,1]) {
      box(x,rim+.38+j*.535,0,.064,.057,1.89,white);
      box(x,rim+.38,j*.915,.064,1.1,.052,white);
      box(x-s*.04,rim+.23+j*.22,0,.024,.036,.62,white);
      box(x-s*.04,rim+.23,j*.297,.024,.46,.036,white);
    }
    box(x-s*.085,rim,0,.18,.06,.15,0xe24814);
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(.23,.019,8,36),
      new THREE.MeshBasicMaterial({color:0xe34912}));
    hoop.rotation.x = pi/2;
    hoop.position.set(x-s*.38,rim,0);
    hall.add(hoop);
    const strands = [];
    for (let i=0;i<12;i++) for (const dir of [-1,1]) {
      for(let k=0;k<=4;k++){
        const a = (i + dir*k*.5)*pi/6;
        const r = .23 - Math.min(3,k)*.03;
        const pt = new THREE.Vector3(hoop.position.x+r*Math.cos(a),rim-k*.104,r*Math.sin(a));
        strands.push(pt);
        if(k>0 && k<4) strands.push(pt);
      }
    }
    hall.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(strands),
      new THREE.LineBasicMaterial({color:0xf4f4f4})));
  }

  // Sideline scorer's table with monitors and possession arrow.
  const deskX = -8;
  box(deskX,1.68,9.8,5.2,.084,.7,0x4d5460);
  box(deskX,1.3,9.49,5.18,.74,.09,navy);
  sign(deskX,1.31,9.43,pi,4.7,.59,plate('MDC   /   SHARKS','#112850','#d8e0e9'));
  solid(deskX,9.83,5.2,.86);
  for (const dx of [-1.6,1.6]) {
    box(deskX+dx,1.94,9.8,.54,.37,.065,0x20252b);
    box(deskX+dx,1.78,9.8,.1,.19,.08,0x24262c);
  }
  box(deskX,1.84,9.7,.76,.24,.28,0x24262c);
  sign(deskX,1.84,9.55,pi,.73,.21,plate('◀','#171a21','#ff4626'));

  // Vertical acoustic panels on the two end walls.
  for (const side of [-1,1]) for (const dir of [-1,1]) {
    for (let j=0;j<5;j++) {
      const z = dir*(7.4+j*1.63);
      box(side*24.79,5.97,z,.18,3.92,1.47,0x838788);
      box(side*24.68,6.04,z,.076,3.82,1.38,0xa0a4a4);
    }
  }

  // Surface conduits and slatted return grilles beneath the end trusses.
  for (const side of [-1,1]) {
    box(side*24.72,8.42,0,.28,.48,32,0x545961);
    for (let j = -3;j<=3;j++) {
      box(side*24.53,8.42,j*4.5,.12,.38,2.3,0x242933);
      for (const y of [8.31,8.42,8.53]) box(side*24.45,y,j*4.5,.05,.035,2.25,0x797e87);
    }
    for (let j=-3;j<=3;j++) {
      box(j*6,8.1,side*16.25,.11,2.65,.12,0x727477);
    }
  }

  const structure = new THREE.InstancedMesh(cube,new THREE.MeshStandardMaterial({
    roughness:.8
  }),parts.length);
  parts.forEach(([matrix,color],i)=>{
    structure.setMatrixAt(i,matrix);
    structure.setColorAt(i,color);
  });
  // Keep the arena lit independently of the campus day/night cycle.
  structure.material.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 roomPos;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nroomPos = (instanceMatrix*vec4(position,1.)).xyz;');
    shader.fragmentShader = 'varying vec3 roomPos;\n' + shader.fragmentShader.replace(
      '#include <opaque_fragment>', `
        vec3 n = inverseTransformDirection(normal,viewMatrix);
        float perimeter = max(abs(roomPos.x)/25.,abs(roomPos.z)/16.5);
        float ambient = .47 + .27*n.y + .055*n.x;
        ambient *= 1. - .38*smoothstep(7.4,9.6,roomPos.y);
        ambient *= .7 + .3*smoothstep(.9,1.45,roomPos.y);
        if(perimeter > .95) {
          float u = abs(n.x) > .5 ? roomPos.z : roomPos.x;
          ambient += .16 * (.5+.5*cos(u*1.047)) * smoothstep(2.,7.,roomPos.y);
          ambient -= .09 * smoothstep(.82,1.,min(abs(roomPos.x)/25.,abs(roomPos.z)/16.5));
        }
        outgoingLight = diffuseColor.rgb * ambient + .17 * outgoingLight;
        if(diffuseColor.r > .99 && diffuseColor.g > .99) outgoingLight = vec3(1.55,1.55,1.48);
        #include <opaque_fragment>
      `);
  };
  hall.add(structure);

  // Random live MDC Sharks basketball game (~38% of visits — or guaranteed on a real home game day!)
  let hasBasketballGame = rollHasBasketballGame();
  let basketball = hasBasketballGame
    ? new GibsonBasketballGame(hall, { updateScoreboard: drawScoreboard, isMobile })
    : null;
  let audioRef = null;

  return {
    get hasBasketballGame() { return hasBasketballGame; },
    get basketball() { return basketball; },
    setAudio(audio) {
      audioRef = audio;
      if (basketball) basketball.setAudio(audio);
    },
    upgradeToRealisticPlayers() {
      if (basketball) basketball.upgradeToRealisticPlayers();
    },
    applyLiveSchedule(athletics = []) {
      const homeBball = athletics.find((g) => g.isHome && g.isBasketball);
      if (!homeBball) return;
      // On an actual MDC Sharks home basketball game day, always tip off live!
      if (homeBball.isToday && !basketball) {
        hasBasketballGame = true;
        basketball = new GibsonBasketballGame(hall, { updateScoreboard: drawScoreboard, audio: audioRef, isMobile });
      }
      if (basketball) basketball.setGuestLabel(homeBball.opponent);
    },
    getScoreSummary() {
      if (!basketball) return null;
      return `Sharks ${basketball.sharksScore} – ${basketball.guestLabel} ${basketball.guestScore}`;
    },
    update(player, atmosphere, dt = 0.016, elapsed = 0) {
      hall.visible = inGym(player.x, player.z, 32);
      atmosphere.rainLines.visible = !inGym(player.x, player.z) && atmosphere.rainWetness.value > .05;
      if (basketball && hall.visible) {
        basketball.update(dt, elapsed, player);
      }
    }
  };
}
