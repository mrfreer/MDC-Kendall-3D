import * as THREE from 'three';
import { reach } from './courtyardLife.js';
import './attendance.css';

let codeLabPromise = null;
function loadCodeLab() {
  if (!codeLabPromise) codeLabPromise = import('./codeLab.js');
  return codeLabPromise;
}

// The first question is shared with the professor's one-on-one conversation.
const courses = {
  JavaScript: [
    { correct:0 },
    { question:'You stop 40 units away. I change the radius from 36 to 45. What happens without you taking another step?',
      hint:'Compare your distance of 40 with the new limit of 45.',correct:1,
      answers:[['Nothing until I move.','The comparison runs every frame. Changing either number can change the answer.'],['I’m inside the new ring.','Yes. The goal stayed put, but we changed the rule for arriving.']] },
    { question:'A player is 3 units east and 4 north of the goal. Math.hypot(3, 4) gives the straight-line distance. Which radius puts them exactly on the edge?',
      hint:'Square both numbers, add them, then take the square root of 25.',correct:0,
      answers:[['5 units','Right. Five is the diagonal. Now try changing the radius outside.'],['7 units','Seven is the walk along two sides. We need the diagonal across them.']] },
  ],
  '6120': [
    { correct:1, intro:'Can the back row hear me? Good. Picture the Kendall parking lot four minutes before class. Let’s build a one-minute speech from that moment.' },
    { question:'“It’s 8:56. I’m on my third lap.” Someone in the front row laughs. What do you do next?',
      hint:'If I speak through the laugh, who gets to hear my next line?', correct:0,
      answers:[['Pause and look up.','Right. Let the room react. Make eye contact with the back row before you pick up the story.'],['Hurry into the next sentence.','The first few words might get lost in the laughter. You have time for a breath.']] },
    { question:'You’ve explained how a shuttle could help commuters. Which closing line brings us back to the opening?',
      hint:'Give the audience a different ending to the same morning.', correct:1,
      answers:[['Thanks for listening to my proposal.','That’s polite, but we’ve left our driver circling the lot. What changed?'],['It’s 8:56. This time I’m in my seat.','Hear how the same four digits mean something different now? That’s a callback.']] },
  ],
  'Arts & Philosophy': [
    { correct:0 },
    { question:'A classmate steps into the doorway. Where should we put them so a viewer can judge the height of the doors?',
      hint:'A friend right next to the lens can look taller than the building.', correct:1,
      answers:[['Close to the camera.','That changes their apparent size. Move them back until their shoes touch the threshold.'],['On the threshold.','Yes. At the same distance, the figure gives us a familiar measure of the door.']] },
    { question:'Now the story is about a student arriving late. We want to see their expression and just a sliver of the door. What would you change?',
      hint:'Look at the edges of the frame. How much of the building do we still need?', correct:0,
      answers:[['Move in and frame the face.','Exactly. Keep a strip of the doorframe so we still know where the student is.'],['Step back to show the whole entrance.','That returns the emphasis to the architecture. Try filling more of the frame with the student.']] },
  ],
  Classroom: [
    { correct:0 },
    { question:'Let’s sketch the next stretch. The library is 24 meters down the path. How long should that line be on our plan?',
      hint:'Each meter takes up one centimeter on this sheet.', correct:1,
      answers:[['2.4 cm','That only takes us 2.4 meters down the path.'],['24 cm','Right. Put a dot every six centimeters to mark a palm.']] },
    { question:'There’s a palm at each end of that 24-meter path. How many more do we need to fill the gaps at six-meter intervals?',
      hint:'Mark the trees at 0 and 24 first. Count only the dots in between.', correct:0,
      answers:[['Three more','Exactly. Trees at 6, 12 and 18 meters give us four short stretches of sun.'],['Four more','Four is the number of gaps. We’ve already got trees on both ends.']] },
  ],
  ENTEC: [
    { correct:1 },
    { question:'Our shuttle travels six meters per second. One frame takes half a second while the map loads. How far should it move?',
      hint:'Multiply the speed by 0.5 seconds.', correct:0,
      answers:[['Three meters','Yes. Half a second means half the distance.'],['Six meters','That’s the distance for a full second. Our frame took half that long.']] },
    { question:'The stop is only two meters away, but our next step is three meters. How do we keep the shuttle from overshooting?',
      hint:'What’s the most distance we can safely travel on this frame?', correct:1,
      answers:[['Always move the full step.','We’d end up a meter past the stop. The driver needs a limit.'],['Use the smaller of the step and the distance left.','Exactly. That last step shrinks to two meters and we land right at the stop.']] },
  ],
};

