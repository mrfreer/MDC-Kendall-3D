import { IndoorLife } from './indoorLife.js';
import * as THREE from 'three';
import { BUILDINGS, rectTo3D, to2D, gymCenter } from './campusData.js';
import { buildSuite, doorway } from './roomDesign.js';

// Published clear dimensions in feet/inches take precedence over rounded
// areas. MDC lists only floor area for McCarthy Hall and the two R rooms.
// mdc.edu/kendallfacilityreservations/facilities/{conference-rooms,auditorium}
const ft = .3048, sqft = ft * ft, pi = Math.PI;
const conference = (id, width, length, count) =>
  [id, width * ft, length * ft, 9 * ft, count];
const fp = (code, part = 0) => rectTo3D(BUILDINGS.find((b) => b.code === code).parts[part]);
const b9 = fp('9'), b8 = fp('8'), b6 = fp('6'), b2 = fp('2'), bM0 = fp('M', 0), bM1 = fp('M', 1), bK = fp('K'), bR = fp('R');
const bMLobbyX = bM0.x + 1.65;
const bMLobbySouthZ = bM0.z + bM0.d * 0.5 - 29.5;
const wings = [
  { code:'9', name:'Building 9 · Engineering', center:[b9.x, b9.z],
    doors:[[b9.x - b9.w / 2, b9.z, -pi/2], [b9.x + b9.w / 2, b9.z, pi/2]],
    rooms:[['Classroom',10.6,10.2,3.15,24]] },
  { code:'8', name:'Food Court, Bookstore & AI Center', center:[b8.x, b8.z],
    doors:[[b8.x, b8.z + b8.d / 2, 0]],
    rooms:[
      ['Food Court',15.2,12.4,3.8,18],
      ['Bookstore',13.2,11.4,3.6,10],
      ['AI Center',13.6,11.2,3.6,14],
    ] },
  { code:'6', name:'Building 6 · Prof. Freer & McCarthy Hall', center:[b6.x, b6.z],
    doors:[[b6.x + b6.w / 2, b6.z - 9, pi/2], [b6.x, b6.z + b6.d / 2, 0]],
    rooms:[['JavaScript',11.6,10.2,3.15,24],['6120',20.6,4450*sqft/20.6,7.4,274],['ENTEC',10.6,10.2,3.15,24]] },
  { code:'2', name:'Learning Commons', center:[b2.x, b2.z],
    doors:[[b2.x, b2.z - b2.d / 2, pi], [b2.x - 9, b2.z + b2.d / 2 + 1.24, 0]],
    rooms:[['Library',21,15,3.7,24]] },
  { code:'M', name:'Arts & Philosophy', center:[bM1.x, bM1.z],
    doors:[
      [bM1.x + bM1.w / 2, bM1.z, pi/2],
      [bMLobbyX, bMLobbySouthZ, 0],
    ],
    rooms:[
      ['Arts & Philosophy',11,10,3.1,16],
      ['MDC Historical Gallery',14.8,11.6,3.85,8],
    ] },
  { code:'K', name:'Fascell Conference Center', center:[bK.x, bK.z], turn:pi/2,
    doors:[[bK.x + bK.w / 2, bK.z, pi/2], [bK.x - bK.w / 2, bK.z, -pi/2]],
    rooms:[conference('K422',24+8/12,37+4/12,26),conference('K423',19.5,29,10),
      conference('K424',19.5,18+1/12,12),conference('K425',19.5,18+1/12,8)] },
  { code:'R', name:'Conference rooms  •  Floor 4', center:[bR.x, bR.z],
    doors:[[bR.x, bR.z + bR.d / 2, 0]],
    rooms:[['R404',4.5,328*sqft/4.5,2.85,12],['R408',4.5,307*sqft/4.5,2.85,12]] },
  { code:'G', name:'Fitness & Wellness Center', center:[gymCenter.x + 15.6, gymCenter.z],
    doors:[[gymCenter.x + 15.6, gymCenter.z + 17.65, 0, 0.915]],
    rooms:[['Fitness Center',18.6,14.4,3.85,10]] },
];

// A separate, enclosed layer keeps these interpreted floor plans independent
// from the campus' solid building meshes and outdoor physics.
const deck = 48;
const clamp = THREE.MathUtils.clamp;
function repel(point, obstacle, r) {
  const dx = point.x - obstacle.x, dz = point.z - obstacle.z;
  const ax = obstacle.w/2 + r - Math.abs(dx);
  const az = obstacle.d/2 + r - Math.abs(dz);
  if (ax <= 0 || az <= 0) return;
  if (ax < az) point.x += Math.sign(dx || 1) * ax;
  else point.z += Math.sign(dz || 1) * az;
}

