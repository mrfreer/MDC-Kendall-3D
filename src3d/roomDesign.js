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

export function doorway(scene,wing,[x,z,yaw]) {
  const door=new THREE.Group();
  door.position.set(x,0,z);
  door.rotation.y=yaw;
  scene.add(door);
  const depth=wing.code==='R'?.4:wing.code==='2'&&z>100?.15:.92;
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
  backing.position.set(0, 1.48, depth - 0.14);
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
  add(0, 2.94, depth - 0.04, 3.46, 0.14, 0.28, frameMat);
  for (const dx of [-1.66, 1.66]) add(dx, 1.48, depth - 0.04, 0.14, 2.96, 0.28, frameMat);
  add(0, 1.44, depth, 0.075, 2.86, 0.09, frameMat);
  add(0, 2.48, depth + 0.01, 3.24, 0.06, 0.08, frameMat);
  add(0, 0.16, depth + 0.01, 3.24, 0.2, 0.06, steelMat);
  for (const dx of [-0.15, 0.15]) add(dx, 1.24, depth + 0.09, 0.045, 0.68, 0.06, steelMat);
  for (const s of [-1, 1]) {
    add(0.82 * s, 1.26, depth + 0.03, 1.38, 0.045, 0.05, steelMat);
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
  const blocks=[],rooms=[],chairs=[];
  const total=wing.rooms.reduce((sum,r)=>sum+r[1]+.18,0);
  function solid(x,z,w,d,wall=false) { blocks.push({x,z,w,d,wall}); }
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

  function library({x,w,d}) {
    const books=[0x947143,0x495e65,0x893b30,0x30394e,0x326776,0xadad93,0x742a40];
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

    // 3. Signature MDC Learning Commons white-framed display shelf with layered blue/teal wave endcap graphic!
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
    // Right-foreground white display bookshelf facing the main hub (clear of walkways!)
    const shelfX = x + 6.95, shelfZ = -1.2;
    box(shelfX, 0.78, shelfZ, 2.35, 1.56, 0.62, 0xf1f3f5);
    solid(shelfX, shelfZ, 2.35, 0.62);
    panel(group, shelfX - 1.19, 0.78, shelfZ, 0.64, 1.56, waveEndcapTex, -pi / 2);
    panel(group, shelfX + 1.19, 0.78, shelfZ, 0.64, 1.56, waveEndcapTex, pi / 2);
    for (let row = 0; row < 4; row++) {
      box(shelfX, 0.22 + row * 0.34, shelfZ - 0.31, 2.24, 0.03, 0.22, 0xe2e6ea);
      for (let j = 0; j < 20; j++) {
        const bh = 0.22 + (j % 3) * 0.035;
        box(shelfX - 1.0 + j * 0.105, 0.24 + row * 0.34 + bh / 2, shelfZ - 0.33, 0.088, bh, 0.18, books[(j * 7 + row * 5) % books.length]);
      }
    }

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
    for (const s of [-1,1]) {
      for(let i=0;i<3;i++) {
        const px=x+s*(2.36+i*2.88);
        box(px,1.12,-d+.34,2.82,2.24,.53,0x564e43);
        solid(px,-d+.34,2.82,.53);
        for(let row=0;row<6;row++) {
          box(px,.136+row*.347,-d+.59,2.8,.032,.36,0xa4947d);
          for(let j=0;j<34;j++){
            const h=.229+.073*Math.sin(i+j*21+row*42);
            box(px-1.311+j*.0795,.154+row*.347+h/2,-d+.62,.075,h,.244,books[(j*23+row*17+i)%7]);
          }
        }
      }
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
          box(ax+.57,.797,z+side*.39,.32,.033,.38,0x94644e);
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
    panel(group,x,2.89,-d+.08,6.2,.79,doorwaySignTexture('2','Learning Commons'));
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

    // 4. Oak Dining Tables with Signature Bright Electric-Blue Molded Cafe Chairs (frame_01180!)
    const brightBlue = 0x1d78d8;
    const oakTop = 0xc79258;
    for (const tx of [x - 3.6, x, x + 3.6]) {
      for (const tz of [-3.4, -7.2]) {
        table(tx, tz, 1.7, 1.15, oakTop);
        chair(tx - 0.45, tz + 0.85, 0, brightBlue);
        chair(tx + 0.45, tz - 0.85, pi, brightBlue);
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
    // Checkout counter on left-rear wall
    box(x - w * 0.5 + 0.85, 0.52, -7.8, 1.25, 1.04, 3.4, 0x334155);
    box(x - w * 0.5 + 0.85, 1.06, -7.8, 1.32, 0.08, 3.5, 0xd8c9b4);
    solid(x - w * 0.5 + 0.85, -7.8, 1.35, 3.5);

    // 3. Center Floor: MDC Sharks Apparel Tables (Hoodies, Caps, Tees, Backpacks!)
    const apparelColors = [0x12428c, 0x1e3a8a, 0xe2e8f0, 0xf3b738, 0x0f172a, 0x0284c7];
    for (const [tx, tz] of [[x - 0.8, -4.2], [x + 3.0, -4.2], [x - 0.8, -7.6], [x + 3.0, -7.6]]) {
      table(tx, tz, 2.2, 1.2, 0xcbb89d);
      // Folded stacks of MDC Sharks hoodies & t-shirts on display tables
      for (let k = -2; k <= 2; k++) {
        box(tx + k * 0.4, 0.86, tz - 0.2, 0.32, 0.16 + ((k + 3) % 3) * 0.06, 0.42, apparelColors[Math.abs(k + 2) % apparelColors.length]);
        box(tx + k * 0.4, 0.85, tz + 0.25, 0.32, 0.14 + (Math.abs(k) % 2) * 0.06, 0.4, apparelColors[Math.abs(k + 4) % apparelColors.length]);
      }
      // Browsing stool/seat beside each apparel/study table for Bookstore NPCs!
      chair(tx, tz + 1.05, 0, 0x1e3a8a);
    }

    // 4. Back Wall: Textbook Aisles & Crisp MDC Bookstore Header Banner
    const books = [0x1e3a8a, 0x893b30, 0x2f6b58, 0xb45309, 0x475569, 0x7c2d12, 0x0369a1];
    for (let i = -2; i <= 2; i++) {
      const bx = x + i * 2.35;
      box(bx, 1.1, -d + 0.38, 2.15, 2.2, 0.52, 0x272c35);
      solid(bx, -d + 0.38, 2.15, 0.54);
      for (let row = 0; row < 5; row++) {
        box(bx, 0.22 + row * 0.38, -d + 0.62, 2.05, 0.035, 0.34, 0xd8dce0);
        for (let j = 0; j < 22; j++) {
          const bh = 0.24 + ((i + j + row) % 3) * 0.035;
          box(bx - 0.94 + j * 0.088, 0.24 + row * 0.38 + bh * 0.5, -d + 0.64, 0.075, bh, 0.24, books[(j * 5 + row * 3 + Math.abs(i)) % books.length]);
        }
      }
    }
    panel(group, x, 2.86, -d + 0.08, 7.6, 0.78, doorwaySignTexture('8', 'MDC Bookstore · Kendall'));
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
    const dark=id==='6120'||id==='Food Court'||id==='Bookstore',glass=id.startsWith('R');
    const base=id==='6120'?-2.3:0;
    const col=id==='6120'?0x20202a:id==='Food Court'?0xe2d5c3:id.startsWith('K')?0xe1d6c0:ivory;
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
      const type=id==='Library'?'library_carpet':id==='Food Court'?'dark':id==='Bookstore'?'warm':id==='AI Center'?'tile':id.startsWith('K')?'warm':id==='Arts & Philosophy'?'tile':
        ['ENTEC','Classroom','JavaScript'].includes(id)?'class':'stone';
      panel(group,x,0,-d/2,w,d,finish(type,w,d),0,-pi/2);
      if(id==='Library') library(room);
      else if(id==='Food Court') foodCourt(room);
      else if(id==='Bookstore') bookstore(room);
      else if(id==='AI Center') aiCenter(room);
      else if(id.startsWith('K')||glass) conference(room);
      else classroom(room);
      room.seats=chairs.slice(startSeat+(indoorPeople[id].teacher?1:0));
    }
  }
  // Wayfinding at each end keeps the exit easy to find from distant rooms.
  for(const side of [-1,1]) if(width>13)
    panel(group,side*(width/2-.104),1.66,1.84,2.12,.38,label(wing.name),-side*pi/2);
  build(chairs);
  return {group,rooms,blocks,chairs,place,name:wing.name,
    height(px,z) {
      const r=rooms.find(r=>r.floorAt && Math.abs(px-r.x)<r.w/2);
      return r && z<0?r.floorAt(px,z):0;
    }};
}
