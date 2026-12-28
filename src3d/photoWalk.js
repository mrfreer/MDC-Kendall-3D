import * as THREE from 'three';
import { overlapsAnySolid, to2D } from './campusData.js';
import './photoWalk.css';

const key='mdc.kendall.photoWalk.v1', limit=6;
const lenses=[1,1.5,2.5];
const point=new THREE.Vector3();
const degrees=THREE.MathUtils.radToDeg;

// Project the actual entrance, including its jambs, into the viewfinder.
// A wall between the photographer and the doors rules out a match.
function subject(game) {
  const {camera,player}=game;
  if(player.interiors.active) return null;
  let best=null;
  for(const door of player.interiors.entries) {
    if(!door.visible) continue;
    const {name,depth}=door.userData.photo;
    const local=door.worldToLocal(point.copy(camera.position));
    const dx=local.x,dz=local.z-depth,range=Math.hypot(dx,dz);
    if(dz<.4 || Math.abs(dx)>dz*3 || range>46) continue;
    const project=(x,y)=>door.localToWorld(point.set(x,y,depth)).project(camera);
    const {x,y,z}=project(0,1.43);
    if(z<=-1 || z>=1 || Math.abs(x)>.96 || Math.abs(y)>.96) continue;
    const top=project(0,2.77).y,bottom=project(0,.1).y;
    const left=project(-1.6,1.43).x,right=project(1.6,1.43).x;
    const size=(top-bottom)/2;
    if(size<.085) continue;
    const center=door.localToWorld(point.set(0,1.43,depth));
    let blocked=false;
    for(let d=1;d<range-1;d+=.65) {
      const t=d/range;
      const p=to2D(camera.position.x+(center.x-camera.position.x)*t,camera.position.z+(center.z-camera.position.z)*t);
      if(overlapsAnySolid(p.x,p.y)) {blocked=true;break;}
    }
    const rank=size/(1+x*x+y*y);
    if(blocked || rank<=(best?.rank||0)) continue;
    best={name,id:door.position.x+','+door.position.z,rank,size,x,y,range,
      angle:degrees(Math.atan2(dx,dz)),cut:Math.max(top,-bottom,Math.abs(left),Math.abs(right))>1};
  }
  return best;
}

function review(a,b) {
  const one=a.door,two=b.door;
  if(!one || !two) return [false,!one&&!two
    ? 'I need a doorway to connect the two pictures. Outside Building M, step back until you see “Arts & Philosophy” in the viewfinder. Keep that label for both shots.'
    : 'Keep the '+(one?'first':'second')+' photograph. For the other, aim at the same entrance until its name appears. Try including a little of the path leading up to it.'];
  if(one.id!==two.id) return [false,'These are different entrances. Keep the first picture and go back to that exact door at '+one.name+'. Try it again from one side.'];
  const scale=Math.max(one.size,two.size)/Math.min(one.size,two.size);
  const shift=Math.abs(one.x-two.x),angle=Math.abs(one.angle-two.angle);
  const height=Math.abs(a.height-b.height),tilt=Math.abs(a.pitch-b.pitch);
  const close=one.size>two.size?'first':'second';
  const lower=a.height<b.height?'first':'second';
  const advice=one.cut&&two.cut?' Next time, leave a little space around the whole frame in one shot.':one.cut||two.cut?' Notice how the cropped edge pulls us inside.':' Both doorframes are intact, so we can compare the space around them.';
  if(scale>1.32) return [true,'The '+close+' frame brings us right up to the doors at '+one.name+'. The wider view tells us where we are. One feels like arriving, the other like looking for the way in.'+advice];
  if(angle>16) return [true,'You moved around the entrance by about '+Math.round(angle)+' degrees. The more angled view gives the wall depth and leads our eye toward the door.'+advice];
  if(height>.4) return [true,'The lower viewpoint in the '+lower+' frame makes the threshold feel imposing. At standing height it feels like an everyday walk to class.'+advice];
  if(shift>.47) return [true,'Moving the door across the frame changes where we look first. In the more off-center photo, the space beside it becomes part of the story.'+advice];
  if(tilt>12) return [true,'That change in tilt shifts our attention from the approach to the height of the entrance. Try keeping one version level as a reference.'+advice];
  return [false,'You’ve matched the doors at '+one.name+', but their size and angle barely change. Keep one frame. For the other, crouch and tilt up, or back away until the doors look half as tall.'];
}

function thumbnail(photo) {
  const img=new Image();
  img.src=photo.src;
  img.alt=photo.door?.name || photo.place;
  return img;
}

