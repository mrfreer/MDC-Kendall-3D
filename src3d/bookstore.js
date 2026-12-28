import './bookstore.css';

const key = 'mdc.kendall.bookstore.v1';
const allowance = 50;
const catalog = [
  {id:'gold', name:'Sharks gold tee', price:18, slot:'shirtColor', color:0xffbd32,
    detail:'A sunny gold shirt and matching cap for game day.'},
  {id:'teal', name:'Lagoon tee', price:18, slot:'shirtColor', color:0x13b8ae,
    detail:'A teal shirt and matching cap for the walk across campus.'},
  {id:'pack', name:'Coral daypack', price:22, slot:'backpackColor', color:0xff594d,
    detail:'A bright coral backpack. Switch to third person to see it.'},
  {id:'js', name:'JavaScript field notes', price:8, color:0x7585ed,
    detail:'Practice for Freer’s lab. Open your study cards anytime in My bag.',
    cards:[['What does 2 + "3" return?', 'The string "23". With a string here, + joins the two values.'],
      ['How do you double every score?', 'scores.map(n => n * 2) creates a new array.'],
      ['What is the first index in an array?', 'Zero. Try scores[0] in the lab.']]},
  {id:'photo', name:'Campus photography', price:9, color:0x79c276,
    detail:'Three field exercises for Kim’s class. Take them along in My bag.',
    cards:[['Leading lines', 'Follow a covered walkway. Aim so the beams lead toward a student at the far end.'],
      ['Frame within a frame', 'Stand in the shade and use two columns to frame the bright courtyard.'],
      ['A sense of scale', 'Photograph the Gibson Center twice, once with a student in front. Compare the apparent height.']]},
];

function icon(item) {
  const shape = item.cards
    ? '<rect x="6" y="3" width="20" height="26" rx="2"/><path d="M10 3v26m3-19h10m-10 4h7" stroke="#132444" stroke-width="2"/>'
    : item.id==='pack'
    ? '<rect x="5" y="5" width="22" height="24" rx="7"/><rect x="9" y="17" width="14" height="9" rx="2" fill="#152c50"/><path d="M12 6V3h8v3" fill="none" stroke="currentColor" stroke-width="2"/>'
    : '<path d="M11 3Q16 10 21 3L31 9 27 16 24 14V29H8V14L5 16 1 9Z"/><text x="16" y="17" font-size="6" text-anchor="middle" font-weight="900" fill="#142952">MDC</text>';
  return `<svg aria-hidden="true" viewBox="0 0 32 32" fill="#${item.color.toString(16)}">${shape}</svg>`;
}

export class Bookstore {
  constructor(game) {
    this.game=game;
    this.owned=new Set();
    this.worn={};
    try {
      const saved=JSON.parse(localStorage.getItem(key));
      for(const item of catalog) {
        if(!Array.isArray(saved?.items) || !saved.items.includes(item.id) || this.balance<item.price) continue;
        this.owned.add(item.id);
        if(item.slot && saved.worn?.[item.slot]===item.id) this.worn[item.slot]=item.id;
      }
    } catch { this.sessionOnly=true; }
    if(Object.keys(this.worn).length) this.applyGear();
  }

  // Full refunds make the collection the only source of truth for the balance.
  get balance() {
    return allowance-catalog.reduce((cost,item)=>cost+(this.owned.has(item.id)?item.price:0),0);
  }

  applyGear() {
    const gear={};
    for(const item of catalog) if(item.slot && this.worn[item.slot]===item.id) gear[item.slot]=item.color;
    this.game.player.setBookstoreGear(gear);
  }

  save() {
    try {
      localStorage.setItem(key,JSON.stringify({items:[...this.owned],worn:this.worn}));
      this.sessionOnly=false;
    } catch { this.sessionOnly=true; }
  }

  offer(targets) {
    const p=this.game.player;
    const room=p.interiors.active.rooms.find(r=>r.id==='Bookstore');
    if(!room) return;
    const {x,z}=p.interiors.local(p.pos);
    if(Math.abs(x-room.x)>room.w/2 || z>=0 || z< -room.d) return;
    const counter=x-room.x< -2.45 && Math.abs(z+7.8)<2.2;
    const stacks=z< -9;
    const display=room.seats.some(s=>Math.hypot(x-s.x,z-s.z+1.05)<1.95);
    if(!counter && !stacks && !display) return;
    const label=counter?'Shop with Dani':stacks?'Browse study guides':'Browse Sharks gear';
    targets.push({id:'bookstore',kind:'shop',label,mobileLabel:'Shop',data:{room,stacks:stacks&&!counter},
      priority:counter?39:29});
    targets.sort((a,b)=>b.priority-a.priority);
  }

  header(title) {
    return `<div class="shop-head"><div><small>KENDALL &nbsp; / &nbsp; BLDG 8</small><h2>${title}</h2></div>
      <strong>${this.balance} credits</strong></div>${this.sessionOnly?'<p>Storage unavailable. Changes last this session only.</p>':''}`;
  }

