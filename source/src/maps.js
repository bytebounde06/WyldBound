'use strict';
// Legend: . grass  , path  " tall grass  r reeds  T tree  ~ water  * flowers  f fence  S sign  o boulder
// Roofs R B(rest) Q(gym) L(lab) M(shop); # wall, w window, D door.  Interior: _ floor g gym floor X wall k shelf t table b bed c counter P pc H healer m exit mat Y statue
const MAPS={};
const LOOK={
  player:{hair:'#383040',shirt:'#e04848',pants:'#384068',cap:'#f0f0f0',bag:'#d09040'},
  bb_sci:{hair:'#504038',shirt:'#5a6c88',pants:'#384050',coat:'#f4f4f4',visor:'#40e0d0'},
  bb_sec:{hair:'#302828',shirt:'#2a3858',pants:'#202838',cap:'#2a3858',badge:1,shoes:'#181820'},
  bb_merc:{hair:'#383030',shirt:'#3a3a3a',pants:'#2a2a2a',bandana:'#b02828',hairStyle:1,shoes:'#201818'},
  hale:{hair:'#a8a8b0',shirt:'#1e2a48',pants:'#18202e',cap:'#1e2a48',badge:1,shoes:'#101018'},
  vasquez:{hair:'#3a2030',shirt:'#40506a',pants:'#2a3040',coat:'#f8f8f8',visor:'#f0c040',hairStyle:2},
  rook:{hair:'#d0d0d0',shirt:'#4a3428',pants:'#2a2420',bandana:'#202020',hairStyle:1,shoes:'#181010'},
  pipgirl:{hair:'#e0a040',shirt:'#80c0e0',pants:'#80c0e0',dress:1},
  rival:{hair:'#c87830',shirt:'#3868c8',pants:'#303030'},
  wren:{hair:'#2c2438',shirt:'#3aa070',pants:'#e8dcb8',bag:'#c8a040',hairStyle:2},
  prof:{hair:'#a0a0a8',shirt:'#f0f0f0',pants:'#685040'},
  mom:{hair:'#a05830',shirt:'#e890a8',pants:'#e890a8',dress:1},
  nurse:{hair:'#f090a8',shirt:'#ffffff',pants:'#ffffff',dress:1},
  clerk:{hair:'#384868',shirt:'#40a0c0',pants:'#384068'},
  youngster:{hair:'#383028',shirt:'#f0c040',pants:'#4058a0',cap:'#4058a0'},
  lass:{hair:'#d0a050',shirt:'#e86080',pants:'#e86080',dress:1},
  bug:{hair:'#583828',shirt:'#80c040',pants:'#c0a060',cap:'#80c040'},
  hiker:{hair:'#504030',shirt:'#c06838',pants:'#706040',cap:'#806040'},
  fisher:{hair:'#404040',shirt:'#5888b8',pants:'#605848',cap:'#e8d8a0'},
  swimmer:{hair:'#282828',shirt:'#40a8e0',pants:'#40a8e0'},
  oldman:{hair:'#d8d8d8',shirt:'#887058',pants:'#605040'},
  girl:{hair:'#603820',shirt:'#f0a040',pants:'#f0a040',dress:1},
  mystic:{hair:'#382848',shirt:'#6848a0',pants:'#6848a0',dress:1},
  brenna:{hair:'#a04020',shirt:'#a88850',pants:'#5a4830'},
  kai:{hair:'#2858a8',shirt:'#58c8e8',pants:'#284878'},
  aide:{hair:'#504040',shirt:'#80c8a0',pants:'#404850'},
};
function T(name,cls,party,reward,intro,lose,after,look){return{name,cls,party,reward,intro,lose,after,look};}

// ---------- Hearthollow ----------
MAPS.hearthollow={name:'Hearthollow',bg:'grass',rows:[
'TTTTTTTTTTTTTTTTTTT,,TTTTTTTTTTTTTTTTTTT',
'TTTTTTTTTTTTTTTTTTT,,TTTTTTTTTTTTTTTTTTT',
'TTTTTTTTTTTT.......,,.......TTTTTTTTTTTT',
'TTTTTTTTTTTT.RRRR..,,..RRRR.TTTTTTTTTTTT',
'TT........TT.RRRR..,,..RRRR.TTTTTTTTTTTT',
'TT........TT.#w#D..,,..#D#w.TTTTTTTTTTTT',
'TT..yyyy..TT...,,,,,,,,,,,..TTTTTTTTTTTT',
'TT..yyyy..TT...,.*..,,..*...TT........TT',
'TT..zzDz..TT.S.,....,,......TT.l......TT',
'TT....,,,,,,,,,,..LLLLLLL...TT..uuuul.TT',
'TT.S......TT...,..LLLLLLL...TT..uuuul.TT',
'TT.*......TT...,..#ww#Dw#...TTl.xIDx.lTT',
'TT........TT*..,,,,,,,,,,,,,,,,,l,,l..TT',
'TT........TT.BBBB.,.........TT.l...Sl.TT',
'TTTTTTTTTTTT.BBBB.,.........TT...l....TT',
'TTTTTTTTTTTT.#Dw#.,.........TT........TT',
'TTTTTTTTTTTT..,,,,,.........TTTTTTTTTTTT',
'TTTTTTTTTTTT***..,~~~~...***TTTTTTTTTTTT',
'TTTTTTTTTTTT*....,~~~~......TTTTTTTTTTTT',
'TTTTTTTTTTTTTTTTT,TTTTTTTTTTTTTTTTTTTTTT',
'TTTTTTTTTTT......,.UUUUUU......TTTTTTTTT',
'TTTTTTTTTTT.*....,.UUUUUU.*....TTTTTTTTT',
'TTTTTTTTTTT......,.OIODIO......TTTTTTTTT',
'TTTTTTTTTTT......,,,,,,........TTTTTTTTT',
'TTTTTTTTTTT..............S..*..TTTTTTTTT',
'TTTTTTTTTTT..*.................TTTTTTTTT',
'TTTTTTTTTTT....................TTTTTTTTT',
'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT'],
 conn:{n:{to:'route1',off:-13}},
 mods:()=>bunnyRoofs(),
 warps:[{x:16,y:5,to:'house1',tx:3,ty:5,dir:'up'},{x:24,y:5,to:'house2',tx:3,ty:5,dir:'up'},{x:22,y:11,to:'lab',tx:5,ty:8,dir:'up'},{x:14,y:15,to:'wrenhouse',tx:3,ty:5,dir:'up'},
   {x:6,y:8,to:'statshed',tx:3,ty:5,dir:'up'},{x:34,y:11,to:'smashruin',tx:3,ty:5,dir:'up'},{x:22,y:22,to:'bunnylab',tx:5,ty:7,dir:'up'}],
 signs:{'13,8':'HEARTHOLLOW\nWhere every journey begins.','3,10':()=>eggHouse('static','sign'),'35,13':()=>eggHouse('smashed','sign'),'25,24':()=>eggHouse('bunny','sign')},
 triggers:[{x:19,y:1,cond:()=>!G.flags.starter,run:blockNorth},{x:20,y:1,cond:()=>!G.flags.starter,run:blockNorth}],
 npcs:[{id:'hh_girl',x:24,y:8,dir:'down',look:LOOK.girl,wander:1,text:'Wyldkin live in the tall grass. Stay on the path if you don\'t have one with you!'},
       {id:'hh_old',x:13,y:12,dir:'right',look:LOOK.oldman,text:'People say Wyldkin from faraway lands sometimes wander in. Once I saw a seabird up on Route 1!'},
       {id:'hh_gossip',x:27,y:13,dir:'left',look:LOOK.lass,run:async()=>say(eggHolder('static')||eggHolder('bunny')||eggHolder('smashed')?'Those kids from the edges of town... the shed, the burned house, that creepy broken lab. Strange bunch. But they look out for each other.':'Three kids used to live out past the edges of town. One in the old shed, one in the burned house, one in that creepy broken lab. Wonder where they ended up?')}]};
