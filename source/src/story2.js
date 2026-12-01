'use strict';
// ===================== STORY: REGIONS, TRAVEL, BYTEBOUND ARCS =====================
const PROF=['Hazel','Ondine','Linnea'];
const PORTS=['saltmarsh','coralport','frostharbor'];
const STORY_LAB={},STORY_FAC={},STORY_AFTER_BUILD=[];
Object.assign(LOOK,{
  ondine:{hair:'#2a7aa0',shirt:'#f4f4f4',pants:'#2a5a70',coat:'#f8f8f8'},linnea:{hair:'#e8e0d0',shirt:'#e0e8f0',pants:'#405060',coat:'#f8f8f8',hairStyle:2},
  quill:{hair:'#1a2a3a',shirt:'#1e3a5a',pants:'#14202e',cap:'#1e3a5a',badge:1,hairStyle:2},saltjack:{hair:'#7a4a28',shirt:'#3a5a6a',pants:'#2a3a40',bandana:'#d0a030',hairStyle:1},
  kade:{hair:'#383838',shirt:'#2a3858',pants:'#202838',cap:'#e0e0e0',badge:1},sable:{hair:'#101018',shirt:'#181820',pants:'#101014',coat:'#2a2a38',hairStyle:2},
  engineer:{hair:'#705030',shirt:'#5a6c88',pants:'#384050',coat:'#d8e0e8'},cousin:{hair:'#e0a040',shirt:'#f0a0c0',pants:'#f0a0c0',dress:1}});
const STORY_KEYS=['s3','a4','c3','c4','f1','f2','f3'];
function lostCount(){return STORY_KEYS.filter(k=>G.flags[k]==='lost').length;}
function curRegion(){return MAP&&MAP.region!=null?MAP.region:0;}
function bbTrainer(id,x,y,dir,look,name,cls,party,intro){return{id,x,y,dir,los:4,look,trainer:T(name,cls,party,30,intro,'Ugh... ByteBound doesn\'t pay me enough for this.','Go ahead. The boss will deal with you.')};}

// ---------- ferry & region travel ----------
function maxRegion(){return G.flags.arrive2?2:G.flags.arrive1?1:0;}
function canTravel(to){const cur=curRegion();if(to===cur)return false;if(!(G.champs||[]).includes(cur))return false;if(to<=maxRegion())return true;return to===maxRegion()+1&&(G.champs||[]).includes(maxRegion());}
async function ferryMenu(){
  const cur=curRegion();
  if(!(G.champs||[]).includes(cur)){await say(`Ferry Captain: The ByteNet border lock is still active. Nobody\'s ferry can leave ${REGIONS[cur]} until the network link is restored.`);await say('Ferry Captain: They say it lifts when a new Champion is crowned here...');return;}
  const opts=[0,1,2].filter(canTravel);if(!opts.length){await say('Ferry Captain: No routes are open right now.');return;}
  const r=await choose(opts.map(i=>REGIONS[i].toUpperCase()).concat(['CANCEL']),{x:120,y:20,w:110,prompt:'Ferry Captain: Where to?'});
  if(r<0||r>=opts.length)return;const to=opts[r];
  await say(`Ferry Captain: All aboard for ${REGIONS[to]}!`);await fadeTo(1,20);
  const pm=MAPS[PORTS[to]];const fp=pm.ferryPos||[5,5];loadMap(PORTS[to],fp[0],fp[1],'down');await fadeTo(0,20);
  if(to>0&&!G.flags['arrive'+to])await regionArrival(to);else autosave();
}
async function regionArrival(r){
  G.flags['arrive'+r]=1;
  await say('As the ship docks, every screen at the port flickers. "E06 // NETWORK BORDER LOCK" scrolls across them.');
  await say(`Port Officer: Welcome to ${REGIONS[r]}! Bad news, I\'m afraid. ByteNet can\'t carry data across the region border right now. Something keeps scrambling the link.`);
  await say('Port Officer: For safety, every Capture Orb that crosses the border is held in ByteNet Storage until the link is restored. That includes yours.');
  G.locked=(G.locked||[]).concat(G.party,G.box);G.party=[];G.box=[];
  await say(`${G.name}\'s Wyldkin were transferred to ByteNet Storage. They\'ll be released when ${REGIONS[r]}\'s link is restored.`);
  await say(`Port Officer: Rumor is the lock lifts once someone becomes Champion here. Until then... Professor ${PROF[r]} at the lab can lend you a partner.`);
  if(r===1){await say(G.flags.s3==='won'?'Port Officer: Funny thing. A ByteBound scientist came through here a while back, in a real hurry. Dr. Vasquez, her badge said.':'Port Officer: ByteBound\'s been shipping crates of Capture Orbs through here nonstop. Something called "Undertow."');}
  if(r===2){await say(G.flags.c4==='won'?'Port Officer: ByteBound moved everything up here after that mess in Coralmere. Whatever they\'re building, they\'re in a hurry.':'Port Officer: ByteBound practically owns Frostfell now. "Project Zero," the posters say. Nobody knows what it means.');}
  const rest=Object.values(MAPS).find(m=>m.spec&&m.spec.id===PORTS[r]);if(rest&&rest.healSpot)G.lastHeal=rest.healSpot;
  autosave();
}
function releaseLocked(){if(!(G.locked||[]).length)return 0;const n=G.locked.length;G.locked.forEach(m=>{healMon(m);G.box.push(m);});G.locked=[];return n;}
async function championWin(r){
  G.champs=G.champs||[];if(!G.champs.includes(r))G.champs.push(r);
  G.hof=G.hof||[];G.hof.push({r,t:G.time,team:G.party.map(m=>({sid:m.sid,lvl:m.lvl}))});
  await hallOfFame(r);
  const n=releaseLocked();if(n)await say(`The ByteNet border link for ${REGIONS[r]} is restored! ${n} Wyldkin were released from ByteNet Storage into your PC box.`);
  else await say(`The ByteNet border link for ${REGIONS[r]} is restored!`);
  if(r<2)await say(`The ferries out of ${REGIONS[r]} are running again. The ferry at ${MAPS[PORTS[r]].name} can now take you to ${REGIONS[r+1]}, and anywhere you\'ve already been.`);
  await say(`Professor ${PROF[r]} wants to see you at the lab. Legends across ${REGIONS[r]} are stirring, too...`);
  const h=MAPS[PORTS[r]];const rest=h&&h.healSpot?h.healSpot:null;
  await fadeTo(1,20);if(r===0){const hs=homeSpot();loadMap(hs.map,hs.x,hs.y,'down');}else{const lab=Object.keys(MAPS).find(k=>k.startsWith(PORTS[r]+'_lab'));const pm=MAPS[PORTS[r]];loadMap(PORTS[r],pm.ferryPos[0],pm.ferryPos[1],'down');}
  G.party.forEach(healMon);await fadeTo(0,20);
  if(r===2)await creditsScene();
  autosave();
}
function hallOfFame(r){return new Promise(res=>{let t=0;const el={full:1,bgc:'#201838',update(p){t++;if(t>60&&(p.has('a')||p.has('b'))){popUI(this);res();}},
  draw(c){c.fillStyle='#201838';c.fillRect(0,0,W,160);for(let i=0;i<40;i++){c.fillStyle=`rgba(255,230,140,${.3+.3*Math.sin(frame/20+i)})`;c.fillRect((i*37+frame*.3)%W,(i*23)%160,1,1);}
    text(c,`${REGIONS[r].toUpperCase()} HALL OF FAME`,120,8,'#f8d048',11,true,'center');text(c,`Champion ${G.name}`,120,24,'#ffffff',9,true,'center');
    G.party.forEach((m,i)=>{const x=10+(i%3)*76,y=40+Math.floor(i/3)*58;c.drawImage(monSpr(m).front,0,0,SPRX,SPRX,x+14,y,44,44);text(c,`${monName(m)} Lv${m.lvl}`,x+36,y+45,'#fff',7,true,'center');});
    if(t>60&&Math.floor(frame/30)%2)text(c,'A',230,150,'#f8d048',8,false,'right');}};SFX.lvl();pushUI(el);});}