export class PhotoWalk {
  constructor(game) {
    this.game=game;
    this.roll=[];
    try {
      const saved=JSON.parse(localStorage.getItem(key));
      if(Array.isArray(saved?.roll)) {
        this.roll=saved.roll.filter(p=>p?.src?.startsWith('data:image/jpeg;base64,')).slice(0,limit);
        this.completed=saved.completed;
      }
    } catch { this.temporary=true; }
    const el=this.el=document.createElement('section');
    el.className='photo-walk';
    el.hidden=true;
    el.innerHTML=`
      <div class="pw-grid"></div>
      <div class="pw-head"><div><b>PHOTOGRAPHY</b><span class="pw-count"></span></div><button data-act="exit">Close · C</button></div>
      <div class="pw-guide"><strong></strong><span role="status"></span></div>
      <div class="pw-tools">
        <button data-act="lens">1×</button><button data-act="height">Crouch</button>
        <button data-act="shoot" aria-label="Take photo"></button>
        <button data-act="roll">Roll</button>
      </div>
      <div class="pw-album" hidden></div>`;
    this.count=el.querySelector('.pw-count');
    this.label=el.querySelector('strong');
    this.status=el.querySelector('[role=status]');
    this.album=el.querySelector('.pw-album');
    this.btn=id=>el.querySelector('[data-act="'+id+'"]');
    game.root.append(el);
    const photoBtn = game.root.querySelector('#vc-photo');
    if (photoBtn) photoBtn.onclick = () => this.open();
    this.btn('exit').onclick=()=>this.close();
    this.btn('shoot').onclick=()=>this.shoot();
    this.btn('height').onclick=()=>{
      this.low=!this.low;
      this.btn('height').textContent=this.low?'Stand':'Crouch';
    };
    this.btn('lens').onclick=()=>{
      this.lens=(this.lens+1)%lenses.length;
      this.btn('lens').textContent=lenses[this.lens]+'×';
    };
    this.btn('roll').onclick=()=>this.browse(0);
    this.lens=0;
  }

  save() {
    try {
      localStorage.setItem(key,JSON.stringify({roll:this.roll,completed:this.completed}));
      this.temporary=false;
    } catch { this.temporary=true; }
    this.counter();
  }

  counter() {
    this.count.textContent='  '+this.roll.length+' / '+limit+(this.temporary?' · Session only':'');
  }

  open() {
    const g=this.game,p=g.player;
    if(this.active || g.trialState!=='free' || g.m1Ui.isAnyOverlayOpen() || p.attendance.seat || p.seatedBench ||
       g.modalBackdrop.classList.contains('open') || !g.splashEl.classList.contains('hidden')) return;
    if(p.activeVehicle) return g.showToast('Photography','Step out of the vehicle to take photos.');
    if(p.binoculars) g._toggleBinoculars(false);
    g.m1Ui?.closeNextClassMenu();
    this.before={mode:p.cameraMode,pitch:p.camPitch,fov:g.camera.fov};
    p.cameraMode='first';
    p.camPitch=0;
    this.active=true;
    g._clearAllInputs();
    g.root.classList.add('taking-photo');
    this.el.hidden=false;
    this.album.hidden=true;
    this.counter();
    this.message(g.touchEnabled?'Drag to aim · Tap the shutter':'Drag to aim · Space to shoot · X crouch · Z zoom · G roll',5);
  }

  close() {
    if(!this.active) return;
    const g=this.game,p=g.player;
    this.pending=this.active=false;
    this.el.hidden=true;
    g.m1Ui?.syncScheduleAndPinUi();
    this.album.replaceChildren();
    g.root.classList.remove('taking-photo');
    p.cameraMode=this.before.mode;
    p.camPitch=this.before.pitch;
    g.camera.fov=this.before.fov;
    g.camera.updateProjectionMatrix();
    g._clearAllInputs();
    g._contextCheckTimer=0;
    g._lastRenderedPromptKey='';
  }

  key(e) {
    if(e.altKey || e.ctrlKey || e.metaKey || e.code==='Tab'||e.code==='Enter') return;
    e.preventDefault();
    if(e.repeat) return;
    if(e.code==='KeyC') return this.close();
    if(e.code==='Escape') return this.album.hidden?this.close():this.browse(-1);
    if(!this.album.hidden) { if(e.code==='KeyG') this.browse(-1); return; }
    const action={KeyZ:'lens',KeyX:'height',KeyG:'roll',Space:'shoot'}[e.code];
    if(action) this.btn(action).click();
    else if(/^(Key[WASD]|Arrow(Up|Down|Right|Left)|Shift(Left|Right))$/.test(e.code)) this.game.player.keys.add(e.code);
  }

  message(text,seconds=3) {
    this.status.textContent=text;
    this.until=this.game.elapsed+seconds;
  }

  frame() {
    const g=this.game,c=g.camera;
    if(this.low) c.position.y-=.91;
    c.fov=degrees(2*Math.atan(Math.tan(Math.PI*32/180)/lenses[this.lens]));
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
    this.door=subject(g);
    const label=this.door?.name || (g.player.interiors.active?'Walk out through the hallway':'Find a campus entrance');
    if(this.label.textContent!==label) this.label.textContent=label;
    this.label.classList.toggle('locked',!!this.door);
    if(g.elapsed>this.until) {
      const nearDoor=!g.player.interiors.active && g.player.interiors.target();
      this.message(nearDoor?'Close the camera to enter':this.door?'Same doorway · Try two viewpoints':'Photograph one doorway twice for Prof. Kim',1);
    }
  }

