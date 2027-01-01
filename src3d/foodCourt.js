import * as THREE from 'three';
import { reach } from './courtyardLife.js';

const vendors=[
  {name:'Chick-fil-A',side:-1,color:0xc12639,items:['Chicken sandwich','Spicy chicken sandwich','Waffle fries']},
  {name:'La Cantina',side:1,color:0xcb6523,items:['Beef empanada','Guava pastelito','Cafecito & pastelito']},
];

const cube=new THREE.BoxGeometry(), round=new THREE.CylinderGeometry(.46,.5,1,12);
const bun=new THREE.SphereGeometry(.5,12,7);
const materials=new Map();
function part(parent,x,y,z,w,h,d,color,shape=cube) {
  if(!materials.has(color)) materials.set(color,new THREE.MeshStandardMaterial({color,roughness:.75}));
  const m=new THREE.Mesh(shape,materials.get(color));
  m.scale.set(w,h,d);
  m.position.set(x,y,z);
  m.layers.set(2);
  parent.add(m);
  return m;
}

// All food coordinates are relative to the tray. Reuse the same tray from
// the pickup counter to the student's hands and finally the table.
function meal(vendor,index) {
  const group=new THREE.Group(),food=new THREE.Group();
  group.add(food);
  const red=vendor.side<0;
  part(group,0,.012,0,.44,.024,.30,vendor.color);
  part(group,0,.027,0,.412,.007,.277,0xfff4de);
  part(group,.143,.108,.067,.086,.154,.086,red?vendor.color:0xad744d,round);
  part(group,.143,.19,.067,.094,.015,.094,0xffffff,round);
  if(red)part(group,.143,.235,.067,.009,.099,.009,0xfcead7,round);
  if(red && index!==2){
    part(food,0,.016,0,.145,.036,.136,0xca712b,round);
    part(food,0,.039,0,.16,.026,.149,index?0xb34419:0x8f481d,round);
    part(food,0,.055,0,.15,.009,.141,0x6f982b,round);
    part(food,0,.069,0,.147,.058,.14,0xecaa49,bun);
  } else if(red) {
    for(let i=0;i<5;i++) {
      const fry=part(food,0,.012+i*.014,0,.098,.019,.074,0xe5a33d,round);
      fry.rotation.y=i;
    }
  } else {
    part(food,0,.028,0,.17,.057,.109,0xe19a40,index?cube:bun);
    if(index)part(food,0,.026,0,.172,.012,.112,0x9d3836);
    for(let i=-2;i<=2;i++)part(food,i*.028,.055,0,.009,.006,.066,0xfbd992).rotation.y=.36;
  }
  part(group,-.155,.048,.07,.069,.036,.062,red?0xb8271d:0x669443,round);
  group.userData.food=food;
  food.position.set(-.04,.032,0);
  return group;
}

export function eat(body,actor,tray,lift) {
  const food=tray.userData.food;
  food.position.set(-.04-.018*lift,.032+.394*lift,-.34*lift);
  if(!actor)return;
  reach(body,actor.bones.leftHand,.14,.37,.83);
  reach(body,actor.bones.rightHand,-.105,.466-.315*lift,.86+.36*lift);
}

function hold(body,actor) {
  if(!actor)return;
  reach(body,actor.bones.leftHand,.205,.32,1.025);
  reach(body,actor.bones.rightHand,-.205,.32,1.025);
}

function place(tray,position,yaw,height,forward) {
  tray.position.copy(position);
  tray.position.y+=height;
  tray.position.x+=Math.sin(yaw)*forward;
  tray.position.z+=Math.cos(yaw)*forward;
  tray.rotation.y=yaw;
  tray.visible=true;
}

const talks={
  Nico:['Which part of campus would you redesign?','The line outside the bookstore. I’d add a shaded bench so you can wait with a friend.'],
  'Carmen S.':['How do you get through a three-hour lab?','I pack a snack and pick a partner who actually reads the instructions. The second part took me a semester.'],
  Tariq:['How did calculus go?','We finally got derivatives. Danny timed the lunch line and we worked out how fast it was moving.'],
  'Elena G.':['What’s going on the flyer?','A photo walk after class. We’re starting at the flag gallery and heading to the lake before sunset.'],
};