// ---------- labs ----------
function ownedLine(sid){let s=SPECIES[sid];const fam=s.fam;return G.caught.some(c=>SPECIES[c].fam===fam);}
async function regionStarter(r){
  await say(`Professor ${PROF[r]}: You must be ${G.name}! Professor Hazel told me all about you. The border lock trapped your team, didn\'t it?`);
  await say(`Your friends Rowan and Wren got here an hour ago. Same story, their teams are locked too. So all three of you need new partners.`);
  let sid;
  const pk=eggKind(G.name);if(pk){await say(`Professor ${PROF[r]}: I'm afraid I only have three partners, and your friends...`);await eggGetsPartner(pk,r,'you');sid=eggPartnerId(pk,r);}
  else{await say(`These are the three partner Wyldkin of ${REGIONS[r]}. Go ahead, you pick first.`);
  sid=await chooseStarter(r);}
  const m=makeMon(sid,5);if(G.party.length<6)G.party.push(m);else G.box.push(m);addSeen(sid);addCaught(sid);G.flags['starter'+r]=1;
  await say(`${G.name} received ${SPECIES[sid].name}! A fresh start in ${REGIONS[r]}.`);
  await rivalPicks(r,sid);
  addItem('orb',5);await say(`Professor ${PROF[r]}: Take these Capture Orbs too. ${r===1?'Watch out for the Saltjack crew. They work for ByteBound now.':'Be careful. ByteBound\'s security is everywhere in Frostfell.'}`);
  const pm=MAPS[PORTS[r]];if(pm&&pm.healSpot)G.lastHeal=pm.healSpot;autosave();
}
// ---------- rivals: Rowan takes the partner strong against yours, Wren takes the one that's left ----------
function evolvedAt(sid,lvl){let s=sid;for(let i=0;i<3;i++){const e=SPECIES[s].evo;if(e&&e.lvl&&e.lvl<=lvl)s=e.to;else break;}return s;}
async function rivalPicks(r,sid){
  if(nuzOn()){G.nuz.active=false;await nuzNickAll();}else{const st=G.party[G.party.length-1];if(st)await offerNickname(st);}
  const ids=STARTERS.slice(r*3,r*3+3),f0=FR();let pool=ids.filter(s=>s!==sid),rsid=null,wsid=null;
  const take=s=>{pool=pool.filter(x=>x!==s);return s;};
  const rk=eggKind(f0.riv.name),wk=eggKind(f0.pal.name);if(rk)rsid=eggPartnerId(rk,r);if(wk)wsid=eggPartnerId(wk,r);
  const sm=smashedFriend(),fire=fireStarter(r);if(sm)take(fire);
  if(rsid==null){const k=ids.indexOf(sid);const counter=k>=0?ids[(k+1)%3]:null;rsid=take(pool.includes(counter)?counter:pool[0]);}
  if(wsid==null)wsid=take(pool[0]);
  G.rivals=G.rivals||{};G.rivals[r]={rowan:rsid,wren:wsid};if(r===0)G.rivalStarter=rsid;
  const prof=r===0?'Prof. Hazel':`Professor ${PROF[r]}`;
  for(const [w,n] of [['Rowan',f0.riv.name],['Wren',f0.pal.name]]){const kd=eggKind(n);if(kd)await eggGetsPartner(kd,r,w);}
  for(const [w,n] of [['Rowan',f0.riv.name],['Wren',f0.pal.name]]){const kd=eggKind(n);if(kd&&eggHates(kd))await say(hateLine(kd,w));}
  if(!rk)await say(`Rowan: Then I'll take ${SPECIES[rsid].name}!`);
  if(!wk)await say(`Wren: ${rk?'I\'ll take':'And that leaves'} ${SPECIES[wsid].name} for me. Hi there, little one!`);
  await say(`Wren: Okay, here's the deal. Winner stays on, just like when we were kids!`);
  await say(`Rowan: ${r===0?'':'Champion or not, '}I'm first! Come on, ${G.name}!`);
  const rowanBattle=()=>startBattle({trainer:{name:'Rowan',cls:'RIVAL',party:[[SPECIES[rsid].name,5]],reward:12,lose:'What?! I picked the wrong one!',look:LOOK.rival},noWhiteout:1});
  const wrenBattle0=()=>startBattle({trainer:{name:'Wren',cls:'RIVAL',party:[[SPECIES[wsid].name,5]],reward:12,lose:'Aww! You two always were the strong ones.',look:LOOK.wren},noWhiteout:1});
  const res=await rowanBattle();
  await healAll();await say(`${prof} healed everyone's Wyldkin.`);
  if(res==='win'){
    await say('Rowan: Hmph. Beginner\'s luck.');
    await say(`Wren: Winner stays on! ${G.name}, you're up against me now!`);
    const r2=await wrenBattle0();await healAll();
    if(r2==='win')await say(`Wren: Two wins in a row! ${prof.split(' ').pop()}, did you see that?`);else await say('Wren: I did it! Sorry, not sorry!');
  } else {
    await say('Rowan: Ha! Told you I\'d win!');
    if(sm==='riv')await say(`Rowan: ...Hey. You okay? Don\'t look like that. Losing\'s how you get stronger. Now get up.`);
    await say('Wren: Winner stays on! Rowan, you\'re mine!');
    const wWins=await labSpar(rsid,wsid);
    if(wWins)await say(`Wren's ${SPECIES[wsid].name} wins! Wren is the true winner!`);else await say(`Rowan's ${SPECIES[rsid].name} wins! Rowan is the true winner!`);
    await say(wWins?'Rowan: No way... Rematch later. Count on it.':'Wren: Aww. Next time, Rowan!');
    await say(`${prof} healed everyone's Wyldkin again.`);
    if(await yesno(`Wren: ${G.name}, want to battle me too?`)){const r2=await wrenBattle0();await healAll();
      if(r2==='win')await say('Wren: Okay, okay, you\'re good!');else await say('Wren: Hehe, I\'m on a roll!');}
    else await say('Wren: Next time, then!');
  }
  const bf=isBunny(FR().pal.name)?'Wren':isBunny(FR().riv.name)?'Rowan':null;
  if(bf&&r===0){await say(`${bf}: Aww, look at its little face! Don\'t you worry, sweetie, I\'ll take such good care of you.`);await say(`${bf}: Hey ${G.name}... have you ever noticed the TV static sometimes looks like it\'s smiling? N-never mind! Forget I said anything!`);}
  await say(r===0?`Wren: Remember when we used to pretend sticks were Wyldkin? Now they're real! I'll be training up ahead, ${G.name}.`:`Wren: New region, same three of us. I'll be training up ahead, ${G.name}.`);
  await say('Rowan: Don\'t get lost on Route 1 without me, okay? Kidding. Mostly. See you up ahead!');
  if(nuzOn()){G.nuz.active=true;G.party.forEach(healMon);await say('NUZLOCKE: The rules are now in effect. Good luck.',{style:'dark'});}
}
// Rowan and Wren's Wyldkin spar in the lab for a few seconds. Returns true if Wren wins.
function labSpar(rsid,wsid){
  // Wren's partner has the type edge over Rowan's, so Wren is favored, but anything can happen.
  const wWins=Math.random()<.65;
  return new Promise(res=>{let t=0;const hpR={v:1},hpW={v:1};const hits=[];
    // script 6 exchanges; loser hits 0 at the end
    for(let i=0;i<6;i++)hits.push({at:30+i*34,who:i%2?'r':'w'});
    const dmgL=[.3,.3,.4],dmgW=[.2,.22,.25];let nL=0,nW=0;
    const el={update(){t++;
      for(const h of hits)if(t===h.at){SFX.hit();const tgt=h.who==='w'?hpR:hpW;const tgtLoses=(tgt===hpR)===wWins;tgt.v=Math.max(0,tgt.v-(tgtLoses?dmgL[nL++]:dmgW[nW++]));}
      if(t===hits[5].at+24)SFX.bump();
      if(t>hits[5].at+70){popUI(el);res(wWins);}},
      draw(c){c.save();c.translate(0,MY);box(c,14,10,212,104,'dark');c.beginPath();c.rect(16,12,208,100);c.clip();text(c,'ROWAN',28,18,'#8fb8ff',8);text(c,'WREN',212,18,'#8fe0b0',8,true,'right');
        const dr=(sid,x,flip,hp,lunge,hit,gone)=>{if(gone>0)c.globalAlpha=Math.max(0,1-gone/30);c.save();c.translate(x+(flip?64:0)+lunge,34+(gone>0?gone:0));if(flip)c.scale(-1,1);if(!(hit>0&&hit%2))c.drawImage(((sid===rsid&&isBunny(FR().riv.name))||(sid===wsid&&isBunny(FR().pal.name))?pinkSpriteOf(sid):spriteOf(sid)).front,0,0,SPRX,SPRX,0,0,64,64);c.restore();c.globalAlpha=1;};
        let lr=0,lw=0,hr=0,hw=0;for(const h of hits){const d=t-h.at;if(d>=-8&&d<0){if(h.who==='r')lr=6;else lw=-6;}if(d>=0&&d<10){if(h.who==='w')hr=10-d;else hw=10-d;}}
        const fin=hits[5].at+24;const gr=wWins&&t>fin?t-fin:0,gw=!wWins&&t>fin?t-fin:0;
        dr(rsid,30,true,hpR.v,lr,hr,gr);dr(wsid,146,false,hpW.v,lw,hw,gw);
        const bar=(x,v)=>{c.fillStyle='#202020';c.fillRect(x,26,64,5);c.fillStyle=v>.5?'#48d048':v>.2?'#e0c030':'#e04040';c.fillRect(x+1,27,62*v,3);};bar(30,hpR.v);bar(146,hpW.v);
        text(c,'VS',120,62,'#f8d048',10,true,'center');c.restore();}};
    pushUI(el);});
}
const WREN_SPOTS=[['route2','route3','route6'],['route22','route25','route27'],['route32','route34','route37']];
const WREN_LINES=[
 ['I caught my first wild Wyldkin! Want to see how strong my team is?','Wow, you\'re good! I\'ll keep training.','Yay! My first trainer win!'],
 ['I\'ve been studying type matchups. Let\'s test my notes!','My notes said I\'d win... I need better notes!','Ha! The notes were right!'],
 ['I\'ve seen so many Wyldkin out here. My team is ready for anything!','You really are something. Good luck with the League!','I won! I can\'t believe it!']];
