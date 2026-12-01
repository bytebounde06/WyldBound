'use strict';
let B=null,EVO=null;
const SILS={};
function silhouette(sid,col){const k=sid+col;if(SILS[k])return SILS[k];const c=mkCanvas(SPRX,SPRX),x=c.getContext('2d');x.drawImage(spriteOf(sid).front,0,0);x.globalCompositeOperation='source-in';x.fillStyle=col;x.fillRect(0,0,SPRX,SPRX);return SILS[k]=c;}
const STATNAME={atk:'ATTACK',def:'DEFENSE',spa:'SP. ATK',spd:'SP. DEF',spe:'SPEED',acc:'accuracy',eva:'evasiveness'};
const SIDX={atk:1,def:2,spa:3,spd:4,spe:5};
function mkBattler(mon,side){return{mon,side,st:{atk:0,def:0,spa:0,spd:0,spe:0,acc:0,eva:0},disp:mon.hp,dispExp:side==='p'?expFrac(mon):0,dx:0,dy:0,scale:1,hidden:false,blink:false,drop:0,flinch:false,fainted:mon.hp<=0};}
function expFrac(m){const sp=SPECIES[m.sid];if(m.lvl>=100)return 0;const a=expFor(sp,m.lvl),b=expFor(sp,m.lvl+1);return Math.max(0,Math.min(1,(m.exp-a)/(b-a)));}
function stageMul(s){return s>=0?(2+s)/2:2/(2-s);}
function bstat(b,k){let v=b.mon.stats[SIDX[k]]*stageMul(b.st[k]);if(k==='spe'&&b.mon.status==='par')v/=4;return v;}
function pre(b){return b.side==='f'?(B.wild?'Wild ':'Foe '):'';}
function bn(b){return pre(b)+monName(b.mon);}
function bsay(t){return say(t,{auto:50});}
function battleTick(){if(B&&B.fx.parts){B.fx.parts.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.vy+=.08;p.l--;});B.fx.parts=B.fx.parts.filter(p=>p.l>0);}}
function burst(b,type){B.fx.parts=B.fx.parts||[];const cx=b.side==='f'?178:62,cy=b.side==='f'?40:84;const col=TYPE_COLOR[type]||'#ffffff';for(let i=0;i<16;i++){const a=Math.random()*6.28,v=1+Math.random()*2.5;B.fx.parts.push({x:cx,y:cy,vx:Math.cos(a)*v,vy:Math.sin(a)*v-1,l:18+Math.random()*12,c:i%3?col:'#ffffff'});}}

