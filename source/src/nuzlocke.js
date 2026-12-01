// =====================================================================
//  NUZLOCKE MODE (chosen when starting a new game; the rules are fixed)
//   1. A Wyldkin that faints is gone for good. It's laid to rest in the Memorial.
//   2. Only the first wild Wyldkin you meet in each area can be caught.
//      Dupes clause: a first encounter from a family you already caught doesn't count.
//   3. Every Wyldkin you get must be nicknamed.
//   4. Revives don't work.
//   5. If your whole team falls, the run is over.
//  The rules switch on after the lab battles in each region (the starter fights are safe).
// =====================================================================
function nuzOn(){return!!(G&&G.nuz);}
function nuzActive(){return!!(G&&G.nuz&&G.nuz.active&&!G.nuz.over);}
const NUZ_RULES=['A Wyldkin that faints is gone for good.','You can only catch the first wild Wyldkin you meet in each area. (If it\'s from a family you already caught, it doesn\'t count.)','You must nickname every Wyldkin you get.','Revives don\'t work.','If your whole team falls, the run is over. No second chances.'];
async function nuzRulesIntro(){for(const l of ['This is a NUZLOCKE file. The rules can\'t be changed:',...NUZ_RULES.map((t,i)=>`${i+1}. ${t}`)])await say(l,{style:'dark'});}
async function chooseMode(){
  await say('Before we begin: how do you want to play?');
  while(true){const r=await choose(['NORMAL','NUZLOCKE'],{x:150,y:H-92,w:88,prompt:'Choose a mode.'});
    if(r!==1)return false;
    for(const l of ['NUZLOCKE MODE. The rules can\'t be changed once you start:',...NUZ_RULES.map((t,i)=>`${i+1}. ${t}`)])await say(l,{style:'dark'});
    if(await yesno('Play in Nuzlocke mode?'))return true;}}
// ---------- nicknames ----------
async function nuzNickname(m){if(!nuzOn()||m.nick)return;const sp=SPECIES[m.sid].name;
  const n=await domPanel('nick',{species:sp});m.nick=n;await say(`${sp} will be known as ${n}.`);}
// Normal games: nicknames are optional
async function offerNickname(m){if(nuzOn()||m.nick)return;const sp=SPECIES[m.sid].name;if(!await yesno(`Give a nickname to ${sp}?`))return;const n=await domPanel('nick',{species:sp,optional:true});if(n){m.nick=n;await say(`${sp} will be known as ${n}.`);}}
async function nuzNickAll(){if(!nuzOn())return;for(const m of [...G.party,...G.box])if(!m.nick)await nuzNickname(m);}
// ---------- first encounter per area ----------
function famCaught(sid){const f=SPECIES[sid].fam;return G.caught.some(id=>SPECIES[id]&&SPECIES[id].fam===f);}
function nuzWildStart(mon){if(!nuzActive())return null;const a=G.nuz.areas[MAPID];
  if(a)return{catchable:false,msg:'NUZLOCKE: You already had your encounter here. No catching.'};
  if(famCaught(mon.sid))return{catchable:false,dupe:true,msg:'NUZLOCKE: You already caught this family. Dupes clause: this one doesn\'t count, so your encounter here is still open.'};
  G.nuz.areas[MAPID]='pending';return{catchable:true,msg:`NUZLOCKE: First encounter in ${friendText(MAP.name)}! This is your only chance to catch here.`};}
function nuzWildEnd(info,result){if(!info||!info.catchable)return;G.nuz.areas[MAPID]=result==='caught'?'caught':'missed';}
// ---------- deaths ----------
async function nuzAfterBattle(tr,result){if(!nuzActive())return false;
  const dead=G.party.filter(m=>m.hp<=0);
  for(const m of dead){G.party.splice(G.party.indexOf(m),1);
    G.nuz.grave.push({nick:monName(m),sid:m.sid,lvl:m.lvl,where:friendText((MAP&&MAP.name)||'?'),by:tr?`${tr.cls} ${friendText(tr.name)}`:'a wild Wyldkin',t:G.time});}
  for(const m of dead){await say(`${monName(m)} has fallen. Rest in peace, ${monName(m)}.`,{style:'dark'});}
  if(!G.party.length){await nuzGameOver();return true;}
  return false;}
async function nuzGameOver(){G.nuz.over=true;writeSave('manual');writeSave('auto');
  await new Promise(res=>{const el={full:1,bgc:'#0c0a10',t:0,update(p){this.t++;if(this.t>60&&(p.has('a')||p.has('b'))){popUI(el);res();}},
    draw(c){text(c,'THE RUN IS OVER',120,14,'#e04a5a',12,true,'center');text(c,`${G.name}'s whole team has fallen.`,120,32,'#c8c0d0',8,true,'center');
      G.nuz.grave.slice(-8).forEach((g,i)=>text(c,`${g.nick}  (${SPECIES[g.sid].name} Lv${g.lvl})`,120,50+i*11,'#a098b0',7,true,'center'));
      if(this.t>60&&Math.floor(frame/20)%2)text(c,'Press A',120,148,'#ffffff',8,true,'center');}};pushUI(el);});
  location.reload();await new Promise(()=>{});}
async function memorialScreen(){const gr=G.nuz.grave;
  if(!gr.length)return say('MEMORIAL: Nobody has fallen yet. Keep it that way.');
  let top=0;await new Promise(res=>{const el={full:1,bgc:'#14121c',update(p){if(dirP(p,'down')&&top<gr.length-6)top++;if(dirP(p,'up')&&top>0)top--;if(p.has('a')||p.has('b')){popUI(el);res();}},
    draw(c){text(c,`MEMORIAL  (${gr.length} fallen)`,120,6,'#e8d8f0',10,true,'center');
      gr.slice(top,top+6).forEach((g,i)=>{const y=22+i*22;box(c,8,y,224,20,'dark');c.drawImage(spriteOf(g.sid).front,0,0,SPRX,SPRX,12,y+1,18,18);
        text(c,`${g.nick}  ${SPECIES[g.sid].name} Lv${g.lvl}`,36,y+3,'#ffffff',8);text(c,`Fell at ${g.where} to ${g.by}`,36,y+12,'#a8a0b8',6);});}};pushUI(el);});}