async function wrenBattle(r,i){
  G.flags[`wren${r}_${i}`]=1;const wsid=G.rivals[r].wren;
  const enc=(MAPS[WREN_SPOTS[r][i]].enc||{}).grass||[];const top=enc.reduce((a,e)=>Math.max(a,e[2]||0),0);
  const L=i===0?Math.max(7,top+1):Math.max(8,top+2);
  let party=i===0?[...pickTeam(null,L-2,1,'wren'+r),[SPECIES[evolvedAt(wsid,L)].name,L]]:[...pickTeam(null,L-1,i+1,'wren'+r+i),[SPECIES[evolvedAt(wsid,L+1)].name,L+1]];
  let [intro,lose,win]=WREN_LINES[i];
  if(smashedTrainer('Wren'))[intro,lose,win]=[['You again. Let\'s see if you actually trained or just wandered around picking flowers.','...Okay, that was good. Don\'t let it go to your head.','Told you. Your type matchups are a mess. Come find me when you fix them.'],['Heard ByteBound\'s been on your case. Good. Let\'s make sure you can handle it.','Fine. You\'re ready. Mostly. Go wreck them.','Not good enough yet. Heal up and try again. I\'m not going anywhere.'],['Last check before the League. I\'m not going easy, so don\'t ask.','You\'re strong. Annoyingly strong. ...I\'m proud of you, okay? Never repeating that.','You\'ll get there. Rest your team. I mean it.']][i];
  await say(`Wren: ${G.name}! ${intro}`);
  const res=await startBattle({trainer:{name:'Wren',cls:'RIVAL',party,reward:i===0?10:16+i*6,lose,look:LOOK.wren},noWhiteout:i===0?1:0});
  if(res!=='win'){await say(`Wren: ${win}`);if(i===0)await healAll();}
  autosave();
}
STORY_AFTER_BUILD.push(()=>{
  WREN_SPOTS.forEach((ids,r)=>ids.forEach((id,i)=>{const m=MAPS[id];if(!m)return;
    const e={cond:()=>!!(G.rivals&&G.rivals[r])&&!G.flags[`wren${r}_${i}`]&&(i===0||G.flags[`wren${r}_${i-1}`]),run:()=>wrenBattle(r,i)};
    m.onEnter=[].concat(m.onEnter||[],e);}));
});
async function postChampGift(r){
  const key='gift'+r;if(G.flags[key]||!(G.champs||[]).includes(r))return false;
  const trio=STARTERS.slice(r*3,r*3+3).filter(s=>!ownedLine(s));G.flags[key]=1;
  if(!trio.length){await say(`Professor ${PROF[r]}: You already have every ${REGIONS[r]} partner! Remarkable. Wild ones have been spotted in the tall grass too, now that you\'re Champion.`);return true;}
  await say(`Professor ${PROF[r]}: Champion! You\'ve earned something special. The ${REGIONS[r]} partners you didn\'t choose have been waiting for a good trainer.`);
  await say(`And here\'s some news: now that you\'re Champion, wild partner Wyldkin of ${REGIONS[r]} have been spotted in the tall grass. They\'re rare, so keep your eyes open!`);
  for(const s of trio){const m=makeMon(s,10);addCaught(s);if(G.party.length<6)G.party.push(m);else G.box.push(m);await say(`${G.name} received ${SPECIES[s].name}!`);}
  return true;
}
function labRivals(r){return[{id:'rowan_lab'+r,x:3,y:4,dir:'up',look:LOOK.rival,cond:()=>!G.flags['starter'+r],text:'Rowan: The border lock took my whole team. Even my Champion team! Go talk to the Professor so we can pick new partners.'},
  {id:'wren_lab'+r,x:7,y:4,dir:'up',look:LOOK.wren,cond:()=>!G.flags['starter'+r],text:'Wren: Starting over in a new region? Honestly, I\'m kind of excited! New Wyldkin to meet!'}];}