async function startBattle(opts){
  const tr=opts.trainer?Object.assign({},opts.trainer,{mons:opts.trainer.party.map(([n,l])=>makeMon(SP_BY[n].id,l))}):null;
  if(tr&&(tr.name==='Rowan'||tr.name==='Wren')){const fn=tr.name==='Rowan'?FR().riv.name:FR().pal.name,kd=eggKind(fn);
    if(kd==='bunny'&&tr.party.length>1){tr.party=bunnyParty(tr.party);tr.mons=tr.party.map(([n,l])=>makeMon(SP_BY[n].id,l));}
    if(kd&&eggHates(kd))tr.grudge=1;}
  if(tr&&smashedTrainer(tr.name)){if(tr.party.length>1){tr.party=smashedParty(tr.party);tr.mons=tr.party.map(([n,l])=>makeMon(SP_BY[n].id,l));}}
  if(tr&&((tr.name==='Rowan'&&isBunny(FR().riv.name))||(tr.name==='Wren'&&isBunny(FR().pal.name))))tr.mons.forEach(m=>m._pink=1);
  if(tr&&tr.grudge)tr.mons.forEach(m=>{const pk=m._pink;Object.assign(m,makeMon(m.sid,Math.min(100,m.lvl+Math.max(1,Math.min(tr.party.length>1?4:2,Math.floor(m.lvl/12))))));if(pk)m._pink=1;});
  const assists=opts.assist?[].concat(opts.assist):[];
  assists.forEach(a=>{if((a.name==='Rowan'&&isBunny(FR().riv.name))||(a.name==='Wren'&&isBunny(FR().pal.name)))a.mon._pink=1;});
  // Two friends helping (all three easter eggs): ByteBound's Wyldkin come in 5 levels stronger to keep it a fight.
  // Two helpers: enemies get a few extra levels, scaled so early fights stay fair (none below Lv12, up to +4 late).
  if(tr&&assists.length>1){const ace=Math.max(...tr.party.map(p=>p[1])),up=Math.min(4,Math.floor(ace/12));tr.mons=tr.party.map(([n,l])=>makeMon(SP_BY[n].id,Math.min(100,l+up)));tr.boosted=1;}
  const pi=G.party.findIndex(m=>m.hp>0);
  B={assists:assists.map(a=>Object.assign(mkBattler(a.mon,'a'),{owner:a.name,kind:a.kind})),story:!!opts.story,wild:!tr,trainer:tr,foes:tr?tr.mons:[opts.wild],pi,parts:new Set([pi]),runs:0,leveled:new Set(),fx:{tf:tr?{look:tr.look,x:0}:null,tp:{x:0},orb:null,slide:1},bg:(MAP&&MAP.bg)||'grass'};
  for(let i=0;i<3;i++){flashA=.85;await wait(9);}
  await fadeTo(1,12);scene='battle';
  B.f=mkBattler(B.foes[0],'f');B.p=mkBattler(G.party[pi],'p');B.p.hidden=true;if(tr)B.f.hidden=true;
  await fadeTo(0,12);
  for(let t=30;t>=0;t--){B.fx.slide=t/30;await wait(1);}
  if(!tr){addSeen(B.f.mon.sid);await bsay(`A wild ${monName(B.f.mon)} appeared!`);B.nuz=nuzWildStart(B.f.mon);if(B.nuz)await bsay(B.nuz.msg);}
  else{await bsay(`${tr.cls} ${tr.name} would like to battle!`);for(let t=0;t<16;t++){B.fx.tf.x=t*6;await wait(1);}B.fx.tf=null;
    addSeen(B.f.mon.sid);await bsay(`${tr.cls} ${tr.name} sent out ${monName(B.f.mon)}!`);await appearAnim(B.f);}
  for(let t=0;t<14;t++){B.fx.tp.x=-t*6;await wait(1);}B.fx.tp=null;
  await bsay(`Go! ${monName(B.p.mon)}!`);await appearAnim(B.p);
  if(tr&&tr.grudge)await bsay(`${tr.name} isn't holding back. This is personal!`);
  if(tr&&tr.boosted)await bsay(`${tr.name} sees the odds and powers up! Their Wyldkin are stronger than usual!`);
  for(const a of B.assists)await bsay(`${a.owner} jumps in to help! ${a.owner}'s ${monName(a.mon)} is backing you up!`);
  let result;
  while(true){const act=await chooseAction();const r=await doTurn(act);if(r){result=r;break;}}
  if(result==='win'||result==='caught')jingle('victory');
  if(result==='win'&&tr){
    await bsay(`${G.name} defeated ${tr.cls} ${tr.name}!`);B.fx.tf={look:tr.look,x:0};B.f.hidden=true;
    await say(`${tr.name}: ${(tr.cls==='RIVAL'&&(tr.name==='Rowan'||tr.name==='Wren'))?nextFriendLoseLine(tr.name==='Rowan'?'riv':'pal'):tr.lose}`);const money=tr.reward*tr.mons[tr.mons.length-1].lvl;G.money+=money;await bsay(`${G.name} got $${money} for winning!`);
  }
  await fadeTo(1,12);
  for(const m of B.leveled){const sp=SPECIES[m.sid];if(G.party.includes(m)&&m.hp>0&&sp.evo&&m.lvl>=sp.evo.lvl)await evolveScene(m);}
  const nzInfo=B.nuz;scene='world';B=null;EVO=null;nuzWildEnd(nzInfo,result);
  if(nuzActive()){await fadeTo(0,12);if(await nuzAfterBattle(tr,result))return result;if(result==='lose'){if(!opts.story&&!opts.noWhiteout){const h=G.lastHeal;await fadeTo(1,10);loadMap(h.map,h.x,h.y,'down');await fadeTo(0,10);}return result;}autosave();return result;}
  if(result==='lose'&&opts.story){G.party.forEach(m=>{if(m.hp<=0){m.hp=1;m.status=null;}});await fadeTo(0,12);return result;}
  if(result==='lose'&&!opts.noWhiteout){await whiteout();return result;}
  if(result==='lose')G.party.forEach(healMon);
  await fadeTo(0,12);if(result!=='lose')autosave();
  return result;
}
async function whiteout(){
  const top=Math.max(1,...G.party.map(m=>m.lvl));const per=[8,16,24,36,48,64,80,100,120][Math.min(8,(G.badges||[]).length)];const lost=Math.min(G.money,per*top);G.money-=lost; // Gen 4 style: scales with badges and your highest level, not half your walletconst h=G.lastHeal;loadMap(h.map,h.x,h.y,'down');G.party.forEach(healMon);
  await fadeTo(0,20);await say(`${G.name} dropped $${lost} and hurried back to safety. Your Wyldkin were healed.`);autosave();
}

// ---------------- action selection ----------------
function actionMenu(){return new Promise(res=>{const el={sel:0,update(p){
  if(p.has('left')||p.has('right')){this.sel^=1;SFX.sel();}if(p.has('up')||p.has('down')){this.sel^=2;SFX.sel();}
  if(p.has('a')){SFX.ok();popUI(this);res(this.sel);}if(p.has('b')&&this.sel!==3){this.sel=3;SFX.sel();}},
  draw(c){c.save();c.translate(0,OY);box(c,2,114,128,44,'dark');text(c,'What will',12,122,'#fff',9);text(c,`${monName(B.p.mon)} do?`,12,137,'#fff',9);
    box(c,130,114,108,44);['FIGHT','BAG','TEAM','RUN'].forEach((s,i)=>{const x=146+(i%2)*48,y=124+Math.floor(i/2)*16;text(c,s,x,y,'#404040',9);if(i===this.sel)text(c,'▶',x-9,y+1,'#404040',8,false);});c.restore();}};pushUI(el);});}