  shoot() {
    if(this.roll.length>=limit) return this.browse(0);
    this.pending=true;
  }

  // Copy only the WebGL frame, before the browser discards its drawing buffer.
  capture() {
    this.pending=false;
    const g=this.game,src=g.renderer.domElement,canvas=document.createElement('canvas');
    const ratio=Math.min(1,1080/Math.max(src.width,src.height));
    canvas.width=Math.round(src.width*ratio);
    canvas.height=Math.round(src.height*ratio);
    try {
      canvas.getContext('2d').drawImage(src,0,0,canvas.width,canvas.height);
      const data=canvas.toDataURL('image/jpeg',.86);
      if(!data.startsWith('data:image/jpeg')) throw Error('No image');
      this.roll.unshift({src:data,door:this.door,place:g.locNameEl.textContent,
        height:this.low?.75:1.66,pitch:degrees(g.player.camPitch),zoom:lenses[this.lens]});
      this.save();
      this.el.animate([{background:'#fff9'},{background:'transparent'}],{duration:220});
      this.message(this.roll.length===limit?'Roll full · Review shots before taking more':this.door?'Saved · '+this.door.name:'Saved · No entrance in frame');
    } catch { this.message('Couldn’t capture this frame. Try again.'); }
  }

  browse(i) {
    this.game._clearAllInputs();
    this.pending=false;
    const album=this.album,photo=this.roll[i];
    album.hidden=i<0;
    album.replaceChildren();
    if(i<0) return;
    const title=document.createElement('strong');
    title.textContent=photo?(i+1)+' / '+this.roll.length+'   ·   '+(photo.door?.name || photo.place)+'   ·   '+photo.zoom+'×':'Your camera roll is empty';
    album.append(title);
    if(photo) album.append(thumbnail(photo));
    const note=document.createElement('span');
    note.textContent=(this.roll.length===limit?'Roll full. Download a favorite before deleting a shot. ': '')+
      (this.completed?'Assignment complete · '+this.completed:'Take two views of one named entrance to Prof. Kim in Building M.');
    album.append(note);
    const bar=document.createElement('div');
    album.append(bar);
    const button=(label,fn)=>{
      const b=document.createElement('button');
      b.textContent=label;b.onclick=fn;bar.append(b);
    };
    if(photo) {
      if(this.roll.length>1) {
        button('Previous',()=>this.browse((i+this.roll.length-1)%this.roll.length));
        button('Next',()=>this.browse((i+1)%this.roll.length));
      }
      const link=document.createElement('a');
      link.textContent='Download';link.href=photo.src;link.download='Kendall-'+(i+1)+'.jpg';
      bar.append(link);
      button('Delete',()=>{
        bar.replaceChildren();
        button('Keep',()=>this.browse(i));
        button('Delete photo',()=>{this.roll.splice(i,1);this.save();this.browse(Math.max(0,i-1));});
      });
    }
    button('Back to camera',()=>this.browse(-1));
  }


  critique(ui,show,back,project) {
    const roll=this.roll;
    const shoot=['Go take photos',()=>{ui.closeActiveOverlay();this.open();}];
    const display=photos=>{
      const strip=document.createElement('div');
      strip.className='pw-prints';
      for(const photo of photos) strip.append(thumbnail(photo));
      ui.panelEl.querySelector('.vk-panel-body').prepend(strip);
    };
    const pick=(i,first)=>{
      const photo=roll[i];
      const next=()=> {
        let j=(i+1)%roll.length;
        if(roll[j]===first) j=(j+1)%roll.length;
        pick(j,first);
      };
      const choose=()=>{
        if(!first) return pick((i+1)%roll.length,photo);
        const pair=[first,photo];
        show('Shall we look at these two together?',[
          ['Submit both photos',()=>{
            const [ok,line]=review(...pair);
            if(ok) { this.completed=first.door.name;this.save(); }
            show(line,[[ok?'Assignment complete · Thank you':'I’ll try another shot',ok?()=>ui.closeActiveOverlay():shoot[1]],
              ['Choose another pair',()=>pick(0)],back]);
            display(pair);
          }],['Choose again',()=>pick(0)],back]);
        display(pair);
      };
      const options=[[first?'Use as second photo':'Use as first photo',choose]];
      if(roll.length>(first?2:1)) options.push(['Next photo',next]);
      options.push(shoot,back);
      show('Choose your '+(first?'second':'first')+' print. Shot '+(i+1)+' of '+roll.length+' · '+(photo.door?.name || photo.place),options);
      display([photo]);
    };
    const choices=[shoot,back];
    if(roll.length>=2) choices.unshift(['Show my photos',()=>pick(0)]);
    show(project+' Look for the entrance name in your viewfinder. Try standing back for one shot, then crouch and look up for the other.'+
      (this.completed?' You’ve completed this with '+this.completed+'. Want to try another pair?':' You have '+roll.length+' of 6 shots on your roll.'),choices);
  }
}