function profNpc(r,look){return{id:'prof'+r,x:5,y:2,dir:'down',look,run:async()=>{
  if(!G.flags['starter'+r]){await regionStarter(r);return;}
  if(await postChampGift(r))return;
  await say(`Professor ${PROF[r]}: Your CODEX shows ${G.seen.length} seen and ${G.caught.length} caught out of ${SPECIES.length}. ${G.caught.length>=SPECIES.length?'Complete! You\'ve done what no trainer has ever done!':'Keep exploring!'}`);}};}
STORY_LAB.coralport=()=>[profNpc(1,LOOK.ondine),...labRivals(1),{id:'aide1',x:8,y:6,dir:'left',look:LOOK.aide,text:'Coralmere Wyldkin love the water. Try fishing off any dock or shore with a Fishing Rod!'}];
STORY_LAB.frostharbor=()=>[profNpc(2,LOOK.linnea),...labRivals(2),{id:'aide2',x:8,y:6,dir:'left',look:LOOK.aide,text:'Frostfell\'s wild Wyldkin come from all three regions. It\'s the best place to fill your CODEX.'}];

// ---------- misc talkers ----------
async function museumTalk(){
  if(G.flags.fossil){await say('Curator: Ancient Wyldkin restored from fossils. Imagine what else is buried in these mountains!');return;}
  await say('Curator: Welcome to the Emberfall Museum! We\'ve restored two ancient Wyldkin from fossils. One of them could use a trainer. Which would you like?');
  const r=await choose(['SPIRASHELL','TRILOBIT'],{x:150,y:40,w:86,cancel:false});const nm=r===0?'Spirashell':'Trilobit';
  const m=makeMon(SP_BY[nm].id,25);addCaught(m.sid);if(G.party.length<6)G.party.push(m);else G.box.push(m);G.flags.fossil=1;
  await say(`${G.name} received ${nm}! The other one is said to still live deep in Victory Cave.`);
}
async function legendTalk(n){
  const sp=SPECIES[n.legend.sid];
  await say(`${sp.name} is watching you silently...`);
  const mon=makeMon(n.legend.sid,n.legend.lvl);
  const r=await startBattle({wild:mon,legend:1});
  if(r==='caught'){G.flags['legend_'+sp.name]=1;refreshNPCs();}
  else if(r==='win')await say(`${sp.name} vanished... but its presence lingers. It may return.`);
}
async function fishAt(){
  const enc=MAP.enc&&MAP.enc.fish;
  if(!(G.keys||[]).includes('Fishing Rod')){await say('The water is deep and blue. With a Fishing Rod, you could try fishing here.');return;}
  if(!enc||!enc.length){await say('It doesn\'t look like anything lives here.');return;}
  if(!G.party.some(m=>m.hp>0)){await say('Your Wyldkin are too tired to help reel anything in.');return;}
  await say(`${G.name} cast the line...`,{auto:40});
  if(Math.random()<.3){await say('Not even a nibble...');return;}
  await say('Oh! Something\'s biting!',{auto:30});
  const mon=rollEncounter(enc.filter(e=>e[3]>0));await startBattle({wild:mon});
}

// ---------- ALDERA: rival, rod, share charm, Data Center ----------
STORY_AFTER_BUILD.push(()=>{
  // fishing rod giver on Route 4
  const f=BUILT.route4.pathSpots;if(f&&f.length){const[x,y]=f[Math.floor(f.length/3)];MAPS.route4.npcs.push({id:'rodguy',x,y,dir:'down',look:LOOK.fisher,run:async()=>{
    if((G.keys||[]).includes('Fishing Rod')){await say('Fisherman: Try fishing anywhere there\'s water. Even town ponds have something!');return;}
    await say('Fisherman: You look like a trainer who\'d appreciate the finer things. Here, take my spare rod!');giveKey('Fishing Rod');SFX.lvl();await say(`${G.name} received the FISHING ROD! Face any water and press A to fish.`);}});}
  // share charm in Lumenfield
  const ls=BUILT.lumenfield.pathSpots;if(ls&&ls.length){const[x,y]=ls[ls.length-1];MAPS.lumenfield.npcs.push({id:'shareaide',x,y,dir:'down',look:LOOK.aide,run:async()=>{
    if((G.keys||[]).includes('Share Charm')){await say('Aide: With the Share Charm, Wyldkin that don\'t battle still learn half as much. Professor Hazel\'s idea!');return;}
    await say(`Aide: ${G.name}! Professor Hazel asked me to give you this. It lets your whole team share experience.`);giveKey('Share Charm');SFX.lvl();await say(`${G.name} received the SHARE CHARM!`);}});}
  // rival 3 on route 7
  MAPS.route7.onEnter={cond:()=>!G.flags.rival3&&G.flags.rival2,run:async()=>{G.flags.rival3=1;
    await say('Rowan: Hey! I knew you\'d come this way. I\'ve been training on the mountain. Let\'s see who\'s stronger now!');
    const rs=G.rivalStarter||STARTERS[1];const mid=SPECIES[rs].evo?SPECIES[rs].evo.to:rs;
    const r=await startBattle({trainer:{name:'Rowan',cls:'RIVAL',party:[['Galeraptor',38],['Gnawlord',37],['Cragmaw',37],[SPECIES[mid].name,40]],reward:30,lose:'Again?! How do you keep doing that?',look:LOOK.rival}});
    if(r==='win')await say('Rowan: The League is past Saltmarsh Harbor. I\'ll be waiting for you there. Don\'t keep me waiting!');}};
});
STORY_FAC.datacenter={w:15,h:12,core:1,gate:()=>!!G.flags.s3,gateText:'A ByteBound guard blocks the door: "The Data Center is closed to the public. ...Wait, aren\'t you the one from the Ferrowick relay? Get lost!" (Something bigger needs to happen first.)',
 npcs:[bbTrainer('dc_g1',2,8,'right',LOOK.bb_sec,'Tobin','BB SECURITY',[['Gnawlord',33],['Venomamba',33]],'You\'re that trainer! Hale wants you stopped!'),
   bbTrainer('dc_g2',12,5,'left',LOOK.bb_merc,'Sly','MERCENARY',[['Nightvixen',34],['Duskwing',34]],'Rook says hi. Actually, he doesn\'t.'),
   bbTrainer('dc_g3',2,3,'right',LOOK.bb_sci,'Ada','BB SCIENTIST',[['Coilcluster',34],['Gearhulk',35]],'The data! You can\'t have the data!'),
   {id:'dc_hale',x:7,y:3,dir:'down',los:4,look:LOOK.hale,cond:()=>!G.flags.a4,storyRun:a4Event},
   {id:'dc_eng',x:11,y:9,dir:'left',look:LOOK.engineer,run:engineerTalk}]};