function moveMenu(){return new Promise(res=>{const mv=B.p.mon.moves;const el={sel:0,update(p){const n=mv.length;
  if(p.has('left')||p.has('right')){const t=this.sel^1;if(t<n)this.sel=t;SFX.sel();}if(p.has('up')||p.has('down')){const t=this.sel^2;if(t<n)this.sel=t;SFX.sel();}
  if(p.has('a')){SFX.ok();popUI(this);res(this.sel);}if(p.has('b')){SFX.sel();popUI(this);res(-1);}},
  draw(c){c.save();c.translate(0,OY);box(c,2,114,158,44);for(let i=0;i<4;i++){const x=16+(i%2)*74,y=123+Math.floor(i/2)*16;const s=mv[i];text(c,s?MOVES[s.id].name:'-',x,y,'#404040',8);if(i===this.sel)text(c,'▶',x-9,y+1,'#404040',8,false);}
    box(c,160,114,78,44);const s=mv[this.sel],m=MOVES[s.id];text(c,'PP',168,122,'#404040',8);text(c,`${s.pp}/${m.pp}`,230,122,s.pp?'#404040':'#e04040',8,true,'right');
    typeTag(c,m.type,168,137);const e=m.pow?effMulti(m.type,SPECIES[B.f.mon.sid].types):1;if(m.pow&&G.seen.includes(B.f.mon.sid))text(c,e>1?'▲':e<1?(e===0?'×':'▼'):'',206,137,e>1?'#30a040':'#e04040',8,false);
    text(c,m.pow?`PWR ${m.pow}`:'STATUS',168,148,'#808080',6);c.restore();}};pushUI(el);});}