export class Attendance {
  constructor(game) {
    this.game=game;
    this.p=game.player;
    this.point=new THREE.Vector3();
    this.panel=document.createElement('section');
    this.panel.className='mdc-lesson';
    this.panel.hidden=true;
    game.root.append(this.panel);
  }

  offer(targets) {
    const p=this.p, suite=p.interiors.active, local=p.interiors.local(p.pos);
    if(local.z>=0) return;
    const room=suite.rooms.find(r=>courses[r.id] && Math.abs(local.x-r.x)<r.w/2);
    if(!room) return;
    const teacher=suite.life.people.find(s=>s.room===room && s.role==='teach');
    const forward=p.camera.getWorldDirection(this.point);
    let best;
    room.seats.forEach((seat,i)=>{
      if(seat.occupied) return;
      const dx=seat.x-local.x, dz=seat.z-local.z, d=Math.hypot(dx,dz);
      if(d>1.85) return;
      const look=(dx*forward.x+dz*forward.z)/Math.max(.01,d);
      const priority=32+look*3-d*2.3+(seat.station && look>-.1?4:0);
      if(!best || priority>best.priority) best={kind:'chair',id:room.id+'.chair.'+i,
        data:{seat,suite,teacher},priority,label:seat.station?'Use JavaScript computer '+seat.station.id:seat.row?'Attend Public Speaking · Row '+seat.row:'Sit in class · '+teacher.person.lesson.title,
        mobileLabel:seat.station?'Code JS':seat.row?'Join lecture':'Sit in class'};
    });
    if(best) {
      targets.push(best);
      targets.sort((a,b)=>b.priority-a.priority);
    }
  }

  sit({seat,suite,teacher,companion}) {
    const p=this.p,g=this.game;
    if(suite!==p.interiors.active || seat.occupied) return;
    const local=p.interiors.local(p.pos);
    if(local.z>=0 || Math.hypot(local.x-seat.x,local.z-seat.z)>2) return;
    if(p.binoculars) g._toggleBinoculars(false);
    this.exit={position:p.pos.clone(),yaw:p.camYaw,pitch:p.camPitch,heading:p.heading,fov:p.camera.fov};
    this.suite=suite;
    this.teacher=teacher;
    this.lesson=teacher?.person.lesson;
    this.questions=courses[teacher?.room.id];
    this.companion=companion;
    this.index=this.score=this.lift=0;
    this.first=false;
    this.failed=false;
    suite.life.attendance=this;
    this.takeSeat(seat);
    g._clearAllInputs();
    g.availableTargets=[];
    g.manualTarget=null;
    g._lastRenderedPromptKey='';
    g._renderContextPrompt();
    g.root.classList.add('attending');
    g.m1Ui.store.markPersonMet((teacher || companion).person.id);
    g.m1Ui.syncScheduleAndPinUi();
    this.panel.hidden=false;
    if(companion) {
      this.stage='dining';
      this.dining=suite.life.food;
      this.dining.join(this);
    } else if(seat.station) {
      this.stage='coding';
      const targetSeat=seat;
      this.panel.innerHTML='<div style="padding:14px 16px;color:#e2e8f0;font-size:.85rem;">Loading JavaScript CodeLab…</div>';
      loadCodeLab().then(({CodeLab})=>{
        if(this.seat!==targetSeat) return;
        this.lab=new CodeLab(this);
      }).catch(()=>{
        if(this.seat!==targetSeat) return;
        this.panel.innerHTML='<div style="padding:14px 16px;color:#fca5a5;font-size:.85rem;">Could not load CodeLab. Press Esc to stand up.</div>';
      });
    } else this.show('intro');
  }

  takeSeat(seat) {
    const {suite,p,teacher}=this;
    if(this.seat) this.seat.occupied=false;
    this.seat=seat;
    seat.occupied=true;
    if(!seat.row) seat.vx=seat.vz=0;
    p.pos.copy(suite.group.localToWorld(this.point.set(seat.x,suite.height(seat.x,seat.z),seat.z)));
    const delta=this.point.subVectors((teacher || this.companion).position,p.pos);
    p.camYaw=Math.atan2(delta.x,delta.z);
    p.camPitch=seat.row?Math.atan2(-delta.y,Math.hypot(delta.x,delta.z)):.09;
    p.heading=Math.PI+suite.group.rotation.y+seat.yaw;
    p.speed=p.velY=0;
  }