export class AcademicInteriors {
  constructor(scene, player) {
    this.scene = scene;
    this.player = player;
    this.suites = new Map();
    this.entries = [];
    this.gymLife = IndoorLife.gym(scene);
    const light = new THREE.HemisphereLight(0xfff9f2,0xd6d9ee,1.65);
    light.layers.set(2);
    scene.add(light);
    for (const wing of wings) for (const door of wing.doors) {
      this.entries.push(doorway(scene, wing, door));
    }
  }

  update() {
    const p=this.player;
    for (const door of this.entries) door.visible = !this.active && door.position.distanceToSquared(p.pos)<55*55;
    if(this.active && this.actor!==p.avatar) {
      this.actor=p.avatar;
      this.actor.traverse(obj=>obj.layers.enable(2));
    }
  }

  walkingThrough() {
    const p=this.player;
    if (p.speed<.8 || !(p.keys.has('KeyW') || p.keys.has('ArrowUp') || p.touchMove.y>.55)) return false;
    const target=this.target();
    if (!target) return false;
    if(this.active) {
      const v=this.local(p.pos);
      return v.z>3.08 && Math.abs(v.x)<1.21 && Math.cos(p.camYaw-this.active.group.rotation.y)>.76;
    }
    const [x,z,yaw]=target.door;
    const dx=p.pos.x-x,dz=p.pos.z-z;
    return Math.cos(p.camYaw-yaw)<-.76 &&
      dx*Math.sin(yaw)+dz*Math.cos(yaw)<1.48 && Math.abs(dx*Math.cos(yaw)-dz*Math.sin(yaw))<1.38;
  }

  target() {
    const p = this.player;
    if (p.activeVehicle || p.seatedBench) return null;
    if (this.active) {
      const v = this.local(p.pos);
      // Walking through the entrance already put us inside. Don't let a
      // follow-up E immediately send the player back to the breezeway.
      if (['6', '9'].includes(this.entryWing) && Math.cos(p.camYaw-this.active.group.rotation.y)<=0) return null;
      if (v.z < .4 || Math.abs(v.x) > 2.45) return null;
      return {kind:'door',id:'leave',label:'Return to campus',mobileLabel:'EXIT'};
    }
    for (const wing of wings) for (const door of wing.doors) {
      const [x,z,yaw] = door;
      const dx = p.pos.x-x, dz = p.pos.z-z;
      const out = dx*Math.sin(yaw)+dz*Math.cos(yaw);
      const nine=wing.code==='9';
      if (out < -.01 || out > (nine?5.8:4.2) || Math.abs(dx*Math.cos(yaw)-dz*Math.sin(yaw))>(nine?3:2.4)) continue;
      return {kind:'door',id:'enter'+wing.code,wing,door,
        label:'Enter '+wing.name, mobileLabel:'ENTER'};
    }
    return null;
  }

  use() {
    const target = this.target();
    if (!target) return;
    const p = this.player;
    if (this.active) {
      const [x,z,yaw] = this.entry;
      const exit = to2D(x+Math.sin(yaw)*2.3,z+Math.cos(yaw)*2.3);
      p.teleportTo2D(exit.x,exit.y,yaw);
      return;
    }
    const {wing,door} = target;
    this.entryWing=wing.code;
    this.entry = door;
    if (!this.suites.has(wing.code)) {
      const suite = buildSuite(wing);
      suite.group.position.set(wing.center[0],deck,wing.center[1]);
      suite.group.rotation.y = wing.turn || 0;
      suite.group.traverse(obj=>obj.layers.set(2));
      this.scene.add(suite.group);
      suite.life=new IndoorLife(this.scene,suite);
      this.suites.set(wing.code,suite);
    }
    const suite = this.suites.get(wing.code);
    this.active = suite;
    suite.group.visible = suite.life.root.visible = true;
    this.near = p.camera.near;
    p.camera.near = .065;
    p.camera.layers.set(2);
    this.update();
    p.pos.copy(suite.group.localToWorld(new THREE.Vector3(0,0,2.25)));
    const front = suite.rooms.reduce((a,b)=>Math.abs(a.x)<Math.abs(b.x)?a:b);
    p.camYaw = p.heading = pi + suite.group.rotation.y - Math.atan2(front.x,2.25);
    p.speed = p.velY = 0;
    p.onGround = true;
    p.camPitch = .08;
    p.avatar.position.copy(p.pos);
    p.camera.position.copy(p.pos).y += 1.65;
  }