// ---------- the three edge-of-town houses ----------
MAPS.statshed={name:'Old Shed',indoor:1,bg:'indoor',rows:['XXXXXXXX','X_CK___X','X______X','X______X','X______X','X______X','XXXmXXXX'],
 warps:[{x:3,y:6,to:'hearthollow',tx:6,ty:9,dir:'down'}],signs:{'2,1':()=>eggHouse('static','pc'),'3,1':()=>eggHouse('static','rack')},npcs:[]};
MAPS.smashruin={name:'Burned House',indoor:1,bg:'indoor',rows:['xxxxxxxx','xlltl_lx','xl____lx','x_ll__lx','xl__l__x','xll___lx','xxxmxxxx'],
 warps:[{x:3,y:6,to:'hearthollow',tx:34,ty:12,dir:'down'}],signs:{'3,1':()=>eggHouse('smashed','photo'),'4,4':()=>eggHouse('smashed','ember')},npcs:[]};
MAPS.bunnylab={name:'Broken Lab',indoor:1,bg:'indoor',rows:['OOOOOOOOOOO','OFFn_C_nFFO','On_______nO','O_t_n_n_t_O','On_______nO','OF__n_n__FO','O___b_____O','On_______nO','OOOOOmOOOOO'],
 warps:[{x:5,y:8,to:'hearthollow',tx:22,ty:23,dir:'down'}],signs:{'5,1':()=>eggHouse('bunny','clip'),'1,1':()=>eggHouse('bunny','tank'),'2,1':()=>eggHouse('bunny','tank'),'8,1':()=>eggHouse('bunny','tank'),'9,1':()=>eggHouse('bunny','tank'),'1,5':()=>eggHouse('bunny','tank'),'9,5':()=>eggHouse('bunny','tank'),'4,6':()=>eggHouse('bunny','bed')},npcs:[]};
async function blockNorth(){
  await say('???: Hold on!');
  await say('Prof. Hazel\'s aide: The tall grass is dangerous without a Wyldkin of your own. The Professor\'s lab is just south of here!');
  await playerStep('down');
}
function houseRows(){return['XXXXXXXX','XkkV_bbX','X______X','X__tt__X','X__tt__X','X______X','XXXmXXXX'];}
MAPS.house1={get name(){return eggKind(G&&G.name)?'Alder House':'Your House';},indoor:1,bg:'indoor',rows:houseRows(),warps:[{x:3,y:6,to:'hearthollow',tx:16,ty:6,dir:'down'}],
 npcs:[{id:'mom',x:5,y:4,dir:'left',look:LOOK.mom,run:async()=>{
   if(eggKind(G.name)){
     if(!G.flags.starter){await say(`Mrs. Alder: Oh! ${G.name}, isn't it? From out past the edge of town? Professor Hazel was asking after you. Her lab is just south of here.`);return;}
     await say('Mrs. Alder: You look worn out, dear. Sit down a minute, I just put the kettle on.');await healAll();await say('Your Wyldkin are fully healed. Mrs. Alder waves you off with a cookie.');return;}
   if(!G.flags.starter){await say(`Mom: Good morning, ${G.name}! Professor Hazel came by. She wants to see you at her lab, just south of here.`);return;}
   await say(`Mom: ${G.name}! You look tired. Take a rest.`);await healAll();G.lastHeal={map:'house1',x:4,y:5};await say('Your Wyldkin are fully healed. Take care out there!');}}]};
MAPS.house2={name:'Neighbor\'s House',indoor:1,bg:'indoor',rows:houseRows(),warps:[{x:3,y:6,to:'hearthollow',tx:24,ty:6,dir:'down'}],
 npcs:[{id:'nb1',x:2,y:3,dir:'right',look:LOOK.youngster,text:'Tip: Hold B while walking to run! Press START to open your menu.'},
       {id:'nb2',x:5,y:2,dir:'down',look:LOOK.lass,text:'You, Rowan and Wren have been inseparable since you were in diapers. Rowan has been bragging all morning that {RHE}\'ll beat you. Typical.'}]};
MAPS.wrenhouse={get name(){return eggKind(G&&FR().pal.name)?'Linden House':'Wren\'s House';},indoor:1,bg:'indoor',rows:houseRows(),warps:[{x:3,y:6,to:'hearthollow',tx:14,ty:16,dir:'down'}],
 npcs:[{id:'wrenmom',x:5,y:3,dir:'left',look:{hair:'#2c2438',shirt:'#c86090',pants:'#584868',dress:1},run:async()=>{
   if(eggKind(FR().pal.name)){
     if(!G.flags.starter){await say('Mrs. Linden: Oh, hello! You\'re heading to the Professor\'s lab today? Good luck, sweetheart!');return;}
     if(!G.flags.wrenMomGift){G.flags.wrenMomGift=1;addItem('tonic',3);SFX.lvl();await say('Mrs. Linden: A new trainer! Here, take these Tonics. My kids would\'ve loved to go with you.');await say(`${G.name} received 3 Tonics!`);return;}
     await say(lineOf(['Mrs. Linden: My oldest just started college in Coralmere. The house is so quiet now.','Mrs. Linden: Be careful out there. Those ByteBound trucks drive way too fast through town.','Mrs. Linden: You look hungry. Everyone always looks hungry to me.']));return;}
   if(!G.flags.starter){await say('Wren\'s Mom: Oh, hello dear! Wren ran off to the lab at sunrise. {PHE} couldn\'t sleep a wink last night!');return;}
   if(!G.flags.wrenMomGift){G.flags.wrenMomGift=1;addItem('tonic',3);SFX.lvl();await say('Wren\'s Mom: You three are finally trainers! Here, take these Tonics. Keep an eye on Wren for me, okay?');await say(`${G.name} received 3 Tonics!`);return;}
   await say(['Wren\'s Mom: Wren writes me every time {PHE} catches something new. The CODEX this, the CODEX that!','Wren\'s Mom: Remember when you three built that fort out of couch cushions and called it a Wyldkin gym?','Wren\'s Mom: Rowan stopped by looking for Wren. Those two still bicker like when they were five.'][Math.floor(Math.random()*3)]);}},
  {id:'wrenpc',x:2,y:2,dir:'down',look:{hair:'#8a6a4a',shirt:'#507090',pants:'#384050'},run:async()=>say(eggKind(FR().pal.name)?lineOf(['Mr. Linden: I keep trying to grow tomatoes. The Wyldkin keep eating them.','Mr. Linden: Back in my day we caught Wyldkin with a net and a prayer.']):'Wren\'s Dad: Wren has wanted to fill a CODEX since {PHE} could walk. Thanks for always looking out for {PHIM}.')}]};
MAPS.lab={name:'Hazel\'s Lab',indoor:1,bg:'indoor',rows:[
'XXXXXXXXXXX','XkkkkX_kkkX','X_________X','X___ttt___X','X_________X','Xk_______kX','X_________X','X__P___t__X','X_________X','XXXXXmXXXXX'],
 warps:[{x:5,y:9,to:'hearthollow',tx:22,ty:12,dir:'down'}],
 npcs:[{id:'prof',x:5,y:2,dir:'down',look:LOOK.prof,run:profTalk},
   {id:'rival_lab',x:3,y:4,dir:'up',look:LOOK.rival,cond:()=>!G.flags.rivalLeft,run:async()=>say(eggKind(FR().riv.name)?'Rowan: The Professor said the three of us could each pick one. You were late to everything when we were kids too, slowpoke!':'Rowan: Gramps-- er, the Professor said the three of us could each pick one. You were late to everything when we were kids too, slowpoke!')},
   {id:'wren_lab',x:7,y:4,dir:'up',look:LOOK.wren,cond:()=>!G.flags.rivalLeft,text:'Wren: Can you believe it? The three of us, getting partners on the same day! Just like we always planned when we were little. You pick first. Rowan will grab whatever beats yours anyway, so I\'ll take the one that\'s left!'},
   {id:'aide',x:8,y:6,dir:'left',look:LOOK.aide,text:'The CODEX was built by ByteBound, the tech company. It syncs to their network, ByteNet, and records every Wyldkin you see or catch. Over a hundred so far!'}]};
