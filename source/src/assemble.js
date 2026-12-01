'use strict';
// ===================== ASSEMBLE WORLD =====================
const BIOME_W={meadow:{Normal:3,Grass:2,Bug:2,Flying:2,Electric:1,Poison:1,Fighting:1,Ground:1},forest:{Bug:3,Grass:3,Poison:2,Ghost:1,Normal:1,Psychic:1,Dark:1},
 river:{Water:4,Grass:1,Bug:1,Poison:1,Ground:1},beach:{Water:3,Ground:2,Rock:1,Flying:2,Normal:1},jungle:{Grass:3,Bug:2,Fighting:2,Poison:1,Normal:1,Flying:1,Psychic:1,Electric:1},
 volcano:{Fire:4,Rock:2,Ground:2,Steel:1,Fighting:1},mountain:{Rock:3,Fighting:2,Flying:2,Ground:2,Ice:1,Dragon:1,Normal:1},snow:{Ice:4,Water:1,Normal:1,Dark:1,Steel:1,Flying:1},
 cave:{Rock:3,Ground:3,Poison:2,Ghost:2,Dark:2,Steel:2,Psychic:1,Dragon:1,Fighting:1},urban:{Electric:3,Steel:3,Poison:2,Normal:2,Psychic:1}};
const AQUATIC=sp=>sp.types.includes('Water')&&['fish','jelly','star','serpent'].includes(sp.plan);
function habScore(sp,biome){const w=BIOME_W[biome]||BIOME_W.meadow;let s=0;sp.types.forEach((t,i)=>s+=(w[t]||0)*(i?0.7:1));if(sp.plan==='bat'&&biome==='cave')s+=3;if(AQUATIC(sp))s=0;return s;}
const RARE_PLACE={victory1:[['Mimeblob',4],['Trilobit',3],['Spirashell',3]],route7:[['Fossilwing',3]],victoryisle:[['Rubblet',4]],route36:[['Draglet',3]],victorypeak:[['Frostwyrm',3],['Steelorb',3]],deepmine:[['Fossilily',3],['Clawfossil',3]],hollowmere:[['Pixelon',1]]};
const RARE_FISH={route8:[['Wyrmlet',4]],route27:[['Tidalisk',3]],route38:[['Relicfish',3],['Drabfin',4]],route23:[['Drabfin',2]]};
let BUILT=null;
function assembleWorld(){
  defineAldera();defineCoralmere();defineFrostfell();
  // hand-made Aldera maps: open Ferrowick east, tag regions
  const fw=MAPS.ferrowick;fw.rows=fw.rows.map((r,y)=>(y===9||y===10)?r.slice(0,21)+',,,,,':r);
  fw.signs['22,14']='FERROWICK CITY\nCity of bridges and ironworks.\nHome of the ByteBound Relay Station.\nRoute 3 lies east.';
  [['hearthollow',0],['route1',.05],['brookvale',.1],['route2',.15],['woods',.2],['ferrowick',.24]].forEach(([id,p])=>{MAPS[id].region=0;MAPS[id].prog=p;MAPS[id].town=['hearthollow','brookvale','ferrowick'].includes(id);});
  Object.keys(MAPS).forEach(id=>{if(MAPS[id].region==null)MAPS[id].region=0;});
  MAPS.brookvale.restDoor=[10,12];MAPS.ferrowick.restDoor=[17,12];MAPS.hearthollow.restDoor=[16,6];
  BUILT=buildNodes();
  // gyms
  GYM_DEF.forEach(([map,r,type,name,badge,lvl,n,look])=>{L(map,r,type,name,badge,lvl,n,look);});
  Object.values(NODES).forEach(sp=>{
    const out=BUILT[sp.id],M=MAPS[sp.id],r=sp.region,lv=lvAt(r,sp.prog);
    // doors → interiors
    (out.doors||[]).forEach(d=>{const b=d.b,iid=`${sp.id}_${b.kind}${d.bi}`,exit=[sp.id,d.x,d.y+1];let ent;
      if(b.kind==='house')ent=houseInterior(iid,`${sp.name} House`,exit,[{id:iid+'_n',x:2+(d.bi%3),y:3,dir:'right',look:pickLook(iid),text:pickLine('house',iid)}]);
      else if(b.kind==='rest')ent=restInterior(iid,`${sp.name} Rest Center`,exit);
      else if(b.kind==='shop')ent=shopInterior(iid,`${sp.name} Supply`,exit,()=>shopStock(r,regionBadges(r)));
      else if(b.kind==='gym'){const Ld=LEADERS[sp.id];const tl=[0,1,2].slice(0,Ld.party.length>=5?3:2).map(i=>genTrainer(iid,i,r,Ld.lvl-6+i,['ACE TRAINER',Object.keys(TCLASS).find(k=>TCLASS[k]&&TCLASS[k][0]===Ld.type)||'ACE TRAINER']));
        tl.forEach(t=>{t.tr.party=pickTeam([Ld.type],Ld.lvl-5,2+(Ld.lvl>35?1:0),iid+t.tr.name);});
        ent=gymInterior(iid,`${sp.name} Gym`,exit,Ld.type,Ld,tl,Ld.lvl);}
      else if(b.kind==='lab')ent=labInterior(iid,`${sp.name} Lab`,exit,(STORY_LAB[sp.id]||(()=>[]))());
      else if(b.kind==='museum')ent=houseInterior(iid,`${sp.name} Museum`,exit,[{id:iid+'_curator',x:3,y:3,dir:'down',look:LOOK.prof,run:museumTalk}]);
      else if(b.kind==='bb'){const f=STORY_FAC[b.id]||{};ent=facilityInterior(b.id,b.name,exit,f);}
      else if(b.kind==='league'){ent=buildLeague(r,exit);}
      const iidF=b.kind==='bb'?b.id:b.kind==='league'?`league${r}_1`:iid;
      M.warps.push({x:d.x,y:d.y,to:iidF,tx:ent[0],ty:ent[1],dir:'up'});
      if(b.kind==='rest'){M.healSpot={map:iid,x:5,y:4};M.restDoor=[d.x,d.y+1];}
      if(b.kind==='league')(M.triggers=M.triggers||[]).push({x:d.x,y:d.y+1,cond:()=>regionBadges(r)<8,run:async()=>{await say(`League Guard: Only trainers with all eight ${REGIONS[r]} badges may enter. You have ${regionBadges(r)}.`);await playerStep('down');}});
      if(b.kind==='bb'&&STORY_FAC[b.id]&&STORY_FAC[b.id].gate)(M.triggers=M.triggers||[]).push({x:d.x,y:d.y+1,cond:()=>!STORY_FAC[b.id].gate(),run:async()=>{await say(STORY_FAC[b.id].gateText||'The door is locked.');await playerStep('down');}});
    });
    // trainers
    (out.trainerSpots||[]).forEach(([x,y,dir],i)=>{const t=genTrainer(sp.id,i,r,lv+1,sp.tcls||['YOUNGSTER','LASS']);M.npcs.push({id:`${sp.id}_tr${i}`,x,y,dir,los:3,look:t.look,trainer:t.tr});});
    // items
    for(let i=0;i<(sp.items||0)&&out.freeSpots.length;i++){const k=Math.floor(out.R()*out.freeSpots.length);const[x,y]=out.freeSpots.splice(k,1)[0];M.npcs.push({id:`${sp.id}_it${i}`,x,y,item:itemFor(sp.prog,out.R)});}
    // town folk
    if(sp.kind==='town'){for(let i=0;i<3&&out.pathSpots.length;i++){const[x,y]=out.pathSpots.splice(Math.floor(out.R()*out.pathSpots.length),1)[0];M.npcs.push({id:`${sp.id}_f${i}`,x,y,dir:'down',wander:1,look:pickLook(sp.id+i),text:pickLine('town'+r,sp.id+i)});}
      if(sp.port&&out.pathSpots.length){const[x,y]=out.pathSpots.splice(0,1)[0];M.npcs.push({id:`${sp.id}_ferry`,x,y,dir:'down',look:LOOK.fisher,run:ferryMenu});M.port=1;const ok=(a,b)=>M.rows[b]&&!SOLID.has(M.rows[b][a]);M.ferryPos=ok(x,y+1)?[x,y+1]:ok(x+1,y)?[x+1,y]:ok(x-1,y)?[x-1,y]:[x,y-1];}}
    // legend
    if(sp.legend&&!out.freeSpots.length){const rows=out.rows;for(let y=2;y<rows.length-2;y++)for(let x=2;x<rows[0].length-2;x++)if(rows[y][x]==='q')out.freeSpots.push([x,y]);}
    if(sp.legend&&out.freeSpots.length){const fs=out.freeSpots.sort((a,b)=>(b[0]+b[1])-(a[0]+a[1]));const[x,y]=fs[Math.floor(fs.length*.1)];const[nm,lvl]=sp.legend;
      M.npcs.push({id:'legend_'+nm,x,y,dir:'down',legend:{sid:SP_BY[nm].id,lvl},cond:()=>!G.flags['legend_'+nm]&&(sp.post==null||(G.champs||[]).includes(sp.post)),run:legendTalk});}
    if(sp.kind!=='town')M.signs=M.signs||{};
  });
  assignEncounters();
  STORY_AFTER_BUILD.forEach(f=>f());
  fixNpcSpots();
}
function buildLeague(r,exit){
  const E=ELITE_DEF[r];const first=`league${r}_1`;
  for(let i=1;i<=5;i++){const id=`league${r}_${i}`;const champ=i===5;const def=champ?CHAMP_DEF[r]:{name:E[i-1][0],type:E[i-1][1],lvl:E[i-1][2]};
    const f=champ?'g':(GYM_FLOOR[def.type]||'g');const rows=['XXXXXhXXXXX',`XY${f.repeat(7)}YX`];for(let y=2;y<11;y++)rows.push('X'+f.repeat(9)+'X');rows.push('XXXXXmXXXXX');
    let party,look;
    if(champ){look=typeof def.look==='string'?LOOK[def.look]:def.look;party=champParty(r);}
    else{look=LOOK[['hiker','mystic','bb_sci','aide'][i-1]];party=pickTeam([def.type],def.lvl,5,'E'+def.name,{ace:2,rare:true});}
    const npcs=[{id:`elite${r}_${i}`,partyFn:champ?()=>champParty(r):null,x:4,y:2,dir:'down',look:champ?look:Object.assign({},look,{shirt:TYPE_COLOR[def.type]}),champ:champ?r:null,
      trainer:T(def.name,champ?'CHAMPION':'ELITE FOUR',party,champ?200:120,champ?`So you made it, {NAME}. I\'m the ${REGIONS[r]} Champion. Everything you\'ve learned comes down to this!`:`I am ${def.name} of the Elite Four. My ${def.type} Wyldkin will test you.`,champ?'...You did it. You\'re the new Champion!':'Well fought. Go on ahead.',champ?'The Hall of Fame awaits.':'The next room awaits.')}];
    const warps=[{x:5,y:11,to:i===1?exit[0]:`league${r}_${i-1}`,tx:i===1?exit[1]:5,ty:i===1?exit[2]:1,dir:'down'}];
    if(i<5)warps.push({x:5,y:0,to:`league${r}_${i+1}`,tx:5,ty:10,dir:'up'});
    const trig=[{x:5,y:1,cond:()=>!G.defeated[`elite${r}_${i}`],run:async()=>{await say(`${def.name}: Not so fast! You\'ll have to beat me first.`);await playerStep('down');}}];
    MAPS[id]={name:champ?`${REGIONS[r]} Champion`:`Elite Four: ${def.name}`,indoor:1,bg:'gym',floor:f,rows,warps,npcs,triggers:trig,region:r,league:1};
    if(champ)MAPS[id].rows[0]='XXXXXXXXXXX';
  }
  return[5,10];
}
function champParty(r){
  if(r===0){const rs=G&&G.rivalStarter!=null?G.rivalStarter:STARTERS[1];const fin=SPECIES[rs].evo?SPECIES[SPECIES[rs].evo.to].evo?SPECIES[SPECIES[SPECIES[rs].evo.to].evo.to].name:SPECIES[SPECIES[rs].evo.to].name:SPECIES[rs].name;
    return[['Galeraptor',53],['Gnawlord',52],['Pyrevix',53],['Montusk',54],['Skywyrm',55],[fin,57]];}
  if(r===1)return[['Tidedragon',57],['Coralord',56],['Steelhawk',56],['Nightvixen',57],['Tyrantrock',58],['Leviaspout',60]];
  return[['Steeltitan',64],['Skydragon',64],['Psyguardian',63],['Walrusk',63],['Ironfort',64],['Gemshade',66]];
}
function assignEncounters(){
  for(let r=0;r<3;r++){
    const maps=Object.values(NODES).filter(sp=>sp.region===r&&(sp.kind==='route'||sp.kind==='cave')&&!sp.legend).sort((a,b)=>a.prog-b.prog);
    const natives=SPECIES.filter(s=>s.prevo==null&&(s.rar==='c'||s.rar==='u')&&s.region===r&&!AQUATIC(s));
    const tables={};maps.forEach(m=>tables[m.id]={grass:[],fish:[]});
    const add=(mid,s,w,kind='grass')=>{const t=tables[mid][kind];if(t.some(e=>e[0]===s.name))return;const sp=NODES[mid];const lv=lvAt(r,sp.prog);t.push([s.name,Math.max(2,lv-2-(kind==='fish'?1:0)),lv+1,w]);};
    natives.forEach(s=>{
      const cand=maps.map(m=>({m,sc:habScore(s,m.biome||(m.kind==='cave'?'cave':'meadow'))})).filter(c=>c.sc>0);
      if(!cand.length)cand.push(...maps.map(m=>({m,sc:.1})));
      cand.sort((a,b)=>b.sc-a.sc||(s.rar==='u'?b.m.prog-a.m.prog:a.m.prog-b.m.prog));
      const picks=[];for(const c of cand){if(picks.length>=2)break;if(s.rar==='u'&&c.m.prog<.25&&cand.some(x=>x.m.prog>=.25&&x.sc>=c.sc*.7))continue;if(picks.some(p=>Math.abs(p.prog-c.m.prog)<.08))continue;picks.push(c.m);}
      if(!picks.length)picks.push(cand[0].m);
      picks.forEach(m=>add(m.id,s,s.rar==='u'?4:12));
    });
    // older-region visitors and late evolutions
    maps.forEach(m=>{const R=mulberry32(hashStr(m.id+'v'));const biome=m.biome||(m.kind==='cave'?'cave':'meadow');const lv=lvAt(r,m.prog);
      if(r>0){const old=SPECIES.filter(s=>s.prevo==null&&s.region<r&&(s.rar==='c'||s.rar==='u')&&!AQUATIC(s)&&habScore(s,biome)>=2);for(let i=0;i<3&&old.length;i++)add(m.id,old[Math.floor(R()*old.length)],5);}
      if(m.prog>=.5){const evs=SPECIES.filter(s=>s.prevo!=null&&s.region<=r&&s.rar!=='r'&&s.rar!=='L'&&validAt(s,lv)&&habScore(s,biome)>=2&&!AQUATIC(s));for(let i=0;i<2&&evs.length;i++)add(m.id,evs[Math.floor(R()*evs.length)],3);}
      if(tables[m.id].grass.length<5){const extra=SPECIES.filter(s=>s.prevo==null&&s.region<=r&&(s.rar==='c'||s.rar==='u')&&!AQUATIC(s)).sort((a,b)=>habScore(b,biome)-habScore(a,biome));for(const s of extra){if(tables[m.id].grass.length>=6)break;add(m.id,s,6);}}
      (RARE_PLACE[m.id]||[]).forEach(([nm,w])=>add(m.id,SP_BY[nm],w));
    });
    // fishing
    const fishMaps=maps.filter(m=>MAPS[m.id].rows.some(row=>row.includes('~')));
    const fishers=SPECIES.filter(s=>s.prevo==null&&(s.rar==='c'||s.rar==='u')&&s.region<=r&&s.types.includes('Water')).sort((a,b)=>(b.region===r)-(a.region===r));
    const natFish=fishers.filter(s=>s.region===r);
    natFish.forEach((s,i)=>{if(fishMaps.length)add(fishMaps[i%fishMaps.length].id,s,s.rar==='u'?5:12,'fish');if(fishMaps.length>1)add(fishMaps[(i+3)%fishMaps.length].id,s,6,'fish');});
    fishMaps.forEach(m=>{const R=mulberry32(hashStr(m.id+'f'));if(r===0)add(m.id,SP_BY.Flopfish,14,'fish');while(tables[m.id].fish.length<4)add(m.id,fishers[Math.floor(R()*fishers.length)],6,'fish');(RARE_FISH[m.id]||[]).forEach(([nm,w])=>add(m.id,SP_BY[nm],w,'fish'));});
    // Crowded grass tables (lots of common natives on one route) get tiered odds and a little level spread, so some Wyldkin feel rare.
    maps.forEach(m=>{const g=tables[m.id].grass;const com=g.filter(e=>e[3]>=12);if(com.length<6)return;const R=mulberry32(hashStr(m.id+'tier'));
      for(let i=com.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[com[i],com[j]]=[com[j],com[i]];}
      const W=[22,18,15,12,10,8,6,5,4,3,3,2,2,2,1,1];com.forEach((e,i)=>{e[3]=W[Math.min(i,W.length-1)];const lo=e[1]+Math.floor(R()*3)-1,hi=e[2]+Math.floor(R()*3)-1;e[1]=Math.max(2,Math.min(lo,hi));e[2]=Math.max(e[1],hi);});});
    maps.forEach(m=>{MAPS[m.id].enc={grass:tables[m.id].grass,fish:tables[m.id].fish.length?tables[m.id].fish:null};});
  }
  // fishing on hand-made Aldera maps
  MAPS.route2.enc.fish=[['Flopfish',5,8,14],['Finnow',6,9,10],['Jellume',6,9,6],['Drifthorse',7,9,4]];
  MAPS.hearthollow.enc={grass:[],fish:[['Flopfish',4,6,14],['Finnow',4,6,8],['Puddlepup',5,5,0]]};
  MAPS.ferrowick.enc={grass:[],fish:[['Flopfish',12,16,12],['Starlet',12,15,6],['Clamlet',12,15,6],['Sealpup',13,16,4]]};
}

