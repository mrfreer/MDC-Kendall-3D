import { FoodCourt, eat } from './foodCourt.js';
import * as THREE from 'three';
import { campusCharacters } from './campusCharacters.js';
import { buildCharacterMesh } from './playerAndVehicles.js';
import { reach } from './courtyardLife.js';
import { inGym, gymCenter } from './campusData.js';
import { indoorPeople } from './studentStories.js';

const pi=Math.PI;
const blueSeats=[0,2,4,9,12,16,19,23];
const seats={
  Gibson:[0,1,2,3],
  JavaScript:blueSeats,Classroom:blueSeats,ENTEC:[1,3,7,10,12,14,18,21],
  'Arts & Philosophy':[0,3,6,8,10,15],
  'MDC Historical Gallery':[0,1,2,3],
  Library:[0,3,5,8,10,13,15,18,21,22],
  'AI Center':[0,1,2,3,4,5],
  'Food Court':[0,2,4,6,8,10,1,11],
  Bookstore:[0,1,2,3],
  'Fitness Center':[0,1,2,3,4,5,6],
  K422:[1,6,13,17],K423:[2,5],K424:[0,3],K425:[1,4],R404:[2,7],R408:[3,8],
};
const shirts=[0xd56c53,0x235799,0x508268,0xbb803c,0x734991,0x406879];
const v=new THREE.Vector3();
const geometry=new THREE.BoxGeometry();
const materials=new Map();
function detail(parent,x,y,z,w,h,d,color) {
  if(!materials.has(color)) materials.set(color,new THREE.MeshStandardMaterial({color}));
  const mesh=new THREE.Mesh(geometry,materials.get(color));
  mesh.scale.set(w,h,d);mesh.position.set(x,y,z);
  mesh.layers.set(2);parent.add(mesh);
  return mesh;
}

function studyGear(s) {
  if(s.role==='type' && s.actor?.bones.head) {
    const head=s.actor.bones.head;
    const set=new THREE.Group();
    head.add(set);
    for (const side of [-1,1]) {
      detail(set,.093*side,.097,0,.044,.096,.091,0x242c39);
      detail(set,.111*side,.103,0,.016,.065,.063,0x8191b3);
    }
    const band=new THREE.Mesh(new THREE.TorusGeometry(.098,.012,5,20,pi),materials.get(0x242c39));
    band.scale.y=1.32;band.position.y=.106;band.layers.set(2);set.add(band);
  }
  if(s.role==='type' || s.role==='read') {
    // A paper on one side of the laptop, a colored chart on its display.
    const x=.343;
    detail(s.group,x,.788,.568,.302,.011,.257,0x2e4b61);
    for(const side of [-1,1]) {
      detail(s.group,x+side*.073,.799,.568,.139,.011,.25,0xfff7dd);
      for(let j=0;j<5;j++)detail(s.group,x+side*.073,.806,.51+j*.029,.106,.002,.005,0x616f81);
    }
    detail(s.group,0,1.01,.783,.483,.317,.004,0xdbe4eb);
    detail(s.group,0,1.148,.777,.479,.043,.005,0x365697);
    for(let j=0;j<5;j++){
      const h=.041+.092*Math.abs(Math.sin(s.person.index+j*.8));
      detail(s.group,.168-j*.081,.926+h/2,.777,.061,h,.006,j%2?0x239f93:0x4a6ab4);
    }
  }
  if(s.role==='curl' && s.actor?.bones) {
    // Attach real matte-black rubber dumbbells to both hands (frame_00088!)
    for (const hand of [s.actor.bones.leftHand, s.actor.bones.rightHand]) {
      if (!hand) continue;
      const db = new THREE.Group();
      detail(db, 0, 0.04, 0, 0.22, 0.028, 0.028, 0xc8d0d8);
      detail(db, -0.09, 0.04, 0, 0.055, 0.11, 0.11, 0x181b20);
      detail(db, 0.09, 0.04, 0, 0.055, 0.11, 0.11, 0x181b20);
      hand.add(db);
    }
  }
  if(s.role==='notes') {
    const x=s.tablet?-.117:0,z=s.tablet?.356:.53,y=s.tablet?.782:.789;
    detail(s.group,x,y,z,.281,.012,.208,0x9e6331);
    detail(s.group,x,y+.009,z,.27,.009,.198,0xfff2d6);
    for(let i=0;i<4;i++)detail(s.group,x,y+.015,z+.057-i*.03,.204,.002,.003,0x8398ad);
    s.pen=detail(s.group,x,y+.058,z,.009,.118,.01,0xe3a632);
    s.pen.rotation.z=.41;
  }
}