  stand() {
    if(!this.seat) return;
    const p=this.p, g=this.game;
    this.lab?.dispose();
    this.lab=null;
    this.seat.occupied=false;
    this.seat=null;
    this.teacher?.room.project?.(0);
    this.dining?.leaveTable();
    this.dining=this.companion=null;
    this.actions?.clear();
    this.suite.life.attendance=null;
    if(this.actor) {
      this.actor.modelRoot.position.copy(this.origin);
      this.actor.controller.play('idle',{fadeDuration:.15});
      this.actor=null;
    } else if(this.rest) {
      this.rest.forEach(([part,rotation,y])=>{part.rotation.copy(rotation);part.position.y=y;});
    }
    this.rest=null;
    p.pos.copy(this.exit.position);
    p.camYaw=this.exit.yaw;
    p.camPitch=this.exit.pitch;
    p.heading=this.exit.heading;
    p.camera.clearViewOffset();
    p.camera.fov=this.exit.fov;
    p.camera.updateProjectionMatrix();
    p.avatar.visible=p.cameraMode!=='first';
    p.avatar.position.copy(p.pos);
    p.avatar.rotation.y=p.heading;
    this.panel.hidden=true;
    this.panel.replaceChildren();
    g.root.classList.remove('attending');
    g.m1Ui.syncScheduleAndPinUi();
    g._clearAllInputs();
    g._contextCheckTimer=0;
  }

