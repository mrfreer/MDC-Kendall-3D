import * as THREE from 'three';
import { FREER_MINICLASS } from './exploreData.js';
import './codeLab.css';

const starter=`// Get the runner inside the ring.
const radius = 36;
const x = 48;
const arrived = Math.abs(x) <= radius;

finish(radius);
runner(x, 0);
console.log("Arrived?", arrived);`;

const animation=`// draw runs 20 times per second
function draw(t) {
  const x = 130 * Math.cos(t * Math.PI);
  finish(42);
  runner(x, 0);
  dot(x, -36, 6, "gold");
}`;

const storageKey='mdc.freer.js.v1';

// Only the worker sees student code. The sandbox has an opaque origin,
// no network access, and sends back a bounded list of drawing instructions.
const host=`<!doctype html><meta http-equiv="Content-Security-Policy"
 content="default-src 'none'; script-src 'unsafe-inline'; worker-src blob:; connect-src 'none'">
<script>
onmessage = event => {
  if (event.source !== parent) return;
  const url = URL.createObjectURL(new Blob([event.data],{type:'text/javascript'}));
  const worker = new Worker(url);
  URL.revokeObjectURL(url);
  function done(result) {
    worker.terminate();
    parent.postMessage(result,'*');
  }
  worker.onmessage = e => {
    if(typeof e.data==='string' && e.data.length<700000) done(e.data);
    else done('Output too large');
  };
  worker.onerror = e => {e.preventDefault();done(JSON.stringify({error:e.message}));};
};
</script>`;

const prelude=`"use strict";
const frames=[], logs=[];
let commands=[];
function emit(...args) {
  if (commands.length>=100) throw Error("Use up to 100 shapes per frame.");
  commands.push(args);
}
function number(n) {
  if (!Number.isFinite(n)) throw Error("Expected a finite number.");
  return n;
}
function finish(r) {
  if(number(r)<12 || r>108) throw Error("Choose a radius from 12 to 108.");
  emit("finish", Math.round(r));
}
function runner(x,y=0) { emit("runner",number(x),number(y)); }
function dot(x,y,r=5,color="cyan") {
  if(number(r)<=0) throw Error("Dot size must be positive.");
  emit("dot", number(x), number(y), r, String(color).slice(0,24));
}
const console={log(...args){
  if(logs.length<12) logs.push(args.map(v=>typeof v==="object"?JSON.stringify(v):String(v)).join(" ").slice(0,200));
}};
function program(){
`;
const epilogue=`
if(typeof draw==="function") {
  const base=commands;
  for(let i=0;i<120;i++){
    commands=base.slice();
    draw(i/20);
    frames.push(commands);
  }
}else frames.push(commands);
}
try { program(); postMessage(JSON.stringify({frames,logs})); }
catch(e){ postMessage(JSON.stringify({error:String(e)})); }`;

function execute(panel,code,receive) {
  const frame=document.createElement('iframe');
  frame.hidden=true;
  frame.setAttribute('sandbox','allow-scripts');
  const stop=()=>{
    clearTimeout(timer);
    window.removeEventListener('message',reply);
    frame.remove();
  };
  const reply=e=>{
    if(e.source!==frame.contentWindow) return;
    stop();
    let result;
    try { result=JSON.parse(e.data); }
    catch {result={error:'Too much output. Try drawing fewer shapes.'};}
    receive(result);
  };
  const timer=setTimeout(()=>{
    stop();
    receive({error:'Stopped after 2 seconds. Check the condition in your loop.'});
  },2000);
  window.addEventListener('message',reply);
  frame.onload=()=>frame.contentWindow.postMessage(prelude+code+epilogue,'*');
  frame.srcdoc=host;
  panel.append(frame);
  return stop;
}