async function profTalk(){
  if(G.flags.starter&&await postChampGift(0))return;
  if(G.flags.starter){const s=G.seen.length,c=G.caught.length;await say(`Prof. Hazel: Your CODEX shows ${s} seen and ${c} caught out of ${SPECIES.length}. Keep going!`);return;}
  await say(`Prof. Hazel: Ah, ${G.name}! You came. I study Wyldkin from three regions: Aldera, Coralmere and Frostfell.`);
  await say('These three are the partner Wyldkin of Aldera. Coralmere and Frostfell have partners of their own. Choose the one you like best!');
  let sid=-1;
  const pk=eggKind(G.name);if(pk==='static'){await say('Prof. Hazel: Oh dear. I only have three partners, and your two friends... Hm. What\'s my lab PC doing?');await eggGetsPartner('static',0,'you');sid=eggPartnerId('static',0);}
  else if(pk==='bunny'){await say('Prof. Hazel: Oh dear. I only have three partners, and your two friends... Wait. Is something in the air vent?');await eggGetsPartner('bunny',0,'you');sid=eggPartnerId('bunny',0);}
  else if(pk==='smashed'){await say('Prof. Hazel: Oh dear. I only have three partners, and your two friends... Is that smoke coming from the doorway?');await eggGetsPartner('smashed',0,'you');sid=eggPartnerId('smashed',0);}
  else sid=await chooseStarter(0);
  const sp=SPECIES[sid];
  const mon=makeMon(sid,5);G.party.push(mon);addSeen(sid);addCaught(sid);
  await say(`${G.name} received ${sp.name}!`);
  G.flags.starter=1;
  await rivalPicks(0,sid);
  G.flags.rivalLeft=1;
  await say('Prof. Hazel: Wonderful battle! Take these. With Capture Orbs you can catch wild Wyldkin.');
  addItem('orb',5);await say(`${G.name} received 5 Capture Orbs and the CODEX!`);
  await say('Head north through Route 1 to Brookvale. The town\'s gym leader, Brenna, is a good first challenge.');
  G.lastHeal=homeSpot();
  autosave();
}

// ---------- Route 1 ----------
MAPS.route1={name:'Route 1',bg:'grass',rows:[
'TTTTTT,,TTTTTT','TTTTTT,,TTTTTT','TT"""",,....TT','TT"""",,.S..TT','TT....,,....TT','TT..TT,,""""TT','TT..TT,,""""TT','TT....,,""""TT',
'TT.*..,,....TT','TTT...,,..TTTT','TT""""",,,..TT','TT""""",,,..TT','TT""".,,....TT','TT....,,""".TT','TT.o..,,""".TT','TT....,,""".TT',
'TTTT..,,....TT','TT""..,,..TTTT','TT""..,,....TT','TT""..,,..""TT','TT....,,..""TT','TT.*..,,....TT','TT....,,....TT','TTTTTT,,TTTTTT'],
 conn:{n:{to:'brookvale',off:5},s:{to:'hearthollow',off:13}},
 signs:{'9,3':'ROUTE 1\nNorth: Brookvale   South: Hearthollow'},
 enc:{grass:[['Fuzzbit',2,4,28],['Chirpip',2,4,25],['Gnawl',2,4,18],['Peckett',3,4,10],['Cottonpuff',3,4,8],['Wigglet',3,3,6],['Duneshrew',3,4,5],['Sproutbulb',3,4,14],['Brawlet',4,4,6]]},
 npcs:[{id:'r1_tim',x:9,y:8,dir:'left',los:3,look:LOOK.youngster,trainer:T('Tim','YOUNGSTER',[['Fuzzbit',3],['Chirpip',4]],16,'Hey! You look new. Let\'s battle!','I lost? No way!','Shorts are comfy and easy to wear.')},
       {id:'r1_mia',x:4,y:16,dir:'right',los:2,look:LOOK.lass,trainer:T('Mia','LASS',[['Cottonpuff',4]],20,'Ooh, you caught my eye. Battle me!','My fluffy friend...','Cottonpuff gets so fluffy in spring.')},
       {id:'r1_item1',x:11,y:21,item:'tonic'},{id:'r1_item2',x:2,y:2,item:'orb'}]};

// ---------- Brookvale ----------
MAPS.brookvale={name:'Brookvale',bg:'grass',rows:[
'TTTTTTTTTTTTTTTTTTTTTTTT','TT....................TT','TT.QQQQQ.....RRRR.....TT','TT.QQQQQ.....RRRR.....TT','TT.QQQQQ.....#D#w.....TT','TT.##D##.....,,.......TT',
'TT...,.......,,.......TT','TT...,,,,,,,,,,,,,,,..TT','TT.S.,...........,....TT','TT...,..BBBB.....,..,,,,','TT...,..BBBB.....,,,,,,,','TT...,..#wD#.....,....TT',
'TT...,,,,,,,,,,,,,....TT','TT.......,....MMMM....TT','TT.**....,....MMMM....TT','TT.**....,....#wD#....TT','TT.......,,,,,,,,,....TT','TT.........,,.........TT','TTTTTTTTTTT,,TTTTTTTTTTT','TTTTTTTTTTT,,TTTTTTTTTTT'],
 conn:{s:{to:'route1',off:-5},e:{to:'route2',off:-3}},
 warps:[{x:5,y:5,to:'gym1',tx:5,ty:12,dir:'up'},{x:14,y:4,to:'house3',tx:3,ty:5,dir:'up'},{x:10,y:11,to:'rest1',tx:5,ty:6,dir:'up'},{x:16,y:15,to:'shop1',tx:4,ty:5,dir:'up'}],
 signs:{'3,8':'BROOKVALE\nA town of babbling brooks.\nGym Leader: Brenna, the Rock-Solid'},
 triggers:[{x:21,y:9,cond:()=>!G.badges.includes('Shale'),run:blockEast},{x:21,y:10,cond:()=>!G.badges.includes('Shale'),run:blockEast},
  {x:11,y:12,cond:()=>!G.flags.s1&&G.flags.starter,run:s1Event},{x:13,y:12,cond:()=>!G.flags.s1&&G.flags.starter,run:s1Event},{x:12,y:11,cond:()=>!G.flags.s1&&G.flags.starter,run:s1Event}],
 npcs:[{id:'bv_guard',x:20,y:8,dir:'down',look:LOOK.hiker,text:'Route 2 is east of here. Only trainers with Brenna\'s Shale Badge may pass.'},
       {id:'bv_kid',x:7,y:14,dir:'up',look:LOOK.youngster,wander:1,run:async()=>{await say(G.flags.s1==='lost'||G.flags.s3==='lost'?'The Rest Center used to be free. Now ByteBound charges a "network service fee." It isn\'t fair!':'The blue roof is the Rest Center. They\'ll heal your Wyldkin for free!');}},
       {id:'bb_dax',x:12,y:12,dir:'down',look:LOOK.bb_sec,cond:()=>!G.flags.s1,run:s1Event},
       {id:'pip_girl',x:12,y:13,dir:'up',look:LOOK.pipgirl,run:pipGirl}],
 triggersExtra:1};
async function blockEast(){await say('Guard: Hold it! You need the Shale Badge from Brookvale Gym to go east.');await playerStep('left');}
MAPS.house3={name:'Brookvale House',indoor:1,bg:'indoor',rows:houseRows(),warps:[{x:3,y:6,to:'brookvale',tx:14,ty:5,dir:'down'}],
 npcs:[{id:'h3a',x:5,y:3,dir:'left',look:LOOK.oldman,text:'Rare Wyldkin? Some wander far from their home regions. You might find one anywhere there\'s tall grass. Keep your eyes open!'},
   {id:'h3b',x:2,y:2,dir:'down',look:LOOK.youngster,text:'Do you watch streams on The Network? There\'s a channel everyone talks about. People say the host is an AI who can only talk through broadcasts.'}]};