export class FoodCourt {
  constructor(life,room,makeActor) {
    this.life=life;
    this.room=room;
    this.makeActor=makeActor;
    this.origin=life.suite.group.localToWorld(new THREE.Vector3(room.x,0,0));
    this.diners=life.people.filter(s=>s.room===room);
    this.diners.forEach((s,i)=>{
      s.tray=meal(vendors[i%2],i%3);
      place(s.tray,s.position,s.yaw,.783,.504);
      life.root.add(s.tray);
    });
    this.lines=vendors.map((vendor,i)=>{
      const side=vendor.side;
      const worker=this.person(i?'Luz':'Sam',i+11,side*3.6,-room.d+.36,0);
      worker.uniform=vendor.color;
      const customer=this.person(i?'Luis':'Leah',i+17,side*4.35,-10.05,Math.PI);
      const tray=meal(vendor,i);
      life.root.add(tray);
      return {vendor,worker,customer,tray,clock:i*7};
    });
    this.trays=vendors.map(v=>v.items.map((name,i)=>{
      const tray=meal(v,i);
      tray.visible=false;
      life.root.add(tray);
      return tray;
    }));
  }

  person(name,index,x,z,yaw) {
    const position=this.origin.clone();
    position.x+=x;position.z+=z;
    const block={x:this.room.x+x,z,w:.43,d:.43,person:true};
    this.life.suite.blocks.push(block);
    return {person:{name,index},position,yaw,seated:false,role:'lunch',block};
  }

  animate(s,clip,dt) {
    if(!s.group || (!s.actor && this.ready)) {
      if(s.group)this.life.root.remove(s.group);
      this.makeActor(s);
      this.life.root.add(s.group);
    }
    s.group.visible=true;
    s.group.position.copy(s.position);
    s.group.rotation.y=s.yaw;
    s.actor?.controller.play(clip,{fadeDuration:.22});
    s.actor?.controller.update(dt,clip==='walk'?1.2:0);
  }

  update(dt,time,current,player,ready) {
    this.ready=ready;
    const visible=current===this.room;
    for(const s of this.diners)s.tray.visible=visible;
    for(const line of this.lines){
      const {vendor,worker,customer,tray}=line;
      if(!visible){
        if(worker.group)worker.group.visible=customer.group.visible=false;
        tray.visible=false;
        continue;
      }
      const side=vendor.side;
      // Walk to pickup, wait for the cashier, then take a snack to the
      // end of the counter. The central aisle remains clear for the player.
      const phase=line.clock%18;
      const moving=phase<2.6 || (phase>=8 && phase<10.6);
      const offset=phase<2.6?1-phase/2.6:phase<8?0:Math.min(1,(phase-8)/2.6);
      const x=side*(4.25+1.91*offset),z=-10.04+1.42*offset;
      const pos=customer.position;
      pos.x=this.origin.x+x;pos.z=this.origin.z+z;
      customer.block.x=this.room.x+x;customer.block.z=z;
      const yaw=moving?Math.atan2(1.91*side,1.42)+(phase<3?Math.PI:0):phase<8?Math.PI:-side*1.3;
      customer.yaw+=Math.atan2(Math.sin(yaw-customer.yaw),Math.cos(yaw-customer.yaw))*Math.min(1,dt*7);
      if(!moving || pos.distanceTo(player)>.6)line.clock+=dt;
      this.animate(worker,'talk',dt);
      this.animate(customer,moving?'walk':phase<8?'talk':'idle',dt);
      if(worker.actor)reach(worker.group,worker.actor.bones.rightHand,side*.24,.39,1.25+.08*Math.sin(time*3));
      if(phase<6.5){
        tray.visible=false;
        tray.userData.food.position.set(-.04,.032,0);
      }
      else if(phase<8) {
        place(tray,pos,Math.PI,1.166,.99);
      } else {
        place(tray,pos,customer.yaw,1.04,.35);
        hold(customer.group,customer.actor);
        const bite=moving?0:Math.max(0,Math.sin(time*1.9))**3;
        tray.userData.food.position.set(-.04,.032+.426*bite,-.20*bite);
        if(customer.actor)reach(customer.group,customer.actor.bones.rightHand,-.12,.32-.16*bite,1.12+.4*bite);
      }
    }
  }