async function a4Event(n){
  if(G.flags.a4)return;if(n&&n.excl!=null){n.excl=40;await wait(40);}player.dir='up';
  const tether=G.flags.s3==='lost';
  await say(tether?'Commander Hale: The Tether network is humming along nicely, thanks to you. Every Rest Center in Aldera pays us now.':'Commander Hale: You cost us Tether. Vasquez ran off to Coralmere, but I stayed to salvage what\'s left.');
  await say('Commander Hale: This Data Center holds every byte of Tether research. Once it\'s uploaded, ByteBound won\'t need Aldera anymore.');
  await say('Commander Hale: I won\'t lose to you twice. Specimens, deploy!');
  const party=[['Gnawlord',38],['Venomamba',38],['Steelhawk',40],['Rhinoquake',40]];if(tether)party.push(['Coilcluster',41]);
  const r=await storyBattle({name:'Hale',cls:'COMMANDER',party,reward:80,lose:'...Fine. Take the Data Center. ByteBound has other plans.',look:LOOK.hale});
  if(r==='win'){G.flags.a4='won';await say('Commander Hale: Upload aborted. You\'ve cut Aldera out of ByteBound\'s network. Undertow will have to start from nothing.');
    if(G.flags.s3==='lost'){G.flags.tetherOff=1;await say('The Data Center\'s servers go dark. All across Aldera, the Tether network shuts down. Rest Centers are free again!');}
    await say('Commander Hale: Enjoy it while it lasts.');}
  else{G.flags.a4='lost';await say('Commander Hale: Upload complete. The Tether data is on its way to Coralmere. Undertow thanks you.');await say('(ByteBound\'s Coralmere operation will be stronger because of this.)');}
  refreshNPCs();autosave();
}
async function engineerTalk(){
  if(!G.flags.a4){await say('Engineer: Psst. I don\'t like what Hale\'s doing either. Stop him, and I\'ll make it worth your while.');return;}
  if(G.flags.pixelon){await say('Engineer: Pixelon was the first program that ever asked me a question. Take good care of it.');return;}
  await say('Engineer: I\'m quitting ByteBound. Before I go... this little one was going to be wiped. Its file says "program," "it," "asset." But it\'s more than that. Will you take it?');
  const m=makeMon(SP_BY.Pixelon.id,30);addCaught(m.sid);if(G.party.length<6)G.party.push(m);else G.box.push(m);G.flags.pixelon=1;SFX.lvl();await say(`${G.name} received Pixelon!`);
}
STORY_FAC.sealedlab={w:11,h:10,gate:()=>(G.champs||[]).includes(0),gateText:'The door is sealed with a rusted ByteBound lock. A faded sign reads: "Authorized Champions only."',
 npcs:[{id:'legend_Psytron',x:5,y:2,dir:'down',legend:{sid:0,lvl:70},cond:()=>!G.flags.legend_Psytron,run:legendTalk},{id:'sl_note',x:2,y:6,dir:'right',look:LOOK.engineer,cond:()=>false,text:''}]};
STORY_AFTER_BUILD.push(()=>{const cz=MAPS.polarvault.npcs.find(n=>n.id==='legend_Cosmion');if(cz)cz.legend.sid=SP_BY.Cosmion.id;STORY_FAC.sealedlab.npcs[0].legend.sid=SP_BY.Psytron.id;MAPS.sealedlab.npcs[0].legend.sid=SP_BY.Psytron.id;
  MAPS.sealedlab.signs={'1,1':'LAB LOG: "Subject is stable. It ignores commands. It watches the monitors as if it\'s reading them." The rest of the log is corrupted.'};});