export class CodeLab {
  constructor(attendance) {
    this.session=attendance;
    const {panel,seat}=attendance;
    const {display,id}=seat.station;
    this.monitor=display;
    this.idle=display.material.map;
    this.canvas=document.createElement('canvas');
    this.canvas.width=960;
    this.canvas.height=540;
    this.ctx=this.canvas.getContext('2d');
    this.target=new THREE.Vector3();
    this.map=new THREE.CanvasTexture(this.canvas);
    this.map.colorSpace=THREE.SRGBColorSpace;
    this.map.generateMipmaps=false;
    this.map.minFilter=THREE.LinearFilter;
    display.material.map=this.map;
    panel.classList.add('js-lab');
    panel.innerHTML=`
      <header><strong>JavaScript lab</strong><span>PC 0${id} · Prof. Freer</span></header>
      <div class="js-tip">Can you get the runner inside the ring? Change a number and run your code.</div>
      <textarea aria-label="JavaScript source" autocapitalize="off" autocorrect="off" autocomplete="off" spellcheck="false" maxlength="12000"></textarea>
      <div class="js-buttons"><button data-run>▶ Run</button><button data-load>Animation</button><button data-help>Help</button></div>
      <div class="js-help" hidden>Center is (0, 0). X goes right, Y goes down. Use finish(radius) from 12 to 108, runner(x, y), dot(x, y, size, "color") and console.log(value). Define draw(t) for a six-second loop. Run with Ctrl or ⌘ + Enter.</div>
      <pre aria-live="polite"></pre>
      <footer><button data-test disabled>Test outside</button><button data-exit>Stand up · Esc</button></footer>`;
    const find=s=>panel.querySelector(s);
    const input=this.input=find('textarea');
    this.output=find('pre');
    this.test=find('[data-test]');
    this.runBtn=find('[data-run]');
    try { input.value=localStorage.getItem(storageKey)??starter; }
    catch {input.value=starter;}
    let previous=null;
    input.oninput=()=>{
      this.cancel?.();
      this.runBtn.textContent='▶ Run';
      this.dirty=this.test.disabled=true;
      this.output.textContent='Edited · Run to update the screen';
      if(previous!==null) return;
      try { localStorage.setItem(storageKey,input.value); }
      catch { this.output.textContent+=' · Draft not saved'; }
    };
    this.runBtn.onclick=()=>this.run();
    find('[data-help]').onclick=()=>{find('.js-help').hidden=!find('.js-help').hidden;};
    find('[data-load]').onclick=e=>{
      if(previous===null){
        previous=input.value;
        input.value=animation;
        e.currentTarget.textContent='My code';
      } else {
        input.value=previous;
        previous=null;
        e.currentTarget.textContent='Animation';
      }
      this.dirty=this.test.disabled=true;
      this.output.textContent='Press Run to preview.';
      this.cancel?.();
      this.runBtn.textContent='▶ Run';
    };
    find('[data-exit]').onclick=()=>attendance.stand();
    this.test.onclick=()=>this.outside();
    this.test.title='Leave class and try your radius in the Building 9 breezeway';
    this.frames=[[]];
    this.paint([]);
    this.output.textContent='Ready · Ctrl + Enter to run';
    if(input.value===starter) this.run();
    else this.output.textContent='Draft restored · Run to preview';
  }

  key(e) {
    if(e.key==='Escape') {e.preventDefault();this.session.stand();}
    else if(e.key==='Enter' && (e.ctrlKey||e.metaKey)) {e.preventDefault();this.run();}
    else if(e.target===this.input && e.key==='Tab' && !e.shiftKey) {
      e.preventDefault();
      this.input.setRangeText('  ',this.input.selectionStart,this.input.selectionEnd,'end');
    }
  }

  run() {
    this.cancel?.();
    this.dirty=this.test.disabled=true;
    this.runBtn.textContent='Running…';
    this.output.textContent='Running…';
    this.cancel=execute(this.session.panel,this.input.value,result=>{
      this.runBtn.textContent='▶ Run';
      const {frames,logs,error}=result||{};
      const valid=Array.isArray(frames) && frames.length>0 && frames.length<=120 &&
        frames.every(row=>Array.isArray(row) && row.length<=100 && row.every(cmd=>
          Array.isArray(cmd) && cmd.length<=5 && ['finish','runner','dot'].includes(cmd[0]) &&
          cmd.slice(1,cmd[0]==='dot'?4:undefined).every(Number.isFinite) &&
          (cmd[0]==='finish'?cmd.length===2 && cmd[1]>=12 && cmd[1]<=108:
            cmd[0]==='runner'?cmd.length===3:cmd.length===5 && cmd[3]>0 && typeof cmd[4]==='string')));
      if(!valid || !Array.isArray(logs) || !logs.every(v=>typeof v==='string')) {
        this.output.textContent=typeof error==='string'?error:'Invalid drawing output.';
        this.output.classList.add('js-error');
        return;
      }
      this.output.classList.remove('js-error');
      this.dirty=false;
      this.logs=logs;
      this.frames=frames;
      this.time=this.index=0;
      this.paint(frames[0]);
      this.output.textContent=logs.join('\n') || (frames.length>1?'Running · 6 second loop':'Finished');
    });
  }