async function chooseAction(){
  while(true){
    const a=await actionMenu();
    if(a===0){if(B.p.mon.moves.every(s=>s.pp<=0)){await bsay(`${monName(B.p.mon)} has no moves left!`);return{k:'move',i:'struggle'};}
      const m=await moveMenu();if(m<0)continue;if(B.p.mon.moves[m].pp<=0){await say('There\'s no PP left for this move!');continue;}return{k:'move',i:m};}
    if(a===1){const k=await bagScreen('battle');if(!k)continue;const it=ITEMS[k];
      if(it.kind==='ball'){if(!B.wild){await say('The trainer blocked the orb! You can\'t catch someone else\'s Wyldkin.');continue;}return{k:'item',item:k};}
      const t=await teamScreen('target',{msg:`Use ${it.name} on which?`});if(t<0)continue;
      const m=G.party[t];const ok=it.kind==='heal'?(m.hp>0&&m.hp<m.stats[0]):it.kind==='cure'?(m.hp>0&&!!m.status):it.kind==='revive'?m.hp<=0:false;
      if(!ok){await say('It won\'t have any effect.');continue;}return{k:'item',item:k,t};}
    if(a===2){const i=await teamScreen('battle');if(i<0)continue;if(i===B.pi){await say(`${monName(G.party[i])} is already in battle!`);continue;}
      if(G.party[i].hp<=0){await say(`${monName(G.party[i])} has no energy left to battle!`);continue;}return{k:'switch',i};}
    if(a===3){if(!B.wild){await say('No! There\'s no running from a trainer battle!');continue;}return{k:'run'};}
  }
}
function aiChoose(){
  const mon=B.f.mon;const us=mon.moves.map((s,i)=>[s,i]).filter(([s])=>s.pp>0);if(!us.length)return'struggle';
  if(B.wild)return us[Math.floor(Math.random()*us.length)][1];
  const tt=SPECIES[B.p.mon.sid].types,mt=SPECIES[mon.sid].types;
  const sc=us.map(([s,i])=>{const m=MOVES[s.id];let v=0;
    if(m.pow){const e=effMulti(m.type,tt);v=m.pow*e*(mt.includes(m.type)?1.5:1)*(m.acc||100)/100;}
    else if(m.heal)v=mon.hp<mon.stats[0]*.45?90:0;else if(m.st)v=B.p.mon.status?0:40;
    else if(m.stat){const k=Object.keys(m.stat.s)[0];v=m.stat.who==='self'?(B.f.st[k]>=2?0:30):(B.p.st[k]<=-2?0:22);}
    return[v*(.85+Math.random()*.3),i];});
  sc.sort((a,b)=>b[0]-a[0]);return Math.random()<.85||sc.length<2?sc[0][1]:sc[1][1];
}
// ---------------- turn ----------------
async function doTurn(act){
  B.p.flinch=B.f.flinch=false;
  const fAct=aiChoose();
  if(act.k==='run'){B.runs++;const a=B.p.mon.stats[5],b=Math.max(1,B.f.mon.stats[5]);const odds=(a*128/b+30*B.runs)%256;
    if(a>=b||Math.random()*256<odds){SFX.ok();await bsay('Got away safely!');return'run';}await bsay('Can\'t escape!');}
  else if(act.k==='switch')await switchIn(act.i,true);
  else if(act.k==='item'){const r=await useBattleItem(act);if(r==='caught')return'caught';}
  const order=[];
  if(act.k==='move'){
    const pm=act.i==='struggle'?STRUGGLE:MOVES[B.p.mon.moves[act.i].id],fm=fAct==='struggle'?STRUGGLE:MOVES[B.f.mon.moves[fAct].id];
    const pp=pm.prio||0,fp=fm.prio||0,ps=bstat(B.p,'spe'),fs=bstat(B.f,'spe');
    const pFirst=pp!==fp?pp>fp:ps!==fs?ps>fs:Math.random()<.5;
    const a={b:B.p,t:B.f,m:act.i},c={b:B.f,t:B.p,m:fAct};order.push(...(pFirst?[a,c]:[c,a]));
  } else order.push({b:B.f,t:B.p,m:fAct});
  for(let i=0;i<order.length;i++){const o=order[i];if(o.b.mon.hp<=0||o.t.mon.hp<=0)continue;if(o.b!==B.p&&o.b!==B.f)continue;
    o.b.first=i===0;await doMove(o.b,o.t,o.m);const r=await checkFaints();if(r==='win'||r==='lose')return r;if(r==='faint')break;}
  for(const a of B.assists){if(B.f.mon.hp<=0||B.p.mon.hp<=0)break;const r=await assistMove(a);if(r==='win'||r==='lose')return r;}
  for(const b of [B.f,B.p]){const m=b.mon;if(m.hp<=0)continue;
    if(m.status==='brn'||m.status==='psn'){const d=Math.max(1,Math.floor(m.stats[0]/8));m.hp=Math.max(0,m.hp-d);await shake(b);await tweenHP(b);await bsay(`${bn(b)} is hurt by its ${m.status==='brn'?'burn':'poison'}!`);
      const r=await checkFaints();if(r==='win'||r==='lose')return r;}}
  return null;
}
async function doMove(att,def,mi){
  const m=att.mon,n=bn(att);
  if(m.status==='slp'){m.slp--;if(m.slp<=0){m.status=null;await bsay(`${n} woke up!`);}else{await bsay(`${n} is fast asleep.`);return;}}
  if(m.status==='frz'){if(Math.random()<.2){m.status=null;await bsay(`${n} thawed out!`);}else{await bsay(`${n} is frozen solid!`);return;}}
  if(att.flinch){await bsay(`${n} flinched!`);return;}
  if(m.status==='par'&&Math.random()<.25){await bsay(`${n} is paralyzed! It can't move!`);return;}
  let mv;if(mi==='struggle')mv=STRUGGLE;else{const s=m.moves[mi];if(!s||s.pp<=0)mv=STRUGGLE;else{s.pp--;mv=MOVES[s.id];}}
  await bsay(`${n} used ${mv.name}!`);
  const selfT=mv.pow===0&&(mv.heal||(mv.stat&&mv.stat.who==='self'));
  if(!selfT&&mv.acc>0){const s=Math.max(-6,Math.min(6,att.st.acc-def.st.eva));const mul=s>=0?(3+s)/3:3/(3-s);if(Math.random()*100>=mv.acc*mul){await bsay(`${n}'s attack missed!`);return;}}
  const dT=SPECIES[def.mon.sid].types;
  if(mv.pow>0){
    const e=mv.type==='None'?1:effMulti(mv.type,dT);
    if(e===0){await bsay(`It doesn't affect ${bn(def)}...`);return;}
    let hits=1;if(mv.multi){const r=Math.random();hits=r<.375?2:r<.75?3:r<.875?4:5;}
    let total=0,done=0;
    for(;done<hits;){const r=calcDamage(att,def,mv,e);await lunge(att);SFX.hit();burst(def,mv.type);await blink(def);def.mon.hp=Math.max(0,def.mon.hp-r.dmg);total+=r.dmg;await tweenHP(def);done++;if(r.crit)await bsay('A critical hit!');if(def.mon.hp<=0)break;}
    if(hits>1)await bsay(`Hit ${done} time(s)!`);
    if(e>1)await bsay('It\'s super effective!');else if(e<1)await bsay('It\'s not very effective...');
    if(mv.drain&&m.hp>0&&m.hp<m.stats[0]){const h=Math.min(m.stats[0]-m.hp,Math.max(1,Math.floor(total*mv.drain)));m.hp+=h;await tweenHP(att);await bsay(`${bn(def)} had its energy drained!`);}
    if(mv.recoil&&m.hp>0){const r=Math.max(1,Math.floor(total*mv.recoil));m.hp=Math.max(0,m.hp-r);await tweenHP(att);await bsay(`${n} is hit with recoil!`);}
    if(def.mon.hp>0){
      if(mv.st&&Math.random()*100<(mv.ch||0))await inflict(def,mv.st);
      if(mv.stat&&mv.stat.who==='foe'&&Math.random()*100<mv.stat.ch)await stages(def,mv.stat.s);
      if(mv.flinch&&att.first&&Math.random()*100<mv.flinch)def.flinch=true;
      if(def.mon.status==='frz'&&mv.type==='Fire'){def.mon.status=null;await bsay(`${bn(def)} thawed out!`);}
    }
    if(mv.stat&&mv.stat.who==='self'&&m.hp>0&&Math.random()*100<mv.stat.ch)await stages(att,mv.stat.s);
  } else {
    if(mv.heal){if(m.hp>=m.stats[0]){await bsay('But it failed!');return;}m.hp=Math.min(m.stats[0],m.hp+Math.floor(m.stats[0]*mv.heal));SFX.heal();await tweenHP(att);await bsay(`${n} regained health!`);return;}
    if(mv.st){if(effMulti(mv.type,dT)===0&&mv.type==='Electric'){await bsay(`It doesn't affect ${bn(def)}...`);return;}if(!(await inflict(def,mv.st)))await bsay('But it failed!');return;}
    if(mv.stat)await stages(mv.stat.who==='self'?att:def,mv.stat.s);
  }
}
// A friend's Wyldkin backs you up: one supporting attack at the end of each turn (60% strength).
async function assistMove(a){
  const dT=SPECIES[B.f.mon.sid].types;let best=null,bv=-1;
  for(const s of a.mon.moves){const m=MOVES[s.id];if(!m.pow)continue;const e=effMulti(m.type,dT);const v=m.pow*e*(SPECIES[a.mon.sid].types.includes(m.type)?1.5:1);if(v>bv){bv=v;best=m;}}
  if(!best||bv<=0)return null;
  await bsay(`${a.owner}'s ${monName(a.mon)} used ${best.name}!`);
  const e=effMulti(best.type,dT);const r=calcDamage(a,B.f,best,e);SFX.hit();burst(B.f,best.type);await blink(B.f);
  const bonus=a.kind&&eggVsBonus(a.kind,B.trainer);if(bonus&&!a.told){a.told=1;await bsay(a.kind==='bunny'?`${a.owner} sees the lab coat and goes pale... then furious!`:a.kind==='smashed'?`${a.owner}'s fur bristles at the uniform!`:`${a.owner}'s screen flashes red: ADMIN DETECTED.`);}
  B.f.mon.hp=Math.max(0,B.f.mon.hp-Math.max(1,Math.floor(r.dmg*(bonus?1.5:1))));await tweenHP(B.f);
  if(e>1)await bsay('It\'s super effective!');else if(e<1)await bsay('It\'s not very effective...');
  return await checkFaints();
}
function calcDamage(att,def,mv,e){
  const phys=!SPECIAL.has(mv.type);const crit=Math.random()<(mv.crit?1/8:1/16);
  let A=att.mon.stats[phys?1:3],D=def.mon.stats[phys?2:4];const as=phys?att.st.atk:att.st.spa,ds=phys?def.st.def:def.st.spd;
  A*=stageMul(crit?Math.max(0,as):as);D*=stageMul(crit?Math.min(0,ds):ds);if(phys&&att.mon.status==='brn')A/=2;
  let d=Math.floor(Math.floor(Math.floor(2*att.mon.lvl/5+2)*mv.pow*A/Math.max(1,D))/50)+2;
  if(crit)d*=2;if(SPECIES[att.mon.sid].types.includes(mv.type))d=Math.floor(d*1.5);d=Math.floor(d*e);d=Math.floor(d*(85+Math.floor(Math.random()*16))/100);
  return{dmg:Math.max(1,d),crit};
}
async function inflict(b,st){
  const m=b.mon,t=SPECIES[m.sid].types;if(m.status||m.hp<=0)return false;
  if(st==='brn'&&t.includes('Fire'))return false;if(st==='psn'&&(t.includes('Poison')||t.includes('Steel')))return false;if(st==='frz'&&t.includes('Ice'))return false;
  m.status=st;if(st==='slp')m.slp=2+Math.floor(Math.random()*3);await shake(b);
  const n=bn(b);await bsay({brn:`${n} was burned!`,psn:`${n} was poisoned!`,par:`${n} is paralyzed! It may be unable to move!`,slp:`${n} fell asleep!`,frz:`${n} was frozen solid!`}[st]);return true;
}
async function stages(b,s){for(const[k,d] of Object.entries(s)){const cur=b.st[k],nv=Math.max(-6,Math.min(6,cur+d));const n=bn(b);
  if(nv===cur){await bsay(`${n}'s ${STATNAME[k]} won't go any ${d>0?'higher':'lower'}!`);continue;}b.st[k]=nv;await shake(b);
  await bsay(`${n}'s ${STATNAME[k]} ${d>1?'sharply rose':d>0?'rose':d<-1?'harshly fell':'fell'}!`);}}