// ---------- CORALMERE: Project Undertow ----------
STORY_AFTER_BUILD.push(()=>{
  MAPS.coralport.onEnter={cond:()=>false,run:async()=>{}};
  // Pip's cousin
  const cs=BUILT.coralport.pathSpots;if(cs&&cs.length){const[x,y]=cs[Math.floor(cs.length/2)];MAPS.coralport.npcs.push({id:'cousin',x,y,dir:'down',look:LOOK.cousin,run:async()=>{
    if(G.flags.s1==='won'||G.flags.pipBack){if(!G.flags.cousinGift){G.flags.cousinGift=1;await say('Girl: You\'re the one who saved my cousin\'s Fuzzbit, Pip! She wrote me all about you! Please, take these!');addItem('ultraorb',3);addItem('hypertonic',2);SFX.lvl();await say(`${G.name} received 3 Ultra Orbs and 2 Hyper Tonics!`);}
      else await say('Girl: My cousin says Pip has gotten so fat and happy. Thank you again!');}
    else await say('Girl: My cousin in Brookvale lost her Fuzzbit to ByteBound. She hasn\'t stopped crying. I hate them.');}});}
  MAPS.route21.onEnter={cond:()=>!G.flags.c1&&G.flags.starter1,run:c1Event};
  MAPS.sunbask.onEnter={cond:()=>!G.flags.c2&&G.flags.starter1,run:c2Event};
});
async function c1Event(){
  await say('Saltjack Mercenary: Well, well. A new trainer, fresh off the boat. ByteBound pays good money for "specimens," you know.');
  await say('Gull: Name\'s Gull. The Saltjack crew runs these beaches now. Hand over your Capture Orbs and nobody gets wet.');
  const extra=G.flags.a4==='lost'?[['Coilorb',8]]:[];
  const r=await storyBattle({name:'Gull',cls:'SALTJACK',party:[['Gullip',6],['Crabbit',7]].concat(extra),reward:30,lose:'Arr, fine! Keep your trinkets!',look:LOOK.saltjack});
  if(r==='win'){G.flags.c1='won';await say('Gull: The Captain\'s gonna hear about this. Mara Quill doesn\'t like losing.');addItem('supertonic',2);await say(`Gull dropped 2 Super Tonics as he ran!`);}
  else{G.flags.c1='lost';const n=G.bag.orb||0;G.bag.orb=0;const fee=Math.floor(G.money/3);G.money-=fee;await say(`Gull took ${n} Capture Orbs and $${fee}!`);await say('Gull: Pleasure doing business! Welcome to Coralmere!');}
  autosave();
}
async function c2Event(){
  await say('Villager: Help! ByteBound security and the Saltjacks are seizing the whole fishing fleet!');
  await say('Lieutenant Brine: Under Project Undertow, every boat in Sunbask is now ByteBound property. We need them to lay cable.');
  const r=await storyBattle({name:'Brine',cls:'SALTJACK LT.',party:[['Snapjaw',22],['Stormgull',22],['Clawdron',24]],reward:40,lose:'You haven\'t seen the last of the Saltjacks!',look:LOOK.saltjack});
  if(r==='win'){G.flags.c2='won';await say('Villagers cheer as the Saltjacks retreat to their boats.');await say('Village Elder: You saved our fleet! The supply shop will give you a discount from now on.');G.flags.sunbaskDiscount=1;}
  else{G.flags.c2='lost';await say('The Saltjacks tow away the fishing boats. Sunbask falls quiet.');await say('(Sunbask\'s supply shop was requisitioned by ByteBound. It\'s closed now.)');}
  autosave();
}
STORY_FAC.cablestation={w:15,h:12,core:1,gate:()=>regionBadges(1)>=4,gateText:'Saltjack Guard: The Cable Station is off limits. Come back when you\'ve got four Coralmere badges. Ha! As if.',
 npcs:[bbTrainer('cs_g1',2,8,'right',LOOK.saltjack,'Barnacle','SALTJACK',[['Spikurchin',30],['Snapjaw',30]],'Nobody gets near the cables!'),
   bbTrainer('cs_g2',12,5,'left',LOOK.bb_sec,'Vance','BB SECURITY',[['Steelhawk',31],['Clawdron',31]],'Undertow is almost online. Turn back!'),
   {id:'cs_boss',x:7,y:3,dir:'down',los:4,look:LOOK.vasquez,cond:()=>!G.flags.c3,storyRun:c3Event}]};
STORY_AFTER_BUILD.push(()=>{if((MAPS.cablestation||{}).npcs){MAPS.cablestation.npcs.forEach(n=>{if(n.id.startsWith('cs_g'))n.cond=()=>!((G.keys||[]).includes('Tether Data'))&&!G.flags.c3;});}});
async function c3Event(n){
  if(G.flags.c3)return;if(n){n.excl=40;await wait(40);}player.dir='up';
  const vas=G.flags.s3==='won';const name=vas?'Vasquez':'Imre';
  if((G.keys||[]).includes('Tether Data'))await say('(Your TETHER DATA had the station\'s access codes. You walked right past the guards!)');
  await say(vas?'Dr. Vasquez: You again! You followed me across the sea? Undertow is Tether perfected. The ocean cables carry every creature\'s energy straight to the vault.':'Dr. Imre: Remember me? Whisperwood? I got promoted. Undertow runs on my designs now!');
  const party=vas?[['Lanternfin',33],['Coralord',33],['Gearhulk',34],['Psionarch',35]]:[['Coilcluster',32],['Gearhulk',33],['Lanternfin',34]];
  if(G.flags.s1==='lost'&&!G.flags.pipBack)party.unshift(['Burrowbun',32]);
  const r=await storyBattle({name,cls:'BB SCIENTIST',party,reward:60,lose:'My cables... my beautiful cables...',look:vas?LOOK.vasquez:LOOK.bb_sci});
  if(r==='win'){G.flags.c3='won';await say('You yanked the main relay. Sparks fly as the undersea cables go dead.');await say(`${name}: The Deep Vault has its own power... Quill will finish this.`);giveKey('Cable Key');await say(`${G.name} obtained the CABLE KEY!`);}
  else{G.flags.c3='lost';G.confiscated=G.confiscated||[];await say(`${name}: Your Wyldkin\'s energy readings are exceptional. I\'ll be keeping one.`);
    if(G.party.length>1){const i=1+Math.floor(Math.random()*(G.party.length-1));const m=G.party.splice(i,1)[0];G.confiscated.push(m);await say(`${name} confiscated ${monName(m)}!`);}
    await say('The cables hum with stolen energy. Undertow grows stronger.');}
  refreshNPCs();autosave();
}
STORY_FAC.deepvault={w:15,h:14,core:1,gate:()=>regionBadges(1)>=6,gateText:'Undertow Security: The Deep Vault is sealed. Only six-badge trainers have the clearance... and you don\'t.',
 npcs:[bbTrainer('dv_g1',2,10,'right',LOOK.bb_sec,'Marlo','BB SECURITY',[['Steelhawk',40],['Tidedragon',40]],'Captain Quill said no visitors.'),
   bbTrainer('dv_g2',12,7,'left',LOOK.saltjack,'Pike','SALTJACK',[['Razorshark',40],['Spikurchin',41]],'You beat Gull and Brine? Not me.'),
   bbTrainer('dv_g3',2,4,'right',LOOK.bb_sci,'Coral','BB SCIENTIST',[['Gearhulk',41],['Lanternfin',41]],'The vault is almost full!'),
   {id:'dv_quill',x:7,y:3,dir:'down',los:4,look:LOOK.quill,cond:()=>!G.flags.c4,storyRun:c4Event}]};