function restRows(){return['XXXXXXXXXXX','XV__H_____X','X_ccccc__PX','X_________X','X_________X','Xt_______tX','X_________X','XXXXXmXXXXX'];}
function nurse(map,x,y){return{id:'nurse_'+map,x:5,y:1,dir:'down',look:LOOK.nurse,run:async()=>{
  const rg=MAPS[map]?MAPS[map].region:0;const fee=(G.flags.s1==='lost'&&map==='rest1'?100:0)+(rg===0&&G.flags.s3==='lost'&&!G.flags.tetherOff?150:0)+(rg===1&&G.flags.c4==='lost'?150:0);
  if(bunnyWho()==='you'&&!G.flags.bunnyNurse){G.flags.bunnyNurse=1;await say(`${G.name} freezes in the doorway. White walls. That clean smell. It feels like the lab all over again...`);await say('Nurse: Oh, sweetheart, it\'s okay! No needles, no doctors. Just a warm blanket for your Wyldkin. I promise.');}
  await say(fee?`Welcome to the Rest Center, proudly sponsored by ByteBound. Healing costs $${fee}. Shall I restore your Wyldkin?`:'Welcome to the Rest Center! Shall I restore your Wyldkin to full health?');
  if(await yesno()){if(fee){if(G.money<fee){await say('I\'m sorry, you can\'t cover the fee. Maybe try resting at home?');return;}G.money-=fee;}await say('OK, one moment...');await healAll(true);G.lastHeal={map,x:5,y:4};if(bunnyWho()==='you')await say(`${G.name} hugs each Wyldkin before letting them go. "Mama\'s right here. All better."`);await say('Your Wyldkin are fully rested. We hope to see you again!');autosave();}
  else await say('We hope to see you again!');}};}
MAPS.rest1={name:'Brookvale Rest Center',indoor:1,bg:'indoor',rows:restRows(),warps:[{x:5,y:7,to:'brookvale',tx:10,ty:12,dir:'down'}],
 npcs:[nurse('rest1'),{id:'r1v',x:8,y:5,dir:'left',look:LOOK.lass,text:'The PC in the corner stores Wyldkin when your team is full. You can carry six at a time.'}]};
function shopRows(){return['XXXXXXXXX','Xkkk_kkkX','X_______X','Xcc_____X','X_______X','Xkk_____X','XXXXmXXXX'];}
function clerk(id,stock){return{id,x:1,y:2,dir:'down',look:LOOK.clerk,run:async()=>{if(id.startsWith('sunbask')&&G.flags.c2==='lost'){await say('Clerk: Sorry... ByteBound took all our stock. We\'re closed.');return;}await say('Welcome! How may I help you?');await shopMenu(typeof stock==='function'?stock():stock,id.startsWith('sunbask')&&G.flags.c2==='won'?.8:1);}};}
MAPS.shop1={name:'Brookvale Supply',indoor:1,bg:'indoor',rows:shopRows(),warps:[{x:4,y:6,to:'brookvale',tx:16,ty:16,dir:'down'}],
 npcs:[clerk('clerk1',()=>G.badges.includes('Shale')?['orb','greatorb','tonic','supertonic','cureall']:['orb','tonic','cureall']),
   {id:'s1c',x:5,y:3,dir:'left',look:LOOK.youngster,text:'Great Orbs are only sold to trainers who have a badge.'}]};
MAPS.gym1={name:'Brookvale Gym',indoor:1,bg:'gym',floor:'g',rows:[
'XXXXXXXXXXX','XY___g___YX','Xggggggggg X','XgoogggoogX','Xggggggggg X','Xgggogogggx','Xggggggggg X','Xggggggggg X','XoogggggooX','Xggggggggg X','Xggggggggg X','XgYgggggYgX','Xggggggggg X','XXXXXmXXXXX'].map(r=>r.replace(/ /g,'').replace(/x/g,'X').replace(/_/g,'g')),
 warps:[{x:5,y:13,to:'brookvale',tx:5,ty:6,dir:'down'}],
 npcs:[{id:'g1_hiker',x:5,y:7,dir:'down',los:3,look:LOOK.hiker,trainer:T('Gus','HIKER',[['Pebblet',8],['Mudling',8]],22,'Brenna\'s rocks don\'t crack. Neither do mine!','Crumbled...','Water and Grass moves wear down rock.')},
   {id:'brenna',x:5,y:2,dir:'down',look:LOOK.brenna,leader:'Shale',trainer:T('Brenna','LEADER',[['Pebblet',10],['Mudling',10],['Pebblet',12]],100,'I\'m Brenna, Brookvale\'s Gym Leader. My Wyldkin are solid as bedrock. Let\'s see if you can crack them!','Well, I\'ll be... You cracked me.','The Shale Badge lets you pass east to Route 2. Ferrowick\'s gym is past Whisperwood.')},
   {id:'g1_guide',x:7,y:12,dir:'left',look:LOOK.aide,text:'Brenna uses Rock Wyldkin. Water and Grass moves hit them hard. Fire and Flying moves don\'t do much!'}]};

// ---------- Route 2 ----------
MAPS.route2={name:'Route 2',bg:'grass',rows:[
'TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT','TT""""""TTT.....""""""TTTTTT~~~~~~TTTTTT','TT""""""TTT.....""""""TTTTTrr~~~~~TTTTTT','TT......TTT.....""""""...rrrrr~~~~TTTTTT',
'TT..S.................rrrrrrrr~~~~TTTTTT','TT............................rrr~~TTTTT',',,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,',',,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,,',
'TT.....""""""".....TTTT.....""""""...TTT','TT.....""""""".....TTTT.....""""""...TTT','TT..*..""""""".......o......""""""...TTT','TTTTT..........TTTT..........*.......TTT','TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT'],
 conn:{w:{to:'brookvale',off:3},e:{to:'woods',off:4}},
 signs:{'4,4':'ROUTE 2\nWest: Brookvale   East: Whisperwood'},
 triggers:[{x:30,y:6,cond:()=>!G.flags.rival2,run:rival2},{x:30,y:7,cond:()=>!G.flags.rival2,run:rival2}],
 enc:{grass:[['Chirpip',5,8,14],['Gnawl',6,8,10],['Fuzzbit',5,7,8],['Wigglet',5,7,10],['Stingmite',5,7,10],['Barbelle',6,8,7],['Barbuck',6,8,7],['Sproutbulb',6,8,7],['Bellvine',6,8,6],['Pebblet',6,8,6],['Mudling',6,8,5],['Coilsnek',6,8,5],['Joltmouse',7,8,3],['Sparkfly',7,7,4],['Voltmole',7,8,3],['Brawlet',7,8,3]],
      reeds:[['Toadlet',6,9,30],['Finnow',6,9,22],['Quackle',7,9,15],['Mossnail',7,9,13],['Pinchlet',7,9,10],['Sparkfly',8,8,6],['Flopfish',5,8,4]]},
 npcs:[{id:'r2_sam',x:13,y:5,dir:'down',los:1,look:LOOK.bug,trainer:T('Sam','BUG CATCHER',[['Wigglet',6],['Stingmite',7],['Cocoonix',7]],12,'My bugs are ready! Are you?','Squashed...','Bug Wyldkin grow up fast. They evolve very early!')},
   {id:'r2_dale',x:24,y:8,dir:'up',los:2,look:LOOK.hiker,trainer:T('Dale','HIKER',[['Pebblet',9],['Mudling',9]],20,'Whoa there! Rocks ahead. Rock Wyldkin, that is!','Ground into gravel.','I came down from the mountains to see the lake.')},
   {id:'r2_ned',x:21,y:4,dir:'down',los:1,look:LOOK.fisher,trainer:T('Ned','FISHER',[['Finnow',8],['Gullip',9]],18,'You scared the fish! Battle me to make up for it!','Off the hook...','Water Wyldkin like to hide in the reeds by the lake.')},
   {id:'r2_item',x:2,y:10,item:'supertonic'}]};
async function rival2(){
  G.flags.rival2=1;
  await say('Rowan: Hey, wait up! So you got Brenna\'s badge too, huh? Let\'s see how much you\'ve improved!');
  const rs=G.rivalStarter||STARTERS[1];
  const r=await startBattle({trainer:{name:'Rowan',cls:'RIVAL',party:[['Gustling',14],['Gnawl',13],[SPECIES[rs].name,15]],reward:20,lose:'Argh! Not again!',look:LOOK.rival}});
  if(r==='win'){await say('Rowan: You\'re getting good. I\'m heading to Ferrowick. Don\'t get lost in Whisperwood!');}
}

