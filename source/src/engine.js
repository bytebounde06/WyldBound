'use strict';
// ===================== SETUP =====================
const W=240,S=4;let H=160,MY=0,OY=0;
const cv=document.getElementById('screen');cv.width=W*S;cv.height=H*S;
const ctx=cv.getContext('2d');
function resize(){const r=cv.parentElement.getBoundingClientRect();const asp=r.height/Math.max(1,r.width);const nh=Math.max(160,Math.min(330,Math.round(240*asp)));if(nh!==H||cv.height!==nh*S){H=nh;cv.height=H*S;cv.width=W*S;}MY=Math.floor((H-160)/2);OY=H-160;}
addEventListener('resize',()=>setTimeout(resize,60));
let G=null;let scene='boot';const ui=[];let lock=false;let frame=0;const timers=[];
let fade=0,fadeTarget=0,fadeSpeed=0,flashA=0,saveIcon=0;
const held={},holdF={};let pressed=new Set();
const DIRS={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};const OPP={up:'down',down:'up',left:'right',right:'left'};
// Keyboard (PC): arrows move, A = A button, S = B button, Shift = START, Ctrl = SELECT. Z/X, Enter, Space and Esc also work.
const KEYMAP={arrowup:'up',arrowdown:'down',arrowleft:'left',arrowright:'right',a:'a',s:'b',shift:'start',control:'select',z:'a',x:'b',enter:'start',' ':'a',backspace:'b',escape:'b'};
addEventListener('keydown',e=>{unlockAudio();if(e.target&&e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA')return;const k=KEYMAP[e.key.toLowerCase()];if(k){if(!held[k])pressed.add(k);held[k]=true;e.preventDefault();}});
addEventListener('keyup',e=>{const k=KEYMAP[e.key.toLowerCase()];if(k)held[k]=false;});
function press(k){if(!held[k])pressed.add(k);held[k]=true;}function release(k){held[k]=false;}
document.querySelectorAll('[data-k]').forEach(el=>{const k=el.dataset.k;
  el.addEventListener('pointerdown',e=>{e.preventDefault();el.setPointerCapture&&el.setPointerCapture(e.pointerId);press(k);el.classList.add('on');unlockAudio();});
  ['pointerup','pointercancel','lostpointercapture'].forEach(ev=>el.addEventListener(ev,()=>{release(k);el.classList.remove('on');}));});
(function(){const pad=document.getElementById('dpad');if(!pad)return;let cur=null;
  const setDir=d=>{if(cur===d)return;if(cur)release(cur);cur=d;if(d)press(d);pad.dataset.dir=d||'';};
  const calc=e=>{const r=pad.getBoundingClientRect();const x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;if(Math.hypot(x,y)<r.width*.12)return null;return Math.abs(x)>Math.abs(y)?(x>0?'right':'left'):(y>0?'down':'up');};
  pad.addEventListener('pointerdown',e=>{e.preventDefault();pad.setPointerCapture(e.pointerId);setDir(calc(e));unlockAudio();});
  pad.addEventListener('pointermove',e=>{if(e.buttons||e.pointerType==='touch')if(pad.hasPointerCapture(e.pointerId))setDir(calc(e));});
  ['pointerup','pointercancel','lostpointercapture'].forEach(ev=>pad.addEventListener(ev,()=>setDir(null)));})();
// Block browser zoom (double-tap and pinch) so taps always go to the game.
['gesturestart','gesturechange','gestureend','dblclick'].forEach(ev=>document.addEventListener(ev,e=>e.preventDefault(),{passive:false}));
(function(){let last=0;document.addEventListener('touchend',e=>{if(e.target.closest&&e.target.closest('#overlay .card'))return;const n=Date.now();if(n-last<400)e.preventDefault();last=n;},{passive:false});
  document.addEventListener('touchmove',e=>{if(e.touches&&e.touches.length>1)e.preventDefault();},{passive:false});
  const vp=document.querySelector('meta[name=viewport]'),VC='width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover';
  const unzoom=()=>{if(vp&&window.visualViewport&&visualViewport.scale>1.01){vp.content=VC+',minimum-scale=1';setTimeout(()=>vp.content=VC,60);}};
  if(window.visualViewport)visualViewport.addEventListener('resize',()=>setTimeout(unzoom,50));})();
function dirP(p,d){return p.has(d)||(held[d]&&holdF[d]>18&&holdF[d]%4===0);}

// ===================== AUDIO (tiny blips) =====================
let AC=null;function unlockAudio(){if(!AC){try{AC=new (window.AudioContext||window.webkitAudioContext)();}catch(e){}}if(AC&&AC.state==='suspended')AC.resume().catch(()=>{});}
function beep(f=880,d=.05,type='square',v=.04){if(!AC||!G||!G.opts.sound)return;try{const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.value=f;g.gain.value=v;g.gain.exponentialRampToValueAtTime(.0001,AC.currentTime+d);o.connect(g);g.connect(AC.destination);o.start();o.stop(AC.currentTime+d);}catch(e){}}
const SFX={sel:()=>beep(1200,.04),ok:()=>beep(900,.06),hit:()=>{beep(150,.12,'sawtooth',.06);},bump:()=>beep(90,.06,'square',.03),heal:()=>{beep(660,.1,'sine',.05);setTimeout(()=>beep(990,.15,'sine',.05),100);},lvl:()=>{[660,880,1100].forEach((f,i)=>setTimeout(()=>beep(f,.1,'square',.04),i*90));}};

// ===================== CORE HELPERS =====================
function wait(n){return new Promise(r=>timers.push({t:n,r}));}
function fadeTo(t,frames=12){fadeTarget=t;fadeSpeed=1/frames;return new Promise(r=>{const chk=()=>{if(Math.abs(fade-fadeTarget)<.001)r();else timers.push({t:1,r:chk});};chk();});}
function pushUI(el){ui.push(el);return el;}
function popUI(el){const i=ui.indexOf(el);if(i>=0)ui.splice(i,1);}
function runScript(fn){lock=true;return Promise.resolve().then(fn).then(()=>nuzNickAll()).catch(e=>{console.error(e);}).finally(()=>{lock=false;refreshNPCs();});}

// say(): GBA style 2-line text box
function say(str,opts={}){str=glitchText(friendText(typeof eggVoice==='function'?eggVoice(str):str));window.LASTSAY=str;
  const look=opts.portrait===false?null:(opts.portrait||speakerLook(str));
  return new Promise(res=>{
    const lines=wrapText(ctx,str,214,9);const pages=[];for(let i=0;i<lines.length;i+=2)pages.push(lines.slice(i,i+2));
    const el={pi:0,ch:0,t:0,update(p){const pg=pages[this.pi],full=pg.join('').length+pg.length;
      if(this.ch<full){this.ch+=(G&&G.opts.textFast?3:1.6)*(held.a||held.b?3:1);if(p.has('a')||p.has('b'))this.ch=full;return;}
      this.t++;
      if(p.has('a')||p.has('b')||(opts.auto&&this.t>opts.auto)){SFX.sel();this.pi++;this.ch=0;this.t=0;if(this.pi>=pages.length){window.TALKING=false;popUI(this);res();}}},
      draw(c){const pgx=pages[Math.min(this.pi,pages.length-1)],talking=this.ch<pgx.join('').length+pgx.length;window.TALKING=talking;
        if(look&&scene==='world'&&H-46-74>=0)drawPortraitBox(c,look,talking,2,H-46-74);
        box(c,2,H-46,236,44,opts.style||'std');const pg=pages[Math.min(this.pi,pages.length-1)];let n=this.ch;
        pg.forEach((l,i)=>{const s=l.slice(0,Math.max(0,Math.floor(n)));n-=l.length+1;text(c,s,12,H-38+i*15,'#404040',9);});
        if(this.ch>=pg.join('').length+pg.length&&!opts.auto&&Math.floor(frame/16)%2)text(c,'▼',226,H-15,'#e05050',7,false);}};
    pushUI(el);
  });
}
// choose(): vertical menu box
function choose(items,o={}){if(o.prompt)o=Object.assign({},o,{prompt:friendText(o.prompt)});
  return new Promise(res=>{
    const w=o.w||Math.max(...items.map(s=>{font(ctx,9);return ctx.measureText(s).width;}))+26,h=items.length*14+10;
    const x=o.x!=null?o.x:W-w-2,y=o.y!=null?o.y:H-46-h;
    const el={items,sel:o.start||0,update(p){
      if(dirP(p,'up')){this.sel=(this.sel+items.length-1)%items.length;SFX.sel();o.onMove&&o.onMove(this.sel);}
      if(dirP(p,'down')){this.sel=(this.sel+1)%items.length;SFX.sel();o.onMove&&o.onMove(this.sel);}
      if(p.has('a')){SFX.ok();popUI(this);res(this.sel);}else if(p.has('b')&&o.cancel!==false){SFX.sel();popUI(this);res(-1);}},
      draw(c){if(o.prompt){box(c,2,H-46,236,44);wrapText(c,o.prompt,214).slice(0,2).forEach((l,i)=>text(c,l,12,H-38+i*15));}
        o.onDraw&&o.onDraw(c,this.sel);box(c,x,y,w,h);items.forEach((s,i)=>{text(c,s,x+16,y+6+i*14,'#404040',9);if(i===this.sel)text(c,'▶',x+6,y+7+i*14,'#404040',8,false);});}};
    pushUI(el);
  });
}
async function yesno(prompt,labels){const r=await choose(labels||['YES','NO'],{x:192,y:H-92,w:46,prompt});return!labels&&r===0||(!!labels&&labels[r]==='YES');}
function waitKey(){return new Promise(res=>pushUI({update(p){if(p.has('a')||p.has('b')||p.has('start')){popUI(this);res();}},draw(){}}));}

// list menu with scrolling (bag, shop, pc, etc.)
function listMenu(o){
  return new Promise(res=>{
    const rows=o.rows||8;const el={items:o.items,full:o.bg!==false,bgc:o.bg||'#5878b0',sel:o.start||0,top:0,update(p){const n=o.items.length;if(!n){if(p.has('b')||p.has('a')){popUI(this);res(-1);}return;}
      if(dirP(p,'up')){this.sel=(this.sel+n-1)%n;SFX.sel();}if(dirP(p,'down')){this.sel=(this.sel+1)%n;SFX.sel();}
      if(dirP(p,'left')){this.sel=Math.max(0,this.sel-rows);SFX.sel();}if(dirP(p,'right')){this.sel=Math.min(n-1,this.sel+rows);SFX.sel();}
      if(this.sel<this.top)this.top=this.sel;if(this.sel>=this.top+rows)this.top=this.sel-rows+1;
      if(p.has('a')){SFX.ok();popUI(this);res(this.sel);}else if(p.has('b')){SFX.sel();popUI(this);res(-1);}},
      draw(c){const x=o.x||0,y=o.y||0,w=o.w||W,h=o.h||H;
        if(o.bg!==false){c.fillStyle=o.bg||'#5878b0';c.fillRect(0,0,W,H);}
        if(o.title){box(c,x,y,w,18,'std');text(c,o.title,x+8,y+4,'#404040',9);if(o.titleRight)text(c,o.titleRight(),x+w-8,y+4,'#404040',9,true,'right');}
        const ly=y+(o.title?20:0),lh=rows*13+10;box(c,x,ly,o.lw||w,lh);
        for(let i=0;i<rows;i++){const k=this.top+i;if(k>=o.items.length)break;const it=o.items[k];
          text(c,it.label,x+16,ly+6+i*13,it.dim?'#a0a0a0':'#404040',9);if(it.right)text(c,it.right,x+(o.lw||w)-8,ly+6+i*13,'#404040',9,true,'right');
          if(k===this.sel)text(c,'▶',x+6,ly+7+i*13,'#404040',8,false);}
        if(!o.items.length)text(c,o.empty||'Nothing here.',x+16,ly+8,'#808080',9);
        if(this.top>0)text(c,'▲',x+(o.lw||w)/2,ly-1,'#e05050',7,false);if(this.top+rows<o.items.length)text(c,'▼',x+(o.lw||w)/2,ly+lh-8,'#e05050',7,false);
        o.onDraw&&o.onDraw(c,this.sel);}};
    pushUI(el);
  });
}

// ===================== GAME STATE =====================
// ----- friends: names and genders the player chose -----
function FR(){return(G&&G.friends)||{riv:{name:'Rowan',g:'m'},pal:{name:'Wren',g:'f'}};}
function friendText(s){if(typeof s!=='string')return s;const f=FR();const pr=(g,k)=>({he:g==='f'?'she':'he',his:g==='f'?'her':'his',him:g==='f'?'her':'him'})[k];
  return s.replace(/\{(R|P)(HE|HIS|HIM)\}/g,(m,w,k,o,all)=>{const v=pr(w==='R'?f.riv.g:f.pal.g,k.toLowerCase());return(o===0||/[.!?:]\s*$/.test(all.slice(Math.max(0,o-3),o)))?v[0].toUpperCase()+v.slice(1):v;}).replace(/\bRowan\b/g,'\u0001R').replace(/\bWren\b/g,'\u0001P').replace(/\u0001R/g,f.riv.name).replace(/\u0001P/g,f.pal.name);}
const FRIEND_LOOKS={riv:{m:{hair:'#c87830',shirt:'#3868c8',pants:'#303030'},f:{hair:'#c87830',shirt:'#3868c8',pants:'#3868c8',dress:1,hairStyle:2}},
  pal:{f:{hair:'#2c2438',shirt:'#3aa070',pants:'#e8dcb8',bag:'#c8a040',hairStyle:2},m:{hair:'#2c2438',shirt:'#3aa070',pants:'#e8dcb8',bag:'#c8a040',cap:'#3aa070'}}};
function applyFriendLooks(){const f=FR();for(const[k,o] of [['riv',LOOK.rival],['pal',LOOK.wren]]){Object.keys(o).forEach(x=>delete o[x]);if(isStatic(f[k].name)||isSmashed(f[k].name))f[k].g='m';if(isBunny(f[k].name))f[k].g='f';Object.assign(o,isStatic(f[k].name)?STATIC_LOOK:isBunny(f[k].name)?BUNNY_LOOK:isSmashed(f[k].name)?SMASHED_LOOK:FRIEND_LOOKS[k][f[k].g]);}
  const pl=LOOK.player;Object.keys(pl).forEach(x=>delete pl[x]);Object.assign(pl,G&&isStatic(G.name)?STATIC_LOOK:G&&isBunny(G.name)?BUNNY_LOOK:G&&isSmashed(G.name)?SMASHED_LOOK:PLAYER_BASE);FOLIMG_CLEAR();}
function FOLIMG_CLEAR(){for(const k in FOLIMG)delete FOLIMG[k];}
// ===================== EASTER EGG: "Static" =====================
// Naming yourself or a friend Static makes ByteNet notice. Cosmetic glitches only; saves and gameplay are never affected.
const PLAYER_BASE=Object.assign({},LOOK.player);
const STATIC_LOOK={hair:'#26262e',skin:'#7d909e',shirt:'#1a1a20',coat:'#33363f',pants:'#18181c',shoes:'#0e0e10',glow:'#8ff6ff',trim:'#2fd6f2',gloves:'#141418',hairStyle:1,tv:'#3a3d46'};
function isStatic(n){return typeof n==='string'&&n.trim().toLowerCase()==='static';}
// ===================== EASTER EGG: "Bunny" / "BunnyRX" =====================
// A sea bunny / bat hybrid who escaped a (non-ByteBound) lab. Kind, motherly, hates hospitals and doctors, and has a crush on Static.
const BUNNY_LOOK={hair:'#f39ac8',skin:'#fbe2e8',shirt:'#f4a8d8',pants:'#f6bde0',shoes:'#f8d6ea',hairStyle:2,bow:'#f7a6d6',bowIn:'#b48cf0',ribs:'#fff6fb',shorts:'#f6f0fb',eyec:'#7a4ab8'};
// ===================== EASTER EGG: "Smashed" / "SmashedAtom" =====================
// Red fox-eared fire alchemist. Blunt and a bit rude, brutally honest, always shows up to help. Loves fire types and dog-like Wyldkin.
const SMASHED_LOOK={hair:'#d8401c',skin:'#b97a52',shirt:'#8a1c1c',coat:'#1e1517',pants:'#8a1e22',shoes:'#1a1210',eyec:'#ffb020',ears:'#d8401c',tail:'#e2521e',trim:'#c89a3a',gloves:'#1a1414',hairStyle:1};
const DOG_WYLD=['Puddlepup','Tidehound','Surgefang','Pyrevix','Cinderpup','Blazehound','Nightvixen','Florafox','Snarlpup','Shadowolf','Sparkpup','Stormhound','Pupfrost','Rimewolf'];
function isDog(m){return!!m&&DOG_WYLD.includes(SPECIES[m.sid].name);}
function isSmashed(n){return typeof n==='string'&&/^smashed(atom)?$/i.test(n.trim());}
function smashedFriend(){if(!G)return null;const f=FR();return isSmashed(f.riv.name)?'riv':isSmashed(f.pal.name)?'pal':null;}
function smashedTrainer(name){const f=FR();return(name==='Rowan'&&isSmashed(f.riv.name))||(name==='Wren'&&isSmashed(f.pal.name));}
function fireStarter(r){return STARTERS.slice(r*3,r*3+3).find(s=>SPECIES[s].types.includes('Fire'));}
// Smashed keeps a balanced team but always slips a fire dog in: swap his first non-fire, non-ace Wyldkin for Cinderpup's line at the same level.
function smashedParty(party){if(party.length<2)return party;const out=party.map(p=>p.slice());if(out.some(p=>DOG_WYLD.includes(p[0])&&SPECIES[SP_BY[p[0]].id].types.includes('Fire')))return out;const i=out.findIndex((p,k)=>k<out.length-1&&!SPECIES[SP_BY[p[0]].id].types.includes('Fire'));
  if(i>=0){const l=out[i][1];out[i]=[SPECIES[evolvedAt(SP_BY.Cinderpup.id,l)].name,l];}return out;}
function isBunny(n){return typeof n==='string'&&/^bunny(rx)?$/i.test(n.trim());}
function bunnyWho(){if(!G)return null;if(isBunny(G.name))return'you';const f=FR();if(isBunny(f.riv.name))return'riv';if(isBunny(f.pal.name))return'pal';return null;}
function bunnyName(){const w=bunnyWho();return w==='you'?G.name:w==='riv'?FR().riv.name:w==='pal'?FR().pal.name:'Bunny';}
function monIsPink(m){if(!m)return false;if(m._pink)return true;return!!G&&isBunny(G.name)&&(G.party.includes(m)||G.box.includes(m)||(G.locked||[]).includes(m));}
function bunnyRoofs(){const out=[];if(bunnyWho())for(let y=20;y<22;y++)for(let x=19;x<25;x++)out.push([x,y,'N']);return out;}
function staticEgg(){return!!G&&(isStatic(G.name)||(G.friends&&(isStatic(G.friends.riv.name)||isStatic(G.friends.pal.name))));}
const GL={t:0,len:0,cd:6000,err:0};
function glitchNow(len){GL.t=GL.len=len||18;if(AC&&G&&G.opts.sound){for(let i=0;i<4;i++)setTimeout(()=>beep(80+Math.random()*1800,.03,'sawtooth',.03),i*40);}}
function glitchTick(){if(!staticEgg()||scene==='title')return;if(GL.t>0)GL.t--;if(GL.err>0)GL.err--;
  // Ambient effect stays subtle: no full-screen glitch, just a rare ERROR E06 tag in the corner every few minutes, and only when the player is Static.
  if(isStatic(G.name)&&--GL.cd<=0){GL.cd=12000+Math.floor(Math.random()*12000);if(scene==='world')GL.err=110;}}
function glitchDraw(c){if(!staticEgg()||scene==='title')return;
  if(GL.t>0){const cv=c.canvas;c.save();c.setTransform(1,0,0,1,0,0);const Wd=cv.width,Hd=cv.height;
    for(let i=0;i<5;i++){const y=Math.floor(Math.random()*Hd),h=Math.floor(4+Math.random()*Hd/10),dx=Math.floor((Math.random()-.5)*Wd*.12);c.drawImage(cv,0,y,Wd,h,dx,y,Wd,h);}
    c.globalCompositeOperation='screen';c.globalAlpha=.18;c.fillStyle='#00f0ff';c.fillRect(0,Math.random()*Hd,Wd,Hd*.06);c.fillStyle='#ff2ad4';c.fillRect(0,Math.random()*Hd,Wd,Hd*.04);
    c.globalCompositeOperation='source-over';c.globalAlpha=.5;for(let i=0;i<260;i++){const v=Math.random()*255|0;c.fillStyle=`rgb(${v},${v},${v})`;c.fillRect(Math.random()*Wd|0,Math.random()*Hd|0,S*2,S);}c.restore();}
  if(GL.err>0&&Math.floor(GL.err/6)%4!==0){box(c,W-74,4,70,26,'dark');text(c,'ERROR E06',W-70,8,'#ff5a6a',8);text(c,'0x5747_STATIC',W-70,19,'#7ff4ff',6);}}
function glitchText(s){return s;}
async function bunnyDiary(){const n=bunnyName();const P=[
  `A pink diary with a bat-wing sticker on the cover. "${n}'s Diary. PRIVATE!!"`,
  '"Dear Diary, the TV glitched again last night. ERROR E06. Then words showed up. I think someone named Static lives in there."',
  '"I left the TV on and said goodnight to him. The static flickered twice. That means goodnight back, right?"',
  '"Someday I want to meet Static for real. I\'ll make him soup. Everyone likes soup. <3"',
  '"P.S. My wings still hurt when it rains. I don\'t miss that lab. No more doctors. Ever."'];
  for(const p of P)await say(p);}
async function bunnyBoot(){const w=bunnyWho(),n=bunnyName();
  if(w==='you'){await say(`Hazel: ${n}! What a sweet name. ...Oh, you're trembling, dear. Is it the lab equipment?`);
    await say('Hazel: Don\'t worry. I\'m not a doctor, and nobody here is going to poke you with anything. I promise.');}
  else await say(`Hazel: ${n}, the sweet one with the little bat wings! She mothers everyone in town. Just don\'t ever say the word "checkup" around her.`);
  if(staticEgg())await say(`Hazel: Funny... every time I mention Static, ${n} turns as pink as her hair.`);}
async function staticBoot(who){
  glitchNow(40);await wait(30);glitchNow(30);
  await say('ERROR E06: UNREGISTERED PROCESS DETECTED ON BYTENET. DESIGNATION: STATIC.',{style:'dark'});
  glitchNow(24);await say('...Resuming normal operation.',{style:'dark'});
  await say(`Hazel: ${who==='you'?'Static? What an unusual name.':'Static? What an unusual name for a friend.'} My CODEX just flickered when you said it. Strange.`);}
function newGame(name){return{friends:{riv:{name:'Rowan',g:'m'},pal:{name:'Wren',g:'f'}},keys:[],confiscated:[],champs:[],locked:[],hof:[],visited:[],repel:0,name,party:[],box:[],bag:{tonic:2},money:3000,badges:[],seen:[],caught:[],flags:{},defeated:{},map:'house1',x:5,y:2,dir:'up',lastHeal:{map:'house1',x:4,y:5},time:0,opts:{autosave:true,textFast:false,sound:true},rivalStarter:null};}
function addItem(k,n){G.bag[k]=(G.bag[k]||0)+n;}
function addSeen(sid){if(!G.seen.includes(sid))G.seen.push(sid);}
function addCaught(sid){addSeen(sid);if(!G.caught.includes(sid))G.caught.push(sid);}
async function healAll(fx){G.party.forEach(healMon);if(fx){jingle('heal');await wait(90);}}
function article(w){return /^[AEIOU]/i.test(w)?'an':'a';}

// ===================== SAVE / LOAD =====================
const SAVE_KEY='wildbound_v2_';const NSLOTS=5;let SLOT=1;
function slotLabel(){return SLOT>NSLOTS?`NUZLOCKE FILE ${SLOT-NSLOTS}`:`FILE ${SLOT}`;}let dbRef=null;const dbChain={};
(async()=>{try{if(typeof claude==='undefined'||!claude.use)return;const db=await claude.use('db');const user=await claude.use('user');if(!db||!user)return;const id=await user.id();if(!id)return;dbRef={db,id};}catch(e){}})();
// migrate v1 saves into file 1
try{['manual','auto'].forEach(k=>{const o=localStorage.getItem('wildbound_v1_'+k);if(o&&!localStorage.getItem(SAVE_KEY+'1_'+k))localStorage.setItem(SAVE_KEY+'1_'+k,o);localStorage.removeItem('wildbound_v1_'+k);});}catch(e){}
const docPath=(slot,kind)=>`data/users/${dbRef.id}/save${slot}_${kind}`;
// native iOS wrapper storage (survives even if web storage is cleared)
// native app storage: iPhone app (webkit message handler) or Android app (AndroidBridge)
const NStore={ok:()=>!!(window.webkit&&window.webkit.messageHandlers&&window.webkit.messageHandlers.wbStore),
  data:window.WB_NATIVE_STORE||(()=>{try{return window.AndroidBridge?JSON.parse(window.AndroidBridge.load()):{};}catch(e){return{};}})(),
  get(k){return this.data[k]||null;},
  set(k,v){this.data[k]=v;if(window.AndroidBridge)try{window.AndroidBridge.set(k,v);}catch(e){}if(this.ok())try{window.webkit.messageHandlers.wbStore.postMessage({op:'set',k,v});}catch(e){}},
  del(k){delete this.data[k];if(window.AndroidBridge)try{window.AndroidBridge.del(k);}catch(e){}if(this.ok())try{window.webkit.messageHandlers.wbStore.postMessage({op:'del',k});}catch(e){}}};
function writeSave(kind){
  G.savedAt=Date.now();const blob=JSON.stringify({v:2,t:G.savedAt,G});const k=SLOT+'_'+kind;
  try{localStorage.setItem(SAVE_KEY+k,blob);}catch(e){}
  NStore.set(SAVE_KEY+k,blob);
  if(dbRef){const ref=dbRef.db.doc(docPath(SLOT,kind));dbChain[k]=(dbChain[k]||Promise.resolve()).then(()=>ref.set({blob,t:G.savedAt})).catch(()=>{});}
  saveIcon=70;
}
function autosave(){if(G&&G.opts.autosave&&G.party.length)writeSave('auto');}
async function readSlot(slot){
  const out={};
  for(const kind of ['manual','auto']){let best=null;
    try{const s=localStorage.getItem(SAVE_KEY+slot+'_'+kind);if(s)best=JSON.parse(s);}catch(e){}
    try{const n=NStore.get(SAVE_KEY+slot+'_'+kind);if(n){const o=JSON.parse(n);if(!best||o.t>best.t)best=o;}}catch(e){}
    if(dbRef){try{const snap=await Promise.race([dbRef.db.doc(docPath(slot,kind)).get(),new Promise(r=>setTimeout(()=>r(null),4000))]);
      if(snap&&snap.exists){const d=snap.data();if(d&&d.blob){const o=JSON.parse(d.blob);if(!best||o.t>best.t)best=o;}}}catch(e){}}
    if(best&&best.G&&!best.deleted)out[kind]=best;}
  return out;
}
async function readAllSlots(){const all=[];for(let i=1;i<=NSLOTS;i++)all.push(await readSlot(i));return all;}
async function deleteSlot(slot){for(const kind of ['manual','auto']){try{localStorage.removeItem(SAVE_KEY+slot+'_'+kind);}catch(e){}NStore.del(SAVE_KEY+slot+'_'+kind);
  if(dbRef){try{await dbRef.db.doc(docPath(slot,kind)).delete();}catch(e){}}}}
function loadState(data){G=data.G;if(!G.friends)G.friends={riv:{name:'Rowan',g:'m'},pal:{name:'Wren',g:'f'}};applyFriendLooks();['champs','locked','hof','visited','keys','confiscated'].forEach(k=>{if(!G[k])G[k]=[];});if(G.repel==null)G.repel=0;G.opts=Object.assign({autosave:true,textFast:false,sound:true},G.opts||{});G.party.forEach(calcStats);G.box.forEach(calcStats);}
function fmtTime(fr){const m=Math.floor(fr/3600);return`${Math.floor(m/60)}:${String(m%60).padStart(2,'0')}`;}

// ===================== WORLD =====================
let MAP=null,MAPID='',npcs=[],mapLabel=null,pendingEnter=false;
const player={x:0,y:0,dir:'down',moving:false,prog:0,tx:0,ty:0,step:0,run:false,turnT:0,wasMoving:false,bump:0};
function prepMap(id){const m=MAPS[id];if(!m._w){const w=Math.max(...m.rows.map(r=>r.length));m.rows=m.rows.map(r=>r.padEnd(w,m.indoor?'%':'T'));m._w=w;m._h=m.rows.length;}return m;}
function tileAt(x,y){if(!MAP||x<0||y<0||x>=MAP._w||y>=MAP._h)return null;return MAP.cur?MAP.cur[y][x]:MAP.rows[y][x];}
// ----- follower: the first healthy Wyldkin in the party walks behind the player -----
const fol={x:0,y:0,px:0,py:0,dir:'down',hide:true};const FOLIMG={};
function folOn(){return G&&G.opts&&G.opts.follow!==false&&!(MAP&&MAP.noFollow);}
function folLead(){return G&&G.party.find(m=>m.hp>0);}
function folStep(){if(fol.hide){fol.x=player.x;fol.y=player.y;fol.hide=false;}fol.px=fol.x;fol.py=fol.y;fol.x=player.x;fol.y=player.y;
  const dx=fol.x-fol.px,dy=fol.y-fol.py;if(dx||dy)fol.dir=dx>0?'right':dx<0?'left':dy>0?'down':'up';}
function folImg(m){const sid=m.sid,key=sid+(monIsPink(m)?'p':'');if(FOLIMG[key])return FOLIMG[key];const sp=monSpr(m),mk=(src,flip)=>{const k=document.createElement('canvas');k.width=k.height=28;const g=k.getContext('2d');g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';if(flip){g.translate(28,0);g.scale(-1,1);}g.drawImage(src,0,0,SPRX,SPRX,0,0,28,28);return k;};
  return FOLIMG[key]={down:mk(sp.front),left:mk(sp.front),right:mk(sp.front,1),up:mk(sp.back),float:sp.float};}
function folVisible(){return folOn()&&folLead()&&!fol.hide&&!(fol.x===player.x&&fol.y===player.y&&!player.moving);}
async function followerTalk(){const m=folLead();const n=monName(m);const r=m.hp/m.stats[0];
  const L=r<.35?[`${n} looks tired. A rest would help.`,`${n} is hanging in there, but it's hurting.`]:m.status?[`${n} doesn't feel well...`]:[`${n} is happy to be walking with you!`,`${n} looks around excitedly.`,`${n} nuzzles your hand.`,`${n} is full of energy!`,`${n} sniffs the air curiously.`,`${n} stays close to your side.`];
  if(G.party[0]!==m)L.push(`${n} is leading the team today.`);
  if(isSmashed(G.name)&&isDog(m)){L.length=0;L.push(`You scratch behind ${n}\'s ears. "Best. Dog. Ever. Don\'t tell the others."`,`${n} wags so hard it nearly falls over. You pretend you\'re not grinning.`,`You slip ${n} a snack when nobody\'s looking. Good dog.`);}
  else if(isSmashed(G.name)&&SPECIES[m.sid].types.includes('Fire')){L.push(`${n}\'s flames flicker happily. You nod. "Yeah. Good fire."`);}
  if(isBunny(G.name)){L.length=0;L.push(r<.35?`You scoop ${n} into a gentle hug. "Shh, Mama's got you. No doctors. We'll rest at home."`:`${n} snuggles into your arms. "Who's my sweet baby? You are!"`,`You fix ${n}'s fur and give it a little kiss on the head.`,`${n} is glowing pink with happiness.`);}await say(L[Math.floor(Math.random()*L.length)]);}
function loadMap(id,x,y,dir){
  const prev=MAPID;MAP=prepMap(id);MAPID=id;applyMods();GROUND=MAP.ground||(MAP.indoor?'_':'.');pendingEnter=prev!==id;
  if(MAP.town&&!MAP.indoor){G.visited=G.visited||[];if(!G.visited.includes(id))G.visited.push(id);}
  npcs=(MAP.npcs||[]).filter(n=>(!n.cond||n.cond())&&!(n.item&&G.flags['item_'+n.id])).map(n=>Object.assign({},n,{ox:n.x,oy:n.y,moving:false,prog:0,excl:0}));
  player.x=x;player.y=y;player.tx=x;player.ty=y;player.moving=false;player.prog=0;if(dir)player.dir=dir;
  fol.x=fol.px=x;fol.y=fol.py=y;fol.hide=true;
  G.map=id;G.x=x;G.y=y;G.dir=player.dir;
  if(prev!==id&&(!MAP.indoor||!MAPS[prev]||!MAPS[prev].indoor))mapLabel={t:150,text:friendText(MAP.name)};
}
function refreshNPCs(){if(!MAP)return;npcs=npcs.filter(n=>(!n.cond||n.cond())&&!(n.item&&G.flags['item_'+n.id]));}
function npcAt(x,y){return npcs.find(n=>(n.x===x&&n.y===y)||(n.moving&&n.tx===x&&n.ty===y));}
function solidAt(x,y){const c=tileAt(x,y);return c===null||SOLID.has(c);}
// Walk an NPC up to the player (never wanders off: picks a direction toward the player each step and stops if blocked).
async function npcApproach(n){for(let k=0;k<30&&Math.abs(n.x-player.x)+Math.abs(n.y-player.y)>1;k++){const dx=player.x-n.x,dy=player.y-n.y;
  const opts=(Math.abs(dx)>=Math.abs(dy)?[[dx,'x'],[dy,'y']]:[[dy,'y'],[dx,'x']]).filter(o=>o[0]!==0).map(([v,a])=>a==='x'?(v>0?'right':'left'):(v>0?'down':'up'));
  const d=opts.find(d=>{const[ddx,ddy]=DIRS[d];const tx=n.x+ddx,ty=n.y+ddy;return!solidAt(tx,ty)&&!npcAt(tx,ty)&&!(tx===player.x&&ty===player.y)&&!(fol&&!fol.hide&&tx===fol.x&&ty===fol.y);});
  if(!d)break;await npcStep(n,d);}
  const dx=player.x-n.x,dy=player.y-n.y;n.dir=Math.abs(dx)>=Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up');}
function npcStep(n,d){return new Promise(r=>{const[dx,dy]=DIRS[d];n.dir=d;n.tx=n.x+dx;n.ty=n.y+dy;n.moving=true;n.prog=0;n.done=r;});}
function playerStep(d){return new Promise(r=>{const[dx,dy]=DIRS[d];player.dir=d;const nx=player.x+dx,ny=player.y+dy;if(solidAt(nx,ny)){r();return;}folStep();player.tx=nx;player.ty=ny;player.moving=true;player.prog=0;player.step++;player.scripted=r;});}
async function warpTo(id,x,y,dir){await fadeTo(1,10);loadMap(id,x,y,dir);await fadeTo(0,10);autosave();}

function worldUpdate(p){
  // NPC movement
  npcs.forEach(n=>{if(n.moving){n.prog++;if(n.prog>=16){n.x=n.tx;n.y=n.ty;n.moving=false;n.prog=0;n.done&&n.done();n.done=null;}}
    else if(n.wander&&!lock&&!ui.length&&Math.random()<.006){const ds=Object.keys(DIRS);const d=ds[Math.floor(Math.random()*4)];const[dx,dy]=DIRS[d];const nx=n.x+dx,ny=n.y+dy;n.dir=d;
      if(Math.abs(nx-n.ox)<=2&&Math.abs(ny-n.oy)<=2&&!solidAt(nx,ny)&&!npcAt(nx,ny)&&!(player.x===nx&&player.y===ny)&&!(player.tx===nx&&player.ty===ny)&&!['D','"','r'].includes(tileAt(nx,ny)))npcStep(n,d);}});
  if(player.moving){
    player.prog+=player.run?2:1;
    if(player.prog>=16){player.moving=false;player.prog=0;player.x=player.tx;player.y=player.ty;G.x=player.x;G.y=player.y;G.dir=player.dir;
      if(player.scripted){const r=player.scripted;player.scripted=null;r();return;}
      if(onStep())return;
    } else return;
  }
  if(lock||ui.length)return;
  if(pendingEnter){pendingEnter=false;const oe=[].concat(MAP.onEnter||[]).find(o=>!o.cond||o.cond());if(oe){runScript(oe.run);return;}}
  if(p.has('start')){runScript(startMenu);return;}
  if(p.has('select')&&G.party.length){runScript(async()=>{writeSave('manual');SFX.ok();await say(`Quick saved to ${slotLabel()}.`);});return;}
  if(p.has('a')){interact();return;}
  let d=null;for(const k of ['up','down','left','right'])if(held[k]){d=k;break;}
  if(!d){player.wasMoving=false;player.turnT=0;return;}
  if(d!==player.dir&&!player.wasMoving){player.dir=d;player.turnT=6;return;}
  if(player.turnT>0){player.turnT--;return;}
  tryMove(d);
}
function tryMove(d){
  const[dx,dy]=DIRS[d];const nx=player.x+dx,ny=player.y+dy;player.dir=d;
  if(nx<0||ny<0||nx>=MAP._w||ny>=MAP._h){const edge=nx<0?'w':nx>=MAP._w?'e':ny<0?'n':'s';const c=MAP.conn&&MAP.conn[edge];
    if(c&&!G.party.length&&MAP.town){runScript(()=>say('You can\'t go into the wild without a Wyldkin! Visit the lab first.'));return;}
    if(c){const m=prepMap(c.to);let X,Y;if(edge==='n'){X=player.x+c.off;Y=m._h-1;}else if(edge==='s'){X=player.x+c.off;Y=0;}else if(edge==='e'){X=0;Y=player.y+c.off;}else{X=m._w-1;Y=player.y+c.off;}
      loadMap(c.to,X,Y,d);player.wasMoving=true;autosave();}
    return;}
  if(solidAt(nx,ny)||npcAt(nx,ny)){if(player.bump<=0){SFX.bump();player.bump=16;}player.wasMoving=false;return;}
  folStep();player.tx=nx;player.ty=ny;player.moving=true;player.prog=0;player.step++;player.run=!!held.b;player.wasMoving=true;
}
function onStep(){
  const ch=tileAt(player.x,player.y);
  const w=(MAP.warps||[]).find(w=>w.x===player.x&&w.y===player.y);
  if(w&&(ch==='D'||ch==='m'||ch==='{'||ch==='E'||ch==='h')){if(!G.party.length&&MAP.town&&ch!=='D'){runScript(()=>say('You can\'t go into the wild without a Wyldkin!'));return true;}runScript(()=>warpTo(w.to,w.tx,w.ty,w.dir));return true;}
  const tr=(MAP.triggers||[]).find(t=>t.x===player.x&&t.y===player.y&&(!t.cond||t.cond()));
  if(tr){runScript(tr.run);return true;}
  const tn=spotTrainer();if(tn){runScript(()=>trainerSpotted(tn));return true;}
  const ENC=MAP.encFn?MAP.encFn():MAP.enc;
  if(G.repel>0){G.repel--;if(G.repel===0){runScript(()=>say('The Repel wore off.'));return true;}}
  const grassy=ch==='"'||ch==='r'||ch==='v'||(ch==='q'&&MAP.cave);
  if(grassy&&ENC&&G.party.some(m=>m.hp>0)){const table=ch==='r'?(ENC.reeds||ENC.grass):ENC.grass;
    if(table&&table.length&&Math.random()<(ch==='q'?ENC_RATE*.6:ENC_RATE)){const mon=rollEncounter(table);const lead=G.party.find(m=>m.hp>0);if(G.repel>0&&lead&&mon.lvl<lead.lvl)return false;runScript(async()=>{await startBattle({wild:mon});});return true;}}
  return false;
}
function spotTrainer(){
  for(const n of npcs){if(!(n.trainer||n.storyRun)||!n.los||G.defeated[n.id])continue;const[dx,dy]=DIRS[n.dir];
    if(n.storyRun&&n.cond&&!n.cond())continue;
    for(let i=1;i<=n.los;i++){const x=n.x+dx*i,y=n.y+dy*i;if(x===player.x&&y===player.y)return n;if(solidAt(x,y)||npcAt(x,y))break;}}
  return null;
}
async function trainerSpotted(n){
  if(n.storyRun){await n.storyRun(n);return;}
  n.excl=50;SFX.ok();await wait(50);
  await npcApproach(n);
  player.dir=OPP[n.dir];await trainerBattle(n);
}
async function trainerBattle(n){
  if(n.partyFn)n.trainer.party=n.partyFn();
  await say(`${n.trainer.name}: ${n.trainer.intro.replace('{NAME}',G.name)}`);
  const bb=!!MAP.bb;const r=await startBattle({trainer:Object.assign({},n.trainer,{look:n.trainer.look||n.look}),story:bb});
  if(r==='lose'&&bb){await say('ByteBound Security drags you out of the building.');await warpTo('ferrowick',20,5,'down');return;}
  if(r==='win'){G.defeated[n.id]=1;
    if(n.leader){G.badges.push(n.leader);SFX.lvl();const bx={draw(c){const t=Math.min(1,(frame-bx.f0)/20);const sz=Math.round(20+28*t);box(c,120-sz/2-8,52-sz/2-8,sz+16,sz+16);c.imageSmoothingEnabled=false;c.drawImage(badgeImg(n.leader),120-sz/2,52-sz/2,sz,sz);},f0:frame,update(){}};ui.push(bx);await say(`${G.name} received the ${n.leader} Badge from ${n.trainer.name}!`);ui.splice(ui.indexOf(bx),1);await say(`${n.trainer.name}: ${n.trainer.after}`);}
    if(n.champ!=null){await championWin(n.champ);}
    autosave();}
}
function interact(){
  const[dx,dy]=DIRS[player.dir];let tx=player.x+dx,ty=player.y+dy;
  let n=npcAt(tx,ty);if(!n&&'ct'.includes(tileAt(tx,ty)||'-'))n=npcAt(tx+dx,ty+dy);
  if(n){runScript(()=>talkTo(n));return;}
  if(folVisible()&&tx===fol.x&&ty===fol.y){runScript(followerTalk);return;}
  const key=`${player.x+dx},${player.y+dy}`;const ch=tileAt(player.x+dx,player.y+dy);
  if(MAP.signs&&MAP.signs[key]){const sg=MAP.signs[key];runScript(typeof sg==='function'?sg:()=>say(sg));return;}
  if(ch==='P'){runScript(pcMenu);return;}
  if(ch==='V'){runScript(tvTalk);return;}
  if(ch==='k'){runScript(()=>say('It\'s packed with books about Wyldkin and ByteBound technology manuals.'));return;}
  if(ch==='~'&&!MAP.indoor){runScript(fishAt);return;}
}
async function talkTo(n){
  if(n.item){G.flags['item_'+n.id]=1;addItem(n.item,1);SFX.lvl();await say(`${G.name} found ${article(ITEMS[n.item].name)} ${ITEMS[n.item].name}!`);return;}
  if(!n.moving)n.dir=OPP[player.dir];
  if(n.trainer){if(G.defeated[n.id])await say(`${n.trainer.name}: ${n.trainer.after}`);else await trainerBattle(n);return;}
  if(n.storyRun){await n.storyRun(n);return;}
  if(n.run)await n.run(n);else await say(n.text);
}
const TV_LINES=['A nature show is on. Flocks of Chirpip are migrating over the valley.',
 'A news anchor: "ByteBound says last week\'s ByteNet outages were routine maintenance." The picture flickers.',
 'The screen dissolves into static. For a moment, ERROR E06 flashes across it. Then the show comes back as if nothing happened.',
 'A string of scrambled symbols scrolls across the screen. There\'s no signature. Nobody knows who keeps sending these.',
 'A stream from The Network is on. The host is a floating TV with a flickering hologram body. He\'s playing a game and answering viewers in on-screen text.',
 'An ad: "ByteBound Capture Orbs! Technology that brings people and Wyldkin closer."',
 'A quiz show is on. "Which type is immune to Ground moves?" ...Flying, obviously!'];
async function tvTalk(){const L=TV_LINES.slice();const bw=bunnyWho(),bn=bunnyName();if(staticEgg()){glitchNow(30);L.length=0;L.push('The TV switches on by itself. Static fills the screen, then a line of text: "HEY. NICE NAME." ERROR E06. The screen goes dark.','A floating TV with a flickering hologram body is streaming on The Network. He glances at the camera for a second. "...Huh. Somebody out there has my name. Bold." E06.','The screen shows nothing but static. For a moment it almost looks like a grin. ERROR E06.','Scrolling text: "I CAN ONLY TALK THROUGH THESE. SORRY ABOUT THE GLITCHES. -S" Then: E06.');if(bw)L.push('For a split second the static turns pink. A tiny heart blinks in the corner of the screen. E06.',`Scrolling text: "TELL ${bn.toUpperCase()} THE SOUP SMELLED GOOD. -S" ...How would he even know?`);}
  if(bw==='you'&&!staticEgg()){L.length=0;L.push(`${bn} presses a hand to the screen. "...Static? Are you in there? I made too much soup again. You could come over sometime." The TV just hums.`,`${bn} watches the static for a long time, hugging a pillow. "One day I'll meet you. I just know it."`,'A hospital drama is on. You change the channel immediately. Nope. Absolutely not.',...TV_LINES.slice(0,3));}
  else if(bw&&!staticEgg())L.push(`You remember ${bn} once said a boy named Static talks through TV static. She blushed for an hour after.`);if(G.flags.s3==='lost')L.push('A ByteBound ad: "Tether: a stronger network for a stronger Aldera!" The screen glitches. E06... E06...');if(G.flags.s3==='won')L.push('News: "ByteBound denies any incident at its Ferrowick Relay Station. A spokesperson called it routine maintenance."');if(G.flags.s1==='lost')L.push('A Brookvale local news segment: "ByteBound sponsors the Rest Center! Healing is now a premium service."');await say(L[Math.floor(Math.random()*L.length)]);}

// ===================== WORLD RENDER =====================
function camera(){
  let px=player.x*16,py=player.y*16;if(player.moving){const[dx,dy]=DIRS[player.dir];px+=dx*player.prog;py+=dy*player.prog;}
  const mw=MAP._w*16,mh=MAP._h*16;let cx=px+8-W/2,cy=py+8-H/2;
  cx=mw<=W?(mw-W)/2:Math.max(0,Math.min(mw-W,cx));cy=mh<=H?(mh-H)/2:Math.max(0,Math.min(mh-H,cy));
  return[Math.round(cx),Math.round(cy),px,py];
}
function tileImg(ch,x,y){
  return getTile(ch,(dx,dy)=>{const t=tileAt(x+dx,y+dy);return t===null?ch:t;},x,y,Math.floor(frame/32),!!MAP.indoor);
}
function drawDayNight(c,cx,cy,x0,y0){if(!outdoorMap())return;const ph=dayPhase();if(ph==='day')return;
  if(ph==='morn'){c.fillStyle='rgba(255,180,110,.14)';c.fillRect(0,0,W,H);return;}
  c.save();c.globalCompositeOperation='multiply';c.fillStyle='#5462a8';c.fillRect(0,0,W,H);c.restore();
  c.save();c.globalCompositeOperation='lighter';
  const glow=(gx,gy,r,a,col)=>{const g=c.createRadialGradient(gx,gy,0,gx,gy,r);g.addColorStop(0,`rgba(${col},${a})`);g.addColorStop(1,`rgba(${col},0)`);c.fillStyle=g;c.fillRect(gx-r,gy-r,r*2,r*2);};
  for(let y=y0;y<=y0+Math.ceil(H/16)+1;y++)for(let x=x0;x<=x0+15;x++){const ch=tileAt(x,y);
    if(ch==='w'||ch===']')glow(x*16-cx+8,y*16-cy+8,16,.5,'255,200,110');else if(ch==='D'||ch==='{')glow(x*16-cx+8,y*16-cy+12,18,.38,'255,190,100');}
  const[,,ppx,ppy]=camera();glow(ppx-cx+8,ppy-cy+4,40,.16,'200,210,255');
  c.restore();}
function drawWorld(c){
  c.fillStyle='#101010';c.fillRect(0,0,W,H);
  const[cx,cy,ppx,ppy]=camera();
  const x0=Math.floor(cx/16),y0=Math.floor(cy/16);
  for(let y=y0;y<=y0+Math.ceil(H/16)+1;y++)for(let x=x0;x<=x0+15;x++){const ch=tileAt(x,y);if(ch===null)continue;c.drawImage(tileImg(ch,x,y),x*16-cx,y*16-cy);}
  const ents=[];
  npcs.forEach(n=>{let nx=n.x*16,ny=n.y*16;if(n.moving){const[dx,dy]=DIRS[n.dir];nx+=dx*n.prog;ny+=dy*n.prog;}ents.push({y:ny,draw:()=>{
    if(n.item){c.drawImage(ORB_IMG,nx-cx,ny-cy);return;}
    if(n.legend){const b=Math.sin(frame/12)*2;c.globalAlpha=.25;c.fillStyle='#000';c.beginPath();c.ellipse(nx-cx+8,ny-cy+14,10,3,0,0,7);c.fill();c.globalAlpha=1;c.drawImage(spriteOf(n.legend.sid).front,0,0,SPRX,SPRX,nx-cx-8,ny-cy-18+b,32,32);return;}
    const spr=charSprite(n.look)[n.dir];const f=n.moving?(n.prog<8?1:2)*((n.x+n.y)%2?1:1):0;c.drawImage(spr[n.moving?(n.prog<8?1:2):0],nx-cx,ny-cy-6);
    if(n.excl>0){n.excl--;box(c,nx-cx+3,ny-cy-20,11,12,'std');text(c,'!',nx-cx+7,ny-cy-18,'#e04040',9,false);}}});});
  if(folVisible()){const t=player.moving?player.prog/16:1;const fx=(fol.px+(fol.x-fol.px)*t)*16,fy=(fol.py+(fol.y-fol.py)*t)*16;const im=folImg(folLead());
    ents.push({y:fy-0.5,draw:()=>{const hop=player.moving?-Math.abs(Math.sin(t*Math.PI))*2:(im.float?Math.sin(frame/14)*1.5:0);
      c.globalAlpha=.25;c.fillStyle='#000';c.beginPath();c.ellipse(fx-cx+8,fy-cy+14,7,2.5,0,0,7);c.fill();c.globalAlpha=1;
      c.drawImage(im[fol.dir],Math.round(fx-cx-6),Math.round(fy-cy-13+hop+(im.float?-3:0)));}});}
  ents.push({y:ppy,draw:()=>{const spr=charSprite(LOOK.player)[player.dir];let f=0;if(player.moving)f=player.prog>=4&&player.prog<12?(player.step%2?1:2):0;c.drawImage(spr[f],ppx-cx,ppy-cy-6);
    const under=tileAt(player.moving&&player.prog>8?player.tx:player.x,player.moving&&player.prog>8?player.ty:player.y);
    if(under==='"'||under==='r')c.drawImage(getTile(under,()=>under,0,0,0,false),0,10,16,6,ppx-cx,ppy-cy+10,16,6);}});
  ents.sort((a,b)=>a.y-b.y).forEach(e=>e.draw());
  drawDayNight(c,cx,cy,x0,y0);
  if(MAP.dark){const d=typeof MAP.dark==='function'?MAP.dark():.22;c.fillStyle=`rgba(10,30,20,${d})`;c.fillRect(0,0,W,H);}
  if(mapLabel&&mapLabel.t>0){mapLabel.t--;const yy=mapLabel.t>130?-(mapLabel.t-130)*1.5:mapLabel.t<20?-(20-mapLabel.t)*1.5:0;box(c,4,4+yy,Math.max(90,mapLabel.text.length*6+20),20,'std');text(c,mapLabel.text,12,9+yy,'#404040',9);}
  if(player.bump>0)player.bump--;
}

// ===================== MENUS =====================
async function startMenu(){
  SFX.ok();
  let sel=0;
  while(true){
    const items=[];if(G.flags.starter)items.push('CODEX');if(G.party.length)items.push('TEAM');items.push('BAG');if(travelTargets().length>1&&!MAP.indoor)items.push('TRAVEL');items.push(G.name.toUpperCase());if(nuzOn())items.push('MEMORIAL');items.push('SAVE','OPTIONS');if(window.WB_HUB)items.push('GAMES');items.push('EXIT');
    const r=await choose(items,{x:W-84,y:2,w:82,start:sel});if(r<0||items[r]==='EXIT')return;sel=r;const it=items[r];
    if(it==='MEMORIAL')await memorialScreen();
    if(it==='TRADE')await tradeMenu();
    if(it==='CODEX')await codexScreen();
    else if(it==='TEAM')await teamScreen('view');
    else if(it==='BAG')await bagScreen('field');
    else if(it==='SAVE'){if(await saveConfirm())return;}
    else if(it==='OPTIONS')await optionsMenu();
    else if(it==='GAMES'){if(await yesno('Save and go back to the game list?')){writeSave('manual');location.href=window.WB_HUB;await new Promise(()=>{});}}
    else if(it==='TRAVEL'){if(await travelMenu())return;}
    else await trainerCard();
  }
}
function drawCard(c){box(c,4,4,232,172);text(c,'TRAINER CARD',12,9,'#e05050',9);text(c,`${new Date().toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})} ${PHASE_NAME[dayPhase()]}`,228,10,'#605848',7,true,'right');
  text(c,`NAME: ${G.name}`,12,24);text(c,`MONEY: $${G.money}`,12,36);text(c,`CODEX: ${G.caught.length}/${G.seen.length}`,128,24);text(c,`PLAY TIME: ${fmtTime(G.time)}`,128,36);
  if((G.keys||[]).length)wrapText(c,`KEY ITEMS: ${G.keys.join(', ')}`,212,7).slice(0,2).forEach((l,i)=>text(c,l,12,50+i*8,'#605848',7));
  BADGE_ORDER.forEach((row,r)=>{const y=70+r*34;const champ=(G.champs||[]).includes(r);
    text(c,REGIONS[r].toUpperCase()+(champ?' - CHAMPION':''),12,y,champ?'#c04040':'#605848',7);
    row.forEach((n,i)=>{const x=14+i*27;if(G.badges.includes(n))c.drawImage(badgeImg(n),x,y+9);else badgeSocket(c,x,y+9);});});}
async function trainerCard(){const el=pushUI({update(p){if(p.has('a')||p.has('b')){popUI(el);done();}},draw:drawCard});let done;await new Promise(r=>done=r);}
async function saveConfirm(){
  const card=pushUI({update(){},draw:drawCard});
  const ok=await yesno('Would you like to save the game?');
  if(ok){writeSave('manual');popUI(card);await say(`${G.name} saved the game to ${slotLabel()}.`);return true;}
  popUI(card);return false;
}
async function optionsMenu(){
  let s=0;while(true){
    const items=[`AUTOSAVE: ${G.opts.autosave?'ON':'OFF'}`,`TEXT: ${G.opts.textFast?'FAST':'NORMAL'}`,`SOUND: ${G.opts.sound?'ON':'OFF'}`,`MUSIC: ${G.opts.music!==false?'ON':'OFF'}`,'EXPORT SAVE CODE',`FOLLOWER: ${G.opts.follow!==false?'ON':'OFF'}`,'BACK'];
    const r=await choose(items,{x:60,y:14,w:150,start:s});if(r<0||r===6)return;s=r;
    if(r===5){G.opts.follow=G.opts.follow===false;continue;}
    if(r===3){G.opts.music=G.opts.music===false;continue;}
    if(r===0)G.opts.autosave=!G.opts.autosave;if(r===1)G.opts.textFast=!G.opts.textFast;if(r===2){G.opts.sound=!G.opts.sound;unlockAudio();}
    if(r===4){writeSave('manual');await domPanel('export');}
  }
}
// DOM overlay panels for name entry / export / import
function domPanel(kind,opt){return new Promise(res=>{
  const ov=document.getElementById('overlay');ov.innerHTML='';ov.style.display='flex';
  const card=document.createElement('div');card.className='card';ov.appendChild(card);
  const h=document.createElement('h3');card.appendChild(h);
  const close=v=>{ov.style.display='none';ov.innerHTML='';res(v);};
  const sugRow=(sugs,onPick)=>{if(!sugs)return;const row=document.createElement('div');row.className='row';row.style.cssText='flex-wrap:wrap;gap:6px;margin:8px 0 2px';
    sugs.forEach(n=>{const b=document.createElement('button');b.type='button';b.textContent=n;b.style.cssText='padding:6px 10px;font-size:13px';b.onclick=()=>onPick(n);row.appendChild(b);});card.appendChild(row);};
  if(kind==='name'){h.textContent='What\'s your name?';const i=document.createElement('input');i.maxLength=11;i.value='Kit';i.autocomplete='off';card.appendChild(i);
    sugRow(opt&&opt.sugs,n=>{i.value=n;});
    const b=document.createElement('button');b.textContent='OK';b.style.marginTop='10px';card.appendChild(b);b.onclick=()=>close((i.value.trim()||'Kit').slice(0,11));setTimeout(()=>{i.focus();i.select();},50);
    i.addEventListener('keydown',e=>{if(e.key==='Enter')b.onclick();});}
  else if(kind==='nick'){h.textContent=`Nickname your ${opt.species}`;const i=document.createElement('input');i.maxLength=10;i.value=opt.cur||'';i.placeholder=opt.optional?'Leave blank for no nickname':'Required in Nuzlocke';i.autocomplete='off';card.appendChild(i);
    const row=document.createElement('div');row.className='row';row.style.marginTop='10px';card.appendChild(row);
    const b=document.createElement('button');b.textContent='OK';row.appendChild(b);b.onclick=()=>{const v=i.value.trim();if(!v&&!opt.optional){i.style.outline='2px solid #e04a5a';return;}close(v.slice(0,10));};
    if(opt.optional){const cb=document.createElement('button');cb.textContent='Cancel';row.appendChild(cb);cb.onclick=()=>close(null);}
    setTimeout(()=>i.focus(),50);i.addEventListener('keydown',e=>{if(e.key==='Enter')b.onclick();});}
  else if(kind==='friend'){h.textContent=opt.title;const i=document.createElement('input');i.maxLength=11;i.value=opt.def;i.autocomplete='off';card.appendChild(i);
    sugRow(opt.sugs,n=>{i.value=n;});
    const row=document.createElement('div');row.className='row';row.style.marginTop='8px';let gv=opt.g;const bs=[['m','Boy'],['f','Girl']].map(([v,t])=>{const b=document.createElement('button');b.textContent=t;b.type='button';b.onclick=()=>{gv=v;paint();};row.appendChild(b);return[v,b];});
    const paint=()=>bs.forEach(([v,b])=>{b.style.opacity=v===gv?'1':'.4';b.style.outline=v===gv?'2px solid #404858':'none';});paint();card.appendChild(row);
    const b=document.createElement('button');b.textContent='OK';b.style.marginTop='10px';card.appendChild(b);b.onclick=()=>close({name:(i.value.trim()||opt.def).slice(0,11),g:gv});
    i.addEventListener('keydown',e=>{if(e.key==='Enter')b.onclick();});}
  else if(kind==='export'){h.textContent='Save code (back this up somewhere safe)';const t=document.createElement('textarea');t.readOnly=true;t.value=btoa(unescape(encodeURIComponent(JSON.stringify({v:1,t:Date.now(),G}))));card.appendChild(t);
    const row=document.createElement('div');row.className='row';card.appendChild(row);
    const cp=document.createElement('button');cp.textContent='Copy';row.appendChild(cp);cp.onclick=()=>{navigator.clipboard.writeText(t.value).then(()=>cp.textContent='Copied!',()=>{t.select();cp.textContent='Select + copy manually';});};
    const b=document.createElement('button');b.textContent='Done';row.appendChild(b);b.onclick=()=>close();}
  else if(kind==='import'){h.textContent='Paste a save code';const t=document.createElement('textarea');card.appendChild(t);const msg=document.createElement('p');card.appendChild(msg);
    const row=document.createElement('div');row.className='row';card.appendChild(row);
    const b=document.createElement('button');b.textContent='Load';row.appendChild(b);const c2=document.createElement('button');c2.textContent='Cancel';row.appendChild(c2);c2.onclick=()=>close(null);
    b.onclick=()=>{try{const o=JSON.parse(decodeURIComponent(escape(atob(t.value.trim()))));if(!o.G||!o.G.party)throw 0;close(o);}catch(e){msg.textContent='That code didn\'t work. Check that you copied all of it.';}};}
});}

// ----- team screen -----
function drawMonIcon(c,sid,x,y,sz=24){c.drawImage(spriteOf(sid).front,0,0,SPRX,SPRX,x,y,sz,sz);}
function teamScreen(mode,opts={}){
  return new Promise(res=>{
    const list=G.party;const el={full:1,bgc:'#4878a8',sel:mode==='force'?Math.max(0,list.findIndex(m=>m.hp>0)):0,sub:null,swap:-1,msg:opts.msg||(mode==='view'?'Choose a Wyldkin.':'Choose a Wyldkin.'),
      update(p){
        const n=list.length+(mode==='force'?0:1);
        if(dirP(p,'up')){this.sel=(this.sel+n-1)%n;SFX.sel();}if(dirP(p,'down')){this.sel=(this.sel+1)%n;SFX.sel();}
        if(p.has('b')&&mode!=='force'){SFX.sel();if(this.swap>=0){this.swap=-1;return;}popUI(this);res(-1);return;}
        if(p.has('a')){SFX.ok();if(this.sel>=list.length){popUI(this);res(-1);return;}
          if(this.swap>=0){const a=this.swap,b=this.sel;[list[a],list[b]]=[list[b],list[a]];this.swap=-1;return;}
          const idx=this.sel;
          if(mode==='target'){popUI(this);res(idx);return;}
          runSub(this,idx);}
      },
      draw(c){c.fillStyle='#4878a8';c.fillRect(0,0,W,H);c.fillStyle='#5888b8';for(let i=0;i<W;i+=16)c.fillRect(i,0,8,H);
        list.forEach((m,i)=>{const y=3+i*21,on=i===this.sel;box(c,4,y,232,20,on?'dark':'std');const tc=on?'#ffffff':'#404040';
          c.drawImage(monSpr(m).front,0,0,SPRX,SPRX,7,y-2,22,22);text(c,monName(m),32,y+3,tc,9);text(c,`Lv${m.lvl}`,98,y+4,tc,8);drawGender(c,89,y+5,monGender(m));
          hpBar(c,124,y+8,64,m.hp,m.stats[0]);text(c,`${m.hp}/${m.stats[0]}`,230,y+5,tc,7,true,'right');
          if(m.hp<=0){c.fillStyle='#c84040';c.fillRect(124,y+2,24,7);text(c,'FNT',136,y+2,'#fff',6,false,'center');}
          else if(m.status){c.fillStyle=STATUS_COL[m.status];c.fillRect(124,y+2,24,7);text(c,STATUS_TAG[m.status],136,y+2,'#fff',6,false,'center');}
          if(this.swap===i)text(c,'⇅',222,y+3,'#f0d050',8);});
        if(mode!=='force'){const y=3+list.length*21,on=this.sel===list.length;box(c,170,y,66,16,on?'dark':'std');text(c,'CANCEL',203,y+4,on?'#fff':'#404040',8,true,'center');}
        box(c,2,140,166,18);text(c,this.swap>=0?'Move to where?':this.msg,10,144,'#404040',8);}};
    async function runSub(el,idx){
      const m=list[idx];let items;
      if(mode==='view')items=['SUMMARY','SWITCH','NICKNAME','CANCEL'];else if(mode==='battle'||mode==='force')items=['SHIFT','SUMMARY','CANCEL'];else items=['SELECT','SUMMARY','CANCEL'];
      if(mode==='force')items=['SHIFT','SUMMARY'];
      const r=await choose(items,{x:170,y:MY+110-items.length*14,w:66,cancel:mode!=='force'});
      const it=items[r];
      if(it==='NICKNAME'){const n=await domPanel('nick',{species:SPECIES[m.sid].name,optional:!nuzOn(),cur:m.nick||''});if(n!==null){m.nick=n||null;el.msg=`${monName(m)} it is!`;}}
      else if(it==='SUMMARY')await summaryScreen(idx);
      else if(it==='SWITCH'){el.swap=idx;}
      else if(it==='SHIFT'||it==='SELECT'){popUI(el);res(idx);}
    }
    pushUI(el);
  });
}
function summaryScreen(start){
  return new Promise(res=>{const el={full:1,bgc:'#e8e0c8',i:start,update(p){if(p.has('b')||p.has('a')){popUI(this);res();}if(dirP(p,'up'))this.i=(this.i+G.party.length-1)%G.party.length;if(dirP(p,'down'))this.i=(this.i+1)%G.party.length;},
    draw(c){const m=G.party[this.i],sp=SPECIES[m.sid];c.fillStyle='#e8e0c8';c.fillRect(0,0,W,H);c.fillStyle='#c84848';c.fillRect(0,0,W,16);
      text(c,'WYLDKIN INFO',8,3,'#fff',9);text(c,'▲▼ switch  B: back',232,4,'#fff',7,true,'right');
      box(c,4,20,84,84,'info');c.drawImage(monSpr(m).front,14,28,64,64);
      text(c,`No.${String(sp.num).padStart(3,'0')}`,8,108,'#404040',8);text(c,monName(m),8,118,'#404040',10);text(c,`Lv ${m.lvl}`,8,131,'#404040',9);drawGender(c,44,132,monGender(m));
      sp.types.forEach((t,k)=>typeTag(c,t,8+k*33,144));
      const lab=['HP','ATTACK','DEFENSE','SP.ATK','SP.DEF','SPEED'];box(c,92,20,144,62,'info');
      lab.forEach((l,k)=>{text(c,l,98,23+k*8.5,'#605848',7);text(c,k===0?`${m.hp}/${m.stats[0]}`:`${m.stats[k]}`,230,23+k*8.5,'#404040',7,true,'right');});
      const nx=m.lvl<100?expFor(sp,m.lvl+1)-m.exp:0;text(c,`NEXT LV: ${nx} EXP`,98,75,'#908878',6);
      box(c,92,84,144,74,'info');m.moves.forEach((s,k)=>{const mv=MOVES[s.id];typeTag(c,mv.type,96,88+k*17);text(c,mv.name,130,88+k*17,'#404040',8);
        text(c,`PP ${s.pp}/${mv.pp}`,232,96+k*17,'#605848',7,true,'right');text(c,mv.pow?`PWR ${mv.pow}`:'STATUS',130,96+k*17,'#908878',6);});
      if(m.status){c.fillStyle=STATUS_COL[m.status];c.fillRect(60,131,26,9);text(c,STATUS_TAG[m.status],73,132,'#fff',7,false,'center');}
    }};pushUI(el);});
}
// ----- bag -----
function bagItems(filter){return ITEM_ORDER.filter(k=>(G.bag[k]||0)>0&&(!filter||filter(ITEMS[k])));}
function applyItem(k,m){
  const it=ITEMS[k];
  if(it.kind==='heal'){if(m.hp<=0||m.hp>=m.stats[0])return null;const h=Math.min(it.amt,m.stats[0]-m.hp);m.hp+=h;return`${monName(m)}'s HP was restored by ${h} point(s).`;}
  if(it.kind==='cure'){if(!m.status||m.hp<=0)return null;m.status=null;m.slp=0;return`${monName(m)} is cured!`;}
  if(it.kind==='revive'){if(nuzOn())return null;if(m.hp>0)return null;m.hp=Math.floor(m.stats[0]/2);return`${monName(m)} was revived!`;}
  return null;
}
async function bagScreen(ctxMode){
  let sel=0;
  while(true){
    const keys=bagItems();
    const r=await listMenu({title:'BAG',titleRight:()=>`$${G.money}`,items:keys.map(k=>({label:ITEMS[k].name,right:'x'+G.bag[k]})),rows:7,start:Math.min(sel,Math.max(0,keys.length-1)),empty:'Your bag is empty.',
      onDraw:(c,s)=>{const k=keys[s];box(c,0,124,W,36);if(k){c.drawImage(k.includes('orb')?ORB_IMG:ORB_IMG,6,134);wrapText(c,ITEMS[k].desc,200).forEach((l,i)=>text(c,l,28,130+i*12));}}});
    if(r<0)return null;sel=r;const k=keys[r],it=ITEMS[k];
    if(ctxMode==='battle')return k;
    if(it.kind==='ball'){await say('You can\'t use that here. Throw it during a wild battle!');continue;}
    if(it.kind==='repel'){if(G.repel>0){await say('A Repel is already working.');continue;}G.repel=it.steps;G.bag[k]--;SFX.heal();await say(`${G.name} used the ${it.name}. Weak wild Wyldkin will stay away.`);continue;}
    const t=await teamScreen('target',{msg:`Use ${it.name} on which?`});if(t<0)continue;
    const msg=applyItem(k,G.party[t]);if(!msg){await say(ITEMS[k].kind==='revive'&&nuzOn()?'Revives don\'t work in a Nuzlocke.':'It won\'t have any effect.');continue;}
    G.bag[k]--;SFX.heal();await say(msg);
  }
}
// ----- shop -----
async function shopMenu(stock,disc=1){const pr=k=>Math.round(ITEMS[k].price*disc);
  while(true){
    const r=await listMenu({title:'SUPPLY SHOP',titleRight:()=>`$${G.money}`,items:stock.map(k=>({label:ITEMS[k].name,right:`$${pr(k)}`})),rows:7,
      onDraw:(c,s)=>{box(c,0,124,W,36);const k=stock[s];if(k)wrapText(c,ITEMS[k].desc+`  (In bag: ${G.bag[k]||0})`,224).forEach((l,i)=>text(c,l,8,130+i*12));}});
    if(r<0){await say('Please come again!');return;}
    const k=stock[r],it=ITEMS[k];const price=pr(k);const max=Math.min(99,Math.floor(G.money/price));
    if(max<1){await say('You don\'t have enough money.');continue;}
    const q=await qtyPicker(max,price);if(q<1)continue;
    if(await yesno(`${it.name}, and you want ${q}. That will be $${q*price}. OK?`)){G.money-=q*price;addItem(k,q);SFX.ok();
      await say('Here you are! Thank you!');if(k==='orb'&&q>=10){addItem('greatorb',1);await say('You bought 10 or more, so here\'s a Great Orb as a bonus!');}}
  }
}
function qtyPicker(max,price){return new Promise(res=>{const el={q:1,update(p){if(dirP(p,'up'))this.q=this.q>=max?1:this.q+1;if(dirP(p,'down'))this.q=this.q<=1?max:this.q-1;if(dirP(p,'right'))this.q=Math.min(max,this.q+10);if(dirP(p,'left'))this.q=Math.max(1,this.q-10);
  if(p.has('a')){popUI(this);res(this.q);}if(p.has('b')){popUI(this);res(0);}},draw(c){box(c,130,80,106,32);text(c,`x${String(this.q).padStart(2,'0')}`,140,90,'#404040',10);text(c,`$${this.q*price}`,228,90,'#404040',9,true,'right');text(c,'▲▼',186,82,'#e05050',6,false);}};pushUI(el);});}
// ----- PC -----
async function pcMenu(){
  await say(`${G.name} turned on the PC. Connected to ByteNet Storage.`);
  if((G.locked||[]).length)await say(`${G.locked.length} Wyldkin are held behind the E06 border lock. They\'ll be released when you become Champion of ${REGIONS[curRegion()]}.`);
  while(true){
    const canTrade=/rest/.test(MAPID)&&G.flags.starter&&!nuzOn();
    const opts=canTrade?['WITHDRAW','DEPOSIT','TRADE','LOG OFF']:['WITHDRAW','DEPOSIT','LOG OFF'];
    let r=await choose(opts,{x:8,y:8,w:96});
    if(r<0||opts[r]==='LOG OFF')return;
    if(opts[r]==='TRADE'){await say('Connecting to the Trade Link...');await tradeMenu();continue;}
    if(r===0){if(!G.box.length){await say('There are no Wyldkin in storage.');continue;}
      const i=await listMenu({title:`STORAGE (${G.box.length})`,items:G.box.map(m=>({label:monName(m),right:`Lv${m.lvl}`})),rows:8,onDraw:(c,s)=>{const m=G.box[s];if(m){box(c,150,24,86,86,'info');c.drawImage(spriteOf(m.sid).front,161,34,64,64);}},lw:146});
      if(i<0)continue;if(G.party.length>=6){await say('Your team is full!');continue;}
      const m=G.box.splice(i,1)[0];G.party.push(m);await say(`${monName(m)} was withdrawn.`);}
    else{const i=await teamScreen('target',{msg:'Deposit which Wyldkin?'});if(i<0)continue;
      if(G.party.filter(m=>m.hp>0).length<=1&&G.party[i].hp>0){await say('That\'s your last healthy Wyldkin!');continue;}
      if(G.party.length<=1){await say('You can\'t deposit your last Wyldkin!');continue;}
      const m=G.party.splice(i,1)[0];healMon(m);G.box.push(m);await say(`${monName(m)} was sent to ByteNet Storage.`);}
  }
}
// ----- CODEX -----
function codexScreen(){
  return new Promise(res=>{
    const el={full:1,bgc:'#c83838',sel:0,top:0,detail:false,update(p){const n=SPECIES.length,rows=9;
      if(this.detail){if(p.has('b')||p.has('a'))this.detail=false;if(dirP(p,'up')){this.sel=(this.sel+n-1)%n;}if(dirP(p,'down')){this.sel=(this.sel+1)%n;}return;}
      if(dirP(p,'up')){this.sel=(this.sel+n-1)%n;SFX.sel();}if(dirP(p,'down')){this.sel=(this.sel+1)%n;SFX.sel();}
      if(dirP(p,'left')){this.sel=Math.max(0,this.sel-rows);SFX.sel();}if(dirP(p,'right')){this.sel=Math.min(n-1,this.sel+rows);SFX.sel();}
      if(this.sel<this.top)this.top=this.sel;if(this.sel>=this.top+rows)this.top=this.sel-rows+1;
      if(p.has('a')&&G.seen.includes(this.sel)){this.detail=true;SFX.ok();}if(p.has('b')){popUI(this);res();}},
      draw(c){const sp=SPECIES[this.sel],seen=G.seen.includes(sp.id),own=G.caught.includes(sp.id);
        c.fillStyle='#c83838';c.fillRect(0,0,W,H);c.fillStyle='#a02828';c.fillRect(0,0,W,16);text(c,'CODEX',8,3,'#fff',10);
        text(c,`SEEN ${G.seen.length}   OWN ${G.caught.length}   /${SPECIES.length}`,232,4,'#fff',8,true,'right');
        if(this.detail){box(c,4,20,232,136,'info');c.drawImage(spriteOf(sp.id).front,0,0,SPRX,SPRX,14,22,54,54);text(c,`No.${String(sp.num).padStart(3,'0')} ${sp.name}`,84,26,'#404040',10);
          sp.types.forEach((t,k)=>typeTag(c,t,84+k*33,40));text(c,`Native to ${REGIONS[sp.region]}`,84,54,'#605848',8);
          if(sp.evo)text(c,`Evolves at Lv ${sp.evo.lvl}`,84,65,'#605848',8);
          wrapText(c,LORE[sp.name]||sp.desc,218,8).slice(0,5).forEach((l,i)=>text(c,l,11,78+i*10,'#404040',8));
          if(own){const lab=['HP','ATK','DEF','SPA','SPD','SPE'];sp.base.forEach((b,k)=>{text(c,lab[k],12+k*37,131,'#605848',7);c.fillStyle='#d0c8a8';c.fillRect(12+k*37,140,32,4);c.fillStyle='#58a858';c.fillRect(12+k*37,140,Math.min(32,b/150*32),4);text(c,String(b),12+k*37,146,'#404040',7);});}
          else text(c,'Catch one to see its base stats.',12,136,'#908878',8);return;}
        box(c,4,20,130,136,'std');const rows=9;
        for(let i=0;i<rows;i++){const k=this.top+i;if(k>=SPECIES.length)break;const s=SPECIES[k],sn=G.seen.includes(k);
          text(c,`${String(s.num).padStart(3,'0')} ${sn?s.name:''}`,20,27+i*14,sn?'#404040':'#b0b0b0',8);if(G.caught.includes(k))c.drawImage(ORB_IMG,119,25+i*14,9,9);if(k===this.sel)text(c,'▶',10,27+i*14,'#404040',8,false);}
        box(c,138,20,98,98,'info');
        if(seen)c.drawImage(spriteOf(sp.id).front,155,30,64,64);
        box(c,138,120,98,36,'std');if(seen){text(c,sp.name,146,126,'#404040',9);sp.types.forEach((t,k)=>typeTag(c,t,146+k*33,140));}else text(c,'Not yet found',146,132,'#b0b0b0',8);
      }};pushUI(el);});
}
// Starter choice. If Smashed is your friend, he snatches the fire type the moment you reach for it.
async function chooseStarter(r){const sm=smashedFriend();const fire=fireStarter(r);const excl=[];
  while(true){const sid=await starterPicker(r,excl);if(sid<0)continue;
    if(sm&&sid===fire){const n=sm==='riv'?FR().riv.name:FR().pal.name;
      await say(`${n}: Whoa. Nope. Hands off.`);await say(`${n} snatches ${SPECIES[fire].name} right out of your hands.`);
      await say(`${n}: Fire types aren\'t for people who don\'t respect them. Honestly? You\'d get it singed in a week.`);await say(`${n} sets ${SPECIES[fire].name} back on the Professor\'s desk. "Nobody\'s taking that one. Pick something else."`);excl.push(fire);continue;}
    return sid;}}
// ----- starter picker: the three partners native to region r -----
function starterPicker(r,excl){
  r=r||0;excl=excl||[];const ids=STARTERS.slice(r*3,r*3+3);const s0=Math.max(0,ids.findIndex(s=>!excl.includes(s)&&(!G||!isSmashed(G.name)||SPECIES[s].types.includes('Fire'))));
  return new Promise(res=>{const el={full:1,bgc:'#e8e0c8',sel:s0,update(p){
    if(dirP(p,'left')){this.sel=(this.sel+2)%3;SFX.sel();}if(dirP(p,'right')){this.sel=(this.sel+1)%3;SFX.sel();}
    if(p.has('a')){if(excl.includes(ids[this.sel])){SFX.bump();return;}SFX.ok();popUI(this);const sid=ids[this.sel];const onlyFire=G&&isSmashed(G.name)&&!SPECIES[sid].types.includes('Fire');yesno(`So, you want ${SPECIES[sid].name}, the ${SPECIES[sid].types[0]} type?`,onlyFire?['NO','NO']:null).then(ok=>res(ok?sid:-1));}},
    draw(c){c.fillStyle='#e8e0c8';c.fillRect(0,0,W,H);text(c,`PARTNERS OF ${REGIONS[r].toUpperCase()}`,120,8,'#806848',8,true,'center');
      for(let k=0;k<3;k++){const x=8+k*78,y=22,on=k===this.sel;box(c,x,y,72,86,on?'dark':'info');const bob=on?Math.round(Math.sin(frame/8)*2):0;if(excl.includes(ids[k]))c.globalAlpha=.25;
        c.drawImage(spriteOf(ids[k]).front,0,0,SPRX,SPRX,x+4,y+6+bob,64,64);c.globalAlpha=1;if(excl.includes(ids[k]))text(c,'TAKEN',x+36,y+40,'#e04040',9,true,'center');typeTag(c,SPECIES[ids[k]].types[0],x+36-14,y+72);}
      const sp=SPECIES[ids[this.sel]];box(c,2,116,236,42);text(c,sp.name,12,122,'#404040',10);typeTag(c,sp.types[0],120,123);
      wrapText(c,(LORE[sp.name]||'').split('. ')[0]+'.',214,7).slice(0,2).forEach((l,i)=>text(c,l,12,136+i*9,'#605848',7));}};
    pushUI(el);});
}

function travelTargets(){const r=curRegion();return(G.visited||[]).filter(id=>MAPS[id]&&MAPS[id].region===r&&MAPS[id].restDoor);}
async function travelMenu(){const t=travelTargets();const r=await listMenu({title:'TRAVEL',items:t.map(id=>({label:MAPS[id].name})),rows:9,lw:150,onDraw:(c)=>{box(c,154,24,82,60,'info');wrapText(c,'Fly to any town you\'ve visited in this region.',72,7).forEach((l,i)=>text(c,l,160,30+i*10,'#605848',7));}});
  if(r<0)return false;const id=t[r];const d=MAPS[id].restDoor;await fadeTo(1,15);loadMap(id,d[0],d[1],'down');await fadeTo(0,15);autosave();return true;}
// ===================== TITLE / INTRO =====================
let titleMon=0;
function drawTitleBg(c){const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#283878');g.addColorStop(1,'#78a8e0');c.fillStyle=g;c.fillRect(0,0,W,H);c.fillStyle='#58a848';c.fillRect(0,124+MY,W,H);}
function drawTitle(c){
  for(let i=0;i<30;i++){const x=(i*53+frame*.2)%W,y=(i*29)%90;c.fillStyle='rgba(255,255,255,.5)';c.fillRect(x,y,1,1);}
  c.fillStyle='#489838';c.fillRect(0,124,W,3);
  const sid=STARTERS.concat(SPECIES.filter(s=>s.rar==='L').map(s=>s.id))[Math.floor(frame/150)%12];
  const bob=Math.sin(frame/20)*2;c.drawImage(spriteOf(sid).front,88,64+bob,64,64);
  font(c,26,true);c.textAlign='center';c.fillStyle='#202848';c.fillText('WYLDBOUND',122,20);c.fillStyle='#f8d048';c.fillText('WYLDBOUND',120,18);c.textAlign='left';
  text(c,'Three regions. One journey.',120,48,'#e8f0ff',8,true,'center');
  if(!ui.length&&Math.floor(frame/30)%2)text(c,'PRESS A',120,140,'#ffffff',9,true,'center');
}
async function deleteFilesMenu(){
  while(true){const all=[];for(let i=1;i<=NSLOTS*2;i++)all.push(await readSlot(i));
    const items=all.map((sv,i)=>{const n=newest(sv),lab=i<NSLOTS?`FILE ${i+1}`:`NUZ FILE ${i+1-NSLOTS}`;return n?`${lab}  ${n.G.name}`:`${lab}  - empty -`;});items.push('BACK');
    const r=await choose(items,{x:30,y:MY+4,w:180});if(r<0||r===NSLOTS*2)return;
    if(!newest(all[r])){await say('That file is already empty.');continue;}
    const lab=r<NSLOTS?`FILE ${r+1}`:`NUZLOCKE FILE ${r+1-NSLOTS}`;
    if(await yesno(`Delete ${lab} (${newest(all[r]).G.name})? This can't be undone.`)){await deleteSlot(r+1);SFX.ok();await say(`${lab} was deleted.`);}}}
function newest(sv){if(!sv)return null;const a=sv.manual,b=sv.auto;return a&&b?(a.t>=b.t?a:b):(a||b||null);}
async function titleFlow(){
  scene='title';await fadeTo(0,20);await waitKey();
  while(true){
    const topI=['NORMAL FILES','NUZLOCKE FILES','LOAD SAVE CODE','DELETE FILES'];if(window.WB_HUB)topI.push('BACK TO GAMES');const top=await choose(topI,{x:50,y:MY+64-(window.WB_HUB?6:0),w:140,cancel:false});if(top===4){location.href=window.WB_HUB;await new Promise(()=>{});}
    if(top===3){await deleteFilesMenu();continue;}
    if(top===2){const o=await domPanel('import');if(!o)continue;const base=o.G&&o.G.nuz?NSLOTS:0;const all=[];for(let i=1;i<=NSLOTS;i++)all.push(await readSlot(base+i));
      const t=await choose(all.map((sv,i)=>`${base?'NUZLOCKE ':''}FILE ${i+1}`+(newest(sv)?' (overwrite)':'')),{x:40,y:MY+30,w:170});if(t<0)continue;SLOT=base+t+1;loadState(o);writeSave('manual');break;}
    const base=top===1?NSLOTS:0,nuzFiles=top===1;const slots=[];for(let i=1;i<=NSLOTS;i++)slots.push(await readSlot(base+i));
    const items=slots.map((sv,i)=>{const n=newest(sv);return n?`FILE ${i+1}  ${n.G.name}${n.G.nuz&&n.G.nuz.over?'  (RIP)':''}`:`FILE ${i+1}  - empty -`;});items.push('BACK');
    const r=await choose(items,{x:20,y:MY+60,w:200,onDraw:(c,s)=>{box(c,64,MY+44,112,15,nuzFiles?'dark':'std');text(c,nuzFiles?'NUZLOCKE FILES':'NORMAL FILES',120,MY+48,nuzFiles?'#ff6a7a':'#404040',8,false,'center');const sv=slots[s];const n=newest(sv);if(n){const g=n.G,y=MY+2;box(c,20,y,200,44);text(c,`${g.name}   Badges: ${g.badges.length}   Codex: ${g.caught.length}/${SPECIES.length}`,28,y+6,'#404040',8);text(c,`Time: ${fmtTime(g.time)}   ${MAPS[g.map]?friendText(MAPS[g.map].name):''}${g.nuz?'   Fallen: '+g.nuz.grave.length:''}`,28,y+18,'#404040',7);
      text(c,`Saved: ${sv.manual?new Date(sv.manual.t).toLocaleString():(sv.auto?new Date(sv.auto.t).toLocaleString():'—')}`,28,y+30,'#606060',7);}}});
    if(r<0||r===NSLOTS)continue;
    const sv=slots[r];SLOT=base+r+1;
    if(!newest(sv)){await newGameFlow(nuzFiles);return;}
    const opts=[];const ended=newest(sv).G.nuz&&newest(sv).G.nuz.over;if(ended)opts.push(['MEMORIAL','mem']);else{if(sv.manual)opts.push(['CONTINUE','manual']);if(sv.auto)opts.push(['CONTINUE (AUTOSAVE)','auto']);}opts.push(['NEW GAME','new'],['DELETE FILE','del'],['BACK','back']);
    const k=await choose(opts.map(o=>o[0]),{x:60,y:MY+40,w:150});if(k<0)continue;const kind=opts[k][1];
    if(kind==='back')continue;
    if(kind==='mem'){const keep=G;G=newest(sv).G;await memorialScreen();G=keep;continue;}
    if(kind==='del'){if(await yesno(`Delete ${slotLabel()}? This can't be undone.`)){await deleteSlot(SLOT);}continue;}
    if(kind==='new'){if(!(await yesno(`Start over in ${slotLabel()}? Its saves will be replaced when you next save.`)))continue;await newGameFlow(nuzFiles);return;}
    loadState(sv[kind]);break;
  }
  await fadeTo(1,15);scene='world';if(!MAPS[G.map]){G.map=G.lastHeal.map;G.x=G.lastHeal.x;G.y=G.lastHeal.y;}loadMap(G.map,G.x,G.y,G.dir);if(solidAt(player.x,player.y)){const h=G.lastHeal;loadMap(h.map,h.x,h.y,'down');}await fadeTo(0,15);
}
let introSpr=null;
function drawIntro(c){if(introSpr){const sc=H-58>=140?2:1,w=64*sc+8;c.save();c.translate(0,-MY);drawPortraitBox(c,introSpr,!!window.TALKING,Math.floor((W-w)/2),Math.max(4,Math.floor((H-46-w)/2)),sc);c.restore();}}
async function newGameFlow(nuz){
  await fadeTo(1,15);scene='intro';introSpr=LOOK.prof;await fadeTo(0,15);
  await say('Hello there! Welcome to the world of Wyldkin. My name is Hazel, but people call me the Wyldkin Professor.');
  await say('This world is full of Wyldkin, from the valleys of Aldera to the shores of Coralmere and the peaks of Frostfell.');
  await say('Some people keep them as pets, others battle with them. Lately, ByteBound has even linked them to its ByteNet.');
  await say('And me? I study them. Now, tell me about yourself.');
  if(nuz)await nuzRulesIntro();
  const eggOrder=['Static','BunnyRX','SmashedAtom'].sort(()=>Math.random()-.5);
  const sug=(pool,egg)=>{const n=2+Math.floor(Math.random()*2);const pick=pool.slice().sort(()=>Math.random()-.5).slice(0,n);pick.splice(Math.floor(Math.random()*(n+1)),0,egg);return pick;};
  const name=await domPanel('name',{sugs:sug(['Kit','Ash','Remy','Nova','Sky','Jun','Rory','Sage'],eggOrder[0])});
  G=newGame(name);if(nuz)G.nuz={active:false,over:false,areas:{},grave:[]};G.friends={riv:{name:'Rowan',g:'m'},pal:{name:'Wren',g:'f'}};applyFriendLooks();introSpr=LOOK.player;
  await say(`${name}, is it? Wonderful.`);introSpr=LOOK.prof;
  await say('Now, you have two best friends you\'ve known since you were little. First, your rival. The two of you have been competing since the day you could walk. What\'s their name?');
  introSpr=LOOK.rival;
  const riv=await domPanel('friend',{title:'Your rival',def:'Rowan',g:'m',sugs:sug(['Rowan','Blake','Jace','Rex','Dante','Max'],eggOrder[1])});
  G.friends.riv=riv;applyFriendLooks();await say(`${riv.name}! That's right. Always trying to one-up you.`);introSpr=LOOK.prof;
  if(eggKind(riv.name))await say(`${riv.name} grew up in ${EGG_HOME_DESC[eggKind(riv.name)]}. I\'ve kept an eye on that one for years.`);else await say(`My grandchild, too. I may be a little biased.`);
  introSpr=LOOK.prof;await say('And your other best friend. What\'s their name?');
  introSpr=LOOK.wren;
  const pal=await domPanel('friend',{title:'Your best friend',def:'Wren',g:'f',sugs:sug(['Wren','Mira','Ivy','Lark','Juniper','Cleo'],eggOrder[2])});
  G.friends.pal=pal;applyFriendLooks();const fr=G.friends;await say(`${pal.name}! Of course. Kind, curious, and always right behind you.`);introSpr=LOOK.prof;
  if(eggKind(pal.name))await say(`${pal.name} lives in ${EGG_HOME_DESC[eggKind(pal.name)]}. Not the coziest place, but it\'s home.`);else await say('From the blue-roofed house down the lane, if I remember right.');
  introSpr=LOOK.prof;
  await say(`${fr.riv.name}, ${fr.pal.name} and ${name}. The three of you have been inseparable forever.`);
  if(staticEgg())await staticBoot(isStatic(name)?'you':'friend');
  if(bunnyWho())await bunnyBoot();
  if(isSmashed(name))await say(`Hazel: ${name}. Still smell like smoke and potion fumes, I see. And you\'ve already told me my lab is "a mess." Thank you, dear.`);
  else if(smashedFriend())await say(`Hazel: Ah, ${smashedFriend()==='riv'?fr.riv.name:fr.pal.name}. Blunt as a brick, loves anything with fire or fur. But when it counts, he\'s always the first one there.`);
  introSpr=LOOK.player;
  await say(`${name}! Your very own adventure is about to unfold. A world of dreams and adventures awaits. Let's go!`);
  const hs=homeSpot();G.lastHeal=homeSpot();await fadeTo(1,20);scene='world';if(eggKind(name))loadMap(hs.map,hs.x,hs.y,'down');else loadMap('house1',5,2,'up');await fadeTo(0,20);
  await eggWakeUp();
  await say('(Use the D-pad to move, A to talk or check things, B to run or cancel, and START for the menu.)');
}

// ===================== MAIN LOOP =====================
function draw(){
  ctx.setTransform(S,0,0,S,0,0);ctx.imageSmoothingEnabled=false;
  if(scene==='world'&&MAP)drawWorld(ctx);else if(scene==='battle'||scene==='evo')drawBattle(ctx);else if(scene==='title'){ctx.save();drawTitleBg(ctx);ctx.translate(0,MY);drawTitle(ctx);ctx.restore();}else if(scene==='intro'){ctx.fillStyle='#181820';ctx.fillRect(0,0,W,H);ctx.save();ctx.translate(0,MY);drawIntro(ctx);ctx.restore();}else{ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);}
  ui.forEach(e=>{if(e.full){ctx.save();ctx.fillStyle=e.bgc||'#000';ctx.fillRect(0,0,W,H);ctx.translate(0,MY);e.draw(ctx);ctx.restore();}else e.draw(ctx);});
  if(saveIcon>0){saveIcon--;box(ctx,2,H-18,56,16,'std');text(ctx,'Saving...',8,H-15,'#404040',8);}
  if(flashA>0){ctx.fillStyle=`rgba(255,255,255,${flashA})`;ctx.fillRect(0,0,W,H);flashA=Math.max(0,flashA-.08);}
  if(fade>0){ctx.fillStyle=`rgba(0,0,0,${fade})`;ctx.fillRect(0,0,W,H);}
  glitchDraw(ctx);
}
function tick(){
  frame++;if(G&&scene!=='title')G.time++;glitchTick();
  for(const k of ['up','down','left','right'])holdF[k]=held[k]?(holdF[k]||0)+1:0;
  const p=pressed;pressed=new Set();
  if(fade!==fadeTarget){fade+=Math.sign(fadeTarget-fade)*fadeSpeed;if(Math.abs(fade-fadeTarget)<fadeSpeed)fade=fadeTarget;}
  for(let i=timers.length-1;i>=0;i--){if(--timers[i].t<=0){const t=timers.splice(i,1)[0];t.r();}}
  if(ui.length)ui[ui.length-1].update(p);
  if(frame%20===0&&typeof sceneSong==='function'&&AC&&!MUS.after){const w=sceneSong();if(w&&w!==MUS.cur)playSong(w);}
  if(scene==='world'&&MAP)worldUpdate(ui.length?new Set():p);
  else if(scene==='battle')battleTick();
}
let last=performance.now(),acc=0;
function loop(now){acc+=Math.min(100,now-last);last=now;let n=0;while(acc>=1000/60&&n<4){tick();acc-=1000/60;n++;}draw();requestAnimationFrame(loop);}
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(G&&G.party&&G.party.length&&G.opts.autosave&&scene==='world'&&!lock)writeSave('auto');if(AC&&AC.state==='running')AC.suspend().catch(()=>{});}else if(AC)AC.resume().catch(()=>{});});
function boot(){resize();buildTiles();assembleWorld();fade=1;fadeTarget=1;requestAnimationFrame(loop);runScript(titleFlow);}