async function c4Event(n){
  if(G.flags.c4)return;if(n){n.excl=40;await wait(40);}player.dir='up';
  await say('Captain Mara Quill: So you\'re the trainer my crew can\'t stop talking about. I run Undertow\'s security. This vault holds the stored energy of every orb in Coralmere.');
  if(G.flags.c3==='won')await say('Captain Quill: You cut our cables, so the vault is running on reserves. Doesn\'t matter. I don\'t need the vault to beat you.');
  else await say('Captain Quill: The cables are pumping at full power. Can you feel it? Every Wyldkin in Coralmere, working for ByteBound.');
  const party=[['Razorshark',44],['Steelhawk',44],['Tidedragon',45],['Clawdron',45]];
  if(G.flags.c3!=='won')party.push(['Tyrantrock',46]);if(G.flags.a4==='lost')party.push(['Coilcluster',45]);if(G.flags.c1==='lost')party[0][1]+=2;
  const r=await storyBattle({name:'Quill',cls:'CAPTAIN',party,reward:100,lose:'...Abandon the vault. Everyone, to the ships. We regroup in Frostfell.',look:LOOK.quill});
  if(r==='win'){G.flags.c4='won';await say('The Deep Vault\'s doors grind open. Stored energy pours back into Coralmere\'s orbs and rest centers.');
    await say('Captain Quill: Director Sable won\'t be happy. Project Zero was supposed to have Coralmere\'s energy... Now it\'ll have to make do without it.');
    if(G.flags.c3==='lost'){await say('You found a storage pod in the vault! It holds the Wyldkin ByteBound confiscated at the Cable Station.');const back=(G.confiscated||[]).splice(-1,1);back.forEach(m=>{healMon(m);G.box.push(m);});if(back.length)await say(`${monName(back[0])} was returned to your PC box!`);}}
  else{G.flags.c4='lost';G.confiscated=G.confiscated||[];await say('Captain Quill: The vault is full. Coralmere\'s energy is ours, and Project Zero gets all of it.');
    if(G.party.length>1){const i=1+Math.floor(Math.random()*(G.party.length-1));const m=G.party.splice(i,1)[0];G.confiscated.push(m);await say(`Quill confiscated ${monName(m)}!`);}
    await say('(Rest Centers across Coralmere now charge a ByteBound network fee.)');}
  refreshNPCs();autosave();
}

// ---------- FROSTFELL: Project Zero ----------
STORY_AFTER_BUILD.push(()=>{
  MAPS.route32.onEnter=[{cond:()=>!G.flags.f1&&G.flags.starter2,run:f1Event}].concat(MAPS.route32.onEnter||[]);
  MAPS.deepmine.onEnter={cond:()=>!G.flags.f2&&G.flags.starter2,run:f2Event};
  // league closed until climax
  const lg=MAPS.frostleague;if(lg)(lg.triggers=lg.triggers||[]);
  const vp=MAPS.victorypeak;if(vp)vp.onEnter={cond:()=>!G.flags.f4,run:async()=>{await say('A ByteBound barricade blocks the cave! A sign reads: "CLOSED BY ORDER OF PROJECT ZERO."');await say('(ByteBound\'s Polar Vault in Tidegate must be dealt with first.)');const w=MAPS.victorypeak.warps[0];const back=MAPS[w.to].warps.find(x=>x.to==='victorypeak');await warpTo(w.to,back?back.x:w.tx,(back?back.y:w.ty)+1,'down');}};
});
async function f1Event(){
  await say('ByteBound Security: Halt! This is a Project Zero checkpoint. All travelers must submit their Wyldkin for scanning.');
  await say('Sergeant Kade: Scanning is mandatory. Resistance will be noted in your file.');
  const party=[['Snarlpup',15],['Ironling',16],['Sparkpup',16]];if(G.flags.a4==='lost')party.push(['Coilorb',16]);
  const r=await storyBattle({name:'Kade',cls:'BB SERGEANT',party,reward:40,lose:'...Noted. In your file. In red.',look:LOOK.kade});
  if(r==='win'){G.flags.f1='won';await say('Sergeant Kade: You\'re cleared to pass. Unofficially. I didn\'t see you.');}
  else{G.flags.f1='lost';const fee=Math.floor(G.money/2);G.money-=fee;await say(`Sergeant Kade fined you $${fee} for "resisting a scan." Your name is flagged in ByteBound\'s system now.`);}
  autosave();
}
async function f2Event(){
  const respect=G.flags.rook==='won';
  await say(respect?'Rook: Well, if it isn\'t the kid from Whisperwood. ByteBound pays triple up here. Still, I owe you a rematch.':G.flags.s2?'Rook: You again. The kid who couldn\'t beat me in Whisperwood. ByteBound pays triple up here.':'Rook: Name\'s Rook. Mercenary. ByteBound pays triple up here, so I go where the money is.');
  await say('Rook: These miners dig ore for the Polar Vault around the clock. Nobody leaves. Contract says so.');
  const r=await storyBattle({name:'Rook',cls:'MERCENARY',party:[['Nightvixen',23],['Venomamba',23],['Phantomist',24],['Shadowolf',25]],reward:60,lose:'Hah... You\'re the real deal, kid.',look:LOOK.rook});
  if(r==='win'){G.flags.f2='won';await say('Rook: Contract\'s void. I don\'t fight for people who chain up miners. The miners are free to go.');
    await say('Rook: If you ever storm the Polar Vault... call me. I\'ll keep the guards busy.');G.flags.rookAlly=1;}
  else{G.flags.f2='lost';await say('Rook: Go home, kid. The mine stays open. ByteBound gets its ore.');await say('(Voltwick\'s power keeps flickering. The mine feeds the vault.)');}
  autosave();
}
STORY_FAC.observatory={w:15,h:12,core:1,gate:()=>regionBadges(2)>=5,gateText:'Observatory Guard: The Aurora Observatory is closed for "research." Five badges, minimum, for a visitor pass.',
 npcs:[bbTrainer('ob_g1',2,8,'right',LOOK.bb_sci,'Nils','BB SCIENTIST',[['Prismite',44],['Coilcluster',44]],'The aurora is the perfect antenna!'),
   bbTrainer('ob_g2',12,5,'left',LOOK.bb_sec,'Bryn','BB SECURITY',[['Rimewolf',45],['Ironplate',45]],'Director Sable\'s orders: nobody gets in.'),
   {id:'ob_boss',x:7,y:3,dir:'down',los:4,look:LOOK.vasquez,cond:()=>!G.flags.f3,storyRun:f3Event}]};