function makeActor(s) {
  const {person,seated}=s;
  const id=person.index,phase=(id*.619+.23)%1;
  const shirtColor=s.uniform ?? (person.id==='faculty.freer'?0x0f3b6e:shirts[id%shirts.length]);
  const actor=campusCharacters.createCharacter({
    name:person.name,isProfessor:!!person.lesson,withBackpack:false,shirtColor,
    archetype:(person.lesson?person.lesson.male:id%2)?'male':'female',
    heightScale:.955+phase*.08,phaseOffset:phase,speedVariance:.87+.21*phase,
    defaultAnim:seated?'sit_idle':'talk',
  });
  const group=actor?.group || buildCharacterMesh({shirtColor,skinColor:[0xb27c56,0x915e42,0xe2b088][id%3],
    hairColor:0x372218,backpackColor:0x355376,isProfessor:!seated});
  group.traverse(o=>{o.layers.set(2);o.castShadow=false;});
  if(actor) {
    actor.controller.update(.02);
    const hips=actor.modelRoot.getObjectByName('Hips');
    if(seated && hips) {
      hips.getWorldPosition(v);
      actor.modelRoot.position.y+=(s.role==='audience'?.59:.62)-v.y;
      actor.modelRoot.position.z-=v.z;
    }
  } else if(seated) {
    const u=group.userData;
    u.bodyRoot.position.y=.53;
    u.leftLeg.rotation.x=u.rightLeg.rotation.x=-1.48;
    u.leftKnee.rotation.x=u.rightKnee.rotation.x=1.5;
    u.leftArm.rotation.x=u.rightArm.rotation.x=-.59;
    u.leftElbow.rotation.x=u.rightElbow.rotation.x=-1;
  }
  group.position.copy(s.position);
  group.rotation.y=s.yaw;
  s.actor=actor;s.group=group;
  s.phase=phase*2*pi;
  studyGear(s);
}

// The people use world coordinates, just like the courtyard chat camera.
// The room geometry and movement contacts use wing-local coordinates.
export class IndoorLife {
  static gym(scene) {
    // Front bleacher rows in gibson.js. The hall already owns collision.
    const group=new THREE.Group();
    group.position.set(gymCenter.x,0,gymCenter.z);
    const seats=[[-1,-9,3],[-1,-9,5],[1,9,-3],[1,9,-5]].map(([side,x,j])=>({
      x:x+j*.594,z:side*10.72,yaw:side<0?pi:0
    }));
    const room={id:'Gibson',x:0,w:51,seats};
    return new IndoorLife(scene,{group,rooms:[room],height:()=>.84,blocks:[],gym:true});
  }

  constructor(scene,suite) {
    this.suite=suite;
    this.people=[];
    this.root=new THREE.Group();
    scene.add(this.root);
    for(const room of suite.rooms) {
      const {students,teacher}=indoorPeople[room.id];
      const lecture=room.id==='6120';
      const assigned=lecture?room.seats.filter(seat=>seat.audience):(seats[room.id]?seats[room.id].map(i=>room.seats[i]):room.seats);
      students.forEach((person,i)=>{
        const seat=assigned[i];
        seat.occupied=true;
        const role=seat.gymRole?seat.gymRole:seat.dining?'diner':lecture?'audience':room.id==='Library'?(i%3===2?'read':'type'):teacher?'notes':'group';
        this.add(room,person,seat,role,i);
      });
      if(room.id==='Bookstore') {
        this.add(room,{name:'Dani',index:16,id:'store.dani'},
          {x:room.x-room.w/2+.43,z:-7.8,yaw:pi/2},'cashier');
      }
      if(room.id==='Fitness Center') {
        this.add(room,{name:'Coach Morales',index:17,id:'gym.desk'},
          {x:room.x-6.8,z:-0.82,yaw:pi},'cashier');
      }
      if(room.id==='Food Court') this.food=new FoodCourt(this,room,makeActor);
      if(teacher) {
        const x=room.x+(lecture?1.1:.21),z=-room.d+(lecture?2.65:1.1);
        this.add(room,teacher,{x,z,yaw:0},'teach');
      }
    }
  }