// ---------- Whisperwood ----------
MAPS.woods={name:'Whisperwood',bg:'forest',dark:()=>G.flags.s2==='lost'?.4:.22,mods:()=>G.flags.s2==='won'?[]:[[22,7,'J']],rows:[
'TTTTTTTTTTTTTTTTTTTTTTTTTTTT','TTT""""""TTTTTTT""""""""TTTT','TTT""""""TTTTTTT""""""""TTTT','TTT""..""".......""..""".TTT','TTTTT..TTTTTTTTTT..TTTT..TTT','TTTTT..TTT"""""TT..TTTT..TTT',
'TT.....TTT"""""TT.......,TTT','TT.TTTTTTT"""""TTTTTTT..,TTT','TT.TTT""""""".....TTTT..,TTT','TT....""""""".TTT.TTTT..,,,,',',,,,..""""""".TTT.......,,,,',',,,,..TTTTTTT.TTT.TTTT..TTTT',
'TT.......TTTT.....TTTT""TTTT','TT""""...TTTT""""""TTT""TTTT','TT""""...TTTT""""""TTT""TTTT','TT""""...........""""...TTTT','TTTTTTTTTTTTTTTTTTTTTTTTTTTT'],
 conn:{w:{to:'route2',off:-4},e:{to:'ferrowick',off:0}},
encFn:()=>{const e=MAPS.woods.encBase;if(G.flags.s2==='lost')return{grass:[['Coilorb',10,12,25],['Sparkfly',10,12,15],['Coilsnek',9,11,12],['Batling',9,11,12],['Stingmite',8,10,10],['Husklet',9,10,8],['Sporemite',9,11,8],['Blastorb',10,12,10]]};if(G.flags.s2==='won')return{grass:e.grass.concat([['Lanternwisp',13,14,2],['Wisplet',10,12,4]])};return e;},
 encBase:{grass:[['Wigglet',7,9,10],['Cocoonix',8,9,6],['Stingmite',7,9,10],['Husklet',8,9,6],['Mossnail',8,11,9],['Sparkfly',9,11,7],['Mothfuzz',9,11,8],['Sporemite',9,11,8],['Batling',9,11,8],['Fuzzbit',9,11,5],['Ashkit',10,11,3],['Wisplet',10,11,3],['Shadewisp',10,11,3],['Mindlet',10,10,3],['Coilorb',10,11,3],['Bladewing',11,11,1],['Slumbear',11,11,1]]},
 npcs:[{id:'ww_lou',x:13,y:12,dir:'up',los:3,look:LOOK.bug,trainer:T('Lou','BUG CATCHER',[['Husklet',10],['Waspire',12]],14,'The woods are full of bugs. Mine are the best!','Buzz off...','Whisperwood goes on for a while. Some Wyldkin here only come out at night. Bring a light!')},
   {id:'ww_ivy',x:2,y:7,dir:'down',los:2,look:LOOK.lass,trainer:T('Ivy','LASS',[['Mossnail',12],['Fuzzbit',11]],22,'Isn\'t the forest pretty? Let\'s battle!','Oh, the leaves fell...','I heard a Lanternwisp lights up these woods at night.')},
   {id:'ww_ray',x:12,y:3,dir:'left',los:3,look:LOOK.bug,trainer:T('Ray','BUG CATCHER',[['Flutterwing',12],['Dotbug',12]],14,'Zap! Flutter! Get ready!','My wings are clipped...','Sparkfly glow when it\'s about to storm.')},
   {id:'ww_nora',x:23,y:6,dir:'left',los:1,look:LOOK.mystic,trainer:T('Nora','MYSTIC',[['Wisplet',12],['Gloomling',13]],24,'The spirits told me you would come...','The spirits are... surprised.','Ghost moves can\'t touch Normal Wyldkin, and Normal moves pass right through ghosts.')},
   {id:'bb_rook',x:20,y:10,dir:'left',los:3,look:LOOK.rook,cond:()=>!G.flags.s2,storyRun:s2Rook},
   {id:'bb_imre',x:22,y:8,dir:'down',los:2,look:LOOK.bb_sci,cond:()=>!G.flags.s2,storyRun:s2Imre},
   {id:'ww_item1',x:23,y:15,item:'greatorb'},{id:'ww_item2',x:2,y:12,item:'tonic'}]};

// ---------- Ferrowick ----------
MAPS.ferrowick={name:'Ferrowick City',bg:'grass',rows:[
'TTTTTTTTTTTTTTTTTTTTTTTTTT','TT......................TT','TT.QQQQQQ.....RRRR.ZZZZ.TT','TT.QQQQQQ.....RRRR.ZZZZ.TT','TT.QQQQQQ.....#wD#.[{][.TT','TT.###D##.......,...,...TT',
'TT....,.........,...,...TT','TT....,,,,,,,,,,,,,,,,..TT','TT..........,.......,...TT',',,,,,,,,,,,,,..BBBB.,...TT',',,,,,,,,,,,,,..BBBB.,...TT','TT.........,...#wD#.,...TT',
'TT.MMMM....,,,,,,,,,,...TT','TT.MMMM....,..~~~~~~....TT','TT.#wD#....,..~~~~~~..S.TT','TT...,,,,,,,..~~~~~~....TT','TT.**.........~~~~~~....TT','TT......................TT','TT......................TT','TTTTTTTTTTTTTTTTTTTTTTTTTT'],
 conn:{w:{to:'woods',off:0}},
 warps:[{x:20,y:4,to:'relay',tx:6,ty:10,dir:'up'},{x:6,y:5,to:'gym2',tx:5,ty:12,dir:'up'},{x:16,y:4,to:'house4',tx:3,ty:5,dir:'up'},{x:17,y:11,to:'rest2',tx:5,ty:6,dir:'up'},{x:5,y:14,to:'shop2',tx:4,ty:5,dir:'up'}],
 signs:{'22,14':'FERROWICK CITY\nCity of bridges and ironworks.\nHome of the ByteBound Relay Station.\nRoute 4 east: closed for relay repairs.'},
 triggers:[{x:20,y:5,cond:()=>!G.badges.includes('Ripple'),run:async()=>{await say('ByteBound Security: Relay Station. Authorized personnel only. ...Unless you\'re the trainer who earned Kai\'s badge? No? Then move along.');await playerStep('down');}}],
 npcs:[{id:'fw_sec',x:21,y:5,dir:'down',look:LOOK.bb_sec,run:async()=>{await say(G.flags.s3?'ByteBound Security: Nothing to see here. The relay is... under maintenance.':'ByteBound Security: The Relay Station keeps ByteNet running for all of Aldera. Very important work. Very secret.');}},
   {id:'fw_a',x:20,y:16,dir:'left',look:LOOK.fisher,text:'ByteBound crews closed the road east to rebuild the relay line. Ever since that ByteNet glitch, the broadcasts keep cutting out.'},
   {id:'fw_bb',x:21,y:9,dir:'left',look:LOOK.aide,text:'ByteBound Technician: Route 4\'s closed. The incident logs just say subroutine 27-Alpha threw an E06 error and it got loose. A faulty process, that\'s all it is.'},
   {id:'fw_b',x:9,y:8,dir:'down',look:LOOK.girl,wander:1,text:'Kai, our gym leader, loves Water Wyldkin. Electric and Grass moves are your best bet!'}]};
MAPS.house4={name:'Ferrowick House',indoor:1,bg:'indoor',rows:houseRows(),warps:[{x:3,y:6,to:'ferrowick',tx:16,ty:5,dir:'down'}],
 npcs:[{id:'h4a',x:5,y:3,dir:'left',look:LOOK.oldman,run:async()=>{
   if(!G.flags.gift1){await say('I found this little one basking on a warm rock by the ironworks. I\'m too old to look after it. Will you take it?');
     if(G.party.length>=6){await say('Oh, your team is full. Come back when you have room.');return;}
     const m=makeMon(SP_BY['Gecklet'].id,12);G.party.push(m);addSeen(m.sid);addCaught(m.sid);G.flags.gift1=1;await say(`${G.name} received Gecklet! It's a spotted little lizard that loves warm rocks.`);}
   else await say('Treat that Gecklet well. It likes basking under a warm lamp.');}}]};