  leave() {
    if (!this.active) return;
    this.player.camera.layers.set(0);
    this.player.camera.near = this.near;
    this.active.group.visible = this.active.life.root.visible = false;
    this.active = null;
    this.actor = null;
  }

  local(pos) { return this.active.group.worldToLocal(pos.clone()); }

  location() {
    if (!this.active) return '';
    const v = this.local(this.player.pos);
    const room = this.active.rooms.find(r=>v.z<0 && Math.abs(r.x-v.x)<r.w/2);
    return (room ? room.id : this.active.name).toUpperCase();
  }

  move(dt,x,z) {
    const suite = this.active;
    const pos = this.local(this.player.pos);
    const next = this.local(new THREE.Vector3(x,deck,z));
    const steps = Math.max(1,Math.ceil(pos.distanceTo(next)/.12));
    const dx = (next.x-pos.x)/steps, dz = (next.z-pos.z)/steps;
    for(let i=0;i<steps;i++) {
      pos.x += dx;
      pos.z += dz;
      for (const wall of suite.blocks) repel(pos,wall,.25);
    }
    pos.y = suite.height(pos.x,pos.z);
    this.roll(dt,pos);
    this.player.pos.copy(suite.group.localToWorld(pos));
  }

  roll(dt,pos) {
    const {chairs,blocks,place} = this.active;
    for (const c of chairs) {
      if (c.occupied || c.station || c.dining) continue;
      const dx = c.x-pos.x, dz = c.z-pos.z;
      const distance = Math.hypot(dx,dz);
      if (distance < .6 && distance > .001) {
        const kick = Math.min(2.1,(.6-distance)*15);
        c.vx = dx/distance*kick;
        c.vz = dz/distance*kick;
      }
      if (Math.abs(c.vx)+Math.abs(c.vz)<.008) continue;
      const beforeX=c.x,beforeZ=c.z;
      c.x+=c.vx*dt;
      c.z+=c.vz*dt;
      for(const other of chairs) {
        if(other===c) continue;
        const x=c.x-other.x,z=c.z-other.z,d=Math.hypot(x,z);
        if(d>0 && d<.61) { c.x+=x*(.61-d)/d; c.z+=z*(.61-d)/d; }
      }
      for(const wall of blocks) if(!wall.person) repel(c,wall,.29);
      c.z=Math.min(c.z,-.57);
      c.yaw+=((c.x-beforeX)-(c.z-beforeZ))*.65;
      const gap=Math.hypot(c.x-pos.x,c.z-pos.z);
      if(gap<.48 && gap>.001) {
        pos.x+=(pos.x-c.x)*(.48-gap)/gap;
        pos.z+=(pos.z-c.z)*(.48-gap)/gap;
        for(const wall of blocks) repel(pos,wall,.25);
      }
      const drag=Math.exp(-5*dt);
      c.vx*=drag; c.vz*=drag;
      place(c);
    }
  }

  camera() {
    const p = this.player, cam = p.camera;
    const pos = this.local(p.pos);
    const yaw = p.camYaw - this.active.group.rotation.y;
    const sx = Math.sin(yaw), sz = Math.cos(yaw);
    const room = this.active.rooms.find(r=>pos.z<0 && Math.abs(r.x-pos.x)<r.w/2);
    let dist=0;
    for(let i=1;i<=28;i++) {
      const x=pos.x-sx*i*.1,z=pos.z-sz*i*.1;
      if(this.active.blocks.some(b=>b.wall && Math.abs(x-b.x)<b.w/2+.21 && Math.abs(z-b.z)<b.d/2+.21)) break;
      dist=i*.1;
    }
    p.avatar.visible=dist>1;
    const nearDoorThreshold = Math.abs(pos.z) < 1.1 || Math.abs(pos.z - sz * dist) < 1.1;
    let ceiling = Math.max(pos.z,pos.z-sz*dist)>-.3 ? 2.65 : (room?.h || 2.8);
    if (nearDoorThreshold) ceiling = Math.min(ceiling, 2.40);
    const y = Math.min(ceiling-.32,pos.y+1.61+dist*Math.sin(p.camPitch));
    const at = this.active.group.localToWorld(new THREE.Vector3(pos.x-sx*dist,Math.max(pos.y+1.1,y),pos.z-sz*dist));
    cam.position.copy(at);
    cam.lookAt(p.pos.x+Math.sin(p.camYaw)*1.6,p.pos.y+1.51-Math.sin(p.camPitch)*1.6,p.pos.z+Math.cos(p.camYaw)*1.6);
  }
}