async function checkFaints(){
  let f=false;
  if(B.f.mon.hp<=0&&!B.f.fainted){B.f.fainted=true;await dropAnim(B.f);await bsay(`${bn(B.f)} fainted!`);await awardExp(B.f.mon);f=true;
    if(!B.trainer)return'win';const nx=B.foes.findIndex(m=>m.hp>0);if(nx<0)return'win';
    B.f=mkBattler(B.foes[nx],'f');B.f.hidden=true;addSeen(B.f.mon.sid);await bsay(`${B.trainer.cls} ${B.trainer.name} sent out ${monName(B.f.mon)}!`);await appearAnim(B.f);B.parts.add(B.pi);/* everyone who has fought this battle keeps sharing EXP */}
  if(B.p.mon.hp<=0&&!B.p.fainted){B.p.fainted=true;await dropAnim(B.p);await bsay(`${monName(B.p.mon)} fainted!`);f=true;
    if(!G.party.some(m=>m.hp>0)){await say(`${G.name} is out of usable Wyldkin!`);if(!B.story)await say(`${G.name} blacked out!`);return'lose';}
    let i=-1;while(i<0||G.party[i].hp<=0){i=await teamScreen('force',{msg:'Send out which Wyldkin?'});if(G.party[i].hp<=0)await say('It has no energy left to battle!');}
    await switchIn(i,false);}
  return f?'faint':null;
}
async function switchIn(i,vol){
  if(vol){await bsay(`${monName(B.p.mon)}, come back!`);for(let t=10;t>=0;t--){B.p.scale=t/10;await wait(1);}}
  B.pi=i;B.p=mkBattler(G.party[i],'p');B.p.hidden=true;B.parts.add(i);await bsay(`Go! ${monName(B.p.mon)}!`);await appearAnim(B.p);
}
async function useBattleItem(act){
  const it=ITEMS[act.item];G.bag[act.item]--;
  if(it.kind==='revive'&&nuzOn()){G.bag[act.item]++;await bsay('Revives don\'t work in a Nuzlocke.');return null;}
  if(it.kind==='ball'&&B.nuz&&!B.nuz.catchable){G.bag[act.item]++;await bsay('NUZLOCKE: You can\'t catch this one.');return null;}
  if(it.kind==='ball')return await throwOrb(act.item);
  const m=G.party[act.t];await bsay(`${G.name} used ${it.name}!`);const msg=applyItem(act.item,m);SFX.heal();
  if(m===B.p.mon)await tweenHP(B.p);await bsay(msg||'It had no effect.');return null;
}
async function throwOrb(k){
  const it=ITEMS[k];await bsay(`${G.name} threw ${article(it.name)} ${it.name}!`);
  const o=B.fx.orb={x:40,y:110,rot:0};
  for(let t=0;t<=28;t++){const u=t/28;o.x=40+(178-40)*u;o.y=110+(34-110)*u-55*Math.sin(Math.PI*u);o.rot=u*12;await wait(1);}
  flashA=.7;for(let t=10;t>=0;t--){B.f.scale=t/10;await wait(1);}B.f.hidden=true;
  for(let t=0;t<=12;t++){o.y=34+t*2;o.rot=0;await wait(1);}
  const m=B.f.mon,sp=SPECIES[m.sid],M=m.stats[0];const sb=m.status==='slp'||m.status==='frz'?2:m.status?1.5:1;
  const a=Math.floor(((3*M-2*m.hp)*sp.catchRate*it.mult)/(3*M)*sb);let shakes=0;
  if(a>=255)shakes=4;else{const b=Math.floor(1048560/Math.sqrt(Math.sqrt(16711680/Math.max(1,a))));while(shakes<4&&Math.random()*65536<b)shakes++;}
  for(let i=0;i<Math.min(3,shakes);i++){await wait(16);for(let t=0;t<16;t++){o.rot=Math.sin(t/16*Math.PI*2)*.5;await wait(1);}beep(300,.04);}
  await wait(14);
  if(shakes>=4){o.caught=1;SFX.lvl();const isNew=!G.caught.includes(m.sid);await say(`Gotcha! ${sp.name} was caught!`);addCaught(m.sid);
    if(isNew)await say(`${sp.name}'s data was added to the CODEX.`);
    if(nuzOn())await nuzNickname(m);else await offerNickname(m);
    m.status=m.status;if(G.party.length<6){G.party.push(m);}else{G.box.push(m);await say(`Your team is full, so ${sp.name} was sent to ByteNet Storage.`);}
    return'caught';}
  B.fx.orb=null;flashA=.5;B.f.hidden=false;for(let t=0;t<=10;t++){B.f.scale=t/10;await wait(1);}
  await bsay(['Oh no! The Wyldkin broke free!','Aww! It appeared to be caught!','Aargh! Almost had it!','Shoot! It was so close, too!'][shakes]);return null;
}
// ---------------- exp / learning / evolution ----------------
async function awardExp(foe){
  const sp=SPECIES[foe.sid];const parts=[...B.parts].filter(i=>G.party[i]&&G.party[i].hp>0);if(!parts.length)return;
  const total=Math.floor(sp.baseExp*foe.lvl/7*(B.trainer?1.5:1));const each=Math.max(1,Math.floor(total/parts.length));
  for(const i of parts){const m=G.party[i];if(m.lvl>=100)continue;await bsay(`${monName(m)} gained ${each} EXP. Points!`);await gainExp(m,each,m===B.p.mon);}
  if((G.keys||[]).includes('Share Charm')){const half=Math.max(1,Math.floor(total/2));const others=G.party.filter((m,i)=>!parts.includes(i)&&m.hp>0&&m.lvl<100);if(others.length){await bsay(`The rest of your team gained ${half} EXP. Points from the Share Charm!`);for(const m of others)await gainExp(m,half,false);}}
}
async function gainExp(m,amt,active){
  const sp=SPECIES[m.sid];m.exp+=amt;
  while(m.lvl<100&&m.exp>=expFor(sp,m.lvl+1)){
    if(active)await tweenExp(1);
    m.lvl++;const old=m.stats[0];calcStats(m);if(m.hp>0)m.hp+=m.stats[0]-old;if(active){B.p.disp=m.hp;B.p.dispExp=0;}
    SFX.lvl();await say(`${monName(m)} grew to Lv ${m.lvl}!`);await learnAt(m,m.lvl);B.leveled.add(m);
  }
  if(active)await tweenExp(expFrac(m));
}
async function learnAt(m,lvl){const sp=SPECIES[m.sid];for(const[l,id] of sp.learn){if(l!==lvl||m.moves.some(s=>s.id===id))continue;await learnMove(m,id);}}
async function learnMove(m,id){
  const mv=MOVES[id],n=monName(m);
  if(m.moves.length<4){m.moves.push({id,pp:mv.pp});SFX.lvl();await say(`${n} learned ${mv.name}!`);return;}
  await say(`${n} wants to learn ${mv.name}, but ${n} already knows four moves.`);
  while(true){
    if(await yesno(`Forget a move to make room for ${mv.name}?`)){
      const r=await choose(m.moves.map(s=>MOVES[s.id].name),{x:130,y:H-112,w:108,prompt:'Which move should be forgotten?'});
      if(r>=0){const old=MOVES[m.moves[r].id].name;m.moves[r]={id,pp:mv.pp};await say(`1, 2, and... Poof! ${n} forgot ${old}. And ${n} learned ${mv.name}!`);return;}
    }
    if(await yesno(`Give up on learning ${mv.name}?`)){await say(`${n} did not learn ${mv.name}.`);return;}
  }
}
async function evolveScene(m){
  const from=m.sid,to=SPECIES[from].evo.to;const prevScene=scene;
  EVO={show:from,white:false,t:0};scene='evo';await fadeTo(0,12);
  await say(`What? ${monName(m)} is evolving!`);
  let cancel=false;EVO.white=true;
  for(let t=0;t<220;t++){const per=Math.max(3,24-t/10);EVO.show=Math.floor(t/per)%2?to:from;EVO.t=t;if(held.b){cancel=true;break;}await wait(1);}
  EVO.white=false;
  if(cancel){EVO.show=from;await say(`Huh? ${monName(m)} stopped evolving!`);}
  else{flashA=1;const old=monName(m);m.sid=to;const o=m.stats[0];calcStats(m);if(m.hp>0)m.hp+=m.stats[0]-o;EVO.show=to;addCaught(to);SFX.lvl();
    await say(`Congratulations! Your ${old} evolved into ${SPECIES[to].name}!`);await learnAt(m,m.lvl);}
  await fadeTo(1,12);scene=prevScene;
}
// ---------------- animation helpers ----------------
async function lunge(b){const d=b.side==='p'?1:-1;for(let t=0;t<5;t++){b.dx=d*t*2;await wait(1);}for(let t=5;t>=0;t--){b.dx=d*t*2;await wait(1);}}
async function blink(b){for(let i=0;i<4;i++){b.blink=true;await wait(3);b.blink=false;await wait(3);}}
async function shake(b){for(let t=0;t<12;t++){b.dx=(t%2?3:-3);await wait(1);}b.dx=0;}
async function appearAnim(b){b.hidden=false;flashA=.4;for(let t=0;t<=10;t++){b.scale=t/10;await wait(1);}b.scale=1;}
async function dropAnim(b){beep(200,.2,'triangle',.05);for(let t=0;t<=20;t++){b.drop=t*3.2;await wait(1);}b.hidden=true;b.drop=0;}
function tweenHP(b){return new Promise(r=>{const step=()=>{const tgt=b.mon.hp,sp=Math.max(.35,b.mon.stats[0]/45);if(Math.abs(b.disp-tgt)<=sp){b.disp=tgt;r();return;}b.disp+=Math.sign(tgt-b.disp)*sp;timers.push({t:1,r:step});};step();});}
function tweenExp(target){return new Promise(r=>{const b=B.p;const step=()=>{if(Math.abs(b.dispExp-target)<=.02){b.dispExp=target;r();return;}b.dispExp+=Math.sign(target-b.dispExp)*.02;timers.push({t:1,r:step});};step();});}
// ---------------- render ----------------
const BG={beach:['#f8f8e8','#a8e0f0','#f0e0a8','#d0b878'],snow:['#f0f8ff','#d0e0f0','#e8f0f8','#b8c8d8'],cave:['#504038','#685848','#806a58','#584638'],volcano:['#f8d8c0','#d8a088','#b88868','#906050'],grass:['#f8f8e0','#c8e8a8','#a8d880','#80b860'],forest:['#d8e8c8','#98c890','#80b070','#588848'],indoor:['#f0e8d8','#d8d0c0','#c8c0a8','#a09880'],gym:['#e8e8f0','#c8c8d8','#b8b8c8','#9090a8']};
function drawBattle(c){
  if(scene==='evo'||!B){drawEvo(c);return;}
  const bg=BG[B.bg]||BG.grass;const g=c.createLinearGradient(0,0,0,114+OY);g.addColorStop(0,bg[0]);g.addColorStop(1,bg[1]);c.fillStyle=g;c.fillRect(0,0,W,H);
  c.fillStyle='rgba(255,255,255,.35)';for(let i=0;i<5+Math.floor(OY/18);i++)c.fillRect(0,20+i*18,W,1);
  const nt=outdoorMap()&&dayPhase();if(nt==='night'){c.save();c.globalCompositeOperation='multiply';c.fillStyle='#7480c0';c.fillRect(0,0,W,H);c.restore();}else if(nt==='morn'){c.fillStyle='rgba(255,180,110,.12)';c.fillRect(0,0,W,H);}
  c.save();c.translate(0,OY);
  const sl=B.fx.slide*160;
  const plat=(x,y,rx,ry)=>{c.fillStyle=bg[3];c.beginPath();c.ellipse(x,y,rx,ry,0,0,7);c.fill();c.fillStyle=bg[2];c.beginPath();c.ellipse(x,y-1,rx-3,ry-2.5,0,0,7);c.fill();if(nt==='night'){c.fillStyle='rgba(30,40,90,.35)';c.beginPath();c.ellipse(x,y,rx,ry,0,0,7);c.fill();}};
  plat(178-sl,64,48,11);plat(62+sl,108,56,12);
  if(B.fx.tf){const s=charSprite(B.fx.tf.look).down[0];c.drawImage(s,0,0,16,21,178-24+B.fx.tf.x-sl,64-60,48,63);}
  if(B.fx.tp){const s=charSprite(LOOK.player).up[0];c.drawImage(s,0,0,16,21,62-27+B.fx.tp.x+sl,108-68,54,71);}
  drawMon(c,B.f,'f',sl);drawMon(c,B.p,'p',sl);
  (B.fx.parts||[]).forEach(p=>{c.globalAlpha=Math.min(1,p.l/12);c.fillStyle=p.c;c.fillRect(p.x-1,p.y-1,3,3);});c.globalAlpha=1;
  if(B.fx.orb){const o=B.fx.orb;c.save();c.translate(o.x,o.y);c.rotate(o.rot);c.drawImage(ORB_IMG,-8,-9);c.restore();if(o.caught&&frame%20<10)text(c,'✦',o.x+6,o.y-12,'#f0d050',8,false);}
  if(B.fx.slide===0&&!B.f.hidden&&!B.fx.tf){const m=B.f.mon;box(c,6,10,106,30,'info');text(c,monName(m),12,13,'#404040',9);text(c,`Lv${m.lvl}`,106,14,'#404040',8,true,'right');drawGender(c,82,15,monGender(m));
    if(G.caught.includes(m.sid)&&B.wild)c.drawImage(ORB_IMG,94,25,9,9);text(c,'HP',12,26,'#e09020',7);hpBar(c,24,27,68,B.f.disp,m.stats[0]);
    if(m.status){c.fillStyle=STATUS_COL[m.status];c.fillRect(70,14,20,8);text(c,STATUS_TAG[m.status],80,14.5,'#fff',6,false,'center');}}
  if(!B.p.hidden||B.p.fainted){const m=B.p.mon;if(!B.p.hidden){box(c,126,72,110,40,'info');text(c,monName(m),132,75,'#404040',9);text(c,`Lv${m.lvl}`,230,76,'#404040',8,true,'right');drawGender(c,206,77,monGender(m));
    text(c,'HP',134,88,'#e09020',7);hpBar(c,146,89,84,B.p.disp,m.stats[0]);text(c,`${Math.ceil(B.p.disp)}/${m.stats[0]}`,230,95,'#404040',8,true,'right');
    c.fillStyle='#404040';c.fillRect(146,106,86,3);c.fillStyle='#48a8f8';c.fillRect(147,107,84*B.p.dispExp,1);text(c,'EXP',130,103,'#808080',5);
    if(m.status){c.fillStyle=STATUS_COL[m.status];c.fillRect(134,96,22,8);text(c,STATUS_TAG[m.status],145,96.5,'#fff',6,false,'center');}}}
  if(!ui.length){box(c,2,114,236,44,'dark');}
  c.restore();
}
function drawMon(c,b,side,sl){
  if(!b||b.hidden||b.blink)return;const spr=monSpr(b.mon);const img=side==='f'?spr.front:spr.back;
  const big=side==='p'?1.2:1;const cx=side==='f'?178-sl:62+sl,by=side==='f'?66:113;const w=64*b.scale*big,h=64*b.scale*big;
  let x=cx-w/2+b.dx,y=by-h+(spr.float?-8+Math.sin(frame/16)*2:0);
  c.save();c.beginPath();c.rect(0,0,W,by+(spr.float?-6:1));c.clip();c.drawImage(img,x,y+b.drop,w,h);
  if(b.scale<1&&b.scale>0){c.globalAlpha=1-b.scale;c.drawImage(silhouette(b.mon.sid,'#ffffff'),side==='f'?x:x,y,w,h);if(side==='p'){} }
  c.restore();
}
function drawEvo(c){
  c.fillStyle='#202838';c.fillRect(0,0,W,H);if(!EVO)return;c.save();c.translate(0,Math.max(0,MY-10));
  for(let i=0;i<24;i++){const a=i/24*Math.PI*2+frame/60,r=40+((frame*1.5+i*20)%60);c.fillStyle=`rgba(255,240,180,${.5-(r-40)/120})`;c.fillRect(120+Math.cos(a)*r,56+Math.sin(a)*r,2,2);}
  const img=EVO.white?silhouette(EVO.show,'#ffffff'):spriteOf(EVO.show).front;c.drawImage(img,88,24,64,64);c.restore();
}