MAPS.rest2={name:'Ferrowick Rest Center',indoor:1,bg:'indoor',rows:restRows(),warps:[{x:5,y:7,to:'ferrowick',tx:17,ty:12,dir:'down'}],npcs:[nurse('rest2')]};
MAPS.shop2={name:'Ferrowick Supply',indoor:1,bg:'indoor',rows:shopRows(),warps:[{x:4,y:6,to:'ferrowick',tx:5,ty:15,dir:'down'}],npcs:[clerk('clerk2',['orb','greatorb','tonic','supertonic','cureall','revive'])]};
MAPS.gym2={name:'Ferrowick Gym',indoor:1,bg:'gym',floor:'g',rows:[
'XXXXXXXXXXX','XYgggggggYX','Xggggggggg X','X~~~ggg~~~X','X~~~ggg~~~X','Xggggggggg X','Xgg~~~~~ggX','Xgg~~~~~ggX','Xggggggggg X','X~~ggggg~~X','X~~ggggg~~X','Xggggggggg X','Xggggggggg X','XXXXXmXXXXX'].map(r=>r.replace(/ /g,'')),
 warps:[{x:5,y:13,to:'ferrowick',tx:6,ty:6,dir:'down'}],
 npcs:[{id:'g2_kip',x:2,y:11,dir:'up',los:3,look:LOOK.swimmer,trainer:T('Kip','SWIMMER',[['Finnow',14],['Toadlet',14]],18,'Splash! Let\'s go!','Wiped out...','Kai\'s ace evolved recently. It\'s tough!')},
   {id:'g2_lea',x:8,y:5,dir:'down',los:3,look:LOOK.swimmer,trainer:T('Lea','SWIMMER',[['Toadlet',15],['Finnow',15]],18,'You\'ll have to swim through me!','Sunk!','Good luck with Kai!')},
   {id:'kai',x:5,y:2,dir:'down',look:LOOK.kai,leader:'Ripple',trainer:T('Kai','LEADER',[['Toadlet',16],['Finnow',17],['Marshtoad',20]],100,'Welcome to Ferrowick Gym! I\'m Kai. My team flows like the river. Can you keep up?','You rode the current perfectly!','That\'s the Ripple Badge! Route 3 to the east leads on to Lumenfield. And keep an eye on that Relay Station; ByteBound has been acting strange around it.')}]};

MAPS.relay={name:'ByteBound Relay Station',indoor:1,bg:'gym',bb:1,rows:[
'[[[[[[[[[[[[[','[CCCnnKnnCCC[','[nnnnnnnnnnn[','[nnnnnnnnnnn[','[CCnnnnnnnCC[','[nnnnnnnnnnn[','[nnCCnnnCCnn[','[nnnnnnnnnnn[','[nnnnnnnnnnn[','[CnnnnnnnnnC[','[nnnnnnnnnnn[','[[[[[[m[[[[[['],
 warps:[{x:6,y:11,to:'ferrowick',tx:20,ty:5,dir:'down'}],
 npcs:[{id:'rl_sec1',x:2,y:8,dir:'right',los:4,look:LOOK.bb_sec,cond:()=>!G.flags.s3,trainer:T('Pell','BB SECURITY',[['Gnawl',16],['Snarlpup',17]],20,'Intruder! Lock it down!','I\'m calling for backup...','You won\'t get past the Commander.')},
   {id:'rl_merc',x:10,y:5,dir:'left',los:4,look:LOOK.bb_merc,cond:()=>!G.flags.s3,trainer:T('Vex','MERCENARY',[['Duskit',17],['Venomamba',17]],30,'ByteBound pays by the hour. Let\'s make this quick.','Not worth the hazard pay.','Rook warned me about you.')},
   {id:'rl_sci',x:1,y:3,dir:'right',los:4,look:LOOK.bb_sci,cond:()=>!G.flags.s3,trainer:T('Oren','BB SCIENTIST',[['Coilorb',17],['Boltnut',18]],24,'Your Wyldkin\'s energy readings are fascinating. Let me take a closer look!','My readings! Ruined!','Tether isn\'t evil. It just... borrows.')},
   {id:'vasquez',x:6,y:2,dir:'down',look:LOOK.vasquez,cond:()=>!G.flags.s3,run:s3Event},
   {id:'hale',x:6,y:3,dir:'down',los:4,look:LOOK.hale,cond:()=>!G.flags.s3,storyRun:s3Event},
   {id:'rl_note',x:9,y:8,dir:'down',look:LOOK.bb_sci,cond:()=>!!G.flags.s3,run:async()=>{await say(G.flags.s3==='won'?'Technician: The Tether core is cold. Dr. Vasquez cleared out her office and left for Coralmere. I\'m... updating my résumé.':'Technician: Tether is online and the network\'s stable. Commander Hale says your Wyldkin is "in good hands." I wouldn\'t count on it.');}}]};

// ===================== STORY =====================
async function storyBattle(tr){await say('STORY BATTLE: Win or lose, the outcome is permanent.',{style:'dark'});if(bunnyWho()==='you'&&/SCIENT|DR\.|DOCTOR/i.test((tr.cls||'')+' '+(tr.name||''))&&!G.flags.bunnyLab){G.flags.bunnyLab=1;await say(`${G.name}\'s little bat wings tremble under the pink hair. Lab coats. Clipboards. It wasn\'t ByteBound\'s lab she escaped from... but it looked just like this.`);await say(`${G.name}: Okay. Deep breath. Nobody\'s locking me in a tank ever again.`);}if(staticEgg()&&!(G.flags.scanned||[]).includes(tr.name)&&Math.random()<.6){G.flags.scanned=(G.flags.scanned||[]).concat(tr.name);glitchNow(20);const sci=/SCIENT|DR\.|DOCTOR|RESEARCH/i.test((tr.cls||'')+' '+tr.name);
    await say(`${tr.name}: `+lineOf(sci?['Wait. My readings just spiked. An unregistered process, labeled STATIC... That file was supposed to be deleted.','Interesting. Something on this network keeps signing its packets "STATIC." It shouldn\'t exist.','My CODEX just logged an E06 error right next to you. STATIC. Fascinating. And deeply inconvenient.']:['Hold on. My scanner just flagged an anomaly. Designation: STATIC. ...Command says to ignore it. It isn\'t supposed to exist.','Static on the comms again. HQ says it\'s nothing. HQ always says it\'s nothing.','Scanner\'s glitching. Keeps saying STATIC. Whatever. Let\'s get this over with.']));}const assist=await friendAssist(tr);const res=await startBattle({trainer:tr,story:1,assist});await sideHelperReturns();return res;}
// The friend who went off on their own "battle" comes back.
async function sideHelperReturns(){const sd=G._side;G._side=null;if(!sd)return;
  if(isBunny(sd.name)){await say(`${sd.who} comes running back with a first-aid kit (definitely NOT from a hospital). "I chased off three of them with a broom! Now let Mama see your team."`);await healAll();await say(`${sd.who} patched up your whole team!`);}
  else{await say(`${sd.who} strolls back, coat smoking a little. "Took out two scouts. Now hold still." He pulls a glowing potion from his coat. "Alchemy. Not medicine. Don't argue."`);await healAll();await say(`${sd.who} patched up your whole team! "...You're welcome. Don't make it a thing."`);}}