async function f3Event(n){
  if(G.flags.f3)return;if(n){n.excl=40;await wait(40);}player.dir='up';
  await say('Dr. Vasquez: Three regions. You\'ve followed me across three regions. Do you know what Project Zero is?');
  await say('Dr. Vasquez: The aurora up here is a natural antenna. Zero uses it to link every ByteBound system at once: every orb, every PC, every CODEX. One network, owned completely.');
  await say('Dr. Vasquez: Director Sable says it will finally close the gaps the 27-Alpha incident left. I used to believe that. Now... prove me wrong.');
  const r=await storyBattle({name:'Vasquez',cls:'LEAD SCIENTIST',party:[['Psionarch',50],['Coralord',50],['Gearhulk',51],['Prismite',51],['Steelclaw',52]],reward:100,lose:'...Then maybe Zero is wrong after all.',look:LOOK.vasquez});
  if(r==='win'){G.flags.f3='won';await say('Dr. Vasquez: The aurora relay is down. Zero will have to run on the Vault\'s own power.');
    await say('Dr. Vasquez: Here. The Polar Vault\'s access codes. I\'m done with ByteBound. When you face Sable... I\'ll be there to patch up your team.');giveKey('Vault Codes');await say(`${G.name} obtained the VAULT CODES!`);}
  else{G.flags.f3='lost';await say('Dr. Vasquez: The aurora relay is online. Zero is nearly complete.');await say('(The northern lights flicker like a broken screen. Project Zero grows stronger.)');}
  refreshNPCs();autosave();
}
STORY_FAC.polarvault={w:15,h:14,core:1,gate:()=>regionBadges(2)>=8,gateText:'Vault Security: The Polar Vault requires all eight Frostfell badges just to approach the door. Not that you\'ll get past it.',
 npcs:[{id:'pv_sable',x:7,y:3,dir:'down',look:LOOK.sable,cond:()=>G.flags.f4!=='won'&&!(G.flags.f4==='lost'&&!(G.champs||[]).includes(2)),run:f4Event},
   {id:'legend_Cosmion',x:3,y:6,dir:'down',legend:{sid:0,lvl:65},cond:()=>G.flags.f4==='won'&&!G.flags.legend_Cosmion&&(G.champs||[]).includes(2),run:legendTalk},
   {id:'pv_after',x:7,y:6,dir:'down',look:LOOK.engineer,cond:()=>G.flags.f4==='won',text:'Technician: The vault is empty now. Everything ByteBound took has been returned. It\'s... quiet without the hum.'}]};
async function f4Event(){
  const redo=G.flags.f4==='lost';const L=lostCount();
  await say(redo?'Director Sable: Back for another try, Champion? Zero has been running for weeks. It won\'t stop for you.':'Director Sable: So this is the trainer who unraveled Tether and Undertow. Welcome to the heart of ByteBound.');
  await say('Director Sable: Every Capture Orb ever sold. Every Rest Center. Every PC. With Zero online, ByteNet becomes whole again, and it answers only to ByteBound.');
  await say('Director Sable: Since 27-Alpha, the network has had holes. Messages from nowhere. Static. A faulty process wandering free. Zero fixes all of it, permanently.');
  if(L>0)await say(`Director Sable: And thanks to you, Zero is ${L>=5?'overflowing with':L>=3?'well stocked with':'running on'} the energy we gathered along the way.`);
  const gaunt=[];
  if(G.flags.f1==='lost')gaunt.push({name:'Kade',cls:'BB SERGEANT',party:[['Shadowolf',52],['Ironfort',52],['Stormhound',53]],look:LOOK.kade});
  if(!G.flags.rookAlly)gaunt.push({name:'Rook',cls:'MERCENARY',party:[['Nightvixen',53],['Shadowolf',53],['Nightmaw',54],['Venomamba',53]],look:LOOK.rook});
  else await say('Rook: (bursting through a side door) Told you I\'d keep the guards busy! Go, kid!');
  gaunt.push({name:'Quill',cls:'CAPTAIN',party:[['Razorshark',54],['Steelhawk',54],['Tidedragon',55],['Tyrantrock',55]].concat(G.flags.c4==='lost'?[['Leviaspout',55]]:[]),look:LOOK.quill});
  if(G.flags.a4!=='won')gaunt.push({name:'Hale',cls:'COMMANDER',party:[['Gnawlord',54],['Rhinoquake',55],['Steelhawk',55],['Coilcluster',55]],look:LOOK.hale});
  const sl=58+L;gaunt.push({name:'Sable',cls:'DIRECTOR',party:[['Steeltitan',sl],['Abyssion',sl-3],['Gemshade',sl-1],['Skydragon',sl],['Ironfort',sl-1]].concat(L>=4?[['Coilcluster',sl]]:[]),look:LOOK.sable,lose:'...The network... is free?',final:1});
  for(const g of gaunt){
    if(g.final&&G.flags.f3==='won'){await say('Dr. Vasquez: (rushing in) Hold still, I\'ve got you!');await healAll(true);await say('Your team was fully healed!');}
    await say(`${g.name}: You won\'t get any further!`);
    const r=await storyBattle({name:g.name,cls:g.cls,party:g.party,reward:g.final?300:60,lose:g.lose||'Go on, then.',look:g.look});
    if(r!=='win'){G.flags.f4='lost';await say('Director Sable: It\'s over. Project Zero: ONLINE.');await say('Across all three regions, every screen flickers at once. E06. E06. E06.');
      await say('(ByteBound now controls ByteNet. The Frostfell League is still independent... Become Champion, and the resistance will help you try again.)');refreshNPCs();autosave();return;}
  }
  G.flags.f4='won';
  await say('Director Sable: Impossible... The core is failing. Zero is collapsing!');
  await say('The Polar Vault shudders. Light pours out of thousands of stored Capture Orbs as their energy returns to where it came from.');
  const back=(G.confiscated||[]).splice(0);back.forEach(m=>{healMon(m);G.box.push(m);});
  if(back.length)await say(`Inside the vault, you find ${back.map(monName).join(', ')}! Every Wyldkin ByteBound confiscated from you has been returned to your PC box.`);
  await say('Director Sable is led away by Frostfell\'s rangers. ByteBound\'s board announces a "full internal review."');
  await say('On the vault\'s last working screen, a scrambled message appears: "...RELAY CLEAR // THANK YOU //". It isn\'t signed. No one knows who sent it.');
  G.flags.zeroDown=1;refreshNPCs();autosave();
}

// ---------- credits ----------
function creditsScene(){return new Promise(res=>{const lines=['W Y L D B O U N D','',`Champion of ${REGIONS.join(', ')}`,'',`Trainer: ${G.name}`,`CODEX: ${G.caught.length} / ${SPECIES.length}`,`Play time: ${fmtTime(G.time)}`,'',
  G.flags.f4==='won'?'ByteNet was set free.':'ByteBound still controls ByteNet...','',G.flags.s1==='won'||G.flags.pipBack?'Pip made it home to Brookvale.':'Somewhere, Pip is still waiting.',
  G.flags.rookAlly?'Rook found a new line of work.':'Rook is still for hire.',G.flags.f3==='won'?'Dr. Vasquez now builds Rest Centers that never charge a fee.':'Dr. Vasquez was never seen again.','',
  'The scrambled messages still arrive now and then.','Nobody knows who sends them.','','Thanks for playing!','',G.caught.length<SPECIES.length?'(Your journey continues. Catch them all!)':'You caught every Wyldkin. Legendary!'];
  let y=170;const el={full:1,bgc:'#000',update(p){y-=.35;if((p.has('a')||p.has('start'))&&y<-lines.length*14+60){popUI(this);res();}if(y<-lines.length*14-20){popUI(this);res();}},
  draw(c){c.fillStyle='#000';c.fillRect(0,0,W,160);lines.forEach((l,i)=>text(c,l,120,y+i*14,i===0?'#f8d048':'#e8e8f8',i===0?12:8,false,'center'));}};pushUI(el);});}