// Any NPC that ended up on a solid tile (table, wall, gym obstacle, roof) moves to the nearest free floor tile.
function fixNpcSpots(){
  for(const id in MAPS){const m=prepMap(id);if(!m.npcs||!m.npcs.length)continue;const R=m.rows;
    const solid=(x,y)=>x<0||y<0||x>=m._w||y>=m._h||SOLID.has(R[y][x]);
    const bad=(x,y)=>(m.warps||[]).some(w=>w.x===x&&w.y===y)||(m.triggers||[]).some(t=>t.x===x&&t.y===y)||'DmE{h'.includes(R[y][x]);
    const occ=new Set(m.npcs.map(n=>n.x+','+n.y));
    for(const n of m.npcs){if(!solid(n.x,n.y))continue;
      const seen=new Set([n.x+','+n.y]),q=[[n.x,n.y]];let found=null;
      while(q.length&&!found){const[x,y]=q.shift();for(const[dx,dy]of[[0,1],[1,0],[0,-1],[-1,0]]){const X=x+dx,Y=y+dy,k=X+','+Y;if(seen.has(k)||X<0||Y<0||X>=m._w||Y>=m._h)continue;seen.add(k);
        if(!solid(X,Y)&&!bad(X,Y)&&!occ.has(k)){found=[X,Y];break;}q.push([X,Y]);}}
      if(found){occ.delete(n.x+','+n.y);n.x=found[0];n.y=found[1];occ.add(found.join(','));}}}
}