  add(room,person,seat,role,seatIndex) {
    const standingRoles=new Set(['teach','cashier','treadmill','curl','squat','spotter','gallery']);
    const seated=!standingRoles.has(role);
    const {x,z}=seat;
    const position=this.suite.group.localToWorld(new THREE.Vector3(x,this.suite.height(x,z)+(seat.offsetY||0),z));
    const yaw=this.suite.group.rotation.y+seat.yaw+(seated?pi:0);
    const s={person,room,seat,seatIndex,position,yaw,role,seated,tablet:seat.tablet,lag:0,indoor:true};
    if(role==='cashier') s.uniform=0x12428c;
    if(role==='curl') s.uniform=0xdc2626; // Iconic red tank lifter from frame_00088!
    if(role==='squat') s.uniform=0x18181b; // Black Heat shirt lifter from frame_00095!
    if(role==='row') s.uniform=0xf1f5f9; // White tank cable-row athlete from frame_00072!
    this.people.push(s);
    if(role!=='audience')this.suite.blocks.push({x,z,w:seated?.53:.46,d:seated?.48:.45,person:true});
  }

  update(dt,time,player,chat) {
    if(this.suite.gym) {
      this.root.visible=player.y<12 && inGym(player.x,player.z,6);
      if(!this.root.visible)return;
    }
    const p=this.suite.group.worldToLocal(v.copy(player));
    const localX=p.x;
    const current=this.suite.rooms.find(r=>Math.abs(r.x-p.x)<r.w/2 && (p.z<0 || this.suite.gym));
    this.food?.update(dt,time,current,player,campusCharacters.ready);
    for(const s of this.people) {
      const engaged=s===chat.speaker;
      const dist=s.position.distanceTo(player);
      const visible=engaged || (current===s.room || (!current && Math.abs(s.room.x-localX)<5)) && dist<25;
      if(!visible) {
        if(s.group) s.group.visible=false;
        continue;
      }
      if(!s.group || (!s.actor && campusCharacters.ready)) {
        if(s.group)this.root.remove(s.group);
        makeActor(s);
        if(this.suite.gym)s.group.traverse(o=>o.layers.set(0));
        this.root.add(s.group);
      }
      const {actor,group,role}=s;
      group.visible=true;
      if(s.pen)s.pen.visible=!engaged;
      s.lag+=dt;
      if(!engaged && s.lag<(dist>12?.12:dist>6?.063:.024))continue;
      const t=time+s.phase;
      const teaching=role==='teach';
      const talking=engaged?chat.talkTime>0:teaching || (role==='cashier' && dist<4) || (role==='group' || role==='diner') && Math.sin(t*.62)>.5;
      const called=this.attendance?.teacher===s && this.attendance.called;
      const board=teaching && !called && !engaged && s.room.id!=='6120' && time%12>8.2 && time%12<11.5;
      const facing=called?Math.atan2(player.x-s.position.x,player.z-s.position.z):engaged?chat.speakerAngle:s.yaw+(board?2.42:teaching?.48*Math.sin(t*.71):0);
      if(teaching) group.rotation.y+=Math.atan2(Math.sin(facing-group.rotation.y),
        Math.cos(facing-group.rotation.y))*Math.min(1,s.lag*6);
      if(actor) {
        const anim=role==='treadmill'?(engaged?'idle':'run'):s.seated?(talking?'sit_talk':'sit_idle'):(talking?'talk':'idle');
        actor.controller.play(anim,{fadeDuration:.25});
        actor.controller.update(s.lag,0);
        const {head,spine2,leftHand,rightHand}=actor.bones;
        if(engaged && s.seated) {
          const turn=chat.speakerAngle-s.yaw;
          if(head) { head.rotation.y+=turn*.72;head.rotation.x-=.1; }
          if(spine2)spine2.rotation.y+=turn*.28;
        } else if(!engaged && role==='row') {
          // Seated cable row pulling motion (frame_00072 & 00076!)
          const pull=0.5+0.5*Math.sin(t*2.4);
          if(spine2) spine2.rotation.x+=0.18-pull*0.24;
          reach(group,leftHand,0.16,0.52-pull*0.26,0.88);
          reach(group,rightHand,-0.16,0.52-pull*0.26,0.88);
        } else if(!engaged && role==='curl') {
          // Standing dumbbell curls beside the royal-blue column (frame_00088 & 00092!)
          const curlL=0.5+0.5*Math.sin(t*2.8);
          const curlR=0.5+0.5*Math.sin(t*2.8+pi);
          reach(group,leftHand,0.24,0.22+curlL*0.14,0.92+curlL*0.36);
          reach(group,rightHand,-0.24,0.22+curlR*0.14,0.92+curlR*0.36);
        } else if(!engaged && role==='squat') {
          // Smith machine squat grip & rhythmic knee bend (frame_00095!)
          reach(group,leftHand,0.44,0.08,1.44);
          reach(group,rightHand,-0.44,0.08,1.44);
          actor.modelRoot.position.y=-0.16*(0.5+0.5*Math.sin(t*1.9));
        } else if(engaged && role==='squat') {
          actor.modelRoot.position.y=0;
        } else if(role==='diner') {
          eat(group,actor,s.tray,talking?0:Math.max(0,Math.sin(t*1.65))**3);
          if(head) head.rotation.x+=talking?-.06:.14+.11*Math.sin(t*1.6);
        } else if (!engaged && role==='read') {
          if(head) {head.rotation.y+=.35;head.rotation.x+=.42+.06*Math.sin(t);}
          if(spine2)spine2.rotation.x+=.17;
          reach(group,leftHand,.31,.486+.04*Math.sin(t),.842);
          reach(group,rightHand,-.108,.386,.832);
        } else if(!engaged && (role==='type'||role==='notes')) {
          const typing=role==='type',focus=typing || Math.sin(t*.95)<.55;
          if(head)head.rotation.x+=focus?(typing?.26:.53):-.06;
          if(spine2)spine2.rotation.x+=focus?.16:.04;
          const wrist=s.tablet?.811:.832;
          const offset=.04*Math.sin(t*2.6);
          reach(group,leftHand,s.tablet?.015:.107,s.tablet?.26:.39,wrist+(typing?.012*Math.sin(14*t):0));
          reach(group,rightHand,typing?-.11:-.1+offset,typing?.394:s.tablet?.29:.448,wrist+.024+.01*Math.sin(t*13));
          if(s.pen)s.pen.position.x=(s.tablet?-.117:-.06)+offset;
          if(role==='notes' && !chat.speaker && !this.attendance?.called) {
            const count=indoorPeople[s.room.id].students.length;
            const raised=Math.floor(time/12)%count===s.seatIndex;
            const lift=raised?THREE.MathUtils.smoothstep(time%12,4,4.7)*(1-THREE.MathUtils.smoothstep(time%12,7,7.65)):0;
            if(lift) {
              if(head)head.rotation.x-=.43*lift;
              reach(group,leftHand,.106+lift*.17,.31-lift*.22,wrist+.78*lift);
            }
          }
        } else if(board) {
          reach(group,rightHand,-.39,.49,1.51+.14*Math.sin(t*2));
        } else if(teaching && !engaged && Math.sin(t)>.43) {
          reach(group,leftHand,.46,.36,1.25+.11*Math.sin(3*t));
        }
      } else {
        group.userData.headGrp.rotation.y=engaged && s.seated?facing-s.yaw:.1*Math.sin(t);
      }
      s.lag=0;
    }
  }

  targets(player,camera) {
    if (this.suite.gym && !inGym(player.x,player.z)) return [];
    const local=this.suite.group.worldToLocal(player.clone());
    const forward=camera.getWorldDirection(new THREE.Vector3());
    const targets=[];
    for(const s of this.people) {
      if(s.role==='cashier' || !s.group?.visible || (!this.suite.gym && local.z>=0) || Math.abs(local.x-s.room.x)>s.room.w/2) continue;
      const dist=s.position.distanceTo(player);
      if(dist>3.55) continue;
      const look=forward.dot(v.subVectors(s.position,player).normalize());
      targets.push({id:s.person.id,kind:'classmate',data:s,
        label:'Talk to '+s.person.name+' · '+s.person.course.title,
        mobileLabel:'💬 '+s.person.name,priority:30+look*3-dist*1.9});
    }
    return targets.sort((a,b)=>b.priority-a.priority);
  }
}