  key(e) {
    if(this.lab) return this.lab.key(e);
    if(e.altKey || e.ctrlKey || e.metaKey || e.code==='Tab' || e.code==='Enter') return;
    e.preventDefault();
    if(e.repeat) return;
    if(['Escape','KeyE','Space','KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)) return this.stand();
    if(e.code==='KeyV') { this.first=!this.first; return; }
    this.actions.get(e.key.toUpperCase())?.();
  }

  get called() { return ['raised','answer','feedback'].includes(this.stage); }

  show(stage) {
    this.stage=stage;
    this.timer=0;
    this.actions=new Map();
    const panel=this.panel, lesson=this.lesson;
    const item=this.questions[this.index], q=this.index===0?lesson:item;
    panel.replaceChildren();
    function line(tag,text,parent=panel) {
      const el=document.createElement(tag);
      el.textContent=text;
      parent.append(el);
      return el;
    }
    const action=(key,text,fn,parent)=>{
      const button=line('button',text,parent);
      const k=line('kbd',key,button);
      button.prepend(k);
      button.onclick=()=>{if(stage===this.stage && this.seat)fn();};
      this.actions.set(key,fn);
    };
    const top=line('header','');
    this.teacher.room.project?.(this.index);
    line('strong',lesson.title+(this.seat.row?' · Row '+this.seat.row:''),top);
    line('span',stage==='done'?'Complete':(this.index+1)+' / '+this.questions.length,top);
    const text=line('div','');
    text.setAttribute('aria-live','polite');
    line('small',lesson.professor+(stage==='answer'?'   ·   Yes, go ahead!':''),text);
    const say=s=>line('p',s,text);
    if(stage==='intro') {
      say(item.intro || lesson.hello);
      action('H','Hear the question',()=>this.show('question'));
    } else if(stage==='done') {
      if(this.teacher?.room?.id) {
        this.game.m1Ui.store.markClassAttended(this.teacher.room.id);
        this.game.m1Ui.syncScheduleAndPinUi();
      }
      say('Nice work today. For next time, here’s your assignment.');
      say(lesson.project);
      if(this.teacher.room.id==='JavaScript') say('Try your code at the three computers along the left wall.');
      if(lesson.subject==='photo') {
        say('Use C or the camera button outside. Look for the entrance name, then bring me two views. I’ll be here in Building M.');
        action('C','Take the camera',()=>{ this.stand(); this.game.photos.open(); });
      }
      line('small',this.score+' of '+this.questions.length+' correct on the first try');
    } else if(stage==='feedback') {
      say(q.answers[this.choice][1]);
      if(this.choice!==item.correct) action('H','Try again',()=>this.show('answer'));
      else action('H',this.index+1<this.questions.length?'Next question':'Finish class',()=>{
        this.failed=false;
        if(this.index+1<this.questions.length) { this.index++; this.show('question'); }
        else this.show('done');
      });
    } else {
      say(q.question);
      if(stage==='question') action('H','Raise hand',()=>this.show('raised'));
      if(stage==='raised') line('small','Hand raised…');
      if(stage==='answer') {
        q.answers.forEach(([label],i)=>action(String(i+1),label,()=>{
          this.choice=i;
          if(this.index===0) this.game.m1Ui.store.recordStudentAdvice(this.teacher.person.id,i);
          if(i!==item.correct) this.failed=true;
          else if(!this.failed) this.score++;
          this.show('feedback');
        }));
        action('3','Ask for a hint',()=>{
          say(q.hint);
          this.actions.delete('3');
          hint.remove();
        });
        const hint=panel.lastChild;
        hint.className='hint';
      }
    }
    const foot=line('footer','');
    action('V','Change view',()=>{this.first=!this.first;},foot);
    if(this.seat.row) action('L','Next seat',()=>{
      const row=this.teacher.room.seats.filter(c=>c.row===this.seat.row && !c.occupied);
      row.sort((a,b)=>a.x-b.x);
      const next=row.find(c=>c.x>this.seat.x) || row[0];
      if(next) this.takeSeat(next);
    },foot);
    action('E','Stand up',()=>this.stand(),foot);
  }


  update(dt) {
    const p=this.p, a=p.skinnedAvatar, body=p.avatar;
    this.timer+=dt;
    if(this.stage==='intro' && this.timer>7) this.show('question');
    if(this.stage==='raised' && this.timer>1) this.show('answer');
    const up=this.stage==='raised'||this.stage==='answer';
    this.lift=THREE.MathUtils.damp(this.lift,up?1:0,6,dt);
    const lift=this.lift;
    body.visible=!this.first && !this.lab;
    body.position.copy(p.pos);
    body.rotation.y=p.heading;
    if(a) {
      if(this.actor!==a) {
        this.actor=a;
        this.origin=a.modelRoot.position.clone();
        this.hips=a.modelRoot.getObjectByName('Hips');
      }
      a.controller.setTimeScale(1);
      a.controller.play(this.stage==='feedback' && this.timer<1?'sit_talk':'sit_idle',{fadeDuration:.18});
      a.controller.update(dt,0);
      if(this.hips) {
        const v=body.worldToLocal(this.hips.getWorldPosition(this.point));
        a.modelRoot.position.y+=(this.seat.row?.59:.62)-v.y;
        a.modelRoot.position.z-=v.z;
      }
      const lap=!!this.seat.row, desk=!lap&&!this.seat.tablet;
      const wrist=lap?.68:.825, forward=desk?.4:.28;
      reach(body,a.bones.rightHand,-.12,forward,wrist);
      reach(body,a.bones.leftHand,THREE.MathUtils.lerp(lap?.14:.02,.33,lift),
        THREE.MathUtils.lerp(forward,.09,lift),THREE.MathUtils.lerp(wrist,1.67,lift));
    } else {
      const u=body.userData;
      this.rest??=[u.bodyRoot,u.leftLeg,u.rightLeg,u.leftKnee,u.rightKnee,u.leftArm,u.rightArm,u.leftElbow,u.rightElbow]
        .map(part=>[part,part.rotation.clone(),part.position.y]);
      u.bodyRoot.position.y=.53;
      u.leftLeg.rotation.x=u.rightLeg.rotation.x=-1.48;
      u.leftKnee.rotation.x=u.rightKnee.rotation.x=1.5;
      u.leftArm.rotation.x=-.6-2*lift;
      u.rightArm.rotation.x=-.6;
      u.leftElbow.rotation.x=u.rightElbow.rotation.x=-.9;
    }

    if(this.dining) return this.dining.frame(this,dt);
    if(this.lab) return this.lab.frame(dt);
    const cam=p.camera, {x,y,z}=p.pos, sx=Math.sin(p.camYaw), sz=Math.cos(p.camYaw);
    const w=this.game.root.clientWidth,h=this.game.root.clientHeight;
    if(!w || !h) return;
    const wide=w>=640 && w>=h;
    const lecture=!!this.seat.row;
    const dist=this.first?0:lecture?(wide?1.64:1.85):wide?1.35:2;
    const side=this.first?0:wide?.38:.22;
    const height=this.first?1.31:lecture?1.75:1.67;
    const room=this.teacher.room;
    const eye=this.point.set(x-sx*dist-sz*side,y+height,z-sz*dist+sx*side);
    const group=this.suite.group;
    group.worldToLocal(eye);
    eye.x=THREE.MathUtils.clamp(eye.x,room.x-room.w/2+.32,room.x+room.w/2-.32);
    eye.z=THREE.MathUtils.clamp(eye.z,-room.d+.3,-.23);
    cam.position.copy(group.localToWorld(eye));
    cam.lookAt(x+sx*4,y+height-Math.tan(p.camPitch)*4,z+sz*4);
    cam.fov=lecture?(this.first?36:wide?49:74):this.first?60:wide?52:72;
    cam.setViewOffset(w,h,wide?Math.min(w*.155,184):lecture && !this.first?-w*.15:0,wide?0:h*.155,w,h);
  }
}