// Rowan or Wren may offer to back you up against ByteBound (they take turns offering).
async function friendAssist(tr){
  const r=(MAP&&MAP.region)||0;const fr=G.rivals&&G.rivals[r];if(!fr)return null;
  if((tr.cls||'')==='RIVAL')return null;
  G.assistN=(G.assistN||0)+1;const f=FR();
  // All three easter eggs in play (Static, Bunny and Smashed): both friends help in every ByteBound fight.
  // Otherwise Smashed always shows up on his own, and regular friends take turns every other fight.
  const ns=[G.name,f.riv.name,f.pal.name];const allThree=ns.some(isStatic)&&ns.some(isBunny)&&ns.some(isSmashed);
  // Smashed and Bunny always show up. If both are your friends (without Static in play), you pick who helps
  // and the other one runs off to "help" with a battle of their own.
  const always=n=>isSmashed(n)||isBunny(n);
  let who=[];G._side=null;const hates=n=>{const kd=eggKind(n);return!!kd&&eggHates(kd);};
  if(allThree)who=['Rowan','Wren'];
  else if(always(f.riv.name)&&always(f.pal.name)&&!hates(f.riv.name)&&!hates(f.pal.name)){
    await say(`${f.riv.name} and ${f.pal.name} both step forward. "We've got this, ${G.name}!"`);
    const c=await choose([f.riv.name,f.pal.name],{x:150,y:H-92,w:88,prompt:'Who should help you?'});const pick=c===1?'Wren':'Rowan',other=pick==='Rowan'?'Wren':'Rowan';
    const on=other==='Rowan'?f.riv.name:f.pal.name;
    await say(isSmashed(on)?`${other}: Fine. I'll go torch the guards in the next room. Somebody has to.`:`${other}: Okay, sweetie! I'll go keep the other ByteBound grunts busy. Be careful!`);
    G._side={who:other,name:on};who=[pick];}
  else if(always(f.riv.name))who=['Rowan'];
  else if(always(f.pal.name))who=['Wren'];
  else if(G.assistN%2===1)who=[(G.assistN>>1)%2===0?'Wren':'Rowan'];
  if(!who.length)return null;
  const ace=Math.max(...tr.party.map(p=>p[1]));const lvl=Math.max(5,ace);
  // A friend who hates the player's name (doctor / badge / sysadmin) still shows up, but won't help.
  for(const w of ['Rowan','Wren']){const n=w==='Rowan'?f.riv.name:f.pal.name;const kd=eggKind(n);if(kd&&eggHates(kd)){await say(hateArrive(kd,w));who=who.filter(x=>x!==w);}}
  if(!who.length)return null;
  for(const w of who){const n=w==='Rowan'?f.riv.name:f.pal.name;
    if(isSmashed(n))await say(`${w}: Ugh. ByteBound again? You look like you\'re about to get flattened. Move over, I\'m helping. Don\'t make it a thing.`);
    else if(isBunny(n))await say(`${w}: Sweetie, are those ByteBound creeps bothering you? Nobody hurts my friends. Mama Bunny is here!`);
    else if(isStatic(n)){glitchNow(16);await say(`${w}: ByteBound. Of course. They still think I\'m an "it." ...Let\'s show them what an "it" can do.`);}
    else await say(w==='Wren'?`Wren: ${G.name}! I saw ByteBound come this way. Want me to back you up, like old times?`:`Rowan: Tch, ByteBound again? Fine. Want a hand, ${G.name}? Don't make it weird.`);}
  const names=who.join(' and ');
  if(!await yesno(`Battle with ${names}'s help?`)){
    for(const w of who){const n=w==='Rowan'?f.riv.name:f.pal.name;await say(isSmashed(n)?`${w}: Your funeral. ...I\'m standing right here if it goes bad, though.`:isBunny(n)?`${w}: Okay, sweetie. But Mama\'s right behind you!`:isStatic(n)?`${w}: Suit yourself. I\'ll be watching. I\'m always watching. ...That came out creepier than I meant.`:`${w}: Okay! I'll be right here cheering.`);}
    return null;}
  return who.map(w=>{const n=w==='Rowan'?f.riv.name:f.pal.name;const sid=w==='Wren'?fr.wren:fr.rowan;
    return{name:w,kind:eggKind(n),mon:makeMon(isSmashed(n)?evolvedAt(SP_BY.Cinderpup.id,lvl):evolvedAt(sid,lvl),lvl)};});
}
function giveKey(k){G.keys=G.keys||[];if(!G.keys.includes(k))G.keys.push(k);}
async function s1Event(){
  if(G.flags.s1||!G.flags.starter)return;
  const dax=npcs.find(n=>n.id==='bb_dax');if(dax)dax.dir=OPP[player.dir]||'down';
  await say('Girl: Give him back! Pip is MINE!');
  await say('ByteBound Security: Sorry, kid. This Fuzzbit was tagged for Project Tether sampling. It\'s company property now.');
  await say(`ByteBound Security: ...You got a problem with that? Fine. Company policy says I can settle disputes "by any means necessary."`);
  const r=await storyBattle({name:'Dax',cls:'BB SECURITY',party:[['Gnawl',6],['Snarlpup',7]],reward:30,lose:'Tch. Keep the rat. It\'s not worth the paperwork.',look:LOOK.bb_sec});
  if(r==='win'){G.flags.s1='won';await say('Dax: Commander Hale is going to hear about this, kid.');await say('Girl: Pip! You\'re okay! Thank you so much! Here, take these!');addItem('supertonic',2);SFX.lvl();await say(`${G.name} received 2 Super Tonics!`);}
  else{G.flags.s1='lost';await say('Dax: Company property is company property. Come on, rat.');await say('The officer walks off with Pip tucked under his arm...');await say('Girl: Pip... PIP!');
    await say('(A notice goes up on the Rest Center door: "Now proudly sponsored by ByteBound. Healing: $100.")');}
  refreshNPCs();autosave();
}
async function pipGirl(){
  if(!G.flags.s1){await say('Girl: That man in the uniform grabbed Pip! Please help!');return;}
  if(G.flags.s1==='won'){await say('Girl: Pip and I go everywhere together now. ByteBound will never take him again!');return;}
  if(G.flags.pipBack&&!G.flags.pipThanks){G.flags.pipThanks=1;await say('Girl: PIP! You brought him back from the Relay Station! I can\'t believe it!');addItem('revive',1);addItem('greatorb',3);SFX.lvl();await say(`${G.name} received a Revival Herb and 3 Great Orbs!`);return;}
  if(G.flags.pipBack){await say('Girl: Pip hasn\'t left my side since you brought him home.');return;}
  await say('Girl: They took Pip to Ferrowick. Some big ByteBound building there... I\'ll never see him again.');
}
async function s2Rook(n){
  if(G.flags.s2)return;
  n.excl=50;SFX.ok();await wait(50);await npcApproach(n);player.dir=OPP[n.dir];
  await say('Mercenary: Contract says nobody gets near the pylon. Nothing personal, kid.');
  await say('Rook: Name\'s Rook. ByteBound pays me to keep things quiet. You\'re being loud.');
  const r=await storyBattle({name:'Rook',cls:'MERCENARY',party:[['Duskit',11],['Coilsnek',11],['Shadewisp',12]],reward:40,lose:'Huh. Wasn\'t paid enough for this.',look:LOOK.rook});
  if(r!=='win'){await s2Lost('Rook: Fee for my trouble.');return;}
  G.flags.rook='won';await say('Rook: Fine. The egghead by the pylon is on his own.');npcs=npcs.filter(x=>x.id!=='bb_rook');
}
async function s2Imre(n){
  if(G.flags.s2)return;
  if(!G.flags.rook){const rk=npcs.find(x=>x.id==='bb_rook');if(rk){await s2Rook(rk);if(G.flags.s2)return;}}
  if(n.los&&!n._spotted){n._spotted=1;n.excl=40;await wait(40);}
  player.dir=OPP[n.dir]||player.dir;
  await say('ByteBound Scientist: Don\'t touch that! The pylon is drawing energy from every Wyldkin in these woods. The readings are beautiful!');
  await say('Dr. Imre: The forest won\'t miss a little energy. Project Tether needs it more.');
  const r=await storyBattle({name:'Imre',cls:'BB SCIENTIST',party:[['Coilorb',12],['Boltnut',13]],reward:30,lose:'My data! Do you know how long that took?!',look:LOOK.bb_sci});
  if(r!=='win'){await s2Lost('Dr. Imre: Security! Fine this trespasser!');return;}
  G.flags.s2='won';giveKey('Pylon Core');SFX.lvl();
  await say('You pried the glowing core out of the pylon. The hum stops, and the forest seems to breathe again.');
  await say(`${G.name} obtained the PYLON CORE! It still crackles with Tether energy.`);
  refreshNPCs();applyMods();autosave();
}
async function s2Lost(line){
  G.flags.s2='lost';const fee=Math.floor(G.money/2);G.money-=fee;
  await say(line);await say(`${G.name} had to hand over $${fee}.`);
  await say('The pylon hums louder. Whisperwood grows darker, and the Wyldkin that lived here begin to flee.');
  refreshNPCs();applyMods();autosave();
}
async function s3Event(){
  if(G.flags.s3)return;
  const h=npcs.find(n=>n.id==='hale');if(h){h.excl=40;await wait(40);while(Math.abs(h.x-player.x)+Math.abs(h.y-player.y)>1&&player.y>h.y+1)await playerStep('up');}
  player.dir='up';
  await say('Dr. Vasquez: So you\'re the trainer who keeps interfering with Tether. Do you even know what you\'re fighting?');
  await say('Dr. Vasquez: Every Capture Orb ByteBound has sold carries a link to ByteNet. Tether lets the network draw strength from the Wyldkin sleeping inside.');
  await say('Dr. Vasquez: ByteNet has had... gaps, ever since the 27-Alpha incident. A faulty process got loose and took part of the network with it. Tether fills those gaps.');
  await say('Commander Hale: Enough, Doctor. I\'ll handle this. Specimens, deploy!');
  const party=[['Gnawlord',20],['Venomamba',20]];
  if(G.flags.s1==='lost')party.push(['Burrowbun',19]);
  if(G.flags.s2==='lost')party.push(['Coilcluster',22]);
  let ace=22;const pylon=(G.keys||[]).includes('Pylon Core');
  if(pylon){ace=18;await say('Dr. Vasquez: Is that... a PYLON CORE? You\'ve been draining the Tether! Hale, your specimens are running at half power!');}
  else if(G.flags.s2==='lost')await say('Dr. Vasquez: The Whisperwood pylon is feeding us perfectly. Hale, use the tethered specimen.');
  party.push(['Steelhawk',ace]);
  const r=await storyBattle({name:'Hale',cls:'COMMANDER',party,reward:60,lose:'...Impossible. Doctor, pull the data. We\'re leaving.',look:LOOK.hale});
  if(r==='win'){
    G.flags.s3='won';giveKey('Tether Data');
    await say('Dr. Vasquez: Tether is offline... It doesn\'t matter. Undertow is already underway in Coralmere. You can\'t follow us there.');
    await say('Commander Hale: This isn\'t over, trainer.');
    if(G.flags.s1==='lost'){G.flags.pipBack=1;await say('Hale left a Capture Orb behind in his hurry. Inside is... Pip! The girl in Brookvale will be thrilled.');}
    await say('You copied the Tether files from the core. A scrambled message scrolls across the screen: "0x06 // RELAY SEVERED // ...". There\'s no sender.');
    addItem('revive',2);SFX.lvl();await say(`${G.name} obtained the TETHER DATA and 2 Revival Herbs!`);
  } else {
    G.flags.s3='lost';G.confiscated=G.confiscated||[];
    await say('Commander Hale: ByteBound thanks you for your donation to science.');
    if(G.party.length>1){const i=1+Math.floor(Math.random()*(G.party.length-1));const m=G.party.splice(i,1)[0];G.confiscated.push(m);
      await say(`Hale confiscated ${monName(m)}! "Property of ByteBound" is stamped on its Capture Orb.`);}
    else{const n=(G.bag.orb||0)+(G.bag.greatorb||0);G.bag.orb=0;G.bag.greatorb=0;await say(`Hale confiscated all ${n} of your Capture Orbs!`);}
    await say('Dr. Vasquez: Tether core: ONLINE. All across Aldera, screens flicker with E06 static.');
    await say('(Rest Centers across Aldera now charge a $150 ByteBound network fee.)');
  }
  refreshNPCs();autosave();
}
function applyMods(){if(!MAP)return;MAP.cur=MAP.rows.map(r=>r.split(''));const m=MAP.mods?MAP.mods():[];m.forEach(([x,y,c])=>{if(MAP.cur[y])MAP.cur[y][x]=c;});}


