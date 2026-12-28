import { createWaterMaterial } from './atmosphere.js';
import * as THREE from 'three';
import { createSignTexture, getFoliageClusterTexture, getPalmFrondTexture } from './textures.js';
import { WORLD_SCALE_X, WORLD_SCALE_Z } from './campusData.js';

// Visual backdrop only. World metres, +Z south. Dynamically scaled to match the
// 1:1 true-scale campus boundary at SW 104 St and SW 107 Ave.
// Reference: Google Maps satellite and Feb 2025 Street View at SW 109 Ct.
// No tiles, photographs, network requests or changes to the playable bounds.
export function buildSurroundings(root, atmosphere, mobile, Batch, asphalt) {
  const sx = WORLD_SCALE_X / 0.25;
  const sz = WORLD_SCALE_Z / 0.25;
  const group = new THREE.Group();
  group.name = 'Kendall surroundings';
  group.scale.set(sx, 1, sz);
  root.add(group);
  const cars = [];
  const blocks = new Batch(), paving = new Batch(), roofs = new Batch();
  const shrubs = new Batch(), roads = new Batch(), litWindows = new Batch();
  const trunks = new Batch(), crowns = new Batch(), palms = new Batch();
  const lamps = new Batch(), signals = new Batch();
  let seed = 107104;
  const random = () => (seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296;
  const pick = list => list[Math.floor(random()*list.length)];
  const white = 0xe9e5da, concrete = 0xbfbdb3, tar = 0x474b50, glass = 0x304858;
  const metal = 0x939ba1, green = 0x426631, yellow = 0xf6bc29;
  function box(x,y,z,w,h,d,color,turn=0,batch=blocks) {
    batch.addPRS(x,y,z,0,turn,0,w,h,d,color);
  }
  function slab(x,z,w,d,color=tar,top=0.04,turn=0) {
    const road = color === tar;
    box(x,top-0.05,z,w,0.1,d,road ? 0xffffff : color,turn,road ? roads : paving);
  }
  function sign(x,y,z,w,h,text,sub='',bg='#164577',accent='#f4e2ad',turn=Math.PI) {
    const map = createSignTexture(text,sub,accent,bg);
    const mat = new THREE.MeshStandardMaterial({ map, emissiveMap:map, emissive:0x999999 });
    atmosphere.registerLamp(mat);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);
    face.position.set(x,y,z);
    face.rotation.y = turn;
    group.add(face);
  }
  function hedge(x,z,w,d,h=1.12) {
    box(x,h*0.46,z,w,h*0.92,d,0x31532b);
    box(x,h*0.92,z,w*0.98,h*0.18,d*0.94,0x587c36);
  }
  function tree(x,z,h=6+random()*6) {
    box(x,h*0.33,z,h*0.047,h*0.66,h*0.047,0x67533d,0,trunks);
    const color = pick([0xb5ba7d,0xdde49e,0x8ea069,0xbdd391]);
    const angle = random()*Math.PI;
    for (let i=0; i<3; i++) {
      crowns.addPRS(x,h*0.74,z,0.16*(i-1),angle+i*Math.PI/3,0,h*1.55,h*0.98,1,color);
    }
    if (!mobile) crowns.addPRS(x,h*0.8,z,-1.32,angle,0,h*1.42,h*1.22,1,color);
  }
  function palm(x,z,h=9+random()*4) {
    box(x,h/2,z,0.32,h,0.32,0x94836a,0,trunks);
    for (let i=0;i<10;i++) {
      const angle = i*2.4;
      const reach = i%2 ? 1.55 : 1.96;
      palms.addPRS(x+Math.sin(angle)*reach,h+(i%2?0.68:-0.23),z+Math.cos(angle)*reach,
        i%2 ? 1.09 : 1.78,angle,0,1.7,4.4,1,0xc7d494);
    }
  }
  function house(x,z) {
    const h = random()<0.16 ? 6.1 : 3.45;
    const w = 11+random()*5;
    const color = pick([0xe9c59e,0xe6e0cc,0xc2d1ca,0xcbb794,0xede1d7]);
    const tile = pick([0xb56c50,0x80665e,0xa54c32,0x736e6a,0xd5b6a0]);
    box(x,h/2,z,w,h,11,color);
    box(x,h,z,w+1,2.1,12,tile,0,roofs);
    for (const side of [-1,1]) {
      for (let y=1.75;y<h;y+=3) {
        box(x+side*w*0.25,y,z,2.5,1.45,11.07,glass);
        box(x,y,z+side*2.5,w+0.08,1.42,2.1,glass);
      }
    }
    box(x,1.15,z,1.35,2.3,11.09,0x725449);
    for (const side of [-1,1]) {
      box(x+side*(w/2+0.14),2.58,z,0.53,0.14,8.3,white);
      box(x+side*(w/2+0.045),1.72,z,0.14,1.4,0.065,white);
    }
    box(x,2.54,z-5.8,2.65,0.16,0.71,white);
    tree(x+8,z+5);
    if (random()<0.42) palm(x-7,z-7);
    else tree(x-6,z-8);
  }
  function commercial(x,z,w,d,h,color=0xdbd2bf) {
    box(x,h/2,z,w,h,d,color);
    box(x,h-0.19,z,w+0.7,0.45,d+0.7,white);
    box(x,h+0.08,z,w-1,0.18,d-1,0xadafae);
    for (let i=-w/2+3;i<w/2-1;i+=4) {
      box(x+i,1.87,z,3.5,2.85,d+0.08,glass,0, i%3 ? blocks : litWindows);
      box(x+i,1.87,z,0.075,2.85,d+0.14,metal);
      if (i%3===0) box(x+i,h+0.6,z,2,1,2.5,metal);
    }
    for (let i=-d/2+3;i<d/2-1;i+=5) box(x,1.84,z+i,w+0.1,2.7,3.9,glass);
    box(x,3.6,z,w+2,0.28,d+2,concrete);
    for (let i=-w/2+1;i<w/2;i+=4) {
      box(x+i,1.7,z-d/2-0.36,0.26,3.4,0.29,white);
      box(x+i+0.85,2.68,z-d/2-0.06,1.4,0.075,0.08,metal);
    }
    box(x,0.14,z,w+2.6,0.22,d+2.6,concrete);
  }
  function parking(x,z,n,side=false) {
    const angle = side ? Math.PI/2 : 0;
    for (let i=0;i<=n;i++) {
      const u = i*3;
      slab(x+(side?0:u),z+(side?u:0),0.092,5.5,white,0.063,angle);
      if (i<n && random()<0.73) cars.push({
        x:x+(side?0:u+1.5), z:z+(side?u+1.5:0), yaw:angle+(random()<0.4?Math.PI:0),
      });
    }
  }

  // Killian Parkway, the 109th Court intersection and SW 107th Avenue.
  for (const side of [-1,1]) {
    slab(side*451,223,300,15.5,tar,0.032);
    for (const [a,b] of [[-600,-260],[-246,-77],[-63,72],[91,252],[267,361],[379,600]]) {
      slab((a+b)/2,223+side*8.9,b-a,1.9,concrete,0.081);
      slab((a+b)/2,223+side*7.42,b-a,0.12,white,0.073);
    }
    for (let x=-365;x<378;x+=9) {
      if (Math.abs(x-80)>11 && Math.abs(x-370)>11) slab(x,223+side*3.75,3,0.13,white,0.069);
    }
    for (let j=0;j<8;j++) slab(80+side*8,216.5+j*1.85,2.9,0.83,0xbcbcb4,0.075);
    for (let x=-275;x<=310;x+=55) {
      if (Math.abs(x-80)<18 || Math.abs(x+70)<12) continue;
      box(x,5.3,223+side*9.9,0.18,10.6,0.18,metal,0,trunks);
      box(x,10.48,223+side*8.6,0.14,0.15,2.7,metal);
      box(x,10.37,223+side*7.4,0.55,0.14,1.14,0xffdeb1,0,lamps);
    }
  }
  for (const x of [80,370,-70]) {
    for (const side of [-1,1]) {
      const z = 223+side*10;
      box(x+side*11,3.6,z,0.28,7.2,0.28,metal,0,trunks);
      box(x+side*11,7.08,223+side*3.6,0.18,0.19,13,metal);
      for (const offset of [1.9,5.5]) {
        box(x+side*11,6.55,223+side*offset,0.38,1.14,0.46,0x2c3033);
        box(x+side*10.79,6.21,223+side*offset,0.095,0.22,0.23,0x39d58a,0,signals);
      }
    }
  }
  // North-facing signal and mast for the campus exit.

  box(84.1,7.14,233,14,0.18,0.18,metal);
  for (const x of [78.5,82]) {
    box(x,6.45,233,0.49,1.29,0.35,0x202124);
    for (let i=0;i<3;i++) {
      box(x,6.86-i*0.39,232.79,0.248,0.25,0.08,i===0?0xff241c:0x3b3734,0,signals);
    }
  }
  sign(86.3,6.47,232.78,4.95,1.1,'SW 104 ST','','#17604c','#ffffff');
  sign(86.3,5.49,232.78,4.95,0.82,'Killian Pkwy','','#17604c','#ffffff');
  slab(80,287,19,114,tar,0.034);
  slab(80,275,6,72,green,0.17);
  for (const z of [245,260,276,292,305]) tree(80,z,8);
  slab(-70,340,12,220,tar,0.092);
  slab(370,0,16,970,tar,0.043);
  slab(370,-136,0.21,700,yellow,0.065);
  slab(370,358,0.21,250,yellow,0.065);
  slab(333,30.5,66,11.5,tar,0.031);
  slab(332,30.5,61,0.22,yellow,0.068);
  for (const side of [-1,1]) {
    slab(313,30.5+side*7,102,1.8,concrete,0.084);
    for (let x=306;x<360;x+=13) palm(x,30.5+side*9);
    slab(370+side*9.5,-100,1.8,621,concrete,0.08);
    for (const z of [-118,-54,11,82,149,206]) {
      box(370+side*10,4.8,z,0.21,9.6,0.21,metal,0,trunks);
      box(370+side*8.5,9.55,z,3.2,0.2,0.31,metal);
      box(370+side*7.3,9.43,z,1.1,0.14,0.48,white,0,lamps);
    }
  }
  box(361,3.8,23,0.19,7.6,0.19,metal,0,trunks);
  box(361,7.5,28.7,0.21,0.2,11.7,metal);
  sign(360.87,6.9,30,5.3,1.25,'SW 107 AVE','','#17604c','#ffffff',-Math.PI/2);
  for (let z=26;z<36;z+=1.5) slab(358,z,2.6,0.62,concrete,0.073);
  slab(-101.25,-360,13,241,tar,0.035);
  for (const side of [-1,1]) slab(-101.25+side*7.6,-243,1.75,89,concrete,0.075);
  slab(-101.25,-360,0.19,241,yellow,0.065);
  slab(0,-294,1140,9,tar,0.044);
  slab(-345,0,9,900,tar,0.046);

  // Postal building, its east-facing customer lot, and the service station opposite.
  slab(32,278,72,81,tar,0.048);
  commercial(13,280,30,52,6.2,0xc2b49b);
  sign(13,4.75,253.85,19,1.8,'UNITED STATES POSTAL SERVICE','Kendall • Miami FL');
  sign(28.13,4.75,279,17,1.8,'UNITED STATES POSTAL SERVICE','','#204881','#e04942',Math.PI/2);
  for (const x of [34,48,61]) parking(x,247,21,true);
  for (const x of [4,18,36,55]) tree(x,237,7);
  slab(116,263,48,56,0xaba9a1,0.048);
  commercial(130,265,13,25,5.2,0xe2dfcc);
  commercial(110,292,26,10,5.1);
  sign(110,4.34,286.87,12,1.29,'CAR WASH','','#a32a27');
  box(109,5.46,260,24,0.78,31,white);
  box(109,5.66,260,24.08,0.31,31.08,0xffc118);
  box(109,5.47,260,24.1,0.13,31.1,0xd84422);
  for (const x of [103,115]) for (const z of [250,260,270]) {
    box(x,2.65,z,0.5,5.3,0.5,white);
    box(x,0.21,z,1.6,0.32,4,concrete);
    box(x,1.32,z-1,1.14,2,0.69,white);
    box(x,1.63,z-1,1.16,0.65,0.71,glass);
    box(x,2.29,z-1,1.18,0.24,0.75,yellow);
    box(x,5.03,z,1.8,0.09,1.8,0xfff5da,0,lamps);
  }
  parking(132,240,2);
  cars.push({x:105.4,z:251,yaw:0},{x:117.6,z:267,yaw:Math.PI});
  box(97,3.9,237,3.2,7.8,0.71,white);
  sign(97,3.15,236.62,3.1,1.41,'Car Wash','','#173958','#ffca14');
  for (const x of [96.8,112,126]) {
    box(x,1.18,235,0.16,2.4,0.16,0x72523c,0,trunks);
    box(x,2.22,235,2.42,2,2.42,0x54783e,0,shrubs);
  }
  sign(97,6.58,236.62,3.1,1.72,'SHELL','Fuel Station','#bf321c','#ffce1a');
  sign(97,4.75,236.62,3.1,1.38,'V-Power','','#363a3c');
  for (const x of [105,117,130,143,168,198,220,251,274,290]) palm(x,235);
  for (const x of [103,124,139]) box(x,0.55,236,9,1,1,green);

  // Low retail strips towards 108th, then apartment courts beyond the east lots.
  // Killian Parkway. House numbers increase westward. The market occupies
  // a separate street parcel. The studio faces 109th Court behind Shell.
  commercial(112,327,28,21,5.8);
  sign(97.88,4.51,327,13,1.58,'Fox-Mar','STUDIOS','#344055','#fcdf94',-Math.PI/2);
  slab(210,281,135,91,tar,0.048);
  commercial(171,289,48,53,8.5,0xad9f8c);
  sign(171,6.11,262.36,24,3.32,'planet fitness','','#542e75','#ffe632');
  commercial(229,283,68,41,7,0xd7c7aa);
  for(const [x,name,number,bg,accent] of [
    [204,'DICED','10840','#214b38','#d3ef85'],
    [222,'Playa Bowls','10836','#126c85','#ffd08b'],
    [243,'SUSHI SAKE','10834','#231f22','#ff6253']
  ]) {
    sign(x,5.28,262.37,15,2.38,name,number,bg,accent);
    box(x,3.45,261.65,16,.28,1.75,0x494941);
    for(const side of [-1,1]) box(x+side*7.8,1.7,261.18,.32,3.4,.32,white);
  }
  for(const x of [147,181,215]) parking(x,242,9);
  for(const x of [147,181,215]) parking(x,254,9);
  commercial(259,247,22,16,6.32,0xe7dac2);
  box(259,5.76,238.8,22.55,.32,.6,0x962e26);
  sign(259,4.72,238.83,19,1.88,'HANNA & TIGER','ASIAN MART   •   10832','#9b251e','#fff3b3');
  sign(247.86,4.82,247,13.8,1.95,'ASIAN MART','Hanna & Tiger','#9b251e','#fff3b3',-Math.PI/2);
  // Double entry, poster windows and a shallow awning on the freestanding shop.
  box(259,1.71,238.82,3.4,3.28,.19,0x26333a);
  for(const side of [-1,1]){
    box(259+side*.82,1.64,238.7,1.52,2.9,.06,0x48616a);
    box(259+side*.13,1.28,238.61,.05,.55,.07,white);
    for(let j=0;j<3;j++) {
      const x=259+side*(3.08+j*1.45);
      box(x,1.65,238.84,1.34,2.72,.14,glass);
      box(x,1.66,238.75,.87,1.17,.035,[0xd59d48,0xc8e1d6,0x9a3732][j]);
      box(x,1.21,238.72,.76,.085,.03,white);
    }
  }
  for(const x of [250,268]) {
    box(x,1.69,238.36,.41,3.4,.41,0x973328);
    hedge(x,236.86,4.2,.78,.75);
  }
  slab(286,305,10,146,tar,0.092);
  slab(340,141,7,143);
  for (const z of [90,145,197,265,321]) {
    for (const x of [317,353]) {
      commercial(x,z,16,31,8.9,pick([white,0xe0c5a5,0xc8c6bb]));
      box(x,6.28,z,16.2,1.6,30,glass);
      box(x,5.31,z,17.3,0.31,32,white);
      for (const dz of [-11,-4,4,11]) box(x,6.4,z+dz,16.38,2.1,0.65,white);
      tree(x-10,z-11);
      palm(x+10,z+9);
    }
  }
  // Church and academy along the northern part of the 107th corridor.
  slab(332,-26,56,49,tar,0.048);
  parking(309,-42,12,true);
  box(330,4,-27,19,8,29,0xe6dfcf);
  box(330,8,-27,21,5,31,0x76645b,0,roofs);
  box(330,13,-16,1.8,6.5,1.8,white);
  box(330,16.2,-16,2,7,2,white,0,roofs);
  commercial(341,-115,35,32,8);
  commercial(346,-166,25,25,6);
  for (let z=-228;z<215;z+=13) {
    if (Math.abs(z-30)>13) tree(303+random()*2,z);
    if (z<0) tree(361,z);
  }

  // The narrow western retention pond south of the SW 102nd alignment.
  const water = createWaterMaterial(false);
  atmosphere.registerWaterMaterial(water);
  const pond = new THREE.Mesh(new THREE.PlaneGeometry(9.5,77,5,17),water);
  pond.rotation.x = -Math.PI/2;
  pond.position.set(-305.4,0.11,158);
  group.add(pond);
  for (let z=-236;z<212;z+=24) {
    hedge(-313,z,1.7,23,1.42);
    box(-315,0.92,z,0.17,1.84,24,0xb89c7c);
    for (let dz=-10;dz<=10;dz+=5) box(-314.82,1,z+dz,0.24,2,0.28,0x867058);
    if (z>104) tree(-311,z+6,6.6);
  }
  for (let z=-254;z<211;z+=25) {
    hedge(387,z,1.2,20,1.25);
    slab(389,z+11,21,4,concrete,0.052);
    tree(384,z-5);
  }
  for (let x=-285;x<282;x+=17) {
    if (Math.abs(x+101)>15) hedge(x,-248,16,1.7,1.7);
  }
  // Single-family blocks west of the ponds, north of the fields, and beyond 107th.
  for (let x=-407;x<532;x+=23) {
    if (Math.abs(x+101)<16 || Math.abs(x-370)<19 || Math.abs(x+345)<16) continue;
    for (const z of [-317,-347,-387]) house(x,z+random()*4);
    if (x < -303 || x > 390) continue;
    for (let i=0;i<5;i++) tree(x+random()*20,-249-random()*34,8+random()*7);
  }
  for (const x of [-366,-420,424,478]) slab(x,0,7,790,tar,0.032);
  for (let z=-261;z<405;z+=25) {
    if (Math.abs(z-223)<22) continue;
    for (const x of [-397,-324,400]) house(x+random()*3,z);
    if (z<85) house(449,z);
    if (z<30) house(501,z);
    if (z<213) tree(-313,z);
  }
  for (const x of [-281,-236,-192,-148,-107,-40]) {
    for (const z of [256,286,327,373]) house(x+random()*5,z);
    tree(x+10,240);
    tree(x-7,241);
    slab(x+17,311,7,139,tar,0.036);
  }
  slab(-183,307,226,8,tar,0.043);
  for (let x=-302;x<352;x+=12) {
    tree(x,364+random()*26,9+random()*6);
    if (x>0) tree(x,337+random()*12);
  }
  // The Don Shula Expressway runs diagonally southeast of the campus.
  const turn = -0.74;
  slab(526,222,33,560,0x787976,0.11,turn);
  slab(526,222,2.2,560,concrete,0.28,turn);
  for (let n=-2;n<=4;n++) {
    const x = 526+n*23;
    box(x,3.3,223,1.9,6.6,13,concrete);
  }
  box(549,6.6,223,162,1.2,18,concrete);
  slab(549,223,162,16,tar,7.22);
  for (const x of [423,675]) {
    const slope = x<526 ? 0.079 : -0.079;
    paving.addPRS(x,3.57,223,0,0,slope,90,0.18,16,tar);
  }

  // A hip roof with ridge along the long axis, shared across the neighborhood.
  const roof = new THREE.BoxGeometry(1,1,1);
  const position = roof.attributes.position;
  for (let i=0;i<position.count;i++) {
    if (position.getY(i)>0) {
      position.setX(i,position.getX(i)*0.42);
      position.setZ(i,position.getZ(i)*0.04);
    }
    position.setY(i,position.getY(i)+0.5);
  }
  roof.computeVertexNormals();
  const basic = new THREE.MeshStandardMaterial({roughness:0.86});
  const cube = new THREE.BoxGeometry();
  function flush(batch,geo,mat,shadow=false) {
    const mesh = batch.build(geo,mat,{castShadow:shadow,receiveShadow:true});
    if (mesh) group.add(mesh);
  }
  flush(shrubs,new THREE.DodecahedronGeometry(0.55,1),basic,true);
  flush(blocks,cube,basic,true);
  flush(paving,cube,basic);
  flush(roads,cube,asphalt);
  const interior = new THREE.MeshStandardMaterial({emissive:0xad8963,roughness:0.27});
  atmosphere.registerLamp(interior);
  flush(litWindows,cube,interior);
  flush(roofs,roof,basic,true);
  flush(trunks,new THREE.CylinderGeometry(0.42,0.53,1,7),basic,true);
  const leaf = map => new THREE.MeshStandardMaterial({map,side:THREE.DoubleSide,alphaTest:0.39,roughness:0.85});
  flush(crowns,new THREE.PlaneGeometry(),leaf(getFoliageClusterTexture('oak')),!mobile);
  const frond = new THREE.PlaneGeometry(1,1,1,6);
  const p = frond.attributes.position;
  for (let i=0;i<p.count;i++) p.setZ(i,0.62*p.getY(i)**2);
  frond.computeVertexNormals();
  flush(palms,frond,leaf(getPalmFrondTexture()),!mobile);
  const light = new THREE.MeshStandardMaterial({emissive:0xffefd3});
  atmosphere.registerLamp(light);
  flush(lamps,cube,light);
  flush(signals,cube,new THREE.MeshBasicMaterial());
  return cars.map(c => ({ x: c.x * sx, z: c.z * sz, yaw: c.yaw }));
}