  renderBag(bag) {
    bag.innerHTML=this.header('My bag')+'<p>Shop in Building 8. Return any item there for full credit.</p>';
    for(const item of catalog.filter(i=>this.owned.has(i.id))) {
      const row=document.createElement('div');
      row.className='shop-item';
      row.innerHTML=icon(item)+'<b>'+item.name+'</b>';
      bag.append(row);
      if(item.slot) {
        const button=document.createElement('button');
        const worn=this.worn[item.slot]===item.id;
        button.textContent=worn?'Take off':'Wear';
        button.onclick=()=>{
          if(worn) delete this.worn[item.slot];
          else this.worn[item.slot]=item.id;
          this.applyGear();
          this.save();
          this.renderBag(bag);
        };
        row.append(button);
      } else {
        for(const [question,answer] of item.cards) {
          const card=document.createElement('details');
          card.innerHTML='<summary>'+question+'</summary><p></p>';
          card.querySelector('p').textContent=answer;
          bag.append(card);
        }
      }
    }
  }

  open({room,stacks}) {
    const game=this.game,ui=game.m1Ui,p=game.player,panel=ui.panelEl;
    const suite=p.interiors.active;
    if(!suite?.rooms.includes(room)) return;
    game._clearAllInputs();
    ui.activeOverlay='classmate';
    game.root.classList.add('vk-in-chat');
    game._renderContextPrompt();
    panel.classList.add('open','vk-chat','mdc-shop');
    panel.setAttribute('aria-label','Kendall Bookstore');
    const camera=p.camera,fov=camera.fov;
    const center=suite.group.localToWorld(p.pos.clone().set(room.x-room.w/2+.43,0,-7.8));
    ui.restoreChatCamera=()=>{
      panel.classList.remove('mdc-shop');
      p.avatar.visible=p.cameraMode!=='first';
      camera.clearViewOffset();
      camera.fov=fov;
      camera.updateProjectionMatrix();
    };
    ui.frameStudent=()=>{
      p.avatar.visible=false;
      const w=game.root.clientWidth,h=game.root.clientHeight,wide=w>=640&&w>=h;
      camera.position.set(center.x+2.55,center.y+1.7,center.z+.32);
      camera.lookAt(center.x,center.y+1.62,center.z);
      camera.fov=wide?42:64;
      camera.setViewOffset(w,h,wide?Math.min(.24*w,235):0,wide?0:h*.23,w,h);
    };
    const close=()=>ui.closeActiveOverlay();
    function button(label,action,style='') {
      const el=document.createElement('button');
      el.className=style;
      el.innerHTML=label;

      // The mobile interact button opens on pointerdown. Ignore its trailing tap.
      let pressed=false;
      el.onpointerdown=()=>{ pressed=true; };
      el.onclick=e=>{ if(pressed || !e.detail) action(); };
      panel.append(el);
      return el;
    }
    const show=(title,body)=>{
      panel.innerHTML=this.header(title)+body;
      panel.scrollTop=0;
    };
    const list=()=>{
      show('Bookstore','<p>Choose an item to review it. In-game credits only.</p>');
      const items=stacks?[...catalog].reverse():catalog;
      for(const item of items) {
        button(icon(item)+'<b>'+item.name+'</b><span>'+(this.owned.has(item.id)?'Owned':item.price+' cr')+'</span>',
          ()=>review(item),'shop-item').dataset.item=item.id;
      }
      button('Leave store',close);
    };
    const review=item=>{
      const refund=this.owned.has(item.id);
      const next=this.balance+(refund?item.price:-item.price);
      show(refund?'Return item':'Checkout',`<div class="shop-item">${icon(item)}<b>${item.name}</b><span>${item.price} cr</span></div>
        <p>${item.detail}</p><p>${next<0?'Short by '+(-next)+' credits. Return an owned item for full credit.':'Balance after '+(refund?'return':'purchase')+' · '+next+' credits'}</p>`);
      if(next>=0) button((refund?'Return for ':item.slot?'Buy & wear · ':'Buy · ')+item.price+' credits',()=>{
        if(refund!==this.owned.has(item.id) || (!refund && this.balance<item.price)) return;
        if(refund) {
          this.owned.delete(item.id);
          if(this.worn[item.slot]===item.id) delete this.worn[item.slot];
        } else {
          this.owned.add(item.id);
          if(item.slot) this.worn[item.slot]=item.id;
        }
        if(item.slot) this.applyGear();
        this.save();
        show(refund?'Return complete':'Purchase complete',`<div class="shop-item">${icon(item)}<b>${item.name}</b><span>${refund?'+':'−'}${item.price} cr</span></div>
          <p>${refund?'Dani credited your balance.':item.slot?'You’re wearing it! Change gear in Journal → My bag.':'Open Journal → My bag to study your new cards.'}</p>`);
        button('Done',close,'shop-confirm');
        button('Keep shopping',list);
      },'shop-confirm');
      button('Back to store',list);
    };
    list();
  }
}