// ===================== DAY / NIGHT (phone clock, Gen 2 style) =====================
// Morning 4:00-9:59, Day 10:00-17:59, Night 18:00-3:59.
function dayPhase(d){const h=(d||new Date()).getHours();return h>=4&&h<10?'morn':h>=10&&h<18?'day':'night';}
const PHASE_NAME={morn:'MORNING',day:'DAY',night:'NIGHT'};
function outdoorMap(){return MAP&&!MAP.indoor&&!MAP.cave;}
const NIGHT_RX=/night|dusk|moon|luna|gloom|shade|wisp|lantern|bat|owl|hoot|noct|shadow|umbra|star|grave|ghoul|phantom|spook|haunt/i;
const DAY_RX=/sun|sol|bloom|petal|flower|butter|bee|wasp|lily|blossom|day|dawn|bright|honey|daisy|bask/i;
const _tk={};
function timeKind(sp){if(_tk[sp.id]!==undefined)return _tk[sp.id];const c=conceptOf(sp);
  const n=sp.types.includes('Ghost')||sp.types.includes('Dark')||c.plan==='owl'||c.plan==='bat'||NIGHT_RX.test(sp.name);
  return _tk[sp.id]=n?'night':DAY_RX.test(sp.name)?'day':'';}
const TIME_MUL={night:{morn:.6,day:.12,night:2.5},day:{morn:1.2,day:1.6,night:.12}};
// Extra Wyldkin that only show up after dark on certain routes.
const NIGHT_EXTRA={woods:[['Wisplet',10,12,6],['Lanternwisp',13,14,2]],route1:[['Batling',3,4,5]],route2:[['Batling',6,8,5],['Shadewisp',7,8,3]]};
function timeTable(table){if(!outdoorMap())return table;const ph=dayPhase();
  let t=table.map(e=>{const k=timeKind(SP_BY[e[0]]);return k?[e[0],e[1],e[2],e[3]*TIME_MUL[k][ph]]:e;});
  if(ph==='night'){(NIGHT_EXTRA[MAPID]||[]).forEach(x=>{if(!t.some(e=>e[0]===x[0]))t.push(x.slice());});
    if(!NIGHT_EXTRA[MAPID]&&!MAP.town&&!t.some(e=>timeKind(SP_BY[e[0]])==='night')){
      const rg=MAP.region||0;const pool=SPECIES.filter(s=>s.prevo==null&&(s.rar==='c'||s.rar==='u')&&s.region===rg&&timeKind(s)==='night'&&!s.types.includes('Water'));
      if(pool.length){const sp=pool[hashStr(MAPID+'night')%pool.length];const lv=Math.max(...t.map(e=>e[2]));t.push([sp.name,Math.max(2,lv-2),lv,5]);}}}
  return t;}
const ENC_RATE=0.1, DRIFTER_RATE=0.02;
// Region rules: wild Wyldkin in a region come from that region or earlier ones (R1 everywhere, R2 in R2+R3, R3 only in R3)
function driftPool(region){return SPECIES.filter(s=>s.stage===0&&!s.prevo&&(s.rar==='c'||s.rar==='u')&&s.region<=region).map(s=>s.id);}
function rollEncounter(table){const DRIFTERS=driftPool(MAP.region||0);table=timeTable(table);
  const tot=table.reduce((a,e)=>a+e[3],0);let r=Math.random()*tot,pick=table[0];
  for(const e of table){r-=e[3];if(r<=0){pick=e;break;}}
  const lvl=pick[1]+Math.floor(Math.random()*(pick[2]-pick[1]+1));
  const rg=MAP.region||0;if((G.champs||[]).includes(rg)&&!MAP.town&&Math.random()<.03)return makeMon(STARTERS[rg*3+Math.floor(Math.random()*3)],lvl);
  if(MAPID!=='route1'&&Math.random()<DRIFTER_RATE){const sid=DRIFTERS[Math.floor(Math.random()*DRIFTERS.length)];return makeMon(sid,lvl);}
  return makeMon(SP_BY[pick[0]].id,lvl);
}