  offer(p,targets) {
    const suite=this.life.suite;
    const local=p.interiors.local(p.pos);
    const dx=local.x-this.room.x;
    if(local.z>=0 || Math.abs(dx)>this.room.w/2)return;
    if(local.z< -8.85) {
      const vendor=vendors[dx<0?0:1];
      targets.push({id:'order.'+vendor.side,kind:'counter',data:vendor,priority:39,
        label:(this.meal?'Check tray · ':'Order at ')+vendor.name,mobileLabel:this.meal?'My tray':'Order'});
    }
    let best;
    for(const [i,seat] of this.room.seats.entries()) {
      if(seat.occupied)continue;
      const dist=Math.hypot(local.x-seat.x,local.z-seat.z);
      if(dist>1.85 || (best && best.dist<=dist))continue;
      const companion=this.diners.find(s=>s.seat===this.room.seats[i-1]);
      if(!companion)continue;
      best={id:'lunch.'+i,kind:'chair',dist,priority:36-dist,
        data:{seat,suite,companion},label:'Join '+companion.person.name+' for lunch',mobileLabel:'Sit down'};
    }
    if(best)targets.push(best);
    targets.sort((a,b)=>b.priority-a.priority);
  }

  order(game,vendor) {
    const ui=game.m1Ui,p=game.player,panel=ui.panelEl;
    const local=p.interiors.local(p.pos);
    if((local.x-this.room.x)*vendor.side<-.3 || local.z> -8.6 || Math.abs(local.x-this.room.x)>this.room.w/2)return;
    game._clearAllInputs();
    ui.activeOverlay='classmate';
    game.root.classList.add('vk-in-chat');
    game._renderContextPrompt();
    panel.classList.add('open','vk-chat');
    panel.setAttribute('aria-label',vendor.name);
    const camera=p.camera,fov=camera.fov;
    const counter=this.origin.clone();
    counter.x+=vendor.side*3.6;
    counter.z+=-this.room.d+.36;
    let pending=null,readyAt=0;
    ui.restoreChatCamera=()=>{
      if(pending)pending.tray.visible=false;
      p.avatar.visible=p.cameraMode!=='first';
      camera.clearViewOffset();
      camera.fov=fov;camera.updateProjectionMatrix();
    };
    ui.frameStudent=()=>{
      p.avatar.visible=false;
      const w=game.root.clientWidth,h=game.root.clientHeight,wide=w>=640&&w>=h;
      camera.position.set(counter.x-.25*vendor.side,counter.y+1.74,counter.z+2.85);
      camera.lookAt(counter.x,counter.y+1.53,counter.z);
      camera.fov=wide?53:74;
      camera.setViewOffset(w,h,wide?Math.min(.24*w,235):0,wide?0:h*.17,w,h);
      if(pending && readyAt && game.elapsed>=readyAt) {
        readyAt=0;
        place(pending.tray,counter,0,1.165,1.12);
        pending.tray.position.x-=vendor.side*.18;
        show('Your '+pending.name.toLowerCase()+' is ready. Grab a blue chair and join someone.',[
          ['Pick up tray',()=>{
            this.meal=pending;
            const ordered=pending.name;
            pending=null;
            ui.closeActiveOverlay();
            if(ordered.toLowerCase().includes('cafecito')) {
              game.player.giveDrink('cafecito','La Cantina Cuban Cafecito');
              game.showToast('☕ La Cantina Cafecito','Sit with a classmate here, or stroll outside with your steaming cafecito!',3600);
            } else {
              game.showToast('Lunch in Building 8','Walk up to an empty blue chair and choose Join.',3200);
            }
          }]
        ]);
      }
    };
    const show=(line,options)=>{
      panel.innerHTML=`<div class="vk-panel-head"><div><div class="vk-panel-kicker">BUILDING 8 · FOOD COURT</div>
        <div class="vk-panel-title"></div></div><button class="vk-close-btn">Cancel</button></div>
        <div class="vk-panel-body" aria-live="polite"><p class="vk-quote"></p></div><div class="vk-panel-actions"></div>`;
      panel.querySelector('.vk-panel-title').textContent=vendor.name;
      panel.querySelector('.vk-quote').textContent=line;
      panel.querySelector('button').onclick=()=>ui.closeActiveOverlay();
      options.forEach(([name,fn],i)=>{
        const b=document.createElement('button');
        b.className='vk-btn';b.dataset.reply=i+1;b.textContent=name;b.onclick=fn;
        panel.lastElementChild.append(b);
      });
      panel.scrollTop=0;
    };
    const menu=()=>show('What can I get you? Your meal is on the house.',vendor.items.map((name,i)=>[name,()=>{
      pending={name,tray:this.trays[vendors.indexOf(vendor)][i],bites:3};
      pending.tray.userData.food.scale.setScalar(1);
      readyAt=game.elapsed+1.65;
      show('Making your '+name.toLowerCase()+'…',[]);
    }]));
    if(this.meal)show('On your tray · '+this.meal.name+'. Want to keep it or trade it in?',[
      ['Keep my tray',()=>ui.closeActiveOverlay()],['Return tray and reorder',()=>{this.meal.tray.visible=false;this.meal=null;menu();}]
    ]);
    else menu();
  }