  paint(commands) {
    const c=this.ctx;
    c.fillStyle='#0b1d32';c.fillRect(0,0,960,540);
    c.fillStyle='#26415b';
    for(let x=0;x<960;x+=40) for(let y=30;y<540;y+=40)c.fillRect(x,y,3,3);
    c.strokeStyle='#35546d';c.beginPath();c.moveTo(480,0);c.lineTo(480,540);c.moveTo(0,270);c.lineTo(960,270);c.stroke();
    const ring=commands.filter(v=>v[0]==='finish').pop();
    this.radius=ring?.[1];
    this.test.disabled=this.dirty || !ring;
    const circle=(x,y,r)=>{c.beginPath();c.arc(480+x*2,270+y*2,r*2,0,Math.PI*2);};
    if(ring) {
      circle(0,0,this.radius);
      c.fillStyle='#22d3ee20';c.fill();c.strokeStyle='#52dce1';c.lineWidth=5;c.stroke();
    }
    let status='MDC  /  JS LAB';
    for(const [kind,x,y,r,color] of commands) {
      if(kind==='finish')continue;
      if(kind==='dot') {
        circle(x,y,r);c.fillStyle='#72f9fb';c.fillStyle=color;c.fill();
      } else {
        const inside=ring && Math.hypot(x,y)<=this.radius;
        circle(x,y,10);c.fillStyle=inside?'#5ff2ac':'#ffc261';c.fill();
        c.strokeStyle='white';c.lineWidth=3;c.stroke();
        if(ring)status=inside?'ARRIVED':'OUTSIDE';
      }
    }
    c.font='bold 32px monospace';c.fillStyle='white';c.fillText(status,28,50);
    if(ring)c.fillText('r = '+this.radius,783,50);
    if(!commands.length && this.logs) {
      c.font='30px monospace';
      this.logs.forEach((line,i)=>c.fillText(line,28,98+i*36,900));
    }
    this.map.needsUpdate=true;
  }

  frame(dt) {
    const {game,p}=this.session,cam=p.camera;
    const {clientWidth:w,clientHeight:h}=game.root;
    if(!w||!h)return;
    const wide=(w>=720 || h<=510) && w>h;
    const target=this.monitor.getWorldPosition(this.target);
    cam.position.copy(p.pos);
    cam.position.y+=1.39;
    cam.lookAt(target);
    const span=wide?Math.min(.44*w,500)+.05*w:0;
    cam.fov=THREE.MathUtils.radToDeg(2*Math.atan(Math.max(.34,.43*h/(.79*(w-span)))));
    cam.setViewOffset(w,h,span/2,wide?0:h*.30,w,h);
    if(this.frames.length>1) {
      this.time+=dt;
      const index=Math.floor(this.time*20)%this.frames.length;
      if(index!==this.index) {this.index=index;this.paint(this.frames[index]);}
    }
  }

  outside() {
    const {game}=this.session;
    const [x,y]=FREER_MINICLASS.goalPos;
    this.session.stand();
    game.player.teleportTo2D(x-48,y,Math.PI/2);
    game.exploreStore.updateFreer({lastRadius:this.radius});
    game.m1Ui.openFreerMiniClass({standaloneSandbox:true});
  }

  dispose() {
    this.cancel?.();
    this.monitor.material.map=this.idle;
    this.map.dispose();
    this.session.panel.classList.remove('js-lab');
  }
}