  carry(game) {
    const p=game.player;
    if(!this.meal || this.session)return;
    const tray=this.meal.tray;
    if(game.photos.active || game.m1Ui.isAnyOverlayOpen() || p.attendance.seat || p.binoculars) {
      tray.visible=false;
      return;
    }
    if(p.cameraMode==='first') {
      place(tray,p.pos,p.camYaw,1.23,.61);
      return;
    }
    if(!p.avatar.visible) {tray.visible=false;return;}
    place(tray,p.avatar.position,p.avatar.rotation.y,1.04,.36);
    hold(p.avatar,p.skinnedAvatar);
  }

  join(session) {
    this.session=session;
    session.actions=new Map();
    session.first=false;
    this.bite=0;
    if(this.meal)place(this.meal.tray,session.p.pos,session.p.heading,.783,.504);
    this.showTable(this.meal?'Good timing. You got here before the lunch rush! I saved you this seat.':'Pull up a chair! We’ve got a few minutes before class.');
  }

  showTable(line) {
    const {panel,companion,actions}=this.session;
    const person=companion.person;
    const [question,answer]=talks[person.name] || ['What are you working on?',person.project];
    actions.clear();
    panel.innerHTML='<header><strong></strong><span></span></header><small></small><p aria-live="polite"></p><footer></footer>';
    panel.querySelector('strong').textContent='Lunch with '+person.name;
    panel.querySelector('span').textContent=this.meal?this.meal.bites+(this.meal.bites===1?' bite left':' bites left'):'Building 8';
    panel.querySelector('small').textContent=this.meal?.name || 'Food Court';
    panel.querySelector('p').textContent='“'+line+'”';
    const foot=panel.querySelector('footer');
    const button=(key,text,fn,footer=false)=>{
      const b=document.createElement('button');
      const k=document.createElement('kbd');k.textContent=key;
      b.append(k,text);
      b.onclick=fn;actions.set(key,fn);
      if(footer)foot.append(b);else panel.insertBefore(b,foot);
    };
    if(this.meal)button('1','Take a bite',()=>{
      if(this.bite || !this.meal)return;
      this.bite=1.36;
      panel.querySelector('button').disabled=true;
      panel.querySelector('button').textContent='Eating…';
    });
    button('2',question,()=>this.showTable(answer));
    button('3','What’s on your mind?',()=>this.showTable(person.project));
    button('V','Change view',()=>{this.session.first=!this.session.first;},true);
    button('E','Stand up',()=>this.session.stand(),true);
  }

  frame(session,dt) {
    const {p,game,companion}=session;
    const cam=p.camera,w=game.root.clientWidth,h=game.root.clientHeight;
    const wide=w>=640 && w>=h;
    if(this.meal) {
      const bite=this.bite;
      this.bite=Math.max(0,bite-dt);
      const lift=Math.sin(Math.PI*this.bite/1.36)**2;
      eat(p.avatar,p.skinnedAvatar,this.meal.tray,lift);
      if(bite && !this.bite) {
        const left=--this.meal.bites;
        this.meal.tray.userData.food.scale.setScalar(.56+.15*left);
        p.stamina=Math.min(p.charDef.maxStamina,p.stamina+p.charDef.maxStamina/3);
        if(!left) {
          this.meal.tray.visible=false;
          this.meal=null;
          this.showTable('Thanks for sitting with me. Same time tomorrow?');
        } else this.showTable(left===2?'Good choice. I always take the long way here to see which line is shorter.':'One more bite! We still have time before class.');
      }
    }
    const pos=p.pos,friend=companion.position;
    if(session.first) {
      cam.position.set(pos.x,pos.y+1.37,pos.z-.16);
      cam.lookAt(friend.x,pos.y+.94,friend.z);
      cam.fov=wide?65:80;
    } else {
      cam.position.set(pos.x+(wide?1.89:2.17),pos.y+1.62,pos.z+.52);
      cam.lookAt(pos.x,pos.y+1.04,pos.z+.86);
      cam.fov=wide?56:96;
    }
    cam.setViewOffset(w,h,wide?Math.min(.205*w,194):0,wide?0:h*.16,w,h);
  }

  leaveTable() {
    this.session=null;
    if(this.meal) this.meal.tray.userData.food.position.set(-.04,.032,0);
  }
}
